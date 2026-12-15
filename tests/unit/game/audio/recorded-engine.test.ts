import { describe, expect, it } from 'vitest';
import {
  loopShares,
  RecordedEngine,
  recordedShare,
  rpmOf,
  synthLevelDb,
  VOLVO240_LOOPS,
} from '#game/audio/recorded-engine';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { BUS, type Mix, PRIORITY } from '#game/sim/sounds/patch';

const RPMS = [1000, 2000, 4000];

describe('loopShares', () => {
  it('plays the lowest loop alone at and below its rpm', () => {
    expect(loopShares(RPMS, 1000)).toEqual([1, 0, 0]);
    expect(loopShares(RPMS, 300)).toEqual([1, 0, 0]);
  });

  it('plays the highest loop alone above its rpm', () => {
    expect(loopShares(RPMS, 6000)).toEqual([0, 0, 1]);
  });

  it('crossfades the two loops either side with equal power, halfway on a log scale', () => {
    const [low, mid, high] = loopShares(RPMS, Math.sqrt(2000 * 4000));
    expect(low).toBe(0);
    expect(mid).toBeCloseTo(Math.SQRT1_2);
    expect(high).toBeCloseTo(Math.SQRT1_2);
    expect(mid ** 2 + high ** 2).toBeCloseTo(1);
  });

  it('reaches a loop exactly at its own rpm', () => {
    const shares = loopShares(RPMS, 2000);
    expect(shares[0]).toBeCloseTo(0);
    expect(shares[1]).toBeCloseTo(1);
  });
});

describe('rpmOf', () => {
  it('maps the revs share from idle to the top, and under idle as the starter turns it', () => {
    expect(rpmOf(0)).toBe(900);
    expect(rpmOf(1)).toBeCloseTo(5500);
    expect(rpmOf(-0.7)).toBeLessThan(400);
  });

  it('keeps the Volvo loops lowest first, inside the revs it plays', () => {
    const rpms = VOLVO240_LOOPS.map(l => l.rpm);
    expect([...rpms].sort((a, b) => a - b)).toEqual(rpms);
    expect(rpms[0]).toBeGreaterThanOrEqual(rpmOf(0));
    expect(rpms.at(-1)).toBeLessThanOrEqual(rpmOf(1));
  });
});

describe('the handover to the synth', () => {
  it('gives the recording the engine near idle, the synth above, and neither while the starter turns it', () => {
    expect(recordedShare({ [GAME_INPUT.REVS]: 0 })).toBe(1);
    expect(recordedShare({ [GAME_INPUT.REVS]: 0.5 })).toBe(0);
    expect(recordedShare({ [GAME_INPUT.REVS]: 0, [GAME_INPUT.STARTER]: 1 })).toBe(0);
    const between = recordedShare({ [GAME_INPUT.REVS]: 0.15 });
    expect(between).toBeGreaterThan(0);
    expect(between).toBeLessThan(1);
  });

  it('leaves the catch to the synth, and brings the recording in as the revs reach idle', () => {
    expect(recordedShare({ [GAME_INPUT.REVS]: -0.55 })).toBe(0); // where the crank leaves the revs as it catches
    const rising = recordedShare({ [GAME_INPUT.REVS]: -0.05 });
    expect(rising).toBeGreaterThan(0);
    expect(rising).toBeLessThan(1);
  });

  it('turns the synth down with equal power: silent under the recording, at its own level above', () => {
    expect(synthLevelDb(-6, 1)).toBe(-Infinity);
    expect(synthLevelDb(-6, 0)).toBe(-6);
    expect(synthLevelDb(-6, Math.SQRT1_2)).toBeCloseTo(-6 - 3.01, 2);
  });

  it('sends the synth its level only when it moves, or when its voice is new, at the recording’s glide', () => {
    const sent: [string, number][] = [];
    const glides = new Set<number | undefined>();
    const player = {
      playBuilt: () => null,
      setLevel: (id: string, db: number, glideS?: number) => {
        sent.push([id, db]);
        glides.add(glideS);
        return true;
      },
    };
    const mix: Mix = { bus: BUS.ENGINE, gainDb: -6, positional: true, maxVoices: 1, priority: PRIORITY.OWN_ACTION };
    const engine = new RecordedEngine(
      player,
      VOLVO240_LOOPS,
      [],
      'engine-volvo',
      mix,
      () => true,
      () => 0,
    );
    const idle = { [GAME_INPUT.REVS]: 0 };
    engine.fade(idle, true, true);
    engine.fade(idle, false, true);
    expect(sent).toEqual([['engine-volvo', -Infinity]]);
    engine.fade(idle, true, true);
    engine.fade({ [GAME_INPUT.REVS]: 0.5 }, false, true);
    expect(sent.slice(1)).toEqual([
      ['engine-volvo', -Infinity],
      ['engine-volvo', -6],
    ]);
    expect(glides).toEqual(new Set([0.04]));
  });

  it('keeps the synth at its own level while the recording isn’t playing, so idle isn’t silent', () => {
    const sent: number[] = [];
    const player = {
      playBuilt: () => null,
      setLevel: (_id: string, db: number) => {
        sent.push(db);
        return true;
      },
    };
    const mix: Mix = { bus: BUS.ENGINE, gainDb: -6, positional: true, maxVoices: 1, priority: PRIORITY.OWN_ACTION };
    const engine = new RecordedEngine(
      player,
      VOLVO240_LOOPS,
      [],
      'engine-volvo',
      mix,
      () => true,
      () => 0,
    );
    const idle = { [GAME_INPUT.REVS]: 0 };
    engine.fade(idle, true, false);
    engine.fade(idle, false, true); // the recording is back: the synth goes under it
    expect(sent).toEqual([-6, -Infinity]);
  });
});
