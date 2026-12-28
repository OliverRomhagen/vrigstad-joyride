// Gateways (#2211): places and people in the village where E switches you into a mode, as open-world games have, such
// as Lillebror lending you his RC toys by the car park south of Torget. Each gateway is plain data: what the prompt says, the
// console lines it runs on the way in, the lab experiment it needs, if any, and who stands at it. Where it stands is
// fixed (Lillebror's spot) or worked out from the world (a raceway's start) by the site functions below. The page module that runs them is
// src/game/gateways.ts. A feat PR that adds a mode places its gateway here too, where a place for one makes sense.

import { CROUCH_KEY } from '#game/car-keys';
import { NoteId } from './notes';
import { ACROSS_HEADING, GUN_BENCH, PAVILION, rangeAt } from './shooting-range';

/** The gateways, by id: kebab-case, as people read them in a link (`?gateway=`) and the test hook. */
export const GatewayId = {
  RC_STAND: 'rc-stand',
  HAGABANAN: 'hagabanan',
  SKJUTBANAN: 'skjutbanan',
  ARENA: 'arena',
  GILLET_NOTICE: 'gillet-notice',
  BOSSMAKARN: 'bossmakarn',
} as const;
export type GatewayId = (typeof GatewayId)[keyof typeof GatewayId];

/** Who stands at a gateway, drawn there; a gateway without one is its ring alone. */
export const GatewayHost = { LILLEBROR: 'lillebror', GUNNAR: 'gunnar' } as const;
export type GatewayHost = (typeof GatewayHost)[keyof typeof GatewayHost];

/** One gateway: what it offers and what it runs. Where it stands is its site's. */
export interface Gateway {
  readonly id: GatewayId;
  /** the mode's name, as the HUD, the menu and the lab notice show it */
  readonly name: string;
  /** what the E prompt offers on the way in, after the key */
  readonly enter: string;
  /** what the E prompt offers while you are in its mode, after the key */
  readonly leave: string;
  /** console lines run on the way in, as a key press: a showcase macro for a mode (`macro hagabanan`), or its own lines */
  readonly lines: string;
  /** console lines that tidy up the mode's own things on the way out (the RC remote put down), before you're put back beside it */
  readonly leaveLines?: string;
  /** the lab experiment its mode needs (an id in LAB_EXPERIMENTS): a notice first, and a reload when it's off */
  readonly lab?: string;
  readonly host?: GatewayHost;
  /** the note pinned up at it (sim/notes.ts): E opens it to read first, and its button is the way in */
  readonly note?: NoteId;
  /** what the host says, or the toast says, on the way in and on the way out, in turn, a line each time */
  readonly saysIn: readonly string[];
  readonly saysOut: readonly string[];
  /** said when getting caught (Gripen!) ends its mode; a knock-out or going back to Torget ends it without a line */
  readonly saysEnded: string;
}

/** A gateway where it stands: the spot E is pressed at, and the way it faces (radians: 0 north, π/2 east). */
export interface GatewaySite {
  readonly gateway: Gateway;
  readonly x: number;
  readonly z: number;
  readonly h: number;
}

/** how near a gateway you press E (m): a step inside its ring, which is drawn this wide */
export const GATEWAY_REACH_M = 1.6;
/** where leaving puts you: this far in front of the gateway, facing it (m) */
export const GATEWAY_BACK_M = 1.2;
/** the URL parameter a lab gateway's reload carries, so its way in runs once the page is back and the lab's code is in */
export const GATEWAY_PARAM = 'gateway';

// the arena's way in and out, from Gunnar at the range or his notice at Torget: the `arena` mode (in front of Halmgubben
// with the pickadoll lent, the village switched off), then its setup screen; out, the village back and the pickadoll with
// the range
const ARENA_LINES = 'macro arena; arena setup',
  ARENA_LEAVE_LINES = 'arena off',
  // the arena's one word on crouching, which no other text says: bales hide you only crouched
  ARENA_RULES = `Crouch behind a bale to hide: ${CROUCH_KEY.LABEL}, or the Crouch button.`;

/** The gateways that switch you into the arena: Gunnar, and his notice. */
export const ARENA_GATEWAYS: readonly GatewayId[] = [GatewayId.ARENA, GatewayId.GILLET_NOTICE];

