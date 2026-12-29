import { describe, expect, it } from 'vitest';
import { DENOMINATIONS, notesFor, pickDenomination } from '#game/render/note-series';
import { makeRnd } from '#world/random';

describe('pickDenomination', () => {
  it('maps the ends of the roll to the smallest and the biggest note', () => {
    expect(pickDenomination(0)).toBe(0);
    expect(pickDenomination(0.999)).toBe(5);
    expect(pickDenomination(1)).toBe(5);
  });

  it('splits the roll at the shares: 30, 25, 22, 13, 7 and 3 %', () => {
    expect(pickDenomination(0.29)).toBe(0);
    expect(pickDenomination(0.31)).toBe(1);
    expect(pickDenomination(0.54)).toBe(1);
    expect(pickDenomination(0.56)).toBe(2);
    expect(pickDenomination(0.76)).toBe(2);
    expect(pickDenomination(0.78)).toBe(3);
    expect(pickDenomination(0.89)).toBe(3);
    expect(pickDenomination(0.91)).toBe(4);
    expect(pickDenomination(0.96)).toBe(4);
    expect(pickDenomination(0.98)).toBe(5);
  });

  it('gives small notes far more often than big ones over many rolls', () => {
    const rnd = makeRnd(1000),
      counts = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 10_000; i++) counts[pickDenomination(rnd())]!++;
    expect(counts[0]! / 10_000).toBeCloseTo(0.3, 1);
    expect(counts[5]! / 10_000).toBeCloseTo(0.03, 1);
    for (let i = 1; i < 6; i++) expect(counts[i]).toBeLessThan(counts[i - 1]!);
  });
});

describe('notesFor', () => {
  const values = (kr: number, most = 8) => notesFor(kr, most).map(k => DENOMINATIONS[k]!.kr);

  it('hands an amount over biggest note first, as a till would', () => {
    expect(values(60)).toEqual([50]); // the 10 left over has no note
    expect(values(370)).toEqual([200, 100, 50, 20]);
    expect(values(3000)).toEqual([1000, 1000, 1000]);
  });

  it('shows the smallest note for an amount under it', () => {
    expect(values(5)).toEqual([20]);
    expect(values(0)).toEqual([20]);
  });

  it('stops at the most it may show', () => {
    expect(values(10_000, 4)).toEqual([1000, 1000, 1000, 1000]);
  });
});
