import { describe, expect, it } from 'vitest';
import { DoorSound } from '#game/audio/door-sound';
import type { WorldPoint } from '#game/audio/place';
import { DOOR_SHUT_S } from '#game/sim/car-entry';

function doorOf() {
  const played: { id: string; at: WorldPoint }[] = [];
  const player = {
    play(id: string, _shares?: unknown, at?: Readonly<WorldPoint>) {
      if (at) played.push({ id, at: { ...at } });
      return null;
    },
  };
  const clock = { s: 0 };
  // ground that rises to the east, so a height says where it was asked for
  return {
    played,
    clock,
    door: new DoorSound(
      player,
      x => x / 10,
      () => clock.s,
    ),
  };
}

describe('DoorSound', () => {
  it('opens the door as you get in, shuts it as the drawn door lands, and does the same as you get out', () => {
    const { played, clock, door } = doorOf();
    const volvo = { x: 0, z: 0, h: 0 };
    door.update(null);
    door.update(volvo);
    expect(played.map(p => p.id)).toEqual(['car-door-open']);
    clock.s = DOOR_SHUT_S - 0.01;
    door.update(volvo);
    expect(played).toHaveLength(1); // still swinging
    clock.s = DOOR_SHUT_S;
    door.update(volvo);
    clock.s = 5;
    door.update(volvo);
    door.update(null, volvo); // stepped out
    clock.s = 5 + DOOR_SHUT_S;
    door.update(null, volvo);
    clock.s = 9;
    door.update(null, volvo);
    expect(played.map(p => p.id)).toEqual(['car-door-open', 'car-door-shut', 'car-door-open', 'car-door-shut']);
  });

  it('shuts the open door at once when you get out again before it has landed', () => {
    const { played, clock, door } = doorOf();
    const volvo = { x: 0, z: 0, h: 0 };
    door.update(volvo);
    clock.s = 0.1;
    door.update(null, volvo);
    expect(played.map(p => p.id)).toEqual(['car-door-open', 'car-door-shut', 'car-door-open']);
  });

  it('stays shut when you leave the car by being sent back to Torget, busted or knocked out', () => {
    const { played, clock, door } = doorOf();
    const volvo = { x: 0, z: 0, h: 0 };
    door.update(volvo);
    clock.s = 2;
    door.update(volvo);
    door.update(null, null);
    clock.s = 4;
    door.update(null, null);
    expect(played.map(p => p.id)).toEqual(['car-door-open', 'car-door-shut']);
  });

  it('opens no door on the motocross bike', () => {
    const { played, clock, door } = doorOf();
    const bike = { x: 0, z: 0, h: 0, T: { twoWheel: true as const } };
    door.update(bike);
    clock.s = 2;
    door.update(null, bike);
    clock.s = 4;
    door.update(null, bike);
    expect(played).toEqual([]);
  });

  it('sounds from the driver’s side, the car’s left, wherever it faces', () => {
    const { played, door } = doorOf();
    door.update({ x: 20, z: 5, h: 0 }); // nose to the north: the left is west
    expect(played[0].at).toEqual({ x: expect.closeTo(19.1, 6), y: 3, z: expect.closeTo(5, 6) });
    door.update(null);
    door.update({ x: 20, z: 5, h: Math.PI / 2 }); // nose to the east: the left is north, where z falls
    expect(played.at(-1)!.at).toEqual({ x: expect.closeTo(20, 6), y: 3, z: expect.closeTo(4.1, 6) });
  });
});
