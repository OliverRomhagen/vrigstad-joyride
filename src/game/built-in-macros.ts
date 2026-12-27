// The macros every dev console has (#584): `macro <name>` runs one, `macro list` shows them beside your own. To add
// one, add a line: a kebab-case name, its lines as you would type them after `macro add <name>`, and what it is for.
// A saved macro can't take a built-in's name: one that had it first is renamed (macros.ts). A built-in can't be removed.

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
}

export const BUILT_IN_MACROS: readonly BuiltInMacro[] = [
  { name: 'dusk-torget', lines: 'go torget; time dusk; time hold', help: 'Torget at dusk, the clock held' },
  { name: 'noon', lines: 'time noon; time hold', help: 'midday light, the clock held' },
  { name: 'calm', lines: 'god on; stars 0', help: 'no harm, and the police called off' },
  { name: 'chase', lines: 'god on; stars 3', help: 'three stars to drive from, without getting caught' },
  // in the Volvo by Torget with all three police cars on their way, unable to be caught: to hear their sirens come and
  // go, wailing far off and yelping on your tail (#1426)
  {
    name: 'police-chase',
    lines: 'god on; car volvo240; enter; stars 3',
    help: 'in the Volvo with three police cars on their way, sirens going, and god mode so they never catch you',
    showcase: true,
  },
  {
    name: 'build',
    lines: 'build on',
    help: 'build mode: move, turn and paint the houses, and add houses, benches, lamps and bins',
    showcase: true,
  },
  // the Volvo at Torget, with its engine running, so the first thing to try is H; every model has its own horn (#130)
  {
    name: 'horn',
    lines: 'car volvo240; enter',
    help: 'in a Volvo 240 at Torget: hold H to sound its horn',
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
  // at night, when the canopy, the price sign and the pumps are lit (#798); the EPA at the pump is yours to take
  {
    name: 'macken',
    lines: 'time night; go macken',
    help: 'at the petrol station on Jönköpingsvägen at night, with an EPA at the pump to take',
    showcase: true,
  },
  // a step in front of the shovel leaning on the fence by Torget, facing it, at noon, so E takes it (#339)
  {
    name: 'shovel',
    lines: 'time noon; go shovel',
    help: 'in front of the shovel by Torget, for E to take it',
    showcase: true,
  },
  // noon held, since Skroten is shut at night; the car is the Volvo 240, which every part fits; `enter` takes the car beside you, and
  // `go verkstan` carries it onto the lift, where E opens the garage
  {
    name: 'garage',
    lines: 'time noon; time hold; kr 5000; car volvo240; enter; go verkstan',
    help: "in a Volvo on Plåt-Pelle's lift at noon with 5 000 riksdaler, ready for E to open the garage",
    showcase: true,
  },
  // the same lift with the motocross on it, for its own shelves: springs, sprockets, tyres and the pipe (#1785)
  {
    name: 'bike-garage',
    lines: 'time noon; time hold; kr 5000; car husqvarna-250cr; enter; go verkstan',
    help: "on the motocross on Plåt-Pelle's lift at noon with 5 000 riksdaler, ready for E to open the garage",
    showcase: true,
  },
  // noon held, since he only works the yard while Skroten is open
  {
    name: 'skroten',
    lines: 'time noon; time hold; go skroten',
    help: "in Skroten's yard at noon, where Plåt-Pelle walks between the heaps and throws plåt onto them",
    showcase: true,
  },
  {
    name: 'hot-potato',
    lines: 'potato',
    help: 'a round of het potatis at the kiosk, on foot, its fee paid',
    showcase: true,
  },
  // the weapons are given only in dev mode, but a round at the range lends anyone the pickadoll
  {
    name: 'range',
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
  // the arena east of the range: the village switched off around it, and Halmgubben, the first fighter, to shoot until
  // he's utslagen; walking off its grounds brings the village back
  {
    name: 'arena',
    lines: 'arena; spawn halmgubbe',
    help: 'in the arena with the pickadoll lent: no traffic, people or police, and Halmgubben to shoot',
    showcase: true,
  },
  // the arena at a harder setting, as a macro of spawns: a course with cover on your side (a plank wall right before
  // you, which hides you from the whole row, and two more with gaps to step out to and shoot through: a bale is too low to hide a standing body) and on theirs (two bales and a wall), then four Halmgubbar among it who shoot back: a still sharpshooter slow to fire, one at level 0.4, a quick strafer
  // spraying wild, and one strafing at a jog with twice the health at level 0.6
  {
    name: 'arena-squad',
    lines:
      'arena; spawn wall -3.5 -5.5 0; spawn wall 3.5 -5.5 0; spawn wall 0 -6.8 0; ' +
      'spawn bale -6 -2.5; spawn bale 6 -2.5; spawn wall 0 -1 90; ' +
      'spawn halmgubbe 0 100 0.9 0.2; spawn halmgubbe 0.4 100 0.4; spawn halmgubbe 0.7 100 0.2 0.9; spawn halmgubbe 1 200 0.6',
    help: 'in the arena against four Halmgubbar who shoot back, among straw bales and plank walls, from one standing still to one strafing quick and taking twice as much',
  },
  // the arena's challenge: the same course and squad, but those you down stay down. Down them all to win; let them down
  // you and you lose
  {
    name: 'arena-challenge',
    lines:
      'arena challenge; spawn wall -3.5 -5.5 0; spawn wall 3.5 -5.5 0; spawn wall 0 -6.8 0; ' +
      'spawn bale -6 -2.5; spawn bale 6 -2.5; spawn wall 0 -1 90; ' +
      'spawn halmgubbe 0 100 0.9 0.2; spawn halmgubbe 0.4 100 0.4; spawn halmgubbe 0.7 100 0.2 0.9; spawn halmgubbe 1 200 0.6',
    help: 'a challenge round in the arena: four Halmgubbar who shoot back and stay down once downed; down them all before they down you',
    showcase: true,
  },
  // the strays come out by Torget's walls; a cat of your own follows you, tail up, and sits when you stop (#1151)
  {
    name: 'cats',
    lines: 'go torget; time noon; time hold; adopt cat',
    help: 'on Torget at noon with a cat of your own, among the strays: walk, run and stop to see them move, and pick Leka in your cat’s menu to play with the wand',
    showcase: true,
  },
  // tonight's dark, whatever the hour you open it: the clock keeps Swedish time (#1677), so by day there's no night to see
  {
    name: 'night',
    lines: 'go torget; time night',
    help: 'Torget at 23:00 tonight, under the moon and the stars, the clock running on',
    showcase: true,
  },
  // no mode for the night heist while it's a lab (#1722): a mode's name is for good, and a lab can be dropped. Until it
  // graduates, its link is ?lab=heist&dev&cmd=time hold;time night;go heist, and the graduation adds the `heist` mode
  // nor for the RC toys (lab rc, #703), for the same reason: ?lab=rc&dev&cmd=macro rc-stand until they graduate, when
  // this becomes the `rc-stand` mode, which Lillebror's gateway (src/game/sim/gateways.ts) can then run. Nor for the crews (lab crews, #704): ?lab=crews&dev&cmd=time hold;time noon;go crews
  // until they graduate
  {
    name: 'rc-stand',
    lines: 'time noon; time hold; go rc',
    help: "behind the RC plane at the toys' stand on Torget at noon, ready for E to throw it (lab rc)",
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
