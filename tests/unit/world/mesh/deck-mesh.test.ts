import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DECK_RISE_M, type Deck, Decks } from '#world/decks';
import { landmarkPoint } from '#world/landmarks';
import { deckMeshes, deckPieces } from '#world/mesh/deck-mesh';
import { ROCK, rockTopAt } from '#world/slattsjon';

// a gangway, a stem, and an arm that overlaps the stem's far end, as Slättsjön's L does
const L: Deck = {
  x: 10,
  z: 20,
  angle: 0.4,
  planks: [
    { u0: -0.5, u1: 0.5, v0: 0, v1: 2 },
    { u0: -1, u1: 1, v0: 2, v1: 10 },
    { u0: -8, u1: 1, v0: 8, v1: 10 },
  ],
};
const LEVEL = 3;
const decks = new Decks([L], () => LEVEL);
const BED = LEVEL - 1.2;
const look = { deck: L, colour: 0xd8c29a, poles: [[-8, 10.3, 0, 10.3]] as const };

const area = (r: { u0: number; u1: number; v0: number; v1: number }) => (r.u1 - r.u0) * (r.v1 - r.v0);

describe('deckPieces', () => {
  it('leaves the stem out of the planks that cross it, so no two pieces overlap', () => {
    const pieces = deckPieces(L);
    expect(pieces.reduce((s, p) => s + area(p), 0)).toBeCloseTo(1 * 2 + 2 * 8 + 7 * 2, 9);
    for (let i = 0; i < pieces.length; i++)
      for (let j = i + 1; j < pieces.length; j++) {
        const a = pieces[i],
          b = pieces[j];
        const overlap =
          Math.max(0, Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0)) *
          Math.max(0, Math.min(a.v1, b.v1) - Math.max(a.v0, b.v0));
        expect(overlap).toBe(0);
      }
  });
});

describe('deckMeshes', () => {
  const meshes = deckMeshes([look], decks, () => BED);
  const named = (n: string) => meshes.find(m => m.name === n)!;

  it('draws a few merged meshes: the planks, the floats and the poles', () => {
    expect(meshes.map(m => m.name).sort()).toEqual(['deck floats', 'deck planks', 'deck poles']);
  });

  it("lays the planks' top where you stand, over the deck only", () => {
    const planks = named('deck planks');
    const box = new THREE.Box3().setFromObject(planks);
    expect(box.max.y).toBeCloseTo(decks.deckAt(L.x, L.z)!, 2);
    for (const [u, v] of [
      [-7.95, 8.05],
      [-7.95, 9.95],
      [0.95, 9.95],
      [-0.45, 0.05],
    ]) {
      // 5 cm in from each corner: the boards stop half a gap short of the edge
      const c = landmarkPoint(L, u, v);
      expect(box.containsPoint(new THREE.Vector3(c.x, box.max.y - 0.01, c.z))).toBe(true);
    }
  });

  it('floats the deck on floats that reach below the water, under the planks', () => {
    const box = new THREE.Box3().setFromObject(named('deck floats'));
    expect(box.max.y).toBeLessThan(LEVEL + DECK_RISE_M);
    expect(box.min.y).toBeLessThan(LEVEL);
  });

  it('stands the mooring poles on the bed along the outer side only, above the deck', () => {
    const box = new THREE.Box3().setFromObject(named('deck poles'));
    expect(box.min.y).toBeCloseTo(BED, 5);
    expect(box.max.y).toBeGreaterThan(LEVEL + DECK_RISE_M + 0.3);
    const ends = [landmarkPoint(L, -8, 10.3), landmarkPoint(L, 0, 10.3)];
    expect(box.min.x).toBeGreaterThan(Math.min(...ends.map(e => e.x)) - 0.2);
    expect(box.max.x).toBeLessThan(Math.max(...ends.map(e => e.x)) + 0.2);
  });

  it('hangs the ladders over the edge into the water, and stands the lifebuoy on the deck, in one mesh', () => {
    const fitted = deckMeshes(
      [{ ...look, ladders: [{ u: -8, v: 9, du: -1, dv: 0 }], lifebuoy: { u: 0.9, v: 5 } }],
      decks,
      () => BED,
    );
    const fittings = fitted.find(m => m.name === 'deck fittings')!;
    const box = new THREE.Box3().setFromObject(fittings);
    expect(box.min.y).toBeLessThan(LEVEL);
    expect(box.max.y).toBeGreaterThan(LEVEL + DECK_RISE_M + 1.2);
    const ladder = landmarkPoint(L, -8, 9),
      buoy = landmarkPoint(L, 0.9, 5);
    for (const p of [ladder, buoy])
      expect(box.containsPoint(new THREE.Vector3(p.x, LEVEL + DECK_RISE_M, p.z))).toBe(true);
    expect((fittings.material as THREE.MeshLambertMaterial).vertexColors).toBe(true);
    // its back feet stand on dark beams on the planks: the only dark wood among the fittings
    const colours = fittings.geometry.getAttribute('color'),
      dark = Array.from({ length: colours.count }, (_, i) => colours.getX(i)).some(r => r < 0.05);
    expect(dark).toBe(true);
  });

  it("paints a plank given a wood of its own in it, the rest in the jetty's, still in one mesh of planks", () => {
    const planks = deckMeshes([{ ...look, plankColours: { 2: 0xffffff } }], decks, () => BED).filter(
      m => m.name === 'deck planks',
    );
    expect(planks).toHaveLength(1);
    const c = planks[0].geometry.getAttribute('color'),
      reds = new Set(Array.from({ length: c.count }, (_, i) => c.getX(i).toFixed(3)));
    expect(reds.has('1.000')).toBe(true);
    expect(reds.size).toBe(2);
  });

  it("lays a low uneven rock on the ground at the jetty's foot, its top where rockTopAt stands you", () => {
    const ground = 2.5,
      rock = { ...ROCK, x: 30, z: 40 },
      // with a ladder and a lifebuoy, which it is merged with
      fitted = deckMeshes(
        [{ ...look, rock, ladders: [{ u: 0, v: 10, du: 0, dv: 1 }], lifebuoy: { u: 0.8, v: 5 } }],
        decks,
        () => ground,
      ),
      position = fitted.find(m => m.name === 'deck fittings')!.geometry.getAttribute('position');
    let top = 0,
      highest = -Infinity;
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      if (Math.hypot(x - 30, z - 40) > 2.5 || y <= ground + 1e-3) continue; // the rock's top, not the skirt or the fittings
      expect(y).toBeCloseTo(rockTopAt(x - 30 + ROCK.x, z - 40 + ROCK.z, () => ground)!, 3);
      highest = Math.max(highest, y);
      top++;
    }
    expect(top).toBeGreaterThan(20);
    expect(highest).toBeGreaterThan(ground + 0.25);
    expect(highest).toBeLessThan(ground + 0.45);
  });

  it('draws no poles for a jetty without them', () => {
    expect(deckMeshes([{ deck: L, colour: 0x999999 }], decks, () => BED).map(m => m.name)).not.toContain('deck poles');
  });
});
