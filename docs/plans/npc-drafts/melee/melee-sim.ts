// The melee sandbox's rules (docs/plans/melee.md): three ways a fight could feel, to play side by side in preview.html.
// Plain data and functions, no three.js and no DOM, as the game's sim code is; a draft, not the game's code. Its own small
// physics (spheres on flat ground, boxes for walls), not Rapier: enough to feel a hit, not to keep.
// x east, z south, y up, metres and seconds; a heading of 0 looks north (−z), as a car's does.

/** How the fight plays: the three references of docs/plans/melee.md. */
export const Style = {
  /** Kingdom Hearts: a lunge to the target, a three-hit chain with a finisher, a launcher and juggles in the air */
  SNAPPY: 'snappy',
  /** Dad 'n Me: a quick jab, hold to pick up whatever is in front of you, throw it or swing it as a club */
  WORLD: 'world',
  /** Gang Beasts: wild swings carried by your own speed, grab and drag, spin and let go */
  FLOPPY: 'floppy',
} as const;
export type Style = (typeof Style)[keyof typeof Style];

export const Kind = {
  PERSON: 'person',
  BIN: 'bin',
  GNOME: 'gnome',
  CRATE: 'crate',
  GAS: 'gas',
  BALL: 'ball',
} as const;
export type Kind = (typeof Kind)[keyof typeof Kind];

export const PersonState = {
  STAND: 'stand',
  STAGGER: 'stagger',
  FLYING: 'flying',
  DOWN: 'down',
  RISING: 'rising',
  HELD: 'held',
} as const;
export type PersonState = (typeof PersonState)[keyof typeof PersonState];

export const Action = {
  IDLE: 'idle',
  SWING: 'swing',
  ROLL: 'roll',
  SPIN: 'spin',
  DROPKICK: 'dropkick',
  DOWN: 'down',
} as const;
export type Action = (typeof Action)[keyof typeof Action];

/** What happened in a step, for the drawing and the sound: a hit, a swing, a blast. */
export const FxKind = {
  SWING: 'swing',
  HIT: 'hit',
  BIG_HIT: 'big-hit',
  THUD: 'thud',
  BOOM: 'boom',
  GRAB: 'grab',
  THROW: 'throw',
  BREAK: 'break',
} as const;
export type FxKind = (typeof FxKind)[keyof typeof FxKind];

export interface Fx {
  kind: FxKind;
  x: number;
  y: number;
  z: number;
  /** for a swing: which way it faces (rad), its reach (m) and its width (rad) */
  heading: number;
  reach: number;
  width: number;
}

const STEP_S = 1 / 60;
const GRAVITY = 22; // m/s², more than Earth's 9.8: a game's jump falls quicker than a real one, and a juggle wants it
const WALK_MS = 5.5;
const RUN_K = 1.45; // running (the game's Shift) is this much faster: the game's 8 m/s run over its 5.5 m/s walk
const WALK_ACCEL = 40; // m/s², how quickly you reach walking speed or stop
const JUMP_MS = 7.5;
const PERSON_R = 0.3;
const PERSON_H = 1.75;

// Snappy: Kingdom Hearts
const SWING_S = [0.22, 0.22, 0.36]; // each hit of the chain, the last the finisher
const COMBO_WINDOW_S = 0.35; // after a swing ends, a press inside this continues the chain
const SWING_REACH_M = 1.7;
const SWING_ARC = (110 * Math.PI) / 180;
const LUNGE_M = 1.5; // the furthest a swing carries you toward its target
const SEEK_M = 3.6; // how far away a target can be for the swing to find it
const SEEK_CONE = (75 * Math.PI) / 180; // either side of where you face
const AIM_CONE = (30 * Math.PI) / 180; // either side of where you look, in first person: only what you can see in the middle of the view
const STAGGER_MS = 2.6; // the push of a chain's first two hits: a flinch and a short slide
const FINISHER_MS = 9; // the finisher throws them
const FINISHER_UP_MS = 4;
const LAUNCH_UP_MS = 10.5; // the launcher pops them up, and you jump after them
const AIR_HIT_UP_MS = 4.6; // each hit in the air keeps them up
const AIR_HANG_MS = 2.8; // and you with them
const SPIKE_DOWN_MS = 11; // the third hit in the air slams them down
// the guns' hit pause (GUN_FEEL in src/game/sim/gun-feel.ts), as docs/plans/melee.md proposes: one frame can't be felt
// and four reads as a stall, so a blast holds no longer than a finisher
const HITSTOP_FRAMES = 2;
const HITSTOP_BIG_FRAMES = 3;

// The dodge, in every style
const ROLL_S = 0.4;
const ROLL_MS = 9.5;
const ROLL_SAFE_S = 0.25; // nothing touches you for this long

// World: Dad 'n Me
const JAB_S = 0.18;
const JAB_REACH_M = 1.3;
const JAB_MS = 3.2;
const KICK_S = 0.32;
const KICK_REACH_M = 1.5;
const KICK_MS = 7.5;
const GRAB_AFTER_S = 0.22; // hold the button this long and you pick up what's in front of you
const GRAB_REACH_M = 1.8;
const THROW_MS = 14; // a thrown thing's speed, before its heft
const THROW_UP_MS = 4.5;
const CLUB_S = 0.34;
const CLUB_REACH_M = 2.3;
const CLUB_MS = 10;
const CRATE_SWINGS = 3; // a crate swung as a club breaks after this many hits

// Floppy: Gang Beasts
const HAYMAKER_S = 0.5; // a wind-up and a lurch: the hit lands at HAYMAKER_HIT of it
const HAYMAKER_HIT = 0.55;
const HAYMAKER_MS = 4; // its push standing still
const HAYMAKER_PER_MS = 1.1; // and this much more per m/s you were moving
const LURCH_MS = 6; // the swing throws you forward too
const DRAG_M = 1.4; // a grabbed thing trails this far from you, on a spring
const DRAG_SPRING = 60;
const SPIN_ACCEL = 18; // rad/s², spinning up with someone in your hands
const SPIN_MAX = 13; // rad/s
const SPIN_ARMED = 6; // rad/s: spun faster, what you hold knocks people over, and let go it's a throw
const DROPKICK_MS = 9;
const DROPKICK_UP_MS = 5;
const SELF_DOWN_S = 0.9; // a dropkick lands you on your back

