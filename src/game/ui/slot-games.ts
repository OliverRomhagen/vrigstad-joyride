// The games on Janne Vegas (#2999), in the order of their tiles on VÄLJ SPEL: each its id, its name printed on the tile,
// its session (which plays its sim module's rules on the machine's credit and stake) and its view. A new game is one
// more entry here, with its own sim module, session and view: blackjack (#3000) next.

import BanditView from './BanditView.svelte';
import { BanditPlay } from './bandit-play.svelte';
import type { SlotGameEntry, SlotGameSession } from './slot-machine.svelte';

/** The games' ids. */
const SlotGame = { BANDIT: 'bandit' } as const;
type SlotGame = (typeof SlotGame)[keyof typeof SlotGame];

// an entry with its own session type, listed beside the others: the machine only ever hands a view its own session
const entry = <S extends SlotGameSession>(e: SlotGameEntry<S> & { id: SlotGame }) => e as unknown as SlotGameEntry;

export const SLOT_GAMES: readonly SlotGameEntry[] = [
  entry({
    id: SlotGame.BANDIT,
    name: 'FRUKT',
    blurb: 'Enarmad bandit · Håll · Dubbla',
    start: cabinet => new BanditPlay(cabinet),
    view: BanditView,
  }),
];
