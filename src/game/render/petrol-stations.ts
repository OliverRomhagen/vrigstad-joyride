import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import {
  CANOPY,
  ISLAND,
  type PetrolStation,
  POST_U_M,
  PRICE_SIGN,
  PUMP_H_M,
  PUMP_U_M,
  underCanopy,
} from '#world/petrol-stations';
import { hash01 } from '#world/random';
import { SignFace } from '#world/signage';
import { INK_FLAG } from './ink-flag';
import { litAmount } from './lit-windows';
import { boxGeo, paintMat } from './models';

// The petrol stations (#798) planned by world/petrol-stations.ts: a flat roof with a lit band round its edge, the
// station's name on a plate that stands up over it, two pumps on an island between the posts, and a price sign by the
// road. After the stations of the 80s and 90s; no real chain's colours. Each is two meshes: its boxes, and all that
// lights up, whose faces are cells of one canvas.

/** how bright the lit parts are in the dark, of their own colours */
const LIT = 1.3;
/** the ground slopes under a station: its posts and its island go this far down into it (m) */
const FOOT_M = 1;
const PLATE = { w: 4.4, h: 1.25, y: 5.3 } as const;
/** a price sign's lit face starts this far over the ground (m) */
const PRICES_FROM_M = 3.6;
const PUMP = { w: 0.76, d: 0.5, topM: PUMP_H_M, faceH: 1.05 } as const;

/** A station's own colours: the lit band's foot and top, and the tube along its foot */
const GLOWS = [
  { foot: '#ffd428', top: '#e0560c', tube: '#f02a18' },
  { foot: '#38c8ff', top: '#0c3a9a', tube: '#b8f0ff' },
  { foot: '#a8f020', top: '#3c9a10', tube: '#fff0d8' },
];
const DARK = '#1a1c22',
  PALE = '#fff4dc',
  STEEL = '#c9c8c2',
  CONCRETE = '#a9a79f',
  RUBBER = '#15181c';

/** the cells of a station's part of the canvas (px): x, y, width, height */
type Cell = readonly [x: number, y: number, w: number, h: number];
const CELLS = {
  band: [0, 0, 32, 128],
  tube: [40, 0, 16, 16],
  lamp: [64, 0, 16, 16],
  ceiling: [88, 0, 16, 16],
  plate: [0, 136, 512, 146],
  prices: [784, 0, 224, 392],
  pumps: [
    [520, 0, 124, 192],
    [520, 200, 124, 192],
    [652, 0, 124, 192],
    [652, 200, 124, 192],
  ],
} as const satisfies Record<string, Cell | readonly Cell[]>;
const CANVAS_W = 1024,
  STATION_H = 400;

/** Kronor a litre as in the early 2000s: a guess at the level, the same at a station on every visit. */
function petrolPrices(osmId: number): (readonly [grade: string, price: string])[] {
  const a = 11.29 + Math.floor(hash01(osmId, 'petrol-price') * 60) / 100,
    kr = (v: number) => v.toFixed(2).replace('.', ',');
  return [
    ['95', kr(a)],
    ['98', kr(a + 0.5)],
    ['Diesel', kr(a - 0.74)],
  ];
}

const FONT = `"${SignFace.HEAVY}", system-ui, sans-serif`;

