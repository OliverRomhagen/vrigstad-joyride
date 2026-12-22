<script lang="ts">
// One setting in the settings panel: its label, a slider or a switch, and its line of help. The store comes from the
// panel's context (./context.ts).
import { type Setting, SettingKind } from '#game/settings.svelte';
import { getSettings, heldNoteId } from './context';
import Switch from './Switch.svelte';

let { setting }: { setting: Setting } = $props();
const settings = $derived.by(getSettings());
// where a slider is while it's dragged, until it's let go: the store can change meanwhile, as the clock moves the hour
let dragged = $state<number | null>(null);
// where the slider was when the pointer went down: a drag let go there sends no change event, so nothing clears `dragged`
let pressedAt: number | null = null;
// let go without a change to save: follow the store again. Cleared only when no change event will come, since one
// that comes after would read the value back from the store instead of where it was let go
function releaseUnchanged(value: number) {
  if (value === pressedAt) dragged = null;
  pressedAt = null;
}
// the help line, and why the game holds the group when it does
const describedBy = $derived(
  `setting-${setting.id}-help${settings.heldWhy(setting.group) ? ` ${heldNoteId(setting.group.id)}` : ''}`,
);
</script>

<li class={{ off: !settings.isAvailable(setting) }}>
  <label for="setting-{setting.id}">
    <span class="label">{setting.label}</span>
    {#if setting.kind === SettingKind.RANGE}
      <!-- saved when the slider is let go, not on every step of a drag: the game is paused meanwhile -->
      <input
        id="setting-{setting.id}"
        type="range"
        min={setting.min}
        max={setting.max}
        step={setting.step}
        value={dragged ?? settings.get(setting)}
        aria-valuetext={setting.format?.(dragged ?? settings.get(setting))}
        aria-describedby={describedBy}
        disabled={!settings.isAvailable(setting)}
        onpointerdown={e => (pressedAt = e.currentTarget.valueAsNumber)}
        onpointerup={e => releaseUnchanged(e.currentTarget.valueAsNumber)}
        onpointercancel={e => releaseUnchanged(e.currentTarget.valueAsNumber)}
        oninput={e => (dragged = e.currentTarget.valueAsNumber)}
        onchange={e => {
          settings.set(setting, e.currentTarget.valueAsNumber);
          dragged = null;
        }}
        onblur={() => (dragged = null)}
      >
      {#if setting.format}
        <!-- for the eye: aria-valuetext says it, and inside the label it would join the slider's name -->
        <output for="setting-{setting.id}" aria-hidden="true"
          >{setting.format(dragged ?? settings.get(setting))}</output
        >
      {/if}
    {:else}
      <Switch
        id="setting-{setting.id}"
        checked={settings.get(setting)}
        change={on => settings.set(setting, on)}
        {describedBy}
        disabled={!settings.isAvailable(setting)}
      />
    {/if}
  </label>
  <p class="help" id="setting-{setting.id}-help">{setting.help}</p>
</li>

<style>
label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  cursor: pointer;
}
.label {
  font-weight: 600;
}
.help {
  margin: 2px 0 0;
  color: var(--dim);
  font-size: 12px;
}
input[type="range"] {
  flex: 1;
  max-width: 140px;
  margin: 0;
  accent-color: var(--gold);
}
output {
  min-width: 5ch;
  text-align: end;
  font-variant-numeric: tabular-nums;
}
input[type="range"]:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}
/* a setting that does nothing while the one it requires is off */
.off {
  opacity: 0.45;
}
.off label,
.off input {
  cursor: default;
}
</style>
