// Lab flags: which opt-in experiments are switched on (#227).
// Gameplay asks a LabFlags, never the URL or storage, so the menu (#78) can set the same flags later.
// The game reads them once, at page load, so until experiments can start and stop while it runs, a change takes a reload:
// the console's `lab on <id>` (lab-commands.ts, #501) writes the URL with withLabFlag and reloads.

/** One experiment: its id in `?lab=`, an English name, and one line on what it costs. */
export interface LabExperiment {
  id: string;
  name: string;
  cost: string;
}

/**
 * Every experiment there is. Its code lives where it belongs, behind `lab.on('<id>')` checks in page code (#323), so
 * `git grep "lab.on('<id>')"` finds its gates: graduating it deletes them and its entry here, dropping it its code too.
 */
export const LAB_EXPERIMENTS = [
  { id: 'hello', name: 'Hello lab', cost: 'Nothing: logs one line, as the smallest example of a gate' },
  {
    id: 'real-time',
    name: 'Real time: Swedish time, with a real night, moon and stars',
    cost: 'No download; the sky works out its stars and the moon on every pixel, a little more shader work',
  },
  {
    id: 'rapier-drive',
    name: 'Rapier driving',
    cost: 'No download (every player loads the physics engine already); a second physics world of the terrain and the houses, built once at the start and stepped while you drive',
  },
  {
    id: 'pickadoll',
    name: 'Pickadoll: weapons and what a hit does',
    cost: 'No download; about 0.1 ms a frame for the line of sight, 0.3 ms more for a held minigun, and a few hundred more quads once you have painted a street',
  },
  {
    id: 'multiplayer',
    name: 'Multiplayer',
    cost: 'Nothing to download: shows the players of other tabs of this browser (?room= names the room), with &net=webrtc a friend you swap invite codes with, or with &net=relay everyone with the link, through our relay server',
  },
  {
    id: 'grain',
    name: 'ISO 800 film grain',
    cost: 'A full-screen layer blended over the game and the HUD, its texture shifting 4 to 12 times a second',
  },
  {
    id: 'textures',
    name: 'Generated normal maps: relief on the ground',
    cost: 'No download; a texture made at start, about 1.3 MB of GPU memory with its mipmaps (a quarter of that on a touch screen), and one more texture read on every pixel of the ground. The ground gets a toon ramp of its own, smooth rather than banded, so the relief shows at any hour',
  },
  {
    id: 'kiosk-keeper',
    name: 'The kiosk keeper behind an open hatch',
    cost: 'No download; one person of about 80 boxes at the kiosk, her two looks built at the start and one drawn. The kiosk sells nothing from 17:00 to dawn',
  },
  {
    id: 'tree-trunks',
    name: 'Tree trunks you hit, and thin ones you snap',
    cost: 'No download; a grid of every tree trunk, built at start (a few thousand circles), and one more check each time a car, a person or a cat is pushed out of the walls',
  },
  {
    id: 'heist',
    name: 'Night heist: police who see only where you are lit',
    cost: 'No download; for each chasing police car, a light lookup and at most one ray through the physics world a step',
  },
  {
    id: 'kaparen',
    name: 'Play as Kaparen, the pirate sniper',
    cost: 'Nothing to download; his model has more boxes than the box person, about 1,100 triangles against 60, drawn once',
  },
  {
    id: 'conny',
    name: 'Conny: a raggare whose farts boost, hover and slam',
    cost: 'No download; his own body in place of the box person, a few see-through meshes and sprites for his puffs, rings and stars, and a small meter in the HUD',
  },
  {
    id: 'lillebror',
    name: 'EPA-lillebror: a burst of super speed, a run up walls, and an afterimage the police chase',
    cost: 'No download; his own body in place of the box person, one instanced mesh for his neon prints, a ring, a see-through copy of him for the afterimage (its shader built at the first burst), and a small meter in the HUD',
  },
  {
    id: 'powers',
    name: "Powers as items: Conny's rocket, lillebror's sneakers and Kaparen's cloaking bracelet, with ?wear=raketen:3,dojorna:1",
    cost: "No download; the characters' effects and meters together, on the box person, and a Cloak button on a touch screen",
  },
] as const satisfies readonly LabExperiment[];

