// Janne Vegas, the gaming machine in the pizzeria (#2999), open on screen: the machine itself, the same for every game on
// it. It holds the credit (put in from your wallet a coin at a time, paid back whole as you leave: money is never left
// in it) and the stake, shows VÄLJ SPEL with its games as tiles, and runs the one picked until MENY. The games are the
// list in slot-games.ts, each a sim module of rules and a session of its own here that plays them with this credit and
// stake. A screen in the window store, as the note is (note-screen.svelte.ts): it pauses the game, frees the cursor and
// sees each key first while open. SlotMachineScreen.svelte draws it. Page code: it takes keys.
import type { Component } from 'svelte';
import { earn, fmtKr, nextSlotStake, pay, SLOT_COIN_KR, SLOT_STAKES_KR, type Wallet } from '#game/economy';
import type { Input } from '#game/input';
import { PanelId, PanelKind, type Panels } from '#game/panels.svelte';
import type { Rnd } from '#world/random';

/** The most credit the machine holds (kr): Allt puts in up to this, ten spins at the highest stake. */
const MAX_CREDIT_KR = 1000;

/** The machine's coin buttons: what each puts in (kr), ALL being as much as the wallet and MAX_CREDIT_KR allow. */
export const Coin = { ONE: SLOT_COIN_KR, FIVE: 5 * SLOT_COIN_KR, ALL: 0 } as const;
export type Coin = (typeof Coin)[keyof typeof Coin];

/** What the machine's screen shows. */
export const MachineView = {
  /** SÄTT IN: no credit yet, put money in */
  INSERT: 'insert',
  /** VÄLJ SPEL: its games as tiles */
  SELECT: 'select',
  /** a game, playing */
  GAME: 'game',
} as const;
type MachineView = (typeof MachineView)[keyof typeof MachineView];

