// Where a sound comes from (#580, docs/plans/audio.md, "Space"): a sound with a place is heard from its side of the
// camera, and quieter the farther off it is. The camera is the ears, as it is the eyes. One panner a placed sound,
// between its voice and its bus, so what comes back off the houses (space.ts) is its sound as heard from here.
import type { Mix } from '#game/sim/sounds/patch';

/** A point in the world (m): x east, y up, z south. */
export interface WorldPoint {
  x: number;
  y: number;
  z: number;
}

/**
 * What `?place=` takes. `off` plays every sound flat, the same in both ears wherever it is, to hear what a place
 * adds. `hrtf` shapes each ear's sound as a head would, which can tell ahead from behind on headphones and costs more
 * than the plain left and right.
 */
export const PlaceSetting = { OFF: 'off', HRTF: 'hrtf' } as const;
export type PlaceSetting = (typeof PlaceSetting)[keyof typeof PlaceSetting];

/** how fast a sound falls off past its reference distance: 1 halves it at twice the distance, as in open air */
const ROLLOFF = 1;
/**
 * a place moves with this time constant (s): it is written once a frame, and a step every frame is heard as a buzz
 */
const GLIDE_S = 0.03;
/**
 * × the sound, after the plain panner: straight ahead it sends 0.71 of a sound to each ear, where a flat sound has all
 * of it in both, so a sound would drop 3 dB by being given a place. The head's panner doesn't: measured, a 300 Hz tone
 * straight ahead comes out of it at 0.95 of what went in
 */
const AHEAD_MAKEUP = Math.SQRT2;

/**
 * How fast a sound at `at` moving at (vx, vy, vz) comes toward `ears` (m/s, negative as it goes), along the line between
 * them: what its Doppler is worked out from (siren.ts, approachShare), by how it moves and not by the camera turning.
 */
export function closingMs(
  at: Readonly<WorldPoint>,
  vx: number,
  vy: number,
  vz: number,
  ears: Readonly<WorldPoint>,
): number {
  const dx = ears.x - at.x,
    dy = ears.y - at.y,
    dz = ears.z - at.z,
    m = Math.hypot(dx, dy, dz) || 1;
  return (vx * dx + vy * dy + vz * dz) / m;
}

/** The ears: where the camera is and which way it looks. It holds them before there is an audio context. */
export class Ears {
  private readonly at: WorldPoint = { x: 0, y: 0, z: 0 };
  private readonly facing: WorldPoint = { x: 0, y: 0, z: -1 };
  private ctx: BaseAudioContext | null = null;

  connect(ctx: BaseAudioContext) {
    this.ctx = ctx;
    const { listener } = ctx;
    // y is up in the world, and stays up for the ears: the camera never rolls
    if (listener.upX) {
      listener.upX.value = 0;
      listener.upY.value = 1;
      listener.upZ.value = 0;
    }
    this.apply(0);
  }

  /** Once a frame: where the camera is, and the way it looks (any length but 0). */
  set(x: number, y: number, z: number, lookX: number, lookY: number, lookZ: number) {
    const { at, facing } = this;
    at.x = x;
    at.y = y;
    at.z = z;
    facing.x = lookX;
    facing.y = lookY;
    facing.z = lookZ;
    this.apply(GLIDE_S);
  }

  /** Where the ears are: the camera, or your head while you steer an RC toy. */
  get position(): Readonly<WorldPoint> {
    return this.at;
  }

  /** How far a place is from the ears (m). */
  distanceTo(place: Readonly<WorldPoint>): number {
    return Math.hypot(place.x - this.at.x, place.y - this.at.y, place.z - this.at.z);
  }

  private apply(glideS: number) {
    const { ctx, at, facing } = this;
    if (!ctx) return;
    const { listener } = ctx;
    if (!listener.positionX) {
      // an older Firefox has the ears only as two calls
      listener.setPosition(at.x, at.y, at.z);
      listener.setOrientation(facing.x, facing.y, facing.z, 0, 1, 0);
      return;
    }
    const now = ctx.currentTime;
    move(listener.positionX, at.x, now, glideS);
    move(listener.positionY, at.y, now, glideS);
    move(listener.positionZ, at.z, now, glideS);
    move(listener.forwardX, facing.x, now, glideS);
    move(listener.forwardY, facing.y, now, glideS);
    move(listener.forwardZ, facing.z, now, glideS);
  }
}

/** One sound's place: what its voice plays into, and on to `destination` from where it is. */
export class Placement {
  private readonly panner: PannerNode;
  private readonly makeup: GainNode;

  constructor(
    ctx: BaseAudioContext,
    destination: AudioNode,
    mix: Readonly<Pick<Mix, 'referenceM'>>,
    at: Readonly<WorldPoint>,
    setting: PlaceSetting | null,
  ) {
    const panner = ctx.createPanner();
    panner.panningModel = setting === PlaceSetting.HRTF ? 'HRTF' : 'equalpower';
    panner.distanceModel = 'inverse';
    // full volume inside the reference distance, quieter beyond. Nothing is muted at maxM here: whoever holds a loop
    // stops it there
    panner.refDistance = mix.referenceM ?? 1;
    panner.rolloffFactor = ROLLOFF;
    panner.positionX.value = at.x;
    panner.positionY.value = at.y;
    panner.positionZ.value = at.z;
    this.makeup = ctx.createGain();
    this.makeup.gain.value = setting === PlaceSetting.HRTF ? 1 : AHEAD_MAKEUP;
    panner.connect(this.makeup).connect(destination);
    this.panner = panner;
  }

  /** Where its voice plays into. */
  get input(): AudioNode {
    return this.panner;
  }

  /** Once a frame for a sound that moves. */
  moveTo(at: Readonly<WorldPoint>) {
    const { panner } = this;
    const now = panner.context.currentTime;
    move(panner.positionX, at.x, now, GLIDE_S);
    move(panner.positionY, at.y, now, GLIDE_S);
    move(panner.positionZ, at.z, now, GLIDE_S);
  }

  /** Its sound is over: out of the graph, so the browser can let the nodes go. */
  release() {
    this.panner.disconnect();
    this.makeup.disconnect();
  }
}

function move(param: AudioParam, value: number, now: number, glideS: number) {
  if (glideS > 0) param.setTargetAtTime(value, now, glideS);
  else param.value = value;
}
