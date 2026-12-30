import { describe, expect, it } from 'vitest';
import { BuilderTab, LOOK_PARTS, LookBuilder, type LookSession } from '#game/look-builder';
import { type Appearance, AppearancePart, DEFAULT_APPEARANCE, Hair, Hat, parseAppearance } from '#game/sim/appearance';
import { Playable } from '#game/sim/playable';

function builder(playingAs: Playable | null = null) {
  const saved: Appearance[] = [];
  return { b: new LookBuilder({ look: DEFAULT_APPEARANCE, save: look => saved.push(look), playingAs }), saved };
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

  it('takes every pick back off on undo, as closing without confirming does', () => {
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

  it('takes back only the look on Your look’s Ångra, keeping a picked character; all of it on Characters’', () => {
    const b = new LookBuilder({ look: DEFAULT_APPEARANCE, save: () => {}, playingAs: Playable.YOU });
    b.choose(Playable.CONNY);
    b.setTab(BuilderTab.LOOK);
    expect(b.canUndo).toBe(false); // the pick alone isn't Your look's to take back
    b.setPart(AppearancePart.HAT);
    b.pick(b.options().indexOf(Hat.CAP));
    expect(b.canUndo).toBe(true);
    b.undoTab();
    expect(b.look).toBe(DEFAULT_APPEARANCE);
    expect(b.toPlay).toBe(Playable.CONNY);
    b.setTab(BuilderTab.CHARACTERS);
    expect(b.canUndo).toBe(true);
    b.undoTab();
    expect(b.toPlay).toBeNull();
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

  it('only saves the look on Your look, whoever is picked, and says the look waits for You (#2087)', () => {
    const saved: Appearance[] = [];
    const b = new LookBuilder({ look: DEFAULT_APPEARANCE, save: look => saved.push(look), playingAs: Playable.YOU });
    b.open();
    b.choose(Playable.KAPAREN);
    expect(b.confirmLabel).toBe('Play as Kaparen'); // the Characters tab keeps its button
    b.setTab(BuilderTab.LOOK);
    expect(b.confirmLabel).toBe('Save look');
    expect(b.canConfirm).toBe(false); // nothing to save yet, though a character is picked
    expect(b.lookNote).toBe('You picked Kaparen. This is the look you have when you play as You.');
    b.setPart(AppearancePart.HAT);
    b.pick(b.options().indexOf(Hat.CAP));
    expect(b.confirmLabel).toBe('Save look');
    expect(b.canConfirm).toBe(true);
    expect(b.saveKeepsPick).toBe(true);
    expect(b.keptPickLine).toBe('Look saved. Play as Kaparen from Characters.');
    expect(b.confirm()).toBeNull(); // saves, and plays no one
    expect(saved).toEqual([{ ...DEFAULT_APPEARANCE, hat: Hat.CAP }]);
    expect(b.chosen).toBe(Playable.KAPAREN); // the pick stays for Characters' button
    expect(b.toPlay).toBe(Playable.KAPAREN);
    expect(b.look).toEqual({ ...DEFAULT_APPEARANCE, hat: Hat.CAP });
    expect(b.canConfirm).toBe(false); // nothing more to save
    b.setTab(BuilderTab.CHARACTERS);
    expect(b.saveKeepsPick).toBe(false); // Characters plays them
    expect(b.confirmLabel).toBe('Play as Kaparen');
    expect(b.lookNote).toBeNull(); // only on Your look
  });

  it('saves the look on Your look with You picked, with no note; saves and plays on Characters', () => {
    const saved: Appearance[] = [];
    const b = new LookBuilder({ look: DEFAULT_APPEARANCE, save: look => saved.push(look), playingAs: Playable.YOU });
    b.open();
    b.setTab(BuilderTab.LOOK);
    expect(b.lookNote).toBeNull();
    b.setPart(AppearancePart.HAT);
    b.pick(b.options().indexOf(Hat.CAP));
    expect(b.confirmLabel).toBe('Save look');
    expect(b.saveKeepsPick).toBe(false); // no pick: saving closes the builder, as before
    expect(b.keptPickLine).toBeNull();
    b.setTab(BuilderTab.CHARACTERS);
    b.choose(Playable.CONNY);
    expect(b.confirmLabel).toBe('Save & play as Conny');
    expect(b.confirm()).toBe(Playable.CONNY);
    expect(saved).toEqual([{ ...DEFAULT_APPEARANCE, hat: Hat.CAP }]);
  });

  it('says on Your look whom you play when it is not You', () => {
    const b = new LookBuilder({ look: DEFAULT_APPEARANCE, save: () => {}, playingAs: Playable.KAPAREN });
    b.setTab(BuilderTab.LOOK);
    expect(b.lookNote).toBe('You play as Kaparen now. This is the look you have when you play as You.');
    b.setPart(AppearancePart.HAT);
    b.pick(b.options().indexOf(Hat.CAP));
    expect(b.confirmLabel).toBe('Save look');
    expect(b.confirm()).toBeNull();
  });
});

describe('LookBuilder sessions', () => {
  const session = (
    pay: (from: Appearance, to: Appearance) => string | null = () => null,
    more: Partial<LookSession> = {},
  ) => {
    const s = {
      parts: [AppearancePart.HAIR],
      label: () => 'Cut',
      pay,
      closed: (kept: boolean) => s.closings.push(kept),
      closings: [] as boolean[],
      ...more,
    };
    return s;
  };

  it('shows only the session parts, on Your look alone, with its own button', () => {
    const { b } = builder();
    b.open(session());
    expect(b.parts).toEqual([AppearancePart.HAIR]);
    expect(b.part).toBe(AppearancePart.HAIR);
    expect(b.tabs).toEqual([BuilderTab.LOOK]);
    expect(b.confirmLabel).toBe('Cut');
    b.stepPart(1);
    expect(b.part).toBe(AppearancePart.HAIR);
    b.setPart(AppearancePart.HAT);
    expect(b.part).toBe(AppearancePart.HAIR);
  });

  it('gives every part back once the session closes, and tells it', () => {
    const { b } = builder(),
      s = session();
    b.open(s);
    b.close();
    expect(s.closings).toEqual([false]);
    expect(b.parts).toBe(LOOK_PARTS);
    expect(b.confirmLabel).toBe('Save look');
  });

  it('keeps the look only once the session is paid', () => {
    const { b, saved } = builder();
    let why: string | null = 'no money';
    b.open(session(() => why));
    b.pick(b.options().indexOf(Hair.BALD));
    b.confirm();
    expect(saved).toEqual([]);
    expect(b.refusal).toBe('no money');
    expect(b.lookChanged()).toBe(true);
    why = null;
    b.confirm();
    expect(saved).toEqual([b.look]);
    expect(b.refusal).toBeNull();
  });

  it('asks the session nothing when the look is the same', () => {
    const { b, saved } = builder();
    let asked = 0;
    b.open(
      session(() => {
        asked++;
        return null;
      }),
    );
    b.confirm();
    expect(asked).toBe(0);
    expect(saved).toEqual([]);
  });

  it('tells the session whether a look was kept', () => {
    const { b } = builder(),
      s = session();
    b.open(s);
    b.pick(b.options().indexOf(Hair.BALD));
    b.confirm();
    b.close();
    expect(s.closings).toEqual([true]);
  });

  it('labels the button and bills by what changed', () => {
    const { b } = builder();
    b.open(
      session(() => null, {
        label: (from, to) => (from.hair === to.hair ? 'Same' : 'Cut'),
        bill: (from, to) => (from.hair === to.hair ? null : { what: 'Haircut', kr: 100, over: false }),
      }),
    );
    expect(b.confirmLabel).toBe('Same');
    expect(b.bill).toBeNull();
    b.pick(b.options().indexOf(Hair.BALD));
    expect(b.confirmLabel).toBe('Cut');
    expect(b.bill).toEqual({ what: 'Haircut', kr: 100, over: false });
  });

  it('shows the tabs a session asks for, of those the builder has, and opens on the one given', () => {
    const { b } = builder(Playable.YOU);
    b.open(
      session(() => null, { parts: LOOK_PARTS, tabs: [BuilderTab.CHARACTERS, BuilderTab.LOOK] }),
      BuilderTab.CHARACTERS,
    );
    expect(b.tabs).toEqual([BuilderTab.CHARACTERS, BuilderTab.LOOK]);
    expect(b.tab).toBe(BuilderTab.CHARACTERS);
    b.close();
    const { b: plain } = builder();
    plain.open(
      session(() => null, { tabs: [BuilderTab.CHARACTERS] }),
      BuilderTab.CHARACTERS,
    );
    expect(plain.tabs).toEqual([BuilderTab.LOOK]); // no Characters tab without ?lab=characters
    expect(plain.tab).toBe(BuilderTab.LOOK);
  });

  it('opens the whole builder on its own tab and part again after a session', () => {
    const { b } = builder(Playable.YOU);
    expect(b.tab).toBe(BuilderTab.CHARACTERS);
    b.open(session());
    expect(b.tab).toBe(BuilderTab.LOOK);
    b.close();
    expect(b.tab).toBe(BuilderTab.CHARACTERS);
    expect(b.part).toBe(LOOK_PARTS[0]);
  });

  it('redraws nothing for the part already being changed', () => {
    const { b } = builder();
    b.open(session());
    const v = b.version;
    b.setPart(AppearancePart.HAIR);
    b.stepPart(1);
    expect(b.version).toBe(v);
  });
});
