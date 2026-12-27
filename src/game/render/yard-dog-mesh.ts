// Draws Bulten, Skroten's yard dog (src/game/yard-dog.ts): his body, a tail on a pivot that wags, four legs that walk,
// trot and gallop, and a blob shadow, drawn between his last two steps as the cats are. Reads the dog; never writes him.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { type Grime, refined } from '#game/cast/body';
import { DOG_TAIL_AT, type Dog, type DogLeg, DogMode, dogLegs, dogParts, dogTailParts } from '#game/yard-dog';
import { paintGrimeTogether } from './cast-mesh';
import type { CatMeshMaker } from './cat-meshes';
import { type Gait, type GaitMix, gaitAngle, gaitBob, gaitMix, ramp, TAU } from './four-legged-gait';
import { boxGeo, paintMat } from './models';
import { type Pose, Smoothing } from './smoothing';

// his gaits, a terrier's, as the cats' are built (cat-pose.ts): an amble about the yard, a brisk, springy trot with his
// diagonal legs together when he comes to greet you or plays, and a gallop when he's after you. About two strides a second
// at his amble (1.1 m/s), three and a half at his greeting trot (2.6) and four at a chase (6.5)
const WALK: Gait = { strideM: 0.5, legs: [0.25, 0.75, 0, 0.5], swing: 0.35, bobM: 0.01, bobsPerStride: 2 },
  TROT: Gait = { strideM: 0.75, legs: [0, 0.5, 0.5, 0], swing: 0.6, bobM: 0.03, bobsPerStride: 2 },
  GALLOP: Gait = { strideM: 1.6, legs: [0.5, 0.6, 0, 0.1], swing: 0.9, bobM: 0.06, bobsPerStride: 1 };
// a walk becomes a trot above 1.6 m/s, and a trot a gallop above 4.5, each crossfaded over 0.3 m/s either side
const GAIT_SPEEDS = { trotFromMs: 1.6, gallopFromMs: 4.5, blendMs: 0.3 };
const _mix: GaitMix = { walk: 1, trot: 0, gallop: 0 };
const SPEED_EASE = 5, // his legs catch up with his speed at this rate (per s): only the drawing eases, not where he is
  MOVING_FROM_MS = 0.3; // below this speed his legs ease to standing (m/s)
const GALLOP_ROCK_RAD = 0.07; // galloping, he rocks front up and down this far with each bound
const WAG_HZ = 5, // tail beats a second while wagging
  WAG_RAD = 0.7; // and how far either side
const TAIL_UP_RAD = 0.5, // his tail's lift: held up calm, higher when he's after you, barking at your cat or playing with it
  TAIL_UP_HOSTILE_RAD = 0.9;
const LEAP_HOP_M = 0.35; // how high he is off the ground halfway through a leap aside (m)
const PLAY_BOUNCE_M = 0.18, // playing, he bounds along this high (m)
  PLAY_BOUNCE_HZ = 2.5; // this many bounds a second
const SIT_PITCH = 0.35,
  SIT_EASE = 4; // sitting for a pet: front up (rad), eased at this rate (per s)
const HIND_FEET_Z = 0.22; // his hind feet, behind his middle (m, as in dogLegs): he sits back on them
const BLOB_Y_M = 0.06; // a blob shadow's height above what it lies on (render/models.ts)

/** What drawing Bulten needs: the shared box geometry, paint and blob, and the time the frame draws (s). */
export interface YardDogMeshDeps extends CatMeshMaker {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  dog: Readonly<Dog>;
  now(): number; // the game's time as drawn (s), for his steps and his wag
}

// a yard dog's dirt, painted in as the cast's builder paints a person's (#1152): mud up his legs to the belly, and a
// coat whose shade wanders more than a person's clothes. His boxes go through the cast's refined() too, which changes
// none of today's colours (no skin, nothing darker than its dark floor) but keeps a new one off the ink's black
const GRIME: Grime = { mudM: 0.3, mud: 0.5, wear: 0.2 },
  GRIME_SEED = 'bulten'.length; // seeded as castMesh seeds a person, by the id's length

// He is grimed whole, his tail and legs where they sit on him, so the mud line and the side shade go by the dog's heights,
// not each part's own (alone, the tail's sides came out lighter than his rump); the colours are then copied back to each.
function grimedDog(body: THREE.BufferGeometry, tail: THREE.BufferGeometry, legs: readonly LegGeometry[]) {
  paintGrimeTogether(
    [
      { geo: body, at: { x: 0, y: 0, z: 0 } },
      { geo: tail, at: { x: 0, ...DOG_TAIL_AT } },
      ...legs.map(({ geo, hip }) => ({ geo, at: hip })),
    ],
    GRIME,
    GRIME_SEED,
  );
}