function drawStation(g: CanvasRenderingContext2D, name: string, glow: (typeof GLOWS)[number], osmId: number) {
  const box = (colour: string, x: number, y: number, w: number, h: number) => {
      g.fillStyle = colour;
      g.fillRect(x, y, w, h);
    },
    text = (said: string, colour: string, x: number, y: number, size: number, room: number) => {
      g.font = `400 ${size}px ${FONT}`;
      g.font = `400 ${size * Math.min(1, room / g.measureText(said).width)}px ${FONT}`;
      g.fillStyle = colour;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(said, x, y);
    };
  const [bx, by, bw, bh] = CELLS.band,
    fade = g.createLinearGradient(0, by, 0, by + bh);
  fade.addColorStop(0, glow.top);
  fade.addColorStop(1, glow.foot);
  g.fillStyle = fade;
  g.fillRect(bx, by, bw, bh);
  box(glow.tube, ...CELLS.tube);
  box('#f4fff8', ...CELLS.lamp);
  box('#6d7a74', ...CELLS.ceiling);

  const [nx, ny, nw, nh] = CELLS.plate;
  box(DARK, nx, ny, nw, nh);
  text(name.toUpperCase(), PALE, nx + nw / 2, ny + nh * 0.45, 72, nw - 48);
  box(glow.foot, nx + 24, ny + nh * 0.82, nw - 48, 7);

  for (const [k, [x, y, w, h]] of CELLS.pumps.entries()) {
    box('#e8e6de', x, y, w, h);
    box(glow.foot, x, y, w, 40); // its number over the display
    text(String(k + 1), DARK, x + w / 2, y + 21, 32, w);
    box(RUBBER, x + 12, y + 50, w - 24, 78);
    box('#c8f8e8', x + 22, y + 58, w - 44, 26);
    box('#c8f8e8', x + 22, y + 92, w - 44, 26);
    for (const [i, c] of [glow.tube, '#1a8a3a', '#1c1a1c'].entries()) box(c, x + 14 + i * 34, y + 142, 28, 28);
  }

  const [px, py, pw, ph] = CELLS.prices,
    cap = ph * 0.36;
  box(DARK, px, py, pw, ph);
  const head = g.createLinearGradient(0, py, 0, py + cap);
  head.addColorStop(0, glow.top);
  head.addColorStop(1, glow.foot);
  g.fillStyle = head;
  g.fillRect(px + 6, py + 6, pw - 12, cap - 12);
  box(DARK, px + 16, py + cap * 0.27, pw - 32, cap * 0.46); // on a dark plate, as over the pumps
  text(name.toUpperCase(), PALE, px + pw / 2, py + cap * 0.51, 40, pw - 48);
  const row = (ph - cap - 6) / 3;
  for (const [i, [grade, price]] of petrolPrices(osmId).entries()) {
    const y = py + cap + i * row;
    box('#fff8ea', px + 6, y, pw * 0.42, row - 6);
    text(grade, '#1c2a5a', px + 6 + pw * 0.21, y + row / 2 - 2, 38, pw * 0.36);
    text(price, '#ffa01e', px + pw * 0.72, y + row / 2 - 2, 44, pw * 0.46);
  }
}

/** The boxes of the canopy and its pumps, in the station's frame: x along the canopy, y up from its forecourt, z across. */
function canopyParts({ halfU, halfV, islands }: PetrolStation, colour: string): BoxPart[] {
  const { underM, topM } = CANOPY,
    out: BoxPart[] = [[halfU * 2, topM - underM, halfV * 2, 0, (topM + underM) / 2, 0, DARK]];
  // the name's plates, one on each side, standing up over the edge
  for (const s of [-1, 1])
    out.push(
      [PLATE.w + 0.06, PLATE.h + 0.06, 0.16, 0, PLATE.y, s * (halfV + 0.03), DARK],
      [0.16, PLATE.h + 0.06, PLATE.w + 0.06, s * (halfU + 0.03), PLATE.y, 0, DARK],
    );
  for (const v of islands) {
    const { halfU: along, halfV: across, heightM } = ISLAND;
    out.push([along * 2, heightM + FOOT_M, across * 2, 0, (heightM - FOOT_M) / 2, v, CONCRETE]);
    for (const s of [-1, 1]) {
      out.push(
        [0.36, underM, 0.36, s * POST_U_M, underM / 2, v, STEEL],
        [0.42, 0.5, 0.42, s * POST_U_M, 0.41, v, DARK],
      );
      const u = s * PUMP_U_M;
      out.push(
        [PUMP.w, PUMP.topM - heightM, PUMP.d, u, (PUMP.topM + heightM) / 2, v, '#e8e6de'],
        [PUMP.w + 0.02, 0.45, PUMP.d + 0.02, u, heightM + 0.225, v, colour],
        [PUMP.w + 0.16, 0.1, PUMP.d + 0.12, u, PUMP.topM + 0.05, v, DARK],
      );
      // on each side of it a nozzle in its holder, and the hose down from the top and up to it
      for (const f of [-1, 1])
        out.push(
          [0.1, 0.26, 0.1, u + f * 0.43, 1.1, v + f * 0.16, f > 0 ? '#1a8a3a' : '#c82018'],
          [0.05, 1.3, 0.05, u + f * 0.52, 1.25, v + f * 0.2, RUBBER],
          [0.05, 0.05, 0.12, u + f * 0.52, 0.6, v + f * 0.16, RUBBER],
          [0.05, 0.45, 0.05, u + f * 0.52, 0.8, v + f * 0.12, RUBBER],
          [0.16, 0.05, 0.05, u + f * 0.45, 1.88, v + f * 0.2, RUBBER],
        );
    }
  }
  return out;
}

