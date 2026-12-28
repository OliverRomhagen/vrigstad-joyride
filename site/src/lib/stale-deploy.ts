// A tab left open across deploys asks for a file the site no longer has (#2350): the page then reloads, for the newer one.

/** Where the tab remembers which deploy it last reloaded for. */
const RELOADED_FOR_KEY = 'joyride.reloaded-for';

/**
 * Whether a file that failed to load is a reason to reload: only when the site has a newer deploy than the page runs, and
 * once for each. `newest` is null when it isn't known, as offline, where a reload would lose the page. Remembered before the
 * reload; where the tab can't (site data blocked), there is none, since nothing would stop a second.
 */
export function takeReload(
  running: string,
  newest: string | null,
  store: Pick<Storage, 'getItem' | 'setItem'> | null,
): boolean {
  if (newest === null || newest === running) return false;
  try {
    if (!store || store.getItem(RELOADED_FOR_KEY) === newest) return false;
    store.setItem(RELOADED_FOR_KEY, newest);
    return true;
  } catch {
    return false;
  }
}
