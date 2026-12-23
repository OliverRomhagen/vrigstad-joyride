// The bass box (#704): a two-cone cabinet on the EPA-traktor's load bed, facing backwards, on a milk crate and a turntable,
// that plays EPA-dunk from where it stands (src/game/bass-boxes.ts, audio/placed-music.ts). EPA-gänget's gang EPA wears it.
// On its turntable it turns as the bass cannon (#2136, sim/bass-cannon.ts) when one of the gang mans it (BASS_BOX_MOUNT). Not on his shelves yet: it fits no car in the
// garage until he sells it, with a cheap one and dad's old hi-fi speaker beside it (#465). Plain data.

import { type CarMount, MountWeapon } from '#game/sim/car-mount';
import { type CarParts, PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

export const BASS_BOX_OPTIONS = { GANG: 'ganget' } as const;

/**
 * Where its speakers' faces are, in the EPA-traktor's body frame (m: -z forward, +y up), the cones' middle: the music plays
 * from here, and the beat's rings grow out of it (render/car-parts/bass-box.ts builds the box round it).
 */
export const BASS_BOX_SPEAKER = { x: 0, y: 1.5, z: 1.78 } as const;

/** how deep the cabinet is, front to its speakers' face (m): render/car-parts/bass-box.ts builds it so */
export const BASS_BOX_DEPTH_M = 0.45;

/** The box as a mount: its turntable, half the cabinet's depth ahead of the speakers, turning briskly for a gunner
 * leaning on a BMX handlebar, round to either side of the bed but not over the cab. */
export const BASS_BOX_MOUNT: CarMount = {
  weapon: MountWeapon.BASS,
  pivot: { x: 0, z: BASS_BOX_SPEAKER.z - BASS_BOX_DEPTH_M / 2 },
  turnRadS: 2.2,
  yawMaxRad: 1.9,
};

/** The box as you man it yourself (#2140): it turns all the way round, its shots flying over the cab, which passes
 * them (they pass through the car they're fired from), and nearly as fast as you look, a half turn in about half a
 * second, so its paint goes where your crosshair is */
export const BASS_BOX_SEAT_MOUNT: CarMount = { ...BASS_BOX_MOUNT, turnRadS: 6, yawMaxRad: Math.PI };

/** where its gunner stands (m): on the bed this far from the turntable towards the cab, behind the handlebar, facing over
 * the box; render/car-parts/bass-box.ts stands its gunner's spot there */
export const BASS_BOX_GUNNER_M = 0.6;

/** m from the middle of the cabinet's rear face to each of its two cones, either side; the drawing's too */
export const BASS_BOX_CONE_APART_M = 0.25;

/** What you fire from a box you man (#2140): bass blasts on the music's kicks, or a stream of paint shots. */
export const BassBoxMode = { MUSIC: 'music', FIRE: 'fire' } as const;
export type BassBoxMode = (typeof BassBoxMode)[keyof typeof BassBoxMode];

/** The box's volume knob: this many steps, and the one it starts on. */
export const BASS_BOX_STEPS = 5;
export const BASS_BOX_START_STEP = 4;
/** one step on the knob (dB): five steps from 12 dB down to 4 dB up from where it starts */
const STEP_DB = 4;
/** dB the box plays over the piece as mixed, at the step it starts on: a car's stereo turned up past sense, nearly
 * drowning its own engine. The master's limiter catches what goes over */
const LIFT_DB = 8;
/** m within which the box plays at full volume: as far as the camera sits behind the car you drive, the same as your
 * own engine's (engine-sound.ts), so zooming out the two fall off together */
export const BASS_BOX_FULL_M = 12;

/** What a car's driver switches on the box: off and on, and its volume knob. */
export interface BassBoxSwitch {
  parts: CarParts;
  bassBoxOff: boolean;
  /** the knob, 1 to BASS_BOX_STEPS */
  bassBoxStep: number;
}

/** How loud the box plays at `step` on the knob, as a share of the piece as mixed. */
export const bassBoxGain = (step: number) => 10 ** (((step - BASS_BOX_START_STEP) * STEP_DB + LIFT_DB) / 20);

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
