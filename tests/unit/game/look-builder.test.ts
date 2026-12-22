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

  it('tries an option on without saving it, and keeps it only on confirm', () => {
    const { b, saved } = builder();
    b.setPart(AppearancePart.HAIR);
    b.pick(b.options().indexOf(Hair.BALD));
    expect(b.look.hair).toBe(Hair.BALD);
    expect(DEFAULT_APPEARANCE.hair).toBe(Hair.SHORT);
    expect(saved).toEqual([]);
    expect(b.changed).toBe(true);
    expect(b.lookChanged(AppearancePart.HAIR)).toBe(true);
    expect(b.lookChanged(AppearancePart.HAT)).toBe(false);
    expect(b.confirm()).toBeNull(); // nobody to play: you play yourself
    expect(saved).toEqual([b.look]);
    expect(b.changed).toBe(false);
    expect(parseAppearance(JSON.parse(JSON.stringify(b.look)))).toEqual(b.look); // what it saves loads back the same
  });

  it('takes the picks back off on Ångra, and on closing without confirming', () => {
    const { b, saved } = builder();
    b.open();
    b.setPart(AppearancePart.HAT);
    b.pick(b.options().indexOf(Hat.CAP));
    b.undo();
    expect(b.look).toBe(DEFAULT_APPEARANCE);
    b.pick(b.options().indexOf(Hat.CAP));
    b.close();
    expect(b.look).toBe(DEFAULT_APPEARANCE);
    expect(saved).toEqual([]);
  });

  it('ignores an index the part has no option for, and picking what you already wear changes nothing', () => {
    const { b } = builder();
    b.setPart(AppearancePart.HAT);
    b.pick(8);
    b.pick(b.options().indexOf(Hat.NONE));
    expect(b.look).toBe(DEFAULT_APPEARANCE);
    expect(b.changed).toBe(false);
  });

  it('has only the look without a character to play, and no character to choose', () => {
    const { b } = builder();
    expect(b.tabs).toEqual([BuilderTab.LOOK]);
    expect(b.playingAs).toBeNull();
    b.setTab(BuilderTab.CHARACTERS);
    b.stepTab(1);
    expect(b.tab).toBe(BuilderTab.LOOK);
    b.choose(Playable.CONNY);
    expect(b.chosen).toBe(Playable.YOU);
    expect(b.toPlay).toBeNull();
  });

  it('opens on the characters, showing whom you play, and steps through the tabs round the list', () => {
    const b = new LookBuilder({ look: DEFAULT_APPEARANCE, save: () => {}, playingAs: Playable.KAPAREN });
    expect(b.tabs).toEqual([BuilderTab.CHARACTERS, BuilderTab.LOOK]);
    expect(b.tab).toBe(BuilderTab.CHARACTERS);
    expect(b.chosen).toBe(Playable.KAPAREN);
    expect(b.inMirror).toBe(Playable.KAPAREN);
    const v = b.version;
    b.choose(Playable.KAPAREN);
    expect(b.version).toBe(v); // the same one changes nothing
    b.stepTab(-1);
    expect(b.tab).toBe(BuilderTab.LOOK);
    expect(b.inMirror).toBe(Playable.YOU); // Your look shows you, in the look you build
    b.stepTab(1);
    expect(b.tab).toBe(BuilderTab.CHARACTERS);
  });

  it('plays the character you chose only on confirm, saving a changed look with it; closing keeps whom you play', () => {
    const saved: Appearance[] = [];
    const b = new LookBuilder({ look: DEFAULT_APPEARANCE, save: look => saved.push(look), playingAs: Playable.YOU });
    b.open();
    b.choose(Playable.CONNY);
    expect(b.inMirror).toBe(Playable.CONNY);
    expect(b.toPlay).toBe(Playable.CONNY);
    b.close();
    expect(b.chosen).toBe(Playable.YOU);
    expect(b.toPlay).toBeNull();
    b.open();
    b.choose(Playable.LILLEBROR);
    b.setPart(AppearancePart.HAT);
    b.pick(b.options().indexOf(Hat.CAP));
    expect(b.confirm()).toBe(Playable.LILLEBROR);
    expect(saved).toEqual([{ ...DEFAULT_APPEARANCE, hat: Hat.CAP }]);
  });
});
