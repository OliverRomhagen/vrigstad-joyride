import { describe, expect, it } from 'vitest';
import {
  moveToy,
  startWand,
  WAND_FAR_M,
  WAND_NEAR_M,
  WAND_RIGHT_RAD,
  WandMove,
  wandAim,
  wandMove,
} from '#game/cat-wand';
import { colony } from './cat-colony';

describe('wandAim', () => {
  it('lays the feather the way the camera looks, a little right, far when you look out and near when you look down', () => {
    const at = { x: 10, z: 20 },
      out = { x: 0, z: 0 };
    wandAim(at, -WAND_RIGHT_RAD, 0.06, out); // just left of north, level: the feather north
    expect(out.x).toBeCloseTo(10);
    expect(out.z).toBeCloseTo(20 - WAND_FAR_M);
    wandAim(at, Math.PI / 2 - WAND_RIGHT_RAD, 1.25, out); // just left of east, steeply down: the feather east
    expect(out.x).toBeCloseTo(10 + WAND_NEAR_M);
    expect(out.z).toBeCloseTo(20);
    wandAim(at, 0, 0.06, out); // north: right of it
    expect(out.x).toBeGreaterThan(10.5);
  });
});

describe('moveToy', () => {
  it('moves the feather after your aim no faster than it can, and counts how long it has lain still', () => {
    const { cat } = colony(),
      at = { x: 0, z: 0 },
      w = startWand(cat, at, 0, 0.06);
    const x0 = w.toy.x,
      z0 = w.toy.z;
    moveToy(w, at, Math.PI, 0.06, 0.1); // turned right round: the aim is 4.4 m away
    expect(Math.hypot(w.toy.x - x0, w.toy.z - z0)).toBeCloseTo(0.4); // 4 m/s for 0.1 s
    expect(w.stillS).toBe(0);
    for (let i = 0; i < 60; i++) moveToy(w, at, Math.PI, 0.06, 0.1);
    expect(Math.hypot(w.toy.x, w.toy.z)).toBeCloseTo(WAND_FAR_M);
    expect(w.toy.z).toBeGreaterThan(1.5); // south now
    expect(w.stillS).toBeGreaterThan(4);
  });
});

describe('wandMove', () => {
  it('pounces at a feather that just moved within reach, creeps after one further off, and only watches one held still', () => {
    const { cat } = colony(),
      w = startWand(cat, { x: 0, z: 0 }, 0, 0.06);
    w.t = 10; // well into the game
    const at = (d: number, stillS: number) => {
      Object.assign(cat, { x: w.toy.x + d, z: w.toy.z });
      w.stillS = stillS;
      return wandMove(w);
    };
    expect(at(1, 0.2)).toBe(WandMove.POUNCE);
    expect(at(1, 1.5)).toBe(WandMove.WATCH); // held still: nothing to jump at
    expect(at(0.3, 0.2)).toBe(WandMove.WATCH); // right by it
    expect(at(3, 0.2)).toBe(WandMove.STALK);
    expect(at(5, 0.2)).toBe(WandMove.WATCH); // too far to bother
    w.restS = 1;
    expect(at(1, 0.2)).toBe(WandMove.WATCH); // resting after a pounce
  });

  it('waits for the first flick of a new game', () => {
    const { cat } = colony(),
      at = { x: 0, z: 0 },
      w = startWand(cat, at, 0, 0.06);
    Object.assign(cat, { x: w.toy.x + 1, z: w.toy.z }); // within reach of the feather
    expect(wandMove(w)).toBe(WandMove.WATCH);
    moveToy(w, at, 0, 0.06, 0.1); // the camera held still
    expect(wandMove(w)).toBe(WandMove.WATCH);
    moveToy(w, at, 0.1, 0.06, 0.1); // the first flick
    expect(wandMove(w)).toBe(WandMove.POUNCE);
  });
});
