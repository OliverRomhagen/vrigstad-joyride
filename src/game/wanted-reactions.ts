// What the game shows when the wanted level changes (#367): the stars on the HUD and the star's toast, and the Gripen!
// card, each with the police radio's line. They listen to the events the rules raise (sim/events.ts), so the police
// (police.ts) and getting caught (actions.ts) keep only their rules: who is wanted, the fine, where you are put.
import type { PointXZ } from '#world/buildings';
import { fmtKr } from './economy';
import { EventOrigin, type GameEvents, type StarAdded } from './sim/events';
import { RadioEvent, withRadio } from './sim/police-radio';
import { toastSecs } from './sim/toast-secs';

/** A friend in the room got caught (their names aren't in the room yet): the radio's line after it names the street. */
const FRIEND_CAUGHT = 'A friend got caught.';

/** What the reactions show things with. */
export interface WantedReactionsDeps {
  drawStars(): void; // the HUD reads the stars and redraws them
  toast(msg: string): void;
  /** how many toasts have replaced the HUD's plate at once so far, from anywhere, not those held to wait their turn (Hud.toastsShownAtOnce) */
  toastsShownAtOnce(): number;
  titleCard(title: string, msg: string, secs?: number): void; // secs: how long it stays on screen, else TITLE_CARD_S
  /** the police radio's line for this moment (sim/police-radio.ts), naming the street at `at`, else where you are */
  radio(e: RadioEvent, at?: PointXZ): string;
}

/** What reactToWanted returns: `raising`, for the police to raise their stars through, and `off` to stop listening. */
export interface WantedReactions {
  /** raises an event on the bus, noting for a star how many toasts were up when it was raised */
  readonly raising: Pick<GameEvents, 'emit'>;
  off(): void;
}

/** Listens for the wanted level's events. */
export function reactToWanted(events: Pick<GameEvents, 'on' | 'emit'>, g: WantedReactionsDeps): WantedReactions {
  // The star's toast shows once its step is over, but the rules toast at once: a toast raised after the star in its step,
  // such as the wreck line when ramming a police car wrecks you, would be covered by it. So the star's toast gives way
  // to another module's toast shown after the star, as it did when the star toasted at once; a later star's toast
  // still replaces an earlier star's. A toast held to wait its turn covers nothing, so it isn't counted (Hud.toast).
  let ownToasts = 0; // the star toasts shown at once here
  const othersToasts = () => g.toastsShownAtOnce() - ownToasts,
    othersAtStar = new WeakMap<StarAdded, number>(); // othersToasts() when each star was raised, by its payload
  const raising: Pick<GameEvents, 'emit'> = {
    emit(name, payload) {
      if (name === 'star-added') othersAtStar.set(payload as StarAdded, othersToasts());
      events.emit(name, payload);
    },
  };
  const offs = [
    // your own stars and toast: a friend's star, which the room sends (net/room-events.ts), isn't yours to draw, and
    // doesn't reach a listener that doesn't ask for peers' events
    events.on('star-added', star => {
      const { why, radio } = star,
        others = othersAtStar.get(star); // none for a star raised straight on the bus: nothing to give way to
      g.drawStars();
      if (!why || (others !== undefined && othersToasts() !== others)) return;
      const before = g.toastsShownAtOnce();
      g.toast(withRadio(why, g.radio(radio)));
      ownToasts += g.toastsShownAtOnce() - before; // none when it was held to wait its turn
    }),
    events.on(
      'caught',
      ({ fineKr, x, z }, origin) => {
        // a friend's Gripen!, from the room (net/room-events.ts): a line, not the card, which holds you still
        if (origin !== EventOrigin.LOCAL)
          return g.toast(withRadio(FRIEND_CAUGHT, g.radio(RadioEvent.CAUGHT, { x, z })));
        const said = g.radio(RadioEvent.CAUGHT, { x, z }); // the street you were caught on, not Torget's, where you are now
        const msg = withRadio(
          'Busted. The police ' + (fineKr ? 'fine you ' + fmtKr(fineKr) + ' and ' : '') + 'drop you off at Torget.',
          said,
        );
        g.titleCard('Gripen!', msg, said ? toastSecs(msg) : undefined); // a radio line makes the card long: it stays on screen long enough to read, as a toast does, though you move again after TITLE_CARD_S
      },
      { peers: true }, // a friend's Gripen! is a line of its own
    ),
  ];
  return {
    raising,
    off: () => {
      for (const off of offs) off();
    },
  };
}
