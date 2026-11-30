// The stylised water (water-material.ts) ported to TSL for the WebGPU spike (?lab=webgpu, #57), line for line from its
// GLSL patch. A Lambert node material, so fog, shadows and the lights work as on the GLSL one: its colour is the bands
// and ripples, and the tint at grazing angles and the glints are added to the lit colour before fog, where the patch
// adds them. The uniforms stay the WaterMaterial's own, read once a frame, so its tick, toon and setColours still apply.
import {
  attribute,
  cameraPosition,
  clamp,
  dot,
  Fn,
  float,
  floor,
  fract,
  mix,
  normalize,
  positionWorld,
  pow,
  sin,
  smoothstep,
  step,
  uniform,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { MeshLambertNodeMaterial, type NodeBuilder } from 'three/webgpu';
import type { WaterMaterial } from './water-material';

// biome-ignore lint/suspicious/noExplicitAny: TSL nodes are typed per operation, which these generic helpers can't name
type N = any;

// wHash and wNoise are water-material.ts's GLSL functions of the same names
const wHash = Fn(([p]: [N]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453))).setLayout({
  name: 'waterHash',
  type: 'float',
  inputs: [{ name: 'p', type: 'vec2' }],
});
const wNoise = Fn(([p]: [N]) => {
  const i: N = floor(p).toVar(),
    f: N = fract(p),
    u: N = f.mul(f).mul(f.mul(-2.0).add(3.0)).toVar();
  return mix(
    mix(wHash(i), wHash(i.add(vec2(1.0, 0.0))), u.x),
    mix(wHash(i.add(vec2(0.0, 1.0))), wHash(i.add(vec2(1.0, 1.0))), u.x),
    u.y,
  );
}).setLayout({ name: 'waterNoise', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

export class WaterNodeMaterial extends MeshLambertNodeMaterial {
  private readonly light: (lit: N) => N;

  constructor(src: WaterMaterial) {
    super();
    const from = src.material;
    this.name = from.name;
    this.polygonOffset = from.polygonOffset;
    this.polygonOffsetFactor = from.polygonOffsetFactor;
    this.polygonOffsetUnits = from.polygonOffsetUnits;
    const full = from.defines?.WATER_FULL !== undefined,
      asWritten = from.defines?.WATER_AS_WRITTEN !== undefined;
    const uni = src.uniforms;
    const u = (name: string): N => uniform(uni[name].value).onRenderUpdate(() => uni[name].value);
    const time = u('uTime'),
      soft = u('uSoft'),
      edgeW = u('uEdgeW'),
      shallowW = u('uShallowW'),
      wobble = u('uWobble'),
      glint = u('uGlint'),
      sunLight = u('uSunLight'),
      drift = u('uDrift'),
      deep = u('uDeep'),
      shallow = u('uShallow'),
      edge = u('uEdge'),
      rippleC = u('uRipple'),
      sunDir = u('uSunDir'),
      horizon = u('uHorizon');

    const wp = attribute('flowUv', 'vec2').sub(drift.mul(time)).toVar('waterWp');

    // the colour: three bands from the shore, their edges wobbling with the large ripples, and thin ripple lines on top
    this.colorNode = Fn(() => {
      const big = wNoise(wp.div(12.0).add(vec2(0.0, time.mul(0.01)))).toVar();
      const ripple = full
        ? big.mul(0.35).add(wNoise(wp.mul(vec2(0.45, 0.8)).add(vec2(time.mul(0.07), 3.1))).mul(0.65))
        : big;
      const sd = attribute('shore', 'float').add(big.sub(0.5).mul(wobble)).toVar();
      const shallowBand = smoothstep(shallowW.sub(soft), shallowW.add(soft), sd).oneMinus();
      const edgeBand = smoothstep(edgeW.sub(soft.mul(0.5)), edgeW.add(soft.mul(0.5)), sd)
        .oneMinus()
        .toVar();
      const waterC = mix(mix(deep, shallow, shallowBand), edge, edgeBand).toVar();
      const line = smoothstep(0.61, 0.625, ripple).mul(smoothstep(0.645, 0.66, ripple).oneMinus());
      return mix(waterC, rippleC, line.mul(float(0.2).sub(edgeBand.mul(0.12))));
    })();

    // after the light: a tint towards the horizon at grazing angles, and a few hard glints on the sun's path
    this.light = (lit: N) => {
      const toEye = normalize(cameraPosition.sub(positionWorld)).toVar();
      const grazing = pow(clamp(toEye.y, 0.0, 1.0).oneMinus(), 3.0);
      const horizonC = asWritten ? horizon : pow(horizon, vec3(2.2));
      let out: N = mix(lit, horizonC.mul(0.85), grazing.mul(0.45));
      if (full) {
        const mirrored = vec3(toEye.x.negate(), toEye.y, toEye.z.negate());
        const sparkle = wNoise(wp.mul(2.6).add(vec2(17.0, time.mul(0.6)))).toVar();
        const toSun = dot(mirrored, sunDir).add(sparkle.sub(0.5).mul(0.1));
        out = out.add(
          vec3(1.0, 0.96, 0.86)
            .mul(glint)
            .mul(sunLight)
            .mul(smoothstep(0.962, 0.978, toSun))
            .mul(step(0.9, sparkle)),
        );
      }
      return out;
    };
  }

  // three's NodeMaterial calls this override with the lit colour, before fog and the output conversion
  // fallow-ignore-next-line unused-class-member
  setupOutput(builder: NodeBuilder, outputNode: N) {
    return super.setupOutput(builder, vec4(this.light(outputNode.rgb), outputNode.a));
  }
}