// What a hit does to standing people and props
const KNOCK_MS = 4; // a body moving this fast knocks a standing person over when it hits them
const DOWN_S = 1.4;
const RISE_S = 0.5;
const STAGGER_S = 0.45;
const GAS_BOOM_MS = 8; // a gas bottle hit or landing this hard goes up
const BOOM_M = 4.5;
const BOOM_MS = 13;

/** How a kind is built, and how it flies: heft scales a throw (heavier goes slower), mass shares a collision. */
const KINDS: Record<Kind, { r: number; h: number; mass: number; heft: number; bounce: number }> = {
  person: { r: PERSON_R, h: PERSON_H, mass: 3, heft: 0.72, bounce: 0.25 },
  bin: { r: 0.33, h: 0.9, mass: 1.5, heft: 0.95, bounce: 0.3 },
  gnome: { r: 0.2, h: 0.5, mass: 1, heft: 1.1, bounce: 0.35 },
  crate: { r: 0.4, h: 0.8, mass: 2.5, heft: 0.8, bounce: 0.2 },
  gas: { r: 0.2, h: 0.8, mass: 1.5, heft: 0.9, bounce: 0.3 },
  ball: { r: 0.22, h: 0.44, mass: 0.3, heft: 1.6, bounce: 0.72 },
};

export interface Body {
  id: number;
  kind: Kind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  h: number;
  heading: number;
  /** how far it has tipped over (rad: 0 upright, π/2 lying), and which way it tips (rad, a heading) */
  tilt: number;
  tiltTo: number;
  /** how fast it tumbles while flying (rad/s) */
  tumble: number;
  state: PersonState;
  /** seconds in its state */
  t: number;
  /** set by a hit or a throw while it moves fast enough to knock others over */
  thrown: boolean;
  /** a gas bottle thrown from your hands: it goes up when it lands this fast counting its sideways speed, not only its fall */
  armed: boolean;
  /** seconds of white flash left, from a hit */
  flash: number;
  /** where a person wanders around */
  homeX: number;
  homeZ: number;
  goalX: number;
  goalZ: number;
  /** a crate's hits left as a club; a gas bottle that went up is gone */
  uses: number;
  gone: boolean;
}

export interface Wall {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h: number;
}

export interface Player {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  vy: number;
  heading: number;
  onGround: boolean;
  action: Action;
  /** seconds into the action */
  t: number;
  /** how long the action lasts */
  len: number;
  /** which hit of the chain the swing is (0, 1, 2), or which kind of swing */
  step: number;
  swingKind: SwingKind;
  /** whether this swing has landed its hit yet */
  struck: boolean;
  /** seconds left to continue the chain */
  window: number;
  /** a press during a swing, kept for when it ends */
  queued: boolean;
  lungeX: number;
  lungeZ: number;
  /** the body in your hands, or -1 */
  held: number;
  /** how long the hit button has been held (s) */
  holdT: number;
  /** spinning with someone in your hands (rad/s) */
  spin: number;
  /** a lean the drawing shows, which floppy swings throw around (rad), with its speed */
  lean: number;
  leanV: number;
  safe: number;
  /** turned by where you look (first person), not by where you walk: the swing then seeks only in a narrow cone */
  aimed: boolean;
  /** where you look (rad, a heading), when aimed */
  look: number;
}

export const SwingKind = {
  CHAIN: 'chain',
  AIR: 'air',
  LAUNCH: 'launch',
  JAB: 'jab',
  KICK: 'kick',
  CLUB: 'club',
  HAYMAKER: 'haymaker',
} as const;
export type SwingKind = (typeof SwingKind)[keyof typeof SwingKind];

/** What the player wants this step: a move already turned to the world (−1 to 1 on each axis), and the buttons. */
export interface Intent {
  mx: number;
  mz: number;
  jump: boolean;
  dodge: boolean;
  /** the hit button: held now, and pressed or let go since the last step */
  hitHeld: boolean;
  hitPressed: boolean;
  hitReleased: boolean;
  /** the second button: held now, and pressed or let go since the last step */
  specialHeld: boolean;
  specialPressed: boolean;
  specialReleased: boolean;
  /** where you look (rad, a heading), in first person: you face it whenever you're free to turn, and walk sideways */
  face?: number;
  /** running: the game's Shift */
  run?: boolean;
}

export interface Options {
  hitPause: boolean;
  lunge: boolean;
}

export interface World {
  style: Style;
  options: Options;
  bodies: Body[];
  walls: Wall[];
  player: Player;
  fx: Fx[];
  /** steps left in a hit pause: the drawing goes on, the rules wait */
  hitstop: number;
  /** hits landed one after another, each within COMBO_KEEP_S of the last */
  combo: number;
  comboT: number;
  knockedOver: number;
  rnd: () => number;
}

const COMBO_KEEP_S = 1.4;
export const ARENA_M = 16; // the floor runs from −ARENA_M to ARENA_M on both axes

