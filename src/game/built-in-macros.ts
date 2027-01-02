// The macros every dev console has (#584): `macro <name>` runs one, `macro list` shows them beside your own. To add
// one, add a line: a kebab-case name, its lines as you would type them after `macro add <name>`, and what it is for.
// A saved macro can't take a built-in's name: one that had it first is renamed (macros.ts). A built-in can't be removed.

import { CAR_BY_YOU_M, SOMEONES_CAR } from './cars';
import { splitLines } from './commands';
import { PANT_MACHINE_AT } from './pant';
import { GO_COMMAND } from './places';
import { HOME } from './player';

/** A macro that comes with the game. */
export interface BuiltInMacro {
  /** kebab-case, and not `add`, `list` or `remove` */
  readonly name: string;
  /** console lines split on `;`, run in order */
  readonly lines: string;
  /** one line for `macro list`: what the macro sets up */
  readonly help: string;
  /**
   * a mode: `?mode=<name>` runs it at Start for any player, and release notes link to it (#1516). Those links outlive
   * the release, so a mode's name never changes or goes away; what it sets up can. It never loads the page again.
   */
  readonly showcase?: true;
  /** a mode's name on the HUD's plate and the Play tab's Leave, when it has no gateway to name it */
  readonly title?: string;
  /** console lines that tidy up a mode with no gateway, on leaving it */
  readonly leaveLines?: string;
  /**
   * console lines that tidy up a mode with no gateway when Gripen!, a knock-out or R ends it, or a line of it is refused:
   * its leave lines but for what those already see to (the stars, which they clear)
   */
  readonly endLines?: string;
}

/**
 * The `tallasen` mode's setup without its clock: on foot first and then again in the car, as for Hagabanan, so the
 * Volvo stands on the A-plan's centre spot, facing a goal (#2530). Its gateway runs this alone: E is the player's own
 * key press, so a `time` there would be saved and turn off Follow Swedish time.
 */
export const TALLASEN_LINES = 'go tallasen; car volvo240; enter; go tallasen';

/**
 * The `witness` mode's setup (#34): someone's Volvo on Torget, in plain view (`car` parks it `CAR_BY_YOU_M` east of
 * where `go torget` stands you), then you in the yard behind Torget's east block, beside someone's car that houses hide
 * from every street, with a waypoint to the one on Torget. Take the one here and nobody notices; take the one on Torget, and
 * someone who sees you calls the police. Both are someone else's, whatever you did with the start car. Its gateway runs
 * this alone, as Tallåsen's does.
 */
export const WITNESS_LINES = `go torget; car volvo240 ${SOMEONES_CAR}; go bakgarden; car volvo240 ${SOMEONES_CAR}; waypoint ${(HOME.x + CAR_BY_YOU_M).toFixed(1)} ${HOME.z.toFixed(1)}`;

