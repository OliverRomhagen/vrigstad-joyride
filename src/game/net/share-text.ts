// Multiplayer prototype (lab: multiplayer, docs/multiplayer.md): copying or sharing what a player sends a friend, an
// invite code or a room's link. Page code: it uses the clipboard and the share sheet.

/** the browser can hand text to another app, as phones do: the quickest way to a chat */
export const canShare = () => typeof navigator.share === 'function';

/** Copies `text`, which the player knows as `what` ("the code"), and says how it went. */
export function copyText(text: string, what: string, say: (line: string) => void) {
  // no clipboard on a page that isn't https, such as the dev server opened on a phone over the home network
  if (!navigator.clipboard) return say(`Select ${what} and copy it.`);
  navigator.clipboard.writeText(text).then(
    () => say('Copied.'),
    () => say(`Select ${what} and copy it.`),
  );
}

/** Opens the share sheet with `text`; copies it instead if the sheet fails. */
export function shareText(text: string, what: string, say: (line: string) => void) {
  navigator.share({ text }).then(
    () => say(''),
    // closing the share sheet isn't a failure; anything else falls back to copying
    (err: unknown) => {
      if (!(err instanceof DOMException && err.name === 'AbortError')) copyText(text, what, say);
    },
  );
}
