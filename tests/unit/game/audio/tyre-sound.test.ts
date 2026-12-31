import { describe, expect, it } from 'vitest';
import type { WorldPoint } from '#game/audio/place';
import type { PlayingSound } from '#game/audio/player';
import { TyreSound } from '#game/audio/tyre-sound';
import type { InputShares } from '#game/audio/voice';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND } from '#game/sim/sounds/library';
import { noMods } from '#game/sim/upgrades';
import { specFor } from '#game/sim/vehicle-spec';
import { Surface } from '#world/data';

// a stub player: it starts what it is asked for, and remembers what each voice was given
function stubPlayer() {
  const started: { id: string; shares: InputShares[]; at: WorldPoint[]; stopped: boolean; isEnding: boolean }[] = [];
  return {
    started,
    play(id: string, shares: InputShares = {}, at?: Readonly<WorldPoint>): PlayingSound | null {
      const voice = { id, shares: [{ ...shares }], at: at ? [{ ...at }] : [], stopped: false, isEnding: false };
      started.push(voice);
      return {
        stop() {
          voice.stopped = true;
          voice.isEnding = true;
        },
        cut() {
          voice.stopped = true;
          voice.isEnding = true;
        },
        setInputs: s => void voice.shares.push({ ...s }),
        moveTo: to => void voice.at.push({ ...to }),
        get isEnding() {
          return voice.isEnding;
        },
      };
    },
  };
}

const volvo = (
  more: { v?: number; thr?: number; brk?: boolean; slip?: number; wet?: boolean; drift?: number; charge?: number } = {},
) => ({
  type: 'volvo' as const,
  T: specFor('volvo'),
  mods: noMods(),
  limiterOff: false,
  v: 0,
  thr: 0,
  brk: false,
  slip: 0,
  wet: false,
  drift: 0,
  charge: 0,
  x: 20,
  z: 5,
  h: 0, // nose to the north, where z falls
  ...more,
});

function tyresOf() {
  const player = stubPlayer();
  // asphalt, unless a test lays something else; where it was last asked for
  const ground = { surface: Surface.ASPHALT as Surface, askedAt: [0, 0] };
  const surfaceAt = (x: number, z: number) => {
    ground.askedAt = [x, z];
    return ground.surface;
  };
  // ground that rises to the east, so a height says where it was asked for
  // each slide's character rolls from a list, so a test knows what it gets
  const rolls = [0.5];
  const rnd = () => rolls.shift() ?? 0.5;
  return { player, ground, rolls, tyres: new TyreSound(player, x => x / 10, surfaceAt, rnd) };
}

