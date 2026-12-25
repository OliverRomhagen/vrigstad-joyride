import { describe, expect, it } from 'vitest';
import { bakeGrade, FilmLook, filmLookOf, type GradedLook, gradeColour } from '#game/sim/film-grade';

const LOOKS = Object.values(FilmLook).filter((l): l is GradedLook => l !== FilmLook.OFF),
  hex = (s: string) => [0, 2, 4].map(i => Number.parseInt(s.slice(i, i + 2), 16) / 255) as [number, number, number];

/** a colour's hue, in degrees */
function hue([r, g, b]: readonly [number, number, number]) {
  return ((Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI + 360) % 360;
}

describe('filmLookOf', () => {
  it('reads the four looks, and takes off, nothing and anything unknown as the picture as it is', () => {
    expect(['chrome', 'negative', 'gold', 'portrait'].map(filmLookOf)).toEqual(LOOKS);
    for (const p of [null, '', 'off', 'sepia', 'toString', '__proto__']) expect(filmLookOf(p)).toBeNull();
  });
});

describe.each(LOOKS)('the %s grade', look => {
  const grey = (v: number) => gradeColour(look, v, v, v);

  it('keeps black near black and white near white', () => {
    for (const v of grey(0)) expect(v).toBeLessThan(0.06);
    expect(Math.max(...grey(1))).toBeGreaterThan(0.96);
    expect(Math.min(...grey(1))).toBeGreaterThan(0.84);
  });

  it('only tints a grey a little', () => {
    for (let i = 0; i <= 20; i++) expect(Math.max(...grey(i / 20)) - Math.min(...grey(i / 20))).toBeLessThan(0.16);
  });

  it('rises all the way: a brighter grey never comes out darker', () => {
    let last = grey(0);
    for (let i = 1; i <= 255; i++) {
      const now = grey(i / 255);
      for (let k = 0; k < 3; k++) expect(now[k]).toBeGreaterThanOrEqual(last[k]);
      last = now;
    }
  });

  it('never darkens what is nearly black already', () => {
    for (let r = 0; r <= 20; r += 4)
      for (let g = 0; g <= 20; g += 4)
        for (let b = 0; b <= 20; b += 4) {
          const from = [r / 255, g / 255, b / 255] as const,
            to = gradeColour(look, ...from);
          for (let k = 0; k < 3; k++) expect(to[k]).toBeGreaterThanOrEqual(from[k] - 1e-9);
        }
  });

  it('keeps the colours that mean something: police blue, gegga pink and the orange of the lamps', () => {
    const police = hue(gradeColour(look, ...hex('2f6bff'))),
      gegga = hue(gradeColour(look, ...hex('ff3b6b'))),
      lamp = hue(gradeColour(look, ...hex('ffa040')));
    expect(police).toBeGreaterThan(212);
    expect(police).toBeLessThan(235);
    expect(gegga).toBeGreaterThan(335); // pink, not blood red
    expect(gegga).toBeLessThan(355);
    expect(lamp).toBeGreaterThan(20);
    expect(lamp).toBeLessThan(45);
  });

  it('has no jump between neighbouring colours, round the whole wheel', () => {
    const at = (deg: number) => {
      const c = (n: number) =>
        0.5 - 0.4 * Math.max(-1, Math.min(((n + deg / 30) % 12) - 3, 9 - ((n + deg / 30) % 12), 1));
      return gradeColour(look, c(0), c(8), c(4));
    };
    for (let deg = 0; deg < 360; deg++)
      for (let k = 0; k < 3; k++) expect(Math.abs(at(deg)[k] - at(deg + 1)[k])).toBeLessThan(0.035);
  });
});

describe('bakeGrade', () => {
  it('lays the cube out with red fastest, then green, then blue, opaque', () => {
    const lut = bakeGrade(FilmLook.GOLD, 3),
      at = (r: number, g: number, b: number) => [
        ...lut.slice((r + 3 * (g + 3 * b)) * 4, (r + 3 * (g + 3 * b)) * 4 + 4),
      ];
    expect(lut).toHaveLength(27 * 4);
    expect(at(2, 1, 0)).toEqual([...gradeColour(FilmLook.GOLD, 1, 0.5, 0).map(v => Math.round(v * 255)), 255]);
    expect(at(0, 1, 2)).toEqual([...gradeColour(FilmLook.GOLD, 0, 0.5, 1).map(v => Math.round(v * 255)), 255]);
  });
});
