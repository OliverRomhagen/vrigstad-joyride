import{D as e,F as t,K as n,L as r,P as i,S as a,St as o,Y as s,Z as c,bt as l,dt as u,gt as d,ht as f,l as p,mt as m,n as h,q as g,t as _,v,vt as y,x as b,yt as x}from"./DH0ohO0Z.js";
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
var E=e=>{if(typeof e!=`object`||!e)return!1;for(let t in e)if(Object.prototype.hasOwnProperty.call(e,t)&&(t.startsWith(`aria-`)||t===`role`||t===`title`)&&e[t]!=null)return!0;return!1},D=Symbol(`lucide-context`),O=()=>m(D),k=new Set([`$$slots`,`$$events`,`$$legacy`,`color`,`size`,`width`,`height`,`strokeWidth`,`absoluteStrokeWidth`,`nonScalingStroke`,`iconNode`,`icon`,`class`,`children`]),A=r(`<svg><!><!></svg>`)
/**
* @file
* @license @lucide/svelte v1.79.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
;function j(r,m){d(m,!0);let S=O()??{},w=_(m,`color`,19,()=>S.color??`currentColor`),D=_(m,`size`,19,()=>S.size??24),j=_(m,`width`,19,D),M=_(m,`height`,19,D),N=_(m,`strokeWidth`,19,()=>S.strokeWidth??2),P=_(m,`absoluteStrokeWidth`,19,()=>S.absoluteStrokeWidth??!1),F=_(m,`nonScalingStroke`,19,()=>S.nonScalingStroke??!1),I=_(m,`iconNode`,19,()=>[]),L=_(m,`icon`,19,()=>({node:I(),aliases:[],size:24})),R=h(m,k),z=u(()=>!!m.children||E(R)),B=u(()=>T(L(),{color:w(),width:j(),height:M(),strokeWidth:N(),absoluteStrokeWidth:P(),nonScalingStroke:F(),className:C(`lucide-icon`,S.class),hasA11yProp:c(z),attributes:R})),V=u(()=>l(c(B),3)),H=u(()=>c(V)[1]),U=u(()=>y(c(V)[2],()=>[],!0)),W=u(()=>({...c(H),class:[...c(H).class.split(` `),m.class]}));var G=A();p(G,()=>({...c(W)}));var K=n(G);b(K,17,()=>c(U),a,(e,n)=>{var r=u(()=>l(c(n),2));let a=()=>c(r)[0],o=()=>c(r)[1];var s=t(),d=g(s);v(d,a,!0,(e,t)=>{p(e,()=>({...o()}))}),i(e,s)});var q=s(K);e(q,()=>m.children??x),o(G),i(r,G),f()}export{j as t};