/** A small seeded stream, so every reset lays the sandbox out the same. */
function makeRnd(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const angleTo = (dx: number, dz: number) => Math.atan2(dx, -dz);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function newBody(id: number, kind: Kind, x: number, z: number): Body {
  const k = KINDS[kind];
  return {
    id,
    kind,
    x,
    y: 0,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    r: k.r,
    h: k.h,
    heading: 0,
    tilt: 0,
    tiltTo: 0,
    tumble: 0,
    state: PersonState.STAND,
    t: 0,
    thrown: false,
    armed: false,
    flash: 0,
    homeX: x,
    homeZ: z,
    goalX: x,
    goalZ: z,
    uses: CRATE_SWINGS,
    gone: false,
  };
}

/** A fresh sandbox: people standing about a small square, props among them, a few brick walls to hit things against. */
export function newWorld(style: Style, options: Options): World {
  const rnd = makeRnd(7);
  const bodies: Body[] = [];
  const add = (kind: Kind, x: number, z: number) => bodies.push(newBody(bodies.length, kind, x, z));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    add(Kind.PERSON, Math.cos(a) * (4 + rnd() * 5), Math.sin(a) * (4 + rnd() * 5));
  }
  const props: [Kind, number, number][] = [
    [Kind.BIN, -3, 2],
    [Kind.BIN, 5, -5],
    [Kind.GNOME, -1.5, -2.5],
    [Kind.GNOME, 2, 3],
    [Kind.GNOME, -6, -6],
    [Kind.CRATE, 3, -1.5],
    [Kind.CRATE, -7, 4],
    [Kind.GAS, 7.5, 3],
    [Kind.GAS, -4.5, -8],
    [Kind.BALL, 0, -5],
  ];
  for (const [kind, x, z] of props) add(kind, x, z);
  const walls: Wall[] = [
    { x0: -ARENA_M - 1, x1: -ARENA_M, z0: -ARENA_M, z1: ARENA_M, h: 1.2 },
    { x0: ARENA_M, x1: ARENA_M + 1, z0: -ARENA_M, z1: ARENA_M, h: 1.2 },
    { x0: -ARENA_M, x1: ARENA_M, z0: -ARENA_M - 1, z1: -ARENA_M, h: 1.2 },
    { x0: -ARENA_M, x1: ARENA_M, z0: ARENA_M, z1: ARENA_M + 1, h: 1.2 },
    { x0: -10, x1: -6, z0: -11, z1: -10.2, h: 1 },
    { x0: 8, x1: 8.8, z0: -4, z1: 2, h: 1 },
    { x0: -2, x1: 2, z0: 9, z1: 9.8, h: 0.6 },
  ];
  const player: Player = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    heading: 0,
    onGround: true,
    action: Action.IDLE,
    t: 0,
    len: 0,
    step: 0,
    swingKind: SwingKind.CHAIN,
    struck: false,
    window: 0,
    queued: false,
    lungeX: 0,
    lungeZ: 0,
    held: -1,
    holdT: 0,
    spin: 0,
    lean: 0,
    leanV: 0,
    safe: 0,
    aimed: false,
    look: 0,
  };
  return { style, options, bodies, walls, player, fx: [], hitstop: 0, combo: 0, comboT: 0, knockedOver: 0, rnd };
}

function emit(w: World, kind: FxKind, x: number, y: number, z: number, heading = 0, reach = 0, width = 0) {
  w.fx.push({ kind, x, y, z, heading, reach, width });
}

function pause(w: World, frames: number) {
  if (w.options.hitPause) w.hitstop = Math.max(w.hitstop, frames);
}

function counted(w: World) {
  w.combo = w.comboT > 0 ? w.combo + 1 : 1;
  w.comboT = COMBO_KEEP_S;
}

/**
 * Throws a body: a person goes over into a tumble, a prop flies, a gas bottle hit hard enough goes up. One `released`
 * from your hands goes up only when it lands or meets a wall (stepBody), not as it leaves them: a throw (letGo's `armed`)
 * as it lands fast, a drop only when it falls hard.
 */
function launch(w: World, b: Body, vx: number, vy: number, vz: number, released = false) {
  if (b.kind === Kind.GAS && !released && Math.hypot(vx, vy, vz) >= GAS_BOOM_MS) {
    boom(w, b);
    return;
  }
  b.vx = vx;
  b.vy = vy;
  b.vz = vz;
  b.thrown = true;
  b.armed = false;
  b.flash = 0.12;
  b.tiltTo = angleTo(vx, vz);
  b.tumble = 6 + Math.hypot(vx, vz) * 1.2;
  if (b.kind === Kind.PERSON) {
    if (b.state !== PersonState.FLYING) w.knockedOver++;
    b.state = PersonState.FLYING;
    b.t = 0;
  } else {
    b.y = Math.max(b.y, 0.01);
  }
}

/** Shoves a standing person without knocking them over: a flinch and a slide. */
function stagger(b: Body, vx: number, vz: number) {
  if (b.kind !== Kind.PERSON || b.state === PersonState.FLYING || b.state === PersonState.HELD) {
    b.vx += vx;
    b.vz += vz;
    return;
  }
  b.state = PersonState.STAGGER;
  b.t = 0;
  b.vx = vx;
  b.vz = vz;
  b.flash = 0.12;
  b.tiltTo = angleTo(vx, vz);
}

function boom(w: World, gas: Body) {
  gas.gone = true;
  emit(w, FxKind.BOOM, gas.x, gas.y + 0.4, gas.z);
  pause(w, HITSTOP_BIG_FRAMES);
  if (w.player.held === gas.id) w.player.held = -1;
  for (const b of w.bodies) {
    if (b.gone || b === gas) continue;
    const dx = b.x - gas.x;
    const dz = b.z - gas.z;
    const d = Math.hypot(dx, dz);
    if (d > BOOM_M) continue;
    const s = BOOM_MS * (1 - d / BOOM_M) + 3;
    const nx = d > 0.01 ? dx / d : 1;
    const nz = d > 0.01 ? dz / d : 0;
    if (w.player.held === b.id) dropHeld(w);
    launch(w, b, nx * s, s * 0.6, nz * s);
  }
  const p = w.player;
  const dx = p.x - gas.x;
  const dz = p.z - gas.z;
  const d = Math.hypot(dx, dz);
  if (d < BOOM_M && p.safe <= 0) {
    const s = BOOM_MS * (1 - d / BOOM_M) * 0.8 + 3;
    p.vx = (dx / (d || 1)) * s;
    p.vz = (dz / (d || 1)) * s;
    p.vy = s * 0.5;
    p.onGround = false;
    floorPlayer(w, SELF_DOWN_S + 0.4);
  }
}

