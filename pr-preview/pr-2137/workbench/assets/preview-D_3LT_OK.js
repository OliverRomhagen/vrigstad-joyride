import{$ as e,$i as t,$n as n,$t as r,A as i,Aa as a,An as o,Ar as s,At as c,B as l,Bi as u,Bn as d,Br as f,Bt as p,C as m,Ct as h,D as g,Da as _,Dn as v,Dr as y,Dt as b,E as x,Ea as S,En as C,Er as w,Et as T,F as E,Fa as D,Fi as O,Fn as k,Fr as A,Ft as j,G as ee,Ga as M,Gi as te,Gn as ne,Gr as re,Gt as N,H as ie,Ha as ae,Hn as oe,Hr as se,Ht as ce,I as le,Ia as ue,Ii as de,In as fe,Ir as pe,It as me,J as he,Ja as ge,Jn as _e,Jt as ve,K as ye,Ka as be,Ki as xe,Kr as Se,Kt as P,L as Ce,La as we,Li as Te,Ln as Ee,Lr as De,Lt as F,M as Oe,Ma as ke,Mt as Ae,N as I,Ni as je,Nr as Me,Nt as Ne,O as L,Oa as Pe,On as R,Or as z,Ot as Fe,P as Ie,Pa as Le,Pi as Re,Pn as ze,Pt as Be,Qi as Ve,Qn as He,Qt as Ue,R as We,Ra as Ge,Rn as Ke,Rr as qe,Rt as Je,S as Ye,Sa as Xe,Sn as Ze,Sr as Qe,St as $e,T as et,Ta as tt,Tn as nt,Tr as rt,Tt as it,U as at,Ui as ot,Ur as st,Ut as ct,V as lt,Va as ut,Vn as dt,Vr as ft,Vt as B,W as pt,Wa as mt,Wn as ht,Wr as gt,Wt as _t,X as vt,Xn as yt,Xt as bt,Y as xt,Yr as St,Yt as Ct,Z as wt,Zi as Tt,Zn as V,Zr as Et,Zt as Dt,_ as Ot,_a as kt,_n as At,_r as jt,_t as Mt,a as Nt,aa as Pt,an as Ft,at as It,b as Lt,ba as Rt,bn as zt,br as Bt,bt as Vt,c as Ht,cn as Ut,ct as Wt,d as Gt,dn as Kt,dr as qt,dt as Jt,ea as Yt,en as Xt,er as Zt,f as Qt,fa as $t,fn as en,ft as H,g as tn,ga as nn,gr as rn,gt as an,h as on,ha as sn,hn as cn,hr as ln,ht as un,i as dn,in as fn,ir as pn,it as mn,j as hn,ja as gn,jn as _n,jt as vn,k as yn,ka as U,kn as bn,kr as xn,kt as Sn,l as Cn,la as wn,lt as Tn,m as En,ma as Dn,mn as On,mt as kn,n as An,na as jn,ni as Mn,nn as Nn,nt as Pn,o as Fn,on as In,ot as Ln,pn as Rn,pr as zn,pt as Bn,q as Vn,qa as Hn,qn as Un,qt as Wn,r as Gn,ra as Kn,rn as qn,rr as Jn,rt as Yn,s as Xn,sa as Zn,sn as Qn,st as $n,t as er,ta as tr,ti as nr,tn as rr,tt as ir,u as ar,ua as or,ur as sr,ut as cr,v as lr,va as ur,vn as dr,vr as fr,vt as pr,w as mr,wa as hr,wn as gr,wr as _r,wt as vr,x as yr,xn as br,xr,xt as Sr,y as Cr,ya as wr,yn as Tr,yr as Er,yt as Dr,z as Or,za as kr,zi as Ar,zn as jr,zr as Mr,zt as Nr}from"./people-model-BEGmplEy.js";function Pr(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function Fr(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var W={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},G={common:{diffuse:{value:new br(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new _r},alphaMap:{value:null},alphaMapTransform:{value:new _r},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new _r}},envmap:{envMap:{value:null},envMapRotation:{value:new _r},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new _r}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new _r}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new _r},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new _r},normalScale:{value:new Pe(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new _r},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new _r}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new _r}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new _r}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new br(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new br(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new _r},alphaTest:{value:0},uvTransform:{value:new _r}},sprite:{diffuse:{value:new br(16777215)},opacity:{value:1},center:{value:new Pe(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new _r},alphaMap:{value:null},alphaMapTransform:{value:new _r},alphaTest:{value:0}}},Ir={basic:{uniforms:M([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.fog]),vertexShader:W.meshbasic_vert,fragmentShader:W.meshbasic_frag},lambert:{uniforms:M([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.fog,G.lights,{emissive:{value:new br(0)},envMapIntensity:{value:1}}]),vertexShader:W.meshlambert_vert,fragmentShader:W.meshlambert_frag},phong:{uniforms:M([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.fog,G.lights,{emissive:{value:new br(0)},specular:{value:new br(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:W.meshphong_vert,fragmentShader:W.meshphong_frag},standard:{uniforms:M([G.common,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.roughnessmap,G.metalnessmap,G.fog,G.lights,{emissive:{value:new br(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:W.meshphysical_vert,fragmentShader:W.meshphysical_frag},toon:{uniforms:M([G.common,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.gradientmap,G.fog,G.lights,{emissive:{value:new br(0)}}]),vertexShader:W.meshtoon_vert,fragmentShader:W.meshtoon_frag},matcap:{uniforms:M([G.common,G.bumpmap,G.normalmap,G.displacementmap,G.fog,{matcap:{value:null}}]),vertexShader:W.meshmatcap_vert,fragmentShader:W.meshmatcap_frag},points:{uniforms:M([G.points,G.fog]),vertexShader:W.points_vert,fragmentShader:W.points_frag},dashed:{uniforms:M([G.common,G.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:W.linedashed_vert,fragmentShader:W.linedashed_frag},depth:{uniforms:M([G.common,G.displacementmap]),vertexShader:W.depth_vert,fragmentShader:W.depth_frag},normal:{uniforms:M([G.common,G.bumpmap,G.normalmap,G.displacementmap,{opacity:{value:1}}]),vertexShader:W.meshnormal_vert,fragmentShader:W.meshnormal_frag},sprite:{uniforms:M([G.sprite,G.fog]),vertexShader:W.sprite_vert,fragmentShader:W.sprite_frag},background:{uniforms:{uvTransform:{value:new _r},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:W.background_vert,fragmentShader:W.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new _r}},vertexShader:W.backgroundCube_vert,fragmentShader:W.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:W.cube_vert,fragmentShader:W.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:W.equirect_vert,fragmentShader:W.equirect_frag},distance:{uniforms:M([G.common,G.displacementmap,{referencePosition:{value:new U},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:W.distance_vert,fragmentShader:W.distance_frag},shadow:{uniforms:M([G.lights,G.fog,{color:{value:new br(0)},opacity:{value:1}}]),vertexShader:W.shadow_vert,fragmentShader:W.shadow_frag}};Ir.physical={uniforms:M([Ir.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new _r},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new _r},clearcoatNormalScale:{value:new Pe(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new _r},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new _r},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new _r},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new _r},sheen:{value:0},sheenColor:{value:new br(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new _r},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new _r},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new _r},transmissionSamplerSize:{value:new Pe},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new _r},attenuationDistance:{value:0},attenuationColor:{value:new br(0)},specularColor:{value:new br(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new _r},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new _r},anisotropyVector:{value:new Pe},anisotropyMap:{value:null},anisotropyMapTransform:{value:new _r}}]),vertexShader:W.meshphysical_vert,fragmentShader:W.meshphysical_frag};var Lr={r:0,b:0,g:0},Rr=new rt,zr=new _r;zr.set(-1,0,0,0,1,0,0,0,1);function Br(e,t,n,r,i,a){let o=new br(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new w(new Rn(1,1,1),new Yt({name:`BackgroundCubeMaterial`,uniforms:D(Ir.backgroundCube.uniforms),vertexShader:Ir.backgroundCube.vertexShader,fragmentShader:Ir.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(Rr.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(zr),l.material.toneMapped=Ze.getTransfer(i.colorSpace)!==Ve,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new w(new Se(2,2),new Yt({name:`BackgroundMaterial`,uniforms:D(Ir.background.uniforms),vertexShader:Ir.background.vertexShader,fragmentShader:Ir.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=Ze.getTransfer(i.colorSpace)!==Ve,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(Lr,ae(e)),n.buffers.color.setClear(Lr.r,Lr.g,Lr.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function Vr(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function Hr(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s}function Ur(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(Hn(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),f=n.logarithmicDepthBuffer===!0&&d===!1;n.reversedDepthBuffer===!0&&d===!1&&Hn(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&d===!0&&Hn(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function Wr(e){let t=this,n=null,r=0,i=!1,a=!1,o=new re,s=new _r,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var Gr=class extends ke{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new v(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new Rn(5,5,5),i=new Yt({name:`CubemapFromEquirect`,uniforms:D(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new w(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=rn),new nt(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},Kr=256,qr=3,Jr=20,Yr=256,Xr=16,Zr=3,Qr=new U,$r=new br,ei=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new nt(1,10,null),this._boxMesh=new w(new Rn(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=Qr}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor($r));let h=new nt(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=si(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=oi(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(Kr,kr(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?Kr:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=ti(e,!1,!1),n=Math.log2(e)-qr;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=ti(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=si()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=oi()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=ri(),this._integrationMaterial=ii());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/Xr);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-Zr)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(Yr*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=ai());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function ti(e,t,n){return new Gr(e,{minFilter:jt,generateMipmaps:t,type:He,colorSpace:Er,depthBuffer:n})}function ni(e,t,n){return new Yt({name:e,uniforms:t,vertexShader:W.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function ri(){return ni(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Yr}u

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
	`)}function ii(){return ni(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Xr}},`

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
	`)}function ai(){return ni(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Jr}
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
	`)}function oi(){return ni(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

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
	`)}function si(){return ni(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function ci(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n)){let e=t.get(n).texture;return s(e,n.mapping)}{let r=n.image;if(r&&r.height>0){let i=new Gr(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new ei(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new ei(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function li(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&ge(`WebGLRenderer: `+e+` extension not supported.`),t}}}function ui(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t}function u(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function d(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?ur:kt)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}function f(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&d(e)}else d(e);return a.get(e)}function p(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}return{get:l,update:u,getWireframeAttribute:f,dispose:p}}function di(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function fi(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:Ge(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function pi(e,t,n){let r=new WeakMap,i=new a;function s(a,s,c){let l=a.morphTargetInfluences,u=s.morphAttributes.position||s.morphAttributes.normal||s.morphAttributes.color,d=u===void 0?0:u.length,f=r.get(s);if(f===void 0||f.count!==d){f!==void 0&&f.texture.dispose();let e=s.morphAttributes.position!==void 0,n=s.morphAttributes.normal!==void 0,a=s.morphAttributes.color!==void 0,c=s.morphAttributes.position||[],l=s.morphAttributes.normal||[],u=s.morphAttributes.color||[],p=0;e===!0&&(p=1),n===!0&&(p=2),a===!0&&(p=3);let m=s.attributes.position.count*p,h=1;m>t.maxTextureSize&&(h=Math.ceil(m/t.maxTextureSize),m=t.maxTextureSize);let g=new Float32Array(m*h*4*d),_=new o(g,m,h,d);_.type=ne,_.needsUpdate=!0;let v=p*4;for(let t=0;t<d;t++){let r=c[t],o=l[t],s=u[t],d=m*h*4*t;for(let t=0;t<r.count;t++){let c=t*v;e===!0&&(i.fromBufferAttribute(r,t),g[d+c+0]=i.x,g[d+c+1]=i.y,g[d+c+2]=i.z,g[d+c+3]=0),n===!0&&(i.fromBufferAttribute(o,t),g[d+c+4]=i.x,g[d+c+5]=i.y,g[d+c+6]=i.z,g[d+c+7]=0),a===!0&&(i.fromBufferAttribute(s,t),g[d+c+8]=i.x,g[d+c+9]=i.y,g[d+c+10]=i.z,g[d+c+11]=s.itemSize===4?i.w:1)}}f={count:d,texture:_,size:new Pe(m,h)},r.set(s,f);function y(){_.dispose(),r.delete(s),s.removeEventListener(`dispose`,y)}s.addEventListener(`dispose`,y)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)c.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<l.length;e++)t+=l[e];let n=s.morphTargetsRelative?1:1-t;c.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),c.getUniforms().setValue(e,`morphTargetInfluences`,l)}c.getUniforms().setValue(e,`morphTargetsTexture`,f.texture,n),c.getUniforms().setValue(e,`morphTargetsTextureSize`,f.size)}return{update:s}}function mi(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var hi={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function gi(e,t,n,r,i,a){let o=new ke(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new cn;u.setAttribute(`position`,new ht([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new ht([0,2,0,0,2,0],2));let d=new O({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new w(u,d),p=new se(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new ke(t,n,{type:He,depthBuffer:!1,stencilBuffer:!1}),c=new ke(t,n,{type:He,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new fe(t,n),a===!0&&(l.format=k,l.type=Xe)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e,t){e.toneMapping=_,g=!0;let n=o,r=s;for(let i=0;i<y.length;i++){let a=y[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},Ze.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=hi[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var _i=new $t,vi=new fe(1,1),yi=new C(1),bi=new o,xi=new bn,Si=new v,Ci=[],wi=[],Ti=new Float32Array(16),Ei=new Float32Array(9),Di=new Float32Array(4);function Oi(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=Ci[i];if(a===void 0&&(a=new Float32Array(i),Ci[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function ki(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function Ai(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function ji(e,t){let n=wi[t];n===void 0&&(n=new Int32Array(t),wi[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function Mi(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function Ni(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ki(n,t))return;e.uniform2fv(this.addr,t),Ai(n,t)}}function Pi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(ki(n,t))return;e.uniform3fv(this.addr,t),Ai(n,t)}}function Fi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ki(n,t))return;e.uniform4fv(this.addr,t),Ai(n,t)}}function Ii(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ki(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),Ai(n,t)}else{if(ki(n,r))return;Di.set(r),e.uniformMatrix2fv(this.addr,!1,Di),Ai(n,r)}}function Li(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ki(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),Ai(n,t)}else{if(ki(n,r))return;Ei.set(r),e.uniformMatrix3fv(this.addr,!1,Ei),Ai(n,r)}}function Ri(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(ki(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),Ai(n,t)}else{if(ki(n,r))return;Ti.set(r),e.uniformMatrix4fv(this.addr,!1,Ti),Ai(n,r)}}function zi(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function Bi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ki(n,t))return;e.uniform2iv(this.addr,t),Ai(n,t)}}function Vi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(ki(n,t))return;e.uniform3iv(this.addr,t),Ai(n,t)}}function Hi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ki(n,t))return;e.uniform4iv(this.addr,t),Ai(n,t)}}function Ui(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function Wi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(ki(n,t))return;e.uniform2uiv(this.addr,t),Ai(n,t)}}function Gi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(ki(n,t))return;e.uniform3uiv(this.addr,t),Ai(n,t)}}function Ki(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(ki(n,t))return;e.uniform4uiv(this.addr,t),Ai(n,t)}}function qi(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function Ji(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_2D_SHADOW?qi(vi):_i,n.setTexture2D(t||a,i)}function Yi(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||xi,i)}function Xi(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_CUBE_SHADOW?qi(yi):Si,n.setTextureCube(t||a,i)}function Zi(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||bi,i)}function Qi(e){switch(e){case 5126:return Mi;case 35664:return Ni;case 35665:return Pi;case 35666:return Fi;case 35674:return Ii;case 35675:return Li;case 35676:return Ri;case 5124:case 35670:return zi;case 35667:case 35671:return Bi;case 35668:case 35672:return Vi;case 35669:case 35673:return Hi;case 5125:return Ui;case 36294:return Wi;case 36295:return Gi;case 36296:return Ki;case 35678:case 36198:case 36298:case 36306:case 35682:return Ji;case 35679:case 36299:case 36307:return Yi;case 35680:case 36300:case 36308:case 36293:return Xi;case 36289:case 36303:case 36311:case 36292:return Zi}}function $i(e,t){e.uniform1fv(this.addr,t)}function ea(e,t){let n=Oi(t,this.size,2);e.uniform2fv(this.addr,n)}function ta(e,t){let n=Oi(t,this.size,3);e.uniform3fv(this.addr,n)}function na(e,t){let n=Oi(t,this.size,4);e.uniform4fv(this.addr,n)}function ra(e,t){let n=Oi(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function ia(e,t){let n=Oi(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function aa(e,t){let n=Oi(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function oa(e,t){e.uniform1iv(this.addr,t)}function sa(e,t){e.uniform2iv(this.addr,t)}function ca(e,t){e.uniform3iv(this.addr,t)}function la(e,t){e.uniform4iv(this.addr,t)}function ua(e,t){e.uniform1uiv(this.addr,t)}function da(e,t){e.uniform2uiv(this.addr,t)}function fa(e,t){e.uniform3uiv(this.addr,t)}function pa(e,t){e.uniform4uiv(this.addr,t)}function ma(e,t,n){let r=this.cache,i=t.length,a=ji(n,i);ki(r,a)||(e.uniform1iv(this.addr,a),Ai(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?qi(vi):_i;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function ha(e,t,n){let r=this.cache,i=t.length,a=ji(n,i);ki(r,a)||(e.uniform1iv(this.addr,a),Ai(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||xi,a[e])}function ga(e,t,n){let r=this.cache,i=t.length,a=ji(n,i);ki(r,a)||(e.uniform1iv(this.addr,a),Ai(r,a));let o;o=this.type===e.SAMPLER_CUBE_SHADOW?qi(yi):Si;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function _a(e,t,n){let r=this.cache,i=t.length,a=ji(n,i);ki(r,a)||(e.uniform1iv(this.addr,a),Ai(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||bi,a[e])}function va(e){switch(e){case 5126:return $i;case 35664:return ea;case 35665:return ta;case 35666:return na;case 35674:return ra;case 35675:return ia;case 35676:return aa;case 5124:case 35670:return oa;case 35667:case 35671:return sa;case 35668:case 35672:return ca;case 35669:case 35673:return la;case 5125:return ua;case 36294:return da;case 36295:return fa;case 36296:return pa;case 35678:case 36198:case 36298:case 36306:case 35682:return ma;case 35679:case 36299:case 36307:return ha;case 35680:case 36300:case 36308:case 36293:return ga;case 36289:case 36303:case 36311:case 36292:return _a}}var ya=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Qi(t.type)}},ba=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=va(t.type)}},xa=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},Sa=/(\w+)(\])?(\[|\.)?/g;function Ca(e,t){e.seq.push(t),e.map[t.id]=t}function wa(e,t,n){let r=e.name,i=r.length;for(Sa.lastIndex=0;;){let a=Sa.exec(r),o=Sa.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Ca(n,l===void 0?new ya(s,e,t):new ba(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new xa(s),Ca(n,e)),n=e}}}var Ta=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);wa(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function Ea(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var Da=37297,Oa=0;function ka(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var Aa=new _r;function ja(e){Ze._getMatrix(Aa,Ze.workingColorSpace,e);let t=`mat3( ${Aa.elements.map(e=>e.toFixed(4))} )`;switch(Ze.getTransfer(e)){case Bt:return[t,`LinearTransferOETF`];case Ve:return[t,`sRGBTransferOETF`];default:return Hn(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function Ma(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+ka(e.getShaderSource(t),r)}return i}function Na(e,t){let n=ja(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}var Pa={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function Fa(e,t){let n=Pa[t];return n===void 0?(Hn(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var Ia=new U;function La(){return Ze.getLuminanceCoefficients(Ia),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${Ia.x.toFixed(4)}, ${Ia.y.toFixed(4)}, ${Ia.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function Ra(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(Va).join(`
`)}function za(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function Ba(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function Va(e){return e!==``}function Ha(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function Ua(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Wa=/^[ \t]*#include +<([\w\d./]+)>/gm;function Ga(e){return e.replace(Wa,Ka)}function Ka(e,t){let n=W[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return Ga(n)}var qa=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Ja(e){return e.replace(qa,Ya)}function Ya(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function Xa(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var Za={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function Qa(e){return Za[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var $a={302:`ENVMAP_MODE_REFRACTION`};function eo(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:$a[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var to={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function no(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:to[e.combine]||`ENVMAP_BLENDING_NONE`}function ro(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=Qa(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=eo(n),d=no(n),f=Ra(n),p=za(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Va).join(`
`),h.length>0&&(h+=`
`),g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Va).join(`
`),g.length>0&&(g+=`
`)):(h=[Xa(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(Va).join(`
`),g=[Xa(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:W.tonemapping_pars_fragment,n.toneMapping===0?``:Fa(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,W.colorspace_pars_fragment,Na(`linearToOutputTexel`,n.outputColorSpace),La(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(Va).join(`
`)),o=Ga(o),o=Ha(o,n),o=Ua(o,n),s=Ga(s),s=Ha(s,n),s=Ua(s,n),o=Ja(o),s=Ja(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=Ea(i,i.VERTEX_SHADER,v),x=Ea(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=Ma(i,b,`vertex`),n=Ma(i,x,`fragment`);Ge(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):Hn(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new Ta(i,m),w=Ba(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,Da)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=Oa++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var io=0,ao=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new oo(e),t.set(e,n)),n}},oo=class{constructor(e){this.id=io++,this.code=e,this.usedTimes=0}};function so(e){return e===1030||e===37490||e===36285}function co(e,t,n,r,i,a){let o=new qt,s=new ao,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(i,o,l,u,m,h){let g=u.fog,_=m.geometry,v=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,b=t.get(i.envMap||v,y),x=f[i.type],S=r.precision;i.precision!==null&&(S=r.getMaxPrecision(i.precision),S!==i.precision&&Hn(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,S,`instead.`));let C=_.morphAttributes.position||_.morphAttributes.normal||_.morphAttributes.color,w=C===void 0?0:C.length,T=0;_.morphAttributes.position!==void 0&&(T=1),_.morphAttributes.normal!==void 0&&(T=2),_.morphAttributes.color!==void 0&&(T=3);let E,D,O,k;if(x){let e=Ir[x];E=e.vertexShader,D=e.fragmentShader}else{E=i.vertexShader,D=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),O=e.id,k=t.id}let A=e.getRenderTarget(),j=e.state.buffers.depth.getReversed(),ee=m.isInstancedMesh===!0,M=m.isBatchedMesh===!0,te=!!i.map,ne=!!i.matcap,re=!!b,N=re&&b.isPMREMTexture===!0,ie=!!i.aoMap,ae=!!i.lightMap,oe=!!i.bumpMap&&i.wireframe===!1,se=!!i.normalMap,ce=!!i.displacementMap,le=!!i.emissiveMap,ue=!!i.metalnessMap,de=!!i.roughnessMap,fe=i.anisotropy>0,pe=i.clearcoat>0,me=i.diffuseRoughness>0,he=i.dispersion>0,ge=i.retroreflectivity>0,_e=i.iridescence>0,ve=i.sheen>0,ye=i.transmission>0,be=fe&&!!i.anisotropyMap,xe=pe&&!!i.clearcoatMap,Se=pe&&!!i.clearcoatNormalMap,P=pe&&!!i.clearcoatRoughnessMap,Ce=me&&!!i.diffuseRoughnessMap,we=_e&&!!i.iridescenceMap,Te=_e&&!!i.iridescenceThicknessMap,Ee=ve&&!!i.sheenColorMap,De=ve&&!!i.sheenRoughnessMap,F=!!i.specularMap,Oe=!!i.specularColorMap,ke=!!i.specularIntensityMap,Ae=ye&&!!i.transmissionMap,I=ye&&!!i.thicknessMap,je=!!i.gradientMap,Me=!!i.alphaMap,Ne=i.alphaTest>0,L=!!i.alphaHash,Pe=!!i.extensions,R=0;i.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(R=e.toneMapping);let z=N?b.isCompressedCubeTexture?b.image[0].mipmaps:b.mipmaps:null,Fe={shaderID:x,shaderType:i.type,shaderName:i.name,vertexShader:E,fragmentShader:D,defines:i.defines,customVertexShaderID:O,customFragmentShaderID:k,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:S,batching:M,batchingColor:M&&m._colorsTexture!==null,instancing:ee,instancingColor:ee&&m.instanceColor!==null,instancingMorph:ee&&m.morphTexture!==null,outputColorSpace:A===null?e.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:Ze.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:te,matcap:ne,envMap:re,envMapMode:re&&b.mapping,envMapPMREM:N,envMapMaxLod:N?z.length-1:null,envMapSize:N?z[0].width:null,aoMap:ie,lightMap:ae,bumpMap:oe,normalMap:se,displacementMap:ce,emissiveMap:le,normalMapObjectSpace:se&&i.normalMapType===1,normalMapTangentSpace:se&&i.normalMapType===0,packedNormalMap:se&&i.normalMapType===0&&so(i.normalMap.format),metalnessMap:ue,roughnessMap:de,anisotropy:fe,anisotropyMap:be,clearcoat:pe,clearcoatMap:xe,clearcoatNormalMap:Se,clearcoatRoughnessMap:P,diffuseRoughness:me,diffuseRoughnessMap:Ce,dispersion:he,retroreflection:ge,iridescence:_e,iridescenceMap:we,iridescenceThicknessMap:Te,sheen:ve,sheenColorMap:Ee,sheenRoughnessMap:De,specularMap:F,specularColorMap:Oe,specularIntensityMap:ke,transmission:ye,transmissionMap:Ae,thicknessMap:I,gradientMap:je,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:Me,alphaTest:Ne,alphaHash:L,combine:i.combine,mapUv:te&&p(i.map.channel),aoMapUv:ie&&p(i.aoMap.channel),lightMapUv:ae&&p(i.lightMap.channel),bumpMapUv:oe&&p(i.bumpMap.channel),normalMapUv:se&&p(i.normalMap.channel),displacementMapUv:ce&&p(i.displacementMap.channel),emissiveMapUv:le&&p(i.emissiveMap.channel),metalnessMapUv:ue&&p(i.metalnessMap.channel),roughnessMapUv:de&&p(i.roughnessMap.channel),anisotropyMapUv:be&&p(i.anisotropyMap.channel),clearcoatMapUv:xe&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:Se&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:P&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Ce&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:we&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Te&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:Ee&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:De&&p(i.sheenRoughnessMap.channel),specularMapUv:F&&p(i.specularMap.channel),specularColorMapUv:Oe&&p(i.specularColorMap.channel),specularIntensityMapUv:ke&&p(i.specularIntensityMap.channel),transmissionMapUv:Ae&&p(i.transmissionMap.channel),thicknessMapUv:I&&p(i.thicknessMap.channel),alphaMapUv:Me&&p(i.alphaMap.channel),vertexTangents:!!_.attributes.tangent&&(se||fe),vertexNormals:!!_.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!_.attributes.color&&_.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!_.attributes.uv&&(te||Me),fog:!!g,useFog:i.fog===!0,fogExp2:!!g&&g.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||_.attributes.normal===void 0&&se===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:j,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:_.attributes.position!==void 0,morphTargets:_.morphAttributes.position!==void 0,morphNormals:_.morphAttributes.normal!==void 0,morphColors:_.morphAttributes.color!==void 0,morphTargetsCount:w,morphTextureStride:T,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:R,decodeVideoTexture:te&&i.map.isVideoTexture===!0&&Ze.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:le&&i.emissiveMap.isVideoTexture===!0&&Ze.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Pe&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Pe&&i.extensions.multiDraw===!0||M)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Fe.vertexUv1s=c.has(1),Fe.vertexUv2s=c.has(2),Fe.vertexUv3s=c.has(3),c.clear(),Fe}function h(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(g(n,t),_(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function g(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function _(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function v(e){let t=f[e.type],n;if(t){let e=Ir[t];n=wr.clone(e.uniforms)}else n=e.uniforms;return n}function y(t,n){let r=u.get(n);return r===void 0?(r=new ro(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function b(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function x(e){s.remove(e)}function S(){s.dispose()}return{getParameters:m,getProgramCacheKey:h,getUniforms:v,acquireProgram:y,releaseProgram:b,releaseShaderCache:x,programs:l,dispose:S}}function lo(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function uo(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function fo(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function po(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||uo),r.length>1&&r.sort(t||fo),i.length>1&&i.sort(t||fo)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function mo(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new po,e.set(t,[i])):n>=r.length?(i=new po,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function ho(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new U,color:new br};break;case`SpotLight`:n={position:new U,direction:new U,color:new br,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new U,color:new br,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new U,skyColor:new br,groundColor:new br};break;case`RectAreaLight`:n={color:new br,position:new U,halfWidth:new U,halfHeight:new U}}return e[t.id]=n,n}}}function go(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Pe};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Pe};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Pe,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var _o=0;function vo(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function yo(e){let t=new ho,n=go(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new U);let i=new U,a=new rt,o=new rt;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(vo);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=G.LTC_FLOAT_1,r.rectAreaLTC2=G.LTC_FLOAT_2):(r.rectAreaLTC1=G.LTC_HALF_1,r.rectAreaLTC2=G.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=_o++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function bo(e){let t=new yo(e),n=[],r=[],i=[];function a(e){u.camera=e,n.length=0,r.length=0,i.length=0}function o(e){e.isLightProbeGrid?i.push(e):n.push(e)}function s(e){r.push(e)}function c(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)}function l(e){t.setupView(n,e)}let u={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:u,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:s}}function xo(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new bo(e),t.set(n,[a])):r>=i.length?(a=new bo(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var So=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Co=`uniform sampler2D shadow_pass;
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
}`,wo=[new U(1,0,0),new U(-1,0,0),new U(0,1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1)],To=[new U(0,-1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1),new U(0,-1,0),new U(0,-1,0)],Eo=new rt,Do=new U,Oo=new U;function ko(e,t,n){let r=new Un,i=new Pe,o=new Pe,s=new a,c=new z,l=new xn,u={},d=n.maxTextureSize,f={0:1,1:0,2:2},p=new Yt({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Pe},radius:{value:4}},vertexShader:So,fragmentShader:Co}),m=p.clone();m.defines.HORIZONTAL_PASS=1;let h=new cn;h.setAttribute(`position`,new On(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let g=new w(h,p),_=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let v=this.type;this.render=function(t,n,a){if(_.enabled===!1||_.autoUpdate===!1&&_.needsUpdate===!1||t.length===0)return;this.type===2&&(Hn(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),u=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=v!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],u=l.shadow;if(u===void 0){Hn(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(u.autoUpdate===!1&&u.needsUpdate===!1)continue;i.copy(u.mapSize);let m=u.getFrameExtents();i.multiply(m),o.copy(u.mapSize),(i.x>d||i.y>d)&&(i.x>d&&(o.x=Math.floor(d/m.x),i.x=o.x*m.x,u.mapSize.x=o.x),i.y>d&&(o.y=Math.floor(d/m.y),i.y=o.y*m.y,u.mapSize.y=o.y));let h=e.state.buffers.depth.getReversed();if(u.camera._reversedDepth=h,u.map===null||p===!0){if(u.map!==null&&(u.map.depthTexture!==null&&(u.map.depthTexture.dispose(),u.map.depthTexture=null),u.map.dispose()),this.type===3){if(l.isPointLight){Hn(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}u.map=new ke(i.x,i.y,{format:je,type:He,minFilter:rn,magFilter:rn,generateMipmaps:!1}),u.map.texture.name=l.name+`.shadowMap`,u.map.depthTexture=new fe(i.x,i.y,ne),u.map.depthTexture.name=l.name+`.shadowMapDepth`,u.map.depthTexture.format=ze,u.map.depthTexture.compareFunction=null,u.map.depthTexture.minFilter=qe,u.map.depthTexture.magFilter=qe}else l.isPointLight?(u.map=new Gr(i.x),u.map.depthTexture=new C(i.x,hr)):(u.map=new ke(i.x,i.y),u.map.depthTexture=new fe(i.x,i.y,hr)),u.map.depthTexture.name=l.name+`.shadowMap`,u.map.depthTexture.format=ze,this.type===1?(u.map.depthTexture.compareFunction=h?518:515,u.map.depthTexture.minFilter=rn,u.map.depthTexture.magFilter=rn):(u.map.depthTexture.compareFunction=null,u.map.depthTexture.minFilter=qe,u.map.depthTexture.magFilter=qe);u.camera.updateProjectionMatrix()}u.map.isWebGLCubeRenderTarget!==!0&&(u.map.width!==i.x||u.map.height!==i.y)&&u.map.setSize(i.x,i.y);let g=u.map.isWebGLCubeRenderTarget?6:u.getViewportCount();l.isPointLight!==!0&&u.updateMatrices(l,a);let _=u.camera.layers.mask&4294967294?u.camera.layers:a.layers;for(let t=0;t<g;t++){let i=u.getCamera(t);if(l.isPointLight){let e=u.camera,n=u.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),Do.setFromMatrixPosition(l.matrixWorld),e.position.copy(Do),Oo.copy(e.position),Oo.add(wo[t]),e.up.copy(To[t]),e.lookAt(Oo),e.updateMatrixWorld(),n.makeTranslation(-Do.x,-Do.y,-Do.z),Eo.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),u._frustum.setFromProjectionMatrix(Eo,e.coordinateSystem,e.reversedDepth)}if(u.map.isWebGLCubeRenderTarget)e.setRenderTarget(u.map,t),e.clear();else{t===0&&(e.setRenderTarget(u.map),e.clear());let n=u.getViewport(t);s.set(o.x*n.x,o.y*n.y,o.x*n.z,o.y*n.w),f.viewport(s)}r=u.getFrustum(t),x(n,a,i,l,_,this.type)}u.isPointLightShadow!==!0&&this.type===3&&y(u,a),u.needsUpdate=!1}v=this.type,_.needsUpdate=!1,e.setRenderTarget(c,l,u)};function y(n,r){let a=t.update(g);p.defines.VSM_SAMPLES!==n.blurSamples&&(p.defines.VSM_SAMPLES=n.blurSamples,m.defines.VSM_SAMPLES=n.blurSamples,p.needsUpdate=!0,m.needsUpdate=!0),n.mapPass===null?n.mapPass=new ke(i.x,i.y,{format:je,type:He}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),p.uniforms.shadow_pass.value=n.map.depthTexture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,p,g,null),m.uniforms.shadow_pass.value=n.mapPass.texture,m.uniforms.resolution.value.set(n.map.width,n.map.height),m.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,m,g,null)}function b(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?l:c,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=u[e];r===void 0&&(r={},u[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,S)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?f[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function x(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=b(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=b(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)x(l[e],i,a,o,s,c)}function S(e){e.target.removeEventListener(`dispose`,S);for(let t in u){let n=u[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function Ao(e,t){function n(){let t=!1,n=new a,r=null,i=new a(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?fe(e.DEPTH_TEST):pe(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=te[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?fe(e.STENCIL_TEST):pe(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let o=new n,s=new r,c=new i,l={},u=new WeakMap,d={},f={},p={},m=new WeakMap,h=[],g=null,_=!1,v=null,y=null,b=null,x=null,S=null,C=null,w=null,T=new br(0,0,0),E=0,D=!1,O=null,k=null,A=null,j=null,ee=null,M=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),ne=!1,re=0,N=e.getParameter(e.VERSION);N.indexOf(`WebGL`)===-1?N.indexOf(`OpenGL ES`)!==-1&&(re=parseFloat(/^OpenGL ES (\d)/.exec(N)[1]),ne=re>=2):(re=parseFloat(/^WebGL (\d)/.exec(N)[1]),ne=re>=1);let ie=null,ae={},oe=e.getParameter(e.SCISSOR_BOX),se=e.getParameter(e.VIEWPORT),ce=new a().fromArray(oe),le=new a().fromArray(se);function ue(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let de={};de[e.TEXTURE_2D]=ue(e.TEXTURE_2D,e.TEXTURE_2D,1),de[e.TEXTURE_CUBE_MAP]=ue(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),de[e.TEXTURE_2D_ARRAY]=ue(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),de[e.TEXTURE_3D]=ue(e.TEXTURE_3D,e.TEXTURE_3D,1,1),o.setClear(0,0,0,1),s.setClear(1),c.setClear(0),fe(e.DEPTH_TEST),s.setFunc(3),xe(!1),Se(1),fe(e.CULL_FACE),ye(0);function fe(t){d[t]!==!0&&(e.enable(t),d[t]=!0)}function pe(t){d[t]!==!1&&(e.disable(t),d[t]=!1)}function me(t,n){return p[t]!==n&&(e.bindFramebuffer(t,n),p[t]=n,t===e.DRAW_FRAMEBUFFER&&(p[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(p[e.DRAW_FRAMEBUFFER]=n),!0)}function he(t,n){let r=h,i=!1;if(t){r=m.get(n),r===void 0&&(r=[],m.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function ge(t){return g!==t&&(e.useProgram(t),g=t,!0)}let _e={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};_e[103]=e.MIN,_e[104]=e.MAX;let ve={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function ye(t,n,r,i,a,o,s,c,l,u){if(t===0)_===!0&&(pe(e.BLEND),_=!1);else if(_===!1&&(fe(e.BLEND),_=!0),t!==5){if(t!==v||u!==D){if((y!==100||S!==100)&&(e.blendEquation(e.FUNC_ADD),y=100,S=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:Ge(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:Ge(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:Ge(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:Ge(`WebGLState: Invalid blending: `,t)}b=null,x=null,C=null,w=null,T.set(0,0,0),E=0,v=t,D=u}}else a||=n,o||=r,s||=i,(n!==y||a!==S)&&(e.blendEquationSeparate(_e[n],_e[a]),y=n,S=a),(r!==b||i!==x||o!==C||s!==w)&&(e.blendFuncSeparate(ve[r],ve[i],ve[o],ve[s]),b=r,x=i,C=o,w=s),(c.equals(T)===!1||l!==E)&&(e.blendColor(c.r,c.g,c.b,l),T.copy(c),E=l),v=t,D=!1}function be(t,n){t.side===2?pe(e.CULL_FACE):fe(e.CULL_FACE);let r=t.side===1;n&&(r=!r),xe(r),t.blending===1&&t.transparent===!1?ye(0):ye(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),s.setFunc(t.depthFunc),s.setTest(t.depthTest),s.setMask(t.depthWrite),o.setMask(t.colorWrite);let i=t.stencilWrite;c.setTest(i),i&&(c.setMask(t.stencilWriteMask),c.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),c.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),Ce(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?fe(e.SAMPLE_ALPHA_TO_COVERAGE):pe(e.SAMPLE_ALPHA_TO_COVERAGE)}function xe(t){O!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),O=t)}function Se(t){t===0?pe(e.CULL_FACE):(fe(e.CULL_FACE),t!==k&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),k=t}function P(t){t!==A&&(ne&&e.lineWidth(t),A=t)}function Ce(t,n,r){t?(fe(e.POLYGON_OFFSET_FILL),(j!==n||ee!==r)&&(j=n,ee=r,s.getReversed()&&(n=-n,r=-r),e.polygonOffset(n,r))):pe(e.POLYGON_OFFSET_FILL)}function we(t){t?fe(e.SCISSOR_TEST):pe(e.SCISSOR_TEST)}function Te(t){t===void 0&&(t=e.TEXTURE0+M-1),ie!==t&&(e.activeTexture(t),ie=t)}function Ee(t,n,r){r===void 0&&(r=ie===null?e.TEXTURE0+M-1:ie);let i=ae[r];i===void 0&&(i={type:void 0,texture:void 0},ae[r]=i),(i.type!==t||i.texture!==n)&&(ie!==r&&(e.activeTexture(r),ie=r),e.bindTexture(t,n||de[t]),i.type=t,i.texture=n)}function De(){let t=ae[ie];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function F(){try{e.compressedTexImage2D(...arguments)}catch(e){Ge(`WebGLState:`,e)}}function Oe(){try{e.compressedTexImage3D(...arguments)}catch(e){Ge(`WebGLState:`,e)}}function ke(){try{e.texSubImage2D(...arguments)}catch(e){Ge(`WebGLState:`,e)}}function Ae(){try{e.texSubImage3D(...arguments)}catch(e){Ge(`WebGLState:`,e)}}function I(){try{e.compressedTexSubImage2D(...arguments)}catch(e){Ge(`WebGLState:`,e)}}function je(){try{e.compressedTexSubImage3D(...arguments)}catch(e){Ge(`WebGLState:`,e)}}function Me(){try{e.texStorage2D(...arguments)}catch(e){Ge(`WebGLState:`,e)}}function Ne(){try{e.texStorage3D(...arguments)}catch(e){Ge(`WebGLState:`,e)}}function L(){try{e.texImage2D(...arguments)}catch(e){Ge(`WebGLState:`,e)}}function Pe(){try{e.texImage3D(...arguments)}catch(e){Ge(`WebGLState:`,e)}}function R(t){return f[t]===void 0?e.getParameter(t):f[t]}function z(t,n){f[t]!==n&&(e.pixelStorei(t,n),f[t]=n)}function Fe(t){ce.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ce.copy(t))}function Ie(t){le.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),le.copy(t))}function Le(t,n){let r=u.get(n);r===void 0&&(r=new WeakMap,u.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))}function Re(t,n,r){let i=u.get(n).get(t);l[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),l[i]=r)}function ze(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),s.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),d={},f={},ie=null,ae={},p={},l={},m=new WeakMap,h=[],g=null,_=!1,v=null,y=null,b=null,x=null,S=null,C=null,w=null,T=new br(0,0,0),E=0,D=!1,O=null,k=null,A=null,j=null,ee=null,ce.set(0,0,e.canvas.width,e.canvas.height),le.set(0,0,e.canvas.width,e.canvas.height),o.reset(),s.reset(),c.reset()}return{buffers:{color:o,depth:s,stencil:c},enable:fe,disable:pe,bindFramebuffer:me,drawBuffers:he,useProgram:ge,setBlending:ye,setMaterial:be,setFlipSided:xe,setCullFace:Se,setLineWidth:P,setPolygonOffset:Ce,setScissorTest:we,activeTexture:Te,bindTexture:Ee,unbindTexture:De,compressedTexImage2D:F,compressedTexImage3D:Oe,texImage2D:L,texImage3D:Pe,pixelStorei:z,getParameter:R,updateUBOMapping:Le,uniformBlockBinding:Re,texStorage2D:Me,texStorage3D:Ne,texSubImage2D:ke,texSubImage3D:Ae,compressedTexSubImage2D:I,compressedTexSubImage3D:je,scissor:Fe,viewport:Ie,reset:ze}}function jo(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new Pe,u=new WeakMap,d=new Set,p,m=new WeakMap,h=new Set,g=new FinalizationRegistry(e=>h.delete(e)),_=!1;try{_=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function v(e,t){return _?new OffscreenCanvas(e,t):we(`canvas`)}function y(e,t,n){let r=1,i=L(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);p===void 0&&(p=v(n,a));let o=t?v(n,a):p;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),Hn(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&Hn(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function b(e){return e.generateMipmaps}function x(t){e.generateMipmap(t)}function S(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function C(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];Hn(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||Hn(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?Bt:Ze.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function w(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,Hn(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function T(e,t){return b(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function E(e){let t=new WeakRef(e);r.get(e).__ref=t,h.add(t),g.register(e,t,t)}function D(e){let t=r.get(e).__ref;t!==void 0&&(h.delete(t),g.unregister(t))}function O(e){j(e.target)}function A(e){ee(e.target)}function j(e){e.removeEventListener(`dispose`,O),D(e),te(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function ee(e){e.removeEventListener(`dispose`,A),D(e),re(e)}function M(){for(let e of h){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?ee(t):j(t))}h.clear(),d.clear()}function te(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=m.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&ne(e),Object.keys(i).length===0&&m.delete(n)}r.remove(e)}function ne(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=m.get(i);delete a[n.__cacheKey],o.memory.textures--}function re(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&j(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let N=0;function ie(){N=0}function ae(){return N}function oe(e){N=e}function se(){let e=N;return e>=i.maxTextures&&Hn(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),N+=1,e}function ce(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function le(t,i){let a=r.get(t);if(t.isVideoTexture&&Me(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)Hn(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)Hn(`WebGLRenderer: Texture marked for update but image is incomplete`);else{be(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function ue(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?be(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))}function de(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?be(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)}function fe(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?xe(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let pe={[ot]:e.REPEAT,[zt]:e.CLAMP_TO_EDGE,[De]:e.MIRRORED_REPEAT},me={[qe]:e.NEAREST,[f]:e.NEAREST_MIPMAP_NEAREST,[Mr]:e.NEAREST_MIPMAP_LINEAR,[rn]:e.LINEAR,[fr]:e.LINEAR_MIPMAP_NEAREST,[jt]:e.LINEAR_MIPMAP_LINEAR},he={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ge(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&Hn(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,pe[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,pe[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,pe[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,me[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,me[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,he[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function _e(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,O),E(n));let i=n.source,a=m.get(i);a===void 0&&(a={},m.set(i,a));let s=ce(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&ne(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function ve(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ye(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=ve(n.start,r.width,4),c=ve(t.start,r.width,4);n.start<=i+1&&a===c&&ve(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function be(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=_e(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=Ze.getPrimaries(Ze.workingColorSpace),r=o.colorSpace===``?null:Ze.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=y(o.image,!1,i.maxTextureSize);t=Ne(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=C(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);ge(c,o);let h,g=o.mipmaps,_=o.isVideoTexture!==!0,v=f.__version===void 0||l===!0,S=u.dataReady,E=T(o,t);if(o.isDepthTexture)m=w(o.format===k,o.type),v&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(g.length>0){_&&v&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],_?S&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else _?(v&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),S&&ye(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){_&&v&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,g[0].width,g[0].height,t.depth);for(let i=0,a=g.length;i<a;i++)if(h=g[i],o.format!==1023){if(r!==null){if(_){if(S){if(o.layerUpdates.size>0){let t=ut(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else Hn(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?S&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{_&&v&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],o.format===1023?_?S&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?Hn(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?S&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(_){if(v&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),S){if(o.layerUpdates.size>0){let i=ut(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)_?(v&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),S&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(v){if(_)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&v){let t=L(g[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=g.length;t<i;t++)h=g[t],_?S&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(_){if(v){let r=L(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}S&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);b(o)&&o.mipmapsAutoUpdate===!0&&x(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function xe(t,o,s){if(o.image.length!==6)return;let c=_e(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=Ze.getPrimaries(Ze.workingColorSpace),r=o.colorSpace===``?null:Ze.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=y(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=Ne(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),v=C(o.internalFormat,g,_,o.normalized,o.colorSpace),S=o.isVideoTexture!==!0,E=u.__version===void 0||c===!0,D=l.dataReady,O=T(o,h);ge(e.TEXTURE_CUBE_MAP,o);let A;if(o.isDepthTexture){if(v=w(o.format===k,o.type),E){if(S)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,h.width,h.height,0,g,_,null)}}else if(f){S&&E&&n.texStorage2D(e.TEXTURE_CUBE_MAP,O,v,h.width,h.height);for(let t=0;t<6;t++){A=m[t].mipmaps;for(let r=0;r<A.length;r++){let i=A[r];o.format===1023?S?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,g,_,i.data):g===null?Hn(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):S?D&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,i.data)}}}else{if(A=o.mipmaps,S&&E){A.length>0&&O++;let t=L(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,O,v,t.width,t.height)}for(let t=0;t<6;t++)if(p){S?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<A.length;r++){let i=A[r].image[t].image;S?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,i.width,i.height,0,g,_,i.data)}}else{S?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,g,_,m[t]);for(let r=0;r<A.length;r++){let i=A[r];S?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,g,_,i.image[t])}}}b(o)&&o.mipmapsAutoUpdate===!0&&x(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function Se(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=C(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),je(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,I(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function P(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=w(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;je(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,I(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,I(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=C(o.internalFormat,c,l,o.normalized,o.colorSpace);je(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,I(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,I(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function Ce(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?fe(i.depthTexture,0):le(i.depthTexture,0);let u=c.__webglTexture,d=I(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)je(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)je(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function Te(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)Ce(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?Ce(i.__webglFramebuffer[0],t,0):Ce(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),P(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),P(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}function Ee(t,n,i){let a=r.get(t);n!==void 0&&Se(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&Te(t)}function F(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,A),E(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&je(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=C(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=I(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),P(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),ge(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)Se(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else Se(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);b(i)?x(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),ge(c,a),Se(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),b(a)&&x(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),ge(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)Se(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else Se(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);b(i)?x(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&Te(t)}function Oe(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(b(a)&&a.mipmapsAutoUpdate===!0){let t=S(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),x(t),n.unbindTexture()}}}let ke=[];function Ae(t){if(t.samples>0){if(je(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(ke.length=0,ke.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&ke.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,ke))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function I(e){return Math.min(i.maxSamples,e.samples)}function je(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function Me(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function Ne(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(Ze.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&Hn(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):Ge(`WebGLTextures: Unsupported texture color space:`,n)),t}function L(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=se,this.resetTextureUnits=ie,this.getTextureUnits=ae,this.setTextureUnits=oe,this.setTexture2D=le,this.setTexture2DArray=ue,this.setTexture3D=de,this.setTextureCube=fe,this.rebindTextures=Ee,this.setupRenderTarget=F,this.updateRenderTargetMipmap=Oe,this.updateMultisampleRenderTarget=Ae,this.setupDepthRenderbuffer=Te,this.setupFrameBufferTexture=Se,this.useMultisampledRTT=je,this.dispose=M}function Mo(e,t){function n(n,r=``){let i,a=Ze.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var No=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Po=`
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

}`,Fo=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new dt(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new Yt({vertexShader:No,fragmentShader:Po,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new w(new Se(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Io=class extends d{constructor(e,t){super();let n=this,r=null,i=1,o=null,s=`local-floor`,c=1,l=null,u=null,d=null,f=null,p=null,m=null,h=typeof XRWebGLBinding<`u`,g=new Fo,_={},v=t.getContextAttributes(),y=null,b=null,x=[],S=[],C=new Pe,w=null,T=null,E=new gt;E.viewport=new a;let D=new gt;D.viewport=new a;let O=[E,D],A=new Kt,j=null,ee=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=x[e];return t===void 0&&(t=new Le,x[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=x[e];return t===void 0&&(t=new Le,x[e]=t),t.getGripSpace()},this.getHand=function(e){let t=x[e];return t===void 0&&(t=new Le,x[e]=t),t.getHandSpace()};function M(e){let t=S.indexOf(e.inputSource);if(t===-1)return;let n=x[t];n!==void 0&&(n.update(e.inputSource,e.frame,l||o),n.dispatchEvent({type:e.type,data:e.inputSource}))}function te(){r.removeEventListener(`select`,M),r.removeEventListener(`selectstart`,M),r.removeEventListener(`selectend`,M),r.removeEventListener(`squeeze`,M),r.removeEventListener(`squeezestart`,M),r.removeEventListener(`squeezeend`,M),r.removeEventListener(`end`,te),r.removeEventListener(`inputsourceschange`,ne);for(let e=0;e<x.length;e++){let t=S[e];t!==null&&(S[e]=null,x[e].disconnect(t))}j=null,ee=null,g.reset();for(let e in _)delete _[e];if(e.setRenderTarget(y),p=null,f=null,d=null,r=null,b=null,oe.stop(),n.isPresenting=!1,e.setPixelRatio(w),e.setSize(C.width,C.height,!1),T!==null){let e=T.camera;e.fov=T.fov,e.zoom=T.zoom,e.updateProjectionMatrix(),T=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&Hn(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){s=e,n.isPresenting===!0&&Hn(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function(e){l=e},this.getBaseLayer=function(){return f===null?p:f},this.getBinding=function(){return d===null&&h&&(d=new XRWebGLBinding(r,t)),d},this.getFrame=function(){return m},this.getSession=function(){return r},this.setSession=async function(a){if(r=a,r!==null){if(y=e.getRenderTarget(),r.addEventListener(`select`,M),r.addEventListener(`selectstart`,M),r.addEventListener(`selectend`,M),r.addEventListener(`squeeze`,M),r.addEventListener(`squeezestart`,M),r.addEventListener(`squeezeend`,M),r.addEventListener(`end`,te),r.addEventListener(`inputsourceschange`,ne),v.xrCompatible!==!0&&await t.makeXRCompatible(),w=e.getPixelRatio(),e.getSize(C),h&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;v.depth&&(o=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=v.stencil?k:ze,a=v.stencil?Xe:hr);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};d=this.getBinding(),f=d.createProjectionLayer(s),r.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),b=new ke(f.textureWidth,f.textureHeight,{format:nr,type:Rt,depthTexture:new fe(f.textureWidth,f.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let n={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:i};p=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),b=new ke(p.framebufferWidth,p.framebufferHeight,{format:nr,type:Rt,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}b.isXRRenderTarget=!0,this.setFoveation(c),l=null,o=await r.requestReferenceSpace(s),oe.setContext(r),oe.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function ne(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=S.indexOf(n);r>=0&&(S[r]=null,x[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=S.indexOf(n);if(r===-1){for(let e=0;e<x.length;e++)if(e>=S.length){S.push(n),r=e;break}else if(S[e]===null){S[e]=n,r=e;break}if(r===-1)break}let i=x[r];i&&i.connect(n)}}function re(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;g.texture!==null&&(g.depthNear>0&&(t=g.depthNear),g.depthFar>0&&(n=g.depthFar)),A.near=D.near=E.near=t,A.far=D.far=E.far=n,(j!==A.near||ee!==A.far)&&(r.updateRenderState({depthNear:A.near,depthFar:A.far}),j=A.near,ee=A.far),A.layers.mask=e.layers.mask|6,E.layers.mask=A.layers.mask&-5,D.layers.mask=A.layers.mask&-3;let i=e.parent,a=A.cameras;re(A,i);for(let e=0;e<a.length;e++)re(a[e],i);A.projectionMatrix.copy(E.projectionMatrix),A.projectionMatrixInverse.copy(E.projectionMatrixInverse),T===null&&e.isPerspectiveCamera&&(T={camera:e,fov:e.fov,zoom:e.zoom}),N(e,A,i)};function N(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=Et*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return A},this.getFoveation=function(){if(f!==null||p!==null)return c},this.setFoveation=function(e){c=e,f!==null&&(f.fixedFoveation=e),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=e)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(A)},this.getCameraTexture=function(e){return _[e]};let ie=null;function ae(t,i){if(u=i.getViewerPose(l||o),m=i,u!==null){let t=u.views;p!==null&&(e.setRenderTargetFramebuffer(b,p.framebuffer),e.setRenderTarget(b));let i=!1;t.length!==A.cameras.length&&(A.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],o=null;if(p!==null)o=p.getViewport(r);else{let t=d.getViewSubImage(f,r);o=t.viewport,n===0&&(e.setRenderTargetTextures(b,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(b))}let s=O[n];s===void 0&&(s=new gt,s.layers.enable(n),s.viewport=new a,O[n]=s),s.matrix.fromArray(r.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.projectionMatrix.fromArray(r.projectionMatrix),s.projectionMatrixInverse.copy(s.projectionMatrix).invert(),s.viewport.set(o.x,o.y,o.width,o.height),n===0&&(A.matrix.copy(s.matrix),A.matrix.decompose(A.position,A.quaternion,A.scale)),i===!0&&A.cameras.push(s)}let o=r.enabledFeatures;if(o&&o.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&h){d=n.getBinding();let e=d.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&g.init(e,r.renderState)}if(o&&o.includes(`camera-access`)&&h){e.state.unbindTexture(),d=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=_[n];e||(e=new dt,_[n]=e);let t=d.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<x.length;e++){let t=S[e],n=x[e];t!==null&&n!==void 0&&n.update(t,i,l||o)}ie&&ie(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),m=null}let oe=new Pr;oe.setAnimationLoop(ae),this.setAnimationLoop=function(e){ie=e},this.dispose=function(){}}},Lo=new rt,Ro=new _r;Ro.set(-1,0,0,0,1,0,0,0,1);function zo(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,ae(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(Lo.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(Ro),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function Bo(e,t,n,r){let i={},a={};function o(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])}function s(e,n){let o=i[e.id];o===void 0&&(m(e),o=c(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let u=t.render.frame;a[e.id]!==u&&(l(e),a[e.id]=u)}function c(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}function l(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)u(t[n],e,n,a);else u(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function u(t,n,r,i){if(f(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=h(i,!0);d(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else d(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function d(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function f(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)p(i[n],e,n)===!0&&(t=!0);return t}return p(i,r,a)}function p(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=o[e],r=h(t,s),i=n%16,a=i%r.boundary,l=i+a;n+=a,l!==0&&16-l<r.storage&&(n+=16-l),e===0&&(c=n),n+=r.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?Hn(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):Hn(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function g(t){let n=t.target;n.removeEventListener(`dispose`,g),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}return{bind:o,update:s,dispose:_}}var Vo=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Ho=null;function Uo(){return Ho===null&&(Ho=new _n(Vo,16,16,je,He),Ho.name=`DFG_LUT`,Ho.minFilter=rn,Ho.magFilter=rn,Ho.wrapS=zt,Ho.wrapT=zt,Ho.generateMipmaps=!1,Ho.needsUpdate=!0),Ho}var Wo=class{constructor(e={}){let{canvas:t=ue(),context:n=null,depth:r=!0,stencil:i=!1,alpha:o=!1,antialias:s=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:d=`default`,failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:p=!1,outputBufferType:m=Rt}=e;this.isWebGLRenderer=!0;let h;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);h=n.getContextAttributes().alpha}else h=o;let g=m,v=new Set([Mn,Re,u]),y=new Set([Rt,hr,_,Xe,tt,S]),b=new Uint32Array(4),x=new Int32Array(4),C={textures:[],min:[],max:[],resolution:[]},w=null,T=null,E=[],D=[],O=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let k=this,A=!1,j=null,ee=null,M=null,te=null;this._outputColorSpace=Tt;let ne=0,re=0,N=null,ie=-1,ae=null,oe=new a,se=new a,ce=null,le=new br(0),de=0,fe=t.width,pe=t.height,me=1,he=null,ge=null,ve=new a(0,0,fe,pe),ye=new a(0,0,fe,pe),xe=!1,Se=new Un,P=new _e,Ce=!1,we=!1,Te=new rt,Ee=new U,De=new a,F={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Oe=!1;function Ae(){return N===null?me:1}let I=n;function je(e,n){return t.getContext(e,n)}let Me,Ne,L,Pe,R,z,Fe,Ie,Le,ze,Be,Ve,Ue,We,Ke,qe,Je,Ye,Qe,$e,et,nt,it;try{let e={alpha:!0,depth:r,stencil:i,antialias:s,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:d,failIfMajorPerformanceCaveat:f};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,st,!1),t.addEventListener(`webglcontextrestored`,ct,!1),t.addEventListener(`webglcontextcreationerror`,lt,!1),I===null){let t=`webgl2`;if(I=je(t,e),I===null)throw je(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}at()}catch(e){throw t.removeEventListener(`webglcontextlost`,st,!1),t.removeEventListener(`webglcontextrestored`,ct,!1),t.removeEventListener(`webglcontextcreationerror`,lt,!1),Ge(`WebGLRenderer: `+e.message),e}function at(){Me=new li(I),Me.init(),et=new Mo(I,Me),Ne=new Ur(I,Me,e,et),L=new Ao(I,Me),Ne.reversedDepthBuffer&&p&&L.buffers.depth.setReversed(!0),ee=I.createFramebuffer(),M=I.createFramebuffer(),te=I.createFramebuffer(),Pe=new fi(I),R=new lo,z=new jo(I,Me,L,R,Ne,et,Pe),Fe=new ci(k),Ie=new Fr(I),nt=new Vr(I,Ie),Le=new ui(I,Ie,Pe,nt),ze=new mi(I,Le,Ie,nt,Pe),Ye=new pi(I,Ne,z),Ke=new Wr(R),Be=new co(k,Fe,Me,Ne,nt,Ke),Ve=new zo(k,R),Ue=new mo,We=new xo(Me),Je=new Br(k,Fe,L,ze,h,c),qe=new ko(k,ze,Ne),it=new Bo(I,Pe,Ne,L),Qe=new Hr(I,Me,Pe),$e=new di(I,Me,Pe),Pe.programs=Be.programs,k.capabilities=Ne,k.extensions=Me,k.properties=R,k.renderLists=Ue,k.shadowMap=qe,k.state=L,k.info=Pe}g!==1009&&(O=new gi(g,t.width,t.height,s,r,i));let ot=new Io(k,I);this.xr=ot,this.getContext=function(){return I},this.getContextAttributes=function(){return I.getContextAttributes()},this.forceContextLoss=function(){let e=Me.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Me.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return me},this.setPixelRatio=function(e){e!==void 0&&(me=e,this.setSize(fe,pe,!1))},this.getSize=function(e){return e.set(fe,pe)},this.setSize=function(e,n,r=!0){ot.isPresenting?Hn(`WebGLRenderer: Can't change size while VR device is presenting.`):(fe=e,pe=n,t.width=Math.floor(e*me),t.height=Math.floor(n*me),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),O!==null&&O.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(fe*me,pe*me).floor()},this.setDrawingBufferSize=function(e,n,r){fe=e,pe=n,me=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(g===1009)Ge(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){Hn(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}O.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(oe)},this.getViewport=function(e){return e.copy(ve)},this.setViewport=function(e,t,n,r){e.isVector4?ve.set(e.x,e.y,e.z,e.w):ve.set(e,t,n,r),L.viewport(oe.copy(ve).multiplyScalar(Ae()).round())},this.getScissor=function(e){return e.copy(ye)},this.setScissor=function(e,t,n,r){e.isVector4?ye.set(e.x,e.y,e.z,e.w):ye.set(e,t,n,r),L.scissor(se.copy(ye).multiplyScalar(Ae()).round())},this.getScissorTest=function(){return xe},this.setScissorTest=function(e){L.setScissorTest(xe=e)},this.setOpaqueSort=function(e){he=e},this.setTransparentSort=function(e){ge=e},this.getClearColor=function(e){return e.copy(Je.getClearColor())},this.setClearColor=function(){Je.setClearColor(...arguments)},this.getClearAlpha=function(){return Je.getClearAlpha()},this.setClearAlpha=function(){Je.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(N!==null){let t=N.texture.format;e=v.has(t)}if(e){let e=N.texture.type,t=y.has(e),n=Je.getClearColor(),r=Je.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(b[0]=i,b[1]=a,b[2]=o,b[3]=r,I.clearBufferuiv(I.COLOR,0,b)):(x[0]=i,x[1]=a,x[2]=o,x[3]=r,I.clearBufferiv(I.COLOR,0,x))}else r|=I.COLOR_BUFFER_BIT}t&&(r|=I.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=I.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),r!==0&&I.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),j=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,st,!1),t.removeEventListener(`webglcontextrestored`,ct,!1),t.removeEventListener(`webglcontextcreationerror`,lt,!1),Je.dispose(),Ue.dispose(),We.dispose(),z.dispose(),R.dispose(),Fe.dispose(),ze.dispose(),Le.dispose(),nt.dispose(),it.dispose(),Be.dispose(),ot.dispose(),ot.removeEventListener(`sessionstart`,gt),ot.removeEventListener(`sessionend`,_t),vt.stop()};function st(e){e.preventDefault(),mt(`WebGLRenderer: Context Lost.`),A=!0}function ct(){mt(`WebGLRenderer: Context Restored.`),A=!1;let e=Pe.autoReset,t=qe.enabled,n=qe.autoUpdate,r=qe.needsUpdate,i=qe.type;at(),Pe.autoReset=e,qe.enabled=t,qe.autoUpdate=n,qe.needsUpdate=r,qe.type=i}function lt(e){Ge(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function ut(e){let t=e.target;t.removeEventListener(`dispose`,ut),dt(t)}function dt(e){ft(e),R.remove(e)}function ft(e){let t=R.get(e).programs;t!==void 0&&(t.forEach(function(e){Be.releaseProgram(e)}),e.isShaderMaterial&&Be.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=F);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=kt(e,t,n,r,i);L.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=Le.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;nt.setup(i,r,s,n,c);let h,g=Qe;if(c!==null&&(h=Ie.get(c),g=$e,g.setIndex(h)),i.isMesh)r.wireframe===!0?(L.setLineWidth(r.wireframeLinewidth*Ae()),g.setMode(I.LINES)):g.setMode(I.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),L.setLineWidth(e*Ae()),i.isLineSegments?g.setMode(I.LINES):i.isLineLoop?g.setMode(I.LINE_LOOP):g.setMode(I.LINE_STRIP)}else i.isPoints?g.setMode(I.POINTS):i.isSprite&&g.setMode(I.TRIANGLES);if(i.isBatchedMesh){if(Me.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?Ie.get(c).bytesPerElement:1,o=R.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(I,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function B(e,t,n,r){j!==null&&e.isNodeMaterial&&j.setObject(r,e),Ce===!0&&Ke.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,V(e,t,r),e.side=0,e.needsUpdate=!0,V(e,t,r),e.side=2):V(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),j!==null&&j.renderStart(e,t,n),T=We.get(n),T.init(t),D.push(T),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(T.pushLight(e),e.castShadow&&T.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(T.pushLight(e),e.castShadow&&T.pushShadow(e))}),T.setupLights(),j!==null&&j.updateLights(T.state.lightsArray),we=this.localClippingEnabled,Ce=Ke.init(this.clippingPlanes,we),Ce===!0&&Ke.setGlobalState(this.clippingPlanes,t),j!==null&&qe.render(T.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];B(o,n,t,e),r.add(o)}else B(i,n,t,e),r.add(i)}}),T=D.pop(),j!==null&&j.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=R.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Me.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let pt=null;function ht(e){pt&&pt(e)}function gt(){vt.stop()}function _t(){vt.start()}let vt=new Pr;vt.setAnimationLoop(ht),typeof self<`u`&&vt.setContext(self),this.setAnimationLoop=function(e){pt=e,ot.setAnimationLoop(e),e===null?vt.stop():vt.start()},ot.addEventListener(`sessionstart`,gt),ot.addEventListener(`sessionend`,_t),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){Ge(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(A===!0)return;j!==null&&j.renderStart(e,t);let n=ot.enabled===!0&&ot.isPresenting===!0,r=O!==null&&(N===null||n)&&O.begin(k,N);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),ot.enabled===!0&&ot.isPresenting===!0&&(O===null||O.isCompositing()===!1)&&(ot.cameraAutoUpdate===!0&&ot.updateCamera(t),t=ot.getCamera()),e.isScene===!0&&e.onBeforeRender(k,e,t,N),T=We.get(e,D.length),T.init(t),T.state.textureUnits=z.getTextureUnits(),D.push(T),Te.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?P.setFromArrayCamera(t):Se.setFromProjectionMatrix(Te,gn,t.reversedDepth),we=this.localClippingEnabled,Ce=Ke.init(this.clippingPlanes,we),w=Ue.get(e,E.length),w.init(),E.push(w),this.info.render.frame++,ot.enabled===!0&&ot.isPresenting===!0){let e=k.xr.getDepthSensingMesh();e!==null&&yt(e,t,-1/0,k.sortObjects)}yt(e,t,0,k.sortObjects),w.finish(),j!==null&&j.updateLights(T.state.lightsArray),k.sortObjects===!0&&w.sort(he,ge),Oe=ot.enabled===!1||ot.isPresenting===!1||ot.hasDepthSensing()===!1,Oe&&Je.addToRenderList(w,e),this.info.autoReset===!0&&this.info.reset(),Ce===!0&&Ke.beginShadows();let i=T.state.shadowsArray;if(qe.render(i,e,t),Ce===!0&&Ke.endShadows(),(r&&O.hasRenderPass())===!1){let n=w.opaque,r=w.transmissive;if(T.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++){let a=i[t];xt(n,r,e,a)}Oe&&Je.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];bt(w,e,n,n.viewport)}}else r.length>0&&xt(n,r,e,t),Oe&&Je.render(e),bt(w,e,t)}N!==null&&re===0&&(z.updateMultisampleRenderTarget(N),z.updateRenderTargetMipmap(N)),r&&O.end(k),e.isScene===!0&&e.onAfterRender(k,e,t),nt.resetDefaultState(),ie=-1,ae=null,D.pop(),D.length>0?(T=D[D.length-1],z.setTextureUnits(T.state.textureUnits),Ce===!0&&Ke.setGlobalState(k.clippingPlanes,T.state.camera)):T=null,E.pop(),w=E.length>0?E[E.length-1]:null,j!==null&&j.renderEnd()};function yt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)T.pushLight(e),e.castShadow&&T.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?P:Se;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&De.setFromMatrixPosition(e.matrixWorld).applyMatrix4(Te);let i=ze.update(e),a=e.material;a.visible&&w.push(e,i,a,n,De.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?P:Se;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=ze.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),De.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),De.copy(e.boundingSphere.center)),De.applyMatrix4(e.matrixWorld).applyMatrix4(Te)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&w.push(e,i,c,n,De.z,s,t)}}else a.visible&&w.push(e,i,a,n,De.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)yt(i[e],t,n,r)}function bt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;T.setupLightsView(n),Ce===!0&&Ke.setGlobalState(k.clippingPlanes,n),r&&L.viewport(oe.copy(r)),i.length>0&&St(i,t,n),a.length>0&&St(a,t,n),o.length>0&&St(o,t,n),L.buffers.depth.setTest(!0),L.buffers.depth.setMask(!0),L.buffers.color.setMask(!0),L.setPolygonOffset(!1)}function xt(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(T.state.transmissionRenderTarget[r.id]===void 0){let e=Me.has(`EXT_color_buffer_half_float`)||Me.has(`EXT_color_buffer_float`);T.state.transmissionRenderTarget[r.id]=new ke(1,1,{generateMipmaps:!0,type:e?He:Rt,minFilter:jt,samples:Math.max(4,Ne.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:Ze.workingColorSpace})}let a=T.state.transmissionRenderTarget[r.id],o=r.viewport||oe;a.setSize(o.z*k.transmissionResolutionScale,o.w*k.transmissionResolutionScale);let s=k.getRenderTarget(),c=k.getActiveCubeFace(),l=k.getActiveMipmapLevel();k.setRenderTarget(a),k.getClearColor(le),de=k.getClearAlpha(),de<1&&k.setClearColor(16777215,.5),k.clear(),Oe&&Je.render(n);let u=k.toneMapping;k.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),T.setupLightsView(r),Ce===!0&&Ke.setGlobalState(k.clippingPlanes,r),St(e,n,r),z.updateMultisampleRenderTarget(a),z.updateRenderTargetMipmap(a),Me.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,Ct(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(z.updateMultisampleRenderTarget(a),z.updateRenderTargetMipmap(a))}k.setRenderTarget(s,c,l),k.setClearColor(le,de),d!==void 0&&(r.viewport=d),k.toneMapping=u}function St(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&Ct(o,t,n,s,l,c)}}function Ct(e,t,n,r,i,a){j!==null&&i.isNodeMaterial&&j.setObject(e,i),e.onBeforeRender(k,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(k,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,k.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,k.renderBufferDirect(n,t,r,i,e,a),i.side=2):k.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(k,t,n,r,i,a)}function wt(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function V(e,t,n){t.isScene!==!0&&(t=F);let r=R.get(e),i=T.state.lights,a=T.state.shadowsArray,o=i.state.version,s=Be.getParameters(e,i.state,a,t,n,T.state.lightProbeGridArray),c=Be.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Fe.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,ut),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return Ot(e,s),d}else s.uniforms=Be.getUniforms(e),j!==null&&e.isNodeMaterial&&j.build(e,n,s),e.onBeforeCompile(s,k),d=Be.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Ke.uniform),Ot(e,s),r.needsLights=Mt(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=wt(T.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function Et(e,t,n,r,i){let a=R.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=V(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function Dt(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=Ta.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function Ot(e,t){let n=R.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function kt(e,t,n,r,i){t.isScene!==!0&&(t=F),z.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=N===null?k.outputColorSpace:N.isXRRenderTarget===!0?N.texture.colorSpace:Ze.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Fe.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(N===null||N.isXRRenderTarget===!0)&&(h=k.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=R.get(r),y=T.state.lights;if(Ce===!0&&(we===!0||e!==ae)){let t=e===ae&&r.id===ie;Ke.setState(r,e,t)}let b=!1,x=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Ke.numPlanes||v.numIntersection!==Ke.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===wt(T.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(x=!0):b=!0:b=!0:(b=!0,v.__version=r.version);let S=v.currentProgram;(b===!0||x===!0)&&(S=x===!0?Et(r,t,i,s,h):V(r,t,i),j&&r.isNodeMaterial&&j.onUpdateProgram(r,S,v));let w=!1,E=!1,D=!1,O=S.getUniforms(),A=v.uniforms;if(L.useProgram(S.program)&&(w=!0,E=!0,D=!0),r.id!==ie&&(ie=r.id,E=!0),w||ae!==e){L.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),O.setValue(I,`projectionMatrix`,e.projectionMatrix),O.setValue(I,`viewMatrix`,e.matrixWorldInverse);let t=O.map.cameraPosition;t!==void 0&&t.setValue(I,Ee.setFromMatrixPosition(e.matrixWorld)),Ne.logarithmicDepthBuffer&&O.setValue(I,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&O.setValue(I,`isOrthographic`,e.isOrthographicCamera===!0),ae!==e&&(ae=e,E=!0,D=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&O.setValue(I,`sunShadowMap`,y.state.sunShadowMap,z),y.state.directionalShadowMap.length>0&&O.setValue(I,`directionalShadowMap`,y.state.directionalShadowMap,z),y.state.spotShadowMap.length>0&&O.setValue(I,`spotShadowMap`,y.state.spotShadowMap,z),y.state.pointShadowMap.length>0&&O.setValue(I,`pointShadowMap`,y.state.pointShadowMap,z)),i.isSkinnedMesh){O.setOptional(I,i,`bindMatrix`),O.setOptional(I,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),O.setValue(I,`boneTexture`,e.boneTexture,z))}i.isBatchedMesh&&(O.setOptional(I,i,`batchingTexture`),O.setValue(I,`batchingTexture`,i._matricesTexture,z),O.setOptional(I,i,`batchingIdTexture`),O.setValue(I,`batchingIdTexture`,i._indirectTexture,z),O.setOptional(I,i,`batchingColorTexture`),i._colorsTexture!==null&&O.setValue(I,`batchingColorTexture`,i._colorsTexture,z));let ee=n.morphAttributes;if((ee.position!==void 0||ee.normal!==void 0||ee.color!==void 0)&&Ye.update(i,n,S),(E||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,O.setValue(I,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(A.envMapIntensity.value=t.environmentIntensity),A.dfgLUT!==void 0&&(A.dfgLUT.value=Uo()),E){if(O.setValue(I,`toneMappingExposure`,k.toneMappingExposure),v.needsLights&&At(A,D),a&&r.fog===!0&&Ve.refreshFogUniforms(A,a),Ve.refreshMaterialUniforms(A,r,me,pe,T.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=C,t=0;for(let n of T.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;A.probesSH.value=e.textures,A.probesMin.value=e.min,A.probesMax.value=e.max,A.probesResolution.value=e.resolution}Ta.upload(I,Dt(v),A,z)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(Ta.upload(I,Dt(v),A,z),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&O.setValue(I,`center`,i.center),O.setValue(I,`modelViewMatrix`,i.modelViewMatrix),O.setValue(I,`normalMatrix`,i.normalMatrix),O.setValue(I,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];it.update(n,S),it.bind(n,S)}}return S}function At(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function Mt(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return ne},this.getActiveMipmapLevel=function(){return re},this.getRenderTarget=function(){return N},this.setRenderTargetTextures=function(e,t,n){let r=R.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),R.get(e.texture).__webglTexture=t,R.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=R.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){N=e,ne=t,re=n;let r=null,i=!1,a=!1;if(e){let o=R.get(e);if(o.__useDefaultFramebuffer!==void 0){L.bindFramebuffer(I.FRAMEBUFFER,o.__webglFramebuffer),oe.copy(e.viewport),se.copy(e.scissor),ce=e.scissorTest,L.viewport(oe),L.scissor(se),L.setScissorTest(ce),ie=-1;return}if(o.__webglFramebuffer===void 0)z.setupRenderTarget(e);else if(o.__hasExternalTextures)z.rebindTextures(e,R.get(e.texture).__webglTexture,R.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&R.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);z.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=R.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&z.useMultisampledRTT(e)===!1?R.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,oe.copy(e.viewport),se.copy(e.scissor),ce=e.scissorTest}else oe.copy(ve).multiplyScalar(me).floor(),se.copy(ye).multiplyScalar(me).floor(),ce=xe;if(n!==0&&(r=ee),L.bindFramebuffer(I.FRAMEBUFFER,r)&&L.drawBuffers(e,r),L.viewport(oe),L.scissor(se),L.setScissorTest(ce),i){let r=R.get(e.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=R.get(e.textures[t]);I.framebufferTextureLayer(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=R.get(e.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,t.__webglTexture,n)}ie=-1};function Nt(e){let t=R.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=Ne.textureFormatReadable(e.format),t.__typeReadable=Ne.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){Ge(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=R.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){L.bindFramebuffer(I.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+s);let u=Nt(o);if(u.__formatReadable===!1){Ge(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){Ge(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&I.readPixels(t,n,r,i,et.convert(c),et.convert(l),a)}finally{let e=N===null?null:R.get(N).__webglFramebuffer;L.bindFramebuffer(I.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=R.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){L.bindFramebuffer(I.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+s);let d=Nt(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=I.createBuffer();I.bindBuffer(I.PIXEL_PACK_BUFFER,f),I.bufferData(I.PIXEL_PACK_BUFFER,a.byteLength,I.STREAM_READ),I.readPixels(t,n,r,i,et.convert(l),et.convert(u),0),I.bindBuffer(I.PIXEL_PACK_BUFFER,null);let p=N===null?null:R.get(N).__webglFramebuffer;L.bindFramebuffer(I.FRAMEBUFFER,p);let m=I.fenceSync(I.SYNC_GPU_COMMANDS_COMPLETE,0);return I.flush(),await be(I,m,4),I.bindBuffer(I.PIXEL_PACK_BUFFER,f),I.getBufferSubData(I.PIXEL_PACK_BUFFER,0,a),I.bindBuffer(I.PIXEL_PACK_BUFFER,null),I.deleteBuffer(f),I.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;z.setTexture2D(e,0),I.copyTexSubImage2D(I.TEXTURE_2D,n,0,0,o,s,i,a),L.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=et.convert(t.format),_=et.convert(t.type),v;t.isData3DTexture?(z.setTexture3D(t,0),v=I.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(z.setTexture2DArray(t,0),v=I.TEXTURE_2D_ARRAY):(z.setTexture2D(t,0),v=I.TEXTURE_2D),L.activeTexture(I.TEXTURE0),L.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,t.flipY),L.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),L.pixelStorei(I.UNPACK_ALIGNMENT,t.unpackAlignment);let y=L.getParameter(I.UNPACK_ROW_LENGTH),b=L.getParameter(I.UNPACK_IMAGE_HEIGHT),x=L.getParameter(I.UNPACK_SKIP_PIXELS),S=L.getParameter(I.UNPACK_SKIP_ROWS),C=L.getParameter(I.UNPACK_SKIP_IMAGES);L.pixelStorei(I.UNPACK_ROW_LENGTH,h.width),L.pixelStorei(I.UNPACK_IMAGE_HEIGHT,h.height),L.pixelStorei(I.UNPACK_SKIP_PIXELS,l),L.pixelStorei(I.UNPACK_SKIP_ROWS,u),L.pixelStorei(I.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=R.get(e),r=R.get(t),h=R.get(n.__renderTarget),g=R.get(r.__renderTarget);L.bindFramebuffer(I.READ_FRAMEBUFFER,h.__webglFramebuffer),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,R.get(e).__webglTexture,i,d+n),I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,R.get(t).__webglTexture,a,m+n)),I.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,I.DEPTH_BUFFER_BIT,I.NEAREST);L.bindFramebuffer(I.READ_FRAMEBUFFER,null),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||R.has(e)){let n=R.get(e),r=R.get(t);L.bindFramebuffer(I.READ_FRAMEBUFFER,M),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,te);for(let e=0;e<c;e++)w?I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):I.framebufferTexture2D(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,n.__webglTexture,i),T?I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):I.framebufferTexture2D(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,r.__webglTexture,a),i===0?T?I.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):I.copyTexSubImage2D(v,a,f,p,l,u,o,s):I.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,I.COLOR_BUFFER_BIT,I.NEAREST);L.bindFramebuffer(I.READ_FRAMEBUFFER,null),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?I.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?I.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):I.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?I.texSubImage2D(I.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?I.compressedTexSubImage2D(I.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):I.texSubImage2D(I.TEXTURE_2D,a,f,p,o,s,g,_,h);L.pixelStorei(I.UNPACK_ROW_LENGTH,y),L.pixelStorei(I.UNPACK_IMAGE_HEIGHT,b),L.pixelStorei(I.UNPACK_SKIP_PIXELS,x),L.pixelStorei(I.UNPACK_SKIP_ROWS,S),L.pixelStorei(I.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&I.generateMipmap(v),L.unbindTexture()},this.initRenderTarget=function(e){R.get(e).__webglFramebuffer===void 0&&z.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?z.setTextureCube(e,0):e.isData3DTexture?z.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?z.setTexture2DArray(e,0):z.setTexture2D(e,0),L.unbindTexture()},this.resetState=function(){ne=0,re=0,N=null,L.reset(),nt.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return gn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Ze._getDrawingBufferColorSpace(e),t.unpackColorSpace=Ze._getUnpackColorSpace()}};function Go(e,t,n){let r=!1;for(let i=0,a=e.length-2;i<e.length;a=i,i+=2)e[i+1]>n!=e[a+1]>n&&t<(e[a]-e[i])*(n-e[i+1])/(e[a+1]-e[i+1])+e[i]&&(r=!r);return r}function Ko(e){let t=0,n=0;for(let r=0;r<e.length;r+=2)t+=e[r],n+=e[r+1];let r=e.length/2;return{x:t/r,z:n/r}}function qo(e,t={x0:1/0,x1:-1/0,z0:1/0,z1:-1/0}){for(let n=0;n<e.length;n+=2)t.x0=Math.min(t.x0,e[n]),t.x1=Math.max(t.x1,e[n]),t.z0=Math.min(t.z0,e[n+1]),t.z1=Math.max(t.z1,e[n+1]);return t}function Jo(e,t,n,r,i,a){let o=i-n,s=a-r,c=o*o+s*s;return c?Dt(((e-n)*o+(t-r)*s)/c,0,1):0}function Yo(e,t,n,r,i,a){let o=Jo(e,t,n,r,i,a);return Math.hypot(e-n-(i-n)*o,t-r-(a-r)*o)}function Xo(e){let t=0;for(let n=0,r=e.length-2;n<e.length;r=n,n+=2)t+=e[r]*e[n+1]-e[n]*e[r+1];return t/2}function Zo(e){return Math.abs(Xo(e))}var Qo=`#b8322a`,$o=`#bdb6a8`,es=`#8a857b`,ts=`#2f4f7f`,ns=`#3d5e90`,rs=`#d2692f`,is=[.27,.27,.27,0,1.62,0,Ue],as=le([.14,.38,.2,.345,1.25,.06,ts]),os=[[.62,.12,.15,-.07,1.1,.19,ts],[.1,.11,.08,.27,1.1,.2,Ue],[.62,.12,.15,.07,1.17,.23,ts],[.1,.11,.1,-.27,1.19,.21,Ue]],ss=[...le([.13,.12,.4,.33,1.1,.26,ts]),...le([.1,.11,.08,.33,1.1,.5,Ue])],cs={id:`plat-pelle`,body:{hipY:.8,legX:.13,leg:[[.19,.68,.21,0,-.34,0,ts],[.23,.06,.25,0,-.64,0,ns],[.21,.13,.27,0,-.735,.03,Oe]],leftLeg:[[.13,.13,.02,0,-.42,.115,rs]],body:[[.55,.66,.28,0,1.125,0,ts],[.48,.28,.14,0,.92,.19,ts],...as,...os,[.13,.06,.13,0,1.47,0,Ue],is,[.29,.1,.29,0,1.78,0,Qo],[.29,.04,.16,0,1.75,.21,Qo],[.1,.05,.01,0,1.8,.15,rs],[.06,.012,.005,0,1.802,.1575,I],[.29,.22,.08,0,1.45,.17,$o]]},head:is,face:{brow:es,browH:.035,browDy:-.02,browCock:.025,eyeH:.6,smile:!1},grime:{mudM:.3,mud:.45,wear:.15}},ls={...cs,body:{...cs.body,body:cs.body.body.flatMap(e=>e===os[0]?ss:os.includes(e)?[]:[e])}},us={...cs,body:{...cs.body,body:cs.body.body.filter(e=>!as.includes(e)&&!os.includes(e)),arms:{shoulderY:1.42,x:.345,arm:[[.14,.38,.2,0,-.17,.06,ts],[.13,.34,.15,0,-.52,.08,ts],[.1,.11,.08,0,-.73,.08,Ue]]}}},ds={x:-444.96,z:1026.31},fs={x:-.7881,z:.6156},ps={x:-.6156,z:-.7881};-Math.atan2(fs.z,fs.x);var ms={uMin:-20,uMax:39,depth:62,gateHalf:6},{uMin:hs,uMax:gs,depth:_s,gateHalf:vs}=ms,ys={u:0,v:10},bs={BENCH:`bench`,SHELF:`shelf`,RACK:`rack`,POST:`post`,DRUM:`drum`,STACK:`stack`};bs.BENCH,bs.SHELF,bs.RACK,bs.POST,bs.DRUM,bs.STACK;function xs(e,t,n={x:0,z:0}){return n.x=ds.x+e*fs.x+t*ps.x,n.z=ds.z+e*fs.z+t*ps.z,n}new U,new U,new U,new U,H(8158328),H(2762790),H(8158328);var Ss=1e4,Cs=.001,ws=new U,Ts=new U,Es=new U,Ds=new U,Os=e=>`${Math.round(e.x*Ss)},${Math.round(e.y*Ss)},${Math.round(e.z*Ss)}`;function ks(e,t,{noFeet:n=!1},r){let i=e.getAttribute(`position`),a=e.getIndex(),o=a?a.count:i.count,s=Math.cos(Qe.DEG2RAD*t),c=new Map,l=e=>a?a.getX(e):e,u=[``,``,``],d=[0,0,0];for(let e=0;e+2<o;e+=3)if(ws.fromBufferAttribute(i,l(e)),Ts.fromBufferAttribute(i,l(e+1)),Es.fromBufferAttribute(i,l(e+2)),u[0]=Os(ws),u[1]=Os(Ts),u[2]=Os(Es),u[0]!==u[1]&&u[1]!==u[2]&&u[2]!==u[0]){d[0]=ws.y,d[1]=Ts.y,d[2]=Es.y,sn.getNormal(ws,Ts,Es,Ds);for(let t=0;t<3;t++){let i=(t+1)%3,a=`${u[t]}_${u[i]}`,o=`${u[i]}_${u[t]}`,l=c.get(o),f=l||(n?c.get(a):null);f?((l?1:-1)*(f.nx*Ds.x+f.ny*Ds.y+f.nz*Ds.z)<=s&&r(f.t,f.j,e,t),n?(c.delete(o),c.delete(a)):c.set(o,null)):c.has(a)||c.set(a,{t:e,j:t,nx:Ds.x,ny:Ds.y,nz:Ds.z,topY:Math.max(d[t],d[i]),apexY:d[(t+2)%3]})}}for(let e of c.values())e&&(!n||e.apexY<=e.topY+Cs)&&r(e.t,e.j,-1,-1)}function As(e,t,n={}){let r=e.getAttribute(`position`),i=e.getIndex(),a=[],o=e=>i?i.getX(e):e;ks(e,t,n,(e,t)=>{ws.fromBufferAttribute(r,o(e+t)),Ts.fromBufferAttribute(r,o(e+(t+1)%3)),a.push(ws.x,ws.y,ws.z,Ts.x,Ts.y,Ts.z)});let s=new cn;return s.setAttribute(`position`,new ht(a,3)),s}function js(e,t,n={}){if(e.hasAttribute(`inkEdge`)||!Ms(e))return!1;let r=e.getIndex(),i=r?r.count:e.getAttribute(`position`).count,a=new Uint8Array(Math.floor(i/3)),o=new Uint8Array(a.length);if(ks(e,t,n,(e,t,n,r)=>{a[e/3]|=1<<t,n>=0?a[n/3]|=1<<r:o[e/3]|=1<<t}),r){let t=e.toNonIndexed(),n=[e.index,...Object.values(e.attributes)];e.setIndex(null);for(let n of Object.keys(t.attributes))e.setAttribute(n,t.getAttribute(n));e.morphAttributes=t.morphAttributes;for(let e of n)e instanceof On&&e.dispose()}let s=new Uint8Array(i*4);for(let e=0;e+2<i;e+=3){let t=a[e/3],n=o[e/3]*32;for(let r=0;r<3;r++){let i=(e+r)*4;s[i+r]=255,s[i+3]=n;for(let e=0;e<3;e++)t&1<<e||(s[i+(e+2)%3]=255)}}return e.setAttribute(Nn,new On(s,4,!0)),!0}function Ms(e){return!Object.values(e.morphAttributes).some(e=>e.length>0)&&!Object.values(e.attributes).some(e=>e.isInstancedBufferAttribute||e.isInterleavedBufferAttribute&&e.data instanceof Jn)}var Ns=.7,Ps=5,Fs=1;function Is(e,t,n){if(!t)return{ring:e,yAt:()=>n,roofY:()=>n,sides:[e]};let[r,i,a,o,s]=t,c=Math.hypot(a-r,o-i),l=(i-o)/c,u=(a-r)/c,d=Math.min(s*Ns,Ps),f=e=>(e.x-r)*l+(e.z-i)*u,p=e=>{let t=f(e);return Math.abs(t)<1e-6?0:t},m=e=>n+d*(1-Math.abs(f(e))/s),h=e=>Math.max(n,m(e)),g=[],_=[];return e.forEach((t,n)=>{let r=e[(n+1)%e.length],i=p(t),a=p(r);if(g.push(t),_.push(i),i*a<0){let e=i/(i-a);g.push({x:t.x+(r.x-t.x)*e,z:t.z+(r.z-t.z)*e}),_.push(0)}}),{ring:g,yAt:h,roofY:m,sides:[1,-1].map(e=>g.filter((t,n)=>e*_[n]>=0)).filter(e=>e.length>2)}}function Ls(e,t,n,r){for(let i of r??e.b.keys()){let r=e.b[i],a=r.p,o=a.length/2,s=[],c=1e9,l=-1e9,u=1e9,d=-1e9,f=1e9,p=-1e9;for(let e=0;e<o;e++){let n=a[e*2],r=a[e*2+1],i=t.heightAt(n,r);s.push({x:n,z:r}),c=Math.min(c,i),l=Math.max(l,i),u=Math.min(u,n),d=Math.max(d,n),f=Math.min(f,r),p=Math.max(p,r)}let m=c-Fs,h=l+r.h,g=Xo(a);n({building:r,outline:s,lo:c,hi:l,base:m,top:h,area:Math.abs(g),winding:Math.sign(g),centre:{x:(u+d)/2,z:(f+p)/2},...Is(s,r.g,h)},i)}}var Rs=2.8,zs=1.25,Bs=.9,Vs=.2,Hs=.25;function Us(e,t){let n=e+Vs,r=t-Hs;return{yb:n,yt:r,rows:Math.max(1,Math.round((r-n)/Rs))}}var Ws=3.2,Gs=3,Ks=.9,qs=1.6,Js=.4;function Ys(e,t){if(e<(t?qs:Gs))return null;let n=e-2*(t?Js:Ks),r=Math.max(1,Math.round(n/Ws)),i=Math.min(Math.max(n/r,.9*Ws),1.15*Ws,e/r);return{count:r,start:(e-r*i)/2,tile:i}}var Xs=.45;ve.TRACK,xs(ys.u,ys.v);var Zs=400,Qs=35,$s=4,ec=22;function tc(e,t,n){let r={s:0,d:1/0,side:1,x:0,z:0},i=0;for(let a=1;a<e.length;a++){let[o,s]=e[a-1],[c,l]=e[a],u=Math.hypot(c-o,l-s),d=Yo(t,n,o,s,c,l);if(d<r.d){let e=(c-o)*(n-s)-(l-s)*(t-o),a=Jo(t,n,o,s,c,l);r={s:i+a*u,d,side:e>0?1:-1,x:o+a*(c-o),z:s+a*(l-s)}}i+=u}return r}function nc(e,t,n,r,i){let a=null,o=new Set;return t.forEachSegmentNear(r,i,Qs,(s,c,l,u,d)=>{if(o.has(d))return;o.add(d);let f=t.lines[d];if(f.c>ve.STREET||e.r[d].s===Ct.SIDEWALK||!n(d))return;let p=tc(f.p,r,i);p.d<=Qs&&(!a||p.d<a.d)&&(a={ri:d,...p})}),a}function rc(e,t,n,r,i){let a=null;for(let o=0;o<i.length;o++){let{p:s}=i[o];for(let[i,c]of[[s[0],s[s.length-1]],[s[s.length-1],s[0]]]){let s=Math.hypot(c[0]-n,c[1]-r);if(s>=(a?.toHouseM??ec))continue;let l=tc(e.p,i[0],i[1]);l.d>Wn[e.c]/2+$s||l.side!==t&&l.d>1||(a={di:o,toHouseM:s,alongM:l.s})}}return a}function ic(e,t,n){let r=t.lines.flatMap((t,n)=>e.r[n].s===Ct.DRIVEWAY&&t.p.length>1?[n]:[]),i=r.map(e=>t.lines[e]),a=[];for(let r of e.b){let o=Zo(r.p);if(r.k!==N.OTHER||o<40||o>Zs)continue;let{x:s,z:c}=Ko(r.p),l=nc(e,t,n,s,c);if(!l)continue;let u={key:`h${Math.round(s*10)}.${Math.round(c*10)}`,x:s,z:c,outline:r.p,ri:l.ri,side:l.side,alongM:l.s,atDriveway:!1};a.push({front:u,driveway:rc(t.lines[l.ri],l.side,s,c,i)})}let o=new Map;for(let{driveway:e}of a)e&&e.toHouseM<(o.get(e.di)??1/0)&&o.set(e.di,e.toHouseM);return a.map(({front:e,driveway:t})=>t&&o.get(t.di)===t.toHouseM?{...e,alongM:t.alongM,atDriveway:!0,drivewayRi:r[t.di]}:e)}function ac(e){let t=[0];for(let n=1;n<e.length;n++)t.push(t[n-1]+Math.hypot(e[n][0]-e[n-1][0],e[n][1]-e[n-1][1]));return t}function oc(e,t,n){let r=0,i=t.length-1;for(;i-r>1;){let e=r+i>>1;t[e]<n?r=e:i=e}let a=e[r],o=e[i],s=t[i]-t[r]||1,c=Math.max(0,Math.min(1,(n-t[r])/s));return{x:a[0]+(o[0]-a[0])*c,z:a[1]+(o[1]-a[1])*c,tx:(o[0]-a[0])/s,tz:(o[1]-a[1])/s}}var sc=1.2,cc=2.1,lc=.15,uc=1.6,dc=1.6,fc={GABLE:`gable`,FLAT:`flat`},pc=1.6,mc=2.45,hc={[fc.GABLE]:.3,[fc.FLAT]:.1},gc=.2,_c=.25,vc=7919,yc=.3,bc=1/2;function xc(e,t,n,r=()=>!0){if(!n)return-1;let i=e.length,a=-1,o=yc,s=0;for(let c=0;c<i;c++){let l=e[c],u=e[(c+1)%i],d=Math.hypot(u.x-l.x,u.z-l.z);if(d<dc||!r(c,d))continue;let f=t*(u.z-l.z)/d,p=-t*(u.x-l.x)/d,m=n.x-(l.x+u.x)/2,h=n.z-(l.z+u.z)/2,g=(f*m+p*h)/(Math.hypot(m,h)||1);(g>o+1e-9||Math.abs(g-o)<=1e-9&&d>s)&&(a=c,o=g,s=d)}return a}function Sc(e,t,n){let r=Math.max(sc,uc,pc)/2;if(!t)return e>=dc?e/2:null;let i=[];if(t.count===1){let n=t.start+t.tile/2;for(let t of[(n-bc)/2,(n+bc+e)/2])t>=r&&t<=e-r&&Math.abs(t-n)>=1.3&&i.push(t)}for(let n=1;n<t.count;n++){let a=t.start+n*t.tile;a>=r&&a<=e-r&&i.push(a)}return i.length?i[Math.min(i.length-1,Math.floor(n*i.length))]:null}var Cc=e=>_t(Math.round(e.centre.x*10),Math.round(e.centre.z*10));function wc(e,t,n){let{ring:r,yAt:i,hi:a,winding:o}=e,s=r.length,c=e.area>450,l=xc(r,o,t,(e,t)=>Math.min(i(r[e]),i(r[(e+1)%s]))-(a+.45)>2.4&&Sc(t,Ys(t,c),n)!==null);if(l<0)return null;let u=r[l],d=r[(l+1)%s],f=Math.hypot(d.x-u.x,d.z-u.z),p=Sc(f,Ys(f,c),n);if(p===null)return null;let m=(d.x-u.x)/f,h=(d.z-u.z)/f;return{wall:l,along:p,x:u.x+m*p,z:u.z+h*p,nx:o*h,nz:-o*m}}function Tc(e,t){let{ring:n,yAt:r,hi:i,building:a,centre:o}=e;if(_t(Math.round(o.x*10)+vc,Math.round(o.z*10))<_c)return null;let s=a.g?fc.GABLE:fc.FLAT,c=i+Xs+mc+hc[s],l=Math.min(r(n[t.wall]),r(n[(t.wall+1)%n.length]));return c+gc<=l?{kind:s,top:c}:null}function Ec(e,t,n,r){let i=nc(e,t,()=>!0,n,r);return i&&{x:i.x,z:i.z}}function Dc(e,t,n=ic(e,t,()=>!0)){let r=new Map(n.map(e=>[e.outline,e])),i=new Map;return n=>{let a=r.get(n);if(!a){let r=Ko(n);return Ec(e,t,r.x,r.z)}let o=t.lines[a.ri].p;return i.has(a.ri)||i.set(a.ri,ac(o)),oc(o,i.get(a.ri),a.alongM)}}var Oc=({building:e,area:t})=>e.k!==N.CHURCH&&t>=40&&t<=1500,kc=.3,Ac=(e,t)=>Number.isFinite(t)?Math.floor(e/t):0,jc=(e,t,n=250)=>`${Ac(e,n)},${Ac(t,n)}`,Mc=class{make;values=new Map;constructor(e){this.make=e}at(e,t){let n=jc(e,t),r=this.values.get(n);return r===void 0&&(r=this.make(),this.values.set(n,r)),r}get all(){return[...this.values.values()]}},Nc=(e,t)=>t>0?[...e].reverse():e;function Pc(e,t,n=0){let{ring:r,yAt:i,sides:a,outline:o,base:s,top:c,winding:l}=e,u=Nc(r,l),d=u.length;for(let e=0;e<d;e++){let r=u[e],a=u[(e+1)%d],o=i(r)-n,c=i(a)-n;t(r.x,s,r.z,`wallFoot`),t(a.x,s,a.z,`wallFoot`),t(a.x,c,a.z,`wallTop`),t(r.x,s,r.z,`wallFoot`),t(a.x,c,a.z,`wallTop`),t(r.x,o,r.z,`wallTop`)}for(let e of a){let n=e.map(e=>new Pe(e.x,e.z));for(let[r,a,o]of Kn.triangulateShape(n,[]))t(e[o].x,i(e[o]),e[o].z,`roof`),t(e[a].x,i(e[a]),e[a].z,`roof`),t(e[r].x,i(e[r]),e[r].z,`roof`)}let f=e.building.s;if(f){let e=Nc(o,l),n=e.length,r=0,i=0;for(let e of o)r+=e.x/n,i+=e.z/n;for(let a=0;a<n;a++){let o=e[a],s=e[(a+1)%n];t(o.x,c,o.z,`roof`),t(s.x,c,s.z,`roof`),t(r,c+f,i,`roof`)}}}var Fc=(e,t,n)=>{let r=new cn;r.setAttribute(`position`,new ht(e,3)),n&&r.setAttribute(`color`,new ht(n,3)),r.computeVertexNormals();let i=new w(r,t);return i.castShadow=!0,i.receiveShadow=!0,i},Ic=class{meshes;constructor(e,t,{material:n,colours:r,extra:i,wallDrop:a,indices:o}){let s=new Mc(()=>({positions:[],vertexColours:[]}));Ls(e,t,(e,t)=>{let n=r(e,t);if(!n)return;let{positions:o,vertexColours:c}=s.at(e.centre.x,e.centre.z),l=(e,t,n,r)=>{o.push(e,t,n),c.push(r.r,r.g,r.b)};Pc(e,(e,t,r,i)=>{l(e,t,r,i===`roof`?n.roof:i===`wallTop`?n.wall:n.wallFoot)},a?.(e)),i?.(e,l,t)},o),this.meshes=s.all.map(({positions:e,vertexColours:t})=>Fc(e,n,t))}dispose(){for(let e of this.meshes)e.geometry.dispose()}},Lc=`house shells`,Rc=`house frames`,zc=20,Bc=.06,Vc=`#304d61`,Hc=.1,Uc=H(`#f1efe8`),Wc=H(Xt),Gc=H(Vc),Kc=.03,qc=.022,Jc=.018,Yc={x:.56,y0:-.56,y1:-.5},Xc=[],Zc=(e,t,n,r,i,a,o,s,c,l)=>{let u=[[e,t],[n,t],[n,r],[e,r]],d=[[i,a],[o,a],[o,s],[i,s]];for(let e=0;e<4;e++){let t=(e+1)%4;Xc.push({q:[[u[e][0],u[e][1],c],[u[t][0],u[t][1],c],[d[t][0],d[t][1],c],[d[e][0],d[e][1],c]],c:l})}},Qc=(e,t,n,r,i,a)=>{let o=[[e,t],[n,t],[n,r],[e,r]];for(let e=0;e<4;e++){let[t,n]=o[e],[r,s]=o[(e+1)%4];Xc.push({q:[[t,n,0],[r,s,0],[r,s,i],[t,n,i]],c:a})}};{let e=Bc,[t,n,r,i]=[-.42,-.436,.42,.436];Zc(-.5,-.5,.5,.5,-.478,-.482,.478,.482,e,Wc),Zc(-.478,-.482,.478,.482,t-qc,n-Jc,r+qc,i+Jc,e,Uc),Zc(t-qc,n-Jc,r+qc,i+Jc,t,n,r,i,e,Wc),Qc(-.5,-.5,.5,.5,e,Uc),Xc.push({q:[[t,n,Kc],[r,n,Kc],[r,i,Kc],[t,i,Kc]],c:Gc});let{x:a,y0:o,y1:s}=Yc,c=Hc,l=s-Jc;Xc.push({q:[[-a,o,c],[a,o,c],[a,l,c],[-a,l,c]],c:Uc},{q:[[-a,l,c],[a,l,c],[a,s,c],[-a,s,c]],c:Wc},{q:[[-a,s,c],[a,s,c],[a,s,0],[-a,s,0]],c:Uc},{q:[[-a,o,0],[-a,o,c],[-a,s,c],[-a,s,0]],c:Uc},{q:[[a,o,c],[a,o,0],[a,s,0],[a,s,c]],c:Uc})}Xc.length*2;function $c(){let e=[],t=[];for(let{q:n,c:r}of Xc)for(let i of[0,1,2,0,2,3])e.push(...n[i]),t.push(r.r,r.g,r.b);let n=new cn;return n.setAttribute(`position`,new ht(e,3)),n.setAttribute(`color`,new ht(t,3)),n.computeVertexNormals(),n}var el=new rt,tl=new U,nl=new St,rl=new U,il=new U(0,1,0),al=class{windows;mesh;cellStart;cellWindows;x0;z0;cols;rows;span;radiusM;filledX=1/0;filledZ=1/0;constructor(e,t,{radiusM:n}){this.windows=t,this.radiusM=n;let r=t.length/6,i=e=>Math.floor(t[e*6]/zc),a=e=>Math.floor(t[e*6+2]/zc),o=0,c=0,l=0,u=0;for(let e=0;e<r;e++){let t=i(e),n=a(e);(e===0||t<o)&&(o=t),(e===0||n<c)&&(c=n),(e===0||t>l)&&(l=t),(e===0||n>u)&&(u=n)}this.x0=o,this.z0=c,this.cols=l-o+1,this.rows=u-c+1;let d=e=>(a(e)-c)*this.cols+(i(e)-o);this.cellStart=new Int32Array(this.cols*this.rows+1);for(let e=0;e<r;e++)this.cellStart[d(e)+1]++;for(let e=0;e<this.cols*this.rows;e++)this.cellStart[e+1]+=this.cellStart[e];this.cellWindows=new Int32Array(r);let f=this.cellStart.slice(0,-1);for(let e=0;e<r;e++)this.cellWindows[f[d(e)]++]=e;this.span=Math.ceil((n+8)/zc);let p=this.mostInReach()||1;this.mesh=new pn($c(),new s({vertexColors:!0,name:Rc}),p),this.mesh.instanceMatrix.setUsage(Ke),this.mesh.count=0,this.mesh.castShadow=!1,this.mesh.receiveShadow=!0,this.mesh.frustumCulled=!1,e.add(this.mesh)}get capacity(){return this.mesh.instanceMatrix.count}get filledAt(){return{x:this.filledX,z:this.filledZ}}update(e,t){if(Math.hypot(e-this.filledX,t-this.filledZ)<8)return;this.filledX=e,this.filledZ=t;let n=this.windows,r=this.radiusM+8,i=Math.floor(e/zc)-this.x0,a=Math.floor(t/zc)-this.z0,o=this.capacity,s=0;for(let c=Math.max(0,a-this.span);c<=Math.min(this.rows-1,a+this.span);c++)for(let a=Math.max(0,i-this.span);a<=Math.min(this.cols-1,i+this.span);a++){let i=c*this.cols+a;for(let a=this.cellStart[i];a<this.cellStart[i+1]&&s<o;a++){let i=this.cellWindows[a]*6;Math.hypot(n[i]-e,n[i+2]-t)>r||(tl.set(n[i],n[i+1],n[i+2]),nl.setFromAxisAngle(il,n[i+3]),rl.set(n[i+4],n[i+5],1),this.mesh.setMatrixAt(s++,el.compose(tl,nl,rl)))}}if(this.mesh.count=s,!s)return;let c=this.mesh.instanceMatrix;c.clearUpdateRanges(),c.addUpdateRange(0,s*16),c.needsUpdate=!0}mostInReach(){let{cols:e,rows:t,span:n}=this,r=new Int32Array((e+1)*(t+1)),i=(t,n)=>r[n*(e+1)+t];for(let n=0;n<t;n++)for(let t=0;t<e;t++){let a=n*e+t;r[(n+1)*(e+1)+t+1]=this.cellStart[a+1]-this.cellStart[a]+i(t,n+1)+i(t+1,n)-i(t,n)}let a=0;for(let r=0;r<t;r++)for(let o=0;o<e;o++){let s=Math.max(0,o-n),c=Math.max(0,r-n),l=Math.min(e,o+n+1),u=Math.min(t,r+n+1);a=Math.max(a,i(l,u)-i(s,u)-i(l,c)+i(s,c))}return a}},ol=Ws,sl=Rs,cl=.04,ll=.07,ul=.08,dl=.07,fl=.815,pl=.2,ml=.28,hl=.08,gl=.05,_l=.045,vl=.065,yl=.5,bl=.15,xl=.05,Sl=`#f1efe8`,Cl=`#5b5d5b`,wl=[`#4f5e4e`,`#45566a`,`#5e5148`,`#9c3a2c`,`#899786`].map(e=>H(e)),Tl=.07,El=.16,Dl=.35,Ol=.15,kl=.06,Al=[`#9c3a2c`,`#9c3a2c`,`#a8452f`,`#e8e2d2`,`#e8e2d2`,`#d9b65a`,`#cfc8b8`,`#8d9a8f`],jl=[`#c9c5bb`,`#b8b3a6`,`#d6d0c0`,`#a7aeb0`],Ml=`#4d4a48`,Nl=`#a8573f`,Pl=.35;function Fl(e,t){let n=Zo(e.p)>450?jl:Al;return{wall:n[Math.floor(ct(t,`wall`)*n.length)],roof:ct(t,`roof`)<Pl?Ml:Nl}}function Il(e,t,n,{maxAnisotropy:i,skip:a=[],flatWalls:o=!1,boardSeams:c=!1,toonWindows:l=!1,windowFramesM:u=0,litWindows:d,windowSpill:f,streetAt:p,noDoorAt:m=[],shopfronts:h}){let g=e=>a.some(t=>Go(e,t.x,t.z)),_=(t,n)=>e.heightAt(t,n),v=(()=>{let e=document.createElement(`canvas`);e.width=e.height=128;let t=e.getContext(`2d`),n=e=>e/ol*128,r=e=>128-e/sl*128;t.translate(n(ol/2-1.3),0),t.fillStyle=`#f1efe8`;let a=Bs+zs,o=.08,s=dl,c=Bs+fl;t.fillRect(n(.8),r(a),n(1),r(Bs)-r(a)),t.fillStyle=l?Vc:`#26323a`,t.fillRect(n(.88),r(a-o),n(1-2*o),r(Bs+o)-r(a-o)),l||(t.fillStyle=`#f1efe8`,t.fillRect(n(1.3-s/2),r(a-o),n(s),r(Bs+o)-r(a-o)),t.fillRect(n(.88),r(c+s/2),n(1-2*o),r(c-s/2)-r(c+s/2)));let u=t.getImageData(0,0,128,128).data,d=[0,0,0],f=0;for(let e=0;e<u.length;e+=4)if(u[e+3]>0){for(let t=0;t<3;t++)d[t]+=u[e+t];f++}let p=d.map(e=>Math.round(e/Math.max(f,1))),m=new Uint8Array(u.length);for(let e=0;e<128;e++){let t=e*128*4,n=(127-e)*128*4;for(let e=0;e<512;e+=4){let r=u[t+e+3];for(let i=0;i<3;i++)m[n+e+i]=r>0?u[t+e+i]:p[i];m[n+e+3]=r}}let h=new _n(m,128,128);return h.wrapS=h.wrapT=ot,h.colorSpace=Tt,h.anisotropy=i,h.magFilter=rn,h.minFilter=jt,h.generateMipmaps=!0,h.needsUpdate=!0,h})(),b=new br,x=new br,S=new br,C={wall:b,wallFoot:S,roof:x},T=H(Sl),E=H(Cl),D=(e,...[t,n,r,i,a,o,s,c])=>e.push(t,a,n,r,s,i,r,c,i,t,a,n,r,c,i,t,o,n),O=(e,t,n,...r)=>{let[i,a,o]=r,s=a[0]-i[0],c=a[1]-i[1],l=a[2]-i[2],u=o[0]-i[0],d=o[1]-i[1],f=o[2]-i[2],p=(c*f-l*d)*n[0]+(l*u-s*f)*n[1]+(s*d-c*u)*n[2];for(let n of p>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2])e(r[n][0],r[n][1],r[n][2],t)},k=[0,1,0],A=[0,-1,0],j=(e,t,n,r,i,a,o)=>{let s=a/2,c=[[t-s,n-s],[t-s,n+s],[t+s,n+s],[t+s,n-s]],l=[];for(let e=0;e<4;e++){let t=c[e],n=c[(e+1)%4];D(l,t[0],t[1],n[0],n[1],r,i,r,i)}l.push(t-s,i,n-s,t+s,i,n+s,t+s,i,n-s,t-s,i,n-s,t-s,i,n+s,t+s,i,n+s);for(let t=0;t<l.length;t+=3)e(l[t],l[t+1],l[t+2],o)},ee=({building:e},n)=>{let{wall:r,roof:i}=t[n];return b.set(e.colour||r).convertSRGBToLinear(),x.set(i).convertSRGBToLinear(),g(e.p)?null:(S.copy(b).multiplyScalar(o?1:.62),C)},M=e=>Oc(e)&&!g(e.building.p),te=e=>e.building.g&&M(e)?Ol:0,ne=({building:e,area:t})=>c&&!e.k&&t<=450&&!g(e.p),re=e=>{let t=e.length,n=Array(t).fill(0),r=e.map((n,r)=>{let i=e[(r+1)%t],a=Math.hypot(i.x-n.x,i.z-n.z);return a<.001?null:{ux:(i.x-n.x)/a,uz:(i.z-n.z)/a,len:a}}),i=(e,t)=>e.ux*t.ux+e.uz*t.uz>.999,a=e=>{for(let n=1;n<t;n++){let i=r[(e-n+t)%t];if(i)return i}return null},o=Math.max(0,r.findIndex((e,t)=>{let n=a(t);return e&&n&&!i(e,n)})),s=0,c=null;for(let e=0;e<t;e++){let a=(o+e)%t,l=r[a];l&&(n[a]=c&&i(l,c)?s:0,s=n[a]+l.len/pl,c=l)}return n},N=({bp:e,bu:t},n,r,i,a,o,s,c,l,u)=>{let d=s+o/pl;D(e,n.x+i*.02,n.z+a*.02,r.x+i*.02,r.z+a*.02,c,l,c,u),t.push(s,0,d,0,d,1,s,0,d,1,s,1)},ie=(e,{ring:t,yAt:n,base:r,winding:i})=>{let a=re(t);for(let o=0;o<t.length;o++){let s=t[o],c=t[(o+1)%t.length],l=Math.hypot(c.x-s.x,c.z-s.z);l<.001||N(e,s,c,i*(c.z-s.z)/l,-i*(c.x-s.x)/l,l,a[o],r,n(s),n(c))}},ae=(e,t,n,r,i,a,o)=>{if(!M(e)){ne(e)&&ie(n,e);return}let{building:s,area:c,ring:g,yAt:v,roofY:y,base:S,top:C,hi:w,winding:ee}=e,te=g.length,{yb:ae,yt:oe,rows:se}=Us(w,C),ce=i?d:void 0,le=i?f:void 0,ue=0,de=(e,t)=>{let n=Math.hypot(t.x-e.x,t.z-e.z)||1;return[ee*(t.z-e.z)/n,-ee*(t.x-e.x)/n]},fe=ne(e)?re(g):null,pe=p&&!h?.has(o)&&!m.some(e=>Go(s.p,e.x,e.z))?wc(e,p(s.p),a):null,me=h?.get(o),he=pe&&Tc(e,pe);for(let i=0;i<te;i++){let o=g[i],d=g[(i+1)%te],f=d.x-o.x,p=d.z-o.z,m=Math.hypot(f,p);if(m<.001)continue;let h=m<.4,C=f/m,j=p/m,M=ee*j,ne=-ee*C,re=de(g[(i+te-1)%te],o),ie=de(d,g[(i+2)%te]),ge=(e,t,n)=>-n/Math.max(.3,1+M*e[0]+ne*e[1])*(e[0]*C+e[1]*j)*t,_e=(e,t=!0)=>{let n=t?ge(re,1,e):0,r=t?ge(ie,-1,e):0;return[o.x+M*e-C*n,o.z+ne*e-j*n,d.x+M*e+C*r,d.z+ne*e+j*r]},ve=e=>m+ge(re,1,e)+ge(ie,-1,e)>0,ye=!!me&&[o,d].every(e=>{let t=e.x-me.ax,n=e.z-me.az,r=t*me.ux+n*me.uz;return Math.abs(t*me.nx+n*me.nz)<gl&&r>-.05&&r<me.len+gl}),be=Ys(m,c>450);if(be){let t=be.count,[i,a,s,c]=_e(cl,!1),d=i+C*be.start,f=a+j*be.start,p=s-C*be.start,m=c-j*be.start,h=+!!ye,g=ae+h*(oe-ae)/se;if(h<se&&(ee>0?D(n.wp,p,m,d,f,g,oe,g,oe):D(n.wp,d,f,p,m,g,oe,g,oe),n.wu.push(0,h,t,h,t,se,0,h,t,se,0,se)),ce||u||le){let n=be.tile,i=(oe-ae)/se,a=Math.atan2(M,ne);for(let s=0;s<t;s++)for(let t=0;t<se;t++){let c=be.start+(s+.5)*n,d=ae+(t+(Bs+zs/2)/sl)*i,f=ue++,p=e.centre,m=(1-2*ul)*n/ol;ye&&t===0||(t===0&&le?.add(o.x+C*c,o.z+j*c,M,ne,C,j,m,p,f),ce?.add(o.x+C*c+M*ll,d,o.z+j*c+ne*ll,C,j,m/2,(zs-2*ul)*i/sl/2,p,f,kc,!1,l?void 0:{halfW:dl*n/ol/2,halfH:dl*i/sl/2,up:(fl-zs/2)*i/sl}),u&&r.push(o.x+C*c+M*cl,d,o.z+j*c+ne*cl,a,n*1/ol,i*zs/sl))}}}let xe=v(o),Se=v(d),P=w+Xs,[Ce,we,Te,Ee]=_e(hl),De=[M,0,ne];if(fe){let e=s.g?ve(Dl)?Ol:0:.22;N(n,o,d,M,ne,m,fe[i],P,xe-e,Se-e)}O(t,E,De,[Ce,S,we],[Te,S,Ee],[Te,P,Ee],[Ce,P,we]),O(t,E,k,[o.x,P,o.z],[d.x,P,d.z],[Te,P,Ee],[Ce,P,we]);let F=pe?.wall===i?pe.along:null;if(F!==null){let e=(e,t,n)=>[o.x+C*e+M*t,n,o.z+j*e+ne*t],n=sc/2,r=1/2,i=uc/2,[s,,c]=e(F,yl,0),l=Math.min(_(s,c),P-bl)-xl;if(O(t,T,De,e(F-n,_l,P),e(F+n,_l,P),e(F+n,_l,P+cc+lc),e(F-n,_l,P+cc+lc)),O(t,wl[Math.floor(a*997)%wl.length],De,e(F-r,vl,P),e(F+r,vl,P),e(F+r,vl,P+cc),e(F-r,vl,P+cc)),O(t,E,k,e(F-i,hl,P),e(F+i,hl,P),e(F+i,yl,P),e(F-i,yl,P)),O(t,E,De,e(F-i,yl,l),e(F+i,yl,l),e(F+i,yl,P),e(F-i,yl,P)),O(t,E,[C,0,j],e(F+i,hl,l),e(F+i,yl,l),e(F+i,yl,P),e(F+i,hl,P)),O(t,E,[-C,0,-j],e(F-i,hl,l),e(F-i,yl,l),e(F-i,yl,P),e(F-i,hl,P)),he){let n=P+mc,r=pc/2,i=_l,a=n+hc[he.kind];if(O(t,T,A,e(F-r,i,n),e(F+r,i,n),e(F+r,1,n),e(F-r,1,n)),he.kind===fc.GABLE){let o=hc[fc.GABLE];O(t,x,[-C*o,r,-j*o],e(F-r,i,n),e(F,i,a),e(F,1,a),e(F-r,1,n)),O(t,x,[C*o,r,j*o],e(F+r,i,n),e(F,i,a),e(F,1,a),e(F+r,1,n)),O(t,T,De,e(F-r,1,n),e(F+r,1,n),e(F,1,a),e(F,1,a))}else{O(t,x,k,e(F-r,i,a),e(F+r,i,a),e(F+r,1,a),e(F-r,1,a)),O(t,T,De,e(F-r,1,n),e(F+r,1,n),e(F+r,1,a),e(F-r,1,a));for(let o of[-1,1])O(t,T,[o*C,0,o*j],e(F+o*r,i,n),e(F+o*r,1,n),e(F+o*r,1,a),e(F+o*r,i,a))}}}if(s.g&&ve(Dl)){let[e,n,r,i]=_e(Dl),a=Math.min(xe,y({x:e,z:n})),s=Math.min(Se,y({x:r,z:i}));O(t,x,k,[o.x,xe,o.z],[d.x,Se,d.z],[r,s,i],[e,a,n]),O(t,T,De,[e,a,n],[r,s,i],[r,s-Ol,i],[e,a-Ol,n]),O(t,T,A,[o.x,xe-Ol,o.z],[d.x,Se-Ol,d.z],[r,s-Ol,i],[e,a-Ol,n])}else if(s.g)O(t,b,De,[o.x,xe-Ol,o.z],[d.x,Se-Ol,d.z],[d.x,Se,d.z],[o.x,xe,o.z]);else{let[e,n,r,i]=_e(kl),a=-.22;O(t,T,De,[e,xe+a,n],[r,Se+a,i],[r,Se+.02,i],[e,xe+.02,n]),O(t,T,A,[o.x,xe+a,o.z],[d.x,Se+a,d.z],[r,Se+a,i],[e,xe+a,n]),O(t,T,k,[o.x,xe+.02,o.z],[d.x,Se+.02,d.z],[r,Se+.02,i],[e,xe+.02,n])}if(h)continue;let Oe=l?El:Tl,ke=_e(Oe);for(let[e,n,r]of[[o,g[(i+te-1)%te],1],[d,g[(i+2)%te],-1]]){let i=r>0?e.x-n.x:n.x-e.x,a=r>0?e.z-n.z:n.z-e.z,o=Math.hypot(i,a)||1;if(Math.abs((i*j-a*C)/o)<.3)continue;let c=Math.min(l?El:.18,m/2),u=ke[r>0?0:2],d=ke[r>0?1:3],f=e.x+C*c*r,p=e.z+j*c*r,h=v(e)-(s.g?Ol:.2);O(t,T,De,[u,P,d],[f+M*Oe,P,p+ne*Oe],[f+M*Oe,h,p+ne*Oe],[u,h,d]),O(t,T,[C*r,0,j*r],[f,P,p],[f+M*Oe,P,p+ne*Oe],[f+M*Oe,h,p+ne*Oe],[f,h,p])}}if(s.g){let[e,n,r,i]=s.g,a=e+(r-e)*.3,o=n+(i-n)*.3,c=v({x:a,z:o});Go(s.p,a,o)&&j(t,a,o,c-.6,c+.9,.6,_(a,o)*7%1<.5?H(`#8a3b2d`):H(`#d8d2c4`))}},oe=new s({name:Lc,vertexColors:!0,side:2}),se=new s({map:v,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),ce=(e,t,n)=>{let r=new cn;return r.setAttribute(`position`,new ht(e,3)),r.setAttribute(`uv`,new ht(t,2)),new w(r,n)},le=c?(()=>{let e=document.createElement(`canvas`);e.width=32,e.height=4;let t=e.getContext(`2d`);t.globalAlpha=ml,t.fillStyle=`#${Xt.toString(16).padStart(6,`0`)}`,t.fillRect(0,0,2,4);let n=new At(e);return n.colorSpace=Tt,n.wrapS=n.wrapT=ot,n.anisotropy=i,new y({map:n,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})})():null;return(t,i,a=!1)=>{let o={wp:[],wu:[],bp:[],bu:[]},s=[],c=[],l=new Ic({b:t},e,{material:oe,colours:ee,extra:(e,t,r)=>ae(e,t,o,s,a,n[r],r),wallDrop:te,indices:i}).meshes;for(let e of l)e.userData[qn]=!0,e.userData[Ft]=!0,e.userData[r]=!0,c.push(e);if(o.wp.length){let e=ce(o.wp,o.wu,se);e.geometry.computeVertexNormals(),e.receiveShadow=!0,e.renderOrder=-1,c.push(e)}if(le&&o.bp.length){let e=ce(o.bp,o.bu,le);e.renderOrder=-2,c.push(e)}return{objects:c,frames:s}}}var Ll=e=>({p:e.p.slice(),h:e.h,g:e.g?.slice(),colour:e.colour}),Rl=(e,t)=>e===t||!!e&&!!t&&e.length===t.length&&e.every((e,n)=>e===t[n]),zl=(e,t)=>e.h===t.h&&e.colour===t.colour&&Rl(e.p,t.p)&&Rl(e.g,t.g);function Bl(e){let{x0:t,x1:n,z0:r,z1:i}=qo(e.p);return jc((t+n)/2,(r+i)/2)}var Vl=e=>e.k?{wall:e.k===2?`#9c3a2c`:`#efece3`,roof:e.k===2?`#a8573f`:`#3f4447`}:null;function Hl(e){let{x0:t,x1:n,z0:r,z1:i}=qo(e.p);return Cc({centre:{x:(t+n)/2,z:(r+i)/2}})}var Ul=class{scene;paintByIndex;doorRollByIndex;chunkByIndex=[];meshesByChunk=new Map;framesByChunk=new Map;indicesByChunk=new Map;drawn;draw;windowFramesM;near=null;constructor(e,t,n,r,{rnd:i,pick:a,baseCount:o,...s}){this.scene=e,this.windowFramesM=s.windowFramesM??0,this.paintByIndex=t.map((e,t)=>Vl(e)??(t>=o?Fl(e,n[t]):{wall:a(Zo(e.p)>450?jl:Al),roof:i()<Pl?Ml:Nl})),this.doorRollByIndex=t.map(Hl),this.draw=Il(r,this.paintByIndex,this.doorRollByIndex,s),this.drawn=t.map(Ll),t.forEach((e,t)=>{this.join(t,Bl(e))});for(let e of this.indicesByChunk.keys())this.redraw(t,e,!0);s.litWindows?.finish(e),this.windowFramesM&&this.refillFrames()}get frames(){return this.near}update(e,t){let n=[],r=new Set;for(let t=e.length;t<this.drawn.length;t++){let e=this.indicesByChunk.get(this.chunkByIndex[t])??[];e.splice(e.indexOf(t),1),r.add(this.chunkByIndex[t])}this.drawn.length=Math.min(this.drawn.length,e.length),this.paintByIndex.length=this.doorRollByIndex.length=this.chunkByIndex.length=this.drawn.length,e.forEach((e,i)=>{let a=this.drawn[i];if(a&&zl(a,e))return;n.push(i),a?r.add(this.chunkByIndex[i]):(this.paintByIndex[i]=Vl(e)??Fl(e,t[i]),this.doorRollByIndex[i]=Hl(e));let o=Bl(e);this.chunkByIndex[i]!==o&&this.join(i,o),r.add(o),this.drawn[i]=Ll(e)});for(let t of r)this.redraw(e,t);return this.windowFramesM&&r.size&&this.refillFrames(),n}join(e,t){let n=this.chunkByIndex[e];if(n!==void 0){let t=this.indicesByChunk.get(n)??[];t.splice(t.indexOf(e),1)}let r=this.indicesByChunk.get(t)??[],i=r.findIndex(t=>t>e);r.splice(i<0?r.length:i,0,e),this.indicesByChunk.set(t,r),this.chunkByIndex[e]=t}redraw(e,t,n=!1){for(let e of this.meshesByChunk.get(t)??[])this.scene.remove(e),e.traverse(e=>e.geometry?.dispose());let r=this.indicesByChunk.get(t)??[];if(!r.length){this.meshesByChunk.delete(t),this.framesByChunk.delete(t);return}let{objects:i,frames:a}=this.draw(e,r,n);this.scene.add(...i),this.meshesByChunk.set(t,i),this.framesByChunk.set(t,a)}refillFrames(){let e=this.near?.filledAt;this.near&&(this.scene.remove(this.near.mesh),this.near.mesh.geometry.dispose(),this.near.mesh.dispose(),this.near.mesh.material.dispose());let t=[...this.framesByChunk.values()].flat();this.near=t.length?new al(this.scene,new Float32Array(t),{radiusM:this.windowFramesM}):null,e&&this.near?.update(e.x,e.z)}};new U(0,1,0),new St,new jr,new U,new U,new U,new en,new en,new rt,new rt,new St,new U,new U(0,1,0);var Wl={PLAYER:`player`,TRAFFIC:`traffic`,PEOPLE:`people`,CATS:`cats`,POLICE:`police`,PHYSICS:`physics`,CAR_MESHES:`car-meshes`,CROWD_MESHES:`crowd-meshes`,LIGHTS:`lights`,EFFECTS:`effects`,RAGDOLLS:`ragdolls`,AUDIO:`audio`,CAMERA:`camera`,HUD:`hud`,SCENE_WALK:`scene-walk`,RENDER:`render`,OTHER:`other`},Gl=Object.values(Wl);Object.fromEntries(Gl.map((e,t)=>[e,t]));var Kl=`paint_matt`,ql={metalness:0,roughness:1},Jl=`paintBase`,Yl=`paintLook`,Xl=`paint`,Zl=e=>e.userData[Xl],Ql=(e,t)=>{e.userData[Xl]=t},$l=e=>e.userData[Yl];function eu(e,t){e.userData[Jl]??={metalness:e.metalness,roughness:e.roughness,name:e.name};let n=e.userData[Jl],r=t===vr.METALLIC||t===vr.PEARL,i=t===vr.MATT,a=i?ql:r?ye:n;e.metalness=a.metalness,e.roughness=a.roughness,e.name=i?Kl:n.name,he(e,t===vr.METALLIC),Tn(e,t===vr.PEARL),e.userData[Yl]=t}function tu(e,t,n){let r=t.name===Kl;if(e.has(t)&&r===(n===vr.MATT))return t;let i=t.clone();return e.delete(t)&&t.dispose(),e.add(i),i}var nu=[9,45,132,255],ru=32,iu=[[.125,nu[0]],[.375,nu[1]],[.625,nu[2]],[1-.5/ru,nu[3]]],au={paint:nu,matt:[60,95,135,185],rubber:[9,26,52,82],metal:[30,200,70,255],glass:[12,28,50,165],lamp:[110,130,150,180],house:[9,32,72,125,185,255],ground:Array.from({length:ru},(e,t)=>{let n=(t+.5)/ru;if(n<=iu[0][0])return iu[0][1];let r=iu.findIndex(([e])=>e>=n),[i,a]=iu[r-1],[o,s]=iu[r];return Math.round(a+(n-i)/(o-i)*(s-a))})},ou=1.22,su=.4,cu=.67,lu=20,uu=`inkSmall`,du=new U,fu=e=>(e instanceof s||e instanceof Me||e instanceof A)&&(e.onBeforeCompile===xr.prototype.onBeforeCompile||Vn(e)||Wt(e)),pu=e=>!e.transparent&&!e.alphaTest,mu=e=>Array.isArray(e)?e.every(pu):pu(e),hu=e=>e.transparent;function gu(e){let t=e.name.toLowerCase();return t===`ground relief`?`ground`:t===`house shells`?`house`:/glass|glazing|window/.test(t)?`glass`:/lamp|lens|beam|indicator|reflector/.test(t)?`lamp`:/rubber|tire|tyre|weatherstrip/.test(t)?`rubber`:t===`paint_matt`?`matt`:/chrome|alloy/.test(t)||e instanceof A&&e.metalness>=.5?`metal`:`paint`}function _u(e=nu){let t=new _n(Uint8Array.from(e),e.length,1,Ar);return t.minFilter=qe,t.magFilter=qe,t.needsUpdate=!0,t}var vu=class{renderer;gradients=new Map;toons=new WeakMap;toonArrays=new WeakMap;inkGeometries=new WeakMap;footlessInkGeometries=new WeakMap;sharedInk=new Map;inkChecked=new WeakSet;inkNearM;inkOn=!0;eye=new U;inkMaterial;pullInk=e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>\nmvPosition.xyz *= ${.999.toFixed(6)};\ngl_Position = projectionMatrix * mvPosition;`)};swapped=[];originals=[];lights=[];intensities=[];makeScreenInk;lap;screenInk=null;screenInkCamera=null;screenInkFailed=!1;drawsScreenInk=!1;inkKinds=new WeakMap;unbakeableInk=new WeakSet;drawnWithoutEdges=new WeakSet;markForScreenInk(e,t){if(!this.drawsScreenInk)return;let n=e.material;if(!n)return;let r=Array.isArray(n)?n.some(hu):hu(n);e.userData[rr]=+!r;let i=Qn.NONE;if(t&&e instanceof w&&mu(e.material)){let t=this.inkKinds.get(e);t===void 0?(i=this.isSmall(e)?Qn.SMALL:Qn.ANY_DISTANCE,this.inkKinds.set(e,i)):i=t}let a=e instanceof w&&e.geometry.hasAttribute(`inkEdge`),o=e.userData.inkPassKind===Qn.NONE&&i!==Qn.NONE&&a&&this.drawnWithoutEdges.has(e);if(i===Qn.NONE&&e instanceof w&&!a&&this.drawnWithoutEdges.add(e),e.userData[fn]=i,o)this.rebuildShaders(e.material),this.drawnWithoutEdges.delete(e);else if(i!==Qn.NONE){let{geometry:t,material:n}=e;if(a||this.unbakeableInk.has(t))return;if(!js(t,34,{noFeet:!!e.userData.toonInkNoFeet})){this.unbakeableInk.add(t);return}this.rebuildShaders(n),this.drawnWithoutEdges.delete(e)}}rebuildShaders(e){for(let t of Array.isArray(e)?e:[e]){t.needsUpdate=!0;let e=this.toons.get(t);e&&(e.needsUpdate=!0)}}isSmall(e){return e.geometry.boundingSphere||e.geometry.computeBoundingSphere(),e.updateWorldMatrix(!0,!1),!e.userData.toonInkAnyDistance&&(e.geometry.boundingSphere?.radius??0)*e.matrixWorld.getMaxScaleOnAxis()<lu}addInk(e){if(!mu(e.material))return;let t=!!e.userData[Ft],n=t?this.footlessInkGeometries:this.inkGeometries,r=this.isSmall(e),i=e.userData[In],a=typeof i==`string`?this.sharedInk.get(i):n.get(e.geometry);a||(a=As(e.geometry,34,{noFeet:t}),a.computeBoundingSphere(),typeof i==`string`?this.sharedInk.set(i,a):(n.set(e.geometry,a),this.disposeWith(n,e.geometry,a)));let o=new ln(a,this.inkMaterial);o.renderOrder=10,o.raycast=()=>{},r&&(o.userData[uu]=!0),e.add(o),o.updateWorldMatrix(!1,!1)}visit(e,t){if(!e.visible&&!e.userData[uu])return;let n=t||!!e.userData.toonInk;this.swapIn(e,n);let{children:r}=e;for(let e=0;e<r.length;e++)this.visit(r[e],n)}swapIn(e,t){if(e.userData[uu]){if(!this.inkOn)return;let t=e.geometry.boundingSphere,n=0;t?(du.copy(t.center).applyMatrix4(e.matrixWorld),n=t.radius*e.matrixWorld.getMaxScaleOnAxis()):du.setFromMatrixPosition(e.matrixWorld),e.visible=du.distanceTo(this.eye)-n<this.inkNearM+(e.visible?5:0);return}if(this.makeScreenInk?this.markForScreenInk(e,t):this.inkOn&&t&&e instanceof w&&!(e instanceof pn)&&!(e instanceof Pt)&&!this.inkChecked.has(e)&&(this.inkChecked.add(e),this.addInk(e)),e instanceof n?this.scaleLight(e,su):e instanceof Ee&&this.scaleLight(e,ou),!(e instanceof w))return;let r=e.material,i=this.toonFor(r);i!==r&&(this.swapped.push(e),this.originals.push(r),e.material=i)}constructor(e,{coarse:t=!1,screenInk:n,lap:r}={}){this.renderer=e,this.makeScreenInk=n??null,this.lap=r??null,this.inkMaterial=new zn({color:H(Xt),transparent:!0,opacity:cu,depthWrite:!1}),this.inkMaterial.onBeforeCompile=this.pullInk,this.inkNearM=t?40:60}set ink(e){this.inkOn=e,this.inkMaterial.visible=e}render(e,t){let n=e.matrixWorldAutoUpdate;n&&e.updateMatrixWorld(),t.updateWorldMatrix(!0,!1),this.eye.setFromMatrixPosition(t.matrixWorld);try{e.matrixWorldAutoUpdate=!1;let n=this.inkOn?this.screenInkFor(e,t):null;this.drawsScreenInk=n!==null,this.visit(e,!1),this.lap?.(Wl.SCENE_WALK),n&&this.drewScreenInk(n)||this.renderer.render(e,t),this.lap?.(Wl.RENDER)}finally{e.matrixWorldAutoUpdate=n;for(let e=0;e<this.swapped.length;e++)this.swapped[e].material=this.originals[e];for(let e=0;e<this.lights.length;e++)this.lights[e].intensity=this.intensities[e];this.swapped.length=0,this.originals.length=0,this.lights.length=0,this.intensities.length=0,this.lap?.(Wl.SCENE_WALK)}}screenInkFor(e,t){if(!this.makeScreenInk||this.screenInkFailed||!(t instanceof gt))return null;if(this.screenInk&&this.screenInkCamera!==t){try{this.screenInk.dispose()}catch(e){return this.giveUpScreenInk(e),null}this.screenInk=null}if(!this.screenInk){try{this.screenInk=this.makeScreenInk(e,t)}catch(e){return this.giveUpScreenInk(e),null}this.screenInkCamera=t}return this.screenInk}drewScreenInk(e){try{return e.render(),!0}catch(e){return this.giveUpScreenInk(e),!1}}giveUpScreenInk(e){console.warn(`Ink pass failed: the world is drawn without ink`,e),this.screenInkFailed=!0;try{this.screenInk?.dispose()}catch{}this.screenInk=null,this.screenInkCamera=null}disposeWith(e,t,n){let r=()=>{t.removeEventListener(`dispose`,r),e.delete(t),n.dispose()};t.addEventListener(`dispose`,r)}scaleLight(e,t){this.lights.push(e),this.intensities.push(e.intensity),e.intensity*=t}toonFor(e){if(!Array.isArray(e))return this.toonForOne(e);let t=this.toonArrays.get(e);if(!t)t=e.map(e=>this.toonForOne(e)),this.toonArrays.set(e,t);else for(let n=0;n<e.length;n++)t[n]=this.toonForOne(e[n]);return t}toonForOne(e){if(!fu(e))return e;let t=this.toons.get(e);return t||(t=this.createToon(e),this.toons.set(e,t)),t.color.copy(e.color),t.emissive.copy(e.emissive),t.emissiveIntensity=e.emissiveIntensity,t.opacity=e.opacity,t.visible=e.visible,he(t,Vn(e)),Tn(t,Wt(e)),t}gradientFor(e){let t=this.gradients.get(e);return t||(t=_u(au[e]),e===`ground`&&(t.minFilter=t.magFilter=rn),this.gradients.set(e,t)),t}createToon(e){let t=gu(e),n=new pe({name:e.name,gradientMap:this.gradientFor(t),map:e.map,alphaMap:e.alphaMap,normalMap:e.normalMap,emissiveMap:e.emissiveMap,vertexColors:e.vertexColors,side:e.side,forceSinglePass:e.forceSinglePass,transparent:e.transparent,alphaTest:e.alphaTest,depthWrite:e.depthWrite,depthTest:e.depthTest,polygonOffset:e.polygonOffset,polygonOffsetFactor:e.polygonOffsetFactor,polygonOffsetUnits:e.polygonOffsetUnits,fog:e.fog,clippingPlanes:e.clippingPlanes,clipIntersection:e.clipIntersection,clipShadows:e.clipShadows});return n.flatShading=e.flatShading,t===`ground`&&n.normalScale.copy(e.normalScale),e.addEventListener(`dispose`,()=>n.dispose()),n}};ms.gateHalf+.6,new s({vertexColors:!0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),new y({colorWrite:!1,depthWrite:!1,shadowSide:0});function yu(){return xu().group}var bu=[[.6,.45,.02,0,0,0,`#9aa0a3`],[.6,.04,.024,0,-.2,0,`#8a4f2e`]];function xu(){let e=i(cs),{hipY:t}=cs.body,n=new V,r=new w(lt(`skroten-sheet`,()=>l(bu)),ee),a=i(us),o=a.body,s=a.arms,c=i(ls).body;for(let e of[o,c,...s])js(e.geometry,34);n.position.y=t,e.body.position.y=-t,n.add(e.body,o,c,...s);for(let e of[o,c])e.position.y=-t,e.visible=!1;for(let e of s)e.position.y-=t,e.visible=!1;return e.root.add(n,r),r.visible=!1,r.castShadow=!0,r.userData[qn]=!0,{group:Su(e.root),walker:e,hips:n,walking:o,arms:s,working:c,sheet:r}}function Su(e){let t=new V,n=e;return n.rotation.y=Math.PI,t.add(n),We(t,Or.personBlobM,Or.personBlobM),t}new St,new jr(0,0,0,`YXZ`),new U,{LOW:`low`,HIGH:`high`}.HIGH,120 .toFixed(1),.9878.toFixed(4),.8.toFixed(2),6e-4.toFixed(5),.3.toFixed(2),(.3/120).toFixed(5),.011.toFixed(4),Math.cos(.0165).toFixed(6),.88.toFixed(2),(0,String.raw)`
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
}`;var Cu=2048,wu=new U(-.55,.75,.37).normalize(),Tu=2,Eu=1.5;function Du(e,t){return Math.min(t||1,e?Eu:Tu)}function Ou(e,t){e.setPixelRatio(t),e.shadowMap.enabled=!0,e.shadowMap.type=1,e.outputColorSpace=Tt,e.toneMapping=4,e.toneMappingExposure=1}function ku(e){let t=new n(16777215,H(10134922),.62*Jt),r=new Ee(H(16774365),.95*Jt);return r.castShadow=!0,r.shadow.mapSize.set(Cu,Cu),Object.assign(r.shadow.camera,{left:-e,right:e,top:e,bottom:-e}),r.shadow.bias=-6e-4,r.shadow.normalBias=e/Cu,r.shadow.radius=1.25,{hemi:t,sun:r}}var Au=`boltOn`,K={PAINT:`paint`,PLASTIC:`plastic`,CHROME:`chrome`,LENS:`lens`},ju={[K.PAINT]:`body_kit_paint`,[K.PLASTIC]:`kit_plastic`,[K.CHROME]:`kit_chrome`,[K.LENS]:`kit_lens`},Mu=13619926,Nu,Pu=()=>Nu??={[K.PLASTIC]:new A({color:H(1776671),roughness:.6,name:ju.plastic}),[K.CHROME]:new A({color:H(15791095),metalness:.35,roughness:.1,name:ju.chrome}),[K.LENS]:new A({color:H(15985872),roughness:.2,name:ju.lens})},Fu=new Map;function Iu(e,t,n){let r=Fu.get(e);if(!r){let{seat:i,shapes:a,lampGroup:o}=t(n);r={seat:i,lampGroup:o,geometries:{},refs:0};for(let e of Object.values(K)){let t=a[e];if(!t?.length)continue;let n=t.map(e=>{let t=e.index?e.toNonIndexed():e;return t.deleteAttribute(`uv`),t}),i=Ce(n);js(i,34);for(let e of[...t,...n])e.dispose();r.geometries[e]=i}Fu.set(e,r)}return r.refs++,r}function Lu(e){let t=Fu.get(e);if(!(!t||--t.refs>0)){for(let e of Object.values(t.geometries))e.dispose();Fu.delete(e)}}var Ru=new rt,zu=new rt;function Bu(e,t){e.traverse(e=>{e instanceof w&&!e.userData.boltOn&&mn(e.name)&&!Array.isArray(e.material)&&e.material instanceof A&&t.copy(e.material.color)})}var Vu=0;function Hu(e){let t=Vu++,n=new WeakMap,r=e=>{let t=n.get(e.root);if(!t)return;n.delete(e.root);for(let e of t.unlamp)e();t.group.removeFromParent();let r=t.group.getObjectByName(ju[K.PAINT]),i=r instanceof w?[r.material].flat():[];for(let n of new Set([t.paint,...i]))(e.materials.delete(n)||n===t.paint)&&n.dispose();Lu(t.key)};return{apply(i,a){if(n.get(i.root)?.id===(a??void 0))return;r(i);let o=a?e[a]:void 0,{kit:s,body:c}=i;if(!o||!s||!c)return;let l=`${t}:${i.modelId}:${a}`,u=Iu(l,o,s),d=new A({roughness:.4,name:ju.paint}),f=new V,p=[];d.color.copy(H(Mu)),Bu(c,d.color),i.materials.add(d);let m={...Pu(),[K.PAINT]:d};for(let e of Object.values(K)){let t=u.geometries[e];if(!t)continue;let n=new w(t,m[e]);n.name=ju[e],n.userData[Au]=!0,i.shade(n),f.add(n),e===K.LENS&&u.lampGroup&&p.push(i.lamp(n,u.lampGroup))}c.updateMatrix(),Ru.copy(c.matrix).invert().multiply(zu.makeTranslation(u.seat.x,u.seat.y,u.seat.z)).multiply(zu.makeRotationX(u.seat.rotX)).decompose(f.position,f.quaternion,f.scale),f.name=`bolt_on_${a}`,c.add(f),n.set(i.root,{id:a,key:l,group:f,paint:d,unlamp:p})}}}var Uu=class extends cn{constructor(e=new w,t=new U,n=new jr,r=new U(1,1,1)){super();let i=[],a=[],o=[],s=new U,c=new _r().getNormalMatrix(e.matrixWorld),l=new rt;l.makeRotationFromEuler(n),l.setPosition(t);let u=new rt;u.copy(l).invert(),d(),this.setAttribute(`position`,new ht(i,3)),this.setAttribute(`uv`,new ht(o,2)),a.length>0&&this.setAttribute(`normal`,new ht(a,3));function d(){let t=[],n=new U,c=new U,u=e.geometry,d=u.attributes.position,m=u.attributes.normal;if(u.index!==null){let e=u.index;for(let r=0;r<e.count;r++)n.fromBufferAttribute(d,e.getX(r)),m?(c.fromBufferAttribute(m,e.getX(r)),f(t,n,c)):f(t,n)}else{if(d===void 0)return;for(let e=0;e<d.count;e++)n.fromBufferAttribute(d,e),m?(c.fromBufferAttribute(m,e),f(t,n,c)):f(t,n)}t=p(t,s.set(1,0,0)),t=p(t,s.set(-1,0,0)),t=p(t,s.set(0,1,0)),t=p(t,s.set(0,-1,0)),t=p(t,s.set(0,0,1)),t=p(t,s.set(0,0,-1));for(let e=0;e<t.length;e++){let n=t[e];o.push(.5+n.position.x/r.x,.5+n.position.y/r.y),n.position.applyMatrix4(l),i.push(n.position.x,n.position.y,n.position.z),n.normal!==null&&a.push(n.normal.x,n.normal.y,n.normal.z)}}function f(t,n,r=null){n.applyMatrix4(e.matrixWorld),n.applyMatrix4(u),r?(r.applyNormalMatrix(c),t.push(new Wu(n.clone(),r.clone()))):t.push(new Wu(n.clone()))}function p(e,t){let n=[],i=.5*Math.abs(r.dot(t));for(let r=0;r<e.length;r+=3){let a=0,o,s,c,l,u=e[r+0].position.dot(t)-i,d=e[r+1].position.dot(t)-i,f=e[r+2].position.dot(t)-i,p=u>0,h=d>0,g=f>0;switch(a=+!!p+ +!!h+ +!!g,a){case 0:n.push(e[r]),n.push(e[r+1]),n.push(e[r+2]);break;case 1:if(p&&(o=e[r+1],s=e[r+2],c=m(e[r],o,t,i),l=m(e[r],s,t,i)),h){o=e[r],s=e[r+2],c=m(e[r+1],o,t,i),l=m(e[r+1],s,t,i),n.push(c),n.push(s.clone()),n.push(o.clone()),n.push(s.clone()),n.push(c.clone()),n.push(l);break}g&&(o=e[r],s=e[r+1],c=m(e[r+2],o,t,i),l=m(e[r+2],s,t,i)),n.push(o.clone()),n.push(s.clone()),n.push(c),n.push(l),n.push(c.clone()),n.push(s.clone());break;case 2:p||(o=e[r].clone(),s=m(o,e[r+1],t,i),c=m(o,e[r+2],t,i),n.push(o),n.push(s),n.push(c)),h||(o=e[r+1].clone(),s=m(o,e[r+2],t,i),c=m(o,e[r],t,i),n.push(o),n.push(s),n.push(c)),g||(o=e[r+2].clone(),s=m(o,e[r],t,i),c=m(o,e[r+1],t,i),n.push(o),n.push(s),n.push(c))}}return n}function m(e,t,n,r){let i=e.position.dot(n)-r,a=i/(i-(t.position.dot(n)-r)),o=new U(e.position.x+a*(t.position.x-e.position.x),e.position.y+a*(t.position.y-e.position.y),e.position.z+a*(t.position.z-e.position.z)),s=null;return e.normal!==null&&t.normal!==null&&(s=new U(e.normal.x+a*(t.normal.x-e.normal.x),e.normal.y+a*(t.normal.y-e.normal.y),e.normal.z+a*(t.normal.z-e.normal.z))),new Wu(o,s)}}},Wu=class{constructor(e,t=null){this.position=e,this.normal=t}clone(){let e=this.position.clone(),t=this.normal===null?null:this.normal.clone();return new this.constructor(e,t)}},Gu=`decal`,Ku=new w,qu=.45,Ju=.25,Yu=new U(0,1,-.5).normalize(),Xu=.7,Zu=.04,Qu=.001,$u=.1,ed=new U(0,1,0),td=new U(1,0,0),nd=.006,rd=.62,id=.45,ad=.85,od=.02,sd=5,cd=.1,ld=.6,ud=.62;function dd(e,t,n,r=null,i=null,a){let o=pd(n);return o?fd(hd(e,t,o,r?.box??null,i,a),n,r):[]}function fd(e,t,n){let r=[];for(let i of e){let e=[];for(let r of t){Ku.geometry=r.geometry,Ku.matrixWorld.copy(r.toFrame);let t=xd(new Uu(Ku,i.pos,i.rot,i.size),i.facing,i.facingMin??qu,n,i.lift??nd);t&&e.push(t)}if(!e.length)continue;let a=e.length===1?e[0]:Ce(e);if(e.length>1)for(let t of e)t.dispose();if(!a)continue;let o=new w(a,Kd(i.tex));o.name=Gu,o.receiveShadow=!0,i.order&&(o.renderOrder=i.order),r.push(o)}return r}function pd(e){let t=new en,n=new en;for(let r of e)r.geometry.boundingBox??r.geometry.computeBoundingBox(),t.union(n.copy(r.geometry.boundingBox).applyMatrix4(r.toFrame));return t.isEmpty()?null:t}function md(e){for(let t of e)t.removeFromParent(),t.geometry.dispose()}function hd(e,t,n,r,i,a){let{min:o,max:s}=n,c=s.z-o.z,l=s.x-o.x,u=s.y-o.y,d=(e,t,r,i,a,o)=>gd(n,e,t,r,i,a,o),f=(e,t,r,i)=>_d(n,e,t,r,i);if(e===T.FLAMES){let e=o.z-Zu*c,t=.42*c,n=o.y+.32*u,r=.44*u,i=.34*c;return[d(1,e+t/2,t,n,r,Yd().flamesNoseRight),d(-1,e+t/2,t,n,r,Yd().flames),{...f(e+i/2,i,.85*l,Yd().flamesBonnet),facing:Yu,facingMin:Xu}]}if(e===T.STRIPES)return[f((o.z+s.z)/2,1.02*c,ld,sf(t))];let p=o.z+(a?.at??id)*c,m=r&&i?.(p,r.min.y),h=m&&m.high-m.low>=cd?m:null,g=h?Math.min(rd,ad*(h.high-h.low)):rd,_=h?Math.min((h.low+h.high)/2+(a?.lift??0),h.high-g/2):o.y+.3*u;return[d(1,p,g,_,g,Yd().rallyNumber),d(-1,p,g,_,g,Yd().rallyNumber)]}function gd(e,t,n,r,i,a,o){let s=e.max.x-e.min.x;return{pos:new U((e.min.x+e.max.x)/2+t*s/2,i,n),rot:new jr(0,t*Math.PI/2,0),size:new U(r,a,s),facing:new U(t,0,0),tex:o}}function _d(e,t,n,r,i){return{pos:new U((e.min.x+e.max.x)/2,e.max.y,t),rot:new jr(-Math.PI/2,0,0),size:new U(r,n,1.2*(e.max.y-e.min.y)),facing:new U(0,1,0),tex:i}}function vd(e,t,n){let r=n.clone().invert(),i=new rt,a=new U,o=[],s=[],c=(e,t)=>{let n=e.geometry.getAttribute(`position`),c=e.geometry.getIndex(),l=c?c.count:n.count;i.multiplyMatrices(r,e.matrixWorld);for(let e=0;e<l;e++)a.fromBufferAttribute(n,c?c.getX(e):e).applyMatrix4(i),o.push(a.x,a.y,a.z),e%3==0&&s.push(t)};for(let t of e)c(t,!0);if(!o.length)return null;let l=new en().setFromArray(o);for(let e of t)c(e,!1);let u=new Map,d=new de,f=new U,p=new U,m=new U,h=new U;return{box:l,covers:(e,t)=>{if(!d.set(e,t).intersectsBox(l))return!1;let n=`${t.x},${t.y},${t.z}`,r=u.get(n);r||(r=yd(o,t),u.set(n,r));let i=Qu,a=!1;for(let n of r.cellAt(e)){if(f.fromArray(o,n*9),p.fromArray(o,n*9+3),m.fromArray(o,n*9+6),!d.intersectTriangle(f,p,m,!1,h))continue;let r=h.sub(e).dot(t);r>i&&(i=r,a=s[n])}return a}}}function yd(e,t){let n=new U().crossVectors(t,Math.abs(t.y)<.9?ed:td).normalize(),r=new U().crossVectors(t,n),i=new U,a=new Map,o=e=>Math.floor(e/$u);for(let t=0;t*9<e.length;t++){let s=1/0,c=-1/0,l=1/0,u=-1/0;for(let a=0;a<3;a++){i.fromArray(e,t*9+a*3);let o=i.dot(n),d=i.dot(r);s=Math.min(s,o),c=Math.max(c,o),l=Math.min(l,d),u=Math.max(u,d)}for(let e=o(s);e<=o(c);e++)for(let n=o(l);n<=o(u);n++){let r=`${e},${n}`,i=a.get(r);i?i.push(t):a.set(r,[t])}}let s=[];return{cellAt:e=>a.get(`${o(e.dot(n))},${o(e.dot(r))}`)??s}}function bd(e,t,n){let r=new Te,i=new U,a=new U;return(o,s)=>{let c=null,l=null;for(let u=s-od;u>0;u-=od){i.set(sd,u,o).applyMatrix4(n),r.set(i,a.set(-1,0,0).transformDirection(n));let s=r.intersectObjects(e,!1)[0];if(s&&t.has(s.object)){let e=!!l&&l.low-u<=.07+1e-6;l=l&&e?{low:u,high:l.high}:{low:u,high:u},(!c||l.high-l.low>c.high-c.low)&&(c=l)}}return c&&c.high>c.low?c:null}}function xd(e,t,n,r,i){let a=e.getAttribute(`position`),o=e.getAttribute(`normal`),s=e.getAttribute(`uv`);if(!a?.count||!o)return e.dispose(),null;let c=e=>{let r=o.getX(e),i=o.getY(e),a=o.getZ(e),s=(r*t.x+i*t.y+a*t.z)/(Math.hypot(r,i,a)||1);return Math.min(1,Math.max(0,(s-(n-Ju))/Ju))},l=[];for(let e=0;e+2<a.count;e+=3)Math.max(c(e),c(e+1),c(e+2))>0&&!(r&&Cd(a,e,r,t))&&l.push(e,e+1,e+2);if(!l.length)return e.dispose(),null;let u=(e,t,n=0)=>{let r=new Float32Array(l.length*t);return l.forEach((i,a)=>{for(let s=0;s<t;s++)r[a*t+s]=e.getComponent(i,s)+n*o.getComponent(i,s)}),new On(r,t)},d=new Float32Array(l.length*4).fill(1);l.forEach((e,t)=>{d[t*4+3]=c(e)});let f=new cn;return f.setAttribute(`position`,u(a,3,i)),f.setAttribute(`normal`,u(o,3)),s&&f.setAttribute(`uv`,u(s,2)),f.setAttribute(`color`,new On(d,4)),e.dispose(),f}var Sd=new U;function Cd(e,t,n,r){return Sd.set((e.getX(t)+e.getX(t+1)+e.getX(t+2))/3,(e.getY(t)+e.getY(t+1)+e.getY(t+2))/3,(e.getZ(t)+e.getZ(t+1)+e.getZ(t+2))/3),n.covers(Sd,r)}var wd=.003,Td=-1,Ed=.009,Dd=1,Od=.38,kd=.02,Ad=.55,jd=.35;function Md(e,t,n=null){let r=pd(t);if(!r)return[];let{side:i,top:a}=zd(e),o=r.max.z-r.min.z,s=r.max.x-r.min.x,c=r.max.y-r.min.y,l=(r.min.z+r.max.z)/2,u=(r.min.y+r.max.y)/2,d=[gd(r,1,l,o,u,c,i),gd(r,-1,l,o,u,c,i),_d(r,l,o,s,a)];for(let e of d)e.lift=wd,e.order=Td;return fd(d,t,n)}function Nd(e,t,n=null){let r=pd(t);if(!r)return[];let i=Pd[e];if(!i)return[];let a=r.max.x-r.min.x,o=r.max.y-r.min.y,s=i.share===void 0?i.widthM:i.share*a,c=s/i.aspect,l=r.min.y+Od*o,u=n?n.box.min.y-kd-c/2:r.min.y+Ad*o,d=i.share===void 0?l:Math.max(u,r.min.y+c/2);return fd([{pos:new U((r.min.x+r.max.x)/2,d,r.max.z),rot:new jr(0,0,0),size:new U(s,c,.6),facing:new U(0,0,1),facingMin:jd,tex:Id(e,i),lift:Ed,order:Dd}],t,n)}var Pd={[an.ELK]:{text:Mt[an.ELK],widthM:.7,aspect:4.4,background:`#f2d21b`,ink:`#161616`},[an.VRIGSTAD]:{text:Mt[an.VRIGSTAD],widthM:.46,aspect:2.6,background:`#f6f3ea`,ink:`#b3121f`},[an.RAGGARE]:{text:Mt[an.RAGGARE],share:.8,aspect:4.5,ink:`#f6f3ea`,outline:`#161616`}},Fd=new Map;function Id(e,t){let n=Fd.get(e);if(!n){let r=1024,i=Math.round(r/t.aspect);n=qd(r,i,e=>{let n=i*.08;t.background&&(e.beginPath(),e.roundRect(n/2,n/2,r-n,i-n,i*.18),e.fillStyle=t.background,e.fill(),e.lineWidth=n,e.strokeStyle=`#161616`,e.stroke());let a=i*.62,o=e=>`900 ${e}px "Arial Black", Arial, sans-serif`;e.font=o(a);let s=r-4*n,c=e.measureText(t.text).width;c>s&&(a*=s/c),e.font=o(a),e.textAlign=`center`,e.textBaseline=`middle`,e.lineJoin=`round`,t.outline&&(e.lineWidth=a*.16,e.strokeStyle=t.outline,e.strokeText(t.text,r/2,i/2+a*.04)),e.fillStyle=t.ink,e.fillText(t.text,r/2,i/2+a*.04)}),Fd.set(e,n)}return n}function Ld(e){let t=e;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var Rd=new Map;function zd(e){let t=Rd.get(e);if(!t){let n=e===kn.RUST?Wd:Hd;t={side:qd(1024,320,e=>n(e,1024,320,1)),top:qd(512,1024,e=>n(e,512,1024,2))},Rd.set(e,t)}return t}var Bd=`#8a7d4b`,Vd=[`#4e5a2a`,`#5b4026`,`#2c3b22`];function Hd(e,t,n,r){let i=Ld(1e3+r);e.fillStyle=Bd,e.fillRect(0,0,t,n);let a=Math.min(t,n);for(let r of Vd){e.fillStyle=r;for(let r=0;r<16;r++){let r=i()*t,o=i()*n;for(let t=0;t<4;t++)e.beginPath(),e.ellipse(r+(i()-.5)*a*.2,o+(i()-.5)*a*.12,a*(.07+i()*.12),a*(.04+i()*.07),i()*Math.PI,0,Math.PI*2),e.fill()}}}var Ud=[`#7a3d1a`,`#a2531f`,`#5a2c14`,`#c27a37`];function Wd(e,t,n,r){let i=Ld(2e3+r),a=Math.min(t,n),o=t>n,s=(t,n,r)=>{for(let a=0;a<5;a++)e.globalAlpha=.35+i()*.45,e.fillStyle=Ud[Math.floor(i()*Ud.length)],e.beginPath(),e.ellipse(t+(i()-.5)*r,n+(i()-.5)*r*.6,r*(.4+i()*.6),r*(.25+i()*.4),i()*Math.PI,0,Math.PI*2),e.fill()};if(o)for(let e=0;e<70;e++)s(i()*t,n*(.78+i()*.22),a*(.04+i()*.07));for(let e=0;e<(o?22:34);e++)s(i()*t,i()*n*(o?.85:1),a*(.015+i()*.05));e.globalAlpha=1}var Gd=new Map;function Kd(e){let t=Gd.get(e);return t||(t=new A({map:e,vertexColors:!0,transparent:!0,alphaTest:.02,depthWrite:!1,roughness:.4}),Gd.set(e,t)),t}function qd(e,t,n){let r=document.createElement(`canvas`);r.width=e,r.height=t,n(r.getContext(`2d`));let i=new At(r);return i.colorSpace=Tt,i.anisotropy=4,i}var Jd=null,Yd=()=>Jd??=Xd();function Xd(){let e=qd(1024,280,e=>rf(e,1024,280,Zd)),t=e.clone();return t.repeat.x=-1,t.offset.x=1,t.needsUpdate=!0,{flames:e,flamesNoseRight:t,flamesBonnet:qd(512,1024,e=>{e.translate(512,0),e.rotate(Math.PI/2),rf(e,1024,512,Qd)}),rallyNumber:qd(256,256,e=>{e.beginPath(),e.arc(128,128,118,0,Math.PI*2),e.fillStyle=`#f6f3ea`,e.fill(),e.lineWidth=10,e.strokeStyle=`#161616`,e.stroke(),e.fillStyle=`#161616`,e.font=`900 132px "Arial Black", Arial, sans-serif`,e.textAlign=`center`,e.textBaseline=`middle`,e.fillText(`69`,128,136)})}}var Zd=[{y:.26,tipX:.95,tipY:.2,half:.14,bend:.12,phase:.4,waves:7.5},{y:.44,tipX:.7,tipY:.38,half:.15,bend:.2,phase:2.6,waves:7},{y:.6,tipX:.9,tipY:.58,half:.15,bend:.2,phase:4.6,waves:7.5},{y:.76,tipX:.6,tipY:.78,half:.12,bend:.1,phase:1.5,waves:7}],Qd=[{y:.12,tipX:.78,tipY:.08,half:.09,bend:.06,phase:3},{y:.3,tipX:.98,tipY:.24,half:.1,bend:.07,phase:.6},{y:.5,tipX:.72,tipY:.5,half:.1,bend:.08,phase:2},{y:.7,tipX:.98,tipY:.76,half:.1,bend:.07,phase:4.4},{y:.88,tipX:.78,tipY:.92,half:.09,bend:.06,phase:1.4}],$d=.16,ef=40;function tf(e,t,n,r,i){let a=$d*t,o=a+(e.tipX*t-a)*i,s=t=>{let r=t*t*(3-2*t);return[a*(1-t)*.4+o*t,(e.y+(e.tipY-e.y)*r)*n+Math.sin(e.phase+t*(e.waves??5.2))*e.bend*n*Math.sin(Math.PI*t)-t**4*.06*n]},c=[],l=[];for(let t=0;t<=ef;t++){let i=t/ef,[a,o]=s(i),[u,d]=s(Math.min(1,i+.01)),[f,p]=s(Math.max(0,i-.01)),m=u-f,h=d-p,g=Math.hypot(m,h)||1,_=e.half*n*r*(1-i)**.75*(1+.18*Math.sin(e.phase*2+i*9));c.push([a+h/g*_,o-m/g*_]),l.push([a-h/g*_,o+m/g*_])}return[...c,...l.reverse()]}function nf(e,t){e.moveTo(t[0][0],t[0][1]);for(let n=1;n<t.length-1;n++){let[r,i]=t[n],[a,o]=t[n+1];e.quadraticCurveTo(r,i,(r+a)/2,(i+o)/2)}let n=t.at(-1);e.lineTo(n[0],n[1])}function rf(e,t,n,r){let i=e.createLinearGradient(0,0,t,0);i.addColorStop(0,`#fff3b0`),i.addColorStop(.3,`#ffd21f`),i.addColorStop(.65,`#ff7a12`),i.addColorStop(1,`#d4231a`);let a=e.createLinearGradient(0,0,t,0);a.addColorStop(0,`#fffbe6`),a.addColorStop(.5,`#ffe45c`),a.addColorStop(1,`#ffb020`);let o=Math.min(...r.map(e=>e.y-e.half))*n,s=Math.max(...r.map(e=>e.y+e.half))*n,c=$d*t,l=()=>{e.beginPath(),e.rect(0,o,c,s-o);for(let i of r)nf(e,tf(i,t,n,1,1))};e.lineJoin=`round`,l(),e.lineWidth=.05*n,e.strokeStyle=`#7a1208`,e.stroke(),l(),e.fillStyle=i,e.fill(`nonzero`),e.beginPath();for(let i of r)nf(e,tf(i,t,n,.42,.72));e.fillStyle=a,e.fill(`nonzero`)}function af(e){let t=Number.parseInt(e.slice(1),16);return(.2126*(t>>16)+.7152*(t>>8&255)+.0722*(t&255))/255>ud?`#1b1b1b`:`#f4f1e6`}var of=new Map;function sf(e){let t=af(e),n=of.get(t);return n||(n=qd(120,8,e=>{e.fillStyle=t,e.fillRect(0,0,44,8),e.fillRect(76,0,44,8)}),of.set(t,n)),n}function cf(e){let t=new Set,n=[],r=[];e.getObjectByName(wt)?.traverse(e=>t.add(e));let i=t=>!!t&&t!==e&&(t.name.startsWith(`glass_`)||i(t.parent));return e.traverse(e=>{e instanceof w&&!t.has(e)&&!e.userData.cockpitStandIn&&!e.userData.boltOn&&e.name!==`decal`&&(i(e)?n:r).push(e)}),{windows:n,solid:r}}function lf(e,t){let n=e.parent,r=e.getObjectByName(vt);if(!n||!r?.parent)return[];let i=r.parent,a={y:i.position.y,x:i.rotation.x,z:i.rotation.z};i.position.y=i.rotation.x=i.rotation.z=0;try{n.updateMatrixWorld(!0);let i=n.matrixWorld.clone().invert(),a=[];r.traverse(e=>{e instanceof w&&mn(e.name)&&!e.userData.boltOn&&a.push({geometry:e.geometry,toFrame:i.clone().multiply(e.matrixWorld)})});let{windows:o,solid:s}=cf(e),c=t({panels:a,glass:vd(o,s,n.matrixWorld),sideSpan:()=>bd(s,new Set(s.filter(e=>mn(e.name))),n.matrixWorld)}),l=i.clone().multiply(r.matrixWorld).invert();for(let e of c)e.geometry.applyMatrix4(l),r.add(e);return c}finally{i.position.y=a.y,i.rotation.x=a.x,i.rotation.z=a.z,n.updateMatrixWorld(!0)}}var uf=.045,df=.075,ff=.05,pf=.04,mf=14,hf=-.25,gf=Math.PI+.25;function _f(e,t,n,r){let i=(n,r,i)=>Array.from({length:15},(a,o)=>{let s=r+(i-r)*o/mf;return[e+Math.cos(s)*n,t+Math.sin(s)*n]});return[...i(r,hf,gf),...i(n,gf,hf)]}var vf=e=>{let{wheels:t}=e,n=[];for(let e of[t.front,t.rear]){let r=e.x+t.width*Ne/2+Ae,i=e.fenderX-ff,a=Math.max(e.fenderX,r)+pf;for(let r of[-1,1])n.push(cr(_f(e.z,t.y,t.radius+uf,t.radius+uf+df),a-i,.008).translate(r*(i+a)/2,0,0))}return{seat:{x:0,y:0,z:0,rotX:0},shapes:{[K.PAINT]:n}}},yf=Hu({[vn.WIDE]:vf}),bf=`stockWheelFit`,xf=(e,t)=>{let n=e.getObjectByName(t),r=n?.parent?.parent;return n&&r?{wheel:n,pivot:r}:void 0},Sf={apply(e,t){yf.apply(e,t);for(let n of Yn){let r=xf(e.root,n);if(!r)continue;let{wheel:i,pivot:a}=r;a.userData[bf]??={x:a.position.x,scale:i.scale.x};let o=a.userData[bf],s=!!t&&!!e.kit;a.position.x=o.x+(s?Math.sign(o.x)*Ae:0),i.scale.x=o.scale*(s?Ne:1)}}},Cf=`parts_bassbox`,wf=`parts_bassbox_turret`,Tf=`parts_bassbox_cones`,Ef={w:.44,h:.26,d:.36},Df={r:.22,h:.04},Of={w:1,h:.55,d:.45},kf=p.z-Of.d/2,Af=p.y-Of.h/2-Df.h-Ef.h,jf={outerR:.19,innerR:.11,depth:.05,apartM:.25,proudM:.01},Mf={r:.07,h:.03},Nf={w:.96,h:.025,d:.01},Pf={r:.09,d:.005},Ff={length:.55,r:.015,offM:.12},If={r:.022,length:.1},Lf=16,Rf={crate:4876950,steel:7041144,cabinet:1973792,cone:3816254,sign:13901866},zf=.6,Bf=(e,t,n)=>new Rn(e,t,n),Vf=Bf(Ef.w,Ef.h,Ef.d),Hf=Bf(Of.w,Of.h,Of.d),Uf=Bf(Nf.w,Nf.h,Nf.d),Wf=new R(Df.r,Df.r,Df.h,Lf),Gf=new R(jf.outerR,jf.innerR,jf.depth,Lf).rotateX(Math.PI/2),Kf=new R(Mf.r,Mf.r,Mf.h,Lf).rotateX(Math.PI/2),qf=new R(Pf.r,Pf.r,Pf.d,3).rotateZ(Math.PI/2),Jf=new R(Ff.r,Ff.r,Ff.length,8).rotateZ(Math.PI/2),Yf=new R(Ff.r,Ff.r,Ff.offM,8).rotateX(Math.PI/2),Xf=new R(If.r,If.r,If.length,8).rotateZ(Math.PI/2);for(let e of[Vf,Hf,Uf,Wf,Gf,Kf,qf,Jf,Yf,Xf])e.deleteAttribute(`uv`);var Zf=new WeakMap;function Qf(e,t){let n=Zf.get(e);if(n){n.group.removeFromParent();for(let e of n.materials)t.delete(e),e.dispose();Zf.delete(e)}}var $f=(e,t,n=0)=>{let r=new A({color:H(e),roughness:.85,metalness:n});return r.name=t,r};function ep(e,t,n,r,i){let a=new w(e,t);return a.position.set(n,r,i),a.castShadow=a.receiveShadow=!1,a}function tp(){let e=$f(Rf.crate,`bassbox_crate`),t=$f(Rf.steel,`bassbox_steel`,.6),n=$f(Rf.cabinet,`bassbox_cabinet`),r=$f(Rf.cone,`bassbox_cone`),i=$f(Rf.sign,`bassbox_sign`),a=$f(0,`bassbox_green`);a.color=H(g),a.emissive=H(g),a.emissiveIntensity=zf;let o=new V,s=new V,c=new V,l=Df.h+Of.h/2,u=Of.d/2,d=-Of.d/2;o.name=Cf,s.name=wf,c.name=Tf,o.position.set(0,Af,kf),o.add(ep(Vf,e,0,Ef.h/2,0)),s.position.set(0,Ef.h,0),o.add(s),s.add(ep(Wf,t,0,Df.h/2,0),ep(Hf,n,0,l,0)),c.position.set(0,l,u);for(let e of[-1,1])c.add(ep(Gf,r,e*jf.apartM,0,jf.proudM),ep(Kf,a,e*jf.apartM,0,jf.proudM+jf.depth/2));s.add(c,ep(Uf,a,0,Df.h+Nf.h,u+Nf.d/2));for(let e of[-1,1])s.add(ep(qf,i,e*(Of.w/2+Pf.d/2),l,0));let f=d-Ff.offM;s.add(ep(Jf,t,0,l,f));for(let e of[-1,1])s.add(ep(Yf,t,e*(Ff.length/2-If.length),l,d-Ff.offM/2),ep(Xf,a,e*(Ff.length/2+If.length/2),l,f));return{group:o,cones:c,materials:[e,t,n,r,i,a]}}var np={apply({root:e,materials:t},n){Qf(e,t);let r=e.getObjectByName(vt);if(!r||n!==Nr.GANG)return;let i=tp();for(let e of i.materials)t.add(e);Zf.set(e,i),r.add(i.group)}},rp=256,ip=128,ap=128,op=`#c4261b`,sp=`#f6c21c`,cp=[`#4b5a2f`,`#2c3320`],lp=46,up={STRIPES:`stripes`,FLAMES:`flames`,CAMO:`camo`},dp=new Map;function fp(e,t,n,r){let i=dp.get(e);if(!i){let a=document.createElement(`canvas`);a.width=t,a.height=n,r(a.getContext(`2d`)),i=new At(a),i.colorSpace=Tt,i.anisotropy=4,dp.set(e,i)}return i}var pp=e=>mp(e)>.55?`#14161a`:`#f2f3f5`;function mp(e){let t=Number.parseInt(e.slice(1),16);return(.2126*(t>>16)+.7152*(t>>8&255)+.0722*(t&255))/255}function hp(e,t){return fp(`${e}:${t}`,rp,ip,n=>{if(n.fillStyle=t,n.fillRect(0,0,rp,ip),e===up.STRIPES)n.fillStyle=pp(t),n.fillRect(0,ip*.34,rp,ip*.11),n.fillRect(0,ip*.55,rp,ip*.11);else if(e===up.FLAMES)for(let[e,t]of[[op,1],[sp,.6]]){n.fillStyle=e;for(let e=0;e<4;e++){let r=ip*(.15+.22*e),i=rp*(.55+.12*(e*3%4))*t,a=ip*.15*t;n.beginPath(),n.moveTo(rp,r-a),n.quadraticCurveTo(rp-i*.5,r-a*.6,rp-i,r+a*.2),n.quadraticCurveTo(rp-i*.45,r+a*.5,rp,r+a),n.closePath(),n.fill()}}else{let e=7,t=()=>(e=e*16807%2147483647,e/2147483647);for(let e=0;e<lp;e++)n.fillStyle=cp[e%2],n.beginPath(),n.ellipse(t()*rp,t()*ip,14+t()*22,8+t()*14,t()*Math.PI,0,7),n.fill()}})}function gp(e,t){return fp(`nr:${e}:${t}`,ap,ap,n=>{n.fillStyle=t,n.fillRect(0,0,ap,ap),n.fillStyle=pp(t),n.font=`900 ${String(e).length>1?82:100}px Arial Black, Arial, sans-serif`,n.textAlign=`center`,n.textBaseline=`middle`,n.fillText(String(e),ap/2,68,ap*.86)})}var _p={PATTERN:`pattern`,SIDE_NUMBER:`side-number`,FRONT_NUMBER:`front-number`},vp=`bikeUvMode`;function yp(e,t){if(e.userData[vp]===t)return;e.computeBoundingBox();let{min:n,max:r}=e.boundingBox,i=e.attributes.position,a=new Float32Array(i.count*2),o=Math.max(r.x-n.x,1e-6),s=Math.max(r.y-n.y,1e-6),c=Math.max(r.z-n.z,1e-6);for(let e=0;e<i.count;e++){let l=i.getX(e),u=i.getY(e),d=i.getZ(e),f;f=t===_p.FRONT_NUMBER?(r.x-l)/o:t===_p.SIDE_NUMBER&&l<0?(d-n.z)/c:(r.z-d)/c,a[e*2]=f,a[e*2+1]=(u-n.y)/s}e.setAttribute(`uv`,new On(a,2)),e.userData[vp]=t}var bp={PLASTICS:`plastics`,GRAPHICS:`graphics`,NUMBER:`number`},xp={BODY:`body`,PANEL:`panel`,TRIM:`trim`,PLATE:`plate`},Sp=[[/white plastic/,xp.BODY],[/tank stripe blue/,xp.PANEL],[/tank stripe yellow|plate ring/,xp.TRIM],[/plate white/,xp.PLATE]],Cp=`#1b1d22`,wp=`#f2f3f5`,Tp=`#1c4fb5`,Ep={orange:{body:`#f26a1b`,panel:Cp,trim:wp,plate:wp},"white-blue":{body:wp,panel:Tp,trim:Tp,plate:Tp},lime:{body:`#86c440`,panel:Cp,trim:wp,plate:wp},yellow:{body:`#f2c21b`,panel:Cp,trim:wp,plate:wp}},Dp=`stockBikeMaterial`,Op=`steering`,kp=/^nr-(\d+)$/,Ap=new WeakMap;function jp(e){let t=e.clone().convertLinearToSRGB(),n=e=>Math.round(Math.min(Math.max(e,0),1)*255).toString(16).padStart(2,`0`);return`#${n(t.r)}${n(t.g)}${n(t.b)}`}function Mp({root:e,materials:t},n,r){let i=Ap.get(e)??{choice:{plastics:null,graphics:null,number:null},made:[]};Ap.set(e,i),i.choice[n]=r;for(let e of i.made)t.delete(e),e.dispose();i.made=[];let{plastics:a,graphics:o,number:s}=i.choice,c=a?Ep[a]:void 0,l=s?Number(kp.exec(s)?.[1]):NaN,u=new Map;e.traverse(e=>{if(!(e instanceof w)||Array.isArray(e.material))return;e.userData[Dp]??=e.material;let n=e.userData[Dp],r=Sp.find(([e])=>e.test(n.name.toLowerCase()))?.[1];if(!r||!(n instanceof A))return;let a=e.parent?.name===Op,s=r===xp.BODY&&o?o:null,d=r===xp.PLATE&&!Number.isNaN(l),f=c?c[r]:jp(n.color);if(!c&&!s&&!d){e.material=n;return}let p=`${n.uuid}:${f}:${s??``}:${d?(a?`f`:`s`)+l:``}`,m=u.get(p);if(!m){m=n.clone();let e=m;s?(e.map=hp(s,f),e.color.set(16777215)):d?(e.map=gp(l,f),e.color.set(16777215)):e.color.copy(H(f)),e.name=n.name,u.set(p,m),i.made.push(m),t.add(m)}s&&yp(e.geometry,_p.PATTERN),d&&yp(e.geometry,a?_p.FRONT_NUMBER:_p.SIDE_NUMBER),e.material=m})}var Np={apply:(e,t)=>Mp(e,bp.PLASTICS,t)},Pp={apply:(e,t)=>Mp(e,bp.GRAPHICS,t)},Fp={apply:(e,t)=>Mp(e,bp.NUMBER,t)},Ip=/^rim /,Lp=`stockBikeRimMaterial`,Rp={black:{colour:1447706,metalness:.3,roughness:.4,name:`rim_black`},blue:{colour:1922504,metalness:.35,roughness:.25,name:`rim_alloy_blue`},silver:{colour:14672872,metalness:.35,roughness:.15,name:`rim_chrome`}},zp={apply({root:e,materials:t},n){let r=n?Rp[n]:void 0,i=new Map,a=new Set;e.traverse(e=>{if(!(e instanceof w)||Array.isArray(e.material))return;e.userData[Lp]??=e.material;let n=e.userData[Lp];if(!Ip.test(n.name))return;if(e.material!==n&&a.add(e.material),!r||!(n instanceof A)){e.material=n;return}let o=i.get(n);o||(o=n.clone(),o.color.copy(H(r.colour)),o.metalness=r.metalness,o.roughness=r.roughness,o.name=r.name,i.set(n,o),t.add(o)),e.material=o});for(let e of a)t.delete(e),e.dispose()}},Bp=14,q=(e,t,n,r,i,a,o=0)=>new Rn(e,t,n).rotateX(o).translate(r,i,a),Vp=(e,t,n,r,i)=>new R(e,e,t,Bp).rotateZ(Math.PI/2).translate(n,r,i),Hp=(e,t,n,r,i)=>new R(e,e,t,Bp).rotateX(Math.PI/2).translate(n,r,i),Up=(e,t,n,r,i)=>new R(e,e,t,Bp).rotateX(Math.PI/2).translate(n,r,i-t/2),Wp=.02,Gp=.3,Kp=.12,qp=.05,Jp=.48,Yp=-.08,Xp=(e,t)=>n=>{let{z:r,y:i,halfWidth:a}=n[e],o=e===`nose`?-1:1,s=a+Wp,c={x:0,y:i,z:r,rotX:0};return t===Be.CHROME?{seat:c,shapes:{[K.CHROME]:[q(s*2,.12,.08,0,0,o*qp),q(.07,.2,.09,-s*.55,0,o*.09),q(.07,.2,.09,s*.55,0,o*.09),q(.07,.12,.3,-s+.035,0,o*-.09000000000000001),q(.07,.12,.3,s-.035,0,o*-.09000000000000001)],[K.PLASTIC]:[q(s*1.5,.035,.012,0,0,o*.096)]}}:{seat:c,shapes:{[K.PAINT]:[q(s*2,.16,.1,0,.02,o*qp)],[K.PLASTIC]:o<0?[q(s*2+.04,.02,.28,0,-.1,o*.13),q(.015,.08,.12,-s*.85,-.07,o*.22999999999999998),q(.015,.08,.12,s*.85,-.07,o*.22999999999999998),q(s*1.2,.05,.012,0,.02,o*.1)]:[q(s*2,.05,.14,0,-.1,o*.010000000000000002)]}}},Zp=e=>{let{z:t,y:n,halfWidth:r}=e.nose,i=r*.85,a=-.22,o=[-i,i];return{seat:{x:0,y:n,z:t,rotX:0},shapes:{[K.CHROME]:[Vp(.022,i*2,0,Jp,a),Vp(.022,i*2,0,.18,a),Vp(.018,i*2,0,Yp,a),...[-i,-i*.35,i*.35,i].map(e=>q(.04,.5599999999999999,.04,e,.19999999999999998,a)),...o.map(e=>q(.035,.035,.32,e,.18,-.06))]}}},Qp=e=>t=>{let{wheels:n,side:r}=t,i=Math.max(Gp/2,(n.rear.z-n.front.z)/2-n.radius-Kp),a=[-1,1],o=e===Je.PAINTED?a.map(e=>q(.06,.18,i*2,e*r.x,r.y+.01,0)):a.map(e=>q(.05,.12,i*2,e*r.x,r.y+.04,0));return{seat:{x:0,y:0,z:r.z,rotX:0},shapes:{[K.PAINT]:o,[K.PLASTIC]:e===Je.RACING?a.map(e=>q(.09,.025,i*2,e*(r.x+.02),r.y-.04,0)):[]}}},$p=5,em=-.2,tm=e=>{let{z:t,y:n,halfWidth:r}=e.tail,i=r*.8,a=Array.from({length:$p},(e,t)=>(t/4-.5)*2*i);return{seat:{x:0,y:n-.17,z:t-.1,rotX:0},shapes:{[K.PLASTIC]:[q(i*2,.02,.42,0,0,0,em),...a.map(e=>q(.015,.1,.42,e,.04,0,em))]}}},nm=(e,t=.5)=>({x:0,y:e.hood.y,z:e.hood.zFront+(e.hood.zBack-e.hood.zFront)*t,rotX:e.hood.pitchRad}),rm=.96,im=.5,am=.11,om=e=>{let t=Math.min(.5,e.hood.halfWidth*2*.6),n=im/2;return{seat:nm(e,.5),shapes:{[K.PAINT]:[cr([[-.25,-.01],[-.25,am],[n,.02],[n,-.01]],t,.01)],[K.PLASTIC]:[q(t*.8,am*.6,.02,0,am*.45,-.255)]}}},sm=e=>({seat:nm(e,.5),shapes:{[K.PLASTIC]:[q(e.hood.halfWidth*2*rm,.03,(e.hood.zBack-e.hood.zFront)*rm,0,.004,0)]}}),cm=Hu({[Be.CHROME]:Xp(`nose`,Be.CHROME),[Be.RACING]:Xp(`nose`,Be.RACING)}),lm=Hu({[Be.CHROME]:Xp(`tail`,Be.CHROME),[Be.RACING]:Xp(`tail`,Be.RACING)}),um=Hu({[F.MOOSE_BAR]:Zp}),dm=Hu({[Je.PAINTED]:Qp(Je.PAINTED),[Je.RACING]:Qp(Je.RACING)}),fm=Hu({[j.DIFFUSER]:tm}),pm=Hu({[me.SCOOP]:om,[me.MATT]:sm}),mm=1.6,hm=.5,gm=.08,_m=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)};function vm(e,t){if(t)return 1;let n=(e*mm%1+1)%1;return _m(0,gm,n)*(1-_m(hm,.58,n))}var ym=()=>({pitch:0,roll:0,pitchRate:0,rollRate:0}),bm=1.4,xm=.18,Sm=.09,Cm=.7,wm=12,Tm=1/20,Em=(e,t)=>Math.min(t,Math.max(-t,e));function Dm(e,t,n,r,i){if(i){e.pitch=e.roll=e.pitchRate=e.rollRate=0;return}let a=2*Math.PI*bm,o=-Em(t,wm)*Sm,s=-Em(n,wm)*Sm,c=r;for(;c>0;){let t=Math.min(c,Tm);e.pitchRate+=(a*a*(o-e.pitch)-2*xm*a*e.pitchRate)*t,e.rollRate+=(a*a*(s-e.roll)-2*xm*a*e.rollRate)*t,e.pitch=Em(e.pitch+e.pitchRate*t,Cm),e.roll=Em(e.roll+e.rollRate*t,Cm),c-=t}}var Om=`parts_dice`,km={x:0,y:1.46,z:-.16},Am=.12,jm=.085,Mm=.07,Nm=.04,Pm=.004,Fm={[Sn.WHITE]:15921128,[Sn.PINK]:15757224,[Sn.RED]:13901866},Im=2236962,Lm=new Rn(jm,jm,jm),Rm=new R(Pm,Pm,Am,6);Lm.deleteAttribute(`uv`),Rm.deleteAttribute(`uv`);var zm=new WeakMap;function Bm(e,t){let n=zm.get(e);if(n){n.group.removeFromParent();for(let e of n.materials)t.delete(e),e.dispose();zm.delete(e)}}var Vm={apply({root:e,materials:t},n){Bm(e,t);let r=e.getObjectByName(vt);if(!r||!n||!(n in Fm))return;let i=new A({color:H(Fm[n]),roughness:1,metalness:0}),a=new A({color:H(Im),roughness:.9,metalness:0}),o=new V;i.name=`dice_fluff`,a.name=`dice_cord`,o.name=Om,o.position.set(km.x,km.y,km.z);for(let[e,t]of[-1,1].entries()){let n=e*Nm,r=new w(Rm,a),s=new w(Lm,i);r.position.set(t*Mm,-(Am+n)/2,0),r.scale.y=1+n/Am,s.position.set(t*Mm,-.12-n-jm/2,0),s.rotation.set(.4*(e+1),.6,.2*e),o.add(r,s)}for(let e of o.children)e.castShadow=e.receiveShadow=!1;t.add(i),t.add(a),zm.set(e,{group:o,materials:[i,a],swing:ym()}),r.add(o)},tick({root:e},t,n){let r=zm.get(e);r&&(Dm(r.swing,n.longAcc,n.latAcc,n.dt,n.calm),r.group.rotation.x=r.swing.pitch,r.group.rotation.z=r.swing.roll)}},Hm=`stockLgf`,Um=2,Wm=1.7,Gm=16730640,Km=t=>{let n=t.getObjectByName(e);return n instanceof w&&!Array.isArray(n.material)?n:null},qm={apply({root:e,materials:t},n){let r=Km(e);if(!r)return;r.userData[Hm]??={material:r.material,position:r.position.clone(),scale:r.scale.clone()};let i=r.userData[Hm];if(r.material!==i.material&&(t.delete(r.material),r.material.dispose()),r.material=i.material,r.position.copy(i.position),r.scale.copy(i.scale),r.visible=n!==Fe.OFF,n===Fe.BIG){r.geometry.boundingBox??r.geometry.computeBoundingBox();let e=r.geometry.boundingBox.getCenter(new U);r.scale.set(i.scale.x*Um,i.scale.y*Um,i.scale.z),r.position.set(i.position.x+e.x*-1,i.position.y+e.y*-1,i.position.z)}else if(n===Fe.LED&&i.material instanceof A){let e=i.material.clone();e.emissive.copy(H(Gm)),e.emissiveIntensity=0,t.add(e),r.material=e}},tick({root:e},t,n){if(t!==Fe.LED)return;let r=Km(e);r&&r.material instanceof A&&(r.material.emissiveIntensity=vm(n.timeS,n.calm)*Wm)}},Jm=.55,Ym=.004,Xm=.72,Zm={from:-.55,to:.75},Qm=.035,$m=.045,eh=e=>({x:0,y:e.exhaust.y,z:e.exhaust.z,rotX:0}),th=(e,t,n,r)=>({[K.CHROME]:[Up(e,t,r,0,n)],[K.PLASTIC]:[Hp(e*Xm,Ym,r,0,n+Ym/2)]}),nh=(...e)=>({[K.CHROME]:e.flatMap(e=>e[K.CHROME]),[K.PLASTIC]:e.flatMap(e=>e[K.PLASTIC])}),rh=e=>({seat:eh(e),shapes:nh(th(.04,.2,.07,Jm))}),ih=e=>({seat:eh(e),shapes:nh(th(.034,.22,.06,-.55),th(.034,.22,.06,Jm))}),ah=e=>({seat:eh(e),shapes:nh(th(.075,.5,.14,Jm))}),oh=e=>{let{sideX:t,sillY:n}=e.exhaust,r=Zm.to-Zm.from,i=t-Qm,a=$m,o=-.06,s=.0375,c=[-i,i].map(e=>Up(a,r,e,o,Zm.to));return{seat:{x:0,y:n,z:0,rotX:0},shapes:{[K.CHROME]:c,[K.PLASTIC]:[...[-i,i].map(e=>Hp(a*Xm,Ym,e,o,Zm.to+Ym/2)),...[-i,i].flatMap(e=>[q(.03,s,.04,e,-.0375/2,Zm.from+.2),q(.03,s,.04,e,-.0375/2,Zm.to-.2)])]}}},sh=Hu({[b.CHROME_TIP]:rh,[b.TWIN]:ih,[b.SIDE]:oh,[b.KANON]:ah}),ch={apply({root:e,materials:t},n){e.getObjectByName(vt)?.traverse(e=>{if(!(e instanceof w)||!mn(e.name))return;let r=e=>{if(!(e instanceof A)||e.clippingPlanes?.length||!n&&!t.has(e))return e;let r=it(n??void 0,Zl(e));if(t.has(e)&&$l(e)===r)return e;let i=tu(t,e,r);return eu(i,r),i};e.material=Array.isArray(e.material)?e.material.map(r):r(e.material)})}},lh={HEAD:`head`,REAR:`rear`,REVERSE:`reverse`,HAZARD:`hazard`},uh={OFF:`off`,RUN:`run`,FULL:`full`},dh=16761370,fh=15251488,ph=.3,mh=.7;new br(dh).convertSRGBToLinear();var hh=new WeakMap,gh=new WeakMap;function _h(e,t,n){let r=gh.get(e);r||(r=new Map,gh.set(e,r));let i=r.get(t);if(!i){let a=e.clone();n(a),i=a,r.set(t,i)}return i}function vh(e,t,n,r){return{apply(i,a){for(let o of i.lamps){if(o.group!==e)continue;let s=hh.get(o)??{off:o.off,lit:o.lit};hh.set(o,s),a===t&&s.off instanceof A?(o.off=_h(s.off,t,n),o.lit=r(i,o)):(o.off=s.off,o.lit=s.lit),o.look=uh.OFF,o.mesh.material=o.off}}}}var yh=vh(lh.HEAD,$e.YELLOW,e=>e.color.copy(H(fh)),(e,t)=>e.lit(t,t.off,dh)),bh=vh(lh.REAR,h.SMOKED,e=>e.color.multiplyScalar(ph),(e,t)=>e.lit(t,t.off,void 0,mh)),xh={apply(){}},Sh=/^trim_(rim|spokes)_(?!whitewall)/,Ch=`stockRimMaterial`,wh={[Sr.CHROME]:{colour:16185595,metalness:.35,roughness:.08,name:`rim_chrome`},[Sr.GOLD]:{colour:13936170,metalness:.35,roughness:.25,name:`rim_alloy_gold`},[Sr.BLACK]:{colour:1447706,metalness:.3,roughness:.4,name:`rim_black`}},Th={apply({root:e,materials:t},n){let r=n&&Object.hasOwn(wh,n)?wh[n]:void 0,i=new Map,a=new Set;e.traverse(e=>{if(!(e instanceof w)||!Sh.test(e.name)||Array.isArray(e.material))return;e.userData[Ch]??=e.material;let n=e.userData[Ch];if(e.material!==n&&a.add(e.material),!r||!(n instanceof A)){e.material=n;return}let o=i.get(n);o||(o=n.clone(),o.color.copy(H(r.colour)),o.metalness=r.metalness,o.roughness=r.roughness,o.name=r.name,i.set(n,o),t.add(o)),e.material=o});for(let e of a)t.delete(e),e.dispose()}},Eh=.8,Dh=.8,Oh=1.5,kh=.5,Ah=4,jh=(e,t=(e.roof.zFront+e.roof.zBack)/2)=>({x:0,y:e.roof.y,z:t,rotX:0}),Mh=e=>e.roof.zBack-e.roof.zFront,Nh=e=>{let t=Math.min(Oh,Mh(e)*Eh),n=Math.min(kh,e.roof.halfWidth*Dh),r=Math.min(e.roof.halfWidth,n+.08),i=.04,a=Dr;return{seat:jh(e),shapes:{[K.PLASTIC]:[q(n*2,a-i-.03,t,0,(i+a-.03)/2,0),q(n*2-.1,.03,t-.14,0,a-.015,0),q(n*2-.02,.1,.1,0,.14,-t/2+.02,-.4)],[K.CHROME]:[Vp(.014,r*2,0,.02,-t*.32),Vp(.014,r*2,0,.02,t*.32)]}}},Ph=.52,Fh=.13,Ih=e=>{let t=Math.min(.5,e.roof.halfWidth*2*.7),n=Math.min(.4,Mh(e)*.4),r=Ph/2;return{seat:jh(e,e.roof.zFront+n),shapes:{[K.PAINT]:[cr([[-.26,-.01],[-.26,Fh],[r,.03],[r,-.01]],t,.01)],[K.PLASTIC]:[q(t*.8,Fh*.6,.02,0,Fh*.45,-.265)]}}},Lh=e=>{let t=Math.min(e.roof.halfWidth*2*.9,1.2),n=t/4.5,r={h:.07,d:.09},i=.05+r.h/2,a=e=>(e-3/2)*n,o=Array.from({length:Ah},(e,t)=>t);return{seat:jh(e,e.roof.zFront+.14),lampGroup:lh.HEAD,shapes:{[K.PLASTIC]:[q(t,r.h,r.d,0,i,0),q(.05,.05,.07,-t*.36,.025,0),q(.05,.05,.07,t*.36,.025,0)],[K.CHROME]:o.map(e=>Hp(.05,.02,a(e),i,-r.d/2)),[K.LENS]:o.map(e=>Hp(.04,.022,a(e),i,-r.d/2-.008))}}},Rh=Hu({[Vt.BOX]:Nh,[Vt.SCOOP]:Ih,[Vt.LIGHT_BAR]:Lh}),zh={apply(){}},Bh=.85,Vh=.9,Hh=.5,Uh=e=>Math.min(e.deck.halfWidth*Vh,Bh),Wh=(e,t)=>({x:0,y:e.deck.y,z:e.deck.z,rotX:e.deck.pitchRad*t}),Gh=e=>{let t=Uh(e);return{seat:Wh(e,1),shapes:{[K.PAINT]:[q(t*2,.025,.14,0,.04,0,-.18),q(.02,.06,.14,-t,.035,0),q(.02,.06,.14,t,.035,0)],[K.PLASTIC]:[q(t*1.8,.03,.09,0,.012,.01)]}}},Kh=e=>{let t=Uh(e),n=t*.62;return{seat:Wh(e,Hh),shapes:{[K.PAINT]:[q(t*2,.035,.26,0,.18,.03,-.12)],[K.PLASTIC]:[q(.035,.22999999999999998,.035,-n,.13/2,0),q(.035,.22999999999999998,.035,n,.13/2,0)],[K.CHROME]:[q(n*2,.02,.02,0,.09,0)]}}},qh=e=>{let t=Uh(e),n=t*.5;return{seat:Wh(e,Hh),shapes:{[K.PAINT]:[q(t*2,.045,.34,0,.31,.05,-.14),q(.02,.13,.4,-t,.31,.05),q(.02,.13,.4,t,.31,.05)],[K.PLASTIC]:[q(.04,.35,.07,-n,.25/2,.01),q(.04,.35,.07,n,.25/2,.01),q(t*2,.03,.03,0,.35,.22)]}}},Jh=Hu({[pr.LIP]:Gh,[pr.WELDED_WING]:Kh,[pr.BIG_WING]:qh});function Yh(e){let t=new WeakMap,n=e=>{let n=t.get(e);n&&md(n.meshes),t.delete(e)};return{apply({root:r},i){(t.get(r)?.id??null)!==i&&(n(r),i&&t.set(r,{id:i,meshes:lf(r,({panels:t,glass:n})=>e(i,t,n))}))},release:n}}var Xh=Yh(Md),Zh=Yh(Nd),Qh=`stockGlassMaterial`,$h={[un.LIGHT]:{dark:.6,gloss:.8},[un.DARK]:{dark:.3,gloss:.6},[un.LIMO]:{dark:.07,gloss:.4}},eg={apply({root:e,materials:t},n){let r=n?$h[n]:void 0,i=new Map,a=new Set;e.traverse(e=>{if(!(e instanceof w)||!e.name.startsWith(`glass_`)||Array.isArray(e.material))return;e.userData[Qh]??=e.material;let n=e.userData[Qh];if(e.material!==n&&a.add(e.material),!r||!(n instanceof A)){e.material=n;return}let o=i.get(n);o||(o=n.clone(),o.color.multiplyScalar(r.dark),o.roughness=n.roughness*r.gloss,i.set(n,o),t.add(o)),e.material=o});for(let e of a)t.delete(e),e.dispose()}};new br(16765594).convertSRGBToLinear(),new br(16720920).convertSRGBToLinear().clone().multiplyScalar(.45),new br(16775408).convertSRGBToLinear(),new br(16751135).convertSRGBToLinear();function tg(e){let t=e.createElement(`canvas`);t.width=t.height=64;let n=t.getContext(`2d`);if(n){let e=n.createRadialGradient(32,32,0,32,32,32);e.addColorStop(0,`rgba(255,255,255,1)`),e.addColorStop(.25,`rgba(255,255,255,.55)`),e.addColorStop(1,`rgba(255,255,255,0)`),n.fillStyle=e,n.fillRect(0,0,64,64)}return new At(t)}var ng=`underhood_glow`,rg=2788607,ig=.27,ag=.85,og=.4,sg=.04,cg=.85,lg=new en,ug=new en,dg=new U,fg=new rt,pg=new rt,mg=null,hg=null;function gg(e){return e.updateWorldMatrix(!0,!0),fg.copy(e.matrixWorld).invert(),lg.makeEmpty(),e.traverse(e=>{e instanceof w&&e.name!==ng&&(e.geometry.boundingBox||e.geometry.computeBoundingBox(),ug.copy(e.geometry.boundingBox).applyMatrix4(pg.multiplyMatrices(fg,e.matrixWorld)),lg.union(ug))}),lg}var _g={apply({root:e,materials:t},n){let r=e.getObjectByName(ng);if(r&&(e.remove(r),t.delete(r.material),r.material.dispose()),!n)return;let i=gg(e);i.getSize(dg),mg??=tg(document),hg??=new Se(1,1).rotateX(-Math.PI/2);let a=new y({map:mg,color:H(rg),transparent:!0,opacity:cg,blending:2,depthWrite:!1,toneMapped:!1,fog:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),o=new w(hg,a);o.scale.set(dg.x*ag,1,dg.z*og),o.name=ng,o.castShadow=!1,o.receiveShadow=!1,o.renderOrder=4,o.position.set((i.min.x+i.max.x)/2,i.min.y+sg,i.min.z+dg.z*ig),t.add(a),e.add(o)}},vg={apply(){}},yg={[B.RIMS]:Th,[B.LGF]:qm,[B.DICE]:Vm,[B.SPOILER]:Jh,[B.ROOF]:Rh,[B.FRONT_BUMPER]:cm,[B.REAR_BUMPER]:lm,[B.MOOSE_BAR]:um,[B.SKIRTS]:dm,[B.DIFFUSER]:fm,[B.HOOD]:pm,[B.ARCHES]:Sf,[B.EXHAUST]:sh,[B.FINISH]:ch,[B.VINYL]:Xh,[B.STICKER]:Zh,[B.TINT]:eg,[B.HEADLIGHTS]:yh,[B.TAIL_LIGHTS]:bh,[B.TURBO]:vg,[B.GEARBOX]:vg,[B.BRAKES]:vg,[B.TYRES]:vg,[B.TUNE_SPRINGS]:vg,[B.TUNE_GEARING]:vg,[B.TUNE_BRAKES]:vg,[B.TUNE_STEERING]:vg,[B.TUNE_PRESET]:vg,[B.BIKE_SUSPENSION]:vg,[B.SPROCKET]:vg,[B.BIKE_TYRES]:vg,[B.PIPE]:vg,[B.SMOKE]:zh,[B.UNDERHOOD]:_g,[B.SUSPENSION]:vg,[B.BIKE_PLASTICS]:Np,[B.BIKE_GRAPHICS]:Pp,[B.BIKE_NUMBER]:Fp,[B.BIKE_RIMS]:zp,[B.NEON]:xh,[B.BASS_BOX]:np},bg=new St,xg=120,Sg=15,Cg=3,wg=8,Tg=.35,Eg=1,Dg=.7,Og={head:16771010,rear:12849178,reverse:16775408,hazard:16751135},kg=15922431,Ag=.5,jg=2,Mg=new WeakMap,Ng=new U,Pg=new U,Fg=new U;function Ig(e){let t=Mg.get(e);if(t!==void 0)return t;let n=e.attributes.position,r=e.index,i=r?r.count:n.count;t=0;for(let e=0;e+2<i;e+=3)Ng.fromBufferAttribute(n,r?r.getX(e):e),Pg.fromBufferAttribute(n,r?r.getX(e+1):e+1).sub(Ng),Fg.fromBufferAttribute(n,r?r.getX(e+2):e+2).sub(Ng),t+=Pg.cross(Fg).length()/2;return Mg.set(e,t),t}function Lg(e){return e.name===`body`||Yn.includes(e.name)?!0:!e.name.startsWith(`glass_`)&&Ig(e.geometry)>=Eg}function Rg(e,t){return e===lh.HEAD?t.head>=.5?uh.FULL:t.head>0?uh.RUN:uh.OFF:e===lh.REAR?t.brake?uh.FULL:t.rear>0?uh.RUN:uh.OFF:t[e]?uh.FULL:uh.OFF}function zg(e,t){for(let n=0;n<e.wheels.length;n++){let r=e.wheels[n],i=n===t?Dg:1;r.pivot.scale.y=i,r.pivot.position.y=r.y-(1-i)*r.radius}e.squashed=t}var Bg=class{coarse;onBody;lampsOf;calmMotion;loader=new L().setMeshoptDecoder(yn);templates=new Map;views=[];records=new WeakMap;elapsed=Tg;time=0;lit=new Map;constructor(e,t,n,r){this.coarse=e,this.onBody=t,this.lampsOf=n,this.calmMotion=r}partFrame={timeS:0,dt:0,calm:!1,longAcc:0,latAcc:0};template(e){let t=this.templates.get(e.id);return t||(t=this.loader.loadAsync(e.url).then(e=>e.scene),this.templates.set(e.id,t)),t}loadModel(e){e.status===`idle`&&(e.status=`loading`,this.template(e.definition).then(t=>{if(e.removed)return;let n=t.clone(!0);n.updateMatrixWorld(!0);let r=Yn.map(e=>n.getObjectByName(e));if(r.some(e=>!e)||!n.getObjectByName(`body`))throw Error(`Missing body/wheel nodes`);let i=n.getObjectByName(ir);for(let t=0;t<r.length;t++){let a=r[t],o=new V,s=new V,c=i&&a.parent===i?i:n;c.attach(a),o.position.copy(a.position),a.removeFromParent(),a.position.set(0,0,0),s.add(a),o.add(s),c.add(o);let l=t<2,u=e.definition;e.wheels.push({pivot:o,spin:s,front:l,radius:l&&`frontRadius`in u?u.frontRadius:u.radius,y:o.position.y,steered:c!==n})}if(i){let t=Qe.degToRad(`rakeDeg`in e.definition?e.definition.rakeDeg:0);n.attach(i),e.steering={node:i,rest:i.quaternion.clone(),axis:new U(0,Math.cos(t),Math.sin(t))}}e.squashed=-1;let a=n.getObjectByName(vt),o=new V;n.attach(a),o.add(a),n.add(o);let s=e.definition.lamps,c=`coolHead`in e.definition&&e.definition.coolHead;n.traverse(t=>{if(!(t instanceof w))return;let n=Object.keys(s).find(e=>s[e]?.includes(t.name));if(n&&!Array.isArray(t.material)){let r=this.litVariants(t.material,n===lh.HEAD&&c?kg:Og[n]);e.lamps.push({mesh:t,group:n,off:t.material,lit:r,look:uh.OFF})}t.castShadow=!this.coarse&&Lg(t),t.receiveShadow=!0,e.definition.police&&xt.test(t.name)&&(t.material=t.material.clone(),e.materials.add(t.material),t.material.emissive.set(1535231).convertSRGBToLinear(),e.beacons.push(t.material))}),e.root=n,e.car.mesh.add(n),e.status=`loaded`,e.undress=this.onBody?.(e.car,o),e.color&&this.paint(e.car,e.color),e.decal&&this.dress(e),Object.keys(e.parts).length&&this.fit(e),this.updateVisibility(e)}).catch(t=>{e.removed||(e.status=`failed`,console.warn(`Vehicle asset failed:`,e.definition.id,t))}))}litVariants(e,t,n=1){let r=this.lit.get(e);r||(r=new Map,this.lit.set(e,r));let i=`${t}:${n}`,a=r.get(i);if(!a){let o=n=>{let r=e.clone();return r.emissive.set(t).convertSRGBToLinear(),r.emissiveIntensity=n,r.toneMapped=!1,r};a={[uh.RUN]:o(Ag*n),[uh.FULL]:o(jg)},r.set(i,a)}return a}light(e,t){for(let n of e.lamps){let e=Rg(n.group,t);e!==n.look&&(n.look=e,n.mesh.material=e===uh.OFF?n.off:n.lit[e])}}updateVisibility(e){let t=e.selected&&e.status===`loaded`;e.fallback.visible=!t,e.root&&(e.root.visible=t)}paint(e,t){let n=this.records.get(e);if(!n||n.definition.police||`bakedPaint`in n.definition||(n.color=t,!n.root))return;let r=n.root.getObjectByName(vt),i=it(n.parts[B.FINISH],t),a=e=>{let r=e.clippingPlanes?.length?e:tu(n.materials,e,i);return r.color.set(t).convertSRGBToLinear(),Ql(r,t),eu(r,i),r};r?.traverse(e=>{e instanceof w&&mn(e.name)&&(e.material=Array.isArray(e.material)?e.material.map(a):a(e.material))})}decorate(e,t,n){let r=this.records.get(e);r&&!r.definition.police&&(r.decal=t,r.color=n,r.root&&this.dress(r))}setParts(e,t){let n=this.records.get(e);n&&!n.definition.police&&(n.parts=t,this.fit(n))}fit(e){if(!e.root)return;let t=e.root,n=`coolHead`in e.definition&&e.definition.coolHead,r={root:t,materials:e.materials,lamps:e.lamps,lit:(e,t,r,i)=>this.litVariants(t,r??(e.group===lh.HEAD&&n?kg:Og[e.group]),i),modelId:e.definition.id,kit:It(e.definition),body:t.getObjectByName(`body`)??void 0,shade:e=>{e.castShadow=!this.coarse&&Lg(e),e.receiveShadow=!0},lamp:(t,n)=>this.addLamp(e,t,n)};e.target=r,e.moving=[],e.lastSpeed=e.car.v??0,e.sinceSpeedS=0,e.longAcc=0;for(let t of Object.keys(yg)){let n=yg[t],i=e.parts[t];n.apply(r,i??null),i&&n.tick&&e.moving.push({drawer:n,id:i})}e.color&&this.paint(e.car,e.color)}addLamp(e,t,n){let r=t.material,i=`coolHead`in e.definition&&e.definition.coolHead,a={mesh:t,group:n,off:r,lit:this.litVariants(r,n===lh.HEAD&&i?kg:Og[n]),look:uh.OFF};return e.lamps.push(a),()=>{let t=e.lamps.indexOf(a);t>=0&&e.lamps.splice(t,1)}}dress(e){if(md(e.decals),e.decals=[],!e.decal||!e.root)return;let t=e.decal;e.decals=lf(e.root,({panels:n,glass:r,sideSpan:i})=>dd(t,e.color??`#ffffff`,n,r,t===T.RALLY_NUMBER?i():null,`rallyNumber`in e.definition?e.definition.rallyNumber:void 0))}attach(e,t,n,r){let i={car:e,definition:$n(t),fallback:n,status:`idle`,wheels:[],materials:new Set,beacons:[],lamps:[],decal:null,decals:[],parts:e.parts??ce(),moving:[],lastSpeed:e.v??0,sinceSpeedS:0,longAcc:0,selected:!1,removed:!1,x:e.x,z:e.z,heading:e.h,travel:0,squashed:-1,distance:0,color:r,steer:0};this.views.push(i),this.records.set(e,i)}sync(e,t=e){let n=this.records.get(e);if(!n)return;let r=t.x-n.x,i=t.z-n.z,a=Math.hypot(r,i),o=t.h-n.heading;o=Math.atan2(Math.sin(o),Math.cos(o));let s=r*Math.sin(t.h)-i*Math.cos(t.h),c=Math.abs(s)>.001&&a<20?-Math.max(-.6,Math.min(.6,Math.atan(n.definition.wheelbase*o/s))):0;a<20&&(n.travel+=s),n.steer=c;let l=n.steering;l&&l.node.quaternion.copy(l.rest).multiply(bg.setFromAxisAngle(l.axis,c));for(let e of n.wheels)e.pivot.rotation.y=e.front&&!e.steered?c:0,e.spin.rotation.x=-n.travel/e.radius;n.x=t.x,n.z=t.z,n.heading=t.h}update(e,t){if(this.elapsed+=t,this.time+=t,this.elapsed>=Tg){this.elapsed=0;for(let t of this.views)t.distance=Math.hypot(t.car.x-e.x,t.car.z-e.z)-(t.selected?Sg:0);this.views.sort((e,t)=>e.distance-t.distance);let t=0;for(let e of this.views)e.selected=e.status!==`failed`&&e.distance<xg&&(!!e.car.saleKr||t++<(this.coarse?Cg:wg)),e.selected&&this.loadModel(e),this.updateVisibility(e)}for(let e of this.views){e.squashed!==(e.car.flat??-1)&&zg(e,e.car.flat??-1);for(let t of e.beacons)t.emissiveIntensity=e.selected&&Math.floor(this.time/.22)%2?1.8:0;this.lampsOf&&e.lamps.length&&e.root?.visible&&this.light(e,this.lampsOf(e.car)),e.moving.length&&this.moveParts(e,t)}}moveParts(e,t){let n=e.car,r=this.partFrame;r.timeS=this.time,r.dt=t,r.calm=this.calmMotion?.()??!1;let i=n.v??0;if(e.sinceSpeedS+=t,i===e.lastSpeed?e.sinceSpeedS>.025&&(e.longAcc=0):(e.sinceSpeedS>0&&(e.longAcc=(i-e.lastSpeed)/e.sinceSpeedS),e.lastSpeed=i,e.sinceSpeedS=0),r.longAcc=e.longAcc,r.latAcc=i*(n.yr??0),e.root?.visible&&e.target)for(let t of e.moving)t.drawer.tick?.(e.target,t.id,r)}loaded(e){return this.records.get(e)?.status===`loaded`}visibleModel(e){let t=this.records.get(e)?.root;return t?.visible?t:null}steeringOf(e){let t=this.records.get(e);return t?.root?.visible&&t.steering?t.steering.node:null}definition(e){return this.records.get(e)?.definition}state(e){let t=this.records.get(e);return t?{id:t.definition.id,status:t.status,detailed:!!t.root?.visible,wheels:t.wheels.map(e=>({steer:e.steered?t.steer:e.pivot.rotation.y,spin:e.spin.rotation.x})),fallback:t.fallback.visible,lamps:Object.fromEntries(t.lamps.map(e=>[e.group,e.look])),decals:t.decals.length}:null}dispose(e){let t=this.records.get(e);if(t){if(t.removed=!0,t.root?.removeFromParent(),md(t.decals),t.root)for(let e of Object.keys(yg))yg[e].release?.(t.root);t.undress?.(),t.root&&(t.parts=ce(),this.fit(t));for(let e of t.materials)e.dispose();this.views.splice(this.views.indexOf(t),1),this.records.delete(e)}}};P.UNKNOWN,P.PARALLEL,P.DIAGONAL,P.PERPENDICULAR,P.UNKNOWN,P.PARALLEL,P.DIAGONAL,P.PERPENDICULAR,Wn.length,bt.UNKNOWN,bt.ASPHALT,bt.PAVING,bt.CONCRETE,bt.GRAVEL,bt.UNPAVED,bt.GRASS;function Vg(e,t,n,{addedKeys:r=[],roads:i,...a}){let o=t.b.length-r.length,s=[...Array(o).fill(``),...r],c=i&&Dc(t,i);return new Ul(e,t.b,s,n,{...a,baseCount:o,streetAt:c})}var Hg={"street-lamp":{kind:`street-lamp`,modelId:`lamp-arm`,widthM:.3,depthM:.3,heightM:6.5,clearanceM:.5,carriagewayClearanceM:.5,treeClearanceM:1.5,dedupeRadiusM:12,junctionKeepM:0,maxSlopeDeg:15,emitter:{offset:[0,6.43,1.25],direction:[0,-1,0],coneDeg:120,rangeM:18}},bench:{kind:`bench`,modelId:`bench-wood`,widthM:1.8,depthM:.6,heightM:.8,clearanceM:.6,carriagewayClearanceM:1,treeClearanceM:2.5,dedupeRadiusM:4,junctionKeepM:8,maxSlopeDeg:8},"waste-bin":{kind:`waste-bin`,modelId:`bin-green`,widthM:.45,depthM:.45,heightM:.8,clearanceM:.3,carriagewayClearanceM:.6,treeClearanceM:2.5,dedupeRadiusM:4,junctionKeepM:8,maxSlopeDeg:8},"wheelie-bin":{kind:`wheelie-bin`,modelId:`wheelie-bin-green`,widthM:.6,depthM:.72,heightM:1.05,clearanceM:.15,carriagewayClearanceM:.5,treeClearanceM:1,dedupeRadiusM:2,junctionKeepM:3,maxSlopeDeg:10},mailbox:{kind:`mailbox`,modelId:`mailbox-green`,widthM:.36,depthM:.26,heightM:1.3,clearanceM:.3,carriagewayClearanceM:.5,treeClearanceM:1,dedupeRadiusM:3,junctionKeepM:3,maxSlopeDeg:15},"mailbox-stand":{kind:`mailbox-stand`,modelId:`mailbox-stand-4`,widthM:2.6,depthM:.3,heightM:1.3,clearanceM:.4,carriagewayClearanceM:.6,treeClearanceM:1.5,dedupeRadiusM:5,junctionKeepM:5,maxSlopeDeg:12},"street-cabinet":{kind:`street-cabinet`,modelId:`street-cabinet`,widthM:.8,depthM:.4,heightM:1.2,clearanceM:.3,carriagewayClearanceM:.8,treeClearanceM:1.2,dedupeRadiusM:4,junctionKeepM:3,maxSlopeDeg:12},"roadside-post":{kind:`roadside-post`,modelId:`roadside-post`,widthM:.12,depthM:.12,heightM:1.05,clearanceM:.2,carriagewayClearanceM:.4,treeClearanceM:.5,dedupeRadiusM:10,junctionKeepM:2,maxSlopeDeg:25},"silage-bale":{kind:`silage-bale`,modelId:`silage-bale-white`,widthM:1.3,depthM:1.5,heightM:1.5,clearanceM:.1,carriagewayClearanceM:3,treeClearanceM:1,dedupeRadiusM:1,junctionKeepM:0,maxSlopeDeg:12},"utility-pole":{kind:`utility-pole`,modelId:`utility-pole`,widthM:.3,depthM:.3,heightM:8.7,clearanceM:.5,carriagewayClearanceM:1.5,treeClearanceM:2,dedupeRadiusM:20,junctionKeepM:0,maxSlopeDeg:25}},Ug=[{y:8.35,z:-.75},{y:8.7,z:0},{y:8.35,z:.75}];bt.ASPHALT,Object.keys(Hg),2*Math.max(...Object.values(Hg).map(e=>Math.hypot(e.widthM,e.depthM)/2+e.clearanceM/2));var Wg=3884098,Gg=11449269,Kg=9080978,qg=9067066,Jg=3027507,Yg=3099194,Xg=2373676;function Zg(e){let t=[],n=[],r=[],i=new br;for(let[a,o]of e){let e=a.index?a.toNonIndexed():a;i.set(o).convertSRGBToLinear();let s=e.getAttribute(`position`),c=e.getAttribute(`normal`);for(let e=0;e<s.count;e++)t.push(s.getX(e),s.getY(e),s.getZ(e)),n.push(c.getX(e),c.getY(e),c.getZ(e)),r.push(i.r,i.g,i.b);e.dispose(),e!==a&&a.dispose()}let a=new cn;return a.setAttribute(`position`,new ht(t,3)),a.setAttribute(`normal`,new ht(n,3)),a.setAttribute(`color`,new ht(r,3)),a.computeBoundingSphere(),a}var Qg=(e,t,n,r,i,a,o=0)=>new Rn(e,t,n).rotateX(o).translate(r,i,a),$g=(e,t,n,r,i,a=!1)=>new R(e,t,n,r,1,a).translate(0,i+n/2,0);function e_(e,t,n){let r=-.18,i=e-.25;return{body:Zg([[$g(.16,.18,.45,8,0),Kg],[$g(.055,.1,e-.45,8,.45,!0),Gg],[Qg(.07,.07,t,0,i+Math.sin(.18)*t/2,t/2*Math.cos(r),r),Gg],[Qg(.26*n,.1*n,.55*n,0,i+Math.sin(.18)*t+.02,t),Kg]]),glass:Zg([[Qg(.2*n,.03,.45*n,0,i+Math.sin(.18)*t-.045,t),16051408]])}}var t_=.1,n_=-.215-.195*Math.tan(t_)+.035/2;function r_(){let e=[];for(let t of[-.13,0,.13])e.push([Qg(1.8,.04,.11,0,.45,t),qg]);for(let t of[.6,.74])e.push([Qg(1.8,.1,.035,0,t,n_-(t-.6)*Math.tan(t_),-.1),qg]);for(let t of[-.78,.78])e.push([Qg(.05,.43,.05,t,.215,.2),Jg]),e.push([Qg(.05,.8,.05,t,.405,-.24,-.1),Jg]),e.push([Qg(.05,.04,.5,t,.42,-.02),Jg]);return{body:Zg(e)}}function i_(){return{body:Zg([[$g(.025,.03,.85,6,0,!0),Wg],[$g(.2,.18,.55,10,.25),Yg],[$g(.215,.215,.05,10,.8),Xg]])}}var a_={green:3104058,black:2763821},o_=1842204,s_={green:3100474,grey:7041129,black:2763564},c_=Object.values(s_),l_=1974560,u_=8022616,d_=8227456,f_=5068112;function p_(e){let t=e=>new R(.1,.1,.06,8).rotateZ(Math.PI/2).translate(e,.1,-.25);return{body:Zg([[Qg(.56,.92,.66,0,.5,.02),e],[Qg(.6,.05,.72,0,.985,0),e],[Qg(.5,.04,.04,0,1.03,-.33),o_],[t(-.25),o_],[t(.25),o_]])}}function m_(e,t){return[[Qg(.34,.4,.2,e,1.05,0),t],[Qg(.36,.025,.24,e,1.265,0,.18),t],[Qg(.3,.015,.005,e,1.17,.1025),l_]]}function h_(e){return{body:Zg([[Qg(.07,.86,.07,0,.43,-.02),u_],...m_(0,e)])}}function g_(e){let t=.4,n=e*t,r=[[Qg(.08,.9,.08,-n/2,.45,-.06),u_],[Qg(.08,.9,.08,n/2,.45,-.06),u_],[Qg(n+.08,.06,.26,0,.84,0),u_]];for(let i=0;i<e;i++)r.push(...m_(-n/2+t*(i+.5),c_[i%c_.length]));return{body:Zg(r)}}function __(){return{body:Zg([[Qg(.78,.12,.38,0,.06,0),f_],[Qg(.76,.98,.36,0,.61,0),d_],[Qg(.8,.08,.4,0,1.14,0),d_]])}}var v_=15658730,y_=1908255,b_=14210248;function x_(){return{body:Zg([[Qg(.1,1.05,.1,0,.525,0),v_],[Qg(.105,.2,.105,0,.82,0),y_],[Qg(.01,.1,.05,-.057,.82,0),b_],[Qg(.01,.1,.05,.057,.82,0),b_]])}}var S_=1.5,C_=1.3,w_=.15;function T_(e){let t=S_/2,n=C_/2,r=w_,i=[[0,-.65],[.6,-.65],[.6+r*Math.sin(Math.PI/4),-.5-r*Math.cos(Math.PI/4)],[t,-.5],[t,.5],[.6+r*Math.sin(Math.PI/4),.5+r*Math.cos(Math.PI/4)],[.6,n],[0,n]].map(([e,t])=>new Pe(e,t));return{body:Zg([[new sr(i,12).rotateZ(Math.PI/2).translate(0,t,0),e]])}}var E_=7035464,D_=14276300;function O_(){let e=.2,[,t]=Ug,[n]=Ug;return{body:Zg([[$g(.1,.15,t.y-e,7,0),E_],[Qg(.1,.12,2*Math.abs(n.z)+.2,0,n.y-e-.06,0),E_],...Ug.map(({y:t,z:n})=>[Qg(.08,e,.08,0,t-e/2,n),D_])])}}var k_={"lamp-arm":()=>e_(6.5,1.25,1),"lamp-arm-short":()=>e_(5,1,.8),"bench-wood":r_,"bin-green":i_,"wheelie-bin-green":()=>p_(a_.green),"wheelie-bin-black":()=>p_(a_.black),"mailbox-green":()=>h_(s_.green),"mailbox-grey":()=>h_(s_.grey),"mailbox-black":()=>h_(s_.black),"mailbox-stand-3":()=>g_(3),"mailbox-stand-4":()=>g_(4),"mailbox-stand-5":()=>g_(5),"mailbox-stand-6":()=>g_(6),"street-cabinet":__,"roadside-post":x_,"silage-bale-white":()=>T_(15330278),"silage-bale-green":()=>T_(4023621),"utility-pole":O_},A_={GEGGA:`gegga`,PANG:`pang`,DANS:`dans`,FOTANGLAR:`fotanglar`},j_={SPLAT:`splat`,STARE:`stare`,THROW:`throw`,SHOVE:`shove`,DAMAGE:`damage`,DANCE:`dance`,SPIKES:`spikes`,SPATTER:`spatter`,PUNCTURE:`puncture`,KNOCK:`knock`},M_=[{id:A_.GEGGA,name:`Gegga`,colours:[`#ff3b6b`,`#ffd400`,`#22d3a0`,`#2e9bff`,`#b45cff`,`#39ff14`],anyWeapon:!0,effects:[{kind:j_.SPLAT,sizeK:1,onPeople:!0},{kind:j_.KNOCK},{kind:j_.STARE,s:2.5},{kind:j_.SPATTER,drops:7}]},{id:A_.PANG,name:`Pang`,colours:[`#1a1714`,`#24201c`,`#2e2924`],flightColour:`#f3ead2`,anyWeapon:!0,effects:[{kind:j_.SPLAT,sizeK:1,onPeople:!0},{kind:j_.SPATTER,drops:5},{kind:j_.THROW},{kind:j_.SHOVE},{kind:j_.DAMAGE},{kind:j_.PUNCTURE}]},{id:A_.DANS,name:`Dans`,colours:[`#ff5fd2`],anyWeapon:!0,effects:[{kind:j_.SPLAT,sizeK:.45,onPeople:!1},{kind:j_.DANCE,s:6}]},{id:A_.FOTANGLAR,name:`Fotanglar`,colours:[`#b4bcc3`],anyWeapon:!1,effects:[{kind:j_.SPIKES}]}],N_={RAYS:`rays`,WORDS:`words`};function P_(e,t){let n=new V;return n.userData.effectLayer=e,t.length&&n.add(...t),n}var F_=(e,t)=>{let n=Math.sin(e*91.31+t*7.17)*43758.5453;return Math.floor((n-Math.floor(n))*t)},I_=256,L_=128,R_=`#${Xt.toString(16).padStart(6,`0`)}`,z_=new Map;function B_(e,t,n=L_){let r=z_.get(e);if(!r){let i=document.createElement(`canvas`);i.width=i.height=n;let a=i.getContext(`2d`);a.lineJoin=`round`,a.lineCap=`round`,a.scale(n/I_,n/I_),t(a);let o=new At(i);o.colorSpace=Tt,r=new or({map:o,alphaTest:.5,transparent:!1}),z_.set(e,r)}return r}function V_(e,t,n){e.strokeStyle=R_,e.lineWidth=10;for(let t of n)e.beginPath(),t(e),e.stroke();e.fillStyle=t;for(let t of n)e.beginPath(),t(e),e.fill()}var H_=(e,t,n)=>r=>r.arc(e,t,n,0,Math.PI*2),U_=e=>B_(`cloud${e}`,t=>{V_(t,e,[H_(90,150,60),H_(150,120,70),H_(180,170,50),H_(120,185,45)]),t.fillStyle=`rgba(255,255,255,0.35)`,t.beginPath(),t.arc(130,100,26,Math.PI,Math.PI*1.6),t.lineTo(130,100),t.fill()}),W_=(e,t)=>B_(`word${e}${t}`,n=>{V_(n,t,[e=>{for(let t=0;t<=24;t++){let n=t/24*Math.PI*2,r=t%2?78:120;e.lineTo(128+Math.cos(n)*r,128+Math.sin(n)*r*.75)}}]),n.save(),n.translate(128,132),n.rotate(-.12),n.font=`900 ${e.length>5?46:58}px "Arial Black", Impact, sans-serif`,n.textAlign=`center`,n.textBaseline=`middle`,n.lineWidth=8,n.strokeStyle=R_,n.strokeText(e,0,0),n.fillStyle=av,n.fillText(e,0,0),n.restore()}),G_=new gr(.5,1,3).translate(0,.5,0),K_=new Map,q_=e=>{let t=K_.get(e);return t||(t=new y({color:H(e)}),K_.set(e,t)),t},J_=new U(0,1,0);function Y_(e){let t=(e.BEATS_S??[0]).flatMap(t=>Array.from({length:e.COUNT},(n,r)=>{let i=new w(G_,q_(e.COLOURS[r%e.COLOURS.length]));return i.userData.shared=!0,i.userData.owned=[],i.renderOrder=1,{mesh:i,beat:t,slot:r,dir:new U,reach:0,width:0,delay:0}})),n=new U(...e.DIR).normalize(),r=new U().crossVectors(n,Math.abs(n.y)>.9?new U(1,0,0):J_).normalize(),i=new U().crossVectors(n,r),a=a=>{let o=Math.abs(Math.floor(a))%2147483646+1,s=()=>(o=o*16807%2147483647,o/2147483647);for(let a of t){let t=a.slot/e.COUNT*Math.PI*2+s()*.8,o=e.SPREAD_RAD*Math.sqrt(s());a.dir.copy(n).multiplyScalar(Math.cos(o)).addScaledVector(r,Math.sin(o)*Math.cos(t)).addScaledVector(i,Math.sin(o)*Math.sin(t)).normalize(),a.mesh.quaternion.setFromUnitVectors(J_,a.dir),a.reach=e.LENGTH_M*(.55+s()*.45),a.width=e.WIDTH_M*(.6+s()*.8),a.delay=a.beat+s()*.06}};return a(7),{list:t,roll:a}}function X_(e,t){let n=new wn(e);return n.userData.sizeM=t,n.userData.shared=!0,n.userData.owned=[],n}var Z_=e=>1-(1-e)**3,Q_=e=>e<.08?e/.08*1.2:e<.16?1.2-(e-.08)/.08*.2:e>.9?(1-e)/.1:1,$_=8,ev=.07,tv=.08,nv=(e,t)=>{let n=Math.sin((Math.floor(e*$_)+1)*12.9898+t*78.233)*43758.5453;return n-Math.floor(n)-.5},rv=`tickEffects`,iv={PERIOD_S:1.4,PUFF_LIFE_S:.45,WORD_LIFE_S:.6,PUFFS:3},av=`#ffffff`,ov=e=>M_.find(t=>t.id===e)?.colours??[av],sv=new Set([`4`,`gp`,`j`]),cv=.6,lv={[A_.GEGGA]:[`PLOPP!`,`SPLAT!`,`PANG!`,`PFFT!`],[A_.DANS]:[`DUNKA!`,`BOM!`]},uv=new Set([`k`,`j`]),dv=new Set([`rr`,`tj`,`hk`,`dk`,`km`]),fv=e=>/^d\d/.test(e)||/^m\d/.test(e)||/^f\d/.test(e)||dv.has(e)?null:uv.has(e)?A_.DANS:A_.GEGGA,pv=new U;function mv(e){e.updateMatrixWorld(!0);let t=new rt().copy(e.matrixWorld).invert(),n=[];e.traverse(e=>{let r=e.geometry?.attributes?.position;if(e.isMesh&&r)for(let i=0;i<r.count;i++)n.push(pv.fromBufferAttribute(r,i).applyMatrix4(e.matrixWorld).applyMatrix4(t).clone())});let r=Math.min(...n.map(e=>e.z)),i=n.filter(e=>e.z<r+.012);return i.reduce((e,t)=>e.add(t),new U).divideScalar(i.length).setZ(r)}function hv(e,t){let n=fv(e);if(!n)return null;let r=ov(n),i={COLOURS:[av,...r.slice(0,3),av],DIR:[0,.03,-1],COUNT:8,SPREAD_RAD:.2,LENGTH_M:.9,WIDTH_M:.022,LIFE_S:.25},a=new V,o=Y_(i),s=Array.from({length:iv.PUFFS},(e,t)=>X_(U_(`#${new br(r[t%r.length]).lerp(new br(av),cv).getHexString()}`),.05)),c=sv.has(e)?(lv[n]??[]).map(e=>X_(W_(e,r[0]),.32)):[];a.position.copy(mv(t));for(let e of c)e.renderOrder=2;a.add(P_(N_.RAYS,o.list.map(e=>e.mesh)),...s,P_(N_.WORDS,c));let l=-1;return a.userData[rv]=e=>{let t=e%iv.PERIOD_S,n=Math.floor(e/iv.PERIOD_S);n!==l&&o.roll(n*7919+101),l=n;for(let e of o.list){let n=(t-e.delay)/i.LIFE_S,r=Z_(Math.min(1,Math.max(0,n*1.6))),a=Z_(Math.min(1,Math.max(0,(n-.3)/.7))),o=e.width*(1-a*.6);e.mesh.visible=n>=0&&n<=1,e.mesh.position.copy(e.dir).multiplyScalar(a*e.reach),e.mesh.scale.set(o,Math.max((r-a)*e.reach,.001),o)}for(let n=0;n<s.length;n++){let r=s[n],i=t/iv.PUFF_LIFE_S,a=r.userData.sizeM*(1+Z_(Math.min(i,1))*2)*Q_(Math.min(i,1))*(1+nv(e,30+n)*ev);r.visible=i<=1,r.position.set((n-1)*.025,Z_(Math.min(i,1))*.04+n*.01,-Z_(Math.min(i,1))*(.08+n*.04)),r.scale.set(a,a,1)}let r=c.length?F_(n,c.length):-1;for(let n=0;n<c.length;n++){let i=c[n],a=t/iv.WORD_LIFE_S,o=i.userData.sizeM*Q_(Math.min(a,1))*(1+nv(e,40)*ev);i.visible=n===r&&a<=1,i.position.set(.06,.12+a*.03,-.1),i.scale.set(o,o*.75,1)}},a}var gv=`#2f363c`,_v=`#59636b`,vv=`#aeb7bd`,J=`#a9803a`,yv=`#23282c`,bv=`#8a5a34`,xv=`#0c0e10`,Sv=`#cfe9f2`,Cv=`#1c1c1c`,wv=`#c8261c`,Tv=`#5d7487`,Ev=`#f4f1ea`,Dv=`#0c0e10`,Ov=`#fff3c4`,kv=`#f5c842`,Av=`#2f8f3a`,jv=`#f2c84b`,Mv=`#8f2d20`,Nv=`#c9ced3`,Pv=`#e9e2cf`,Fv=`#3a3f44`,Iv=`#a8402f`,Lv=`#24262a`,Rv=`#ff3b6b`,zv=.016,Bv=.0065,Vv=.28,Hv=`#355e52`,Uv=`#b3261e`,Wv=`#f2c230`,Gv=`#d2692f`,Kv=`#56616a`,qv=`#3a3a36`,Jv=`#2f4a2e`,Yv=`#ff6a13`,Xv=`#a87a45`,Zv=`#6b3f22`,Qv=`#4a2c18`,$v=`#efe6d2`,ey=`#26282a`,ty=`#d9c39a`,ny=`#b7c0c4`,ry=`#d4a52a`;function iy(e,t,n){let r=new jn;r.moveTo(e[0][0],e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(t,n);let i=(t-n)*2;return new oe(r,{depth:i,bevelEnabled:!0,bevelThickness:n,bevelSize:n,bevelSegments:1,curveSegments:4}).rotateY(-Math.PI/2).translate(i/2,0,0)}var ay=.01,oy=(e,t)=>Math.max(e,t)<ay?8:12;function Y(e,t,n,r,i,a=oy(n,r)){return new R(r,n,Math.abs(t-e),a).rotateX(t<e?-Math.PI/2:Math.PI/2).translate(0,i,(e+t)/2)}var sy=(e,t,n,r,i,a=oy(n,r))=>new R(r,n,t-e,a).translate(0,(e+t)/2,i),X=(e,t,n,r,i,a)=>new Rn(e,t,n).translate(r,i,a);function cy(e,t=Bv){let n=new dr(e.map(([e,t,n])=>new U(e,t,n)));return new nn(n,e.length*3,t,12)}var ly=new U(0,1,0),uy=new St,dy=(e,t,n)=>e.applyQuaternion(uy.setFromUnitVectors(ly,t.clone().normalize())).translate(n.x,n.y,n.z);function fy(e,t,n,r=Bv){let i=new dr(e.map(([e,t,n])=>new U(e,t,n))),a=e=>[dy(new R(r*1.7,r*1.7,.008,6),i.getTangentAt(e),i.getPointAt(e)),n];return[[cy(e,r),t],a(.02),a(.98)]}var py=(e,t=Rv,n=zv)=>e.map(([e,r,i])=>[new Zt(n,0).translate(e,r,i),t]);function my(e,t,n){let r=new jn;r.moveTo(e[0][0],-e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(t,-n);return new oe(r,{depth:t,bevelEnabled:!1}).rotateX(-Math.PI/2).translate(0,n-t,0)}var hy=e=>[[iy([[.012,.035],[.07,.035],[.1,-.085],[.085,-.1],[.045,-.1],[.034,-.085]],.024,.006),gv],[iy([[.03,.01],[.064,.01],[.084,-.074],[.05,-.074]],.029,.004),e]],gy=e=>[[new Rn(.012,.036,.01).rotateX(-.3).translate(0,.008,-.014),e],[X(.014,.006,.076,0,-.03,-.015),gv],[X(.014,.062,.006,0,-.002,-.05),gv]],_y=(e,t,n,r,i,a)=>[[Y(e,t,n,n,r),i],[new Zn(n,12,6).translate(0,r,t),i],[Y(e,e+.018,n*.6,n*.6,r,8),a]];function vy(e){let t=e===4,n=t?ry:Uv,r=e>=3?J:_v,i=.066,a=e===1?.015:.019,o=.104,s=e===1?-.225:-.29,[c,l,u,d]=[[-.118,-.2,.015,.03],[-.1,-.205,.02,.014],[-.1,-.215,.021,.012],[-.1,-.215,.021,.012]][e-1],f=[[iy([[.08,.03],[.086,.09],[.07,o],[-.095,o],[-.11,.09],[-.11,.042],[-.08,.03]],.03,.008),n],...hy(e===1?Wv:bv),...gy(r),[Y(-.105,s,a,a,i),gv],[X(.005,.012,.012,0,i+a+(e>=3?.024:.01),s+.008),r],..._y(c,l,u,d,e>=3?Hv:vv,e>=3?J:gv),...(e>=3?[-.135,-.19]:[-.16]).map(e=>[X(.01,i-d,.008,0,(i+d)/2,e),_v]),...fy([[.012,d,c+.012],[.045,d-.01,c+.03],[.06,.02,-.02],[.058,.06,.045],[.03,.08,.092],[0,.076,.094]],e>=3?jv:yv,r)],p;if(e===1?f.push([Y(s-5e-4,s-.0015,a-.004,a-.004,i),xv]):e>=3?f.push([Y(s+.055,s,a,a+.02,i),gv],[Y(s+.006,s-.006,a+.024,a+.024,i),J],[Y(s-.0065,s-.0075,a+.012,a+.012,i),xv]):f.push([Y(s+.018,s-.004,a+.006,a+.006,i),_v],[Y(s-.0045,s-.0055,a-.004,a-.004,i),xv]),e===1){let e=.02,t=.141;p=Y(.062,-.058,e,e,t),f.push([Y(.074,.06,.023,.023,t),Wv],[Y(-.056,-.072,.023,.023,t),Wv],...[.035,-.03].map(e=>[X(.03,.016,.012,0,.11699999999999999,e),_v]),...py([.04,.007,-.026].map(e=>[0,.13899999999999998,e])))}else if(e===2){let e=.036,t=(e,t)=>[0,1,2].map(n=>{let r=t+n*Math.PI*2/3;return[Math.sin(r)*.018,e,Math.cos(r)*.018]});p=sy(.12,.19,e,e,0),f.push([sy(.10999999999999999,.126,.039999999999999994,.039999999999999994,0),_v],[sy(.186,.202,.04,.04,0),Wv],...py([...t(.142,0),...t(.16599999999999998,Math.PI/3)]),[X(.064,.012,.15,0,.06,-.012),Wv])}else{let e=.174,n=.136;p=new Zn(.052,14,10).translate(0,e,0),f.push([sy(.10999999999999999,.134,.026,.03,0),_v],[sy(.13,.142,.036,.036,0),J],[sy(.21399999999999997,.22999999999999998,.03,.026,0),J],[sy(.22999999999999998,.24399999999999997,.009,.012,0,8),J],[new R(.012,.012,.006,10).rotateZ(Math.PI/2).translate(.04,n,0),J],[X(.004,.004,.025,.045,n,.012),J],[sy(.134,.14800000000000002,.004,.004,.024,6).translate(.05,0,0),Wv],[X(.064,.012,.15,0,.06,-.012),t?Uv:Mv],...[-.07,.055].map(e=>[X(.06999999999999999,.007,.007,0,.06,e),J]),[Y(-.108,-.13,a+.012,a+.008,i),J],[Y(.08,.1,.014,.014,.076,8),J],...fy([[-.03,.136,0],[-.06,.128,-.025],[-.064,.11,-.075],[-.044,.09,-.104],[-.02,.078,-.114]],yv,J,Bv*.85)),t&&f.push([X(.002,.05,.09,-.031,.058,-.02),$v],[X(.002,.024,.074,-.032,.054,-.02),Nv],...[-.044,-.02].map(e=>[X(.002,.016,.016,-.033,.054,e),Wv]),[cy([[-.034,.04,.06],[-.03-.012,0,.07],[-.04,-.03,.06]],.0015),vv],[new R(.013,.013,.003,12).rotateZ(Math.PI/2).translate(-.04,-.044,.06),J]),f.push(...py([[-.02,-.024,-.012],[.014,-.027,-.018],[0,-.028,.018],[-.026,-.012,.014],[.028,-.014,.008],[.004,-.004,-.004],[-.012,.004,-.028],[.018,.008,.024],[-.016,.014,.012]].map(([t,n,r])=>[t,e+n,r])).map(([e,n],r)=>[e,t&&r===5?ry:n]))}return{name:[`Ärtpuffra`,`Pickadoll`,`Pistol 3`,`Trisspuffran`][e-1],parts:f,glass:p}}function yy(e){let t=e===1?Xv:Zv,n=e===3?J:_v,r=.088,i=.01,a=[-.62,-.7,-.8][e-1],o=.058,s=.016,c=e===1?4:5,l=e=>-.11399999999999999-.16000000000000003/c*e,u=[[iy([[.36,.064],[.13,.07],[.05,.075],[-.075,.075],[-.082,.058],[-.072,.042],[.07,.03],[.36,-.08]],.02,.006),t],[X(.038,.15,.012,0,-.008,.368),Jv],...hy(t),...gy(n),[Y(.05,-.07,.016,.016,r),gv],[Y(-.07,a,i,i,r),gv],[Y(a+.02,a-.004,.014,.014,r),n],[Y(a-.0045,a-.0055,.006,.006,r),xv],[Y(-.278,-.29200000000000004,.019,.019,o),n],[X(.03,.052,.012,0,.075,-.30000000000000004),n],...py(Array.from({length:c},(e,t)=>[0,o,l(t)]),Rv,.012),[cy([[0,-.055,.29],[.004,-.13,.13],[.004,-.12,-.02],[0,.03,-.065]],.0045),Yv]];if(e===1&&u.push([X(.004,.014,.01,0,.105,a+.03),gv],[X(.018,.012,.008,0,.108,-.02),gv]),e>=2){let t=.128,r=e===3?.014:.011,i=e===3?.06:.04,a=e===3?-.2:-.14;u.push([Y(i,a,r,r,t),gv],[Y(a,a-.035,r,r+.008,t),n],[Y(i+.02,i,r+.005,r,t),n],...[i-.04,a+.04].map(e=>[X(.008,.026,.012,0,.108,e),_v]),[X(.042,.02,.1,0,.078,.2),Jv],...Array.from({length:c-1},(e,t)=>[Y(l(t+.5)+.002,l(t+.5)-.002,.018000000000000002,.018000000000000002,o),J]))}if(e===3){let e=-.31000000000000005;u.push([Y(a+.09,a+.05,.02,.02,r),_v],[Y(a+.096,a+.09,.022,.022,r),J],[sy(.13999999999999999,.154,.008,.008,-.07,8),J],[X(.044,.036,.018,0,.058,-.087),$v],[dy(new gr(.006,.05,5).translate(0,.025,0),new U(1,.5,.25),new U(.014,r,.03)),$v],...[-1,1].map(t=>[cy([[t*.008,.046,e],[t*.06,-.07200000000000001,-.3400000000000001]],.005),gv]),[X(.03,.012,.014,0,.042,e),J])}else u.push([dy(new R(.005,.005,.03,6).translate(0,.015,0),new U(1,.3,0),new U(.014,r,.03)),gv]);return{name:[`Luftgevär`,`Rifle 2`,`Älgstudsare`][e-1],parts:u,glass:Y(-.09,-.28,s,s,o)}}function by(e,t=!1){let n=t?ry:Pv,r=e===1?_v:J,i=.078,a=.012,o=[-.34,-.38,-.42][e-1],s=.047,c=[-.2,-.3,-.34][e-1],l=e===1?3:4,u=l*.033+.01,d=.012,f=.044+.006,p=(e,t=0)=>[f,.08+t,.04-e],m=(e,t,n)=>new R(n,n,t,12).rotateX(-Math.PI/2).translate(...p(e)),h=e=>.026000000000000002+e*.033,g=d/2+u+.005,_=d/2+u/2,v=[[iy([[.072,.034],[.082,.078],[.064,.094],[-.08,.094],[-.1,.082],[-.1,.036]],.024,.007),n],...hy(e===1?Fv:bv),...gy(e===3?J:_v),[Y(-.1,o,a,a,i),gv],[Y(o+.03,o-.006,.019,.019,i),gv],[Y(o-.0065,o-.0075,.009000000000000001,.009000000000000001,i),xv],[X(.005,.012,.012,0,.09+.011,o+.01),_v],[Y(-.1,c,.016,.016,s),_v],[Y(c,c-.018,.018,.018,s),r],[X(.008,.04,.008,0,.125/2,c+.05),gv],...fy([[0,.062,.084],[-.032,.054,.055],[-.032,.046,-.03],[-.03,.044,-.1],[-.014,s,-.13]],Iv,r,Bv*.85)],y=[[m(0,d,.024),_v],[m(g,.012,.023),r],...py(Array.from({length:l},(e,t)=>p(h(t))),t?kv:Rv)],b=[m(_,u,.02)];e>=2&&y.push(...Array.from({length:l-1},(e,t)=>[m(h(t+.5),.004,.022),J]),[m(g+.02,.03,.004),_v],[m(g+.038,.008,.01),J]),e===3&&y.push(...[-1,1].map(e=>[new Rn(.004,.006,u).translate(...p(_,e*.023)),J]));for(let t of e===3?[1,-1]:[1]){let e=t===1?0:-2*f;v.push(...[.015,-.06].map(e=>[X(.02,.016,.014,t*.03,.08,e),gv]),...y.map(([n,r])=>[t===1?n:n.clone().translate(e,0,0),r])),t===-1&&b.push(b[0].clone().translate(e,0,0))}if(e===2){let e=.111,t=.009;v.push([Y(-.075,-.19,t,t,e),gv],[Y(-.19,-.21,t,.013999999999999999,e),J],[Y(-.075,-.06,t,.012,e),J],...[-.1,-.17].map(e=>[X(.006,.016,.01,0,.096,e),_v]))}if(e===3){let e=.12,n=t?.019:.013,r=c+.04;v.push([Y(o+.07,o+.03,.022,.022,i),_v],[Y(o+.076,o+.07,.024,.024,i),J],[Y(-.04,-.25,n,n,e),gv],[Y(-.25,-.285,n,n+.008,e),J],[Y(-.04,-.018,n,n+.005,e),J],[sy(e+n-.002,e+n+.012,.008,.008,-.13,8),J],...[-.075,-.21].map(e=>[X(.008,.022,.012,0,.098,e),_v]),...t?[[sy(e+n-.002,e+n+.09,.0025,.0015,-.2,6),J],[new Zt(.008,1).translate(0,e+n+.096,-.2),kv],[X(.002,.02,.12,-.025,.06,-.01),$v]]:[],...[-1,1].map(e=>[cy([[e*.008,.035,r],[e*.055,-.063,r-.03]],.004),gv]),[X(.03,.012,.014,0,.033,r),J])}return{name:t?`Guldärtpuffran`:`Air pistol ${e}`,parts:v,glass:pt(b.map(e=>[e,Sv]))}}function xy(e){let t=-.02,n=e===3?J:_v,r=.028,i=.068,a=e===3?-.215:-.2,o=[.015,.012,.011][e-1],s=[[[0,0]],[[-.013,0],[.013,0]],[[0,.013],[-.012,-.008],[.012,-.008]]][e-1],c=[.013,.017,.021][e-1],l=[vv,wv,Tv][e-1],u=.106+c+.007,d=.045,f=[2,5,7][e-1],p=f*.033+.012,m=e===3?.07:0,h=e=>[0,-.1-p*e,d-m*e*e],g=new dr([0,.25,.5,.75,1].map(e=>new U(...h(e)))),_=Math.atan2(2*m,p),v=[[iy([[.085,.036],[.091,.09],[.081,.1],[t,.1],[t,.036]],r,.006),Kv],[iy([[t,.036],[t,.1],[-.105,.1],[-.115,.09],[-.115,.036]],r,.006),Gv],[X(.06,.07,.007,0,.068,t),qv],[X(.044,.14,.052,0,-.035,d),gv],[X(.05,.07,.04,0,-.04,d),e===1?Fv:bv],...gy(n),...s.flatMap(([e,t])=>[[Y(-.111,a,o,o,i+t).translate(e,0,0),gv],[Y(a-5e-4,a-.0015,o-.004,o-.004,i+t).translate(e,0,0),xv]]),[X(.016,.014,.024,.034,.082,-.03),n],[X(.006,.014,.008,0,.113,-.105),gv],..._y(.045,-.06,c,u,l,e===3?J:gv),...[.02,-.045].map(e=>[X(.026,.014,.01,0,.11,e),_v]),...fy([[0,u,.051],[.012,u+.004,.078],[.016,.09,.103],[0,.07,.093]],e===3?jv:yv,n)],y;if(e===1){let e=.028;y=sy(-.181,-.10600000000000001,e,e,d),v.push([sy(-.10800000000000001,-.092,.031,.031,d),wv],...py([-.128,-.158].map((e,t)=>[t?.006:-.005,e,d+(t?-.004:.004)])))}else y=new nn(g,16,.02,12),v.push([sy(-.112,-.096,.025,.025,d),n],[new R(.023,.023,.012,12).rotateX(_).translate(...h(1)),n],...py(Array.from({length:f},(e,t)=>h((.026000000000000002+t*.033)/p))));return e===2&&v.push([X(.058,.03,.01,0,i,a+.016),n],[X(.012,.012,.03,0,u+c+.004,.06),Cv]),e===3&&v.push([Y(a+.022,a+.01,.03,.03,.069),J],[Y(-.109,-.121,.03,.03,.069),J],[sy(-.05,.036,.015,.013,-.09),bv],[sy(-.058,-.05,.017,.017,-.09),J],...fy([[-.028,.08,0],[-.048,.09,-.04],[-.046,.094,-.1],[-.022,.086,-.14]],yv,J,Bv*.85)),{name:e===1?`Kpisten`:`Sprayer ${e}`,parts:v,glass:y}}function Sy(e){let t=e===1?ty:ey,n=.016,r=-.97,i=[[new R(.012,.012,.1,8).rotateZ(Math.PI/2),ty],[new Dn(.05,.01,6,12,Math.PI).rotateX(-Math.PI/2),t],[Y(-.05,-.94,n,n,0,10),t],[Y(-.9099999999999999,r,.019,.022,0,10),e===1?ny:ey]];if(e===1)i.push([X(.2,.004,.26,0,0,-1.1),ny],[Y(-.42,-.48,.018000000000000002,.018000000000000002,0,10),Cv]);else{let t=[[-.1,r],[.1,r],[.1,-1.16],[0,-1.25],[-.1,-1.16]];if(i.push([my(t,.005,.0025),ny],...[-1,1].map(e=>[X(.07,.012,.02,e*.062,.004,-.98),ey]),[new R(.045,.05,.002,9).translate(.02,.0035,-1.0899999999999999),Rv],[new R(.012,.014,.002,6).translate(-.04,.0035,-1.04),Rv]),e===3){let e=`#8a6a3a`;i.push(...[-1,1].map(e=>[cy([[e*.1,5e-4,-1.16],[0,5e-4,-1.25]],.004),J]),[cy([[.026,.006,-.3],[.026,.008,-.6],[.03,.012,-.78]],.005),e],...[-1,1].map(t=>[cy([[.03,.012,-.78],[.03+t*.03,.03,-.9],[.03+t*.05,.05,-.97]],.004),e]),...[-.36,-.62].map(e=>[Y(e,e-.03,.028,.028,.004,10),Cv]))}}for(let[e]of i)e.rotateZ(Math.PI/2);return{name:`Shovel ${e}`,parts:i,glass:new cn}}function Cy(){let e=.02,t=new U,n=[[new ft(.014),qv]];for(let[r,i,a]of[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]){let o=new U(r,i,a).normalize();n.push([dy(new R(.0035,.009,.05,3,1,!0).translate(0,.05/2,0),o,t),Gv],[dy(new gr(.0035,e,3,1,!0).translate(0,.07-e/2,0),o,t),Rv])}let r=new St().setFromUnitVectors(new U(1,1,1).normalize(),ly);return n.map(([e,t])=>[e.applyQuaternion(r).translate(0,.023333333333333334,0),t])}function wy(e){let t=[];for(let n=0;n<e;n++){let r=n*2.39996,i=e===1?0:.12+.07*Math.sqrt(n);t.push(...Cy().map(([t,n])=>[t.rotateY(r*1.7).translate(Math.cos(r)*i,-.12,Math.sin(r)*i-(e===1?0:.25)),n]))}return{name:e===1?`Fotangel`:`Fotanglar on the road`,parts:t,glass:new cn}}function Ty(){let e=.072,t=.27,n=-.29,r=(r,i)=>cy([[-r,e+i,n+(t-r)*.25],[-r*.5,e+i,-.385],[0,e+i,-.395],[r*.5,e+i,-.385],[r,e+i,n+(t-r)*.25]],.011).translate(0,-(e+i),0).scale(1,.4,1).translate(0,e+i,0),i=.04,a=.045;return{name:`Gamla Bettan`,parts:[[iy([[.3,.06],[.1,.066],[.05,e],[-.38,e],[-.39,.05],[-.1,.04],[.07,.028],[.3,-.07]],.022,.006),Qv],...hy(Qv),...gy(J),[X(.012,.006,.38,0,.075,-.15),gv],[X(.03,.02,.025,0,.08199999999999999,-.02),J],[r(t,.004),ry],[r(t*.62,-.006),ry],[X(.05,.03,.03,0,.06799999999999999,-.38),ey],...[-1,1].map(e=>[cy([[e*t,.076,n],[e*.012,.08399999999999999,-.03]],.0025),Yv]),[Y(-.035,-.33,.004,.004,.08199999999999999,6),$v],...py([[0,.08199999999999999,-.345]]),[new Dn(.026,.006,6,14).scale(1,.8,1).translate(0,.056,-.16),vv],[X(.003,.034,.13,-.023,0,.19),$v],[new Dn(.045,.007,6,16,Math.PI*1.5).rotateZ(Math.PI*.75).rotateX(Math.PI/2).translate(0,.06199999999999999,-.44999999999999996),ey],...[-.11,-.24].map(e=>[X(.03,.012,.014,.025,a,e),ey]),[Y(-.07,-.08,.019,.019,a).translate(i,0,0),J],[Y(-.27,-.28,.019,.019,a).translate(i,0,0),J],...py([-.1,-.13].map(e=>[i,a,e]),Rv,.012),...[-.16,-.2].map(e=>[Y(e,-.26,.003,.003,.051,6).translate(i,0,0),$v])],glass:Y(-.08,-.27,.016,.016,a).translate(i,0,0)}}var Ey=`#ff5fd2`,Dy=`#1d1f22`,Oy=g,ky=`#a9adb0`,Ay=`#cfd2cc`,jy=`#d42a1e`,My=`#ff6a2a`,Ny=`#c9d0d6`,Py=`#111214`,Fy=`#d9541a`,Iy=`#e6a419`,Ly=`#555b63`;function Ry(e,t,n=.002){let r=new jn;r.moveTo(-e[0][0],e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(-t,n);let i=t<0?-n:0;return new oe(r,{depth:n,bevelEnabled:!1}).rotateY(Math.PI/2).translate(t+i,0,0)}function zy(e,t,n,r){let i=(e,t)=>[[r+e/2,n+t],[r-e/2,n+t],[r,n+t+e*.866]],a=t<0?-.001:.001;return[[Ry(i(e,0),t),jy],[Ry(i(e*.55,e*.13),t+a),My]]}var By=(e,t,n,r)=>[[new Dn(e,e*.12,6,20).translate(t,n,r),Dy],[Y(r,r+e*.5,e,e*.3,n,16).translate(t,0,0),Ly],[new Zn(e*.3,10,6).scale(1,1,.5).translate(t,n,r-e*.05),Dy]];function Vy(e){let t=[...hy(Dy),...gy(_v)],n;if(e===1){let e=.07,r=.026,i=.196;n=new sr([[.009,.10200000000000001],[.022,.116],[.022,i],[0,i]].map(([e,t])=>new Pe(e,t)),12).translate(0,0,0),t.push([Y(.085,-.25,r,r,e),Ay],[Y(.095,.08,.028999999999999998,.028999999999999998,e),Ay],[sy(.092,.10400000000000001,.012,.012,0),wv],...py([.132,.156,.178].map((e,t)=>[t===1?.004:-.003,e,0]),Ey),[X(.07,.064,.085,0,e,-.29),Dy],...By(.024,0,e,-.3335),[X(.074,.068,.018,0,e,-.262),ky],[Y(-.13,-.155,.027999999999999997,.027999999999999997,e),ky],[X(.072,.004,.06,0,.036000000000000004,-.29),Oy],...zy(.05,.036,.04800000000000001,-.29))}else{let e=.15,r=.075,i=-.231,a=.15,o=-.15/2-.022;n=Y(-.08,-.22,.018,.018,.045).translate(o,0,0),t.push([X(.05,.05,.1,0,.06,-.02),Dy],[X(.15,e,.16,0,r,-.30000000000000004/2),Lv],...By(.06,0,r,i),...[-1,1].flatMap(t=>[[X(.154,.006,.006,0,r+t*.077,i),Oy],[X(.006,e,.006,t*.077,r,i),Oy]]),[cy([[0,a,-.1],[0,.185,-.30000000000000004/2],[0,a,-.2]],.008),Dy],...[-.1,-.2].map(e=>[X(.03,.01,.016,-.085,.045,e),gv]),...py(Array.from({length:4},(e,t)=>[o,.045,-.1-t*.031]),Ey,.014),...zy(.08,.076,.024999999999999994,-.30000000000000004/2))}return{name:`Dunken ${e}`,parts:t,glass:n}}function Hy(){let e=`#1b1b1b`,t=-.1025,n=.235;return{name:`Dunken 3 (Basbazookan)`,parts:[[X(.045,.15,.045,0,0,0),Oy],[X(.06,.05,.045,0,.045,-.045),e],[X(.03,.03,.02,0,.045,-.0775),_v],[X(.32,.32,.46,.03,n,.14),`#55585e`],[X(.28,.04,.025,.03,.355,t),e],[X(.28,.04,.025,.03,.11499999999999999,t),e],[X(.04,.2,.025,-.09,n,t),e],[X(.04,.2,.025,.15,n,t),e],[X(.2,.2,.01,.03,n,-.095),Ly],[X(.1,.1,.035,.03,n,-.1075),Oy],[X(.33,.33,.05,.03,n,0),ky],[X(.01,.08,.26,.195,.265,.21),Ev],[X(.01,.03,.16,.2,.265,.22),Oy],...[.3,.05].map(e=>[X(.03,.01,.016,-.162,.13499999999999998,e),gv]),...py(Array.from({length:6},(e,t)=>[-.16999999999999998,.13499999999999998,.32-t*.031]),Ey,.014),...zy(.1,.18,.10499999999999998,.06)],glass:Y(.34,.14,.018,.018,.13499999999999998).translate(-.16999999999999998,0,0)}}function Uy(){let e=-.2,t=-.03,n=e=>{let t=(e,t)=>[[-.18000000000000002,t],[-.18000000000000002,t+.04*e],[-.08,t+.042*e],[-.04,t+.028*e],[-.01,t+.036*e],[.02,t+.02*e],[.05,t+.022*e],[.02,t+.008*e],[-.03,t+.006*e]];return[[Ry(t(1,.045),e),Fy],[Ry(t(.55,.052),e+(e<0?-.001:.001)),Iy]]};return{name:`Kassettbandaren`,parts:[[iy([[.085,.03],[.09,.1],[.04,.11],[-.19,.1],[e,.085],[e,.035]],.034,.006),Py],...hy($v),...gy(Ny),...n(.034),...n(-.034),[X(.07,.034,.008,0,.058,-.20400000000000001),Ny],...[-.012,0,.012].map(e=>[X(.004,.024,.004,e,.058,-.20900000000000002),Py]),...[-1,1].flatMap(e=>[[Y(-.198,-.20800000000000002,.014,.014,.09).translate(e*.022,0,0),Ny],[Y(-.20800000000000002,-.21000000000000002,.01,.01,.09).translate(e*.022,0,0),Ov],[Y(-.18000000000000002,-.27,.011,.013,.018).translate(e*.02,0,0),Ny],[Y(-.2705,-.2715,.008,.008,.018).translate(e*.02,0,0),xv]]),[X(.08,.012,.014,0,.034,-.20600000000000002),Ny],[X(.03,.018,.06,0,.115,-.12),Ny],[X(.024,.012,.002,0,.116,-.151),Py],[X(.02,.012,.11,0,.112,t),Ny],[X(.013,.018,.1,0,.16899999999999998,t),$v],...[-.025,.025].map(e=>[new R(.011,.011,.014,10).rotateZ(Math.PI/2).translate(0,.149,t+e),Ev]),...py([-.04,-.012,.012,.04].map(e=>[0,.12499999999999999,t+e]),Ey,.005),[cy([[-.036,.09,.06],[-.046,.05,.068],[-.048,.02,.064]],.0012),Ev],[new Rn(.022,.022,.022).rotateY(.5).rotateX(.3).translate(-.05,.004,.072),Ev],[new Rn(.022,.022,.022).rotateY(-.3).rotateZ(.4).translate(-.044,-.02,.054),Ey],[cy([[.016,.12,-.12],[.03,.11,-.12],[.04,.09,-.12]],.001),Ev],[Ry([[-.12,.09],[-.105,.07],[-.11,.07],[-.1,.05],[-.106,.05],[-.1,.035],[-.14,.035],[-.134,.05],[-.14,.05],[-.13,.07],[-.135,.07]],.04,.003),Av]],glass:X(.012,.064,.1,0,.145,t)}}function Wy(){let e=.09,t=-.07,n=.15,r=.035,i=.045;return{name:`Ljuva åren`,parts:[[X(.11,.12,.14,0,e,t),ry],...hy(bv),...gy(J),[new Dn(.05500000000000001,.005,6,20,Math.PI).translate(0,n,t),Ny],[new Dn(.017000000000000005,.004,6,20,Math.PI).translate(0,n,t),Ny],...[.06,.075,.09,.105].map(e=>[X(.08,.005,.004,0,e,-.14200000000000002),Ny]),[Y(-.14,-.24,.014,.014,i),Ny],[Y(-.24,-.29,.014,.04,i,16),J],[Y(-.2905,-.2915,.034,.034,i,16),xv],[new R(.052,.052,.004,24).rotateZ(Math.PI/2).translate(.058,e,t),Dv],[new R(.016,.016,.0045,12).rotateZ(Math.PI/2).translate(.059,e,t),wv],[X(.002,.024,.11,-.056,.06,t),$v],...py(Array.from({length:9},(e,i)=>{let a=Math.PI*(i+.5)/9;return[Math.cos(a)*r,n+Math.sin(a)*r,t]}),Ey,.012)],glass:new Dn(r,.017,10,24,Math.PI).translate(0,n,t)}}var Gy=`#f2f0ea`,Ky=`#b5562a`,qy=`#7d6a86`,Jy=`#8c8f8a`,Yy=`#4b5134`,Xy=[Gy,Ky,qy,Oy],Zy={Y:.09,BARREL_R:.02,BUNDLE_R:.06,REAR_Z:-.38,MUZZLE_Z:-1.02};function Qy(e,t,n){let r=e=>{let t=e/6*Math.PI*2;return[Math.cos(t)*Zy.BUNDLE_R,Math.sin(t)*Zy.BUNDLE_R]};return[...Array.from({length:6},(i,a)=>{let[o,s]=r(a);return[[Y(e,t,Zy.BARREL_R,Zy.BARREL_R,n).translate(o,s,0),gv],[Y(t,t-.004,Zy.BARREL_R*.6,Zy.BARREL_R*.6,n).translate(o,s,0),xv]]}).flat(),[Y(e,t+.02,.012,.012,n),ey]]}function $y(){let{Y:e,REAR_Z:t,MUZZLE_Z:n}=Zy,r=(t,n,r)=>[Y(t,t-.03,n,n,e),r];return{name:`Minigun`,parts:[[X(.13,.14,.3,0,e,-.05),ey],[X(.134,.06,.09,0,e+.025,.03),Kv],[X(.136,.022,.05,0,e-.045,-.13),Gv],[X(.06,.012,.08,0,e+.08,-.3),Gv],...hy(yv),...gy(gv),[Y(-.2,t,.08,.08,e),ey],[Y(-.25,-.28,.083,.083,e),Kv],...Qy(t,n,e),r(-.66,.085,ey),[Y(-.8,-.85,.083,.083,e),Jy],r(n+.04,.086,ey),[sy(e+.07,e+.16,.01,.01,.02),gv],[sy(e+.07,e+.16,.01,.01,-.26),gv],[Y(.04,-.28,.012,.012,e+.16),gv],[Y(-.04,-.2,.017,.017,e+.16),Jy],[X(.04,.03,.05,0,e-.085,-.3),ey],[sy(e-.21,e-.09,.017,.017,-.3),yv],[X(.09,.1,.14,-.13,e-.08,-.08),Yy],[new Rn(.006,.08,.14).rotateZ(.6).translate(-.195,e,-.08),Yy],...py([[-.14,e-.022,-.08],[-.11,e-.018,-.05],[-.12,e-.02,-.11],[-.15,e-.016,-.03]],Rv),...fy([[-.13,e-.03,-.14],[-.14,e+.06,-.21],[-.066,e+.05,-.19]],yv,gv,.02)],glass:new cn}}var eb=`#c9ccc8`,tb=`#ece3cc`,nb={Y:.045,CYLINDER_R:.028,CYLINDER_Z:[-.012,-.072],MUZZLE_Z:-.34};function rb(){let{Y:e,CYLINDER_R:t,MUZZLE_Z:n}=nb,[r,i]=nb.CYLINDER_Z,a=Array.from({length:6},(n,r)=>{let a=r/6*Math.PI*2+Math.PI/6;return[new Zt(.007,0).translate(Math.cos(a)*t*.62,e+Math.sin(a)*t*.62,i-.002),Xy[r%Xy.length]]});return{name:`Rock-Rullen`,parts:[[X(.03,.07,.11,0,e-.005,-.04),Py],[X(.016,.012,.13,0,e+.035,-.08),Py],[Y(r,i,t,t,e),eb],...[r,i+.006].map(n=>[Y(n,n-.006,t+.002,t+.002,e),ry]),...a,[Y(-.075,n,.011,.011,e),eb],[Y(-.08,n+.09,.005,.005,e-.017),eb],[Y(n+.02,n,.0135,.0135,e),ry],[Y(n-.001,n-.003,.006,.006,e),xv],[X(.003,.012,.016,0,e+.016,n+.012),eb],[new Rn(.01,.034,.012).rotateX(.5).translate(0,e+.04,.022),Py],[iy([[-.002,.02],[.03,.03],[.06,.005],[.078,-.05],[.072,-.095],[.045,-.1],[.032,-.06],[.012,-.02]],.015,.004),eb],[iy([[.022,.012],[.05,0],[.064,-.05],[.058,-.086],[.045,-.088],[.035,-.055],[.018,-.018]],.0175,.003),tb],[X(.036,.016,.014,0,-.04,.048),Ky],...gy(eb),[new Dn(.008,.002,6,12).rotateY(Math.PI/2).translate(0,-.106,.058),eb],[new gr(.012,.06,8).rotateX(Math.PI).translate(0,-.143,.058),Ky],[new gr(.005,.014,8).rotateX(Math.PI).translate(0,-.179,.058),Gy]],glass:new cn}}var ib=()=>new cn,ab=`#16181b`;function ob(e,t,n,r){let i=t.clone().sub(e);return dy(new Rn(n,i.length(),r),i,e.clone().add(t).multiplyScalar(.5))}function sb(){return{name:`Däckjärnet`,parts:[[Y(.07,-.55,.016,.016,0),gv],[X(.026,.006,.05,0,0,.09),gv],[sy(-.075,.012,.018,.018,-.56),gv],[sy(-.08,-.07,.012,.012,-.56),xv]],glass:ib()}}function cb(){let e=-.32;return{name:`Hjulkorset`,parts:[[Y(.05,-.62,.012,.012,0),Py],[new R(.012,.012,.6,12).rotateZ(Math.PI/2).translate(0,0,e),Py],[Y(.06,-.08,.017,.017,0),ab],[Y(-.62,-.665,.02,.018,0),Ny],...[-1,1].map(t=>[new R(.019,.02,.045,12).rotateZ(Math.PI/2).translate(t*.32,0,e),Ny]),[X(.032,.032,.032,0,0,e),Ny],[Y(-.52,-.62,.0135,.0135,0),Ky],...[-1,1].map(t=>[new R(.0135,.0135,.1,12).rotateZ(Math.PI/2).translate(t*.25,0,e),Ky]),[sy(-.05,-.012,.002,.002,-.29000000000000004),yv],[X(.06,.06,.06,0,-.08,-.29000000000000004),Gy],...[-.015,.015].map(e=>[X(.012,.012,.002,e,-.08,-.259),Py])],glass:ib()}}function lb(){let e=new U(0,0,-.42),t=new U(0,0,-.72),n=new U(0,.1,-.57),r=new U(0,-.1,-.57);return{name:`Domkraften`,parts:[[Y(.05,-.07,.016,.016,0),ab],[Y(-.07,e.z,.008,.008,0),gv],[Y(e.z,t.z-.02,.011,.011,0),J],...[-.47,-.52,-.62,-.67].map(e=>[Y(e,e-.006,.015,.015,0),J]),...[[e,n],[n,t],[e,r],[r,t]].map(([e,t])=>[ob(e,t,.036,.012),ey]),...[e,t].map(e=>[new R(.014,.014,.05,10).rotateZ(Math.PI/2).translate(e.x,e.y,e.z),J]),[X(.07,.016,.1,0,n.y+.012,n.z),Py],[X(.09,.014,.24,0,r.y-.012,r.z),Py],[X(.03,.004,.12,0,r.y-.003,r.z),Ky]],glass:ib()}}function ub(){return{name:`Kammen`,parts:[[X(.01,.026,.42,0,.012,-.12),Ny],...Array.from({length:16},(e,t)=>[X(.008,.034,.006,0,-.018,-.09+-.23*t/15),Ny]),[X(.012,.03,.1,0,.012,.04),Py]],glass:ib()}}var db={1:()=>vy(1),2:()=>vy(2),3:()=>vy(3),4:()=>vy(4),r1:()=>yy(1),r2:()=>yy(2),r3:()=>yy(3),gp:()=>by(3,!0),g:Ty,s1:()=>xy(1),s2:()=>xy(2),s3:()=>xy(3),m1:()=>Sy(1),m2:()=>Sy(2),m3:()=>Sy(3),d1:()=>Vy(1),d2:()=>Vy(2),d3:Hy,k:Uy,j:Wy,mg:$y,rr:rb,tj:sb,hk:cb,dk:lb,km:ub,f1:()=>wy(1),f7:()=>wy(7)},fb=new s({color:new br(Sv).convertSRGBToLinear(),transparent:!0,opacity:Vv,depthWrite:!1});function pb(e){return mb((Object.hasOwn(db,e)?db[e]:db[1])())}function mb(e){let t=new V,n=new w(pt(e.parts),ee);return n.castShadow=!0,t.add(n),e.glass.getAttribute(`position`)?.count&&t.add(new w(e.glass,fb)),{name:e.name,model:t}}var hb=`#806a55`,gb=`#574a40`,_b=`#c8bfae`,vb=`#c9b48e`,yb=[[.75,.85,1.9,0,1.45,-.15,hb],[.7,.3,.7,0,1.95,.45,gb],[.5,.55,.5,0,1.85,.95,gb],[.38,.4,.55,0,1.8,1.38,hb],[.34,.34,.32,0,1.72,1.75,gb],[.12,.28,.12,0,1.45,1.25,gb],...le([.08,.18,.06,.2,2.08,1.2,hb]),...le([.35,.07,.08,.3,2.12,1.2,vb]),...le([.22,.13,.1,.3,2,1.06,gb]),[.4,.14,.42,.62,2.21,1.15,vb],[.08,.14,.08,.82,2.33,1.3,vb],[.08,.14,.08,.82,2.33,1.12,vb],[.08,.14,.08,.78,2.33,.96,vb],[.34,.12,.36,-.59,2.2,1.17,vb],[.08,.12,.08,-.76,2.3,1.28,vb],[.08,.12,.08,-.76,2.3,1.08,vb],...le([.2,.5,.24,.24,.85,.5,hb]),...le([.2,.5,.24,.24,.85,-.8,hb]),...le([.14,.62,.16,.24,.31,.5,_b]),...le([.14,.62,.16,.24,.31,-.8,_b]),...le([.17,.1,.21,.24,.05,.52,gb]),...le([.17,.1,.21,.24,.05,-.78,gb]),[.12,.16,.06,0,1.72,-1.13,gb]],bb=.375,xb=yb.map(([e,t,n,r,i,a,o])=>[e,t,n,r,i,a-bb,o]);Math.max(...xb.map(([,,e,,,t])=>Math.abs(t)+e/2));var Sb=e=>[e,[e[0],e[1],e[2],-e[3],e[4],e[5],e[6]]],Cb={SKATA:`skata`,GRASAND:`grasand`,TRANA:`trana`,HAVSORN:`havsorn`,ALG:`alg`,HOFMASTAREN:`hofmastaren`},wb=`#33373f`,Tb=`#9a9c98`,Eb=`#2b2f36`,Db=`#3a3d44`,Ob={[Cb.HOFMASTAREN]:{name:`Hofmästaren`,scale:1.1,parts:[[.13,.16,.13,0,.14,0,Tb],[.09,.1,.012,0,.17,.071,er],[.075,.028,.014,0,.222,.083,Qt],[.024,.032,.014,0,.222,.085,`#b85a22`],[.09,.06,.09,0,.245,.015,wb],[.1,.1,.11,0,.32,.025,wb],[.04,.032,.06,0,.33,.105,Eb],[.022,.02,.04,0,.338,.15,Eb],...Sb([.025,.15,.16,.0775,.165,-.025,wb]),...Sb([.03,.12,.03,.025,.075,-.085,wb]),...Sb([.02,.06,.02,.03,.03,.005,Db]),...Sb([.035,.012,.06,.03,.006,.02,Db])]},[Cb.SKATA]:{name:`Skata`,scale:1.5,parts:[[.16,.15,.26,0,.19,0,`#33373f`],[.17,.1,.18,0,.145,.03,`#eeeae0`],...Sb([.02,.06,.14,.106,.22,-.01,`#eeeae0`]),...Sb([.025,.1,.22,.09,.2,-.05,`#34415a`]),[.11,.11,.11,0,.3,.14,`#33373f`],[.03,.03,.07,0,.29,.225,`#2b2f36`],[.045,.006,.045,0,.285,.265,`#b8bcc0`],[.05,.025,.36,0,.23,-.3,`#2f4a52`],[.075,.025,.1,0,.24,-.45,`#2f4a52`],...Sb([.02,.12,.02,.04,.06,0,`#33373f`])]},[Cb.GRASAND]:{name:`Gräsand`,scale:1.4,parts:[[.26,.2,.5,0,.04,0,`#a7a59c`],[.24,.16,.12,0,.08,.22,`#8a6a50`],[.2,.12,.12,0,.09,-.23,`#33373f`],[.16,.04,.08,0,.12,-.3,`#e8e4da`],[.03,.06,.03,0,.18,-.25,`#33373f`],[.03,.03,.06,0,.22,-.22,`#33373f`],...Sb([.03,.1,.3,.13,.1,-.03,`#8f8a82`]),[.12,.025,.12,0,.2,.22,`#eeeae0`],[.1,.08,.1,0,.25,.23,`#2c5e45`],[.12,.12,.16,0,.33,.25,`#2c5e45`],[.07,.03,.1,0,.31,.37,`#d9b84a`]]},[Cb.TRANA]:{name:`Trana`,scale:1.3,parts:[...Sb([.03,.78,.03,.06,.39,0,`#3a3d44`]),...Sb([.05,.02,.12,.06,.01,.04,`#3a3d44`]),[.3,.3,.6,0,.92,-.02,`#9aa0a6`],...Sb([.04,.24,.5,.16,.95,-.04,`#8f949a`]),[.32,.2,.26,0,.86,-.34,`#5d6268`],[.09,.3,.1,0,1.18,.24,`#9aa0a6`],[.08,.26,.08,0,1.45,.27,`#33373f`],...Sb([.02,.22,.05,.045,1.46,.27,`#eeeae0`]),[.09,.09,.13,0,1.62,.3,`#33373f`],[.03,.03,.14,0,1.61,.43,`#6a6e72`]]},[Cb.HAVSORN]:{name:`Havsörn`,scale:1.4,lift:2.2,parts:[[.3,.26,.8,0,0,0,`#5b4636`],[.2,.2,.24,0,.04,.48,`#c9b99a`],[.08,.1,.14,0,0,.64,`#d6b545`],[.34,.05,.3,0,0,-.52,`#ece8e0`],...Sb([.9,.06,.62,.6,.04,.02,`#5b4636`]),...Sb([.5,.05,.5,1.3,.06,0,`#4a392c`]),...Sb([.18,.03,.08,1.64,.07,.16,`#3a2e26`]),...Sb([.18,.03,.08,1.64,.07,.04,`#3a2e26`]),...Sb([.18,.03,.08,1.64,.07,-.08,`#3a2e26`]),...Sb([.08,.06,.1,.08,-.15,-.25,`#d6b545`])]},[Cb.ALG]:{name:`Älg`,scale:1,parts:xb}},kb=Object.keys(Ob),Ab=e=>Ob[e].name;function jb(e){let t=Ob[e],n=new V,r=new w(l(t.parts),ee);return r.scale.setScalar(t.scale),r.position.y=t.lift??0,n.add(r),n}var Z={NOTES:`notes`,BASS:`bass`,DUNK:`dunk`,BURP:`burp`,FART:`fart`,HORN:`horn`,SING:`sing`},Mb={SOFT:`soft`,COMIC:`comic`,INKED:`inked`},Nb={[Mb.SOFT]:`See-through boxes`,[Mb.COMIC]:`Comic stickers`,[Mb.INKED]:`Inked boxes`},Pb={[An.EPA_SHORT]:[{kind:Z.NOTES,at:[-.235,1.3,.2]}],[An.EPA_KID]:[{kind:Z.BASS,at:[-.33,1.05,.3],armed:!0}],[An.EPA]:[{kind:Z.DUNK,at:[-.27,.895,.29],armed:!0}],[An.RAGGARE]:[{kind:Z.BURP,at:[.03,1.64,.16]}],[An.RAGGARE_CONNY]:[{kind:Z.FART,at:[0,.82,-.2]}],[An.RAGGARE_FUSION]:[{kind:Z.HORN,at:[-.45,2.33,.24]}],[An.RAGGARE_LEGEND]:[{kind:Z.SING,at:[-.32,1.75,.42],unarmed:!0},{kind:Z.SING,at:[.3,.945,.49],armed:!0}]},Fb=[g,`#f4f1ea`],Ib=[`#f2f0ea`,`#b5562a`,`#7d6a86`,g],Lb=e=>e===Z.NOTES||e===Z.SING,Rb=g,zb={[Z.BURP]:`#b9b27a`,[Z.FART]:`#a39463`,[Z.HORN]:`#c4bb83`},Bb={[Z.BASS]:Rb,[Z.DUNK]:Rb,[Z.BURP]:`#b5562a`,[Z.FART]:`#b5562a`,[Z.HORN]:`#b5562a`,[Z.SING]:`#b5562a`},Vb={[Z.BASS]:[`DUNK!`,`BOM!`,`WUMM!`],[Z.DUNK]:[`DUNKA!`,`BOM BOM!`,`DUNK!`,`WUMM!`],[Z.BURP]:[`RAAAP!`,`BÖÖRP!`,`RAP!`],[Z.FART]:[`PRUTT!`,`PRRRT!`,`PFFT!`],[Z.HORN]:[`TUUUT!`,`HONK!`,`TUUT-TUT!`],[Z.SING]:[`WOP-BOP!`,`JA MÄN!`,`ROCK!`]},Hb=1.8,Ub=e=>e===Z.BASS||e===Z.DUNK,Wb=e=>e===Z.BURP||e===Z.FART||e===Z.HORN,Gb={PERIOD_S:4.2,LIFE_S:1.8,PIECES:6,SPREAD_S:.5},Kb={[Z.NOTES]:{PERIOD_S:2.4,LIFE_S:2.2,PIECES:5,SPREAD_S:2.4},[Z.BASS]:{PERIOD_S:2.6,LIFE_S:.9,PIECES:3,SPREAD_S:.3},[Z.DUNK]:{PERIOD_S:2.2,LIFE_S:.6,PIECES:4,SPREAD_S:1.2},[Z.BURP]:Gb,[Z.FART]:{...Gb,PERIOD_S:10,LIFE_S:2.2,PIECES:7,SPREAD_S:.7},[Z.HORN]:{...Gb,PERIOD_S:3.4,LIFE_S:1.4},[Z.SING]:{PERIOD_S:2.8,LIFE_S:.9,PIECES:8,SPREAD_S:.5}},qb={[Z.FART]:2.1},Jb=.9,Yb=[[.07,.05,.025,0,0,0,`#000`],[.016,.15,.016,.03,.075,0,`#000`],[.05,.016,.016,.05,.14,0,`#000`]],Xb=(e,t)=>[[e,t,t,0,e/2,0,Rb],[e,t,t,0,-e/2,0,Rb],[t,e,t,e/2,0,0,Rb],[t,e,t,-e/2,0,0,Rb]],Zb=(e,t)=>e.map(e=>[...e.slice(0,6),t]),Qb=e=>e===Z.SING?Ib:Fb,$b=(e,t)=>Lb(e)?Zb(Yb,Qb(e)[t%Qb(e).length]):Ub(e)?Xb(.3,.025):[[.08,.08,.08,0,0,0,zb[e]]],ex=new Map;function tx(e,t,n){let r=$b(e,t),i=JSON.stringify(r),a=ex.get(i)??l(r);ex.set(i,a);let o=new w(a,n?ee:new s({vertexColors:!0,transparent:!0,depthWrite:!1}));return o.castShadow=n,o.receiveShadow=!0,o.userData.shared=!0,o.userData.owned=n?[]:[o.material],o}var nx=`#d42a1e`,rx=`#ff6a2a`;function ix(e,t,n){let r=e=>[0,1,2].map(t=>{let n=Math.PI/2+t/3*Math.PI*2;return new Pe(Math.cos(n)*e,Math.sin(n)*e)}),i=new jn(r(e));return i.holes.push(new st(r(t).reverse())),new oe(i,{depth:n,bevelEnabled:!1}).translate(0,0,-n/2)}var ax=null;function ox(e){ax??=pt([[ix(.5,.38,.06),nx],[ix(.38,.29,.05),rx]]);let t=new w(ax,ee);return t.userData.sizeM=e,t.userData.shared=!0,t.userData.owned=[],t}var sx=[`#b5562a`,`#f2f0ea`,`#ffffff`,`#b5562a`],cx=[g,g,`#ffffff`,g,g],lx={[Z.DUNK]:{COLOURS:cx,DIR:[0,.05,1],COUNT:7,SPREAD_RAD:.28,LENGTH_M:1.4,WIDTH_M:.05,LIFE_S:.28,BEATS_S:[0,.3,.6,.9]},[Z.BASS]:{COLOURS:cx,DIR:[0,0,1],COUNT:10,SPREAD_RAD:.32,LENGTH_M:1.6,WIDTH_M:.05,LIFE_S:.35},[Z.BURP]:{COLOURS:sx,DIR:[0,.25,1],COUNT:8,SPREAD_RAD:.4,LENGTH_M:.9,WIDTH_M:.04,LIFE_S:.5},[Z.FART]:{COLOURS:sx,DIR:[0,-.2,-1],COUNT:7,SPREAD_RAD:.45,LENGTH_M:.8,WIDTH_M:.045,LIFE_S:.55},[Z.SING]:{COLOURS:[`#f2f0ea`,`#b5562a`,`#ffffff`,`#7d6a86`,g],DIR:[0,.05,1],COUNT:8,SPREAD_RAD:.35,LENGTH_M:1.4,WIDTH_M:.045,LIFE_S:.35,BEATS_S:[0,.25]},[Z.HORN]:{COLOURS:sx,DIR:[0,.1,1],COUNT:10,SPREAD_RAD:.3,LENGTH_M:1.3,WIDTH_M:.045,LIFE_S:.45}},ux=(e,t)=>Lb(e)?tx(e,t,!0):Ub(e)?ox(.34):X_(U_(zb[e]),.16),dx=`#7d8a2e`,fx=`#5f5a22`,px={RANGE_M:4,HALF_ANGLE_RAD:Math.PI/6,WIND_UP_S:.8,GROW_S:.15,GONE_S:.4},mx={RADIUS_M:1.25,HEIGHT_M:1.2,BEHIND_M:.6,HOLD_S:8,THIN_S:2,END_SCALE:.6,FLIES:2},hx=(e,t)=>new y({color:H(e),transparent:!0,opacity:t,depthWrite:!1,side:2});function gx(e){let{RANGE_M:t,HALF_ANGLE_RAD:n}=px,r=hx(dx,.25),i=new w(new Tr(t,16,Math.PI/2-n,n*2).rotateX(Math.PI/2),r),a=hx(dx,.4),o=new w(new gr(t*Math.tan(n),t,20,1,!0).rotateX(-Math.PI/2).translate(0,0,t/2).scale(1,.5,1),a);return i.position.y=.02-e[1],{parts:[i,o],tick:(e,t)=>{let n=e>t-px.WIND_UP_S,s=e<px.GONE_S;if(i.visible=n||s,r.opacity=n?.25*((e-(t-px.WIND_UP_S))/px.WIND_UP_S):.3,o.visible=s,!s)return;let c=Z_(Math.min(1,e/px.GROW_S));o.scale.set(c,c,c),a.opacity=.4*Math.min(1,(px.GONE_S-e)/.15)}}}function _x(e){let{RADIUS_M:t,HEIGHT_M:n,HOLD_S:r,THIN_S:i,END_SCALE:a}=mx,o=new V,c=hx(dx,.28),u=new w(new Zn(t,20,8,0,Math.PI*2,0,Math.PI/2).scale(1,n/t,1),c),d=new w(new xe(t-.08,t+.04,40).rotateX(-Math.PI/2).translate(0,.015,0),new s({color:H(fx)})),f=[0,1,2,3].map(()=>X_(U_(zb[Z.FART]),.35)),p=Array.from({length:mx.FLIES},()=>new w(l([[.03,.02,.04,0,0,0,`#151515`]]),ee));return o.position.set(0,-e[1],-mx.BEHIND_M),o.add(u,d,...f,...p),{parts:[o],tick:(e,s,l)=>{if(o.visible=e<r,!o.visible)return;let m=Math.max(0,(e-(r-i))/i),h=Math.min(1,e/.3)*(1-m*(1-a));u.scale.setScalar(h),d.scale.setScalar(h),c.opacity=.28*(1-m*.6);for(let n=0;n<f.length;n++){let r=e*.35+n/f.length*Math.PI*2;f[n].position.set(Math.cos(r)*t*h,.18+Math.sin(e*2+n)*.04,Math.sin(r)*t*h)}for(let e=0;e<p.length;e++){let t=l*(5+e)+e*Math.PI;p[e].position.set(Math.cos(t)*.35,n*h+.25+Math.sin(l*13+e)*.05,Math.sin(t*1.3)*.3)}}}}function vx({kind:e,at:t},n){let r=new V,i=Kb[e],a=n===Mb.COMIC,o=n!==Mb.SOFT,s=o,c=[];r.position.set(...t);for(let t=0;t<i.PIECES;t++){let i=a?ux(e,t):tx(e,t,n!==Mb.SOFT);c.push(i),r.add(i)}let l=s?(Vb[e]??[]).map(t=>X_(W_(t,Bb[e]??Rb),.5)):[],u=s?lx[e]:void 0,d=u?Y_(u):null;for(let e of l)e.renderOrder=2;r.add(P_(N_.WORDS,l),P_(N_.RAYS,d?d.list.map(e=>e.mesh):[]));let f=e===Z.BURP?gx(t):e===Z.FART?_x(t):null;f&&r.add(...f.parts);let p=-1,m=e===Z.FART?-1:1,h=(t,n,r,s)=>{let c=Math.min(1,r/.12),l=Math.min(1,(1-r)/.4),u=n%2?1:-1,d=o?nv(s,n):0,f=1;if(e===Z.SING){let e=(n/(i.PIECES-1)-.5)*1.1;t.position.set(Math.sin(e)*Z_(r)*.9,Math.sin(r*7+n)*.06+Z_(r)*.15,Z_(r)*2.2),t.rotation.set(0,e,r*6*(n%2?1:-1)+d*tv),f=1.3}else if(e===Z.NOTES)t.position.set(Math.sin(r*6+n)*.12,Z_(r)*.8,Z_(r)*.35),t.rotation.z=Math.sin(r*5+n)*.4+d*tv*2,f=o?1:.4+.6*c;else if(Ub(e))t.position.set(0,0,Z_(r)*1.4),t.rotation.set(Math.sin(r*4+n)*.35,Math.sin(r*3+n*2)*.45,d*tv),f=.8+Z_(r)*1.8;else{let o=(n/i.PIECES-.5)*.3,s=e===Z.FART?r*.1-r*r*.05:r*.35;t.position.set(o+u*r*.12,s,m*Z_(r)*.55),a||t.rotation.set(r*2+n,r*1.5+n*.7,d*tv),f=.6+Z_(r)*Hb}let p=(t.userData.sizeM??1)*f*(o?Q_(r)*(1+d*ev*2):1);t.scale.set(p,p,p),o||(t.material.opacity=c*l*(Wb(e)?.85:1))};return r.userData.tick=t=>{let n=(t+(qb[e]??0))%i.PERIOD_S,r=Math.floor((t+(qb[e]??0))/i.PERIOD_S);r!==p&&d&&d.roll((r+1)*7919+e.length*31),p=r,f?.tick(n,i.PERIOD_S,t);let a=l.length?l[F_(r,l.length)]:null;for(let e of l)e.visible=!1;for(let r=0;r<c.length;r++){let a=c[r],o=(n-r/i.PIECES*i.SPREAD_S)/i.LIFE_S,s=e===Z.NOTES?(o%1+1)%1:o;a.visible=s>=0&&s<=1,a.visible&&h(a,r,s,t)}if(a){let r=n/Jb,i=a.userData.sizeM*Q_(Math.min(r,1))*(1+nv(t,7)*ev);a.visible=r<=1,a.scale.set(i,i*.75,1),a.position.set(e===Z.FART?-.25:.25,.3+r*.08,m*.1)}if(u&&d)for(let e of d.list){let t=(n-e.delay)/u.LIFE_S,r=Z_(Math.min(1,Math.max(0,t*1.6))),i=Z_(Math.min(1,Math.max(0,(t-.3)/.7))),a=Math.max((r-i)*e.reach,.001),o=e.width*(1-i*.6);e.mesh.visible=t>=0&&t<=1,e.mesh.position.copy(e.dir).multiplyScalar(i*e.reach),e.mesh.scale.set(o,a,o)}},r}var yx={MUSIC:`music`,BASS:`bass`,GAS:`gas`,SHOTS:`shots`,KNOCKOUT:`knockout`},bx={[yx.MUSIC]:`Music (the DJ, Freddie)`,[yx.BASS]:`Bass (the Dunkens)`,[yx.GAS]:`Gas (burps, farts, the horn)`,[yx.SHOTS]:`Shots (the guns)`,[yx.KNOCKOUT]:`Knockout`},xx={[Z.NOTES]:yx.MUSIC,[Z.BASS]:yx.BASS,[Z.DUNK]:yx.BASS,[Z.BURP]:yx.GAS,[Z.FART]:yx.GAS,[Z.HORN]:yx.GAS,[Z.SING]:yx.MUSIC};function Sx(e,t,n,r){let i=(Pb[e]??[]).filter(e=>(!e.armed||t)&&!(e.unarmed&&t)&&r(xx[e.kind]));if(!i.length)return null;let a=new V,o=i.map(e=>vx(e,n));return a.add(...o),a.userData[rv]=e=>{for(let t of o)t.userData.tick(e)},a}var Cx={PERIOD_S:3.2,OUT_S:[.08,2.4],STAR_ORBIT_M:.24,STAR_LIFT_M:.1,STAR_TURN_RAD_S:4.5},wx={COLOURS:[`#fff3b0`,`#ffffff`,`#fff3b0`],DIR:[0,1,.35],COUNT:12,SPREAD_RAD:1.3,LENGTH_M:.55,WIDTH_M:.035,LIFE_S:.3},Tx=()=>B_(`star`,e=>V_(e,`#ffd93b`,[e=>{for(let t=0;t<=10;t++){let n=-Math.PI/2+t/10*Math.PI*2,r=t%2?46:110;e.lineTo(128+Math.cos(n)*r,128+Math.sin(n)*r)}}])),Ex=new s({vertexColors:!0,transparent:!0});function Dx([e,t,n,r,i,a,o]){let s=new V,c=i+t/2,l=Y_(wx),u=[0,1,2].map(()=>X_(Tx(),.17)),d=i+t*.1,f=a+n/2,p=new w(pt([-1,1].flatMap(n=>{let i=r+n*e*.21;return[[new Rn(e*.26,t*.2,.004).translate(i,d,f+.013),o],...[-1,1].map(t=>[new Rn(e*.22,e*.05,.004).rotateZ(t*Math.PI/4).translate(i,d,f+.017),R_])]})),Ex);for(let e of l.list)e.mesh.position.set(r,c,a);s.add(P_(N_.RAYS,l.list.map(e=>e.mesh))),p.receiveShadow=!0,p.userData.shared=!0,p.userData.owned=[p.geometry],s.add(...u,p);let m=-1;return s.userData[rv]=e=>{let t=e%Cx.PERIOD_S,n=Math.floor(e/Cx.PERIOD_S),i=t>=Cx.OUT_S[0]&&t<=Cx.OUT_S[1];n!==m&&l.roll(n*7919+13),m=n;for(let e of l.list){let n=(t-e.delay)/wx.LIFE_S,i=Z_(Math.min(1,Math.max(0,n*1.6))),o=Z_(Math.min(1,Math.max(0,(n-.3)/.7))),s=e.width*(1-o*.6);e.mesh.visible=n>=0&&n<=1,e.mesh.position.set(r,c,a).addScaledVector(e.dir,o*e.reach),e.mesh.scale.set(s,Math.max((i-o)*e.reach,.001),s)}for(let n=0;n<u.length;n++){let o=u[n],s=e*Cx.STAR_TURN_RAD_S+n/3*Math.PI*2,l=t-Cx.OUT_S[0],d=Cx.OUT_S[1]-t,f=l<.2?Q_(l/.2*.16)/1.2*1.2:d<.12?d/.12:1,p=o.userData.sizeM*f*(1+nv(e,20+n)*ev);o.visible=i,o.position.set(r+Math.cos(s)*Cx.STAR_ORBIT_M,c+Cx.STAR_LIFT_M+Math.sin(s*2)*.02,a+Math.sin(s)*Cx.STAR_ORBIT_M),o.scale.set(p,p,1)}p.visible=i},s}var Ox=`#284670`,kx=`#8d9196`,Ax=`#c9bb98`,jx=`#5a4a3a`,Mx=`#f4f1e6`,Nx=[.27,.27,.27,0,1.62,0,Ue],Px=[.19,.68,.21,0,-.34,0,ts],Fx=[.21,.13,.2,0,-.735,-.005,Oe],Ix=[.2,.085,.11,0,-.7575,.13,Oe],Lx=le([.14,.38,.2,.345,1.25,.06,ts]),Rx=[.29,.11,.29,0,1.785,0,Qo],zx=[.31,.12,.1,0,1.5,.17,$o],Bx=[.24,.21,.08,0,1.34,.18,$o],Vx={...cs,id:`plat-pelle-detailed`,body:{...cs.body,leg:[Px,[.23,.06,.25,0,-.64,0,ns],Fx,Ix,[.226,.03,.3,0,-.785,.04,jx]],body:[[.55,.66,.28,0,1.125,0,ts],[.48,.28,.14,0,.92,.19,ts],...Lx,[.62,.12,.15,-.07,1.1,.19,ts],[.1,.11,.08,.27,1.1,.2,Ue],[.62,.12,.15,.07,1.17,.23,ts],[.1,.11,.1,-.27,1.19,.21,Ue],[.035,.03,.06,-.235,1.26,.22,Ue],[.04,.135,.165,-.22,1.17,.23,ns],[.13,.13,.02,.13,.38,.115,rs],[.33,.04,.27,0,1.475,-.01,ns],[.11,.12,.01,.19,1.33,.145,Ox],[.025,.09,.025,.215,1.395,.1625,Mx],[.02,.25,.01,0,.91,.265,kx],[.02,.22,.12,-.285,.76,0,Ax],[.13,.06,.13,0,1.47,0,Ue],Nx,...le([.025,.07,.05,.1375,1.62,.005,Ue]),Rx,[.29,.03,.13,0,1.76,.205,Qo],[.27,.03,.04,0,1.745,.29,Qo],[.1,.05,.01,0,1.8,.15,rs],[.06,.012,.005,0,1.802,.1575,I],zx,Bx,[.18,.04,.04,0,1.565,.205,$o],...le([.025,.185,.09,.1345,1.6375,.085,$o])]},face:{...cs.face,browW:.25}},Hx=(e,t)=>e.slice(0,3).every((e,n)=>e===t[n])&&e[6]===t[6],Ux=[[Nx,[1,.88]],[Px,[1,.9]],...Lx.map(e=>[e,[1,.9]]),[Rx,[.88,1],[.88,1]],[Fx,[.9,1],[.9,1]],[Ix,[.8,1],[.8,1]],[zx,[1,.85]],[Bx,[1,.8]]];function Wx(e){return pt(e.map(e=>{let[t,n,r,i,a,o,s]=e,c=new Rn(t,n,r),l=Ux.find(([t])=>Hx(e,t));return l&&mr(c,l[1],l[2]),[c.translate(i,a,o),s]}))}function Gx(){let e=Wx(Ie(E(Vx)));hn(e,Vx.grime,cs.id.length);let t=new w(e,ee);t.castShadow=!0,t.userData[qn]=!0;let n=new V;return n.add(t),n}var Kx=`kaparen`,qx=`knallen-shop`,Jx=`knallen-cards`,Yx=`crew`,Xx={[Xn.HANG]:{name:`EPA-gänget at their spot`,note:`The three in the arc behind their EPA’s boot, where the game’s crew rules put them (?lab=crews)`,caption:`EPA-gänget hanging at their spot behind Hemköp, placed by the game’s own crew rules, by their gang EPA`},[Xn.BOARD]:{name:`EPA-gänget getting in`,note:`Halfway from the arc to their doors, as the game walks them when they set off on a lap`,caption:`EPA-gänget halfway to their doors, setting off on a lap, each round the back to the door on their own side`},[Xn.TAILGATE]:{name:`EPA-gänget on the tailgate`,note:`A pose the game doesn’t do yet: sat on the tailgate, leant on the car, the speaker on the roof`,caption:`Not in the game yet: the girl on the tailgate, the tall one leant on the corner, the DJ’s speaker up on the roof`}},Q=An,Zx=new URLSearchParams(location.search),Qx=`traktor`,$x=[...Pn.map(e=>({id:e.id,name:e.name})),{id:Qx,name:c.traktor.name}],eS=Object.keys(k_),tS=e=>e[0].toUpperCase()+e.slice(1).replaceAll(`-`,` `);function nS(e){let t=k_[e](),n=new V;return n.add(new w(t.body,new s({vertexColors:!0}))),t.glass&&n.add(new w(t.glass,new s({vertexColors:!0}))),n}var rS=[[`lamp-arm`,-6.5],[`bench-wood`,-4.6],[`bin-green`,-3.4],[`mailbox-stand-3`,8.4],[`silage-bale-white`,10.4]],iS={PEOPLE:`people`,ANIMALS:`animals`,WEAPONS:`weapons`,PROPS:`props`,SCENES:`scenes`},aS={[iS.PEOPLE]:`People`,[iS.ANIMALS]:`Animals`,[iS.WEAPONS]:`Weapons`,[iS.PROPS]:`Props`,[iS.SCENES]:`Scenes`},oS={DRAFT:`draft`,IN_GAME:`in-game`,SKETCH:`sketch`},sS={[oS.DRAFT]:`Draft`,[oS.IN_GAME]:`In the game`,[oS.SKETCH]:`Sketch`},cS=`all`,lS={[iS.PEOPLE]:`docs/plans/npc-drafts/people-model.ts`,[iS.ANIMALS]:`docs/plans/npc-drafts/animals-model.ts`,[iS.WEAPONS]:`docs/plans/paintball-pistol/pickadoll-model.ts`,[iS.PROPS]:`src/world/mesh/street-furniture.ts`,[iS.SCENES]:`docs/plans/npc-drafts/preview.html`},uS=[[`Jaktlaget`,[Q.JAGARE,Q.JAGARE_SHORT]],[`EPA-gänget`,[Q.EPA_GIRL,Q.EPA,Q.EPA_KID,Q.EPA_SHORT]],[`Raggarna`,[Q.RAGGARE_BRUD,Q.RAGGARE,Q.RAGGARE_CONNY,Q.RAGGARE_FUSION,Q.RAGGARE_LEGEND]],[`Pigga Pensionärer`,[Q.PENSIONER,Q.PENSIONER_MAN]],[`Kiosken`,[Q.KIOSK_KEEPER,Q.KIOSK_KEEPER_NIGHT]],[`Polisen`,[Q.POLICE_DONK,Q.POLICE_DUNK,Q.POLICE_LOCAL,Q.POLICE_CITY,Q.POLICE_RIOT,Q.POLICE_SWAT,Q.LANDSFISKAL,Q.P_VAKT]],[`The crowd`,[Q.JOGGER,Q.PRAM_PARENT,Q.FARMER,Q.JKPG,Q.CHILD]],[`On the road`,[Q.KNALLEN,Q.DRAGEN]],[`Player characters`,[Q.KAPAREN]]],dS={[Q.RAGGARE_LEGEND]:`Also a Pigga Pensionär`,[Q.RAGGARE_FUSION]:`Wagge and Conny fused`,[Q.KIOSK_KEEPER_NIGHT]:`After dark`,[Q.POLICE_LOCAL]:`One star`,[Q.POLICE_CITY]:`Two stars`,[Q.POLICE_RIOT]:`Three stars`,[Q.P_VAKT]:`Not police`,[Q.POLICE_DONK]:`Before the stars`,[Q.POLICE_DUNK]:`Before the stars`,[Q.POLICE_SWAT]:`When Värnamo doesn't come`,[Q.LANDSFISKAL]:`For unpaid fines`,[Q.KAPAREN]:`Left Jaktlaget for the woods; rides for his own pirate crew`,[Q.KNALLEN]:`A pedlar from Borås on a round of the village; armed, his staff`,[Q.DRAGEN]:`Knallen's old bandmate; plays at his stops`},fS=[[`Pistol`,`Kiosken`,[[`1`,`Tier 1`],[`2`,`Tier 2`],[`3`,`Tier 3`],[`4`,`Trisspuffran`,!0]]],[`Rifle`,`Jaktlaget`,[[`r1`,`Tier 1`],[`r2`,`Tier 2`],[`r3`,`Tier 3`],[`gp`,`Guldärtpuffran`,!0]]],[`Sprayer`,`Skroten`,[[`s1`,`Tier 1`],[`s2`,`Tier 2`],[`s3`,`Tier 3`]]],[`Dunken`,`EPA-gänget`,[[`d1`,`Tier 1`],[`d2`,`Tier 2`],[`d3`,`Tier 3 · Basbazookan`]]],[`Dans`,`Moheda’s raggare`,[[`k`,`Kassettbandaren`],[`j`,`Ljuva åren`,!0]]],[`Crossbow`,`Jaktlaget`,[[`g`,`Gamla Bettan`,!0]]],[`Revolver`,`Freddie För Tusan`,[[`rr`,`Rock-Rullen`,!0]]],[`Minigun`,`no gang yet`,[[`mg`,`Minigun`]]],[`Shovel`,`Smedjan`,[[`m1`,`Tier 1`],[`m2`,`Tier 2`],[`m3`,`Tier 3`]]],[`Garage`,`Raggarna`,[[`tj`,`Tier 1 · Däckjärnet`],[`hk`,`Tier 2 · Hjulkorset`],[`dk`,`Tier 3 · Domkraften`],[`km`,`Kammen`]]],[`Fotanglar`,`Skroten`,[[`f1`,`One`],[`f7`,`On the road`]]]],pS=[...uS.flatMap(([e,t])=>t.map(t=>({id:`p:${t}`,name:yr(t),category:iS.PEOPLE,family:e,status:oS.DRAFT,kind:t,note:dS[t]}))),{id:`pelle`,name:`Plåt-Pelle`,category:iS.PEOPLE,family:`Skroten`,status:oS.IN_GAME,source:`src/game/render/skroten.ts`,note:`As the game draws him, with the cast’s builder (src/game/cast/plat-pelle.ts)`},{id:`pelle-detailed`,name:`Plåt-Pelle · detailed`,category:iS.PEOPLE,family:`Skroten`,status:oS.DRAFT,source:`docs/plans/npc-drafts/pelle-detailed.ts`,note:`A proposal for #298: more detail up close and softer edges per part`},{id:`pelle-both`,name:`Plåt-Pelle, in the game and detailed`,category:iS.SCENES,family:`Skroten`,status:oS.DRAFT,note:`The same man from 20 m; the detail is for talking distance`},...[[`now`,`Today’s one body`],[`a`,`A · Tidier boxes`],[`b`,`B · Toy figures`],[`c`,`C · Pixel skins`]].map(([e,t])=>({id:`v:${e}`,name:t,category:iS.PEOPLE,family:`Earlier sketches`,status:oS.SKETCH})),...kb.map(e=>({id:`a:${e}`,name:Ab(e),category:iS.ANIMALS,family:`Style samples`,status:oS.DRAFT})),...fS.flatMap(([e,t,n])=>n.map(([n,r,i])=>({id:`w:${n}`,name:r,category:iS.WEAPONS,family:e,maker:t,legendary:i,status:oS.DRAFT,gun:n}))),...eS.map(e=>({id:`prop:${e}`,name:tS(e),category:iS.PROPS,family:tS(e.split(`-`)[0]),status:oS.IN_GAME})),...$x.map(e=>({id:`ctx:${e.id}`,name:`By the ${e.name}`,category:iS.SCENES,family:`Street scenes`,status:oS.DRAFT,note:`Three villagers, a house and street props beside one of the game’s cars`})),{id:Kx,name:`Kaparen and his crosser`,category:iS.SCENES,family:`Player characters`,status:oS.DRAFT,note:`The game’s Husqvarna in camo, specced up, with the crew’s flag on a whip`},{id:qx,name:`Knallen’s shop at a stop`,category:iS.SCENES,family:`On the road`,status:oS.DRAFT,note:`The pack off, the rug out and the goods on it, Dragen beside him; the day’s find in gold on a crate`},{id:Jx,name:`Knallen and Dragen at cards`,category:iS.SCENES,family:`On the road`,status:oS.DRAFT,note:`The pack laid down for a table, poker by the lamp; Dragen has an ace up his sleeve`},...Object.entries(Xx).map(([e,{name:t,note:n}])=>({id:`${Yx}:${e}`,name:t,category:iS.SCENES,family:`Crews`,status:e===Xn.TAILGATE?oS.SKETCH:oS.DRAFT,note:n}))],mS=new Map(pS.map(e=>[e.id,e])),hS=Ye(`d`);function gS(e){let t=e.filter(e=>e.kind).map(e=>e.kind);if(t.length>1)return`g:${[...hS.filter(e=>t.includes(e)),...t.filter(e=>!hS.includes(e))].join(`,`)}`;for(let t of[`a:`,`prop:`])if(e.length>1&&e.every(e=>e.id.startsWith(t)))return`${t}${e.map(e=>e.id.slice(t.length)).join(`,`)}`;return null}var _S=gS(pS.filter(e=>e.kind)),vS=new Map([[_S,`Everyone`]]),yS=new Set([Q.KIOSK_KEEPER,Q.KNALLEN]),bS={[Q.JAGARE]:{hand:[-.4,.84,.05],gun:`r3`},[Q.JAGARE_SHORT]:{hand:[-.26,.72,.05],gun:`r1`},[Q.EPA_GIRL]:{hand:[-.3,.83,.05],gun:`d1`},[Q.EPA]:{hand:[-.27,.82,.05],gun:`d2`},[Q.EPA_KID]:{hand:Cr(Q.EPA_KID),gun:`d3`},[Q.RAGGARE_LEGEND]:{hand:[.3,.9,.15],gun:`rr`},[Q.RAGGARE]:{hand:Ot(Q.RAGGARE),gun:`hk`},[Q.RAGGARE_CONNY]:{hand:Ot(Q.RAGGARE_CONNY),gun:`dk`},[Q.RAGGARE_BRUD]:{hand:Ot(Q.RAGGARE_BRUD),gun:`km`}},xS={OWN:`own`,NONE:`none`},SS=fS.flatMap(([,,e])=>e.map(([e])=>e));function CS(e){return $.weapon===xS.NONE?{held:null}:$.weapon===xS.OWN?{held:bS[e]?{...bS[e],own:!0}:yS.has(e)?{own:!0}:null}:{held:{gun:$.weapon,hand:Cr(e)??bS[e]?.hand??Ot(e)}}}var wS=matchMedia(`(pointer: coarse)`).matches,TS=new Wo({antialias:!0});TS.info.autoReset=!1,Ou(TS,Du(wS,devicePixelRatio)),document.body.prepend(TS.domElement);var ES=new t;ES.background=Bn(`#dfe7ea`);var DS=new gt(30,1,.05,120),{hemi:OS,sun:kS}=ku(14);kS.position.copy(wu).multiplyScalar(20),kS.shadow.camera.far=60,ES.add(OS,kS,kS.target);var AS=new vu(TS,{coarse:wS}),jS=new y({color:0}),MS=new w(new Se(60,60).rotateX(-Math.PI/2),new tr({opacity:.22}));MS.receiveShadow=!0,ES.add(MS);var NS={COLOUR:`colour`,SILHOUETTE:`silhouette`,GRAY:`gray`},$={id:Zx.get(`model`)??_S,weapon:Zx.has(`armed`)?xS.OWN:SS.includes(Zx.get(`weapon`))?Zx.get(`weapon`):xS.NONE,page:Math.max(0,(Number(Zx.get(`page`))||1)-1),names:Zx.get(`names`)!==`off`,test:Object.values(NS).includes(Zx.get(`test`))?Zx.get(`test`):NS.COLOUR,side:Zx.has(`side`),fx:Object.values(Mb).includes(Zx.get(`fx`))?Zx.get(`fx`):Mb.COMIC,edges:Object.values(Cn).includes(Zx.get(`edges`))?Zx.get(`edges`):Cn.BOX},PS=Object.values(yx),FS=e=>`fx:${e}`,IS=e=>$[FS(e)],LS=new Set((Zx.get(`fx-off`)??``).split(`,`));for(let e of PS)$[FS(e)]=e===yx.KNOCKOUT?Zx.has(`ko`):!LS.has(e);var RS=Object.values(N_),zS=e=>`layer:${e}`,BS=e=>$[zS(e)],VS=new Set((Zx.get(`fx-layers-off`)??``).split(`,`));for(let e of RS)$[zS(e)]=!VS.has(e);var HS=e=>{if(!e.isMesh)return;let t=Array.isArray(e.material)?e.material[0]:e.material;t.isMeshBasicMaterial?e.visible=$.test!==NS.SILHOUETTE:(e.castShadow=!t.transparent&&!e.userData.inHand,e.receiveShadow=!0)},US=new Set([Q.KIOSK_KEEPER,Q.KIOSK_KEEPER_NIGHT]),WS=[[1.06,1,.5,0,.5,.45,`#e9e4d8`],[1.1,.05,.54,0,1.025,.45,`#b8bcc0`],[1.06,.08,.02,0,.92,.71,`#f2c230`]];function GS(e,t){let{held:n}=e===`d`?CS(t):{held:null},r=!!n?.own,i=on(e,t,$.edges,r&&yS.has(t)||!!n?.gun&&!!Cr(t),r);i.userData.triangles=et(i),i.userData.label=yr(t),i.userData.name=yr(t);let a=Sx(t,r,$.fx,IS);if(a&&i.add(a),IS(yx.KNOCKOUT)&&e===`d`&&i.add(Dx(lr(t))),US.has(t)&&i.add(new w(l(WS),ee)),n?.gun){let e=pb(n.gun).model,t=IS(yx.SHOTS)&&hv(n.gun,e);for(let t of e.children)t.userData.inHand=!0;t&&e.add(t),e.rotation.y=Math.PI,e.position.set(...n.hand),i.add(e)}return i}function KS(e){let t=new V;return e.forEach((n,r)=>{n.position.x=(r-(e.length-1)/2)*1.15,n.rotation.y+=$.side?Math.PI/2:0,t.add(n)}),t}function qS(e,t=.6){let n=new V,r=e.map(e=>new en().setFromObject(e).getSize(new U).x),i=-(r.reduce((e,t)=>e+t,0)+t*(e.length-1))/2;return e.forEach((e,a)=>{e.position.x=i+r[a]/2,e.rotation.y+=$.side?Math.PI/2:0,i+=r[a]+t,n.add(e)}),n}var JS=null,YS=new Bg(!1);async function XS(e){if(e===Qx){let e=c.traktor.cols[0],t=new w(ie(Qx,e),at(e));return t.castShadow=t.receiveShadow=!0,Object.assign(new V().add(t),{userData:{shared:!0,owned:[]}})}let t=$n(e),n=c[t.archetype].cols[0],r=(await YS.template({id:t.id,url:`./${t.url}`})).clone(!0);return r.userData.shared=!0,r.userData.owned=[],r.traverse(e=>{e.isMesh&&(e.castShadow=!e.name.startsWith(`glass_`),e.receiveShadow=!0,mn(e.name)&&(e.material=e.material.clone(),e.material.color.copy(H(n)),r.userData.owned.push(e.material)))}),r}function ZS(){let e=new V,t=[-5,-4,-5,4,5,4,5,-4];return e.userData.ownShadows=!0,{village:e,frames:Vg(e,{b:[{p:t,h:5.5,k:0,g:[-5,0,5,0,4]}]},{heightAt:()=>0},{rnd:()=>.5,pick:e=>e[0],maxAnisotropy:TS.capabilities.getMaxAnisotropy(),flatWalls:!0,boardSeams:!0,toonWindows:!0,windowFramesM:80})}}async function QS(e){let t=new V,n=KS([Q.JAGARE,Q.EPA_GIRL,Q.RAGGARE].map(e=>GS(`d`,e))),r=await XS(e),i=new V,{village:a,frames:o}=ZS(),c=new w(new Se(40,40).rotateX(-Math.PI/2),new s({color:H(`#7d8f5a`)}));r.rotation.y=-Math.PI/2,r.position.set(4,0,.6),a.position.set(.5,0,-9),c.position.y=-.005,c.receiveShadow=!0;for(let[e,t]of rS){let n=nS(e);n.position.set(t,0,-2.2),i.add(n)}return t.add(n,r,a,i),{model:t,lawn:c,frames:o,caption:`By the ${$x.find(t=>t.id===e).name}, a house and street props, as the game draws them`,context:!0,fit:[n,r],fitK:2.2,group:!0}}var $S=`husqvarna-250cr`,eC=[Nt,dn,Fn,Gn].map(e=>H(e)),tC=`camo`,nC=[[/white plastic|plate white/,tC],[/frame/,`#2e302c`],[/seat/,`#2b2722`],[/rim/,`#2f3032`],[/tank stripe yellow|plate ring|spring/,er],[/tank stripe blue/,ar]],rC=(e,t,n)=>{let r=Math.sin(Math.floor(e/.09)*127.1+Math.floor(t/.09)*311.7+Math.floor(n/.09)*74.7)*43758.5;return r-Math.floor(r)};function iC(e){let t=e.index?e.toNonIndexed():e.clone(),n=t.attributes.position,r=new Float32Array(n.count*3);for(let e=0;e<n.count;e+=3){let t=(n.getX(e)+n.getX(e+1)+n.getX(e+2))/3,i=(n.getY(e)+n.getY(e+1)+n.getY(e+2))/3,a=(n.getZ(e)+n.getZ(e+1)+n.getZ(e+2))/3,o=eC[Math.floor(rC(t,i,a)*eC.length)];for(let t=0;t<3;t++)r.set([o.r,o.g,o.b],(e+t)*3)}return t.setAttribute(`color`,new On(r,3)),t}var aC=[[.2,.03,.5,0,.36,.02,`#5a5d58`],...[-1,1].flatMap(e=>[[.05,.06,.15,e*.39,1.22,-.25,Fn],[.09,.22,.34,e*.23,.82,.5,`#4a3f38`]]),[.5,.16,.16,0,1.06,.78,Nt],...[-.14,.14].map(e=>[.03,.17,.17,e,1.06,.78,Qt]),[.1,.26,.18,-.3,.86,.05,`#4f5a3a`],[.03,.04,.1,-.3,1.01,.05,ar]],oC={x:.16,z:.92,bottom:.92,top:2.45},sC={w:.5,h:.34};function cC(){let e=oC.top-sC.h/2-.02,t=oC.z+sC.w/2+.015,n=n=>{let r=new V;return r.add(new w(l(Lt(0,0,.008,.26,1,.006)),ee)),r.rotation.y=n*Math.PI/2,r.position.set(oC.x,e,t),r},r=new V;return r.add(new w(l([[.016,oC.top-oC.bottom,.016,oC.x,(oC.top+oC.bottom)/2,oC.z,Qt],[.01,sC.h,sC.w,oC.x,e,t,`#2b2c2e`]]),ee),n(1),n(-1)),r}async function lC(){let e=$n($S),t=(await YS.template({id:e.id,url:`./${e.url}`})).clone(!0);t.userData.shared=!0,t.userData.owned=[],t.traverse(e=>{if(!e.isMesh)return;let n=e.material.name.toLowerCase(),r=nC.find(([e])=>e.test(n))?.[1];r&&(e.material=e.material.clone(),t.userData.owned.push(e.material),r===tC?(e.geometry=iC(e.geometry),e.material.vertexColors=!0,e.material.color.set(16777215),t.userData.owned.push(e.geometry)):e.material.color.copy(H(r)))});let n=[];if(t.getObjectByName(`steering`)?.traverse(e=>e.isMesh&&/^plate white/i.test(e.material.name)&&n.push(e)),n[0]){let e=new en().setFromObject(n[0]),t=new w(l([-.055,.055].map(t=>[.07,.06,.04,t,(e.min.y+e.max.y)/2,e.min.z-.015,`#fff6c8`])),ee);n[0].parent.attach(t)}return t.add(new w(l(aC),ee),cC()),t.traverse(e=>e.isMesh&&e.material===ee&&t.userData.owned.push(e.geometry)),t.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),t.rotation.z=.08,t}async function uC(){let e=new V,t=GS(`d`,Q.KAPAREN),n=await lC(),r=jb(Cb.HOFMASTAREN);return r.position.set(.29,1.55,-.02),t.add(r),n.rotation.y=-Math.PI/2,n.position.set(.45,0,-.8),t.position.set(-.95,0,.75),t.rotation.y=.3,e.add(t,n),{model:e,caption:`Kaparen and Hofmästaren, his crow: left Jaktlaget for the woods, rides speedway for his own pirate crew. The game’s Husqvarna, in camo and specced up`,context:!0,fit:[t,n],fitK:2.6}}function dC(){let e=new V,{man:t,stall:n}=m($.edges),r=GS(`d`,Q.DRAGEN);return t.userData.triangles=et(t),r.position.set(-1.25,0,.35),r.rotation.y=.5,e.add(t,n,r),e.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),{model:e,caption:`Knallen at a stop on his round: the pack off, the rug out, every good tagged. Dragen plays while he sells`,context:!0,fit:[e],fitK:3}}var fC=new Bg(!1),pC=50;async function mC(e,t){let n=c[e.type],r=new w(l([[n.widthM,n.roofM,n.lengthM,0,n.roofM/2,0,e.color]]),ee),i={mesh:new V,x:t.x,z:t.z,h:t.h,v:0,parts:{...e.parts}};i.mesh.add(r),i.mesh.position.set(t.x,0,t.z),i.mesh.rotation.y=-t.h;let a=$n(Ln(e.type,0));for(await fC.template({id:a.id,url:`./${a.url}`}).catch(()=>null),fC.attach(i,a.id,r,e.color),fC.decorate(i,e.decal,e.color),fC.update(t,1);fC.state(i)?.status===`loading`;)await new Promise(e=>setTimeout(e,pC));return fC.update(t,0),i.mesh.userData.shared=!0,i.mesh.userData.owned=[r.geometry,{dispose:()=>fC.dispose(i)}],i.mesh}async function hC(e){let t=new V,{people:n,car:r}=tn(e,$.edges),i=await mC(x.ride,r),a=new w(new Se(40,40).rotateX(-Math.PI/2),new s({color:H(`#8a8a84`)}));return a.position.y=-.005,a.receiveShadow=!0,n.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),t.add(i,n),{model:t,lawn:a,caption:Xx[e].caption,context:!0,fit:[t],fitK:2.2}}var gC=new Set(Object.values(Q)),_C=e=>mS.has(e),vC=()=>innerWidth<700?3:8;function yC(e){let t=vC(),n=Math.max(1,Math.ceil(e.length/t)),r=Math.min(Math.max($.page,0),n-1);return r!==$.page&&($.page=r,Tw()),e.slice($.page*t,($.page+1)*t)}var bC=(e,t)=>(e.userData.label=t,e);function xC(e){let[t,n]=e.includes(`:`)?e.split(/:(.*)/s):[e,``],r=n.split(`,`);if(t===`p`&&gC.has(n))return{model:KS([GS(`d`,n)]),caption:yr(n)};if(t===`g`&&r.every(e=>gC.has(e))){let e=yC(r);return{model:KS(e.map(e=>GS(`d`,e))),caption:e.map(yr).join(` · `),group:!0,total:r.length}}if(t===`v`&&_C(e)){let e=yC(Gt);return{model:KS(e.map(e=>bC(on(n,e),yr(e)))),caption:e.map(yr).join(` · `),group:!0,total:Gt.length}}if(t===`w`&&_C(e)){let{name:e,model:t}=pb(n),r=IS(yx.SHOTS)&&hv(n,t);return r&&t.add(r),{model:t,caption:e,weapon:!0}}if(t===`a`&&r.every(e=>kb.includes(e))){let e=yC(r);return{model:qS(e.map(e=>bC(jb(e),Ab(e)))),caption:`${e.map(Ab).join(` · `)}, birds bigger than life to read from the chase camera`,group:r.length>1,total:r.length,animals:!0}}if(t===`ctx`&&$x.some(e=>e.id===n))return QS(n);if(e===Kx)return uC();if(e===qx)return dC();if(t===Yx&&Object.hasOwn(Xx,n))return hC(n);if(e===Jx){let e=En($.edges);return e.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),{model:e,caption:`An evening at a stop: poker over the pack, by the lamp. Dragen has an ace up his sleeve; Knallen knows`,context:!0,fit:[e],fitK:2.6}}if(t===`prop`&&r.every(e=>eS.includes(e))){let e=yC(r);return{model:qS(e.map(e=>bC(nS(e),tS(e)))),caption:e.map(tS).join(` · `),group:r.length>1,total:r.length,props:!0}}if(e===`pelle`){let e=yu();return e.rotation.y=Math.PI,{model:KS([e]),caption:`Plåt-Pelle, as the game draws him`}}if(e===`pelle-detailed`)return{model:KS([Gx()]),caption:`Plåt-Pelle, detailed`};if(e===`pelle-both`){let e=yu();return e.rotation.y=Math.PI,{model:KS([bC(e,`In the game`),bC(Gx(),`Detailed`)]),caption:`Plåt-Pelle in the game · detailed`,group:!0,total:2}}return{model:new V,caption:`Unknown model: ${e}`,unknown:!0}}var SC=new V;SC.userData[qn]=!0,ES.add(SC);var CC=new yt(20,20,H(10135213),H(12766417));CC.material.transparent=!0,CC.material.opacity=.6,ES.add(CC);var wC=(e,t)=>{let n=Number(Zx.get(e)??t);return Number.isFinite(n)?n:t},TC=Qe.degToRad(wC(`yaw`,20)),EC=Qe.degToRad(wC(`pitch`,8));DS.position.set(Math.sin(TC)*Math.cos(EC),Math.sin(EC),Math.cos(TC)*Math.cos(EC));var DC=new Ut(DS,TS.domElement),OC=matchMedia(`(prefers-reduced-motion: reduce)`).matches;DC.autoRotateSpeed=1.5,DC.addEventListener(`start`,()=>DC.autoRotate=!1);var kC=!0,AC=()=>kC=!0;DC.addEventListener(`change`,AC);var jC=document.querySelector(`.caption`),MC=new U,NC=new en,PC=new U,FC=null,IC=[],LC=[];function RC(e){if(!(e.userData.shared||e.userData.ownShadows)){HS(e);for(let t of e.children)RC(t)}}var zC=new Set([ee,jS]);function BC(e,t){if(e.userData.shared)for(let t of e.userData.owned??[])t.dispose();else{if(e.isMesh){e.isInstancedMesh&&e.dispose(),e.geometry&&!t.has(e.geometry)&&e.geometry.dispose();for(let n of[e.material].flat())n&&!zC.has(n)&&!t.has(n)&&(n.map?.dispose(),n.dispose())}for(let n of e.children)BC(n,t)}}var VC=e=>{let t=new Set;return e.traverse(e=>{e.geometry&&t.add(e.geometry);for(let n of[e.material??[]].flat())t.add(n)}),t},HC=null,UC=0;async function WC(){let e=++UC,t=await xC($.id);if(e!==UC){BC(t.model,VC(FC??new V)),t.lawn&&BC(t.lawn,new Set);return}let n=VC(t.model);FC&&(SC.remove(FC),BC(FC,n)),HC&&(ES.remove(HC),BC(HC,n)),HC=t.lawn??null,HC&&ES.add(HC),JS=t.frames??null,FC=t.model,RC(FC),FC.traverse(e=>{e.userData.effectLayer&&(e.visible=BS(e.userData.effectLayer))}),IC=[],LC=[],FC.traverse(e=>{e.userData.tickEffects&&(IC.push(e.userData[rv]),LC.push(e))}),SC.add(FC),AC(),TS.domElement.style.filter=$.test===NS.GRAY?`grayscale(1)`:``,CC.visible=!t.weapon&&!t.unknown&&!t.context&&$.test!==NS.SILHOUETTE;let r=JC.some(e=>$.id.startsWith(e));Nw.disabled=Iw.disabled=!r,Pw.hidden=Lw.hidden=r;let i=r||$.id.startsWith(`w:`);zw.disabled=Vw.disabled=!i,Rw.hidden=i,mw(),GC=t,Cw={},Zw(t),t.unknown?(jC.textContent=t.caption,$w=[],Qw.replaceChildren(),ww()):(DC.autoRotate=!t.group&&!Zx.has(`yaw`)&&!OC,KC(t))}var GC=null;function KC(e){MC.copy(DS.position).sub(DC.target).normalize(),NC.makeEmpty();let t=LC.map(e=>[e,e.parent]);for(let[e,n]of t)n.remove(e);for(let t of e.fit??[FC])NC.expandByObject(t);if($w=[],Qw.replaceChildren(),e.group)for(let e of FC.children){if(!e.userData.label)continue;let t=new en().setFromObject(e),n=ZC(`span`,`label`,e.userData.label);Qw.append(n),$w.push({el:n,at:new U((t.min.x+t.max.x)/2,t.max.y+.06,t.max.z)})}for(let[e,n]of t)n.add(e);NC.getCenter(DC.target);let n=NC.getSize(PC),r=Math.max(n.x,n.y,n.z),i=Math.max(n.x,n.z)*1.9/Math.max(DS.aspect,.4),a=innerWidth<700?1.3:1,o=Math.max(e.weapon?1.1:2.4,r*(e.fitK??2.4),i)*a;DS.position.copy(MC).multiplyScalar(o).add(DC.target);let s=e=>e<1?`${Math.round(e*100)} cm`:`${e.toFixed(2)} m`;jC.textContent=e.context?e.caption:e.weapon?`${e.caption} — ${s(n.z)} long, ${et(FC)} triangles`:e.animals||e.props?`${e.caption} — up to ${qC(FC)} triangles each`:`${e.caption} — ${e.group?`up to `:``}${qC(FC)} triangles${e.group?` a person`:`, ${s(n.y)} tall`}`;let c=e.weapon?et(FC):qC(FC),l=e.group||e.animals||e.props;Cw=e.context?{}:e.weapon?{triangles:String(c),size:s(n.z),sizeName:`Length`}:{triangles:l?`up to ${c} each`:String(c),size:l?``:s(n.y),sizeName:`Height`},ww(),window.__drawn=!1,AC()}var qC=e=>Math.max(...e.children.map(e=>e.userData.triangles??et(e))),JC=[`p:`,`g:`,`ctx:`],YC=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`,XC=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`,ZC=(e,t,n)=>{let r=document.createElement(e);return t&&(r.className=t),n!==void 0&&(r.textContent=n),r},QC={find:Zx.get(`find`)??``,cat:Object.values(iS).includes(Zx.get(`cat`))?Zx.get(`cat`):cS,status:Object.values(oS).includes(Zx.get(`status`))?Zx.get(`status`):cS},$C=()=>QC.find.toLowerCase().split(/\s+/).filter(Boolean),ew=e=>[e.name,e.family,e.maker,e.note,aS[e.category],sS[e.status],e.id,e.legendary&&`legendary`].filter(Boolean).join(` `).toLowerCase(),tw=(e,t)=>(t===`cat`||QC.cat===cS||e.category===QC.cat)&&(QC.status===cS||e.status===QC.status)&&$C().every(t=>ew(e).includes(t)),nw=document.querySelector(`.search`),rw=document.querySelector(`.chips`),iw=document.querySelector(`.seg`),aw=document.querySelector(`.list`);nw.value=QC.find;var ow=[],sw=new Map,cw=new Set,lw=new Set,uw=(e,t)=>`${e}/${t}`;function dw(e,t,n,r){e.replaceChildren(...t.map(([e,t,i])=>{let a=ZC(`button`,``,t);return a.type=`button`,a.setAttribute(`aria-pressed`,String(n===e)),i!==void 0&&a.append(ZC(`span`,`n`,String(i))),a.addEventListener(`click`,()=>r(e)),a}))}function fw(e,t){let n=ZC(`button`,`all`,`Show all`);return n.type=`button`,n.title=`${t} in a lineup`,n.addEventListener(`click`,n=>{n.preventDefault(),vS.set(e,t),hw(e)}),n}function pw(){let e=Object.fromEntries(Object.values(iS).map(e=>[e,pS.filter(t=>t.category===e&&tw(t,`cat`)).length]));if(dw(rw,[[cS,`All`,Object.values(e).reduce((e,t)=>e+t,0)],...Object.values(iS).map(t=>[t,aS[t],e[t]])],QC.cat,e=>{QC.cat=e,Tw(),pw()}),dw(iw,[[cS,`All`],[oS.DRAFT,sS[oS.DRAFT]],[oS.IN_GAME,sS[oS.IN_GAME]]],QC.status,e=>{QC.status=e,Tw(),pw()}),ow=pS.filter(e=>tw(e)),sw.clear(),aw.replaceChildren(),!ow.length){aw.append(ZC(`p`,`empty`,`Nothing matches. Clear the search or pick All.`));return}let t=$C().length>0;for(let e of Object.values(iS)){let n=ow.filter(t=>t.category===e);if(!n.length)continue;let r=ZC(`div`,`cat-title`,aS[e]);r.append(ZC(`span`,`count`,String(n.length)));let i=gS(n);if(i){let t=i===_S?`Everyone`:`Every ${aS[e].toLowerCase()}`;r.append(fw(i,t))}aw.append(r);for(let r of[...new Set(n.map(e=>e.family))]){let i=n.filter(e=>e.family===r),a=uw(e,r),o=ZC(`details`,`family`),s=ZC(`summary`);s.innerHTML=YC,s.append(r,ZC(`span`,`count`,String(i.length)));let c=gS(i);c&&s.append(fw(c,r)),o.append(s);for(let e of i){let t=ZC(`a`,`row`,e.name);t.href=`?model=${encodeURIComponent(e.id)}`;let n=[e.maker,e.legendary&&`Legendary`,sS[e.status],e.note].filter(Boolean).join(` · `);t.append(ZC(`span`,`meta`,n)),t.addEventListener(`click`,t=>{t.preventDefault(),hw(e.id)}),sw.set(e.id,t),o.append(t)}let l=i.some(e=>e.id===$.id);o.open=!lw.has(a)&&(t||l||cw.has(a)),o.addEventListener(`toggle`,()=>{(o.open?cw:lw).add(a),(o.open?lw:cw).delete(a)}),aw.append(o)}}mw()}function mw(){for(let[e,t]of sw)e===$.id?t.setAttribute(`aria-current`,`page`):t.removeAttribute(`aria-current`);let e=sw.get($.id)?.closest(`details`);e&&!e.open&&(e.open=!0)}nw.addEventListener(`input`,()=>{QC.find=nw.value,Tw(),pw()}),nw.addEventListener(`keydown`,e=>{e.key===`Enter`&&ow.length&&hw(ow[0].id)});function hw(e){$.id=e,$.page=0,Tw(),WC(),bw()}function gw(e){if(!ow.length)return;let t=ow.findIndex(e=>e.id===$.id),n=t<0?e>0?0:ow.length-1:(t+e+ow.length)%ow.length;hw(ow[n].id),sw.get(ow[n].id)?.scrollIntoView({block:`nearest`})}var _w=document.querySelectorAll(`.phone-bar [data-sheet]`),vw=document.querySelector(`.phone-name`);vw.insertAdjacentHTML(`beforeend`,YC);function yw(e){document.body.dataset.sheet=e;for(let t of _w)t.setAttribute(`aria-expanded`,String(t.dataset.sheet===e))}function bw(){delete document.body.dataset.sheet;for(let e of _w)e.setAttribute(`aria-expanded`,`false`)}for(let e of _w)e.addEventListener(`click`,()=>document.body.dataset.sheet===e.dataset.sheet?bw():yw(e.dataset.sheet));var xw=document.querySelector(`.inspector`),Sw=document.querySelector(`.side .sr`),Cw={};function ww(){let e=mS.get($.id),t=e?.name??vS.get($.id)??GC?.caption??$.id,n=[];e?(n.push([`Status`,sS[e.status]]),e.maker&&n.push([`Made by`,e.maker])):GC?.total&&n.push([`Lineup`,`${GC.total} models`]),Cw.triangles&&n.push([`Triangles`,Cw.triangles]),Cw.size&&n.push([Cw.sizeName,Cw.size]),e?.note&&n.push([`Note`,e.note]);let r=ZC(`h2`,``,t),i=ZC(`p`,`sub`,e?[aS[e.category],e.family].join(` · `):GC?.total?`A lineup`:`Not in the library`),a=ZC(`dl`);for(let[e,t]of n)a.append(ZC(`dt`,``,e),ZC(`dd`,``,t));let o=e?.source??(e?lS[e.category]:null);if(o){let e=ZC(`button`,`source`,o);e.type=`button`,e.title=`Copy the path`,e.addEventListener(`click`,()=>navigator.clipboard?.writeText(o).catch(()=>{})),a.append(ZC(`dt`,``,`Source`),ZC(`dd`,``,``)),a.lastChild.append(e)}xw.replaceChildren(r,i,a),vw.firstChild.textContent=t,vw.setAttribute(`aria-label`,`${t}: what it is, and the switches`),Sw.textContent!==t&&(Sw.textContent=t)}vw.prepend(document.createTextNode(``));function Tw(){Zx.set(`model`,$.id);for(let[e,t]of[[`side`,$.side],[`armed`,$.weapon===xS.OWN]])t?Zx.set(e,``):Zx.delete(e);let e=(e,t,n)=>t===n?Zx.delete(e):Zx.set(e,t);e(`weapon`,[xS.OWN,xS.NONE].includes($.weapon)?``:$.weapon,``),e(`page`,String($.page+1),`1`),e(`names`,$.names?``:`off`,``),e(`test`,$.test,NS.COLOUR),e(`edges`,$.edges,Cn.BOX),e(`fx`,$.fx,Mb.COMIC),e(`find`,QC.find,``),e(`cat`,QC.cat,cS),e(`status`,QC.status,cS),e(`fx-off`,PS.filter(e=>e!==yx.KNOCKOUT&&!IS(e)).join(`,`),``),e(`fx-layers-off`,RS.filter(e=>!BS(e)).join(`,`),``),IS(yx.KNOCKOUT)?Zx.set(`ko`,``):Zx.delete(`ko`),history.replaceState(null,``,`?${Zx}`.replaceAll(`=&`,`&`).replace(/=$/,``))}var Ew=document.querySelector(`.switches`),Dw={},Ow=(e,t,n=WC)=>{let r=ZC(`label`),i=ZC(`input`);return i.type=`checkbox`,i.checked=$[t],i.addEventListener(`change`,()=>{$[t]=i.checked,Tw(),n()}),Dw[t]=i,r.append(i,e),r},kw=(e,...t)=>{let n=ZC(`fieldset`);return e&&n.append(ZC(`legend`,``,e)),n.append(...t),n},Aw=(e,t,n)=>kw(e,...Object.entries(n).map(([e,n])=>{let r=ZC(`label`),i=ZC(`input`);return i.type=`radio`,i.name=t,i.value=e,i.checked=$[t]===e,i.addEventListener(`change`,()=>{$[t]=e,Tw(),WC()}),r.append(i,n),r})),jw=(e,...t)=>{let n=ZC(`details`,`section`),r=ZC(`summary`);return n.open=!0,r.innerHTML=YC,r.append(e),n.append(r,...t),n},Mw=Aw(`Test`,`test`,{[NS.COLOUR]:`Colour`,[NS.SILHOUETTE]:`Silhouette`,[NS.GRAY]:`Grey`}),Nw=Aw(`Edges`,`edges`,Ht),Pw=ZC(`small`,`why`,`People only`),Fw=ZC(`select`);Fw.setAttribute(`aria-label`,`Weapon in hand`),Fw.append(new Option(`Their own, as their story has it`,xS.OWN),new Option(`None`,xS.NONE),...fS.map(([e,,t])=>{let n=ZC(`optgroup`);return n.label=e,n.append(...t.map(([t,n])=>new Option(n===e?n:`${e} · ${n}`,t))),n})),Fw.value=$.weapon,Fw.addEventListener(`change`,()=>{$.weapon=Fw.value,Tw(),WC()});var Iw=kw(`Weapon in hand`,Fw),Lw=ZC(`small`,`why`,`People only`),Rw=ZC(`small`,`why`,`People and weapons only`),zw=kw(`Effects`,...PS.map(e=>Ow(bx[e],FS(e)))),Bw={[N_.RAYS]:`Rays`,[N_.WORDS]:`Comic words`},Vw=kw(`On every effect`,...RS.map(e=>Ow(Bw[e],zS(e)))),Hw=ZC(`details`,`looks`),Uw=ZC(`summary`);Uw.innerHTML=YC,Uw.append(`Earlier looks`),Hw.append(Uw,Aw(``,`fx`,Nb)),Hw.open=$.fx!==Mb.COMIC;var Ww=ZC(`small`,`why`);Ww.innerHTML=`<kbd>/</kbd> search · <kbd>[</kbd> <kbd>]</kbd> step · <kbd>S</kbd> side · <kbd>T</kbd> test · <kbd>N</kbd> names · <kbd>R</kbd> reset`,Ew.append(jw(`View`,Ow(`Side-on`,`side`),Ow(`Names over a lineup`,`names`,AC),Ww),jw(`Check`,Mw,Nw,Pw,Iw,Lw),jw(`Effects`,Rw,zw,Vw,Hw));var Gw=document.querySelector(`.cost`),Kw=document.querySelector(`.pager`),[qw,Jw]=Kw.querySelectorAll(`button`),Yw=Kw.querySelector(`.range`);qw.innerHTML=XC,Jw.innerHTML=YC;var Xw=e=>{$.page+=e,Tw(),WC()};qw.addEventListener(`click`,()=>Xw(-1)),Jw.addEventListener(`click`,()=>Xw(1));function Zw(e){let t=vC(),n=e.total?Math.ceil(e.total/t):1;if(Kw.hidden=n<2,Kw.hidden)return;let r=$.page*t+1;Yw.textContent=`${r}–${Math.min(r+t-1,e.total)} of ${e.total}`,qw.disabled=$.page===0,Jw.disabled=$.page>=n-1}var Qw=document.querySelector(`.labels`),$w=[],eT=new U;function tT(){if(Qw.hidden=!$.names||!$w.length,!Qw.hidden)for(let{el:e,at:t}of $w){eT.copy(t).project(DS);let n=(eT.x+1)/2*innerWidth,r=(1-eT.y)/2*innerHeight;e.style.transform=`translate(${n}px, ${r}px) translate(-50%, -100%)`,e.hidden=eT.z>1}}addEventListener(`keydown`,e=>{let t=e.key===`[`||e.key===`]`;if(e.metaKey||(e.ctrlKey||e.altKey)&&!t)return;let n=e.target.closest?.(`input:not([type="checkbox"], [type="radio"]), select, textarea`);if(e.key===`Escape`){n&&e.target.blur(),bw();return}if(n)return;let r=(e,t=WC)=>{$[e]=!$[e],Dw[e].checked=$[e],Tw(),t()};switch(e.key.toLowerCase()){case`/`:e.preventDefault(),nT.matches||yw(`library`),nw.focus();break;case`[`:gw(-1);break;case`]`:gw(1);break;case`s`:r(`side`);break;case`n`:r(`names`,AC);break;case`t`:{let e=Object.values(NS);$.test=e[(e.indexOf($.test)+1)%e.length];for(let e of Mw.querySelectorAll(`input`))e.checked=e.value===$.test;Tw(),WC();break}case`r`:DS.position.set(Math.sin(TC)*Math.cos(EC),Math.sin(EC),Math.cos(TC)*Math.cos(EC)),WC()}});var nT=matchMedia(`(min-width: 700px)`);nT.addEventListener(`change`,()=>{bw(),GC?.total&&($.page=Math.floor($.page*(nT.matches?3:8)/vC()),Tw(),WC())}),pw();var rT=()=>{TS.setSize(innerWidth,innerHeight,!1),DS.aspect=innerWidth/innerHeight,DS.updateProjectionMatrix()};rT(),WC(),addEventListener(`resize`,()=>{rT(),AC(),GC&&!GC.unknown&&KC(GC)});var iT=0,aT=0,oT=0,sT=performance.now(),cT=``;TS.setAnimationLoop(()=>{DC.update();let e=performance.now();e-sT>=1e3&&(oT=aT,aT=0,sT=e,lT());let t=IC.length>0&&!OC;if(!kC&&!t)return;kC=!1;let n=OC?1.2:e/1e3;for(let e of IC)e(n);let r=$.test===NS.SILHOUETTE;ES.overrideMaterial=r?jS:null;for(let e of LC)e.visible=!r;AS.ink=!r,MS.visible=!r&&!HC,HC&&(HC.visible=!r),JS?.update(DS.position.x,DS.position.z),TS.info.reset(),AS.render(ES,DS),tT(),iT+=(performance.now()-e-iT)*.2,aT++,window.__drawn=!0});function lT(){let{calls:e,triangles:t}=TS.info.render,n=`${e} draw calls · ${t.toLocaleString(`en`)} triangles · ${oT} draws/s · ${iT.toFixed(1)} ms each`;n!==cT&&(Gw.textContent=cT=n)}