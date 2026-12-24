import { describe, expect, it } from 'vitest';
import type { WorldPoint } from '#game/audio/place';
import type { PlayingSound } from '#game/audio/player';
import { isWailing, SIREN_HEARD_M, SirenSound, yelpsNow } from '#game/audio/siren-sound';
import type { InputShares } from '#game/audio/voice';
import { NO_FLAT, WHEEL } from '#game/cars';
import { DMG_MAX } from '#game/health';
import { MAX_STARS } from '#game/police';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
import { PRIORITY } from '#game/sim/sounds/patch';
import { approachShare } from '#game/sim/sounds/siren';
import { makeRnd } from '#world/random';

// a stub player: it starts what it is asked for and remembers what each voice was given
function sirensOf() {
  const started: { id: string; shares: InputShares[]; at: WorldPoint[]; stopped: boolean }[] = [];
  const player = {
    play(id: string, shares: InputShares = {}, at?: Readonly<WorldPoint>): PlayingSound | null {
      const voice = { id, shares: [{ ...shares }], at: at ? [{ ...at }] : [], stopped: false };
      started.push(voice);
      return {
        stop() {
          voice.stopped = true;
        },
        cut() {
          voice.stopped = true;
        },
        setInputs: s => {
          voice.shares.push({ ...s });
        },
        moveTo: to => {
          voice.at.push({ ...to });
        },
        get isEnding() {
          return voice.stopped;
        },
      };
    },
  };
  // a 60 fps frame passes at each update, which asks the time once
  let nowS = 0;
  return {
    started,
    sirens: new SirenSound(
      player,
      () => 10,
      () => (nowS += 1 / 60),
      makeRnd(1),
    ),
  };
}

const police = (x: number, z: number, more: { dmg?: number; flat?: number; vh?: number; v?: number } = {}) => ({
  x,
  z,
  vh: 0,
  v: 0,
  dmg: 0,
  flat: NO_FLAT as number,
  ...more,
});
const lastShare = (v: { shares: InputShares[] }) => v.shares[v.shares.length - 1][GAME_INPUT.APPROACH];

describe('the siren patch', () => {
  it('is kept above every other sound and placed in the world, one a chasing car and one winding down', () => {
    const { mix } = SOUNDS[SOUND.SIREN];
    expect(mix.priority).toBe(PRIORITY.WARNING);
    expect(mix.positional).toBe(true);
    expect(mix.maxVoices).toBe(MAX_STARS + 1);
  });
});

describe('approachShare', () => {
  it('is 0.5 standing still, sharper coming and flatter going, and stays in 0..1', () => {
    expect(approachShare(0)).toBe(0.5);
    expect(approachShare(30)).toBeGreaterThan(0.5);
    expect(approachShare(-30)).toBeLessThan(0.5);
    // a source coming shifts more than one going as fast: c / (c − v)
    expect(approachShare(30) - 0.5).toBeGreaterThan(0.5 - approachShare(-30));
    expect(approachShare(1e6)).toBeLessThanOrEqual(1);
    expect(approachShare(-1e6)).toBeGreaterThanOrEqual(0);
  });
});

describe('isWailing', () => {
  it('sounds for a car in a chase near enough to hear, not wrecked, not on a burst tyre', () => {
    expect(isWailing(police(10, 0), 1, 0, 0)).toBe(true);
    expect(isWailing(police(10, 0), 0, 0, 0)).toBe(false);
    expect(isWailing(police(SIREN_HEARD_M + 1, 0), 1, 0, 0)).toBe(false);
    expect(isWailing(police(10, 0, { dmg: DMG_MAX }), 1, 0, 0)).toBe(false);
    expect(isWailing(police(10, 0, { flat: WHEEL.FRONT_LEFT }), 1, 0, 0)).toBe(false);
  });
});

const ORIGIN = { x: 0, z: 0 };
const at = (x: number, z: number) => ({ x, z });

describe('yelpsNow', () => {
  it('yelps close in while closing, or very close, and wails again only well out, never before its timers let it', () => {
    expect(yelpsNow(false, 30, 5, true)).toBe(true);
    expect(yelpsNow(false, 30, 0, true)).toBe(false);
    expect(yelpsNow(false, 15, -5, true)).toBe(true);
    expect(yelpsNow(true, 50, -5, true)).toBe(true);
    expect(yelpsNow(true, 60, -5, true)).toBe(false);
    expect(yelpsNow(false, 10, 10, false)).toBe(false);
    expect(yelpsNow(true, 300, 0, false)).toBe(true);
  });
});