/** Lets what you hold drop where it is: a held body stands again, or it would hang in the air (stepBody skips HELD). */
function dropHeld(w: World) {
  const p = w.player;
  if (p.held < 0) return;
  const b = w.bodies[p.held];
  if (b.state === PersonState.HELD) b.state = PersonState.STAND;
  p.held = -1;
}

function floorPlayer(w: World, s: number) {
  const p = w.player;
  dropHeld(w);
  p.action = Action.DOWN;
  p.t = 0;
  p.len = s;
  p.spin = 0;
}

/** The bodies a swing from the player reaches: within `reach` and `width` of where they face, not in their hands. */
function inArc(w: World, reach: number, width: number, heading: number) {
  const p = w.player;
  const out: Body[] = [];
  for (const b of w.bodies) {
    if (b.gone || b.id === p.held) continue;
    const dx = b.x - p.x;
    const dz = b.z - p.z;
    const d = Math.hypot(dx, dz) - b.r;
    if (d > reach) continue;
    if (Math.abs(b.y - p.y) > 2.2) continue;
    if (d > 0.2 && Math.abs(wrap(angleTo(dx, dz) - heading)) > width / 2) continue;
    out.push(b);
  }
  return out;
}

/** The nearest body in front of the player within `reach` and `cone` (either side), or null; people first when asked. */
function nearestAhead(w: World, reach: number, cone: number, peopleOnly: boolean) {
  const p = w.player;
  let best: Body | null = null;
  let bestD = Infinity;
  for (const b of w.bodies) {
    if (b.gone || b.id === p.held) continue;
    if (peopleOnly && b.kind !== Kind.PERSON) continue;
    const dx = b.x - p.x;
    const dz = b.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > reach + b.r || d < 0.01) continue;
    if (Math.abs(wrap(angleTo(dx, dz) - p.heading)) > cone) continue;
    if (d < bestD) {
      best = b;
      bestD = d;
    }
  }
  return best;
}

function startSwing(w: World, kind: SwingKind, len: number, step = 0) {
  const p = w.player;
  p.action = Action.SWING;
  p.swingKind = kind;
  p.t = 0;
  p.len = len;
  p.step = step;
  p.struck = false;
  p.queued = false;
  p.lungeX = 0;
  p.lungeZ = 0;
  // from your eyes every swing starts where you look, a chain's next hit too, not where the last one lunged
  if (p.aimed) p.heading = p.look;
  // The lunge: turn to the nearest target and close up to LUNGE_M of the gap over the swing's first 40%.
  const lunges = kind === SwingKind.CHAIN || kind === SwingKind.AIR || kind === SwingKind.LAUNCH;
  if (lunges && w.options.lunge) {
    const cone = p.aimed ? AIM_CONE : SEEK_CONE;
    const target = nearestAhead(w, SEEK_M, cone, true) ?? nearestAhead(w, SEEK_M, cone, false);
    if (target) {
      const dx = target.x - p.x;
      const dz = target.z - p.z;
      const d = Math.hypot(dx, dz);
      p.heading = angleTo(dx, dz);
      const go = Math.min(LUNGE_M, Math.max(0, d - target.r - 0.75));
      const s = go / (0.4 * len);
      p.lungeX = (dx / d) * s;
      p.lungeZ = (dz / d) * s;
    }
  }
  const reach = kind === SwingKind.CLUB ? CLUB_REACH_M : kind === SwingKind.JAB ? JAB_REACH_M : SWING_REACH_M;
  emit(w, FxKind.SWING, p.x, p.y + 1.1, p.z, p.heading, reach, SWING_ARC);
}

/** The moment a swing lands: what it hits and what each hit does, by the swing's kind. */
function strike(w: World) {
  const p = w.player;
  const fx = Math.sin(p.heading);
  const fz = -Math.cos(p.heading);
  const kind = p.swingKind;
  const reach =
    kind === SwingKind.CLUB
      ? CLUB_REACH_M
      : kind === SwingKind.JAB
        ? JAB_REACH_M
        : kind === SwingKind.KICK
          ? KICK_REACH_M
          : SWING_REACH_M;
  const width = kind === SwingKind.JAB || kind === SwingKind.KICK ? SWING_ARC * 0.6 : SWING_ARC;
  const hits = inArc(w, reach, width, p.heading);
  let big = false;
  for (const b of hits) {
    switch (kind) {
      case SwingKind.CHAIN:
        if (p.step < 2) stagger(b, fx * STAGGER_MS, fz * STAGGER_MS);
        else {
          launch(w, b, fx * FINISHER_MS, FINISHER_UP_MS, fz * FINISHER_MS);
          big = true;
        }
        break;
      case SwingKind.LAUNCH:
        launch(w, b, fx * 1.2, LAUNCH_UP_MS, fz * 1.2);
        b.tumble = 3;
        big = true;
        break;
      case SwingKind.AIR:
        if (p.step < 2) {
          launch(w, b, fx * 1.4, AIR_HIT_UP_MS, fz * 1.4);
          b.tumble = 4;
        } else {
          launch(w, b, fx * 5, -SPIKE_DOWN_MS, fz * 5);
          big = true;
        }
        break;
      case SwingKind.JAB:
        if (b.kind === Kind.PERSON) stagger(b, fx * JAB_MS, fz * JAB_MS);
        else launch(w, b, fx * JAB_MS * 1.5, 1.5, fz * JAB_MS * 1.5);
        break;
      case SwingKind.KICK: {
        const k = b.kind === Kind.BALL ? 2.2 : 1;
        launch(w, b, fx * KICK_MS * k, 3 * k, fz * KICK_MS * k);
        big = true;
        break;
      }
      case SwingKind.CLUB:
        launch(w, b, fx * CLUB_MS, 4, fz * CLUB_MS);
        big = true;
        break;
      case SwingKind.HAYMAKER: {
        const speed = Math.hypot(p.vx, p.vz);
        const s = HAYMAKER_MS + HAYMAKER_PER_MS * speed;
        if (s >= KNOCK_MS + 2) launch(w, b, fx * s, 3 + speed * 0.3, fz * s);
        else stagger(b, fx * s, fz * s);
        big = s >= KNOCK_MS + 2;
        break;
      }
    }
    counted(w);
  }
  if (hits.length) {
    const b = hits[0];
    emit(w, big ? FxKind.BIG_HIT : FxKind.HIT, b.x, b.y + b.h * 0.6, b.z);
    pause(w, big ? HITSTOP_BIG_FRAMES : HITSTOP_FRAMES);
    if (kind === SwingKind.CLUB && p.held >= 0) {
      const club = w.bodies[p.held];
      if (club.kind === Kind.CRATE && --club.uses <= 0) {
        club.gone = true;
        p.held = -1;
        emit(w, FxKind.BREAK, club.x, club.y, club.z);
      } else if (club.kind === Kind.GAS) {
        p.held = -1;
        boom(w, club);
      } else if (club.kind === Kind.PERSON) club.flash = 0.12;
    }
  }
}

