// A workshop: tabs of shelves, a shelf's choices, and what the picks do, as one screen draws them (workshop-screen.ts).
// Plåt-Pelle's garage (garage.ts) is one; a toy's build mode at its stand is another. Types only: no three.js, no DOM.

/** A tab of shelves. */
export interface WorkshopTab<T extends string, S extends string> {
  id: T;
  label: string;
  shelves: readonly S[];
}

/** A choice on the open shelf, as the screen draws it. */
export interface WorkshopChoice {
  name: string;
  help: string;
  price: string; // its price, or a word in its place ('Fitted' for what the car has); '' for none
  swatch: string | null; // a paint's colour
  picked: boolean;
  locked: boolean; // can't be picked: an upgrade doesn't come off again
}

/** One row of what the picks do: now, and with what's picked. Shares are 0–1, for a bar. */
export interface WorkshopStat {
  label: string;
  from: string;
  to: string;
  fromShare: number;
  toShare: number;
  better: boolean; // the picks improve it, or leave it
}

/** A line under the stats; `key`, when there is one, is a key shown beside it (the T that flips an EPA's limiter). */
export interface WorkshopNote {
  text: string;
  key: string | null;
}

/** What the screen reads from a workshop and sends it. */
export interface Workshop<T extends string, S extends string> {
  readonly isOpen: boolean;
  readonly version: number; // goes up whenever what the screen draws changes
  readonly tab: T;
  readonly shelf: S;
  tabs(): readonly WorkshopTab<T, S>[];
  /** The open tab's shelves. */
  shelves(): readonly S[];
  shelfLabel(s: S): string;
  /** What is picked on a shelf, for its row. */
  pickedName(s: S): string;
  /** Whether what is picked on a shelf differs from what is there. */
  changed(s: S): boolean;
  choices(): WorkshopChoice[];
  stats(): WorkshopStat[];
  /** What is said about the open shelf: the line over its choices, and what a screen reader reads when it changes. */
  line(): string;
  note(): WorkshopNote | null;
  setTab(id: T): void;
  stepTab(d: 1 | -1): void;
  setShelf(s: S): void;
  stepShelf(d: 1 | -1): void;
  pick(i: number): void;
  close(): void;
}