/** The price sign's boxes, in its own frame: x across its face, z out of it. */
function priceSignParts(): BoxPart[] {
  const { halfW, halfD, heightM } = PRICE_SIGN,
    boardH = heightM - PRICES_FROM_M;
  return [
    ...[-1, 1].map(
      (s): BoxPart => [
        0.14,
        PRICES_FROM_M + 0.1 + FOOT_M,
        0.18,
        s * (halfW - 0.07),
        (PRICES_FROM_M + 0.1 - FOOT_M) / 2,
        0,
        STEEL,
      ],
    ),
    [halfW * 2 - 0.02, boardH, halfD * 2, 0, PRICES_FROM_M + boardH / 2, 0, DARK],
  ];
}

export interface PetrolStationsHandle {
  /** Once a frame, with lightLevel's dark: the stations light up with the windows and the shop signs. */
  update(dark: number): void;
  /** the canopies and the price signs are lit: the test hook's `lights.stationsLit` */
  readonly lit: boolean;
  /** the underside of the canopy over (x, z) (m), or Infinity where there is none */
  ceilingAt(x: number, z: number): number;
}

export interface PetrolStationsDeps {
  scene: THREE.Scene;
  stations: readonly PetrolStation[];
  /** a station's OSM id, which its prices come from */
  osmId(station: PetrolStation): number;
  heightAt(x: number, z: number): number;
  maxAnisotropy: number;
}

/** How high a station's forecourt lies: the ground's highest point under its islands, which stand level. */
function stationGroundM({ solids, islands }: PetrolStation, heightAt: PetrolStationsDeps['heightAt']) {
  let top = -Infinity;
  for (const { p } of solids.slice(0, islands.length))
    for (let i = 0; i < p.length; i += 2) top = Math.max(top, heightAt(p[i], p[i + 1]));
  return top;
}