/** The machine's own keys, as its buttons name them. Each game has its own besides (its session's). */
export const MACHINE_KEYS = {
  LEAVE: { CODE: 'Escape', LABEL: 'Esc' },
  COIN: { CODE: 'KeyC', LABEL: 'C' },
  STAKE: { CODE: 'KeyI', LABEL: 'I' },
  MENU: { CODE: 'KeyM', LABEL: 'M' },
  /** on VÄLJ SPEL: the tile picked */
  PICK: { CODES: ['Enter', 'NumpadEnter', 'Space'], LABEL: 'Enter' },
  PREV: { CODES: ['ArrowLeft', 'ArrowUp'] },
  NEXT: { CODES: ['ArrowRight', 'ArrowDown'] },
  /** on VÄLJ SPEL: the tile by its number */
  TILES: { CODES: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'] },
} as const;
const PICK_CODES: readonly string[] = MACHINE_KEYS.PICK.CODES,
  PREV_CODES: readonly string[] = MACHINE_KEYS.PREV.CODES,
  NEXT_CODES: readonly string[] = MACHINE_KEYS.NEXT.CODES,
  TILE_CODES: readonly string[] = MACHINE_KEYS.TILES.CODES;

/** What a game on the machine sees of it: the shared credit and stake, its stream, and its voice. */
export interface SlotCabinet {
  /** the credit (kr): a game takes its stakes from it and pays its wins into it */
  readonly credit: Wallet;
  /** kr a round, as INSATS set it between rounds */
  readonly stake: number;
  /** the machine's own seeded stream, shared by its games */
  readonly rnd: Rnd;
  /** the player asked for less motion: results show at once, highlights hold still */
  readonly calm: boolean;
  /** says a line to a screen reader (the screen's polite live line) */
  say(line: string): void;
}

/** A game running on the machine: what the machine asks of it. */
export interface SlotGameSession {
  /** no round under way: the machine may change the stake or go back to VÄLJ SPEL */
  readonly betweenRounds: boolean;
  /** rounds played in this session (spins, hands) */
  readonly rounds: number;
  /** what the last round won (kr), before any double */
  readonly lastWinKr: number;
  /** a key while it is on screen; true when it used it */
  takeKey(e: KeyboardEvent): boolean;
  /** puts anything won and not yet taken into the credit, as the machine is left */
  settle(): void;
  /** stops its timers: it is leaving the screen */
  stop(): void;
}

/** One game on the machine, as slot-games.ts lists them. */
export interface SlotGameEntry<S extends SlotGameSession = SlotGameSession> {
  /** its id (SlotGame in slot-games.ts) */
  readonly id: string;
  /** its name printed on its tile, in Swedish, as on the machine */
  readonly name: string;
  /** a few words under the name on the tile */
  readonly blurb: string;
  /** starts a session on the machine */
  start(cabinet: SlotCabinet): S;
  /** draws it: `part` is its picture in the screen, or its buttons on the deck under it */
  readonly view: Component<{ play: S; part: GamePart }>;
}

/** Which part of the machine a game's view draws. */
export const GamePart = { SCREEN: 'screen', DECK: 'deck' } as const;
export type GamePart = (typeof GamePart)[keyof typeof GamePart];

export interface SlotMachineDeps {
  root: Pick<HTMLElement, 'hidden'>; // #slot-machine, which the view is mounted into
  behind: Pick<HTMLElement, 'inert'>[]; // the HUD, the menus and the canvas under it
  canvas: Pick<HTMLElement, 'focus'>;
  game: { readonly started: boolean; paused: boolean };
  readonly input: Pick<Input, 'releaseKeys'>;
  panels: Pick<Panels, 'register' | 'open' | 'close' | 'screenOpen'>;
  wallet: Wallet;
  toast(msg: string, secs?: number): void;
  rnd: Rnd;
  /** the player asked for less motion */
  calm(): boolean;
  /** the machine's games, in the order of their tiles (slot-games.ts) */
  games: readonly SlotGameEntry[];
}

export class SlotMachine {
  isOpen = $state(false);
  /** which of the two machines is open, or null */
  machine = $state<string | null>(null);
  /** the credit in the machine (kr) */
  readonly credit: Wallet = $state({ kr: 0 });
  /** kr a round, shared by every game */
  stake = $state<number>(SLOT_STAKES_KR[0]);
  view = $state<MachineView>(MachineView.INSERT);
  /** the tile picked on VÄLJ SPEL */
  tile = $state(0);
  /** the game playing, and its session */
  game = $state.raw<SlotGameEntry | null>(null);
  session = $state.raw<SlotGameSession | null>(null);
  /** the polite live line: what just happened, in English */
  line = $state('');
  readonly games: readonly SlotGameEntry[];
  private readonly g: SlotMachineDeps;
  private pausedBefore = false;
  /** rounds played in this visit's sessions that ended, for the test hook */
  private roundsBefore = 0;
  private readonly cabinet: SlotCabinet;

  constructor(g: SlotMachineDeps) {
    this.g = g;
    this.games = g.games;
    const machine = this;
    this.cabinet = {
      get credit() {
        return machine.credit;
      },
      get stake() {
        return machine.stake;
      },
      rnd: g.rnd,
      get calm() {
        return g.calm();
      },
      say: line => {
        this.line = line;
      },
    };
    g.panels.register({
      id: PanelId.SLOT_MACHINE,
      kind: PanelKind.SCREEN,
      needsCursor: true,
      takeKey: this.takeKey,
      close: this.leave,
    });
  }

  /** The player asked for less motion: the screen's money jumps rather than counting up. */
  get calm() {
    return this.g.calm();
  }

  /** What Allt would put in now (kr): whole coins, up to the wallet and MAX_CREDIT_KR. */
  get allKr() {
    const room = Math.max(0, MAX_CREDIT_KR - this.credit.kr);
    return Math.floor(Math.min(this.g.wallet.kr, room) / SLOT_COIN_KR) * SLOT_COIN_KR;
  }

  /** What a coin button would put in now (kr): 0 when it can't. */
  coinKr(coin: Coin) {
    const all = this.allKr;
    return coin === Coin.ALL ? all : coin <= all ? coin : 0;
  }

  /** No game round under way: the stake and the menu are free. */
  get betweenRounds() {
    return this.session?.betweenRounds ?? true;
  }

  /** Opens machine `id` on SÄTT IN: false before Start, or with another screen open. */
  open(id: string): boolean {
    const { root, game, input, panels } = this.g;
    if (!game.started || panels.screenOpen) return false;
    this.machine = id;
    this.view = this.credit.kr > 0 ? MachineView.SELECT : MachineView.INSERT;
    this.tile = 0;
    this.line = '';
    this.roundsBefore = 0;
    panels.open(PanelId.SLOT_MACHINE);
    this.pausedBefore = game.paused;
    game.paused = true;
    input.releaseKeys();
    root.hidden = false;
    this.isOpen = true;
    for (const el of this.g.behind) el.inert = true;
    return true;
  }

  /** A coin button: money from the wallet into the credit, and on from SÄTT IN to VÄLJ SPEL. */
  insert = (coin: Coin) => {
    const kr = this.coinKr(coin);
    if (kr <= 0 || !pay(this.g.wallet, kr)) return;
    earn(this.credit, kr);
    this.line = `${fmtKr(kr)} in. Credit ${fmtKr(this.credit.kr)}.`;
    if (this.view === MachineView.INSERT) this.view = MachineView.SELECT;
  };

  /** INSATS: the next stake, between rounds only. */
  nextStake = () => {
    if (!this.betweenRounds) return;
    this.stake = nextSlotStake(this.stake);
    this.line = `Stake ${fmtKr(this.stake)}.`;
  };

  /** Starts the game on tile `i`. */
  pick = (i: number) => {
    const entry = this.games[i];
    if (!entry || this.view !== MachineView.SELECT) return;
    this.tile = i;
    this.game = entry;
    this.session = entry.start(this.cabinet);
    this.view = MachineView.GAME;
    this.line = `${entry.name}.`;
  };

  /** MENY: back to VÄLJ SPEL, between rounds only. */
  menu = () => {
    if (this.view !== MachineView.GAME || !this.betweenRounds) return;
    this.endGame();
    this.view = MachineView.SELECT;
  };

  private endGame() {
    this.roundsBefore += this.session?.rounds ?? 0;
    this.session?.settle();
    this.session?.stop();
    this.session = null;
    this.game = null;
  }

  /** LÄMNA, or Esc: anything won goes into the credit, and the whole credit back into the wallet. */
  leave = () => {
    if (!this.isOpen) return;
    const { root, game, canvas, panels, wallet } = this.g;
    this.endGame();
    const kr = this.credit.kr;
    if (kr > 0) {
      pay(this.credit, kr);
      earn(wallet, kr);
      this.g.toast('+' + fmtKr(kr), 3);
    }
    root.hidden = true;
    this.isOpen = false;
    this.machine = null;
    for (const el of this.g.behind) el.inert = false;
    game.paused = this.pausedBefore;
    canvas.focus();
    panels.close(PanelId.SLOT_MACHINE); // locks the mouse again if it was locked before
  };

  /**
   * Sees each key first while open: the machine's own (Esc, C, I, M), then VÄLJ SPEL's or the game's. Enter or Space
   * on a button stays the button's, so Tab and Enter work as anywhere; the game's keys wait.
   */
  private takeKey = (e: KeyboardEvent): boolean => {
    if (!this.isOpen) return false;
    // a browser shortcut (Ctrl/Cmd+C, Ctrl/Cmd+D) stays the browser's, and never reaches the game underneath
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return true;
    const code = e.code,
      onButton = (e.target as Element | null)?.tagName === 'BUTTON';
    if (onButton && (code === 'Enter' || code === 'NumpadEnter' || code === 'Space')) return true;
    let used = true;
    if (code === MACHINE_KEYS.LEAVE.CODE) this.leave();
    else if (code === MACHINE_KEYS.COIN.CODE) this.insert(Coin.ONE);
    else if (code === MACHINE_KEYS.STAKE.CODE && this.view !== MachineView.INSERT) this.nextStake();
    else if (code === MACHINE_KEYS.MENU.CODE) this.menu();
    else if (this.view === MachineView.SELECT) used = this.selectKey(code);
    else if (this.view === MachineView.GAME) used = this.session?.takeKey(e) ?? false;
    else used = false;
    if (used) e.preventDefault();
    return true;
  };

  // VÄLJ SPEL's keys: a tile's number, the arrows round the tiles, Enter or Space on the one picked
  private selectKey(code: string): boolean {
    const n = this.games.length;
    const tile = TILE_CODES.indexOf(code);
    if (tile >= 0 && tile < n) this.pick(tile);
    else if (PREV_CODES.includes(code)) this.tile = (this.tile + n - 1) % n;
    else if (NEXT_CODES.includes(code)) this.tile = (this.tile + 1) % n;
    else if (PICK_CODES.includes(code)) this.pick(this.tile);
    else return false;
    return true;
  }

  /** For the test hook: what is in the machine, and what the game has played. */
  get state() {
    const s = this.session;
    return {
      open: this.isOpen,
      view: this.view,
      game: this.game?.id ?? null,
      credit: this.credit.kr,
      stake: this.stake,
      rounds: this.roundsBefore + (s?.rounds ?? 0),
      lastWinKr: s?.lastWinKr ?? 0,
    };
  }
}
