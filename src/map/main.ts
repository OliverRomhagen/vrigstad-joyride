// @ts-nocheck
// Moved as-is from the single-file prototype (#44); it gets types as it is split into modules.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import raw from '../../data/vrigstad.json';
import '../fonts/families';
import { BuildingIndex } from '#world/buildings';
import { withBuildingEdits } from '#world/edits';
import { DEPA_GRAVEL } from '#world/hagabanan-layout';
import { LabelKind, ROAD_WIDTH_M as ROAD_W } from '#world/data';
import { BridgeIndex } from '#world/bridges';
import { Decks } from '#world/decks';
import { DivingTower } from '#world/diving-tower';
import { Heightfield } from '#world/heightfield';
import { BuildingShellsByMaterial } from '#world/mesh/building-shells';
import { TerrainMesh } from '#world/mesh/terrain';
import { DetailLevel } from '#world/mesh/tree-models';
import { VegetationRenderer } from '#world/mesh/vegetation-renderer';
import { WaterMaterial } from '#world/mesh/water-material';
import { WaterSurface } from '#world/mesh/water-surface';
import { makeRnd } from '#world/random';
import { TRACK_APRON_COLOUR, TRACK_APRON_M, TRACK_DIRT_COLOUR, TRACK_HALF_W_M } from '#world/race-track';
import { BridgeMesh } from '#world/mesh/bridge-mesh';
import { deckMeshes, SLATTSJON_JETTIES } from '#world/mesh/deck-mesh';
import { divingTowerMesh } from '#world/mesh/diving-tower-mesh';
import { withForecourts, withShopsCut } from '#world/petrol-stations';
import { RoadNetwork } from '#world/roads';
import { buildStreetscape, StreetscapeIndex } from '#world/streetscape';
import { STREETSCAPE_OVERRIDES } from '#world/streetscape-overrides';
import { classifyStreetscape } from '#world/streetscape-rules';
import { GroundCover, TALLASEN_GROUND, TALLASEN_MARKINGS } from '#world/tallasen-markings';
import { LEGACY_LIGHT } from '#world/three-legacy';
import { treeSpots } from '#world/trees';
import { placeVegetation } from '#world/vegetation';
import { VEGETATION_PALETTE } from '#world/vegetation-palette';
import { layoutShore } from '#world/shore';
import { BATHING_JETTY, DIVING_JETTY, keptClear, PLANTED, shallows, withSlattsjon } from '#world/slattsjon';
import { Water } from '#world/water';
import { MAP_WATER_DARK, MAP_WATER_LIGHT } from '#world/water-palette';
import { WaterBodies } from '#world/water-shapes';
import { reloadAfterLoss, searchAfterLoss } from '#game/render/device-loss';
import { portMeshes, startOnCanvas } from '#game/render/webgpu-renderer';

const { data: editedWorld, unmatched: unmatchedEdits } = withBuildingEdits(withShopsCut(withSlattsjon(raw)));
const { data: D } = withForecourts(editedWorld);   // the petrol stations' forecourts, as in the game
if (unmatchedEdits.length) console.warn(`Builder: ${unmatchedEdits.length} building edit(s) match no building`, unmatchedEdits);

