<script lang="ts">
// what every page of the site shares: the colours and base styles, and the game's own self-hosted Barlow (#389), so the site asks
// no third party for its fonts either; a browser downloads only the weights it draws with, here Barlow Condensed's 600 and 700.
// The wiki's frame is in routes/wiki/, and the marketing page (routes/, the front page) brings its own header and footer.
import '#lib/wiki.css';
import '#fonts/barlow';

let { children } = $props();
</script>

{@render children()}
