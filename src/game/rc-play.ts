// What you play with the RC toys: the setup screen Lillebror opens (sim/mode-setup.ts, drawn by
// ui/ModeSetupScreen.svelte as the arena's is), where you pick a toy, from tabs over the toy itself (the screen's stage,
// the game's camera round it), what to do with it, from a card for each with a sketch of its course, and its build (the
// toy's own, a ready-made one, or one of yours from the workshop, toy-builds-store.ts). What to do is drive or fly it
// anywhere in its signal's reach, its challenge, or for the plane in a room, a dogfight with the others' planes. Each toy has its own: the plane's rings round Torget, the car's time trial through gates on
// the ground (both ring-run.ts), and the helicopter's delivery round (delivery-run.ts). Start runs `rc play <toy>
// <build> <activity>`, which puts the build on the toy, stands you behind it at its stand and gives you its remote; the
// challenge picked runs while you steer that toy, until its remote is put down. Bygg om beside the builds runs `rc build
// <toy> <build> <activity>`, which opens the build mode on the toy from that build and, as it closes, the screen again
// with what Prova put on it picked. A toy taken at its stand by hand is for
// roaming, as it always was, unless a mode set its challenge up first (`ready`, as go ringbanan does). No three.js, no DOM.
import { type Commands, refuse, UsageError } from './commands';
import { deliveryRecordId } from './delivery-run';
import type { RcLab } from './rc-lab';
import { believableTime, RecordOrder, type RecordsStore } from './records-store';
import { recordIdOf } from './ring-run';
import { KIOSK_ROUND } from './sim/delivery';
import { RC_STAND_SPOT } from './sim/gateways';
import {
  type ChoiceField,
  ChoiceLook,
  choiceOf,
  type ModeSetup,
  type SetupCard,
  SetupEmphasis,
  SetupFieldKind,
  type SetupOption,
  type SetupSketch,
  type SetupStage,
  type SetupValues,
  SketchMarkKind,
  SketchRoute,
} from './sim/mode-setup';
import type { Rideable } from './sim/riding';
import { MISS_PENALTY_S, TORGET_RINGS, TORGET_TRIAL } from './sim/ring-course';
import { type SketchWorld, sketchCourse } from './sim/setup-sketch';
import { RANGE_M, ToyKind } from './sim/toy-kinds';
import {
  buildToy,
  DEFAULT_BUILDS,
  type NamedBuild,
  sameBuild,
  type ToyBuild,
  ToyMotion,
  VARIANT_BUILDS,
} from './sim/toy-parts';
import type { OwnBuild, ToyBuildsStore } from './toy-builds-store';
import { toyStatRows } from './toy-workshop';

/**
 * What to do with the toy: anywhere in its signal's reach, or, for the plane in a room with others, a dogfight with
 * their planes, which their toy guns paint and wear (sim/toy-hits.ts). `rc play`'s third word, beside a challenge's id.
 */
export const RcActivity = { FREE: 'free', DOGFIGHT: 'dogfight' } as const;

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

/** What each challenge's card says you do, in a line. */
const CHALLENGE_LINE: Readonly<Record<ToyKind, string>> = {
  [ToyKind.PLANE]: `Thread every ring round Torget. Each one missed costs ${MISS_PENALTY_S} s.`,
  [ToyKind.CAR]: `${TORGET_TRIAL.laps} laps through the gates round Torggrillen.`,
  [ToyKind.HELI]: `${KIOSK_ROUND.drops.length} parcels to set down, each harder than the last.`,
};

/**
 * What each toy is called on the screen, what it moves as, what its card says it does in a word, and the verb for free
 * roam's line.
 */
