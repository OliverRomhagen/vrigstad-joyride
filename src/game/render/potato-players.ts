// Het potatis's village players at the kiosk (#1435): they walk up from round the square when a round starts, stand in
// a half ring facing the one holding the potato, and walk off when they're out or the round ends. The potato is a box
// that sits in the holder's hands and arcs to the next. Drawing only: the round's rules are src/game/hot-potato.ts.
import * as THREE from 'three';
import { INK_FLAG } from './ink-flag';
import { boxGeo, type Person, paintMat } from './models';

type Point = { x: number; z: number };

/** What the drawing reads of a round. */
export interface PotatoRound {
  readonly playing: boolean;
  readonly holder: number; // index into the players, 0 is you; -1 while they gather
  readonly aliveByPlayer: readonly boolean[];
}

/** What the players read from the rest of the game. */
export interface PotatoPlayersDeps {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  personParts(shirt: string, pants: string, hair: string): Person;
  ring: Point & { turnRad: number }; // the kiosk's ring, where you stand to play, and which way the counter faces (rotation.y)
  you: THREE.Object3D; // your body as drawn, whose hands the potato sits in when it's yours
}

// the four village players' clothes, in POTATO_NAMES's order after you: Birgitta, Gunnar, Lasse, Ingrid
const LOOKS: readonly [shirt: string, pants: string, hair: string][] = [
  ['#b5463a', '#2b3a55', '#c9c2b8'],
  ['#3f6b8a', '#4a4038', '#5a4632'],
  ['#5c7a4a', '#23272b', '#c9a560'],
  ['#7a5a8a', '#3a3a3a', '#7a3f22'],
];
// where each stands, as an angle round the ring from straight out from the counter (rad): a half ring on the side away from the
// counter, so the kiosk is at your back and all four are in view
const SPOT_ANGLES = [-1.2, -0.42, 0.42, 1.2];
const SPOT_M = 2.8; // how far from the ring's centre they stand
const FROM_M = 16; // how far off they come from and go back to, each from their own side of the square
const WALK_MS = 4.5; // a brisk walk, so they're there in about the round's 3 s gather
const LEG_SWING_RAD = 0.6;
const STRIDE_PER_M = 3; // leg swing phase per metre walked
const HAND_Y_M = 1.15; // the potato's height in the hands
const HAND_FWD_M = 0.35; // and how far in front of the chest
// yours floats just over your head, since the camera is behind you and your body would hide it at your chest
const YOURS_Y_M = 2.15;
const TOSS_S = 0.35; // how long a pass is in the air
const TOSS_ARC_M = 1.2; // how high it arcs over the middle of a pass
const BOB_HZ = 3; // the potato jiggles in a hand, as it's hot

const _from = new THREE.Vector3();
const _to = new THREE.Vector3();

/** The village players and the potato; `update` each frame moves them after the round. */
export class PotatoPlayers {
  private readonly g: PotatoPlayersDeps;
  private bodies: Person[] = []; // made on the first round
  private readonly phaseByBody: number[] = [];
  private readonly potato: THREE.Mesh;
  private lastHolder = -1;
  private tossT = 0; // s left of a pass in the air
  private readonly tossFrom = new THREE.Vector3();
  private clock = 0;

  constructor(g: PotatoPlayersDeps) {
    this.g = g;
    // a lumpy potato with a short fuse on top, in the game's box style
    this.potato = new THREE.Mesh(
      boxGeo([
        [0.24, 0.2, 0.22, 0, 0, 0, '#a8743a'],
        [0.16, 0.06, 0.16, 0.03, 0.12, 0, '#a8743a'],
        [0.03, 0.08, 0.03, 0.02, 0.18, 0, '#2a2320'],
      ]),
      paintMat,
    );
    this.potato.visible = false;
    this.potato.userData[INK_FLAG] = true; // inked like the other props
    g.scene.add(this.potato);
  }

