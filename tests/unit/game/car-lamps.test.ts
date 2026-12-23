import { describe, expect, it } from 'vitest';
import {
  DRL_SHARE,
  HAZARD_HZ,
  LightsMode,
  lampState,
  lampsOff,
  lightLevel,
  lightsModeOf,
  REAR_RUN,
} from '#game/car-lamps';
import { CarMode } from '#game/cars';
import { DMG_MAX } from '#game/health';

const car = (o: Partial<Parameters<typeof lampState>[0]> = {}) => ({
  mode: CarMode.PLAYER as CarMode,
  v: 10,
  brk: false,
  dmg: 0,
  hitAt: -9,
  engineOff: false,
  ...o,
});

describe('lampState', () => {
  it('gives a driven car dipped headlights and rear position lights by day', () => {
    for (const mode of [CarMode.PLAYER, CarMode.AI, CarMode.POLICE])
      expect(lampState(car({ mode }), 0, 0, lampsOff())).toEqual({
        head: DRL_SHARE,
        rear: REAR_RUN,
        brake: 0,
        reverse: 0,
        hazard: 0,
      });
  });

  it('turns them up in the dark', () => {
    const s = lampState(car(), 1, 0, lampsOff());
    expect(s.head).toBe(1);
    expect(s.rear).toBeGreaterThan(REAR_RUN);
  });

  it('shows the brake signal and backing up', () => {
    expect(lampState(car({ brk: true }), 0, 0, lampsOff()).brake).toBe(1);
    expect(lampState(car({ v: -1 }), 0, 0, lampsOff()).reverse).toBe(1);
    expect(lampState(car({ v: -0.1 }), 0, 0, lampsOff()).reverse).toBe(0); // settling at a stop
  });

  it('leaves a parked or left car dark, brake signal or not', () => {
    for (const mode of [CarMode.PARKED, CarMode.IDLE])
      expect(lampState(car({ mode, brk: true, v: -2 }), 1, 0, lampsOff())).toEqual(lampsOff());
  });

  it("leaves a crew's car dark at night while it stands switched off, the crew beside it", () => {
    expect(lampState(car({ mode: CarMode.CREW, v: 0, engineOff: true }), 1, 0, lampsOff())).toEqual(lampsOff());
    expect(lampState(car({ mode: CarMode.CREW }), 1, 0, lampsOff()).head).toBeCloseTo(1); // out on its lap
    // taken: lit from the moment you get in, before the crews' step clears its switch
    expect(lampState(car({ mode: CarMode.PLAYER, engineOff: true }), 1, 0, lampsOff()).head).toBeCloseTo(1);
  });

  it('blinks only the hazards on a wreck, at HAZARD_HZ, from its own last hit', () => {
    const wreck = car({ dmg: DMG_MAX, hitAt: 3, brk: true }),
      at = (t: number) => lampState(wreck, 0, t, lampsOff());
    expect(at(3)).toEqual({ ...lampsOff(), hazard: 1 });
    expect(at(3 + 0.75 / HAZARD_HZ).hazard).toBe(0);
    expect(at(3 + 1 / HAZARD_HZ + 0.01).hazard).toBe(1);
    const other = car({ dmg: DMG_MAX, hitAt: 3 - 0.5 / HAZARD_HZ });
    expect(lampState(other, 0, 3.01, lampsOff()).hazard).not.toBe(at(3.01).hazard); // wrecked at another moment, out of step
  });
});

describe('lightLevel', () => {
  it('is day at midday and through the evening the clock runs to, in July', () => {
    for (const hour of [6, 13, 19]) expect(lightLevel({ hour, night: 0 }, LightsMode.AUTO)).toBe(0);
  });

  it('gets nearly dark midway through the night skip, and back to day at its ends', () => {
    expect(lightLevel({ hour: 19, night: 0.5 }, LightsMode.AUTO)).toBeCloseTo(0.85, 5);
    expect(lightLevel({ hour: 19, night: 0.25 }, LightsMode.AUTO)).toBeGreaterThan(0.5);
    expect(lightLevel({ hour: 19, night: 0.01 }, LightsMode.AUTO)).toBeLessThan(0.1);
  });

  it('forces the dark or the day with ?lights=on or off, and ignores anything else', () => {
    expect(lightLevel({ hour: 13, night: 0 }, LightsMode.ON)).toBe(1);
    expect(lightLevel({ hour: 19, night: 0.5 }, LightsMode.OFF)).toBe(0);
    expect([lightsModeOf('on'), lightsModeOf('off'), lightsModeOf('bright'), lightsModeOf(null)]).toEqual([
      'on',
      'off',
      'auto',
      'auto',
    ]);
  });
});