function pickUp(w: World, b: Body) {
  const p = w.player;
  p.held = b.id;
  b.state = PersonState.HELD;
  b.thrown = b.armed = false;
  b.vx = b.vy = b.vz = 0;
  b.tilt = 0;
  emit(w, FxKind.GRAB, b.x, b.y + b.h, b.z);
}

/** Lets go of what you hold, at a speed: `armed` for a real throw, which goes up as it lands, rather than a drop. */
function letGo(w: World, vx: number, vy: number, vz: number, armed = false) {
  const p = w.player;
  const b = w.bodies[p.held];
  p.held = -1;
  b.state = PersonState.STAND;
  launch(w, b, vx, vy, vz, true);
  b.armed = armed;
  if (!b.gone) emit(w, FxKind.THROW, b.x, b.y + 0.5, b.z);
}

function throwHeld(w: World) {
  const p = w.player;
  const b = w.bodies[p.held];
  const s = THROW_MS * KINDS[b.kind].heft;
  letGo(w, Math.sin(p.heading) * s + p.vx * 0.5, THROW_UP_MS, -Math.cos(p.heading) * s + p.vz * 0.5, true);
}

/** The buttons, read by style: what a press, a hold and a release do. */
function readButtons(w: World, i: Intent) {
  const p = w.player;
  const busy = p.action !== Action.IDLE;
  if (i.hitHeld) p.holdT += STEP_S;
  else p.holdT = 0;

  if (i.dodge && p.onGround && (p.action === Action.IDLE || p.action === Action.SWING)) {
    // a dodge cancels a swing: the chain can always be broken off
    const toward = p.aimed ? p.look : p.heading; // with no move held, a roll goes where you look in first person
    const still = !i.mx && !i.mz; // a move along one axis alone keeps its other at 0
    const mx = still ? Math.sin(toward) : i.mx;
    const mz = still ? -Math.cos(toward) : i.mz;
    const m = Math.hypot(mx, mz) || 1;
    p.action = Action.ROLL;
    p.t = 0;
    p.len = ROLL_S;
    p.lungeX = (mx / m) * ROLL_MS;
    p.lungeZ = (mz / m) * ROLL_MS;
    p.heading = angleTo(mx, mz);
    p.safe = ROLL_SAFE_S;
    p.queued = false;
    if (p.held >= 0 && w.style === Style.FLOPPY) letGo(w, p.vx, 1, p.vz);
    return;
  }

  switch (w.style) {
    case Style.SNAPPY:
      if (i.hitPressed) {
        if (p.action === Action.SWING) p.queued = true;
        else if (!busy) {
          // a press soon after a swing ends goes on with the chain; later, it starts again
          const next = p.window > 0 ? p.step + 1 : 0;
          startSwing(w, p.onGround ? SwingKind.CHAIN : SwingKind.AIR, SWING_S[next], next);
        }
      }
      if (i.specialPressed && !busy && p.onGround) startSwing(w, SwingKind.LAUNCH, 0.3);
      break;
    case Style.WORLD:
      if (p.held >= 0) {
        if (i.hitPressed && !busy) throwHeld(w);
        else if (i.specialPressed && !busy) startSwing(w, SwingKind.CLUB, CLUB_S);
        break;
      }
      if (i.hitPressed && !busy) startSwing(w, SwingKind.JAB, JAB_S);
      if (i.hitHeld && p.action !== Action.DOWN && p.holdT >= GRAB_AFTER_S && p.holdT < GRAB_AFTER_S + STEP_S * 1.5) {
        const b = nearestAhead(w, GRAB_REACH_M, Math.PI / 2, false);
        if (b && b.state !== PersonState.FLYING) {
          p.action = Action.IDLE;
          pickUp(w, b);
        }
      }
      if (i.specialPressed && !busy) startSwing(w, SwingKind.KICK, KICK_S);
      break;
    case Style.FLOPPY:
      if (p.held >= 0) {
        if (i.specialHeld && p.action !== Action.SPIN) {
          p.action = Action.SPIN;
          p.t = 0;
        }
        if (p.action === Action.SPIN && i.specialReleased) {
          // let go along the circle: the faster you spun, the further they fly
          const b = w.bodies[p.held];
          const dx = b.x - p.x;
          const dz = b.z - p.z;
          const d = Math.hypot(dx, dz) || 1;
          const tan = p.spin * DRAG_M * 1.25;
          p.action = Action.IDLE;
          letGo(w, (-dz / d) * tan, 3 + p.spin * 0.25, (dx / d) * tan, p.spin > SPIN_ARMED);
          p.spin = 0;
        } else if (i.hitReleased && p.action !== Action.SPIN) {
          const b = w.bodies[p.held];
          letGo(w, b.vx * 1.4, 2.5, b.vz * 1.4);
        }
        break;
      }
      if (i.hitPressed && !busy) {
        startSwing(w, SwingKind.HAYMAKER, HAYMAKER_S);
        p.leanV -= 7;
      }
      if (i.hitHeld && !busy && p.holdT >= GRAB_AFTER_S && p.holdT < GRAB_AFTER_S + STEP_S * 1.5) {
        const b = nearestAhead(w, GRAB_REACH_M, Math.PI / 2, false);
        if (b && b.state !== PersonState.FLYING) {
          p.action = Action.IDLE;
          pickUp(w, b);
        }
      }
      if (i.specialPressed && !busy && p.onGround) {
        p.action = Action.DROPKICK;
        p.t = 0;
        p.len = 0.6;
        p.struck = false;
        p.vx = Math.sin(p.heading) * DROPKICK_MS;
        p.vz = -Math.cos(p.heading) * DROPKICK_MS;
        p.vy = DROPKICK_UP_MS;
        p.onGround = false;
        emit(w, FxKind.SWING, p.x, p.y + 0.8, p.z, p.heading, 1.2, SWING_ARC * 0.5);
      }
      break;
  }
}

