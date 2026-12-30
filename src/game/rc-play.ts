// What you play with the RC toys: the setup screen Lillebror opens (sim/mode-setup.ts, drawn by
// ui/ModeSetupScreen.svelte as the arena's is), where you pick a toy, its build (the toy's own, a ready-made one, or one
// of yours from the workshop, toy-builds-store.ts) and what to do with it: drive or fly it anywhere in its signal's
// reach, or its challenge. Each toy has its own: the plane's rings round Torget, the car's time trial through gates on
// the ground (both ring-run.ts), and the helicopter's delivery round (delivery-run.ts). Start runs `rc play <toy>
// <build> <activity>`, which puts the build on the toy, stands you behind it at its stand and gives you its remote; the
// challenge picked runs while you steer that toy, until its remote is put down. A toy taken at its stand by hand is for
// roaming, as it always was, unless a mode set its challenge up first (`ready`, as go ringbanan does). No three.js, no DOM.
import { type Commands, refuse, UsageError } from './commands';
import { deliveryRecordId } from './delivery-run';
import type { RcLab } from './rc-lab';
import { believableTime, type RecordsStore } from './records-store';
import { recordIdOf } from './ring-run';
import { KIOSK_ROUND } from './sim/delivery';
import {
  type ChoiceField,
  choiceOf,
  type ModeSetup,
  type SetupCard,
  SetupEmphasis,
  SetupFieldKind,
  type SetupOption,
  type SetupValues,
} from './sim/mode-setup';
import { TORGET_RINGS, TORGET_TRIAL } from './sim/ring-course';
import { ToyKind } from './sim/toy-kinds';
import { buildToy, DEFAULT_BUILDS, type NamedBuild, type ToyBuild, ToyMotion, VARIANT_BUILDS } from './sim/toy-parts';
import type { OwnBuild, ToyBuildsStore } from './toy-builds-store';
import { toyStatRows } from './toy-workshop';

/** What to do with the toy: anywhere in its signal's reach, or its challenge. `rc play`'s third word, beside a challenge's id. */
export const RcActivity = { FREE: 'free' } as const;

/** Each toy's challenge: its id (a course's or a round's, `rc play`'s third word), name and the record its best is kept under. */
const CHALLENGE_OF: Readonly<Record<ToyKind, { id: string; name: string; parS: number; recordId: string }>> = {
  [ToyKind.PLANE]: {
    id: TORGET_RINGS.id,
    name: TORGET_RINGS.name,
    parS: TORGET_RINGS.parTimeS,
    recordId: recordIdOf(TORGET_RINGS),
  },
  [ToyKind.CAR]: {
    id: TORGET_TRIAL.id,
    name: TORGET_TRIAL.name,
    parS: TORGET_TRIAL.parTimeS,
    recordId: recordIdOf(TORGET_TRIAL),
  },
  [ToyKind.HELI]: {
    id: KIOSK_ROUND.id,
    name: KIOSK_ROUND.name,
    parS: KIOSK_ROUND.parTimeS,
    recordId: deliveryRecordId(KIOSK_ROUND),
  },
};

/** What each toy is called on the screen, what it moves as, and what its card says it does in a word. */
const TOYS: readonly { kind: ToyKind; label: string; motion: ToyMotion; stock: ToyBuild; does: string }[] = [
  { kind: ToyKind.CAR, label: 'RC-bil', motion: ToyMotion.ROLLS, stock: DEFAULT_BUILDS.RC_CAR, does: 'Drives' },
  { kind: ToyKind.PLANE, label: 'RC-plan', motion: ToyMotion.FLIES, stock: DEFAULT_BUILDS.RC_PLANE, does: 'Flies' },
  {
    kind: ToyKind.HELI,
    label: 'RC-helikopter',
    motion: ToyMotion.HOVERS,
    stock: DEFAULT_BUILDS.RC_HELI,
    does: 'Hovers',
  },
];
/** what the card's rows are measured against, for a build other than the toy's own */
const AGAINST_STOCK = 'Against the standard build';
/** the language of the toys', the challenges' and your builds' names on the screen, for a screen reader: Swedish */
const SV = 'sv';
/** the toy's own build, `rc play`'s second word for it */
const STOCK_ID = 'standard';
/** The setup's fields, by id: the order is `rc play`'s words. */
const RcField = { TOY: 'toy', BUILD: 'build', ACTIVITY: 'activity' } as const;
/**
 * `rc setup` opens the screen, `rc play` starts what it picks, `rc off` leaves a challenge, the remote put down, and
 * `rc back` gives the toys back to Lillebror, who laps Torget with the car again
 */
