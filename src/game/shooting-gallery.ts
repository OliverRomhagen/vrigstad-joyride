// A round at the shooting range (#545): the `gallery` command, which E at the firing line runs too, shot with the gun in
// your hands, in the round that suits it (#2303), the round's plate under the stars, the count and the end in the toast,
// a "+N" over a board you hit, where on the board it met and from how far, and the boards lit gold. The rules are in
// ./sim/shooting-gallery.ts; the range is drawn in ./render/shooting-range.ts. Page code: it writes the HUD.
import * as THREE from 'three';
import type { Rnd } from '#world/random';
import { type Commands, refuse } from './commands';
import type { RecordsStore } from './records-store';
import type { PhysicsWorld, PropPose } from './sim/physics-world';
import {
  BOARD_COUNT,
  COUNT_WORDS,
  countBeat,
  countsForBest,
  countsIn,
  finishRound,
  GALLERY_REACH_M,
  GALLERY_SPOT,
  GalleryPhase,
  type GalleryProgram,
  type GalleryProgramId,
  type GalleryRound,
  galleryBest,
  HURRY_S,
  hitBoard,
  isLit,
  isTableWeapon,
  newRound,
  offGrounds,
  offRange,
  PROGRAMS,
  programFor,
  ringPoints,
  stepRound,
  timeLeftS,
  VOID_LINE,
} from './sim/shooting-gallery';
import { ringsOf } from './sim/shooting-range';
import { WEAPONS, WeaponId } from './sim/shots';
import { RANGE_STING, type RangeSting } from './sim/sounds/music';
import type { GameState } from './state';

/** Why `gallery` didn't start a round. */
const GALLERY_REFUSAL = {
  IN_CAR: 'in-car',
  WANTED: 'wanted',
  RUNNING: 'round-running',
  NOT_AT_RANGE: 'not-at-range',
  NOT_ON_TABLE: 'not-on-table',
} as const;

// a mark over the view goes under the prompt and every dialog after it (the pause menu, the bag, the console), which
// cover it, as the ring course's do (ring-course-hud.ts)
function underDialogs(stage: HTMLElement, el: HTMLElement) {
  const prompt = stage.querySelector('#prompt');
  if (prompt) prompt.before(el);
  else stage.append(el);
}

/** Why `practice` didn't lend you a weapon. */
const PRACTICE_REFUSAL = {
  ...GALLERY_REFUSAL,
  NOT_PRACTISING: 'not-practising',
  NO_SUCH_WEAPON: 'no-such-weapon',
} as const;
/** the word that ends practice, in place of a weapon: `practice off` */
const PRACTICE_OFF = 'off';

/** what the range says as it lends you a weapon, and as it takes it back when you leave the range */
const PRACTICE_START_LINE = 'Varsågo, låna den. Gå inte från skjutvallen mä den, bara.';
const PRACTICE_END_LINE = 'Tack, den ska tebaks te föreningen. Välkommen åter!';
/** said as the police come for you: the range's weapons are for the boards, not for them */
const PRACTICE_WANTED_LINE = 'Polisen! Hit mä vapnet, dä ä föreningens.';
/** how long those lines stay in the toast (s) */
const PRACTICE_TOAST_S = 4;

/** how long the end of a round stays in the toast (s) */
const END_TOAST_S = 5;
/** how long each word of the count stays in the toast (s): a little under its second, so the next one replaces a fading one */
const COUNT_TOAST_S = 0.95;
/** how long the void line stays (s) */
const VOID_TOAST_S = 3.5;
/** the line saying which boards count comes this long after Eld! (s), once Eld! has gone, and stays this long (s) */
const RULES_AFTER_S = 1,
  RULES_TOAST_S = 3.5;
/** how long a "+N" over a hit board lasts (ms): as its pop in the game's page, after which it's taken away */
const PLUS_MS = 900;

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
/**
 * how far above a lit board's middle its "×2" marker points from (m): over the top of the 1 m board and the moose's
 * back, so the arrow points down at it without covering the rings. It says the round's litTimes
 */
