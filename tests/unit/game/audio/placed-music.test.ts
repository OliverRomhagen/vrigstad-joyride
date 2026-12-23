import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Mixer } from '#game/audio/mixer.svelte';
import { MusicPlayer } from '#game/audio/music';
import { PlaceSetting, type WorldPoint } from '#game/audio/place';
import { MUSIC_HEARD_FROM_M, MUSIC_LET_GO_M, type MusicSource, PlacedMusic, toneHz } from '#game/audio/placed-music';
import { SoundPlayer } from '#game/audio/player';
import { midiHz } from '#game/sim/sounds/instruments';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
import { definePiece } from '#game/sim/sounds/music';
import { BUS } from '#game/sim/sounds/patch';
import { type FakeNode, fakeContext } from './fake-context';

const TICK_MS = 25;

// one bar of 4/4 at 120 bpm, half a second a beat: a note on each beat
const tune = definePiece({
  id: 'tune',
  bpm: 120,
  swing: 0,
  beatsPerBar: 4,
  loopBars: 1,
  voices: { lead: { patch: SOUND.INSTRUMENT_REED, gainDb: 0 } },
  tracks: [
    {
      voice: 'lead',
      notes: [
        [0, 60, 1],
        [1, 62, 1],
        [2, 64, 1],
        [3, 65, 1],
      ],
    },
  ],
  stings: {},
});
const other = { ...tune, id: 'other' };

/** A source standing at a point that a test moves. */
function sourceAt(x: number, z: number, piece = 'tune') {
  const point = { x, y: 0, z, on: true };
  const source: MusicSource = {
    piece,
    at(out: WorldPoint) {
      out.x = point.x;
      out.y = point.y;
      out.z = point.z;
      return point.on;
    },
  };
  return { point, source };
}

function setup({
  placing = null as PlaceSetting | null,
  now = null as (() => number) | null,
  yieldsToScore = false,
} = {}) {
  const ctx = fakeContext();
  const mixer = new Mixer();
  const sound = new SoundPlayer({
    sounds: SOUNDS,
    mixer,
    budget: 16,
    rnd: () => 0.5,
    makeContext: () => ctx.asContext,
  });
  sound.placing = placing;
  sound.unlock();
  vi.runOnlyPendingTimers();
  ctx.currentTime = 10;
  sound.ears.set(0, 0, 0, 0, 0, -1);
  const music = new MusicPlayer({ pieces: { tune, other }, sound, mixer, maxVoices: 4 });
  const placed = new PlacedMusic({
    pieces: { tune, other },
    sound,
    maxVoices: 4,
    scoreOn: () => music.isPlaying,
    yieldsToScore,
    now: now ?? (() => ctx.currentTime),
  });
  // the clock runs to `toS`, a frame and the timer each tick
  const runTo = (toS: number) => {
    while (ctx.currentTime < toS - 1e-9) {
      ctx.currentTime = Math.min(toS, ctx.currentTime + TICK_MS / 1000);
      placed.update(false);
      vi.advanceTimersByTime(TICK_MS);
    }
  };
  const nodes = (kind: string) => ctx.of(kind) as FakeNode[];
  // the fade of each source heard: the gains that play into a place, or straight into the world's music bus
  const busIn = () => mixer.input(BUS.WORLD_MUSIC) as unknown as FakeNode;
  const fades = () => {
    const placed = nodes('gain').filter(g => g.to.some(t => (t as FakeNode).kind === 'place'));
    return placed.length ? placed : nodes('gain').filter(g => g.to.includes(busIn()));
  };
  // the filter that plays into a fade
  const tones = () => nodes('filter').filter(f => fades().some(fade => f.to.includes(fade)));
  // every note set on every instrument's pitch, as [Hz, time]
  const pitches = () =>
    nodes('constant').flatMap(c =>
      c.offset.scheduled.filter(s => s[0] === 'setValueAtTime').map(s => [s[1], s[2]] as [number, number]),
    );
  return { ctx, sound, mixer, music, placed, runTo, nodes, busIn, fades, tones, pitches };
}

