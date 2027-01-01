import { describe, expect, it } from 'vitest';
import type { WorldPoint } from '#game/audio/place';
import type { PlayingSound } from '#game/audio/player';
import { type HeardToys, ToySound } from '#game/audio/toy-sound';
import type { InputShares } from '#game/audio/voice';
import { CarMode, newCar } from '#game/cars';
import { AmmoId } from '#game/sim/ammo';
import { newHeli } from '#game/sim/rc-heli';
import { newPlane } from '#game/sim/rc-plane';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
import { ToyKind } from '#game/sim/toy-kinds';
import { specFor } from '#game/sim/vehicle-spec';

/** The toys as the lab has them, which a test moves by hand. */
type Toys = { -readonly [K in keyof HeardToys]: HeardToys[K] };

// a stub player: it starts what it is asked for and remembers what each voice was given
function hearing() {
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
  const ears = { x: 0, y: 1.6, z: 0 };
  const toys: Toys = {
    steering: null,
    lapping: false,
    car: newCar('rc', 1, 0, 0, CarMode.PARKED, specFor('rc'), '#d8262c'),
    plane: newPlane(0, 0, 2, 0),
    planeBroken: false,
    heli: newHeli(0, 0, 4, 0),
    heliBroken: false,
    heliRotor: 0,
    heliLift: 0,
  };
  const sound = new ToySound(
    player,
    () => 0,
    () => ears,
  );
  const playing = (id: string) => started.filter(v => v.id === id && !v.stopped);
  return { started, ears, toys, sound, playing };
}

describe('ToySound: the RC car', () => {
  it('is silent standing in your hand, and whines as it drives off', () => {
    const { toys, sound, playing } = hearing();
    toys.steering = ToyKind.CAR;
    sound.update(toys, false);
    expect(playing(SOUND.ENGINE_RC)).toHaveLength(0);
    toys.car.thr = 1;
    toys.car.v = toys.car.T.max / 2;
    sound.update(toys, false);
    const [motor] = playing(SOUND.ENGINE_RC);
    expect(motor).toBeDefined();
    const shares = motor.shares.at(-1) ?? {};
    expect(shares[GAME_INPUT.REVS]).toBeCloseTo(0.5);
    expect(shares[GAME_INPUT.SPEED]).toBeCloseTo(0.5);
    expect(shares[GAME_INPUT.THROTTLE]).toBe(1);
  });

  it("whines on Lillebror's laps too, nobody's remote in hand", () => {
    const { toys, sound, playing } = hearing();
    toys.car.thr = 0.8;
    toys.car.v = 5;
    sound.update(toys, false);
    expect(playing(SOUND.ENGINE_RC)).toHaveLength(0); // parked, not lapping: nothing
    toys.lapping = true;
    sound.update(toys, false);
    expect(playing(SOUND.ENGINE_RC)).toHaveLength(1);
  });

  it('spins its motor up with the throttle from a standstill, and not once it is going', () => {
    const { toys, sound, playing } = hearing();
    toys.steering = ToyKind.CAR;
    toys.car.thr = 1;
    sound.update(toys, false);
    expect(playing(SOUND.ENGINE_RC)[0].shares.at(-1)?.[GAME_INPUT.REVS]).toBeCloseTo(0.15);
    toys.car.v = 2;
    sound.update(toys, false);
    expect(playing(SOUND.ENGINE_RC)[0].shares.at(-1)?.[GAME_INPUT.REVS]).toBeCloseTo(2 / toys.car.T.max);
  });

  it('lets its motor go as you put the remote down, and past its reach', () => {
    const { toys, sound, playing, ears } = hearing();
    toys.steering = ToyKind.CAR;
    toys.car.v = 3;
    sound.update(toys, false);
    expect(playing(SOUND.ENGINE_RC)).toHaveLength(1);
    toys.steering = null;
    sound.update(toys, false);
    expect(playing(SOUND.ENGINE_RC)).toHaveLength(0);
    toys.steering = ToyKind.CAR;
    ears.x = (SOUNDS[SOUND.ENGINE_RC].mix.maxM ?? 0) + 10;
    sound.update(toys, false);
    expect(playing(SOUND.ENGINE_RC)).toHaveLength(0);
  });
});

