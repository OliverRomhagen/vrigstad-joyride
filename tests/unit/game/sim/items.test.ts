import { describe, expect, it } from 'vitest';
import type { FootInput, FootMoves, PlayerState } from '#game/player';
import { canUse, combineMoves, hasMove, Item, MAX_TIER, Move, nothingWorn, parseWear } from '#game/sim/items';

const wearing = (tiers: Partial<Record<Item, number>>) => ({ ...nothingWorn(), ...tiers });

describe('parseWear', () => {
  it('reads an item and its tier, and an item alone at the top tier', () => {
    expect(parseWear('raketen:3,dojorna:1')).toEqual({ worn: wearing({ raketen: 3, dojorna: 1 }), problems: [] });
    expect(parseWear('armbandet').worn[Item.ARMBANDET]).toBe(MAX_TIER);
  });

  it('cuts a tier to 3, and takes an item off at 0', () => {
    expect(parseWear('dojorna:7').worn[Item.DOJORNA]).toBe(MAX_TIER);
    expect(parseWear('dojorna:3,dojorna:0')).toEqual({ worn: nothingWorn(), problems: [] });
  });

  it('says when an item is worn at a tier that gives nothing yet', () => {
    expect(parseWear('armbandet:1').problems).toEqual(['armbandet at tier 1 gives nothing yet']);
  });

  it('leaves out what it cannot use, and names it', () => {
    const { worn, problems } = parseWear('handskar:2, raketen:abc, raketen:, raketen:-1, dojorna:2');
    expect(worn).toEqual(wearing({ dojorna: 2 }));
    expect(problems).toHaveLength(4);
  });
});

describe('hasMove', () => {
  it('gives each move at its tier, and the last only at the top', () => {
    expect(hasMove(wearing({}), Move.BOOST)).toBe(false);
    expect(hasMove(wearing({ raketen: 1 }), Move.BOOST)).toBe(true);
    expect(hasMove(wearing({ raketen: 2 }), Move.HOVER)).toBe(true);
    expect(hasMove(wearing({ raketen: 2 }), Move.SLAM)).toBe(false);
    expect(hasMove(wearing({ raketen: 3 }), Move.SLAM)).toBe(true);
  });

  it('makes you invisible from the bracelet’s second tier, and quicker at its top', () => {
    expect(hasMove(wearing({ armbandet: 1 }), Move.INVISIBILITY)).toBe(false);
    expect(hasMove(wearing({ armbandet: 2 }), Move.INVISIBILITY)).toBe(true);
    expect(hasMove(wearing({ armbandet: 2 }), Move.QUICK_VANISH)).toBe(false);
    expect(hasMove(wearing({ armbandet: 3 }), Move.QUICK_VANISH)).toBe(true);
  });

  it('gives two items their moves side by side', () => {
    const both = wearing({ raketen: 2, dojorna: 2 });
    expect(Object.values(Move).filter(m => hasMove(both, m))).toEqual([
      Move.BOOST,
      Move.HOVER,
      Move.BURST,
      Move.WALL_RUN,
    ]);
  });
});

describe('combineMoves', () => {
  const p = {} as PlayerState;
  const input = (): FootInput => ({
    jump: true,
    jumpHeld: false,
    run: true,
    push: 1,
    standing: true,
    wading: false,
    way: null,
  });

  it('multiplies the paces, and a burst that takes the Jump press keeps it from the next item', () => {
    const seen: boolean[] = [];
    const burst: FootMoves = {
      pace: (_p, _dt, i) => {
        i.jump = false;
        return 3;
      },
      hop: () => ({ jumpMs: 5.2, gravityMs2: 16, grabsEdges: true }),
    };
    const air: FootMoves = {
      hop: (_p, _dt, i) => {
        seen.push(i.jump);
        return { jumpMs: 5.2, gravityMs2: 12, grabsEdges: true };
      },
    };
    // the rocket listed first: the slots' order puts the sneakers' pace before its hop all the same
    const both = combineMoves({ [Item.RAKETEN]: air, [Item.DOJORNA]: burst })!,
      i = input();
    expect(both.pace?.(p, 1 / 60, i)).toBe(3);
    both.hop(p, 1 / 60, i);
    expect(seen).toEqual([false]);
  });

  it("takes the hop's numbers from the last item, and grabs an edge only if every item lets it", () => {
    const wall: FootMoves = { hop: () => ({ jumpMs: 5.2, gravityMs2: 16, grabsEdges: false }) };
    const air: FootMoves = { hop: () => ({ jumpMs: 6, gravityMs2: 12, grabsEdges: true }) };
    expect(combineMoves({ [Item.DOJORNA]: wall, [Item.RAKETEN]: air })!.hop(p, 1 / 60, input())).toEqual({
      jumpMs: 6,
      gravityMs2: 12,
      grabsEdges: false,
    });
  });

  it("takes the gravity of an item that holds the body, as the sneakers' slide down a wall does", () => {
    let onWall = true;
    const sneakers: FootMoves = {
      hop: () => ({ jumpMs: 5.2, gravityMs2: 3, grabsEdges: false }),
      holdsBody: () => onWall,
    };
    const rocket: FootMoves = { hop: () => ({ jumpMs: 6, gravityMs2: 12, grabsEdges: true }) };
    const both = combineMoves({ [Item.DOJORNA]: sneakers, [Item.RAKETEN]: rocket })!;
    expect(both.holdsBody?.()).toBe(true);
    expect(both.hop(p, 1 / 60, input()).gravityMs2).toBe(3);
    onWall = false;
    expect(both.hop(p, 1 / 60, input()).gravityMs2).toBe(12);
  });

  it('is null with nothing worn, and an item\u2019s own moves with one', () => {
    const rocket: FootMoves = { hop: () => ({ jumpMs: 6, gravityMs2: 12, grabsEdges: true }) };
    expect(combineMoves({})).toBeNull();
    expect(combineMoves({ [Item.RAKETEN]: rocket })).toBe(rocket);
  });

  it('lets go of a hold on every item', () => {
    let onWall = true;
    const sneakers: FootMoves = {
      hop: () => ({ jumpMs: 5.2, gravityMs2: 3, grabsEdges: false }),
      holdsBody: () => onWall,
      letGo: () => {
        onWall = false;
      },
    };
    const rocket: FootMoves = { hop: () => ({ jumpMs: 6, gravityMs2: 12, grabsEdges: true }) };
    const both = combineMoves({ [Item.DOJORNA]: sneakers, [Item.RAKETEN]: rocket })!;
    both.letGo?.();
    expect(both.holdsBody?.()).toBe(false);
  });
});

describe('canUse', () => {
  it('holds back the rocket\u2019s boost and hover while the body is held, but not its slam or the sneakers\u2019 moves', () => {
    const worn = { ...nothingWorn(), [Item.RAKETEN]: MAX_TIER, [Item.DOJORNA]: MAX_TIER };
    expect(canUse(worn, Move.BOOST, false)).toBe(true);
    expect(canUse(worn, Move.BOOST, true)).toBe(false);
    expect(canUse(worn, Move.HOVER, true)).toBe(false);
    expect(canUse(worn, Move.SLAM, true)).toBe(true);
    expect(canUse(worn, Move.WALL_RUN, true)).toBe(true);
    expect(canUse(nothingWorn(), Move.SLAM, false)).toBe(false);
  });
});
