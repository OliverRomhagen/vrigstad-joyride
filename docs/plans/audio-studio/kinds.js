// The kinds of module a sound is built from: the game's own (src/game/sim/sounds/kinds.ts), handed on to the studio's
// files, so a board here is built from exactly what the game plays. Only the studio's helpers are written here.
import { FILTER, KIND, KNOB, MODULE_KINDS } from '#game/sim/sounds/kinds';

export {
  CURVE,
  FILTER,
  GAME_INPUT,
  KIND,
  KNOB,
  MODULE_KINDS,
  NOISE,
  OUTPUT,
  SHELF_Q_MAX,
  WAVE,
} from '#game/sim/sounds/kinds';
export { BUS, OUT, PRIORITY } from '#game/sim/sounds/patch';
export { knobValue } from '#game/sim/sounds/play';

/** the unit of a depth or a mapping, which takes the unit and range of the knob it is wired to */
const OF_THE_KNOB_UNIT = MODULE_KINDS[KIND.LFO].knobs[KNOB.DEPTH].unit;

/** a depth or a mapping: in the unit of the knob a control is wired to, so its slider is drawn from that knob's range */
export const isOfTheKnob = spec => spec.unit === OF_THE_KNOB_UNIT;

/** a low- or high-pass reads its Q in dB, so a wire's plain numbers would land in the wrong unit: only a band-pass's takes one */
export const isShelfQ = (module, knob) =>
  module.kind === KIND.FILTER && knob === KNOB.Q && module.type !== FILTER.BANDPASS;

/** the module and knob a control's output is wired into, for drawing its depth or mapping in that knob's unit */
export function targetOf(patch, name) {
  const wire = patch.wires.find(w => w.from === name && w.knob);
  if (!wire) return null;
  const module = patch.modules[wire.to];
  return module ? { module, spec: MODULE_KINDS[module.kind].knobs[wire.knob] } : null;
}
