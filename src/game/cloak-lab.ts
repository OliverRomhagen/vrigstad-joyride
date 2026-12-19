// Armbandet's invisibility, in ?lab=powers with the bracelet worn at tier 2 or more (docs/plans/powers.md): Z, or the
// touch Cloak button, and nobody sees you for a few seconds. The police chase where you vanished; a meter under the hearts shows the next vanish filling.
// The rules are sim/cloak.ts; this wires them to the key, the model, the police and the meter.
import { MoveMeter } from './move-meter';
import type { Shimmer } from './render/shimmer';
import { newCloak, reappear, stepCloak, vanish } from './sim/cloak';

const BONE = '#d9d2bf'; // the bone white of Kaparen's skulls

/** What the bracelet's lab reads and calls. */
export interface CloakLabDeps {
  doc: Document;
  /** the hearts: the meter goes under them */
  hearts: HTMLElement;
  /** where you stand */
  player: { x: number; z: number };
  /** whether you're in a car or a house, where you're seen as anyone is, and your model is someone else's to show */
  readonly busy: boolean;
  /** shows or hides your model */
  show(visible: boolean): void;
  /** the tell while you're unseen: a faint copy of you, so you can still be found */
  shimmer: Pick<Shimmer, 'update'>;
  /** the police chase what stands at `at` for `seconds`, instead of you (Wanted.fool) */
  fool(at: { x: number; z: number }, seconds: number): void;
  /** the police see you again, at once (Wanted.unfool) */
  unfool(): void;
  /** your wanted level: police that come while you're unseen go for where you vanished too */
  readonly stars: number;
  /** whether the next vanish comes back twice as fast: the bracelet's top tier */
  readonly quick: boolean;
}

/** Your invisibility, as the page sees it. */
export class CloakLab {
  readonly state = newCloak();
  private readonly meter: MoveMeter;
  private drawnS = -1;
  private hidden = false;
  /** where you vanished, and whether the police were told to chase it */
  private readonly spot = { x: 0, z: 0 };
  private fooled = false;

  constructor(private readonly g: CloakLabDeps) {
    this.meter = new MoveMeter(g.doc, g.hearts, 'Cloak', BONE);
  }

  /** Z or the Cloak button: vanish, on foot, once the meter is full. */
  vanish = () => {
    if (this.g.busy || !vanish(this.state)) return;
    this.spot.x = this.g.player.x;
    this.spot.z = this.g.player.z;
    this.fooled = false;
    this.hidden = true;
    this.g.show(false);
  };

  /** Each frame, at `nowS`, the game's time as drawn: the time unseen and the meter, which stand still while paused. */
  draw(nowS: number) {
    const dt = this.drawnS < 0 ? 0 : Math.max(0, nowS - this.drawnS);
    this.drawnS = nowS;
    if (this.g.busy && this.state.invisibleS > 0) {
      reappear(this.state); // in a car or a house you're seen; what shows your model there is theirs
      if (this.fooled) this.g.unfool();
    }
    stepCloak(this.state, dt, this.g.quick);
    // the police, now or once they come, chase where you vanished for the time you're still unseen. Stars gone (a
    // bust, an escape) take the fooling with them (Wanted.resetStars), so a new star in the same vanish is fooled again
    if (this.g.stars <= 0) this.fooled = false;
    if (this.state.invisibleS > 0 && !this.fooled && this.g.stars > 0) {
      this.g.fool(this.spot, this.state.invisibleS);
      this.fooled = true;
    }
    if (this.hidden && this.state.invisibleS <= 0) {
      this.hidden = false;
      if (!this.g.busy) this.g.show(true);
    }
    // what else shows your model (the weapons lab's scope, a respawn) doesn't know you're unseen: hidden again here
    if (this.hidden && !this.g.busy) this.g.show(false);
    this.g.shimmer.update(this.hidden, dt);
    this.meter.show(this.state.charge, this.g.busy); // in a car or a house the bracelet waits: no meter (#1656)
  }

  /** For the test hook: whether you're unseen, the next vanish's charge, and how many vanishes. */
  get report() {
    const s = this.state;
    return { invisible: s.invisibleS > 0, charge: s.charge, vanishes: s.vanishes };
  }
}
