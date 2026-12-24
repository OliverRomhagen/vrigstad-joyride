// Lab flags: which opt-in experiments are switched on (#227).
// Gameplay asks a LabFlags, never the URL or storage.
// The game reads them once, at page load, so until experiments can start and stop while it runs, a change takes a reload:
// the console's `lab on <id>` (lab-commands.ts, #501) and the menu's Lab tab (LabPanel.svelte, #1678) write the URL with
// withLabFlag and reload.
import { CHARACTER_PARAM, Playable } from '#game/sim/playable';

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
    id: 'rapier-drive',
    name: 'Rapier driving',
    cost: "No download (every player loads the physics engine already); the player's car is a dynamic body in the shared physics world, driven with Rapier's ray-cast vehicle",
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
    id: 'heist',
    name: 'Night heist: police who see only where you are lit',
    cost: 'No download; for each chasing police car, a light lookup and at most one ray through the physics world a step',
  },
  {
    id: 'characters',
    name: 'Play as Conny, EPA-lillebror or Kaparen, picked in the character builder',
    cost: "No download; the character's own body in place of the box person, their effects and a small meter in the HUD. Picking one loads the page again",
  },
  {
    id: 'rc',
    name: 'RC toys by Torget: a car, a plane with guns and a helicopter, a build mode (B), a ring course and dogfights',
    cost: "Nothing to download. Always drawn: the ring course's ten rings, one draw call of about 5,800 triangles, and the three toys, about 800 triangles in about 10 draw calls; the aiming cross while you fly. In a room (with multiplayer), the same again for each other player's toys",
  },
  {
    id: 'powers',
    name: "Powers as items: Conny's rocket, lillebror's sneakers and Kaparen's cloaking bracelet, with ?wear=raketen:3,dojorna:1",
    cost: "No download; the characters' effects and meters together, on the box person, and a Cloak button on a touch screen",
  },
  {
    id: 'knallen',
    name: 'Knallen and Dragen on a round of the village by day, and Draugr in the woods by night',
    cost: 'No download; three more people drawn, about 1,500 triangles each in three draw calls and three shadow draws, and their walks planned once a day',
  },
  {
    id: 'crews',
    name: 'Crews: EPA-gänget hang behind Hemköp and cruise the village in their gang EPA',
    cost: 'No download; one more car, and three people drawn in three draw calls each with their shadows',
  },
  {
    id: 'melee',
    name: 'Melee: with nothing in your hands Fire shoves and Aim kicks; with the shovel, Fire swings it',
    cost: 'Nothing: a check of who stands in front of you on each swing',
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

/**
 * The character labs that came before the picker (#1872), in the order the game chose between them when more than one
 * was on: each is now `?lab=characters&character=<id>`, so an old link still starts you as them.
 */
const OLD_CHARACTER_LABS: readonly Playable[] = [Playable.CONNY, Playable.LILLEBROR, Playable.KAPAREN];

/**
 * The older `?lab=conny`, `?lab=lillebror` and `?lab=kaparen` rewritten as `?lab=characters&character=<id>`, the first of
 * them in OLD_CHARACTER_LABS when there are several (with ?lab=powers too, the game used to show Kaparen's body over
 * the others'; Conny now plays, as the box person powers give). A character already given stays. The other ids in `lab` stay, as
 * grainAsLab keeps them; any other query string comes back as it was.
 */
export function characterLabsAsPicker(search: string): string {
  const ids = new URLSearchParams(search).getAll('lab').join(',').split(',').filter(Boolean);
  const old = OLD_CHARACTER_LABS.find(p => ids.some(id => id.trim().toLowerCase() === p));
  if (!old) return search;
  const kept = ids.filter(id => !OLD_CHARACTER_LABS.some(p => p === id.trim().toLowerCase()));
  if (!kept.some(id => id.trim().toLowerCase() === 'characters')) kept.push('characters');
  const withLab = withParam(search, 'lab', kept.map(encodeURIComponent).join(','));
  return new URLSearchParams(search).get(CHARACTER_PARAM)?.trim() ? withLab : withParam(withLab, CHARACTER_PARAM, old);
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
