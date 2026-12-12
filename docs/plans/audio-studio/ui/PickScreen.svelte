<!--
  A section's screen when its choice is a picture: it draws what is picked (the tone's wave, the filter's curve) and
  its foot is where you pick it, by name. The shape is in the screen, big enough to read, rather than drawn small on
  each button, so every such choice in the rack reads and works the same.
-->
<script>
import SectionPicture from './SectionPicture.svelte';

let { kind, choice, params, isLoop = false, onpick } = $props();
const uid = $props.id();
</script>

<div class="sec-pic pick-screen">
  <SectionPicture {kind} {params} {isLoop} />
  <fieldset class="screen-pick" aria-labelledby="{uid}-label">
    <legend id="{uid}-label" class="sr">{choice.label}</legend>
    {#each choice.options as o (o)}
      <button type="button" aria-pressed={o === params[choice.key]} onclick={() => onpick(o)}>
        {choice.names?.[o] ?? o}
      </button>
    {/each}
  </fieldset>
</div>
