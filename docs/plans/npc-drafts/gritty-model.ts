// Wagge in another style: a sketch of one character reinterpreted, not a proposal for the crowd. The box Wagge
// (people-model.ts, BodyKind.RAGGARE) drawn the way a gritty comic-book shooter draws its people: real proportions
// sculpted from rounded parts, thick ink that swells and thins, three flat bands of light, hatched shadows, and
// grime, scratches and stains painted into the surface. Same man, ten years and a lot of Saturday nights later.
// Metres, feet at y = 0, the face looks along +z. Nothing here is decided, and none of it is in the game.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------- the look ----------
// Colours are written as they should look: the shader works in sRGB, as a painter would, and writes them out as is.
const INK = '#16110e';
const NOISE = /* glsl */ `
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
`;

const PAINT_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const PAINT_FRAG = /* glsl */ `
uniform vec3 uColor, uShadow, uGrimeColor, uLight, uScratchColor, uStainColor;
uniform float uGrime, uMud, uScratch, uGloss, uHatch, uSeed, uSpeckle, uOn;
uniform vec4 uStains[3];
varying vec3 vWorld;
varying vec3 vNormal;
${NOISE}
// hatch lines in world space, projected on the axis the surface faces most, so they stick to the body as it turns
float lines(vec3 p, float freq, float angle) {
  vec3 n = abs(normalize(vNormal));
  vec2 uv = n.x > n.y && n.x > n.z ? p.zy : n.y > n.z ? p.xz : p.xy;
  vec2 d = vec2(cos(angle), sin(angle));
  float t = dot(uv, d) * freq + (noise(p * 14.0 + uSeed) - 0.5) * 0.9; // a hand's wobble
  float f = abs(fract(t) - 0.5);
  float w = fwidth(t);
  return 1.0 - smoothstep(0.12 - w, 0.12 + w, f);
}
void main() {
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N; // the inside of the jacket
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 p = vWorld;
  vec3 base = uColor;
  // the paint's own blotches: no flat colour anywhere
  base *= 0.92 + 0.16 * fbm(p * 6.0 + uSeed);
  base = mix(base, uColor * 0.7, uSpeckle * step(0.62, noise(p * 260.0 + uSeed)));
  // stains: oil on the tee, a knee worn pale; a blob with a ragged edge
  for (int i = 0; i < 3; i++) {
    vec4 s = uStains[i];
    if (s.w <= 0.0) continue;
    float d = length(p - s.xyz) / s.w + (fbm(p * 22.0 + float(i)) - 0.5) * 0.9;
    base = mix(base, uStainColor, (1.0 - smoothstep(0.7, 1.0, d)) * 0.8);
  }
  // grime in the creases and mud from the ground up
  float g = smoothstep(0.52, 0.78, fbm(p * 8.0 + uSeed * 3.0)) * uGrime;
  g = max(g, uMud * smoothstep(0.32, 0.0, p.y) * (0.6 + 0.4 * fbm(p * 18.0)));
  base = mix(base, uGrimeColor, clamp(g, 0.0, 0.85));
  // three flat bands of light, their edges painted, not ruled
  float ndl = dot(N, uLight) + (fbm(p * 11.0 + uSeed) - 0.5) * 0.3;
  float tone = ndl > 0.38 ? 1.0 : ndl > -0.08 ? 0.0 : -1.0;
  vec3 c = tone > 0.5 ? base * 1.04 : tone > -0.5 ? base * mix(uShadow, vec3(1.0), 0.45) : base * uShadow;
  // a hard, painted highlight on leather, hair, chrome and glass
  vec3 H = normalize(uLight + V);
  float spec = pow(max(dot(N, H), 0.0), 36.0) + (noise(p * 40.0) - 0.5) * 0.25;
  c = mix(c, vec3(1.0, 0.97, 0.9), step(0.55, spec) * uGloss);
  // scratches: thin ridges of a stretched noise, light on worn leather, dark on chrome and skin
  float r = 1.0 - abs(noise(p * vec3(34.0, 9.0, 34.0) + uSeed) * 2.0 - 1.0);
  c = mix(c, uScratchColor, step(0.982, r) * uScratch);
  // hatching where the light falls off: one direction in the half-shade, crossed in the shade
  float hatch = 0.0;
  if (tone < 0.5) hatch = lines(p, 70.0, 0.8) * smoothstep(0.38, -0.2, ndl);
  if (tone < -0.5) hatch = max(hatch, lines(p, 70.0, -0.75) * smoothstep(-0.08, -0.5, ndl));
  c = mix(c, vec3(${new THREE.Color(INK)
    .toArray()
    .map(v => v.toFixed(3))
    .join(', ')}), hatch * 0.75 * uHatch);
  // the toggle beside: plain colour with simple light, to see what the painting adds
  vec3 plain = uColor * (0.55 + 0.45 * max(dot(N, uLight), 0.0));
  gl_FragColor = vec4(mix(plain, c, uOn), 1.0);
}`;

