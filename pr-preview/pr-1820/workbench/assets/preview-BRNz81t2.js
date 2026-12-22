import{$ as e,$n as t,$t as n,A as r,Ai as i,An as a,At as o,B as s,Bi as c,C as l,Ca as u,Ci as d,Cr as f,Ct as p,D as m,Dn as h,Dt as g,E as _,Er as v,Et as y,F as b,Fn as x,Ft as S,G as C,Gi as w,Gt as T,H as E,Hi as D,Hn as O,Ht as k,I as A,It as j,Ji as ee,Jn as te,Jt as ne,K as re,Ki as M,Kn as ie,Kt as N,L as ae,Li as oe,Lt as se,M as ce,Mi as le,Mr as ue,Mt as de,N as fe,Ni as pe,Nr as me,Nt as he,O as ge,Oi as _e,On as P,Or as ve,Ot as ye,P as be,Pi as xe,Pn as F,Pt as Se,Q as Ce,Qi as we,Qn as Te,Qt as I,R as L,Rt as Ee,S as De,Sa as Oe,Si as R,Sn as ke,Sr as Ae,St as je,T as z,Tn as Me,Tt as Ne,U as B,Ut as V,V as Pe,Vn as Fe,W as Ie,Wi as Le,Wn as Re,Wt as ze,X as Be,Xi as Ve,Xn as He,Xt as Ue,Yi as We,Yn as Ge,Yt as Ke,Z as qe,Zn as Je,Zt as Ye,_ as Xe,_a as Ze,_i as Qe,_n as $e,_r as et,_t as tt,a as nt,aa as H,an as rt,ar as it,at,b as ot,ba as st,bi as ct,br as lt,bt as ut,c as dt,ca as ft,cn as pt,ct as mt,d as ht,da as gt,di as _t,dn as vt,dt as yt,ea as bt,et as xt,f as St,fa as Ct,fi as wt,fn as Tt,fr as Et,ft as Dt,g as Ot,gi as kt,gn as At,gr as jt,gt as Mt,h as Nt,ha as Pt,hn as Ft,hr as It,ht as Lt,i as Rt,ia as zt,in as Bt,ir as Vt,it as Ht,j as Ut,ji as Wt,jn as Gt,jt as Kt,k as qt,ki as Jt,kn as Yt,kt as Xt,l as Zt,lt as Qt,m as $t,ma as en,mi as tn,mn as nn,mr as rn,mt as an,n as on,na as sn,nn as cn,nr as ln,nt as un,o as dn,oa as fn,on as pn,or as mn,ot as hn,pa as gn,pi as _n,pn as vn,pr as yn,pt as bn,q as xn,qi as Sn,qn as Cn,r as wn,ra as Tn,rn as En,rr as U,rt as Dn,s as On,sa as kn,sn as An,sr as jn,st as Mn,t as Nn,ta as Pn,tn as Fn,tr as W,tt as In,u as Ln,ua as Rn,ui as zn,ur as Bn,ut as Vn,v as Hn,va as Un,vn as Wn,vr as Gn,vt as Kn,w as qn,wa as Jn,wn as Yn,wt as Xn,x as Zn,xa as Qn,xn as $n,xr as er,xt as tr,y as nr,yn as rr,yr as ir,yt as ar,z as or,zi as sr,zt as cr}from"./people-model-B_cVSCG6.js";function lr(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function ur(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var G={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},K={common:{diffuse:{value:new I(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new W},alphaMap:{value:null},alphaMapTransform:{value:new W},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new W}},envmap:{envMap:{value:null},envMapRotation:{value:new W},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new W}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new W}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new W},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new W},normalScale:{value:new zt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new W},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new W}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new W}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new W}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new I(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new I(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new W},alphaTest:{value:0},uvTransform:{value:new W}},sprite:{diffuse:{value:new I(16777215)},opacity:{value:1},center:{value:new zt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new W},alphaMap:{value:null},alphaMapTransform:{value:new W},alphaTest:{value:0}}},dr={basic:{uniforms:Qn([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.fog]),vertexShader:G.meshbasic_vert,fragmentShader:G.meshbasic_frag},lambert:{uniforms:Qn([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.fog,K.lights,{emissive:{value:new I(0)},envMapIntensity:{value:1}}]),vertexShader:G.meshlambert_vert,fragmentShader:G.meshlambert_frag},phong:{uniforms:Qn([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.fog,K.lights,{emissive:{value:new I(0)},specular:{value:new I(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:G.meshphong_vert,fragmentShader:G.meshphong_frag},standard:{uniforms:Qn([K.common,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.roughnessmap,K.metalnessmap,K.fog,K.lights,{emissive:{value:new I(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:G.meshphysical_vert,fragmentShader:G.meshphysical_frag},toon:{uniforms:Qn([K.common,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.gradientmap,K.fog,K.lights,{emissive:{value:new I(0)}}]),vertexShader:G.meshtoon_vert,fragmentShader:G.meshtoon_frag},matcap:{uniforms:Qn([K.common,K.bumpmap,K.normalmap,K.displacementmap,K.fog,{matcap:{value:null}}]),vertexShader:G.meshmatcap_vert,fragmentShader:G.meshmatcap_frag},points:{uniforms:Qn([K.points,K.fog]),vertexShader:G.points_vert,fragmentShader:G.points_frag},dashed:{uniforms:Qn([K.common,K.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:G.linedashed_vert,fragmentShader:G.linedashed_frag},depth:{uniforms:Qn([K.common,K.displacementmap]),vertexShader:G.depth_vert,fragmentShader:G.depth_frag},normal:{uniforms:Qn([K.common,K.bumpmap,K.normalmap,K.displacementmap,{opacity:{value:1}}]),vertexShader:G.meshnormal_vert,fragmentShader:G.meshnormal_frag},sprite:{uniforms:Qn([K.sprite,K.fog]),vertexShader:G.sprite_vert,fragmentShader:G.sprite_frag},background:{uniforms:{uvTransform:{value:new W},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:G.background_vert,fragmentShader:G.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new W}},vertexShader:G.backgroundCube_vert,fragmentShader:G.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:G.cube_vert,fragmentShader:G.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:G.equirect_vert,fragmentShader:G.equirect_frag},distance:{uniforms:Qn([K.common,K.displacementmap,{referencePosition:{value:new H},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:G.distance_vert,fragmentShader:G.distance_frag},shadow:{uniforms:Qn([K.lights,K.fog,{color:{value:new I(0)},opacity:{value:1}}]),vertexShader:G.shadow_vert,fragmentShader:G.shadow_frag}};dr.physical={uniforms:Qn([dr.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new W},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new W},clearcoatNormalScale:{value:new zt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new W},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new W},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new W},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new W},sheen:{value:0},sheenColor:{value:new I(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new W},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new W},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new W},transmissionSamplerSize:{value:new zt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new W},attenuationDistance:{value:0},attenuationColor:{value:new I(0)},specularColor:{value:new I(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new W},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new W},anisotropyVector:{value:new zt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new W}}]),vertexShader:G.meshphysical_vert,fragmentShader:G.meshphysical_frag};var fr={r:0,b:0,g:0},pr=new ln,mr=new W;mr.set(-1,0,0,0,1,0,0,0,1);function hr(e,t,r,i,a,o){let s=new I(0),c=a===!0?0:1,l,u,d=null,p=0,m=null;function h(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function g(t){let n=!1,i=h(t);i===null?v(s,c):i&&i.isColor&&(v(i,1),n=!0);let a=e.xr.getEnvironmentBlendMode();a===`additive`?r.buffers.color.setClear(0,0,0,1,o):a===`alpha-blend`&&r.buffers.color.setClear(0,0,0,0,o),(e.autoClear||n)&&(r.buffers.depth.setTest(!0),r.buffers.depth.setMask(!0),r.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function _(t,r){let a=h(r);a&&a.isCubeTexture?(u===void 0&&(u=new U(new ze(1,1,1),new Wt({name:`BackgroundCubeMaterial`,uniforms:gt(dr.backgroundCube.uniforms),vertexShader:dr.backgroundCube.vertexShader,fragmentShader:dr.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),u.geometry.deleteAttribute(`normal`),u.geometry.deleteAttribute(`uv`),u.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(u)),u.material.uniforms.envMap.value=a,u.material.uniforms.backgroundBlurriness.value=r.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=r.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(pr.makeRotationFromEuler(r.backgroundRotation)).transpose(),a.isRenderTargetTexture===!1&&u.material.uniforms.backgroundRotation.value.premultiply(mr),u.material.toneMapped=n.getTransfer(a.colorSpace)!==Jt,(d!==a||p!==a.version||m!==e.toneMapping)&&(u.material.needsUpdate=!0,d=a,p=a.version,m=e.toneMapping),u.layers.enableAll(),t.unshift(u,u.geometry,u.material,0,0,null)):a&&a.isTexture&&(l===void 0&&(l=new U(new f(2,2),new Wt({name:`BackgroundMaterial`,uniforms:gt(dr.background.uniforms),vertexShader:dr.background.vertexShader,fragmentShader:dr.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(l)),l.material.uniforms.t2D.value=a,l.material.uniforms.backgroundIntensity.value=r.backgroundIntensity,l.material.toneMapped=n.getTransfer(a.colorSpace)!==Jt,a.matrixAutoUpdate===!0&&a.updateMatrix(),l.material.uniforms.uvTransform.value.copy(a.matrix),(d!==a||p!==a.version||m!==e.toneMapping)&&(l.material.needsUpdate=!0,d=a,p=a.version,m=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null))}function v(t,n){t.getRGB(fr,Un(e)),r.buffers.color.setClear(fr.r,fr.g,fr.b,n,o)}function y(){u!==void 0&&(u.geometry.dispose(),u.material.dispose(),u=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return s},setClearColor:function(e,t=1){s.set(e),c=t,v(s,c)},getClearAlpha:function(){return c},setClearAlpha:function(e){c=e,v(s,c)},render:g,addToRenderList:_,dispose:y}}function gr(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function _r(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s}function vr(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,d=c(l);d!==l&&(u(`WebGLRenderer:`,l,`not supported, using`,d,`instead.`),l=d);let f=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),p=n.logarithmicDepthBuffer===!0&&f===!1;n.reversedDepthBuffer===!0&&f===!1&&u(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&f===!0&&u(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let m=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),g=e.getParameter(e.MAX_TEXTURE_SIZE),_=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),v=e.getParameter(e.MAX_VERTEX_ATTRIBS),y=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),b=e.getParameter(e.MAX_VARYING_VECTORS),x=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),S=e.getParameter(e.MAX_SAMPLES),C=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:p,reversedDepthBuffer:f,maxTextures:m,maxVertexTextures:h,maxTextureSize:g,maxCubemapSize:_,maxAttributes:v,maxVertexUniforms:y,maxVaryings:b,maxFragmentUniforms:x,maxSamples:S,samples:C}}function yr(e){let t=this,n=null,r=0,i=!1,a=!1,o=new Ae,s=new W,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var br=class extends ft{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new Bt(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new ze(5,5,5),i=new Wt({name:`CubemapFromEquirect`,uniforms:gt(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new U(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=Cn),new cn(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},xr=256,Sr=3,Cr=20,wr=256,Tr=16,Er=3,Dr=new H,Or=new I,kr=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new cn(1,10,null),this._boxMesh=new U(new ze(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=Dr}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(Or));let h=new cn(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Ir(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Fr(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(xr,Pt(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?xr:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=Ar(e,!1,!1),n=Math.log2(e)-Sr;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Ar(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=Ir()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Fr()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=Mr(),this._integrationMaterial=Nr());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/Tr);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-Er)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(wr*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Pr());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function Ar(e,t,n){return new br(e,{minFilter:te,generateMipmaps:t,type:Yt,colorSpace:He,depthBuffer:n})}function jr(e,t,n){return new Wt({name:e,uniforms:t,vertexShader:G.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function Mr(){return jr(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${wr}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Nr(){return jr(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Tr}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Pr(){return jr(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Cr}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function Fr(){return jr(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function Ir(){return jr(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Lr(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n)){let e=t.get(n).texture;return s(e,n.mapping)}{let r=n.image;if(r&&r.height>0){let i=new br(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new kr(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new kr(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function Rr(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&Jn(`WebGLRenderer: `+e+` extension not supported.`),t}}}function zr(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t}function u(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function d(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?ee:Sn)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}function f(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&d(e)}else d(e);return a.get(e)}function p(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}return{get:l,update:u,getWireframeAttribute:f,dispose:p}}function Br(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function Vr(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:en(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function Hr(e,t,n){let r=new WeakMap,i=new fn;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new An(h,p,m,u);g.type=ke,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new zt(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function Ur(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var Wr={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function Gr(e,t,r,i,a,o){let s=new ft(t,r,{type:e,depthBuffer:a,stencilBuffer:o,samples:i?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),c=null,l=null,u=null,d=new N;d.setAttribute(`position`,new $n([-1,3,0,-1,-1,0,3,-1,0],3)),d.setAttribute(`uv`,new $n([0,2,0,0,2,0],2));let f=new wt({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),p=new U(d,f),m=new ir(-1,1,1,-1,0,1),h=null,g=null,_=!1,v,y=null,b=[],x=!1;this.setSize=function(e,t){s.setSize(e,t),c!==null&&c.setSize(e,t),l!==null&&l.setSize(e,t);for(let n=0;n<b.length;n++){let r=b[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){b=e,x=b.length>0&&b[0].isRenderPass===!0;let t=s.width,n=s.height;b.length>0&&c===null&&(c=new ft(t,n,{type:Yt,depthBuffer:!1,stencilBuffer:!1}),l=new ft(t,n,{type:Yt,depthBuffer:!1,stencilBuffer:!1}));let r=a===!0&&b.some(e=>e.needsDepthTexture===!0);r!==(s.depthTexture!==null)&&(r===!0&&u===null&&(u=new vn(t,n),o===!0&&(u.format=Tt,u.type=we)),s.dispose(),s.depthTexture=r?u:null,s.resolveDepthBuffer=r,s.storeMultisampledDepthBuffer=r);for(let e=0;e<b.length;e++){let i=b[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(u)}},this.begin=function(e,t){if(_||e.toneMapping===0&&b.length===0)return!1;if(y=t,t!==null){let e=t.width,n=t.height;(s.width!==e||s.height!==n)&&this.setSize(e,n)}return x===!1&&e.setRenderTarget(s),v=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return x},this.end=function(e,t){e.toneMapping=v,_=!0;let r=s,i=c;for(let n=0;n<b.length;n++){let a=b[n];a.enabled!==!1&&(a.render(e,i,r,t),a.needsSwap!==!1&&(r=i,i=i===c?l:c))}if(h!==e.outputColorSpace||g!==e.toneMapping){h=e.outputColorSpace,g=e.toneMapping,f.defines={},n.getTransfer(h)===`srgb`&&(f.defines.SRGB_TRANSFER=``);let t=Wr[g];t&&(f.defines[t]=``),f.needsUpdate=!0}f.uniforms.tDiffuse.value=r.texture,e.setRenderTarget(y),e.render(p,m),y=null,_=!1},this.isCompositing=function(){return _},this.dispose=function(){s.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),d.dispose(),f.dispose()}}var Kr=new D,qr=new vn(1,1),Jr=new En(1),Yr=new An,Xr=new pn,Zr=new Bt,Qr=[],$r=[],ei=new Float32Array(16),ti=new Float32Array(9),ni=new Float32Array(4);function ri(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=Qr[i];if(a===void 0&&(a=new Float32Array(i),Qr[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function ii(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function ai(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function oi(e,t){let n=$r[t];n===void 0&&(n=new Int32Array(t),$r[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function si(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function ci(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ii(n,t))return;e.uniform2fv(this.addr,t),ai(n,t)}}function li(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(ii(n,t))return;e.uniform3fv(this.addr,t),ai(n,t)}}function ui(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ii(n,t))return;e.uniform4fv(this.addr,t),ai(n,t)}}function di(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ii(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),ai(n,t)}else{if(ii(n,r))return;ni.set(r),e.uniformMatrix2fv(this.addr,!1,ni),ai(n,r)}}function fi(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ii(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),ai(n,t)}else{if(ii(n,r))return;ti.set(r),e.uniformMatrix3fv(this.addr,!1,ti),ai(n,r)}}function pi(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ii(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),ai(n,t)}else{if(ii(n,r))return;ei.set(r),e.uniformMatrix4fv(this.addr,!1,ei),ai(n,r)}}function mi(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function hi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ii(n,t))return;e.uniform2iv(this.addr,t),ai(n,t)}}function gi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(ii(n,t))return;e.uniform3iv(this.addr,t),ai(n,t)}}function _i(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ii(n,t))return;e.uniform4iv(this.addr,t),ai(n,t)}}function vi(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function yi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ii(n,t))return;e.uniform2uiv(this.addr,t),ai(n,t)}}function bi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(ii(n,t))return;e.uniform3uiv(this.addr,t),ai(n,t)}}function xi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ii(n,t))return;e.uniform4uiv(this.addr,t),ai(n,t)}}function Si(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function Ci(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_2D_SHADOW?Si(qr):Kr,n.setTexture2D(t||a,i)}function wi(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||Xr,i)}function Ti(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_CUBE_SHADOW?Si(Jr):Zr,n.setTextureCube(t||a,i)}function Ei(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||Yr,i)}function Di(e){switch(e){case 5126:return si;case 35664:return ci;case 35665:return li;case 35666:return ui;case 35674:return di;case 35675:return fi;case 35676:return pi;case 5124:case 35670:return mi;case 35667:case 35671:return hi;case 35668:case 35672:return gi;case 35669:case 35673:return _i;case 5125:return vi;case 36294:return yi;case 36295:return bi;case 36296:return xi;case 35678:case 36198:case 36298:case 36306:case 35682:return Ci;case 35679:case 36299:case 36307:return wi;case 35680:case 36300:case 36308:case 36293:return Ti;case 36289:case 36303:case 36311:case 36292:return Ei}}function Oi(e,t){e.uniform1fv(this.addr,t)}function ki(e,t){let n=ri(t,this.size,2);e.uniform2fv(this.addr,n)}function Ai(e,t){let n=ri(t,this.size,3);e.uniform3fv(this.addr,n)}function ji(e,t){let n=ri(t,this.size,4);e.uniform4fv(this.addr,n)}function Mi(e,t){let n=ri(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function Ni(e,t){let n=ri(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function Pi(e,t){let n=ri(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function Fi(e,t){e.uniform1iv(this.addr,t)}function Ii(e,t){e.uniform2iv(this.addr,t)}function Li(e,t){e.uniform3iv(this.addr,t)}function Ri(e,t){e.uniform4iv(this.addr,t)}function zi(e,t){e.uniform1uiv(this.addr,t)}function Bi(e,t){e.uniform2uiv(this.addr,t)}function Vi(e,t){e.uniform3uiv(this.addr,t)}function Hi(e,t){e.uniform4uiv(this.addr,t)}function Ui(e,t,n){let r=this.cache,i=t.length,a=oi(n,i);ii(r,a)||(e.uniform1iv(this.addr,a),ai(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?Si(qr):Kr;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function Wi(e,t,n){let r=this.cache,i=t.length,a=oi(n,i);ii(r,a)||(e.uniform1iv(this.addr,a),ai(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||Xr,a[e])}function Gi(e,t,n){let r=this.cache,i=t.length,a=oi(n,i);ii(r,a)||(e.uniform1iv(this.addr,a),ai(r,a));let o;o=this.type===e.SAMPLER_CUBE_SHADOW?Si(Jr):Zr;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function Ki(e,t,n){let r=this.cache,i=t.length,a=oi(n,i);ii(r,a)||(e.uniform1iv(this.addr,a),ai(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||Yr,a[e])}function qi(e){switch(e){case 5126:return Oi;case 35664:return ki;case 35665:return Ai;case 35666:return ji;case 35674:return Mi;case 35675:return Ni;case 35676:return Pi;case 5124:case 35670:return Fi;case 35667:case 35671:return Ii;case 35668:case 35672:return Li;case 35669:case 35673:return Ri;case 5125:return zi;case 36294:return Bi;case 36295:return Vi;case 36296:return Hi;case 35678:case 36198:case 36298:case 36306:case 35682:return Ui;case 35679:case 36299:case 36307:return Wi;case 35680:case 36300:case 36308:case 36293:return Gi;case 36289:case 36303:case 36311:case 36292:return Ki}}var Ji=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Di(t.type)}},Yi=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=qi(t.type)}},Xi=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},Zi=/(\w+)(\])?(\[|\.)?/g;function Qi(e,t){e.seq.push(t),e.map[t.id]=t}function $i(e,t,n){let r=e.name,i=r.length;for(Zi.lastIndex=0;;){let a=Zi.exec(r),o=Zi.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Qi(n,l===void 0?new Ji(s,e,t):new Yi(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new Xi(s),Qi(n,e)),n=e}}}var ea=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);$i(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function ta(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var na=37297,ra=0;function ia(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var aa=new W;function oa(e){n._getMatrix(aa,n.workingColorSpace,e);let t=`mat3( ${aa.elements.map(e=>e.toFixed(4))} )`;switch(n.getTransfer(e)){case Je:return[t,`LinearTransferOETF`];case Jt:return[t,`sRGBTransferOETF`];default:return u(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function sa(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+ia(e.getShaderSource(t),r)}return i}function ca(e,t){let n=oa(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}var la={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function ua(e,t){let n=la[t];return n===void 0?(u(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var da=new H;function fa(){return n.getLuminanceCoefficients(da),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${da.x.toFixed(4)}, ${da.y.toFixed(4)}, ${da.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function pa(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(ga).join(`
`)}function ma(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function ha(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function ga(e){return e!==``}function _a(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function va(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var ya=/^[ \t]*#include +<([\w\d./]+)>/gm;function ba(e){return e.replace(ya,xa)}function xa(e,t){let n=G[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return ba(n)}var Sa=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Ca(e){return e.replace(Sa,wa)}function wa(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function Ta(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var Ea={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function Da(e){return Ea[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var Oa={302:`ENVMAP_MODE_REFRACTION`};function ka(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:Oa[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var Aa={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function ja(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:Aa[e.combine]||`ENVMAP_BLENDING_NONE`}function Ma(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=Da(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,d=ka(n),f=ja(n),p=pa(n),m=ma(a),h=i.createProgram(),g,_,v=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(ga).join(`
`),g.length>0&&(g+=`
`),_=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(ga).join(`
`),_.length>0&&(_+=`
`)):(g=[Ta(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+d:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(ga).join(`
`),_=[Ta(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+d:``,n.envMap?`#define `+f:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:G.tonemapping_pars_fragment,n.toneMapping===0?``:ua(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,G.colorspace_pars_fragment,ca(`linearToOutputTexel`,n.outputColorSpace),fa(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(ga).join(`
`)),o=ba(o),o=_a(o,n),o=va(o,n),s=ba(s),s=_a(s,n),s=va(s,n),o=Ca(o),s=Ca(s),n.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,g=[p,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+g,_=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+_);let y=v+g+o,b=v+_+s,x=ta(i,i.VERTEX_SHADER,y),S=ta(i,i.FRAGMENT_SHADER,b);i.attachShader(h,x),i.attachShader(h,S),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(h,0,`position`):i.bindAttribLocation(h,0,n.index0AttributeName),i.linkProgram(h);function C(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(h)||``,r=i.getShaderInfoLog(x)||``,a=i.getShaderInfoLog(S)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,d=!0;if(i.getProgramParameter(h,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,h,x,S);else{let e=sa(i,x,`vertex`),n=sa(i,S,`fragment`);en(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(h,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(d=!1):u(`WebGLProgram: Program Info Log:`,o);d&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:g},fragmentShader:{log:c,prefix:_}})}i.deleteShader(x),i.deleteShader(S),w=new ea(i,h),T=ha(i,h)}let w;this.getUniforms=function(){return w===void 0&&C(this),w};let T;this.getAttributes=function(){return T===void 0&&C(this),T};let E=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return E===!1&&(E=i.getProgramParameter(h,na)),E},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(h),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=ra++,this.cacheKey=t,this.usedTimes=1,this.program=h,this.vertexShader=x,this.fragmentShader=S,this}var Na=0,Pa=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Fa(e),t.set(e,n)),n}},Fa=class{constructor(e){this.id=Na++,this.code=e,this.usedTimes=0}};function Ia(e){return e===1030||e===37490||e===36285}function La(e,t,r,i,a,o){let s=new O,c=new Pa,l=new Set,d=[],f=new Map,p=i.logarithmicDepthBuffer,m={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function h(e){return l.add(e),e===0?`uv`:`uv${e}`}function g(a,s,d,f,g,_){let v=f.fog,y=g.geometry,b=a.isMeshStandardMaterial||a.isMeshLambertMaterial||a.isMeshPhongMaterial?f.environment:null,x=a.isMeshStandardMaterial||a.isMeshLambertMaterial&&!a.envMap||a.isMeshPhongMaterial&&!a.envMap,S=t.get(a.envMap||b,x),C=m[a.type],w=i.precision;a.precision!==null&&(w=i.getMaxPrecision(a.precision),w!==a.precision&&u(`WebGLProgram.getParameters:`,a.precision,`not supported, using`,w,`instead.`));let T=y.morphAttributes.position||y.morphAttributes.normal||y.morphAttributes.color,E=T===void 0?0:T.length,D=0;y.morphAttributes.position!==void 0&&(D=1),y.morphAttributes.normal!==void 0&&(D=2),y.morphAttributes.color!==void 0&&(D=3);let O,k,A,j;if(C){let e=dr[C];O=e.vertexShader,k=e.fragmentShader}else{O=a.vertexShader,k=a.fragmentShader;let e=c.getVertexShaderStage(a),t=c.getFragmentShaderStage(a);c.update(a,e,t),A=e.id,j=t.id}let ee=e.getRenderTarget(),te=e.state.buffers.depth.getReversed(),ne=g.isInstancedMesh===!0,re=g.isBatchedMesh===!0,M=!!a.map,ie=!!a.matcap,N=!!S,ae=N&&S.isPMREMTexture===!0,oe=!!a.aoMap,se=!!a.lightMap,ce=!!a.bumpMap&&a.wireframe===!1,le=!!a.normalMap,ue=!!a.displacementMap,de=!!a.emissiveMap,fe=!!a.metalnessMap,pe=!!a.roughnessMap,me=a.anisotropy>0,he=a.clearcoat>0,ge=a.diffuseRoughness>0,_e=a.dispersion>0,P=a.retroreflectivity>0,ve=a.iridescence>0,ye=a.sheen>0,be=a.transmission>0,xe=me&&!!a.anisotropyMap,F=he&&!!a.clearcoatMap,Se=he&&!!a.clearcoatNormalMap,Ce=he&&!!a.clearcoatRoughnessMap,we=ge&&!!a.diffuseRoughnessMap,Te=ve&&!!a.iridescenceMap,I=ve&&!!a.iridescenceThicknessMap,L=ye&&!!a.sheenColorMap,Ee=ye&&!!a.sheenRoughnessMap,De=!!a.specularMap,Oe=!!a.specularColorMap,R=!!a.specularIntensityMap,ke=be&&!!a.transmissionMap,Ae=be&&!!a.thicknessMap,je=!!a.gradientMap,z=!!a.alphaMap,Me=a.alphaTest>0,Ne=!!a.alphaHash,B=!!a.extensions,V=0;a.toneMapped&&(ee===null||ee.isXRRenderTarget===!0)&&(V=e.toneMapping);let Pe=ae?S.isCompressedCubeTexture?S.image[0].mipmaps:S.mipmaps:null,Fe={shaderID:C,shaderType:a.type,shaderName:a.name,vertexShader:O,fragmentShader:k,defines:a.defines,customVertexShaderID:A,customFragmentShaderID:j,isRawShaderMaterial:a.isRawShaderMaterial===!0,glslVersion:a.glslVersion,precision:w,batching:re,batchingColor:re&&g._colorsTexture!==null,instancing:ne,instancingColor:ne&&g.instanceColor!==null,instancingMorph:ne&&g.morphTexture!==null,outputColorSpace:ee===null?e.outputColorSpace:ee.isXRRenderTarget===!0?ee.texture.colorSpace:n.workingColorSpace,alphaToCoverage:!!a.alphaToCoverage,map:M,matcap:ie,envMap:N,envMapMode:N&&S.mapping,envMapPMREM:ae,envMapMaxLod:ae?Pe.length-1:null,envMapSize:ae?Pe[0].width:null,aoMap:oe,lightMap:se,bumpMap:ce,normalMap:le,displacementMap:ue,emissiveMap:de,normalMapObjectSpace:le&&a.normalMapType===1,normalMapTangentSpace:le&&a.normalMapType===0,packedNormalMap:le&&a.normalMapType===0&&Ia(a.normalMap.format),metalnessMap:fe,roughnessMap:pe,anisotropy:me,anisotropyMap:xe,clearcoat:he,clearcoatMap:F,clearcoatNormalMap:Se,clearcoatRoughnessMap:Ce,diffuseRoughness:ge,diffuseRoughnessMap:we,dispersion:_e,retroreflection:P,iridescence:ve,iridescenceMap:Te,iridescenceThicknessMap:I,sheen:ye,sheenColorMap:L,sheenRoughnessMap:Ee,specularMap:De,specularColorMap:Oe,specularIntensityMap:R,transmission:be,transmissionMap:ke,thicknessMap:Ae,gradientMap:je,opaque:a.transparent===!1&&a.blending===1&&a.alphaToCoverage===!1,alphaMap:z,alphaTest:Me,alphaHash:Ne,combine:a.combine,mapUv:M&&h(a.map.channel),aoMapUv:oe&&h(a.aoMap.channel),lightMapUv:se&&h(a.lightMap.channel),bumpMapUv:ce&&h(a.bumpMap.channel),normalMapUv:le&&h(a.normalMap.channel),displacementMapUv:ue&&h(a.displacementMap.channel),emissiveMapUv:de&&h(a.emissiveMap.channel),metalnessMapUv:fe&&h(a.metalnessMap.channel),roughnessMapUv:pe&&h(a.roughnessMap.channel),anisotropyMapUv:xe&&h(a.anisotropyMap.channel),clearcoatMapUv:F&&h(a.clearcoatMap.channel),clearcoatNormalMapUv:Se&&h(a.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Ce&&h(a.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:we&&h(a.diffuseRoughnessMap.channel),iridescenceMapUv:Te&&h(a.iridescenceMap.channel),iridescenceThicknessMapUv:I&&h(a.iridescenceThicknessMap.channel),sheenColorMapUv:L&&h(a.sheenColorMap.channel),sheenRoughnessMapUv:Ee&&h(a.sheenRoughnessMap.channel),specularMapUv:De&&h(a.specularMap.channel),specularColorMapUv:Oe&&h(a.specularColorMap.channel),specularIntensityMapUv:R&&h(a.specularIntensityMap.channel),transmissionMapUv:ke&&h(a.transmissionMap.channel),thicknessMapUv:Ae&&h(a.thicknessMap.channel),alphaMapUv:z&&h(a.alphaMap.channel),vertexTangents:!!y.attributes.tangent&&(le||me),vertexNormals:!!y.attributes.normal,vertexColors:a.vertexColors,vertexAlphas:a.vertexColors===!0&&!!y.attributes.color&&y.attributes.color.itemSize===4,pointsUvs:g.isPoints===!0&&!!y.attributes.uv&&(M||z),fog:!!v,useFog:a.fog===!0,fogExp2:!!v&&v.isFogExp2,flatShading:a.wireframe===!1&&(a.flatShading===!0||y.attributes.normal===void 0&&le===!1&&(a.isMeshLambertMaterial||a.isMeshPhongMaterial||a.isMeshStandardMaterial||a.isMeshPhysicalMaterial)),sizeAttenuation:a.sizeAttenuation===!0,logarithmicDepthBuffer:p,reversedDepthBuffer:te,skinning:g.isSkinnedMesh===!0,hasPositionAttribute:y.attributes.position!==void 0,morphTargets:y.morphAttributes.position!==void 0,morphNormals:y.morphAttributes.normal!==void 0,morphColors:y.morphAttributes.color!==void 0,morphTargetsCount:E,morphTextureStride:D,numSunLights:s.sun.length,numDirLights:s.directional.length,numPointLights:s.point.length,numSpotLights:s.spot.length,numSpotLightMaps:s.spotLightMap.length,numRectAreaLights:s.rectArea.length,numHemiLights:s.hemi.length,numSunLightShadows:s.sunShadowMap.length,numDirLightShadows:s.directionalShadowMap.length,numPointLightShadows:s.pointShadowMap.length,numSpotLightShadows:s.spotShadowMap.length,numSpotLightShadowsWithMaps:s.numSpotLightShadowsWithMaps,numLightProbes:s.numLightProbes,numLightProbeGrids:_.filter(e=>e.texture!==null).length,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:a.dithering,shadowMapEnabled:e.shadowMap.enabled&&d.length>0,shadowMapType:e.shadowMap.type,toneMapping:V,decodeVideoTexture:M&&a.map.isVideoTexture===!0&&n.getTransfer(a.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:de&&a.emissiveMap.isVideoTexture===!0&&n.getTransfer(a.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:a.premultipliedAlpha,doubleSided:a.side===2,flipSided:a.side===1,useDepthPacking:a.depthPacking>=0,depthPacking:a.depthPacking||0,index0AttributeName:a.index0AttributeName,extensionClipCullDistance:B&&a.extensions.clipCullDistance===!0&&r.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(B&&a.extensions.multiDraw===!0||re)&&r.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:r.has(`KHR_parallel_shader_compile`),customProgramCacheKey:a.customProgramCacheKey()};return Fe.vertexUv1s=l.has(1),Fe.vertexUv2s=l.has(2),Fe.vertexUv3s=l.has(3),l.clear(),Fe}function _(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(v(n,t),y(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function v(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function y(e,t){s.disableAll(),t.instancing&&s.enable(0),t.instancingColor&&s.enable(1),t.instancingMorph&&s.enable(2),t.matcap&&s.enable(3),t.envMap&&s.enable(4),t.normalMapObjectSpace&&s.enable(5),t.normalMapTangentSpace&&s.enable(6),t.clearcoat&&s.enable(7),t.iridescence&&s.enable(8),t.alphaTest&&s.enable(9),t.vertexColors&&s.enable(10),t.vertexAlphas&&s.enable(11),t.vertexUv1s&&s.enable(12),t.vertexUv2s&&s.enable(13),t.vertexUv3s&&s.enable(14),t.vertexTangents&&s.enable(15),t.anisotropy&&s.enable(16),t.alphaHash&&s.enable(17),t.batching&&s.enable(18),t.dispersion&&s.enable(19),t.retroreflection&&s.enable(24),t.diffuseRoughness&&s.enable(25),t.batchingColor&&s.enable(20),t.gradientMap&&s.enable(21),t.packedNormalMap&&s.enable(22),t.vertexNormals&&s.enable(23),e.push(s.mask),s.disableAll(),t.fog&&s.enable(0),t.useFog&&s.enable(1),t.flatShading&&s.enable(2),t.logarithmicDepthBuffer&&s.enable(3),t.reversedDepthBuffer&&s.enable(4),t.skinning&&s.enable(5),t.morphTargets&&s.enable(6),t.morphNormals&&s.enable(7),t.morphColors&&s.enable(8),t.premultipliedAlpha&&s.enable(9),t.shadowMapEnabled&&s.enable(10),t.doubleSided&&s.enable(11),t.flipSided&&s.enable(12),t.useDepthPacking&&s.enable(13),t.dithering&&s.enable(14),t.transmission&&s.enable(15),t.sheen&&s.enable(16),t.opaque&&s.enable(17),t.pointsUvs&&s.enable(18),t.decodeVideoTexture&&s.enable(19),t.decodeVideoTextureEmissive&&s.enable(20),t.alphaToCoverage&&s.enable(21),t.numLightProbeGrids>0&&s.enable(22),t.hasPositionAttribute&&s.enable(23),e.push(s.mask)}function b(e){let t=m[e.type],n;if(t){let e=dr[t];n=We.clone(e.uniforms)}else n=e.uniforms;return n}function x(t,n){let r=f.get(n);return r===void 0?(r=new Ma(e,n,t,a),d.push(r),f.set(n,r)):++r.usedTimes,r}function S(e){if(--e.usedTimes===0){let t=d.indexOf(e);d[t]=d[d.length-1],d.pop(),f.delete(e.cacheKey),e.destroy()}}function C(e){c.remove(e)}function w(){c.dispose()}return{getParameters:g,getProgramCacheKey:_,getUniforms:b,acquireProgram:x,releaseProgram:S,releaseShaderCache:C,programs:d,dispose:w}}function Ra(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function za(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Ba(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Va(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||za),r.length>1&&r.sort(t||Ba),i.length>1&&i.sort(t||Ba)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function Ha(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new Va,e.set(t,[i])):n>=r.length?(i=new Va,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function Ua(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new H,color:new I};break;case`SpotLight`:n={position:new H,direction:new H,color:new I,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new H,color:new I,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new H,skyColor:new I,groundColor:new I};break;case`RectAreaLight`:n={color:new I,position:new H,halfWidth:new H,halfHeight:new H}}return e[t.id]=n,n}}}function Wa(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new zt};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new zt};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new zt,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var Ga=0;function Ka(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function qa(e){let t=new Ua,n=Wa(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new H);let i=new H,a=new ln,o=new ln;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(Ka);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=K.LTC_FLOAT_1,r.rectAreaLTC2=K.LTC_FLOAT_2):(r.rectAreaLTC1=K.LTC_HALF_1,r.rectAreaLTC2=K.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=Ga++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function Ja(e){let t=new qa(e),n=[],r=[],i=[];function a(e){u.camera=e,n.length=0,r.length=0,i.length=0}function o(e){e.isLightProbeGrid?i.push(e):n.push(e)}function s(e){r.push(e)}function c(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)}function l(e){t.setupView(n,e)}let u={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:u,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:s}}function Ya(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new Ja(e),t.set(n,[a])):r>=i.length?(a=new Ja(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var Xa=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Za=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,Qa=[new H(1,0,0),new H(-1,0,0),new H(0,1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1)],$a=[new H(0,-1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1),new H(0,-1,0),new H(0,-1,0)],eo=new ln,to=new H,no=new H;function ro(e,t,n){let r=new Yn,i=new zt,a=new zt,o=new fn,s=new it,c=new mn,l={},d=n.maxTextureSize,f={0:1,1:0,2:2},p=new Wt({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new zt},radius:{value:4}},vertexShader:Xa,fragmentShader:Za}),m=p.clone();m.defines.HORIZONTAL_PASS=1;let h=new N;h.setAttribute(`position`,new T(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let g=new U(h,p),_=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let v=this.type;this.render=function(t,n,s){if(_.enabled===!1||_.autoUpdate===!1&&_.needsUpdate===!1||t.length===0)return;this.type===2&&(u(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.state;p.setBlending(0),p.buffers.depth.getReversed()===!0?p.buffers.color.setClear(0,0,0,0):p.buffers.color.setClear(1,1,1,1),p.buffers.depth.setTest(!0),p.setScissorTest(!1);let m=v!==this.type;m&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],f=l.shadow;if(f===void 0){u(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(f.autoUpdate===!1&&f.needsUpdate===!1)continue;i.copy(f.mapSize);let h=f.getFrameExtents();i.multiply(h),a.copy(f.mapSize),(i.x>d||i.y>d)&&(i.x>d&&(a.x=Math.floor(d/h.x),i.x=a.x*h.x,f.mapSize.x=a.x),i.y>d&&(a.y=Math.floor(d/h.y),i.y=a.y*h.y,f.mapSize.y=a.y));let g=e.state.buffers.depth.getReversed();if(f.camera._reversedDepth=g,f.map===null||m===!0){if(f.map!==null&&(f.map.depthTexture!==null&&(f.map.depthTexture.dispose(),f.map.depthTexture=null),f.map.dispose()),this.type===3){if(l.isPointLight){u(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}f.map=new ft(i.x,i.y,{format:zn,type:Yt,minFilter:Cn,magFilter:Cn,generateMipmaps:!1}),f.map.texture.name=l.name+`.shadowMap`,f.map.depthTexture=new vn(i.x,i.y,ke),f.map.depthTexture.name=l.name+`.shadowMapDepth`,f.map.depthTexture.format=vt,f.map.depthTexture.compareFunction=null,f.map.depthTexture.minFilter=It,f.map.depthTexture.magFilter=It}else l.isPointLight?(f.map=new br(i.x),f.map.depthTexture=new En(i.x,bt)):(f.map=new ft(i.x,i.y),f.map.depthTexture=new vn(i.x,i.y,bt)),f.map.depthTexture.name=l.name+`.shadowMap`,f.map.depthTexture.format=vt,this.type===1?(f.map.depthTexture.compareFunction=g?518:515,f.map.depthTexture.minFilter=Cn,f.map.depthTexture.magFilter=Cn):(f.map.depthTexture.compareFunction=null,f.map.depthTexture.minFilter=It,f.map.depthTexture.magFilter=It);f.camera.updateProjectionMatrix()}f.map.isWebGLCubeRenderTarget!==!0&&(f.map.width!==i.x||f.map.height!==i.y)&&f.map.setSize(i.x,i.y);let _=f.map.isWebGLCubeRenderTarget?6:f.getViewportCount();l.isPointLight!==!0&&f.updateMatrices(l,s);let v=f.camera.layers.mask&4294967294?f.camera.layers:s.layers;for(let t=0;t<_;t++){let i=f.getCamera(t);if(l.isPointLight){let e=f.camera,n=f.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),to.setFromMatrixPosition(l.matrixWorld),e.position.copy(to),no.copy(e.position),no.add(Qa[t]),e.up.copy($a[t]),e.lookAt(no),e.updateMatrixWorld(),n.makeTranslation(-to.x,-to.y,-to.z),eo.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),f._frustum.setFromProjectionMatrix(eo,e.coordinateSystem,e.reversedDepth)}if(f.map.isWebGLCubeRenderTarget)e.setRenderTarget(f.map,t),e.clear();else{t===0&&(e.setRenderTarget(f.map),e.clear());let n=f.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),p.viewport(o)}r=f.getFrustum(t),x(n,s,i,l,v,this.type)}f.isPointLightShadow!==!0&&this.type===3&&y(f,s),f.needsUpdate=!1}v=this.type,_.needsUpdate=!1,e.setRenderTarget(c,l,f)};function y(n,r){let a=t.update(g);p.defines.VSM_SAMPLES!==n.blurSamples&&(p.defines.VSM_SAMPLES=n.blurSamples,m.defines.VSM_SAMPLES=n.blurSamples,p.needsUpdate=!0,m.needsUpdate=!0),n.mapPass===null?n.mapPass=new ft(i.x,i.y,{format:zn,type:Yt}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),p.uniforms.shadow_pass.value=n.map.depthTexture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,p,g,null),m.uniforms.shadow_pass.value=n.mapPass.texture,m.uniforms.resolution.value.set(n.map.width,n.map.height),m.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,m,g,null)}function b(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,S)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?f[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function x(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=b(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=b(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)x(l[e],i,a,o,s,c)}function S(e){e.target.removeEventListener(`dispose`,S);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function io(e,t){function n(){let t=!1,n=new fn,r=null,i=new fn(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?ue(e.DEPTH_TEST):de(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=R[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?ue(e.STENCIL_TEST):de(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c={},l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new I(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,ee=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),te=!1,ne=0,re=e.getParameter(e.VERSION);re.indexOf(`WebGL`)===-1?re.indexOf(`OpenGL ES`)!==-1&&(ne=parseFloat(/^OpenGL ES (\d)/.exec(re)[1]),te=ne>=2):(ne=parseFloat(/^WebGL (\d)/.exec(re)[1]),te=ne>=1);let M=null,ie={},N=e.getParameter(e.SCISSOR_BOX),ae=e.getParameter(e.VIEWPORT),oe=new fn().fromArray(N),se=new fn().fromArray(ae);function ce(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let le={};le[e.TEXTURE_2D]=ce(e.TEXTURE_2D,e.TEXTURE_2D,1),le[e.TEXTURE_CUBE_MAP]=ce(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),le[e.TEXTURE_2D_ARRAY]=ce(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),le[e.TEXTURE_3D]=ce(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),ue(e.DEPTH_TEST),o.setFunc(3),ve(!1),ye(1),ue(e.CULL_FACE),_e(0);function ue(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function de(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function fe(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function pe(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function me(t){return h!==t&&(e.useProgram(t),h=t,!0)}let he={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};he[103]=e.MIN,he[104]=e.MAX;let ge={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function _e(t,n,r,i,a,o,s,c,l,u){if(t===0)g===!0&&(de(e.BLEND),g=!1);else if(g===!1&&(ue(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:en(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:en(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:en(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:en(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}}else a||=n,o||=r,s||=i,(n!==v||a!==x)&&(e.blendEquationSeparate(he[n],he[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(ge[r],ge[i],ge[o],ge[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function P(t,n){t.side===2?de(e.CULL_FACE):ue(e.CULL_FACE);let r=t.side===1;n&&(r=!r),ve(r),t.blending===1&&t.transparent===!1?_e(0):_e(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),xe(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?ue(e.SAMPLE_ALPHA_TO_COVERAGE):de(e.SAMPLE_ALPHA_TO_COVERAGE)}function ve(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function ye(t){t===0?de(e.CULL_FACE):(ue(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function be(t){t!==k&&(te&&e.lineWidth(t),k=t)}function xe(t,n,r){t?(ue(e.POLYGON_OFFSET_FILL),(A!==n||j!==r)&&(A=n,j=r,o.getReversed()&&(n=-n,r=-r),e.polygonOffset(n,r))):de(e.POLYGON_OFFSET_FILL)}function F(t){t?ue(e.SCISSOR_TEST):de(e.SCISSOR_TEST)}function Se(t){t===void 0&&(t=e.TEXTURE0+ee-1),M!==t&&(e.activeTexture(t),M=t)}function Ce(t,n,r){r===void 0&&(r=M===null?e.TEXTURE0+ee-1:M);let i=ie[r];i===void 0&&(i={type:void 0,texture:void 0},ie[r]=i),(i.type!==t||i.texture!==n)&&(M!==r&&(e.activeTexture(r),M=r),e.bindTexture(t,n||le[t]),i.type=t,i.texture=n)}function we(){let t=ie[M];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function Te(){try{e.compressedTexImage2D(...arguments)}catch(e){en(`WebGLState:`,e)}}function L(){try{e.compressedTexImage3D(...arguments)}catch(e){en(`WebGLState:`,e)}}function Ee(){try{e.texSubImage2D(...arguments)}catch(e){en(`WebGLState:`,e)}}function De(){try{e.texSubImage3D(...arguments)}catch(e){en(`WebGLState:`,e)}}function Oe(){try{e.compressedTexSubImage2D(...arguments)}catch(e){en(`WebGLState:`,e)}}function ke(){try{e.compressedTexSubImage3D(...arguments)}catch(e){en(`WebGLState:`,e)}}function Ae(){try{e.texStorage2D(...arguments)}catch(e){en(`WebGLState:`,e)}}function je(){try{e.texStorage3D(...arguments)}catch(e){en(`WebGLState:`,e)}}function z(){try{e.texImage2D(...arguments)}catch(e){en(`WebGLState:`,e)}}function Me(){try{e.texImage3D(...arguments)}catch(e){en(`WebGLState:`,e)}}function Ne(t){return d[t]===void 0?e.getParameter(t):d[t]}function B(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function V(t){oe.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),oe.copy(t))}function Pe(t){se.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),se.copy(t))}function Fe(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))}function Ie(t,n,r){let i=l.get(n).get(t);c[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),c[i]=r)}function Le(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},M=null,ie={},f={},c={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new I(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,oe.set(0,0,e.canvas.width,e.canvas.height),se.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:ue,disable:de,bindFramebuffer:fe,drawBuffers:pe,useProgram:me,setBlending:_e,setMaterial:P,setFlipSided:ve,setCullFace:ye,setLineWidth:be,setPolygonOffset:xe,setScissorTest:F,activeTexture:Se,bindTexture:Ce,unbindTexture:we,compressedTexImage2D:Te,compressedTexImage3D:L,texImage2D:z,texImage3D:Me,pixelStorei:B,getParameter:Ne,updateUBOMapping:Fe,uniformBlockBinding:Ie,texStorage2D:Ae,texStorage3D:je,texSubImage2D:Ee,texSubImage3D:De,compressedTexSubImage2D:Oe,compressedTexSubImage3D:ke,scissor:V,viewport:Pe,reset:Le}}function ao(e,t,r,i,a,o,s){let c=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,l=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),d=new zt,f=new WeakMap,p=new Set,m,h=new WeakMap,g=new Set,_=new FinalizationRegistry(e=>g.delete(e)),v=!1;try{v=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function y(e,t){return v?new OffscreenCanvas(e,t):gn(`canvas`)}function b(e,t,n){let r=1,i=je(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);m===void 0&&(m=y(n,a));let o=t?y(n,a):m;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),u(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&u(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function x(e){return e.generateMipmaps}function S(t){e.generateMipmap(t)}function C(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function w(r,i,a,o,s,c=!1){if(r!==null){if(e[r]!==void 0)return e[r];u(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+r+`'`)}let l;o&&(l=t.get(`EXT_texture_norm16`),l||u(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let d=i;if(i===e.RED&&(a===e.FLOAT&&(d=e.R32F),a===e.HALF_FLOAT&&(d=e.R16F),a===e.UNSIGNED_BYTE&&(d=e.R8),a===e.UNSIGNED_SHORT&&l&&(d=l.R16_EXT),a===e.SHORT&&l&&(d=l.R16_SNORM_EXT)),i===e.RED_INTEGER&&(a===e.UNSIGNED_BYTE&&(d=e.R8UI),a===e.UNSIGNED_SHORT&&(d=e.R16UI),a===e.UNSIGNED_INT&&(d=e.R32UI),a===e.BYTE&&(d=e.R8I),a===e.SHORT&&(d=e.R16I),a===e.INT&&(d=e.R32I)),i===e.RG&&(a===e.FLOAT&&(d=e.RG32F),a===e.HALF_FLOAT&&(d=e.RG16F),a===e.UNSIGNED_BYTE&&(d=e.RG8),a===e.UNSIGNED_SHORT&&l&&(d=l.RG16_EXT),a===e.SHORT&&l&&(d=l.RG16_SNORM_EXT)),i===e.RG_INTEGER&&(a===e.UNSIGNED_BYTE&&(d=e.RG8UI),a===e.UNSIGNED_SHORT&&(d=e.RG16UI),a===e.UNSIGNED_INT&&(d=e.RG32UI),a===e.BYTE&&(d=e.RG8I),a===e.SHORT&&(d=e.RG16I),a===e.INT&&(d=e.RG32I)),i===e.RGB_INTEGER&&(a===e.UNSIGNED_BYTE&&(d=e.RGB8UI),a===e.UNSIGNED_SHORT&&(d=e.RGB16UI),a===e.UNSIGNED_INT&&(d=e.RGB32UI),a===e.BYTE&&(d=e.RGB8I),a===e.SHORT&&(d=e.RGB16I),a===e.INT&&(d=e.RGB32I)),i===e.RGBA_INTEGER&&(a===e.UNSIGNED_BYTE&&(d=e.RGBA8UI),a===e.UNSIGNED_SHORT&&(d=e.RGBA16UI),a===e.UNSIGNED_INT&&(d=e.RGBA32UI),a===e.BYTE&&(d=e.RGBA8I),a===e.SHORT&&(d=e.RGBA16I),a===e.INT&&(d=e.RGBA32I)),i===e.RGB&&(a===e.UNSIGNED_SHORT&&l&&(d=l.RGB16_EXT),a===e.SHORT&&l&&(d=l.RGB16_SNORM_EXT),a===e.UNSIGNED_INT_5_9_9_9_REV&&(d=e.RGB9_E5),a===e.UNSIGNED_INT_10F_11F_11F_REV&&(d=e.R11F_G11F_B10F)),i===e.RGBA){let t=c?Je:n.getTransfer(s);a===e.FLOAT&&(d=e.RGBA32F),a===e.HALF_FLOAT&&(d=e.RGBA16F),a===e.UNSIGNED_BYTE&&(d=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),a===e.UNSIGNED_SHORT&&l&&(d=l.RGBA16_EXT),a===e.SHORT&&l&&(d=l.RGBA16_SNORM_EXT),a===e.UNSIGNED_SHORT_4_4_4_4&&(d=e.RGBA4),a===e.UNSIGNED_SHORT_5_5_5_1&&(d=e.RGB5_A1)}return(d===e.R16F||d===e.R32F||d===e.RG16F||d===e.RG32F||d===e.RGBA16F||d===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),d}function T(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,u(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function E(e,t){return x(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function D(e){let t=new WeakRef(e);i.get(e).__ref=t,g.add(t),_.register(e,t,t)}function O(e){let t=i.get(e).__ref;t!==void 0&&(g.delete(t),_.unregister(t))}function k(e){j(e.target)}function A(e){ee(e.target)}function j(e){e.removeEventListener(`dispose`,k),O(e),re(e),e.isVideoTexture&&f.delete(e),e.isHTMLTexture&&p.delete(e)}function ee(e){e.removeEventListener(`dispose`,A),O(e),ie(e)}function ne(){for(let e of g){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?ee(t):j(t))}g.clear(),p.clear()}function re(e){let t=i.get(e);if(t.__webglInit===void 0)return;let n=e.source,r=h.get(n);if(r){let i=r[t.__cacheKey];i.usedTimes--,i.usedTimes===0&&M(e),Object.keys(r).length===0&&h.delete(n)}i.remove(e)}function M(t){let n=i.get(t);e.deleteTexture(n.__webglTexture);let r=t.source,a=h.get(r);delete a[n.__cacheKey],s.memory.textures--}function ie(t){let n=i.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let r=t.depthTexture;if(r&&r.renderTarget===t&&j(r),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=i.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),s.memory.textures--),i.remove(a[t])}i.remove(t)}let N=0;function ae(){N=0}function oe(){return N}function se(e){N=e}function ce(){let e=N;return e>=a.maxTextures&&u(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+a.maxTextures),N+=1,e}function le(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function ue(t,n){let a=i.get(t);if(t.isVideoTexture&&ke(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)u(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)u(`WebGLRenderer: Texture marked for update but image is incomplete`);else{be(a,t,n);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);r.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+n)}function de(t,n){let a=i.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?be(a,t,n):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),r.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+n))}function fe(t,n){let a=i.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?be(a,t,n):r.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+n)}function pe(t,n){let a=i.get(t);t.version>0&&a.__version!==t.version?xe(a,t,n):r.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+n)}let me={[ct]:e.REPEAT,[Ye]:e.CLAMP_TO_EDGE,[rn]:e.MIRRORED_REPEAT},he={[It]:e.NEAREST,[et]:e.NEAREST_MIPMAP_NEAREST,[jt]:e.NEAREST_MIPMAP_LINEAR,[Cn]:e.LINEAR,[Ge]:e.LINEAR_MIPMAP_NEAREST,[te]:e.LINEAR_MIPMAP_LINEAR},ge={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function _e(n,r){if(r.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(r.magFilter===1006||r.magFilter===1007||r.magFilter===1005||r.magFilter===1008||r.minFilter===1006||r.minFilter===1007||r.minFilter===1005||r.minFilter===1008)&&u(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,me[r.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,me[r.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,me[r.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,he[r.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,he[r.minFilter]),r.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,ge[r.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(r.magFilter===1003||r.minFilter!==1005&&r.minFilter!==1008||r.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(r.anisotropy>1||i.get(r).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(r.anisotropy,a.getMaxAnisotropy())),i.get(r).__currentAnisotropy=r.anisotropy}}}function P(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,k),D(n));let i=n.source,a=h.get(i);a===void 0&&(a={},h.set(i,a));let o=le(n);if(o!==t.__cacheKey){a[o]===void 0&&(a[o]={texture:e.createTexture(),usedTimes:0},s.memory.textures++,r=!0),a[o].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&M(n)),t.__cacheKey=o,t.__webglTexture=a[o].texture}return r}function ve(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ye(t,n,i,a){let o=t.updateRanges;if(o.length===0)r.texSubImage2D(e.TEXTURE_2D,0,0,0,n.width,n.height,i,a,n.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],r=o[e],i=t.start+t.count,a=ve(r.start,n.width,4),c=ve(t.start,n.width,4);r.start<=i+1&&a===c&&ve(r.start+r.count-1,n.width,4)===a?t.count=Math.max(t.count,r.start+r.count-t.start):(++s,o[s]=r)}o.length=s+1;let c=r.getParameter(e.UNPACK_ROW_LENGTH),l=r.getParameter(e.UNPACK_SKIP_PIXELS),u=r.getParameter(e.UNPACK_SKIP_ROWS);r.pixelStorei(e.UNPACK_ROW_LENGTH,n.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%n.width,d=Math.floor(c/n.width),f=l;r.pixelStorei(e.UNPACK_SKIP_PIXELS,u),r.pixelStorei(e.UNPACK_SKIP_ROWS,d),r.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,n.data)}t.clearUpdateRanges(),r.pixelStorei(e.UNPACK_ROW_LENGTH,c),r.pixelStorei(e.UNPACK_SKIP_PIXELS,l),r.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function be(t,s,c){let l=e.TEXTURE_2D;(s.isDataArrayTexture||s.isCompressedArrayTexture)&&(l=e.TEXTURE_2D_ARRAY),s.isData3DTexture&&(l=e.TEXTURE_3D);let d=P(t,s),f=s.source;r.bindTexture(l,t.__webglTexture,e.TEXTURE0+c);let m=i.get(f);if(f.version!==m.__version||d===!0){if(r.activeTexture(e.TEXTURE0+c),!(typeof ImageBitmap<`u`&&s.image instanceof ImageBitmap)){let t=n.getPrimaries(n.workingColorSpace),i=s.colorSpace===``?null:n.getPrimaries(s.colorSpace),a=s.colorSpace===``||t===i?e.NONE:e.BROWSER_DEFAULT_WEBGL;r.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,s.flipY),r.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,s.premultiplyAlpha),r.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,a)}r.pixelStorei(e.UNPACK_ALIGNMENT,s.unpackAlignment);let t=b(s.image,!1,a.maxTextureSize);t=Ae(s,t);let i=o.convert(s.format,s.colorSpace),h=o.convert(s.type),g=w(s.internalFormat,i,h,s.normalized,s.colorSpace,s.isVideoTexture);_e(l,s);let _,v=s.mipmaps,y=s.isVideoTexture!==!0,C=m.__version===void 0||d===!0,D=f.dataReady,O=E(s,t);if(s.isDepthTexture)g=T(s.format===Tt,s.type),C&&(y?r.texStorage2D(e.TEXTURE_2D,1,g,t.width,t.height):r.texImage2D(e.TEXTURE_2D,0,g,t.width,t.height,0,i,h,null));else if(s.isDataTexture){if(v.length>0){y&&C&&r.texStorage2D(e.TEXTURE_2D,O,g,v[0].width,v[0].height);for(let t=0,n=v.length;t<n;t++)_=v[t],y?D&&r.texSubImage2D(e.TEXTURE_2D,t,0,0,_.width,_.height,i,h,_.data):r.texImage2D(e.TEXTURE_2D,t,g,_.width,_.height,0,i,h,_.data);s.generateMipmaps=!1}else y?(C&&r.texStorage2D(e.TEXTURE_2D,O,g,t.width,t.height),D&&ye(s,t,i,h)):r.texImage2D(e.TEXTURE_2D,0,g,t.width,t.height,0,i,h,t.data)}else if(s.isCompressedTexture){if(s.isCompressedArrayTexture){y&&C&&r.texStorage3D(e.TEXTURE_2D_ARRAY,O,g,v[0].width,v[0].height,t.depth);for(let n=0,a=v.length;n<a;n++)if(_=v[n],s.format!==1023){if(i!==null){if(y){if(D){if(s.layerUpdates.size>0){let t=Ze(_.width,_.height,s.format,s.type);for(let a of s.layerUpdates){let o=_.data.subarray(a*t/_.data.BYTES_PER_ELEMENT,(a+1)*t/_.data.BYTES_PER_ELEMENT);r.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,n,0,0,a,_.width,_.height,1,i,o)}}else r.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,n,0,0,0,_.width,_.height,t.depth,i,_.data)}}else r.compressedTexImage3D(e.TEXTURE_2D_ARRAY,n,g,_.width,_.height,t.depth,0,_.data,0,0)}else u(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else y?D&&r.texSubImage3D(e.TEXTURE_2D_ARRAY,n,0,0,0,_.width,_.height,t.depth,i,h,_.data):r.texImage3D(e.TEXTURE_2D_ARRAY,n,g,_.width,_.height,t.depth,0,i,h,_.data);s.layerUpdates.size>0&&s.clearLayerUpdates()}else{y&&C&&r.texStorage2D(e.TEXTURE_2D,O,g,v[0].width,v[0].height);for(let t=0,n=v.length;t<n;t++)_=v[t],s.format===1023?y?D&&r.texSubImage2D(e.TEXTURE_2D,t,0,0,_.width,_.height,i,h,_.data):r.texImage2D(e.TEXTURE_2D,t,g,_.width,_.height,0,i,h,_.data):i===null?u(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):y?D&&r.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,_.width,_.height,i,_.data):r.compressedTexImage2D(e.TEXTURE_2D,t,g,_.width,_.height,0,_.data)}}else if(s.isDataArrayTexture){if(y){if(C&&r.texStorage3D(e.TEXTURE_2D_ARRAY,O,g,t.width,t.height,t.depth),D){if(s.layerUpdates.size>0){let n=Ze(t.width,t.height,s.format,s.type);for(let a of s.layerUpdates){let o=t.data.subarray(a*n/t.data.BYTES_PER_ELEMENT,(a+1)*n/t.data.BYTES_PER_ELEMENT);r.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,i,h,o)}s.clearLayerUpdates()}else r.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,i,h,t.data)}}else r.texImage3D(e.TEXTURE_2D_ARRAY,0,g,t.width,t.height,t.depth,0,i,h,t.data)}else if(s.isData3DTexture)y?(C&&r.texStorage3D(e.TEXTURE_3D,O,g,t.width,t.height,t.depth),D&&r.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,i,h,t.data)):r.texImage3D(e.TEXTURE_3D,0,g,t.width,t.height,t.depth,0,i,h,t.data);else if(s.isFramebufferTexture){if(C){if(y)r.texStorage2D(e.TEXTURE_2D,O,g,t.width,t.height);else{let n=t.width,a=t.height;for(let t=0;t<O;t++)r.texImage2D(e.TEXTURE_2D,t,g,n,a,0,i,h,null),n>>=1,a>>=1}}}else if(s.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),p.add(s),n.onpaint=e=>{let t=e.changedElements;for(let e of p)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(v.length>0){if(y&&C){let t=je(v[0]);r.texStorage2D(e.TEXTURE_2D,O,g,t.width,t.height)}for(let t=0,n=v.length;t<n;t++)_=v[t],y?D&&r.texSubImage2D(e.TEXTURE_2D,t,0,0,i,h,_):r.texImage2D(e.TEXTURE_2D,t,g,i,h,_);s.generateMipmaps=!1}else if(y){if(C){let n=je(t);r.texStorage2D(e.TEXTURE_2D,O,g,n.width,n.height)}D&&r.texSubImage2D(e.TEXTURE_2D,0,0,0,i,h,t)}else r.texImage2D(e.TEXTURE_2D,0,g,i,h,t);x(s)&&s.mipmapsAutoUpdate===!0&&S(l),m.__version=f.version,s.onUpdate&&s.onUpdate(s)}t.__version=s.version}function xe(t,s,c){if(s.image.length!==6)return;let l=P(t,s),d=s.source;r.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+c);let f=i.get(d);if(d.version!==f.__version||l===!0){r.activeTexture(e.TEXTURE0+c);let t=n.getPrimaries(n.workingColorSpace),i=s.colorSpace===``?null:n.getPrimaries(s.colorSpace),p=s.colorSpace===``||t===i?e.NONE:e.BROWSER_DEFAULT_WEBGL;r.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,s.flipY),r.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,s.premultiplyAlpha),r.pixelStorei(e.UNPACK_ALIGNMENT,s.unpackAlignment),r.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,p);let m=s.isCompressedTexture||s.image[0].isCompressedTexture,h=s.image[0]&&s.image[0].isDataTexture,g=[];for(let e=0;e<6;e++)!m&&!h?g[e]=b(s.image[e],!0,a.maxCubemapSize):g[e]=h?s.image[e].image:s.image[e],g[e]=Ae(s,g[e]);let _=g[0],v=o.convert(s.format,s.colorSpace),y=o.convert(s.type),C=w(s.internalFormat,v,y,s.normalized,s.colorSpace),D=s.isVideoTexture!==!0,O=f.__version===void 0||l===!0,k=d.dataReady,A=E(s,_);_e(e.TEXTURE_CUBE_MAP,s);let j;if(s.isDepthTexture){if(C=T(s.format===Tt,s.type),O){if(D)r.texStorage2D(e.TEXTURE_CUBE_MAP,1,C,_.width,_.height);else for(let t=0;t<6;t++)r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,C,_.width,_.height,0,v,y,null)}}else if(m){D&&O&&r.texStorage2D(e.TEXTURE_CUBE_MAP,A,C,_.width,_.height);for(let t=0;t<6;t++){j=g[t].mipmaps;for(let n=0;n<j.length;n++){let i=j[n];s.format===1023?D?k&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n,0,0,i.width,i.height,v,y,i.data):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n,C,i.width,i.height,0,v,y,i.data):v===null?u(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):D?k&&r.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n,0,0,i.width,i.height,v,i.data):r.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n,C,i.width,i.height,0,i.data)}}}else{if(j=s.mipmaps,D&&O){j.length>0&&A++;let t=je(g[0]);r.texStorage2D(e.TEXTURE_CUBE_MAP,A,C,t.width,t.height)}for(let t=0;t<6;t++)if(h){D?k&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g[t].width,g[t].height,v,y,g[t].data):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,C,g[t].width,g[t].height,0,v,y,g[t].data);for(let n=0;n<j.length;n++){let i=j[n].image[t].image;D?k&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,0,0,i.width,i.height,v,y,i.data):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,C,i.width,i.height,0,v,y,i.data)}}else{D?k&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,v,y,g[t]):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,C,v,y,g[t]);for(let n=0;n<j.length;n++){let i=j[n];D?k&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,0,0,v,y,i.image[t]):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,C,v,y,i.image[t])}}}x(s)&&s.mipmapsAutoUpdate===!0&&S(e.TEXTURE_CUBE_MAP),f.__version=d.version,s.onUpdate&&s.onUpdate(s)}t.__version=s.version}function F(t,n,a,s,l,u){let d=o.convert(a.format,a.colorSpace),f=o.convert(a.type),p=w(a.internalFormat,d,f,a.normalized,a.colorSpace),m=i.get(n),h=i.get(a);if(h.__renderTarget=n,!m.__hasExternalTextures){let t=Math.max(1,n.width>>u),i=Math.max(1,n.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?r.texImage3D(l,u,p,t,i,n.depth,0,d,f,null):r.texImage2D(l,u,p,t,i,0,d,f,null)}r.bindFramebuffer(e.FRAMEBUFFER,t),R(n)?c.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,s,l,h.__webglTexture,0,Oe(n)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,s,l,h.__webglTexture,u),r.bindFramebuffer(e.FRAMEBUFFER,null)}function Se(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=T(n.stencilBuffer,a),s=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;R(n)?c.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Oe(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Oe(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,s,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let a=t[i],s=o.convert(a.format,a.colorSpace),l=o.convert(a.type),u=w(a.internalFormat,s,l,a.normalized,a.colorSpace);R(n)?c.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Oe(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Oe(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function Ce(t,n,a){let o=n.isWebGLCubeRenderTarget===!0;if(r.bindFramebuffer(e.FRAMEBUFFER,t),!(n.depthTexture&&n.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let s=i.get(n.depthTexture);s.__renderTarget=n;let l=o?n.depthTexture.image[0]:n.depthTexture.image;s.__webglTexture&&l.width===n.width&&l.height===n.height||(l.width=n.width,l.height=n.height,n.depthTexture.needsUpdate=!0),o?pe(n.depthTexture,0):ue(n.depthTexture,0);let u=s.__webglTexture,d=Oe(n),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=n.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(n.depthTexture.format===1026)R(n)?c.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(n.depthTexture.format===1027)R(n)?c.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function we(t){let n=i.get(t),a=t.isWebGLCubeRenderTarget===!0;if(n.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(n.__depthDisposeCallback&&n.__depthDisposeCallback(),e){let t=()=>{delete n.__boundDepthTexture,delete n.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),n.__depthDisposeCallback=t}n.__boundDepthTexture=e}if(t.depthTexture&&!n.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)Ce(n.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?Ce(n.__webglFramebuffer[0],t,0):Ce(n.__webglFramebuffer,t,0)}else if(a){n.__webglDepthbuffer=[];for(let i=0;i<6;i++)if(r.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer[i]),n.__webglDepthbuffer[i]===void 0)n.__webglDepthbuffer[i]=e.createRenderbuffer(),Se(n.__webglDepthbuffer[i],t,!1);else{let r=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=n.__webglDepthbuffer[i];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,r,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?r.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer[0]):r.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer),n.__webglDepthbuffer===void 0)n.__webglDepthbuffer=e.createRenderbuffer(),Se(n.__webglDepthbuffer,t,!1);else{let r=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,i=n.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,i),e.framebufferRenderbuffer(e.FRAMEBUFFER,r,e.RENDERBUFFER,i)}r.bindFramebuffer(e.FRAMEBUFFER,null)}function Te(t,n,r){let a=i.get(t);n!==void 0&&F(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),r!==void 0&&we(t)}function I(t){let n=t.texture,a=i.get(t),c=i.get(n);t.addEventListener(`dispose`,A),D(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=n.version,s.memory.textures++),u){a.__webglFramebuffer=[];for(let t=0;t<6;t++)if(n.mipmaps.length>0){a.__webglFramebuffer[t]=[];for(let r=0;r<n.mipmaps.length;r++)a.__webglFramebuffer[t][r]=e.createFramebuffer()}else a.__webglFramebuffer[t]=e.createFramebuffer()}else{if(n.mipmaps.length>0){a.__webglFramebuffer=[];for(let t=0;t<n.mipmaps.length;t++)a.__webglFramebuffer[t]=e.createFramebuffer()}else a.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=i.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),s.memory.textures++)}if(t.samples>0&&R(t)===!1){a.__webglMultisampledFramebuffer=e.createFramebuffer(),a.__webglColorRenderbuffer=[],r.bindFramebuffer(e.FRAMEBUFFER,a.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];a.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,a.__webglColorRenderbuffer[n]);let i=o.convert(r.format,r.colorSpace),s=o.convert(r.type),c=w(r.internalFormat,i,s,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=Oe(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,a.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(a.__webglDepthRenderbuffer=e.createRenderbuffer(),Se(a.__webglDepthRenderbuffer,t,!0)),r.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){r.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),_e(e.TEXTURE_CUBE_MAP,n);for(let r=0;r<6;r++)if(n.mipmaps.length>0)for(let i=0;i<n.mipmaps.length;i++)F(a.__webglFramebuffer[r][i],t,n,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+r,i);else F(a.__webglFramebuffer[r],t,n,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+r,0);x(n)?S(e.TEXTURE_CUBE_MAP):n.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,n.mipmaps.length-1),r.unbindTexture()}else if(d){for(let n=0,o=l.length;n<o;n++){let o=l[n],s=i.get(o),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),r.bindTexture(c,s.__webglTexture),_e(c,o),F(a.__webglFramebuffer,t,o,e.COLOR_ATTACHMENT0+n,c,0),x(o)&&S(c)}r.unbindTexture()}else{let i=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(i=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),r.bindTexture(i,c.__webglTexture),_e(i,n),n.mipmaps.length>0)for(let r=0;r<n.mipmaps.length;r++)F(a.__webglFramebuffer[r],t,n,e.COLOR_ATTACHMENT0,i,r);else F(a.__webglFramebuffer,t,n,e.COLOR_ATTACHMENT0,i,0);x(n)?S(i):n.mipmaps.length>0&&e.texParameteri(i,e.TEXTURE_MAX_LEVEL,n.mipmaps.length-1),r.unbindTexture()}t.depthBuffer&&we(t)}function L(e){let t=e.textures;for(let n=0,a=t.length;n<a;n++){let a=t[n];if(x(a)&&a.mipmapsAutoUpdate===!0){let t=C(e),n=i.get(a).__webglTexture;r.bindTexture(t,n),S(t),r.unbindTexture()}}}let Ee=[];function De(t){if(t.samples>0){if(R(t)===!1){let n=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,c=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=i.get(t),d=n.length>1;if(d)for(let t=0;t<n.length;t++)r.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),r.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);r.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?r.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):r.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let r=0;r<n.length;r++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[r]);let t=i.get(n[r]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),l===!0&&(Ee.length=0,Ee.push(e.COLOR_ATTACHMENT0+r),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&Ee.push(c),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Ee))}if(r.bindFramebuffer(e.READ_FRAMEBUFFER,null),r.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<n.length;t++){r.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=i.get(n[t]).__webglTexture;r.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}r.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&l){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function Oe(e){return Math.min(a.maxSamples,e.samples)}function R(e){let n=i.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function ke(e){let t=s.render.frame;f.get(e)!==t&&(f.set(e,t),e.update())}function Ae(e,t){let r=e.colorSpace,i=e.format,a=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||r!==`srgb-linear`&&r!==``&&(n.getTransfer(r)===`srgb`?(i!==1023||a!==1009)&&u(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):en(`WebGLTextures: Unsupported texture color space:`,r)),t}function je(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(d.width=e.naturalWidth||e.width,d.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(d.width=e.displayWidth,d.height=e.displayHeight):(d.width=e.width,d.height=e.height),d}this.allocateTextureUnit=ce,this.resetTextureUnits=ae,this.getTextureUnits=oe,this.setTextureUnits=se,this.setTexture2D=ue,this.setTexture2DArray=de,this.setTexture3D=fe,this.setTextureCube=pe,this.rebindTextures=Te,this.setupRenderTarget=I,this.updateRenderTargetMipmap=L,this.updateMultisampleRenderTarget=De,this.setupDepthRenderbuffer=we,this.setupFrameBufferTexture=F,this.useMultisampledRTT=R,this.dispose=ne}function oo(e,t){function r(r,i=``){let a,o=n.getTransfer(i);if(r===1009)return e.UNSIGNED_BYTE;if(r===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(r===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(r===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(r===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(r===1010)return e.BYTE;if(r===1011)return e.SHORT;if(r===1012)return e.UNSIGNED_SHORT;if(r===1013)return e.INT;if(r===1014)return e.UNSIGNED_INT;if(r===1015)return e.FLOAT;if(r===1016)return e.HALF_FLOAT;if(r===1021)return e.ALPHA;if(r===1022)return e.RGB;if(r===1023)return e.RGBA;if(r===1026)return e.DEPTH_COMPONENT;if(r===1027)return e.DEPTH_STENCIL;if(r===1028)return e.RED;if(r===1029)return e.RED_INTEGER;if(r===1030)return e.RG;if(r===1031)return e.RG_INTEGER;if(r===1033)return e.RGBA_INTEGER;if(r===33776||r===33777||r===33778||r===33779){if(o===`srgb`){if(a=t.get(`WEBGL_compressed_texture_s3tc_srgb`),a!==null){if(r===33776)return a.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(r===33777)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(r===33778)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(r===33779)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(a=t.get(`WEBGL_compressed_texture_s3tc`),a!==null){if(r===33776)return a.COMPRESSED_RGB_S3TC_DXT1_EXT;if(r===33777)return a.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(r===33778)return a.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(r===33779)return a.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(r===35840||r===35841||r===35842||r===35843){if(a=t.get(`WEBGL_compressed_texture_pvrtc`),a!==null){if(r===35840)return a.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(r===35841)return a.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(r===35842)return a.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(r===35843)return a.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(r===36196||r===37492||r===37496||r===37488||r===37489||r===37490||r===37491){if(a=t.get(`WEBGL_compressed_texture_etc`),a!==null){if(r===36196||r===37492)return o===`srgb`?a.COMPRESSED_SRGB8_ETC2:a.COMPRESSED_RGB8_ETC2;if(r===37496)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:a.COMPRESSED_RGBA8_ETC2_EAC;if(r===37488)return a.COMPRESSED_R11_EAC;if(r===37489)return a.COMPRESSED_SIGNED_R11_EAC;if(r===37490)return a.COMPRESSED_RG11_EAC;if(r===37491)return a.COMPRESSED_SIGNED_RG11_EAC}else return null}if(r===37808||r===37809||r===37810||r===37811||r===37812||r===37813||r===37814||r===37815||r===37816||r===37817||r===37818||r===37819||r===37820||r===37821){if(a=t.get(`WEBGL_compressed_texture_astc`),a!==null){if(r===37808)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:a.COMPRESSED_RGBA_ASTC_4x4_KHR;if(r===37809)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:a.COMPRESSED_RGBA_ASTC_5x4_KHR;if(r===37810)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:a.COMPRESSED_RGBA_ASTC_5x5_KHR;if(r===37811)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:a.COMPRESSED_RGBA_ASTC_6x5_KHR;if(r===37812)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:a.COMPRESSED_RGBA_ASTC_6x6_KHR;if(r===37813)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:a.COMPRESSED_RGBA_ASTC_8x5_KHR;if(r===37814)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:a.COMPRESSED_RGBA_ASTC_8x6_KHR;if(r===37815)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:a.COMPRESSED_RGBA_ASTC_8x8_KHR;if(r===37816)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:a.COMPRESSED_RGBA_ASTC_10x5_KHR;if(r===37817)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:a.COMPRESSED_RGBA_ASTC_10x6_KHR;if(r===37818)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:a.COMPRESSED_RGBA_ASTC_10x8_KHR;if(r===37819)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:a.COMPRESSED_RGBA_ASTC_10x10_KHR;if(r===37820)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:a.COMPRESSED_RGBA_ASTC_12x10_KHR;if(r===37821)return o===`srgb`?a.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:a.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(r===36492||r===36494||r===36495){if(a=t.get(`EXT_texture_compression_bptc`),a!==null){if(r===36492)return o===`srgb`?a.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:a.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(r===36494)return a.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(r===36495)return a.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(r===36283||r===36284||r===36285||r===36286){if(a=t.get(`EXT_texture_compression_rgtc`),a!==null){if(r===36283)return a.COMPRESSED_RED_RGTC1_EXT;if(r===36284)return a.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(r===36285)return a.COMPRESSED_RED_GREEN_RGTC2_EXT;if(r===36286)return a.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return r===1020?e.UNSIGNED_INT_24_8:e[r]===void 0?null:e[r]}return{convert:r}}var so=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,co=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,lo=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new Wn(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new Wt({vertexShader:so,fragmentShader:co,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new U(new f(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},uo=class extends $e{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,d=null,f=null,p=null,m=null,h=typeof XRWebGLBinding<`u`,g=new lo,_={},v=t.getContextAttributes(),y=null,b=null,x=[],S=[],C=new zt,w=null,T=null,E=new er;E.viewport=new fn;let D=new er;D.viewport=new fn;let O=[E,D],A=new k,j=null,ee=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=x[e];return t===void 0&&(t=new Rn,x[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=x[e];return t===void 0&&(t=new Rn,x[e]=t),t.getGripSpace()},this.getHand=function(e){let t=x[e];return t===void 0&&(t=new Rn,x[e]=t),t.getHandSpace()};function te(e){let t=S.indexOf(e.inputSource);if(t===-1)return;let n=x[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function ne(){r.removeEventListener(`select`,te),r.removeEventListener(`selectstart`,te),r.removeEventListener(`selectend`,te),r.removeEventListener(`squeeze`,te),r.removeEventListener(`squeezestart`,te),r.removeEventListener(`squeezeend`,te),r.removeEventListener(`end`,ne),r.removeEventListener(`inputsourceschange`,re);for(let e=0;e<x.length;e++){let t=S[e];t!==null&&(S[e]=null,x[e].disconnect(t))}j=null,ee=null,g.reset();for(let e in _)delete _[e];if(e.setRenderTarget(y),p=null,f=null,d=null,r=null,b=null,oe.stop(),n.isPresenting=!1,e.setPixelRatio(w),e.setSize(C.width,C.height,!1),T!==null){let e=T.camera;e.fov=T.fov,e.zoom=T.zoom,e.updateProjectionMatrix(),T=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&u(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&u(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return f===null?p:f},this.getBinding=function(){return d===null&&h&&(d=new XRWebGLBinding(r,t)),d},this.getFrame=function(){return m},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(y=e.getRenderTarget(),r.addEventListener(`select`,te),r.addEventListener(`selectstart`,te),r.addEventListener(`selectend`,te),r.addEventListener(`squeeze`,te),r.addEventListener(`squeezestart`,te),r.addEventListener(`squeezeend`,te),r.addEventListener(`end`,ne),r.addEventListener(`inputsourceschange`,re),v.xrCompatible!==!0&&await t.makeXRCompatible(),w=e.getPixelRatio(),e.getSize(C),h&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;v.depth&&(o=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=v.stencil?Tt:vt,a=v.stencil?we:bt);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};d=this.getBinding(),f=d.createProjectionLayer(s),r.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),b=new ft(f.textureWidth,f.textureHeight,{format:ue,type:Ve,depthTexture:new vn(f.textureWidth,f.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let n={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:i};p=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),b=new ft(p.framebufferWidth,p.framebufferHeight,{format:ue,type:Ve,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}b.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),oe.setContext(r),oe.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function re(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=S.indexOf(n);r>=0&&(S[r]=null,x[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=S.indexOf(n);if(r===-1){for(let e=0;e<x.length;e++)if(e>=S.length){S.push(n),r=e;break}else if(S[e]===null){S[e]=n,r=e;break}if(r===-1)break}let i=x[r];i&&i.connect(n)}}function M(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;g.texture!==null&&(g.depthNear>0&&(t=g.depthNear),g.depthFar>0&&(n=g.depthFar)),A.near=D.near=E.near=t,A.far=D.far=E.far=n,(j!==A.near||ee!==A.far)&&(r.updateRenderState({depthNear:A.near,depthFar:A.far}),j=A.near,ee=A.far),A.layers.mask=e.layers.mask|6,E.layers.mask=A.layers.mask&-5,D.layers.mask=A.layers.mask&-3;let i=e.parent,a=A.cameras;M(A,i);for(let e=0;e<a.length;e++)M(a[e],i);A.projectionMatrix.copy(E.projectionMatrix),A.projectionMatrixInverse.copy(E.projectionMatrixInverse),T===null&&e.isPerspectiveCamera&&(T={camera:e,fov:e.fov,zoom:e.zoom}),ie(e,A,i)};function ie(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=ve*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return A},this.getFoveation=function(){if(f!==null||p!==null)return s},this.setFoveation=function(e){s=e,f!==null&&(f.fixedFoveation=e),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=e)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(A)},this.getCameraTexture=function(e){return _[e]};let N=null;function ae(t,i){if(l=i.getViewerPose(c||a),m=i,l!==null){let t=l.views;p!==null&&(e.setRenderTargetFramebuffer(b,p.framebuffer),e.setRenderTarget(b));let i=!1;t.length!==A.cameras.length&&(A.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(p!==null)a=p.getViewport(r);else{let t=d.getViewSubImage(f,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(b,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(b))}let o=O[n];o===void 0&&(o=new er,o.layers.enable(n),o.viewport=new fn,O[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(A.matrix.copy(o.matrix),A.matrix.decompose(A.position,A.quaternion,A.scale)),i===!0&&A.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&h){d=n.getBinding();let e=d.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&g.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&h){e.state.unbindTexture(),d=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=_[n];e||(e=new Wn,_[n]=e);let t=d.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<x.length;e++){let t=S[e],n=x[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}N&&N(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),m=null}let oe=new lr;oe.setAnimationLoop(ae),this.setAnimationLoop=function(e){N=e},this.dispose=function(){}}},fo=new ln,po=new W;po.set(-1,0,0,0,1,0,0,0,1);function mo(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,Un(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(fo.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(po),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function ho(e,t,n,r){let i={},a={};function o(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])}function s(e,n){let o=i[e.id];o===void 0&&(h(e),o=c(e),i[e.id]=o,e.addEventListener(`dispose`,_));let s=n.program;r.updateUBOMapping(e,s);let u=t.render.frame;a[e.id]!==u&&(l(e),a[e.id]=u)}function c(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}function l(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)d(t[n],e,n,a);else d(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function d(t,n,r,i){if(p(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=g(i,!0);f(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else f(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function f(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function p(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)m(i[n],e,n)===!0&&(t=!0);return t}return m(i,r,a)}function m(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function h(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=o[e],r=g(t,s),i=n%16,a=i%r.boundary,l=i+a;n+=a,l!==0&&16-l<r.storage&&(n+=16-l),e===0&&(c=n),n+=r.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function g(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?u(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):u(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function _(t){let n=t.target;n.removeEventListener(`dispose`,_),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function v(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}return{bind:o,update:s,dispose:v}}var go=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),_o=null;function vo(){return _o===null&&(_o=new pt(go,16,16,zn,Yt),_o.name=`DFG_LUT`,_o.minFilter=Cn,_o.magFilter=Cn,_o.wrapS=Ye,_o.wrapT=Ye,_o.generateMipmaps=!1,_o.needsUpdate=!0),_o}var yo=class{constructor(e={}){let{canvas:t=Ct(),context:r=null,depth:i=!0,stencil:a=!1,alpha:o=!1,antialias:s=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:d=`default`,failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:p=!1,outputBufferType:m=Ve}=e;this.isWebGLRenderer=!0;let h;if(r!==null){if(typeof WebGLRenderingContext<`u`&&r instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);h=r.getContextAttributes().alpha}else h=o;let g=m,_=new Set([me,_t,Qe]),v=new Set([Ve,bt,Tn,we,Pn,sn]),y=new Uint32Array(4),b=new Int32Array(4),x={textures:[],min:[],max:[],resolution:[]},S=null,C=null,w=[],T=[],E=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let D=this,O=!1,k=null,A=null,j=null,ee=null;this._outputColorSpace=_e;let ne=0,re=0,M=null,ie=-1,N=null,ae=new fn,oe=new fn,se=null,ce=new I(0),le=0,ue=t.width,de=t.height,fe=1,pe=null,he=null,ge=new fn(0,0,ue,de),P=new fn(0,0,ue,de),ve=!1,ye=new Yn,be=new Me,xe=!1,F=!1,Se=new ln,Ce=new H,Te=new fn,L={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Ee=!1;function De(){return M===null?fe:1}let R=r;function ke(e,n){return t.getContext(e,n)}let Ae,je,z,Ne,B,V,Pe,Fe,Ie,Le,Re,ze,Be,He,Ue,We,Ge,Ke,qe,Je,Ye,Xe,Ze;try{let e={alpha:!0,depth:i,stencil:a,antialias:s,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:d,failIfMajorPerformanceCaveat:f};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,tt,!1),t.addEventListener(`webglcontextrestored`,nt,!1),t.addEventListener(`webglcontextcreationerror`,rt,!1),R===null){let t=`webgl2`;if(R=ke(t,e),R===null)throw ke(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}$e()}catch(e){throw t.removeEventListener(`webglcontextlost`,tt,!1),t.removeEventListener(`webglcontextrestored`,nt,!1),t.removeEventListener(`webglcontextcreationerror`,rt,!1),en(`WebGLRenderer: `+e.message),e}function $e(){Ae=new Rr(R),Ae.init(),Ye=new oo(R,Ae),je=new vr(R,Ae,e,Ye),z=new io(R,Ae),je.reversedDepthBuffer&&p&&z.buffers.depth.setReversed(!0),A=R.createFramebuffer(),j=R.createFramebuffer(),ee=R.createFramebuffer(),Ne=new Vr(R),B=new Ra,V=new ao(R,Ae,z,B,je,Ye,Ne),Pe=new Lr(D),Fe=new ur(R),Xe=new gr(R,Fe),Ie=new zr(R,Fe,Ne,Xe),Le=new Ur(R,Ie,Fe,Xe,Ne),Ke=new Hr(R,je,V),Ue=new yr(B),Re=new La(D,Pe,Ae,je,Xe,Ue),ze=new mo(D,B),Be=new Ha,He=new Ya(Ae),Ge=new hr(D,Pe,z,Le,h,c),We=new ro(D,Le,je),Ze=new ho(R,Ne,je,z),qe=new _r(R,Ae,Ne),Je=new Br(R,Ae,Ne),Ne.programs=Re.programs,D.capabilities=je,D.extensions=Ae,D.properties=B,D.renderLists=Be,D.shadowMap=We,D.state=z,D.info=Ne}g!==1009&&(E=new Gr(g,t.width,t.height,s,i,a));let et=new uo(D,R);this.xr=et,this.getContext=function(){return R},this.getContextAttributes=function(){return R.getContextAttributes()},this.forceContextLoss=function(){let e=Ae.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Ae.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return fe},this.setPixelRatio=function(e){e!==void 0&&(fe=e,this.setSize(ue,de,!1))},this.getSize=function(e){return e.set(ue,de)},this.setSize=function(e,n,r=!0){et.isPresenting?u(`WebGLRenderer: Can't change size while VR device is presenting.`):(ue=e,de=n,t.width=Math.floor(e*fe),t.height=Math.floor(n*fe),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),E!==null&&E.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ue*fe,de*fe).floor()},this.setDrawingBufferSize=function(e,n,r){ue=e,de=n,fe=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(g===1009)en(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){u(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}E.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(ae)},this.getViewport=function(e){return e.copy(ge)},this.setViewport=function(e,t,n,r){e.isVector4?ge.set(e.x,e.y,e.z,e.w):ge.set(e,t,n,r),z.viewport(ae.copy(ge).multiplyScalar(De()).round())},this.getScissor=function(e){return e.copy(P)},this.setScissor=function(e,t,n,r){e.isVector4?P.set(e.x,e.y,e.z,e.w):P.set(e,t,n,r),z.scissor(oe.copy(P).multiplyScalar(De()).round())},this.getScissorTest=function(){return ve},this.setScissorTest=function(e){z.setScissorTest(ve=e)},this.setOpaqueSort=function(e){pe=e},this.setTransparentSort=function(e){he=e},this.getClearColor=function(e){return e.copy(Ge.getClearColor())},this.setClearColor=function(){Ge.setClearColor(...arguments)},this.getClearAlpha=function(){return Ge.getClearAlpha()},this.setClearAlpha=function(){Ge.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(M!==null){let t=M.texture.format;e=_.has(t)}if(e){let e=M.texture.type,t=v.has(e),n=Ge.getClearColor(),r=Ge.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(y[0]=i,y[1]=a,y[2]=o,y[3]=r,R.clearBufferuiv(R.COLOR,0,y)):(b[0]=i,b[1]=a,b[2]=o,b[3]=r,R.clearBufferiv(R.COLOR,0,b))}else r|=R.COLOR_BUFFER_BIT}t&&(r|=R.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=R.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),r!==0&&R.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),k=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,tt,!1),t.removeEventListener(`webglcontextrestored`,nt,!1),t.removeEventListener(`webglcontextcreationerror`,rt,!1),Ge.dispose(),Be.dispose(),He.dispose(),V.dispose(),B.dispose(),Pe.dispose(),Le.dispose(),Ie.dispose(),Xe.dispose(),Ze.dispose(),Re.dispose(),et.dispose(),et.removeEventListener(`sessionstart`,dt),et.removeEventListener(`sessionend`,pt),mt.stop()};function tt(e){e.preventDefault(),st(`WebGLRenderer: Context Lost.`),O=!0}function nt(){st(`WebGLRenderer: Context Restored.`),O=!1;let e=Ne.autoReset,t=We.enabled,n=We.autoUpdate,r=We.needsUpdate,i=We.type;$e(),Ne.autoReset=e,We.enabled=t,We.autoUpdate=n,We.needsUpdate=r,We.type=i}function rt(e){en(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function it(e){let t=e.target;t.removeEventListener(`dispose`,it),at(t)}function at(e){ot(e),B.remove(e)}function ot(e){let t=B.get(e).programs;t!==void 0&&(t.forEach(function(e){Re.releaseProgram(e)}),e.isShaderMaterial&&Re.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=L);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=Ot(e,t,n,r,i);z.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=Ie.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;Xe.setup(i,r,s,n,c);let h,g=qe;if(c!==null&&(h=Fe.get(c),g=Je,g.setIndex(h)),i.isMesh)r.wireframe===!0?(z.setLineWidth(r.wireframeLinewidth*De()),g.setMode(R.LINES)):g.setMode(R.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),z.setLineWidth(e*De()),i.isLineSegments?g.setMode(R.LINES):i.isLineLoop?g.setMode(R.LINE_LOOP):g.setMode(R.LINE_STRIP)}else i.isPoints?g.setMode(R.POINTS):i.isSprite&&g.setMode(R.TRIANGLES);if(i.isBatchedMesh){if(Ae.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?Fe.get(c).bytesPerElement:1,o=B.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(R,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function ct(e,t,n,r){k!==null&&e.isNodeMaterial&&k.setObject(r,e),xe===!0&&Ue.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,wt(e,t,r),e.side=0,e.needsUpdate=!0,wt(e,t,r),e.side=2):wt(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),k!==null&&k.renderStart(e,t,n),C=He.get(n),C.init(t),T.push(C),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(C.pushLight(e),e.castShadow&&C.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(C.pushLight(e),e.castShadow&&C.pushShadow(e))}),C.setupLights(),k!==null&&k.updateLights(C.state.lightsArray),F=this.localClippingEnabled,xe=Ue.init(this.clippingPlanes,F),xe===!0&&Ue.setGlobalState(this.clippingPlanes,t),k!==null&&We.render(C.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];ct(o,n,t,e),r.add(o)}else ct(i,n,t,e),r.add(i)}}),C=T.pop(),k!==null&&k.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=B.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Ae.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let lt=null;function ut(e){lt&&lt(e)}function dt(){mt.stop()}function pt(){mt.start()}let mt=new lr;mt.setAnimationLoop(ut),typeof self<`u`&&mt.setContext(self),this.setAnimationLoop=function(e){lt=e,et.setAnimationLoop(e),e===null?mt.stop():mt.start()},et.addEventListener(`sessionstart`,dt),et.addEventListener(`sessionend`,pt),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){en(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(O===!0)return;k!==null&&k.renderStart(e,t);let n=et.enabled===!0&&et.isPresenting===!0,r=E!==null&&(M===null||n)&&E.begin(D,M);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),et.enabled===!0&&et.isPresenting===!0&&(E===null||E.isCompositing()===!1)&&(et.cameraAutoUpdate===!0&&et.updateCamera(t),t=et.getCamera()),e.isScene===!0&&e.onBeforeRender(D,e,t,M),C=He.get(e,T.length),C.init(t),C.state.textureUnits=V.getTextureUnits(),T.push(C),Se.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?be.setFromArrayCamera(t):ye.setFromProjectionMatrix(Se,kn,t.reversedDepth),F=this.localClippingEnabled,xe=Ue.init(this.clippingPlanes,F),S=Be.get(e,w.length),S.init(),w.push(S),this.info.render.frame++,et.enabled===!0&&et.isPresenting===!0){let e=D.xr.getDepthSensingMesh();e!==null&&ht(e,t,-1/0,D.sortObjects)}ht(e,t,0,D.sortObjects),S.finish(),k!==null&&k.updateLights(C.state.lightsArray),D.sortObjects===!0&&S.sort(pe,he),Ee=et.enabled===!1||et.isPresenting===!1||et.hasDepthSensing()===!1,Ee&&Ge.addToRenderList(S,e),this.info.autoReset===!0&&this.info.reset(),xe===!0&&Ue.beginShadows();let i=C.state.shadowsArray;if(We.render(i,e,t),xe===!0&&Ue.endShadows(),(r&&E.hasRenderPass())===!1){let n=S.opaque,r=S.transmissive;if(C.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++){let a=i[t];vt(n,r,e,a)}Ee&&Ge.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];gt(S,e,n,n.viewport)}}else r.length>0&&vt(n,r,e,t),Ee&&Ge.render(e),gt(S,e,t)}M!==null&&re===0&&(V.updateMultisampleRenderTarget(M),V.updateRenderTargetMipmap(M)),r&&E.end(D),e.isScene===!0&&e.onAfterRender(D,e,t),Xe.resetDefaultState(),ie=-1,N=null,T.pop(),T.length>0?(C=T[T.length-1],V.setTextureUnits(C.state.textureUnits),xe===!0&&Ue.setGlobalState(D.clippingPlanes,C.state.camera)):C=null,w.pop(),S=w.length>0?w[w.length-1]:null,k!==null&&k.renderEnd()};function ht(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)C.pushLight(e),e.castShadow&&C.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?be:ye;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&Te.setFromMatrixPosition(e.matrixWorld).applyMatrix4(Se);let i=Le.update(e),a=e.material;a.visible&&S.push(e,i,a,n,Te.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?be:ye;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=Le.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),Te.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),Te.copy(e.boundingSphere.center)),Te.applyMatrix4(e.matrixWorld).applyMatrix4(Se)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&S.push(e,i,c,n,Te.z,s,t)}}else a.visible&&S.push(e,i,a,n,Te.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)ht(i[e],t,n,r)}function gt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;C.setupLightsView(n),xe===!0&&Ue.setGlobalState(D.clippingPlanes,n),r&&z.viewport(ae.copy(r)),i.length>0&&yt(i,t,n),a.length>0&&yt(a,t,n),o.length>0&&yt(o,t,n),z.buffers.depth.setTest(!0),z.buffers.depth.setMask(!0),z.buffers.color.setMask(!0),z.setPolygonOffset(!1)}function vt(e,t,r,i){if((r.isScene===!0?r.overrideMaterial:null)!==null)return;if(C.state.transmissionRenderTarget[i.id]===void 0){let e=Ae.has(`EXT_color_buffer_half_float`)||Ae.has(`EXT_color_buffer_float`);C.state.transmissionRenderTarget[i.id]=new ft(1,1,{generateMipmaps:!0,type:e?Yt:Ve,minFilter:te,samples:Math.max(4,je.samples),stencilBuffer:a,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:n.workingColorSpace})}let o=C.state.transmissionRenderTarget[i.id],s=i.viewport||ae;o.setSize(s.z*D.transmissionResolutionScale,s.w*D.transmissionResolutionScale);let c=D.getRenderTarget(),l=D.getActiveCubeFace(),u=D.getActiveMipmapLevel();D.setRenderTarget(o),D.getClearColor(ce),le=D.getClearAlpha(),le<1&&D.setClearColor(16777215,.5),D.clear(),Ee&&Ge.render(r);let d=D.toneMapping;D.toneMapping=0;let f=i.viewport;if(i.viewport!==void 0&&(i.viewport=void 0),C.setupLightsView(i),xe===!0&&Ue.setGlobalState(D.clippingPlanes,i),yt(e,r,i),V.updateMultisampleRenderTarget(o),V.updateRenderTargetMipmap(o),Ae.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let n=0,a=t.length;n<a;n++){let{object:a,geometry:o,material:s,group:c}=t[n];if(s.side===2&&a.layers.test(i.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,xt(a,r,i,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(V.updateMultisampleRenderTarget(o),V.updateRenderTargetMipmap(o))}D.setRenderTarget(c,l,u),D.setClearColor(ce,le),f!==void 0&&(i.viewport=f),D.toneMapping=d}function yt(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&xt(o,t,n,s,l,c)}}function xt(e,t,n,r,i,a){k!==null&&i.isNodeMaterial&&k.setObject(e,i),e.onBeforeRender(D,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(D,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,D.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,D.renderBufferDirect(n,t,r,i,e,a),i.side=2):D.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(D,t,n,r,i,a)}function St(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function wt(e,t,n){t.isScene!==!0&&(t=L);let r=B.get(e),i=C.state.lights,a=C.state.shadowsArray,o=i.state.version,s=Re.getParameters(e,i.state,a,t,n,C.state.lightProbeGridArray),c=Re.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Pe.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,it),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return Dt(e,s),d}else s.uniforms=Re.getUniforms(e),k!==null&&e.isNodeMaterial&&k.build(e,n,s),e.onBeforeCompile(s,D),d=Re.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Ue.uniform),Dt(e,s),r.needsLights=At(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=St(C.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function Tt(e,t,n,r,i){let a=B.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=wt(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function Et(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=ea.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function Dt(e,t){let n=B.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function Ot(e,t,r,i,a){t.isScene!==!0&&(t=L),V.resetTextureUnits();let o=t.fog,s=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?t.environment:null,c=M===null?D.outputColorSpace:M.isXRRenderTarget===!0?M.texture.colorSpace:n.workingColorSpace,l=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,u=Pe.get(i.envMap||s,l),d=i.vertexColors===!0&&!!r.attributes.color&&r.attributes.color.itemSize===4,f=!!r.attributes.tangent&&(!!i.normalMap||i.anisotropy>0),p=!!r.morphAttributes.position,m=!!r.morphAttributes.normal,h=!!r.morphAttributes.color,g=0;i.toneMapped&&(M===null||M.isXRRenderTarget===!0)&&(g=D.toneMapping);let _=r.morphAttributes.position||r.morphAttributes.normal||r.morphAttributes.color,v=_===void 0?0:_.length,y=B.get(i),b=C.state.lights;if(xe===!0&&(F===!0||e!==N)){let t=e===N&&i.id===ie;Ue.setState(i,e,t)}let S=!1,w=!1;i.version===y.__version?y.needsLights&&y.lightsStateVersion!==b.state.version||a.isBatchedMesh&&y.batching===!1||!a.isBatchedMesh&&y.batching===!0||a.isBatchedMesh&&y.batchingColor===!0&&a._colorsTexture===null||a.isBatchedMesh&&y.batchingColor===!1&&a._colorsTexture!==null||a.isInstancedMesh&&y.instancing===!1||!a.isInstancedMesh&&y.instancing===!0||a.isSkinnedMesh&&y.skinning===!1||!a.isSkinnedMesh&&y.skinning===!0||a.isInstancedMesh&&y.instancingColor===!0&&a.instanceColor===null||a.isInstancedMesh&&y.instancingColor===!1&&a.instanceColor!==null||a.isInstancedMesh&&y.instancingMorph===!0&&a.morphTexture===null||a.isInstancedMesh&&y.instancingMorph===!1&&a.morphTexture!==null?S=!0:y.envMap===u?i.fog===!0&&y.fog!==o||y.numClippingPlanes!==void 0&&(y.numClippingPlanes!==Ue.numPlanes||y.numIntersection!==Ue.numIntersection)?S=!0:y.vertexAlphas===d&&y.vertexTangents===f&&y.morphTargets===p&&y.morphNormals===m&&y.morphColors===h&&y.morphTargetsCount===v&&y.numLightProbeGrids===St(C.state.lightProbeGridArray)?(y.outputColorSpace!==c||y.toneMapping!==g)&&(w=!0):S=!0:S=!0:(S=!0,y.__version=i.version);let T=y.currentProgram;(S===!0||w===!0)&&(T=w===!0?Tt(i,t,a,c,g):wt(i,t,a),k&&i.isNodeMaterial&&k.onUpdateProgram(i,T,y));let E=!1,O=!1,A=!1,j=T.getUniforms(),ee=y.uniforms;if(z.useProgram(T.program)&&(E=!0,O=!0,A=!0),i.id!==ie&&(ie=i.id,O=!0),E||N!==e){z.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),j.setValue(R,`projectionMatrix`,e.projectionMatrix),j.setValue(R,`viewMatrix`,e.matrixWorldInverse);let t=j.map.cameraPosition;t!==void 0&&t.setValue(R,Ce.setFromMatrixPosition(e.matrixWorld)),je.logarithmicDepthBuffer&&j.setValue(R,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(i.isMeshPhongMaterial||i.isMeshToonMaterial||i.isMeshLambertMaterial||i.isMeshBasicMaterial||i.isMeshStandardMaterial||i.isShaderMaterial)&&j.setValue(R,`isOrthographic`,e.isOrthographicCamera===!0),N!==e&&(N=e,O=!0,A=!0)}if(y.needsLights&&(b.state.sunShadowMap.length>0&&j.setValue(R,`sunShadowMap`,b.state.sunShadowMap,V),b.state.directionalShadowMap.length>0&&j.setValue(R,`directionalShadowMap`,b.state.directionalShadowMap,V),b.state.spotShadowMap.length>0&&j.setValue(R,`spotShadowMap`,b.state.spotShadowMap,V),b.state.pointShadowMap.length>0&&j.setValue(R,`pointShadowMap`,b.state.pointShadowMap,V)),a.isSkinnedMesh){j.setOptional(R,a,`bindMatrix`),j.setOptional(R,a,`bindMatrixInverse`);let e=a.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),j.setValue(R,`boneTexture`,e.boneTexture,V))}a.isBatchedMesh&&(j.setOptional(R,a,`batchingTexture`),j.setValue(R,`batchingTexture`,a._matricesTexture,V),j.setOptional(R,a,`batchingIdTexture`),j.setValue(R,`batchingIdTexture`,a._indirectTexture,V),j.setOptional(R,a,`batchingColorTexture`),a._colorsTexture!==null&&j.setValue(R,`batchingColorTexture`,a._colorsTexture,V));let te=r.morphAttributes;if((te.position!==void 0||te.normal!==void 0||te.color!==void 0)&&Ke.update(a,r,T),(O||y.receiveShadow!==a.receiveShadow)&&(y.receiveShadow=a.receiveShadow,j.setValue(R,`receiveShadow`,a.receiveShadow)),(i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial)&&i.envMap===null&&t.environment!==null&&(ee.envMapIntensity.value=t.environmentIntensity),ee.dfgLUT!==void 0&&(ee.dfgLUT.value=vo()),O){if(j.setValue(R,`toneMappingExposure`,D.toneMappingExposure),y.needsLights&&kt(ee,A),o&&i.fog===!0&&ze.refreshFogUniforms(ee,o),ze.refreshMaterialUniforms(ee,i,fe,de,C.state.transmissionRenderTarget[e.id]),y.needsLights&&y.numLightProbeGrids>0){let e=x,t=0;for(let n of C.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;ee.probesSH.value=e.textures,ee.probesMin.value=e.min,ee.probesMax.value=e.max,ee.probesResolution.value=e.resolution}ea.upload(R,Et(y),ee,V)}if(i.isShaderMaterial&&i.uniformsNeedUpdate===!0&&(ea.upload(R,Et(y),ee,V),i.uniformsNeedUpdate=!1),i.isSpriteMaterial&&j.setValue(R,`center`,a.center),j.setValue(R,`modelViewMatrix`,a.modelViewMatrix),j.setValue(R,`normalMatrix`,a.normalMatrix),j.setValue(R,`modelMatrix`,a.matrixWorld),i.uniformsGroups!==void 0){let e=i.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];Ze.update(n,T),Ze.bind(n,T)}}return T}function kt(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function At(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return ne},this.getActiveMipmapLevel=function(){return re},this.getRenderTarget=function(){return M},this.setRenderTargetTextures=function(e,t,n){let r=B.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),B.get(e.texture).__webglTexture=t,B.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=B.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){M=e,ne=t,re=n;let r=null,i=!1,a=!1;if(e){let o=B.get(e);if(o.__useDefaultFramebuffer!==void 0){z.bindFramebuffer(R.FRAMEBUFFER,o.__webglFramebuffer),ae.copy(e.viewport),oe.copy(e.scissor),se=e.scissorTest,z.viewport(ae),z.scissor(oe),z.setScissorTest(se),ie=-1;return}if(o.__webglFramebuffer===void 0)V.setupRenderTarget(e);else if(o.__hasExternalTextures)V.rebindTextures(e,B.get(e.texture).__webglTexture,B.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&B.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);V.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=B.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&V.useMultisampledRTT(e)===!1?B.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,ae.copy(e.viewport),oe.copy(e.scissor),se=e.scissorTest}else ae.copy(ge).multiplyScalar(fe).floor(),oe.copy(P).multiplyScalar(fe).floor(),se=ve;if(n!==0&&(r=A),z.bindFramebuffer(R.FRAMEBUFFER,r)&&z.drawBuffers(e,r),z.viewport(ae),z.scissor(oe),z.setScissorTest(se),i){let r=B.get(e.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=B.get(e.textures[t]);R.framebufferTextureLayer(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=B.get(e.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,t.__webglTexture,n)}ie=-1};function jt(e){let t=B.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=je.textureFormatReadable(e.format),t.__typeReadable=je.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){en(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=B.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){z.bindFramebuffer(R.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+s);let u=jt(o);if(u.__formatReadable===!1){en(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){en(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&R.readPixels(t,n,r,i,Ye.convert(c),Ye.convert(l),a)}finally{let e=M===null?null:B.get(M).__webglFramebuffer;z.bindFramebuffer(R.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=B.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){z.bindFramebuffer(R.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+s);let d=jt(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=R.createBuffer();R.bindBuffer(R.PIXEL_PACK_BUFFER,f),R.bufferData(R.PIXEL_PACK_BUFFER,a.byteLength,R.STREAM_READ),R.readPixels(t,n,r,i,Ye.convert(l),Ye.convert(u),0),R.bindBuffer(R.PIXEL_PACK_BUFFER,null);let p=M===null?null:B.get(M).__webglFramebuffer;z.bindFramebuffer(R.FRAMEBUFFER,p);let m=R.fenceSync(R.SYNC_GPU_COMMANDS_COMPLETE,0);return R.flush(),await Oe(R,m,4),R.bindBuffer(R.PIXEL_PACK_BUFFER,f),R.getBufferSubData(R.PIXEL_PACK_BUFFER,0,a),R.bindBuffer(R.PIXEL_PACK_BUFFER,null),R.deleteBuffer(f),R.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;V.setTexture2D(e,0),R.copyTexSubImage2D(R.TEXTURE_2D,n,0,0,o,s,i,a),z.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=Ye.convert(t.format),_=Ye.convert(t.type),v;t.isData3DTexture?(V.setTexture3D(t,0),v=R.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(V.setTexture2DArray(t,0),v=R.TEXTURE_2D_ARRAY):(V.setTexture2D(t,0),v=R.TEXTURE_2D),z.activeTexture(R.TEXTURE0),z.pixelStorei(R.UNPACK_FLIP_Y_WEBGL,t.flipY),z.pixelStorei(R.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),z.pixelStorei(R.UNPACK_ALIGNMENT,t.unpackAlignment);let y=z.getParameter(R.UNPACK_ROW_LENGTH),b=z.getParameter(R.UNPACK_IMAGE_HEIGHT),x=z.getParameter(R.UNPACK_SKIP_PIXELS),S=z.getParameter(R.UNPACK_SKIP_ROWS),C=z.getParameter(R.UNPACK_SKIP_IMAGES);z.pixelStorei(R.UNPACK_ROW_LENGTH,h.width),z.pixelStorei(R.UNPACK_IMAGE_HEIGHT,h.height),z.pixelStorei(R.UNPACK_SKIP_PIXELS,l),z.pixelStorei(R.UNPACK_SKIP_ROWS,u),z.pixelStorei(R.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=B.get(e),r=B.get(t),h=B.get(n.__renderTarget),g=B.get(r.__renderTarget);z.bindFramebuffer(R.READ_FRAMEBUFFER,h.__webglFramebuffer),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,B.get(e).__webglTexture,i,d+n),R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,B.get(t).__webglTexture,a,m+n)),R.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,R.DEPTH_BUFFER_BIT,R.NEAREST);z.bindFramebuffer(R.READ_FRAMEBUFFER,null),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||B.has(e)){let n=B.get(e),r=B.get(t);z.bindFramebuffer(R.READ_FRAMEBUFFER,j),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,ee);for(let e=0;e<c;e++)w?R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):R.framebufferTexture2D(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,n.__webglTexture,i),T?R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):R.framebufferTexture2D(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,r.__webglTexture,a),i===0?T?R.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):R.copyTexSubImage2D(v,a,f,p,l,u,o,s):R.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,R.COLOR_BUFFER_BIT,R.NEAREST);z.bindFramebuffer(R.READ_FRAMEBUFFER,null),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?R.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?R.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):R.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?R.texSubImage2D(R.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?R.compressedTexSubImage2D(R.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):R.texSubImage2D(R.TEXTURE_2D,a,f,p,o,s,g,_,h);z.pixelStorei(R.UNPACK_ROW_LENGTH,y),z.pixelStorei(R.UNPACK_IMAGE_HEIGHT,b),z.pixelStorei(R.UNPACK_SKIP_PIXELS,x),z.pixelStorei(R.UNPACK_SKIP_ROWS,S),z.pixelStorei(R.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&R.generateMipmap(v),z.unbindTexture()},this.initRenderTarget=function(e){B.get(e).__webglFramebuffer===void 0&&V.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?V.setTextureCube(e,0):e.isData3DTexture?V.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?V.setTexture2DArray(e,0):V.setTexture2D(e,0),z.unbindTexture()},this.resetState=function(){ne=0,re=0,M=null,z.reset(),Xe.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return kn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=n._getDrawingBufferColorSpace(e),t.unpackColorSpace=n._getUnpackColorSpace()}};function bo(e,t,n){let r=!1;for(let i=0,a=e.length-2;i<e.length;a=i,i+=2)e[i+1]>n!=e[a+1]>n&&t<(e[a]-e[i])*(n-e[i+1])/(e[a+1]-e[i+1])+e[i]&&(r=!r);return r}function xo(e){let t=0,n=0;for(let r=0;r<e.length;r+=2)t+=e[r],n+=e[r+1];let r=e.length/2;return{x:t/r,z:n/r}}function So(e,t={x0:1/0,x1:-1/0,z0:1/0,z1:-1/0}){for(let n=0;n<e.length;n+=2)t.x0=Math.min(t.x0,e[n]),t.x1=Math.max(t.x1,e[n]),t.z0=Math.min(t.z0,e[n+1]),t.z1=Math.max(t.z1,e[n+1]);return t}function Co(e,t,n,r,i,a){let o=i-n,s=a-r,c=o*o+s*s;return c?ye(((e-n)*o+(t-r)*s)/c,0,1):0}function wo(e,t,n,r,i,a){let o=Co(e,t,n,r,i,a);return Math.hypot(e-n-(i-n)*o,t-r-(a-r)*o)}function To(e){let t=0;for(let n=0,r=e.length-2;n<e.length;r=n,n+=2)t+=e[r]*e[n+1]-e[n]*e[r+1];return t/2}function Eo(e){return Math.abs(To(e))}function Do(...e){let t=e.join(`:`),n=2166136261;for(let e=0;e<t.length;e++)n^=t.charCodeAt(e),n=Math.imul(n,16777619);return n>>>0}var Oo=(...e)=>Do(...e)/4294967296;function ko(e,t){let n=Math.imul(e|0,668265261)^Math.imul(t|0,374761393);return n=Math.imul(n^n>>>15,2246822507),n=Math.imul(n^n>>>13,3266489909),((n^n>>>16)>>>0)/4294967296}var Ao=`#b8322a`,jo=`#bdb6a8`,Mo=`#8a857b`,No=`#2f4f7f`,Po=`#3d5e90`,Fo=`#d2692f`,Io=[.27,.27,.27,0,1.62,0,Xt],Lo={id:`plat-pelle`,body:{hipY:.8,legX:.13,leg:[[.19,.68,.21,0,-.34,0,No],[.23,.06,.25,0,-.64,0,Po],[.21,.13,.27,0,-.735,.03,qt]],leftLeg:[[.13,.13,.02,0,-.42,.115,Fo]],body:[[.55,.66,.28,0,1.125,0,No],[.48,.28,.14,0,.92,.19,No],...fe([.14,.38,.2,.345,1.25,.06,No]),[.62,.12,.15,-.07,1.1,.19,No],[.1,.11,.08,.27,1.1,.2,Xt],[.62,.12,.15,.07,1.17,.23,No],[.1,.11,.1,-.27,1.19,.21,Xt],[.13,.06,.13,0,1.47,0,Xt],Io,[.29,.1,.29,0,1.78,0,Ao],[.29,.04,.16,0,1.75,.21,Ao],[.1,.05,.01,0,1.8,.15,Fo],[.06,.012,.005,0,1.802,.1575,r],[.29,.22,.08,0,1.45,.17,jo]]},head:Io,face:{brow:Mo,browH:.035,browDy:-.02,browCock:.025,eyeH:.6,smile:!1},grime:{mudM:.3,mud:.45,wear:.15}},Ro={x:-444.96,z:1026.31},zo={x:-.7881,z:.6156},Bo={x:-.6156,z:-.7881};-Math.atan2(zo.z,zo.x);var Vo={uMin:-20,uMax:39,depth:62,gateHalf:6},{uMin:Ho,uMax:Uo,depth:Wo,gateHalf:Go}=Vo,Ko={u:0,v:10},qo={BENCH:`bench`,SHELF:`shelf`,RACK:`rack`,POST:`post`,DRUM:`drum`,STACK:`stack`};qo.BENCH,qo.SHELF,qo.RACK,qo.POST,qo.DRUM,qo.STACK;function Jo(e,t,n={x:0,z:0}){return n.x=Ro.x+e*zo.x+t*Bo.x,n.z=Ro.z+e*zo.z+t*Bo.z,n}new H,new H,new H,new H,hn(8158328),hn(2762790),hn(8158328);var Yo=.7,Xo=5,Zo=1;function Qo(e,t,n){if(!t)return{ring:e,yAt:()=>n,roofY:()=>n,sides:[e]};let[r,i,a,o,s]=t,c=Math.hypot(a-r,o-i),l=(i-o)/c,u=(a-r)/c,d=Math.min(s*Yo,Xo),f=e=>(e.x-r)*l+(e.z-i)*u,p=e=>{let t=f(e);return Math.abs(t)<1e-6?0:t},m=e=>n+d*(1-Math.abs(f(e))/s),h=e=>Math.max(n,m(e)),g=[],_=[];return e.forEach((t,n)=>{let r=e[(n+1)%e.length],i=p(t),a=p(r);if(g.push(t),_.push(i),i*a<0){let e=i/(i-a);g.push({x:t.x+(r.x-t.x)*e,z:t.z+(r.z-t.z)*e}),_.push(0)}}),{ring:g,yAt:h,roofY:m,sides:[1,-1].map(e=>g.filter((t,n)=>e*_[n]>=0)).filter(e=>e.length>2)}}function $o(e,t,n,r){for(let i of r??e.b.keys()){let r=e.b[i],a=r.p,o=a.length/2,s=[],c=1e9,l=-1e9,u=1e9,d=-1e9,f=1e9,p=-1e9;for(let e=0;e<o;e++){let n=a[e*2],r=a[e*2+1],i=t.heightAt(n,r);s.push({x:n,z:r}),c=Math.min(c,i),l=Math.max(l,i),u=Math.min(u,n),d=Math.max(d,n),f=Math.min(f,r),p=Math.max(p,r)}let m=c-Zo,h=l+r.h,g=To(a);n({building:r,outline:s,lo:c,hi:l,base:m,top:h,area:Math.abs(g),winding:Math.sign(g),centre:{x:(u+d)/2,z:(f+p)/2},...Qo(s,r.g,h)},i)}}var es=2.8,ts=1.25,ns=.9,rs=.2,is=.25;function as(e,t){let n=e+rs,r=t-is;return{yb:n,yt:r,rows:Math.max(1,Math.round((r-n)/es))}}var os=3.2,ss=3,cs=.9,ls=1.6,us=.4;function ds(e,t){if(e<(t?ls:ss))return null;let n=e-2*(t?us:cs),r=Math.max(1,Math.round(n/os)),i=Math.min(Math.max(n/r,.9*os),1.15*os,e/r);return{count:r,start:(e-r*i)/2,tile:i}}var fs=.45;Ne.TRACK,Jo(Ko.u,Ko.v);var ps=400,ms=35,hs=4,gs=22;function _s(e,t,n){let r={s:0,d:1/0,side:1,x:0,z:0},i=0;for(let a=1;a<e.length;a++){let[o,s]=e[a-1],[c,l]=e[a],u=Math.hypot(c-o,l-s),d=wo(t,n,o,s,c,l);if(d<r.d){let e=(c-o)*(n-s)-(l-s)*(t-o),a=Co(t,n,o,s,c,l);r={s:i+a*u,d,side:e>0?1:-1,x:o+a*(c-o),z:s+a*(l-s)}}i+=u}return r}function vs(e,t,n,r,i){let a=null,o=new Set;return t.forEachSegmentNear(r,i,ms,(s,c,l,u,d)=>{if(o.has(d))return;o.add(d);let f=t.lines[d];if(f.c>Ne.STREET||e.r[d].s===y.SIDEWALK||!n(d))return;let p=_s(f.p,r,i);p.d<=ms&&(!a||p.d<a.d)&&(a={ri:d,...p})}),a}function ys(e,t,n,r,i){let a=null;for(let o=0;o<i.length;o++){let{p:s}=i[o];for(let[i,c]of[[s[0],s[s.length-1]],[s[s.length-1],s[0]]]){let s=Math.hypot(c[0]-n,c[1]-r);if(s>=(a?.toHouseM??gs))continue;let l=_s(e.p,i[0],i[1]);l.d>Xn[e.c]/2+hs||l.side!==t&&l.d>1||(a={di:o,toHouseM:s,alongM:l.s})}}return a}function bs(e,t,n){let r=t.lines.flatMap((t,n)=>e.r[n].s===y.DRIVEWAY&&t.p.length>1?[n]:[]),i=r.map(e=>t.lines[e]),a=[];for(let r of e.b){let o=Eo(r.p);if(r.k!==je.OTHER||o<40||o>ps)continue;let{x:s,z:c}=xo(r.p),l=vs(e,t,n,s,c);if(!l)continue;let u={key:`h${Math.round(s*10)}.${Math.round(c*10)}`,x:s,z:c,outline:r.p,ri:l.ri,side:l.side,alongM:l.s,atDriveway:!1};a.push({front:u,driveway:ys(t.lines[l.ri],l.side,s,c,i)})}let o=new Map;for(let{driveway:e}of a)e&&e.toHouseM<(o.get(e.di)??1/0)&&o.set(e.di,e.toHouseM);return a.map(({front:e,driveway:t})=>t&&o.get(t.di)===t.toHouseM?{...e,alongM:t.alongM,atDriveway:!0,drivewayRi:r[t.di]}:e)}function xs(e){let t=[0];for(let n=1;n<e.length;n++)t.push(t[n-1]+Math.hypot(e[n][0]-e[n-1][0],e[n][1]-e[n-1][1]));return t}function Ss(e,t,n){let r=0,i=t.length-1;for(;i-r>1;){let e=r+i>>1;t[e]<n?r=e:i=e}let a=e[r],o=e[i],s=t[i]-t[r]||1,c=Math.max(0,Math.min(1,(n-t[r])/s));return{x:a[0]+(o[0]-a[0])*c,z:a[1]+(o[1]-a[1])*c,tx:(o[0]-a[0])/s,tz:(o[1]-a[1])/s}}var Cs=1.2,ws=2.1,Ts=.15,Es=1.6,Ds=1.6,Os={GABLE:`gable`,FLAT:`flat`},ks=1.6,As=2.45,js={[Os.GABLE]:.3,[Os.FLAT]:.1},Ms=.2,Ns=.25,Ps=7919,Fs=.3,Is=1/2;function Ls(e,t,n,r=()=>!0){if(!n)return-1;let i=e.length,a=-1,o=Fs,s=0;for(let c=0;c<i;c++){let l=e[c],u=e[(c+1)%i],d=Math.hypot(u.x-l.x,u.z-l.z);if(d<Ds||!r(c,d))continue;let f=t*(u.z-l.z)/d,p=-t*(u.x-l.x)/d,m=n.x-(l.x+u.x)/2,h=n.z-(l.z+u.z)/2,g=(f*m+p*h)/(Math.hypot(m,h)||1);(g>o+1e-9||Math.abs(g-o)<=1e-9&&d>s)&&(a=c,o=g,s=d)}return a}function Rs(e,t,n){let r=Math.max(Cs,Es,ks)/2;if(!t)return e>=Ds?e/2:null;let i=[];if(t.count===1){let n=t.start+t.tile/2;for(let t of[(n-Is)/2,(n+Is+e)/2])t>=r&&t<=e-r&&Math.abs(t-n)>=1.3&&i.push(t)}for(let n=1;n<t.count;n++){let a=t.start+n*t.tile;a>=r&&a<=e-r&&i.push(a)}return i.length?i[Math.min(i.length-1,Math.floor(n*i.length))]:null}var zs=e=>ko(Math.round(e.centre.x*10),Math.round(e.centre.z*10));function Bs(e,t,n){let{ring:r,yAt:i,hi:a,winding:o}=e,s=r.length,c=e.area>450,l=Ls(r,o,t,(e,t)=>Math.min(i(r[e]),i(r[(e+1)%s]))-(a+.45)>2.4&&Rs(t,ds(t,c),n)!==null);if(l<0)return null;let u=r[l],d=r[(l+1)%s],f=Math.hypot(d.x-u.x,d.z-u.z),p=Rs(f,ds(f,c),n);if(p===null)return null;let m=(d.x-u.x)/f,h=(d.z-u.z)/f;return{wall:l,along:p,x:u.x+m*p,z:u.z+h*p,nx:o*h,nz:-o*m}}function Vs(e,t){let{ring:n,yAt:r,hi:i,building:a,centre:o}=e;if(ko(Math.round(o.x*10)+Ps,Math.round(o.z*10))<Ns)return null;let s=a.g?Os.GABLE:Os.FLAT,c=i+fs+As+js[s],l=Math.min(r(n[t.wall]),r(n[(t.wall+1)%n.length]));return c+Ms<=l?{kind:s,top:c}:null}function Hs(e,t,n,r){let i=vs(e,t,()=>!0,n,r);return i&&{x:i.x,z:i.z}}function Us(e,t,n=bs(e,t,()=>!0)){let r=new Map(n.map(e=>[e.outline,e])),i=new Map;return n=>{let a=r.get(n);if(!a){let r=xo(n);return Hs(e,t,r.x,r.z)}let o=t.lines[a.ri].p;return i.has(a.ri)||i.set(a.ri,xs(o)),Ss(o,i.get(a.ri),a.alongM)}}var Ws=({building:e,area:t})=>e.k!==je.CHURCH&&t>=40&&t<=1500,Gs=(e,t)=>Number.isFinite(t)?Math.floor(e/t):0,Ks=(e,t,n=250)=>`${Gs(e,n)},${Gs(t,n)}`,qs=class{make;values=new Map;constructor(e){this.make=e}at(e,t){let n=Ks(e,t),r=this.values.get(n);return r===void 0&&(r=this.make(),this.values.set(n,r)),r}get all(){return[...this.values.values()]}},Js=(e,t)=>t>0?[...e].reverse():e;function Ys(e,t,n=0){let{ring:r,yAt:i,sides:a,outline:o,base:s,top:c,winding:l}=e,u=Js(r,l),d=u.length;for(let e=0;e<d;e++){let r=u[e],a=u[(e+1)%d],o=i(r)-n,c=i(a)-n;t(r.x,s,r.z,`wallFoot`),t(a.x,s,a.z,`wallFoot`),t(a.x,c,a.z,`wallTop`),t(r.x,s,r.z,`wallFoot`),t(a.x,c,a.z,`wallTop`),t(r.x,o,r.z,`wallTop`)}for(let e of a){let n=e.map(e=>new zt(e.x,e.z));for(let[r,a,o]of xe.triangulateShape(n,[]))t(e[o].x,i(e[o]),e[o].z,`roof`),t(e[a].x,i(e[a]),e[a].z,`roof`),t(e[r].x,i(e[r]),e[r].z,`roof`)}let f=e.building.s;if(f){let e=Js(o,l),n=e.length,r=0,i=0;for(let e of o)r+=e.x/n,i+=e.z/n;for(let a=0;a<n;a++){let o=e[a],s=e[(a+1)%n];t(o.x,c,o.z,`roof`),t(s.x,c,s.z,`roof`),t(r,c+f,i,`roof`)}}}var Xs=(e,t,n)=>{let r=new N;r.setAttribute(`position`,new $n(e,3)),n&&r.setAttribute(`color`,new $n(n,3)),r.computeVertexNormals();let i=new U(r,t);return i.castShadow=!0,i.receiveShadow=!0,i},Zs=class{meshes;constructor(e,t,{material:n,colours:r,extra:i,wallDrop:a,indices:o}){let s=new qs(()=>({positions:[],vertexColours:[]}));$o(e,t,(e,t)=>{let n=r(e,t);if(!n)return;let{positions:o,vertexColours:c}=s.at(e.centre.x,e.centre.z),l=(e,t,n,r)=>{o.push(e,t,n),c.push(r.r,r.g,r.b)};Ys(e,(e,t,r,i)=>{l(e,t,r,i===`roof`?n.roof:i===`wallTop`?n.wall:n.wallFoot)},a?.(e)),i?.(e,l,t)},o),this.meshes=s.all.map(({positions:e,vertexColours:t})=>Xs(e,n,t))}dispose(){for(let e of this.meshes)e.geometry.dispose()}},Qs=`house shells`,$s=`house frames`,ec=20,tc=.06,nc=`#304d61`,rc=.1,ic=hn(`#f1efe8`),ac=hn(Kt),oc=hn(nc),sc=.03,cc=.022,lc=.018,uc={x:.56,y0:-.56,y1:-.5},dc=[],fc=(e,t,n,r,i,a,o,s,c,l)=>{let u=[[e,t],[n,t],[n,r],[e,r]],d=[[i,a],[o,a],[o,s],[i,s]];for(let e=0;e<4;e++){let t=(e+1)%4;dc.push({q:[[u[e][0],u[e][1],c],[u[t][0],u[t][1],c],[d[t][0],d[t][1],c],[d[e][0],d[e][1],c]],c:l})}},pc=(e,t,n,r,i,a)=>{let o=[[e,t],[n,t],[n,r],[e,r]];for(let e=0;e<4;e++){let[t,n]=o[e],[r,s]=o[(e+1)%4];dc.push({q:[[t,n,0],[r,s,0],[r,s,i],[t,n,i]],c:a})}};{let e=tc,[t,n,r,i]=[-.42,-.436,.42,.436];fc(-.5,-.5,.5,.5,-.478,-.482,.478,.482,e,ac),fc(-.478,-.482,.478,.482,t-cc,n-lc,r+cc,i+lc,e,ic),fc(t-cc,n-lc,r+cc,i+lc,t,n,r,i,e,ac),pc(-.5,-.5,.5,.5,e,ic),dc.push({q:[[t,n,sc],[r,n,sc],[r,i,sc],[t,i,sc]],c:oc});let{x:a,y0:o,y1:s}=uc,c=rc,l=s-lc;dc.push({q:[[-a,o,c],[a,o,c],[a,l,c],[-a,l,c]],c:ic},{q:[[-a,l,c],[a,l,c],[a,s,c],[-a,s,c]],c:ac},{q:[[-a,s,c],[a,s,c],[a,s,0],[-a,s,0]],c:ic},{q:[[-a,o,0],[-a,o,c],[-a,s,c],[-a,s,0]],c:ic},{q:[[a,o,c],[a,o,0],[a,s,0],[a,s,c]],c:ic})}dc.length*2;function mc(){let e=[],t=[];for(let{q:n,c:r}of dc)for(let i of[0,1,2,0,2,3])e.push(...n[i]),t.push(r.r,r.g,r.b);let n=new N;return n.setAttribute(`position`,new $n(e,3)),n.setAttribute(`color`,new $n(t,3)),n.computeVertexNormals(),n}var hc=new ln,gc=new H,_c=new v,vc=new H,yc=new H(0,1,0),bc=class{windows;mesh;cellStart;cellWindows;x0;z0;cols;rows;span;radiusM;filledX=1/0;filledZ=1/0;constructor(e,t,{radiusM:n}){this.windows=t,this.radiusM=n;let r=t.length/6,i=e=>Math.floor(t[e*6]/ec),a=e=>Math.floor(t[e*6+2]/ec),o=0,s=0,c=0,l=0;for(let e=0;e<r;e++){let t=i(e),n=a(e);(e===0||t<o)&&(o=t),(e===0||n<s)&&(s=n),(e===0||t>c)&&(c=t),(e===0||n>l)&&(l=n)}this.x0=o,this.z0=s,this.cols=c-o+1,this.rows=l-s+1;let u=e=>(a(e)-s)*this.cols+(i(e)-o);this.cellStart=new Int32Array(this.cols*this.rows+1);for(let e=0;e<r;e++)this.cellStart[u(e)+1]++;for(let e=0;e<this.cols*this.rows;e++)this.cellStart[e+1]+=this.cellStart[e];this.cellWindows=new Int32Array(r);let d=this.cellStart.slice(0,-1);for(let e=0;e<r;e++)this.cellWindows[d[u(e)]++]=e;this.span=Math.ceil((n+8)/ec);let f=this.mostInReach()||1;this.mesh=new x(mc(),new jn({vertexColors:!0,name:$s}),f),this.mesh.instanceMatrix.setUsage(Ft),this.mesh.count=0,this.mesh.castShadow=!1,this.mesh.receiveShadow=!0,this.mesh.frustumCulled=!1,e.add(this.mesh)}get capacity(){return this.mesh.instanceMatrix.count}get filledAt(){return{x:this.filledX,z:this.filledZ}}update(e,t){if(Math.hypot(e-this.filledX,t-this.filledZ)<8)return;this.filledX=e,this.filledZ=t;let n=this.windows,r=this.radiusM+8,i=Math.floor(e/ec)-this.x0,a=Math.floor(t/ec)-this.z0,o=this.capacity,s=0;for(let c=Math.max(0,a-this.span);c<=Math.min(this.rows-1,a+this.span);c++)for(let a=Math.max(0,i-this.span);a<=Math.min(this.cols-1,i+this.span);a++){let i=c*this.cols+a;for(let a=this.cellStart[i];a<this.cellStart[i+1]&&s<o;a++){let i=this.cellWindows[a]*6;Math.hypot(n[i]-e,n[i+2]-t)>r||(gc.set(n[i],n[i+1],n[i+2]),_c.setFromAxisAngle(yc,n[i+3]),vc.set(n[i+4],n[i+5],1),this.mesh.setMatrixAt(s++,hc.compose(gc,_c,vc)))}}if(this.mesh.count=s,!s)return;let c=this.mesh.instanceMatrix;c.clearUpdateRanges(),c.addUpdateRange(0,s*16),c.needsUpdate=!0}mostInReach(){let{cols:e,rows:t,span:n}=this,r=new Int32Array((e+1)*(t+1)),i=(t,n)=>r[n*(e+1)+t];for(let n=0;n<t;n++)for(let t=0;t<e;t++){let a=n*e+t;r[(n+1)*(e+1)+t+1]=this.cellStart[a+1]-this.cellStart[a]+i(t,n+1)+i(t+1,n)-i(t,n)}let a=0;for(let r=0;r<t;r++)for(let o=0;o<e;o++){let s=Math.max(0,o-n),c=Math.max(0,r-n),l=Math.min(e,o+n+1),u=Math.min(t,r+n+1);a=Math.max(a,i(l,u)-i(s,u)-i(l,c)+i(s,c))}return a}},xc=os,Sc=es,Cc=.04,wc=.07,Tc=.08,Ec=.2,Dc=.28,Oc=.08,kc=.05,Ac=.045,jc=.065,Mc=.5,Nc=.15,Pc=.05,Fc=`#f1efe8`,Ic=`#5b5d5b`,Lc=[`#4f5e4e`,`#45566a`,`#5e5148`,`#9c3a2c`,`#899786`].map(e=>hn(e)),Rc=.07,zc=.16,Bc=.35,Vc=.15,Hc=.06,Uc=[`#9c3a2c`,`#9c3a2c`,`#a8452f`,`#e8e2d2`,`#e8e2d2`,`#d9b65a`,`#cfc8b8`,`#8d9a8f`],Wc=[`#c9c5bb`,`#b8b3a6`,`#d6d0c0`,`#a7aeb0`],Gc=`#4d4a48`,Kc=`#a8573f`,qc=.35;function Jc(e,t){let n=Eo(e.p)>450?Wc:Uc;return{wall:n[Math.floor(Oo(t,`wall`)*n.length)],roof:Oo(t,`roof`)<qc?Gc:Kc}}function Yc(e,t,n,{maxAnisotropy:r,skip:i=[],flatWalls:a=!1,boardSeams:s=!1,toonWindows:c=!1,windowFramesM:l=0,litWindows:u,windowSpill:d,streetAt:f,noDoorAt:p=[],shopfronts:m}){let h=e=>i.some(t=>bo(e,t.x,t.z)),g=(t,n)=>e.heightAt(t,n),_=(()=>{let e=document.createElement(`canvas`);e.width=e.height=128;let t=e.getContext(`2d`),n=e=>e/xc*128,i=e=>128-e/Sc*128;t.translate(n(xc/2-1.3),0),t.fillStyle=`#f1efe8`;let a=ns+ts,o=.08,s=.07,l=ns+.815;t.fillRect(n(.8),i(a),n(1),i(ns)-i(a)),t.fillStyle=c?nc:`#26323a`,t.fillRect(n(.88),i(a-o),n(1-2*o),i(ns+o)-i(a-o)),c||(t.fillStyle=`#f1efe8`,t.fillRect(n(1.3-s/2),i(a-o),n(s),i(ns+o)-i(a-o)),t.fillRect(n(.88),i(l+s/2),n(1-2*o),i(l-s/2)-i(l+s/2)));let u=t.getImageData(0,0,128,128).data,d=[0,0,0],f=0;for(let e=0;e<u.length;e+=4)if(u[e+3]>0){for(let t=0;t<3;t++)d[t]+=u[e+t];f++}let p=d.map(e=>Math.round(e/Math.max(f,1))),m=new Uint8Array(u.length);for(let e=0;e<128;e++){let t=e*128*4,n=(127-e)*128*4;for(let e=0;e<512;e+=4){let r=u[t+e+3];for(let i=0;i<3;i++)m[n+e+i]=r>0?u[t+e+i]:p[i];m[n+e+3]=r}}let h=new pt(m,128,128);return h.wrapS=h.wrapT=ct,h.colorSpace=_e,h.anisotropy=r,h.magFilter=Cn,h.minFilter=te,h.generateMipmaps=!0,h.needsUpdate=!0,h})(),v=new I,y=new I,b=new I,x={wall:v,wallFoot:b,roof:y},S=hn(Fc),C=hn(Ic),w=(e,...[t,n,r,i,a,o,s,c])=>e.push(t,a,n,r,s,i,r,c,i,t,a,n,r,c,i,t,o,n),T=(e,t,n,...r)=>{let[i,a,o]=r,s=a[0]-i[0],c=a[1]-i[1],l=a[2]-i[2],u=o[0]-i[0],d=o[1]-i[1],f=o[2]-i[2],p=(c*f-l*d)*n[0]+(l*u-s*f)*n[1]+(s*d-c*u)*n[2];for(let n of p>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2])e(r[n][0],r[n][1],r[n][2],t)},E=[0,1,0],D=[0,-1,0],O=(e,t,n,r,i,a,o)=>{let s=a/2,c=[[t-s,n-s],[t-s,n+s],[t+s,n+s],[t+s,n-s]],l=[];for(let e=0;e<4;e++){let t=c[e],n=c[(e+1)%4];w(l,t[0],t[1],n[0],n[1],r,i,r,i)}l.push(t-s,i,n-s,t+s,i,n+s,t+s,i,n-s,t-s,i,n-s,t-s,i,n+s,t+s,i,n+s);for(let t=0;t<l.length;t+=3)e(l[t],l[t+1],l[t+2],o)},k=({building:e},n)=>{let{wall:r,roof:i}=t[n];return v.set(e.colour||r).convertSRGBToLinear(),y.set(i).convertSRGBToLinear(),h(e.p)?null:(b.copy(v).multiplyScalar(a?1:.62),x)},A=e=>Ws(e)&&!h(e.building.p),ee=e=>e.building.g&&A(e)?Vc:0,re=({building:e,area:t})=>s&&!e.k&&t<=450&&!h(e.p),M=e=>{let t=e.length,n=Array(t).fill(0),r=e.map((n,r)=>{let i=e[(r+1)%t],a=Math.hypot(i.x-n.x,i.z-n.z);return a<.001?null:{ux:(i.x-n.x)/a,uz:(i.z-n.z)/a,len:a}}),i=(e,t)=>e.ux*t.ux+e.uz*t.uz>.999,a=e=>{for(let n=1;n<t;n++){let i=r[(e-n+t)%t];if(i)return i}return null},o=Math.max(0,r.findIndex((e,t)=>{let n=a(t);return e&&n&&!i(e,n)})),s=0,c=null;for(let e=0;e<t;e++){let a=(o+e)%t,l=r[a];l&&(n[a]=c&&i(l,c)?s:0,s=n[a]+l.len/Ec,c=l)}return n},ie=({bp:e,bu:t},n,r,i,a,o,s,c,l,u)=>{let d=s+o/Ec;w(e,n.x+i*.02,n.z+a*.02,r.x+i*.02,r.z+a*.02,c,l,c,u),t.push(s,0,d,0,d,1,s,0,d,1,s,1)},ae=(e,{ring:t,yAt:n,base:r,winding:i})=>{let a=M(t);for(let o=0;o<t.length;o++){let s=t[o],c=t[(o+1)%t.length],l=Math.hypot(c.x-s.x,c.z-s.z);l<.001||ie(e,s,c,i*(c.z-s.z)/l,-i*(c.x-s.x)/l,l,a[o],r,n(s),n(c))}},oe=(e,t,n,r,i,a,o)=>{if(!A(e)){re(e)&&ae(n,e);return}let{building:s,area:h,ring:_,yAt:b,roofY:x,base:k,top:j,hi:ee,winding:te}=e,ne=_.length,{yb:N,yt:oe,rows:se}=as(ee,j),ce=i?u:void 0,le=i?d:void 0,ue=0,de=(e,t)=>{let n=Math.hypot(t.x-e.x,t.z-e.z)||1;return[te*(t.z-e.z)/n,-te*(t.x-e.x)/n]},fe=re(e)?M(_):null,pe=f&&!m?.has(o)&&!p.some(e=>bo(s.p,e.x,e.z))?Bs(e,f(s.p),a):null,me=m?.get(o),he=pe&&Vs(e,pe);for(let i=0;i<ne;i++){let o=_[i],u=_[(i+1)%ne],d=u.x-o.x,f=u.z-o.z,p=Math.hypot(d,f);if(p<.001)continue;let m=p<.4,O=d/p,A=f/p,j=te*A,re=-te*O,M=de(_[(i+ne-1)%ne],o),ae=de(u,_[(i+2)%ne]),ge=(e,t,n)=>-n/Math.max(.3,1+j*e[0]+re*e[1])*(e[0]*O+e[1]*A)*t,_e=(e,t=!0)=>{let n=t?ge(M,1,e):0,r=t?ge(ae,-1,e):0;return[o.x+j*e-O*n,o.z+re*e-A*n,u.x+j*e+O*r,u.z+re*e+A*r]},P=e=>p+ge(M,1,e)+ge(ae,-1,e)>0,ve=!!me&&[o,u].every(e=>{let t=e.x-me.ax,n=e.z-me.az,r=t*me.ux+n*me.uz;return Math.abs(t*me.nx+n*me.nz)<kc&&r>-.05&&r<me.len+kc}),ye=ds(p,h>450);if(ye){let t=ye.count,[i,a,s,c]=_e(Cc,!1),u=i+O*ye.start,d=a+A*ye.start,f=s-O*ye.start,p=c-A*ye.start;if(te>0?w(n.wp,f,p,u,d,N,oe,N,oe):w(n.wp,u,d,f,p,N,oe,N,oe),n.wu.push(0,0,t,0,t,se,0,0,t,se,0,se),ce||l||le){let n=ye.tile,i=(oe-N)/se,a=Math.atan2(j,re);for(let s=0;s<t;s++)for(let t=0;t<se;t++){let c=ye.start+(s+.5)*n,u=N+(t+(ns+ts/2)/Sc)*i,d=ue++,f=e.centre,p=(1-2*Tc)*n/xc;ve&&t===0||(t===0&&le?.add(o.x+O*c,o.z+A*c,j,re,O,A,p,f,d),ce?.add(o.x+O*c+j*wc,u,o.z+A*c+re*wc,O,A,p/2,(ts-2*Tc)*i/Sc/2,f,d),l&&r.push(o.x+O*c+j*Cc,u,o.z+A*c+re*Cc,a,n*1/xc,i*ts/Sc))}}}let be=b(o),xe=b(u),F=ee+fs,[Se,Ce,we,Te]=_e(Oc),I=[j,0,re];if(fe){let e=s.g?P(Bc)?Vc:0:.22;ie(n,o,u,j,re,p,fe[i],F,be-e,xe-e)}T(t,C,I,[Se,k,Ce],[we,k,Te],[we,F,Te],[Se,F,Ce]),T(t,C,E,[o.x,F,o.z],[u.x,F,u.z],[we,F,Te],[Se,F,Ce]);let L=pe?.wall===i?pe.along:null;if(L!==null){let e=(e,t,n)=>[o.x+O*e+j*t,n,o.z+A*e+re*t],n=Cs/2,r=1/2,i=Es/2,[s,,c]=e(L,Mc,0),l=Math.min(g(s,c),F-Nc)-Pc;if(T(t,S,I,e(L-n,Ac,F),e(L+n,Ac,F),e(L+n,Ac,F+ws+Ts),e(L-n,Ac,F+ws+Ts)),T(t,Lc[Math.floor(a*997)%Lc.length],I,e(L-r,jc,F),e(L+r,jc,F),e(L+r,jc,F+ws),e(L-r,jc,F+ws)),T(t,C,E,e(L-i,Oc,F),e(L+i,Oc,F),e(L+i,Mc,F),e(L-i,Mc,F)),T(t,C,I,e(L-i,Mc,l),e(L+i,Mc,l),e(L+i,Mc,F),e(L-i,Mc,F)),T(t,C,[O,0,A],e(L+i,Oc,l),e(L+i,Mc,l),e(L+i,Mc,F),e(L+i,Oc,F)),T(t,C,[-O,0,-A],e(L-i,Oc,l),e(L-i,Mc,l),e(L-i,Mc,F),e(L-i,Oc,F)),he){let n=F+As,r=ks/2,i=Ac,a=n+js[he.kind];if(T(t,S,D,e(L-r,i,n),e(L+r,i,n),e(L+r,1,n),e(L-r,1,n)),he.kind===Os.GABLE){let o=js[Os.GABLE];T(t,y,[-O*o,r,-A*o],e(L-r,i,n),e(L,i,a),e(L,1,a),e(L-r,1,n)),T(t,y,[O*o,r,A*o],e(L+r,i,n),e(L,i,a),e(L,1,a),e(L+r,1,n)),T(t,S,I,e(L-r,1,n),e(L+r,1,n),e(L,1,a),e(L,1,a))}else{T(t,y,E,e(L-r,i,a),e(L+r,i,a),e(L+r,1,a),e(L-r,1,a)),T(t,S,I,e(L-r,1,n),e(L+r,1,n),e(L+r,1,a),e(L-r,1,a));for(let o of[-1,1])T(t,S,[o*O,0,o*A],e(L+o*r,i,n),e(L+o*r,1,n),e(L+o*r,1,a),e(L+o*r,i,a))}}}if(s.g&&P(Bc)){let[e,n,r,i]=_e(Bc),a=Math.min(be,x({x:e,z:n})),s=Math.min(xe,x({x:r,z:i}));T(t,y,E,[o.x,be,o.z],[u.x,xe,u.z],[r,s,i],[e,a,n]),T(t,S,I,[e,a,n],[r,s,i],[r,s-Vc,i],[e,a-Vc,n]),T(t,S,D,[o.x,be-Vc,o.z],[u.x,xe-Vc,u.z],[r,s-Vc,i],[e,a-Vc,n])}else if(s.g)T(t,v,I,[o.x,be-Vc,o.z],[u.x,xe-Vc,u.z],[u.x,xe,u.z],[o.x,be,o.z]);else{let[e,n,r,i]=_e(Hc),a=-.22;T(t,S,I,[e,be+a,n],[r,xe+a,i],[r,xe+.02,i],[e,be+.02,n]),T(t,S,D,[o.x,be+a,o.z],[u.x,xe+a,u.z],[r,xe+a,i],[e,be+a,n]),T(t,S,E,[o.x,be+.02,o.z],[u.x,xe+.02,u.z],[r,xe+.02,i],[e,be+.02,n])}if(m)continue;let Ee=c?zc:Rc,De=_e(Ee);for(let[e,n,r]of[[o,_[(i+ne-1)%ne],1],[u,_[(i+2)%ne],-1]]){let i=r>0?e.x-n.x:n.x-e.x,a=r>0?e.z-n.z:n.z-e.z,o=Math.hypot(i,a)||1;if(Math.abs((i*A-a*O)/o)<.3)continue;let l=Math.min(c?zc:.18,p/2),u=De[r>0?0:2],d=De[r>0?1:3],f=e.x+O*l*r,m=e.z+A*l*r,h=b(e)-(s.g?Vc:.2);T(t,S,I,[u,F,d],[f+j*Ee,F,m+re*Ee],[f+j*Ee,h,m+re*Ee],[u,h,d]),T(t,S,[O*r,0,A*r],[f,F,m],[f+j*Ee,F,m+re*Ee],[f+j*Ee,h,m+re*Ee],[f,h,m])}}if(s.g){let[e,n,r,i]=s.g,a=e+(r-e)*.3,o=n+(i-n)*.3,c=b({x:a,z:o});bo(s.p,a,o)&&O(t,a,o,c-.6,c+.9,.6,g(a,o)*7%1<.5?hn(`#8a3b2d`):hn(`#d8d2c4`))}},se=new jn({name:Qs,vertexColors:!0,side:2}),ce=new jn({map:_,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),le=(e,t,n)=>{let r=new N;return r.setAttribute(`position`,new $n(e,3)),r.setAttribute(`uv`,new $n(t,2)),new U(r,n)},ue=s?(()=>{let e=document.createElement(`canvas`);e.width=32,e.height=4;let t=e.getContext(`2d`);t.globalAlpha=Dc,t.fillStyle=`#${Kt.toString(16).padStart(6,`0`)}`,t.fillRect(0,0,2,4);let n=new ne(e);return n.colorSpace=_e,n.wrapS=n.wrapT=ct,n.anisotropy=r,new Vt({map:n,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})})():null;return(t,r,i=!1)=>{let a={wp:[],wu:[],bp:[],bu:[]},s=[],c=[],l=new Zs({b:t},e,{material:se,colours:k,extra:(e,t,r)=>oe(e,t,a,s,i,n[r],r),wallDrop:ee,indices:r}).meshes;for(let e of l)e.userData[Se]=!0,e.userData[j]=!0,e.userData[o]=!0,c.push(e);if(a.wp.length){let e=le(a.wp,a.wu,ce);e.geometry.computeVertexNormals(),e.receiveShadow=!0,e.renderOrder=-1,c.push(e)}if(ue&&a.bp.length){let e=le(a.bp,a.bu,ue);e.renderOrder=-2,c.push(e)}return{objects:c,frames:s}}}var Xc=e=>({p:e.p.slice(),h:e.h,g:e.g?.slice(),colour:e.colour}),Zc=(e,t)=>e===t||!!e&&!!t&&e.length===t.length&&e.every((e,n)=>e===t[n]),Qc=(e,t)=>e.h===t.h&&e.colour===t.colour&&Zc(e.p,t.p)&&Zc(e.g,t.g);function $c(e){let{x0:t,x1:n,z0:r,z1:i}=So(e.p);return Ks((t+n)/2,(r+i)/2)}var el=e=>e.k?{wall:e.k===2?`#9c3a2c`:`#efece3`,roof:e.k===2?`#a8573f`:`#3f4447`}:null;function tl(e){let{x0:t,x1:n,z0:r,z1:i}=So(e.p);return zs({centre:{x:(t+n)/2,z:(r+i)/2}})}var nl=class{scene;paintByIndex;doorRollByIndex;chunkByIndex=[];meshesByChunk=new Map;framesByChunk=new Map;indicesByChunk=new Map;drawn;draw;windowFramesM;near=null;constructor(e,t,n,r,{rnd:i,pick:a,baseCount:o,...s}){this.scene=e,this.windowFramesM=s.windowFramesM??0,this.paintByIndex=t.map((e,t)=>el(e)??(t>=o?Jc(e,n[t]):{wall:a(Eo(e.p)>450?Wc:Uc),roof:i()<qc?Gc:Kc})),this.doorRollByIndex=t.map(tl),this.draw=Yc(r,this.paintByIndex,this.doorRollByIndex,s),this.drawn=t.map(Xc),t.forEach((e,t)=>{this.join(t,$c(e))});for(let e of this.indicesByChunk.keys())this.redraw(t,e,!0);s.litWindows?.finish(e),this.windowFramesM&&this.refillFrames()}get frames(){return this.near}update(e,t){let n=[],r=new Set;for(let t=e.length;t<this.drawn.length;t++){let e=this.indicesByChunk.get(this.chunkByIndex[t])??[];e.splice(e.indexOf(t),1),r.add(this.chunkByIndex[t])}this.drawn.length=Math.min(this.drawn.length,e.length),this.paintByIndex.length=this.doorRollByIndex.length=this.chunkByIndex.length=this.drawn.length,e.forEach((e,i)=>{let a=this.drawn[i];if(a&&Qc(a,e))return;n.push(i),a?r.add(this.chunkByIndex[i]):(this.paintByIndex[i]=el(e)??Jc(e,t[i]),this.doorRollByIndex[i]=tl(e));let o=$c(e);this.chunkByIndex[i]!==o&&this.join(i,o),r.add(o),this.drawn[i]=Xc(e)});for(let t of r)this.redraw(e,t);return this.windowFramesM&&r.size&&this.refillFrames(),n}join(e,t){let n=this.chunkByIndex[e];if(n!==void 0){let t=this.indicesByChunk.get(n)??[];t.splice(t.indexOf(e),1)}let r=this.indicesByChunk.get(t)??[],i=r.findIndex(t=>t>e);r.splice(i<0?r.length:i,0,e),this.indicesByChunk.set(t,r),this.chunkByIndex[e]=t}redraw(e,t,n=!1){for(let e of this.meshesByChunk.get(t)??[])this.scene.remove(e),e.traverse(e=>e.geometry?.dispose());let r=this.indicesByChunk.get(t)??[];if(!r.length){this.meshesByChunk.delete(t),this.framesByChunk.delete(t);return}let{objects:i,frames:a}=this.draw(e,r,n);this.scene.add(...i),this.meshesByChunk.set(t,i),this.framesByChunk.set(t,a)}refillFrames(){let e=this.near?.filledAt;this.near&&(this.scene.remove(this.near.mesh),this.near.mesh.geometry.dispose(),this.near.mesh.dispose(),this.near.mesh.material.dispose());let t=[...this.framesByChunk.values()].flat();this.near=t.length?new bc(this.scene,new Float32Array(t),{radiusM:this.windowFramesM}):null,e&&this.near?.update(e.x,e.z)}};new H,new H,new H,new V,new V,new ln,new ln,new v,new H,new H(0,1,0),Vo.gateHalf+.6,new jn({vertexColors:!0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),new Vt({colorWrite:!1,depthWrite:!1,shadowSide:0});function rl(){let e=new P,t=m(Lo).root;return t.rotation.y=Math.PI,e.add(t),b(e,A.personBlobM,A.personBlobM),e}new v,new At(0,0,0,`YXZ`),new H,{LOW:`low`,HIGH:`high`}.HIGH,120 .toFixed(1),.9878.toFixed(4),.8.toFixed(2),6e-4.toFixed(5),.3.toFixed(2),(.3/120).toFixed(5),.011.toFixed(4),Math.cos(.0165).toFixed(6),.88.toFixed(2),(0,String.raw)`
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
}`;var il=2048,al=new H(-.55,.75,.37).normalize(),ol=2,sl=1.5;function cl(e,t){return Math.min(t||1,e?sl:ol)}function ll(e,t){e.setPixelRatio(t),e.shadowMap.enabled=!0,e.shadowMap.type=1,e.outputColorSpace=_e,e.toneMapping=4,e.toneMappingExposure=1}function ul(e){let t=new a(16777215,hn(10134922),.62*at),n=new nn(hn(16774365),.95*at);return n.castShadow=!0,n.shadow.mapSize.set(il,il),Object.assign(n.shadow.camera,{left:-e,right:e,top:e,bottom:-e}),n.shadow.bias=-6e-4,n.shadow.normalBias=e/il,n.shadow.radius=1.25,{hemi:t,sun:n}}var dl={PLAYER:`player`,TRAFFIC:`traffic`,PEOPLE:`people`,CATS:`cats`,POLICE:`police`,PHYSICS:`physics`,CAR_MESHES:`car-meshes`,CROWD_MESHES:`crowd-meshes`,LIGHTS:`lights`,EFFECTS:`effects`,RAGDOLLS:`ragdolls`,AUDIO:`audio`,CAMERA:`camera`,HUD:`hud`,SCENE_WALK:`scene-walk`,RENDER:`render`,OTHER:`other`},fl=Object.values(dl);Object.fromEntries(fl.map((e,t)=>[e,t]));var pl=1e4,ml=.001,hl=new H,gl=new H,_l=new H,vl=new H,yl=e=>`${Math.round(e.x*pl)},${Math.round(e.y*pl)},${Math.round(e.z*pl)}`;function bl(e,n,{noFeet:r=!1},i){let a=e.getAttribute(`position`),o=e.getIndex(),s=o?o.count:a.count,c=Math.cos(t.DEG2RAD*n),l=new Map,u=e=>o?o.getX(e):e,d=[``,``,``],f=[0,0,0];for(let e=0;e+2<s;e+=3)if(hl.fromBufferAttribute(a,u(e)),gl.fromBufferAttribute(a,u(e+1)),_l.fromBufferAttribute(a,u(e+2)),d[0]=yl(hl),d[1]=yl(gl),d[2]=yl(_l),d[0]!==d[1]&&d[1]!==d[2]&&d[2]!==d[0]){f[0]=hl.y,f[1]=gl.y,f[2]=_l.y,w.getNormal(hl,gl,_l,vl);for(let t=0;t<3;t++){let n=(t+1)%3,a=`${d[t]}_${d[n]}`,o=`${d[n]}_${d[t]}`,s=l.get(o),u=s||(r?l.get(a):null);u?((s?1:-1)*(u.nx*vl.x+u.ny*vl.y+u.nz*vl.z)<=c&&i(u.t,u.j,e,t),r?(l.delete(o),l.delete(a)):l.set(o,null)):l.has(a)||l.set(a,{t:e,j:t,nx:vl.x,ny:vl.y,nz:vl.z,topY:Math.max(f[t],f[n]),apexY:f[(t+2)%3]})}}for(let e of l.values())e&&(!r||e.apexY<=e.topY+ml)&&i(e.t,e.j,-1,-1)}function xl(e,t,n={}){let r=e.getAttribute(`position`),i=e.getIndex(),a=[],o=e=>i?i.getX(e):e;bl(e,t,n,(e,t)=>{hl.fromBufferAttribute(r,o(e+t)),gl.fromBufferAttribute(r,o(e+(t+1)%3)),a.push(hl.x,hl.y,hl.z,gl.x,gl.y,gl.z)});let s=new N;return s.setAttribute(`position`,new $n(a,3)),s}function Sl(e,t,n={}){if(e.hasAttribute(`inkEdge`)||!Cl(e))return!1;let r=e.getIndex(),i=r?r.count:e.getAttribute(`position`).count,a=new Uint8Array(Math.floor(i/3)),o=new Uint8Array(a.length);if(bl(e,t,n,(e,t,n,r)=>{a[e/3]|=1<<t,n>=0?a[n/3]|=1<<r:o[e/3]|=1<<t}),r){let t=e.toNonIndexed(),n=[e.index,...Object.values(e.attributes)];e.setIndex(null);for(let n of Object.keys(t.attributes))e.setAttribute(n,t.getAttribute(n));e.morphAttributes=t.morphAttributes;for(let e of n)e instanceof T&&e.dispose()}let s=new Uint8Array(i*4);for(let e=0;e+2<i;e+=3){let t=a[e/3],n=o[e/3]*32;for(let r=0;r<3;r++){let i=(e+r)*4;s[i+r]=255,s[i+3]=n;for(let e=0;e<3;e++)t&1<<e||(s[i+(e+2)%3]=255)}}return e.setAttribute(he,new T(s,4,!0)),!0}function Cl(e){return!Object.values(e.morphAttributes).some(e=>e.length>0)&&!Object.values(e.attributes).some(e=>e.isInstancedBufferAttribute||e.isInterleavedBufferAttribute&&e.data instanceof F)}var wl=`paint_matt`,Tl={metalness:0,roughness:1},El=`paintBase`,Dl=`paintLook`,Ol=`paint`,kl=e=>e.userData[Ol],Al=(e,t)=>{e.userData[Ol]=t},jl=e=>e.userData[Dl];function Ml(e,t){e.userData[El]??={metalness:e.metalness,roughness:e.roughness,name:e.name};let n=e.userData[El],r=t===Mt.METALLIC||t===Mt.PEARL,i=t===Mt.MATT,a=i?Tl:r?E:n;e.metalness=a.metalness,e.roughness=a.roughness,e.name=i?wl:n.name,Ie(e,t===Mt.METALLIC),Dn(e,t===Mt.PEARL),e.userData[Dl]=t}function Nl(e,t,n){let r=t.name===wl;if(e.has(t)&&r===(n===Mt.MATT))return t;let i=t.clone();return e.delete(t)&&t.dispose(),e.add(i),i}var Pl=[9,45,132,255],Fl=32,Il=[[.125,Pl[0]],[.375,Pl[1]],[.625,Pl[2]],[1-.5/Fl,Pl[3]]],Ll={paint:Pl,matt:[60,95,135,185],rubber:[9,26,52,82],metal:[30,200,70,255],glass:[12,28,50,165],lamp:[110,130,150,180],house:[9,32,72,125,185,255],ground:Array.from({length:Fl},(e,t)=>{let n=(t+.5)/Fl;if(n<=Il[0][0])return Il[0][1];let r=Il.findIndex(([e])=>e>=n),[i,a]=Il[r-1],[o,s]=Il[r];return Math.round(a+(n-i)/(o-i)*(s-a))})},Rl=1.22,zl=.4,Bl=.67,Vl=20,Hl=`inkSmall`,Ul=new H,Wl=e=>(e instanceof jn||e instanceof Bn||e instanceof Et)&&(e.onBeforeCompile===Te.prototype.onBeforeCompile||B(e)||un(e)),Gl=e=>!e.transparent&&!e.alphaTest,Kl=e=>Array.isArray(e)?e.every(Gl):Gl(e),ql=e=>e.transparent;function Jl(e){let t=e.name.toLowerCase();return t===`ground relief`?`ground`:t===`house shells`?`house`:/glass|glazing|window/.test(t)?`glass`:/lamp|lens|beam|indicator|reflector/.test(t)?`lamp`:/rubber|tire|tyre|weatherstrip/.test(t)?`rubber`:t===`paint_matt`?`matt`:/chrome|alloy/.test(t)||e instanceof Et&&e.metalness>=.5?`metal`:`paint`}function Yl(e=Pl){let t=new pt(Uint8Array.from(e),e.length,1,kt);return t.minFilter=It,t.magFilter=It,t.needsUpdate=!0,t}var Xl=class{renderer;gradients=new Map;toons=new WeakMap;toonArrays=new WeakMap;inkGeometries=new WeakMap;footlessInkGeometries=new WeakMap;sharedInk=new Map;inkChecked=new WeakSet;inkNearM;inkOn=!0;eye=new H;inkMaterial;pullInk=e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>\nmvPosition.xyz *= ${.999.toFixed(6)};\ngl_Position = projectionMatrix * mvPosition;`)};swapped=[];originals=[];lights=[];intensities=[];makeScreenInk;lap;screenInk=null;screenInkCamera=null;screenInkFailed=!1;drawsScreenInk=!1;inkKinds=new WeakMap;unbakeableInk=new WeakSet;markForScreenInk(e,t){if(!this.drawsScreenInk)return;let n=e.material;if(!n)return;let r=Array.isArray(n)?n.some(ql):ql(n);e.userData[de]=+!r;let i=Ee.NONE;if(t&&e instanceof U&&Kl(e.material)){let t=this.inkKinds.get(e);t===void 0?(i=this.isSmall(e)?Ee.SMALL:Ee.ANY_DISTANCE,this.inkKinds.set(e,i)):i=t}let a=e.userData.inkPassKind===Ee.NONE&&i!==Ee.NONE&&e.geometry.hasAttribute(`inkEdge`);if(e.userData[S]=i,a)this.rebuildShaders(e.material);else if(i!==Ee.NONE){let{geometry:t,material:n}=e;if(t.hasAttribute(`inkEdge`)||this.unbakeableInk.has(t))return;if(!Sl(t,34,{noFeet:!!e.userData.toonInkNoFeet})){this.unbakeableInk.add(t);return}this.rebuildShaders(n)}}rebuildShaders(e){for(let t of Array.isArray(e)?e:[e]){t.needsUpdate=!0;let e=this.toons.get(t);e&&(e.needsUpdate=!0)}}isSmall(e){return e.geometry.boundingSphere||e.geometry.computeBoundingSphere(),e.updateWorldMatrix(!0,!1),!e.userData.toonInkAnyDistance&&(e.geometry.boundingSphere?.radius??0)*e.matrixWorld.getMaxScaleOnAxis()<Vl}addInk(e){if(!Kl(e.material))return;let t=!!e.userData[j],n=t?this.footlessInkGeometries:this.inkGeometries,r=this.isSmall(e),i=e.userData[se],a=typeof i==`string`?this.sharedInk.get(i):n.get(e.geometry);a||(a=xl(e.geometry,34,{noFeet:t}),a.computeBoundingSphere(),typeof i==`string`?this.sharedInk.set(i,a):(n.set(e.geometry,a),this.disposeWith(n,e.geometry,a)));let o=new ie(a,this.inkMaterial);o.renderOrder=10,o.raycast=()=>{},r&&(o.userData[Hl]=!0),e.add(o),o.updateWorldMatrix(!1,!1)}visit(e,t){if(!e.visible&&!e.userData[Hl])return;let n=t||!!e.userData.toonInk;this.swapIn(e,n);let{children:r}=e;for(let e=0;e<r.length;e++)this.visit(r[e],n)}swapIn(e,t){if(e.userData[Hl]){if(!this.inkOn)return;let t=e.geometry.boundingSphere,n=0;t?(Ul.copy(t.center).applyMatrix4(e.matrixWorld),n=t.radius*e.matrixWorld.getMaxScaleOnAxis()):Ul.setFromMatrixPosition(e.matrixWorld),e.visible=Ul.distanceTo(this.eye)-n<this.inkNearM+(e.visible?5:0);return}if(this.makeScreenInk?this.markForScreenInk(e,t):this.inkOn&&t&&e instanceof U&&!(e instanceof x)&&!this.inkChecked.has(e)&&(this.inkChecked.add(e),this.addInk(e)),e instanceof a?this.scaleLight(e,zl):e instanceof nn&&this.scaleLight(e,Rl),!(e instanceof U))return;let n=e.material,r=this.toonFor(n);r!==n&&(this.swapped.push(e),this.originals.push(n),e.material=r)}constructor(e,{coarse:t=!1,screenInk:n,lap:r}={}){this.renderer=e,this.makeScreenInk=n??null,this.lap=r??null,this.inkMaterial=new Re({color:hn(Kt),transparent:!0,opacity:Bl,depthWrite:!1}),this.inkMaterial.onBeforeCompile=this.pullInk,this.inkNearM=t?40:60}set ink(e){this.inkOn=e,this.inkMaterial.visible=e}render(e,t){let n=e.matrixWorldAutoUpdate;n&&e.updateMatrixWorld(),t.updateWorldMatrix(!0,!1),this.eye.setFromMatrixPosition(t.matrixWorld);try{e.matrixWorldAutoUpdate=!1;let n=this.inkOn?this.screenInkFor(e,t):null;this.drawsScreenInk=n!==null,this.visit(e,!1),this.lap?.(dl.SCENE_WALK),n&&this.drewScreenInk(n)||this.renderer.render(e,t),this.lap?.(dl.RENDER)}finally{e.matrixWorldAutoUpdate=n;for(let e=0;e<this.swapped.length;e++)this.swapped[e].material=this.originals[e];for(let e=0;e<this.lights.length;e++)this.lights[e].intensity=this.intensities[e];this.swapped.length=0,this.originals.length=0,this.lights.length=0,this.intensities.length=0,this.lap?.(dl.SCENE_WALK)}}screenInkFor(e,t){if(!this.makeScreenInk||this.screenInkFailed||!(t instanceof er))return null;if(this.screenInk&&this.screenInkCamera!==t){try{this.screenInk.dispose()}catch(e){return this.giveUpScreenInk(e),null}this.screenInk=null}if(!this.screenInk){try{this.screenInk=this.makeScreenInk(e,t)}catch(e){return this.giveUpScreenInk(e),null}this.screenInkCamera=t}return this.screenInk}drewScreenInk(e){try{return e.render(),!0}catch(e){return this.giveUpScreenInk(e),!1}}giveUpScreenInk(e){console.warn(`Ink pass failed: the world is drawn without ink`,e),this.screenInkFailed=!0;try{this.screenInk?.dispose()}catch{}this.screenInk=null,this.screenInkCamera=null}disposeWith(e,t,n){let r=()=>{t.removeEventListener(`dispose`,r),e.delete(t),n.dispose()};t.addEventListener(`dispose`,r)}scaleLight(e,t){this.lights.push(e),this.intensities.push(e.intensity),e.intensity*=t}toonFor(e){if(!Array.isArray(e))return this.toonForOne(e);let t=this.toonArrays.get(e);if(!t)t=e.map(e=>this.toonForOne(e)),this.toonArrays.set(e,t);else for(let n=0;n<e.length;n++)t[n]=this.toonForOne(e[n]);return t}toonForOne(e){if(!Wl(e))return e;let t=this.toons.get(e);return t||(t=this.createToon(e),this.toons.set(e,t)),t.color.copy(e.color),t.emissive.copy(e.emissive),t.emissiveIntensity=e.emissiveIntensity,t.opacity=e.opacity,t.visible=e.visible,Ie(t,B(e)),Dn(t,un(e)),t}gradientFor(e){let t=this.gradients.get(e);return t||(t=Yl(Ll[e]),e===`ground`&&(t.minFilter=t.magFilter=Cn),this.gradients.set(e,t)),t}createToon(e){let t=Jl(e),n=new yn({name:e.name,gradientMap:this.gradientFor(t),map:e.map,alphaMap:e.alphaMap,normalMap:e.normalMap,emissiveMap:e.emissiveMap,vertexColors:e.vertexColors,side:e.side,forceSinglePass:e.forceSinglePass,transparent:e.transparent,alphaTest:e.alphaTest,depthWrite:e.depthWrite,depthTest:e.depthTest,polygonOffset:e.polygonOffset,polygonOffsetFactor:e.polygonOffsetFactor,polygonOffsetUnits:e.polygonOffsetUnits,fog:e.fog,clippingPlanes:e.clippingPlanes,clipIntersection:e.clipIntersection,clipShadows:e.clipShadows});return n.flatShading=e.flatShading,t===`ground`&&n.normalScale.copy(e.normalScale),e.addEventListener(`dispose`,()=>n.dispose()),n}},Zl=`boltOn`,Ql={PAINT:`paint`,PLASTIC:`plastic`,CHROME:`chrome`,LENS:`lens`},$l={[Ql.PAINT]:`body_kit_paint`,[Ql.PLASTIC]:`kit_plastic`,[Ql.CHROME]:`kit_chrome`,[Ql.LENS]:`kit_lens`},eu=13619926,tu,nu=()=>tu??={[Ql.PLASTIC]:new Et({color:hn(1776671),roughness:.6,name:$l.plastic}),[Ql.CHROME]:new Et({color:hn(15791095),metalness:.35,roughness:.1,name:$l.chrome}),[Ql.LENS]:new Et({color:hn(15985872),roughness:.2,name:$l.lens})},ru=new Map;function iu(e,t,n){let r=ru.get(e);if(!r){let{seat:i,shapes:a,lampGroup:o}=t(n);r={seat:i,lampGroup:o,geometries:{},refs:0};for(let e of Object.values(Ql)){let t=a[e];if(!t?.length)continue;let n=t.map(e=>{let t=e.index?e.toNonIndexed():e;return t.deleteAttribute(`uv`),t}),i=be(n);Sl(i,34);for(let e of[...t,...n])e.dispose();r.geometries[e]=i}ru.set(e,r)}return r.refs++,r}function au(e){let t=ru.get(e);if(!(!t||--t.refs>0)){for(let e of Object.values(t.geometries))e.dispose();ru.delete(e)}}var ou=new ln,su=new ln;function cu(t,n){t.traverse(t=>{t instanceof U&&!t.userData.boltOn&&e(t.name)&&!Array.isArray(t.material)&&t.material instanceof Et&&n.copy(t.material.color)})}var lu=0;function uu(e){let t=lu++,n=new WeakMap,r=e=>{let t=n.get(e.root);if(!t)return;n.delete(e.root);for(let e of t.unlamp)e();t.group.removeFromParent();let r=t.group.getObjectByName($l[Ql.PAINT]),i=r instanceof U?[r.material].flat():[];for(let n of new Set([t.paint,...i]))(e.materials.delete(n)||n===t.paint)&&n.dispose();au(t.key)};return{apply(i,a){if(n.get(i.root)?.id===(a??void 0))return;r(i);let o=a?e[a]:void 0,{kit:s,body:c}=i;if(!o||!s||!c)return;let l=`${t}:${i.modelId}:${a}`,u=iu(l,o,s),d=new Et({roughness:.4,name:$l.paint}),f=new P,p=[];d.color.copy(hn(eu)),cu(c,d.color),i.materials.add(d);let m={...nu(),[Ql.PAINT]:d};for(let e of Object.values(Ql)){let t=u.geometries[e];if(!t)continue;let n=new U(t,m[e]);n.name=$l[e],n.userData[Zl]=!0,i.shade(n),f.add(n),e===Ql.LENS&&u.lampGroup&&p.push(i.lamp(n,u.lampGroup))}c.updateMatrix(),ou.copy(c.matrix).invert().multiply(su.makeTranslation(u.seat.x,u.seat.y,u.seat.z)).multiply(su.makeRotationX(u.seat.rotX)).decompose(f.position,f.quaternion,f.scale),f.name=`bolt_on_${a}`,c.add(f),n.set(i.root,{id:a,key:l,group:f,paint:d,unlamp:p})}}}var du=class extends N{constructor(e=new U,t=new H,n=new At,r=new H(1,1,1)){super();let i=[],a=[],o=[],s=new H,c=new W().getNormalMatrix(e.matrixWorld),l=new ln;l.makeRotationFromEuler(n),l.setPosition(t);let u=new ln;u.copy(l).invert(),d(),this.setAttribute(`position`,new $n(i,3)),this.setAttribute(`uv`,new $n(o,2)),a.length>0&&this.setAttribute(`normal`,new $n(a,3));function d(){let t=[],n=new H,c=new H,u=e.geometry,d=u.attributes.position,m=u.attributes.normal;if(u.index!==null){let e=u.index;for(let r=0;r<e.count;r++)n.fromBufferAttribute(d,e.getX(r)),m?(c.fromBufferAttribute(m,e.getX(r)),f(t,n,c)):f(t,n)}else{if(d===void 0)return;for(let e=0;e<d.count;e++)n.fromBufferAttribute(d,e),m?(c.fromBufferAttribute(m,e),f(t,n,c)):f(t,n)}t=p(t,s.set(1,0,0)),t=p(t,s.set(-1,0,0)),t=p(t,s.set(0,1,0)),t=p(t,s.set(0,-1,0)),t=p(t,s.set(0,0,1)),t=p(t,s.set(0,0,-1));for(let e=0;e<t.length;e++){let n=t[e];o.push(.5+n.position.x/r.x,.5+n.position.y/r.y),n.position.applyMatrix4(l),i.push(n.position.x,n.position.y,n.position.z),n.normal!==null&&a.push(n.normal.x,n.normal.y,n.normal.z)}}function f(t,n,r=null){n.applyMatrix4(e.matrixWorld),n.applyMatrix4(u),r?(r.applyNormalMatrix(c),t.push(new fu(n.clone(),r.clone()))):t.push(new fu(n.clone()))}function p(e,t){let n=[],i=.5*Math.abs(r.dot(t));for(let r=0;r<e.length;r+=3){let a=0,o,s,c,l,u=e[r+0].position.dot(t)-i,d=e[r+1].position.dot(t)-i,f=e[r+2].position.dot(t)-i,p=u>0,h=d>0,g=f>0;switch(a=+!!p+ +!!h+ +!!g,a){case 0:n.push(e[r]),n.push(e[r+1]),n.push(e[r+2]);break;case 1:if(p&&(o=e[r+1],s=e[r+2],c=m(e[r],o,t,i),l=m(e[r],s,t,i)),h){o=e[r],s=e[r+2],c=m(e[r+1],o,t,i),l=m(e[r+1],s,t,i),n.push(c),n.push(s.clone()),n.push(o.clone()),n.push(s.clone()),n.push(c.clone()),n.push(l);break}g&&(o=e[r],s=e[r+1],c=m(e[r+2],o,t,i),l=m(e[r+2],s,t,i)),n.push(o.clone()),n.push(s.clone()),n.push(c),n.push(l),n.push(c.clone()),n.push(s.clone());break;case 2:p||(o=e[r].clone(),s=m(o,e[r+1],t,i),c=m(o,e[r+2],t,i),n.push(o),n.push(s),n.push(c)),h||(o=e[r+1].clone(),s=m(o,e[r+2],t,i),c=m(o,e[r],t,i),n.push(o),n.push(s),n.push(c)),g||(o=e[r+2].clone(),s=m(o,e[r],t,i),c=m(o,e[r+1],t,i),n.push(o),n.push(s),n.push(c))}}return n}function m(e,t,n,r){let i=e.position.dot(n)-r,a=i/(i-(t.position.dot(n)-r)),o=new H(e.position.x+a*(t.position.x-e.position.x),e.position.y+a*(t.position.y-e.position.y),e.position.z+a*(t.position.z-e.position.z)),s=null;return e.normal!==null&&t.normal!==null&&(s=new H(e.normal.x+a*(t.normal.x-e.normal.x),e.normal.y+a*(t.normal.y-e.normal.y),e.normal.z+a*(t.normal.z-e.normal.z))),new fu(o,s)}}},fu=class{constructor(e,t=null){this.position=e,this.normal=t}clone(){let e=this.position.clone(),t=this.normal===null?null:this.normal.clone();return new this.constructor(e,t)}},pu=`decal`,mu=new U,hu=.45,gu=.25,_u=new H(0,1,-.5).normalize(),vu=.7,yu=.04,bu=.001,xu=.1,Su=new H(0,1,0),Cu=new H(1,0,0),wu=.006,Tu=.62,Eu=.45,Du=.85,Ou=.02,ku=5,Au=.1,ju=.6,Mu=.62;function Nu(e,t,n,r=null,i=null,a){let o=Fu(n);return o?Pu(Lu(e,t,o,r?.box??null,i,a),n,r):[]}function Pu(e,t,n){let r=[];for(let i of e){let e=[];for(let r of t){mu.geometry=r.geometry,mu.matrixWorld.copy(r.toFrame);let t=Uu(new du(mu,i.pos,i.rot,i.size),i.facing,i.facingMin??hu,n,i.lift??wu);t&&e.push(t)}if(!e.length)continue;let a=e.length===1?e[0]:be(e);if(e.length>1)for(let t of e)t.dispose();if(!a)continue;let o=new U(a,md(i.tex));o.name=pu,o.receiveShadow=!0,i.order&&(o.renderOrder=i.order),r.push(o)}return r}function Fu(e){let t=new V,n=new V;for(let r of e)r.geometry.boundingBox??r.geometry.computeBoundingBox(),t.union(n.copy(r.geometry.boundingBox).applyMatrix4(r.toFrame));return t.isEmpty()?null:t}function Iu(e){for(let t of e)t.removeFromParent(),t.geometry.dispose()}function Lu(e,t,n,r,i,a){let{min:o,max:s}=n,c=s.z-o.z,l=s.x-o.x,u=s.y-o.y,d=(e,t,r,i,a,o)=>Ru(n,e,t,r,i,a,o),f=(e,t,r,i)=>zu(n,e,t,r,i);if(e===Kn.FLAMES){let e=o.z-yu*c,t=.42*c,n=o.y+.32*u,r=.44*u,i=.34*c;return[d(1,e+t/2,t,n,r,_d().flamesNoseRight),d(-1,e+t/2,t,n,r,_d().flames),{...f(e+i/2,i,.85*l,_d().flamesBonnet),facing:_u,facingMin:vu}]}if(e===Kn.STRIPES)return[f((o.z+s.z)/2,1.02*c,ju,Od(t))];let p=o.z+(a?.at??Eu)*c,m=r&&i?.(p,r.min.y),h=m&&m.high-m.low>=Au?m:null,g=h?Math.min(Tu,Du*(h.high-h.low)):Tu,_=h?Math.min((h.low+h.high)/2+(a?.lift??0),h.high-g/2):o.y+.3*u;return[d(1,p,g,_,g,_d().rallyNumber),d(-1,p,g,_,g,_d().rallyNumber)]}function Ru(e,t,n,r,i,a,o){let s=e.max.x-e.min.x;return{pos:new H((e.min.x+e.max.x)/2+t*s/2,i,n),rot:new At(0,t*Math.PI/2,0),size:new H(r,a,s),facing:new H(t,0,0),tex:o}}function zu(e,t,n,r,i){return{pos:new H((e.min.x+e.max.x)/2,e.max.y,t),rot:new At(-Math.PI/2,0,0),size:new H(r,n,1.2*(e.max.y-e.min.y)),facing:new H(0,1,0),tex:i}}function Bu(e,t,n){let r=n.clone().invert(),i=new ln,a=new H,o=[],s=[],c=(e,t)=>{let n=e.geometry.getAttribute(`position`),c=e.geometry.getIndex(),l=c?c.count:n.count;i.multiplyMatrices(r,e.matrixWorld);for(let e=0;e<l;e++)a.fromBufferAttribute(n,c?c.getX(e):e).applyMatrix4(i),o.push(a.x,a.y,a.z),e%3==0&&s.push(t)};for(let t of e)c(t,!0);if(!o.length)return null;let l=new V().setFromArray(o);for(let e of t)c(e,!1);let u=new Map,d=new _n,f=new H,p=new H,m=new H,h=new H;return{box:l,covers:(e,t)=>{if(!d.set(e,t).intersectsBox(l))return!1;let n=`${t.x},${t.y},${t.z}`,r=u.get(n);r||(r=Vu(o,t),u.set(n,r));let i=bu,a=!1;for(let n of r.cellAt(e)){if(f.fromArray(o,n*9),p.fromArray(o,n*9+3),m.fromArray(o,n*9+6),!d.intersectTriangle(f,p,m,!1,h))continue;let r=h.sub(e).dot(t);r>i&&(i=r,a=s[n])}return a}}}function Vu(e,t){let n=new H().crossVectors(t,Math.abs(t.y)<.9?Su:Cu).normalize(),r=new H().crossVectors(t,n),i=new H,a=new Map,o=e=>Math.floor(e/xu);for(let t=0;t*9<e.length;t++){let s=1/0,c=-1/0,l=1/0,u=-1/0;for(let a=0;a<3;a++){i.fromArray(e,t*9+a*3);let o=i.dot(n),d=i.dot(r);s=Math.min(s,o),c=Math.max(c,o),l=Math.min(l,d),u=Math.max(u,d)}for(let e=o(s);e<=o(c);e++)for(let n=o(l);n<=o(u);n++){let r=`${e},${n}`,i=a.get(r);i?i.push(t):a.set(r,[t])}}let s=[];return{cellAt:e=>a.get(`${o(e.dot(n))},${o(e.dot(r))}`)??s}}function Hu(e,t,n){let r=new tn,i=new H,a=new H;return(o,s)=>{let c=null,l=null;for(let u=s-Ou;u>0;u-=Ou){i.set(ku,u,o).applyMatrix4(n),r.set(i,a.set(-1,0,0).transformDirection(n));let s=r.intersectObjects(e,!1)[0];if(s&&t.has(s.object)){let e=!!l&&l.low-u<=.07+1e-6;l=l&&e?{low:u,high:l.high}:{low:u,high:u},(!c||l.high-l.low>c.high-c.low)&&(c=l)}}return c&&c.high>c.low?c:null}}function Uu(e,t,n,r,i){let a=e.getAttribute(`position`),o=e.getAttribute(`normal`),s=e.getAttribute(`uv`);if(!a?.count||!o)return e.dispose(),null;let c=e=>{let r=o.getX(e),i=o.getY(e),a=o.getZ(e),s=(r*t.x+i*t.y+a*t.z)/(Math.hypot(r,i,a)||1);return Math.min(1,Math.max(0,(s-(n-gu))/gu))},l=[];for(let e=0;e+2<a.count;e+=3)Math.max(c(e),c(e+1),c(e+2))>0&&!(r&&Gu(a,e,r,t))&&l.push(e,e+1,e+2);if(!l.length)return e.dispose(),null;let u=(e,t,n=0)=>{let r=new Float32Array(l.length*t);return l.forEach((i,a)=>{for(let s=0;s<t;s++)r[a*t+s]=e.getComponent(i,s)+n*o.getComponent(i,s)}),new T(r,t)},d=new Float32Array(l.length*4).fill(1);l.forEach((e,t)=>{d[t*4+3]=c(e)});let f=new N;return f.setAttribute(`position`,u(a,3,i)),f.setAttribute(`normal`,u(o,3)),s&&f.setAttribute(`uv`,u(s,2)),f.setAttribute(`color`,new T(d,4)),e.dispose(),f}var Wu=new H;function Gu(e,t,n,r){return Wu.set((e.getX(t)+e.getX(t+1)+e.getX(t+2))/3,(e.getY(t)+e.getY(t+1)+e.getY(t+2))/3,(e.getZ(t)+e.getZ(t+1)+e.getZ(t+2))/3),n.covers(Wu,r)}var Ku=.003,qu=-1,Ju=.009,Yu=1,Xu=.38,Zu=.02,Qu=.55,$u=.35;function ed(e,t,n=null){let r=Fu(t);if(!r)return[];let{side:i,top:a}=sd(e),o=r.max.z-r.min.z,s=r.max.x-r.min.x,c=r.max.y-r.min.y,l=(r.min.z+r.max.z)/2,u=(r.min.y+r.max.y)/2,d=[Ru(r,1,l,o,u,c,i),Ru(r,-1,l,o,u,c,i),zu(r,l,o,s,a)];for(let e of d)e.lift=Ku,e.order=qu;return Pu(d,t,n)}function td(e,t,n=null){let r=Fu(t);if(!r)return[];let i=nd[e];if(!i)return[];let a=r.max.x-r.min.x,o=r.max.y-r.min.y,s=i.share===void 0?i.widthM:i.share*a,c=s/i.aspect,l=r.min.y+Xu*o,u=n?n.box.min.y-Zu-c/2:r.min.y+Qu*o,d=i.share===void 0?l:Math.max(u,r.min.y+c/2);return Pu([{pos:new H((r.min.x+r.max.x)/2,d,r.max.z),rot:new At(0,0,0),size:new H(s,c,.6),facing:new H(0,0,1),facingMin:$u,tex:id(e,i),lift:Ju,order:Yu}],t,n)}var nd={[Vn.ELK]:{text:yt[Vn.ELK],widthM:.7,aspect:4.4,background:`#f2d21b`,ink:`#161616`},[Vn.VRIGSTAD]:{text:yt[Vn.VRIGSTAD],widthM:.46,aspect:2.6,background:`#f6f3ea`,ink:`#b3121f`},[Vn.RAGGARE]:{text:yt[Vn.RAGGARE],share:.8,aspect:4.5,ink:`#f6f3ea`,outline:`#161616`}},rd=new Map;function id(e,t){let n=rd.get(e);if(!n){let r=1024,i=Math.round(r/t.aspect);n=hd(r,i,e=>{let n=i*.08;t.background&&(e.beginPath(),e.roundRect(n/2,n/2,r-n,i-n,i*.18),e.fillStyle=t.background,e.fill(),e.lineWidth=n,e.strokeStyle=`#161616`,e.stroke());let a=i*.62,o=e=>`900 ${e}px "Arial Black", Arial, sans-serif`;e.font=o(a);let s=r-4*n,c=e.measureText(t.text).width;c>s&&(a*=s/c),e.font=o(a),e.textAlign=`center`,e.textBaseline=`middle`,e.lineJoin=`round`,t.outline&&(e.lineWidth=a*.16,e.strokeStyle=t.outline,e.strokeText(t.text,r/2,i/2+a*.04)),e.fillStyle=t.ink,e.fillText(t.text,r/2,i/2+a*.04)}),rd.set(e,n)}return n}function ad(e){let t=e;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var od=new Map;function sd(e){let t=od.get(e);if(!t){let n=e===Qt.RUST?fd:ud;t={side:hd(1024,320,e=>n(e,1024,320,1)),top:hd(512,1024,e=>n(e,512,1024,2))},od.set(e,t)}return t}var cd=`#8a7d4b`,ld=[`#4e5a2a`,`#5b4026`,`#2c3b22`];function ud(e,t,n,r){let i=ad(1e3+r);e.fillStyle=cd,e.fillRect(0,0,t,n);let a=Math.min(t,n);for(let r of ld){e.fillStyle=r;for(let r=0;r<16;r++){let r=i()*t,o=i()*n;for(let t=0;t<4;t++)e.beginPath(),e.ellipse(r+(i()-.5)*a*.2,o+(i()-.5)*a*.12,a*(.07+i()*.12),a*(.04+i()*.07),i()*Math.PI,0,Math.PI*2),e.fill()}}}var dd=[`#7a3d1a`,`#a2531f`,`#5a2c14`,`#c27a37`];function fd(e,t,n,r){let i=ad(2e3+r),a=Math.min(t,n),o=t>n,s=(t,n,r)=>{for(let a=0;a<5;a++)e.globalAlpha=.35+i()*.45,e.fillStyle=dd[Math.floor(i()*dd.length)],e.beginPath(),e.ellipse(t+(i()-.5)*r,n+(i()-.5)*r*.6,r*(.4+i()*.6),r*(.25+i()*.4),i()*Math.PI,0,Math.PI*2),e.fill()};if(o)for(let e=0;e<70;e++)s(i()*t,n*(.78+i()*.22),a*(.04+i()*.07));for(let e=0;e<(o?22:34);e++)s(i()*t,i()*n*(o?.85:1),a*(.015+i()*.05));e.globalAlpha=1}var pd=new Map;function md(e){let t=pd.get(e);return t||(t=new Et({map:e,vertexColors:!0,transparent:!0,alphaTest:.02,depthWrite:!1,roughness:.4}),pd.set(e,t)),t}function hd(e,t,n){let r=document.createElement(`canvas`);r.width=e,r.height=t,n(r.getContext(`2d`));let i=new ne(r);return i.colorSpace=_e,i.anisotropy=4,i}var gd=null,_d=()=>gd??=vd();function vd(){let e=hd(1024,280,e=>Td(e,1024,280,yd)),t=e.clone();return t.repeat.x=-1,t.offset.x=1,t.needsUpdate=!0,{flames:e,flamesNoseRight:t,flamesBonnet:hd(512,1024,e=>{e.translate(512,0),e.rotate(Math.PI/2),Td(e,1024,512,bd)}),rallyNumber:hd(256,256,e=>{e.beginPath(),e.arc(128,128,118,0,Math.PI*2),e.fillStyle=`#f6f3ea`,e.fill(),e.lineWidth=10,e.strokeStyle=`#161616`,e.stroke(),e.fillStyle=`#161616`,e.font=`900 132px "Arial Black", Arial, sans-serif`,e.textAlign=`center`,e.textBaseline=`middle`,e.fillText(`69`,128,136)})}}var yd=[{y:.26,tipX:.95,tipY:.2,half:.14,bend:.12,phase:.4,waves:7.5},{y:.44,tipX:.7,tipY:.38,half:.15,bend:.2,phase:2.6,waves:7},{y:.6,tipX:.9,tipY:.58,half:.15,bend:.2,phase:4.6,waves:7.5},{y:.76,tipX:.6,tipY:.78,half:.12,bend:.1,phase:1.5,waves:7}],bd=[{y:.12,tipX:.78,tipY:.08,half:.09,bend:.06,phase:3},{y:.3,tipX:.98,tipY:.24,half:.1,bend:.07,phase:.6},{y:.5,tipX:.72,tipY:.5,half:.1,bend:.08,phase:2},{y:.7,tipX:.98,tipY:.76,half:.1,bend:.07,phase:4.4},{y:.88,tipX:.78,tipY:.92,half:.09,bend:.06,phase:1.4}],xd=.16,Sd=40;function Cd(e,t,n,r,i){let a=xd*t,o=a+(e.tipX*t-a)*i,s=t=>{let r=t*t*(3-2*t);return[a*(1-t)*.4+o*t,(e.y+(e.tipY-e.y)*r)*n+Math.sin(e.phase+t*(e.waves??5.2))*e.bend*n*Math.sin(Math.PI*t)-t**4*.06*n]},c=[],l=[];for(let t=0;t<=Sd;t++){let i=t/Sd,[a,o]=s(i),[u,d]=s(Math.min(1,i+.01)),[f,p]=s(Math.max(0,i-.01)),m=u-f,h=d-p,g=Math.hypot(m,h)||1,_=e.half*n*r*(1-i)**.75*(1+.18*Math.sin(e.phase*2+i*9));c.push([a+h/g*_,o-m/g*_]),l.push([a-h/g*_,o+m/g*_])}return[...c,...l.reverse()]}function wd(e,t){e.moveTo(t[0][0],t[0][1]);for(let n=1;n<t.length-1;n++){let[r,i]=t[n],[a,o]=t[n+1];e.quadraticCurveTo(r,i,(r+a)/2,(i+o)/2)}let n=t.at(-1);e.lineTo(n[0],n[1])}function Td(e,t,n,r){let i=e.createLinearGradient(0,0,t,0);i.addColorStop(0,`#fff3b0`),i.addColorStop(.3,`#ffd21f`),i.addColorStop(.65,`#ff7a12`),i.addColorStop(1,`#d4231a`);let a=e.createLinearGradient(0,0,t,0);a.addColorStop(0,`#fffbe6`),a.addColorStop(.5,`#ffe45c`),a.addColorStop(1,`#ffb020`);let o=Math.min(...r.map(e=>e.y-e.half))*n,s=Math.max(...r.map(e=>e.y+e.half))*n,c=xd*t,l=()=>{e.beginPath(),e.rect(0,o,c,s-o);for(let i of r)wd(e,Cd(i,t,n,1,1))};e.lineJoin=`round`,l(),e.lineWidth=.05*n,e.strokeStyle=`#7a1208`,e.stroke(),l(),e.fillStyle=i,e.fill(`nonzero`),e.beginPath();for(let i of r)wd(e,Cd(i,t,n,.42,.72));e.fillStyle=a,e.fill(`nonzero`)}function Ed(e){let t=Number.parseInt(e.slice(1),16);return(.2126*(t>>16)+.7152*(t>>8&255)+.0722*(t&255))/255>Mu?`#1b1b1b`:`#f4f1e6`}var Dd=new Map;function Od(e){let t=Ed(e),n=Dd.get(t);return n||(n=hd(120,8,e=>{e.fillStyle=t,e.fillRect(0,0,44,8),e.fillRect(76,0,44,8)}),Dd.set(t,n)),n}function kd(e){let t=new Set,n=[],r=[];e.getObjectByName(xn)?.traverse(e=>t.add(e));let i=t=>!!t&&t!==e&&(t.name.startsWith(`glass_`)||i(t.parent));return e.traverse(e=>{e instanceof U&&!t.has(e)&&!e.userData.cockpitStandIn&&!e.userData.boltOn&&e.name!==`decal`&&(i(e)?n:r).push(e)}),{windows:n,solid:r}}function Ad(t,n){let r=t.parent,i=t.getObjectByName(re);if(!r||!i?.parent)return[];let a=i.parent,o={y:a.position.y,x:a.rotation.x,z:a.rotation.z};a.position.y=a.rotation.x=a.rotation.z=0;try{r.updateMatrixWorld(!0);let a=r.matrixWorld.clone().invert(),o=[];i.traverse(t=>{t instanceof U&&e(t.name)&&!t.userData.boltOn&&o.push({geometry:t.geometry,toFrame:a.clone().multiply(t.matrixWorld)})});let{windows:s,solid:c}=kd(t),l=n({panels:o,glass:Bu(s,c,r.matrixWorld),sideSpan:()=>Hu(c,new Set(c.filter(t=>e(t.name))),r.matrixWorld)}),u=a.clone().multiply(i.matrixWorld).invert();for(let e of l)e.geometry.applyMatrix4(u),i.add(e);return l}finally{a.position.y=o.y,a.rotation.x=o.x,a.rotation.z=o.z,r.updateMatrixWorld(!0)}}var jd=256,Md=128,Nd=128,Pd=`#c4261b`,Fd=`#f6c21c`,Id=[`#4b5a2f`,`#2c3320`],Ld=46,Rd={STRIPES:`stripes`,FLAMES:`flames`,CAMO:`camo`},zd=new Map;function Bd(e,t,n,r){let i=zd.get(e);if(!i){let a=document.createElement(`canvas`);a.width=t,a.height=n,r(a.getContext(`2d`)),i=new ne(a),i.colorSpace=_e,i.anisotropy=4,zd.set(e,i)}return i}var Vd=e=>Hd(e)>.55?`#14161a`:`#f2f3f5`;function Hd(e){let t=Number.parseInt(e.slice(1),16);return(.2126*(t>>16)+.7152*(t>>8&255)+.0722*(t&255))/255}function Ud(e,t){return Bd(`${e}:${t}`,jd,Md,n=>{if(n.fillStyle=t,n.fillRect(0,0,jd,Md),e===Rd.STRIPES)n.fillStyle=Vd(t),n.fillRect(0,Md*.34,jd,Md*.11),n.fillRect(0,Md*.55,jd,Md*.11);else if(e===Rd.FLAMES)for(let[e,t]of[[Pd,1],[Fd,.6]]){n.fillStyle=e;for(let e=0;e<4;e++){let r=Md*(.15+.22*e),i=jd*(.55+.12*(e*3%4))*t,a=Md*.15*t;n.beginPath(),n.moveTo(jd,r-a),n.quadraticCurveTo(jd-i*.5,r-a*.6,jd-i,r+a*.2),n.quadraticCurveTo(jd-i*.45,r+a*.5,jd,r+a),n.closePath(),n.fill()}}else{let e=7,t=()=>(e=e*16807%2147483647,e/2147483647);for(let e=0;e<Ld;e++)n.fillStyle=Id[e%2],n.beginPath(),n.ellipse(t()*jd,t()*Md,14+t()*22,8+t()*14,t()*Math.PI,0,7),n.fill()}})}function Wd(e,t){return Bd(`nr:${e}:${t}`,Nd,Nd,n=>{n.fillStyle=t,n.fillRect(0,0,Nd,Nd),n.fillStyle=Vd(t),n.font=`900 ${String(e).length>1?82:100}px Arial Black, Arial, sans-serif`,n.textAlign=`center`,n.textBaseline=`middle`,n.fillText(String(e),Nd/2,68,Nd*.86)})}var Gd={PATTERN:`pattern`,SIDE_NUMBER:`side-number`,FRONT_NUMBER:`front-number`},Kd=`bikeUvMode`;function qd(e,t){if(e.userData[Kd]===t)return;e.computeBoundingBox();let{min:n,max:r}=e.boundingBox,i=e.attributes.position,a=new Float32Array(i.count*2),o=Math.max(r.x-n.x,1e-6),s=Math.max(r.y-n.y,1e-6),c=Math.max(r.z-n.z,1e-6);for(let e=0;e<i.count;e++){let l=i.getX(e),u=i.getY(e),d=i.getZ(e),f;f=t===Gd.FRONT_NUMBER?(r.x-l)/o:t===Gd.SIDE_NUMBER&&l<0?(d-n.z)/c:(r.z-d)/c,a[e*2]=f,a[e*2+1]=(u-n.y)/s}e.setAttribute(`uv`,new T(a,2)),e.userData[Kd]=t}var Jd={PLASTICS:`plastics`,GRAPHICS:`graphics`,NUMBER:`number`},Yd={BODY:`body`,PANEL:`panel`,TRIM:`trim`,PLATE:`plate`},Xd=[[/white plastic/,Yd.BODY],[/tank stripe blue/,Yd.PANEL],[/tank stripe yellow|plate ring/,Yd.TRIM],[/plate white/,Yd.PLATE]],Zd=`#1b1d22`,Qd=`#f2f3f5`,$d=`#1c4fb5`,ef={orange:{body:`#f26a1b`,panel:Zd,trim:Qd,plate:Qd},"white-blue":{body:Qd,panel:$d,trim:$d,plate:$d},lime:{body:`#86c440`,panel:Zd,trim:Qd,plate:Qd},yellow:{body:`#f2c21b`,panel:Zd,trim:Qd,plate:Qd}},tf=`stockBikeMaterial`,nf=`steering`,rf=/^nr-(\d+)$/,af=new WeakMap;function of(e){let t=e.clone().convertLinearToSRGB(),n=e=>Math.round(Math.min(Math.max(e,0),1)*255).toString(16).padStart(2,`0`);return`#${n(t.r)}${n(t.g)}${n(t.b)}`}function sf({root:e,materials:t},n,r){let i=af.get(e)??{choice:{plastics:null,graphics:null,number:null},made:[]};af.set(e,i),i.choice[n]=r;for(let e of i.made)t.delete(e),e.dispose();i.made=[];let{plastics:a,graphics:o,number:s}=i.choice,c=a?ef[a]:void 0,l=s?Number(rf.exec(s)?.[1]):NaN,u=new Map;e.traverse(e=>{if(!(e instanceof U)||Array.isArray(e.material))return;e.userData[tf]??=e.material;let n=e.userData[tf],r=Xd.find(([e])=>e.test(n.name.toLowerCase()))?.[1];if(!r||!(n instanceof Et))return;let a=e.parent?.name===nf,s=r===Yd.BODY&&o?o:null,d=r===Yd.PLATE&&!Number.isNaN(l),f=c?c[r]:of(n.color);if(!c&&!s&&!d){e.material=n;return}let p=`${n.uuid}:${f}:${s??``}:${d?(a?`f`:`s`)+l:``}`,m=u.get(p);if(!m){m=n.clone();let e=m;s?(e.map=Ud(s,f),e.color.set(16777215)):d?(e.map=Wd(l,f),e.color.set(16777215)):e.color.copy(hn(f)),e.name=n.name,u.set(p,m),i.made.push(m),t.add(m)}s&&qd(e.geometry,Gd.PATTERN),d&&qd(e.geometry,a?Gd.FRONT_NUMBER:Gd.SIDE_NUMBER),e.material=m})}var cf={apply:(e,t)=>sf(e,Jd.PLASTICS,t)},lf={apply:(e,t)=>sf(e,Jd.GRAPHICS,t)},uf={apply:(e,t)=>sf(e,Jd.NUMBER,t)},df=/^rim /,ff=`stockBikeRimMaterial`,pf={black:{colour:1447706,metalness:.3,roughness:.4,name:`rim_black`},blue:{colour:1922504,metalness:.35,roughness:.25,name:`rim_alloy_blue`},silver:{colour:14672872,metalness:.35,roughness:.15,name:`rim_chrome`}},mf={apply({root:e,materials:t},n){let r=n?pf[n]:void 0,i=new Map,a=new Set;e.traverse(e=>{if(!(e instanceof U)||Array.isArray(e.material))return;e.userData[ff]??=e.material;let n=e.userData[ff];if(!df.test(n.name))return;if(e.material!==n&&a.add(e.material),!r||!(n instanceof Et)){e.material=n;return}let o=i.get(n);o||(o=n.clone(),o.color.copy(hn(r.colour)),o.metalness=r.metalness,o.roughness=r.roughness,o.name=r.name,i.set(n,o),t.add(o)),e.material=o});for(let e of a)t.delete(e),e.dispose()}},hf=14,gf=(e,t,n,r,i,a,o=0)=>new ze(e,t,n).rotateX(o).translate(r,i,a),_f=(e,t,n,r,i)=>new rt(e,e,t,hf).rotateZ(Math.PI/2).translate(n,r,i),vf=(e,t,n,r,i)=>new rt(e,e,t,hf).rotateX(Math.PI/2).translate(n,r,i),yf=(e,t,n,r,i)=>new rt(e,e,t,hf).rotateX(Math.PI/2).translate(n,r,i-t/2),bf=.55,xf=.004,Sf=.72,Cf={from:-.55,to:.75},wf=.035,Tf=e=>({x:0,y:e.exhaust.y,z:e.exhaust.z,rotX:0}),Ef=(e,t,n,r)=>({[Ql.CHROME]:[yf(e,t,r,0,n)],[Ql.PLASTIC]:[vf(e*Sf,xf,r,0,n+xf/2)]}),Df=(...e)=>({[Ql.CHROME]:e.flatMap(e=>e[Ql.CHROME]),[Ql.PLASTIC]:e.flatMap(e=>e[Ql.PLASTIC])}),Of=e=>({seat:Tf(e),shapes:Df(Ef(.04,.2,.07,bf))}),kf=e=>({seat:Tf(e),shapes:Df(Ef(.034,.22,.06,-.55),Ef(.034,.22,.06,bf))}),Af=e=>({seat:Tf(e),shapes:Df(Ef(.075,.5,.14,bf))}),jf=e=>{let{sideX:t,sillY:n}=e.exhaust,r=Cf.to-Cf.from,i=t-wf,a=.05,o=n,s=[-i,i].map(e=>yf(a,r,e,0,Cf.to));return{seat:{x:0,y:o,z:0,rotX:0},shapes:{[Ql.CHROME]:s,[Ql.PLASTIC]:[...[-i,i].map(e=>vf(a*Sf,xf,e,0,Cf.to+xf/2)),...[-i,i].flatMap(e=>[gf(.03,.05,.04,e,a*.6,Cf.from+.2),gf(.03,.05,.04,e,a*.6,Cf.to-.2)])]}}},Mf=uu({[ar.CHROME_TIP]:Of,[ar.TWIN]:kf,[ar.SIDE]:jf,[ar.KANON]:Af}),Nf={apply({root:t,materials:n},r){t.getObjectByName(re)?.traverse(t=>{if(!(t instanceof U)||!e(t.name))return;let i=e=>{if(!(e instanceof Et)||e.clippingPlanes?.length||!r&&!n.has(e))return e;let t=tt(r??void 0,kl(e));if(n.has(e)&&jl(e)===t)return e;let i=Nl(n,e,t);return Ml(i,t),i};t.material=Array.isArray(t.material)?t.material.map(i):i(t.material)})}},Pf={apply(){}},Ff=/^trim_(rim|spokes)_(?!whitewall)/,If=`stockRimMaterial`,Lf={[Lt.CHROME]:{colour:16185595,metalness:.35,roughness:.08,name:`rim_chrome`},[Lt.GOLD]:{colour:13936170,metalness:.35,roughness:.25,name:`rim_alloy_gold`},[Lt.BLACK]:{colour:1447706,metalness:.3,roughness:.4,name:`rim_black`}},Rf={apply({root:e,materials:t},n){let r=n&&Object.hasOwn(Lf,n)?Lf[n]:void 0,i=new Map,a=new Set;e.traverse(e=>{if(!(e instanceof U)||!Ff.test(e.name)||Array.isArray(e.material))return;e.userData[If]??=e.material;let n=e.userData[If];if(e.material!==n&&a.add(e.material),!r||!(n instanceof Et)){e.material=n;return}let o=i.get(n);o||(o=n.clone(),o.color.copy(hn(r.colour)),o.metalness=r.metalness,o.roughness=r.roughness,o.name=r.name,i.set(n,o),t.add(o)),e.material=o});for(let e of a)t.delete(e),e.dispose()}},zf=.8,Bf=.8,Vf=1.5,Hf=.5,Uf=4,Wf=(e,t=(e.roof.zFront+e.roof.zBack)/2)=>({x:0,y:e.roof.y,z:t,rotX:0}),Gf=e=>e.roof.zBack-e.roof.zFront,Kf=e=>{let t=Math.min(Vf,Gf(e)*zf),n=Math.min(Hf,e.roof.halfWidth*Bf),r=Math.min(e.roof.halfWidth,n+.08),i=.04,a=bn;return{seat:Wf(e),shapes:{[Ql.PLASTIC]:[gf(n*2,a-i-.03,t,0,(i+a-.03)/2,0),gf(n*2-.1,.03,t-.14,0,a-.015,0),gf(n*2-.02,.1,.1,0,.14,-t/2+.02,-.4)],[Ql.CHROME]:[_f(.014,r*2,0,.02,-t*.32),_f(.014,r*2,0,.02,t*.32)]}}},qf=.52,Jf=.13,Yf=e=>{let t=Math.min(.5,e.roof.halfWidth*2*.7),n=Math.min(.4,Gf(e)*.4),r=qf/2;return{seat:Wf(e,e.roof.zFront+n),shapes:{[Ql.PAINT]:[Ht([[-.26,-.01],[-.26,Jf],[r,.03],[r,-.01]],t,.01)],[Ql.PLASTIC]:[gf(t*.8,Jf*.6,.02,0,Jf*.45,-.265)]}}},Xf=e=>{let t=Math.min(e.roof.halfWidth*2*.9,1.2),n=t/4.5,r={h:.07,d:.09},i=.05+r.h/2,a=e=>(e-3/2)*n,o=Array.from({length:Uf},(e,t)=>t);return{seat:Wf(e,e.roof.zFront+.14),lampGroup:`head`,shapes:{[Ql.PLASTIC]:[gf(t,r.h,r.d,0,i,0),gf(.05,.05,.07,-t*.36,.025,0),gf(.05,.05,.07,t*.36,.025,0)],[Ql.CHROME]:o.map(e=>vf(.05,.02,a(e),i,-r.d/2)),[Ql.LENS]:o.map(e=>vf(.04,.022,a(e),i,-r.d/2-.008))}}},Zf=uu({[an.BOX]:Kf,[an.SCOOP]:Yf,[an.LIGHT_BAR]:Xf}),Qf=.85,$f=.9,ep=.5,tp=e=>Math.min(e.deck.halfWidth*$f,Qf),np=(e,t)=>({x:0,y:e.deck.y,z:e.deck.z,rotX:e.deck.pitchRad*t}),rp=e=>{let t=tp(e);return{seat:np(e,1),shapes:{[Ql.PAINT]:[gf(t*2,.025,.14,0,.04,0,-.18),gf(.02,.06,.14,-t,.035,0),gf(.02,.06,.14,t,.035,0)],[Ql.PLASTIC]:[gf(t*1.8,.03,.09,0,.012,.01)]}}},ip=e=>{let t=tp(e),n=t*.62;return{seat:np(e,ep),shapes:{[Ql.PAINT]:[gf(t*2,.035,.26,0,.18,.03,-.12)],[Ql.PLASTIC]:[gf(.035,.22999999999999998,.035,-n,.13/2,0),gf(.035,.22999999999999998,.035,n,.13/2,0)],[Ql.CHROME]:[gf(n*2,.02,.02,0,.09,0)]}}},ap=e=>{let t=tp(e),n=t*.5;return{seat:np(e,ep),shapes:{[Ql.PAINT]:[gf(t*2,.045,.34,0,.31,.05,-.14),gf(.02,.13,.4,-t,.31,.05),gf(.02,.13,.4,t,.31,.05)],[Ql.PLASTIC]:[gf(.04,.35,.07,-n,.25/2,.01),gf(.04,.35,.07,n,.25/2,.01),gf(t*2,.03,.03,0,.35,.22)]}}},op=uu({[Dt.LIP]:rp,[Dt.WELDED_WING]:ip,[Dt.BIG_WING]:ap});function sp(e){let t=new WeakMap,n=e=>{let n=t.get(e);n&&Iu(n.meshes),t.delete(e)};return{apply({root:r},i){(t.get(r)?.id??null)!==i&&(n(r),i&&t.set(r,{id:i,meshes:Ad(r,({panels:t,glass:n})=>e(i,t,n))}))},release:n}}var cp=sp(ed),lp=sp(td),up={apply(){}},dp={[ut.RIMS]:Rf,[ut.SPOILER]:op,[ut.ROOF]:Zf,[ut.EXHAUST]:Mf,[ut.FINISH]:Nf,[ut.VINYL]:cp,[ut.STICKER]:lp,[ut.TURBO]:up,[ut.GEARBOX]:up,[ut.BRAKES]:up,[ut.TYRES]:up,[ut.SUSPENSION]:up,[ut.BIKE_PLASTICS]:cf,[ut.BIKE_GRAPHICS]:lf,[ut.BIKE_NUMBER]:uf,[ut.BIKE_RIMS]:mf,[ut.NEON]:Pf},fp=new v,pp={OFF:`off`,RUN:`run`,FULL:`full`},mp=120,hp=15,gp=3,_p=8,vp=.35,yp=1,bp=.7,xp={head:16771010,rear:12849178,reverse:16775408,hazard:16751135},Sp=15922431,Cp=.5,wp=2,Tp=new WeakMap,Ep=new H,Dp=new H,Op=new H;function kp(e){let t=Tp.get(e);if(t!==void 0)return t;let n=e.attributes.position,r=e.index,i=r?r.count:n.count;t=0;for(let e=0;e+2<i;e+=3)Ep.fromBufferAttribute(n,r?r.getX(e):e),Dp.fromBufferAttribute(n,r?r.getX(e+1):e+1).sub(Ep),Op.fromBufferAttribute(n,r?r.getX(e+2):e+2).sub(Ep),t+=Dp.cross(Op).length()/2;return Tp.set(e,t),t}function Ap(e){return e.name===`body`||Ce.includes(e.name)?!0:!e.name.startsWith(`glass_`)&&kp(e.geometry)>=yp}function jp(e,t){return e===`head`?t.head>=.5?pp.FULL:t.head>0?pp.RUN:pp.OFF:e===`rear`?t.brake?pp.FULL:t.rear>0?pp.RUN:pp.OFF:t[e]?pp.FULL:pp.OFF}function Mp(e,t){for(let n=0;n<e.wheels.length;n++){let r=e.wheels[n],i=n===t?bp:1;r.pivot.scale.y=i,r.pivot.position.y=r.y-(1-i)*r.radius}e.squashed=t}var Np=class{coarse;onBody;lampsOf;loader=new z().setMeshoptDecoder(_);templates=new Map;views=[];records=new WeakMap;elapsed=vp;time=0;lit=new Map;constructor(e,t,n){this.coarse=e,this.onBody=t,this.lampsOf=n}template(e){let t=this.templates.get(e.id);return t||(t=this.loader.loadAsync(e.url).then(e=>e.scene),this.templates.set(e.id,t)),t}loadModel(e){e.status===`idle`&&(e.status=`loading`,this.template(e.definition).then(n=>{if(e.removed)return;let r=n.clone(!0);r.updateMatrixWorld(!0);let i=Ce.map(e=>r.getObjectByName(e));if(i.some(e=>!e)||!r.getObjectByName(`body`))throw Error(`Missing body/wheel nodes`);let a=r.getObjectByName(Be);for(let t=0;t<i.length;t++){let n=i[t],o=new P,s=new P,c=a&&n.parent===a?a:r;c.attach(n),o.position.copy(n.position),n.removeFromParent(),n.position.set(0,0,0),s.add(n),o.add(s),c.add(o);let l=t<2,u=e.definition;e.wheels.push({pivot:o,spin:s,front:l,radius:l&&`frontRadius`in u?u.frontRadius:u.radius,y:o.position.y,steered:c!==r})}if(a){let n=t.degToRad(`rakeDeg`in e.definition?e.definition.rakeDeg:0);r.attach(a),e.steering={node:a,rest:a.quaternion.clone(),axis:new H(0,Math.cos(n),Math.sin(n))}}e.squashed=-1;let o=r.getObjectByName(re),s=new P;r.attach(o),s.add(o),r.add(s);let c=e.definition.lamps,l=`coolHead`in e.definition&&e.definition.coolHead;r.traverse(t=>{if(!(t instanceof U))return;let n=Object.keys(c).find(e=>c[e]?.includes(t.name));if(n&&!Array.isArray(t.material)){let r=this.litVariants(t.material,n===`head`&&l?Sp:xp[n]);e.lamps.push({mesh:t,group:n,off:t.material,lit:r,look:pp.OFF})}t.castShadow=!this.coarse&&Ap(t),t.receiveShadow=!0,e.definition.police&&C.test(t.name)&&(t.material=t.material.clone(),e.materials.add(t.material),t.material.emissive.set(1535231).convertSRGBToLinear(),e.beacons.push(t.material))}),e.root=r,e.car.mesh.add(r),e.status=`loaded`,e.undress=this.onBody?.(e.car,s),e.color&&this.paint(e.car,e.color),e.decal&&this.dress(e),Object.keys(e.parts).length&&this.fit(e),this.updateVisibility(e)}).catch(t=>{e.removed||(e.status=`failed`,console.warn(`Vehicle asset failed:`,e.definition.id,t))}))}litVariants(e,t){let n=this.lit.get(e);n||(n=new Map,this.lit.set(e,n));let r=n.get(t);if(!r){let i=n=>{let r=e.clone();return r.emissive.set(t).convertSRGBToLinear(),r.emissiveIntensity=n,r.toneMapped=!1,r};r={[pp.RUN]:i(Cp),[pp.FULL]:i(wp)},n.set(t,r)}return r}light(e,t){for(let n of e.lamps){let e=jp(n.group,t);e!==n.look&&(n.look=e,n.mesh.material=e===pp.OFF?n.off:n.lit[e])}}updateVisibility(e){let t=e.selected&&e.status===`loaded`;e.fallback.visible=!t,e.root&&(e.root.visible=t)}paint(t,n){let r=this.records.get(t);if(!r||r.definition.police||`bakedPaint`in r.definition||(r.color=n,!r.root))return;let i=r.root.getObjectByName(re),a=tt(r.parts[ut.FINISH],n),o=e=>{let t=e.clippingPlanes?.length?e:Nl(r.materials,e,a);return t.color.set(n).convertSRGBToLinear(),Al(t,n),Ml(t,a),t};i?.traverse(t=>{t instanceof U&&e(t.name)&&(t.material=Array.isArray(t.material)?t.material.map(o):o(t.material))})}decorate(e,t,n){let r=this.records.get(e);r&&!r.definition.police&&(r.decal=t,r.color=n,r.root&&this.dress(r))}setParts(e,t){let n=this.records.get(e);n&&!n.definition.police&&(n.parts=t,this.fit(n))}fit(e){if(!e.root)return;let t=e.root,n={root:t,materials:e.materials,modelId:e.definition.id,kit:xt(e.definition),body:t.getObjectByName(`body`)??void 0,shade:e=>{e.castShadow=!this.coarse&&Ap(e),e.receiveShadow=!0},lamp:(t,n)=>this.addLamp(e,t,n)};for(let t of Object.keys(dp))dp[t].apply(n,e.parts[t]??null);e.color&&this.paint(e.car,e.color)}addLamp(e,t,n){let r=t.material,i=`coolHead`in e.definition&&e.definition.coolHead,a={mesh:t,group:n,off:r,lit:this.litVariants(r,n===`head`&&i?Sp:xp[n]),look:pp.OFF};return e.lamps.push(a),()=>{let t=e.lamps.indexOf(a);t>=0&&e.lamps.splice(t,1)}}dress(e){if(Iu(e.decals),e.decals=[],!e.decal||!e.root)return;let t=e.decal;e.decals=Ad(e.root,({panels:n,glass:r,sideSpan:i})=>Nu(t,e.color??`#ffffff`,n,r,t===Kn.RALLY_NUMBER?i():null,`rallyNumber`in e.definition?e.definition.rallyNumber:void 0))}attach(e,t,n,r){let i={car:e,definition:In(t),fallback:n,status:`idle`,wheels:[],materials:new Set,beacons:[],lamps:[],decal:null,decals:[],parts:e.parts??tr(),selected:!1,removed:!1,x:e.x,z:e.z,heading:e.h,travel:0,squashed:-1,distance:0,color:r,steer:0};this.views.push(i),this.records.set(e,i)}sync(e,t=e){let n=this.records.get(e);if(!n)return;let r=t.x-n.x,i=t.z-n.z,a=Math.hypot(r,i),o=t.h-n.heading;o=Math.atan2(Math.sin(o),Math.cos(o));let s=r*Math.sin(t.h)-i*Math.cos(t.h),c=Math.abs(s)>.001&&a<20?-Math.max(-.6,Math.min(.6,Math.atan(n.definition.wheelbase*o/s))):0;a<20&&(n.travel+=s),n.steer=c;let l=n.steering;l&&l.node.quaternion.copy(l.rest).multiply(fp.setFromAxisAngle(l.axis,c));for(let e of n.wheels)e.pivot.rotation.y=e.front&&!e.steered?c:0,e.spin.rotation.x=-n.travel/e.radius;n.x=t.x,n.z=t.z,n.heading=t.h}update(e,t){if(this.elapsed+=t,this.time+=t,this.elapsed>=vp){this.elapsed=0;for(let t of this.views)t.distance=Math.hypot(t.car.x-e.x,t.car.z-e.z)-(t.selected?hp:0);this.views.sort((e,t)=>e.distance-t.distance);let t=0;for(let e of this.views)e.selected=e.status!==`failed`&&e.distance<mp&&(!!e.car.saleKr||t++<(this.coarse?gp:_p)),e.selected&&this.loadModel(e),this.updateVisibility(e)}for(let e of this.views){e.squashed!==(e.car.flat??-1)&&Mp(e,e.car.flat??-1);for(let t of e.beacons)t.emissiveIntensity=e.selected&&Math.floor(this.time/.22)%2?1.8:0;this.lampsOf&&e.lamps.length&&e.root?.visible&&this.light(e,this.lampsOf(e.car))}}loaded(e){return this.records.get(e)?.status===`loaded`}visibleModel(e){let t=this.records.get(e)?.root;return t?.visible?t:null}steeringOf(e){let t=this.records.get(e);return t?.root?.visible&&t.steering?t.steering.node:null}definition(e){return this.records.get(e)?.definition}state(e){let t=this.records.get(e);return t?{id:t.definition.id,status:t.status,detailed:!!t.root?.visible,wheels:t.wheels.map(e=>({steer:e.steered?t.steer:e.pivot.rotation.y,spin:e.spin.rotation.x})),fallback:t.fallback.visible,lamps:Object.fromEntries(t.lamps.map(e=>[e.group,e.look])),decals:t.decals.length}:null}dispose(e){let t=this.records.get(e);if(t){if(t.removed=!0,t.root?.removeFromParent(),Iu(t.decals),t.root)for(let e of Object.keys(dp))dp[e].release?.(t.root);t.undress?.(),t.root&&(t.parts=tr(),this.fit(t));for(let e of t.materials)e.dispose();this.views.splice(this.views.indexOf(t),1),this.records.delete(e)}}};p.UNKNOWN,p.PARALLEL,p.DIAGONAL,p.PERPENDICULAR,p.UNKNOWN,p.PARALLEL,p.DIAGONAL,p.PERPENDICULAR,Xn.length,g.UNKNOWN,g.ASPHALT,g.PAVING,g.CONCRETE,g.GRAVEL,g.UNPAVED,g.GRASS;function Pp(e,t,n,{addedKeys:r=[],roads:i,...a}){let o=t.b.length-r.length,s=[...Array(o).fill(``),...r],c=i&&Us(t,i);return new nl(e,t.b,s,n,{...a,baseCount:o,streetAt:c})}var Fp={"street-lamp":{kind:`street-lamp`,modelId:`lamp-arm`,widthM:.3,depthM:.3,heightM:6.5,clearanceM:.5,carriagewayClearanceM:.5,treeClearanceM:1.5,dedupeRadiusM:12,junctionKeepM:0,maxSlopeDeg:15,emitter:{offset:[0,6.43,1.25],direction:[0,-1,0],coneDeg:120,rangeM:18}},bench:{kind:`bench`,modelId:`bench-wood`,widthM:1.8,depthM:.6,heightM:.8,clearanceM:.6,carriagewayClearanceM:1,treeClearanceM:2.5,dedupeRadiusM:4,junctionKeepM:8,maxSlopeDeg:8},"waste-bin":{kind:`waste-bin`,modelId:`bin-green`,widthM:.45,depthM:.45,heightM:.8,clearanceM:.3,carriagewayClearanceM:.6,treeClearanceM:2.5,dedupeRadiusM:4,junctionKeepM:8,maxSlopeDeg:8},"wheelie-bin":{kind:`wheelie-bin`,modelId:`wheelie-bin-green`,widthM:.6,depthM:.72,heightM:1.05,clearanceM:.15,carriagewayClearanceM:.5,treeClearanceM:1,dedupeRadiusM:2,junctionKeepM:3,maxSlopeDeg:10},mailbox:{kind:`mailbox`,modelId:`mailbox-green`,widthM:.36,depthM:.26,heightM:1.3,clearanceM:.3,carriagewayClearanceM:.5,treeClearanceM:1,dedupeRadiusM:3,junctionKeepM:3,maxSlopeDeg:15},"mailbox-stand":{kind:`mailbox-stand`,modelId:`mailbox-stand-4`,widthM:2.6,depthM:.3,heightM:1.3,clearanceM:.4,carriagewayClearanceM:.6,treeClearanceM:1.5,dedupeRadiusM:5,junctionKeepM:5,maxSlopeDeg:12},"street-cabinet":{kind:`street-cabinet`,modelId:`street-cabinet`,widthM:.8,depthM:.4,heightM:1.2,clearanceM:.3,carriagewayClearanceM:.8,treeClearanceM:1.2,dedupeRadiusM:4,junctionKeepM:3,maxSlopeDeg:12},"roadside-post":{kind:`roadside-post`,modelId:`roadside-post`,widthM:.12,depthM:.12,heightM:1.05,clearanceM:.2,carriagewayClearanceM:.4,treeClearanceM:.5,dedupeRadiusM:10,junctionKeepM:2,maxSlopeDeg:25},"silage-bale":{kind:`silage-bale`,modelId:`silage-bale-white`,widthM:1.3,depthM:1.5,heightM:1.5,clearanceM:.1,carriagewayClearanceM:3,treeClearanceM:1,dedupeRadiusM:1,junctionKeepM:0,maxSlopeDeg:12}};g.ASPHALT,Object.keys(Fp),2*Math.max(...Object.values(Fp).map(e=>Math.hypot(e.widthM,e.depthM)/2+e.clearanceM/2));var Ip=3884098,Lp=11449269,Rp=9080978,zp=9067066,Bp=3027507,Vp=3099194,Hp=2373676;function Up(e){let t=[],n=[],r=[],i=new I;for(let[a,o]of e){let e=a.index?a.toNonIndexed():a;i.set(o).convertSRGBToLinear();let s=e.getAttribute(`position`),c=e.getAttribute(`normal`);for(let e=0;e<s.count;e++)t.push(s.getX(e),s.getY(e),s.getZ(e)),n.push(c.getX(e),c.getY(e),c.getZ(e)),r.push(i.r,i.g,i.b);e.dispose(),e!==a&&a.dispose()}let a=new N;return a.setAttribute(`position`,new $n(t,3)),a.setAttribute(`normal`,new $n(n,3)),a.setAttribute(`color`,new $n(r,3)),a.computeBoundingSphere(),a}var Wp=(e,t,n,r,i,a,o=0)=>new ze(e,t,n).rotateX(o).translate(r,i,a),Gp=(e,t,n,r,i,a=!1)=>new rt(e,t,n,r,1,a).translate(0,i+n/2,0);function Kp(e,t,n){let r=-.18,i=e-.25;return{body:Up([[Gp(.16,.18,.45,8,0),Rp],[Gp(.055,.1,e-.45,8,.45,!0),Lp],[Wp(.07,.07,t,0,i+Math.sin(.18)*t/2,t/2*Math.cos(r),r),Lp],[Wp(.26*n,.1*n,.55*n,0,i+Math.sin(.18)*t+.02,t),Rp]]),glass:Up([[Wp(.2*n,.03,.45*n,0,i+Math.sin(.18)*t-.045,t),16051408]])}}var qp=.1,Jp=-.215-.195*Math.tan(qp)+.035/2;function Yp(){let e=[];for(let t of[-.13,0,.13])e.push([Wp(1.8,.04,.11,0,.45,t),zp]);for(let t of[.6,.74])e.push([Wp(1.8,.1,.035,0,t,Jp-(t-.6)*Math.tan(qp),-.1),zp]);for(let t of[-.78,.78])e.push([Wp(.05,.43,.05,t,.215,.2),Bp]),e.push([Wp(.05,.8,.05,t,.405,-.24,-.1),Bp]),e.push([Wp(.05,.04,.5,t,.42,-.02),Bp]);return{body:Up(e)}}function Xp(){return{body:Up([[Gp(.025,.03,.85,6,0,!0),Ip],[Gp(.2,.18,.55,10,.25),Vp],[Gp(.215,.215,.05,10,.8),Hp]])}}var Zp={green:3104058,black:2763821},Qp=1842204,$p={green:3100474,grey:7041129,black:2763564},em=Object.values($p),tm=1974560,nm=8022616,rm=8227456,im=5068112;function am(e){let t=e=>new rt(.1,.1,.06,8).rotateZ(Math.PI/2).translate(e,.1,-.25);return{body:Up([[Wp(.56,.92,.66,0,.5,.02),e],[Wp(.6,.05,.72,0,.985,0),e],[Wp(.5,.04,.04,0,1.03,-.33),Qp],[t(-.25),Qp],[t(.25),Qp]])}}function om(e,t){return[[Wp(.34,.4,.2,e,1.05,0),t],[Wp(.36,.025,.24,e,1.265,0,.18),t],[Wp(.3,.015,.005,e,1.17,.1025),tm]]}function sm(e){return{body:Up([[Wp(.07,.86,.07,0,.43,-.02),nm],...om(0,e)])}}function cm(e){let t=.4,n=e*t,r=[[Wp(.08,.9,.08,-n/2,.45,-.06),nm],[Wp(.08,.9,.08,n/2,.45,-.06),nm],[Wp(n+.08,.06,.26,0,.84,0),nm]];for(let i=0;i<e;i++)r.push(...om(-n/2+t*(i+.5),em[i%em.length]));return{body:Up(r)}}function lm(){return{body:Up([[Wp(.78,.12,.38,0,.06,0),im],[Wp(.76,.98,.36,0,.61,0),rm],[Wp(.8,.08,.4,0,1.14,0),rm]])}}var um=15658730,dm=1908255,fm=14210248;function pm(){return{body:Up([[Wp(.1,1.05,.1,0,.525,0),um],[Wp(.105,.2,.105,0,.82,0),dm],[Wp(.01,.1,.05,-.057,.82,0),fm],[Wp(.01,.1,.05,.057,.82,0),fm]])}}var mm=1.5,hm=1.3,gm=.15;function _m(e){let t=mm/2,n=hm/2,r=gm,i=[[0,-.65],[.6,-.65],[.6+r*Math.sin(Math.PI/4),-.5-r*Math.cos(Math.PI/4)],[t,-.5],[t,.5],[.6+r*Math.sin(Math.PI/4),.5+r*Math.cos(Math.PI/4)],[.6,n],[0,n]].map(([e,t])=>new zt(e,t));return{body:Up([[new Fe(i,12).rotateZ(Math.PI/2).translate(0,t,0),e]])}}var vm={"lamp-arm":()=>Kp(6.5,1.25,1),"lamp-arm-short":()=>Kp(5,1,.8),"bench-wood":Yp,"bin-green":Xp,"wheelie-bin-green":()=>am(Zp.green),"wheelie-bin-black":()=>am(Zp.black),"mailbox-green":()=>sm($p.green),"mailbox-grey":()=>sm($p.grey),"mailbox-black":()=>sm($p.black),"mailbox-stand-3":()=>cm(3),"mailbox-stand-4":()=>cm(4),"mailbox-stand-5":()=>cm(5),"mailbox-stand-6":()=>cm(6),"street-cabinet":lm,"roadside-post":pm,"silage-bale-white":()=>_m(15330278),"silage-bale-green":()=>_m(4023621)},ym={GEGGA:`gegga`,PANG:`pang`,DANS:`dans`,FOTANGLAR:`fotanglar`},bm={SPLAT:`splat`,STARE:`stare`,THROW:`throw`,SHOVE:`shove`,DAMAGE:`damage`,DANCE:`dance`,SPIKES:`spikes`,SPATTER:`spatter`,PUNCTURE:`puncture`,KNOCK:`knock`},xm=[{id:ym.GEGGA,name:`Gegga`,colours:[`#ff3b6b`,`#ffd400`,`#22d3a0`,`#2e9bff`,`#b45cff`,`#39ff14`],anyWeapon:!0,effects:[{kind:bm.SPLAT,sizeK:1,onPeople:!0},{kind:bm.KNOCK},{kind:bm.STARE,s:2.5},{kind:bm.SPATTER,drops:7}]},{id:ym.PANG,name:`Pang`,colours:[`#1a1714`,`#24201c`,`#2e2924`],flightColour:`#f3ead2`,anyWeapon:!0,effects:[{kind:bm.SPLAT,sizeK:1,onPeople:!0},{kind:bm.SPATTER,drops:5},{kind:bm.THROW},{kind:bm.SHOVE},{kind:bm.DAMAGE},{kind:bm.PUNCTURE}]},{id:ym.DANS,name:`Dans`,colours:[`#ff5fd2`],anyWeapon:!0,effects:[{kind:bm.SPLAT,sizeK:.45,onPeople:!1},{kind:bm.DANCE,s:6}]},{id:ym.FOTANGLAR,name:`Fotanglar`,colours:[`#b4bcc3`],anyWeapon:!1,effects:[{kind:bm.SPIKES}]}],Sm={RAYS:`rays`,WORDS:`words`};function Cm(e,t){let n=new P;return n.userData.effectLayer=e,t.length&&n.add(...t),n}var wm=(e,t)=>{let n=Math.sin(e*91.31+t*7.17)*43758.5453;return Math.floor((n-Math.floor(n))*t)},Tm=256,Em=128,Dm=`#${Kt.toString(16).padStart(6,`0`)}`,Om=new Map;function km(e,t,n=Em){let r=Om.get(e);if(!r){let i=document.createElement(`canvas`);i.width=i.height=n;let a=i.getContext(`2d`);a.lineJoin=`round`,a.lineCap=`round`,a.scale(n/Tm,n/Tm),t(a);let o=new ne(i);o.colorSpace=_e,r=new c({map:o,alphaTest:.5,transparent:!1}),Om.set(e,r)}return r}function Am(e,t,n){e.strokeStyle=Dm,e.lineWidth=10;for(let t of n)e.beginPath(),t(e),e.stroke();e.fillStyle=t;for(let t of n)e.beginPath(),t(e),e.fill()}var jm=(e,t,n)=>r=>r.arc(e,t,n,0,Math.PI*2),Mm=e=>km(`cloud${e}`,t=>{Am(t,e,[jm(90,150,60),jm(150,120,70),jm(180,170,50),jm(120,185,45)]),t.fillStyle=`rgba(255,255,255,0.35)`,t.beginPath(),t.arc(130,100,26,Math.PI,Math.PI*1.6),t.lineTo(130,100),t.fill()}),Nm=(e,t)=>km(`word${e}${t}`,n=>{Am(n,t,[e=>{for(let t=0;t<=24;t++){let n=t/24*Math.PI*2,r=t%2?78:120;e.lineTo(128+Math.cos(n)*r,128+Math.sin(n)*r*.75)}}]),n.save(),n.translate(128,132),n.rotate(-.12),n.font=`900 ${e.length>5?46:58}px "Arial Black", Impact, sans-serif`,n.textAlign=`center`,n.textBaseline=`middle`,n.lineWidth=8,n.strokeStyle=Dm,n.strokeText(e,0,0),n.fillStyle=Jm,n.fillText(e,0,0),n.restore()}),Pm=new Fn(.5,1,3).translate(0,.5,0),Fm=new Map,Im=e=>{let t=Fm.get(e);return t||(t=new Vt({color:hn(e)}),Fm.set(e,t)),t},Lm=new H(0,1,0);function Rm(e){let t=(e.BEATS_S??[0]).flatMap(t=>Array.from({length:e.COUNT},(n,r)=>{let i=new U(Pm,Im(e.COLOURS[r%e.COLOURS.length]));return i.userData.shared=!0,i.userData.owned=[],i.renderOrder=1,{mesh:i,beat:t,slot:r,dir:new H,reach:0,width:0,delay:0}})),n=new H(...e.DIR).normalize(),r=new H().crossVectors(n,Math.abs(n.y)>.9?new H(1,0,0):Lm).normalize(),i=new H().crossVectors(n,r),a=a=>{let o=Math.abs(Math.floor(a))%2147483646+1,s=()=>(o=o*16807%2147483647,o/2147483647);for(let a of t){let t=a.slot/e.COUNT*Math.PI*2+s()*.8,o=e.SPREAD_RAD*Math.sqrt(s());a.dir.copy(n).multiplyScalar(Math.cos(o)).addScaledVector(r,Math.sin(o)*Math.cos(t)).addScaledVector(i,Math.sin(o)*Math.sin(t)).normalize(),a.mesh.quaternion.setFromUnitVectors(Lm,a.dir),a.reach=e.LENGTH_M*(.55+s()*.45),a.width=e.WIDTH_M*(.6+s()*.8),a.delay=a.beat+s()*.06}};return a(7),{list:t,roll:a}}function zm(e,t){let n=new sr(e);return n.userData.sizeM=t,n.userData.shared=!0,n.userData.owned=[],n}var Bm=e=>1-(1-e)**3,Vm=e=>e<.08?e/.08*1.2:e<.16?1.2-(e-.08)/.08*.2:e>.9?(1-e)/.1:1,Hm=8,Um=.07,Wm=.08,Gm=(e,t)=>{let n=Math.sin((Math.floor(e*Hm)+1)*12.9898+t*78.233)*43758.5453;return n-Math.floor(n)-.5},Km=`tickEffects`,qm={PERIOD_S:1.4,PUFF_LIFE_S:.45,WORD_LIFE_S:.6,PUFFS:3},Jm=`#ffffff`,Ym=e=>xm.find(t=>t.id===e)?.colours??[Jm],Xm=new Set([`4`,`gp`,`j`]),Zm=.6,Qm={[ym.GEGGA]:[`PLOPP!`,`SPLAT!`,`PANG!`,`PFFT!`],[ym.DANS]:[`DUNKA!`,`BOM!`]},$m=new Set([`k`,`j`]),eh=new Set([`rr`,`tj`,`hk`,`dk`,`km`]),th=e=>/^d\d/.test(e)||/^m\d/.test(e)||/^f\d/.test(e)||eh.has(e)?null:$m.has(e)?ym.DANS:ym.GEGGA,nh=new H;function rh(e){e.updateMatrixWorld(!0);let t=new ln().copy(e.matrixWorld).invert(),n=[];e.traverse(e=>{let r=e.geometry?.attributes?.position;if(e.isMesh&&r)for(let i=0;i<r.count;i++)n.push(nh.fromBufferAttribute(r,i).applyMatrix4(e.matrixWorld).applyMatrix4(t).clone())});let r=Math.min(...n.map(e=>e.z)),i=n.filter(e=>e.z<r+.012);return i.reduce((e,t)=>e.add(t),new H).divideScalar(i.length).setZ(r)}function ih(e,t){let n=th(e);if(!n)return null;let r=Ym(n),i={COLOURS:[Jm,...r.slice(0,3),Jm],DIR:[0,.03,-1],COUNT:8,SPREAD_RAD:.2,LENGTH_M:.9,WIDTH_M:.022,LIFE_S:.25},a=new P,o=Rm(i),s=Array.from({length:qm.PUFFS},(e,t)=>zm(Mm(`#${new I(r[t%r.length]).lerp(new I(Jm),Zm).getHexString()}`),.05)),c=Xm.has(e)?(Qm[n]??[]).map(e=>zm(Nm(e,r[0]),.32)):[];a.position.copy(rh(t));for(let e of c)e.renderOrder=2;a.add(Cm(Sm.RAYS,o.list.map(e=>e.mesh)),...s,Cm(Sm.WORDS,c));let l=-1;return a.userData[Km]=e=>{let t=e%qm.PERIOD_S,n=Math.floor(e/qm.PERIOD_S);n!==l&&o.roll(n*7919+101),l=n;for(let e of o.list){let n=(t-e.delay)/i.LIFE_S,r=Bm(Math.min(1,Math.max(0,n*1.6))),a=Bm(Math.min(1,Math.max(0,(n-.3)/.7))),o=e.width*(1-a*.6);e.mesh.visible=n>=0&&n<=1,e.mesh.position.copy(e.dir).multiplyScalar(a*e.reach),e.mesh.scale.set(o,Math.max((r-a)*e.reach,.001),o)}for(let n=0;n<s.length;n++){let r=s[n],i=t/qm.PUFF_LIFE_S,a=r.userData.sizeM*(1+Bm(Math.min(i,1))*2)*Vm(Math.min(i,1))*(1+Gm(e,30+n)*Um);r.visible=i<=1,r.position.set((n-1)*.025,Bm(Math.min(i,1))*.04+n*.01,-Bm(Math.min(i,1))*(.08+n*.04)),r.scale.set(a,a,1)}let r=c.length?wm(n,c.length):-1;for(let n=0;n<c.length;n++){let i=c[n],a=t/qm.WORD_LIFE_S,o=i.userData.sizeM*Vm(Math.min(a,1))*(1+Gm(e,40)*Um);i.visible=n===r&&a<=1,i.position.set(.06,.12+a*.03,-.1),i.scale.set(o,o*.75,1)}},a}var q=`#2f363c`,ah=`#59636b`,oh=`#aeb7bd`,J=`#a9803a`,sh=`#23282c`,ch=`#8a5a34`,lh=`#0c0e10`,uh=`#cfe9f2`,dh=`#1c1c1c`,fh=`#c8261c`,ph=`#5d7487`,mh=`#f4f1ea`,hh=`#0c0e10`,gh=`#fff3c4`,_h=`#f5c842`,vh=`#2f8f3a`,yh=`#f2c84b`,bh=`#8f2d20`,xh=`#c9ced3`,Sh=`#e9e2cf`,Ch=`#3a3f44`,wh=`#a8402f`,Th=`#24262a`,Eh=`#ff3b6b`,Dh=.016,Oh=.0065,kh=.28,Ah=`#355e52`,jh=`#b3261e`,Mh=`#f2c230`,Nh=`#d2692f`,Ph=`#56616a`,Fh=`#3a3a36`,Ih=`#2f4a2e`,Lh=`#ff6a13`,Rh=`#a87a45`,zh=`#6b3f22`,Bh=`#4a2c18`,Vh=`#efe6d2`,Hh=`#26282a`,Uh=`#d9c39a`,Wh=`#b7c0c4`,Gh=`#d4a52a`;function Kh(e,t,n){let r=new pe;r.moveTo(e[0][0],e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(t,n);let i=(t-n)*2;return new rr(r,{depth:i,bevelEnabled:!0,bevelThickness:n,bevelSize:n,bevelSegments:1,curveSegments:4}).rotateY(-Math.PI/2).translate(i/2,0,0)}var qh=.01,Jh=(e,t)=>Math.max(e,t)<qh?8:12;function Y(e,t,n,r,i,a=Jh(n,r)){return new rt(r,n,Math.abs(t-e),a).rotateX(t<e?-Math.PI/2:Math.PI/2).translate(0,i,(e+t)/2)}var Yh=(e,t,n,r,i,a=Jh(n,r))=>new rt(r,n,t-e,a).translate(0,(e+t)/2,i),X=(e,t,n,r,i,a)=>new ze(e,t,n).translate(r,i,a);function Xh(e,t=Oh){let n=new Ke(e.map(([e,t,n])=>new H(e,t,n)));return new M(n,e.length*3,t,12)}var Zh=new H(0,1,0),Qh=new v,$h=(e,t,n)=>e.applyQuaternion(Qh.setFromUnitVectors(Zh,t.clone().normalize())).translate(n.x,n.y,n.z);function eg(e,t,n,r=Oh){let i=new Ke(e.map(([e,t,n])=>new H(e,t,n))),a=e=>[$h(new rt(r*1.7,r*1.7,.008,6),i.getTangentAt(e),i.getPointAt(e)),n];return[[Xh(e,r),t],a(.02),a(.98)]}var tg=(e,t=Eh,n=Dh)=>e.map(([e,r,i])=>[new Gt(n,0).translate(e,r,i),t]);function ng(e,t,n){let r=new pe;r.moveTo(e[0][0],-e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(t,-n);return new rr(r,{depth:t,bevelEnabled:!1}).rotateX(-Math.PI/2).translate(0,n-t,0)}var rg=e=>[[Kh([[.012,.035],[.07,.035],[.1,-.085],[.085,-.1],[.045,-.1],[.034,-.085]],.024,.006),q],[Kh([[.03,.01],[.064,.01],[.084,-.074],[.05,-.074]],.029,.004),e]],ig=e=>[[new ze(.012,.036,.01).rotateX(-.3).translate(0,.008,-.014),e],[X(.014,.006,.076,0,-.03,-.015),q],[X(.014,.062,.006,0,-.002,-.05),q]],ag=(e,t,n,r,i,a)=>[[Y(e,t,n,n,r),i],[new oe(n,12,6).translate(0,r,t),i],[Y(e,e+.018,n*.6,n*.6,r,8),a]];function og(e){let t=e===4,n=t?Gh:jh,r=e>=3?J:ah,i=.066,a=e===1?.015:.019,o=.104,s=e===1?-.225:-.29,[c,l,u,d]=[[-.118,-.2,.015,.03],[-.1,-.205,.02,.014],[-.1,-.215,.021,.012],[-.1,-.215,.021,.012]][e-1],f=[[Kh([[.08,.03],[.086,.09],[.07,o],[-.095,o],[-.11,.09],[-.11,.042],[-.08,.03]],.03,.008),n],...rg(e===1?Mh:ch),...ig(r),[Y(-.105,s,a,a,i),q],[X(.005,.012,.012,0,i+a+(e>=3?.024:.01),s+.008),r],...ag(c,l,u,d,e>=3?Ah:oh,e>=3?J:q),...(e>=3?[-.135,-.19]:[-.16]).map(e=>[X(.01,i-d,.008,0,(i+d)/2,e),ah]),...eg([[.012,d,c+.012],[.045,d-.01,c+.03],[.06,.02,-.02],[.058,.06,.045],[.03,.08,.092],[0,.076,.094]],e>=3?yh:sh,r)],p;if(e===1?f.push([Y(s-5e-4,s-.0015,a-.004,a-.004,i),lh]):e>=3?f.push([Y(s+.055,s,a,a+.02,i),q],[Y(s+.006,s-.006,a+.024,a+.024,i),J],[Y(s-.0065,s-.0075,a+.012,a+.012,i),lh]):f.push([Y(s+.018,s-.004,a+.006,a+.006,i),ah],[Y(s-.0045,s-.0055,a-.004,a-.004,i),lh]),e===1){let e=.02,t=.141;p=Y(.062,-.058,e,e,t),f.push([Y(.074,.06,.023,.023,t),Mh],[Y(-.056,-.072,.023,.023,t),Mh],...[.035,-.03].map(e=>[X(.03,.016,.012,0,.11699999999999999,e),ah]),...tg([.04,.007,-.026].map(e=>[0,.13899999999999998,e])))}else if(e===2){let e=.036,t=(e,t)=>[0,1,2].map(n=>{let r=t+n*Math.PI*2/3;return[Math.sin(r)*.018,e,Math.cos(r)*.018]});p=Yh(.12,.19,e,e,0),f.push([Yh(.10999999999999999,.126,.039999999999999994,.039999999999999994,0),ah],[Yh(.186,.202,.04,.04,0),Mh],...tg([...t(.142,0),...t(.16599999999999998,Math.PI/3)]),[X(.064,.012,.15,0,.06,-.012),Mh])}else{let e=.174,n=.136;p=new oe(.052,14,10).translate(0,e,0),f.push([Yh(.10999999999999999,.134,.026,.03,0),ah],[Yh(.13,.142,.036,.036,0),J],[Yh(.21399999999999997,.22999999999999998,.03,.026,0),J],[Yh(.22999999999999998,.24399999999999997,.009,.012,0,8),J],[new rt(.012,.012,.006,10).rotateZ(Math.PI/2).translate(.04,n,0),J],[X(.004,.004,.025,.045,n,.012),J],[Yh(.134,.14800000000000002,.004,.004,.024,6).translate(.05,0,0),Mh],[X(.064,.012,.15,0,.06,-.012),t?jh:bh],...[-.07,.055].map(e=>[X(.06999999999999999,.007,.007,0,.06,e),J]),[Y(-.108,-.13,a+.012,a+.008,i),J],[Y(.08,.1,.014,.014,.076,8),J],...eg([[-.03,.136,0],[-.06,.128,-.025],[-.064,.11,-.075],[-.044,.09,-.104],[-.02,.078,-.114]],sh,J,Oh*.85)),t&&f.push([X(.002,.05,.09,-.031,.058,-.02),Vh],[X(.002,.024,.074,-.032,.054,-.02),xh],...[-.044,-.02].map(e=>[X(.002,.016,.016,-.033,.054,e),Mh]),[Xh([[-.034,.04,.06],[-.03-.012,0,.07],[-.04,-.03,.06]],.0015),oh],[new rt(.013,.013,.003,12).rotateZ(Math.PI/2).translate(-.04,-.044,.06),J]),f.push(...tg([[-.02,-.024,-.012],[.014,-.027,-.018],[0,-.028,.018],[-.026,-.012,.014],[.028,-.014,.008],[.004,-.004,-.004],[-.012,.004,-.028],[.018,.008,.024],[-.016,.014,.012]].map(([t,n,r])=>[t,e+n,r])).map(([e,n],r)=>[e,t&&r===5?Gh:n]))}return{name:[`Ärtpuffra`,`Pickadoll`,`Pistol 3`,`Trisspuffran`][e-1],parts:f,glass:p}}function sg(e){let t=e===1?Rh:zh,n=e===3?J:ah,r=.088,i=.01,a=[-.62,-.7,-.8][e-1],o=.058,s=.016,c=e===1?4:5,l=e=>-.11399999999999999-.16000000000000003/c*e,u=[[Kh([[.36,.064],[.13,.07],[.05,.075],[-.075,.075],[-.082,.058],[-.072,.042],[.07,.03],[.36,-.08]],.02,.006),t],[X(.038,.15,.012,0,-.008,.368),Ih],...rg(t),...ig(n),[Y(.05,-.07,.016,.016,r),q],[Y(-.07,a,i,i,r),q],[Y(a+.02,a-.004,.014,.014,r),n],[Y(a-.0045,a-.0055,.006,.006,r),lh],[Y(-.278,-.29200000000000004,.019,.019,o),n],[X(.03,.052,.012,0,.075,-.30000000000000004),n],...tg(Array.from({length:c},(e,t)=>[0,o,l(t)]),Eh,.012),[Xh([[0,-.055,.29],[.004,-.13,.13],[.004,-.12,-.02],[0,.03,-.065]],.0045),Lh]];if(e===1&&u.push([X(.004,.014,.01,0,.105,a+.03),q],[X(.018,.012,.008,0,.108,-.02),q]),e>=2){let t=.128,r=e===3?.014:.011,i=e===3?.06:.04,a=e===3?-.2:-.14;u.push([Y(i,a,r,r,t),q],[Y(a,a-.035,r,r+.008,t),n],[Y(i+.02,i,r+.005,r,t),n],...[i-.04,a+.04].map(e=>[X(.008,.026,.012,0,.108,e),ah]),[X(.042,.02,.1,0,.078,.2),Ih],...Array.from({length:c-1},(e,t)=>[Y(l(t+.5)+.002,l(t+.5)-.002,.018000000000000002,.018000000000000002,o),J]))}if(e===3){let e=-.31000000000000005;u.push([Y(a+.09,a+.05,.02,.02,r),ah],[Y(a+.096,a+.09,.022,.022,r),J],[Yh(.13999999999999999,.154,.008,.008,-.07,8),J],[X(.044,.036,.018,0,.058,-.087),Vh],[$h(new Fn(.006,.05,5).translate(0,.025,0),new H(1,.5,.25),new H(.014,r,.03)),Vh],...[-1,1].map(t=>[Xh([[t*.008,.046,e],[t*.06,-.07200000000000001,-.3400000000000001]],.005),q]),[X(.03,.012,.014,0,.042,e),J])}else u.push([$h(new rt(.005,.005,.03,6).translate(0,.015,0),new H(1,.3,0),new H(.014,r,.03)),q]);return{name:[`Luftgevär`,`Rifle 2`,`Älgstudsare`][e-1],parts:u,glass:Y(-.09,-.28,s,s,o)}}function cg(e,t=!1){let n=t?Gh:Sh,r=e===1?ah:J,i=.078,a=.012,o=[-.34,-.38,-.42][e-1],c=.047,l=[-.2,-.3,-.34][e-1],u=e===1?3:4,d=u*.033+.01,f=.012,p=.044+.006,m=(e,t=0)=>[p,.08+t,.04-e],h=(e,t,n)=>new rt(n,n,t,12).rotateX(-Math.PI/2).translate(...m(e)),g=e=>.026000000000000002+e*.033,_=f/2+d+.005,v=f/2+d/2,y=[[Kh([[.072,.034],[.082,.078],[.064,.094],[-.08,.094],[-.1,.082],[-.1,.036]],.024,.007),n],...rg(e===1?Ch:ch),...ig(e===3?J:ah),[Y(-.1,o,a,a,i),q],[Y(o+.03,o-.006,.019,.019,i),q],[Y(o-.0065,o-.0075,.009000000000000001,.009000000000000001,i),lh],[X(.005,.012,.012,0,.09+.011,o+.01),ah],[Y(-.1,l,.016,.016,c),ah],[Y(l,l-.018,.018,.018,c),r],[X(.008,.04,.008,0,.125/2,l+.05),q],...eg([[0,.062,.084],[-.032,.054,.055],[-.032,.046,-.03],[-.03,.044,-.1],[-.014,c,-.13]],wh,r,Oh*.85)],b=[[h(0,f,.024),ah],[h(_,.012,.023),r],...tg(Array.from({length:u},(e,t)=>m(g(t))),t?_h:Eh)],x=[h(v,d,.02)];e>=2&&b.push(...Array.from({length:u-1},(e,t)=>[h(g(t+.5),.004,.022),J]),[h(_+.02,.03,.004),ah],[h(_+.038,.008,.01),J]),e===3&&b.push(...[-1,1].map(e=>[new ze(.004,.006,d).translate(...m(v,e*.023)),J]));for(let t of e===3?[1,-1]:[1]){let e=t===1?0:-2*p;y.push(...[.015,-.06].map(e=>[X(.02,.016,.014,t*.03,.08,e),q]),...b.map(([n,r])=>[t===1?n:n.clone().translate(e,0,0),r])),t===-1&&x.push(x[0].clone().translate(e,0,0))}if(e===2){let e=.111,t=.009;y.push([Y(-.075,-.19,t,t,e),q],[Y(-.19,-.21,t,.013999999999999999,e),J],[Y(-.075,-.06,t,.012,e),J],...[-.1,-.17].map(e=>[X(.006,.016,.01,0,.096,e),ah]))}if(e===3){let e=.12,n=t?.019:.013,r=l+.04;y.push([Y(o+.07,o+.03,.022,.022,i),ah],[Y(o+.076,o+.07,.024,.024,i),J],[Y(-.04,-.25,n,n,e),q],[Y(-.25,-.285,n,n+.008,e),J],[Y(-.04,-.018,n,n+.005,e),J],[Yh(e+n-.002,e+n+.012,.008,.008,-.13,8),J],...[-.075,-.21].map(e=>[X(.008,.022,.012,0,.098,e),ah]),...t?[[Yh(e+n-.002,e+n+.09,.0025,.0015,-.2,6),J],[new Gt(.008,1).translate(0,e+n+.096,-.2),_h],[X(.002,.02,.12,-.025,.06,-.01),Vh]]:[],...[-1,1].map(e=>[Xh([[e*.008,.035,r],[e*.055,-.063,r-.03]],.004),q]),[X(.03,.012,.014,0,.033,r),J])}return{name:t?`Guldärtpuffran`:`Air pistol ${e}`,parts:y,glass:s(x.map(e=>[e,uh]))}}function lg(e){let t=-.02,n=e===3?J:ah,r=.028,i=.068,a=e===3?-.215:-.2,o=[.015,.012,.011][e-1],s=[[[0,0]],[[-.013,0],[.013,0]],[[0,.013],[-.012,-.008],[.012,-.008]]][e-1],c=[.013,.017,.021][e-1],l=[oh,fh,ph][e-1],u=.106+c+.007,d=.045,f=[2,5,7][e-1],p=f*.033+.012,m=e===3?.07:0,h=e=>[0,-.1-p*e,d-m*e*e],g=new Ke([0,.25,.5,.75,1].map(e=>new H(...h(e)))),_=Math.atan2(2*m,p),v=[[Kh([[.085,.036],[.091,.09],[.081,.1],[t,.1],[t,.036]],r,.006),Ph],[Kh([[t,.036],[t,.1],[-.105,.1],[-.115,.09],[-.115,.036]],r,.006),Nh],[X(.06,.07,.007,0,.068,t),Fh],[X(.044,.14,.052,0,-.035,d),q],[X(.05,.07,.04,0,-.04,d),e===1?Ch:ch],...ig(n),...s.flatMap(([e,t])=>[[Y(-.111,a,o,o,i+t).translate(e,0,0),q],[Y(a-5e-4,a-.0015,o-.004,o-.004,i+t).translate(e,0,0),lh]]),[X(.016,.014,.024,.034,.082,-.03),n],[X(.006,.014,.008,0,.113,-.105),q],...ag(.045,-.06,c,u,l,e===3?J:q),...[.02,-.045].map(e=>[X(.026,.014,.01,0,.11,e),ah]),...eg([[0,u,.051],[.012,u+.004,.078],[.016,.09,.103],[0,.07,.093]],e===3?yh:sh,n)],y;if(e===1){let e=.028;y=Yh(-.181,-.10600000000000001,e,e,d),v.push([Yh(-.10800000000000001,-.092,.031,.031,d),fh],...tg([-.128,-.158].map((e,t)=>[t?.006:-.005,e,d+(t?-.004:.004)])))}else y=new M(g,16,.02,12),v.push([Yh(-.112,-.096,.025,.025,d),n],[new rt(.023,.023,.012,12).rotateX(_).translate(...h(1)),n],...tg(Array.from({length:f},(e,t)=>h((.026000000000000002+t*.033)/p))));return e===2&&v.push([X(.058,.03,.01,0,i,a+.016),n],[X(.012,.012,.03,0,u+c+.004,.06),dh]),e===3&&v.push([Y(a+.022,a+.01,.03,.03,.069),J],[Y(-.109,-.121,.03,.03,.069),J],[Yh(-.05,.036,.015,.013,-.09),ch],[Yh(-.058,-.05,.017,.017,-.09),J],...eg([[-.028,.08,0],[-.048,.09,-.04],[-.046,.094,-.1],[-.022,.086,-.14]],sh,J,Oh*.85)),{name:e===1?`Kpisten`:`Sprayer ${e}`,parts:v,glass:y}}function ug(e){let t=e===1?Uh:Hh,n=.016,r=-.97,i=[[new rt(.012,.012,.1,8).rotateZ(Math.PI/2),Uh],[new Le(.05,.01,6,12,Math.PI).rotateX(-Math.PI/2),t],[Y(-.05,-.94,n,n,0,10),t],[Y(-.9099999999999999,r,.019,.022,0,10),e===1?Wh:Hh]];if(e===1)i.push([X(.2,.004,.26,0,0,-1.1),Wh],[Y(-.42,-.48,.018000000000000002,.018000000000000002,0,10),dh]);else{let t=[[-.1,r],[.1,r],[.1,-1.16],[0,-1.25],[-.1,-1.16]];if(i.push([ng(t,.005,.0025),Wh],...[-1,1].map(e=>[X(.07,.012,.02,e*.062,.004,-.98),Hh]),[new rt(.045,.05,.002,9).translate(.02,.0035,-1.0899999999999999),Eh],[new rt(.012,.014,.002,6).translate(-.04,.0035,-1.04),Eh]),e===3){let e=`#8a6a3a`;i.push(...[-1,1].map(e=>[Xh([[e*.1,5e-4,-1.16],[0,5e-4,-1.25]],.004),J]),[Xh([[.026,.006,-.3],[.026,.008,-.6],[.03,.012,-.78]],.005),e],...[-1,1].map(t=>[Xh([[.03,.012,-.78],[.03+t*.03,.03,-.9],[.03+t*.05,.05,-.97]],.004),e]),...[-.36,-.62].map(e=>[Y(e,e-.03,.028,.028,.004,10),dh]))}}for(let[e]of i)e.rotateZ(Math.PI/2);return{name:`Shovel ${e}`,parts:i,glass:new N}}function dg(){let e=.02,t=new H,n=[[new Gn(.014),Fh]];for(let[r,i,a]of[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]){let o=new H(r,i,a).normalize();n.push([$h(new rt(.0035,.009,.05,3,1,!0).translate(0,.05/2,0),o,t),Nh],[$h(new Fn(.0035,e,3,1,!0).translate(0,.07-e/2,0),o,t),Eh])}let r=new v().setFromUnitVectors(new H(1,1,1).normalize(),Zh);return n.map(([e,t])=>[e.applyQuaternion(r).translate(0,.023333333333333334,0),t])}function fg(e){let t=[];for(let n=0;n<e;n++){let r=n*2.39996,i=e===1?0:.12+.07*Math.sqrt(n);t.push(...dg().map(([t,n])=>[t.rotateY(r*1.7).translate(Math.cos(r)*i,-.12,Math.sin(r)*i-(e===1?0:.25)),n]))}return{name:e===1?`Fotangel`:`Fotanglar on the road`,parts:t,glass:new N}}function pg(){let e=.072,t=.27,n=-.29,r=(r,i)=>Xh([[-r,e+i,n+(t-r)*.25],[-r*.5,e+i,-.385],[0,e+i,-.395],[r*.5,e+i,-.385],[r,e+i,n+(t-r)*.25]],.011).translate(0,-(e+i),0).scale(1,.4,1).translate(0,e+i,0),i=.04,a=.045;return{name:`Gamla Bettan`,parts:[[Kh([[.3,.06],[.1,.066],[.05,e],[-.38,e],[-.39,.05],[-.1,.04],[.07,.028],[.3,-.07]],.022,.006),Bh],...rg(Bh),...ig(J),[X(.012,.006,.38,0,.075,-.15),q],[X(.03,.02,.025,0,.08199999999999999,-.02),J],[r(t,.004),Gh],[r(t*.62,-.006),Gh],[X(.05,.03,.03,0,.06799999999999999,-.38),Hh],...[-1,1].map(e=>[Xh([[e*t,.076,n],[e*.012,.08399999999999999,-.03]],.0025),Lh]),[Y(-.035,-.33,.004,.004,.08199999999999999,6),Vh],...tg([[0,.08199999999999999,-.345]]),[new Le(.026,.006,6,14).scale(1,.8,1).translate(0,.056,-.16),oh],[X(.003,.034,.13,-.023,0,.19),Vh],[new Le(.045,.007,6,16,Math.PI*1.5).rotateZ(Math.PI*.75).rotateX(Math.PI/2).translate(0,.06199999999999999,-.44999999999999996),Hh],...[-.11,-.24].map(e=>[X(.03,.012,.014,.025,a,e),Hh]),[Y(-.07,-.08,.019,.019,a).translate(i,0,0),J],[Y(-.27,-.28,.019,.019,a).translate(i,0,0),J],...tg([-.1,-.13].map(e=>[i,a,e]),Eh,.012),...[-.16,-.2].map(e=>[Y(e,-.26,.003,.003,.051,6).translate(i,0,0),Vh])],glass:Y(-.08,-.27,.016,.016,a).translate(i,0,0)}}var mg=`#ff5fd2`,hg=`#1d1f22`,gg=dt,_g=`#a9adb0`,vg=`#cfd2cc`,yg=`#d42a1e`,bg=`#ff6a2a`,xg=`#c9d0d6`,Sg=`#111214`,Cg=`#d9541a`,wg=`#e6a419`,Tg=`#555b63`;function Eg(e,t,n=.002){let r=new pe;r.moveTo(-e[0][0],e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(-t,n);let i=t<0?-n:0;return new rr(r,{depth:n,bevelEnabled:!1}).rotateY(Math.PI/2).translate(t+i,0,0)}function Dg(e,t,n,r){let i=(e,t)=>[[r+e/2,n+t],[r-e/2,n+t],[r,n+t+e*.866]],a=t<0?-.001:.001;return[[Eg(i(e,0),t),yg],[Eg(i(e*.55,e*.13),t+a),bg]]}var Og=(e,t,n,r)=>[[new Le(e,e*.12,6,20).translate(t,n,r),hg],[Y(r,r+e*.5,e,e*.3,n,16).translate(t,0,0),Tg],[new oe(e*.3,10,6).scale(1,1,.5).translate(t,n,r-e*.05),hg]];function kg(e){let t=[...rg(hg),...ig(ah)],n;if(e===1){let e=.07,r=.026,i=.196;n=new Fe([[.009,.10200000000000001],[.022,.116],[.022,i],[0,i]].map(([e,t])=>new zt(e,t)),12).translate(0,0,0),t.push([Y(.085,-.25,r,r,e),vg],[Y(.095,.08,.028999999999999998,.028999999999999998,e),vg],[Yh(.092,.10400000000000001,.012,.012,0),fh],...tg([.132,.156,.178].map((e,t)=>[t===1?.004:-.003,e,0]),mg),[X(.07,.064,.085,0,e,-.29),hg],...Og(.024,0,e,-.3335),[X(.074,.068,.018,0,e,-.262),_g],[Y(-.13,-.155,.027999999999999997,.027999999999999997,e),_g],[X(.072,.004,.06,0,.036000000000000004,-.29),gg],...Dg(.05,.036,.04800000000000001,-.29))}else{let e=.15,r=.075,i=-.231,a=.15,o=-.15/2-.022;n=Y(-.08,-.22,.018,.018,.045).translate(o,0,0),t.push([X(.05,.05,.1,0,.06,-.02),hg],[X(.15,e,.16,0,r,-.30000000000000004/2),Th],...Og(.06,0,r,i),...[-1,1].flatMap(t=>[[X(.154,.006,.006,0,r+t*.077,i),gg],[X(.006,e,.006,t*.077,r,i),gg]]),[Xh([[0,a,-.1],[0,.185,-.30000000000000004/2],[0,a,-.2]],.008),hg],...[-.1,-.2].map(e=>[X(.03,.01,.016,-.085,.045,e),q]),...tg(Array.from({length:4},(e,t)=>[o,.045,-.1-t*.031]),mg,.014),...Dg(.08,.076,.024999999999999994,-.30000000000000004/2))}return{name:`Dunken ${e}`,parts:t,glass:n}}function Ag(){let e=`#1b1b1b`,t=-.1025,n=.235;return{name:`Dunken 3 (Basbazookan)`,parts:[[X(.045,.15,.045,0,0,0),gg],[X(.06,.05,.045,0,.045,-.045),e],[X(.03,.03,.02,0,.045,-.0775),ah],[X(.32,.32,.46,.03,n,.14),`#55585e`],[X(.28,.04,.025,.03,.355,t),e],[X(.28,.04,.025,.03,.11499999999999999,t),e],[X(.04,.2,.025,-.09,n,t),e],[X(.04,.2,.025,.15,n,t),e],[X(.2,.2,.01,.03,n,-.095),Tg],[X(.1,.1,.035,.03,n,-.1075),gg],[X(.33,.33,.05,.03,n,0),_g],[X(.01,.08,.26,.195,.265,.21),mh],[X(.01,.03,.16,.2,.265,.22),gg],...[.3,.05].map(e=>[X(.03,.01,.016,-.162,.13499999999999998,e),q]),...tg(Array.from({length:6},(e,t)=>[-.16999999999999998,.13499999999999998,.32-t*.031]),mg,.014),...Dg(.1,.18,.10499999999999998,.06)],glass:Y(.34,.14,.018,.018,.13499999999999998).translate(-.16999999999999998,0,0)}}function jg(){let e=-.2,t=-.03,n=e=>{let t=(e,t)=>[[-.18000000000000002,t],[-.18000000000000002,t+.04*e],[-.08,t+.042*e],[-.04,t+.028*e],[-.01,t+.036*e],[.02,t+.02*e],[.05,t+.022*e],[.02,t+.008*e],[-.03,t+.006*e]];return[[Eg(t(1,.045),e),Cg],[Eg(t(.55,.052),e+(e<0?-.001:.001)),wg]]};return{name:`Kassettbandaren`,parts:[[Kh([[.085,.03],[.09,.1],[.04,.11],[-.19,.1],[e,.085],[e,.035]],.034,.006),Sg],...rg(Vh),...ig(xg),...n(.034),...n(-.034),[X(.07,.034,.008,0,.058,-.20400000000000001),xg],...[-.012,0,.012].map(e=>[X(.004,.024,.004,e,.058,-.20900000000000002),Sg]),...[-1,1].flatMap(e=>[[Y(-.198,-.20800000000000002,.014,.014,.09).translate(e*.022,0,0),xg],[Y(-.20800000000000002,-.21000000000000002,.01,.01,.09).translate(e*.022,0,0),gh],[Y(-.18000000000000002,-.27,.011,.013,.018).translate(e*.02,0,0),xg],[Y(-.2705,-.2715,.008,.008,.018).translate(e*.02,0,0),lh]]),[X(.08,.012,.014,0,.034,-.20600000000000002),xg],[X(.03,.018,.06,0,.115,-.12),xg],[X(.024,.012,.002,0,.116,-.151),Sg],[X(.02,.012,.11,0,.112,t),xg],[X(.013,.018,.1,0,.16899999999999998,t),Vh],...[-.025,.025].map(e=>[new rt(.011,.011,.014,10).rotateZ(Math.PI/2).translate(0,.149,t+e),mh]),...tg([-.04,-.012,.012,.04].map(e=>[0,.12499999999999999,t+e]),mg,.005),[Xh([[-.036,.09,.06],[-.046,.05,.068],[-.048,.02,.064]],.0012),mh],[new ze(.022,.022,.022).rotateY(.5).rotateX(.3).translate(-.05,.004,.072),mh],[new ze(.022,.022,.022).rotateY(-.3).rotateZ(.4).translate(-.044,-.02,.054),mg],[Xh([[.016,.12,-.12],[.03,.11,-.12],[.04,.09,-.12]],.001),mh],[Eg([[-.12,.09],[-.105,.07],[-.11,.07],[-.1,.05],[-.106,.05],[-.1,.035],[-.14,.035],[-.134,.05],[-.14,.05],[-.13,.07],[-.135,.07]],.04,.003),vh]],glass:X(.012,.064,.1,0,.145,t)}}function Mg(){let e=.09,t=-.07,n=.15,r=.035,i=.045;return{name:`Ljuva åren`,parts:[[X(.11,.12,.14,0,e,t),Gh],...rg(ch),...ig(J),[new Le(.05500000000000001,.005,6,20,Math.PI).translate(0,n,t),xg],[new Le(.017000000000000005,.004,6,20,Math.PI).translate(0,n,t),xg],...[.06,.075,.09,.105].map(e=>[X(.08,.005,.004,0,e,-.14200000000000002),xg]),[Y(-.14,-.24,.014,.014,i),xg],[Y(-.24,-.29,.014,.04,i,16),J],[Y(-.2905,-.2915,.034,.034,i,16),lh],[new rt(.052,.052,.004,24).rotateZ(Math.PI/2).translate(.058,e,t),hh],[new rt(.016,.016,.0045,12).rotateZ(Math.PI/2).translate(.059,e,t),fh],[X(.002,.024,.11,-.056,.06,t),Vh],...tg(Array.from({length:9},(e,i)=>{let a=Math.PI*(i+.5)/9;return[Math.cos(a)*r,n+Math.sin(a)*r,t]}),mg,.012)],glass:new Le(r,.017,10,24,Math.PI).translate(0,n,t)}}var Ng=`#f2f0ea`,Pg=`#b5562a`,Fg=`#7d6a86`,Ig=`#8c8f8a`,Lg=`#4b5134`,Rg=[Ng,Pg,Fg,gg],zg={Y:.09,BARREL_R:.02,BUNDLE_R:.06,REAR_Z:-.38,MUZZLE_Z:-1.02};function Bg(e,t,n){let r=e=>{let t=e/6*Math.PI*2;return[Math.cos(t)*zg.BUNDLE_R,Math.sin(t)*zg.BUNDLE_R]};return[...Array.from({length:6},(i,a)=>{let[o,s]=r(a);return[[Y(e,t,zg.BARREL_R,zg.BARREL_R,n).translate(o,s,0),q],[Y(t,t-.004,zg.BARREL_R*.6,zg.BARREL_R*.6,n).translate(o,s,0),lh]]}).flat(),[Y(e,t+.02,.012,.012,n),Hh]]}function Vg(){let{Y:e,REAR_Z:t,MUZZLE_Z:n}=zg,r=(t,n,r)=>[Y(t,t-.03,n,n,e),r];return{name:`Minigun`,parts:[[X(.13,.14,.3,0,e,-.05),Hh],[X(.134,.06,.09,0,e+.025,.03),Ph],[X(.136,.022,.05,0,e-.045,-.13),Nh],[X(.06,.012,.08,0,e+.08,-.3),Nh],...rg(sh),...ig(q),[Y(-.2,t,.08,.08,e),Hh],[Y(-.25,-.28,.083,.083,e),Ph],...Bg(t,n,e),r(-.66,.085,Hh),[Y(-.8,-.85,.083,.083,e),Ig],r(n+.04,.086,Hh),[Yh(e+.07,e+.16,.01,.01,.02),q],[Yh(e+.07,e+.16,.01,.01,-.26),q],[Y(.04,-.28,.012,.012,e+.16),q],[Y(-.04,-.2,.017,.017,e+.16),Ig],[X(.04,.03,.05,0,e-.085,-.3),Hh],[Yh(e-.21,e-.09,.017,.017,-.3),sh],[X(.09,.1,.14,-.13,e-.08,-.08),Lg],[new ze(.006,.08,.14).rotateZ(.6).translate(-.195,e,-.08),Lg],...tg([[-.14,e-.022,-.08],[-.11,e-.018,-.05],[-.12,e-.02,-.11],[-.15,e-.016,-.03]],Eh),...eg([[-.13,e-.03,-.14],[-.14,e+.06,-.21],[-.066,e+.05,-.19]],sh,q,.02)],glass:new N}}var Hg=`#c9ccc8`,Ug=`#ece3cc`,Wg={Y:.045,CYLINDER_R:.028,CYLINDER_Z:[-.012,-.072],MUZZLE_Z:-.34};function Gg(){let{Y:e,CYLINDER_R:t,MUZZLE_Z:n}=Wg,[r,i]=Wg.CYLINDER_Z,a=Array.from({length:6},(n,r)=>{let a=r/6*Math.PI*2+Math.PI/6;return[new Gt(.007,0).translate(Math.cos(a)*t*.62,e+Math.sin(a)*t*.62,i-.002),Rg[r%Rg.length]]});return{name:`Rock-Rullen`,parts:[[X(.03,.07,.11,0,e-.005,-.04),Sg],[X(.016,.012,.13,0,e+.035,-.08),Sg],[Y(r,i,t,t,e),Hg],...[r,i+.006].map(n=>[Y(n,n-.006,t+.002,t+.002,e),Gh]),...a,[Y(-.075,n,.011,.011,e),Hg],[Y(-.08,n+.09,.005,.005,e-.017),Hg],[Y(n+.02,n,.0135,.0135,e),Gh],[Y(n-.001,n-.003,.006,.006,e),lh],[X(.003,.012,.016,0,e+.016,n+.012),Hg],[new ze(.01,.034,.012).rotateX(.5).translate(0,e+.04,.022),Sg],[Kh([[-.002,.02],[.03,.03],[.06,.005],[.078,-.05],[.072,-.095],[.045,-.1],[.032,-.06],[.012,-.02]],.015,.004),Hg],[Kh([[.022,.012],[.05,0],[.064,-.05],[.058,-.086],[.045,-.088],[.035,-.055],[.018,-.018]],.0175,.003),Ug],[X(.036,.016,.014,0,-.04,.048),Pg],...ig(Hg),[new Le(.008,.002,6,12).rotateY(Math.PI/2).translate(0,-.106,.058),Hg],[new Fn(.012,.06,8).rotateX(Math.PI).translate(0,-.143,.058),Pg],[new Fn(.005,.014,8).rotateX(Math.PI).translate(0,-.179,.058),Ng]],glass:new N}}var Kg=()=>new N,qg=`#16181b`;function Jg(e,t,n,r){let i=t.clone().sub(e);return $h(new ze(n,i.length(),r),i,e.clone().add(t).multiplyScalar(.5))}function Yg(){return{name:`Däckjärnet`,parts:[[Y(.07,-.55,.016,.016,0),q],[X(.026,.006,.05,0,0,.09),q],[Yh(-.075,.012,.018,.018,-.56),q],[Yh(-.08,-.07,.012,.012,-.56),lh]],glass:Kg()}}function Xg(){let e=-.32;return{name:`Hjulkorset`,parts:[[Y(.05,-.62,.012,.012,0),Sg],[new rt(.012,.012,.6,12).rotateZ(Math.PI/2).translate(0,0,e),Sg],[Y(.06,-.08,.017,.017,0),qg],[Y(-.62,-.665,.02,.018,0),xg],...[-1,1].map(t=>[new rt(.019,.02,.045,12).rotateZ(Math.PI/2).translate(t*.32,0,e),xg]),[X(.032,.032,.032,0,0,e),xg],[Y(-.52,-.62,.0135,.0135,0),Pg],...[-1,1].map(t=>[new rt(.0135,.0135,.1,12).rotateZ(Math.PI/2).translate(t*.25,0,e),Pg]),[Yh(-.05,-.012,.002,.002,-.29000000000000004),sh],[X(.06,.06,.06,0,-.08,-.29000000000000004),Ng],...[-.015,.015].map(e=>[X(.012,.012,.002,e,-.08,-.259),Sg])],glass:Kg()}}function Zg(){let e=new H(0,0,-.42),t=new H(0,0,-.72),n=new H(0,.1,-.57),r=new H(0,-.1,-.57);return{name:`Domkraften`,parts:[[Y(.05,-.07,.016,.016,0),qg],[Y(-.07,e.z,.008,.008,0),q],[Y(e.z,t.z-.02,.011,.011,0),J],...[-.47,-.52,-.62,-.67].map(e=>[Y(e,e-.006,.015,.015,0),J]),...[[e,n],[n,t],[e,r],[r,t]].map(([e,t])=>[Jg(e,t,.036,.012),Hh]),...[e,t].map(e=>[new rt(.014,.014,.05,10).rotateZ(Math.PI/2).translate(e.x,e.y,e.z),J]),[X(.07,.016,.1,0,n.y+.012,n.z),Sg],[X(.09,.014,.24,0,r.y-.012,r.z),Sg],[X(.03,.004,.12,0,r.y-.003,r.z),Pg]],glass:Kg()}}function Qg(){return{name:`Kammen`,parts:[[X(.01,.026,.42,0,.012,-.12),xg],...Array.from({length:16},(e,t)=>[X(.008,.034,.006,0,-.018,-.09+-.23*t/15),xg]),[X(.012,.03,.1,0,.012,.04),Sg]],glass:Kg()}}var $g={1:()=>og(1),2:()=>og(2),3:()=>og(3),4:()=>og(4),r1:()=>sg(1),r2:()=>sg(2),r3:()=>sg(3),gp:()=>cg(3,!0),g:pg,s1:()=>lg(1),s2:()=>lg(2),s3:()=>lg(3),m1:()=>ug(1),m2:()=>ug(2),m3:()=>ug(3),d1:()=>kg(1),d2:()=>kg(2),d3:Ag,k:jg,j:Mg,mg:Vg,rr:Gg,tj:Yg,hk:Xg,dk:Zg,km:Qg,f1:()=>fg(1),f7:()=>fg(7)},e_=new jn({color:new I(uh).convertSRGBToLinear(),transparent:!0,opacity:kh,depthWrite:!1});function t_(e){return n_((Object.hasOwn($g,e)?$g[e]:$g[1])())}function n_(e){let t=new P,n=new U(s(e.parts),Pe);return n.castShadow=!0,t.add(n),e.glass.getAttribute(`position`)?.count&&t.add(new U(e.glass,e_)),{name:e.name,model:t}}var r_=`#806a55`,i_=`#574a40`,a_=`#c8bfae`,o_=`#c9b48e`,s_=[[.75,.85,1.9,0,1.45,-.15,r_],[.7,.3,.7,0,1.95,.45,i_],[.5,.55,.5,0,1.85,.95,i_],[.38,.4,.55,0,1.8,1.38,r_],[.34,.34,.32,0,1.72,1.75,i_],[.12,.28,.12,0,1.45,1.25,i_],...fe([.08,.18,.06,.2,2.08,1.2,r_]),...fe([.35,.07,.08,.3,2.12,1.2,o_]),...fe([.22,.13,.1,.3,2,1.06,i_]),[.4,.14,.42,.62,2.21,1.15,o_],[.08,.14,.08,.82,2.33,1.3,o_],[.08,.14,.08,.82,2.33,1.12,o_],[.08,.14,.08,.78,2.33,.96,o_],[.34,.12,.36,-.59,2.2,1.17,o_],[.08,.12,.08,-.76,2.3,1.28,o_],[.08,.12,.08,-.76,2.3,1.08,o_],...fe([.2,.5,.24,.24,.85,.5,r_]),...fe([.2,.5,.24,.24,.85,-.8,r_]),...fe([.14,.62,.16,.24,.31,.5,a_]),...fe([.14,.62,.16,.24,.31,-.8,a_]),...fe([.17,.1,.21,.24,.05,.52,i_]),...fe([.17,.1,.21,.24,.05,-.78,i_]),[.12,.16,.06,0,1.72,-1.13,i_]],c_=.375,l_=s_.map(([e,t,n,r,i,a,o])=>[e,t,n,r,i,a-c_,o]);Math.max(...l_.map(([,,e,,,t])=>Math.abs(t)+e/2));var u_=e=>[e,[e[0],e[1],e[2],-e[3],e[4],e[5],e[6]]],d_={SKATA:`skata`,GRASAND:`grasand`,TRANA:`trana`,HAVSORN:`havsorn`,ALG:`alg`,HOFMASTAREN:`hofmastaren`},f_=`#33373f`,p_=`#9a9c98`,m_=`#2b2f36`,h_=`#3a3d44`,g_={[d_.HOFMASTAREN]:{name:`Hofmästaren`,scale:1.1,parts:[[.13,.16,.13,0,.14,0,p_],[.09,.1,.012,0,.17,.071,Nn],[.075,.028,.014,0,.222,.083,St],[.024,.032,.014,0,.222,.085,`#b85a22`],[.09,.06,.09,0,.245,.015,f_],[.1,.1,.11,0,.32,.025,f_],[.04,.032,.06,0,.33,.105,m_],[.022,.02,.04,0,.338,.15,m_],...u_([.025,.15,.16,.0775,.165,-.025,f_]),...u_([.03,.12,.03,.025,.075,-.085,f_]),...u_([.02,.06,.02,.03,.03,.005,h_]),...u_([.035,.012,.06,.03,.006,.02,h_])]},[d_.SKATA]:{name:`Skata`,scale:1.5,parts:[[.16,.15,.26,0,.19,0,`#33373f`],[.17,.1,.18,0,.145,.03,`#eeeae0`],...u_([.02,.06,.14,.106,.22,-.01,`#eeeae0`]),...u_([.025,.1,.22,.09,.2,-.05,`#34415a`]),[.11,.11,.11,0,.3,.14,`#33373f`],[.03,.03,.07,0,.29,.225,`#2b2f36`],[.045,.006,.045,0,.285,.265,`#b8bcc0`],[.05,.025,.36,0,.23,-.3,`#2f4a52`],[.075,.025,.1,0,.24,-.45,`#2f4a52`],...u_([.02,.12,.02,.04,.06,0,`#33373f`])]},[d_.GRASAND]:{name:`Gräsand`,scale:1.4,parts:[[.26,.2,.5,0,.04,0,`#a7a59c`],[.24,.16,.12,0,.08,.22,`#8a6a50`],[.2,.12,.12,0,.09,-.23,`#33373f`],[.16,.04,.08,0,.12,-.3,`#e8e4da`],[.03,.06,.03,0,.18,-.25,`#33373f`],[.03,.03,.06,0,.22,-.22,`#33373f`],...u_([.03,.1,.3,.13,.1,-.03,`#8f8a82`]),[.12,.025,.12,0,.2,.22,`#eeeae0`],[.1,.08,.1,0,.25,.23,`#2c5e45`],[.12,.12,.16,0,.33,.25,`#2c5e45`],[.07,.03,.1,0,.31,.37,`#d9b84a`]]},[d_.TRANA]:{name:`Trana`,scale:1.3,parts:[...u_([.03,.78,.03,.06,.39,0,`#3a3d44`]),...u_([.05,.02,.12,.06,.01,.04,`#3a3d44`]),[.3,.3,.6,0,.92,-.02,`#9aa0a6`],...u_([.04,.24,.5,.16,.95,-.04,`#8f949a`]),[.32,.2,.26,0,.86,-.34,`#5d6268`],[.09,.3,.1,0,1.18,.24,`#9aa0a6`],[.08,.26,.08,0,1.45,.27,`#33373f`],...u_([.02,.22,.05,.045,1.46,.27,`#eeeae0`]),[.09,.09,.13,0,1.62,.3,`#33373f`],[.03,.03,.14,0,1.61,.43,`#6a6e72`]]},[d_.HAVSORN]:{name:`Havsörn`,scale:1.4,lift:2.2,parts:[[.3,.26,.8,0,0,0,`#5b4636`],[.2,.2,.24,0,.04,.48,`#c9b99a`],[.08,.1,.14,0,0,.64,`#d6b545`],[.34,.05,.3,0,0,-.52,`#ece8e0`],...u_([.9,.06,.62,.6,.04,.02,`#5b4636`]),...u_([.5,.05,.5,1.3,.06,0,`#4a392c`]),...u_([.18,.03,.08,1.64,.07,.16,`#3a2e26`]),...u_([.18,.03,.08,1.64,.07,.04,`#3a2e26`]),...u_([.18,.03,.08,1.64,.07,-.08,`#3a2e26`]),...u_([.08,.06,.1,.08,-.15,-.25,`#d6b545`])]},[d_.ALG]:{name:`Älg`,scale:1,parts:l_}},__=Object.keys(g_),v_=e=>g_[e].name;function y_(e){let t=g_[e],n=new P,r=new U(ae(t.parts),Pe);return r.scale.setScalar(t.scale),r.position.y=t.lift??0,n.add(r),n}var Z={NOTES:`notes`,BASS:`bass`,DUNK:`dunk`,BURP:`burp`,FART:`fart`,HORN:`horn`,SING:`sing`},b_={SOFT:`soft`,COMIC:`comic`,INKED:`inked`},x_={[b_.SOFT]:`See-through boxes`,[b_.COMIC]:`Comic stickers`,[b_.INKED]:`Inked boxes`},S_={[on.EPA_SHORT]:[{kind:Z.NOTES,at:[-.235,1.3,.2]}],[on.EPA_KID]:[{kind:Z.BASS,at:[-.33,1.05,.3],armed:!0}],[on.EPA]:[{kind:Z.DUNK,at:[-.27,.895,.29],armed:!0}],[on.RAGGARE]:[{kind:Z.BURP,at:[.03,1.64,.16]}],[on.RAGGARE_CONNY]:[{kind:Z.FART,at:[0,.82,-.2]}],[on.RAGGARE_FUSION]:[{kind:Z.HORN,at:[-.45,2.33,.24]}],[on.RAGGARE_LEGEND]:[{kind:Z.SING,at:[-.32,1.75,.42],unarmed:!0},{kind:Z.SING,at:[.3,.945,.49],armed:!0}]},C_=[dt,`#f4f1ea`],w_=[`#f2f0ea`,`#b5562a`,`#7d6a86`,dt],T_=e=>e===Z.NOTES||e===Z.SING,E_=dt,D_={[Z.BURP]:`#b9b27a`,[Z.FART]:`#a39463`,[Z.HORN]:`#c4bb83`},O_={[Z.BASS]:E_,[Z.DUNK]:E_,[Z.BURP]:`#b5562a`,[Z.FART]:`#b5562a`,[Z.HORN]:`#b5562a`,[Z.SING]:`#b5562a`},k_={[Z.BASS]:[`DUNK!`,`BOM!`,`WUMM!`],[Z.DUNK]:[`DUNKA!`,`BOM BOM!`,`DUNK!`,`WUMM!`],[Z.BURP]:[`RAAAP!`,`BÖÖRP!`,`RAP!`],[Z.FART]:[`PRUTT!`,`PRRRT!`,`PFFT!`],[Z.HORN]:[`TUUUT!`,`HONK!`,`TUUT-TUT!`],[Z.SING]:[`WOP-BOP!`,`JA MÄN!`,`ROCK!`]},A_=1.8,j_=e=>e===Z.BASS||e===Z.DUNK,M_=e=>e===Z.BURP||e===Z.FART||e===Z.HORN,N_={PERIOD_S:4.2,LIFE_S:1.8,PIECES:6,SPREAD_S:.5},P_={[Z.NOTES]:{PERIOD_S:2.4,LIFE_S:2.2,PIECES:5,SPREAD_S:2.4},[Z.BASS]:{PERIOD_S:2.6,LIFE_S:.9,PIECES:3,SPREAD_S:.3},[Z.DUNK]:{PERIOD_S:2.2,LIFE_S:.6,PIECES:4,SPREAD_S:1.2},[Z.BURP]:N_,[Z.FART]:{...N_,PERIOD_S:10,LIFE_S:2.2,PIECES:7,SPREAD_S:.7},[Z.HORN]:{...N_,PERIOD_S:3.4,LIFE_S:1.4},[Z.SING]:{PERIOD_S:2.8,LIFE_S:.9,PIECES:8,SPREAD_S:.5}},F_={[Z.FART]:2.1},I_=.9,L_=[[.07,.05,.025,0,0,0,`#000`],[.016,.15,.016,.03,.075,0,`#000`],[.05,.016,.016,.05,.14,0,`#000`]],R_=(e,t)=>[[e,t,t,0,e/2,0,E_],[e,t,t,0,-e/2,0,E_],[t,e,t,e/2,0,0,E_],[t,e,t,-e/2,0,0,E_]],z_=(e,t)=>e.map(e=>[...e.slice(0,6),t]),B_=e=>e===Z.SING?w_:C_,V_=(e,t)=>T_(e)?z_(L_,B_(e)[t%B_(e).length]):j_(e)?R_(.3,.025):[[.08,.08,.08,0,0,0,D_[e]]],H_=new Map;function U_(e,t,n){let r=V_(e,t),i=JSON.stringify(r),a=H_.get(i)??ae(r);H_.set(i,a);let o=new U(a,n?Pe:new jn({vertexColors:!0,transparent:!0,depthWrite:!1}));return o.castShadow=n,o.receiveShadow=!0,o.userData.shared=!0,o.userData.owned=n?[]:[o.material],o}var W_=`#d42a1e`,G_=`#ff6a2a`;function K_(e,t,n){let r=e=>[0,1,2].map(t=>{let n=Math.PI/2+t/3*Math.PI*2;return new zt(Math.cos(n)*e,Math.sin(n)*e)}),i=new pe(r(e));return i.holes.push(new lt(r(t).reverse())),new rr(i,{depth:n,bevelEnabled:!1}).translate(0,0,-n/2)}var q_=null;function J_(e){q_??=s([[K_(.5,.38,.06),W_],[K_(.38,.29,.05),G_]]);let t=new U(q_,Pe);return t.userData.sizeM=e,t.userData.shared=!0,t.userData.owned=[],t}var Y_=[`#b5562a`,`#f2f0ea`,`#ffffff`,`#b5562a`],X_=[dt,dt,`#ffffff`,dt,dt],Z_={[Z.DUNK]:{COLOURS:X_,DIR:[0,.05,1],COUNT:7,SPREAD_RAD:.28,LENGTH_M:1.4,WIDTH_M:.05,LIFE_S:.28,BEATS_S:[0,.3,.6,.9]},[Z.BASS]:{COLOURS:X_,DIR:[0,0,1],COUNT:10,SPREAD_RAD:.32,LENGTH_M:1.6,WIDTH_M:.05,LIFE_S:.35},[Z.BURP]:{COLOURS:Y_,DIR:[0,.25,1],COUNT:8,SPREAD_RAD:.4,LENGTH_M:.9,WIDTH_M:.04,LIFE_S:.5},[Z.FART]:{COLOURS:Y_,DIR:[0,-.2,-1],COUNT:7,SPREAD_RAD:.45,LENGTH_M:.8,WIDTH_M:.045,LIFE_S:.55},[Z.SING]:{COLOURS:[`#f2f0ea`,`#b5562a`,`#ffffff`,`#7d6a86`,dt],DIR:[0,.05,1],COUNT:8,SPREAD_RAD:.35,LENGTH_M:1.4,WIDTH_M:.045,LIFE_S:.35,BEATS_S:[0,.25]},[Z.HORN]:{COLOURS:Y_,DIR:[0,.1,1],COUNT:10,SPREAD_RAD:.3,LENGTH_M:1.3,WIDTH_M:.045,LIFE_S:.45}},Q_=(e,t)=>T_(e)?U_(e,t,!0):j_(e)?J_(.34):zm(Mm(D_[e]),.16),$_=`#7d8a2e`,ev=`#5f5a22`,tv={RANGE_M:4,HALF_ANGLE_RAD:Math.PI/6,WIND_UP_S:.8,GROW_S:.15,GONE_S:.4},nv={RADIUS_M:1.25,HEIGHT_M:1.2,BEHIND_M:.6,HOLD_S:8,THIN_S:2,END_SCALE:.6,FLIES:2},rv=(e,t)=>new Vt({color:hn(e),transparent:!0,opacity:t,depthWrite:!1,side:2});function iv(e){let{RANGE_M:t,HALF_ANGLE_RAD:n}=tv,r=rv($_,.25),i=new U(new Ue(t,16,Math.PI/2-n,n*2).rotateX(Math.PI/2),r),a=rv($_,.4),o=new U(new Fn(t*Math.tan(n),t,20,1,!0).rotateX(-Math.PI/2).translate(0,0,t/2).scale(1,.5,1),a);return i.position.y=.02-e[1],{parts:[i,o],tick:(e,t)=>{let n=e>t-tv.WIND_UP_S,s=e<tv.GONE_S;if(i.visible=n||s,r.opacity=n?.25*((e-(t-tv.WIND_UP_S))/tv.WIND_UP_S):.3,o.visible=s,!s)return;let c=Bm(Math.min(1,e/tv.GROW_S));o.scale.set(c,c,c),a.opacity=.4*Math.min(1,(tv.GONE_S-e)/.15)}}}function av(e){let{RADIUS_M:t,HEIGHT_M:n,HOLD_S:r,THIN_S:i,END_SCALE:a}=nv,o=new P,s=rv($_,.28),c=new U(new oe(t,20,8,0,Math.PI*2,0,Math.PI/2).scale(1,n/t,1),s),l=new U(new d(t-.08,t+.04,40).rotateX(-Math.PI/2).translate(0,.015,0),new jn({color:hn(ev)})),u=[0,1,2,3].map(()=>zm(Mm(D_[Z.FART]),.35)),f=Array.from({length:nv.FLIES},()=>new U(ae([[.03,.02,.04,0,0,0,`#151515`]]),Pe));return o.position.set(0,-e[1],-nv.BEHIND_M),o.add(c,l,...u,...f),{parts:[o],tick:(e,d,p)=>{if(o.visible=e<r,!o.visible)return;let m=Math.max(0,(e-(r-i))/i),h=Math.min(1,e/.3)*(1-m*(1-a));c.scale.setScalar(h),l.scale.setScalar(h),s.opacity=.28*(1-m*.6);for(let n=0;n<u.length;n++){let r=e*.35+n/u.length*Math.PI*2;u[n].position.set(Math.cos(r)*t*h,.18+Math.sin(e*2+n)*.04,Math.sin(r)*t*h)}for(let e=0;e<f.length;e++){let t=p*(5+e)+e*Math.PI;f[e].position.set(Math.cos(t)*.35,n*h+.25+Math.sin(p*13+e)*.05,Math.sin(t*1.3)*.3)}}}}function ov({kind:e,at:t},n){let r=new P,i=P_[e],a=n===b_.COMIC,o=n!==b_.SOFT,s=o,c=[];r.position.set(...t);for(let t=0;t<i.PIECES;t++){let i=a?Q_(e,t):U_(e,t,n!==b_.SOFT);c.push(i),r.add(i)}let l=s?(k_[e]??[]).map(t=>zm(Nm(t,O_[e]??E_),.5)):[],u=s?Z_[e]:void 0,d=u?Rm(u):null;for(let e of l)e.renderOrder=2;r.add(Cm(Sm.WORDS,l),Cm(Sm.RAYS,d?d.list.map(e=>e.mesh):[]));let f=e===Z.BURP?iv(t):e===Z.FART?av(t):null;f&&r.add(...f.parts);let p=-1,m=e===Z.FART?-1:1,h=(t,n,r,s)=>{let c=Math.min(1,r/.12),l=Math.min(1,(1-r)/.4),u=n%2?1:-1,d=o?Gm(s,n):0,f=1;if(e===Z.SING){let e=(n/(i.PIECES-1)-.5)*1.1;t.position.set(Math.sin(e)*Bm(r)*.9,Math.sin(r*7+n)*.06+Bm(r)*.15,Bm(r)*2.2),t.rotation.set(0,e,r*6*(n%2?1:-1)+d*Wm),f=1.3}else if(e===Z.NOTES)t.position.set(Math.sin(r*6+n)*.12,Bm(r)*.8,Bm(r)*.35),t.rotation.z=Math.sin(r*5+n)*.4+d*Wm*2,f=o?1:.4+.6*c;else if(j_(e))t.position.set(0,0,Bm(r)*1.4),t.rotation.set(Math.sin(r*4+n)*.35,Math.sin(r*3+n*2)*.45,d*Wm),f=.8+Bm(r)*1.8;else{let o=(n/i.PIECES-.5)*.3,s=e===Z.FART?r*.1-r*r*.05:r*.35;t.position.set(o+u*r*.12,s,m*Bm(r)*.55),a||t.rotation.set(r*2+n,r*1.5+n*.7,d*Wm),f=.6+Bm(r)*A_}let p=(t.userData.sizeM??1)*f*(o?Vm(r)*(1+d*Um*2):1);t.scale.set(p,p,p),o||(t.material.opacity=c*l*(M_(e)?.85:1))};return r.userData.tick=t=>{let n=(t+(F_[e]??0))%i.PERIOD_S,r=Math.floor((t+(F_[e]??0))/i.PERIOD_S);r!==p&&d&&d.roll((r+1)*7919+e.length*31),p=r,f?.tick(n,i.PERIOD_S,t);let a=l.length?l[wm(r,l.length)]:null;for(let e of l)e.visible=!1;for(let r=0;r<c.length;r++){let a=c[r],o=(n-r/i.PIECES*i.SPREAD_S)/i.LIFE_S,s=e===Z.NOTES?(o%1+1)%1:o;a.visible=s>=0&&s<=1,a.visible&&h(a,r,s,t)}if(a){let r=n/I_,i=a.userData.sizeM*Vm(Math.min(r,1))*(1+Gm(t,7)*Um);a.visible=r<=1,a.scale.set(i,i*.75,1),a.position.set(e===Z.FART?-.25:.25,.3+r*.08,m*.1)}if(u&&d)for(let e of d.list){let t=(n-e.delay)/u.LIFE_S,r=Bm(Math.min(1,Math.max(0,t*1.6))),i=Bm(Math.min(1,Math.max(0,(t-.3)/.7))),a=Math.max((r-i)*e.reach,.001),o=e.width*(1-i*.6);e.mesh.visible=t>=0&&t<=1,e.mesh.position.copy(e.dir).multiplyScalar(i*e.reach),e.mesh.scale.set(o,a,o)}},r}var sv={MUSIC:`music`,BASS:`bass`,GAS:`gas`,SHOTS:`shots`,KNOCKOUT:`knockout`},cv={[sv.MUSIC]:`Music (the DJ, Freddie)`,[sv.BASS]:`Bass (the Dunkens)`,[sv.GAS]:`Gas (burps, farts, the horn)`,[sv.SHOTS]:`Shots (the guns)`,[sv.KNOCKOUT]:`Knockout`},lv={[Z.NOTES]:sv.MUSIC,[Z.BASS]:sv.BASS,[Z.DUNK]:sv.BASS,[Z.BURP]:sv.GAS,[Z.FART]:sv.GAS,[Z.HORN]:sv.GAS,[Z.SING]:sv.MUSIC};function uv(e,t,n,r){let i=(S_[e]??[]).filter(e=>(!e.armed||t)&&!(e.unarmed&&t)&&r(lv[e.kind]));if(!i.length)return null;let a=new P,o=i.map(e=>ov(e,n));return a.add(...o),a.userData[Km]=e=>{for(let t of o)t.userData.tick(e)},a}var dv={PERIOD_S:3.2,OUT_S:[.08,2.4],STAR_ORBIT_M:.24,STAR_LIFT_M:.1,STAR_TURN_RAD_S:4.5},fv={COLOURS:[`#fff3b0`,`#ffffff`,`#fff3b0`],DIR:[0,1,.35],COUNT:12,SPREAD_RAD:1.3,LENGTH_M:.55,WIDTH_M:.035,LIFE_S:.3},pv=()=>km(`star`,e=>Am(e,`#ffd93b`,[e=>{for(let t=0;t<=10;t++){let n=-Math.PI/2+t/10*Math.PI*2,r=t%2?46:110;e.lineTo(128+Math.cos(n)*r,128+Math.sin(n)*r)}}])),mv=new jn({vertexColors:!0,transparent:!0});function hv([e,t,n,r,i,a,o]){let c=new P,l=i+t/2,u=Rm(fv),d=[0,1,2].map(()=>zm(pv(),.17)),f=i+t*.1,p=a+n/2,m=new U(s([-1,1].flatMap(n=>{let i=r+n*e*.21;return[[new ze(e*.26,t*.2,.004).translate(i,f,p+.013),o],...[-1,1].map(t=>[new ze(e*.22,e*.05,.004).rotateZ(t*Math.PI/4).translate(i,f,p+.017),Dm])]})),mv);for(let e of u.list)e.mesh.position.set(r,l,a);c.add(Cm(Sm.RAYS,u.list.map(e=>e.mesh))),m.receiveShadow=!0,m.userData.shared=!0,m.userData.owned=[m.geometry],c.add(...d,m);let h=-1;return c.userData[Km]=e=>{let t=e%dv.PERIOD_S,n=Math.floor(e/dv.PERIOD_S),i=t>=dv.OUT_S[0]&&t<=dv.OUT_S[1];n!==h&&u.roll(n*7919+13),h=n;for(let e of u.list){let n=(t-e.delay)/fv.LIFE_S,i=Bm(Math.min(1,Math.max(0,n*1.6))),o=Bm(Math.min(1,Math.max(0,(n-.3)/.7))),s=e.width*(1-o*.6);e.mesh.visible=n>=0&&n<=1,e.mesh.position.set(r,l,a).addScaledVector(e.dir,o*e.reach),e.mesh.scale.set(s,Math.max((i-o)*e.reach,.001),s)}for(let n=0;n<d.length;n++){let o=d[n],s=e*dv.STAR_TURN_RAD_S+n/3*Math.PI*2,c=t-dv.OUT_S[0],u=dv.OUT_S[1]-t,f=c<.2?Vm(c/.2*.16)/1.2*1.2:u<.12?u/.12:1,p=o.userData.sizeM*f*(1+Gm(e,20+n)*Um);o.visible=i,o.position.set(r+Math.cos(s)*dv.STAR_ORBIT_M,l+dv.STAR_LIFT_M+Math.sin(s*2)*.02,a+Math.sin(s)*dv.STAR_ORBIT_M),o.scale.set(p,p,1)}m.visible=i},c}var gv=`#284670`,_v=`#8d9196`,vv=`#c9bb98`,yv=`#5a4a3a`,bv=`#f4f1e6`,xv=[.27,.27,.27,0,1.62,0,Xt],Sv=[.19,.68,.21,0,-.34,0,No],Cv=[.21,.13,.2,0,-.735,-.005,qt],wv=[.2,.085,.11,0,-.7575,.13,qt],Tv=fe([.14,.38,.2,.345,1.25,.06,No]),Ev=[.29,.11,.29,0,1.785,0,Ao],Dv=[.31,.12,.1,0,1.5,.17,jo],Ov=[.24,.21,.08,0,1.34,.18,jo],kv={...Lo,id:`plat-pelle-detailed`,body:{...Lo.body,leg:[Sv,[.23,.06,.25,0,-.64,0,Po],Cv,wv,[.226,.03,.3,0,-.785,.04,yv]],body:[[.55,.66,.28,0,1.125,0,No],[.48,.28,.14,0,.92,.19,No],...Tv,[.62,.12,.15,-.07,1.1,.19,No],[.1,.11,.08,.27,1.1,.2,Xt],[.62,.12,.15,.07,1.17,.23,No],[.1,.11,.1,-.27,1.19,.21,Xt],[.035,.03,.06,-.235,1.26,.22,Xt],[.04,.135,.165,-.22,1.17,.23,Po],[.13,.13,.02,.13,.38,.115,Fo],[.33,.04,.27,0,1.475,-.01,Po],[.11,.12,.01,.19,1.33,.145,gv],[.025,.09,.025,.215,1.395,.1625,bv],[.02,.25,.01,0,.91,.265,_v],[.02,.22,.12,-.285,.76,0,vv],[.13,.06,.13,0,1.47,0,Xt],xv,...fe([.025,.07,.05,.1375,1.62,.005,Xt]),Ev,[.29,.03,.13,0,1.76,.205,Ao],[.27,.03,.04,0,1.745,.29,Ao],[.1,.05,.01,0,1.8,.15,Fo],[.06,.012,.005,0,1.802,.1575,r],Dv,Ov,[.18,.04,.04,0,1.565,.205,jo],...fe([.025,.185,.09,.1345,1.6375,.085,jo])]},face:{...Lo.face,browW:.25}},Av=(e,t)=>e.slice(0,3).every((e,n)=>e===t[n])&&e[6]===t[6],jv=[[xv,[1,.88]],[Sv,[1,.9]],...Tv.map(e=>[e,[1,.9]]),[Ev,[.88,1],[.88,1]],[Cv,[.9,1],[.9,1]],[wv,[.8,1],[.8,1]],[Dv,[1,.85]],[Ov,[1,.8]]];function Mv(e){return s(e.map(e=>{let[t,n,r,i,a,o,s]=e,c=new ze(t,n,r),u=jv.find(([t])=>Av(e,t));return u&&l(c,u[1],u[2]),[c.translate(i,a,o),s]}))}function Nv(){let e=Mv(Ut(ce(kv)));ge(e,kv.grime,Lo.id.length);let t=new U(e,Pe);t.castShadow=!0,t.userData[Se]=!0;let n=new P;return n.add(t),n}var Pv=`kaparen`,Fv=`knallen-shop`,Iv=`knallen-cards`,Q=on,Lv=new URLSearchParams(location.search),Rv=`traktor`,zv=[...qe.map(e=>({id:e.id,name:e.name})),{id:Rv,name:mt.traktor.name}],Bv=Object.keys(vm),Vv=e=>e[0].toUpperCase()+e.slice(1).replaceAll(`-`,` `);function Hv(e){let t=vm[e](),n=new P;return n.add(new U(t.body,new jn({vertexColors:!0}))),t.glass&&n.add(new U(t.glass,new jn({vertexColors:!0}))),n}var Uv=[[`lamp-arm`,-6.5],[`bench-wood`,-4.6],[`bin-green`,-3.4],[`mailbox-stand-3`,8.4],[`silage-bale-white`,10.4]],Wv={PEOPLE:`people`,ANIMALS:`animals`,WEAPONS:`weapons`,PROPS:`props`,SCENES:`scenes`},Gv={[Wv.PEOPLE]:`People`,[Wv.ANIMALS]:`Animals`,[Wv.WEAPONS]:`Weapons`,[Wv.PROPS]:`Props`,[Wv.SCENES]:`Scenes`},Kv={DRAFT:`draft`,IN_GAME:`in-game`,SKETCH:`sketch`},qv={[Kv.DRAFT]:`Draft`,[Kv.IN_GAME]:`In the game`,[Kv.SKETCH]:`Sketch`},Jv=`all`,Yv={[Wv.PEOPLE]:`docs/plans/npc-drafts/people-model.ts`,[Wv.ANIMALS]:`docs/plans/npc-drafts/animals-model.ts`,[Wv.WEAPONS]:`docs/plans/paintball-pistol/pickadoll-model.ts`,[Wv.PROPS]:`src/world/mesh/street-furniture.ts`,[Wv.SCENES]:`docs/plans/npc-drafts/preview.html`},Xv=[[`Jaktlaget`,[Q.JAGARE,Q.JAGARE_SHORT]],[`EPA-gänget`,[Q.EPA_GIRL,Q.EPA,Q.EPA_KID,Q.EPA_SHORT]],[`Raggarna`,[Q.RAGGARE_BRUD,Q.RAGGARE,Q.RAGGARE_CONNY,Q.RAGGARE_FUSION,Q.RAGGARE_LEGEND]],[`Pigga Pensionärer`,[Q.PENSIONER,Q.PENSIONER_MAN]],[`Kiosken`,[Q.KIOSK_KEEPER,Q.KIOSK_KEEPER_NIGHT]],[`Polisen`,[Q.POLICE_DONK,Q.POLICE_DUNK,Q.POLICE_LOCAL,Q.POLICE_CITY,Q.POLICE_RIOT,Q.POLICE_SWAT,Q.LANDSFISKAL,Q.P_VAKT]],[`The crowd`,[Q.JOGGER,Q.PRAM_PARENT,Q.FARMER,Q.JKPG,Q.CHILD]],[`On the road`,[Q.KNALLEN,Q.DRAGEN]],[`Player characters`,[Q.KAPAREN]]],Zv={[Q.RAGGARE_LEGEND]:`Also a Pigga Pensionär`,[Q.RAGGARE_FUSION]:`Wagge and Conny fused`,[Q.KIOSK_KEEPER_NIGHT]:`After dark`,[Q.POLICE_LOCAL]:`One star`,[Q.POLICE_CITY]:`Two stars`,[Q.POLICE_RIOT]:`Three stars`,[Q.P_VAKT]:`Not police`,[Q.POLICE_DONK]:`Before the stars`,[Q.POLICE_DUNK]:`Before the stars`,[Q.POLICE_SWAT]:`When Värnamo doesn't come`,[Q.LANDSFISKAL]:`For unpaid fines`,[Q.KAPAREN]:`Left Jaktlaget for the woods; rides for his own pirate crew`,[Q.KNALLEN]:`A pedlar from Borås on a round of the village; armed, his staff`,[Q.DRAGEN]:`Knallen's old bandmate; plays at his stops`},Qv=[[`Pistol`,`Kiosken`,[[`1`,`Tier 1`],[`2`,`Tier 2`],[`3`,`Tier 3`],[`4`,`Trisspuffran`,!0]]],[`Rifle`,`Jaktlaget`,[[`r1`,`Tier 1`],[`r2`,`Tier 2`],[`r3`,`Tier 3`],[`gp`,`Guldärtpuffran`,!0]]],[`Sprayer`,`Skroten`,[[`s1`,`Tier 1`],[`s2`,`Tier 2`],[`s3`,`Tier 3`]]],[`Dunken`,`EPA-gänget`,[[`d1`,`Tier 1`],[`d2`,`Tier 2`],[`d3`,`Tier 3 · Basbazookan`]]],[`Dans`,`Moheda’s raggare`,[[`k`,`Kassettbandaren`],[`j`,`Ljuva åren`,!0]]],[`Crossbow`,`Jaktlaget`,[[`g`,`Gamla Bettan`,!0]]],[`Revolver`,`Freddie För Tusan`,[[`rr`,`Rock-Rullen`,!0]]],[`Minigun`,`no gang yet`,[[`mg`,`Minigun`]]],[`Shovel`,`Smedjan`,[[`m1`,`Tier 1`],[`m2`,`Tier 2`],[`m3`,`Tier 3`]]],[`Garage`,`Raggarna`,[[`tj`,`Tier 1 · Däckjärnet`],[`hk`,`Tier 2 · Hjulkorset`],[`dk`,`Tier 3 · Domkraften`],[`km`,`Kammen`]]],[`Fotanglar`,`Skroten`,[[`f1`,`One`],[`f7`,`On the road`]]]],$v=[...Xv.flatMap(([e,t])=>t.map(t=>({id:`p:${t}`,name:ot(t),category:Wv.PEOPLE,family:e,status:Kv.DRAFT,kind:t,note:Zv[t]}))),{id:`pelle`,name:`Plåt-Pelle`,category:Wv.PEOPLE,family:`Skroten`,status:Kv.IN_GAME,source:`src/game/render/skroten.ts`,note:`As the game draws him, with the cast’s builder (src/game/cast/plat-pelle.ts)`},{id:`pelle-detailed`,name:`Plåt-Pelle · detailed`,category:Wv.PEOPLE,family:`Skroten`,status:Kv.DRAFT,source:`docs/plans/npc-drafts/pelle-detailed.ts`,note:`A proposal for #298: more detail up close and softer edges per part`},{id:`pelle-both`,name:`Plåt-Pelle, in the game and detailed`,category:Wv.SCENES,family:`Skroten`,status:Kv.DRAFT,note:`The same man from 20 m; the detail is for talking distance`},...[[`now`,`Today’s one body`],[`a`,`A · Tidier boxes`],[`b`,`B · Toy figures`],[`c`,`C · Pixel skins`]].map(([e,t])=>({id:`v:${e}`,name:t,category:Wv.PEOPLE,family:`Earlier sketches`,status:Kv.SKETCH})),...__.map(e=>({id:`a:${e}`,name:v_(e),category:Wv.ANIMALS,family:`Style samples`,status:Kv.DRAFT})),...Qv.flatMap(([e,t,n])=>n.map(([n,r,i])=>({id:`w:${n}`,name:r,category:Wv.WEAPONS,family:e,maker:t,legendary:i,status:Kv.DRAFT,gun:n}))),...Bv.map(e=>({id:`prop:${e}`,name:Vv(e),category:Wv.PROPS,family:Vv(e.split(`-`)[0]),status:Kv.IN_GAME})),...zv.map(e=>({id:`ctx:${e.id}`,name:`By the ${e.name}`,category:Wv.SCENES,family:`Street scenes`,status:Kv.DRAFT,note:`Three villagers, a house and street props beside one of the game’s cars`})),{id:Pv,name:`Kaparen and his crosser`,category:Wv.SCENES,family:`Player characters`,status:Kv.DRAFT,note:`The game’s Husqvarna in camo, specced up, with the crew’s flag on a whip`},{id:Fv,name:`Knallen’s shop at a stop`,category:Wv.SCENES,family:`On the road`,status:Kv.DRAFT,note:`The pack off, the rug out and the goods on it, Dragen beside him; the day’s find in gold on a crate`},{id:Iv,name:`Knallen and Dragen at cards`,category:Wv.SCENES,family:`On the road`,status:Kv.DRAFT,note:`The pack laid down for a table, poker by the lamp; Dragen has an ace up his sleeve`}],ey=new Map($v.map(e=>[e.id,e])),ty=Zn(`d`);function ny(e){let t=e.filter(e=>e.kind).map(e=>e.kind);if(t.length>1)return`g:${[...ty.filter(e=>t.includes(e)),...t.filter(e=>!ty.includes(e))].join(`,`)}`;for(let t of[`a:`,`prop:`])if(e.length>1&&e.every(e=>e.id.startsWith(t)))return`${t}${e.map(e=>e.id.slice(t.length)).join(`,`)}`;return null}var ry=ny($v.filter(e=>e.kind)),iy=new Map([[ry,`Everyone`]]),ay=new Set([Q.KIOSK_KEEPER,Q.KNALLEN]),oy={[Q.JAGARE]:{hand:[-.4,.84,.05],gun:`r3`},[Q.JAGARE_SHORT]:{hand:[-.26,.72,.05],gun:`r1`},[Q.EPA_GIRL]:{hand:[-.3,.83,.05],gun:`d1`},[Q.EPA]:{hand:[-.27,.82,.05],gun:`d2`},[Q.EPA_KID]:{hand:Hn(Q.EPA_KID),gun:`d3`},[Q.RAGGARE_LEGEND]:{hand:[.3,.9,.15],gun:`rr`},[Q.RAGGARE]:{hand:Ot(Q.RAGGARE),gun:`hk`},[Q.RAGGARE_CONNY]:{hand:Ot(Q.RAGGARE_CONNY),gun:`dk`},[Q.RAGGARE_BRUD]:{hand:Ot(Q.RAGGARE_BRUD),gun:`km`}},sy={OWN:`own`,NONE:`none`},cy=Qv.flatMap(([,,e])=>e.map(([e])=>e));function ly(e){return $.weapon===sy.NONE?{held:null}:$.weapon===sy.OWN?{held:oy[e]?{...oy[e],own:!0}:ay.has(e)?{own:!0}:null}:{held:{gun:$.weapon,hand:Hn(e)??oy[e]?.hand??Ot(e)}}}var uy=matchMedia(`(pointer: coarse)`).matches,dy=new yo({antialias:!0});dy.info.autoReset=!1,ll(dy,cl(uy,devicePixelRatio)),document.body.prepend(dy.domElement);var fy=new i;fy.background=Mn(`#dfe7ea`);var py=new er(30,1,.05,120),{hemi:my,sun:hy}=ul(14);hy.position.copy(al).multiplyScalar(20),hy.shadow.camera.far=60,fy.add(my,hy,hy.target);var gy=new Xl(dy,{coarse:uy}),_y=new Vt({color:0}),vy=new U(new f(60,60).rotateX(-Math.PI/2),new le({opacity:.22}));vy.receiveShadow=!0,fy.add(vy);var yy={COLOUR:`colour`,SILHOUETTE:`silhouette`,GRAY:`gray`},$={id:Lv.get(`model`)??ry,weapon:Lv.has(`armed`)?sy.OWN:cy.includes(Lv.get(`weapon`))?Lv.get(`weapon`):sy.NONE,page:Math.max(0,(Number(Lv.get(`page`))||1)-1),names:Lv.get(`names`)!==`off`,test:Object.values(yy).includes(Lv.get(`test`))?Lv.get(`test`):yy.COLOUR,side:Lv.has(`side`),fx:Object.values(b_).includes(Lv.get(`fx`))?Lv.get(`fx`):b_.COMIC,edges:Object.values(Zt).includes(Lv.get(`edges`))?Lv.get(`edges`):Zt.BOX},by=Object.values(sv),xy=e=>`fx:${e}`,Sy=e=>$[xy(e)],Cy=new Set((Lv.get(`fx-off`)??``).split(`,`));for(let e of by)$[xy(e)]=e===sv.KNOCKOUT?Lv.has(`ko`):!Cy.has(e);var wy=Object.values(Sm),Ty=e=>`layer:${e}`,Ey=e=>$[Ty(e)],Dy=new Set((Lv.get(`fx-layers-off`)??``).split(`,`));for(let e of wy)$[Ty(e)]=!Dy.has(e);var Oy=e=>{if(!e.isMesh)return;let t=Array.isArray(e.material)?e.material[0]:e.material;t.isMeshBasicMaterial?e.visible=$.test!==yy.SILHOUETTE:(e.castShadow=!t.transparent&&!e.userData.inHand,e.receiveShadow=!0)},ky=new Set([Q.KIOSK_KEEPER,Q.KIOSK_KEEPER_NIGHT]),Ay=[[1.06,1,.5,0,.5,.45,`#e9e4d8`],[1.1,.05,.54,0,1.025,.45,`#b8bcc0`],[1.06,.08,.02,0,.92,.71,`#f2c230`]];function jy(e,t){let{held:n}=e===`d`?ly(t):{held:null},r=!!n?.own,i=Nt(e,t,$.edges,r&&ay.has(t)||!!n?.gun&&!!Hn(t),r);i.userData.triangles=qn(i),i.userData.label=ot(t),i.userData.name=ot(t);let a=uv(t,r,$.fx,Sy);if(a&&i.add(a),Sy(sv.KNOCKOUT)&&e===`d`&&i.add(hv(Xe(t))),ky.has(t)&&i.add(new U(ae(Ay),Pe)),n?.gun){let e=t_(n.gun).model,t=Sy(sv.SHOTS)&&ih(n.gun,e);for(let t of e.children)t.userData.inHand=!0;t&&e.add(t),e.rotation.y=Math.PI,e.position.set(...n.hand),i.add(e)}return i}function My(e){let t=new P;return e.forEach((n,r)=>{n.position.x=(r-(e.length-1)/2)*1.15,n.rotation.y+=$.side?Math.PI/2:0,t.add(n)}),t}function Ny(e,t=.6){let n=new P,r=e.map(e=>new V().setFromObject(e).getSize(new H).x),i=-(r.reduce((e,t)=>e+t,0)+t*(e.length-1))/2;return e.forEach((e,a)=>{e.position.x=i+r[a]/2,e.rotation.y+=$.side?Math.PI/2:0,i+=r[a]+t,n.add(e)}),n}var Py=null,Fy=new Np(!1);async function Iy(t){if(t===Rv){let e=mt.traktor.cols[0],t=new U(L(Rv,e),or(e));return t.castShadow=t.receiveShadow=!0,Object.assign(new P().add(t),{userData:{shared:!0,owned:[]}})}let n=In(t),r=mt[n.archetype].cols[0],i=(await Fy.template({id:n.id,url:`./${n.url}`})).clone(!0);return i.userData.shared=!0,i.userData.owned=[],i.traverse(t=>{t.isMesh&&(t.castShadow=!t.name.startsWith(`glass_`),t.receiveShadow=!0,e(t.name)&&(t.material=t.material.clone(),t.material.color.copy(hn(r)),i.userData.owned.push(t.material)))}),i}function Ly(){let e=new P,t=[-5,-4,-5,4,5,4,5,-4];return e.userData.ownShadows=!0,{village:e,frames:Pp(e,{b:[{p:t,h:5.5,k:0,g:[-5,0,5,0,4]}]},{heightAt:()=>0},{rnd:()=>.5,pick:e=>e[0],maxAnisotropy:dy.capabilities.getMaxAnisotropy(),flatWalls:!0,boardSeams:!0,toonWindows:!0,windowFramesM:80})}}async function Ry(e){let t=new P,n=My([Q.JAGARE,Q.EPA_GIRL,Q.RAGGARE].map(e=>jy(`d`,e))),r=await Iy(e),i=new P,{village:a,frames:o}=Ly(),s=new U(new f(40,40).rotateX(-Math.PI/2),new jn({color:hn(`#7d8f5a`)}));r.rotation.y=-Math.PI/2,r.position.set(4,0,.6),a.position.set(.5,0,-9),s.position.y=-.005,s.receiveShadow=!0;for(let[e,t]of Uv){let n=Hv(e);n.position.set(t,0,-2.2),i.add(n)}return t.add(n,r,a,i),{model:t,lawn:s,frames:o,caption:`By the ${zv.find(t=>t.id===e).name}, a house and street props, as the game draws them`,context:!0,fit:[n,r],fitK:2.2,group:!0}}var zy=`husqvarna-250cr`,By=[nt,Rt,dn,wn].map(e=>hn(e)),Vy=`camo`,Hy=[[/white plastic|plate white/,Vy],[/frame/,`#2e302c`],[/seat/,`#2b2722`],[/rim/,`#2f3032`],[/tank stripe yellow|plate ring|spring/,Nn],[/tank stripe blue/,Ln]],Uy=(e,t,n)=>{let r=Math.sin(Math.floor(e/.09)*127.1+Math.floor(t/.09)*311.7+Math.floor(n/.09)*74.7)*43758.5;return r-Math.floor(r)};function Wy(e){let t=e.index?e.toNonIndexed():e.clone(),n=t.attributes.position,r=new Float32Array(n.count*3);for(let e=0;e<n.count;e+=3){let t=(n.getX(e)+n.getX(e+1)+n.getX(e+2))/3,i=(n.getY(e)+n.getY(e+1)+n.getY(e+2))/3,a=(n.getZ(e)+n.getZ(e+1)+n.getZ(e+2))/3,o=By[Math.floor(Uy(t,i,a)*By.length)];for(let t=0;t<3;t++)r.set([o.r,o.g,o.b],(e+t)*3)}return t.setAttribute(`color`,new T(r,3)),t}var Gy=[[.2,.03,.5,0,.36,.02,`#5a5d58`],...[-1,1].flatMap(e=>[[.05,.06,.15,e*.39,1.22,-.25,dn],[.09,.22,.34,e*.23,.82,.5,`#4a3f38`]]),[.5,.16,.16,0,1.06,.78,nt],...[-.14,.14].map(e=>[.03,.17,.17,e,1.06,.78,St]),[.1,.26,.18,-.3,.86,.05,`#4f5a3a`],[.03,.04,.1,-.3,1.01,.05,Ln]],Ky={x:.16,z:.92,bottom:.92,top:2.45},qy={w:.5,h:.34};function Jy(){let e=Ky.top-qy.h/2-.02,t=Ky.z+qy.w/2+.015,n=n=>{let r=new P;return r.add(new U(ae(nr(0,0,.008,.26,1,.006)),Pe)),r.rotation.y=n*Math.PI/2,r.position.set(Ky.x,e,t),r},r=new P;return r.add(new U(ae([[.016,Ky.top-Ky.bottom,.016,Ky.x,(Ky.top+Ky.bottom)/2,Ky.z,St],[.01,qy.h,qy.w,Ky.x,e,t,`#2b2c2e`]]),Pe),n(1),n(-1)),r}async function Yy(){let e=In(zy),t=(await Fy.template({id:e.id,url:`./${e.url}`})).clone(!0);t.userData.shared=!0,t.userData.owned=[],t.traverse(e=>{if(!e.isMesh)return;let n=e.material.name.toLowerCase(),r=Hy.find(([e])=>e.test(n))?.[1];r&&(e.material=e.material.clone(),t.userData.owned.push(e.material),r===Vy?(e.geometry=Wy(e.geometry),e.material.vertexColors=!0,e.material.color.set(16777215),t.userData.owned.push(e.geometry)):e.material.color.copy(hn(r)))});let n=[];if(t.getObjectByName(`steering`)?.traverse(e=>e.isMesh&&/^plate white/i.test(e.material.name)&&n.push(e)),n[0]){let e=new V().setFromObject(n[0]),t=new U(ae([-.055,.055].map(t=>[.07,.06,.04,t,(e.min.y+e.max.y)/2,e.min.z-.015,`#fff6c8`])),Pe);n[0].parent.attach(t)}return t.add(new U(ae(Gy),Pe),Jy()),t.traverse(e=>e.isMesh&&e.material===Pe&&t.userData.owned.push(e.geometry)),t.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),t.rotation.z=.08,t}async function Xy(){let e=new P,t=jy(`d`,Q.KAPAREN),n=await Yy(),r=y_(d_.HOFMASTAREN);return r.position.set(.29,1.55,-.02),t.add(r),n.rotation.y=-Math.PI/2,n.position.set(.45,0,-.8),t.position.set(-.95,0,.75),t.rotation.y=.3,e.add(t,n),{model:e,caption:`Kaparen and Hofmästaren, his crow: left Jaktlaget for the woods, rides speedway for his own pirate crew. The game’s Husqvarna, in camo and specced up`,context:!0,fit:[t,n],fitK:2.6}}function Zy(){let e=new P,{man:t,stall:n}=De($.edges),r=jy(`d`,Q.DRAGEN);return t.userData.triangles=qn(t),r.position.set(-1.25,0,.35),r.rotation.y=.5,e.add(t,n,r),e.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),{model:e,caption:`Knallen at a stop on his round: the pack off, the rug out, every good tagged. Dragen plays while he sells`,context:!0,fit:[e],fitK:3}}var Qy=new Set(Object.values(Q)),$y=e=>ey.has(e),eb=()=>innerWidth<700?3:8;function tb(e){let t=eb(),n=Math.max(1,Math.ceil(e.length/t)),r=Math.min(Math.max($.page,0),n-1);return r!==$.page&&($.page=r,sx()),e.slice($.page*t,($.page+1)*t)}var nb=(e,t)=>(e.userData.label=t,e);function rb(e){let[t,n]=e.includes(`:`)?e.split(/:(.*)/s):[e,``],r=n.split(`,`);if(t===`p`&&Qy.has(n))return{model:My([jy(`d`,n)]),caption:ot(n)};if(t===`g`&&r.every(e=>Qy.has(e))){let e=tb(r);return{model:My(e.map(e=>jy(`d`,e))),caption:e.map(ot).join(` · `),group:!0,total:r.length}}if(t===`v`&&$y(e)){let e=tb(ht);return{model:My(e.map(e=>nb(Nt(n,e),ot(e)))),caption:e.map(ot).join(` · `),group:!0,total:ht.length}}if(t===`w`&&$y(e)){let{name:e,model:t}=t_(n),r=Sy(sv.SHOTS)&&ih(n,t);return r&&t.add(r),{model:t,caption:e,weapon:!0}}if(t===`a`&&r.every(e=>__.includes(e))){let e=tb(r);return{model:Ny(e.map(e=>nb(y_(e),v_(e)))),caption:`${e.map(v_).join(` · `)}, birds bigger than life to read from the chase camera`,group:r.length>1,total:r.length,animals:!0}}if(t===`ctx`&&zv.some(e=>e.id===n))return Ry(n);if(e===Pv)return Xy();if(e===Fv)return Zy();if(e===Iv){let e=$t($.edges);return e.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),{model:e,caption:`An evening at a stop: poker over the pack, by the lamp. Dragen has an ace up his sleeve; Knallen knows`,context:!0,fit:[e],fitK:2.6}}if(t===`prop`&&r.every(e=>Bv.includes(e))){let e=tb(r);return{model:Ny(e.map(e=>nb(Hv(e),Vv(e)))),caption:e.map(Vv).join(` · `),group:r.length>1,total:r.length,props:!0}}if(e===`pelle`){let e=rl();return e.rotation.y=Math.PI,{model:My([e]),caption:`Plåt-Pelle, as the game draws him`}}if(e===`pelle-detailed`)return{model:My([Nv()]),caption:`Plåt-Pelle, detailed`};if(e===`pelle-both`){let e=rl();return e.rotation.y=Math.PI,{model:My([nb(e,`In the game`),nb(Nv(),`Detailed`)]),caption:`Plåt-Pelle in the game · detailed`,group:!0,total:2}}return{model:new P,caption:`Unknown model: ${e}`,unknown:!0}}var ib=new P;ib.userData[Se]=!0,fy.add(ib);var ab=new h(20,20,hn(10135213),hn(12766417));ab.material.transparent=!0,ab.material.opacity=.6,fy.add(ab);var ob=(e,t)=>{let n=Number(Lv.get(e)??t);return Number.isFinite(n)?n:t},sb=t.degToRad(ob(`yaw`,20)),cb=t.degToRad(ob(`pitch`,8));py.position.set(Math.sin(sb)*Math.cos(cb),Math.sin(cb),Math.cos(sb)*Math.cos(cb));var lb=new cr(py,dy.domElement),ub=matchMedia(`(prefers-reduced-motion: reduce)`).matches;lb.autoRotateSpeed=1.5,lb.addEventListener(`start`,()=>lb.autoRotate=!1);var db=!0,fb=()=>db=!0;lb.addEventListener(`change`,fb);var pb=document.querySelector(`.caption`),mb=new H,hb=new V,gb=new H,_b=null,vb=[],yb=[];function bb(e){if(!(e.userData.shared||e.userData.ownShadows)){Oy(e);for(let t of e.children)bb(t)}}var xb=new Set([Pe,_y]);function Sb(e,t){if(e.userData.shared)for(let t of e.userData.owned??[])t.dispose();else{if(e.isMesh){e.isInstancedMesh&&e.dispose(),e.geometry&&!t.has(e.geometry)&&e.geometry.dispose();for(let n of[e.material].flat())n&&!xb.has(n)&&!t.has(n)&&(n.map?.dispose(),n.dispose())}for(let n of e.children)Sb(n,t)}}var Cb=e=>{let t=new Set;return e.traverse(e=>{e.geometry&&t.add(e.geometry);for(let n of[e.material??[]].flat())t.add(n)}),t},wb=null,Tb=0;async function Eb(){let e=++Tb,t=await rb($.id);if(e!==Tb){Sb(t.model,Cb(_b??new P)),t.lawn&&Sb(t.lawn,new Set);return}let n=Cb(t.model);_b&&(ib.remove(_b),Sb(_b,n)),wb&&(fy.remove(wb),Sb(wb,n)),wb=t.lawn??null,wb&&fy.add(wb),Py=t.frames??null,_b=t.model,bb(_b),_b.traverse(e=>{e.userData.effectLayer&&(e.visible=Ey(e.userData.effectLayer))}),vb=[],yb=[],_b.traverse(e=>{e.userData.tickEffects&&(vb.push(e.userData[Km]),yb.push(e))}),ib.add(_b),fb(),dy.domElement.style.filter=$.test===yy.GRAY?`grayscale(1)`:``,ab.visible=!t.weapon&&!t.unknown&&!t.context&&$.test!==yy.SILHOUETTE;let r=Ab.some(e=>$.id.startsWith(e));hx.disabled=vx.disabled=!r,gx.hidden=yx.hidden=r;let i=r||$.id.startsWith(`w:`);xx.disabled=Cx.disabled=!i,bx.hidden=i,Xb(),Db=t,ax={},Nx(t),t.unknown?(pb.textContent=t.caption,Fx=[],Px.replaceChildren(),ox()):(lb.autoRotate=!t.group&&!Lv.has(`yaw`)&&!ub,Ob(t))}var Db=null;function Ob(e){mb.copy(py.position).sub(lb.target).normalize(),hb.makeEmpty();let t=yb.map(e=>[e,e.parent]);for(let[e,n]of t)n.remove(e);for(let t of e.fit??[_b])hb.expandByObject(t);if(Fx=[],Px.replaceChildren(),e.group)for(let e of _b.children){if(!e.userData.label)continue;let t=new V().setFromObject(e),n=Nb(`span`,`label`,e.userData.label);Px.append(n),Fx.push({el:n,at:new H((t.min.x+t.max.x)/2,t.max.y+.06,t.max.z)})}for(let[e,n]of t)n.add(e);hb.getCenter(lb.target);let n=hb.getSize(gb),r=Math.max(n.x,n.y,n.z),i=Math.max(n.x,n.z)*1.9/Math.max(py.aspect,.4),a=innerWidth<700?1.3:1,o=Math.max(e.weapon?1.1:2.4,r*(e.fitK??2.4),i)*a;py.position.copy(mb).multiplyScalar(o).add(lb.target);let s=e=>e<1?`${Math.round(e*100)} cm`:`${e.toFixed(2)} m`;pb.textContent=e.context?e.caption:e.weapon?`${e.caption} — ${s(n.z)} long, ${qn(_b)} triangles`:e.animals||e.props?`${e.caption} — up to ${kb(_b)} triangles each`:`${e.caption} — ${e.group?`up to `:``}${kb(_b)} triangles${e.group?` a person`:`, ${s(n.y)} tall`}`;let c=e.weapon?qn(_b):kb(_b),l=e.group||e.animals||e.props;ax=e.context?{}:e.weapon?{triangles:String(c),size:s(n.z),sizeName:`Length`}:{triangles:l?`up to ${c} each`:String(c),size:l?``:s(n.y),sizeName:`Height`},ox(),window.__drawn=!1,fb()}var kb=e=>Math.max(...e.children.map(e=>e.userData.triangles??qn(e))),Ab=[`p:`,`g:`,`ctx:`],jb=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`,Mb=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`,Nb=(e,t,n)=>{let r=document.createElement(e);return t&&(r.className=t),n!==void 0&&(r.textContent=n),r},Pb={find:Lv.get(`find`)??``,cat:Object.values(Wv).includes(Lv.get(`cat`))?Lv.get(`cat`):Jv,status:Object.values(Kv).includes(Lv.get(`status`))?Lv.get(`status`):Jv},Fb=()=>Pb.find.toLowerCase().split(/\s+/).filter(Boolean),Ib=e=>[e.name,e.family,e.maker,e.note,Gv[e.category],qv[e.status],e.id,e.legendary&&`legendary`].filter(Boolean).join(` `).toLowerCase(),Lb=(e,t)=>(t===`cat`||Pb.cat===Jv||e.category===Pb.cat)&&(Pb.status===Jv||e.status===Pb.status)&&Fb().every(t=>Ib(e).includes(t)),Rb=document.querySelector(`.search`),zb=document.querySelector(`.chips`),Bb=document.querySelector(`.seg`),Vb=document.querySelector(`.list`);Rb.value=Pb.find;var Hb=[],Ub=new Map,Wb=new Set,Gb=new Set,Kb=(e,t)=>`${e}/${t}`;function qb(e,t,n,r){e.replaceChildren(...t.map(([e,t,i])=>{let a=Nb(`button`,``,t);return a.type=`button`,a.setAttribute(`aria-pressed`,String(n===e)),i!==void 0&&a.append(Nb(`span`,`n`,String(i))),a.addEventListener(`click`,()=>r(e)),a}))}function Jb(e,t){let n=Nb(`button`,`all`,`Show all`);return n.type=`button`,n.title=`${t} in a lineup`,n.addEventListener(`click`,n=>{n.preventDefault(),iy.set(e,t),Zb(e)}),n}function Yb(){let e=Object.fromEntries(Object.values(Wv).map(e=>[e,$v.filter(t=>t.category===e&&Lb(t,`cat`)).length]));if(qb(zb,[[Jv,`All`,Object.values(e).reduce((e,t)=>e+t,0)],...Object.values(Wv).map(t=>[t,Gv[t],e[t]])],Pb.cat,e=>{Pb.cat=e,sx(),Yb()}),qb(Bb,[[Jv,`All`],[Kv.DRAFT,qv[Kv.DRAFT]],[Kv.IN_GAME,qv[Kv.IN_GAME]]],Pb.status,e=>{Pb.status=e,sx(),Yb()}),Hb=$v.filter(e=>Lb(e)),Ub.clear(),Vb.replaceChildren(),!Hb.length){Vb.append(Nb(`p`,`empty`,`Nothing matches. Clear the search or pick All.`));return}let t=Fb().length>0;for(let e of Object.values(Wv)){let n=Hb.filter(t=>t.category===e);if(!n.length)continue;let r=Nb(`div`,`cat-title`,Gv[e]);r.append(Nb(`span`,`count`,String(n.length)));let i=ny(n);if(i){let t=i===ry?`Everyone`:`Every ${Gv[e].toLowerCase()}`;r.append(Jb(i,t))}Vb.append(r);for(let r of[...new Set(n.map(e=>e.family))]){let i=n.filter(e=>e.family===r),a=Kb(e,r),o=Nb(`details`,`family`),s=Nb(`summary`);s.innerHTML=jb,s.append(r,Nb(`span`,`count`,String(i.length)));let c=ny(i);c&&s.append(Jb(c,r)),o.append(s);for(let e of i){let t=Nb(`a`,`row`,e.name);t.href=`?model=${encodeURIComponent(e.id)}`;let n=[e.maker,e.legendary&&`Legendary`,qv[e.status],e.note].filter(Boolean).join(` · `);t.append(Nb(`span`,`meta`,n)),t.addEventListener(`click`,t=>{t.preventDefault(),Zb(e.id)}),Ub.set(e.id,t),o.append(t)}let l=i.some(e=>e.id===$.id);o.open=!Gb.has(a)&&(t||l||Wb.has(a)),o.addEventListener(`toggle`,()=>{(o.open?Wb:Gb).add(a),(o.open?Gb:Wb).delete(a)}),Vb.append(o)}}Xb()}function Xb(){for(let[e,t]of Ub)e===$.id?t.setAttribute(`aria-current`,`page`):t.removeAttribute(`aria-current`);let e=Ub.get($.id)?.closest(`details`);e&&!e.open&&(e.open=!0)}Rb.addEventListener(`input`,()=>{Pb.find=Rb.value,sx(),Yb()}),Rb.addEventListener(`keydown`,e=>{e.key===`Enter`&&Hb.length&&Zb(Hb[0].id)});function Zb(e){$.id=e,$.page=0,sx(),Eb(),nx()}function Qb(e){if(!Hb.length)return;let t=Hb.findIndex(e=>e.id===$.id),n=t<0?e>0?0:Hb.length-1:(t+e+Hb.length)%Hb.length;Zb(Hb[n].id),Ub.get(Hb[n].id)?.scrollIntoView({block:`nearest`})}var $b=document.querySelectorAll(`.phone-bar [data-sheet]`),ex=document.querySelector(`.phone-name`);ex.insertAdjacentHTML(`beforeend`,jb);function tx(e){document.body.dataset.sheet=e;for(let t of $b)t.setAttribute(`aria-expanded`,String(t.dataset.sheet===e))}function nx(){delete document.body.dataset.sheet;for(let e of $b)e.setAttribute(`aria-expanded`,`false`)}for(let e of $b)e.addEventListener(`click`,()=>document.body.dataset.sheet===e.dataset.sheet?nx():tx(e.dataset.sheet));var rx=document.querySelector(`.inspector`),ix=document.querySelector(`.side .sr`),ax={};function ox(){let e=ey.get($.id),t=e?.name??iy.get($.id)??Db?.caption??$.id,n=[];e?(n.push([`Status`,qv[e.status]]),e.maker&&n.push([`Made by`,e.maker])):Db?.total&&n.push([`Lineup`,`${Db.total} models`]),ax.triangles&&n.push([`Triangles`,ax.triangles]),ax.size&&n.push([ax.sizeName,ax.size]),e?.note&&n.push([`Note`,e.note]);let r=Nb(`h2`,``,t),i=Nb(`p`,`sub`,e?[Gv[e.category],e.family].join(` · `):Db?.total?`A lineup`:`Not in the library`),a=Nb(`dl`);for(let[e,t]of n)a.append(Nb(`dt`,``,e),Nb(`dd`,``,t));let o=e?.source??(e?Yv[e.category]:null);if(o){let e=Nb(`button`,`source`,o);e.type=`button`,e.title=`Copy the path`,e.addEventListener(`click`,()=>navigator.clipboard?.writeText(o).catch(()=>{})),a.append(Nb(`dt`,``,`Source`),Nb(`dd`,``,``)),a.lastChild.append(e)}rx.replaceChildren(r,i,a),ex.firstChild.textContent=t,ex.setAttribute(`aria-label`,`${t}: what it is, and the switches`),ix.textContent!==t&&(ix.textContent=t)}ex.prepend(document.createTextNode(``));function sx(){Lv.set(`model`,$.id);for(let[e,t]of[[`side`,$.side],[`armed`,$.weapon===sy.OWN]])t?Lv.set(e,``):Lv.delete(e);let e=(e,t,n)=>t===n?Lv.delete(e):Lv.set(e,t);e(`weapon`,[sy.OWN,sy.NONE].includes($.weapon)?``:$.weapon,``),e(`page`,String($.page+1),`1`),e(`names`,$.names?``:`off`,``),e(`test`,$.test,yy.COLOUR),e(`edges`,$.edges,Zt.BOX),e(`fx`,$.fx,b_.COMIC),e(`find`,Pb.find,``),e(`cat`,Pb.cat,Jv),e(`status`,Pb.status,Jv),e(`fx-off`,by.filter(e=>e!==sv.KNOCKOUT&&!Sy(e)).join(`,`),``),e(`fx-layers-off`,wy.filter(e=>!Ey(e)).join(`,`),``),Sy(sv.KNOCKOUT)?Lv.set(`ko`,``):Lv.delete(`ko`),history.replaceState(null,``,`?${Lv}`.replaceAll(`=&`,`&`).replace(/=$/,``))}var cx=document.querySelector(`.switches`),lx={},ux=(e,t,n=Eb)=>{let r=Nb(`label`),i=Nb(`input`);return i.type=`checkbox`,i.checked=$[t],i.addEventListener(`change`,()=>{$[t]=i.checked,sx(),n()}),lx[t]=i,r.append(i,e),r},dx=(e,...t)=>{let n=Nb(`fieldset`);return e&&n.append(Nb(`legend`,``,e)),n.append(...t),n},fx=(e,t,n)=>dx(e,...Object.entries(n).map(([e,n])=>{let r=Nb(`label`),i=Nb(`input`);return i.type=`radio`,i.name=t,i.value=e,i.checked=$[t]===e,i.addEventListener(`change`,()=>{$[t]=e,sx(),Eb()}),r.append(i,n),r})),px=(e,...t)=>{let n=Nb(`details`,`section`),r=Nb(`summary`);return n.open=!0,r.innerHTML=jb,r.append(e),n.append(r,...t),n},mx=fx(`Test`,`test`,{[yy.COLOUR]:`Colour`,[yy.SILHOUETTE]:`Silhouette`,[yy.GRAY]:`Grey`}),hx=fx(`Edges`,`edges`,On),gx=Nb(`small`,`why`,`People only`),_x=Nb(`select`);_x.setAttribute(`aria-label`,`Weapon in hand`),_x.append(new Option(`Their own, as their story has it`,sy.OWN),new Option(`None`,sy.NONE),...Qv.map(([e,,t])=>{let n=Nb(`optgroup`);return n.label=e,n.append(...t.map(([t,n])=>new Option(n===e?n:`${e} · ${n}`,t))),n})),_x.value=$.weapon,_x.addEventListener(`change`,()=>{$.weapon=_x.value,sx(),Eb()});var vx=dx(`Weapon in hand`,_x),yx=Nb(`small`,`why`,`People only`),bx=Nb(`small`,`why`,`People and weapons only`),xx=dx(`Effects`,...by.map(e=>ux(cv[e],xy(e)))),Sx={[Sm.RAYS]:`Rays`,[Sm.WORDS]:`Comic words`},Cx=dx(`On every effect`,...wy.map(e=>ux(Sx[e],Ty(e)))),wx=Nb(`details`,`looks`),Tx=Nb(`summary`);Tx.innerHTML=jb,Tx.append(`Earlier looks`),wx.append(Tx,fx(``,`fx`,x_)),wx.open=$.fx!==b_.COMIC;var Ex=Nb(`small`,`why`);Ex.innerHTML=`<kbd>/</kbd> search · <kbd>[</kbd> <kbd>]</kbd> step · <kbd>S</kbd> side · <kbd>T</kbd> test · <kbd>N</kbd> names · <kbd>R</kbd> reset`,cx.append(px(`View`,ux(`Side-on`,`side`),ux(`Names over a lineup`,`names`,fb),Ex),px(`Check`,mx,hx,gx,vx,yx),px(`Effects`,bx,xx,Cx,wx));var Dx=document.querySelector(`.cost`),Ox=document.querySelector(`.pager`),[kx,Ax]=Ox.querySelectorAll(`button`),jx=Ox.querySelector(`.range`);kx.innerHTML=Mb,Ax.innerHTML=jb;var Mx=e=>{$.page+=e,sx(),Eb()};kx.addEventListener(`click`,()=>Mx(-1)),Ax.addEventListener(`click`,()=>Mx(1));function Nx(e){let t=eb(),n=e.total?Math.ceil(e.total/t):1;if(Ox.hidden=n<2,Ox.hidden)return;let r=$.page*t+1;jx.textContent=`${r}–${Math.min(r+t-1,e.total)} of ${e.total}`,kx.disabled=$.page===0,Ax.disabled=$.page>=n-1}var Px=document.querySelector(`.labels`),Fx=[],Ix=new H;function Lx(){if(Px.hidden=!$.names||!Fx.length,!Px.hidden)for(let{el:e,at:t}of Fx){Ix.copy(t).project(py);let n=(Ix.x+1)/2*innerWidth,r=(1-Ix.y)/2*innerHeight;e.style.transform=`translate(${n}px, ${r}px) translate(-50%, -100%)`,e.hidden=Ix.z>1}}addEventListener(`keydown`,e=>{let t=e.key===`[`||e.key===`]`;if(e.metaKey||(e.ctrlKey||e.altKey)&&!t)return;let n=e.target.closest?.(`input:not([type="checkbox"], [type="radio"]), select, textarea`);if(e.key===`Escape`){n&&e.target.blur(),nx();return}if(n)return;let r=(e,t=Eb)=>{$[e]=!$[e],lx[e].checked=$[e],sx(),t()};switch(e.key.toLowerCase()){case`/`:e.preventDefault(),Rx.matches||tx(`library`),Rb.focus();break;case`[`:Qb(-1);break;case`]`:Qb(1);break;case`s`:r(`side`);break;case`n`:r(`names`,fb);break;case`t`:{let e=Object.values(yy);$.test=e[(e.indexOf($.test)+1)%e.length];for(let e of mx.querySelectorAll(`input`))e.checked=e.value===$.test;sx(),Eb();break}case`r`:py.position.set(Math.sin(sb)*Math.cos(cb),Math.sin(cb),Math.cos(sb)*Math.cos(cb)),Eb()}});var Rx=matchMedia(`(min-width: 700px)`);Rx.addEventListener(`change`,()=>{nx(),Db?.total&&($.page=Math.floor($.page*(Rx.matches?3:8)/eb()),sx(),Eb())}),Yb();var zx=()=>{dy.setSize(innerWidth,innerHeight,!1),py.aspect=innerWidth/innerHeight,py.updateProjectionMatrix()};zx(),Eb(),addEventListener(`resize`,()=>{zx(),fb(),Db&&!Db.unknown&&Ob(Db)});var Bx=0,Vx=0,Hx=0,Ux=performance.now(),Wx=``;dy.setAnimationLoop(()=>{lb.update();let e=performance.now();e-Ux>=1e3&&(Hx=Vx,Vx=0,Ux=e,Gx());let t=vb.length>0&&!ub;if(!db&&!t)return;db=!1;let n=ub?1.2:e/1e3;for(let e of vb)e(n);let r=$.test===yy.SILHOUETTE;fy.overrideMaterial=r?_y:null;for(let e of yb)e.visible=!r;gy.ink=!r,vy.visible=!r&&!wb,wb&&(wb.visible=!r),Py?.update(py.position.x,py.position.z),dy.info.reset(),gy.render(fy,py),Lx(),Bx+=(performance.now()-e-Bx)*.2,Vx++,window.__drawn=!0});function Gx(){let{calls:e,triangles:t}=dy.info.render,n=`${e} draw calls · ${t.toLocaleString(`en`)} triangles · ${Hx} draws/s · ${Bx.toFixed(1)} ms each`;n!==Wx&&(Dx.textContent=Wx=n)}