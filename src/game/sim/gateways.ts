// Gateways (#2211): places and people in the village where E switches you into a mode, as open-world games have, such
// as Lillebror lending you his RC toys by the car park south of Torget. Each gateway is plain data: what the prompt says, the
// console lines it runs on the way in, the lab experiment it needs, if any, and who stands at it. Most switch you into a mode; a try
// gateway has none, and only switches its experiment on. Where it stands is fixed (Lillebror's spot) or worked out from the world (a
// raceway's start) by the site functions below. The page module that runs them is src/game/gateways.ts. A feat PR that
// adds a mode places its gateway here too, where a place for one makes sense.

import { TALLASEN_LINES, WITNESS_LINES } from '#game/built-in-macros';
import { CROUCH_KEY } from '#game/car-keys';
import { HOME } from '#game/player';
import { CHURCH_SCAFFOLD } from '#world/church-scaffold';
import { CHURCH, landmarkPoint } from '#world/landmarks';
import { CLOSET_FRONT, SALON_FACING_FRONT, salonPoint } from '#world/salon';
import { A_PLAN, pitchPoint } from '#world/tallasen';
import { DONUT_RAGGARE } from './donuts';
import { NoteId } from './notes';
import { PADDOCK_GATEWAY_AT } from './paddock';
import { ACROSS_HEADING, GUN_BENCH, PAVILION, RANGE_HEADING, rangeAt } from './shooting-range';

/** The gateways, by id: kebab-case, as people read them in a link (`?gateway=`) and the test hook. */
export const GatewayId = {
  RC_STAND: 'rc-stand',
  HAGABANAN: 'hagabanan',
  SKJUTBANAN: 'skjutbanan',
  ARENA: 'arena',
  TRAINING: 'training',
  GILLET_NOTICE: 'gillet-notice',
  BOSSMAKARN: 'bossmakarn',
  DONUTS: 'donuts',
  TALLASEN: 'tallasen',
  CLOSET: 'closet',
  PADDOCK: 'paddock',
  VATTENSKOTER: 'vattenskoter',
  PRICKSKYTT: 'prickskytt',
  WITNESS: 'witness',
} as const;
export type GatewayId = (typeof GatewayId)[keyof typeof GatewayId];

/** Who stands at a gateway, drawn there; a gateway without one is its ring alone. */
export const GatewayHost = { LILLEBROR: 'lillebror', GUNNAR: 'gunnar', RAGGARE: 'raggare' } as const;
type GatewayHost = (typeof GatewayHost)[keyof typeof GatewayHost];

/**
 * how far from the gun bench's vise its mode holds (m): the whole pavilion, where you try your build on the boards,
 * and the gateway outside its wall, where E leaves it
 */
const BENCH_KEPT_M = 8;

/**
 * The kinds of gateway: one that switches you into a mode, with a Leave and its plate; one that opens a panel over the
 * game (the character picker at the salon's closet, #2925), which is all it does: no Leave, no plate, and nothing said but
 * a toast while its code downloads; and one with no mode, for a lab experiment that adds something to try at a place.
 */
export const GatewayKind = { MODE: 'mode', PANEL: 'panel', TRY: 'try' } as const;
type GatewayKind = (typeof GatewayKind)[keyof typeof GatewayKind];

/** What every gateway has: its name, what E offers, and who stands at it. */
interface GatewayBase {
  readonly kind: GatewayKind;
  readonly id: GatewayId;
  /** the mode's, the panel's or the experiment's name, as the HUD, the menu and the lab notice show it */
  readonly name: string;
  /** what the E prompt offers on the way in, after the key */
  readonly enter: string;
  readonly host?: GatewayHost;
  /** the toast while E waits for its code to download (a mode's or a panel's), and when that download failed; a plain line by its name without them */
  readonly saysLoading?: string;
  readonly saysFailed?: string;
}

