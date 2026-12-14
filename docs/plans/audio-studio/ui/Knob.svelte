<!--
  A rotary knob, as on a synth: drag up or down to turn it (Shift for fine), or the arrow keys, Page Up and Down, Home
  and End once it has focus. It takes the same value and scale as Slider, so a pitch still turns on a log scale; the
  gold arc fills from zero, or from the middle for a value that goes both ways (a detune, a bend).
-->
<script>
import { fromShare, TAPER, toShare } from '../logic.js';

let { id, value, scale, text, label = '', disabled = false, oninput, onchange } = $props();

/** this much vertical movement sweeps the whole range; Shift makes it four times finer */
const DRAG_RANGE_PX = 180;
const FINE = 4;
/** the knob turns through 270 degrees, from seven to five o'clock */
const START_DEG = -135;
const SWEEP_DEG = 270;
/** an arrow key moves 1 % of the range, Shift a fifth of that, Page Up and Down 10 % */
const STEP = 0.01;
const PAGE = 0.1;
const C = 22;
const R = 17;

let share = $derived(toShare(value, scale));
let origin = $derived(scale.taper === TAPER.SIGNED ? 0.5 : 0);
let drag = null;

const turnTo = s => oninput(fromShare(Math.min(1, Math.max(0, s)), scale));
const point = (s, r = R) => {
  const a = ((START_DEG + s * SWEEP_DEG) * Math.PI) / 180;
  return [C + r * Math.sin(a), C - r * Math.cos(a)];
};
/** the arc between two places on the dial, as an SVG path */
function arc(from, to) {
  const [a, b] = from < to ? [from, to] : [to, from];
  if (b - a < 0.002) return '';
  const [x1, y1] = point(a);
  const [x2, y2] = point(b);
  return `M${x1} ${y1}A${R} ${R} 0 ${(b - a) * SWEEP_DEG > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}
let tip = $derived(point(share, R - 6));

function press(e) {
  if (disabled || e.button !== 0) return;
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  e.currentTarget.focus();
  drag = { y: e.clientY, share };
}
function turn(e) {
  if (!drag) return;
  turnTo(drag.share + (drag.y - e.clientY) / (DRAG_RANGE_PX * (e.shiftKey ? FINE : 1)));
}
function letGo() {
  if (!drag) return;
  drag = null;
  onchange?.();
}
const KEY_STEPS = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 };
function key(e) {
  if (disabled) return;
  let next = null;
  if (e.key in KEY_STEPS) next = share + KEY_STEPS[e.key] * (e.shiftKey ? STEP / 5 : STEP);
  else if (e.key === 'PageUp') next = share + PAGE;
  else if (e.key === 'PageDown') next = share - PAGE;
  else if (e.key === 'Home') next = 0;
  else if (e.key === 'End') next = 1;
  if (next === null) return;
  e.preventDefault();
  turnTo(next);
}
/** letting go of a key is letting go of the knob: a one-shot plays, a loop that couldn't follow starts again */
const keyUp = e => {
  if (!disabled && (e.key in KEY_STEPS || ['PageUp', 'PageDown', 'Home', 'End'].includes(e.key))) onchange?.();
};
</script>

<div
  {id}
  class={['knob-dial', { disabled }]}
  role="slider"
  tabindex={disabled ? -1 : 0}
  aria-label={label}
  aria-valuemin="0"
  aria-valuemax="100"
  aria-valuenow={Math.round(share * 100)}
  aria-valuetext={text}
  aria-disabled={disabled}
  title={disabled ? text : `${label}: ${text} (drag up or down, Shift for fine)`}
  onpointerdown={press}
  onpointermove={turn}
  onpointerup={letGo}
  onpointercancel={letGo}
  onkeydown={key}
  onkeyup={keyUp}
>
  <svg viewBox="0 0 44 44" aria-hidden="true">
    <circle class="body" cx={C} cy={C} r={R - 3} />
    <path class="track" d={arc(0, 1)} />
    <path class="fill" d={arc(origin, share)} />
    <line class="pointer" x1={C} y1={C} x2={tip[0]} y2={tip[1]} />
  </svg>
</div>
