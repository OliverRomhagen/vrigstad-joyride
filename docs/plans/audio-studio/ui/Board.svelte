<!--
  The Board tab: the patch as boxes with sockets, joined by cables. Drag from an output to a socket to wire; pick a
  cable up by its socket to move it, or drop it anywhere else to unplug it. A box drags from anywhere but its
  connections, and a click selects it. A pointer is the way in for wiring; the panel's menus do the same from the
  keyboard.
-->
<script>
import { cablePath, defaultPositions, HEAD_H, heightOf, NODE_W, OUT_Y, PAD, ROW_H, socketsOf } from '../board.js';
import { GUIDE_PART } from '../guide.js';
import { MODULE_KINDS, OUT, OUTPUT } from '../kinds.js';
import { ordered, wireRefusal } from '../logic.js';
import AddModule from './AddModule.svelte';
import BoardPanel from './BoardPanel.svelte';
import Help from './Help.svelte';

let { studio } = $props();
let board;
/** the cable in hand: from a module's output to the pointer, and the wire it was picked up from, if any */
let loose = $state(null);
/** the socket under the pointer while a cable is in hand, as `module|socket` */
let over = $state(null);
/** the box being dragged: its name, where it started and where the pointer started */
let dragging = $state(null);
/** what the pointer is over, so its cables light up: `{ out: name }` for an output, `{ node, socket }` for a socket */
let hot = $state(null);

let patch = $derived(studio.patch);
let names = $derived([...Object.keys(patch.modules), OUT]);
let fallback = $derived(defaultPositions(patch));
const pos = name => studio.boardPos[name] ?? fallback[name];
const sameWire = (a, b) => !!a && !!b && a.from === b.from && a.to === b.to && a.knob === b.knob;

let size = $derived.by(() => {
  let w = 0;
  let h = 0;
  for (const name of names) {
    const p = pos(name);
    w = Math.max(w, p.x + NODE_W + PAD);
    h = Math.max(h, p.y + heightOf(patch, name) + PAD);
  }
  return { w, h };
});
const outPoint = name => ({ x: pos(name).x + NODE_W, y: pos(name).y + OUT_Y });
const socketPoint = (name, socket) => ({
  x: pos(name).x,
  y: pos(name).y + HEAD_H + socketsOf(patch, name).indexOf(socket) * ROW_H + ROW_H / 2,
});
let cables = $derived(
  patch.wires
    .filter(w => names.includes(w.from) && names.includes(w.to) && !sameWire(w, loose?.wire))
    .map(w => {
      const a = outPoint(w.from);
      const b = socketPoint(w.to, w.knob ?? 'in');
      const isHot = !!hot && (hot.out === w.from || (hot.node === w.to && hot.socket === (w.knob ?? 'in')));
      return {
        key: `${w.from}>${w.to}.${w.knob ?? 'in'}`,
        d: cablePath(a.x, a.y, b.x, b.y),
        isControl: !!w.knob,
        isHot,
      };
    }),
);
let looseCable = $derived.by(() => {
  if (!loose) return null;
  const a = outPoint(loose.from);
  return cablePath(a.x, a.y, loose.x, loose.y);
});
/** while a cable is in hand: why each socket can't take it, or null where it can */
let refusals = $derived(
  loose
    ? Object.fromEntries(
        names.flatMap(name =>
          socketsOf(patch, name).map(s => [`${name}|${s}`, wireRefusal(patch, loose.from, name, s)]),
        ),
      )
    : null,
);

const toBoard = e => {
  const r = board.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};
/** the socket under the pointer: its whole row is a target, not only the small jack */
const socketAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.sock[data-socket]');

function takeCable(e, from, wire = null) {
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  loose = { from, wire, ...toBoard(e) };
}
/** a cable picked up by the socket it plugs into: a sound input can take several, so the last one plugged in */
function pickUp(e, name, socket) {
  const wire =
    socket === 'in'
      ? patch.wires.filter(w => w.to === name && !w.knob).at(-1)
      : patch.wires.find(w => w.to === name && w.knob === socket);
  if (wire) {
    e.stopPropagation(); // the cable, not the card
    takeCable(e, wire.from, $state.snapshot(wire));
  }
}
function moveCable(e) {
  if (!loose) return;
  const at = toBoard(e);
  loose.x = at.x;
  loose.y = at.y;
  const s = socketAt(e);
  over = s ? `${s.dataset.node}|${s.dataset.socket}` : null;
}
function dropCable(e) {
  if (!loose) return;
  const picked = $state.snapshot(loose);
  const s = socketAt(e);
  loose = null;
  over = null;
  if (s) {
    const { node, socket } = s.dataset;
    if (picked.wire && picked.wire.to === node && (picked.wire.knob ?? 'in') === socket) return; // put back
    if (!wireRefusal(patch, picked.from, node, socket)) return studio.connect(picked.from, node, socket, picked.wire);
  }
  if (picked.wire) studio.disconnect(picked.wire);
}
function dropNothing() {
  loose = null;
  over = null;
}

