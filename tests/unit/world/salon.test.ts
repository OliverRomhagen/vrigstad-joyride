import { describe, expect, it } from 'vitest';
import { BUILT_IN_MACROS } from '#game/built-in-macros';
import { type Poi, PoiKind, type WorldData } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { landmarksByBuilding, TORGET_9 } from '#world/landmarks';
import { inFrame, pointInPolygon } from '#world/polygon';
import { RoadNetwork } from '#world/roads';
import { inRoom, ROOM_WALL_M, roomWalls } from '#world/rooms';
import {
  BARBER_CHAIR,
  CHAIR_BEHIND,
  CHAIR_SIDE,
  CLOSET_FRONT,
  SALON_DOOR,
  SALON_SIZE,
  SALON_WINDOW,
  SEAT_FLOOR_M,
  salonPoint,
  salonRoom,
  salonSolids,
  seatFloorAt,
  withSalonSign,
} from '#world/salon';
import { planSigns, type Sign } from '#world/signage';
import raw from '../../../data/vrigstad.json';

// a slope rising 1 m in 100 m to the east: the floor stands over the room's highest corner
const SLOPE = { heightAt: (x: number) => 10 + x / 100 };
const room = salonRoom(SLOPE);
const { beige } = TORGET_9.masses;

describe('the salon', () => {
  it('is in the beige house of Torget 9, its front wall on the house front', () => {
    for (const wall of roomWalls(room))
      for (let i = 0; i < wall.length; i += 2) {
        const { u, v } = inFrame(TORGET_9, wall[i]!, wall[i + 1]!, { u: 0, v: 0 });
        expect(u).toBeGreaterThanOrEqual(beige.u0);
        expect(u).toBeLessThanOrEqual(beige.u1);
        expect(v).toBeGreaterThanOrEqual(beige.v0 - ROOM_WALL_M - 1e-9);
        expect(v).toBeLessThanOrEqual(beige.v1);
      }
    const front = inFrame(TORGET_9, room.x, room.z, { u: 0, v: 0 });
    expect(front.v).toBeCloseTo(beige.v0, 6); // the inner face where the house's own wall is
  });

  it('has its window and door in the front wall, the door past the window', () => {
    expect(SALON_WINDOW.toM).toBeLessThan(SALON_DOOR.fromM);
    expect(SALON_DOOR.toM).toBeLessThan(SALON_SIZE.widthM);
    expect(room.doors).toEqual([{ wall: 'front', fromM: SALON_DOOR.fromM, toM: SALON_DOOR.toM }]);
  });

  it('stands its floor over the highest ground under it', () => {
    const east = salonPoint(SALON_SIZE.widthM, SALON_SIZE.depthM);
    expect(room.floorY).toBeGreaterThan(SLOPE.heightAt(east.x));
    expect(room.floorY - SLOPE.heightAt(east.x)).toBeLessThan(0.1);
  });

  it('keeps its furniture and the spots you stand at inside the room', () => {
    for (const { p } of salonSolids())
      for (let i = 0; i < p.length; i += 2) expect(inRoom(room, p[i]!, p[i + 1]!, undefined, 1e-6)).toBe(true); // against the walls, at most
    for (const { u, v } of [BARBER_CHAIR, CHAIR_SIDE, CHAIR_BEHIND, CLOSET_FRONT]) {
      const p = salonPoint(u, v);
      expect(inRoom(room, p.x, p.z)).toBe(true);
      // and clear of the furniture you walk round
      for (const s of salonSolids()) expect(pointInPolygon(s.p, p.x, p.z)).toBe(false);
    }
  });

  it('stands you on the barber chair seat only on it', () => {
    const chair = salonPoint(BARBER_CHAIR.u, BARBER_CHAIR.v),
      side = salonPoint(CHAIR_SIDE.u, CHAIR_SIDE.v);
    expect(seatFloorAt(room, chair.x, chair.z)).toBe(room.floorY + SEAT_FLOOR_M);
    expect(seatFloorAt(room, side.x, side.z)).toBeNull();
  });

  it("hangs its own sign in place of the one planned for the real salon, so its house has one hairdresser's", () => {
    const data = raw as unknown as WorldData,
      heightfield = new Heightfield(data),
      house = [...landmarksByBuilding(data.b)].find(([, l]) => l === TORGET_9)![0],
      hairdressers = (signs: readonly Sign[]) =>
        signs.filter(s => s.building === house && data.poi?.[s.poi]?.s === 'hairdresser'),
      planned = planSigns(data, heightfield, new RoadNetwork(data, heightfield)),
      signs = withSalonSign(planned, data.poi, room);
    expect(hairdressers(planned)).toHaveLength(1); // the map data puts the real salon in this house
    expect(hairdressers(signs)).toEqual([]);
    expect(signs.length).toBe(planned.length);
    expect(signs.at(-1)).toMatchObject({ text: 'Permanenten', small: 'Damfrisering' }); // the name its house was given
    expect(BUILT_IN_MACROS.find(m => m.name === 'frisor')!.title).toBe(signs.at(-1)!.text); // its mode's plate says it too
  });

  it("says the trade's word when no sign was planned for the real salon", () => {
    expect(withSalonSign([], [], room)[0]).toMatchObject({ text: 'Frisör', small: null });
  });

  it("drops only the real salon's node's sign, not a way's with the same OSM id", () => {
    const own = withSalonSign([], [], room)[0]!,
      // nodes and ways number separately: the real salon is node 619250561
      pois: Poi[] = [
        { i: 619250561, k: PoiKind.SHOP, s: 'hairdresser', x: 0, z: 0 },
        { i: 619250561, e: 'w', k: PoiKind.SHOP, s: 'hairdresser', x: 0, z: 0 },
      ],
      planned = [0, 1].map(poi => ({ ...own, poi, text: `poi ${poi}` })),
      signs = withSalonSign(planned, pois, room);
    expect(signs.map(s => s.text)).toEqual(['poi 1', 'poi 0']); // the real salon's planned name, on the salon's own sign
  });
});