function stepPlayer(w: World, i: Intent) {
  const p = w.player;
  p.safe = Math.max(0, p.safe - STEP_S);
  p.window = Math.max(0, p.window - STEP_S);
  p.aimed = i.face !== undefined;
  if (i.face !== undefined) {
    p.look = i.face;
    if (p.action === Action.IDLE) p.heading = i.face;
  }
  readButtons(w, i);

  // moving: you walk when free; a swing roots you except for its lunge, a floppy one lurches
  const free = p.action === Action.IDLE || p.action === Action.SPIN;
  let tx = 0;
  let tz = 0;
  if (free && p.onGround) {
    const slow = (p.held >= 0 ? (w.style === Style.FLOPPY ? 0.6 : 0.8) : 1) * (i.run ? RUN_K : 1);
    tx = i.mx * WALK_MS * slow;
    tz = i.mz * WALK_MS * slow;
    if ((i.mx || i.mz) && p.action !== Action.SPIN && i.face === undefined) p.heading = angleTo(i.mx, i.mz);
  }
  if (p.action === Action.SWING || p.action === Action.ROLL) {
    const lunging = p.action === Action.ROLL || p.t < 0.4 * p.len;
    tx = lunging ? p.lungeX : 0;
    tz = lunging ? p.lungeZ : 0;
    if (p.action === Action.SWING && p.swingKind === SwingKind.HAYMAKER) {
      const l = p.t > HAYMAKER_HIT * p.len - 0.05 && p.t < HAYMAKER_HIT * p.len + 0.12 ? LURCH_MS : 0;
      tx = Math.sin(p.heading) * l + p.vx * 0.9;
      tz = -Math.cos(p.heading) * l + p.vz * 0.9;
    }
  }
  if (p.onGround && p.action !== Action.DROPKICK && p.action !== Action.DOWN) {
    const k = Math.min(1, (WALK_ACCEL * STEP_S) / Math.max(0.01, Math.hypot(tx - p.vx, tz - p.vz)));
    const instant = p.action === Action.ROLL || (p.action === Action.SWING && p.swingKind !== SwingKind.HAYMAKER);
    p.vx = instant ? tx : p.vx + (tx - p.vx) * k;
    p.vz = instant ? tz : p.vz + (tz - p.vz) * k;
  } else if (!p.onGround && p.action === Action.SWING) {
    // a swing in the air still lunges at its target, then hangs
    const lunging = p.t < 0.4 * p.len && (p.lungeX || p.lungeZ);
    p.vx = lunging ? p.lungeX : p.vx * 0.9;
    p.vz = lunging ? p.lungeZ : p.vz * 0.9;
  } else if (!p.onGround && free) {
    // a little steering in the air
    p.vx += (i.mx * WALK_MS - p.vx) * 0.04;
    p.vz += (i.mz * WALK_MS - p.vz) * 0.04;
  } else if (p.action === Action.DOWN && p.onGround) {
    p.vx *= 0.85;
    p.vz *= 0.85;
  }

  if (i.jump && p.onGround && free) {
    p.vy = JUMP_MS;
    p.onGround = false;
  }

  // the action's clock
  if (p.action !== Action.IDLE && p.action !== Action.SPIN) {
    p.t += STEP_S;
    if (p.action === Action.SWING) {
      const at = p.swingKind === SwingKind.HAYMAKER ? HAYMAKER_HIT : 0.45;
      if (!p.struck && p.t >= at * p.len) {
        p.struck = true;
        strike(w);
        if (p.swingKind === SwingKind.LAUNCH) {
          // follow them up, as Kingdom Hearts' launch does
          p.vy = LAUNCH_UP_MS * 0.92;
          p.onGround = false;
        }
        if (p.swingKind === SwingKind.AIR) p.vy = Math.max(p.vy, AIR_HANG_MS);
      }
    }
    if (p.action === Action.DROPKICK && !p.struck) {
      for (const b of inArc(w, 1.0, Math.PI, p.heading)) {
        launch(w, b, p.vx * 1.1, 4, p.vz * 1.1);
        p.struck = true;
        counted(w);
        emit(w, FxKind.BIG_HIT, b.x, b.y + 1, b.z);
        pause(w, HITSTOP_BIG_FRAMES);
      }
    }
    if (p.t >= p.len && (p.action !== Action.DROPKICK || p.onGround)) {
      const was = p.action;
      const kind = p.swingKind;
      p.action = Action.IDLE;
      if (was === Action.DROPKICK) floorPlayer(w, SELF_DOWN_S);
      if (was === Action.SWING && (kind === SwingKind.CHAIN || kind === SwingKind.AIR)) {
        const next = p.step + 1;
        if (p.queued && next < 3) {
          if (kind === SwingKind.AIR && !p.onGround) startSwing(w, SwingKind.AIR, SWING_S[next], next);
          else if (kind === SwingKind.CHAIN) startSwing(w, SwingKind.CHAIN, SWING_S[next], next);
        } else p.window = next < 3 ? COMBO_WINDOW_S : 0;
      }
    }
  }

  // spinning with someone: the floppy hammer throw
  if (p.action === Action.SPIN) {
    p.spin = Math.min(SPIN_MAX, p.spin + SPIN_ACCEL * STEP_S);
    p.heading = wrap(p.heading + p.spin * STEP_S);
  }

  // gravity and the ground
  p.vy -= GRAVITY * STEP_S;
  p.x += p.vx * STEP_S;
  p.y += p.vy * STEP_S;
  p.z += p.vz * STEP_S;
  if (p.y <= 0) {
    p.y = 0;
    p.vy = 0;
    if (!p.onGround) p.window = 0;
    p.onGround = true;
  } else p.onGround = false;
  pushOutOfWalls(w.walls, p, PERSON_R, PERSON_H, false);

  // the lean the drawing shows: a spring, kicked by floppy swings and by your speed
  const target = w.style === Style.FLOPPY ? Math.hypot(p.vx, p.vz) * 0.06 : 0;
  p.leanV += ((target - p.lean) * 90 - p.leanV * (w.style === Style.FLOPPY ? 6 : 20)) * STEP_S;
  p.lean += p.leanV * STEP_S;

  // what you hold: above your head, or dragged behind on a spring when floppy
  if (p.held >= 0) {
    const b = w.bodies[p.held];
    if (w.style === Style.FLOPPY) {
      const ax = p.x + Math.sin(p.heading) * DRAG_M;
      const az = p.z - Math.cos(p.heading) * DRAG_M;
      if (p.action === Action.SPIN) {
        b.x = ax;
        b.z = az;
        b.vx = Math.cos(p.heading) * p.spin * DRAG_M;
        b.vz = Math.sin(p.heading) * p.spin * DRAG_M;
        b.y = 0.6;
        b.thrown = p.spin > SPIN_ARMED;
      } else {
        b.vx += ((ax - b.x) * DRAG_SPRING - b.vx * 9) * STEP_S;
        b.vz += ((az - b.z) * DRAG_SPRING - b.vz * 9) * STEP_S;
        b.x += b.vx * STEP_S;
        b.z += b.vz * STEP_S;
        b.y = 0.35;
        b.thrown = false;
      }
      b.tilt = 1.2;
      b.tiltTo = p.heading + Math.PI;
    } else {
      b.x = p.x;
      b.z = p.z;
      b.y = p.y + PERSON_H + 0.1;
      b.vx = p.vx;
      b.vz = p.vz;
      b.tilt = b.kind === Kind.PERSON ? Math.PI / 2 : 0;
      b.tiltTo = p.heading + Math.PI / 2;
      b.heading = p.heading;
    }
  }
}

