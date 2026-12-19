// The sky dome's shader (sky.ts) ported to TSL for the WebGPU renderer (#57), line for line from its GLSL,
// so the two can be compared by eye. The uniforms stay the Sky's own: each node reads its value once a frame, so the
// daylight and the clouds go on writing where they write today.
import type * as THREE from 'three';
import { BackSide } from 'three';
import {
  abs,
  clamp,
  cross,
  dot,
  exp,
  Fn,
  float,
  floor,
  fract,
  fwidth,
  If,
  length,
  max,
  min,
  mix,
  mod,
  normalize,
  positionLocal,
  pow,
  select,
  smoothstep,
  sqrt,
  step,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import { AS_WRITTEN, followUniform, type TslNode as N } from '#world/mesh/tsl';
import { NIGHT_DEFINES } from './sky';

// hash3, vnoise, fbm and billow are sky.ts's GLSL functions of the same names
const hash3 = Fn(([p0]: [N]) => {
  const p: N = mod(p0, 256.0);
  const q: N = fract(p.mul(0.1031)).toVar();
  q.addAssign(dot(q, q.zyx.add(31.32)));
  return fract(q.x.add(q.y).mul(q.z));
}).setLayout({ name: 'skyHash3', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });

const vnoise = Fn(([x]: [N]) => {
  const i: N = floor(x).toVar(),
    f: N = x.sub(i),
    u: N = f.mul(f).mul(f.mul(-2.0).add(3.0)).toVar();
  const h = (a: number, b: number, c: number) => hash3(i.add(vec3(a, b, c)));
  return mix(
    mix(mix(h(0, 0, 0), h(1, 0, 0), u.x), mix(h(0, 1, 0), h(1, 1, 0), u.x), u.y),
    mix(mix(h(0, 0, 1), h(1, 0, 1), u.x), mix(h(0, 1, 1), h(1, 1, 1), u.x), u.y),
    u.z,
  );
}).setLayout({ name: 'skyNoise', type: 'float', inputs: [{ name: 'x', type: 'vec3' }] });

// the GLSL loops to a uniform count capped at 5; here the count is known when the shader is built, so it's unrolled
function octaves(p0: N, count: number, layer: (p: N) => N) {
  let s: N = float(0),
    p: N = p0,
    a = 0.5,
    n = 0;
  for (let i = 0; i < count; i++) {
    s = s.add(layer(p).mul(a));
    n += a;
    a *= 0.5;
    p = p.mul(2.0).add(vec3(17.0, 31.0, 7.0));
  }
  return s.div(n);
}
const STAR_CELLS = Number(NIGHT_DEFINES.STAR_CELLS),
  STAR_SHARE = Number(NIGHT_DEFINES.STAR_SHARE),
  STAR_SPREAD = Number(NIGHT_DEFINES.STAR_SPREAD),
  STAR_RADIUS = Number(NIGHT_DEFINES.STAR_RADIUS),
  STAR_EDGE = Number(NIGHT_DEFINES.STAR_EDGE),
  STAR_MARGIN = Number(NIGHT_DEFINES.STAR_MARGIN),
  MOON_RADIUS = Number(NIGHT_DEFINES.MOON_RADIUS),
  MOON_NEAR_COS = Number(NIGHT_DEFINES.MOON_NEAR_COS),
  NIGHT_CLOUD_DIM = Number(NIGHT_DEFINES.NIGHT_CLOUD_DIM);

// stars and moonDisc are sky.ts's GLSL functions of the same names; select in place of their early returns
function stars(d: N, px: N): N {
  const g: N = floor(d.mul(STAR_CELLS)).toVar();
  const axis: N = abs(normalize(g.add(0.5))).toVar();
  const off = sqrt(max(max(axis.x, max(axis.y, axis.z)).oneMinus(), 0.0).div(1 - 1 / Math.sqrt(3)));
  const share: N = float(1)
    .sub(
      off
        .mul(STAR_SPREAD)
        .add(1)
        .mul(1 - STAR_SHARE),
    )
    .toVar();
  const h: N = hash3(g.add(71.0)).toVar();
  const jitter = vec3(hash3(g.add(13.0)), hash3(g.add(29.0)), hash3(g.add(47.0)));
  const p = normalize(g.add(0.3).add(jitter.mul(0.4)).div(STAR_CELLS));
  const r: N = max(float(STAR_RADIUS), px.mul(0.75)).min(STAR_MARGIN).toVar();
  const cp: N = p.mul(STAR_CELLS).toVar();
  const f: N = fract(cp).toVar();
  const room: N = min(f, f.oneMinus())
    .sub(sqrt(max(p.mul(p).oneMinus(), 0.0)).mul(STAR_EDGE))
    .toVar();
  const leaves = length(floor(cp).sub(g))
    .greaterThan(0.5)
    .or(min(room.x, min(room.y, room.z)).lessThan(0.0));
  const k = smoothstep(0.0, r, length(d.sub(p))).oneMinus();
  const bright = pow(max(h.sub(share), 0.0).div(share.oneMinus()), 2.5)
    .mul(0.9)
    .add(0.1);
  const star = k
    .mul(bright)
    .mul(STAR_RADIUS * STAR_RADIUS)
    .div(r.mul(r));
  return select(h.lessThan(share).or(leaves), float(0), star);
}

function moonDisc(d: N, px: N, moonDir: N, realSun: N): { rgb: N; a: N } {
  const R: N = normalize(cross(moonDir, vec3(0.0, 1.0, 0.0)).add(vec3(1e-5, 0.0, 0.0))).toVar();
  const U: N = cross(R, moonDir).toVar();
  const o: N = d.sub(moonDir).toVar();
  const uv: N = vec2(dot(o, R), dot(o, U)).div(MOON_RADIUS).toVar();
  const r: N = length(uv).toVar();
  const edge = smoothstep(float(1.0).sub(px.div(MOON_RADIUS)), 1.0, r)
    .oneMinus()
    .mul(step(0.0, dot(d, moonDir)));
  const n = R.mul(uv.x)
    .add(U.mul(uv.y))
    .sub(moonDir.mul(sqrt(max(r.mul(r).oneMinus(), 0.0))));
  const lit: N = smoothstep(-0.06, 0.06, dot(n, realSun)).toVar();
  const maria = vnoise(vec3(uv.mul(2.6).add(4.0), 1.0))
    .mul(0.22)
    .add(0.78);
  const rgb = vec3(1.15, 1.12, 1.02)
    .mul(maria)
    .mul(lit)
    .add(vec3(0.06, 0.07, 0.09).mul(lit.oneMinus()));
  return { rgb, a: max(edge, 0.0) };
}

const fbm = (p: N, count: number) => octaves(p, count, vnoise);
const billow = (p: N, count: number) => octaves(p, count, q => abs(vnoise(q).mul(2.0).sub(1.0)));

/** A node material that draws what Sky's ShaderMaterial draws, from its uniforms and defines. */
export function skyNodeMaterial(
  src: Record<string, THREE.IUniform>,
  defines: Record<string, unknown>,
): MeshBasicNodeMaterial {
  const u = (name: string): N => followUniform(src[name]);
  const top = u('top'),
    hor = u('hor'),
    sunC = u('sunC'),
    sunDir = u('sunDir'),
    camPos = u('camPos'),
    wind = u('wind'),
    seed = u('seed'),
    evolve = u('evolve'),
    threshold = u('threshold'),
    softness = u('softness'),
    cluster = u('cluster'),
    opacity = u('opacity'),
    moonDir = u('moonDir'),
    realSun = u('realSun'),
    glowDir = u('glowDir'),
    night = u('night'),
    glowShare = u('glowShare');
  const def = (name: string) => Number(defines[name]);
  const hasClouds = def('CLOUDS') === 1,
    hasShade = def('SHADE') === 1,
    hasNight = def('NIGHT') === 1,
    OCTAVES = def('OCTAVES'),
    ALTITUDE = def('ALTITUDE'),
    SCALE = def('SCALE'),
    FADE = def('FADE'),
    CURVE = def('CURVE'),
    EROSION = def('EROSION');

  const colour = Fn(() => {
    const d = normalize(positionLocal).toVar();
    const c = mix(hor, top, pow(max(d.y, 0.0), 0.55)).toVar();
    // the GLSL's #if NIGHT: by night the glow is round the moon where it really stands
    const s = max(dot(d, hasNight ? glowDir : sunDir), 0.0).toVar();
    const glow = sunC
      .mul(glowShare)
      .mul(pow(s, 48.0).mul(0.6).add(pow(s, 6.0).mul(0.12)))
      .toVar();
    // the GLSL's #if NIGHT: without the lab, the stars and the moon aren't built into the shader at all
    if (hasNight) {
      // WGSL refuses a derivative inside a branch: taken here, before the Ifs
      const px: N = length(fwidth(d)).toVar();
      // the GLSL's branches as Ifs, so a sky with no night and no moon near skips the work
      const moonA: N = float(0).toVar(),
        moonRgb: N = vec3(0.0).toVar();
      If(dot(d, moonDir).greaterThan(MOON_NEAR_COS), () => {
        const moon = moonDisc(d, px, moonDir, realSun);
        moonA.assign(moon.a);
        moonRgb.assign(moon.rgb);
      });
      If(night.greaterThan(0.0), () => {
        const above = smoothstep(0.0, 0.08, d.y);
        c.addAssign(vec3(1.7, 1.75, 2.0).mul(stars(d, px)).mul(night).mul(above).mul(moonA.oneMinus()));
      });
      const m = moonRgb.mul(mix(0.4, 1.0, night));
      c.assign(mix(c, mix(c.add(m.mul(0.6)), max(c, m), night), moonA.mul(smoothstep(-0.02, 0.03, d.y))));
      glow.mulAssign(moonA.mul(night).mul(0.9).oneMinus());
    }
    if (hasClouds)
      If(d.y.greaterThan(0.012), () => {
        const reach = float(ALTITUDE).sub(camPos.y).div(d.y.add(CURVE)).toVar();
        const far = exp(reach.negate().div(FADE)).toVar();
        const p = camPos.xz.add(d.xz.mul(reach)).div(SCALE).sub(wind).add(seed).toVar();
        const warp = vec2(
          fbm(vec3(p.mul(0.5).add(vec2(5.0, 1.0)), evolve), 2),
          fbm(vec3(p.mul(0.5).add(vec2(83.0, 47.0)), evolve), 2),
        );
        const q = p.add(warp.sub(0.5).mul(1.6)).toVar();
        const cl = vnoise(vec3(p.mul(0.25).add(vec2(40.0, 9.0)), evolve.mul(0.5)));
        const base = fbm(vec3(q, evolve), 3).toVar();
        const cover = smoothstep(threshold.sub(0.12), threshold.add(0.12), base.add(cl.sub(0.5).mul(cluster))).toVar();
        // clear sky stops here: with no cover, erosion can only take away, so the detail and shading are skipped
        const eroded = float(0).toVar();
        If(cover.greaterThan(0.0), () => {
          const b = billow(vec3(q.mul(4.0).add(vec2(3.0, 11.0)), evolve.mul(2.0)), OCTAVES - 2);
          eroded.assign(cover.sub(cover.oneMinus().mul(b).mul(EROSION)));
        });
        const a = smoothstep(0.0, softness.mul(2.0), eroded)
          .mul(opacity)
          .mul(far)
          .mul(smoothstep(0.012, 0.13, d.y))
          .toVar();
        If(a.greaterThan(0.002), () => {
          const shade = hasShade
            ? clamp(
                fbm(vec3(q.add(normalize(sunDir.xz.add(1e-4)).mul(0.1)), evolve), 3)
                  .sub(base)
                  .mul(6.0)
                  .add(0.45),
                0.0,
                1.0,
              )
            : float(0.45);
          const thick = smoothstep(0.15, 0.9, eroded);
          const day = mix(vec3(1.0, 0.975, 0.93), sunC, 0.55).mul(1.06);
          const lit = hasNight ? day.mul(night.mul(NIGHT_CLOUD_DIM).oneMinus()) : day;
          const under = mix(hor, top, 0.3).mul(vec3(0.8, 0.82, 0.88));
          const cc = mix(
            lit,
            under,
            clamp(
              shade
                .mul(0.85)
                .add(thick.mul(0.4))
                .sub(0.15)
                .mul(smoothstep(0.04, 0.45, eroded)),
              0.0,
              1.0,
            ),
          ).toVar();
          cc.addAssign(
            sunC
              .mul(glowShare)
              .mul(pow(s, 9.0))
              .mul(smoothstep(0.0, 0.55, a).oneMinus())
              .mul(0.7),
          );
          cc.assign(mix(hor, cc, far.mul(0.75).add(0.25)));
          glow.mulAssign(a.mul(0.95).oneMinus());
          c.assign(mix(c, cc, a));
        });
      });
    // the GLSL writes its colours as they are, with no tone mapping or output conversion: AS_WRITTEN below keeps the
    // renderer's output step (webgpu-renderer.ts) from encoding them
    const written: N = c.add(glow);
    return vec4(written, 1.0);
  });

  const material = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  material.toneMapped = false;
  material.userData[AS_WRITTEN] = true;
  material.colorNode = colour() as N;
  return material;
}