const TOYS: readonly {
  kind: ToyKind;
  label: string;
  motion: ToyMotion;
  stock: ToyBuild;
  does: string;
  roam: string;
}[] = [
  {
    kind: ToyKind.CAR,
    label: 'RC-bil',
    motion: ToyMotion.ROLLS,
    stock: DEFAULT_BUILDS.RC_CAR,
    does: 'Drives',
    roam: 'Drive',
  },
  {
    kind: ToyKind.PLANE,
    label: 'RC-plan',
    motion: ToyMotion.FLIES,
    stock: DEFAULT_BUILDS.RC_PLANE,
    does: 'Flies',
    roam: 'Fly',
  },
  {
    kind: ToyKind.HELI,
    label: 'RC-helikopter',
    motion: ToyMotion.HOVERS,
    stock: DEFAULT_BUILDS.RC_HELI,
    does: 'Hovers',
    roam: 'Fly',
  },
];
/** The dogfight's card: its name, Swedish, and why it can't start alone. */
const DOGFIGHT = {
  label: 'Luftstrid',
  line: "Paint your friends' planes out of the sky with the toy guns.",
  alone: 'Needs friends in your room: invite them from the Friends tab.',
} as const;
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
const RC_BUILD = 'build';
const RC_REFUSAL = {
  NOT_STARTED: 'not-started',
  IN_CAR: 'in-car',
  SCREEN_BUSY: 'screen-busy',
  NO_SUCH_TOY: 'no-such-toy',
  NO_SUCH_BUILD: 'no-such-build',
  NO_SUCH_ACTIVITY: 'no-such-activity',
  ALONE: 'alone',
  STEERING: 'steering',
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
    | 'building'
    | 'readyAt'
    | 'take'
    | 'applyBuild'
    | 'steering'
    | 'putDown'
    | 'giveBack'
    | 'lend'
    | 'lent'
    | 'carBase'
    | 'preview'
    | 'endPreview'
    | 'spinWorkshop'
    | 'openWorkshop'
  >;
  builds: Pick<ToyBuildsStore, 'list' | 'byId'>;
  records: Pick<RecordsStore, 'standings'>;
  game: { readonly started: boolean; readonly ride: Rideable | null };
  offFirst(): string; // what to say while you ride: out of the car, or off the horse (Actions.offFirst)
  /** stands you at (x, z) facing h, the camera behind you, off any roof */
  standAt(x: number, z: number, h: number): void;
  /**
   * opens the setup screen on `setup` with `values`: false when another screen is open; `focusOn` names a field whose
   * action button takes focus, coming back from that action
   */
  openSetup(setup: ModeSetup, values: SetupValues, focusOn?: string): boolean;
  /** the world the cards' sketches are cut from */
  world: SketchWorld;
  /** how many other players are in your room, or null outside the multiplayer lab, where no dogfight is offered */
  peers(): number | null;
  /** draws the frame again under the paused screen, after the stage moved the camera */
  redraw(): void;
}

export class RcPlay {
  // `waiting` while the challenge is set up for a remote not taken yet (ready)
  private picked: { toy: ToyKind; challenge: boolean; waiting?: boolean } | null = null;
  private pickCount = 0;
  // the first time, the car to roam with: the easiest start; after that, what you played last
  private values: SetupValues = {
    [RcField.TOY]: ToyKind.CAR,
    [RcField.BUILD]: STOCK_ID,
    [RcField.ACTIVITY]: RcActivity.FREE,
  };
  // each card's sketch, by toy and activity, cut from the world once
  private readonly sketches = new Map<string, SetupSketch>();
  // the screen's stage: the toy picked, with its build, framed by the camera behind the screen
  private readonly stage: SetupStage = {
    show: values => {
      // he lends the toys for the screen, as every way to them does, so his car is home and the plane and helicopter drawn;
      // lent here, after the screen's own busy check, so a refused setup lends nothing (lend does nothing when lent already)
      this.g.rc.lend();
      const kind = this.toyIn(values);
      this.g.rc.preview(kind, this.buildFor(kind, this.buildIn(values)) ?? this.toyOfKind(kind).stock);
      this.g.redraw();
    },
    spin: (dx, dy) => {
      this.g.rc.spinWorkshop(dx, dy);
      this.g.redraw();
    },
    stop: () => {
      this.g.rc.endPreview();
      this.g.redraw();
    },
  };