/** a box drags from anywhere but its connections; a press that hardly moves is a click, and opens its knobs (px) */
const CLICK_SLOP_PX = 4;
function takeBox(e, name) {
  // the output and a plugged socket start a cable; everything else on the box moves it
  if (e.button !== 0 || e.target.closest('.jack.out, .sock.plugged, button, input')) return;
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  dragging = { name, x: pos(name).x, y: pos(name).y, px: e.clientX, py: e.clientY, moved: false };
}
function moveBox(e) {
  if (!dragging) return;
  const { name, x, y, px, py } = dragging;
  if (Math.hypot(e.clientX - px, e.clientY - py) < CLICK_SLOP_PX && !dragging.moved) return;
  dragging.moved = true;
  studio.moveNode(name, Math.max(0, x + e.clientX - px), Math.max(0, y + e.clientY - py));
}
function dropBox() {
  if (dragging && !dragging.moved) studio.select(dragging.name);
  dragging = null;
}

/** a socket with a cable in it: a press picks the cable up */
const isPlugged = (name, socket) =>
  patch.wires.some(w => w.to === name && (socket === 'in' ? !w.knob : w.knob === socket));
</script>

<!-- the module menu reaches every module from the keyboard; the full how-to is behind the "?" -->
<div class="board-bar">
  <select
    class="module-pick"
    aria-label="Module"
    value={studio.selected ?? ''}
    onchange={e => studio.select(e.currentTarget.value || null)}
  >
    <option value="">Pick a module…</option>
    {#each ordered(patch) as name (name)}
      <option value={name}>{name}</option>
    {/each}
    <option value={OUT}>out</option>
  </select>
  <p class="board-note">Click a module for its knobs; drag from an output to a socket to wire.</p>
  <Help key="board" />
  <AddModule {studio} />
</div>
<div class="board-area">
  <div class="board-wrap" data-guide={GUIDE_PART.BOARD}>
    <div class={['board', { wiring: loose }]} bind:this={board} style="width: {size.w}px; height: {size.h}px">
      <svg class="cables" width={size.w} height={size.h} aria-hidden="true">
        {#each cables as cable (cable.key)}
          <path class={[cable.isControl ? 'control' : 'sound', { hot: cable.isHot }]} d={cable.d} />
        {/each}
        {#if looseCable}
          <path class="drag" d={looseCable} />
        {/if}
      </svg>
      {#each names as name (name)}
        {@const module = patch.modules[name]}
        {@const p = pos(name)}
        {@const isControl = !!module && MODULE_KINDS[module.kind].output === OUTPUT.CONTROL}
        <!-- moving and selecting a box are pointer-only; the panel's menu picks a module from the keyboard -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class={[
            'node',
            {
              control: isControl,
              end: name === OUT,
              dragging: dragging?.moved && dragging.name === name,
              selected: studio.selected === name,
            },
          ]}
          style="left: {p.x}px; top: {p.y}px; width: {NODE_W}px"
          onpointerdown={e => takeBox(e, name)}
          onpointermove={moveBox}
          onpointerup={dropBox}
          onpointercancel={dropBox}
        >
          <div class="node-head">
            <b>{name}</b><span class="node-kind">{module ? module.kind : 'the end, to its bus'}</span>
          </div>
          {#if module}
            <!-- wiring by dragging is pointer-only; the panel's menus wire the same patch from the keyboard -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <i
              class="jack out"
              title="Drag from here to a socket: {isControl ? 'it moves a knob' : 'its sound'}"
              onpointerenter={() => (hot = { out: name })}
              onpointerleave={() => (hot = null)}
              onpointerdown={e => {
                e.stopPropagation(); // a new cable, not the card
                takeCable(e, name);
              }}
              onpointermove={moveCable}
              onpointerup={dropCable}
              onpointercancel={dropNothing}
            ></i>
          {/if}
          {#each socketsOf(patch, name) as socket (socket)}
            {@const key = `${name}|${socket}`}
            <!-- picking a cable up is pointer-only; the panel's menus unwire the same patch from the keyboard -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
              class={[
                'sock',
                {
                  ok: refusals && !refusals[key],
                  no: refusals?.[key],
                  over: over === key,
                  plugged: isPlugged(name, socket),
                },
              ]}
              title={refusals?.[key] ?? (isPlugged(name, socket) ? 'Drag to move or unplug the cable' : '')}
              onpointerenter={() => (hot = { node: name, socket })}
              onpointerleave={() => (hot = null)}
              data-node={name}
              data-socket={socket}
              onpointerdown={e => pickUp(e, name, socket)}
              onpointermove={moveCable}
              onpointerup={dropCable}
              onpointercancel={dropNothing}
            >
              <i class="jack"></i>{socket === 'in' ? 'sound in' : socket}
            </div>
          {/each}
        </div>
      {/each}
    </div>
  </div>
  <BoardPanel {studio} />
</div>
