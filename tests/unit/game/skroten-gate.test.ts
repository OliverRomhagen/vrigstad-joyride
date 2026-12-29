import { describe, expect, it } from 'vitest';
import { CarMode } from '#game/cars';
import { VEHICLE_SPECS } from '#game/sim/vehicle-spec';
import { SkrotenGate } from '#game/skroten-gate';
import { inYard, LEAF_V_M, worldToYard, YARD, YARD_GATE, yardLayout, yardToWorld } from '#game/skroten-yard';
import { BuildingIndex } from '#world/buildings';
import type { WorldData } from '#world/data';

const DT = 0.05,
  CAR_R = 0.85,
  PERSON_R = 0.5;
const layout = yardLayout([]);

// you stand at (u, v) of the yard's frame, the cars where they are said to
function gate(
  o: { isOpen?: boolean; u?: number; v?: number; cars?: { u: number; v: number; h?: number; mode: CarMode }[] } = {},
) {
  const at = { isOpen: o.isOpen ?? false, you: yardToWorld(o.u ?? 0, o.v ?? -30) },
    cars = (o.cars ?? []).map(c => ({ ...yardToWorld(c.u, c.v), h: c.h ?? 0, T: VEHICLE_SPECS.volvo, mode: c.mode }));
  const g = new SkrotenGate({
    get isOpen() {
      return at.isOpen;
    },
    get you() {
      return at.you;
    },
    cars,
    inYard: (x, z) => inYard(layout, x, z),
  });
  const run = (secs: number) => {
    for (let t = 0; t < secs; t += DT) g.update(DT);
  };
  const push = (u: number, v: number, r: number) => {
    const p = yardToWorld(u, v),
      hit = g.collide(p, r);
    return { hit, ...worldToYard(p.x, p.z) };
  };
  return { g, at, cars, run, push };
}

