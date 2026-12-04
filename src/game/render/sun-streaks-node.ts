// The sunlight streaks' shader (sun-streaks.ts) ported to TSL for the WebGPU spike (?lab=webgpu, #57, #870), line for
// line from its GLSL, so the two can be compared by eye. The uniforms stay the SunStreaks' own: each node reads its
// value once a frame, so SunStreaks.update goes on writing where it writes today.
import type * as THREE from 'three';
import {
  atan,
  dot,
  exp,
  Fn,
  float,
  length,
  max,
  min,
  mix,
  positionGeometry,
  pow,
  smoothstep,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { NodeMaterial } from 'three/webgpu';
import { AS_WRITTEN, followUniform, type TslNode as N } from '#world/mesh/tsl';

/** A node material that draws what SunStreaks' ShaderMaterial draws, from its uniforms and blending. */
export function sunStreaksNodeMaterial(src: Record<string, THREE.IUniform>, from: THREE.ShaderMaterial): NodeMaterial {
  const u = (name: string): N => followUniform(src[name]);
  const source = u('src'),
    axis = u('axis'),
    aspect = u('aspect'),
    presence = u('presence'),
    glare = u('glare'),
    reach = u('reach'),
    width = u('width');
  // the rays never change after the material is made, so they're built into the shader, unrolled, as numbers
  const rays = (src.rays.value as THREE.Vector4[]).map(r => r.toArray());

  // the full-screen quad's corners are already in clip space; q is in frame heights from the centre
  const q: N = varying(positionGeometry.xy.mul(vec2(aspect, 1.0)).mul(0.5));

  const colour = Fn(() => {
    const v = q.sub(source).toVar();
    const d = length(v).toVar();
    // atan(0, 0) is undefined, as in GLSL
    const phi = atan(dot(v, vec2(axis.y.negate(), axis.x)), dot(v, axis).add(1e-6)).toVar();
    // rays carry the sunlight while the sun is out of frame; facing it, the halo takes over and the rays step back
    const rayGain = max(presence.sub(glare.mul(0.4)), 0.0).toVar();
    let keep: N = float(1.0);
    for (const [angle, rayLength, spread, opacity] of rays) {
      const t = min(d.div(reach.mul(rayLength)), 1.0);
      const a = phi.sub(angle).div(width.mul(spread));
      keep = keep.mul(
        float(1.0).sub(
          pow(t.oneMinus(), 1.5)
            .mul(opacity)
            .mul(exp(a.mul(a).negate()))
            .mul(rayGain),
        ),
      );
    }
    const halo = pow(max(d.div(max(aspect, 1.0).mul(0.6)).oneMinus(), 0.0), 2.6)
      .mul(0.65)
      .mul(presence.mul(0.3).add(glare.mul(0.7)));
    const local = pow(max(d.div(min(aspect, 1.0).mul(0.29)).oneMinus(), 0.0), 3.9)
      .mul(0.6)
      .mul(glare);
    const alpha = float(1.0).sub(keep.mul(halo.oneMinus()).mul(local.oneMinus()));
    const c = mix(vec3(1.0, 0.99, 0.92), vec3(1.0, 0.86, 0.64), smoothstep(0.0, 1.2, d));
    return vec4(c.mul(alpha), 1.0);
  });

  const material = new NodeMaterial();
  material.name = from.name;
  material.vertexNode = vec4(positionGeometry.xy, 0.0, 1.0);
  material.fragmentNode = colour() as N;
  material.fog = false;
  material.lights = false;
  material.toneMapped = false;
  // the GLSL writes its colour as it is, with no tone mapping or output conversion: AS_WRITTEN keeps the renderer's
  // output step (webgpu-renderer.ts) from encoding it
  material.userData[AS_WRITTEN] = true;
  // drawn last, over everything, screen-blended as the GLSL one is (sun-streaks.ts says why)
  material.depthTest = from.depthTest;
  material.depthWrite = from.depthWrite;
  material.transparent = from.transparent;
  material.blending = from.blending;
  material.blendSrc = from.blendSrc;
  material.blendDst = from.blendDst;
  return material;
}
