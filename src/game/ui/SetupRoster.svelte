<script lang="ts">
// A setup's roster (sim/mode-setup.ts RosterRow): one row for each of those against you, numbered as on the map, with
// how they move and a short bar for each measure. The measure's word says it; the bar only shows it at a glance.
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
</script>

<ul class="roster" aria-label="Who you face">
  {#each roster as r (r.n)}
    <!-- the pointer on a row lights its disc on the map; nothing needs it, so the row isn't a control -->
    <li
      class={['row', { hot: r.n === hotFoe }]}
      onmouseenter={() => highlight(r.n)}
      onmouseleave={() => highlight(null)}
    >
      <span class="disc">{r.n}</span>
      <span class="who">
        <span class="label" lang={r.lang}>{r.label}</span>
        <span class="move">{r.move}</span>
      </span>
      <span class="stats">
        {#each r.stats as s (s.label)}
          <span class="stat">
            <span class="stat-label">{s.label}<span class="visually-hidden">:</span></span>
            <span class="stat-text">{s.text}</span>
            <span class="bar" aria-hidden="true">
              <span style:width="{Math.max(0, Math.min(1, s.share)) * 100}%"></span>
            </span>
          </span>
        {/each}
      </span>
    </li>
  {/each}
</ul>

<style>
.roster {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 4px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}
.row {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2px 8px;
  align-items: center;
  padding: 5px 8px;
  border-radius: 3px;
  background: rgba(0, 0, 0, 0.28);
  font: 500 13px var(--body);
  color: var(--ink);
}
.disc {
  display: grid;
  place-items: center;
  width: 1.6em;
  height: 1.6em;
  border-radius: 50%;
  background: var(--ink);
  color: #1a1a14;
  font: 700 13px / 1 var(--display);
}
.who {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 6px;
  min-width: 0;
}
.label {
  font-weight: 700;
}
.move {
  color: var(--dim);
}
.stats {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
  gap: 6px;
}
.stat {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 4px;
  min-width: 0;
}
.stat-label {
  font: 700 11px var(--display);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--dim);
}
.bar {
  flex: 1 0 100%;
  height: 3px;
  margin-top: 2px;
  border-radius: 2px;
  background: rgba(244, 241, 230, 0.14);
}
.bar span {
  display: block;
  height: 100%;
  border-radius: 2px;
  background: var(--ink);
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
