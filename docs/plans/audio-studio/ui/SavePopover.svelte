<!--
  Save, for a sound or a sequence: a name and a button, and what is already saved in this browser to open or delete.
  A popover by the button, opened and closed by the browser. Opening it offers the current name, so saving again
  replaces it.
-->
<script>
import Save from '@lucide/svelte/icons/save';
import Trash2 from '@lucide/svelte/icons/trash-2';

/**
 * `what` names the thing in the labels ("sound", "sequence"); `items` are the saved records ({ name, savedAt });
 * `currentName` is what the field offers when it opens; `empty` the line shown when nothing is saved yet
 */
let { what, items, currentName, empty, onsave, onload, ondelete, class: className = 'btn wide' } = $props();
const uid = $props.id();
let name = $state('');
let pop;
let field;
/** the row with the focused button goes: focus moves to the name field, so the keyboard keeps its place */
function remove(itemName) {
  ondelete(itemName);
  field?.focus();
}

/** before it shows, so typing wins */
function opened(e) {
  if (e.newState === 'open') name = currentName ?? '';
}
const close = () => pop.hidePopover();
</script>

<button
  class={className}
  type="button"
  popovertarget="{uid}-pop"
  aria-label="Save the {what}"
  title="Save the {what} in this browser, or open a saved one"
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
      onsave(name);
      close();
    }}
  >
    <label for="{uid}-name">Save the {what} as</label>
    <div class="save-row">
      <input id="{uid}-name" type="text" bind:value={name} bind:this={field} maxlength="60" autocomplete="off" required>
      <button class="btn primary" type="submit">Save</button>
    </div>
  </form>
  {#if items.length}
    <p class="save-head">In this browser</p>
    <ul class="save-list">
      {#each items as item (item.name)}
        <li>
          <button
            class="link"
            type="button"
            onclick={() => {
              onload(item.name);
              close();
            }}
          >
            {item.name}
          </button>
          <span>{new Date(item.savedAt).toLocaleDateString()}</span>
          <button class="icon" type="button" aria-label="Delete {item.name}" onclick={() => remove(item.name)}>
            <Trash2 />
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="save-head">{empty}</p>
  {/if}
</div>