const RC_SETUP = 'setup';
const RC_PLAY = 'play';
const RC_OFF = 'off';
const RC_BACK = 'back';
const RC_REFUSAL = {
  NOT_STARTED: 'not-started',
  IN_CAR: 'in-car',
  SCREEN_BUSY: 'screen-busy',
  NO_SUCH_TOY: 'no-such-toy',
  NO_SUCH_BUILD: 'no-such-build',
  NO_SUCH_ACTIVITY: 'no-such-activity',
  NOT_ON: 'not-on',
  NOT_LENT: 'not-lent',
} as const;

/** A ready-made build's id, as `rc play` names it: its key in VARIANT_BUILDS in kebab-case, `fan-buggy`. */
const variantId = (key: string) => key.toLowerCase().replaceAll('_', '-');

/** How a time reads in a hint: 41.2 s. */
const secs = (s: number) => `${s.toFixed(1)} s`;

export interface RcPlayDeps {
  commands: Commands;
  rc: Pick<
    RcLab,
    'building' | 'readyAt' | 'take' | 'applyBuild' | 'steering' | 'putDown' | 'giveBack' | 'lent' | 'carBase'
  >;
  builds: Pick<ToyBuildsStore, 'list' | 'byId'>;
  records: Pick<RecordsStore, 'best'>;
  game: { readonly started: boolean; readonly inCar: boolean };
  /** stands you at (x, z) facing h, the camera behind you, off any roof */
  standAt(x: number, z: number, h: number): void;
  /** opens the setup screen on `setup` with `values`: false when another screen is open */
  openSetup(setup: ModeSetup, values: SetupValues): boolean;
}

export class RcPlay {
  // `waiting` while the challenge is set up for a remote not taken yet (ready)
  private picked: { toy: ToyKind; challenge: boolean; waiting?: boolean } | null = null;
  private pickCount = 0;
  private values: SetupValues = {
    [RcField.TOY]: ToyKind.PLANE,
    [RcField.BUILD]: STOCK_ID,
    [RcField.ACTIVITY]: CHALLENGE_OF[ToyKind.PLANE].id,
  };

  constructor(private readonly g: RcPlayDeps) {
    g.commands.register('rc', {
      usage: `${RC_SETUP} | ${RC_PLAY} <toy> <build> <activity> | ${RC_OFF} | ${RC_BACK}`,
      help: "the RC toys' setup screen, or a toy with a build to roam or race with",
      details:
        `rc setup opens the screen Lillebror shows: a toy, its build and what to do with it. Its Start runs rc play ` +
        `<toy> <build> <activity>: the toy (${TOYS.map(t => t.kind).join(', ')}), the build (${STOCK_ID}, a ` +
        `ready-made one, or one of yours, own-1 and on) and ${RcActivity.FREE} or the toy's challenge ` +
        `(${TOYS.map(t => CHALLENGE_OF[t.kind].id).join(', ')}). It stands you behind the toy with its remote. ` +
        'rc off puts the remote down and leaves the challenge. rc back gives the toys back to Lillebror.',
      examples: [
        'rc setup',
        `rc play car ${STOCK_ID} ${TORGET_TRIAL.id}`,
        'rc play plane glider free',
        'rc off',
        'rc back',
      ],
      access: 'player',
      complete: (i, before) => this.complete(i, before),
      run: words => {
        const word = words[0]?.toLowerCase();
        if (word === RC_BACK) {
          // not lent: he is out on his laps, and a give-back would snap his car home to the stand
          if (!this.g.rc.lent) return refuse(RC_REFUSAL.NOT_LENT, 'Lillebror has the RC toys already.');
          this.forget();
          this.g.rc.giveBack();
          return 'The RC toys are back with Lillebror.';
        }
        if (word === RC_OFF) {
          // a challenge set up for a remote not taken yet (go ringbanan) is left too
          if (!this.g.rc.steering) {
            if (!this.picked) return refuse(RC_REFUSAL.NOT_ON, 'You hold no remote.');
            this.forget();
            return 'Challenge left.';
          }
          this.g.rc.putDown();
          this.forget();
          return 'Remote put down.';
        }
        if (!g.game.started) return refuse(RC_REFUSAL.NOT_STARTED, 'Press Start first.');
        if (g.game.inCar) return refuse(RC_REFUSAL.IN_CAR, 'Get out of the car first.');
        if (word === RC_SETUP) {
          if (!g.openSetup(this.setup(), this.values))
            return refuse(RC_REFUSAL.SCREEN_BUSY, 'Close what is open first.');
          return 'Pick a toy.';
        }
        if (word === RC_PLAY) return this.play(words[1], words[2], words[3]);
        throw new UsageError();
      },
    });
  }

