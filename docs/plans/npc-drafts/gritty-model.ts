// Wagge in another style: a sketch of one character reinterpreted, not a proposal for the crowd. The box Wagge
// (people-model.ts, BodyKind.RAGGARE) drawn the way a gritty comic-book shooter draws its people: real proportions
// sculpted from rounded parts, thick ink that swells and thins, three flat bands of light, hatched shadows, and
// grime, scratches and stains painted into the surface. Same man, ten years and a lot of Saturday nights later.
// Metres, feet at y = 0, the face looks along +z. Nothing here is decided, and none of it is in the game.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  abs,
  cameraPosition,
  dot,
  Fn,
  float,
  fract,
  frontFacing,
  fwidth,
  length,
  max,
  mix,
  modelWorldMatrix,
  mx_fractal_noise_float,
  mx_noise_float,
  normalGeometry,
  normalize,
  normalWorld,
  positionGeometry,
  positionWorld,
  pow,
  select,
  smoothstep,
  step,
  uniform,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import type { TslNode as N } from '../../../src/world/mesh/tsl';

// ---------- the look ----------
// Written in TSL, so the WebGPU renderer draws it (and its WebGL 2 fallback, where WebGPU is missing). Colours are
// written as they should look and used as written: colour management is off (people-model.ts imports
// src/world/three-legacy.ts), so the shader works in sRGB, as a painter would.
const INK = '#16110e';
const srgbVec = (hex: string) => {
  const c = new THREE.Color(hex);
  return vec3(c.r, c.g, c.b);
};
// MaterialX noise is about -1 to 1; these give 0 to 1
const noise01 = (p: N) => mx_noise_float(p).mul(0.5).add(0.5);
// four octaves summed to about 0 to 1, as a hand-written fbm gives
const fbm01 = (p: N) => mx_fractal_noise_float(p, 4, 2.03, 0.5).mul(0.25).add(0.47);

// hatch lines in world space, projected on the axis the surface faces most, so they stick to the body as it turns
function hatchLines(p: N, n: N, freq: number, angle: number, seed: number): N {
  const an = abs(n),
    uv = select(an.x.greaterThan(an.y).and(an.x.greaterThan(an.z)), p.zy, select(an.y.greaterThan(an.z), p.xz, p.xy)),
    t = dot(uv, vec2(Math.cos(angle), Math.sin(angle)))
      .mul(freq)
      .add(noise01(p.mul(14).add(seed)).sub(0.5).mul(0.9)), // a hand's wobble
    f = abs(fract(t).sub(0.5)),
    w = fwidth(t);
  return float(1).sub(smoothstep(float(0.12).sub(w), float(0.12).add(w), f));
}

/** Switches the page flips on every material at once. */
export const look = {
  light: uniform(new THREE.Vector3(-0.45, 0.75, 0.55).normalize()),
  hatch: uniform(1),
  painted: uniform(1),
  inkWidth: uniform(0.0042),
};

// The ink: each part drawn again a little bigger, inside out, in black. Its width swells and thins along the body as
// a brush's does, and keeps about the same width on screen at any distance. Pushed out in the part's own space, so a
// squashed sphere's ink is squashed with it: near enough for a sketch.
const inkMat = new MeshBasicNodeMaterial({ side: THREE.BackSide });
inkMat.positionNode = Fn(() => {
  const world = modelWorldMatrix.mul(vec4(positionGeometry, 1)).xyz,
    brush = mix(0.35, 1.7, noise01(world.mul(7))),
    distance = length(cameraPosition.sub(world));
  return positionGeometry.add(normalGeometry.mul(look.inkWidth.mul(brush).mul(distance)));
})();
inkMat.colorNode = vec4(srgbVec(INK), 1);

