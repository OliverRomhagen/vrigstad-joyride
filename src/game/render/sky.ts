// The sky dome: the blue gradient, the sun's glow and the fair-weather clouds, all in one shader, so the clouds cost no
// extra draw call and no geometry. The clouds lie on a flat layer CLOUD_ALTITUDE_M up: each pixel finds where its view
// ray meets the layer and reads the cloud field there, so the clouds stay put in the world when the camera turns and
// drift past with parallax when it moves. The field is src/world/clouds.ts's, mirrored in GLSL below.
import * as THREE from 'three';
import { approach } from '#game/sim/handling';
import {
  CLOUD_ALTITUDE_M,
  CLOUD_CURVE,
  CLOUD_FADE_M,
  CLOUD_PRESETS,
  CLOUD_SCALE_M,
  type CloudConfig,
  CloudQuality,
  CloudsSetting,
  EROSION,
  evolveAt,
  octavesFor,
  SUN_SHADE_TAU_S,
  seedOffset,
  sunCover,
  windOffset,
} from '#world/clouds';
import { srgb } from '#world/three-legacy';

export interface SkyOptions {
  /** sRGB colours, used as written (colour management is off, see three-legacy.ts) */
  top: number;
  horizon: number;
  sunColour: number;
  /** unit direction to the sun; shared, not copied, so whoever moves the sun moves the sky's sun and clouds' light */
  sunDir: THREE.Vector3;
  clouds: CloudConfig;
  /** dome radius (m); inside the camera's far plane */
  radius?: number;
  /** whether the sky draws the night's stars and moon (#1677), as the game's does; without, the shader leaves them out */
  night?: boolean;
}

/** The night sky's constants (#1677), as the GLSL and its TSL port (sky-node.ts) both read them. */
export const NIGHT_DEFINES = {
  STAR_CELLS: (120).toFixed(1), // grid cells per unit of view direction: about 0.5° each
  STAR_SHARE: (0.9878).toFixed(4), // the cells without a star, nearest an axis: about 2000 over the whole sky, of the 42% that keep one clear of the edges
  STAR_SPREAD: (0.8).toFixed(2), // how many more cells get a star furthest from an axis, where fewer keep one clear of the edges
  STAR_RADIUS: (0.0006).toFixed(5), // a star's true size, in units of view direction; drawn at a pixel at least
  STAR_EDGE: (0.3).toFixed(2), // how far inside its cell a star's point must be, in cells: what it may be drawn as wide as
  STAR_MARGIN: (0.3 / 120).toFixed(5), // STAR_EDGE in units of view direction: a pixel's radius down to about 330 px tall
  MOON_RADIUS: (0.011).toFixed(4), // about 0.63°, a little over twice the real moon's, so its phase reads
  MOON_NEAR_COS: Math.cos(0.011 * 1.5).toFixed(6), // pixels this close to the moon's direction work out its disc
  NIGHT_CLOUD_DIM: (0.88).toFixed(2), // how much of a cloud's light is gone in the night
} as const;

