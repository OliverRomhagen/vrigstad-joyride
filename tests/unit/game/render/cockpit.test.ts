import fs from 'node:fs';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ClippingGroup } from 'three/webgpu';
import { beforeAll, describe, expect, it } from 'vitest';
import { ZOOM_MAX, ZOOM_MIN } from '#game/render/camera-rig';
import type { RenderedCar } from '#game/render/car-meshes';
import { Cockpit, type CockpitDeps, needleAngle } from '#game/render/cockpit';
import { DECAL_NODE } from '#game/render/paint-decals';
import { BODY_NODE, STAND_IN_FLAG, UNPAINTED_NODE } from '#game/render/vehicle-registry';

let template: THREE.Group;
beforeAll(async () => {
  await MeshoptDecoder.ready;
  const b = fs.readFileSync('src/public/media/vehicles/volvo240.glb');
  const gltf = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
  template = gltf.scene;
});

// The Volvo 240 as VehicleVisuals hangs it on a car: its body moved into a sprung group, the car turned `h` and placed at (x, z).
function volvo(h = 0, x = 0, z = 0) {
  const root = template.clone(true);
  root.updateMatrixWorld(true);
  const body = root.getObjectByName(BODY_NODE)!;
  const sprung = new THREE.Group();
  root.attach(body);
  sprung.add(body);
  root.add(sprung);
  const fallback = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1, 4.8), new THREE.MeshLambertMaterial());
  fallback.visible = false;
  const mesh = new THREE.Group();
  mesh.add(fallback, root);
  mesh.position.set(x, 0, z);
  mesh.rotation.y = -h;
  const car = { mesh, body: fallback, st: 0, type: 'volvo', x, z, h, T: {} } as unknown as RenderedCar;
  return { car, sprung, body };
}

function cockpit(
  car: RenderedCar,
  inCar = true,
  clipGroup: CockpitDeps['clipGroup'] = null,
  modelCab?: CockpitDeps['modelCab'],
) {
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.8, 4200);
  const game = { inCar, pcar: car };
  const view = { lookOff: 0, camPitch: 0.34, zoom: 1 };
  const renderer = { localClippingEnabled: false };
  const profiles = {
    volvo: {
      glass: [
        [-0.9, 0.97],
        [2.1, 0.97],
        [1.95, 1.48],
        [-0.35, 1.48],
      ],
      gw: 1.56,
    },
  };
  // a canvas whose 2D context draws nothing: the dials' drawing is looked at in the game, not here
  const ctx = new Proxy({}, { get: () => () => {} });
  const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) } as never;
  const repainted: RenderedCar[] = [];
  const k = new Cockpit({
    camera,
    game,
    view,
    renderer,
    clipGroup,
    profiles,
    doc,
    hour: 13.5,
    repaint: c => repainted.push(c),
    modelCab,
  });
  return { k, camera, game, view, renderer, repainted };
}

// the camera's position in the frame of `o`
const inFrameOf = (o: THREE.Object3D, p: THREE.Vector3) => {
  o.updateWorldMatrix(true, false);
  return p.clone().applyMatrix4(o.matrixWorld.clone().invert());
};

