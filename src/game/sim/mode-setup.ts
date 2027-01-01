// A mode's setup screen, as plain data: what a player picks before a mode starts (a course, a squad, a loadout, a
// level), which ui/ModeSetupScreen.svelte draws for any mode that describes one. The arena's is the first (arena.ts
// arenaSetup). Start runs one console line made from the picks (setupLine), so the screen changes the game only through
// a command, as every button does, and a macro or the console can run the same line. Plain data: no three.js, no DOM.

import type { WorkshopStat } from '#game/workshop';

/** The kinds of field a setup has. */
export const SetupFieldKind = {
  /** one of a few options: a course, a squad, a kind of round */
  CHOICE: 'choice',
  /** any number of options: a loadout */
  PICK: 'pick',
  /** one of a few levels, each a set of slider values, with the sliders themselves folded away as Advanced */
  LEVEL: 'level',
  /** a loadout of slots, each one option or none: a main gun, a sidearm, something to hit with, something to throw */
  SLOTS: 'slots',
} as const;

/** One option of a choice or a pick, or one level: its id in the command line, and what the screen says. */
export interface SetupOption {
  readonly id: string;
  readonly label: string;
  /** a line more, under the options while it is chosen */
  readonly hint?: string;
  /** the label's language when it isn't English, such as 'sv' for a weapon's Swedish name, for a screen reader */
  readonly lang?: string;
  /** what it does, in numbers, for a loadout's items: rows the screen draws as the workshop's, with bars */
  readonly stats?: readonly SetupStat[];
  /** what it is, in a word or two each, such as 'Auto' or 'Two hands': tags over its stats */
  readonly traits?: readonly string[];
  /** a picture of it, for a choice drawn as cards (ChoiceLook.CARDS): its course over the streets round it */
  readonly sketch?: SetupSketch;
  /** a line of numbers under its hint, for a choice drawn as cards: your best time and the par */
  readonly detail?: string;
  /**
   * Why it can't start now, such as a mode for players you aren't in a room with: drawn greyed with this said on it, and
   * still pickable, so a screen reader reads why; its command refuses it as ever
   */
  readonly unavailable?: string;
  /**
   * Shown, and pickable, only while another field holds one of these values: a toy's builds while that toy is picked
   * (rc-play.ts). Left out, always. A choice whose option is hidden by a change holds its first one shown (choiceOf).
   */
  readonly shownWhen?: { readonly field: string; readonly is: readonly string[] };
}

/** A choice's options shown for the picks now: those whose shownWhen the other field's value meets. */
export function shownOptions(f: ChoiceField, values: SetupValues): readonly SetupOption[] {
  if (!f.options.some(o => o.shownWhen)) return f.options;
  return f.options.filter(o => {
    if (!o.shownWhen) return true;
    const v = values[o.shownWhen.field];
    return typeof v === 'string' && o.shownWhen.is.includes(v);
  });
}

/** What a choice holds for the picks now: its value while that option is shown, else its first option shown. */
export function choiceOf(f: ChoiceField, values: SetupValues): string | undefined {
  const shown = shownOptions(f, values),
    v = values[f.id];
  return typeof v === 'string' && shown.some(o => o.id === v) ? v : shown[0]?.id;
}

/**
 * The picks with each choice on an option that is shown: a pick a change hid moves to its field's first option shown,
 * so the screen never holds a value its Start, its summary or its preview would read differently.
 */
export function shownPicks(setup: ModeSetup, values: SetupValues): SetupValues {
  let out = values;
  for (const f of setup.fields) {
    if (f.kind !== SetupFieldKind.CHOICE) continue;
    const id = choiceOf(f, out);
    if (id !== undefined && out[f.id] !== id) out = { ...out, [f.id]: id };
  }
  return out;
}

/** One number an option has: its bar is full at `top`, and `text` says it with its unit. */
export interface SetupStat {
  readonly label: string;
  readonly value: number;
  readonly top: number;
  readonly text: string;
  /** less is better, such as a spread or a fuse */
  readonly lowerIsBetter?: boolean;
}

/**
 * `to`'s stats as the workshop's rows (workshop.ts WorkshopStat), each set against `from`'s row of the same label: what
 * a slot held before, and what it is shown now. A row `from` hasn't, or no `from`, shows `to` alone, as unchanged.
 */
