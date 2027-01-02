// The pantmaskin at Hemköp, Torget 5: where it stands, what E offers there, and the `pant` command E runs. The rules of
// feeding it and paying out are sim/pant.ts's, the cans in the street sim/cans.ts's, and the machine's look
// render/can-meshes.ts's. No DOM here: the menu plate and the toasts come in as callbacks.

import { landmarkPoint, PANTMASKIN, TORGET_5 } from '#world/landmarks';
import type { Rnd } from '#world/random';
import { command, group } from './command-args';
import { type Command, type Commands, refuse } from './commands';
import { clockText } from './day-cycle';
import { fmtKr, type Wallet } from './economy';
import { INTERACTION_RANK, INTERACTION_REFUSAL, type Interaction, type Mark, MarkPurpose } from './interactions';
import { MenuKey } from './menu-key';
import { HEMKOP_HOURS, isOpenOn, nextOpening, type Weekday } from './opening-hours';
import type { MenuItem } from './pets';
import { TOMBURK } from './sim/cans';
import { countOf, type Inventory } from './sim/inventory';
import {
  donate,
  FeedResult,
  isFeeding,
  newPantRun,
  owedKr,
  PANT_CLUB,
  type PantRun,
  payOut,
  startFeeding,
  stepFeeding,
} from './sim/pant';
import type { Rideable } from './sim/riding';

/** how far (m) from the spot in front of the machine E reaches it */
const PANT_REACH_M = 1.3;
/** how far in front of the machine's face you stand to use it (m) */
const STAND_OUT_M = 0.55;
const MARK_ID = 'place:Pantmaskinen';

const middleU = (PANTMASKIN.u0 + PANTMASKIN.u1) / 2;
/** Where the machine stands, on its foot at the middle of its footprint, and the way its face looks (rad, a heading). */
export const PANT_MACHINE_AT = {
  ...landmarkPoint(TORGET_5, middleU, (PANTMASKIN.v0 + PANTMASKIN.v1) / 2),
  /** the house's own frame turned: the face looks along the frame's +v, out of the entrance's gable */
  turnRad: TORGET_5.angle,
};
/** Where you stand to use it, facing it (h as a heading). */
export const PANT_STAND_AT = {
  ...landmarkPoint(TORGET_5, middleU, PANTMASKIN.v1 + STAND_OUT_M),
  h: TORGET_5.angle, // a heading h faces (sin h, −cos h), and −v in the frame is (sin angle, −cos angle): the machine
};

/** The machine's menu on the menu plate: its kind, and the key of its middle button, the gift; the receipt is OK and the
 * last button NO, the plate's own (MenuKey) */
const PantMenu = { KIND: 'pant', DONATE: 'donate' } as const;

/** The names the pant commands run under: `pant` feeds the machine, and its two buttons at the end. */
export const PANT_COMMAND = { NAME: 'pant', RECEIPT: 'receipt', DONATE: 'donate' } as const;

/**
 * What is said at the machine: the machine in plain standard Swedish, as a machine is, and you in your own Småland
 * (each in ”quotes”); what is only told, such as money coming in, in English, as the rest of the game's toasts are.
 */
export const PANT_LINES = {
  /** the machine, as it spits a can back: one picked each time */
  spat: [
    '”Förpackningen kan inte identifieras.”',
    '”Förpackningen godkänns ej.”',
    '”Ta tillbaka förpackningen.”',
    '”Burken kunde inte läsas. Försök igen.”',
  ],
  /** you, now and then, at a can spat back */
  spatReply: "”Va ä dä för fel på'n, då?”",
  receipt: (kr: number) => '”Pantkvitto: ' + fmtKr(kr) + '.”',
  /** you, now and then, with the receipt in your hand */
  receiptReply: '”Dä ä la pengar, dä.”',
  paid: (kr: number) => '+' + fmtKr(kr),
  thanks: '”Tack för ditt bidrag till ' + PANT_CLUB + '.”',
  thanksReply: '”Dä blir la nya bollar te IF.”',
  given: (kr: number) => fmtKr(kr) + ' to ' + PANT_CLUB,
  noCans: '”Ja har ju inga burkar å panta.”',
  closed: (opens: string) => '”Stängt. Välkommen åter ' + opens + '.”',
  /** you, at a can your bag has no room for: the two by turns, by the spot */
  full: ['”Påsen ä full mä burkar. Dags å panta.”', '”Nu får dä inte plats en burk te. Dags å panta.”'],
  /** the machine's screen at the end, as the menu's title */
  screen: (cans: number, kr: number) =>
    '”' + cans + (cans === 1 ? ' burk' : ' burkar') + '. Att få: ' + fmtKr(kr) + '.”',
  /** the toast as a can goes in your bag: how many you carry now */
  picked: (n: number) => TOMBURK.name + ' (' + n + ')',
} as const;
/** how often you say something yourself at a can spat back, and at the receipt */
const REPLY_ODDS = 0.25;
const TOMORROW = { SAID: 'i morgon', SHOWN: 'tomorrow' } as const; // in what people say, and in the prompt

