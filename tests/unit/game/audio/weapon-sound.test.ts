import { describe, expect, it } from 'vitest';
import { Mixer } from '#game/audio/mixer.svelte';
import { SoundPlayer } from '#game/audio/player';
import { registerGunSoundCommand, WeaponSound } from '#game/audio/weapon-sound';
import { Commands } from '#game/commands';
import { AmmoId } from '#game/sim/ammo';
import { newGunHeat } from '#game/sim/gun-heat';
import { HitKind, WEAPONS } from '#game/sim/shots';
import { SOUNDS } from '#game/sim/sounds/library';
import { GUN_TAKES, GunTake } from '#game/sim/sounds/weapons';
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
  it('plays every weapon firing and every ammo landing in every take without throwing', () => {
    const player = playing();
    const sound = new WeaponSound(player);
    for (const take of GUN_TAKES) {
      sound.take = take.id;
      for (const w of WEAPONS) {
        expect(() => sound.fired(w.id, 0, 1, 0), `${take.id} ${w.id}`).not.toThrow();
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
    }
    expect(player.state.started).toBeGreaterThan(0);
  });

  it('runs the minigun’s loop from spin-up to overheating, through every take', () => {
    const player = playing();
    const sound = new WeaponSound(player);
    const heat = newGunHeat();
    for (const take of GUN_TAKES) {
      sound.take = take.id;
      for (const [spin, h, overheated] of [
        [0.2, 0, false],
        [1, 0.8, false],
        [0, 1, true],
        [0, 0, false],
      ] as const) {
        Object.assign(heat, { spin, heat: h, overheated });
        expect(() => sound.gun(heat, !overheated, 0, 1, 0, false), take.id).not.toThrow();
      }
    }
  });
});

describe('gun-sound', () => {
  it('registers as the lab registers it, and switches the take', () => {
    const c = new Commands();
    const sound = new WeaponSound(playing());
    registerGunSoundCommand(c, sound);
    expect(c.run('gun-sound whoof')).toMatch(/^Gun sound: whoof/);
    expect(sound.take).toBe(GunTake.WHOOF);
    expect(c.run('gun-sound')).toContain('cap: ');
  });
});
