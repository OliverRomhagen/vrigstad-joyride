import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Mark, MarkPurpose, type Offer } from '#game/interactions';
import { INK_EDGE_ATTRIBUTE } from '#game/render/ink-flag';
import { MarkMeshes } from '#game/render/mark-meshes';
import { mergeGeo } from '#game/render/models';
import { legendArcs, tiokronaGeometry } from '#game/render/tiokrona';
import { col } from '#world/three-legacy';

const KIOSK: Mark = { id: 'place:Kiosken', purpose: MarkPurpose.SHOP, x: 0, z: 0, radiusM: 1.25 },
  GATE: Mark = { id: 'gateway:rc-stand', purpose: MarkPurpose.GATEWAY, x: 6, z: 0, radiusM: 1.6 };

function setUp() {
  const scene = new THREE.Scene(),
    state = { lit: null as Pick<Offer, 'mark' | 'noKey'> | null, you: { x: 0, z: 0 }, calm: false, iconOff: '' },
    marks = new MarkMeshes({
      scene,
      marks: [KIOSK, GATE],
      groundAt: () => 0,
      paintMat: new THREE.MeshLambertMaterial({ vertexColors: true }),
      mergeGeo: parts => parts[0][0], // the first part stands for the icon
      lit: () => state.lit,
      viewer: () => state.you,
      calm: () => state.calm,
      iconShown: id => id !== state.iconOff,
    });
  // in the order they're added: the kiosk's ring, fill and icon, then the gateway's ring and fill (no icon)
  const [ring, fill, icon, gateRing] = scene.children as THREE.Mesh[];
  const opacity = (m: THREE.Mesh) => (m.material as THREE.MeshBasicMaterial).opacity;
  return { scene, state, marks, ring, fill, icon, gateRing, opacity };
}

describe('marks: the ring E would act on lights up', () => {
  it('draws a ring and a hidden fill for each mark, and an icon for each but a gateway', () => {
    const t = setUp();
    expect(t.scene.children).toHaveLength(5);
    expect(t.fill.visible).toBe(false);
    expect(t.icon.userData.toonInk).toBe(true);
  });

  it('lights the lit mark brighter with a fill, and puts it out again', () => {
    const t = setUp();
    t.marks.update(0.016);
    const rest = t.opacity(t.ring);
    t.state.lit = { mark: KIOSK.id };
    for (let i = 0; i < 20; i++) t.marks.update(0.016);
    expect(t.opacity(t.ring)).toBeGreaterThan(rest);
    expect(t.fill.visible).toBe(true);
    expect(t.opacity(t.gateRing)).toBeLessThan(t.opacity(t.ring)); // the other stays at rest
    t.state.lit = null;
    for (let i = 0; i < 20; i++) t.marks.update(0.016);
    expect(t.opacity(t.ring)).toBeCloseTo(rest);
    expect(t.fill.visible).toBe(false);
  });

  it('lights a mark that would not answer only a little, with no fill', () => {
    const t = setUp();
    t.state.lit = { mark: KIOSK.id, noKey: true };
    for (let i = 0; i < 20; i++) t.marks.update(0.016);
    expect(t.fill.visible).toBe(false);
    expect(t.opacity(t.ring)).toBeLessThan(0.6);
  });

  it('hides a ring far off, and keeps its icon', () => {
    const t = setUp();
    t.state.you = { x: 0, z: 40 };
    t.marks.update(0.016);
    expect(t.ring.visible).toBe(false);
    expect(t.icon.visible).toBe(true);
  });

  it("hides an icon that is not shown now, such as the shut kiosk's coin, and keeps its ring", () => {
    const t = setUp();
    t.state.iconOff = KIOSK.id;
    t.marks.update(0.016);
    expect(t.icon.visible).toBe(false);
    expect(t.ring.visible).toBe(true); // the ring stays, for the word that it's closed
    t.state.iconOff = '';
    t.marks.update(0.016);
    expect(t.icon.visible).toBe(true);
  });

  it('turns a lit icon to face you, so its shape reads and not only its colour', () => {
    const t = setUp();
    t.state.you = { x: 1, z: 0 }; // east of the kiosk
    t.state.lit = { mark: KIOSK.id };
    for (let i = 0; i < 60; i++) t.marks.update(0.016);
    expect(Math.cos(t.icon.rotation.y - Math.PI / 2)).toBeCloseTo(1, 2);
  });

  it('moves nothing by itself for someone who asked for less motion, and faces them', () => {
    const t = setUp();
    t.state.calm = true;
    t.state.you = { x: 0, z: 1 }; // south: the icon's front already looks there
    const y = t.icon.position.y;
    t.state.lit = { mark: KIOSK.id };
    for (let i = 0; i < 30; i++) t.marks.update(0.05);
    expect(t.icon.rotation.y).toBeCloseTo(0);
    expect(t.icon.position.y).toBe(y);
    expect(t.ring.scale.x).toBe(1);
  });
});

