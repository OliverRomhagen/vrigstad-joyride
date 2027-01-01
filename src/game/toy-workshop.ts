// A toy's build mode at its stand (#703): a workshop (workshop.ts) where you try another build of the RC toy in
// front of you, a ready-made one or part by part, see what it does to the toy's numbers, and Prova puts it on the toy.
// It costs nothing, so it has no till. Each gun mount on the chassis has a shelf, to put a gun on or leave empty, and the
// ammo its guns and pods fire has one, under the parts, while the build has a gun or a pod. A chassis with pylons (the helicopter's) has a
// shelf for each, to hang a missile launcher on or leave empty. No three.js, no DOM.
import { AMMOS, AmmoId, accepts } from './sim/ammo';
import { heliTopMs } from './sim/rc-heli';
import {
  buildAmmo,
  buildToy,
  CEILING_RANGE_M,
  carSpecOf,
  climbMs,
  DEFAULT_BUILDS,
  heliSpecOf,
  hoverClimbMs,
  MOUNTS,
  type NamedBuild,
  PYLONS,
  planeSpecOf,
  sameBuild,
  sameParts,
  TOY_PARTS,
  type ToyBuild,
  ToyMotion,
  type ToyPart,
  ToyPartKind,
  ToyRefusal,
  ToySlot,
  VARIANT_BUILDS,
} from './sim/toy-parts';
import type { VehicleSpec } from './sim/vehicle-spec';
import type { Workshop, WorkshopChoice, WorkshopStat, WorkshopTab } from './workshop';

/** The build mode's tabs: the ready-made builds, and the parts slot by slot. */
export const ToyTab = { BUILDS: 'builds', PARTS: 'parts' } as const;
export type ToyTab = (typeof ToyTab)[keyof typeof ToyTab];

/** Its shelves: the ready-made builds, a shelf per slot that has parts to pick, and the ammo its guns and pods fire. */
export const ToyShelf = {
  BUILDS: 'builds',
  CHASSIS: ToySlot.CHASSIS,
  MOTOR: ToySlot.MOTOR,
  LEFT_MOUNT: ToySlot.LEFT_MOUNT,
  RIGHT_MOUNT: ToySlot.RIGHT_MOUNT,
  LEFT_PYLON: ToySlot.LEFT_PYLON,
  RIGHT_PYLON: ToySlot.RIGHT_PYLON,
  AMMO: 'ammo',
} as const;
export type ToyShelf = (typeof ToyShelf)[keyof typeof ToyShelf];

const TABS: readonly WorkshopTab<ToyTab, ToyShelf>[] = [
  { id: ToyTab.BUILDS, label: 'Byggen', shelves: [ToyShelf.BUILDS] },
  {
    id: ToyTab.PARTS,
    label: 'Delar',
    shelves: [
      ToyShelf.CHASSIS,
      ToyShelf.MOTOR,
      ToyShelf.LEFT_MOUNT,
      ToyShelf.RIGHT_MOUNT,
      ToyShelf.LEFT_PYLON,
      ToyShelf.RIGHT_PYLON,
      ToyShelf.AMMO,
    ],
  },
];
const SHELF_LABELS: Readonly<Record<ToyShelf, string>> = {
  [ToyShelf.BUILDS]: 'Färdiga byggen',
  [ToyShelf.CHASSIS]: 'Chassi',
  [ToyShelf.MOTOR]: 'Motor',
  [ToyShelf.LEFT_MOUNT]: 'Vänster fäste',
  [ToyShelf.RIGHT_MOUNT]: 'Höger fäste',
  [ToyShelf.LEFT_PYLON]: 'Vänster balk',
  [ToyShelf.RIGHT_PYLON]: 'Höger balk',
  [ToyShelf.AMMO]: 'Ammo',
};
// what is said over each shelf's choices, while the build can be made
const SHELF_LINES: Readonly<Record<ToyShelf, string>> = {
  [ToyShelf.BUILDS]: 'Pick a ready-made build to try it, or put one together from the parts.',
  [ToyShelf.CHASSIS]: 'What the toy is built on: its weight, its drag and, on a plane, its wing.',
  [ToyShelf.MOTOR]: 'What pushes it. Any motor fits any chassis.',
  [ToyShelf.LEFT_MOUNT]: 'A gun on its left mount, or nothing: lighter without.',
  [ToyShelf.RIGHT_MOUNT]: 'A gun on its right mount, or nothing: lighter without.',
  [ToyShelf.LEFT_PYLON]: 'A pod of missiles under the left of its wing, straight or homing, or nothing.',
  [ToyShelf.RIGHT_PYLON]: 'A pod of missiles under the right of its wing, straight or homing, or nothing.',
  [ToyShelf.AMMO]:
    'What its guns and pods fire. In a room, only pang can shoot a plane down, and only when hits do damage.',
};

