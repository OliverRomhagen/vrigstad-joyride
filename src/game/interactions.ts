// One list of what E can do where you stand (#534). Each interaction answers, every time it is asked, with an offer (what
// the prompt says and the command E runs) or with nothing. E runs the first offer's command and the prompt shows the same
// offer, so the two can't disagree, and a new thing to do is one more interaction, not an edit to E and to the prompt.
// Plain data and functions: the prompt (prompt.ts) draws an offer, and nothing here knows the page.
import type { NamedCharacter } from './characters';
import type { Outcome } from './commands';

/**
 * Where each interaction stands in the list: the first one that offers wins. The order is the one E and the prompt
 * kept by hand before (#534); gaps leave room for new ones between.
 */
export const INTERACTION_RANK = {
  /** playing with your cat, E puts the wand away, whatever else is near */
  WAND: 100,
  /** inside a safehouse, E takes you out */
  INSIDE: 200,
  /** a screen is open (the menu plate, the garage, the pause menu): the prompt waits, and E closes only the menu plate */
  MENU: 300,
  /** up on a bass box you man (lab crews): E gets you down */
  BOX_SEAT: 400,
  /** steering a toy by remote (lab rc): E puts the remote down */
  REMOTE_HELD: 500,
  /** at the range's gun bench: E puts the gun in your hand in its vise (#511) */
  GUN_BENCH: 540,
  /** at the range's weapon table: E borrows the gun in reach, before the table's gateway in front of it */
  RANGE_TABLE: 550,
  /** at the arena's rack, before a round runs: E takes the item in reach into your arsenal, or puts it back */
  ARENA_RACK: 560,
  /** on foot at a gateway (#2211): before the cats, places and cars around it */
  GATEWAY: 600,
  /** on foot at a dropped gun of another build than yours (drops.ts): E swaps the two. Before Play again, as a round's
   * Halmgubbar drop their guns where it ends */
  GUN_SWAP: 610,
  /** a challenge round over in the arena: E plays it again */
  ARENA_AGAIN: 620,
  /** on foot at an item lying in the village (#339): E takes it into your hands */
  PICKUP: 650,
  /** a cat in reach, when it is nearer than a place (catFirst) */
  CAT: 700,
  /** a safehouse's door or the kiosk's hatch */
  PLACE: 800,
  /** the pantmaskin at Hemköp: E feeds it your empty cans (pant.ts) */
  PANTMASKIN: 850,
  /** the barber chair in the salon on Torget (#2924): E sits you down for a haircut */
  BARBER_CHAIR: 860,
  /** the range's firing line (#545) */
  RANGE: 900,
  /** the kiosk's secret back hatch on her night side */
  KIOSK_BACK: 1000,
  /** Bulten, Skroten's yard dog */
  DOG: 1100,
  /** Plåt-Pelle */
  OWNER: 1200,
  /** an RC toy in reach on foot (lab rc) */
  REMOTE_TOY: 1300,
  /** in a car on Skroten's ring or the workshop's lift: his offer before getting out */
  SKROTEN: 1400,
  /** in a car: getting out */
  EXIT: 1500,
  /** at a parked car's tail, its bass box to climb onto (lab crews): before the car, whose doors are further forward */
  BOX_CLIMB: 1600,
  /** a car in reach on foot: getting in, taking it, or asking its price on Skroten's lot */
  CAR: 1700,
  /** someone in the street in reach on foot (#718): E talks to them. After the car, so a person walking past a car you
   * stand at doesn't take E from it; before the RC helicopter from range, which is offered anywhere within its signal's
   * reach, so while it hovers in range Talk would otherwise never be offered */
  PERSON: 1750,
  /** no car near: the RC helicopter taken back from range (lab rc) */
  REMOTE_RANGE: 1800,
} as const;

/**
 * What a mark in the world is for, which its colour and its floating icon say (render/mark-meshes.ts): the same on the
 * minimap. A purpose, not a place: every safehouse is HIDE.
 */
