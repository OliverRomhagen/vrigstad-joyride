<script lang="ts" generics="Id extends string">
// A tab bar (#1471): a real tab list. Arrow keys move between the tabs, Home and End go to the first and last, and
// only the open tab is in the Tab order. Each tab is its Lucide icon and a text label. The menu's bar runs down the left
// on a wide screen and along the top on a phone; a tab's own sub-tabs (Settings' groups) are a smaller row at its top,
// which scrolls sideways when they don't fit. One bar for all of them, and later for the windows' tabs.
import { TabSize } from '#game/menu-tab';
import type { TabsState } from '#game/menu-tabs.svelte';

const {
  tabs,
  select,
  label,
  tabId,
  panelId,
  size = TabSize.MAIN,
}: {
  tabs: TabsState<Id>;
  select: (id: Id) => void;
  label: string;
  /** the element ids of a tab's button and of the section it shows: the page builds them too */
  tabId: (id: Id) => string;
  panelId: (id: Id) => string;
  size?: TabSize;
} = $props();

// the arrows step in either direction, so a bar reads the same down the left and along the top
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
  e.currentTarget.parentElement?.querySelector<HTMLElement>(`#${tabId(next.id)}`)?.focus();
}
</script>

<div class="tabs {size}" role="tablist" aria-label={label}>
  {#each tabs.list as tab, i (tab.id)}
    <button
      type="button"
      role="tab"
      id={tabId(tab.id)}
      aria-controls={panelId(tab.id)}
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
  white-space: nowrap;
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
/* a tab's own sub-tabs: a row of small chips at its top, scrolling sideways if they don't fit */
.sub {
  flex-direction: row;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}
.sub button {
  padding: 5px 10px;
  border: 1px solid rgba(244, 241, 230, 0.12);
  border-radius: 999px;
  font-size: 14px;
}
.sub button[aria-selected="true"] {
  border-color: rgba(242, 194, 48, 0.6);
}
/* a phone held upright: the menu's bar along the top, the icon over its label */
@media (max-width: 560px) {
  .main {
    flex-direction: row;
  }
  .main button {
    flex: 1;
    flex-direction: column;
    gap: 3px;
    padding: 8px 4px;
    font-size: 13px;
    text-align: center;
  }
}
</style>
