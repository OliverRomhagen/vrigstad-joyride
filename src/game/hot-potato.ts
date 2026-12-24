// Het potatis, the kiosk's second game: a bomb goes round the village folk until its secret fuse runs out, and whoever holds it then is out. The last one left wins.
// The others walk up and stand round the kiosk (render/potato-players.ts). main.ts passes in the rolls, the toasts, the wallet and the win effects. No three.js or DOM here.
import { type Commands, refuse } from './commands';
import { brokeLine, earn, fmtKr, pay, type Wallet } from './economy';
import type { Tunables } from './sim/tunables';

/** The players; index 0 is you. Fictional names, in the village's own voices. */
export const POTATO_NAMES = ['Du', 'Birgitta', 'Gunnar', 'Lasse', 'Ingrid'] as const;

/** The round's numbers, in the tunables registry as `potato.*` (registerPotatoTunables below), so a mode can set its own
 * rules: these are the defaults, in kronor and seconds. Each one's unit, range and meaning are only there; the comments
 * here keep the reasons. */
export const POTATO = {
  FEE_KR: 20,
  // the pot: everyone's fee, so a round is fair when you win 1 in 5
  PRIZE_KR: 100,
  // each round's fuse is secret: it's this long, drawn between the two
  FUSE_MIN_S: 6,
  FUSE_MAX_S: 14,
  // how long a village player keeps it before passing it on
  VILLAGE_HOLD_MIN_S: 1.5,
  VILLAGE_HOLD_MAX_S: 4,
  // You pick who gets it the moment it reaches you, and it flies when this runs out: a village player's average hold, so
  // you're as long at risk as they are and a round is fair (a simulation of 20,000 rounds: 20 % wins picking within the
  // hold, 14 % picking 1 s after it), however quick your fingers. Passing the moment you pick won 4 rounds in 5, and 3 in
  // 4 for someone mashing the key even against village players holding it 0.4–1.2 s.
  YOUR_HOLD_S: 2.75,
  // the village players walk in from round the square before the first pass (render/potato-players.ts): nothing ticks
  // until they're there
  GATHER_S: 3,
};

/** Why `potato` in the console didn't start a round. */
export const POTATO_REFUSAL = {
  NOT_AT_KIOSK: 'not-at-kiosk',
  RUNNING: 'round-running',
  BROKE: 'broke',
} as const;

const PASS_LINES = ['Här, ta dä!', 'Fy, dä ä varmt!', 'Ta dä, va snäll.', 'Nä, dä ä din!', 'Här kommer dä!'];

/** Adds het potatis's numbers to the registry, as `potato.*`. */
export function registerPotatoTunables(t: Tunables): void {
  t.addFields('potato', POTATO, {
    FEE_KR: { name: 'fee', unit: 'kr', min: 0, max: 500, help: 'what a round costs at the kiosk' },
    PRIZE_KR: { name: 'prize', unit: 'kr', min: 0, max: 5000, help: 'what the last one left wins' },
    FUSE_MIN_S: {
      name: 'fuse-min',
      unit: 's',
      min: 1,
      max: 60,
      help: 'the shortest secret fuse a round draws; above fuse-max, every fuse is this long',
    },
    FUSE_MAX_S: { name: 'fuse-max', unit: 's', min: 1, max: 60, help: 'the longest secret fuse a round draws' },
    VILLAGE_HOLD_MIN_S: {
      name: 'village-hold-min',
      unit: 's',
      min: 0.1,
      max: 10,
      help: 'the shortest a village player keeps it',
    },
    VILLAGE_HOLD_MAX_S: {
      name: 'village-hold-max',
      unit: 's',
      min: 0.1,
      max: 10,
      help: 'the longest a village player keeps it',
    },
    YOUR_HOLD_S: {
      name: 'your-hold',
      unit: 's',
      min: 0,
      max: 10,
      help: 'how long after it reaches you your pass flies; 0 passes the moment you pick. Keep it well under fuse-min, or every potato you get goes off in your hands',
    },
    GATHER_S: {
      name: 'gather',
      unit: 's',
      min: 0,
      max: 30,
      help: 'how long the others take to walk up before the first pass',
    },
  });
}

