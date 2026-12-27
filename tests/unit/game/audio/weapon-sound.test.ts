import { describe, expect, it } from 'vitest';
import { Mixer } from '#game/audio/mixer.svelte';
import { SoundPlayer } from '#game/audio/player';
import { WeaponSound } from '#game/audio/weapon-sound';
import { AmmoId } from '#game/sim/ammo';
import { newGunHeat } from '#game/sim/gun-heat';
import { HitKind, WEAPONS } from '#game/sim/shots';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { SOUND, SOUNDS } from '#game/sim/sounds/library';
import { WEAPON_SOUND } from '#game/sim/sounds/weapons';
import { fakeContext } from './fake-context';

function playing() {
  const ctx = fakeContext();
  const player = new SoundPlayer({
    sounds: SOUNDS,
    mixer: new Mixer(),
    budget: 64,
    rnd: () => 0.5,
    makeContext: () => ctx.asContext,
  });
  player.unlock();
  return player;
}

describe('WeaponSound', () => {
  it('plays every weapon firing and every ammo landing without throwing', () => {
    const player = playing();
    const sound = new WeaponSound(player);
    for (const w of WEAPONS) {
      expect(() => sound.fired(w.id, 0, 1, 0), w.id).not.toThrow();
      for (const ammo of Object.values(AmmoId))
        for (const kind of Object.values(HitKind))
          for (const [bounced, wentOff] of [
            [false, false],
            [true, false],
            [false, true],
          ])
            expect(() => sound.landed(w.id, ammo, kind, 0, 0, 0, 40, bounced, wentOff)).not.toThrow();
    }
    expect(() => sound.marked(true)).not.toThrow();
    expect(player.state.started).toBeGreaterThan(0);
  });

  it('runs the minigun’s loop from spin-up to overheating', () => {
    const player = playing();
    const sound = new WeaponSound(player);
    const heat = newGunHeat();
    for (const [spin, h, overheated] of [
      [0.2, 0, false],
      [1, 0.8, false],
      [0, 1, true],
      [0, 0, false],
    ] as const) {
      Object.assign(heat, { spin, heat: h, overheated });
      expect(() => sound.gun(heat, !overheated, 0, 1, 0, false)).not.toThrow();
    }
  });

  it('clunks once as the minigun overheats, not again when you switch away and back before it cools', () => {
    const played: string[] = [];
    const sound = new WeaponSound({
      play: id => {
        played.push(id);
        return null;
      },
    });
    const heat = Object.assign(newGunHeat(), { spin: 0, heat: 1, overheated: true });
    sound.gun(heat, true, 0, 1, 0, false);
    // another weapon in hand: no spinning gun
    for (let i = 0; i < 5; i++) sound.gun(null, false, 0, 1, 0, false);
    sound.gun(heat, true, 0, 1, 0, false);
    expect(played.filter(id => id === WEAPON_SOUND.MINIGUN_OVERHEAT)).toHaveLength(1);
  });
});

// a stub player that remembers each voice it starts and what it was sent
function burnsOf() {
  const voices: { id: string; approach: number[]; stopped: boolean }[] = [];
  const ears = { x: 0, y: 0, z: 0 };
  const sound = new WeaponSound(
    {
      play: (id, shares = {}) => {
        const v = { id, approach: [shares[GAME_INPUT.APPROACH] ?? -1], stopped: false };
        voices.push(v);
        return {
          stop: () => {
            v.stopped = true;
          },
          cut: () => {
            v.stopped = true;
          },
          setInputs: s => void v.approach.push(s[GAME_INPUT.APPROACH] ?? -1),
          moveTo: () => {},
          get isEnding() {
            return v.stopped;
          },
        };
      },
    },
    () => ears,
  );
  const heard = () => voices.filter(v => !v.stopped);
  return { voices, sound, heard };
}

const missile = (z: number, vz: number, homing = false) => ({
  x: 0,
  y: 1,
  z,
  vx: 0,
  vy: 0,
  vz,
  homing: homing ? { turnRadS: 2.5, coneRad: 0.5, reachM: 80, armedM: 3 } : undefined,
});

