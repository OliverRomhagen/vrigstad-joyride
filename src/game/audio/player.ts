// The sound player (#580): plays the library's patches as voices, keeps the voice budget, and owns the one audio
// context's life. The context is made in the Start button's click, since a browser only lets sound start from a
// gesture; it is suspended while the tab is hidden and woken when it shows. With sound switched off, nothing is made.
// docs/plans/audio.md has the design.
import { KIND, type Knob, NOISE, type NoiseColour } from '#game/sim/sounds/kinds';
import type { Bus, Patch } from '#game/sim/sounds/patch';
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

/** A sound that is playing, as whoever started it holds it. */
export type PlayingSound = Pick<Voice, 'stop' | 'cut' | 'setInputs' | 'isEnding' | 'moveTo'>;

/** An instrument held for the music: its inputs are set ahead on the audio clock (src/game/audio/music.ts). */
export type HeldInstrument = Pick<Voice, 'stop' | 'setInputAt' | 'isEnding'>;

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
  private readonly playing = new Map<number, { slot: VoiceSlot; voice: Voice }>();
  // the music's instruments, held outside the budget: their pool is the music player's (MUSIC_VOICES)
  private readonly held = new Set<Voice>();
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
    // while the context sleeps its clock stands still, so everything asked for meanwhile would start at once as it
    // wakes: heard as sounds playing by themselves. Only while a wake the game asked for is on its way may a sound wait
    // for it, as the Start button's click does in a browser that reports a new context as suspended
    if (!ctx || !noise || !this.on || this.hushed) return null;
    if (ctx.state !== CONTEXT_STATE.RUNNING && !(ctx.state === CONTEXT_STATE.SUSPENDED && this.waking)) return null;
    const patch = Object.hasOwn(this.deps.sounds, id) ? this.deps.sounds[id] : undefined;
    if (!patch) {
      console.warn(`Sound: no sound "${id}"`);
      return null;
    }
    // its noise is made before the clock is read: made after, the time it takes would put its start in the past
    for (const colour of noiseColours(patch)) noise.buffer(colour);
    const nowS = ctx.currentTime;
    // a loop told to stop is fading out, and a fade cut short is heard as nothing: it keeps its voice only as a one-shot
    // would, or a fading engine would refuse the door shut after it
    const slots = [...this.playing.values()].map(({ slot, voice }) =>
      slot.isLoop && voice.isEnding ? { ...slot, isLoop: false } : slot,
    );
    const placed = at && patch.mix.positional && this.placing !== PlaceSetting.OFF ? at : null;
    const distanceM = placed ? this.ears.distanceTo(placed) : 0;
    const request = {
      sound: id,
      mix: patch.mix,
      nowS,
      lastStartedS: this.lastStartedBySound.get(id),
      distanceM,
      isLoop: patch.isLoop,
    };
    const { admitted, stop } = admit(slots, request, this.deps.budget);
    if (!admitted) return null;
    for (const taken of stop) {
      this.playing.get(taken)?.voice.cut();
      this.playing.delete(taken); // its slot is free now, though its nodes take a few milliseconds to fade
    }

    const voiceId = this.nextId++;
    const bus = this.deps.mixer.input(patch.mix.bus);
    const placement = placed ? new Placement(ctx, bus, patch.mix, placed, this.placing) : null;
    const take = rollTake(patch, this.deps.rnd);
    const wires = settleInputs(patch, take, shares);
    const voice = new Voice(
      wires === patch.wires ? patch : { ...patch, wires },
      take,
      placement?.input ?? bus,
      { ctx, noise, rnd: this.deps.rnd },
      placement,
    );
    voice.ended = () => this.playing.delete(voiceId);
    const slot = {
      id: voiceId,
      sound: id,
      priority: patch.mix.priority,
      isLoop: patch.isLoop,
      distanceM,
      startedS: nowS,
    };
    this.playing.set(voiceId, { slot, voice });
    this.lastStartedBySound.set(id, nowS);
    this.startedCount++;
    voice.start(nowS + LEAD_S, shares);
    return voice;
  }

  /**
   * Where the audio clock is (s), while sounds can play: null with no context yet, sound off, the tab hidden or the
   * context asleep, when its clock stands still. The music schedules against it.
   */
  get clockS(): number | null {
    const { ctx } = this;
    if (!ctx || !this.on || this.hushed || ctx.state !== CONTEXT_STATE.RUNNING) return null;
    return ctx.currentTime;
  }

  /**
   * Holds a voice of instrument `id` for the music, `gainDb` above its own level, silent until its inputs are set
   * (setInputAt). Outside the voice budget: the music keeps a pool of its own, so it never takes a sound's voice. Null
   * when no sound can play now (clockS) or there is no such sound. Cut with the rest when sound is switched off. It
   * plays into its patch's bus, or into `into` when given (a placed piece's place in the world, placed-music.ts).
   */
  instrument(id: string, gainDb = 0, into?: AudioNode): HeldInstrument | null {
    const { ctx, noise } = this;
    if (!ctx || !noise || this.clockS === null) return null;
    const patch = Object.hasOwn(this.deps.sounds, id) ? this.deps.sounds[id] : undefined;
    if (!patch) {
      console.warn(`Sound: no instrument "${id}"`);
      return null;
    }
    for (const colour of noiseColours(patch)) noise.buffer(colour);
    const voice = new Voice(
      { ...patch, mix: { ...patch.mix, gainDb: patch.mix.gainDb + gainDb } },
      rollTake(patch, this.deps.rnd),
      into ?? this.deps.mixer.input(patch.mix.bus),
      { ctx, noise, rnd: this.deps.rnd },
    );
    voice.ended = () => this.held.delete(voice);
    this.held.add(voice);
    voice.start(ctx.currentTime + LEAD_S);
    return voice;
  }

  /**
   * The audio context, while sounds can play (clockS), for who builds nodes of their own around the voices (placed
   * music's fade and place); null otherwise.
   */
  get context(): BaseAudioContext | null {
    return this.clockS === null ? null : this.ctx;
  }

  /** Where a voice on `bus` plays into: only while sounds can play (context). */
  busInput(bus: Bus): AudioNode {
    return this.deps.mixer.input(bus);
  }

  /**
   * Moves one knob in every playing voice of a sound, as `sound set` does once the sound itself is changed. True when
   * a voice took it at once; false when none is playing, or the knob is only read as a sound starts.
   */
  setKnob(id: string, module: string, knob: Knob, value: number): boolean {
    let heard = false;
    for (const { slot, voice } of this.playing.values())
      if (slot.sound === id && voice.setKnob(module, knob, value)) heard = true;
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
      if (slot.sound === id && voice.setChoice(module, field, value)) heard = true;
    return heard;
  }

  /** Moves every playing voice of a sound to a new level in the mix (dB). True when one of them took it. */
  setLevel(id: string, db: number): boolean {
    let heard = false;
    for (const { slot, voice } of this.playing.values()) if (slot.sound === id && voice.setLevel(db)) heard = true;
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
    for (const voice of this.held) voice.cut();
    this.held.clear();
  }
}

// a context that can't be suspended or resumed right now (closed, or the browser refuses) only stays as it is
const ignore = () => {};