/** A gateway that switches you into a mode: E there again, or the Play tab's Leave, takes you out. */
export interface ModeGateway extends GatewayBase {
  readonly kind: typeof GatewayKind.MODE;
  /** console lines run on the way in, as a key press: a showcase macro for a mode (`macro hagabanan`), or its own lines */
  readonly lines: string;
  /**
   * the other modes (showcase macros, by name) that are its mode, beside the one named as its id: `?mode=` or the
   * console's `macro` for one of them shows its plate, and Leave puts you back beside it
   */
  readonly modes?: readonly string[];
  /** the gateway whose mode this one's is, when both set up the same (Gunnar's notice leads to his arena): one mode, whichever you came in by */
  readonly modeOf?: GatewayId;
  /** what the E prompt offers while you are in its mode, after the key */
  readonly leave: string;
  /** the mode ends, with `saysEnded`, once you are further than `radiusM` from (x, z); without it, it holds anywhere */
  readonly keptWithin?: { readonly x: number; readonly z: number; readonly radiusM: number };
  /** console lines that tidy up the mode's own things on the way out (the RC remote put down), before you're put back beside it */
  readonly leaveLines?: string;
  /** the lab experiment its mode needs (an id in LAB_EXPERIMENTS): a notice first, and a reload when it's off */
  readonly lab?: string;
  /** the note pinned up at it (sim/notes.ts): E opens it to read first, and its button is the way in */
  readonly note?: NoteId;
  /** what the host says, or the toast says, on the way in and on the way out, in turn, a line each time */
  readonly saysIn: readonly string[];
  readonly saysOut: readonly string[];
  /** said when getting caught (Gripen!) ends its mode; a knock-out or going back to Torget ends it without a line */
  readonly saysEnded: string;
  /** said instead on the way out, or when getting caught ends its mode, while its host is away (Gunnar home at night) */
  readonly saysAway?: { readonly out: readonly string[]; readonly ended: string };
}

/** A gateway that opens a panel: its lines open it, and closing the panel is all the way out there is. */
export interface PanelGateway extends GatewayBase {
  readonly kind: typeof GatewayKind.PANEL;
  /** console lines run on the way in, as a key press: they open the panel */
  readonly lines: string;
  /** the lab experiment its panel needs (an id in LAB_EXPERIMENTS): a notice first, and a reload when it's off */
  readonly lab?: string;
}

/**
 * A try gateway: one with no mode, for a lab experiment that adds something to try at a place rather than a mode to be in (the
 * horses in their paddock, #97): its notice, then a reload with the lab on, and its line once the lab's code is in. It
 * shows only while its lab is off, as there is nothing to go into once it's on.
 */
export interface TryGateway extends GatewayBase {
  readonly kind: typeof GatewayKind.TRY;
  /** the lab experiment it switches on (an id in LAB_EXPERIMENTS) */
  readonly lab: string;
  /** what the toast says once the lab is on: what there is to try, and where */
  readonly says: string;
}

/** One gateway: what it offers and what it runs. Where it stands is its site's. */
export type Gateway = ModeGateway | PanelGateway | TryGateway;

/** Whether a gateway switches you into a mode, rather than opening a panel or only switching its lab on. */
export const hasMode = (g: Gateway): g is ModeGateway => g.kind === GatewayKind.MODE;

/** A gateway where it stands: the spot E is pressed at, and the way it faces (radians: 0 north, π/2 east). */
export interface GatewaySite {
  readonly gateway: Gateway;
  readonly x: number;
  readonly z: number;
  readonly h: number;
  /** a note's board is nailed to a tree's trunk here, so it has no post of its own */
  readonly onTree?: boolean;
  /** how near it E reaches, and how wide its ring is drawn (m): GATEWAY_REACH_M when not given; a room's is smaller */
  readonly reachM?: number;
}

/** how near a gateway you press E (m): a step inside its ring, which is drawn this wide */
export const GATEWAY_REACH_M = 1.6;
/** a gateway's reach and ring indoors (m): a small room's, which the outdoor ring would draw through its walls */
export const INDOOR_GATEWAY_REACH_M = 0.7;
/** How near a site E reaches, and how wide its ring is (m). */
export const siteReachM = (s: GatewaySite) => s.reachM ?? GATEWAY_REACH_M;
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

/** The gateways that switch you into the arena or its training room: Gunnar, his notice, and the training room's. */
export const ARENA_GATEWAYS: readonly GatewayId[] = [GatewayId.ARENA, GatewayId.GILLET_NOTICE, GatewayId.TRAINING];

