import { describe, expect, it } from 'vitest';
import { AmbienceSound } from '#game/audio/ambience-sound';
import type { PlayingSound } from '#game/audio/player';
import type { InputShares } from '#game/audio/voice';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND } from '#game/sim/sounds/library';
import type { Around } from '#world/surroundings';

// a stub player: it starts what it is asked for unless told to refuse, and remembers what each voice was given
function stubPlayer() {
  const started: { id: string; shares: InputShares[]; stopped: boolean; isEnding: boolean }[] = [];
  const state = { refuse: false, asked: 0, hasRoom: true };
  return {
    started,
    state,
    get hasRoom() {
      return state.hasRoom;
    },
    play(id: string, shares: InputShares = {}): PlayingSound | null {
      state.asked++;
      if (state.refuse) return null;
      const voice = { id, shares: [{ ...shares }], stopped: false, isEnding: false };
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
        moveTo: () => {},
        get isEnding() {
          return voice.isEnding;
        },
      };
    },
  };
}

// where you stand decides what is around you: a wood west of x = 0, a lake east of x = 1000, a field between
const placeAt = (x: number, out: Around): Around => {
  out.trees = x < 0 ? 1 : 0;
  out.water = x > 1000 ? 1 : 0;
  out.built = 0;
  return out;
};

function ambienceOf(windMps = 0) {
  const player = stubPlayer();
  const clock = { hour: 12, night: 0, windMps };
  const sound = new AmbienceSound(player, { around: (x, _z, out) => placeAt(x, out) }, () => clock);
  return { player, clock, sound };
}

const playing = (player: ReturnType<typeof stubPlayer>) => player.started.filter(v => !v.stopped).map(v => v.id);

// enough frames for what is around you to be asked again
const LOOK_FRAMES = 20;
const frames = (sound: AmbienceSound, x: number, n: number) => {
  for (let i = 0; i < n; i++) sound.update(x, 0);
};

describe('AmbienceSound', () => {
  it('plays the forest in the wood and the lake by the water, following them every frame', () => {
    const { player, sound } = ambienceOf();
    frames(sound, -100, 3);
    expect(playing(player)).toEqual([SOUND.AMBIENCE_FOREST]);
    const forest = player.started[0];
    expect(forest.shares.length).toBe(3);
    expect(forest.shares[2][GAME_INPUT.PRESENCE]).toBe(1);
    expect(forest.shares[2][GAME_INPUT.CHORUS]).toBeCloseTo(0.45);
  });

  it('lets a bed go as you leave its place, and starts the next', () => {
    const { player, sound } = ambienceOf();
    frames(sound, -100, 1);
    expect(playing(player)).toEqual([SOUND.AMBIENCE_FOREST]);
    // by the lake, a bird or two still sings over the water
    frames(sound, 2000, LOOK_FRAMES);
    expect(playing(player)).toEqual([SOUND.AMBIENCE_FOREST, SOUND.AMBIENCE_LAKE]);
    frames(sound, 500, LOOK_FRAMES);
    expect(player.started[1].stopped).toBe(true);
  });

  it('plays the wind over open ground when it blows, and not on a calm day', () => {
    // a bird or two sings in the field too
    const calm = ambienceOf(0);
    frames(calm.sound, 500, 3);
    expect(playing(calm.player)).toEqual([SOUND.AMBIENCE_FOREST]);
    const windy = ambienceOf(7);
    frames(windy.sound, 500, 3);
    expect(playing(windy.player)).toEqual([SOUND.AMBIENCE_FOREST, SOUND.AMBIENCE_WIND]);
  });

  it('asks again now and then for a bed the player wouldn’t start, not every frame', () => {
    const { player, sound } = ambienceOf();
    player.state.refuse = true;
    frames(sound, -100, 10);
    expect(player.state.asked).toBe(1);
    player.state.refuse = false;
    frames(sound, -100, 40);
    expect(playing(player)).toEqual([SOUND.AMBIENCE_FOREST]);
  });

  it('takes no voice from anything: with none free it waits, and starts once one is', () => {
    const { player, sound } = ambienceOf();
    player.state.hasRoom = false;
    frames(sound, -100, 40);
    expect(player.state.asked).toBe(0);
    player.state.hasRoom = true;
    frames(sound, -100, 31);
    expect(playing(player)).toEqual([SOUND.AMBIENCE_FOREST]);
  });

  it('starts a bed again once a sound that matters more has taken its voice', () => {
    const { player, sound } = ambienceOf();
    frames(sound, -100, 1);
    player.started[0].isEnding = true;
    frames(sound, -100, 1);
    expect(player.started.map(v => v.id)).toEqual([SOUND.AMBIENCE_FOREST, SOUND.AMBIENCE_FOREST]);
  });
});
