import{$ as e,C as t,Ct as n,Dt as r,I as i,J as a,L as o,Tt as s,Y as c,Z as l,bt as u,gt as d,k as f,l as p,n as m,t as h,v as g,w as _,wt as v,xt as y,yt as b,z as x}from"./DoC80k1O.js";
/**
* @file
* @license @lucide/svelte v1.79.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var S={xmlns:`http://www.w3.org/2000/svg`,width:24,height:24,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,"stroke-width":2,"stroke-linecap":`round`,"stroke-linejoin":`round`},C=(...e)=>{
/**
* @file
* @license @lucide/svelte v1.79.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
let t=new Set;for(let n of e)if(typeof n==`string`)for(let e of n.split(/\s+/))e&&t.add(e);return[...t].join(` `)};
/**
* @file
* @license @lucide/svelte v1.79.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
function w(e){return e!=null}function T(e,t={}){let n=t.attributeNames??{},r=e=>n[e]??e,i=e.size??e.width??S.width,a=e.size??e.height??S.height,o=e.aliases?.filter(e=>typeof e==`string`&&e.trim()!==``).map(e=>`lucide-${e}`)??[],s=[...e.name?[`lucide-${e.name}`]:[],...o],c=t.className?.split(` `).filter(Boolean)??[],l=t.includeDefaultClasses===!1?C(...c):C(`lucide`,...s,...c),u=t.strokeWidth??S[`stroke-width`];if(t.absoluteStrokeWidth){let n=Number(u)*Number(e.size??e.width??S.width)/Number(t.size??t.width??S.width);Number.isFinite(n)&&(u=n)}return[`svg`,{...Object.entries(S).reduce((e,[t,n])=>(e[r(t)]=n,e),{}),...`color`in t&&t.color&&{[r(`stroke`)]:t.color},...`size`in t&&w(t.size)&&{[r(`width`)]:t.size,[r(`height`)]:t.size},...`width`in t&&w(t.width)&&{[r(`width`)]:t.width},...`height`in t&&w(t.height)&&{[r(`height`)]:t.height},[r(`stroke-width`)]:u,...l&&{[r(`class`)]:l},[r(`viewBox`)]:`0 0 ${i} ${a}`,...t.hasA11yProp===!1?{[r(`aria-hidden`)]:`true`}:{},...`attributes`in t&&t.attributes},e.node.map(e=>{let[n,i,a]=e,o=t.nonScalingStroke?{[r(`vector-effect`)]:`non-scaling-stroke`,...i}:i;return a?[n,o,a]:[n,o]})]}
/**
* @file
* @license @lucide/svelte v1.79.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var E=e=>{if(typeof e!=`object`||!e)return!1;for(let t in e)if(Object.prototype.hasOwnProperty.call(e,t)&&(t.startsWith(`aria-`)||t===`role`||t===`title`)&&e[t]!=null)return!0;return!1},D=Symbol(`lucide-context`),O=()=>b(D),k=new Set([`$$slots`,`$$events`,`$$legacy`,`color`,`size`,`width`,`height`,`strokeWidth`,`absoluteStrokeWidth`,`nonScalingStroke`,`iconNode`,`icon`,`class`,`children`]),A=x(`<svg><!><!></svg>`)
/**
* @file
* @license @lucide/svelte v1.79.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
;function j(b,x){y(x,!0);let S=O()??{},w=h(x,`color`,19,()=>S.color??`currentColor`),D=h(x,`size`,19,()=>S.size??24),j=h(x,`width`,19,D),M=h(x,`height`,19,D),N=h(x,`strokeWidth`,19,()=>S.strokeWidth??2),P=h(x,`absoluteStrokeWidth`,19,()=>S.absoluteStrokeWidth??!1),F=h(x,`nonScalingStroke`,19,()=>S.nonScalingStroke??!1),I=h(x,`iconNode`,19,()=>[]),L=h(x,`icon`,19,()=>({node:I(),aliases:[],size:24})),R=m(x,k),z=d(()=>!!x.children||E(R)),B=d(()=>T(L(),{color:w(),width:j(),height:M(),strokeWidth:N(),absoluteStrokeWidth:P(),nonScalingStroke:F(),className:C(`lucide-icon`,S.class),hasA11yProp:e(z),attributes:R})),V=d(()=>s(e(B),3)),H=d(()=>e(V)[1]),U=d(()=>n(e(V)[2],()=>[],!0)),W=d(()=>({...e(H),class:[...e(H).class.split(` `),x.class]}));var G=A();p(G,()=>({...e(W)}));var K=a(G);t(K,17,()=>e(U),_,(t,n)=>{var r=d(()=>s(e(n),2));let a=()=>e(r)[0],l=()=>e(r)[1];var u=o(),f=c(u);g(f,a,!0,(e,t)=>{p(e,()=>({...l()}))}),i(t,u)});var q=l(K);f(q,()=>x.children??v),r(G),i(b,G),u()}export{j as t};