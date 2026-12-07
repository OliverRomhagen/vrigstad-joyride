<!--
  A question mark that opens a short note beside it, with the browser's own popover: it opens and closes (Esc, a
  click outside) with no script. The title is the fallback where popovers aren't supported. The note is one of
  help.js's (`key`), or given in place (`label` and `text`, as a Simple section's own line).
-->
<script>
import CircleHelp from '@lucide/svelte/icons/circle-help';
import { HELP } from '../help.js';

let { key = '', label = '', text = '' } = $props();
const uid = $props.id();
let note = $derived(key ? HELP[key] : { label, html: text });
let id = $derived(key ? `help-${key}` : `help-${uid}`);
/** the note as text, with the names of controls (between <b> and </b> in help.js) at every odd place */
let parts = $derived(note.html.split(/<b>(.*?)<\/b>/));
</script>

<button
  type="button"
  class="help"
  popovertarget={id}
  aria-label="Help: {note.label}"
  title={parts.join('')}
  style="anchor-name: --{id}"
>
  <CircleHelp size="1em" />
</button>
<div {id} popover="auto" class="help-pop" style="position-anchor: --{id}">
  {#each parts as part, i (i)}
    {#if i % 2}
      <b>{part}</b>
    {:else}
      {part}
    {/if}
  {/each}
</div>