const MARK_ABOVE_M = 0.9;
const SVG_NS = 'http://www.w3.org/2000/svg';
/** Lucide's chevron-down, drawn as its SVG, so the marker points at the board with a shape and not only a colour */
const CHEVRON_DOWN_PATH = 'm6 9 6 6 6-6';
/** what E at the firing line offers for each round, built once: the prompt asks every frame */
const SHOOT_LABEL_BY_PROGRAM: Readonly<Record<GalleryProgramId, string>> = Object.fromEntries(
  Object.values(PROGRAMS).map(p => [p.id, 'Shoot ' + p.name]),
) as Record<GalleryProgramId, string>;
/** what a lit board's hit and marker say it's worth in `program`: its points, litTimes as many */
const litLabel = (program: GalleryProgram) => '×' + program.litTimes;
/** how far in from the screen's edge an arrow to a lit board out of sight sits (px): clear of the edge, its chevron whole */
const EDGE_INSET_PX = 28;
const _pose: PropPose = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };

/** The range as the Rapier world built it: null until it has. */
export interface GalleryRange {
  boardOf(prop: number): number;
  propOf(board: number): number;
  /** where each board's body is, and whether it is down; null once the world has failed */
  readonly world: Pick<PhysicsWorld, 'isLoose' | 'propPose'> | null;
  lightBoard(k: number, on: boolean): void;
  wipeBoards(): void;
  raiseFlag(up: boolean): void;
}

/** What a round reads from the rest of the game. */
export interface ShootingGalleryDeps {
  $(id: string): HTMLElement;
  game: Pick<GameState, 'ride' | 'inCar' | 'titleCardT'>;
  player: { readonly x: number; readonly z: number };
  readonly stars: number;
  toast(msg: string, secs?: number, cls?: string): void;
  /** the range's boards, once Rapier has built them; null until then */
  range(): GalleryRange | null;
  /**
   * the weapons: a round is shot with the table's gun in your hands, or lends you the pickadoll, and gives back what you
   * held when it ends; practice lends one you pick. `held` is what is in your hands, by its item id
   */
  weapons: { lend(): void; giveBack(): void; borrow(weapon: string): boolean; putBack(): void; held(): string | null };
  /** practice is over, by `practice off`, leaving the range, getting into a car or Gripen!: the skjutbanan mode ends with it */
  practiceEnded(): void;
  records: Pick<RecordsStore, 'offer' | 'best'>;
  rnd: Rnd; // the end lines' own stream
  camera: THREE.Camera; // a "+N" goes where the hit board is on screen
  /** rings the bell for a board hit in a round */
  chime(): void;
  /** the round's music (the range schottis): its loop, its last seconds' tempo, and its stings */
  music: GalleryMusic;
}

/** The range schottis as a round plays it: the music slot, held for the range. */
export interface GalleryMusic {
  /** the loop, from Eld! */
  play(): void;
  /** gives the slot back, silent */
  stop(): void;
  /** the last seconds: the loop speeds up */
  hurry(): void;
  /** plays a sting once in place of the loop */
  sting(name: RangeSting): void;
}

/** The range's rounds: one at a time. */
export class ShootingGallery {
  private readonly g: ShootingGalleryDeps;
  private round: GalleryRound | null = null;
  private isPractising = false; // a weapon of the range's is lent to you (`practice`), until you leave it
  private hasLent = false; // this round lent you its pickadoll, to give back as it ends or as you take a gun from the table
  private isWaiting = false; // `gallery` ran before Rapier had built the range: the round starts once it has
  private isFlagUp = false; // the range's red flag, up while a round runs, as on a real range while shooting is on
  private readonly litByBoard: boolean[] = new Array(BOARD_COUNT).fill(false);
  private shownBeat = -1;
  private shownTime = '';
  private shownScore = -1;
  private isMusicOn = false; // the loop has started this round, from Eld!
  private isHurried = false; // and sped up for its last seconds
  private readonly plate: HTMLElement;
  private readonly markByBoard: HTMLElement[]; // the "×2" over each board, shown while it's lit
  private readonly markLabelByBoard: HTMLElement[] = []; // and its label, which says the round's litTimes
  private marksUp = false; // whether a round has drawn the marks since they were last all hidden
  private hasSaidRules = false; // the line saying which boards count has been said this round
  private readonly name: HTMLElement;
  private readonly time: HTMLElement;
  private readonly score: HTMLElement;
  private readonly best: HTMLElement;

