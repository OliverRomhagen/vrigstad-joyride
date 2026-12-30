// The character builder (#18): the part of your look you're changing and the look so far, as plain state. Its screen is
// look-builder-hud.ts; the camera frames you while it's open (render/camera-rig.ts), and render/look-body.ts dresses you.
// With ?lab=characters it also picks who you play as (#1872), in a Characters tab before Your look. As in the garage, a
// pick only shows on you: confirming on Characters keeps the look and plays the character, confirming on Your look only
// keeps the look (#2087), and closing any other way puts back both.
import { type Appearance, AppearancePart, PART_OPTIONS } from './sim/appearance';
import { PLAYABLES, Playable } from './sim/playable';

/** The builder's tabs: the premade characters, with ?lab=characters, and your own look. */
export const BuilderTab = { CHARACTERS: 'characters', LOOK: 'look' } as const;
export type BuilderTab = (typeof BuilderTab)[keyof typeof BuilderTab];

/** The parts in the order the builder lists them. */
export const LOOK_PARTS: readonly AppearancePart[] = Object.values(AppearancePart);

/**
 * A visit to the builder that changes only some parts, and may cost: the barber chair's haircut (salon.ts, #2924). Only
 * Your look shows, with only `parts` on its shelves.
 */
export interface LookSession {
  parts: readonly AppearancePart[];
  /** the confirm button's words */
  label: string;
  /** pays for keeping `to` over `from`; why it can't, or null once paid. Confirming waits for it */
  pay(from: Appearance, to: Appearance): string | null;
  /** the builder closed, with the look kept or not */
  closed(): void;
}

export interface LookBuilderDeps {
  look: Appearance; // the look saved last time
  save(look: Appearance): void; // on confirming, so closing the tab keeps it
  playingAs?: Playable | null; // who this page load plays as, with ?lab=characters; without it, null, and no Characters tab
}

/** Opens and closes the builder, and changes one part of the look at a time. */
export class LookBuilder {
  isOpen = false;
  part: AppearancePart = LOOK_PARTS[0];
  /** the look you try on: what you wear while the builder is open */
  look: Appearance;
  /** the look you keep: the one saved last time, or confirmed since */
  private saved: Appearance;
  /** Goes up on every change, so the screen and the character are redrawn only then. */
  version = 0;
  /** the tabs there are, in the order they show: only Your look without ?lab=characters */
  private readonly allTabs: readonly BuilderTab[];
  tab: BuilderTab;
  /** who this page load plays as, or null without ?lab=characters */
  readonly playingAs: Playable | null;
  /** the character the Characters tab shows, to play as: who you play as until you pick another */
  chosen: Playable;
  /** the visit open now that changes only some parts (a haircut), or null for the whole builder */
  session: LookSession | null = null;
  /** why the last confirm kept nothing (the haircut you can't pay for), until the look changes or the builder closes */
  refusal: string | null = null;
  private readonly g: LookBuilderDeps;

  constructor(g: LookBuilderDeps) {
    this.g = g;
    this.look = this.saved = g.look;
    this.playingAs = g.playingAs ?? null;
    this.chosen = this.playingAs ?? Playable.YOU;
    this.allTabs = this.playingAs ? [BuilderTab.CHARACTERS, BuilderTab.LOOK] : [BuilderTab.LOOK];
    this.tab = this.allTabs[0];
  }

  /** the tabs that show now: only Your look in a session */
  get tabs(): readonly BuilderTab[] {
    return this.session ? [BuilderTab.LOOK] : this.allTabs;
  }

  /** the parts on Your look's shelves, in order: a session's, or every one */
  get parts(): readonly AppearancePart[] {
    return this.session?.parts ?? LOOK_PARTS;
  }

  setTab(tab: BuilderTab) {
    if (!this.tabs.includes(tab) || tab === this.tab) return;
    this.tab = tab;
    this.version++;
  }

  /** The next tab (+1) or the one before (-1), round the list; nothing with only one. */
  stepTab(d: number) {
    const n = this.tabs.length;
    this.setTab(this.tabs[(this.tabs.indexOf(this.tab) + d + n) % n]);
  }

  /** Shows a character in the Characters tab; nothing without it. Playing them waits for confirm(), as the page loads again. */
  choose(who: Playable) {
    if (!this.playingAs || who === this.chosen) return;
    this.chosen = who;
    this.version++;
  }

  /** Who stands in the mirror: you on Your look, the character shown on Characters. */
  get inMirror(): Playable {
    return this.tab === BuilderTab.LOOK ? Playable.YOU : this.chosen;
  }

  /** The character confirming would play, or null when it's whom you play already. */
  get toPlay(): Playable | null {
    return this.playingAs && this.chosen !== this.playingAs ? this.chosen : null;
  }

  /** The character the confirm button plays: whom you chose on Characters; never on Your look, which keeps your look only
   * (#2087). Null when it plays no one. */
  get confirmPlays(): Playable | null {
    return this.tab === BuilderTab.CHARACTERS ? this.toPlay : null;
  }

