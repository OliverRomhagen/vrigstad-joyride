// The sound player (#580): plays the library's patches as voices, keeps the voice budget, and owns the one audio
// context's life. The context is made in the Start button's click, since a browser only lets sound start from a
// gesture; it is suspended while the tab is hidden and woken when it shows. With sound switched off, nothing is made.
// docs/plans/audio.md has the design.
import { KIND, type Knob, NOISE, type NoiseColour } from '#game/sim/sounds/kinds';
import type { Mix, Patch } from '#game/sim/sounds/patch';
import { rollTake, settleInputs } from '#game/sim/sounds/play';
import { admit, type VoiceSlot } from '#game/sim/sounds/voices';
import type { Mixer } from './mixer.svelte';
import { NoiseBank } from './noise';
import { Ears, Placement, PlaceSetting, type WorldPoint } from './place';
import { CUT_FADE_S, type InputShares, Voice } from './voice';

/**
 * a sound starts this long after it is asked for (s), so every node of it starts on the same sample. Short: a menu's
 * click is heard as late from about a hundredth of a second
 */
const LEAD_S = 0.002;

/** with sound switched off, the context sleeps this long after (ms): twice the cut voices' fade, to be clear of it */
const SLEEP_AFTER_CUT_MS = CUT_FADE_S * 2 * 1000;

/**
 * how long sounds may wait for a click's resume to run the context (ms): a browser that allows it does so within a
 * few frames; one that doesn't leaves the resume hanging, and sounds asked for meanwhile would pile up on its clock
 */
const WAKE_WINDOW_MS = 250;

/** The noise colours a patch plays. */
const noiseColours = (patch: Patch): NoiseColour[] =>
  Object.values(patch.modules).flatMap(mod => (mod.kind === KIND.NOISE ? [mod.colour ?? NOISE.WHITE] : []));

/**
 * The audio context's states the game tells apart, spelled as the browser gives them. `interrupted` is iOS's, during
 * a call or another app's sound, and isn't in TypeScript's own list.
 */
export const CONTEXT_STATE = {
  RUNNING: 'running',
  SUSPENDED: 'suspended',
  INTERRUPTED: 'interrupted',
} as const satisfies Record<string, AudioContextState | 'interrupted'>;

/** Where the audio context is: not made yet, or the state the browser gives it. */
export const NO_CONTEXT = 'none';

export interface SoundPlayerDeps {
  /** the sounds by id (src/game/sim/sounds/library.ts) */
  sounds: Readonly<Record<string, Patch>>;
  mixer: Mixer;
  /** makes the page's one audio context; called inside a click, once */
  makeContext: () => AudioContext;
  /** how many voices may play at once (VOICE_BUDGET) */
  budget: number;
  /** its own stream of numbers in [0, 1), so a sound's variation doesn't shift the game's rolls */
  rnd: () => number;
  /** where the mix plays, in the context `makeContext` makes: the speakers unless given (the studio meters it) */
  destination?: AudioNode;
}

/** A voice that may start: its slot in the budget, the bus it plays into, and its place in the world, if any. */
interface Room {
  slot: VoiceSlot;
  bus: AudioNode;
  placement: Placement | null;
}

/** A sound that is playing, as whoever started it holds it. */
export type PlayingSound = Pick<Voice, 'stop' | 'cut' | 'setInputs' | 'isEnding' | 'moveTo'>;

/** A voice built by its caller instead of from a patch: a recording (the recorded-engine lab, #1332). */
export interface BuiltVoice extends Omit<PlayingSound, 'moveTo'> {
  start(at: number, shares: InputShares): void;
  /** called once, when its nodes have stopped and are let go */
  ended: (() => void) | null;
}

/** What a built voice plays through: the context, and where its sound goes in (the bus, or its place in the world). */
export interface BuiltVoiceOut {
  ctx: AudioContext;
  destination: AudioNode;
}

