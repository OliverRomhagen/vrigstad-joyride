import { describe, expect, it } from 'vitest';
import { Mixer } from '#game/audio/mixer.svelte';
import {
  HEAR_FROM_M,
  isDrivenByOthers,
  LET_GO_M,
  OTHER_CARS_HEARD,
  type OtherCar,
  OtherCarsSound,
  pickHeard,
} from '#game/audio/other-cars';
import type { WorldPoint } from '#game/audio/place';
import type { PlayingSound } from '#game/audio/player';
import type { InputShares } from '#game/audio/voice';
import { type CarMode, CarMode as MODE } from '#game/cars';
import { DMG_MAX } from '#game/health';
import { MAX_STARS } from '#game/police';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { engineSoundFor, otherEngineSoundFor, SOUND, SOUNDS } from '#game/sim/sounds/library';
import { PRIORITY } from '#game/sim/sounds/patch';
import { noMods } from '#game/sim/upgrades';
import { type CarType, specFor } from '#game/sim/vehicle-spec';
import { Surface } from '#world/data';

// a stub player: it starts what it is asked for and remembers what each voice was given
function stubPlayer() {
  const started: { id: string; shares: InputShares[]; at: WorldPoint[]; stopped: boolean }[] = [];
  return {
    started,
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
        setInputs: s => void voice.shares.push({ ...s }),
        moveTo: to => void voice.at.push({ ...to }),
        get isEnding() {
          return voice.stopped;
        },
      };
    },
  };
}

const car = (
  x: number,
  more: Partial<{
    type: CarType;
    mode: CarMode;
    v: number;
    thr: number;
    slip: number;
    dmg: number;
    z: number;
    engineOff: boolean;
  }> = {},
): OtherCar => {
  const type = more.type ?? 'volvo';
  return {
    type,
    model: null,
    parts: {},
    vh: 0,
    mode: MODE.AI,
    brk: false,
    wet: false,
    drift: 0,
    charge: 0,
    boost: 0,
    T: specFor(type),
    mods: noMods(),
    limiterOff: false,
    engineOff: false,
    v: 10,
    thr: 0.5,
    slip: 0,
    dmg: 0,
    z: 0,
    h: 0,
    x,
    ...more,
  };
};

const pick = (cars: OtherCar[], heard: (OtherCar | null)[] = [null, null, null], driven: OtherCar | null = null) => {
  const out: (OtherCar | null)[] = [null, null, null];
  pickHeard(cars, driven, 0, 0, heard, out, [0, 0, 0]);
  return out;
};

describe('other cars’ sounds', () => {
  it('are the same engines and squeal on the world tier, a few at once, so they give way to the car you drive', () => {
    // every model's engine, and a type's for a car with no model
    const cars = [
      ...(['volvo', 'saab', 'epa', 'traktor', 'polis'] as const).map(type => ({ type, model: null })),
      { type: 'volvo', model: 'impala1970' },
      { type: 'saab', model: 'xc70' },
      { type: 'saab', model: 'micra-k11' },
    ] as const;
    for (const car of cars) {
      const other = SOUNDS[otherEngineSoundFor(car)];
      expect(other.mix).toMatchObject({ priority: PRIORITY.WORLD, maxVoices: OTHER_CARS_HEARD + 1 });
      const own = SOUNDS[engineSoundFor(car)];
      expect(own.mix.priority).toBe(PRIORITY.OWN_ACTION);
      // the same engine, module for module, heard from farther and darker, and without the boost's kick, which is
      // the car you drive's own (#1416)
      const ownOnly = ['kick', 'kick-pull'];
      expect(Object.keys(other.modules)).toEqual(Object.keys(own.modules).filter(name => !ownOnly.includes(name)));
      expect(other.mix.gainDb).toBeLessThan(own.mix.gainDb);
    }
    expect(SOUNDS[SOUND.OTHER_TYRES].mix.priority).toBe(PRIORITY.WORLD);
  });
});

describe('isDrivenByOthers', () => {
  it('is traffic, the police, a crew and another player, not parked cars, the car you left, a wreck or the car you drive', () => {
    const traffic = car(0);
    expect(isDrivenByOthers(traffic, null)).toBe(true);
    expect(isDrivenByOthers(car(0, { mode: MODE.POLICE }), null)).toBe(true);
    expect(isDrivenByOthers(car(0, { mode: MODE.REMOTE }), null)).toBe(true); // a friend's car, in multiplayer
    expect(isDrivenByOthers(car(0, { mode: MODE.CREW }), null)).toBe(true); // a crew's (?lab=crews)
    expect(isDrivenByOthers(car(0, { mode: MODE.CREW, engineOff: true }), null)).toBe(false); // parked, the crew beside it
    // the switch counts only on a crew's car: one a friend just took runs at once
    expect(isDrivenByOthers(car(0, { mode: MODE.REMOTE, engineOff: true }), null)).toBe(true);
    expect(isDrivenByOthers(car(0, { mode: MODE.PARKED }), null)).toBe(false);
    expect(isDrivenByOthers(car(0, { mode: MODE.IDLE }), null)).toBe(false);
    expect(isDrivenByOthers(car(0, { dmg: DMG_MAX }), null)).toBe(false);
    expect(isDrivenByOthers(traffic, traffic)).toBe(false);
  });
});

