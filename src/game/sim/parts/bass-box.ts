// The bass box (#704): a two-cone cabinet on the EPA-traktor's load bed, facing backwards, on a milk crate and a turntable,
// that plays EPA-dunk from where it stands (src/game/bass-boxes.ts, audio/placed-music.ts). EPA-gänget's gang EPA wears it.
// The turntable is where it will turn as the mounted bass cannon (#2136). Not on his shelves yet: it fits no car in the
// garage until he sells it, with a cheap one and dad's old hi-fi speaker beside it (#465). Plain data.
import { PART_SLOTS, PART_TABS, type PartShelf } from '#game/sim/car-part-types';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';

export const BASS_BOX_OPTIONS = { GANG: 'ganget' } as const;

/**
 * Where its speakers' faces are, in the EPA-traktor's body frame (m: -z forward, +y up), the cones' middle: the music plays
 * from here, and the beat's rings grow out of it (render/car-parts/bass-box.ts builds the box round it).
 */
export const BASS_BOX_SPEAKER = { x: 0, y: 1.5, z: 1.78 } as const;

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