  constructor(g: ShootingGalleryDeps) {
    this.g = g;
    this.plate = g.$('gallery');
    this.markByBoard = this.litByBoard.map(() => this.makeMark());
    const doc = this.plate.ownerDocument;
    this.name = doc.createElement('span');
    this.name.className = 'name';
    this.time = doc.createElement('b');
    this.time.className = 'time';
    this.time.setAttribute('role', 'timer');
    this.score = doc.createElement('span');
    this.best = doc.createElement('small');
    const line = doc.createElement('span');
    line.className = 'score';
    line.append(this.score, this.best);
    this.plate.replaceChildren(this.name, this.time, line);
  }

  /**
   * The round E at the firing line offers: on foot at its spot, with none running, the one that suits the gun in your
   * hands (programFor). Null when it offers none.
   */
  offers(): GalleryProgram | null {
    const { game, player } = this.g;
    if (
      game.ride ||
      this.round ||
      this.isWaiting ||
      Math.hypot(player.x - GALLERY_SPOT.x, player.z - GALLERY_SPOT.z) >= GALLERY_REACH_M
    )
      return null;
    return programFor(this.roundGun);
  }

  /** What E at the firing line offers (`Shoot Långhållet`), or null where it offers none (offers). */
  offerLabel(): string | null {
    const program = this.offers();
    return program ? SHOOT_LABEL_BY_PROGRAM[program.id] : null;
  }

  // the gun a round started now is shot with: the table's gun in your hands, else the pickadoll it lends you
  private get roundGun() {
    const held = this.g.weapons.held();
    return isTableWeapon(held) ? held : WeaponId.PICKADOLL;
  }

  /**
   * gallery: starts a round, on foot at the range, with the gun in your hands; `gallery <weapon>` borrows that one from
   * the table first. practice: lends you one of its weapons.
   */
  registerCommands(commands: Pick<Commands, 'register'>) {
    commands.register('gallery', {
      help: 'shoot a round at the range with the gun in your hands, on foot (go range)',
      details:
        'Each gun on the range’s table has its round: Pistolserien for the handguns, Långhållet for the long guns and ' +
        'Korthållet for the minigun and the hagelbössa, each with a best of its own. With no gun from the table in your ' +
        'hands, the range lends you the pickadoll for Pistolserien. gallery algstudsare borrows that gun from the table first.',
      examples: ['gallery', 'gallery algstudsare'],
      run: words => {
        const why = this.refusal();
        if (why) return why;
        const word = words[0]?.toLowerCase();
        if (word !== undefined) {
          if (!isTableWeapon(word)) return refuse(GALLERY_REFUSAL.NOT_ON_TABLE, `No ${word} on the range's table.`);
          const lent = this.practise(word, false); // the count says it's on: no line for practice before it
          if (lent) return lent;
        }
        if (!this.g.range()) {
          this.isWaiting = true;
          return 'The range is getting ready: the round starts when it is.';
        }
        this.begin();
        return `A round at the range has started: ${this.round?.program.name}.`;
      },
    });
    this.registerPracticeCommand(commands);
  }

  /**
   * practice: the range lends you a weapon to try on the boards, on foot at the range, until you leave it;
   * `practice off` hands it back. The skjutbanan mode and its gateway run it.
   */
  private registerPracticeCommand(commands: Pick<Commands, 'register'>) {
    commands.register('practice', {
      help: 'borrow a weapon at the range to try on the boards, until you leave it',
      details:
        'Only at the range (go range), on foot: practice minigun borrows the minigun, and the one you had goes back. ' +
        'With no weapon, the pickadoll. practice off hands it back; what you own stays yours.',
      examples: ['practice', 'practice minigun', 'practice off'],
      run: words => {
        const word = words[0]?.toLowerCase() ?? WeaponId.PICKADOLL;
        if (word === PRACTICE_OFF) {
          if (!this.isPractising) return refuse(PRACTICE_REFUSAL.NOT_PRACTISING, 'You have nothing from the range.');
          this.endPractice();
          return 'The weapon is back with the range.';
        }
        const { game, player } = this.g;
        if (game.ride)
          return refuse(PRACTICE_REFUSAL.IN_CAR, game.inCar ? 'Get out of the car to shoot.' : 'Get off to shoot.');
        if (this.g.stars > 0) return refuse(PRACTICE_REFUSAL.WANTED, 'Not with the police after you.');
        if (offRange(player.x, player.z))
          return refuse(PRACTICE_REFUSAL.NOT_AT_RANGE, 'Go to the range first: go range.');
        return (
          this.practise(word) ??
          `Borrowed until you leave the range: ${WEAPONS.find(w => w.id === word)?.name ?? word}.`
        );
      },
    });
  }

