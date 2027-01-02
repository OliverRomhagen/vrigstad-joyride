// The things in the village that break and come back (#3057): a bus shelter's glass panes first, later the kiosk's
// window, a house's or a car's. One record for all of them: which parts are broken, and when each broke, by the game's
// clock. A part's id is its placement's id and its number (paneId), the same on every machine that builds the village
// from the same map, so a room's host can one day send the record to its guests as it stands. Plain data: the map of
// ids is all there is. When a part is due back, and whether it may come back now (out of the player's sight, as a
// knocked prop goes back on its stand), is its mender's to say (Glass.step), and what it looks like broken is its
// drawing's business.

/** The id of part `k` of the placement with id `placementId`: a shelter's pane k is `osm:node/123:k`. */
export const paneId = (placementId: string, k: number) => `${placementId}:${k}`;

export class Breakables {
  /** each broken part's id, and the game time it broke (s, game.clockS) */
  readonly brokeAtById = new Map<string, number>();

  isBroken(id: string) {
    return this.brokeAtById.has(id);
  }

  /** Breaks part `id` at `nowS`. False when it is broken already: it stays so, from when it first broke. */
  break(id: string, nowS: number) {
    if (this.brokeAtById.has(id)) return false;
    this.brokeAtById.set(id, nowS);
    return true;
  }

  /** Puts part `id` back at once. False when it wasn't broken. */
  mend(id: string) {
    return this.brokeAtById.delete(id);
  }

  /**
   * Puts back every part broken `backAfterS` or more before `nowS` that `mayMend` lets go back now, and returns their
   * ids in `out`, emptied first. One it doesn't let stays broken, to be asked again at the next call.
   */
  step(nowS: number, backAfterS: number, mayMend: (id: string) => boolean, out: string[] = []) {
    out.length = 0;
    for (const [id, brokeAt] of this.brokeAtById)
      if (brokeAt + backAfterS <= nowS && mayMend(id)) {
        this.brokeAtById.delete(id);
        out.push(id);
      }
    return out;
  }
}
