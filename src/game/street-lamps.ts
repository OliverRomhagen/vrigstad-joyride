// When each street lamp is lit (#144 §9.3): it switches on as the dark passes its own threshold, a few seconds apart from
// its neighbours as photocells do, and warms up from a dim red to sodium orange. One lamp in a couple of hundred is dead,
// and about one in a hundred cycles, the way old sodium lamps die. Plain data and functions; the dark is car-lamps.ts's
// lightLevel, so the lamps and the cars' headlights switch on together. StreetLamps steps them all, for the rules and for
// src/game/render/street-lights.ts, which draws them.
import { clamp } from '#world/math';
import { fnv1a, hash01 } from '#world/random';

/** a lamp switches on once the dark passes LAMP_ON_DARK + LAMP_ON_SPREAD × its hash, and off LAMP_OFF_GAP below that */
const LAMP_ON_DARK = 0.15;
const LAMP_ON_SPREAD = 0.1,
  LAMP_OFF_GAP = 0.05; // the hysteresis, so a passing cloud never makes the village blink
/** each lamp strikes up to this long (s) after it should, so the village doesn't switch on in one frame */
const LAMP_STAGGER_S = 3;
/** from struck to full sodium orange (s): real lamps take minutes */
export const LAMP_WARMUP_S = 8;
/** how bright a lamp is the moment it strikes, as a share of full */
const LAMP_STRUCK = 0.1;
/** shares of the lamps that never light, and (including those) that are dead or cycling */
const LAMP_DEAD_SHARE = 0.005,
  LAMP_CYCLING_SHARE = 0.012;
/** a cycling lamp burns this long (s), then sits dark this long, then warms up again from red */
const CYCLE_BURN_S = [20, 40] as const,
  CYCLE_REST_S = [8, 15] as const;

export const LampFault = { NONE: 0, DEAD: 1, CYCLING: 2 } as const;
export type LampFault = (typeof LampFault)[keyof typeof LampFault];

/** One lamp's switch. `key` comes from where it stands, so it keeps its fault across reloads and rebuilds that don't move it. */
export interface Lamp {
  readonly key: number;
  readonly fault: LampFault;
  /** the dark has passed its threshold, and not yet dropped back below the hysteresis */
  wanted: boolean;
  /** when (s) its current warm-up began, or begins, after the stagger */
  struckAt: number;
  /** a cycling lamp's burns so far, which vary its burn and rest */
  cycle: number;
}

/** What a lamp shows: `on` its brightness 0–1; `warm` 0 (deep red, just struck) … 1 (full sodium orange). */
export interface LampLight {
  on: number;
  warm: number;
}

// How far a lamp's light reaches, for the rules (lightAt in light-at.ts). First guesses, for systems-designer to tune.
/**
 * a lamp lights the ground out to half its drawn pool's width from under its head (m), falling off as the square of what
 * is left of it; this far for a lamp whose pool isn't given
 */
export const LAMP_REACH_M = 10;
/** the lamps are filed in square cells this wide (m), so a query looks only at the cells within reach of it */
const LAMP_CELL_M = 50;

const between = ([lo, hi]: readonly [number, number], h: number) => lo + (hi - lo) * h;

/** A lamp standing at (x, z) (m), off; its key is from the position rounded to 10 cm. */
export function newLamp(x: number, z: number): Lamp {
  const key = fnv1a(Math.round(x * 10), Math.round(z * 10));
  const f = hash01(key, 'fault');
  const fault = f < LAMP_DEAD_SHARE ? LampFault.DEAD : f < LAMP_CYCLING_SHARE ? LampFault.CYCLING : LampFault.NONE;
  return { key, fault, wanted: false, struckAt: 0, cycle: 0 };
}

/**
 * Moves `lamp` to time `timeS` (s) at darkness `dark` (lightLevel's, 0 day … 1 full dark), and writes what it shows into
 * `out`. Call it every frame the dark or a lamp may change; a long step lands where it should.
 */
