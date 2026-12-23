import{$ as e,$n as t,$t as n,A as r,Aa as i,An as a,Ar as o,At as s,B as c,Ba as l,Bi as u,Bn as d,Br as f,Bt as p,C as m,Ca as h,Cn as g,Cr as _,Ct as v,D as y,Da as b,Dn as x,Dr as S,Dt as C,E as ee,En as w,Er as T,Et as E,F as D,Fa as O,Fr as k,Ft as A,G as j,Ga as M,Gr as te,Gt as ne,H as re,Ha as ie,Hi as ae,Hn as N,Hr as oe,Ht as se,I as ce,Ii as le,In as ue,It as de,J as fe,Ja as pe,Ji as me,Jr as he,Jt as ge,K as _e,Ki as ve,Kn as ye,Kr as be,Kt as xe,L as Se,La as P,Li as Ce,Ln as we,Lr as Te,Lt as Ee,M as De,Ma as F,Mn as Oe,Mr as ke,Mt as Ae,N as I,Na as je,Nn as Me,Nt as Ne,O as Pe,Oa as Fe,On as L,Or as R,Ot as z,P as B,Pa as Ie,Pt as Le,Qn as Re,Qr as ze,Qt as Be,R as Ve,Ra as He,Ri as Ue,Rn as We,Rr as Ge,Rt as Ke,S as qe,Sa as Je,Sn as Ye,Sr as Xe,St as Ze,T as Qe,Ta as $e,Tt as et,U as tt,Ui as nt,Un as rt,Ur as it,Ut as V,V as at,Va as ot,Vn as st,Vr as ct,Vt as lt,W as ut,Wa as dt,Wn as ft,Wr as pt,Wt as mt,X as ht,Xa as gt,Xn as _t,Xt as vt,Y as yt,Ya as bt,Yi as xt,Yn as St,Yr as Ct,Yt as wt,Z as Tt,Za as Et,Zt as Dt,_ as Ot,_a as kt,_n as At,_r as jt,_t as Mt,a as Nt,aa as Pt,ai as Ft,an as It,ar as Lt,at as Rt,b as zt,ba as Bt,bn as Vt,br as Ht,bt as Ut,c as Wt,ca as Gt,cn as Kt,ct as qt,d as Jt,dt as Yt,ea as Xt,ei as Zt,en as Qt,er as $t,f as en,fa as tn,fr as nn,ft as H,g as rn,gn as an,gt as on,h as sn,ha as cn,hn as ln,hr as un,ht as dn,i as fn,ia as pn,ii as mn,in as hn,it as gn,j as _n,ja as vn,jn as yn,jr as bn,jt as xn,k as Sn,ka as Cn,kn as wn,kr as Tn,kt as En,l as Dn,ln as On,lt as kn,m as An,mn as jn,mt as Mn,n as Nn,na as Pn,nn as Fn,nr as In,nt as Ln,o as Rn,oa as zn,on as Bn,or as Vn,ot as Hn,pa as Un,pn as Wn,pr as Gn,pt as Kn,q as qn,qa as Jn,qn as Yn,qr as Xn,qt as Zn,r as Qn,ra as $n,rn as er,rt as tr,s as nr,sn as rr,st as ir,t as ar,ta as or,tn as sr,tr as cr,tt as lr,u as ur,ua as dr,un as fr,ut as pr,v as mr,va as hr,vr as gr,vt as _r,w as vr,wn as yr,wr as br,wt as xr,x as Sr,xa as Cr,xn as wr,xr as Tr,xt as Er,y as Dr,ya as Or,yn as kr,yr as Ar,yt as jr,z as Mr,za as Nr,zi as Pr,zn as Fr,zr as Ir,zt as Lr}from"./people-model-BHXnsYSc.js";function Rr(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function zr(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var U={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},W={common:{diffuse:{value:new g(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new T},alphaMap:{value:null},alphaMapTransform:{value:new T},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new T}},envmap:{envMap:{value:null},envMapRotation:{value:new T},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new T}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new T}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new T},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new T},normalScale:{value:new vn(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new T},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new T}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new T}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new T}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new g(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new g(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new T},alphaTest:{value:0},uvTransform:{value:new T}},sprite:{diffuse:{value:new g(16777215)},opacity:{value:1},center:{value:new vn(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new T},alphaMap:{value:null},alphaMapTransform:{value:new T},alphaTest:{value:0}}},Br={basic:{uniforms:pe([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.fog]),vertexShader:U.meshbasic_vert,fragmentShader:U.meshbasic_frag},lambert:{uniforms:pe([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.fog,W.lights,{emissive:{value:new g(0)},envMapIntensity:{value:1}}]),vertexShader:U.meshlambert_vert,fragmentShader:U.meshlambert_frag},phong:{uniforms:pe([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.fog,W.lights,{emissive:{value:new g(0)},specular:{value:new g(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:U.meshphong_vert,fragmentShader:U.meshphong_frag},standard:{uniforms:pe([W.common,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.roughnessmap,W.metalnessmap,W.fog,W.lights,{emissive:{value:new g(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:U.meshphysical_vert,fragmentShader:U.meshphysical_frag},toon:{uniforms:pe([W.common,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.gradientmap,W.fog,W.lights,{emissive:{value:new g(0)}}]),vertexShader:U.meshtoon_vert,fragmentShader:U.meshtoon_frag},matcap:{uniforms:pe([W.common,W.bumpmap,W.normalmap,W.displacementmap,W.fog,{matcap:{value:null}}]),vertexShader:U.meshmatcap_vert,fragmentShader:U.meshmatcap_frag},points:{uniforms:pe([W.points,W.fog]),vertexShader:U.points_vert,fragmentShader:U.points_frag},dashed:{uniforms:pe([W.common,W.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:U.linedashed_vert,fragmentShader:U.linedashed_frag},depth:{uniforms:pe([W.common,W.displacementmap]),vertexShader:U.depth_vert,fragmentShader:U.depth_frag},normal:{uniforms:pe([W.common,W.bumpmap,W.normalmap,W.displacementmap,{opacity:{value:1}}]),vertexShader:U.meshnormal_vert,fragmentShader:U.meshnormal_frag},sprite:{uniforms:pe([W.sprite,W.fog]),vertexShader:U.sprite_vert,fragmentShader:U.sprite_frag},background:{uniforms:{uvTransform:{value:new T},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:U.background_vert,fragmentShader:U.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new T}},vertexShader:U.backgroundCube_vert,fragmentShader:U.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:U.cube_vert,fragmentShader:U.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:U.equirect_vert,fragmentShader:U.equirect_frag},distance:{uniforms:pe([W.common,W.displacementmap,{referencePosition:{value:new F},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:U.distance_vert,fragmentShader:U.distance_frag},shadow:{uniforms:pe([W.lights,W.fog,{color:{value:new g(0)},opacity:{value:1}}]),vertexShader:U.shadow_vert,fragmentShader:U.shadow_frag}};Br.physical={uniforms:pe([Br.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new T},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new T},clearcoatNormalScale:{value:new vn(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new T},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new T},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new T},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new T},sheen:{value:0},sheenColor:{value:new g(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new T},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new T},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new T},transmissionSamplerSize:{value:new vn},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new T},attenuationDistance:{value:0},attenuationColor:{value:new g(0)},specularColor:{value:new g(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new T},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new T},anisotropyVector:{value:new vn},anisotropyMap:{value:null},anisotropyMapTransform:{value:new T}}]),vertexShader:U.meshphysical_vert,fragmentShader:U.meshphysical_frag};var Vr={r:0,b:0,g:0},Hr=new S,Ur=new T;Ur.set(-1,0,0,0,1,0,0,0,1);function Wr(e,t,n,r,i,a){let o=new g(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?_(o,s):i&&i.isColor&&(_(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new R(new ln(1,1,1),new $n({name:`BackgroundCubeMaterial`,uniforms:He(Br.backgroundCube.uniforms),vertexShader:Br.backgroundCube.vertexShader,fragmentShader:Br.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(Hr.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(Ur),l.material.toneMapped=yr.getTransfer(i.colorSpace)!==or,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new R(new Ct(2,2),new $n({name:`BackgroundMaterial`,uniforms:He(Br.background.uniforms),vertexShader:Br.background.vertexShader,fragmentShader:Br.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=yr.getTransfer(i.colorSpace)!==or,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function _(t,r){t.getRGB(Vr,M(e)),n.buffers.color.setClear(Vr.r,Vr.g,Vr.b,r,a)}function v(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,_(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,_(o,s)},render:m,addToRenderList:h,dispose:v}}function Gr(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){w();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function ee(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function w(){T(),o=!0,a!==i&&(a=i,l(a.object))}function T(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:w,resetDefaultState:T,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:ee,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function Kr(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s}function qr(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(gt(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),f=n.logarithmicDepthBuffer===!0&&d===!1;n.reversedDepthBuffer===!0&&d===!1&&gt(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&d===!0&&gt(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function Jr(e){let t=this,n=null,r=0,i=!1,a=!1,o=new he,s=new T,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var Yr=class extends O{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new wn(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new ln(5,5,5),i=new $n({name:`CubemapFromEquirect`,uniforms:He(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new R(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=gr),new x(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},Xr=256,Zr=3,Qr=20,$r=256,ei=16,ti=3,ni=new F,ri=new g,ii=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new x(1,10,null),this._boxMesh=new R(new ln(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=ni}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(ri));let h=new x(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=di(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=ui(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(Xr,ie(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?Xr:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=ai(e,!1,!1),n=Math.log2(e)-Zr;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=ai(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=di()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=ui()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=si(),this._integrationMaterial=ci());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/ei);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-ti)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/($r*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=li());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function ai(e,t,n){return new Yr(e,{minFilter:Ar,generateMipmaps:t,type:$t,colorSpace:Tr,depthBuffer:n})}function oi(e,t,n){return new $n({name:e,uniforms:t,vertexShader:U.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function si(){return oi(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${$r}u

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
	`)}function ci(){return oi(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:ei}},`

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
	`)}function li(){return oi(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Qr}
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
	`)}function ui(){return oi(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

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
	`)}function di(){return oi(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function fi(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n)){let e=t.get(n).texture;return s(e,n.mapping)}{let r=n.image;if(r&&r.height>0){let i=new Yr(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new ii(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new ii(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function pi(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&Et(`WebGLRenderer: `+e+` extension not supported.`),t}}}function mi(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t}function u(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function d(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?Cr:Bt)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}function f(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&d(e)}else d(e);return a.get(e)}function p(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}return{get:l,update:u,getWireframeAttribute:f,dispose:p}}function hi(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function gi(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:ot(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function _i(e,t,n){let r=new WeakMap,i=new je;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new Oe(h,p,m,u);g.type=Yn,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new vn(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function vi(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var yi={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function bi(e,t,n,r,i,a){let o=new O(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new At;u.setAttribute(`position`,new ye([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new ye([0,2,0,0,2,0],2));let d=new Ue({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new R(u,d),p=new te(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new O(t,n,{type:$t,depthBuffer:!1,stencilBuffer:!1}),c=new O(t,n,{type:$t,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new We(t,n),a===!0&&(l.format=we,l.type=$e)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e,t){e.toneMapping=_,g=!0;let n=o,r=s;for(let i=0;i<y.length;i++){let a=y[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},yr.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=yi[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var xi=new cn,Si=new We(1,1),Ci=new L(1),wi=new Oe,Ti=new yn,Ei=new wn,Di=[],Oi=[],ki=new Float32Array(16),Ai=new Float32Array(9),ji=new Float32Array(4);function Mi(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=Di[i];if(a===void 0&&(a=new Float32Array(i),Di[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function Ni(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function Pi(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function Fi(e,t){let n=Oi[t];n===void 0&&(n=new Int32Array(t),Oi[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function Ii(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function Li(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ni(n,t))return;e.uniform2fv(this.addr,t),Pi(n,t)}}function Ri(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(Ni(n,t))return;e.uniform3fv(this.addr,t),Pi(n,t)}}function zi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ni(n,t))return;e.uniform4fv(this.addr,t),Pi(n,t)}}function Bi(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Ni(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),Pi(n,t)}else{if(Ni(n,r))return;ji.set(r),e.uniformMatrix2fv(this.addr,!1,ji),Pi(n,r)}}function Vi(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Ni(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),Pi(n,t)}else{if(Ni(n,r))return;Ai.set(r),e.uniformMatrix3fv(this.addr,!1,Ai),Pi(n,r)}}function Hi(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Ni(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),Pi(n,t)}else{if(Ni(n,r))return;ki.set(r),e.uniformMatrix4fv(this.addr,!1,ki),Pi(n,r)}}function Ui(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function Wi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ni(n,t))return;e.uniform2iv(this.addr,t),Pi(n,t)}}function Gi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ni(n,t))return;e.uniform3iv(this.addr,t),Pi(n,t)}}function Ki(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ni(n,t))return;e.uniform4iv(this.addr,t),Pi(n,t)}}function qi(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function Ji(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Ni(n,t))return;e.uniform2uiv(this.addr,t),Pi(n,t)}}function Yi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Ni(n,t))return;e.uniform3uiv(this.addr,t),Pi(n,t)}}function Xi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Ni(n,t))return;e.uniform4uiv(this.addr,t),Pi(n,t)}}function Zi(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function Qi(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_2D_SHADOW?Zi(Si):xi,n.setTexture2D(t||a,i)}function $i(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||Ti,i)}function ea(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_CUBE_SHADOW?Zi(Ci):Ei,n.setTextureCube(t||a,i)}function ta(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||wi,i)}function na(e){switch(e){case 5126:return Ii;case 35664:return Li;case 35665:return Ri;case 35666:return zi;case 35674:return Bi;case 35675:return Vi;case 35676:return Hi;case 5124:case 35670:return Ui;case 35667:case 35671:return Wi;case 35668:case 35672:return Gi;case 35669:case 35673:return Ki;case 5125:return qi;case 36294:return Ji;case 36295:return Yi;case 36296:return Xi;case 35678:case 36198:case 36298:case 36306:case 35682:return Qi;case 35679:case 36299:case 36307:return $i;case 35680:case 36300:case 36308:case 36293:return ea;case 36289:case 36303:case 36311:case 36292:return ta}}function ra(e,t){e.uniform1fv(this.addr,t)}function ia(e,t){let n=Mi(t,this.size,2);e.uniform2fv(this.addr,n)}function aa(e,t){let n=Mi(t,this.size,3);e.uniform3fv(this.addr,n)}function oa(e,t){let n=Mi(t,this.size,4);e.uniform4fv(this.addr,n)}function sa(e,t){let n=Mi(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function ca(e,t){let n=Mi(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function la(e,t){let n=Mi(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function ua(e,t){e.uniform1iv(this.addr,t)}function da(e,t){e.uniform2iv(this.addr,t)}function fa(e,t){e.uniform3iv(this.addr,t)}function pa(e,t){e.uniform4iv(this.addr,t)}function ma(e,t){e.uniform1uiv(this.addr,t)}function ha(e,t){e.uniform2uiv(this.addr,t)}function ga(e,t){e.uniform3uiv(this.addr,t)}function _a(e,t){e.uniform4uiv(this.addr,t)}function va(e,t,n){let r=this.cache,i=t.length,a=Fi(n,i);Ni(r,a)||(e.uniform1iv(this.addr,a),Pi(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?Zi(Si):xi;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function ya(e,t,n){let r=this.cache,i=t.length,a=Fi(n,i);Ni(r,a)||(e.uniform1iv(this.addr,a),Pi(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||Ti,a[e])}function ba(e,t,n){let r=this.cache,i=t.length,a=Fi(n,i);Ni(r,a)||(e.uniform1iv(this.addr,a),Pi(r,a));let o;o=this.type===e.SAMPLER_CUBE_SHADOW?Zi(Ci):Ei;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function xa(e,t,n){let r=this.cache,i=t.length,a=Fi(n,i);Ni(r,a)||(e.uniform1iv(this.addr,a),Pi(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||wi,a[e])}function Sa(e){switch(e){case 5126:return ra;case 35664:return ia;case 35665:return aa;case 35666:return oa;case 35674:return sa;case 35675:return ca;case 35676:return la;case 5124:case 35670:return ua;case 35667:case 35671:return da;case 35668:case 35672:return fa;case 35669:case 35673:return pa;case 5125:return ma;case 36294:return ha;case 36295:return ga;case 36296:return _a;case 35678:case 36198:case 36298:case 36306:case 35682:return va;case 35679:case 36299:case 36307:return ya;case 35680:case 36300:case 36308:case 36293:return ba;case 36289:case 36303:case 36311:case 36292:return xa}}var Ca=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=na(t.type)}},wa=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Sa(t.type)}},Ta=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},Ea=/(\w+)(\])?(\[|\.)?/g;function Da(e,t){e.seq.push(t),e.map[t.id]=t}function Oa(e,t,n){let r=e.name,i=r.length;for(Ea.lastIndex=0;;){let a=Ea.exec(r),o=Ea.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Da(n,l===void 0?new Ca(s,e,t):new wa(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new Ta(s),Da(n,e)),n=e}}}var ka=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);Oa(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function Aa(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var ja=37297,Ma=0;function Na(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var Pa=new T;function Fa(e){yr._getMatrix(Pa,yr.workingColorSpace,e);let t=`mat3( ${Pa.elements.map(e=>e.toFixed(4))} )`;switch(yr.getTransfer(e)){case Xe:return[t,`LinearTransferOETF`];case or:return[t,`sRGBTransferOETF`];default:return gt(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function Ia(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+Na(e.getShaderSource(t),r)}return i}function La(e,t){let n=Fa(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}var Ra={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function za(e,t){let n=Ra[t];return n===void 0?(gt(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var Ba=new F;function Va(){return yr.getLuminanceCoefficients(Ba),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${Ba.x.toFixed(4)}, ${Ba.y.toFixed(4)}, ${Ba.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function Ha(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(Ga).join(`
`)}function Ua(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function Wa(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function Ga(e){return e!==``}function Ka(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function qa(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Ja=/^[ \t]*#include +<([\w\d./]+)>/gm;function Ya(e){return e.replace(Ja,Xa)}function Xa(e,t){let n=U[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return Ya(n)}var Za=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Qa(e){return e.replace(Za,$a)}function $a(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function eo(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var to={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function no(e){return to[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var ro={302:`ENVMAP_MODE_REFRACTION`};function io(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:ro[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var ao={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function oo(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:ao[e.combine]||`ENVMAP_BLENDING_NONE`}function so(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=no(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=io(n),d=oo(n),f=Ha(n),p=Ua(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Ga).join(`
`),h.length>0&&(h+=`
`),g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Ga).join(`
`),g.length>0&&(g+=`
`)):(h=[eo(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(Ga).join(`
`),g=[eo(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:U.tonemapping_pars_fragment,n.toneMapping===0?``:za(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,U.colorspace_pars_fragment,La(`linearToOutputTexel`,n.outputColorSpace),Va(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(Ga).join(`
`)),o=Ya(o),o=Ka(o,n),o=qa(o,n),s=Ya(s),s=Ka(s,n),s=qa(s,n),o=Qa(o),s=Qa(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=Aa(i,i.VERTEX_SHADER,v),x=Aa(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=Ia(i,b,`vertex`),n=Ia(i,x,`fragment`);ot(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):gt(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new ka(i,m),ee=Wa(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let ee;this.getAttributes=function(){return ee===void 0&&S(this),ee};let w=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return w===!1&&(w=i.getProgramParameter(m,ja)),w},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=Ma++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var co=0,lo=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new uo(e),t.set(e,n)),n}},uo=class{constructor(e){this.id=co++,this.code=e,this.usedTimes=0}};function fo(e){return e===1030||e===37490||e===36285}function po(e,t,n,r,i,a){let o=new Gn,s=new lo,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(i,o,l,u,m,h){let g=u.fog,_=m.geometry,v=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,b=t.get(i.envMap||v,y),x=f[i.type],S=r.precision;i.precision!==null&&(S=r.getMaxPrecision(i.precision),S!==i.precision&&gt(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,S,`instead.`));let C=_.morphAttributes.position||_.morphAttributes.normal||_.morphAttributes.color,ee=C===void 0?0:C.length,w=0;_.morphAttributes.position!==void 0&&(w=1),_.morphAttributes.normal!==void 0&&(w=2),_.morphAttributes.color!==void 0&&(w=3);let T,E,D,O;if(x){let e=Br[x];T=e.vertexShader,E=e.fragmentShader}else{T=i.vertexShader,E=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),D=e.id,O=t.id}let k=e.getRenderTarget(),A=e.state.buffers.depth.getReversed(),j=m.isInstancedMesh===!0,M=m.isBatchedMesh===!0,te=!!i.map,ne=!!i.matcap,re=!!b,ie=re&&b.isPMREMTexture===!0,ae=!!i.aoMap,N=!!i.lightMap,oe=!!i.bumpMap&&i.wireframe===!1,se=!!i.normalMap,ce=!!i.displacementMap,le=!!i.emissiveMap,ue=!!i.metalnessMap,de=!!i.roughnessMap,fe=i.anisotropy>0,pe=i.clearcoat>0,me=i.diffuseRoughness>0,he=i.dispersion>0,ge=i.retroreflectivity>0,_e=i.iridescence>0,ve=i.sheen>0,ye=i.transmission>0,be=fe&&!!i.anisotropyMap,xe=pe&&!!i.clearcoatMap,Se=pe&&!!i.clearcoatNormalMap,P=pe&&!!i.clearcoatRoughnessMap,Ce=me&&!!i.diffuseRoughnessMap,we=_e&&!!i.iridescenceMap,Te=_e&&!!i.iridescenceThicknessMap,Ee=ve&&!!i.sheenColorMap,De=ve&&!!i.sheenRoughnessMap,F=!!i.specularMap,Oe=!!i.specularColorMap,ke=!!i.specularIntensityMap,Ae=ye&&!!i.transmissionMap,I=ye&&!!i.thicknessMap,je=!!i.gradientMap,Me=!!i.alphaMap,Ne=i.alphaTest>0,Pe=!!i.alphaHash,Fe=!!i.extensions,L=0;i.toneMapped&&(k===null||k.isXRRenderTarget===!0)&&(L=e.toneMapping);let R=ie?b.isCompressedCubeTexture?b.image[0].mipmaps:b.mipmaps:null,z={shaderID:x,shaderType:i.type,shaderName:i.name,vertexShader:T,fragmentShader:E,defines:i.defines,customVertexShaderID:D,customFragmentShaderID:O,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:S,batching:M,batchingColor:M&&m._colorsTexture!==null,instancing:j,instancingColor:j&&m.instanceColor!==null,instancingMorph:j&&m.morphTexture!==null,outputColorSpace:k===null?e.outputColorSpace:k.isXRRenderTarget===!0?k.texture.colorSpace:yr.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:te,matcap:ne,envMap:re,envMapMode:re&&b.mapping,envMapPMREM:ie,envMapMaxLod:ie?R.length-1:null,envMapSize:ie?R[0].width:null,aoMap:ae,lightMap:N,bumpMap:oe,normalMap:se,displacementMap:ce,emissiveMap:le,normalMapObjectSpace:se&&i.normalMapType===1,normalMapTangentSpace:se&&i.normalMapType===0,packedNormalMap:se&&i.normalMapType===0&&fo(i.normalMap.format),metalnessMap:ue,roughnessMap:de,anisotropy:fe,anisotropyMap:be,clearcoat:pe,clearcoatMap:xe,clearcoatNormalMap:Se,clearcoatRoughnessMap:P,diffuseRoughness:me,diffuseRoughnessMap:Ce,dispersion:he,retroreflection:ge,iridescence:_e,iridescenceMap:we,iridescenceThicknessMap:Te,sheen:ve,sheenColorMap:Ee,sheenRoughnessMap:De,specularMap:F,specularColorMap:Oe,specularIntensityMap:ke,transmission:ye,transmissionMap:Ae,thicknessMap:I,gradientMap:je,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:Me,alphaTest:Ne,alphaHash:Pe,combine:i.combine,mapUv:te&&p(i.map.channel),aoMapUv:ae&&p(i.aoMap.channel),lightMapUv:N&&p(i.lightMap.channel),bumpMapUv:oe&&p(i.bumpMap.channel),normalMapUv:se&&p(i.normalMap.channel),displacementMapUv:ce&&p(i.displacementMap.channel),emissiveMapUv:le&&p(i.emissiveMap.channel),metalnessMapUv:ue&&p(i.metalnessMap.channel),roughnessMapUv:de&&p(i.roughnessMap.channel),anisotropyMapUv:be&&p(i.anisotropyMap.channel),clearcoatMapUv:xe&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:Se&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:P&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Ce&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:we&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Te&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:Ee&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:De&&p(i.sheenRoughnessMap.channel),specularMapUv:F&&p(i.specularMap.channel),specularColorMapUv:Oe&&p(i.specularColorMap.channel),specularIntensityMapUv:ke&&p(i.specularIntensityMap.channel),transmissionMapUv:Ae&&p(i.transmissionMap.channel),thicknessMapUv:I&&p(i.thicknessMap.channel),alphaMapUv:Me&&p(i.alphaMap.channel),vertexTangents:!!_.attributes.tangent&&(se||fe),vertexNormals:!!_.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!_.attributes.color&&_.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!_.attributes.uv&&(te||Me),fog:!!g,useFog:i.fog===!0,fogExp2:!!g&&g.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||_.attributes.normal===void 0&&se===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:A,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:_.attributes.position!==void 0,morphTargets:_.morphAttributes.position!==void 0,morphNormals:_.morphAttributes.normal!==void 0,morphColors:_.morphAttributes.color!==void 0,morphTargetsCount:ee,morphTextureStride:w,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:L,decodeVideoTexture:te&&i.map.isVideoTexture===!0&&yr.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:le&&i.emissiveMap.isVideoTexture===!0&&yr.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Fe&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Fe&&i.extensions.multiDraw===!0||M)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return z.vertexUv1s=c.has(1),z.vertexUv2s=c.has(2),z.vertexUv3s=c.has(3),c.clear(),z}function h(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(g(n,t),_(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function g(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function _(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function v(e){let t=f[e.type],n;if(t){let e=Br[t];n=Je.clone(e.uniforms)}else n=e.uniforms;return n}function y(t,n){let r=u.get(n);return r===void 0?(r=new so(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function b(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function x(e){s.remove(e)}function S(){s.dispose()}return{getParameters:m,getProgramCacheKey:h,getUniforms:v,acquireProgram:y,releaseProgram:b,releaseShaderCache:x,programs:l,dispose:S}}function mo(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function ho(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function go(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function _o(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||ho),r.length>1&&r.sort(t||go),i.length>1&&i.sort(t||go)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function vo(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new _o,e.set(t,[i])):n>=r.length?(i=new _o,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function yo(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new F,color:new g};break;case`SpotLight`:n={position:new F,direction:new F,color:new g,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new F,color:new g,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new F,skyColor:new g,groundColor:new g};break;case`RectAreaLight`:n={color:new g,position:new F,halfWidth:new F,halfHeight:new F}}return e[t.id]=n,n}}}function bo(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new vn};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new vn};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new vn,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var xo=0;function So(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function Co(e){let t=new yo,n=bo(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new F);let i=new F,a=new S,o=new S;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(So);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,ee=S.intensity,w=S.distance,T=null;if(S.shadow&&S.shadow.map&&(T=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*ee,o+=C.g*ee,s+=C.b*ee;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],ee);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=T;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=T,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(ee),e.distance=w,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=T,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(ee),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=T,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(ee),e.groundColor.copy(S.groundColor).multiplyScalar(ee),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=W.LTC_FLOAT_1,r.rectAreaLTC2=W.LTC_FLOAT_2):(r.rectAreaLTC1=W.LTC_HALF_1,r.rectAreaLTC2=W.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=xo++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function wo(e){let t=new Co(e),n=[],r=[],i=[];function a(e){u.camera=e,n.length=0,r.length=0,i.length=0}function o(e){e.isLightProbeGrid?i.push(e):n.push(e)}function s(e){r.push(e)}function c(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)}function l(e){t.setupView(n,e)}let u={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:u,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:s}}function To(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new wo(e),t.set(n,[a])):r>=i.length?(a=new wo(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var Eo=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Do=`uniform sampler2D shadow_pass;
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
}`,Oo=[new F(1,0,0),new F(-1,0,0),new F(0,1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1)],ko=[new F(0,-1,0),new F(0,-1,0),new F(0,0,1),new F(0,0,-1),new F(0,-1,0),new F(0,-1,0)],Ao=new S,jo=new F,Mo=new F;function No(e,t,n){let r=new St,i=new vn,a=new vn,s=new je,c=new o,l=new bn,u={},d=n.maxTextureSize,p={0:1,1:0,2:2},m=new $n({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new vn},radius:{value:4}},vertexShader:Eo,fragmentShader:Do}),h=m.clone();h.defines.HORIZONTAL_PASS=1;let g=new At;g.setAttribute(`position`,new an(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new R(g,m),v=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let y=this.type;this.render=function(t,n,o){if(v.enabled===!1||v.autoUpdate===!1&&v.needsUpdate===!1||t.length===0)return;this.type===2&&(gt(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),u=e.getActiveMipmapLevel(),p=e.state;p.setBlending(0),p.buffers.depth.getReversed()===!0?p.buffers.color.setClear(0,0,0,0):p.buffers.color.setClear(1,1,1,1),p.buffers.depth.setTest(!0),p.setScissorTest(!1);let m=y!==this.type;m&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],u=l.shadow;if(u===void 0){gt(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(u.autoUpdate===!1&&u.needsUpdate===!1)continue;i.copy(u.mapSize);let h=u.getFrameExtents();i.multiply(h),a.copy(u.mapSize),(i.x>d||i.y>d)&&(i.x>d&&(a.x=Math.floor(d/h.x),i.x=a.x*h.x,u.mapSize.x=a.x),i.y>d&&(a.y=Math.floor(d/h.y),i.y=a.y*h.y,u.mapSize.y=a.y));let g=e.state.buffers.depth.getReversed();if(u.camera._reversedDepth=g,u.map===null||m===!0){if(u.map!==null&&(u.map.depthTexture!==null&&(u.map.depthTexture.dispose(),u.map.depthTexture=null),u.map.dispose()),this.type===3){if(l.isPointLight){gt(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}u.map=new O(i.x,i.y,{format:le,type:$t,minFilter:gr,magFilter:gr,generateMipmaps:!1}),u.map.texture.name=l.name+`.shadowMap`,u.map.depthTexture=new We(i.x,i.y,Yn),u.map.depthTexture.name=l.name+`.shadowMapDepth`,u.map.depthTexture.format=ue,u.map.depthTexture.compareFunction=null,u.map.depthTexture.minFilter=f,u.map.depthTexture.magFilter=f}else l.isPointLight?(u.map=new Yr(i.x),u.map.depthTexture=new L(i.x,b)):(u.map=new O(i.x,i.y),u.map.depthTexture=new We(i.x,i.y,b)),u.map.depthTexture.name=l.name+`.shadowMap`,u.map.depthTexture.format=ue,this.type===1?(u.map.depthTexture.compareFunction=g?518:515,u.map.depthTexture.minFilter=gr,u.map.depthTexture.magFilter=gr):(u.map.depthTexture.compareFunction=null,u.map.depthTexture.minFilter=f,u.map.depthTexture.magFilter=f);u.camera.updateProjectionMatrix()}u.map.isWebGLCubeRenderTarget!==!0&&(u.map.width!==i.x||u.map.height!==i.y)&&u.map.setSize(i.x,i.y);let _=u.map.isWebGLCubeRenderTarget?6:u.getViewportCount();l.isPointLight!==!0&&u.updateMatrices(l,o);let v=u.camera.layers.mask&4294967294?u.camera.layers:o.layers;for(let t=0;t<_;t++){let i=u.getCamera(t);if(l.isPointLight){let e=u.camera,n=u.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),jo.setFromMatrixPosition(l.matrixWorld),e.position.copy(jo),Mo.copy(e.position),Mo.add(Oo[t]),e.up.copy(ko[t]),e.lookAt(Mo),e.updateMatrixWorld(),n.makeTranslation(-jo.x,-jo.y,-jo.z),Ao.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),u._frustum.setFromProjectionMatrix(Ao,e.coordinateSystem,e.reversedDepth)}if(u.map.isWebGLCubeRenderTarget)e.setRenderTarget(u.map,t),e.clear();else{t===0&&(e.setRenderTarget(u.map),e.clear());let n=u.getViewport(t);s.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),p.viewport(s)}r=u.getFrustum(t),C(n,o,i,l,v,this.type)}u.isPointLightShadow!==!0&&this.type===3&&x(u,o),u.needsUpdate=!1}y=this.type,v.needsUpdate=!1,e.setRenderTarget(c,l,u)};function x(n,r){let a=t.update(_);m.defines.VSM_SAMPLES!==n.blurSamples&&(m.defines.VSM_SAMPLES=n.blurSamples,h.defines.VSM_SAMPLES=n.blurSamples,m.needsUpdate=!0,h.needsUpdate=!0),n.mapPass===null?n.mapPass=new O(i.x,i.y,{format:le,type:$t}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),m.uniforms.shadow_pass.value=n.map.depthTexture,m.uniforms.resolution.value.set(n.map.width,n.map.height),m.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,m,_,null),h.uniforms.shadow_pass.value=n.mapPass.texture,h.uniforms.resolution.value.set(n.map.width,n.map.height),h.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,h,_,null)}function S(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?l:c,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=u[e];r===void 0&&(r={},u[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,ee)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?p[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function C(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=S(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=S(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)C(l[e],i,a,o,s,c)}function ee(e){e.target.removeEventListener(`dispose`,ee);for(let t in u){let n=u[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function Po(e,t){function n(){let t=!1,n=new je,r=null,i=new je(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?de(e.DEPTH_TEST):fe(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=me[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?de(e.STENCIL_TEST):fe(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c={},l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,_=!1,v=null,y=null,b=null,x=null,S=null,C=null,ee=null,w=new g(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,M=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),te=!1,ne=0,re=e.getParameter(e.VERSION);re.indexOf(`WebGL`)===-1?re.indexOf(`OpenGL ES`)!==-1&&(ne=parseFloat(/^OpenGL ES (\d)/.exec(re)[1]),te=ne>=2):(ne=parseFloat(/^WebGL (\d)/.exec(re)[1]),te=ne>=1);let ie=null,ae={},N=e.getParameter(e.SCISSOR_BOX),oe=e.getParameter(e.VIEWPORT),se=new je().fromArray(N),ce=new je().fromArray(oe);function le(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let ue={};ue[e.TEXTURE_2D]=le(e.TEXTURE_2D,e.TEXTURE_2D,1),ue[e.TEXTURE_CUBE_MAP]=le(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ue[e.TEXTURE_2D_ARRAY]=le(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ue[e.TEXTURE_3D]=le(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),de(e.DEPTH_TEST),o.setFunc(3),xe(!1),Se(1),de(e.CULL_FACE),ye(0);function de(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function fe(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function pe(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function he(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function ge(t){return h!==t&&(e.useProgram(t),h=t,!0)}let _e={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};_e[103]=e.MIN,_e[104]=e.MAX;let ve={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function ye(t,n,r,i,a,o,s,c,l,u){if(t===0)_===!0&&(fe(e.BLEND),_=!1);else if(_===!1&&(de(e.BLEND),_=!0),t!==5){if(t!==v||u!==E){if((y!==100||S!==100)&&(e.blendEquation(e.FUNC_ADD),y=100,S=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:ot(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:ot(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:ot(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:ot(`WebGLState: Invalid blending: `,t)}b=null,x=null,C=null,ee=null,w.set(0,0,0),T=0,v=t,E=u}}else a||=n,o||=r,s||=i,(n!==y||a!==S)&&(e.blendEquationSeparate(_e[n],_e[a]),y=n,S=a),(r!==b||i!==x||o!==C||s!==ee)&&(e.blendFuncSeparate(ve[r],ve[i],ve[o],ve[s]),b=r,x=i,C=o,ee=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),v=t,E=!1}function be(t,n){t.side===2?fe(e.CULL_FACE):de(e.CULL_FACE);let r=t.side===1;n&&(r=!r),xe(r),t.blending===1&&t.transparent===!1?ye(0):ye(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),Ce(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?de(e.SAMPLE_ALPHA_TO_COVERAGE):fe(e.SAMPLE_ALPHA_TO_COVERAGE)}function xe(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function Se(t){t===0?fe(e.CULL_FACE):(de(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function P(t){t!==k&&(te&&e.lineWidth(t),k=t)}function Ce(t,n,r){t?(de(e.POLYGON_OFFSET_FILL),(A!==n||j!==r)&&(A=n,j=r,o.getReversed()&&(n=-n,r=-r),e.polygonOffset(n,r))):fe(e.POLYGON_OFFSET_FILL)}function we(t){t?de(e.SCISSOR_TEST):fe(e.SCISSOR_TEST)}function Te(t){t===void 0&&(t=e.TEXTURE0+M-1),ie!==t&&(e.activeTexture(t),ie=t)}function Ee(t,n,r){r===void 0&&(r=ie===null?e.TEXTURE0+M-1:ie);let i=ae[r];i===void 0&&(i={type:void 0,texture:void 0},ae[r]=i),(i.type!==t||i.texture!==n)&&(ie!==r&&(e.activeTexture(r),ie=r),e.bindTexture(t,n||ue[t]),i.type=t,i.texture=n)}function De(){let t=ae[ie];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function F(){try{e.compressedTexImage2D(...arguments)}catch(e){ot(`WebGLState:`,e)}}function Oe(){try{e.compressedTexImage3D(...arguments)}catch(e){ot(`WebGLState:`,e)}}function ke(){try{e.texSubImage2D(...arguments)}catch(e){ot(`WebGLState:`,e)}}function Ae(){try{e.texSubImage3D(...arguments)}catch(e){ot(`WebGLState:`,e)}}function I(){try{e.compressedTexSubImage2D(...arguments)}catch(e){ot(`WebGLState:`,e)}}function Me(){try{e.compressedTexSubImage3D(...arguments)}catch(e){ot(`WebGLState:`,e)}}function Ne(){try{e.texStorage2D(...arguments)}catch(e){ot(`WebGLState:`,e)}}function Pe(){try{e.texStorage3D(...arguments)}catch(e){ot(`WebGLState:`,e)}}function Fe(){try{e.texImage2D(...arguments)}catch(e){ot(`WebGLState:`,e)}}function L(){try{e.texImage3D(...arguments)}catch(e){ot(`WebGLState:`,e)}}function R(t){return d[t]===void 0?e.getParameter(t):d[t]}function z(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function B(t){se.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),se.copy(t))}function Ie(t){ce.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ce.copy(t))}function Le(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))}function Re(t,n,r){let i=l.get(n).get(t);c[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),c[i]=r)}function ze(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},ie=null,ae={},f={},c={},p=new WeakMap,m=[],h=null,_=!1,v=null,y=null,b=null,x=null,S=null,C=null,ee=null,w=new g(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,se.set(0,0,e.canvas.width,e.canvas.height),ce.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:de,disable:fe,bindFramebuffer:pe,drawBuffers:he,useProgram:ge,setBlending:ye,setMaterial:be,setFlipSided:xe,setCullFace:Se,setLineWidth:P,setPolygonOffset:Ce,setScissorTest:we,activeTexture:Te,bindTexture:Ee,unbindTexture:De,compressedTexImage2D:F,compressedTexImage3D:Oe,texImage2D:Fe,texImage3D:L,pixelStorei:z,getParameter:R,updateUBOMapping:Le,uniformBlockBinding:Re,texStorage2D:Ne,texStorage3D:Pe,texSubImage2D:ke,texSubImage3D:Ae,compressedTexSubImage2D:I,compressedTexSubImage3D:Me,scissor:B,viewport:Ie,reset:ze}}function Fo(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),u=new vn,d=new WeakMap,p=new Set,m,h=new WeakMap,g=new Set,_=new FinalizationRegistry(e=>g.delete(e)),v=!1;try{v=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function y(e,t){return v?new OffscreenCanvas(e,t):l(`canvas`)}function b(e,t,n){let r=1,i=Fe(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);m===void 0&&(m=y(n,a));let o=t?y(n,a):m;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),gt(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&gt(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function x(e){return e.generateMipmaps}function S(t){e.generateMipmap(t)}function C(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function ee(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];gt(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||gt(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?Xe:yr.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function w(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,gt(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function T(e,t){return x(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function E(e){let t=new WeakRef(e);r.get(e).__ref=t,g.add(t),_.register(e,t,t)}function D(e){let t=r.get(e).__ref;t!==void 0&&(g.delete(t),_.unregister(t))}function O(e){A(e.target)}function k(e){j(e.target)}function A(e){e.removeEventListener(`dispose`,O),D(e),te(e),e.isVideoTexture&&d.delete(e),e.isHTMLTexture&&p.delete(e)}function j(e){e.removeEventListener(`dispose`,k),D(e),re(e)}function M(){for(let e of g){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?j(t):A(t))}g.clear(),p.clear()}function te(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=h.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&ne(e),Object.keys(i).length===0&&h.delete(n)}r.remove(e)}function ne(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=h.get(i);delete a[n.__cacheKey],o.memory.textures--}function re(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&A(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let ie=0;function ae(){ie=0}function N(){return ie}function se(e){ie=e}function ce(){let e=ie;return e>=i.maxTextures&&gt(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),ie+=1,e}function le(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function ue(t,i){let a=r.get(t);if(t.isVideoTexture&&Ne(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)gt(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)gt(`WebGLRenderer: Texture marked for update but image is incomplete`);else{Se(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function de(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?Se(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))}function fe(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?Se(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)}function pe(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?P(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let me={[ve]:e.REPEAT,[Ye]:e.CLAMP_TO_EDGE,[Ir]:e.MIRRORED_REPEAT},he={[f]:e.NEAREST,[oe]:e.NEAREST_MIPMAP_NEAREST,[ct]:e.NEAREST_MIPMAP_LINEAR,[gr]:e.LINEAR,[Ht]:e.LINEAR_MIPMAP_NEAREST,[Ar]:e.LINEAR_MIPMAP_LINEAR},ge={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function _e(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&gt(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,me[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,me[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,me[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,he[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,he[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,ge[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function ye(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,O),E(n));let i=n.source,a=h.get(i);a===void 0&&(a={},h.set(i,a));let s=le(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&ne(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function be(e,t,n){return Math.floor(Math.floor(e/n)/t)}function xe(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=be(n.start,r.width,4),c=be(t.start,r.width,4);n.start<=i+1&&a===c&&be(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function Se(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=ye(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let d=r.get(u);if(u.version!==d.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=yr.getPrimaries(yr.workingColorSpace),r=o.colorSpace===``?null:yr.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=b(o.image,!1,i.maxTextureSize);t=Pe(o,t);let r=a.convert(o.format,o.colorSpace),f=a.convert(o.type),m=ee(o.internalFormat,r,f,o.normalized,o.colorSpace,o.isVideoTexture);_e(c,o);let h,g=o.mipmaps,_=o.isVideoTexture!==!0,v=d.__version===void 0||l===!0,y=u.dataReady,C=T(o,t);if(o.isDepthTexture)m=w(o.format===we,o.type),v&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,f,null));else if(o.isDataTexture){if(g.length>0){_&&v&&n.texStorage2D(e.TEXTURE_2D,C,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],_?y&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,f,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,f,h.data);o.generateMipmaps=!1}else _?(v&&n.texStorage2D(e.TEXTURE_2D,C,m,t.width,t.height),y&&xe(o,t,r,f)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,f,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){_&&v&&n.texStorage3D(e.TEXTURE_2D_ARRAY,C,m,g[0].width,g[0].height,t.depth);for(let i=0,a=g.length;i<a;i++)if(h=g[i],o.format!==1023){if(r!==null){if(_){if(y){if(o.layerUpdates.size>0){let t=dt(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else gt(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?y&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,f,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,f,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{_&&v&&n.texStorage2D(e.TEXTURE_2D,C,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],o.format===1023?_?y&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,f,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,f,h.data):r===null?gt(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?y&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(_){if(v&&n.texStorage3D(e.TEXTURE_2D_ARRAY,C,m,t.width,t.height,t.depth),y){if(o.layerUpdates.size>0){let i=dt(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,f,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,f,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,f,t.data)}else if(o.isData3DTexture)_?(v&&n.texStorage3D(e.TEXTURE_3D,C,m,t.width,t.height,t.depth),y&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,f,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,f,t.data);else if(o.isFramebufferTexture){if(v){if(_)n.texStorage2D(e.TEXTURE_2D,C,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<C;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,f,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),p.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of p)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&v){let t=Fe(g[0]);n.texStorage2D(e.TEXTURE_2D,C,m,t.width,t.height)}for(let t=0,i=g.length;t<i;t++)h=g[t],_?y&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,f,h):n.texImage2D(e.TEXTURE_2D,t,m,r,f,h);o.generateMipmaps=!1}else if(_){if(v){let r=Fe(t);n.texStorage2D(e.TEXTURE_2D,C,m,r.width,r.height)}y&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,f,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,f,t);x(o)&&o.mipmapsAutoUpdate===!0&&S(c),d.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function P(t,o,s){if(o.image.length!==6)return;let c=ye(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=yr.getPrimaries(yr.workingColorSpace),r=o.colorSpace===``?null:yr.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=b(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=Pe(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),v=ee(o.internalFormat,g,_,o.normalized,o.colorSpace),y=o.isVideoTexture!==!0,C=u.__version===void 0||c===!0,E=l.dataReady,D=T(o,h);_e(e.TEXTURE_CUBE_MAP,o);let O;if(o.isDepthTexture){if(v=w(o.format===we,o.type),C){if(y)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,h.width,h.height,0,g,_,null)}}else if(f){y&&C&&n.texStorage2D(e.TEXTURE_CUBE_MAP,D,v,h.width,h.height);for(let t=0;t<6;t++){O=m[t].mipmaps;for(let r=0;r<O.length;r++){let i=O[r];o.format===1023?y?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,g,_,i.data):g===null?gt(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):y?E&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,i.data)}}}else{if(O=o.mipmaps,y&&C){O.length>0&&D++;let t=Fe(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,D,v,t.width,t.height)}for(let t=0;t<6;t++)if(p){y?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<O.length;r++){let i=O[r].image[t].image;y?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,i.width,i.height,0,g,_,i.data)}}else{y?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,g,_,m[t]);for(let r=0;r<O.length;r++){let i=O[r];y?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,g,_,i.image[t])}}}x(o)&&o.mipmapsAutoUpdate===!0&&S(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function Ce(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=ee(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),Me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,je(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function Te(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=w(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;Me(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,je(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,je(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=ee(o.internalFormat,c,l,o.normalized,o.colorSpace);Me(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,je(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,je(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function Ee(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?pe(i.depthTexture,0):ue(i.depthTexture,0);let u=c.__webglTexture,d=je(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)Me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)Me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function De(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)Ee(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?Ee(i.__webglFramebuffer[0],t,0):Ee(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),Te(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),Te(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}function F(t,n,i){let a=r.get(t);n!==void 0&&Ce(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&De(t)}function Oe(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,k),E(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&Me(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=ee(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=je(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),Te(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),_e(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)Ce(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else Ce(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);x(i)?S(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),_e(c,a),Ce(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),x(a)&&S(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),_e(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)Ce(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else Ce(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);x(i)?S(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&De(t)}function ke(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(x(a)&&a.mipmapsAutoUpdate===!0){let t=C(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),S(t),n.unbindTexture()}}}let Ae=[];function I(t){if(t.samples>0){if(Me(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(Ae.length=0,Ae.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&Ae.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Ae))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function je(e){return Math.min(i.maxSamples,e.samples)}function Me(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function Ne(e){let t=o.render.frame;d.get(e)!==t&&(d.set(e,t),e.update())}function Pe(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(yr.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&gt(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):ot(`WebGLTextures: Unsupported texture color space:`,n)),t}function Fe(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(u.width=e.naturalWidth||e.width,u.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(u.width=e.displayWidth,u.height=e.displayHeight):(u.width=e.width,u.height=e.height),u}this.allocateTextureUnit=ce,this.resetTextureUnits=ae,this.getTextureUnits=N,this.setTextureUnits=se,this.setTexture2D=ue,this.setTexture2DArray=de,this.setTexture3D=fe,this.setTextureCube=pe,this.rebindTextures=F,this.setupRenderTarget=Oe,this.updateRenderTargetMipmap=ke,this.updateMultisampleRenderTarget=I,this.setupDepthRenderbuffer=De,this.setupFrameBufferTexture=Ce,this.useMultisampledRTT=Me,this.dispose=M}function Io(e,t){function n(n,r=``){let i,a=yr.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var Lo=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Ro=`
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

}`,zo=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new rt(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new $n({vertexShader:Lo,fragmentShader:Ro,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new R(new Ct(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Bo=class extends N{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,g=new zo,_={},v=t.getContextAttributes(),y=null,x=null,S=[],C=[],ee=new vn,w=null,T=null,E=new Xn;E.viewport=new je;let D=new Xn;D.viewport=new je;let k=[E,D],A=new Wn,j=null,M=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=S[e];return t===void 0&&(t=new P,S[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=S[e];return t===void 0&&(t=new P,S[e]=t),t.getGripSpace()},this.getHand=function(e){let t=S[e];return t===void 0&&(t=new P,S[e]=t),t.getHandSpace()};function te(e){let t=C.indexOf(e.inputSource);if(t===-1)return;let n=S[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function ne(){r.removeEventListener(`select`,te),r.removeEventListener(`selectstart`,te),r.removeEventListener(`selectend`,te),r.removeEventListener(`squeeze`,te),r.removeEventListener(`squeezestart`,te),r.removeEventListener(`squeezeend`,te),r.removeEventListener(`end`,ne),r.removeEventListener(`inputsourceschange`,re);for(let e=0;e<S.length;e++){let t=C[e];t!==null&&(C[e]=null,S[e].disconnect(t))}j=null,M=null,g.reset();for(let e in _)delete _[e];if(e.setRenderTarget(y),f=null,d=null,u=null,r=null,x=null,se.stop(),n.isPresenting=!1,e.setPixelRatio(w),e.setSize(ee.width,ee.height,!1),T!==null){let e=T.camera;e.fov=T.fov,e.zoom=T.zoom,e.updateProjectionMatrix(),T=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&gt(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&gt(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(y=e.getRenderTarget(),r.addEventListener(`select`,te),r.addEventListener(`selectstart`,te),r.addEventListener(`selectend`,te),r.addEventListener(`squeeze`,te),r.addEventListener(`squeezestart`,te),r.addEventListener(`squeezeend`,te),r.addEventListener(`end`,ne),r.addEventListener(`inputsourceschange`,re),v.xrCompatible!==!0&&await t.makeXRCompatible(),w=e.getPixelRatio(),e.getSize(ee),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;v.depth&&(o=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=v.stencil?we:ue,a=v.stencil?$e:b);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),x=new O(d.textureWidth,d.textureHeight,{format:mn,type:h,depthTexture:new We(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),x=new O(f.framebufferWidth,f.framebufferHeight,{format:mn,type:h,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}x.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),se.setContext(r),se.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function re(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=C.indexOf(n);r>=0&&(C[r]=null,S[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=C.indexOf(n);if(r===-1){for(let e=0;e<S.length;e++)if(e>=C.length){C.push(n),r=e;break}else if(C[e]===null){C[e]=n,r=e;break}if(r===-1)break}let i=S[r];i&&i.connect(n)}}function ie(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;g.texture!==null&&(g.depthNear>0&&(t=g.depthNear),g.depthFar>0&&(n=g.depthFar)),A.near=D.near=E.near=t,A.far=D.far=E.far=n,(j!==A.near||M!==A.far)&&(r.updateRenderState({depthNear:A.near,depthFar:A.far}),j=A.near,M=A.far),A.layers.mask=e.layers.mask|6,E.layers.mask=A.layers.mask&-5,D.layers.mask=A.layers.mask&-3;let i=e.parent,a=A.cameras;ie(A,i);for(let e=0;e<a.length;e++)ie(a[e],i);A.projectionMatrix.copy(E.projectionMatrix),A.projectionMatrixInverse.copy(E.projectionMatrixInverse),T===null&&e.isPerspectiveCamera&&(T={camera:e,fov:e.fov,zoom:e.zoom}),ae(e,A,i)};function ae(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=Zt*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return A},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(A)},this.getCameraTexture=function(e){return _[e]};let N=null;function oe(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(x,f.framebuffer),e.setRenderTarget(x));let i=!1;t.length!==A.cameras.length&&(A.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(x,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(x))}let o=k[n];o===void 0&&(o=new Xn,o.layers.enable(n),o.viewport=new je,k[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(A.matrix.copy(o.matrix),A.matrix.decompose(A.position,A.quaternion,A.scale)),i===!0&&A.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&g.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=_[n];e||(e=new rt,_[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<S.length;e++){let t=C[e],n=S[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}N&&N(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let se=new Rr;se.setAnimationLoop(oe),this.setAnimationLoop=function(e){N=e},this.dispose=function(){}}},Vo=new S,Ho=new T;Ho.set(-1,0,0,0,1,0,0,0,1);function Uo(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,M(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(Vo.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(Ho),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function Wo(e,t,n,r){let i={},a={};function o(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])}function s(e,n){let o=i[e.id];o===void 0&&(m(e),o=c(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let u=t.render.frame;a[e.id]!==u&&(l(e),a[e.id]=u)}function c(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}function l(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)u(t[n],e,n,a);else u(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function u(t,n,r,i){if(f(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=h(i,!0);d(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else d(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function d(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function f(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)p(i[n],e,n)===!0&&(t=!0);return t}return p(i,r,a)}function p(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=o[e],r=h(t,s),i=n%16,a=i%r.boundary,l=i+a;n+=a,l!==0&&16-l<r.storage&&(n+=16-l),e===0&&(c=n),n+=r.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?gt(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):gt(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function g(t){let n=t.target;n.removeEventListener(`dispose`,g),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}return{bind:o,update:s,dispose:_}}var Go=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Ko=null;function qo(){return Ko===null&&(Ko=new Me(Go,16,16,le,$t),Ko.name=`DFG_LUT`,Ko.minFilter=gr,Ko.magFilter=gr,Ko.wrapS=Ye,Ko.wrapT=Ye,Ko.generateMipmaps=!1,Ko.needsUpdate=!0),Ko}var Jo=class{constructor(e={}){let{canvas:t=Nr(),context:n=null,depth:r=!0,stencil:a=!1,alpha:o=!1,antialias:s=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:u=`default`,failIfMajorPerformanceCaveat:d=!1,reversedDepthBuffer:f=!1,outputBufferType:p=h}=e;this.isWebGLRenderer=!0;let m;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);m=n.getContextAttributes().alpha}else m=o;let _=p,v=new Set([Ft,Ce,nt]),y=new Set([h,b,i,$e,Fe,Cn]),x=new Uint32Array(4),C=new Int32Array(4),ee={textures:[],min:[],max:[],resolution:[]},w=null,T=null,E=[],D=[],k=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let A=this,j=!1,M=null,te=null,ne=null,re=null;this._outputColorSpace=Xt;let ie=0,ae=0,N=null,oe=-1,se=null,ce=new je,le=new je,ue=null,de=new g(0),fe=0,pe=t.width,me=t.height,he=1,ge=null,_e=null,ve=new je(0,0,pe,me),ye=new je(0,0,pe,me),be=!1,xe=new St,Se=new _t,P=!1,we=!1,Te=new S,Ee=new F,De=new je,Oe={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ke=!1;function Ae(){return N===null?he:1}let I=n;function Me(e,n){return t.getContext(e,n)}let Ne,Pe,L,R,z,B,Le,Re,ze,Be,Ve,He,Ue,We,Ge,Ke,qe,Je,Ye,Xe,Ze,Qe,et;try{let e={alpha:!0,depth:r,stencil:a,antialias:s,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:u,failIfMajorPerformanceCaveat:d};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,it,!1),t.addEventListener(`webglcontextrestored`,V,!1),t.addEventListener(`webglcontextcreationerror`,at,!1),I===null){let t=`webgl2`;if(I=Me(t,e),I===null)throw Me(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}tt()}catch(e){throw t.removeEventListener(`webglcontextlost`,it,!1),t.removeEventListener(`webglcontextrestored`,V,!1),t.removeEventListener(`webglcontextcreationerror`,at,!1),ot(`WebGLRenderer: `+e.message),e}function tt(){Ne=new pi(I),Ne.init(),Ze=new Io(I,Ne),Pe=new qr(I,Ne,e,Ze),L=new Po(I,Ne),Pe.reversedDepthBuffer&&f&&L.buffers.depth.setReversed(!0),te=I.createFramebuffer(),ne=I.createFramebuffer(),re=I.createFramebuffer(),R=new gi(I),z=new mo,B=new Fo(I,Ne,L,z,Pe,Ze,R),Le=new fi(A),Re=new zr(I),Qe=new Gr(I,Re),ze=new mi(I,Re,R,Qe),Be=new vi(I,ze,Re,Qe,R),Je=new _i(I,Pe,B),Ge=new Jr(z),Ve=new po(A,Le,Ne,Pe,Qe,Ge),He=new Uo(A,z),Ue=new vo,We=new To(Ne),qe=new Wr(A,Le,L,Be,m,c),Ke=new No(A,Be,Pe),et=new Wo(I,R,Pe,L),Ye=new Kr(I,Ne,R),Xe=new hi(I,Ne,R),R.programs=Ve.programs,A.capabilities=Pe,A.extensions=Ne,A.properties=z,A.renderLists=Ue,A.shadowMap=Ke,A.state=L,A.info=R}_!==1009&&(k=new bi(_,t.width,t.height,s,r,a));let rt=new Bo(A,I);this.xr=rt,this.getContext=function(){return I},this.getContextAttributes=function(){return I.getContextAttributes()},this.forceContextLoss=function(){let e=Ne.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Ne.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return he},this.setPixelRatio=function(e){e!==void 0&&(he=e,this.setSize(pe,me,!1))},this.getSize=function(e){return e.set(pe,me)},this.setSize=function(e,n,r=!0){rt.isPresenting?gt(`WebGLRenderer: Can't change size while VR device is presenting.`):(pe=e,me=n,t.width=Math.floor(e*he),t.height=Math.floor(n*he),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),k!==null&&k.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(pe*he,me*he).floor()},this.setDrawingBufferSize=function(e,n,r){pe=e,me=n,he=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(_===1009)ot(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){gt(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}k.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(ce)},this.getViewport=function(e){return e.copy(ve)},this.setViewport=function(e,t,n,r){e.isVector4?ve.set(e.x,e.y,e.z,e.w):ve.set(e,t,n,r),L.viewport(ce.copy(ve).multiplyScalar(Ae()).round())},this.getScissor=function(e){return e.copy(ye)},this.setScissor=function(e,t,n,r){e.isVector4?ye.set(e.x,e.y,e.z,e.w):ye.set(e,t,n,r),L.scissor(le.copy(ye).multiplyScalar(Ae()).round())},this.getScissorTest=function(){return be},this.setScissorTest=function(e){L.setScissorTest(be=e)},this.setOpaqueSort=function(e){ge=e},this.setTransparentSort=function(e){_e=e},this.getClearColor=function(e){return e.copy(qe.getClearColor())},this.setClearColor=function(){qe.setClearColor(...arguments)},this.getClearAlpha=function(){return qe.getClearAlpha()},this.setClearAlpha=function(){qe.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(N!==null){let t=N.texture.format;e=v.has(t)}if(e){let e=N.texture.type,t=y.has(e),n=qe.getClearColor(),r=qe.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(x[0]=i,x[1]=a,x[2]=o,x[3]=r,I.clearBufferuiv(I.COLOR,0,x)):(C[0]=i,C[1]=a,C[2]=o,C[3]=r,I.clearBufferiv(I.COLOR,0,C))}else r|=I.COLOR_BUFFER_BIT}t&&(r|=I.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=I.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),r!==0&&I.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),M=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,it,!1),t.removeEventListener(`webglcontextrestored`,V,!1),t.removeEventListener(`webglcontextcreationerror`,at,!1),qe.dispose(),Ue.dispose(),We.dispose(),B.dispose(),z.dispose(),Le.dispose(),Be.dispose(),ze.dispose(),Qe.dispose(),et.dispose(),Ve.dispose(),rt.dispose(),rt.removeEventListener(`sessionstart`,pt),rt.removeEventListener(`sessionend`,mt),ht.stop()};function it(e){e.preventDefault(),Jn(`WebGLRenderer: Context Lost.`),j=!0}function V(){Jn(`WebGLRenderer: Context Restored.`),j=!1;let e=R.autoReset,t=Ke.enabled,n=Ke.autoUpdate,r=Ke.needsUpdate,i=Ke.type;tt(),R.autoReset=e,Ke.enabled=t,Ke.autoUpdate=n,Ke.needsUpdate=r,Ke.type=i}function at(e){ot(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function st(e){let t=e.target;t.removeEventListener(`dispose`,st),ct(t)}function ct(e){lt(e),z.remove(e)}function lt(e){let t=z.get(e).programs;t!==void 0&&(t.forEach(function(e){Ve.releaseProgram(e)}),e.isShaderMaterial&&Ve.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=Oe);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=At(e,t,n,r,i);L.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=ze.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;Qe.setup(i,r,s,n,c);let h,g=Ye;if(c!==null&&(h=Re.get(c),g=Xe,g.setIndex(h)),i.isMesh)r.wireframe===!0?(L.setLineWidth(r.wireframeLinewidth*Ae()),g.setMode(I.LINES)):g.setMode(I.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),L.setLineWidth(e*Ae()),i.isLineSegments?g.setMode(I.LINES):i.isLineLoop?g.setMode(I.LINE_LOOP):g.setMode(I.LINE_STRIP)}else i.isPoints?g.setMode(I.POINTS):i.isSprite&&g.setMode(I.TRIANGLES);if(i.isBatchedMesh){if(Ne.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?Re.get(c).bytesPerElement:1,o=z.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(I,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function ut(e,t,n,r){M!==null&&e.isNodeMaterial&&M.setObject(r,e),P===!0&&Ge.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,Et(e,t,r),e.side=0,e.needsUpdate=!0,Et(e,t,r),e.side=2):Et(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),M!==null&&M.renderStart(e,t,n),T=We.get(n),T.init(t),D.push(T),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(T.pushLight(e),e.castShadow&&T.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(T.pushLight(e),e.castShadow&&T.pushShadow(e))}),T.setupLights(),M!==null&&M.updateLights(T.state.lightsArray),we=this.localClippingEnabled,P=Ge.init(this.clippingPlanes,we),P===!0&&Ge.setGlobalState(this.clippingPlanes,t),M!==null&&Ke.render(T.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];ut(o,n,t,e),r.add(o)}else ut(i,n,t,e),r.add(i)}}),T=D.pop(),M!==null&&M.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=z.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Ne.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let dt=null;function ft(e){dt&&dt(e)}function pt(){ht.stop()}function mt(){ht.start()}let ht=new Rr;ht.setAnimationLoop(ft),typeof self<`u`&&ht.setContext(self),this.setAnimationLoop=function(e){dt=e,rt.setAnimationLoop(e),e===null?ht.stop():ht.start()},rt.addEventListener(`sessionstart`,pt),rt.addEventListener(`sessionend`,mt),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){ot(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(j===!0)return;M!==null&&M.renderStart(e,t);let n=rt.enabled===!0&&rt.isPresenting===!0,r=k!==null&&(N===null||n)&&k.begin(A,N);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),rt.enabled===!0&&rt.isPresenting===!0&&(k===null||k.isCompositing()===!1)&&(rt.cameraAutoUpdate===!0&&rt.updateCamera(t),t=rt.getCamera()),e.isScene===!0&&e.onBeforeRender(A,e,t,N),T=We.get(e,D.length),T.init(t),T.state.textureUnits=B.getTextureUnits(),D.push(T),Te.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?Se.setFromArrayCamera(t):xe.setFromProjectionMatrix(Te,Ie,t.reversedDepth),we=this.localClippingEnabled,P=Ge.init(this.clippingPlanes,we),w=Ue.get(e,E.length),w.init(),E.push(w),this.info.render.frame++,rt.enabled===!0&&rt.isPresenting===!0){let e=A.xr.getDepthSensingMesh();e!==null&&vt(e,t,-1/0,A.sortObjects)}vt(e,t,0,A.sortObjects),w.finish(),M!==null&&M.updateLights(T.state.lightsArray),A.sortObjects===!0&&w.sort(ge,_e),ke=rt.enabled===!1||rt.isPresenting===!1||rt.hasDepthSensing()===!1,ke&&qe.addToRenderList(w,e),this.info.autoReset===!0&&this.info.reset(),P===!0&&Ge.beginShadows();let i=T.state.shadowsArray;if(Ke.render(i,e,t),P===!0&&Ge.endShadows(),(r&&k.hasRenderPass())===!1){let n=w.opaque,r=w.transmissive;if(T.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++){let a=i[t];xt(n,r,e,a)}ke&&qe.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];yt(w,e,n,n.viewport)}}else r.length>0&&xt(n,r,e,t),ke&&qe.render(e),yt(w,e,t)}N!==null&&ae===0&&(B.updateMultisampleRenderTarget(N),B.updateRenderTargetMipmap(N)),r&&k.end(A),e.isScene===!0&&e.onAfterRender(A,e,t),Qe.resetDefaultState(),oe=-1,se=null,D.pop(),D.length>0?(T=D[D.length-1],B.setTextureUnits(T.state.textureUnits),P===!0&&Ge.setGlobalState(A.clippingPlanes,T.state.camera)):T=null,E.pop(),w=E.length>0?E[E.length-1]:null,M!==null&&M.renderEnd()};function vt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)T.pushLight(e),e.castShadow&&T.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?Se:xe;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&De.setFromMatrixPosition(e.matrixWorld).applyMatrix4(Te);let i=Be.update(e),a=e.material;a.visible&&w.push(e,i,a,n,De.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?Se:xe;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=Be.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),De.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),De.copy(e.boundingSphere.center)),De.applyMatrix4(e.matrixWorld).applyMatrix4(Te)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&w.push(e,i,c,n,De.z,s,t)}}else a.visible&&w.push(e,i,a,n,De.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)vt(i[e],t,n,r)}function yt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;T.setupLightsView(n),P===!0&&Ge.setGlobalState(A.clippingPlanes,n),r&&L.viewport(ce.copy(r)),i.length>0&&Ct(i,t,n),a.length>0&&Ct(a,t,n),o.length>0&&Ct(o,t,n),L.buffers.depth.setTest(!0),L.buffers.depth.setMask(!0),L.buffers.color.setMask(!0),L.setPolygonOffset(!1)}function xt(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(T.state.transmissionRenderTarget[r.id]===void 0){let e=Ne.has(`EXT_color_buffer_half_float`)||Ne.has(`EXT_color_buffer_float`);T.state.transmissionRenderTarget[r.id]=new O(1,1,{generateMipmaps:!0,type:e?$t:h,minFilter:Ar,samples:Math.max(4,Pe.samples),stencilBuffer:a,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:yr.workingColorSpace})}let i=T.state.transmissionRenderTarget[r.id],o=r.viewport||ce;i.setSize(o.z*A.transmissionResolutionScale,o.w*A.transmissionResolutionScale);let s=A.getRenderTarget(),c=A.getActiveCubeFace(),l=A.getActiveMipmapLevel();A.setRenderTarget(i),A.getClearColor(de),fe=A.getClearAlpha(),fe<1&&A.setClearColor(16777215,.5),A.clear(),ke&&qe.render(n);let u=A.toneMapping;A.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),T.setupLightsView(r),P===!0&&Ge.setGlobalState(A.clippingPlanes,r),Ct(e,n,r),B.updateMultisampleRenderTarget(i),B.updateRenderTargetMipmap(i),Ne.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,wt(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(B.updateMultisampleRenderTarget(i),B.updateRenderTargetMipmap(i))}A.setRenderTarget(s,c,l),A.setClearColor(de,fe),d!==void 0&&(r.viewport=d),A.toneMapping=u}function Ct(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&wt(o,t,n,s,l,c)}}function wt(e,t,n,r,i,a){M!==null&&i.isNodeMaterial&&M.setObject(e,i),e.onBeforeRender(A,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(A,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,A.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,A.renderBufferDirect(n,t,r,i,e,a),i.side=2):A.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(A,t,n,r,i,a)}function Tt(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function Et(e,t,n){t.isScene!==!0&&(t=Oe);let r=z.get(e),i=T.state.lights,a=T.state.shadowsArray,o=i.state.version,s=Ve.getParameters(e,i.state,a,t,n,T.state.lightProbeGridArray),c=Ve.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Le.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,st),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return kt(e,s),d}else s.uniforms=Ve.getUniforms(e),M!==null&&e.isNodeMaterial&&M.build(e,n,s),e.onBeforeCompile(s,A),d=Ve.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Ge.uniform),kt(e,s),r.needsLights=Mt(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=Tt(T.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function Dt(e,t,n,r,i){let a=z.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=Et(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function Ot(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=ka.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function kt(e,t){let n=z.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function At(e,t,n,r,i){t.isScene!==!0&&(t=Oe),B.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=N===null?A.outputColorSpace:N.isXRRenderTarget===!0?N.texture.colorSpace:yr.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Le.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(N===null||N.isXRRenderTarget===!0)&&(h=A.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=z.get(r),y=T.state.lights;if(P===!0&&(we===!0||e!==se)){let t=e===se&&r.id===oe;Ge.setState(r,e,t)}let b=!1,x=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Ge.numPlanes||v.numIntersection!==Ge.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===Tt(T.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(x=!0):b=!0:b=!0:(b=!0,v.__version=r.version);let S=v.currentProgram;(b===!0||x===!0)&&(S=x===!0?Dt(r,t,i,s,h):Et(r,t,i),M&&r.isNodeMaterial&&M.onUpdateProgram(r,S,v));let C=!1,w=!1,E=!1,D=S.getUniforms(),O=v.uniforms;if(L.useProgram(S.program)&&(C=!0,w=!0,E=!0),r.id!==oe&&(oe=r.id,w=!0),C||se!==e){L.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),D.setValue(I,`projectionMatrix`,e.projectionMatrix),D.setValue(I,`viewMatrix`,e.matrixWorldInverse);let t=D.map.cameraPosition;t!==void 0&&t.setValue(I,Ee.setFromMatrixPosition(e.matrixWorld)),Pe.logarithmicDepthBuffer&&D.setValue(I,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&D.setValue(I,`isOrthographic`,e.isOrthographicCamera===!0),se!==e&&(se=e,w=!0,E=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&D.setValue(I,`sunShadowMap`,y.state.sunShadowMap,B),y.state.directionalShadowMap.length>0&&D.setValue(I,`directionalShadowMap`,y.state.directionalShadowMap,B),y.state.spotShadowMap.length>0&&D.setValue(I,`spotShadowMap`,y.state.spotShadowMap,B),y.state.pointShadowMap.length>0&&D.setValue(I,`pointShadowMap`,y.state.pointShadowMap,B)),i.isSkinnedMesh){D.setOptional(I,i,`bindMatrix`),D.setOptional(I,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),D.setValue(I,`boneTexture`,e.boneTexture,B))}i.isBatchedMesh&&(D.setOptional(I,i,`batchingTexture`),D.setValue(I,`batchingTexture`,i._matricesTexture,B),D.setOptional(I,i,`batchingIdTexture`),D.setValue(I,`batchingIdTexture`,i._indirectTexture,B),D.setOptional(I,i,`batchingColorTexture`),i._colorsTexture!==null&&D.setValue(I,`batchingColorTexture`,i._colorsTexture,B));let k=n.morphAttributes;if((k.position!==void 0||k.normal!==void 0||k.color!==void 0)&&Je.update(i,n,S),(w||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,D.setValue(I,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(O.envMapIntensity.value=t.environmentIntensity),O.dfgLUT!==void 0&&(O.dfgLUT.value=qo()),w){if(D.setValue(I,`toneMappingExposure`,A.toneMappingExposure),v.needsLights&&jt(O,E),a&&r.fog===!0&&He.refreshFogUniforms(O,a),He.refreshMaterialUniforms(O,r,he,me,T.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=ee,t=0;for(let n of T.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;O.probesSH.value=e.textures,O.probesMin.value=e.min,O.probesMax.value=e.max,O.probesResolution.value=e.resolution}ka.upload(I,Ot(v),O,B)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(ka.upload(I,Ot(v),O,B),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&D.setValue(I,`center`,i.center),D.setValue(I,`modelViewMatrix`,i.modelViewMatrix),D.setValue(I,`normalMatrix`,i.normalMatrix),D.setValue(I,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];et.update(n,S),et.bind(n,S)}}return S}function jt(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function Mt(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return ie},this.getActiveMipmapLevel=function(){return ae},this.getRenderTarget=function(){return N},this.setRenderTargetTextures=function(e,t,n){let r=z.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),z.get(e.texture).__webglTexture=t,z.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=z.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){N=e,ie=t,ae=n;let r=null,i=!1,a=!1;if(e){let o=z.get(e);if(o.__useDefaultFramebuffer!==void 0){L.bindFramebuffer(I.FRAMEBUFFER,o.__webglFramebuffer),ce.copy(e.viewport),le.copy(e.scissor),ue=e.scissorTest,L.viewport(ce),L.scissor(le),L.setScissorTest(ue),oe=-1;return}if(o.__webglFramebuffer===void 0)B.setupRenderTarget(e);else if(o.__hasExternalTextures)B.rebindTextures(e,z.get(e.texture).__webglTexture,z.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&z.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);B.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=z.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&B.useMultisampledRTT(e)===!1?z.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,ce.copy(e.viewport),le.copy(e.scissor),ue=e.scissorTest}else ce.copy(ve).multiplyScalar(he).floor(),le.copy(ye).multiplyScalar(he).floor(),ue=be;if(n!==0&&(r=te),L.bindFramebuffer(I.FRAMEBUFFER,r)&&L.drawBuffers(e,r),L.viewport(ce),L.scissor(le),L.setScissorTest(ue),i){let r=z.get(e.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=z.get(e.textures[t]);I.framebufferTextureLayer(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=z.get(e.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,t.__webglTexture,n)}oe=-1};function Nt(e){let t=z.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=Pe.textureFormatReadable(e.format),t.__typeReadable=Pe.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){ot(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=z.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){L.bindFramebuffer(I.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+s);let u=Nt(o);if(u.__formatReadable===!1){ot(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){ot(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&I.readPixels(t,n,r,i,Ze.convert(c),Ze.convert(l),a)}finally{let e=N===null?null:z.get(N).__webglFramebuffer;L.bindFramebuffer(I.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=z.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){L.bindFramebuffer(I.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+s);let d=Nt(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=I.createBuffer();I.bindBuffer(I.PIXEL_PACK_BUFFER,f),I.bufferData(I.PIXEL_PACK_BUFFER,a.byteLength,I.STREAM_READ),I.readPixels(t,n,r,i,Ze.convert(l),Ze.convert(u),0),I.bindBuffer(I.PIXEL_PACK_BUFFER,null);let p=N===null?null:z.get(N).__webglFramebuffer;L.bindFramebuffer(I.FRAMEBUFFER,p);let m=I.fenceSync(I.SYNC_GPU_COMMANDS_COMPLETE,0);return I.flush(),await bt(I,m,4),I.bindBuffer(I.PIXEL_PACK_BUFFER,f),I.getBufferSubData(I.PIXEL_PACK_BUFFER,0,a),I.bindBuffer(I.PIXEL_PACK_BUFFER,null),I.deleteBuffer(f),I.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;B.setTexture2D(e,0),I.copyTexSubImage2D(I.TEXTURE_2D,n,0,0,o,s,i,a),L.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=Ze.convert(t.format),_=Ze.convert(t.type),v;t.isData3DTexture?(B.setTexture3D(t,0),v=I.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(B.setTexture2DArray(t,0),v=I.TEXTURE_2D_ARRAY):(B.setTexture2D(t,0),v=I.TEXTURE_2D),L.activeTexture(I.TEXTURE0),L.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,t.flipY),L.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),L.pixelStorei(I.UNPACK_ALIGNMENT,t.unpackAlignment);let y=L.getParameter(I.UNPACK_ROW_LENGTH),b=L.getParameter(I.UNPACK_IMAGE_HEIGHT),x=L.getParameter(I.UNPACK_SKIP_PIXELS),S=L.getParameter(I.UNPACK_SKIP_ROWS),C=L.getParameter(I.UNPACK_SKIP_IMAGES);L.pixelStorei(I.UNPACK_ROW_LENGTH,h.width),L.pixelStorei(I.UNPACK_IMAGE_HEIGHT,h.height),L.pixelStorei(I.UNPACK_SKIP_PIXELS,l),L.pixelStorei(I.UNPACK_SKIP_ROWS,u),L.pixelStorei(I.UNPACK_SKIP_IMAGES,d);let ee=e.isDataArrayTexture||e.isData3DTexture,w=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=z.get(e),r=z.get(t),h=z.get(n.__renderTarget),g=z.get(r.__renderTarget);L.bindFramebuffer(I.READ_FRAMEBUFFER,h.__webglFramebuffer),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)ee&&(I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,z.get(e).__webglTexture,i,d+n),I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,z.get(t).__webglTexture,a,m+n)),I.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,I.DEPTH_BUFFER_BIT,I.NEAREST);L.bindFramebuffer(I.READ_FRAMEBUFFER,null),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||z.has(e)){let n=z.get(e),r=z.get(t);L.bindFramebuffer(I.READ_FRAMEBUFFER,ne),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,re);for(let e=0;e<c;e++)ee?I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):I.framebufferTexture2D(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,n.__webglTexture,i),w?I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):I.framebufferTexture2D(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,r.__webglTexture,a),i===0?w?I.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):I.copyTexSubImage2D(v,a,f,p,l,u,o,s):I.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,I.COLOR_BUFFER_BIT,I.NEAREST);L.bindFramebuffer(I.READ_FRAMEBUFFER,null),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else w?e.isDataTexture||e.isData3DTexture?I.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?I.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):I.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?I.texSubImage2D(I.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?I.compressedTexSubImage2D(I.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):I.texSubImage2D(I.TEXTURE_2D,a,f,p,o,s,g,_,h);L.pixelStorei(I.UNPACK_ROW_LENGTH,y),L.pixelStorei(I.UNPACK_IMAGE_HEIGHT,b),L.pixelStorei(I.UNPACK_SKIP_PIXELS,x),L.pixelStorei(I.UNPACK_SKIP_ROWS,S),L.pixelStorei(I.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&I.generateMipmap(v),L.unbindTexture()},this.initRenderTarget=function(e){z.get(e).__webglFramebuffer===void 0&&B.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?B.setTextureCube(e,0):e.isData3DTexture?B.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?B.setTexture2DArray(e,0):B.setTexture2D(e,0),L.unbindTexture()},this.resetState=function(){ie=0,ae=0,N=null,L.reset(),Qe.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return Ie}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=yr._getDrawingBufferColorSpace(e),t.unpackColorSpace=yr._getUnpackColorSpace()}};function Yo(e,t,n){let r=!1;for(let i=0,a=e.length-2;i<e.length;a=i,i+=2)e[i+1]>n!=e[a+1]>n&&t<(e[a]-e[i])*(n-e[i+1])/(e[a+1]-e[i+1])+e[i]&&(r=!r);return r}function Xo(e){let t=0,n=0;for(let r=0;r<e.length;r+=2)t+=e[r],n+=e[r+1];let r=e.length/2;return{x:t/r,z:n/r}}function Zo(e,t={x0:1/0,x1:-1/0,z0:1/0,z1:-1/0}){for(let n=0;n<e.length;n+=2)t.x0=Math.min(t.x0,e[n]),t.x1=Math.max(t.x1,e[n]),t.z0=Math.min(t.z0,e[n+1]),t.z1=Math.max(t.z1,e[n+1]);return t}function Qo(e,t,r,i,a,o){let s=a-r,c=o-i,l=s*s+c*c;return l?n(((e-r)*s+(t-i)*c)/l,0,1):0}function $o(e,t,n,r,i,a){let o=Qo(e,t,n,r,i,a);return Math.hypot(e-n-(i-n)*o,t-r-(a-r)*o)}function es(e){let t=0;for(let n=0,r=e.length-2;n<e.length;r=n,n+=2)t+=e[r]*e[n+1]-e[n]*e[r+1];return t/2}function ts(e){return Math.abs(es(e))}var ns=`#b8322a`,rs=`#bdb6a8`,is=`#8a857b`,as=`#2f4f7f`,os=`#3d5e90`,ss=`#d2692f`,cs=[.27,.27,.27,0,1.62,0,Qt],ls=ce([.14,.38,.2,.345,1.25,.06,as]),us=[[.62,.12,.15,-.07,1.1,.19,as],[.1,.11,.08,.27,1.1,.2,Qt],[.62,.12,.15,.07,1.17,.23,as],[.1,.11,.1,-.27,1.19,.21,Qt]],ds=[...ce([.13,.12,.4,.33,1.1,.26,as]),...ce([.1,.11,.08,.33,1.1,.5,Qt])],fs={id:`plat-pelle`,body:{hipY:.8,legX:.13,leg:[[.19,.68,.21,0,-.34,0,as],[.23,.06,.25,0,-.64,0,os],[.21,.13,.27,0,-.735,.03,De]],leftLeg:[[.13,.13,.02,0,-.42,.115,ss]],body:[[.55,.66,.28,0,1.125,0,as],[.48,.28,.14,0,.92,.19,as],...ls,...us,[.13,.06,.13,0,1.47,0,Qt],cs,[.29,.1,.29,0,1.78,0,ns],[.29,.04,.16,0,1.75,.21,ns],[.1,.05,.01,0,1.8,.15,ss],[.06,.012,.005,0,1.802,.1575,I],[.29,.22,.08,0,1.45,.17,rs]]},head:cs,face:{brow:is,browH:.035,browDy:-.02,browCock:.025,eyeH:.6,smile:!1},grime:{mudM:.3,mud:.45,wear:.15}},ps={...fs,body:{...fs.body,body:fs.body.body.flatMap(e=>e===us[0]?ds:us.includes(e)?[]:[e])}},ms={...fs,body:{...fs.body,body:fs.body.body.filter(e=>!ls.includes(e)&&!us.includes(e)),arms:{shoulderY:1.42,x:.345,arm:[[.14,.38,.2,0,-.17,.06,as],[.13,.34,.15,0,-.52,.08,as],[.1,.11,.08,0,-.73,.08,Qt]]}}},hs={x:-444.96,z:1026.31},gs={x:-.7881,z:.6156},_s={x:-.6156,z:-.7881};-Math.atan2(gs.z,gs.x);var vs={uMin:-20,uMax:39,depth:62,gateHalf:6},{uMin:ys,uMax:bs,depth:xs,gateHalf:Ss}=vs,Cs={u:0,v:10},ws={BENCH:`bench`,SHELF:`shelf`,RACK:`rack`,POST:`post`,DRUM:`drum`,STACK:`stack`};ws.BENCH,ws.SHELF,ws.RACK,ws.POST,ws.DRUM,ws.STACK;function Ts(e,t,n={x:0,z:0}){return n.x=hs.x+e*gs.x+t*_s.x,n.z=hs.z+e*gs.z+t*_s.z,n}new F,new F,new F,new F,H(8158328),H(2762790),H(8158328);var Es=1e4,Ds=.001,Os=new F,ks=new F,As=new F,js=new F,Ms=e=>`${Math.round(e.x*Es)},${Math.round(e.y*Es)},${Math.round(e.z*Es)}`;function Ns(e,t,{noFeet:n=!1},r){let i=e.getAttribute(`position`),a=e.getIndex(),o=a?a.count:i.count,s=Math.cos(br.DEG2RAD*t),c=new Map,l=e=>a?a.getX(e):e,u=[``,``,``],d=[0,0,0];for(let e=0;e+2<o;e+=3)if(Os.fromBufferAttribute(i,l(e)),ks.fromBufferAttribute(i,l(e+1)),As.fromBufferAttribute(i,l(e+2)),u[0]=Ms(Os),u[1]=Ms(ks),u[2]=Ms(As),u[0]!==u[1]&&u[1]!==u[2]&&u[2]!==u[0]){d[0]=Os.y,d[1]=ks.y,d[2]=As.y,hr.getNormal(Os,ks,As,js);for(let t=0;t<3;t++){let i=(t+1)%3,a=`${u[t]}_${u[i]}`,o=`${u[i]}_${u[t]}`,l=c.get(o),f=l||(n?c.get(a):null);f?((l?1:-1)*(f.nx*js.x+f.ny*js.y+f.nz*js.z)<=s&&r(f.t,f.j,e,t),n?(c.delete(o),c.delete(a)):c.set(o,null)):c.has(a)||c.set(a,{t:e,j:t,nx:js.x,ny:js.y,nz:js.z,topY:Math.max(d[t],d[i]),apexY:d[(t+2)%3]})}}for(let e of c.values())e&&(!n||e.apexY<=e.topY+Ds)&&r(e.t,e.j,-1,-1)}function Ps(e,t,n={}){let r=e.getAttribute(`position`),i=e.getIndex(),a=[],o=e=>i?i.getX(e):e;Ns(e,t,n,(e,t)=>{Os.fromBufferAttribute(r,o(e+t)),ks.fromBufferAttribute(r,o(e+(t+1)%3)),a.push(Os.x,Os.y,Os.z,ks.x,ks.y,ks.z)});let s=new At;return s.setAttribute(`position`,new ye(a,3)),s}function Fs(e,t,n={}){if(e.hasAttribute(`inkEdge`)||!Is(e))return!1;let r=e.getIndex(),i=r?r.count:e.getAttribute(`position`).count,a=new Uint8Array(Math.floor(i/3)),o=new Uint8Array(a.length);if(Ns(e,t,n,(e,t,n,r)=>{a[e/3]|=1<<t,n>=0?a[n/3]|=1<<r:o[e/3]|=1<<t}),r){let t=e.toNonIndexed(),n=[e.index,...Object.values(e.attributes)];e.setIndex(null);for(let n of Object.keys(t.attributes))e.setAttribute(n,t.getAttribute(n));e.morphAttributes=t.morphAttributes;for(let e of n)e instanceof an&&e.dispose()}let s=new Uint8Array(i*4);for(let e=0;e+2<i;e+=3){let t=a[e/3],n=o[e/3]*32;for(let r=0;r<3;r++){let i=(e+r)*4;s[i+r]=255,s[i+3]=n;for(let e=0;e<3;e++)t&1<<e||(s[i+(e+2)%3]=255)}}return e.setAttribute(hn,new an(s,4,!0)),!0}function Is(e){return!Object.values(e.morphAttributes).some(e=>e.length>0)&&!Object.values(e.attributes).some(e=>e.isInstancedBufferAttribute||e.isInterleavedBufferAttribute&&e.data instanceof Lt)}var Ls=.7,Rs=5,zs=1;function Bs(e,t,n){if(!t)return{ring:e,yAt:()=>n,roofY:()=>n,sides:[e]};let[r,i,a,o,s]=t,c=Math.hypot(a-r,o-i),l=(i-o)/c,u=(a-r)/c,d=Math.min(s*Ls,Rs),f=e=>(e.x-r)*l+(e.z-i)*u,p=e=>{let t=f(e);return Math.abs(t)<1e-6?0:t},m=e=>n+d*(1-Math.abs(f(e))/s),h=e=>Math.max(n,m(e)),g=[],_=[];return e.forEach((t,n)=>{let r=e[(n+1)%e.length],i=p(t),a=p(r);if(g.push(t),_.push(i),i*a<0){let e=i/(i-a);g.push({x:t.x+(r.x-t.x)*e,z:t.z+(r.z-t.z)*e}),_.push(0)}}),{ring:g,yAt:h,roofY:m,sides:[1,-1].map(e=>g.filter((t,n)=>e*_[n]>=0)).filter(e=>e.length>2)}}function Vs(e,t,n,r){for(let i of r??e.b.keys()){let r=e.b[i],a=r.p,o=a.length/2,s=[],c=1e9,l=-1e9,u=1e9,d=-1e9,f=1e9,p=-1e9;for(let e=0;e<o;e++){let n=a[e*2],r=a[e*2+1],i=t.heightAt(n,r);s.push({x:n,z:r}),c=Math.min(c,i),l=Math.max(l,i),u=Math.min(u,n),d=Math.max(d,n),f=Math.min(f,r),p=Math.max(p,r)}let m=c-zs,h=l+r.h,g=es(a);n({building:r,outline:s,lo:c,hi:l,base:m,top:h,area:Math.abs(g),winding:Math.sign(g),centre:{x:(u+d)/2,z:(f+p)/2},...Bs(s,r.g,h)},i)}}var Hs=2.8,Us=1.25,Ws=.9,Gs=.2,Ks=.25;function qs(e,t){let n=e+Gs,r=t-Ks;return{yb:n,yt:r,rows:Math.max(1,Math.round((r-n)/Hs))}}var Js=3.2,Ys=3,Xs=.9,Zs=1.6,Qs=.4;function $s(e,t){if(e<(t?Zs:Ys))return null;let n=e-2*(t?Qs:Xs),r=Math.max(1,Math.round(n/Js)),i=Math.min(Math.max(n/r,.9*Js),1.15*Js,e/r);return{count:r,start:(e-r*i)/2,tile:i}}var ec=.45;vt.TRACK,Ts(Cs.u,Cs.v);var tc=400,nc=35,rc=4,ic=22;function ac(e,t,n){let r={s:0,d:1/0,side:1,x:0,z:0},i=0;for(let a=1;a<e.length;a++){let[o,s]=e[a-1],[c,l]=e[a],u=Math.hypot(c-o,l-s),d=$o(t,n,o,s,c,l);if(d<r.d){let e=(c-o)*(n-s)-(l-s)*(t-o),a=Qo(t,n,o,s,c,l);r={s:i+a*u,d,side:e>0?1:-1,x:o+a*(c-o),z:s+a*(l-s)}}i+=u}return r}function oc(e,t,n,r,i){let a=null,o=new Set;return t.forEachSegmentNear(r,i,nc,(s,c,l,u,d)=>{if(o.has(d))return;o.add(d);let f=t.lines[d];if(f.c>vt.STREET||e.r[d].s===Dt.SIDEWALK||!n(d))return;let p=ac(f.p,r,i);p.d<=nc&&(!a||p.d<a.d)&&(a={ri:d,...p})}),a}function sc(e,t,n,r,i){let a=null;for(let o=0;o<i.length;o++){let{p:s}=i[o];for(let[i,c]of[[s[0],s[s.length-1]],[s[s.length-1],s[0]]]){let s=Math.hypot(c[0]-n,c[1]-r);if(s>=(a?.toHouseM??ic))continue;let l=ac(e.p,i[0],i[1]);l.d>wt[e.c]/2+rc||l.side!==t&&l.d>1||(a={di:o,toHouseM:s,alongM:l.s})}}return a}function cc(e,t,n){let r=t.lines.flatMap((t,n)=>e.r[n].s===Dt.DRIVEWAY&&t.p.length>1?[n]:[]),i=r.map(e=>t.lines[e]),a=[];for(let r of e.b){let o=ts(r.p);if(r.k!==Zn.OTHER||o<40||o>tc)continue;let{x:s,z:c}=Xo(r.p),l=oc(e,t,n,s,c);if(!l)continue;let u={key:`h${Math.round(s*10)}.${Math.round(c*10)}`,x:s,z:c,outline:r.p,ri:l.ri,side:l.side,alongM:l.s,atDriveway:!1};a.push({front:u,driveway:sc(t.lines[l.ri],l.side,s,c,i)})}let o=new Map;for(let{driveway:e}of a)e&&e.toHouseM<(o.get(e.di)??1/0)&&o.set(e.di,e.toHouseM);return a.map(({front:e,driveway:t})=>t&&o.get(t.di)===t.toHouseM?{...e,alongM:t.alongM,atDriveway:!0,drivewayRi:r[t.di]}:e)}function lc(e){let t=[0];for(let n=1;n<e.length;n++)t.push(t[n-1]+Math.hypot(e[n][0]-e[n-1][0],e[n][1]-e[n-1][1]));return t}function uc(e,t,n){let r=0,i=t.length-1;for(;i-r>1;){let e=r+i>>1;t[e]<n?r=e:i=e}let a=e[r],o=e[i],s=t[i]-t[r]||1,c=Math.max(0,Math.min(1,(n-t[r])/s));return{x:a[0]+(o[0]-a[0])*c,z:a[1]+(o[1]-a[1])*c,tx:(o[0]-a[0])/s,tz:(o[1]-a[1])/s}}var dc=1.2,fc=2.1,pc=.15,mc=1.6,hc=1.6,gc={GABLE:`gable`,FLAT:`flat`},_c=1.6,vc=2.45,yc={[gc.GABLE]:.3,[gc.FLAT]:.1},bc=.2,xc=.25,Sc=7919,Cc=.3,wc=1/2;function Tc(e,t,n,r=()=>!0){if(!n)return-1;let i=e.length,a=-1,o=Cc,s=0;for(let c=0;c<i;c++){let l=e[c],u=e[(c+1)%i],d=Math.hypot(u.x-l.x,u.z-l.z);if(d<hc||!r(c,d))continue;let f=t*(u.z-l.z)/d,p=-t*(u.x-l.x)/d,m=n.x-(l.x+u.x)/2,h=n.z-(l.z+u.z)/2,g=(f*m+p*h)/(Math.hypot(m,h)||1);(g>o+1e-9||Math.abs(g-o)<=1e-9&&d>s)&&(a=c,o=g,s=d)}return a}function Ec(e,t,n){let r=Math.max(dc,mc,_c)/2;if(!t)return e>=hc?e/2:null;let i=[];if(t.count===1){let n=t.start+t.tile/2;for(let t of[(n-wc)/2,(n+wc+e)/2])t>=r&&t<=e-r&&Math.abs(t-n)>=1.3&&i.push(t)}for(let n=1;n<t.count;n++){let a=t.start+n*t.tile;a>=r&&a<=e-r&&i.push(a)}return i.length?i[Math.min(i.length-1,Math.floor(n*i.length))]:null}var Dc=e=>xe(Math.round(e.centre.x*10),Math.round(e.centre.z*10));function Oc(e,t,n){let{ring:r,yAt:i,hi:a,winding:o}=e,s=r.length,c=e.area>450,l=Tc(r,o,t,(e,t)=>Math.min(i(r[e]),i(r[(e+1)%s]))-(a+.45)>2.4&&Ec(t,$s(t,c),n)!==null);if(l<0)return null;let u=r[l],d=r[(l+1)%s],f=Math.hypot(d.x-u.x,d.z-u.z),p=Ec(f,$s(f,c),n);if(p===null)return null;let m=(d.x-u.x)/f,h=(d.z-u.z)/f;return{wall:l,along:p,x:u.x+m*p,z:u.z+h*p,nx:o*h,nz:-o*m}}function kc(e,t){let{ring:n,yAt:r,hi:i,building:a,centre:o}=e;if(xe(Math.round(o.x*10)+Sc,Math.round(o.z*10))<xc)return null;let s=a.g?gc.GABLE:gc.FLAT,c=i+ec+vc+yc[s],l=Math.min(r(n[t.wall]),r(n[(t.wall+1)%n.length]));return c+bc<=l?{kind:s,top:c}:null}function Ac(e,t,n,r){let i=oc(e,t,()=>!0,n,r);return i&&{x:i.x,z:i.z}}function jc(e,t,n=cc(e,t,()=>!0)){let r=new Map(n.map(e=>[e.outline,e])),i=new Map;return n=>{let a=r.get(n);if(!a){let r=Xo(n);return Ac(e,t,r.x,r.z)}let o=t.lines[a.ri].p;return i.has(a.ri)||i.set(a.ri,lc(o)),uc(o,i.get(a.ri),a.alongM)}}var Mc=({building:e,area:t})=>e.k!==Zn.CHURCH&&t>=40&&t<=1500,Nc=.3,Pc=(e,t)=>Number.isFinite(t)?Math.floor(e/t):0,Fc=(e,t,n=250)=>`${Pc(e,n)},${Pc(t,n)}`,Ic=class{make;values=new Map;constructor(e){this.make=e}at(e,t){let n=Fc(e,t),r=this.values.get(n);return r===void 0&&(r=this.make(),this.values.set(n,r)),r}get all(){return[...this.values.values()]}},Lc=(e,t)=>t>0?[...e].reverse():e;function Rc(e,t,n=0){let{ring:r,yAt:i,sides:a,outline:o,base:s,top:c,winding:l}=e,u=Lc(r,l),d=u.length;for(let e=0;e<d;e++){let r=u[e],a=u[(e+1)%d],o=i(r)-n,c=i(a)-n;t(r.x,s,r.z,`wallFoot`),t(a.x,s,a.z,`wallFoot`),t(a.x,c,a.z,`wallTop`),t(r.x,s,r.z,`wallFoot`),t(a.x,c,a.z,`wallTop`),t(r.x,o,r.z,`wallTop`)}for(let e of a){let n=e.map(e=>new vn(e.x,e.z));for(let[r,a,o]of zn.triangulateShape(n,[]))t(e[o].x,i(e[o]),e[o].z,`roof`),t(e[a].x,i(e[a]),e[a].z,`roof`),t(e[r].x,i(e[r]),e[r].z,`roof`)}let f=e.building.s;if(f){let e=Lc(o,l),n=e.length,r=0,i=0;for(let e of o)r+=e.x/n,i+=e.z/n;for(let a=0;a<n;a++){let o=e[a],s=e[(a+1)%n];t(o.x,c,o.z,`roof`),t(s.x,c,s.z,`roof`),t(r,c+f,i,`roof`)}}}var zc=(e,t,n)=>{let r=new At;r.setAttribute(`position`,new ye(e,3)),n&&r.setAttribute(`color`,new ye(n,3)),r.computeVertexNormals();let i=new R(r,t);return i.castShadow=!0,i.receiveShadow=!0,i},Bc=class{meshes;constructor(e,t,{material:n,colours:r,extra:i,wallDrop:a,indices:o}){let s=new Ic(()=>({positions:[],vertexColours:[]}));Vs(e,t,(e,t)=>{let n=r(e,t);if(!n)return;let{positions:o,vertexColours:c}=s.at(e.centre.x,e.centre.z),l=(e,t,n,r)=>{o.push(e,t,n),c.push(r.r,r.g,r.b)};Rc(e,(e,t,r,i)=>{l(e,t,r,i===`roof`?n.roof:i===`wallTop`?n.wall:n.wallFoot)},a?.(e)),i?.(e,l,t)},o),this.meshes=s.all.map(({positions:e,vertexColours:t})=>zc(e,n,t))}dispose(){for(let e of this.meshes)e.geometry.dispose()}},Vc=`house shells`,Hc=`house frames`,Uc=20,Wc=.06,Gc=`#304d61`,Kc=.1,qc=H(`#f1efe8`),Jc=H(Fn),Yc=H(Gc),Xc=.03,Zc=.022,Qc=.018,$c={x:.56,y0:-.56,y1:-.5},el=[],tl=(e,t,n,r,i,a,o,s,c,l)=>{let u=[[e,t],[n,t],[n,r],[e,r]],d=[[i,a],[o,a],[o,s],[i,s]];for(let e=0;e<4;e++){let t=(e+1)%4;el.push({q:[[u[e][0],u[e][1],c],[u[t][0],u[t][1],c],[d[t][0],d[t][1],c],[d[e][0],d[e][1],c]],c:l})}},nl=(e,t,n,r,i,a)=>{let o=[[e,t],[n,t],[n,r],[e,r]];for(let e=0;e<4;e++){let[t,n]=o[e],[r,s]=o[(e+1)%4];el.push({q:[[t,n,0],[r,s,0],[r,s,i],[t,n,i]],c:a})}};{let e=Wc,[t,n,r,i]=[-.42,-.436,.42,.436];tl(-.5,-.5,.5,.5,-.478,-.482,.478,.482,e,Jc),tl(-.478,-.482,.478,.482,t-Zc,n-Qc,r+Zc,i+Qc,e,qc),tl(t-Zc,n-Qc,r+Zc,i+Qc,t,n,r,i,e,Jc),nl(-.5,-.5,.5,.5,e,qc),el.push({q:[[t,n,Xc],[r,n,Xc],[r,i,Xc],[t,i,Xc]],c:Yc});let{x:a,y0:o,y1:s}=$c,c=Kc,l=s-Qc;el.push({q:[[-a,o,c],[a,o,c],[a,l,c],[-a,l,c]],c:qc},{q:[[-a,l,c],[a,l,c],[a,s,c],[-a,s,c]],c:Jc},{q:[[-a,s,c],[a,s,c],[a,s,0],[-a,s,0]],c:qc},{q:[[-a,o,0],[-a,o,c],[-a,s,c],[-a,s,0]],c:qc},{q:[[a,o,c],[a,o,0],[a,s,0],[a,s,c]],c:qc})}el.length*2;function rl(){let e=[],t=[];for(let{q:n,c:r}of el)for(let i of[0,1,2,0,2,3])e.push(...n[i]),t.push(r.r,r.g,r.b);let n=new At;return n.setAttribute(`position`,new ye(e,3)),n.setAttribute(`color`,new ye(t,3)),n.computeVertexNormals(),n}var il=new S,al=new F,ol=new ze,sl=new F,cl=new F(0,1,0),ll=class{windows;mesh;cellStart;cellWindows;x0;z0;cols;rows;span;radiusM;filledX=1/0;filledZ=1/0;constructor(e,t,{radiusM:n}){this.windows=t,this.radiusM=n;let r=t.length/6,i=e=>Math.floor(t[e*6]/Uc),a=e=>Math.floor(t[e*6+2]/Uc),o=0,s=0,c=0,l=0;for(let e=0;e<r;e++){let t=i(e),n=a(e);(e===0||t<o)&&(o=t),(e===0||n<s)&&(s=n),(e===0||t>c)&&(c=t),(e===0||n>l)&&(l=n)}this.x0=o,this.z0=s,this.cols=c-o+1,this.rows=l-s+1;let u=e=>(a(e)-s)*this.cols+(i(e)-o);this.cellStart=new Int32Array(this.cols*this.rows+1);for(let e=0;e<r;e++)this.cellStart[u(e)+1]++;for(let e=0;e<this.cols*this.rows;e++)this.cellStart[e+1]+=this.cellStart[e];this.cellWindows=new Int32Array(r);let f=this.cellStart.slice(0,-1);for(let e=0;e<r;e++)this.cellWindows[f[u(e)]++]=e;this.span=Math.ceil((n+8)/Uc);let p=this.mostInReach()||1;this.mesh=new Vn(rl(),new ke({vertexColors:!0,name:Hc}),p),this.mesh.instanceMatrix.setUsage(d),this.mesh.count=0,this.mesh.castShadow=!1,this.mesh.receiveShadow=!0,this.mesh.frustumCulled=!1,e.add(this.mesh)}get capacity(){return this.mesh.instanceMatrix.count}get filledAt(){return{x:this.filledX,z:this.filledZ}}update(e,t){if(Math.hypot(e-this.filledX,t-this.filledZ)<8)return;this.filledX=e,this.filledZ=t;let n=this.windows,r=this.radiusM+8,i=Math.floor(e/Uc)-this.x0,a=Math.floor(t/Uc)-this.z0,o=this.capacity,s=0;for(let c=Math.max(0,a-this.span);c<=Math.min(this.rows-1,a+this.span);c++)for(let a=Math.max(0,i-this.span);a<=Math.min(this.cols-1,i+this.span);a++){let i=c*this.cols+a;for(let a=this.cellStart[i];a<this.cellStart[i+1]&&s<o;a++){let i=this.cellWindows[a]*6;Math.hypot(n[i]-e,n[i+2]-t)>r||(al.set(n[i],n[i+1],n[i+2]),ol.setFromAxisAngle(cl,n[i+3]),sl.set(n[i+4],n[i+5],1),this.mesh.setMatrixAt(s++,il.compose(al,ol,sl)))}}if(this.mesh.count=s,!s)return;let c=this.mesh.instanceMatrix;c.clearUpdateRanges(),c.addUpdateRange(0,s*16),c.needsUpdate=!0}mostInReach(){let{cols:e,rows:t,span:n}=this,r=new Int32Array((e+1)*(t+1)),i=(t,n)=>r[n*(e+1)+t];for(let n=0;n<t;n++)for(let t=0;t<e;t++){let a=n*e+t;r[(n+1)*(e+1)+t+1]=this.cellStart[a+1]-this.cellStart[a]+i(t,n+1)+i(t+1,n)-i(t,n)}let a=0;for(let r=0;r<t;r++)for(let o=0;o<e;o++){let s=Math.max(0,o-n),c=Math.max(0,r-n),l=Math.min(e,o+n+1),u=Math.min(t,r+n+1);a=Math.max(a,i(l,u)-i(s,u)-i(l,c)+i(s,c))}return a}},ul=Js,dl=Hs,fl=.04,pl=.07,ml=.08,hl=.07,gl=.815,_l=.2,vl=.28,yl=.08,bl=.05,xl=.045,Sl=.065,Cl=.5,wl=.15,Tl=.05,El=`#f1efe8`,Dl=`#5b5d5b`,Ol=[`#4f5e4e`,`#45566a`,`#5e5148`,`#9c3a2c`,`#899786`].map(e=>H(e)),kl=.07,Al=.16,jl=.35,Ml=.15,Nl=.06,Pl=[`#9c3a2c`,`#9c3a2c`,`#a8452f`,`#e8e2d2`,`#e8e2d2`,`#d9b65a`,`#cfc8b8`,`#8d9a8f`],Fl=[`#c9c5bb`,`#b8b3a6`,`#d6d0c0`,`#a7aeb0`],Il=`#4d4a48`,Ll=`#a8573f`,Rl=.35;function zl(e,t){let n=ts(e.p)>450?Fl:Pl;return{wall:n[Math.floor(ne(t,`wall`)*n.length)],roof:ne(t,`roof`)<Rl?Il:Ll}}function Bl(e,t,n,{maxAnisotropy:r,skip:i=[],flatWalls:a=!1,boardSeams:o=!1,toonWindows:s=!1,windowFramesM:c=0,litWindows:l,windowSpill:u,streetAt:d,noDoorAt:f=[],shopfronts:p}){let m=e=>i.some(t=>Yo(e,t.x,t.z)),h=(t,n)=>e.heightAt(t,n),_=(()=>{let e=document.createElement(`canvas`);e.width=e.height=128;let t=e.getContext(`2d`),n=e=>e/ul*128,i=e=>128-e/dl*128;t.translate(n(ul/2-1.3),0),t.fillStyle=`#f1efe8`;let a=Ws+Us,o=.08,c=hl,l=Ws+gl;t.fillRect(n(.8),i(a),n(1),i(Ws)-i(a)),t.fillStyle=s?Gc:`#26323a`,t.fillRect(n(.88),i(a-o),n(1-2*o),i(Ws+o)-i(a-o)),s||(t.fillStyle=`#f1efe8`,t.fillRect(n(1.3-c/2),i(a-o),n(c),i(Ws+o)-i(a-o)),t.fillRect(n(.88),i(l+c/2),n(1-2*o),i(l-c/2)-i(l+c/2)));let u=t.getImageData(0,0,128,128).data,d=[0,0,0],f=0;for(let e=0;e<u.length;e+=4)if(u[e+3]>0){for(let t=0;t<3;t++)d[t]+=u[e+t];f++}let p=d.map(e=>Math.round(e/Math.max(f,1))),m=new Uint8Array(u.length);for(let e=0;e<128;e++){let t=e*128*4,n=(127-e)*128*4;for(let e=0;e<512;e+=4){let r=u[t+e+3];for(let i=0;i<3;i++)m[n+e+i]=r>0?u[t+e+i]:p[i];m[n+e+3]=r}}let h=new Me(m,128,128);return h.wrapS=h.wrapT=ve,h.colorSpace=Xt,h.anisotropy=r,h.magFilter=gr,h.minFilter=Ar,h.generateMipmaps=!0,h.needsUpdate=!0,h})(),v=new g,y=new g,b=new g,x={wall:v,wallFoot:b,roof:y},S=H(El),C=H(Dl),ee=(e,...[t,n,r,i,a,o,s,c])=>e.push(t,a,n,r,s,i,r,c,i,t,a,n,r,c,i,t,o,n),w=(e,t,n,...r)=>{let[i,a,o]=r,s=a[0]-i[0],c=a[1]-i[1],l=a[2]-i[2],u=o[0]-i[0],d=o[1]-i[1],f=o[2]-i[2],p=(c*f-l*d)*n[0]+(l*u-s*f)*n[1]+(s*d-c*u)*n[2];for(let n of p>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2])e(r[n][0],r[n][1],r[n][2],t)},T=[0,1,0],E=[0,-1,0],D=(e,t,n,r,i,a,o)=>{let s=a/2,c=[[t-s,n-s],[t-s,n+s],[t+s,n+s],[t+s,n-s]],l=[];for(let e=0;e<4;e++){let t=c[e],n=c[(e+1)%4];ee(l,t[0],t[1],n[0],n[1],r,i,r,i)}l.push(t-s,i,n-s,t+s,i,n+s,t+s,i,n-s,t-s,i,n-s,t-s,i,n+s,t+s,i,n+s);for(let t=0;t<l.length;t+=3)e(l[t],l[t+1],l[t+2],o)},O=({building:e},n)=>{let{wall:r,roof:i}=t[n];return v.set(e.colour||r).convertSRGBToLinear(),y.set(i).convertSRGBToLinear(),m(e.p)?null:(b.copy(v).multiplyScalar(a?1:.62),x)},k=e=>Mc(e)&&!m(e.building.p),A=e=>e.building.g&&k(e)?Ml:0,j=({building:e,area:t})=>o&&!e.k&&t<=450&&!m(e.p),M=e=>{let t=e.length,n=Array(t).fill(0),r=e.map((n,r)=>{let i=e[(r+1)%t],a=Math.hypot(i.x-n.x,i.z-n.z);return a<.001?null:{ux:(i.x-n.x)/a,uz:(i.z-n.z)/a,len:a}}),i=(e,t)=>e.ux*t.ux+e.uz*t.uz>.999,a=e=>{for(let n=1;n<t;n++){let i=r[(e-n+t)%t];if(i)return i}return null},o=Math.max(0,r.findIndex((e,t)=>{let n=a(t);return e&&n&&!i(e,n)})),s=0,c=null;for(let e=0;e<t;e++){let a=(o+e)%t,l=r[a];l&&(n[a]=c&&i(l,c)?s:0,s=n[a]+l.len/_l,c=l)}return n},te=({bp:e,bu:t},n,r,i,a,o,s,c,l,u)=>{let d=s+o/_l;ee(e,n.x+i*.02,n.z+a*.02,r.x+i*.02,r.z+a*.02,c,l,c,u),t.push(s,0,d,0,d,1,s,0,d,1,s,1)},ne=(e,{ring:t,yAt:n,base:r,winding:i})=>{let a=M(t);for(let o=0;o<t.length;o++){let s=t[o],c=t[(o+1)%t.length],l=Math.hypot(c.x-s.x,c.z-s.z);l<.001||te(e,s,c,i*(c.z-s.z)/l,-i*(c.x-s.x)/l,l,a[o],r,n(s),n(c))}},re=(e,t,n,r,i,a,o)=>{if(!k(e)){j(e)&&ne(n,e);return}let{building:m,area:g,ring:_,yAt:b,roofY:x,base:O,top:A,hi:re,winding:ie}=e,ae=_.length,{yb:N,yt:oe,rows:se}=qs(re,A),ce=i?l:void 0,le=i?u:void 0,ue=0,de=(e,t)=>{let n=Math.hypot(t.x-e.x,t.z-e.z)||1;return[ie*(t.z-e.z)/n,-ie*(t.x-e.x)/n]},fe=j(e)?M(_):null,pe=d&&!p?.has(o)&&!f.some(e=>Yo(m.p,e.x,e.z))?Oc(e,d(m.p),a):null,me=p?.get(o),he=pe&&kc(e,pe);for(let i=0;i<ae;i++){let o=_[i],l=_[(i+1)%ae],u=l.x-o.x,d=l.z-o.z,f=Math.hypot(u,d);if(f<.001)continue;let p=f<.4,D=u/f,k=d/f,A=ie*k,j=-ie*D,M=de(_[(i+ae-1)%ae],o),ne=de(l,_[(i+2)%ae]),ge=(e,t,n)=>-n/Math.max(.3,1+A*e[0]+j*e[1])*(e[0]*D+e[1]*k)*t,_e=(e,t=!0)=>{let n=t?ge(M,1,e):0,r=t?ge(ne,-1,e):0;return[o.x+A*e-D*n,o.z+j*e-k*n,l.x+A*e+D*r,l.z+j*e+k*r]},ve=e=>f+ge(M,1,e)+ge(ne,-1,e)>0,ye=!!me&&[o,l].every(e=>{let t=e.x-me.ax,n=e.z-me.az,r=t*me.ux+n*me.uz;return Math.abs(t*me.nx+n*me.nz)<bl&&r>-.05&&r<me.len+bl}),be=$s(f,g>450);if(be){let t=be.count,[i,a,l,u]=_e(fl,!1),d=i+D*be.start,f=a+k*be.start,p=l-D*be.start,m=u-k*be.start,h=+!!ye,g=N+h*(oe-N)/se;if(h<se&&(ie>0?ee(n.wp,p,m,d,f,g,oe,g,oe):ee(n.wp,d,f,p,m,g,oe,g,oe),n.wu.push(0,h,t,h,t,se,0,h,t,se,0,se)),ce||c||le){let n=be.tile,i=(oe-N)/se,a=Math.atan2(A,j);for(let l=0;l<t;l++)for(let t=0;t<se;t++){let u=be.start+(l+.5)*n,d=N+(t+(Ws+Us/2)/dl)*i,f=ue++,p=e.centre,m=(1-2*ml)*n/ul;ye&&t===0||(t===0&&le?.add(o.x+D*u,o.z+k*u,A,j,D,k,m,p,f),ce?.add(o.x+D*u+A*pl,d,o.z+k*u+j*pl,D,k,m/2,(Us-2*ml)*i/dl/2,p,f,Nc,!1,s?void 0:{halfW:hl*n/ul/2,halfH:hl*i/dl/2,up:(gl-Us/2)*i/dl}),c&&r.push(o.x+D*u+A*fl,d,o.z+k*u+j*fl,a,n*1/ul,i*Us/dl))}}}let xe=b(o),Se=b(l),P=re+ec,[Ce,we,Te,Ee]=_e(yl),De=[A,0,j];if(fe){let e=m.g?ve(jl)?Ml:0:.22;te(n,o,l,A,j,f,fe[i],P,xe-e,Se-e)}w(t,C,De,[Ce,O,we],[Te,O,Ee],[Te,P,Ee],[Ce,P,we]),w(t,C,T,[o.x,P,o.z],[l.x,P,l.z],[Te,P,Ee],[Ce,P,we]);let F=pe?.wall===i?pe.along:null;if(F!==null){let e=(e,t,n)=>[o.x+D*e+A*t,n,o.z+k*e+j*t],n=dc/2,r=1/2,i=mc/2,[s,,c]=e(F,Cl,0),l=Math.min(h(s,c),P-wl)-Tl;if(w(t,S,De,e(F-n,xl,P),e(F+n,xl,P),e(F+n,xl,P+fc+pc),e(F-n,xl,P+fc+pc)),w(t,Ol[Math.floor(a*997)%Ol.length],De,e(F-r,Sl,P),e(F+r,Sl,P),e(F+r,Sl,P+fc),e(F-r,Sl,P+fc)),w(t,C,T,e(F-i,yl,P),e(F+i,yl,P),e(F+i,Cl,P),e(F-i,Cl,P)),w(t,C,De,e(F-i,Cl,l),e(F+i,Cl,l),e(F+i,Cl,P),e(F-i,Cl,P)),w(t,C,[D,0,k],e(F+i,yl,l),e(F+i,Cl,l),e(F+i,Cl,P),e(F+i,yl,P)),w(t,C,[-D,0,-k],e(F-i,yl,l),e(F-i,Cl,l),e(F-i,Cl,P),e(F-i,yl,P)),he){let n=P+vc,r=_c/2,i=xl,a=n+yc[he.kind];if(w(t,S,E,e(F-r,i,n),e(F+r,i,n),e(F+r,1,n),e(F-r,1,n)),he.kind===gc.GABLE){let o=yc[gc.GABLE];w(t,y,[-D*o,r,-k*o],e(F-r,i,n),e(F,i,a),e(F,1,a),e(F-r,1,n)),w(t,y,[D*o,r,k*o],e(F+r,i,n),e(F,i,a),e(F,1,a),e(F+r,1,n)),w(t,S,De,e(F-r,1,n),e(F+r,1,n),e(F,1,a),e(F,1,a))}else{w(t,y,T,e(F-r,i,a),e(F+r,i,a),e(F+r,1,a),e(F-r,1,a)),w(t,S,De,e(F-r,1,n),e(F+r,1,n),e(F+r,1,a),e(F-r,1,a));for(let o of[-1,1])w(t,S,[o*D,0,o*k],e(F+o*r,i,n),e(F+o*r,1,n),e(F+o*r,1,a),e(F+o*r,i,a))}}}if(m.g&&ve(jl)){let[e,n,r,i]=_e(jl),a=Math.min(xe,x({x:e,z:n})),s=Math.min(Se,x({x:r,z:i}));w(t,y,T,[o.x,xe,o.z],[l.x,Se,l.z],[r,s,i],[e,a,n]),w(t,S,De,[e,a,n],[r,s,i],[r,s-Ml,i],[e,a-Ml,n]),w(t,S,E,[o.x,xe-Ml,o.z],[l.x,Se-Ml,l.z],[r,s-Ml,i],[e,a-Ml,n])}else if(m.g)w(t,v,De,[o.x,xe-Ml,o.z],[l.x,Se-Ml,l.z],[l.x,Se,l.z],[o.x,xe,o.z]);else{let[e,n,r,i]=_e(Nl),a=-.22;w(t,S,De,[e,xe+a,n],[r,Se+a,i],[r,Se+.02,i],[e,xe+.02,n]),w(t,S,E,[o.x,xe+a,o.z],[l.x,Se+a,l.z],[r,Se+a,i],[e,xe+a,n]),w(t,S,T,[o.x,xe+.02,o.z],[l.x,Se+.02,l.z],[r,Se+.02,i],[e,xe+.02,n])}if(p)continue;let Oe=s?Al:kl,ke=_e(Oe);for(let[e,n,r]of[[o,_[(i+ae-1)%ae],1],[l,_[(i+2)%ae],-1]]){let i=r>0?e.x-n.x:n.x-e.x,a=r>0?e.z-n.z:n.z-e.z,o=Math.hypot(i,a)||1;if(Math.abs((i*k-a*D)/o)<.3)continue;let c=Math.min(s?Al:.18,f/2),l=ke[r>0?0:2],u=ke[r>0?1:3],d=e.x+D*c*r,p=e.z+k*c*r,h=b(e)-(m.g?Ml:.2);w(t,S,De,[l,P,u],[d+A*Oe,P,p+j*Oe],[d+A*Oe,h,p+j*Oe],[l,h,u]),w(t,S,[D*r,0,k*r],[d,P,p],[d+A*Oe,P,p+j*Oe],[d+A*Oe,h,p+j*Oe],[d,h,p])}}if(m.g){let[e,n,r,i]=m.g,a=e+(r-e)*.3,o=n+(i-n)*.3,s=b({x:a,z:o});Yo(m.p,a,o)&&D(t,a,o,s-.6,s+.9,.6,h(a,o)*7%1<.5?H(`#8a3b2d`):H(`#d8d2c4`))}},ie=new ke({name:Vc,vertexColors:!0,side:2}),ae=new ke({map:_,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),N=(e,t,n)=>{let r=new At;return r.setAttribute(`position`,new ye(e,3)),r.setAttribute(`uv`,new ye(t,2)),new R(r,n)},oe=o?(()=>{let e=document.createElement(`canvas`);e.width=32,e.height=4;let t=e.getContext(`2d`);t.globalAlpha=vl,t.fillStyle=`#${Fn.toString(16).padStart(6,`0`)}`,t.fillRect(0,0,2,4);let n=new kr(e);return n.colorSpace=Xt,n.wrapS=n.wrapT=ve,n.anisotropy=r,new Tn({map:n,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})})():null;return(t,r,i=!1)=>{let a={wp:[],wu:[],bp:[],bu:[]},o=[],s=[],c=new Bc({b:t},e,{material:ie,colours:O,extra:(e,t,r)=>re(e,t,a,o,i,n[r],r),wallDrop:A,indices:r}).meshes;for(let e of c)e.userData[It]=!0,e.userData[rr]=!0,e.userData[sr]=!0,s.push(e);if(a.wp.length){let e=N(a.wp,a.wu,ae);e.geometry.computeVertexNormals(),e.receiveShadow=!0,e.renderOrder=-1,s.push(e)}if(oe&&a.bp.length){let e=N(a.bp,a.bu,oe);e.renderOrder=-2,s.push(e)}return{objects:s,frames:o}}}var Vl=e=>({p:e.p.slice(),h:e.h,g:e.g?.slice(),colour:e.colour}),Hl=(e,t)=>e===t||!!e&&!!t&&e.length===t.length&&e.every((e,n)=>e===t[n]),Ul=(e,t)=>e.h===t.h&&e.colour===t.colour&&Hl(e.p,t.p)&&Hl(e.g,t.g);function Wl(e){let{x0:t,x1:n,z0:r,z1:i}=Zo(e.p);return Fc((t+n)/2,(r+i)/2)}var Gl=e=>e.k?{wall:e.k===2?`#9c3a2c`:`#efece3`,roof:e.k===2?`#a8573f`:`#3f4447`}:null;function Kl(e){let{x0:t,x1:n,z0:r,z1:i}=Zo(e.p);return Dc({centre:{x:(t+n)/2,z:(r+i)/2}})}var ql=class{scene;paintByIndex;doorRollByIndex;chunkByIndex=[];meshesByChunk=new Map;framesByChunk=new Map;indicesByChunk=new Map;drawn;draw;windowFramesM;near=null;constructor(e,t,n,r,{rnd:i,pick:a,baseCount:o,...s}){this.scene=e,this.windowFramesM=s.windowFramesM??0,this.paintByIndex=t.map((e,t)=>Gl(e)??(t>=o?zl(e,n[t]):{wall:a(ts(e.p)>450?Fl:Pl),roof:i()<Rl?Il:Ll})),this.doorRollByIndex=t.map(Kl),this.draw=Bl(r,this.paintByIndex,this.doorRollByIndex,s),this.drawn=t.map(Vl),t.forEach((e,t)=>{this.join(t,Wl(e))});for(let e of this.indicesByChunk.keys())this.redraw(t,e,!0);s.litWindows?.finish(e),this.windowFramesM&&this.refillFrames()}get frames(){return this.near}update(e,t){let n=[],r=new Set;for(let t=e.length;t<this.drawn.length;t++){let e=this.indicesByChunk.get(this.chunkByIndex[t])??[];e.splice(e.indexOf(t),1),r.add(this.chunkByIndex[t])}this.drawn.length=Math.min(this.drawn.length,e.length),this.paintByIndex.length=this.doorRollByIndex.length=this.chunkByIndex.length=this.drawn.length,e.forEach((e,i)=>{let a=this.drawn[i];if(a&&Ul(a,e))return;n.push(i),a?r.add(this.chunkByIndex[i]):(this.paintByIndex[i]=Gl(e)??zl(e,t[i]),this.doorRollByIndex[i]=Kl(e));let o=Wl(e);this.chunkByIndex[i]!==o&&this.join(i,o),r.add(o),this.drawn[i]=Vl(e)});for(let t of r)this.redraw(e,t);return this.windowFramesM&&r.size&&this.refillFrames(),n}join(e,t){let n=this.chunkByIndex[e];if(n!==void 0){let t=this.indicesByChunk.get(n)??[];t.splice(t.indexOf(e),1)}let r=this.indicesByChunk.get(t)??[],i=r.findIndex(t=>t>e);r.splice(i<0?r.length:i,0,e),this.indicesByChunk.set(t,r),this.chunkByIndex[e]=t}redraw(e,t,n=!1){for(let e of this.meshesByChunk.get(t)??[])this.scene.remove(e),e.traverse(e=>e.geometry?.dispose());let r=this.indicesByChunk.get(t)??[];if(!r.length){this.meshesByChunk.delete(t),this.framesByChunk.delete(t);return}let{objects:i,frames:a}=this.draw(e,r,n);this.scene.add(...i),this.meshesByChunk.set(t,i),this.framesByChunk.set(t,a)}refillFrames(){let e=this.near?.filledAt;this.near&&(this.scene.remove(this.near.mesh),this.near.mesh.geometry.dispose(),this.near.mesh.dispose(),this.near.mesh.material.dispose());let t=[...this.framesByChunk.values()].flat();this.near=t.length?new ll(this.scene,new Float32Array(t),{radiusM:this.windowFramesM}):null,e&&this.near?.update(e.x,e.z)}};new F(0,1,0),new ze,new st,new F,new F,new F,new jn,new jn,new S,new S,new ze,new F,new F(0,1,0);var Jl={PLAYER:`player`,TRAFFIC:`traffic`,PEOPLE:`people`,CATS:`cats`,POLICE:`police`,PHYSICS:`physics`,CAR_MESHES:`car-meshes`,CROWD_MESHES:`crowd-meshes`,LIGHTS:`lights`,EFFECTS:`effects`,RAGDOLLS:`ragdolls`,AUDIO:`audio`,CAMERA:`camera`,HUD:`hud`,SCENE_WALK:`scene-walk`,RENDER:`render`,OTHER:`other`},Yl=Object.values(Jl);Object.fromEntries(Yl.map((e,t)=>[e,t]));var Xl=`paint_matt`,Zl={metalness:0,roughness:1},Ql=`paintBase`,$l=`paintLook`,eu=`paint`,tu=e=>e.userData[eu],nu=(e,t)=>{e.userData[eu]=t},ru=e=>e.userData[$l];function iu(e,t){e.userData[Ql]??={metalness:e.metalness,roughness:e.roughness,name:e.name};let n=e.userData[Ql],r=t===xr.METALLIC||t===xr.PEARL,i=t===xr.MATT,a=i?Zl:r?_e:n;e.metalness=a.metalness,e.roughness=a.roughness,e.name=i?Xl:n.name,fe(e,t===xr.METALLIC),kn(e,t===xr.PEARL),e.userData[$l]=t}function au(e,t,n){let r=t.name===Xl;if(e.has(t)&&r===(n===xr.MATT))return t;let i=t.clone();return e.delete(t)&&t.dispose(),e.add(i),i}var ou=[9,45,132,255],su=32,cu=[[.125,ou[0]],[.375,ou[1]],[.625,ou[2]],[1-.5/su,ou[3]]],lu={paint:ou,matt:[60,95,135,185],rubber:[9,26,52,82],metal:[30,200,70,255],glass:[12,28,50,165],lamp:[110,130,150,180],house:[9,32,72,125,185,255],ground:Array.from({length:su},(e,t)=>{let n=(t+.5)/su;if(n<=cu[0][0])return cu[0][1];let r=cu.findIndex(([e])=>e>=n),[i,a]=cu[r-1],[o,s]=cu[r];return Math.round(a+(n-i)/(o-i)*(s-a))})},uu=1.22,du=.4,fu=.67,pu=20,mu=`inkSmall`,hu=new F,gu=e=>(e instanceof ke||e instanceof k||e instanceof Te)&&(e.onBeforeCompile===_.prototype.onBeforeCompile||qn(e)||qt(e)),_u=e=>!e.transparent&&!e.alphaTest,vu=e=>Array.isArray(e)?e.every(_u):_u(e),yu=e=>e.transparent;function bu(e){let t=e.name.toLowerCase();return t===`ground relief`?`ground`:t===`house shells`?`house`:/glass|glazing|window/.test(t)?`glass`:/lamp|lens|beam|indicator|reflector/.test(t)?`lamp`:/rubber|tire|tyre|weatherstrip/.test(t)?`rubber`:t===`paint_matt`?`matt`:/chrome|alloy/.test(t)||e instanceof Te&&e.metalness>=.5?`metal`:`paint`}function xu(e=ou){let t=new Me(Uint8Array.from(e),e.length,1,ae);return t.minFilter=f,t.magFilter=f,t.needsUpdate=!0,t}var Su=class{renderer;gradients=new Map;toons=new WeakMap;toonArrays=new WeakMap;inkGeometries=new WeakMap;footlessInkGeometries=new WeakMap;sharedInk=new Map;inkChecked=new WeakSet;inkNearM;inkOn=!0;eye=new F;inkMaterial;pullInk=e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>\nmvPosition.xyz *= ${.999.toFixed(6)};\ngl_Position = projectionMatrix * mvPosition;`)};swapped=[];originals=[];lights=[];intensities=[];makeScreenInk;lap;screenInk=null;screenInkCamera=null;screenInkFailed=!1;drawsScreenInk=!1;inkKinds=new WeakMap;unbakeableInk=new WeakSet;drawnWithoutEdges=new WeakSet;markForScreenInk(e,t){if(!this.drawsScreenInk)return;let n=e.material;if(!n)return;let r=Array.isArray(n)?n.some(yu):yu(n);e.userData[er]=+!r;let i=On.NONE;if(t&&e instanceof R&&vu(e.material)){let t=this.inkKinds.get(e);t===void 0?(i=this.isSmall(e)?On.SMALL:On.ANY_DISTANCE,this.inkKinds.set(e,i)):i=t}let a=e instanceof R&&e.geometry.hasAttribute(`inkEdge`),o=e.userData.inkPassKind===On.NONE&&i!==On.NONE&&a&&this.drawnWithoutEdges.has(e);if(i===On.NONE&&e instanceof R&&!a&&this.drawnWithoutEdges.add(e),e.userData[Bn]=i,o)this.rebuildShaders(e.material),this.drawnWithoutEdges.delete(e);else if(i!==On.NONE){let{geometry:t,material:n}=e;if(a||this.unbakeableInk.has(t))return;if(!Fs(t,34,{noFeet:!!e.userData.toonInkNoFeet})){this.unbakeableInk.add(t);return}this.rebuildShaders(n),this.drawnWithoutEdges.delete(e)}}rebuildShaders(e){for(let t of Array.isArray(e)?e:[e]){t.needsUpdate=!0;let e=this.toons.get(t);e&&(e.needsUpdate=!0)}}isSmall(e){return e.geometry.boundingSphere||e.geometry.computeBoundingSphere(),e.updateWorldMatrix(!0,!1),!e.userData.toonInkAnyDistance&&(e.geometry.boundingSphere?.radius??0)*e.matrixWorld.getMaxScaleOnAxis()<pu}addInk(e){if(!vu(e.material))return;let t=!!e.userData[rr],n=t?this.footlessInkGeometries:this.inkGeometries,r=this.isSmall(e),i=e.userData[Kt],a=typeof i==`string`?this.sharedInk.get(i):n.get(e.geometry);a||(a=Ps(e.geometry,34,{noFeet:t}),a.computeBoundingSphere(),typeof i==`string`?this.sharedInk.set(i,a):(n.set(e.geometry,a),this.disposeWith(n,e.geometry,a)));let o=new jt(a,this.inkMaterial);o.renderOrder=10,o.raycast=()=>{},r&&(o.userData[mu]=!0),e.add(o),o.updateWorldMatrix(!1,!1)}visit(e,t){if(!e.visible&&!e.userData[mu])return;let n=t||!!e.userData.toonInk;this.swapIn(e,n);let{children:r}=e;for(let e=0;e<r.length;e++)this.visit(r[e],n)}swapIn(e,t){if(e.userData[mu]){if(!this.inkOn)return;let t=e.geometry.boundingSphere,n=0;t?(hu.copy(t.center).applyMatrix4(e.matrixWorld),n=t.radius*e.matrixWorld.getMaxScaleOnAxis()):hu.setFromMatrixPosition(e.matrixWorld),e.visible=hu.distanceTo(this.eye)-n<this.inkNearM+(e.visible?5:0);return}if(this.makeScreenInk?this.markForScreenInk(e,t):this.inkOn&&t&&e instanceof R&&!(e instanceof Vn)&&!(e instanceof Gt)&&!this.inkChecked.has(e)&&(this.inkChecked.add(e),this.addInk(e)),e instanceof cr?this.scaleLight(e,du):e instanceof Fr&&this.scaleLight(e,uu),!(e instanceof R))return;let n=e.material,r=this.toonFor(n);r!==n&&(this.swapped.push(e),this.originals.push(n),e.material=r)}constructor(e,{coarse:t=!1,screenInk:n,lap:r}={}){this.renderer=e,this.makeScreenInk=n??null,this.lap=r??null,this.inkMaterial=new un({color:H(Fn),transparent:!0,opacity:fu,depthWrite:!1}),this.inkMaterial.onBeforeCompile=this.pullInk,this.inkNearM=t?40:60}set ink(e){this.inkOn=e,this.inkMaterial.visible=e}render(e,t){let n=e.matrixWorldAutoUpdate;n&&e.updateMatrixWorld(),t.updateWorldMatrix(!0,!1),this.eye.setFromMatrixPosition(t.matrixWorld);try{e.matrixWorldAutoUpdate=!1;let n=this.inkOn?this.screenInkFor(e,t):null;this.drawsScreenInk=n!==null,this.visit(e,!1),this.lap?.(Jl.SCENE_WALK),n&&this.drewScreenInk(n)||this.renderer.render(e,t),this.lap?.(Jl.RENDER)}finally{e.matrixWorldAutoUpdate=n;for(let e=0;e<this.swapped.length;e++)this.swapped[e].material=this.originals[e];for(let e=0;e<this.lights.length;e++)this.lights[e].intensity=this.intensities[e];this.swapped.length=0,this.originals.length=0,this.lights.length=0,this.intensities.length=0,this.lap?.(Jl.SCENE_WALK)}}screenInkFor(e,t){if(!this.makeScreenInk||this.screenInkFailed||!(t instanceof Xn))return null;if(this.screenInk&&this.screenInkCamera!==t){try{this.screenInk.dispose()}catch(e){return this.giveUpScreenInk(e),null}this.screenInk=null}if(!this.screenInk){try{this.screenInk=this.makeScreenInk(e,t)}catch(e){return this.giveUpScreenInk(e),null}this.screenInkCamera=t}return this.screenInk}drewScreenInk(e){try{return e.render(),!0}catch(e){return this.giveUpScreenInk(e),!1}}giveUpScreenInk(e){console.warn(`Ink pass failed: the world is drawn without ink`,e),this.screenInkFailed=!0;try{this.screenInk?.dispose()}catch{}this.screenInk=null,this.screenInkCamera=null}disposeWith(e,t,n){let r=()=>{t.removeEventListener(`dispose`,r),e.delete(t),n.dispose()};t.addEventListener(`dispose`,r)}scaleLight(e,t){this.lights.push(e),this.intensities.push(e.intensity),e.intensity*=t}toonFor(e){if(!Array.isArray(e))return this.toonForOne(e);let t=this.toonArrays.get(e);if(!t)t=e.map(e=>this.toonForOne(e)),this.toonArrays.set(e,t);else for(let n=0;n<e.length;n++)t[n]=this.toonForOne(e[n]);return t}toonForOne(e){if(!gu(e))return e;let t=this.toons.get(e);return t||(t=this.createToon(e),this.toons.set(e,t)),t.color.copy(e.color),t.emissive.copy(e.emissive),t.emissiveIntensity=e.emissiveIntensity,t.opacity=e.opacity,t.visible=e.visible,fe(t,qn(e)),kn(t,qt(e)),t}gradientFor(e){let t=this.gradients.get(e);return t||(t=xu(lu[e]),e===`ground`&&(t.minFilter=t.magFilter=gr),this.gradients.set(e,t)),t}createToon(e){let t=bu(e),n=new Ge({name:e.name,gradientMap:this.gradientFor(t),map:e.map,alphaMap:e.alphaMap,normalMap:e.normalMap,emissiveMap:e.emissiveMap,vertexColors:e.vertexColors,side:e.side,forceSinglePass:e.forceSinglePass,transparent:e.transparent,alphaTest:e.alphaTest,depthWrite:e.depthWrite,depthTest:e.depthTest,polygonOffset:e.polygonOffset,polygonOffsetFactor:e.polygonOffsetFactor,polygonOffsetUnits:e.polygonOffsetUnits,fog:e.fog,clippingPlanes:e.clippingPlanes,clipIntersection:e.clipIntersection,clipShadows:e.clipShadows});return n.flatShading=e.flatShading,t===`ground`&&n.normalScale.copy(e.normalScale),e.addEventListener(`dispose`,()=>n.dispose()),n}};vs.gateHalf+.6,new ke({vertexColors:!0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),new Tn({colorWrite:!1,depthWrite:!1,shadowSide:0});function Cu(){return Tu().group}var wu=[[.6,.45,.02,0,0,0,`#9aa0a3`],[.6,.04,.024,0,-.2,0,`#8a4f2e`]];function Tu(){let e=r(fs),{hipY:n}=fs.body,i=new t,a=new R(at(`skroten-sheet`,()=>c(wu)),j),o=r(ms),s=o.body,l=o.arms,u=r(ps).body;for(let e of[s,u,...l])Fs(e.geometry,34);i.position.y=n,e.body.position.y=-n,i.add(e.body,s,u,...l);for(let e of[s,u])e.position.y=-n,e.visible=!1;for(let e of l)e.position.y-=n,e.visible=!1;return e.root.add(i,a),a.visible=!1,a.castShadow=!0,a.userData[It]=!0,{group:Eu(e.root),walker:e,hips:i,walking:s,arms:l,working:u,sheet:a}}function Eu(e){let n=new t,r=e;return r.rotation.y=Math.PI,n.add(r),Ve(n,Mr.personBlobM,Mr.personBlobM),n}new ze,new st(0,0,0,`YXZ`),new F,{LOW:`low`,HIGH:`high`}.HIGH,120 .toFixed(1),.9878.toFixed(4),.8.toFixed(2),6e-4.toFixed(5),.3.toFixed(2),(.3/120).toFixed(5),.011.toFixed(4),Math.cos(.0165).toFixed(6),.88.toFixed(2),(0,String.raw)`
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
}`;var Du=2048,Ou=new F(-.55,.75,.37).normalize(),ku=2,Au=1.5;function ju(e,t){return Math.min(t||1,e?Au:ku)}function Mu(e,t){e.setPixelRatio(t),e.shadowMap.enabled=!0,e.shadowMap.type=1,e.outputColorSpace=Xt,e.toneMapping=4,e.toneMappingExposure=1}function Nu(e){let t=new cr(16777215,H(10134922),.62*Yt),n=new Fr(H(16774365),.95*Yt);return n.castShadow=!0,n.shadow.mapSize.set(Du,Du),Object.assign(n.shadow.camera,{left:-e,right:e,top:e,bottom:-e}),n.shadow.bias=-6e-4,n.shadow.normalBias=e/Du,n.shadow.radius=1.25,{hemi:t,sun:n}}var Pu=`boltOn`,G={PAINT:`paint`,PLASTIC:`plastic`,CHROME:`chrome`,LENS:`lens`},Fu={[G.PAINT]:`body_kit_paint`,[G.PLASTIC]:`kit_plastic`,[G.CHROME]:`kit_chrome`,[G.LENS]:`kit_lens`},Iu=13619926,Lu,Ru=()=>Lu??={[G.PLASTIC]:new Te({color:H(1776671),roughness:.6,name:Fu.plastic}),[G.CHROME]:new Te({color:H(15791095),metalness:.35,roughness:.1,name:Fu.chrome}),[G.LENS]:new Te({color:H(15985872),roughness:.2,name:Fu.lens})},zu=new Map;function Bu(e,t,n){let r=zu.get(e);if(!r){let{seat:i,shapes:a,lampGroup:o}=t(n);r={seat:i,lampGroup:o,geometries:{},refs:0};for(let e of Object.values(G)){let t=a[e];if(!t?.length)continue;let n=t.map(e=>{let t=e.index?e.toNonIndexed():e;return t.deleteAttribute(`uv`),t}),i=Se(n);Fs(i,34);for(let e of[...t,...n])e.dispose();r.geometries[e]=i}zu.set(e,r)}return r.refs++,r}function Vu(e){let t=zu.get(e);if(!(!t||--t.refs>0)){for(let e of Object.values(t.geometries))e.dispose();zu.delete(e)}}var Hu=new S,Uu=new S;function Wu(e,t){e.traverse(e=>{e instanceof R&&!e.userData.boltOn&&gn(e.name)&&!Array.isArray(e.material)&&e.material instanceof Te&&t.copy(e.material.color)})}var Gu=0;function Ku(e){let n=Gu++,r=new WeakMap,i=e=>{let t=r.get(e.root);if(!t)return;r.delete(e.root);for(let e of t.unlamp)e();t.group.removeFromParent();let n=t.group.getObjectByName(Fu[G.PAINT]),i=n instanceof R?[n.material].flat():[];for(let n of new Set([t.paint,...i]))(e.materials.delete(n)||n===t.paint)&&n.dispose();Vu(t.key)};return{apply(a,o){if(r.get(a.root)?.id===(o??void 0))return;i(a);let s=o?e[o]:void 0,{kit:c,body:l}=a;if(!s||!c||!l)return;let u=`${n}:${a.modelId}:${o}`,d=Bu(u,s,c),f=new Te({roughness:.4,name:Fu.paint}),p=new t,m=[];f.color.copy(H(Iu)),Wu(l,f.color),a.materials.add(f);let h={...Ru(),[G.PAINT]:f};for(let e of Object.values(G)){let t=d.geometries[e];if(!t)continue;let n=new R(t,h[e]);n.name=Fu[e],n.userData[Pu]=!0,a.shade(n),p.add(n),e===G.LENS&&d.lampGroup&&m.push(a.lamp(n,d.lampGroup))}l.updateMatrix(),Hu.copy(l.matrix).invert().multiply(Uu.makeTranslation(d.seat.x,d.seat.y,d.seat.z)).multiply(Uu.makeRotationX(d.seat.rotX)).decompose(p.position,p.quaternion,p.scale),p.name=`bolt_on_${o}`,l.add(p),r.set(a.root,{id:o,key:u,group:p,paint:f,unlamp:m})}}}var qu=class extends At{constructor(e=new R,t=new F,n=new st,r=new F(1,1,1)){super();let i=[],a=[],o=[],s=new F,c=new T().getNormalMatrix(e.matrixWorld),l=new S;l.makeRotationFromEuler(n),l.setPosition(t);let u=new S;u.copy(l).invert(),d(),this.setAttribute(`position`,new ye(i,3)),this.setAttribute(`uv`,new ye(o,2)),a.length>0&&this.setAttribute(`normal`,new ye(a,3));function d(){let t=[],n=new F,c=new F,u=e.geometry,d=u.attributes.position,m=u.attributes.normal;if(u.index!==null){let e=u.index;for(let r=0;r<e.count;r++)n.fromBufferAttribute(d,e.getX(r)),m?(c.fromBufferAttribute(m,e.getX(r)),f(t,n,c)):f(t,n)}else{if(d===void 0)return;for(let e=0;e<d.count;e++)n.fromBufferAttribute(d,e),m?(c.fromBufferAttribute(m,e),f(t,n,c)):f(t,n)}t=p(t,s.set(1,0,0)),t=p(t,s.set(-1,0,0)),t=p(t,s.set(0,1,0)),t=p(t,s.set(0,-1,0)),t=p(t,s.set(0,0,1)),t=p(t,s.set(0,0,-1));for(let e=0;e<t.length;e++){let n=t[e];o.push(.5+n.position.x/r.x,.5+n.position.y/r.y),n.position.applyMatrix4(l),i.push(n.position.x,n.position.y,n.position.z),n.normal!==null&&a.push(n.normal.x,n.normal.y,n.normal.z)}}function f(t,n,r=null){n.applyMatrix4(e.matrixWorld),n.applyMatrix4(u),r?(r.applyNormalMatrix(c),t.push(new Ju(n.clone(),r.clone()))):t.push(new Ju(n.clone()))}function p(e,t){let n=[],i=.5*Math.abs(r.dot(t));for(let r=0;r<e.length;r+=3){let a=0,o,s,c,l,u=e[r+0].position.dot(t)-i,d=e[r+1].position.dot(t)-i,f=e[r+2].position.dot(t)-i,p=u>0,h=d>0,g=f>0;switch(a=+!!p+ +!!h+ +!!g,a){case 0:n.push(e[r]),n.push(e[r+1]),n.push(e[r+2]);break;case 1:if(p&&(o=e[r+1],s=e[r+2],c=m(e[r],o,t,i),l=m(e[r],s,t,i)),h){o=e[r],s=e[r+2],c=m(e[r+1],o,t,i),l=m(e[r+1],s,t,i),n.push(c),n.push(s.clone()),n.push(o.clone()),n.push(s.clone()),n.push(c.clone()),n.push(l);break}g&&(o=e[r],s=e[r+1],c=m(e[r+2],o,t,i),l=m(e[r+2],s,t,i)),n.push(o.clone()),n.push(s.clone()),n.push(c),n.push(l),n.push(c.clone()),n.push(s.clone());break;case 2:p||(o=e[r].clone(),s=m(o,e[r+1],t,i),c=m(o,e[r+2],t,i),n.push(o),n.push(s),n.push(c)),h||(o=e[r+1].clone(),s=m(o,e[r+2],t,i),c=m(o,e[r],t,i),n.push(o),n.push(s),n.push(c)),g||(o=e[r+2].clone(),s=m(o,e[r],t,i),c=m(o,e[r+1],t,i),n.push(o),n.push(s),n.push(c))}}return n}function m(e,t,n,r){let i=e.position.dot(n)-r,a=i/(i-(t.position.dot(n)-r)),o=new F(e.position.x+a*(t.position.x-e.position.x),e.position.y+a*(t.position.y-e.position.y),e.position.z+a*(t.position.z-e.position.z)),s=null;return e.normal!==null&&t.normal!==null&&(s=new F(e.normal.x+a*(t.normal.x-e.normal.x),e.normal.y+a*(t.normal.y-e.normal.y),e.normal.z+a*(t.normal.z-e.normal.z))),new Ju(o,s)}}},Ju=class{constructor(e,t=null){this.position=e,this.normal=t}clone(){let e=this.position.clone(),t=this.normal===null?null:this.normal.clone();return new this.constructor(e,t)}},Yu=`decal`,Xu=new R,Zu=.45,Qu=.25,$u=new F(0,1,-.5).normalize(),ed=.7,td=.04,nd=.001,rd=.1,id=new F(0,1,0),ad=new F(1,0,0),od=.006,sd=.62,cd=.45,ld=.85,ud=.02,dd=5,fd=.1,pd=.6,md=.62;function hd(e,t,n,r=null,i=null,a){let o=_d(n);return o?gd(yd(e,t,o,r?.box??null,i,a),n,r):[]}function gd(e,t,n){let r=[];for(let i of e){let e=[];for(let r of t){Xu.geometry=r.geometry,Xu.matrixWorld.copy(r.toFrame);let t=Td(new qu(Xu,i.pos,i.rot,i.size),i.facing,i.facingMin??Zu,n,i.lift??od);t&&e.push(t)}if(!e.length)continue;let a=e.length===1?e[0]:Se(e);if(e.length>1)for(let t of e)t.dispose();if(!a)continue;let o=new R(a,Xd(i.tex));o.name=Yu,o.receiveShadow=!0,i.order&&(o.renderOrder=i.order),r.push(o)}return r}function _d(e){let t=new jn,n=new jn;for(let r of e)r.geometry.boundingBox??r.geometry.computeBoundingBox(),t.union(n.copy(r.geometry.boundingBox).applyMatrix4(r.toFrame));return t.isEmpty()?null:t}function vd(e){for(let t of e)t.removeFromParent(),t.geometry.dispose()}function yd(e,t,n,r,i,a){let{min:o,max:s}=n,c=s.z-o.z,l=s.x-o.x,u=s.y-o.y,d=(e,t,r,i,a,o)=>bd(n,e,t,r,i,a,o),f=(e,t,r,i)=>xd(n,e,t,r,i);if(e===E.FLAMES){let e=o.z-td*c,t=.42*c,n=o.y+.32*u,r=.44*u,i=.34*c;return[d(1,e+t/2,t,n,r,$d().flamesNoseRight),d(-1,e+t/2,t,n,r,$d().flames),{...f(e+i/2,i,.85*l,$d().flamesBonnet),facing:$u,facingMin:ed}]}if(e===E.STRIPES)return[f((o.z+s.z)/2,1.02*c,pd,df(t))];let p=o.z+(a?.at??cd)*c,m=r&&i?.(p,r.min.y),h=m&&m.high-m.low>=fd?m:null,g=h?Math.min(sd,ld*(h.high-h.low)):sd,_=h?Math.min((h.low+h.high)/2+(a?.lift??0),h.high-g/2):o.y+.3*u;return[d(1,p,g,_,g,$d().rallyNumber),d(-1,p,g,_,g,$d().rallyNumber)]}function bd(e,t,n,r,i,a,o){let s=e.max.x-e.min.x;return{pos:new F((e.min.x+e.max.x)/2+t*s/2,i,n),rot:new st(0,t*Math.PI/2,0),size:new F(r,a,s),facing:new F(t,0,0),tex:o}}function xd(e,t,n,r,i){return{pos:new F((e.min.x+e.max.x)/2,e.max.y,t),rot:new st(-Math.PI/2,0,0),size:new F(r,n,1.2*(e.max.y-e.min.y)),facing:new F(0,1,0),tex:i}}function Sd(e,t,n){let r=n.clone().invert(),i=new S,a=new F,o=[],s=[],c=(e,t)=>{let n=e.geometry.getAttribute(`position`),c=e.geometry.getIndex(),l=c?c.count:n.count;i.multiplyMatrices(r,e.matrixWorld);for(let e=0;e<l;e++)a.fromBufferAttribute(n,c?c.getX(e):e).applyMatrix4(i),o.push(a.x,a.y,a.z),e%3==0&&s.push(t)};for(let t of e)c(t,!0);if(!o.length)return null;let l=new jn().setFromArray(o);for(let e of t)c(e,!1);let u=new Map,d=new Pr,f=new F,p=new F,m=new F,h=new F;return{box:l,covers:(e,t)=>{if(!d.set(e,t).intersectsBox(l))return!1;let n=`${t.x},${t.y},${t.z}`,r=u.get(n);r||(r=Cd(o,t),u.set(n,r));let i=nd,a=!1;for(let n of r.cellAt(e)){if(f.fromArray(o,n*9),p.fromArray(o,n*9+3),m.fromArray(o,n*9+6),!d.intersectTriangle(f,p,m,!1,h))continue;let r=h.sub(e).dot(t);r>i&&(i=r,a=s[n])}return a}}}function Cd(e,t){let n=new F().crossVectors(t,Math.abs(t.y)<.9?id:ad).normalize(),r=new F().crossVectors(t,n),i=new F,a=new Map,o=e=>Math.floor(e/rd);for(let t=0;t*9<e.length;t++){let s=1/0,c=-1/0,l=1/0,u=-1/0;for(let a=0;a<3;a++){i.fromArray(e,t*9+a*3);let o=i.dot(n),d=i.dot(r);s=Math.min(s,o),c=Math.max(c,o),l=Math.min(l,d),u=Math.max(u,d)}for(let e=o(s);e<=o(c);e++)for(let n=o(l);n<=o(u);n++){let r=`${e},${n}`,i=a.get(r);i?i.push(t):a.set(r,[t])}}let s=[];return{cellAt:e=>a.get(`${o(e.dot(n))},${o(e.dot(r))}`)??s}}function wd(e,t,n){let r=new u,i=new F,a=new F;return(o,s)=>{let c=null,l=null;for(let u=s-ud;u>0;u-=ud){i.set(dd,u,o).applyMatrix4(n),r.set(i,a.set(-1,0,0).transformDirection(n));let s=r.intersectObjects(e,!1)[0];if(s&&t.has(s.object)){let e=!!l&&l.low-u<=.07+1e-6;l=l&&e?{low:u,high:l.high}:{low:u,high:u},(!c||l.high-l.low>c.high-c.low)&&(c=l)}}return c&&c.high>c.low?c:null}}function Td(e,t,n,r,i){let a=e.getAttribute(`position`),o=e.getAttribute(`normal`),s=e.getAttribute(`uv`);if(!a?.count||!o)return e.dispose(),null;let c=e=>{let r=o.getX(e),i=o.getY(e),a=o.getZ(e),s=(r*t.x+i*t.y+a*t.z)/(Math.hypot(r,i,a)||1);return Math.min(1,Math.max(0,(s-(n-Qu))/Qu))},l=[];for(let e=0;e+2<a.count;e+=3)Math.max(c(e),c(e+1),c(e+2))>0&&!(r&&Dd(a,e,r,t))&&l.push(e,e+1,e+2);if(!l.length)return e.dispose(),null;let u=(e,t,n=0)=>{let r=new Float32Array(l.length*t);return l.forEach((i,a)=>{for(let s=0;s<t;s++)r[a*t+s]=e.getComponent(i,s)+n*o.getComponent(i,s)}),new an(r,t)},d=new Float32Array(l.length*4).fill(1);l.forEach((e,t)=>{d[t*4+3]=c(e)});let f=new At;return f.setAttribute(`position`,u(a,3,i)),f.setAttribute(`normal`,u(o,3)),s&&f.setAttribute(`uv`,u(s,2)),f.setAttribute(`color`,new an(d,4)),e.dispose(),f}var Ed=new F;function Dd(e,t,n,r){return Ed.set((e.getX(t)+e.getX(t+1)+e.getX(t+2))/3,(e.getY(t)+e.getY(t+1)+e.getY(t+2))/3,(e.getZ(t)+e.getZ(t+1)+e.getZ(t+2))/3),n.covers(Ed,r)}var Od=.003,kd=-1,Ad=.009,jd=1,Md=.38,Nd=.02,Pd=.55,Fd=.35;function Id(e,t,n=null){let r=_d(t);if(!r)return[];let{side:i,top:a}=Ud(e),o=r.max.z-r.min.z,s=r.max.x-r.min.x,c=r.max.y-r.min.y,l=(r.min.z+r.max.z)/2,u=(r.min.y+r.max.y)/2,d=[bd(r,1,l,o,u,c,i),bd(r,-1,l,o,u,c,i),xd(r,l,o,s,a)];for(let e of d)e.lift=Od,e.order=kd;return gd(d,t,n)}function Ld(e,t,n=null){let r=_d(t);if(!r)return[];let i=Rd[e];if(!i)return[];let a=r.max.x-r.min.x,o=r.max.y-r.min.y,s=i.share===void 0?i.widthM:i.share*a,c=s/i.aspect,l=r.min.y+Md*o,u=n?n.box.min.y-Nd-c/2:r.min.y+Pd*o,d=i.share===void 0?l:Math.max(u,r.min.y+c/2);return gd([{pos:new F((r.min.x+r.max.x)/2,d,r.max.z),rot:new st(0,0,0),size:new F(s,c,.6),facing:new F(0,0,1),facingMin:Fd,tex:Bd(e,i),lift:Ad,order:jd}],t,n)}var Rd={[on.ELK]:{text:Mt[on.ELK],widthM:.7,aspect:4.4,background:`#f2d21b`,ink:`#161616`},[on.VRIGSTAD]:{text:Mt[on.VRIGSTAD],widthM:.46,aspect:2.6,background:`#f6f3ea`,ink:`#b3121f`},[on.RAGGARE]:{text:Mt[on.RAGGARE],share:.8,aspect:4.5,ink:`#f6f3ea`,outline:`#161616`}},zd=new Map;function Bd(e,t){let n=zd.get(e);if(!n){let r=1024,i=Math.round(r/t.aspect);n=Zd(r,i,e=>{let n=i*.08;t.background&&(e.beginPath(),e.roundRect(n/2,n/2,r-n,i-n,i*.18),e.fillStyle=t.background,e.fill(),e.lineWidth=n,e.strokeStyle=`#161616`,e.stroke());let a=i*.62,o=e=>`900 ${e}px "Arial Black", Arial, sans-serif`;e.font=o(a);let s=r-4*n,c=e.measureText(t.text).width;c>s&&(a*=s/c),e.font=o(a),e.textAlign=`center`,e.textBaseline=`middle`,e.lineJoin=`round`,t.outline&&(e.lineWidth=a*.16,e.strokeStyle=t.outline,e.strokeText(t.text,r/2,i/2+a*.04)),e.fillStyle=t.ink,e.fillText(t.text,r/2,i/2+a*.04)}),zd.set(e,n)}return n}function Vd(e){let t=e;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var Hd=new Map;function Ud(e){let t=Hd.get(e);if(!t){let n=e===Mn.RUST?Jd:Kd;t={side:Zd(1024,320,e=>n(e,1024,320,1)),top:Zd(512,1024,e=>n(e,512,1024,2))},Hd.set(e,t)}return t}var Wd=`#8a7d4b`,Gd=[`#4e5a2a`,`#5b4026`,`#2c3b22`];function Kd(e,t,n,r){let i=Vd(1e3+r);e.fillStyle=Wd,e.fillRect(0,0,t,n);let a=Math.min(t,n);for(let r of Gd){e.fillStyle=r;for(let r=0;r<16;r++){let r=i()*t,o=i()*n;for(let t=0;t<4;t++)e.beginPath(),e.ellipse(r+(i()-.5)*a*.2,o+(i()-.5)*a*.12,a*(.07+i()*.12),a*(.04+i()*.07),i()*Math.PI,0,Math.PI*2),e.fill()}}}var qd=[`#7a3d1a`,`#a2531f`,`#5a2c14`,`#c27a37`];function Jd(e,t,n,r){let i=Vd(2e3+r),a=Math.min(t,n),o=t>n,s=(t,n,r)=>{for(let a=0;a<5;a++)e.globalAlpha=.35+i()*.45,e.fillStyle=qd[Math.floor(i()*qd.length)],e.beginPath(),e.ellipse(t+(i()-.5)*r,n+(i()-.5)*r*.6,r*(.4+i()*.6),r*(.25+i()*.4),i()*Math.PI,0,Math.PI*2),e.fill()};if(o)for(let e=0;e<70;e++)s(i()*t,n*(.78+i()*.22),a*(.04+i()*.07));for(let e=0;e<(o?22:34);e++)s(i()*t,i()*n*(o?.85:1),a*(.015+i()*.05));e.globalAlpha=1}var Yd=new Map;function Xd(e){let t=Yd.get(e);return t||(t=new Te({map:e,vertexColors:!0,transparent:!0,alphaTest:.02,depthWrite:!1,roughness:.4}),Yd.set(e,t)),t}function Zd(e,t,n){let r=document.createElement(`canvas`);r.width=e,r.height=t,n(r.getContext(`2d`));let i=new kr(r);return i.colorSpace=Xt,i.anisotropy=4,i}var Qd=null,$d=()=>Qd??=ef();function ef(){let e=Zd(1024,280,e=>cf(e,1024,280,tf)),t=e.clone();return t.repeat.x=-1,t.offset.x=1,t.needsUpdate=!0,{flames:e,flamesNoseRight:t,flamesBonnet:Zd(512,1024,e=>{e.translate(512,0),e.rotate(Math.PI/2),cf(e,1024,512,nf)}),rallyNumber:Zd(256,256,e=>{e.beginPath(),e.arc(128,128,118,0,Math.PI*2),e.fillStyle=`#f6f3ea`,e.fill(),e.lineWidth=10,e.strokeStyle=`#161616`,e.stroke(),e.fillStyle=`#161616`,e.font=`900 132px "Arial Black", Arial, sans-serif`,e.textAlign=`center`,e.textBaseline=`middle`,e.fillText(`69`,128,136)})}}var tf=[{y:.26,tipX:.95,tipY:.2,half:.14,bend:.12,phase:.4,waves:7.5},{y:.44,tipX:.7,tipY:.38,half:.15,bend:.2,phase:2.6,waves:7},{y:.6,tipX:.9,tipY:.58,half:.15,bend:.2,phase:4.6,waves:7.5},{y:.76,tipX:.6,tipY:.78,half:.12,bend:.1,phase:1.5,waves:7}],nf=[{y:.12,tipX:.78,tipY:.08,half:.09,bend:.06,phase:3},{y:.3,tipX:.98,tipY:.24,half:.1,bend:.07,phase:.6},{y:.5,tipX:.72,tipY:.5,half:.1,bend:.08,phase:2},{y:.7,tipX:.98,tipY:.76,half:.1,bend:.07,phase:4.4},{y:.88,tipX:.78,tipY:.92,half:.09,bend:.06,phase:1.4}],rf=.16,af=40;function of(e,t,n,r,i){let a=rf*t,o=a+(e.tipX*t-a)*i,s=t=>{let r=t*t*(3-2*t);return[a*(1-t)*.4+o*t,(e.y+(e.tipY-e.y)*r)*n+Math.sin(e.phase+t*(e.waves??5.2))*e.bend*n*Math.sin(Math.PI*t)-t**4*.06*n]},c=[],l=[];for(let t=0;t<=af;t++){let i=t/af,[a,o]=s(i),[u,d]=s(Math.min(1,i+.01)),[f,p]=s(Math.max(0,i-.01)),m=u-f,h=d-p,g=Math.hypot(m,h)||1,_=e.half*n*r*(1-i)**.75*(1+.18*Math.sin(e.phase*2+i*9));c.push([a+h/g*_,o-m/g*_]),l.push([a-h/g*_,o+m/g*_])}return[...c,...l.reverse()]}function sf(e,t){e.moveTo(t[0][0],t[0][1]);for(let n=1;n<t.length-1;n++){let[r,i]=t[n],[a,o]=t[n+1];e.quadraticCurveTo(r,i,(r+a)/2,(i+o)/2)}let n=t.at(-1);e.lineTo(n[0],n[1])}function cf(e,t,n,r){let i=e.createLinearGradient(0,0,t,0);i.addColorStop(0,`#fff3b0`),i.addColorStop(.3,`#ffd21f`),i.addColorStop(.65,`#ff7a12`),i.addColorStop(1,`#d4231a`);let a=e.createLinearGradient(0,0,t,0);a.addColorStop(0,`#fffbe6`),a.addColorStop(.5,`#ffe45c`),a.addColorStop(1,`#ffb020`);let o=Math.min(...r.map(e=>e.y-e.half))*n,s=Math.max(...r.map(e=>e.y+e.half))*n,c=rf*t,l=()=>{e.beginPath(),e.rect(0,o,c,s-o);for(let i of r)sf(e,of(i,t,n,1,1))};e.lineJoin=`round`,l(),e.lineWidth=.05*n,e.strokeStyle=`#7a1208`,e.stroke(),l(),e.fillStyle=i,e.fill(`nonzero`),e.beginPath();for(let i of r)sf(e,of(i,t,n,.42,.72));e.fillStyle=a,e.fill(`nonzero`)}function lf(e){let t=Number.parseInt(e.slice(1),16);return(.2126*(t>>16)+.7152*(t>>8&255)+.0722*(t&255))/255>md?`#1b1b1b`:`#f4f1e6`}var uf=new Map;function df(e){let t=lf(e),n=uf.get(t);return n||(n=Zd(120,8,e=>{e.fillStyle=t,e.fillRect(0,0,44,8),e.fillRect(76,0,44,8)}),uf.set(t,n)),n}function ff(e){let t=new Set,n=[],r=[];e.getObjectByName(Tt)?.traverse(e=>t.add(e));let i=t=>!!t&&t!==e&&(t.name.startsWith(`glass_`)||i(t.parent));return e.traverse(e=>{e instanceof R&&!t.has(e)&&!e.userData.cockpitStandIn&&!e.userData.boltOn&&e.name!==`decal`&&(i(e)?n:r).push(e)}),{windows:n,solid:r}}function pf(e,t){let n=e.parent,r=e.getObjectByName(ht);if(!n||!r?.parent)return[];let i=r.parent,a={y:i.position.y,x:i.rotation.x,z:i.rotation.z};i.position.y=i.rotation.x=i.rotation.z=0;try{n.updateMatrixWorld(!0);let i=n.matrixWorld.clone().invert(),a=[];r.traverse(e=>{e instanceof R&&gn(e.name)&&!e.userData.boltOn&&a.push({geometry:e.geometry,toFrame:i.clone().multiply(e.matrixWorld)})});let{windows:o,solid:s}=ff(e),c=t({panels:a,glass:Sd(o,s,n.matrixWorld),sideSpan:()=>wd(s,new Set(s.filter(e=>gn(e.name))),n.matrixWorld)}),l=i.clone().multiply(r.matrixWorld).invert();for(let e of c)e.geometry.applyMatrix4(l),r.add(e);return c}finally{i.position.y=a.y,i.rotation.x=a.x,i.rotation.z=a.z,n.updateMatrixWorld(!0)}}var mf=.045,hf=.075,gf=.05,_f=.04,vf=14,yf=-.25,bf=Math.PI+.25;function xf(e,t,n,r){let i=(n,r,i)=>Array.from({length:15},(a,o)=>{let s=r+(i-r)*o/vf;return[e+Math.cos(s)*n,t+Math.sin(s)*n]});return[...i(r,yf,bf),...i(n,bf,yf)]}var Sf=e=>{let{wheels:t}=e,n=[];for(let e of[t.front,t.rear]){let r=e.x+t.width*Ne/2+Ae,i=e.fenderX-gf,a=Math.max(e.fenderX,r)+_f;for(let r of[-1,1])n.push(pr(xf(e.z,t.y,t.radius+mf,t.radius+mf+hf),a-i,.008).translate(r*(i+a)/2,0,0))}return{seat:{x:0,y:0,z:0,rotX:0},shapes:{[G.PAINT]:n}}},Cf=Ku({[xn.WIDE]:Sf}),wf=`stockWheelFit`,Tf=(e,t)=>{let n=e.getObjectByName(t),r=n?.parent?.parent;return n&&r?{wheel:n,pivot:r}:void 0},Ef={apply(e,t){Cf.apply(e,t);for(let n of tr){let r=Tf(e.root,n);if(!r)continue;let{wheel:i,pivot:a}=r;a.userData[wf]??={x:a.position.x,scale:i.scale.x};let o=a.userData[wf],s=!!t&&!!e.kit;a.position.x=o.x+(s?Math.sign(o.x)*Ae:0),i.scale.x=o.scale*(s?Ne:1)}}},Df=`parts_bassbox`,Of=`parts_bassbox_turret`,kf=`parts_bassbox_gunner`,Af=.25,jf=`parts_bassbox_cones`,Mf={w:.44,h:.26,d:.36},Nf={r:.22,h:.04},Pf={w:1,h:.55,d:Lr},Ff=p.pivot.z,If=se.y-Pf.h/2-Nf.h-Mf.h,Lf={outerR:.19,innerR:.11,depth:.05,apartM:.25,proudM:.01},Rf={r:.07,h:.03},zf={w:.96,h:.025,d:.01},Bf={r:.09,d:.005},Vf={length:.55,r:.015,offM:.12},Hf={r:.022,length:.1},Uf=16,Wf={crate:4876950,steel:7041144,cabinet:1973792,cone:3816254,sign:13901866},Gf=.6,Kf=(e,t,n)=>new ln(e,t,n),qf=Kf(Mf.w,Mf.h,Mf.d),Jf=Kf(Pf.w,Pf.h,Pf.d),Yf=Kf(zf.w,zf.h,zf.d),Xf=new a(Nf.r,Nf.r,Nf.h,Uf),Zf=new a(Lf.outerR,Lf.innerR,Lf.depth,Uf).rotateX(Math.PI/2),Qf=new a(Rf.r,Rf.r,Rf.h,Uf).rotateX(Math.PI/2),$f=new a(Bf.r,Bf.r,Bf.d,3).rotateZ(Math.PI/2),ep=new a(Vf.r,Vf.r,Vf.length,8).rotateZ(Math.PI/2),tp=new a(Vf.r,Vf.r,Vf.offM,8).rotateX(Math.PI/2),np=new a(Hf.r,Hf.r,Hf.length,8).rotateZ(Math.PI/2);for(let e of[qf,Jf,Yf,Xf,Zf,Qf,$f,ep,tp,np])e.deleteAttribute(`uv`);var rp=new WeakMap;function ip(e,t){let n=rp.get(e);if(n){n.group.removeFromParent();for(let e of n.materials)t.delete(e),e.dispose();rp.delete(e)}}var ap=(e,t,n=0)=>{let r=new Te({color:H(e),roughness:.85,metalness:n});return r.name=t,r};function op(e,t,n,r,i){let a=new R(e,t);return a.position.set(n,r,i),a.castShadow=a.receiveShadow=!1,a}function sp(){let e=ap(Wf.crate,`bassbox_crate`),n=ap(Wf.steel,`bassbox_steel`,.6),r=ap(Wf.cabinet,`bassbox_cabinet`),i=ap(Wf.cone,`bassbox_cone`),a=ap(Wf.sign,`bassbox_sign`),o=ap(0,`bassbox_green`);o.color=H(y),o.emissive=H(y),o.emissiveIntensity=Gf;let s=new t,c=new t,l=new t,u=Nf.h+Pf.h/2,d=Pf.d/2,f=-Pf.d/2;s.name=Df,c.name=Of,l.name=jf,s.position.set(0,If,Ff),s.add(op(qf,e,0,Mf.h/2,0)),c.position.set(0,Mf.h,0),s.add(c),c.add(op(Xf,n,0,Nf.h/2,0),op(Jf,r,0,u,0)),l.position.set(0,u,d);for(let e of[-1,1])l.add(op(Zf,i,e*Lf.apartM,0,Lf.proudM),op(Qf,o,e*Lf.apartM,0,Lf.proudM+Lf.depth/2));c.add(l,op(Yf,o,0,Nf.h+zf.h,d+zf.d/2));for(let e of[-1,1])c.add(op($f,a,e*(Pf.w/2+Bf.d/2),u,0));let p=f-Vf.offM;c.add(op(ep,n,0,u,p));for(let e of[-1,1])c.add(op(tp,n,e*(Vf.length/2-Hf.length),u,f-Vf.offM/2),op(np,o,e*(Vf.length/2+Hf.length/2),u,p));let m=new it;return m.name=kf,m.position.set(0,-Mf.h,p-Af),c.add(m),{group:s,turret:c,cones:l,gunner:m,materials:[e,n,r,i,a,o]}}var cp={apply({root:e,materials:t},n){ip(e,t);let r=e.getObjectByName(ht);if(!r||n!==lt.GANG)return;let i=sp();for(let e of i.materials)t.add(e);rp.set(e,i),r.add(i.group)}},lp=256,up=128,dp=128,fp=`#c4261b`,pp=`#f6c21c`,mp=[`#4b5a2f`,`#2c3320`],hp=46,gp={STRIPES:`stripes`,FLAMES:`flames`,CAMO:`camo`},_p=new Map;function vp(e,t,n,r){let i=_p.get(e);if(!i){let a=document.createElement(`canvas`);a.width=t,a.height=n,r(a.getContext(`2d`)),i=new kr(a),i.colorSpace=Xt,i.anisotropy=4,_p.set(e,i)}return i}var yp=e=>bp(e)>.55?`#14161a`:`#f2f3f5`;function bp(e){let t=Number.parseInt(e.slice(1),16);return(.2126*(t>>16)+.7152*(t>>8&255)+.0722*(t&255))/255}function xp(e,t){return vp(`${e}:${t}`,lp,up,n=>{if(n.fillStyle=t,n.fillRect(0,0,lp,up),e===gp.STRIPES)n.fillStyle=yp(t),n.fillRect(0,up*.34,lp,up*.11),n.fillRect(0,up*.55,lp,up*.11);else if(e===gp.FLAMES)for(let[e,t]of[[fp,1],[pp,.6]]){n.fillStyle=e;for(let e=0;e<4;e++){let r=up*(.15+.22*e),i=lp*(.55+.12*(e*3%4))*t,a=up*.15*t;n.beginPath(),n.moveTo(lp,r-a),n.quadraticCurveTo(lp-i*.5,r-a*.6,lp-i,r+a*.2),n.quadraticCurveTo(lp-i*.45,r+a*.5,lp,r+a),n.closePath(),n.fill()}}else{let e=7,t=()=>(e=e*16807%2147483647,e/2147483647);for(let e=0;e<hp;e++)n.fillStyle=mp[e%2],n.beginPath(),n.ellipse(t()*lp,t()*up,14+t()*22,8+t()*14,t()*Math.PI,0,7),n.fill()}})}function Sp(e,t){return vp(`nr:${e}:${t}`,dp,dp,n=>{n.fillStyle=t,n.fillRect(0,0,dp,dp),n.fillStyle=yp(t),n.font=`900 ${String(e).length>1?82:100}px Arial Black, Arial, sans-serif`,n.textAlign=`center`,n.textBaseline=`middle`,n.fillText(String(e),dp/2,68,dp*.86)})}var Cp={PATTERN:`pattern`,SIDE_NUMBER:`side-number`,FRONT_NUMBER:`front-number`},wp=`bikeUvMode`;function Tp(e,t){if(e.userData[wp]===t)return;e.computeBoundingBox();let{min:n,max:r}=e.boundingBox,i=e.attributes.position,a=new Float32Array(i.count*2),o=Math.max(r.x-n.x,1e-6),s=Math.max(r.y-n.y,1e-6),c=Math.max(r.z-n.z,1e-6);for(let e=0;e<i.count;e++){let l=i.getX(e),u=i.getY(e),d=i.getZ(e),f;f=t===Cp.FRONT_NUMBER?(r.x-l)/o:t===Cp.SIDE_NUMBER&&l<0?(d-n.z)/c:(r.z-d)/c,a[e*2]=f,a[e*2+1]=(u-n.y)/s}e.setAttribute(`uv`,new an(a,2)),e.userData[wp]=t}var Ep={PLASTICS:`plastics`,GRAPHICS:`graphics`,NUMBER:`number`},Dp={BODY:`body`,PANEL:`panel`,TRIM:`trim`,PLATE:`plate`},Op=[[/white plastic/,Dp.BODY],[/tank stripe blue/,Dp.PANEL],[/tank stripe yellow|plate ring/,Dp.TRIM],[/plate white/,Dp.PLATE]],kp=`#1b1d22`,Ap=`#f2f3f5`,jp=`#1c4fb5`,Mp={orange:{body:`#f26a1b`,panel:kp,trim:Ap,plate:Ap},"white-blue":{body:Ap,panel:jp,trim:jp,plate:jp},lime:{body:`#86c440`,panel:kp,trim:Ap,plate:Ap},yellow:{body:`#f2c21b`,panel:kp,trim:Ap,plate:Ap}},Np=`stockBikeMaterial`,Pp=`steering`,Fp=/^nr-(\d+)$/,Ip=new WeakMap;function Lp(e){let t=e.clone().convertLinearToSRGB(),n=e=>Math.round(Math.min(Math.max(e,0),1)*255).toString(16).padStart(2,`0`);return`#${n(t.r)}${n(t.g)}${n(t.b)}`}function Rp({root:e,materials:t},n,r){let i=Ip.get(e)??{choice:{plastics:null,graphics:null,number:null},made:[]};Ip.set(e,i),i.choice[n]=r;for(let e of i.made)t.delete(e),e.dispose();i.made=[];let{plastics:a,graphics:o,number:s}=i.choice,c=a?Mp[a]:void 0,l=s?Number(Fp.exec(s)?.[1]):NaN,u=new Map;e.traverse(e=>{if(!(e instanceof R)||Array.isArray(e.material))return;e.userData[Np]??=e.material;let n=e.userData[Np],r=Op.find(([e])=>e.test(n.name.toLowerCase()))?.[1];if(!r||!(n instanceof Te))return;let a=e.parent?.name===Pp,s=r===Dp.BODY&&o?o:null,d=r===Dp.PLATE&&!Number.isNaN(l),f=c?c[r]:Lp(n.color);if(!c&&!s&&!d){e.material=n;return}let p=`${n.uuid}:${f}:${s??``}:${d?(a?`f`:`s`)+l:``}`,m=u.get(p);if(!m){m=n.clone();let e=m;s?(e.map=xp(s,f),e.color.set(16777215)):d?(e.map=Sp(l,f),e.color.set(16777215)):e.color.copy(H(f)),e.name=n.name,u.set(p,m),i.made.push(m),t.add(m)}s&&Tp(e.geometry,Cp.PATTERN),d&&Tp(e.geometry,a?Cp.FRONT_NUMBER:Cp.SIDE_NUMBER),e.material=m})}var zp={apply:(e,t)=>Rp(e,Ep.PLASTICS,t)},Bp={apply:(e,t)=>Rp(e,Ep.GRAPHICS,t)},Vp={apply:(e,t)=>Rp(e,Ep.NUMBER,t)},Hp=/^rim /,Up=`stockBikeRimMaterial`,Wp={black:{colour:1447706,metalness:.3,roughness:.4,name:`rim_black`},blue:{colour:1922504,metalness:.35,roughness:.25,name:`rim_alloy_blue`},silver:{colour:14672872,metalness:.35,roughness:.15,name:`rim_chrome`}},Gp={apply({root:e,materials:t},n){let r=n?Wp[n]:void 0,i=new Map,a=new Set;e.traverse(e=>{if(!(e instanceof R)||Array.isArray(e.material))return;e.userData[Up]??=e.material;let n=e.userData[Up];if(!Hp.test(n.name))return;if(e.material!==n&&a.add(e.material),!r||!(n instanceof Te)){e.material=n;return}let o=i.get(n);o||(o=n.clone(),o.color.copy(H(r.colour)),o.metalness=r.metalness,o.roughness=r.roughness,o.name=r.name,i.set(n,o),t.add(o)),e.material=o});for(let e of a)t.delete(e),e.dispose()}},Kp=14,K=(e,t,n,r,i,a,o=0)=>new ln(e,t,n).rotateX(o).translate(r,i,a),qp=(e,t,n,r,i)=>new a(e,e,t,Kp).rotateZ(Math.PI/2).translate(n,r,i),Jp=(e,t,n,r,i)=>new a(e,e,t,Kp).rotateX(Math.PI/2).translate(n,r,i),Yp=(e,t,n,r,i)=>new a(e,e,t,Kp).rotateX(Math.PI/2).translate(n,r,i-t/2),Xp=.02,Zp=.3,Qp=.12,$p=.05,em=.48,tm=-.08,nm=(e,t)=>n=>{let{z:r,y:i,halfWidth:a}=n[e],o=e===`nose`?-1:1,s=a+Xp,c={x:0,y:i,z:r,rotX:0};return t===Le.CHROME?{seat:c,shapes:{[G.CHROME]:[K(s*2,.12,.08,0,0,o*$p),K(.07,.2,.09,-s*.55,0,o*.09),K(.07,.2,.09,s*.55,0,o*.09),K(.07,.12,.3,-s+.035,0,o*-.09000000000000001),K(.07,.12,.3,s-.035,0,o*-.09000000000000001)],[G.PLASTIC]:[K(s*1.5,.035,.012,0,0,o*.096)]}}:{seat:c,shapes:{[G.PAINT]:[K(s*2,.16,.1,0,.02,o*$p)],[G.PLASTIC]:o<0?[K(s*2+.04,.02,.28,0,-.1,o*.13),K(.015,.08,.12,-s*.85,-.07,o*.22999999999999998),K(.015,.08,.12,s*.85,-.07,o*.22999999999999998),K(s*1.2,.05,.012,0,.02,o*.1)]:[K(s*2,.05,.14,0,-.1,o*.010000000000000002)]}}},rm=e=>{let{z:t,y:n,halfWidth:r}=e.nose,i=r*.85,a=-.22,o=[-i,i];return{seat:{x:0,y:n,z:t,rotX:0},shapes:{[G.CHROME]:[qp(.022,i*2,0,em,a),qp(.022,i*2,0,.18,a),qp(.018,i*2,0,tm,a),...[-i,-i*.35,i*.35,i].map(e=>K(.04,.5599999999999999,.04,e,.19999999999999998,a)),...o.map(e=>K(.035,.035,.32,e,.18,-.06))]}}},im=e=>t=>{let{wheels:n,side:r}=t,i=Math.max(Zp/2,(n.rear.z-n.front.z)/2-n.radius-Qp),a=[-1,1],o=e===Ke.PAINTED?a.map(e=>K(.06,.18,i*2,e*r.x,r.y+.01,0)):a.map(e=>K(.05,.12,i*2,e*r.x,r.y+.04,0));return{seat:{x:0,y:0,z:r.z,rotX:0},shapes:{[G.PAINT]:o,[G.PLASTIC]:e===Ke.RACING?a.map(e=>K(.09,.025,i*2,e*(r.x+.02),r.y-.04,0)):[]}}},am=5,om=-.2,sm=e=>{let{z:t,y:n,halfWidth:r}=e.tail,i=r*.8,a=Array.from({length:am},(e,t)=>(t/4-.5)*2*i);return{seat:{x:0,y:n-.17,z:t-.1,rotX:0},shapes:{[G.PLASTIC]:[K(i*2,.02,.42,0,0,0,om),...a.map(e=>K(.015,.1,.42,e,.04,0,om))]}}},cm=(e,t=.5)=>({x:0,y:e.hood.y,z:e.hood.zFront+(e.hood.zBack-e.hood.zFront)*t,rotX:e.hood.pitchRad}),lm=.96,um=.5,dm=.11,fm=e=>{let t=Math.min(.5,e.hood.halfWidth*2*.6),n=um/2;return{seat:cm(e,.5),shapes:{[G.PAINT]:[pr([[-.25,-.01],[-.25,dm],[n,.02],[n,-.01]],t,.01)],[G.PLASTIC]:[K(t*.8,dm*.6,.02,0,dm*.45,-.255)]}}},pm=e=>({seat:cm(e,.5),shapes:{[G.PLASTIC]:[K(e.hood.halfWidth*2*lm,.03,(e.hood.zBack-e.hood.zFront)*lm,0,.004,0)]}}),mm=Ku({[Le.CHROME]:nm(`nose`,Le.CHROME),[Le.RACING]:nm(`nose`,Le.RACING)}),hm=Ku({[Le.CHROME]:nm(`tail`,Le.CHROME),[Le.RACING]:nm(`tail`,Le.RACING)}),gm=Ku({[Ee.MOOSE_BAR]:rm}),_m=Ku({[Ke.PAINTED]:im(Ke.PAINTED),[Ke.RACING]:im(Ke.RACING)}),vm=Ku({[A.DIFFUSER]:sm}),ym=Ku({[de.SCOOP]:fm,[de.MATT]:pm}),bm=1.6,xm=.5,Sm=.08,Cm=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)};function wm(e,t){if(t)return 1;let n=(e*bm%1+1)%1;return Cm(0,Sm,n)*(1-Cm(xm,.58,n))}var Tm=()=>({pitch:0,roll:0,pitchRate:0,rollRate:0}),Em=1.4,Dm=.18,Om=.09,km=.7,Am=12,jm=1/20,Mm=(e,t)=>Math.min(t,Math.max(-t,e));function Nm(e,t,n,r,i){if(i){e.pitch=e.roll=e.pitchRate=e.rollRate=0;return}let a=2*Math.PI*Em,o=-Mm(t,Am)*Om,s=-Mm(n,Am)*Om,c=r;for(;c>0;){let t=Math.min(c,jm);e.pitchRate+=(a*a*(o-e.pitch)-2*Dm*a*e.pitchRate)*t,e.rollRate+=(a*a*(s-e.roll)-2*Dm*a*e.rollRate)*t,e.pitch=Mm(e.pitch+e.pitchRate*t,km),e.roll=Mm(e.roll+e.rollRate*t,km),c-=t}}var Pm=`parts_dice`,Fm={x:0,y:1.46,z:-.16},Im=.12,Lm=.085,Rm=.07,zm=.04,Bm=.004,Vm={[En.WHITE]:15921128,[En.PINK]:15757224,[En.RED]:13901866},Hm=2236962,Um=new ln(Lm,Lm,Lm),Wm=new a(Bm,Bm,Im,6);Um.deleteAttribute(`uv`),Wm.deleteAttribute(`uv`);var Gm=new WeakMap;function Km(e,t){let n=Gm.get(e);if(n){n.group.removeFromParent();for(let e of n.materials)t.delete(e),e.dispose();Gm.delete(e)}}var qm={apply({root:e,materials:n},r){Km(e,n);let i=e.getObjectByName(ht);if(!i||!r||!(r in Vm))return;let a=new Te({color:H(Vm[r]),roughness:1,metalness:0}),o=new Te({color:H(Hm),roughness:.9,metalness:0}),s=new t;a.name=`dice_fluff`,o.name=`dice_cord`,s.name=Pm,s.position.set(Fm.x,Fm.y,Fm.z);for(let[e,t]of[-1,1].entries()){let n=e*zm,r=new R(Wm,o),i=new R(Um,a);r.position.set(t*Rm,-(Im+n)/2,0),r.scale.y=1+n/Im,i.position.set(t*Rm,-.12-n-Lm/2,0),i.rotation.set(.4*(e+1),.6,.2*e),s.add(r,i)}for(let e of s.children)e.castShadow=e.receiveShadow=!1;n.add(a),n.add(o),Gm.set(e,{group:s,materials:[a,o],swing:Tm()}),i.add(s)},tick({root:e},t,n){let r=Gm.get(e);r&&(Nm(r.swing,n.longAcc,n.latAcc,n.dt,n.calm),r.group.rotation.x=r.swing.pitch,r.group.rotation.z=r.swing.roll)}},Jm=`stockLgf`,Ym=2,Xm=1.7,Zm=16730640,Qm=t=>{let n=t.getObjectByName(e);return n instanceof R&&!Array.isArray(n.material)?n:null},$m={apply({root:e,materials:t},n){let r=Qm(e);if(!r)return;r.userData[Jm]??={material:r.material,position:r.position.clone(),scale:r.scale.clone()};let i=r.userData[Jm];if(r.material!==i.material&&(t.delete(r.material),r.material.dispose()),r.material=i.material,r.position.copy(i.position),r.scale.copy(i.scale),r.visible=n!==z.OFF,n===z.BIG){r.geometry.boundingBox??r.geometry.computeBoundingBox();let e=r.geometry.boundingBox.getCenter(new F);r.scale.set(i.scale.x*Ym,i.scale.y*Ym,i.scale.z),r.position.set(i.position.x+e.x*-1,i.position.y+e.y*-1,i.position.z)}else if(n===z.LED&&i.material instanceof Te){let e=i.material.clone();e.emissive.copy(H(Zm)),e.emissiveIntensity=0,t.add(e),r.material=e}},tick({root:e},t,n){if(t!==z.LED)return;let r=Qm(e);r&&r.material instanceof Te&&(r.material.emissiveIntensity=wm(n.timeS,n.calm)*Xm)}},eh=.55,th=.004,nh=.72,rh={from:-.55,to:.75},ih=.035,ah=.045,oh=e=>({x:0,y:e.exhaust.y,z:e.exhaust.z,rotX:0}),sh=(e,t,n,r)=>({[G.CHROME]:[Yp(e,t,r,0,n)],[G.PLASTIC]:[Jp(e*nh,th,r,0,n+th/2)]}),ch=(...e)=>({[G.CHROME]:e.flatMap(e=>e[G.CHROME]),[G.PLASTIC]:e.flatMap(e=>e[G.PLASTIC])}),lh=e=>({seat:oh(e),shapes:ch(sh(.04,.2,.07,eh))}),uh=e=>({seat:oh(e),shapes:ch(sh(.034,.22,.06,-.55),sh(.034,.22,.06,eh))}),dh=e=>({seat:oh(e),shapes:ch(sh(.075,.5,.14,eh))}),fh=e=>{let{sideX:t,sillY:n}=e.exhaust,r=rh.to-rh.from,i=t-ih,a=ah,o=-.06,s=.0375,c=[-i,i].map(e=>Yp(a,r,e,o,rh.to));return{seat:{x:0,y:n,z:0,rotX:0},shapes:{[G.CHROME]:c,[G.PLASTIC]:[...[-i,i].map(e=>Jp(a*nh,th,e,o,rh.to+th/2)),...[-i,i].flatMap(e=>[K(.03,s,.04,e,-.0375/2,rh.from+.2),K(.03,s,.04,e,-.0375/2,rh.to-.2)])]}}},ph=Ku({[C.CHROME_TIP]:lh,[C.TWIN]:uh,[C.SIDE]:fh,[C.KANON]:dh}),mh={apply({root:e,materials:t},n){e.getObjectByName(ht)?.traverse(e=>{if(!(e instanceof R)||!gn(e.name))return;let r=e=>{if(!(e instanceof Te)||e.clippingPlanes?.length||!n&&!t.has(e))return e;let r=et(n??void 0,tu(e));if(t.has(e)&&ru(e)===r)return e;let i=au(t,e,r);return iu(i,r),i};e.material=Array.isArray(e.material)?e.material.map(r):r(e.material)})}},hh={HEAD:`head`,REAR:`rear`,REVERSE:`reverse`,HAZARD:`hazard`},gh={OFF:`off`,RUN:`run`,FULL:`full`},_h=16761370,vh=15251488,yh=.3,bh=.7;new g(_h).convertSRGBToLinear();var xh=new WeakMap,Sh=new WeakMap;function Ch(e,t,n){let r=Sh.get(e);r||(r=new Map,Sh.set(e,r));let i=r.get(t);if(!i){let a=e.clone();n(a),i=a,r.set(t,i)}return i}function wh(e,t,n,r){return{apply(i,a){for(let o of i.lamps){if(o.group!==e)continue;let s=xh.get(o)??{off:o.off,lit:o.lit};xh.set(o,s),a===t&&s.off instanceof Te?(o.off=Ch(s.off,t,n),o.lit=r(i,o)):(o.off=s.off,o.lit=s.lit),o.look=gh.OFF,o.mesh.material=o.off}}}}var Th=wh(hh.HEAD,Ze.YELLOW,e=>e.color.copy(H(vh)),(e,t)=>e.lit(t,t.off,_h)),Eh=wh(hh.REAR,v.SMOKED,e=>e.color.multiplyScalar(yh),(e,t)=>e.lit(t,t.off,void 0,bh)),Dh={apply(){}},Oh=/^trim_(rim|spokes)_(?!whitewall)/,kh=`stockRimMaterial`,Ah={[Er.CHROME]:{colour:16185595,metalness:.35,roughness:.08,name:`rim_chrome`},[Er.GOLD]:{colour:13936170,metalness:.35,roughness:.25,name:`rim_alloy_gold`},[Er.BLACK]:{colour:1447706,metalness:.3,roughness:.4,name:`rim_black`}},jh={apply({root:e,materials:t},n){let r=n&&Object.hasOwn(Ah,n)?Ah[n]:void 0,i=new Map,a=new Set;e.traverse(e=>{if(!(e instanceof R)||!Oh.test(e.name)||Array.isArray(e.material))return;e.userData[kh]??=e.material;let n=e.userData[kh];if(e.material!==n&&a.add(e.material),!r||!(n instanceof Te)){e.material=n;return}let o=i.get(n);o||(o=n.clone(),o.color.copy(H(r.colour)),o.metalness=r.metalness,o.roughness=r.roughness,o.name=r.name,i.set(n,o),t.add(o)),e.material=o});for(let e of a)t.delete(e),e.dispose()}},Mh=.8,Nh=.8,Ph=1.5,Fh=.5,Ih=4,Lh=(e,t=(e.roof.zFront+e.roof.zBack)/2)=>({x:0,y:e.roof.y,z:t,rotX:0}),Rh=e=>e.roof.zBack-e.roof.zFront,zh=e=>{let t=Math.min(Ph,Rh(e)*Mh),n=Math.min(Fh,e.roof.halfWidth*Nh),r=Math.min(e.roof.halfWidth,n+.08),i=.04,a=jr;return{seat:Lh(e),shapes:{[G.PLASTIC]:[K(n*2,a-i-.03,t,0,(i+a-.03)/2,0),K(n*2-.1,.03,t-.14,0,a-.015,0),K(n*2-.02,.1,.1,0,.14,-t/2+.02,-.4)],[G.CHROME]:[qp(.014,r*2,0,.02,-t*.32),qp(.014,r*2,0,.02,t*.32)]}}},Bh=.52,Vh=.13,Hh=e=>{let t=Math.min(.5,e.roof.halfWidth*2*.7),n=Math.min(.4,Rh(e)*.4),r=Bh/2;return{seat:Lh(e,e.roof.zFront+n),shapes:{[G.PAINT]:[pr([[-.26,-.01],[-.26,Vh],[r,.03],[r,-.01]],t,.01)],[G.PLASTIC]:[K(t*.8,Vh*.6,.02,0,Vh*.45,-.265)]}}},Uh=e=>{let t=Math.min(e.roof.halfWidth*2*.9,1.2),n=t/4.5,r={h:.07,d:.09},i=.05+r.h/2,a=e=>(e-3/2)*n,o=Array.from({length:Ih},(e,t)=>t);return{seat:Lh(e,e.roof.zFront+.14),lampGroup:hh.HEAD,shapes:{[G.PLASTIC]:[K(t,r.h,r.d,0,i,0),K(.05,.05,.07,-t*.36,.025,0),K(.05,.05,.07,t*.36,.025,0)],[G.CHROME]:o.map(e=>Jp(.05,.02,a(e),i,-r.d/2)),[G.LENS]:o.map(e=>Jp(.04,.022,a(e),i,-r.d/2-.008))}}},Wh=Ku({[Ut.BOX]:zh,[Ut.SCOOP]:Hh,[Ut.LIGHT_BAR]:Uh}),Gh={apply(){}},Kh=.85,qh=.9,Jh=.5,Yh=e=>Math.min(e.deck.halfWidth*qh,Kh),Xh=(e,t)=>({x:0,y:e.deck.y,z:e.deck.z,rotX:e.deck.pitchRad*t}),Zh=e=>{let t=Yh(e);return{seat:Xh(e,1),shapes:{[G.PAINT]:[K(t*2,.025,.14,0,.04,0,-.18),K(.02,.06,.14,-t,.035,0),K(.02,.06,.14,t,.035,0)],[G.PLASTIC]:[K(t*1.8,.03,.09,0,.012,.01)]}}},Qh=e=>{let t=Yh(e),n=t*.62;return{seat:Xh(e,Jh),shapes:{[G.PAINT]:[K(t*2,.035,.26,0,.18,.03,-.12)],[G.PLASTIC]:[K(.035,.22999999999999998,.035,-n,.13/2,0),K(.035,.22999999999999998,.035,n,.13/2,0)],[G.CHROME]:[K(n*2,.02,.02,0,.09,0)]}}},$h=e=>{let t=Yh(e),n=t*.5;return{seat:Xh(e,Jh),shapes:{[G.PAINT]:[K(t*2,.045,.34,0,.31,.05,-.14),K(.02,.13,.4,-t,.31,.05),K(.02,.13,.4,t,.31,.05)],[G.PLASTIC]:[K(.04,.35,.07,-n,.25/2,.01),K(.04,.35,.07,n,.25/2,.01),K(t*2,.03,.03,0,.35,.22)]}}},eg=Ku({[_r.LIP]:Zh,[_r.WELDED_WING]:Qh,[_r.BIG_WING]:$h});function tg(e){let t=new WeakMap,n=e=>{let n=t.get(e);n&&vd(n.meshes),t.delete(e)};return{apply({root:r},i){(t.get(r)?.id??null)!==i&&(n(r),i&&t.set(r,{id:i,meshes:pf(r,({panels:t,glass:n})=>e(i,t,n))}))},release:n}}var ng=tg(Id),rg=tg(Ld),ig=`stockGlassMaterial`,ag={[dn.LIGHT]:{dark:.6,gloss:.8},[dn.DARK]:{dark:.3,gloss:.6},[dn.LIMO]:{dark:.07,gloss:.4}},og={apply({root:e,materials:t},n){let r=n?ag[n]:void 0,i=new Map,a=new Set;e.traverse(e=>{if(!(e instanceof R)||!e.name.startsWith(`glass_`)||Array.isArray(e.material))return;e.userData[ig]??=e.material;let n=e.userData[ig];if(e.material!==n&&a.add(e.material),!r||!(n instanceof Te)){e.material=n;return}let o=i.get(n);o||(o=n.clone(),o.color.multiplyScalar(r.dark),o.roughness=n.roughness*r.gloss,i.set(n,o),t.add(o)),e.material=o});for(let e of a)t.delete(e),e.dispose()}};new g(16765594).convertSRGBToLinear(),new g(16720920).convertSRGBToLinear().clone().multiplyScalar(.45),new g(16775408).convertSRGBToLinear(),new g(16751135).convertSRGBToLinear();function sg(e){let t=e.createElement(`canvas`);t.width=t.height=64;let n=t.getContext(`2d`);if(n){let e=n.createRadialGradient(32,32,0,32,32,32);e.addColorStop(0,`rgba(255,255,255,1)`),e.addColorStop(.25,`rgba(255,255,255,.55)`),e.addColorStop(1,`rgba(255,255,255,0)`),n.fillStyle=e,n.fillRect(0,0,64,64)}return new kr(t)}var cg=`underhood_glow`,lg=2788607,ug=.27,dg=.85,fg=.4,pg=.04,mg=.85,hg=new jn,gg=new jn,_g=new F,vg=new S,yg=new S,bg=null,xg=null;function Sg(e){return e.updateWorldMatrix(!0,!0),vg.copy(e.matrixWorld).invert(),hg.makeEmpty(),e.traverse(e=>{e instanceof R&&e.name!==cg&&(e.geometry.boundingBox||e.geometry.computeBoundingBox(),gg.copy(e.geometry.boundingBox).applyMatrix4(yg.multiplyMatrices(vg,e.matrixWorld)),hg.union(gg))}),hg}var Cg={apply({root:e,materials:t},n){let r=e.getObjectByName(cg);if(r&&(e.remove(r),t.delete(r.material),r.material.dispose()),!n)return;let i=Sg(e);i.getSize(_g),bg??=sg(document),xg??=new Ct(1,1).rotateX(-Math.PI/2);let a=new Tn({map:bg,color:H(lg),transparent:!0,opacity:mg,blending:2,depthWrite:!1,toneMapped:!1,fog:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),o=new R(xg,a);o.scale.set(_g.x*dg,1,_g.z*fg),o.name=cg,o.castShadow=!1,o.receiveShadow=!1,o.renderOrder=4,o.position.set((i.min.x+i.max.x)/2,i.min.y+pg,i.min.z+_g.z*ug),t.add(a),e.add(o)}},wg={apply(){}},Tg={[V.RIMS]:jh,[V.LGF]:$m,[V.DICE]:qm,[V.SPOILER]:eg,[V.ROOF]:Wh,[V.FRONT_BUMPER]:mm,[V.REAR_BUMPER]:hm,[V.MOOSE_BAR]:gm,[V.SKIRTS]:_m,[V.DIFFUSER]:vm,[V.HOOD]:ym,[V.ARCHES]:Ef,[V.EXHAUST]:ph,[V.FINISH]:mh,[V.VINYL]:ng,[V.STICKER]:rg,[V.TINT]:og,[V.HEADLIGHTS]:Th,[V.TAIL_LIGHTS]:Eh,[V.TURBO]:wg,[V.GEARBOX]:wg,[V.BRAKES]:wg,[V.TYRES]:wg,[V.TUNE_SPRINGS]:wg,[V.TUNE_GEARING]:wg,[V.TUNE_BRAKES]:wg,[V.TUNE_STEERING]:wg,[V.TUNE_PRESET]:wg,[V.BIKE_SUSPENSION]:wg,[V.SPROCKET]:wg,[V.BIKE_TYRES]:wg,[V.PIPE]:wg,[V.SMOKE]:Gh,[V.UNDERHOOD]:Cg,[V.SUSPENSION]:wg,[V.BIKE_PLASTICS]:zp,[V.BIKE_GRAPHICS]:Bp,[V.BIKE_NUMBER]:Vp,[V.BIKE_RIMS]:Gp,[V.NEON]:Dh,[V.BASS_BOX]:cp},Eg=new ze,Dg=120,Og=15,kg=3,Ag=8,jg=.35,Mg=1,Ng=.7,Pg={head:16771010,rear:12849178,reverse:16775408,hazard:16751135},Fg=15922431,Ig=.5,Lg=2,Rg=new WeakMap,zg=new F,Bg=new F,Vg=new F;function Hg(e){let t=Rg.get(e);if(t!==void 0)return t;let n=e.attributes.position,r=e.index,i=r?r.count:n.count;t=0;for(let e=0;e+2<i;e+=3)zg.fromBufferAttribute(n,r?r.getX(e):e),Bg.fromBufferAttribute(n,r?r.getX(e+1):e+1).sub(zg),Vg.fromBufferAttribute(n,r?r.getX(e+2):e+2).sub(zg),t+=Bg.cross(Vg).length()/2;return Rg.set(e,t),t}function Ug(e){return e.name===`body`||tr.includes(e.name)?!0:!e.name.startsWith(`glass_`)&&Hg(e.geometry)>=Mg}function Wg(e,t){return e===hh.HEAD?t.head>=.5?gh.FULL:t.head>0?gh.RUN:gh.OFF:e===hh.REAR?t.brake?gh.FULL:t.rear>0?gh.RUN:gh.OFF:t[e]?gh.FULL:gh.OFF}function Gg(e,t){for(let n=0;n<e.wheels.length;n++){let r=e.wheels[n],i=n===t?Ng:1;r.pivot.scale.y=i,r.pivot.position.y=r.y-(1-i)*r.radius}e.squashed=t}var Kg=class{coarse;onBody;lampsOf;calmMotion;loader=new Pe().setMeshoptDecoder(Sn);templates=new Map;views=[];records=new WeakMap;elapsed=jg;time=0;lit=new Map;constructor(e,t,n,r){this.coarse=e,this.onBody=t,this.lampsOf=n,this.calmMotion=r}partFrame={timeS:0,dt:0,calm:!1,longAcc:0,latAcc:0};template(e){let t=this.templates.get(e.id);return t||(t=this.loader.loadAsync(e.url).then(e=>e.scene),this.templates.set(e.id,t)),t}loadModel(e){e.status===`idle`&&(e.status=`loading`,this.template(e.definition).then(n=>{if(e.removed)return;let r=n.clone(!0);r.updateMatrixWorld(!0);let i=tr.map(e=>r.getObjectByName(e));if(i.some(e=>!e)||!r.getObjectByName(`body`))throw Error(`Missing body/wheel nodes`);let a=r.getObjectByName(lr);for(let n=0;n<i.length;n++){let o=i[n],s=new t,c=new t,l=a&&o.parent===a?a:r;l.attach(o),s.position.copy(o.position),o.removeFromParent(),o.position.set(0,0,0),c.add(o),s.add(c),l.add(s);let u=n<2,d=e.definition;e.wheels.push({pivot:s,spin:c,front:u,radius:u&&`frontRadius`in d?d.frontRadius:d.radius,y:s.position.y,steered:l!==r})}if(a){let t=br.degToRad(`rakeDeg`in e.definition?e.definition.rakeDeg:0);r.attach(a),e.steering={node:a,rest:a.quaternion.clone(),axis:new F(0,Math.cos(t),Math.sin(t))}}e.squashed=-1;let o=r.getObjectByName(ht),s=new t;r.attach(o),s.add(o),r.add(s);let c=e.definition.lamps,l=`coolHead`in e.definition&&e.definition.coolHead;r.traverse(t=>{if(!(t instanceof R))return;let n=Object.keys(c).find(e=>c[e]?.includes(t.name));if(n&&!Array.isArray(t.material)){let r=this.litVariants(t.material,n===hh.HEAD&&l?Fg:Pg[n]);e.lamps.push({mesh:t,group:n,off:t.material,lit:r,look:gh.OFF})}t.castShadow=!this.coarse&&Ug(t),t.receiveShadow=!0,e.definition.police&&yt.test(t.name)&&(t.material=t.material.clone(),e.materials.add(t.material),t.material.emissive.set(1535231).convertSRGBToLinear(),e.beacons.push(t.material))}),e.root=r,e.car.mesh.add(r),e.status=`loaded`,e.undress=this.onBody?.(e.car,s),e.color&&this.paint(e.car,e.color),e.decal&&this.dress(e),Object.keys(e.parts).length&&this.fit(e),this.updateVisibility(e)}).catch(t=>{e.removed||(e.status=`failed`,console.warn(`Vehicle asset failed:`,e.definition.id,t))}))}litVariants(e,t,n=1){let r=this.lit.get(e);r||(r=new Map,this.lit.set(e,r));let i=`${t}:${n}`,a=r.get(i);if(!a){let o=n=>{let r=e.clone();return r.emissive.set(t).convertSRGBToLinear(),r.emissiveIntensity=n,r.toneMapped=!1,r};a={[gh.RUN]:o(Ig*n),[gh.FULL]:o(Lg)},r.set(i,a)}return a}light(e,t){for(let n of e.lamps){let e=Wg(n.group,t);e!==n.look&&(n.look=e,n.mesh.material=e===gh.OFF?n.off:n.lit[e])}}updateVisibility(e){let t=e.selected&&e.status===`loaded`;e.fallback.visible=!t,e.root&&(e.root.visible=t)}paint(e,t){let n=this.records.get(e);if(!n||n.definition.police||`bakedPaint`in n.definition||(n.color=t,!n.root))return;let r=n.root.getObjectByName(ht),i=et(n.parts[V.FINISH],t),a=e=>{let r=e.clippingPlanes?.length?e:au(n.materials,e,i);return r.color.set(t).convertSRGBToLinear(),nu(r,t),iu(r,i),r};r?.traverse(e=>{e instanceof R&&gn(e.name)&&(e.material=Array.isArray(e.material)?e.material.map(a):a(e.material))})}decorate(e,t,n){let r=this.records.get(e);r&&!r.definition.police&&(r.decal=t,r.color=n,r.root&&this.dress(r))}setParts(e,t){let n=this.records.get(e);n&&!n.definition.police&&(n.parts=t,this.fit(n))}fit(e){if(!e.root)return;let t=e.root,n=`coolHead`in e.definition&&e.definition.coolHead,r={root:t,materials:e.materials,lamps:e.lamps,lit:(e,t,r,i)=>this.litVariants(t,r??(e.group===hh.HEAD&&n?Fg:Pg[e.group]),i),modelId:e.definition.id,kit:Rt(e.definition),body:t.getObjectByName(`body`)??void 0,shade:e=>{e.castShadow=!this.coarse&&Ug(e),e.receiveShadow=!0},lamp:(t,n)=>this.addLamp(e,t,n)};e.target=r,e.moving=[],e.lastSpeed=e.car.v??0,e.sinceSpeedS=0,e.longAcc=0;for(let t of Object.keys(Tg)){let n=Tg[t],i=e.parts[t];n.apply(r,i??null),i&&n.tick&&e.moving.push({drawer:n,id:i})}e.color&&this.paint(e.car,e.color)}addLamp(e,t,n){let r=t.material,i=`coolHead`in e.definition&&e.definition.coolHead,a={mesh:t,group:n,off:r,lit:this.litVariants(r,n===hh.HEAD&&i?Fg:Pg[n]),look:gh.OFF};return e.lamps.push(a),()=>{let t=e.lamps.indexOf(a);t>=0&&e.lamps.splice(t,1)}}dress(e){if(vd(e.decals),e.decals=[],!e.decal||!e.root)return;let t=e.decal;e.decals=pf(e.root,({panels:n,glass:r,sideSpan:i})=>hd(t,e.color??`#ffffff`,n,r,t===E.RALLY_NUMBER?i():null,`rallyNumber`in e.definition?e.definition.rallyNumber:void 0))}attach(e,t,n,r){let i={car:e,definition:ir(t),fallback:n,status:`idle`,wheels:[],materials:new Set,beacons:[],lamps:[],decal:null,decals:[],parts:e.parts??mt(),moving:[],lastSpeed:e.v??0,sinceSpeedS:0,longAcc:0,selected:!1,removed:!1,x:e.x,z:e.z,heading:e.h,travel:0,squashed:-1,distance:0,color:r,steer:0};this.views.push(i),this.records.set(e,i)}sync(e,t=e){let n=this.records.get(e);if(!n)return;let r=t.x-n.x,i=t.z-n.z,a=Math.hypot(r,i),o=t.h-n.heading;o=Math.atan2(Math.sin(o),Math.cos(o));let s=r*Math.sin(t.h)-i*Math.cos(t.h),c=Math.abs(s)>.001&&a<20?-Math.max(-.6,Math.min(.6,Math.atan(n.definition.wheelbase*o/s))):0;a<20&&(n.travel+=s),n.steer=c;let l=n.steering;l&&l.node.quaternion.copy(l.rest).multiply(Eg.setFromAxisAngle(l.axis,c));for(let e of n.wheels)e.pivot.rotation.y=e.front&&!e.steered?c:0,e.spin.rotation.x=-n.travel/e.radius;n.x=t.x,n.z=t.z,n.heading=t.h}update(e,t){if(this.elapsed+=t,this.time+=t,this.elapsed>=jg){this.elapsed=0;for(let t of this.views)t.distance=Math.hypot(t.car.x-e.x,t.car.z-e.z)-(t.selected?Og:0);this.views.sort((e,t)=>e.distance-t.distance);let t=0;for(let e of this.views)e.selected=e.status!==`failed`&&e.distance<Dg&&(!!e.car.saleKr||t++<(this.coarse?kg:Ag)),e.selected&&this.loadModel(e),this.updateVisibility(e)}for(let e of this.views){e.squashed!==(e.car.flat??-1)&&Gg(e,e.car.flat??-1);for(let t of e.beacons)t.emissiveIntensity=e.selected&&Math.floor(this.time/.22)%2?1.8:0;this.lampsOf&&e.lamps.length&&e.root?.visible&&this.light(e,this.lampsOf(e.car)),e.moving.length&&this.moveParts(e,t)}}moveParts(e,t){let n=e.car,r=this.partFrame;r.timeS=this.time,r.dt=t,r.calm=this.calmMotion?.()??!1;let i=n.v??0;if(e.sinceSpeedS+=t,i===e.lastSpeed?e.sinceSpeedS>.025&&(e.longAcc=0):(e.sinceSpeedS>0&&(e.longAcc=(i-e.lastSpeed)/e.sinceSpeedS),e.lastSpeed=i,e.sinceSpeedS=0),r.longAcc=e.longAcc,r.latAcc=i*(n.yr??0),e.root?.visible&&e.target)for(let t of e.moving)t.drawer.tick?.(e.target,t.id,r)}loaded(e){return this.records.get(e)?.status===`loaded`}visibleModel(e){let t=this.records.get(e)?.root;return t?.visible?t:null}steeringOf(e){let t=this.records.get(e);return t?.root?.visible&&t.steering?t.steering.node:null}definition(e){return this.records.get(e)?.definition}state(e){let t=this.records.get(e);return t?{id:t.definition.id,status:t.status,detailed:!!t.root?.visible,wheels:t.wheels.map(e=>({steer:e.steered?t.steer:e.pivot.rotation.y,spin:e.spin.rotation.x})),fallback:t.fallback.visible,lamps:Object.fromEntries(t.lamps.map(e=>[e.group,e.look])),decals:t.decals.length}:null}dispose(e){let t=this.records.get(e);if(t){if(t.removed=!0,t.root?.removeFromParent(),vd(t.decals),t.root)for(let e of Object.keys(Tg))Tg[e].release?.(t.root);t.undress?.(),t.root&&(t.parts=mt(),this.fit(t));for(let e of t.materials)e.dispose();this.views.splice(this.views.indexOf(t),1),this.records.delete(e)}}};ge.UNKNOWN,ge.PARALLEL,ge.DIAGONAL,ge.PERPENDICULAR,ge.UNKNOWN,ge.PARALLEL,ge.DIAGONAL,ge.PERPENDICULAR,wt.length,Be.UNKNOWN,Be.ASPHALT,Be.PAVING,Be.CONCRETE,Be.GRAVEL,Be.UNPAVED,Be.GRASS;function qg(e,t,n,{addedKeys:r=[],roads:i,...a}){let o=t.b.length-r.length,s=[...Array(o).fill(``),...r],c=i&&jc(t,i);return new ql(e,t.b,s,n,{...a,baseCount:o,streetAt:c})}var Jg={"street-lamp":{kind:`street-lamp`,modelId:`lamp-arm`,widthM:.3,depthM:.3,heightM:6.5,clearanceM:.5,carriagewayClearanceM:.5,treeClearanceM:1.5,dedupeRadiusM:12,junctionKeepM:0,maxSlopeDeg:15,emitter:{offset:[0,6.43,1.25],direction:[0,-1,0],coneDeg:120,rangeM:18}},bench:{kind:`bench`,modelId:`bench-wood`,widthM:1.8,depthM:.6,heightM:.8,clearanceM:.6,carriagewayClearanceM:1,treeClearanceM:2.5,dedupeRadiusM:4,junctionKeepM:8,maxSlopeDeg:8},"waste-bin":{kind:`waste-bin`,modelId:`bin-green`,widthM:.45,depthM:.45,heightM:.8,clearanceM:.3,carriagewayClearanceM:.6,treeClearanceM:2.5,dedupeRadiusM:4,junctionKeepM:8,maxSlopeDeg:8},"wheelie-bin":{kind:`wheelie-bin`,modelId:`wheelie-bin-green`,widthM:.6,depthM:.72,heightM:1.05,clearanceM:.15,carriagewayClearanceM:.5,treeClearanceM:1,dedupeRadiusM:2,junctionKeepM:3,maxSlopeDeg:10},mailbox:{kind:`mailbox`,modelId:`mailbox-green`,widthM:.36,depthM:.26,heightM:1.3,clearanceM:.3,carriagewayClearanceM:.5,treeClearanceM:1,dedupeRadiusM:3,junctionKeepM:3,maxSlopeDeg:15},"mailbox-stand":{kind:`mailbox-stand`,modelId:`mailbox-stand-4`,widthM:2.6,depthM:.3,heightM:1.3,clearanceM:.4,carriagewayClearanceM:.6,treeClearanceM:1.5,dedupeRadiusM:5,junctionKeepM:5,maxSlopeDeg:12},"street-cabinet":{kind:`street-cabinet`,modelId:`street-cabinet`,widthM:.8,depthM:.4,heightM:1.2,clearanceM:.3,carriagewayClearanceM:.8,treeClearanceM:1.2,dedupeRadiusM:4,junctionKeepM:3,maxSlopeDeg:12},"roadside-post":{kind:`roadside-post`,modelId:`roadside-post`,widthM:.12,depthM:.12,heightM:1.05,clearanceM:.2,carriagewayClearanceM:.4,treeClearanceM:.5,dedupeRadiusM:10,junctionKeepM:2,maxSlopeDeg:25},"silage-bale":{kind:`silage-bale`,modelId:`silage-bale-white`,widthM:1.3,depthM:1.5,heightM:1.5,clearanceM:.1,carriagewayClearanceM:3,treeClearanceM:1,dedupeRadiusM:1,junctionKeepM:0,maxSlopeDeg:12},"utility-pole":{kind:`utility-pole`,modelId:`utility-pole`,widthM:.3,depthM:.3,heightM:8.7,clearanceM:.5,carriagewayClearanceM:1.5,treeClearanceM:2,dedupeRadiusM:20,junctionKeepM:0,maxSlopeDeg:25}},Yg=[{y:8.35,z:-.75},{y:8.7,z:0},{y:8.35,z:.75}];Be.ASPHALT,Object.keys(Jg),2*Math.max(...Object.values(Jg).map(e=>Math.hypot(e.widthM,e.depthM)/2+e.clearanceM/2));var Xg=3884098,Zg=11449269,Qg=9080978,$g=9067066,e_=3027507,t_=3099194,n_=2373676;function r_(e){let t=[],n=[],r=[],i=new g;for(let[a,o]of e){let e=a.index?a.toNonIndexed():a;i.set(o).convertSRGBToLinear();let s=e.getAttribute(`position`),c=e.getAttribute(`normal`);for(let e=0;e<s.count;e++)t.push(s.getX(e),s.getY(e),s.getZ(e)),n.push(c.getX(e),c.getY(e),c.getZ(e)),r.push(i.r,i.g,i.b);e.dispose(),e!==a&&a.dispose()}let a=new At;return a.setAttribute(`position`,new ye(t,3)),a.setAttribute(`normal`,new ye(n,3)),a.setAttribute(`color`,new ye(r,3)),a.computeBoundingSphere(),a}var i_=(e,t,n,r,i,a,o=0)=>new ln(e,t,n).rotateX(o).translate(r,i,a),a_=(e,t,n,r,i,o=!1)=>new a(e,t,n,r,1,o).translate(0,i+n/2,0);function o_(e,t,n){let r=-.18,i=e-.25;return{body:r_([[a_(.16,.18,.45,8,0),Qg],[a_(.055,.1,e-.45,8,.45,!0),Zg],[i_(.07,.07,t,0,i+Math.sin(.18)*t/2,t/2*Math.cos(r),r),Zg],[i_(.26*n,.1*n,.55*n,0,i+Math.sin(.18)*t+.02,t),Qg]]),glass:r_([[i_(.2*n,.03,.45*n,0,i+Math.sin(.18)*t-.045,t),16051408]])}}var s_=.1,c_=-.215-.195*Math.tan(s_)+.035/2;function l_(){let e=[];for(let t of[-.13,0,.13])e.push([i_(1.8,.04,.11,0,.45,t),$g]);for(let t of[.6,.74])e.push([i_(1.8,.1,.035,0,t,c_-(t-.6)*Math.tan(s_),-.1),$g]);for(let t of[-.78,.78])e.push([i_(.05,.43,.05,t,.215,.2),e_]),e.push([i_(.05,.8,.05,t,.405,-.24,-.1),e_]),e.push([i_(.05,.04,.5,t,.42,-.02),e_]);return{body:r_(e)}}function u_(){return{body:r_([[a_(.025,.03,.85,6,0,!0),Xg],[a_(.2,.18,.55,10,.25),t_],[a_(.215,.215,.05,10,.8),n_]])}}var d_={green:3104058,black:2763821},f_=1842204,p_={green:3100474,grey:7041129,black:2763564},m_=Object.values(p_),h_=1974560,g_=8022616,__=8227456,v_=5068112;function y_(e){let t=e=>new a(.1,.1,.06,8).rotateZ(Math.PI/2).translate(e,.1,-.25);return{body:r_([[i_(.56,.92,.66,0,.5,.02),e],[i_(.6,.05,.72,0,.985,0),e],[i_(.5,.04,.04,0,1.03,-.33),f_],[t(-.25),f_],[t(.25),f_]])}}function b_(e,t){return[[i_(.34,.4,.2,e,1.05,0),t],[i_(.36,.025,.24,e,1.265,0,.18),t],[i_(.3,.015,.005,e,1.17,.1025),h_]]}function x_(e){return{body:r_([[i_(.07,.86,.07,0,.43,-.02),g_],...b_(0,e)])}}function S_(e){let t=.4,n=e*t,r=[[i_(.08,.9,.08,-n/2,.45,-.06),g_],[i_(.08,.9,.08,n/2,.45,-.06),g_],[i_(n+.08,.06,.26,0,.84,0),g_]];for(let i=0;i<e;i++)r.push(...b_(-n/2+t*(i+.5),m_[i%m_.length]));return{body:r_(r)}}function C_(){return{body:r_([[i_(.78,.12,.38,0,.06,0),v_],[i_(.76,.98,.36,0,.61,0),__],[i_(.8,.08,.4,0,1.14,0),__]])}}var w_=15658730,T_=1908255,E_=14210248;function D_(){return{body:r_([[i_(.1,1.05,.1,0,.525,0),w_],[i_(.105,.2,.105,0,.82,0),T_],[i_(.01,.1,.05,-.057,.82,0),E_],[i_(.01,.1,.05,.057,.82,0),E_]])}}var O_=1.5,k_=1.3,A_=.15;function j_(e){let t=O_/2,n=k_/2,r=A_,i=[[0,-.65],[.6,-.65],[.6+r*Math.sin(Math.PI/4),-.5-r*Math.cos(Math.PI/4)],[t,-.5],[t,.5],[.6+r*Math.sin(Math.PI/4),.5+r*Math.cos(Math.PI/4)],[.6,n],[0,n]].map(([e,t])=>new vn(e,t));return{body:r_([[new nn(i,12).rotateZ(Math.PI/2).translate(0,t,0),e]])}}var M_=7035464,N_=14276300;function P_(){let e=.2,[,t]=Yg,[n]=Yg;return{body:r_([[a_(.1,.15,t.y-e,7,0),M_],[i_(.1,.12,2*Math.abs(n.z)+.2,0,n.y-e-.06,0),M_],...Yg.map(({y:t,z:n})=>[i_(.08,e,.08,0,t-e/2,n),N_])])}}var F_={"lamp-arm":()=>o_(6.5,1.25,1),"lamp-arm-short":()=>o_(5,1,.8),"bench-wood":l_,"bin-green":u_,"wheelie-bin-green":()=>y_(d_.green),"wheelie-bin-black":()=>y_(d_.black),"mailbox-green":()=>x_(p_.green),"mailbox-grey":()=>x_(p_.grey),"mailbox-black":()=>x_(p_.black),"mailbox-stand-3":()=>S_(3),"mailbox-stand-4":()=>S_(4),"mailbox-stand-5":()=>S_(5),"mailbox-stand-6":()=>S_(6),"street-cabinet":C_,"roadside-post":D_,"silage-bale-white":()=>j_(15330278),"silage-bale-green":()=>j_(4023621),"utility-pole":P_},I_={GEGGA:`gegga`,PANG:`pang`,DANS:`dans`,FOTANGLAR:`fotanglar`},L_={SPLAT:`splat`,STARE:`stare`,THROW:`throw`,SHOVE:`shove`,DAMAGE:`damage`,DANCE:`dance`,SPIKES:`spikes`,SPATTER:`spatter`,PUNCTURE:`puncture`,KNOCK:`knock`},R_=[{id:I_.GEGGA,name:`Gegga`,colours:[`#ff3b6b`,`#ffd400`,`#22d3a0`,`#2e9bff`,`#b45cff`,`#39ff14`],anyWeapon:!0,effects:[{kind:L_.SPLAT,sizeK:1,onPeople:!0},{kind:L_.KNOCK},{kind:L_.STARE,s:2.5},{kind:L_.SPATTER,drops:7}]},{id:I_.PANG,name:`Pang`,colours:[`#1a1714`,`#24201c`,`#2e2924`],flightColour:`#f3ead2`,anyWeapon:!0,effects:[{kind:L_.SPLAT,sizeK:1,onPeople:!0},{kind:L_.SPATTER,drops:5},{kind:L_.THROW},{kind:L_.SHOVE},{kind:L_.DAMAGE},{kind:L_.PUNCTURE}]},{id:I_.DANS,name:`Dans`,colours:[`#ff5fd2`],anyWeapon:!0,effects:[{kind:L_.SPLAT,sizeK:.45,onPeople:!1},{kind:L_.DANCE,s:6}]},{id:I_.FOTANGLAR,name:`Fotanglar`,colours:[`#b4bcc3`],anyWeapon:!1,effects:[{kind:L_.SPIKES}]}],z_={RAYS:`rays`,WORDS:`words`};function B_(e,n){let r=new t;return r.userData.effectLayer=e,n.length&&r.add(...n),r}var V_=(e,t)=>{let n=Math.sin(e*91.31+t*7.17)*43758.5453;return Math.floor((n-Math.floor(n))*t)},H_=256,U_=128,W_=`#${Fn.toString(16).padStart(6,`0`)}`,G_=new Map;function K_(e,t,n=U_){let r=G_.get(e);if(!r){let i=document.createElement(`canvas`);i.width=i.height=n;let a=i.getContext(`2d`);a.lineJoin=`round`,a.lineCap=`round`,a.scale(n/H_,n/H_),t(a);let o=new kr(i);o.colorSpace=Xt,r=new Un({map:o,alphaTest:.5,transparent:!1}),G_.set(e,r)}return r}function q_(e,t,n){e.strokeStyle=W_,e.lineWidth=10;for(let t of n)e.beginPath(),t(e),e.stroke();e.fillStyle=t;for(let t of n)e.beginPath(),t(e),e.fill()}var J_=(e,t,n)=>r=>r.arc(e,t,n,0,Math.PI*2),Y_=e=>K_(`cloud${e}`,t=>{q_(t,e,[J_(90,150,60),J_(150,120,70),J_(180,170,50),J_(120,185,45)]),t.fillStyle=`rgba(255,255,255,0.35)`,t.beginPath(),t.arc(130,100,26,Math.PI,Math.PI*1.6),t.lineTo(130,100),t.fill()}),X_=(e,t)=>K_(`word${e}${t}`,n=>{q_(n,t,[e=>{for(let t=0;t<=24;t++){let n=t/24*Math.PI*2,r=t%2?78:120;e.lineTo(128+Math.cos(n)*r,128+Math.sin(n)*r*.75)}}]),n.save(),n.translate(128,132),n.rotate(-.12),n.font=`900 ${e.length>5?46:58}px "Arial Black", Impact, sans-serif`,n.textAlign=`center`,n.textBaseline=`middle`,n.lineWidth=8,n.strokeStyle=W_,n.strokeText(e,0,0),n.fillStyle=dv,n.fillText(e,0,0),n.restore()}),Z_=new w(.5,1,3).translate(0,.5,0),Q_=new Map,$_=e=>{let t=Q_.get(e);return t||(t=new Tn({color:H(e)}),Q_.set(e,t)),t},ev=new F(0,1,0);function tv(e){let t=(e.BEATS_S??[0]).flatMap(t=>Array.from({length:e.COUNT},(n,r)=>{let i=new R(Z_,$_(e.COLOURS[r%e.COLOURS.length]));return i.userData.shared=!0,i.userData.owned=[],i.renderOrder=1,{mesh:i,beat:t,slot:r,dir:new F,reach:0,width:0,delay:0}})),n=new F(...e.DIR).normalize(),r=new F().crossVectors(n,Math.abs(n.y)>.9?new F(1,0,0):ev).normalize(),i=new F().crossVectors(n,r),a=a=>{let o=Math.abs(Math.floor(a))%2147483646+1,s=()=>(o=o*16807%2147483647,o/2147483647);for(let a of t){let t=a.slot/e.COUNT*Math.PI*2+s()*.8,o=e.SPREAD_RAD*Math.sqrt(s());a.dir.copy(n).multiplyScalar(Math.cos(o)).addScaledVector(r,Math.sin(o)*Math.cos(t)).addScaledVector(i,Math.sin(o)*Math.sin(t)).normalize(),a.mesh.quaternion.setFromUnitVectors(ev,a.dir),a.reach=e.LENGTH_M*(.55+s()*.45),a.width=e.WIDTH_M*(.6+s()*.8),a.delay=a.beat+s()*.06}};return a(7),{list:t,roll:a}}function nv(e,t){let n=new tn(e);return n.userData.sizeM=t,n.userData.shared=!0,n.userData.owned=[],n}var rv=e=>1-(1-e)**3,iv=e=>e<.08?e/.08*1.2:e<.16?1.2-(e-.08)/.08*.2:e>.9?(1-e)/.1:1,av=8,ov=.07,sv=.08,cv=(e,t)=>{let n=Math.sin((Math.floor(e*av)+1)*12.9898+t*78.233)*43758.5453;return n-Math.floor(n)-.5},lv=`tickEffects`,uv={PERIOD_S:1.4,PUFF_LIFE_S:.45,WORD_LIFE_S:.6,PUFFS:3},dv=`#ffffff`,fv=e=>R_.find(t=>t.id===e)?.colours??[dv],pv=new Set([`4`,`gp`,`j`]),mv=.6,hv={[I_.GEGGA]:[`PLOPP!`,`SPLAT!`,`PANG!`,`PFFT!`],[I_.DANS]:[`DUNKA!`,`BOM!`]},gv=new Set([`k`,`j`]),_v=new Set([`rr`,`tj`,`hk`,`dk`,`km`]),vv=e=>/^d\d/.test(e)||/^m\d/.test(e)||/^f\d/.test(e)||_v.has(e)?null:gv.has(e)?I_.DANS:I_.GEGGA,yv=new F;function bv(e){e.updateMatrixWorld(!0);let t=new S().copy(e.matrixWorld).invert(),n=[];e.traverse(e=>{let r=e.geometry?.attributes?.position;if(e.isMesh&&r)for(let i=0;i<r.count;i++)n.push(yv.fromBufferAttribute(r,i).applyMatrix4(e.matrixWorld).applyMatrix4(t).clone())});let r=Math.min(...n.map(e=>e.z)),i=n.filter(e=>e.z<r+.012);return i.reduce((e,t)=>e.add(t),new F).divideScalar(i.length).setZ(r)}function xv(e,n){let r=vv(e);if(!r)return null;let i=fv(r),a={COLOURS:[dv,...i.slice(0,3),dv],DIR:[0,.03,-1],COUNT:8,SPREAD_RAD:.2,LENGTH_M:.9,WIDTH_M:.022,LIFE_S:.25},o=new t,s=tv(a),c=Array.from({length:uv.PUFFS},(e,t)=>nv(Y_(`#${new g(i[t%i.length]).lerp(new g(dv),mv).getHexString()}`),.05)),l=pv.has(e)?(hv[r]??[]).map(e=>nv(X_(e,i[0]),.32)):[];o.position.copy(bv(n));for(let e of l)e.renderOrder=2;o.add(B_(z_.RAYS,s.list.map(e=>e.mesh)),...c,B_(z_.WORDS,l));let u=-1;return o.userData[lv]=e=>{let t=e%uv.PERIOD_S,n=Math.floor(e/uv.PERIOD_S);n!==u&&s.roll(n*7919+101),u=n;for(let e of s.list){let n=(t-e.delay)/a.LIFE_S,r=rv(Math.min(1,Math.max(0,n*1.6))),i=rv(Math.min(1,Math.max(0,(n-.3)/.7))),o=e.width*(1-i*.6);e.mesh.visible=n>=0&&n<=1,e.mesh.position.copy(e.dir).multiplyScalar(i*e.reach),e.mesh.scale.set(o,Math.max((r-i)*e.reach,.001),o)}for(let n=0;n<c.length;n++){let r=c[n],i=t/uv.PUFF_LIFE_S,a=r.userData.sizeM*(1+rv(Math.min(i,1))*2)*iv(Math.min(i,1))*(1+cv(e,30+n)*ov);r.visible=i<=1,r.position.set((n-1)*.025,rv(Math.min(i,1))*.04+n*.01,-rv(Math.min(i,1))*(.08+n*.04)),r.scale.set(a,a,1)}let r=l.length?V_(n,l.length):-1;for(let n=0;n<l.length;n++){let i=l[n],a=t/uv.WORD_LIFE_S,o=i.userData.sizeM*iv(Math.min(a,1))*(1+cv(e,40)*ov);i.visible=n===r&&a<=1,i.position.set(.06,.12+a*.03,-.1),i.scale.set(o,o*.75,1)}},o}var q=`#2f363c`,Sv=`#59636b`,Cv=`#aeb7bd`,J=`#a9803a`,wv=`#23282c`,Tv=`#8a5a34`,Ev=`#0c0e10`,Dv=`#cfe9f2`,Ov=`#1c1c1c`,kv=`#c8261c`,Av=`#5d7487`,jv=`#f4f1ea`,Mv=`#0c0e10`,Nv=`#fff3c4`,Pv=`#f5c842`,Fv=`#2f8f3a`,Iv=`#f2c84b`,Lv=`#8f2d20`,Rv=`#c9ced3`,zv=`#e9e2cf`,Bv=`#3a3f44`,Vv=`#a8402f`,Hv=`#24262a`,Uv=`#ff3b6b`,Wv=.016,Gv=.0065,Kv=.28,qv=`#355e52`,Jv=`#b3261e`,Yv=`#f2c230`,Xv=`#d2692f`,Zv=`#56616a`,Qv=`#3a3a36`,$v=`#2f4a2e`,ey=`#ff6a13`,ty=`#a87a45`,ny=`#6b3f22`,ry=`#4a2c18`,iy=`#efe6d2`,ay=`#26282a`,oy=`#d9c39a`,sy=`#b7c0c4`,cy=`#d4a52a`;function ly(e,t,n){let r=new Pt;r.moveTo(e[0][0],e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(t,n);let i=(t-n)*2;return new ft(r,{depth:i,bevelEnabled:!0,bevelThickness:n,bevelSize:n,bevelSegments:1,curveSegments:4}).rotateY(-Math.PI/2).translate(i/2,0,0)}var uy=.01,dy=(e,t)=>Math.max(e,t)<uy?8:12;function Y(e,t,n,r,i,o=dy(n,r)){return new a(r,n,Math.abs(t-e),o).rotateX(t<e?-Math.PI/2:Math.PI/2).translate(0,i,(e+t)/2)}var fy=(e,t,n,r,i,o=dy(n,r))=>new a(r,n,t-e,o).translate(0,(e+t)/2,i),X=(e,t,n,r,i,a)=>new ln(e,t,n).translate(r,i,a);function py(e,t=Gv){let n=new Vt(e.map(([e,t,n])=>new F(e,t,n)));return new Or(n,e.length*3,t,12)}var my=new F(0,1,0),hy=new ze,gy=(e,t,n)=>e.applyQuaternion(hy.setFromUnitVectors(my,t.clone().normalize())).translate(n.x,n.y,n.z);function _y(e,t,n,r=Gv){let i=new Vt(e.map(([e,t,n])=>new F(e,t,n))),o=e=>[gy(new a(r*1.7,r*1.7,.008,6),i.getTangentAt(e),i.getPointAt(e)),n];return[[py(e,r),t],o(.02),o(.98)]}var vy=(e,t=Uv,n=Wv)=>e.map(([e,r,i])=>[new In(n,0).translate(e,r,i),t]);function yy(e,t,n){let r=new Pt;r.moveTo(e[0][0],-e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(t,-n);return new ft(r,{depth:t,bevelEnabled:!1}).rotateX(-Math.PI/2).translate(0,n-t,0)}var by=e=>[[ly([[.012,.035],[.07,.035],[.1,-.085],[.085,-.1],[.045,-.1],[.034,-.085]],.024,.006),q],[ly([[.03,.01],[.064,.01],[.084,-.074],[.05,-.074]],.029,.004),e]],xy=e=>[[new ln(.012,.036,.01).rotateX(-.3).translate(0,.008,-.014),e],[X(.014,.006,.076,0,-.03,-.015),q],[X(.014,.062,.006,0,-.002,-.05),q]],Sy=(e,t,n,r,i,a)=>[[Y(e,t,n,n,r),i],[new dr(n,12,6).translate(0,r,t),i],[Y(e,e+.018,n*.6,n*.6,r,8),a]];function Cy(e){let t=e===4,n=t?cy:Jv,r=e>=3?J:Sv,i=.066,o=e===1?.015:.019,s=.104,c=e===1?-.225:-.29,[l,u,d,f]=[[-.118,-.2,.015,.03],[-.1,-.205,.02,.014],[-.1,-.215,.021,.012],[-.1,-.215,.021,.012]][e-1],p=[[ly([[.08,.03],[.086,.09],[.07,s],[-.095,s],[-.11,.09],[-.11,.042],[-.08,.03]],.03,.008),n],...by(e===1?Yv:Tv),...xy(r),[Y(-.105,c,o,o,i),q],[X(.005,.012,.012,0,i+o+(e>=3?.024:.01),c+.008),r],...Sy(l,u,d,f,e>=3?qv:Cv,e>=3?J:q),...(e>=3?[-.135,-.19]:[-.16]).map(e=>[X(.01,i-f,.008,0,(i+f)/2,e),Sv]),..._y([[.012,f,l+.012],[.045,f-.01,l+.03],[.06,.02,-.02],[.058,.06,.045],[.03,.08,.092],[0,.076,.094]],e>=3?Iv:wv,r)],m;if(e===1?p.push([Y(c-5e-4,c-.0015,o-.004,o-.004,i),Ev]):e>=3?p.push([Y(c+.055,c,o,o+.02,i),q],[Y(c+.006,c-.006,o+.024,o+.024,i),J],[Y(c-.0065,c-.0075,o+.012,o+.012,i),Ev]):p.push([Y(c+.018,c-.004,o+.006,o+.006,i),Sv],[Y(c-.0045,c-.0055,o-.004,o-.004,i),Ev]),e===1){let e=.02,t=.141;m=Y(.062,-.058,e,e,t),p.push([Y(.074,.06,.023,.023,t),Yv],[Y(-.056,-.072,.023,.023,t),Yv],...[.035,-.03].map(e=>[X(.03,.016,.012,0,.11699999999999999,e),Sv]),...vy([.04,.007,-.026].map(e=>[0,.13899999999999998,e])))}else if(e===2){let e=.036,t=(e,t)=>[0,1,2].map(n=>{let r=t+n*Math.PI*2/3;return[Math.sin(r)*.018,e,Math.cos(r)*.018]});m=fy(.12,.19,e,e,0),p.push([fy(.10999999999999999,.126,.039999999999999994,.039999999999999994,0),Sv],[fy(.186,.202,.04,.04,0),Yv],...vy([...t(.142,0),...t(.16599999999999998,Math.PI/3)]),[X(.064,.012,.15,0,.06,-.012),Yv])}else{let e=.174,n=.136;m=new dr(.052,14,10).translate(0,e,0),p.push([fy(.10999999999999999,.134,.026,.03,0),Sv],[fy(.13,.142,.036,.036,0),J],[fy(.21399999999999997,.22999999999999998,.03,.026,0),J],[fy(.22999999999999998,.24399999999999997,.009,.012,0,8),J],[new a(.012,.012,.006,10).rotateZ(Math.PI/2).translate(.04,n,0),J],[X(.004,.004,.025,.045,n,.012),J],[fy(.134,.14800000000000002,.004,.004,.024,6).translate(.05,0,0),Yv],[X(.064,.012,.15,0,.06,-.012),t?Jv:Lv],...[-.07,.055].map(e=>[X(.06999999999999999,.007,.007,0,.06,e),J]),[Y(-.108,-.13,o+.012,o+.008,i),J],[Y(.08,.1,.014,.014,.076,8),J],..._y([[-.03,.136,0],[-.06,.128,-.025],[-.064,.11,-.075],[-.044,.09,-.104],[-.02,.078,-.114]],wv,J,Gv*.85)),t&&p.push([X(.002,.05,.09,-.031,.058,-.02),iy],[X(.002,.024,.074,-.032,.054,-.02),Rv],...[-.044,-.02].map(e=>[X(.002,.016,.016,-.033,.054,e),Yv]),[py([[-.034,.04,.06],[-.03-.012,0,.07],[-.04,-.03,.06]],.0015),Cv],[new a(.013,.013,.003,12).rotateZ(Math.PI/2).translate(-.04,-.044,.06),J]),p.push(...vy([[-.02,-.024,-.012],[.014,-.027,-.018],[0,-.028,.018],[-.026,-.012,.014],[.028,-.014,.008],[.004,-.004,-.004],[-.012,.004,-.028],[.018,.008,.024],[-.016,.014,.012]].map(([t,n,r])=>[t,e+n,r])).map(([e,n],r)=>[e,t&&r===5?cy:n]))}return{name:[`Ärtpuffra`,`Pickadoll`,`Pistol 3`,`Trisspuffran`][e-1],parts:p,glass:m}}function wy(e){let t=e===1?ty:ny,n=e===3?J:Sv,r=.088,i=.01,o=[-.62,-.7,-.8][e-1],s=.058,c=.016,l=e===1?4:5,u=e=>-.11399999999999999-.16000000000000003/l*e,d=[[ly([[.36,.064],[.13,.07],[.05,.075],[-.075,.075],[-.082,.058],[-.072,.042],[.07,.03],[.36,-.08]],.02,.006),t],[X(.038,.15,.012,0,-.008,.368),$v],...by(t),...xy(n),[Y(.05,-.07,.016,.016,r),q],[Y(-.07,o,i,i,r),q],[Y(o+.02,o-.004,.014,.014,r),n],[Y(o-.0045,o-.0055,.006,.006,r),Ev],[Y(-.278,-.29200000000000004,.019,.019,s),n],[X(.03,.052,.012,0,.075,-.30000000000000004),n],...vy(Array.from({length:l},(e,t)=>[0,s,u(t)]),Uv,.012),[py([[0,-.055,.29],[.004,-.13,.13],[.004,-.12,-.02],[0,.03,-.065]],.0045),ey]];if(e===1&&d.push([X(.004,.014,.01,0,.105,o+.03),q],[X(.018,.012,.008,0,.108,-.02),q]),e>=2){let t=.128,r=e===3?.014:.011,i=e===3?.06:.04,a=e===3?-.2:-.14;d.push([Y(i,a,r,r,t),q],[Y(a,a-.035,r,r+.008,t),n],[Y(i+.02,i,r+.005,r,t),n],...[i-.04,a+.04].map(e=>[X(.008,.026,.012,0,.108,e),Sv]),[X(.042,.02,.1,0,.078,.2),$v],...Array.from({length:l-1},(e,t)=>[Y(u(t+.5)+.002,u(t+.5)-.002,.018000000000000002,.018000000000000002,s),J]))}if(e===3){let e=-.31000000000000005;d.push([Y(o+.09,o+.05,.02,.02,r),Sv],[Y(o+.096,o+.09,.022,.022,r),J],[fy(.13999999999999999,.154,.008,.008,-.07,8),J],[X(.044,.036,.018,0,.058,-.087),iy],[gy(new w(.006,.05,5).translate(0,.025,0),new F(1,.5,.25),new F(.014,r,.03)),iy],...[-1,1].map(t=>[py([[t*.008,.046,e],[t*.06,-.07200000000000001,-.3400000000000001]],.005),q]),[X(.03,.012,.014,0,.042,e),J])}else d.push([gy(new a(.005,.005,.03,6).translate(0,.015,0),new F(1,.3,0),new F(.014,r,.03)),q]);return{name:[`Luftgevär`,`Rifle 2`,`Älgstudsare`][e-1],parts:d,glass:Y(-.09,-.28,c,c,s)}}function Ty(e,t=!1){let n=t?cy:zv,r=e===1?Sv:J,i=.078,o=.012,s=[-.34,-.38,-.42][e-1],c=.047,l=[-.2,-.3,-.34][e-1],u=e===1?3:4,d=u*.033+.01,f=.012,p=.044+.006,m=(e,t=0)=>[p,.08+t,.04-e],h=(e,t,n)=>new a(n,n,t,12).rotateX(-Math.PI/2).translate(...m(e)),g=e=>.026000000000000002+e*.033,_=f/2+d+.005,v=f/2+d/2,y=[[ly([[.072,.034],[.082,.078],[.064,.094],[-.08,.094],[-.1,.082],[-.1,.036]],.024,.007),n],...by(e===1?Bv:Tv),...xy(e===3?J:Sv),[Y(-.1,s,o,o,i),q],[Y(s+.03,s-.006,.019,.019,i),q],[Y(s-.0065,s-.0075,.009000000000000001,.009000000000000001,i),Ev],[X(.005,.012,.012,0,.09+.011,s+.01),Sv],[Y(-.1,l,.016,.016,c),Sv],[Y(l,l-.018,.018,.018,c),r],[X(.008,.04,.008,0,.125/2,l+.05),q],..._y([[0,.062,.084],[-.032,.054,.055],[-.032,.046,-.03],[-.03,.044,-.1],[-.014,c,-.13]],Vv,r,Gv*.85)],b=[[h(0,f,.024),Sv],[h(_,.012,.023),r],...vy(Array.from({length:u},(e,t)=>m(g(t))),t?Pv:Uv)],x=[h(v,d,.02)];e>=2&&b.push(...Array.from({length:u-1},(e,t)=>[h(g(t+.5),.004,.022),J]),[h(_+.02,.03,.004),Sv],[h(_+.038,.008,.01),J]),e===3&&b.push(...[-1,1].map(e=>[new ln(.004,.006,d).translate(...m(v,e*.023)),J]));for(let t of e===3?[1,-1]:[1]){let e=t===1?0:-2*p;y.push(...[.015,-.06].map(e=>[X(.02,.016,.014,t*.03,.08,e),q]),...b.map(([n,r])=>[t===1?n:n.clone().translate(e,0,0),r])),t===-1&&x.push(x[0].clone().translate(e,0,0))}if(e===2){let e=.111,t=.009;y.push([Y(-.075,-.19,t,t,e),q],[Y(-.19,-.21,t,.013999999999999999,e),J],[Y(-.075,-.06,t,.012,e),J],...[-.1,-.17].map(e=>[X(.006,.016,.01,0,.096,e),Sv]))}if(e===3){let e=.12,n=t?.019:.013,r=l+.04;y.push([Y(s+.07,s+.03,.022,.022,i),Sv],[Y(s+.076,s+.07,.024,.024,i),J],[Y(-.04,-.25,n,n,e),q],[Y(-.25,-.285,n,n+.008,e),J],[Y(-.04,-.018,n,n+.005,e),J],[fy(e+n-.002,e+n+.012,.008,.008,-.13,8),J],...[-.075,-.21].map(e=>[X(.008,.022,.012,0,.098,e),Sv]),...t?[[fy(e+n-.002,e+n+.09,.0025,.0015,-.2,6),J],[new In(.008,1).translate(0,e+n+.096,-.2),Pv],[X(.002,.02,.12,-.025,.06,-.01),iy]]:[],...[-1,1].map(e=>[py([[e*.008,.035,r],[e*.055,-.063,r-.03]],.004),q]),[X(.03,.012,.014,0,.033,r),J])}return{name:t?`Guldärtpuffran`:`Air pistol ${e}`,parts:y,glass:ut(x.map(e=>[e,Dv]))}}function Ey(e){let t=-.02,n=e===3?J:Sv,r=.028,i=.068,o=e===3?-.215:-.2,s=[.015,.012,.011][e-1],c=[[[0,0]],[[-.013,0],[.013,0]],[[0,.013],[-.012,-.008],[.012,-.008]]][e-1],l=[.013,.017,.021][e-1],u=[Cv,kv,Av][e-1],d=.106+l+.007,f=.045,p=[2,5,7][e-1],m=p*.033+.012,h=e===3?.07:0,g=e=>[0,-.1-m*e,f-h*e*e],_=new Vt([0,.25,.5,.75,1].map(e=>new F(...g(e)))),v=Math.atan2(2*h,m),y=[[ly([[.085,.036],[.091,.09],[.081,.1],[t,.1],[t,.036]],r,.006),Zv],[ly([[t,.036],[t,.1],[-.105,.1],[-.115,.09],[-.115,.036]],r,.006),Xv],[X(.06,.07,.007,0,.068,t),Qv],[X(.044,.14,.052,0,-.035,f),q],[X(.05,.07,.04,0,-.04,f),e===1?Bv:Tv],...xy(n),...c.flatMap(([e,t])=>[[Y(-.111,o,s,s,i+t).translate(e,0,0),q],[Y(o-5e-4,o-.0015,s-.004,s-.004,i+t).translate(e,0,0),Ev]]),[X(.016,.014,.024,.034,.082,-.03),n],[X(.006,.014,.008,0,.113,-.105),q],...Sy(.045,-.06,l,d,u,e===3?J:q),...[.02,-.045].map(e=>[X(.026,.014,.01,0,.11,e),Sv]),..._y([[0,d,.051],[.012,d+.004,.078],[.016,.09,.103],[0,.07,.093]],e===3?Iv:wv,n)],b;if(e===1){let e=.028;b=fy(-.181,-.10600000000000001,e,e,f),y.push([fy(-.10800000000000001,-.092,.031,.031,f),kv],...vy([-.128,-.158].map((e,t)=>[t?.006:-.005,e,f+(t?-.004:.004)])))}else b=new Or(_,16,.02,12),y.push([fy(-.112,-.096,.025,.025,f),n],[new a(.023,.023,.012,12).rotateX(v).translate(...g(1)),n],...vy(Array.from({length:p},(e,t)=>g((.026000000000000002+t*.033)/m))));return e===2&&y.push([X(.058,.03,.01,0,i,o+.016),n],[X(.012,.012,.03,0,d+l+.004,.06),Ov]),e===3&&y.push([Y(o+.022,o+.01,.03,.03,.069),J],[Y(-.109,-.121,.03,.03,.069),J],[fy(-.05,.036,.015,.013,-.09),Tv],[fy(-.058,-.05,.017,.017,-.09),J],..._y([[-.028,.08,0],[-.048,.09,-.04],[-.046,.094,-.1],[-.022,.086,-.14]],wv,J,Gv*.85)),{name:e===1?`Kpisten`:`Sprayer ${e}`,parts:y,glass:b}}function Dy(e){let t=e===1?oy:ay,n=.016,r=-.97,i=[[new a(.012,.012,.1,8).rotateZ(Math.PI/2),oy],[new kt(.05,.01,6,12,Math.PI).rotateX(-Math.PI/2),t],[Y(-.05,-.94,n,n,0,10),t],[Y(-.9099999999999999,r,.019,.022,0,10),e===1?sy:ay]];if(e===1)i.push([X(.2,.004,.26,0,0,-1.1),sy],[Y(-.42,-.48,.018000000000000002,.018000000000000002,0,10),Ov]);else{let t=[[-.1,r],[.1,r],[.1,-1.16],[0,-1.25],[-.1,-1.16]];if(i.push([yy(t,.005,.0025),sy],...[-1,1].map(e=>[X(.07,.012,.02,e*.062,.004,-.98),ay]),[new a(.045,.05,.002,9).translate(.02,.0035,-1.0899999999999999),Uv],[new a(.012,.014,.002,6).translate(-.04,.0035,-1.04),Uv]),e===3){let e=`#8a6a3a`;i.push(...[-1,1].map(e=>[py([[e*.1,5e-4,-1.16],[0,5e-4,-1.25]],.004),J]),[py([[.026,.006,-.3],[.026,.008,-.6],[.03,.012,-.78]],.005),e],...[-1,1].map(t=>[py([[.03,.012,-.78],[.03+t*.03,.03,-.9],[.03+t*.05,.05,-.97]],.004),e]),...[-.36,-.62].map(e=>[Y(e,e-.03,.028,.028,.004,10),Ov]))}}for(let[e]of i)e.rotateZ(Math.PI/2);return{name:`Shovel ${e}`,parts:i,glass:new At}}function Oy(){let e=.02,t=new F,n=[[new pt(.014),Qv]];for(let[r,i,o]of[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]){let s=new F(r,i,o).normalize();n.push([gy(new a(.0035,.009,.05,3,1,!0).translate(0,.05/2,0),s,t),Xv],[gy(new w(.0035,e,3,1,!0).translate(0,.07-e/2,0),s,t),Uv])}let r=new ze().setFromUnitVectors(new F(1,1,1).normalize(),my);return n.map(([e,t])=>[e.applyQuaternion(r).translate(0,.023333333333333334,0),t])}function ky(e){let t=[];for(let n=0;n<e;n++){let r=n*2.39996,i=e===1?0:.12+.07*Math.sqrt(n);t.push(...Oy().map(([t,n])=>[t.rotateY(r*1.7).translate(Math.cos(r)*i,-.12,Math.sin(r)*i-(e===1?0:.25)),n]))}return{name:e===1?`Fotangel`:`Fotanglar on the road`,parts:t,glass:new At}}function Ay(){let e=.072,t=.27,n=-.29,r=(r,i)=>py([[-r,e+i,n+(t-r)*.25],[-r*.5,e+i,-.385],[0,e+i,-.395],[r*.5,e+i,-.385],[r,e+i,n+(t-r)*.25]],.011).translate(0,-(e+i),0).scale(1,.4,1).translate(0,e+i,0),i=.04,a=.045;return{name:`Gamla Bettan`,parts:[[ly([[.3,.06],[.1,.066],[.05,e],[-.38,e],[-.39,.05],[-.1,.04],[.07,.028],[.3,-.07]],.022,.006),ry],...by(ry),...xy(J),[X(.012,.006,.38,0,.075,-.15),q],[X(.03,.02,.025,0,.08199999999999999,-.02),J],[r(t,.004),cy],[r(t*.62,-.006),cy],[X(.05,.03,.03,0,.06799999999999999,-.38),ay],...[-1,1].map(e=>[py([[e*t,.076,n],[e*.012,.08399999999999999,-.03]],.0025),ey]),[Y(-.035,-.33,.004,.004,.08199999999999999,6),iy],...vy([[0,.08199999999999999,-.345]]),[new kt(.026,.006,6,14).scale(1,.8,1).translate(0,.056,-.16),Cv],[X(.003,.034,.13,-.023,0,.19),iy],[new kt(.045,.007,6,16,Math.PI*1.5).rotateZ(Math.PI*.75).rotateX(Math.PI/2).translate(0,.06199999999999999,-.44999999999999996),ay],...[-.11,-.24].map(e=>[X(.03,.012,.014,.025,a,e),ay]),[Y(-.07,-.08,.019,.019,a).translate(i,0,0),J],[Y(-.27,-.28,.019,.019,a).translate(i,0,0),J],...vy([-.1,-.13].map(e=>[i,a,e]),Uv,.012),...[-.16,-.2].map(e=>[Y(e,-.26,.003,.003,.051,6).translate(i,0,0),iy])],glass:Y(-.08,-.27,.016,.016,a).translate(i,0,0)}}var jy=`#ff5fd2`,My=`#1d1f22`,Ny=y,Py=`#a9adb0`,Fy=`#cfd2cc`,Iy=`#d42a1e`,Ly=`#ff6a2a`,Ry=`#c9d0d6`,zy=`#111214`,By=`#d9541a`,Vy=`#e6a419`,Hy=`#555b63`;function Uy(e,t,n=.002){let r=new Pt;r.moveTo(-e[0][0],e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(-t,n);let i=t<0?-n:0;return new ft(r,{depth:n,bevelEnabled:!1}).rotateY(Math.PI/2).translate(t+i,0,0)}function Wy(e,t,n,r){let i=(e,t)=>[[r+e/2,n+t],[r-e/2,n+t],[r,n+t+e*.866]],a=t<0?-.001:.001;return[[Uy(i(e,0),t),Iy],[Uy(i(e*.55,e*.13),t+a),Ly]]}var Gy=(e,t,n,r)=>[[new kt(e,e*.12,6,20).translate(t,n,r),My],[Y(r,r+e*.5,e,e*.3,n,16).translate(t,0,0),Hy],[new dr(e*.3,10,6).scale(1,1,.5).translate(t,n,r-e*.05),My]];function Ky(e){let t=[...by(My),...xy(Sv)],n;if(e===1){let e=.07,r=.026,i=.196;n=new nn([[.009,.10200000000000001],[.022,.116],[.022,i],[0,i]].map(([e,t])=>new vn(e,t)),12).translate(0,0,0),t.push([Y(.085,-.25,r,r,e),Fy],[Y(.095,.08,.028999999999999998,.028999999999999998,e),Fy],[fy(.092,.10400000000000001,.012,.012,0),kv],...vy([.132,.156,.178].map((e,t)=>[t===1?.004:-.003,e,0]),jy),[X(.07,.064,.085,0,e,-.29),My],...Gy(.024,0,e,-.3335),[X(.074,.068,.018,0,e,-.262),Py],[Y(-.13,-.155,.027999999999999997,.027999999999999997,e),Py],[X(.072,.004,.06,0,.036000000000000004,-.29),Ny],...Wy(.05,.036,.04800000000000001,-.29))}else{let e=.15,r=.075,i=-.231,a=.15,o=-.15/2-.022;n=Y(-.08,-.22,.018,.018,.045).translate(o,0,0),t.push([X(.05,.05,.1,0,.06,-.02),My],[X(.15,e,.16,0,r,-.30000000000000004/2),Hv],...Gy(.06,0,r,i),...[-1,1].flatMap(t=>[[X(.154,.006,.006,0,r+t*.077,i),Ny],[X(.006,e,.006,t*.077,r,i),Ny]]),[py([[0,a,-.1],[0,.185,-.30000000000000004/2],[0,a,-.2]],.008),My],...[-.1,-.2].map(e=>[X(.03,.01,.016,-.085,.045,e),q]),...vy(Array.from({length:4},(e,t)=>[o,.045,-.1-t*.031]),jy,.014),...Wy(.08,.076,.024999999999999994,-.30000000000000004/2))}return{name:`Dunken ${e}`,parts:t,glass:n}}function qy(){let e=`#1b1b1b`,t=-.1025,n=.235;return{name:`Dunken 3 (Basbazookan)`,parts:[[X(.045,.15,.045,0,0,0),Ny],[X(.06,.05,.045,0,.045,-.045),e],[X(.03,.03,.02,0,.045,-.0775),Sv],[X(.32,.32,.46,.03,n,.14),`#55585e`],[X(.28,.04,.025,.03,.355,t),e],[X(.28,.04,.025,.03,.11499999999999999,t),e],[X(.04,.2,.025,-.09,n,t),e],[X(.04,.2,.025,.15,n,t),e],[X(.2,.2,.01,.03,n,-.095),Hy],[X(.1,.1,.035,.03,n,-.1075),Ny],[X(.33,.33,.05,.03,n,0),Py],[X(.01,.08,.26,.195,.265,.21),jv],[X(.01,.03,.16,.2,.265,.22),Ny],...[.3,.05].map(e=>[X(.03,.01,.016,-.162,.13499999999999998,e),q]),...vy(Array.from({length:6},(e,t)=>[-.16999999999999998,.13499999999999998,.32-t*.031]),jy,.014),...Wy(.1,.18,.10499999999999998,.06)],glass:Y(.34,.14,.018,.018,.13499999999999998).translate(-.16999999999999998,0,0)}}function Jy(){let e=-.2,t=-.03,n=e=>{let t=(e,t)=>[[-.18000000000000002,t],[-.18000000000000002,t+.04*e],[-.08,t+.042*e],[-.04,t+.028*e],[-.01,t+.036*e],[.02,t+.02*e],[.05,t+.022*e],[.02,t+.008*e],[-.03,t+.006*e]];return[[Uy(t(1,.045),e),By],[Uy(t(.55,.052),e+(e<0?-.001:.001)),Vy]]};return{name:`Kassettbandaren`,parts:[[ly([[.085,.03],[.09,.1],[.04,.11],[-.19,.1],[e,.085],[e,.035]],.034,.006),zy],...by(iy),...xy(Ry),...n(.034),...n(-.034),[X(.07,.034,.008,0,.058,-.20400000000000001),Ry],...[-.012,0,.012].map(e=>[X(.004,.024,.004,e,.058,-.20900000000000002),zy]),...[-1,1].flatMap(e=>[[Y(-.198,-.20800000000000002,.014,.014,.09).translate(e*.022,0,0),Ry],[Y(-.20800000000000002,-.21000000000000002,.01,.01,.09).translate(e*.022,0,0),Nv],[Y(-.18000000000000002,-.27,.011,.013,.018).translate(e*.02,0,0),Ry],[Y(-.2705,-.2715,.008,.008,.018).translate(e*.02,0,0),Ev]]),[X(.08,.012,.014,0,.034,-.20600000000000002),Ry],[X(.03,.018,.06,0,.115,-.12),Ry],[X(.024,.012,.002,0,.116,-.151),zy],[X(.02,.012,.11,0,.112,t),Ry],[X(.013,.018,.1,0,.16899999999999998,t),iy],...[-.025,.025].map(e=>[new a(.011,.011,.014,10).rotateZ(Math.PI/2).translate(0,.149,t+e),jv]),...vy([-.04,-.012,.012,.04].map(e=>[0,.12499999999999999,t+e]),jy,.005),[py([[-.036,.09,.06],[-.046,.05,.068],[-.048,.02,.064]],.0012),jv],[new ln(.022,.022,.022).rotateY(.5).rotateX(.3).translate(-.05,.004,.072),jv],[new ln(.022,.022,.022).rotateY(-.3).rotateZ(.4).translate(-.044,-.02,.054),jy],[py([[.016,.12,-.12],[.03,.11,-.12],[.04,.09,-.12]],.001),jv],[Uy([[-.12,.09],[-.105,.07],[-.11,.07],[-.1,.05],[-.106,.05],[-.1,.035],[-.14,.035],[-.134,.05],[-.14,.05],[-.13,.07],[-.135,.07]],.04,.003),Fv]],glass:X(.012,.064,.1,0,.145,t)}}function Yy(){let e=.09,t=-.07,n=.15,r=.035,i=.045;return{name:`Ljuva åren`,parts:[[X(.11,.12,.14,0,e,t),cy],...by(Tv),...xy(J),[new kt(.05500000000000001,.005,6,20,Math.PI).translate(0,n,t),Ry],[new kt(.017000000000000005,.004,6,20,Math.PI).translate(0,n,t),Ry],...[.06,.075,.09,.105].map(e=>[X(.08,.005,.004,0,e,-.14200000000000002),Ry]),[Y(-.14,-.24,.014,.014,i),Ry],[Y(-.24,-.29,.014,.04,i,16),J],[Y(-.2905,-.2915,.034,.034,i,16),Ev],[new a(.052,.052,.004,24).rotateZ(Math.PI/2).translate(.058,e,t),Mv],[new a(.016,.016,.0045,12).rotateZ(Math.PI/2).translate(.059,e,t),kv],[X(.002,.024,.11,-.056,.06,t),iy],...vy(Array.from({length:9},(e,i)=>{let a=Math.PI*(i+.5)/9;return[Math.cos(a)*r,n+Math.sin(a)*r,t]}),jy,.012)],glass:new kt(r,.017,10,24,Math.PI).translate(0,n,t)}}var Xy=`#f2f0ea`,Zy=`#b5562a`,Qy=`#7d6a86`,$y=`#8c8f8a`,eb=`#4b5134`,tb=[Xy,Zy,Qy,Ny],nb={Y:.09,BARREL_R:.02,BUNDLE_R:.06,REAR_Z:-.38,MUZZLE_Z:-1.02};function rb(e,t,n){let r=e=>{let t=e/6*Math.PI*2;return[Math.cos(t)*nb.BUNDLE_R,Math.sin(t)*nb.BUNDLE_R]};return[...Array.from({length:6},(i,a)=>{let[o,s]=r(a);return[[Y(e,t,nb.BARREL_R,nb.BARREL_R,n).translate(o,s,0),q],[Y(t,t-.004,nb.BARREL_R*.6,nb.BARREL_R*.6,n).translate(o,s,0),Ev]]}).flat(),[Y(e,t+.02,.012,.012,n),ay]]}function ib(){let{Y:e,REAR_Z:t,MUZZLE_Z:n}=nb,r=(t,n,r)=>[Y(t,t-.03,n,n,e),r];return{name:`Minigun`,parts:[[X(.13,.14,.3,0,e,-.05),ay],[X(.134,.06,.09,0,e+.025,.03),Zv],[X(.136,.022,.05,0,e-.045,-.13),Xv],[X(.06,.012,.08,0,e+.08,-.3),Xv],...by(wv),...xy(q),[Y(-.2,t,.08,.08,e),ay],[Y(-.25,-.28,.083,.083,e),Zv],...rb(t,n,e),r(-.66,.085,ay),[Y(-.8,-.85,.083,.083,e),$y],r(n+.04,.086,ay),[fy(e+.07,e+.16,.01,.01,.02),q],[fy(e+.07,e+.16,.01,.01,-.26),q],[Y(.04,-.28,.012,.012,e+.16),q],[Y(-.04,-.2,.017,.017,e+.16),$y],[X(.04,.03,.05,0,e-.085,-.3),ay],[fy(e-.21,e-.09,.017,.017,-.3),wv],[X(.09,.1,.14,-.13,e-.08,-.08),eb],[new ln(.006,.08,.14).rotateZ(.6).translate(-.195,e,-.08),eb],...vy([[-.14,e-.022,-.08],[-.11,e-.018,-.05],[-.12,e-.02,-.11],[-.15,e-.016,-.03]],Uv),..._y([[-.13,e-.03,-.14],[-.14,e+.06,-.21],[-.066,e+.05,-.19]],wv,q,.02)],glass:new At}}var ab=`#c9ccc8`,ob=`#ece3cc`,sb={Y:.045,CYLINDER_R:.028,CYLINDER_Z:[-.012,-.072],MUZZLE_Z:-.34};function cb(){let{Y:e,CYLINDER_R:t,MUZZLE_Z:n}=sb,[r,i]=sb.CYLINDER_Z,a=Array.from({length:6},(n,r)=>{let a=r/6*Math.PI*2+Math.PI/6;return[new In(.007,0).translate(Math.cos(a)*t*.62,e+Math.sin(a)*t*.62,i-.002),tb[r%tb.length]]});return{name:`Rock-Rullen`,parts:[[X(.03,.07,.11,0,e-.005,-.04),zy],[X(.016,.012,.13,0,e+.035,-.08),zy],[Y(r,i,t,t,e),ab],...[r,i+.006].map(n=>[Y(n,n-.006,t+.002,t+.002,e),cy]),...a,[Y(-.075,n,.011,.011,e),ab],[Y(-.08,n+.09,.005,.005,e-.017),ab],[Y(n+.02,n,.0135,.0135,e),cy],[Y(n-.001,n-.003,.006,.006,e),Ev],[X(.003,.012,.016,0,e+.016,n+.012),ab],[new ln(.01,.034,.012).rotateX(.5).translate(0,e+.04,.022),zy],[ly([[-.002,.02],[.03,.03],[.06,.005],[.078,-.05],[.072,-.095],[.045,-.1],[.032,-.06],[.012,-.02]],.015,.004),ab],[ly([[.022,.012],[.05,0],[.064,-.05],[.058,-.086],[.045,-.088],[.035,-.055],[.018,-.018]],.0175,.003),ob],[X(.036,.016,.014,0,-.04,.048),Zy],...xy(ab),[new kt(.008,.002,6,12).rotateY(Math.PI/2).translate(0,-.106,.058),ab],[new w(.012,.06,8).rotateX(Math.PI).translate(0,-.143,.058),Zy],[new w(.005,.014,8).rotateX(Math.PI).translate(0,-.179,.058),Xy]],glass:new At}}var lb=()=>new At,ub=`#16181b`;function db(e,t,n,r){let i=t.clone().sub(e);return gy(new ln(n,i.length(),r),i,e.clone().add(t).multiplyScalar(.5))}function fb(){return{name:`Däckjärnet`,parts:[[Y(.07,-.55,.016,.016,0),q],[X(.026,.006,.05,0,0,.09),q],[fy(-.075,.012,.018,.018,-.56),q],[fy(-.08,-.07,.012,.012,-.56),Ev]],glass:lb()}}function pb(){let e=-.32;return{name:`Hjulkorset`,parts:[[Y(.05,-.62,.012,.012,0),zy],[new a(.012,.012,.6,12).rotateZ(Math.PI/2).translate(0,0,e),zy],[Y(.06,-.08,.017,.017,0),ub],[Y(-.62,-.665,.02,.018,0),Ry],...[-1,1].map(t=>[new a(.019,.02,.045,12).rotateZ(Math.PI/2).translate(t*.32,0,e),Ry]),[X(.032,.032,.032,0,0,e),Ry],[Y(-.52,-.62,.0135,.0135,0),Zy],...[-1,1].map(t=>[new a(.0135,.0135,.1,12).rotateZ(Math.PI/2).translate(t*.25,0,e),Zy]),[fy(-.05,-.012,.002,.002,-.29000000000000004),wv],[X(.06,.06,.06,0,-.08,-.29000000000000004),Xy],...[-.015,.015].map(e=>[X(.012,.012,.002,e,-.08,-.259),zy])],glass:lb()}}function mb(){let e=new F(0,0,-.42),t=new F(0,0,-.72),n=new F(0,.1,-.57),r=new F(0,-.1,-.57);return{name:`Domkraften`,parts:[[Y(.05,-.07,.016,.016,0),ub],[Y(-.07,e.z,.008,.008,0),q],[Y(e.z,t.z-.02,.011,.011,0),J],...[-.47,-.52,-.62,-.67].map(e=>[Y(e,e-.006,.015,.015,0),J]),...[[e,n],[n,t],[e,r],[r,t]].map(([e,t])=>[db(e,t,.036,.012),ay]),...[e,t].map(e=>[new a(.014,.014,.05,10).rotateZ(Math.PI/2).translate(e.x,e.y,e.z),J]),[X(.07,.016,.1,0,n.y+.012,n.z),zy],[X(.09,.014,.24,0,r.y-.012,r.z),zy],[X(.03,.004,.12,0,r.y-.003,r.z),Zy]],glass:lb()}}function hb(){return{name:`Kammen`,parts:[[X(.01,.026,.42,0,.012,-.12),Ry],...Array.from({length:16},(e,t)=>[X(.008,.034,.006,0,-.018,-.09+-.23*t/15),Ry]),[X(.012,.03,.1,0,.012,.04),zy]],glass:lb()}}var gb={1:()=>Cy(1),2:()=>Cy(2),3:()=>Cy(3),4:()=>Cy(4),r1:()=>wy(1),r2:()=>wy(2),r3:()=>wy(3),gp:()=>Ty(3,!0),g:Ay,s1:()=>Ey(1),s2:()=>Ey(2),s3:()=>Ey(3),m1:()=>Dy(1),m2:()=>Dy(2),m3:()=>Dy(3),d1:()=>Ky(1),d2:()=>Ky(2),d3:qy,k:Jy,j:Yy,mg:ib,rr:cb,tj:fb,hk:pb,dk:mb,km:hb,f1:()=>ky(1),f7:()=>ky(7)},_b=new ke({color:new g(Dv).convertSRGBToLinear(),transparent:!0,opacity:Kv,depthWrite:!1});function vb(e){return yb((Object.hasOwn(gb,e)?gb[e]:gb[1])())}function yb(e){let n=new t,r=new R(ut(e.parts),j);return r.castShadow=!0,n.add(r),e.glass.getAttribute(`position`)?.count&&n.add(new R(e.glass,_b)),{name:e.name,model:n}}var bb=`#806a55`,xb=`#574a40`,Sb=`#c8bfae`,Cb=`#c9b48e`,wb=[[.75,.85,1.9,0,1.45,-.15,bb],[.7,.3,.7,0,1.95,.45,xb],[.5,.55,.5,0,1.85,.95,xb],[.38,.4,.55,0,1.8,1.38,bb],[.34,.34,.32,0,1.72,1.75,xb],[.12,.28,.12,0,1.45,1.25,xb],...ce([.08,.18,.06,.2,2.08,1.2,bb]),...ce([.35,.07,.08,.3,2.12,1.2,Cb]),...ce([.22,.13,.1,.3,2,1.06,xb]),[.4,.14,.42,.62,2.21,1.15,Cb],[.08,.14,.08,.82,2.33,1.3,Cb],[.08,.14,.08,.82,2.33,1.12,Cb],[.08,.14,.08,.78,2.33,.96,Cb],[.34,.12,.36,-.59,2.2,1.17,Cb],[.08,.12,.08,-.76,2.3,1.28,Cb],[.08,.12,.08,-.76,2.3,1.08,Cb],...ce([.2,.5,.24,.24,.85,.5,bb]),...ce([.2,.5,.24,.24,.85,-.8,bb]),...ce([.14,.62,.16,.24,.31,.5,Sb]),...ce([.14,.62,.16,.24,.31,-.8,Sb]),...ce([.17,.1,.21,.24,.05,.52,xb]),...ce([.17,.1,.21,.24,.05,-.78,xb]),[.12,.16,.06,0,1.72,-1.13,xb]],Tb=.375,Eb=wb.map(([e,t,n,r,i,a,o])=>[e,t,n,r,i,a-Tb,o]);Math.max(...Eb.map(([,,e,,,t])=>Math.abs(t)+e/2));var Db=e=>[e,[e[0],e[1],e[2],-e[3],e[4],e[5],e[6]]],Ob={SKATA:`skata`,GRASAND:`grasand`,TRANA:`trana`,HAVSORN:`havsorn`,ALG:`alg`,HOFMASTAREN:`hofmastaren`},kb=`#33373f`,Ab=`#9a9c98`,jb=`#2b2f36`,Mb=`#3a3d44`,Nb={[Ob.HOFMASTAREN]:{name:`Hofmästaren`,scale:1.1,parts:[[.13,.16,.13,0,.14,0,Ab],[.09,.1,.012,0,.17,.071,ar],[.075,.028,.014,0,.222,.083,en],[.024,.032,.014,0,.222,.085,`#b85a22`],[.09,.06,.09,0,.245,.015,kb],[.1,.1,.11,0,.32,.025,kb],[.04,.032,.06,0,.33,.105,jb],[.022,.02,.04,0,.338,.15,jb],...Db([.025,.15,.16,.0775,.165,-.025,kb]),...Db([.03,.12,.03,.025,.075,-.085,kb]),...Db([.02,.06,.02,.03,.03,.005,Mb]),...Db([.035,.012,.06,.03,.006,.02,Mb])]},[Ob.SKATA]:{name:`Skata`,scale:1.5,parts:[[.16,.15,.26,0,.19,0,`#33373f`],[.17,.1,.18,0,.145,.03,`#eeeae0`],...Db([.02,.06,.14,.106,.22,-.01,`#eeeae0`]),...Db([.025,.1,.22,.09,.2,-.05,`#34415a`]),[.11,.11,.11,0,.3,.14,`#33373f`],[.03,.03,.07,0,.29,.225,`#2b2f36`],[.045,.006,.045,0,.285,.265,`#b8bcc0`],[.05,.025,.36,0,.23,-.3,`#2f4a52`],[.075,.025,.1,0,.24,-.45,`#2f4a52`],...Db([.02,.12,.02,.04,.06,0,`#33373f`])]},[Ob.GRASAND]:{name:`Gräsand`,scale:1.4,parts:[[.26,.2,.5,0,.04,0,`#a7a59c`],[.24,.16,.12,0,.08,.22,`#8a6a50`],[.2,.12,.12,0,.09,-.23,`#33373f`],[.16,.04,.08,0,.12,-.3,`#e8e4da`],[.03,.06,.03,0,.18,-.25,`#33373f`],[.03,.03,.06,0,.22,-.22,`#33373f`],...Db([.03,.1,.3,.13,.1,-.03,`#8f8a82`]),[.12,.025,.12,0,.2,.22,`#eeeae0`],[.1,.08,.1,0,.25,.23,`#2c5e45`],[.12,.12,.16,0,.33,.25,`#2c5e45`],[.07,.03,.1,0,.31,.37,`#d9b84a`]]},[Ob.TRANA]:{name:`Trana`,scale:1.3,parts:[...Db([.03,.78,.03,.06,.39,0,`#3a3d44`]),...Db([.05,.02,.12,.06,.01,.04,`#3a3d44`]),[.3,.3,.6,0,.92,-.02,`#9aa0a6`],...Db([.04,.24,.5,.16,.95,-.04,`#8f949a`]),[.32,.2,.26,0,.86,-.34,`#5d6268`],[.09,.3,.1,0,1.18,.24,`#9aa0a6`],[.08,.26,.08,0,1.45,.27,`#33373f`],...Db([.02,.22,.05,.045,1.46,.27,`#eeeae0`]),[.09,.09,.13,0,1.62,.3,`#33373f`],[.03,.03,.14,0,1.61,.43,`#6a6e72`]]},[Ob.HAVSORN]:{name:`Havsörn`,scale:1.4,lift:2.2,parts:[[.3,.26,.8,0,0,0,`#5b4636`],[.2,.2,.24,0,.04,.48,`#c9b99a`],[.08,.1,.14,0,0,.64,`#d6b545`],[.34,.05,.3,0,0,-.52,`#ece8e0`],...Db([.9,.06,.62,.6,.04,.02,`#5b4636`]),...Db([.5,.05,.5,1.3,.06,0,`#4a392c`]),...Db([.18,.03,.08,1.64,.07,.16,`#3a2e26`]),...Db([.18,.03,.08,1.64,.07,.04,`#3a2e26`]),...Db([.18,.03,.08,1.64,.07,-.08,`#3a2e26`]),...Db([.08,.06,.1,.08,-.15,-.25,`#d6b545`])]},[Ob.ALG]:{name:`Älg`,scale:1,parts:Eb}},Pb=Object.keys(Nb),Fb=e=>Nb[e].name;function Ib(e){let n=Nb[e],r=new t,i=new R(c(n.parts),j);return i.scale.setScalar(n.scale),i.position.y=n.lift??0,r.add(i),r}var Z={NOTES:`notes`,BASS:`bass`,DUNK:`dunk`,BURP:`burp`,FART:`fart`,HORN:`horn`,SING:`sing`},Lb={SOFT:`soft`,COMIC:`comic`,INKED:`inked`},Rb={[Lb.SOFT]:`See-through boxes`,[Lb.COMIC]:`Comic stickers`,[Lb.INKED]:`Inked boxes`},zb={[Nn.EPA_SHORT]:[{kind:Z.NOTES,at:[-.235,1.3,.2]}],[Nn.EPA_KID]:[{kind:Z.BASS,at:[-.33,1.05,.3],armed:!0}],[Nn.EPA]:[{kind:Z.DUNK,at:[-.27,.895,.29],armed:!0}],[Nn.RAGGARE]:[{kind:Z.BURP,at:[.03,1.64,.16]}],[Nn.RAGGARE_CONNY]:[{kind:Z.FART,at:[0,.82,-.2]}],[Nn.RAGGARE_FUSION]:[{kind:Z.HORN,at:[-.45,2.33,.24]}],[Nn.RAGGARE_LEGEND]:[{kind:Z.SING,at:[-.32,1.75,.42],unarmed:!0},{kind:Z.SING,at:[.3,.945,.49],armed:!0}]},Bb=[y,`#f4f1ea`],Vb=[`#f2f0ea`,`#b5562a`,`#7d6a86`,y],Hb=e=>e===Z.NOTES||e===Z.SING,Ub=y,Wb={[Z.BURP]:`#b9b27a`,[Z.FART]:`#a39463`,[Z.HORN]:`#c4bb83`},Gb={[Z.BASS]:Ub,[Z.DUNK]:Ub,[Z.BURP]:`#b5562a`,[Z.FART]:`#b5562a`,[Z.HORN]:`#b5562a`,[Z.SING]:`#b5562a`},Kb={[Z.BASS]:[`DUNK!`,`BOM!`,`WUMM!`],[Z.DUNK]:[`DUNKA!`,`BOM BOM!`,`DUNK!`,`WUMM!`],[Z.BURP]:[`RAAAP!`,`BÖÖRP!`,`RAP!`],[Z.FART]:[`PRUTT!`,`PRRRT!`,`PFFT!`],[Z.HORN]:[`TUUUT!`,`HONK!`,`TUUT-TUT!`],[Z.SING]:[`WOP-BOP!`,`JA MÄN!`,`ROCK!`]},qb=1.8,Jb=e=>e===Z.BASS||e===Z.DUNK,Yb=e=>e===Z.BURP||e===Z.FART||e===Z.HORN,Xb={PERIOD_S:4.2,LIFE_S:1.8,PIECES:6,SPREAD_S:.5},Zb={[Z.NOTES]:{PERIOD_S:2.4,LIFE_S:2.2,PIECES:5,SPREAD_S:2.4},[Z.BASS]:{PERIOD_S:2.6,LIFE_S:.9,PIECES:3,SPREAD_S:.3},[Z.DUNK]:{PERIOD_S:2.2,LIFE_S:.6,PIECES:4,SPREAD_S:1.2},[Z.BURP]:Xb,[Z.FART]:{...Xb,PERIOD_S:10,LIFE_S:2.2,PIECES:7,SPREAD_S:.7},[Z.HORN]:{...Xb,PERIOD_S:3.4,LIFE_S:1.4},[Z.SING]:{PERIOD_S:2.8,LIFE_S:.9,PIECES:8,SPREAD_S:.5}},Qb={[Z.FART]:2.1},$b=.9,ex=[[.07,.05,.025,0,0,0,`#000`],[.016,.15,.016,.03,.075,0,`#000`],[.05,.016,.016,.05,.14,0,`#000`]],tx=(e,t)=>[[e,t,t,0,e/2,0,Ub],[e,t,t,0,-e/2,0,Ub],[t,e,t,e/2,0,0,Ub],[t,e,t,-e/2,0,0,Ub]],nx=(e,t)=>e.map(e=>[...e.slice(0,6),t]),rx=e=>e===Z.SING?Vb:Bb,ix=(e,t)=>Hb(e)?nx(ex,rx(e)[t%rx(e).length]):Jb(e)?tx(.3,.025):[[.08,.08,.08,0,0,0,Wb[e]]],ax=new Map;function ox(e,t,n){let r=ix(e,t),i=JSON.stringify(r),a=ax.get(i)??c(r);ax.set(i,a);let o=new R(a,n?j:new ke({vertexColors:!0,transparent:!0,depthWrite:!1}));return o.castShadow=n,o.receiveShadow=!0,o.userData.shared=!0,o.userData.owned=n?[]:[o.material],o}var sx=`#d42a1e`,cx=`#ff6a2a`;function lx(e,t,n){let r=e=>[0,1,2].map(t=>{let n=Math.PI/2+t/3*Math.PI*2;return new vn(Math.cos(n)*e,Math.sin(n)*e)}),i=new Pt(r(e));return i.holes.push(new be(r(t).reverse())),new ft(i,{depth:n,bevelEnabled:!1}).translate(0,0,-n/2)}var ux=null;function dx(e){ux??=ut([[lx(.5,.38,.06),sx],[lx(.38,.29,.05),cx]]);let t=new R(ux,j);return t.userData.sizeM=e,t.userData.shared=!0,t.userData.owned=[],t}var fx=[`#b5562a`,`#f2f0ea`,`#ffffff`,`#b5562a`],px=[y,y,`#ffffff`,y,y],mx={[Z.DUNK]:{COLOURS:px,DIR:[0,.05,1],COUNT:7,SPREAD_RAD:.28,LENGTH_M:1.4,WIDTH_M:.05,LIFE_S:.28,BEATS_S:[0,.3,.6,.9]},[Z.BASS]:{COLOURS:px,DIR:[0,0,1],COUNT:10,SPREAD_RAD:.32,LENGTH_M:1.6,WIDTH_M:.05,LIFE_S:.35},[Z.BURP]:{COLOURS:fx,DIR:[0,.25,1],COUNT:8,SPREAD_RAD:.4,LENGTH_M:.9,WIDTH_M:.04,LIFE_S:.5},[Z.FART]:{COLOURS:fx,DIR:[0,-.2,-1],COUNT:7,SPREAD_RAD:.45,LENGTH_M:.8,WIDTH_M:.045,LIFE_S:.55},[Z.SING]:{COLOURS:[`#f2f0ea`,`#b5562a`,`#ffffff`,`#7d6a86`,y],DIR:[0,.05,1],COUNT:8,SPREAD_RAD:.35,LENGTH_M:1.4,WIDTH_M:.045,LIFE_S:.35,BEATS_S:[0,.25]},[Z.HORN]:{COLOURS:fx,DIR:[0,.1,1],COUNT:10,SPREAD_RAD:.3,LENGTH_M:1.3,WIDTH_M:.045,LIFE_S:.45}},hx=(e,t)=>Hb(e)?ox(e,t,!0):Jb(e)?dx(.34):nv(Y_(Wb[e]),.16),gx=`#7d8a2e`,_x=`#5f5a22`,vx={RANGE_M:4,HALF_ANGLE_RAD:Math.PI/6,WIND_UP_S:.8,GROW_S:.15,GONE_S:.4},yx={RADIUS_M:1.25,HEIGHT_M:1.2,BEHIND_M:.6,HOLD_S:8,THIN_S:2,END_SCALE:.6,FLIES:2},bx=(e,t)=>new Tn({color:H(e),transparent:!0,opacity:t,depthWrite:!1,side:2});function xx(e){let{RANGE_M:t,HALF_ANGLE_RAD:n}=vx,r=bx(gx,.25),i=new R(new wr(t,16,Math.PI/2-n,n*2).rotateX(Math.PI/2),r),a=bx(gx,.4),o=new R(new w(t*Math.tan(n),t,20,1,!0).rotateX(-Math.PI/2).translate(0,0,t/2).scale(1,.5,1),a);return i.position.y=.02-e[1],{parts:[i,o],tick:(e,t)=>{let n=e>t-vx.WIND_UP_S,s=e<vx.GONE_S;if(i.visible=n||s,r.opacity=n?.25*((e-(t-vx.WIND_UP_S))/vx.WIND_UP_S):.3,o.visible=s,!s)return;let c=rv(Math.min(1,e/vx.GROW_S));o.scale.set(c,c,c),a.opacity=.4*Math.min(1,(vx.GONE_S-e)/.15)}}}function Sx(e){let{RADIUS_M:n,HEIGHT_M:r,HOLD_S:i,THIN_S:a,END_SCALE:o}=yx,s=new t,l=bx(gx,.28),u=new R(new dr(n,20,8,0,Math.PI*2,0,Math.PI/2).scale(1,r/n,1),l),d=new R(new xt(n-.08,n+.04,40).rotateX(-Math.PI/2).translate(0,.015,0),new ke({color:H(_x)})),f=[0,1,2,3].map(()=>nv(Y_(Wb[Z.FART]),.35)),p=Array.from({length:yx.FLIES},()=>new R(c([[.03,.02,.04,0,0,0,`#151515`]]),j));return s.position.set(0,-e[1],-yx.BEHIND_M),s.add(u,d,...f,...p),{parts:[s],tick:(e,t,c)=>{if(s.visible=e<i,!s.visible)return;let m=Math.max(0,(e-(i-a))/a),h=Math.min(1,e/.3)*(1-m*(1-o));u.scale.setScalar(h),d.scale.setScalar(h),l.opacity=.28*(1-m*.6);for(let t=0;t<f.length;t++){let r=e*.35+t/f.length*Math.PI*2;f[t].position.set(Math.cos(r)*n*h,.18+Math.sin(e*2+t)*.04,Math.sin(r)*n*h)}for(let e=0;e<p.length;e++){let t=c*(5+e)+e*Math.PI;p[e].position.set(Math.cos(t)*.35,r*h+.25+Math.sin(c*13+e)*.05,Math.sin(t*1.3)*.3)}}}}function Cx({kind:e,at:n},r){let i=new t,a=Zb[e],o=r===Lb.COMIC,s=r!==Lb.SOFT,c=s,l=[];i.position.set(...n);for(let t=0;t<a.PIECES;t++){let n=o?hx(e,t):ox(e,t,r!==Lb.SOFT);l.push(n),i.add(n)}let u=c?(Kb[e]??[]).map(t=>nv(X_(t,Gb[e]??Ub),.5)):[],d=c?mx[e]:void 0,f=d?tv(d):null;for(let e of u)e.renderOrder=2;i.add(B_(z_.WORDS,u),B_(z_.RAYS,f?f.list.map(e=>e.mesh):[]));let p=e===Z.BURP?xx(n):e===Z.FART?Sx(n):null;p&&i.add(...p.parts);let m=-1,h=e===Z.FART?-1:1,g=(t,n,r,i)=>{let c=Math.min(1,r/.12),l=Math.min(1,(1-r)/.4),u=n%2?1:-1,d=s?cv(i,n):0,f=1;if(e===Z.SING){let e=(n/(a.PIECES-1)-.5)*1.1;t.position.set(Math.sin(e)*rv(r)*.9,Math.sin(r*7+n)*.06+rv(r)*.15,rv(r)*2.2),t.rotation.set(0,e,r*6*(n%2?1:-1)+d*sv),f=1.3}else if(e===Z.NOTES)t.position.set(Math.sin(r*6+n)*.12,rv(r)*.8,rv(r)*.35),t.rotation.z=Math.sin(r*5+n)*.4+d*sv*2,f=s?1:.4+.6*c;else if(Jb(e))t.position.set(0,0,rv(r)*1.4),t.rotation.set(Math.sin(r*4+n)*.35,Math.sin(r*3+n*2)*.45,d*sv),f=.8+rv(r)*1.8;else{let i=(n/a.PIECES-.5)*.3,s=e===Z.FART?r*.1-r*r*.05:r*.35;t.position.set(i+u*r*.12,s,h*rv(r)*.55),o||t.rotation.set(r*2+n,r*1.5+n*.7,d*sv),f=.6+rv(r)*qb}let p=(t.userData.sizeM??1)*f*(s?iv(r)*(1+d*ov*2):1);t.scale.set(p,p,p),s||(t.material.opacity=c*l*(Yb(e)?.85:1))};return i.userData.tick=t=>{let n=(t+(Qb[e]??0))%a.PERIOD_S,r=Math.floor((t+(Qb[e]??0))/a.PERIOD_S);r!==m&&f&&f.roll((r+1)*7919+e.length*31),m=r,p?.tick(n,a.PERIOD_S,t);let i=u.length?u[V_(r,u.length)]:null;for(let e of u)e.visible=!1;for(let r=0;r<l.length;r++){let i=l[r],o=(n-r/a.PIECES*a.SPREAD_S)/a.LIFE_S,s=e===Z.NOTES?(o%1+1)%1:o;i.visible=s>=0&&s<=1,i.visible&&g(i,r,s,t)}if(i){let r=n/$b,a=i.userData.sizeM*iv(Math.min(r,1))*(1+cv(t,7)*ov);i.visible=r<=1,i.scale.set(a,a*.75,1),i.position.set(e===Z.FART?-.25:.25,.3+r*.08,h*.1)}if(d&&f)for(let e of f.list){let t=(n-e.delay)/d.LIFE_S,r=rv(Math.min(1,Math.max(0,t*1.6))),i=rv(Math.min(1,Math.max(0,(t-.3)/.7))),a=Math.max((r-i)*e.reach,.001),o=e.width*(1-i*.6);e.mesh.visible=t>=0&&t<=1,e.mesh.position.copy(e.dir).multiplyScalar(i*e.reach),e.mesh.scale.set(o,a,o)}},i}var wx={MUSIC:`music`,BASS:`bass`,GAS:`gas`,SHOTS:`shots`,KNOCKOUT:`knockout`},Tx={[wx.MUSIC]:`Music (the DJ, Freddie)`,[wx.BASS]:`Bass (the Dunkens)`,[wx.GAS]:`Gas (burps, farts, the horn)`,[wx.SHOTS]:`Shots (the guns)`,[wx.KNOCKOUT]:`Knockout`},Ex={[Z.NOTES]:wx.MUSIC,[Z.BASS]:wx.BASS,[Z.DUNK]:wx.BASS,[Z.BURP]:wx.GAS,[Z.FART]:wx.GAS,[Z.HORN]:wx.GAS,[Z.SING]:wx.MUSIC};function Dx(e,n,r,i){let a=(zb[e]??[]).filter(e=>(!e.armed||n)&&!(e.unarmed&&n)&&i(Ex[e.kind]));if(!a.length)return null;let o=new t,s=a.map(e=>Cx(e,r));return o.add(...s),o.userData[lv]=e=>{for(let t of s)t.userData.tick(e)},o}var Ox={PERIOD_S:3.2,OUT_S:[.08,2.4],STAR_ORBIT_M:.24,STAR_LIFT_M:.1,STAR_TURN_RAD_S:4.5},kx={COLOURS:[`#fff3b0`,`#ffffff`,`#fff3b0`],DIR:[0,1,.35],COUNT:12,SPREAD_RAD:1.3,LENGTH_M:.55,WIDTH_M:.035,LIFE_S:.3},Ax=()=>K_(`star`,e=>q_(e,`#ffd93b`,[e=>{for(let t=0;t<=10;t++){let n=-Math.PI/2+t/10*Math.PI*2,r=t%2?46:110;e.lineTo(128+Math.cos(n)*r,128+Math.sin(n)*r)}}])),jx=new ke({vertexColors:!0,transparent:!0});function Mx([e,n,r,i,a,o,s]){let c=new t,l=a+n/2,u=tv(kx),d=[0,1,2].map(()=>nv(Ax(),.17)),f=a+n*.1,p=o+r/2,m=new R(ut([-1,1].flatMap(t=>{let r=i+t*e*.21;return[[new ln(e*.26,n*.2,.004).translate(r,f,p+.013),s],...[-1,1].map(t=>[new ln(e*.22,e*.05,.004).rotateZ(t*Math.PI/4).translate(r,f,p+.017),W_])]})),jx);for(let e of u.list)e.mesh.position.set(i,l,o);c.add(B_(z_.RAYS,u.list.map(e=>e.mesh))),m.receiveShadow=!0,m.userData.shared=!0,m.userData.owned=[m.geometry],c.add(...d,m);let h=-1;return c.userData[lv]=e=>{let t=e%Ox.PERIOD_S,n=Math.floor(e/Ox.PERIOD_S),r=t>=Ox.OUT_S[0]&&t<=Ox.OUT_S[1];n!==h&&u.roll(n*7919+13),h=n;for(let e of u.list){let n=(t-e.delay)/kx.LIFE_S,r=rv(Math.min(1,Math.max(0,n*1.6))),a=rv(Math.min(1,Math.max(0,(n-.3)/.7))),s=e.width*(1-a*.6);e.mesh.visible=n>=0&&n<=1,e.mesh.position.set(i,l,o).addScaledVector(e.dir,a*e.reach),e.mesh.scale.set(s,Math.max((r-a)*e.reach,.001),s)}for(let n=0;n<d.length;n++){let a=d[n],s=e*Ox.STAR_TURN_RAD_S+n/3*Math.PI*2,c=t-Ox.OUT_S[0],u=Ox.OUT_S[1]-t,f=c<.2?iv(c/.2*.16)/1.2*1.2:u<.12?u/.12:1,p=a.userData.sizeM*f*(1+cv(e,20+n)*ov);a.visible=r,a.position.set(i+Math.cos(s)*Ox.STAR_ORBIT_M,l+Ox.STAR_LIFT_M+Math.sin(s*2)*.02,o+Math.sin(s)*Ox.STAR_ORBIT_M),a.scale.set(p,p,1)}m.visible=r},c}var Nx=`#284670`,Px=`#8d9196`,Fx=`#c9bb98`,Ix=`#5a4a3a`,Lx=`#f4f1e6`,Rx=[.27,.27,.27,0,1.62,0,Qt],zx=[.19,.68,.21,0,-.34,0,as],Bx=[.21,.13,.2,0,-.735,-.005,De],Vx=[.2,.085,.11,0,-.7575,.13,De],Hx=ce([.14,.38,.2,.345,1.25,.06,as]),Ux=[.29,.11,.29,0,1.785,0,ns],Wx=[.31,.12,.1,0,1.5,.17,rs],Gx=[.24,.21,.08,0,1.34,.18,rs],Kx={...fs,id:`plat-pelle-detailed`,body:{...fs.body,leg:[zx,[.23,.06,.25,0,-.64,0,os],Bx,Vx,[.226,.03,.3,0,-.785,.04,Ix]],body:[[.55,.66,.28,0,1.125,0,as],[.48,.28,.14,0,.92,.19,as],...Hx,[.62,.12,.15,-.07,1.1,.19,as],[.1,.11,.08,.27,1.1,.2,Qt],[.62,.12,.15,.07,1.17,.23,as],[.1,.11,.1,-.27,1.19,.21,Qt],[.035,.03,.06,-.235,1.26,.22,Qt],[.04,.135,.165,-.22,1.17,.23,os],[.13,.13,.02,.13,.38,.115,ss],[.33,.04,.27,0,1.475,-.01,os],[.11,.12,.01,.19,1.33,.145,Nx],[.025,.09,.025,.215,1.395,.1625,Lx],[.02,.25,.01,0,.91,.265,Px],[.02,.22,.12,-.285,.76,0,Fx],[.13,.06,.13,0,1.47,0,Qt],Rx,...ce([.025,.07,.05,.1375,1.62,.005,Qt]),Ux,[.29,.03,.13,0,1.76,.205,ns],[.27,.03,.04,0,1.745,.29,ns],[.1,.05,.01,0,1.8,.15,ss],[.06,.012,.005,0,1.802,.1575,I],Wx,Gx,[.18,.04,.04,0,1.565,.205,rs],...ce([.025,.185,.09,.1345,1.6375,.085,rs])]},face:{...fs.face,browW:.25}},qx=(e,t)=>e.slice(0,3).every((e,n)=>e===t[n])&&e[6]===t[6],Jx=[[Rx,[1,.88]],[zx,[1,.9]],...Hx.map(e=>[e,[1,.9]]),[Ux,[.88,1],[.88,1]],[Bx,[.9,1],[.9,1]],[Vx,[.8,1],[.8,1]],[Wx,[1,.85]],[Gx,[1,.8]]];function Yx(e){return ut(e.map(e=>{let[t,n,r,i,a,o,s]=e,c=new ln(t,n,r),l=Jx.find(([t])=>qx(e,t));return l&&vr(c,l[1],l[2]),[c.translate(i,a,o),s]}))}function Xx(){let e=Yx(B(D(Kx)));_n(e,Kx.grime,fs.id.length);let n=new R(e,j);n.castShadow=!0,n.userData[It]=!0;let r=new t;return r.add(n),r}var Zx=`kaparen`,Qx=`knallen-shop`,$x=`knallen-cards`,eS=`crew`,tS={[nr.HANG]:{name:`EPA-gänget at their spot`,note:`The three in the arc behind their EPA’s boot, where the game’s crew rules put them (?lab=crews)`,caption:`EPA-gänget hanging at their spot behind Hemköp, placed by the game’s own crew rules, by their gang EPA`},[nr.BOARD]:{name:`EPA-gänget getting in`,note:`Halfway from the arc to their doors, as the game walks them when they set off on a lap`,caption:`EPA-gänget halfway to their doors, setting off on a lap, each round the back to the door on their own side`},[nr.TAILGATE]:{name:`EPA-gänget on the tailgate`,note:`A pose the game doesn’t do yet: sat on the tailgate, leant on the car, the speaker on the roof`,caption:`Not in the game yet: the girl on the tailgate, the tall one leant on the corner, the DJ’s speaker up on the roof`}},Q=Nn,nS=new URLSearchParams(location.search),rS=`traktor`,iS=[...Ln.map(e=>({id:e.id,name:e.name})),{id:rS,name:s.traktor.name}],aS=Object.keys(F_),oS=e=>e[0].toUpperCase()+e.slice(1).replaceAll(`-`,` `);function sS(e){let n=F_[e](),r=new t;return r.add(new R(n.body,new ke({vertexColors:!0}))),n.glass&&r.add(new R(n.glass,new ke({vertexColors:!0}))),r}var cS=[[`lamp-arm`,-6.5],[`bench-wood`,-4.6],[`bin-green`,-3.4],[`mailbox-stand-3`,8.4],[`silage-bale-white`,10.4]],lS={PEOPLE:`people`,ANIMALS:`animals`,WEAPONS:`weapons`,PROPS:`props`,SCENES:`scenes`},uS={[lS.PEOPLE]:`People`,[lS.ANIMALS]:`Animals`,[lS.WEAPONS]:`Weapons`,[lS.PROPS]:`Props`,[lS.SCENES]:`Scenes`},dS={DRAFT:`draft`,IN_GAME:`in-game`,SKETCH:`sketch`},fS={[dS.DRAFT]:`Draft`,[dS.IN_GAME]:`In the game`,[dS.SKETCH]:`Sketch`},pS=`all`,mS={[lS.PEOPLE]:`docs/plans/npc-drafts/people-model.ts`,[lS.ANIMALS]:`docs/plans/npc-drafts/animals-model.ts`,[lS.WEAPONS]:`docs/plans/paintball-pistol/pickadoll-model.ts`,[lS.PROPS]:`src/world/mesh/street-furniture.ts`,[lS.SCENES]:`docs/plans/npc-drafts/preview.html`},hS=[[`Jaktlaget`,[Q.JAGARE,Q.JAGARE_SHORT]],[`EPA-gänget`,[Q.EPA_GIRL,Q.EPA,Q.EPA_KID,Q.EPA_SHORT]],[`Raggarna`,[Q.RAGGARE_BRUD,Q.RAGGARE,Q.RAGGARE_CONNY,Q.RAGGARE_FUSION,Q.RAGGARE_LEGEND]],[`Pigga Pensionärer`,[Q.PENSIONER,Q.PENSIONER_MAN]],[`Kiosken`,[Q.KIOSK_KEEPER,Q.KIOSK_KEEPER_NIGHT]],[`Polisen`,[Q.POLICE_DONK,Q.POLICE_DUNK,Q.POLICE_LOCAL,Q.POLICE_CITY,Q.POLICE_RIOT,Q.POLICE_SWAT,Q.LANDSFISKAL,Q.P_VAKT]],[`The crowd`,[Q.JOGGER,Q.PRAM_PARENT,Q.FARMER,Q.JKPG,Q.CHILD]],[`On the road`,[Q.KNALLEN,Q.DRAGEN]],[`Player characters`,[Q.KAPAREN]]],gS={[Q.RAGGARE_LEGEND]:`Also a Pigga Pensionär`,[Q.RAGGARE_FUSION]:`Wagge and Conny fused`,[Q.KIOSK_KEEPER_NIGHT]:`After dark`,[Q.POLICE_LOCAL]:`One star`,[Q.POLICE_CITY]:`Two stars`,[Q.POLICE_RIOT]:`Three stars`,[Q.P_VAKT]:`Not police`,[Q.POLICE_DONK]:`Before the stars`,[Q.POLICE_DUNK]:`Before the stars`,[Q.POLICE_SWAT]:`When Värnamo doesn't come`,[Q.LANDSFISKAL]:`For unpaid fines`,[Q.KAPAREN]:`Left Jaktlaget for the woods; rides for his own pirate crew`,[Q.KNALLEN]:`A pedlar from Borås on a round of the village; armed, his staff`,[Q.DRAGEN]:`Knallen's old bandmate; plays at his stops`},_S=[[`Pistol`,`Kiosken`,[[`1`,`Tier 1`],[`2`,`Tier 2`],[`3`,`Tier 3`],[`4`,`Trisspuffran`,!0]]],[`Rifle`,`Jaktlaget`,[[`r1`,`Tier 1`],[`r2`,`Tier 2`],[`r3`,`Tier 3`],[`gp`,`Guldärtpuffran`,!0]]],[`Sprayer`,`Skroten`,[[`s1`,`Tier 1`],[`s2`,`Tier 2`],[`s3`,`Tier 3`]]],[`Dunken`,`EPA-gänget`,[[`d1`,`Tier 1`],[`d2`,`Tier 2`],[`d3`,`Tier 3 · Basbazookan`]]],[`Dans`,`Moheda’s raggare`,[[`k`,`Kassettbandaren`],[`j`,`Ljuva åren`,!0]]],[`Crossbow`,`Jaktlaget`,[[`g`,`Gamla Bettan`,!0]]],[`Revolver`,`Freddie För Tusan`,[[`rr`,`Rock-Rullen`,!0]]],[`Minigun`,`no gang yet`,[[`mg`,`Minigun`]]],[`Shovel`,`Smedjan`,[[`m1`,`Tier 1`],[`m2`,`Tier 2`],[`m3`,`Tier 3`]]],[`Garage`,`Raggarna`,[[`tj`,`Tier 1 · Däckjärnet`],[`hk`,`Tier 2 · Hjulkorset`],[`dk`,`Tier 3 · Domkraften`],[`km`,`Kammen`]]],[`Fotanglar`,`Skroten`,[[`f1`,`One`],[`f7`,`On the road`]]]],vS=[...hS.flatMap(([e,t])=>t.map(t=>({id:`p:${t}`,name:Sr(t),category:lS.PEOPLE,family:e,status:dS.DRAFT,kind:t,note:gS[t]}))),{id:`pelle`,name:`Plåt-Pelle`,category:lS.PEOPLE,family:`Skroten`,status:dS.IN_GAME,source:`src/game/render/skroten.ts`,note:`As the game draws him, with the cast’s builder (src/game/cast/plat-pelle.ts)`},{id:`pelle-detailed`,name:`Plåt-Pelle · detailed`,category:lS.PEOPLE,family:`Skroten`,status:dS.DRAFT,source:`docs/plans/npc-drafts/pelle-detailed.ts`,note:`A proposal for #298: more detail up close and softer edges per part`},{id:`pelle-both`,name:`Plåt-Pelle, in the game and detailed`,category:lS.SCENES,family:`Skroten`,status:dS.DRAFT,note:`The same man from 20 m; the detail is for talking distance`},...[[`now`,`Today’s one body`],[`a`,`A · Tidier boxes`],[`b`,`B · Toy figures`],[`c`,`C · Pixel skins`]].map(([e,t])=>({id:`v:${e}`,name:t,category:lS.PEOPLE,family:`Earlier sketches`,status:dS.SKETCH})),...Pb.map(e=>({id:`a:${e}`,name:Fb(e),category:lS.ANIMALS,family:`Style samples`,status:dS.DRAFT})),..._S.flatMap(([e,t,n])=>n.map(([n,r,i])=>({id:`w:${n}`,name:r,category:lS.WEAPONS,family:e,maker:t,legendary:i,status:dS.DRAFT,gun:n}))),...aS.map(e=>({id:`prop:${e}`,name:oS(e),category:lS.PROPS,family:oS(e.split(`-`)[0]),status:dS.IN_GAME})),...iS.map(e=>({id:`ctx:${e.id}`,name:`By the ${e.name}`,category:lS.SCENES,family:`Street scenes`,status:dS.DRAFT,note:`Three villagers, a house and street props beside one of the game’s cars`})),{id:Zx,name:`Kaparen and his crosser`,category:lS.SCENES,family:`Player characters`,status:dS.DRAFT,note:`The game’s Husqvarna in camo, specced up, with the crew’s flag on a whip`},{id:Qx,name:`Knallen’s shop at a stop`,category:lS.SCENES,family:`On the road`,status:dS.DRAFT,note:`The pack off, the rug out and the goods on it, Dragen beside him; the day’s find in gold on a crate`},{id:$x,name:`Knallen and Dragen at cards`,category:lS.SCENES,family:`On the road`,status:dS.DRAFT,note:`The pack laid down for a table, poker by the lamp; Dragen has an ace up his sleeve`},...Object.entries(tS).map(([e,{name:t,note:n}])=>({id:`${eS}:${e}`,name:t,category:lS.SCENES,family:`Crews`,status:e===nr.TAILGATE?dS.SKETCH:dS.DRAFT,note:n}))],yS=new Map(vS.map(e=>[e.id,e])),bS=qe(`d`);function xS(e){let t=e.filter(e=>e.kind).map(e=>e.kind);if(t.length>1)return`g:${[...bS.filter(e=>t.includes(e)),...t.filter(e=>!bS.includes(e))].join(`,`)}`;for(let t of[`a:`,`prop:`])if(e.length>1&&e.every(e=>e.id.startsWith(t)))return`${t}${e.map(e=>e.id.slice(t.length)).join(`,`)}`;return null}var SS=xS(vS.filter(e=>e.kind)),CS=new Map([[SS,`Everyone`]]),wS=new Set([Q.KIOSK_KEEPER,Q.KNALLEN]),TS={[Q.JAGARE]:{hand:[-.4,.84,.05],gun:`r3`},[Q.JAGARE_SHORT]:{hand:[-.26,.72,.05],gun:`r1`},[Q.EPA_GIRL]:{hand:[-.3,.83,.05],gun:`d1`},[Q.EPA]:{hand:[-.27,.82,.05],gun:`d2`},[Q.EPA_KID]:{hand:Dr(Q.EPA_KID),gun:`d3`},[Q.RAGGARE_LEGEND]:{hand:[.3,.9,.15],gun:`rr`},[Q.RAGGARE]:{hand:Ot(Q.RAGGARE),gun:`hk`},[Q.RAGGARE_CONNY]:{hand:Ot(Q.RAGGARE_CONNY),gun:`dk`},[Q.RAGGARE_BRUD]:{hand:Ot(Q.RAGGARE_BRUD),gun:`km`}},ES={OWN:`own`,NONE:`none`},DS=_S.flatMap(([,,e])=>e.map(([e])=>e));function OS(e){return $.weapon===ES.NONE?{held:null}:$.weapon===ES.OWN?{held:TS[e]?{...TS[e],own:!0}:wS.has(e)?{own:!0}:null}:{held:{gun:$.weapon,hand:Dr(e)??TS[e]?.hand??Ot(e)}}}var kS=matchMedia(`(pointer: coarse)`).matches,AS=new Jo({antialias:!0});AS.info.autoReset=!1,Mu(AS,ju(kS,devicePixelRatio)),document.body.prepend(AS.domElement);var jS=new Pn;jS.background=Kn(`#dfe7ea`);var MS=new Xn(30,1,.05,120),{hemi:NS,sun:PS}=Nu(14);PS.position.copy(Ou).multiplyScalar(20),PS.shadow.camera.far=60,jS.add(NS,PS,PS.target);var FS=new Su(AS,{coarse:kS}),IS=new Tn({color:0}),LS=new R(new Ct(60,60).rotateX(-Math.PI/2),new pn({opacity:.22}));LS.receiveShadow=!0,jS.add(LS);var RS={COLOUR:`colour`,SILHOUETTE:`silhouette`,GRAY:`gray`},$={id:nS.get(`model`)??SS,weapon:nS.has(`armed`)?ES.OWN:DS.includes(nS.get(`weapon`))?nS.get(`weapon`):ES.NONE,page:Math.max(0,(Number(nS.get(`page`))||1)-1),names:nS.get(`names`)!==`off`,test:Object.values(RS).includes(nS.get(`test`))?nS.get(`test`):RS.COLOUR,side:nS.has(`side`),fx:Object.values(Lb).includes(nS.get(`fx`))?nS.get(`fx`):Lb.COMIC,edges:Object.values(Dn).includes(nS.get(`edges`))?nS.get(`edges`):Dn.BOX},zS=Object.values(wx),BS=e=>`fx:${e}`,VS=e=>$[BS(e)],HS=new Set((nS.get(`fx-off`)??``).split(`,`));for(let e of zS)$[BS(e)]=e===wx.KNOCKOUT?nS.has(`ko`):!HS.has(e);var US=Object.values(z_),WS=e=>`layer:${e}`,GS=e=>$[WS(e)],KS=new Set((nS.get(`fx-layers-off`)??``).split(`,`));for(let e of US)$[WS(e)]=!KS.has(e);var qS=e=>{if(!e.isMesh)return;let t=Array.isArray(e.material)?e.material[0]:e.material;t.isMeshBasicMaterial?e.visible=$.test!==RS.SILHOUETTE:(e.castShadow=!t.transparent&&!e.userData.inHand,e.receiveShadow=!0)},JS=new Set([Q.KIOSK_KEEPER,Q.KIOSK_KEEPER_NIGHT]),YS=[[1.06,1,.5,0,.5,.45,`#e9e4d8`],[1.1,.05,.54,0,1.025,.45,`#b8bcc0`],[1.06,.08,.02,0,.92,.71,`#f2c230`]];function XS(e,t){let{held:n}=e===`d`?OS(t):{held:null},r=!!n?.own,i=sn(e,t,$.edges,r&&wS.has(t)||!!n?.gun&&!!Dr(t),r);i.userData.triangles=Qe(i),i.userData.label=Sr(t),i.userData.name=Sr(t);let a=Dx(t,r,$.fx,VS);if(a&&i.add(a),VS(wx.KNOCKOUT)&&e===`d`&&i.add(Mx(mr(t))),JS.has(t)&&i.add(new R(c(YS),j)),n?.gun){let e=vb(n.gun).model,t=VS(wx.SHOTS)&&xv(n.gun,e);for(let t of e.children)t.userData.inHand=!0;t&&e.add(t),e.rotation.y=Math.PI,e.position.set(...n.hand),i.add(e)}return i}function ZS(e){let n=new t;return e.forEach((t,r)=>{t.position.x=(r-(e.length-1)/2)*1.15,t.rotation.y+=$.side?Math.PI/2:0,n.add(t)}),n}function QS(e,n=.6){let r=new t,i=e.map(e=>new jn().setFromObject(e).getSize(new F).x),a=-(i.reduce((e,t)=>e+t,0)+n*(e.length-1))/2;return e.forEach((e,t)=>{e.position.x=a+i[t]/2,e.rotation.y+=$.side?Math.PI/2:0,a+=i[t]+n,r.add(e)}),r}var $S=null,eC=new Kg(!1);async function tC(e){if(e===rS){let e=s.traktor.cols[0],n=new R(re(rS,e),tt(e));return n.castShadow=n.receiveShadow=!0,Object.assign(new t().add(n),{userData:{shared:!0,owned:[]}})}let n=ir(e),r=s[n.archetype].cols[0],i=(await eC.template({id:n.id,url:`./${n.url}`})).clone(!0);return i.userData.shared=!0,i.userData.owned=[],i.traverse(e=>{e.isMesh&&(e.castShadow=!e.name.startsWith(`glass_`),e.receiveShadow=!0,gn(e.name)&&(e.material=e.material.clone(),e.material.color.copy(H(r)),i.userData.owned.push(e.material)))}),i}function nC(){let e=new t,n=[-5,-4,-5,4,5,4,5,-4];return e.userData.ownShadows=!0,{village:e,frames:qg(e,{b:[{p:n,h:5.5,k:0,g:[-5,0,5,0,4]}]},{heightAt:()=>0},{rnd:()=>.5,pick:e=>e[0],maxAnisotropy:AS.capabilities.getMaxAnisotropy(),flatWalls:!0,boardSeams:!0,toonWindows:!0,windowFramesM:80})}}async function rC(e){let n=new t,r=ZS([Q.JAGARE,Q.EPA_GIRL,Q.RAGGARE].map(e=>XS(`d`,e))),i=await tC(e),a=new t,{village:o,frames:s}=nC(),c=new R(new Ct(40,40).rotateX(-Math.PI/2),new ke({color:H(`#7d8f5a`)}));i.rotation.y=-Math.PI/2,i.position.set(4,0,.6),o.position.set(.5,0,-9),c.position.y=-.005,c.receiveShadow=!0;for(let[e,t]of cS){let n=sS(e);n.position.set(t,0,-2.2),a.add(n)}return n.add(r,i,o,a),{model:n,lawn:c,frames:s,caption:`By the ${iS.find(t=>t.id===e).name}, a house and street props, as the game draws them`,context:!0,fit:[r,i],fitK:2.2,group:!0}}var iC=`husqvarna-250cr`,aC=[Nt,fn,Rn,Qn].map(e=>H(e)),oC=`camo`,sC=[[/white plastic|plate white/,oC],[/frame/,`#2e302c`],[/seat/,`#2b2722`],[/rim/,`#2f3032`],[/tank stripe yellow|plate ring|spring/,ar],[/tank stripe blue/,ur]],cC=(e,t,n)=>{let r=Math.sin(Math.floor(e/.09)*127.1+Math.floor(t/.09)*311.7+Math.floor(n/.09)*74.7)*43758.5;return r-Math.floor(r)};function lC(e){let t=e.index?e.toNonIndexed():e.clone(),n=t.attributes.position,r=new Float32Array(n.count*3);for(let e=0;e<n.count;e+=3){let t=(n.getX(e)+n.getX(e+1)+n.getX(e+2))/3,i=(n.getY(e)+n.getY(e+1)+n.getY(e+2))/3,a=(n.getZ(e)+n.getZ(e+1)+n.getZ(e+2))/3,o=aC[Math.floor(cC(t,i,a)*aC.length)];for(let t=0;t<3;t++)r.set([o.r,o.g,o.b],(e+t)*3)}return t.setAttribute(`color`,new an(r,3)),t}var uC=[[.2,.03,.5,0,.36,.02,`#5a5d58`],...[-1,1].flatMap(e=>[[.05,.06,.15,e*.39,1.22,-.25,Rn],[.09,.22,.34,e*.23,.82,.5,`#4a3f38`]]),[.5,.16,.16,0,1.06,.78,Nt],...[-.14,.14].map(e=>[.03,.17,.17,e,1.06,.78,en]),[.1,.26,.18,-.3,.86,.05,`#4f5a3a`],[.03,.04,.1,-.3,1.01,.05,ur]],dC={x:.16,z:.92,bottom:.92,top:2.45},fC={w:.5,h:.34};function pC(){let e=dC.top-fC.h/2-.02,n=dC.z+fC.w/2+.015,r=r=>{let i=new t;return i.add(new R(c(zt(0,0,.008,.26,1,.006)),j)),i.rotation.y=r*Math.PI/2,i.position.set(dC.x,e,n),i},i=new t;return i.add(new R(c([[.016,dC.top-dC.bottom,.016,dC.x,(dC.top+dC.bottom)/2,dC.z,en],[.01,fC.h,fC.w,dC.x,e,n,`#2b2c2e`]]),j),r(1),r(-1)),i}async function mC(){let e=ir(iC),t=(await eC.template({id:e.id,url:`./${e.url}`})).clone(!0);t.userData.shared=!0,t.userData.owned=[],t.traverse(e=>{if(!e.isMesh)return;let n=e.material.name.toLowerCase(),r=sC.find(([e])=>e.test(n))?.[1];r&&(e.material=e.material.clone(),t.userData.owned.push(e.material),r===oC?(e.geometry=lC(e.geometry),e.material.vertexColors=!0,e.material.color.set(16777215),t.userData.owned.push(e.geometry)):e.material.color.copy(H(r)))});let n=[];if(t.getObjectByName(`steering`)?.traverse(e=>e.isMesh&&/^plate white/i.test(e.material.name)&&n.push(e)),n[0]){let e=new jn().setFromObject(n[0]),t=new R(c([-.055,.055].map(t=>[.07,.06,.04,t,(e.min.y+e.max.y)/2,e.min.z-.015,`#fff6c8`])),j);n[0].parent.attach(t)}return t.add(new R(c(uC),j),pC()),t.traverse(e=>e.isMesh&&e.material===j&&t.userData.owned.push(e.geometry)),t.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),t.rotation.z=.08,t}async function hC(){let e=new t,n=XS(`d`,Q.KAPAREN),r=await mC(),i=Ib(Ob.HOFMASTAREN);return i.position.set(.29,1.55,-.02),n.add(i),r.rotation.y=-Math.PI/2,r.position.set(.45,0,-.8),n.position.set(-.95,0,.75),n.rotation.y=.3,e.add(n,r),{model:e,caption:`Kaparen and Hofmästaren, his crow: left Jaktlaget for the woods, rides speedway for his own pirate crew. The game’s Husqvarna, in camo and specced up`,context:!0,fit:[n,r],fitK:2.6}}function gC(){let e=new t,{man:n,stall:r}=m($.edges),i=XS(`d`,Q.DRAGEN);return n.userData.triangles=Qe(n),i.position.set(-1.25,0,.35),i.rotation.y=.5,e.add(n,r,i),e.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),{model:e,caption:`Knallen at a stop on his round: the pack off, the rug out, every good tagged. Dragen plays while he sells`,context:!0,fit:[e],fitK:3}}var _C=new Kg(!1),vC=50;async function yC(e,n){let r=s[e.type],i=new R(c([[r.widthM,r.roofM,r.lengthM,0,r.roofM/2,0,e.color]]),j),a={mesh:new t,x:n.x,z:n.z,h:n.h,v:0,parts:{...e.parts}};a.mesh.add(i),a.mesh.position.set(n.x,0,n.z),a.mesh.rotation.y=-n.h;let o=ir(Hn(e.type,0));for(await _C.template({id:o.id,url:`./${o.url}`}).catch(()=>null),_C.attach(a,o.id,i,e.color),_C.decorate(a,e.decal,e.color),_C.update(n,1);_C.state(a)?.status===`loading`;)await new Promise(e=>setTimeout(e,vC));return _C.update(n,0),a.mesh.userData.shared=!0,a.mesh.userData.owned=[i.geometry,{dispose:()=>_C.dispose(a)}],a.mesh}async function bC(e){let n=new t,{people:r,car:i}=rn(e,$.edges),a=await yC(ee.ride,i),o=new R(new Ct(40,40).rotateX(-Math.PI/2),new ke({color:H(`#8a8a84`)}));return o.position.y=-.005,o.receiveShadow=!0,r.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),n.add(a,r),{model:n,lawn:o,caption:tS[e].caption,context:!0,fit:[n],fitK:2.2}}var xC=new Set(Object.values(Q)),SC=e=>yS.has(e),CC=()=>innerWidth<700?3:8;function wC(e){let t=CC(),n=Math.max(1,Math.ceil(e.length/t)),r=Math.min(Math.max($.page,0),n-1);return r!==$.page&&($.page=r,Aw()),e.slice($.page*t,($.page+1)*t)}var TC=(e,t)=>(e.userData.label=t,e);function EC(e){let[n,r]=e.includes(`:`)?e.split(/:(.*)/s):[e,``],i=r.split(`,`);if(n===`p`&&xC.has(r))return{model:ZS([XS(`d`,r)]),caption:Sr(r)};if(n===`g`&&i.every(e=>xC.has(e))){let e=wC(i);return{model:ZS(e.map(e=>XS(`d`,e))),caption:e.map(Sr).join(` · `),group:!0,total:i.length}}if(n===`v`&&SC(e)){let e=wC(Jt);return{model:ZS(e.map(e=>TC(sn(r,e),Sr(e)))),caption:e.map(Sr).join(` · `),group:!0,total:Jt.length}}if(n===`w`&&SC(e)){let{name:e,model:t}=vb(r),n=VS(wx.SHOTS)&&xv(r,t);return n&&t.add(n),{model:t,caption:e,weapon:!0}}if(n===`a`&&i.every(e=>Pb.includes(e))){let e=wC(i);return{model:QS(e.map(e=>TC(Ib(e),Fb(e)))),caption:`${e.map(Fb).join(` · `)}, birds bigger than life to read from the chase camera`,group:i.length>1,total:i.length,animals:!0}}if(n===`ctx`&&iS.some(e=>e.id===r))return rC(r);if(e===Zx)return hC();if(e===Qx)return gC();if(n===eS&&Object.hasOwn(tS,r))return bC(r);if(e===$x){let e=An($.edges);return e.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),{model:e,caption:`An evening at a stop: poker over the pack, by the lamp. Dragen has an ace up his sleeve; Knallen knows`,context:!0,fit:[e],fitK:2.6}}if(n===`prop`&&i.every(e=>aS.includes(e))){let e=wC(i);return{model:QS(e.map(e=>TC(sS(e),oS(e)))),caption:e.map(oS).join(` · `),group:i.length>1,total:i.length,props:!0}}if(e===`pelle`){let e=Cu();return e.rotation.y=Math.PI,{model:ZS([e]),caption:`Plåt-Pelle, as the game draws him`}}if(e===`pelle-detailed`)return{model:ZS([Xx()]),caption:`Plåt-Pelle, detailed`};if(e===`pelle-both`){let e=Cu();return e.rotation.y=Math.PI,{model:ZS([TC(e,`In the game`),TC(Xx(),`Detailed`)]),caption:`Plåt-Pelle in the game · detailed`,group:!0,total:2}}return{model:new t,caption:`Unknown model: ${e}`,unknown:!0}}var DC=new t;DC.userData[It]=!0,jS.add(DC);var OC=new Re(20,20,H(10135213),H(12766417));OC.material.transparent=!0,OC.material.opacity=.6,jS.add(OC);var kC=(e,t)=>{let n=Number(nS.get(e)??t);return Number.isFinite(n)?n:t},AC=br.degToRad(kC(`yaw`,20)),jC=br.degToRad(kC(`pitch`,8));MS.position.set(Math.sin(AC)*Math.cos(jC),Math.sin(jC),Math.cos(AC)*Math.cos(jC));var MC=new fr(MS,AS.domElement),NC=matchMedia(`(prefers-reduced-motion: reduce)`).matches;MC.autoRotateSpeed=1.5,MC.addEventListener(`start`,()=>MC.autoRotate=!1);var PC=!0,FC=()=>PC=!0;MC.addEventListener(`change`,FC);var IC=document.querySelector(`.caption`),LC=new F,RC=new jn,zC=new F,BC=null,VC=[],HC=[];function UC(e){if(!(e.userData.shared||e.userData.ownShadows)){qS(e);for(let t of e.children)UC(t)}}var WC=new Set([j,IS]);function GC(e,t){if(e.userData.shared)for(let t of e.userData.owned??[])t.dispose();else{if(e.isMesh){e.isInstancedMesh&&e.dispose(),e.geometry&&!t.has(e.geometry)&&e.geometry.dispose();for(let n of[e.material].flat())n&&!WC.has(n)&&!t.has(n)&&(n.map?.dispose(),n.dispose())}for(let n of e.children)GC(n,t)}}var KC=e=>{let t=new Set;return e.traverse(e=>{e.geometry&&t.add(e.geometry);for(let n of[e.material??[]].flat())t.add(n)}),t},qC=null,JC=0;async function YC(){let e=++JC,n=await EC($.id);if(e!==JC){GC(n.model,KC(BC??new t)),n.lawn&&GC(n.lawn,new Set);return}let r=KC(n.model);BC&&(DC.remove(BC),GC(BC,r)),qC&&(jS.remove(qC),GC(qC,r)),qC=n.lawn??null,qC&&jS.add(qC),$S=n.frames??null,BC=n.model,UC(BC),BC.traverse(e=>{e.userData.effectLayer&&(e.visible=GS(e.userData.effectLayer))}),VC=[],HC=[],BC.traverse(e=>{e.userData.tickEffects&&(VC.push(e.userData[lv]),HC.push(e))}),DC.add(BC),FC(),AS.domElement.style.filter=$.test===RS.GRAY?`grayscale(1)`:``,OC.visible=!n.weapon&&!n.unknown&&!n.context&&$.test!==RS.SILHOUETTE;let i=$C.some(e=>$.id.startsWith(e));Rw.disabled=Vw.disabled=!i,zw.hidden=Hw.hidden=i;let a=i||$.id.startsWith(`w:`);Ww.disabled=Kw.disabled=!a,Uw.hidden=a,yw(),XC=n,Ow={},nT(n),n.unknown?(IC.textContent=n.caption,iT=[],rT.replaceChildren(),kw()):(MC.autoRotate=!n.group&&!nS.has(`yaw`)&&!NC,ZC(n))}var XC=null;function ZC(e){LC.copy(MS.position).sub(MC.target).normalize(),RC.makeEmpty();let t=HC.map(e=>[e,e.parent]);for(let[e,n]of t)n.remove(e);for(let t of e.fit??[BC])RC.expandByObject(t);if(iT=[],rT.replaceChildren(),e.group)for(let e of BC.children){if(!e.userData.label)continue;let t=new jn().setFromObject(e),n=nw(`span`,`label`,e.userData.label);rT.append(n),iT.push({el:n,at:new F((t.min.x+t.max.x)/2,t.max.y+.06,t.max.z)})}for(let[e,n]of t)n.add(e);RC.getCenter(MC.target);let n=RC.getSize(zC),r=Math.max(n.x,n.y,n.z),i=Math.max(n.x,n.z)*1.9/Math.max(MS.aspect,.4),a=innerWidth<700?1.3:1,o=Math.max(e.weapon?1.1:2.4,r*(e.fitK??2.4),i)*a;MS.position.copy(LC).multiplyScalar(o).add(MC.target);let s=e=>e<1?`${Math.round(e*100)} cm`:`${e.toFixed(2)} m`;IC.textContent=e.context?e.caption:e.weapon?`${e.caption} — ${s(n.z)} long, ${Qe(BC)} triangles`:e.animals||e.props?`${e.caption} — up to ${QC(BC)} triangles each`:`${e.caption} — ${e.group?`up to `:``}${QC(BC)} triangles${e.group?` a person`:`, ${s(n.y)} tall`}`;let c=e.weapon?Qe(BC):QC(BC),l=e.group||e.animals||e.props;Ow=e.context?{}:e.weapon?{triangles:String(c),size:s(n.z),sizeName:`Length`}:{triangles:l?`up to ${c} each`:String(c),size:l?``:s(n.y),sizeName:`Height`},kw(),window.__drawn=!1,FC()}var QC=e=>Math.max(...e.children.map(e=>e.userData.triangles??Qe(e))),$C=[`p:`,`g:`,`ctx:`],ew=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`,tw=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`,nw=(e,t,n)=>{let r=document.createElement(e);return t&&(r.className=t),n!==void 0&&(r.textContent=n),r},rw={find:nS.get(`find`)??``,cat:Object.values(lS).includes(nS.get(`cat`))?nS.get(`cat`):pS,status:Object.values(dS).includes(nS.get(`status`))?nS.get(`status`):pS},iw=()=>rw.find.toLowerCase().split(/\s+/).filter(Boolean),aw=e=>[e.name,e.family,e.maker,e.note,uS[e.category],fS[e.status],e.id,e.legendary&&`legendary`].filter(Boolean).join(` `).toLowerCase(),ow=(e,t)=>(t===`cat`||rw.cat===pS||e.category===rw.cat)&&(rw.status===pS||e.status===rw.status)&&iw().every(t=>aw(e).includes(t)),sw=document.querySelector(`.search`),cw=document.querySelector(`.chips`),lw=document.querySelector(`.seg`),uw=document.querySelector(`.list`);sw.value=rw.find;var dw=[],fw=new Map,pw=new Set,mw=new Set,hw=(e,t)=>`${e}/${t}`;function gw(e,t,n,r){e.replaceChildren(...t.map(([e,t,i])=>{let a=nw(`button`,``,t);return a.type=`button`,a.setAttribute(`aria-pressed`,String(n===e)),i!==void 0&&a.append(nw(`span`,`n`,String(i))),a.addEventListener(`click`,()=>r(e)),a}))}function _w(e,t){let n=nw(`button`,`all`,`Show all`);return n.type=`button`,n.title=`${t} in a lineup`,n.addEventListener(`click`,n=>{n.preventDefault(),CS.set(e,t),bw(e)}),n}function vw(){let e=Object.fromEntries(Object.values(lS).map(e=>[e,vS.filter(t=>t.category===e&&ow(t,`cat`)).length]));if(gw(cw,[[pS,`All`,Object.values(e).reduce((e,t)=>e+t,0)],...Object.values(lS).map(t=>[t,uS[t],e[t]])],rw.cat,e=>{rw.cat=e,Aw(),vw()}),gw(lw,[[pS,`All`],[dS.DRAFT,fS[dS.DRAFT]],[dS.IN_GAME,fS[dS.IN_GAME]]],rw.status,e=>{rw.status=e,Aw(),vw()}),dw=vS.filter(e=>ow(e)),fw.clear(),uw.replaceChildren(),!dw.length){uw.append(nw(`p`,`empty`,`Nothing matches. Clear the search or pick All.`));return}let t=iw().length>0;for(let e of Object.values(lS)){let n=dw.filter(t=>t.category===e);if(!n.length)continue;let r=nw(`div`,`cat-title`,uS[e]);r.append(nw(`span`,`count`,String(n.length)));let i=xS(n);if(i){let t=i===SS?`Everyone`:`Every ${uS[e].toLowerCase()}`;r.append(_w(i,t))}uw.append(r);for(let r of[...new Set(n.map(e=>e.family))]){let i=n.filter(e=>e.family===r),a=hw(e,r),o=nw(`details`,`family`),s=nw(`summary`);s.innerHTML=ew,s.append(r,nw(`span`,`count`,String(i.length)));let c=xS(i);c&&s.append(_w(c,r)),o.append(s);for(let e of i){let t=nw(`a`,`row`,e.name);t.href=`?model=${encodeURIComponent(e.id)}`;let n=[e.maker,e.legendary&&`Legendary`,fS[e.status],e.note].filter(Boolean).join(` · `);t.append(nw(`span`,`meta`,n)),t.addEventListener(`click`,t=>{t.preventDefault(),bw(e.id)}),fw.set(e.id,t),o.append(t)}let l=i.some(e=>e.id===$.id);o.open=!mw.has(a)&&(t||l||pw.has(a)),o.addEventListener(`toggle`,()=>{(o.open?pw:mw).add(a),(o.open?mw:pw).delete(a)}),uw.append(o)}}yw()}function yw(){for(let[e,t]of fw)e===$.id?t.setAttribute(`aria-current`,`page`):t.removeAttribute(`aria-current`);let e=fw.get($.id)?.closest(`details`);e&&!e.open&&(e.open=!0)}sw.addEventListener(`input`,()=>{rw.find=sw.value,Aw(),vw()}),sw.addEventListener(`keydown`,e=>{e.key===`Enter`&&dw.length&&bw(dw[0].id)});function bw(e){$.id=e,$.page=0,Aw(),YC(),Tw()}function xw(e){if(!dw.length)return;let t=dw.findIndex(e=>e.id===$.id),n=t<0?e>0?0:dw.length-1:(t+e+dw.length)%dw.length;bw(dw[n].id),fw.get(dw[n].id)?.scrollIntoView({block:`nearest`})}var Sw=document.querySelectorAll(`.phone-bar [data-sheet]`),Cw=document.querySelector(`.phone-name`);Cw.insertAdjacentHTML(`beforeend`,ew);function ww(e){document.body.dataset.sheet=e;for(let t of Sw)t.setAttribute(`aria-expanded`,String(t.dataset.sheet===e))}function Tw(){delete document.body.dataset.sheet;for(let e of Sw)e.setAttribute(`aria-expanded`,`false`)}for(let e of Sw)e.addEventListener(`click`,()=>document.body.dataset.sheet===e.dataset.sheet?Tw():ww(e.dataset.sheet));var Ew=document.querySelector(`.inspector`),Dw=document.querySelector(`.side .sr`),Ow={};function kw(){let e=yS.get($.id),t=e?.name??CS.get($.id)??XC?.caption??$.id,n=[];e?(n.push([`Status`,fS[e.status]]),e.maker&&n.push([`Made by`,e.maker])):XC?.total&&n.push([`Lineup`,`${XC.total} models`]),Ow.triangles&&n.push([`Triangles`,Ow.triangles]),Ow.size&&n.push([Ow.sizeName,Ow.size]),e?.note&&n.push([`Note`,e.note]);let r=nw(`h2`,``,t),i=nw(`p`,`sub`,e?[uS[e.category],e.family].join(` · `):XC?.total?`A lineup`:`Not in the library`),a=nw(`dl`);for(let[e,t]of n)a.append(nw(`dt`,``,e),nw(`dd`,``,t));let o=e?.source??(e?mS[e.category]:null);if(o){let e=nw(`button`,`source`,o);e.type=`button`,e.title=`Copy the path`,e.addEventListener(`click`,()=>navigator.clipboard?.writeText(o).catch(()=>{})),a.append(nw(`dt`,``,`Source`),nw(`dd`,``,``)),a.lastChild.append(e)}Ew.replaceChildren(r,i,a),Cw.firstChild.textContent=t,Cw.setAttribute(`aria-label`,`${t}: what it is, and the switches`),Dw.textContent!==t&&(Dw.textContent=t)}Cw.prepend(document.createTextNode(``));function Aw(){nS.set(`model`,$.id);for(let[e,t]of[[`side`,$.side],[`armed`,$.weapon===ES.OWN]])t?nS.set(e,``):nS.delete(e);let e=(e,t,n)=>t===n?nS.delete(e):nS.set(e,t);e(`weapon`,[ES.OWN,ES.NONE].includes($.weapon)?``:$.weapon,``),e(`page`,String($.page+1),`1`),e(`names`,$.names?``:`off`,``),e(`test`,$.test,RS.COLOUR),e(`edges`,$.edges,Dn.BOX),e(`fx`,$.fx,Lb.COMIC),e(`find`,rw.find,``),e(`cat`,rw.cat,pS),e(`status`,rw.status,pS),e(`fx-off`,zS.filter(e=>e!==wx.KNOCKOUT&&!VS(e)).join(`,`),``),e(`fx-layers-off`,US.filter(e=>!GS(e)).join(`,`),``),VS(wx.KNOCKOUT)?nS.set(`ko`,``):nS.delete(`ko`),history.replaceState(null,``,`?${nS}`.replaceAll(`=&`,`&`).replace(/=$/,``))}var jw=document.querySelector(`.switches`),Mw={},Nw=(e,t,n=YC)=>{let r=nw(`label`),i=nw(`input`);return i.type=`checkbox`,i.checked=$[t],i.addEventListener(`change`,()=>{$[t]=i.checked,Aw(),n()}),Mw[t]=i,r.append(i,e),r},Pw=(e,...t)=>{let n=nw(`fieldset`);return e&&n.append(nw(`legend`,``,e)),n.append(...t),n},Fw=(e,t,n)=>Pw(e,...Object.entries(n).map(([e,n])=>{let r=nw(`label`),i=nw(`input`);return i.type=`radio`,i.name=t,i.value=e,i.checked=$[t]===e,i.addEventListener(`change`,()=>{$[t]=e,Aw(),YC()}),r.append(i,n),r})),Iw=(e,...t)=>{let n=nw(`details`,`section`),r=nw(`summary`);return n.open=!0,r.innerHTML=ew,r.append(e),n.append(r,...t),n},Lw=Fw(`Test`,`test`,{[RS.COLOUR]:`Colour`,[RS.SILHOUETTE]:`Silhouette`,[RS.GRAY]:`Grey`}),Rw=Fw(`Edges`,`edges`,Wt),zw=nw(`small`,`why`,`People only`),Bw=nw(`select`);Bw.setAttribute(`aria-label`,`Weapon in hand`),Bw.append(new Option(`Their own, as their story has it`,ES.OWN),new Option(`None`,ES.NONE),..._S.map(([e,,t])=>{let n=nw(`optgroup`);return n.label=e,n.append(...t.map(([t,n])=>new Option(n===e?n:`${e} · ${n}`,t))),n})),Bw.value=$.weapon,Bw.addEventListener(`change`,()=>{$.weapon=Bw.value,Aw(),YC()});var Vw=Pw(`Weapon in hand`,Bw),Hw=nw(`small`,`why`,`People only`),Uw=nw(`small`,`why`,`People and weapons only`),Ww=Pw(`Effects`,...zS.map(e=>Nw(Tx[e],BS(e)))),Gw={[z_.RAYS]:`Rays`,[z_.WORDS]:`Comic words`},Kw=Pw(`On every effect`,...US.map(e=>Nw(Gw[e],WS(e)))),qw=nw(`details`,`looks`),Jw=nw(`summary`);Jw.innerHTML=ew,Jw.append(`Earlier looks`),qw.append(Jw,Fw(``,`fx`,Rb)),qw.open=$.fx!==Lb.COMIC;var Yw=nw(`small`,`why`);Yw.innerHTML=`<kbd>/</kbd> search · <kbd>[</kbd> <kbd>]</kbd> step · <kbd>S</kbd> side · <kbd>T</kbd> test · <kbd>N</kbd> names · <kbd>R</kbd> reset`,jw.append(Iw(`View`,Nw(`Side-on`,`side`),Nw(`Names over a lineup`,`names`,FC),Yw),Iw(`Check`,Lw,Rw,zw,Vw,Hw),Iw(`Effects`,Uw,Ww,Kw,qw));var Xw=document.querySelector(`.cost`),Zw=document.querySelector(`.pager`),[Qw,$w]=Zw.querySelectorAll(`button`),eT=Zw.querySelector(`.range`);Qw.innerHTML=tw,$w.innerHTML=ew;var tT=e=>{$.page+=e,Aw(),YC()};Qw.addEventListener(`click`,()=>tT(-1)),$w.addEventListener(`click`,()=>tT(1));function nT(e){let t=CC(),n=e.total?Math.ceil(e.total/t):1;if(Zw.hidden=n<2,Zw.hidden)return;let r=$.page*t+1;eT.textContent=`${r}–${Math.min(r+t-1,e.total)} of ${e.total}`,Qw.disabled=$.page===0,$w.disabled=$.page>=n-1}var rT=document.querySelector(`.labels`),iT=[],aT=new F;function oT(){if(rT.hidden=!$.names||!iT.length,!rT.hidden)for(let{el:e,at:t}of iT){aT.copy(t).project(MS);let n=(aT.x+1)/2*innerWidth,r=(1-aT.y)/2*innerHeight;e.style.transform=`translate(${n}px, ${r}px) translate(-50%, -100%)`,e.hidden=aT.z>1}}addEventListener(`keydown`,e=>{let t=e.key===`[`||e.key===`]`;if(e.metaKey||(e.ctrlKey||e.altKey)&&!t)return;let n=e.target.closest?.(`input:not([type="checkbox"], [type="radio"]), select, textarea`);if(e.key===`Escape`){n&&e.target.blur(),Tw();return}if(n)return;let r=(e,t=YC)=>{$[e]=!$[e],Mw[e].checked=$[e],Aw(),t()};switch(e.key.toLowerCase()){case`/`:e.preventDefault(),sT.matches||ww(`library`),sw.focus();break;case`[`:xw(-1);break;case`]`:xw(1);break;case`s`:r(`side`);break;case`n`:r(`names`,FC);break;case`t`:{let e=Object.values(RS);$.test=e[(e.indexOf($.test)+1)%e.length];for(let e of Lw.querySelectorAll(`input`))e.checked=e.value===$.test;Aw(),YC();break}case`r`:MS.position.set(Math.sin(AC)*Math.cos(jC),Math.sin(jC),Math.cos(AC)*Math.cos(jC)),YC()}});var sT=matchMedia(`(min-width: 700px)`);sT.addEventListener(`change`,()=>{Tw(),XC?.total&&($.page=Math.floor($.page*(sT.matches?3:8)/CC()),Aw(),YC())}),vw();var cT=()=>{AS.setSize(innerWidth,innerHeight,!1),MS.aspect=innerWidth/innerHeight,MS.updateProjectionMatrix()};cT(),YC(),addEventListener(`resize`,()=>{cT(),FC(),XC&&!XC.unknown&&ZC(XC)});var lT=0,uT=0,dT=0,fT=performance.now(),pT=``;AS.setAnimationLoop(()=>{MC.update();let e=performance.now();e-fT>=1e3&&(dT=uT,uT=0,fT=e,mT());let t=VC.length>0&&!NC;if(!PC&&!t)return;PC=!1;let n=NC?1.2:e/1e3;for(let e of VC)e(n);let r=$.test===RS.SILHOUETTE;jS.overrideMaterial=r?IS:null;for(let e of HC)e.visible=!r;FS.ink=!r,LS.visible=!r&&!qC,qC&&(qC.visible=!r),$S?.update(MS.position.x,MS.position.z),AS.info.reset(),FS.render(jS,MS),oT(),lT+=(performance.now()-e-lT)*.2,uT++,window.__drawn=!0});function mT(){let{calls:e,triangles:t}=AS.info.render,n=`${e} draw calls · ${t.toLocaleString(`en`)} triangles · ${dT} draws/s · ${lT.toFixed(1)} ms each`;n!==pT&&(Xw.textContent=pT=n)}