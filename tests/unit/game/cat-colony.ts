// A colony of cats for the tests: no houses (so nothing spawns), flat dry ground (unless `water` says where it is wet),
// nothing to bump into (unless `collide` says what) and the player at the origin, walking, with one sitting stray 1 m
// east of them.
import { CAT_COATS } from '#game/cat-coats';
import { type Cat, type CatCar, CatColony, type CatDeps, CatFright, CatState } from '#game/cats';
import type { BuildingIndex } from '#world/buildings';

/** What a building index's `collide` does: pushes `o` out of what it overlaps, and says whether it did. */
export type CollideStub = (o: { x: number; z: number }, r: number) => boolean;

export function colony(water: (x: number, z: number) => boolean = () => false, collide: CollideStub = () => false) {
  const toasts: string[] = [];
  const player = { x: 0, z: 0, speed: 0, h: 0 };
  const drive = { riding: false, pcar: null as CatCar | null, cars: [] as CatCar[] };
  const bulten = { at: null as { x: number; z: number } | null };
  const pockets = { treats: 0 };
  const keys: { run?: boolean } = {};
  const sky = { dark: 0 };
  const view = { camYaw: 0, camPitch: 0.5 }; // looking north, a little down
  const hearts: Cat[] = [];
  const hands = { free: true, armed: false }; // what you hold, when they aren't free, is a weapon or a tool
  const ground = { at: (_x: number, _z: number) => 0, deck: (_x: number, _z: number): number | null => null }; // flat, unless a test lays a bridge
  const deps: CatDeps = {
    // only what the cats touch; a real index needs the map data
    buildings: { collide, footprintsAt: () => undefined, footprints: [] } as unknown as BuildingIndex,
    inWater: water,
    groundAt: (x, z) => ground.deck(x, z) ?? ground.at(x, z),
    deckAt: (x, z) => ground.deck(x, z),
    bounds: [-1100, -1100, 1100, 1100],
    coarse: false,
    cars: drive.cars,
    toast: msg => {
      toasts.push(msg);
    },
    player,
    keys,
    joy: { on: false },
    plateOpen: false,
    get riding() {
      return drive.riding;
    },
    get pcar() {
      return drive.pcar;
    },
    inside: null,
    useTreat: () => {
      if (pockets.treats <= 0) return false;
      pockets.treats--;
      return true;
    },
    scratched: () => {},
    get dog() {
      return bulten.at;
    },
    get dark() {
      return sky.dark;
    },
    view,
    heart: k => {
      hearts.push(k);
    },
    get handsFree() {
      return hands.free;
    },
    freeHands() {
      hands.free ||= !hands.armed;
      return hands.free;
    },
  };
  const c = new CatColony(deps);
  const cat = stray({ x: 1, z: 0 });
  c.cats.push(cat);
  return { c, cat, player, toasts, drive, pockets, bulten, keys, sky, view, hearts, hands, ground };
}

/** A sitting stray, with `over` changed. */
function stray(over: Partial<Cat> = {}): Cat {
  return {
    x: 0,
    z: 0,
    h: 0,
    want: 0,
    state: CatState.SIT,
    t: 5,
    nope: 0,
    speed: 0,
    coat: CAT_COATS[0],
    size: 1.2,
    epa: null,
    hop: null,
    ride: null,
    seat: null,
    pets: 0,
    owned: false,
    name: 'Kisse',
    dogPals: 0,
    dog: { x: 0, z: 0, s: 0, fright: CatFright.BOLT, car: null, chasing: false, pounceS: 0 },
    pounce: null,
    ...over,
  };
}

/** Steps the colony for `s` seconds at 30 steps a second. */
export function run(c: CatColony, p: { x: number; z: number }, s: number) {
  for (let i = 0; i < s * 30; i++) c.update(p, 1 / 30);
}