  // the range lends you `word` from its table, on the range and on foot: why not, or undefined once it has. `saysLine`:
  // the practice line, outside a round, unless a round is about to start with the gun
  private practise(word: string, saysLine = true) {
    // during a round the gun from the table takes over from the pickadoll the round lent: your hands as they were
    // before the round come back first, so practice keeps them to give back when you leave the range
    const tookOver = this.hasLent;
    if (tookOver) this.giveBackLoan();
    if (!this.g.weapons.borrow(word)) {
      if (tookOver) this.lendLoan();
      return refuse(PRACTICE_REFUSAL.NO_SUCH_WEAPON, `No ${word} at the range.`);
    }
    // the round's count and score are on screen: the line waits for practice outside one
    if (saysLine && !this.isPractising && !this.round) this.g.toast(PRACTICE_START_LINE, PRACTICE_TOAST_S);
    this.isPractising = true;
    return undefined;
  }

  // the round's own pickadoll, lent when it starts unless you already hold a gun from the table
  private lendLoan() {
    this.g.weapons.lend();
    this.hasLent = true;
  }

  private giveBackLoan() {
    if (!this.hasLent) return;
    this.hasLent = false;
    this.g.weapons.giveBack();
  }

  private endPractice() {
    this.isPractising = false;
    this.g.weapons.putBack();
    // a round still running (practice off, the police on their way) lends you its pickadoll again: it isn't shot with
    // empty hands
    if (this.round) this.lendLoan();
    this.g.practiceEnded();
  }

  // why a round can't start now, or undefined when it can
  private refusal() {
    const { game, player } = this.g;
    if (this.round || this.isWaiting) return refuse(GALLERY_REFUSAL.RUNNING, 'A round is already running.');
    if (game.ride)
      return refuse(GALLERY_REFUSAL.IN_CAR, game.inCar ? 'Get out of the car to shoot.' : 'Get off to shoot.');
    if (this.g.stars > 0) return refuse(GALLERY_REFUSAL.WANTED, 'Not with the police after you.');
    if (offRange(player.x, player.z)) return refuse(GALLERY_REFUSAL.NOT_AT_RANGE, 'Go to the range first: go range.');
    return undefined;
  }

  private begin() {
    const range = this.g.range();
    if (!range) return;
    range.wipeBoards();
    // the gun in your hands as the round starts is the one it's shot for: a gun from the table stays there, and with
    // none the round lends its pickadoll. Practising, the round doesn't lend: what you borrowed stays yours to shoot
    const gun = this.roundGun,
      hasTableGun = isTableWeapon(this.g.weapons.held());
    this.round = newRound(gun);
    const label = litLabel(this.round.program);
    for (const el of this.markLabelByBoard) el.textContent = label;
    this.name.textContent = this.round.program.name;
    this.hasSaidRules = false;
    this.shownBeat = -1;
    this.shownTime = '';
    this.shownScore = -1;
    this.isMusicOn = false;
    this.isHurried = false;
    this.g.music.sting(RANGE_STING.START);
    if (!this.isPractising && !hasTableGun) this.lendLoan();
    this.drawPlate();
  }