export type LabId = (typeof LAB_EXPERIMENTS)[number]['id'];

const KNOWN = new Set<string>(LAB_EXPERIMENTS.map(e => e.id));

/** The known experiment ids in a query string's `lab` parameter (`?lab=voice,shout`); unknown ids are ignored. */
export function parseLabFlags(search: string): LabId[] {
  const on = new Set<LabId>();
  for (const value of new URLSearchParams(search).getAll('lab')) {
    for (const id of value.split(',')) {
      const trimmed = id.trim().toLowerCase();
      if (KNOWN.has(trimmed)) on.add(trimmed as LabId);
    }
  }
  return [...on];
}

/**
 * A query string with one parameter set, or taken out with null. Every other parameter stays exactly as it was written
 * (`?dev` stays `?dev`, `at=1,2` keeps its comma), which URLSearchParams would rewrite; only an empty part (`?a&&b`)
 * goes. The value is written as given, so it must need no encoding. A parameter that repeats ends up once, where the
 * first one was; a new one goes last. With nothing left the answer is ''.
 */
export function withParam(search: string, name: string, value: string | null): string {
  let placed = false;
  const parts = search
    .replace(/^\?/, '')
    .split('&')
    .filter(Boolean)
    .flatMap(part => {
      if (!new URLSearchParams(part).has(name)) return [part];
      if (placed || value === null) return [];
      placed = true;
      return [`${name}=${value}`];
    });
  if (!placed && value !== null) parts.push(`${name}=${value}`);
  return parts.length ? '?' + parts.join('&') : '';
}

/**
 * A query string with one experiment switched on or off, to load the page with (see withParam for what stays). The
 * experiments that are on end up in one `lab` parameter; ids that aren't experiments are dropped, as parseLabFlags
 * ignores them. With nothing on the parameter goes.
 */
export function withLabFlag(search: string, id: LabId, on: boolean): string {
  const ids = new Set(parseLabFlags(search));
  if (on) ids.add(id);
  else ids.delete(id);
  const lab = LAB_EXPERIMENTS.map(e => e.id).filter(i => ids.has(i));
  return withParam(search, 'lab', lab.length ? lab.join(',') : null);
}

/** What the older `?grain=` took to show the ISO 800 grain, in any case; grainAsLab turns either into `?lab=grain`. */
const GrainSetting = { ON: 'on', ISO800: 'iso800' } as const;

/**
 * The older `?grain=on` (or `iso800`) rewritten as `?lab=grain`, so lab.on('grain') is the grain's one gate: the
 * console's `lab` lists it as on, and `lab off grain` reloads without it. Ids in `lab` this build doesn't know stay, so
 * a link with a newer preview's experiment keeps it, and `grain` isn't added twice. Any other query string comes back
 * as it was.
 */
export function grainAsLab(search: string): string {
  const grain = new URLSearchParams(search).get('grain')?.trim().toLowerCase();
  if (grain !== GrainSetting.ON && grain !== GrainSetting.ISO800) return search;
  const ids = new URLSearchParams(search).getAll('lab').join(',').split(',').filter(Boolean);
  if (!ids.some(id => id.trim().toLowerCase() === 'grain')) ids.push('grain');
  return withParam(withParam(search, 'lab', ids.map(encodeURIComponent).join(',')), 'grain', null);
}

/** The experiments switched on for this page load. Everything is off by default. */
export class LabFlags {
  private readonly ids: ReadonlySet<LabId>;

  constructor(ids: Iterable<LabId> = []) {
    this.ids = new Set(ids);
  }

  /** Flags from a query string, such as `location.search`. */
  static fromSearch(search: string): LabFlags {
    return new LabFlags(parseLabFlags(search));
  }

  on(id: LabId): boolean {
    return this.ids.has(id);
  }

  /** The ids switched on, in the order of LAB_EXPERIMENTS. */
  list(): LabId[] {
    return LAB_EXPERIMENTS.map(e => e.id).filter(id => this.ids.has(id));
  }
}