/** What a round reads from the rest of the game. */
export interface HotPotatoDeps {
  random(): number; // the round's own seeded stream
  toast(msg: string, secs?: number, cls?: string): void;
  holdsIt(): void; // the potato has reached you: main opens the menu to pick who gets it
  atKiosk(): boolean; // you're still at the kiosk; leaving it (or driving off) loses the round
  toKiosk(): boolean; // takes you to the kiosk on foot, out of any car, for `potato` in the console; false when it can't
  wallet: Wallet;
  celebrate(kr: number): void; // a win's effects
  draw(): void; // the round's plate: called whenever who holds it, who is in or who you aim at changes, and when it ends
}

/** One round of het potatis. Not running until start(). */
export class HotPotato {
  playing = false;
  holder = -1; // index into POTATO_NAMES; only means something while playing
  fuse = 0; // s until the bomb goes off, secret
  gather = 0; // s until the others have walked up and the first pass; nobody holds it until then
  hold = 0; // s until the village player holding it passes it on, or until your pass flies
  aimedAt = -1; // who you picked to get it, while you hold it and your pass hasn't flown yet; -1 for nobody yet
  aliveByPlayer: boolean[] = [];
  private readonly g: HotPotatoDeps;

  constructor(g: HotPotatoDeps) {
    this.g = g;
  }

  /** You hold the potato now, so the pass menu should be up until you pick. */
  get holding(): boolean {
    return this.playing && this.holder === 0;
  }

  /** Pays for a round and starts it, unless one is running. */
  start(): boolean {
    if (this.playing) {
      this.g.toast('Potatisen ä redan igång!', 2);
      return false;
    }
    if (!pay(this.g.wallet, POTATO.FEE_KR)) {
      this.g.toast(brokeLine(POTATO.FEE_KR), 3);
      return false;
    }
    this.aliveByPlayer = POTATO_NAMES.map(() => true);
    this.playing = true;
    this.holder = -1;
    this.aimedAt = -1;
    this.gather = POTATO.GATHER_S;
    this.g.toast('Het potatis! Dom andra kommer…', Math.max(2, POTATO.GATHER_S));
    this.g.draw();
    if (this.gather <= 0) this.begin();
    return true;
  }

  /** potato: takes you to the kiosk and starts a round, paying its fee, as the kiosk's item does; the hot-potato macro runs it. */
  registerCommands(commands: Pick<Commands, 'register'>) {
    commands.register('potato', {
      help: 'go to the kiosk on foot and start a round of het potatis, paying its fee',
      run: () => {
        // the refusals that need no move come first, so a refused `potato` never takes you out of your car
        if (this.playing) return refuse(POTATO_REFUSAL.RUNNING, 'A round is already running.');
        if (this.g.wallet.kr < POTATO.FEE_KR) return refuse(POTATO_REFUSAL.BROKE, brokeLine(POTATO.FEE_KR));
        if (!this.g.toKiosk() || !this.g.atKiosk())
          return refuse(POTATO_REFUSAL.NOT_AT_KIOSK, "Couldn't get you to the kiosk on foot.");
        this.start();
        return 'Het potatis: a round started for ' + fmtKr(POTATO.FEE_KR) + '.';
      },
    });
  }

  /** The players you can pass to: everyone still in but you. */
  targets(): number[] {
    return this.living(0);
  }

  /** You pick player `to` to get it: it flies once your hold runs out, or now if it has. Ignored unless you hold it and they are still in. */
  pass(to: number) {
    if (!this.holding || this.aimedAt >= 0 || to === 0 || !this.aliveByPlayer[to]) return;
    this.aimedAt = to;
    if (this.hold > 0) {
      this.g.toast('Du siktar på ' + POTATO_NAMES[to] + '…', this.hold);
      this.g.draw();
    } else this.throw();
  }