(async function () {
'use strict';
const [X0, Z0, X1, Z1] = D.bounds, NX = D.nx, NZ = D.nz, EX = 2;
// the game's river channels and lake shores, cut into the same doubled relief (src/world/water-shapes.ts)
const baseGround = new Heightfield(D), waterBodies = new WaterBodies(D, baseGround, { levelsFrom: raw, shallows }), shore = layoutShore(waterBodies, baseGround, keptClear);
const heightfield = new Heightfield(D, { exaggeration: EX, cut: waterBodies }), hAt = heightfield.heightAt.bind(heightfield);
// the cut ground in metres, as the game's water reads it: what is wet, and so where the streetscape builds, matches the game's
const unexaggerated = { heightAt: (x: number, z: number) => hAt(x, z) / EX };
const minE = heightfield.minElevationM, maxE = heightfield.maxElevationM;
document.getElementById('relief').textContent = Math.round(minE) + '–' + Math.round(maxE) + ' m above sea level';

const PAL = {
  light: { streetSw: '#9a9a8e', sidewalk: '#e4ded2', parking: '#dcd8cf', crossing: '#ffffff', sky: '#dfe9ea', ground: '#eef0d2', land: ['#f1e9d8', '#f7edb0', '#e3dcd6', '#d5e8b8', '#cfe0bd', '#bcd9a2', '#a9d48f'],
    water: '#9fcdea', waterLine: '#6fb0dc', sand: 'rgba(222,206,160,.9)', gravel: 'rgba(170,165,152,.8)', contour: 'rgba(150,95,50,.42)',
    road: [['#f0a03c', '#8a5a1e'], ['#f7d774', '#9a8440'], ['#ffffff', '#9a9a8e'], ['#ffffff', '#b0b0a4']], track: '#9c7a52', path: '#6b5a48', raceDirt: TRACK_DIRT_COLOUR, raceApron: TRACK_APRON_COLOUR,
    sport: { [GroundCover.GRASS]: '#a9d48f', [GroundCover.GRASS_DARK]: '#a4d08a', [GroundCover.CLAY]: '#c9876a', [GroundCover.SAND]: '#ead9a8', [GroundCover.ASPHALT]: '#c9c7c0', [GroundCover.RED_GRAVEL]: '#dfc0ae', [GroundCover.TIMBER]: '#9c7a52', [GroundCover.LINE]: '#ffffff' },
    text: '#2b2b26', halo: 'rgba(255,255,255,.85)', tree: '#5f9150', earth: '#b79f7c',
    wall: '#e9e2d3', roof: '#7b6a5e', lmWall: '#a8392a', lmRoof: '#5b2a22', bridge: '#ffffff' },
  dark: { streetSw: '#5b6660', sidewalk: '#3f4842', parking: '#343b37', crossing: '#9aa39c', sky: '#0e1513', ground: '#232d27', land: ['#2b2f2b', '#353522', '#2e2c2f', '#26372a', '#26352b', '#1c3a26', '#2c4a2c'],
    water: '#163d57', waterLine: '#2a6289', sand: 'rgba(120,108,80,.9)', gravel: 'rgba(90,90,86,.8)', contour: 'rgba(200,150,100,.26)',
    road: [['#c98a3a', '#3a2a12'], ['#a8914a', '#332d16'], ['#5b6660', '#151a17'], ['#4b5550', '#151a17']], track: '#7a6548', path: '#8a7b68', raceDirt: '#5e4434', raceApron: '#4b372a',
    sport: { [GroundCover.GRASS]: '#2c4a2c', [GroundCover.GRASS_DARK]: '#2a472a', [GroundCover.CLAY]: '#5a3426', [GroundCover.SAND]: '#5a5138', [GroundCover.ASPHALT]: '#4b5550', [GroundCover.RED_GRAVEL]: '#4f3d35', [GroundCover.TIMBER]: '#6b5236', [GroundCover.LINE]: '#9aa39c' },
    text: '#dfe5dd', halo: 'rgba(10,14,12,.85)', tree: '#2f5a3a', earth: '#3a3229',
    wall: '#a9a497', roof: '#5f5a55', lmWall: '#c5543f', lmRoof: '#6b3028', bridge: '#8f938e' }
};
const isDark = () => { const t = document.documentElement.dataset.theme;
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };

// ---- renderer ----
// three's WebGPURenderer (#876), on WebGPU or its WebGL 2 fallback, started as the game starts it
// (src/game/render/webgpu-renderer.ts): again on WebGL 2 where a start hangs, on the fresh canvas it hands back, and
// where that fails too the map can't draw. Its limits come from gpu, as it has no renderer.capabilities.
// The tab's own storage remembers a lost device, as the game's does (src/game/render/device-loss.ts)
const tabStore = (() => { try { return sessionStorage; } catch { return null; } })();
const { gpu, canvas } = await startOnCanvas(document.getElementById('gl'), searchAfterLoss(location.search, tabStore), true);
if (!gpu) { document.getElementById('fail').hidden = false; document.getElementById('ui').hidden = true; return; }
const renderer = gpu.renderer;
// lost graphics (a phone with the browser in the background, #823) say so and reload, as the game's do
reloadAfterLoss(canvas, gpu, () => { const fail = document.getElementById('fail'); fail.textContent = 'The graphics were interrupted. Waiting for them to come back…'; fail.hidden = false; document.getElementById('ui').hidden = true; document.getElementById('labels').hidden = true; }, tabStore); // the place labels stand over the canvas, and would float over the message
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // as in r128: the map's look was tuned without sRGB output encoding
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 10, 12000);
const controls = new OrbitControls(camera, canvas);
const centerY = hAt(0, 0);
controls.target.set(0, centerY, 0);
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 120; controls.maxDistance = 5200;
controls.screenSpacePanning = false;
const query = new URLSearchParams(location.search);
// ?focus=x,z (metres from Torget) starts the view close in over that spot, with a pin: the wiki's place pages embed it.
// Each part must be a plain decimal (Number also takes '', '0x1F' and '1e9') inside the map's bounds: a spot off it
// is a bad link, and gets the plain overview rather than a pin at the edge.
const focus = (query.get('focus') || '').split(',')
  .map((part, k) => (/^\s*-?\d+(\.\d+)?\s*$/.test(part) && Number(part) >= D.bounds[k] && Number(part) <= D.bounds[k + 2] ? Number(part) : NaN));
const hasFocus = focus.length === 2 && focus.every(Number.isFinite);
let focusY = 0;   // what the spot stands on, set once the bridges are built (the ?focus pin, below)
const FOCUS_ZOOM = 0.3;   // share of the overview's camera distance for the focused first view
// the camera's offset from the village centre
const VIEW_OFFSET = new THREE.Vector3(-1300, 1550 - centerY, 2650), TOP_OFFSET = new THREE.Vector3(0, 3400 - centerY, 0.5);
// Reset and Top look at the whole village; ?focus's first view takes the overview's angle, FOCUS_ZOOM as far from the spot
function setView(top, focused = false) {
  if (focused) controls.target.set(focus[0], focusY, focus[1]); else controls.target.set(0, centerY, 0);
  camera.position.copy(top ? TOP_OFFSET : VIEW_OFFSET).multiplyScalar(focused ? FOCUS_ZOOM : 1).add(controls.target);
  controls.update(); requestRender();
}

scene.add(new THREE.AmbientLight(0xffffff, 0.64 * LEGACY_LIGHT));
const sun = new THREE.DirectionalLight(0xffffff, 0.56 * LEGACY_LIGHT);
sun.position.set(-1500, 1700, 1100);
sun.castShadow = true;
sun.shadow.autoUpdate = false;   // drawn once, at the end: WebGPU reads only this light's flags, WebGL the renderer's shadowMap's as well
sun.shadow.mapSize.set(4096, 4096);
// the shadow camera's box fits the world's bounds as the sun sees them: a fixed box missed the east edge once the world grew
{
  const toSun = sun.position.clone().normalize(), right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), toSun).normalize(), up = new THREE.Vector3().crossVectors(toSun, right);
  let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity;
  for (const x of [X0, X1]) for (const z of [Z0, Z1]) for (const y of [0, 300]) {
    const a = right.x * x + right.y * y + right.z * z, u = up.x * x + up.y * y + up.z * z;
    l = Math.min(l, a); r = Math.max(r, a); b = Math.min(b, u); t = Math.max(t, u);
  }
  Object.assign(sun.shadow.camera, { left: l - 50, right: r + 50, bottom: b - 50, top: t + 50, near: 200, far: 5200 });
}
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 1.2;
scene.add(sun);