describe('WeaponSound: an RC helicopter’s missiles', () => {
  it('burns one loop a missile while its motor burns, of its kind, and lets it go as it burns out', () => {
    const { sound, heard } = burnsOf();
    const rocket = missile(-10, 20),
      homing = missile(-10, 20, true);
    sound.missile(rocket, true);
    sound.missile(homing, true);
    sound.missile(rocket, true);
    expect(heard().map(v => v.id)).toEqual([WEAPON_SOUND.MISSILE_ROCKET, WEAPON_SOUND.MISSILE_HOMING]);
    sound.missile(rocket, false);
    expect(heard().map(v => v.id)).toEqual([WEAPON_SOUND.MISSILE_HOMING]);
    sound.missile(rocket, false); // gone already: nothing more
    expect(heard()).toHaveLength(1);
  });

  it('bends it up as it comes at you and down as it goes', () => {
    const { sound, voices } = burnsOf();
    const m = missile(-10, 20); // north of the ears, flying south at them
    sound.missile(m, true);
    m.z = 10; // past, flying on away
    sound.missile(m, true);
    const [coming, going] = voices[0].approach;
    expect(coming).toBeGreaterThan(0.5);
    expect(going).toBeLessThan(0.5);
  });

  it('keeps a missile whose voice was taken quiet until it burns out, and the next one on the same shot heard', () => {
    const { sound, voices, heard } = burnsOf();
    const m = missile(0, 10);
    sound.missile(m, true);
    voices[0].stopped = true; // taken by the player for a sound that matters more
    sound.missile(m, true);
    sound.missile(m, true);
    expect(voices).toHaveLength(1);
    sound.missile(m, false);
    sound.missile(m, true); // the shot fired again as a new missile
    expect(heard()).toHaveLength(1);
    expect(voices).toHaveLength(2);
  });

  it('gives a fifth missile the oldest one’s burn', () => {
    const { sound, voices, heard } = burnsOf();
    const ms = Array.from({ length: 5 }, (_, i) => missile(i, 10));
    for (const m of ms) sound.missile(m, true);
    expect(voices[0].stopped).toBe(true);
    expect(heard()).toHaveLength(4);
  });

  it('keeps the missile whose burn was taken quiet while it burns on, so no burn restarts every frame', () => {
    const { sound, voices, heard } = burnsOf();
    const ms = Array.from({ length: 5 }, (_, i) => missile(i, 10));
    for (let frame = 0; frame < 3; frame++) for (const m of ms) sound.missile(m, true);
    expect(voices).toHaveLength(5); // the four first, then the fifth's: none started again
    expect(heard()).toHaveLength(4);
    sound.missile(ms[0], false); // the bumped one burns out
    sound.missile(ms[0], true); // and, as a pooled shot, flies again as a new missile
    expect(voices).toHaveLength(6);
  });

  it('lets every burn go under the pause menu, and hears one still burning again after it', () => {
    const { sound, heard, voices } = burnsOf();
    const m = missile(0, 10);
    sound.missile(m, true);
    sound.hold(false);
    expect(heard()).toHaveLength(1);
    sound.hold(true);
    expect(heard()).toHaveLength(0);
    sound.missile(m, true);
    expect(heard()).toHaveLength(1);
    expect(voices).toHaveLength(2);
  });

  it('leaves a phone’s voices to the helicopter’s guns, launches, hits and crashes with every burn and the rotor playing', () => {
    const ctx = fakeContext();
    const player = new SoundPlayer({
      sounds: SOUNDS,
      mixer: new Mixer(),
      budget: 8,
      rnd: () => 0.5,
      makeContext: () => ctx.asContext,
    });
    player.unlock();
    const at = { x: 0, y: 1, z: 0 };
    for (const id of [SOUND.ROTOR_RC, SOUND.ROTOR_WHINE_RC, SOUND.ENGINE_VOLVO, SOUND.AMBIENCE_WIND])
      expect(player.play(id, {}, at), id).not.toBeNull();
    const sound = new WeaponSound(player);
    for (const m of [missile(0, 10), missile(1, 10), missile(2, 10, true), missile(3, 10, true)])
      sound.missile(m, true);
    expect(player.state.voices).toBe(8);
    for (const id of [SOUND.SLANG_TOY, SOUND.MISSILE_LAUNCH, SOUND.TOY_TICK, SOUND.CRASH_TOY])
      expect(player.play(id, { [GAME_INPUT.IMPACT]: 0.5 }, at), id).not.toBeNull();
  });
});
