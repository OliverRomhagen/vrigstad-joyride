import { expect, test } from 'vitest';
import { inkPieceId } from '#game/render/ink-flag';

test('a piece id is one of the 8-bit steps from 1/255 to 1, never 0', () => {
  for (let id = 0; id < 2000; id++) {
    const pieceId = inkPieceId(id);
    expect(pieceId).toBeGreaterThanOrEqual(1 / 255);
    expect(pieceId).toBeLessThanOrEqual(1);
    expect(Math.abs(pieceId * 255 - Math.round(pieceId * 255))).toBeLessThan(1e-9);
  }
});

test('pieces made one after the other get ids far apart', () => {
  // a car's parts are made in a row, so their object ids are consecutive
  for (let id = 1; id < 500; id++) {
    expect(Math.abs(inkPieceId(id) - inkPieceId(id + 1))).toBeGreaterThan(10 / 255);
  }
  const twenty = Array.from({ length: 20 }, (_, i) => inkPieceId(100 + i));
  expect(new Set(twenty).size).toBe(20);
});