/** Why a build can't be tried, in words: said in place of the shelf's line, so it doesn't rest on a colour. */
export const REFUSAL_TEXT: Readonly<Record<ToyRefusal, string>> = {
  [ToyRefusal.UNKNOWN_PART]: 'One of its parts isn’t in the box. Pick another.',
  [ToyRefusal.WRONG_SLOT]: 'A part sits in a slot it doesn’t fit.',
  [ToyRefusal.NO_CHASSIS]: 'It needs a chassis to be built on.',
  [ToyRefusal.NO_MOTOR]: 'It needs a motor to move.',
  [ToyRefusal.NO_MOUNT]: 'Its chassis has no mount for one of its guns.',
  [ToyRefusal.NO_PYLON]: 'Its chassis has no pylon for one of its pods.',
  [ToyRefusal.NO_PULL]: 'Its motor has no pull: it would never move.',
  [ToyRefusal.UNPHYSICAL]: 'Its parts add up to no weight or no drag, which no toy can.',
  [ToyRefusal.NO_WINGS]: 'It has no wing to fly on.',
  [ToyRefusal.TOO_HEAVY]:
    'Too heavy for its motor: it would drop from your hand. Try a lighter chassis or a stronger motor.',
  [ToyRefusal.NO_GLIDE]: 'Too much drag: with the motor off it would stall instead of gliding. Try a cleaner chassis.',
  [ToyRefusal.WRONG_AMMO]: 'Its guns or pods don’t fire that ammo. Pick another.',
};

/** The name the toy's own build has on the builds shelf. */
const STOCK_NAME = 'Standard';
/** What an empty mount or pylon is called on its shelf. */
const EMPTY_NAME = 'Tom';
/** Each way of moving's own build, the builds shelf's first. */
const STOCK_OF: Readonly<Record<ToyMotion, ToyBuild>> = {
  [ToyMotion.ROLLS]: DEFAULT_BUILDS.RC_CAR,
  [ToyMotion.FLIES]: DEFAULT_BUILDS.RC_PLANE,
  [ToyMotion.HOVERS]: DEFAULT_BUILDS.RC_HELI,
};
/** What Prova's line says you do with each toy next. */
const VERB_OF: Readonly<Record<ToyMotion, string>> = {
  [ToyMotion.ROLLS]: 'drive',
  [ToyMotion.FLIES]: 'throw',
  [ToyMotion.HOVERS]: 'fly',
};
/** What picked parts that make no ready-made build are called. */
const OWN_BUILD_NAME = 'Eget bygge';

// where the stats' bars are full: a little past the fastest, strongest, heaviest builds there are
const BAR_TOP_KMH = 80,
  BAR_HOVER_TOP_KMH = 60,
  BAR_PULL_MS2 = 20,
  BAR_CLIMB_MS = 8,
  BAR_STALL_KMH = 40,
  BAR_ROLLING_KG = 2.5,
  BAR_FLYING_KG = 1.5,
  BAR_FLYING_CEILING_M = CEILING_RANGE_M[ToyMotion.FLIES][1], // the highest any build can climb
  BAR_HOVER_CEILING_M = CEILING_RANGE_M[ToyMotion.HOVERS][1];

/**
 * What a build does to a toy that moves as `motion` does, as the workshop's rows: from `from`'s numbers to `to`'s, each
 * with its bar. A rolling toy's are put on its own spec, `base`; a build that can't be made shows only `from`'s.
 */
