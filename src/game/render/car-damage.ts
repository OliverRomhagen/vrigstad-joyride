// Car damage you can see: cracked glass, worse at each crackLevel, and smoke from the bonnet, grey past half damage and
// black when nearly wrecked. Moved from src/game/main.ts (#177); main.ts passes in what the effects read from the rest of the game.
import * as THREE from 'three';
import { crackLevel, smokeLevel } from '#game/health';
import { isRidden } from '#game/sim/vehicle-spec';
import { makeRnd } from '#world/random';
import { col } from '#world/three-legacy';
import type { RenderedCar } from './car-meshes';
import { modelCrackGeometry } from './model-cracks';
import type { PuffLook, PuffPool } from './puffs';
import { drawnHeading } from './smoothing';
import { GLASS_PREFIX } from './vehicle-registry';
import type { VehicleVisuals } from './vehicle-visuals';

/** What the damage effects keep for one car: the crack level its glass shows, the crack meshes they have added, and the smoke still owed (puffs). */
type DamageView = { crack: number; crackMesh?: THREE.Mesh; modelCrack?: THREE.Mesh[]; smokeT: number };
/** The side profile of a car's glass: x is the car's z (front is -z), y is height (m); gw is its width (m). */
type GlassProfile = { glass: readonly (readonly number[])[]; gw: number };

/** What the damage effects read from the rest of the game. */
export interface CarDamageFxDeps {
  scene: THREE.Scene;
  groundAt: (x: number, z: number) => number;
  profiles: Record<string, GlassProfile>; // by car type, but the tractor
  tractorCab: GlassProfile;
  vehicleVisuals: VehicleVisuals;
  rnd: () => number; // main.ts's own stream for the shake and the smoke puffs, which roll every frame
  cars: readonly RenderedCar[];
  puffs: Pick<PuffPool, 'emit'>; // shared with the tyre smoke (render/puffs.ts), which main.ts ages once a frame
  showsMended(c: RenderedCar): boolean; // the garage tries the repair on: the car shows no damage before it's paid for
}