export class SoundPlayer {
  private ctx: AudioContext | null = null;
  private noise: NoiseBank | null = null;
  private on = true;
  private unlocked = false;
  private hushed = false;
  // a click's resume is on its way, and the browser hasn't said the context runs yet: sounds may wait for it (play)
  private waking = false;
  // which resume is the latest: an earlier one that settles late doesn't close a later one's window
  private resumes = 0;
  private nextId = 1;
  private offs = 0;
  private startedCount = 0;
  private readonly playing = new Map<number, { slot: VoiceSlot; voice: Voice | BuiltVoice }>();
  private readonly lastStartedBySound = new Map<string, number>();
  /** where the world's sounds are heard from: the camera, set once a frame */
  readonly ears = new Ears();
  /** what `?place=` asked for: sounds played flat, or placed as a head hears them; null for the plain left and right */
  placing: PlaceSetting | null = null;

  constructor(private readonly deps: SoundPlayerDeps) {}

  /** Whether the game makes sound at all. Off: every voice is cut, and nothing new is made. */
  get enabled(): boolean {
    return this.on;
  }
  set enabled(on: boolean) {
    if (on === this.on) return;
    this.on = on;
    if (on) {
      // switched on in the pause menu, which is a click: the context can be made or woken here
      if (this.unlocked) this.unlock();
    } else {
      this.offs++;
      this.cutAll();
      this.lastStartedBySound.clear(); // the clock is about to stand still, and a cooldown would outlast the silence
      // asleep only once the cut voices have faded: put to sleep mid-fade, their last moment would sound as it wakes
      setTimeout(() => {
        if (!this.on) this.ctx?.suspend().catch(ignore);
      }, SLEEP_AFTER_CUT_MS);
    }
  }

  /**
   * Call inside a click: the first time it makes the audio context, and after that it wakes one the
   * browser put to sleep (iOS's `interrupted`). Costs nothing while the context runs.
   */
  unlock() {
    this.unlocked = true;
    if (!this.on) return;
    if (!this.ctx) {
      this.ctx = this.deps.makeContext();
      this.noise = new NoiseBank(this.ctx);
      this.deps.mixer.connect(this.ctx, this.deps.destination);
      this.ears.connect(this.ctx);
      // the noise every sound needs is made just after this click, not in it: ten seconds of each colour is half a
      // million random numbers, which held the click's own sound back. A sound that needs a colour before then makes it
      this.makeNoise();
    }
    if (!this.hushed && this.ctx.state !== CONTEXT_STATE.RUNNING) this.resume(true);
  }

  /** The tab was hidden: no frames are drawn, so a loop would keep sounding at its last values. */
  hush() {
    this.hushed = true;
    this.ctx?.suspend().catch(ignore);
  }

  /** The tab shows again. */
  wake() {
    this.hushed = false;
    // not a click: a browser may not let it run until the next one, so sounds don't wait for it
    if (this.on) this.resume(false);
  }

  // Wakes the context. Woken by a click (`byClick`), sounds may be asked for until the browser says it runs (the
  // click that woke it), and start as it does; but only for a moment, as a resume the browser doesn't allow neither
  // settles nor fails. Asleep for any other reason, they aren't (play).
  private resume(byClick: boolean) {
    const { ctx } = this;
    if (!ctx) return;
    const resume = ++this.resumes;
    const done = () => {
      if (resume === this.resumes) this.waking = false;
    };
    this.waking = byClick;
    if (byClick) setTimeout(done, WAKE_WINDOW_MS);
    ctx.resume().catch(ignore).finally(done);
  }

  // one colour a task, so the game's first moments after Start don't stall on all of them at once
  private makeNoise() {
    const colours = new Set<NoiseColour>();
    for (const patch of Object.values(this.deps.sounds)) for (const colour of noiseColours(patch)) colours.add(colour);
    for (const colour of colours) setTimeout(() => this.noise?.buffer(colour), 0);
  }

