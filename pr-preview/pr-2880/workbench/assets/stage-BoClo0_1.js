import{Bi as e,C as t,Dn as n,Ft as r,T as i,Ut as a,Vi as o,ai as s,hi as c,oi as l,qn as u,ri as d,w as f,wt as p}from"./paint-flakes-BUfXdptU.js";function m(e,t,n,r){return n>0?e+(t-e)*(1-Math.exp(-r/n)):t}function h(e,t,n,r,i,a,o=1){let s=n-r/2,c=e*Math.sin(s)-t*Math.cos(s),l=(e*Math.cos(s)+t*Math.sin(s)-r*a)*o;return Math.atan((l+i*r)/c)}var g={clear:{threshold:.75,softness:.07,cluster:.34,opacity:.92,sunDim:.3},scattered:{threshold:.66,softness:.08,cluster:.3,opacity:.95,sunDim:.38},partly:{threshold:.57,softness:.09,cluster:.26,opacity:.97,sunDim:.42},mostly:{threshold:.47,softness:.1,cluster:.22,opacity:.98,sunDim:.5}};Object.keys(g);var _={OFF:`off`},v=1800,y=1600,b=256,x=1024,S=.07,C=16e3,ee=1/420,w=1.6,T={LOW:`low`,HIGH:`high`},te={cover:`partly`,seed:1,windFromDeg:250,windSpeedMps:7,softness:1,quality:T.HIGH};function E(e,t=!1){let n={...te,quality:t?T.LOW:T.HIGH},r=e.get(`clouds`);(r===_.OFF||r&&r in g)&&(n.cover=r);let i=Number(e.get(`cloudSeed`));e.has(`cloudSeed`)&&Number.isInteger(i)&&(n.seed=i);let[a,o]=(e.get(`wind`)??``).split(`,`).map(Number);Number.isFinite(a)&&e.has(`wind`)&&(n.windFromDeg=(a%360+360)%360),Number.isFinite(o)&&o>=0&&(n.windSpeedMps=Math.min(o,40));let s=Number(e.get(`cloudSoft`));e.has(`cloudSoft`)&&s>0&&(n.softness=Math.min(Math.max(s,.3),3));let c=e.get(`cloudQuality`);return(c===T.LOW||c===T.HIGH)&&(n.quality=c),n}var D=e=>e-Math.floor(e),O=(e,t)=>e-t*Math.floor(e/t);function k(e,t,n){e=O(e,b),t=O(t,b),n=O(n,b);let r=D(e*.1031),i=D(t*.1031),a=D(n*.1031),o=r*a+i*i+a*r+(r+i+a)*31.32;return r+=o,i+=o,a+=o,D((r+i)*a)}function A(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=Math.floor(n),o=e-r,s=t-i,c=n-a,l=o*o*(3-2*o),u=s*s*(3-2*s),d=c*c*(3-2*c),f=(e,t,n)=>e+(t-e)*n,p=(e,t,n)=>k(r+e,i+t,a+n);return f(f(f(p(0,0,0),p(1,0,0),l),f(p(0,1,0),p(1,1,0),l),u),f(f(p(0,0,1),p(1,0,1),l),f(p(0,1,1),p(1,1,1),l),u),d)}function j(e,t,n,r){let i=0,a=.5,o=0;for(let s=0;s<r;s++)i+=a*A(e,t,n),o+=a,a*=.5,e=e*2+17,t=t*2+31,n=n*2+7;return i/o}function M(e,t,n,r){let i=0,a=.5,o=0;for(let s=0;s<r;s++)i+=a*Math.abs(2*A(e,t,n)-1),o+=a,a*=.5,e=e*2+17,t=t*2+31,n=n*2+7;return i/o}function N(e){return[Math.floor(k(e,11,3)*b),Math.floor(k(e,5,29)*b)]}function P(e,t,n=[0,0]){let r=(e.windFromDeg+180)*Math.PI/180,i=e.windSpeedMps*t;return n[0]=O(Math.sin(r)*i/y,x),n[1]=O(-Math.cos(r)*i/y,x),n}var F=e=>O(e*ee,x),I=5,L=e=>e===T.HIGH?I:3,R={base:0,cluster:0,detail:0,qx:0,qz:0};function ne(e,t,n,r,i,a,o=I,s={base:0,cluster:0,detail:0,qx:0,qz:0}){let c=e/y-n+a[0],l=t/y-r+a[1],u=c+(j(c*.5+5,l*.5+1,i,2)-.5)*1.6,d=l+(j(c*.5+83,l*.5+47,i,2)-.5)*1.6,f=A(c*.25+40,l*.25+9,i*.5),p=j(u,d,i,3),m=M(u*4+3,d*4+11,i*2,o-2);return s.base=p,s.cluster=f,s.detail=m,s.qx=u,s.qz=d,s}var z=.85;function B(e,t,n,r,i=1){let a=V(r.threshold-.12,r.threshold+.12,e+(t-.5)*r.cluster),o=a-(1-a)*n*z;return V(0,r.softness*i*2,o)*r.opacity}var V=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)};function H(e,t,n,r,i,a,o,s,c=P(e,s),l=N(e.seed)){if(e.cover===_.OFF||a<=.02)return 0;let u=(v-n)/(a+S);if(u<=0)return 0;let d=ne(t+i*u,r+o*u,c[0],c[1],F(s),l,L(e.quality),R),f=Math.min(1,Math.max(0,(a-.012)/(.13-.012))),p=Math.exp(-u/C)*f*f*(3-2*f);return B(d.base,d.cluster,d.detail,g[e.cover],e.softness)/g[e.cover].opacity*p}var U={STAR_CELLS:120 .toFixed(1),STAR_SHARE:.9878.toFixed(4),STAR_SPREAD:.8.toFixed(2),STAR_RADIUS:6e-4.toFixed(5),STAR_EDGE:.3.toFixed(2),STAR_MARGIN:(.3/120).toFixed(5),MOON_RADIUS:.011.toFixed(4),MOON_NEAR_COS:Math.cos(.0165).toFixed(6),NIGHT_CLOUD_DIM:.88.toFixed(2)},W=(0,String.raw)`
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
}`,G=class{mesh;uniforms;defines;sunFactor=1;cfg;sunDir;wind=[0,0];seed;shade=-1;timeS=0;constructor({top:t,horizon:r,sunColour:a,sunDir:s,clouds:u,radius:d=3e3,night:f=!1}){this.cfg={...u},this.seed=N(u.seed),this.sunDir=s;let p=u.cover!==_.OFF,m=g[p?u.cover:`partly`],h=new l({side:1,depthWrite:!1,fog:!1,defines:{CLOUDS:+!!p,SHADE:+(u.quality===T.HIGH),OCTAVES:L(u.quality),ALTITUDE:v.toFixed(1),SCALE:y.toFixed(1),FADE:C.toFixed(1),CURVE:S.toFixed(3),EROSION:z.toFixed(3),NIGHT:+!!f,...U},uniforms:{top:{value:i(t)},hor:{value:i(r)},sunC:{value:i(a)},sunDir:{value:s},camPos:{value:new o},wind:{value:new e},seed:{value:new e(...this.seed)},evolve:{value:0},threshold:{value:m.threshold},softness:{value:m.softness*u.softness},cluster:{value:m.cluster},opacity:{value:m.opacity},moonDir:{value:new o(0,-1,0)},realSun:{value:new o(0,1,0)},glowDir:{value:new o(0,1,0)},night:{value:0},glowShare:{value:1}},vertexShader:`varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:W});this.uniforms=h.uniforms,this.defines=h.defines,this.mesh=new n(new c(d,32,16),h),this.mesh.renderOrder=-1,this.mesh.frustumCulled=!1}update(e,t,n){if(this.mesh.position.copy(e),this.timeS=t,this.cfg.cover===_.OFF)return;let r=this.uniforms;r.camPos.value.copy(e),P(this.cfg,t,this.wind),r.wind.value.set(this.wind[0],this.wind[1]),r.evolve.value=F(t);let i=this.sunDir,a=H(this.cfg,e.x,e.y,e.z,i.x,i.y,i.z,t,this.wind,this.seed);this.shade=this.shade<0?a:m(this.shade,a,w,n),this.sunFactor=1-g[this.cfg.cover].sunDim*this.shade}get sunShade(){return Math.max(0,this.shade)}state(){let{cover:e,seed:t,windFromDeg:n,windSpeedMps:r,quality:i}=this.cfg;return{cover:e,seed:t,windFromDeg:n,windSpeedMps:r,quality:i,timeS:this.timeS,sunShade:this.sunShade,sunFactor:this.sunFactor}}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}},K=2048,q=140/K,J=-.3*q/520,Y=1.5*q;function X(e,t,n,r,i,a){let o=50/(Math.hypot(t-i,n-a)||1);return e.x=t+(t-i)*o,e.y=r,e.z=n+(n-a)*o,e}function re(e,t,n,r,i,a){let o=r.z,s=-r.x,c=Math.hypot(o,s)||1;o/=c,s/=c;let l=r.y*s,u=r.z*o-r.x*s,d=-r.y*o,f=t.x,p=t.y,m=t.z,h=n.x-f,g=n.y-p,_=n.z-m,v=Math.round((h*o+_*s)/i)*i,y=Math.round((h*l+g*u+_*d)/a)*a,b=h*r.x+g*r.y+_*r.z;return e.x=f+o*v+l*y+r.x*b,e.y=p+u*y+r.y*b,e.z=m+s*v+d*y+r.z*b,e}var Z=14083302,ie=7e-4,ae=70,Q=new o(-.55,.75,.37).normalize(),oe=2,se=1.5,ce=2;function le(e,t){return Math.min(t||1,e?se:oe)}function ue(e){return e<ce}function de(e,t){e.setPixelRatio(t),e.shadowMap.enabled=!0,e.shadowMap.type=1,e.outputColorSpace=d,e.toneMapping=4,e.toneMappingExposure=1}function $(e){let n=new a(16777215,f(10134922),.62*t),r=new p(f(16774365),.95*t);return r.castShadow=!0,r.shadow.mapSize.set(K,K),Object.assign(r.shadow.camera,{left:-e,right:e,top:e,bottom:-e}),r.shadow.bias=-6e-4,r.shadow.normalBias=e/K,r.shadow.radius=1.25,{hemi:n,sun:r}}function fe(e,t){let n=new s;n.matrixAutoUpdate=!1,n.background=i(Z),n.fog=new r(Z,ie);let a=new u(58,1,.8,4200),{hemi:o,sun:c}=$(ae);n.add(o);let l=new G({top:6264777,horizon:Z,sunColour:16773584,sunDir:Q,clouds:E(new URLSearchParams(t),e),night:!0}),d=l.mesh;return n.add(d),Object.assign(c.shadow.camera,{near:50,far:570}),Object.assign(c.shadow,{bias:J,normalBias:Y}),n.add(c,c.target),{scene:n,camera:a,hemi:o,sun:c,skyDome:l}}export{de as a,re as c,le as i,h as l,fe as n,ue as o,$ as r,X as s,Q as t};