export const GATEWAYS: readonly Gateway[] = [
  {
    id: GatewayId.RC_STAND,
    kind: GatewayKind.MODE,
    name: 'RC toys',
    enter: "Borrow Lillebror's RC toys",
    leave: 'Give the RC toys back',
    lines: 'go rc; rc setup', // behind the plane at the stand, the remote put down, and Lillebror's screen: a toy, its build, and free roam or its challenge
    leaveLines: 'rc back', // the remote put down, every toy home, and Lillebror out on his laps with the car again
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
    saysLoading: 'Lillebror is fetching his toys…',
    saysFailed: "Lillebror's toys didn't load. Reload the page to try again.",
  },
  {
    id: GatewayId.HAGABANAN,
    kind: GatewayKind.MODE,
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
    kind: GatewayKind.MODE,
    name: 'Skjutbanan',
    enter: 'Borrow a weapon at the range',
    leave: 'Give the weapon back',
    lines: 'macro skjutbanan', // the `skjutbanan` mode: at the weapon table with the pickadoll lent
    modes: ['skjutserier'], // at the firing line with the Älgstudsare lent, for the guns' own rounds
    leaveLines: 'practice off', // the lent weapon back, and what you own stays
    saysIn: ["Skjutbanan: the pickadoll is yours while you're on the range. E at a gun on the table swaps it."],
    saysOut: ['The weapon is back with the range.'],
    saysEnded: 'The range took its weapon back.',
  },
  {
    id: GatewayId.ARENA,
    kind: GatewayKind.MODE,
    name: 'The arena',
    enter: 'Join the guild: into the arena',
    leave: 'Leave the arena',
    lines: ARENA_LINES,
    leaveLines: ARENA_LEAVE_LINES,
    modes: ['arena-challenge', 'arena-knocked-down'], // its harder round, and a Halmgubbe lying there, on the same grounds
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
    // left by the Play tab, or caught, while he's away from his post (home at night, or walking there or back): nobody sees you off
    saysAway: { out: ["You've left the arena. Gunnar is off duty."], ended: "You're out of the arena." },
  },
  {
    kind: GatewayKind.MODE,
    id: GatewayId.GILLET_NOTICE,
    name: 'The arena',
    enter: "Go to the guild's arena",
    leave: 'Leave the arena',
    lines: ARENA_LINES,
    leaveLines: ARENA_LEAVE_LINES,
    note: NoteId.GILLET,
    modeOf: GatewayId.ARENA,
    saysIn: [`The arena: no traffic, people or police while you are in it. Shoot Halmgubben. ${ARENA_RULES}`],
    saysOut: ["You've left the arena: the village is back."],
    saysEnded: "You're out of the arena.",
  },
  {
    kind: GatewayKind.MODE,
    id: GatewayId.TRAINING,
    name: 'The training room',
    enter: 'Into the training room',
    leave: 'Leave the training room',
    lines: 'macro arena-mixed; arena setup', // the `arena-mixed` mode (the mixed track, laid in the training room out past the village), then its setup screen
    modes: ['arena-mixed'],
    leaveLines: ARENA_LEAVE_LINES, // out of the room, the village back, and the lent guns with the gun club
    saysIn: [
      `The training room: run the track start to finish. Each stripe across the floor wakes the Halmgubbar past it. ${ARENA_RULES}`,
    ],
    saysOut: ["You've left the training room: the village is back."],
    saysEnded: "You're out of the training room.",
  },
  {
    id: GatewayId.BOSSMAKARN,
    kind: GatewayKind.MODE,
    name: 'Bössmakarn',
    enter: 'Build a gun at the bench',
    leave: 'Leave the gun bench',
    lines: 'macro bossmakarn', // the `bossmakarn` mode: at the gun bench, the gun in your hand in the vise
    leaveLines: 'practice off', // a gun the range lent you goes back, and what you own stays
    keptWithin: { x: GUN_BENCH.x, z: GUN_BENCH.z, radiusM: BENCH_KEPT_M },
    saysIn: ['Bössmakarn: take the gun apart and build it again. E at the vise opens the bench.'],
    saysOut: ['You’ve left the gun bench. Your build stays on the gun.'],
    saysEnded: 'You’re away from the gun bench.',
  },
  {
    kind: GatewayKind.MODE,
    id: GatewayId.DONUTS,
    name: 'Donut challenge',
    enter: 'Take on the donut challenge',
    leave: 'Leave the donut challenge',
    lines: 'go donuts; enter', // `go donuts` brings the car you last drove, upgrades and all, or lends a raggarbil
    lab: 'donuts',
    host: GatewayHost.RAGGARE,
    saysIn: [
      'Raggaren: ”Lägg en munk, då. Å släpp inte elden!”',
      'Raggaren: ”Runt, runt, å sen tebaks åt andra hållet!”',
    ],
    saysOut: ['Raggaren: ”Redan klar? Dä va inte mycke te munk.”'],
    saysEnded: 'Raggaren: ”Haha, där rök dä!”',
  },
  {
    id: GatewayId.TALLASEN,
    kind: GatewayKind.MODE,
    name: 'Tallåsen',
    enter: 'Drive onto the pitch',
    leave: 'Leave the pitch',
    lines: TALLASEN_LINES, // the `tallasen` mode's setup, in a Volvo on the A-plan's centre spot, without its noon
    saysIn: ["Tallåsen, Vrigstads IF's ground: the pitch is yours."],
    saysOut: ["You've left Tallåsen's pitch."],
    saysEnded: "You're off Tallåsen's pitch.",
  },
  {
    id: GatewayId.CLOSET,
    kind: GatewayKind.PANEL,
    name: 'The character picker',
    enter: 'Open the closet',
    lines: 'look characters', // the character builder, on its Characters tab: who you play
    lab: 'characters',
    saysLoading: 'Fetching the characters…',
  },
  {
    kind: GatewayKind.TRY,
    id: GatewayId.PADDOCK,
    name: 'The horse paddock',
    enter: 'Visit the horses',
    lab: 'horses', // a gate of lab horses, beside its lab.on('horses') checks: the gateway shows its notice and reloads with it on
    says: 'Walk up to the fence and a horse comes over. Press E to pet it.',
  },
  {
    id: GatewayId.VATTENSKOTER,
    kind: GatewayKind.MODE,
    name: 'Jetski on Slättsjön',
    enter: 'Hire the jetski',
    leave: 'Hand the jetski back',
    lines: 'macro vattenskoter', // the `vattenskoter` mode: on the hire jetski at its mooring off the camping
    leaveLines: 'go vattenskoter', // handed back: the jetski at its mooring again, wherever you left it
    saysIn: ['Hired from the camping. Ride in to the shore to get off.'],
    saysOut: ['The jetski is back at its mooring.'],
    saysEnded: 'The camping took its jetski back.',
  },
  {
    id: GatewayId.PRICKSKYTT,
    kind: GatewayKind.MODE,
    name: 'Prickskytt',
    enter: "Up the scaffold for the gun club's exercise",
    leave: 'Leave the exercise',
    lines: 'macro prickskytt', // the `prickskytt` mode: up on the scaffold, the party laid out at the inn
    leaveLines: 'prickskytt off', // the party gone, the rifles back with the gun club, the village back
    saysIn: [
      'Prickskytt: paint Målgubben, the Halmgubbe all in red, at the inn, once he is out of his car. Each loud shot turns the funktionärer up here.',
    ],
    saysOut: ["You've left the exercise: the village is back."],
    saysEnded: "You're out of the exercise.",
  },
  {
    id: GatewayId.WITNESS,
    kind: GatewayKind.MODE,
    name: 'Bakgården',
    enter: 'Try taking a car unseen',
    leave: 'Stop trying',
    lines: WITNESS_LINES, // the `witness` mode's setup, without its noon
    saysIn: [
      'Bakgården: nobody can see this car from the street, so take it. Then try the Volvo on Torget, where people can.',
    ],
    saysOut: ["You've stopped trying cars."],
    saysEnded: 'Somebody saw you after all.',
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

/** how far in from the pavilion's inner walls Galne Gunnar's gateway stands (m): its back wall behind him, and across from its doorway */
const GUNNAR_OFF_BACK_M = 1, // his ring reaches half a metre past the back wall, and the guns' 2 m off
  GUNNAR_OFF_DOOR_M = 1.6;
/**
 * Where Galne Gunnar stands at the range (the range's frame, m): in the pavilion, by its back wall, facing the doorway in
 * its side wall, so you meet him as you step in from the parking. Across the pavilion from the gun bench, and 2 m behind
 * the nearest gun on the shooting bench, so his E and its don't overlap. Leaving puts you just inside the doorway, facing him.
 */
const GUNNAR_AT = {
  acrossM: PAVILION.acrossM + PAVILION.widthM / 2 - PAVILION.wallM / 2 - GUNNAR_OFF_DOOR_M,
  downM: PAVILION.downM - PAVILION.depthM / 2 + PAVILION.wallM + GUNNAR_OFF_BACK_M,
};

/** The arena's gateway: Galne Gunnar at the range; his way in puts you at the arena, half a kilometre north-west. */
export function arenaSite(): GatewaySite {
  return { gateway: gatewayById(GatewayId.ARENA)!, ...rangeAt(GUNNAR_AT.acrossM, GUNNAR_AT.downM), h: ACROSS_HEADING };
}

/**
 * Gunnar's notice at Torget, when it has no tree (world, m): on a notice board on its own post, 5 m in front of where you
 * start, a little left of where the camera first looks, its face to you. Far enough that the first prompt is still the
 * car's; clear of the car park, the benches and Torggrillen. From the level-designer agent.
 */
const GILLET_NOTICE_AT = { x: -6.5, z: 25.5, h: Math.atan2(-2.4, -4.6) };
/**
 * The tree Gunnar nailed his notice to: the big one on the lawn 8 m west of where you start (world, m). main.ts takes the
 * landmark town tree (one that doesn't snap) whose foot is within `findM` of here, as the vegetation lays them out.
 */
export const GILLET_TREE = { x: -15.4, z: 25, findM: 2 };
/** how high the middle of a note's board is, above the ground at its foot (m): render/notes.ts draws it there */
export const NOTE_BOARD_Y_M = 1.5;

/** A trunk a note is nailed to: its middle at the board's height, and its radius there (world, m). */
export interface NoteTrunk {
  readonly x: number;
  readonly z: number;
  readonly rM: number;
}

/**
 * The notice's gateway: its board, in the middle of its ring, so leaving puts you a step back from it, facing it. On the
 * tree's trunk, on the side towards where you start, and facing there; on its own post without one.
 */
export function gilletNoticeSite(trunk: NoteTrunk | null): GatewaySite {
  const gateway = gatewayById(GatewayId.GILLET_NOTICE)!;
  if (!trunk) return { gateway, ...GILLET_NOTICE_AT };
  const dx = HOME.x - trunk.x,
    dz = HOME.z - trunk.z,
    d = Math.hypot(dx, dz);
  return {
    gateway,
    x: trunk.x + (dx / d) * trunk.rM,
    z: trunk.z + (dz / d) * trunk.rM,
    h: Math.atan2(dx, -dz),
    onTree: true,
  };
}

/**
 * how far out from the pavilion's doorway wall, and back from its back wall, the training room's gateway stands (m): on
 * the grass by the fork in the worn path from the parking, where the way to the firing line splits off. From the
 * level-designer agent
 */
const TRAINING_OFF_DOOR_M = 10,
  TRAINING_BEHIND_M = 3;

/**
 * The training room's gateway: at the range, beside the path you walk in on, behind the firing line and clear of
 * Gunnar's walk home. Facing down the lanes, so leaving the room puts you a step towards them, looking back up the range at the ring.
 */
export function trainingSite(): GatewaySite {
  return {
    gateway: gatewayById(GatewayId.TRAINING)!,
    ...rangeAt(
      PAVILION.acrossM + PAVILION.widthM / 2 + TRAINING_OFF_DOOR_M,
      PAVILION.downM - PAVILION.depthM / 2 - TRAINING_BEHIND_M,
    ),
    h: RANGE_HEADING,
  };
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

/**
 * Tallåsen's gateway, in the A-plan's frame (m): just in through the gates from Industrigatan, on the open grass east
 * of the asphalt way in, near enough to it for its ring to show as you walk in, and well north of the rail's gap.
 */
const TALLASEN_GATEWAY_AT = { u: -31, v: -70 } as const;

/** Tallåsen's gateway, facing west across the asphalt way in, so leaving puts you between it and the way you came. */
export function tallasenSite(): GatewaySite {
  return {
    gateway: gatewayById(GatewayId.TALLASEN)!,
    ...pitchPoint(A_PLAN, TALLASEN_GATEWAY_AT.u, TALLASEN_GATEWAY_AT.v),
    h: A_PLAN.angle - Math.PI / 2, // the frame's west (−u), as a heading
  };
}

/**
 * Where the `witness` mode puts you (m): in the yard behind Torget's east block, facing north, with someone's car parked
 * to your right (`car` parks it `CAR_BY_YOU_M` east of you, cars.ts). Houses hide the car from every street and path
 * within a pedestrian's sight (35 m), by the map's footprints alone, before any hedge or fence (`go bakgarden`).
 */
export const WITNESS_YARD = { x: 51, z: 11, h: 0 } as const;

/** The `witness` mode's gateway: a few steps north-west of where it puts you, facing that spot (south-east). */
export function witnessSite(): GatewaySite {
  return { gateway: gatewayById(GatewayId.WITNESS)!, x: 48, z: 7, h: (3 * Math.PI) / 4 };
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
    bestD = Number.POSITIVE_INFINITY;
  for (const s of sites) {
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < siteReachM(s) && d < bestD && shown(s)) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

/** how far behind the mark's centre its host stands (m): a step back, inside the ring, so you walk up to them */
const HOST_BACK_M = 0.4;

/** Where a gateway's host stands (world, m), facing the way the gateway does: a step back from its ring's middle. */
export function hostSpot(s: GatewaySite): { x: number; z: number; h: number } {
  return { x: s.x - Math.sin(s.h) * HOST_BACK_M, z: s.z + Math.cos(s.h) * HOST_BACK_M, h: s.h };
}

/** Where leaving puts you: in front of the gateway, facing it, as `go` takes a heading. */
export function spotBeside(s: GatewaySite): { x: number; z: number; h: number } {
  return {
    x: s.x + Math.sin(s.h) * GATEWAY_BACK_M,
    z: s.z - Math.cos(s.h) * GATEWAY_BACK_M,
    h: s.h + Math.PI,
  };
}

/**
 * The closet at the back of the salon on Torget (#2925): its ring in front of the closet's doors, inside the room, facing
 * out into the shop, as the picker turns you to stand (gateways.ts).
 */
export const closetSite = (): GatewaySite => ({
  gateway: gatewayById(GatewayId.CLOSET)!,
  ...salonPoint(CLOSET_FRONT.u, CLOSET_FRONT.v),
  h: SALON_FACING_FRONT,
  reachM: INDOOR_GATEWAY_REACH_M, // the ring stays inside the salon, clear of its side wall
});

/** The horse paddock's gateway (lab horses): outside its gate, by the track, facing it (sim/paddock.ts). */
export function paddockSite(): GatewaySite {
  return { gateway: gatewayById(GatewayId.PADDOCK)!, ...PADDOCK_GATEWAY_AT };
}

/** The raggare on the car park, who offers the donut challenge. */
export const donutSite = (): GatewaySite => ({ gateway: gatewayById(GatewayId.DONUTS)!, ...DONUT_RAGGARE });

/**
 * Where the camping's hire jetski lies moored (#2786), world m: 3 m out on Slättsjön north of the camping, facing out
 * over the lake. Measured on the data (WaterBodies.lakeShoreDistance), as the bathing shore there runs east-west.
 */
export const JETSKI_MOORING = { x: -468.8, z: -668.7, h: 0 };
/** how far south of the mooring, up the shore, `go vattenskoter` stands you (m): dry, and in reach of the jetski */
export const JETSKI_SHORE_M = 4.2;
/** how far south of the mooring its gateway stands (m): a few steps up the bank, facing the jetski */
const JETSKI_GATE_M = 6;

/** The jetski's gateway: on the bank behind its mooring, facing it, so leaving puts you a step towards the water. */
export function vattenskoterSite(): GatewaySite {
  return {
    gateway: gatewayById(GatewayId.VATTENSKOTER)!,
    x: JETSKI_MOORING.x,
    z: JETSKI_MOORING.z + JETSKI_GATE_M,
    h: JETSKI_MOORING.h,
  };
}

/** how far north of the scaffold ladder's foot its gateway stands (m): clear of the rungs, so E there is its own */
const SCAFFOLD_FOOT_M = 1.4;

/** Prickskytt's gateway: in the churchyard at the foot of the scaffold's ladder up the church tower, facing the ladder. */
export function prickskyttSite(): GatewaySite {
  const { u, runM } = CHURCH_SCAFFOLD.ladder,
    at = landmarkPoint(CHURCH, u, CHURCH_SCAFFOLD.v0 - runM - SCAFFOLD_FOOT_M);
  return {
    gateway: gatewayById(GatewayId.PRICKSKYTT)!,
    ...at,
    h: Math.atan2(-Math.sin(CHURCH.angle), -Math.cos(CHURCH.angle)),
  };
}
