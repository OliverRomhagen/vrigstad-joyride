import { describe, expect, it } from 'vitest';
import { approach } from '#game/sim/handling';
import { EXHAUSTS } from '#game/sim/parts/exhaust';
import { ENGINE_DEFAULTS, type EngineVoice } from '#game/sim/sounds/engine';
import { EXHAUST_ORDER, EXHAUST_TONE, exhaustVoice, LIFT_OFF, liftOffPops, newLiftOff } from '#game/sim/sounds/exhaust';
import {
  ENGINE_BY_MODEL,
  engineSoundFor,
  otherEngineSoundFor,
  POPS_ON_LIFT_OFF,
  SOUND,
  SOUNDS,
} from '#game/sim/sounds/library';

const VOLVO: EngineVoice = { idleHz: 21, topHz: 120, roughness: 0.14, brightHz: 800, boom: 1.7, pistons: 0.28 };
const LOUD_RASP: EngineVoice = { ...VOLVO, rasp: 0.6, boom: 1 };

/** the models that take an exhaust at Skroten: their registry entry has a place for one (sim/parts/exhaust.ts) */
const TAKES_EXHAUST = ['volvo240', 'saab900', 'xc70', 'impala1970', 'micra-k11', 'duett-epa'] as const;

describe('the exhausts’ tone', () => {
  it('has a step for each exhaust on the shelf, from the chrome tip to the straight pipe', () => {
    expect(EXHAUST_ORDER).toEqual([EXHAUSTS.CHROME_TIP, EXHAUSTS.TWIN, EXHAUSTS.SIDE, EXHAUSTS.KANON]);
    expect(Object.keys(EXHAUST_TONE).sort()).toEqual(Object.values(EXHAUSTS).sort());
  });

  it('makes each step louder and rougher than the one before, never quieter or tamer', () => {
    // the last with none of the exhaust's numbers of its own: the recipe's defaults
    const { boom: _boom, ...bare } = VOLVO;
    for (const voice of [VOLVO, LOUD_RASP, bare]) {
      let last: Required<Pick<EngineVoice, 'boom' | 'boomHz' | 'rasp'>> & { liftDb: number } = {
        ...ENGINE_DEFAULTS,
        ...voice,
        liftDb: 0,
      };
      for (const id of EXHAUST_ORDER) {
        const v = { ...ENGINE_DEFAULTS, ...exhaustVoice(voice, id), liftDb: EXHAUST_TONE[id].liftDb };
        expect(v.liftDb).toBeGreaterThan(last.liftDb);
        expect(v.boom).toBeGreaterThanOrEqual(last.boom);
        expect(v.rasp).toBeGreaterThan(last.rasp);
        // deeper, not higher: a bigger pipe booms lower
        expect(v.boomHz).toBeLessThanOrEqual(last.boomHz);
        last = v;
      }
    }
  });

  it('keeps the boom and the rasp inside the studio’s sliders, and the rest of the engine as it was', () => {
    const v = exhaustVoice({ ...VOLVO, boom: 1.9, rasp: 1 }, EXHAUSTS.KANON);
    expect(v.boom).toBeLessThanOrEqual(2);
    expect(v.rasp).toBeLessThanOrEqual(1.2);
    expect(v).toMatchObject({ idleHz: 21, topHz: 120, roughness: 0.14, brightHz: 800, pistons: 0.28 });
  });
});

