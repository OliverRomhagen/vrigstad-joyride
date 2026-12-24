import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlayingSound } from '#game/audio/player';
import { registerSoundCommands, SOUND_REFUSAL } from '#game/audio/sound-commands';
import type { InputShares } from '#game/audio/voice';
import { Commands } from '#game/commands';
import { SoundBank } from '#game/sim/sounds/bank';
import { KIND, KNOB, type Knob, WAVE } from '#game/sim/sounds/kinds';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
import { BUS, definePatch, OUT, PRIORITY } from '#game/sim/sounds/patch';

const hum = definePatch({
  modules: {
    tone: { kind: KIND.OSCILLATOR, wave: WAVE.SINE, frequencyHz: 220 },
    level: { kind: KIND.GAIN, gain: 0.5 },
  },
  wires: [
    { from: 'tone', to: 'level' },
    { from: 'level', to: OUT },
  ],
  isLoop: true,
  mix: { bus: BUS.AMBIENCE, gainDb: -6, positional: false, maxVoices: 1, priority: PRIORITY.WORLD },
});

// the console over a bank of two sounds and a stub player that remembers what it was asked
function console_() {
  const played: { id: string; shares?: InputShares; stopped: boolean }[] = [];
  const knobs: [id: string, module: string, knob: Knob, value: number][] = [];
  const player = {
    refuses: false,
    live: true,
    play(id: string, shares?: InputShares): PlayingSound | null {
      if (player.refuses) return null;
      const voice = { id, shares, stopped: false };
      played.push(voice);
      const stop = () => {
        voice.stopped = true;
      };
      return { stop, cut: () => {}, setInputs: () => {}, moveTo: () => {}, isEnding: false };
    },
    setKnob(id: string, module: string, knob: Knob, value: number) {
      knobs.push([id, module, knob, value]);
      return player.live;
    },
  };
  const bank = new SoundBank({ [SOUND.CLICK]: SOUNDS[SOUND.CLICK], hum });
  const c = new Commands();
  registerSoundCommands(c, bank, player);
  return { c, bank, player, played, knobs };
}