export function stepLamp(lamp: Lamp, dark: number, timeS: number, out: LampLight): LampLight {
  out.on = out.warm = 0;
  const threshold = LAMP_ON_DARK + LAMP_ON_SPREAD * (lamp.key / 4294967296);
  if (!lamp.wanted && dark >= threshold) {
    lamp.wanted = true;
    lamp.struckAt = timeS + LAMP_STAGGER_S * hash01(lamp.key, 'stagger');
    lamp.cycle = 0;
  } else if (lamp.wanted && dark < threshold - LAMP_OFF_GAP) lamp.wanted = false;
  if (!lamp.wanted || lamp.fault === LampFault.DEAD || timeS < lamp.struckAt) return out;
  if (lamp.fault === LampFault.CYCLING)
    for (;;) {
      const burn = between(CYCLE_BURN_S, hash01(lamp.key, 'burn', lamp.cycle));
      if (timeS < lamp.struckAt + burn) break;
      const rest = between(CYCLE_REST_S, hash01(lamp.key, 'rest', lamp.cycle));
      if (timeS < lamp.struckAt + burn + rest) return out; // out, sitting dark
      lamp.struckAt += burn + rest; // struggling back up from red
      lamp.cycle++;
    }
  const t = clamp((timeS - lamp.struckAt) / LAMP_WARMUP_S, 0, 1);
  out.warm = t * t * (3 - 2 * t);
  out.on = LAMP_STRUCK + (1 - LAMP_STRUCK) * out.warm;
  return out;
}

const _landed: LampLight = { on: 0, warm: 0 };

/**
 * Lands `lamp` where it would be long after the dark reached `dark`, at time `timeS` (s): lit and warm if it should be,
 * rather than striking over the next few seconds. For a jump in the time of day, such as the console's `time`, which
 * would otherwise show no lamp at all while the game is paused, as its time stands still.
 */
export function landLamp(lamp: Lamp, dark: number, timeS: number) {
  stepLamp(lamp, dark, timeS, _landed); // switches it on or off for the new dark
  // one that is already warm, or a cycling lamp past its first burn, is where it should be
  if (lamp.wanted && lamp.cycle === 0) lamp.struckAt = Math.min(lamp.struckAt, timeS - LAMP_WARMUP_S);
}

/** Where a lamp's light comes from: lampEmitters' id (src/world/furniture/placement.ts) and the head's place (m). */
export interface LampSpot {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /** how wide the pool of light drawn under it is (m): the rules light out to half of it */
  readonly poolAcrossM?: number;
}

/**
 * Every street lamp's switch, stepped once a fixed step: what each shows, as plain numbers the rules and
 * render/street-lights.ts both read, so what the rules call lit is what the player sees lit.
 */
export class StreetLamps {
  /** how many lamps were lit in the last step, of how many; and how many are cycling or dead: the test hook's */
  lit = 0;
  /** how many of the lit lamps were at full sodium orange in the last step, not still warming up from red: the test hook's */
  warmCount = 0;
  /**
   * how many steps have found a lamp lit but still warming up from red, not counting cycling lamps, which warm up again
   * after every rest: the test hook's. It never goes down, so a visit that starts in the dark, whose lamps land warm, keeps
   * it at 0 however late it is read.
   */
  warmingSteps = 0;
  /** the darkness (lightLevel's, 0 day … 1 full dark) the lamps were last stepped or landed at: the rules' dark (light-at.ts) */
  dark = 0;
  readonly total: number;
  readonly cycling: number;
  readonly dead: number;
  /** each lamp's brightness (0–1) after the last step: 0 for one that is off, dead, broken or knocked down */
  readonly onByLamp: Float32Array;
  /** each lamp's warmth after the last step: 0 deep red, just struck … 1 full sodium orange */
  readonly warmByLamp: Float32Array;
  /**
   * how many steps have looked at the lamps; a step doesn't while it is too light to light one and none is awake, every
   * lamp dark as it was. A count, not a flag, so the drawing sees a change when several steps run in one frame
   */
  steps = 0;
  private readonly lamps: Lamp[];
  private readonly light: LampLight = { on: 0, warm: 0 };
  /** 1 for a lamp a car knocked over: it stays dark until it's back on its foot */
  private readonly downByLamp: Uint8Array;
  private readonly lampById: Map<string, number>;
  /** 1 for a lamp that was broken (shot out): it stays dark until the next dawn switches it off, and is mended by dusk */
  private readonly brokenByLamp: Uint8Array;
  /** some lamp still wants to be on, or is warming up: step() has work to do even with too little dark to light one */
  private awake = false;
  /** where each lamp's head is (m) */
  private readonly xByLamp: Float32Array;
  private readonly zByLamp: Float32Array;
  /** how far each lamp lights the ground (m), and the furthest of them, which decides the cells a query looks at */
  private readonly reachByLamp: Float32Array;
  private readonly reachM: number;
  /** the cells' grid: its north-west corner (m) and how many cells across (x) and down (z) */
  private readonly cellX0: number;
  private readonly cellZ0: number;
  private readonly cols: number;
  private readonly rows: number;
  /** the lamps of cell c are lampsByCell[cellStart[c]] up to lampsByCell[cellStart[c + 1]] */
  private readonly cellStart: Int32Array;
  private readonly lampsByCell: Int32Array;