function pushOutOfWalls(
  walls: readonly Wall[],
  b: { x: number; y: number; z: number; vx: number; vz: number },
  r: number,
  h: number,
  bounces: boolean,
) {
  let hit = 0;
  for (const wl of walls) {
    if (b.y > wl.h) continue;
    const cx = Math.max(wl.x0, Math.min(b.x, wl.x1));
    const cz = Math.max(wl.z0, Math.min(b.z, wl.z1));
    const dx = b.x - cx;
    const dz = b.z - cz;
    const d = Math.hypot(dx, dz);
    if (d >= r || h <= 0) continue;
    const nx = d > 1e-4 ? dx / d : 0;
    const nz = d > 1e-4 ? dz / d : 1;
    b.x = cx + nx * r;
    b.z = cz + nz * r;
    const vn = b.vx * nx + b.vz * nz;
    if (vn < 0) {
      const k = bounces ? 1.5 : 1;
      b.vx -= vn * nx * k;
      b.vz -= vn * nz * k;
      hit = Math.max(hit, -vn);
    }
  }
  return hit;
}

function stepBody(w: World, b: Body) {
  if (b.gone || b.state === PersonState.HELD) return;
  const k = KINDS[b.kind];
  b.flash = Math.max(0, b.flash - STEP_S);
  b.t += STEP_S;
  const airborne = b.y > 0.001 || b.vy > 0;

  if (b.kind === Kind.PERSON) {
    switch (b.state) {
      case PersonState.STAND: {
        // wander: walk to a spot near home, stand a while, pick another
        const dx = b.goalX - b.x;
        const dz = b.goalZ - b.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.3) {
          b.vx = b.vz = 0;
          if (w.rnd() < 0.01) {
            b.goalX = b.homeX + (w.rnd() - 0.5) * 8;
            b.goalZ = b.homeZ + (w.rnd() - 0.5) * 8;
          }
        } else {
          b.vx = (dx / d) * 1.2;
          b.vz = (dz / d) * 1.2;
          b.heading = angleTo(dx, dz);
        }
        b.tilt = Math.max(0, b.tilt - 6 * STEP_S);
        break;
      }
      case PersonState.STAGGER:
        b.tilt = 0.35 * Math.max(0, 1 - b.t / STAGGER_S);
        b.vx *= 0.88;
        b.vz *= 0.88;
        if (b.t > STAGGER_S) {
          b.state = PersonState.STAND;
          b.t = 0;
        }
        break;
      case PersonState.FLYING:
        if (airborne || Math.hypot(b.vx, b.vz) > 1.2) b.tilt += b.tumble * STEP_S;
        else {
          b.state = PersonState.DOWN;
          b.t = 0;
        }
        break;
      case PersonState.DOWN:
        b.tilt += (Math.PI / 2 - (b.tilt % Math.PI)) * Math.min(1, 12 * STEP_S);
        b.vx *= 0.85;
        b.vz *= 0.85;
        if (b.t > DOWN_S) {
          b.state = PersonState.RISING;
          b.t = 0;
          b.tilt = Math.PI / 2;
          b.thrown = false;
        }
        break;
      case PersonState.RISING:
        b.tilt = (Math.PI / 2) * (1 - b.t / RISE_S);
        if (b.t > RISE_S) {
          b.state = PersonState.STAND;
          b.t = 0;
          b.tilt = 0;
          b.goalX = b.x;
          b.goalZ = b.z;
        }
        break;
    }
  } else if (airborne || Math.hypot(b.vx, b.vz) > 0.5) {
    b.tilt += b.tumble * STEP_S * (airborne ? 1 : 0.3);
  } else if (b.kind !== Kind.BALL) {
    // a prop comes to rest upright or on its side, whichever it's nearer
    const flat = Math.round(b.tilt / (Math.PI / 2)) * (Math.PI / 2);
    b.tilt += (flat - b.tilt) * Math.min(1, 10 * STEP_S);
  }

  if (b.state !== PersonState.STAND || b.y > 0) b.vy -= GRAVITY * STEP_S;
  b.x += b.vx * STEP_S;
  b.y += b.vy * STEP_S;
  b.z += b.vz * STEP_S;
  if (b.y < 0) {
    const fall = -b.vy;
    b.y = 0;
    // a throw counts its whole speed: a spin release lands falling slowly but flying sideways fast. A drop counts
    // only its fall, so letting go of a dragged bottle on the run doesn't set it off at your feet
    const hard = b.armed ? Math.hypot(b.vx, fall, b.vz) : fall;
    if (b.kind === Kind.GAS && b.thrown && hard > GAS_BOOM_MS) {
      boom(w, b);
      return;
    }
    b.vy = fall > 3 ? fall * k.bounce : 0;
    if (fall > 8) emit(w, FxKind.THUD, b.x, 0, b.z);
  }
  // a standing person sets their own speed; a prop on the ground always slides to a stop (props are always STAND)
  if (b.y <= 0.001 && (b.kind !== Kind.PERSON || b.state !== PersonState.STAND)) {
    const f = b.kind === Kind.BALL ? 0.6 : 5;
    const keep = Math.exp(-f * STEP_S);
    b.vx *= keep;
    b.vz *= keep;
  }
  const wallHit = pushOutOfWalls(w.walls, b, b.r, b.h, true);
  if (wallHit > 6) {
    emit(w, FxKind.THUD, b.x, b.y + 0.5, b.z);
    if (b.kind === Kind.GAS && b.thrown) boom(w, b);
    else if (b.kind === Kind.PERSON && b.state !== PersonState.FLYING) launch(w, b, b.vx, 2, b.vz);
  }
  if (Math.hypot(b.vx, b.vy, b.vz) < 2) b.thrown = b.armed = false;
}

