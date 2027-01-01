// A world to throw a driver out in, for the tests (#1763): flat ground, one footpath, a real crowd and real ragdolls.
import { type Car, CarMode } from '#game/cars';
import { Crowd, type Npc } from '#game/pedestrians';
import { Ragdolls } from '#game/ragdolls';
import type { ThrowDeps } from '#game/thrown-driver';
import type { BuildingIndex } from '#world/buildings';
import { makeRnd } from '#world/random';
import type { RoadLine } from '#world/roads';

// A stopped car 2 m east of the origin, facing north: its driver's door is on the west, towards x = 0.
export const stopped = (o: Partial<Car> = {}) => ({ x: 2, z: 0, h: 0, vh: 0, v: 0, mode: CarMode.AI, ...o }) as Car;

/**
 * Flat ground with one footpath along z through x = 0 and no roads in the grid (so nobody spawns), a real crowd and real
 * ragdolls; you sit in the car you took. `collide` is what stepOut tries the doors against; `seed` the game's main stream.
 */
export function throwWorld(o: { collide?: ThrowDeps['collide']; seed?: number; coarse?: boolean } = {}) {
  const base = makeRnd(o.seed ?? 1);
  let rolls = 0; // how often the game's main stream was rolled
  const rnd = () => {
    rolls++;
    return base();
  };
  const player = { x: 2, z: 0 },
    drive = { riding: true };
  const path = {
    p: [
      [0, -200],
      [0, 200],
    ],
    c: 9,
    n: '',
  } as unknown as RoadLine;
  const crowd = new Crowd({
    roads: { lines: [path], forEachCell: () => {} },
    buildings: { collide: () => false, footprints: [] } as unknown as BuildingIndex,
    labels: [],
    walkOffset: () => 0,
    coarse: false,
    hour: 10,
    dark: 0,
    lightAt: () => 1,
    inWater: () => false,
    waterDepthAt: () => 0,
    rnd,
    pick: a => a[Math.floor(rnd() * a.length)],
    advance: n => {
      n.dir = -n.dir;
      n.a += n.dir > 0 ? 0 : 1;
    },
    cars: [],
    player,
    get riding() {
      return drive.riding;
    },
    outOfReach: false,
    toast: () => {},
    sayLater: () => {},
    shove: () => true,
  });
  let stars = 0;
  const ragdolls = new Ragdolls({
    world: { groundAt: () => 0, collide: () => false },
    crowd,
    coarse: !!o.coarse,
    pcar: null,
    knockedDown: () => {
      stars++;
      return true;
    },
  });
  const deps: ThrowDeps = { crowd, ragdolls, collide: o.collide ?? (() => {}), inWater: () => false };
  // steps the crowd and the ragdolls as the game does, until n is up again or `s` seconds have gone
  const untilUp = (n: Npc, s = 15) => {
    const dt = 1 / 60;
    for (let t = 0; t < s && n.down; t += dt) {
      ragdolls.update(dt);
      crowd.update(player, dt);
    }
  };
  return { crowd, ragdolls, deps, player, drive, untilUp, rolls: () => rolls, stars: () => stars };
}
