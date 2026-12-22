<script lang="ts">
// A colour picker (#1044), one component for every place the game lets you choose a colour: the garage's respray now, the
// character creator and gegga's colours later. A colour wheel (hue round it, chroma out from the middle) with sliders for
// lightness, chroma and hue under it, a hex field, and the named colours as presets. Built in OKLCH, where equal steps look
// equally different. What a use doesn't allow is dimmed on the wheel, and a pick there lands on the nearest allowed colour.
// It tells its owner about every change through `oninput`, so the colour shows live; the owner decides what it costs.
import {
  allowedBy,
  CAR_COLOUR_LIMITS,
  type ColourLimits,
  clampToGamut,
  clampToLimits,
  hexToOklch,
  MAX_CHROMA,
  type Oklch,
  oklchToHex,
  parseHexInput,
  toSrgb255,
} from '#game/sim/colour';

interface Preset {
  name: string;
  hex: string;
  /** painted lately: shown in a row of its own */
  recent?: boolean;
}

const {
  value,
  presets = [],
  limits = CAR_COLOUR_LIMITS,
  oninput,
}: {
  /** the colour to start from, #rrggbb */
  value: string;
  presets?: readonly Preset[];
  limits?: ColourLimits;
  /** the colour changed: #rrggbb */
  oninput: (hex: string) => void;
} = $props();

const id = $props.id();
const WHEEL_PX = 128; // the wheel is painted at this size and scaled up by CSS
const HUE_STEP = 2; // degrees an arrow key turns the hue
const CHROMA_STEP = 0.01;
const BIG_STEP = 5; // shift: this many steps at once
const HALF = 0.5;

// the colour it starts from is read once: the owner makes a new picker for each choice (the later changes are the picker's own)
// svelte-ignore state_referenced_locally
const start = clampToLimits(limits, hexToOklch(value));
let l = $state(start.l);
// the chroma asked for, bounded by the limits but not by the gamut: at a lightness where the screen can show less, the colour
// shown and sent is clamped (shownChroma), and coming back from there brings the asked chroma back
let c = $state(start.c);
let h = $state(start.h);
const shownChroma = $derived(clampToLimits(limits, { l, c, h }).c);
// the colour as #rrggbb: kept apart from l, c and h, since a preset or a typed hex must come out exactly as it is (the owner
// matches it against its own list), which the trip through OKLCH can miss by a unit
let hex = $state(oklchToHex(start));
// svelte-ignore state_referenced_locally
let hexText = $state(hex);
let canvas: HTMLCanvasElement | undefined = $state();

const markerX = $derived(50 + 50 * (shownChroma / MAX_CHROMA) * Math.cos((h * Math.PI) / 180));
const markerY = $derived(50 + 50 * (shownChroma / MAX_CHROMA) * Math.sin((h * Math.PI) / 180));

// what the owner is told, and what the text field shows, once the colour moved; `exact` is a colour given as #rrggbb
function set(o: Oklch, exact?: string) {
  const given = exact && allowedBy(limits, hexToOklch(exact)) ? exact : undefined,
    k = given ? o : clampToLimits(limits, o);
  l = k.l;
  c = given ? o.c : Math.min(limits.maxChroma, Math.max(0, o.c)); // kept as asked: see shownChroma
  h = k.h;
  const now = given ?? oklchToHex(k);
  hexText = now;
  if (now !== hex) {
    hex = now;
    oninput(now);
  }
}

function fromHex(text: string) {
  const parsed = parseHexInput(text);
  if (!parsed) return;
  const o = hexToOklch(parsed);
  set({ l: o.l, c: o.c, h: o.c < 0.002 ? h : o.h }, parsed); // grey has no hue: keep the one on the wheel
}

function typeHex(e: Event & { currentTarget: HTMLInputElement }) {
  const text = e.currentTarget.value;
  fromHex(text);
  hexText = text; // the field keeps what is being typed
}

const pickPreset = (p: Preset) => fromHex(p.hex);

// the wheel, by pointer: the angle from its middle is the hue and the distance the chroma
function fromPointer(e: PointerEvent) {
  const box = (e.currentTarget as HTMLElement).getBoundingClientRect(),
    dx = (e.clientX - box.left - box.width * HALF) / (box.width * HALF),
    dy = (e.clientY - box.top - box.height * HALF) / (box.height * HALF);
  const hue = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
  // past the edge the wheel shows the edge's colour, so that is the chroma picked, not the pointer's distance
  set({ l, c: clampToLimits(limits, { l, c: Math.min(1, Math.hypot(dx, dy)) * MAX_CHROMA, h: hue }).c, h: hue });
}
function wheelDown(e: PointerEvent) {
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  fromPointer(e);
}
function wheelMove(e: PointerEvent) {
  if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) fromPointer(e);
}
function wheelKey(e: KeyboardEvent) {
  const big = e.shiftKey ? BIG_STEP : 1;
  if (e.key === 'ArrowLeft') set({ l, c, h: (h - HUE_STEP * big + 360) % 360 });
  else if (e.key === 'ArrowRight') set({ l, c, h: (h + HUE_STEP * big) % 360 });
  else if (e.key === 'ArrowUp') set({ l, c: shownChroma + CHROMA_STEP * big, h });
  else if (e.key === 'ArrowDown') set({ l, c: Math.max(0, shownChroma - CHROMA_STEP * big), h });
  else return;
  e.preventDefault();
}