describe('pickHeard', () => {
  it('picks the nearest few, nearest first, within reach', () => {
    const [a, b, c, d, far] = [car(40), car(10), car(30), car(20), car(HEAR_FROM_M + 1)];
    expect(pick([a, b, c, d, far])).toEqual([b, d, c]);
    expect(pick([far])).toEqual([null, null, null]);
  });

  it('keeps a car heard over one a little nearer, and until it is past the farther edge', () => {
    const heard = car(30);
    const nearer = [car(25), car(26), car(27)];
    expect(pick([heard, ...nearer], [heard, null, null])).toContain(heard);
    // much nearer ones take its place
    expect(pick([heard, car(5), car(6), car(7)], [heard, null, null])).not.toContain(heard);
    // drifting out past where it came in, it is still heard; past the farther edge it isn't
    expect(pick([car(HEAR_FROM_M + 10)], [null, null, null])).toEqual([null, null, null]);
    const leaving = car(HEAR_FROM_M + 10);
    expect(pick([leaving], [leaving, null, null])[0]).toBe(leaving);
    const gone = car(LET_GO_M + 1);
    expect(pick([gone], [gone, null, null])[0]).toBeNull();
  });
});

describe('OtherCarsSound', () => {
  const soundOf = () => {
    const player = stubPlayer();
    const sound = new OtherCarsSound(
      player,
      new Mixer(),
      () => 0,
      () => Surface.ASPHALT,
      () => 0,
      () => 0.5,
    );
    return { player, sound };
  };
  const playing = (player: ReturnType<typeof stubPlayer>) => player.started.filter(v => !v.stopped).map(v => v.id);

  it('plays each heard car’s engine, at the car, with revs from its speed', () => {
    const { player, sound } = soundOf();
    const police = car(20, { type: 'polis', mode: MODE.POLICE, v: 30, thr: 1 });
    sound.update([car(10), police, car(200)], null, 0, 0, false);
    expect(playing(player).sort()).toEqual([SOUND.OTHER_ENGINE_POLIS, SOUND.OTHER_ENGINE_VOLVO].sort());
    expect(sound.state).toEqual({ heard: 2, started: 2 });
    const engine = player.started.find(v => v.id === SOUND.OTHER_ENGINE_POLIS);
    expect(engine?.shares[0][GAME_INPUT.REVS]).toBeGreaterThan(0.3);
    expect(engine?.at[0].x).toBeCloseTo(20); // facing north: the bonnet is ahead along z
    // no starter cranks for a car already running
    expect(player.started.some(v => v.id === SOUND.ENGINE_START)).toBe(false);
  });

  it('hears every police car the most stars send at once', () => {
    const { player, sound } = soundOf();
    const chasing = Array.from({ length: MAX_STARS }, (_, i) =>
      car(10 + 10 * i, { type: 'polis', mode: MODE.POLICE, v: 30, thr: 1 }),
    );
    sound.update(chasing, null, 0, 0, false);
    expect(sound.state.heard).toBe(MAX_STARS);
    expect(playing(player).filter(id => id === SOUND.OTHER_ENGINE_POLIS)).toHaveLength(MAX_STARS);
  });

  it('lets a car go as it drives off, and starts the one that came nearer', () => {
    const { player, sound } = soundOf();
    const passing = car(10);
    sound.update([passing], null, 0, 0, false);
    passing.x = LET_GO_M + 5;
    const coming = car(15, { type: 'saab' });
    sound.update([passing, coming], null, 0, 0, false);
    expect(playing(player)).toEqual([SOUND.OTHER_ENGINE_SAAB]);
  });

  it('squeals as a heard car slides, and not the car you drive, which has its own', () => {
    const { player, sound } = soundOf();
    const sliding = car(10, { v: 20, slip: 0.6 });
    sound.update([sliding], null, 0, 0, false);
    expect(playing(player)).toContain(SOUND.OTHER_TYRES);
    const fresh = soundOf();
    fresh.sound.update([sliding], sliding, 0, 0, false);
    expect(fresh.player.started).toEqual([]);
  });

  it('silences a car as it is wrecked', () => {
    const { player, sound } = soundOf();
    const wrecked = car(10);
    sound.update([wrecked], null, 0, 0, false);
    wrecked.dmg = DMG_MAX;
    sound.update([wrecked], null, 0, 0, false);
    expect(playing(player)).toEqual([]);
  });

  it('keeps the cars heard as they are under the pause menu', () => {
    const { player, sound } = soundOf();
    const a = car(10);
    sound.update([a], null, 0, 0, false);
    a.x = 500;
    sound.update([a], null, 0, 0, true);
    expect(playing(player)).toEqual([SOUND.OTHER_ENGINE_VOLVO]);
  });
});
