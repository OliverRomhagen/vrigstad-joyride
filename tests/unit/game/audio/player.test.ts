import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Mixer } from '#game/audio/mixer.svelte';
import { PlaceSetting } from '#game/audio/place';
import { CONTEXT_STATE, NO_CONTEXT, SoundPlayer } from '#game/audio/player';
import { KIND, KNOB, WAVE } from '#game/sim/sounds/kinds';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
import { BUS, definePatch, type Mix, OUT, type Patch, PRIORITY, type Priority } from '#game/sim/sounds/patch';
import { type FakeNode, fakeContext } from './fake-context';

const mix = (priority: Priority, more: Partial<Mix> = {}): Mix => ({
  bus: BUS.EFFECTS,
  gainDb: 0,
  positional: false,
  maxVoices: 4,
  priority,
  ...more,
});
// a loop of one tone: it plays until it is stopped, so a few of them fill a budget
const drone = (priority: Priority, more: Partial<Mix> = {}) =>
  definePatch({
    modules: { tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 220 } },
    wires: [{ from: 'tone', to: OUT }],
    isLoop: true,
    mix: mix(priority, more),
  });

function playerOf(sounds: Record<string, Patch>, budget = 16) {
  const ctx = fakeContext();
  let made = 0;
  const mixer = new Mixer();
  const player = new SoundPlayer({
    sounds,
    mixer,
    budget,
    rnd: () => 0.5,
    makeContext: () => {
      made++;
      return ctx.asContext;
    },
  });
  return { ctx, mixer, player, contextsMade: () => made };
}