interface Paint {
  color: string;
  shadow?: string; // what the colour is multiplied by in the shade: cool and purple, never grey
  grime?: number;
  mud?: number;
  scratch?: number;
  scratchColor?: string;
  gloss?: number;
  speckle?: number; // stubble, the leather's grain
  stains?: [x: number, y: number, z: number, r: number][];
  stainColor?: string;
}
let seed = 0;
function paint(p: Paint): MeshBasicNodeMaterial {
  seed += 7.3;
  const s = seed,
    colour = srgbVec(p.color),
    shadow = srgbVec(p.shadow ?? '#5d5470'),
    m = new MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const n = normalize(normalWorld),
      N = select(frontFacing, n, n.negate()), // the inside of the jacket
      V = normalize(cameraPosition.sub(positionWorld)),
      pos = positionWorld;
    // the paint's own blotches: no flat colour anywhere
    let base: N = colour.mul(fbm01(pos.mul(6).add(s)).mul(0.16).add(0.92));
    if (p.speckle) base = mix(base, colour.mul(0.7), step(0.62, noise01(pos.mul(260).add(s))).mul(p.speckle));
    // stains: oil on the tee, a knee worn pale; a blob with a ragged edge
    for (const [i, [x, y, z, r]] of (p.stains ?? []).entries()) {
      const d = length(pos.sub(vec3(x, y, z)))
        .div(r)
        .add(fbm01(pos.mul(22).add(i)).sub(0.5).mul(0.9));
      base = mix(
        base,
        srgbVec(p.stainColor ?? '#3a2a1c'),
        float(1)
          .sub(smoothstep(0.7, 1, d))
          .mul(0.8),
      );
    }
    // grime in the creases and mud from the ground up
    let grime: N = smoothstep(0.52, 0.78, fbm01(pos.mul(8).add(s * 3))).mul(p.grime ?? 0.35);
    if (p.mud)
      grime = max(
        grime,
        float(1)
          .sub(smoothstep(0, 0.32, pos.y))
          .mul(p.mud)
          .mul(fbm01(pos.mul(18)).mul(0.4).add(0.6)),
      );
    base = mix(base, srgbVec('#3b2f24'), grime.clamp(0, 0.85));
    // three flat bands of light, their edges painted, not ruled
    const ndl = dot(N, look.light).add(fbm01(pos.mul(11).add(s)).sub(0.5).mul(0.3));
    let c: N = select(
      ndl.greaterThan(0.38),
      base.mul(1.04),
      select(ndl.greaterThan(-0.08), base.mul(mix(shadow, vec3(1), 0.45)), base.mul(shadow)),
    );
    // a hard, painted highlight on leather, hair, chrome and glass
    if (p.gloss) {
      const H = normalize(look.light.add(V)),
        spec = pow(max(dot(N, H), 0), 36).add(noise01(pos.mul(40)).sub(0.5).mul(0.25));
      c = mix(c, vec3(1, 0.97, 0.9), step(0.55, spec).mul(p.gloss));
    }
    // scratches: thin ridges of a stretched noise, light on worn leather, dark on chrome and skin
    if (p.scratch) {
      const ridge = float(1).sub(
        abs(
          noise01(pos.mul(vec3(34, 9, 34)).add(s))
            .mul(2)
            .sub(1),
        ),
      );
      c = mix(c, srgbVec(p.scratchColor ?? INK), step(0.982, ridge).mul(p.scratch));
    }
    // hatching where the light falls off: one direction in the half-shade, crossed in the shade
    const hatch = max(
      hatchLines(pos, N, 70, 0.8, s).mul(float(1).sub(smoothstep(-0.2, 0.38, ndl))),
      hatchLines(pos, N, 70, -0.75, s).mul(float(1).sub(smoothstep(-0.5, -0.08, ndl))),
    );
    c = mix(c, srgbVec(INK), hatch.mul(0.75).mul(look.hatch));
    // the switch beside: plain colour with simple light, to see what the painting adds
    const plain = colour.mul(max(dot(N, look.light), 0).mul(0.45).add(0.55));
    return vec4(mix(plain, c, look.painted), 1);
  })();
  return m;
}

