import{$ as e,$i as t,$n as n,$t as r,A as i,Ai as a,An as o,At as s,B as c,Bi as l,Bn as u,Bt as d,C as f,Ci as p,Ct as m,D as h,Dt as g,E as _,Ei as v,En as y,Et as b,F as x,Fn as S,Ft as C,Gi as w,Gn as T,Gt as E,H as D,Hi as O,Hn as k,Ht as A,I as j,Ii as ee,In as te,It as M,J as ne,Ji as re,Jn as ie,Jr as ae,Ki as oe,Kt as se,L as N,Ln as ce,Lt as le,M as ue,Mi as de,Mn as fe,Mt as pe,N as me,Ni as he,Nn as ge,Nt as _e,O as ve,Oi as ye,On as be,Ot as P,P as xe,Pi as F,Pn as Se,Pt as Ce,Q as we,Qi as Te,Qn as Ee,Qr as I,Qt as De,R as Oe,Ri as ke,S as Ae,St as je,T as Me,Tn as L,U as Ne,Ui as R,Un as Pe,Ut as z,V as B,Vi as Fe,Vn as V,Vt as H,W as U,Wi as Ie,Wn as Le,Wt as Re,X as ze,Xi as Be,Xn as Ve,Xr as He,Xt as Ue,Y as We,Yi as Ge,Yr as Ke,Yt as qe,Z as Je,Zi as Ye,Zn as Xe,Zr as Ze,Zt as Qe,_ as $e,_i as et,_r as tt,_t as nt,a as rt,aa as it,an as at,ar as ot,at as st,b as ct,bt as lt,c as ut,ca as dt,cn as ft,ct as pt,d as mt,dn as ht,dt as gt,ei as _t,en as vt,er as yt,et as bt,f as xt,fi as St,fn as Ct,fr as wt,ft as Tt,g as Et,gi as Dt,gr as Ot,gt as kt,h as At,hi as jt,hn as Mt,ht as Nt,i as Pt,ia as Ft,ii as It,ir as Lt,it as Rt,j as zt,ji as Bt,jn as Vt,k as Ht,ki as Ut,kt as Wt,l as Gt,ln as Kt,lt as qt,m as Jt,mi as Yt,mn as Xt,mt as Zt,n as Qt,na as $t,nn as en,nr as tn,nt as nn,o as rn,oa as an,oi as on,on as sn,or as cn,ot as ln,pi as un,pn as dn,pt as fn,q as pn,r as mn,rn as hn,rr as gn,rt as _n,s as vn,sa as yn,si as bn,sr as xn,st as Sn,t as Cn,ta as wn,ti as Tn,tn as En,tr as Dn,tt as On,u as kn,ur as An,ut as jn,v as Mn,vi as Nn,vn as Pn,vt as Fn,w as In,wi as Ln,x as Rn,xi as zn,xt as Bn,y as Vn,yn as Hn,yt as Un,z as Wn,zi as Gn,zn as Kn,zt as qn}from"./people-model-BjVzeZaX.js";function Jn(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function Yn(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var W={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},G={common:{diffuse:{value:new M(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Kn},alphaMap:{value:null},alphaMapTransform:{value:new Kn},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Kn}},envmap:{envMap:{value:null},envMapRotation:{value:new Kn},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Kn}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Kn}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Kn},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Kn},normalScale:{value:new O(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Kn},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Kn}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Kn}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Kn}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new M(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new M(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Kn},alphaTest:{value:0},uvTransform:{value:new Kn}},sprite:{diffuse:{value:new M(16777215)},opacity:{value:1},center:{value:new O(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Kn},alphaMap:{value:null},alphaMapTransform:{value:new Kn},alphaTest:{value:0}}},Xn={basic:{uniforms:it([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.fog]),vertexShader:W.meshbasic_vert,fragmentShader:W.meshbasic_frag},lambert:{uniforms:it([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.fog,G.lights,{emissive:{value:new M(0)},envMapIntensity:{value:1}}]),vertexShader:W.meshlambert_vert,fragmentShader:W.meshlambert_frag},phong:{uniforms:it([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.fog,G.lights,{emissive:{value:new M(0)},specular:{value:new M(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:W.meshphong_vert,fragmentShader:W.meshphong_frag},standard:{uniforms:it([G.common,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.roughnessmap,G.metalnessmap,G.fog,G.lights,{emissive:{value:new M(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:W.meshphysical_vert,fragmentShader:W.meshphysical_frag},toon:{uniforms:it([G.common,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.gradientmap,G.fog,G.lights,{emissive:{value:new M(0)}}]),vertexShader:W.meshtoon_vert,fragmentShader:W.meshtoon_frag},matcap:{uniforms:it([G.common,G.bumpmap,G.normalmap,G.displacementmap,G.fog,{matcap:{value:null}}]),vertexShader:W.meshmatcap_vert,fragmentShader:W.meshmatcap_frag},points:{uniforms:it([G.points,G.fog]),vertexShader:W.points_vert,fragmentShader:W.points_frag},dashed:{uniforms:it([G.common,G.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:W.linedashed_vert,fragmentShader:W.linedashed_frag},depth:{uniforms:it([G.common,G.displacementmap]),vertexShader:W.depth_vert,fragmentShader:W.depth_frag},normal:{uniforms:it([G.common,G.bumpmap,G.normalmap,G.displacementmap,{opacity:{value:1}}]),vertexShader:W.meshnormal_vert,fragmentShader:W.meshnormal_frag},sprite:{uniforms:it([G.sprite,G.fog]),vertexShader:W.sprite_vert,fragmentShader:W.sprite_frag},background:{uniforms:{uvTransform:{value:new Kn},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:W.background_vert,fragmentShader:W.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Kn}},vertexShader:W.backgroundCube_vert,fragmentShader:W.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:W.cube_vert,fragmentShader:W.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:W.equirect_vert,fragmentShader:W.equirect_frag},distance:{uniforms:it([G.common,G.displacementmap,{referencePosition:{value:new R},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:W.distance_vert,fragmentShader:W.distance_frag},shadow:{uniforms:it([G.lights,G.fog,{color:{value:new M(0)},opacity:{value:1}}]),vertexShader:W.shadow_vert,fragmentShader:W.shadow_frag}};Xn.physical={uniforms:it([Xn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Kn},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Kn},clearcoatNormalScale:{value:new O(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Kn},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Kn},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Kn},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Kn},sheen:{value:0},sheenColor:{value:new M(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Kn},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Kn},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Kn},transmissionSamplerSize:{value:new O},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Kn},attenuationDistance:{value:0},attenuationColor:{value:new M(0)},specularColor:{value:new M(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Kn},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Kn},anisotropyVector:{value:new O},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Kn}}]),vertexShader:W.meshphysical_vert,fragmentShader:W.meshphysical_frag};var Zn={r:0,b:0,g:0},Qn=new u,$n=new Kn;$n.set(-1,0,0,0,1,0,0,0,1);function er(e,t,n,r,i,a){let o=new M(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new V(new P(1,1,1),new jt({name:`BackgroundCubeMaterial`,uniforms:Ge(Xn.backgroundCube.uniforms),vertexShader:Xn.backgroundCube.vertexShader,fragmentShader:Xn.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(Qn.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply($n),l.material.toneMapped=le.getTransfer(i.colorSpace)!==un,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new V(new xn(2,2),new jt({name:`BackgroundMaterial`,uniforms:Ge(Xn.background.uniforms),vertexShader:Xn.background.vertexShader,fragmentShader:Xn.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=le.getTransfer(i.colorSpace)!==un,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(Zn,$t(e)),n.buffers.color.setClear(Zn.r,Zn.g,Zn.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function tr(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function nr(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s}function rr(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(yn(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),f=n.logarithmicDepthBuffer===!0&&d===!1;n.reversedDepthBuffer===!0&&d===!1&&yn(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&d===!0&&yn(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function ir(e){let t=this,n=null,r=0,i=!1,a=!1,o=new cn,s=new Kn,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var ar=class extends oe{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new A(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new P(5,5,5),i=new jt({name:`CubemapFromEquirect`,uniforms:Ge(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new V(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=Vt),new d(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},or=256,sr=3,cr=20,lr=256,ur=16,dr=3,fr=new R,pr=new M,mr=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new d(1,10,null),this._boxMesh=new V(new P(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=fr}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,f=s.autoClearColor,p=s.autoClearDepth,m=s.autoClearStencil,h=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,h===null&&(e.background=s.getClearColor(pr));let g=new d(n,r,l);return g.position.copy(o),g.update(s,e),s.autoClear=u,s.autoClearColor=f,s.autoClearDepth=p,s.autoClearStencil=m,e.background=h,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=xr(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=br(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(or,t(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?or:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=hr(e,!1,!1),n=Math.log2(e)-sr;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=hr(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=xr()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=br()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=_r(),this._integrationMaterial=vr());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/ur);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-dr)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(lr*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=yr());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function hr(e,t,n){return new ar(e,{minFilter:fe,generateMipmaps:t,type:dn,colorSpace:Se,depthBuffer:n})}function gr(e,t,n){return new jt({name:e,uniforms:t,vertexShader:W.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function _r(){return gr(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${lr}u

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
	`)}function vr(){return gr(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:ur}},`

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
	`)}function yr(){return gr(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${cr}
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
	`)}function br(){return gr(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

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
	`)}function xr(){return gr(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Sr(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n)){let e=t.get(n).texture;return s(e,n.mapping)}{let r=n.image;if(r&&r.height>0){let i=new ar(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new mr(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new mr(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function Cr(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&dt(`WebGLRenderer: `+e+` extension not supported.`),t}}}function wr(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t}function u(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function d(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?de:Bt)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}function f(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&d(e)}else d(e);return a.get(e)}function p(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}return{get:l,update:u,getWireframeAttribute:f,dispose:p}}function Tr(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function Er(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:Te(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function Dr(e,t,n){let r=new WeakMap,i=new Ie;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new E(h,p,m,u);g.type=sn,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new O(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function Or(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var kr={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function Ar(e,t,n,r,i,a){let o=new oe(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),c=null,l=null,u=null,d=new s;d.setAttribute(`position`,new at([-1,3,0,-1,-1,0,3,-1,0],3)),d.setAttribute(`uv`,new at([0,2,0,0,2,0],2));let f=new He({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),p=new V(d,f),m=new gn(-1,1,1,-1,0,1),h=null,g=null,_=!1,v,y=null,b=[],x=!1;this.setSize=function(e,t){o.setSize(e,t),c!==null&&c.setSize(e,t),l!==null&&l.setSize(e,t);for(let n=0;n<b.length;n++){let r=b[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){b=e,x=b.length>0&&b[0].isRenderPass===!0;let t=o.width,n=o.height;b.length>0&&c===null&&(c=new oe(t,n,{type:dn,depthBuffer:!1,stencilBuffer:!1}),l=new oe(t,n,{type:dn,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&b.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&u===null&&(u=new Qe(t,n),a===!0&&(u.format=Ue,u.type=ee)),o.dispose(),o.depthTexture=r?u:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<b.length;e++){let i=b[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(u)}},this.begin=function(e,t){if(_||e.toneMapping===0&&b.length===0)return!1;if(y=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return x===!1&&e.setRenderTarget(o),v=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return x},this.end=function(e,t){e.toneMapping=v,_=!0;let n=o,r=c;for(let i=0;i<b.length;i++){let a=b[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===c?l:c))}if(h!==e.outputColorSpace||g!==e.toneMapping){h=e.outputColorSpace,g=e.toneMapping,f.defines={},le.getTransfer(h)===`srgb`&&(f.defines.SRGB_TRANSFER=``);let t=kr[g];t&&(f.defines[t]=``),f.needsUpdate=!0}f.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(y),e.render(p,m),y=null,_=!1},this.isCompositing=function(){return _},this.dispose=function(){o.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),d.dispose(),f.dispose()}}var jr=new v,Mr=new Qe(1,1),Nr=new H(1),Pr=new E,Fr=new Re,Ir=new A,Lr=[],Rr=[],zr=new Float32Array(16),Br=new Float32Array(9),Vr=new Float32Array(4);function Hr(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=Lr[i];if(a===void 0&&(a=new Float32Array(i),Lr[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function Ur(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function Wr(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function Gr(e,t){let n=Rr[t];n===void 0&&(n=new Int32Array(t),Rr[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function Kr(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function qr(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ur(n,t))return;e.uniform2fv(this.addr,t),Wr(n,t)}}function Jr(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(Ur(n,t))return;e.uniform3fv(this.addr,t),Wr(n,t)}}function Yr(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ur(n,t))return;e.uniform4fv(this.addr,t),Wr(n,t)}}function Xr(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Ur(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),Wr(n,t)}else{if(Ur(n,r))return;Vr.set(r),e.uniformMatrix2fv(this.addr,!1,Vr),Wr(n,r)}}function Zr(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Ur(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),Wr(n,t)}else{if(Ur(n,r))return;Br.set(r),e.uniformMatrix3fv(this.addr,!1,Br),Wr(n,r)}}function Qr(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Ur(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),Wr(n,t)}else{if(Ur(n,r))return;zr.set(r),e.uniformMatrix4fv(this.addr,!1,zr),Wr(n,r)}}function $r(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function ei(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ur(n,t))return;e.uniform2iv(this.addr,t),Wr(n,t)}}function ti(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ur(n,t))return;e.uniform3iv(this.addr,t),Wr(n,t)}}function ni(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ur(n,t))return;e.uniform4iv(this.addr,t),Wr(n,t)}}function ri(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function ii(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ur(n,t))return;e.uniform2uiv(this.addr,t),Wr(n,t)}}function ai(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ur(n,t))return;e.uniform3uiv(this.addr,t),Wr(n,t)}}function oi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ur(n,t))return;e.uniform4uiv(this.addr,t),Wr(n,t)}}function si(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function ci(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_2D_SHADOW?si(Mr):jr,n.setTexture2D(t||a,i)}function li(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||Fr,i)}function ui(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_CUBE_SHADOW?si(Nr):Ir,n.setTextureCube(t||a,i)}function di(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||Pr,i)}function fi(e){switch(e){case 5126:return Kr;case 35664:return qr;case 35665:return Jr;case 35666:return Yr;case 35674:return Xr;case 35675:return Zr;case 35676:return Qr;case 5124:case 35670:return $r;case 35667:case 35671:return ei;case 35668:case 35672:return ti;case 35669:case 35673:return ni;case 5125:return ri;case 36294:return ii;case 36295:return ai;case 36296:return oi;case 35678:case 36198:case 36298:case 36306:case 35682:return ci;case 35679:case 36299:case 36307:return li;case 35680:case 36300:case 36308:case 36293:return ui;case 36289:case 36303:case 36311:case 36292:return di}}function pi(e,t){e.uniform1fv(this.addr,t)}function mi(e,t){let n=Hr(t,this.size,2);e.uniform2fv(this.addr,n)}function hi(e,t){let n=Hr(t,this.size,3);e.uniform3fv(this.addr,n)}function gi(e,t){let n=Hr(t,this.size,4);e.uniform4fv(this.addr,n)}function _i(e,t){let n=Hr(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function vi(e,t){let n=Hr(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function yi(e,t){let n=Hr(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function bi(e,t){e.uniform1iv(this.addr,t)}function xi(e,t){e.uniform2iv(this.addr,t)}function Si(e,t){e.uniform3iv(this.addr,t)}function Ci(e,t){e.uniform4iv(this.addr,t)}function wi(e,t){e.uniform1uiv(this.addr,t)}function Ti(e,t){e.uniform2uiv(this.addr,t)}function Ei(e,t){e.uniform3uiv(this.addr,t)}function Di(e,t){e.uniform4uiv(this.addr,t)}function Oi(e,t,n){let r=this.cache,i=t.length,a=Gr(n,i);Ur(r,a)||(e.uniform1iv(this.addr,a),Wr(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?si(Mr):jr;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function ki(e,t,n){let r=this.cache,i=t.length,a=Gr(n,i);Ur(r,a)||(e.uniform1iv(this.addr,a),Wr(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||Fr,a[e])}function Ai(e,t,n){let r=this.cache,i=t.length,a=Gr(n,i);Ur(r,a)||(e.uniform1iv(this.addr,a),Wr(r,a));let o;o=this.type===e.SAMPLER_CUBE_SHADOW?si(Nr):Ir;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function ji(e,t,n){let r=this.cache,i=t.length,a=Gr(n,i);Ur(r,a)||(e.uniform1iv(this.addr,a),Wr(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||Pr,a[e])}function Mi(e){switch(e){case 5126:return pi;case 35664:return mi;case 35665:return hi;case 35666:return gi;case 35674:return _i;case 35675:return vi;case 35676:return yi;case 5124:case 35670:return bi;case 35667:case 35671:return xi;case 35668:case 35672:return Si;case 35669:case 35673:return Ci;case 5125:return wi;case 36294:return Ti;case 36295:return Ei;case 36296:return Di;case 35678:case 36198:case 36298:case 36306:case 35682:return Oi;case 35679:case 36299:case 36307:return ki;case 35680:case 36300:case 36308:case 36293:return Ai;case 36289:case 36303:case 36311:case 36292:return ji}}var Ni=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=fi(t.type)}},Pi=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Mi(t.type)}},Fi=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},Ii=/(\w+)(\])?(\[|\.)?/g;function Li(e,t){e.seq.push(t),e.map[t.id]=t}function Ri(e,t,n){let r=e.name,i=r.length;for(Ii.lastIndex=0;;){let a=Ii.exec(r),o=Ii.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Li(n,l===void 0?new Ni(s,e,t):new Pi(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new Fi(s),Li(n,e)),n=e}}}var zi=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);Ri(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function Bi(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var Vi=37297,Hi=0;function Ui(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var Wi=new Kn;function Gi(e){le._getMatrix(Wi,le.workingColorSpace,e);let t=`mat3( ${Wi.elements.map(e=>e.toFixed(4))} )`;switch(le.getTransfer(e)){case S:return[t,`LinearTransferOETF`];case un:return[t,`sRGBTransferOETF`];default:return yn(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function Ki(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+Ui(e.getShaderSource(t),r)}return i}function qi(e,t){let n=Gi(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}var Ji={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function Yi(e,t){let n=Ji[t];return n===void 0?(yn(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var Xi=new R;function Zi(){return le.getLuminanceCoefficients(Xi),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${Xi.x.toFixed(4)}, ${Xi.y.toFixed(4)}, ${Xi.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function Qi(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(ta).join(`
`)}function $i(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function ea(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function ta(e){return e!==``}function na(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function ra(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var ia=/^[ \t]*#include +<([\w\d./]+)>/gm;function aa(e){return e.replace(ia,oa)}function oa(e,t){let n=W[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return aa(n)}var sa=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function ca(e){return e.replace(sa,la)}function la(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function ua(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var da={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function fa(e){return da[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var pa={302:`ENVMAP_MODE_REFRACTION`};function ma(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:pa[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var ha={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function ga(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:ha[e.combine]||`ENVMAP_BLENDING_NONE`}function _a(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=fa(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=ma(n),d=ga(n),f=Qi(n),p=$i(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(ta).join(`
`),h.length>0&&(h+=`
`),g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(ta).join(`
`),g.length>0&&(g+=`
`)):(h=[ua(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(ta).join(`
`),g=[ua(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:W.tonemapping_pars_fragment,n.toneMapping===0?``:Yi(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,W.colorspace_pars_fragment,qi(`linearToOutputTexel`,n.outputColorSpace),Zi(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(ta).join(`
`)),o=aa(o),o=na(o,n),o=ra(o,n),s=aa(s),s=na(s,n),s=ra(s,n),o=ca(o),s=ca(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=Bi(i,i.VERTEX_SHADER,v),x=Bi(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=Ki(i,b,`vertex`),n=Ki(i,x,`fragment`);Te(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):yn(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new zi(i,m),w=ea(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,Vi)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=Hi++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var va=0,ya=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new ba(e),t.set(e,n)),n}},ba=class{constructor(e){this.id=va++,this.code=e,this.usedTimes=0}};function xa(e){return e===1030||e===37490||e===36285}function Sa(e,t,n,r,i,a){let o=new y,s=new ya,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(i,o,l,u,m,h){let g=u.fog,_=m.geometry,v=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,b=t.get(i.envMap||v,y),x=f[i.type],S=r.precision;i.precision!==null&&(S=r.getMaxPrecision(i.precision),S!==i.precision&&yn(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,S,`instead.`));let C=_.morphAttributes.position||_.morphAttributes.normal||_.morphAttributes.color,w=C===void 0?0:C.length,T=0;_.morphAttributes.position!==void 0&&(T=1),_.morphAttributes.normal!==void 0&&(T=2),_.morphAttributes.color!==void 0&&(T=3);let E,D,O,k;if(x){let e=Xn[x];E=e.vertexShader,D=e.fragmentShader}else{E=i.vertexShader,D=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),O=e.id,k=t.id}let A=e.getRenderTarget(),j=e.state.buffers.depth.getReversed(),ee=m.isInstancedMesh===!0,te=m.isBatchedMesh===!0,M=!!i.map,ne=!!i.matcap,re=!!b,ie=re&&b.isPMREMTexture===!0,ae=!!i.aoMap,oe=!!i.lightMap,se=!!i.bumpMap&&i.wireframe===!1,N=!!i.normalMap,ce=!!i.displacementMap,ue=!!i.emissiveMap,de=!!i.metalnessMap,fe=!!i.roughnessMap,pe=i.anisotropy>0,me=i.clearcoat>0,he=i.diffuseRoughness>0,ge=i.dispersion>0,_e=i.retroreflectivity>0,ve=i.iridescence>0,ye=i.sheen>0,be=i.transmission>0,P=pe&&!!i.anisotropyMap,xe=me&&!!i.clearcoatMap,F=me&&!!i.clearcoatNormalMap,Se=me&&!!i.clearcoatRoughnessMap,Ce=he&&!!i.diffuseRoughnessMap,we=ve&&!!i.iridescenceMap,Te=ve&&!!i.iridescenceThicknessMap,Ee=ye&&!!i.sheenColorMap,I=ye&&!!i.sheenRoughnessMap,De=!!i.specularMap,Oe=!!i.specularColorMap,ke=!!i.specularIntensityMap,Ae=be&&!!i.transmissionMap,je=be&&!!i.thicknessMap,Me=!!i.gradientMap,L=!!i.alphaMap,Ne=i.alphaTest>0,R=!!i.alphaHash,Pe=!!i.extensions,z=0;i.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(z=e.toneMapping);let B=ie?b.isCompressedCubeTexture?b.image[0].mipmaps:b.mipmaps:null,Fe={shaderID:x,shaderType:i.type,shaderName:i.name,vertexShader:E,fragmentShader:D,defines:i.defines,customVertexShaderID:O,customFragmentShaderID:k,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:S,batching:te,batchingColor:te&&m._colorsTexture!==null,instancing:ee,instancingColor:ee&&m.instanceColor!==null,instancingMorph:ee&&m.morphTexture!==null,outputColorSpace:A===null?e.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:le.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:M,matcap:ne,envMap:re,envMapMode:re&&b.mapping,envMapPMREM:ie,envMapMaxLod:ie?B.length-1:null,envMapSize:ie?B[0].width:null,aoMap:ae,lightMap:oe,bumpMap:se,normalMap:N,displacementMap:ce,emissiveMap:ue,normalMapObjectSpace:N&&i.normalMapType===1,normalMapTangentSpace:N&&i.normalMapType===0,packedNormalMap:N&&i.normalMapType===0&&xa(i.normalMap.format),metalnessMap:de,roughnessMap:fe,anisotropy:pe,anisotropyMap:P,clearcoat:me,clearcoatMap:xe,clearcoatNormalMap:F,clearcoatRoughnessMap:Se,diffuseRoughness:he,diffuseRoughnessMap:Ce,dispersion:ge,retroreflection:_e,iridescence:ve,iridescenceMap:we,iridescenceThicknessMap:Te,sheen:ye,sheenColorMap:Ee,sheenRoughnessMap:I,specularMap:De,specularColorMap:Oe,specularIntensityMap:ke,transmission:be,transmissionMap:Ae,thicknessMap:je,gradientMap:Me,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:L,alphaTest:Ne,alphaHash:R,combine:i.combine,mapUv:M&&p(i.map.channel),aoMapUv:ae&&p(i.aoMap.channel),lightMapUv:oe&&p(i.lightMap.channel),bumpMapUv:se&&p(i.bumpMap.channel),normalMapUv:N&&p(i.normalMap.channel),displacementMapUv:ce&&p(i.displacementMap.channel),emissiveMapUv:ue&&p(i.emissiveMap.channel),metalnessMapUv:de&&p(i.metalnessMap.channel),roughnessMapUv:fe&&p(i.roughnessMap.channel),anisotropyMapUv:P&&p(i.anisotropyMap.channel),clearcoatMapUv:xe&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:F&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Se&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Ce&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:we&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Te&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:Ee&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:I&&p(i.sheenRoughnessMap.channel),specularMapUv:De&&p(i.specularMap.channel),specularColorMapUv:Oe&&p(i.specularColorMap.channel),specularIntensityMapUv:ke&&p(i.specularIntensityMap.channel),transmissionMapUv:Ae&&p(i.transmissionMap.channel),thicknessMapUv:je&&p(i.thicknessMap.channel),alphaMapUv:L&&p(i.alphaMap.channel),vertexTangents:!!_.attributes.tangent&&(N||pe),vertexNormals:!!_.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!_.attributes.color&&_.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!_.attributes.uv&&(M||L),fog:!!g,useFog:i.fog===!0,fogExp2:!!g&&g.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||_.attributes.normal===void 0&&N===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:j,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:_.attributes.position!==void 0,morphTargets:_.morphAttributes.position!==void 0,morphNormals:_.morphAttributes.normal!==void 0,morphColors:_.morphAttributes.color!==void 0,morphTargetsCount:w,morphTextureStride:T,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:z,decodeVideoTexture:M&&i.map.isVideoTexture===!0&&le.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:ue&&i.emissiveMap.isVideoTexture===!0&&le.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Pe&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Pe&&i.extensions.multiDraw===!0||te)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Fe.vertexUv1s=c.has(1),Fe.vertexUv2s=c.has(2),Fe.vertexUv3s=c.has(3),c.clear(),Fe}function h(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(g(n,t),_(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function g(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function _(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function v(e){let t=f[e.type],n;if(t){let e=Xn[t];n=he.clone(e.uniforms)}else n=e.uniforms;return n}function b(t,n){let r=u.get(n);return r===void 0?(r=new _a(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function x(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function S(e){s.remove(e)}function C(){s.dispose()}return{getParameters:m,getProgramCacheKey:h,getUniforms:v,acquireProgram:b,releaseProgram:x,releaseShaderCache:S,programs:l,dispose:C}}function Ca(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function wa(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Ta(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Ea(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||wa),r.length>1&&r.sort(t||Ta),i.length>1&&i.sort(t||Ta)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function Da(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new Ea,e.set(t,[i])):n>=r.length?(i=new Ea,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function Oa(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new R,color:new M};break;case`SpotLight`:n={position:new R,direction:new R,color:new M,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new R,color:new M,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new R,skyColor:new M,groundColor:new M};break;case`RectAreaLight`:n={color:new M,position:new R,halfWidth:new R,halfHeight:new R}}return e[t.id]=n,n}}}function ka(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new O};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new O};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new O,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var Aa=0;function ja(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function Ma(e){let t=new Oa,n=ka(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new R);let i=new R,a=new u,o=new u;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(ja);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=G.LTC_FLOAT_1,r.rectAreaLTC2=G.LTC_FLOAT_2):(r.rectAreaLTC1=G.LTC_HALF_1,r.rectAreaLTC2=G.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=Aa++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function Na(e){let t=new Ma(e),n=[],r=[],i=[];function a(e){u.camera=e,n.length=0,r.length=0,i.length=0}function o(e){e.isLightProbeGrid?i.push(e):n.push(e)}function s(e){r.push(e)}function c(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)}function l(e){t.setupView(n,e)}let u={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:u,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:s}}function Pa(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new Na(e),t.set(n,[a])):r>=i.length?(a=new Na(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var Fa=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Ia=`uniform sampler2D shadow_pass;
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
}`,La=[new R(1,0,0),new R(-1,0,0),new R(0,1,0),new R(0,-1,0),new R(0,0,1),new R(0,0,-1)],Ra=[new R(0,-1,0),new R(0,-1,0),new R(0,0,1),new R(0,0,-1),new R(0,-1,0),new R(0,-1,0)],za=new u,Ba=new R,Va=new R;function Ha(e,t,r){let i=new ft,a=new O,o=new O,c=new Ie,l=new Pe,u=new Le,d={},f=r.maxTextureSize,p={0:1,1:0,2:2},m=new jt({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new O},radius:{value:4}},vertexShader:Fa,fragmentShader:Ia}),h=m.clone();h.defines.HORIZONTAL_PASS=1;let g=new s;g.setAttribute(`position`,new Wt(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new V(g,m),v=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let y=this.type;this.render=function(t,r,s){if(v.enabled===!1||v.autoUpdate===!1&&v.needsUpdate===!1||t.length===0)return;this.type===2&&(yn(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let l=e.getRenderTarget(),u=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),p=e.state;p.setBlending(0),p.buffers.depth.getReversed()===!0?p.buffers.color.setClear(0,0,0,0):p.buffers.color.setClear(1,1,1,1),p.buffers.depth.setTest(!0),p.setScissorTest(!1);let m=y!==this.type;m&&r.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let l=0,u=t.length;l<u;l++){let u=t[l],d=u.shadow;if(d===void 0){yn(`WebGLShadowMap:`,u,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;a.copy(d.mapSize);let h=d.getFrameExtents();a.multiply(h),o.copy(d.mapSize),(a.x>f||a.y>f)&&(a.x>f&&(o.x=Math.floor(f/h.x),a.x=o.x*h.x,d.mapSize.x=o.x),a.y>f&&(o.y=Math.floor(f/h.y),a.y=o.y*h.y,d.mapSize.y=o.y));let g=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=g,d.map===null||m===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(u.isPointLight){yn(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new oe(a.x,a.y,{format:ae,type:dn,minFilter:Vt,magFilter:Vt,generateMipmaps:!1}),d.map.texture.name=u.name+`.shadowMap`,d.map.depthTexture=new Qe(a.x,a.y,sn),d.map.depthTexture.name=u.name+`.shadowMapDepth`,d.map.depthTexture.format=qe,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=n,d.map.depthTexture.magFilter=n}else u.isPointLight?(d.map=new ar(a.x),d.map.depthTexture=new H(a.x,ke)):(d.map=new oe(a.x,a.y),d.map.depthTexture=new Qe(a.x,a.y,ke)),d.map.depthTexture.name=u.name+`.shadowMap`,d.map.depthTexture.format=qe,this.type===1?(d.map.depthTexture.compareFunction=g?518:515,d.map.depthTexture.minFilter=Vt,d.map.depthTexture.magFilter=Vt):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=n,d.map.depthTexture.magFilter=n);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==a.x||d.map.height!==a.y)&&d.map.setSize(a.x,a.y);let _=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();u.isPointLight!==!0&&d.updateMatrices(u,s);let v=d.camera.layers.mask&4294967294?d.camera.layers:s.layers;for(let t=0;t<_;t++){let n=d.getCamera(t);if(u.isPointLight){let e=d.camera,n=d.matrix,r=u.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),Ba.setFromMatrixPosition(u.matrixWorld),e.position.copy(Ba),Va.copy(e.position),Va.add(La[t]),e.up.copy(Ra[t]),e.lookAt(Va),e.updateMatrixWorld(),n.makeTranslation(-Ba.x,-Ba.y,-Ba.z),za.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(za,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);c.set(o.x*n.x,o.y*n.y,o.x*n.z,o.y*n.w),p.viewport(c)}i=d.getFrustum(t),S(r,s,n,u,v,this.type)}d.isPointLightShadow!==!0&&this.type===3&&b(d,s),d.needsUpdate=!1}y=this.type,v.needsUpdate=!1,e.setRenderTarget(l,u,d)};function b(n,r){let i=t.update(_);m.defines.VSM_SAMPLES!==n.blurSamples&&(m.defines.VSM_SAMPLES=n.blurSamples,h.defines.VSM_SAMPLES=n.blurSamples,m.needsUpdate=!0,h.needsUpdate=!0),n.mapPass===null?n.mapPass=new oe(a.x,a.y,{format:ae,type:dn}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),m.uniforms.shadow_pass.value=n.map.depthTexture,m.uniforms.resolution.value.set(n.map.width,n.map.height),m.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,i,m,_,null),h.uniforms.shadow_pass.value=n.mapPass.texture,h.uniforms.resolution.value.set(n.map.width,n.map.height),h.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,i,h,_,null)}function x(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?u:l,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=d[e];r===void 0&&(r={},d[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,C)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?p[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function S(n,r,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(i))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let i=t.update(n),s=n.material;if(Array.isArray(s)){let t=i.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=x(n,d,o,c);n.onBeforeShadow(e,n,r,a,i,t,u),e.renderBufferDirect(a,null,i,t,n,u),n.onAfterShadow(e,n,r,a,i,t,u)}}}else if(s.visible){let t=x(n,s,o,c);n.onBeforeShadow(e,n,r,a,i,t,null),e.renderBufferDirect(a,null,i,t,n,null),n.onAfterShadow(e,n,r,a,i,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)S(l[e],r,a,o,s,c)}function C(e){e.target.removeEventListener(`dispose`,C);for(let t in d){let n=d[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function Ua(e,t){function n(){let t=!1,n=new Ie,r=null,i=new Ie(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?de(e.DEPTH_TEST):fe(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=on[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?de(e.STENCIL_TEST):fe(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c={},l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new M(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,ee=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),te=!1,ne=0,re=e.getParameter(e.VERSION);re.indexOf(`WebGL`)===-1?re.indexOf(`OpenGL ES`)!==-1&&(ne=parseFloat(/^OpenGL ES (\d)/.exec(re)[1]),te=ne>=2):(ne=parseFloat(/^WebGL (\d)/.exec(re)[1]),te=ne>=1);let ie=null,ae={},oe=e.getParameter(e.SCISSOR_BOX),se=e.getParameter(e.VIEWPORT),N=new Ie().fromArray(oe),ce=new Ie().fromArray(se);function le(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let ue={};ue[e.TEXTURE_2D]=le(e.TEXTURE_2D,e.TEXTURE_2D,1),ue[e.TEXTURE_CUBE_MAP]=le(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ue[e.TEXTURE_2D_ARRAY]=le(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ue[e.TEXTURE_3D]=le(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),de(e.DEPTH_TEST),o.setFunc(3),be(!1),P(1),de(e.CULL_FACE),ve(0);function de(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function fe(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function pe(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function me(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function he(t){return h!==t&&(e.useProgram(t),h=t,!0)}let ge={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};ge[103]=e.MIN,ge[104]=e.MAX;let _e={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function ve(t,n,r,i,a,o,s,c,l,u){if(t===0)g===!0&&(fe(e.BLEND),g=!1);else if(g===!1&&(de(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:Te(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:Te(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:Te(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:Te(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}}else a||=n,o||=r,s||=i,(n!==v||a!==x)&&(e.blendEquationSeparate(ge[n],ge[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(_e[r],_e[i],_e[o],_e[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function ye(t,n){t.side===2?fe(e.CULL_FACE):de(e.CULL_FACE);let r=t.side===1;n&&(r=!r),be(r),t.blending===1&&t.transparent===!1?ve(0):ve(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),F(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?de(e.SAMPLE_ALPHA_TO_COVERAGE):fe(e.SAMPLE_ALPHA_TO_COVERAGE)}function be(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function P(t){t===0?fe(e.CULL_FACE):(de(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function xe(t){t!==k&&(te&&e.lineWidth(t),k=t)}function F(t,n,r){t?(de(e.POLYGON_OFFSET_FILL),(A!==n||j!==r)&&(A=n,j=r,o.getReversed()&&(n=-n,r=-r),e.polygonOffset(n,r))):fe(e.POLYGON_OFFSET_FILL)}function Se(t){t?de(e.SCISSOR_TEST):fe(e.SCISSOR_TEST)}function Ce(t){t===void 0&&(t=e.TEXTURE0+ee-1),ie!==t&&(e.activeTexture(t),ie=t)}function we(t,n,r){r===void 0&&(r=ie===null?e.TEXTURE0+ee-1:ie);let i=ae[r];i===void 0&&(i={type:void 0,texture:void 0},ae[r]=i),(i.type!==t||i.texture!==n)&&(ie!==r&&(e.activeTexture(r),ie=r),e.bindTexture(t,n||ue[t]),i.type=t,i.texture=n)}function Ee(){let t=ae[ie];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function I(){try{e.compressedTexImage2D(...arguments)}catch(e){Te(`WebGLState:`,e)}}function De(){try{e.compressedTexImage3D(...arguments)}catch(e){Te(`WebGLState:`,e)}}function Oe(){try{e.texSubImage2D(...arguments)}catch(e){Te(`WebGLState:`,e)}}function ke(){try{e.texSubImage3D(...arguments)}catch(e){Te(`WebGLState:`,e)}}function Ae(){try{e.compressedTexSubImage2D(...arguments)}catch(e){Te(`WebGLState:`,e)}}function je(){try{e.compressedTexSubImage3D(...arguments)}catch(e){Te(`WebGLState:`,e)}}function Me(){try{e.texStorage2D(...arguments)}catch(e){Te(`WebGLState:`,e)}}function L(){try{e.texStorage3D(...arguments)}catch(e){Te(`WebGLState:`,e)}}function Ne(){try{e.texImage2D(...arguments)}catch(e){Te(`WebGLState:`,e)}}function R(){try{e.texImage3D(...arguments)}catch(e){Te(`WebGLState:`,e)}}function Pe(t){return d[t]===void 0?e.getParameter(t):d[t]}function z(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function B(t){N.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),N.copy(t))}function Fe(t){ce.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ce.copy(t))}function V(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))}function H(t,n,r){let i=l.get(n).get(t);c[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),c[i]=r)}function U(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},ie=null,ae={},f={},c={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new M(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,N.set(0,0,e.canvas.width,e.canvas.height),ce.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:de,disable:fe,bindFramebuffer:pe,drawBuffers:me,useProgram:he,setBlending:ve,setMaterial:ye,setFlipSided:be,setCullFace:P,setLineWidth:xe,setPolygonOffset:F,setScissorTest:Se,activeTexture:Ce,bindTexture:we,unbindTexture:Ee,compressedTexImage2D:I,compressedTexImage3D:De,texImage2D:Ne,texImage3D:R,pixelStorei:z,getParameter:Pe,updateUBOMapping:V,uniformBlockBinding:H,texStorage2D:Me,texStorage3D:L,texSubImage2D:Oe,texSubImage3D:ke,compressedTexSubImage2D:Ae,compressedTexSubImage3D:je,scissor:B,viewport:Fe,reset:U}}function Wa(e,t,r,i,a,o,s){let c=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,l=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),u=new O,d=new WeakMap,f=new Set,p,m=new WeakMap,h=new Set,g=new FinalizationRegistry(e=>h.delete(e)),_=!1;try{_=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function v(e,t){return _?new OffscreenCanvas(e,t):Ye(`canvas`)}function y(e,t,n){let r=1,i=Fe(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);p===void 0&&(p=v(n,a));let o=t?v(n,a):p;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),yn(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&yn(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function b(e){return e.generateMipmaps}function x(t){e.generateMipmap(t)}function w(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function T(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];yn(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||yn(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?S:le.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function E(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,yn(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function D(e,t){return b(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function k(e){let t=new WeakRef(e);i.get(e).__ref=t,h.add(t),g.register(e,t,t)}function A(e){let t=i.get(e).__ref;t!==void 0&&(h.delete(t),g.unregister(t))}function j(e){te(e.target)}function ee(e){M(e.target)}function te(e){e.removeEventListener(`dispose`,j),A(e),re(e),e.isVideoTexture&&d.delete(e),e.isHTMLTexture&&f.delete(e)}function M(e){e.removeEventListener(`dispose`,ee),A(e),ae(e)}function ne(){for(let e of h){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?M(t):te(t))}h.clear(),f.clear()}function re(e){let t=i.get(e);if(t.__webglInit===void 0)return;let n=e.source,r=m.get(n);if(r){let i=r[t.__cacheKey];i.usedTimes--,i.usedTimes===0&&ie(e),Object.keys(r).length===0&&m.delete(n)}i.remove(e)}function ie(t){let n=i.get(t);e.deleteTexture(n.__webglTexture);let r=t.source,a=m.get(r);delete a[n.__cacheKey],s.memory.textures--}function ae(t){let n=i.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let r=t.depthTexture;if(r&&r.renderTarget===t&&te(r),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=i.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),s.memory.textures--),i.remove(a[t])}i.remove(t)}let oe=0;function se(){oe=0}function N(){return oe}function ce(e){oe=e}function ue(){let e=oe;return e>=a.maxTextures&&yn(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+a.maxTextures),oe+=1,e}function de(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function pe(t,n){let a=i.get(t);if(t.isVideoTexture&&z(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)yn(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)yn(`WebGLRenderer: Texture marked for update but image is incomplete`);else{Ce(a,t,n);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);r.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+n)}function me(t,n){let a=i.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?Ce(a,t,n):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),r.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+n))}function he(t,n){let a=i.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?Ce(a,t,n):r.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+n)}function _e(t,n){let a=i.get(t);t.version>0&&a.__version!==t.version?we(a,t,n):r.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+n)}let ve={[It]:e.REPEAT,[C]:e.CLAMP_TO_EDGE,[Ee]:e.MIRRORED_REPEAT},ye={[n]:e.NEAREST,[Dn]:e.NEAREST_MIPMAP_NEAREST,[yt]:e.NEAREST_MIPMAP_LINEAR,[Vt]:e.LINEAR,[ge]:e.LINEAR_MIPMAP_NEAREST,[fe]:e.LINEAR_MIPMAP_LINEAR},be={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function P(n,r){if(r.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(r.magFilter===1006||r.magFilter===1007||r.magFilter===1005||r.magFilter===1008||r.minFilter===1006||r.minFilter===1007||r.minFilter===1005||r.minFilter===1008)&&yn(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,ve[r.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,ve[r.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,ve[r.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,ye[r.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,ye[r.minFilter]),r.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,be[r.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(r.magFilter===1003||r.minFilter!==1005&&r.minFilter!==1008||r.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(r.anisotropy>1||i.get(r).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(r.anisotropy,a.getMaxAnisotropy())),i.get(r).__currentAnisotropy=r.anisotropy}}}function xe(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,j),k(n));let i=n.source,a=m.get(i);a===void 0&&(a={},m.set(i,a));let o=de(n);if(o!==t.__cacheKey){a[o]===void 0&&(a[o]={texture:e.createTexture(),usedTimes:0},s.memory.textures++,r=!0),a[o].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&ie(n)),t.__cacheKey=o,t.__webglTexture=a[o].texture}return r}function F(e,t,n){return Math.floor(Math.floor(e/n)/t)}function Se(t,n,i,a){let o=t.updateRanges;if(o.length===0)r.texSubImage2D(e.TEXTURE_2D,0,0,0,n.width,n.height,i,a,n.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],r=o[e],i=t.start+t.count,a=F(r.start,n.width,4),c=F(t.start,n.width,4);r.start<=i+1&&a===c&&F(r.start+r.count-1,n.width,4)===a?t.count=Math.max(t.count,r.start+r.count-t.start):(++s,o[s]=r)}o.length=s+1;let c=r.getParameter(e.UNPACK_ROW_LENGTH),l=r.getParameter(e.UNPACK_SKIP_PIXELS),u=r.getParameter(e.UNPACK_SKIP_ROWS);r.pixelStorei(e.UNPACK_ROW_LENGTH,n.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%n.width,d=Math.floor(c/n.width),f=l;r.pixelStorei(e.UNPACK_SKIP_PIXELS,u),r.pixelStorei(e.UNPACK_SKIP_ROWS,d),r.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,n.data)}t.clearUpdateRanges(),r.pixelStorei(e.UNPACK_ROW_LENGTH,c),r.pixelStorei(e.UNPACK_SKIP_PIXELS,l),r.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function Ce(t,n,s){let c=e.TEXTURE_2D;(n.isDataArrayTexture||n.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),n.isData3DTexture&&(c=e.TEXTURE_3D);let l=xe(t,n),u=n.source;r.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let d=i.get(u);if(u.version!==d.__version||l===!0){if(r.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&n.image instanceof ImageBitmap)){let t=le.getPrimaries(le.workingColorSpace),i=n.colorSpace===``?null:le.getPrimaries(n.colorSpace),a=n.colorSpace===``||t===i?e.NONE:e.BROWSER_DEFAULT_WEBGL;r.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,n.flipY),r.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,n.premultiplyAlpha),r.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,a)}r.pixelStorei(e.UNPACK_ALIGNMENT,n.unpackAlignment);let t=y(n.image,!1,a.maxTextureSize);t=B(n,t);let i=o.convert(n.format,n.colorSpace),p=o.convert(n.type),m=T(n.internalFormat,i,p,n.normalized,n.colorSpace,n.isVideoTexture);P(c,n);let h,g=n.mipmaps,_=n.isVideoTexture!==!0,v=d.__version===void 0||l===!0,S=u.dataReady,C=D(n,t);if(n.isDepthTexture)m=E(n.format===Ue,n.type),v&&(_?r.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):r.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,i,p,null));else if(n.isDataTexture){if(g.length>0){_&&v&&r.texStorage2D(e.TEXTURE_2D,C,m,g[0].width,g[0].height);for(let t=0,n=g.length;t<n;t++)h=g[t],_?S&&r.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,i,p,h.data):r.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,i,p,h.data);n.generateMipmaps=!1}else _?(v&&r.texStorage2D(e.TEXTURE_2D,C,m,t.width,t.height),S&&Se(n,t,i,p)):r.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,i,p,t.data)}else if(n.isCompressedTexture){if(n.isCompressedArrayTexture){_&&v&&r.texStorage3D(e.TEXTURE_2D_ARRAY,C,m,g[0].width,g[0].height,t.depth);for(let a=0,o=g.length;a<o;a++)if(h=g[a],n.format!==1023){if(i!==null){if(_){if(S){if(n.layerUpdates.size>0){let t=wn(h.width,h.height,n.format,n.type);for(let o of n.layerUpdates){let n=h.data.subarray(o*t/h.data.BYTES_PER_ELEMENT,(o+1)*t/h.data.BYTES_PER_ELEMENT);r.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,a,0,0,o,h.width,h.height,1,i,n)}}else r.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,a,0,0,0,h.width,h.height,t.depth,i,h.data)}}else r.compressedTexImage3D(e.TEXTURE_2D_ARRAY,a,m,h.width,h.height,t.depth,0,h.data,0,0)}else yn(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?S&&r.texSubImage3D(e.TEXTURE_2D_ARRAY,a,0,0,0,h.width,h.height,t.depth,i,p,h.data):r.texImage3D(e.TEXTURE_2D_ARRAY,a,m,h.width,h.height,t.depth,0,i,p,h.data);n.layerUpdates.size>0&&n.clearLayerUpdates()}else{_&&v&&r.texStorage2D(e.TEXTURE_2D,C,m,g[0].width,g[0].height);for(let t=0,a=g.length;t<a;t++)h=g[t],n.format===1023?_?S&&r.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,i,p,h.data):r.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,i,p,h.data):i===null?yn(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?S&&r.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,i,h.data):r.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(n.isDataArrayTexture){if(_){if(v&&r.texStorage3D(e.TEXTURE_2D_ARRAY,C,m,t.width,t.height,t.depth),S){if(n.layerUpdates.size>0){let a=wn(t.width,t.height,n.format,n.type);for(let o of n.layerUpdates){let n=t.data.subarray(o*a/t.data.BYTES_PER_ELEMENT,(o+1)*a/t.data.BYTES_PER_ELEMENT);r.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,o,t.width,t.height,1,i,p,n)}n.clearLayerUpdates()}else r.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,i,p,t.data)}}else r.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,i,p,t.data)}else if(n.isData3DTexture)_?(v&&r.texStorage3D(e.TEXTURE_3D,C,m,t.width,t.height,t.depth),S&&r.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,i,p,t.data)):r.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,i,p,t.data);else if(n.isFramebufferTexture){if(v){if(_)r.texStorage2D(e.TEXTURE_2D,C,m,t.width,t.height);else{let n=t.width,a=t.height;for(let t=0;t<C;t++)r.texImage2D(e.TEXTURE_2D,t,m,n,a,0,i,p,null),n>>=1,a>>=1}}}else if(n.isHTMLTexture){if(`texElementImage2D`in e){let r=e.canvas;if(r.hasAttribute(`layoutsubtree`)||r.setAttribute(`layoutsubtree`,`true`),t.parentNode!==r){r.appendChild(t),f.add(n),r.onpaint=e=>{let t=e.changedElements;for(let e of f)t.includes(e.image)&&(e.needsUpdate=!0)},r.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&v){let t=Fe(g[0]);r.texStorage2D(e.TEXTURE_2D,C,m,t.width,t.height)}for(let t=0,n=g.length;t<n;t++)h=g[t],_?S&&r.texSubImage2D(e.TEXTURE_2D,t,0,0,i,p,h):r.texImage2D(e.TEXTURE_2D,t,m,i,p,h);n.generateMipmaps=!1}else if(_){if(v){let n=Fe(t);r.texStorage2D(e.TEXTURE_2D,C,m,n.width,n.height)}S&&r.texSubImage2D(e.TEXTURE_2D,0,0,0,i,p,t)}else r.texImage2D(e.TEXTURE_2D,0,m,i,p,t);b(n)&&n.mipmapsAutoUpdate===!0&&x(c),d.__version=u.version,n.onUpdate&&n.onUpdate(n)}t.__version=n.version}function we(t,n,s){if(n.image.length!==6)return;let c=xe(t,n),l=n.source;r.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=i.get(l);if(l.version!==u.__version||c===!0){r.activeTexture(e.TEXTURE0+s);let t=le.getPrimaries(le.workingColorSpace),i=n.colorSpace===``?null:le.getPrimaries(n.colorSpace),d=n.colorSpace===``||t===i?e.NONE:e.BROWSER_DEFAULT_WEBGL;r.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,n.flipY),r.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,n.premultiplyAlpha),r.pixelStorei(e.UNPACK_ALIGNMENT,n.unpackAlignment),r.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=n.isCompressedTexture||n.image[0].isCompressedTexture,p=n.image[0]&&n.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=y(n.image[e],!0,a.maxCubemapSize):m[e]=p?n.image[e].image:n.image[e],m[e]=B(n,m[e]);let h=m[0],g=o.convert(n.format,n.colorSpace),_=o.convert(n.type),v=T(n.internalFormat,g,_,n.normalized,n.colorSpace),S=n.isVideoTexture!==!0,C=u.__version===void 0||c===!0,w=l.dataReady,O=D(n,h);P(e.TEXTURE_CUBE_MAP,n);let k;if(n.isDepthTexture){if(v=E(n.format===Ue,n.type),C){if(S)r.texStorage2D(e.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let t=0;t<6;t++)r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,h.width,h.height,0,g,_,null)}}else if(f){S&&C&&r.texStorage2D(e.TEXTURE_CUBE_MAP,O,v,h.width,h.height);for(let t=0;t<6;t++){k=m[t].mipmaps;for(let i=0;i<k.length;i++){let a=k[i];n.format===1023?S?w&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,i,0,0,a.width,a.height,g,_,a.data):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,i,v,a.width,a.height,0,g,_,a.data):g===null?yn(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):S?w&&r.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,i,0,0,a.width,a.height,g,a.data):r.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,i,v,a.width,a.height,0,a.data)}}}else{if(k=n.mipmaps,S&&C){k.length>0&&O++;let t=Fe(m[0]);r.texStorage2D(e.TEXTURE_CUBE_MAP,O,v,t.width,t.height)}for(let t=0;t<6;t++)if(p){S?w&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,m[t].width,m[t].height,0,g,_,m[t].data);for(let n=0;n<k.length;n++){let i=k[n].image[t].image;S?w&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,0,0,i.width,i.height,g,_,i.data):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,v,i.width,i.height,0,g,_,i.data)}}else{S?w&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,g,_,m[t]);for(let n=0;n<k.length;n++){let i=k[n];S?w&&r.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,0,0,g,_,i.image[t]):r.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,v,g,_,i.image[t])}}}b(n)&&n.mipmapsAutoUpdate===!0&&x(e.TEXTURE_CUBE_MAP),u.__version=l.version,n.onUpdate&&n.onUpdate(n)}t.__version=n.version}function I(t,n,a,s,l,u){let d=o.convert(a.format,a.colorSpace),f=o.convert(a.type),p=T(a.internalFormat,d,f,a.normalized,a.colorSpace),m=i.get(n),h=i.get(a);if(h.__renderTarget=n,!m.__hasExternalTextures){let t=Math.max(1,n.width>>u),i=Math.max(1,n.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?r.texImage3D(l,u,p,t,i,n.depth,0,d,f,null):r.texImage2D(l,u,p,t,i,0,d,f,null)}r.bindFramebuffer(e.FRAMEBUFFER,t),Pe(n)?c.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,s,l,h.__webglTexture,0,R(n)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,s,l,h.__webglTexture,u),r.bindFramebuffer(e.FRAMEBUFFER,null)}function De(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=E(n.stencilBuffer,a),s=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;Pe(n)?c.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,R(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,R(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,s,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let a=t[i],s=o.convert(a.format,a.colorSpace),l=o.convert(a.type),u=T(a.internalFormat,s,l,a.normalized,a.colorSpace);Pe(n)?c.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,R(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,R(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function Oe(t,n,a){let o=n.isWebGLCubeRenderTarget===!0;if(r.bindFramebuffer(e.FRAMEBUFFER,t),!(n.depthTexture&&n.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let s=i.get(n.depthTexture);s.__renderTarget=n;let l=o?n.depthTexture.image[0]:n.depthTexture.image;s.__webglTexture&&l.width===n.width&&l.height===n.height||(l.width=n.width,l.height=n.height,n.depthTexture.needsUpdate=!0),o?_e(n.depthTexture,0):pe(n.depthTexture,0);let u=s.__webglTexture,d=R(n),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=n.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(n.depthTexture.format===1026)Pe(n)?c.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(n.depthTexture.format===1027)Pe(n)?c.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function ke(t){let n=i.get(t),a=t.isWebGLCubeRenderTarget===!0;if(n.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(n.__depthDisposeCallback&&n.__depthDisposeCallback(),e){let t=()=>{delete n.__boundDepthTexture,delete n.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),n.__depthDisposeCallback=t}n.__boundDepthTexture=e}if(t.depthTexture&&!n.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)Oe(n.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?Oe(n.__webglFramebuffer[0],t,0):Oe(n.__webglFramebuffer,t,0)}else if(a){n.__webglDepthbuffer=[];for(let i=0;i<6;i++)if(r.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer[i]),n.__webglDepthbuffer[i]===void 0)n.__webglDepthbuffer[i]=e.createRenderbuffer(),De(n.__webglDepthbuffer[i],t,!1);else{let r=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=n.__webglDepthbuffer[i];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,r,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?r.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer[0]):r.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer),n.__webglDepthbuffer===void 0)n.__webglDepthbuffer=e.createRenderbuffer(),De(n.__webglDepthbuffer,t,!1);else{let r=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,i=n.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,i),e.framebufferRenderbuffer(e.FRAMEBUFFER,r,e.RENDERBUFFER,i)}r.bindFramebuffer(e.FRAMEBUFFER,null)}function Ae(t,n,r){let a=i.get(t);n!==void 0&&I(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),r!==void 0&&ke(t)}function je(t){let n=t.texture,a=i.get(t),c=i.get(n);t.addEventListener(`dispose`,ee),k(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=n.version,s.memory.textures++),u){a.__webglFramebuffer=[];for(let t=0;t<6;t++)if(n.mipmaps.length>0){a.__webglFramebuffer[t]=[];for(let r=0;r<n.mipmaps.length;r++)a.__webglFramebuffer[t][r]=e.createFramebuffer()}else a.__webglFramebuffer[t]=e.createFramebuffer()}else{if(n.mipmaps.length>0){a.__webglFramebuffer=[];for(let t=0;t<n.mipmaps.length;t++)a.__webglFramebuffer[t]=e.createFramebuffer()}else a.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=i.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),s.memory.textures++)}if(t.samples>0&&Pe(t)===!1){a.__webglMultisampledFramebuffer=e.createFramebuffer(),a.__webglColorRenderbuffer=[],r.bindFramebuffer(e.FRAMEBUFFER,a.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];a.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,a.__webglColorRenderbuffer[n]);let i=o.convert(r.format,r.colorSpace),s=o.convert(r.type),c=T(r.internalFormat,i,s,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=R(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,a.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(a.__webglDepthRenderbuffer=e.createRenderbuffer(),De(a.__webglDepthRenderbuffer,t,!0)),r.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){r.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),P(e.TEXTURE_CUBE_MAP,n);for(let r=0;r<6;r++)if(n.mipmaps.length>0)for(let i=0;i<n.mipmaps.length;i++)I(a.__webglFramebuffer[r][i],t,n,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+r,i);else I(a.__webglFramebuffer[r],t,n,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+r,0);b(n)?x(e.TEXTURE_CUBE_MAP):n.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,n.mipmaps.length-1),r.unbindTexture()}else if(d){for(let n=0,o=l.length;n<o;n++){let o=l[n],s=i.get(o),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),r.bindTexture(c,s.__webglTexture),P(c,o),I(a.__webglFramebuffer,t,o,e.COLOR_ATTACHMENT0+n,c,0),b(o)&&x(c)}r.unbindTexture()}else{let i=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(i=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),r.bindTexture(i,c.__webglTexture),P(i,n),n.mipmaps.length>0)for(let r=0;r<n.mipmaps.length;r++)I(a.__webglFramebuffer[r],t,n,e.COLOR_ATTACHMENT0,i,r);else I(a.__webglFramebuffer,t,n,e.COLOR_ATTACHMENT0,i,0);b(n)?x(i):n.mipmaps.length>0&&e.texParameteri(i,e.TEXTURE_MAX_LEVEL,n.mipmaps.length-1),r.unbindTexture()}t.depthBuffer&&ke(t)}function Me(e){let t=e.textures;for(let n=0,a=t.length;n<a;n++){let a=t[n];if(b(a)&&a.mipmapsAutoUpdate===!0){let t=w(e),n=i.get(a).__webglTexture;r.bindTexture(t,n),x(t),r.unbindTexture()}}}let L=[];function Ne(t){if(t.samples>0){if(Pe(t)===!1){let n=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,c=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=i.get(t),d=n.length>1;if(d)for(let t=0;t<n.length;t++)r.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),r.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);r.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?r.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):r.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let r=0;r<n.length;r++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[r]);let t=i.get(n[r]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),l===!0&&(L.length=0,L.push(e.COLOR_ATTACHMENT0+r),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&L.push(c),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,L))}if(r.bindFramebuffer(e.READ_FRAMEBUFFER,null),r.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<n.length;t++){r.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=i.get(n[t]).__webglTexture;r.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}r.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&l){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function R(e){return Math.min(a.maxSamples,e.samples)}function Pe(e){let n=i.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function z(e){let t=s.render.frame;d.get(e)!==t&&(d.set(e,t),e.update())}function B(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(le.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&yn(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):Te(`WebGLTextures: Unsupported texture color space:`,n)),t}function Fe(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(u.width=e.naturalWidth||e.width,u.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(u.width=e.displayWidth,u.height=e.displayHeight):(u.width=e.width,u.height=e.height),u}this.allocateTextureUnit=ue,this.resetTextureUnits=se,this.getTextureUnits=N,this.setTextureUnits=ce,this.setTexture2D=pe,this.setTexture2DArray=me,this.setTexture3D=he,this.setTextureCube=_e,this.rebindTextures=Ae,this.setupRenderTarget=je,this.updateRenderTargetMipmap=Me,this.updateMultisampleRenderTarget=Ne,this.setupDepthRenderbuffer=ke,this.setupFrameBufferTexture=I,this.useMultisampledRTT=Pe,this.dispose=ne}function Ga(e,t){function n(n,r=``){let i,a=le.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var Ka=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,qa=`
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

}`,Ja=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new en(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new jt({vertexShader:Ka,fragmentShader:qa,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new V(new xn(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Ya=class extends En{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new Ja,g={},_=t.getContextAttributes(),v=null,y=null,x=[],S=[],C=new O,w=null,T=null,E=new ot;E.viewport=new Ie;let D=new ot;D.viewport=new Ie;let k=[E,D],A=new b,j=null,te=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=x[e];return t===void 0&&(t=new re,x[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=x[e];return t===void 0&&(t=new re,x[e]=t),t.getGripSpace()},this.getHand=function(e){let t=x[e];return t===void 0&&(t=new re,x[e]=t),t.getHandSpace()};function M(e){let t=S.indexOf(e.inputSource);if(t===-1)return;let n=x[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function ne(){r.removeEventListener(`select`,M),r.removeEventListener(`selectstart`,M),r.removeEventListener(`selectend`,M),r.removeEventListener(`squeeze`,M),r.removeEventListener(`squeezestart`,M),r.removeEventListener(`squeezeend`,M),r.removeEventListener(`end`,ne),r.removeEventListener(`inputsourceschange`,ie);for(let e=0;e<x.length;e++){let t=S[e];t!==null&&(S[e]=null,x[e].disconnect(t))}j=null,te=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,le.stop(),n.isPresenting=!1,e.setPixelRatio(w),e.setSize(C.width,C.height,!1),T!==null){let e=T.camera;e.fov=T.fov,e.zoom=T.zoom,e.updateProjectionMatrix(),T=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&yn(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&yn(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,M),r.addEventListener(`selectstart`,M),r.addEventListener(`selectend`,M),r.addEventListener(`squeeze`,M),r.addEventListener(`squeezestart`,M),r.addEventListener(`squeezeend`,M),r.addEventListener(`end`,ne),r.addEventListener(`inputsourceschange`,ie),_.xrCompatible!==!0&&await t.makeXRCompatible(),w=e.getPixelRatio(),e.getSize(C),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?Ue:qe,a=_.stencil?ee:ke);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new oe(d.textureWidth,d.textureHeight,{format:Ot,type:F,depthTexture:new Qe(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new oe(f.framebufferWidth,f.framebufferHeight,{format:Ot,type:F,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),le.setContext(r),le.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function ie(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=S.indexOf(n);r>=0&&(S[r]=null,x[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=S.indexOf(n);if(r===-1){for(let e=0;e<x.length;e++)if(e>=S.length){S.push(n),r=e;break}else if(S[e]===null){S[e]=n,r=e;break}if(r===-1)break}let i=x[r];i&&i.connect(n)}}function ae(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),A.near=D.near=E.near=t,A.far=D.far=E.far=n,(j!==A.near||te!==A.far)&&(r.updateRenderState({depthNear:A.near,depthFar:A.far}),j=A.near,te=A.far),A.layers.mask=e.layers.mask|6,E.layers.mask=A.layers.mask&-5,D.layers.mask=A.layers.mask&-3;let i=e.parent,a=A.cameras;ae(A,i);for(let e=0;e<a.length;e++)ae(a[e],i);A.projectionMatrix.copy(E.projectionMatrix),A.projectionMatrixInverse.copy(E.projectionMatrixInverse),T===null&&e.isPerspectiveCamera&&(T={camera:e,fov:e.fov,zoom:e.zoom}),se(e,A,i)};function se(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=wt*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return A},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(A)},this.getCameraTexture=function(e){return g[e]};let N=null;function ce(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==A.cameras.length&&(A.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=k[n];o===void 0&&(o=new ot,o.layers.enable(n),o.viewport=new Ie,k[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(A.matrix.copy(o.matrix),A.matrix.decompose(A.position,A.quaternion,A.scale)),i===!0&&A.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new en,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<x.length;e++){let t=S[e],n=x[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}N&&N(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let le=new Jn;le.setAnimationLoop(ce),this.setAnimationLoop=function(e){N=e},this.dispose=function(){}}},Xa=new u,Za=new Kn;Za.set(-1,0,0,0,1,0,0,0,1);function Qa(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,$t(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(Xa.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(Za),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function $a(e,t,n,r){let i={},a={};function o(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])}function s(e,n){let o=i[e.id];o===void 0&&(m(e),o=c(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let u=t.render.frame;a[e.id]!==u&&(l(e),a[e.id]=u)}function c(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}function l(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)u(t[n],e,n,a);else u(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function u(t,n,r,i){if(f(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=h(i,!0);d(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else d(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function d(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function f(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)p(i[n],e,n)===!0&&(t=!0);return t}return p(i,r,a)}function p(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=o[e],r=h(t,s),i=n%16,a=i%r.boundary,l=i+a;n+=a,l!==0&&16-l<r.storage&&(n+=16-l),e===0&&(c=n),n+=r.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?yn(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):yn(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function g(t){let n=t.target;n.removeEventListener(`dispose`,g),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}return{bind:o,update:s,dispose:_}}var eo=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),to=null;function no(){return to===null&&(to=new se(eo,16,16,ae,dn),to.name=`DFG_LUT`,to.minFilter=Vt,to.magFilter=Vt,to.wrapS=C,to.wrapT=C,to.generateMipmaps=!1,to.needsUpdate=!0),to}var ro=class{constructor(e={}){let{canvas:t=Be(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:d=`default`,failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:p=!1,outputBufferType:m=F}=e;this.isWebGLRenderer=!0;let h;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);h=n.getContextAttributes().alpha}else h=a;let g=m,_=new Set([tt,Ke,Tn]),v=new Set([F,ke,Fe,ee,Gn,l]),y=new Uint32Array(4),b=new Int32Array(4),x={textures:[],min:[],max:[],resolution:[]},S=null,C=null,T=[],E=[],D=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let O=this,k=!1,A=null,j=null,te=null,ne=null;this._outputColorSpace=St;let re=0,ie=0,ae=null,se=-1,N=null,ce=new Ie,ue=new Ie,de=null,pe=new M(0),me=0,he=t.width,ge=t.height,_e=1,ve=null,ye=null,be=new Ie(0,0,he,ge),P=new Ie(0,0,he,ge),xe=!1,Se=new ft,Ce=new Kt,we=!1,Ee=!1,I=new u,De=new R,Oe=new Ie,Ae={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},je=!1;function Me(){return ae===null?_e:1}let L=n;function Ne(e,n){return t.getContext(e,n)}let Pe,z,B,V,H,U,Le,Re,ze,Ve,He,Ue,We,Ge,qe,Je,Ye,Xe,Ze,Qe,$e,et,nt;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:d,failIfMajorPerformanceCaveat:f};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,at,!1),t.addEventListener(`webglcontextrestored`,ot,!1),t.addEventListener(`webglcontextcreationerror`,st,!1),L===null){let t=`webgl2`;if(L=Ne(t,e),L===null)throw Ne(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}rt()}catch(e){throw t.removeEventListener(`webglcontextlost`,at,!1),t.removeEventListener(`webglcontextrestored`,ot,!1),t.removeEventListener(`webglcontextcreationerror`,st,!1),Te(`WebGLRenderer: `+e.message),e}function rt(){Pe=new Cr(L),Pe.init(),$e=new Ga(L,Pe),z=new rr(L,Pe,e,$e),B=new Ua(L,Pe),z.reversedDepthBuffer&&p&&B.buffers.depth.setReversed(!0),j=L.createFramebuffer(),te=L.createFramebuffer(),ne=L.createFramebuffer(),V=new Er(L),H=new Ca,U=new Wa(L,Pe,B,H,z,$e,V),Le=new Sr(O),Re=new Yn(L),et=new tr(L,Re),ze=new wr(L,Re,V,et),Ve=new Or(L,ze,Re,et,V),Xe=new Dr(L,z,U),qe=new ir(H),He=new Sa(O,Le,Pe,z,et,qe),Ue=new Qa(O,H),We=new Da,Ge=new Pa(Pe),Ye=new er(O,Le,B,Ve,h,s),Je=new Ha(O,Ve,z),nt=new $a(L,V,z,B),Ze=new nr(L,Pe,V),Qe=new Tr(L,Pe,V),V.programs=He.programs,O.capabilities=z,O.extensions=Pe,O.properties=H,O.renderLists=We,O.shadowMap=Je,O.state=B,O.info=V}g!==1009&&(D=new Ar(g,t.width,t.height,o,r,i));let it=new Ya(O,L);this.xr=it,this.getContext=function(){return L},this.getContextAttributes=function(){return L.getContextAttributes()},this.forceContextLoss=function(){let e=Pe.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Pe.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return _e},this.setPixelRatio=function(e){e!==void 0&&(_e=e,this.setSize(he,ge,!1))},this.getSize=function(e){return e.set(he,ge)},this.setSize=function(e,n,r=!0){it.isPresenting?yn(`WebGLRenderer: Can't change size while VR device is presenting.`):(he=e,ge=n,t.width=Math.floor(e*_e),t.height=Math.floor(n*_e),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),D!==null&&D.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(he*_e,ge*_e).floor()},this.setDrawingBufferSize=function(e,n,r){he=e,ge=n,_e=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(g===1009)Te(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){yn(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}D.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(ce)},this.getViewport=function(e){return e.copy(be)},this.setViewport=function(e,t,n,r){e.isVector4?be.set(e.x,e.y,e.z,e.w):be.set(e,t,n,r),B.viewport(ce.copy(be).multiplyScalar(Me()).round())},this.getScissor=function(e){return e.copy(P)},this.setScissor=function(e,t,n,r){e.isVector4?P.set(e.x,e.y,e.z,e.w):P.set(e,t,n,r),B.scissor(ue.copy(P).multiplyScalar(Me()).round())},this.getScissorTest=function(){return xe},this.setScissorTest=function(e){B.setScissorTest(xe=e)},this.setOpaqueSort=function(e){ve=e},this.setTransparentSort=function(e){ye=e},this.getClearColor=function(e){return e.copy(Ye.getClearColor())},this.setClearColor=function(){Ye.setClearColor(...arguments)},this.getClearAlpha=function(){return Ye.getClearAlpha()},this.setClearAlpha=function(){Ye.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(ae!==null){let t=ae.texture.format;e=_.has(t)}if(e){let e=ae.texture.type,t=v.has(e),n=Ye.getClearColor(),r=Ye.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(y[0]=i,y[1]=a,y[2]=o,y[3]=r,L.clearBufferuiv(L.COLOR,0,y)):(b[0]=i,b[1]=a,b[2]=o,b[3]=r,L.clearBufferiv(L.COLOR,0,b))}else r|=L.COLOR_BUFFER_BIT}t&&(r|=L.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=L.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),r!==0&&L.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),A=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,at,!1),t.removeEventListener(`webglcontextrestored`,ot,!1),t.removeEventListener(`webglcontextcreationerror`,st,!1),Ye.dispose(),We.dispose(),Ge.dispose(),U.dispose(),H.dispose(),Le.dispose(),Ve.dispose(),ze.dispose(),et.dispose(),nt.dispose(),He.dispose(),it.dispose(),it.removeEventListener(`sessionstart`,ht),it.removeEventListener(`sessionend`,gt),_t.stop()};function at(e){e.preventDefault(),Ft(`WebGLRenderer: Context Lost.`),k=!0}function ot(){Ft(`WebGLRenderer: Context Restored.`),k=!1;let e=V.autoReset,t=Je.enabled,n=Je.autoUpdate,r=Je.needsUpdate,i=Je.type;rt(),V.autoReset=e,Je.enabled=t,Je.autoUpdate=n,Je.needsUpdate=r,Je.type=i}function st(e){Te(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function ct(e){let t=e.target;t.removeEventListener(`dispose`,ct),lt(t)}function lt(e){ut(e),H.remove(e)}function ut(e){let t=H.get(e).programs;t!==void 0&&(t.forEach(function(e){He.releaseProgram(e)}),e.isShaderMaterial&&He.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=Ae);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=kt(e,t,n,r,i);B.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=ze.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;et.setup(i,r,s,n,c);let h,g=Ze;if(c!==null&&(h=Re.get(c),g=Qe,g.setIndex(h)),i.isMesh)r.wireframe===!0?(B.setLineWidth(r.wireframeLinewidth*Me()),g.setMode(L.LINES)):g.setMode(L.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),B.setLineWidth(e*Me()),i.isLineSegments?g.setMode(L.LINES):i.isLineLoop?g.setMode(L.LINE_LOOP):g.setMode(L.LINE_STRIP)}else i.isPoints?g.setMode(L.POINTS):i.isSprite&&g.setMode(L.TRIANGLES);if(i.isBatchedMesh){if(Pe.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?Re.get(c).bytesPerElement:1,o=H.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(L,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function dt(e,t,n,r){A!==null&&e.isNodeMaterial&&A.setObject(r,e),we===!0&&qe.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,Tt(e,t,r),e.side=0,e.needsUpdate=!0,Tt(e,t,r),e.side=2):Tt(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),A!==null&&A.renderStart(e,t,n),C=Ge.get(n),C.init(t),E.push(C),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(C.pushLight(e),e.castShadow&&C.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(C.pushLight(e),e.castShadow&&C.pushShadow(e))}),C.setupLights(),A!==null&&A.updateLights(C.state.lightsArray),Ee=this.localClippingEnabled,we=qe.init(this.clippingPlanes,Ee),we===!0&&qe.setGlobalState(this.clippingPlanes,t),A!==null&&Je.render(C.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];dt(o,n,t,e),r.add(o)}else dt(i,n,t,e),r.add(i)}}),C=E.pop(),A!==null&&A.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=H.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Pe.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let pt=null;function mt(e){pt&&pt(e)}function ht(){_t.stop()}function gt(){_t.start()}let _t=new Jn;_t.setAnimationLoop(mt),typeof self<`u`&&_t.setContext(self),this.setAnimationLoop=function(e){pt=e,it.setAnimationLoop(e),e===null?_t.stop():_t.start()},it.addEventListener(`sessionstart`,ht),it.addEventListener(`sessionend`,gt),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){Te(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(k===!0)return;A!==null&&A.renderStart(e,t);let n=it.enabled===!0&&it.isPresenting===!0,r=D!==null&&(ae===null||n)&&D.begin(O,ae);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),it.enabled===!0&&it.isPresenting===!0&&(D===null||D.isCompositing()===!1)&&(it.cameraAutoUpdate===!0&&it.updateCamera(t),t=it.getCamera()),e.isScene===!0&&e.onBeforeRender(O,e,t,ae),C=Ge.get(e,E.length),C.init(t),C.state.textureUnits=U.getTextureUnits(),E.push(C),I.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?Ce.setFromArrayCamera(t):Se.setFromProjectionMatrix(I,w,t.reversedDepth),Ee=this.localClippingEnabled,we=qe.init(this.clippingPlanes,Ee),S=We.get(e,T.length),S.init(),T.push(S),this.info.render.frame++,it.enabled===!0&&it.isPresenting===!0){let e=O.xr.getDepthSensingMesh();e!==null&&vt(e,t,-1/0,O.sortObjects)}vt(e,t,0,O.sortObjects),S.finish(),A!==null&&A.updateLights(C.state.lightsArray),O.sortObjects===!0&&S.sort(ve,ye),je=it.enabled===!1||it.isPresenting===!1||it.hasDepthSensing()===!1,je&&Ye.addToRenderList(S,e),this.info.autoReset===!0&&this.info.reset(),we===!0&&qe.beginShadows();let i=C.state.shadowsArray;if(Je.render(i,e,t),we===!0&&qe.endShadows(),(r&&D.hasRenderPass())===!1){let n=S.opaque,r=S.transmissive;if(C.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++){let a=i[t];bt(n,r,e,a)}je&&Ye.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];yt(S,e,n,n.viewport)}}else r.length>0&&bt(n,r,e,t),je&&Ye.render(e),yt(S,e,t)}ae!==null&&ie===0&&(U.updateMultisampleRenderTarget(ae),U.updateRenderTargetMipmap(ae)),r&&D.end(O),e.isScene===!0&&e.onAfterRender(O,e,t),et.resetDefaultState(),se=-1,N=null,E.pop(),E.length>0?(C=E[E.length-1],U.setTextureUnits(C.state.textureUnits),we===!0&&qe.setGlobalState(O.clippingPlanes,C.state.camera)):C=null,T.pop(),S=T.length>0?T[T.length-1]:null,A!==null&&A.renderEnd()};function vt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)C.pushLight(e),e.castShadow&&C.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?Ce:Se;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&Oe.setFromMatrixPosition(e.matrixWorld).applyMatrix4(I);let i=Ve.update(e),a=e.material;a.visible&&S.push(e,i,a,n,Oe.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?Ce:Se;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=Ve.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),Oe.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),Oe.copy(e.boundingSphere.center)),Oe.applyMatrix4(e.matrixWorld).applyMatrix4(I)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&S.push(e,i,c,n,Oe.z,s,t)}}else a.visible&&S.push(e,i,a,n,Oe.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)vt(i[e],t,n,r)}function yt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;C.setupLightsView(n),we===!0&&qe.setGlobalState(O.clippingPlanes,n),r&&B.viewport(ce.copy(r)),i.length>0&&xt(i,t,n),a.length>0&&xt(a,t,n),o.length>0&&xt(o,t,n),B.buffers.depth.setTest(!0),B.buffers.depth.setMask(!0),B.buffers.color.setMask(!0),B.setPolygonOffset(!1)}function bt(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(C.state.transmissionRenderTarget[r.id]===void 0){let e=Pe.has(`EXT_color_buffer_half_float`)||Pe.has(`EXT_color_buffer_float`);C.state.transmissionRenderTarget[r.id]=new oe(1,1,{generateMipmaps:!0,type:e?dn:F,minFilter:fe,samples:Math.max(4,z.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:le.workingColorSpace})}let a=C.state.transmissionRenderTarget[r.id],o=r.viewport||ce;a.setSize(o.z*O.transmissionResolutionScale,o.w*O.transmissionResolutionScale);let s=O.getRenderTarget(),c=O.getActiveCubeFace(),l=O.getActiveMipmapLevel();O.setRenderTarget(a),O.getClearColor(pe),me=O.getClearAlpha(),me<1&&O.setClearColor(16777215,.5),O.clear(),je&&Ye.render(n);let u=O.toneMapping;O.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),C.setupLightsView(r),we===!0&&qe.setGlobalState(O.clippingPlanes,r),xt(e,n,r),U.updateMultisampleRenderTarget(a),U.updateRenderTargetMipmap(a),Pe.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,Ct(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(U.updateMultisampleRenderTarget(a),U.updateRenderTargetMipmap(a))}O.setRenderTarget(s,c,l),O.setClearColor(pe,me),d!==void 0&&(r.viewport=d),O.toneMapping=u}function xt(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&Ct(o,t,n,s,l,c)}}function Ct(e,t,n,r,i,a){A!==null&&i.isNodeMaterial&&A.setObject(e,i),e.onBeforeRender(O,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(O,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,O.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,O.renderBufferDirect(n,t,r,i,e,a),i.side=2):O.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(O,t,n,r,i,a)}function wt(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function Tt(e,t,n){t.isScene!==!0&&(t=Ae);let r=H.get(e),i=C.state.lights,a=C.state.shadowsArray,o=i.state.version,s=He.getParameters(e,i.state,a,t,n,C.state.lightProbeGridArray),c=He.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Le.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,ct),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return Ot(e,s),d}else s.uniforms=He.getUniforms(e),A!==null&&e.isNodeMaterial&&A.build(e,n,s),e.onBeforeCompile(s,O),d=He.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=qe.uniform),Ot(e,s),r.needsLights=jt(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=wt(C.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function Et(e,t,n,r,i){let a=H.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=Tt(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function Dt(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=zi.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function Ot(e,t){let n=H.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function kt(e,t,n,r,i){t.isScene!==!0&&(t=Ae),U.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=ae===null?O.outputColorSpace:ae.isXRRenderTarget===!0?ae.texture.colorSpace:le.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Le.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(ae===null||ae.isXRRenderTarget===!0)&&(h=O.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=H.get(r),y=C.state.lights;if(we===!0&&(Ee===!0||e!==N)){let t=e===N&&r.id===se;qe.setState(r,e,t)}let b=!1,S=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==qe.numPlanes||v.numIntersection!==qe.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===wt(C.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(S=!0):b=!0:b=!0:(b=!0,v.__version=r.version);let w=v.currentProgram;(b===!0||S===!0)&&(w=S===!0?Et(r,t,i,s,h):Tt(r,t,i),A&&r.isNodeMaterial&&A.onUpdateProgram(r,w,v));let T=!1,E=!1,D=!1,k=w.getUniforms(),j=v.uniforms;if(B.useProgram(w.program)&&(T=!0,E=!0,D=!0),r.id!==se&&(se=r.id,E=!0),T||N!==e){B.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),k.setValue(L,`projectionMatrix`,e.projectionMatrix),k.setValue(L,`viewMatrix`,e.matrixWorldInverse);let t=k.map.cameraPosition;t!==void 0&&t.setValue(L,De.setFromMatrixPosition(e.matrixWorld)),z.logarithmicDepthBuffer&&k.setValue(L,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&k.setValue(L,`isOrthographic`,e.isOrthographicCamera===!0),N!==e&&(N=e,E=!0,D=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&k.setValue(L,`sunShadowMap`,y.state.sunShadowMap,U),y.state.directionalShadowMap.length>0&&k.setValue(L,`directionalShadowMap`,y.state.directionalShadowMap,U),y.state.spotShadowMap.length>0&&k.setValue(L,`spotShadowMap`,y.state.spotShadowMap,U),y.state.pointShadowMap.length>0&&k.setValue(L,`pointShadowMap`,y.state.pointShadowMap,U)),i.isSkinnedMesh){k.setOptional(L,i,`bindMatrix`),k.setOptional(L,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),k.setValue(L,`boneTexture`,e.boneTexture,U))}i.isBatchedMesh&&(k.setOptional(L,i,`batchingTexture`),k.setValue(L,`batchingTexture`,i._matricesTexture,U),k.setOptional(L,i,`batchingIdTexture`),k.setValue(L,`batchingIdTexture`,i._indirectTexture,U),k.setOptional(L,i,`batchingColorTexture`),i._colorsTexture!==null&&k.setValue(L,`batchingColorTexture`,i._colorsTexture,U));let ee=n.morphAttributes;if((ee.position!==void 0||ee.normal!==void 0||ee.color!==void 0)&&Xe.update(i,n,w),(E||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,k.setValue(L,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(j.envMapIntensity.value=t.environmentIntensity),j.dfgLUT!==void 0&&(j.dfgLUT.value=no()),E){if(k.setValue(L,`toneMappingExposure`,O.toneMappingExposure),v.needsLights&&At(j,D),a&&r.fog===!0&&Ue.refreshFogUniforms(j,a),Ue.refreshMaterialUniforms(j,r,_e,ge,C.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=x,t=0;for(let n of C.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;j.probesSH.value=e.textures,j.probesMin.value=e.min,j.probesMax.value=e.max,j.probesResolution.value=e.resolution}zi.upload(L,Dt(v),j,U)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(zi.upload(L,Dt(v),j,U),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&k.setValue(L,`center`,i.center),k.setValue(L,`modelViewMatrix`,i.modelViewMatrix),k.setValue(L,`normalMatrix`,i.normalMatrix),k.setValue(L,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];nt.update(n,w),nt.bind(n,w)}}return w}function At(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function jt(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return re},this.getActiveMipmapLevel=function(){return ie},this.getRenderTarget=function(){return ae},this.setRenderTargetTextures=function(e,t,n){let r=H.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),H.get(e.texture).__webglTexture=t,H.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=H.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){ae=e,re=t,ie=n;let r=null,i=!1,a=!1;if(e){let o=H.get(e);if(o.__useDefaultFramebuffer!==void 0){B.bindFramebuffer(L.FRAMEBUFFER,o.__webglFramebuffer),ce.copy(e.viewport),ue.copy(e.scissor),de=e.scissorTest,B.viewport(ce),B.scissor(ue),B.setScissorTest(de),se=-1;return}if(o.__webglFramebuffer===void 0)U.setupRenderTarget(e);else if(o.__hasExternalTextures)U.rebindTextures(e,H.get(e.texture).__webglTexture,H.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&H.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);U.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=H.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&U.useMultisampledRTT(e)===!1?H.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,ce.copy(e.viewport),ue.copy(e.scissor),de=e.scissorTest}else ce.copy(be).multiplyScalar(_e).floor(),ue.copy(P).multiplyScalar(_e).floor(),de=xe;if(n!==0&&(r=j),B.bindFramebuffer(L.FRAMEBUFFER,r)&&B.drawBuffers(e,r),B.viewport(ce),B.scissor(ue),B.setScissorTest(de),i){let r=H.get(e.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=H.get(e.textures[t]);L.framebufferTextureLayer(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=H.get(e.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,t.__webglTexture,n)}se=-1};function Mt(e){let t=H.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=z.textureFormatReadable(e.format),t.__typeReadable=z.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){Te(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=H.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){B.bindFramebuffer(L.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+s);let u=Mt(o);if(u.__formatReadable===!1){Te(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){Te(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&L.readPixels(t,n,r,i,$e.convert(c),$e.convert(l),a)}finally{let e=ae===null?null:H.get(ae).__webglFramebuffer;B.bindFramebuffer(L.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=H.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){B.bindFramebuffer(L.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+s);let d=Mt(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=L.createBuffer();L.bindBuffer(L.PIXEL_PACK_BUFFER,f),L.bufferData(L.PIXEL_PACK_BUFFER,a.byteLength,L.STREAM_READ),L.readPixels(t,n,r,i,$e.convert(l),$e.convert(u),0),L.bindBuffer(L.PIXEL_PACK_BUFFER,null);let p=ae===null?null:H.get(ae).__webglFramebuffer;B.bindFramebuffer(L.FRAMEBUFFER,p);let m=L.fenceSync(L.SYNC_GPU_COMMANDS_COMPLETE,0);return L.flush(),await an(L,m,4),L.bindBuffer(L.PIXEL_PACK_BUFFER,f),L.getBufferSubData(L.PIXEL_PACK_BUFFER,0,a),L.bindBuffer(L.PIXEL_PACK_BUFFER,null),L.deleteBuffer(f),L.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;U.setTexture2D(e,0),L.copyTexSubImage2D(L.TEXTURE_2D,n,0,0,o,s,i,a),B.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=$e.convert(t.format),_=$e.convert(t.type),v;t.isData3DTexture?(U.setTexture3D(t,0),v=L.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(U.setTexture2DArray(t,0),v=L.TEXTURE_2D_ARRAY):(U.setTexture2D(t,0),v=L.TEXTURE_2D),B.activeTexture(L.TEXTURE0),B.pixelStorei(L.UNPACK_FLIP_Y_WEBGL,t.flipY),B.pixelStorei(L.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),B.pixelStorei(L.UNPACK_ALIGNMENT,t.unpackAlignment);let y=B.getParameter(L.UNPACK_ROW_LENGTH),b=B.getParameter(L.UNPACK_IMAGE_HEIGHT),x=B.getParameter(L.UNPACK_SKIP_PIXELS),S=B.getParameter(L.UNPACK_SKIP_ROWS),C=B.getParameter(L.UNPACK_SKIP_IMAGES);B.pixelStorei(L.UNPACK_ROW_LENGTH,h.width),B.pixelStorei(L.UNPACK_IMAGE_HEIGHT,h.height),B.pixelStorei(L.UNPACK_SKIP_PIXELS,l),B.pixelStorei(L.UNPACK_SKIP_ROWS,u),B.pixelStorei(L.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=H.get(e),r=H.get(t),h=H.get(n.__renderTarget),g=H.get(r.__renderTarget);B.bindFramebuffer(L.READ_FRAMEBUFFER,h.__webglFramebuffer),B.bindFramebuffer(L.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,H.get(e).__webglTexture,i,d+n),L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,H.get(t).__webglTexture,a,m+n)),L.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,L.DEPTH_BUFFER_BIT,L.NEAREST);B.bindFramebuffer(L.READ_FRAMEBUFFER,null),B.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||H.has(e)){let n=H.get(e),r=H.get(t);B.bindFramebuffer(L.READ_FRAMEBUFFER,te),B.bindFramebuffer(L.DRAW_FRAMEBUFFER,ne);for(let e=0;e<c;e++)w?L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):L.framebufferTexture2D(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,n.__webglTexture,i),T?L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):L.framebufferTexture2D(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,r.__webglTexture,a),i===0?T?L.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):L.copyTexSubImage2D(v,a,f,p,l,u,o,s):L.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,L.COLOR_BUFFER_BIT,L.NEAREST);B.bindFramebuffer(L.READ_FRAMEBUFFER,null),B.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?L.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?L.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):L.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?L.texSubImage2D(L.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?L.compressedTexSubImage2D(L.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):L.texSubImage2D(L.TEXTURE_2D,a,f,p,o,s,g,_,h);B.pixelStorei(L.UNPACK_ROW_LENGTH,y),B.pixelStorei(L.UNPACK_IMAGE_HEIGHT,b),B.pixelStorei(L.UNPACK_SKIP_PIXELS,x),B.pixelStorei(L.UNPACK_SKIP_ROWS,S),B.pixelStorei(L.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&L.generateMipmap(v),B.unbindTexture()},this.initRenderTarget=function(e){H.get(e).__webglFramebuffer===void 0&&U.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?U.setTextureCube(e,0):e.isData3DTexture?U.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?U.setTexture2DArray(e,0):U.setTexture2D(e,0),B.unbindTexture()},this.resetState=function(){re=0,ie=0,ae=null,B.reset(),et.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return w}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=le._getDrawingBufferColorSpace(e),t.unpackColorSpace=le._getUnpackColorSpace()}};function io(e,t,n){let r=!1;for(let i=0,a=e.length-2;i<e.length;a=i,i+=2)e[i+1]>n!=e[a+1]>n&&t<(e[a]-e[i])*(n-e[i+1])/(e[a+1]-e[i+1])+e[i]&&(r=!r);return r}function ao(e){let t=0,n=0;for(let r=0;r<e.length;r+=2)t+=e[r],n+=e[r+1];let r=e.length/2;return{x:t/r,z:n/r}}function oo(e,t={x0:1/0,x1:-1/0,z0:1/0,z1:-1/0}){for(let n=0;n<e.length;n+=2)t.x0=Math.min(t.x0,e[n]),t.x1=Math.max(t.x1,e[n]),t.z0=Math.min(t.z0,e[n+1]),t.z1=Math.max(t.z1,e[n+1]);return t}function so(e,t,n,r,i,a){let o=i-n,s=a-r,c=o*o+s*s;return c?fn(((e-n)*o+(t-r)*s)/c,0,1):0}function co(e,t,n,r,i,a){let o=so(e,t,n,r,i,a);return Math.hypot(e-n-(i-n)*o,t-r-(a-r)*o)}function lo(e){let t=0;for(let n=0,r=e.length-2;n<e.length;r=n,n+=2)t+=e[r]*e[n+1]-e[n]*e[r+1];return t/2}function uo(e){return Math.abs(lo(e))}function fo(...e){let t=e.join(`:`),n=2166136261;for(let e=0;e<t.length;e++)n^=t.charCodeAt(e),n=Math.imul(n,16777619);return n>>>0}var po=(...e)=>fo(...e)/4294967296;function mo(e,t){let n=Math.imul(e|0,668265261)^Math.imul(t|0,374761393);return n=Math.imul(n^n>>>15,2246822507),n=Math.imul(n^n>>>13,3266489909),((n^n>>>16)>>>0)/4294967296}var ho={x:-444.96,z:1026.31},go={x:-.7881,z:.6156},_o={x:-.6156,z:-.7881};-Math.atan2(go.z,go.x);var vo={uMin:-20,uMax:39,depth:62,gateHalf:6},{uMin:yo,uMax:bo,depth:xo,gateHalf:So}=vo,Co={u:0,v:10},wo={u:-7.5,v:9},To={BENCH:`bench`,SHELF:`shelf`,RACK:`rack`,POST:`post`,DRUM:`drum`,STACK:`stack`};To.BENCH,To.SHELF,To.RACK,To.POST,To.DRUM,To.STACK;function Eo(e,t,n={x:0,z:0}){return n.x=ho.x+e*go.x+t*_o.x,n.z=ho.z+e*go.z+t*_o.z,n}new R,new R,new R,new R,e(8158328),e(2762790),e(8158328);var Do=.7,Oo=5,ko=1;function Ao(e,t,n){if(!t)return{ring:e,yAt:()=>n,roofY:()=>n,sides:[e]};let[r,i,a,o,s]=t,c=Math.hypot(a-r,o-i),l=(i-o)/c,u=(a-r)/c,d=Math.min(s*Do,Oo),f=e=>(e.x-r)*l+(e.z-i)*u,p=e=>{let t=f(e);return Math.abs(t)<1e-6?0:t},m=e=>n+d*(1-Math.abs(f(e))/s),h=e=>Math.max(n,m(e)),g=[],_=[];return e.forEach((t,n)=>{let r=e[(n+1)%e.length],i=p(t),a=p(r);if(g.push(t),_.push(i),i*a<0){let e=i/(i-a);g.push({x:t.x+(r.x-t.x)*e,z:t.z+(r.z-t.z)*e}),_.push(0)}}),{ring:g,yAt:h,roofY:m,sides:[1,-1].map(e=>g.filter((t,n)=>e*_[n]>=0)).filter(e=>e.length>2)}}function jo(e,t,n,r){for(let i of r??e.b.keys()){let r=e.b[i],a=r.p,o=a.length/2,s=[],c=1e9,l=-1e9,u=1e9,d=-1e9,f=1e9,p=-1e9;for(let e=0;e<o;e++){let n=a[e*2],r=a[e*2+1],i=t.heightAt(n,r);s.push({x:n,z:r}),c=Math.min(c,i),l=Math.max(l,i),u=Math.min(u,n),d=Math.max(d,n),f=Math.min(f,r),p=Math.max(p,r)}let m=c-ko,h=l+r.h,g=lo(a);n({building:r,outline:s,lo:c,hi:l,base:m,top:h,area:Math.abs(g),winding:Math.sign(g),centre:{x:(u+d)/2,z:(f+p)/2},...Ao(s,r.g,h)},i)}}var Mo=2.8,No=1.25,Po=.9,Fo=.2,Io=.25;function Lo(e,t){let n=e+Fo,r=t-Io;return{yb:n,yt:r,rows:Math.max(1,Math.round((r-n)/Mo))}}var Ro=3.2,zo=3,Bo=.9,Vo=1.6,Ho=.4;function Uo(e,t){if(e<(t?Vo:zo))return null;let n=e-2*(t?Ho:Bo),r=Math.max(1,Math.round(n/Ro)),i=Math.min(Math.max(n/r,.9*Ro),1.15*Ro,e/r);return{count:r,start:(e-r*i)/2,tile:i}}var Wo=.45;jn.TRACK,Eo(Co.u,Co.v);var Go=400,Ko=35,qo=4,Jo=22;function Yo(e,t,n){let r={s:0,d:1/0,side:1,x:0,z:0},i=0;for(let a=1;a<e.length;a++){let[o,s]=e[a-1],[c,l]=e[a],u=Math.hypot(c-o,l-s),d=co(t,n,o,s,c,l);if(d<r.d){let e=(c-o)*(n-s)-(l-s)*(t-o),a=so(t,n,o,s,c,l);r={s:i+a*u,d,side:e>0?1:-1,x:o+a*(c-o),z:s+a*(l-s)}}i+=u}return r}function Xo(e,t,n,r,i){let a=null,o=new Set;return t.forEachSegmentNear(r,i,Ko,(s,c,l,u,d)=>{if(o.has(d))return;o.add(d);let f=t.lines[d];if(f.c>jn.STREET||e.r[d].s===gt.SIDEWALK||!n(d))return;let p=Yo(f.p,r,i);p.d<=Ko&&(!a||p.d<a.d)&&(a={ri:d,...p})}),a}function Zo(e,t,n,r,i){let a=null;for(let o=0;o<i.length;o++){let{p:s}=i[o];for(let[i,c]of[[s[0],s[s.length-1]],[s[s.length-1],s[0]]]){let s=Math.hypot(c[0]-n,c[1]-r);if(s>=(a?.toHouseM??Jo))continue;let l=Yo(e.p,i[0],i[1]);l.d>qt[e.c]/2+qo||l.side!==t&&l.d>1||(a={di:o,toHouseM:s,alongM:l.s})}}return a}function Qo(e,t,n){let r=t.lines.flatMap((t,n)=>e.r[n].s===gt.DRIVEWAY&&t.p.length>1?[n]:[]),i=r.map(e=>t.lines[e]),a=[];for(let r of e.b){let o=uo(r.p);if(r.k!==Sn.OTHER||o<40||o>Go)continue;let{x:s,z:c}=ao(r.p),l=Xo(e,t,n,s,c);if(!l)continue;let u={key:`h${Math.round(s*10)}.${Math.round(c*10)}`,x:s,z:c,outline:r.p,ri:l.ri,side:l.side,alongM:l.s,atDriveway:!1};a.push({front:u,driveway:Zo(t.lines[l.ri],l.side,s,c,i)})}let o=new Map;for(let{driveway:e}of a)e&&e.toHouseM<(o.get(e.di)??1/0)&&o.set(e.di,e.toHouseM);return a.map(({front:e,driveway:t})=>t&&o.get(t.di)===t.toHouseM?{...e,alongM:t.alongM,atDriveway:!0,drivewayRi:r[t.di]}:e)}function $o(e){let t=[0];for(let n=1;n<e.length;n++)t.push(t[n-1]+Math.hypot(e[n][0]-e[n-1][0],e[n][1]-e[n-1][1]));return t}function es(e,t,n){let r=0,i=t.length-1;for(;i-r>1;){let e=r+i>>1;t[e]<n?r=e:i=e}let a=e[r],o=e[i],s=t[i]-t[r]||1,c=Math.max(0,Math.min(1,(n-t[r])/s));return{x:a[0]+(o[0]-a[0])*c,z:a[1]+(o[1]-a[1])*c,tx:(o[0]-a[0])/s,tz:(o[1]-a[1])/s}}var ts=1.2,ns=2.1,rs=.15,is=1.6,as=1.6,os={GABLE:`gable`,FLAT:`flat`},ss=1.6,cs=2.45,ls={[os.GABLE]:.3,[os.FLAT]:.1},us=.2,ds=.25,fs=7919,ps=.3,ms=1/2;function hs(e,t,n,r=()=>!0){if(!n)return-1;let i=e.length,a=-1,o=ps,s=0;for(let c=0;c<i;c++){let l=e[c],u=e[(c+1)%i],d=Math.hypot(u.x-l.x,u.z-l.z);if(d<as||!r(c,d))continue;let f=t*(u.z-l.z)/d,p=-t*(u.x-l.x)/d,m=n.x-(l.x+u.x)/2,h=n.z-(l.z+u.z)/2,g=(f*m+p*h)/(Math.hypot(m,h)||1);(g>o+1e-9||Math.abs(g-o)<=1e-9&&d>s)&&(a=c,o=g,s=d)}return a}function gs(e,t,n){let r=Math.max(ts,is,ss)/2;if(!t)return e>=as?e/2:null;let i=[];if(t.count===1){let n=t.start+t.tile/2;for(let t of[(n-ms)/2,(n+ms+e)/2])t>=r&&t<=e-r&&Math.abs(t-n)>=1.3&&i.push(t)}for(let n=1;n<t.count;n++){let a=t.start+n*t.tile;a>=r&&a<=e-r&&i.push(a)}return i.length?i[Math.min(i.length-1,Math.floor(n*i.length))]:null}var _s=e=>mo(Math.round(e.centre.x*10),Math.round(e.centre.z*10));function vs(e,t,n){let{ring:r,yAt:i,hi:a,winding:o}=e,s=r.length,c=e.area>450,l=hs(r,o,t,(e,t)=>Math.min(i(r[e]),i(r[(e+1)%s]))-(a+.45)>2.4&&gs(t,Uo(t,c),n)!==null);if(l<0)return null;let u=r[l],d=r[(l+1)%s],f=Math.hypot(d.x-u.x,d.z-u.z),p=gs(f,Uo(f,c),n);if(p===null)return null;let m=(d.x-u.x)/f,h=(d.z-u.z)/f;return{wall:l,along:p,x:u.x+m*p,z:u.z+h*p,nx:o*h,nz:-o*m}}function ys(e,t){let{ring:n,yAt:r,hi:i,building:a,centre:o}=e;if(mo(Math.round(o.x*10)+fs,Math.round(o.z*10))<ds)return null;let s=a.g?os.GABLE:os.FLAT,c=i+Wo+cs+ls[s],l=Math.min(r(n[t.wall]),r(n[(t.wall+1)%n.length]));return c+us<=l?{kind:s,top:c}:null}function bs(e,t,n,r){let i=Xo(e,t,()=>!0,n,r);return i&&{x:i.x,z:i.z}}function xs(e,t,n=Qo(e,t,()=>!0)){let r=new Map(n.map(e=>[e.outline,e])),i=new Map;return n=>{let a=r.get(n);if(!a){let r=ao(n);return bs(e,t,r.x,r.z)}let o=t.lines[a.ri].p;return i.has(a.ri)||i.set(a.ri,$o(o)),es(o,i.get(a.ri),a.alongM)}}var Ss=({building:e,area:t})=>e.k!==Sn.CHURCH&&t>=40&&t<=1500,Cs=(e,t)=>Number.isFinite(t)?Math.floor(e/t):0,ws=(e,t,n=250)=>`${Cs(e,n)},${Cs(t,n)}`,Ts=class{make;values=new Map;constructor(e){this.make=e}at(e,t){let n=ws(e,t),r=this.values.get(n);return r===void 0&&(r=this.make(),this.values.set(n,r)),r}get all(){return[...this.values.values()]}},Es=(e,t)=>t>0?[...e].reverse():e;function Ds(e,t,n=0){let{ring:r,yAt:i,sides:a,outline:o,base:s,top:c,winding:l}=e,u=Es(r,l),d=u.length;for(let e=0;e<d;e++){let r=u[e],a=u[(e+1)%d],o=i(r)-n,c=i(a)-n;t(r.x,s,r.z,`wallFoot`),t(a.x,s,a.z,`wallFoot`),t(a.x,c,a.z,`wallTop`),t(r.x,s,r.z,`wallFoot`),t(a.x,c,a.z,`wallTop`),t(r.x,o,r.z,`wallTop`)}for(let e of a){let n=e.map(e=>new O(e.x,e.z));for(let[r,a,o]of Nn.triangulateShape(n,[]))t(e[o].x,i(e[o]),e[o].z,`roof`),t(e[a].x,i(e[a]),e[a].z,`roof`),t(e[r].x,i(e[r]),e[r].z,`roof`)}let f=e.building.s;if(f){let e=Es(o,l),n=e.length,r=0,i=0;for(let e of o)r+=e.x/n,i+=e.z/n;for(let a=0;a<n;a++){let o=e[a],s=e[(a+1)%n];t(o.x,c,o.z,`roof`),t(s.x,c,s.z,`roof`),t(r,c+f,i,`roof`)}}}var Os=(e,t,n)=>{let r=new s;r.setAttribute(`position`,new at(e,3)),n&&r.setAttribute(`color`,new at(n,3)),r.computeVertexNormals();let i=new V(r,t);return i.castShadow=!0,i.receiveShadow=!0,i},ks=class{meshes;constructor(e,t,{material:n,colours:r,extra:i,wallDrop:a,indices:o}){let s=new Ts(()=>({positions:[],vertexColours:[]}));jo(e,t,(e,t)=>{let n=r(e,t);if(!n)return;let{positions:o,vertexColours:c}=s.at(e.centre.x,e.centre.z),l=(e,t,n,r)=>{o.push(e,t,n),c.push(r.r,r.g,r.b)};Ds(e,(e,t,r,i)=>{l(e,t,r,i===`roof`?n.roof:i===`wallTop`?n.wall:n.wallFoot)},a?.(e)),i?.(e,l,t)},o),this.meshes=s.all.map(({positions:e,vertexColours:t})=>Os(e,n,t))}dispose(){for(let e of this.meshes)e.geometry.dispose()}},As=`house shells`,js=`house frames`,Ms=20,Ns=.06,Ps=`#304d61`,Fs=.1,Is=e(`#f1efe8`),Ls=e(kt),Rs=e(Ps),zs=.03,Bs=.022,Vs=.018,Hs={x:.56,y0:-.56,y1:-.5},Us=[],Ws=(e,t,n,r,i,a,o,s,c,l)=>{let u=[[e,t],[n,t],[n,r],[e,r]],d=[[i,a],[o,a],[o,s],[i,s]];for(let e=0;e<4;e++){let t=(e+1)%4;Us.push({q:[[u[e][0],u[e][1],c],[u[t][0],u[t][1],c],[d[t][0],d[t][1],c],[d[e][0],d[e][1],c]],c:l})}},Gs=(e,t,n,r,i,a)=>{let o=[[e,t],[n,t],[n,r],[e,r]];for(let e=0;e<4;e++){let[t,n]=o[e],[r,s]=o[(e+1)%4];Us.push({q:[[t,n,0],[r,s,0],[r,s,i],[t,n,i]],c:a})}};{let e=Ns,[t,n,r,i]=[-.42,-.436,.42,.436];Ws(-.5,-.5,.5,.5,-.478,-.482,.478,.482,e,Ls),Ws(-.478,-.482,.478,.482,t-Bs,n-Vs,r+Bs,i+Vs,e,Is),Ws(t-Bs,n-Vs,r+Bs,i+Vs,t,n,r,i,e,Ls),Gs(-.5,-.5,.5,.5,e,Is),Us.push({q:[[t,n,zs],[r,n,zs],[r,i,zs],[t,i,zs]],c:Rs});let{x:a,y0:o,y1:s}=Hs,c=Fs,l=s-Vs;Us.push({q:[[-a,o,c],[a,o,c],[a,l,c],[-a,l,c]],c:Is},{q:[[-a,l,c],[a,l,c],[a,s,c],[-a,s,c]],c:Ls},{q:[[-a,s,c],[a,s,c],[a,s,0],[-a,s,0]],c:Is},{q:[[-a,o,0],[-a,o,c],[-a,s,c],[-a,s,0]],c:Is},{q:[[a,o,c],[a,o,0],[a,s,0],[a,s,c]],c:Is})}Us.length*2;function Ks(){let e=[],t=[];for(let{q:n,c:r}of Us)for(let i of[0,1,2,0,2,3])e.push(...n[i]),t.push(r.r,r.g,r.b);let n=new s;return n.setAttribute(`position`,new at(e,3)),n.setAttribute(`color`,new at(t,3)),n.computeVertexNormals(),n}var qs=new u,Js=new R,Ys=new An,Xs=new R,Zs=new R(0,1,0),Qs=class{windows;mesh;cellStart;cellWindows;x0;z0;cols;rows;span;radiusM;filledX=1/0;filledZ=1/0;constructor(e,t,{radiusM:n}){this.windows=t,this.radiusM=n;let i=t.length/6,a=e=>Math.floor(t[e*6]/Ms),o=e=>Math.floor(t[e*6+2]/Ms),s=0,c=0,l=0,u=0;for(let e=0;e<i;e++){let t=a(e),n=o(e);(e===0||t<s)&&(s=t),(e===0||n<c)&&(c=n),(e===0||t>l)&&(l=t),(e===0||n>u)&&(u=n)}this.x0=s,this.z0=c,this.cols=l-s+1,this.rows=u-c+1;let d=e=>(o(e)-c)*this.cols+(a(e)-s);this.cellStart=new Int32Array(this.cols*this.rows+1);for(let e=0;e<i;e++)this.cellStart[d(e)+1]++;for(let e=0;e<this.cols*this.rows;e++)this.cellStart[e+1]+=this.cellStart[e];this.cellWindows=new Int32Array(i);let f=this.cellStart.slice(0,-1);for(let e=0;e<i;e++)this.cellWindows[f[d(e)]++]=e;this.span=Math.ceil((n+8)/Ms);let p=this.mostInReach()||1;this.mesh=new Hn(Ks(),new T({vertexColors:!0,name:js}),p),this.mesh.instanceMatrix.setUsage(r),this.mesh.count=0,this.mesh.castShadow=!1,this.mesh.receiveShadow=!0,this.mesh.frustumCulled=!1,e.add(this.mesh)}get capacity(){return this.mesh.instanceMatrix.count}get filledAt(){return{x:this.filledX,z:this.filledZ}}update(e,t){if(Math.hypot(e-this.filledX,t-this.filledZ)<8)return;this.filledX=e,this.filledZ=t;let n=this.windows,r=this.radiusM+8,i=Math.floor(e/Ms)-this.x0,a=Math.floor(t/Ms)-this.z0,o=this.capacity,s=0;for(let c=Math.max(0,a-this.span);c<=Math.min(this.rows-1,a+this.span);c++)for(let a=Math.max(0,i-this.span);a<=Math.min(this.cols-1,i+this.span);a++){let i=c*this.cols+a;for(let a=this.cellStart[i];a<this.cellStart[i+1]&&s<o;a++){let i=this.cellWindows[a]*6;Math.hypot(n[i]-e,n[i+2]-t)>r||(Js.set(n[i],n[i+1],n[i+2]),Ys.setFromAxisAngle(Zs,n[i+3]),Xs.set(n[i+4],n[i+5],1),this.mesh.setMatrixAt(s++,qs.compose(Js,Ys,Xs)))}}if(this.mesh.count=s,!s)return;let c=this.mesh.instanceMatrix;c.clearUpdateRanges(),c.addUpdateRange(0,s*16),c.needsUpdate=!0}mostInReach(){let{cols:e,rows:t,span:n}=this,r=new Int32Array((e+1)*(t+1)),i=(t,n)=>r[n*(e+1)+t];for(let n=0;n<t;n++)for(let t=0;t<e;t++){let a=n*e+t;r[(n+1)*(e+1)+t+1]=this.cellStart[a+1]-this.cellStart[a]+i(t,n+1)+i(t+1,n)-i(t,n)}let a=0;for(let r=0;r<t;r++)for(let o=0;o<e;o++){let s=Math.max(0,o-n),c=Math.max(0,r-n),l=Math.min(e,o+n+1),u=Math.min(t,r+n+1);a=Math.max(a,i(l,u)-i(s,u)-i(l,c)+i(s,c))}return a}},$s=Ro,ec=Mo,tc=.04,nc=.07,rc=.08,ic=.2,ac=.28,oc=.08,sc=.05,cc=.045,lc=.065,uc=.5,dc=.15,fc=.05,pc=`#f1efe8`,mc=`#5b5d5b`,hc=[`#4f5e4e`,`#45566a`,`#5e5148`,`#9c3a2c`,`#899786`].map(t=>e(t)),gc=.07,_c=.16,vc=.35,yc=.15,bc=.06,xc=[`#9c3a2c`,`#9c3a2c`,`#a8452f`,`#e8e2d2`,`#e8e2d2`,`#d9b65a`,`#cfc8b8`,`#8d9a8f`],Sc=[`#c9c5bb`,`#b8b3a6`,`#d6d0c0`,`#a7aeb0`],Cc=`#4d4a48`,wc=`#a8573f`,Tc=.35;function Ec(e,t){let n=uo(e.p)>450?Sc:xc;return{wall:n[Math.floor(po(t,`wall`)*n.length)],roof:po(t,`roof`)<Tc?Cc:wc}}function Dc(t,n,r,{maxAnisotropy:i,skip:a=[],flatWalls:o=!1,boardSeams:c=!1,toonWindows:l=!1,windowFramesM:u=0,litWindows:d,windowSpill:f,streetAt:p,noDoorAt:m=[],shopfronts:h}){let g=e=>a.some(t=>io(e,t.x,t.z)),_=(e,n)=>t.heightAt(e,n),v=(()=>{let e=document.createElement(`canvas`);e.width=e.height=128;let t=e.getContext(`2d`),n=e=>e/$s*128,r=e=>128-e/ec*128;t.translate(n($s/2-1.3),0),t.fillStyle=`#f1efe8`;let a=Po+No,o=.08,s=.07,c=Po+.815;t.fillRect(n(.8),r(a),n(1),r(Po)-r(a)),t.fillStyle=l?Ps:`#26323a`,t.fillRect(n(.88),r(a-o),n(1-2*o),r(Po+o)-r(a-o)),l||(t.fillStyle=`#f1efe8`,t.fillRect(n(1.3-s/2),r(a-o),n(s),r(Po+o)-r(a-o)),t.fillRect(n(.88),r(c+s/2),n(1-2*o),r(c-s/2)-r(c+s/2)));let u=t.getImageData(0,0,128,128).data,d=[0,0,0],f=0;for(let e=0;e<u.length;e+=4)if(u[e+3]>0){for(let t=0;t<3;t++)d[t]+=u[e+t];f++}let p=d.map(e=>Math.round(e/Math.max(f,1))),m=new Uint8Array(u.length);for(let e=0;e<128;e++){let t=e*128*4,n=(127-e)*128*4;for(let e=0;e<512;e+=4){let r=u[t+e+3];for(let i=0;i<3;i++)m[n+e+i]=r>0?u[t+e+i]:p[i];m[n+e+3]=r}}let h=new se(m,128,128);return h.wrapS=h.wrapT=It,h.colorSpace=St,h.anisotropy=i,h.magFilter=Vt,h.minFilter=fe,h.generateMipmaps=!0,h.needsUpdate=!0,h})(),y=new M,b=new M,x=new M,S={wall:y,wallFoot:x,roof:b},C=e(pc),w=e(mc),E=(e,...[t,n,r,i,a,o,s,c])=>e.push(t,a,n,r,s,i,r,c,i,t,a,n,r,c,i,t,o,n),D=(e,t,n,...r)=>{let[i,a,o]=r,s=a[0]-i[0],c=a[1]-i[1],l=a[2]-i[2],u=o[0]-i[0],d=o[1]-i[1],f=o[2]-i[2],p=(c*f-l*d)*n[0]+(l*u-s*f)*n[1]+(s*d-c*u)*n[2];for(let n of p>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2])e(r[n][0],r[n][1],r[n][2],t)},O=[0,1,0],A=[0,-1,0],j=(e,t,n,r,i,a,o)=>{let s=a/2,c=[[t-s,n-s],[t-s,n+s],[t+s,n+s],[t+s,n-s]],l=[];for(let e=0;e<4;e++){let t=c[e],n=c[(e+1)%4];E(l,t[0],t[1],n[0],n[1],r,i,r,i)}l.push(t-s,i,n-s,t+s,i,n+s,t+s,i,n-s,t-s,i,n-s,t-s,i,n+s,t+s,i,n+s);for(let t=0;t<l.length;t+=3)e(l[t],l[t+1],l[t+2],o)},ee=({building:e},t)=>{let{wall:r,roof:i}=n[t];return y.set(e.colour||r).convertSRGBToLinear(),b.set(i).convertSRGBToLinear(),g(e.p)?null:(x.copy(y).multiplyScalar(o?1:.62),S)},te=e=>Ss(e)&&!g(e.building.p),ne=e=>e.building.g&&te(e)?yc:0,re=({building:e,area:t})=>c&&!e.k&&t<=450&&!g(e.p),ie=e=>{let t=e.length,n=Array(t).fill(0),r=e.map((n,r)=>{let i=e[(r+1)%t],a=Math.hypot(i.x-n.x,i.z-n.z);return a<.001?null:{ux:(i.x-n.x)/a,uz:(i.z-n.z)/a,len:a}}),i=(e,t)=>e.ux*t.ux+e.uz*t.uz>.999,a=e=>{for(let n=1;n<t;n++){let i=r[(e-n+t)%t];if(i)return i}return null},o=Math.max(0,r.findIndex((e,t)=>{let n=a(t);return e&&n&&!i(e,n)})),s=0,c=null;for(let e=0;e<t;e++){let a=(o+e)%t,l=r[a];l&&(n[a]=c&&i(l,c)?s:0,s=n[a]+l.len/ic,c=l)}return n},ae=({bp:e,bu:t},n,r,i,a,o,s,c,l,u)=>{let d=s+o/ic;E(e,n.x+i*.02,n.z+a*.02,r.x+i*.02,r.z+a*.02,c,l,c,u),t.push(s,0,d,0,d,1,s,0,d,1,s,1)},oe=(e,{ring:t,yAt:n,base:r,winding:i})=>{let a=ie(t);for(let o=0;o<t.length;o++){let s=t[o],c=t[(o+1)%t.length],l=Math.hypot(c.x-s.x,c.z-s.z);l<.001||ae(e,s,c,i*(c.z-s.z)/l,-i*(c.x-s.x)/l,l,a[o],r,n(s),n(c))}},N=(t,n,r,i,a,o,s)=>{if(!te(t)){re(t)&&oe(r,t);return}let{building:c,area:g,ring:v,yAt:x,roofY:S,base:T,top:k,hi:ee,winding:M}=t,ne=v.length,{yb:se,yt:N,rows:ce}=Lo(ee,k),le=a?d:void 0,ue=a?f:void 0,de=0,fe=(e,t)=>{let n=Math.hypot(t.x-e.x,t.z-e.z)||1;return[M*(t.z-e.z)/n,-M*(t.x-e.x)/n]},pe=re(t)?ie(v):null,me=p&&!h?.has(s)&&!m.some(e=>io(c.p,e.x,e.z))?vs(t,p(c.p),o):null,he=h?.get(s),ge=me&&ys(t,me);for(let e=0;e<ne;e++){let a=v[e],s=v[(e+1)%ne],d=s.x-a.x,f=s.z-a.z,p=Math.hypot(d,f);if(p<.001)continue;let m=p<.4,h=d/p,k=f/p,j=M*k,te=-M*h,re=fe(v[(e+ne-1)%ne],a),ie=fe(s,v[(e+2)%ne]),oe=(e,t,n)=>-n/Math.max(.3,1+j*e[0]+te*e[1])*(e[0]*h+e[1]*k)*t,_e=(e,t=!0)=>{let n=t?oe(re,1,e):0,r=t?oe(ie,-1,e):0;return[a.x+j*e-h*n,a.z+te*e-k*n,s.x+j*e+h*r,s.z+te*e+k*r]},ve=e=>p+oe(re,1,e)+oe(ie,-1,e)>0,ye=!!he&&[a,s].every(e=>{let t=e.x-he.ax,n=e.z-he.az,r=t*he.ux+n*he.uz;return Math.abs(t*he.nx+n*he.nz)<sc&&r>-.05&&r<he.len+sc}),be=Uo(p,g>450);if(be){let e=be.count,[n,o,s,c]=_e(tc,!1),l=n+h*be.start,d=o+k*be.start,f=s-h*be.start,p=c-k*be.start;if(M>0?E(r.wp,f,p,l,d,se,N,se,N):E(r.wp,l,d,f,p,se,N,se,N),r.wu.push(0,0,e,0,e,ce,0,0,e,ce,0,ce),le||u||ue){let n=be.tile,r=(N-se)/ce,o=Math.atan2(j,te);for(let s=0;s<e;s++)for(let e=0;e<ce;e++){let c=be.start+(s+.5)*n,l=se+(e+(Po+No/2)/ec)*r,d=de++,f=t.centre,p=(1-2*rc)*n/$s;ye&&e===0||(e===0&&ue?.add(a.x+h*c,a.z+k*c,j,te,h,k,p,f,d),le?.add(a.x+h*c+j*nc,l,a.z+k*c+te*nc,h,k,p/2,(No-2*rc)*r/ec/2,f,d),u&&i.push(a.x+h*c+j*tc,l,a.z+k*c+te*tc,o,n*1/$s,r*No/ec))}}}let P=x(a),xe=x(s),F=ee+Wo,[Se,Ce,we,Te]=_e(oc),Ee=[j,0,te];if(pe){let t=c.g?ve(vc)?yc:0:.22;ae(r,a,s,j,te,p,pe[e],F,P-t,xe-t)}D(n,w,Ee,[Se,T,Ce],[we,T,Te],[we,F,Te],[Se,F,Ce]),D(n,w,O,[a.x,F,a.z],[s.x,F,s.z],[we,F,Te],[Se,F,Ce]);let I=me?.wall===e?me.along:null;if(I!==null){let e=(e,t,n)=>[a.x+h*e+j*t,n,a.z+k*e+te*t],t=ts/2,r=1/2,i=is/2,[s,,c]=e(I,uc,0),l=Math.min(_(s,c),F-dc)-fc;if(D(n,C,Ee,e(I-t,cc,F),e(I+t,cc,F),e(I+t,cc,F+ns+rs),e(I-t,cc,F+ns+rs)),D(n,hc[Math.floor(o*997)%hc.length],Ee,e(I-r,lc,F),e(I+r,lc,F),e(I+r,lc,F+ns),e(I-r,lc,F+ns)),D(n,w,O,e(I-i,oc,F),e(I+i,oc,F),e(I+i,uc,F),e(I-i,uc,F)),D(n,w,Ee,e(I-i,uc,l),e(I+i,uc,l),e(I+i,uc,F),e(I-i,uc,F)),D(n,w,[h,0,k],e(I+i,oc,l),e(I+i,uc,l),e(I+i,uc,F),e(I+i,oc,F)),D(n,w,[-h,0,-k],e(I-i,oc,l),e(I-i,uc,l),e(I-i,uc,F),e(I-i,oc,F)),ge){let t=F+cs,r=ss/2,i=cc,a=t+ls[ge.kind];if(D(n,C,A,e(I-r,i,t),e(I+r,i,t),e(I+r,1,t),e(I-r,1,t)),ge.kind===os.GABLE){let o=ls[os.GABLE];D(n,b,[-h*o,r,-k*o],e(I-r,i,t),e(I,i,a),e(I,1,a),e(I-r,1,t)),D(n,b,[h*o,r,k*o],e(I+r,i,t),e(I,i,a),e(I,1,a),e(I+r,1,t)),D(n,C,Ee,e(I-r,1,t),e(I+r,1,t),e(I,1,a),e(I,1,a))}else{D(n,b,O,e(I-r,i,a),e(I+r,i,a),e(I+r,1,a),e(I-r,1,a)),D(n,C,Ee,e(I-r,1,t),e(I+r,1,t),e(I+r,1,a),e(I-r,1,a));for(let o of[-1,1])D(n,C,[o*h,0,o*k],e(I+o*r,i,t),e(I+o*r,1,t),e(I+o*r,1,a),e(I+o*r,i,a))}}}if(c.g&&ve(vc)){let[e,t,r,i]=_e(vc),o=Math.min(P,S({x:e,z:t})),c=Math.min(xe,S({x:r,z:i}));D(n,b,O,[a.x,P,a.z],[s.x,xe,s.z],[r,c,i],[e,o,t]),D(n,C,Ee,[e,o,t],[r,c,i],[r,c-yc,i],[e,o-yc,t]),D(n,C,A,[a.x,P-yc,a.z],[s.x,xe-yc,s.z],[r,c-yc,i],[e,o-yc,t])}else if(c.g)D(n,y,Ee,[a.x,P-yc,a.z],[s.x,xe-yc,s.z],[s.x,xe,s.z],[a.x,P,a.z]);else{let[e,t,r,i]=_e(bc),o=-.22;D(n,C,Ee,[e,P+o,t],[r,xe+o,i],[r,xe+.02,i],[e,P+.02,t]),D(n,C,A,[a.x,P+o,a.z],[s.x,xe+o,s.z],[r,xe+o,i],[e,P+o,t]),D(n,C,O,[a.x,P+.02,a.z],[s.x,xe+.02,s.z],[r,xe+.02,i],[e,P+.02,t])}if(m)continue;let De=l?_c:gc,Oe=_e(De);for(let[t,r,i]of[[a,v[(e+ne-1)%ne],1],[s,v[(e+2)%ne],-1]]){let e=i>0?t.x-r.x:r.x-t.x,a=i>0?t.z-r.z:r.z-t.z,o=Math.hypot(e,a)||1;if(Math.abs((e*k-a*h)/o)<.3)continue;let s=Math.min(l?_c:.18,p/2),u=Oe[i>0?0:2],d=Oe[i>0?1:3],f=t.x+h*s*i,m=t.z+k*s*i,g=x(t)-(c.g?yc:.2);D(n,C,Ee,[u,F,d],[f+j*De,F,m+te*De],[f+j*De,g,m+te*De],[u,g,d]),D(n,C,[h*i,0,k*i],[f,F,m],[f+j*De,F,m+te*De],[f+j*De,g,m+te*De],[f,g,m])}}if(c.g){let[t,r,i,a]=c.g,o=t+(i-t)*.3,s=r+(a-r)*.3,l=x({x:o,z:s});io(c.p,o,s)&&j(n,o,s,l-.6,l+.9,.6,_(o,s)*7%1<.5?e(`#8a3b2d`):e(`#d8d2c4`))}},ce=new T({name:As,vertexColors:!0,side:2}),le=new T({map:v,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),ue=(e,t,n)=>{let r=new s;return r.setAttribute(`position`,new at(e,3)),r.setAttribute(`uv`,new at(t,2)),new V(r,n)},de=c?(()=>{let e=document.createElement(`canvas`);e.width=32,e.height=4;let t=e.getContext(`2d`);t.globalAlpha=ac,t.fillStyle=`#${kt.toString(16).padStart(6,`0`)}`,t.fillRect(0,0,2,4);let n=new pe(e);return n.colorSpace=St,n.wrapS=n.wrapT=It,n.anisotropy=i,new k({map:n,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})})():null;return(e,n,i=!1)=>{let a={wp:[],wu:[],bp:[],bu:[]},o=[],s=[],c=new ks({b:e},t,{material:ce,colours:ee,extra:(e,t,n)=>N(e,t,a,o,i,r[n],n),wallDrop:ne,indices:n}).meshes;for(let e of c)e.userData[Un]=!0,e.userData[Bn]=!0,e.userData[Nt]=!0,s.push(e);if(a.wp.length){let e=ue(a.wp,a.wu,le);e.geometry.computeVertexNormals(),e.receiveShadow=!0,e.renderOrder=-1,s.push(e)}if(de&&a.bp.length){let e=ue(a.bp,a.bu,de);e.renderOrder=-2,s.push(e)}return{objects:s,frames:o}}}var Oc=e=>({p:e.p.slice(),h:e.h,g:e.g?.slice(),colour:e.colour}),kc=(e,t)=>e===t||!!e&&!!t&&e.length===t.length&&e.every((e,n)=>e===t[n]),Ac=(e,t)=>e.h===t.h&&e.colour===t.colour&&kc(e.p,t.p)&&kc(e.g,t.g);function jc(e){let{x0:t,x1:n,z0:r,z1:i}=oo(e.p);return ws((t+n)/2,(r+i)/2)}var Mc=e=>e.k?{wall:e.k===2?`#9c3a2c`:`#efece3`,roof:e.k===2?`#a8573f`:`#3f4447`}:null;function Nc(e){let{x0:t,x1:n,z0:r,z1:i}=oo(e.p);return _s({centre:{x:(t+n)/2,z:(r+i)/2}})}var Pc=class{scene;paintByIndex;doorRollByIndex;chunkByIndex=[];meshesByChunk=new Map;framesByChunk=new Map;indicesByChunk=new Map;drawn;draw;windowFramesM;near=null;constructor(e,t,n,r,{rnd:i,pick:a,baseCount:o,...s}){this.scene=e,this.windowFramesM=s.windowFramesM??0,this.paintByIndex=t.map((e,t)=>Mc(e)??(t>=o?Ec(e,n[t]):{wall:a(uo(e.p)>450?Sc:xc),roof:i()<Tc?Cc:wc})),this.doorRollByIndex=t.map(Nc),this.draw=Dc(r,this.paintByIndex,this.doorRollByIndex,s),this.drawn=t.map(Oc),t.forEach((e,t)=>{this.join(t,jc(e))});for(let e of this.indicesByChunk.keys())this.redraw(t,e,!0);s.litWindows?.finish(e),this.windowFramesM&&this.refillFrames()}get frames(){return this.near}update(e,t){let n=[],r=new Set;for(let t=e.length;t<this.drawn.length;t++){let e=this.indicesByChunk.get(this.chunkByIndex[t])??[];e.splice(e.indexOf(t),1),r.add(this.chunkByIndex[t])}this.drawn.length=Math.min(this.drawn.length,e.length),this.paintByIndex.length=this.doorRollByIndex.length=this.chunkByIndex.length=this.drawn.length,e.forEach((e,i)=>{let a=this.drawn[i];if(a&&Ac(a,e))return;n.push(i),a?r.add(this.chunkByIndex[i]):(this.paintByIndex[i]=Mc(e)??Ec(e,t[i]),this.doorRollByIndex[i]=Nc(e));let o=jc(e);this.chunkByIndex[i]!==o&&this.join(i,o),r.add(o),this.drawn[i]=Oc(e)});for(let t of r)this.redraw(e,t);return this.windowFramesM&&r.size&&this.refillFrames(),n}join(e,t){let n=this.chunkByIndex[e];if(n!==void 0){let t=this.indicesByChunk.get(n)??[];t.splice(t.indexOf(e),1)}let r=this.indicesByChunk.get(t)??[],i=r.findIndex(t=>t>e);r.splice(i<0?r.length:i,0,e),this.indicesByChunk.set(t,r),this.chunkByIndex[e]=t}redraw(e,t,n=!1){for(let e of this.meshesByChunk.get(t)??[])this.scene.remove(e),e.traverse(e=>e.geometry?.dispose());let r=this.indicesByChunk.get(t)??[];if(!r.length){this.meshesByChunk.delete(t),this.framesByChunk.delete(t);return}let{objects:i,frames:a}=this.draw(e,r,n);this.scene.add(...i),this.meshesByChunk.set(t,i),this.framesByChunk.set(t,a)}refillFrames(){let e=this.near?.filledAt;this.near&&(this.scene.remove(this.near.mesh),this.near.mesh.geometry.dispose(),this.near.mesh.dispose(),this.near.mesh.material.dispose());let t=[...this.framesByChunk.values()].flat();this.near=t.length?new Qs(this.scene,new Float32Array(t),{radiusM:this.windowFramesM}):null,e&&this.near?.update(e.x,e.z)}};new R,new R,new R,new g,new g,new u,new u,new An,new R,new R(0,1,0),vo.gateHalf+.6,new T({vertexColors:!0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),new k({colorWrite:!1,depthWrite:!1,shadowSide:0});function Fc(){let e=Oe(`#2f4f7f`,`#2f4f7f`,`#b8322a`,!1,!0);return e.add(new V(me([[.29,.04,.16,0,1.74,-.21,`#b8322a`],[.27,.12,.06,0,1.52,-.15,`#b9b4aa`]]),N)),e}new An,new vt(0,0,0,`YXZ`),new R,{LOW:`low`,HIGH:`high`}.HIGH,120 .toFixed(1),.9878.toFixed(4),.8.toFixed(2),6e-4.toFixed(5),.3.toFixed(2),(.3/120).toFixed(5),.011.toFixed(4),Math.cos(.0165).toFixed(6),.88.toFixed(2),(0,String.raw)`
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
}`;var Ic=2048,Lc=new R(-.55,.75,.37).normalize(),Rc=2,zc=1.5;function Bc(e,t){return Math.min(t||1,e?zc:Rc)}function Vc(e,t){e.setPixelRatio(t),e.shadowMap.enabled=!0,e.shadowMap.type=1,e.outputColorSpace=St,e.toneMapping=4,e.toneMappingExposure=1}function Hc(t){let n=new Xt(16777215,e(10134922),.62*we),r=new De(e(16774365),.95*we);return r.castShadow=!0,r.shadow.mapSize.set(Ic,Ic),Object.assign(r.shadow.camera,{left:-t,right:t,top:t,bottom:-t}),r.shadow.bias=-6e-4,r.shadow.normalBias=t/Ic,r.shadow.radius=1.25,{hemi:n,sun:r}}var Uc={PLAYER:`player`,TRAFFIC:`traffic`,PEOPLE:`people`,CATS:`cats`,POLICE:`police`,PHYSICS:`physics`,CAR_MESHES:`car-meshes`,CROWD_MESHES:`crowd-meshes`,LIGHTS:`lights`,EFFECTS:`effects`,RAGDOLLS:`ragdolls`,AUDIO:`audio`,CAMERA:`camera`,HUD:`hud`,SCENE_WALK:`scene-walk`,RENDER:`render`,OTHER:`other`},Wc=Object.values(Uc);Object.fromEntries(Wc.map((e,t)=>[e,t]));var Gc=1e4,Kc=.001,qc=new R,Jc=new R,Yc=new R,Xc=new R,Zc=e=>`${Math.round(e.x*Gc)},${Math.round(e.y*Gc)},${Math.round(e.z*Gc)}`;function Qc(e,t,{noFeet:n=!1},r){let i=e.getAttribute(`position`),a=e.getIndex(),o=a?a.count:i.count,s=Math.cos(ce.DEG2RAD*t),c=new Map,l=e=>a?a.getX(e):e,u=[``,``,``],d=[0,0,0];for(let e=0;e+2<o;e+=3)if(qc.fromBufferAttribute(i,l(e)),Jc.fromBufferAttribute(i,l(e+1)),Yc.fromBufferAttribute(i,l(e+2)),u[0]=Zc(qc),u[1]=Zc(Jc),u[2]=Zc(Yc),u[0]!==u[1]&&u[1]!==u[2]&&u[2]!==u[0]){d[0]=qc.y,d[1]=Jc.y,d[2]=Yc.y,Ut.getNormal(qc,Jc,Yc,Xc);for(let t=0;t<3;t++){let i=(t+1)%3,a=`${u[t]}_${u[i]}`,o=`${u[i]}_${u[t]}`,l=c.get(o),f=l||(n?c.get(a):null);f?((l?1:-1)*(f.nx*Xc.x+f.ny*Xc.y+f.nz*Xc.z)<=s&&r(f.t,f.j,e,t),n?(c.delete(o),c.delete(a)):c.set(o,null)):c.has(a)||c.set(a,{t:e,j:t,nx:Xc.x,ny:Xc.y,nz:Xc.z,topY:Math.max(d[t],d[i]),apexY:d[(t+2)%3]})}}for(let e of c.values())e&&(!n||e.apexY<=e.topY+Kc)&&r(e.t,e.j,-1,-1)}function $c(e,t,n={}){let r=e.getAttribute(`position`),i=e.getIndex(),a=[],o=e=>i?i.getX(e):e;Qc(e,t,n,(e,t)=>{qc.fromBufferAttribute(r,o(e+t)),Jc.fromBufferAttribute(r,o(e+(t+1)%3)),a.push(qc.x,qc.y,qc.z,Jc.x,Jc.y,Jc.z)});let c=new s;return c.setAttribute(`position`,new at(a,3)),c}function el(e,t,n={}){if(e.hasAttribute(`inkEdge`)||!tl(e))return!1;let r=e.getIndex(),i=r?r.count:e.getAttribute(`position`).count,a=new Uint8Array(Math.floor(i/3)),o=new Uint8Array(a.length);if(Qc(e,t,n,(e,t,n,r)=>{a[e/3]|=1<<t,n>=0?a[n/3]|=1<<r:o[e/3]|=1<<t}),r){let t=e.toNonIndexed(),n=[e.index,...Object.values(e.attributes)];e.setIndex(null);for(let n of Object.keys(t.attributes))e.setAttribute(n,t.getAttribute(n));e.morphAttributes=t.morphAttributes;for(let e of n)e instanceof Wt&&e.dispose()}let s=new Uint8Array(i*4);for(let e=0;e+2<i;e+=3){let t=a[e/3],n=o[e/3]*32;for(let r=0;r<3;r++){let i=(e+r)*4;s[i+r]=255,s[i+3]=n;for(let e=0;e<3;e++)t&1<<e||(s[i+(e+2)%3]=255)}}return e.setAttribute(Fn,new Wt(s,4,!0)),!0}function tl(e){return!Object.values(e.morphAttributes).some(e=>e.length>0)&&!Object.values(e.attributes).some(e=>e.isInstancedBufferAttribute||e.isInterleavedBufferAttribute&&e.data instanceof Pn)}var nl=[9,45,132,255],rl=32,il=[[.125,nl[0]],[.375,nl[1]],[.625,nl[2]],[1-.5/rl,nl[3]]],al={paint:nl,rubber:[9,26,52,82],metal:[30,200,70,255],glass:[12,28,50,165],lamp:[110,130,150,180],house:[9,32,72,125,185,255],ground:Array.from({length:rl},(e,t)=>{let n=(t+.5)/rl;if(n<=il[0][0])return il[0][1];let r=il.findIndex(([e])=>e>=n),[i,a]=il[r-1],[o,s]=il[r];return Math.round(a+(n-i)/(o-i)*(s-a))})},ol=1.22,sl=.4,cl=.67,ll=20,ul=`inkSmall`,dl=new R,fl=e=>(e instanceof T||e instanceof ie||e instanceof Ve)&&(e.onBeforeCompile===te.prototype.onBeforeCompile||c(e)),pl=e=>!e.transparent&&!e.alphaTest,ml=e=>Array.isArray(e)?e.every(pl):pl(e),hl=e=>e.transparent;function gl(e){let t=e.name.toLowerCase();return t===`ground relief`?`ground`:t===`house shells`?`house`:/glass|glazing|window/.test(t)?`glass`:/lamp|lens|beam|indicator|reflector/.test(t)?`lamp`:/rubber|tire|tyre|weatherstrip/.test(t)?`rubber`:/chrome|alloy/.test(t)||e instanceof Ve&&e.metalness>=.5?`metal`:`paint`}function _l(e=nl){let t=new se(Uint8Array.from(e),e.length,1,_t);return t.minFilter=n,t.magFilter=n,t.needsUpdate=!0,t}var vl=class{renderer;gradients=new Map;toons=new WeakMap;toonArrays=new WeakMap;inkGeometries=new WeakMap;footlessInkGeometries=new WeakMap;inkChecked=new WeakSet;inkNearM;inkOn=!0;eye=new R;inkMaterial;pullInk=e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>\nmvPosition.xyz *= ${.999.toFixed(6)};\ngl_Position = projectionMatrix * mvPosition;`)};swapped=[];originals=[];lights=[];intensities=[];makeScreenInk;lap;screenInk=null;screenInkCamera=null;screenInkFailed=!1;drawsScreenInk=!1;inkKinds=new WeakMap;unbakeableInk=new WeakSet;markForScreenInk(e,t){if(!this.drawsScreenInk)return;let n=e.material;if(!n)return;let r=Array.isArray(n)?n.some(hl):hl(n);e.userData[nt]=+!r;let i=je.NONE;if(t&&e instanceof V&&ml(e.material)){let t=this.inkKinds.get(e);t===void 0?(i=this.isSmall(e)?je.SMALL:je.ANY_DISTANCE,this.inkKinds.set(e,i)):i=t}let a=e.userData.inkPassKind===je.NONE&&i!==je.NONE&&e.geometry.hasAttribute(`inkEdge`);if(e.userData[lt]=i,a)this.rebuildShaders(e.material);else if(i!==je.NONE){let{geometry:t,material:n}=e;if(t.hasAttribute(`inkEdge`)||this.unbakeableInk.has(t))return;if(!el(t,34,{noFeet:!!e.userData.toonInkNoFeet})){this.unbakeableInk.add(t);return}this.rebuildShaders(n)}}rebuildShaders(e){for(let t of Array.isArray(e)?e:[e]){t.needsUpdate=!0;let e=this.toons.get(t);e&&(e.needsUpdate=!0)}}isSmall(e){return e.geometry.boundingSphere||e.geometry.computeBoundingSphere(),e.updateWorldMatrix(!0,!1),!e.userData.toonInkAnyDistance&&(e.geometry.boundingSphere?.radius??0)*e.matrixWorld.getMaxScaleOnAxis()<ll}addInk(e){if(!ml(e.material))return;let t=!!e.userData[Bn],n=t?this.footlessInkGeometries:this.inkGeometries,r=this.isSmall(e),i=n.get(e.geometry);i||(i=$c(e.geometry,34,{noFeet:t}),i.computeBoundingSphere(),n.set(e.geometry,i),this.disposeWith(n,e.geometry,i));let a=new o(i,this.inkMaterial);a.renderOrder=10,a.raycast=()=>{},r&&(a.userData[ul]=!0),e.add(a),a.updateWorldMatrix(!1,!1)}visit(e,t){if(!e.visible&&!e.userData[ul])return;let n=t||!!e.userData.toonInk;this.swapIn(e,n);let{children:r}=e;for(let e=0;e<r.length;e++)this.visit(r[e],n)}swapIn(e,t){if(e.userData[ul]){if(!this.inkOn)return;let t=e.geometry.boundingSphere,n=0;t?(dl.copy(t.center).applyMatrix4(e.matrixWorld),n=t.radius*e.matrixWorld.getMaxScaleOnAxis()):dl.setFromMatrixPosition(e.matrixWorld),e.visible=dl.distanceTo(this.eye)-n<this.inkNearM+(e.visible?5:0);return}if(this.makeScreenInk?this.markForScreenInk(e,t):this.inkOn&&t&&e instanceof V&&!(e instanceof Hn)&&!this.inkChecked.has(e)&&(this.inkChecked.add(e),this.addInk(e)),e instanceof Xt?this.scaleLight(e,sl):e instanceof De&&this.scaleLight(e,ol),!(e instanceof V))return;let n=e.material,r=this.toonFor(n);r!==n&&(this.swapped.push(e),this.originals.push(n),e.material=r)}constructor(t,{coarse:n=!1,screenInk:r,lap:i}={}){this.renderer=t,this.makeScreenInk=r??null,this.lap=i??null,this.inkMaterial=new be({color:e(kt),transparent:!0,opacity:cl,depthWrite:!1}),this.inkMaterial.onBeforeCompile=this.pullInk,this.inkNearM=n?40:60}set ink(e){this.inkOn=e,this.inkMaterial.visible=e}render(e,t){let n=e.matrixWorldAutoUpdate;n&&e.updateMatrixWorld(),t.updateWorldMatrix(!0,!1),this.eye.setFromMatrixPosition(t.matrixWorld);try{e.matrixWorldAutoUpdate=!1;let n=this.inkOn?this.screenInkFor(e,t):null;this.drawsScreenInk=n!==null,this.visit(e,!1),this.lap?.(Uc.SCENE_WALK),n&&this.drewScreenInk(n)||this.renderer.render(e,t),this.lap?.(Uc.RENDER)}finally{e.matrixWorldAutoUpdate=n;for(let e=0;e<this.swapped.length;e++)this.swapped[e].material=this.originals[e];for(let e=0;e<this.lights.length;e++)this.lights[e].intensity=this.intensities[e];this.swapped.length=0,this.originals.length=0,this.lights.length=0,this.intensities.length=0,this.lap?.(Uc.SCENE_WALK)}}screenInkFor(e,t){if(!this.makeScreenInk||this.screenInkFailed||!(t instanceof ot))return null;if(this.screenInk&&this.screenInkCamera!==t){try{this.screenInk.dispose()}catch(e){return this.giveUpScreenInk(e),null}this.screenInk=null}if(!this.screenInk){try{this.screenInk=this.makeScreenInk(e,t)}catch(e){return this.giveUpScreenInk(e),null}this.screenInkCamera=t}return this.screenInk}drewScreenInk(e){try{return e.render(),!0}catch(e){return this.giveUpScreenInk(e),!1}}giveUpScreenInk(e){console.warn(`Ink pass failed: the world is drawn without ink`,e),this.screenInkFailed=!0;try{this.screenInk?.dispose()}catch{}this.screenInk=null,this.screenInkCamera=null}disposeWith(e,t,n){let r=()=>{t.removeEventListener(`dispose`,r),e.delete(t),n.dispose()};t.addEventListener(`dispose`,r)}scaleLight(e,t){this.lights.push(e),this.intensities.push(e.intensity),e.intensity*=t}toonFor(e){if(!Array.isArray(e))return this.toonForOne(e);let t=this.toonArrays.get(e);if(!t)t=e.map(e=>this.toonForOne(e)),this.toonArrays.set(e,t);else for(let n=0;n<e.length;n++)t[n]=this.toonForOne(e[n]);return t}toonForOne(e){if(!fl(e))return e;let t=this.toons.get(e);return t||(t=this.createToon(e),this.toons.set(e,t)),t.color.copy(e.color),t.emissive.copy(e.emissive),t.emissiveIntensity=e.emissiveIntensity,t.opacity=e.opacity,t.visible=e.visible,B(t,c(e)),t}gradientFor(e){let t=this.gradients.get(e);return t||(t=_l(al[e]),e===`ground`&&(t.minFilter=t.magFilter=Vt),this.gradients.set(e,t)),t}createToon(e){let t=gl(e),n=new Xe({name:e.name,gradientMap:this.gradientFor(t),map:e.map,alphaMap:e.alphaMap,normalMap:e.normalMap,emissiveMap:e.emissiveMap,vertexColors:e.vertexColors,side:e.side,forceSinglePass:e.forceSinglePass,transparent:e.transparent,alphaTest:e.alphaTest,depthWrite:e.depthWrite,depthTest:e.depthTest,polygonOffset:e.polygonOffset,polygonOffsetFactor:e.polygonOffsetFactor,polygonOffsetUnits:e.polygonOffsetUnits,fog:e.fog,clippingPlanes:e.clippingPlanes,clipIntersection:e.clipIntersection,clipShadows:e.clipShadows});return n.flatShading=e.flatShading,t===`ground`&&n.normalScale.copy(e.normalScale),e.addEventListener(`dispose`,()=>n.dispose()),n}},yl=256,bl=128,xl=128,Sl=`#c4261b`,Cl=`#f6c21c`,wl=[`#4b5a2f`,`#2c3320`],Tl=46,El={STRIPES:`stripes`,FLAMES:`flames`,CAMO:`camo`},Dl=new Map;function Ol(e,t,n,r){let i=Dl.get(e);if(!i){let a=document.createElement(`canvas`);a.width=t,a.height=n,r(a.getContext(`2d`)),i=new pe(a),i.colorSpace=St,i.anisotropy=4,Dl.set(e,i)}return i}var kl=e=>Al(e)>.55?`#14161a`:`#f2f3f5`;function Al(e){let t=Number.parseInt(e.slice(1),16);return(.2126*(t>>16)+.7152*(t>>8&255)+.0722*(t&255))/255}function jl(e,t){return Ol(`${e}:${t}`,yl,bl,n=>{if(n.fillStyle=t,n.fillRect(0,0,yl,bl),e===El.STRIPES)n.fillStyle=kl(t),n.fillRect(0,bl*.34,yl,bl*.11),n.fillRect(0,bl*.55,yl,bl*.11);else if(e===El.FLAMES)for(let[e,t]of[[Sl,1],[Cl,.6]]){n.fillStyle=e;for(let e=0;e<4;e++){let r=bl*(.15+.22*e),i=yl*(.55+.12*(e*3%4))*t,a=bl*.15*t;n.beginPath(),n.moveTo(yl,r-a),n.quadraticCurveTo(yl-i*.5,r-a*.6,yl-i,r+a*.2),n.quadraticCurveTo(yl-i*.45,r+a*.5,yl,r+a),n.closePath(),n.fill()}}else{let e=7,t=()=>(e=e*16807%2147483647,e/2147483647);for(let e=0;e<Tl;e++)n.fillStyle=wl[e%2],n.beginPath(),n.ellipse(t()*yl,t()*bl,14+t()*22,8+t()*14,t()*Math.PI,0,7),n.fill()}})}function Ml(e,t){return Ol(`nr:${e}:${t}`,xl,xl,n=>{n.fillStyle=t,n.fillRect(0,0,xl,xl),n.fillStyle=kl(t),n.font=`900 ${String(e).length>1?82:100}px Arial Black, Arial, sans-serif`,n.textAlign=`center`,n.textBaseline=`middle`,n.fillText(String(e),xl/2,68,xl*.86)})}var Nl={PATTERN:`pattern`,SIDE_NUMBER:`side-number`,FRONT_NUMBER:`front-number`},Pl=`bikeUvMode`;function Fl(e,t){if(e.userData[Pl]===t)return;e.computeBoundingBox();let{min:n,max:r}=e.boundingBox,i=e.attributes.position,a=new Float32Array(i.count*2),o=Math.max(r.x-n.x,1e-6),s=Math.max(r.y-n.y,1e-6),c=Math.max(r.z-n.z,1e-6);for(let e=0;e<i.count;e++){let l=i.getX(e),u=i.getY(e),d=i.getZ(e),f;f=t===Nl.FRONT_NUMBER?(r.x-l)/o:t===Nl.SIDE_NUMBER&&l<0?(d-n.z)/c:(r.z-d)/c,a[e*2]=f,a[e*2+1]=(u-n.y)/s}e.setAttribute(`uv`,new Wt(a,2)),e.userData[Pl]=t}var Il={PLASTICS:`plastics`,GRAPHICS:`graphics`,NUMBER:`number`},Ll={BODY:`body`,PANEL:`panel`,TRIM:`trim`,PLATE:`plate`},Rl=[[/white plastic/,Ll.BODY],[/tank stripe blue/,Ll.PANEL],[/tank stripe yellow|plate ring/,Ll.TRIM],[/plate white/,Ll.PLATE]],zl=`#1b1d22`,Bl=`#f2f3f5`,Vl=`#1c4fb5`,Hl={orange:{body:`#f26a1b`,panel:zl,trim:Bl,plate:Bl},"white-blue":{body:Bl,panel:Vl,trim:Vl,plate:Vl},lime:{body:`#86c440`,panel:zl,trim:Bl,plate:Bl},yellow:{body:`#f2c21b`,panel:zl,trim:Bl,plate:Bl}},Ul=`stockBikeMaterial`,Wl=`steering`,Gl=/^nr-(\d+)$/,Kl=new WeakMap;function ql(e){let t=e.clone().convertLinearToSRGB(),n=e=>Math.round(Math.min(Math.max(e,0),1)*255).toString(16).padStart(2,`0`);return`#${n(t.r)}${n(t.g)}${n(t.b)}`}function Jl({root:t,materials:n},r,i){let a=Kl.get(t)??{choice:{plastics:null,graphics:null,number:null},made:[]};Kl.set(t,a),a.choice[r]=i;for(let e of a.made)n.delete(e),e.dispose();a.made=[];let{plastics:o,graphics:s,number:c}=a.choice,l=o?Hl[o]:void 0,u=c?Number(Gl.exec(c)?.[1]):NaN,d=new Map;t.traverse(t=>{if(!(t instanceof V)||Array.isArray(t.material))return;t.userData[Ul]??=t.material;let r=t.userData[Ul],i=Rl.find(([e])=>e.test(r.name.toLowerCase()))?.[1];if(!i||!(r instanceof Ve))return;let o=t.parent?.name===Wl,c=i===Ll.BODY&&s?s:null,f=i===Ll.PLATE&&!Number.isNaN(u),p=l?l[i]:ql(r.color);if(!l&&!c&&!f){t.material=r;return}let m=`${r.uuid}:${p}:${c??``}:${f?(o?`f`:`s`)+u:``}`,h=d.get(m);if(!h){h=r.clone();let t=h;c?(t.map=jl(c,p),t.color.set(16777215)):f?(t.map=Ml(u,p),t.color.set(16777215)):t.color.copy(e(p)),t.name=r.name,d.set(m,h),a.made.push(h),n.add(h)}c&&Fl(t.geometry,Nl.PATTERN),f&&Fl(t.geometry,o?Nl.FRONT_NUMBER:Nl.SIDE_NUMBER),t.material=h})}var Yl={apply:(e,t)=>Jl(e,Il.PLASTICS,t)},Xl={apply:(e,t)=>Jl(e,Il.GRAPHICS,t)},Zl={apply:(e,t)=>Jl(e,Il.NUMBER,t)},Ql=/^rim /,$l=`stockBikeRimMaterial`,eu={black:{colour:1447706,metalness:.3,roughness:.4,name:`rim_black`},blue:{colour:1922504,metalness:.35,roughness:.25,name:`rim_alloy_blue`},silver:{colour:14672872,metalness:.35,roughness:.15,name:`rim_chrome`}},tu={apply({root:t,materials:n},r){let i=r?eu[r]:void 0,a=new Map,o=new Set;t.traverse(t=>{if(!(t instanceof V)||Array.isArray(t.material))return;t.userData[$l]??=t.material;let r=t.userData[$l];if(!Ql.test(r.name))return;if(t.material!==r&&o.add(t.material),!i||!(r instanceof Ve)){t.material=r;return}let s=a.get(r);s||(s=r.clone(),s.color.copy(e(i.colour)),s.metalness=i.metalness,s.roughness=i.roughness,s.name=i.name,a.set(r,s),n.add(s)),t.material=s});for(let e of o)n.delete(e),e.dispose()}},nu={apply(){}},ru=/^trim_(rim|spokes)_(?!whitewall)/,iu=`stockRimMaterial`,au={[Rt.CHROME]:{colour:16185595,metalness:.35,roughness:.08,name:`rim_chrome`},[Rt.GOLD]:{colour:13936170,metalness:.35,roughness:.25,name:`rim_alloy_gold`},[Rt.BLACK]:{colour:1447706,metalness:.3,roughness:.4,name:`rim_black`}},ou={apply({root:t,materials:n},r){let i=r&&Object.hasOwn(au,r)?au[r]:void 0,a=new Map,o=new Set;t.traverse(t=>{if(!(t instanceof V)||!ru.test(t.name)||Array.isArray(t.material))return;t.userData[iu]??=t.material;let r=t.userData[iu];if(t.material!==r&&o.add(t.material),!i||!(r instanceof Ve)){t.material=r;return}let s=a.get(r);s||(s=r.clone(),s.color.copy(e(i.colour)),s.metalness=i.metalness,s.roughness=i.roughness,s.name=i.name,a.set(r,s),n.add(s)),t.material=s});for(let e of o)n.delete(e),e.dispose()}},su={apply(){}},cu={[st.RIMS]:ou,[st.SUSPENSION]:su,[st.BIKE_PLASTICS]:Yl,[st.BIKE_GRAPHICS]:Xl,[st.BIKE_NUMBER]:Zl,[st.BIKE_RIMS]:tu,[st.NEON]:nu},lu=class extends s{constructor(e=new V,t=new R,n=new vt,r=new R(1,1,1)){super();let i=[],a=[],o=[],s=new R,c=new Kn().getNormalMatrix(e.matrixWorld),l=new u;l.makeRotationFromEuler(n),l.setPosition(t);let d=new u;d.copy(l).invert(),f(),this.setAttribute(`position`,new at(i,3)),this.setAttribute(`uv`,new at(o,2)),a.length>0&&this.setAttribute(`normal`,new at(a,3));function f(){let t=[],n=new R,c=new R,u=e.geometry,d=u.attributes.position,f=u.attributes.normal;if(u.index!==null){let e=u.index;for(let r=0;r<e.count;r++)n.fromBufferAttribute(d,e.getX(r)),f?(c.fromBufferAttribute(f,e.getX(r)),p(t,n,c)):p(t,n)}else{if(d===void 0)return;for(let e=0;e<d.count;e++)n.fromBufferAttribute(d,e),f?(c.fromBufferAttribute(f,e),p(t,n,c)):p(t,n)}t=m(t,s.set(1,0,0)),t=m(t,s.set(-1,0,0)),t=m(t,s.set(0,1,0)),t=m(t,s.set(0,-1,0)),t=m(t,s.set(0,0,1)),t=m(t,s.set(0,0,-1));for(let e=0;e<t.length;e++){let n=t[e];o.push(.5+n.position.x/r.x,.5+n.position.y/r.y),n.position.applyMatrix4(l),i.push(n.position.x,n.position.y,n.position.z),n.normal!==null&&a.push(n.normal.x,n.normal.y,n.normal.z)}}function p(t,n,r=null){n.applyMatrix4(e.matrixWorld),n.applyMatrix4(d),r?(r.applyNormalMatrix(c),t.push(new uu(n.clone(),r.clone()))):t.push(new uu(n.clone()))}function m(e,t){let n=[],i=.5*Math.abs(r.dot(t));for(let r=0;r<e.length;r+=3){let a=0,o,s,c,l,u=e[r+0].position.dot(t)-i,d=e[r+1].position.dot(t)-i,f=e[r+2].position.dot(t)-i,p=u>0,m=d>0,g=f>0;switch(a=+!!p+ +!!m+ +!!g,a){case 0:n.push(e[r]),n.push(e[r+1]),n.push(e[r+2]);break;case 1:if(p&&(o=e[r+1],s=e[r+2],c=h(e[r],o,t,i),l=h(e[r],s,t,i)),m){o=e[r],s=e[r+2],c=h(e[r+1],o,t,i),l=h(e[r+1],s,t,i),n.push(c),n.push(s.clone()),n.push(o.clone()),n.push(s.clone()),n.push(c.clone()),n.push(l);break}g&&(o=e[r],s=e[r+1],c=h(e[r+2],o,t,i),l=h(e[r+2],s,t,i)),n.push(o.clone()),n.push(s.clone()),n.push(c),n.push(l),n.push(c.clone()),n.push(s.clone());break;case 2:p||(o=e[r].clone(),s=h(o,e[r+1],t,i),c=h(o,e[r+2],t,i),n.push(o),n.push(s),n.push(c)),m||(o=e[r+1].clone(),s=h(o,e[r+2],t,i),c=h(o,e[r],t,i),n.push(o),n.push(s),n.push(c)),g||(o=e[r+2].clone(),s=h(o,e[r],t,i),c=h(o,e[r+1],t,i),n.push(o),n.push(s),n.push(c))}}return n}function h(e,t,n,r){let i=e.position.dot(n)-r,a=i/(i-(t.position.dot(n)-r)),o=new R(e.position.x+a*(t.position.x-e.position.x),e.position.y+a*(t.position.y-e.position.y),e.position.z+a*(t.position.z-e.position.z)),s=null;return e.normal!==null&&t.normal!==null&&(s=new R(e.normal.x+a*(t.normal.x-e.normal.x),e.normal.y+a*(t.normal.y-e.normal.y),e.normal.z+a*(t.normal.z-e.normal.z))),new uu(o,s)}}},uu=class{constructor(e,t=null){this.position=e,this.normal=t}clone(){let e=this.position.clone(),t=this.normal===null?null:this.normal.clone();return new this.constructor(e,t)}},du=`decal`,fu=new V,pu=.45,mu=.25,hu=new R(0,1,-.5).normalize(),gu=.7,_u=.04,vu=.001,yu=.1,bu=new R(0,1,0),xu=new R(1,0,0),Su=.006,Cu=.62,wu=.45,Tu=.85,Eu=.02,Du=5,Ou=.1,ku=.6,Au=.62;function ju(e,t,n,r=null,i=null,a){let o=new g,s=new g;for(let e of n)e.geometry.boundingBox??e.geometry.computeBoundingBox(),o.union(s.copy(e.geometry.boundingBox).applyMatrix4(e.toFrame));if(o.isEmpty())return[];let c=[];for(let s of Nu(e,t,o,r?.box??null,i,a)){let e=[];for(let t of n){fu.geometry=t.geometry,fu.matrixWorld.copy(t.toFrame);let n=Lu(new lu(fu,s.pos,s.rot,s.size),s.facing,s.facingMin??pu,r);n&&e.push(n)}if(!e.length)continue;let t=e.length===1?e[0]:ue(e);if(e.length>1)for(let t of e)t.dispose();if(!t)continue;let i=new V(t,Vu(s.tex));i.name=du,i.receiveShadow=!0,c.push(i)}return c}function Mu(e){for(let t of e)t.removeFromParent(),t.geometry.dispose()}function Nu(e,t,n,r,i,a){let{min:o,max:s}=n,c=s.z-o.z,l=s.x-o.x,u=s.y-o.y,d=(o.x+s.x)/2,f=(e,t,n,r,i,a)=>({pos:new R(d+e*l/2,r,t),rot:new vt(0,e*Math.PI/2,0),size:new R(n,i,l),facing:new R(e,0,0),tex:a}),p=(e,t,n,r)=>({pos:new R(d,s.y,e),rot:new vt(-Math.PI/2,0,0),size:new R(n,t,1.2*u),facing:new R(0,1,0),tex:r});if(e===On.FLAMES){let e=o.z-_u*c,t=.42*c,n=o.y+.32*u,r=.44*u,i=.34*c;return[f(1,e+t/2,t,n,r,Wu().flamesNoseRight),f(-1,e+t/2,t,n,r,Wu().flames),{...p(e+i/2,i,.85*l,Wu().flamesBonnet),facing:hu,facingMin:gu}]}if(e===On.STRIPES)return[p((o.z+s.z)/2,1.02*c,ku,td(t))];let m=o.z+(a?.at??wu)*c,h=r&&i?.(m,r.min.y),g=h&&h.high-h.low>=Ou?h:null,_=g?Math.min(Cu,Tu*(g.high-g.low)):Cu,v=g?Math.min((g.low+g.high)/2+(a?.lift??0),g.high-_/2):o.y+.3*u;return[f(1,m,_,v,_,Wu().rallyNumber),f(-1,m,_,v,_,Wu().rallyNumber)]}function Pu(e,t,n){let r=n.clone().invert(),i=new u,a=new R,o=[],s=[],c=(e,t)=>{let n=e.geometry.getAttribute(`position`),c=e.geometry.getIndex(),l=c?c.count:n.count;i.multiplyMatrices(r,e.matrixWorld);for(let e=0;e<l;e++)a.fromBufferAttribute(n,c?c.getX(e):e).applyMatrix4(i),o.push(a.x,a.y,a.z),e%3==0&&s.push(t)};for(let t of e)c(t,!0);if(!o.length)return null;let l=new g().setFromArray(o);for(let e of t)c(e,!1);let d=new Map,f=new Ze,p=new R,m=new R,h=new R,_=new R;return{box:l,covers:(e,t)=>{if(!f.set(e,t).intersectsBox(l))return!1;let n=`${t.x},${t.y},${t.z}`,r=d.get(n);r||(r=Fu(o,t),d.set(n,r));let i=vu,a=!1;for(let n of r.cellAt(e)){if(p.fromArray(o,n*9),m.fromArray(o,n*9+3),h.fromArray(o,n*9+6),!f.intersectTriangle(p,m,h,!1,_))continue;let r=_.sub(e).dot(t);r>i&&(i=r,a=s[n])}return a}}}function Fu(e,t){let n=new R().crossVectors(t,Math.abs(t.y)<.9?bu:xu).normalize(),r=new R().crossVectors(t,n),i=new R,a=new Map,o=e=>Math.floor(e/yu);for(let t=0;t*9<e.length;t++){let s=1/0,c=-1/0,l=1/0,u=-1/0;for(let a=0;a<3;a++){i.fromArray(e,t*9+a*3);let o=i.dot(n),d=i.dot(r);s=Math.min(s,o),c=Math.max(c,o),l=Math.min(l,d),u=Math.max(u,d)}for(let e=o(s);e<=o(c);e++)for(let n=o(l);n<=o(u);n++){let r=`${e},${n}`,i=a.get(r);i?i.push(t):a.set(r,[t])}}let s=[];return{cellAt:e=>a.get(`${o(e.dot(n))},${o(e.dot(r))}`)??s}}function Iu(e,t,n){let r=new I,i=new R,a=new R;return(o,s)=>{let c=null,l=null;for(let u=s-Eu;u>0;u-=Eu){i.set(Du,u,o).applyMatrix4(n),r.set(i,a.set(-1,0,0).transformDirection(n));let s=r.intersectObjects(e,!1)[0];if(s&&t.has(s.object)){let e=!!l&&l.low-u<=.07+1e-6;l=l&&e?{low:u,high:l.high}:{low:u,high:u},(!c||l.high-l.low>c.high-c.low)&&(c=l)}}return c&&c.high>c.low?c:null}}function Lu(e,t,n,r){let i=e.getAttribute(`position`),a=e.getAttribute(`normal`),o=e.getAttribute(`uv`);if(!i?.count||!a)return e.dispose(),null;let c=e=>{let r=a.getX(e),i=a.getY(e),o=a.getZ(e),s=(r*t.x+i*t.y+o*t.z)/(Math.hypot(r,i,o)||1);return Math.min(1,Math.max(0,(s-(n-mu))/mu))},l=[];for(let e=0;e+2<i.count;e+=3)Math.max(c(e),c(e+1),c(e+2))>0&&!(r&&zu(i,e,r,t))&&l.push(e,e+1,e+2);if(!l.length)return e.dispose(),null;let u=(e,t,n=0)=>{let r=new Float32Array(l.length*t);return l.forEach((i,o)=>{for(let s=0;s<t;s++)r[o*t+s]=e.getComponent(i,s)+n*a.getComponent(i,s)}),new Wt(r,t)},d=new Float32Array(l.length*4).fill(1);l.forEach((e,t)=>{d[t*4+3]=c(e)});let f=new s;return f.setAttribute(`position`,u(i,3,Su)),f.setAttribute(`normal`,u(a,3)),o&&f.setAttribute(`uv`,u(o,2)),f.setAttribute(`color`,new Wt(d,4)),e.dispose(),f}var Ru=new R;function zu(e,t,n,r){return Ru.set((e.getX(t)+e.getX(t+1)+e.getX(t+2))/3,(e.getY(t)+e.getY(t+1)+e.getY(t+2))/3,(e.getZ(t)+e.getZ(t+1)+e.getZ(t+2))/3),n.covers(Ru,r)}var Bu=new Map;function Vu(e){let t=Bu.get(e);return t||(t=new Ve({map:e,vertexColors:!0,transparent:!0,alphaTest:.02,depthWrite:!1,roughness:.4}),Bu.set(e,t)),t}function Hu(e,t,n){let r=document.createElement(`canvas`);r.width=e,r.height=t,n(r.getContext(`2d`));let i=new pe(r);return i.colorSpace=St,i.anisotropy=4,i}var Uu=null,Wu=()=>Uu??=Gu();function Gu(){let e=Hu(1024,280,e=>Qu(e,1024,280,Ku)),t=e.clone();return t.repeat.x=-1,t.offset.x=1,t.needsUpdate=!0,{flames:e,flamesNoseRight:t,flamesBonnet:Hu(512,1024,e=>{e.translate(512,0),e.rotate(Math.PI/2),Qu(e,1024,512,qu)}),rallyNumber:Hu(256,256,e=>{e.beginPath(),e.arc(128,128,118,0,Math.PI*2),e.fillStyle=`#f6f3ea`,e.fill(),e.lineWidth=10,e.strokeStyle=`#161616`,e.stroke(),e.fillStyle=`#161616`,e.font=`900 132px "Arial Black", Arial, sans-serif`,e.textAlign=`center`,e.textBaseline=`middle`,e.fillText(`69`,128,136)})}}var Ku=[{y:.26,tipX:.95,tipY:.2,half:.14,bend:.12,phase:.4,waves:7.5},{y:.44,tipX:.7,tipY:.38,half:.15,bend:.2,phase:2.6,waves:7},{y:.6,tipX:.9,tipY:.58,half:.15,bend:.2,phase:4.6,waves:7.5},{y:.76,tipX:.6,tipY:.78,half:.12,bend:.1,phase:1.5,waves:7}],qu=[{y:.12,tipX:.78,tipY:.08,half:.09,bend:.06,phase:3},{y:.3,tipX:.98,tipY:.24,half:.1,bend:.07,phase:.6},{y:.5,tipX:.72,tipY:.5,half:.1,bend:.08,phase:2},{y:.7,tipX:.98,tipY:.76,half:.1,bend:.07,phase:4.4},{y:.88,tipX:.78,tipY:.92,half:.09,bend:.06,phase:1.4}],Ju=.16,Yu=40;function Xu(e,t,n,r,i){let a=Ju*t,o=a+(e.tipX*t-a)*i,s=t=>{let r=t*t*(3-2*t);return[a*(1-t)*.4+o*t,(e.y+(e.tipY-e.y)*r)*n+Math.sin(e.phase+t*(e.waves??5.2))*e.bend*n*Math.sin(Math.PI*t)-t**4*.06*n]},c=[],l=[];for(let t=0;t<=Yu;t++){let i=t/Yu,[a,o]=s(i),[u,d]=s(Math.min(1,i+.01)),[f,p]=s(Math.max(0,i-.01)),m=u-f,h=d-p,g=Math.hypot(m,h)||1,_=e.half*n*r*(1-i)**.75*(1+.18*Math.sin(e.phase*2+i*9));c.push([a+h/g*_,o-m/g*_]),l.push([a-h/g*_,o+m/g*_])}return[...c,...l.reverse()]}function Zu(e,t){e.moveTo(t[0][0],t[0][1]);for(let n=1;n<t.length-1;n++){let[r,i]=t[n],[a,o]=t[n+1];e.quadraticCurveTo(r,i,(r+a)/2,(i+o)/2)}let n=t.at(-1);e.lineTo(n[0],n[1])}function Qu(e,t,n,r){let i=e.createLinearGradient(0,0,t,0);i.addColorStop(0,`#fff3b0`),i.addColorStop(.3,`#ffd21f`),i.addColorStop(.65,`#ff7a12`),i.addColorStop(1,`#d4231a`);let a=e.createLinearGradient(0,0,t,0);a.addColorStop(0,`#fffbe6`),a.addColorStop(.5,`#ffe45c`),a.addColorStop(1,`#ffb020`);let o=Math.min(...r.map(e=>e.y-e.half))*n,s=Math.max(...r.map(e=>e.y+e.half))*n,c=Ju*t,l=()=>{e.beginPath(),e.rect(0,o,c,s-o);for(let i of r)Zu(e,Xu(i,t,n,1,1))};e.lineJoin=`round`,l(),e.lineWidth=.05*n,e.strokeStyle=`#7a1208`,e.stroke(),l(),e.fillStyle=i,e.fill(`nonzero`),e.beginPath();for(let i of r)Zu(e,Xu(i,t,n,.42,.72));e.fillStyle=a,e.fill(`nonzero`)}function $u(e){let t=Number.parseInt(e.slice(1),16);return(.2126*(t>>16)+.7152*(t>>8&255)+.0722*(t&255))/255>Au?`#1b1b1b`:`#f4f1e6`}var ed=new Map;function td(e){let t=$u(e),n=ed.get(t);return n||(n=Hu(120,8,e=>{e.fillStyle=t,e.fillRect(0,0,44,8),e.fillRect(76,0,44,8)}),ed.set(t,n)),n}var nd=new An,rd={OFF:`off`,RUN:`run`,FULL:`full`};function id(e){let t=new Set,n=[],r=[];e.getObjectByName(U)?.traverse(e=>t.add(e));let i=t=>!!t&&t!==e&&(t.name.startsWith(`glass_`)||i(t.parent));return e.traverse(e=>{e instanceof V&&!t.has(e)&&!e.userData.cockpitStandIn&&(i(e)?n:r).push(e)}),{windows:n,solid:r}}function ad(e,t){return Iu(e,new Set(e.filter(e=>ze(e.name))),t.matrixWorld)}var od=120,sd=15,cd=3,ld=8,ud=.35,dd=1,fd=.7,pd={head:16771010,rear:12849178,reverse:16775408,hazard:16751135},md=15922431,hd=.5,gd=2,_d=new WeakMap,vd=new R,yd=new R,bd=new R;function xd(e){let t=_d.get(e);if(t!==void 0)return t;let n=e.attributes.position,r=e.index,i=r?r.count:n.count;t=0;for(let e=0;e+2<i;e+=3)vd.fromBufferAttribute(n,r?r.getX(e):e),yd.fromBufferAttribute(n,r?r.getX(e+1):e+1).sub(vd),bd.fromBufferAttribute(n,r?r.getX(e+2):e+2).sub(vd),t+=yd.cross(bd).length()/2;return _d.set(e,t),t}function Sd(e){return e.name===`body`||We.includes(e.name)?!0:!e.name.startsWith(`glass_`)&&xd(e.geometry)>=dd}function Cd(e,t){return e===`head`?t.head>=.5?rd.FULL:t.head>0?rd.RUN:rd.OFF:e===`rear`?t.brake?rd.FULL:t.rear>0?rd.RUN:rd.OFF:t[e]?rd.FULL:rd.OFF}function wd(e,t){for(let n=0;n<e.wheels.length;n++){let r=e.wheels[n],i=n===t?fd:1;r.pivot.scale.y=i,r.pivot.position.y=r.y-(1-i)*r.radius}e.squashed=t}var Td=class{coarse;onBody;lampsOf;loader=new ve().setMeshoptDecoder(Ht);templates=new Map;views=[];records=new WeakMap;elapsed=ud;time=0;lit=new Map;constructor(e,t,n){this.coarse=e,this.onBody=t,this.lampsOf=n}template(e){let t=this.templates.get(e.id);return t||(t=this.loader.loadAsync(e.url).then(e=>e.scene),this.templates.set(e.id,t)),t}loadModel(e){e.status===`idle`&&(e.status=`loading`,this.template(e.definition).then(t=>{if(e.removed)return;let n=t.clone(!0);n.updateMatrixWorld(!0);let r=We.map(e=>n.getObjectByName(e));if(r.some(e=>!e)||!n.getObjectByName(`body`))throw Error(`Missing body/wheel nodes`);let i=n.getObjectByName(pn);for(let t=0;t<r.length;t++){let a=r[t],o=new Ct,s=new Ct,c=i&&a.parent===i?i:n;c.attach(a),o.position.copy(a.position),a.removeFromParent(),a.position.set(0,0,0),s.add(a),o.add(s),c.add(o);let l=t<2,u=e.definition;e.wheels.push({pivot:o,spin:s,front:l,radius:l&&`frontRadius`in u?u.frontRadius:u.radius,y:o.position.y,steered:c!==n})}if(i){let t=ce.degToRad(`rakeDeg`in e.definition?e.definition.rakeDeg:0);n.attach(i),e.steering={node:i,rest:i.quaternion.clone(),axis:new R(0,Math.cos(t),Math.sin(t))}}e.squashed=-1;let a=n.getObjectByName(Ne),o=new Ct;n.attach(a),o.add(a),n.add(o);let s=e.definition.lamps,c=`coolHead`in e.definition&&e.definition.coolHead;n.traverse(t=>{if(!(t instanceof V))return;let n=Object.keys(s).find(e=>s[e]?.includes(t.name));if(n&&!Array.isArray(t.material)){let r=this.litVariants(t.material,n===`head`&&c?md:pd[n]);e.lamps.push({mesh:t,group:n,off:t.material,lit:r,look:rd.OFF})}t.castShadow=!this.coarse&&Sd(t),t.receiveShadow=!0,e.definition.police&&D.test(t.name)&&(t.material=t.material.clone(),e.materials.add(t.material),t.material.emissive.set(1535231).convertSRGBToLinear(),e.beacons.push(t.material))}),e.root=n,e.car.mesh.add(n),e.status=`loaded`,e.undress=this.onBody?.(e.car,o),e.color&&this.paint(e.car,e.color),e.decal&&this.dress(e),Object.keys(e.parts).length&&this.fit(e),this.updateVisibility(e)}).catch(t=>{e.removed||(e.status=`failed`,console.warn(`Vehicle asset failed:`,e.definition.id,t))}))}litVariants(e,t){let n=this.lit.get(e);if(!n){let r=n=>{let r=e.clone();return r.emissive.set(t).convertSRGBToLinear(),r.emissiveIntensity=n,r.toneMapped=!1,r};n={[rd.RUN]:r(hd),[rd.FULL]:r(gd)},this.lit.set(e,n)}return n}light(e,t){for(let n of e.lamps){let e=Cd(n.group,t);e!==n.look&&(n.look=e,n.mesh.material=e===rd.OFF?n.off:n.lit[e])}}updateVisibility(e){let t=e.selected&&e.status===`loaded`;e.fallback.visible=!t,e.root&&(e.root.visible=t)}paint(e,t){let n=this.records.get(e);if(!n||n.definition.police||`bakedPaint`in n.definition||(n.color=t,!n.root))return;let r=n.root.getObjectByName(Ne),i=nn(t),a=e=>{let r=!!e.clippingPlanes?.length,a=r||n.materials.has(e)?e:e.clone();a.color.set(t).convertSRGBToLinear(),a.userData.paintFinish??={metalness:a.metalness,roughness:a.roughness};let o=a.userData.paintFinish;return a.metalness=i?Wn.metalness:o.metalness,a.roughness=i?Wn.roughness:o.roughness,B(a,i),r||n.materials.add(a),a};r?.traverse(e=>{e instanceof V&&ze(e.name)&&(e.material=Array.isArray(e.material)?e.material.map(a):a(e.material))})}decorate(e,t,n){let r=this.records.get(e);r&&!r.definition.police&&(r.decal=t,r.color=n,r.root&&this.dress(r))}setParts(e,t){let n=this.records.get(e);n&&!n.definition.police&&(n.parts=t,this.fit(n))}fit(e){if(!e.root)return;let t={root:e.root,materials:e.materials};for(let n of Object.keys(cu))cu[n].apply(t,e.parts[n]??null)}dress(e){Mu(e.decals),e.decals=[];let t=e.root,n=t?.parent,r=t?.getObjectByName(Ne);if(!e.decal||!n||!r)return;let i=r.parent,a={y:i.position.y,x:i.rotation.x,z:i.rotation.z};i.position.y=i.rotation.x=i.rotation.z=0;try{n.updateMatrixWorld(!0);let i=n.matrixWorld.clone().invert(),a=[];r.traverse(e=>{e instanceof V&&ze(e.name)&&a.push({geometry:e.geometry,toFrame:i.clone().multiply(e.matrixWorld)})});let{windows:o,solid:s}=id(t),c=Pu(o,s,n.matrixWorld),l=i.clone().multiply(r.matrixWorld).invert();e.decals=ju(e.decal,e.color??`#ffffff`,a,c,e.decal===On.RALLY_NUMBER?ad(s,n):null,`rallyNumber`in e.definition?e.definition.rallyNumber:void 0);for(let t of e.decals)t.geometry.applyMatrix4(l),r.add(t)}finally{i.position.y=a.y,i.rotation.x=a.x,i.rotation.z=a.z,n.updateMatrixWorld(!0)}}attach(e,t,n,r){let i={car:e,definition:Je(t),fallback:n,status:`idle`,wheels:[],materials:new Set,beacons:[],lamps:[],decal:null,decals:[],parts:e.parts??ln(),selected:!1,removed:!1,x:e.x,z:e.z,heading:e.h,travel:0,squashed:-1,distance:0,color:r,steer:0};this.views.push(i),this.records.set(e,i)}sync(e,t=e){let n=this.records.get(e);if(!n)return;let r=t.x-n.x,i=t.z-n.z,a=Math.hypot(r,i),o=t.h-n.heading;o=Math.atan2(Math.sin(o),Math.cos(o));let s=r*Math.sin(t.h)-i*Math.cos(t.h),c=Math.abs(s)>.001&&a<20?-Math.max(-.6,Math.min(.6,Math.atan(n.definition.wheelbase*o/s))):0;a<20&&(n.travel+=s),n.steer=c;let l=n.steering;l&&l.node.quaternion.copy(l.rest).multiply(nd.setFromAxisAngle(l.axis,c));for(let e of n.wheels)e.pivot.rotation.y=e.front&&!e.steered?c:0,e.spin.rotation.x=-n.travel/e.radius;n.x=t.x,n.z=t.z,n.heading=t.h}update(e,t){if(this.elapsed+=t,this.time+=t,this.elapsed>=ud){this.elapsed=0;for(let t of this.views)t.distance=Math.hypot(t.car.x-e.x,t.car.z-e.z)-(t.selected?sd:0);this.views.sort((e,t)=>e.distance-t.distance);let t=0;for(let e of this.views)e.selected=e.status!==`failed`&&e.distance<od&&(!!e.car.saleKr||t++<(this.coarse?cd:ld)),e.selected&&this.loadModel(e),this.updateVisibility(e)}for(let e of this.views){e.squashed!==(e.car.flat??-1)&&wd(e,e.car.flat??-1);for(let t of e.beacons)t.emissiveIntensity=e.selected&&Math.floor(this.time/.22)%2?1.8:0;this.lampsOf&&e.lamps.length&&e.root?.visible&&this.light(e,this.lampsOf(e.car))}}loaded(e){return this.records.get(e)?.status===`loaded`}visibleModel(e){let t=this.records.get(e)?.root;return t?.visible?t:null}steeringOf(e){let t=this.records.get(e);return t?.root?.visible&&t.steering?t.steering.node:null}definition(e){return this.records.get(e)?.definition}state(e){let t=this.records.get(e);return t?{id:t.definition.id,status:t.status,detailed:!!t.root?.visible,wheels:t.wheels.map(e=>({steer:e.steered?t.steer:e.pivot.rotation.y,spin:e.spin.rotation.x})),fallback:t.fallback.visible,lamps:Object.fromEntries(t.lamps.map(e=>[e.group,e.look])),decals:t.decals.length}:null}dispose(e){let t=this.records.get(e);if(t){t.removed=!0,t.root?.removeFromParent(),Mu(t.decals),t.undress?.();for(let e of t.materials)e.dispose();this.views.splice(this.views.indexOf(t),1),this.records.delete(e)}}};pt.UNKNOWN,pt.PARALLEL,pt.DIAGONAL,pt.PERPENDICULAR,pt.UNKNOWN,pt.PARALLEL,pt.DIAGONAL,pt.PERPENDICULAR,qt.length,Tt.UNKNOWN,Tt.ASPHALT,Tt.PAVING,Tt.CONCRETE,Tt.GRAVEL,Tt.UNPAVED,Tt.GRASS;function Ed(e,t,n,{addedKeys:r=[],roads:i,...a}){let o=t.b.length-r.length,s=[...Array(o).fill(``),...r],c=i&&xs(t,i);return new Pc(e,t.b,s,n,{...a,baseCount:o,streetAt:c})}var Dd={"street-lamp":{kind:`street-lamp`,modelId:`lamp-arm`,widthM:.3,depthM:.3,heightM:6.5,clearanceM:.5,carriagewayClearanceM:.5,treeClearanceM:1.5,dedupeRadiusM:12,junctionKeepM:0,maxSlopeDeg:15,emitter:{offset:[0,6.43,1.25],direction:[0,-1,0],coneDeg:120,rangeM:18}},bench:{kind:`bench`,modelId:`bench-wood`,widthM:1.8,depthM:.6,heightM:.8,clearanceM:.6,carriagewayClearanceM:1,treeClearanceM:2.5,dedupeRadiusM:4,junctionKeepM:8,maxSlopeDeg:8},"waste-bin":{kind:`waste-bin`,modelId:`bin-green`,widthM:.45,depthM:.45,heightM:.8,clearanceM:.3,carriagewayClearanceM:.6,treeClearanceM:2.5,dedupeRadiusM:4,junctionKeepM:8,maxSlopeDeg:8},"wheelie-bin":{kind:`wheelie-bin`,modelId:`wheelie-bin-green`,widthM:.6,depthM:.72,heightM:1.05,clearanceM:.15,carriagewayClearanceM:.5,treeClearanceM:1,dedupeRadiusM:2,junctionKeepM:3,maxSlopeDeg:10},mailbox:{kind:`mailbox`,modelId:`mailbox-green`,widthM:.36,depthM:.26,heightM:1.3,clearanceM:.3,carriagewayClearanceM:.5,treeClearanceM:1,dedupeRadiusM:3,junctionKeepM:3,maxSlopeDeg:15},"mailbox-stand":{kind:`mailbox-stand`,modelId:`mailbox-stand-4`,widthM:2.6,depthM:.3,heightM:1.3,clearanceM:.4,carriagewayClearanceM:.6,treeClearanceM:1.5,dedupeRadiusM:5,junctionKeepM:5,maxSlopeDeg:12},"street-cabinet":{kind:`street-cabinet`,modelId:`street-cabinet`,widthM:.8,depthM:.4,heightM:1.2,clearanceM:.3,carriagewayClearanceM:.8,treeClearanceM:1.2,dedupeRadiusM:4,junctionKeepM:3,maxSlopeDeg:12},"roadside-post":{kind:`roadside-post`,modelId:`roadside-post`,widthM:.12,depthM:.12,heightM:1.05,clearanceM:.2,carriagewayClearanceM:.4,treeClearanceM:.5,dedupeRadiusM:10,junctionKeepM:2,maxSlopeDeg:25},"silage-bale":{kind:`silage-bale`,modelId:`silage-bale-white`,widthM:1.3,depthM:1.5,heightM:1.5,clearanceM:.1,carriagewayClearanceM:3,treeClearanceM:1,dedupeRadiusM:1,junctionKeepM:0,maxSlopeDeg:12}};Tt.ASPHALT,Object.keys(Dd),2*Math.max(...Object.values(Dd).map(e=>Math.hypot(e.widthM,e.depthM)/2+e.clearanceM/2));var Od=3884098,kd=11449269,Ad=9080978,jd=9067066,Md=3027507,Nd=3099194,Pd=2373676;function Fd(e){let t=[],n=[],r=[],i=new M;for(let[a,o]of e){let e=a.index?a.toNonIndexed():a;i.set(o).convertSRGBToLinear();let s=e.getAttribute(`position`),c=e.getAttribute(`normal`);for(let e=0;e<s.count;e++)t.push(s.getX(e),s.getY(e),s.getZ(e)),n.push(c.getX(e),c.getY(e),c.getZ(e)),r.push(i.r,i.g,i.b);e.dispose(),e!==a&&a.dispose()}let a=new s;return a.setAttribute(`position`,new at(t,3)),a.setAttribute(`normal`,new at(n,3)),a.setAttribute(`color`,new at(r,3)),a.computeBoundingSphere(),a}var Id=(e,t,n,r,i,a,o=0)=>new P(e,t,n).rotateX(o).translate(r,i,a),Ld=(e,t,n,r,i,a=!1)=>new z(e,t,n,r,1,a).translate(0,i+n/2,0);function Rd(e,t,n){let r=-.18,i=e-.25;return{body:Fd([[Ld(.16,.18,.45,8,0),Ad],[Ld(.055,.1,e-.45,8,.45,!0),kd],[Id(.07,.07,t,0,i+Math.sin(.18)*t/2,t/2*Math.cos(r),r),kd],[Id(.26*n,.1*n,.55*n,0,i+Math.sin(.18)*t+.02,t),Ad]]),glass:Fd([[Id(.2*n,.03,.45*n,0,i+Math.sin(.18)*t-.045,t),16051408]])}}var zd=.1,Bd=-.215-.195*Math.tan(zd)+.035/2;function Vd(){let e=[];for(let t of[-.13,0,.13])e.push([Id(1.8,.04,.11,0,.45,t),jd]);for(let t of[.6,.74])e.push([Id(1.8,.1,.035,0,t,Bd-(t-.6)*Math.tan(zd),-.1),jd]);for(let t of[-.78,.78])e.push([Id(.05,.43,.05,t,.215,.2),Md]),e.push([Id(.05,.8,.05,t,.405,-.24,-.1),Md]),e.push([Id(.05,.04,.5,t,.42,-.02),Md]);return{body:Fd(e)}}function Hd(){return{body:Fd([[Ld(.025,.03,.85,6,0,!0),Od],[Ld(.2,.18,.55,10,.25),Nd],[Ld(.215,.215,.05,10,.8),Pd]])}}var Ud={green:3104058,black:2763821},Wd=1842204,Gd={green:3100474,grey:7041129,black:2763564},Kd=Object.values(Gd),qd=1974560,Jd=8022616,Yd=8227456,Xd=5068112;function Zd(e){let t=e=>new z(.1,.1,.06,8).rotateZ(Math.PI/2).translate(e,.1,-.25);return{body:Fd([[Id(.56,.92,.66,0,.5,.02),e],[Id(.6,.05,.72,0,.985,0),e],[Id(.5,.04,.04,0,1.03,-.33),Wd],[t(-.25),Wd],[t(.25),Wd]])}}function Qd(e,t){return[[Id(.34,.4,.2,e,1.05,0),t],[Id(.36,.025,.24,e,1.265,0,.18),t],[Id(.3,.015,.005,e,1.17,.1025),qd]]}function $d(e){return{body:Fd([[Id(.07,.86,.07,0,.43,-.02),Jd],...Qd(0,e)])}}function ef(e){let t=.4,n=e*t,r=[[Id(.08,.9,.08,-n/2,.45,-.06),Jd],[Id(.08,.9,.08,n/2,.45,-.06),Jd],[Id(n+.08,.06,.26,0,.84,0),Jd]];for(let i=0;i<e;i++)r.push(...Qd(-n/2+t*(i+.5),Kd[i%Kd.length]));return{body:Fd(r)}}function tf(){return{body:Fd([[Id(.78,.12,.38,0,.06,0),Xd],[Id(.76,.98,.36,0,.61,0),Yd],[Id(.8,.08,.4,0,1.14,0),Yd]])}}var nf=15658730,rf=1908255,af=14210248;function of(){return{body:Fd([[Id(.1,1.05,.1,0,.525,0),nf],[Id(.105,.2,.105,0,.82,0),rf],[Id(.01,.1,.05,-.057,.82,0),af],[Id(.01,.1,.05,.057,.82,0),af]])}}var sf=1.5,cf=1.3,lf=.15;function uf(e){let t=sf/2,n=cf/2,r=lf,i=[[0,-.65],[.6,-.65],[.6+r*Math.sin(Math.PI/4),-.5-r*Math.cos(Math.PI/4)],[t,-.5],[t,.5],[.6+r*Math.sin(Math.PI/4),.5+r*Math.cos(Math.PI/4)],[.6,n],[0,n]].map(([e,t])=>new O(e,t));return{body:Fd([[new L(i,12).rotateZ(Math.PI/2).translate(0,t,0),e]])}}var df={"lamp-arm":()=>Rd(6.5,1.25,1),"lamp-arm-short":()=>Rd(5,1,.8),"bench-wood":Vd,"bin-green":Hd,"wheelie-bin-green":()=>Zd(Ud.green),"wheelie-bin-black":()=>Zd(Ud.black),"mailbox-green":()=>$d(Gd.green),"mailbox-grey":()=>$d(Gd.grey),"mailbox-black":()=>$d(Gd.black),"mailbox-stand-3":()=>ef(3),"mailbox-stand-4":()=>ef(4),"mailbox-stand-5":()=>ef(5),"mailbox-stand-6":()=>ef(6),"street-cabinet":tf,"roadside-post":of,"silage-bale-white":()=>uf(15330278),"silage-bale-green":()=>uf(4023621)},ff={GEGGA:`gegga`,PANG:`pang`,DANS:`dans`,FOTANGLAR:`fotanglar`},pf={SPLAT:`splat`,STARE:`stare`,THROW:`throw`,SHOVE:`shove`,DAMAGE:`damage`,DANCE:`dance`,SPIKES:`spikes`,SPATTER:`spatter`,PUNCTURE:`puncture`,KNOCK:`knock`},mf=[{id:ff.GEGGA,name:`Gegga`,colours:[`#ff3b6b`,`#ffd400`,`#22d3a0`,`#2e9bff`,`#b45cff`,`#39ff14`],anyWeapon:!0,effects:[{kind:pf.SPLAT,sizeK:1,onPeople:!0},{kind:pf.KNOCK},{kind:pf.STARE,s:2.5},{kind:pf.SPATTER,drops:7}]},{id:ff.PANG,name:`Pang`,colours:[`#1a1714`,`#24201c`,`#2e2924`],flightColour:`#f3ead2`,anyWeapon:!0,effects:[{kind:pf.SPLAT,sizeK:1,onPeople:!0},{kind:pf.SPATTER,drops:5},{kind:pf.THROW},{kind:pf.SHOVE},{kind:pf.DAMAGE},{kind:pf.PUNCTURE}]},{id:ff.DANS,name:`Dans`,colours:[`#ff5fd2`],anyWeapon:!0,effects:[{kind:pf.SPLAT,sizeK:.45,onPeople:!1},{kind:pf.DANCE,s:6}]},{id:ff.FOTANGLAR,name:`Fotanglar`,colours:[`#b4bcc3`],anyWeapon:!1,effects:[{kind:pf.SPIKES}]}],hf={RAYS:`rays`,WORDS:`words`};function gf(e,t){let n=new Ct;return n.userData.effectLayer=e,t.length&&n.add(...t),n}var _f=(e,t)=>{let n=Math.sin(e*91.31+t*7.17)*43758.5453;return Math.floor((n-Math.floor(n))*t)},vf=256,yf=128,bf=`#${kt.toString(16).padStart(6,`0`)}`,xf=new Map;function Sf(e,t,n=yf){let r=xf.get(e);if(!r){let i=document.createElement(`canvas`);i.width=i.height=n;let a=i.getContext(`2d`);a.lineJoin=`round`,a.lineCap=`round`,a.scale(n/vf,n/vf),t(a);let o=new pe(i);o.colorSpace=St,r=new Ln({map:o,alphaTest:.5,transparent:!1}),xf.set(e,r)}return r}function Cf(e,t,n){e.strokeStyle=bf,e.lineWidth=10;for(let t of n)e.beginPath(),t(e),e.stroke();e.fillStyle=t;for(let t of n)e.beginPath(),t(e),e.fill()}var wf=(e,t,n)=>r=>r.arc(e,t,n,0,Math.PI*2),Tf=e=>Sf(`cloud${e}`,t=>{Cf(t,e,[wf(90,150,60),wf(150,120,70),wf(180,170,50),wf(120,185,45)]),t.fillStyle=`rgba(255,255,255,0.35)`,t.beginPath(),t.arc(130,100,26,Math.PI,Math.PI*1.6),t.lineTo(130,100),t.fill()}),Ef=(e,t)=>Sf(`word${e}${t}`,n=>{Cf(n,t,[e=>{for(let t=0;t<=24;t++){let n=t/24*Math.PI*2,r=t%2?78:120;e.lineTo(128+Math.cos(n)*r,128+Math.sin(n)*r*.75)}}]),n.save(),n.translate(128,132),n.rotate(-.12),n.font=`900 ${e.length>5?46:58}px "Arial Black", Impact, sans-serif`,n.textAlign=`center`,n.textBaseline=`middle`,n.lineWidth=8,n.strokeStyle=bf,n.strokeText(e,0,0),n.fillStyle=Vf,n.fillText(e,0,0),n.restore()}),Df=new qn(.5,1,3).translate(0,.5,0),Of=new Map,kf=t=>{let n=Of.get(t);return n||(n=new k({color:e(t)}),Of.set(t,n)),n},Af=new R(0,1,0);function jf(e){let t=(e.BEATS_S??[0]).flatMap(t=>Array.from({length:e.COUNT},(n,r)=>{let i=new V(Df,kf(e.COLOURS[r%e.COLOURS.length]));return i.userData.shared=!0,i.userData.owned=[],i.renderOrder=1,{mesh:i,beat:t,slot:r,dir:new R,reach:0,width:0,delay:0}})),n=new R(...e.DIR).normalize(),r=new R().crossVectors(n,Math.abs(n.y)>.9?new R(1,0,0):Af).normalize(),i=new R().crossVectors(n,r),a=a=>{let o=Math.abs(Math.floor(a))%2147483646+1,s=()=>(o=o*16807%2147483647,o/2147483647);for(let a of t){let t=a.slot/e.COUNT*Math.PI*2+s()*.8,o=e.SPREAD_RAD*Math.sqrt(s());a.dir.copy(n).multiplyScalar(Math.cos(o)).addScaledVector(r,Math.sin(o)*Math.cos(t)).addScaledVector(i,Math.sin(o)*Math.sin(t)).normalize(),a.mesh.quaternion.setFromUnitVectors(Af,a.dir),a.reach=e.LENGTH_M*(.55+s()*.45),a.width=e.WIDTH_M*(.6+s()*.8),a.delay=a.beat+s()*.06}};return a(7),{list:t,roll:a}}function Mf(e,t){let n=new p(e);return n.userData.sizeM=t,n.userData.shared=!0,n.userData.owned=[],n}var Nf=e=>1-(1-e)**3,Pf=e=>e<.08?e/.08*1.2:e<.16?1.2-(e-.08)/.08*.2:e>.9?(1-e)/.1:1,Ff=8,If=.07,Lf=.08,Rf=(e,t)=>{let n=Math.sin((Math.floor(e*Ff)+1)*12.9898+t*78.233)*43758.5453;return n-Math.floor(n)-.5},zf=`tickEffects`,Bf={PERIOD_S:1.4,PUFF_LIFE_S:.45,WORD_LIFE_S:.6,PUFFS:3},Vf=`#ffffff`,Hf=e=>mf.find(t=>t.id===e)?.colours??[Vf],Uf=new Set([`4`,`gp`,`j`]),Wf=.6,Gf={[ff.GEGGA]:[`PLOPP!`,`SPLAT!`,`PANG!`,`PFFT!`],[ff.DANS]:[`DUNKA!`,`BOM!`]},Kf=new Set([`k`,`j`]),qf=new Set([`rr`,`tj`,`hk`,`dk`,`km`]),Jf=e=>/^d\d/.test(e)||/^m\d/.test(e)||/^f\d/.test(e)||qf.has(e)?null:Kf.has(e)?ff.DANS:ff.GEGGA,Yf=new R;function Xf(e){e.updateMatrixWorld(!0);let t=new u().copy(e.matrixWorld).invert(),n=[];e.traverse(e=>{let r=e.geometry?.attributes?.position;if(e.isMesh&&r)for(let i=0;i<r.count;i++)n.push(Yf.fromBufferAttribute(r,i).applyMatrix4(e.matrixWorld).applyMatrix4(t).clone())});let r=Math.min(...n.map(e=>e.z)),i=n.filter(e=>e.z<r+.012);return i.reduce((e,t)=>e.add(t),new R).divideScalar(i.length).setZ(r)}function Zf(e,t){let n=Jf(e);if(!n)return null;let r=Hf(n),i={COLOURS:[Vf,...r.slice(0,3),Vf],DIR:[0,.03,-1],COUNT:8,SPREAD_RAD:.2,LENGTH_M:.9,WIDTH_M:.022,LIFE_S:.25},a=new Ct,o=jf(i),s=Array.from({length:Bf.PUFFS},(e,t)=>Mf(Tf(`#${new M(r[t%r.length]).lerp(new M(Vf),Wf).getHexString()}`),.05)),c=Uf.has(e)?(Gf[n]??[]).map(e=>Mf(Ef(e,r[0]),.32)):[];a.position.copy(Xf(t));for(let e of c)e.renderOrder=2;a.add(gf(hf.RAYS,o.list.map(e=>e.mesh)),...s,gf(hf.WORDS,c));let l=-1;return a.userData[zf]=e=>{let t=e%Bf.PERIOD_S,n=Math.floor(e/Bf.PERIOD_S);n!==l&&o.roll(n*7919+101),l=n;for(let e of o.list){let n=(t-e.delay)/i.LIFE_S,r=Nf(Math.min(1,Math.max(0,n*1.6))),a=Nf(Math.min(1,Math.max(0,(n-.3)/.7))),o=e.width*(1-a*.6);e.mesh.visible=n>=0&&n<=1,e.mesh.position.copy(e.dir).multiplyScalar(a*e.reach),e.mesh.scale.set(o,Math.max((r-a)*e.reach,.001),o)}for(let n=0;n<s.length;n++){let r=s[n],i=t/Bf.PUFF_LIFE_S,a=r.userData.sizeM*(1+Nf(Math.min(i,1))*2)*Pf(Math.min(i,1))*(1+Rf(e,30+n)*If);r.visible=i<=1,r.position.set((n-1)*.025,Nf(Math.min(i,1))*.04+n*.01,-Nf(Math.min(i,1))*(.08+n*.04)),r.scale.set(a,a,1)}let r=c.length?_f(n,c.length):-1;for(let n=0;n<c.length;n++){let i=c[n],a=t/Bf.WORD_LIFE_S,o=i.userData.sizeM*Pf(Math.min(a,1))*(1+Rf(e,40)*If);i.visible=n===r&&a<=1,i.position.set(.06,.12+a*.03,-.1),i.scale.set(o,o*.75,1)}},a}var K=`#2f363c`,Qf=`#59636b`,$f=`#aeb7bd`,q=`#a9803a`,ep=`#23282c`,tp=`#8a5a34`,np=`#0c0e10`,rp=`#cfe9f2`,ip=`#1c1c1c`,ap=`#c8261c`,op=`#5d7487`,sp=`#f4f1ea`,cp=`#0c0e10`,lp=`#fff3c4`,up=`#f5c842`,dp=`#2f8f3a`,fp=`#f2c84b`,pp=`#8f2d20`,mp=`#c9ced3`,hp=`#e9e2cf`,gp=`#3a3f44`,_p=`#a8402f`,vp=`#24262a`,yp=`#ff3b6b`,bp=.016,xp=.0065,Sp=.28,Cp=`#355e52`,wp=`#b3261e`,Tp=`#f2c230`,Ep=`#d2692f`,Dp=`#56616a`,Op=`#3a3a36`,kp=`#2f4a2e`,Ap=`#ff6a13`,jp=`#a87a45`,Mp=`#6b3f22`,Np=`#4a2c18`,Pp=`#efe6d2`,Fp=`#26282a`,Ip=`#d9c39a`,Lp=`#b7c0c4`,Rp=`#d4a52a`;function zp(e,t,n){let r=new et;r.moveTo(e[0][0],e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(t,n);let i=(t-n)*2;return new hn(r,{depth:i,bevelEnabled:!0,bevelThickness:n,bevelSize:n,bevelSegments:1,curveSegments:4}).rotateY(-Math.PI/2).translate(i/2,0,0)}var Bp=.01,Vp=(e,t)=>Math.max(e,t)<Bp?8:12;function J(e,t,n,r,i,a=Vp(n,r)){return new z(r,n,Math.abs(t-e),a).rotateX(t<e?-Math.PI/2:Math.PI/2).translate(0,i,(e+t)/2)}var Hp=(e,t,n,r,i,a=Vp(n,r))=>new z(r,n,t-e,a).translate(0,(e+t)/2,i),Y=(e,t,n,r,i,a)=>new P(e,t,n).translate(r,i,a);function Up(e,t=xp){let n=new _e(e.map(([e,t,n])=>new R(e,t,n)));return new a(n,e.length*3,t,12)}var Wp=new R(0,1,0),Gp=new An,Kp=(e,t,n)=>e.applyQuaternion(Gp.setFromUnitVectors(Wp,t.clone().normalize())).translate(n.x,n.y,n.z);function qp(e,t,n,r=xp){let i=new _e(e.map(([e,t,n])=>new R(e,t,n))),a=e=>[Kp(new z(r*1.7,r*1.7,.008,6),i.getTangentAt(e),i.getPointAt(e)),n];return[[Up(e,r),t],a(.02),a(.98)]}var Jp=(e,t=yp,n=bp)=>e.map(([e,r,i])=>[new Mt(n,0).translate(e,r,i),t]);function Yp(e,t,n){let r=new et;r.moveTo(e[0][0],-e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(t,-n);return new hn(r,{depth:t,bevelEnabled:!1}).rotateX(-Math.PI/2).translate(0,n-t,0)}var Xp=e=>[[zp([[.012,.035],[.07,.035],[.1,-.085],[.085,-.1],[.045,-.1],[.034,-.085]],.024,.006),K],[zp([[.03,.01],[.064,.01],[.084,-.074],[.05,-.074]],.029,.004),e]],Zp=e=>[[new P(.012,.036,.01).rotateX(-.3).translate(0,.008,-.014),e],[Y(.014,.006,.076,0,-.03,-.015),K],[Y(.014,.062,.006,0,-.002,-.05),K]],Qp=(e,t,n,r,i,a)=>[[J(e,t,n,n,r),i],[new zn(n,12,6).translate(0,r,t),i],[J(e,e+.018,n*.6,n*.6,r,8),a]];function $p(e){let t=e===4,n=t?Rp:wp,r=e>=3?q:Qf,i=.066,a=e===1?.015:.019,o=.104,s=e===1?-.225:-.29,[c,l,u,d]=[[-.118,-.2,.015,.03],[-.1,-.205,.02,.014],[-.1,-.215,.021,.012],[-.1,-.215,.021,.012]][e-1],f=[[zp([[.08,.03],[.086,.09],[.07,o],[-.095,o],[-.11,.09],[-.11,.042],[-.08,.03]],.03,.008),n],...Xp(e===1?Tp:tp),...Zp(r),[J(-.105,s,a,a,i),K],[Y(.005,.012,.012,0,i+a+(e>=3?.024:.01),s+.008),r],...Qp(c,l,u,d,e>=3?Cp:$f,e>=3?q:K),...(e>=3?[-.135,-.19]:[-.16]).map(e=>[Y(.01,i-d,.008,0,(i+d)/2,e),Qf]),...qp([[.012,d,c+.012],[.045,d-.01,c+.03],[.06,.02,-.02],[.058,.06,.045],[.03,.08,.092],[0,.076,.094]],e>=3?fp:ep,r)],p;if(e===1?f.push([J(s-5e-4,s-.0015,a-.004,a-.004,i),np]):e>=3?f.push([J(s+.055,s,a,a+.02,i),K],[J(s+.006,s-.006,a+.024,a+.024,i),q],[J(s-.0065,s-.0075,a+.012,a+.012,i),np]):f.push([J(s+.018,s-.004,a+.006,a+.006,i),Qf],[J(s-.0045,s-.0055,a-.004,a-.004,i),np]),e===1){let e=.02,t=.141;p=J(.062,-.058,e,e,t),f.push([J(.074,.06,.023,.023,t),Tp],[J(-.056,-.072,.023,.023,t),Tp],...[.035,-.03].map(e=>[Y(.03,.016,.012,0,.11699999999999999,e),Qf]),...Jp([.04,.007,-.026].map(e=>[0,.13899999999999998,e])))}else if(e===2){let e=.036,t=(e,t)=>[0,1,2].map(n=>{let r=t+n*Math.PI*2/3;return[Math.sin(r)*.018,e,Math.cos(r)*.018]});p=Hp(.12,.19,e,e,0),f.push([Hp(.10999999999999999,.126,.039999999999999994,.039999999999999994,0),Qf],[Hp(.186,.202,.04,.04,0),Tp],...Jp([...t(.142,0),...t(.16599999999999998,Math.PI/3)]),[Y(.064,.012,.15,0,.06,-.012),Tp])}else{let e=.174,n=.136;p=new zn(.052,14,10).translate(0,e,0),f.push([Hp(.10999999999999999,.134,.026,.03,0),Qf],[Hp(.13,.142,.036,.036,0),q],[Hp(.21399999999999997,.22999999999999998,.03,.026,0),q],[Hp(.22999999999999998,.24399999999999997,.009,.012,0,8),q],[new z(.012,.012,.006,10).rotateZ(Math.PI/2).translate(.04,n,0),q],[Y(.004,.004,.025,.045,n,.012),q],[Hp(.134,.14800000000000002,.004,.004,.024,6).translate(.05,0,0),Tp],[Y(.064,.012,.15,0,.06,-.012),t?wp:pp],...[-.07,.055].map(e=>[Y(.06999999999999999,.007,.007,0,.06,e),q]),[J(-.108,-.13,a+.012,a+.008,i),q],[J(.08,.1,.014,.014,.076,8),q],...qp([[-.03,.136,0],[-.06,.128,-.025],[-.064,.11,-.075],[-.044,.09,-.104],[-.02,.078,-.114]],ep,q,xp*.85)),t&&f.push([Y(.002,.05,.09,-.031,.058,-.02),Pp],[Y(.002,.024,.074,-.032,.054,-.02),mp],...[-.044,-.02].map(e=>[Y(.002,.016,.016,-.033,.054,e),Tp]),[Up([[-.034,.04,.06],[-.03-.012,0,.07],[-.04,-.03,.06]],.0015),$f],[new z(.013,.013,.003,12).rotateZ(Math.PI/2).translate(-.04,-.044,.06),q]),f.push(...Jp([[-.02,-.024,-.012],[.014,-.027,-.018],[0,-.028,.018],[-.026,-.012,.014],[.028,-.014,.008],[.004,-.004,-.004],[-.012,.004,-.028],[.018,.008,.024],[-.016,.014,.012]].map(([t,n,r])=>[t,e+n,r])).map(([e,n],r)=>[e,t&&r===5?Rp:n]))}return{name:[`Ärtpuffra`,`Pickadoll`,`Pistol 3`,`Trisspuffran`][e-1],parts:f,glass:p}}function em(e){let t=e===1?jp:Mp,n=e===3?q:Qf,r=.088,i=.01,a=[-.62,-.7,-.8][e-1],o=.058,s=.016,c=e===1?4:5,l=e=>-.11399999999999999-.16000000000000003/c*e,u=[[zp([[.36,.064],[.13,.07],[.05,.075],[-.075,.075],[-.082,.058],[-.072,.042],[.07,.03],[.36,-.08]],.02,.006),t],[Y(.038,.15,.012,0,-.008,.368),kp],...Xp(t),...Zp(n),[J(.05,-.07,.016,.016,r),K],[J(-.07,a,i,i,r),K],[J(a+.02,a-.004,.014,.014,r),n],[J(a-.0045,a-.0055,.006,.006,r),np],[J(-.278,-.29200000000000004,.019,.019,o),n],[Y(.03,.052,.012,0,.075,-.30000000000000004),n],...Jp(Array.from({length:c},(e,t)=>[0,o,l(t)]),yp,.012),[Up([[0,-.055,.29],[.004,-.13,.13],[.004,-.12,-.02],[0,.03,-.065]],.0045),Ap]];if(e===1&&u.push([Y(.004,.014,.01,0,.105,a+.03),K],[Y(.018,.012,.008,0,.108,-.02),K]),e>=2){let t=.128,r=e===3?.014:.011,i=e===3?.06:.04,a=e===3?-.2:-.14;u.push([J(i,a,r,r,t),K],[J(a,a-.035,r,r+.008,t),n],[J(i+.02,i,r+.005,r,t),n],...[i-.04,a+.04].map(e=>[Y(.008,.026,.012,0,.108,e),Qf]),[Y(.042,.02,.1,0,.078,.2),kp],...Array.from({length:c-1},(e,t)=>[J(l(t+.5)+.002,l(t+.5)-.002,.018000000000000002,.018000000000000002,o),q]))}if(e===3){let e=-.31000000000000005;u.push([J(a+.09,a+.05,.02,.02,r),Qf],[J(a+.096,a+.09,.022,.022,r),q],[Hp(.13999999999999999,.154,.008,.008,-.07,8),q],[Y(.044,.036,.018,0,.058,-.087),Pp],[Kp(new qn(.006,.05,5).translate(0,.025,0),new R(1,.5,.25),new R(.014,r,.03)),Pp],...[-1,1].map(t=>[Up([[t*.008,.046,e],[t*.06,-.07200000000000001,-.3400000000000001]],.005),K]),[Y(.03,.012,.014,0,.042,e),q])}else u.push([Kp(new z(.005,.005,.03,6).translate(0,.015,0),new R(1,.3,0),new R(.014,r,.03)),K]);return{name:[`Luftgevär`,`Rifle 2`,`Älgstudsare`][e-1],parts:u,glass:J(-.09,-.28,s,s,o)}}function tm(e,t=!1){let n=t?Rp:hp,r=e===1?Qf:q,i=.078,a=.012,o=[-.34,-.38,-.42][e-1],s=.047,c=[-.2,-.3,-.34][e-1],l=e===1?3:4,u=l*.033+.01,d=.012,f=.044+.006,p=(e,t=0)=>[f,.08+t,.04-e],m=(e,t,n)=>new z(n,n,t,12).rotateX(-Math.PI/2).translate(...p(e)),h=e=>.026000000000000002+e*.033,g=d/2+u+.005,_=d/2+u/2,v=[[zp([[.072,.034],[.082,.078],[.064,.094],[-.08,.094],[-.1,.082],[-.1,.036]],.024,.007),n],...Xp(e===1?gp:tp),...Zp(e===3?q:Qf),[J(-.1,o,a,a,i),K],[J(o+.03,o-.006,.019,.019,i),K],[J(o-.0065,o-.0075,.009000000000000001,.009000000000000001,i),np],[Y(.005,.012,.012,0,.09+.011,o+.01),Qf],[J(-.1,c,.016,.016,s),Qf],[J(c,c-.018,.018,.018,s),r],[Y(.008,.04,.008,0,.125/2,c+.05),K],...qp([[0,.062,.084],[-.032,.054,.055],[-.032,.046,-.03],[-.03,.044,-.1],[-.014,s,-.13]],_p,r,xp*.85)],y=[[m(0,d,.024),Qf],[m(g,.012,.023),r],...Jp(Array.from({length:l},(e,t)=>p(h(t))),t?up:yp)],b=[m(_,u,.02)];e>=2&&y.push(...Array.from({length:l-1},(e,t)=>[m(h(t+.5),.004,.022),q]),[m(g+.02,.03,.004),Qf],[m(g+.038,.008,.01),q]),e===3&&y.push(...[-1,1].map(e=>[new P(.004,.006,u).translate(...p(_,e*.023)),q]));for(let t of e===3?[1,-1]:[1]){let e=t===1?0:-2*f;v.push(...[.015,-.06].map(e=>[Y(.02,.016,.014,t*.03,.08,e),K]),...y.map(([n,r])=>[t===1?n:n.clone().translate(e,0,0),r])),t===-1&&b.push(b[0].clone().translate(e,0,0))}if(e===2){let e=.111,t=.009;v.push([J(-.075,-.19,t,t,e),K],[J(-.19,-.21,t,.013999999999999999,e),q],[J(-.075,-.06,t,.012,e),q],...[-.1,-.17].map(e=>[Y(.006,.016,.01,0,.096,e),Qf]))}if(e===3){let e=.12,n=t?.019:.013,r=c+.04;v.push([J(o+.07,o+.03,.022,.022,i),Qf],[J(o+.076,o+.07,.024,.024,i),q],[J(-.04,-.25,n,n,e),K],[J(-.25,-.285,n,n+.008,e),q],[J(-.04,-.018,n,n+.005,e),q],[Hp(e+n-.002,e+n+.012,.008,.008,-.13,8),q],...[-.075,-.21].map(e=>[Y(.008,.022,.012,0,.098,e),Qf]),...t?[[Hp(e+n-.002,e+n+.09,.0025,.0015,-.2,6),q],[new Mt(.008,1).translate(0,e+n+.096,-.2),up],[Y(.002,.02,.12,-.025,.06,-.01),Pp]]:[],...[-1,1].map(e=>[Up([[e*.008,.035,r],[e*.055,-.063,r-.03]],.004),K]),[Y(.03,.012,.014,0,.033,r),q])}return{name:t?`Guldärtpuffran`:`Air pistol ${e}`,parts:v,glass:j(b.map(e=>[e,rp]))}}function nm(e){let t=-.02,n=e===3?q:Qf,r=.028,i=.068,o=e===3?-.215:-.2,s=[.015,.012,.011][e-1],c=[[[0,0]],[[-.013,0],[.013,0]],[[0,.013],[-.012,-.008],[.012,-.008]]][e-1],l=[.013,.017,.021][e-1],u=[$f,ap,op][e-1],d=.106+l+.007,f=.045,p=[2,5,7][e-1],m=p*.033+.012,h=e===3?.07:0,g=e=>[0,-.1-m*e,f-h*e*e],_=new _e([0,.25,.5,.75,1].map(e=>new R(...g(e)))),v=Math.atan2(2*h,m),y=[[zp([[.085,.036],[.091,.09],[.081,.1],[t,.1],[t,.036]],r,.006),Dp],[zp([[t,.036],[t,.1],[-.105,.1],[-.115,.09],[-.115,.036]],r,.006),Ep],[Y(.06,.07,.007,0,.068,t),Op],[Y(.044,.14,.052,0,-.035,f),K],[Y(.05,.07,.04,0,-.04,f),e===1?gp:tp],...Zp(n),...c.flatMap(([e,t])=>[[J(-.111,o,s,s,i+t).translate(e,0,0),K],[J(o-5e-4,o-.0015,s-.004,s-.004,i+t).translate(e,0,0),np]]),[Y(.016,.014,.024,.034,.082,-.03),n],[Y(.006,.014,.008,0,.113,-.105),K],...Qp(.045,-.06,l,d,u,e===3?q:K),...[.02,-.045].map(e=>[Y(.026,.014,.01,0,.11,e),Qf]),...qp([[0,d,.051],[.012,d+.004,.078],[.016,.09,.103],[0,.07,.093]],e===3?fp:ep,n)],b;if(e===1){let e=.028;b=Hp(-.181,-.10600000000000001,e,e,f),y.push([Hp(-.10800000000000001,-.092,.031,.031,f),ap],...Jp([-.128,-.158].map((e,t)=>[t?.006:-.005,e,f+(t?-.004:.004)])))}else b=new a(_,16,.02,12),y.push([Hp(-.112,-.096,.025,.025,f),n],[new z(.023,.023,.012,12).rotateX(v).translate(...g(1)),n],...Jp(Array.from({length:p},(e,t)=>g((.026000000000000002+t*.033)/m))));return e===2&&y.push([Y(.058,.03,.01,0,i,o+.016),n],[Y(.012,.012,.03,0,d+l+.004,.06),ip]),e===3&&y.push([J(o+.022,o+.01,.03,.03,.069),q],[J(-.109,-.121,.03,.03,.069),q],[Hp(-.05,.036,.015,.013,-.09),tp],[Hp(-.058,-.05,.017,.017,-.09),q],...qp([[-.028,.08,0],[-.048,.09,-.04],[-.046,.094,-.1],[-.022,.086,-.14]],ep,q,xp*.85)),{name:e===1?`Kpisten`:`Sprayer ${e}`,parts:y,glass:b}}function rm(e){let t=e===1?Ip:Fp,n=.016,r=-.97,i=[[new z(.012,.012,.1,8).rotateZ(Math.PI/2),Ip],[new ye(.05,.01,6,12,Math.PI).rotateX(-Math.PI/2),t],[J(-.05,-.94,n,n,0,10),t],[J(-.9099999999999999,r,.019,.022,0,10),e===1?Lp:Fp]];if(e===1)i.push([Y(.2,.004,.26,0,0,-1.1),Lp],[J(-.42,-.48,.018000000000000002,.018000000000000002,0,10),ip]);else{let t=[[-.1,r],[.1,r],[.1,-1.16],[0,-1.25],[-.1,-1.16]];if(i.push([Yp(t,.005,.0025),Lp],...[-1,1].map(e=>[Y(.07,.012,.02,e*.062,.004,-.98),Fp]),[new z(.045,.05,.002,9).translate(.02,.0035,-1.0899999999999999),yp],[new z(.012,.014,.002,6).translate(-.04,.0035,-1.04),yp]),e===3){let e=`#8a6a3a`;i.push(...[-1,1].map(e=>[Up([[e*.1,5e-4,-1.16],[0,5e-4,-1.25]],.004),q]),[Up([[.026,.006,-.3],[.026,.008,-.6],[.03,.012,-.78]],.005),e],...[-1,1].map(t=>[Up([[.03,.012,-.78],[.03+t*.03,.03,-.9],[.03+t*.05,.05,-.97]],.004),e]),...[-.36,-.62].map(e=>[J(e,e-.03,.028,.028,.004,10),ip]))}}for(let[e]of i)e.rotateZ(Math.PI/2);return{name:`Shovel ${e}`,parts:i,glass:new s}}function im(){let e=.02,t=new R,n=[[new tn(.014),Op]];for(let[r,i,a]of[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]){let o=new R(r,i,a).normalize();n.push([Kp(new z(.0035,.009,.05,3,1,!0).translate(0,.05/2,0),o,t),Ep],[Kp(new qn(.0035,e,3,1,!0).translate(0,.07-e/2,0),o,t),yp])}let r=new An().setFromUnitVectors(new R(1,1,1).normalize(),Wp);return n.map(([e,t])=>[e.applyQuaternion(r).translate(0,.023333333333333334,0),t])}function am(e){let t=[];for(let n=0;n<e;n++){let r=n*2.39996,i=e===1?0:.12+.07*Math.sqrt(n);t.push(...im().map(([t,n])=>[t.rotateY(r*1.7).translate(Math.cos(r)*i,-.12,Math.sin(r)*i-(e===1?0:.25)),n]))}return{name:e===1?`Fotangel`:`Fotanglar on the road`,parts:t,glass:new s}}function om(){let e=.072,t=.27,n=-.29,r=(r,i)=>Up([[-r,e+i,n+(t-r)*.25],[-r*.5,e+i,-.385],[0,e+i,-.395],[r*.5,e+i,-.385],[r,e+i,n+(t-r)*.25]],.011).translate(0,-(e+i),0).scale(1,.4,1).translate(0,e+i,0),i=.04,a=.045;return{name:`Gamla Bettan`,parts:[[zp([[.3,.06],[.1,.066],[.05,e],[-.38,e],[-.39,.05],[-.1,.04],[.07,.028],[.3,-.07]],.022,.006),Np],...Xp(Np),...Zp(q),[Y(.012,.006,.38,0,.075,-.15),K],[Y(.03,.02,.025,0,.08199999999999999,-.02),q],[r(t,.004),Rp],[r(t*.62,-.006),Rp],[Y(.05,.03,.03,0,.06799999999999999,-.38),Fp],...[-1,1].map(e=>[Up([[e*t,.076,n],[e*.012,.08399999999999999,-.03]],.0025),Ap]),[J(-.035,-.33,.004,.004,.08199999999999999,6),Pp],...Jp([[0,.08199999999999999,-.345]]),[new ye(.026,.006,6,14).scale(1,.8,1).translate(0,.056,-.16),$f],[Y(.003,.034,.13,-.023,0,.19),Pp],[new ye(.045,.007,6,16,Math.PI*1.5).rotateZ(Math.PI*.75).rotateX(Math.PI/2).translate(0,.06199999999999999,-.44999999999999996),Fp],...[-.11,-.24].map(e=>[Y(.03,.012,.014,.025,a,e),Fp]),[J(-.07,-.08,.019,.019,a).translate(i,0,0),q],[J(-.27,-.28,.019,.019,a).translate(i,0,0),q],...Jp([-.1,-.13].map(e=>[i,a,e]),yp,.012),...[-.16,-.2].map(e=>[J(e,-.26,.003,.003,.051,6).translate(i,0,0),Pp])],glass:J(-.08,-.27,.016,.016,a).translate(i,0,0)}}var sm=`#ff5fd2`,cm=`#1d1f22`,lm=ut,um=`#a9adb0`,dm=`#cfd2cc`,fm=`#d42a1e`,pm=`#ff6a2a`,mm=`#c9d0d6`,hm=`#111214`,gm=`#d9541a`,_m=`#e6a419`,vm=`#555b63`;function ym(e,t,n=.002){let r=new et;r.moveTo(-e[0][0],e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(-t,n);let i=t<0?-n:0;return new hn(r,{depth:n,bevelEnabled:!1}).rotateY(Math.PI/2).translate(t+i,0,0)}function bm(e,t,n,r){let i=(e,t)=>[[r+e/2,n+t],[r-e/2,n+t],[r,n+t+e*.866]],a=t<0?-.001:.001;return[[ym(i(e,0),t),fm],[ym(i(e*.55,e*.13),t+a),pm]]}var xm=(e,t,n,r)=>[[new ye(e,e*.12,6,20).translate(t,n,r),cm],[J(r,r+e*.5,e,e*.3,n,16).translate(t,0,0),vm],[new zn(e*.3,10,6).scale(1,1,.5).translate(t,n,r-e*.05),cm]];function Sm(e){let t=[...Xp(cm),...Zp(Qf)],n;if(e===1){let e=.07,r=.026,i=.196;n=new L([[.009,.10200000000000001],[.022,.116],[.022,i],[0,i]].map(([e,t])=>new O(e,t)),12).translate(0,0,0),t.push([J(.085,-.25,r,r,e),dm],[J(.095,.08,.028999999999999998,.028999999999999998,e),dm],[Hp(.092,.10400000000000001,.012,.012,0),ap],...Jp([.132,.156,.178].map((e,t)=>[t===1?.004:-.003,e,0]),sm),[Y(.07,.064,.085,0,e,-.29),cm],...xm(.024,0,e,-.3335),[Y(.074,.068,.018,0,e,-.262),um],[J(-.13,-.155,.027999999999999997,.027999999999999997,e),um],[Y(.072,.004,.06,0,.036000000000000004,-.29),lm],...bm(.05,.036,.04800000000000001,-.29))}else{let e=.15,r=.075,i=-.231,a=.15,o=-.15/2-.022;n=J(-.08,-.22,.018,.018,.045).translate(o,0,0),t.push([Y(.05,.05,.1,0,.06,-.02),cm],[Y(.15,e,.16,0,r,-.30000000000000004/2),vp],...xm(.06,0,r,i),...[-1,1].flatMap(t=>[[Y(.154,.006,.006,0,r+t*.077,i),lm],[Y(.006,e,.006,t*.077,r,i),lm]]),[Up([[0,a,-.1],[0,.185,-.30000000000000004/2],[0,a,-.2]],.008),cm],...[-.1,-.2].map(e=>[Y(.03,.01,.016,-.085,.045,e),K]),...Jp(Array.from({length:4},(e,t)=>[o,.045,-.1-t*.031]),sm,.014),...bm(.08,.076,.024999999999999994,-.30000000000000004/2))}return{name:`Dunken ${e}`,parts:t,glass:n}}function Cm(){let e=`#1b1b1b`,t=-.1025,n=.235;return{name:`Dunken 3 (Basbazookan)`,parts:[[Y(.045,.15,.045,0,0,0),lm],[Y(.06,.05,.045,0,.045,-.045),e],[Y(.03,.03,.02,0,.045,-.0775),Qf],[Y(.32,.32,.46,.03,n,.14),`#55585e`],[Y(.28,.04,.025,.03,.355,t),e],[Y(.28,.04,.025,.03,.11499999999999999,t),e],[Y(.04,.2,.025,-.09,n,t),e],[Y(.04,.2,.025,.15,n,t),e],[Y(.2,.2,.01,.03,n,-.095),vm],[Y(.1,.1,.035,.03,n,-.1075),lm],[Y(.33,.33,.05,.03,n,0),um],[Y(.01,.08,.26,.195,.265,.21),sp],[Y(.01,.03,.16,.2,.265,.22),lm],...[.3,.05].map(e=>[Y(.03,.01,.016,-.162,.13499999999999998,e),K]),...Jp(Array.from({length:6},(e,t)=>[-.16999999999999998,.13499999999999998,.32-t*.031]),sm,.014),...bm(.1,.18,.10499999999999998,.06)],glass:J(.34,.14,.018,.018,.13499999999999998).translate(-.16999999999999998,0,0)}}function wm(){let e=-.2,t=-.03,n=e=>{let t=(e,t)=>[[-.18000000000000002,t],[-.18000000000000002,t+.04*e],[-.08,t+.042*e],[-.04,t+.028*e],[-.01,t+.036*e],[.02,t+.02*e],[.05,t+.022*e],[.02,t+.008*e],[-.03,t+.006*e]];return[[ym(t(1,.045),e),gm],[ym(t(.55,.052),e+(e<0?-.001:.001)),_m]]};return{name:`Kassettbandaren`,parts:[[zp([[.085,.03],[.09,.1],[.04,.11],[-.19,.1],[e,.085],[e,.035]],.034,.006),hm],...Xp(Pp),...Zp(mm),...n(.034),...n(-.034),[Y(.07,.034,.008,0,.058,-.20400000000000001),mm],...[-.012,0,.012].map(e=>[Y(.004,.024,.004,e,.058,-.20900000000000002),hm]),...[-1,1].flatMap(e=>[[J(-.198,-.20800000000000002,.014,.014,.09).translate(e*.022,0,0),mm],[J(-.20800000000000002,-.21000000000000002,.01,.01,.09).translate(e*.022,0,0),lp],[J(-.18000000000000002,-.27,.011,.013,.018).translate(e*.02,0,0),mm],[J(-.2705,-.2715,.008,.008,.018).translate(e*.02,0,0),np]]),[Y(.08,.012,.014,0,.034,-.20600000000000002),mm],[Y(.03,.018,.06,0,.115,-.12),mm],[Y(.024,.012,.002,0,.116,-.151),hm],[Y(.02,.012,.11,0,.112,t),mm],[Y(.013,.018,.1,0,.16899999999999998,t),Pp],...[-.025,.025].map(e=>[new z(.011,.011,.014,10).rotateZ(Math.PI/2).translate(0,.149,t+e),sp]),...Jp([-.04,-.012,.012,.04].map(e=>[0,.12499999999999999,t+e]),sm,.005),[Up([[-.036,.09,.06],[-.046,.05,.068],[-.048,.02,.064]],.0012),sp],[new P(.022,.022,.022).rotateY(.5).rotateX(.3).translate(-.05,.004,.072),sp],[new P(.022,.022,.022).rotateY(-.3).rotateZ(.4).translate(-.044,-.02,.054),sm],[Up([[.016,.12,-.12],[.03,.11,-.12],[.04,.09,-.12]],.001),sp],[ym([[-.12,.09],[-.105,.07],[-.11,.07],[-.1,.05],[-.106,.05],[-.1,.035],[-.14,.035],[-.134,.05],[-.14,.05],[-.13,.07],[-.135,.07]],.04,.003),dp]],glass:Y(.012,.064,.1,0,.145,t)}}function Tm(){let e=.09,t=-.07,n=.15,r=.035,i=.045;return{name:`Ljuva åren`,parts:[[Y(.11,.12,.14,0,e,t),Rp],...Xp(tp),...Zp(q),[new ye(.05500000000000001,.005,6,20,Math.PI).translate(0,n,t),mm],[new ye(.017000000000000005,.004,6,20,Math.PI).translate(0,n,t),mm],...[.06,.075,.09,.105].map(e=>[Y(.08,.005,.004,0,e,-.14200000000000002),mm]),[J(-.14,-.24,.014,.014,i),mm],[J(-.24,-.29,.014,.04,i,16),q],[J(-.2905,-.2915,.034,.034,i,16),np],[new z(.052,.052,.004,24).rotateZ(Math.PI/2).translate(.058,e,t),cp],[new z(.016,.016,.0045,12).rotateZ(Math.PI/2).translate(.059,e,t),ap],[Y(.002,.024,.11,-.056,.06,t),Pp],...Jp(Array.from({length:9},(e,i)=>{let a=Math.PI*(i+.5)/9;return[Math.cos(a)*r,n+Math.sin(a)*r,t]}),sm,.012)],glass:new ye(r,.017,10,24,Math.PI).translate(0,n,t)}}var Em=`#f2f0ea`,Dm=`#b5562a`,Om=`#7d6a86`,km=`#8c8f8a`,Am=`#4b5134`,jm=[Em,Dm,Om,lm],Mm={Y:.09,BARREL_R:.02,BUNDLE_R:.06,REAR_Z:-.38,MUZZLE_Z:-1.02};function Nm(e,t,n){let r=e=>{let t=e/6*Math.PI*2;return[Math.cos(t)*Mm.BUNDLE_R,Math.sin(t)*Mm.BUNDLE_R]};return[...Array.from({length:6},(i,a)=>{let[o,s]=r(a);return[[J(e,t,Mm.BARREL_R,Mm.BARREL_R,n).translate(o,s,0),K],[J(t,t-.004,Mm.BARREL_R*.6,Mm.BARREL_R*.6,n).translate(o,s,0),np]]}).flat(),[J(e,t+.02,.012,.012,n),Fp]]}function Pm(){let{Y:e,REAR_Z:t,MUZZLE_Z:n}=Mm,r=(t,n,r)=>[J(t,t-.03,n,n,e),r];return{name:`Minigun`,parts:[[Y(.13,.14,.3,0,e,-.05),Fp],[Y(.134,.06,.09,0,e+.025,.03),Dp],[Y(.136,.022,.05,0,e-.045,-.13),Ep],[Y(.06,.012,.08,0,e+.08,-.3),Ep],...Xp(ep),...Zp(K),[J(-.2,t,.08,.08,e),Fp],[J(-.25,-.28,.083,.083,e),Dp],...Nm(t,n,e),r(-.66,.085,Fp),[J(-.8,-.85,.083,.083,e),km],r(n+.04,.086,Fp),[Hp(e+.07,e+.16,.01,.01,.02),K],[Hp(e+.07,e+.16,.01,.01,-.26),K],[J(.04,-.28,.012,.012,e+.16),K],[J(-.04,-.2,.017,.017,e+.16),km],[Y(.04,.03,.05,0,e-.085,-.3),Fp],[Hp(e-.21,e-.09,.017,.017,-.3),ep],[Y(.09,.1,.14,-.13,e-.08,-.08),Am],[new P(.006,.08,.14).rotateZ(.6).translate(-.195,e,-.08),Am],...Jp([[-.14,e-.022,-.08],[-.11,e-.018,-.05],[-.12,e-.02,-.11],[-.15,e-.016,-.03]],yp),...qp([[-.13,e-.03,-.14],[-.14,e+.06,-.21],[-.066,e+.05,-.19]],ep,K,.02)],glass:new s}}var Fm=`#c9ccc8`,Im=`#ece3cc`,Lm={Y:.045,CYLINDER_R:.028,CYLINDER_Z:[-.012,-.072],MUZZLE_Z:-.34};function Rm(){let{Y:e,CYLINDER_R:t,MUZZLE_Z:n}=Lm,[r,i]=Lm.CYLINDER_Z,a=Array.from({length:6},(n,r)=>{let a=r/6*Math.PI*2+Math.PI/6;return[new Mt(.007,0).translate(Math.cos(a)*t*.62,e+Math.sin(a)*t*.62,i-.002),jm[r%jm.length]]});return{name:`Rock-Rullen`,parts:[[Y(.03,.07,.11,0,e-.005,-.04),hm],[Y(.016,.012,.13,0,e+.035,-.08),hm],[J(r,i,t,t,e),Fm],...[r,i+.006].map(n=>[J(n,n-.006,t+.002,t+.002,e),Rp]),...a,[J(-.075,n,.011,.011,e),Fm],[J(-.08,n+.09,.005,.005,e-.017),Fm],[J(n+.02,n,.0135,.0135,e),Rp],[J(n-.001,n-.003,.006,.006,e),np],[Y(.003,.012,.016,0,e+.016,n+.012),Fm],[new P(.01,.034,.012).rotateX(.5).translate(0,e+.04,.022),hm],[zp([[-.002,.02],[.03,.03],[.06,.005],[.078,-.05],[.072,-.095],[.045,-.1],[.032,-.06],[.012,-.02]],.015,.004),Fm],[zp([[.022,.012],[.05,0],[.064,-.05],[.058,-.086],[.045,-.088],[.035,-.055],[.018,-.018]],.0175,.003),Im],[Y(.036,.016,.014,0,-.04,.048),Dm],...Zp(Fm),[new ye(.008,.002,6,12).rotateY(Math.PI/2).translate(0,-.106,.058),Fm],[new qn(.012,.06,8).rotateX(Math.PI).translate(0,-.143,.058),Dm],[new qn(.005,.014,8).rotateX(Math.PI).translate(0,-.179,.058),Em]],glass:new s}}var zm=()=>new s,Bm=`#16181b`;function Vm(e,t,n,r){let i=t.clone().sub(e);return Kp(new P(n,i.length(),r),i,e.clone().add(t).multiplyScalar(.5))}function Hm(){return{name:`Däckjärnet`,parts:[[J(.07,-.55,.016,.016,0),K],[Y(.026,.006,.05,0,0,.09),K],[Hp(-.075,.012,.018,.018,-.56),K],[Hp(-.08,-.07,.012,.012,-.56),np]],glass:zm()}}function Um(){let e=-.32;return{name:`Hjulkorset`,parts:[[J(.05,-.62,.012,.012,0),hm],[new z(.012,.012,.6,12).rotateZ(Math.PI/2).translate(0,0,e),hm],[J(.06,-.08,.017,.017,0),Bm],[J(-.62,-.665,.02,.018,0),mm],...[-1,1].map(t=>[new z(.019,.02,.045,12).rotateZ(Math.PI/2).translate(t*.32,0,e),mm]),[Y(.032,.032,.032,0,0,e),mm],[J(-.52,-.62,.0135,.0135,0),Dm],...[-1,1].map(t=>[new z(.0135,.0135,.1,12).rotateZ(Math.PI/2).translate(t*.25,0,e),Dm]),[Hp(-.05,-.012,.002,.002,-.29000000000000004),ep],[Y(.06,.06,.06,0,-.08,-.29000000000000004),Em],...[-.015,.015].map(e=>[Y(.012,.012,.002,e,-.08,-.259),hm])],glass:zm()}}function Wm(){let e=new R(0,0,-.42),t=new R(0,0,-.72),n=new R(0,.1,-.57),r=new R(0,-.1,-.57);return{name:`Domkraften`,parts:[[J(.05,-.07,.016,.016,0),Bm],[J(-.07,e.z,.008,.008,0),K],[J(e.z,t.z-.02,.011,.011,0),q],...[-.47,-.52,-.62,-.67].map(e=>[J(e,e-.006,.015,.015,0),q]),...[[e,n],[n,t],[e,r],[r,t]].map(([e,t])=>[Vm(e,t,.036,.012),Fp]),...[e,t].map(e=>[new z(.014,.014,.05,10).rotateZ(Math.PI/2).translate(e.x,e.y,e.z),q]),[Y(.07,.016,.1,0,n.y+.012,n.z),hm],[Y(.09,.014,.24,0,r.y-.012,r.z),hm],[Y(.03,.004,.12,0,r.y-.003,r.z),Dm]],glass:zm()}}function Gm(){return{name:`Kammen`,parts:[[Y(.01,.026,.42,0,.012,-.12),mm],...Array.from({length:16},(e,t)=>[Y(.008,.034,.006,0,-.018,-.09+-.23*t/15),mm]),[Y(.012,.03,.1,0,.012,.04),hm]],glass:zm()}}var Km={1:()=>$p(1),2:()=>$p(2),3:()=>$p(3),4:()=>$p(4),r1:()=>em(1),r2:()=>em(2),r3:()=>em(3),gp:()=>tm(3,!0),g:om,s1:()=>nm(1),s2:()=>nm(2),s3:()=>nm(3),m1:()=>rm(1),m2:()=>rm(2),m3:()=>rm(3),d1:()=>Sm(1),d2:()=>Sm(2),d3:Cm,k:wm,j:Tm,mg:Pm,rr:Rm,tj:Hm,hk:Um,dk:Wm,km:Gm,f1:()=>am(1),f7:()=>am(7)},qm=new T({color:new M(rp).convertSRGBToLinear(),transparent:!0,opacity:Sp,depthWrite:!1});function Jm(e){return Ym((Object.hasOwn(Km,e)?Km[e]:Km[1])())}function Ym(e){let t=new Ct,n=new V(j(e.parts),N);return n.castShadow=!0,t.add(n),e.glass.getAttribute(`position`)?.count&&t.add(new V(e.glass,qm)),{name:e.name,model:t}}var Xm=`#806a55`,Zm=`#574a40`,Qm=`#c8bfae`,$m=`#c9b48e`,eh=[[.75,.85,1.9,0,1.45,-.15,Xm],[.7,.3,.7,0,1.95,.45,Zm],[.5,.55,.5,0,1.85,.95,Zm],[.38,.4,.55,0,1.8,1.38,Xm],[.34,.34,.32,0,1.72,1.75,Zm],[.12,.28,.12,0,1.45,1.25,Zm],..._([.08,.18,.06,.2,2.08,1.2,Xm]),..._([.35,.07,.08,.3,2.12,1.2,$m]),..._([.22,.13,.1,.3,2,1.06,Zm]),[.4,.14,.42,.62,2.21,1.15,$m],[.08,.14,.08,.82,2.33,1.3,$m],[.08,.14,.08,.82,2.33,1.12,$m],[.08,.14,.08,.78,2.33,.96,$m],[.34,.12,.36,-.59,2.2,1.17,$m],[.08,.12,.08,-.76,2.3,1.28,$m],[.08,.12,.08,-.76,2.3,1.08,$m],..._([.2,.5,.24,.24,.85,.5,Xm]),..._([.2,.5,.24,.24,.85,-.8,Xm]),..._([.14,.62,.16,.24,.31,.5,Qm]),..._([.14,.62,.16,.24,.31,-.8,Qm]),..._([.17,.1,.21,.24,.05,.52,Zm]),..._([.17,.1,.21,.24,.05,-.78,Zm]),[.12,.16,.06,0,1.72,-1.13,Zm]],th=.375,nh=eh.map(([e,t,n,r,i,a,o])=>[e,t,n,r,i,a-th,o]);Math.max(...nh.map(([,,e,,,t])=>Math.abs(t)+e/2));var rh=e=>[e,[e[0],e[1],e[2],-e[3],e[4],e[5],e[6]]],ih={SKATA:`skata`,GRASAND:`grasand`,TRANA:`trana`,HAVSORN:`havsorn`,ALG:`alg`,HOFMASTAREN:`hofmastaren`},ah=`#33373f`,oh=`#9a9c98`,sh=`#2b2f36`,ch=`#3a3d44`,lh={[ih.HOFMASTAREN]:{name:`Hofmästaren`,scale:1.1,parts:[[.13,.16,.13,0,.14,0,oh],[.09,.1,.012,0,.17,.071,Cn],[.075,.028,.014,0,.222,.083,xt],[.024,.032,.014,0,.222,.085,`#b85a22`],[.09,.06,.09,0,.245,.015,ah],[.1,.1,.11,0,.32,.025,ah],[.04,.032,.06,0,.33,.105,sh],[.022,.02,.04,0,.338,.15,sh],...rh([.025,.15,.16,.0775,.165,-.025,ah]),...rh([.03,.12,.03,.025,.075,-.085,ah]),...rh([.02,.06,.02,.03,.03,.005,ch]),...rh([.035,.012,.06,.03,.006,.02,ch])]},[ih.SKATA]:{name:`Skata`,scale:1.5,parts:[[.16,.15,.26,0,.19,0,`#33373f`],[.17,.1,.18,0,.145,.03,`#eeeae0`],...rh([.02,.06,.14,.106,.22,-.01,`#eeeae0`]),...rh([.025,.1,.22,.09,.2,-.05,`#34415a`]),[.11,.11,.11,0,.3,.14,`#33373f`],[.03,.03,.07,0,.29,.225,`#2b2f36`],[.045,.006,.045,0,.285,.265,`#b8bcc0`],[.05,.025,.36,0,.23,-.3,`#2f4a52`],[.075,.025,.1,0,.24,-.45,`#2f4a52`],...rh([.02,.12,.02,.04,.06,0,`#33373f`])]},[ih.GRASAND]:{name:`Gräsand`,scale:1.4,parts:[[.26,.2,.5,0,.04,0,`#a7a59c`],[.24,.16,.12,0,.08,.22,`#8a6a50`],[.2,.12,.12,0,.09,-.23,`#33373f`],[.16,.04,.08,0,.12,-.3,`#e8e4da`],[.03,.06,.03,0,.18,-.25,`#33373f`],[.03,.03,.06,0,.22,-.22,`#33373f`],...rh([.03,.1,.3,.13,.1,-.03,`#8f8a82`]),[.12,.025,.12,0,.2,.22,`#eeeae0`],[.1,.08,.1,0,.25,.23,`#2c5e45`],[.12,.12,.16,0,.33,.25,`#2c5e45`],[.07,.03,.1,0,.31,.37,`#d9b84a`]]},[ih.TRANA]:{name:`Trana`,scale:1.3,parts:[...rh([.03,.78,.03,.06,.39,0,`#3a3d44`]),...rh([.05,.02,.12,.06,.01,.04,`#3a3d44`]),[.3,.3,.6,0,.92,-.02,`#9aa0a6`],...rh([.04,.24,.5,.16,.95,-.04,`#8f949a`]),[.32,.2,.26,0,.86,-.34,`#5d6268`],[.09,.3,.1,0,1.18,.24,`#9aa0a6`],[.08,.26,.08,0,1.45,.27,`#33373f`],...rh([.02,.22,.05,.045,1.46,.27,`#eeeae0`]),[.09,.09,.13,0,1.62,.3,`#33373f`],[.03,.03,.14,0,1.61,.43,`#6a6e72`]]},[ih.HAVSORN]:{name:`Havsörn`,scale:1.4,lift:2.2,parts:[[.3,.26,.8,0,0,0,`#5b4636`],[.2,.2,.24,0,.04,.48,`#c9b99a`],[.08,.1,.14,0,0,.64,`#d6b545`],[.34,.05,.3,0,0,-.52,`#ece8e0`],...rh([.9,.06,.62,.6,.04,.02,`#5b4636`]),...rh([.5,.05,.5,1.3,.06,0,`#4a392c`]),...rh([.18,.03,.08,1.64,.07,.16,`#3a2e26`]),...rh([.18,.03,.08,1.64,.07,.04,`#3a2e26`]),...rh([.18,.03,.08,1.64,.07,-.08,`#3a2e26`]),...rh([.08,.06,.1,.08,-.15,-.25,`#d6b545`])]},[ih.ALG]:{name:`Älg`,scale:1,parts:nh}},uh=Object.keys(lh),dh=e=>lh[e].name;function fh(e){let t=lh[e],n=new Ct,r=new V(me(t.parts),N);return r.scale.setScalar(t.scale),r.position.y=t.lift??0,n.add(r),n}var X={NOTES:`notes`,BASS:`bass`,DUNK:`dunk`,BURP:`burp`,FART:`fart`,HORN:`horn`,SING:`sing`},ph={SOFT:`soft`,COMIC:`comic`,INKED:`inked`},mh={[ph.SOFT]:`See-through boxes`,[ph.COMIC]:`Comic stickers`,[ph.INKED]:`Inked boxes`},hh={[Qt.EPA_SHORT]:[{kind:X.NOTES,at:[-.235,1.3,.2]}],[Qt.EPA_KID]:[{kind:X.BASS,at:[-.33,1.05,.3],armed:!0}],[Qt.EPA]:[{kind:X.DUNK,at:[-.27,.895,.29],armed:!0}],[Qt.RAGGARE]:[{kind:X.BURP,at:[.03,1.64,.16]}],[Qt.RAGGARE_CONNY]:[{kind:X.FART,at:[0,.82,-.2]}],[Qt.RAGGARE_FUSION]:[{kind:X.HORN,at:[-.45,2.33,.24]}],[Qt.RAGGARE_LEGEND]:[{kind:X.SING,at:[-.32,1.75,.42],unarmed:!0},{kind:X.SING,at:[.3,.945,.49],armed:!0}]},gh=[ut,`#f4f1ea`],_h=[`#f2f0ea`,`#b5562a`,`#7d6a86`,ut],vh=e=>e===X.NOTES||e===X.SING,yh=ut,bh={[X.BURP]:`#b9b27a`,[X.FART]:`#a39463`,[X.HORN]:`#c4bb83`},xh={[X.BASS]:yh,[X.DUNK]:yh,[X.BURP]:`#b5562a`,[X.FART]:`#b5562a`,[X.HORN]:`#b5562a`,[X.SING]:`#b5562a`},Sh={[X.BASS]:[`DUNK!`,`BOM!`,`WUMM!`],[X.DUNK]:[`DUNKA!`,`BOM BOM!`,`DUNK!`,`WUMM!`],[X.BURP]:[`RAAAP!`,`BÖÖRP!`,`RAP!`],[X.FART]:[`PRUTT!`,`PRRRT!`,`PFFT!`],[X.HORN]:[`TUUUT!`,`HONK!`,`TUUT-TUT!`],[X.SING]:[`WOP-BOP!`,`JA MÄN!`,`ROCK!`]},Ch=1.8,wh=e=>e===X.BASS||e===X.DUNK,Th=e=>e===X.BURP||e===X.FART||e===X.HORN,Eh={PERIOD_S:4.2,LIFE_S:1.8,PIECES:6,SPREAD_S:.5},Dh={[X.NOTES]:{PERIOD_S:2.4,LIFE_S:2.2,PIECES:5,SPREAD_S:2.4},[X.BASS]:{PERIOD_S:2.6,LIFE_S:.9,PIECES:3,SPREAD_S:.3},[X.DUNK]:{PERIOD_S:2.2,LIFE_S:.6,PIECES:4,SPREAD_S:1.2},[X.BURP]:Eh,[X.FART]:{...Eh,PERIOD_S:10,LIFE_S:2.2,PIECES:7,SPREAD_S:.7},[X.HORN]:{...Eh,PERIOD_S:3.4,LIFE_S:1.4},[X.SING]:{PERIOD_S:2.8,LIFE_S:.9,PIECES:8,SPREAD_S:.5}},Oh={[X.FART]:2.1},kh=.9,Ah=[[.07,.05,.025,0,0,0,`#000`],[.016,.15,.016,.03,.075,0,`#000`],[.05,.016,.016,.05,.14,0,`#000`]],jh=(e,t)=>[[e,t,t,0,e/2,0,yh],[e,t,t,0,-e/2,0,yh],[t,e,t,e/2,0,0,yh],[t,e,t,-e/2,0,0,yh]],Mh=(e,t)=>e.map(e=>[...e.slice(0,6),t]),Nh=e=>e===X.SING?_h:gh,Ph=(e,t)=>vh(e)?Mh(Ah,Nh(e)[t%Nh(e).length]):wh(e)?jh(.3,.025):[[.08,.08,.08,0,0,0,bh[e]]],Fh=new Map;function Ih(e,t,n){let r=Ph(e,t),i=JSON.stringify(r),a=Fh.get(i)??me(r);Fh.set(i,a);let o=new V(a,n?N:new T({vertexColors:!0,transparent:!0,depthWrite:!1}));return o.castShadow=n,o.receiveShadow=!0,o.userData.shared=!0,o.userData.owned=n?[]:[o.material],o}var Lh=`#d42a1e`,Rh=`#ff6a2a`;function zh(e,t,n){let r=e=>[0,1,2].map(t=>{let n=Math.PI/2+t/3*Math.PI*2;return new O(Math.cos(n)*e,Math.sin(n)*e)}),i=new et(r(e));return i.holes.push(new Lt(r(t).reverse())),new hn(i,{depth:n,bevelEnabled:!1}).translate(0,0,-n/2)}var Bh=null;function Vh(e){Bh??=j([[zh(.5,.38,.06),Lh],[zh(.38,.29,.05),Rh]]);let t=new V(Bh,N);return t.userData.sizeM=e,t.userData.shared=!0,t.userData.owned=[],t}var Hh=[`#b5562a`,`#f2f0ea`,`#ffffff`,`#b5562a`],Uh=[ut,ut,`#ffffff`,ut,ut],Wh={[X.DUNK]:{COLOURS:Uh,DIR:[0,.05,1],COUNT:7,SPREAD_RAD:.28,LENGTH_M:1.4,WIDTH_M:.05,LIFE_S:.28,BEATS_S:[0,.3,.6,.9]},[X.BASS]:{COLOURS:Uh,DIR:[0,0,1],COUNT:10,SPREAD_RAD:.32,LENGTH_M:1.6,WIDTH_M:.05,LIFE_S:.35},[X.BURP]:{COLOURS:Hh,DIR:[0,.25,1],COUNT:8,SPREAD_RAD:.4,LENGTH_M:.9,WIDTH_M:.04,LIFE_S:.5},[X.FART]:{COLOURS:Hh,DIR:[0,-.2,-1],COUNT:7,SPREAD_RAD:.45,LENGTH_M:.8,WIDTH_M:.045,LIFE_S:.55},[X.SING]:{COLOURS:[`#f2f0ea`,`#b5562a`,`#ffffff`,`#7d6a86`,ut],DIR:[0,.05,1],COUNT:8,SPREAD_RAD:.35,LENGTH_M:1.4,WIDTH_M:.045,LIFE_S:.35,BEATS_S:[0,.25]},[X.HORN]:{COLOURS:Hh,DIR:[0,.1,1],COUNT:10,SPREAD_RAD:.3,LENGTH_M:1.3,WIDTH_M:.045,LIFE_S:.45}},Gh=(e,t)=>vh(e)?Ih(e,t,!0):wh(e)?Vh(.34):Mf(Tf(bh[e]),.16),Kh=`#7d8a2e`,qh=`#5f5a22`,Jh={RANGE_M:4,HALF_ANGLE_RAD:Math.PI/6,WIND_UP_S:.8,GROW_S:.15,GONE_S:.4},Yh={RADIUS_M:1.25,HEIGHT_M:1.2,BEHIND_M:.6,HOLD_S:8,THIN_S:2,END_SCALE:.6,FLIES:2},Xh=(t,n)=>new k({color:e(t),transparent:!0,opacity:n,depthWrite:!1,side:2});function Zh(e){let{RANGE_M:t,HALF_ANGLE_RAD:n}=Jh,r=Xh(Kh,.25),i=new V(new Ce(t,16,Math.PI/2-n,n*2).rotateX(Math.PI/2),r),a=Xh(Kh,.4),o=new V(new qn(t*Math.tan(n),t,20,1,!0).rotateX(-Math.PI/2).translate(0,0,t/2).scale(1,.5,1),a);return i.position.y=.02-e[1],{parts:[i,o],tick:(e,t)=>{let n=e>t-Jh.WIND_UP_S,s=e<Jh.GONE_S;if(i.visible=n||s,r.opacity=n?.25*((e-(t-Jh.WIND_UP_S))/Jh.WIND_UP_S):.3,o.visible=s,!s)return;let c=Nf(Math.min(1,e/Jh.GROW_S));o.scale.set(c,c,c),a.opacity=.4*Math.min(1,(Jh.GONE_S-e)/.15)}}}function Qh(t){let{RADIUS_M:n,HEIGHT_M:r,HOLD_S:i,THIN_S:a,END_SCALE:o}=Yh,s=new Ct,c=Xh(Kh,.28),l=new V(new zn(n,20,8,0,Math.PI*2,0,Math.PI/2).scale(1,r/n,1),c),u=new V(new bn(n-.08,n+.04,40).rotateX(-Math.PI/2).translate(0,.015,0),new T({color:e(qh)})),d=[0,1,2,3].map(()=>Mf(Tf(bh[X.FART]),.35)),f=Array.from({length:Yh.FLIES},()=>new V(me([[.03,.02,.04,0,0,0,`#151515`]]),N));return s.position.set(0,-t[1],-Yh.BEHIND_M),s.add(l,u,...d,...f),{parts:[s],tick:(e,t,p)=>{if(s.visible=e<i,!s.visible)return;let m=Math.max(0,(e-(i-a))/a),h=Math.min(1,e/.3)*(1-m*(1-o));l.scale.setScalar(h),u.scale.setScalar(h),c.opacity=.28*(1-m*.6);for(let t=0;t<d.length;t++){let r=e*.35+t/d.length*Math.PI*2;d[t].position.set(Math.cos(r)*n*h,.18+Math.sin(e*2+t)*.04,Math.sin(r)*n*h)}for(let e=0;e<f.length;e++){let t=p*(5+e)+e*Math.PI;f[e].position.set(Math.cos(t)*.35,r*h+.25+Math.sin(p*13+e)*.05,Math.sin(t*1.3)*.3)}}}}function $h({kind:e,at:t},n){let r=new Ct,i=Dh[e],a=n===ph.COMIC,o=n!==ph.SOFT,s=o,c=[];r.position.set(...t);for(let t=0;t<i.PIECES;t++){let i=a?Gh(e,t):Ih(e,t,n!==ph.SOFT);c.push(i),r.add(i)}let l=s?(Sh[e]??[]).map(t=>Mf(Ef(t,xh[e]??yh),.5)):[],u=s?Wh[e]:void 0,d=u?jf(u):null;for(let e of l)e.renderOrder=2;r.add(gf(hf.WORDS,l),gf(hf.RAYS,d?d.list.map(e=>e.mesh):[]));let f=e===X.BURP?Zh(t):e===X.FART?Qh(t):null;f&&r.add(...f.parts);let p=-1,m=e===X.FART?-1:1,h=(t,n,r,s)=>{let c=Math.min(1,r/.12),l=Math.min(1,(1-r)/.4),u=n%2?1:-1,d=o?Rf(s,n):0,f=1;if(e===X.SING){let e=(n/(i.PIECES-1)-.5)*1.1;t.position.set(Math.sin(e)*Nf(r)*.9,Math.sin(r*7+n)*.06+Nf(r)*.15,Nf(r)*2.2),t.rotation.set(0,e,r*6*(n%2?1:-1)+d*Lf),f=1.3}else if(e===X.NOTES)t.position.set(Math.sin(r*6+n)*.12,Nf(r)*.8,Nf(r)*.35),t.rotation.z=Math.sin(r*5+n)*.4+d*Lf*2,f=o?1:.4+.6*c;else if(wh(e))t.position.set(0,0,Nf(r)*1.4),t.rotation.set(Math.sin(r*4+n)*.35,Math.sin(r*3+n*2)*.45,d*Lf),f=.8+Nf(r)*1.8;else{let o=(n/i.PIECES-.5)*.3,s=e===X.FART?r*.1-r*r*.05:r*.35;t.position.set(o+u*r*.12,s,m*Nf(r)*.55),a||t.rotation.set(r*2+n,r*1.5+n*.7,d*Lf),f=.6+Nf(r)*Ch}let p=(t.userData.sizeM??1)*f*(o?Pf(r)*(1+d*If*2):1);t.scale.set(p,p,p),o||(t.material.opacity=c*l*(Th(e)?.85:1))};return r.userData.tick=t=>{let n=(t+(Oh[e]??0))%i.PERIOD_S,r=Math.floor((t+(Oh[e]??0))/i.PERIOD_S);r!==p&&d&&d.roll((r+1)*7919+e.length*31),p=r,f?.tick(n,i.PERIOD_S,t);let a=l.length?l[_f(r,l.length)]:null;for(let e of l)e.visible=!1;for(let r=0;r<c.length;r++){let a=c[r],o=(n-r/i.PIECES*i.SPREAD_S)/i.LIFE_S,s=e===X.NOTES?(o%1+1)%1:o;a.visible=s>=0&&s<=1,a.visible&&h(a,r,s,t)}if(a){let r=n/kh,i=a.userData.sizeM*Pf(Math.min(r,1))*(1+Rf(t,7)*If);a.visible=r<=1,a.scale.set(i,i*.75,1),a.position.set(e===X.FART?-.25:.25,.3+r*.08,m*.1)}if(u&&d)for(let e of d.list){let t=(n-e.delay)/u.LIFE_S,r=Nf(Math.min(1,Math.max(0,t*1.6))),i=Nf(Math.min(1,Math.max(0,(t-.3)/.7))),a=Math.max((r-i)*e.reach,.001),o=e.width*(1-i*.6);e.mesh.visible=t>=0&&t<=1,e.mesh.position.copy(e.dir).multiplyScalar(i*e.reach),e.mesh.scale.set(o,a,o)}},r}var eg={MUSIC:`music`,BASS:`bass`,GAS:`gas`,SHOTS:`shots`,KNOCKOUT:`knockout`},tg={[eg.MUSIC]:`Music (the DJ, Freddie)`,[eg.BASS]:`Bass (the Dunkens)`,[eg.GAS]:`Gas (burps, farts, the horn)`,[eg.SHOTS]:`Shots (the guns)`,[eg.KNOCKOUT]:`Knockout`},ng={[X.NOTES]:eg.MUSIC,[X.BASS]:eg.BASS,[X.DUNK]:eg.BASS,[X.BURP]:eg.GAS,[X.FART]:eg.GAS,[X.HORN]:eg.GAS,[X.SING]:eg.MUSIC};function rg(e,t,n,r){let i=(hh[e]??[]).filter(e=>(!e.armed||t)&&!(e.unarmed&&t)&&r(ng[e.kind]));if(!i.length)return null;let a=new Ct,o=i.map(e=>$h(e,n));return a.add(...o),a.userData[zf]=e=>{for(let t of o)t.userData.tick(e)},a}var ig={PERIOD_S:3.2,OUT_S:[.08,2.4],STAR_ORBIT_M:.24,STAR_LIFT_M:.1,STAR_TURN_RAD_S:4.5},ag={COLOURS:[`#fff3b0`,`#ffffff`,`#fff3b0`],DIR:[0,1,.35],COUNT:12,SPREAD_RAD:1.3,LENGTH_M:.55,WIDTH_M:.035,LIFE_S:.3},og=()=>Sf(`star`,e=>Cf(e,`#ffd93b`,[e=>{for(let t=0;t<=10;t++){let n=-Math.PI/2+t/10*Math.PI*2,r=t%2?46:110;e.lineTo(128+Math.cos(n)*r,128+Math.sin(n)*r)}}])),sg=new T({vertexColors:!0,transparent:!0});function cg([e,t,n,r,i,a,o]){let s=new Ct,c=i+t/2,l=jf(ag),u=[0,1,2].map(()=>Mf(og(),.17)),d=i+t*.1,f=a+n/2,p=new V(j([-1,1].flatMap(n=>{let i=r+n*e*.21;return[[new P(e*.26,t*.2,.004).translate(i,d,f+.013),o],...[-1,1].map(t=>[new P(e*.22,e*.05,.004).rotateZ(t*Math.PI/4).translate(i,d,f+.017),bf])]})),sg);for(let e of l.list)e.mesh.position.set(r,c,a);s.add(gf(hf.RAYS,l.list.map(e=>e.mesh))),p.receiveShadow=!0,p.userData.shared=!0,p.userData.owned=[p.geometry],s.add(...u,p);let m=-1;return s.userData[zf]=e=>{let t=e%ig.PERIOD_S,n=Math.floor(e/ig.PERIOD_S),i=t>=ig.OUT_S[0]&&t<=ig.OUT_S[1];n!==m&&l.roll(n*7919+13),m=n;for(let e of l.list){let n=(t-e.delay)/ag.LIFE_S,i=Nf(Math.min(1,Math.max(0,n*1.6))),o=Nf(Math.min(1,Math.max(0,(n-.3)/.7))),s=e.width*(1-o*.6);e.mesh.visible=n>=0&&n<=1,e.mesh.position.set(r,c,a).addScaledVector(e.dir,o*e.reach),e.mesh.scale.set(s,Math.max((i-o)*e.reach,.001),s)}for(let n=0;n<u.length;n++){let o=u[n],s=e*ig.STAR_TURN_RAD_S+n/3*Math.PI*2,l=t-ig.OUT_S[0],d=ig.OUT_S[1]-t,f=l<.2?Pf(l/.2*.16)/1.2*1.2:d<.12?d/.12:1,p=o.userData.sizeM*f*(1+Rf(e,20+n)*If);o.visible=i,o.position.set(r+Math.cos(s)*ig.STAR_ORBIT_M,c+ig.STAR_LIFT_M+Math.sin(s*2)*.02,a+Math.sin(s)*ig.STAR_ORBIT_M),o.scale.set(p,p,1)}p.visible=i},s}var lg=`#b8322a`,ug=`#bdb6a8`,dg=`#2f4f7f`,fg=`#f4f1e6`,pg=`#b3171b`,mg=[.27,.27,.27,0,1.62,0,Zt],hg={id:`plat-pelle`,body:{hipY:.8,legX:.13,leg:[[.19,.68,.21,0,-.34,0,dg],[.2,.05,.22,0,-.64,0,`#24406a`],[.21,.13,.27,0,-.735,.03,`#3a3d44`]],body:[[.55,.65,.28,0,1.13,0,dg],[.46,.3,.12,0,.95,.18,dg],..._([.14,.34,.2,.345,1.27,.04,dg]),[.62,.13,.17,0,1.12,.2,dg],..._([.1,.11,.08,.27,1.15,.27,Zt]),[.13,.13,.02,.13,.38,.115,`#d2692f`],mg,[.29,.1,.29,0,1.78,0,lg],[.29,.04,.16,0,1.74,.21,lg],[.1,.07,.01,.04,1.83,.152,fg],[.07,.015,.012,.04,1.83,.158,pg],[.29,.22,.08,0,1.45,.17,ug]]},head:mg,face:{brow:ug,browH:.035,browCock:.02,eyeH:.6,smile:!1},grime:{mudM:.3,mud:.45,wear:.15}},gg={GINGER:`ginger`,BLACK:`black`,GREY:`grey`,WHITE:`white`,BROWN:`brown`,POINTED:`pointed`,TUXEDO:`tuxedo`,TABBY:`tabby`,CALICO:`calico`,TORTIE:`tortie`,BICOLOUR:`bicolour`},_g=.004,vg=.11,yg=.12,bg=(e,t,n)=>[.17800000000000002,.04,e,0,.259,t,n],xg=(e,t,n,r,i,a=!1)=>[2*((a?yg:vg)+_g),e,n,0,t,r,i],Sg=(e,t,n,r,i,a,o=!1)=>[.03,t,r,e*((o?yg:vg)+_g-.015),n,i,a],Cg=(e,t)=>[.088,.075,.138,e*.04,.3415,-.24,t],wg=(e,t)=>[.053,.02,.053,0,e,.29,t],Tg=e=>({body:[...[-.12,-.04,.05,.13].map(t=>bg(.03,t,e)),xg(.1,.209,.025,-.12,e),xg(.1,.209,.025,-.04,e),xg(.1,.209,.025,.05,e),xg(.11,.204,.025,.13,e,!0)],head:[[.03,.03,.138,0,.364,-.24,e]],tail:[wg(.29,e),wg(.36,e)]}),Eg=`#d9822b`,Dg=`#1e1e20`,Og=`#a8552a`;gg.GINGER,Tg(`#a8561e`),gg.BLACK,gg.GREY,gg.WHITE,gg.BROWN,gg.POINTED,gg.TUXEDO,gg.TABBY,Tg(`#4a3e32`),gg.CALICO,Sg(-1,.09,.18,.12,.13,Eg,!0),Sg(1,.08,.19,.1,-.12,Dg),Cg(-1,Eg),gg.TORTIE,Sg(-1,.07,.2,.09,-.06,Og),Sg(1,.06,.17,.07,0,`#d4923a`),Sg(1,.07,.19,.08,.14,Og,!0),Cg(1,Og),gg.BICOLOUR,xg(.1,.19,.12,0,Dg),.025-_g/2;var kg={TOOL:`tool`,COUNTED:`counted`},Ag={UNKNOWN_ITEM:`unknown-item`,NOT_OWNED:`not-owned`,NOT_HOLDABLE:`not-holdable`};Ag.UNKNOWN_ITEM,Ag.NOT_OWNED,Ag.NOT_HOLDABLE,[`Dä kommer svida ett tag.`,`Dä kommer synas i mårra.`,`Din lilla skitkatt!`].map(e=>`”AJAJAJ! Kattafan rev mä! `+e+`”`),kg.COUNTED,Eo(wo.u,wo.v),``+zt(i),On.FLAMES,On.STRIPES,On.RALLY_NUMBER;var jg={ROAM:0,GREET:1,PETTED:2,CHASE:3,GUARD:4,LEAP:5,CAT:6,SNIFF:7,PLAY:8};vo.uMin+2,vo.uMax-2,vo.depth-4,Eo(0,0),Eo(0,vo.depth/2),jg.CAT,jg.SNIFF,jg.PLAY;function Mg(){let e=`#6f6b65`,t=`#45423e`,n=`#aaa49a`,r=`#7b6650`;return[[.26,.24,.6,0,.42,0,e],[.27,.05,.42,0,.555,.03,t],[.1,.05,.08,-.05,.595,-.16,t],[.08,.06,.07,.06,.6,-.02,e],[.11,.045,.09,-.03,.59,.13,t],[.07,.05,.06,.04,.585,.25,e],[.03,.08,.14,-.14,.33,-.05,e],[.03,.07,.12,.14,.32,.1,e],[.03,.06,.1,-.14,.34,.2,t],[.2,.17,.06,0,.38,-.31,n],[.12,.08,.05,.02,.29,-.3,n],[.08,.32,.08,-.085,.16,-.22,e],[.08,.32,.08,.085,.16,-.22,e],[.09,.32,.09,-.085,.16,.22,e],[.09,.32,.09,.085,.16,.22,e],[.1,.1,.1,-.085,.09,-.22,r],[.1,.12,.1,.085,.08,-.22,r],[.11,.09,.11,-.085,.1,.22,r],[.11,.11,.11,.085,.09,.22,r],[.1,.03,.11,-.085,.015,-.24,n],[.1,.03,.11,.085,.015,-.24,n],[.19,.05,.16,0,.58,-.33,`#b8322a`],[.22,.2,.2,0,.66,-.4,e],[.08,.06,.06,.03,.78,-.37,t],[.14,.1,.15,0,.6,-.555,e],[.16,.08,.1,0,.53,-.57,n],[.07,.05,.04,.02,.48,-.58,n],[.05,.04,.03,0,.64,-.635,`#141414`],[.03,.03,.01,-.055,.7,-.505,`#141414`],[.03,.03,.01,.055,.7,-.505,`#141414`],[.08,.04,.04,-.06,.735,-.505,n],[.08,.04,.04,.065,.74,-.505,n],[.04,.15,.08,-.125,.64,-.38,t],[.07,.07,.03,.08,.79,-.36,t],[.07,.03,.06,.1,.82,-.39,t]]}function Ng(){return[[.05,.05,.2,0,.05,.1,`#6f6b65`],[.08,.07,.12,0,.05,.22,`#45423e`]]}var Pg={y:.52,z:.3},Fg={PELLE_NOW:`pelle-now`,PELLE:`pelle`,BULTEN_NOW:`bulten-now`,BULTEN:`bulten`},Ig=`#a8843f`,Lg={mudM:.3,mud:.5,wear:.2};function Rg(){let e=`#6f6b65`,t=`#45423e`,n=`#7b6650`;return[[.26,.24,.6,0,.36,0,e],[.27,.05,.42,0,.495,.03,t],[.1,.05,.08,-.05,.535,-.16,t],[.08,.06,.07,.06,.54,-.02,e],[.11,.045,.09,-.03,.53,.13,t],[.07,.05,.06,.04,.525,.25,e],[.03,.08,.14,-.14,.27,-.05,e],[.03,.07,.12,.14,.26,.1,e],[.03,.06,.1,-.14,.28,.2,t],[.2,.17,.06,0,.32,-.31,ug],[.12,.08,.05,.02,.23,-.3,ug],..._([.08,.26,.08,.085,.13,-.22,e]),..._([.09,.26,.09,.085,.13,.22,e]),[.1,.1,.1,-.085,.09,-.22,n],[.1,.12,.1,.085,.08,-.22,n],[.11,.09,.11,-.085,.1,.22,n],[.11,.11,.11,.085,.09,.22,n],..._([.1,.03,.11,.085,.015,-.24,ug]),[.27,.07,.14,0,.47,-.29,lg],[.07,.06,.02,0,.455,-.37,Ig],[.025,.025,.005,0,.455,-.382,`#2e2e2e`],[.25,.23,.22,0,.6,-.4,e],[.08,.06,.06,.03,.735,-.37,t],[.16,.1,.12,0,.55,-.56,e],[.19,.07,.09,0,.5,-.56,ug],[.07,.05,.04,0,.585,-.635,`#141414`],..._([.03,.03,.01,.06,.64,-.515,`#141414`]),[.08,.04,.04,-.065,.675,-.515,ug],[.08,.04,.04,.07,.68,-.515,ug],[.04,.15,.08,-.14,.58,-.38,t],[.07,.07,.03,.09,.745,-.36,t],[.07,.03,.06,.11,.775,-.39,t]]}function zg(e,t,n=!1){let r=e=>me(n?e.map(h):e),i=r(e),a=r(Ng()),o=new u().compose(new R(0,t,Pg.z),new An().setFromEuler(new vt(-.5,0,0)),new R(1,1,1));if(n){let e=ue([i,a.clone().applyMatrix4(o)]),t=e.attributes.color.array,n=i.attributes.color.array.length;Me(e,Lg,Fg.BULTEN.length),i.attributes.color.array.set(t.subarray(0,n)),a.attributes.color.array.set(t.subarray(n)),e.dispose()}let s=new V(i,N),c=new V(a,N);return c.position.set(0,t,Pg.z),c.rotation.x=-.5,s.add(c),Bg(s)}function Bg(e){let t=new Ct;return e.rotation.y=Math.PI,t.add(e),t}var Vg={[Fg.PELLE_NOW]:{name:`Plåt-Pelle today`,build:()=>Bg(Fc())},[Fg.PELLE]:{name:`Plåt-Pelle · draft`,build:()=>{let e=new Ct;return e.add(In(hg)),e}},[Fg.BULTEN_NOW]:{name:`Bulten today`,build:()=>zg(Mg(),Pg.y)},[Fg.BULTEN]:{name:`Bulten · draft`,build:()=>zg(Rg(),Pg.y-.06,!0)}},Hg=Object.keys(Vg),Ug=e=>Vg[e].name,Wg=e=>Vg[e].build(),Gg=`kaparen`,Kg=`knallen-shop`,qg=`knallen-cards`,Z=Qt,Jg=new URLSearchParams(location.search),Yg=`traktor`,Xg=[...ne.map(e=>({id:e.id,name:e.name})),{id:Yg,name:_n.traktor.name}],Zg=Object.keys(df),Qg=e=>e[0].toUpperCase()+e.slice(1).replaceAll(`-`,` `);function $g(e){let t=df[e](),n=new Ct;return n.add(new V(t.body,new T({vertexColors:!0}))),t.glass&&n.add(new V(t.glass,new T({vertexColors:!0}))),n}var e_=[[`lamp-arm`,-6.5],[`bench-wood`,-4.6],[`bin-green`,-3.4],[`mailbox-stand-3`,8.4],[`silage-bale-white`,10.4]],t_={PEOPLE:`people`,ANIMALS:`animals`,WEAPONS:`weapons`,PROPS:`props`,SCENES:`scenes`},n_={[t_.PEOPLE]:`People`,[t_.ANIMALS]:`Animals`,[t_.WEAPONS]:`Weapons`,[t_.PROPS]:`Props`,[t_.SCENES]:`Scenes`},r_={DRAFT:`draft`,IN_GAME:`in-game`,SKETCH:`sketch`},i_={[r_.DRAFT]:`Draft`,[r_.IN_GAME]:`In the game`,[r_.SKETCH]:`Sketch`},a_=`all`,o_={[t_.PEOPLE]:`docs/plans/npc-drafts/people-model.ts`,[t_.ANIMALS]:`docs/plans/npc-drafts/animals-model.ts`,[t_.WEAPONS]:`docs/plans/paintball-pistol/pickadoll-model.ts`,[t_.PROPS]:`src/world/mesh/street-furniture.ts`,[t_.SCENES]:`docs/plans/npc-drafts/preview.html`},s_=[[`Jaktlaget`,[Z.JAGARE,Z.JAGARE_SHORT]],[`EPA-gänget`,[Z.EPA_GIRL,Z.EPA,Z.EPA_KID,Z.EPA_SHORT]],[`Raggarna`,[Z.RAGGARE_BRUD,Z.RAGGARE,Z.RAGGARE_CONNY,Z.RAGGARE_FUSION,Z.RAGGARE_LEGEND]],[`Pigga Pensionärer`,[Z.PENSIONER,Z.PENSIONER_MAN]],[`Kiosken`,[Z.KIOSK_KEEPER,Z.KIOSK_KEEPER_NIGHT]],[`Polisen`,[Z.POLICE_DONK,Z.POLICE_DUNK,Z.POLICE_LOCAL,Z.POLICE_CITY,Z.POLICE_RIOT,Z.POLICE_SWAT,Z.LANDSFISKAL,Z.P_VAKT]],[`The crowd`,[Z.JOGGER,Z.PRAM_PARENT,Z.FARMER,Z.JKPG,Z.CHILD]],[`On the road`,[Z.KNALLEN,Z.DRAGEN]],[`Player characters`,[Z.KAPAREN]]],c_={[Z.RAGGARE_LEGEND]:`Also a Pigga Pensionär`,[Z.RAGGARE_FUSION]:`Wagge and Conny fused`,[Z.KIOSK_KEEPER_NIGHT]:`After dark`,[Z.POLICE_LOCAL]:`One star`,[Z.POLICE_CITY]:`Two stars`,[Z.POLICE_RIOT]:`Three stars`,[Z.P_VAKT]:`Not police`,[Z.POLICE_DONK]:`Before the stars`,[Z.POLICE_DUNK]:`Before the stars`,[Z.POLICE_SWAT]:`When Värnamo doesn't come`,[Z.LANDSFISKAL]:`For unpaid fines`,[Z.KAPAREN]:`Left Jaktlaget for the woods; rides for his own pirate crew`,[Z.KNALLEN]:`A pedlar from Borås on a round of the village; armed, his staff`,[Z.DRAGEN]:`Knallen's old bandmate; plays at his stops`},l_=[[`Pistol`,`Kiosken`,[[`1`,`Tier 1`],[`2`,`Tier 2`],[`3`,`Tier 3`],[`4`,`Trisspuffran`,!0]]],[`Rifle`,`Jaktlaget`,[[`r1`,`Tier 1`],[`r2`,`Tier 2`],[`r3`,`Tier 3`],[`gp`,`Guldärtpuffran`,!0]]],[`Sprayer`,`Skroten`,[[`s1`,`Tier 1`],[`s2`,`Tier 2`],[`s3`,`Tier 3`]]],[`Dunken`,`EPA-gänget`,[[`d1`,`Tier 1`],[`d2`,`Tier 2`],[`d3`,`Tier 3 · Basbazookan`]]],[`Dans`,`Moheda’s raggare`,[[`k`,`Kassettbandaren`],[`j`,`Ljuva åren`,!0]]],[`Crossbow`,`Jaktlaget`,[[`g`,`Gamla Bettan`,!0]]],[`Revolver`,`Freddie För Tusan`,[[`rr`,`Rock-Rullen`,!0]]],[`Minigun`,`no gang yet`,[[`mg`,`Minigun`]]],[`Shovel`,`Smedjan`,[[`m1`,`Tier 1`],[`m2`,`Tier 2`],[`m3`,`Tier 3`]]],[`Garage`,`Raggarna`,[[`tj`,`Tier 1 · Däckjärnet`],[`hk`,`Tier 2 · Hjulkorset`],[`dk`,`Tier 3 · Domkraften`],[`km`,`Kammen`]]],[`Fotanglar`,`Skroten`,[[`f1`,`One`],[`f7`,`On the road`]]]],u_=[...s_.flatMap(([e,t])=>t.map(t=>({id:`p:${t}`,name:ct(t),category:t_.PEOPLE,family:e,status:r_.DRAFT,kind:t,note:c_[t]}))),{id:`pelle`,name:`Plåt-Pelle`,category:t_.PEOPLE,family:`Skroten`,status:r_.IN_GAME,source:`src/game/render/skroten.ts`,note:`As the game draws him today (Martina’s)`},{id:`sk:${Fg.PELLE}`,name:Ug(Fg.PELLE),category:t_.PEOPLE,family:`Skroten`,status:r_.DRAFT,source:`src/game/cast/plat-pelle.ts`,note:`A belly, crossed arms, boots and his own price card in his cap band (skroten-model.ts)`},...[Fg.BULTEN_NOW,Fg.BULTEN].map(e=>({id:`sk:${e}`,name:Ug(e),category:t_.ANIMALS,family:`Skroten`,status:e===Fg.BULTEN?r_.DRAFT:r_.IN_GAME,source:e===Fg.BULTEN?`docs/plans/npc-drafts/skroten-model.ts`:`src/game/yard-dog.ts`,note:e===Fg.BULTEN?`Shorter legs, a bigger head and nose, his red collar showing and a brass nut for a tag`:`As the game draws him today (src/game/yard-dog.ts)`})),...[[`now`,`Today’s one body`],[`a`,`A · Tidier boxes`],[`b`,`B · Toy figures`],[`c`,`C · Pixel skins`]].map(([e,t])=>({id:`v:${e}`,name:t,category:t_.PEOPLE,family:`Earlier sketches`,status:r_.SKETCH})),...uh.map(e=>({id:`a:${e}`,name:dh(e),category:t_.ANIMALS,family:`Style samples`,status:r_.DRAFT})),...l_.flatMap(([e,t,n])=>n.map(([n,r,i])=>({id:`w:${n}`,name:r,category:t_.WEAPONS,family:e,maker:t,legendary:i,status:r_.DRAFT,gun:n}))),...Zg.map(e=>({id:`prop:${e}`,name:Qg(e),category:t_.PROPS,family:Qg(e.split(`-`)[0]),status:r_.IN_GAME})),...Xg.map(e=>({id:`ctx:${e.id}`,name:`By the ${e.name}`,category:t_.SCENES,family:`Street scenes`,status:r_.DRAFT,note:`Three villagers, a house and street props beside one of the game’s cars`})),{id:Gg,name:`Kaparen and his crosser`,category:t_.SCENES,family:`Player characters`,status:r_.DRAFT,note:`The game’s Husqvarna in camo, specced up, with the crew’s flag on a whip`},{id:Kg,name:`Knallen’s shop at a stop`,category:t_.SCENES,family:`On the road`,status:r_.DRAFT,note:`The pack off, the rug out and the goods on it, Dragen beside him; the day’s find in gold on a crate`},{id:qg,name:`Knallen and Dragen at cards`,category:t_.SCENES,family:`On the road`,status:r_.DRAFT,note:`The pack laid down for a table, poker by the lamp; Dragen has an ace up his sleeve`},{id:`sk:${Hg.join(`,`)}`,name:`Pelle and Bulten, today and the draft`,category:t_.SCENES,family:`Skroten`,status:r_.DRAFT,note:`Red is their household colour, and the owner’s beard is his dog’s grey`}],d_=new Map(u_.map(e=>[e.id,e])),f_=Rn(`d`);function p_(e){let t=e.filter(e=>e.kind).map(e=>e.kind);if(t.length>1)return`g:${[...f_.filter(e=>t.includes(e)),...t.filter(e=>!f_.includes(e))].join(`,`)}`;for(let t of[`a:`,`prop:`])if(e.length>1&&e.every(e=>e.id.startsWith(t)))return`${t}${e.map(e=>e.id.slice(t.length)).join(`,`)}`;return null}var m_=p_(u_.filter(e=>e.kind)),h_=new Map([[m_,`Everyone`]]),g_=new Set([Z.KIOSK_KEEPER,Z.KNALLEN]),__={[Z.JAGARE]:{hand:[-.4,.84,.05],gun:`r3`},[Z.JAGARE_SHORT]:{hand:[-.26,.72,.05],gun:`r1`},[Z.EPA_GIRL]:{hand:[-.3,.83,.05],gun:`d1`},[Z.EPA]:{hand:[-.27,.82,.05],gun:`d2`},[Z.EPA_KID]:{hand:Mn(Z.EPA_KID),gun:`d3`},[Z.RAGGARE_LEGEND]:{hand:[.3,.9,.15],gun:`rr`},[Z.RAGGARE]:{hand:Et(Z.RAGGARE),gun:`hk`},[Z.RAGGARE_CONNY]:{hand:Et(Z.RAGGARE_CONNY),gun:`dk`},[Z.RAGGARE_BRUD]:{hand:Et(Z.RAGGARE_BRUD),gun:`km`}},v_={OWN:`own`,NONE:`none`},y_=l_.flatMap(([,,e])=>e.map(([e])=>e));function b_(e){return Q.weapon===v_.NONE?{held:null}:Q.weapon===v_.OWN?{held:__[e]?{...__[e],own:!0}:g_.has(e)?{own:!0}:null}:{held:{gun:Q.weapon,hand:Mn(e)??__[e]?.hand??Et(e)}}}var x_=matchMedia(`(pointer: coarse)`).matches,S_=new ro({antialias:!0});S_.info.autoReset=!1,Vc(S_,Bc(x_,devicePixelRatio)),document.body.prepend(S_.domElement);var C_=new Yt;C_.background=bt(`#dfe7ea`);var w_=new ot(30,1,.05,120),{hemi:T_,sun:E_}=Hc(14);E_.position.copy(Lc).multiplyScalar(20),E_.shadow.camera.far=60,C_.add(T_,E_,E_.target);var D_=new vl(S_,{coarse:x_}),O_=new k({color:0}),k_=new V(new xn(60,60).rotateX(-Math.PI/2),new Dt({opacity:.22}));k_.receiveShadow=!0,C_.add(k_);var A_={COLOUR:`colour`,SILHOUETTE:`silhouette`,GRAY:`gray`},Q={id:Jg.get(`model`)??m_,weapon:Jg.has(`armed`)?v_.OWN:y_.includes(Jg.get(`weapon`))?Jg.get(`weapon`):v_.NONE,page:Math.max(0,(Number(Jg.get(`page`))||1)-1),names:Jg.get(`names`)!==`off`,test:Object.values(A_).includes(Jg.get(`test`))?Jg.get(`test`):A_.COLOUR,side:Jg.has(`side`),fx:Object.values(ph).includes(Jg.get(`fx`))?Jg.get(`fx`):ph.COMIC,edges:Object.values(Gt).includes(Jg.get(`edges`))?Jg.get(`edges`):Gt.BOX},j_=Object.values(eg),M_=e=>`fx:${e}`,N_=e=>Q[M_(e)],P_=new Set((Jg.get(`fx-off`)??``).split(`,`));for(let e of j_)Q[M_(e)]=e===eg.KNOCKOUT?Jg.has(`ko`):!P_.has(e);var F_=Object.values(hf),I_=e=>`layer:${e}`,L_=e=>Q[I_(e)],R_=new Set((Jg.get(`fx-layers-off`)??``).split(`,`));for(let e of F_)Q[I_(e)]=!R_.has(e);var z_=e=>{if(!e.isMesh)return;let t=Array.isArray(e.material)?e.material[0]:e.material;t.isMeshBasicMaterial?e.visible=Q.test!==A_.SILHOUETTE:(e.castShadow=!t.transparent&&!e.userData.inHand,e.receiveShadow=!0)},B_=new Set([Z.KIOSK_KEEPER,Z.KIOSK_KEEPER_NIGHT]),V_=[[1.06,1,.5,0,.5,.45,`#e9e4d8`],[1.1,.05,.54,0,1.025,.45,`#b8bcc0`],[1.06,.08,.02,0,.92,.71,`#f2c230`]];function H_(e,t){let{held:n}=e===`d`?b_(t):{held:null},r=!!n?.own,i=At(e,t,Q.edges,r&&g_.has(t)||!!n?.gun&&!!Mn(t),r);i.userData.triangles=f(i),i.userData.label=ct(t),i.userData.name=ct(t);let a=rg(t,r,Q.fx,N_);if(a&&i.add(a),N_(eg.KNOCKOUT)&&e===`d`&&i.add(cg($e(t))),B_.has(t)&&i.add(new V(me(V_),N)),n?.gun){let e=Jm(n.gun).model,t=N_(eg.SHOTS)&&Zf(n.gun,e);for(let t of e.children)t.userData.inHand=!0;t&&e.add(t),e.rotation.y=Math.PI,e.position.set(...n.hand),i.add(e)}return i}function U_(e){let t=new Ct;return e.forEach((n,r)=>{n.position.x=(r-(e.length-1)/2)*1.15,n.rotation.y+=Q.side?Math.PI/2:0,t.add(n)}),t}function W_(e,t=.6){let n=new Ct,r=e.map(e=>new g().setFromObject(e).getSize(new R).x),i=-(r.reduce((e,t)=>e+t,0)+t*(e.length-1))/2;return e.forEach((e,a)=>{e.position.x=i+r[a]/2,e.rotation.y+=Q.side?Math.PI/2:0,i+=r[a]+t,n.add(e)}),n}var G_=null,K_=new Td(!1);async function q_(t){if(t===Yg){let e=_n.traktor.cols[0],t=new V(xe(Yg,e),x(e));return t.castShadow=t.receiveShadow=!0,Object.assign(new Ct().add(t),{userData:{shared:!0,owned:[]}})}let n=Je(t),r=_n[n.archetype].cols[0],i=(await K_.template({id:n.id,url:`./${n.url}`})).clone(!0);return i.userData.shared=!0,i.userData.owned=[],i.traverse(t=>{t.isMesh&&(t.castShadow=!t.name.startsWith(`glass_`),t.receiveShadow=!0,ze(t.name)&&(t.material=t.material.clone(),t.material.color.copy(e(r)),i.userData.owned.push(t.material)))}),i}function J_(){let e=new Ct,t=[-5,-4,-5,4,5,4,5,-4];return e.userData.ownShadows=!0,{village:e,frames:Ed(e,{b:[{p:t,h:5.5,k:0,g:[-5,0,5,0,4]}]},{heightAt:()=>0},{rnd:()=>.5,pick:e=>e[0],maxAnisotropy:S_.capabilities.getMaxAnisotropy(),flatWalls:!0,boardSeams:!0,toonWindows:!0,windowFramesM:80})}}async function Y_(t){let n=new Ct,r=U_([Z.JAGARE,Z.EPA_GIRL,Z.RAGGARE].map(e=>H_(`d`,e))),i=await q_(t),a=new Ct,{village:o,frames:s}=J_(),c=new V(new xn(40,40).rotateX(-Math.PI/2),new T({color:e(`#7d8f5a`)}));i.rotation.y=-Math.PI/2,i.position.set(4,0,.6),o.position.set(.5,0,-9),c.position.y=-.005,c.receiveShadow=!0;for(let[e,t]of e_){let n=$g(e);n.position.set(t,0,-2.2),a.add(n)}return n.add(r,i,o,a),{model:n,lawn:c,frames:s,caption:`By the ${Xg.find(e=>e.id===t).name}, a house and street props, as the game draws them`,context:!0,fit:[r,i],fitK:2.2,group:!0}}var X_=`husqvarna-250cr`,Z_=[rt,Pt,rn,mn].map(t=>e(t)),Q_=`camo`,$_=[[/white plastic|plate white/,Q_],[/frame/,`#2e302c`],[/seat/,`#2b2722`],[/rim/,`#2f3032`],[/tank stripe yellow|plate ring|spring/,Cn],[/tank stripe blue/,kn]],ev=(e,t,n)=>{let r=Math.sin(Math.floor(e/.09)*127.1+Math.floor(t/.09)*311.7+Math.floor(n/.09)*74.7)*43758.5;return r-Math.floor(r)};function tv(e){let t=e.index?e.toNonIndexed():e.clone(),n=t.attributes.position,r=new Float32Array(n.count*3);for(let e=0;e<n.count;e+=3){let t=(n.getX(e)+n.getX(e+1)+n.getX(e+2))/3,i=(n.getY(e)+n.getY(e+1)+n.getY(e+2))/3,a=(n.getZ(e)+n.getZ(e+1)+n.getZ(e+2))/3,o=Z_[Math.floor(ev(t,i,a)*Z_.length)];for(let t=0;t<3;t++)r.set([o.r,o.g,o.b],(e+t)*3)}return t.setAttribute(`color`,new Wt(r,3)),t}var nv=[[.2,.03,.5,0,.36,.02,`#5a5d58`],...[-1,1].flatMap(e=>[[.05,.06,.15,e*.39,1.22,-.25,rn],[.09,.22,.34,e*.23,.82,.5,`#4a3f38`]]),[.5,.16,.16,0,1.06,.78,rt],...[-.14,.14].map(e=>[.03,.17,.17,e,1.06,.78,xt]),[.1,.26,.18,-.3,.86,.05,`#4f5a3a`],[.03,.04,.1,-.3,1.01,.05,kn]],rv={x:.16,z:.92,bottom:.92,top:2.45},iv={w:.5,h:.34};function av(){let e=rv.top-iv.h/2-.02,t=rv.z+iv.w/2+.015,n=n=>{let r=new Ct;return r.add(new V(me(Vn(0,0,.008,.26,1,.006)),N)),r.rotation.y=n*Math.PI/2,r.position.set(rv.x,e,t),r},r=new Ct;return r.add(new V(me([[.016,rv.top-rv.bottom,.016,rv.x,(rv.top+rv.bottom)/2,rv.z,xt],[.01,iv.h,iv.w,rv.x,e,t,`#2b2c2e`]]),N),n(1),n(-1)),r}async function ov(){let t=Je(X_),n=(await K_.template({id:t.id,url:`./${t.url}`})).clone(!0);n.userData.shared=!0,n.userData.owned=[],n.traverse(t=>{if(!t.isMesh)return;let r=t.material.name.toLowerCase(),i=$_.find(([e])=>e.test(r))?.[1];i&&(t.material=t.material.clone(),n.userData.owned.push(t.material),i===Q_?(t.geometry=tv(t.geometry),t.material.vertexColors=!0,t.material.color.set(16777215),n.userData.owned.push(t.geometry)):t.material.color.copy(e(i)))});let r=[];if(n.getObjectByName(`steering`)?.traverse(e=>e.isMesh&&/^plate white/i.test(e.material.name)&&r.push(e)),r[0]){let e=new g().setFromObject(r[0]),t=new V(me([-.055,.055].map(t=>[.07,.06,.04,t,(e.min.y+e.max.y)/2,e.min.z-.015,`#fff6c8`])),N);r[0].parent.attach(t)}return n.add(new V(me(nv),N),av()),n.traverse(e=>e.isMesh&&e.material===N&&n.userData.owned.push(e.geometry)),n.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),n.rotation.z=.08,n}async function sv(){let e=new Ct,t=H_(`d`,Z.KAPAREN),n=await ov(),r=fh(ih.HOFMASTAREN);return r.position.set(.29,1.55,-.02),t.add(r),n.rotation.y=-Math.PI/2,n.position.set(.45,0,-.8),t.position.set(-.95,0,.75),t.rotation.y=.3,e.add(t,n),{model:e,caption:`Kaparen and Hofmästaren, his crow: left Jaktlaget for the woods, rides speedway for his own pirate crew. The game’s Husqvarna, in camo and specced up`,context:!0,fit:[t,n],fitK:2.6}}function cv(){let e=new Ct,{man:t,stall:n}=Ae(Q.edges),r=H_(`d`,Z.DRAGEN);return t.userData.triangles=f(t),r.position.set(-1.25,0,.35),r.rotation.y=.5,e.add(t,n,r),e.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),{model:e,caption:`Knallen at a stop on his round: the pack off, the rug out, every good tagged. Dragen plays while he sells`,context:!0,fit:[e],fitK:3}}var lv=new Set(Object.values(Z)),uv=e=>d_.has(e),dv=()=>innerWidth<700?3:8;function fv(e){let t=dv(),n=Math.max(1,Math.ceil(e.length/t)),r=Math.min(Math.max(Q.page,0),n-1);return r!==Q.page&&(Q.page=r,_y()),e.slice(Q.page*t,(Q.page+1)*t)}var pv=(e,t)=>(e.userData.label=t,e);function mv(e){let[t,n]=e.includes(`:`)?e.split(/:(.*)/s):[e,``],r=n.split(`,`);if(t===`p`&&lv.has(n))return{model:U_([H_(`d`,n)]),caption:ct(n)};if(t===`g`&&r.every(e=>lv.has(e))){let e=fv(r);return{model:U_(e.map(e=>H_(`d`,e))),caption:e.map(ct).join(` · `),group:!0,total:r.length}}if(t===`v`&&uv(e)){let e=fv(mt);return{model:U_(e.map(e=>pv(At(n,e),ct(e)))),caption:e.map(ct).join(` · `),group:!0,total:mt.length}}if(t===`w`&&uv(e)){let{name:e,model:t}=Jm(n),r=N_(eg.SHOTS)&&Zf(n,t);return r&&t.add(r),{model:t,caption:e,weapon:!0}}if(t===`a`&&r.every(e=>uh.includes(e))){let e=fv(r);return{model:W_(e.map(e=>pv(fh(e),dh(e)))),caption:`${e.map(dh).join(` · `)}, birds bigger than life to read from the chase camera`,group:r.length>1,total:r.length,animals:!0}}if(t===`sk`&&r.every(e=>Hg.includes(e)))return{model:W_(r.map(e=>pv(Wg(e),Ug(e)))),caption:r.map(Ug).join(` · `),group:r.length>1,total:r.length,animals:!0};if(t===`ctx`&&Xg.some(e=>e.id===n))return Y_(n);if(e===Gg)return sv();if(e===Kg)return cv();if(e===qg){let e=Jt(Q.edges);return e.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),{model:e,caption:`An evening at a stop: poker over the pack, by the lamp. Dragen has an ace up his sleeve; Knallen knows`,context:!0,fit:[e],fitK:2.6}}if(t===`prop`&&r.every(e=>Zg.includes(e))){let e=fv(r);return{model:W_(e.map(e=>pv($g(e),Qg(e)))),caption:e.map(Qg).join(` · `),group:r.length>1,total:r.length,props:!0}}if(e===`pelle`){let e=Fc();return e.rotation.y=Math.PI,{model:U_([e]),caption:`Plåt-Pelle, as the game draws him today (Martina’s)`}}return{model:new Ct,caption:`Unknown model: ${e}`,unknown:!0}}var hv=new Ct;hv.userData[Un]=!0,C_.add(hv);var gv=new ht(20,20,e(10135213),e(12766417));gv.material.transparent=!0,gv.material.opacity=.6,C_.add(gv);var _v=(e,t)=>{let n=Number(Jg.get(e)??t);return Number.isFinite(n)?n:t},vv=ce.degToRad(_v(`yaw`,20)),yv=ce.degToRad(_v(`pitch`,8));w_.position.set(Math.sin(vv)*Math.cos(yv),Math.sin(yv),Math.cos(vv)*Math.cos(yv));var bv=new m(w_,S_.domElement),xv=matchMedia(`(prefers-reduced-motion: reduce)`).matches;bv.autoRotateSpeed=1.5,bv.addEventListener(`start`,()=>bv.autoRotate=!1);var Sv=!0,Cv=()=>Sv=!0;bv.addEventListener(`change`,Cv);var wv=document.querySelector(`.caption`),Tv=new R,Ev=new g,Dv=new R,Ov=null,kv=[],Av=[];function jv(e){if(!(e.userData.shared||e.userData.ownShadows)){z_(e);for(let t of e.children)jv(t)}}var Mv=new Set([N,O_]);function Nv(e,t){if(e.userData.shared)for(let t of e.userData.owned??[])t.dispose();else{if(e.isMesh){e.isInstancedMesh&&e.dispose(),e.geometry&&!t.has(e.geometry)&&e.geometry.dispose();for(let n of[e.material].flat())n&&!Mv.has(n)&&!t.has(n)&&(n.map?.dispose(),n.dispose())}for(let n of e.children)Nv(n,t)}}var Pv=e=>{let t=new Set;return e.traverse(e=>{e.geometry&&t.add(e.geometry);for(let n of[e.material??[]].flat())t.add(n)}),t},Fv=null,Iv=0;async function Lv(){let e=++Iv,t=await mv(Q.id);if(e!==Iv){Nv(t.model,Pv(Ov??new Ct)),t.lawn&&Nv(t.lawn,new Set);return}let n=Pv(t.model);Ov&&(hv.remove(Ov),Nv(Ov,n)),Fv&&(C_.remove(Fv),Nv(Fv,n)),Fv=t.lawn??null,Fv&&C_.add(Fv),G_=t.frames??null,Ov=t.model,jv(Ov),Ov.traverse(e=>{e.userData.effectLayer&&(e.visible=L_(e.userData.effectLayer))}),kv=[],Av=[],Ov.traverse(e=>{e.userData.tickEffects&&(kv.push(e.userData[zf]),Av.push(e))}),hv.add(Ov),Cv(),S_.domElement.style.filter=Q.test===A_.GRAY?`grayscale(1)`:``,gv.visible=!t.weapon&&!t.unknown&&!t.context&&Q.test!==A_.SILHOUETTE;let r=Vv.some(e=>Q.id.startsWith(e));Ty.disabled=Oy.disabled=!r,Ey.hidden=ky.hidden=r;let i=r||Q.id.startsWith(`w:`);jy.disabled=Ny.disabled=!i,Ay.hidden=i,oy(),Rv=t,hy={},Uy(t),t.unknown?(wv.textContent=t.caption,Gy=[],Wy.replaceChildren(),gy()):(bv.autoRotate=!t.group&&!Jg.has(`yaw`)&&!xv,zv(t))}var Rv=null;function zv(e){Tv.copy(w_.position).sub(bv.target).normalize(),Ev.makeEmpty();let t=Av.map(e=>[e,e.parent]);for(let[e,n]of t)n.remove(e);for(let t of e.fit??[Ov])Ev.expandByObject(t);if(Gy=[],Wy.replaceChildren(),e.group)for(let e of Ov.children){if(!e.userData.label)continue;let t=new g().setFromObject(e),n=$(`span`,`label`,e.userData.label);Wy.append(n),Gy.push({el:n,at:new R((t.min.x+t.max.x)/2,t.max.y+.06,t.max.z)})}for(let[e,n]of t)n.add(e);Ev.getCenter(bv.target);let n=Ev.getSize(Dv),r=Math.max(n.x,n.y,n.z),i=Math.max(n.x,n.z)*1.9/Math.max(w_.aspect,.4),a=innerWidth<700?1.3:1,o=Math.max(e.weapon?1.1:2.4,r*(e.fitK??2.4),i)*a;w_.position.copy(Tv).multiplyScalar(o).add(bv.target);let s=e=>e<1?`${Math.round(e*100)} cm`:`${e.toFixed(2)} m`;wv.textContent=e.context?e.caption:e.weapon?`${e.caption} — ${s(n.z)} long, ${f(Ov)} triangles`:e.animals||e.props?`${e.caption} — up to ${Bv(Ov)} triangles each`:`${e.caption} — ${e.group?`up to `:``}${Bv(Ov)} triangles${e.group?` a person`:`, ${s(n.y)} tall`}`;let c=e.weapon?f(Ov):Bv(Ov),l=e.group||e.animals||e.props;hy=e.context?{}:e.weapon?{triangles:String(c),size:s(n.z),sizeName:`Length`}:{triangles:l?`up to ${c} each`:String(c),size:l?``:s(n.y),sizeName:`Height`},gy(),window.__drawn=!1,Cv()}var Bv=e=>Math.max(...e.children.map(e=>e.userData.triangles??f(e))),Vv=[`p:`,`g:`,`ctx:`],Hv=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`,Uv=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`,$=(e,t,n)=>{let r=document.createElement(e);return t&&(r.className=t),n!==void 0&&(r.textContent=n),r},Wv={find:Jg.get(`find`)??``,cat:Object.values(t_).includes(Jg.get(`cat`))?Jg.get(`cat`):a_,status:Object.values(r_).includes(Jg.get(`status`))?Jg.get(`status`):a_},Gv=()=>Wv.find.toLowerCase().split(/\s+/).filter(Boolean),Kv=e=>[e.name,e.family,e.maker,e.note,n_[e.category],i_[e.status],e.id,e.legendary&&`legendary`].filter(Boolean).join(` `).toLowerCase(),qv=(e,t)=>(t===`cat`||Wv.cat===a_||e.category===Wv.cat)&&(Wv.status===a_||e.status===Wv.status)&&Gv().every(t=>Kv(e).includes(t)),Jv=document.querySelector(`.search`),Yv=document.querySelector(`.chips`),Xv=document.querySelector(`.seg`),Zv=document.querySelector(`.list`);Jv.value=Wv.find;var Qv=[],$v=new Map,ey=new Set,ty=new Set,ny=(e,t)=>`${e}/${t}`;function ry(e,t,n,r){e.replaceChildren(...t.map(([e,t,i])=>{let a=$(`button`,``,t);return a.type=`button`,a.setAttribute(`aria-pressed`,String(n===e)),i!==void 0&&a.append($(`span`,`n`,String(i))),a.addEventListener(`click`,()=>r(e)),a}))}function iy(e,t){let n=$(`button`,`all`,`Show all`);return n.type=`button`,n.title=`${t} in a lineup`,n.addEventListener(`click`,n=>{n.preventDefault(),h_.set(e,t),sy(e)}),n}function ay(){let e=Object.fromEntries(Object.values(t_).map(e=>[e,u_.filter(t=>t.category===e&&qv(t,`cat`)).length]));if(ry(Yv,[[a_,`All`,Object.values(e).reduce((e,t)=>e+t,0)],...Object.values(t_).map(t=>[t,n_[t],e[t]])],Wv.cat,e=>{Wv.cat=e,_y(),ay()}),ry(Xv,[[a_,`All`],[r_.DRAFT,i_[r_.DRAFT]],[r_.IN_GAME,i_[r_.IN_GAME]]],Wv.status,e=>{Wv.status=e,_y(),ay()}),Qv=u_.filter(e=>qv(e)),$v.clear(),Zv.replaceChildren(),!Qv.length){Zv.append($(`p`,`empty`,`Nothing matches. Clear the search or pick All.`));return}let t=Gv().length>0;for(let e of Object.values(t_)){let n=Qv.filter(t=>t.category===e);if(!n.length)continue;let r=$(`div`,`cat-title`,n_[e]);r.append($(`span`,`count`,String(n.length)));let i=p_(n);if(i){let t=i===m_?`Everyone`:`Every ${n_[e].toLowerCase()}`;r.append(iy(i,t))}Zv.append(r);for(let r of[...new Set(n.map(e=>e.family))]){let i=n.filter(e=>e.family===r),a=ny(e,r),o=$(`details`,`family`),s=$(`summary`);s.innerHTML=Hv,s.append(r,$(`span`,`count`,String(i.length)));let c=p_(i);c&&s.append(iy(c,r)),o.append(s);for(let e of i){let t=$(`a`,`row`,e.name);t.href=`?model=${encodeURIComponent(e.id)}`;let n=[e.maker,e.legendary&&`Legendary`,i_[e.status],e.note].filter(Boolean).join(` · `);t.append($(`span`,`meta`,n)),t.addEventListener(`click`,t=>{t.preventDefault(),sy(e.id)}),$v.set(e.id,t),o.append(t)}let l=i.some(e=>e.id===Q.id);o.open=!ty.has(a)&&(t||l||ey.has(a)),o.addEventListener(`toggle`,()=>{(o.open?ey:ty).add(a),(o.open?ty:ey).delete(a)}),Zv.append(o)}}oy()}function oy(){for(let[e,t]of $v)e===Q.id?t.setAttribute(`aria-current`,`page`):t.removeAttribute(`aria-current`);let e=$v.get(Q.id)?.closest(`details`);e&&!e.open&&(e.open=!0)}Jv.addEventListener(`input`,()=>{Wv.find=Jv.value,_y(),ay()}),Jv.addEventListener(`keydown`,e=>{e.key===`Enter`&&Qv.length&&sy(Qv[0].id)});function sy(e){Q.id=e,Q.page=0,_y(),Lv(),fy()}function cy(e){if(!Qv.length)return;let t=Qv.findIndex(e=>e.id===Q.id),n=t<0?e>0?0:Qv.length-1:(t+e+Qv.length)%Qv.length;sy(Qv[n].id),$v.get(Qv[n].id)?.scrollIntoView({block:`nearest`})}var ly=document.querySelectorAll(`.phone-bar [data-sheet]`),uy=document.querySelector(`.phone-name`);uy.insertAdjacentHTML(`beforeend`,Hv);function dy(e){document.body.dataset.sheet=e;for(let t of ly)t.setAttribute(`aria-expanded`,String(t.dataset.sheet===e))}function fy(){delete document.body.dataset.sheet;for(let e of ly)e.setAttribute(`aria-expanded`,`false`)}for(let e of ly)e.addEventListener(`click`,()=>document.body.dataset.sheet===e.dataset.sheet?fy():dy(e.dataset.sheet));var py=document.querySelector(`.inspector`),my=document.querySelector(`.side .sr`),hy={};function gy(){let e=d_.get(Q.id),t=e?.name??h_.get(Q.id)??Rv?.caption??Q.id,n=[];e?(n.push([`Status`,i_[e.status]]),e.maker&&n.push([`Made by`,e.maker])):Rv?.total&&n.push([`Lineup`,`${Rv.total} models`]),hy.triangles&&n.push([`Triangles`,hy.triangles]),hy.size&&n.push([hy.sizeName,hy.size]),e?.note&&n.push([`Note`,e.note]);let r=$(`h2`,``,t),i=$(`p`,`sub`,e?[n_[e.category],e.family].join(` · `):Rv?.total?`A lineup`:`Not in the library`),a=$(`dl`);for(let[e,t]of n)a.append($(`dt`,``,e),$(`dd`,``,t));let o=e?.source??(e?o_[e.category]:null);if(o){let e=$(`button`,`source`,o);e.type=`button`,e.title=`Copy the path`,e.addEventListener(`click`,()=>navigator.clipboard?.writeText(o).catch(()=>{})),a.append($(`dt`,``,`Source`),$(`dd`,``,``)),a.lastChild.append(e)}py.replaceChildren(r,i,a),uy.firstChild.textContent=t,uy.setAttribute(`aria-label`,`${t}: what it is, and the switches`),my.textContent!==t&&(my.textContent=t)}uy.prepend(document.createTextNode(``));function _y(){Jg.set(`model`,Q.id);for(let[e,t]of[[`side`,Q.side],[`armed`,Q.weapon===v_.OWN]])t?Jg.set(e,``):Jg.delete(e);let e=(e,t,n)=>t===n?Jg.delete(e):Jg.set(e,t);e(`weapon`,[v_.OWN,v_.NONE].includes(Q.weapon)?``:Q.weapon,``),e(`page`,String(Q.page+1),`1`),e(`names`,Q.names?``:`off`,``),e(`test`,Q.test,A_.COLOUR),e(`edges`,Q.edges,Gt.BOX),e(`fx`,Q.fx,ph.COMIC),e(`find`,Wv.find,``),e(`cat`,Wv.cat,a_),e(`status`,Wv.status,a_),e(`fx-off`,j_.filter(e=>e!==eg.KNOCKOUT&&!N_(e)).join(`,`),``),e(`fx-layers-off`,F_.filter(e=>!L_(e)).join(`,`),``),N_(eg.KNOCKOUT)?Jg.set(`ko`,``):Jg.delete(`ko`),history.replaceState(null,``,`?${Jg}`.replaceAll(`=&`,`&`).replace(/=$/,``))}var vy=document.querySelector(`.switches`),yy={},by=(e,t,n=Lv)=>{let r=$(`label`),i=$(`input`);return i.type=`checkbox`,i.checked=Q[t],i.addEventListener(`change`,()=>{Q[t]=i.checked,_y(),n()}),yy[t]=i,r.append(i,e),r},xy=(e,...t)=>{let n=$(`fieldset`);return e&&n.append($(`legend`,``,e)),n.append(...t),n},Sy=(e,t,n)=>xy(e,...Object.entries(n).map(([e,n])=>{let r=$(`label`),i=$(`input`);return i.type=`radio`,i.name=t,i.value=e,i.checked=Q[t]===e,i.addEventListener(`change`,()=>{Q[t]=e,_y(),Lv()}),r.append(i,n),r})),Cy=(e,...t)=>{let n=$(`details`,`section`),r=$(`summary`);return n.open=!0,r.innerHTML=Hv,r.append(e),n.append(r,...t),n},wy=Sy(`Test`,`test`,{[A_.COLOUR]:`Colour`,[A_.SILHOUETTE]:`Silhouette`,[A_.GRAY]:`Grey`}),Ty=Sy(`Edges`,`edges`,vn),Ey=$(`small`,`why`,`People only`),Dy=$(`select`);Dy.setAttribute(`aria-label`,`Weapon in hand`),Dy.append(new Option(`Their own, as their story has it`,v_.OWN),new Option(`None`,v_.NONE),...l_.map(([e,,t])=>{let n=$(`optgroup`);return n.label=e,n.append(...t.map(([t,n])=>new Option(n===e?n:`${e} · ${n}`,t))),n})),Dy.value=Q.weapon,Dy.addEventListener(`change`,()=>{Q.weapon=Dy.value,_y(),Lv()});var Oy=xy(`Weapon in hand`,Dy),ky=$(`small`,`why`,`People only`),Ay=$(`small`,`why`,`People and weapons only`),jy=xy(`Effects`,...j_.map(e=>by(tg[e],M_(e)))),My={[hf.RAYS]:`Rays`,[hf.WORDS]:`Comic words`},Ny=xy(`On every effect`,...F_.map(e=>by(My[e],I_(e)))),Py=$(`details`,`looks`),Fy=$(`summary`);Fy.innerHTML=Hv,Fy.append(`Earlier looks`),Py.append(Fy,Sy(``,`fx`,mh)),Py.open=Q.fx!==ph.COMIC;var Iy=$(`small`,`why`);Iy.innerHTML=`<kbd>/</kbd> search · <kbd>[</kbd> <kbd>]</kbd> step · <kbd>S</kbd> side · <kbd>T</kbd> test · <kbd>N</kbd> names · <kbd>R</kbd> reset`,vy.append(Cy(`View`,by(`Side-on`,`side`),by(`Names over a lineup`,`names`,Cv),Iy),Cy(`Check`,wy,Ty,Ey,Oy,ky),Cy(`Effects`,Ay,jy,Ny,Py));var Ly=document.querySelector(`.cost`),Ry=document.querySelector(`.pager`),[zy,By]=Ry.querySelectorAll(`button`),Vy=Ry.querySelector(`.range`);zy.innerHTML=Uv,By.innerHTML=Hv;var Hy=e=>{Q.page+=e,_y(),Lv()};zy.addEventListener(`click`,()=>Hy(-1)),By.addEventListener(`click`,()=>Hy(1));function Uy(e){let t=dv(),n=e.total?Math.ceil(e.total/t):1;if(Ry.hidden=n<2,Ry.hidden)return;let r=Q.page*t+1;Vy.textContent=`${r}–${Math.min(r+t-1,e.total)} of ${e.total}`,zy.disabled=Q.page===0,By.disabled=Q.page>=n-1}var Wy=document.querySelector(`.labels`),Gy=[],Ky=new R;function qy(){if(Wy.hidden=!Q.names||!Gy.length,!Wy.hidden)for(let{el:e,at:t}of Gy){Ky.copy(t).project(w_);let n=(Ky.x+1)/2*innerWidth,r=(1-Ky.y)/2*innerHeight;e.style.transform=`translate(${n}px, ${r}px) translate(-50%, -100%)`,e.hidden=Ky.z>1}}addEventListener(`keydown`,e=>{let t=e.key===`[`||e.key===`]`;if(e.metaKey||(e.ctrlKey||e.altKey)&&!t)return;let n=e.target.closest?.(`input:not([type="checkbox"], [type="radio"]), select, textarea`);if(e.key===`Escape`){n&&e.target.blur(),fy();return}if(n)return;let r=(e,t=Lv)=>{Q[e]=!Q[e],yy[e].checked=Q[e],_y(),t()};switch(e.key.toLowerCase()){case`/`:e.preventDefault(),Jy.matches||dy(`library`),Jv.focus();break;case`[`:cy(-1);break;case`]`:cy(1);break;case`s`:r(`side`);break;case`n`:r(`names`,Cv);break;case`t`:{let e=Object.values(A_);Q.test=e[(e.indexOf(Q.test)+1)%e.length];for(let e of wy.querySelectorAll(`input`))e.checked=e.value===Q.test;_y(),Lv();break}case`r`:w_.position.set(Math.sin(vv)*Math.cos(yv),Math.sin(yv),Math.cos(vv)*Math.cos(yv)),Lv()}});var Jy=matchMedia(`(min-width: 700px)`);Jy.addEventListener(`change`,()=>{fy(),Rv?.total&&(Q.page=Math.floor(Q.page*(Jy.matches?3:8)/dv()),_y(),Lv())}),ay();var Yy=()=>{S_.setSize(innerWidth,innerHeight,!1),w_.aspect=innerWidth/innerHeight,w_.updateProjectionMatrix()};Yy(),Lv(),addEventListener(`resize`,()=>{Yy(),Cv(),Rv&&!Rv.unknown&&zv(Rv)});var Xy=0,Zy=0,Qy=0,$y=performance.now(),eb=``;S_.setAnimationLoop(()=>{bv.update();let e=performance.now();e-$y>=1e3&&(Qy=Zy,Zy=0,$y=e,tb());let t=kv.length>0&&!xv;if(!Sv&&!t)return;Sv=!1;let n=xv?1.2:e/1e3;for(let e of kv)e(n);let r=Q.test===A_.SILHOUETTE;C_.overrideMaterial=r?O_:null;for(let e of Av)e.visible=!r;D_.ink=!r,k_.visible=!r&&!Fv,Fv&&(Fv.visible=!r),G_?.update(w_.position.x,w_.position.z),S_.info.reset(),D_.render(C_,w_),qy(),Xy+=(performance.now()-e-Xy)*.2,Zy++,window.__drawn=!0});function tb(){let{calls:e,triangles:t}=S_.info.render,n=`${e} draw calls · ${t.toLocaleString(`en`)} triangles · ${Qy} draws/s · ${Xy.toFixed(1)} ms each`;n!==eb&&(Ly.textContent=eb=n)}