  /** Every fixed step: the round's clock, and what ends it. */
  update(dt: number) {
    if (this.isWaiting && this.g.range()) {
      this.isWaiting = false;
      const why = this.refusal();
      if (why) this.g.toast(why.text, 2);
      else this.begin();
    }
    const hadRound = !!this.round;
    this.stepRound(dt);
    // the round first, so leaving the range gives back what it lent before practice takes its own
    const { game, player } = this.g;
    // a round that ended this step said so: its void line isn't covered by practice's
    const isRoundJustOver = hadRound && !this.round;
    // Gripen! says it; walking off and the police coming each have their line, and getting into a car is walking off:
    // practice is on foot, as the command is, or the range's guns would drive all over its wide grounds
    const isLeaving = game.ride || offGrounds(player.x, player.z);
    if (this.isPractising && (game.titleCardT > 0 || this.g.stars > 0 || isLeaving)) {
      this.endPractice();
      if (!game.titleCardT && !isRoundJustOver)
        this.g.toast(this.g.stars > 0 ? PRACTICE_WANTED_LINE : PRACTICE_END_LINE, PRACTICE_TOAST_S);
    }
  }

  private stepRound(dt: number) {
    const r = this.round;
    if (!r) return;
    const { game, player } = this.g;
    // Gripen! or Däckad!: the title card says it
    if (game.titleCardT > 0) {
      this.end();
      this.g.music.stop();
      return;
    }
    if (game.ride || offRange(player.x, player.z)) {
      this.end();
      this.g.music.stop();
      this.g.toast(VOID_LINE, VOID_TOAST_S);
      return;
    }
    const isOver = stepRound(r, dt);
    const beat = countBeat(r);
    if (beat !== this.shownBeat) {
      this.shownBeat = beat;
      this.g.toast(COUNT_WORDS[beat], COUNT_TOAST_S, 'count');
    }
    this.sayRules(r);
    this.playMusic(r);
    if (isOver) {
      const result = finishRound(r, this.g.records, this.g.rnd);
      this.end();
      this.g.music.stop();
      this.g.music.sting(result.isRecord ? RANGE_STING.RECORD : RANGE_STING.END);
      this.g.toast(result.text, END_TOAST_S, result.isRecord ? 'win' : undefined);
    }
  }

  // after Eld!, once it has gone, the club's man says which boards count, in a round where only some do
  private sayRules(r: GalleryRound) {
    const line = r.program.rulesLine;
    if (this.hasSaidRules || !line || r.phase !== GalleryPhase.SHOOTING) return;
    if (r.program.roundS - timeLeftS(r) < RULES_AFTER_S) return;
    this.hasSaidRules = true;
    this.g.toast(line, RULES_TOAST_S);
  }

  /**
   * A shot fired from the row at `weaponIndex` (gunAt) met the range target that is prop `prop`, at (x, y, z): a
   * standing board of the round's scores by the ring it met and how far from you, more if lit, rings, and its points pop
   * off it. Whether it scored, or met a standing board the round doesn't count, so the shot knocks the board down whatever
   * the weapon (it stands again by itself, and scores nothing until it has). Only the gun the round began with, as it
   * comes, can set its best (countsForBest): another gun scores, but the round then sets no best.
   */
  hit(prop: number, x: number, y: number, z: number, weaponIndex: number): boolean {
    const r = this.round,
      range = r ? this.g.range() : null,
      world = range?.world,
      board = range ? range.boardOf(prop) : -1;
    if (!r || !world || board < 0 || world.isLoose(prop)) return false;
    // a board the round doesn't count still goes down, so a hit on it shows, but scores and rings nothing
    if (!countsIn(r, board)) return r.phase === GalleryPhase.SHOOTING;
    // where the shot met the board in the board's own frame, about its body's middle as the rings are placed: the moose
    // turns about at the ends of its run, and its rings turn with it
    const p = world.propPose(prop, _pose),
      rings = ringsOf(board);
    _v.set(x - p.x, y - p.y, z - p.z).applyQuaternion(_q.set(p.qx, p.qy, p.qz, p.qw).invert());
    const { player } = this.g,
      ring = ringPoints(_v.x - rings.xM, _v.y - rings.yM, rings.sizeM),
      wasLit = isLit(r, board),
      isForBest = countsForBest(r.weapon, weaponIndex),
      points = hitBoard(r, board, ring, Math.hypot(x - player.x, z - player.z), isForBest); // from where you stand as it lands
    if (!points) return false;
    this.float(wasLit ? `+${points} ${litLabel(r.program)}` : `+${points}`, x, y, z);
    this.g.chime();
    return true;
  }

