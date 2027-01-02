import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type CrowdPose, InstancedCrowd } from '#game/render/instanced-crowd';
import { BOX_PERSON, BodyPartName } from '#game/render/person-body';
import { col } from '#world/three-legacy';

function setUp(max = 4) {
  const scene = new THREE.Scene(),
    material = new THREE.MeshLambertMaterial({ vertexColors: true }),
    crowd = new InstancedCrowd({
      scene,
      plan: BOX_PERSON,
      max,
      material,
      // one box is enough here: these check where the instances go, not the boxes' shape
      boxGeo: ([[sx, sy, sz, x, y, z]]) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z),
      blob: {
        geometry: new THREE.PlaneGeometry(),
        material: new THREE.MeshBasicMaterial(),
        y: 0.06,
        renderOrder: 3,
        personBlobM: 0.9,
      },
    });
  const meshes = () => scene.getObjectsByProperty('isInstancedMesh', true) as THREE.InstancedMesh[];
  const named = (name: string) => meshes().find(m => m.name === name) as THREE.InstancedMesh;
  return { scene, crowd, material, meshes, named };
}
const pose = (x: number, swing = 0): CrowdPose => ({
  x,
  y: 2,
  z: 0,
  h: 0,
  scale: 1,
  look: { shirt: '#b5463a', pants: '#3a3a3a', hair: '#5a4632' },
  turn: part => (part === BodyPartName.LEFT_LEG ? swing : 0),
});

describe('the instanced crowd', () => {
  it('draws the box person in 8 calls however many people there are: a mesh per part and colour, and the blobs', () => {
    const { crowd, meshes } = setUp();
    expect(crowd.draws).toBe(8); // body: shirt, skin, hair; two arms; two legs; blobs
    expect(meshes()).toHaveLength(8);
  });

  it("draws with a copy of the page's material of its own, and frees only that copy", () => {
    const { crowd, material, meshes } = setUp();
    const own = meshes()[0].material as THREE.Material;
    expect(own).not.toBe(material);
    let freed = 0,
      pageFreed = 0;
    own.addEventListener('dispose', () => freed++);
    material.addEventListener('dispose', () => pageFreed++);
    crowd.dispose();
    expect(freed).toBe(1);
    expect(pageFreed).toBe(0);
  });

  it('draws only the people added this frame, each part at its pivot from where they stand', () => {
    const { crowd, named } = setUp();
    crowd.begin();
    crowd.add(pose(0));
    crowd.add(pose(10));
    crowd.end();
    const leg = named('crowd left-leg pants');
    expect(leg.count).toBe(2);
    const m = new THREE.Matrix4();
    leg.getMatrixAt(1, m);
    const hip = new THREE.Vector3().setFromMatrixPosition(m); // the hip, 0.8 m up; matrices are stored as 32-bit floats
    expect(hip.x).toBeCloseTo(10 - 0.13, 5);
    expect(hip.y).toBeCloseTo(2.8, 5);
    expect(hip.z).toBeCloseTo(0, 5);
    crowd.begin();
    crowd.add(pose(0));
    crowd.end();
    expect(leg.count).toBe(1);
  });

  it("turns a part about its pivot and paints each piece in that slot of the person's look", () => {
    const { crowd, named } = setUp();
    crowd.begin();
    crowd.add(pose(0, 0.6));
    crowd.end();
    const m = new THREE.Matrix4(),
      leg = named('crowd left-leg pants');
    leg.getMatrixAt(0, m);
    // the leg's foot, 0.8 m below the hip, swings forward with the turn
    const foot = new THREE.Vector3(0, -0.8, 0).applyMatrix4(m);
    expect(foot.y).toBeCloseTo(2 + 0.8 - 0.8 * Math.cos(0.6), 6);
    expect(foot.z).toBeCloseTo(-0.8 * Math.sin(0.6), 6);
    const c = new THREE.Color();
    leg.getColorAt(0, c);
    expect(c.getHex()).toBe(col('#3a3a3a').getHex());
    named('crowd body hair').getColorAt(0, c);
    expect(c.getHex()).toBe(col('#5a4632').getHex());
  });

  it('takes someone out of the frame they were drawn in, so a model of their own draws them alone', () => {
    const { crowd, named } = setUp();
    crowd.begin();
    crowd.add(pose(0));
    const i = crowd.add(pose(10));
    crowd.end();
    crowd.hide(i);
    const m = new THREE.Matrix4();
    named('crowd left-leg pants').getMatrixAt(i, m);
    // scaled to nothing (three's decompose reports such a matrix as scale 1, so its diagonal is read instead)
    expect([m.elements[0], m.elements[5], m.elements[10]]).toEqual([0, 0, 0]);
    named('crowd blobs').getMatrixAt(0, m);
    expect(new THREE.Vector3().setFromMatrixPosition(m).x).toBe(0); // the others stay
  });

  it('lays a blob under each person, as wide as it was given and just above the ground, drawn in its order', () => {
    const { crowd, named } = setUp();
    crowd.begin();
    crowd.add(pose(10));
    crowd.end();
    const blobs = named('crowd blobs'),
      m = new THREE.Matrix4();
    blobs.getMatrixAt(0, m);
    const at = new THREE.Vector3(),
      size = new THREE.Vector3();
    m.decompose(at, new THREE.Quaternion(), size);
    expect(at.toArray().map(v => +v.toFixed(5))).toEqual([10, 2.06, 0]);
    expect(size.x).toBeCloseTo(0.9, 5);
    expect(size.z).toBeCloseTo(0.9, 5);
    expect(blobs.renderOrder).toBe(3);
  });

  it('draws no more people than it was made for, and says so for anyone past that', () => {
    const { crowd, named } = setUp(2);
    crowd.begin();
    const places = [0, 1, 2].map(x => crowd.add(pose(x)));
    crowd.end();
    expect(places).toEqual([0, 1, -1]);
    expect(named('crowd blobs').count).toBe(2);
  });

  it('lays someone down about their feet by their tilt, turned across by their roll, with no blob under them', () => {
    const { crowd, named } = setUp();
    crowd.begin();
    crowd.add({ ...pose(0), tilt: Math.PI / 2 }); // on their back, facing the sky
    crowd.add({ ...pose(10), tilt: Math.PI / 2, roll: 0.1 });
    crowd.end();
    const m = new THREE.Matrix4(),
      head = new THREE.Vector3(),
      shoulder = new THREE.Vector3();
    named('crowd body skin').getMatrixAt(0, m);
    head.set(0, 1.62, 0).applyMatrix4(m); // the head's middle, from the body's pivot at the feet
    expect(head.toArray().map(v => +v.toFixed(5))).toEqual([0, 2, 1.62]); // behind them, level with their feet
    named('crowd left-arm shirt').getMatrixAt(1, m);
    shoulder.setFromMatrixPosition(m);
    expect(shoulder.y).toBeCloseTo(2 - 0.33 * Math.sin(0.1), 5); // the left side a little lower
    named('crowd blobs').getMatrixAt(0, m);
    expect(m.elements[0]).toBe(0);
  });

  it('draws nothing at all in a frame with nobody in it', () => {
    const { crowd, scene } = setUp();
    crowd.begin();
    crowd.end();
    expect(scene.children[0].visible).toBe(false);
    crowd.begin();
    crowd.add(pose(0));
    crowd.end();
    expect(scene.children[0].visible).toBe(true);
  });

  it('leaves the scene when freed', () => {
    const { crowd, scene } = setUp();
    crowd.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