describe('SoundPlayer', () => {
  // switching sound off puts the context to sleep a moment later, on a timer
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('makes nothing until it is unlocked, then one context, and plays into the sound’s bus', () => {
    const { ctx, player, contextsMade } = playerOf(SOUNDS);
    expect(player.state).toEqual({ context: NO_CONTEXT, voices: 0, started: 0 });
    expect(player.play(SOUND.CLICK)).toBeNull();
    expect(contextsMade()).toBe(0);

    player.unlock();
    player.unlock();
    expect(contextsMade()).toBe(1);
    ctx.currentTime = 4;
    expect(player.play(SOUND.CLICK)).not.toBeNull();
    expect(player.state).toEqual({ context: 'running', voices: 1, started: 1 });
    // a moment ahead, so every node of it starts together
    expect(ctx.of('oscillator')[0].startedAt).toBeCloseTo(4.002);

    ctx.endSources();
    expect(player.state.voices).toBe(0);
  });

  it('with sound off makes nothing, and makes its context when sound is switched on after Start', () => {
    const { player, contextsMade } = playerOf(SOUNDS);
    player.enabled = false;
    player.unlock(); // Start, with sound off in the settings
    expect(player.play(SOUND.CLICK)).toBeNull();
    expect(contextsMade()).toBe(0);
    player.enabled = true; // the switch in the pause menu, which is a click
    expect(contextsMade()).toBe(1);
    expect(player.play(SOUND.CLICK)).not.toBeNull();
  });

  it('doesn’t make a context when sound is switched on before Start', () => {
    const { player, contextsMade } = playerOf(SOUNDS);
    player.enabled = false;
    player.enabled = true;
    expect(contextsMade()).toBe(0);
  });

  it('cuts every voice and puts the context to sleep when sound is switched off', () => {
    const { ctx, player } = playerOf({ hum: drone(PRIORITY.OWN_ACTION) });
    player.unlock();
    player.play('hum');
    player.enabled = false;
    expect(ctx.of('oscillator')[0].stopAt).toBeCloseTo(0.06);
    expect(player.play('hum')).toBeNull();
    // asleep only once the cut voice has faded: frozen mid-fade, its last moment would sound as the context wakes
    expect(player.state).toEqual({ context: 'running', voices: 0, started: 1 });
    vi.advanceTimersByTime(200);
    expect(player.state.context).toBe('suspended');
    player.enabled = true;
    expect(player.state.context).toBe('running');
  });

  it('clicks when sound is switched off and on again at once, and stays awake', () => {
    const { ctx, player } = playerOf(SOUNDS);
    player.unlock();
    player.play(SOUND.CLICK); // the switch's own click, as it is switched off
    player.enabled = false;
    player.enabled = true;
    // the clock hasn't moved: the click's cooldown doesn't hold the next one back
    expect(player.play(SOUND.CLICK)).not.toBeNull();
    vi.advanceTimersByTime(200);
    expect(ctx.state).toBe('running');
  });

  it('sleeps while the tab is hidden and starts nothing then, and wakes when it shows', () => {
    const { ctx, player } = playerOf(SOUNDS);
    player.unlock();
    player.hush();
    expect(ctx.state).toBe('suspended');
    expect(player.play(SOUND.CLICK)).toBeNull();
    player.unlock(); // a key press in a hidden tab doesn't wake it
    expect(ctx.state).toBe('suspended');
    player.wake();
    expect(ctx.state).toBe('running');
    expect(player.play(SOUND.CLICK)).not.toBeNull();
  });

  it('stays asleep when the tab shows with sound off', () => {
    const { ctx, player } = playerOf(SOUNDS);
    player.unlock();
    player.enabled = false;
    player.hush();
    player.wake();
    expect(ctx.state).toBe('suspended');
    vi.advanceTimersByTime(200);
    expect(ctx.state).toBe('suspended');
  });

  it('wakes a context the browser interrupted, on the next click', () => {
    const { ctx, player } = playerOf(SOUNDS);
    player.unlock();
    ctx.state = CONTEXT_STATE.INTERRUPTED; // iOS, during a call
    expect(player.play(SOUND.CLICK)).toBeNull();
    player.unlock();
    expect(ctx.state).toBe('running');
  });

  it('starts nothing while the browser has put it to sleep, so nothing plays all at once as it wakes', () => {
    const { ctx, player } = playerOf(SOUNDS);
    player.unlock();
    ctx.state = CONTEXT_STATE.SUSPENDED; // the output device changed, say, with the tab still showing
    expect(player.play(SOUND.CLICK)).toBeNull();
    player.unlock(); // the next click wakes it
    expect(ctx.state).toBe('running');
    expect(player.play(SOUND.CLICK)).not.toBeNull();
  });

  it('lets the click that wakes it sound as it wakes, in a browser that reports it asleep until then', async () => {
    const { ctx, player } = playerOf(SOUNDS);
    let woken = () => {};
    ctx.state = CONTEXT_STATE.SUSPENDED;
    ctx.resume = () =>
      new Promise<void>(resolve => {
        woken = () => {
          ctx.state = CONTEXT_STATE.RUNNING;
          resolve();
        };
      });
    player.unlock(); // the Start button's click
    expect(player.play(SOUND.CLICK)).not.toBeNull();
    woken();
    await vi.runAllTimersAsync();
    ctx.state = CONTEXT_STATE.SUSPENDED; // asleep again, not by the game's asking
    ctx.currentTime = 1; // past the click's cooldown
    expect(player.play(SOUND.CLICK)).toBeNull();
  });

  it('lets sounds wait for a click’s resume only for a moment, when the browser leaves it hanging', () => {
    const { ctx, player } = playerOf(SOUNDS);
    player.unlock();
    ctx.state = CONTEXT_STATE.SUSPENDED;
    ctx.resume = () => new Promise<void>(() => {}); // not allowed to start: it neither settles nor fails
    player.unlock();
    expect(player.play(SOUND.CLICK)).not.toBeNull();
    vi.advanceTimersByTime(300);
    ctx.currentTime = 1; // past the click's cooldown
    expect(player.play(SOUND.CLICK)).toBeNull();
  });

  it('doesn’t let sounds wait for the resume as the tab shows, which isn’t a click', () => {
    const { ctx, player } = playerOf(SOUNDS);
    player.unlock();
    player.hush();
    ctx.resume = () => new Promise<void>(() => {});
    player.wake();
    expect(ctx.state).toBe('suspended');
    expect(player.play(SOUND.CLICK)).toBeNull();
  });

  it('makes the noise just after the click that unlocks it, not in it, but at once for a sound that needs it', () => {
    const { ctx, player } = playerOf(SOUNDS);
    const buffers = vi.spyOn(ctx, 'createBuffer');
    player.unlock();
    expect(buffers).not.toHaveBeenCalled();
    player.play(SOUND.CLICK); // its tick is white noise
    expect(buffers).toHaveBeenCalledTimes(1);
    vi.runAllTimers();
    expect(buffers).toHaveBeenCalledTimes(3); // pink and brown too, for the sounds that use them
  });

  it('holds a sound to its cooldown', () => {
    const { ctx, player } = playerOf(SOUNDS);
    player.unlock();
    expect(player.play(SOUND.CLICK)).not.toBeNull();
    ctx.currentTime = 0.01;
    expect(player.play(SOUND.CLICK)).toBeNull();
    ctx.currentTime = 0.04;
    expect(player.play(SOUND.CLICK)).not.toBeNull();
    expect(player.state.started).toBe(2);
  });

  it('keeps the voice budget: a sound that matters more takes the voice of one that matters less', () => {
    const { ctx, player } = playerOf(
      { wind: drone(PRIORITY.AMBIENT), engine: drone(PRIORITY.OWN_ACTION), siren: drone(PRIORITY.WARNING) },
      2,
    );
    player.unlock();
    player.play('wind');
    player.play('engine');
    const [wind, engine] = ctx.of('oscillator');
    expect(player.state.voices).toBe(2);

    expect(player.play('siren')).not.toBeNull();
    expect(player.state.voices).toBe(2);
    expect(wind.stopAt).not.toBeNull(); // cut, to fade in a few milliseconds
    expect(engine.stopAt).toBeNull();

    expect(player.play('wind')).toBeNull(); // the least of the three now: it doesn't start
    expect(ctx.of('oscillator')).toHaveLength(3);
    // the cut voice's nodes ending later doesn't free a second slot
    ctx.endSources();
    expect(player.state.voices).toBe(2);
  });

  it('stops the oldest of a sound’s own voices past its limit', () => {
    const { ctx, player } = playerOf({ pop: drone(PRIORITY.WORLD, { maxVoices: 2 }) });
    player.unlock();
    player.play('pop');
    player.play('pop');
    player.play('pop');
    expect(player.state).toMatchObject({ voices: 2, started: 3 });
    expect(ctx.of('oscillator').map(n => n.stopAt !== null)).toEqual([true, false, false]);
  });

  it('warns about a sound it doesn’t have, also one a plain object only inherits', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { player } = playerOf(SOUNDS);
    player.unlock();
    expect(player.play('honk')).toBeNull();
    expect(player.play('constructor')).toBeNull();
    expect(warn.mock.calls).toEqual([['Sound: no sound "honk"'], ['Sound: no sound "constructor"']]);
    warn.mockRestore();
  });

  it('moves a knob in every playing voice of the sound, and in no other', () => {
    const { ctx, player } = playerOf({ hum: drone(PRIORITY.OWN_ACTION), wind: drone(PRIORITY.AMBIENT) });
    player.unlock();
    expect(player.setKnob('hum', 'tone', KNOB.FREQUENCY_HZ, 330)).toBe(false); // nothing of it is playing
    player.play('hum');
    player.play('wind');
    player.play('hum');
    expect(player.setKnob('hum', 'tone', KNOB.FREQUENCY_HZ, 330)).toBe(true);
    expect(ctx.of('oscillator').map(n => n.frequency.target)).toEqual([330, undefined, 330]);
  });

  it('changes a choice in every playing voice of the sound, and in no other', () => {
    const { ctx, player } = playerOf({ hum: drone(PRIORITY.OWN_ACTION), wind: drone(PRIORITY.AMBIENT) });
    player.unlock();
    expect(player.setChoice('hum', 'tone', 'wave', WAVE.SQUARE)).toBe(false); // nothing of it is playing
    player.play('hum');
    player.play('wind');
    expect(player.setChoice('hum', 'tone', 'wave', 'hum')).toBe(false); // no such wave
    expect(player.setChoice('hum', 'tone', 'wave', WAVE.SQUARE)).toBe(true);
    expect(ctx.of('oscillator').map(n => n.type)).toEqual([WAVE.SQUARE, WAVE.SINE]);
  });

  it('moves the level of every playing voice of the sound, and of no other', () => {
    const { ctx, mixer, player } = playerOf({ hum: drone(PRIORITY.OWN_ACTION), wind: drone(PRIORITY.AMBIENT) });
    player.unlock();
    expect(player.setLevel('hum', -6)).toBe(false); // nothing of it is playing
    player.play('hum');
    player.play('wind');
    expect(player.setLevel('hum', -6)).toBe(true);
    const bus = mixer.input(BUS.EFFECTS) as unknown as FakeNode;
    const outs = ctx.of('gain').filter(n => n.to.includes(bus));
    expect(outs.map(n => n.gain.target)).toEqual([10 ** (-6 / 20), undefined]);
  });

  it('plays the mix into the destination it is given, in place of the speakers', () => {
    const ctx = fakeContext();
    const meter = ctx.createGain();
    const player = new SoundPlayer({
      sounds: SOUNDS,
      mixer: new Mixer(),
      budget: 4,
      rnd: () => 0.5,
      makeContext: () => ctx.asContext,
      destination: meter as unknown as AudioNode,
    });
    player.unlock();
    const [limiter] = ctx.of('shaper');
    expect(limiter.to).toEqual([meter]);
    expect(ctx.made.some(n => n.to.includes(ctx.destination))).toBe(false);
  });

  it('plays a sound with a place through a panner at that place, and one without straight into its bus', () => {
    const far = { referenceM: 12, maxM: 150 };
    const { ctx, mixer, player } = playerOf({
      engine: drone(PRIORITY.OWN_ACTION, { positional: true, ...far }),
      menu: drone(PRIORITY.AMBIENT),
    });
    player.unlock();
    player.ears.set(0, 2, 10, 0, 0, -1); // the camera, 10 m south of the village's middle, looking north
    const bus = mixer.input(BUS.EFFECTS) as unknown as FakeNode;

    const engine = player.play('engine', {}, { x: 3, y: 1, z: 4 });
    const [place] = ctx.of('place');
    expect(place).toMatchObject({ panningModel: 'equalpower', distanceModel: 'inverse', refDistance: 12 });
    expect([place.positionX.value, place.positionY.value, place.positionZ.value]).toEqual([3, 1, 4]);
    // straight ahead a panner sends 0.71 of a sound to each ear: made up after it, so a place costs no level
    const makeup = place.to[0] as FakeNode;
    expect(makeup.gain.value).toBeCloseTo(Math.SQRT2, 6);
    expect(makeup.to).toEqual([bus]);
    const voiceOut = ctx.of('gain').find(n => n.to.includes(place));
    expect(voiceOut).toBeDefined();

    ctx.currentTime = 1;
    engine?.moveTo({ x: 5, y: 1, z: 2 });
    expect([place.positionX.target, place.positionY.target, place.positionZ.target]).toEqual([5, 1, 2]);

    // a patch with no place stays flat whatever it is given, and so does one with a place played at none
    player.play('menu', {}, { x: 3, y: 1, z: 4 });
    player.play('engine');
    expect(ctx.of('place')).toHaveLength(1);

    engine?.stop();
    ctx.endSources();
    expect(place.isDisconnected).toBe(true);
    expect(makeup.isDisconnected).toBe(true);
  });

  it('plays every sound flat with place=off, and as a head hears it with place=hrtf', () => {
    const sounds = { engine: drone(PRIORITY.OWN_ACTION, { positional: true, referenceM: 12, maxM: 150 }) };
    const off = playerOf(sounds);
    off.player.placing = PlaceSetting.OFF;
    off.player.unlock();
    expect(off.player.play('engine', {}, { x: 3, y: 1, z: 4 })).not.toBeNull();
    expect(off.ctx.of('place')).toEqual([]);

    const head = playerOf(sounds);
    head.player.placing = PlaceSetting.HRTF;
    head.player.unlock();
    head.player.play('engine', {}, { x: 3, y: 1, z: 4 });
    const [place] = head.ctx.of('place');
    expect(place.panningModel).toBe('HRTF');
    expect((place.to[0] as FakeNode).gain.value).toBe(1); // a head's panner loses no level straight ahead
  });

  it('with the voices full, keeps playing loops from a new one of their tier, and gives the farther up to a higher', () => {
    const placed = { positional: true, referenceM: 12, maxM: 150 };
    const { ctx, player } = playerOf(
      { car: drone(PRIORITY.OWN_ACTION, placed), siren: drone(PRIORITY.WARNING, { ...placed, maxM: 400 }) },
      2,
    );
    player.unlock();
    player.ears.set(0, 0, 0, 0, 0, -1);
    player.play('car', {}, { x: 0, y: 0, z: -80 });
    player.play('car', {}, { x: 0, y: 0, z: -20 });
    // a loop of their tier doesn't start, nearer or farther: a loop cut off is a gap that asks again
    expect(player.play('car', {}, { x: 0, y: 0, z: -5 })).toBeNull();
    expect(player.play('car', {}, { x: 0, y: 0, z: -140 })).toBeNull();
    expect(player.play('siren', {}, { x: 0, y: 0, z: -300 })).not.toBeNull();
    expect(ctx.of('oscillator').map(n => n.stopAt !== null)).toEqual([true, false, false]); // the one 80 m off was cut
  });

  it('plays a voice its caller builds under the same budget, at its place, and frees its slot as it ends', () => {
    const { ctx, player } = playerOf({ siren: drone(PRIORITY.WARNING) }, 1);
    player.unlock();
    player.ears.set(0, 2, 10, 0, 0, -1);
    const built = {
      ended: null as (() => void) | null,
      isEnding: false,
      start: vi.fn(),
      stop: vi.fn(),
      cut: vi.fn(),
      setInputs: vi.fn(),
      destination: null as unknown,
    };
    const engineMix = mix(PRIORITY.OWN_ACTION, { positional: true, referenceM: 12, maxM: 150 });
    const voice = player.playBuilt(
      'engine-recorded',
      engineMix,
      out => {
        built.destination = out.destination;
        return built;
      },
      { revs: 0.5 },
      { x: 3, y: 1, z: 4 },
    );
    expect(voice).not.toBeNull();
    const [place] = ctx.of('place');
    expect(built.destination).toBe(place); // into its place in the world, which goes on to the bus
    expect(built.start).toHaveBeenCalledWith(expect.any(Number), { revs: 0.5 });
    expect(player.state.voices).toBe(1);

    voice?.moveTo({ x: 5, y: 1, z: 2 });
    expect([place.positionX.target, place.positionY.target, place.positionZ.target]).toEqual([5, 1, 2]);
    expect(player.play('siren')).not.toBeNull(); // it matters more: the built voice is cut for it
    expect(built.cut).toHaveBeenCalled();

    expect(player.playBuilt('engine-recorded', engineMix, () => built)).toBeNull(); // the voices are full
    built.ended?.();
    expect(player.state.voices).toBe(1); // only the siren's
    expect(place.isDisconnected).toBe(true); // its place is let go with it
  });

  it('with the voices full, gives a new loop a one-shot’s voice of its tier, and a fading loop’s to a one-shot', () => {
    const shot = definePatch({ ...drone(PRIORITY.OWN_ACTION), isLoop: false });
    const placed = { positional: true, referenceM: 12, maxM: 150 };
    const { ctx, player } = playerOf({ door: shot, engine: drone(PRIORITY.OWN_ACTION, placed) }, 1);
    player.unlock();
    player.ears.set(0, 0, 0, 0, 0, -1);
    player.play('door');
    // the engine is 12 m off and the door flat at 0 m: the door still goes, as the one-shot of the two
    const engine = player.play('engine', {}, { x: 0, y: 0, z: -12 });
    expect(engine).not.toBeNull();
    expect(ctx.of('oscillator').map(n => n.stopAt !== null)).toEqual([true, false]);

    // got out: the engine fades, and its fade no longer holds the voice against the door shutting
    expect(player.play('door')).toBeNull();
    engine?.stop();
    expect(player.play('door')).not.toBeNull();
  });

  // the place's beds read these three to start only into a free voice, never over the console's audition of
  // themselves, and to come back at once after sound is switched off and on, rather than waiting as after a voice taken
  it('has room only with a voice free, counting a loop that is fading out until it ends', () => {
    const { ctx, player } = playerOf({ hum: drone(PRIORITY.AMBIENT), buzz: drone(PRIORITY.AMBIENT) }, 2);
    player.unlock();
    expect(player.hasRoom).toBe(true);
    const hum = player.play('hum');
    expect(player.hasRoom).toBe(true);
    player.play('buzz');
    expect(player.hasRoom).toBe(false);

    hum?.stop();
    expect(player.hasRoom).toBe(false);
    ctx.endSources();
    expect(player.hasRoom).toBe(true);
  });

  it('says a sound is playing while a voice of it plays, fading out or not, and by its id only', () => {
    const { ctx, player } = playerOf({ hum: drone(PRIORITY.AMBIENT), buzz: drone(PRIORITY.AMBIENT) });
    player.unlock();
    expect(player.isPlaying('hum')).toBe(false);
    const hum = player.play('hum');
    expect(player.isPlaying('hum')).toBe(true);
    expect(player.isPlaying('buzz')).toBe(false);

    hum?.stop();
    expect(player.isPlaying('hum')).toBe(true);
    ctx.endSources();
    expect(player.isPlaying('hum')).toBe(false);
  });

  it('counts each time sound is switched off, and not a voice taken for one that matters more', () => {
    const { player } = playerOf({ bed: drone(PRIORITY.AMBIENT), engine: drone(PRIORITY.OWN_ACTION) }, 1);
    player.unlock();
    player.play('bed');
    expect(player.play('engine')).not.toBeNull(); // takes the bed's voice
    expect(player.isPlaying('bed')).toBe(false);
    expect(player.timesSwitchedOff).toBe(0);

    player.enabled = false;
    player.enabled = true;
    expect(player.timesSwitchedOff).toBe(1);
    player.enabled = true; // already on: not switched off again
    expect(player.timesSwitchedOff).toBe(1);
  });

  it('stops a loop through what play gives back', () => {
    const { ctx, player } = playerOf({ hum: drone(PRIORITY.OWN_ACTION) });
    player.unlock();
    const hum = player.play('hum');
    hum?.stop();
    ctx.endSources();
    expect(player.state.voices).toBe(0);
  });
});