describe('the engine a car with an exhaust plays', () => {
  it('is its own engine’s step for each exhaust, on every model that takes one, and the stock engine without', () => {
    for (const model of TAKES_EXHAUST) {
      const car = { type: 'volvo' as const, model, parts: {} };
      const stock = engineSoundFor(car);
      expect(stock).toBe(ENGINE_BY_MODEL[model]);
      const ids = new Set([stock]);
      for (const exhaust of EXHAUST_ORDER) {
        const id = engineSoundFor({ ...car, parts: { exhaust } });
        ids.add(id);
        const patch = SOUNDS[id];
        // the same nodes as the stock engine: a voice costs what it did
        expect(Object.keys(patch.modules)).toEqual(Object.keys(SOUNDS[stock].modules));
        expect(patch.mix.gainDb).toBe(SOUNDS[stock].mix.gainDb + EXHAUST_TONE[exhaust].liftDb);
        const other = otherEngineSoundFor({ ...car, parts: { exhaust } });
        expect(other).not.toBe(otherEngineSoundFor(car));
        expect(SOUNDS[other].mix.gainDb).toBe(
          SOUNDS[otherEngineSoundFor(car)].mix.gainDb + EXHAUST_TONE[exhaust].liftDb,
        );
        expect(SOUNDS[other].mix.gainDb).toBeLessThan(patch.mix.gainDb);
      }
      expect(ids.size).toBe(EXHAUST_ORDER.length + 1);
    }
  });

  it('is the stock engine for an exhaust it doesn’t know, and for engines with no exhausts to fit', () => {
    expect(engineSoundFor({ type: 'volvo', model: 'volvo240', parts: { exhaust: 'rocket' } })).toBe(SOUND.ENGINE_VOLVO);
    const none = [
      { type: 'traktor', model: 'jd6820' },
      { type: 'polis', model: 'xc70-police' },
      { type: 'crosser', model: 'husqvarna-250cr' },
      { type: 'rc', model: null },
    ] as const;
    for (const car of none)
      expect(engineSoundFor({ ...car, parts: { exhaust: EXHAUSTS.KANON } })).toBe(engineSoundFor(car));
  });

  it('pops only from the straight pipe, the passing car’s pop on the world tier', () => {
    const kanon = { type: 'volvo' as const, model: 'volvo240', parts: { exhaust: EXHAUSTS.KANON } };
    expect(POPS_ON_LIFT_OFF.has(engineSoundFor(kanon))).toBe(true);
    expect(POPS_ON_LIFT_OFF.has(otherEngineSoundFor(kanon))).toBe(true);
    expect(POPS_ON_LIFT_OFF.has(engineSoundFor({ ...kanon, parts: { exhaust: EXHAUSTS.SIDE } }))).toBe(false);
    expect(SOUNDS[SOUND.OTHER_EXHAUST_POP].mix.gainDb).toBeLessThan(SOUNDS[SOUND.EXHAUST_POP].mix.gainDb);
  });
});