  /**
   * Whether board `k` shows lit: in its turn and standing. One that lies down from a hit stays dark, and lights for what
   * is left of its turn once it stands, as only then can it be hit (#2223); the order and the turns stay as they were.
   */
  private isLitStanding(r: GalleryRound, k: number) {
    const range = this.g.range(),
      prop = range ? range.propOf(k) : -1;
    return isLit(r, k) && !(prop >= 0 && range?.world?.isLoose(prop));
  }

  /** Every frame: the lit boards and the plate. */
  draw() {
    const range = this.g.range(),
      r = this.round;
    if (range && this.isFlagUp !== !!r) {
      this.isFlagUp = !!r;
      range.raiseFlag(this.isFlagUp);
    }
    if (range)
      for (let k = 0; k < this.litByBoard.length; k++) {
        const on = !!r && this.isLitStanding(r, k);
        if (this.litByBoard[k] === on) continue;
        this.litByBoard[k] = on;
        range.lightBoard(k, on);
      }
    if (r) this.drawPlate();
    this.drawMarks();
  }

  // a "×2" and an arrow over each lit board, the same size on screen near or far, so a lit board at 100 m reads as
  // well as one at 10 m, and not by its gold alone
  private drawMarks() {
    // with no round, once they are hidden there is nothing to change: the HUD updates only on change
    if (!this.round && !this.marksUp) return;
    this.marksUp = !!this.round;
    const r = this.round,
      range = r ? this.g.range() : null,
      world = range?.world,
      stage = this.g.$('stage');
    for (let k = 0; k < this.markByBoard.length; k++) {
      const mark = this.markByBoard[k],
        prop = range ? range.propOf(k) : -1;
      if (!r || !world || prop < 0 || !this.isLitStanding(r, k)) {
        mark.hidden = true;
        continue;
      }
      const p = world.propPose(prop, _pose);
      _v.set(p.x, p.y + MARK_ABOVE_M, p.z).project(this.g.camera);
      // behind the camera the projection comes out mirrored: turn it back, so the arrow points the way to turn
      const isBehind = _v.z > 1,
        x = isBehind ? -_v.x : _v.x,
        y = isBehind ? -_v.y : _v.y,
        isInView = !isBehind && Math.abs(x) <= 1 && Math.abs(y) <= 1,
        halfW = stage.clientWidth / 2,
        halfH = stage.clientHeight / 2;
      mark.hidden = false;
      mark.classList.toggle('edge', !isInView);
      if (isInView) {
        mark.style.left = halfW + x * halfW + 'px';
        mark.style.top = halfH - y * halfH + 'px';
        mark.style.rotate = '';
        continue;
      }
      // out of sight, through the scope or not: an arrow at the screen's edge, on the line from its middle towards the
      // board, pointing that way. It shows where to turn, not where to aim
      const dx = x * halfW || 0,
        dy = -y * halfH || 1, // straight behind: down, as good a way to turn as any
        t = Math.min((halfW - EDGE_INSET_PX) / Math.abs(dx || 1e-6), (halfH - EDGE_INSET_PX) / Math.abs(dy || 1e-6));
      mark.style.left = halfW + dx * t + 'px';
      mark.style.top = halfH + dy * t + 'px';
      mark.style.rotate = Math.atan2(dy, dx) - Math.PI / 2 + 'rad'; // the chevron points down: turned to point along (dx, dy)
    }
  }