const glsl = String.raw;
const FRAGMENT = glsl`
uniform vec3 top, hor, sunC, sunDir, camPos, moonDir, realSun, glowDir;
uniform vec2 wind, seed;
uniform float evolve, threshold, softness, cluster, opacity, night, glowShare;
varying vec3 vDir;
#if CLOUDS || NIGHT
// hash3, vnoise, fbm and the field are src/world/clouds.ts's hash3, valueNoise, fbm and cloudField
float hash3(vec3 p) {
  p = mod(p, 256.0);
  vec3 q = fract(p * 0.1031);
  q += dot(q, q.zyx + 31.32);
  return fract((q.x + q.y) * q.z);
}
float vnoise(vec3 x) {
  vec3 i = floor(x), f = x - i, u = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), u.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), u.x), u.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), u.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), u.x), u.y), u.z);
}
#if NIGHT
// The stars (#1677): a few in each thousand cells of a grid around the camera hold one, at a jittered point in it. Each
// is drawn at least a pixel wide (px: a pixel's size in d) and dimmed to keep its light, so it doesn't shimmer.
float stars(vec3 d, float px) {
  vec3 g = floor(d * STAR_CELLS);
  // the further a cell lies from an axis, the fewer keep a star clear of their edges (below): more of them get one,
  // so the stars spread evenly over the sky, not thicker overhead and at north, east, south and west
  vec3 axis = abs(normalize(g + 0.5));
  float off = sqrt(max(1.0 - max(axis.x, max(axis.y, axis.z)), 0.0) / (1.0 - 0.57735));
  float share = 1.0 - (1.0 - STAR_SHARE) * (1.0 + STAR_SPREAD * off);
  float h = hash3(g + 71.0);
  if (h < share) return 0.0;
  vec3 p = normalize((g + 0.3 + 0.4 * vec3(hash3(g + 13.0), hash3(g + 29.0), hash3(g + 47.0))) / STAR_CELLS);
  // a star drawn past its cell's edge would be cut there, as the next cell draws nothing of it: one whose point leaves
  // its cell on the sphere, or comes nearer an edge than STAR_EDGE, isn't one. Its disc spreads along an axis by how
  // far that axis lies across the view, so along the axis the view looks down it needs no room at all
  vec3 cp = p * STAR_CELLS, f = fract(cp);
  if (any(notEqual(floor(cp), g)) || any(lessThan(min(f, 1.0 - f), STAR_EDGE * sqrt(max(1.0 - p * p, 0.0))))) return 0.0;
  // no wider than the margin to its cell's edge
  float r = min(max(STAR_RADIUS, px * 0.75), STAR_MARGIN);
  float k = 1.0 - smoothstep(0.0, r, length(d - p));
  float bright = pow((h - share) / (1.0 - share), 2.5) * 0.9 + 0.1;
  return k * bright * (STAR_RADIUS * STAR_RADIUS) / (r * r);
}
// The moon's disc, lit on the side that faces the sun, so its phase follows from where the two stand. rgb: its colour
// with faint earthshine on the dark side; a: how much of it covers the sky behind.
vec4 moonDisc(vec3 d, float px) {
  vec3 R = normalize(cross(moonDir, vec3(0.0, 1.0, 0.0)) + vec3(1e-5, 0.0, 0.0));
  vec3 U = cross(R, moonDir);
  vec3 o = d - moonDir;
  vec2 uv = vec2(dot(o, R), dot(o, U)) / MOON_RADIUS;
  float r = length(uv);
  float edge = 1.0 - smoothstep(1.0 - px / MOON_RADIUS, 1.0, r);
  if (edge <= 0.0 || dot(d, moonDir) < 0.0) return vec4(0.0);
  vec3 n = uv.x * R + uv.y * U - sqrt(max(1.0 - r * r, 0.0)) * moonDir;
  float lit = smoothstep(-0.06, 0.06, dot(n, realSun));
  float maria = 0.78 + 0.22 * vnoise(vec3(uv * 2.6 + 4.0, 1.0));
  vec3 colour = vec3(1.15, 1.12, 1.02) * maria * lit + vec3(0.06, 0.07, 0.09) * (1.0 - lit);
  return vec4(colour, edge);
}
#endif
#endif
#if CLOUDS
float fbm(vec3 p, int octaves) {
  float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 5; i++) {
    if (i >= octaves) break;
    s += a * vnoise(p); n += a; a *= 0.5;
    p = p * 2.0 + vec3(17.0, 31.0, 7.0);
  }
  return s / n;
}
float billow(vec3 p, int octaves) {
  float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 5; i++) {
    if (i >= octaves) break;
    s += a * abs(2.0 * vnoise(p) - 1.0); n += a; a *= 0.5;
    p = p * 2.0 + vec3(17.0, 31.0, 7.0);
  }
  return s / n;
}
#endif
void main() {
  vec3 d = normalize(vDir);
  vec3 c = mix(hor, top, pow(max(d.y, 0.0), 0.55));
#if NIGHT
  // round the moon where it really stands: sunDir is held at least 6° up for the shadows
  float s = max(dot(d, glowDir), 0.0);
#else
  float s = max(dot(d, sunDir), 0.0);
#endif
  // the glow, and the clouds' rims, fade with glowShare as the sun sets; the clouds' lit side keeps the light's colour
  vec3 glow = sunC * glowShare * (pow(s, 48.0) * 0.6 + pow(s, 6.0) * 0.12);
#if NIGHT
  float px = length(fwidth(d));
  // the moon covers the stars behind it; both fade into the haze at the horizon, and the clouds below cover both
  vec4 moon = dot(d, moonDir) > MOON_NEAR_COS ? moonDisc(d, px) : vec4(0.0);
  float above = smoothstep(0.0, 0.08, d.y);
  if (night > 0.0) c += vec3(1.7, 1.75, 2.0) * stars(d, px) * night * above * (1.0 - moon.a);
  // by day the moon brightens the blue a little; by night it's the brightest thing there
  vec3 m = moon.rgb * mix(0.4, 1.0, night);
  c = mix(c, mix(c + m * 0.6, max(c, m), night), moon.a * smoothstep(-0.02, 0.03, d.y));
  // the glow lies round the disc, not over it, or the moon's dark side reads grey and its phase is lost
  glow *= 1.0 - moon.a * 0.9 * night;
#endif
#if CLOUDS
  if (d.y > 0.012) {
    float reach = (ALTITUDE - camPos.y) / (d.y + CURVE);
    float far = exp(-reach / FADE);
    vec2 p = (camPos.xz + d.xz * reach) / SCALE - wind + seed;
    vec2 q = p + (vec2(fbm(vec3(p * 0.5 + vec2(5.0, 1.0), evolve), 2), fbm(vec3(p * 0.5 + vec2(83.0, 47.0), evolve), 2)) - 0.5) * 1.6;
    float cl = vnoise(vec3(p * 0.25 + vec2(40.0, 9.0), evolve * 0.5));
    float base = fbm(vec3(q, evolve), 3);
    float cover = smoothstep(threshold - 0.12, threshold + 0.12, base + (cl - 0.5) * cluster);
    // clear sky stops here: with no cover, erosion can only take away, so the detail and shading are skipped
    float eroded = cover > 0.0 ? cover - (1.0 - cover) * billow(vec3(q * 4.0 + vec2(3.0, 11.0), evolve * 2.0), OCTAVES - 2) * EROSION : 0.0;
    // thin out towards the horizon, and with distance, so the layer never ends in a hard line
    float a = smoothstep(0.0, softness * 2.0, eroded) * opacity * far * smoothstep(0.012, 0.13, d.y);
    if (a > 0.002) {
      // self-shadow: the field a step towards the sun. Denser there means this side faces away from the light.
      #if SHADE
      float toward = fbm(vec3(q + normalize(sunDir.xz + 1e-4) * 0.1, evolve), 3);
      float shade = clamp((toward - base) * 6.0 + 0.45, 0.0, 1.0);
      #else
      float shade = 0.45;
      #endif
      float thick = smoothstep(0.15, 0.9, eroded);
      vec3 lit = mix(vec3(1.0, 0.975, 0.93), sunC, 0.55) * 1.06;
      #if NIGHT
      lit *= 1.0 - NIGHT_CLOUD_DIM * night;
      #endif
      vec3 under = mix(hor, top, 0.3) * vec3(0.8, 0.82, 0.88);
      // thin rims stay light and let the sky through; only the body of a cloud shades its far side and its belly
      vec3 cc = mix(lit, under, clamp((shade * 0.85 + thick * 0.4 - 0.15) * smoothstep(0.04, 0.45, eroded), 0.0, 1.0));
      // thin edges towards the sun catch the light
      cc += sunC * glowShare * pow(s, 9.0) * (1.0 - smoothstep(0.0, 0.55, a)) * 0.7;
      // distant clouds take on the haze
      cc = mix(hor, cc, 0.25 + 0.75 * far);
      glow *= 1.0 - a * 0.95;
      c = mix(c, cc, a);
    }
  }
#endif
  gl_FragColor = vec4(c + glow, 1.0);
}`;

