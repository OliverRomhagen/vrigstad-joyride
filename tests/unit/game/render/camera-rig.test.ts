import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAM_PITCH_MAX_RAD, CAM_PITCH_MIN_RAD, CAM_PITCH_UP_MIN_RAD, CameraRig } from '#game/render/camera-rig';
import type { Sky } from '#game/render/sky';
import { CAMERA_FOV_DEG } from '#game/render/stage';
import { newGameState, newViewState } from '#game/state';
import { Decks } from '#world/decks';
import { inRoom, type Room, RoomWall } from '#world/rooms';

// a rig on flat ground at height 0, following you on foot; `camY` is where the camera stands after a frame
function rig(
  calm = true,
  posing = false,
  ceilingAt?: (x: number, z: number) => number,
  decks?: Decks,
  ground = 0,
  towerTopAt?: (x: number, z: number) => number,
  bodySizeK?: number,
  roomAt?: (x: number, z: number, y: number, marginM: number) => Room | null,
) {
  const game = { ...newGameState(), started: true };
  const camera = new THREE.PerspectiveCamera(),
    view = newViewState(0, 0.3);
  const r = new CameraRig({
    camera,
    sun: new THREE.DirectionalLight(),
    skyDome: { update() {}, sunFactor: 1 } as unknown as Sky,
    game,
    rideView: () => null,
    view,
    dragging: false,
    inside: false,
    groundAt: () => ground,
    heightAt: () => ground,
    rnd: () => 0.5,
    calmMotion: { matches: calm },
    sunIntensity: 1,
    posing,
    ceilingAt,
    slopeOver: decks && ((px, py, pz, cx, cz, clear) => decks.slopeOver(px, py, pz, cx, cz, clear)),
    waterLevelAt: decks && (() => 0),
    swimming: ground <= -1.2, // the lake 1.2 m deep or more, as at the diving tower: you swim
    bodySizeK,
    towerTopAt,
    roomAt,
  });
  return { r, game, camera, view, camY: () => camera.position.y };
}

const DT = 1 / 60;
// a jetty on a lake at level 0, its planks 0.4 m up, running south from 1 m south of you; you wade on the bed, 1.2 m down
const jetty = new Decks([{ x: 0, z: 0, angle: 0, planks: [{ u0: -1, u1: 1, v0: 1, v1: 20 }] }], () => 0);
const BED = -1.2;
// how far over the jetty's near edge (z 1) the line from the camera to a point 1.4 m over your feet passes
const overEdge = (camera: THREE.Camera, you: { z: number }) => {
  const c = camera.position,
    k = (1 - you.z) / (c.z - you.z);
  return BED + 1.4 + (c.y - BED - 1.4) * k - 0.4;
};

// a room 10 m wide and 6 m deep on the ground, its front wall along z = 0 with a door in it from x 4 to 5.2: the camera
// north of you (yaw π), you facing south, into the room
const ROOM: Room = {
  x: 0,
  z: 0,
  angle: 0,
  widthM: 10,
  depthM: 6,
  floorY: 0,
  ceilingM: 2.8,
  doors: [{ wall: RoomWall.FRONT, fromM: 4, toM: 5.2 }],
};
const inTheRoom = (x: number, z: number, y: number, marginM: number) => (inRoom(ROOM, x, z, y, marginM) ? ROOM : null);