export const BUILT_IN_MACROS: readonly BuiltInMacro[] = [
  { name: 'dusk-torget', lines: 'go torget; time dusk; time hold', help: 'Torget at dusk, the clock held' },
  { name: 'noon', lines: 'time noon; time hold', help: 'midday light, the clock held' },
  { name: 'calm', lines: 'god on; stars 0', help: 'no harm, and the police called off' },
  { name: 'chase', lines: 'god on; stars 3', help: 'three stars to drive from, without getting caught' },
  // in the Volvo by Torget with all three police cars on their way, unable to be caught: to hear their sirens come and
  // go, wailing far off and yelping on your tail (#1426)
  {
    name: 'police-chase',
    title: 'Police chase',
    leaveLines: 'stars 0; god off',
    endLines: 'god off',
    lines: 'god on; car volvo240; enter; stars 3',
    help: 'in the Volvo with three police cars on their way, sirens going, and god mode so they never catch you',
    showcase: true,
  },
  // on Växjövägen heading out of the village at three stars: drive on, and the police block the road ahead (#2764)
  {
    name: 'roadblock',
    title: 'Roadblock',
    leaveLines: 'stars 0; god off',
    endLines: 'god off',
    lines: 'god on; car volvo240; enter; go vaxjovagen; stars 3',
    help: 'in the Volvo on Växjövägen with three stars: drive on, and the police block the road ahead',
    showcase: true,
  },
  // a few steps in front of Pastorn as she strolls before the church tower, by day: press E to talk to her (#719)
  {
    name: 'pastorn',
    title: 'Pastorn',
    lines: 'go pastorn',
    help: 'in front of Pastorn at the church: press E to talk to her, and 1–3 to answer',
    showcase: true,
  },
  {
    name: 'build',
    title: 'Build mode',
    lines: 'build on',
    help: 'build mode: move, turn and paint the houses, and add houses, benches, lamps and bins',
    showcase: true,
  },
  // the Volvo at Torget, with its engine running, so the first thing to try is H; every model has its own horn (#130)
  {
    name: 'horn',
    title: 'Horn',
    lines: 'car volvo240; enter',
    help: 'in a Volvo 240 at Torget: hold H to sound its horn',
    showcase: true,
  },
  // the Volvo at Torget, to drift: the sparks out of the rear tyres as the turbo charges, and the boost's fire (#2788)
  {
    name: 'drift',
    title: 'Drift',
    lines: 'car volvo240; enter',
    help: 'in a Volvo 240 at Torget: at speed, hold Space and steer to drift; hold the slide until the sparks turn blue or orange, then let go for the boost',
    showcase: true,
  },
  // a drop of each kind lying in front of you at Torget, as someone you knock out leaves them, and your health two
  // hearts down (a heart is 20), which the ostkaka's 40 gives back in full: walk over each (#30)
  {
    name: 'pickups',
    title: 'Pickups',
    lines: 'go torget; health 60; drop ostkaka; drop money 60; drop pickadoll; drop guldartpuffra',
    help: 'an ostkaka, money, a gun and a legendary gun dropped in front of you at Torget: walk over them to take them',
    showcase: true,
  },
  // there on foot first, so the bike is the car in reach that enter takes; then go again on it, which carries the vehicle
  // you ride and turns it down the straight, where car parks it facing the camera
  {
    name: 'hagabanan',
    lines: 'go hagabanan; car husqvarna-250cr; enter; go hagabanan',
    help: 'on the motocross at the start gate of Hagabanan, the dirt track',
    showcase: true,
  },
  // on the grass by Slättsjön's south shore at midday, facing the lake: a few metres out it is deep enough to swim (#92)
  {
    name: 'simma',
    title: 'Swimming in Slättsjön',
    lines: 'time noon; time hold; go slattsjon',
    help: 'by Slättsjön at midday: walk into the lake until it gets deep, swim, and turn back before you tire',
    showcase: true,
  },
  // the cargo moped by Torget: go there first, so it is the car in reach that enter takes
  {
    name: 'flakmoped',
    title: 'The cargo moped',
    lines: 'go torget; adopt cat; car mcb-1189; enter', // adopt before enter: it refuses in a vehicle
    help: 'on the MCB 1189 cargo moped at Torget, with a cat of your own for its load bed',
    showcase: true,
  },
  // the camping's hire jetski on Slättsjön (#2786): go brings it back to its mooring and stands you on the bank by it
  {
    name: 'vattenskoter',
    lines: 'go vattenskoter; enter',
    help: 'on the hire jetski at its mooring on Slättsjön',
    showcase: true,
  },
  // noon from a link only, which isn't saved (TALLASEN_LINES)
  {
    name: 'tallasen',
    lines: `time noon; ${TALLASEN_LINES}`,
    help: "in a Volvo 240 on the centre spot at Tallåsen, Vrigstads IF's ground, facing a goal",
    showcase: true,
  },
  // at night, when the canopy, the price sign and the pumps are lit (#798); the EPA at the pump is yours to take
  {
    name: 'macken',
    title: 'The petrol station',
    lines: 'time night; go macken',
    help: 'at the petrol station on Jönköpingsvägen at night, with an EPA at the pump to take',
    showcase: true,
  },
  // a step in front of the shovel leaning on the fence by Torget, facing it, at noon, so E takes it (#339)
  {
    name: 'shovel',
    title: 'The shovel',
    lines: 'time noon; go shovel',
    help: 'in front of the shovel by Torget, for E to take it',
    showcase: true,
  },
  // noon held, since Skroten is shut at night; the car is the Volvo 240, which every part fits; `enter` takes the car beside you, and
  // `go verkstan` carries it onto the lift, where E opens the garage
  {
    name: 'garage',
    title: "Plåt-Pelle's garage",
    lines: 'time noon; time hold; kr 5000; car volvo240; enter; go verkstan',
    help: "in a Volvo on Plåt-Pelle's lift at noon with 5 000 riksdaler, ready for E to open the garage",
    showcase: true,
  },
  // the same lift with the motocross on it, for its own shelves: springs, sprockets, tyres and the pipe (#1785)
  {
    name: 'bike-garage',
    title: "Plåt-Pelle's garage",
    lines: 'time noon; time hold; kr 5000; car husqvarna-250cr; enter; go verkstan',
    help: "on the motocross on Plåt-Pelle's lift at noon with 5 000 riksdaler, ready for E to open the garage",
    showcase: true,
  },
  // noon held, since he only works the yard while Skroten is open
  {
    name: 'skroten',
    title: 'Skroten',
    lines: 'time noon; time hold; go skroten',
    help: "in Skroten's yard at noon, where Plåt-Pelle walks between the heaps and throws plåt onto them",
    showcase: true,
  },
  // noon, when Hemköp is open every day of the week; a handful of cans round Torget, and the waypoint on the pantmaskin
  // by Hemköp's door, across the street
  {
    name: 'pant',
    title: 'Pant',
    lines: `time noon; go torget; cans here; waypoint ${PANT_MACHINE_AT.x.toFixed(1)} ${PANT_MACHINE_AT.z.toFixed(1)}`,
    help: 'on Torget at noon with empty cans lying about: pick them up and pant them in the machine at Hemköp',
    showcase: true,
  },
  // inside Permanenten, the hair salon on Torget, behind the barber chair, facing it and the mirror (#2924): E sits you down for a haircut
  {
    name: 'frisor',
    title: 'Permanenten', // the salon's sign (withSalonSign in src/world/salon.ts)
    lines: 'time noon; go frisor', // within the salon's hours (SALON_HOURS), its lamps on
    help: 'in the hair salon on Torget, at the barber chair: sit down and pick a new haircut in the mirror',
    showcase: true,
  },
  // inside Nya Gondola by the main road, just in at the door, looking at its two gaming machines and its arcade cabinet (#133)
  {
    name: 'pizzeria',
    title: 'Pizzeria',
    lines: 'time noon; go pizzeria', // within the pizzeria's hours (PIZZERIA_HOURS), its lamps on
    help: 'inside Nya Gondola, the pizzeria by the main road: its oven, its tables, two gaming machines and an arcade cabinet',
    showcase: true,
  },
  // noon, within the pizzeria's hours, in front of the Janne Vegas by the palm (#2999) with a few hundred in the wallet:
  // E opens the machine, coins go in, and FRUKT plays with Håll and Dubbla
  {
    name: 'janne-vegas',
    title: 'Janne Vegas',
    lines: 'time noon; kr 300; go janne-vegas',
    help: 'at Janne Vegas in Nya Gondola with 500 riksdaler: press E, put money in and play the one-armed bandit',
    showcase: true,
  },
  // midday held, on the sand at Slättsjön's bathing place, facing the lake and both jetties (#2602)
  {
    name: 'slattsjon',
    title: 'Slättsjöbadet',
    lines: 'time noon; time hold; go slattsjobadet',
    help: 'on the sand at Slättsjöbadet at midday, the bathing jetty and the diving jetty out in the lake',
    showcase: true,
  },
  // midday held, at the foot of the diving tower's ladder on the diving jetty's head (#2603)
  {
    name: 'hopptornet',
    title: 'The diving tower',
    lines: 'time noon; time hold; go hopptornet',
    help: "at the foot of the diving tower's ladder on Slättsjön's diving jetty at midday: climb it and dive, for a score",
    showcase: true,
  },
  // midday, so the lesson isn't the dark's: at night fewer see you anywhere
  {
    name: 'witness',
    lines: `time noon; ${WITNESS_LINES}`,
    help: 'behind Torget at midday: take the car here, where nobody sees, then the Volvo on Torget, where people do',
    showcase: true,
  },
  // the spot is on Gästgivaregatan, about 80 m from Torget: a short walk, well past the arrival distance
  {
    name: 'waypoint',
    title: 'Waypoint',
    lines: 'go torget; waypoint 25 -43',
    help: 'on Torget with a waypoint on Gästgivaregatan: follow the blue line on the minimap',
    showcase: true,
  },
  {
    name: 'hot-potato',
    title: 'Het potatis',
    lines: 'potato',
    help: 'a round of het potatis at the kiosk, on foot, its fee paid',
    showcase: true,
  },
  // the weapons are given only in dev mode, but a round at the range lends anyone the pickadoll
  {
    name: 'range',
    title: 'Shooting range',
    lines: 'go range',
    help: "on the shooting range's firing line: E starts a round, with the pickadoll lent",
    showcase: true,
  },
  // the range lends a weapon from its table while you stay on it, so anyone can try them on the boards, not only in dev
  // mode; walking off the range hands it back. Its gateway is in front of the pavilion
  {
    name: 'skjutbanan',
    lines: 'go table; practice',
    help: "at the shooting range's weapon table with the pickadoll lent: E at another gun swaps it, and leaving the range hands it back",
    showcase: true,
  },
  // each gun on the table has a round of its own (#2303): at the firing line with the Älgstudsare lent, E starts
  // Långhållet, its round. The skjutbanan gateway's mode, so Leave hands the gun back
  {
    name: 'skjutserier',
    lines: 'go range; practice algstudsare',
    help: "at the shooting range's firing line with the Älgstudsare lent: E starts Långhållet, its round, and a gun from the table starts its own",
    showcase: true,
  },
  // the arena north-west of the range: the village switched off around it, and Halmgubben, the first fighter, to shoot
  // until he's utslagen; walking off its grounds brings the village back. Each arena mode lays out one of its stages
  // (sim/arena-stages.ts), which are plain data
  {
    name: 'arena',
    lines: 'arena stage halmgubben',
    help: 'in the arena with the pickadoll lent: no traffic, people or police, and Halmgubben to shoot',
    showcase: true,
  },
  // the arena with the shovel and a Halmgubbe lying on his back in front of you, waiting for your first hit (#2909): a
  // kick (right mouse, C) takes some of his health where he lies, and a swing (left mouse, X) after it knocks him out
  // there; once he's up, one blow floors him again
  {
    name: 'arena-knocked-down',
    lines: 'arena stage knocked-down',
    help: 'in the arena with the shovel, and a Halmgubbe lying in front of you: a kick takes some of his health where he lies, and a swing after it knocks him out; one blow floors him again once he is up',
    showcase: true,
  },
  // the arena at a harder setting: four Halmgubbar who shoot back, among cover on both sides
  {
    name: 'arena-squad',
    lines: 'arena stage squad',
    help: 'in the arena against four Halmgubbar who shoot back, among straw bales and plank walls, from one standing still to one strafing quick and taking twice as much',
  },
  // the arena's challenge: the same course and squad, but those you down stay down. Pick your arsenal at the rack, step
  // forward, and down them all to win; let them down you and you lose
  {
    name: 'arena-challenge',
    lines: 'arena stage challenge',
    help: 'a challenge round in the arena: pick your weapons at the rack, then down four Halmgubbar who shoot back and stay down, before they down you',
    showcase: true,
  },
  // the gun club's marksman exercise (src/game/sniper.ts): up the scaffold on the church tower with a scoped rifle, the
  // Halmgubbar a party at Vrigstad Värdshus 90 to 175 m below, and Målgubben, all in red, to paint before anyone
  // sees you. Its gateway is at the scaffold's foot in the churchyard
  {
    name: 'prickskytt',
    lines: 'prickskytt again', // it looks from your own eyes: behind you, the camera would stand inside the tower
    help: 'up the scaffold on the church tower with the Älgstudsare lent: paint Målgubben, all in red, at the inn below before the funktionärer see you',
    showcase: true,
  },
  // the mixed track in the training room, out past the village (sim/arena-stages.ts): five sections start to finish,
  // each woken as you cross its stripe, with rushers who come at you and snipers down long lanes. Its gateway is at the range, behind the pavilion
  {
    name: 'arena-mixed',
    lines: 'arena stage mixed',
    help: 'the mixed track in the training room: pick at the rack, then run it start to finish, past rushers with the Kpisten and the Hagelbössa and snipers down long lanes, against the clock',
    showcase: true,
  },
  // the gun bench in the range's pavilion (#511): the gun in your hand in its vise (the range lends the hagelbössa when
  // that gun isn't one it works on), to take apart and build again, Trimmaren and Repan among its ready-made builds.
  // Its gateway is outside the pavilion's west wall
  {
    name: 'bossmakarn',
    lines: 'go bench; bench',
    help: "at the range's gun bench with a gun in the vise: take it apart, put it together again part by part or as a ready-made build, and Prova to shoot it on the boards",
    showcase: true,
  },
  // the strays come out by Torget's walls; a cat of your own follows you, tail up, and sits when you stop (#1151)
  {
    name: 'cats',
    title: 'Cats',
    lines: 'go torget; time noon; time hold; adopt cat',
    help: 'on Torget at noon with a cat of your own, among the strays: walk, run and stop to see them move, and pick Leka in your cat’s menu to play with the wand',
    showcase: true,
  },
  // tonight's dark, whatever the hour you open it: the clock keeps Swedish time (#1677), so by day there's no night to see
  {
    name: 'night',
    title: 'Night at Torget',
    lines: 'go torget; time night',
    help: 'Torget at 23:00 tonight, under the moon and the stars, the clock running on',
    showcase: true,
  },
  // no mode for the night heist while it's a lab (#1722): a mode's name is for good, and a lab can be dropped. Until it
  // graduates, its link is ?lab=heist&dev&cmd=time hold;time night;go heist, and the graduation adds the `heist` mode
  // nor for the crews (lab crews, #704), for the same reason: ?lab=crews&dev&cmd=time hold;time noon;go crews until they graduate
  // the RC toys (#703): at their stand, with Lillebror's screen open to pick a toy, its build, and free roam or its challenge
  {
    name: 'rc-stand',
    lines: 'time noon; time hold; go rc; rc setup',
    help: "behind the RC plane at the toys' stand on Torget at noon, with Lillebror's screen open to pick a toy and what to do with it",
    showcase: true,
  },
  // a gun of each maker with a default build, a legendary among them (EPA-gänget's only comes from the gun bench's
  // Trimmaren), so their pictures show on the weapon plate and in the wheel (hold Q).
  // No mode: `give` works only in dev mode; the arena-challenge mode's rack lends anyone several makers' guns
  {
    name: 'weapon-icons',
    lines:
      'give pickadoll; give kpisten; give repan; give hagelbossa; give algstudsare; give guldartpuffra; give minigun; weapon pickadoll',
    help: "a gun of each maker but EPA-gänget, to see each one's picture on the weapon plate and, holding Q, in the wheel",
  },
  // these load the page again, as `url` does, so `url` is their last line: lines after it would not run
  {
    name: 'low-spec',
    lines: 'url veg=low cloudQuality=low',
    help: 'the trees and clouds a phone starts with, for profiling on a desktop',
  },
  {
    name: 'review-light',
    lines: 'url time=16 cycle=off clouds=clear',
    help: 'steady afternoon light under a clear sky, for review screenshots',
  },
  {
    name: 'night-lamps',
    lines: 'url lights=on',
    help: 'the car lamps lit as in the dark, at any hour; the street lamps follow the clock (time night)',
  },
];