describe('ToySound: the RC plane', () => {
  it('runs its propeller on its throttle and the air past it on its speed, and winds both down as it breaks', () => {
    const { toys, sound, playing } = hearing();
    toys.plane.thr = 1;
    toys.plane.v = 10;
    sound.update(toys, false);
    const [prop] = playing(SOUND.PROP_RC);
    expect(prop.shares.at(-1)?.[GAME_INPUT.REVS]).toBeCloseTo(0.65 + 0.35 * 0.5);
    expect(playing(SOUND.TOY_WHOOSH)).toHaveLength(1);
    toys.planeBroken = true;
    sound.update(toys, false);
    expect(playing(SOUND.PROP_RC)).toHaveLength(0);
    expect(playing(SOUND.TOY_WHOOSH)).toHaveLength(0);
  });

  it('glides with its motor cut: the air without the propeller', () => {
    const { toys, sound, playing } = hearing();
    toys.plane.thr = 0;
    toys.plane.v = 8;
    sound.update(toys, false);
    expect(playing(SOUND.PROP_RC)).toHaveLength(0);
    expect(playing(SOUND.TOY_WHOOSH)).toHaveLength(1);
  });

  it('bends the air up coming towards you and down going away', () => {
    const { toys, sound, playing } = hearing();
    // heading 0 flies north (−z): from z 2 m south of the ears it comes towards them
    toys.plane.z = 20;
    toys.plane.v = 15;
    sound.update(toys, false);
    const coming = playing(SOUND.TOY_WHOOSH)[0].shares.at(-1)?.[GAME_INPUT.APPROACH] ?? 0.5;
    toys.plane.z = -20;
    sound.update(toys, false);
    const going = playing(SOUND.TOY_WHOOSH)[0].shares.at(-1)?.[GAME_INPUT.APPROACH] ?? 0.5;
    expect(coming).toBeGreaterThan(0.5);
    expect(going).toBeLessThan(0.5);
  });

  it('leaves the air unbent while you fly it, heard from the camera riding behind it', () => {
    const { toys, ears, sound, playing } = hearing();
    toys.steering = ToyKind.PLANE;
    // flying north (−z) with the ears 5 m behind it, as its camera is
    toys.plane.z = -5;
    toys.plane.v = 15;
    ears.y = 2;
    sound.update(toys, false);
    expect(playing(SOUND.TOY_WHOOSH)[0].shares.at(-1)?.[GAME_INPUT.APPROACH]).toBeCloseTo(0.5);
  });
});

describe('ToySound: the RC helicopter', () => {
  it('slaps its rotor over its motor while the rotor turns, louder with the collective up, and stops as it spins down', () => {
    const { toys, sound, playing } = hearing();
    toys.heliRotor = 0.75;
    toys.heliLift = 1;
    sound.update(toys, false);
    const [rotor] = playing(SOUND.ROTOR_RC);
    expect(playing(SOUND.ROTOR_WHINE_RC)).toHaveLength(1);
    expect(rotor.shares.at(-1)?.[GAME_INPUT.REVS]).toBe(0.75);
    expect(rotor.shares.at(-1)?.[GAME_INPUT.THROTTLE]).toBe(1);
    toys.heliLift = -1;
    sound.update(toys, false);
    expect(rotor.shares.at(-1)?.[GAME_INPUT.THROTTLE]).toBeCloseTo(0.3);
    toys.heliRotor = 0.06; // between letting go and starting: still turning
    sound.update(toys, false);
    expect(playing(SOUND.ROTOR_RC)).toHaveLength(1);
    toys.heliRotor = 0.04;
    sound.update(toys, false);
    expect(playing(SOUND.ROTOR_RC)).toHaveLength(0);
    expect(playing(SOUND.ROTOR_WHINE_RC)).toHaveLength(0);
    toys.heliRotor = 0.06; // and doesn't start again from there
    sound.update(toys, false);
    expect(playing(SOUND.ROTOR_RC)).toHaveLength(0);
  });

  it('leaves everything as it is under the pause menu', () => {
    const { toys, sound, playing } = hearing();
    toys.heliRotor = 0.75;
    sound.update(toys, false);
    toys.heliRotor = 0;
    sound.update(toys, true);
    expect(playing(SOUND.ROTOR_RC)).toHaveLength(1);
  });
});

describe('ToySound: the guns', () => {
  it('fires a toy gun’s shot where its muzzle is', () => {
    const { started, sound } = hearing();
    sound.fired(1, 2, 3);
    expect(started).toMatchObject([{ id: SOUND.SLANG_TOY, at: [{ x: 1, y: 2, z: 3 }] }]);
  });

  it('ticks pang off a plane and slaps paint on it, lightly', () => {
    const { started, sound } = hearing();
    sound.hit(AmmoId.PANG, 0, 5, 0);
    sound.hit(AmmoId.GEGGA, 0, 5, 0);
    sound.hit(AmmoId.DANS, 0, 5, 0);
    expect(started.map(v => v.id)).toEqual([SOUND.TOY_TICK, SOUND.TOY_SLAP_GEGGA, SOUND.TOY_SLAP_DANS]);
    expect(started[0].shares[0][GAME_INPUT.IMPACT]).toBe(0.2);
  });
});
