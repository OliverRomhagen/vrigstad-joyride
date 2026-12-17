// Where a tunable's value sits on the tune panel's slider (#277). Most ranges are straight; one that spans a hundredfold or
// more is logarithmic, or every value near its low end is in the slider's first few pixels (physics.drive.wheel-friction
// runs 0.5 to 1000 with its default at 2). Pure: the panel reads it, a test checks it.

/** A range whose top is this many times its bottom, or more, gets a logarithmic slider. */
const LOG_RANGE_RATIO = 100;
/** The slider runs from 0 to this, whatever the range: a value has this many steps between min and max. */
export const SLIDER_STEPS = 1000;
/** The significant digits a log slider's value is rounded to: its steps are a share of the value, so more say nothing. */
const LOG_DIGITS = 3;

/** Whether the slider for this range is logarithmic. */
export const isLogRange = (min: number, max: number) => min > 0 && max / min >= LOG_RANGE_RATIO;

/** The slider's position, 0 to SLIDER_STEPS, for a value in [min, max]. */
export function toSlider(value: number, min: number, max: number) {
  const v = Math.min(max, Math.max(min, value));
  const share = isLogRange(min, max)
    ? Math.log(v / min) / Math.log(max / min)
    : max > min
      ? (v - min) / (max - min)
      : 0;
  return share * SLIDER_STEPS;
}

/** The value at a slider position, kept inside [min, max]; a log slider's is rounded to LOG_DIGITS significant digits. */
export function fromSlider(position: number, min: number, max: number) {
  const share = Math.min(1, Math.max(0, position / SLIDER_STEPS));
  // clamped either way: min + (max − min) can land a rounding step past max, which the registry refuses
  const v = isLogRange(min, max)
    ? Number((min * (max / min) ** share).toPrecision(LOG_DIGITS))
    : min + share * (max - min);
  return Math.min(max, Math.max(min, v));
}
