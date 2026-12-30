// The ground texture: land use, mottled grass, lawns, water, roads and footprints painted on one canvas, which the
// terrain wears and the minimap shows. The trees' shadows are baked in once they are placed.
// Moved from src/game/main.ts (#177).
import * as THREE from 'three';
import {
  BANK,
  CLEARING,
  PARKING,
  PIT_FLOOR,
  rangeAt,
  rangeRectCorners,
  TRACK,
  TRACK_WIDTH_M,
  TRAMPLED,
  WORN_PATHS,
} from '#game/sim/shooting-range';
import { alongEdge } from '#world/bounds';
import { HOUSE_MAX_M2, HOUSE_MIN_M2 } from '#world/buildings';
import { LandUse, ROAD_WIDTH_M as ROAD_W, type Road, Surface, surfaceOf, type WorldData } from '#world/data';
import { DEPA_GRAVEL } from '#world/hagabanan-layout';
import { landmarkPoint } from '#world/landmarks';
import { pointInPolygon, polygonArea as polyArea } from '#world/polygon';
import { TRACK_APRON_COLOUR, TRACK_APRON_M, TRACK_DIRT_COLOUR, TRACK_HALF_W_M } from '#world/race-track';
import { hashInts } from '#world/random';
import { SOFTNESS } from '#world/roads';
import { type ShoreLayout, STRETCH_M } from '#world/shore';
import { BATHING_JETTY, COURT, DIVING_JETTY, SAND } from '#world/slattsjon';
import { COVER_COLOUR, TALLASEN_GROUND, TALLASEN_MARKINGS } from '#world/tallasen-markings';
import { TORGET_GROUND } from '#world/torget-ground';
import { RIVER_HALF_WIDTH_M, STREAM_HALF_WIDTH_M } from '#world/water-shapes';

/** What the ground texture reads from the renderer. */
export interface GroundTextureOptions {
  coarse: boolean; // a touch screen: the smaller texture
  maxTextureSize: number;
  maxAnisotropy: number;
  shore?: ShoreLayout; // sand, gravel and bare earth along the water
}
const WATER_PAINT = '#4d7774',
  PAINT_SHARE = 0.85, // of a river's width: its width wanders, and the paint should stay under the water
  BANK_EARTH_M = 1.6, // bare earth up a river's banks, past its water (m)
  LAKE_BANK_PAINT_M = 8, // earth inside a lake's mapped shore (m)
  SHORE_BAND_M = 2.6; // the sand or gravel band along a shore stretch (m)
const TORGET_WALK_PAINT = '#c2b39f'; // the streetscape's paving
const BEACH_SAND_PAINT = '#c3a07a'; // Slättsjön's beach and court: the issue's reddish-brown sand
const JETTY_PAINT = '#d2c3a1'; // the jetties' planks on the maps
// each plank's corners in the world, flat [x, z, …], worked out once: the minimap paints them every frame
const JETTY_PLANKS = [BATHING_JETTY, DIVING_JETTY].flatMap(deck =>
  deck.planks.map(({ u0, u1, v0, v1 }) =>
    [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ].flatMap(([u, v]) => {
      const { x, z } = landmarkPoint(deck, u, v);
      return [x, z];
    }),
  ),
);
const DEPA_GRAVEL_PAINT = '#a39a88'; // Hagabanan's depå (#117); the map paints it in its own palette's gravel
const RANGE_GRAVEL_PAINT = '#a89f8c', // the shooting range's track, parking and markers' pit: worn gravel, a little lighter than the depå's
  RANGE_CLEARING_PAINT = '#93b77d', // its clearing in the forest: mown grass, as the land's grass
  RANGE_WORN_RGB = '150,132,98', // the earth its footpaths and firing line are worn down to
  RANGE_CLEARING_EDGE_M = 5, // how far the clearing's grass fades into the forest's floor (m)
  RANGE_PATH_WOBBLE_M = 0.35; // how far a worn path strays off the smooth line through its points (m)
// each road class's asphalt or gravel, from primary to path
// the road under each ribbon, by its surface (surfaceOf, #399), a shade lighter than the ribbon: one asphalt for every
// car road, so the paint shows no step at a junction either. The minimap reads the same canvas.
const ROAD_PAINT: Record<Surface, string> = {
  [Surface.UNKNOWN]: '#66696a',
  [Surface.ASPHALT]: '#66696a',
  [Surface.PAVING]: '#807a71',
  [Surface.SETTS]: '#969087',
  [Surface.CONCRETE]: '#918f8a',
  [Surface.GRAVEL]: '#a08c6c',
  [Surface.UNPAVED]: '#b8ab90',
  [Surface.GRASS]: '#93a16e',
};