export const GATEWAYS: readonly Gateway[] = [
  {
    id: GatewayId.RC_STAND,
    name: 'RC toys',
    enter: "Borrow Lillebror's RC toys",
    leave: 'Give the RC toys back',
    lines: 'go rc; rc setup', // behind the plane at the stand, the remote put down, and Lillebror's screen: a toy, its build, and free roam or its challenge
    leaveLines: 'go rc', // the remote put down and the plane brought home, whatever you were flying
    lab: 'rc', // a gate of lab rc too, beside its lab.on('rc') checks: the gateway shows its notice and reloads with it on
    host: GatewayHost.LILLEBROR,
    saysIn: [
      'Lillebror: ”Du får låna dom. Men krascha inte planet, va!”',
      'Lillebror: ”Okej, men inte i sjön mä bilen. Dä har hänt förr.”',
      'Lillebror: ”Var rädd om dom, annars säjer ja te brorsan!”',
    ],
    saysOut: [
      'Lillebror: ”Tebaks? Bra. Dom ä mina, ändå.”',
      'Lillebror: ”Äntligen! Nu ä dä min tur.”',
      'Lillebror: ”Tack för lånet. Du får låna igen. Kanske.”',
    ],
    saysEnded: 'Lillebror: ”Haha, där åkte du dit! Ge hit, nu ä dä min tur.”',
  },
  {
    id: GatewayId.HAGABANAN,
    name: "Hagabanan's motocross",
    enter: 'Ride the motocross',
    leave: 'Leave the motocross',
    lines: 'macro hagabanan', // the `hagabanan` mode: on the bike at the start gate
    saysIn: ["Hagabanan's motocross: you're on the bike at the start gate."],
    saysOut: ["You've left Hagabanan's motocross."],
    saysEnded: "You're out of Hagabanan's motocross.",
  },
  {
    id: GatewayId.SKJUTBANAN,
    name: 'Skjutbanan',
    enter: 'Borrow a weapon at the range',
    leave: 'Give the weapon back',
    lines: 'macro skjutbanan', // the `skjutbanan` mode: at the weapon table with the pickadoll lent
    leaveLines: 'practice off', // the lent weapon back, and what you own stays
    saysIn: ["Skjutbanan: the pickadoll is yours while you're on the range. E at a gun on the table swaps it."],
    saysOut: ['The weapon is back with the range.'],
    saysEnded: 'The range took its weapon back.',
  },
  {
    id: GatewayId.ARENA,
    name: 'The arena',
    enter: 'Join the guild: into the arena',
    leave: 'Leave the arena',
    lines: ARENA_LINES,
    leaveLines: ARENA_LEAVE_LINES,
    host: GatewayHost.GUNNAR,
    // his lines from the writer agent (docs/plans/npc-drafts/galne-gunnar.md), then the arena's one word on crouching
    saysIn: [
      `Gunnar: ”Ansökan bifalles. Här ä ditt medlemskort.” ${ARENA_RULES}`,
      `Gunnar: ”Avgiften? Den efterskänks. Styrelsen ä enig.” ${ARENA_RULES}`,
      `Gunnar: ”Välkommen. Du ä första levande medlemmen på länge.” ${ARENA_RULES}`,
    ],
    saysOut: [
      'Gunnar: ”Mötet ajourneras. Kom tebaks te årsmötet!”',
      'Gunnar: ”Hälsa i byn att gillet lever!”',
      'Gunnar: ”Bössan stannar hos gillet. Du ä alltid välkommen.”',
    ],
    saysEnded: 'Gunnar: ”Polisen i hälarna? Kom tebaks när du ä ensam.”',
  },
  {
    id: GatewayId.GILLET_NOTICE,
    name: 'The arena',
    enter: "Go to the guild's arena",
    leave: 'Leave the arena',
    lines: ARENA_LINES,
    leaveLines: ARENA_LEAVE_LINES,
    note: NoteId.GILLET,
    saysIn: [`The arena: no traffic, people or police while you are in it. Shoot Halmgubben. ${ARENA_RULES}`],
    saysOut: ["You've left the arena: the village is back."],
    saysEnded: "You're out of the arena.",
  },
  {
    id: GatewayId.BOSSMAKARN,
    name: 'Bössmakarn',
    enter: 'Build a gun at the bench',
    leave: 'Leave the gun bench',
    lines: 'macro bossmakarn', // the `bossmakarn` mode: at the gun bench, the gun in your hand in the vise
    leaveLines: 'practice off', // a gun the range lent you goes back, and what you own stays
    saysIn: ['Bössmakarn: take the gun apart and build it again. E at the vise opens the bench.'],
    saysOut: ['You’ve left the gun bench. Your build stays on the gun.'],
    saysEnded: 'You’re away from the gun bench.',
  },
];

/** The gateway with this id. */
export function gatewayById(id: string): Gateway | null {
  return GATEWAYS.find(g => g.id === id) ?? null;
}

/**
 * Where Lillebror stands for the RC toys (world, m): with his back to Torggrillen's west wall, facing the quay. Out of
 * sight from where you start, clear of the kiosk's back hatch in the same wall, and well out of the toys' reach, so E
 * there is his. He needn't stand by the toys: his way in (`go rc`) puts you at them.
 */
export const RC_HOST_AT = { x: -26.3, z: 54.9, h: -1.38 };

/**
 * The RC toys' stand (world, m): where the lab puts its car, and where Lillebror's way in puts you. Behind Torggrillen,
 * 5 m in from the quay and with their backs to it, so a toy sets off over the yard and the stands of the others in a
 * room (standFor in rc-lab.ts) line up along the quay, not out over the water.
 */
export const RC_STAND_SPOT = { x: -31.4, z: 53.2, h: 2.48 };

/**
 * The RC stand's gateway: Lillebror where `at` says. Fixed, not read from the lab, so he stands there while the lab is off
 * too, to switch it on.
 */