describe('Cockpit (the driver’s view)', () => {
  it('puts the camera in the driver’s seat, left of the middle, between the belt line and the roof', () => {
    const { car, sprung } = volvo();
    const { k, camera } = cockpit(car);
    k.toggle();
    k.update();
    expect(k.inside).toBe(true);
    const eye = inFrameOf(sprung, camera.position);
    expect(eye.x).toBeCloseTo(-0.37, 2); // the round-3 Volvo cabin reaches the 37 cm left-hand-drive offset cap
    expect(eye.y).toBeGreaterThan(0.94 + 0.2); // the Volvo's glass runs from 0.94 m to 1.43 m
    expect(eye.y).toBeLessThan(1.43 - 0.1);
    expect(eye.z).toBeGreaterThan(-0.85); // behind the windscreen's foot, ahead of the rear window
    expect(eye.z).toBeLessThan(1.36);
    expect(camera.getWorldDirection(new THREE.Vector3()).z).toBeCloseTo(-1, 1); // looking ahead: -z, as the model faces
  });

  it('sits you in the cab the registry measured, in a model with no glass of its own, as the John Deere has none (#662)', () => {
    const { car, sprung, body } = volvo();
    for (const g of body.getObjectsByProperty('isMesh', true)) if (g.name.startsWith('glass')) g.name = 'trim';
    const cab = {
      glass: [
        [-0.3, 1.95],
        [1.45, 1.95],
        [1.45, 2.62],
        [-0.3, 2.62],
      ],
      gw: 1.8,
    };
    const { k, camera } = cockpit(car, true, null, () => cab);
    k.toggle();
    k.update();
    expect(k.inside).toBe(true);
    const eye = inFrameOf(sprung, camera.position);
    expect(eye.y).toBeCloseTo(2.42, 2); // 0.2 m under the cab's roof
    expect(eye.z).toBeGreaterThan(-0.3); // behind its windscreen, ahead of its rear glass
    expect(eye.z).toBeLessThan(1.45);
  });

  it('stays behind a model with neither glass nor a measured cab, and looks for one only once', () => {
    const { car, body } = volvo();
    let searched = 0;
    for (const g of body.getObjectsByProperty('isMesh', true)) if (g.name.startsWith('glass')) g.name = 'trim';
    const { k } = cockpit(car, true, null, () => {
      searched++;
      return undefined;
    });
    k.toggle();
    k.update();
    k.update();
    expect(k.inside).toBe(false);
    expect(searched).toBe(1);
  });

  it('finds the same seat in a turned car', () => {
    // a cabin measured through the turned world came out too big, and put the eye in front of the windscreen
    const straight = volvo();
    const turned = volvo(0.6, 30, -12);
    const a = cockpit(straight.car);
    const b = cockpit(turned.car);
    for (const { k } of [a, b]) {
      k.toggle();
      k.update();
    }
    const eyeA = inFrameOf(straight.sprung, a.camera.position);
    const eyeB = inFrameOf(turned.sprung, b.camera.position);
    expect(eyeB.distanceTo(eyeA)).toBeLessThan(1e-6);
  });

  it('hides the glass and clips the body at the belt line while inside, and puts both back when you leave', () => {
    const { car, body } = volvo();
    const glass = body.getObjectByName('glass_envelope')!;
    const paint = (body as THREE.Mesh).material as THREE.Material;
    const { k, camera, renderer } = cockpit(car);
    expect(renderer.localClippingEnabled).toBe(true);
    k.toggle();
    k.update();
    expect(glass.visible).toBe(false);
    const own = (body as THREE.Mesh).material as THREE.Material;
    expect(own).not.toBe(paint); // a clone: other cars that share the paint keep their roofs
    expect(paint.clippingPlanes).toBeNull();
    // cut away where every plane says so: the cabin over the belt line, not the bonnet, which rises over it at the windscreen
    const cut = (x: number, y: number, z: number) =>
      own.clipIntersection && own.clippingPlanes!.every(p => p.distanceToPoint(new THREE.Vector3(x, y, z)) < 0);
    expect(cut(0, 1.3, 0)).toBe(true); // the roof over the seats (the Volvo's glass: y 0.94 to 1.43, z -0.85 to 1.36)
    expect(cut(0, 1.0, -1.0)).toBe(false); // the bonnet just ahead of the windscreen, 6 cm over the belt line
    expect(cut(0, 1.0, 1.6)).toBe(false); // the boot lid behind the rear window
    expect(cut(0, 0.8, 0)).toBe(false); // the doors under the belt line
    expect(camera.near).toBeLessThan(0.1);
    k.toggle();
    k.update();
    expect(k.inside).toBe(false);
    expect(glass.visible).toBe(true);
    expect((body as THREE.Mesh).material).toBe(paint);
    expect(camera.near).toBe(0.8);
  });

  // as the WebGPU renderer makes one (webgpu-renderer.ts)
  const clipGroup = (planes: THREE.Plane[]) => {
    const group = new ClippingGroup();
    group.clippingPlanes = planes;
    group.clipIntersection = true;
    return group;
  };
  const clippingGroupsUnder = (o: THREE.Object3D) => {
    const found: ClippingGroup[] = [];
    o.traverse(child => {
      if (child instanceof ClippingGroup) found.push(child);
    });
    return found;
  };
  const shows = (m: THREE.Material | THREE.Material[]) => [m].flat().every(one => one.visible);
  const hides = (m: THREE.Material | THREE.Material[]) => [m].flat().every(one => !one.visible);

  it('for a renderer that clips by group, draws a clipped stand-in of each painted mesh and leaves its children whole', () => {
    const { car, sprung, body } = volvo();
    const { k } = cockpit(car, true, clipGroup);
    const painted: THREE.Mesh[] = [];
    body.traverse(o => {
      if (o instanceof THREE.Mesh && (o.name === BODY_NODE || o.name.startsWith(`${BODY_NODE}_`))) painted.push(o);
    });
    expect(painted.length).toBeGreaterThan(0);
    const paint = painted.map(m => m.material);
    const parents = painted.map(m => m.parent);
    const trim = body.getObjectByName('trim_rubber')!; // unpainted, on the body mesh: it must not end up in a group
    expect(trim.parent).toBe(body);
    k.toggle();
    k.update();
    expect(k.inside).toBe(true);
    const groups = clippingGroupsUnder(sprung);
    expect(groups).toHaveLength(painted.length);
    painted.forEach((m, i) => {
      expect(m.parent).toBe(parents[i]); // nothing of the car is moved
      expect(hides(m.material)).toBe(true); // the mesh itself isn't drawn
      const group = m.children.find(c => c instanceof ClippingGroup) as ClippingGroup;
      expect(group.children).toHaveLength(1); // only the stand-in is cut
      const drawn = group.children[0] as THREE.Mesh;
      expect(drawn.geometry).toBe(m.geometry);
      expect(shows(drawn.material)).toBe(true);
      expect(group.clipIntersection).toBe(true);
      expect(group.clippingPlanes).toHaveLength(3);
    });
    expect(trim.parent).toBe(body);
    // the planes are the body's cut in the world, moved with the car every frame: the belt line's keeps what is under it
    expect(groups[0].clippingPlanes[0].normal.y).toBeCloseTo(-1, 5);
    k.toggle();
    k.update();
    expect(clippingGroupsUnder(sprung)).toHaveLength(0);
    painted.forEach((m, i) => {
      expect(m.material).toBe(paint[i]);
      expect(shows(m.material)).toBe(true);
    });
  });

  it('keeps the simple car’s interior out of the group, so it is drawn whole', () => {
    const { car } = volvo();
    car.mesh.children[1].visible = false; // the model doesn't show: the simple car is what you sit in
    car.body.visible = true;
    const { k } = cockpit(car, true, clipGroup);
    k.toggle();
    k.update();
    expect(k.inside).toBe(true);
    const groups = car.body.children.filter(c => c instanceof ClippingGroup);
    expect(groups).toHaveLength(1);
    expect(groups[0].children).toHaveLength(1); // the stand-in for the body, and nothing else
    expect(car.body.children.length).toBeGreaterThan(1); // the interior hangs beside the group, on the body
  });

  it('makes no clipping group for a renderer that clips by the material', () => {
    const { car, sprung } = volvo();
    const { k } = cockpit(car);
    k.toggle();
    k.update();
    expect(k.inside).toBe(true);
    expect(clippingGroupsUnder(sprung)).toHaveLength(0);
  });

  // the cel-shaded style's ink on a mesh, as ToonStyle.addInk hangs it (toon-style.ts)
  const inked = (m: THREE.Mesh) => {
    const material = new THREE.LineBasicMaterial();
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), material);
    m.add(lines);
    return { lines, material };
  };

  it('cuts the ink on the body with the body, follows the Outlines setting, and puts it back when you leave', () => {
    const { car, body } = volvo();
    const { lines, material } = inked(body as THREE.Mesh);
    const { k } = cockpit(car);
    k.toggle();
    k.update();
    const clipped = lines.material as THREE.Material;
    expect(clipped).not.toBe(material); // the style's own material stays whole: every line in the village shares it
    expect(clipped.clippingPlanes).toHaveLength(3);
    expect(clipped.clipIntersection).toBe(true);
    material.visible = false; // the Outlines setting off
    k.update();
    expect(clipped.visible).toBe(false);
    k.toggle();
    k.update();
    expect(lines.material).toBe(material);
    expect(lines.parent).toBe(body);
  });

  it('for a renderer that clips by group, takes the ink off the body while inside, and puts it back when you leave', () => {
    const { car, body } = volvo();
    const { lines, material } = inked(body as THREE.Mesh);
    const { k } = cockpit(car, true, clipGroup);
    k.toggle();
    k.update();
    expect(lines.parent).toBeNull(); // the stand-in, in its group, gets ink of its own, which is cut
    k.toggle();
    k.update();
    expect(lines.parent).toBe(body);
    expect(lines.material).toBe(material);
  });

  it('cuts ink that comes while you sit inside, as when the model loads after you got in', () => {
    for (const group of [null, clipGroup]) {
      const { car, body } = volvo();
      const { k } = cockpit(car, true, group);
      k.toggle();
      k.update();
      const { lines, material } = inked(body as THREE.Mesh); // the toon style inks the mesh in this frame's render
      k.update();
      if (group) expect(lines.parent).toBeNull();
      else expect((lines.material as THREE.Material).clippingPlanes).toHaveLength(3);
      k.update(); // taken once, not again each frame
      k.toggle();
      k.update();
      expect(lines.parent).toBe(body);
      expect(lines.material).toBe(material);
    }
  });

  it('marks each stand-in, and draws it in the order and on the layers of the mesh it stands in for', () => {
    const { car, body } = volvo();
    const mesh = body as THREE.Mesh;
    mesh.renderOrder = 3;
    mesh.layers.enable(2);
    mesh.frustumCulled = false;
    const { k } = cockpit(car, true, clipGroup);
    k.toggle();
    k.update();
    const group = mesh.children.find(c => c instanceof ClippingGroup) as ClippingGroup;
    const drawn = group.children[0] as THREE.Mesh;
    expect(drawn.userData[STAND_IN_FLAG]).toBe(true); // so a decal's rays leave it out (vehicle-visuals.ts)
    expect(drawn.renderOrder).toBe(3);
    expect(drawn.layers.mask).toBe(mesh.layers.mask);
    expect(drawn.frustumCulled).toBe(false);
  });

  it('keeps a shader patch on the clipped paint, so a metallic paint still sparkles from inside', () => {
    const { car, body } = volvo();
    const paint = (body as THREE.Mesh).material as THREE.Material,
      patch = () => {},
      key = () => 'paint-flakes';
    Object.assign(paint, { onBeforeCompile: patch, customProgramCacheKey: key });
    const { k } = cockpit(car);
    k.toggle();
    k.update();
    const own = (body as THREE.Mesh).material as THREE.Material;
    expect(own).not.toBe(paint);
    expect(own.onBeforeCompile).toBe(patch); // Material.copy alone would drop it
    expect(own.customProgramCacheKey).toBe(key);
  });

  it('clips the part of the body its paint leaves alone too: the tractor’s cab frame and glass', () => {
    const { car, body } = volvo();
    const own = new THREE.MeshBasicMaterial(),
      unpainted = Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(), own), { name: UNPAINTED_NODE });
    body.add(unpainted);
    const { k } = cockpit(car);
    k.toggle();
    k.update();
    expect((unpainted.material as THREE.Material).clippingPlanes).toHaveLength(3);
    k.toggle();
    k.update();
    expect(unpainted.material).toBe(own);
  });

  it('clips a decal with the body it is painted on, and puts its material back when you leave', () => {
    const { car, body } = volvo();
    const own = new THREE.MeshBasicMaterial(),
      decal = Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(), own), { name: DECAL_NODE });
    body.add(decal);
    const { k } = cockpit(car);
    k.toggle();
    k.update();
    expect(decal.material).not.toBe(own);
    expect((decal.material as THREE.Material).clippingPlanes).toHaveLength(3);
    k.toggle();
    k.update();
    expect(decal.material).toBe(own);
  });

  it('keeps a material the simple car was given while inside, as a respray swaps it for the new paint', () => {
    const { car } = volvo();
    car.mesh.children[1]!.visible = false; // the model hidden: you sit in the simple car
    car.body.visible = true;
    const { k } = cockpit(car);
    k.toggle();
    k.update();
    expect((car.body.material as THREE.Material).clippingPlanes).toHaveLength(3); // a clipped clone is on it
    const fresh = new THREE.MeshPhongMaterial();
    car.body.material = fresh; // as CarMeshes.repaint does
    k.toggle();
    k.update();
    expect(car.body.material).toBe(fresh);
  });

  it('clips a respray and a decal bought while inside the simple car, once the repaint asks', () => {
    const { car } = volvo();
    car.mesh.children[1]!.visible = false; // the model hidden: you sit in the simple car
    car.body.visible = true;
    const { k } = cockpit(car);
    k.toggle();
    k.update();
    car.body.material = new THREE.MeshPhongMaterial(); // as CarMeshes.repaint does
    const decal = Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial()), {
      name: DECAL_NODE,
    });
    car.body.add(decal);
    k.reclip(car);
    expect((car.body.material as THREE.Material).clippingPlanes).toHaveLength(3);
    expect((decal.material as THREE.Material).clippingPlanes).toHaveLength(3);
    expect(k.inside).toBe(true);
  });

  it('paints the model again when you leave after a respray inside, and only then', () => {
    // a respray inside recolours the clipped clones, which leaving throws away for the body's materials in the old paint
    const { car, body } = volvo();
    const { k, repainted } = cockpit(car);
    k.toggle();
    k.update();
    k.toggle();
    k.update();
    expect(repainted).toEqual([]);
    k.toggle();
    k.update();
    ((body as THREE.Mesh).material as THREE.MeshStandardMaterial).color.set('#1a3a8a'); // as VehicleVisuals.paint does
    k.toggle();
    k.update();
    expect(repainted).toEqual([car]);
  });

  it('turns the steering wheel clockwise as you steer right', () => {
    const { car, sprung } = volvo();
    const { k } = cockpit(car);
    k.toggle();
    (car as { st: number }).st = 1; // full right
    k.update();
    let ring: THREE.Object3D | undefined;
    sprung.traverse(o => {
      if (o instanceof THREE.Mesh && o.geometry instanceof THREE.TorusGeometry) ring = o;
    });
    expect(ring?.parent?.rotation.z).toBeLessThan(-1); // seen from the seat, behind it: clockwise
  });

  describe('zoom', () => {
    const notch = Math.exp(100 * 0.0015); // a wheel notch is about 100 px (input.ts)

    it('enters the seat on a zoom in past the closest camera, and leaves it on a zoom out', () => {
      const { car } = volvo();
      const { k, view } = cockpit(car);
      view.zoom = ZOOM_MIN * 1.2;
      expect(k.zoom(1 / notch)).toBe(false); // the camera still has room to come closer: it takes the zoom
      view.zoom = ZOOM_MIN;
      expect(k.zoom(1 / notch)).toBe(true);
      k.update();
      expect(k.inside).toBe(true);
      expect(k.zoom(notch)).toBe(true);
      k.update();
      expect(k.inside).toBe(false);
      expect(view.zoom).toBeCloseTo(ZOOM_MIN * notch); // back behind, a notch out from the closest
    });

    it('lets a zoom out at the closest camera go on to the camera, and takes a pinch’s jitter without switching', () => {
      const { car } = volvo();
      const { k, view } = cockpit(car);
      view.zoom = ZOOM_MIN;
      expect(k.zoom(1.2)).toBe(false);
      expect(k.zoom(0.99)).toBe(true); // at the closest, a zoom in is taken, though too small to enter yet
      k.update();
      expect(k.inside).toBe(false);
      k.toggle();
      k.update();
      expect(k.inside).toBe(true);
      expect(k.zoom(1.02)).toBe(true);
      expect(k.zoom(1.02)).toBe(true);
      k.update();
      expect(k.inside).toBe(true); // a hair either side of 1 doesn't leave
      expect(k.zoom(Math.exp(900 * 0.0015))).toBe(true); // a fast spin leaves, within the camera's limit
      expect(view.zoom).toBe(ZOOM_MAX);
    });

    it('goes back to the distance V entered from, not the closest camera', () => {
      const { car } = volvo();
      const { k, view } = cockpit(car);
      view.zoom = 1.5;
      k.toggle();
      expect(k.zoom(notch)).toBe(true);
      expect(view.zoom).toBe(1.5);
    });

    it('leaves the zoom and V to the rest of the game on the motocross bike, which has no seat to look from', () => {
      const { car } = volvo();
      (car as { T: { twoWheel?: true } }).T = { twoWheel: true };
      const { k, view } = cockpit(car);
      view.zoom = ZOOM_MIN;
      expect(k.offered).toBe(false);
      expect(k.zoom(1 / notch)).toBe(false);
      k.toggle();
      k.update();
      expect(k.inside).toBe(false);
      expect(k.zoom(1 / notch)).toBe(false); // V armed nothing that would swallow the next zoom
    });

    it('leaves the zoom to the rest of the game on foot', () => {
      const { car } = volvo();
      const { k, view } = cockpit(car, false);
      view.zoom = ZOOM_MIN;
      expect(k.zoom(1 / notch)).toBe(false);
    });
  });

  it('leaves the camera alone on foot, and while the view is behind the car', () => {
    const { car } = volvo();
    const onFoot = cockpit(car, false);
    onFoot.k.toggle();
    onFoot.k.update();
    expect(onFoot.k.inside).toBe(false);
    onFoot.game.inCar = true;
    onFoot.k.update();
    expect(onFoot.k.inside).toBe(false); // V on foot must not arm the next car's view
    const behind = cockpit(car);
    behind.camera.position.set(1, 2, 3);
    behind.k.update();
    expect(behind.k.inside).toBe(false);
    expect(behind.camera.position.toArray()).toEqual([1, 2, 3]);
  });

  it('sits in the simple car, from its side profile, while the model doesn’t show', () => {
    const { car } = volvo();
    car.mesh.children[1].visible = false; // the model's root: not loaded or too far, so the simple car shows
    car.body.visible = true;
    const { k, camera } = cockpit(car);
    k.toggle();
    k.update();
    const eye = inFrameOf(car.body, camera.position);
    expect(eye.x).toBeCloseTo(-0.35, 2); // under the simple glass's 1.56 m, the side keeps to 45 % of the half width
    expect(eye.y).toBeCloseTo(1.28, 2); // 0.2 m under its 1.48 m roof
    expect(eye.z).toBeCloseTo(0.1, 2); // 1 m behind its windscreen's foot at -0.9 m
  });

  it('reads the dials from rest at lower left to full at lower right, and holds them there past the ends', () => {
    expect(needleAngle(0, 200)).toBeCloseTo((-135 * Math.PI) / 180);
    expect(needleAngle(100, 200)).toBeCloseTo(0); // half way: straight up
    expect(needleAngle(250, 200)).toBeCloseTo((135 * Math.PI) / 180);
    expect(needleAngle(-5, 200)).toBeCloseTo((-135 * Math.PI) / 180); // below 0 holds at rest
  });

  it('stays behind a car it has no cabin for, rather than in the last car’s seat', () => {
    const volvoCar = volvo().car;
    const tractor = volvo().car;
    tractor.mesh.children[1].visible = false; // no model, and its type has no profile: nothing to sit in
    tractor.body.visible = true;
    (tractor as { type: string }).type = 'traktor';
    const { k, camera, game } = cockpit(volvoCar);
    k.toggle();
    k.update();
    game.pcar = tractor;
    camera.position.set(1, 2, 3); // where the rig put it, behind the tractor
    k.update();
    expect(k.inside).toBe(false);
    expect(camera.position.toArray()).toEqual([1, 2, 3]);
  });
});
