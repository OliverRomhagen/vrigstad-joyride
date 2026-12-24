import"./BNgsF78X.js";import"./Dj31AgpS.js";import{Material as e,MeshToonMaterial as t}from"./CeVBJVoU.js";var n=`toonInk`,r=1053980,i=`inkEdge`,a={SWING_RAD:1.2,REST:.3,SHEEN:.18},o=e=>Number.isInteger(e)?e.toFixed(1):String(e);`${o(a.REST)}${o(a.SWING_RAD)}${o(a.SHEEN)}`;var s={metalness:.35,roughness:.32},c={CELLS_PER_M:90,TILT:.6,GLINT_SHARPNESS:600,GLINT_STRENGTH:.2,GLINT_TINT:.9,SUNLIT_FADE:.15},l=e=>Number.isInteger(e)?e.toFixed(1):String(e),u=`
varying vec3 vFlakeAt;`,d=`
varying vec3 vFlakeAt;
vec3 flakeHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}`,f=e=>`#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
{
  vec3 tilt = flakeHash(floor(vFlakeAt * ${l(c.CELLS_PER_M)})) * 2.0 - 1.0;
  vec3 flake = normalize(normal + tilt * ${l(c.TILT)});
  vec3 halfway = normalize(directLight.direction + normalize(vViewPosition));
  float facing = smoothstep(0.0, ${l(c.SUNLIT_FADE)}, dot(normal, directLight.direction));
  vec3 glint = mix(vec3(1.0), diffuseColor.rgb / max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b), ${l(c.GLINT_TINT)}); // warm in the paint's own hue, as real flakes are
  ${e} += glint * directLight.color * facing * ${l(c.GLINT_STRENGTH)} * pow(max(dot(flake, halfway), 0.0), ${l(c.GLINT_SHARPNESS)});
}
#endif`,p=e=>t=>{t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>${u}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vFlakeAt = position;`),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>${d}`).replace(`#include <lights_fragment_begin>`,e)},m=p(f(`reflectedLight.directSpecular`)),h=p(f(`totalEmissiveRadiance`)),g=()=>`paint-flakes`,_=e=>e.onBeforeCompile===m||e.onBeforeCompile===h;function v(n,r){if(_(n)===r)return;let i=n instanceof t?h:m;n.onBeforeCompile=r?i:e.prototype.onBeforeCompile,n.customProgramCacheKey=r?g:e.prototype.customProgramCacheKey,n.needsUpdate=!0}export{n as a,i,v as n,r,s as t};