describe("Skroten's gate", () => {
  it('is shut at once when the game starts outside the hours, and open inside them', () => {
    const night = gate();
    night.run(DT);
    expect(night.g.closedShare).toBe(1);
    const day = gate({ isOpen: true });
    day.run(10);
    expect(day.g.closedShare).toBe(0);
    expect(day.push(0, 0, CAR_R).hit).toBe(false);
  });

  it('slides shut at closing time, and open again when Skroten opens', () => {
    const t = gate({ isOpen: true });
    t.run(1);
    t.at.isOpen = false;
    t.run(1);
    expect(t.g.closedShare).toBeGreaterThan(0.2);
    expect(t.g.closedShare).toBeLessThan(0.8);
    t.run(3);
    expect(t.g.closedShare).toBe(1);
    t.at.isOpen = true;
    t.run(4);
    expect(t.g.closedShare).toBe(0);
  });

  it('stops cars and people from the road, all along the gateway', () => {
    const t = gate();
    t.run(DT);
    for (const u of [-5.5, 0, 5.5])
      for (const r of [CAR_R, PERSON_R]) {
        const p = t.push(u, 0, r);
        expect(p.hit).toBe(true);
        expect(p.u).toBeCloseTo(u);
        expect(p.v).toBeCloseTo(0.2 - r);
      }
    expect(t.push(0, -2, CAR_R).hit).toBe(false);
  });

  it('sends a car that came through it in one fast frame back out, but leaves a person just inside where they are', () => {
    const t = gate();
    t.run(DT);
    expect(t.push(0, 2.2, CAR_R).v).toBeLessThan(0);
    expect(t.push(0, 2.2, PERSON_R).hit).toBe(false);
    expect(t.push(0, 0.6, PERSON_R).v).toBeCloseTo(0.5 + PERSON_R);
  });

  it('stops only where the leaf has come to, and goes round its end', () => {
    const t = gate({ isOpen: true });
    t.run(1);
    t.at.isOpen = false;
    t.run(1.25); // half way
    expect(t.push(-5, 0, PERSON_R).hit).toBe(true);
    expect(t.push(5, 0, PERSON_R).hit).toBe(false);
    const edge = YARD.gateHalf * (2 * t.g.closedShare - 1),
      p = t.push(edge + 0.2, 0.3, PERSON_R);
    expect(p.u).toBeCloseTo(edge + PERSON_R); // off its corner, away from it
    expect(p.v).toBeCloseTo(0.3);
  });

  it('leaves a car behind it inside while it slides, and stops one on the road', () => {
    const t = gate({ isOpen: true });
    t.run(1);
    t.at.isOpen = false;
    t.run(1.25);
    expect(t.push(-4, 2.2, CAR_R).hit).toBe(false);
    expect(t.push(-4, 1, CAR_R).v).toBeCloseTo(0.5 + CAR_R);
    expect(t.push(-4, 0, CAR_R).v).toBeCloseTo(0.2 - CAR_R);
  });

  it('opens again for someone who steps into the gateway while it slides shut', () => {
    const t = gate({ isOpen: true });
    t.run(1);
    t.at.isOpen = false;
    t.run(1.25);
    const was = t.g.closedShare;
    t.at.you = yardToWorld(4, -1);
    t.run(0.5);
    expect(t.g.closedShare).toBeLessThan(was);
  });

  it('waits while you are in the yard, opens for you if you get in anyway, and shuts behind you', () => {
    const t = gate({ v: 20 });
    t.run(10);
    expect(t.g.closedShare).toBe(0);
    t.at.you = yardToWorld(0, -10);
    t.run(5);
    expect(t.g.closedShare).toBe(1);
    t.at.you = yardToWorld(0, 20);
    t.run(5);
    expect(t.g.closedShare).toBe(0);
  });

  it('does not open for you when you come up to it shut', () => {
    const t = gate();
    t.run(DT);
    t.at.you = yardToWorld(0, -0.4);
    t.run(5);
    expect(t.g.closedShare).toBe(1);
  });

  it('waits until the gateway is clear', () => {
    const car = (u: number, v: number) => ({ cars: [{ u, v, mode: CarMode.PARKED }] }),
      shutWith = (o: Parameters<typeof gate>[0]) => {
        const t = gate(o);
        t.run(10);
        return t.g.closedShare;
      };
    for (const o of [{ v: -1.9 }, car(0, -4.4), car(0, 4.4), car(7.9, -3), car(-7.9, 3)]) expect(shutWith(o)).toBe(0);
    for (const o of [{ v: -2.1 }, car(0, -4.6), car(0, 5.2), car(8.1, -3), car(-8.7, 3)]) expect(shutWith(o)).toBe(1);
  });

  it('waits for a car parked in the yard whose body the shut leaf would reach, not only its middle', () => {
    // the Volvo's middle 4.6 m in, past CAR_CLEAR_M, and its tail inside the box the shut leaf reaches into the yard (leafBox)
    const t = gate({ cars: [{ u: 0, v: 4.6, mode: CarMode.PARKED }] });
    t.run(10);
    expect(t.g.closedShare).toBe(0);
    const clear = gate({
      cars: [
        {
          u: 0,
          v: 2.5 + Math.hypot(VEHICLE_SPECS.volvo.lengthM / 2, VEHICLE_SPECS.volvo.widthM / 2) + 0.1,
          mode: CarMode.PARKED,
        },
      ],
    });
    clear.run(10);
    expect(clear.g.closedShare).toBe(1);
  });

  it('waits for a car parked along the fence inside whose nose reaches into the shut leaf from the side', () => {
    // pointing along the fence, the Volvo's nose reaches half its length: 2.2 m past the gateway's end, it is in the
    // leaf's box. Clear only past the corner of its body's box, which reaches furthest when the car stands at a slant
    const { lengthM, widthM } = VEHICLE_SPECS.volvo,
      a = yardToWorld(0, 0),
      b = yardToWorld(1, 0),
      alongFence = Math.atan2(b.x - a.x, -(b.z - a.z)), // a car's heading: forward is (sin h, -cos h)
      shutWith = (u: number) => {
        const t = gate({ cars: [{ u, v: 1.5, h: alongFence, mode: CarMode.PARKED }] });
        t.run(10);
        return t.g.closedShare;
      };
    expect(shutWith(YARD.gateHalf + lengthM / 2 - 0.2)).toBe(0);
    expect(shutWith(-(YARD.gateHalf + lengthM / 2 - 0.2))).toBe(0);
    expect(shutWith(YARD.gateHalf + Math.hypot(lengthM / 2, widthM / 2) + 0.1)).toBe(1);
  });

  it('waits for a car someone drives in the yard, not for the parked ones', () => {
    const police = gate({ cars: [{ u: 0, v: 20, mode: CarMode.POLICE }] });
    police.run(10);
    expect(police.g.closedShare).toBe(0);
    const parked = gate({ cars: [{ u: 0, v: 20, mode: CarMode.PARKED }] });
    parked.run(10);
    expect(parked.g.closedShare).toBe(1);
  });

  it('leaves no gap at its ends for a person to slip through', () => {
    const t = gate(),
      buildings = new BuildingIndex({ b: [] } as unknown as WorldData);
    for (const p of layout.outlines) buildings.addSolid(p);
    buildings.addBarrier(t.g);
    t.run(DT);
    // walking straight in from the road, all the way along the joints
    for (const end of [-1, 1])
      for (let u = YARD.gateHalf - 1; u <= YARD.gateHalf + 1; u += 0.05) {
        const p = yardToWorld(end * u, -2);
        for (let i = 0; i < 40; i++) {
          const into = yardToWorld(0, 0.1);
          p.x += into.x - YARD_GATE.x;
          p.z += into.z - YARD_GATE.z;
          buildings.collide(p, PERSON_R);
        }
        expect(worldToYard(p.x, p.z).v).toBeLessThan(0.3);
      }
  });
  it('gives the physics world its leaf as a box where collide has it, covering only what has slid across', () => {
    const box = { x: 0, z: 0, hx: 0, hz: 0, rotationY: 0 },
      // (u, v) in the box's own frame: x along it, z across, as Rapier turns a box by rotationY about y
      inBox = (u: number, v: number) => {
        const p = yardToWorld(u, v),
          dx = p.x - box.x,
          dz = p.z - box.z,
          c = Math.cos(box.rotationY),
          s = Math.sin(box.rotationY),
          lx = dx * c - dz * s,
          lz = dx * s + dz * c;
        return Math.abs(lx) <= box.hx && Math.abs(lz) <= box.hz;
      };
    const day = gate({ isOpen: true });
    day.run(10);
    expect(day.g.leafBox(box)).toBe(false);
    const night = gate();
    night.run(DT);
    expect(night.g.leafBox(box)).toBe(true);
    for (const u of [-5.5, 0, 5.5]) {
      expect(inBox(u, LEAF_V_M), `on the leaf at u = ${u}`).toBe(true);
      expect(inBox(u, 2), `inside it, shut, where collide sends a car back out at u = ${u}`).toBe(true);
      expect(inBox(u, -0.5), `on the road at u = ${u}`).toBe(false);
    }
    // half across: only the part from its post's end
    const closing = gate({ isOpen: true });
    closing.run(1);
    closing.at.isOpen = false;
    for (let i = 0; i < 100 && closing.g.closedShare < 0.5; i++) closing.run(DT);
    expect(closing.g.leafBox(box)).toBe(true);
    const edge = -YARD.gateHalf + 2 * YARD.gateHalf * closing.g.closedShare;
    expect(inBox(edge - 0.5, LEAF_V_M)).toBe(true);
    expect(inBox(edge + 0.5, LEAF_V_M)).toBe(false);
    expect(inBox(edge - 0.5, 2)).toBe(false); // still sliding: no deeper than the leaf
  });
});