export function compareStats(from: readonly SetupStat[] | null, to: readonly SetupStat[]): WorkshopStat[] {
  const share = (s: SetupStat) => (s.top > 0 ? Math.min(1, Math.max(0, s.value / s.top)) : 0);
  return to.map(t => {
    const f = from?.find(s => s.label === t.label) ?? t;
    return {
      label: t.label,
      from: f.text,
      to: t.text,
      fromShare: share(f),
      toShare: share(t),
      better: t.lowerIsBetter ? t.value <= f.value : t.value >= f.value,
    };
  });
}

/** How much room a field gets on the screen. */
export const SetupEmphasis = {
  /** what the setup is most about, such as the arena's loadout: drawn first and big, its label its heading */
  HERO: 'hero',
  /** the rest, drawn small together under the setup's compactLabel */
  COMPACT: 'compact',
} as const;
type SetupEmphasis = (typeof SetupEmphasis)[keyof typeof SetupEmphasis];

interface FieldBase {
  /** the field's id: the key of its value in SetupValues */
  readonly id: string;
  readonly label: string;
  /** COMPACT when left out; one field at most is the HERO (the first, if several say so) */
  readonly emphasis?: SetupEmphasis;
}

/** How a choice is drawn: its options on one strip, as tabs over the stage, or as big cards with their pictures. */
export const ChoiceLook = {
  /** a joined row of buttons, one pressed: the default */
  BUTTONS: 'buttons',
  /** tabs over the stage (ModeSetup.stage), such as Lillebror's toys: the thing the stage shows */
  TABS: 'tabs',
  /** a card each, with its sketch, hint and detail, such as what to do with a toy */
  CARDS: 'cards',
} as const;
type ChoiceLook = (typeof ChoiceLook)[keyof typeof ChoiceLook];

/**
 * A button beside a field that does something with the picks other than Start, such as rebuilding the toy picked: it
 * runs the line Start would (setupLine) under its own command, after the screen closes, so the console can run it too.
 */
export interface SetupAction {
  readonly label: string;
  /** the label's language when it isn't English, for a screen reader */
  readonly lang?: string;
  /** what it does, in a line, for a screen reader and the button's title */
  readonly hint: string;
  /** the command the picks are added to, as ModeSetup.command is */
  readonly command: string;
}

export interface ChoiceField extends FieldBase {
  readonly kind: typeof SetupFieldKind.CHOICE;
  readonly options: readonly SetupOption[];
  /** BUTTONS when left out */
  readonly look?: ChoiceLook;
  /** a button beside it; a staged setup draws a field with one open, never folded away */
  readonly action?: SetupAction;
}

export interface PickField extends FieldBase {
  readonly kind: typeof SetupFieldKind.PICK;
  readonly options: readonly SetupOption[];
  /** said after the first picked option's label, such as 'in your hands' */
  readonly firstHint?: string;
  /** said with nothing picked */
  readonly emptyHint?: string;
}

/** One slot of a loadout: what goes in it, and what it is called empty. */
export interface SetupSlot {
  readonly id: string;
  readonly label: string;
  readonly options: readonly SetupOption[];
  /** what the slot holds when nothing is in it, such as 'Fists' */
  readonly empty: string;
  /** what nothing in it does, when it does something (fists that shove): as an option's stats and traits */
  readonly emptyStats?: readonly SetupStat[];
  readonly emptyTraits?: readonly string[];
}

/**
 * A loadout: slots, each one of its options or none (NONE_PICKED). The first slot filled is what you start with in your
 * hands, so the slots' order is also which comes first.
 */
export interface SlotsField extends FieldBase {
  readonly kind: typeof SetupFieldKind.SLOTS;
  readonly slots: readonly SetupSlot[];
  /** said after what is in your hands, such as 'in your hands' */
  readonly firstHint?: string;
  /** said with every slot empty */
  readonly emptyHint?: string;
  /** its options are items the game can show in 3D (a gun): the screen shows them big, with the slots over them */
  readonly showsItems?: boolean;
}

/** One of a level's sliders: a number between min and max, in steps. */
export interface SetupSlider {
  readonly id: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** written before its value, such as '×' for a factor; it shows as many decimals as its step has */
  readonly prefix?: string;
}

