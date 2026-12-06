<!-- The Full tab: the signal map, every module in signal order, the out row and Add module. -->
<script>
import LogOut from '@lucide/svelte/icons/log-out';
import { OUT } from '../kinds.js';
import { ordered } from '../logic.js';
import AddModule from './AddModule.svelte';
import Help from './Help.svelte';
import InsRow from './InsRow.svelte';
import Module from './Module.svelte';
import SignalMap from './SignalMap.svelte';

let { studio } = $props();
let names = $derived(ordered(studio.patch));
</script>

{#if !names.length}
  <p class="empty-note">
    An empty patch. Add an oscillator, wire it into out, and press Play. A one-shot needs an envelope to end; without
    one it plays for a second.
  </p>
{/if}
<SignalMap {studio} />
{#each names as name (name)}
  <Module {studio} {name} />
{/each}
<div class="mod open out">
  <div class="head">
    <LogOut /><span class="n">out</span><span class="k">the end, to its bus</span><Help key="wiring" />
  </div>
  <div class="body"><InsRow {studio} to={OUT} /></div>
</div>
<div class="add"><AddModule {studio} /></div>
