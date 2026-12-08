import { describe, expect, it } from 'vitest';
import { DoorSound } from '#game/audio/door-sound';
import type { WorldPoint } from '#game/audio/place';

function doorOf() {
  const played: { id: string; at: WorldPoint }[] = [];
  const player = {
    play(id: string, _shares?: unknown, at?: Readonly<WorldPoint>) {
      if (at) played.push({ id, at: { ...at } });
      return null;
    },
  };
  // ground that rises to the east, so a height says where it was asked for
  return { played, door: new DoorSound(player, x => x / 10) };
}

describe('DoorSound', () => {
  it('opens and shuts the door as you get in and again as you get out, and is quiet while you drive or walk', () => {
    const { played, door } = doorOf();
    const volvo = { x: 0, z: 0, h: 0 };
    door.update(null);
    door.update(volvo);
    door.update(volvo);
    door.update(null, volvo); // stepped out
    door.update(null, volvo);
    expect(played.map(p => p.id)).toEqual(['car-door', 'car-door']);
  });

  it('stays shut when you leave the car by being sent back to Torget, busted or knocked out', () => {
    const { played, door } = doorOf();
    const volvo = { x: 0, z: 0, h: 0 };
    door.update(volvo);
    door.update(null, null);
    expect(played).toHaveLength(1);
  });

  it('sounds from the driver’s side, the car’s left, wherever it faces', () => {
    const { played, door } = doorOf();
    door.update({ x: 20, z: 5, h: 0 }); // nose to the north: the left is west
    expect(played[0].at).toEqual({ x: expect.closeTo(19.1, 6), y: 3, z: expect.closeTo(5, 6) });
    door.update(null);
    door.update({ x: 20, z: 5, h: Math.PI / 2 }); // nose to the east: the left is north, where z falls
    expect(played[1].at).toEqual({ x: expect.closeTo(20, 6), y: 3, z: expect.closeTo(4.1, 6) });
  });
});