export function toyStatRows(
  motion: ToyMotion,
  base: VehicleSpec | null,
  fromBuild: ToyBuild,
  toBuild: ToyBuild,
  parts: readonly ToyPart[] = TOY_PARTS,
): WorkshopStat[] {
  const from = buildToy(fromBuild, parts).numbers;
  if (!from) return [];
  const to = buildToy(toBuild, parts).numbers ?? from;
  // a row: `higher` when more is better
  const row = (label: string, a: number, b: number, top: number, fmt: (n: number) => string, higher = true) => ({
    label,
    from: fmt(a),
    to: fmt(b),
    fromShare: Math.min(1, a / top),
    toShare: Math.min(1, b / top),
    better: higher ? b >= a : b <= a,
  });
  if (motion === ToyMotion.ROLLS && base) {
    const [f, t] = [carSpecOf(base, from), carSpecOf(base, to)];
    return [
      row('Top speed', f.max * 3.6, t.max * 3.6, BAR_TOP_KMH, n => `${Math.round(n)} km/h`),
      row('Pull', f.acc, t.acc, BAR_PULL_MS2, n => `${n.toFixed(1)} m/s²`),
      row('Weight', from.massKg, to.massKg, BAR_ROLLING_KG, kg, false),
    ];
  }
  if (motion === ToyMotion.HOVERS) {
    const [f, t] = [heliSpecOf(from), heliSpecOf(to)];
    return [
      row('Climb', hoverClimbMs(from), hoverClimbMs(to), BAR_CLIMB_MS, n => `${n.toFixed(1)} m/s`),
      row('Top speed', heliTopMs(f) * 3.6, heliTopMs(t) * 3.6, BAR_HOVER_TOP_KMH, n => `${Math.round(n)} km/h`),
      row('Ceiling', f.CEILING_M, t.CEILING_M, BAR_HOVER_CEILING_M, metres),
      row('Weight', from.massKg, to.massKg, BAR_FLYING_KG, kg, false),
    ];
  }
  const [f, t] = [planeSpecOf(from), planeSpecOf(to)];
  return [
    row('Climb', climbMs(f), climbMs(t), BAR_CLIMB_MS, n => `${n.toFixed(1)} m/s`),
    // the slowest it flies with the motor off: where it stalls, and so how slowly it can come in to land
    row('Slowest glide', f.STALL_MS * 3.6, t.STALL_MS * 3.6, BAR_STALL_KMH, n => `${Math.round(n)} km/h`, false),
    // how high it climbs before its motor's pull fades out: the light, big-winged builds go highest
    row('Ceiling', f.CEILING_M, t.CEILING_M, BAR_FLYING_CEILING_M, metres),
    row('Weight', from.massKg, to.massKg, BAR_FLYING_KG, kg, false),
  ];
}

/** The toy in front of you, as the build mode works on it. */
export interface ToyOnStand {
  readonly name: string; // what the plate beside the sign calls it
  readonly motion: ToyMotion;
  readonly build: ToyBuild; // what it is built of now
  /** A rolling toy's own spec, which its build's numbers are put on; unused for a flying or hovering one. */
  readonly base: VehicleSpec | null;
}

/** What the build mode reads from the rest of the game. */
export interface ToyWorkshopDeps {
  /** The part catalogue; a test passes its own. */
  parts?: readonly ToyPart[];
  /** Your own builds (toy-builds-store.ts), shelved after the ready-made ones; none when left out. */
  ownBuilds?(): readonly NamedBuild[];
  /**
   * Keeps a build Prova put on a toy that is none of the shelf's, as one of yours: the build as kept, and whether it lasts
   * past this visit (false while the browser refuses to save it), or null
   */
  keepOwn?(build: ToyBuild): { readonly build: NamedBuild; readonly kept: boolean } | null;
}

type Choice = { choice: WorkshopChoice; set(): void };

/** What fires a build's ammo: its guns and its pods, each of which must take it; none on an unarmed build. */
const firersOf = (build: ToyBuild, parts: readonly ToyPart[]) =>
  [...MOUNTS, ...PYLONS]
    .map(s => parts.find(p => p.id === build[s]))
    .filter(p => p?.kind === ToyPartKind.GUN || p?.kind === ToyPartKind.LAUNCHER)
    .filter(p => p !== undefined);
const kg = (n: number) => `${n.toFixed(2)} kg`;
const metres = (n: number) => `${Math.round(n)} m`;

/**
 * The one shelf build that is `build`: the one with its parts and its ammo, as the store keeps them apart, else the
 * first with its parts, for a stock build with other ammo that isn't kept as one of yours.
 */
const matchOf = (builds: readonly NamedBuild[], build: ToyBuild) =>
  builds.find(b => sameBuild(b.build, build)) ?? builds.find(b => sameParts(b.build, build));

