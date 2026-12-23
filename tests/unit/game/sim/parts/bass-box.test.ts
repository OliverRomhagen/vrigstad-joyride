import { describe, expect, it } from 'vitest';
import { PART_SLOTS } from '#game/sim/car-part-types';
import {
  BASS_BOX_OPTIONS,
  BASS_BOX_START_STEP,
  BASS_BOX_STEPS,
  bassBoxGain,
  flipBassBox,
  turnBassBox,
} from '#game/sim/parts/bass-box';

const withBox = () => ({
  parts: { [PART_SLOTS.BASS_BOX]: BASS_BOX_OPTIONS.GANG },
  bassBoxOff: false,
  bassBoxStep: BASS_BOX_START_STEP,
});

describe('the bass box’s switch and knob', () => {
  it('switches off and on, and does nothing on a car without one', () => {
    const c = withBox();
    expect(flipBassBox(c)).toBe('”Klick. Tyst på flaket.”');
    expect(c.bassBoxOff).toBe(true);
    expect(flipBassBox(c)).toBe('”Klick. Dunka på!”');
    expect(c.bassBoxOff).toBe(false);
    const plain = { parts: {}, bassBoxOff: false, bassBoxStep: BASS_BOX_START_STEP };
    expect(flipBassBox(plain)).toBeNull();
    expect(turnBassBox(plain, 1)).toBeNull();
    expect(plain.bassBoxOff).toBe(false);
    expect(flipBassBox(null)).toBeNull();
  });

  it('turns between its first and last step, and a turn switches it back on', () => {
    const c = withBox();
    c.bassBoxOff = true;
    expect(turnBassBox(c, 1)).toBe('Bass box on, volume 5 of 5, loudest');
    expect(turnBassBox(c, -1)).toBe('Bass box volume 4 of 5');
    expect(c.bassBoxOff).toBe(false);
    for (let i = 0; i < 10; i++) turnBassBox(c, 1);
    expect(c.bassBoxStep).toBe(BASS_BOX_STEPS);
    for (let i = 0; i < 10; i++) turnBassBox(c, -1);
    expect(c.bassBoxStep).toBe(1);
  });

  it('plays 8 dB over the piece as mixed on its first step, 4 dB down at the bottom and 12 dB up at the top', () => {
    expect(20 * Math.log10(bassBoxGain(BASS_BOX_START_STEP))).toBeCloseTo(8); // turned up past the piece as mixed
    expect(20 * Math.log10(bassBoxGain(1))).toBeCloseTo(-4);
    expect(20 * Math.log10(bassBoxGain(BASS_BOX_STEPS))).toBeCloseTo(12);
  });
});
