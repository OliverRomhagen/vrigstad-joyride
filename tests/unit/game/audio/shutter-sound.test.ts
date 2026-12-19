import { describe, expect, it } from 'vitest';
import type { WorldPoint } from '#game/audio/place';
import { ShutterSound } from '#game/audio/shutter-sound';
import { KIOSK } from '#game/places';

function shutterOf() {
  const played: { id: string; at: WorldPoint }[] = [];
  const player = {
    play(id: string, _shares?: unknown, at?: Readonly<WorldPoint>) {
      if (at) played.push({ id, at: { ...at } });
      return null;
    },
  };
  return { played, shutter: new ShutterSound(player, () => 3) };
}

/** Feeds the readings in order and returns the ids played. */
function idsFor(readings: number[]) {
  const { played, shutter } = shutterOf();
  for (const down of readings) shutter.update(down);
  return played.map(p => p.id);
}

describe('ShutterSound', () => {
  it('rolls down once as the shutter leaves fully up, and up once as it leaves fully down', () => {
    expect(idsFor([0, 0, 0.1, 0.5, 1, 1, 0.9, 0.4, 0, 0])).toEqual(['kiosk-shutter-down', 'kiosk-shutter-up']);
  });

  it('is quiet on its first reading, where the page opens on the kiosk as it is, and while the shutter stands still', () => {
    expect(idsFor([1, 1, 1])).toEqual([]);
    expect(idsFor([0, 0, 0])).toEqual([]);
  });

  it('sounds a roll it first reads part-way through once the shutter moves, while no more than half of it is done', () => {
    expect(idsFor([0.2, 0.2, 0.3])).toEqual(['kiosk-shutter-down']); // waits while the shutter stands still
    expect(idsFor([0.8, 0.7])).toEqual(['kiosk-shutter-up']);
    expect(idsFor([0.6, 0.7])).toEqual([]); // over half rolled down: the sound would run on too long
    expect(idsFor([0.4, 0.3])).toEqual([]); // over half rolled up
    expect(idsFor([0.2, 0.3, 1, 0.9])).toEqual(['kiosk-shutter-down', 'kiosk-shutter-up']); // then rolls sound as before
  });

  it('sounds at the hatch, 2 m above the ground', () => {
    const { played, shutter } = shutterOf();
    shutter.update(0);
    shutter.update(0.2);
    expect(played[0].at).toEqual({ x: KIOSK.x, y: 5, z: expect.closeTo(KIOSK.z + KIOSK.d / 2 + 0.08, 6) });
  });
});
