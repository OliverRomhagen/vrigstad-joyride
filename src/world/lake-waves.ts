// The small waves a breeze raises on a lake (#2786): three sine trains, the longest along the wind and two at angles to
// it, which a floating hull rides (its height, and its pitch and roll from the surface across its length). Slättsjön's
// 14 ha gives a wind a few hundred metres to build them over, so they are a lake's chop, never a sea's swell: a few
// centimetres in a breeze, some 15 in a stiff one. Pure: no DOM, no three.js.

const G_MS2 = 9.81;

/** One train: its length (m), height at a wind of WAVE_REF_WIND_MS (m, crest above the level), angle off the wind (rad) and phase. */
type Train = { lengthM: number; heightM: number; offRad: number; phase: number };

// from systems-designer's sheet: deep-water waves, each as fast as its length makes it (ω = √(g·k))
const TRAINS: readonly Train[] = [
  { lengthM: 4.5, heightM: 0.03, offRad: 0, phase: 0 },
  { lengthM: 2.4, heightM: 0.015, offRad: (25 * Math.PI) / 180, phase: 1.7 },
  { lengthM: 1.1, heightM: 0.008, offRad: (-35 * Math.PI) / 180, phase: 4.1 },
];

/** The wind (m/s) the trains' heights are given for; a stronger one scales them up to WAVE_MAX_SCALE. */
const WAVE_REF_WIND_MS = 3;
const WAVE_MAX_SCALE = 3;
/** Within this far of the shore (m) the waves die down to nothing at the waterline. */
export const WAVE_FADE_M = 8;

/** The wind the waves are raised by, as the clouds take it (clouds.ts CloudConfig): from degrees clockwise from north, m/s. */
export type Wind = { windFromDeg: number; windSpeedMps: number };

/** The waves on the lakes under one wind: the surface's height above the still level, at a place and time. */
export class LakeWaves {
  // per train: its direction of travel (unit, x east and z south), wavenumber (rad/m) and angular speed (rad/s)
  private readonly dx: number[] = [];
  private readonly dz: number[] = [];
  private readonly k: number[] = [];
  private readonly w: number[] = [];
  private readonly a: number[] = [];

  constructor(wind: Wind) {
    // the waves run the way the wind blows: away from where it comes from. North is -z, east is +x
    const to = ((wind.windFromDeg + 180) * Math.PI) / 180,
      scale = Math.min(WAVE_MAX_SCALE, Math.max(0, wind.windSpeedMps / WAVE_REF_WIND_MS));
    for (const t of TRAINS) {
      const dir = to + t.offRad,
        k = (2 * Math.PI) / t.lengthM;
      this.dx.push(Math.sin(dir));
      this.dz.push(-Math.cos(dir));
      this.k.push(k);
      this.w.push(Math.sqrt(G_MS2 * k));
      this.a.push(t.heightM * scale);
    }
  }

  /** The highest a crest stands above the still level (m), out from the shore. */
  get crestM() {
    return this.a.reduce((sum, a) => sum + a, 0);
  }

  /**
   * How far the surface at (x, z) stands above the lake's still level at time `t` (s), in m, negative in a trough;
   * `shoreM` is the distance to the waterline (m), where the waves die down.
   */
  heightAt(x: number, z: number, t: number, shoreM = Number.POSITIVE_INFINITY) {
    const fade = Math.min(1, Math.max(0, shoreM / WAVE_FADE_M));
    if (fade === 0) return 0;
    let h = 0;
    for (let i = 0; i < this.k.length; i++)
      h += this.a[i]! * Math.sin(this.k[i]! * (this.dx[i]! * x + this.dz[i]! * z) - this.w[i]! * t + TRAINS[i]!.phase);
    return h * fade;
  }
}