// ---------- the palette: the box Wagge's colours, faded and dirtied ----------
const SKIN = paint({ color: '#c99677', shadow: '#7a5a6a', grime: 0.12, scratch: 0.15, scratchColor: '#8a5a48' });
const STUBBLE = paint({ color: '#a07a66', shadow: '#6a4f5c', grime: 0.1, speckle: 0.9 });
const HAIR = paint({ color: '#1c1714', shadow: '#6b6a80', grime: 0, gloss: 1, scratch: 0.5, scratchColor: '#4a4a55' });
const TEE = paint({
  color: '#ddd3bd',
  shadow: '#8a7f99',
  grime: 0.45,
  stains: [
    [0.06, 1.12, 0.17, 0.07], // a palm wiped on the belly
    [-0.12, 1.36, 0.19, 0.035],
    [0.1, 1.02, 0.16, 0.05],
  ],
  stainColor: '#4a3a2a',
});
const LEATHER = paint({
  color: '#2f2724',
  shadow: '#5a5470',
  grime: 0.2,
  gloss: 0.8,
  scratch: 0.35,
  scratchColor: '#6d5f56',
  speckle: 0.3,
});
const DENIM = paint({
  color: '#4a6385',
  shadow: '#4f4d72',
  grime: 0.5,
  mud: 0.35,
  speckle: 0.5,
  stains: [
    [-0.11, 0.52, 0.11, 0.06], // knees worn pale
    [0.11, 0.5, 0.11, 0.06],
    [0.15, 0.82, 0.13, 0.05], // where he wipes his hands
  ],
  stainColor: '#8ea2bb',
});
const CUFF = paint({ color: '#8fa3bd', shadow: '#5c5a80', grime: 0.4, mud: 0.6 });
const BOOT = paint({
  color: '#2a2422',
  shadow: '#5a5470',
  grime: 0.3,
  mud: 0.8,
  gloss: 0.6,
  scratch: 1,
  scratchColor: '#8a7a6a',
});
const SOLE = paint({ color: '#e6dcc4', grime: 0.6, mud: 1 }); // the raggare's cream sole stripe, as on the box Wagge
const BELT = paint({ color: '#1f1a18', grime: 0.2, gloss: 0.5, scratch: 0.8, scratchColor: '#6a5a50' });
const CHROME = paint({
  color: '#b7bcc0',
  shadow: '#55556a',
  grime: 0.4,
  gloss: 1,
  scratch: 1,
  scratchColor: '#3a3a40',
});
const RUST = paint({
  color: '#9e4b25',
  shadow: '#5e4058',
  grime: 0.3,
  speckle: 0.8,
  scratch: 1,
  scratchColor: '#d9b48a',
}); // the fox's
const FUR_TIP = paint({ color: '#e2d5bb', grime: 0.5, speckle: 0.8 });
const LENS = paint({ color: '#2a2b33', shadow: '#33334a', grime: 0, gloss: 1 });
const MOUTH = paint({ color: '#5a352c', grime: 0 });
const TATTOO = paint({ color: '#46566a', shadow: '#3a3a55', grime: 0, speckle: 0.6 }); // old ink, gone blue
const DARK = paint({ color: INK, grime: 0 });

// ---------- building parts ----------
const _up = new THREE.Vector3(0, 1, 0),
  _d = new THREE.Vector3();
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function part(group: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, inked = true) {
  const m = new THREE.Mesh(geo, mat);
  group.add(m);
  if (inked) m.add(new THREE.Mesh(geo, inkMat));
  return m;
}

// A rounded, tapered tube along y, from radius `r0` at the bottom to `r1` at the top, closed with domes: a limb, a
// torso, a boot's shaft. Its normals are smooth, so the ink round it doesn't split.
function tube(len: number, r0: number, r1: number, cap = 0.6, phiStart = 0, phiLength = Math.PI * 2) {
  const pts: THREE.Vector2[] = [],
    h = len / 2;
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.sin(a) * r0, -h - Math.cos(a) * r0 * cap));
  }
  for (let i = 1; i < 6; i++) pts.push(new THREE.Vector2(r0 + ((r1 - r0) * i) / 6, -h + (len * i) / 6));
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.cos(a) * r1, h + Math.sin(a) * r1 * cap));
  }
  return new THREE.LatheGeometry(pts, 20, phiStart, phiLength);
}

// a lathe from a profile of [radius, y] pairs: the torso, the pelvis, a cuff
function lathe(profile: [r: number, y: number][], segments = 24, phiStart = 0, phiLength = Math.PI * 2) {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
    phiStart,
    phiLength,
  );
}