describe('a lift-off’s pops', () => {
  const FRAME_S = 1 / 60;
  // holds the throttle at `throttle` for `s` seconds at `revs`, from `fromS`; returns the pops and the clock after
  const drive = (lift = newLiftOff(), throttle: number, revs: number, s: number, fromS = 0) => {
    let pops = 0;
    let t = fromS;
    for (let i = 0; i < Math.round(s / FRAME_S); i++, t += FRAME_S)
      if (liftOffPops(lift, throttle, revs, t, FRAME_S)) pops++;
    return { pops, t, lift };
  };

  it('pops once as the foot comes off after pulling hard at high revs', () => {
    const held = drive(undefined, 1, 0.85, 1);
    expect(held.pops).toBe(0);
    // revs falling after the lift still count from where they were
    const lifted = drive(held.lift, 0, 0.5, 0.5, held.t);
    expect(lifted.pops).toBe(1);
  });

  it('forgets the pull after easing off for a while, but not on the way to a lift', () => {
    const quick = drive(undefined, 1, 0.85, 1);
    const through = drive(quick.lift, 0.3, 0.8, LIFT_OFF.EASE_S / 2, quick.t);
    expect(drive(through.lift, 0, 0.7, 0.5, through.t).pops).toBe(1);
    const held = drive(undefined, 1, 0.85, 1);
    const cruise = drive(held.lift, 0.3, 0.4, 60, held.t);
    expect(drive(cruise.lift, 0, 0.3, 0.5, cruise.t).pops).toBe(0);
  });

  // the car's throttle follows the key through approach() (cars.ts, rapier-drive.ts), so letting go of W it falls
  // through the band between LIFTED and PRESSED for responseS × ln 5: 0.8 s on the traktor, longer than EASE_S
  it.each([
    [0.5, 60],
    [0.5, 30],
    [0.37, 60],
    [0.37, 30],
    [0.25, 60],
    [0.14, 60],
    [0.14, 30],
    [2, 60], // the tunable's slowest
  ])('pops once as a throttle with a %s s response lets go, at %s fps', (responseS, fps) => {
    const dt = 1 / fps;
    const lift = newLiftOff();
    let thr = 0;
    let pops = 0;
    let t = 0;
    // a hard pull for 2 s, then the foot off, for as long as the throttle takes to fall to nothing
    for (let i = 0; i < (2 + 6 * responseS) * fps; i++, t += dt) {
      const key = i < 2 * fps ? 1 : 0;
      thr = approach(thr, key, responseS, dt);
      if (liftOffPops(lift, thr, 0.85, t, dt)) pops++;
    }
    expect(pops).toBe(1);
  });

  it('pops on a slow throttle drawn at 120 fps, whose rules step at 60, and forgets one eased through it to a cruise', () => {
    // every other frame runs no step, so the throttle holds still on its way down
    const steps = (key: (t: number) => number, s: number, lift = newLiftOff()) => {
      const dt = 1 / 120;
      let thr = 0;
      let pops = 0;
      for (let i = 0, t = 0; i < s * 120; i++, t += dt) {
        if (i % 2 === 0) thr = approach(thr, key(t), 0.5, 2 * dt);
        if (liftOffPops(lift, thr, 0.85, t, dt)) pops++;
      }
      return pops;
    };
    expect(steps(t => (t < 2 ? 1 : 0), 5)).toBe(1);
    // a hard pull, then a minute at 0.3 through the same response, then the foot off
    expect(steps(t => (t < 2 ? 1 : t < 62 ? 0.3 : 0), 63)).toBe(0);
  });

  it('never pops at idle, from low revs, or from a quick tap', () => {
    const idle = drive(undefined, 0, 0, 3);
    expect(idle.pops).toBe(0);
    const low = drive(undefined, 1, LIFT_OFF.FROM_REVS - 0.05, 1);
    expect(drive(low.lift, 0, 0.1, 0.5, low.t).pops).toBe(0);
    const tap = drive(undefined, 1, 0.9, LIFT_OFF.HELD_S / 2);
    expect(drive(tap.lift, 0, 0.5, 0.5, tap.t).pops).toBe(0);
  });

  it('rests between lift-offs, so pumping the throttle is no machine-gun', () => {
    const lift = newLiftOff();
    let t = 0;
    let pops = 0;
    // on and off every half second for ten seconds
    for (let i = 0; i < 20; i++) {
      const on = drive(lift, 1, 0.9, LIFT_OFF.HELD_S + 0.05, t);
      const off = drive(lift, 0, 0.6, 0.05, on.t);
      pops += off.pops;
      t = off.t;
    }
    expect(pops).toBeGreaterThan(0);
    expect(pops).toBeLessThanOrEqual(Math.ceil(t / LIFT_OFF.REST_S));
  });

  // a cooldown is kept per sound, and every passing car shares one: any would drop a second car's pop
  it('is spaced by each car’s REST_S alone, with no cooldown on the pop sounds', () => {
    for (const id of [SOUND.EXHAUST_POP, SOUND.OTHER_EXHAUST_POP]) expect(SOUNDS[id].mix.cooldownS).toBe(0);
  });

  it('pops the same for the same driving: no dice', () => {
    const run = () => {
      const a = drive(undefined, 1, 0.8, 1);
      return drive(a.lift, 0, 0.4, 1, a.t).pops + drive(a.lift, 1, 0.9, 2, a.t + 1).pops;
    };
    expect(run()).toBe(run());
  });
});
