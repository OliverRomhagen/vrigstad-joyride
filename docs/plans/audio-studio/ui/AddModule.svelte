<!-- The Add module menu, the same in the rack and on the board: picking a kind adds one and the menu resets. -->
<script>
import { MODULE_KINDS } from '../kinds.js';

let { studio } = $props();
</script>

<select
  class="add-module"
  aria-label="Add module"
  value=""
  onchange={e => {
    const kind = e.currentTarget.value;
    e.currentTarget.value = '';
    if (kind) studio.addModule(kind);
  }}
>
  <option value="">Add module</option>
  {#each Object.entries(MODULE_KINDS) as [kind, spec] (kind)}
    <option value={kind}>{kind}: {spec.help}</option>
  {/each}
</select>
