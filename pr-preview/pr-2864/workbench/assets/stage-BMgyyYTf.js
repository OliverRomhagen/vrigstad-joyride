import{Bi as e,Dn as t,Ft as n,G as r,K as i,Ut as a,Vi as o,W as s,ai as c,hi as l,oi as u,qn as d,ri as f,wt as p}from"./paint-flakes-IALTCksw.js";var m={clear:{threshold:.75,softness:.07,cluster:.34,opacity:.92,sunDim:.3},scattered:{threshold:.66,softness:.08,cluster:.3,opacity:.95,sunDim:.38},partly:{threshold:.57,softness:.09,cluster:.26,opacity:.97,sunDim:.42},mostly:{threshold:.47,softness:.1,cluster:.22,opacity:.98,sunDim:.5}};Object.keys(m);var h={OFF:`off`},g=1800,_=1600,v=256,y=1024,b=.07,x=16e3,ee=1/420,te=1.6,S={LOW:`low`,HIGH:`high`},ne={cover:`partly`,seed:1,windFromDeg:250,windSpeedMps:7,softness:1,quality:S.HIGH};function C(e,t=!1){let n={...ne,quality:t?S.LOW:S.HIGH},r=e.get(`clouds`);(r===h.OFF||r&&r in m)&&(n.cover=r);let i=Number(e.get(`cloudSeed`));e.has(`cloudSeed`)&&Number.isInteger(i)&&(n.seed=i);let[a,o]=(e.get(`wind`)??``).split(`,`).map(Number);Number.isFinite(a)&&e.has(`wind`)&&(n.windFromDeg=(a%360+360)%360),Number.isFinite(o)&&o>=0&&(n.windSpeedMps=Math.min(o,40));let s=Number(e.get(`cloudSoft`));e.has(`cloudSoft`)&&s>0&&(n.softness=Math.min(Math.max(s,.3),3));let c=e.get(`cloudQuality`);return(c===S.LOW||c===S.HIGH)&&(n.quality=c),n}var w=e=>e-Math.floor(e),T=(e,t)=>e-t*Math.floor(e/t);function E(e,t,n){e=T(e,v),t=T(t,v),n=T(n,v);let r=w(e*.1031),i=w(t*.1031),a=w(n*.1031),o=r*a+i*i+a*r+(r+i+a)*31.32;return r+=o,i+=o,a+=o,w((r+i)*a)}function D(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=Math.floor(n),o=e-r,s=t-i,c=n-a,l=o*o*(3-2*o),u=s*s*(3-2*s),d=c*c*(3-2*c),f=(e,t,n)=>e+(t-e)*n,p=(e,t,n)=>E(r+e,i+t,a+n);return f(f(f(p(0,0,0),p(1,0,0),l),f(p(0,1,0),p(1,1,0),l),u),f(f(p(0,0,1),p(1,0,1),l),f(p(0,1,1),p(1,1,1),l),u),d)}function O(e,t,n,r){let i=0,a=.5,o=0;for(let s=0;s<r;s++)i+=a*D(e,t,n),o+=a,a*=.5,e=e*2+17,t=t*2+31,n=n*2+7;return i/o}function re(e,t,n,r){let i=0,a=.5,o=0;for(let s=0;s<r;s++)i+=a*Math.abs(2*D(e,t,n)-1),o+=a,a*=.5,e=e*2+17,t=t*2+31,n=n*2+7;return i/o}function k(e){return[Math.floor(E(e,11,3)*v),Math.floor(E(e,5,29)*v)]}function A(e,t,n=[0,0]){let r=(e.windFromDeg+180)*Math.PI/180,i=e.windSpeedMps*t;return n[0]=T(Math.sin(r)*i/_,y),n[1]=T(-Math.cos(r)*i/_,y),n}var j=e=>T(e*ee,y),M=5,N=e=>e===S.HIGH?M:3,P={base:0,cluster:0,detail:0,qx:0,qz:0};function ie(e,t,n,r,i,a,o=M,s={base:0,cluster:0,detail:0,qx:0,qz:0}){let c=e/_-n+a[0],l=t/_-r+a[1],u=c+(O(c*.5+5,l*.5+1,i,2)-.5)*1.6,d=l+(O(c*.5+83,l*.5+47,i,2)-.5)*1.6,f=D(c*.25+40,l*.25+9,i*.5),p=O(u,d,i,3),m=re(u*4+3,d*4+11,i*2,o-2);return s.base=p,s.cluster=f,s.detail=m,s.qx=u,s.qz=d,s}var F=.85;function ae(e,t,n,r,i=1){let a=I(r.threshold-.12,r.threshold+.12,e+(t-.5)*r.cluster),o=a-(1-a)*n*F;return I(0,r.softness*i*2,o)*r.opacity}var I=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)};function L(e,t,n,r,i,a,o,s,c=A(e,s),l=k(e.seed)){if(e.cover===h.OFF||a<=.02)return 0;let u=(g-n)/(a+b);if(u<=0)return 0;let d=ie(t+i*u,r+o*u,c[0],c[1],j(s),l,N(e.quality),P),f=Math.min(1,Math.max(0,(a-.012)/(.13-.012))),p=Math.exp(-u/x)*f*f*(3-2*f);return ae(d.base,d.cluster,d.detail,m[e.cover],e.softness)/m[e.cover].opacity*p}function R(e,t,n,r){return n>0?e+(t-e)*(1-Math.exp(-r/n)):t}function z(e,t,n,r,i,a,o=1){let s=n-r/2,c=e*Math.sin(s)-t*Math.cos(s),l=(e*Math.cos(s)+t*Math.sin(s)-r*a)*o;return Math.atan((l+i*r)/c)}var B=1,V=3,H=.25,U=.4,W=(e,t,n)=>Math.min(1,Math.max(0,(e-t)/(n-t)));function G(e,t,n){return W(Math.abs(e),B,V)*(n?1:W(Math.abs(t),H,U))}var K={STAR_CELLS:120 .toFixed(1),STAR_SHARE:.9878.toFixed(4),STAR_SPREAD:.8.toFixed(2),STAR_RADIUS:6e-4.toFixed(5),STAR_EDGE:.3.toFixed(2),STAR_MARGIN:(.3/120).toFixed(5),MOON_RADIUS:.011.toFixed(4),MOON_NEAR_COS:Math.cos(.0165).toFixed(6),NIGHT_CLOUD_DIM:.88.toFixed(2)},q=(0,String.raw)`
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
}`,oe=class{mesh;uniforms;defines;sunFactor=1;cfg;sunDir;wind=[0,0];seed;shade=-1;timeS=0;constructor({top:n,horizon:r,sunColour:a,sunDir:s,clouds:c,radius:d=3e3,night:f=!1}){this.cfg={...c},this.seed=k(c.seed),this.sunDir=s;let p=c.cover!==h.OFF,v=m[p?c.cover:`partly`],y=new u({side:1,depthWrite:!1,fog:!1,defines:{CLOUDS:+!!p,SHADE:+(c.quality===S.HIGH),OCTAVES:N(c.quality),ALTITUDE:g.toFixed(1),SCALE:_.toFixed(1),FADE:x.toFixed(1),CURVE:b.toFixed(3),EROSION:F.toFixed(3),NIGHT:+!!f,...K},uniforms:{top:{value:i(n)},hor:{value:i(r)},sunC:{value:i(a)},sunDir:{value:s},camPos:{value:new o},wind:{value:new e},seed:{value:new e(...this.seed)},evolve:{value:0},threshold:{value:v.threshold},softness:{value:v.softness*c.softness},cluster:{value:v.cluster},opacity:{value:v.opacity},moonDir:{value:new o(0,-1,0)},realSun:{value:new o(0,1,0)},glowDir:{value:new o(0,1,0)},night:{value:0},glowShare:{value:1}},vertexShader:`varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:q});this.uniforms=y.uniforms,this.defines=y.defines,this.mesh=new t(new l(d,32,16),y),this.mesh.renderOrder=-1,this.mesh.frustumCulled=!1}update(e,t,n){if(this.mesh.position.copy(e),this.timeS=t,this.cfg.cover===h.OFF)return;let r=this.uniforms;r.camPos.value.copy(e),A(this.cfg,t,this.wind),r.wind.value.set(this.wind[0],this.wind[1]),r.evolve.value=j(t);let i=this.sunDir,a=L(this.cfg,e.x,e.y,e.z,i.x,i.y,i.z,t,this.wind,this.seed);this.shade=this.shade<0?a:R(this.shade,a,te,n),this.sunFactor=1-m[this.cfg.cover].sunDim*this.shade}get sunShade(){return Math.max(0,this.shade)}state(){let{cover:e,seed:t,windFromDeg:n,windSpeedMps:r,quality:i}=this.cfg;return{cover:e,seed:t,windFromDeg:n,windSpeedMps:r,quality:i,timeS:this.timeS,sunShade:this.sunShade,sunFactor:this.sunFactor}}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}},J=2048,Y=140/J,se=-.3*Y/520,ce=1.5*Y;function le(e,t,n,r,i,a){let o=50/(Math.hypot(t-i,n-a)||1);return e.x=t+(t-i)*o,e.y=r,e.z=n+(n-a)*o,e}function ue(e,t,n,r,i,a){let o=r.z,s=-r.x,c=Math.hypot(o,s)||1;o/=c,s/=c;let l=r.y*s,u=r.z*o-r.x*s,d=-r.y*o,f=t.x,p=t.y,m=t.z,h=n.x-f,g=n.y-p,_=n.z-m,v=Math.round((h*o+_*s)/i)*i,y=Math.round((h*l+g*u+_*d)/a)*a,b=h*r.x+g*r.y+_*r.z;return e.x=f+o*v+l*y+r.x*b,e.y=p+u*y+r.y*b,e.z=m+s*v+d*y+r.z*b,e}var X=14083302,de=7e-4,fe=70,Z=new o(-.55,.75,.37).normalize(),Q=2,pe=1.5,me=2;function he(e,t){return Math.min(t||1,e?pe:Q)}function ge(e){return e<me}function _e(e,t){e.setPixelRatio(t),e.shadowMap.enabled=!0,e.shadowMap.type=1,e.outputColorSpace=f,e.toneMapping=4,e.toneMappingExposure=1}function $(e){let t=new a(16777215,r(10134922),.62*s),n=new p(r(16774365),.95*s);return n.castShadow=!0,n.shadow.mapSize.set(J,J),Object.assign(n.shadow.camera,{left:-e,right:e,top:e,bottom:-e}),n.shadow.bias=-6e-4,n.shadow.normalBias=e/J,n.shadow.radius=1.25,{hemi:t,sun:n}}function ve(e,t){let r=new c;r.matrixAutoUpdate=!1,r.background=i(X),r.fog=new n(X,de);let a=new d(58,1,.8,4200),{hemi:o,sun:s}=$(fe);r.add(o);let l=new oe({top:6264777,horizon:X,sunColour:16773584,sunDir:Z,clouds:C(new URLSearchParams(t),e),night:!0}),u=l.mesh;return r.add(u),Object.assign(s.shadow.camera,{near:50,far:570}),Object.assign(s.shadow,{bias:se,normalBias:ce}),r.add(s,s.target),{scene:r,camera:a,hemi:o,sun:s,skyDome:l}}export{_e as a,ue as c,he as i,G as l,ve as n,ge as o,$ as r,le as s,Z as t,z as u};