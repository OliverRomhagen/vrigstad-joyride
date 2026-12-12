<!--
  The Modules strip's tools: a menu that reaches every module from the keyboard, and Add module. They sit in the
  strip's header, as every strip keeps its own tools there.
-->
<script>
import { OUT } from '../kinds.js';
import { ordered } from '../logic.js';
import AddModule from './AddModule.svelte';

let { studio } = $props();
</script>

<select
  class="module-pick"
  aria-label="Module"
  value={studio.selected ?? ''}
  onchange={e => studio.select(e.currentTarget.value || null)}
>
  <option value="">Pick a module…</option>
  {#each ordered(studio.patch) as name (name)}
    <option value={name}>{name}</option>
  {/each}
  <option value={OUT}>out</option>
</select>
<AddModule {studio} />
