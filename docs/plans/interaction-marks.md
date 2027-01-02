# Interaction marks

Where something can be done in the village, a ring lies on the ground, and an icon floats over it that says what. The ring that lights up is the one E would act on now: the marks read the same list of offers as E and its prompt (`src/game/interactions.ts`, #534), so the three can't disagree. Decided on 2026-12-24 (#534, #2232).

## Colours: one meaning each

A colour says what a place is for, not which place it is. The minimap draws its places in the same colours (`MARK_COLOUR` in `src/game/interactions.ts`), with the icons' outlines: a house, a round coin and a square plate. Gateways aren't on the minimap yet.

| Purpose | Colour | Where | Icon |
|---|---|---|---|
| Hide (lie low, lose the stars) | green `#4fd27a` | every safehouse | a house |
| Shop (money changes hands) | gold `#f2c230` | the kiosk, the pantmaskin at Hemköp | a coin |
| Cars (sell, mend, buy) | rust `#d2692f` | Skroten | a number plate |
| Gateway (into a mode or an experiment) | violet `#9a5cff`, dashed | Hagabanan's start gate, Lillebror's RC stand | none: the dashed ring and whoever stands there say enough |
| Objective (where a job wants you) | cyan `#5ad1ff` | the night heist's exit (`?lab=heist`), while you carry the loot | a diamond |

The waypoint on the minimap and the full map is drawn in the objective's cyan. The only objective so far is at night, so its daytime look is still to be judged, by the first job that has one by day.

Violet is used nowhere else in the village, so a gateway reads as "somewhere else". The colours go through the game's tone mapping, which greys them, so a new one is picked by eye in the game, by day and at night, not from its hex.

## States

- **Far:** only the icon, which shows from any distance, turning once every 4.5 s and bobbing 0.1 m. The kiosk's coin goes while its front hatch is shut, its ring staying.
- **Near** (within 14 m, fading over the last 4): the ring, at 45% opacity (gateways 50%, since a dashed ring has less of itself to see and no icon).
- **Lit** (E would act here): the ring rises to 80%, a faint fill (12%) tints the ground inside it, the ring pulses once (6% wider over 220 ms), and the icon stops and turns to face you, so its shape reads and not only its colour. It lights in 150 ms and goes out in 100 ms: what leaves is quicker than what comes. It lights with the prompt, which is redrawn four times a second, so the two always agree.
- **Not answering** (the offer has no E, such as the kiosk shut): it lights only a little, with no fill and no pulse.
- **Less motion** (`prefers-reduced-motion: reduce`): nothing turns by itself, bobs, pulses or dashes round; an icon only faces you. The fades stay, since they don't move anything.

## Where two reaches overlap

The nearest spot wins, whatever the order of the list puts first: a spot's offer carries how far away it is (`Offer.distM`). The spot that has E keeps it until another is 0.3 m nearer, so standing on the edge between two doesn't make them flicker. A cat keeps its own rule against a place.

## Adding a mark

A new thing to interact with at a spot adds its offer to the list (docs/console.md, "Adding something E does") with `mark` set to its mark's id and `distM` to how far it is, and adds the mark itself (`Mark`: id, purpose, position, ring radius) to the list `MarkMeshes` is built with in `src/game/main.ts`. A mark that comes and goes, such as a job's objective, is added and taken away with `MarkMeshes.add` and `remove` (by its id) instead. A new purpose gets a row here first, with its colour and icon.

## Not marks

Skroten's ring on the workshop's lift is drawn in the cars colour but isn't a mark: it never lights, and the offers made on it (repair, upgrade) name no mark.

## Not decided yet

- The targeting ring at a person's feet (#1478) reuses the ring, but not yet its colours: who you target isn't a place's purpose.
