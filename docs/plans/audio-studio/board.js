// The board's layout: each module as a box with a socket per input, placed in columns by how far it is from the
// sources, so cables run left to right. Pure: Board.svelte draws it and handles the dragging.
import { MODULE_KINDS, OUT } from './kinds.js';

export const NODE_W = 140;
export const HEAD_H = 28;
export const ROW_H = 20;
/** the output jack's height on its box, level with the name */
export const OUT_Y = 14;
const COL_GAP = 64;
const ROW_GAP = 18;
export const PAD = 16;

/** a module's sockets, top to bottom: its sound input first, then each knob a cable can move */
export function socketsOf(patch, name) {
  if (name === OUT) return ['in'];
  const kind = MODULE_KINDS[patch.modules[name].kind];
  return [
    ...(kind.signalIn ? ['in'] : []),
    ...Object.entries(kind.knobs)
      .filter(([, spec]) => spec.wireable)
      .map(([knob]) => knob),
  ];
}

export const heightOf = (patch, name) => HEAD_H + socketsOf(patch, name).length * ROW_H + 8;

/** where each module goes when nobody has dragged it: a column per step from the sources */
export function defaultPositions(patch) {
  const names = Object.keys(patch.modules);
  const depth = Object.fromEntries(names.map(n => [n, 0]));
  // a patch has no loops, so this settles within as many passes as it has modules
  for (let pass = 0; pass < names.length; pass++)
    for (const w of patch.wires)
      if (w.to !== OUT && depth[w.to] !== undefined && depth[w.from] !== undefined)
        depth[w.to] = Math.max(depth[w.to], depth[w.from] + 1);
  depth[OUT] = Math.max(0, ...Object.values(depth)) + 1;
  const columns = [];
  for (const n of [...names, OUT]) {
    columns[depth[n]] ??= [];
    columns[depth[n]].push(n);
  }
  const pos = {};
  columns.forEach((col, i) => {
    let y = PAD;
    for (const n of col ?? []) {
      pos[n] = { x: PAD + i * (NODE_W + COL_GAP), y };
      y += heightOf(patch, n) + ROW_GAP;
    }
  });
  return pos;
}

/** a cable's curve, from an output to a socket */
export function cablePath(x1, y1, x2, y2) {
  const bend = Math.max(40, Math.abs(x2 - x1) / 2);
  return `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`;
}