describe('PlacedMusic', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('plays the piece of a source in range from where it is, through a darkening filter into the world’s music bus', () => {
    const { placed, runTo, nodes, busIn, tones } = setup();
    placed.add(sourceAt(30, 0).source);
    runTo(10.1);
    expect(placed.state).toEqual({ heard: 'tune', sources: 1 });
    const [place] = nodes('place');
    expect(place.refDistance).toBe(8);
    expect(place.positionX.value).toBe(30);
    // the panner plays through its makeup into the bus
    expect((place.to[0] as FakeNode).to).toContain(busIn());
    // the instrument's voice plays into the filter, not into its own (music) bus
    const [tone] = tones();
    expect(tone.type).toBe('lowpass');
    expect(tone.frequency.value).toBeCloseTo(toneHz(30), 3);
  });

  it('isn’t heard out of range, and lets a source go only farther out than it came in', () => {
    const { placed, runTo } = setup();
    const { point, source } = sourceAt(MUSIC_HEARD_FROM_M + 5, 0);
    placed.add(source);
    runTo(10.1);
    expect(placed.state.heard).toBeNull();
    point.x = MUSIC_HEARD_FROM_M - 5;
    runTo(10.2);
    expect(placed.state.heard).toBe('tune');
    point.x = (MUSIC_HEARD_FROM_M + MUSIC_LET_GO_M) / 2;
    runTo(10.3);
    expect(placed.state.heard).toBe('tune');
    point.x = MUSIC_LET_GO_M + 5;
    runTo(10.4);
    expect(placed.state.heard).toBeNull();
  });

  it('joins the piece where it has got to since it was added, not from its start', () => {
    const { ctx, placed, runTo, pitches } = setup();
    const { point, source } = sourceAt(500, 0);
    placed.add(source); // its beat 0 at 10.0
    runTo(11.2); // beat 2.4 by now, out of range all the while
    point.x = 20;
    runTo(11.45);
    // the first note set is beat 3's, at 11.5: not beat 0's
    const tuneHz = [60, 62, 64, 65].map(midiHz);
    const notes = pitches().filter(([hz]) => tuneHz.some(n => Math.abs(n - hz) < 1e-6));
    expect(notes[0][1]).toBeCloseTo(11.5);
    expect(notes[0][0]).toBeCloseTo(midiHz(65), 6);
    expect(ctx.currentTime).toBeCloseTo(11.45);
  });

  it('hears only the nearest, keeps the one heard until another is clearly nearer, and fades the old one out', () => {
    const { placed, runTo, fades } = setup();
    placed.add(sourceAt(40, 0, 'tune').source);
    const near = sourceAt(0, 45, 'other');
    placed.add(near.source);
    runTo(10.1);
    expect(placed.state.heard).toBe('tune');
    near.point.z = 25; // 25 m against 40 counted as 30
    runTo(10.2);
    expect(placed.state.heard).toBe('other');
    const [old] = fades();
    expect(old.gain.scheduled.at(-1)).toEqual(['setTargetAtTime', 0, expect.any(Number), 0.15]);
    vi.advanceTimersByTime(1500);
    expect(old.isDisconnected).toBe(true);
  });

  it('rises from silence near the edge of its range, so a loud one neither pops in nor cuts out', () => {
    const { placed, runTo, fades } = setup();
    const { point, source } = sourceAt(MUSIC_HEARD_FROM_M - 6, 0);
    placed.add(source);
    runTo(10.1);
    expect(fades()[0].gain.target).toBeCloseTo(0.2); // 6 m in of the 30 it rises over
    point.x = MUSIC_HEARD_FROM_M - 40;
    runTo(10.2);
    expect(fades()[0].gain.target).toBe(1);
  });

  it('stands back under the game’s own music', () => {
    const { music, placed, runTo, fades } = setup();
    placed.add(sourceAt(20, 0).source);
    runTo(10.1);
    expect(fades()[0].gain.target).toBe(1);
    music.play('other', 'gallery');
    runTo(10.2);
    expect(fades()[0].gain.target).toBe(0.25);
  });

  it('plays as loud as its source asks', () => {
    const { placed, runTo, fades } = setup();
    let gain = 0.5;
    placed.add({ ...sourceAt(20, 0).source, gain: () => gain });
    runTo(10.1);
    expect(fades()[0].gain.target).toBe(0.5);
    gain = 2;
    runTo(10.2);
    expect(fades()[0].gain.target).toBe(2);
  });

  it('plays flat with ?place=off, quieter with distance all the same', () => {
    const { placed, runTo, nodes, fades } = setup({ placing: PlaceSetting.OFF });
    placed.add(sourceAt(32, 0).source);
    runTo(10.1);
    expect(nodes('place')).toHaveLength(0);
    expect(fades()[0].gain.target).toBeCloseTo(8 / 32);
  });

  it('lets its nodes go when sound is switched off, and is heard again once it is back on', () => {
    const { sound, placed, runTo, fades } = setup();
    placed.add(sourceAt(20, 0).source);
    runTo(10.1);
    const [fade] = fades();
    sound.enabled = false;
    placed.update(false);
    expect(placed.state.heard).toBeNull();
    // its nodes leave once the voices' cut has faded, not under it
    expect(fade.isDisconnected).toBe(false);
    vi.advanceTimersByTime(1500);
    expect(fade.isDisconnected).toBe(true);
    sound.enabled = true;
    runTo(10.2);
    expect(placed.state.heard).toBe('tune');
  });

  it('lets a source go when it is removed or falls silent', () => {
    const { placed, runTo } = setup();
    const remove = placed.add(sourceAt(20, 0).source);
    const quiet = sourceAt(30, 0, 'other');
    placed.add(quiet.source);
    runTo(10.1);
    remove();
    runTo(10.2);
    expect(placed.state).toEqual({ heard: 'other', sources: 1 });
    quiet.point.on = false;
    runTo(10.3);
    expect(placed.state.heard).toBeNull();
  });

  it('counts a source’s beat on the game’s clock, heard or not, sound on or off', () => {
    const { ctx, sound, placed } = setup();
    const { source } = sourceAt(500, 0);
    placed.add(source);
    sound.enabled = false;
    ctx.currentTime = 11.2;
    expect(placed.beatOf(source)).toBeCloseTo(2.4);
    expect(placed.beatOf(sourceAt(0, 0).source)).toBeNull();
  });

  it('puts the music back on its beat once the audio clock has stood still while the game’s ran on', () => {
    let gameS = 10;
    const { ctx, placed, fades } = setup({ now: () => gameS });
    placed.add(sourceAt(20, 0).source);
    placed.update(false);
    const [first] = fades();
    // iOS's interruption: the game's clock runs on two seconds, the audio clock a frame
    gameS += 2;
    ctx.currentTime += 0.02;
    placed.update(false);
    // the old one fades out, and the piece is heard again at once from a new one
    expect(first.gain.scheduled.at(-1)).toEqual(['setTargetAtTime', 0, expect.any(Number), 0.15]);
    expect(placed.state.heard).toBe('tune');
    vi.advanceTimersByTime(1500);
    expect(first.isDisconnected).toBe(true);
    expect(fades()).toHaveLength(1);
    expect(fades()[0]).not.toBe(first);
  });

  it('keeps playing under the pause menu, where only the audio clock runs, and joins the beat once unpaused', () => {
    let gameS = 10;
    const { ctx, placed, fades } = setup({ now: () => gameS });
    placed.add(sourceAt(20, 0).source);
    placed.update(false);
    const [first] = fades();
    for (let k = 0; k < 5; k++) {
      ctx.currentTime += 2; // the paused sky redraws now and then
      placed.update(true);
    }
    expect(fades()).toEqual([first]); // still the one heard, never rebuilt silent
    placed.update(false);
    expect(fades().at(-1)).not.toBe(first); // unpaused: back on the beat, once
    const rejoined = fades().at(-1);
    gameS += 1 / 60;
    ctx.currentTime += 1 / 60;
    placed.update(false);
    expect(fades().at(-1)).toBe(rejoined);
  });

  it('catches slow drift below 15 fps, but rebuilds no more than every few seconds', () => {
    let gameS = 10;
    const { ctx, placed, fades } = setup({ now: () => gameS });
    placed.add(sourceAt(20, 0).source);
    placed.update(false);
    let rebuilt = 0,
      last = fades().at(-1);
    // 5 fps: each frame is 0.2 s on the audio clock and 4/60 s of game time
    for (let f = 0; f < 5 * 20; f++) {
      ctx.currentTime += 0.2;
      gameS += 4 / 60;
      placed.update(false);
      if (fades().at(-1) !== last) {
        rebuilt++;
        last = fades().at(-1);
      }
    }
    expect(rebuilt).toBeGreaterThan(0); // the drift is caught
    expect(rebuilt).toBeLessThanOrEqual(20 / 3 + 1); // at most once every RESYNC_EVERY_S
  });

  it('on a phone, stops while the game’s own music plays, and comes back after it', () => {
    const { music, placed, runTo } = setup({ yieldsToScore: true });
    placed.add(sourceAt(20, 0).source);
    runTo(10.1);
    expect(placed.state.heard).toBe('tune');
    music.play('other', 'gallery');
    runTo(10.2);
    expect(placed.state.heard).toBeNull();
    music.stop('gallery');
    runTo(10.3);
    expect(placed.state.heard).toBe('tune');
  });

  it('warns of a source whose piece doesn’t exist, and never hears it', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { placed, runTo } = setup();
    placed.add(sourceAt(10, 0, 'nope').source);
    runTo(10.1);
    expect(warn).toHaveBeenCalledWith('Music: no piece "nope"');
    expect(placed.state).toEqual({ heard: null, sources: 0 });
    warn.mockRestore();
  });
});

describe('toneHz', () => {
  it('is open near, closed far, and halfway in pitch halfway between', () => {
    expect(toneHz(0)).toBe(6000);
    expect(toneHz(200)).toBeCloseTo(800);
    expect(toneHz(55)).toBeCloseTo(Math.sqrt(6000 * 800));
  });
});

describe('the Music setting', () => {
  it('turns the world’s music up and down with the game’s', () => {
    const mixer = new Mixer();
    const sound = new SoundPlayer({
      sounds: SOUNDS,
      mixer,
      budget: 16,
      rnd: () => 0.5,
      makeContext: () => fakeContext().asContext,
    });
    const music = new MusicPlayer({ pieces: {}, sound, mixer, maxVoices: 4 });
    music.volume = 0.3;
    expect(mixer.buses[BUS.WORLD_MUSIC].volume).toBe(0.3);
  });
});
