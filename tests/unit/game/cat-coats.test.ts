import { describe, expect, it } from 'vitest';
import { CAT_BONES, CAT_COATS, CatBone, CatCoatId, catParts, catRig, SPINE_Z } from '#game/cat-coats';

const BASE_BOXES = 25; // legs 4, body 3, head 8, ears 6, tail 4

describe('catParts', () => {
  it('builds every coat standing on the ground: no box reaches more than a centimetre below y = 0', () => {
    for (const coat of CAT_COATS)
      for (const [, h, , , y] of catParts(coat)) expect(y - h / 2).toBeGreaterThanOrEqual(-0.01);
  });

  it('builds the base cat, a bib for the coats that have one, and each coat’s marks, some cut in two at the back', () => {
    for (const coat of CAT_COATS) {
      const marks = Object.values(coat.marks).reduce((n, m) => n + m.length, 0),
        whole = BASE_BOXES + (coat.bib ? 1 : 0) + marks;
      expect(catParts(coat).length).toBeGreaterThanOrEqual(whole + 2); // the body's core and belly cross the middle
    }
  });

  it('paints the body, both eyes and both ears in the coat’s colours', () => {
    for (const coat of CAT_COATS) {
      const colours = catParts(coat).map(p => p[6]);
      for (const c of [coat.body, coat.legs, ...coat.eyes, ...coat.ears]) expect(colours).toContain(c);
    }
  });
});

describe('CAT_COATS', () => {
  it('has the patterned coats next to the solid ones, each under its own kebab-case id', () => {
    const ids = CAT_COATS.map(c => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(ids).toEqual(expect.arrayContaining(['tuxedo', 'tabby', 'calico', 'tortie', 'bicolour']));
  });
});

describe('catRig', () => {
  it('gives every box a bone, and lists each bone after the one it hangs from', () => {
    for (const coat of CAT_COATS) {
      const { parts, bones } = catRig(coat);
      expect(bones).toHaveLength(parts.length);
      for (const b of bones) expect(CAT_BONES[b]).toBeDefined();
    }
    CAT_BONES.forEach(({ parent }, i) => {
      expect(parent).toBeLessThan(i);
    });
  });

  it('cuts the body where its back bends: the chest’s boxes stop just past the cut, and the hips’ start just before it', () => {
    const OVERLAP_M = 0.035; // each half reaches this far past the cut, so no gap opens as it bends
    for (const coat of CAT_COATS) {
      const { parts, bones } = catRig(coat);
      parts.forEach(([, , d, , , z], i) => {
        if (bones[i] === CatBone.CHEST) expect(z + d / 2).toBeLessThanOrEqual(SPINE_Z + OVERLAP_M + 1e-9);
        if (bones[i] === CatBone.BODY) expect(z - d / 2).toBeGreaterThanOrEqual(SPINE_Z - OVERLAP_M - 1e-9);
      });
    }
  });

  it('moves a sock with its own leg and a tail ring with the stretch of tail it circles', () => {
    const rig = (id: CatCoatId) => catRig(CAT_COATS.find(c => c.id === id)!),
      boneAt = (r: ReturnType<typeof rig>, x: number, y: number, z: number) =>
        r.bones[
          r.parts.findIndex(p => Math.abs(p[3] - x) < 0.02 && Math.abs(p[4] - y) < 0.02 && Math.abs(p[5] - z) < 0.02)
        ];
    const bicolour = rig(CatCoatId.BICOLOUR);
    expect(boneAt(bicolour, 0.065, 0.02, -0.14)).toBe(CatBone.LEG_FRONT_RIGHT); // its sock, under the paw too
    const ginger = rig(CatCoatId.GINGER);
    expect(boneAt(ginger, 0, 0.29, 0.29)).toBe(CatBone.TAIL_LOW);
    expect(boneAt(ginger, 0, 0.36, 0.29)).toBe(CatBone.TAIL_HIGH);
  });
});
