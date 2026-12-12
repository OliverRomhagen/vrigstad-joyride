<!--
  The Lanes strip's tools: how many steps the pattern has, and saving it in this browser. They sit in the strip's
  header, as every strip keeps its own tools there; the step length, a control, stays in the strip.
-->
<script>
import { SEQ_STEP_COUNTS } from '../studio.svelte.js';
import SavePopover from './SavePopover.svelte';

let { studio } = $props();
const uid = $props.id();
let seq = $derived(studio.sequence);
</script>

<label class="seq-count" for="{uid}-count">steps</label>
<select id="{uid}-count" value={seq.count} onchange={e => studio.setStepCount(Number(e.currentTarget.value))}>
  {#each SEQ_STEP_COUNTS as count (count)}
    <option value={count}>{count}</option>
  {/each}
</select>
<SavePopover
  what="sequence"
  class="btn"
  items={studio.savedSequences}
  currentName={studio.sequenceName}
  empty="No sequence saved yet. Save one to come back to a shot and its hit."
  onsave={name => studio.saveSequence(name)}
  onload={name => studio.loadSequence(name)}
  ondelete={name => studio.deleteSequence(name)}
/>
