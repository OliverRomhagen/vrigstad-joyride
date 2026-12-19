import { describe, expect, it } from 'vitest';
import { BackHatchSound } from '#game/audio/back-hatch-sound';
import type { WorldPoint } from '#game/audio/place';
import { KIOSK } from '#game/places';

function backOf() {
  const played: { id: string; at: WorldPoint }[] = [];
  const player = {
    play(id: string, _shares?: unknown, at?: Readonly<WorldPoint>) {
      if (at) played.push({ id, at: { ...at } });
      return null;
    },
  };
  return { played, back: new BackHatchSound(player, () => 3) };
}

/** Feeds the readings in order and returns the ids played. */
function idsFor(readings: [knocks: number, openShare: number][]) {
  const { played, back } = backOf();
  for (const [knocks, openShare] of readings) back.update({ knocks, openShare });
  return played.map(p => p.id);
}

describe('BackHatchSound', () => {
  it('knocks once for each new knock, and slides the hatch up once as it leaves shut', () => {
    expect(
      idsFor([
        [0, 0],
        [1, 0],
        [1, 0],
        [1, 0.1],
        [1, 1],
        [1, 0.5], // slid shut: no sound of its own
        [1, 0],
        [2, 0],
      ]),
    ).toEqual(['kiosk-knock', 'kiosk-hatch-up', 'kiosk-knock']);
  });

  it('is quiet on its first reading and while nothing changes', () => {
    expect(idsFor([[3, 0.4]])).toEqual([]);
    expect(
      idsFor([
        [3, 1],
        [3, 1],
      ]),
    ).toEqual([]);
  });

  it('sounds at the kiosk’s back wall: the knock 1.5 m up, the hatch 1.6 m', () => {
    const { played, back } = backOf();
    back.update({ knocks: 0, openShare: 0 });
    back.update({ knocks: 1, openShare: 0.1 });
    const z = KIOSK.z - KIOSK.d / 2;
    expect(played.map(p => p.at)).toEqual([
      { x: KIOSK.x, y: 4.5, z: expect.closeTo(z, 6) },
      { x: KIOSK.x, y: 4.6, z: expect.closeTo(z, 6) },
    ]);
  });
});
