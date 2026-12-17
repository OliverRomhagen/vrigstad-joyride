import { describe, expect, it } from 'vitest';
import type { FootInput, FootMoves, PlayerState } from '#game/player';
import { combineMoves, hasMove, Move, noPowers, POWERS, Power, parsePowers } from '#game/sim/powers';

const levels = (luft: number, fart: number) => ({ ...noPowers(), [Power.LUFT]: luft, [Power.FART]: fart });

describe('parsePowers', () => {
  it('reads a power and its points', () => {
    expect(parsePowers('luft:10,fart:5')).toEqual({ levels: levels(10, 5), problems: [] });
  });

  it('cuts a level to the most one power holds', () => {
    expect(parsePowers(`fart:${POWERS.MAX_LEVEL + 4}`).levels[Power.FART]).toBe(POWERS.MAX_LEVEL);
    expect(parsePowers('fart:-3').levels[Power.FART]).toBe(0);
  });

  it('leaves out what it cannot use, and names it', () => {
    const { levels: got, problems } = parsePowers('kraft:4, luft:abc, fart:6');
    expect(got).toEqual(levels(0, 6));
    expect(problems).toHaveLength(2);
  });

  it('applies a build over the points, and says so', () => {
    const { levels: got, problems } = parsePowers('luft:10,fart:10');
    expect(got).toEqual(levels(10, 10));
    expect(problems).toEqual(['20 points is more than the 15 a character has']);
  });
});

describe('hasMove', () => {
  it('gives each move at its level, and the last only all in', () => {
    expect(hasMove(levels(2, 0), Move.BOOST)).toBe(false);
    expect(hasMove(levels(3, 0), Move.BOOST)).toBe(true);
    expect(hasMove(levels(9, 0), Move.HOVER)).toBe(true);
    expect(hasMove(levels(9, 0), Move.SLAM)).toBe(false);
    expect(hasMove(levels(10, 0), Move.SLAM)).toBe(true);
    expect(hasMove({ ...noPowers(), [Power.SMYG]: 9 }, Move.INVISIBILITY)).toBe(false);
    expect(hasMove({ ...noPowers(), [Power.SMYG]: 10 }, Move.INVISIBILITY)).toBe(true);
  });

  it('gives a split the first two moves of both, and neither last move', () => {
    const split = levels(7, 8);
    const got = Object.values(Move).filter(m => hasMove(split, m));
    expect(got).toEqual([Move.BOOST, Move.HOVER, Move.BURST, Move.WALL_RUN]);
  });
});

describe('combineMoves', () => {
  const p = {} as PlayerState;
  const input = (): FootInput => ({ jump: true, jumpHeld: false, run: true, push: 1, standing: true, wading: false });

  it('multiplies the paces, and a burst that takes the Jump press keeps it from the next power', () => {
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
    const both = combineMoves([burst, air]),
      i = input();
    expect(both.pace?.(p, 1 / 60, i)).toBe(3);
    both.hop(p, 1 / 60, i);
    expect(seen).toEqual([false]);
  });

  it("takes the hop's numbers from the last power, and grabs an edge only if every power lets it", () => {
    const wall: FootMoves = { hop: () => ({ jumpMs: 5.2, gravityMs2: 16, grabsEdges: false }) };
    const air: FootMoves = { hop: () => ({ jumpMs: 6, gravityMs2: 12, grabsEdges: true }) };
    expect(combineMoves([wall, air]).hop(p, 1 / 60, input())).toEqual({ jumpMs: 6, gravityMs2: 12, grabsEdges: false });
  });
});
