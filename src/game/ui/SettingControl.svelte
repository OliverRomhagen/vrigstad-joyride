<script lang="ts">
// One setting in the settings panel: its label, a slider or a switch, and its line of help. The store comes from the
// panel's context (./context.ts).
import { type Setting, SettingKind } from '#game/settings.svelte';
import { getSettings, heldNoteId } from './context';
import Switch from './Switch.svelte';

let { setting }: { setting: Setting } = $props();
const settings = $derived.by(getSettings());
// only some sliders say their value another way, such as an hour as 16:30
const format = $derived('format' in setting ? setting.format : undefined);
// where a slider is while it's dragged, until it's let go: the store can change meanwhile, as the clock moves the hour
let dragged = $state<number | null>(null);
// let go: follow the store again. On the next task, as a change event comes in the same task as the release and must
// read where the slider was let go first; a drag let go where it began sends none, so nothing else would clear `dragged`
function release() {
  setTimeout(() => (dragged = null));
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
        aria-valuetext={format?.(dragged ?? settings.get(setting))}
        aria-describedby={describedBy}
        disabled={!settings.isAvailable(setting)}
        onpointerdown={e => e.currentTarget.setPointerCapture(e.pointerId)}
        onpointerup={release}
        onpointercancel={release}
        oninput={e => (dragged = e.currentTarget.valueAsNumber)}
        onchange={e => {
          settings.set(setting, e.currentTarget.valueAsNumber);
          dragged = null;
        }}
        onblur={() => (dragged = null)}
      >
      {#if format}
        <!-- for the eye: aria-valuetext says it, and inside the label it would join the slider's name -->
        <output for="setting-{setting.id}" aria-hidden="true">{format(dragged ?? settings.get(setting))}</output>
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
  touch-action: pan-y; /* a sideways drag moves the slider, never scrolls the menu */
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
