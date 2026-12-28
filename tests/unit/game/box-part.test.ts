import { beforeAll, describe, expect, it, vi } from 'vitest';
import { type BoxPart, quarterTurnedTaper, type Taper, TaperTo, turnedTaper, withTaper } from '#game/box-part';
import { allParts, type CastPerson, castParts } from '#game/cast/body';
import { EPA_GANG } from '#game/cast/epa-gang';
import { KIOSK_KEEPER_IN_GAME, KIOSK_KEEPER_NIGHT, kioskKeeper } from '#game/cast/kiosk-keeper';
import * as knallen from '#game/cast/knallen';
import { MOOSE_PARTS } from '#game/cast/moose';
import * as platPelle from '#game/cast/plat-pelle';
import { dogParts, dogTailParts } from '#game/yard-dog';

const tuft: Taper = { to: TaperTo.X_PLUS, tip: [0.3, 0.4], lean: [0.01, -0.02, 0.03] };

describe('withTaper', () => {
  it('gives a box made from another that one’s taper', () => {
    expect(withTaper([0.1, 0.2, 0.3, 1, 2, 3, '#808080'], tuft)).toEqual([0.1, 0.2, 0.3, 1, 2, 3, '#808080', tuft]);
  });

  it('leaves a box made from an untapered one with seven slots, as before tapers', () => {
    expect(withTaper([0.1, 0.2, 0.3, 1, 2, 3, '#808080'], undefined)).toEqual([0.1, 0.2, 0.3, 1, 2, 3, '#808080']);
  });
});

describe('turnedTaper', () => {
  it('points and leans the other way along x and z after a half turn about the vertical', () => {
    expect(turnedTaper(tuft)).toEqual({ to: TaperTo.X_MINUS, tip: [0.3, 0.4], lean: [-0.01, -0.02, -0.03] });
    expect(turnedTaper({ to: TaperTo.Z_MINUS, tip: [0.6, 0.5] })).toEqual({ to: TaperTo.Z_PLUS, tip: [0.6, 0.5] });
  });

  it('keeps a taper up or down pointing the same way', () => {
    expect(turnedTaper({ to: TaperTo.UP, tip: [0.45, 0.35], lean: [0.01, 0, 0.04] })).toEqual({
      to: TaperTo.UP,
      tip: [0.45, 0.35],
      lean: [-0.01, 0, -0.04],
    });
  });
});

describe('quarterTurnedTaper', () => {
  // side 1 takes a box's z to x and its x to −z, as the flag's skull on Kaparen's bike turns (kaparen-bike.ts)
  it('turns a taper along z to x, and swaps its tip’s shares with the sizes', () => {
    expect(quarterTurnedTaper({ to: TaperTo.Z_PLUS, tip: [0.3, 0.4], lean: [0.01, 0.02, 0.03] }, 1)).toEqual({
      to: TaperTo.X_PLUS,
      tip: [0.4, 0.3],
      lean: [0.03, 0.02, -0.01],
    });
    expect(quarterTurnedTaper({ to: TaperTo.Z_PLUS, tip: [0.3, 0.4], lean: [0.01, 0.02, 0.03] }, -1)).toEqual({
      to: TaperTo.X_MINUS,
      tip: [0.4, 0.3],
      lean: [-0.03, 0.02, 0.01],
    });
  });

  it('turns a taper along x to z', () => {
    expect(quarterTurnedTaper({ to: TaperTo.X_PLUS, tip: [0.3, 0.4] }, 1)).toEqual({
      to: TaperTo.Z_MINUS,
      tip: [0.4, 0.3],
    });
    expect(quarterTurnedTaper({ to: TaperTo.X_MINUS, tip: [0.3, 0.4] }, -1)).toEqual({
      to: TaperTo.Z_MINUS,
      tip: [0.4, 0.3],
    });
  });

  it('keeps a taper up pointing up, its tip’s x and z swapped', () => {
    expect(quarterTurnedTaper({ to: TaperTo.UP, tip: [0.5, 0.25] }, 1)).toEqual({ to: TaperTo.UP, tip: [0.25, 0.5] });
  });
});

// The render modules draw their blob shadow on a canvas as they load: one whose 2D context draws nothing, as
// conny-body.test.ts does
let drawn: Record<string, readonly (readonly unknown[])[]> = {};
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  const [{ CONNY_BODY }, { LILLEBROR_BODY }, { KAPAREN }] = await Promise.all([
    import('#game/render/conny-body'),
    import('#game/render/lillebror-body'),
    import('#game/render/kaparen-body'),
  ]);
  const own = (b: { body: BoxPart[]; arm: BoxPart[]; leg: BoxPart[] }) => [...b.body, ...b.arm, ...b.leg];
  drawn = { conny: own(CONNY_BODY), lillebror: own(LILLEBROR_BODY), kaparen: KAPAREN.flatMap(p => p.boxes) };
});

const isCastPerson = (v: unknown): v is CastPerson =>
  typeof v === 'object' && v !== null && 'body' in v && 'head' in v && 'grime' in v;
const isBoxList = (v: unknown): v is BoxPart[] => Array.isArray(v) && v.every(b => Array.isArray(b) && b.length >= 7);

describe('every tapered part', () => {
  it('keeps each of its tip’s shares at 0.25 or more, as Taper asks: a point gives triangles with no area', () => {
    const people: CastPerson[] = [
      ...Object.values(EPA_GANG),
      KIOSK_KEEPER_IN_GAME,
      KIOSK_KEEPER_NIGHT,
      kioskKeeper(true),
      knallen.knallen(),
      knallen.knallen(true),
      knallen.knallenAtCamp(),
      ...[...Object.values(knallen), ...Object.values(platPelle)].filter(isCastPerson),
    ];
    const lists: Record<string, readonly (readonly unknown[])[]> = {
      dog: dogParts(),
      'dog-tail': dogTailParts(),
      moose: MOOSE_PARTS,
      ...Object.fromEntries(people.map((p, i) => [`${p.id}-${i}`, allParts(castParts(p))])),
      ...Object.fromEntries(Object.entries(knallen).filter(([, v]) => isBoxList(v))),
      ...drawn,
    };
    const tapers = Object.entries(lists).flatMap(([name, boxes]) =>
      boxes.flatMap(b => (b[7] ? [{ name, tip: (b[7] as Taper).tip }] : [])),
    );
    expect(tapers.length).toBeGreaterThan(0); // Bulten's fur and Plåt-Pelle's beard, at least
    for (const t of tapers) for (const share of t.tip) expect(share, t.name).toBeGreaterThanOrEqual(0.25);
  });
});