// the sliders: lightness and chroma in hundredths, hue in degrees
const SLIDERS = { LIGHTNESS: 'l', CHROMA: 'c', HUE: 'h' } as const;
type Slider = (typeof SLIDERS)[keyof typeof SLIDERS];
const slide = (field: Slider) => (e: Event & { currentTarget: HTMLInputElement }) => {
  const v = e.currentTarget.valueAsNumber;
  set({
    l: field === SLIDERS.LIGHTNESS ? v / 100 : l,
    c: field === SLIDERS.CHROMA ? v / 100 : c,
    h: field === SLIDERS.HUE ? v : h,
  });
};
const stops = (at: (t: number) => Oklch, n: number) =>
  Array.from({ length: n }, (_, i) => oklchToHex(at(i / (n - 1)))).join(', ');
const lightnessTrack = $derived(`linear-gradient(90deg, ${stops(t => ({ l: t, c, h }), 6)})`);
const chromaTrack = $derived(`linear-gradient(90deg, ${stops(t => ({ l, c: t * MAX_CHROMA, h }), 6)})`);
const hueTrack = $derived(`linear-gradient(90deg, ${stops(t => ({ l, c: Math.max(c, 0.08), h: t * 360 }), 13)})`);

// the wheel's pixels at the current lightness. Past the edge of sRGB a pixel shows its nearest colour that sRGB can show, a
// little dimmed, so the colours the screen shows exactly stand out and the disc is whole; what the use doesn't allow is
// fainter still. The edge is found once for each degree of hue, not for each pixel, which keeps the repaint cheap.
const HUE_BUCKETS = 360;
const DIM = 0.3; // how far an out-of-gamut pixel is mixed toward the panel's dark
const PANEL = [16, 22, 20] as const;
const EDGE_WIDTH = 0.012; // chroma either side of the edge that is drawn as a thin light line
$effect(() => {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const edge = Array.from({ length: HUE_BUCKETS }, (_, a) => {
    const o = clampToGamut({ l, c: MAX_CHROMA, h: a + HALF });
    return { c: o.c, rgb: toSrgb255(o).rgb };
  });
  const image = ctx.createImageData(WHEEL_PX, WHEEL_PX),
    mid = WHEEL_PX * HALF;
  for (let y = 0; y < WHEEL_PX; y++)
    for (let x = 0; x < WHEEL_PX; x++) {
      const dx = (x + HALF - mid) / mid,
        dy = (y + HALF - mid) / mid,
        r = Math.hypot(dx, dy),
        i = (y * WHEEL_PX + x) * 4;
      if (r > 1) continue; // transparent outside the disc
      const hue = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360,
        o = { l, c: r * MAX_CHROMA, h: hue },
        e = edge[Math.floor(hue) % HUE_BUCKETS]!,
        beyond = o.c > e.c;
      const rgb = beyond ? e.rgb : toSrgb255(o).rgb,
        mix = beyond ? DIM : 0,
        line = Math.abs(o.c - e.c) < EDGE_WIDTH ? 0.45 : 0;
      for (let k = 0; k < 3; k++) {
        const v = rgb[k]! * (1 - mix) + PANEL[k]! * mix;
        image.data[i + k] = v + (255 - v) * line;
      }
      image.data[i + 3] = allowedBy(limits, o) ? 255 : 70;
    }
  ctx.putImageData(image, 0, 0);
});
</script>

