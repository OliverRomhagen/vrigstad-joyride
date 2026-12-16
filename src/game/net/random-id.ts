// Multiplayer prototype (lab: multiplayer, the design in #1457): ids for players and invites, which nobody may guess.
// Page code: it uses the browser's crypto.

const ID_BYTES = 16; // as many random bits as a UUID's, and a few more

/**
 * A random id, as hex. Not `crypto.randomUUID()`: a browser gives that only to a secure page, and the dev server opened
 * on a phone over the home network is plain HTTP. `crypto.getRandomValues()` works on any page.
 */
export function randomId() {
  const bytes = crypto.getRandomValues(new Uint8Array(ID_BYTES));
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}
