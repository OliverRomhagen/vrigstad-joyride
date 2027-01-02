// The gun bench at the range, in the game (#511): E at its vise, or the `bench` command, puts the gun in your hand in the
// vise (the range lends you the hagelbössa when that gun isn't one the bench works on), steps you aside and opens its
// workshop screen with the camera close on the gun. Prova gives the gun back built as the vise has it (Pickadoll.fit).
// The rules are gun-bench.ts, the drawing render/gun-bench.ts; this is the page side: the screen, the command, E and the
// camera. A page module (fallow.toml's page list).
import type * as THREE from 'three';
import { type Commands, refuse } from './commands';
import { BenchShelf, type BenchTab, GunBench, onBench, TAKE_APART } from './gun-bench';
import type { Offer } from './interactions';
import { PanelId, type Panels } from './panels.svelte';
import type { GunBenchView } from './render/gun-bench';
import type { GunBuild } from './sim/gun-builds';
import { ACROSS_HEADING, GUN_BENCH, rangeAt } from './sim/shooting-range';
import { WEAPONS, WeaponId } from './sim/shots';
import type { GameState } from './state';
import { WorkshopScreen } from './workshop-screen';

/** how near the vise E opens the bench (m): it stands at the back wall, out of reach of the guns on the table in front */
const BENCH_REACH_M = 1.1;
/**
 * where opening the bench puts you: along the bench from the vise towards the pavilion's middle (across the lanes, to
 * the left as you face them) and a step out from it, facing it, out of the close-up's way
 */
const STAND_ALONG_M = 1.9,
  STAND_OUT_M = 0.7,
  { x: STAND_X, z: STAND_Z } = rangeAt(GUN_BENCH.acrossM + STAND_ALONG_M, GUN_BENCH.downM + STAND_OUT_M),
  STAND_H = ACROSS_HEADING + Math.PI; // back along the bench, towards the vise
/** how far from where it put you the bench lets you move before it closes (m): a walk away, or a respawn, ends it */
const STAND_SLACK_M = 0.5;
/** the gun the range lends you at the bench when the one in your hand isn't one it works on */
const LENT_GUN = WeaponId.HAGELBOSSA;
/** The body's class while the bench is open (the game's page, game.css): hides the HUD and the prompt. */
const BODY_CLASS = 'in-gun-bench';

/** Why the bench won't open. */
const BenchRefusalCode = {
  IN_CAR: 'in-car',
  WANTED: 'wanted',
  NOT_AT_BENCH: 'not-at-bench',
  NO_GUN: 'no-gun',
} as const;

/** The screen's ways out, as their buttons' data-act. */
const BenchLeave = {
  TRY: 'try',
  CANCEL: 'cancel',
} as const;

/** The screen's tools, which keep it open, as their buttons' data-act. */
const BenchTool = { TAKE_APART: 'take-apart' } as const;

const KEYS =
  '<span><kbd>← →</kbd>Tab</span><span><kbd>↑ ↓</kbd>Shelf</span><span><kbd>1–9</kbd>Pick</span><span><kbd>Enter</kbd><span lang="sv">Prova</span></span><span><kbd>Esc</kbd><span lang="sv">Avbryt</span></span><span>Drag to turn the gun</span>';

/** What the bench reads from the rest of the game. */
export interface GunBenchStandDeps {
  stage: HTMLElement;
  canvas: Pick<HTMLElement, 'focus'>;
  body: HTMLElement;
  panels: Pick<Panels, 'register' | 'open' | 'close'>;
  commands: Pick<Commands, 'register' | 'execute'>;
  game: Pick<GameState, 'ride' | 'inventory' | 'titleCardT'>;
  offFirst(): string; // what to say while you ride: out of the car, or off the horse (Actions.offFirst)
  player: { x: number; z: number };
  /** puts you on foot at (x, z) facing h, stopped, the camera behind you */
  standAt(x: number, z: number, h: number): void;
  stars(): number;
  weapons: {
    buildOf(weapon: WeaponId): GunBuild | undefined;
    fit(weapon: WeaponId, build: GunBuild): boolean;
  };
  view3d: GunBenchView;
  /** the gun in your hand was built anew: the first-person view asks for its look again */
  refitted(): void;
  toast(msg: string, secs?: number): void;
  now(): number; // the page's clock (s), which the parts' slides run on
}

/** The bench in the game: its state, its screen and what E and the camera do while it's open. */
export class GunBenchStand {
  readonly bench = new GunBench();
  private readonly screen: WorkshopScreen<BenchTab, BenchShelf>;
  private tried = 0; // builds Prova put on a gun, for the test hook
  private readonly offerOpen: Offer = { label: 'Take the gun apart at the bench', run: 'bench' };

