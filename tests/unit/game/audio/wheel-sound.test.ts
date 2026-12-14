import { describe, expect, it } from 'vitest';
import type { WorldPoint } from '#game/audio/place';
import type { PlayingSound } from '#game/audio/player';
import type { InputShares } from '#game/audio/voice';
import { WheelSound } from '#game/audio/wheel-sound';
import { NO_FLAT, WHEEL, type Wheel } from '#game/cars';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND } from '#game/sim/sounds/library';
import { specFor } from '#game/sim/vehicle-spec';

function wheelsOf() {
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
    wheels: new WheelSound(
      player,
      () => 0,
      () => (nowS += 1 / 60),
    ),
  };
}

const car = (more: { v?: number; wet?: boolean; flat?: Wheel | typeof NO_FLAT; h?: number } = {}) => ({
  x: 0,
  z: 0,
  h: 0,
  v: 0,
  wet: false,
  flat: NO_FLAT as Wheel | typeof NO_FLAT,
  T: specFor('volvo'),
  ...more,
});

describe('WheelSound', () => {
  it('thumps a flat tyre from its corner while the car rolls, faster with speed, and stops as it halts', () => {
    const { started, wheels } = wheelsOf();
    const volvo = car({ v: 5, flat: WHEEL.FRONT_RIGHT }); // nose to the north: the right is east, the front north
    wheels.update(volvo, false);
    volvo.v = 15;
    wheels.update(volvo, false);
    const flat = started.find(v => v.id === SOUND.FLAT_TYRE);
    expect(flat?.at[0].x).toBeGreaterThan(0);
    expect(flat?.at[0].z).toBeLessThan(0);
    expect(flat?.shares[1][GAME_INPUT.WHEEL]).toBeGreaterThan(flat?.shares[0][GAME_INPUT.WHEEL] ?? 1);
    volvo.v = 0;
    wheels.update(volvo, false);
    expect(flat?.stopped).toBe(true);
  });

  it('is quiet with every tyre whole', () => {
    const { started, wheels } = wheelsOf();
    wheels.update(car({ v: 15 }), false);
    expect(started).toEqual([]);
  });

  it('splashes as the car drives into water, then wades while it moves there', () => {
    const { started, wheels } = wheelsOf();
    const volvo = car({ v: 10 });
    wheels.update(volvo, false);
    volvo.wet = true;
    wheels.update(volvo, false);
    expect(started.map(v => v.id).sort()).toEqual([SOUND.SPLASH, SOUND.WADE].sort());
    expect(started.find(v => v.id === SOUND.SPLASH)?.shares[0][GAME_INPUT.IMPACT]).toBeCloseTo(0.5);
    wheels.update(volvo, false);
    expect(started.filter(v => v.id === SOUND.SPLASH)).toHaveLength(1);
  });

  it('doesn’t splash for a car you get into where it already stands in the water', () => {
    const { started, wheels } = wheelsOf();
    wheels.update(null, false);
    wheels.update(car({ v: 0, wet: true }), false);
    expect(started).toEqual([]);
  });

  it('lets the wading die away under the pause menu', () => {
    const { started, wheels } = wheelsOf();
    const volvo = car({ v: 2, wet: true });
    wheels.update(volvo, false);
    wheels.update(volvo, true);
    expect(started.find(v => v.id === SOUND.WADE)?.stopped).toBe(true);
  });

  it('keeps one flat-tyre voice for a car crawling at the edge of the speed it starts from', () => {
    const { started, wheels } = wheelsOf();
    const volvo = car({ v: 2.1, flat: WHEEL.REAR_LEFT });
    for (const v of [2.1, 1.9, 1.7, 2.05, 1.65, 1.95]) {
      volvo.v = v;
      wheels.update(volvo, false);
    }
    expect(started).toHaveLength(1);
    expect(started[0].stopped).toBe(false);
  });

  it('keeps wading, and splashes once, for a car whose middle crosses a jagged shore back and forth', () => {
    const { started, wheels } = wheelsOf();
    const volvo = car({ v: 2 });
    wheels.update(volvo, false);
    for (const wet of [true, false, true, false, false, true, false, true]) {
      volvo.wet = wet;
      wheels.update(volvo, false);
    }
    expect(started.filter(v => v.id === SOUND.SPLASH)).toHaveLength(1);
    expect(started.filter(v => v.id === SOUND.WADE)).toHaveLength(1);
    expect(started.find(v => v.id === SOUND.WADE)?.stopped).toBe(false);
  });

  it('stops the wading a moment after the car leaves the water, and splashes again when it drives back in', () => {
    const { started, wheels } = wheelsOf();
    const volvo = car({ v: 2, wet: true });
    wheels.update(volvo, false);
    volvo.wet = false;
    for (let i = 0; i < 30; i++) wheels.update(volvo, false);
    expect(started.find(v => v.id === SOUND.WADE)?.stopped).toBe(true);
    volvo.wet = true;
    wheels.update(volvo, false);
    expect(started.filter(v => v.id === SOUND.SPLASH)).toHaveLength(1);
  });

  it('starts wading only in the water, not on the shore it has just crawled out onto', () => {
    const { started, wheels } = wheelsOf();
    const volvo = car({ v: 0.3, wet: true });
    wheels.update(volvo, false);
    volvo.wet = false;
    volvo.v = 0.5;
    wheels.update(volvo, false);
    expect(started.filter(v => v.id === SOUND.WADE)).toEqual([]);
  });
});
