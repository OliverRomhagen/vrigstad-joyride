import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { MusicSource } from '#game/audio/placed-music';
import { BassBoxes, speakerOf } from '#game/bass-boxes';
import type { BeatBox } from '#game/render/bass-box-beat';
import type { RenderedCar } from '#game/render/car-meshes';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { BASS_BOX_OPTIONS, BASS_BOX_SPEAKER } from '#game/sim/parts/bass-box';

const car = (x: number, z: number, h: number, withBox = true) =>
  ({
    x,
    z,
    h,
    parts: withBox ? { [PART_SLOTS.BASS_BOX]: BASS_BOX_OPTIONS.GANG } : {},
    mesh: new THREE.Group(),
  }) as unknown as RenderedCar;

function setup(cars: RenderedCar[]) {
  const sources: MusicSource[] = [];
  const removed: MusicSource[] = [];
  const shown: BeatBox[][] = [];
  const music = {
    add: (s: MusicSource) => {
      sources.push(s);
      return () => removed.push(s);
    },
    beatOf: (s: MusicSource) => (sources.includes(s) ? 3.5 : null),
  };
  const beat = { update: vi.fn((boxes: readonly BeatBox[]) => shown.push(boxes.map(b => ({ ...b })))) };
  const boxes = new BassBoxes({ cars, music, beat, piece: 'epa-dunk' });
  return { boxes, sources, removed, shown };
}

describe('BassBoxes', () => {
  it('plays a box from each car that wears one, and none from a car without', () => {
    const cars = [car(0, 0, 0), car(10, 0, 0, false)];
    const { boxes, sources, shown } = setup(cars);
    boxes.update(0.016);
    expect(boxes.count).toBe(1);
    expect(sources.map(s => s.piece)).toEqual(['epa-dunk']);
    expect(shown[0]).toEqual([{ mesh: cars[0].mesh, beat: 3.5 }]);
  });

  it('stops a box whose car is gone or took it off, and starts one on a car that put it on', () => {
    const cars = [car(0, 0, 0), car(10, 0, 0, false)];
    const { boxes, sources, removed } = setup(cars);
    boxes.update(0.016);
    cars[0].parts = {};
    cars[1].parts = { [PART_SLOTS.BASS_BOX]: BASS_BOX_OPTIONS.GANG };
    boxes.update(0.016);
    expect(removed).toEqual([sources[0]]);
    expect(boxes.count).toBe(1);
    cars.length = 0;
    boxes.update(0.016);
    expect(removed).toEqual([sources[0], sources[1]]);
    expect(boxes.count).toBe(0);
  });

  it('waits for a car’s model before playing its box', () => {
    const waiting = car(0, 0, 0);
    (waiting as { mesh?: THREE.Group }).mesh = undefined;
    const { boxes } = setup([waiting]);
    boxes.update(0.016);
    expect(boxes.count).toBe(0);
  });
});

describe('speakerOf', () => {
  it('is behind the car along its nose, at the speakers’ height above the model', () => {
    const out = { x: 0, y: 0, z: 0 };
    const north = car(5, 5, 0);
    north.mesh.position.y = 2;
    expect(speakerOf(north, out)).toBe(true);
    // nose north (-z): the box faces south, behind it
    expect(out.x).toBeCloseTo(5);
    expect(out.z).toBeCloseTo(5 + BASS_BOX_SPEAKER.z);
    expect(out.y).toBeCloseTo(2 + BASS_BOX_SPEAKER.y);
    // nose east (+x): behind it is west
    speakerOf(car(0, 0, Math.PI / 2), out);
    expect(out.x).toBeCloseTo(-BASS_BOX_SPEAKER.z);
    expect(out.z).toBeCloseTo(0);
  });
});
