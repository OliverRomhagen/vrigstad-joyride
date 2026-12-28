import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { VIEW_BY_WEAPON, VIEW_SCALE, type ViewLook, viewFitK, viewPlaceOf } from '#game/render/gun-view';
import { kickOf, steadyKickOf } from '#game/sim/gun-feel';
import { WEAPONS, WeaponId } from '#game/sim/shots';

// gun-models.ts and kaparen-body.ts build with models.ts, which draws its blob shadow on a canvas as it loads: one whose
// 2D context draws nothing, as models.test.ts does
let GunView: typeof import('#game/render/gun-view').GunView;
let lookOf: (weapon: WeaponId) => ViewLook | null;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ GunView } = await import('#game/render/gun-view'));
  const { GunBoxes, GunsInHand } = await import('#game/render/gun-models'),
    { tystaToraInView } = await import('#game/render/kaparen-body'),
    guns = new GunsInHand(false),
    boxes = new GunBoxes(),
    rifle = tystaToraInView();
  lookOf = weapon => (weapon === WeaponId.TYSTA_TORA ? rifle : (guns.look(weapon) ?? boxes.look(weapon)));
});

const FAR_MAX_M = 0.45, // within this of the eye: the player is kept 0.5 m from a wall
  NEAR_M = 0.1, // first person's near plane (first-person.ts), which cuts by depth along the view
  KICK_RAD = 0.12; // the arm kicked up by two of the hardest shots at once (GUN_FEEL.KICK_MAX_RAD)

// a first-person camera at the eye, looking north (-z), as the game's (stage.ts: 58°), on a wide screen or a phone's
function cameraAt(aspect = 16 / 9) {
  const camera = new THREE.PerspectiveCamera(58, aspect, 0.1);
  camera.position.set(3, 1.6, -2);
  camera.updateMatrixWorld();
  return camera;
}

// every vertex of the drawn gun, in the world
function vertices(scene: THREE.Scene) {
  const out: THREE.Vector3[] = [];
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!(o instanceof THREE.Mesh) || !o.visible) return;
    const position = o.geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++)
      out.push(new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld));
  });
  return out;
}

// The near plane cuts by depth along the view, and the cut shows only on the screen: how deep the gun's shallowest
// vertex on the screen is, and whether an edge of it crosses the near plane on the screen (each triangle's three
// vertices in turn: the guns are drawn unindexed)
function nearCut(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const tanUp = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)),
    onScreen = (c: THREE.Vector3, d: number) =>
      Math.abs(c.y) <= d * tanUp && Math.abs(c.x) <= d * tanUp * camera.aspect;
  let shallowest = Infinity,
    isCutSeen = false;
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    const position = o.geometry.getAttribute('position'),
      inCamera = (i: number) =>
        new THREE.Vector3()
          .fromBufferAttribute(position, i)
          .applyMatrix4(o.matrixWorld)
          .applyMatrix4(camera.matrixWorldInverse);
    for (let t = 0; t < position.count; t += 3)
      for (let j = 0; j < 3; j++) {
        const a = inCamera(t + j),
          b = inCamera(t + ((j + 1) % 3));
        if (onScreen(a, -a.z)) shallowest = Math.min(shallowest, -a.z);
        if (-a.z < camera.near !== -b.z < camera.near) {
          const crossing = a.clone().lerp(b, (-camera.near - a.z) / (b.z - a.z));
          if (onScreen(crossing, camera.near)) isCutSeen = true;
        }
      }
  });
  return { shallowest, isCutSeen };
}

function drawn(weapon: WeaponId, kickRad = 0, aimK = 0, aspect = 16 / 9) {
  const scene = new THREE.Scene(),
    camera = cameraAt(aspect),
    view = new GunView(scene, lookOf);
  view.update(camera, true, weapon, kickRad, aimK);
  return { scene, camera, view };
}