/** The build mode's state: the toy in front of you, and the build you try on it. */
export class ToyWorkshop implements Workshop<ToyTab, ToyShelf> {
  private readonly parts: readonly ToyPart[];
  private readonly g: ToyWorkshopDeps;
  private toy: ToyOnStand | null = null; // the toy it was last opened on: kept after it closes, for Prova
  private opened = false;
  private want: { -readonly [K in keyof ToyBuild]: ToyBuild[K] } = {};
  private apply: ((build: ToyBuild) => boolean) | null = null;
  private shownBuild: ToyBuild = {}; // a copy of what you try, made again when `version` moves past `shownAt`
  private shownAt = -1;
  tab: ToyTab = ToyTab.BUILDS;
  shelf: ToyShelf = ToyShelf.BUILDS;
  version = 0; // goes up whenever what the screen draws changes

  constructor(g: ToyWorkshopDeps = {}) {
    this.g = g;
    this.parts = g.parts ?? TOY_PARTS;
  }

  get isOpen() {
    return this.opened;
  }

  /** The toy you work on. */
  get subject(): string {
    return this.toy?.name ?? '';
  }

  /** Opens on `toy`; `apply` puts a build on it when you press Prova, and says whether it took. */
  open(toy: ToyOnStand, apply: (build: ToyBuild) => boolean) {
    this.toy = toy;
    this.opened = true;
    this.want = { ...toy.build };
    this.apply = apply;
    this.tab = ToyTab.BUILDS;
    this.shelf = ToyShelf.BUILDS;
    this.version++;
  }

  /** Closes, leaving the toy as it was. What you tried stays, for Prova, which the screen runs after closing. */
  close() {
    if (!this.opened) return;
    this.opened = false;
    this.version++;
  }

  /**
   * Prova, after the screen closed it: puts the build you tried on the toy. Says what it did, or null when the build
   * can't be made or the toy refused it.
   */
  tryOn(): string | null {
    const toy = this.toy,
      apply = this.apply;
    this.apply = null; // once: a second Prova would need the build mode opened again
    if (!toy || !apply || this.refusal || !apply({ ...this.want })) return null;
    // parts and ammo that make none of the shelf's builds are kept as one of yours, to pick again, at Lillebror's too:
    // compared as the store compares them (sameBuild), so a stock toy with other ammo is kept
    const isOwn = !this.builds().some(b => sameBuild(b.build, this.want)),
      kept = isOwn ? this.g.keepOwn?.({ ...this.want }) : null,
      verb = VERB_OF[toy.motion],
      ammo = firersOf(this.want, this.parts).length ? `, ${this.pickedName(ToyShelf.AMMO).toLowerCase()}` : '',
      name = kept
        ? `${kept.build.name}, ${kept.kept ? 'kept' : 'kept for this visit'}`
        : this.pickedName(ToyShelf.BUILDS);
    return `${toy.name}: ${name}${ammo}. E to ${verb} it.`;
  }

  /**
   * The build to draw on the toy while the build mode is open, so it changes as you pick: what you try, or the toy's own
   * while what you try has no chassis to fit the parts to. A new object after each pick, as the meshes compare by it.
   */
  get shown(): ToyBuild | null {
    if (!this.opened || !this.toy) return null;
    if (!this.want[ToySlot.CHASSIS]) return this.toy.build;
    if (this.shownAt !== this.version) {
      this.shownBuild = { ...this.want };
      this.shownAt = this.version;
    }
    return this.shownBuild;
  }

  /** Why the build you try can't be made, or null when it can. */
  get refusal(): ToyRefusal | null {
    return buildToy(this.want, this.parts).refusal;
  }

