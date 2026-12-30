<script lang="ts">
// The settings in the menu's Settings tab (#78, #1471): a sub-tab per group, each with its icon, so many more settings
// fit without one long list. The page mounts it with the settings store, which it puts in context for the controls
// below (./context.ts); a setting the game reads only at load offers a reload once it's changed.
import Accessibility from '@lucide/svelte/icons/accessibility';
import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
import Layers from '@lucide/svelte/icons/layers';
import Monitor from '@lucide/svelte/icons/monitor';
import RotateCw from '@lucide/svelte/icons/rotate-cw';
import SunMoon from '@lucide/svelte/icons/sun-moon';
import Volume2 from '@lucide/svelte/icons/volume-2';
import type { Component } from 'svelte';
import { TabSize } from '#game/menu-tab';
import { SETTING_GROUPS, type Setting, type SettingGroupId, type Settings } from '#game/settings.svelte';
import { heldNoteId, setSettings } from './context';
import SettingControl from './SettingControl.svelte';
import Tabs from './Tabs.svelte';

const { settings, all, reload }: { settings: Settings; all: readonly Setting[]; reload: () => void } = $props();
setSettings(() => settings); // a function, not the store, so the controls follow the prop if it ever changes

// each group's icon on its sub-tab: a new group in SETTING_GROUPS fails the typecheck here until it has one
const GROUP_ICONS = {
  [SETTING_GROUPS.CONTROLS.id]: Gamepad2,
  [SETTING_GROUPS.GRAPHICS.id]: Monitor,
  [SETTING_GROUPS.SOUND.id]: Volume2,
  [SETTING_GROUPS.TIME.id]: SunMoon,
  [SETTING_GROUPS.MINIMAP.id]: Layers,
  [SETTING_GROUPS.ACCESSIBILITY.id]: Accessibility,
} satisfies Record<SettingGroupId, Component>;

// the settings never change while the page runs, so this is plain data, not state; a group with none yet isn't shown
const groups = Object.values(SETTING_GROUPS)
  .map(group => ({ group, settings: all.filter(s => s.group.id === group.id) }))
  .filter(g => g.settings.length > 0);
const list = groups.map(({ group }) => ({ id: group.id, title: group.label, icon: GROUP_ICONS[group.id] }));
// the group that shows, kept while the page runs: the menu opens again on the one you left
let shownGroup = $state<SettingGroupId>(groups[0].group.id);
const tabs = {
  list,
  get selected() {
    return shownGroup;
  },
};
const tabId = (id: SettingGroupId) => `settings-tab-${id}`;
const panelId = (id: SettingGroupId) => `settings-${id}`;
const names = new Intl.ListFormat('en', { type: 'conjunction' });
// "Cel-shaded style", or "A and B": the settings waiting for a reload, named in the note
const waiting = $derived(names.format(settings.waitingForReload.map(s => s.label)));
</script>

<Tabs {tabs} select={id => (shownGroup = id)} label="Settings groups" {tabId} {panelId} size={TabSize.SUB} />
{#each groups as { group, settings: shown } (group.id)}
  <div
    class="group"
    id={panelId(group.id)}
    role="tabpanel"
    aria-labelledby={tabId(group.id)}
    aria-describedby={settings.heldWhy(group) ? heldNoteId(group.id) : undefined}
    hidden={group.id !== shownGroup}
  >
    {#if settings.heldWhy(group)}
      <p class="note" id={heldNoteId(group.id)}>{settings.heldWhy(group)}</p>
    {/if}
    <ul>
      {#each shown as setting (setting.id)}
        <SettingControl {setting} />
      {/each}
    </ul>
  </div>
{/each}
{#if settings.reloadPending}
  <p class="note" id="settings-reload-note">{waiting}: applies when the page reloads, and the game starts over.</p>
  <button type="button" class="reload" aria-describedby="settings-reload-note" onclick={reload}>
    <RotateCw size="1em" aria-hidden="true" />
    Reload to apply
  </button>
{/if}

<style>
.group {
  margin-top: 8px;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
/* rows, as Help's and About's are: a line between each, none after the last */
ul > :global(li) {
  padding: 12px 0;
  border-bottom: 1px solid rgba(244, 241, 230, 0.08);
}
ul > :global(li:last-child) {
  border-bottom: 0;
}
.note {
  margin: 14px 0 0;
  color: var(--dim);
  font-size: 12px;
}
.reload {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding: 6px 12px;
  border: 1px solid var(--gold);
  border-radius: 4px;
  background: transparent;
  color: var(--gold);
  cursor: pointer;
  font: 600 13px var(--display);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.reload:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}
@media (hover: hover) {
  .reload:hover {
    background: rgba(242, 194, 48, 0.12);
  }
}
</style>
