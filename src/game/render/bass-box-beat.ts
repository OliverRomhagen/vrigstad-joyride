// The beat of a bass box you can see (#704): a player with the sound off still sees where the music is. On every kick of
// its piece a ring grows out of the box's speakers, white for the beat and green after, always facing the camera, gone
// before the next; the loop's first kick a bigger one, so the beat coming back after the breath lands. The cones pump out
// and ease back. With less motion asked for, the ring only fades at one size and the cones stand still. Rings are a pool
// of three, see-through, so the ink pass leaves them alone; only a box near enough is drawn. The muzzle of the bass cannon
// (#2136) will be a stronger kick of the same rings.
import * as THREE from 'three';
import { EPA_GREEN } from '#game/cast/epa-gang';
import { notesBetween, type Piece } from '#game/sim/sounds/music';
import { col } from '#world/three-legacy';
import { CONES_NODE } from './car-parts/bass-box';

/** a box farther than this from the camera (m) shows no rings, and its cones don't pump */
export const BEAT_SEEN_M = 120;
const RINGS = 3; // at 150 bpm a ring lives 0.35 s of a beat's 0.4: one at a time, and room for a late frame
const RING_S = 0.35;
const RING_FROM_M = 0.3; // its width as it comes and as it goes
const RING_TO_M = 1.8;
const RING_LOOP_START = 1.4; // the loop's first kick, after the breath, × the ring's size
const RING_WHITE_S = 0.06; // white for the beat, then green
const RING_OPACITY = 0.7; // subtle first
const RING_INNER = 0.82; // the hole, as a share of the ring's radius
const CALM_RING_M = 1;
const CALM_RING_S = 0.25;
const PUMP = 0.25; // the cones push out by this share of their depth on a kick…
const PUMP_OUT_S = 0.03; // …this fast, and ease back over PUMP_BACK_S
const PUMP_BACK_S = 0.2;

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

/** What it keeps of a box between frames: its cones, the beat it was at, and how long since its last kick. */
interface Seen {
  cones: THREE.Object3D | null;
  lastBeat: number | null;
  sinceKickS: number;
}

const _at = new THREE.Vector3();
const WHITE = col('#ffffff');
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
      // a box coming into view, or back after a stall, shows the kicks from now: none it missed
      if (!near || beat === null || seen.lastBeat === null || beat < seen.lastBeat || beat - seen.lastBeat > 1) {
        seen.lastBeat = near ? beat : null;
      } else {
        this.kicksBetween(seen.lastBeat, beat, (kickBeat, loopStart) => {
          seen.sinceKickS = (beat - kickBeat) * this.secondsPerBeat;
          this.fire(box.mesh, seen.sinceKickS, loopStart ? RING_LOOP_START : 1);
        });
        seen.lastBeat = beat;
      }
      if (seen.cones) seen.cones.scale.z = calmMotion.matches || !near ? 1 : 1 + PUMP * pump(seen.sinceKickS);
    }
    for (const ring of this.rings) this.moveRing(ring, dt);
  }

  // calls `kick` for each kick in (from, to], beats counted from the piece's start, with whether it is the loop's first
  // (on its first beat, a kick played a little behind the grid included)
  private kicksBetween(from: number, to: number, kick: (beat: number, loopStart: boolean) => void) {
    const { kicks, loopBeats } = this;
    for (let repeat = Math.floor(from / loopBeats); repeat * loopBeats <= to; repeat++)
      for (const k of kicks) {
        const beat = repeat * loopBeats + k;
        if (beat > from && beat <= to) kick(beat, k < 1);
      }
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
    const seen = this.seen.get(ring.box);
    (seen?.cones ?? ring.box).getWorldPosition(mesh.position);
    mesh.quaternion.copy(this.deps.camera.quaternion);
    const widthM = calm ? CALM_RING_M : RING_FROM_M + (RING_TO_M - RING_FROM_M) * ease(u);
    mesh.scale.setScalar((widthM / 2) * ring.size);
    mesh.material.color.lerpColors(WHITE, GREEN, Math.min(1, ring.ageS / RING_WHITE_S));
    mesh.material.opacity = RING_OPACITY * (1 - u);
  }

  private seenOf(mesh: THREE.Object3D): Seen {
    let seen = this.seen.get(mesh);
    if (!seen) {
      seen = { cones: null, lastBeat: null, sinceKickS: Infinity };
      this.seen.set(mesh, seen);
    }
    // the box is drawn once the model has loaded and the part applied: looked for until it is there
    seen.cones ??= mesh.getObjectByName(CONES_NODE) ?? null;
    return seen;
  }
}

/** How far out the cones are, 0 to 1, `s` after a kick: out fast, back slower. */
export function pump(s: number): number {
  if (s < 0 || s >= PUMP_OUT_S + PUMP_BACK_S) return 0;
  if (s < PUMP_OUT_S) return s / PUMP_OUT_S;
  return 1 - ease((s - PUMP_OUT_S) / PUMP_BACK_S);
}