/**
 * The sky: one inward-facing sphere that the caller keeps centred on the camera (update does it). Adds nothing to a
 * scene; `dispose()` frees its geometry and material. `sunFactor` is how much of the direct sunlight gets through:
 * multiply the sun's intensity by it.
 */
export class Sky {
  readonly mesh: THREE.Mesh<THREE.SphereGeometry, THREE.Material>;
  /** the shader's uniforms, kept here so a ported material (the WebGPU renderer) reads the same values */
  readonly uniforms: Record<string, THREE.IUniform>;
  /** the shader's defines: whether there are clouds, their quality and their constants */
  readonly defines: Record<string, unknown>;
  /** 1 under a clear sun, lower while a cloud is in front of it; eased, never jumps */
  sunFactor = 1;
  private readonly cfg: CloudConfig;
  private readonly sunDir: THREE.Vector3;
  private readonly wind: [number, number] = [0, 0];
  private readonly seed: readonly [number, number];
  private shade = -1; // -1: not yet set; the first update starts it where it should be, with no fade-in
  private timeS = 0;

  constructor({ top, horizon, sunColour, sunDir, clouds, radius = 3000, night = false }: SkyOptions) {
    this.cfg = { ...clouds };
    this.seed = seedOffset(clouds.seed);
    this.sunDir = sunDir;
    const on = clouds.cover !== CloudsSetting.OFF;
    const preset = CLOUD_PRESETS[on ? (clouds.cover as keyof typeof CLOUD_PRESETS) : 'partly'];
    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      defines: {
        CLOUDS: on ? 1 : 0,
        SHADE: clouds.quality === CloudQuality.HIGH ? 1 : 0,
        OCTAVES: octavesFor(clouds.quality),
        ALTITUDE: CLOUD_ALTITUDE_M.toFixed(1),
        SCALE: CLOUD_SCALE_M.toFixed(1),
        FADE: CLOUD_FADE_M.toFixed(1),
        CURVE: CLOUD_CURVE.toFixed(3),
        EROSION: EROSION.toFixed(3),
        NIGHT: night ? 1 : 0,
        ...NIGHT_DEFINES,
      },
      uniforms: {
        top: { value: srgb(top) },
        hor: { value: srgb(horizon) },
        sunC: { value: srgb(sunColour) },
        sunDir: { value: sunDir },
        camPos: { value: new THREE.Vector3() },
        wind: { value: new THREE.Vector2() },
        seed: { value: new THREE.Vector2(...this.seed) },
        evolve: { value: 0 },
        threshold: { value: preset.threshold },
        softness: { value: preset.softness * clouds.softness },
        cluster: { value: preset.cluster },
        opacity: { value: preset.opacity },
        moonDir: { value: new THREE.Vector3(0, -1, 0) },
        realSun: { value: new THREE.Vector3(0, 1, 0) },
        glowDir: { value: new THREE.Vector3(0, 1, 0) },
        night: { value: 0 },
        glowShare: { value: 1 },
      },
      vertexShader:
        'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: FRAGMENT,
    });
    this.uniforms = material.uniforms;
    this.defines = material.defines;
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), material);
    this.mesh.renderOrder = -1;
    this.mesh.frustumCulled = false;
  }

  /**
   * Centres the dome on the camera and moves the clouds to `timeS` (seconds since the game started; the wind and the
   * shapes depend only on it, never on frame count). `dt` eases the sunlight when a cloud crosses the sun.
   */
  update(camera: THREE.Vector3, timeS: number, dt: number) {
    this.mesh.position.copy(camera);
    this.timeS = timeS;
    if (this.cfg.cover === CloudsSetting.OFF) return;
    const u = this.uniforms;
    u.camPos.value.copy(camera);
    windOffset(this.cfg, timeS, this.wind);
    u.wind.value.set(this.wind[0], this.wind[1]);
    u.evolve.value = evolveAt(timeS);
    const d = this.sunDir;
    const cover = sunCover(this.cfg, camera.x, camera.y, camera.z, d.x, d.y, d.z, timeS, this.wind, this.seed);
    this.shade = this.shade < 0 ? cover : approach(this.shade, cover, SUN_SHADE_TAU_S, dt);
    this.sunFactor = 1 - CLOUD_PRESETS[this.cfg.cover].sunDim * this.shade;
  }

  /** how much of the sun a cloud covers right now, 0–1; eased like sunFactor */
  get sunShade() {
    return Math.max(0, this.shade);
  }

  /** read-only state for the test hook */
  state() {
    const { cover, seed, windFromDeg, windSpeedMps, quality } = this.cfg;
    return {
      cover,
      seed,
      windFromDeg,
      windSpeedMps,
      quality,
      timeS: this.timeS,
      sunShade: this.sunShade,
      sunFactor: this.sunFactor,
    };
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
