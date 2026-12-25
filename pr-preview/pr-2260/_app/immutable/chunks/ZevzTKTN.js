import"./KXpaPRPp.js";import"./Dj31AgpS.js";import{Material as e,MeshToonMaterial as t}from"./CeVBJVoU.js";var n=`toonInk`,r=`inkEdge`,i={SWING_RAD:1.2,REST:.3,SHEEN:.18},a=e=>Number.isInteger(e)?e.toFixed(1):String(e);`${a(i.REST)}${a(i.SWING_RAD)}${a(i.SHEEN)}`;var o={metalness:.35,roughness:.32},s={CELLS_PER_M:90,TILT:.6,GLINT_SHARPNESS:600,GLINT_STRENGTH:.2,GLINT_TINT:.9,SUNLIT_FADE:.15},c=e=>Number.isInteger(e)?e.toFixed(1):String(e),l=`
varying vec3 vFlakeAt;`,u=`
varying vec3 vFlakeAt;
vec3 flakeHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}`,d=e=>`#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
{
  vec3 tilt = flakeHash(floor(vFlakeAt * ${c(s.CELLS_PER_M)})) * 2.0 - 1.0;
  vec3 flake = normalize(normal + tilt * ${c(s.TILT)});
  vec3 halfway = normalize(directLight.direction + normalize(vViewPosition));
  float facing = smoothstep(0.0, ${c(s.SUNLIT_FADE)}, dot(normal, directLight.direction));
  vec3 glint = mix(vec3(1.0), diffuseColor.rgb / max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b), ${c(s.GLINT_TINT)}); // warm in the paint's own hue, as real flakes are
  ${e} += glint * directLight.color * facing * ${c(s.GLINT_STRENGTH)} * pow(max(dot(flake, halfway), 0.0), ${c(s.GLINT_SHARPNESS)});
}
#endif`,f=e=>t=>{t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>${l}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vFlakeAt = position;`),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>${u}`).replace(`#include <lights_fragment_begin>`,e)},p=f(d(`reflectedLight.directSpecular`)),m=f(d(`totalEmissiveRadiance`)),h=()=>`paint-flakes`,g=e=>e.onBeforeCompile===p||e.onBeforeCompile===m;function _(n,r){if(g(n)===r)return;let i=n instanceof t?m:p;n.onBeforeCompile=r?i:e.prototype.onBeforeCompile,n.customProgramCacheKey=r?h:e.prototype.customProgramCacheKey,n.needsUpdate=!0}export{n as i,_ as n,r,o as t};