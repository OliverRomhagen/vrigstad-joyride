// The gun bench at the range (#511): a workshop (workshop.ts) where you take the gun in your hand apart and put it
// together again, part by part or as a ready-made build, and Prova gives it back to you built that way (Pickadoll.fit).
// The body stays in the vise: it is the frame every other part mounts on, so taking the gun apart lays the rest on the
// mat, and picking another body moves the parts on the gun across to it. Parts cost nothing here, as a toy's build mode.
// No three.js, no DOM: the screen is gun-bench-stand.ts, the bench and the gun in its vise render/gun-bench.ts.
import {
  GUN_BUILDS,
  GunBarrel,
  GunBody,
  type GunBuild,
  GunCharm,
  GunFeed,
  GunMuzzle,
  GunPower,
  GunSight,
  GunSlot,
  GunUnder,
  NAMED_BUILDS,
} from './sim/gun-builds';
import { GUN_STAT_ROWS, type GunStats, gunStats } from './sim/gun-stats';
import { WEAPONS, WeaponId } from './sim/shots';
import type { Workshop, WorkshopChoice, WorkshopStat, WorkshopTab } from './workshop';

/** The bench's tabs: the ready-made builds, and the parts slot by slot. */
export const BenchTab = { BUILDS: 'builds', PARTS: 'parts' } as const;
export type BenchTab = (typeof BenchTab)[keyof typeof BenchTab];

/** Its shelves: the ready-made builds, and one per slot, named as the slots are. */
export const BenchShelf = { BUILDS: 'builds', ...GunSlot } as const;
export type BenchShelf = (typeof BenchShelf)[keyof typeof BenchShelf];

/** The slots that can come off the body, in the order they go back on: the ones a gun can't fire without first. */
const { BODY: _body, ...BenchSlot } = GunSlot;
type BenchSlot = (typeof BenchSlot)[keyof typeof BenchSlot];
const BENCH_SLOTS: readonly BenchSlot[] = Object.values(BenchSlot);
/** the slots a gun can't fire without: the rest come off as their "none" */
const NEEDED: readonly BenchSlot[] = [BenchSlot.BARREL, BenchSlot.FEED, BenchSlot.POWER];

/** A build in the vise: its barrel, feed and power can be off it, lying on the mat. */
export type ViseBuild = Omit<GunBuild, 'barrel' | 'feed' | 'power'> & {
  readonly barrel: GunBarrel | null;
  readonly feed: GunFeed | null;
  readonly power: GunPower | null;
};

/** Why the build in the vise can't be tried. */
export const BenchRefusal = {
  NO_BARREL: 'no-barrel',
  NO_FEED: 'no-feed',
  NO_POWER: 'no-power',
  WONT_FIT: 'wont-fit', // its parts refuse to go together (gun-stats.ts)
} as const;
export type BenchRefusal = (typeof BenchRefusal)[keyof typeof BenchRefusal];

/** Why it can't be tried, in words: said in place of the shelf's line, so it doesn't rest on a colour. */
const BENCH_REFUSAL_TEXT: Readonly<Record<BenchRefusal, string>> = {
  [BenchRefusal.NO_BARREL]: 'Fit a barrel: the shot has nowhere to leave from.',
  [BenchRefusal.NO_FEED]: 'Fit a feed: nothing holds the paintballs.',
  [BenchRefusal.NO_POWER]: 'Fit a power source: nothing drives the shot.',
  [BenchRefusal.WONT_FIT]: 'Those parts don’t go together. Pick another.',
};
const MISSING: Readonly<Record<string, BenchRefusal>> = {
  [BenchSlot.BARREL]: BenchRefusal.NO_BARREL,
  [BenchSlot.FEED]: BenchRefusal.NO_FEED,
  [BenchSlot.POWER]: BenchRefusal.NO_POWER,
};

/** A part on a shelf: what it is called, and what it does to the gun, in a line. */
interface PartInfo {
  readonly name: string;
  readonly help: string;
}

