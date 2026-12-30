<script lang="ts">
// The map over the game (#707), flat and top-down the way GTA's map is: the same painted ground the minimap is cut from,
// drawn full screen, with the player's arrow, the places, pan and zoom, and the waypoint: a tap sets it, and the minimap points to it.
// The game is paused while it is open (src/game/map-overlay.ts mounts it). M, Esc or the close button closes it.
import { onMount, untrack } from 'svelte';
import { MAP_KEY } from '#game/input';
import { MARK_COLOUR, MarkPurpose } from '#game/interactions';
import { type MapPlace, MapPlaceKind } from '#game/places';
import type { Waypoint, WaypointSpot } from '#game/waypoint';

interface Spot {
  x: number;
  z: number;
  h: number;
}
const {
  ground,
  Px,
  Pz,
  K,
  player,
  places,
  bounds,
  paintOverWater,
  waypoint,
  onClose,
}: {
  ground: HTMLCanvasElement;
  Px: (x: number) => number; // world x and z to a pixel on `ground`
  Pz: (z: number) => number;
  K: number; // pixels of `ground` per metre
  player: Spot; // where the player (or their car) is when the map opens
  places: readonly MapPlace[];
  bounds: readonly [number, number, number, number]; // the world's [x0, z0, x1, z1] (m)
  paintOverWater: (ctx: CanvasRenderingContext2D) => void; // what `ground` leaves out over water: the roads under the bridges and the jetties, in world metres
  waypoint: Waypoint; // the spot the game keeps; this map sets and clears it
  onClose: () => void;
} = $props();
// the map's own copy of the spot, so it redraws when the player taps; the Waypoint is the one the HUD reads
let spot: Readonly<WaypointSpot> | null = $state(untrack(() => (waypoint.current ? { ...waypoint.current } : null)));
const TAP_PX = 6; // a press that moves less than this is a tap, not a drag

const [BX0, BZ0, BX1, BZ1] = untrack(() => bounds);
const MAX_SCALE = 3; // screen pixels per metre when zoomed in most

let canvas: HTMLCanvasElement | undefined = $state();
// the screen measures itself (bind:clientWidth below); until then the canvas has no size, not the window's
let width = $state(0);
let height = $state(0);
const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
// the view: the world point at the middle of the screen (m), and screen pixels per metre
let cx = $state(untrack(() => player.x));
let cz = $state(untrack(() => player.z));
let scale = $state(0.5);

// zoomed out, the whole world fits the screen
const minScale = $derived(Math.min(width / (BX1 - BX0), height / (BZ1 - BZ0)) * 0.95);
const fitScale = $derived(Math.min(Math.max(scale, minScale), MAX_SCALE));

function draw() {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const s = fitScale;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#6f9a5e';
  ctx.fillRect(0, 0, width, height);
  // the part of the ground that is on screen, clipped to the world's bounds
  const x0 = cx - width / 2 / s,
    z0 = cz - height / 2 / s,
    sx0 = Math.max(x0, BX0),
    sx1 = Math.min(cx + width / 2 / s, BX1),
    sz0 = Math.max(z0, BZ0),
    sz1 = Math.min(cz + height / 2 / s, BZ1);
  if (sx1 > sx0 && sz1 > sz0)
    ctx.drawImage(
      ground,
      Px(sx0),
      Pz(sz0),
      (sx1 - sx0) * K,
      (sz1 - sz0) * K,
      (sx0 - x0) * s,
      (sz0 - z0) * s,
      (sx1 - sx0) * s,
      (sz1 - sz0) * s,
    );
  // the bridge roads over it, in world metres, as the minimap does
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (width / 2 - cx * s), dpr * (height / 2 - cz * s));
  paintOverWater(ctx);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const sx = (x: number) => (x - cx) * s + width / 2,
    sy = (z: number) => (z - cz) * s + height / 2;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const p of places) {
    const x = sx(p.x),
      y = sy(p.z);
    ctx.beginPath();
    if (p.kind === MapPlaceKind.SAFE) {
      ctx.rect(x - 7, y - 7, 14, 14);
      ctx.fillStyle = '#4fd27a';
    } else if (p.kind === MapPlaceKind.SKROT) {
      ctx.rect(x - 7, y - 7, 14, 14);
      ctx.fillStyle = '#d2692f';
    } else if (p.kind === MapPlaceKind.NAME_ONLY) {
      ctx.arc(x, y, 4, 0, Math.PI * 2); // a name alone: a small white dot, as nothing is used there
      ctx.fillStyle = '#ffffff';
    } else {
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#f2c230';
    }
    ctx.strokeStyle = '#1a1a14';
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeText(p.name, x + 11, y);
    ctx.fillStyle = '#1a1a14';
    ctx.fillText(p.name, x + 11, y);
  }
  if (spot) {
    const wx = sx(spot.x),
      wy = sy(spot.z);
    ctx.beginPath();
    ctx.moveTo(wx, wy - 10);
    ctx.lineTo(wx + 10, wy);
    ctx.lineTo(wx, wy + 10);
    ctx.lineTo(wx - 10, wy);
    ctx.closePath();
    ctx.fillStyle = MARK_COLOUR[MarkPurpose.OBJECTIVE];
    ctx.strokeStyle = '#1a1a14';
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeText('Waypoint', wx + 14, wy);
    ctx.fillStyle = '#1a1a14';
    ctx.fillText('Waypoint', wx + 14, wy);
  }
  // the player's arrow, the same shape as the minimap's, pointing where they face
  const px = sx(player.x),
    py = sy(player.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(player.h);
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(10, 11);
  ctx.lineTo(0, 5);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fillStyle = '#f2c230';
  ctx.strokeStyle = '#1a1a14';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeText('You are here', px + 16, py + 22);
  ctx.fillStyle = '#1a1a14';
  ctx.fillText('You are here', px + 16, py + 22);
}

