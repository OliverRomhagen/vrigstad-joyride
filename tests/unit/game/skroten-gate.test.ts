import { describe, expect, it } from 'vitest';
import { CarMode } from '#game/cars';
import { SkrotenGate } from '#game/skroten-gate';
import { inYard, worldToYard, YARD, YARD_GATE, yardLayout, yardToWorld } from '#game/skroten-yard';
import { BuildingIndex } from '#world/buildings';
import type { WorldData } from '#world/data';

const DT = 0.05,
  CAR_R = 0.85,
  PERSON_R = 0.5;
const layout = yardLayout([]);

// you stand at (u, v) of the yard's frame, the cars where they are said to
function gate(o: { isOpen?: boolean; u?: number; v?: number; cars?: { u: number; v: number; mode: CarMode }[] } = {}) {
  const at = { isOpen: o.isOpen ?? false, you: yardToWorld(o.u ?? 0, o.v ?? -30) },
    cars = (o.cars ?? []).map(c => ({ ...yardToWorld(c.u, c.v), mode: c.mode }));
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
    for (const o of [{ v: -2.1 }, car(0, -4.6), car(0, 4.6), car(8.1, -3), car(-8.1, 3)]) expect(shutWith(o)).toBe(1);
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
});
