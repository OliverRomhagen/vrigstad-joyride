<script lang="ts">
// the front page's and the wiki's base styles: the colours, the type and what bare elements look like. Not the game's or the
// map's ((play)/), which bring their own and would be restyled by these.
import '#lib/wiki.css';

let { children } = $props();
</script>

{@render children()}
