<script lang="ts">
// A setup's map (sim/mode-setup.ts SetupMap), drawn in metres with you at the bottom looking up: ahead is up the
// screen (svg y = -ahead), across to the right. Full cover a solid bar, low cover a hatched one (told apart by the
// pattern, not only the colour), a fixture an outline with its name, the start a gold triangle and each foe a numbered
// disc over a faint line for its lane. The marks are sized from the map's span, so they read the same on a phone.
import { type MapMark, MapMarkKind, type SetupMap } from '#game/sim/mode-setup';

const {
  map,
  lead,
  hotFoe,
  highlight,
}: {
  map: SetupMap;
  /** said before the map's caption, on its line: the chosen grounds' own line, so the grounds get one line, not two */
  lead?: string;
  /** the foe whose roster row the pointer is on, drawn lit */
  hotFoe: number | null;
  highlight: (n: number | null) => void;
} = $props();

const uid = $props.id();
const hatchId = `${uid}-hatch`;

const x0 = $derived(map.across[0]);
const spanAcross = $derived(map.across[1] - map.across[0]);
const spanAhead = $derived(map.ahead[1] - map.ahead[0]);
// one unit of the marks' size, in metres: discs, text and the thinnest bar are drawn in it
const u = $derived(Math.max(spanAcross, spanAhead) / 22);

const covers = $derived(map.marks.filter(m => m.kind === MapMarkKind.FULL_COVER || m.kind === MapMarkKind.LOW_COVER));
const fixtures = $derived(map.marks.filter(m => m.kind === MapMarkKind.FIXTURE));
const starts = $derived(map.marks.filter(m => m.kind === MapMarkKind.START));
const foes = $derived(map.marks.filter(m => m.kind === MapMarkKind.FOE));
// the foes step in again only when they stand somewhere new, not on every slider's move
const foeKey = $derived(foes.map(f => `${f.n}:${f.across}:${f.ahead}`).join(' '));
// faint lines every 5 m ahead, for a sense of distance
const rungs = $derived.by(() => {
  const out: number[] = [];
  for (let a = Math.ceil(map.ahead[0] / 5) * 5; a <= map.ahead[1]; a += 5) out.push(a);
  return out;
});

const place = (m: MapMark) => `translate(${m.across} ${-m.ahead})${m.turn ? ` rotate(${m.turn})` : ''}`;
// a wall is 0.12 m thick, a pixel or two on the map: no bar is drawn thinner than this
const thick = (v: number | undefined) => Math.max(v ?? 0, u * 0.28);

// the pointer on a disc lights its roster row, and off the discs nothing: nothing needs it, and the map stays one
// picture for a screen reader, so the discs aren't controls
function pointAt(e: MouseEvent) {
  const n = (e.target as Element | null)?.closest('[data-n]')?.getAttribute('data-n');
  highlight(n ? Number(n) : null);
}
</script>

