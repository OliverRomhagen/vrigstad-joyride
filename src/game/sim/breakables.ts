// The things in the village that break and come back (#3057): a bus shelter's glass panes first, later the kiosk's
// window, a house's or a car's. One record for all of them: which parts are broken, and when each comes back, by the
// game's clock. A part's id is its placement's id and its number (paneId), the same on every machine that builds the
// village from the same map, so a room's host can one day send the record to its guests as it stands. Plain data: the
// map of ids is all there is, and what a part looks like broken is its drawing's business.

/** a broken pane comes back this long after it broke (s, game time): out of sight a while, then the council's glazier */
export const PANE_BACK_S = 180;

/** The id of part `k` of the placement with id `placementId`: a shelter's pane k is `osm:node/123:k`. */
export const paneId = (placementId: string, k: number) => `${placementId}:${k}`;

export class Breakables {
  /** each broken part's id, and the game time it comes back (s, game.clockS) */
  readonly backAtById = new Map<string, number>();

  isBroken(id: string) {
    return this.backAtById.has(id);
  }

  /** Breaks part `id` at `nowS`, to come back `backInS` later. False when it is broken already: it stays so until then. */
  break(id: string, nowS: number, backInS = PANE_BACK_S) {
    if (this.backAtById.has(id)) return false;
    this.backAtById.set(id, nowS + backInS);
    return true;
  }

  /** Puts part `id` back at once. False when it wasn't broken. */
  mend(id: string) {
    return this.backAtById.delete(id);
  }

  /** Puts back every part whose time has come by `nowS`, and returns their ids in `out`, emptied first. */
  step(nowS: number, out: string[] = []) {
    out.length = 0;
    for (const [id, backAt] of this.backAtById)
      if (backAt <= nowS) {
        this.backAtById.delete(id);
        out.push(id);
      }
    return out;
  }
}