// ---- streetscape: the game's layout of pavements, corners, parking and crossings, painted as 2D outlines (#187) ----
const bridgeIndex = new BridgeIndex(D, new Heightfield(D, { exaggeration: EX }), heightfield);   // the bridges (#238): their walkways fit the streetscape below
const street = (function () {
  const roads = new RoadNetwork(D, heightfield), buildings = new BuildingIndex(D);
  const sides = classifyStreetscape(D, roads, buildings, STREETSCAPE_OVERRIDES);
  bridgeIndex.fitWalkways(roads.lines, (ri, side) => (side < 0 ? sides[ri].left : sides[ri].right).sidewalk === 'present');
  return buildStreetscape({ data: D, roads, heightfield, buildings, water: new Water(D, roads, { bodies: waterBodies, ground: unexaggerated }), sides });
})();
function paintStreetscape(pal, before) {
  if (before) {   // parking areas under the roads, so aisles run over them
    ctx.fillStyle = pal.parking; ctx.beginPath();
    for (const lot of street.lots) { const a = D.pa[lot.ai]; trace(a.p, true); for (const h of a.h || []) trace(h, true); }
    ctx.fill('evenodd'); return;
  }
  ctx.fillStyle = pal.sidewalk;
  for (const s of [...street.strips, ...street.corners]) {   // one fill each: left and right strips wind opposite ways
    const ring = s.inner.slice(); for (let i = s.outer.length - 2; i >= 0; i -= 2) ring.push(s.outer[i], s.outer[i + 1]);
    ctx.beginPath(); trace(ring, true); ctx.fill();
  }
  // mapped crossings: a short bar across the road
  ctx.strokeStyle = pal.crossing; ctx.lineCap = 'butt';
  for (const x of D.x || []) {
    if (x.r === undefined) continue;
    const p = D.r[x.r].p, v = x.v, a = Math.max(0, v - 1) * 2, b = Math.min(p.length / 2 - 1, v + 1) * 2, dx = p[b] - p[a], dz = p[b + 1] - p[a + 1], l = Math.hypot(dx, dz) || 1;
    ctx.lineWidth = 3 * K; ctx.beginPath(); ctx.moveTo(PX(x.x - dz / l * ROAD_W[D.r[x.r].c] / 2), PZ(x.z + dx / l * ROAD_W[D.r[x.r].c] / 2));
    ctx.lineTo(PX(x.x + dz / l * ROAD_W[D.r[x.r].c] / 2), PZ(x.z - dx / l * ROAD_W[D.r[x.r].c] / 2)); ctx.stroke();
  }
  ctx.lineCap = 'round';
}

