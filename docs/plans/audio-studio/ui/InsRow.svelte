<!-- What a module (or out) takes sound from: a chip per wire, and a menu of what could be wired in. -->
<script>
import X from '@lucide/svelte/icons/x';
import { wireRefusal } from '../logic.js';

let { studio, to } = $props();
let ins = $derived(studio.patch.wires.filter(w => w.to === to && !w.knob));
let candidates = $derived(Object.keys(studio.patch.modules).filter(n => !wireRefusal(studio.patch, n, to, 'in')));
</script>

<div class="ins">
  In:
  {#each ins as wire (wire.from)}
    <span class="chip">
      {wire.from}
      <button type="button" aria-label="Unwire {wire.from}" onclick={() => studio.disconnect(wire)}><X /></button>
    </span>
  {:else}
    <span>nothing yet</span>
  {/each}
  {#if candidates.length}
    <select
      aria-label="Add an input to {to}"
      value=""
      onchange={e => {
        const from = e.currentTarget.value;
        e.currentTarget.value = '';
        if (from) studio.connect(from, to, 'in');
      }}
    >
      <option value="">Add input</option>
      {#each candidates as name (name)}
        <option value={name}>{name}</option>
      {/each}
    </select>
  {/if}
</div>