describe('the first-person gun', () => {
  it('fits a gun out of the walls when it reaches too far, and leaves a short one as it is', () => {
    expect(viewFitK(0.2, 0.3, NEAR_M)).toBe(1);
    expect(viewFitK(0.3, 0.9, NEAR_M)).toBeCloseTo(0.5);
    // the near plane wins over the walls: a gun cut open shows more than one that touches a wall
    expect(viewFitK(0.15, 0.9, NEAR_M)).toBeCloseTo(0.11 / 0.15);
  });

  it('draws every held weapon, the boxed ones and Kaparen’s rifle too, within reach of the eye and past the near plane', () => {
    for (const weapon of Object.values(WeaponId))
      for (const [aimK, aspect] of [
        [0, 16 / 9],
        [1, 16 / 9],
        [0, 390 / 844],
        [1, 390 / 844],
      ]) {
        const { scene, camera, view } = drawn(weapon, 0, aimK, aspect),
          distances = vertices(scene).map(v => v.distanceTo(camera.position)),
          cut = nearCut(scene, camera);
        expect(distances.length, weapon).toBeGreaterThan(0);
        expect(Math.max(...distances), weapon).toBeLessThanOrEqual(FAR_MAX_M + 1e-6);
        expect(cut.shallowest, weapon).toBeGreaterThan(NEAR_M);
        expect(cut.isCutSeen, weapon).toBe(false);
        expect(view.scale, weapon).toBeLessThanOrEqual(VIEW_SCALE);
      }
  });

  it('keeps a kicked gun past the near plane, coming back towards you', () => {
    for (const weapon of Object.values(WeaponId)) {
      const { scene, camera } = drawn(weapon, KICK_RAD),
        cut = nearCut(scene, camera);
      expect(cut.shallowest, weapon).toBeGreaterThan(NEAR_M);
      expect(cut.isCutSeen, weapon).toBe(false);
    }
  });

  it('keeps the picture as it was: the fitted gun is the whole one scaled about the eye', () => {
    // the muzzle on screen is where the gun at its usual scale would draw it, whatever the fit
    const { camera, view } = drawn(WeaponId.ALGSTUDSARE),
      muzzle = { x: 0, y: 0, z: 0 };
    expect(view.muzzleAt(0, muzzle)).toBe(true);
    const k = view.scale / VIEW_SCALE;
    expect(k).toBeLessThan(1);
    const fitted = new THREE.Vector3(muzzle.x, muzzle.y, muzzle.z),
      unfitted = fitted.clone().sub(camera.position).divideScalar(k).add(camera.position);
    const a = fitted.project(camera),
      b = unfitted.project(camera);
    expect(a.x).toBeCloseTo(b.x, 6);
    expect(a.y).toBeCloseTo(b.y, 6);
  });

  it('puts the muzzle of a boxed weapon at its box’s far end, ahead of the fist', () => {
    const { camera, view } = drawn(WeaponId.ENTRAHAKEN),
      muzzle = { x: 0, y: 0, z: 0 };
    expect(view.muzzleAt(0, muzzle)).toBe(true);
    expect(muzzle.z).toBeLessThan(camera.position.z - 0.1); // ahead, to the north
  });

  it('brings a gun to the middle as you aim, its top just under the crosshair, but not the minigun or a grenade', () => {
    const thrown = new Set<WeaponId>(WEAPONS.filter(w => w.thrown).map(w => w.id));
    for (const weapon of Object.values(WeaponId))
      for (const aspect of [16 / 9, 390 / 844]) {
        const { scene, camera, view } = drawn(weapon, 0, 1, aspect);
        if (weapon === WeaponId.MINIGUN || thrown.has(weapon)) {
          const fist = scene.children[0].getWorldPosition(new THREE.Vector3()).project(camera);
          expect(fist.x, weapon).toBeGreaterThan(0.2); // still held off to the right
          continue;
        }
        const muzzle = { x: 0, y: 0, z: 0 };
        view.muzzleAt(0, muzzle);
        const onScreen = new THREE.Vector3(muzzle.x, muzzle.y, muzzle.z).project(camera),
          top = Math.max(...vertices(scene).map(v => v.project(camera).y));
        expect(Math.abs(onScreen.x), weapon).toBeLessThan(0.02); // the barrel under the crosshair
        expect(top, weapon).toBeLessThan(0); // the crosshair clear above the gun
        expect(top, weapon).toBeGreaterThan(-0.2); // and the gun just under it
      }
    // from the hip every gun is still low on the right
    const { camera, view } = drawn(WeaponId.ALGSTUDSARE),
      muzzle = { x: 0, y: 0, z: 0 };
    view.muzzleAt(0, muzzle);
    expect(new THREE.Vector3(muzzle.x, muzzle.y, muzzle.z).project(camera).x).toBeGreaterThan(0.2);
  });

  it('changes a long gun’s size smoothly as it slides to the middle, with no jump as its stock comes into view', () => {
    for (const weapon of [WeaponId.ALGSTUDSARE, WeaponId.HAGELBOSSA, WeaponId.TYSTA_TORA]) {
      const { scene, camera, view } = drawn(weapon),
        fist = new THREE.Vector3(),
        muzzle = { x: 0, y: 0, z: 0 };
      let last = -1,
        lastStep: number | null = null;
      for (let aimK = 0; aimK <= 1.0001; aimK += 0.02) {
        view.update(camera, true, weapon, 0, aimK);
        view.muzzleAt(0, muzzle);
        scene.children[0].getWorldPosition(fist).project(camera);
        // the gun's length on the screen, from the fist to the muzzle, across it (not the depth the fit changes)
        const tip = new THREE.Vector3(muzzle.x, muzzle.y, muzzle.z).project(camera),
          length = Math.hypot(tip.x - fist.x, tip.y - fist.y);
        // each step about as big as the last: it may shrink or grow as it slides, but steadily
        if (last >= 0 && lastStep !== null)
          expect(Math.abs(length - last - lastStep), `${weapon} at ${aimK.toFixed(2)}`).toBeLessThan(0.01);
        if (last >= 0) expect(Math.abs(length - last), `${weapon} at ${aimK.toFixed(2)}`).toBeLessThan(0.03); // and small
        if (last >= 0) lastStep = length - last;
        last = length;
      }
    }
  });

  it('points every gun at about where its shots go, the minigun at the hip too', () => {
    for (const weapon of [WeaponId.MINIGUN, WeaponId.ALGSTUDSARE]) {
      const { view, camera } = drawn(weapon),
        out = { x: 0, y: 0, z: 0 };
      // down the barrel to about 15 m from your eye: there it meets the line of sight, the crosshair
      view.muzzleAt(14.5, out);
      const seen = new THREE.Vector3(out.x, out.y, out.z).project(camera);
      expect(Math.abs(seen.x), weapon).toBeLessThan(0.05);
      expect(Math.abs(seen.y), weapon).toBeLessThan(0.08);
    }
  });

  it('holds the minigun at the hip, lower than the rest, rising a little as you aim', () => {
    const minigun = VIEW_BY_WEAPON[WeaponId.MINIGUN]!,
      place = { downK: 0, rightK: 0 },
      rifle = { ...viewPlaceOf(WeaponId.ALGSTUDSARE, 0, place) };
    expect(viewPlaceOf(WeaponId.MINIGUN, 0, place)).toEqual(minigun.hip);
    expect(viewPlaceOf(WeaponId.MINIGUN, 1, place)).toEqual(minigun.aim);
    const half = viewPlaceOf(WeaponId.MINIGUN, 0.5, place).downK;
    expect(half).toBeCloseTo((minigun.hip.downK + minigun.aim.downK) / 2);
    expect(minigun.hip.downK).toBeGreaterThan(rifle.downK);
    expect(minigun.aim.downK).toBeLessThan(minigun.hip.downK);
    expect(minigun.aim.downK).toBeGreaterThan(rifle.downK); // only a little
    // the fist at the view's bottom edge, so only the top of the grip shows, aimed or not (aiming slides it, gun-view.ts)
    expect(viewPlaceOf(WeaponId.ALGSTUDSARE, 1, place)).toEqual(rifle);
    expect(rifle.downK).toBe(1);
    // on screen too: the minigun's fist drawn lower at the hip than aiming
    const fistY = (aimK: number) => {
      const { scene, camera } = drawn(WeaponId.MINIGUN, 0, aimK),
        holder = scene.children[0];
      return holder.getWorldPosition(new THREE.Vector3()).project(camera).y;
    };
    expect(fistY(0)).toBeLessThan(fistY(1));
    expect(fistY(0)).toBeGreaterThan(-1.2); // just below the screen's edge, its grip off it as every gun's
  });

  it('keeps the minigun and the K-pisten within reach of the eye with the trigger held, part-way through the aim too', () => {
    // their kicks pile up while they fire (steadyKickOf): fitted only unkicked, the minigun reached a centimetre or two
    // past, and the K-pisten's bursts add up the same way
    for (const id of [WeaponId.MINIGUN, WeaponId.KPISTEN]) {
      const gun = WEAPONS.find(w => w.id === id)!,
        held = steadyKickOf(gun);
      expect(held, id).toBeGreaterThan(kickOf(gun) * 1.5); // the kicks pile up
      for (const aspect of [16 / 9, 390 / 844])
        for (let aimK = 0; aimK <= 1.0001; aimK += 0.05)
          for (const kickRad of [0, held / 2, held]) {
            const { scene, camera } = drawn(id, kickRad, aimK, aspect),
              farM = Math.max(...vertices(scene).map(v => v.distanceTo(camera.position))),
              cut = nearCut(scene, camera),
              at = `${id} at ${aimK.toFixed(2)}, kicked ${kickRad.toFixed(3)}`;
            expect(farM, at).toBeLessThanOrEqual(FAR_MAX_M + 1e-6);
            expect(cut.shallowest, at).toBeGreaterThan(NEAR_M);
            expect(cut.isCutSeen, at).toBe(false);
          }
    }
  });

  it('keeps every gun within reach of the eye at the hip and fully aimed, still, kicked and between', () => {
    // a fit found still could fail kicked, or half kicked: the Hagelbössa, fully aimed and kicked, reached 0.54 m, and
    // the Älgstudsare at the hip half kicked 0.48 m. Part-way through the aim is #2403
    for (const gun of WEAPONS.filter(w => !w.thrown)) {
      const held = steadyKickOf(gun);
      for (const aspect of [16 / 9, 390 / 844])
        for (const aimK of [0, 1])
          for (let step = 0; step <= 8; step++) {
            const kickRad = (held * step) / 8,
              { scene, camera } = drawn(gun.id, kickRad, aimK, aspect),
              farM = Math.max(...vertices(scene).map(v => v.distanceTo(camera.position))),
              cut = nearCut(scene, camera),
              at = `${gun.id} at ${aimK}, kicked ${kickRad.toFixed(3)}, ${aspect.toFixed(2)}`;
            expect(farM, at).toBeLessThanOrEqual(FAR_MAX_M + 1e-6);
            expect(cut.shallowest, at).toBeGreaterThan(NEAR_M);
            expect(cut.isCutSeen, at).toBe(false);
          }
    }
  });

  it('fits a gun at the kick of the row it fires from, a bench build’s, not its stock gun’s', () => {
    // a build that kicks harder than its stock gun: the Hagelbössa's look, firing every 0.05 s, so its kicks pile
    // up. Fitted at the stock gun's kick, it reached past the walls
    const stock = WEAPONS.find(w => w.id === WeaponId.HAGELBOSSA)!,
      build = { ...stock, coolS: 0.05 },
      held = steadyKickOf(build);
    expect(held).toBeGreaterThan(steadyKickOf(stock) * 1.5);
    for (const aimK of [0, 1]) {
      const scene = new THREE.Scene(),
        camera = cameraAt(),
        view = new GunView(scene, lookOf, () => build);
      view.update(camera, true, WeaponId.HAGELBOSSA, held, aimK);
      const farM = Math.max(...vertices(scene).map(v => v.distanceTo(camera.position))),
        cut = nearCut(scene, camera);
      expect(farM, `aimed ${aimK}`).toBeLessThanOrEqual(FAR_MAX_M + 1e-6);
      expect(cut.shallowest, `aimed ${aimK}`).toBeGreaterThan(NEAR_M);
    }
  });
});