describe('TyreSound', () => {
  it('is silent while the car grips, squeals from the rear wheels as it slides, and stops as it grips again', () => {
    const { player, tyres } = tyresOf();
    const car = volvo({ v: 20, thr: 1 });
    tyres.update(car, false);
    expect(player.started).toEqual([]);

    car.slip = 0.9;
    tyres.update(car, false);
    expect(player.started.map(v => v.id)).toEqual(['tyres']);
    expect(player.started[0].shares[0]).toMatchObject({
      [GAME_INPUT.SKID]: 1,
      [GAME_INPUT.SPEED]: expect.closeTo(20 / specFor('volvo').max - 0.12, 6), // bent down: all the way sideways
    });
    expect(player.started[0].at).toEqual([{ x: 20, y: 2.3, z: expect.closeTo(6.3, 6) }]);

    car.slip = 0.37;
    car.x = 30;
    tyres.update(car, false);
    expect(player.started).toHaveLength(1); // the same voice, followed
    expect(player.started[0].shares.at(-1)?.[GAME_INPUT.SKID]).toBeCloseTo(0.5, 6);
    expect(player.started[0].at.at(-1)?.x).toBe(30);

    car.slip = 0;
    tyres.update(car, false);
    expect(player.started[0].stopped).toBe(true);
  });

  it('squeals in a burnout at the pitch of spinning wheels, though the car stands still', () => {
    const { player, tyres } = tyresOf();
    tyres.update(volvo({ thr: 1 }), false);
    expect(player.started).toEqual([]); // floored without the brake
    tyres.update(volvo({ thr: 1, brk: true }), false);
    expect(player.started[0].shares[0]).toMatchObject({ [GAME_INPUT.SKID]: 1, [GAME_INPUT.SPEED]: 0.6 });
  });

  it('keeps squealing a little under where it started, so it doesn’t stutter at the edge', () => {
    const { player, tyres } = tyresOf();
    const slide = (skid: number) => volvo({ v: 20, slip: 0.14 + skid * 0.46 });
    tyres.update(slide(0.05), false);
    expect(player.started).toHaveLength(0);
    tyres.update(slide(0.1), false);
    tyres.update(slide(0.05), false);
    expect(player.started[0].stopped).toBe(false);
    tyres.update(slide(0.02), false);
    expect(player.started[0].stopped).toBe(true);
  });

  it('stops as you get out, and under the pause menu', () => {
    const { player, tyres } = tyresOf();
    tyres.update(volvo({ v: 20, slip: 0.9 }), false);
    tyres.update(null, false);
    expect(player.started[0].stopped).toBe(true);

    tyres.update(volvo({ v: 20, slip: 0.9 }), false);
    tyres.update(volvo({ v: 20, slip: 0.9 }), true);
    expect(player.started[1].stopped).toBe(true);
  });

  it('is silent on a jetski turning hard, though nothing sets its wet, as a friend’s is drawn', () => {
    const { player, tyres } = tyresOf();
    tyres.update({ ...volvo({ v: 10, thr: 1, slip: 0.44 }), type: 'jetski' as const, T: specFor('jetski') }, false);
    expect(player.started).toEqual([]);
  });

  it('starts again when its voice was taken for a sound that matters more', () => {
    const { player, tyres } = tyresOf();
    const car = volvo({ v: 20, slip: 0.9 });
    tyres.update(car, false);
    player.started[0].isEnding = true;
    tyres.update(car, false);
    expect(player.started).toHaveLength(2);
  });

  it('waits before asking again when the player refuses it, rather than every frame', () => {
    const player = stubPlayer();
    let asked = 0;
    const refusing = {
      play: () => {
        asked++;
        return null;
      },
    };
    const tyres = new TyreSound(
      refusing,
      () => 0,
      () => Surface.ASPHALT,
      () => 0.5,
    );
    const car = volvo({ v: 20, slip: 0.9 });
    for (let frame = 0; frame < 30; frame++) tyres.update(car, false);
    expect(asked).toBe(1);
    tyres.update(car, false);
    expect(asked).toBe(2);
    expect(player.started).toEqual([]);
  });

  it('tells the ground under the rear wheels: a road sings, gravel and grass have a sound of their own', () => {
    const { player, ground, tyres } = tyresOf();
    const car = volvo({ v: 20, slip: 0.9 });
    tyres.update(car, false);
    expect(ground.askedAt[0]).toBeCloseTo(20);
    expect(ground.askedAt[1]).toBeCloseTo(5 + 1.3); // the rear axle, behind a car facing north
    const last = () => player.started[0].shares.at(-1) as InputShares;
    expect([last()[GAME_INPUT.HARD], last()[GAME_INPUT.GRAVEL], last()[GAME_INPUT.GRASS]]).toEqual([1, 0, 0]);
    ground.surface = Surface.UNPAVED; // a sandy path crunches as gravel does
    tyres.update(car, false);
    expect([last()[GAME_INPUT.HARD], last()[GAME_INPUT.GRAVEL], last()[GAME_INPUT.GRASS]]).toEqual([0, 1, 0]);
    ground.surface = Surface.GRASS;
    tyres.update(car, false);
    expect([last()[GAME_INPUT.HARD], last()[GAME_INPUT.GRAVEL], last()[GAME_INPUT.GRASS]]).toEqual([0, 0, 1]);
    expect(player.started).toHaveLength(1); // one voice across the change
  });

  it('gives each slide a character of its own, higher or lower, and keeps it until the slide ends', () => {
    const { player, rolls, tyres } = tyresOf();
    rolls.splice(0, rolls.length, 1, 0);
    const car = volvo({ v: 20, slip: 0.9 });
    tyres.update(car, false);
    tyres.update(car, false);
    const first = player.started[0].shares;
    expect(first[0][GAME_INPUT.TREAD]).toBe(1);
    expect(first.at(-1)?.[GAME_INPUT.TREAD]).toBe(1);
    car.slip = 0;
    tyres.update(car, false); // grips again
    car.slip = 0.9;
    tyres.update(car, false);
    const second = player.started[1].shares[0];
    expect(second[GAME_INPUT.TREAD]).toBe(0);
    expect(second[GAME_INPUT.SPEED]).toBeLessThan(first[0][GAME_INPUT.SPEED] ?? 0);
  });

  it('drags harder with the throttle down in a slide', () => {
    const { player, tyres } = tyresOf();
    tyres.update(volvo({ v: 20, slip: 0.9, thr: 1 }), false);
    expect(player.started[0].shares[0][GAME_INPUT.THROTTLE]).toBe(1);
    tyres.update(volvo({ v: 20, slip: 0.9, thr: -1 }), false);
    expect(player.started[0].shares.at(-1)?.[GAME_INPUT.THROTTLE]).toBe(0);
  });

  it('swells the screech as a drift charges its mini-turbo, and steps it up at each spark', () => {
    const { player, tyres } = tyresOf();
    const car = volvo({ v: 20, slip: 0.9, brk: true, drift: 1 });
    const last = () => player.started[0].shares.at(-1) as InputShares;
    tyres.update(car, false);
    expect([last()[GAME_INPUT.CHARGE], last()[GAME_INPUT.SPARK]]).toEqual([0, 0]);
    car.charge = 1.1; // past the blue spark
    tyres.update(car, false);
    expect(last()[GAME_INPUT.CHARGE]).toBeCloseTo(0.5);
    expect(last()[GAME_INPUT.SPARK]).toBe(0.5);
    car.charge = 3; // past the orange
    tyres.update(car, false);
    expect([last()[GAME_INPUT.CHARGE], last()[GAME_INPUT.SPARK]]).toEqual([1, 1]);
  });

  it('forgets the charge once the drift is over, though the car still holds it', () => {
    const { player, tyres } = tyresOf();
    tyres.update(volvo({ v: 20, brk: true, drift: 0, charge: 3 }), false); // a hard stop after a drift
    const shares = player.started[0].shares[0];
    expect([shares[GAME_INPUT.CHARGE], shares[GAME_INPUT.SPARK]]).toEqual([0, 0]);
  });

  it('backfires as a drift reaches each spark, each spark its own, and not as the spark falls back', () => {
    const { player, tyres } = tyresOf();
    const car = volvo({ v: 20, slip: 0.9, drift: 1 });
    const bangs = () =>
      player.started
        .map(v => v.id)
        .filter(id => id === SOUND.TURBO_LEVEL_UP_BLUE || id === SOUND.TURBO_LEVEL_UP_ORANGE);
    tyres.update(car, false);
    car.charge = 1.1; // the blue
    tyres.update(car, false);
    tyres.update(car, false);
    car.charge = 3; // the orange
    tyres.update(car, false);
    expect(bangs()).toEqual([SOUND.TURBO_LEVEL_UP_BLUE, SOUND.TURBO_LEVEL_UP_ORANGE]);
    car.drift = 0; // let go: the boost fires, and the spark is gone
    tyres.update(car, false);
    car.drift = 1;
    car.charge = 3; // a frame from none straight to the orange bangs once, the orange's
    tyres.update(car, false);
    expect(bangs()).toEqual([SOUND.TURBO_LEVEL_UP_BLUE, SOUND.TURBO_LEVEL_UP_ORANGE, SOUND.TURBO_LEVEL_UP_ORANGE]);
  });
});
