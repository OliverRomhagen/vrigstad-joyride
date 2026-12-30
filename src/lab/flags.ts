// Lab flags: which opt-in experiments are switched on (#227).
// Gameplay asks a LabFlags, never the URL or storage.
// The game reads them once, at page load, so until experiments can start and stop while it runs, a change takes a reload:
// the console's `lab on <id>` (lab-commands.ts, #501) and the menu's Lab tab (LabPanel.svelte, #1678) write the URL with
// withLabFlag and reload.
import { DEFAULT_WEAR, WEAR_PARAM } from '#game/sim/items';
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
    id: 'multiplayer',
    name: 'Multiplayer',
    cost: 'A small extra download: shows the players of other tabs of this browser (?room= names the room), with &net=webrtc a friend you swap invite codes with, or with &net=relay everyone with the link, through our relay server',
  },
  {
    id: 'textures',
    name: 'Generated normal maps: relief on the ground',
    cost: 'A small extra download; a texture made at start, about 1.3 MB of GPU memory with its mipmaps (a quarter of that on a touch screen), and one more texture read on every pixel of the ground. The ground gets a toon ramp of its own, smooth rather than banded, so the relief shows at any hour',
  },
  {
    id: 'heist',
    name: 'Night heist: police who see only where you are lit',
    cost: 'A small extra download; for each chasing police car, a light lookup and at most one ray through the physics world a step',
  },
  {
    id: 'characters',
    name: 'Play as Conny, EPA-lillebror or Kaparen, picked in the character builder',
    cost: "A small extra download; the character's own body in place of the box person, their effects and a small meter in the HUD, and with ?wear= the items' effects on the box person. Picking one loads the page again",
  },
  {
    id: 'rc',
    name: 'RC toys by Torget: a car, a plane with guns and a helicopter, a build mode (B), a ring course and dogfights',
    cost: "A small extra download. Always drawn: the three toys, about 800 triangles in about 10 draw calls. Only while its challenge is picked: the plane's ten rings, one draw call of about 5,800 triangles; the car's 20 cones and ten lines, two draw calls; the helicopter's parcel and its drop's mark, a few small draw calls. The aiming cross while you fly. In a room (with multiplayer), the toys again for each other player",
  },
  {
    id: 'knallen',
    name: 'Knallen and Dragen on a round of the village by day, and Draugr in the woods by night',
    cost: 'A small extra download; three more people drawn, about 1,500 triangles each in three draw calls and three shadow draws, and their walks planned once a day',
  },
  {
    id: 'crews',
    name: 'Crews: EPA-gänget hang behind Hemköp and cruise the village in their gang EPA',
    cost: 'A small extra download; one more car, and three people drawn in three draw calls each with their shadows',
  },
  {
    id: 'witnesses',
    name: 'Witnesses: a stolen car, a knock-down or a shot costs a star only when someone sees or hears it, and calls',
    cost: 'A small extra download; at each crime, at most 16 rays through the physics world, and as many a step while those who heard it look round; the police see you as in the night heist',
  },
  { id: 'donuts', name: 'Donut challenge', cost: 'Nothing: score your donuts on the car park, by the raggare' },
  {
    id: 'horses',
    name: 'Horses: three farm horses graze in a paddock by Månsagården, and E pets one over the fence',
    cost: 'A small extra download; three horses drawn, about 500 triangles in eight draw calls each, and their paddock’s fence, gate and trough',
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
 * Puts a query string in the page's address in place of the one there, as one of `withParam`'s answers, keeping the path,
 * the hash and the history entry. The game and the map are routes of the site's SvelteKit app (#1268), whose router puts a
 * copy of `history.replaceState` on `history` that warns in dev, and whose own way, `goto` with `shallow`, runs the root
 * layout's `beforeNavigate`, which makes any change of the query a full page load. So this calls the browser's own method,
 * past the copy: passing `history.state` on keeps the router's data for the entry, so back and forward still work. The
 * router's `page.url` keeps the old query, which nothing on these pages reads (#2257).
 */
export function replaceSearch(search: string): void {
  History.prototype.replaceState.call(history, history.state, '', location.pathname + search + location.hash);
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

/**
 * The character labs that came before the picker (#1872), in the order the game chose between them when more than one
 * was on: each is now `?lab=characters&character=<id>`, so an old link still starts you as them.
 */
const OLD_CHARACTER_LABS: readonly Playable[] = [Playable.CONNY, Playable.LILLEBROR, Playable.KAPAREN];

/**
 * The older `?lab=conny`, `?lab=lillebror` and `?lab=kaparen` rewritten as `?lab=characters&character=<id>`, the first of
 * them in OLD_CHARACTER_LABS when there are several (with ?lab=powers too, the game used to show Kaparen's body over
 * the others'; Conny now plays, as the box person powers give). A character already given stays. The other ids in `lab`
 * stay; any other query string comes back as it was.
 */
export function characterLabsAsPicker(search: string): string {
  const ids = labIds(search);
  const old = OLD_CHARACTER_LABS.find(p => ids.some(id => normalId(id) === p));
  if (!old) return search;
  return foldLabInto(search, id => OLD_CHARACTER_LABS.some(p => p === id), CHARACTER_PARAM, old);
}

/**
 * The older `?lab=powers`, which put items on the box person, rewritten as `?lab=characters`, which it was folded into,
 * with `wear=` as it gave it, or the build it wore without one. The other ids in `lab` stay, in their place;
 * any other query string comes back as it was.
 */
export function powersLabAsWear(search: string): string {
  return foldLabInto(search, id => id === 'powers', WEAR_PARAM, DEFAULT_WEAR);
}

/** The ids in a query string's `lab` parameters, as written. */
function labIds(search: string): string[] {
  return new URLSearchParams(search).getAll('lab').join(',').split(',').filter(Boolean);
}

/** A lab id as parseLabFlags reads it: trimmed and in lower case. */
const normalId = (id: string) => id.trim().toLowerCase();

/**
 * An older lab folded into `?lab=characters`: the ids `isOld` picks (it gets each as normalId reads it) are dropped
 * from `lab`, `characters` is added once, and `param` gets `fallback` when the query doesn't give it already. The other
 * ids in `lab` stay, in their place; a query string with none of the old ids comes back as it was.
 */
function foldLabInto(search: string, isOld: (id: string) => boolean, param: string, fallback: string): string {
  const ids = labIds(search);
  if (!ids.some(id => isOld(normalId(id)))) return search;
  const kept = ids.filter(id => !isOld(normalId(id)));
  if (!kept.some(id => normalId(id) === 'characters')) kept.push('characters');
  const withLab = withParam(search, 'lab', kept.map(encodeURIComponent).join(','));
  return new URLSearchParams(search).get(param)?.trim() ? withLab : withParam(withLab, param, fallback);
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