  tabs(): readonly WorkshopTab<ToyTab, ToyShelf>[] {
    return TABS;
  }
  setTab(id: ToyTab) {
    const tab = TABS.find(t => t.id === id);
    if (!tab) return;
    this.tab = id;
    this.shelf = tab.shelves[0]!;
    this.version++;
  }
  stepTab(d: 1 | -1) {
    const i = TABS.findIndex(t => t.id === this.tab);
    this.setTab(TABS[(i + d + TABS.length) % TABS.length]!.id);
  }
  shelves(): readonly ToyShelf[] {
    const all = (TABS.find(t => t.id === this.tab) ?? TABS[0]!).shelves,
      chassis = this.parts.find(p => p.id === this.want[ToySlot.CHASSIS]),
      isChassis = chassis?.kind === ToyPartKind.CHASSIS,
      missing = [...MOUNTS.slice(isChassis ? chassis.mounts : 0), ...PYLONS.slice(isChassis ? chassis.pylons : 0)];
    // the ammo only for a build with guns or pods to fire it; a mount's or a pylon's shelf only on a chassis that has it
    return all.filter(
      s => (s !== ToyShelf.AMMO || firersOf(this.want, this.parts).length > 0) && !missing.some(m => m === s),
    );
  }
  shelfLabel(s: ToyShelf): string {
    return SHELF_LABELS[s];
  }
  setShelf(s: ToyShelf) {
    this.shelf = s;
    this.version++;
  }
  stepShelf(d: 1 | -1) {
    const shelves = this.shelves(),
      i = shelves.indexOf(this.shelf);
    this.setShelf(shelves[(i + d + shelves.length) % shelves.length]!);
  }

  pickedName(s: ToyShelf): string {
    if (s === ToyShelf.BUILDS) return matchOf(this.builds(), this.want)?.name ?? OWN_BUILD_NAME;
    if (s === ToyShelf.AMMO) return AMMOS.find(a => a.id === buildAmmo(this.want))?.name ?? '';
    return this.parts.find(p => p.id === this.want[s])?.name ?? (isHanger(s) ? EMPTY_NAME : '');
  }
  changed(s: ToyShelf): boolean {
    const own = this.toy?.build;
    if (!own) return false;
    if (s === ToyShelf.BUILDS) return !sameBuild(own, this.want);
    if (s === ToyShelf.AMMO) return buildAmmo(own) !== buildAmmo(this.want);
    return own[s] !== this.want[s];
  }

  choices(): WorkshopChoice[] {
    return this.shelfChoices().map(c => c.choice);
  }
  pick(i: number) {
    const c = this.shelfChoices()[i];
    if (!c || c.choice.locked) return;
    c.set();
    this.version++;
  }

  line(): string {
    const refusal = this.refusal;
    return refusal ? REFUSAL_TEXT[refusal] : SHELF_LINES[this.shelf];
  }
  note() {
    return null;
  }

  /** What the build you try does to the toy: from its own build's numbers to the tried one's. */
  stats(): WorkshopStat[] {
    const toy = this.toy;
    return toy ? toyStatRows(toy.motion, toy.base, toy.build, this.want, this.parts) : [];
  }

  // the builds that move as the toy does: its own build first, then the ready-made ones, then yours
  private builds(): NamedBuild[] {
    const toy = this.toy;
    if (!toy) return [];
    return [
      { name: STOCK_NAME, build: STOCK_OF[toy.motion] },
      ...Object.values(VARIANT_BUILDS),
      ...(this.g.ownBuilds?.() ?? []),
    ].filter(b => this.motionOf(b.build) === toy.motion);
  }

  private motionOf(build: ToyBuild): ToyMotion | null {
    const chassis = this.parts.find(p => p.id === build[ToySlot.CHASSIS]);
    return chassis?.kind === ToyPartKind.CHASSIS ? chassis.motion : null;
  }

