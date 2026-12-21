import { describe, expect, it } from 'vitest';
import { BuilderTab, LOOK_PARTS, LookBuilder } from '#game/look-builder';
import { type Appearance, AppearancePart, DEFAULT_APPEARANCE, Hair, Hat, parseAppearance } from '#game/sim/appearance';
import { Playable } from '#game/sim/playable';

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

  it('has only the look without a character to play, and no character to choose', () => {
    const { b } = builder();
    expect(b.tabs).toEqual([BuilderTab.LOOK]);
    expect(b.playingAs).toBeNull();
    b.setTab(BuilderTab.CHARACTERS);
    b.nextTab();
    expect(b.tab).toBe(BuilderTab.LOOK);
    b.choose(Playable.CONNY);
    expect(b.chosen).toBe(Playable.YOU);
  });

  it('opens on the characters, showing whom you play, and steps through them round the list', () => {
    const b = new LookBuilder({ look: DEFAULT_APPEARANCE, save: () => {}, playingAs: Playable.KAPAREN });
    expect(b.tabs).toEqual([BuilderTab.CHARACTERS, BuilderTab.LOOK]);
    expect(b.tab).toBe(BuilderTab.CHARACTERS);
    expect(b.chosen).toBe(Playable.KAPAREN);
    b.stepChosen(1);
    expect(b.chosen).toBe(Playable.YOU);
    b.stepChosen(-1);
    b.stepChosen(-1);
    expect(b.chosen).toBe(Playable.LILLEBROR);
    const v = b.version;
    b.choose(Playable.LILLEBROR);
    expect(b.version).toBe(v); // the same one changes nothing
    b.nextTab();
    expect(b.tab).toBe(BuilderTab.LOOK);
    b.nextTab();
    expect(b.tab).toBe(BuilderTab.CHARACTERS);
  });
});
