import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import { inkEdges } from '#game/render/ink-edges';
import { drawOutbuildingDoor } from '#game/render/outbuilding-door-mesh';
import { INK_CREASE_DEG } from '#game/render/toon-style';
import { type OutbuildingDoor, OutbuildingDoorKind } from '#world/outbuilding-doors';

/** A door 2.4 m wide and 2.2 m tall on a wall along x at z = 0, facing south (+z), on flat ground at 0. */
const door = (kind: OutbuildingDoorKind): OutbuildingDoor => ({
  kind,
  widthM: 2.4,
  heightM: 2.2,
  x: 0,
  z: 0,
  ux: 1,
  uz: 0,
  nx: 0,
  nz: 1,
});

/** The ink lines of one door drawn as the house shells are (no floor), each as [x0, y0, z0, x1, y1, z1]. */
function inkOf(d: OutbuildingDoor, roll: number) {
  const pos: number[] = [];
  drawOutbuildingDoor(
    (x, y, z) => pos.push(x, y, z),
    d,
    new THREE.Color(0.8, 0.7, 0.5),
    roll,
    () => 0,
  );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const p = inkEdges(g, INK_CREASE_DEG, { noFeet: true }).getAttribute('position'),
    out: number[][] = [];
  for (let i = 0; i < p.count; i += 2)
    out.push([p.getX(i), p.getY(i), p.getZ(i), p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]);
  return out;
}

/** The slanted lines of the frontmost things on a door (a brace, a heart), at least `minRise` m from end to end up, whose ends both lie below `y`. */
function slantedInFront(lines: number[][], minRise: number, y = Infinity) {
  const front = Math.max(...lines.map(s => Math.min(s[2], s[5]))) - 1e-4;
  return lines.filter(
    s =>
      Math.abs(s[1] - s[4]) > minRise &&
      Math.abs(s[0] - s[3]) > 0.05 &&
      Math.min(s[2], s[5]) >= front &&
      Math.max(s[1], s[4]) < y,
  );
}

describe('drawOutbuildingDoor', () => {
  test("inks the lower edge of a barn door's brace, not only its upper edge", () => {
    // each leaf's brace runs low by the middle to high at the hinge: two slanted lines on it per leaf, at the brace's face
    const braces = slantedInFront(inkOf(door(OutbuildingDoorKind.BARN), 0.5), 1);
    expect(braces).toHaveLength(4);
  });

  test("inks the V at the foot of a shed door's heart", () => {
    // a roll of 0 gives the heart; the V is the two slanted lines whose ends lie no higher than its sides, 0.3 of its half-width over its middle
    const r = 0.25 / 2,
      y = 2.2 * 0.76 + r * 0.3 + 0.001;
    expect(slantedInFront(inkOf(door(OutbuildingDoorKind.SHED), 0), 0.05, y)).toHaveLength(2);
  });
});