  /** The confirm button's words on the tab you're on. */
  get confirmLabel(): string {
    const who = this.confirmPlays;
    if (who) return `${this.lookChanged() ? 'Save & play' : 'Play'} as ${PLAYABLES[who].name}`;
    return this.session?.label ?? 'Save look';
  }

  /** Whether confirming keeps a character picked on Characters: saving your look on Your look while one is picked keeps
   * the pick, for Characters' button to play (#2087); the page then leaves the builder open. */
  get saveKeepsPick(): boolean {
    return this.tab === BuilderTab.LOOK && this.toPlay !== null;
  }

  /** What the screen says after a save that kept the pick; null with no pick. */
  get keptPickLine(): string | null {
    return this.toPlay ? `Look saved. Play as ${PLAYABLES[this.toPlay].name} from Characters.` : null;
  }

  /** Whether the confirm button has anything to do: on Your look, a changed look; on Characters, a look or a character. */
  get canConfirm(): boolean {
    return this.tab === BuilderTab.LOOK ? this.lookChanged() : this.changed;
  }

  /** On Your look, while someone else is whom you play or chose: that the look shows only when you play as You. */
  get lookNote(): string | null {
    if (this.tab !== BuilderTab.LOOK) return null;
    const line = 'This is the look you have when you play as You.';
    if (this.playingAs && this.playingAs !== Playable.YOU)
      return `You play as ${PLAYABLES[this.playingAs].name} now. ${line}`;
    if (this.chosen !== Playable.YOU) return `You picked ${PLAYABLES[this.chosen].name}. ${line}`;
    return null;
  }

  /** Whether the look you try on differs from the one you keep: in one part when given, else in any. */
  lookChanged(part?: AppearancePart): boolean {
    return part ? this.look[part] !== this.saved[part] : LOOK_PARTS.some(p => this.look[p] !== this.saved[p]);
  }

  /** Whether there is anything to confirm or take back. */
  get changed(): boolean {
    return this.lookChanged() || this.toPlay !== null;
  }

  /** Whether Ångra has anything to take back on this tab: on Your look only the look, as its confirm button saves only the
   * look; on Characters the look and the pick. */
  get canUndo(): boolean {
    return this.tab === BuilderTab.LOOK ? this.lookChanged() : this.changed;
  }

  /** Ångra: takes back what canUndo names, so on Your look a character you picked stays picked. */
  undoTab() {
    if (!this.canUndo) return;
    if (this.tab !== BuilderTab.LOOK) return this.undo();
    this.look = this.saved;
    this.refusal = null;
    this.version++;
  }

  /** Takes every pick back off: the look you keep, and whom you play. */
  undo() {
    if (!this.changed) return;
    this.look = this.saved;
    this.chosen = this.playingAs ?? Playable.YOU;
    this.version++;
  }

  /** Keeps the look you try on, and gives the character to play (confirmPlays), or null; the page closes the builder and
   * plays them. */
  confirm(): Playable | null {
    const who = this.confirmPlays;
    this.refusal = null;
    if (this.lookChanged() && this.session) {
      const why = this.session.pay(this.saved, this.look);
      if (why) {
        this.refusal = why;
        this.version++;
        return null;
      }
    }
    if (this.lookChanged()) {
      this.saved = this.look;
      this.g.save(this.look);
      this.version++;
    }
    return who;
  }

  /** Opens the whole builder, or only a session's parts on Your look. */
  open(session: LookSession | null = null) {
    this.session = session;
    this.refusal = null;
    if (session) {
      this.tab = BuilderTab.LOOK;
      if (!session.parts.includes(this.part)) this.part = session.parts[0] ?? LOOK_PARTS[0];
    }
    this.isOpen = true;
    this.version++;
  }

  /** Closes, and takes back what wasn't confirmed, as leaving the garage takes the picks off the car. */
  close() {
    this.undo();
    this.isOpen = false;
    const session = this.session;
    this.session = null;
    this.refusal = null;
    this.version++;
    session?.closed();
  }

  /** The options of the part being changed. */
  options(): readonly string[] {
    return PART_OPTIONS[this.part];
  }

  /** Changes `part` next; nothing for one a session leaves out. */
  setPart(part: AppearancePart) {
    if (!this.parts.includes(part)) return;
    this.part = part;
    this.version++;
  }

  /** The next part (+1) or the one before (-1), round the list. */
  stepPart(d: number) {
    const parts = this.parts,
      n = parts.length;
    this.setPart(parts[(parts.indexOf(this.part) + d + n) % n]);
  }

  /** Tries on option `i` of the part being changed; nothing for an index it doesn't have. */
  pick(i: number) {
    const option = this.options()[i];
    if (option === undefined || option === this.look[this.part]) return;
    // the option comes from the part's own list, so the look stays one parseAppearance accepts
    this.look = { ...this.look, [this.part]: option } as Appearance;
    this.refusal = null;
    this.version++;
  }
}
