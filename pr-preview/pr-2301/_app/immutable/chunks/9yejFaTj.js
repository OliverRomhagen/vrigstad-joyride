import{n as e}from"./C75jZgoC.js";import{Mesh as t,ShaderMaterial as n,SphereGeometry as r,Vector2 as i,Vector3 as a}from"./VR814sSY.js";import{i as o}from"./2A5ME9a6.js";var s={clear:{threshold:.75,softness:.07,cluster:.34,opacity:.92,sunDim:.3},scattered:{threshold:.66,softness:.08,cluster:.3,opacity:.95,sunDim:.38},partly:{threshold:.57,softness:.09,cluster:.26,opacity:.97,sunDim:.42},mostly:{threshold:.47,softness:.1,cluster:.22,opacity:.98,sunDim:.5}},c=Object.keys(s),l={OFF:`off`},u=1800,d=1600,f=256,p=1024,m=.07,h=16e3,g=1/420,_=1.6,v={LOW:`low`,HIGH:`high`},y={cover:`partly`,seed:1,windFromDeg:250,windSpeedMps:7,softness:1,quality:v.HIGH};function b(e,t=!1){let n={...y,quality:t?v.LOW:v.HIGH},r=e.get(`clouds`);(r===l.OFF||r&&r in s)&&(n.cover=r);let i=Number(e.get(`cloudSeed`));e.has(`cloudSeed`)&&Number.isInteger(i)&&(n.seed=i);let[a,o]=(e.get(`wind`)??``).split(`,`).map(Number);Number.isFinite(a)&&e.has(`wind`)&&(n.windFromDeg=(a%360+360)%360),Number.isFinite(o)&&o>=0&&(n.windSpeedMps=Math.min(o,40));let c=Number(e.get(`cloudSoft`));e.has(`cloudSoft`)&&c>0&&(n.softness=Math.min(Math.max(c,.3),3));let u=e.get(`cloudQuality`);return(u===v.LOW||u===v.HIGH)&&(n.quality=u),n}var x=e=>e-Math.floor(e),S=(e,t)=>e-t*Math.floor(e/t);function C(e,t,n){e=S(e,f),t=S(t,f),n=S(n,f);let r=x(e*.1031),i=x(t*.1031),a=x(n*.1031),o=r*a+i*i+a*r+(r+i+a)*31.32;return r+=o,i+=o,a+=o,x((r+i)*a)}function w(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=Math.floor(n),o=e-r,s=t-i,c=n-a,l=o*o*(3-2*o),u=s*s*(3-2*s),d=c*c*(3-2*c),f=(e,t,n)=>e+(t-e)*n,p=(e,t,n)=>C(r+e,i+t,a+n);return f(f(f(p(0,0,0),p(1,0,0),l),f(p(0,1,0),p(1,1,0),l),u),f(f(p(0,0,1),p(1,0,1),l),f(p(0,1,1),p(1,1,1),l),u),d)}function T(e,t,n,r){let i=0,a=.5,o=0;for(let s=0;s<r;s++)i+=a*w(e,t,n),o+=a,a*=.5,e=e*2+17,t=t*2+31,n=n*2+7;return i/o}function E(e,t,n,r){let i=0,a=.5,o=0;for(let s=0;s<r;s++)i+=a*Math.abs(2*w(e,t,n)-1),o+=a,a*=.5,e=e*2+17,t=t*2+31,n=n*2+7;return i/o}function D(e){return[Math.floor(C(e,11,3)*f),Math.floor(C(e,5,29)*f)]}function O(e,t,n=[0,0]){let r=(e.windFromDeg+180)*Math.PI/180,i=e.windSpeedMps*t;return n[0]=S(Math.sin(r)*i/d,p),n[1]=S(-Math.cos(r)*i/d,p),n}var k=e=>S(e*g,p),A=5,j=e=>e===v.HIGH?A:3,M={base:0,cluster:0,detail:0,qx:0,qz:0};function N(e,t,n,r,i,a,o=A,s={base:0,cluster:0,detail:0,qx:0,qz:0}){let c=e/d-n+a[0],l=t/d-r+a[1],u=c+(T(c*.5+5,l*.5+1,i,2)-.5)*1.6,f=l+(T(c*.5+83,l*.5+47,i,2)-.5)*1.6,p=w(c*.25+40,l*.25+9,i*.5),m=T(u,f,i,3),h=E(u*4+3,f*4+11,i*2,o-2);return s.base=m,s.cluster=p,s.detail=h,s.qx=u,s.qz=f,s}var P=.85;function F(e,t,n,r,i=1){let a=I(r.threshold-.12,r.threshold+.12,e+(t-.5)*r.cluster),o=a-(1-a)*n*P;return I(0,r.softness*i*2,o)*r.opacity}var I=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)};function L(e,t,n,r,i,a,o,c,d=O(e,c),f=D(e.seed)){if(e.cover===l.OFF||a<=.02)return 0;let p=(u-n)/(a+m);if(p<=0)return 0;let g=N(t+i*p,r+o*p,d[0],d[1],k(c),f,j(e.quality),M),_=Math.min(1,Math.max(0,(a-.012)/(.13-.012))),v=Math.exp(-p/h)*_*_*(3-2*_);return F(g.base,g.cluster,g.detail,s[e.cover],e.softness)/s[e.cover].opacity*v}var R={STAR_CELLS:120 .toFixed(1),STAR_SHARE:.9878.toFixed(4),STAR_SPREAD:.8.toFixed(2),STAR_RADIUS:6e-4.toFixed(5),STAR_EDGE:.3.toFixed(2),STAR_MARGIN:(.3/120).toFixed(5),MOON_RADIUS:.011.toFixed(4),MOON_NEAR_COS:Math.cos(.0165).toFixed(6),NIGHT_CLOUD_DIM:.88.toFixed(2)},z=(0,String.raw)`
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
}`,B=class{mesh;uniforms;defines;sunFactor=1;cfg;sunDir;wind=[0,0];seed;shade=-1;timeS=0;constructor({top:e,horizon:c,sunColour:f,sunDir:p,clouds:g,radius:_=3e3,night:y=!1}){this.cfg={...g},this.seed=D(g.seed),this.sunDir=p;let b=g.cover!==l.OFF,x=s[b?g.cover:`partly`],S=new n({side:1,depthWrite:!1,fog:!1,defines:{CLOUDS:+!!b,SHADE:+(g.quality===v.HIGH),OCTAVES:j(g.quality),ALTITUDE:u.toFixed(1),SCALE:d.toFixed(1),FADE:h.toFixed(1),CURVE:m.toFixed(3),EROSION:P.toFixed(3),NIGHT:+!!y,...R},uniforms:{top:{value:o(e)},hor:{value:o(c)},sunC:{value:o(f)},sunDir:{value:p},camPos:{value:new a},wind:{value:new i},seed:{value:new i(...this.seed)},evolve:{value:0},threshold:{value:x.threshold},softness:{value:x.softness*g.softness},cluster:{value:x.cluster},opacity:{value:x.opacity},moonDir:{value:new a(0,-1,0)},realSun:{value:new a(0,1,0)},glowDir:{value:new a(0,1,0)},night:{value:0},glowShare:{value:1}},vertexShader:`varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:z});this.uniforms=S.uniforms,this.defines=S.defines,this.mesh=new t(new r(_,32,16),S),this.mesh.renderOrder=-1,this.mesh.frustumCulled=!1}update(t,n,r){if(this.mesh.position.copy(t),this.timeS=n,this.cfg.cover===l.OFF)return;let i=this.uniforms;i.camPos.value.copy(t),O(this.cfg,n,this.wind),i.wind.value.set(this.wind[0],this.wind[1]),i.evolve.value=k(n);let a=this.sunDir,o=L(this.cfg,t.x,t.y,t.z,a.x,a.y,a.z,n,this.wind,this.seed);this.shade=this.shade<0?o:e(this.shade,o,_,r),this.sunFactor=1-s[this.cfg.cover].sunDim*this.shade}get sunShade(){return Math.max(0,this.shade)}state(){let{cover:e,seed:t,windFromDeg:n,windSpeedMps:r,quality:i}=this.cfg;return{cover:e,seed:t,windFromDeg:n,windSpeedMps:r,quality:i,timeS:this.timeS,sunShade:this.sunShade,sunFactor:this.sunFactor}}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}};export{l as a,v as i,B as n,b as o,c as r,R as t};