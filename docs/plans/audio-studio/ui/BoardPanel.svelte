<!--
  The board's side panel: the module you clicked, or picked from its menu, with every knob, what feeds it, its choices
  and Remove. The menu reaches every module from the keyboard, and the knob rows' wiring menus wire it without
  dragging, so the board needs no pointer to build a sound.
-->
<script>
import LogOut from '@lucide/svelte/icons/log-out';
import Trash2 from '@lucide/svelte/icons/trash-2';
import { CONTROL_ICONS } from '../icons.js';
import { MODULE_KINDS, OUT } from '../kinds.js';
import { ordered } from '../logic.js';
import Choice from './Choice.svelte';
import Help from './Help.svelte';
import InsRow from './InsRow.svelte';
import KnobRow from './KnobRow.svelte';

let { studio } = $props();
const uid = $props.id();

let names = $derived(ordered(studio.patch));
let module = $derived(studio.selected && studio.selected !== OUT ? studio.patch.modules[studio.selected] : null);
let kind = $derived(module ? MODULE_KINDS[module.kind] : null);
let Icon = $derived(module ? CONTROL_ICONS[module.kind] : null);

/** renaming the module: its name becomes a field, Enter keeps the new name, Esc leaves it */
let renaming = $state(false);
let draft = $state('');
function startRename() {
  draft = studio.selected;
  renaming = true;
}
function finishRename() {
  if (renaming) studio.renameModule(studio.selected, draft);
  renaming = false;
}
/** the field takes focus with the name selected, ready to type over */
const focusName = el => {
  el.focus();
  el.select();
};
</script>

<aside class="board-panel" aria-label="The module’s knobs">
  <label class="panel-pick" for="{uid}-pick">
    Module
    <select id="{uid}-pick" value={studio.selected ?? ''} onchange={e => studio.select(e.currentTarget.value || null)}>
      <option value="">Pick a module…</option>
      {#each names as name (name)}
        <option value={name}>{name}</option>
      {/each}
      <option value={OUT}>out</option>
    </select>
  </label>
  {#if studio.selected === OUT}
    <h3 class="panel-title"><LogOut />out <Help key="wiring" /></h3>
    <p class="panel-kind">The end: whatever is wired in here is heard.</p>
    <InsRow {studio} to={OUT} />
  {:else if module}
    <h3 class="panel-title">
      {#if Icon}
        <Icon />
      {/if}
      {#if renaming}
        <input
          class="name-edit"
          type="text"
          aria-label="Rename {studio.selected}"
          bind:value={draft}
          maxlength="32"
          {@attach focusName}
          onkeydown={e => {
            if (e.key === 'Enter') finishRename();
            else if (e.key === 'Escape') {
              e.stopPropagation();
              renaming = false;
            }
          }}
          onblur={finishRename}
        >
      {:else}
        <button class="node-name" type="button" title="Click to rename" onclick={startRename}>
          {studio.selected}
        </button>
      {/if}
      <span>{module.kind}</span>
      <Help key="wiring" />
    </h3>
    <p class="panel-kind">{kind.help}</p>
    {#if kind.signalIn}
      <InsRow {studio} to={studio.selected} />
    {/if}
    {#each Object.entries(kind.choices) as [field, choice] (field)}
      <Choice
        label={field}
        options={choice.options}
        value={module[field] ?? choice.default}
        help={choice.help}
        onpick={v => studio.setChoice(studio.selected, field, v)}
      />
    {/each}
    <div class="knob-grid">
      {#each Object.keys(kind.knobs) as knob (`${studio.selected}.${knob}`)}
        <KnobRow {studio} name={studio.selected} {knob} />
      {/each}
    </div>
    <button class="btn panel-remove" type="button" onclick={() => studio.removeModule(studio.selected)}>
      <Trash2 />Remove {studio.selected}
    </button>
  {:else}
    <p class="panel-empty">
      Click a module on the board, or pick one above, to see and turn its knobs. Its wiring is here too, from the
      keyboard.
    </p>
  {/if}
</aside>
