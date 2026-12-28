// Handwritten notes (#2677): paper someone in the village wrote and pinned up, which E opens to read. The first is Galne
// Gunnar's notice for his shooting guild at Torget, which is also a way into the arena (sim/gateways.ts). Each note is
// plain data: what it says, who signed it and what the E prompt calls reading it. Where one is pinned is its gateway's
// site, or later its own; the page draws it in the world (render/notes.ts) and opens it to read (note-screen.svelte.ts).
// Its words are what a person in the game wrote, so they are Swedish, in Småland's dialect; the prompt is English UI.

/** The hand the village writes in (src/fonts/handwriting.ts), as CSS and a canvas name it, at its one weight. */
export const HAND_FONT = { FAMILY: 'Caveat', WEIGHT: 600 } as const;

/** The notes, by id: kebab-case, as the test hook reports the one you read. */
export const NoteId = { GILLET: 'gillet' } as const;
export type NoteId = (typeof NoteId)[keyof typeof NoteId];

/** One handwritten note. */
export interface Note {
  readonly id: NoteId;
  /** the line at the top, written big: the one that reads from a few metres off, on the paper in the world */
  readonly heading: string;
  /** the rest, a line each as it is written: short enough to read on a phone, about 36 characters at most */
  readonly lines: readonly string[];
  /** who wrote it, as they sign it */
  readonly signed: string;
  /** what the E prompt offers, after the key: a reading verb, so a note reads apart from a mode's way in */
  readonly read: string;
  /** the paper's colour and the ink's, as written (sRGB) */
  readonly paper: string;
  readonly ink: string;
}

export const NOTES: Readonly<Record<NoteId, Note>> = {
  // from the writer agent, after the user's own "Kom å gå mä i skytteföreningen": he means every word of it
  [NoteId.GILLET]: {
    id: NoteId.GILLET,
    heading: 'Kom å gå mä i gillet!',
    lines: [
      'Svinseryds Skyttegille, sen 1949,',
      'söker nya medlemmar.',
      'Levande har företräde.',
      'Gubbarna övar redan varje morron.',
      'Skjutbanan, Stockarydsvägen.',
    ],
    signed: '– Gunnar, ordf. å sekr. å kassör',
    read: "Read the guild's notice",
    paper: '#f3ecd8', // warm, a sheet torn off a pad
    ink: '#2a2860', // a blue-black ballpoint: about 11:1 on the paper, which thin handwriting needs
  },
};
