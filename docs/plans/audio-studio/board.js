// A mockup of the free board (audio.md, "The studio", step 3): the patch drawn as modules on a board, with a cable
// from each output to the socket it plugs into. Sound cables are solid, cables that move a knob are dashed. Modules can
// be dragged by their name; making and removing cables by dragging isn't in the mockup, so the rack stays the way to wire.
import { help } from './help.js';
import { MODULE_KINDS, OUT, OUTPUT } from './kinds.js';

const NODE_W = 140;
const HEAD_H = 28;
const ROW_H = 20;
const COL_GAP = 64;
const ROW_GAP = 18;
const PAD = 16;

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** a module's sockets, top to bottom: its sound input first, then each knob a cable can move */
function socketsOf(name, patch) {
  if (name === OUT) return ['in'];
  const kind = MODULE_KINDS[patch.modules[name].kind];
  return [
    ...(kind.signalIn ? ['in'] : []),
    ...Object.entries(kind.knobs)
      .filter(([, spec]) => spec.wireable)
      .map(([knob]) => knob),
  ];
}

const heightOf = (name, patch) => HEAD_H + socketsOf(name, patch).length * ROW_H + 8;

/** columns by how far a module is from the sources, so cables run left to right */
function defaultPositions(patch) {
  const names = Object.keys(patch.modules);
  const depth = Object.fromEntries(names.map(n => [n, 0]));
  // a patch has no loops, so this settles within as many passes as it has modules
  for (let pass = 0; pass < names.length; pass++)
    for (const w of patch.wires)
      if (w.to !== OUT && depth[w.to] !== undefined) depth[w.to] = Math.max(depth[w.to], depth[w.from] + 1);
  depth[OUT] = Math.max(0, ...Object.values(depth)) + 1;
  const columns = [];
  for (const n of [...names, OUT]) {
    columns[depth[n]] ??= [];
    columns[depth[n]].push(n);
  }
  const pos = {};
  columns.forEach((col, i) => {
    let y = PAD;
    for (const n of col) {
      pos[n] = { x: PAD + i * (NODE_W + COL_GAP), y };
      y += heightOf(n, patch) + ROW_GAP;
    }
  });
  return pos;
}

function nodeHtml(name, patch, p) {
  const m = patch.modules[name];
  const kind = m ? m.kind : 'the end, to its bus';
  const isControl = m && MODULE_KINDS[m.kind].output === OUTPUT.CONTROL;
  const rows = socketsOf(name, patch)
    .map(s => `<div class="sock"><i class="jack"></i>${s === 'in' ? 'sound in' : esc(s)}</div>`)
    .join('');
  const out = name === OUT ? '' : `<i class="jack out" title="${isControl ? 'moves a knob' : 'sound out'}"></i>`;
  return `<div class="node${isControl ? ' control' : ''}${name === OUT ? ' end' : ''}" data-node="${esc(name)}" style="left:${p.x}px;top:${p.y}px;width:${NODE_W}px"><div class="node-head"><b>${esc(name)}</b><span>${esc(kind)}</span></div>${out}${rows}</div>`;
}

/** draws the patch on `el`; `positions` keeps where each module was dragged, between redraws */
export function mountBoard(el, patch, positions) {
  const names = [...Object.keys(patch.modules), OUT];
  const fallback = defaultPositions(patch);
  for (const n of names) positions[n] ??= fallback[n];
  el.innerHTML = `<p class="board-note">A mockup of the free board: drag a module by its name. Solid cables carry sound, dashed ones move a knob. Wiring by dragging comes later; Full is the way to wire for now. ${help('board')}</p><div class="board-wrap"><div class="board"><svg class="cables" aria-hidden="true"></svg>${names.map(n => nodeHtml(n, patch, positions[n])).join('')}</div></div>`;
  const board = el.querySelector('.board');
  const svg = board.querySelector('svg');

  const socketY = (name, socket) =>
    positions[name].y + HEAD_H + socketsOf(name, patch).indexOf(socket) * ROW_H + ROW_H / 2;
  function draw() {
    let w = 0;
    let h = 0;
    for (const n of names) {
      w = Math.max(w, positions[n].x + NODE_W + PAD);
      h = Math.max(h, positions[n].y + heightOf(n, patch) + PAD);
    }
    board.style.width = `${w}px`;
    board.style.height = `${h}px`;
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.innerHTML = patch.wires
      .filter(wire => positions[wire.from] && positions[wire.to])
      .map(wire => {
        const x1 = positions[wire.from].x + NODE_W;
        const y1 = positions[wire.from].y + HEAD_H / 2;
        const x2 = positions[wire.to].x;
        const y2 = socketY(wire.to, wire.knob ?? 'in');
        const bend = Math.max(40, Math.abs(x2 - x1) / 2);
        return `<path class="${wire.knob ? 'control' : 'sound'}" d="M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}"/>`;
      })
      .join('');
  }
  draw();

  // drag a module by its head; the cables follow
  board.addEventListener('pointerdown', e => {
    const head = e.target.closest('.node-head');
    if (!head) return;
    const node = head.parentElement;
    const name = node.dataset.node;
    const origin = { ...positions[name] };
    head.setPointerCapture(e.pointerId);
    node.classList.add('dragging');
    const move = ev => {
      positions[name] = {
        x: Math.max(0, origin.x + ev.clientX - e.clientX),
        y: Math.max(0, origin.y + ev.clientY - e.clientY),
      };
      node.style.left = `${positions[name].x}px`;
      node.style.top = `${positions[name].y}px`;
      draw();
    };
    const up = () => {
      node.classList.remove('dragging');
      head.removeEventListener('pointermove', move);
      head.removeEventListener('pointerup', up);
      head.removeEventListener('pointercancel', up);
    };
    head.addEventListener('pointermove', move);
    head.addEventListener('pointerup', up);
    head.addEventListener('pointercancel', up);
  });
}