// a tube from `a` to `b`
function limb(g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, mat: THREE.Material) {
  _d.subVectors(a, b);
  const m = part(g, tube(_d.length(), r1, r0), mat);
  m.position.addVectors(a, b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(_up, _d.normalize());
  return m;
}

function ball(g: THREE.Group, r: number, at: THREE.Vector3, scale: [number, number, number], mat: THREE.Material) {
  const m = part(g, new THREE.SphereGeometry(r, 24, 16), mat);
  m.position.copy(at);
  m.scale.set(...scale);
  return m;
}

function block(g: THREE.Group, [w, h, d]: [number, number, number], at: THREE.Vector3, mat: THREE.Material, r = 0.01) {
  const m = part(g, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), mat);
  m.position.copy(at);
  return m;
}

// ---------- Wagge ----------
const HIP_Y = 0.98;

function legs(g: THREE.Group) {
  for (const s of [-1, 1]) {
    // he stands with his weight on his left leg, the right a little out: the hips tilt with it
    const out = s < 0 ? 0.03 : 0,
      hip = v(s * 0.1, HIP_Y - 0.06, 0),
      knee = v(s * (0.115 + out), 0.54, 0.025),
      ankle = v(s * (0.12 + out * 1.6), 0.16, 0);
    limb(g, hip, knee, 0.085, 0.067, DENIM);
    limb(g, knee, ankle, 0.066, 0.058, DENIM);
    // the turn-ups, two of them, lighter inside out
    const cuff = part(
      g,
      lathe(
        [
          [0.066, -0.035],
          [0.072, -0.03],
          [0.073, 0.03],
          [0.066, 0.035],
        ],
        18,
      ),
      CUFF,
    );
    cuff.position.set(ankle.x, 0.205, ankle.z);
    // engineer boots: a shaft, a foot, a heel and the strap's buckle
    const shaft = part(g, tube(0.13, 0.06, 0.062, 0.3), BOOT);
    shaft.position.set(ankle.x, 0.12, ankle.z - 0.005);
    const foot = block(g, [0.11, 0.08, 0.27], v(ankle.x, 0.055, ankle.z + 0.06), BOOT, 0.035);
    foot.rotation.y = s * 0.12;
    ball(g, 0.06, v(ankle.x + s * 0.013, 0.06, ankle.z + 0.155), [0.95, 0.75, 1.05], BOOT); // the toe, scuffed
    block(g, [0.12, 0.022, 0.29], v(ankle.x, 0.011, ankle.z + 0.06), SOLE, 0.008).rotation.y = s * 0.12;
    block(g, [0.04, 0.03, 0.012], v(ankle.x + s * 0.06, 0.1, ankle.z + 0.01), CHROME, 0.004).rotation.y = s * 1.4;
  }
}

function waist(g: THREE.Group) {
  // the seat of the jeans and the belt, tipped with his weight
  const pelvis = part(
    g,
    lathe(
      [
        [0.001, 0.8],
        [0.13, 0.84],
        [0.175, 0.9],
        [0.18, 0.98],
        [0.168, 1.03],
        [0.001, 1.04],
      ],
      24,
    ),
    DENIM,
  );
  pelvis.scale.set(1, 1, 0.72);
  pelvis.rotation.z = -0.04;
  const belt = part(
    g,
    lathe(
      [
        [0.172, 0.0],
        [0.18, 0.004],
        [0.18, 0.04],
        [0.172, 0.044],
      ],
      28,
    ),
    BELT,
  );
  belt.scale.set(1.01, 1, 0.74);
  belt.position.y = 0.985;
  belt.rotation.z = -0.04;
  // the buckle: big, chrome and dented
  block(g, [0.085, 0.06, 0.02], v(0.005, 1.005, 0.13), CHROME, 0.008).rotation.z = -0.04;
  block(g, [0.05, 0.026, 0.012], v(0.005, 1.005, 0.142), BELT, 0.004).rotation.z = -0.04;
  // the wallet chain, sagging from the front belt loop round to the back pocket
  const chain = new THREE.CatmullRomCurve3([
    v(-0.13, 0.99, 0.1),
    v(-0.19, 0.86, 0.06),
    v(-0.2, 0.85, -0.04),
    v(-0.15, 0.93, -0.12),
  ]);
  part(g, new THREE.TubeGeometry(chain, 32, 0.006, 6), CHROME);
  // the fox tail off his belt at the back, as on his car's aerial: rust, mangy, a pale tip
  const tail = part(g, tube(0.3, 0.025, 0.045, 1), RUST);
  tail.position.set(0.12, 0.83, -0.15);
  tail.rotation.set(0.15, 0, 0.12);
  ball(g, 0.03, v(0.142, 0.665, -0.175), [1, 1.7, 1], FUR_TIP);
}