// The parts the bench has, by slot. The minigun's (Förrådet's receiver, its rotary barrel and ammo can) aren't on it:
// the rotary barrel goes on Förrådet alone, and nothing else is forbidden
const BODIES: Readonly<Partial<Record<GunBody, PartInfo>>> = {
  [GunBody.KIOSKEN]: { name: 'Kiosken’s pistol', help: 'One-handed, the quickest trigger' },
  [GunBody.SKROTEN]: { name: 'Skroten’s sprayer', help: 'Welded from scrap: slow, and it wanders' },
  [GunBody.JAKTLAGET]: { name: 'Jaktlaget’s rifle', help: 'Walnut and twine: a steady two-handed gun' },
  [GunBody.SMEDJAN]: { name: 'Smedjan’s pump', help: 'Black iron and ash: pump it between shots' },
  [GunBody.EPA]: { name: 'EPA-gänget’s semi-auto', help: 'Cycles itself: twice as quick as the pump' },
  [GunBody.KARBIN]: { name: 'Förrådet’s carbine', help: 'Army surplus: a quick, steady two-handed gun' },
};
const BARRELS: Readonly<Partial<Record<GunBarrel, PartInfo>>> = {
  [GunBarrel.SHORT]: { name: 'Short barrel', help: 'One fast, big blot' },
  [GunBarrel.LONG]: { name: 'Long barrel', help: 'The fastest, straightest shot, slow to reload' },
  [GunBarrel.DOUBLE]: { name: 'Double barrel', help: 'Eight pellets in a wide spray' },
  [GunBarrel.VENT_RIB]: { name: 'Vent-rib barrel', help: 'Eight pellets, faster and tighter than the double' },
  [GunBarrel.CARBINE]: { name: 'Carbine barrel', help: 'A fast, tight shot at the body’s own pace' },
  [GunBarrel.PEA]: { name: 'Pea shower', help: 'Seven peas that rain near what you aim at' },
  [GunBarrel.SPRING]: { name: 'Spring barrel', help: 'A slow shot that bounces three times' },
};
const FEEDS: Readonly<Partial<Record<GunFeed, PartInfo>>> = {
  [GunFeed.TUBE]: { name: 'Tube', help: 'One shot a pull' },
  [GunFeed.JAR]: { name: 'Jar', help: 'One shot a pull' },
  [GunFeed.JAM_JAR]: { name: 'Jam jar', help: 'Three shots a pull, each a little thinner' },
  [GunFeed.CURVED_MAG]: { name: 'Curved magazine', help: 'Keeps firing while you hold the trigger' },
};
const POWERS: Readonly<Record<GunPower, PartInfo>> = {
  [GunPower.CARTRIDGE]: { name: 'Gas cartridge', help: 'Plain: changes nothing' },
  [GunPower.BOTTLE]: { name: 'Gas bottle', help: 'Plain: changes nothing' },
  [GunPower.GASOL]: { name: 'Gasol tank', help: 'Five times the speed, far bigger blots, half the pace' },
};
const SIGHTS: Readonly<Record<GunSight, PartInfo>> = {
  [GunSight.NONE]: { name: 'No sight', help: '' },
  [GunSight.IRON]: { name: 'Iron sights', help: 'Halves the spread' },
  [GunSight.HOLO]: { name: 'Holo sight', help: 'Steadier still, without zooming in' },
  [GunSight.SHORT_SCOPE]: { name: 'Short scope', help: 'Zooms 3 times and halves the spread' },
  [GunSight.SCOPE]: { name: 'Scope', help: 'Zooms 8 times: the shot goes where the cross is' },
  [GunSight.SUPER]: { name: 'Super scope', help: 'Homes the shots on what you aim at' },
};
const UNDERS: Readonly<Record<GunUnder, PartInfo>> = {
  [GunUnder.NONE]: { name: 'Nothing under', help: '' },
  [GunUnder.GRIP]: { name: 'Front grip', help: 'Steadier fire' },
  [GunUnder.LEGS]: { name: 'Legs', help: 'Halves the spread' },
};
const CHARMS: Readonly<Record<GunCharm, PartInfo>> = {
  [GunCharm.NONE]: { name: 'No charm', help: '' },
  [GunCharm.DUCK_CALL]: { name: 'Duck call', help: 'Only looks: a hunter’s keepsake' },
};
const MUZZLES: Readonly<Record<GunMuzzle, PartInfo>> = {
  [GunMuzzle.NONE]: { name: 'Bare muzzle', help: '' },
  [GunMuzzle.SUPPRESSOR]: {
    name: 'Suppressor',
    help: 'Heard only close by, but flies and fires slower. Fits a single barrel',
  },
};
const PARTS = {
  [BenchShelf.BODY]: BODIES,
  [BenchShelf.BARREL]: BARRELS,
  [BenchShelf.FEED]: FEEDS,
  [BenchShelf.POWER]: POWERS,
  [BenchShelf.SIGHT]: SIGHTS,
  [BenchShelf.UNDER]: UNDERS,
  [BenchShelf.CHARM]: CHARMS,
  [BenchShelf.MUZZLE]: MUZZLES,
} as const;
type PartShelf = keyof typeof PARTS;

