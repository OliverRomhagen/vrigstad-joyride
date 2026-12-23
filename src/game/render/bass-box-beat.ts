// The beat of a bass box you can see (#704): a player with the sound off still sees where the music is. On every kick of
// its piece a wave train of green rings flies out of the box's speakers the way they face, as sound is drawn, gone
// before the next; the loop's first kick a bigger one, so the beat coming back after the breath lands. With each ring a fan of rays shoots out the
// way the speakers face, back off the load bed, so the music has a direction as well as a place. Never more than three kicks
// shown a second, whatever the piece's tempo (the flash limit), each ring fading in rather than popping on. The cones pump out and ease back. With less motion asked for, one
// still ring shows once a bar only, facing the camera, at one size, and fades; the cones stand still and no rays fly. Rings are a pool of three,
// see-through, so the ink pass leaves them alone; only a box near enough is drawn. Manned as the bass cannon (#2136),
// its rings and rays are its muzzle, bigger (ARMED_SIZE), and its turret turns to the car's `turretYaw`, the rays with it. Drawn as a comic draws them: flat green, solid, in a thick ink line.
// It settles as you listen: past SETTLE_FROM_S near a box playing, its rings thin to every other beat, then to a bar's
// first, fainter and smaller, the rays and the pump with them, so a box you hang around doesn't keep shouting. The
// drop always shows, and a cannon firing at you never settles: there the rings warn of the blast.
import * as THREE from 'three';
import { EPA_GREEN } from '#game/cast/epa-gang';
import { eachKick, type KickTrack, kickTrack } from '#game/sim/bass-cannon';
import type { Piece } from '#game/sim/sounds/music';
import { col } from '#world/three-legacy';
import { bassBoxCones, bassBoxTurret } from './car-parts/bass-box';
import { disposeTrees } from './dispose-tree';
import { INK_COLOR } from './ink-flag';

/** a box farther than this from the camera (m) shows no rings, and its cones don't pump */
export const BEAT_SEEN_M = 120;
const RINGS = 3; // at 150 bpm a ring lives 0.35 s of a beat's 0.4: one at a time, and room for a late frame
const RING_S = 0.35;
const RING_FROM_M = 0.3; // its width as it comes and as it goes
const RING_TO_M = 1.8;
const RING_LOOP_START = 1.4; // the loop's first kick, after the breath, × the ring's size
const ARMED_SIZE = 1.5; // a manned cannon's rings and rays, × their size: its blast reaches far past the music's
const RING_OPACITY = 0.7; // flat and solid, as a comic draws it: it holds, then fades (holdThenFade)
const RING_INNER = 0.82; // the hole, as a share of the ring's radius
// the comic look: every ring and ray is drawn in the ink's colour behind, a little bigger, so it has an outline
const RING_INK = 0.09; // the outline's width either side of a ring, as a share of its radius
const RAY_INK = 2; // a ray's outline is this many times as wide as its green…
const RAY_INK_LONG = 0.12; // …and this share of its length longer at each end
/** rings come at least this far apart (s): under three a second, the flash limit (WCAG 2.3.1) */
const RING_GAP_S = 0.34;
const CALM_RING_M = 1;
const CALM_RING_S = 0.5;
const PUMP = 0.25; // the cones push out by this share of their depth on a kick…
const PUMP_OUT_S = 0.03; // …this fast, and ease back over PUMP_BACK_S
const PUMP_BACK_S = 0.2;
const TOWARDS_CAMERA_M = 0.3; // with less motion, its one ring stands this far in front of the speakers, so the cabinet doesn't hide half of it
// a kick is a wave train, as sound is drawn: WAVE_RINGS rings out of the speakers, each WAVE_TRAIL_S after the one
// ahead, flying out the way they face as they grow, the later ones fainter
const WAVE_RINGS = 3;
const WAVE_TRAIL_S = 0.06;
const WAVE_FROM_M = 0.25; // a ring leaves this far out from the speakers, clear of the cabinet…
const WAVE_OUT_M = 1.6; // …and gets this much farther (× its size)
const WAVE_LAST = 0.45; // the train's last ring is this share as solid as its first
const WAVE_IN_S = 0.05; // each ring fades in over this long, so none pops on as a flash
const RAYS = 7; // in each ring's fan (a phone: RAYS_COARSE)
const RAYS_COARSE = 5;
const RAY_FAN_RAD = 0.8; // the fan's width, either side of straight back (rad)
const RAY_FROM_M = 0.35; // where a ray starts, out from the speakers…
const RAY_REACH_M = 2.6; // …and how much farther its head gets
const RAY_LENGTH_M = 1.1; // its streak at the longest, mid-flight
const RAY_WIDTH_M = 0.13; // near; farther off it widens by RAY_WIDTH_PER_M, so it stays a couple of pixels wide
const RAY_WIDTH_PER_M = 0.005; // about 3 px of a 720 px tall view at 60°
const RAY_OPACITY = 0.7; // holding and fading as the ring does
// settling: heard this long near a box (s) it starts, and by SETTLE_TO_S it is settled; away from it, or with its music
// stopped, it winds back SETTLE_BACK times as fast, so a box you come back to is fresh again
const SETTLE_FROM_S = 10;
const SETTLE_TO_S = 45;
const SETTLE_BACK = 3;
const SETTLED_OPACITY = 0.5; // settled, its rings and rays are this share as solid…
const SETTLED_SIZE = 0.75; // …this share of the size…
const SETTLED_PUMP = 0.5; // …and its cones pump this share as far
/** how settled (0 to 1) it thins to rings every other beat, and to a bar's first only, rays and all */
const THIN_EVERY_OTHER = 1 / 3;
const THIN_BAR_ONLY = 2 / 3;
const UP = new THREE.Vector3(0, 1, 0);