  /** Whether `kind`'s challenge is on: you steer it, and picked its challenge at the setup screen. */
  challengeOn(kind: ToyKind): boolean {
    const p = this.picked,
      steering = this.g.rc.steering;
    if (p?.waiting && steering === null) return false; // its remote not taken yet
    if (p?.waiting && steering === p.toy) p.waiting = false; // taken: its challenge is on from here
    if (p && steering !== p.toy) this.picked = null; // its remote put down, or another toy's taken by hand
    return !!this.picked?.challenge && this.picked.toy === kind;
  }

  /**
   * Sets `kind`'s challenge up for when its remote is taken by hand, as a mode that stands you at the toy does (go
   * ringbanan); taking another toy's remote first forgets it.
   */
  ready(kind: ToyKind) {
    this.picked = { toy: kind, challenge: true, waiting: true };
    this.pickCount++;
  }

  /** Forgets the challenge picked, as `go rc` does: the plane's remote taken after it is free roam. */
  forget() {
    this.picked = null;
  }

  /** How many times a toy has been picked: a challenge's run starts fresh when it changes, as the toy was sent home. */
  get picks(): number {
    return this.pickCount;
  }

  /** The setup for the screen as it is now: your builds as they are kept, and your best times. */
  setup(): ModeSetup {
    const own = this.g.builds.list();
    const toyField: ChoiceField = {
        id: RcField.TOY,
        kind: SetupFieldKind.CHOICE,
        label: 'Toy',
        emphasis: SetupEmphasis.HERO, // first and large: the builds and the challenge shown follow it
        options: TOYS.map(t => ({ id: t.kind, label: t.label, lang: SV })),
      },
      buildField: ChoiceField = {
        id: RcField.BUILD,
        kind: SetupFieldKind.CHOICE,
        label: 'Build',
        options: this.buildOptions(own),
      };
    return {
      title: 'Lillebrors radiobilar',
      command: `rc ${RC_PLAY}`,
      start: 'Start',
      leave: 'Not now',
      compactLabel: 'Build and what to do',
      preview: values => ({ card: this.card(toyField, buildField, values) }),
      fields: [
        toyField,
        buildField,
        {
          id: RcField.ACTIVITY,
          kind: SetupFieldKind.CHOICE,
          label: 'Play',
          options: [
            { id: RcActivity.FREE, label: 'Free roam', hint: 'Anywhere its signal reaches.' },
            ...TOYS.map(t => this.challengeOption(t.kind)),
          ],
        },
      ],
    };
  }

  // the card under the toys for the picks now: the toy with its build, its rows against the toy's own build, the car's
  // put on the parked car's own spec, as the build mode's are
  private card(toyField: ChoiceField, buildField: ChoiceField, values: SetupValues): SetupCard {
    const toy = TOYS.find(t => t.kind === choiceOf(toyField, values)) ?? TOYS[0]!,
      buildId = choiceOf(buildField, values) ?? STOCK_ID,
      build = this.buildFor(toy.kind, buildId) ?? toy.stock,
      own = build === toy.stock,
      numbers = buildToy(build).numbers,
      guns = numbers?.guns.length ?? 0,
      traits = [
        toy.does,
        ...(guns ? [`${guns} ${guns === 1 ? 'gun' : 'guns'}`] : []),
        ...(numbers?.launchers.length ? ['Missiles'] : []),
      ],
      base = toy.motion === ToyMotion.ROLLS ? this.g.rc.carBase : null;
    return {
      label: toy.label,
      lang: SV,
      traits,
      rows: toyStatRows(toy.motion, base, toy.stock, build),
      against: own ? undefined : AGAINST_STOCK,
    };
  }

  private buildOptions(own: readonly OwnBuild[]): SetupOption[] {
    const forToy = (b: ToyBuild) => {
        const m = buildToy(b).numbers?.motion;
        return TOYS.filter(t => t.motion === m).map(t => t.kind);
      },
      option = (id: string, b: NamedBuild, hint: string, lang?: string): SetupOption => ({
        id,
        label: b.name,
        hint,
        lang,
        shownWhen: { field: RcField.TOY, is: forToy(b.build) },
      });
    return [
      { id: STOCK_ID, label: 'Standard', hint: 'As it stands at the stand.' },
      ...Object.entries(VARIANT_BUILDS).map(([key, b]) => option(variantId(key), b, 'Ready-made.')),
      ...own.map(b => option(b.id, b, 'Yours, from the workshop.', SV)), // Mitt bygge 1, and on
    ];
  }

