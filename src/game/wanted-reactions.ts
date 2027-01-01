// What the game shows when the wanted level changes (#367): the stars on the HUD and the star's toast, and the Gripen!
// card, each with the police radio's line. They listen to the events the rules raise (sim/events.ts), so the police
// (police.ts) and getting caught (actions.ts) keep only their rules: who is wanted, the fine, where you are put.
import type { PointXZ } from '#world/buildings';
import { fmtKr } from './economy';
import { EventOrigin, type GameEvents } from './sim/events';
import { RadioEvent, withRadio } from './sim/police-radio';
import { toastSecs } from './sim/toast-secs';

/** What the reactions show things with. */
export interface WantedReactionsDeps {
  drawStars(): void; // the HUD reads the stars and redraws them
  toast(msg: string): void;
  titleCard(title: string, msg: string, secs?: number): void; // secs: how long it stays on screen, else TITLE_CARD_S
  /** the police radio's line for this moment (sim/police-radio.ts), naming the street at `at`, else where you are */
  radio(e: RadioEvent, at?: PointXZ): string;
}

/** Listens for the wanted level's events; the function it returns stops listening. */
export function reactToWanted(events: Pick<GameEvents, 'on'>, g: WantedReactionsDeps): () => void {
  const offs = [
    // your own stars and toast: a friend's star, once the room sends them (#1305), isn't yours to draw
    events.on('star-added', ({ why, radio }, origin) => {
      if (origin !== EventOrigin.LOCAL) return;
      g.drawStars();
      if (why) g.toast(withRadio(why, g.radio(radio)));
    }),
    events.on('caught', ({ fineKr, x, z }, origin) => {
      if (origin !== EventOrigin.LOCAL) return;
      const said = g.radio(RadioEvent.CAUGHT, { x, z }); // the street you were caught on, not Torget's, where you are now
      const msg = withRadio(
        'Busted. The police ' + (fineKr ? 'fine you ' + fmtKr(fineKr) + ' and ' : '') + 'drop you off at Torget.',
        said,
      );
      g.titleCard('Gripen!', msg, said ? toastSecs(msg) : undefined); // a radio line makes the card long: it stays on screen long enough to read, as a toast does, though you move again after TITLE_CARD_S
    }),
  ];
  return () => {
    for (const off of offs) off();
  };
}
