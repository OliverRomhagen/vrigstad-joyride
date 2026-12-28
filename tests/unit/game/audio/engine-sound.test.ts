import { describe, expect, it } from 'vitest';
import { CRANK_S, EngineSound, KEY_TURNS_AFTER_S, SWAP_OVERLAP_S } from '#game/audio/engine-sound';
import { Mixer } from '#game/audio/mixer.svelte';
import type { WorldPoint } from '#game/audio/place';
import type { PlayingSound } from '#game/audio/player';
import type { InputShares } from '#game/audio/voice';
import { CarMode, TURBO_AT, TURBO_S } from '#game/cars';
import { type CarParts, noParts } from '#game/sim/car-part-types';
import { MAX_STEPS_PER_FRAME, STEP_S } from '#game/sim/fixed-step';
import { EXHAUSTS } from '#game/sim/parts/exhaust';
import { LIFT_OFF } from '#game/sim/sounds/exhaust';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND } from '#game/sim/sounds/library';
import { BUS } from '#game/sim/sounds/patch';
import {
  BOOST_KICK,
  BOOST_REVS,
  BURNOUT_REVS,
  CHARGE_LET_OFF_S,
  CHARGE_LET_OFF_THROTTLE,
  START,
} from '#game/sim/sounds/revs';
import { accelOf, noMods } from '#game/sim/upgrades';
import { type CarType, specFor } from '#game/sim/vehicle-spec';