  // one board's marker: the label over Lucide's chevron-down, built as nodes (no HTML from strings)
  private makeMark(): HTMLElement {
    const stage = this.g.$('stage'),
      doc = stage.ownerDocument,
      mark = doc.createElement('div'),
      label = doc.createElement('span'),
      svg = doc.createElementNS(SVG_NS, 'svg'),
      path = doc.createElementNS(SVG_NS, 'path');
    mark.className = 'gallery-mark';
    mark.hidden = true;
    mark.setAttribute('aria-hidden', 'true'); // the plate's score says what a hit was worth
    this.markLabelByBoard.push(label); // begin() writes the round's litTimes
    svg.setAttribute('viewBox', '0 0 24 24');
    for (const [name, value] of [
      ['fill', 'none'],
      ['stroke', 'currentColor'],
      ['stroke-width', '3'],
      ['stroke-linecap', 'round'],
      ['stroke-linejoin', 'round'],
    ])
      svg.setAttribute(name, value);
    path.setAttribute('d', CHEVRON_DOWN_PATH);
    svg.append(path);
    mark.append(label, svg);
    underDialogs(stage, mark);
    return mark;
  }

  /** whether a weapon of the range's is lent to you (`practice`): the arena ends it before lending its own */
  get practising() {
    return this.isPractising;
  }

  /** Ends a round running or waiting for the range, with what it lent back: the arena does, before it lends its own. */
  stopRound() {
    this.isWaiting = false;
    if (!this.round) return;
    this.end();
    this.g.music.stop();
  }

  /**
   * What the test hook shows: whether a round runs (or waits for the range), whether its count is over, its score, the
   * time left (s), how many boards are lit, the round's program (the one it is, or E would start, by id) and the best
   * score kept for its gun
   */
  get state() {
    const r = this.round;
    if (!r)
      return {
        running: false,
        waiting: this.isWaiting,
        shooting: false,
        score: 0,
        timeLeftS: 0,
        lit: 0,
        program: programFor(this.roundGun).id,
        best: this.bestScore,
      };
    let lit = 0;
    for (let k = 0; k < this.litByBoard.length; k++) if (this.isLitStanding(r, k)) lit++;
    return {
      running: true,
      waiting: false,
      shooting: r.phase === GalleryPhase.SHOOTING,
      score: r.score,
      timeLeftS: Math.round(timeLeftS(r) * 10) / 10,
      lit,
      program: r.program.id,
      best: this.bestScore,
    };
  }

  // the best of the round's gun, or of the gun a round would start with now
  private get bestScore() {
    return galleryBest(this.g.records, this.round?.weapon ?? this.roundGun);
  }

  // the loop from Eld!, and faster for the last HURRY_S, on the round's own clock
  private playMusic(r: GalleryRound) {
    if (r.phase !== GalleryPhase.SHOOTING) return;
    if (!this.isMusicOn) {
      this.isMusicOn = true;
      this.g.music.play();
    }
    if (!this.isHurried && timeLeftS(r) <= HURRY_S) {
      this.isHurried = true;
      this.g.music.hurry();
    }
  }

  // the round is over, run out or void: the boards go dark, the plate away, and the weapon you held comes back
  private end() {
    this.round = null;
    this.plate.hidden = true;
    this.giveBackLoan();
  }

  // the time left and the score, written only when they change
  private drawPlate() {
    const r = this.round;
    if (!r) return;
    this.plate.hidden = false;
    const left = Math.ceil(timeLeftS(r)),
      time = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    if (time !== this.shownTime) {
      this.shownTime = time;
      this.time.textContent = time;
      this.time.classList.toggle('hurry', r.phase === GalleryPhase.SHOOTING && left <= HURRY_S);
    }
    if (r.score !== this.shownScore) {
      this.shownScore = r.score;
      this.score.textContent = r.score + ' p';
      const best = this.bestScore;
      this.best.textContent = best === null ? '' : 'best ' + best;
    }
  }

  // "+N" where (x, y, z) is on screen, rising a little as it fades (the game's page), then taken away
  private float(text: string, x: number, y: number, z: number) {
    _v.set(x, y, z).project(this.g.camera);
    if (_v.z > 1) return; // behind the camera
    const stage = this.g.$('stage'),
      el = stage.ownerDocument.createElement('div');
    el.className = 'gallery-plus';
    el.textContent = text;
    el.setAttribute('aria-hidden', 'true'); // the score on the plate says it
    el.style.left = ((_v.x + 1) / 2) * stage.clientWidth + 'px';
    el.style.top = ((1 - _v.y) / 2) * stage.clientHeight + 'px';
    underDialogs(stage, el);
    setTimeout(() => el.remove(), PLUS_MS);
  }
}
