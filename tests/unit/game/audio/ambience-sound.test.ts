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
  const state = { refuse: false, asked: 0, hasRoom: true, audition: '' };
  return {
    started,
    state,
    get hasRoom() {
      return state.hasRoom;
    },
    // the console's `sound play` of a bed, which the stub doesn't count among `started`
    isPlaying: (id: string) => id === state.audition,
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
// a bed plays on under its stop level for about its fade before it is stopped
const LINGER_FRAMES = 181;
const frames = (sound: AmbienceSound, x: number, n: number, indoors = false) => {
  for (let i = 0; i < n; i++) sound.update(x, 0, indoors);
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
    frames(sound, 2000, LOOK_FRAMES);
    expect(player.started[0].stopped).toBe(false); // it follows its presence down for its fade first
    frames(sound, 2000, LINGER_FRAMES);
    expect(player.started[0].stopped).toBe(true);
    expect(playing(player)).toEqual([SOUND.AMBIENCE_LAKE]);
    // in the field, on a calm day, nothing
    frames(sound, 500, LOOK_FRAMES + LINGER_FRAMES);
    expect(playing(player)).toEqual([]);
  });

  it('keeps a bed that is fading out as you come back into its place, rather than starting it from nothing', () => {
    const { player, sound } = ambienceOf();
    frames(sound, -100, 1);
    frames(sound, 500, LOOK_FRAMES);
    frames(sound, -100, LOOK_FRAMES);
    frames(sound, -100, LINGER_FRAMES);
    expect(player.started.map(v => v.id)).toEqual([SOUND.AMBIENCE_FOREST]);
    expect(player.started[0].stopped).toBe(false);
  });

  it('plays the wind over open ground when it blows, and not on a calm day', () => {
    const calm = ambienceOf(0);
    frames(calm.sound, 500, 3);
    expect(playing(calm.player)).toEqual([]);
    const windy = ambienceOf(7);
    frames(windy.sound, 500, 3);
    expect(playing(windy.player)).toEqual([SOUND.AMBIENCE_WIND]);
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

  it('starts a bed again a few seconds after a sound that matters more has taken its voice, not between its sounds', () => {
    const { player, sound } = ambienceOf();
    frames(sound, -100, 1);
    player.started[0].isEnding = true;
    frames(sound, -100, 200);
    expect(player.started.length).toBe(1);
    frames(sound, -100, 41);
    expect(player.started.map(v => v.id)).toEqual([SOUND.AMBIENCE_FOREST, SOUND.AMBIENCE_FOREST]);
  });

  it('leaves the console’s audition of a bed alone, and starts its own once that is over', () => {
    const { player, sound } = ambienceOf();
    player.state.audition = SOUND.AMBIENCE_FOREST;
    frames(sound, -100, 100);
    expect(player.state.asked).toBe(0);
    player.state.audition = '';
    frames(sound, -100, 31);
    expect(playing(player)).toEqual([SOUND.AMBIENCE_FOREST]);
  });

  it('turns every bed down indoors', () => {
    const { player, sound } = ambienceOf();
    frames(sound, -100, 1);
    frames(sound, -100, 1, true);
    const { shares } = player.started[0];
    expect(shares[shares.length - 1][GAME_INPUT.PRESENCE]).toBeCloseTo(0.1);
  });
});