  constructor(spots: readonly LampSpot[]) {
    this.lamps = spots.map(s => newLamp(s.x, s.z));
    this.total = this.lamps.length;
    this.cycling = this.lamps.filter(l => l.fault === LampFault.CYCLING).length;
    this.dead = this.lamps.filter(l => l.fault === LampFault.DEAD).length;
    this.onByLamp = new Float32Array(this.total);
    this.warmByLamp = new Float32Array(this.total);
    this.downByLamp = new Uint8Array(this.total);
    this.brokenByLamp = new Uint8Array(this.total);
    this.lampById = new Map(spots.map((s, i) => [s.id, i]));
    this.xByLamp = Float32Array.from(spots, s => s.x);
    this.zByLamp = Float32Array.from(spots, s => s.z);
    this.reachByLamp = Float32Array.from(spots, s => (s.poolAcrossM === undefined ? LAMP_REACH_M : s.poolAcrossM / 2));
    this.reachM = this.reachByLamp.reduce((most, r) => Math.max(most, r), 0);
    let x0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      z1 = -Infinity;
    for (const s of spots) {
      x0 = Math.min(x0, s.x);
      z0 = Math.min(z0, s.z);
      x1 = Math.max(x1, s.x);
      z1 = Math.max(z1, s.z);
    }
    this.cellX0 = spots.length ? x0 : 0;
    this.cellZ0 = spots.length ? z0 : 0;
    this.cols = spots.length ? Math.floor((x1 - x0) / LAMP_CELL_M) + 1 : 0;
    this.rows = spots.length ? Math.floor((z1 - z0) / LAMP_CELL_M) + 1 : 0;
    // counted, then filled: each cell's lamps lie together in one array
    const cellOf = spots.map(
      s => Math.floor((s.z - this.cellZ0) / LAMP_CELL_M) * this.cols + Math.floor((s.x - this.cellX0) / LAMP_CELL_M),
    );
    this.cellStart = new Int32Array(this.cols * this.rows + 1);
    for (const c of cellOf) this.cellStart[c + 1]++;
    for (let c = 0; c < this.cols * this.rows; c++) this.cellStart[c + 1] += this.cellStart[c];
    this.lampsByCell = new Int32Array(spots.length);
    const filled = this.cellStart.slice(0, -1);
    cellOf.forEach((c, i) => {
      this.lampsByCell[filled[c]++] = i;
    });
  }