// ---- map texture ----
const maxTextureSize = gpu.maxTextureSize;
const CW = (Math.min(innerWidth, innerHeight) < 600 || maxTextureSize < 4096) ? 2048 : 4096;
const K = CW / (X1 - X0);   // pixels per metre, the same along z: the canvas is as tall as the world is deep
const CH = Math.round((Z1 - Z0) * K);
const tex2d = document.createElement('canvas'); tex2d.width = CW; tex2d.height = CH;
const ctx = tex2d.getContext('2d');
const texture = new THREE.CanvasTexture(tex2d);
texture.anisotropy = gpu.maxAnisotropy;
const PX = x => (x - X0) * K, PZ = z => (z - Z0) * K;
function trace(p, close) {
  ctx.moveTo(PX(p[0]), PZ(p[1]));
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(PX(p[i]), PZ(p[i + 1]));
  if (close) ctx.closePath();
}
function contours(step) {
  const e = D.elev, c = (X1 - X0) / (NX - 1) * K, N = NX;
  ctx.beginPath();
  for (let lev = Math.ceil(minE / step) * step; lev < maxE; lev += step) {
    const L = lev * 10 + 0.01;
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = e[j * N + i], b = e[j * N + i + 1], d = e[(j + 1) * N + i], cc = e[(j + 1) * N + i + 1];
      const pts = [];
      if ((a > L) !== (b > L)) pts.push(i + (L - a) / (b - a), j);
      if ((b > L) !== (cc > L)) pts.push(i + 1, j + (L - b) / (cc - b));
      if ((d > L) !== (cc > L)) pts.push(i + (L - d) / (cc - d), j + 1);
      if ((a > L) !== (d > L)) pts.push(i, j + (L - a) / (d - a));
      for (let k = 0; k + 3 < pts.length; k += 4) { ctx.moveTo(pts[k] * c, pts[k + 1] * c); ctx.lineTo(pts[k + 2] * c, pts[k + 3] * c); }
    }
  }
  ctx.stroke();
}
function streetNames(pal) {
  const best = {};
  for (const r of D.r) {
    if (!r.n || r.c > 2 || r.n.length < 3) continue;
    let len = 0; for (let i = 2; i < r.p.length; i += 2) len += Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]);
    if (!best[r.n] || best[r.n].len < len) best[r.n] = { r, len };
  }
  const fs = Math.round(9.5 * K);
  // condensed: Saira's 75% width, street names as long as they were in Barlow Condensed, to fit short road pieces. In the
  // font string, not ctx.fontStretch, which Safari and Firefox don't have
  ctx.font = '600 condensed ' + fs + 'px "Saira Variable","Arial Narrow",Arial,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const at = (p, dist) => { let acc = 0;
    for (let i = 2; i < p.length; i += 2) { const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
      if (acc + l >= dist) { const t = (dist - acc) / l; return [p[i - 2] + t * (p[i] - p[i - 2]), p[i - 1] + t * (p[i + 1] - p[i - 1])]; } acc += l; }
    return [p[p.length - 2], p[p.length - 1]]; };
  for (const name in best) {
    const { r, len } = best[name], w = ctx.measureText(name).width / K;
    if (len < w * 1.15) continue;
    const a = at(r.p, len / 2 - w / 2), b = at(r.p, len / 2 + w / 2), m = at(r.p, len / 2);
    let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI;
    ctx.save(); ctx.translate(PX(m[0]), PZ(m[1])); ctx.rotate(ang);
    ctx.lineWidth = fs * 0.32; ctx.strokeStyle = pal.halo; ctx.strokeText(name, 0, 0);
    ctx.fillStyle = pal.text; ctx.fillText(name, 0, 0); ctx.restore();
  }
}
function paint(pal) {
  ctx.setLineDash([]); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = pal.ground; ctx.fillRect(0, 0, CW, CH);
  for (const k of [0, 1, 2, 3, 4, 5, 6]) {
    ctx.fillStyle = pal.land[k]; ctx.beginPath();
    for (const l of D.l) if (l.k === k) trace(l.p, true);
    ctx.fill();
  }
  // Hagabanan's depå gravel (#117), as the game paints it: in the palette's see-through gravel, under the contours
  { const [gx0, gz0, gx1, gz1] = DEPA_GRAVEL; ctx.fillStyle = pal.gravel; ctx.fillRect(PX(gx0), PZ(gz0), (gx1 - gx0) * K, (gz1 - gz0) * K); }
  ctx.strokeStyle = pal.contour; ctx.lineWidth = Math.max(1, 0.9 * K); contours(5);
  ctx.strokeStyle = pal.waterLine;
  for (const w of D.ww) { ctx.lineWidth = (w.k === 0 ? 7 : 2.5) * K; ctx.beginPath(); trace(w.p); ctx.stroke(); }
  ctx.fillStyle = pal.water; ctx.lineWidth = Math.max(1, 0.8 * K);
  for (const w of D.w) { ctx.beginPath(); for (const ring of w) trace(ring, true); ctx.fill('evenodd'); ctx.stroke(); }
  ctx.strokeStyle = pal.water;
  for (const w of D.ww) { ctx.lineWidth = (w.k === 0 ? 5.5 : 1.5) * K; ctx.beginPath(); trace(w.p); ctx.stroke(); }
  // the shore's sand and gravel, as the game paints them
  ctx.lineWidth = 2.6 * K;
  for (const st of shore.stretches) { if (st.type !== 'sandy' && st.type !== 'stony') continue;
    ctx.strokeStyle = st.type === 'sandy' ? pal.sand : pal.gravel; ctx.beginPath();
    ctx.moveTo(PX(st.x + st.nx - st.tx * 4), PZ(st.z + st.nz - st.tz * 4)); ctx.lineTo(PX(st.x + st.nx + st.tx * 4), PZ(st.z + st.nz + st.tz * 4)); ctx.stroke(); }
  paintStreetscape(pal, true);
  // Hagabanan's dirt and its verge (#117), as the game paints them
  for (const t of D.rc ?? []) for (const [line, closed] of [[t.loop, true], [t.start, false]]) {
    if (!line) continue;
    ctx.strokeStyle = pal.raceApron; ctx.lineWidth = 2 * (TRACK_HALF_W_M + TRACK_APRON_M) * K; ctx.beginPath(); trace(line, closed); ctx.stroke();
    ctx.strokeStyle = pal.raceDirt; ctx.lineWidth = 2 * TRACK_HALF_W_M * K; ctx.beginPath(); trace(line, closed); ctx.stroke();
  }
  // Tallåsen's pitches, courts, gravel and asphalt (#2530), as the game lays them, in the palette's colours; the lines no thinner than a pixel
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  for (const { cover, p, widthM, closed } of [...TALLASEN_GROUND, ...TALLASEN_MARKINGS]) {
    ctx.strokeStyle = pal.sport[cover]; ctx.lineWidth = Math.max(1, widthM * K); ctx.beginPath(); trace(p, closed); ctx.stroke();
  }
  ctx.lineJoin = 'round';
  // paths and tracks
  ctx.lineCap = 'butt';
  ctx.setLineDash([4 * K, 3 * K]); ctx.strokeStyle = pal.path; ctx.lineWidth = Math.max(1.2, 1.1 * K);
  ctx.beginPath(); for (const r of D.r) if (r.c === 5 && !r.br) trace(r.p); ctx.stroke();
  ctx.setLineDash([8 * K, 4 * K]); ctx.strokeStyle = pal.track; ctx.lineWidth = Math.max(1.5, 2 * K);
  ctx.beginPath(); for (const r of D.r) if (r.c === 4 && !r.br) trace(r.p); ctx.stroke();
  ctx.setLineDash([]); ctx.lineCap = 'round';
  // roads: all casings first, then fills, minor to major
  for (const pass of [1, 0]) for (const c of [3, 2, 1, 0]) {
    ctx.strokeStyle = pal.road[c][pass]; ctx.lineWidth = (ROAD_W[c] + (pass ? 2 : 0)) * K;
    ctx.beginPath(); for (const r of D.r) if (r.c === c && !r.br) trace(r.p); ctx.stroke();
  }
  paintStreetscape(pal, false);
  streetNames(pal);
  texture.needsUpdate = true;
}

