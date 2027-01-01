// Where street lamps, benches and waste bins stand (#144). Pure: no three.js, no DOM. OpenStreetMap objects stand where
// they are mapped; overrides add local knowledge; documented rules fill in the rest, deterministically, and every
// generated object is labelled `procedural`. Placement knows each kind's footprint, never how it is modelled.
// The steps: mapped objects, override additions, what stands round Tallåsen's pitches (tallasen.ts, #2530), lamps
// (lamps.ts), benches (seats.ts), bins (bins.ts), what the houses have at their street (homes.ts, #305), posts along the country roads (posts.ts, #305), bales in the fields (bales.ts, #305),
// utility poles along the country roads (poles.ts, #305), override edits.
import { FurnitureCode, RoadClass } from '#world/data';
import { placeBales } from './bales';
import { placeBins, TORGET_BINS } from './bins';
import { busStopSignCandidates, shelterFacing } from './bus-stops';
import type { TorgetArea } from './context';
import { FURNITURE, type FurnitureKind, SHORT_LAMP_EMITTER, SHORT_LAMP_MODEL } from './definitions';
import { placeHomeItems } from './homes';
import { lampCandidates } from './lamps';
import { FurnitureOp, type FurnitureOverride, OVERRIDE_PREFIX } from './overrides';
import {
  byOrder,
  type CandidateOrigin,
  type FurnitureInput,
  type FurniturePlacement,
  mappedFacing,
  osmKey,
  Placer,
  type Rejection,
} from './placer';
import { placePoles } from './poles';
import { postCandidates } from './posts';
import { placeBenches, TORGET_BENCHES } from './seats';
import { tallasenFurniture } from './tallasen';

export type { FurnitureInput, FurniturePlacement, Rejection } from './placer';

export interface FurnitureLayout {
  placements: FurniturePlacement[];
  torget: TorgetArea | null;
  /** generated candidates turned down, per check */
  rejected: Record<Rejection, number>;
  /** generated objects placed, per kind and where they came from */
  generated: Partial<Record<CandidateOrigin, Record<FurnitureKind, number>>>;
}

const MAPPED_KIND: Partial<Record<FurnitureCode, FurnitureKind>> = {
  [FurnitureCode.STREET_LAMP]: 'street-lamp',
  [FurnitureCode.BENCH]: 'bench',
  [FurnitureCode.WASTE_BASKET]: 'waste-bin',
  [FurnitureCode.STREET_CABINET]: 'street-cabinet',
  [FurnitureCode.BUS_SHELTER]: 'bus-shelter',
};
/** a mapped object without a direction faces the nearest road (a lamp) or road or path (a bench or bin) within this (m) */
const MAPPED_FACE_REACH_M = 30;
/** the game's places (a safehouse door, the kiosk's lucka) keep furniture this far away, where you stand to use them (m) */
const PLACE_KEEP_M = 2.5;
const KIND_ORDER = Object.keys(FURNITURE) as FurnitureKind[];

/** The exclusion circles for the game's places, the same in the game and in the coverage report. */
export const furnitureExclusions = (places: readonly { x: number; z: number }[]) =>
  places.map(p => ({ x: p.x, z: p.z, r: PLACE_KEEP_M }));

/** Places street furniture: mapped objects first, then overrides, then the rules. The same input gives the same array. */
export function placeFurniture(input: FurnitureInput): FurnitureLayout {
  const placer = new Placer(input);
  placeMapped(placer);
  for (const o of input.overrides ?? []) if (o.op === FurnitureOp.ADD) placer.placeAuthoritative(overrideAddition(o));
  for (const p of tallasenFurniture(input.data)) placer.placeAuthoritative(p);
  for (const c of busStopSignCandidates(placer)) placer.tryPlace(c); // before the lamps, so the kerb by each stop is its sign's
  for (const c of lampCandidates(placer).sort(byOrder)) placer.tryPlace(c);
  const { torgetBenches, busBins } = placeBenches(placer);
  placeBins(placer, torgetBenches, busBins);
  placeHomeItems(placer);
  for (const c of postCandidates(placer).sort(byOrder)) placer.tryPlace(c);
  placeBales(placer);
  placePoles(placer);
  return {
    placements: applyOverrideEdits(placer.placements, input.overrides ?? []),
    torget: placer.torget,
    rejected: placer.rejected,
    generated: placer.generated,
  };
}

/** Mapped objects are authoritative: drawn where mapped, never moved or checked. */
function placeMapped(placer: Placer) {
  for (const f of placer.data.fu ?? []) {
    const kind = MAPPED_KIND[f.k];
    if (!kind) continue;
    placer.placeAuthoritative({
      id: `osm:${osmKey(f)}`,
      kind,
      modelId: FURNITURE[kind].modelId,
      x: f.x,
      z: f.z,
      rotationY:
        kind === 'bus-shelter'
          ? shelterFacing(placer, f)
          : mappedFacing(placer, f, kind === 'street-lamp' ? RoadClass.TRACK : RoadClass.PATH, MAPPED_FACE_REACH_M),
      scale: 1,
      source: 'osm',
    });
  }
}