describe('marks: an objective comes and goes while the game runs', () => {
  const EXIT: Mark = { id: 'objective:heist-exit', purpose: MarkPurpose.OBJECTIVE, x: 3, z: 0, radiusM: 3 };

  it('adds a ring in the objective colour with an icon, which lights and moves as the others do', () => {
    const t = setUp();
    t.marks.add(EXIT);
    expect(t.scene.children).toHaveLength(8);
    const [ring, , icon] = t.scene.children.slice(5) as THREE.Mesh[];
    expect((ring.material as THREE.MeshBasicMaterial).color.getHexString()).toBe(col('#5ad1ff').getHexString());
    const turned = icon.rotation.y;
    t.marks.update(0.1);
    expect(icon.rotation.y).not.toBe(turned);
  });

  it('takes a removed mark out of the scene and frees what was its own, not the shared icon', () => {
    const t = setUp();
    t.marks.add(EXIT);
    const [ring, fill, icon] = t.scene.children.slice(5) as THREE.Mesh[];
    const freed: string[] = [];
    for (const [name, part] of Object.entries({
      ring: ring.geometry,
      ringMat: ring.material as THREE.Material,
      fill: fill.geometry,
      fillMat: fill.material as THREE.Material,
      icon: icon.geometry,
    }))
      part.addEventListener('dispose', () => freed.push(name));
    t.marks.remove(EXIT.id);
    expect(t.scene.children).toHaveLength(5);
    expect(freed.sort()).toEqual(['fill', 'fillMat', 'ring', 'ringMat']);
    t.marks.remove(EXIT.id); // gone already: nothing to do
    expect(t.scene.children).toHaveLength(5);
  });

  it('adds a mark back under its id once, not twice', () => {
    const t = setUp();
    t.marks.add(EXIT);
    t.marks.add(EXIT);
    expect(t.scene.children).toHaveLength(8);
  });
});

describe('the kiosk coin, a tiokrona', () => {
  it('is inked round its shapes but not its letters', () => {
    // the letters are the second part it paints; they come last in the coin
    const painted: THREE.BufferGeometry[] = [],
      coin = tiokronaGeometry(parts => {
        const geo = mergeGeo(parts);
        painted.push(geo);
        return geo;
      }),
      ink = coin.getAttribute(INK_EDGE_ATTRIBUTE),
      corners = coin.getAttribute('position').count,
      letterCorners = painted[1].getAttribute('position').count;
    expect(coin.index).toBeNull();
    expect(ink.count).toBe(corners);
    expect(letterCorners).toBeGreaterThan(0);
    const noInk = (i: number) => ink.getX(i) === 1 && ink.getY(i) === 1 && ink.getZ(i) === 1 && ink.getW(i) === 0;
    let inkedCorners = 0;
    for (let i = 0; i < corners - letterCorners; i++) if (!noInk(i)) inkedCorners++;
    expect(inkedCorners).toBeGreaterThan(0);
    for (let i = corners - letterCorners; i < corners; i++) expect(noInk(i)).toBe(true);
  });

  it('runs its two legends round the rim without overlapping, a blank between them at each end', () => {
    const { stepDeg, top, foot } = legendArcs();
    // the top runs clockwise (down in angle) over 90°, the foot counterclockwise under 270°
    expect(top.fromDeg).toBeGreaterThan(top.toDeg);
    expect(foot.toDeg).toBeGreaterThan(foot.fromDeg);
    expect((top.fromDeg + top.toDeg) / 2).toBeCloseTo(90);
    expect((foot.fromDeg + foot.toDeg) / 2).toBeCloseTo(270);
    // on the left, from the top's first letter on to the foot's first; on the right, from the foot's last round to the top's last
    const leftGapDeg = foot.fromDeg - top.fromDeg,
      rightGapDeg = top.toDeg + 360 - foot.toDeg;
    expect(leftGapDeg).toBeGreaterThanOrEqual(2 * stepDeg - 1e-9);
    expect(rightGapDeg).toBeGreaterThanOrEqual(2 * stepDeg - 1e-9);
    expect(top.fromDeg - top.toDeg + leftGapDeg + (foot.toDeg - foot.fromDeg) + rightGapDeg).toBeCloseTo(360);
  });
});