interface LegGeometry {
  geo: THREE.BufferGeometry; // from its hip at (0, 0, 0)
  hip: DogLeg['hip'];
}

// his body, tail and legs, each its own geometry so the tail can wag and the legs swing, grimed together
function dogGeometry(makeBoxes: (parts: BoxPart[]) => THREE.BufferGeometry) {
  const body = makeBoxes(dogParts().map(refined)),
    tail = makeBoxes(dogTailParts().map(refined)),
    legs = dogLegs().map(({ boxes, hip }) => ({
      geo: makeBoxes(boxes.map(refined)).translate(-hip.x, -hip.y, -hip.z),
      hip,
    }));
  grimedDog(body, tail, legs);
  return { body, tail, legs };
}

const LEG_KEYS = ['yardDogLegFrontLeft', 'yardDogLegFrontRight', 'yardDogLegHindLeft', 'yardDogLegHindRight'] as const;

// his legs as meshes on `body`, each turning at its hip
function legMeshes(body: THREE.Object3D, legs: readonly LegGeometry[], paint: THREE.Material) {
  return legs.map(({ geo, hip }) => {
    const m = new THREE.Mesh(geo, paint);
    m.position.set(hip.x, hip.y, hip.z);
    body.add(m);
    return m;
  });
}

const _at: Pose = { x: 0, z: 0, h: 0 };

/** Bulten's mesh, placed each frame where he is between his last two steps. */
export class YardDogMesh {
  private readonly g: YardDogMeshDeps;
  private readonly mesh: THREE.Mesh;
  private readonly tail: THREE.Object3D;
  private readonly shadow: THREE.Object3D; // his blob, a child of the mesh, held on the ground while he hops or sits
  private readonly legs: readonly THREE.Mesh[]; // as dogLegs lists them: front left, front right, hind left, hind right
  private readonly smoothing = new Smoothing();
  private readonly drawn: readonly Dog[]; // him, as the one thing smoothing remembers: made once, not every step
  private pitch = 0;
  private lastS = 0;
  private speed = 0; // how fast his legs think he goes (m/s), easing after his speed
  private stride = 0; // where in his stride he is (rad)
  // what his steps do to his body this frame, set by step(): how far they lift him (m), how far a gallop rocks him front up
  // (rad), and how far to lower him so a foot stays on the ground (m)
  private bob = 0;
  private rock = 0;
  private drop = 0;

  constructor(g: YardDogMeshDeps) {
    this.g = g;
    if (!g.geoCache.yardDog || !g.geoCache.yardDogTail || LEG_KEYS.some(k => !g.geoCache[k])) {
      const { body, tail, legs } = dogGeometry(g.boxGeo);
      g.geoCache.yardDog = body;
      g.geoCache.yardDogTail = tail;
      legs.forEach(({ geo }, i) => {
        g.geoCache[LEG_KEYS[i]] = geo;
      });
    }
    const mesh = new THREE.Mesh(g.geoCache.yardDog, g.paintMat);
    mesh.rotation.order = 'YXZ';
    const shadow = g.blob(mesh, 0.4, 0.8); // no real shadow, as the cats: the blob grounds him
    const tail = new THREE.Object3D();
    tail.position.set(0, DOG_TAIL_AT.y, DOG_TAIL_AT.z);
    tail.add(new THREE.Mesh(g.geoCache.yardDogTail, g.paintMat));
    mesh.add(tail);
    const hips = dogLegs().map(l => l.hip);
    this.legs = legMeshes(
      mesh,
      LEG_KEYS.map((k, i) => ({ geo: g.geoCache[k], hip: hips[i] })),
      g.paintMat,
    );
    g.scene.add(mesh);
    this.mesh = mesh;
    this.tail = tail;
    this.shadow = shadow;
    this.drawn = [g.dog];
    this.smoothing.remember(this.drawn);
  }

  /** Before each of the game's steps, so he is drawn between where it starts and where it leaves him. */
  remember = () => this.smoothing.remember(this.drawn);