// cracked glass: a crack texture laid over the windscreen and rear window (material 0) and the side windows (material 1), worse at each crackLevel
const CRACK_OUT_M = 0.06; // how far the cracks sit outside the glass profile, past its bevel
function crackTex(dense: boolean) {
  const S = 256,
    cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d')!,
    r = makeRnd(dense ? 81 : 80);
  g.lineCap = 'round';
  for (let hit = 0; hit < (dense ? 4 : 1); hit++) {
    // each hit: a star of jagged rays, and broken rings round its centre
    const cx = S * (0.3 + r() * 0.4),
      cy = S * (0.3 + r() * 0.4),
      rays = dense ? 14 : 9;
    g.strokeStyle = 'rgba(235,240,245,.9)';
    g.lineWidth = dense ? 2.4 : 2;
    for (let i = 0; i < rays; i++) {
      let a = (i / rays) * Math.PI * 2 + r() * 0.4,
        x = cx,
        y = cy;
      const L = S * (0.25 + r() * (dense ? 0.5 : 0.3));
      g.beginPath();
      g.moveTo(x, y);
      for (let d = 0; d < L; d += 14) {
        a += (r() - 0.5) * 0.5;
        x += Math.cos(a) * 14;
        y += Math.sin(a) * 14;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.lineWidth = 1.5;
    for (let k = 1; k <= (dense ? 3 : 2); k++) {
      const R = k * S * 0.06 * (1 + r() * 0.5);
      for (let i = 0; i < rays; i++)
        if (r() < 0.7) {
          const a = (i / rays) * Math.PI * 2;
          g.beginPath();
          g.arc(cx, cy, R * (0.9 + r() * 0.2), a, a + ((Math.PI * 2) / rays) * 0.8);
          g.stroke();
        }
    }
    g.fillStyle = 'rgba(235,240,245,.55)';
    g.beginPath();
    g.arc(cx, cy, dense ? 7 : 5, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const crackMat = (d: boolean) =>
  new THREE.MeshBasicMaterial({
    map: crackTex(d),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
// by crack level: the materials for the panes facing forwards or backwards, and for the rest. Made with the CarDamageFx, not at import,
// since the textures are drawn on a canvas: the module can then be imported without a DOM (#297)
function crackMaterials() {
  const off = new THREE.MeshBasicMaterial({ visible: false }),
    light = crackMat(false),
    heavy = crackMat(true);
  return [null, [light, off], [heavy, light], [heavy, heavy]];
}
const CRACK_REAR: Record<string, number> = { saab: 2 }; // index of the glass profile's point where the rear window starts (default 1); the Saab's is its hatch
// a car model (#176) cracks its own glass: each of its glass_ parts, with texture coordinates added, split like crackGeo into the panes
// that face forwards or backwards (material 0) and the rest (material 1); the models' glass has no texture coordinates of its own
// smoke from the bonnet, grey past half damage and black when nearly wrecked
const SMOKE_NEAR_M = 140,
  SMOKE_RATE = [0, 8, 12]; // only cars this close smoke; puffs/s by smoke level
const SMOKE_COLS = [null, col(0x7c7c78), col(0x2a2826)];
const smokeLook: PuffLook = {
  life: 1.8,
  rise: 1.3,
  vx: 0,
  vz: 0,
  size: 0.6,
  grow: 2.4,
  alpha: 0.75,
  color: col(0x7c7c78),
}; // color set per puff

// an oil pool, as spilt oil looks, not a shadow: a hard edge, a faint rainbow at the rim where it thins, a near-black middle,
// and the room reflected in it, with a streak where it catches the light. Overlapping circles make its shape, with a drip or two off the side.
const OIL_BLOBS = [
  [128, 128, 92],
  [88, 146, 56],
  [168, 106, 50],
  [196, 168, 16], // drips
  [52, 96, 11],
] as const;
const OIL_RIM_PX = 3; // the rainbow at the rim (px of 256)
/** Shared by the floors that cars drip on: the showroom's and the workshop's at Skroten. */
export function oilTexture() {
  const cv = document.createElement('canvas'),
    c = cv.getContext('2d')!;
  cv.width = cv.height = 256;
  const shape = (inset: number) => {
    c.beginPath();
    for (const [x, y, r] of OIL_BLOBS) {
      c.moveTo(x + r - inset, y);
      c.arc(x, y, r - inset, 0, Math.PI * 2);
    }
    c.fill();
  };
  // the conic gradient is new to Safari 16.1: without it the rim is one muted colour, as this runs as the page starts
  const sheen = 'createConicGradient' in c ? c.createConicGradient(0.6, 128, 128) : null;
  const hues = ['#6a4c7a', '#3f6a78', '#5f7a48', '#7a6a3c', '#7a4a52', '#6a4c7a']; // muted: oil's sheen, not a rainbow
  if (sheen) for (const [i, col] of hues.entries()) sheen.addColorStop(i / (hues.length - 1), col);
  c.globalAlpha = 0.4;
  c.fillStyle = sheen ?? hues[1];
  shape(0);
  c.globalAlpha = 0.94;
  c.fillStyle = '#0c0b0a';
  shape(OIL_RIM_PX);
  // the gloss, only on the oil
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = 1;
  // the room's floor and wall reflected in it, faintly, on the side towards the light: what makes black read as wet
  const reflection = c.createLinearGradient(40, 40, 150, 150);
  reflection.addColorStop(0, 'rgba(150,140,120,0.32)');
  reflection.addColorStop(1, 'rgba(150,140,120,0)');
  c.fillStyle = reflection;
  c.fillRect(0, 0, 256, 256);
  c.fillStyle = 'rgba(255,255,255,0.5)';
  c.beginPath();
  c.ellipse(100, 96, 30, 2.5, -0.5, 0, Math.PI * 2);
  c.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; // as the sign's: read as linear, the near-black came out a pale grey that read as shadow
  return tex;
}

// whole glass again: the crack meshes stay on the car, hidden, for the next crash
function mendGlass(v: DamageView) {
  if (v.crackMesh) v.crackMesh.visible = false;
  for (const m of v.modelCrack ?? []) m.visible = false;
  v.crack = 0;
}

/** The cracks in every car's glass, and the smoke from the bonnets of the damaged cars near the camera. */
export class CarDamageFx {
  private readonly g: CarDamageFxDeps;
  private readonly crackGeoCache: Record<string, THREE.BufferGeometry> = {};
  private readonly modelCrackGeos = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
  private readonly crackMats = crackMaterials();
  private readonly views = new WeakMap<RenderedCar, DamageView>(); // kept here, not on the car: the car stays the game rules' (#49)

  constructor(g: CarDamageFxDeps) {
    this.g = g;
  }

  private crackGeo(t: string) {
    const { crackGeoCache } = this,
      { profiles, tractorCab } = this.g;
    if (crackGeoCache[t]) return crackGeoCache[t];
    const P = t === 'traktor' ? tractorCab : profiles[t],
      G = P.glass,
      n = G.length,
      pos: number[] = [],
      uv: number[] = [];
    const cx = G.reduce((a, p) => a + p[0], 0) / n,
      cy = G.reduce((a, p) => a + p[1], 0) / n; // profile x is the car's z (front is -z), profile y is height
    const pane = (p: readonly number[], q: readonly number[]) => {
      // a quad across the car over the profile edge p–q, pushed out away from the middle of the glass
      let nx = q[1] - p[1],
        ny = p[0] - q[0];
      const L = Math.hypot(nx, ny);
      nx /= L;
      ny /= L;
      if (nx * ((p[0] + q[0]) / 2 - cx) + ny * ((p[1] + q[1]) / 2 - cy) < 0) {
        nx = -nx;
        ny = -ny;
      }
      const e = (a: readonly number[], b: readonly number[], k: number) => [
          a[0] + (b[0] - a[0]) * k + nx * CRACK_OUT_M,
          a[1] + (b[1] - a[1]) * k + ny * CRACK_OUT_M,
        ],
        A = e(p, q, 0.08),
        B = e(p, q, 0.92),
        w = P.gw / 2 - 0.1;
      pos.push(-w, A[1], A[0], w, A[1], A[0], w, B[1], B[0], -w, A[1], A[0], w, B[1], B[0], -w, B[1], B[0]);
      uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    };
    const ri = CRACK_REAR[t] || 1;
    pane(G[n - 1], G[0]);
    pane(G[ri], G[ri + 1]);
    const front = pos.length / 3;
    const S = G.map(p => [cx + (p[0] - cx) * 0.88, cy + (p[1] - cy) * 0.88]); // side windows: the profile shrunk a little, so the cracks stay off the pillars
    const x0 = Math.min(...S.map(p => p[0])),
      x1 = Math.max(...S.map(p => p[0])),
      y0 = Math.min(...S.map(p => p[1])),
      y1 = Math.max(...S.map(p => p[1]));
    const tri = THREE.ShapeUtils.triangulateShape(
      S.map(p => new THREE.Vector2(p[0], p[1])),
      [],
    );
    for (const side of [-1, 1])
      for (const f of tri)
        for (const i of f) {
          pos.push(side * (P.gw / 2 + 0.015), S[i][1], S[i][0]);
          uv.push((S[i][0] - x0) / (x1 - x0), (S[i][1] - y0) / (y1 - y0));
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.addGroup(0, front, 0);
    g.addGroup(front, pos.length / 3 - front, 1);
    crackGeoCache[t] = g;
    return g;
  }
  private modelCrackGeo(src: THREE.BufferGeometry) {
    let g = this.modelCrackGeos.get(src);
    if (!g) {
      g = modelCrackGeometry(src);
      this.modelCrackGeos.set(src, g);
    }
    return g;
  }
  // the procedural cracks go on the procedural body, so they hide with it when the model shows; the model, which loads later, gets its own
  private view(c: RenderedCar) {
    let v = this.views.get(c);
    if (!v) {
      v = { crack: 0, smokeT: 0 };
      this.views.set(c, v);
    }
    return v;
  }
  private crackGlass(c: RenderedCar, v: DamageView, lv: number) {
    const { vehicleVisuals } = this.g;
    if (!lv || isRidden(c.T) || c.T.toy) return; // a bike or a moped has no glass (#299), nor has a toy (lab rc)
    if (v.crack !== lv) {
      if (!v.crackMesh) {
        v.crackMesh = new THREE.Mesh(this.crackGeo(c.type), this.crackMats[lv]!);
        c.body.add(v.crackMesh);
      }
      v.crackMesh.material = this.crackMats[lv]!;
      v.crackMesh.visible = true;
      if (v.modelCrack)
        for (const m of v.modelCrack) {
          m.material = this.crackMats[lv]!;
          m.visible = true;
        }
      v.crack = lv;
    }
    if (!v.modelCrack && vehicleVisuals.loaded(c)) {
      // a model with no glass (the tractor's) gets an empty list, so updateSmoke stops asking every frame
      const glass: THREE.Mesh[] = [];
      if (c.mesh.getObjectByName('glass_envelope'))
        c.mesh.traverse(o => {
          if (o instanceof THREE.Mesh && o.name.startsWith(GLASS_PREFIX)) glass.push(o);
        });
      v.modelCrack = glass.map(gl => {
        const m = new THREE.Mesh(this.modelCrackGeo(gl.geometry), this.crackMats[lv]!);
        gl.add(m);
        return m;
      });
    }
  }

  /** The crack level `c`'s glass shows now, for the test hook: 0 for whole glass. */
  crackShown(c: RenderedCar) {
    return this.views.get(c)?.crack ?? 0;
  }

  /** T is where the camera looks: only the cars near it smoke. */
  updateSmoke(dt: number, T: { x: number; z: number }) {
    const { cars, vehicleVisuals, groundAt, rnd: dmgRnd, showsMended, puffs } = this.g;
    for (const c of cars) {
      const dmg = showsMended(c) ? 0 : c.dmg,
        cl = crackLevel(dmg);
      if (cl) {
        const v = this.view(c);
        if (v.crack !== cl || (!v.modelCrack && vehicleVisuals.loaded(c))) this.crackGlass(c, v, cl); // after a crash, and once its model loads; one that failed never does
      } else {
        const v = this.views.get(c);
        if (v?.crack) mendGlass(v); // mended on Plåt-Pelle's lift, or the mending picked in his garage
      }
      const lv = smokeLevel(dmg);
      if (!lv || c.wet || c.T.toy || Math.abs(c.x - T.x) > SMOKE_NEAR_M || Math.abs(c.z - T.z) > SMOKE_NEAR_M) continue;
      const v = this.view(c);
      v.smokeT += dt * SMOKE_RATE[lv];
      for (; v.smokeT >= 1; v.smokeT--) {
        const fwd = c.type === 'traktor' ? 1.4 : isRidden(c.T) ? 0.5 : 1.7, // a bike's engine sits near its middle
          h = drawnHeading(c.mesh), // from the hood as drawn, between two of the game's steps (render/smoothing.ts)
          x = c.mesh.position.x + Math.sin(h) * fwd + (dmgRnd() - 0.5) * 0.5,
          z = c.mesh.position.z - Math.cos(h) * fwd + (dmgRnd() - 0.5) * 0.5;
        smokeLook.color = SMOKE_COLS[lv]!;
        puffs.emit(x, groundAt(x, z) + 1.1, z, smokeLook);
      }
    }
  }
}
