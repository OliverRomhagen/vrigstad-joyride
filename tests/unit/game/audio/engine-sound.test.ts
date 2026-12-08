import { describe, expect, it } from 'vitest';
import { CRANK_S, EngineSound, KEY_TURNS_AFTER_S } from '#game/audio/engine-sound';
import { Mixer } from '#game/audio/mixer.svelte';
import type { WorldPoint } from '#game/audio/place';
import type { PlayingSound } from '#game/audio/player';
import type { InputShares } from '#game/audio/voice';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND } from '#game/sim/sounds/library';
import { BUS } from '#game/sim/sounds/patch';
import { noMods } from '#game/sim/upgrades';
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
  more: { v?: number; thr?: number; dmg?: number; x?: number; z?: number; h?: number } = {},
) => ({
  type,
  T: specFor(type),
  mods: noMods(),
  limiterOff: false,
  v: 0,
  thr: 0,
  dmg: 0,
  x: 0,
  z: 0,
  h: 0,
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
  // gets into `car`, waits for the key and the starter, so the engine's loop is playing
  const start = (car: Parameters<EngineSound['update']>[0]) => {
    engine.update(car, false);
    clock.s += KEY_TURNS_AFTER_S;
    engine.update(car, false);
    clock.s += CRANK_S;
    engine.update(car, false);
  };
  return { player, mixer, clock, engine, start };
}

/** the sounds started, by id, leaving out the starter's crank and the switch-off */
const loops = <T extends { id: string }>(started: T[]) =>
  started.filter(v => v.id !== SOUND.ENGINE_START && v.id !== SOUND.ENGINE_OFF);

describe('EngineSound', () => {
  it('starts the car’s own engine as you get in, follows it each frame, and stops it as you get out', () => {
    const { player, start, engine } = engineOf();
    engine.update(null, false);
    expect(player.started).toEqual([]);

    const volvo = car('volvo');
    start(volvo);
    expect(player.started.map(v => v.id)).toEqual(['engine-start', 'engine-volvo']);
    volvo.v = specFor('volvo').max / 6; // halfway through first gear
    volvo.thr = 1;
    engine.update(volvo, false);
    const [loop] = loops(player.started);
    expect(loops(player.started)).toHaveLength(1); // the same voice, moved
    expect(loop.shares.at(-1)).toMatchObject({
      [GAME_INPUT.REVS]: expect.closeTo(0.5, 6),
      [GAME_INPUT.THROTTLE]: 1,
    });

    engine.update(null, false, volvo); // stepped out
    expect(loop.stopped).toBe(true);
    expect(player.started.at(-1)?.id).toBe('engine-off');
  });

  it('switches nothing off when you leave the car by being sent back to Torget, busted or knocked out', () => {
    const { player, start, engine } = engineOf();
    const volvo = car('volvo');
    start(volvo);
    engine.update(null, false, null);
    expect(loops(player.started)[0].stopped).toBe(true);
    expect(player.started.map(v => v.id)).not.toContain('engine-off');
  });

  it('lets go of the starter when you get out before it caught', () => {
    const { player, clock, engine } = engineOf();
    const volvo = car('volvo');
    engine.update(volvo, false);
    clock.s += KEY_TURNS_AFTER_S;
    engine.update(volvo, false);
    engine.update(null, false, volvo);
    expect(player.started.map(v => [v.id, v.stopped])).toEqual([
      ['engine-start', true],
      ['engine-off', false],
    ]);
  });

  it('starts the loop at once when the starter didn’t play', () => {
    const { player, clock, engine } = engineOf();
    const volvo = car('volvo');
    engine.update(volvo, false);
    clock.s += KEY_TURNS_AFTER_S;
    player.refuses = true; // inside its cooldown, say
    engine.update(volvo, false);
    player.refuses = false;
    for (let frame = 0; frame < 30; frame++) engine.update(volvo, false);
    expect(player.started.map(v => v.id)).toEqual(['engine-volvo']);
  });

  it('turns the key once the door has shut', () => {
    const { player, clock, engine } = engineOf();
    const volvo = car('volvo');
    engine.update(volvo, false);
    clock.s += KEY_TURNS_AFTER_S / 2;
    engine.update(volvo, false);
    expect(player.started).toEqual([]);
    clock.s += KEY_TURNS_AFTER_S / 2;
    engine.update(volvo, false);
    expect(player.started.map(v => v.id)).toEqual(['engine-start']);
  });

  it('starts the engine at once, with no starter, when you drive off before the key is turned', () => {
    const { player, engine } = engineOf();
    const volvo = car('volvo');
    engine.update(volvo, false);
    volvo.thr = 1;
    engine.update(volvo, false);
    expect(player.started.map(v => v.id)).toEqual(['engine-volvo']);
  });

  it('cranks the starter before the loop, and catches at once when you touch the throttle', () => {
    const { player, clock, engine } = engineOf();
    const volvo = car('volvo');
    engine.update(volvo, false);
    clock.s += KEY_TURNS_AFTER_S;
    engine.update(volvo, false);
    clock.s += CRANK_S / 2;
    engine.update(volvo, false);
    expect(player.started.map(v => v.id)).toEqual(['engine-start']);
    volvo.thr = -1; // in reverse
    engine.update(volvo, false);
    expect(player.started.map(v => v.id)).toEqual(['engine-start', 'engine-volvo']);
  });

  it('sounds from under the bonnet: ahead of the car’s middle, above the ground under it, wherever it drives', () => {
    const { player, start, engine } = engineOf();
    const volvo = car('volvo', { x: 20, z: 5, h: 0 }); // nose to the north, where z falls
    start(volvo);
    expect(player.started[0].at).toEqual([{ x: 20, y: 2.7, z: expect.closeTo(3.6, 6) }]); // the starter
    const [loop] = loops(player.started);
    expect(loop.at).toEqual([{ x: 20, y: 2.7, z: expect.closeTo(3.6, 6) }]);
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
});
