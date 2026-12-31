// Console macros (#584): several lines saved under a name, run with one word. Pure: no DOM, no three.js. The page passes
// in where the saved ones are kept (localStorage), so the rules run in a unit test with a stub. docs/console.md has more.
import { BUILT_IN_MACROS } from './built-in-macros';
import { arg, command, group, optional, rest, word } from './command-args';
import { type Commands, isKebabCase, type Outcome, refuse, reloading, splitLines, UsageError } from './commands';

/** Where the saved macros are kept: localStorage in the page. Reading or writing it may throw (blocked storage). */
export interface MacroStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Why a macro command said no, for code that matches on it (see `refuse` in commands.ts). */
export const MACRO_REFUSAL = {
  /** no macro by that name */
  UNKNOWN: 'unknown-macro',
  /** a name that isn't kebab-case, or is one of the macro command's own words */
  BAD_NAME: 'bad-macro-name',
  /** a built-in macro's name, which can't be saved over or removed */
  BUILT_IN: 'built-in-macro',
  /** a macro with no lines */
  EMPTY: 'empty-macro',
  /** a macro that would run itself, directly or through others */
  LOOP: 'macro-loop',
  /** one of the macro's lines wasn't done, so the lines after it didn't run */
  STOPPED: 'macro-stopped',
} as const;

const STORE_KEY = 'joyride.macros';
/** The macro command's own words, which no macro can be called. */
export const SUBCOMMAND = { ADD: 'add', LIST: 'list', REMOVE: 'remove' } as const;
const SUBCOMMANDS: readonly string[] = Object.values(SUBCOMMAND);

/**
 * Told when a mode, a showcase macro, is set up: before its lines run, and after they all did, or that a line was
 * refused after others had run.
 */
export interface ModeListener {
  entering(name: string): void;
  entered(name: string): void;
  refused(name: string): void;
}

/** The macros you saved and the built-in ones, and the `macro` command that adds, lists, removes and runs them. */
export class Macros {
  private readonly saved = new Map<string, readonly string[]>(); // your own, by name: each one's lines
  private readonly unread = new Map<string, unknown>(); // saved entries that aren't macros here (a newer build's): kept as they were
  private readonly builtIn = new Map(BUILT_IN_MACROS.map(m => [m.name, m]));
  private readonly renamed: string[] = []; // `old → new` for each saved macro whose name a built-in has taken
  private readonly running: string[] = []; // the macros running now, outermost first, to refuse one that runs itself

  constructor(
    private readonly storage: () => MacroStorage,
    private readonly modes?: ModeListener,
  ) {
    if (this.builtIn.size < BUILT_IN_MACROS.length) throw new Error('built-in macro names repeat');
    for (const m of BUILT_IN_MACROS)
      if (!this.nameIsFree(m.name) || splitLines(m.lines).length === 0)
        throw new Error(
          `built-in macro ${m.name}: a kebab-case name, not ${SUBCOMMANDS.join(', ')}, and a line or more`,
        );
    this.load();
  }

  /**
   * What to tell the player about their macros that a new built-in took the names of, or nothing. Keeps them under their
   * new names, so it is told once.
   */
  tellRenamed(): string | undefined {
    if (!this.renamed.length) return undefined;
    const kept = this.save() ? '' : NOT_KEPT;
    return `A built-in macro has taken the name of one you saved, so yours is renamed: ${this.renamed.join(', ')}.${kept}`;
  }

  /** Every macro's name, built-in and saved, sorted. */
  names(): string[] {
    return [...this.builtIn.keys(), ...this.saved.keys()].sort();
  }

  /** The lines of the macro with this name, or undefined. */
  linesOf(name: string): readonly string[] | undefined {
    const b = this.builtIn.get(name);
    return b ? splitLines(b.lines) : this.saved.get(name);
  }

