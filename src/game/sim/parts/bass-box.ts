// The bass box (#704): a two-cone cabinet on the EPA-traktor's load bed, facing backwards, on a milk crate and a turntable,
// that plays EPA-dunk from where it stands (src/game/bass-boxes.ts, audio/placed-music.ts). EPA-gänget's gang EPA wears it.
// The turntable is where it will turn as the mounted bass cannon (#2136). Not on his shelves yet: it fits no car in the
// garage until he sells it, with a cheap one and dad's old hi-fi speaker beside it (#465). Plain data.
import { type CarParts, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

export const BASS_BOX_OPTIONS = { GANG: 'ganget' } as const;

/**
 * Where its speakers' faces are, in the EPA-traktor's body frame (m: -z forward, +y up), the cones' middle: the music plays
 * from here, and the beat's rings grow out of it (render/car-parts/bass-box.ts builds the box round it).
 */
export const BASS_BOX_SPEAKER = { x: 0, y: 1.5, z: 1.78 } as const;

/** The box's volume knob: this many steps, and the one it starts on, which plays as the piece is mixed. */
export const BASS_BOX_STEPS = 5;
export const BASS_BOX_START_STEP = 4;
/** one step on the knob (dB): five steps from 12 dB down to 4 dB up */
const STEP_DB = 4;

/** What a car's driver switches on the box: off and on, and its volume knob. */
export interface BassBoxSwitch {
  parts: CarParts;
  bassBoxOff: boolean;
  /** the knob, 1 to BASS_BOX_STEPS */
  bassBoxStep: number;
}

/** How loud the box plays at `step` on the knob, as a share of the piece as mixed. */
export const bassBoxGain = (step: number) => 10 ** (((step - BASS_BOX_START_STEP) * STEP_DB) / 20);

/** Switches the box of the car you drive off or on; what the player says, or null when the car wears none. */
export function flipBassBox(c: BassBoxSwitch | null): string | null {
  if (!c?.parts[PART_SLOTS.BASS_BOX]) return null;
  c.bassBoxOff = !c.bassBoxOff;
  return c.bassBoxOff ? '”Klick. Tyst på flaket.”' : '”Klick. Dunka på!”';
}

/**
 * Turns the box's knob a step up (1) or down (-1), switching it on if it was off; what the toast says, or null when the
 * car wears none.
 */
export function turnBassBox(c: BassBoxSwitch | null, by: 1 | -1): string | null {
  if (!c?.parts[PART_SLOTS.BASS_BOX]) return null;
  const wasOff = c.bassBoxOff;
  c.bassBoxOff = false;
  c.bassBoxStep = Math.min(BASS_BOX_STEPS, Math.max(1, c.bassBoxStep + by));
  const end = c.bassBoxStep === BASS_BOX_STEPS ? ', loudest' : c.bassBoxStep === 1 ? ', quietest' : '';
  return `Bass box ${wasOff ? 'on, ' : ''}volume ${c.bassBoxStep} of ${BASS_BOX_STEPS}${end}`;
}

export const BASS_BOX: PartShelf = {
  slot: PART_SLOTS.BASS_BOX,
  label: 'Baslåda',
  tab: PART_TABS.SPECIAL,
  view: SHOWROOM_VIEWS.REAR,
  pelle: '”En baslåda på flaket. Hörs till Moheda om du vrider upp den.”',
  stock: { name: 'Ingen', help: 'An empty load bed' },
  options: [
    {
      id: BASS_BOX_OPTIONS.GANG,
      name: 'Gänget',
      help: 'Two cones, green caps and a BMX handlebar',
      kr: 900,
      raggar: 3,
    },
  ],
  fits: () => false,
};
