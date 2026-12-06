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
    .map(
      s =>
        `<div class="sock" data-node="${esc(name)}" data-socket="${esc(s)}"><i class="jack"></i>${s === 'in' ? 'sound in' : esc(s)}</div>`,
    )
    .join('');
  const out =
    name === OUT
      ? ''
      : `<i class="jack out" data-out="${esc(name)}" title="Drag from here to a socket: ${isControl ? 'it moves a knob' : 'its sound'}"></i>`;
  const remove =
    name === OUT
      ? ''
      : `<button class="node-remove" type="button" data-act="remove" data-mod="${esc(name)}" aria-label="Remove ${esc(name)}"><i data-lucide="x"></i></button>`;
  return `<div class="node${isControl ? ' control' : ''}${name === OUT ? ' end' : ''}" data-node="${esc(name)}" style="left:${p.x}px;top:${p.y}px;width:${NODE_W}px"><div class="node-head"><b>${esc(name)}</b><span>${esc(kind)}</span>${remove}</div>${out}${rows}</div>`;
}

const curve = (x1, y1, x2, y2) => {
  const bend = Math.max(40, Math.abs(x2 - x1) / 2);
  return `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`;
};

/**
 * Draws the patch on `el`, and lets it be edited there. `positions` keeps where each module was dragged, between
 * redraws. `edits` comes from the studio, which owns the patch: `canWire(from, to, socket)` gives a reason it can't, or
 * null; `connect(from, to, socket)` and `disconnect(wire)` change the patch and draw it again; `addModuleHtml` is the
 * studio's Add module menu.
 */
export function mountBoard(el, patch, positions, edits) {
  const names = [...Object.keys(patch.modules), OUT];
  const fallback = defaultPositions(patch);
  for (const n of names) positions[n] ??= fallback[n];
  el.innerHTML = `<div class="board-bar"><p class="board-note">Drag from an output (right) to a socket (left) to wire; pick a cable up by its socket to move or remove it. Drag a module by its name. ${help('board')}</p>${edits.addModuleHtml}</div><div class="board-wrap"><div class="board"><svg class="cables" aria-hidden="true"></svg>${names.map(n => nodeHtml(n, patch, positions[n])).join('')}</div></div>`;
  const board = el.querySelector('.board');
  const svg = board.querySelector('svg');
  /** the cable being dragged: from a module's output to the pointer, and the wire it was picked up from, if any */
  let loose = null;

  const outPoint = name => ({ x: positions[name].x + NODE_W, y: positions[name].y + 14 });
  const socketPoint = (name, socket) => ({
    x: positions[name].x,
    y: positions[name].y + HEAD_H + socketsOf(name, patch).indexOf(socket) * ROW_H + ROW_H / 2,
  });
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
    const cables = patch.wires
      .filter(wire => positions[wire.from] && positions[wire.to] && wire !== loose?.wire)
      .map(wire => {
        const a = outPoint(wire.from);
        const b = socketPoint(wire.to, wire.knob ?? 'in');
        return `<path class="${wire.knob ? 'control' : 'sound'}" d="${curve(a.x, a.y, b.x, b.y)}"/>`;
      });
    if (loose) {
      const a = outPoint(loose.from);
      cables.push(`<path class="drag" d="${curve(a.x, a.y, loose.x, loose.y)}"/>`);
    }
    svg.innerHTML = cables.join('');
  }
  draw();

  const toBoard = e => {
    const r = board.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  /** the socket under the pointer: its row is a target too, not only the small jack */
  const socketAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.sock[data-socket]');

  /** lights the sockets this cable could plug into, and dims the rest */
  function markSockets(from) {
    for (const s of board.querySelectorAll('.sock')) {
      const reason = edits.canWire(from, s.dataset.node, s.dataset.socket);
      s.classList.toggle('ok', !reason);
      s.classList.toggle('no', !!reason);
      s.title = reason ?? '';
    }
  }
  function clearSockets() {
    for (const s of board.querySelectorAll('.sock')) s.classList.remove('ok', 'no', 'over');
  }

  function dragCable(e, from, wire) {
    loose = { from, wire, ...toBoard(e) };
    board.classList.add('wiring');
    markSockets(from);
    draw();
    const target = e.target;
    target.setPointerCapture(e.pointerId);
    const move = ev => {
      Object.assign(loose, toBoard(ev));
      for (const s of board.querySelectorAll('.sock.over')) s.classList.remove('over');
      socketAt(ev)?.classList.add('over');
      draw();
    };
    const up = ev => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', cancel);
      const sock = socketAt(ev);
      const picked = loose;
      loose = null;
      board.classList.remove('wiring');
      clearSockets();
      const same =
        sock &&
        picked.wire &&
        sock.dataset.node === picked.wire.to &&
        sock.dataset.socket === (picked.wire.knob ?? 'in');
      if (same) return draw(); // put back where it was
      // dropped on a socket that takes it: wire it there (a picked-up cable moves); anywhere else, a picked-up cable is removed
      if (sock && !edits.canWire(picked.from, sock.dataset.node, sock.dataset.socket))
        edits.connect(picked.from, sock.dataset.node, sock.dataset.socket, picked.wire);
      else if (picked.wire) edits.disconnect(picked.wire);
      else draw();
    };
    const cancel = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', cancel);
      loose = null;
      board.classList.remove('wiring');
      clearSockets();
      draw();
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', cancel);
  }

  board.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button')) return;
    // a new cable, from an output
    const out = e.target.closest('.jack.out');
    if (out) {
      e.preventDefault();
      return dragCable(e, out.dataset.out);
    }
    // a cable picked up by the socket it plugs into
    const sock = e.target.closest('.sock[data-socket]');
    if (sock) {
      const { node, socket } = sock.dataset;
      // a sound input can take several cables: pick up the last one plugged in; a knob takes one
      const picked =
        socket === 'in'
          ? patch.wires.filter(w => w.to === node && !w.knob).at(-1)
          : patch.wires.find(w => w.to === node && w.knob === socket);
      if (picked) {
        e.preventDefault();
        return dragCable(e, picked.from, picked);
      }
      return;
    }
    // a module, by its head; the cables follow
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