// a stub player: it starts what it is asked for unless told to refuse, and remembers what each voice was given
function stubPlayer() {
  const started: { id: string; shares: InputShares[]; at: WorldPoint[]; stopped: boolean; isEnding: boolean }[] = [];
  const stub = {
    refuses: false,
    started,
    play(id: string, shares: InputShares = {}, at?: Readonly<WorldPoint>): PlayingSound | null {
      if (stub.refuses) return null;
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
  return stub;
}

const car = (
  type: CarType,
  more: {
    v?: number;
    thr?: number;
    brk?: boolean;
    boost?: number;
    drift?: number;
    charge?: number;
    wet?: boolean;
    dmg?: number;
    x?: number;
    z?: number;
    h?: number;
    vh?: number;
    mode?: CarMode;
    model?: string | null;
    parts?: CarParts;
  } = {},
) => ({
  type,
  model: null as string | null,
  parts: noParts(),
  brk: false,
  wet: false,
  drift: 0,
  charge: 0,
  boost: 0,
  T: specFor(type),
  mods: noMods(),
  limiterOff: false,
  v: 0,
  thr: 0,
  dmg: 0,
  x: 0,
  z: 0,
  h: 0,
  // its line of travel: north, along the ground's contour (it rises to the east), so no slope works on its engine
  vh: 0,
  mode: CarMode.PLAYER as CarMode,
  ...more,
});

function engineOf() {
  const player = stubPlayer();
  const mixer = new Mixer();
  const clock = { s: 0 };
  // ground that rises to the east, so a height says where it was asked for
  const engine = new EngineSound(
    player,
    mixer,
    x => x / 10,
    () => clock.s,
  );
  // gets into `car` and waits for the key, the starter and the catch, so the engine idles
  const start = (car: Parameters<EngineSound['update']>[0]) => {
    engine.update(car, false);
    clock.s += KEY_TURNS_AFTER_S;
    engine.update(car, false);
    clock.s += CRANK_S;
    engine.update(car, false);
    clock.s += START.IDLE_S + START.FLARE_S;
    engine.update(car, false);
  };
  return { player, mixer, clock, engine, start };
}

/** the sounds started, by id, leaving out the starter meshing and the switch-off */
const loops = <T extends { id: string }>(started: T[]) =>
  started.filter(v => v.id !== SOUND.ENGINE_START && v.id !== SOUND.ENGINE_OFF);

describe('EngineSound', () => {
  it('starts the car’s own engine as you get in, follows it each frame, and stops it as you get out', () => {
    const { player, clock, start, engine } = engineOf();
    engine.update(null, false);
    expect(player.started).toEqual([]);

    const volvo = car('volvo');
    start(volvo);
    expect(player.started.map(v => v.id)).toEqual(['engine-start', 'engine-volvo']);
    volvo.thr = 1;
    // pulling away for half a second, to halfway through first gear: full load
    for (let i = 5; i > 0; i--) {
      volvo.v = specFor('volvo').max / 6 - i + 1;
      clock.s += 0.1;
      engine.update(volvo, false);
    }
    const [loop] = loops(player.started);
    expect(loops(player.started)).toHaveLength(1); // the same voice, moved
    expect(loop.shares.at(-1)).toMatchObject({
      [GAME_INPUT.REVS]: expect.closeTo(0.5, 6),
      [GAME_INPUT.THROTTLE]: expect.closeTo(1, 1),
    });

    engine.update(null, false, volvo); // stepped out
    expect(loop.stopped).toBe(true);
    expect(player.started.at(-1)?.id).toBe('engine-off');
  });

  it('plays the running engine again on restart, with no key and no starter', () => {
    const { player, start, engine } = engineOf();
    const volvo = car('volvo');
    start(volvo);
    const [first] = loops(player.started);
    engine.restart();
    expect(first.stopped).toBe(true);
    engine.update(volvo, false);
    expect(player.started.map(v => v.id)).toEqual(['engine-start', 'engine-volvo', 'engine-volvo']);
    expect(player.started[2].shares[0][GAME_INPUT.STARTER] ?? 0).toBe(0);
  });

  it('switches nothing off when you leave the car by being sent back to Torget, busted or knocked out', () => {
    const { player, start, engine } = engineOf();
    const volvo = car('volvo');
    start(volvo);
    engine.update(null, false, null);
    expect(loops(player.started)[0].stopped).toBe(true);
    expect(player.started.map(v => v.id)).not.toContain('engine-off');
  });

  it('turns the key once the door has shut: the starter meshes and turns the engine’s own sound over', () => {
    const { player, clock, engine } = engineOf();
    const volvo = car('volvo');
    engine.update(volvo, false);
    clock.s += KEY_TURNS_AFTER_S / 2;
    engine.update(volvo, false);
    expect(player.started).toEqual([]);
    clock.s += KEY_TURNS_AFTER_S / 2;
    engine.update(volvo, false);
    expect(player.started.map(v => v.id)).toEqual(['engine-start', 'engine-volvo']);
    expect(player.started[1].shares[0]).toMatchObject({
      [GAME_INPUT.REVS]: START.CRANK_FROM, // below idle
      [GAME_INPUT.STARTER]: 1,
    });
  });

  it('turns the engine over below idle, then it catches, flares and settles to idle, and the starter lets go', () => {
    const { player, clock, engine } = engineOf();
    const volvo = car('volvo');
    const starter = () => loops(player.started)[0].shares.at(-1)?.[GAME_INPUT.STARTER];
    const revsAfter = (s: number) => {
      clock.s += s;
      engine.update(volvo, false);
      return loops(player.started)[0].shares.at(-1)?.[GAME_INPUT.REVS];
    };
    engine.update(volvo, false);
    revsAfter(KEY_TURNS_AFTER_S);
    expect(revsAfter(CRANK_S / 2)).toBeLessThan(0);
    expect(starter()).toBe(1);
    expect(revsAfter(CRANK_S / 2 + START.FLARE_S)).toBeCloseTo(START.FLARE, 6);
    expect(starter()).toBe(0);
    expect(revsAfter(START.IDLE_S)).toBe(0); // idling: the driving's revs again
  });

  it('starts the engine at idle, with no starter, when you drive off before the key is turned', () => {
    const { player, engine } = engineOf();
    const volvo = car('volvo');
    engine.update(volvo, false);
    volvo.thr = 1;
    engine.update(volvo, false);
    expect(player.started.map(v => v.id)).toEqual(['engine-volvo']);
    expect(player.started[0].shares[0][GAME_INPUT.REVS]).toBeGreaterThanOrEqual(0);
  });

  it('catches at once when you touch the throttle while the starter turns it', () => {
    const { player, clock, engine } = engineOf();
    const volvo = car('volvo');
    engine.update(volvo, false);
    clock.s += KEY_TURNS_AFTER_S;
    engine.update(volvo, false);
    clock.s += CRANK_S / 4;
    volvo.thr = -1; // in reverse
    engine.update(volvo, false);
    expect(player.started[1].shares.at(-1)?.[GAME_INPUT.STARTER]).toBe(0); // the starter let go
    clock.s += START.FLARE_S;
    engine.update(volvo, false);
    expect(player.started[1].shares.at(-1)?.[GAME_INPUT.REVS]).toBeCloseTo(START.FLARE, 6);
  });

  it('stops the engine, starter and all, when you get out before it caught', () => {
    const { player, clock, engine } = engineOf();
    const volvo = car('volvo');
    engine.update(volvo, false);
    clock.s += KEY_TURNS_AFTER_S;
    engine.update(volvo, false);
    engine.update(null, false, volvo);
    expect(player.started.map(v => [v.id, v.stopped])).toEqual([
      ['engine-start', false], // over in a moment, by itself
      ['engine-volvo', true],
    ]); // it never caught: nothing to switch off
  });

  it('switches nothing off when you get out before the key is turned', () => {
    const { player, engine } = engineOf();
    const volvo = car('volvo');
    engine.update(volvo, false);
    engine.update(null, false, volvo);
    expect(player.started.map(v => v.id)).not.toContain('engine-off');
  });

  it('switches the engine off once it caught, by the starter or by the throttle', () => {
    const { player, clock, engine } = engineOf();
    const volvo = car('volvo');
    engine.update(volvo, false);
    clock.s += KEY_TURNS_AFTER_S;
    engine.update(volvo, false);
    clock.s += CRANK_S + 0.05; // caught, still flaring
    engine.update(volvo, false);
    engine.update(null, false, volvo);
    expect(player.started.at(-1)?.id).toBe('engine-off');

    engine.update(volvo, false);
    volvo.thr = 1; // driven off before the key
    engine.update(volvo, false);
    engine.update(null, false, volvo);
    expect(player.started.at(-1)?.id).toBe('engine-off');
  });

  it('sounds from under the bonnet: ahead of the car’s middle, above the ground under it, wherever it drives', () => {
    const { player, start, engine } = engineOf();
    const volvo = car('volvo', { x: 20, z: 5, h: 0 }); // nose to the north, where z falls
    start(volvo);
    expect(player.started[0].at).toEqual([{ x: 20, y: 2.7, z: expect.closeTo(3.6, 6) }]); // the starter
    const [loop] = loops(player.started);
    expect(loop.at[0]).toEqual({ x: 20, y: 2.7, z: expect.closeTo(3.6, 6) });
    volvo.x = 40;
    volvo.h = Math.PI / 2; // nose to the east
    engine.update(volvo, false);
    expect(loop.at.at(-1)).toEqual({ x: expect.closeTo(41.4, 6), y: 4.7, z: expect.closeTo(5, 6) });
  });

  it('changes engine when you change car, starting in first gear, with no starter or switch-off between', () => {
    const { player, start, engine } = engineOf();
    start(car('volvo', { v: 30 }));
    engine.update(car('epa', { v: 1 }), false);
    expect(player.started.map(v => [v.id, v.stopped])).toEqual([
      ['engine-start', false],
      ['engine-volvo', true],
      ['engine-epa', false],
    ]);
    // third gear in the Volvo would have left the EPA's revs at the bottom of a gear it isn't in
    expect(player.started[2].shares[0][GAME_INPUT.REVS]).toBeLessThan(0.45);
  });

  it('stops the engine of a wreck, and neither switches it off nor starts it as you get out and in', () => {
    const { player, start, engine } = engineOf();
    const volvo = car('volvo');
    start(volvo);
    volvo.dmg = 100;
    engine.update(volvo, false);
    expect(loops(player.started)[0].stopped).toBe(true);
    engine.update(null, false, volvo);
    engine.update(volvo, false);
    expect(player.started.map(v => v.id)).toEqual(['engine-start', 'engine-volvo']);
  });

  it('asks again, now and then, for an engine whose voice was taken or that wouldn’t start', () => {
    const { player, start, engine } = engineOf();
    const volvo = car('volvo');
    player.refuses = true; // sound is off
    start(volvo);
    for (let frame = 0; frame < 100; frame++) engine.update(volvo, false);
    player.refuses = false;
    for (let frame = 0; frame < 30; frame++) engine.update(volvo, false);
    expect(player.started.map(v => v.id)).toEqual(['engine-volvo']); // the starter's moment had passed

    player.started[0].isEnding = true; // cut for a sound that matters more
    engine.update(volvo, false);
    expect(player.started).toHaveLength(1); // not at once, frame after frame
    for (let frame = 0; frame < 30; frame++) engine.update(volvo, false);
    expect(player.started).toHaveLength(2);
  });

  it('mutes the engines’ bus while the game is paused', () => {
    const { mixer, engine } = engineOf();
    engine.update(car('volvo'), true);
    expect(mixer.buses[BUS.ENGINE].muted).toBe(true);
    expect(mixer.buses[BUS.EFFECTS].muted).toBe(false);
    engine.update(car('volvo'), false);
    expect(mixer.buses[BUS.ENGINE].muted).toBe(false);
  });

  it('leaves a mute from elsewhere alone while the pause doesn’t change', () => {
    const { mixer, engine } = engineOf();
    engine.update(car('volvo'), false);
    mixer.buses[BUS.ENGINE].muted = true; // muted from the console, say
    engine.update(car('volvo'), false);
    expect(mixer.buses[BUS.ENGINE].muted).toBe(true);
  });

  it('revs the engine high in a burnout, climbing to it and falling back as the brake comes off', () => {
    const { player, clock, engine, start } = engineOf();
    const volvo = car('volvo');
    start(volvo);
    const revs = () => loops(player.started)[0].shares.at(-1)?.[GAME_INPUT.REVS] ?? 0;
    volvo.thr = 1;
    volvo.brk = true;
    clock.s += 0.1;
    engine.update(volvo, false);
    expect(revs()).toBeLessThan(BURNOUT_REVS.FLOOR + BURNOUT_REVS.SPAN); // climbing, not there at once
    for (let i = 0; i < 20; i++) {
      clock.s += 0.05;
      engine.update(volvo, false);
    }
    expect(revs()).toBeCloseTo(BURNOUT_REVS.FLOOR + BURNOUT_REVS.SPAN);
    volvo.brk = false; // let go: the car sets off, its revs from its speed again, without a jump
    clock.s += 0.05;
    engine.update(volvo, false);
    expect(revs()).toBeGreaterThan(0.6);
    for (let i = 0; i < 20; i++) {
      clock.s += 0.05;
      engine.update(volvo, false);
    }
    expect(revs()).toBeLessThan(0.3);
  });

  it('kicks as the mini-turbo fires, lifts the engine while it runs, and shuts the throttle as it runs out', () => {
    const { player, clock, engine, start } = engineOf();
    const volvo = car('volvo', { v: 15 });
    start(volvo);
    const last = () =>
      loops(player.started)
        .filter(v => v.id === SOUND.ENGINE_VOLVO)[0]
        .shares.at(-1) ?? {};
    volvo.boost = TURBO_S[1] - 0.02; // the orange spark's
    clock.s += 0.02;
    engine.update(volvo, false);
    expect(player.started.some(v => v.id === SOUND.TURBO_KICK_ORANGE)).toBe(true);
    expect(last()[GAME_INPUT.THROTTLE]).toBe(1);
    expect(last()[GAME_INPUT.KICK]).toBe(1); // the engine's own boom, at its top the moment it fires
    clock.s += BOOST_KICK.ORANGE_S;
    engine.update(volvo, false);
    expect(last()[GAME_INPUT.KICK]).toBeCloseTo(0); // and gone while the boost still runs
    volvo.boost = 0.03;
    engine.update(volvo, false);
    volvo.boost = 0; // ran out by itself
    clock.s += 0.02;
    engine.update(volvo, false);
    expect(last()[GAME_INPUT.THROTTLE]).toBe(0); // the crackle
    clock.s += BOOST_REVS.CRACKLE_S;
    engine.update(volvo, false);
    expect(last()[GAME_INPUT.THROTTLE]).toBe(0); // and the car's own throttle after it
  });

  it('kicks again for a boost fired before the last one ran out, with the new one’s spark', () => {
    const { player, clock, engine, start } = engineOf();
    const volvo = car('volvo', { v: 15, thr: 1 });
    start(volvo);
    volvo.boost = TURBO_S[1] - 0.02; // the orange
    engine.update(volvo, false);
    volvo.boost = 0.3;
    clock.s += 0.02;
    engine.update(volvo, false);
    volvo.boost = TURBO_S[0] - 0.02; // another drift's blue, while the orange still ran
    clock.s += 0.02;
    engine.update(volvo, false);
    const kicks = player.started.filter(v => v.id === SOUND.TURBO_KICK_ORANGE || v.id === SOUND.TURBO_KICK_BLUE);
    expect(kicks.map(k => k.id)).toEqual([SOUND.TURBO_KICK_ORANGE, SOUND.TURBO_KICK_BLUE]);
  });

  it('kicks smaller for the blue spark’s boost, and doesn’t crackle when a wall cuts a boost short', () => {
    const { player, clock, engine, start } = engineOf();
    const volvo = car('volvo', { v: 15, thr: 1 });
    start(volvo);
    volvo.boost = TURBO_S[0] - 0.02;
    engine.update(volvo, false);
    expect(player.started.some(v => v.id === SOUND.TURBO_KICK_BLUE)).toBe(true);
    volvo.boost = 0; // a wall: from 0.68 s left to none
    clock.s += 0.02;
    engine.update(volvo, false);
    const shares =
      loops(player.started)
        .filter(v => v.id === SOUND.ENGINE_VOLVO)[0]
        .shares.at(-1) ?? {};
    expect(shares[GAME_INPUT.THROTTLE]).toBeGreaterThan(0); // the car's own, at a cruise: not shut, as a crackle shuts it
  });

  it('crackles for a moment as a drift reaches each spark, pulling on, then steps the revs up', () => {
    const { player, clock, engine, start } = engineOf();
    const volvo = car('volvo', { v: 15, thr: 1, drift: 1 });
    start(volvo);
    const last = () =>
      loops(player.started)
        .filter(v => v.id === SOUND.ENGINE_VOLVO)[0]
        .shares.at(-1) ?? {};
    clock.s += 0.02;
    engine.update(volvo, false);
    const before = last()[GAME_INPUT.REVS] ?? 0;
    volvo.charge = TURBO_AT[0] + 0.05; // the blue
    clock.s += 0.02;
    engine.update(volvo, false);
    expect(last()[GAME_INPUT.OVERRUN]).toBe(1); // the crackle
    expect(last()[GAME_INPUT.THROTTLE]).toBe(CHARGE_LET_OFF_THROTTLE); // half lifted, so it doesn't go dull
    expect(last()[GAME_INPUT.REVS]).toBeCloseTo(before); // and the revs not up during the pops
    clock.s += CHARGE_LET_OFF_S.BLUE;
    engine.update(volvo, false);
    expect(last()[GAME_INPUT.OVERRUN]).toBe(0);
    expect(last()[GAME_INPUT.REVS]).toBeGreaterThan(before); // then a step up
  });

  it('lifts nothing for a charge left over once the drift is over', () => {
    const { player, clock, engine, start } = engineOf();
    const volvo = car('volvo', { v: 15, thr: 1 });
    start(volvo);
    const last = () =>
      loops(player.started)
        .filter(v => v.id === SOUND.ENGINE_VOLVO)[0]
        .shares.at(-1) ?? {};
    clock.s += 0.02;
    engine.update(volvo, false);
    const before = last()[GAME_INPUT.REVS] ?? 0;
    volvo.charge = TURBO_AT[1] + 0.1; // the car still holds an orange charge, but isn't drifting
    clock.s += 0.02;
    engine.update(volvo, false);
    expect(last()[GAME_INPUT.REVS]).toBeCloseTo(before, 2); // only the cruise's wander, far under a spark's lift
    expect(last()[GAME_INPUT.OVERRUN]).toBeLessThan(1);
  });

  it('works harder up the slope than down it at a cruise, along the car’s line of travel', () => {
    // the test ground rises to the east, one in ten: a heading of a quarter turn is east
    const atCruise = (more: Parameters<typeof car>[1]) => {
      const { player, clock, engine, start } = engineOf();
      const volvo = car('volvo', { v: 15, thr: 1, ...more });
      start(volvo);
      for (let i = 0; i < 100; i++) {
        clock.s += 0.05;
        engine.update(volvo, false);
      }
      return loops(player.started)[0].shares.at(-1)?.[GAME_INPUT.THROTTLE] ?? 0;
    };
    const flat = atCruise({});
    expect(atCruise({ vh: Math.PI / 2 })).toBeGreaterThan(flat + 0.2);
    expect(atCruise({ vh: -Math.PI / 2 })).toBeLessThan(flat - 0.2);
    // in reverse it travels against its heading: facing west, it backs up the slope
    expect(atCruise({ v: -5, thr: -1, vh: -Math.PI / 2 })).toBeGreaterThan(
      atCruise({ v: -5, thr: -1, vh: Math.PI / 2 }) + 0.4,
    );
    // traffic steers by its nose alone and leaves vh as it was: the slope is read along h
    const trafficUp = atCruise({ mode: CarMode.AI, h: Math.PI / 2, vh: 0 });
    expect(trafficUp).toBeGreaterThan(flat + 0.2);
    expect(trafficUp).toBeGreaterThan(atCruise({ mode: CarMode.AI, h: -Math.PI / 2, vh: 0 }) + 0.4);
  });

  it('reads a pull after a long gap between frames as the pull the rules ran, not a fraction of it', () => {
    // the rules run at most MAX_STEPS_PER_FRAME steps in a frame, so a 0.5 s hitch (a GC pause, a tab coming back)
    // gains only that much speed: it must read as the same pull a frame of that length does
    const pullAfter = (gapS: number) => {
      const { player, clock, engine, start } = engineOf();
      const volvo = car('volvo', { v: 15, thr: 1 });
      start(volvo);
      clock.s += 0.5 - gapS; // both end at the same moment, so the foot's wander is the same
      for (let i = 0; i < 100; i++) {
        clock.s += 0.05;
        engine.update(volvo, false);
      }
      volvo.v += accelOf(volvo) * STEP_S * MAX_STEPS_PER_FRAME;
      clock.s += gapS;
      engine.update(volvo, false);
      return loops(player.started)[0].shares.at(-1)?.[GAME_INPUT.THROTTLE] ?? 0;
    };
    const frame = pullAfter(STEP_S * MAX_STEPS_PER_FRAME);
    expect(pullAfter(0.5)).toBeCloseTo(frame, 2);
  });

  it('plays its model’s engine, and its type’s when it has no model', () => {
    for (const [type, model, id] of [
      ['volvo', 'impala1970', 'engine-impala'],
      ['saab', 'xc70', 'engine-xc70'],
      ['saab', 'micra-k11', 'engine-micra'],
      ['saab', null, 'engine-saab'],
    ] as const) {
      const { player, start } = engineOf();
      start(car(type, { model }));
      expect(loops(player.started).map(v => v.id)).toEqual([id]);
    }
  });

  it('crossfades to the exhaust’s own engine as one is tried on, and back as the try-on is cancelled', () => {
    const { player, clock, start, engine } = engineOf();
    const volvo = car('volvo', { model: 'volvo240' });
    start(volvo);
    const [stock] = loops(player.started);
    volvo.parts = { exhaust: EXHAUSTS.TWIN };
    engine.update(volvo, false);
    const [, twin] = loops(player.started);
    expect(twin.id).toBe('engine-volvo-twin');
    expect(twin.shares[0]).toEqual(stock.shares.at(-1)); // it comes in where the engine is, not from idle
    // both play until the new one has come up, so there is no gap
    expect(stock.stopped).toBe(false);
    clock.s += SWAP_OVERLAP_S;
    engine.update(volvo, false);
    expect(stock.stopped).toBe(true);
    expect(twin.stopped).toBe(false);
    // Avbryt: the car's own parts again
    volvo.parts = {};
    engine.update(volvo, false);
    expect(loops(player.started).map(v => v.id)).toEqual(['engine-volvo', 'engine-volvo-twin', 'engine-volvo']);
    expect(player.started.filter(v => v.id === SOUND.ENGINE_START)).toHaveLength(1); // no key, no starter
  });

  it('keeps its voice through a respray or any other part, as the exhaust is the same', () => {
    const { player, start, engine } = engineOf();
    const volvo = car('volvo', { model: 'volvo240', parts: { exhaust: EXHAUSTS.SIDE } });
    start(volvo);
    volvo.parts = { exhaust: EXHAUSTS.SIDE, spoiler: 'wing' };
    engine.update(volvo, false);
    expect(loops(player.started).map(v => v.id)).toEqual(['engine-volvo-side']);
  });

  it('starts a saved car’s engine with its exhaust from the first frame', () => {
    const { player, start } = engineOf();
    start(car('volvo', { model: 'impala1970', parts: { exhaust: EXHAUSTS.KANON } }));
    expect(loops(player.started).map(v => v.id)).toEqual(['engine-impala-kanon']);
  });

  it('keeps the old engine playing when the voices are full, and swaps once one is free', () => {
    const { player, start, engine } = engineOf();
    const volvo = car('volvo', { model: 'volvo240' });
    start(volvo);
    player.refuses = true;
    volvo.parts = { exhaust: EXHAUSTS.CHROME_TIP };
    engine.update(volvo, false);
    const [stock] = loops(player.started);
    expect(stock.stopped).toBe(false);
    player.refuses = false;
    for (let i = 0; i < 40; i++) engine.update(volvo, false);
    expect(loops(player.started).map(v => v.id)).toEqual(['engine-volvo', 'engine-volvo-chrome-tip']);
  });

  it('pops the straight pipe as you lift off from high revs, and no other exhaust', () => {
    for (const [exhaust, pops] of [
      [EXHAUSTS.KANON, 1],
      [EXHAUSTS.SIDE, 0],
    ] as const) {
      const { player, clock, start, engine } = engineOf();
      const volvo = car('volvo', { model: 'volvo240', parts: { exhaust } });
      start(volvo);
      volvo.thr = 1;
      volvo.v = specFor('volvo').max / 3.3; // near the top of first gear
      for (let i = 0; i < 60; i++) {
        clock.s += 1 / 60;
        engine.update(volvo, false);
      }
      expect(player.started.at(-1)?.shares.at(-1)?.[GAME_INPUT.REVS]).toBeGreaterThan(LIFT_OFF.FROM_REVS);
      volvo.thr = 0;
      for (let i = 0; i < 30; i++) {
        clock.s += 1 / 60;
        engine.update(volvo, false);
      }
      expect(player.started.filter(v => v.id === SOUND.EXHAUST_POP)).toHaveLength(pops);
    }
  });

  it('leaves no old loop playing when you get out in the middle of a swap', () => {
    const { player, start, engine } = engineOf();
    const volvo = car('volvo', { model: 'volvo240' });
    start(volvo);
    volvo.parts = { exhaust: EXHAUSTS.TWIN };
    engine.update(volvo, false);
    volvo.parts = { exhaust: EXHAUSTS.SIDE };
    engine.update(volvo, false);
    engine.update(null, false);
    expect(loops(player.started).map(v => v.stopped)).toEqual([true, true, true]);
  });
});
