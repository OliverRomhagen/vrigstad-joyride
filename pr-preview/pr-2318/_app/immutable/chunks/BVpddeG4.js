import{_ as e}from"./NX9gEIxU.js";import{f as t}from"./BnatBny1.js";import{Group as n,Material as r,Mesh as i,MeshStandardMaterial as a,MeshToonMaterial as o}from"./VR814sSY.js";var s={SWING_RAD:1.2,REST:.3,SHEEN:.18},c=e=>Number.isInteger(e)?e.toFixed(1):String(e),l=`
{
  float pearlEdge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  float pearlAngle = (pearlEdge - ${c(s.REST)}) * ${c(s.SWING_RAD)} * 2.0;
  vec3 pearlAxis = vec3(0.57735);
  vec3 pearlFrom = material.diffuseColor;
  vec3 pearlTo = pearlFrom * cos(pearlAngle) + cross(pearlAxis, pearlFrom) * sin(pearlAngle) + pearlAxis * dot(pearlAxis, pearlFrom) * (1.0 - cos(pearlAngle));
  pearlTo = clamp(mix(pearlTo, vec3(1.0), pearlEdge * pearlEdge * ${c(s.SHEEN)}), 0.0, 1.0);
  material.diffuseColor = pearlTo;
#ifdef STANDARD
  material.diffuseContribution = pearlTo * ( 1.0 - metalnessFactor );
#endif
}
#include <lights_fragment_begin>`,u=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <lights_fragment_begin>`,l)},d=()=>`paint-pearl`,f=e=>e.onBeforeCompile===u;function p(e,t){f(e)!==t&&(e.onBeforeCompile=t?u:r.prototype.onBeforeCompile,e.customProgramCacheKey=t?d:r.prototype.customProgramCacheKey,e.needsUpdate=!0)}var m={metalness:.35,roughness:.32},h={CELLS_PER_M:90,TILT:.6,GLINT_SHARPNESS:600,GLINT_STRENGTH:.2,GLINT_TINT:.9,SUNLIT_FADE:.15},g=e=>Number.isInteger(e)?e.toFixed(1):String(e),_=`
varying vec3 vFlakeAt;`,v=`
varying vec3 vFlakeAt;
vec3 flakeHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}`,y=e=>`#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
{
  vec3 tilt = flakeHash(floor(vFlakeAt * ${g(h.CELLS_PER_M)})) * 2.0 - 1.0;
  vec3 flake = normalize(normal + tilt * ${g(h.TILT)});
  vec3 halfway = normalize(directLight.direction + normalize(vViewPosition));
  float facing = smoothstep(0.0, ${g(h.SUNLIT_FADE)}, dot(normal, directLight.direction));
  vec3 glint = mix(vec3(1.0), diffuseColor.rgb / max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b), ${g(h.GLINT_TINT)}); // warm in the paint's own hue, as real flakes are
  ${e} += glint * directLight.color * facing * ${g(h.GLINT_STRENGTH)} * pow(max(dot(flake, halfway), 0.0), ${g(h.GLINT_SHARPNESS)});
}
#endif`,b=e=>t=>{t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>${_}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vFlakeAt = position;`),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>${v}`).replace(`#include <lights_fragment_begin>`,e)},x=b(y(`reflectedLight.directSpecular`)),S=b(y(`totalEmissiveRadiance`)),C=()=>`paint-flakes`,w=e=>e.onBeforeCompile===x||e.onBeforeCompile===S;function T(e,t){if(w(e)===t)return;let n=e instanceof o?S:x;e.onBeforeCompile=t?n:r.prototype.onBeforeCompile,e.customProgramCacheKey=t?C:r.prototype.customProgramCacheKey,e.needsUpdate=!0}var E=[[`flakes`,e=>T(e,!0)],[`pearl`,e=>p(e,!0)]],D=class{g;kept=new Map;standInWarm=!1;constructor(e){this.g=e}warm(o,s){let c=[],l=[];s.traverse(e=>{if(e instanceof i&&t(e.name))for(let t of[e.material].flat()){if(!(t instanceof a)||t.onBeforeCompile!==r.prototype.onBeforeCompile&&!w(t)&&!f(t))continue;let{attributes:n}=e.geometry,o=[t.map,t.normalMap,t.roughnessMap,t.metalnessMap,t.aoMap,t.emissiveMap,t.alphaMap,t.bumpMap,t.lightMap],s=[t.type,t.vertexColors,t.alphaTest>0,t.flatShading,t.transparent,t.side,...o.map(Boolean),n.color?.itemSize??0,!!n.uv,!!n.tangent].join();for(let[n,r]of E){let a=s+n;if(this.kept.has(a))continue;let o=t.clone();r(o),this.kept.set(a,o),l.push(a),c.push(new i(e.geometry,o))}}});let u=!this.standInWarm;if(u)for(let{paint:t,metallic:n}of e)n&&c.push(new i(this.g.standInGeo(o,t),this.g.standInMat(t)));if(this.standInWarm=!0,!c.length)return;let d=new n;d.add(...c);let p=e=>{console.warn(`Paint flakes: warm-up failed`,e);for(let e of l)this.kept.delete(e);u&&(this.standInWarm=!1)};try{this.g.renderer.compileAsync(d,this.g.camera,this.g.scene).catch(p)}catch(e){p(e)}}};export{T as a,w as i,D as n,f as o,m as r,p as s,h as t};