// A mode's setup screen, as plain data: what a player picks before a mode starts (a course, a squad, a loadout, a
// level), which ui/ModeSetupScreen.svelte draws for any mode that describes one. The arena's is the first (arena.ts
// arenaSetup). Start runs one console line made from the picks (setupLine), so the screen changes the game only through
// a command, as every button does, and a macro or the console can run the same line. Plain data: no three.js, no DOM.

/** The kinds of field a setup has. */
export const SetupFieldKind = {
  /** one of a few options: a course, a squad, a kind of round */
  CHOICE: 'choice',
  /** any number of options: a loadout */
  PICK: 'pick',
  /** one of a few levels, each a set of slider values, with the sliders themselves folded away as Advanced */
  LEVEL: 'level',
} as const;

/** One option of a choice or a pick, or one level: its id in the command line, and what the screen says. */
export interface SetupOption {
  readonly id: string;
  readonly label: string;
  /** a line more, under the options while it is chosen */
  readonly hint?: string;
  /** the label's language when it isn't English, such as 'sv' for a weapon's Swedish name, for a screen reader */
  readonly lang?: string;
}

interface FieldBase {
  /** the field's id: the key of its value in SetupValues */
  readonly id: string;
  readonly label: string;
}

export interface ChoiceField extends FieldBase {
  readonly kind: typeof SetupFieldKind.CHOICE;
  readonly options: readonly SetupOption[];
}

export interface PickField extends FieldBase {
  readonly kind: typeof SetupFieldKind.PICK;
  readonly options: readonly SetupOption[];
  /** said after the first picked option's label, such as 'in your hands' */
  readonly firstHint?: string;
  /** said with nothing picked */
  readonly emptyHint?: string;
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

export type SetupField = ChoiceField | PickField | LevelField;

/** A mode's setup: its title, its fields in order, the command Start runs and what its button says. */
export interface ModeSetup {
  readonly title: string;
  /** the command the picks are added to, each field's value a word, in the fields' order (setupLine) */
  readonly command: string;
  readonly start: string;
  readonly fields: readonly SetupField[];
}

/** What a field holds: a choice's option id, a pick's option ids, a level's slider values by slider id. */
export type SetupValue = string | readonly string[] | Readonly<Record<string, number>>;
export type SetupValues = Readonly<Record<string, SetupValue>>;

/** the word for a pick with nothing picked: a command line has no empty word */
export const NONE_PICKED = '-';

/**
 * The line Start runs: the setup's command, then each field's value as a word, in order. A choice is its option's id, a
 * pick its ids joined by commas (NONE_PICKED for none), a level its sliders' values in the sliders' order.
 */
export function setupLine(setup: ModeSetup, values: SetupValues): string {
  const words = [setup.command];
  for (const f of setup.fields) {
    const v = values[f.id];
    if (f.kind === SetupFieldKind.CHOICE) words.push(typeof v === 'string' ? v : (f.options[0]?.id ?? NONE_PICKED));
    else if (f.kind === SetupFieldKind.PICK) {
      const ids = Array.isArray(v) ? v : [];
      words.push(ids.length ? ids.join(',') : NONE_PICKED);
    } else {
      const nums = typeof v === 'object' && !Array.isArray(v) ? (v as Readonly<Record<string, number>>) : {};
      for (const s of f.sliders) words.push(String(sliderValue(s, nums)));
    }
  }
  return words.join(' ');
}

/** The level whose values the sliders hold now, or null when they were moved off every level's (custom). */
export function levelOf(field: LevelField, values: Readonly<Record<string, number>>): SetupLevel | null {
  return (
    field.levels.find(l =>
      field.sliders.every(s => Math.abs(sliderValue(s, l.values) - sliderValue(s, values)) < 1e-9),
    ) ?? null
  );
}