export const MarkPurpose = {
  /** a safehouse: lie low to lose the stars */
  HIDE: 'hide',
  /** the kiosk: money changes hands */
  SHOP: 'shop',
  /** Skroten: sell, mend or buy a car */
  CARS: 'cars',
  /** a gateway: into a mode or an experiment, somewhere else */
  GATEWAY: 'gateway',
  /** an objective: where a job wants you, there while the job does */
  OBJECTIVE: 'objective',
} as const;
export type MarkPurpose = (typeof MarkPurpose)[keyof typeof MarkPurpose];

/**
 * Each purpose's colour (sRGB, as CSS writes it): one meaning each, the same on the ring and its icon (render/mark-meshes.ts),
 * Skroten's lift, the minimap (hud.ts) and the full map (ui/MapOverlay.svelte).
 */
export const MARK_COLOUR: Record<MarkPurpose, string> = {
  [MarkPurpose.HIDE]: '#4fd27a',
  [MarkPurpose.SHOP]: '#f2c230',
  [MarkPurpose.CARS]: '#d2692f',
  [MarkPurpose.GATEWAY]: '#9a5cff', // violet, which no place in the village uses: somewhere else. Saturated, as tone mapping greys it
  [MarkPurpose.OBJECTIVE]: '#5ad1ff', // the waypoint's cyan too: the minimap and the map draw it in this (hud.ts, MapOverlay.svelte)
};

/** A spot in the world where something can be done, drawn as a ring and maybe an icon: lit while E would act there. */
export interface Mark {
  /** names it among the marks, and in the offer it lights: `place:Kiosken`, `gateway:rc-stand` */
  readonly id: string;
  readonly purpose: MarkPurpose;
  readonly x: number;
  readonly z: number;
  /** the ring's radius (m) */
  readonly radiusM: number;
}

/** How much nearer (m) another spot must be before it takes E from the one that has it, so the two don't flicker. */
const NEAREST_STICK_M = 0.3;

/** The kinds of note the prompt shows beside an offer's label. */
export const PromptNoteKind = {
  /** a quieter key and what it does (`V` Driver's seat): on a keyboard only, as the touch pad labels its own buttons */
  KEYS: 'keys',
  /** a quiet word beside the label (`Lab`), on every screen */
  TAG: 'tag',
  /** who a named character is: B on a keyboard, a chip to tap on touch (#1476) */
  WHO: 'who',
  /** an RC toy's build mode: B on a keyboard, a chip to tap on touch (lab rc) */
  BUILD: 'build',
  /** the bass box's switch between its shots: a chip to tap, on touch only, where the pad has no room for its key */
  BOX_MODE: 'box-mode',
  /**
   * another thing to do here, which E isn't: B on a keyboard, a chip to tap on touch, and either runs its command line.
   * The safehouse's wardrobe beside its Go outside (#2217)
   */
  SECOND: 'second',
} as const;

/** One note beside an offer's label, as data: the prompt draws it. */
export type PromptNote =
  | { readonly kind: typeof PromptNoteKind.KEYS; readonly keys: readonly string[]; readonly text: string }
  | { readonly kind: typeof PromptNoteKind.TAG; readonly text: string }
  | { readonly kind: typeof PromptNoteKind.WHO; readonly who: NamedCharacter }
  | { readonly kind: typeof PromptNoteKind.BUILD; readonly label: string }
  | { readonly kind: typeof PromptNoteKind.BOX_MODE; readonly text: string }
  | { readonly kind: typeof PromptNoteKind.SECOND; readonly label: string; readonly run: string };

/** What one interaction offers where you stand now. */
export interface Offer {
  /** what the prompt says, as plain text (the prompt escapes it): `Pet the cat`, `Closed · opens 07:00` */
  readonly label: string;
  /** the command line E runs; none when E only waits (someone is coming to the hatch) */
  readonly run?: string;
  /** the prompt shows no E key: E does nothing here, or only says why not (the kiosk shut) */
  readonly noKey?: boolean;
  /** the letter the prompt shows for its key, when it isn't E: F while a flying RC toy has Q and E to turn */
  readonly key?: string;
  /** no prompt at all, though E still runs `run`: a menu covers it, or the touch pad's E button says it */
  readonly quiet?: boolean;
  readonly notes?: readonly PromptNote[];
  /** the mark it belongs to (Mark.id): the ring that lights up while this is what E would do */
  readonly mark?: string;
  /**
   * How far (m) you stand from what it acts on, for an offer at a spot: where the reaches of two spots overlap, the
   * nearer one wins, wherever their ranks put them (#2219). An offer without one keeps its rank.
   */
  readonly distM?: number;
  /**
   * E tries `run` first and, when it is refused, goes on to the next offer; the prompt shows the next one. Its rule says
   * why itself: in a car on Skroten's ring, his offer comes before getting out, and he says why he won't buy.
   */
  readonly fallThrough?: boolean;
}

