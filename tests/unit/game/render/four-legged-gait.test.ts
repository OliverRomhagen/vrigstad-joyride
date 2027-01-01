import { describe, expect, it } from 'vitest';
import {
  type GaitMix,
  type Gaits,
  gaitAngle,
  gaitBob,
  gaitMix,
  legSwing,
  swingFourLegs,
  TAU,
} from '#game/render/four-legged-gait';

const SPEEDS = { trotFromMs: 1, gallopFromMs: 2.5, blendMs: 0.2 };

describe('a four-legged gait mix', () => {
  it('gives shares between 0 and 1 that add up to 1 at every speed', () => {
    const out: GaitMix = { walk: 0, trot: 0, gallop: 0 };
    for (let ms = 0; ms <= 6; ms += 0.05) {
      const { walk, trot, gallop } = gaitMix(SPEEDS, ms, out);
      for (const share of [walk, trot, gallop]) {
        expect(share).toBeGreaterThanOrEqual(0);
        expect(share).toBeLessThanOrEqual(1);
      }
      expect(walk + trot + gallop).toBeCloseTo(1, 10);
    }
  });

  it('walks, trots and gallops wholly away from the blends', () => {
    const out: GaitMix = { walk: 0, trot: 0, gallop: 0 };
    expect({ ...gaitMix(SPEEDS, 0.5, out) }).toEqual({ walk: 1, trot: 0, gallop: 0 });
    expect({ ...gaitMix(SPEEDS, 1.8, out) }).toEqual({ walk: 0, trot: 1, gallop: 0 });
    expect({ ...gaitMix(SPEEDS, 4, out) }).toEqual({ walk: 0, trot: 0, gallop: 1 });
  });

  it('fills the object it is given rather than making one', () => {
    const out: GaitMix = { walk: 0, trot: 0, gallop: 0 };
    expect(gaitMix(SPEEDS, 1, out)).toBe(out);
  });
});

// Bulten's gaits (render/yard-dog-mesh.ts), and his legs' swing as YardDogMesh.step drew it before it was shared: the
// shared swing must give him exactly the same pose
const DOG: Gaits = {
  walk: { strideM: 0.5, legs: [0.25, 0.75, 0, 0.5], swing: 0.35, bobM: 0.01, bobsPerStride: 2 },
  trot: { strideM: 0.75, legs: [0, 0.5, 0.5, 0], swing: 0.6, bobM: 0.03, bobsPerStride: 2 },
  gallop: { strideM: 1.6, legs: [0.5, 0.6, 0, 0.1], swing: 0.9, bobM: 0.06, bobsPerStride: 1 },
  speeds: { trotFromMs: 1.6, gallopFromMs: 4.5, blendMs: 0.3 },
};
const DOG_HIP_Y_M = 0.26; // DOG_HIP_Y in yard-dog.ts
function dogStepAsBefore(stride: number, sp: number, moving: number, dt: number) {
  const { walk: WALK, trot: TROT, gallop: GALLOP } = DOG,
    { walk, trot, gallop } = gaitMix(DOG.speeds, sp, { walk: 1, trot: 0, gallop: 0 }),
    strideM = WALK.strideM * walk + TROT.strideM * trot + GALLOP.strideM * gallop;
  stride = (stride + (dt * TAU * sp) / strideM) % TAU;
  let reach = 0;
  const angles: number[] = [];
  for (let i = 0; i < 4; i++) {
    const a =
      (gaitAngle(WALK, stride, i) * walk + gaitAngle(TROT, stride, i) * trot + gaitAngle(GALLOP, stride, i) * gallop) *
      moving;
    angles.push(a);
    reach = Math.max(reach, Math.cos(a));
  }
  const bob = (gaitBob(WALK, stride) * walk + gaitBob(TROT, stride) * trot + gaitBob(GALLOP, stride) * gallop) * moving;
  return { stride, angles, bob, drop: DOG_HIP_Y_M * (1 - reach) * walk };
}

describe('a four-legged leg swing', () => {
  const legs = () => [0, 1, 2, 3].map(() => ({ rotation: { x: 0 }, position: { y: DOG_HIP_Y_M } }));

  it('swings Bulten’s legs exactly as his own step did, walking, trotting, galloping and in the blends', () => {
    for (const sp of [0, 0.1, 0.8, 1.5, 1.7, 2.5, 4.4, 4.6, 7]) {
      const swung = legs(),
        s = legSwing();
      let before = 0;
      for (let frame = 0; frame < 90; frame++) {
        const dt = frame % 3 === 0 ? 1 / 30 : 1 / 60,
          moving = Math.min(1, sp / 0.3),
          want = dogStepAsBefore(before, sp, moving, dt);
        before = want.stride;
        swingFourLegs(DOG, swung, sp, moving, dt, s);
        expect(s.stride).toBe(want.stride);
        expect(swung.map(l => l.rotation.x)).toEqual(want.angles);
        expect(s.bob).toBe(want.bob);
        expect(s.drop).toBe(want.drop);
      }
    }
  });

  it('keeps a walking foot on the ground, lifted by no more than the walk’s bob', () => {
    const swung = legs(),
      s = legSwing();
    for (let frame = 0; frame < 120; frame++) {
      swingFourLegs(DOG, swung, 0.8, 1, 1 / 60, s);
      // the lowest foot's height above the ground, with the body lifted by the bob and lowered by the drop (m)
      const footY = s.bob - s.drop + Math.min(...swung.map(l => DOG_HIP_Y_M * (1 - Math.cos(l.rotation.x))));
      expect(footY).toBeGreaterThanOrEqual(-1e-12);
      expect(footY).toBeLessThanOrEqual(DOG.walk.bobM + 1e-12);
    }
  });
});
