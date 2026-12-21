// The character builder (#18): the part of your look you're changing and the look so far, as plain state. Its screen is
// look-builder-hud.ts; the camera frames you while it's open (render/camera-rig.ts), and render/look-body.ts dresses you.
// With ?lab=characters it also picks who you play as (#1872), in a Characters tab before Your look.
import { type Appearance, AppearancePart, PART_OPTIONS } from './sim/appearance';
import { PLAYABLE_ORDER, Playable } from './sim/playable';

/** The builder's tabs: the premade characters, with ?lab=characters, and your own look. */
export const BuilderTab = { CHARACTERS: 'characters', LOOK: 'look' } as const;
export type BuilderTab = (typeof BuilderTab)[keyof typeof BuilderTab];

/** The parts in the order the builder lists them. */
export const LOOK_PARTS: readonly AppearancePart[] = Object.values(AppearancePart);

export interface LookBuilderDeps {
  look: Appearance; // the look saved last time
  save(look: Appearance): void; // after every change, so closing the tab keeps it
  playingAs?: Playable | null; // who this page load plays as, with ?lab=characters; without it, null, and no Characters tab
}

/** Opens and closes the builder, and changes one part of the look at a time. */
export class LookBuilder {
  isOpen = false;
  part: AppearancePart = LOOK_PARTS[0];
  look: Appearance;
  /** Goes up on every change, so the screen and the character are redrawn only then. */
  version = 0;
  /** the tabs there are, in the order they show: only Your look without ?lab=characters */
  readonly tabs: readonly BuilderTab[];
  tab: BuilderTab;
  /** who this page load plays as, or null without ?lab=characters */
  readonly playingAs: Playable | null;
  /** the character the Characters tab shows, to play as: who you play as until you pick another */
  chosen: Playable;
  private readonly g: LookBuilderDeps;

  constructor(g: LookBuilderDeps) {
    this.g = g;
    this.look = g.look;
    this.playingAs = g.playingAs ?? null;
    this.chosen = this.playingAs ?? Playable.YOU;
    this.tabs = this.playingAs ? [BuilderTab.CHARACTERS, BuilderTab.LOOK] : [BuilderTab.LOOK];
    this.tab = this.tabs[0];
  }

  setTab(tab: BuilderTab) {
    if (!this.tabs.includes(tab) || tab === this.tab) return;
    this.tab = tab;
    this.version++;
  }

  /** The other tab, round the list; nothing with only one. */
  nextTab() {
    this.setTab(this.tabs[(this.tabs.indexOf(this.tab) + 1) % this.tabs.length]);
  }

  /** Shows a character in the Characters tab; nothing without it. Playing them is the page's: it loads again. */
  choose(who: Playable) {
    if (!this.playingAs || who === this.chosen) return;
    this.chosen = who;
    this.version++;
  }

  /** The next character (+1) or the one before (-1), round the list. */
  stepChosen(d: number) {
    const n = PLAYABLE_ORDER.length;
    this.choose(PLAYABLE_ORDER[(PLAYABLE_ORDER.indexOf(this.chosen) + d + n) % n]);
  }

  open() {
    this.isOpen = true;
    this.version++;
  }

  close() {
    this.isOpen = false;
    this.version++;
  }

  /** The options of the part being changed. */
  options(): readonly string[] {
    return PART_OPTIONS[this.part];
  }

  setPart(part: AppearancePart) {
    this.part = part;
    this.version++;
  }

  /** The next part (+1) or the one before (-1), round the list. */
  stepPart(d: number) {
    const n = LOOK_PARTS.length;
    this.setPart(LOOK_PARTS[(LOOK_PARTS.indexOf(this.part) + d + n) % n]);
  }

  /** Puts on option `i` of the part being changed; nothing for an index it doesn't have. */
  pick(i: number) {
    const option = this.options()[i];
    if (option === undefined || option === this.look[this.part]) return;
    // the option comes from the part's own list, so the look stays one parseAppearance accepts
    this.look = { ...this.look, [this.part]: option } as Appearance;
    this.g.save(this.look);
    this.version++;
  }

  /** The next option (+1) or the one before (-1) of the part being changed, round its list. */
  stepOption(d: number) {
    const options = this.options(),
      n = options.length;
    this.pick((options.indexOf(this.look[this.part]) + d + n) % n);
  }
}
