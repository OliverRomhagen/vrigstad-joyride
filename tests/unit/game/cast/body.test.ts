import { describe, expect, it } from 'vitest';
import { SKIN } from '#game/appearance-colours';
import { type BoxPart, TaperTo } from '#game/box-part';
import { allParts, type CastPerson, castParts, INK, mirrored, refined, SKIN_SHADE } from '#game/cast/body';
import { KIOSK_KEEPER_IN_GAME, KIOSK_KEEPER_NIGHT, KioskSide, kioskKeeper, kioskSideAt } from '#game/cast/kiosk-keeper';

const top = (parts: BoxPart[]) => Math.max(...parts.map(p => p[4] + p[1] / 2));
const bottom = (parts: BoxPart[]) => Math.min(...parts.map(p => p[4] - p[1] / 2));

// a person small enough to work out by hand: a torso, a head and a one-box leg hanging 0.8 m from the hip
const stick = (over: Partial<CastPerson> = {}): CastPerson => ({
  id: 'stick',
  body: {
    hipY: 0.8,
    legX: 0.1,
    leg: [[0.15, 0.8, 0.2, 0, -0.4, 0, '#556677']],
    body: [
      [0.4, 0.6, 0.25, 0, 1.1, 0, '#556677'],
      [0.25, 0.25, 0.25, 0, 1.55, 0, SKIN],
    ],
  },
  head: [0.25, 0.25, 0.25, 0, 1.55, 0, SKIN],
  face: {},
  grime: { mudM: 0, mud: 0, wear: 0 },
  ...over,
});