  constructor(private readonly g: GunBenchStandDeps) {
    const root = g.stage.ownerDocument.createElement('div');
    root.id = 'gun-bench';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Take the gun apart and build it again');
    root.hidden = true;
    g.stage.append(root);
    const bench = this.bench;
    this.screen = new WorkshopScreen({
      root,
      canvas: g.canvas,
      body: g.body,
      bodyClass: BODY_CLASS,
      panelId: PanelId.GUN_BENCH,
      panels: g.panels,
      workshop: bench,
      sign: { title: 'Bössmakarn', sub: 'The gun bench at Skjutbanan' },
      speaker: '',
      subject: () => bench.subject,
      tabsLabel: 'Bössmakarn',
      tabsLang: 'sv',
      statsLabel: 'What it does to the gun',
      keys: KEYS,
      leave: [
        {
          id: BenchLeave.TRY,
          label: 'Prova',
          lang: 'sv',
          pressedByEnter: true,
          act: () => {
            const said = bench.tryOn();
            if (!said) {
              g.toast('That build won’t go on this gun.', 3);
              return;
            }
            this.tried++;
            g.refitted();
            g.toast(said, 3);
          },
          disabled: () => !!bench.refusal,
        },
        // closing is all it does: the gun stays as you brought it
        { id: BenchLeave.CANCEL, label: 'Avbryt', lang: 'sv', act: () => {} },
      ],
      tools: [
        {
          id: BenchTool.TAKE_APART,
          label: TAKE_APART.name,
          help: TAKE_APART.help,
          whyDisabled: TAKE_APART.whyDisabled,
          lang: 'sv',
          act: () => bench.takeApart(),
          disabled: () => bench.apart,
        },
      ],
    });
    g.commands.register('bench', {
      help: 'take the gun in your hand apart at the range’s gun bench, and build it again',
      details:
        'At the vise on the range pavilion’s back wall, on foot. A gun the bench doesn’t work on, or none, and the range ' +
        'lends you the hagelbössa. Prova gives it back built as the vise has it, until you change it again.',
      examples: ['bench'],
      run: () => this.open(),
    });
  }

  /** E at the vise: the bench, while it can open there. */
  get offer(): Offer | null {
    const { game, player } = this.g;
    if (this.bench.isOpen || game.ride || this.g.stars() > 0) return null;
    // at the vise, or still where the bench put you last, so it opens again after Prova or Avbryt
    const near =
      Math.hypot(player.x - GUN_BENCH.x, player.z - GUN_BENCH.z) < BENCH_REACH_M ||
      Math.hypot(player.x - STAND_X, player.z - STAND_Z) < BENCH_REACH_M;
    return near ? this.offerOpen : null;
  }

  /** What the test hook reads: whether the bench is open, on which gun, how many needed parts are off, and builds tried. */
  get state() {
    return { open: this.bench.isOpen, weapon: this.bench.weapon, missing: this.bench.missing, tried: this.tried };
  }

  /** A drag while the bench is open turns the gun in the vise round (GunBenchView.spin); false when it isn't open. */
  spin(dx: number, dy: number): boolean {
    if (!this.bench.isOpen) return false;
    this.g.view3d.spin(dx, dy);
    return true;
  }

  /** Each frame: the screen, the bench's lamp as you come and go, the gun in the vise, and while the bench is open the camera close on it. */
  update(camera: THREE.PerspectiveCamera) {
    this.settle();
    this.screen.update();
    const { player, game } = this.g,
      you = game.ride ?? player; // riding off from the bench takes its lamp out too
    this.g.view3d.near(Math.hypot(you.x - GUN_BENCH.x, you.z - GUN_BENCH.z));
    this.g.view3d.draw(this.bench.shown, this.bench.weapon, this.g.now());
    if (this.bench.isOpen) this.g.view3d.placeCamera(camera);
  }

  // the bench closes once you can't stay at it: in a car, wanted, caught or knocked out, or moved off where it put you
  private settle() {
    if (!this.bench.isOpen) return;
    const { game, player } = this.g;
    if (
      game.ride ||
      this.g.stars() > 0 ||
      game.titleCardT > 0 ||
      Math.hypot(player.x - STAND_X, player.z - STAND_Z) > STAND_SLACK_M
    )
      this.bench.close();
  }

  private open() {
    const { game, player, weapons, commands } = this.g;
    if (game.ride) return refuse(BenchRefusalCode.IN_CAR, this.g.offFirst());
    if (this.g.stars() > 0) return refuse(BenchRefusalCode.WANTED, 'Not with the police after you.');
    if (Math.hypot(player.x - GUN_BENCH.x, player.z - GUN_BENCH.z) > BENCH_REACH_M + STAND_ALONG_M)
      return refuse(BenchRefusalCode.NOT_AT_BENCH, 'Go to the gun bench in the range’s pavilion first.');
    const held = game.inventory.held;
    let weapon: WeaponId;
    if (held && onBench(held)) weapon = held;
    else {
      // the range lends it, as its table would: `practice` keeps what you had to give back when you leave the range
      const lent = commands.execute(`practice ${LENT_GUN}`, 'input');
      if (!lent.ok) return lent;
      if (game.inventory.held !== LENT_GUN)
        return refuse(BenchRefusalCode.NO_GUN, 'The range has no gun to lend you now.');
      weapon = LENT_GUN;
    }
    const build = weapons.buildOf(weapon);
    if (!build) return refuse(BenchRefusalCode.NO_GUN, 'That gun isn’t built from parts.');
    // a step aside, facing the vise, so the close-up camera sees past you
    this.g.standAt(STAND_X, STAND_Z, STAND_H);
    const name = WEAPONS.find(w => w.id === weapon)?.name ?? weapon;
    this.bench.open({ weapon, name, build }, b => weapons.fit(weapon, b));
    this.bench.setShelf(BenchShelf.BUILDS);
    return `${name} in the vise.`;
  }
}
