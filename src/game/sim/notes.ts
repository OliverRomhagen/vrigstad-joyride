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

/** A point on a note's paper, as shares of its width from the left and its height from the top. */
export interface OnPaper {
  readonly x: number;
  readonly y: number;
}

/**
 * The used paper target a note is written on the back of: its rings show faintly through, about the bull's middle, and the
 * shots that went through it are holes in the note. Pinned up with the spent cases. On the board's paper its holes are
 * placed clear of the writing by hand; on the screen they keep a strip of their own, between the writing and the signature.
 */
export interface ShotTarget {
  readonly bull: OnPaper;
  readonly holes: readonly OnPaper[];
}

/**
 * A shot target's rings and holes, as shares of the paper's width, so the board's paper and the screen's draw them alike:
 * from one ring to the next, how many show, how many the black bull covers, a ring's line, a hole's radius, and the grey
 * ring a bullet wipes off round it.
 */
export const TARGET_LOOK = {
  RING_STEP: 0.066,
  RINGS: 9,
  BULL_RINGS: 3,
  LINE: 0.006,
  HOLE_R: 0.012,
  WIPE_R: 0.018,
} as const;
/** a note's paper, A5 upright: its height per unit of its width, the one place the board's paper and the screen's take it from */
export const PAPER_HEIGHT_PER_WIDTH = 50 / 36;

/** One handwritten note. */
export interface Note {
  readonly id: NoteId;
  /** the line at the top, written big: the one that reads from a few metres off, on the paper in the world */
  readonly heading: string;
  /** the rest, a line each as it is written: short enough to read on a phone, about 36 characters at most */
  readonly lines: readonly string[];
  /** who wrote it, as they sign it */
  readonly signature: string;
  /** what the E prompt offers, after the key: a reading verb, so a note reads apart from a mode's way in */
  readonly readLabel: string;
  /** the paper's colour and the ink's, as written (sRGB) */
  readonly paper: string;
  readonly ink: string;
  /** the paper is the back of a shot target */
  readonly onTarget?: ShotTarget;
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
    signature: '– Gunnar, ordf. å sekr. å kassör',
    readLabel: "Read the guild's notice",
    paper: '#f3ecd8', // warm, a sheet torn off a pad
    ink: '#2a2860', // a blue-black ballpoint: about 11:1 on the paper, which thin handwriting needs
    // a guild of one wastes no paper: written on the back of a target he shot, a tight group low left of the bull, under the
    // writing and left of the signature
    onTarget: {
      bull: { x: 0.3, y: 0.76 },
      holes: [
        { x: 0.26, y: 0.75 },
        { x: 0.32, y: 0.78 },
        { x: 0.28, y: 0.81 },
      ],
    },
  },
};