describe('the cast refinements', () => {
  it('makes a hand a mitten a shade darker than the face', () => {
    expect(refined([0.11, 0.14, 0.13, 0.3, 0.9, 0, SKIN])).toEqual([0.11, 0.12, 0.1, 0.3, 0.9, 0, SKIN_SHADE]);
  });

  it('leaves the head alone, though it is skin', () => {
    const head: BoxPart = [0.26, 0.26, 0.25, 0, 1.58, 0, SKIN];
    expect(refined(head)).toBe(head);
  });

  it('lifts a large dark area off the ink, and keeps a small dark part as dark as it is drawn', () => {
    const [, , , , , , lifted] = refined([0.4, 0.5, 0.3, 0, 1.2, 0, '#101010']);
    expect(lifted).not.toBe('#101010');
    expect(lifted).toMatch(/^#([0-9a-f]{2})\1\1$/); // still a grey: the hue is kept
    const eye: BoxPart = [0.05, 0.05, 0.01, 0.06, 1.6, 0.13, INK];
    expect(refined(eye)).toBe(eye);
  });
});

describe('a person as the builder draws them', () => {
  it('hangs a leg at each side of the hip, down to the ground', () => {
    const { legs } = castParts(stick());
    expect(legs.map(p => p[3])).toEqual([-0.1, 0.1]);
    expect(bottom(legs)).toBeCloseTo(0, 6);
  });

  it('gives a sole stripe only to a person whose family has a colour', () => {
    expect(castParts(stick()).soles).toEqual([]);
    const soles = castParts(stick({ sole: '#f07a22' })).soles;
    expect(soles).toHaveLength(2);
    expect(soles.every(p => p[6] === '#f07a22' && p[4] === 0.0125)).toBe(true);
  });

  it('puts the face on the front of the head, and none where something else is the face', () => {
    const face = castParts(stick()).face,
      front = 0.125;
    expect(face.length).toBeGreaterThan(0);
    expect(face.every(p => p[5] - p[2] / 2 >= front - 1e-9)).toBe(true); // nothing buried in the head
    expect(castParts(stick({ face: null })).face).toEqual([]);
  });

  it('draws every group', () => {
    const c = castParts(stick({ sole: '#fff' }));
    expect(allParts(c)).toHaveLength(c.body.length + c.face.length + c.legs.length + c.soles.length);
  });
});

describe('the kiosk keeper', () => {
  const korvtang: BoxPart = [0.02, 0.26, 0.03, 0.29, 1.27, 0.42, '#b8bcc0'];
  const has = (parts: BoxPart[], p: BoxPart) => parts.some(q => q.every((v, i) => v === p[i]));

  it('stands 1.79 m tall with her cap by day, and a little taller with the hood up over it after dark', () => {
    const day = castParts(kioskKeeper()),
      night = castParts(KIOSK_KEEPER_NIGHT);
    expect(top(day.body)).toBeCloseTo(1.79, 2);
    expect(top(night.body)).toBeCloseTo(1.84, 2);
    for (const c of [day, night]) expect(bottom(c.legs)).toBeCloseTo(0, 6);
  });

  it('holds the korvtång by day, and puts it down when the hagelbössa comes up', () => {
    expect(has(kioskKeeper().body.body, korvtang)).toBe(true);
    expect(has(kioskKeeper(true).body.body, korvtang)).toBe(false);
  });

  it("draws her in the game without the hagelbössa's hooks or the gun on them, which would show through the wall as she turns", () => {
    const drafted = kioskKeeper().body.body,
      inGame = KIOSK_KEEPER_IN_GAME.body.body,
      gun = drafted.filter(p => !has(inGame, p));
    expect(gun.length).toBe(19); // the gun's 15 boxes and its hooks' 4
    expect(gun.every(p => p[4] < 0.7)).toBe(true); // all of it at knee height, nothing else of her
    expect(inGame.length).toBe(drafted.length - gun.length);
  });

  it('keeps its day side from dawn to 17:00, shuts for an hour, and keeps her night side from 18:00 through the night skip', () => {
    const at = (hours: number[]) => hours.map(kioskSideAt);
    expect(at([5, 10, 16.99])).toEqual(Array(3).fill(KioskSide.DAY));
    expect(at([17, 17.99])).toEqual([KioskSide.SHUT, KioskSide.SHUT]);
    // the hook gives the hour through the skip too: from 19:00 past midnight to 05:00
    expect(at([18, 19, 23.5, 0, 4.99])).toEqual(Array(5).fill(KioskSide.NIGHT));
  });

  it("is two looks of one person, each with a face and the grime's seed of the drafts'", () => {
    expect([kioskKeeper().id, KIOSK_KEEPER_NIGHT.id]).toEqual(['kiosk-keeper', 'kiosk-keeper-night']);
    expect(castParts(kioskKeeper()).face.length).toBeGreaterThan(0);
    expect(castParts(KIOSK_KEEPER_NIGHT).face.length).toBeGreaterThan(0);
  });
});

describe('a tapered box through the builder', () => {
  const tuft: BoxPart = [
    0.1,
    0.05,
    0.08,
    0.06,
    0.5,
    0,
    '#45423e',
    { to: TaperTo.X_PLUS, tip: [0.3, 0.4], lean: [0.01, -0.02, 0.03] },
  ];

  it('mirrors to point and lean the other way along x', () => {
    const [, other] = mirrored(tuft);
    expect(other).toEqual([
      0.1,
      0.05,
      0.08,
      -0.06,
      0.5,
      0,
      '#45423e',
      { to: TaperTo.X_MINUS, tip: [0.3, 0.4], lean: [-0.01, -0.02, 0.03] },
    ]);
  });

  it('mirrors a taper with no lean, which stays without one', () => {
    const [, other] = mirrored([0.1, 0.05, 0.08, 0.06, 0.5, 0, '#45423e', { to: TaperTo.UP, tip: [0.3, 0.4] }]);
    expect(other[7]).toEqual({ to: TaperTo.UP, tip: [0.3, 0.4] });
  });

  it('keeps its taper when the cast lifts a dark colour', () => {
    const big: BoxPart = [0.5, 0.5, 0.5, 0, 1, 0, '#000000', { to: TaperTo.UP, tip: [0.5, 0.5] }];
    const out = refined(big);
    expect(out[6]).not.toBe('#000000');
    expect(out[7]).toEqual({ to: TaperTo.UP, tip: [0.5, 0.5] });
  });
});
