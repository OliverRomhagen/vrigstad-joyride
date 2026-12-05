// Copying a line to the clipboard on a tap, for the debug views that hand one over: the coordinates' link (#637) and a
// frame-time recording (#57). The clipboard is passed in, so this needs no DOM and a test can pass a stub.

/** What a copy button or line says once its text is on the clipboard. */
export const COPIED = 'Copied';
/** How long it says COPIED (s). */
export const COPIED_S = 1.4;
/** How long it says it can't copy: a sentence to read, not a word (s). */
export const CANT_COPY_S = 6;

/** The part of `navigator.clipboard` a copy needs. */
export interface TextClipboard {
  writeText(text: string): Promise<void>;
}

/**
 * Copies `text`, and says whether it worked. `clipboard` is undefined where the page can't write to it (not https, an
 * old browser), and a browser can still refuse the write.
 */
export function copyText(clipboard: TextClipboard | undefined, text: string): Promise<boolean> {
  if (!clipboard) return Promise.resolve(false);
  return clipboard.writeText(text).then(
    () => true,
    () => false,
  );
}