const TABS: readonly WorkshopTab<BenchTab, BenchShelf>[] = [
  { id: BenchTab.BUILDS, label: 'Byggen', shelves: [BenchShelf.BUILDS] },
  {
    id: BenchTab.PARTS,
    label: 'Delar',
    shelves: [
      BenchShelf.BODY,
      BenchShelf.BARREL,
      BenchShelf.FEED,
      BenchShelf.POWER,
      BenchShelf.SIGHT,
      BenchShelf.UNDER,
      BenchShelf.MUZZLE,
      BenchShelf.CHARM,
    ],
  },
];
const SHELF_LABELS: Readonly<Record<BenchShelf, string>> = {
  [BenchShelf.BUILDS]: 'Färdiga byggen',
  [BenchShelf.BODY]: 'Body',
  [BenchShelf.BARREL]: 'Barrel',
  [BenchShelf.FEED]: 'Feed',
  [BenchShelf.POWER]: 'Power',
  [BenchShelf.SIGHT]: 'Sight',
  [BenchShelf.UNDER]: 'Under the barrel',
  [BenchShelf.CHARM]: 'Charm',
  [BenchShelf.MUZZLE]: 'Muzzle',
};
const SHELF_LINES: Readonly<Record<BenchShelf, string>> = {
  [BenchShelf.BUILDS]: 'Pick a ready-made build to put the gun together as one.',
  [BenchShelf.BODY]: 'The frame in the vise. The parts on it move across to the new one.',
  [BenchShelf.BARREL]: 'How the shot leaves: its speed, its spread and how many.',
  [BenchShelf.FEED]: 'What holds the paintballs, and how many go at a pull.',
  [BenchShelf.POWER]: 'What drives the shot.',
  [BenchShelf.SIGHT]: 'How you aim: a steadier shot, or a zoom.',
  [BenchShelf.UNDER]: 'Something under the barrel to steady it.',
  [BenchShelf.CHARM]: 'Something that hangs on the side.',
  [BenchShelf.MUZZLE]: 'What goes on the barrel’s end: something to quiet the shot.',
};
/** said once the gun is apart and nothing is back on it yet */
const START_LINE = 'Start with the barrel.';

/** The bench's tool that takes the gun apart, at any time: on the screen, over Prova and Avbryt (gun-bench-stand.ts). */
export const TAKE_APART = {
  name: 'Ta isär',
  help: 'Every part but the body comes off onto the mat',
  whyDisabled: 'Every part but the body is already off', // said while it's greyed out
} as const;
/** What a build that is no ready-made one is called. */
export const OWN_BUILD_NAME = 'Eget bygge';
/** shown for a number the gun in the vise doesn't have yet: it can't fire */
const NO_NUMBER = '—';

/** The gun on the bench: which weapon it is, what it is called and how it is built now. */
export interface GunOnBench {
  readonly weapon: WeaponId;
  readonly name: string;
  readonly build: GunBuild;
}

/** The parts of a build in the vise, or null while one it can't fire without is off. */
export function wholeBuild(v: ViseBuild): GunBuild | null {
  const { barrel, feed, power } = v;
  return barrel && feed && power ? { ...v, barrel, feed, power } : null;
}

/** Whether the bench works on `weapon`: a gun built from parts, but for the minigun, whose parts it doesn't have. */
export const onBench = (weapon: string): weapon is WeaponId =>
  weapon !== WeaponId.MINIGUN && GUN_BUILDS[weapon as WeaponId] !== undefined;

/** the parts that are a slot's "none": a sight, an under-barrel part, a charm or a muzzle part that isn't there */
const NONES: ReadonlySet<string> = new Set([GunSight.NONE, GunUnder.NONE, GunCharm.NONE, GunMuzzle.NONE]);