// ---- terrain mesh with a solid base ----
const terrainMat = new THREE.MeshLambertMaterial({ map: texture }), earthMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
const BASE_DEPTH_M = 45;   // how far the solid base reaches below the lowest ground
const terrain = new TerrainMesh(heightfield, { skirtDepthM: BASE_DEPTH_M, material: terrainMat, skirtMaterial: earthMat });
scene.add(terrain.surface, ...terrain.refined, terrain.skirt);

// ---- water: the game's lake and river surfaces, standing still, recoloured with the theme ----
const waterHorizon = new THREE.Color(), waterSun = sun.position.clone().normalize();
const waterLook = { colourSpace: 'as-written', detail: 'lite', sunDir: waterSun, horizon: waterHorizon };
const lakeWater = new WaterMaterial({ ...waterLook, colours: MAP_WATER_LIGHT, flowing: false }), riverWater = new WaterMaterial({ ...waterLook, colours: MAP_WATER_LIGHT, flowing: true });
Object.assign(riverWater.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
const waterSurface = new WaterSurface(waterBodies, { lakeMaterial: lakeWater.material, riverMaterial: riverWater.material, exaggeration: EX });
scene.add(...waterSurface.meshes);

// ---- bridges (#238): the game's structures, drawing their own deck, since the map has no road ribbons ----
const bridgeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const bridges = new BridgeMesh(bridgeIndex, { materials: { body: bridgeMat, railing: bridgeMat }, top: true, groundAt: hAt });
scene.add(...bridges.meshes);
// Slättsjön's jetties (#2602), the game's meshes, on the lake as the map draws it: its level doubled with the relief
scene.add(...deckMeshes(SLATTSJON_JETTIES, new Decks([BATHING_JETTY, DIVING_JETTY], (x, z) => waterBodies.levelAt(x, z) * EX), hAt));
scene.add(divingTowerMesh(new DivingTower((x, z) => waterBodies.levelAt(x, z) * EX, hAt).level));   // the diving tower on its jetty (#2603)

// ---- buildings ----
// one mesh per material, so a theme change only recolours them
const mats = { wall: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), roof: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }),
  lmWall: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), lmRoof: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }) };