  private challengeOption(kind: ToyKind): SetupOption {
    const c = CHALLENGE_OF[kind],
      best = believableTime(this.g.records.best(c.recordId), c.parS);
    return {
      id: c.id,
      label: c.name,
      lang: SV, // Runt Torget, Lillebrors budfirma
      hint: `${best !== null ? `Best ${secs(best)} · ` : ''}par ${secs(c.parS)}.`,
      shownWhen: { field: RcField.TOY, is: [kind] },
    };
  }

  // the build `id` names for `kind`: its own, a ready-made one or one of yours, that moves as the toy does
  private buildFor(kind: ToyKind, id: string): ToyBuild | null {
    const toy = TOYS.find(t => t.kind === kind)!,
      b =
        id === STOCK_ID
          ? toy.stock
          : (Object.entries(VARIANT_BUILDS).find(([key]) => variantId(key) === id)?.[1].build ??
            this.g.builds.byId(id)?.build);
    return b && buildToy(b).numbers?.motion === toy.motion ? b : null;
  }

  private play(toyWord?: string, buildWord?: string, activityWord?: string) {
    const toy = TOYS.find(t => t.kind === toyWord?.toLowerCase());
    if (!toy) return refuse(RC_REFUSAL.NO_SUCH_TOY, `Which toy? ${TOYS.map(t => t.kind).join(', ')}.`);
    const build = this.buildFor(toy.kind, (buildWord ?? STOCK_ID).toLowerCase());
    if (!build) return refuse(RC_REFUSAL.NO_SUCH_BUILD, `No such build for the ${toy.label}.`);
    const activity = (activityWord ?? RcActivity.FREE).toLowerCase(),
      challenge = CHALLENGE_OF[toy.kind];
    if (activity !== RcActivity.FREE && activity !== challenge.id)
      return refuse(RC_REFUSAL.NO_SUCH_ACTIVITY, `The ${toy.label} has ${RcActivity.FREE} or ${challenge.id}.`);
    if (this.g.rc.building !== null) return refuse(RC_REFUSAL.SCREEN_BUSY, 'Close the workshop first.');
    const at = this.g.rc.readyAt(toy.kind); // puts any remote down, and brings this toy to its stand
    // buildFor checked the build and readyAt put the remote down, so this takes; checked all the same, so the screen
    // never names a build the toy didn't get
    if (!this.g.rc.applyBuild(toy.kind, build))
      return refuse(RC_REFUSAL.NO_SUCH_BUILD, `The ${toy.label} can't take that build.`);
    // the plane is thrown at once, where you face: towards the first ring, as the stand's own heading meets a roof
    const ring = TORGET_RINGS.rings[0]!;
    this.g.standAt(at.x, at.z, toy.kind === ToyKind.PLANE ? Math.atan2(ring.x - at.x, at.z - ring.z) : at.h);
    this.g.rc.take(toy.kind);
    this.picked = { toy: toy.kind, challenge: activity === challenge.id };
    this.pickCount++;
    this.values = {
      [RcField.TOY]: toy.kind,
      [RcField.BUILD]: (buildWord ?? STOCK_ID).toLowerCase(),
      [RcField.ACTIVITY]: activity,
    };
    return this.picked.challenge ? `${toy.label}: ${challenge.name}.` : `${toy.label}: free roam.`;
  }

  private complete(i: number, before: readonly string[]): readonly string[] {
    if (i === 0) return [RC_SETUP, RC_PLAY, RC_OFF, RC_BACK];
    if (before[0] !== RC_PLAY) return [];
    if (i === 1) return TOYS.map(t => t.kind);
    const toy = TOYS.find(t => t.kind === before[1]);
    if (!toy) return [];
    if (i === 2)
      return [
        STOCK_ID,
        ...Object.keys(VARIANT_BUILDS)
          .map(variantId)
          .filter(id => this.buildFor(toy.kind, id)),
        ...this.g.builds
          .list()
          .map(b => b.id)
          .filter(id => this.buildFor(toy.kind, id)),
      ];
    if (i === 3) return [RcActivity.FREE, CHALLENGE_OF[toy.kind].id];
    return [];
  }
}