/**
 * The painted ground over the world's bounds; `Px` and `Pz` turn a world x or z into canvas pixels, `K` is pixels per
 * metre, the same along both axes, so the canvas is as much taller or shorter than wide as the world is.
 */
export class GroundTexture {
  readonly canvas: HTMLCanvasElement;
  readonly texture: THREE.CanvasTexture;
  readonly K: number;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly x0: number;
  private readonly z0: number;
  private readonly bridgeRoads: readonly Road[];

  constructor(D: WorldData, { coarse, maxTextureSize, maxAnisotropy, shore }: GroundTextureOptions) {
    const [x0, z0, x1, z1] = D.bounds,
      CW = coarse || maxTextureSize < 4096 ? 2048 : 4096,
      K = CW / (x1 - x0),
      CH = Math.round((z1 - z0) * K);
    this.x0 = x0;
    this.z0 = z0;
    this.K = K;
    this.bridgeRoads = D.r.filter(r => r.br);
    const tex2d = document.createElement('canvas');
    tex2d.width = CW;
    tex2d.height = CH;
    const ctx = tex2d.getContext('2d')!;
    this.canvas = tex2d;
    this.ctx = ctx;
    const trace = this.trace;
    (function paint() {
      const land = ['#a6c083', '#d9cf8b', '#b9b4a8', '#8fc072', '#93b77d', '#6f9a5e', '#7cc163'];
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.fillStyle = '#9db87a';
      ctx.fillRect(0, 0, CW, CH);
      const fillLand = (k: number) => {
        ctx.fillStyle = land[k];
        ctx.beginPath();
        for (const l of D.l) if (l.k === k) trace(l.p, true);
        ctx.fill();
      };
      const GRASS = [0, 3]; // residential and grass/parks; farmland, industrial, cemetery, forest and pitches are filled over the mottling
      GRASS.forEach(fillLand);
      // mottled grass: its own generator, so the look doesn't shift the seeded rnd() sequence
      let ns = 7;
      const nr = () => {
        ns = (ns * 48271) % 2147483647;
        return ns / 2147483647;
      };
      for (let i = 0; i < 2600; i++) {
        const cx = nr() * CW,
          cy = nr() * CH,
          r = (6 + nr() * 24) * K,
          g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r),
          c = ['143,176,111', '169,196,134', '120,150,95', '179,201,141'][i % 4];
        g.addColorStop(0, 'rgba(' + c + ',.35)');
        g.addColorStop(1, 'rgba(' + c + ',0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 0.45;
      for (const c of ['#86a866', '#b0c88e', '#7c9d5c', '#c3cf98']) {
        ctx.fillStyle = c;
        for (let i = 0; i < 40000; i++) ctx.fillRect(nr() * CW, nr() * CH, 1 + nr() * 1.5, 1 + nr() * 1.5);
      }
      ctx.globalAlpha = 1;
      for (let k = 0; k < 7; k++) if (!GRASS.includes(k)) fillLand(k);
      ctx.strokeStyle = 'rgba(172,199,138,.55)';
      ctx.lineWidth = 9 * K;
      ctx.beginPath(); // mown lawns around homes (not the church, barns or halls)
      for (const b of D.b) {
        const a = polyArea(b.p);
        if (b.k !== 1 && a >= HOUSE_MIN_M2 && a <= HOUSE_MAX_M2) trace(b.p, true);
      }
      ctx.stroke();
      // banks: dusty earth either side of the rivers, then sand and gravel where the shore says
      ctx.strokeStyle = 'rgba(140,122,88,.55)';
      for (const w of D.ww) {
        ctx.lineWidth = 2 * ((w.k === 0 ? RIVER_HALF_WIDTH_M : STREAM_HALF_WIDTH_M) + BANK_EARTH_M) * K;
        ctx.beginPath();
        trace(w.p);
        ctx.stroke();
      }
      for (const st of shore?.stretches ?? []) {
        if (st.type !== 'sandy' && st.type !== 'stony') continue;
        ctx.strokeStyle = st.type === 'sandy' ? 'rgba(212,194,146,.8)' : 'rgba(150,145,132,.7)';
        ctx.lineWidth = SHORE_BAND_M * K;
        const o = SHORE_BAND_M / 2 - 0.3,
          h = STRETCH_M / 2;
        ctx.beginPath();
        trace([
          st.x + st.nx * o - st.tx * h,
          st.z + st.nz * o - st.tz * h,
          st.x + st.nx * o + st.tx * h,
          st.z + st.nz * o + st.tz * h,
        ]);
        ctx.stroke();
      }
      // the water under the surfaces, in the deep water's teal: where it shows past them (beside a road that crosses), it reads as wet ground
      ctx.strokeStyle = WATER_PAINT;
      for (const w of D.ww) {
        ctx.lineWidth = 2 * (w.k === 0 ? RIVER_HALF_WIDTH_M : STREAM_HALF_WIDTH_M) * PAINT_SHARE * K;
        ctx.beginPath();
        trace(w.p);
        ctx.stroke();
      }
      ctx.fillStyle = WATER_PAINT;
      for (const w of D.w) {
        ctx.beginPath();
        for (const ring of w) trace(ring, true);
        ctx.fill('evenodd');
      }
      // the lakes' banks: a narrow band past the mapped shore, and a wide one inside it, where a bank that drops steeply
      // to the water stands above it (the rest of that band lies under the surface)
      // not where the world's edge cuts a lake
      const shoreLines = () => {
        ctx.beginPath();
        for (const w of D.w)
          for (const r of w)
            for (let i = 0; i < r.length; i += 2) {
              const j = (i + 2) % r.length;
              if (alongEdge(D.bounds, r[i], r[i + 1], r[j], r[j + 1], 0.5)) continue;
              trace([r[i], r[i + 1], r[j], r[j + 1]]);
            }
        ctx.stroke();
      };
      ctx.strokeStyle = 'rgba(140,122,88,.6)';
      ctx.lineWidth = 2 * BANK_EARTH_M * K;
      shoreLines();
      ctx.save();
      ctx.beginPath();
      for (const w of D.w) for (const ring of w) trace(ring, true);
      ctx.clip('evenodd');
      ctx.strokeStyle = 'rgb(124,110,80)';
      ctx.lineWidth = 2 * LAKE_BANK_PAINT_M * K;
      shoreLines();
      ctx.restore();
      // Hagabanan's depå (#117): gravel round the club's buildings, under the track
      {
        const [gx0, gz0, gx1, gz1] = DEPA_GRAVEL;
        ctx.fillStyle = DEPA_GRAVEL_PAINT;
        ctx.fillRect((gx0 - x0) * K, (gz0 - z0) * K, (gx1 - gx0) * K, (gz1 - gz0) * K);
      }
      // the shooting range (src/game/sim/shooting-range.ts): its clearing's grass over the forest's floor, fading out at
      // its edge, then the gravel of the cart track, the parking behind the firing line, and the markers' pit's floor
      ctx.fillStyle = ctx.shadowColor = RANGE_CLEARING_PAINT;
      ctx.shadowBlur = RANGE_CLEARING_EDGE_M * K;
      for (const r of CLEARING) {
        ctx.beginPath();
        trace(rangeRectCorners(r), true);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
      // the ground worn bare where the shooters stand, soft at its edges, and the footpaths: a faint wide stroke under a
      // core that comes and goes along it, as grass wears through in patches
      ctx.fillStyle = ctx.shadowColor = `rgba(${RANGE_WORN_RGB},.4)`;
      ctx.shadowBlur = 1.5 * K;
      ctx.beginPath();
      trace(rangeRectCorners(TRAMPLED), true);
      ctx.fill();
      // the backstop's face, where the shots go in, bare earth up from its foot, soft at its edges
      ctx.fillStyle = ctx.shadowColor = `rgba(${RANGE_WORN_RGB},.75)`;
      ctx.shadowBlur = 2 * K;
      ctx.beginPath();
      trace(
        rangeRectCorners({
          acrossFromM: BANK.acrossM - BANK.widthM / 2,
          acrossToM: BANK.acrossM + BANK.widthM / 2,
          downFromM: BANK.downM - BANK.depthM / 2 - BANK.flankDownM * 0.8,
          downToM: BANK.downM,
        }),
        true,
      );
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
      WORN_PATHS.forEach(({ points, widthM }, seed) => {
        const line = wornLine(points, seed);
        ctx.strokeStyle = `rgba(${RANGE_WORN_RGB},.3)`;
        ctx.lineWidth = (widthM + 1.2) * K;
        ctx.beginPath();
        trace(line);
        ctx.stroke();
        for (let i = 0; i + 3 < line.length; i += 2) {
          const j = i / 2;
          ctx.strokeStyle = `rgba(${RANGE_WORN_RGB},${(0.5 + 0.4 * hashInts(seed, j)).toFixed(2)})`;
          ctx.lineWidth = widthM * (0.75 + 0.45 * hashInts(j, seed + 17)) * K;
          ctx.beginPath();
          trace(line.slice(i, i + 4));
          ctx.stroke();
        }
      });
      ctx.fillStyle = ctx.strokeStyle = RANGE_GRAVEL_PAINT;
      ctx.lineWidth = TRACK_WIDTH_M * K;
      ctx.beginPath();
      trace([...TRACK]);
      ctx.stroke();
      for (const r of [PARKING, PIT_FLOOR]) {
        ctx.beginPath();
        trace(rangeRectCorners(r), true);
        ctx.fill();
      }
      // Slättsjön's bathing place (#2602): the beach's reddish sand along the water, and the volleyball court's
      ctx.fillStyle = BEACH_SAND_PAINT;
      ctx.beginPath();
      trace(SAND, true);
      for (const l of D.l) if (l.k === LandUse.PITCH && pointInPolygon(l.p, COURT.x, COURT.z)) trace(l.p, true);
      ctx.fill();
      // Hagabanan's track (#117): the apron's earth either side of the dirt, in the mesh's colours, under the roads (they
      // don't reach it). In the game the mesh covers it; it shows on the minimap
      for (const t of D.rc ?? [])
        for (const [line, closed] of [
          [t.loop, true],
          [t.start, false],
        ] as const) {
          if (!line) continue;
          ctx.strokeStyle = TRACK_APRON_COLOUR;
          ctx.lineWidth = 2 * (TRACK_HALF_W_M + TRACK_APRON_M) * K;
          ctx.beginPath();
          trace(line, closed);
          ctx.stroke();
          ctx.strokeStyle = TRACK_DIRT_COLOUR;
          ctx.lineWidth = 2 * TRACK_HALF_W_M * K;
          ctx.beginPath();
          trace(line, closed);
          ctx.stroke();
        }
      // Torget (#678): the ground laid there covers it in the game; it shows on the minimap
      if (D.r.some(r => r.laid)) {
        const lay = (style: string, outline: readonly number[]) => {
          ctx.fillStyle = style;
          ctx.beginPath();
          trace(outline, true);
          ctx.fill();
        };
        lay(ROAD_PAINT[Surface.SETTS], TORGET_GROUND.setts);
        for (const w of TORGET_GROUND.walks) lay(TORGET_WALK_PAINT, w);
        lay(ROAD_PAINT[Surface.ASPHALT], TORGET_GROUND.carPark);
        lay(ROAD_PAINT[Surface.ASPHALT], TORGET_GROUND.yard);
      }
      // Tallåsen (#2530): the mesh covers it in the game; it shows on the minimap, its lines no thinner than a pixel
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'miter';
      for (const { cover, p, widthM, closed } of [...TALLASEN_GROUND, ...TALLASEN_MARKINGS]) {
        ctx.strokeStyle = COVER_COLOUR[cover];
        ctx.lineWidth = Math.max(1, widthM * K);
        ctx.beginPath();
        trace(p, closed);
        ctx.stroke();
      }
      ctx.lineCap = ctx.lineJoin = 'round';
      // softest first, so where two surfaces of a class cross the harder one is painted on top, as the ribbons draw it;
      // a fixed order, not the data's, so an OSM refresh can't flip it
      const surfaceByRoad = D.r.map(r => surfaceOf(r)),
        used = [...new Set(surfaceByRoad)].sort((a, b) => SOFTNESS[b] - SOFTNESS[a] || a - b);
      for (const pass of [2, 1, 0])
        for (const c of [5, 4, 3, 2, 1, 0]) {
          // 2: soft outer edge of the verge, 1: gravel verge, 0: the road
          if (pass && c > 3) continue;
          ctx.lineWidth = (ROAD_W[c] + (pass === 2 ? 4.4 : pass ? 2.4 : 0)) * K;
          const stroke = (style: string, keep: (ri: number) => boolean) => {
            ctx.strokeStyle = style;
            ctx.beginPath();
            D.r.forEach((r, ri) => {
              if (r.c === c && !r.br && !r.laid && keep(ri)) trace(r.p); // not under a bridge: the channel bed shows there
            });
            ctx.stroke();
          };
          if (pass) stroke(pass === 2 ? 'rgba(179,167,140,.35)' : '#b3a78c', () => true);
          // the road one path per surface, so roads of one surface still join without a seam
          else for (const sf of used) stroke(ROAD_PAINT[sf], ri => surfaceByRoad[ri] === sf);
        }
      ctx.shadowColor = 'rgba(0,0,0,.45)';
      ctx.shadowBlur = 3 * K; // contact shadow around every footprint
      ctx.fillStyle = '#8a8378';
      ctx.beginPath();
      for (const b of D.b) trace(b.p, true);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
    })();
    const texture = new THREE.CanvasTexture(tex2d);
    texture.anisotropy = maxAnisotropy;
    texture.colorSpace = THREE.SRGBColorSpace;
    this.texture = texture;
  }

  Px = (x: number) => (x - this.x0) * this.K;
  Pz = (z: number) => (z - this.z0) * this.K;
  private trace = (p: readonly number[], close?: boolean) => {
    const { ctx, Px, Pz } = this;
    ctx.moveTo(Px(p[0]), Pz(p[1]));
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(Px(p[i]), Pz(p[i + 1]));
    if (close) ctx.closePath();
  };

  /**
   * Strokes the bridge roads onto `ctx` in world metres, under whatever transform the caller has set. The texture leaves
   * them out so the channel bed shows under the decks; the minimap draws them over its copy so its roads don't break (#398).
   */
  paintBridgeRoads(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const r of this.bridgeRoads) {
      ctx.strokeStyle = ROAD_PAINT[surfaceOf(r)];
      ctx.lineWidth = ROAD_W[r.c];
      ctx.beginPath();
      ctx.moveTo(r.p[0], r.p[1]);
      for (let i = 2; i < r.p.length; i += 2) ctx.lineTo(r.p[i], r.p[i + 1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Paints the jetties' planks over the maps, as paintBridgeRoads paints the roads over the water, in world metres. */
  paintJetties(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.fillStyle = JETTY_PAINT;
    for (const p of JETTY_PLANKS) {
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Bakes a soft shadow under every tree into the texture (the minimap shows them too); `spots` is x, z, scale per
   * tree, and a shadow's radius is `radiusM` at scale 1.
   */
  bakeTreeShadows(spots: readonly number[], blobTex: CanvasImageSource, alpha = 0.5, radiusM = 3.4) {
    const { ctx, K, Px, Pz } = this,
      N = spots.length / 3;
    ctx.globalAlpha = alpha;
    for (let i = 0; i < N; i++) {
      const r = radiusM * spots[i * 3 + 2] * K;
      ctx.drawImage(blobTex, Px(spots[i * 3]) - r, Pz(spots[i * 3 + 1]) - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    this.texture.needsUpdate = true;
  }
}

/**
 * A worn path's line in the world (flat x, z, ...), about a metre a point: a Catmull-Rom curve through its points in the
 * range's frame, straying a little to each side of it, slowly, as a path walked round tussocks and stones does.
 */
function wornLine(points: readonly (readonly [number, number])[], seed: number) {
  const curve: [number, number][] = [],
    last = points.length - 1;
  for (let i = 0; i < last; i++) {
    const p0 = points[Math.max(i - 1, 0)],
      p1 = points[i],
      p2 = points[i + 1],
      p3 = points[Math.min(i + 2, last)],
      n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])));
    for (let k = 0; k < n; k++) {
      const t = k / n,
        at = (a: number, b: number, c: number, d: number) =>
          0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      curve.push([at(p0[0], p1[0], p2[0], p3[0]), at(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  curve.push([points[last][0], points[last][1]]);
  return curve.flatMap(([a, d], j) => {
    const [pa, pd] = curve[Math.max(j - 1, 0)],
      [na, nd] = curve[Math.min(j + 1, curve.length - 1)],
      len = Math.hypot(na - pa, nd - pd) || 1,
      // the ends stay put, where a path meets a door or the parking
      fade = Math.min(1, j / 3, (curve.length - 1 - j) / 3),
      off =
        fade * RANGE_PATH_WOBBLE_M * (0.6 * Math.sin(j * 0.31 + seed * 2.1) + 0.4 * Math.sin(j * 0.83 + seed * 5.3)),
      w = rangeAt(a + (-(nd - pd) / len) * off, d + ((na - pa) / len) * off);
    return [w.x, w.z];
  });
}
