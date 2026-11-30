// The sky dome's shader (sky.ts) ported to TSL for the WebGPU spike (?lab=webgpu, #57), line for line from its GLSL,
// so the two can be compared by eye. The uniforms stay the Sky's own: each node reads its value once a frame, so the
// daylight and the clouds go on writing where they write today.
import type * as THREE from 'three';
import { BackSide } from 'three';
import {
  abs,
  clamp,
  dot,
  exp,
  Fn,
  float,
  floor,
  fract,
  If,
  max,
  mix,
  mod,
  normalize,
  positionLocal,
  pow,
  smoothstep,
  sRGBTransferEOTF,
  uniform,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { MeshBasicNodeMaterial } from 'three/webgpu';

// TSL's node types are loose in three's declarations, so the helpers pass nodes as this
// biome-ignore lint/suspicious/noExplicitAny: TSL nodes are typed per operation, which these generic helpers can't name
type N = any;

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
const fbm = (p: N, count: number) => octaves(p, count, vnoise);
const billow = (p: N, count: number) => octaves(p, count, q => abs(vnoise(q).mul(2.0).sub(1.0)));

/** A node material that draws what Sky's ShaderMaterial draws, from its uniforms and defines. */
export function skyNodeMaterial(
  src: Record<string, THREE.IUniform>,
  defines: Record<string, unknown>,
): MeshBasicNodeMaterial {
  const u = (name: string): N => uniform(src[name].value).onRenderUpdate(() => src[name].value);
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
    opacity = u('opacity');
  const def = (name: string) => Number(defines[name]);
  const clouds = def('CLOUDS') === 1,
    shadeOn = def('SHADE') === 1,
    OCTAVES = def('OCTAVES'),
    ALTITUDE = def('ALTITUDE'),
    SCALE = def('SCALE'),
    FADE = def('FADE'),
    CURVE = def('CURVE'),
    EROSION = def('EROSION');

  const colour = Fn(() => {
    const d = normalize(positionLocal).toVar();
    const c = mix(hor, top, pow(max(d.y, 0.0), 0.55)).toVar();
    const s = max(dot(d, sunDir), 0.0).toVar();
    const glow = sunC.mul(pow(s, 48.0).mul(0.6).add(pow(s, 6.0).mul(0.12))).toVar();
    if (clouds)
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
          const shade = shadeOn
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
          const lit = mix(vec3(1.0, 0.975, 0.93), sunC, 0.55).mul(1.06);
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
              .mul(pow(s, 9.0))
              .mul(smoothstep(0.0, 0.55, a).oneMinus())
              .mul(0.7),
          );
          cc.assign(mix(hor, cc, far.mul(0.75).add(0.25)));
          glow.mulAssign(a.mul(0.95).oneMinus());
          c.assign(mix(c, cc, a));
        });
      });
    // the GLSL writes its colours as they are, with no tone mapping or output conversion; on this renderer every
    // material's output is encoded to sRGB (webgpu-renderer.ts), so the colour is taken back to linear first and comes
    // out as written. toneMapped is off, as the GLSL has no tone mapping
    const linear: N = sRGBTransferEOTF(c.add(glow));
    return vec4(linear, 1.0);
  });

  const material = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  material.toneMapped = false;
  material.colorNode = colour() as N;
  return material;
}