const HOUSE = { walls: 'wall', roof: 'roof' }, LANDMARK = { walls: 'lmWall', roof: 'lmRoof' };   // landmarks: the church and the inn
// a house the builder painted (#779) gets a wall material of its own, keyed by its colour; the theme leaves it alone
const paintedWall = (colour) => {
  const key = 'paint:' + colour;
  if (!mats[key]) mats[key] = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: colour });
  return key;
};
for (const b of D.b) if (b.colour) paintedWall(b.colour); // the shells group by material keys, so these must exist first
const shells = new BuildingShellsByMaterial(D, heightfield, { materials: mats, materialsFor: b => b.colour ? { walls: paintedWall(b.colour), roof: 'roof' } : b.k ? LANDMARK : HOUSE });
scene.add(...shells.meshes);

// ---- trees in mapped woodland ----
const treeMat = new THREE.MeshLambertMaterial();
const TREE_M2_PER_TRY = 95;   // one try at a tree per this much of a wood's bounding box
const forestSpots = treeSpots(D, makeRnd(57355), { squareMetresPerTry: TREE_M2_PER_TRY, minScale: 0.7, scaleSpread: 0.7 });
(function () {
  const spots = forestSpots;
  const geo = new THREE.ConeGeometry(3.4, 13, 6); geo.translate(0, 6.5, 0);
  const mesh = new THREE.InstancedMesh(geo, treeMat, spots.length / 3), m4 = new THREE.Matrix4();
  for (let i = 0; i < spots.length / 3; i++) { const s = spots[i * 3 + 2];
    m4.makeScale(s, s, s); m4.setPosition(spots[i * 3], hAt(spots[i * 3], spots[i * 3 + 1]) - 0.5, spots[i * 3 + 1]); mesh.setMatrixAt(i, m4); }
  mesh.castShadow = true; scene.add(mesh);
})();