/** A slider's value where the values leave it out: its min, in the command line, the view and levelOf alike. */
export function sliderValue(s: SetupSlider, values: Readonly<Record<string, number>>): number {
  return values[s.id] ?? s.min;
}

/** A level: the value each slider takes at it. */
export interface SetupLevel extends SetupOption {
  readonly values: Readonly<Record<string, number>>;
}

export interface LevelField extends FieldBase {
  readonly kind: typeof SetupFieldKind.LEVEL;
  readonly levels: readonly SetupLevel[];
  readonly sliders: readonly SetupSlider[];
}

export type SetupField = ChoiceField | PickField | LevelField | SlotsField;

/** What a mark on a setup's map stands for: its look on the map. */
export const MapMarkKind = {
  /** cover taller than a man: a solid bar */
  FULL_COVER: 'full-cover',
  /** cover to crouch behind: a hatched bar, told apart by its pattern as well as its colour */
  LOW_COVER: 'low-cover',
  /** something on the grounds that isn't cover, such as the arena's rack: an outline with its label */
  FIXTURE: 'fixture',
  /** where you start, facing up the map */
  START: 'start',
  /** someone against you: a numbered disc, with their lane when they move */
  FOE: 'foe',
} as const;
type MapMarkKind = (typeof MapMarkKind)[keyof typeof MapMarkKind];

/**
 * One mark on a setup's map, in metres seen from where you start: `across` to your right, `ahead` away from you, so
 * the map is drawn from your end with you at the bottom.
 */
export interface MapMark {
  readonly kind: MapMarkKind;
  readonly across: number;
  readonly ahead: number;
  /** its size across and ahead before it is turned (m); a start's and a foe's are left to the map */
  readonly width?: number;
  readonly depth?: number;
  /** degrees clockwise on the map */
  readonly turn?: number;
  /** a foe's number, the same as their roster row's */
  readonly n?: number;
  /** how far a foe moves either side of their spot, across (m) */
  readonly lane?: number;
  /** what a fixture is called on the map */
  readonly label?: string;
}

/** A setup's map: what stands where for the picks now. */
export interface SetupMap {
  /** the map in a few words, for a screen reader: who and how much cover */
  readonly label: string;
  /** a line under it */
  readonly caption?: string;
  /** what it takes in (m): the marks with a margin */
  readonly across: readonly [number, number];
  readonly ahead: readonly [number, number];
  readonly marks: readonly MapMark[];
}

/** What a mark on a sketch stands for. */
export const SketchMarkKind = {
  /** a ring to fly through, drawn edge on, across its heading */
  RING: 'ring',
  /** a gate on the ground to drive through, drawn as its two posts */
  GATE: 'gate',
  /** where something is picked up */
  PICKUP: 'pickup',
  /** where something is set down */
  DROP: 'drop',
  /** where you start: the stand */
  START: 'start',
} as const;
type SketchMarkKind = (typeof SketchMarkKind)[keyof typeof SketchMarkKind];

/** One mark on a sketch, in world metres (x east, z south), as the course's own data has it. */
export interface SketchMark {
  readonly kind: SketchMarkKind;
  readonly x: number;
  readonly z: number;
  /** its heading (rad, 0 north, as a car's), for a ring or a gate: which way it is passed */
  readonly h?: number;
  /** its half width (m), for a ring or a gate */
  readonly radius?: number;
}

/** How a sketch's route joins its marks: not at all, from the first to the last, or round and back to the first. */
export const SketchRoute = { NONE: 'none', OPEN: 'open', LOOP: 'loop' } as const;
export type SketchRoute = (typeof SketchRoute)[keyof typeof SketchRoute];

/**
 * A picture of a course, north up, as a map of the streets round it: what an option of a choice drawn as cards shows.
 * In world metres, so it is drawn from the course's own data and can't go stale when the course moves.
 */
