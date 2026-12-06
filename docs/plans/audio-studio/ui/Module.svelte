<!--
  One module in the rack: a head that says what it is and what it feeds (or moves), and, open, its inputs, choices
  and knobs, drawn from its kind's declaration in kinds.js.
-->
<script>
import ArrowLeft from '@lucide/svelte/icons/arrow-left';
import ArrowRight from '@lucide/svelte/icons/arrow-right';
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import Trash2 from '@lucide/svelte/icons/trash-2';
import { CONTROL_ICONS } from '../icons.js';
import { MODULE_KINDS, OUTPUT } from '../kinds.js';
import { flowOf } from '../logic.js';
import Choice from './Choice.svelte';
import InsRow from './InsRow.svelte';
import KnobRow from './KnobRow.svelte';

let { studio, name } = $props();
let module = $derived(studio.patch.modules[name]);
let kind = $derived(MODULE_KINDS[module.kind]);
let open = $derived(studio.open.has(name));
let control = $derived(kind.output === OUTPUT.CONTROL);
let flow = $derived(flowOf(studio.patch, name));
let Icon = $derived(CONTROL_ICONS[module.kind]);

const list = (names, many) => (names.length > 2 ? `${names.length} ${many}` : names.join(', '));
const toggle = () => (open ? studio.open.delete(name) : studio.open.add(name));
</script>

<div class={['mod', { open, control }]} data-mod={name}>
  <button class="head" type="button" aria-expanded={open} onclick={toggle}>
    <ChevronRight class="chev" />
    {#if Icon}
      <Icon class="kind-icon" />
    {/if}
    <span class="n">{name}</span><span class="k">{module.kind}</span>
    <span class="flow">
      {#if control}
        {#if flow.to.length}
          <span>moves {list(flow.to, 'knobs')}</span>
        {:else}
          <span class="loose">moves nothing</span>
        {/if}
      {:else}
        {#if flow.ins.length}
          <span><ArrowLeft />{list(flow.ins, 'inputs')}</span>
        {/if}
        {#if flow.to.length}
          <span><ArrowRight />{list(flow.to, 'places')}</span>
        {:else}
          <span class="loose">feeds nothing</span>
        {/if}
      {/if}
    </span>
  </button>
  {#if open}
    <div class="body">
      {#if kind.signalIn}
        <InsRow {studio} to={name} />
      {/if}
      {#each Object.entries(kind.choices) as [field, choice] (field)}
        <Choice
          label={field}
          options={choice.options}
          value={module[field] ?? choice.default}
          help={choice.help}
          onpick={v => studio.setChoice(name, field, v)}
        />
      {/each}
      {#each Object.keys(kind.knobs) as knob (knob)}
        <KnobRow {studio} {name} {knob} />
      {/each}
      <div class="mod-foot">
        <span>{kind.help}</span>
        <button class="btn" type="button" onclick={() => studio.removeModule(name)}><Trash2 />Remove</button>
      </div>
    </div>
  {/if}
</div>