  constructor(private readonly g: RcPlayDeps) {
    g.commands.register('rc', {
      usage: `${RC_SETUP} | ${RC_PLAY} <toy> <build> <activity> | ${RC_BUILD} <toy> <build> [activity] | ${RC_OFF} | ${RC_BACK}`,
      help: "the RC toys' setup screen, or a toy with a build to roam or race with",
      details:
        `rc setup opens the screen Lillebror shows: a toy, its build and what to do with it. Its Start runs rc play ` +
        `<toy> <build> <activity>: the toy (${TOYS.map(t => t.kind).join(', ')}), the build (${STOCK_ID}, a ` +
        `ready-made one, or one of yours, own-1 and on) and ${RcActivity.FREE}, the toy's challenge ` +
        `(${TOYS.map(t => CHALLENGE_OF[t.kind].id).join(', ')}) or, for the plane with others in your room, ` +
        `${RcActivity.DOGFIGHT}. It stands you behind the toy with its remote. ` +
        'rc build opens the build mode on the toy, from that build, and the screen again as it closes. ' +
        'rc off puts the remote down and leaves the challenge. rc back gives the toys back to Lillebror.',
      examples: [
        'rc setup',
        `rc play car ${STOCK_ID} ${TORGET_TRIAL.id}`,
        'rc play plane glider free',
        `rc build car ${STOCK_ID}`,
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
        if (g.game.ride) return refuse(RC_REFUSAL.IN_CAR, g.offFirst());
        if (word === RC_SETUP) {
          // the screen frames a toy at its stand: one in your hands is out, and its own camera follows it
          if (this.g.rc.steering) return refuse(RC_REFUSAL.STEERING, 'Put the remote down first.');
          // the stage lends the toys once the screen opens, so a refusal leaves his car on its laps
          if (!g.openSetup(this.setup(), this.values))
            return refuse(RC_REFUSAL.SCREEN_BUSY, 'Close what is open first.');
          return 'Pick a toy.';
        }
        if (word === RC_PLAY) return this.play(words[1], words[2], words[3]);
        if (word === RC_BUILD) return this.rebuild(words[1], words[2], words[3]);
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

  /** The setup for the screen as it is now: your builds as they are kept, your best times, and who is in your room. */
  setup(): ModeSetup {
    const own = this.g.builds.list();
    const toyField: ChoiceField = {
        id: RcField.TOY,
        kind: SetupFieldKind.CHOICE,
        label: 'Toy',
        look: ChoiceLook.TABS, // over the toy itself: the stage shows the one picked
        options: TOYS.map(t => ({ id: t.kind, label: t.label, lang: SV })),
      },
      buildField: ChoiceField = {
        id: RcField.BUILD,
        kind: SetupFieldKind.CHOICE,
        label: 'Build',
        options: this.buildOptions(own),
        // the build mode on the toy picked, from the build picked, and back here as it closes
        action: {
          label: 'Bygg om',
          lang: SV,
          hint: 'Change its parts and guns, or save a build of your own.',
          command: `rc ${RC_BUILD}`,
        },
      };
    return {
      title: 'Lillebrors radiobilar',
      command: `rc ${RC_PLAY}`,
      start: 'Start',
      leave: 'Not now',
      compactLabel: 'Build',
      preview: values => ({ card: this.card(toyField, buildField, values) }),
      stage: this.stage,
      fields: [
        toyField,
        buildField,
        {
          id: RcField.ACTIVITY,
          kind: SetupFieldKind.CHOICE,
          label: 'What to do',
          look: ChoiceLook.CARDS,
          emphasis: SetupEmphasis.HERO, // what the screen is about once the toy is picked: big, a card each
          // each toy's own: free roam is one option a toy, all `free`, as only one toy's are shown at once
          options: TOYS.flatMap(t => this.activityOptions(t.kind)),
        },
      ],
    };
  }

  // what `kind` can do, each with its card's sketch: roam, its challenge, and for the plane in a room, a dogfight
  private activityOptions(kind: ToyKind): SetupOption[] {
    const toy = this.toyOfKind(kind),
      shownWhen = { field: RcField.TOY, is: [kind] },
      peers = this.g.peers();
    return [
      {
        id: RcActivity.FREE,
        label: 'Free roam',
        hint: `${toy.roam} it anywhere its signal reaches.`,
        detail: `About ${RANGE_M[kind]} m from the stand.`,
        sketch: this.sketchOf(kind, RcActivity.FREE),
        shownWhen,
      },
      this.challengeOption(kind),
      ...(kind === ToyKind.PLANE && peers !== null
        ? [
            {
              id: RcActivity.DOGFIGHT,
              label: DOGFIGHT.label,
              lang: SV,
              hint: DOGFIGHT.line,
              detail: peers ? `${peers} in your room.` : undefined,
              unavailable: peers ? undefined : DOGFIGHT.alone,
              sketch: this.sketchOf(kind, RcActivity.DOGFIGHT),
              shownWhen,
            },
          ]
        : []),
    ];
  }

  // the sketch on `kind`'s card for `activity`: the course's marks, or the signal's reach, over the streets round it
  private sketchOf(kind: ToyKind, activity: string): SetupSketch {
    const key = `${kind}:${activity}`,
      kept = this.sketches.get(key);
    if (kept) return kept;
    const stand = { kind: SketchMarkKind.START, x: RC_STAND_SPOT.x, z: RC_STAND_SPOT.z },
      { world } = this.g;
    let sketch: SetupSketch;
    if (activity !== CHALLENGE_OF[kind].id) {
      const r = RANGE_M[kind];
      sketch = sketchCourse(
        world,
        `Map: about ${r} m round the stand, as far as its signal reaches.`,
        [stand],
        SketchRoute.NONE,
        {
          x: stand.x,
          z: stand.z,
          r,
        },
      );
    } else if (kind === ToyKind.HELI) {
      const { pickup, drops } = KIOSK_ROUND;
      sketch = sketchCourse(
        world,
        `Map: the parcels by the stand, and ${drops.length} places round Torget to set them down.`,
        [
          stand,
          { kind: SketchMarkKind.PICKUP, x: pickup.x, z: pickup.z },
          ...drops.map(d => ({ kind: SketchMarkKind.DROP, x: d.x, z: d.z, radius: d.radiusM })),
        ],
      );
    } else {
      const course = kind === ToyKind.PLANE ? TORGET_RINGS : TORGET_TRIAL,
        ring = kind === ToyKind.PLANE ? SketchMarkKind.RING : SketchMarkKind.GATE;
      sketch = sketchCourse(
        world,
        kind === ToyKind.PLANE
          ? `Map: ${course.rings.length} rings in a loop over Torget.`
          : `Map: ${course.rings.length} gates in a loop round Torggrillen.`,
        [stand, ...course.rings.map(g => ({ kind: ring, x: g.x, z: g.z, h: g.h, radius: g.radiusM }))],
        SketchRoute.LOOP,
      );
    }
    this.sketches.set(key, sketch);
    return sketch;
  }

  // the toy `values` picks, and the build: the first toy and its own build when they name none
  private toyIn(values: SetupValues): ToyKind {
    const v = values[RcField.TOY];
    return TOYS.find(t => t.kind === v)?.kind ?? TOYS[0]!.kind;
  }

  private buildIn(values: SetupValues): string {
    const v = values[RcField.BUILD];
    return typeof v === 'string' ? v : STOCK_ID;
  }

  private toyOfKind(kind: ToyKind) {
    return TOYS.find(t => t.kind === kind)!;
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
    // the best of the top ten, the room's in a room, with who made it; the whole list is on the finish panel
    const c = CHALLENGE_OF[kind],
      [best] = this.g.records.standings(c.recordId, RecordOrder.LOWER, s => believableTime(s, c.parS) !== null),
      by = best?.who ? ` (${best.who})` : '';
    return {
      id: c.id,
      label: c.name,
      lang: SV, // Runt Torget, Lillebrors budfirma
      hint: CHALLENGE_LINE[kind],
      detail: `${best ? `Best ${secs(best.value)}${by}` : 'No time yet'} · par ${secs(c.parS)}`,
      sketch: this.sketchOf(kind, c.id),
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

  // `rc build`: the build mode on the toy, brought home to its stand, from the build named; as it closes, the screen
  // again on that toy, with what Prova put on it picked, or the build it started from
  private rebuild(toyWord?: string, buildWord?: string, activityWord?: string) {
    const toy = TOYS.find(t => t.kind === toyWord?.toLowerCase());
    if (!toy) return refuse(RC_REFUSAL.NO_SUCH_TOY, `Which toy? ${TOYS.map(t => t.kind).join(', ')}.`);
    const buildId = (buildWord ?? STOCK_ID).toLowerCase(),
      build = this.buildFor(toy.kind, buildId);
    if (!build) return refuse(RC_REFUSAL.NO_SUCH_BUILD, `No such build for the ${toy.label}.`);
    if (this.g.rc.building !== null) return refuse(RC_REFUSAL.SCREEN_BUSY, 'Close the workshop first.');
    const activity = activityWord?.toLowerCase() ?? this.values[RcField.ACTIVITY];
    this.g.rc.readyAt(toy.kind); // puts any remote down, and brings the toy to its stand, on its wheels or skids
    const opened = this.g.rc.openWorkshop({
      kind: toy.kind,
      build,
      back: tried => {
        this.values = {
          [RcField.TOY]: toy.kind,
          [RcField.BUILD]: (tried && this.idOf(toy.kind, tried)) ?? buildId,
          [RcField.ACTIVITY]: activity ?? RcActivity.FREE,
        };
        this.g.openSetup(this.setup(), this.values, RcField.BUILD); // on Bygg om again
      },
    });
    if (!opened) return refuse(RC_REFUSAL.SCREEN_BUSY, `The ${toy.label} can't be rebuilt now.`);
    return `${toy.label}: Bygg om.`;
  }

  // the screen's id for `build` on `kind`: its own, a ready-made one or one of yours, by its parts and ammo
  private idOf(kind: ToyKind, build: ToyBuild): string | null {
    const toy = this.toyOfKind(kind);
    if (sameBuild(toy.stock, build)) return STOCK_ID;
    const variant = Object.entries(VARIANT_BUILDS).find(([, b]) => sameBuild(b.build, build));
    if (variant && this.buildFor(kind, variantId(variant[0]))) return variantId(variant[0]);
    return this.g.builds.list().find(b => sameBuild(b.build, build))?.id ?? null;
  }

  private play(toyWord?: string, buildWord?: string, activityWord?: string) {
    const toy = TOYS.find(t => t.kind === toyWord?.toLowerCase());
    if (!toy) return refuse(RC_REFUSAL.NO_SUCH_TOY, `Which toy? ${TOYS.map(t => t.kind).join(', ')}.`);
    const build = this.buildFor(toy.kind, (buildWord ?? STOCK_ID).toLowerCase());
    if (!build) return refuse(RC_REFUSAL.NO_SUCH_BUILD, `No such build for the ${toy.label}.`);
    const activity = (activityWord ?? RcActivity.FREE).toLowerCase(),
      challenge = CHALLENGE_OF[toy.kind],
      isDogfight = toy.kind === ToyKind.PLANE && activity === RcActivity.DOGFIGHT && this.g.peers() !== null;
    if (activity !== RcActivity.FREE && activity !== challenge.id && !isDogfight)
      return refuse(RC_REFUSAL.NO_SUCH_ACTIVITY, `The ${toy.label} has ${this.activitiesOf(toy.kind).join(', ')}.`);
    // the dogfight is the room's toy-hits rule with others' planes up: there is nothing to it alone
    if (isDogfight && !this.g.peers()) return refuse(RC_REFUSAL.ALONE, DOGFIGHT.alone);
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
    if (isDogfight) return `${toy.label}: ${DOGFIGHT.label}.`;
    return this.picked.challenge ? `${toy.label}: ${challenge.name}.` : `${toy.label}: free roam.`;
  }

  // `rc play`'s third words for `kind`: free roam, its challenge, and for the plane in the multiplayer lab, the dogfight
  private activitiesOf(kind: ToyKind): string[] {
    return [
      RcActivity.FREE,
      CHALLENGE_OF[kind].id,
      ...(kind === ToyKind.PLANE && this.g.peers() !== null ? [RcActivity.DOGFIGHT] : []),
    ];
  }

  private complete(i: number, before: readonly string[]): readonly string[] {
    if (i === 0) return [RC_SETUP, RC_PLAY, RC_BUILD, RC_OFF, RC_BACK];
    if (before[0] !== RC_PLAY && before[0] !== RC_BUILD) return [];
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
    if (i === 3) return this.activitiesOf(toy.kind);
    return [];
  }
}