// the first frame is drawn once the screen is laid out, so the map shows as it opens, not on the first tap
onMount(() => {
  const frame = requestAnimationFrame(() => draw());
  return () => cancelAnimationFrame(frame);
});

// keyboard focus goes into the map when it opens (its close button) and back to where it was when it closes (#1194)
let closeButton: HTMLButtonElement | undefined = $state();
let centreButton: HTMLButtonElement | undefined = $state();
onMount(() => {
  const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  closeButton?.focus();
  return () => before?.focus();
});
// Tab wraps inside the map, so it never reaches the HUD behind it
function keepFocusInside(e: KeyboardEvent & { currentTarget: HTMLDivElement }) {
  if (e.key !== 'Tab') return;
  const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')];
  const first = buttons[0],
    last = buttons[buttons.length - 1];
  if (!first || !last) return;
  const here = document.activeElement;
  if (e.shiftKey && (here === first || !buttons.includes(here as HTMLButtonElement))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (here === last || !buttons.includes(here as HTMLButtonElement))) {
    e.preventDefault();
    first.focus();
  }
}

// redraw when the view, the size or the canvas changes
$effect(() => {
  void [cx, cz, fitScale, width, height, canvas, spot];
  draw();
});

// drag to pan; the wheel zooms about the pointer
// `from` is where the press began; `moved` turns on once it strays far enough to be a drag
let drag: { id: number; x: number; y: number; from: { x: number; y: number }; moved: boolean } | null = null;
function down(e: PointerEvent) {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: { x: e.clientX, y: e.clientY }, moved: false };
  canvas?.setPointerCapture(e.pointerId);
}
// the middle of the screen stays inside the world, so some of the map is always in the frame
function clampView() {
  cx = Math.min(Math.max(cx, BX0), BX1);
  cz = Math.min(Math.max(cz, BZ0), BZ1);
}
function move(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return;
  if (Math.hypot(e.clientX - drag.from.x, e.clientY - drag.from.y) > TAP_PX) drag.moved = true;
  cx -= (e.clientX - drag.x) / fitScale;
  cz -= (e.clientY - drag.y) / fitScale;
  clampView();
  drag.x = e.clientX;
  drag.y = e.clientY;
}
function up(e: PointerEvent) {
  if (drag?.id !== e.pointerId) return;
  if (e.type === 'pointerup' && !drag.moved && e.button === 0 && e.isPrimary) setWaypointAt(e.clientX, e.clientY);
  drag = null;
}
// the world point under a tap, from the view: the canvas fills the phone screen, so its corner is the map's origin
function setWaypointAt(clientX: number, clientY: number) {
  if (!canvas) return;
  const r = canvas.getBoundingClientRect();
  const x = cx + (clientX - r.left - width / 2) / fitScale,
    z = cz + (clientY - r.top - height / 2) / fitScale;
  if (x < BX0 || x > BX1 || z < BZ0 || z > BZ1) return; // the margin around the world, zoomed out: nowhere to go
  waypoint.set(x, z);
  spot = { ...waypoint.current! };
}
function clearWaypoint() {
  waypoint.clear();
  spot = null;
  // the focused button is about to leave the page; keep focus in the map so Tab still wraps
  centreButton?.focus();
}
function zoomBy(factor: number, px = width / 2, py = height / 2) {
  const old = fitScale,
    wx = cx + (px - width / 2) / old,
    wz = cz + (py - height / 2) / old;
  scale = Math.min(Math.max(old * factor, minScale), MAX_SCALE);
  cx = wx - (px - width / 2) / scale;
  cz = wz - (py - height / 2) / scale;
  clampView();
}
function centre() {
  cx = player.x;
  cz = player.z;
}

// the wheel must be able to stop the page scrolling, so it is added by hand, not as a passive listener
$effect(() => {
  const c = canvas;
  if (!c) return;
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    const r = c.getBoundingClientRect();
    zoomBy(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  };
  c.addEventListener('wheel', wheel, { passive: false });
  return () => c.removeEventListener('wheel', wheel);
});
</script>

<div
  class="map-overlay"
  role="dialog"
  aria-modal="true"
  aria-label="Map of Vrigstad"
  tabindex="-1"
  onkeydown={keepFocusInside}