/** The slot's part in a build in the vise, null when it's off (a needed slot) or its "none" (the rest). */
export function partIn(v: ViseBuild, s: Exclude<GunSlot, typeof GunSlot.BODY>): string | null {
  const part = v[s];
  return part === null || NONES.has(part) ? null : part;
}

/** A build's "none" for a slot that can come off: null for the ones a gun needs, the slot's own "none" for the rest. */
const offOf = (s: BenchSlot) =>
  s === BenchSlot.SIGHT
    ? GunSight.NONE
    : s === BenchSlot.UNDER
      ? GunUnder.NONE
      : s === BenchSlot.CHARM
        ? GunCharm.NONE
        : s === BenchSlot.MUZZLE
          ? GunMuzzle.NONE
          : null;

type Choice = { choice: WorkshopChoice; set(): void };

/** The bench's state: the gun you brought, and the build in the vise. */
export class GunBench implements Workshop<BenchTab, BenchShelf> {
  private gun: GunOnBench | null = null; // the gun it was last opened on: kept after it closes, for Prova
  private opened = false;
  private vise: ViseBuild | null = null;
  private applyBuild: ((build: GunBuild) => boolean) | null = null;
  tab: BenchTab = BenchTab.BUILDS;
  shelf: BenchShelf = BenchShelf.BUILDS;
  version = 0; // goes up whenever what the screen draws changes

  get isOpen() {
    return this.opened;
  }

  /** The gun you work on, as the plate beside the sign names it. */
  get subject(): string {
    return this.gun?.name ?? '';
  }

  /** The weapon on the bench while it's open, or null. */
  get weapon(): WeaponId | null {
    return this.opened ? (this.gun?.weapon ?? null) : null;
  }

  /**
   * The build in the vise while the bench is open, or null: a new object after every change, so what draws it can
   * compare by it.
   */
  get shown(): ViseBuild | null {
    return this.opened ? this.vise : null;
  }

  /** How many of the parts a gun can't fire without are off it (0–3), for the test hook and the screen's line. */
  get missing(): number {
    const v = this.vise;
    return v ? NEEDED.filter(s => !v[s]).length : 0;
  }

  /** Opens on `gun`, as it is built now; `applyBuild` puts a build on it when you press Prova, and says whether it took. */
  open(gun: GunOnBench, applyBuild: (build: GunBuild) => boolean) {
    this.gun = gun;
    this.opened = true;
    this.vise = { ...gun.build };
    this.applyBuild = applyBuild;
    this.tab = BenchTab.BUILDS;
    this.shelf = BenchShelf.BUILDS;
    this.version++;
  }

  /** Closes, leaving the gun as you brought it. The build in the vise stays, for Prova, which runs after closing. */
  close() {
    if (!this.opened) return;
    this.opened = false;
    this.version++;
  }

  /**
   * Prova, after the screen closed the bench: puts the build in the vise on the gun. Says what it did, or null when it
   * can't fire yet or the gun refused it.
   */
  tryOn(): string | null {
    const gun = this.gun,
      applyBuild = this.applyBuild,
      build = this.vise && wholeBuild(this.vise);
    this.applyBuild = null; // once: a second Prova needs the bench opened again
    if (!gun || !applyBuild || !build || this.refusal || !applyBuild(build)) return null;
    return `${gun.name}: ${this.pickedName(BenchShelf.BUILDS)}. Try it on the boards.`;
  }

  /** Why the build in the vise can't be tried, or null when it can. */
  get refusal(): BenchRefusal | null {
    const v = this.vise;
    if (!v) return null;
    const off = NEEDED.find(s => !v[s]);
    if (off) return MISSING[off];
    const whole = wholeBuild(v);
    return whole && gunStats(whole).refusal ? BenchRefusal.WONT_FIT : null;
  }