export function rcStandSite(at: { x: number; z: number; h: number } = RC_HOST_AT): GatewaySite {
  return { gateway: gatewayById(GatewayId.RC_STAND)!, x: at.x, z: at.z, h: at.h };
}

/** how far beside and behind a raceway's start its gateway stands (m): off the straight, so a bike waiting there isn't in it */
const RACE_SIDE_M = 4,
  RACE_BACK_M = 2;

/** Hagabanan's gateway: beside its start, to the right of the way the straight runs and a little behind, facing across it. */
export function hagabananSite(start: { x: number; z: number; h: number }): GatewaySite {
  const fx = Math.sin(start.h),
    fz = -Math.cos(start.h); // down the straight
  return {
    gateway: gatewayById(GatewayId.HAGABANAN)!,
    x: start.x - fz * RACE_SIDE_M - fx * RACE_BACK_M, // right of the way it runs is (−fz, fx)
    z: start.z + fx * RACE_SIDE_M - fz * RACE_BACK_M,
    h: start.h - Math.PI / 2, // facing left, across the straight
  };
}

/** how far in front of the pavilion's open side the range's gateway stands (m): out of its shade, by the rack */
const PAVILION_FRONT_M = 1.5;

/**
 * Skjutbanan's gateway: in front of the pavilion at the right-hand end of the firing line, facing along it, so leaving
 * puts you a step towards the lanes. Clear of the round's spot on the firing line, so E there still starts a round.
 */
export function skjutbananSite(): GatewaySite {
  return {
    gateway: gatewayById(GatewayId.SKJUTBANAN)!,
    ...rangeAt(PAVILION.acrossM, PAVILION.downM + PAVILION.depthM / 2 + PAVILION_FRONT_M),
    h: ACROSS_HEADING,
  };
}

/**
 * Where Galne Gunnar stands at the range (the range's frame, m): at the edge of the parking, 12 m behind the firing line
 * and out of its line of fire, facing up it towards the parking and the cart track's end, so he is the first person you
 * meet arriving, before the club's ground. The path from the parking to the firing line passes a step in front of him,
 * just out of his reach, and the range's other E spots are 15 m or more away. From the level-designer agent.
 */
const GUNNAR_AT = { acrossM: -4, downM: -12 };

/** The arena's gateway: Galne Gunnar at the range; his way in puts you at the arena, half a kilometre north-west. */
export function arenaSite(): GatewaySite {
  return { gateway: gatewayById(GatewayId.ARENA)!, ...rangeAt(GUNNAR_AT.acrossM, GUNNAR_AT.downM), h: ACROSS_HEADING };
}

/**
 * Gunnar's notice at Torget (world, m): on a notice board 5 m in front of where you start, a little left of where the
 * camera first looks, its face to you (h: south-south-west). Far enough that the first prompt is still the car's; clear
 * of the car park, the benches and Torggrillen. From the level-designer agent.
 */
const GILLET_NOTICE_AT = { x: -6.5, z: 25.5, h: Math.atan2(-2.4, -4.6) };

/** The notice's gateway: in front of the board, so leaving puts you a step back from it, facing it. */
export function gilletNoticeSite(): GatewaySite {
  return { gateway: gatewayById(GatewayId.GILLET_NOTICE)!, ...GILLET_NOTICE_AT };
}

/** how far out from the pavilion's right-hand wall the gun bench's gateway stands (m): outside, where the bench is through the wall */
const BENCH_WALL_OUT_M = 1.4;

/**
 * The gun bench's gateway: outside the pavilion's right-hand wall as you face the lanes, a step nearer the open front
 * than the bench inside, facing along the firing line towards it. Its way
 * in puts you at the vise; leaving puts you back out here, off the range, which hands back a gun the range lent.
 */
export function bossmakarnSite(): GatewaySite {
  return {
    gateway: gatewayById(GatewayId.BOSSMAKARN)!,
    ...rangeAt(PAVILION.acrossM - PAVILION.widthM / 2 - BENCH_WALL_OUT_M, GUN_BENCH.downM + 1),
    h: ACROSS_HEADING,
  };
}

/** A gateway's mark (its ring on the ground), by its id. */
export const gatewayMark = (s: Pick<GatewaySite, 'gateway'>) => 'gateway:' + s.gateway.id;

/** The nearest site within reach of (x, z) that `shown` lets through, or null. */
export function siteInReach(
  sites: readonly GatewaySite[],
  x: number,
  z: number,
  shown: (s: GatewaySite) => boolean = () => true,
): GatewaySite | null {
  let best: GatewaySite | null = null,
    bestD = GATEWAY_REACH_M;
  for (const s of sites) {
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < bestD && shown(s)) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

/** Where leaving puts you: in front of the gateway, facing it, as `go` takes a heading. */
export function spotBeside(s: GatewaySite): { x: number; z: number; h: number } {
  return {
    x: s.x + Math.sin(s.h) * GATEWAY_BACK_M,
    z: s.z - Math.cos(s.h) * GATEWAY_BACK_M,
    h: s.h + Math.PI,
  };
}
