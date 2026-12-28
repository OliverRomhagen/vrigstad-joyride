<script lang="ts">
// What the game's and the map's pages share: a tab left open across deploys reloads when a file it needs is gone (#2350).
import { onMount } from 'svelte';
import { on } from 'svelte/events';
import { STALE_DEPLOY_EVENT } from '#game/stale-deploy';
import { takeReload } from '#lib/stale-deploy';
import { version } from '$app/env';
import { resolve } from '$app/paths';

let { children } = $props();

// The deploy the site serves now, or null when it can't be reached. Not SvelteKit's updated.check(): once that has seen a newer
// deploy it says so without asking again, offline too
async function newestDeploy(): Promise<string | null> {
  try {
    const res = await fetch(`${resolve('/(site)')}_app/version.json`, { cache: 'no-store' });
    return res.ok ? (await res.json()).version : null;
  } catch {
    return null;
  }
}

// Vite sends this for any import() that fails, code that throws as it starts included. The import still fails, for its own catch
async function reloadIfStale() {
  const newest = await newestDeploy();
  const store = (() => {
    try {
      return sessionStorage;
    } catch {
      return null;
    }
  })();
  if (!takeReload(version, newest, store)) return;
  // the game puts the reload off while a run is on, to say so first (src/game/main.ts)
  if (dispatchEvent(new Event(STALE_DEPLOY_EVENT, { cancelable: true }))) location.reload();
}
// after the page's own onMount has started its import(), but before that can fail
onMount(() => on(window, 'vite:preloadError', reloadIfStale));
</script>

{@render children()}
