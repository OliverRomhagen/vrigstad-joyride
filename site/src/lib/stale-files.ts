// A tab left open across a deploy (#2350): the game and the map load their code as split, hashed files (#2254), and a
// deploy takes the old ones away, so a part that loads late (a lab experiment, a menu tab) asks for a file that is gone.
// Vite says so with `vite:preloadError` on the window; the page then reloads once, to the deploy that is there now.

// the build the tab reloaded from, kept for the tab's life: the same build failing again after its reload is not a deploy
// (an old copy of the page from a cache, a file that is really missing), so it doesn't reload a second time
const RELOADED_FROM_KEY = 'joyride:reloaded-from';

/** Whether a page of build `version` that failed to load a file reloads: once per build, and not while offline, when a
 *  reload only shows the browser's own error page. `reloadedFrom` is the build this tab last reloaded from, if any. */
export const shouldReload = (version: string, reloadedFrom: string | null, online: boolean): boolean =>
  online && reloadedFrom !== version;

/** What `reloadOnStaleFiles` reads and does, so a test can pass stand-ins. */
export type StaleFilesDeps = {
  /** the page's build, `version` from `$app/env` */
  version: string;
  /** the tab's sessionStorage: a function, as merely reading `sessionStorage` throws where the browser blocks it */
  storage: () => Pick<Storage, 'getItem' | 'setItem'>;
  online: () => boolean;
  reload: () => void;
};

/** What to do with one `vite:preloadError`: true when the page reloads, and the error is then not thrown on. Storage
 *  that can't be read or written (a browser that blocks it) means no reload, as without it nothing stops a loop. */
export function staleFileFailed({ version, storage, online, reload }: StaleFilesDeps): boolean {
  try {
    const tab = storage();
    if (!shouldReload(version, tab.getItem(RELOADED_FROM_KEY), online())) return false;
    tab.setItem(RELOADED_FROM_KEY, version);
  } catch {
    return false;
  }
  reload();
  return true;
}

/** Reloads the page once when a file of its code is gone. Call it in the browser, before the page's own `import()`. */
export function reloadOnStaleFiles(version: string): void {
  window.addEventListener('vite:preloadError', e => {
    const reloads = staleFileFailed({
      version,
      storage: () => sessionStorage,
      online: () => navigator.onLine,
      reload: () => location.reload(),
    });
    if (reloads) e.preventDefault();
  });
}
