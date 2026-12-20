import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Mixer } from '#game/audio/mixer.svelte';
import { MusicPlayer } from '#game/audio/music';
import { SoundPlayer } from '#game/audio/player';
import { midiHz } from '#game/sim/sounds/instruments';
import { FILTER } from '#game/sim/sounds/kinds';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
import { definePiece } from '#game/sim/sounds/music';
import { BUS } from '#game/sim/sounds/patch';
import { type FakeNode, fakeContext } from './fake-context';

// the reed's gate opens to this at a note of full loudness (instruments.ts)
const GATE_TOP = 0.3;
const TICK_MS = 25;

// one bar of 4/4 at 120 bpm, half a second a beat: a lead and a bass, and a sting
const tune = definePiece({
  id: 'tune',
  bpm: 120,
  swing: 0,
  beatsPerBar: 4,
  loopBars: 1,
  voices: { lead: { patch: SOUND.INSTRUMENT_REED, gainDb: 0 }, bass: { patch: SOUND.INSTRUMENT_REED, gainDb: -6 } },
  tracks: [
    {
      voice: 'lead',
      notes: [
        [0, 60, 0.5],
        [1, 62, 1, 0.5],
        [3, 64, 1],
      ],
    },
    { voice: 'bass', notes: [[0, 36, 4]] },
  ],
  stings: { won: [{ voice: 'lead', notes: [[0, 72, 1]] }] },
});
const other = { ...tune, id: 'other' };

function setup({ soundOn = true, maxVoices = 4 } = {}) {
  const ctx = fakeContext();
  const mixer = new Mixer();
  const sound = new SoundPlayer({
    sounds: SOUNDS,
    mixer,
    budget: 16,
    rnd: () => 0.5,
    makeContext: () => ctx.asContext,
  });
  sound.enabled = soundOn;
  sound.unlock();
  vi.runOnlyPendingTimers(); // the player's own: its noise made, or the context put to sleep
  ctx.currentTime = 10;
  const music = new MusicPlayer({ pieces: { tune, other }, sound, mixer, maxVoices });
  // each instrument voice is the reed's two inputs, its note and then its gate
  const inputs = () => ctx.of('constant');
  const line = (i: number) => ({ note: inputs()[2 * i].offset, gate: inputs()[2 * i + 1].offset });
  // the clock runs to `toS`, the timer ticking as it goes
  const runTo = (toS: number) => {
    while (ctx.currentTime < toS - 1e-9) {
      ctx.currentTime = Math.min(toS, ctx.currentTime + TICK_MS / 1000);
      vi.advanceTimersByTime(TICK_MS);
    }
  };
  return { ctx, sound, mixer, music, line, runTo };
}

const times = (scheduled: (string | number)[][]) => scheduled.map(s => s[2] as number);