// ---- town trees and riverside greenery (#250): the game's rules on the unexaggerated ground, drawn at their far level ----
// the map's forest and furniture differ from the game's, so a tree here and there can differ too
const vegetationMat = (function () {
  const roads = new RoadNetwork(D, heightfield), buildings = new BuildingIndex(D);
  const water = new Water(D, roads, { bodies: waterBodies, ground: unexaggerated }), trees = forestSpots.slice();
  for (const t of street.trees) trees.push(t.x, t.z, 0.75);
  const { placements } = placeVegetation({ data: D, roads, buildings, heightfield: baseGround, water, trees, street: new StreetscapeIndex(street, D, heightfield), planted: PLANTED, clear: keptClear });
  const draw = new VegetationRenderer(placements, { groundAt: hAt, colour: t => new THREE.Color(VEGETATION_PALETTE[t]), forceLevel: DetailLevel.FAR, castShadows: false });
  scene.add(...draw.meshes);
  return draw.material;
})();

// ---- the ?focus pin ----
const PIN_POST_M = 60, PIN_BALL_R_M = 9;   // tall enough to show from the focused view
if (hasFocus) {   // a gold post with a ball on top, sunk a little into it
  // over a lake or a river the heightfield is the cut bed, and a bridge's deck stands above both: the highest wins
  const [x, z] = focus, ground = hAt(x, z), level = waterBodies.levelAt(x, z);
  focusY = Math.max(ground, Number.isNaN(level) ? ground : level * EX, bridgeIndex.deckAt(x, z) ?? ground);
  const pin = new THREE.Group(), gold = new THREE.MeshLambertMaterial({ color: 0xe8b44a, emissive: 0x4a3000 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, PIN_POST_M, 8), gold); post.position.y = PIN_POST_M / 2;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(PIN_BALL_R_M, 16, 12), gold); ball.position.y = PIN_POST_M + PIN_BALL_R_M * 0.45;
  pin.add(post, ball); pin.position.set(focus[0], focusY, focus[1]); scene.add(pin);
}

// ---- place-name labels ----
const labelBox = document.getElementById('labels');
const labels = D.labels.map(l => { const el = document.createElement('div');
  el.className = 'lbl ' + l.k; el.textContent = l.t; if (l.k !== LabelKind.WATER) el.appendChild(document.createElement('i'));
  labelBox.appendChild(el);
  return { el, k: l.k, v: new THREE.Vector3(l.x, hAt(l.x, l.z) + (l.k === LabelKind.WATER ? 1 : 26), l.z) }; });
const tmp = new THREE.Vector3();
function placeLabels() {
  const w = canvas.clientWidth, h = canvas.clientHeight, taken = [];
  for (const l of labels) {
    tmp.copy(l.v).project(camera);
    const ok = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
    l.el.hidden = !ok;
    if (ok) { const x = (tmp.x + 1) / 2 * w, y = (1 - tmp.y) / 2 * h;
      if (!l.w) l.w = l.el.offsetWidth || 90;
      const bx = [x - l.w / 2 - 4, y - (l.k === LabelKind.WATER ? 12 : 36), x + l.w / 2 + 4, y + (l.k === LabelKind.WATER ? 12 : 0)];
      if (taken.some(t => bx[0] < t[2] && bx[2] > t[0] && bx[1] < t[3] && bx[3] > t[1])) { l.el.hidden = true; continue; }
      taken.push(bx);
      l.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,' + (l.k === LabelKind.WATER ? '-50%' : '-100%') + ')'; }
  }
}