<div class="wrap">
  <svg
    class="map"
    viewBox="{x0} {-map.ahead[1]} {spanAcross} {spanAhead}"
    style:aspect-ratio="{spanAcross} / {spanAhead}"
    role="img"
    aria-label={map.label}
    onmousemove={pointAt}
    onmouseleave={() => highlight(null)}
  >
    <defs>
      <pattern
        id={hatchId}
        patternUnits="userSpaceOnUse"
        width={u * 0.4}
        height={u * 0.4}
        patternTransform="rotate(45)"
      >
        <rect class="low-ground" width={u * 0.4} height={u * 0.4} />
        <line class="low-line" x1="0" y1="0" x2="0" y2={u * 0.4} stroke-width={u * 0.2} />
      </pattern>
    </defs>
    <rect class="ground" x={x0} y={-map.ahead[1]} width={spanAcross} height={spanAhead} />
    {#each rungs as a (a)}
      <line class="rung" x1={x0} x2={x0 + spanAcross} y1={-a} y2={-a} stroke-width={u * 0.05} />
    {/each}
    {#each covers as m, i (i)}
      {@const w = thick(m.width)}
      {@const d = thick(m.depth)}
      <g transform={place(m)}>
        {#if m.kind === MapMarkKind.FULL_COVER}
          <rect class="full" x={-w / 2} y={-d / 2} width={w} height={d} />
        {:else}
          <rect class="low" x={-w / 2} y={-d / 2} width={w} height={d} fill="url(#{hatchId})" stroke-width={u * 0.08} />
        {/if}
      </g>
    {/each}
    {#each fixtures as m, i (i)}
      {@const w = thick(m.width)}
      {@const d = thick(m.depth)}
      <g transform={place(m)}>
        <rect class="fixture" x={-w / 2} y={-d / 2} width={w} height={d} stroke-width={u * 0.08} />
        {#if m.label}
          <text class="fixture-label" font-size={u * 0.62} stroke-width={u * 0.18}>{m.label}</text>
        {/if}
      </g>
    {/each}
    {#each starts as m, i (i)}
      <path
        class="start"
        transform="translate({m.across} {-m.ahead})"
        d="M 0 {-u * 0.75} L {u * 0.6} {u * 0.45} L {-u * 0.6} {u * 0.45} Z"
      />
    {/each}
    {#key foeKey}
      {#each foes as m, i (m.n ?? i)}
        <g class={['foe', { hot: m.n !== undefined && m.n === hotFoe }]} style:--i={i} data-n={m.n}>
          {#if m.lane}
            <line
              class="lane"
              x1={m.across - m.lane}
              x2={m.across + m.lane}
              y1={-m.ahead}
              y2={-m.ahead}
              stroke-width={u * 0.14}
            />
          {/if}
          <circle class="disc" cx={m.across} cy={-m.ahead} r={u * 0.72} stroke-width={u * 0.1} />
          <text class="num" x={m.across} y={-m.ahead} font-size={u * 0.9}>{m.n ?? ''}</text>
        </g>
      {/each}
    {/key}
  </svg>
  {#if lead || map.caption}
    <!-- the lead is its option's hint, which the option's radio already reads out: here only for the eye -->
    <p class="caption">
      {#if lead}
        <span aria-hidden="true">{lead}</span>
      {/if}
      {map.caption ?? ''}
    </p>
  {/if}
</div>

<style>
/* a thumbnail with its caption beside it */
.wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}
.map {
  display: block;
  flex: none;
  width: auto;
  max-width: 60%;
  height: 160px; /* a phone's */
}
@media (min-width: 760px) {
  .map {
    height: 200px;
  }
}
@media (min-width: 760px) and (max-height: 799.98px) {
  .map {
    height: 150px;
  }
}
.ground {
  fill: rgba(0, 0, 0, 0.28);
}
.rung {
  stroke: var(--ink);
  opacity: 0.08;
}
.full {
  fill: var(--ink);
}
.low {
  stroke: var(--ink);
}
.low-ground {
  fill: rgba(244, 241, 230, 0.12);
}
.low-line {
  stroke: var(--ink);
  opacity: 0.75;
}
.fixture {
  fill: none;
  stroke: var(--dim);
}
.fixture-label {
  fill: var(--ink);
  stroke: var(--card-ink-bg); /* the card's colour, so the name reads over the outline */
  paint-order: stroke;
  text-anchor: middle;
  dominant-baseline: central;
  font-family: var(--body);
  font-weight: 600;
}
.start {
  fill: var(--gold);
}
.lane {
  stroke: var(--ink);
  stroke-linecap: round;
  opacity: 0.3;
}
.disc {
  fill: var(--ink);
  stroke: var(--card-ink-bg);
}
.num {
  fill: #1a1a14;
  text-anchor: middle;
  dominant-baseline: central;
  font-family: var(--display);
  font-weight: 700;
  pointer-events: none;
}
.caption {
  flex: 1;
  min-width: 0;
  margin: 0;
  font: 500 13px var(--body);
  color: var(--dim);
}
@media (hover: hover) {
  .foe.hot .disc {
    fill: var(--gold);
  }
  .foe.hot .lane {
    stroke: var(--gold);
    opacity: 0.8;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .foe {
    animation: foe-in 160ms ease-out both;
    animation-delay: calc(var(--i) * 100ms);
  }
}
@keyframes foe-in {
  from {
    opacity: 0;
  }
}
</style>