export interface SetupSketch {
  /** the picture in a few words, for a screen reader: what it shows and where */
  readonly label: string;
  /** what it takes in (m): west, north, east and south edges */
  readonly box: readonly [number, number, number, number];
  /** the streets in it, each a line of points as x, z, x, z, … */
  readonly streets: readonly (readonly number[])[];
  /** the buildings in it, each a footprint as x, z, x, z, … */
  readonly blocks: readonly (readonly number[])[];
  /** the lakes in it, each an outline as x, z, x, z, … */
  readonly water: readonly (readonly number[])[];
  readonly marks: readonly SketchMark[];
  /** how the route joins the marks other than the start, in order; NONE when left out */
  readonly route?: SketchRoute;
  /** a circle round a spot: how far a signal reaches */
  readonly reach?: { readonly x: number; readonly z: number; readonly r: number };
}

/**
 * What a setup with a stage shows behind its card: the game's own view of the thing picked, such as Lillebror's toy,
 * framed by the game's camera in the part of the screen the card leaves clear. The screen tells it each pick, each drag
 * and where its clear part is; what it draws is the game's.
 */
export interface SetupStage {
  /** frames what `values` picks, as the screen opens and after each pick */
  show(values: SetupValues): void;
  /** a drag over the stage: `dx` px right, `dy` px down */
  spin(dx: number, dy: number): void;
  /** the screen closed: the view goes back to how it was */
  stop(): void;
}

/** One measure on a roster row: a share for its bar, and the word for it, which says it without the bar. */
export interface RosterStat {
  readonly label: string;
  /** 0 to 1 */
  readonly share: number;
  readonly text: string;
}

/** One of those against you, as the roster lists them. */
export interface RosterRow {
  /** their number, the same as on the map */
  readonly n: number;
  /** what tells them apart first, such as the gun they hold */
  readonly label: string;
  /** the label's language when it isn't English */
  readonly lang?: string;
  /** how they move, in words */
  readonly move: string;
  readonly stats: readonly RosterStat[];
}

/**
 * A card for what the hero field has picked, under it: its name, what it is in a tag or two, and what it does as the
 * workshop's rows, against what it is compared with (Lillebror's toy with its build, against its own).
 */
export interface SetupCard {
  readonly label: string;
  /** the label's language when it isn't English, for a screen reader */
  readonly lang?: string;
  readonly traits?: readonly string[];
  readonly rows: readonly WorkshopStat[];
  /** what the rows are measured against, said over them, such as 'Against the standard build' */
  readonly against?: string;
}

/**
 * What a setup shows beside its fields for the picks now: a map of the grounds and who is on them, or a card for the
 * hero's pick.
 */
export interface SetupPreview {
  readonly map?: SetupMap;
  readonly roster?: readonly RosterRow[];
  readonly card?: SetupCard;
}

/** A mode's setup: its title, its fields in order, the command Start runs and what its button says. */
export interface ModeSetup {
  readonly title: string;
  /** the command the picks are added to, each field's value a word, in the fields' order (setupLine) */
  readonly command: string;
  readonly start: string;
  /** what the button that closes it, starting nothing, says: what leaving does in this mode; 'Cancel' when left out */
  readonly leave?: string;
  /**
   * the console line that button runs as it closes the screen, such as `arena off` after a round: left out, it only
   * closes it, as Esc always does
   */
  readonly leaveLine?: string;
  readonly fields: readonly SetupField[];
  /**
   * The map and roster for the picks now, asked again as they change; left out, the screen is its fields alone. A
   * function, where the rest is data, as what it shows follows every field at once (a squad at a level, on a course)
   */
  readonly preview?: (values: SetupValues) => SetupPreview;
  /** where the map and the roster go among the compact fields: after the field with this id, else before them all */
  readonly mapAfter?: string;
  readonly rosterAfter?: string;
  /** the heading over the compact fields when a field is the hero, such as 'The fight' */
  readonly compactLabel?: string;
  /**
   * The game's view of what is picked, behind the card: the card docks to the side (to the bottom on a phone) and
   * leaves the rest of the screen to it. Left out, the card sits in the middle over a dimmed game.
   */
  readonly stage?: SetupStage;
}

/**
 * A setup's fields as the screen draws them: the hero (the first field marked HERO), and the rest in order. Start's
 * line keeps the fields' own order (setupLine), whatever the screen draws first.
 */
export function splitFields(setup: ModeSetup): { hero: SetupField | undefined; compact: SetupField[] } {
  const hero = setup.fields.find(f => f.emphasis === SetupEmphasis.HERO);
  return { hero, compact: setup.fields.filter(f => f !== hero) };
}

