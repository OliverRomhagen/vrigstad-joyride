// The beat of a bass box you can see (#704): a player with the sound off still sees where the music is. On every kick of
// its piece a green ring grows out of the box's speakers, always facing the camera, gone before the next; the loop's
// first kick a bigger one, so the beat coming back after the breath lands. Never more than three a second, whatever the
// piece's tempo (the flash limit). The cones pump out and ease back. With less motion asked for, a ring shows once a bar
// only, at one size, and fades; the cones stand still. Rings are a pool
// of three, see-through, so the ink pass leaves them alone; only a box near enough is drawn. The muzzle of the bass cannon
// (#2136) will be a stronger kick of the same rings.
import * as THREE from 'three';
import { EPA_GREEN } from '#game/cast/epa-gang';
import { notesBetween, type Piece } from '#game/sim/sounds/music';
import { col } from '#world/three-legacy';
import { bassBoxCones } from './car-parts/bass-box';

/** a box farther than this from the camera (m) shows no rings, and its cones don't pump */
export const BEAT_SEEN_M = 120;
const RINGS = 3; // at 150 bpm a ring lives 0.35 s of a beat's 0.4: one at a time, and room for a late frame
const RING_S = 0.35;
const RING_FROM_M = 0.3; // its width as it comes and as it goes
const RING_TO_M = 1.8;
const RING_LOOP_START = 1.4; // the loop's first kick, after the breath, × the ring's size
const RING_OPACITY = 0.7; // subtle first
const RING_INNER = 0.82; // the hole, as a share of the ring's radius
/** rings come at least this far apart (s): under three a second, the flash limit (WCAG 2.3.1) */
const RING_GAP_S = 0.34;
const CALM_RING_M = 1;
const CALM_RING_S = 0.5;
const PUMP = 0.25; // the cones push out by this share of their depth on a kick…
const PUMP_OUT_S = 0.03; // …this fast, and ease back over PUMP_BACK_S
const PUMP_BACK_S = 0.2;
const TOWARDS_CAMERA_M = 0.3; // a ring stands this far in front of the speakers, so the cabinet doesn't hide half of it

/** One box to show the beat of: the car's model, and the beat its music has got to (null while it has none). */
export interface BeatBox {
  readonly mesh: THREE.Object3D;
  readonly beat: number | null;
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

interface Ring {
  mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  /** how long it has shown (s); past its life it is hidden */
  ageS: number;
  size: number;
  box: THREE.Object3D;
}

/** What it keeps of a box between frames: the beat it was at, and how long since its last kick and ring. */
interface Seen {
  lastBeat: number | null;
  sinceKickS: number;
  sinceRingS: number;
}

const _at = new THREE.Vector3();
const _toCamera = new THREE.Vector3();
const GREEN = col(EPA_GREEN);
const ease = (u: number) => 1 - (1 - u) ** 3;

export class BassBoxBeat {
  private readonly rings: Ring[] = [];
  private readonly seen = new WeakMap<THREE.Object3D, Seen>();
  /** the kicks' beats within one loop of the piece, in order */
  private readonly kicks: number[];
  private readonly loopBeats: number;
  private readonly secondsPerBeat: number;
  private next = 0;
  // the box and beat the kicks of this frame are for (onKick): fields, so the callback is made once
  private kickBox: THREE.Object3D | null = null;
  private kickSeen: Seen | null = null;
  private kickNow = 0;