  tabs(): readonly WorkshopTab<BenchTab, BenchShelf>[] {
    return TABS;
  }
  setTab(id: BenchTab) {
    const tab = TABS.find(t => t.id === id);
    if (!tab) return;
    this.tab = id;
    // the parts tab opens on the first slot the gun needs, when one is off
    this.shelf = id === BenchTab.PARTS ? (this.firstOff() ?? tab.shelves[0]) : tab.shelves[0];
    this.version++;
  }
  stepTab(d: 1 | -1) {
    const i = TABS.findIndex(t => t.id === this.tab);
    this.setTab(TABS[(i + d + TABS.length) % TABS.length].id);
  }
  shelves(): readonly BenchShelf[] {
    return (TABS.find(t => t.id === this.tab) ?? TABS[0]).shelves;
  }
  shelfLabel(s: BenchShelf): string {
    return SHELF_LABELS[s];
  }
  setShelf(s: BenchShelf) {
    this.shelf = s;
    this.version++;
  }
  stepShelf(d: 1 | -1) {
    const shelves = this.shelves(),
      i = shelves.indexOf(this.shelf);
    this.setShelf(shelves[(i + d + shelves.length) % shelves.length]);
  }

  pickedName(s: BenchShelf): string {
    const v = this.vise;
    if (!v) return '';
    if (s === BenchShelf.BUILDS) {
      const whole = wholeBuild(v);
      return (whole && this.builds().find(b => sameParts(b.build, whole))?.name) ?? OWN_BUILD_NAME;
    }
    if (s === BenchShelf.BODY) return BODIES[v.body]?.name ?? '';
    const part = v[s];
    return part === null ? 'Off' : (infoOf(s, part)?.name ?? '');
  }
  changed(s: BenchShelf): boolean {
    const own = this.gun?.build,
      v = this.vise;
    if (!own || !v) return false;
    if (s === BenchShelf.BUILDS) {
      const whole = wholeBuild(v);
      return !whole || !sameParts(own, whole);
    }
    return own[s] !== v[s];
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
    if (refusal && this.missing === NEEDED.length) return START_LINE;
    return refusal ? BENCH_REFUSAL_TEXT[refusal] : SHELF_LINES[this.shelf];
  }
  note() {
    return null;
  }

  /** What the build in the vise does to the gun: from the numbers it had to the vise's, none while it can't fire. */
  stats(): WorkshopStat[] {
    const gun = this.gun,
      v = this.vise;
    if (!gun || !v) return [];
    const from = gunStats(gun.build).stats;
    if (!from) return [];
    const whole = wholeBuild(v),
      to = whole ? gunStats(whole).stats : null;
    // a row: `higher` when more is better
    const row = (
      label: string,
      of: (s: GunStats) => number,
      top: number,
      fmt: (n: number, s: GunStats) => string,
      higher = true,
    ): WorkshopStat => {
      const a = of(from),
        b = to ? of(to) : null;
      return {
        label,
        from: fmt(a, from),
        to: b === null || !to ? NO_NUMBER : fmt(b, to),
        fromShare: Math.min(1, a / top),
        toShare: b === null ? 0 : Math.min(1, b / top),
        better: b !== null && (higher ? b >= a : b <= a),
      };
    };
    return [
      row(
        GUN_STAT_ROWS.RATE.label,
        s => s.splat.burst / s.splat.beatS,
        GUN_STAT_ROWS.RATE.top,
        (n, s) => `${n.toFixed(1)}${s.auto ? ' auto' : ''}`,
      ),
      row(
        GUN_STAT_ROWS.PELLETS.label,
        s => s.splat.blots * s.splat.burst,
        GUN_STAT_ROWS.PELLETS.top,
        n => `${Math.round(n)}`,
      ),
      row(
        GUN_STAT_ROWS.SPEED.label,
        s => s.splat.speedMs,
        GUN_STAT_ROWS.SPEED.top,
        n => `${Math.round(n)} m/s`,
      ),
      row(
        GUN_STAT_ROWS.SPREAD.label,
        s => (s.splat.fanRad * 180) / Math.PI,
        GUN_STAT_ROWS.SPREAD.top,
        n => `${n.toFixed(1)}°`,
        false,
      ),
    ];
  }

  // the first slot the gun can't fire without that is off, or null
  private firstOff(): BenchSlot | null {
    const v = this.vise;
    return v ? (NEEDED.find(s => !v[s]) ?? null) : null;
  }

