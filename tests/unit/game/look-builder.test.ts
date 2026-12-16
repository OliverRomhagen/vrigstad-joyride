import { describe, expect, it } from 'vitest';
import { LOOK_PARTS, LookBuilder } from '#game/look-builder';
import { type Appearance, AppearancePart, DEFAULT_APPEARANCE, Hair, Hat, parseAppearance } from '#game/sim/appearance';

function builder() {
  const saved: Appearance[] = [];
  return { b: new LookBuilder({ look: DEFAULT_APPEARANCE, save: look => saved.push(look) }), saved };
}

describe('LookBuilder', () => {
  it('opens and closes, counting each change', () => {
    const { b } = builder();
    b.open();
    expect(b.isOpen).toBe(true);
    const v = b.version;
    b.close();
    expect(b.isOpen).toBe(false);
    expect(b.version).toBeGreaterThan(v);
  });

  it('steps through the parts round the list both ways', () => {
    const { b } = builder();
    expect(b.part).toBe(LOOK_PARTS[0]);
    b.stepPart(-1);
    expect(b.part).toBe(LOOK_PARTS[LOOK_PARTS.length - 1]);
    b.stepPart(1);
    b.stepPart(1);
    expect(b.part).toBe(LOOK_PARTS[1]);
  });

  it('picks an option of the part being changed, saves the new look and leaves the old one as it was', () => {
    const { b, saved } = builder();
    b.setPart(AppearancePart.HAIR);
    b.pick(b.options().indexOf(Hair.BALD));
    expect(b.look.hair).toBe(Hair.BALD);
    expect(DEFAULT_APPEARANCE.hair).toBe(Hair.SHORT);
    expect(saved).toEqual([b.look]);
    expect(parseAppearance(JSON.parse(JSON.stringify(b.look)))).toEqual(b.look); // what it saves loads back the same
  });

  it('ignores an index the part has no option for, and picking what you already wear saves nothing', () => {
    const { b, saved } = builder();
    b.setPart(AppearancePart.HAT);
    b.pick(8);
    b.pick(b.options().indexOf(Hat.NONE));
    expect(b.look).toBe(DEFAULT_APPEARANCE);
    expect(saved).toEqual([]);
  });

  it('steps through the options round the list', () => {
    const { b } = builder();
    b.setPart(AppearancePart.HAT);
    b.stepOption(1);
    expect(b.look.hat).toBe(Hat.CAP);
    b.stepOption(1);
    expect(b.look.hat).toBe(Hat.NONE);
  });
});
