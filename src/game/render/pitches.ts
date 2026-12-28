// The marked pitches in the game's scene (#2530): white lines on the ground, goals with nets, corner flags, the tennis
// court's net and fence and the boules court's low timber border. The geometry is the shared world model's
// (world/pitches.ts); built once at load, with nothing to update per frame.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BoxPart } from '#game/box-part';
import type { WorldData } from '#world/data';
import { CHAIN_ALPHA_TEST, CHAIN_REPEAT_M, chainTexture } from '#world/mesh/plot-boundaries';
import { pitches } from '#world/pitches';
import { col } from '#world/three-legacy';

const WHITE = '#f4f1e8';
const POST_COLOUR = '#e9e6dd';
const FENCE_POST = '#777c78';
const FLAG_COLOUR = '#e0b93f';
const BOULE_TIMBER = '#8a6b45';
const CHAIN_COLOUR = '#c9cdc7';
/** how far the painted lines sit above the ground (m), with polygon offset so they don't flicker against it */
const LINE_LIFT_M = 0.04;
/** a goal post or net post's thickness (m) */
const POST_M = 0.1;
/** a corner flag's pole height and the flag's size (m) */
const FLAG_POLE_H_M = 1.5,
  FLAG_W_M = 0.36,
  FLAG_H_M = 0.24;
/** a boules border beam's thickness (m), and the longest fence panel (m) */
const BOULE_BEAM_M = 0.12,
  FENCE_PANEL_M = 2.5;

type PitchLine = { p: number[]; w: number };

