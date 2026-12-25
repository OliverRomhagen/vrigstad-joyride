<script lang="ts" generics="Id extends string">
// A tab bar (#1471): a real tab list. Arrow keys move between the tabs, Home and End go to the first and last, and
// only the open tab is in the Tab order. Each tab is its Lucide icon and a text label. The menu's bar runs down the left
// on a wide screen and along the bottom on a phone; a tab's own sub-tabs (Settings' groups) are a smaller row at its top,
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
  // methods, not arrow types: a mount from TypeScript reads Id as any string, and a method's parameter is checked both
  // ways, so the pause menu's callbacks, which take only its own tabs, still fit
  select(id: Id): void;
  label: string;
  /** the element ids of a tab's button and of the section it shows: the page builds them too */
  tabId(id: Id): string;
  panelId(id: Id): string;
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
  gap: 2px;
}
button {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dim);
  font: 600 15px var(--display);
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
button :global(svg) {
  flex: none;
  stroke-width: 1.75;
}
button[aria-selected="true"] {
  background: rgba(244, 241, 230, 0.08);
  color: var(--ink);
}
/* the open tab's marker: its whole left side in gold, one shape with its highlight, rounded by its corners */
.main button {
  overflow: hidden;
}
.main button[aria-selected="true"]::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: var(--gold);
}
.main button[aria-selected="true"] :global(svg) {
  color: var(--gold);
}
button:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
@media (hover: hover) {
  button:hover {
    color: var(--ink);
  }
  button:not([aria-selected="true"]):hover {
    background: rgba(244, 241, 230, 0.04);
  }
}
@media (prefers-reduced-motion: no-preference) {
  button {
    transition:
      background-color 0.15s ease-out,
      color 0.15s ease-out,
      scale 0.15s ease-out;
  }
  button:active {
    scale: 0.97;
  }
}
/* a finger-sized target on a touch screen, whatever its width */
@media (pointer: coarse) {
  .main button {
    min-height: 44px;
  }
}
/* a tab's own sub-tabs: a segmented row at its top, scrolling sideways if they don't fit */
.sub {
  flex-direction: row;
  gap: 2px;
  width: fit-content;
  max-width: 100%;
  padding: 3px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.22);
  overflow-x: auto;
  scrollbar-width: none;
}
.sub button {
  gap: 7px;
  min-height: 32px;
  padding: 0 12px;
  border-radius: 7px;
  font-size: 14px;
}
.sub button[aria-selected="true"] {
  background: rgba(244, 241, 230, 0.12);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}
/* a phone held upright: the menu's tabs are a bar along the bottom, each its icon over its label */
@media (max-width: 560px) {
  .main {
    flex-direction: row;
    gap: 0;
  }
  .main button {
    flex: 1;
    flex-direction: column;
    justify-content: center;
    gap: 3px;
    min-height: 52px;
    padding: 4px;
    font-size: 12px;
    font-stretch: 87.5%; /* six tabs on a 360 px phone: "Settings" in Saira at its normal width all but fills its tab */
    text-align: center;
  }
  .main button :global(svg) {
    width: 20px;
    height: 20px;
  }
  .main button[aria-selected="true"] {
    background: transparent;
    color: var(--gold);
  }
  .main button[aria-selected="true"]::before {
    left: 30%;
    right: 30%;
    top: 0;
    bottom: auto;
    width: auto;
    height: 3px;
    border-radius: 0 0 3px 3px;
  }
}
</style>
