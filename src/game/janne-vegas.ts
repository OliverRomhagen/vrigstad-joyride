// The two Janne Vegas gaming machines on the pizzeria's back wall (#2999): what E offers at them and the `janne-vegas`
// command E runs, which opens the machine's screen (ui/slot-machine.svelte.ts). Where they stand is world/pizzeria.ts's,
// their look render/pizzeria.ts's, and the games on them are the screen's. No DOM here: the screen comes in as a callback.
import { pizzeriaPoint, SLOTS_A_FRONT, SLOTS_B_FRONT } from '#world/pizzeria';
import { choice, command, optional } from './command-args';
import { type Commands, type Outcome, refuse } from './commands';
import { clockText } from './day-cycle';
import { fmtKr, SLOT_COIN_KR, type Wallet } from './economy';
import { INTERACTION_RANK, INTERACTION_REFUSAL, type Interaction } from './interactions';
import { PIZZERIA_HOURS } from './opening-hours';

/** The two machines, by the letter the command takes: A by the palm, B by the arcade cabinet. */
const SlotMachineId = { A: 'a', B: 'b' } as const;
type SlotMachineId = (typeof SlotMachineId)[keyof typeof SlotMachineId];

/** The command E runs at a machine: `janne-vegas a`, or the nearer one in reach with no letter. */
const JANNE_VEGAS_COMMAND = 'janne-vegas';

/** how far from the spot in front of a machine E reaches it (m): the two spots are 0.7 m apart, so both can be */
const SLOTS_REACH_M = 1.0;

/** Where you stand to play each machine, in the room's frame. */
const FRONTS: Record<SlotMachineId, { readonly u: number; readonly v: number }> = {
  [SlotMachineId.A]: SLOTS_A_FRONT,
  [SlotMachineId.B]: SLOTS_B_FRONT,
};

/** Why a machine didn't open, beside not being in reach. */
const SlotsRefusal = {
  /** Start isn't pressed yet: E does nothing then, but a typed `janne-vegas` gets here */
  NOT_STARTED: 'not-started',
  /** knocked flat: E skips the machines then, but a typed `janne-vegas` gets here */
  KNOCKED_DOWN: 'knocked-down',
  /** outside PIZZERIA_HOURS: the machines are off with the lamps */
  SHUT: 'shut',
  /** less than a coin in your wallet */
  BROKE: 'broke',
} as const;

const SHUT_LINE = `Janne Vegas is switched off: Nya Gondola is open ${clockText(PIZZERIA_HOURS.opensH)} to ${clockText(PIZZERIA_HOURS.closesH)}.`;
/** what the machine says to an empty wallet */
const SLOTS_BROKE_LINE = `Janne Vegas takes ${fmtKr(SLOT_COIN_KR)} at a time, and you have less.`;

/** What the machines read from the rest of the game. */
export interface JanneVegasDeps {
  game: { readonly ride: object | null; readonly started: boolean }; // nobody plays from a car or a saddle
  /** the pizzeria keeps its hours now (PIZZERIA_HOURS) */
  readonly isOpen: boolean;
  /** knocked flat on foot (sim/knockdown.ts) */
  readonly knockedDown: boolean;
  player: { readonly x: number; readonly z: number };
  wallet: Readonly<Wallet>;
  /** a screen is open over the game already */
  readonly screenOpen: boolean;
  /** opens the machine's screen; false when it couldn't */
  open(id: SlotMachineId): boolean;
}

/** The two machines: E at either opens its screen. */
export class JanneVegas {
  private readonly g: JanneVegasDeps;
  private readonly spots: { id: SlotMachineId; x: number; z: number }[];

  constructor(g: JanneVegasDeps) {
    this.g = g;
    this.spots = Object.values(SlotMachineId).map(id => ({ id, ...pizzeriaPoint(FRONTS[id].u, FRONTS[id].v) }));
  }

  // the machine in reach, nearest first, with how far it is (m); none from a ride
  private nearest(only?: SlotMachineId): { id: SlotMachineId; distM: number } | null {
    if (this.g.game.ride) return null;
    let best: { id: SlotMachineId; distM: number } | null = null;
    for (const s of this.spots) {
      if (only && s.id !== only) continue;
      const distM = Math.hypot(s.x - this.g.player.x, s.z - this.g.player.z);
      if (distM < SLOTS_REACH_M && (!best || distM < best.distM)) best = { id: s.id, distM };
    }
    return best;
  }

  /** E at a machine, at its rank: the nearer one. */
  get interaction(): Interaction {
    return {
      rank: INTERACTION_RANK.SLOT_MACHINE,
      reaches: true,
      offer: () => {
        const near = this.nearest();
        return near && { label: 'Play Janne Vegas', run: `${JANNE_VEGAS_COMMAND} ${near.id}`, distM: near.distM };
      },
    };
  }

  private play(only?: SlotMachineId): Outcome | string {
    const g = this.g;
    if (!g.game.started) return refuse(SlotsRefusal.NOT_STARTED, 'Press Start first.');
    if (g.knockedDown) return refuse(SlotsRefusal.KNOCKED_DOWN, 'Get up first.');
    if (g.game.ride)
      return refuse(INTERACTION_REFUSAL.ALREADY_DRIVING, 'Get off first: Janne Vegas is played on foot.');
    const near = this.nearest(only);
    if (!near)
      return refuse(INTERACTION_REFUSAL.NOT_IN_REACH, 'The Janne Vegas machines are in Nya Gondola, by the main road.');
    if (!g.isOpen) return refuse(SlotsRefusal.SHUT, SHUT_LINE);
    if (g.wallet.kr < SLOT_COIN_KR) return refuse(SlotsRefusal.BROKE, SLOTS_BROKE_LINE);
    if (g.screenOpen || !g.open(near.id)) return refuse(INTERACTION_REFUSAL.MENU_OPEN, 'Close what is open first.');
    return 'You step up to Janne Vegas.';
  }

  registerCommands(commands: Pick<Commands, 'register'>) {
    commands.register(
      JANNE_VEGAS_COMMAND,
      command({
        help: 'play Janne Vegas, the gaming machine in Nya Gondola',
        details: `Opens the machine in reach (a by the palm, b beside it), or the nearer one. Put money in ${fmtKr(SLOT_COIN_KR)} at a time; leaving pays back all your credit.`,
        examples: [JANNE_VEGAS_COMMAND, `${JANNE_VEGAS_COMMAND} ${SlotMachineId.B}`],
        access: 'player',
        args: [optional(choice('machine', Object.values(SlotMachineId)))],
        run: ({ machine }) => this.play(machine),
      }),
    );
  }
}