/**
 * One box to show the beat of: the car's model, the beat its music has got to (null while it has none), how far its
 * turret is turned (the car's `turretYaw`) and whether it is manned as the cannon.
 */
export interface BeatBox {
  readonly mesh: THREE.Object3D;
  readonly beat: number | null;
  readonly yaw: number;
  readonly armed: boolean;
}

export interface BassBoxBeatDeps {
  scene: THREE.Scene;
  camera: THREE.Camera;
  /** prefers-reduced-motion: reduce */
  calmMotion: { readonly matches: boolean };
  /** the piece every box plays, and the voice of its kick */
  piece: Piece;
  kickVoice: string;
  /** a phone: fewer segments in the ring */
  coarse: boolean;
}

interface WaveRing {
  mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  ink: THREE.MeshBasicMaterial;
}

interface Ring {
  /** the train's first ring */
  mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  /** the rings after it (WAVE_RINGS), in a group of their own */
  trail: WaveRing[];
  /** the ink behind it, the ring's and the rays' outlines */
  ink: THREE.MeshBasicMaterial;
  /** its fan of rays, one instance each, flying while the ring grows */
  rays: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  /** how long it has shown (s); past its life it is hidden */
  ageS: number;
  size: number;
  /** its opacity, as a share of RING_OPACITY and RAY_OPACITY (settling) */
  fade: number;
  /** whether its fan of rays flies */
  withRays: boolean;
  box: THREE.Object3D;
}

/** What it keeps of a box between frames: the beat it was at, and how long since its last kick and ring. */
interface Seen {
  lastBeat: number | null;
  sinceKickS: number;
  sinceRingS: number;
  /** how long it has been heard near (s), wound back away from it: how settled it is (settledness) */
  heardS: number;
}

const _at = new THREE.Vector3();
const _toCamera = new THREE.Vector3();
const _boxTurn = new THREE.Quaternion();
const _dir = new THREE.Vector3();
const _tail = new THREE.Vector3();
const _side = new THREE.Vector3();
const _up = new THREE.Vector3();
const _rayMatrix = new THREE.Matrix4();
const GREEN = col(EPA_GREEN);
const INK = col(INK_COLOR);
const ease = (u: number) => 1 - (1 - u) ** 3;
// solid for the first half of its life, then fading out
const holdThenFade = (u: number) => (u < 0.5 ? 1 : 2 * (1 - u));

/** How settled a box heard near for `heardS` s is: 0 fresh, 1 settled. */
export function settledness(heardS: number): number {
  return Math.min(1, Math.max(0, (heardS - SETTLE_FROM_S) / (SETTLE_TO_S - SETTLE_FROM_S)));
}

export class BassBoxBeat {
  private readonly rings: Ring[] = [];
  private readonly seen = new WeakMap<THREE.Object3D, Seen>();
  /** the piece's kicks */
  private readonly kicks: KickTrack;
  private readonly secondsPerBeat: number;
  private next = 0;
  /** each ray's direction in the car's frame: a fan across the back, every other one tipped up more */
  private readonly rayDirs: THREE.Vector3[] = [];
  private readonly rayGroup = new THREE.Group();
  private readonly trailGroup = new THREE.Group();
  // rings and rays are drawn once, at no opacity, before the first kick, so their shaders are built at the start, not then
  private warmed = false;
  // the box and beat the kicks of this frame are for (onKick): fields, so the callback is made once
  private kickBox: THREE.Object3D | null = null;
  private kickSeen: Seen | null = null;
  private kickArmed = false;
  private kickNow = 0;
  private kickSettled = 0;