/** What the machine reads from the rest of the game. */
export interface PantmaskinDeps {
  game: { readonly ride: Rideable | null; readonly inventory: Inventory };
  player: { readonly x: number; readonly z: number };
  wallet: Wallet;
  /** the hour on the game's clock (hourOf) and the day of the week it falls on */
  now(): { readonly hour: number; readonly weekday: Weekday };
  /** the spit-back roll's own stream */
  rnd: Rnd;
  toast(msg: string, secs?: number): void;
  openMenu(kind: string, title: string, items: MenuItem[], pick: (k: string) => void, stay?: () => boolean): void;
  /** a can going down into the machine */
  clunk(): void;
  /** the cans in your bag changed: the bag screen follows */
  cansChanged(): void;
}

/** Hemköp's pantmaskin. */
export class Pantmaskin {
  private readonly g: PantmaskinDeps;
  readonly run: PantRun = newPantRun();
  private shownFed = 0;
  private shownText = '0';

  constructor(g: PantmaskinDeps) {
    this.g = g;
  }

  /** Whether Hemköp is open now, which the machine keeps the hours of. */
  get open(): boolean {
    const { hour, weekday } = this.g.now();
    return isOpenOn(HEMKOP_HOURS, weekday, hour);
  }

  /** When it opens next: `09:00`, or the hour after `tomorrow`, the word for it in the line's language. */
  private opensAt(tomorrow: string): string {
    const { hour, weekday } = this.g.now(),
      next = nextOpening(HEMKOP_HOURS, weekday, hour);
    if (!next) return '';
    return (next.inDays === 1 ? tomorrow + ' ' : '') + clockText(next.opensH);
  }

  /** What the machine's screen shows: the cans counted this go, or that it's shut. Asked every frame: a new text only when the count changes. */
  get screen(): string {
    if (!isFeeding(this.run) && this.run.fed === 0) return this.open ? '0' : '--';
    if (this.run.fed !== this.shownFed) {
      this.shownFed = this.run.fed;
      this.shownText = String(this.run.fed);
    }
    return this.shownText;
  }

  /** The ring in front of it, in the shop's colour and under the shop's tiokrona. */
  get marks(): Mark[] {
    return [{ id: MARK_ID, purpose: MarkPurpose.SHOP, x: PANT_STAND_AT.x, z: PANT_STAND_AT.z, radiusM: 0.8 }];
  }

  private near(): number | null {
    if (this.g.game.ride) return null;
    const d = Math.hypot(PANT_STAND_AT.x - this.g.player.x, PANT_STAND_AT.z - this.g.player.z);
    return d < PANT_REACH_M ? d : null;
  }

  /** E at the machine, at its rank. */
  get interaction(): Interaction {
    return {
      rank: INTERACTION_RANK.PANTMASKIN,
      reaches: true,
      offer: () => {
        const distM = this.near();
        if (distM === null) return null;
        const at = { mark: MARK_ID, distM };
        if (isFeeding(this.run))
          return { label: `Feeding cans · ${this.run.fed + this.run.spat} of ${this.startedWith}`, noKey: true, ...at };
        if (this.run.fed > 0)
          return { label: 'Take the receipt · ' + fmtKr(owedKr(this.run)), run: PANT_COMMAND.NAME, ...at };
        if (!this.open)
          return {
            label: 'Closed · opens ' + this.opensAt(TOMORROW.SHOWN),
            noKey: true,
            run: PANT_COMMAND.NAME,
            ...at,
          };
        const cans = countOf(this.g.game.inventory, TOMBURK.id);
        return cans > 0
          ? { label: `Return ${cans} ${cans === 1 ? 'can' : 'cans'}`, run: PANT_COMMAND.NAME, ...at }
          : { label: 'Pantmaskin · no cans to return', noKey: true, run: PANT_COMMAND.NAME, ...at };
      },
    };
  }

  private get startedWith() {
    return this.run.fed + this.run.spat + this.run.left;
  }

