<script lang="ts">
// The menu's tab bar (#1471): a real tab list, down the left on a wide screen and along the top on a phone. Arrow keys
// move between the tabs, Home and End go to the first and last, and only the open tab is in the Tab order. Each tab is
// its Lucide icon and a text label. One bar for the menu and, later, the windows' tabs (docs/plans/panels.md).
import { type MenuTab, panelElementId, tabElementId } from '#game/menu-tab';
import type { MenuTabs } from '#game/menu-tabs.svelte';

const { tabs, select, label }: { tabs: MenuTabs; select: (id: MenuTab) => void; label: string } = $props();

// the arrows step in either direction, so the bar reads the same down the left and along the top
const STEPS: Record<string, (i: number, n: number) => number> = {
  ArrowDown: (i, n) => (i + 1) % n,
  ArrowRight: (i, n) => (i + 1) % n,
  ArrowUp: (i, n) => (i - 1 + n) % n,
  ArrowLeft: (i, n) => (i - 1 + n) % n,
  Home: () => 0,
  End: (_i, n) => n - 1,
};

function step(e: KeyboardEvent & { currentTarget: HTMLElement }, i: number) {
  const to = STEPS[e.key];
  if (!to) return;
  e.preventDefault();
  const next = tabs.list[to(i, tabs.list.length)];
  select(next.id);
  e.currentTarget.parentElement?.querySelector<HTMLElement>(`#${tabElementId(next.id)}`)?.focus();
}
</script>

<div class="tabs" role="tablist" aria-label={label}>
  {#each tabs.list as tab, i (tab.id)}
    <button
      type="button"
      role="tab"
      id={tabElementId(tab.id)}
      aria-controls={panelElementId(tab.id)}
      aria-selected={tab.id === tabs.selected}
      tabindex={tab.id === tabs.selected ? 0 : -1}
      onclick={() => select(tab.id)}
      onkeydown={e => step(e, i)}
    >
      <tab.icon size="1em" aria-hidden="true" />
      <span>{tab.title}</span>
    </button>
  {/each}
</div>

<style>
.tabs {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: var(--ink);
  font: 600 16px var(--display);
  letter-spacing: 0.03em;
  text-align: left;
  opacity: 0.7;
  cursor: pointer;
}
button[aria-selected="true"] {
  background: rgba(244, 241, 230, 0.1);
  opacity: 1;
}
button:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
@media (hover: hover) {
  button:hover {
    opacity: 1;
  }
}
/* a phone held upright: along the top, the icon over its label */
@media (max-width: 560px) {
  .tabs {
    flex-direction: row;
  }
  button {
    flex: 1;
    flex-direction: column;
    gap: 3px;
    padding: 8px 4px;
    font-size: 13px;
    text-align: center;
  }
}
</style>