/**
 * What a field holds, in words, for a summary of the picks: a choice's option, a pick's options, a level's name or
 * 'Custom', a loadout's items; '' when nothing is picked.
 */
export function pickedLabel(field: SetupField, value: SetupValue | undefined, values?: SetupValues): string {
  if (field.kind === SetupFieldKind.CHOICE) {
    // without the other picks, an option is taken as shown: which are hidden depends on them
    const id = values ? choiceOf(field, { ...values, [field.id]: value as SetupValue }) : value;
    return (field.options.find(o => o.id === id) ?? field.options[0])?.label ?? '';
  }
  if (field.kind === SetupFieldKind.PICK) {
    const ids = Array.isArray(value) ? value : [];
    return field.options
      .filter(o => ids.includes(o.id))
      .map(o => o.label)
      .join(', ');
  }
  if (field.kind === SetupFieldKind.SLOTS) {
    const ids = slotPicks(field, value);
    return field.slots
      .flatMap(s => s.options)
      .filter(o => ids.includes(o.id))
      .map(o => o.label)
      .join(', ');
  }
  const nums = typeof value === 'object' && !Array.isArray(value) ? (value as Readonly<Record<string, number>>) : {};
  return levelOf(field, nums)?.label ?? 'Custom';
}

/**
 * What a field holds: a choice's option id, a pick's option ids, a level's slider values by slider id, a loadout's
 * option id by slot id (NONE_PICKED for an empty one).
 */
export type SetupValue =
  | string
  | readonly string[]
  | Readonly<Record<string, number>>
  | Readonly<Record<string, string>>;
export type SetupValues = Readonly<Record<string, SetupValue>>;

/** the word for a pick with nothing picked: a command line has no empty word */
export const NONE_PICKED = '-';

/**
 * The line Start runs: the setup's command (or an action's), then each field's value as a word, in order. A choice is its option's id, a
 * pick its ids joined by commas (NONE_PICKED for none), a level its sliders' values in the sliders' order.
 */
export function setupLine(setup: ModeSetup, values: SetupValues, command = setup.command): string {
  const words = [command];
  for (const f of setup.fields) {
    const v = values[f.id];
    if (f.kind === SetupFieldKind.CHOICE) words.push(choiceOf(f, values) ?? NONE_PICKED);
    else if (f.kind === SetupFieldKind.PICK) {
      const ids = Array.isArray(v) ? v : [];
      words.push(ids.length ? ids.join(',') : NONE_PICKED);
    } else if (f.kind === SetupFieldKind.SLOTS) {
      const ids = slotPicks(f, v);
      words.push(ids.length ? ids.join(',') : NONE_PICKED);
    } else {
      const nums = typeof v === 'object' && !Array.isArray(v) ? (v as Readonly<Record<string, number>>) : {};
      for (const s of f.sliders) words.push(String(sliderValue(s, nums)));
    }
  }
  return words.join(' ');
}

/** What a loadout's slots hold, in the slots' order, leaving out the empty ones and any id not among a slot's options. */
export function slotPicks(field: SlotsField, value: SetupValue | undefined): string[] {
  const bySlot = typeof value === 'object' && !Array.isArray(value) ? (value as Readonly<Record<string, unknown>>) : {};
  const ids: string[] = [];
  for (const s of field.slots) {
    const id = bySlot[s.id];
    if (typeof id === 'string' && s.options.some(o => o.id === id)) ids.push(id);
  }
  return ids;
}

/** A loadout's slots filled from a list of items: each slot takes the first of them among its options, or none. */
export function fillSlots(field: SlotsField, items: readonly string[]): Readonly<Record<string, string>> {
  const bySlot: Record<string, string> = {};
  for (const s of field.slots) bySlot[s.id] = items.find(id => s.options.some(o => o.id === id)) ?? NONE_PICKED;
  return bySlot;
}

/** The level whose values the sliders hold now, or null when they were moved off every level's (custom). */
export function levelOf(field: LevelField, values: Readonly<Record<string, number>>): SetupLevel | null {
  return (
    field.levels.find(l =>
      field.sliders.every(s => Math.abs(sliderValue(s, l.values) - sliderValue(s, values)) < 1e-9),
    ) ?? null
  );
}
