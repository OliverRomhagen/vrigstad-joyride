// The part of a file a range request asked for, as the bytes a 206 response sends. A video player asks for parts (the
// first bytes, then where you seek to), and Safari plays nothing from a server that can't answer them.

/** A range as R2 hands it back: from an offset (for a length, or to the end), or the last `suffix` bytes. */
export type ByteRange = { offset: number; length?: number } | { offset?: number; length: number } | { suffix: number };

/**
 * The first and last byte (inclusive) of `range` in a file of `size` bytes, clamped to the file. Read by value, not by
 * which keys are there: R2's range has every key, with the ones that don't apply undefined.
 */
export function bytesOf(range: ByteRange, size: number): { first: number; last: number } {
  const { offset, length, suffix } = range as { offset?: number; length?: number; suffix?: number };
  if (suffix !== undefined) return { first: Math.max(0, size - suffix), last: size - 1 };
  const first = offset ?? 0;
  const last = length === undefined ? size - 1 : Math.min(size - 1, first + length - 1);
  return { first, last };
}

/** The Content-Range header for those bytes. */
export const contentRange = ({ first, last }: { first: number; last: number }, size: number) =>
  `bytes ${first}-${last}/${size}`;

// one range of bytes, as a <video> asks: `bytes=0-`, `bytes=100-199` or `bytes=-500`
const SINGLE_RANGE = /^bytes=(\d*)-(\d*)$/;

/**
 * Whether a Range header asks for one range the Worker answers in part. Several ranges at once, or a header that isn't
 * one, gets the whole file, as HTTP says an unusable Range is ignored.
 */
export function isSingleRange(header: string | null): boolean {
  const m = header === null ? null : SINGLE_RANGE.exec(header.trim());
  return !!m && (m[1] !== '' || m[2] !== '');
}