function torso(g: THREE.Group) {
  // the tee: an inverted triangle, narrow at the belt, wide in the chest
  const tee = part(
    g,
    lathe(
      [
        [0.001, 0.98],
        [0.15, 0.99],
        [0.165, 1.1],
        [0.205, 1.3],
        [0.215, 1.42],
        [0.17, 1.5],
        [0.075, 1.55],
        [0.001, 1.56],
      ],
      28,
    ),
    TEE,
  );
  tee.scale.set(1.18, 1, 0.62);
  // the leather jacket: cropped above the belt, hanging open, collar up
  const gap = 0.75,
    jacket = part(
      g,
      lathe(
        [
          [0.19, 1.13],
          [0.215, 1.18],
          [0.228, 1.32],
          [0.236, 1.44],
          [0.19, 1.52],
          [0.1, 1.57],
        ],
        28,
        gap / 2,
        Math.PI * 2 - gap,
      ),
      LEATHER,
    );
  jacket.scale.set(1.2, 1, 0.68);
  (jacket.material as THREE.Material).side = THREE.DoubleSide;
  // its lapels and the popped collar
  for (const s of [-1, 1]) {
    const lapel = block(g, [0.07, 0.12, 0.018], v(s * 0.1, 1.47, 0.13), LEATHER, 0.008);
    lapel.rotation.set(-0.3, s * 0.45, s * -0.35);
    const collar = block(g, [0.1, 0.07, 0.02], v(s * 0.07, 1.57, 0.035), LEATHER, 0.008);
    collar.rotation.set(-0.2, s * -0.9, 0);
  }
  // the rust fox on his back, where the chase camera sees it: the box Wagge's tail, worn as a patch
  const fox = new THREE.Shape();
  fox.moveTo(0, -0.08);
  fox.lineTo(0.08, 0.01);
  fox.lineTo(0.075, 0.08);
  fox.lineTo(0.035, 0.035);
  fox.lineTo(-0.035, 0.035);
  fox.lineTo(-0.075, 0.08);
  fox.lineTo(-0.08, 0.01);
  fox.closePath();
  const patch = part(g, new THREE.ExtrudeGeometry(fox, { depth: 0.008, bevelEnabled: false }), RUST);
  patch.position.set(0, 1.36, -0.168);
  patch.rotation.y = Math.PI;
  for (const s of [-1, 1]) block(g, [0.022, 0.012, 0.004], v(s * 0.027, 1.37, -0.178), DARK, 0.002); // its eyes
}