describe('Mixer', () => {
  it('holds its volumes before there is a context, and makes each strip at the volume it has', () => {
    const mixer = new Mixer();
    mixer.master.volume = 0.7;
    mixer.buses[BUS.ENGINE].volume = 0.5;
    mixer.buses[BUS.VOICE].muted = true;
    expect(() => mixer.input(BUS.UI)).toThrow('the mixer has no audio context yet');

    const ctx = fakeContext();
    mixer.connect(ctx.asContext);
    const [limiter] = ctx.of('shaper');
    expect(limiter.to[0]).toBe(ctx.destination);
    // the master, then the headroom ahead of the limiter
    const headroom = ctx.of('gain').find(n => n.to.includes(limiter)) as FakeNode;
    expect(headroom.gain.value).toBe(0.25);
    const master = ctx.of('gain').find(n => n.to.includes(headroom)) as FakeNode;
    expect(master.gain.value).toBe(0.7);
    const engine = mixer.input(BUS.ENGINE) as unknown as FakeNode;
    // by way of the cabin and the space, which the world's buses are heard in (space.test.ts)
    const space = (((engine.to[0] as FakeNode).to[0] as FakeNode).to[0] as FakeNode).to[0] as FakeNode;
    expect(space.to.includes(master)).toBe(true);
    expect(engine.gain.value).toBe(0.5);
    expect((mixer.input(BUS.VOICE) as unknown as FakeNode).gain.value).toBe(0);
  });

  it('glides a volume moved while sound plays, holds it inside 0 to 1, and mutes without losing it', () => {
    const mixer = new Mixer();
    const ctx = fakeContext();
    mixer.connect(ctx.asContext);
    const ui = mixer.buses[BUS.UI];
    const node = mixer.input(BUS.UI) as unknown as FakeNode;
    ctx.currentTime = 2;
    ui.volume = 0.4;
    expect(node.gain.scheduled).toEqual([['setTargetAtTime', 0.4, 2, 0.015]]);
    ui.volume = 3;
    expect(ui.volume).toBe(1);
    ui.volume = Number.NaN;
    expect(ui.volume).toBe(1);
    ui.volume = 0.4;
    ui.muted = true;
    expect(node.gain.target).toBe(0);
    expect(ui.volume).toBe(0.4);
    ui.muted = false;
    expect(ui.muted).toBe(false);
    expect(node.gain.target).toBe(0.4);
  });

  it('rounds the loudest peaks off under 1, up to 12 dB over, and leaves the rest as it is', () => {
    const ctx = fakeContext();
    new Mixer().connect(ctx.asContext);
    const curve = ctx.of('shaper')[0].curve as Float32Array;
    // the mix comes in a quarter as loud: the curve's −1..1 is the mix's −4..4
    const at = (mix: number) => curve[Math.round(((mix / 4 + 1) / 2) * (curve.length - 1))];
    expect(at(0.5)).toBeCloseTo(0.5, 2);
    expect(at(-0.5)).toBeCloseTo(-0.5, 2);
    expect(at(1)).toBeLessThan(1);
    expect(at(1)).toBeGreaterThan(0.9);
    expect(at(2)).toBeGreaterThan(at(1)); // past full scale it still rises, where a hard clip would hold flat
    expect(at(4)).toBeLessThanOrEqual(1);
  });
});