/** The names `?mode=` takes: the showcase macros. */
export const MODES: readonly string[] = BUILT_IN_MACROS.filter(m => m.showcase).map(m => m.name);

/** a console line that needs the RC toys' code, which every player downloads after the page (#703): `rc …`, and `go rc` or `go ringbanan` by any of go's names */
const TOYS_LINE = new RegExp(
  `^(?:rc|(?:${[GO_COMMAND.NAME, ...GO_COMMAND.ALIASES].join('|')})\\s+(?:rc|ringbanan))(?:\\s|$)`,
  'i',
);
const MACRO_LINE = /^macro\s+(\S+)/i;

/**
 * Whether a link's console lines (`macro <mode>` for `?mode=`, or `?cmd=`) need the RC toys' code, so they wait for its
 * download and the rest run at once (main.ts, runLinkLines). A built-in macro's lines are looked into; a macro of the
 * player's own, or a name that is none, might need them, so it counts as needing them.
 */
export function linesNeedToys(lines: string): boolean {
  return splitLines(lines).some(line => {
    if (TOYS_LINE.test(line)) return true;
    const name = MACRO_LINE.exec(line)?.[1]?.toLowerCase();
    if (!name) return false;
    const macro = BUILT_IN_MACROS.find(m => m.name === name);
    return !macro || linesNeedToys(macro.lines);
  });
}