describe('CameraRig', () => {
  it('stays inside a room with your back to its wall, as near as you can stand to it (#2924)', () => {
    const { r, camera, view } = rig(false, false, undefined, undefined, 0, undefined, undefined, inTheRoom);
    view.camYaw = Math.PI;
    const you = { x: 2, z: 0.5, floor: 0 }; // your centre as near the front wall as it comes (player.ts WALL_R_M)
    for (let t = 0; t < 1; t += DT) r.update(you, 0, DT);
    expect(camera.position.z).toBeGreaterThan(0.39); // inside the box, ROOM_CLEAR_M from the wall, not behind it
  });

  it('looks up in a room with your back to its wall as far as the look asks, not at the ceiling (#3141)', () => {
    const { r, camera, view } = rig(false, false, undefined, undefined, 0, undefined, undefined, inTheRoom);
    view.camYaw = Math.PI;
    const you = { x: 2, z: 0.5, floor: 0 }, // as near the front wall as you can stand, the camera clamped in front of it
      viewPitch = () => {
        camera.updateMatrixWorld();
        return Math.asin(camera.getWorldDirection(new THREE.Vector3()).y);
      };
    for (let t = 0; t < 1; t += DT) r.update(you, 0, DT);
    view.camPitch = -0.05; // a few pixels of mouse past level
    for (let t = 0; t < 1; t += DT) r.update(you, 0, DT);
    expect(viewPitch()).toBeLessThan(0.15);
    view.camPitch = CAM_PITCH_UP_MIN_RAD; // all the way up
    for (let t = 0; t < 1; t += DT) r.update(you, 0, DT);
    expect(viewPitch()).toBeLessThan(0.8);
  });

  it("stays behind you in a room's doorway, facing in (#2924)", () => {
    const { r, camera, view } = rig(false, false, undefined, undefined, 0, undefined, undefined, inTheRoom);
    view.camYaw = Math.PI;
    const you = { x: 4.6, z: 1, floor: 0 };
    for (let t = 0; t < 1; t += DT) r.update(you, 0, DT); // in the room first, so it keeps you while you step back out
    you.z = -0.4; // in the doorway, just outside the box
    for (let t = 0; t < 1; t += DT) r.update(you, 0, DT);
    expect(camera.position.z).toBeLessThan(you.z); // north of you, behind, not ahead looking back
    you.z = 0.34; // just inside, where the clamp has begun but would still carry the camera ahead of you
    for (let t = 0; t < 1; t += DT) r.update(you, 0, DT);
    expect(camera.position.z).toBeLessThan(you.z);
  });

  it('tilts up over a jetty between it and you in the water, eased, until your shoulders show over its edge (#2806)', () => {
    const { r, camera } = rig(false, false, undefined, jetty, BED),
      plain = rig(false, false, undefined, undefined, BED),
      you = { x: 0, z: 0.7, floor: 0 };
    r.update(you, 0, DT);
    plain.r.update(you, 0, DT);
    expect(overEdge(camera, you)).toBeLessThan(0); // hidden at first
    const first = camera.position.y - plain.camY();
    for (let t = 0; t < 1.5; t += DT) r.update(you, 0, DT);
    expect(overEdge(camera, you)).toBeGreaterThan(0.05);
    expect(first / (camera.position.y - plain.camY())).toBeLessThan(0.15); // eased: not a cut
    expect(camera.position.distanceTo(new THREE.Vector3(0, BED + 1.5, 0.7))).toBeCloseTo(6.2, 1); // up its arc, as far off
  });

  it('stays on your side as you look steeply down with a flick while it is tilted over a jetty (#2806)', () => {
    const { r, camera, view } = rig(false, false, undefined, jetty, BED),
      you = { x: 0, z: 0.7, floor: 0 };
    for (let t = 0; t < 1.5; t += DT) r.update(you, 0, DT);
    view.camPitch = CAM_PITCH_MAX_RAD; // in one frame, with the tilt still on
    for (let t = 0; t < 1; t += DT) {
      r.update(you, 0, DT);
      expect(camera.position.z).toBeGreaterThan(you.z + 1); // past straight up, it would swing to your far side
    }
  });

  it('swings up over a jetty no faster than you fall, at 30 or 60 frames a second', () => {
    for (const dt of [1 / 30, 1 / 60]) {
      const { r, camera } = rig(false, false, undefined, jetty, BED),
        you = { x: 0, z: 0.7, floor: 0 },
        was = new THREE.Vector3();
      r.update(you, 0, dt);
      let worst = 0;
      for (let t = 0; t < 2; t += dt) {
        was.copy(camera.position);
        r.update(you, 0, dt);
        worst = Math.max(worst, camera.position.distanceTo(was) / dt);
      }
      expect(worst).toBeLessThan(8); // m/s: a dive off the top reaches about 7
      expect(overEdge(camera, you)).toBeGreaterThan(0.05); // and gets there within 2 s
    }
  });

  it('aims over the jetty at your shoulders when you wade: lower on a smaller body', () => {
    // 0.9 m deep, not swimming: shoulders 1.3 m over a grown-up's feet, 0.4 m over the surface; lillebror's (0.6) under it
    const aim = (size?: number) => {
      const { r, camera } = rig(true, false, undefined, jetty, -0.9, undefined, size),
        you = { x: 0, z: 0.7, floor: 0 };
      r.update(you, 0, DT);
      return camera.position.y;
    };
    expect(aim(0.6)).toBeGreaterThan(aim() + 0.05); // shoulders lower: the camera looks over the edge from higher
  });

  it("aims over the jetty at a swimmer's shoulders, at the surface, in water deep enough to swim in (#92)", () => {
    // 1.2 m deep, as at the diving tower: a swimmer's shoulders are at the surface, under 1.3 m over the bed
    const { r, camera } = rig(true, false, undefined, jetty, BED),
      you = { x: 0, z: 0.7, floor: 0 };
    r.update(you, 0, DT);
    const c = camera.position,
      k = (1 - you.z) / (c.z - you.z);
    expect(c.y * k - 0.4).toBeGreaterThan(0.05); // the line from the camera to the surface at you clears the edge
  });

  it("holds still with the jetty's near edge at the camera's reach, still sees you over it, and stays out of it", () => {
    // swimming in 1.6 m, the camera looking almost level: its reach, 6.2 m out, crosses the edge as you swim
    for (let pitch = 0.06; pitch <= 0.141; pitch += 0.02)
      for (let z = -5.4; z <= -4.9; z += 0.002) {
        const { r, camera, view } = rig(true, false, undefined, jetty, -1.6),
          you = { x: 0, z, floor: 0 };
        view.camPitch = pitch;
        r.update(you, 0, DT);
        const first = camera.position.clone();
        for (let i = 0; i < 4; i++) {
          r.update(you, 0, DT);
          expect(camera.position.distanceTo(first)).toBeLessThan(0.001);
        }
        const c = camera.position;
        if (c.z > 1) expect(c.y * ((1 - z) / (c.z - z))).toBeGreaterThan(0.4); // beyond the edge: the line to the surface at you clears it
        if (c.z >= 1) expect(c.y).toBeGreaterThan(0.4); // over the planks, never in them
      }
  });

  it('settles, eased, at every distance from the jetty, seeing you over it and staying out of it', () => {
    // from 0.15 m out: closer, seeing over the edge takes more than the camera's steepest, 1.25 rad
    for (let pitch = 0.06; pitch <= 0.5; pitch += 0.11)
      for (let z = -6; z <= 0.85; z += 0.023) {
        const { r, camera, view } = rig(false, false, undefined, jetty, -1.6),
          you = { x: 0, z, floor: 0 };
        view.camPitch = pitch;
        for (let t = 0; t < 2; t += DT) r.update(you, 0, DT);
        const settled = camera.position.clone();
        r.update(you, 0, DT);
        expect(camera.position.distanceTo(settled)).toBeLessThan(0.001);
        const c = camera.position;
        if (c.z > 1) expect(c.y * ((1 - z) / (c.z - z))).toBeGreaterThan(0.4);
        if (c.z >= 1) expect(c.y).toBeGreaterThan(0.4);
      }
  });

  it("doesn't tilt up into a diving tower standing over the camera", () => {
    // its 3 m platform over the camera's spot, 6 m behind you: tilted, the camera would rise through its boards
    const tower = (_x: number, z: number) => (z > 4 && z < 9 ? 3 : -Infinity);
    for (const calm of [true, false]) {
      const { r, camera } = rig(calm, false, undefined, jetty, BED, tower),
        plain = rig(calm, false, undefined, undefined, BED),
        you = { x: 0, z: 0.7, floor: 0 };
      for (let t = 0; t < 1.5; t += DT) {
        r.update(you, 0, DT);
        plain.r.update(you, 0, DT);
      }
      expect(camera.position.distanceTo(plain.camera.position)).toBeLessThan(1e-9);
    }
  });

  it('is there at once over a jetty for players who prefer less motion', () => {
    const { r, camera } = rig(true, false, undefined, jetty, BED),
      you = { x: 0, z: 0.7, floor: 0 };
    r.update(you, 0, DT);
    expect(overEdge(camera, you)).toBeGreaterThan(0.05);
  });

  it('stands exactly where it would without the jetty when no deck is between it and you', () => {
    const a = rig(false, false, undefined, jetty, BED),
      b = rig(false, false, undefined, undefined, BED);
    a.view.camYaw = b.view.camYaw = Math.PI; // the camera north of you, the jetty behind you
    const you = { x: 0, z: 0.7, floor: 0 };
    for (let t = 0; t < 1; t += DT) {
      a.r.update(you, 0, DT);
      b.r.update(you, 0, DT);
    }
    expect(a.camera.position.toArray()).toEqual(b.camera.position.toArray());
  });

  it('looks above level on foot, staying over the ground, with your head still in the picture', () => {
    const { r, camera, view } = rig();
    camera.aspect = 16 / 9;
    camera.updateProjectionMatrix();
    view.camPitch = CAM_PITCH_UP_MIN_RAD;
    r.update({ x: 0, z: 0, floor: 0 }, 0, DT);
    camera.updateMatrixWorld();
    const ahead = camera.getWorldDirection(new THREE.Vector3());
    expect(Math.asin(ahead.y)).toBeGreaterThan(0.45); // the middle of the picture well above level
    expect(camera.position.y).toBeGreaterThanOrEqual(0.8); // not under the ground
    const head = new THREE.Vector3(0, 1.75, 0).project(camera);
    expect(head.y).toBeGreaterThan(-1); // on the screen, at its bottom
    expect(head.y).toBeLessThan(-0.5);
  });

  it('looking up zoomed out, comes down no further below its level height than it does close in', () => {
    const { r, camera, view } = rig();
    r.zoom(10); // all the way out
    view.camPitch = CAM_PITCH_UP_MIN_RAD;
    r.update({ x: 0, z: 0, floor: 0 }, 0, DT);
    expect(camera.position.y).toBeGreaterThanOrEqual(1.5 - 0.45 - 1e-6); // its level height, less LOOK_UP_DROP_M
  });

  it('looking up in water, stays over its surface behind you', () => {
    // wading 1 m deep, the jetty ahead of you and the camera behind, to the north
    const { r, camera, view } = rig(true, false, undefined, jetty, -1);
    view.camYaw = Math.PI;
    view.camPitch = CAM_PITCH_UP_MIN_RAD;
    r.update({ x: 0, z: 0, floor: 0 }, 0, DT);
    expect(camera.position.z).toBeLessThan(0);
    expect(camera.position.y).toBeGreaterThanOrEqual(0.3 - 1e-6); // EYE_ABOVE_WATER_M over the surface, at 0
  });

  it('keeps the look above level in the character builder, where the camera has no stop below it', () => {
    const { r, view, camY } = rig(true, true);
    view.camPitch = CAM_PITCH_UP_MIN_RAD;
    r.update({ x: 0, z: 0, floor: 0 }, 0, DT);
    expect(view.camPitch).toBe(CAM_PITCH_MIN_RAD);
    expect(camY()).toBeGreaterThan(1.5); // over your head, not under your chin
  });

  it('stands where it did before at a pitch the look had before, and tilts no further than the look asks', () => {
    const { r, camera, view } = rig();
    view.camPitch = CAM_PITCH_MIN_RAD;
    r.update({ x: 0, z: 0, floor: 0 }, 0, DT);
    const dist = Math.hypot(camera.position.x, camera.position.z);
    expect(dist).toBeCloseTo(6.2 * Math.cos(CAM_PITCH_MIN_RAD), 5);
    expect(camera.position.y).toBeCloseTo(1.5 + 6.2 * Math.sin(CAM_PITCH_MIN_RAD), 5);
    // a little above level, the camera only comes down its arc, and in a little; it turns up about itself past that
    view.camPitch = -0.05;
    r.update({ x: 0, z: 0, floor: 0 }, 0, DT);
    camera.updateMatrixWorld();
    expect(camera.getWorldDirection(new THREE.Vector3()).y).toBeLessThan(0.05);
  });

  it('eases up to what you stand on, rather than jumping up in one frame (#451)', () => {
    const { r, camY } = rig(),
      you = { x: 0, z: 0, floor: 0 };
    r.update(you, 0, DT);
    const ground = camY();
    you.floor = 1.54; // up on a car's roof
    r.update(you, 0, DT);
    expect(camY() - ground).toBeGreaterThan(0);
    expect(camY() - ground).toBeLessThan(0.2); // not the whole 1.54 m at once
    for (let t = 0; t < 1; t += DT) r.update(you, 0, DT);
    expect(camY() - ground).toBeCloseTo(1.54, 1);
  });

  it('eases back down when you step off, the same at any frame rate', () => {
    for (const dt of [1 / 30, 1 / 144]) {
      const { r, camY } = rig(),
        you = { x: 0, z: 0, floor: 1.54 };
      for (let t = 0; t < 2; t += dt) r.update(you, 0, dt);
      const up = camY();
      you.floor = 0;
      for (let t = 0; t < 0.2; t += dt) r.update(you, 0, dt);
      expect(up - camY()).toBeGreaterThan(0.4); // well on its way down after 0.2 s
      expect(up - camY()).toBeLessThan(1.2); // but not there yet
    }
  });

  it("comes down under a petrol station's roof with you, and back up once you are out (#798)", () => {
    const { r, camera, game, camY } = rig(true, false, (_x, z) => (Math.abs(z) < 5 ? 4.7 : Infinity)),
      settle = (z: number) => {
        for (let t = 0; t < 1; t += DT) r.update({ x: 0, z }, 0, DT);
        return camY();
      };
    camera.position.set(0, 0, 0);
    game.started = true;
    r.zoom(2);
    const open = settle(100);
    expect(open).toBeGreaterThan(4.7);
    expect(settle(0)).toBeLessThanOrEqual(4.21);
    expect(settle(-8)).toBeLessThanOrEqual(4.21); // the roof is between you and the camera
    expect(settle(100)).toBeCloseTo(open, 1);
  });

  it('lifts with a share of a hop, and none for players who prefer less motion', () => {
    const hopPeak = (calm: boolean) => {
      const { r, camY } = rig(calm),
        you = { x: 0, z: 0, floor: 0, y: 0 };
      r.update(you, 0, DT);
      const ground = camY();
      let most = 0;
      for (let t = 0; t < 0.65; t += DT) {
        you.y = 5.2 * t - 8 * t * t; // a hop: 0.85 m high, 0.65 s long
        r.update(you, 0, DT);
        most = Math.max(most, camY() - ground);
      }
      return most;
    };
    const lift = hopPeak(false);
    expect(lift).toBeGreaterThan(0.05);
    expect(lift).toBeLessThan(0.3 * 0.85); // a share of the 0.85 m hop, eased, so less than the share itself
    expect(hopPeak(true)).toBe(0);
  });

  it('follows you up when you are high above what you stand on, so a hover or a run up a wall stays in the picture (#1531)', () => {
    for (const calm of [false, true]) {
      const { r, camY } = rig(calm),
        you = { x: 0, z: 0, floor: 0, y: 0 };
      r.update(you, 0, DT);
      const ground = camY();
      you.y = 7; // up a wall, or hovering
      for (let t = 0; t < 1.5; t += DT) r.update(you, 0, DT);
      // all of the height above 1.2 m, and a share of the first 1.2 m but with less motion asked for
      expect(camY() - ground).toBeCloseTo(7 - 1.2 + (calm ? 0 : 0.3 * 1.2), 1);
    }
  });

  it('is under a roof as soon as it is in below it, however fast you came, never inside the roof', () => {
    const { r, camera, camY } = rig(true, false, (_x, z) => (Math.abs(z) < 20 ? 4.7 : Infinity)),
      you = { x: 0, z: 100, floor: 0 };
    r.zoom(2);
    for (let t = 0; t < 1; t += DT) r.update(you, 0, DT);
    expect(camY()).toBeGreaterThan(4.7);
    you.z = 0;
    r.update(you, 0, DT);
    expect(Math.abs(camera.position.z)).toBeLessThan(20);
    expect(camY()).toBeLessThan(4.7);
  });

  it('comes in close while the character builder is open, and aims at your face zoomed in, your middle zoomed out', () => {
    const offAt = (posing: boolean) => {
      const { r, camera } = rig(true, posing);
      r.update({ x: 0, z: 0 }, 0, DT);
      return Math.hypot(camera.position.x, camera.position.z);
    };
    expect(offAt(true)).toBeLessThan(offAt(false) / 1.5);
    const aimY = (zoom: number) => {
      const { r, camera } = rig(true, true);
      r.zoom(zoom);
      r.update({ x: 0, z: 0 }, 0, DT);
      const ahead = camera.getWorldDirection(new THREE.Vector3()),
        off = Math.hypot(camera.position.x, camera.position.z);
      return camera.position.y + (ahead.y / Math.hypot(ahead.x, ahead.z)) * off; // where the view's line passes over you
    };
    expect(aimY(0.1)).toBeCloseTo(1.6, 1); // zoomed all the way in
    expect(aimY(10)).toBeCloseTo(1, 1); // and all the way out
  });

  it('hands an eye placed after it (first person) the same lift: a roof eased, a share of a hop, none with less motion', () => {
    for (const calm of [false, true]) {
      const { r, camY } = rig(calm),
        you = { x: 0, z: 0, floor: 0, y: 0 };
      r.update(you, 0, DT);
      const ground = camY();
      you.floor = you.y = 1.54; // up on a car's roof
      r.update(you, 0, DT);
      expect(r.lift).toBeCloseTo(camY() - ground); // the same as the camera, not the whole 1.54 m at once
      expect(r.lift).toBeLessThan(0.2);
      for (let t = 0; t < 2; t += DT) r.update(you, 0, DT);
      you.y = 1.54 + 0.85; // at a hop's top
      r.update(you, 0, DT);
      if (calm) expect(r.lift).toBeCloseTo(1.54);
      else expect(r.lift).toBeGreaterThan(1.54 + 0.01);
      expect(r.lift).toBeLessThan(1.54 + 0.3 * 0.85);
    }
  });

  describe('view angle', () => {
    // a Volvo-like car at speed `v` (m/s), top speed 45
    const car = (v: number) =>
      ({ v, h: 0, slip: 0, type: 'volvo', mods: {}, limiterOff: false, T: { max: 45 } }) as never;
    const settle = (r: CameraRig, seconds = 5) => {
      for (let t = 0; t < seconds; t += DT) r.update({ x: 0, z: 0, floor: 0 }, 0, DT);
    };

    it('is the base on foot and at rest, and about 70° at top speed, forward or in reverse', () => {
      const { r, game, camera } = rig(false);
      settle(r);
      expect(camera.fov).toBe(CAMERA_FOV_DEG);
      game.inCar = true;
      game.pcar = car(0);
      settle(r);
      expect(camera.fov).toBeCloseTo(CAMERA_FOV_DEG, 3);
      game.pcar = car(45);
      settle(r);
      expect(camera.fov).toBeCloseTo(CAMERA_FOV_DEG + 12, 1);
      game.pcar = car(-45);
      settle(r);
      expect(camera.fov).toBeCloseTo(CAMERA_FOV_DEG + 12, 1);
    });

    it('measures against the real top speed, an engine upgrade included', () => {
      const { r, game, camera } = rig(false);
      game.inCar = true;
      game.pcar = { ...(car(45) as object), mods: { engine: true } } as never;
      settle(r);
      expect(camera.fov).toBeLessThan(CAMERA_FOV_DEG + 12 - 1); // 45 m/s is short of a tuned car's top speed
    });

    it('eases back when you get out at speed, rather than snapping', () => {
      const { r, game, camera } = rig(false);
      game.inCar = true;
      game.pcar = car(45);
      settle(r);
      game.inCar = false;
      game.pcar = null;
      r.update({ x: 0, z: 0, floor: 0 }, 0, DT);
      expect(camera.fov).toBeGreaterThan(CAMERA_FOV_DEG + 10);
      settle(r);
      expect(camera.fov).toBeCloseTo(CAMERA_FOV_DEG, 1);
    });

    it('stays at the base with reduced motion', () => {
      const { r, game, camera } = rig(true);
      game.inCar = true;
      game.pcar = car(45);
      settle(r);
      expect(camera.fov).toBe(CAMERA_FOV_DEG);
    });
  });
});