  /** Saves lines (split on `;`) under a name, over a saved macro of that name. */
  add(name: string, text: string): Outcome | string {
    const bad = this.badName(name);
    if (bad) return bad;
    const lines = splitLines(text);
    if (lines.length === 0) return refuse(MACRO_REFUSAL.EMPTY, `${name} needs at least one line.`);
    const replaced = this.saved.has(name);
    this.saved.set(name, lines);
    this.unread.delete(name);
    const n = `${lines.length} line${lines.length > 1 ? 's' : ''}`;
    return `${replaced ? 'Replaced' : 'Saved'} ${name}: ${n}.${this.save() ? '' : NOT_KEPT}`;
  }

  /** Deletes a saved macro. */
  remove(name: string): Outcome | string {
    if (this.builtIn.has(name)) return refuse(MACRO_REFUSAL.BUILT_IN, `${name} is built in, and stays.`);
    if (!this.saved.delete(name)) return refuse(MACRO_REFUSAL.UNKNOWN, `No macro called ${name}.`);
    return `Removed ${name}.${this.save() ? '' : NOT_KEPT}`;
  }

  /** Every macro with its lines, built-in ones marked, and a saved one that shares a built-in's name but for a number. */
  list(): string {
    const names = this.names();
    if (names.length === 0) return 'No macros yet. Save one with macro add <name> <lines>.';
    return names
      .map(n => {
        const b = this.builtIn.get(n);
        if (b) return `${n}: ${b.lines} (built in: ${b.help})`;
        const base = n.replace(/-\d+$/, ''); // the name it had, if a built-in took it (see load)
        return `${n}: ${this.saved.get(n)?.join('; ')}${this.builtIn.has(base) ? ` (yours; ${base} is built in)` : ''}`;
      })
      .join('\n');
  }

  /**
   * Runs a macro's lines in order, with source `script`, and shows each one's answer. A line that isn't done stops it
   * there, and the answer names the line (`macro-stopped`); a macro that would run itself, directly or through others,
   * is refused (`macro-loop`), and so is every macro that ran it.
   */
  run(name: string, commands: Pick<Commands, 'executeLines'>): Outcome | string {
    const lines = this.linesOf(name);
    if (!lines) return refuse(MACRO_REFUSAL.UNKNOWN, `No macro called ${name}. macro list shows them.`);
    const from = this.running.indexOf(name);
    if (from >= 0)
      return refuse(
        MACRO_REFUSAL.LOOP,
        `${name} would run itself: ${[...this.running.slice(from), name].join(' → ')}.`,
      );
    const isMode = this.builtIn.get(name)?.showcase;
    if (isMode) this.modes?.entering(name);
    this.running.push(name);
    let runs: ReturnType<Commands['executeLines']>;
    try {
      runs = commands.executeLines(lines.join(';'), 'script');
    } finally {
      this.running.pop();
    }
    const shown = runs.map(r => `> ${r.line}${r.outcome.text ? '\n' + r.outcome.text : ''}`).join('\n');
    const last = runs[runs.length - 1];
    if (last && !last.outcome.ok) {
      // a circle is refused one level down, inside a line: hand its name up, so a caller sees the loop
      const code = last.outcome.code === MACRO_REFUSAL.LOOP ? MACRO_REFUSAL.LOOP : MACRO_REFUSAL.STOPPED;
      if (isMode && runs.length > 1) this.modes?.refused(name); // what the lines before it set up, taken down
      return refuse(code, `${shown}\nStopped ${name} at line ${runs.length}: ${last.line}`);
    }
    if (isMode) this.modes?.entered(name);
    // one that ends by loading the page again hands that up, so a macro that ran it stops there too
    return last?.outcome.ok && last.outcome.reloads ? reloading(shown) : shown;
  }