describe('MusicPlayer', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('sets only the notes due in the next tenth of a second, a note as its pitch and then its gate', () => {
    const { music, line, runTo } = setup();
    expect(music.play('tune', 'gallery')).toBe(true);
    // it starts a moment after it is asked for, at 10.05: the first notes are set at once
    const lead = line(0);
    expect(lead.note.scheduled.at(-1)).toEqual(['setValueAtTime', expect.closeTo(midiHz(60), 6), 10.05]);
    expect(lead.gate.scheduled.slice(-2)).toEqual([
      ['setValueAtTime', 0, 10.05],
      ['linearRampToValueAtTime', GATE_TOP, expect.closeTo(10.055, 9)],
    ]);
    expect(line(1).note.scheduled.at(-1)?.[1]).toBeCloseTo(midiHz(36), 6);
    // its end, at 10.3, isn't set yet: it is more than a tenth of a second off
    expect(Math.max(...times(lead.gate.scheduled))).toBeLessThan(10.1);

    runTo(10.2);
    // now it is: the gate shuts in the ramp before the note's end, and the next note waits for its own window
    expect(lead.gate.scheduled.slice(-2)).toEqual([
      ['setValueAtTime', GATE_TOP, expect.closeTo(10.295, 9)],
      ['linearRampToValueAtTime', 0, expect.closeTo(10.3, 9)],
    ]);
    runTo(10.6);
    expect(lead.note.scheduled.at(-1)?.[1]).toBeCloseTo(midiHz(62), 6);
    expect(lead.gate.scheduled.at(-1)).toEqual(['linearRampToValueAtTime', GATE_TOP * 0.5, expect.closeTo(10.555, 9)]);
    // every value set at most a look-ahead past the clock
    for (const { note, gate } of [line(0), line(1)])
      expect(Math.max(...times(note.scheduled), ...times(gate.scheduled))).toBeLessThanOrEqual(10.6 + 0.1);
  });

  it('holds one voice a track for the whole piece, outside the sounds’ budget, and loops', () => {
    const { ctx, sound, music, line, runTo } = setup();
    music.play('tune', 'gallery');
    runTo(14.2);
    expect(ctx.of('constant')).toHaveLength(4);
    expect(sound.state.voices).toBe(0);
    // the second time round, the first note again at 10.05 + 2 s
    expect(line(0).note.scheduled.some(([, hz, at]) => at === 12.05 && Math.abs(hz - midiHz(60)) < 1e-6)).toBe(true);
    expect(music.state).toEqual({ piece: 'tune', sting: null, bar: 2 });
  });

  it('plays only as many tracks as it has voices for', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { ctx, music } = setup({ maxVoices: 1 });
    music.play('tune', 'gallery');
    expect(ctx.of('constant')).toHaveLength(2);
    expect(warn).toHaveBeenCalledWith('Music: tune has 2 tracks; 1 are played');
    warn.mockRestore();
  });

  it('is one slot: the last to ask plays, and only who asked stops it', () => {
    const { ctx, music } = setup();
    music.play('tune', 'gallery');
    expect(music.stop('kiosk')).toBe(false);
    expect(music.play('tune', 'kiosk')).toBe(true); // the same piece plays on, now the kiosk's
    expect(ctx.of('constant')).toHaveLength(4);
    expect(music.stop('gallery')).toBe(false);
    music.play('other', 'race');
    expect(music.state?.piece).toBe('other');
    expect(ctx.of('gain').filter(g => g.gain.target === 0).length).toBeGreaterThan(0); // the tune's voices fade out
    expect(music.stop('kiosk')).toBe(false);
    expect(music.stop('race')).toBe(true);
    expect(music.state).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    expect(music.play('nothing', 'race')).toBe(false);
  });

  it('plays a sting once, which nobody’s stop cuts, and then the slot is empty', () => {
    const { music, line, runTo } = setup();
    music.play('tune', 'gallery');
    runTo(11);
    expect(music.sting('tune', 'lost')).toBe(false);
    expect(music.sting('tune', 'won')).toBe(true);
    expect(music.state).toEqual({ piece: 'tune', sting: 'won', bar: 0 });
    expect(music.stop('gallery')).toBe(false);
    const sting = line(2); // its own voices, after the tune's two
    expect(sting.note.scheduled.at(-1)?.[1]).toBeCloseTo(midiHz(72), 6);
    runTo(11.7);
    expect(music.state).toBeNull();
    expect(sting.gate.scheduled.at(-1)).toEqual(['linearRampToValueAtTime', 0, expect.closeTo(11.55, 9)]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('changes tempo at the next bar, leaving what is set where it is', () => {
    const { music, line, runTo } = setup();
    music.play('tune', 'gallery');
    runTo(10.6);
    expect(music.setTempo(240)).toBe(true);
    runTo(13);
    const lead = line(0).note.scheduled;
    const at = (midi: number) => lead.filter(([, hz]) => Math.abs((hz as number) - midiHz(midi)) < 1e-6).map(s => s[2]);
    // the first bar at 120: its last note on beat 3, at 10.05 + 1.5 s; then 240 from the bar, at 12.05
    expect(at(64)[0]).toBeCloseTo(11.55, 9);
    expect(at(60).slice(0, 2)).toEqual([10.05, 12.05]);
    expect(at(62)[1]).toBeCloseTo(12.3, 9); // beat 1 of the second bar, a quarter second in
    expect(music.state?.bar).toBe(1);
  });

  it('applies a tempo change still waiting for its bar when sound goes off, so it holds from the restart', () => {
    const { ctx, sound, music, line, runTo } = setup();
    music.play('tune', 'gallery');
    runTo(10.6);
    expect(music.setTempo(240)).toBe(true); // waits for the bar at beat 4
    sound.enabled = false;
    vi.advanceTimersByTime(TICK_MS); // the voices are cut, and the piece waits to start over
    ctx.currentTime = 11;
    sound.enabled = true;
    music.wake();
    runTo(11.5);
    // the restart's own voices: the lead's beat 1 at 240, a quarter second after it starts at 11.05, not half a second
    const lead = line(2).note.scheduled;
    const at62 = lead.filter(([, hz]) => Math.abs((hz as number) - midiHz(62)) < 1e-6).map(s => s[2]);
    expect(at62[0]).toBeCloseTo(11.3, 9);
  });

  it('drops what fell due while its timer stalled, lets the held notes go, and goes on from now', () => {
    const { ctx, music, line } = setup();
    music.play('tune', 'gallery');
    const bass = line(1);
    expect(bass.gate.scheduled.at(-1)?.[0]).toBe('linearRampToValueAtTime'); // the bass holds its note
    const set = line(0).note.scheduled.length;
    ctx.currentTime = 11.2; // the timer stalled past the lead's notes at 10.05 and 10.55
    vi.advanceTimersByTime(TICK_MS);
    expect(
      line(0)
        .note.scheduled.slice(set)
        .map(s => s[2]),
    ).toEqual([]);
    expect(bass.gate.scheduled.slice(-2)).toEqual([
      ['setValueAtTime', GATE_TOP, 11.2],
      ['linearRampToValueAtTime', 0, expect.closeTo(11.205, 9)],
    ]);
    // beat 3's note, at 11.55, comes as it would have
    ctx.currentTime = 11.5;
    vi.advanceTimersByTime(TICK_MS);
    expect(line(0).note.scheduled.at(-1)?.[2]).toBeCloseTo(11.55, 9);
  });

  it('with sound off makes nothing and runs no timer, and starts when sound comes on', () => {
    const { ctx, sound, music } = setup({ soundOn: false });
    expect(music.play('tune', 'gallery')).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    expect(ctx.made).toHaveLength(0);
    sound.enabled = true;
    sound.unlock();
    music.wake();
    expect(ctx.of('constant')).toHaveLength(4);
    sound.enabled = false; // the voices are cut, and the timer stops at its next tick
    vi.advanceTimersByTime(TICK_MS);
    vi.runOnlyPendingTimers(); // the player's: its noise, and the context put to sleep
    expect(vi.getTimerCount()).toBe(0);
    expect(music.state?.piece).toBe('tune');
  });

  it('is as loud as the music bus’s fader', () => {
    const { mixer, music } = setup();
    music.volume = 0.25;
    expect(mixer.buses[BUS.MUSIC].volume).toBe(0.25);
    expect(mixer.buses[BUS.EFFECTS].volume).toBe(1);
    expect(music.volume).toBe(0.25);
  });

  it('plays on the music bus, through a loudspeaker’s band straight into the master', () => {
    const mixer = new Mixer();
    const ctx = fakeContext();
    mixer.connect(ctx.asContext);
    const bus = mixer.input(BUS.MUSIC) as unknown as FakeNode;
    const low = bus.to[0] as FakeNode;
    const high = low.to[0] as FakeNode;
    expect([low.type, low.frequency.value, high.type, high.frequency.value]).toEqual([
      FILTER.HIGHPASS,
      250,
      FILTER.LOWPASS,
      5000,
    ]);
    expect(high.to[0]).toBe((mixer.input(BUS.UI) as unknown as FakeNode).to[0]);
  });
});
