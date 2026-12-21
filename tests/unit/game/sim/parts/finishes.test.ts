import { describe, expect, it } from 'vitest';
import { REPAIR_MIN_KR } from '#game/economy';
import { PART_SLOTS, PART_TABS } from '#game/sim/car-part-types';
import { partsFor, shelfFor } from '#game/sim/car-parts';
import { WORKSHOP_PAINTS } from '#game/sim/paint-jobs';
import { FINISH_IDS, PAINT_LOOKS, paintLook } from '#game/sim/parts/finish';
import { STICKER_IDS, STICKER_TEXT } from '#game/sim/parts/sticker';
import { VINYL_IDS } from '#game/sim/parts/vinyl';
import { SHOWROOM_VIEWS } from '#game/sim/showroom-views';
import { VEHICLE_SPECS } from '#game/sim/vehicle-spec';

const TYPES = Object.keys(VEHICLE_SPECS) as (keyof typeof VEHICLE_SPECS)[];
const metallic = WORKSHOP_PAINTS.find(p => p.metallic)!.paint;

describe('finishes, vinyls and stickers (#461)', () => {
  it('sit on the paint tab, each with the view that shows them', () => {
    for (const [slot, view] of [
      [PART_SLOTS.FINISH, SHOWROOM_VIEWS.THREE_QUARTER],
      [PART_SLOTS.VINYL, SHOWROOM_VIEWS.THREE_QUARTER],
      [PART_SLOTS.STICKER, SHOWROOM_VIEWS.REAR],
    ] as const) {
      const shelf = shelfFor(slot)!;
      expect(shelf.tab).toBe(PART_TABS.PAINT);
      expect(shelf.view).toBe(view);
    }
  });

  it('fit the civilian models with painted panels: not the police car, the tractor or the crosser', () => {
    for (const slot of [PART_SLOTS.FINISH, PART_SLOTS.VINYL, PART_SLOTS.STICKER])
      expect(TYPES.filter(t => partsFor(t).some(s => s.slot === slot))).toEqual(['volvo', 'saab', 'epa']);
  });

  it('names the finishes, the vinyls and the three stickers', () => {
    expect(shelfFor(PART_SLOTS.FINISH)!.options.map(o => o.name)).toEqual(['Matt', 'Metallic', 'Pärlemor']);
    expect(shelfFor(PART_SLOTS.VINYL)!.options.map(o => [o.id, o.name])).toEqual([
      ['camo', 'Kamouflage'],
      ['rust', 'Rost'],
    ]);
    expect(shelfFor(PART_SLOTS.STICKER)!.options.map(o => o.id)).toEqual(Object.values(STICKER_IDS));
    expect(Object.values(STICKER_TEXT)).toEqual(['Jag bromsar för älgar', 'Vrigstad ♥', 'RAGGARE']);
  });

  it('prices the rust at the least a job can cost', () => {
    expect(shelfFor(PART_SLOTS.VINYL)!.options.find(o => o.id === VINYL_IDS.RUST)!.kr).toBe(REPAIR_MIN_KR);
  });
});

describe('paintLook', () => {
  it('lets a finish win over the paint, for any paint', () => {
    for (const paint of ['#aa0000', metallic, undefined]) {
      expect(paintLook(FINISH_IDS.MATT, paint)).toBe(PAINT_LOOKS.MATT);
      expect(paintLook(FINISH_IDS.METALLIC, paint)).toBe(PAINT_LOOKS.METALLIC);
      expect(paintLook(FINISH_IDS.PEARL, paint)).toBe(PAINT_LOOKS.PEARL);
    }
  });

  it('keeps a workshop metallic paint shining without a finish, and an ordinary one stock', () => {
    expect(paintLook(undefined, metallic)).toBe(PAINT_LOOKS.METALLIC);
    expect(paintLook(undefined, '#aa0000')).toBe(PAINT_LOOKS.STOCK);
    expect(paintLook(undefined, undefined)).toBe(PAINT_LOOKS.STOCK);
  });
});