describe('SirenSound', () => {
  it('wails from each chasing car, on its roof, and winds down as the chase ends', () => {
    const { started, sirens } = sirensOf();
    const cars = [police(50, 0), police(0, 80)];
    sirens.update(cars, 2, ORIGIN, null, false);
    expect(started.map(v => v.id)).toEqual([SOUND.SIREN, SOUND.SIREN]);
    expect(started[0].at[0]).toEqual({ x: 50, y: 10 + 1.6, z: 0 });
    expect(sirens.state.wailing).toBe(2);
    sirens.update([], 0, ORIGIN, null, false);
    expect(started.every(v => v.stopped)).toBe(true);
    expect(sirens.state.wailing).toBe(0);
  });

  it('lets one car go when it is wrecked, and gives its siren to the next car sent', () => {
    const { started, sirens } = sirensOf();
    const first = police(20, 0);
    sirens.update([first], 1, ORIGIN, null, false);
    first.dmg = DMG_MAX;
    sirens.update([first], 1, ORIGIN, null, false);
    expect(started[0].stopped).toBe(true);
    sirens.update([first, police(-30, 0)], 1, ORIGIN, null, false);
    expect(started).toHaveLength(2);
    expect(started[1].stopped).toBe(false);
  });

  it('never wails at you from the police car you drive', () => {
    const { started, sirens } = sirensOf();
    const yours = police(0, 0);
    sirens.update([yours], 1, ORIGIN, yours, false);
    expect(started).toHaveLength(0);
  });

  it('is sharper while a car drives at you and flatter as it drives away, from its own speed', () => {
    const { started, sirens } = sirensOf();
    // east of you, heading west (yaw −π/2) at 30 m/s: toward you
    const car = police(100, 0, { vh: -Math.PI / 2, v: 30 });
    sirens.update([car], 1, ORIGIN, null, false);
    expect(lastShare(started[0])).toBeCloseTo(approachShare(30), 5);
    car.vh = Math.PI / 2;
    sirens.update([car], 1, ORIGIN, null, false);
    expect(lastShare(started[0])).toBeCloseTo(approachShare(-30), 5);
  });

  it('bends with the way a car travels, not where its nose points, as in a slide', () => {
    const { started, sirens } = sirensOf();
    // east of you, nose pointing at you (yaw −π/2) but sliding north (vh 0) at 30 m/s: neither coming nor going
    const car = { ...police(100, 0, { vh: 0, v: 30 }), h: -Math.PI / 2 };
    sirens.update([car], 1, ORIGIN, null, false);
    expect(lastShare(started[0])).toBeCloseTo(approachShare(0), 5);
    // you slide the same way past it, nose toward it (east): no bend from you either
    const yours = { h: Math.PI / 2, vh: 0, v: 30 };
    sirens.update([car], 1, ORIGIN, yours, false);
    expect(lastShare(started[0])).toBeCloseTo(approachShare(0), 5);
  });

  it('bends with the car you drive toward it, not with the camera looking around', () => {
    const { started, sirens } = sirensOf();
    const car = police(100, 0);
    sirens.update([car], 1, at(0, 5), null, false);
    // the camera swings round you: the siren stays as it is
    sirens.update([car], 1, at(0, -5), null, false);
    expect(lastShare(started[0])).toBe(0.5);
    // you drive east, toward it, at 30 m/s
    sirens.update([car], 1, ORIGIN, { vh: Math.PI / 2, v: 30 }, false);
    expect(lastShare(started[0])).toBeCloseTo(approachShare(0, 30), 5);
    expect(lastShare(started[0])).toBeGreaterThan(0.5);
  });

  it('starts a car only well inside earshot, and keeps one that drifts to the edge', () => {
    const { started, sirens } = sirensOf();
    const car = police(SIREN_HEARD_M - 10, 0);
    sirens.update([car], 1, ORIGIN, null, false);
    expect(started).toHaveLength(0);
    car.x = SIREN_HEARD_M - 30;
    sirens.update([car], 1, ORIGIN, null, false);
    car.x = SIREN_HEARD_M - 5;
    sirens.update([car], 1, ORIGIN, null, false);
    expect(started).toHaveLength(1);
    expect(started[0].stopped).toBe(false);
  });

  it('wails as it winds up, and yelps once a car has sat close behind you a while', () => {
    const { started, sirens } = sirensOf();
    const car = police(15, 0);
    sirens.update([car], 1, ORIGIN, null, false);
    expect(started[0].shares[0][GAME_INPUT.YELP]).toBe(0);
    for (let i = 0; i < 60 * 7; i++) sirens.update([car], 1, ORIGIN, null, false);
    expect(started[0].shares.at(-1)?.[GAME_INPUT.YELP]).toBe(1);
    expect(sirens.state.yelping).toBe(1);
    // caught: it winds down as a wail, not a yelp sliding down
    sirens.update([], 0, ORIGIN, null, false);
    expect(started[0].shares.at(-1)?.[GAME_INPUT.YELP]).toBe(0);
    expect(started[0].stopped).toBe(true);
  });

  it('sounds on as it is under the pause menu', () => {
    const { started, sirens } = sirensOf();
    sirens.update([police(20, 0)], 1, ORIGIN, null, false);
    sirens.update([], 0, ORIGIN, null, true);
    expect(started[0].stopped).toBe(false);
    expect(started[0].shares).toHaveLength(1);
  });
});