  /** Each frame: `alpha` (0 to 1) of the way through the step after his last. */
  draw = (alpha: number) => {
    const { dog, groundAt, now } = this.g,
      { mesh, tail, shadow } = this,
      t = now(),
      dt = Math.max(0, t - this.lastS);
    this.lastS = t;
    this.smoothing.between(dog, alpha, _at);
    this.step(dog.mode === DogMode.LEAP ? null : dog.speed, dt);
    const { bob, rock, drop } = this;
    this.pitch += ((dog.mode === DogMode.PETTED ? SIT_PITCH : 0) - this.pitch) * Math.min(1, dt * SIT_EASE);
    const hop =
        dog.mode === DogMode.LEAP
          ? dog.leapS > 0
            ? Math.sin(Math.min(1, dog.modeS / dog.leapS) * Math.PI) * LEAP_HOP_M
            : 0
          : dog.mode === DogMode.PLAY
            ? Math.abs(Math.sin(dog.modeS * Math.PI * PLAY_BOUNCE_HZ)) * PLAY_BOUNCE_M
            : 0,
      sit = HIND_FEET_Z * Math.sin(this.pitch), // tipped back for a pet, his hind feet would sink this far: lift him by it
      lift = hop + sit + bob - drop;
    mesh.position.set(_at.x, groundAt(_at.x, _at.z) + lift, _at.z);
    // the blob stays on the ground below him: it's a child of the mesh, so its height is in his own scale and tipped with
    // him, and its own rotation undoes his pitch so it lies flat instead of sinking at the back while he sits
    shadow.position.y = (BLOB_Y_M - lift) / (mesh.scale.y * Math.cos(this.pitch + rock));
    shadow.rotation.x = -this.pitch - rock;
    mesh.rotation.set(this.pitch + rock, -_at.h, 0);
    const tailHigh =
      dog.mode === DogMode.CHASE || dog.mode === DogMode.GUARD || dog.mode === DogMode.CAT || dog.mode === DogMode.PLAY;
    tail.rotation.set(
      -(tailHigh ? TAIL_UP_HOSTILE_RAD : TAIL_UP_RAD),
      dog.wagging ? Math.sin(t * Math.PI * 2 * WAG_HZ) * WAG_RAD : 0,
      0,
    );
  };

  // swings his legs through his gaits for moving at `ms` (m/s), `dt` s after the last frame, or holds them straight in a
  // leap (null), as a cat's are in a hop, his speed held so he lands running; and sets what his steps do to his body
  private step(ms: number | null, dt: number) {
    if (ms !== null) this.speed += (ms - this.speed) * Math.min(1, dt * SPEED_EASE);
    const sp = this.speed,
      { walk, trot, gallop } = gaitMix(GAIT_SPEEDS, sp, _mix),
      moving = ms === null ? 0 : ramp(sp, 0, MOVING_FROM_MS),
      strideM = WALK.strideM * walk + TROT.strideM * trot + GALLOP.strideM * gallop;
    this.stride = (this.stride + (dt * TAU * sp) / strideM) % TAU;
    let reach = 0; // the share of a leg's length the most upright one reaches down
    for (let i = 0; i < this.legs.length; i++) {
      const a =
        (gaitAngle(WALK, this.stride, i) * walk +
          gaitAngle(TROT, this.stride, i) * trot +
          gaitAngle(GALLOP, this.stride, i) * gallop) *
        moving;
      this.legs[i].rotation.x = a;
      reach = Math.max(reach, Math.cos(a));
    }
    this.bob =
      (gaitBob(WALK, this.stride) * walk + gaitBob(TROT, this.stride) * trot + gaitBob(GALLOP, this.stride) * gallop) *
      moving;
    this.rock = GALLOP_ROCK_RAD * Math.sin(this.stride) * gallop * moving;
    // only a walk keeps a foot on the ground: lowered as his legs swing out, a trot's spring and a gallop's bound would
    // flatten into a dip, or pump him 13 cm up and down. A trotting or galloping leg keeps its length, as a cat's does
    this.drop = this.legs[0].position.y * (1 - reach) * walk;
  }
}

/** Bulten as the game draws him calm, standing at the origin with his tail held up: for the wiki's page (site/src/lib/npc-models.ts). */
export function bultenModel(): THREE.Mesh {
  const { body, tail, legs } = dogGeometry(boxGeo);
  const mesh = new THREE.Mesh(body, paintMat),
    tailPivot = new THREE.Object3D();
  tailPivot.position.set(0, DOG_TAIL_AT.y, DOG_TAIL_AT.z);
  tailPivot.rotation.x = -TAIL_UP_RAD;
  tailPivot.add(new THREE.Mesh(tail, paintMat));
  mesh.add(tailPivot);
  legMeshes(mesh, legs, paintMat);
  return mesh;
}