// The ink: each part drawn again a little bigger, inside out, in black. Its width swells and thins along the body as
// a brush's does, and keeps about the same width on screen at any distance.
const INK_VERT = /* glsl */ `
uniform float uWidth;
${NOISE}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec3 n = normalize(mat3(modelMatrix) * normal);
  float brush = mix(0.35, 1.7, noise(w.xyz * 7.0));
  w.xyz += n * uWidth * brush * length(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const INK_FRAG = `void main() { gl_FragColor = vec4(${new THREE.Color(INK)
  .toArray()
  .map(v => v.toFixed(3))
  .join(', ')}, 1.0); }`;

/** Switches the page flips on every material at once. */
export const look = {
  light: { value: new THREE.Vector3(-0.45, 0.75, 0.55).normalize() },
  hatch: { value: 1 },
  painted: { value: 1 },
  inkWidth: { value: 0.0042 },
};
const inkMat = new THREE.ShaderMaterial({
  uniforms: { uWidth: look.inkWidth },
  vertexShader: INK_VERT,
  fragmentShader: INK_FRAG,
  side: THREE.BackSide,
});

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
function paint(p: Paint): THREE.ShaderMaterial {
  seed += 7.3;
  const stains = Array.from({ length: 3 }, (_, i) => {
    const s = p.stains?.[i];
    return s ? new THREE.Vector4(...s) : new THREE.Vector4(0, 0, 0, 0);
  });
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(p.color) },
      uShadow: { value: new THREE.Color(p.shadow ?? '#5d5470') },
      uGrimeColor: { value: new THREE.Color('#3b2f24') },
      uScratchColor: { value: new THREE.Color(p.scratchColor ?? INK) },
      uStainColor: { value: new THREE.Color(p.stainColor ?? '#3a2a1c') },
      uLight: look.light,
      uHatch: look.hatch,
      uOn: look.painted,
      uGrime: { value: p.grime ?? 0.35 },
      uMud: { value: p.mud ?? 0 },
      uScratch: { value: p.scratch ?? 0 },
      uGloss: { value: p.gloss ?? 0 },
      uSpeckle: { value: p.speckle ?? 0 },
      uSeed: { value: seed },
      uStains: { value: stains },
    },
    vertexShader: PAINT_VERT,
    fragmentShader: PAINT_FRAG,
  });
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
  (jacket.material as THREE.ShaderMaterial).side = THREE.DoubleSide;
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

/** The ground he stands on, dusty, with a hatched shadow under his feet. */
export function dustyGround(shadowsAt: THREE.Vector2[]): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.CircleGeometry(4, 64).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { uShadows: { value: shadowsAt }, uHatch: look.hatch },
      vertexShader: PAINT_VERT,
      fragmentShader: /* glsl */ `
uniform vec2 uShadows[2];
uniform float uHatch;
varying vec3 vWorld;
varying vec3 vNormal;
${NOISE}
void main() {
  vec2 p = vWorld.xz;
  vec3 c = mix(vec3(0.72, 0.62, 0.47), vec3(0.6, 0.5, 0.38), fbm(vWorld * 3.0));
  c = mix(c, vec3(0.45, 0.37, 0.29), step(0.7, noise(vWorld * 90.0)) * 0.5); // grit
  float shade = 0.0;
  for (int i = 0; i < 2; i++) {
    vec2 d = (p - uShadows[i]) / vec2(0.42, 0.26);
    shade = max(shade, 1.0 - smoothstep(0.55, 1.0, length(d) + (fbm(vWorld * 9.0) - 0.5) * 0.4));
  }
  float t = (p.x + p.y) * 70.0 + (noise(vWorld * 14.0) - 0.5) * 0.9;
  float line = 1.0 - smoothstep(0.1, 0.2, abs(fract(t) - 0.5));
  c = mix(c, c * 0.62, shade);
  c = mix(c, vec3(0.09, 0.07, 0.06), shade * line * 0.7 * uHatch);
  float edge = smoothstep(3.0, 4.0, length(p));
  gl_FragColor = vec4(c, 1.0 - edge);
}`,
      transparent: true,
      depthWrite: false,
    }),
  );
}
