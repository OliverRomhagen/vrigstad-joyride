import { describe, expect, it } from 'vitest';
import { type AmbienceShares, ambienceShares, chorusAt, forest, lake, wind } from '#game/sim/sounds/ambience';
import { checkPatch } from '#game/sim/sounds/check';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import { BUS } from '#game/sim/sounds/patch';
import type { Around } from '#world/surroundings';

const shares = (
  around: Around,
  more: { hour?: number; night?: number; windMps?: number; indoors?: boolean } = {},
): AmbienceShares =>
  ambienceShares(
    {
      around,
      hour: more.hour ?? 12,
      night: more.night ?? 0,
      windMps: more.windMps ?? 7,
      indoors: more.indoors ?? false,
    },
    { forest: {}, lake: {}, wind: {} },
  );
const FIELD: Around = { water: 0, trees: 0, built: 0 };
const WOOD: Around = { water: 0, trees: 1, built: 0 };
const TORGET: Around = { water: 0, trees: 0, built: 1 };
const LAKE: Around = { water: 1, trees: 0, built: 0 };

describe('the ambience beds', () => {
  it('pass the patch checks, as flat loops on the ambience bus, on the lowest tier', () => {
    for (const patch of [forest, lake, wind]) {
      expect(checkPatch(patch)).toEqual([]);
      expect(patch.isLoop).toBe(true);
      expect(patch.mix).toMatchObject({ bus: BUS.AMBIENCE, positional: false, maxVoices: 1, priority: 'ambient' });
    }
  });
});

describe('chorusAt', () => {
  it('is busiest at dawn, quieter through the middle of the day, and picks up towards evening', () => {
    expect(chorusAt(6, 0)).toBe(1);
    expect(chorusAt(12, 0)).toBeCloseTo(0.45);
    expect(chorusAt(17.5, 0)).toBeGreaterThan(chorusAt(12, 0));
    expect(chorusAt(17.5, 0)).toBeLessThan(chorusAt(6, 0));
  });

  it('falls quiet through the night and comes back where the dawn starts', () => {
    expect(chorusAt(19, 0)).toBeCloseTo(0.4);
    expect(chorusAt(19, 0.5)).toBeCloseTo(0);
    expect(chorusAt(19, 0.25)).toBeLessThan(chorusAt(19, 0));
    expect(chorusAt(19, 1)).toBeCloseTo(chorusAt(5, 0));
  });
});

describe('ambienceShares', () => {
  it('has the birds and leaves in the wood, the lake by the water, and the wind in the open', () => {
    expect(shares(WOOD).forest[GAME_INPUT.PRESENCE]).toBe(1);
    expect(shares(LAKE).lake[GAME_INPUT.PRESENCE]).toBe(1);
    expect(shares(FIELD).lake[GAME_INPUT.PRESENCE]).toBe(0);
    expect(shares(FIELD).wind[GAME_INPUT.PRESENCE]).toBeCloseTo(0.5);
  });

  it('has no birds away from the trees, and falls away quickly towards a wood’s edge', () => {
    expect(shares(FIELD).forest[GAME_INPUT.PRESENCE]).toBe(0);
    expect(shares(TORGET).forest[GAME_INPUT.PRESENCE]).toBe(0);
    // half the trees around you is a quarter of the wood
    expect(shares({ ...WOOD, trees: 0.5 }).forest[GAME_INPUT.PRESENCE]).toBeCloseTo(0.25);
    expect(shares({ ...LAKE, water: 0.5 }).lake[GAME_INPUT.PRESENCE]).toBeCloseTo(0.25);
  });

  it('shelters you from the wind among the houses and the trees', () => {
    const open = shares(FIELD).wind[GAME_INPUT.PRESENCE] ?? 0;
    expect(shares(TORGET).wind[GAME_INPUT.PRESENCE]).toBeLessThan(open / 2);
    expect(shares(WOOD).wind[GAME_INPUT.PRESENCE]).toBeLessThan(open);
  });

  it('leaves the wind to the leaves in a wood: the wind bed is under its stop level (0.015) there, even in a gale', () => {
    expect(shares(WOOD).wind[GAME_INPUT.PRESENCE]).toBeLessThan(0.015);
    expect(shares(WOOD, { windMps: 20 }).wind[GAME_INPUT.PRESENCE]).toBeLessThan(0.015);
  });

  it('hears every place through the walls indoors, a tenth of it', () => {
    const out = shares({ water: 1, trees: 1, built: 0 });
    const inside = shares({ water: 1, trees: 1, built: 0 }, { indoors: true });
    expect(inside.forest[GAME_INPUT.PRESENCE]).toBeCloseTo((out.forest[GAME_INPUT.PRESENCE] ?? 0) / 10);
    expect(inside.lake[GAME_INPUT.PRESENCE]).toBeCloseTo((out.lake[GAME_INPUT.PRESENCE] ?? 0) / 10);
    const field = shares(FIELD).wind[GAME_INPUT.PRESENCE] ?? 0;
    expect(shares(FIELD, { indoors: true }).wind[GAME_INPUT.PRESENCE]).toBeCloseTo(field / 10);
  });

  it('has no wind on a calm day, and more of it the harder it blows', () => {
    expect(shares(FIELD, { windMps: 0 }).wind[GAME_INPUT.PRESENCE]).toBe(0);
    // the bed itself: half at the default 7 m/s, full from 14
    expect(shares(FIELD).wind[GAME_INPUT.PRESENCE]).toBeCloseTo(0.5);
    expect(shares(FIELD, { windMps: 14 }).wind[GAME_INPUT.PRESENCE]).toBeCloseTo(1);
    expect(shares(FIELD, { windMps: 14 }).wind[GAME_INPUT.WIND]).toBeGreaterThan(
      shares(FIELD).wind[GAME_INPUT.WIND] ?? 1,
    );
  });

  it('gives the birds the hour', () => {
    expect(shares(WOOD, { hour: 6 }).forest[GAME_INPUT.CHORUS]).toBe(1);
    expect(shares(WOOD, { hour: 19, night: 0.5 }).forest[GAME_INPUT.CHORUS]).toBeCloseTo(0);
  });
});
