<!--
  Save: a name and a button, and the sounds already saved in this browser to load or delete. A popover by the button,
  opened and closed by the browser.
-->
<script>
import Save from '@lucide/svelte/icons/save';
import Trash2 from '@lucide/svelte/icons/trash-2';
import { SAVED } from '../studio.svelte.js';

let { studio } = $props();
const uid = $props.id();
let name = $state('');
let pop;

/** opening it offers the sound's current name, so saving again replaces it; before it shows, so typing wins */
function opened(e) {
  if (e.newState !== 'open') return;
  name = studio.boardId.startsWith(SAVED) ? studio.boardId.slice(SAVED.length) : (studio.board?.name ?? '');
}
const close = () => pop.hidePopover();
</script>

<button
  class="btn wide"
  type="button"
  popovertarget="{uid}-pop"
  aria-label="Save"
  title="Save in this browser, or open a saved sound"
  style="anchor-name: --{uid}-pop"
>
  <Save />
</button>
<div
  id="{uid}-pop"
  popover="auto"
  class="help-pop save-pop"
  style="position-anchor: --{uid}-pop"
  bind:this={pop}
  onbeforetoggle={opened}
>
  <form
    onsubmit={e => {
      e.preventDefault();
      studio.save(name);
      close();
    }}
  >
    <label for="{uid}-name">Save as</label>
    <div class="save-row">
      <input id="{uid}-name" type="text" bind:value={name} maxlength="60" autocomplete="off" required>
      <button class="btn primary" type="submit">Save</button>
    </div>
  </form>
  {#if studio.saved.length}
    <p class="save-head">In this browser</p>
    <ul class="save-list">
      {#each studio.saved as sound (sound.name)}
        <li>
          <button
            class="link"
            type="button"
            onclick={() => {
              studio.loadSaved(sound.name);
              close();
            }}
          >
            {sound.name}
          </button>
          <span>{new Date(sound.savedAt).toLocaleDateString()}</span>
          <button
            class="icon"
            type="button"
            aria-label="Delete {sound.name}"
            onclick={() => studio.deleteSaved(sound.name)}
          >
            <Trash2 />
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="save-head">Nothing saved yet. A sound is kept in this browser only: Copy it for a PR.</p>
  {/if}
</div>
