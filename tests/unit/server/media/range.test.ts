import { describe, expect, it } from 'vitest';
import { type ByteRange, bytesOf, contentRange, isSingleRange } from '../../../../server/media/src/range';

const SIZE = 1000;

describe('the bytes a range request gets', () => {
  it('sends from an offset for a length', () => {
    expect(bytesOf({ offset: 100, length: 50 }, SIZE)).toEqual({ first: 100, last: 149 });
  });

  it('sends from an offset to the end', () => {
    expect(bytesOf({ offset: 900 }, SIZE)).toEqual({ first: 900, last: 999 });
  });

  it('sends the last bytes for a suffix, and the whole file for one longer than it', () => {
    expect(bytesOf({ suffix: 10 }, SIZE)).toEqual({ first: 990, last: 999 });
    expect(bytesOf({ suffix: 5000 }, SIZE)).toEqual({ first: 0, last: 999 });
  });

  it('reads a range as R2 hands it back, with the keys that do not apply undefined', () => {
    const asR2 = { offset: 0, length: 100, suffix: undefined } as unknown as ByteRange;
    expect(bytesOf(asR2, SIZE)).toEqual({ first: 0, last: 99 });
  });

  it('stops at the end of the file', () => {
    expect(bytesOf({ offset: 990, length: 100 }, SIZE)).toEqual({ first: 990, last: 999 });
  });

  it('writes the Content-Range header', () => {
    expect(contentRange({ first: 0, last: 1 }, SIZE)).toBe('bytes 0-1/1000');
  });
});

describe('which Range headers get part of the file', () => {
  it('answers one range in part', () => {
    for (const header of ['bytes=0-', 'bytes=100-199', 'bytes=-500']) expect(isSingleRange(header)).toBe(true);
  });

  it('sends the whole file for several ranges, or a header that is not a range', () => {
    for (const header of [null, 'bytes=0-1,5-9', 'bytes=abc', 'bytes=-', 'items=0-1'])
      expect(isSingleRange(header)).toBe(false);
  });
});