export function addPetrolStations(deps: PetrolStationsDeps): PetrolStationsHandle {
  const { scene, stations, osmId, heightAt, maxAnisotropy } = deps;
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = STATION_H * Math.max(1, stations.length);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const glowOf = (i: number) => GLOWS[i % GLOWS.length];
  const draw = () =>
    stations.forEach((s, i) => {
      g.save();
      g.translate(0, i * STATION_H);
      drawStation(g, s.name, glowOf(i), osmId(s));
      g.restore();
    });
  draw();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  const material = new THREE.MeshLambertMaterial({ map: texture, emissiveMap: texture });
  material.emissive.setScalar(1);
  material.emissiveIntensity = 0;

  stations.forEach((s, i) => {
    const position: number[] = [],
      normal: number[] = [],
      uv: number[] = [];
    // a lit face `w` by `h` with its middle at (x, y, z) of the frame `m`, turned `turn` about y; `down` lays it facing the ground
    const _v = new THREE.Vector3(),
      _m = new THREE.Matrix4();
    const face = (
      m: THREE.Matrix4,
      [cx, cy, cw, ch]: Cell,
      [x, y, z]: [number, number, number],
      w: number,
      h: number,
      turn = 0,
      down = false,
    ) => {
      _m.makeRotationY(turn);
      if (down) _m.makeRotationX(Math.PI / 2);
      _m.setPosition(x, y, z).premultiply(m);
      _v.set(0, 0, 1).transformDirection(_m);
      const n = _v.toArray();
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        position.push(
          ..._v
            .set((a - 0.5) * w, (b - 0.5) * h, 0)
            .applyMatrix4(_m)
            .toArray(),
        );
        normal.push(...n);
        // half a pixel in, so a cell takes nothing from its neighbours
        uv.push(
          (cx + 0.5 + a * (cw - 1)) / CANVAS_W,
          1 - (i * STATION_H + cy + 0.5 + (1 - b) * (ch - 1)) / canvas.height,
        );
      }
    };
    const { underM, topM } = CANOPY,
      { halfU, halfV, islands } = s,
      frame = new THREE.Matrix4()
        .makeRotationY(Math.atan2(-s.uz, s.ux))
        .setPosition(s.x, stationGroundM(s, heightAt), s.z),
      boxes = boxGeo(canopyParts(s, glowOf(i).foot)).applyMatrix4(frame);
    for (let k = 0; k < 4; k++) {
      const long = k % 2 === 0,
        turn = (k * Math.PI) / 2,
        half = (long ? halfU : halfV) + 0.04,
        out = (long ? halfV : halfU) + 0.04,
        at = (y: number, off = 0): [number, number, number] => [
          Math.sin(turn) * (out + off),
          y,
          Math.cos(turn) * (out + off),
        ];
      face(frame, CELLS.band, at((underM + 0.18 + topM) / 2), half * 2, topM - underM - 0.18, turn);
      face(frame, CELLS.tube, at(underM + 0.09), half * 2, 0.18, turn);
      face(frame, CELLS.plate, at(PLATE.y, 0.08), PLATE.w, PLATE.h, turn);
    }
    face(frame, CELLS.ceiling, [0, underM - 0.01, 0], halfU * 2 - 0.2, halfV * 2 - 0.2, 0, true);
    for (const x of [-0.7, -0.24, 0.24, 0.7])
      for (const z of [-0.6, 0.6]) face(frame, CELLS.lamp, [x * halfU, underM - 0.04, z * halfV], 0.7, 0.4, 0, true);
    // the pumps are numbered along an island, and on from it on the next
    const pumps = islands.flatMap(v => [-PUMP_U_M, PUMP_U_M].map(u => ({ u, v })));
    for (const [k, { u, v }] of pumps.entries())
      for (const turn of [0, Math.PI])
        face(
          frame,
          CELLS.pumps[k % CELLS.pumps.length], // a fifth pump is number 1 again: only four are drawn
          [u, PUMP.topM - 0.08 - PUMP.faceH / 2, v + Math.cos(turn) * (PUMP.d / 2 + 0.01)],
          PUMP.w - 0.08,
          PUMP.faceH,
          turn,
        );
    const geometries = [boxes];
    if (s.sign) {
      const { x, z, nx, nz } = s.sign,
        at = new THREE.Matrix4().makeRotationY(Math.atan2(nx, nz)).setPosition(x, heightAt(x, z), z);
      geometries.push(boxGeo(priceSignParts()).applyMatrix4(at));
      const h = PRICE_SIGN.heightM - PRICES_FROM_M - 0.1;
      for (const turn of [0, Math.PI])
        face(
          at,
          CELLS.prices,
          [0, PRICES_FROM_M + 0.05 + h / 2, Math.cos(turn) * (PRICE_SIGN.halfD + 0.01)],
          PRICE_SIGN.halfW * 2 - 0.1,
          h,
          turn,
        );
    }
    for (const geometry of geometries) {
      const mesh = new THREE.Mesh(geometry, paintMat);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData[INK_FLAG] = true; // inked in the toon style, like the houses
      scene.add(mesh);
    }
    const lit = new THREE.BufferGeometry();
    lit.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    lit.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    lit.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const faces = new THREE.Mesh(lit, material);
    faces.receiveShadow = true;
    scene.add(faces);
  });

  // the letters are the system's own until the typeface has arrived
  document.fonts.load(`400 72px ${FONT}`, 'Åäö').then(
    () => {
      draw();
      texture.needsUpdate = true;
    },
    err => console.warn("The petrol stations' typeface is missing", err),
  );
  const undersides = new Map(stations.map(s => [s, stationGroundM(s, heightAt) + CANOPY.underM]));
  return {
    ceilingAt(x, z) {
      const s = underCanopy(stations, x, z);
      return (s && undersides.get(s)) ?? Infinity;
    },
    get lit() {
      return material.emissiveIntensity > 0;
    },
    update(dark) {
      material.emissiveIntensity = LIT * litAmount(dark);
    },
  };
}
