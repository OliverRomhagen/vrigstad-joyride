import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { MusicSource } from '#game/audio/placed-music';
import { BassBoxes, speakerOf } from '#game/bass-boxes';
import type { BeatBox } from '#game/render/bass-box-beat';
import type { RenderedCar } from '#game/render/car-meshes';
import { PART_SLOTS } from '#game/sim/car-part-types';
import {
  BASS_BOX_FULL_M,
  BASS_BOX_OPTIONS,
  BASS_BOX_SPEAKER,
  BASS_BOX_START_STEP,
  bassBoxGain,
} from '#game/sim/parts/bass-box';

const car = (x: number, z: number, h: number, withBox = true) =>
  ({
    x,
    z,
    h,
    parts: withBox ? { [PART_SLOTS.BASS_BOX]: BASS_BOX_OPTIONS.GANG } : {},
    mesh: new THREE.Group(),
    bassBoxOff: false,
    bassBoxStep: BASS_BOX_START_STEP,
    turretYaw: 0,
  }) as unknown as RenderedCar;

function setup(cars: RenderedCar[], armed = (_c: RenderedCar) => false) {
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
  const makeBeat = vi.fn(() => beat);
  const boxes = new BassBoxes({ cars, music, makeBeat, piece: 'epa-dunk', armed });
  return { boxes, sources, removed, shown, makeBeat };
}

describe('BassBoxes', () => {
  it('plays a box from each car that wears one, and none from a car without', () => {
    const cars = [car(0, 0, 0), car(10, 0, 0, false)];
    const { boxes, sources, shown } = setup(cars);
    boxes.update(0.016, 1);
    expect(boxes.count).toBe(1);
    expect(sources.map(s => s.piece)).toEqual(['epa-dunk']);
    expect(shown[0]).toEqual([{ mesh: cars[0].mesh, beat: 3.5, yaw: 0, armed: false }]);
  });

  it('builds what shows the beat only once a box plays, and keeps it after', () => {
    const cars = [car(0, 0, 0, false)];
    const { boxes, makeBeat, shown } = setup(cars);
    boxes.update(0.016, 1);
    expect(makeBeat).not.toHaveBeenCalled(); // no box, as with the crews lab off: no rings built or drawn
    cars[0].parts = { [PART_SLOTS.BASS_BOX]: BASS_BOX_OPTIONS.GANG };
    boxes.update(0.016, 1);
    cars[0].parts = {};
    boxes.update(0.016, 1);
    expect(makeBeat).toHaveBeenCalledTimes(1);
    expect(shown.at(-1)).toEqual([]); // told the box is gone, so its rings go too
  });

  it('stops a box whose car is gone or took it off, and starts one on a car that put it on', () => {
    const cars = [car(0, 0, 0), car(10, 0, 0, false)];
    const { boxes, sources, removed } = setup(cars);
    boxes.update(0.016, 1);
    cars[0].parts = {};
    cars[1].parts = { [PART_SLOTS.BASS_BOX]: BASS_BOX_OPTIONS.GANG };
    boxes.update(0.016, 1);
    expect(removed).toEqual([sources[0]]);
    expect(boxes.count).toBe(1);
    cars.length = 0;
    boxes.update(0.016, 1);
    expect(removed).toEqual([sources[0], sources[1]]);
    expect(boxes.count).toBe(0);
  });

  it('falls silent and shows no beat while its driver has it off, and plays at its knob', () => {
    const cars = [car(0, 0, 0)];
    const { boxes, sources, shown } = setup(cars);
    boxes.update(0.016, 1);
    expect(sources[0].gain?.()).toBe(bassBoxGain(BASS_BOX_START_STEP)); // the knob where it starts
    expect(sources[0].referenceM).toBe(BASS_BOX_FULL_M); // full volume well past the car
    cars[0].bassBoxStep = BASS_BOX_START_STEP + 1;
    expect(sources[0].gain?.()).toBeGreaterThan(1);
    cars[0].bassBoxOff = true;
    boxes.update(0.016, 1);
    expect(sources[0].at({ x: 0, y: 0, z: 0 })).toBe(false);
    expect(shown[1]).toEqual([{ mesh: cars[0].mesh, beat: null, yaw: 0, armed: false }]);
    expect(boxes.count).toBe(1); // it keeps its beat, to come back on it
  });

  it('waits for a car’s model before playing its box', () => {
    const waiting = car(0, 0, 0);
    (waiting as { mesh?: THREE.Group }).mesh = undefined;
    const { boxes } = setup([waiting]);
    boxes.update(0.016, 1);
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
  it("hands the beat its turret's turn and whether it's manned as the cannon, and tells its beat (#2136)", () => {
    const cars = [car(0, 0, 0)];
    cars[0].turretYaw = 0.7;
    const { boxes, shown } = setup(cars, () => true);
    expect(boxes.beatOf(cars[0])).toBeNull(); // before its first frame
    boxes.update(0.016, 1);
    expect(shown[0]).toEqual([{ mesh: cars[0].mesh, beat: 3.5, yaw: 0.7, armed: true }]);
    expect(boxes.beatOf(cars[0])).toBe(3.5);
  });

  it('draws the turret between where a step starts and where it leaves it (yawOf)', () => {
    const cars = [car(0, 0, 0)];
    const { boxes } = setup(cars);
    boxes.update(0.016, 1);
    boxes.remember();
    cars[0].turretYaw = 0.1; // a step turns it
    boxes.update(0.008, 0.5);
    expect(boxes.yawOf(cars[0])).toBeCloseTo(0.05);
    boxes.update(0.008, 1);
    expect(boxes.yawOf(cars[0])).toBeCloseTo(0.1);
  });
});
