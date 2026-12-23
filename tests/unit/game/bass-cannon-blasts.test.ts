import { describe, expect, it } from 'vitest';
import { BassCannonBlasts } from '#game/bass-cannon-blasts';
import type { Car } from '#game/cars';
import type { Npc } from '#game/pedestrians';
import { BASS_CANNON, BASS_WAVE } from '#game/sim/bass-cannon';

const SOUTH = Math.PI; // the blasts below go south (+z) from the origin

function setUp(pcar: Car | null = null) {
  const npcs = [
    { x: 0, z: 2 }, // near the tip
    { x: 0, z: 9 }, // far down the cone
    { x: 8, z: 1 }, // off to its side
  ] as Npc[];
  const knocked: Npc[] = [],
    shoves: number[][] = [],
    carShoves: number[][] = [],
    dents: number[] = [],
    falls: number[][] = [],
    bursts: number[][] = [];
  const player = { x: 0, z: 4 };
  const blasts = new BassCannonBlasts({
    crowd: { npcs },
    ragdolls: {
      push: n => {
        knocked.push(n);
        return true;
      },
    },
    player,
    pcar,
    shovePlayer: (dx, dz, hp) => {
      shoves.push([dx, dz, hp]);
      return true;
    },
    shoveCar: (_c, dvx, dvz) => carShoves.push([dvx, dvz]),
    damageCar: (_c, n) => dents.push(n),
    shake: () => {},
    knockDown: (dx, dz, hp) => {
      falls.push([dx, dz, hp]);
      return true;
    },
    groundAt: () => 0,
    burst: (x, y, z) => bursts.push([x, y, z]),
  });
  const fly = (s: number) => {
    for (let t = 0; t < s; t += 1 / 60) blasts.step(1 / 60);
  };
  return { blasts, npcs, knocked, shoves, carShoves, dents, falls, bursts, fly, player };
}

describe('a bass cannon blast (#2136)', () => {
  it('fired from the box you man, knocks over the people in it and spares you (#2140)', () => {
    const t = setUp();
    expect(t.blasts.blast(0, 0, SOUTH, BASS_CANNON.DROP, true)).toBe(false);
    expect(t.knocked).toEqual([t.npcs[0], t.npcs[1]]);
    expect(t.shoves).toHaveLength(0);
    t.blasts.sendWave(0, 0, t.player.x, t.player.z, true); // your own wave, landing on you
    t.fly(BASS_WAVE.FLIGHT_S + 0.1);
    expect(t.falls).toHaveLength(0);
    expect(t.bursts).toHaveLength(1);
  });

  it('knocks over the people near its tip on a kick, and everyone in the cone on the drop', () => {
    const kick = setUp();
    kick.blasts.blast(0, 0, SOUTH, BASS_CANNON.KICK);
    expect(kick.knocked).toEqual([kick.npcs[0]]);
    const drop = setUp();
    drop.blasts.blast(0, 0, SOUTH, BASS_CANNON.DROP);
    expect(drop.knocked).toEqual([drop.npcs[0], drop.npcs[1]]);
  });

  it('shoves you away from it and hurts you on foot', () => {
    const { blasts, shoves } = setUp();
    expect(blasts.blast(0, 0, SOUTH, BASS_CANNON.DROP)).toBe(true);
    const [dx, dz, hp] = shoves[0];
    expect(dx).toBeCloseTo(0);
    expect(dz).toBeGreaterThan(1);
    expect(hp).toBe(BASS_CANNON.DROP.hp);
  });

  it('throws the car you drive aside and dents it, and leaves you be', () => {
    const car = { x: 0, z: 5 } as Car;
    const { blasts, shoves, carShoves, dents } = setUp(car);
    expect(blasts.blast(0, 0, SOUTH, BASS_CANNON.DROP)).toBe(true);
    expect(shoves).toHaveLength(0);
    expect(carShoves[0][1]).toBeGreaterThan(3);
    expect(dents).toEqual([BASS_CANNON.DROP.carDmg]);
  });

  it('misses you outside its cone', () => {
    const { blasts, shoves, player } = setUp();
    player.x = 6;
    player.z = -2;
    expect(blasts.blast(0, 0, SOUTH, BASS_CANNON.DROP)).toBe(false);
    expect(shoves).toHaveLength(0);
  });

  describe('its bass wave, on the drop', () => {
    it('flies for a while, then bursts where it was lobbed', () => {
      const { blasts, bursts, fly } = setUp();
      blasts.sendWave(0, 0, 0, 4);
      fly(BASS_WAVE.FLIGHT_S - 0.1);
      expect(bursts).toHaveLength(0);
      expect(blasts.waves).toHaveLength(1);
      fly(0.15);
      expect(bursts).toHaveLength(1);
      expect(bursts[0][2]).toBeCloseTo(4);
      expect(blasts.waves).toHaveLength(0);
    });

    it('knocks you over on foot, thrown out from its middle, the drop’s hurt and all', () => {
      const { blasts, falls, fly, player } = setUp();
      blasts.sendWave(0, 0, 0, player.z - 1); // a metre short of you
      fly(1);
      expect(falls).toHaveLength(1);
      const [dx, dz, hp] = falls[0];
      expect(dx).toBeCloseTo(0);
      expect(dz).toBeGreaterThan(1); // on, away from it
      expect(hp).toBe(BASS_CANNON.DROP.hp);
    });

    it('right on you, throws you the way it flew', () => {
      const { blasts, falls, fly, player } = setUp();
      blasts.sendWave(0, 0, player.x, player.z);
      fly(1);
      expect(falls[0][1]).toBeGreaterThan(0);
    });

    it('misses you once you are out of its burst', () => {
      const { blasts, falls, fly, player } = setUp();
      blasts.sendWave(0, 0, player.x, player.z);
      player.x += BASS_WAVE.RADIUS_M + 0.5; // ran off to the side
      fly(1);
      expect(falls).toHaveLength(0);
    });

    it('knocks over the people in its burst, and throws your car aside', () => {
      const car = { x: 0, z: 4.5 } as Car;
      const { blasts, knocked, npcs, carShoves, dents, falls, fly } = setUp(car);
      blasts.sendWave(0, 0, 0, 3);
      fly(1);
      expect(knocked).toEqual([npcs[0]]);
      expect(carShoves).toHaveLength(1);
      expect(carShoves[0][1]).toBeGreaterThan(0);
      expect(dents).toEqual([BASS_CANNON.DROP.carDmg]);
      expect(falls).toHaveLength(0);
    });
  });
});