  constructor(private readonly deps: BassBoxBeatDeps) {
    const { piece } = deps;
    this.loopBeats = piece.loopBars * piece.beatsPerBar;
    this.secondsPerBeat = 60 / piece.bpm;
    this.kicks = notesBetween(piece, 0, this.loopBeats)
      .filter(n => n.voice === deps.kickVoice)
      .map(n => n.startBeat);
    const geo = new THREE.RingGeometry(RING_INNER, 1, deps.coarse ? 24 : 32);
    for (let i = 0; i < RINGS; i++) {
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          color: GREEN.clone(),
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          toneMapped: false, // as the game's other effects: its green as written
          fog: false,
        }),
      );
      mesh.visible = false;
      mesh.frustumCulled = false; // it moves every frame, and is only drawn near
      mesh.renderOrder = 2;
      deps.scene.add(mesh);
      this.rings.push({ mesh, ageS: Infinity, size: 0, box: mesh });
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
      // a box coming into view, or back after a stall, shows the kicks from now: none it missed
      if (!near || beat === null || seen.lastBeat === null || beat < seen.lastBeat || beat - seen.lastBeat > 1) {
        seen.lastBeat = near ? beat : null;
      } else {
        this.kickBox = box.mesh;
        this.kickSeen = seen;
        this.kickNow = beat;
        this.kicksBetween(seen.lastBeat, beat);
        seen.lastBeat = beat;
      }
      const cones = bassBoxCones(box.mesh);
      if (cones) cones.scale.z = calmMotion.matches || !near ? 1 : 1 + PUMP * pump(seen.sinceKickS);
    }
    for (const ring of this.rings) this.moveRing(ring, dt);
  }

  // calls `kick` for each kick in (from, to], beats counted from the piece's start, with whether it is a bar's first and
  // the loop's first (on its first beat, a kick played a little behind the grid included)
  private kicksBetween(from: number, to: number) {
    const { kicks, loopBeats } = this;
    const { beatsPerBar } = this.deps.piece;
    for (let repeat = Math.floor(from / loopBeats); repeat * loopBeats <= to; repeat++)
      for (const k of kicks) {
        const beat = repeat * loopBeats + k;
        if (beat > from && beat <= to) this.onKick(beat, k % beatsPerBar < 1, k < 1);
      }
  }

  // one kick of the box this frame is for: the cones pump from it, and a ring fires unless one did too lately
  private onKick(kickBeat: number, barStart: boolean, loopStart: boolean) {
    const seen = this.kickSeen;
    if (!seen || !this.kickBox) return;
    seen.sinceKickS = (this.kickNow - kickBeat) * this.secondsPerBeat;
    if (this.deps.calmMotion.matches ? !barStart : seen.sinceRingS - seen.sinceKickS < RING_GAP_S) return;
    seen.sinceRingS = seen.sinceKickS;
    this.fire(this.kickBox, seen.sinceKickS, loopStart ? RING_LOOP_START : 1);
  }

  private fire(box: THREE.Object3D, ageS: number, size: number) {
    const ring = this.rings[this.next];
    this.next = (this.next + 1) % this.rings.length;
    ring.box = box;
    ring.ageS = ageS;
    ring.size = size;
  }

  private moveRing(ring: Ring, dt: number) {
    const { mesh } = ring;
    const calm = this.deps.calmMotion.matches;
    const lifeS = calm ? CALM_RING_S : RING_S;
    ring.ageS += dt;
    const u = ring.ageS / lifeS;
    mesh.visible = u >= 0 && u < 1;
    if (!mesh.visible) return;
    const { camera } = this.deps;
    (bassBoxCones(ring.box) ?? ring.box).getWorldPosition(mesh.position);
    mesh.position.addScaledVector(_toCamera.subVectors(camera.position, mesh.position).normalize(), TOWARDS_CAMERA_M);
    mesh.quaternion.copy(camera.quaternion);
    const widthM = calm ? CALM_RING_M : RING_FROM_M + (RING_TO_M - RING_FROM_M) * ease(u);
    mesh.scale.setScalar((widthM / 2) * ring.size);
    mesh.material.opacity = RING_OPACITY * (1 - u);
  }

  private seenOf(mesh: THREE.Object3D): Seen {
    let seen = this.seen.get(mesh);
    if (!seen) {
      seen = { lastBeat: null, sinceKickS: Infinity, sinceRingS: Infinity };
      this.seen.set(mesh, seen);
    }
    return seen;
  }
}

/** How far out the cones are, 0 to 1, `s` after a kick: out fast, back slower. */
export function pump(s: number): number {
  if (s < 0 || s >= PUMP_OUT_S + PUMP_BACK_S) return 0;
  if (s < PUMP_OUT_S) return s / PUMP_OUT_S;
  return 1 - ease((s - PUMP_OUT_S) / PUMP_BACK_S);
}
