// The studio's place in the page's address, so a reload (or a link) opens the same sound on the same tab:
// ?sound=engine&tab=board. Read once when the page starts, then kept up to date as the sound or the tab changes,
// replacing the address rather than adding to the history, so Back still leaves the page. A sound saved in this
// browser is restored once the saved sounds have loaded; one that isn't there any more is left out.
import { MODE, SAVED } from './studio.svelte.js';

/** the address's parameters, by what they hold */
const URL_PARAM = { SOUND: 'sound', TAB: 'tab' };

/** opens the sound and the tab the address names, where they exist */
export async function restoreFromUrl(studio) {
  const params = new URLSearchParams(location.search);
  const tab = params.get(URL_PARAM.TAB);
  if (Object.values(MODE).includes(tab)) studio.switchMode(tab);
  const sound = params.get(URL_PARAM.SOUND);
  if (!sound || sound === studio.boardId) return;
  if (sound.startsWith(SAVED)) {
    const before = studio.boardId;
    await studio.refreshSaved();
    // a sound picked while the saved ones loaded is the newer wish: the link gives way to it
    if (studio.boardId === before && studio.saved.some(x => SAVED + x.name === sound)) studio.loadBoard(sound);
  } else if (studio.boards.some(b => b.id === sound)) studio.loadBoard(sound);
  studio.forgetHistory();
}

/** keeps the address in step with the open sound and tab, for as long as the page is open */
export function keepUrlInStep(studio) {
  $effect.root(() => {
    $effect(() => {
      const params = new URLSearchParams(location.search);
      params.set(URL_PARAM.SOUND, studio.boardId);
      params.set(URL_PARAM.TAB, studio.mode);
      const next = `${location.pathname}?${params}${location.hash}`;
      if (next !== `${location.pathname}${location.search}${location.hash}`)
        history.replaceState(history.state, '', next);
    });
  });
}
