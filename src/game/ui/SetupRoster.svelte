<script lang="ts">
// A setup's roster (sim/mode-setup.ts RosterRow): one line for each of those against you, numbered as on the map, with
// what they hold, how they move and each measure's word under a column headed once, with a thin bar under the word.
// The word says it; the bar only shows it at a glance. A measure a row hasn't leaves its column to the one before it.
import type { RosterRow } from '#game/sim/mode-setup';

const {
  roster,
  hotFoe,
  highlight,
}: {
  roster: readonly RosterRow[];
  /** the foe whose disc the pointer is on, its row drawn lit */
  hotFoe: number | null;
  highlight: (n: number | null) => void;
} = $props();

// the measures' columns, in the order the rows first give them
const columns = $derived.by(() => {
  const out: string[] = [];
  for (const r of roster) for (const s of r.stats) if (!out.includes(s.label)) out.push(s.label);
  return out;
});

// where a row's measure starts and how many columns it takes: its own, and those after it the row hasn't
function span(r: RosterRow, label: string): { start: number; end: number } {
  const at = columns.indexOf(label);
  let end = at + 1;
  while (end < columns.length && !r.stats.some(s => s.label === columns[end])) end++;
  // the number, who and how they move come first: the measures' columns start at the fourth
  return { start: at + 4, end: end + 4 };
}
</script>

<div class="roster" style:--stats={columns.length}>
  <div class="head" aria-hidden="true">
    {#each columns as c, i (c)}
      <span style:grid-column={i + 4}>{c}</span>
    {/each}
  </div>
  <ul aria-label="Who you face">
    {#each roster as r (r.n)}
      <!-- the pointer on a row lights its disc on the map; nothing needs it, so the row isn't a control -->
      <li
        class={['row', { hot: r.n === hotFoe }]}
        onmouseenter={() => highlight(r.n)}
        onmouseleave={() => highlight(null)}
      >
        <span class="disc">{r.n}</span>
        <span class="label" lang={r.lang}>{r.label}</span>
        <span class="move">{r.move}</span>
        {#each r.stats as s (s.label)}
          {@const at = span(r, s.label)}
          <span class="stat" style:grid-column="{at.start} / {at.end}">
            <span class="visually-hidden">{s.label}:</span>
            {s.text}
            <span class="bar" aria-hidden="true">
              <span style:width="{Math.max(0, Math.min(1, s.share)) * 100}%"></span>
            </span>
          </span>
        {/each}
      </li>
    {/each}
  </ul>
</div>

<style>
/* one grid for the head and every row, so the columns line up: the rows take its columns as a subgrid */
.roster {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) repeat(var(--stats), auto);
  column-gap: 8px;
  margin: 0;
  font: 500 13px / 1.2 var(--body);
  color: var(--ink);
}
.head,
ul,
.row {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
}
.head {
  padding: 0 6px;
}
.head span {
  grid-row: 1;
  font: 700 11px var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
}
ul {
  row-gap: 1px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.row {
  align-items: center;
  min-height: 22px;
  padding: 0 6px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.28);
}
.disc {
  display: grid;
  place-items: center;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  background: var(--ink);
  color: #1a1a14;
  font: 700 12px / 1 var(--display);
}
.label {
  font-weight: 700;
  white-space: nowrap;
}
.move {
  color: var(--dim);
}
.stat {
  display: flex;
  flex-direction: column;
  line-height: 15px;
  white-space: nowrap;
}
.bar {
  height: 2px;
  margin-top: 1px;
  border-radius: 1px;
  background: rgba(244, 241, 230, 0.14);
}
.bar span {
  display: block;
  height: 100%;
  border-radius: 1px;
  background: var(--dim);
}
@media (hover: hover) {
  .row.hot {
    box-shadow: inset 0 0 0 2px var(--gold);
  }
  .row.hot .disc {
    background: var(--gold);
  }
}
</style>
