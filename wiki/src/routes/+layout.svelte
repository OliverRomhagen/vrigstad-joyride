<script lang="ts">
// what every page of the site shares: the colours and base styles, and the game's own self-hosted Saira and Barlow (#389), so the site
// asks no third party for its fonts either; a browser downloads only the files it draws with (src/fonts/families.ts).
// The wiki's frame is in routes/wiki/, and the marketing page (routes/, the front page) brings its own header and footer.
import '#lib/wiki.css';
import '#fonts/families';

let { children } = $props();
</script>

{@render children()}