  /**
   * How lit the ground at (x, z) (m) is by the lamps, after the last step: 0 out of reach of any lit lamp … 1 right under
   * a fully lit one. The brightest lamp counts, each falling off as (1 − d / its reach)².
   */
  lampLightAt(x: number, z: number) {
    if (!this.lit) return 0;
    const reach = this.reachM,
      c0 = Math.max(0, Math.floor((x - reach - this.cellX0) / LAMP_CELL_M)),
      c1 = Math.min(this.cols - 1, Math.floor((x + reach - this.cellX0) / LAMP_CELL_M)),
      r0 = Math.max(0, Math.floor((z - reach - this.cellZ0) / LAMP_CELL_M)),
      r1 = Math.min(this.rows - 1, Math.floor((z + reach - this.cellZ0) / LAMP_CELL_M));
    let best = 0;
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const cell = r * this.cols + c;
        for (let k = this.cellStart[cell]; k < this.cellStart[cell + 1]; k++) {
          const i = this.lampsByCell[k],
            on = this.onByLamp[i];
          if (on <= best) continue;
          const dx = x - this.xByLamp[i],
            dz = z - this.zByLamp[i],
            left = 1 - Math.sqrt(dx * dx + dz * dz) / this.reachByLamp[i];
          if (left > 0) best = Math.max(best, on * left * left);
        }
      }
    return best;
  }

  /** Once a fixed step, before anyone thinks: each lamp at darkness `dark` (lightLevel's, 0 day … 1 full dark) and clock `timeS` (s). */
  step(dark: number, timeS: number) {
    // below LAMP_ON_DARK no lamp switches on, and with none awake every one is already dark
    this.dark = dark;
    if (dark < LAMP_ON_DARK && !this.awake) return;
    this.steps++;
    let on = 0,
      warm = 0,
      warming = false,
      awake = false;
    for (let i = 0; i < this.lamps.length; i++) {
      const o = this.stepOne(i, dark, timeS);
      awake ||= this.lamps[i].wanted;
      if (o.on > 0) on++;
      if (o.on > 0 && o.warm >= 1)
        warm++; // a lamp shot out while warm keeps its warmth, but isn't lit
      else if (o.on > 0 && this.lamps[i].fault !== LampFault.CYCLING) warming = true;
      this.onByLamp[i] = o.on;
      this.warmByLamp[i] = o.warm;
    }
    this.lit = on;
    this.warmCount = warm;
    if (warming) this.warmingSteps++;
    this.awake = awake;
  }

  /** Lands every lamp where it would be long after the dark reached `dark` (landLamp); the next step shows them. */
  land(dark: number, timeS: number) {
    this.dark = dark;
    for (let i = 0; i < this.lamps.length; i++) {
      const lamp = this.lamps[i],
        wasWanted = lamp.wanted;
      landLamp(lamp, dark, timeS);
      this.mendAtMorning(i, wasWanted); // a jump into the day is a morning too
    }
    this.awake = true; // so the next step shows them, lit or dark
  }

  /**
   * Breaks lamp `index` (in the order of the spots it was built from), as a shot does: it goes dark at the next step and
   * stays dark until morning, which is when the dark next falls far enough for the lamp's own switch to turn it off. One
   * broken by day stays out through the coming night. Out of range is ignored.
   */
  breakLamp(index: number) {
    if (index < 0 || index >= this.total) return;
    this.brokenByLamp[index] = 1;
    this.awake = true; // so the next step puts it out, even with too little dark to light one
  }

  /**
   * The lamp whose head is nearest (x, z) (m), within `maxM` of it along the ground, for breakLamp: a shot that lands at a
   * lamp's head. -1 when none is that near. `maxM` is at most LAMP_CELL_M, the grid's cell.
   */
  lampNear(x: number, z: number, maxM: number) {
    const c0 = Math.max(0, Math.floor((x - maxM - this.cellX0) / LAMP_CELL_M)),
      c1 = Math.min(this.cols - 1, Math.floor((x + maxM - this.cellX0) / LAMP_CELL_M)),
      r0 = Math.max(0, Math.floor((z - maxM - this.cellZ0) / LAMP_CELL_M)),
      r1 = Math.min(this.rows - 1, Math.floor((z + maxM - this.cellZ0) / LAMP_CELL_M));
    let best = -1,
      bestD = maxM;
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const cell = r * this.cols + c;
        for (let k = this.cellStart[cell]; k < this.cellStart[cell + 1]; k++) {
          const i = this.lampsByCell[k],
            d = Math.hypot(x - this.xByLamp[i], z - this.zByLamp[i]);
          if (d <= bestD) {
            best = i;
            bestD = d;
          }
        }
      }
    return best;
  }

  /** steps lamp `i`, mending it if this step is its morning, and puts it out if it is down or broken */
  private stepOne(i: number, dark: number, timeS: number) {
    const lamp = this.lamps[i],
      wasWanted = lamp.wanted,
      o = stepLamp(lamp, dark, timeS, this.light);
    this.mendAtMorning(i, wasWanted);
    if (this.downByLamp[i] || this.brokenByLamp[i]) o.on = 0; // still stepped, so it's where it should be once mended
    return o;
  }

  /** mends broken lamp `i` when its switch has just turned it off (it was `wasWanted`, and is no longer): that is its morning */
  private mendAtMorning(i: number, wasWanted: boolean) {
    if (wasWanted && !this.lamps[i].wanted) this.brokenByLamp[i] = 0;
  }

  /**
   * A lamp knocked off its foot goes dark, and lights again once it's back on it. The ids are lampEmitters'; another
   * prop's id is ignored.
   */
  knockDown(id: string, down: boolean) {
    const i = this.lampById.get(id);
    if (i === undefined) return;
    this.downByLamp[i] = down ? 1 : 0;
    if (down) this.awake = true; // so the next step puts it out, even with too little dark to light one
  }
}