  /** Adds `macro`: `macro <name>` runs one, `macro add`, `macro list` and `macro remove` keep them. */
  registerCommands(commands: Pick<Commands, 'register' | 'executeLines'>): void {
    // any word, so a name that isn't a macro gets its own refusal (`unknown-macro`), not `usage`; Tab offers them all
    const macroName = arg(
      'macro',
      w => w.toLowerCase(),
      () => this.names(),
    );
    const macro = group({
      help: 'run several console lines saved under one name',
      details: 'macro alone lists them too. Lines are split on ;. Your own are kept in this browser.',
      examples: ['macro dusk-torget', 'macro add sunset go torget; time dusk', 'macro list', 'macro remove sunset'],
      args: [optional(macroName)],
      run: ({ macro }) => (macro === undefined ? this.list() : this.run(macro, commands)),
      subcommands: {
        [SUBCOMMAND.ADD]: command({
          help: 'save lines, split on ;, under a name',
          examples: ['macro add sunset go torget; time dusk; time hold'],
          args: [word('name'), rest('lines')],
          run: ({ name, lines }) => this.add(name.toLowerCase(), lines),
        }),
        [SUBCOMMAND.LIST]: command({ help: 'show every macro and its lines', args: [], run: () => this.list() }),
        [SUBCOMMAND.REMOVE]: command({
          help: 'delete a macro you saved',
          examples: ['macro remove sunset'],
          // any word, so a built-in's name gets its own answer; Tab offers only the saved ones
          args: [
            arg(
              'macro',
              w => w.toLowerCase(),
              () => [...this.saved.keys()].sort(),
            ),
          ],
          run: ({ macro }) => this.remove(macro),
        }),
      },
    });
    // A word that is no macro, with more after it, was most likely a subcommand misspelt (`macro ad sunset …`): say so,
    // where the group alone would only say there are too many words.
    commands.register('macro', {
      ...macro,
      run: (words, call) => {
        const first = words[0]?.toLowerCase();
        if (words.length > 1 && first !== undefined && !this.linesOf(first))
          throw new UsageError(`No macro called ${first}. Or a subcommand: ${SUBCOMMANDS.join(', ')}.`);
        return macro.run(words, call);
      },
    });
  }

  private badName(name: string): Outcome | undefined {
    if (this.builtIn.has(name))
      return refuse(MACRO_REFUSAL.BUILT_IN, `${name} is a built-in macro: pick another name.`);
    if (!this.nameIsFree(name))
      return refuse(MACRO_REFUSAL.BAD_NAME, `A macro's name is kebab-case and not ${SUBCOMMANDS.join(', ')}: ${name}.`);
    return undefined;
  }

  private nameIsFree(name: string) {
    return isKebabCase(name) && !SUBCOMMANDS.includes(name);
  }

  private load() {
    let raw: string | null = null;
    try {
      raw = this.storage().getItem(STORE_KEY);
    } catch {} // blocked storage: start with none saved
    if (!raw) return;
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      return; // not ours, or broken: leave it, and start with none saved
    }
    if (!data || typeof data !== 'object') return;
    // only what a macro can be: a free name and a list of lines that are strings
    for (const [name, lines] of Object.entries(data))
      if (
        this.nameIsFree(name) &&
        Array.isArray(lines) &&
        lines.every(l => typeof l === 'string') &&
        splitLines(lines.join(';')).length > 0
      ) {
        let kept = name;
        for (let n = 2; this.builtIn.has(kept) || (kept !== name && kept in data); n++) kept = `${name}-${n}`;
        if (kept !== name) this.renamed.push(`${name} → ${kept}`);
        this.saved.set(kept, splitLines(lines.join(';')));
      } else this.unread.set(name, lines);
  }

  /** Writes the saved macros, and the entries `load` couldn't read; false when the browser keeps no storage here. */
  private save(): boolean {
    try {
      this.storage().setItem(STORE_KEY, JSON.stringify(Object.fromEntries([...this.unread, ...this.saved])));
      return true;
    } catch {
      return false;
    }
  }
}

const NOT_KEPT = ' Not kept after a reload: this browser keeps no storage here.';