>
  <div class="phone">
    <div class="screen" bind:clientWidth={width} bind:clientHeight={height}>
      <canvas
        bind:this={canvas}
        width={Math.round(width * dpr)}
        height={Math.round(height * dpr)}
        aria-label="Map of Vrigstad. Tap to set a waypoint, drag to move the map, scroll to zoom."
        onpointerdown={down}
        onpointermove={move}
        onpointerup={up}
        onpointercancel={up}
      ></canvas>
      <div class="header">
        <span>Map <b>Vrigstad</b></span>
        <button type="button" bind:this={closeButton} onclick={onClose} aria-label="Close map ({MAP_KEY.LABEL})">
          {MAP_KEY.LABEL}
        </button>
      </div>
      <div class="tools">
        <button type="button" onclick={() => zoomBy(1.5)} aria-label="Zoom in">+</button>
        <button type="button" onclick={() => zoomBy(1 / 1.5)} aria-label="Zoom out">−</button>
      </div>
      <div class="footer">
        <span>Tap to set a waypoint · drag to move · scroll to zoom</span>
        <div class="actions">
          <button type="button" bind:this={centreButton} onclick={centre}>Centre on me</button>
          {#if spot}
            <button type="button" onclick={clearWaypoint}>Clear waypoint</button>
          {/if}
        </div>
      </div>
      <div class="home" aria-hidden="true"></div>
    </div>
  </div>
</div>

<style>
/* the game shows through a dark, blurred scrim; the map sits in a phone frame (#707), full screen on a phone */
.map-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  background: rgba(12, 16, 15, 0.62);
  backdrop-filter: blur(3px);
}
.phone {
  position: relative;
  height: min(88vh, 720px);
  width: calc(min(88vh, 720px) * 9 / 19.5);
  padding: 10px;
  border-radius: 34px;
  background: #0c100f;
  box-shadow:
    0 0 0 2px #2b3431,
    0 18px 40px rgba(0, 0, 0, 0.55);
}
.screen {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 26px;
  background: #6f9a5e;
}
.screen::before {
  /* the notch */
  content: "";
  position: absolute;
  top: 8px;
  left: 50%;
  translate: -50% 0;
  width: 84px;
  height: 22px;
  border-radius: 12px;
  background: #0c100f;
  z-index: 3;
}
canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: grab;
}
canvas:active {
  cursor: grabbing;
}
.header {
  position: absolute;
  top: 38px;
  left: 12px;
  right: 12px;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  border-radius: 6px;
  background: rgba(16, 22, 20, 0.74);
  font: 600 18px / 1.15 var(--display);
  color: #f4f1e6;
}
.header b {
  color: #f2c230;
  font-weight: 600;
}
.tools {
  position: absolute;
  top: 100px;
  right: 12px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.footer {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 22px;
  z-index: 2;
  display: grid;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(16, 22, 20, 0.74);
  font:
    500 13px system-ui,
    sans-serif;
  color: rgba(244, 241, 230, 0.55);
}
.home {
  position: absolute;
  bottom: 5px;
  left: 50%;
  translate: -50% 0;
  width: 96px;
  height: 4px;
  border-radius: 2px;
  background: rgba(244, 241, 230, 0.8);
  z-index: 3;
  pointer-events: none;
}
button {
  font:
    600 15px system-ui,
    sans-serif;
  color: #1d2a26;
  background: rgba(250, 250, 244, 0.95);
  border: 1px solid rgba(29, 42, 38, 0.25);
  border-radius: 4px;
  padding: 8px 12px;
  cursor: pointer;
}
.tools button {
  width: 36px;
  height: 36px;
  padding: 0;
  font-size: 20px;
  line-height: 1;
}
.header button {
  padding: 3px 8px;
  font-size: 12px;
  color: #f4f1e6;
  background: transparent;
  border-color: rgba(244, 241, 230, 0.35);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.footer button {
  padding: 6px 10px;
  font-size: 13px;
  background: #1f5fa8;
  color: #fff;
  border-color: #fff;
}
button:focus-visible {
  outline: 2px solid #f2c230;
  outline-offset: 2px;
}

/* a phone's own screen, upright or held sideways (a short window): no frame, the map fills it */
@media (max-width: 500px), (max-aspect-ratio: 1 / 1), (max-height: 500px) {
  .map-overlay {
    background: #6f9a5e;
    backdrop-filter: none;
  }
  .phone {
    height: 100%;
    aspect-ratio: auto;
    width: 100%;
    padding: 0;
    border-radius: 0;
    box-shadow: none;
  }
  /* keep the buttons out of a sideways phone's notch; the insets are 0 elsewhere */
  .header,
  .footer {
    left: max(12px, env(safe-area-inset-left, 0px));
    right: max(12px, env(safe-area-inset-right, 0px));
  }
  .tools {
    right: max(12px, env(safe-area-inset-right, 0px));
  }
  .screen {
    border-radius: 0;
  }
  .screen::before {
    display: none;
  }
}
</style>