/** Flat quads for the painted lines, following the ground. */
function lineGeometry(lines: readonly PitchLine[], groundAt: (x: number, z: number) => number) {
  const pos: number[] = [];
  // add a triangle facing up whichever way its corners came
  const tri = (a: number[], b: number[], c: number[]) => {
    const ux = b[0] - a[0],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vz = c[2] - a[2];
    if (uz * vx - ux * vz >= 0) pos.push(...a, ...b, ...c);
    else pos.push(...a, ...c, ...b);
  };
  for (const { p, w } of lines) {
    const n = p.length / 2;
    if (n < 2) continue;
    const closed = n >= 3 && Math.abs(p[0] - p[p.length - 2]) < 1e-9 && Math.abs(p[1] - p[p.length - 1]) < 1e-9;
    const count = closed ? n - 1 : n;
    const hw = w / 2;
    const sides: [number[], number[]][] = [];
    for (let i = 0; i < count; i++) {
      const prev = closed ? (i - 1 + count) % count : Math.max(0, i - 1);
      const next = closed ? (i + 1) % count : Math.min(count - 1, i + 1);
      let tx = p[2 * next] - p[2 * prev],
        tz = p[2 * next + 1] - p[2 * prev + 1];
      const len = Math.hypot(tx, tz) || 1;
      tx /= len;
      tz /= len;
      const x = p[2 * i],
        z = p[2 * i + 1];
      const side = (sign: number) => {
        const px = x - tz * sign * hw,
          pz = z + tx * sign * hw;
        return [px, groundAt(px, pz) + LINE_LIFT_M, pz];
      };
      sides.push([side(1), side(-1)]);
    }
    const segments = closed ? count : count - 1;
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % count;
      const [al, ar] = sides[i],
        [bl, br] = sides[j];
      tri(al, ar, br);
      tri(al, br, bl);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Chain-link quads in metres, for the goal nets, the tennis net and the court's fence. */
class ChainSoup {
  private readonly pos: number[] = [];
  private readonly uv: number[] = [];

  /** Adds a quad a b c d (x y z each) with its corners' texture coordinates (in metres). */
  quad(
    a: number[],
    b: number[],
    c: number[],
    d: number[],
    [ua, va]: [number, number],
    [ub, vb]: [number, number],
    [uc, vc]: [number, number],
    [ud, vd]: [number, number],
  ) {
    this.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.uv.push(ua, va, ub, vb, uc, vc, ua, va, uc, vc, ud, vd);
  }

  get empty() {
    return this.pos.length === 0;
  }

  geometry() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.computeVertexNormals();
    return geo;
  }
}

/** The goal's frame, about its goal-line middle: posts and crossbar, and a back frame, with +z behind the goal. */
function goalFrame(halfW: number, h: number, d: number): BoxPart[] {
  const p = POST_M;
  return [
    [p, h, p, -halfW + p / 2, h / 2, 0, POST_COLOUR],
    [p, h, p, halfW - p / 2, h / 2, 0, POST_COLOUR],
    [2 * halfW, p, p, 0, h - p / 2, 0, POST_COLOUR],
    [p, h, p, -halfW + p / 2, h / 2, d, POST_COLOUR],
    [p, h, p, halfW - p / 2, h / 2, d, POST_COLOUR],
    [2 * halfW, p, p, 0, h - p / 2, d, POST_COLOUR],
    [p, p, d, -halfW + p / 2, p / 2, d / 2, POST_COLOUR],
    [p, p, d, halfW - p / 2, p / 2, d / 2, POST_COLOUR],
  ];
}

/** The goal's net, in its own frame: the back, roof and both sides, in metres. */
function goalNet(halfW: number, h: number, d: number, rep: number) {
  const soup = new ChainSoup(),
    u = (2 * halfW) / rep,
    v = h / rep,
    vd = d / rep,
    bottom = 0.02;
  soup.quad([-halfW, bottom, d], [halfW, bottom, d], [halfW, h, d], [-halfW, h, d], [0, 0], [u, 0], [u, v], [0, v]);
  soup.quad([-halfW, h, 0], [halfW, h, 0], [halfW, h, d], [-halfW, h, d], [0, 0], [u, 0], [u, vd], [0, vd]);
  soup.quad([-halfW, bottom, 0], [-halfW, bottom, d], [-halfW, h, d], [-halfW, h, 0], [0, 0], [vd, 0], [vd, v], [0, v]);
  soup.quad([halfW, bottom, 0], [halfW, bottom, d], [halfW, h, d], [halfW, h, 0], [0, 0], [vd, 0], [vd, v], [0, v]);
  return soup.geometry();
}

/** What the pitch meshes read from the renderer. */
export interface PitchesMeshDeps {
  scene: THREE.Scene;
  data: Pick<WorldData, 'l'>;
  groundAt(x: number, z: number): number;
  boxGeo(parts: BoxPart[]): THREE.BufferGeometry;
  paintMat: THREE.Material;
}

/** Every mapped pitch's markings, goals, nets, flags, fences and borders, added to the scene once. */
export class PitchesMeshes {
  /** how many pitches the world has */
  readonly count: number;
  /** each football pitch's two goals, by its index in data.l, in the order its markings list them */
  readonly goals = new Map<number, THREE.Group[]>();

  constructor({ scene, data, groundAt, boxGeo, paintMat }: PitchesMeshDeps) {
    const all = pitches(data);
    this.count = all.length;
    const lines: PitchLine[] = [];
    const flagPieces: THREE.BufferGeometry[] = [];
    const fencePosts: BoxPart[] = [];
    const fenceSoup = new ChainSoup();
    const chainMat = new THREE.MeshLambertMaterial({
      map: chainTexture(),
      color: col(CHAIN_COLOUR),
      transparent: true,
      alphaTest: CHAIN_ALPHA_TEST,
      side: THREE.DoubleSide,
    });
    const rep = CHAIN_REPEAT_M;

    for (const p of all) {
      if (p.football) {
        const f = p.football;
        lines.push(...f.lines);
        const goals: THREE.Group[] = [];
        this.goals.set(p.index, goals);
        for (const anchor of f.goals) {
          const group = new THREE.Group();
          group.position.set(anchor.x, groundAt(anchor.x, anchor.z), anchor.z);
          group.rotation.y = -anchor.h;
          const halfW = f.goal.width / 2;
          const frame = new THREE.Mesh(boxGeo(goalFrame(halfW, f.goal.height, f.goal.depth)), paintMat);
          frame.castShadow = frame.receiveShadow = true;
          const net = new THREE.Mesh(goalNet(halfW, f.goal.height, f.goal.depth, rep), chainMat);
          net.receiveShadow = true;
          group.add(frame, net);
          scene.add(group);
          goals.push(group);
        }
        for (const c of f.corners) {
          const turn = Math.atan2(-(p.centre.z - c.z), p.centre.x - c.x); // the flag points at the pitch's middle
          const geo = boxGeo([
            [0.04, FLAG_POLE_H_M, 0.04, 0, FLAG_POLE_H_M / 2, 0, WHITE],
            [FLAG_W_M, FLAG_H_M, 0.02, FLAG_W_M / 2, FLAG_POLE_H_M - FLAG_H_M / 2, 0, FLAG_COLOUR],
          ]);
          geo.applyMatrix4(new THREE.Matrix4().makeRotationY(turn).setPosition(c.x, groundAt(c.x, c.z), c.z));
          flagPieces.push(geo);
        }
      }
      if (p.tennis) {
        const t = p.tennis;
        lines.push(...t.lines);
        // the net across the middle of the court, its posts and white tape
        const group = new THREE.Group();
        group.position.set(t.net.x, groundAt(t.net.x, t.net.z), t.net.z);
        group.rotation.y = -t.net.h;
        const halfW = t.net.width / 2;
        const postH = t.net.height + 0.1;
        const posts = new THREE.Mesh(
          boxGeo([
            [POST_M, postH, POST_M, -halfW + POST_M / 2, postH / 2, 0, FENCE_POST],
            [POST_M, postH, POST_M, halfW - POST_M / 2, postH / 2, 0, FENCE_POST],
            [t.net.width, 0.06, 0.03, 0, t.net.height, 0, WHITE],
          ]),
          paintMat,
        );
        posts.castShadow = posts.receiveShadow = true;
        const soup = new ChainSoup();
        const u = t.net.width / rep,
          v = t.net.height / rep;
        soup.quad(
          [-halfW, 0.04, 0],
          [halfW, 0.04, 0],
          [halfW, t.net.height, 0],
          [-halfW, t.net.height, 0],
          [0, 0],
          [u, 0],
          [u, v],
          [0, v],
        );
        const net = new THREE.Mesh(soup.geometry(), chainMat);
        net.receiveShadow = true;
        group.add(posts, net);
        scene.add(group);

        // the chain-link fence round the court, with a post at each panel joint
        const fp = t.fence.p,
          ring: [number, number][] = [];
        for (let i = 0; i < fp.length; i += 2) ring.push([fp[i], fp[i + 1]]);
        if (ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1])
          ring.pop();
        const h = t.fence.height;
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i],
            b = ring[(i + 1) % ring.length];
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (len < 1e-6) continue;
          const n = Math.max(1, Math.ceil(len / FENCE_PANEL_M));
          for (let k = 0; k < n; k++) {
            const t0 = k / n,
              t1 = (k + 1) / n;
            const ax = a[0] + (b[0] - a[0]) * t0,
              az = a[1] + (b[1] - a[1]) * t0;
            const bx = a[0] + (b[0] - a[0]) * t1,
              bz = a[1] + (b[1] - a[1]) * t1;
            const ya = groundAt(ax, az),
              yb = groundAt(bx, bz);
            const sink = 0.05;
            const u0 = (len * t0) / rep,
              u1 = (len * t1) / rep,
              v1 = (h + sink) / rep;
            fenceSoup.quad(
              [ax, ya - sink, az],
              [bx, yb - sink, bz],
              [bx, yb + h, bz],
              [ax, ya + h, az],
              [u0, 0],
              [u1, 0],
              [u1, v1],
              [u0, v1],
            );
            fencePosts.push([POST_M, h + 0.06, POST_M, ax, groundAt(ax, az) + (h + 0.06) / 2, az, FENCE_POST]);
          }
        }
      }
      if (p.boules) {
        // the low timber border round the sand court, in the court's own frame
        const b = p.boules.border;
        let minU = Infinity,
          maxU = -Infinity,
          minV = Infinity,
          maxV = -Infinity;
        for (let i = 0; i < b.p.length; i += 2) {
          const dx = b.p[i] - p.centre.x,
            dz = b.p[i + 1] - p.centre.z;
          const u = dx * p.along.x + dz * p.along.z,
            v = dx * p.across.x + dz * p.across.z;
          if (u < minU) minU = u;
          if (u > maxU) maxU = u;
          if (v < minV) minV = v;
          if (v > maxV) maxV = v;
        }
        const t = BOULE_BEAM_M,
          hh = b.height;
        const group = new THREE.Group();
        group.position.set(p.centre.x, groundAt(p.centre.x, p.centre.z), p.centre.z);
        group.rotation.y = Math.atan2(-p.along.z, p.along.x);
        const border = new THREE.Mesh(
          boxGeo([
            [maxU - minU + t, hh, t, (minU + maxU) / 2, hh / 2, minV + t / 2, BOULE_TIMBER],
            [maxU - minU + t, hh, t, (minU + maxU) / 2, hh / 2, maxV - t / 2, BOULE_TIMBER],
            [t, hh, maxV - minV - t, minU + t / 2, hh / 2, (minV + maxV) / 2, BOULE_TIMBER],
            [t, hh, maxV - minV - t, maxU - t / 2, hh / 2, (minV + maxV) / 2, BOULE_TIMBER],
          ]),
          paintMat,
        );
        border.castShadow = border.receiveShadow = true;
        group.add(border);
        scene.add(group);
      }
    }

    if (lines.length) {
      const lineMat = new THREE.MeshLambertMaterial({
        color: col(WHITE),
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -40,
      });
      const mesh = new THREE.Mesh(lineGeometry(lines, groundAt), lineMat);
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    if (!fenceSoup.empty) {
      const mesh = new THREE.Mesh(fenceSoup.geometry(), chainMat);
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    if (fencePosts.length) {
      const mesh = new THREE.Mesh(boxGeo(fencePosts), paintMat);
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
    }
    if (flagPieces.length) {
      const merged = mergeGeometries(flagPieces);
      for (const geo of flagPieces) geo.dispose();
      const flags = new THREE.Mesh(merged, paintMat);
      flags.castShadow = true;
      scene.add(flags);
    }
  }
}