  update(dt: number, r: PotatoRound) {
    this.clock += dt;
    if (r.playing && !this.bodies.length) this.make();
    const { ring, groundAt } = this.g;
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i],
        a = ring.turnRad + SPOT_ANGLES[i];
      const inIt = r.playing && r.aliveByPlayer[i + 1];
      if (!inIt && !b.visible) continue; // gone home, until the next round calls them
      // where they're headed: their spot while in the round, back to their side of the square once out
      const far = inIt ? SPOT_M : FROM_M;
      const tx = ring.x + Math.sin(a) * far,
        tz = ring.z + Math.cos(a) * far;
      const dx = tx - b.position.x,
        dz = tz - b.position.z,
        d = Math.hypot(dx, dz);
      const step = Math.min(d, WALK_MS * dt);
      if (step > 1e-3) {
        b.visible = true;
        b.position.x += (dx / d) * step;
        b.position.z += (dz / d) * step;
        b.rotation.y = Math.atan2(-dx, -dz); // the box person faces −z
        this.phaseByBody[i] += step * STRIDE_PER_M;
      } else {
        if (!inIt) b.visible = false; // gone back where they came from
        this.phaseByBody[i] = 0;
        // standing: face the potato, or the ring while they gather
        const at = this.holderAt(r.holder, _to) ?? _to.set(ring.x, 0, ring.z);
        if (r.holder !== i + 1) b.rotation.y = Math.atan2(-(at.x - b.position.x), -(at.z - b.position.z));
        else b.rotation.y = Math.atan2(-(ring.x - b.position.x), -(ring.z - b.position.z));
      }
      const swing = Math.sin(this.phaseByBody[i]) * LEG_SWING_RAD;
      b.legs[0].rotation.x = swing;
      b.legs[1].rotation.x = -swing;
      b.position.y = groundAt(b.position.x, b.position.z);
    }
    this.drawPotato(dt, r);
  }

  // the four, each at their own side of the square, out of sight until a round starts them walking
  private make() {
    const { scene, ring, personParts } = this.g;
    this.bodies = LOOKS.map(([shirt, pants, hair], i) => {
      const b = personParts(shirt, pants, hair);
      const a = ring.turnRad + SPOT_ANGLES[i];
      b.position.set(ring.x + Math.sin(a) * FROM_M, 0, ring.z + Math.cos(a) * FROM_M);
      b.visible = false;
      scene.add(b);
      this.phaseByBody.push(0);
      return b;
    });
  }

  // where the potato sits in `holder`'s hands, in `out`; null when nobody holds it
  private holderAt(holder: number, out: THREE.Vector3): THREE.Vector3 | null {
    const body = holder === 0 ? this.g.you : holder > 0 ? this.bodies[holder - 1] : null;
    if (!body) return null;
    const ry = body.rotation.y;
    if (holder === 0) return out.set(body.position.x, body.position.y + YOURS_Y_M, body.position.z);
    return out.set(
      body.position.x - Math.sin(ry) * HAND_FWD_M,
      body.position.y + HAND_Y_M,
      body.position.z - Math.cos(ry) * HAND_FWD_M,
    );
  }

  private drawPotato(dt: number, r: PotatoRound) {
    const p = this.potato;
    const at = r.playing ? this.holderAt(r.holder, _to) : null;
    if (!at) {
      p.visible = false;
      this.lastHolder = -1;
      return;
    }
    if (r.holder !== this.lastHolder) {
      // a pass: fly from where it was drawn last, or appear in the hands at the first
      if (this.lastHolder >= 0 && p.visible) {
        this.tossFrom.copy(p.position);
        this.tossT = TOSS_S;
      } else this.tossT = 0;
      this.lastHolder = r.holder;
    }
    p.visible = true;
    if (this.tossT > 0) {
      this.tossT = Math.max(0, this.tossT - dt);
      const s = 1 - this.tossT / TOSS_S;
      _from.copy(this.tossFrom).lerp(at, s);
      p.position.set(_from.x, _from.y + Math.sin(Math.PI * s) * TOSS_ARC_M, _from.z);
      p.rotation.set(s * 6, s * 4, 0);
    } else {
      p.position.set(at.x, at.y + Math.abs(Math.sin(this.clock * Math.PI * BOB_HZ)) * 0.05, at.z);
      p.rotation.set(0, this.clock, 0);
    }
  }
}