function arms(g: THREE.Group) {
  // the right hangs with the fälgkors; the left hooks a thumb in his belt
  const shoulders = [v(-0.25, 1.47, -0.01), v(0.25, 1.47, -0.01)],
    elbows = [v(-0.31, 1.17, -0.02), v(0.36, 1.2, -0.08)],
    wrists = [v(-0.33, 0.93, 0.03), v(0.19, 1.02, 0.12)];
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1;
    ball(g, 0.085, shoulders[i], [1, 0.9, 1], LEATHER); // the shoulder, scuffed
    limb(g, shoulders[i], elbows[i], 0.072, 0.068, LEATHER);
    // the sleeve pushed up and bunched at the elbow
    const bunch = part(g, tube(0.05, 0.072, 0.075, 0.4), LEATHER);
    bunch.position.copy(elbows[i]);
    bunch.quaternion.setFromUnitVectors(_up, _d.subVectors(shoulders[i], elbows[i]).normalize());
    // bare forearms
    limb(g, elbows[i], wrists[i], 0.052, 0.038, SKIN);
    void s;
  }
  // an old tattoo on the left forearm: a pair of dice, gone blue
  const forearm = _d.subVectors(wrists[1], elbows[1]),
    mid = elbows[1].clone().addScaledVector(forearm, 0.45);
  for (const [dx, dy] of [
    [0.0, 0.02],
    [0.012, -0.02],
  ]) {
    const die = block(g, [0.026, 0.026, 0.012], v(mid.x + dx + 0.01, mid.y + dy, mid.z + 0.035), TATTOO, 0.003);
    die.rotation.set(0.2, 0.4, dx ? 0.5 : -0.2);
  }
  // the right fist round the fälgkors
  const fist = block(g, [0.07, 0.1, 0.085], v(-0.335, 0.87, 0.035), SKIN, 0.03);
  fist.rotation.z = 0.05;
  block(g, [0.025, 0.05, 0.03], v(-0.305, 0.885, 0.075), SKIN, 0.012); // the thumb over it
  for (let k = 0; k < 4; k++) block(g, [0.016, 0.012, 0.014], v(-0.36, 0.905 - k * 0.022, 0.075), STUBBLE, 0.005); // knuckles, skinned
  // the left hand, its thumb hooked behind the belt and the fingers hanging over it
  block(g, [0.085, 0.09, 0.04], v(0.17, 0.965, 0.14), SKIN, 0.018).rotation.set(0.1, -0.3, 0.25);
  // the fälgkors: a wheel brace, a cross of four sockets, held by one arm and swinging below the fist
  const centre = v(-0.34, 0.66, 0.04),
    arm = 0.2;
  for (const [dx, dy] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ]) {
    const end = v(centre.x + dx * arm * 0.95, centre.y + dy * arm, centre.z);
    limb(g, centre, end, 0.011, 0.011, CHROME);
    const socket = limb(g, end, v(end.x + dx * 0.04, end.y + dy * 0.04, end.z), 0.019, 0.019, CHROME);
    socket.scale.x = 1.05;
  }
  ball(g, 0.022, centre, [1, 1, 1], CHROME);
}

function head(g: THREE.Group) {
  const h = new THREE.Group();
  g.add(h);
  h.position.set(0.01, 1.73, 0.02);
  h.rotation.set(0.04, -0.12, -0.05); // chin up, looking past you
  // a thick neck, the skull and a lantern jaw
  limb(g, v(0.005, 1.53, 0.0), v(0.01, 1.68, 0.015), 0.062, 0.058, SKIN);
  ball(h, 0.1, v(0, 0.07, -0.005), [0.92, 1.05, 1.05], SKIN);
  block(h, [0.15, 0.1, 0.15], v(0, -0.0, 0.02), SKIN, 0.04);
  // stubble over the jaw and chin
  block(h, [0.156, 0.07, 0.15], v(0, -0.018, 0.026), STUBBLE, 0.035);
  // the nose, broken once and set by nobody
  const nose = block(h, [0.03, 0.06, 0.04], v(0.004, 0.05, 0.1), SKIN, 0.013);
  nose.rotation.set(-0.25, 0, 0.12);
  ball(h, 0.016, v(0.006, 0.065, 0.112), [1, 0.8, 1], SKIN); // its bump
  // ears
  for (const s of [-1, 1]) ball(h, 0.024, v(s * 0.094, 0.06, 0.0), [0.45, 1.1, 0.8], SKIN);
  // the aviators: two teardrops, the left one cracked, on a thin bar
  for (const s of [-1, 1]) {
    const lens = ball(h, 0.032, v(s * 0.037, 0.082, 0.094), [1.05, 0.82, 0.3], LENS);
    lens.rotation.z = s * -0.18;
  }
  block(h, [0.13, 0.006, 0.008], v(0, 0.105, 0.1), CHROME, 0.002);
  for (const s of [-1, 1]) block(h, [0.006, 0.006, 0.1], v(s * 0.075, 0.1, 0.05), CHROME, 0.002);
  const crack = block(h, [0.003, 0.05, 0.004], v(0.04, 0.08, 0.106), paint({ color: '#cfd2d6', grime: 0 }), 0.001);
  crack.rotation.z = 0.7;
  part(h, new THREE.BoxGeometry(0.003, 0.022, 0.004), paint({ color: '#cfd2d6', grime: 0 }), false).position.set(
    0.046,
    0.072,
    0.107,
  );
  // the brows over the frame: the right one cocked, as on the box Wagge, and a scar through it
  block(h, [0.045, 0.012, 0.02], v(-0.038, 0.118, 0.096), HAIR, 0.005).rotation.z = 0.12;
  const cocked = block(h, [0.045, 0.012, 0.02], v(0.04, 0.13, 0.094), HAIR, 0.005);
  cocked.rotation.z = 0.28;
  block(h, [0.004, 0.05, 0.006], v(0.047, 0.12, 0.101), MOUTH, 0.002).rotation.z = -0.3;
  // the smirk, pulled up on one side, and the snus under his top lip
  const mouth = block(h, [0.05, 0.008, 0.01], v(0.01, 0.0, 0.1), MOUTH, 0.003);
  mouth.rotation.z = 0.16;
  ball(h, 0.016, v(-0.018, 0.02, 0.092), [1.4, 0.8, 0.8], SKIN);
  // sideburns down to the jaw
  for (const s of [-1, 1]) block(h, [0.02, 0.07, 0.035], v(s * 0.08, 0.04, 0.03), HAIR, 0.008);
  // the quiff: greased back over the skull, swept up and forward, and one lock come loose over the glasses
  ball(h, 0.105, v(0, 0.1, -0.02), [0.98, 0.78, 1.08], HAIR);
  ball(h, 0.07, v(0, 0.16, 0.035), [1.1, 0.8, 1.35], HAIR).rotation.x = -0.35;
  ball(h, 0.058, v(0.008, 0.19, 0.08), [1.05, 0.85, 1.25], HAIR).rotation.x = -0.6;
  ball(h, 0.04, v(0.012, 0.19, 0.125), [1.15, 0.85, 1.1], HAIR); // the hook over his face
  const lock = part(
    h,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        v(-0.005, 0.18, 0.12),
        v(-0.02, 0.15, 0.135),
        v(-0.03, 0.12, 0.125),
        v(-0.022, 0.1, 0.12),
      ]),
      12,
      0.006,
      5,
    ),
    HAIR,
  );
  void lock;
}