  /**
   * Starts a sound, at `at` when its patch is one with a place in the world; with none given it plays flat, as the
   * console's `sound play` does. Null when it doesn't start: sound is off or not unlocked yet, the tab is hidden,
   * there is no such sound, it is inside its cooldown, or the voices are full of sounds that matter more.
   */
  play(id: string, shares: InputShares = {}, at?: Readonly<WorldPoint>): PlayingSound | null {
    const { ctx, noise } = this;
    if (!ctx || !noise || !this.awake(ctx)) return null;
    const patch = Object.hasOwn(this.deps.sounds, id) ? this.deps.sounds[id] : undefined;
    if (!patch) {
      console.warn(`Sound: no sound "${id}"`);
      return null;
    }
    // its noise is made before the clock is read: made after, the time it takes would put its start in the past
    for (const colour of noiseColours(patch)) noise.buffer(colour);
    const room = this.room(ctx, id, patch.mix, patch.isLoop, at);
    if (!room) return null;
    const take = rollTake(patch, this.deps.rnd);
    const wires = settleInputs(patch, take, shares);
    const voice = new Voice(
      wires === patch.wires ? patch : { ...patch, wires },
      take,
      room.placement?.input ?? room.bus,
      { ctx, noise, rnd: this.deps.rnd },
      room.placement,
    );
    this.begin(voice, room, shares);
    return voice;
  }

  /**
   * Starts a voice its caller builds, a recording (the recorded-engine lab, #1332), under the same rules as `play`:
   * the voice budget, the cooldown, its place in the world and its bus. `id` names it for the budget and the cooldown,
   * as a sound's id does. Null when it doesn't start, for the same reasons as `play`.
   */
  playBuilt(
    id: string,
    mix: Mix,
    build: (out: BuiltVoiceOut) => BuiltVoice,
    shares: InputShares = {},
    at?: Readonly<WorldPoint>,
  ): PlayingSound | null {
    const { ctx } = this;
    if (!ctx || !this.awake(ctx)) return null;
    // a recording plays on until it is stopped, as a loop does
    const room = this.room(ctx, id, mix, true, at);
    if (!room) return null;
    let built: BuiltVoice;
    try {
      built = build({ ctx, destination: room.placement?.input ?? room.bus });
    } catch (err) {
      room.placement?.release();
      throw err;
    }
    const { placement } = room;
    const voice: BuiltVoice & Pick<PlayingSound, 'moveTo'> = Object.assign(built, {
      moveTo: (to: Readonly<WorldPoint>) => placement?.moveTo(to),
    });
    // a patch's voice lets its place go itself; one built elsewhere knows nothing of it
    this.begin(voice, room, shares, () => placement?.release());
    return voice;
  }

  // while the context sleeps its clock stands still, so everything asked for meanwhile would start at once as it
  // wakes: heard as sounds playing by themselves. Only while a wake the game asked for is on its way may a sound wait
  // for it, as the Start button's click does in a browser that reports a new context as suspended
  private awake(ctx: AudioContext): boolean {
    if (!this.on || this.hushed) return false;
    return ctx.state === CONTEXT_STATE.RUNNING || (ctx.state === CONTEXT_STATE.SUSPENDED && this.waking);
  }