<div class="cp">
  <!-- the wheel is also a slider for the hue (arrow keys), and the sliders and the hex field below do all it does -->
  <div
    class="cp-wheel"
    role="slider"
    tabindex="0"
    aria-label="Colour wheel: left and right turn the hue, up and down change the chroma"
    aria-valuemin={0}
    aria-valuemax={360}
    aria-valuenow={Math.round(h)}
    aria-valuetext="hue {Math.round(h)} degrees, chroma {Math.round(shownChroma * 100)}"
    onpointerdown={wheelDown}
    onpointermove={wheelMove}
    onkeydown={wheelKey}
  >
    <canvas bind:this={canvas} width={WHEEL_PX} height={WHEEL_PX} aria-hidden="true"></canvas>
    <span class="cp-marker" style="left:{markerX}%; top:{markerY}%; background:{hex}" aria-hidden="true"></span>
  </div>

  <div class="cp-row">
    <label for="{id}-l">Lightness</label>
    <input
      id="{id}-l"
      type="range"
      min="0"
      max="100"
      step="1"
      value={Math.round(l * 100)}
      oninput={slide(SLIDERS.LIGHTNESS)}
      style="--track:{lightnessTrack}"
    >
  </div>
  <div class="cp-row">
    <label for="{id}-c">Chroma</label>
    <input
      id="{id}-c"
      type="range"
      min="0"
      max={Math.round(MAX_CHROMA * 100)}
      step="1"
      value={Math.round(shownChroma * 100)}
      oninput={slide(SLIDERS.CHROMA)}
      style="--track:{chromaTrack}"
    >
  </div>
  <div class="cp-row">
    <label for="{id}-h">Hue</label>
    <input
      id="{id}-h"
      type="range"
      min="0"
      max="360"
      step="1"
      value={Math.round(h)}
      oninput={slide(SLIDERS.HUE)}
      style="--track:{hueTrack}"
    >
  </div>
  <div class="cp-row">
    <label for="{id}-hex">Hex</label>
    <span class="cp-now" style="background:{hex}" aria-hidden="true"></span>
    <input
      id="{id}-hex"
      class="cp-hex"
      type="text"
      inputmode="text"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      maxlength="9"
      value={hexText}
      oninput={typeHex}
      aria-invalid={parseHexInput(hexText) === null}
    >
  </div>

  {#if presets.length}
    <fieldset class="cp-presets" aria-label="Presets">
      {#each presets.filter(p => !p.recent) as p (p.hex)}
        <button
          type="button"
          class="cp-preset"
          style="--sw:{p.hex}"
          title={p.name}
          aria-label={p.name}
          aria-pressed={p.hex === hex}
          onclick={() => pickPreset(p)}
        ></button>
      {/each}
    </fieldset>
    {#if presets.some(p => p.recent)}
      <fieldset class="cp-presets" aria-label="Painted lately">
        {#each presets.filter(p => p.recent) as p (p.hex)}
          <button
            type="button"
            class="cp-preset"
            style="--sw:{p.hex}"
            title={p.name}
            aria-label="{p.name}, painted lately"
            aria-pressed={p.hex === hex}
            onclick={() => pickPreset(p)}
          ></button>
        {/each}
      </fieldset>
    {/if}
  {/if}
</div>

<style>
.cp {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.cp-wheel {
  position: relative;
  width: min(100%, 200px);
  aspect-ratio: 1;
  align-self: center;
  border-radius: 50%;
  touch-action: none;
  cursor: crosshair;
  background: rgba(244, 241, 230, 0.06);
}
.cp-wheel canvas {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
}
.cp-marker {
  position: absolute;
  width: 20px;
  height: 20px;
  margin: -10px 0 0 -10px;
  border-radius: 50%;
  border: 3px solid #fff;
  box-shadow:
    0 0 0 1px #000,
    0 1px 4px rgba(0, 0, 0, 0.5);
  pointer-events: none;
}
.cp-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
}
.cp-row label {
  flex: none;
  width: 74px;
  font: 600 14px var(--display);
  letter-spacing: 0.03em;
}
.cp-row input[type="range"] {
  flex: 1;
  min-width: 0;
  height: 44px;
  margin: 0;
  background: transparent;
  appearance: none;
  touch-action: pan-y;
}
.cp-row input[type="range"]::-webkit-slider-runnable-track {
  height: 14px;
  border-radius: 7px;
  background: var(--track);
  border: 1px solid rgba(244, 241, 230, 0.4);
}
.cp-row input[type="range"]::-moz-range-track {
  height: 12px;
  border-radius: 7px;
  background: var(--track);
  border: 1px solid rgba(244, 241, 230, 0.4);
}
.cp-row input[type="range"]::-webkit-slider-thumb {
  appearance: none;
  width: 24px;
  height: 24px;
  margin-top: -6px;
  border-radius: 50%;
  background: #fff;
  border: 3px solid #1a1a14;
  box-shadow: 0 0 0 1px #fff;
}
.cp-row input[type="range"]::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #fff;
  border: 3px solid #1a1a14;
  box-shadow: 0 0 0 1px #fff;
}
.cp-now {
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 3px;
  border: 2px solid rgba(244, 241, 230, 0.6);
}
.cp-hex {
  flex: 1;
  min-width: 0;
  height: 44px;
  box-sizing: border-box;
  padding: 0 10px;
  border: 2px solid rgba(244, 241, 230, 0.4);
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.35);
  color: inherit;
  font: 600 17px / 1 var(--body);
  font-variant-numeric: tabular-nums;
  text-transform: lowercase;
}
.cp-hex[aria-invalid="true"] {
  border-color: #ff8a78;
  border-style: dashed; /* not by its colour alone */
}
.cp-presets {
  display: flex;
  flex-wrap: wrap;
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}
.cp-preset {
  position: relative;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.cp-preset::before {
  content: "";
  position: absolute;
  inset: 8px;
  border-radius: 4px;
  background: var(--sw);
  border: 2px solid rgba(244, 241, 230, 0.55);
}
.cp-preset[aria-pressed="true"]::before {
  border-color: var(--gold);
  box-shadow: 0 0 0 2px var(--gold);
}
@media (max-width: 560px), (max-height: 560px) {
  .cp-wheel {
    width: min(100%, 150px);
  }
}
@media (prefers-reduced-motion: no-preference) {
  .cp-preset::before {
    transition: transform 90ms ease-out;
  }
  .cp-preset:active::before {
    transform: scale(0.92);
  }
}
@media (hover: hover) {
  .cp-preset:hover::before {
    border-color: #fff;
  }
}
</style>