// ---- legend ----
function legend(pal) {
  const rows = [['Building', pal.wall], ['Church, inn', pal.lmWall], ['Main road', pal.road[0][0], 'ln'], ['Street', pal.streetSw, 'ln'],
    ['Path, track', pal.track, 'ln dash'], ['Water', pal.water], ['Woodland', pal.land[5]], ['Farmland', pal.land[1]],
    ['Built-up area', pal.land[0]], ['Sports pitch', pal.land[6]], ['Contour, 5 m', pal.contour, 'ln']];
  const ul = document.getElementById('legend-list'); ul.textContent = '';
  for (const r of rows) { const li = document.createElement('li'), sw = document.createElement('span');
    sw.className = 'sw ' + (r[2] || ''); if (r[2]) sw.style.borderTopColor = r[1]; else sw.style.background = r[1];
    li.appendChild(sw); li.appendChild(document.createTextNode(r[0])); ul.appendChild(li); }
}

// ---- theme, render loop ----
let queued = false;
function requestRender() { if (!queued) { queued = true; requestAnimationFrame(render); } }
function render() {
  queued = false;
  renderer.render(scene, camera);
  placeLabels();
  document.getElementById('north-g').setAttribute('transform', 'rotate(' + (controls.getAzimuthalAngle() * 180 / Math.PI).toFixed(1) + ')');
}
function applyTheme() {
  const pal = PAL[isDark() ? 'dark' : 'light'];
  scene.background = new THREE.Color(pal.sky);
  earthMat.color.set(pal.earth); treeMat.color.set(pal.tree); bridgeMat.color.set(pal.bridge); vegetationMat.color.setScalar(isDark() ? 0.6 : 1);
  waterHorizon.set(pal.sky); for (const w of [lakeWater, riverWater]) w.setColours(isDark() ? MAP_WATER_DARK : MAP_WATER_LIGHT);
  for (const k in mats) if (pal[k]) mats[k].color.set(pal[k]); // the builder's painted walls (paint:…) keep their colour
  paint(pal); legend(pal); requestRender();
}
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); requestRender();
}
controls.addEventListener('change', requestRender);
addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(applyTheme);

document.getElementById('b-reset').onclick = () => setView(false);
document.getElementById('b-top').onclick = () => setView(true);
function zoom(f) { const d = camera.position.clone().sub(controls.target);
  d.setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, d.length() * f)));
  camera.position.copy(controls.target).add(d); controls.update(); requestRender(); }
document.getElementById('b-in').onclick = () => zoom(0.7);
document.getElementById('b-out').onclick = () => zoom(1 / 0.7);
document.getElementById('c-labels').onchange = e => { labelBox.hidden = !e.target.checked; requestRender(); };
// ?embed (the wiki's infoboxes): a small frame, so only the map, the north arrow and the credit stay; the wiki's
// "Open full screen" opens it without. Inside a page that scrolls, the frame leaves the page its gestures: the wheel
// scrolls the page rather than zooming, and on touch one finger scrolls the page while two turn the map. Tilting stays
// with full screen: pan-y gives every vertical drag to the page, two fingers too. Panning is off as well, since Reset is
// hidden: turning only orbits the spot, so it can't leave the frame. ?embed=0 or ?embed=false is the full map.
if (query.has('embed') && !/^(0|false)$/i.test(query.get('embed'))) {
  for (const el of [document.getElementById('title'), document.getElementById('legend'), document.querySelector('#tools .btns')]) el.hidden = true;
  canvas.setAttribute('aria-label', '3D terrain model of Vrigstad. Drag or turn two fingers to rotate; open it full screen to zoom.');
  controls.enableZoom = false; controls.enablePan = false;
  // with zoom off, OrbitControls leaves the wheel alone, ctrl+wheel and a trackpad pinch too: they zoom the page, as over
  // any picture on it, since ctrl+wheel is also how people enlarge a page's text. On a touch screen two fingers turn the map
  controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
  canvas.style.touchAction = 'pan-y';
}
if (innerWidth < 700) document.getElementById('legend').open = false;

// the water is the map's one hand-written shader: WebGPU draws its TSL port, and the colours stay as written (portMeshes)
{ const hidden = portMeshes(scene, [lakeWater, riverWater]); console.info(`WebGPU renderer draws the map on ${gpu.backend}${hidden.length ? `; not drawn: ${hidden.join(', ')}` : ''}`); }
resize(); applyTheme(); setView(false, hasFocus);
renderer.shadowMap.needsUpdate = sun.shadow.needsUpdate = true;
})();
