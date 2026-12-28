/**
 * The page's event for a newer deploy having taken away a file it needs: the page then reloads, unless a run is on and
 * the game cancels the event to say so first. Sent by site/src/routes/(play)/+layout.svelte, heard in main.ts (#2350).
 */
export const STALE_DEPLOY_EVENT = 'stale-deploy';
