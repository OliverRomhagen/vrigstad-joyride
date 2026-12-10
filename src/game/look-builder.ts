// The character builder (#18): the part of your look you're changing and the look so far, as plain state. Its screen is
// look-builder-hud.ts; the camera frames you while it's open (render/camera-rig.ts), and render/look-body.ts dresses you.
import { type Appearance, AppearancePart, PART_OPTIONS } from './sim/appearance';

/** The parts in the order the builder lists them. */
export const LOOK_PARTS: readonly AppearancePart[] = Object.values(AppearancePart);

export interface LookBuilderDeps {
  look: Appearance; // the look saved last time
  save(look: Appearance): void; // after every change, so closing the tab keeps it
}

/** Opens and closes the builder, and changes one part of the look at a time. */
export class LookBuilder {
  isOpen = false;
  part: AppearancePart = LOOK_PARTS[0];
  look: Appearance;
  /** Goes up on every change, so the screen and the character are redrawn only then. */
  version = 0;
  private readonly g: LookBuilderDeps;

  constructor(g: LookBuilderDeps) {
    this.g = g;
    this.look = g.look;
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