  /** Each step of the game's rules: the cans going in, one every FEED_S, and the receipt's choice once they're all in. */
  step(dt: number) {
    if (!isFeeding(this.run)) return;
    const done = stepFeeding(this.run, this.g.game.inventory, dt, this.g.rnd, r => {
      if (r === FeedResult.FED) this.g.clunk();
      else {
        const { spat, spatReply } = PANT_LINES,
          line = spat[Math.floor(this.g.rnd() * spat.length)]!;
        this.g.toast(this.g.rnd() < REPLY_ODDS ? line + '\n' + spatReply : line, 2.5);
      }
      this.g.cansChanged();
    });
    if (done && this.near() !== null) this.choose();
  }

  // the two buttons at the end, on the menu plate: the receipt, or the club; walking away leaves the sum on the machine
  private choose() {
    if (this.run.fed < 1) return;
    this.g.openMenu(
      PantMenu.KIND,
      PANT_LINES.screen(this.run.fed, owedKr(this.run)), // the game's own text: no markup to escape
      [
        [MenuKey.OK, 'Pantkvitto'],
        [PantMenu.DONATE, 'Skänk till ' + PANT_CLUB],
        [MenuKey.NO, 'Nä, inte nu'],
      ],
      k => {
        if (k === MenuKey.OK) this.receipt();
        else if (k === PantMenu.DONATE) this.donate();
      },
      () => this.near() !== null,
    );
  }

  private receipt(): string {
    const kr = payOut(this.run, this.g.wallet);
    const said =
      PANT_LINES.receipt(kr) +
      (this.g.rnd() < REPLY_ODDS ? '\n' + PANT_LINES.receiptReply : '') +
      '\n' +
      PANT_LINES.paid(kr);
    this.g.toast(said, 3);
    return said;
  }

  private donate(): string {
    const kr = donate(this.run);
    const said = PANT_LINES.thanks + '\n' + PANT_LINES.thanksReply + '\n' + PANT_LINES.given(kr);
    this.g.toast(said, 4);
    return said;
  }

  /** `pant`, and its `receipt` and `donate`: what E runs at the machine, and a typed line or a test the same. */
  registerCommands(commands: Pick<Commands, 'register'>) {
    const away = () =>
      this.near() === null
        ? refuse(INTERACTION_REFUSAL.NOT_IN_REACH, 'The pantmaskin is at Hemköp, by the door.')
        : null;
    const busy = () => (isFeeding(this.run) ? refuse(PantRefusal.BUSY, 'It is still taking your cans.') : null);
    // a button at the end: there must be cans fed to pay for
    const button = (help: string, press: () => string): Command =>
      command({
        help,
        access: 'player',
        args: [],
        run: () =>
          away() ??
          busy() ??
          (this.run.fed < 1 ? refuse(PantRefusal.NOTHING_FED, 'No cans fed: nothing to pay.') : press()),
      });
    commands.register(
      PANT_COMMAND.NAME,
      group({
        help: 'feed your empty cans into the pantmaskin at Hemköp',
        details: 'Feeds the cans in your bag one at a time, then asks for the receipt or a gift to the club.',
        examples: [
          PANT_COMMAND.NAME,
          `${PANT_COMMAND.NAME} ${PANT_COMMAND.RECEIPT}`,
          `${PANT_COMMAND.NAME} ${PANT_COMMAND.DONATE}`,
        ],
        access: 'player',
        subcommands: {
          [PANT_COMMAND.RECEIPT]: button('print the pantkvitto: the deposit into your wallet', () => this.receipt()),
          [PANT_COMMAND.DONATE]: button('give the deposit to ' + PANT_CLUB, () => this.donate()),
        },
        run: () => {
          const no = away() ?? busy();
          if (no) return no;
          if (this.run.fed > 0) {
            this.choose();
            return 'The receipt waits: ' + fmtKr(owedKr(this.run)) + '.';
          }
          if (!this.open) return refuse(PantRefusal.CLOSED, PANT_LINES.closed(this.opensAt(TOMORROW.SAID)));
          if (!startFeeding(this.run, this.g.game.inventory)) return refuse(PantRefusal.NO_CANS, PANT_LINES.noCans);
          return `Feeding ${this.run.left} ${this.run.left === 1 ? 'can' : 'cans'}.`;
        },
        args: [],
      }),
    );
  }
}

/** Why the machine said no. */
export const PantRefusal = {
  CLOSED: 'closed',
  NO_CANS: 'no-cans',
  BUSY: 'busy',
  NOTHING_FED: 'nothing-fed',
} as const;
