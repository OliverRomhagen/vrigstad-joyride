import { describe, expect, it } from 'vitest';
import { landmarkPoint } from '#world/landmarks';
import {
  inFrame,
  pointInPolygon,
  polygonArea,
  polygonBounds,
  segmentDistance,
  segmentMeetsPolygon,
  segmentParam,
  signedPolygonArea,
  triangulate,
} from '#world/polygon';
import { square } from './fixture';

// an L: a 10 m square with its north-east quarter cut out
const L_SHAPE = [0, 0, 10, 0, 10, 5, 5, 5, 5, 10, 0, 10];

describe('pointInPolygon', () => {
  it('handles a concave outline', () => {
    expect(pointInPolygon(L_SHAPE, 2, 2)).toBe(true);
    expect(pointInPolygon(L_SHAPE, 2, 8)).toBe(true);
    expect(pointInPolygon(L_SHAPE, 8, 8)).toBe(false);
  });
});

describe('segmentDistance', () => {
  it('measures to the nearest point of the segment, ends included', () => {
    expect(segmentDistance(5, 3, 0, 0, 10, 0)).toBe(3);
    expect(segmentDistance(13, 4, 0, 0, 10, 0)).toBe(5);
  });

  it('treats a segment of zero length as a point', () => {
    expect(segmentDistance(3, 4, 0, 0, 0, 0)).toBe(5);
  });
});

describe('segmentParam', () => {
  it('runs from 0 at the start to 1 at the end, clamped past either', () => {
    expect(segmentParam(5, 3, 0, 0, 10, 0)).toBe(0.5);
    expect(segmentParam(-4, 0, 0, 0, 10, 0)).toBe(0);
    expect(segmentParam(13, 4, 0, 0, 10, 0)).toBe(1);
  });

  it('is 0 on a segment of zero length', () => {
    expect(segmentParam(3, 4, 0, 0, 0, 0)).toBe(0);
  });
});

describe('polygonBounds', () => {
  it('boxes the outline', () => {
    expect(polygonBounds(L_SHAPE)).toEqual({ x0: 0, x1: 10, z0: 0, z1: 10 });
  });

  it('grows the box it is given', () => {
    const box = polygonBounds(square(0, 0, 4));
    expect(polygonBounds(square(-2, 6, 1), box)).toBe(box);
    expect(box).toEqual({ x0: -2, x1: 4, z0: 0, z1: 7 });
  });
});

describe('polygonArea', () => {
  it('is positive whichever way the outline winds', () => {
    const sq = square(0, 0, 4);
    const reversed: number[] = [];
    for (let i = sq.length - 2; i >= 0; i -= 2) reversed.push(sq[i], sq[i + 1]);
    expect(polygonArea(sq)).toBe(16);
    expect(polygonArea(reversed)).toBe(16);
    expect(polygonArea(L_SHAPE)).toBe(75);
  });
});

describe('signedPolygonArea', () => {
  it('changes sign with the winding', () => {
    const sq = square(0, 0, 4);
    const reversed: number[] = [];
    for (let i = sq.length - 2; i >= 0; i -= 2) reversed.push(sq[i], sq[i + 1]);
    expect(signedPolygonArea(sq)).toBe(16);
    expect(signedPolygonArea(reversed)).toBe(-16);
  });
});

describe('triangulate', () => {
  const area = (p: number[], t: number[]) => {
    let sum = 0;
    for (let i = 0; i < t.length; i += 3) {
      const [a, b, c] = [t[i], t[i + 1], t[i + 2]];
      sum += Math.abs(
        (p[b * 2] - p[a * 2]) * (p[c * 2 + 1] - p[a * 2 + 1]) - (p[b * 2 + 1] - p[a * 2 + 1]) * (p[c * 2] - p[a * 2]),
      );
    }
    return sum / 2;
  };

  it('covers a square in two triangles, either winding', () => {
    const p = [0, 0, 4, 0, 4, 4, 0, 4];
    expect(triangulate(p)).toHaveLength(6);
    expect(area(p, triangulate(p))).toBeCloseTo(16);
    const back = [0, 4, 4, 4, 4, 0, 0, 0];
    expect(area(back, triangulate(back))).toBeCloseTo(16);
  });

  it('covers an L-shaped house without its notch', () => {
    const l = [0, 0, 10, 0, 10, 4, 4, 4, 4, 10, 0, 10]; // 10 × 10 less a 6 × 6 notch: 64 m²
    const t = triangulate(l);
    expect(t).toHaveLength(12);
    expect(area(l, t)).toBeCloseTo(64);
  });

  it('gives nothing for fewer than three corners', () => {
    expect(triangulate([0, 0, 1, 1])).toEqual([]);
  });
});

describe('segmentMeetsPolygon', () => {
  const sq = [0, 0, 4, 0, 4, 4, 0, 4];
  it('meets a polygon the segment crosses or starts in', () => {
    expect(segmentMeetsPolygon(sq, -2, 2, 6, 2)).toBe(true);
    expect(segmentMeetsPolygon(sq, 2, 2, 9, 9)).toBe(true);
    expect(segmentMeetsPolygon(sq, 1, 1, 2, 2)).toBe(true); // all inside
  });
  it("doesn't meet one it passes by", () => {
    expect(segmentMeetsPolygon(sq, -2, 5, 6, 5)).toBe(false);
    expect(segmentMeetsPolygon(sq, -2, -2, -1, 6)).toBe(false);
  });
});

describe('inFrame', () => {
  it("is landmarkPoint's inverse: u along the frame's turn, v across it", () => {
    const frame = { x: 10, z: -4, angle: 0.7 };
    for (const [u, v] of [
      [0, 0],
      [3, -2],
      [-1.5, 8],
    ]) {
      const p = landmarkPoint(frame, u, v),
        back = inFrame(frame, p.x, p.z);
      expect(back.u).toBeCloseTo(u, 9);
      expect(back.v).toBeCloseTo(v, 9);
    }
  });
});
