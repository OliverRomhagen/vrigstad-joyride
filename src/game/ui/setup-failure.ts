// A setup that throws (#2196): the fail message says what broke, in place of a Start that says Loading… for good. Shown
// as the renderer's failure is (../main.ts): #fail alone, the HUD and the start screen, Start with it, hidden.
// Called by main.ts when its setup rejects, and by the game's page when main.ts itself fails to load or to start.

/** Marks Start as held while the game loads, for its look (the game's page). */
export const LOADING_ATTR = 'data-loading';

/** Shows the fail message for `err` and returns true, unless the setup was done (Start no longer held), when it leaves the game alone. */
export function showSetupFailure(err: unknown): boolean {
  const $ = (id: string) => document.getElementById(id) as HTMLElement;
  if (!$('go').hasAttribute(LOADING_ATTR)) return false; // ./loading.svelte.ts takes it off once the game is ready
  $('fail').textContent =
    `Something broke while the game was loading, so it can't start. Reloading the page may help. What broke: ${String(err)}`; // text: an error's message may hold markup
  $('fail').hidden = false;
  $('ui').hidden = true;
  $('intro').hidden = true;
  $('intro').inert = true;
  return true;
}