describe('sound command', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('lists the sounds with what each is and its bus, also as `sound list`', () => {
    const { c } = console_();
    expect(c.run('sound')).toBe('click: a one-shot on ui\nhum: a loop on ambience');
    expect(c.run('sound list')).toBe(c.run('sound'));
  });

  it('plays a one-shot, and a loop for a few seconds with its inputs in the middle', () => {
    const { c, played } = console_();
    expect(c.run('sound play click')).toBe('Playing click.');
    expect(played[0]).toMatchObject({ id: 'click', stopped: false });

    expect(c.run('sound play hum')).toBe('Playing hum for 3 s.');
    // and the tyres on a road
    expect(played[1].shares).toEqual({
      revs: 0.5,
      throttle: 0.5,
      overrun: 0.5,
      boost: 0.5,
      kick: 0,
      speed: 0.5,
      starter: 0,
      damage: 0.5,
      skid: 0.5,
      tread: 0.5,
      charge: 0.5,
      spark: 0,
      hard: 1,
      gravel: 0,
      grass: 0,
      impact: 0.5,
      wheel: 0.5,
      // and a place half around you, at a middling hour and wind
      presence: 0.5,
      chorus: 0.5,
      wind: 0.5,
      // and an instrument holding the middle of its keys, its gate half open
      note: 0.5,
      gate: 0.5,
      // a spinning gun half up to speed and half hot, firing half the time
      spin: 0.5,
      heat: 0.5,
      trigger: 0.5,
      // and a siren wailing at rest, neither coming nor going
      approach: 0.5,
      yelp: 0,
    });
    vi.advanceTimersByTime(2900);
    expect(played[1].stopped).toBe(false);
    vi.advanceTimersByTime(200);
    expect(played[1].stopped).toBe(true);

    expect(c.run('sound play hum 0.5')).toBe('Playing hum for 0.5 s.');
    vi.advanceTimersByTime(600);
    expect(played[2].stopped).toBe(true);
  });

  it('says so when a sound doesn’t play', () => {
    const { c, player } = console_();
    player.refuses = true;
    expect(c.execute('sound play click')).toEqual({
      ok: false,
      code: SOUND_REFUSAL.NOT_PLAYED,
      text: 'click didn’t play: sound is off, the game hasn’t started, or the voices are full.',
    });
  });

  it('shows a sound’s modules with their knobs as `sound set` names them', () => {
    const { c } = console_();
    expect(c.run('sound show hum')).toBe(
      'tone (oscillator): frequency-hz 220 Hz, detune-cents 0 ct, ratio 1 ×\nlevel (gain): gain 0.5 ×',
    );
  });

  it('changes a knob in the sound and in what is playing, and gives the changed patch as code', () => {
    const { c, bank, knobs, player } = console_();
    expect(c.run('sound set hum tone.frequency-hz 330')).toBe('hum tone.frequency-hz is 330.');
    expect(knobs).toEqual([['hum', 'tone', KNOB.FREQUENCY_HZ, 330]]);
    expect(c.run('sound')).toBe('click: a one-shot on ui\nhum: a loop on ambience, changed');
    expect(JSON.parse(c.run('sound copy hum'))).toEqual(bank.patches.hum);
    expect(JSON.parse(c.run('sound copy hum')).modules.tone.frequencyHz).toBe(330);

    player.live = false; // nothing of it is playing
    expect(c.run('sound set hum level.gain 0,8')).toBe('hum level.gain is 0.8. Heard from its next play.');
  });

  it('refuses a value the patch can’t play, a knob the module lacks and a name that isn’t module.knob', () => {
    const { c, bank, knobs } = console_();
    const refused = (line: string) => {
      const outcome = c.execute(line);
      expect(outcome).toMatchObject({ ok: false, code: SOUND_REFUSAL.BAD_VALUE });
      return outcome.text;
    };
    expect(refused('sound set hum tone.frequency-hz 50000')).toBe(
      'tone (oscillator): frequencyHz 50000 is outside 1..20000 Hz',
    );
    expect(refused('sound set hum tone.cutoff-hz 500')).toBe('tone (oscillator) has no knob "cutoff-hz"');
    expect(refused('sound set hum ghost.gain 1')).toBe('hum has no module "ghost"');
    expect(refused('sound set hum frequency 500')).toBe(
      'Name the knob as module.knob, as `sound show hum` lists them.',
    );
    expect(refused('sound set hum tone.pitch 500')).toBe(
      'Name the knob as module.knob, as `sound show hum` lists them.',
    );
    expect(knobs).toEqual([]);
    expect(bank.isChanged('hum')).toBe(false);
  });

  it('puts one sound back, or every sound', () => {
    const { c, bank } = console_();
    c.run('sound set hum level.gain 0.9');
    c.run('sound set click tone.frequency-hz 900');
    expect(c.run('sound reset hum')).toBe('hum is as the code has it.');
    expect([bank.isChanged('hum'), bank.isChanged(SOUND.CLICK)]).toEqual([false, true]);
    expect(c.run('sound reset')).toBe('Every sound is as the code has it.');
    expect(bank.isChanged(SOUND.CLICK)).toBe(false);
  });

  it('is for dev mode', () => {
    const c = new Commands({ allowed: access => access === 'player' });
    registerSoundCommands(c, new SoundBank({ hum }), { play: () => null, setKnob: () => false });
    expect(c.execute('sound')).toMatchObject({ ok: false });
  });
});

describe('SoundBank', () => {
  it('starts as a copy of the library, and never changes the library', () => {
    const bank = new SoundBank({ hum });
    expect(bank.ids).toEqual(['hum']);
    expect(bank.patches.hum).toEqual(hum);
    expect(bank.patches.hum).not.toBe(hum);
    expect(bank.set('hum', 'level', KNOB.GAIN, 1)).toEqual([]);
    expect(hum.modules.level).toEqual({ kind: KIND.GAIN, gain: 0.5 });
    expect(bank.set('honk', 'level', KNOB.GAIN, 1)).toEqual(['no sound "honk"']);
    expect(bank.set('hum', 'constructor', KNOB.GAIN, 1)).toEqual(['hum has no module "constructor"']);
    expect(bank.isChanged('honk')).toBe(false);
  });

  it('keeps the same object for the player to read, with a new patch under a changed sound’s id', () => {
    const bank = new SoundBank({ hum });
    const { patches } = bank;
    const before = patches.hum;
    bank.set('hum', 'level', KNOB.GAIN, 1);
    expect(bank.patches).toBe(patches);
    expect(patches.hum).not.toBe(before);
    expect(before.modules.level).toEqual({ kind: KIND.GAIN, gain: 0.5 }); // a voice playing the old one keeps it
  });
});