/** Wagge, drawn gritty: about 120 parts, each its own draw call and an ink pass, which is fine for a sketch and
 * nowhere near what the crowd can afford. */
export function grittyWagge(): THREE.Group {
  const g = new THREE.Group();
  legs(g);
  waist(g);
  torso(g);
  arms(g);
  head(g);
  return g;
}

/** Where the hatched shadows under the two figures lie on the ground (x, z): the page moves them with the figures. */
export const groundShadows = [uniform(new THREE.Vector2(-0.65, 0.02)), uniform(new THREE.Vector2(0.65, 0.02))];

/** The ground they stand on, dusty, with a hatched shadow under each pair of feet. */
export function dustyGround(): THREE.Mesh {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }),
    pos = positionWorld,
    p = pos.xz;
  let c: N = mix(vec3(0.72, 0.62, 0.47), vec3(0.6, 0.5, 0.38), fbm01(pos.mul(3)));
  c = mix(c, vec3(0.45, 0.37, 0.29), step(0.7, noise01(pos.mul(90))).mul(0.5)); // grit
  const shade = max(
      ...(groundShadows.map(at =>
        float(1).sub(
          smoothstep(0.55, 1, length(p.sub(at).div(vec2(0.42, 0.26))).add(fbm01(pos.mul(9)).sub(0.5).mul(0.4))),
        ),
      ) as [N, N]),
    ),
    t = p.x
      .add(p.y)
      .mul(70)
      .add(noise01(pos.mul(14)).sub(0.5).mul(0.9)),
    line = float(1).sub(smoothstep(0.1, 0.2, abs(fract(t).sub(0.5))));
  c = mix(c, c.mul(0.62), shade);
  c = mix(c, vec3(0.09, 0.07, 0.06), shade.mul(line).mul(0.7).mul(look.hatch));
  m.colorNode = vec4(c, 1);
  m.opacityNode = float(1).sub(smoothstep(3, 4, length(p)));
  return new THREE.Mesh(new THREE.CircleGeometry(4, 64).rotateX(-Math.PI / 2), m);
}
