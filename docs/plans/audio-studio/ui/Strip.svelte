<!--
  One strip of the window, the same everywhere: a header (a title that folds it, a line of what it holds when folded,
  its own tools, its help last) over its body, and a foot that stays when it is folded. The mix, the context, the game
  inputs and each tab's main part are all strips, so the window reads as one rack of them under the toolbar.
-->
<script>
import ChevronRight from '@lucide/svelte/icons/chevron-right';
import Help from './Help.svelte';

let {
  title,
  open = $bindable(true),
  help = '',
  guide = null,
  class: extra = '',
  summary,
  tools,
  foot,
  children,
} = $props();
</script>

<section class={['strip', extra, { open }]} data-guide={guide}>
  <header class="strip-head">
    <button class="strip-fold" type="button" aria-expanded={open} onclick={() => (open = !open)}>
      <ChevronRight class="chev" /><span class="strip-title">{title}</span>
      {#if summary && !open}
        <span class="strip-sum">{@render summary()}</span>
      {/if}
    </button>
    {#if tools}
      <div class="strip-tools">{@render tools()}</div>
    {/if}
    {#if help}
      <Help key={help} />
    {/if}
  </header>
  {#if open}
    {@render children?.()}
  {/if}
  {@render foot?.()}
</section>