/** Bodies meeting: they push apart, and a fast one knocks over a standing person or sends a prop flying. */
function collide(w: World) {
  const bs = w.bodies;
  for (let i = 0; i < bs.length; i++) {
    const a = bs[i];
    if (a.gone) continue;
    for (let j = i + 1; j < bs.length; j++) {
      const b = bs[j];
      if (b.gone) continue;
      const heldPair = w.player.held === a.id || w.player.held === b.id;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      const reach = a.r + b.r;
      if (d >= reach || d < 1e-4) continue;
      if (a.y > b.y + b.h || b.y > a.y + a.h) continue;
      const nx = dx / d;
      const nz = dz / d;
      const ka = KINDS[a.kind].mass;
      const kb = KINDS[b.kind].mass;
      const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; // closing speed, positive when a runs into b
      const fast = (a.thrown || b.thrown) && rel > KNOCK_MS;
      if (fast) {
        // the thrown one gives the other most of its speed, as a thrown bin bowls a person over
        const aHits = a.thrown && (!b.thrown || Math.hypot(a.vx, a.vz) >= Math.hypot(b.vx, b.vz));
        const [hitter, hit, sign]: [Body, Body, number] = aHits ? [a, b, 1] : [b, a, -1];
        const share = (2 * KINDS[hitter.kind].mass) / (ka + kb);
        const s = Math.abs(rel) * Math.min(1.1, share);
        if (w.player.held !== hit.id) {
          launch(w, hit, nx * sign * s, 2.5 + s * 0.15, nz * sign * s);
          counted(w);
          emit(w, FxKind.HIT, hit.x, hit.y + hit.h * 0.6, hit.z);
          pause(w, HITSTOP_FRAMES);
        }
        if (!heldPair || w.player.held !== hitter.id) {
          hitter.vx *= 0.45;
          hitter.vz *= 0.45;
        }
      } else if (rel > 0 && !heldPair) {
        const jx = rel * nx;
        const jz = rel * nz;
        a.vx -= jx * (kb / (ka + kb));
        a.vz -= jz * (kb / (ka + kb));
        b.vx += jx * (ka / (ka + kb));
        b.vz += jz * (ka / (ka + kb));
      }
      // push apart, the lighter one further; a held one doesn't move
      const over = reach - d;
      const aMoves = w.player.held === a.id ? 0 : kb / (ka + kb);
      const bMoves = w.player.held === b.id ? 0 : ka / (ka + kb);
      a.x -= nx * over * aMoves;
      a.z -= nz * over * aMoves;
      b.x += nx * over * bMoves;
      b.z += nz * over * bMoves;
    }
  }
  // the player walks through nothing: they nudge people and props, and run a ball along
  const p = w.player;
  for (const b of bs) {
    if (b.gone || b.id === p.held) continue;
    const dx = b.x - p.x;
    const dz = b.z - p.z;
    const d = Math.hypot(dx, dz);
    const reach = PERSON_R + b.r;
    if (d >= reach || d < 1e-4 || b.y > p.y + PERSON_H || p.y > b.y + b.h) continue;
    const nx = dx / d;
    const nz = dz / d;
    if (b.kind === Kind.BALL) {
      const s = Math.max(4, Math.hypot(p.vx, p.vz) * 1.6);
      b.vx = nx * s;
      b.vz = nz * s;
      b.vy = 1.5;
      b.y = 0.01;
      b.thrown = s > 6;
    }
    b.x = p.x + nx * reach;
    b.z = p.z + nz * reach;
  }
}

/** One fixed step of 1/60 s. During a hit pause the rules wait: the drawing keeps going, and shakes. */
export function step(w: World, i: Intent) {
  if (w.hitstop > 0) {
    w.hitstop--;
    return;
  }
  w.comboT = Math.max(0, w.comboT - STEP_S);
  if (w.comboT === 0) w.combo = 0;
  stepPlayer(w, i);
  for (const b of w.bodies) stepBody(w, b);
  collide(w);
}

export const FIXED_STEP_S = STEP_S;