  // the ready-made builds, in the gun's own ammo: its own first, then the higher tiers, then the other guns' as they come
  private builds(): { name: string; build: GunBuild }[] {
    const gun = this.gun;
    if (!gun) return [];
    const standard = GUN_BUILDS[gun.weapon],
      others = WEAPONS.flatMap(w => {
        const build = GUN_BUILDS[w.id];
        return build && w.id !== gun.weapon && onBench(w.id) ? [{ name: w.name, build }] : [];
      });
    // the gun's own build is offered even with its gold leaf, so a legendary taken apart can get its gold back; the
    // others' gold the bench can't lay
    const own = standard && onBenchParts(standard) ? [{ name: `${gun.name} as it comes`, build: standard }] : [];
    return [...own, ...[...NAMED_BUILDS, ...others].filter(b => onBenchBuild(b.build))].map(b => ({
      name: b.name,
      build: { ...b.build, ammo: gun.build.ammo },
    }));
  }

  // the choices on the open shelf, each with what picking it does
  private shelfChoices(): Choice[] {
    const gun = this.gun,
      v = this.vise;
    if (!gun || !v) return [];
    const choice = (name: string, help: string, fitted: boolean, picked: boolean): WorkshopChoice => ({
      name,
      help,
      price: fitted ? 'Fitted' : '',
      swatch: null,
      picked,
      locked: false,
    });
    if (this.shelf === BenchShelf.BUILDS) {
      const whole = wholeBuild(v);
      return [
        ...this.builds().map(b => ({
          choice: choice(
            b.name,
            partsLine(b.build),
            sameParts(b.build, gun.build),
            !!whole && sameParts(b.build, whole),
          ),
          set: () => {
            this.vise = { ...b.build };
          },
        })),
      ];
    }
    const shelf: PartShelf = this.shelf,
      table: Readonly<Partial<Record<string, PartInfo>>> = PARTS[shelf];
    return Object.entries(table).flatMap(([part, info]) =>
      info
        ? [
            {
              choice: choice(info.name, info.help, gun.build[shelf] === part, v[shelf] === part),
              set: () => this.fit(shelf, part),
            },
          ]
        : [],
    );
  }

  /** Whether every part but the body is off: nothing for Ta isär to do. */
  get apart(): boolean {
    const v = this.vise;
    return !v || BENCH_SLOTS.every(s => partIn(v, s) === null);
  }

  /** Ta isär: every part but the body off onto the mat, and the parts tab open on the barrel, the first to go back on. */
  takeApart() {
    const v = this.vise;
    if (!v || this.apart) return;
    this.vise = { ...v, ...Object.fromEntries(BENCH_SLOTS.map(s => [s, offOf(s)])) };
    this.tab = BenchTab.PARTS;
    this.shelf = BenchShelf.BARREL;
    this.version++;
  }

  // puts `part` in `shelf`'s slot; a part that fills a slot the gun couldn't fire without moves on to the next one off
  private fit(shelf: PartShelf, part: string) {
    const v = this.vise;
    if (!v || v[shelf] === part) return; // already in: nothing to build again
    const wasOff = shelf !== BenchShelf.BODY && v[shelf] === null;
    this.vise = { ...v, [shelf]: part };
    if (wasOff) this.shelf = this.firstOff() ?? this.shelf;
  }
}

/** Whether two builds have the same parts, their ammo aside. */
function sameParts(a: GunBuild, b: GunBuild): boolean {
  return (
    a.body === b.body &&
    a.gold === b.gold &&
    a.barrel === b.barrel &&
    a.feed === b.feed &&
    a.power === b.power &&
    a.sight === b.sight &&
    a.under === b.under &&
    a.charm === b.charm &&
    a.muzzle === b.muzzle
  );
}

/** Whether every part of a build is on the bench: no minigun parts. */
function onBenchParts(b: GunBuild): boolean {
  return !!BODIES[b.body] && !!BARRELS[b.barrel] && !!FEEDS[b.feed];
}

/** Whether the bench can put a build together: its parts are on the bench, and no gold leaf, which the bench can't lay. */
function onBenchBuild(b: GunBuild): boolean {
  return !b.gold && onBenchParts(b);
}

function infoOf(s: BenchSlot, part: string): PartInfo | undefined {
  return (PARTS[s] as Readonly<Partial<Record<string, PartInfo>>>)[part];
}

// a build's parts, as its row's help
function partsLine(b: GunBuild): string {
  return [
    BODIES[b.body]?.name,
    BARRELS[b.barrel]?.name,
    FEEDS[b.feed]?.name,
    partIn(b, BenchSlot.SIGHT) && SIGHTS[b.sight].name,
  ]
    .filter(Boolean)
    .join(' · ');
}