  // the choices on the open shelf, each with what picking it does
  private shelfChoices(): Choice[] {
    const toy = this.toy;
    if (!toy) return [];
    const choice = (name: string, help: string, own: boolean, picked: boolean): WorkshopChoice => ({
      name,
      help,
      price: own ? 'Fitted' : '',
      swatch: null,
      picked,
      locked: false,
    });
    if (this.shelf === ToyShelf.BUILDS) {
      const builds = this.builds(),
        fitted = matchOf(builds, toy.build),
        picked = matchOf(builds, this.want);
      return builds.map(b => ({
        choice: choice(b.name, this.partsLine(b.build), b === fitted, b === picked),
        set: () => {
          // the ammo picked stays, for a build with guns or pods to fire it
          const { ammo } = this.want;
          this.want = { ...b.build };
          if (ammo && firersOf(b.build, this.parts).length) this.want.ammo = ammo;
        },
      }));
    }
    if (this.shelf === ToyShelf.AMMO) {
      // only what every gun and pod fires, as the build is refused otherwise
      const firers = firersOf(this.want, this.parts);
      return AMMOS.filter(a => firers.length && firers.every(f => accepts(f, a.id)) && AMMO_HELP[a.id]).map(a => ({
        choice: {
          ...choice(a.name, AMMO_HELP[a.id] ?? '', buildAmmo(toy.build) === a.id, buildAmmo(this.want) === a.id),
          swatch: a.colours[0],
        },
        set: () => {
          this.want = { ...this.want, ammo: a.id };
        },
      }));
    }
    const slot = this.shelf;
    if (isHanger(slot)) {
      // a mount's guns or a pylon's launchers, and the slot left empty; with no guns or pods left, their ammo goes
      const isMount = MOUNTS.some(m => m === slot),
        empty: Choice = {
          choice: choice(
            EMPTY_NAME,
            isMount
              ? 'Nothing here: lighter, and no gun on this side.'
              : 'Nothing hangs here: lighter, and no missiles from this side.',
            !toy.build[slot],
            !this.want[slot],
          ),
          set: () => {
            const want = { ...this.want };
            delete want[slot];
            if (!firersOf(want, this.parts).length) delete want.ammo;
            this.want = want;
          },
        };
      return [
        empty,
        ...this.parts
          .filter(p => p.kind === (isMount ? ToyPartKind.GUN : ToyPartKind.LAUNCHER))
          .map(p => ({
            choice: choice(p.name, partHelp(p), toy.build[slot] === p.id, this.want[slot] === p.id),
            set: () => {
              this.want = { ...this.want, [slot]: p.id };
            },
          })),
      ];
    }
    // a chassis that moves another way would make the toy another toy: not at its stand yet
    return this.parts
      .filter(
        p =>
          slot === ToySlot.CHASSIS
            ? p.kind === ToyPartKind.CHASSIS && p.motion === toy.motion
            : p.kind === ToyPartKind.MOTOR && (!p.only || p.only === toy.motion), // the rotor only on a helicopter
      )
      .map(p => ({
        choice: choice(p.name, partHelp(p), toy.build[slot] === p.id, this.want[slot] === p.id),
        set: () => {
          this.want = { ...this.want, [slot]: p.id };
          // a chassis with fewer mounts or pylons takes the guns and pods past them off, rather than refuse the build;
          // with no guns or pods, their ammo
          if (p.kind === ToyPartKind.CHASSIS) {
            for (const m of MOUNTS.slice(p.mounts)) delete this.want[m];
            for (const m of PYLONS.slice(p.pylons)) delete this.want[m];
          }
          if (!firersOf(this.want, this.parts).length) delete this.want.ammo;
        },
      }));
  }

  // a build's parts, as its row's help: its guns and pods too, when it has any
  private partsLine(build: ToyBuild) {
    const named = (s: ToySlot) => this.parts.find(p => p.id === build[s])?.name ?? '–',
      guns = MOUNTS.filter(m => build[m]);
    return [
      named(ToySlot.CHASSIS),
      named(ToySlot.MOTOR),
      ...(guns.length ? [`${guns.length} × ${named(guns[0]!)}`] : []),
      ...PYLONS.filter(m => build[m]).map(named),
    ].join(' · ');
  }
}

/**
 * What each ammo the shelf offers does to a plane in a room, as its row's help. Only these are offered: dans, which a gun
 * would fire, does nothing to a plane yet, so it isn't on the shelf.
 */
const AMMO_HELP: Readonly<Partial<Record<AmmoId, string>>> = {
  [AmmoId.GEGGA]: 'Paints a plane and knocks it about. Never shoots one down.',
  [AmmoId.PANG]: 'Wears a plane down until it spirals out of the sky.',
};

// a part's numbers, as its row's help
function partHelp(p: ToyPart): string {
  const g = `${Math.round(p.massKg * 1000)} g`;
  if (p.kind === ToyPartKind.MOTOR) return `${p.thrustN} N of thrust · ${g}`;
  if (p.kind === ToyPartKind.GUN) return `${Math.round(1 / p.coolS)} shots a second · ${g}`;
  if (p.kind === ToyPartKind.LAUNCHER)
    return `${p.homing ? 'Homing' : 'Straight'} · one every ${p.coolS.toFixed(1)} s · ${g}`;
  return p.wingM2 > 0 ? `${p.wingM2} m² of wing · ${g}` : g;
}

// whether a shelf is a gun mount's or a pylon's, whose choices are its guns or launchers and leaving it empty
const isHanger = (s: ToyShelf): s is (typeof MOUNTS)[number] | (typeof PYLONS)[number] =>
  MOUNTS.some(m => m === s) || PYLONS.some(p => p === s);