/** One thing E can do somewhere: asked every time E is pressed and the prompt is drawn. */
export interface Interaction {
  /** where it stands in the list: INTERACTION_RANK */
  readonly rank: number;
  /** it needs you able to reach: not up on a roof, where nothing below is in reach (#1526), nor knocked flat */
  readonly reaches?: boolean;
  /** what it offers now, or null when it has nothing to do here */
  offer(): Offer | null;
}

/** Why a command E runs didn't happen, when what it acts on isn't there. */
export const INTERACTION_REFUSAL = {
  /** nothing of the kind in reach */
  NOT_IN_REACH: 'not-in-reach',
  /** the car you drive is too fast for it: what getting out refuses too */
  TOO_FAST: 'too-fast',
  /** you are in a car: what you'd act on is out on foot */
  ALREADY_DRIVING: 'already-driving',
  /** another screen is open over the game, one this command can't close */
  MENU_OPEN: 'menu-open',
} as const;

/** What the list reads from the rest of the game. */
export interface InteractionsDeps {
  canReach(): boolean; // false up on a roof or knocked flat: the interactions that reach are skipped
}

// what names an offer from one ask to the next: its mark, or else what it runs and says
const keyOf = (o: Offer) => o.mark ?? (o.run ?? '') + '|' + o.label;

/** The interactions, in rank order; E and the prompt read the same first offer. */
export class Interactions {
  private readonly list: Interaction[] = [];
  private readonly g: InteractionsDeps;
  // which spot's offer was nearest last time, so a step either way at the edge doesn't swap them back and forth
  private nearestKey: string | null = null;

  constructor(g: InteractionsDeps) {
    this.g = g;
  }

  /** Adds an interaction at its rank; one of the same rank goes after those already there. */
  add(...items: Interaction[]) {
    for (const item of items) {
      const at = this.list.findIndex(i => i.rank > item.rank);
      this.list.splice(at < 0 ? this.list.length : at, 0, item);
    }
  }

  /**
   * The offers where you stand now, first to last: in rank order, but for the offers at a spot, of which the nearest
   * comes where the first of them stood, the one that had E kept unless another is NEAREST_STICK_M nearer.
   */
  offers(): Offer[] {
    const reach = this.g.canReach(),
      all: Offer[] = [];
    for (const i of this.list) {
      if (i.reaches && !reach) continue;
      const o = i.offer();
      if (o) all.push(o);
    }
    const first = all.findIndex(o => o.distM !== undefined);
    if (first < 0) {
      this.nearestKey = null;
      return all;
    }
    let best = first,
      bestD = Infinity;
    for (let i = first; i < all.length; i++) {
      const d = all[i].distM;
      if (d === undefined) continue;
      const stuck = keyOf(all[i]) === this.nearestKey ? d - NEAREST_STICK_M : d;
      if (stuck < bestD) {
        best = i;
        bestD = stuck;
      }
    }
    this.nearestKey = keyOf(all[best]);
    if (best !== first) all.splice(first, 0, ...all.splice(best, 1));
    return all;
  }

  /** The offer the prompt shows: the first that isn't only tried first. */
  get top(): Offer | null {
    for (const o of this.offers()) if (!o.fallThrough) return o;
    return null;
  }

  /**
   * E: runs the first offer's command; an offer tried first that is refused hands on to the next. A refusal of any other
   * goes to `show`, which E shows as its reason.
   */
  press(execute: (line: string) => Outcome, show: (refused: Outcome) => void) {
    for (const o of this.offers()) {
      if (!o.run) {
        if (o.fallThrough) continue;
        return;
      }
      const outcome = execute(o.run);
      if (outcome.ok) return;
      if (!o.fallThrough) return show(outcome);
    }
  }
}