  update(dt: number) {
    if (!this.playing) return;
    if (!this.g.atKiosk()) {
      this.aliveByPlayer[0] = false;
      this.playing = false;
      this.g.toast('Du gick därifrån. Du ä ute ur potatisen.', 3);
      this.g.draw();
      return;
    }
    if (this.gather > 0) {
      this.gather -= dt;
      if (this.gather <= 0) this.begin();
      return;
    }
    this.fuse -= dt;
    if (this.hold > 0) {
      this.hold -= dt;
      if (this.hold <= 0) {
        if (this.holder !== 0) this.passOn();
        else if (this.aimedAt > 0) this.throw();
      }
    }
    if (this.fuse <= 0) this.boom();
  }

  // everyone is here: the first fuse starts, in a random hand
  private begin() {
    this.g.toast('Skicka vidare innan dä smäller!', 2);
    this.round(this.pick(this.living(-1)), -1);
  }

  // your pass flies to the one you picked
  private throw() {
    const to = this.aimedAt;
    this.g.toast('Du: ”' + this.line() + '” till ' + POTATO_NAMES[to] + '.', 2);
    this.land(to, 0);
  }

  // a village player passes it to someone else still in, and says who to
  private passOn() {
    const from = this.holder;
    const to = this.pick(this.living(from));
    const line = this.line();
    if (to !== 0) this.g.toast(POTATO_NAMES[from] + ': ”' + line + '” till ' + POTATO_NAMES[to] + '.', 2);
    this.land(to, from);
  }

  // the bomb goes off in whoever holds it: that one is out, and a new fuse starts unless the game is over
  private boom() {
    const out = this.holder;
    this.aliveByPlayer[out] = false;
    this.aimedAt = -1;
    if (out === 0) {
      this.playing = false;
      this.g.toast('”Å nä, dä smällde ju i händerna på mej!” Du ä ute.', 4);
      this.g.draw();
      return;
    }
    if (this.living(-1).length === 1) {
      this.playing = false;
      earn(this.g.wallet, POTATO.PRIZE_KR);
      this.g.celebrate(POTATO.PRIZE_KR);
      this.g.toast('”Vinst! Du ä kvar sist!” +' + fmtKr(POTATO.PRIZE_KR), 4, 'win');
      this.g.draw();
      return;
    }
    this.g.toast('BOM! ' + POTATO_NAMES[out] + ' ä ute.', 3);
    this.round(this.pick(this.living(-1)), -1);
  }

  private round(to: number, from: number) {
    this.fuse = POTATO.FUSE_MIN_S + this.g.random() * Math.max(0, POTATO.FUSE_MAX_S - POTATO.FUSE_MIN_S);
    this.land(to, from);
  }

  // `to` gets the potato from `from` (-1 at the start of a fuse, when nobody passed it)
  private land(to: number, from: number) {
    this.holder = to;
    this.aimedAt = -1;
    if (to === 0) {
      this.hold = POTATO.YOUR_HOLD_S;
      this.g.toast(
        (from > 0 ? POTATO_NAMES[from] + ' gav dej potatisen!' : 'Potatisen ä din!') + ' Vem ska ha den?',
        2,
      );
      this.g.holdsIt();
    } else
      this.hold =
        POTATO.VILLAGE_HOLD_MIN_S +
        this.g.random() * Math.max(0, POTATO.VILLAGE_HOLD_MAX_S - POTATO.VILLAGE_HOLD_MIN_S);
    this.g.draw();
  }

  // the players still in, except `not` (-1 leaves none out)
  private living(not: number): number[] {
    return this.aliveByPlayer.flatMap((a, i) => (a && i !== not ? [i] : []));
  }

  private line(): string {
    return PASS_LINES[Math.floor(this.g.random() * PASS_LINES.length)];
  }

  private pick(from: number[]): number {
    return from[Math.floor(this.g.random() * from.length)];
  }
}