function overrideAddition(o: Extract<FurnitureOverride, { op: typeof FurnitureOp.ADD }>): FurniturePlacement {
  return {
    id: `${OVERRIDE_PREFIX}${o.key}`,
    kind: o.kind,
    modelId: FURNITURE[o.kind].modelId,
    x: o.x,
    z: o.z,
    rotationY: o.rotationY,
    scale: 1,
    source: 'override',
  };
}

/** Override removals and moves of generated objects, then the placements as plain data, sorted by kind and id. */
function applyOverrideEdits(placed: readonly FurniturePlacement[], overrides: readonly FurnitureOverride[]) {
  let result = placed.map(
    ({ id, kind, modelId, x, z, rotationY, scale, source, restsOn }): FurniturePlacement => ({
      id,
      kind,
      modelId,
      x,
      z,
      rotationY,
      scale,
      source,
      ...(restsOn ? { restsOn } : {}), // only on what is stacked, so the rest compare as they did
    }),
  );
  for (const o of overrides) {
    if (o.op === FurnitureOp.REMOVE)
      result = withoutStackedOn(
        o.id,
        result.filter(p => p.id !== o.id),
      );
    else if (o.op === FurnitureOp.MOVE)
      result = withoutStackedOn(
        o.id,
        result.map(p => (p.id === o.id ? { ...movedTo(p, o.x, o.z), rotationY: o.rotationY ?? p.rotationY } : p)),
      );
  }
  return result.sort(
    (a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

/** An override's move: what lay on a pyramid lies on the ground where it is moved to. */
function movedTo({ restsOn: _, ...p }: FurniturePlacement, x: number, z: number): FurniturePlacement {
  return { ...p, x, z, source: 'override' };
}

/**
 * Takes out what lies on the bale `id`, and what lies on those, once it is removed or moved: nothing holds them up any
 * more.
 */
function withoutStackedOn(id: string, placements: FurniturePlacement[]) {
  const gone = new Set([id]);
  for (let took = true; took; ) {
    took = false;
    placements = placements.filter(p => {
      if (!p.restsOn?.some(under => gone.has(under))) return true;
      gone.add(p.id);
      took = true;
      return false;
    });
  }
  return placements;
}

/** How many Torget should have, for the report and tests. */
export const TORGET_TARGETS = { benches: TORGET_BENCHES, bins: TORGET_BINS } as const;

/**
 * The placements with some override edits applied on top, for the builder's preview (#779): the game's list as it stands
 * at load, plus the edits not saved yet. Adds and moves are absolute, so applying the same edits twice gives the same list.
 */
export function previewFurniture(
  placements: readonly FurniturePlacement[],
  edits: readonly FurnitureOverride[],
): FurniturePlacement[] {
  const added = edits.flatMap(o => (o.op === FurnitureOp.ADD ? [overrideAddition(o)] : []));
  return applyOverrideEdits([...placements, ...added], edits);
}

/**
 * How wide the pool of light under a lamp is (m): its cone's footprint on the ground from `y` m up, no wider than it
 * reaches. The pool drawn (render/street-lights.ts) and what the rules call lit (street-lamps.ts) both take it from here.
 */
export function lampPoolAcrossM(e: { readonly coneDeg: number; readonly y: number; readonly rangeM: number }) {
  return Math.min(2 * Math.tan((e.coneDeg * Math.PI) / 360) * e.y, e.rangeM);
}
/**
 * Where each lamp's light comes from, in world space, for the day and night cycle (#99); y is above the ground at the
 * pole's foot (footX, footZ), which is the ground the lamp stands on, not the ground under the head.
 */
export function lampEmitters(placements: readonly FurniturePlacement[]) {
  return placements
    .filter(p => p.kind === 'street-lamp')
    .map(p => {
      const e = p.modelId === SHORT_LAMP_MODEL ? SHORT_LAMP_EMITTER : FURNITURE['street-lamp'].emitter!;
      const c = Math.cos(p.rotationY);
      const s = Math.sin(p.rotationY);
      // the whole model scales, so the offset along the arm does too
      const [ox, oy, oz] = e.offset.map(v => v * p.scale);
      return {
        id: p.id,
        x: p.x + ox * c + oz * s,
        y: oy,
        z: p.z - ox * s + oz * c,
        footX: p.x,
        footZ: p.z,
        direction: e.direction,
        coneDeg: e.coneDeg,
        rangeM: e.rangeM,
        poolAcrossM: lampPoolAcrossM({ coneDeg: e.coneDeg, y: oy, rangeM: e.rangeM }),
      };
    });
}