  // Whether a voice of `id` may start now, cutting the voices it takes over; null when the budget or the cooldown
  // refuses it. It names the slot it would have, the bus it plays into and its place in the world, if any
  private room(ctx: AudioContext, id: string, mix: Mix, isLoop: boolean, at?: Readonly<WorldPoint>): Room | null {
    const nowS = ctx.currentTime;
    // a loop told to stop is fading out, and a fade cut short is heard as nothing: it keeps its voice only as a one-shot
    // would, or a fading engine would refuse the door shut after it
    const slots = [...this.playing.values()].map(({ slot, voice }) =>
      slot.isLoop && voice.isEnding ? { ...slot, isLoop: false } : slot,
    );
    const placed = at && mix.positional && this.placing !== PlaceSetting.OFF ? at : null;
    const distanceM = placed ? this.ears.distanceTo(placed) : 0;
    const request = { sound: id, mix, nowS, lastStartedS: this.lastStartedBySound.get(id), distanceM, isLoop };
    const { admitted, stop } = admit(slots, request, this.deps.budget);
    if (!admitted) return null;
    for (const taken of stop) {
      this.playing.get(taken)?.voice.cut();
      this.playing.delete(taken); // its slot is free now, though its nodes take a few milliseconds to fade
    }
    const bus = this.deps.mixer.input(mix.bus);
    return {
      slot: { id: this.nextId++, sound: id, priority: mix.priority, isLoop, distanceM, startedS: nowS },
      bus,
      placement: placed ? new Placement(ctx, bus, mix, placed, this.placing) : null,
    };
  }

  private begin(voice: Voice | BuiltVoice, { slot }: Room, shares: InputShares, alsoAtEnd?: () => void) {
    voice.ended = () => {
      alsoAtEnd?.();
      this.playing.delete(slot.id);
    };
    this.playing.set(slot.id, { slot, voice });
    this.lastStartedBySound.set(slot.sound, slot.startedS);
    this.startedCount++;
    voice.start(slot.startedS + LEAD_S, shares);
  }

  /**
   * Moves one knob in every playing voice of a sound, as `sound set` does once the sound itself is changed. True when
   * a voice took it at once; false when none is playing, or the knob is only read as a sound starts.
   */
  setKnob(id: string, module: string, knob: Knob, value: number): boolean {
    let heard = false;
    for (const { slot, voice } of this.playing.values())
      if (slot.sound === id && voice instanceof Voice && voice.setKnob(module, knob, value)) heard = true;
    return heard;
  }

  /**
   * Changes one choice in every playing voice of a sound (an oscillator's wave, a filter's type). True when a voice
   * took it at once; false when none is playing, the choice is only read as a sound starts (a noise's colour), or it
   * isn't heard at all (the wave of an oscillator that plays a firing pattern instead).
   */
  setChoice(id: string, module: string, field: string, value: string): boolean {
    let heard = false;
    for (const { slot, voice } of this.playing.values())
      if (slot.sound === id && voice instanceof Voice && voice.setChoice(module, field, value)) heard = true;
    return heard;
  }

  /**
   * Moves every playing voice of a sound to a new level in the mix (dB), gliding with `glideS` when given. True when
   * one of them took it.
   */
  setLevel(id: string, db: number, glideS?: number): boolean {
    let heard = false;
    for (const { slot, voice } of this.playing.values())
      if (slot.sound === id && voice instanceof Voice && voice.setLevel(db, glideS)) heard = true;
    return heard;
  }

  /**
   * Whether a voice is free: a sound that should never take another's voice, such as the place's beds, which would
   * otherwise take each other's in turn as they ask again, starts only then.
   */
  get hasRoom(): boolean {
    return this.playing.size < this.deps.budget;
  }

  /** How many times sound has been switched off: a voice cut by that, rather than taken, may come back at once. */
  get timesSwitchedOff(): number {
    return this.offs;
  }

  /** Whether a voice of sound `id` plays now, fading out or not: a place's bed waits while the console auditions it. */
  isPlaying(id: string): boolean {
    for (const { slot } of this.playing.values()) if (slot.sound === id) return true;
    return false;
  }

  /** For the test hook: the context's state, the voices playing now, and how many sounds have started. */
  get state(): { context: AudioContextState | typeof NO_CONTEXT; voices: number; started: number } {
    return { context: this.ctx?.state ?? NO_CONTEXT, voices: this.playing.size, started: this.startedCount };
  }

  private cutAll() {
    for (const { voice } of this.playing.values()) voice.cut();
    this.playing.clear();
  }
}

// a context that can't be suspended or resumed right now (closed, or the browser refuses) only stays as it is
const ignore = () => {};