  constructor(private readonly deps: BassBoxBeatDeps) {
    const { piece } = deps;
    this.secondsPerBeat = 60 / piece.bpm;
    this.kicks = kickTrack(piece, deps.kickVoice);
    const geo = new THREE.RingGeometry(RING_INNER, 1, deps.coarse ? 24 : 32);
    const rayCount = deps.coarse ? RAYS_COARSE : RAYS;
    for (let i = 0; i < rayCount; i++) {
      const yaw = -RAY_FAN_RAD + (2 * RAY_FAN_RAD * i) / (rayCount - 1);
      const pitch = i % 2 ? 0.45 : 0.12;
      this.rayDirs.push(
        new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)),
      );
    }
    // a unit streak from its tail along +z, flat in x and z (each ray turns its face to the camera): pointed at both
    // ends, widest near its head, as a comic draws a speed line; its ink a bigger one of the same
    const rayGeo = streak(1, 0, 1);
    const rayInkGeo = streak(RAY_INK, -RAY_INK_LONG, 1 + RAY_INK_LONG);
    const ringInkGeo = new THREE.RingGeometry(RING_INNER - RING_INK, 1 + RING_INK, deps.coarse ? 24 : 32);
    this.rayGroup.name = 'bassbox_rays';
    deps.scene.add(this.rayGroup);
    this.trailGroup.name = 'bassbox_waves';
    deps.scene.add(this.trailGroup);
    for (let i = 0; i < RINGS; i++) {
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          color: GREEN.clone(),
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          forceSinglePass: true, // flat: one pass, not a back and a front
          toneMapped: false, // as the game's other effects: its green as written
          fog: false,
        }),
      );
      mesh.material.opacity = 0; // shown, unseen, until the first update has been drawn (warmed)
      mesh.frustumCulled = false; // it moves every frame, and is only drawn near
      mesh.renderOrder = 2;
      deps.scene.add(mesh);
      // one ink for the ring's outline and its rays', drawn first, so the green lies on it
      const ink = new THREE.MeshBasicMaterial({
        color: INK.clone(),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        forceSinglePass: true, // flat: one pass, not a back and a front
        toneMapped: false,
        fog: false,
      });
      const ringInk = new THREE.Mesh(ringInkGeo, ink);
      ringInk.frustumCulled = false;
      ringInk.renderOrder = 1;
      mesh.add(ringInk);
      const fan = new THREE.InstancedMesh(
        rayGeo,
        new THREE.MeshBasicMaterial({
          color: GREEN.clone(),
          transparent: true,
          depthWrite: false,
          opacity: 0, // shown, unseen, until the first update has been drawn (warmed)
          side: THREE.DoubleSide, // its basis turns it to face the camera or away: either way it shows
          forceSinglePass: true, // flat: one pass, not a back and a front
          toneMapped: false,
          fog: false,
        }),
        rayCount,
      );
      fan.frustumCulled = false; // its instances move every frame; the bounds would be stale
      fan.renderOrder = 2;
      const fanInk = new THREE.InstancedMesh(rayInkGeo, ink, rayCount);
      fanInk.instanceMatrix = fan.instanceMatrix; // the same rays, so one update moves both
      fanInk.frustumCulled = false;
      fanInk.renderOrder = 1;
      fan.add(fanInk);
      this.rayGroup.add(fan);
      const trail: WaveRing[] = [];
      for (let j = 1; j < WAVE_RINGS; j++) {
        const green = mesh.material.clone(),
          trailInk = ink.clone(),
          ringJ = new THREE.Mesh(geo, green),
          inkJ = new THREE.Mesh(ringInkGeo, trailInk);
        ringJ.frustumCulled = inkJ.frustumCulled = false;
        ringJ.renderOrder = 2;
        inkJ.renderOrder = 1;
        ringJ.add(inkJ);
        this.trailGroup.add(ringJ);
        trail.push({ mesh: ringJ, ink: trailInk });
      }
      this.rings.push({ mesh, trail, ink, rays: fan, ageS: Infinity, size: 0, fade: 1, withRays: true, box: mesh });
    }
  }

  /** Once a frame, `dt` the frame's time (s): each box's kicks since the last frame, and the rings and cones moved on. */
  update(boxes: readonly BeatBox[], dt: number) {
    const { camera, calmMotion } = this.deps;
    for (const box of boxes) {
      const seen = this.seenOf(box.mesh);
      box.mesh.getWorldPosition(_at);
      const near = _at.distanceTo(camera.position) < BEAT_SEEN_M;
      const beat = box.beat;
      seen.sinceKickS += dt;
      seen.sinceRingS += dt;
      seen.heardS = near && beat !== null ? seen.heardS + dt : Math.max(0, seen.heardS - dt * SETTLE_BACK);
      const settled = box.armed ? 0 : settledness(seen.heardS);
      // a box coming into view, or back after a stall, shows the kicks from now: none it missed
      if (!near || beat === null || seen.lastBeat === null || beat < seen.lastBeat || beat - seen.lastBeat > 1) {
        seen.lastBeat = near ? beat : null;
      } else {
        this.kickBox = box.mesh;
        this.kickSeen = seen;
        this.kickArmed = box.armed;
        this.kickNow = beat;
        this.kickSettled = settled;
        eachKick(this.kicks, seen.lastBeat, beat, this.onKick);
        seen.lastBeat = beat;
      }
      const turret = bassBoxTurret(box.mesh);
      if (turret) turret.rotation.y = box.yaw;
      const cones = bassBoxCones(box.mesh);
      if (cones)
        cones.scale.z =
          calmMotion.matches || !near ? 1 : 1 + PUMP * (1 - (1 - SETTLED_PUMP) * settled) * pump(seen.sinceKickS);
    }
    for (const ring of this.rings) this.moveRing(ring, dt);
    this.warmed = true;
  }

  // one kick of the box this frame is for: the cones pump from it, and a ring fires unless one did too lately
  /** Takes its rings and rays out of the scene and frees their geometries and materials. */
  dispose() {
    disposeTrees([...this.rings.map(r => r.mesh), this.rayGroup, this.trailGroup]);
  }

  private readonly onKick = (kickBeat: number, loopStart: boolean, barStart: boolean) => {
    const seen = this.kickSeen;
    if (!seen || !this.kickBox) return;
    seen.sinceKickS = (this.kickNow - kickBeat) * this.secondsPerBeat;
    if (this.deps.calmMotion.matches ? !barStart : seen.sinceRingS - seen.sinceKickS < RING_GAP_S) return;
    // settling thins the rings out, never the drop
    const settled = this.kickSettled,
      marked = loopStart || barStart;
    if (!marked && (settled >= THIN_BAR_ONLY || (settled >= THIN_EVERY_OTHER && Math.floor(kickBeat) % 2))) return;
    seen.sinceRingS = seen.sinceKickS;
    const size = (loopStart ? RING_LOOP_START : 1) * (this.kickArmed ? ARMED_SIZE : 1);
    this.fire(
      this.kickBox,
      seen.sinceKickS,
      size * (1 - (1 - SETTLED_SIZE) * settled),
      1 - (1 - SETTLED_OPACITY) * settled,
      marked || settled < THIN_EVERY_OTHER,
    );
  };

  private fire(box: THREE.Object3D, ageS: number, size: number, fade: number, withRays: boolean) {
    const ring = this.rings[this.next];
    this.next = (this.next + 1) % this.rings.length;
    ring.box = box;
    ring.ageS = ageS;
    ring.size = size;
    ring.fade = fade;
    ring.withRays = withRays;
  }

  private moveRing(ring: Ring, dt: number) {
    const { mesh } = ring;
    const calm = this.deps.calmMotion.matches;
    const lifeS = calm ? CALM_RING_S : RING_S;
    ring.ageS += dt;
    const u = ring.ageS / lifeS;
    const showing = u >= 0 && u < 1;
    // until it has been drawn once, it stays shown at no opacity
    mesh.visible = showing || !this.warmed;
    ring.rays.visible = (showing && !calm && ring.withRays) || !this.warmed;
    const from = bassBoxCones(ring.box) ?? ring.box;
    for (let j = 0; j < ring.trail.length; j++) {
      const w = ring.trail[j],
        uj = (ring.ageS - (j + 1) * WAVE_TRAIL_S) / lifeS;
      w.mesh.visible = (!calm && uj >= 0 && uj < 1) || !this.warmed;
      if (w.mesh.visible && this.warmed) this.moveWave(w, ring, from, uj, j + 1);
    }
    if (!showing) return;
    if (ring.rays.visible) this.moveRays(ring, from, u);
    if (calm) {
      // one ring, still, facing the camera
      const { camera } = this.deps;
      from.getWorldPosition(mesh.position);
      mesh.position.addScaledVector(_toCamera.subVectors(camera.position, mesh.position).normalize(), TOWARDS_CAMERA_M);
      mesh.quaternion.copy(camera.quaternion);
      mesh.scale.setScalar((CALM_RING_M / 2) * ring.size);
      mesh.material.opacity = RING_OPACITY * ring.fade * holdThenFade(u);
      ring.ink.opacity = mesh.material.opacity;
    } else this.moveWave(ring, ring, from, u, 0);
  }

  // the `j`th ring of a kick's wave train, `u` of the way through its life: out from the speakers the way they face,
  // facing that way too, growing as it goes
  private moveWave(w: WaveRing, ring: Ring, from: THREE.Object3D, u: number, j: number) {
    const { mesh } = w;
    from.getWorldPosition(mesh.position);
    from.getWorldQuaternion(mesh.quaternion);
    _dir.set(0, 0, 1).applyQuaternion(mesh.quaternion);
    mesh.position.addScaledVector(_dir, WAVE_FROM_M + WAVE_OUT_M * ring.size * ease(u));
    const widthM = RING_FROM_M + (RING_TO_M - RING_FROM_M) * ease(u);
    mesh.scale.setScalar((widthM / 2) * ring.size);
    w.ink.opacity = mesh.material.opacity =
      RING_OPACITY *
      ring.fade *
      holdThenFade(u) *
      Math.min(1, (u * RING_S) / WAVE_IN_S) *
      (1 - ((1 - WAVE_LAST) * j) / (WAVE_RINGS - 1));
  }

  // the fan flies out the way the speakers face (the cones, which the cannon's turret will turn), each streak's head out
  // fast and its tail after it, longest mid-flight; each one a strip turned to face the camera, wider the farther off
  private moveRays(ring: Ring, from: THREE.Object3D, u: number) {
    const { rays } = ring;
    const { camera } = this.deps;
    from.getWorldPosition(_at);
    from.getWorldQuaternion(_boxTurn);
    const head = RAY_FROM_M + RAY_REACH_M * ring.size * ease(u);
    const length = Math.max(Math.min(head - RAY_FROM_M, RAY_LENGTH_M * ring.size * (1 - u)), 1e-3);
    const width = Math.max(RAY_WIDTH_M, _at.distanceTo(camera.position) * RAY_WIDTH_PER_M);
    for (let i = 0; i < this.rayDirs.length; i++) {
      _dir.copy(this.rayDirs[i]).applyQuaternion(_boxTurn);
      _tail.copy(_at).addScaledVector(_dir, head - length);
      // across the ray and across the line to the camera; looking straight down the ray, across it and up
      _side.crossVectors(_dir, _toCamera.subVectors(camera.position, _tail));
      if (_side.lengthSq() < 1e-8) _side.crossVectors(_dir, UP);
      _side.normalize();
      _up.crossVectors(_dir, _side);
      _rayMatrix.makeBasis(_side.multiplyScalar(width), _up, _dir.multiplyScalar(length)).setPosition(_tail);
      rays.setMatrixAt(i, _rayMatrix);
    }
    rays.instanceMatrix.needsUpdate = true;
    rays.material.opacity = RAY_OPACITY * ring.fade * holdThenFade(u); // as its ink, the ring's: never a dark streak left on its own
  }

  private seenOf(mesh: THREE.Object3D): Seen {
    let seen = this.seen.get(mesh);
    if (!seen) {
      seen = { lastBeat: null, sinceKickS: Infinity, sinceRingS: Infinity, heardS: 0 };
      this.seen.set(mesh, seen);
    }
    return seen;
  }
}

// a streak along +z from `tailZ` to `headZ`, `width` across at its widest, two-thirds of the way along; flat in x and z
function streak(width: number, tailZ: number, headZ: number): THREE.BufferGeometry {
  const mid = tailZ + (headZ - tailZ) * 0.66;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, tailZ, -width / 2, 0, mid, width / 2, 0, mid, 0, 0, headZ], 3),
  );
  geo.setIndex([0, 2, 1, 1, 2, 3]);
  return geo;
}

/** How far out the cones are, 0 to 1, `s` after a kick: out fast, back slower. */
export function pump(s: number): number {
  if (s < 0 || s >= PUMP_OUT_S + PUMP_BACK_S) return 0;
  if (s < PUMP_OUT_S) return s / PUMP_OUT_S;
  return 1 - ease((s - PUMP_OUT_S) / PUMP_BACK_S);
}
