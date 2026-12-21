import{$ as e,A as t,Ai as n,B as r,Bi as i,Bn as a,Bt as o,C as s,Ci as c,Cr as l,Ct as u,D as d,Di as f,Dt as p,E as m,Et as h,F as g,Fi as _,Ft as v,Gi as y,Gn as b,Gt as x,H as S,Hi as C,Hn as w,Ht as T,I as E,Ii as D,In as O,It as k,J as A,Ji as ee,Jn as j,Jt as te,Ki as ne,Kn as M,Kt as re,L as N,Li as ie,Ln as ae,M as P,Mi as oe,Mn as se,Mt as ce,N as le,Nt as ue,O as de,Ot as fe,P as pe,Pi as me,Pn as he,Pt as ge,Q as _e,Qi as ve,Qt as ye,R as be,Ri as xe,Rn as F,Rt as Se,S as Ce,Si as we,Sr as Te,St as Ee,T as I,Tn as De,Tt as Oe,U as ke,Un as Ae,Ut as je,V as L,Vn as Me,Vt as Ne,W as Pe,Wi as Fe,X as R,Xi as Ie,Xn as Le,Xt as z,Y as B,Yi as V,Yn as Re,Yt as ze,Z as Be,Zi as Ve,Zn as He,Zt as Ue,_ as We,_n as Ge,_t as Ke,a as qe,aa as Je,an as Ye,ar as Xe,at as Ze,b as Qe,bi as $e,bn as et,bt as tt,c as nt,ca as rt,cn as it,cr as at,ct as ot,d as st,da as ct,dn as lt,dr as ut,dt,ea as ft,ei as pt,er as mt,et as ht,f as gt,fa as _t,fi as vt,fn as yt,fr as bt,ft as xt,g as St,gr as Ct,gt as wt,h as Tt,hn as Et,ht as Dt,i as Ot,ia as kt,ii as At,in as jt,ir as Mt,it as Nt,j as Pt,jn as Ft,k as It,ki as Lt,kt as Rt,l as zt,ln as Bt,lr as Vt,lt as Ht,m as Ut,ma as Wt,mn as Gt,mt as Kt,n as qt,na as Jt,ni as Yt,nn as Xt,nr as Zt,nt as Qt,o as $t,oi as en,on as tn,or as nn,ot as rn,pa as an,pi as on,pr as sn,pt as cn,q as ln,qi as un,qn as H,qt as dn,r as fn,ra as pn,ri as mn,rn as hn,rr as gn,rt as _n,s as vn,sa as yn,si as bn,sn as xn,sr as Sn,st as Cn,t as wn,ta as Tn,ti as En,tn as Dn,tt as On,u as kn,ua as An,ui as jn,ur as Mn,ut as Nn,v as Pn,vi as Fn,vn as In,vr as Ln,vt as Rn,w as zn,wi as Bn,wn as Vn,wt as Hn,x as Un,xi as Wn,xn as Gn,xt as Kn,y as qn,yi as Jn,yn as Yn,yt as Xn,z as Zn,zi as Qn,zn as $n,zt as er}from"./people-model-CkdTayD9.js";function tr(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function nr(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var U={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},W={common:{diffuse:{value:new T(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new b},alphaMap:{value:null},alphaMapTransform:{value:new b},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new b}},envmap:{envMap:{value:null},envMapRotation:{value:new b},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new b}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new b}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new b},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new b},normalScale:{value:new ee(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new b},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new b}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new b}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new b}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new T(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new T(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new b},alphaTest:{value:0},uvTransform:{value:new b}},sprite:{diffuse:{value:new T(16777215)},opacity:{value:1},center:{value:new ee(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new b},alphaMap:{value:null},alphaMapTransform:{value:new b},alphaTest:{value:0}}},rr={basic:{uniforms:ct([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.fog]),vertexShader:U.meshbasic_vert,fragmentShader:U.meshbasic_frag},lambert:{uniforms:ct([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.fog,W.lights,{emissive:{value:new T(0)},envMapIntensity:{value:1}}]),vertexShader:U.meshlambert_vert,fragmentShader:U.meshlambert_frag},phong:{uniforms:ct([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.fog,W.lights,{emissive:{value:new T(0)},specular:{value:new T(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:U.meshphong_vert,fragmentShader:U.meshphong_frag},standard:{uniforms:ct([W.common,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.roughnessmap,W.metalnessmap,W.fog,W.lights,{emissive:{value:new T(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:U.meshphysical_vert,fragmentShader:U.meshphysical_frag},toon:{uniforms:ct([W.common,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.gradientmap,W.fog,W.lights,{emissive:{value:new T(0)}}]),vertexShader:U.meshtoon_vert,fragmentShader:U.meshtoon_frag},matcap:{uniforms:ct([W.common,W.bumpmap,W.normalmap,W.displacementmap,W.fog,{matcap:{value:null}}]),vertexShader:U.meshmatcap_vert,fragmentShader:U.meshmatcap_frag},points:{uniforms:ct([W.points,W.fog]),vertexShader:U.points_vert,fragmentShader:U.points_frag},dashed:{uniforms:ct([W.common,W.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:U.linedashed_vert,fragmentShader:U.linedashed_frag},depth:{uniforms:ct([W.common,W.displacementmap]),vertexShader:U.depth_vert,fragmentShader:U.depth_frag},normal:{uniforms:ct([W.common,W.bumpmap,W.normalmap,W.displacementmap,{opacity:{value:1}}]),vertexShader:U.meshnormal_vert,fragmentShader:U.meshnormal_frag},sprite:{uniforms:ct([W.sprite,W.fog]),vertexShader:U.sprite_vert,fragmentShader:U.sprite_frag},background:{uniforms:{uvTransform:{value:new b},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:U.background_vert,fragmentShader:U.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new b}},vertexShader:U.backgroundCube_vert,fragmentShader:U.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:U.cube_vert,fragmentShader:U.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:U.equirect_vert,fragmentShader:U.equirect_frag},distance:{uniforms:ct([W.common,W.displacementmap,{referencePosition:{value:new V},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:U.distance_vert,fragmentShader:U.distance_frag},shadow:{uniforms:ct([W.lights,W.fog,{color:{value:new T(0)},opacity:{value:1}}]),vertexShader:U.shadow_vert,fragmentShader:U.shadow_frag}};rr.physical={uniforms:ct([rr.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new b},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new b},clearcoatNormalScale:{value:new ee(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new b},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new b},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new b},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new b},sheen:{value:0},sheenColor:{value:new T(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new b},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new b},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new b},transmissionSamplerSize:{value:new ee},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new b},attenuationDistance:{value:0},attenuationColor:{value:new T(0)},specularColor:{value:new T(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new b},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new b},anisotropyVector:{value:new ee},anisotropyMap:{value:null},anisotropyMapTransform:{value:new b}}]),vertexShader:U.meshphysical_vert,fragmentShader:U.meshphysical_frag};var ir={r:0,b:0,g:0},ar=new M,or=new b;or.set(-1,0,0,0,1,0,0,0,1);function sr(e,t,n,r,i,a){let o=new T(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new H(new ge(1,1,1),new Wn({name:`BackgroundCubeMaterial`,uniforms:Tn(rr.backgroundCube.uniforms),vertexShader:rr.backgroundCube.vertexShader,fragmentShader:rr.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(ar.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(or),l.material.toneMapped=je.getTransfer(i.colorSpace)!==Jn,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new H(new sn(2,2),new Wn({name:`BackgroundMaterial`,uniforms:Tn(rr.background.uniforms),vertexShader:rr.background.vertexShader,fragmentShader:rr.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=je.getTransfer(i.colorSpace)!==Jn,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(ir,rt(e)),n.buffers.color.setClear(ir.r,ir.g,ir.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function cr(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function lr(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s}function ur(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(an(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),f=n.logarithmicDepthBuffer===!0&&d===!1;n.reversedDepthBuffer===!0&&d===!1&&an(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&d===!0&&an(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function dr(e){let t=this,n=null,r=0,i=!1,a=!1,o=new bt,s=new b,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var fr=class extends ve{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new te(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new ge(5,5,5),i=new Wn({name:`CubemapFromEquirect`,uniforms:Tn(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new H(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=ae),new re(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},pr=256,mr=3,hr=20,gr=256,_r=16,vr=3,yr=new V,br=new T,xr=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new re(1,10,null),this._boxMesh=new H(new ge(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=yr}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(br));let h=new re(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Or(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Dr(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(pr,Je(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?pr:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=Sr(e,!1,!1),n=Math.log2(e)-mr;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Sr(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=Or()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Dr()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=wr(),this._integrationMaterial=Tr());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/_r);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-vr)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(gr*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Er());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function Sr(e,t,n){return new fr(e,{minFilter:F,generateMipmaps:t,type:Yn,colorSpace:a,depthBuffer:n})}function Cr(e,t,n){return new Wn({name:e,uniforms:t,vertexShader:U.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function wr(){return Cr(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${gr}u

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
	`)}function Tr(){return Cr(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:_r}},`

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
	`)}function Er(){return Cr(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${hr}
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
	`)}function Dr(){return Cr(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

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
	`)}function Or(){return Cr(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function kr(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n)){let e=t.get(n).texture;return s(e,n.mapping)}{let r=n.image;if(r&&r.height>0){let i=new fr(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new xr(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new xr(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function Ar(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&Wt(`WebGLRenderer: `+e+` extension not supported.`),t}}}function jr(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t}function u(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function d(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?xe:ie)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}function f(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&d(e)}else d(e);return a.get(e)}function p(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}return{get:l,update:u,getWireframeAttribute:f,dispose:p}}function Mr(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function Nr(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:kt(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function Pr(e,t,n){let r=new WeakMap,i=new Ie;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new Ue(h,p,m,u);g.type=yt,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new ee(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function Fr(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var Ir={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function Lr(e,t,n,r,i,a){let o=new ve(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new k;u.setAttribute(`position`,new lt([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new lt([0,2,0,0,2,0],2));let d=new Yt({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new H(u,d),p=new Vt(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new ve(t,n,{type:Yn,depthBuffer:!1,stencilBuffer:!1}),c=new ve(t,n,{type:Yn,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new hn(t,n),a===!0&&(l.format=Xt,l.type=C)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e,t){e.toneMapping=_,g=!0;let n=o,r=s;for(let i=0;i<y.length;i++){let a=y[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},je.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=Ir[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var Rr=new oe,zr=new hn(1,1),Br=new dn(1),Vr=new Ue,Hr=new z,Ur=new te,Wr=[],Gr=[],Kr=new Float32Array(16),qr=new Float32Array(9),Jr=new Float32Array(4);function Yr(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=Wr[i];if(a===void 0&&(a=new Float32Array(i),Wr[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function Xr(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function Zr(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function Qr(e,t){let n=Gr[t];n===void 0&&(n=new Int32Array(t),Gr[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function $r(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function ei(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Xr(n,t))return;e.uniform2fv(this.addr,t),Zr(n,t)}}function ti(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(Xr(n,t))return;e.uniform3fv(this.addr,t),Zr(n,t)}}function ni(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Xr(n,t))return;e.uniform4fv(this.addr,t),Zr(n,t)}}function ri(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Xr(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),Zr(n,t)}else{if(Xr(n,r))return;Jr.set(r),e.uniformMatrix2fv(this.addr,!1,Jr),Zr(n,r)}}function ii(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Xr(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),Zr(n,t)}else{if(Xr(n,r))return;qr.set(r),e.uniformMatrix3fv(this.addr,!1,qr),Zr(n,r)}}function ai(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Xr(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),Zr(n,t)}else{if(Xr(n,r))return;Kr.set(r),e.uniformMatrix4fv(this.addr,!1,Kr),Zr(n,r)}}function oi(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function si(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Xr(n,t))return;e.uniform2iv(this.addr,t),Zr(n,t)}}function ci(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Xr(n,t))return;e.uniform3iv(this.addr,t),Zr(n,t)}}function li(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Xr(n,t))return;e.uniform4iv(this.addr,t),Zr(n,t)}}function ui(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function di(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Xr(n,t))return;e.uniform2uiv(this.addr,t),Zr(n,t)}}function fi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Xr(n,t))return;e.uniform3uiv(this.addr,t),Zr(n,t)}}function pi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Xr(n,t))return;e.uniform4uiv(this.addr,t),Zr(n,t)}}function mi(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function hi(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_2D_SHADOW?mi(zr):Rr,n.setTexture2D(t||a,i)}function gi(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||Hr,i)}function _i(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_CUBE_SHADOW?mi(Br):Ur,n.setTextureCube(t||a,i)}function vi(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||Vr,i)}function yi(e){switch(e){case 5126:return $r;case 35664:return ei;case 35665:return ti;case 35666:return ni;case 35674:return ri;case 35675:return ii;case 35676:return ai;case 5124:case 35670:return oi;case 35667:case 35671:return si;case 35668:case 35672:return ci;case 35669:case 35673:return li;case 5125:return ui;case 36294:return di;case 36295:return fi;case 36296:return pi;case 35678:case 36198:case 36298:case 36306:case 35682:return hi;case 35679:case 36299:case 36307:return gi;case 35680:case 36300:case 36308:case 36293:return _i;case 36289:case 36303:case 36311:case 36292:return vi}}function bi(e,t){e.uniform1fv(this.addr,t)}function xi(e,t){let n=Yr(t,this.size,2);e.uniform2fv(this.addr,n)}function Si(e,t){let n=Yr(t,this.size,3);e.uniform3fv(this.addr,n)}function Ci(e,t){let n=Yr(t,this.size,4);e.uniform4fv(this.addr,n)}function wi(e,t){let n=Yr(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function Ti(e,t){let n=Yr(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function Ei(e,t){let n=Yr(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function Di(e,t){e.uniform1iv(this.addr,t)}function Oi(e,t){e.uniform2iv(this.addr,t)}function ki(e,t){e.uniform3iv(this.addr,t)}function Ai(e,t){e.uniform4iv(this.addr,t)}function ji(e,t){e.uniform1uiv(this.addr,t)}function Mi(e,t){e.uniform2uiv(this.addr,t)}function Ni(e,t){e.uniform3uiv(this.addr,t)}function Pi(e,t){e.uniform4uiv(this.addr,t)}function Fi(e,t,n){let r=this.cache,i=t.length,a=Qr(n,i);Xr(r,a)||(e.uniform1iv(this.addr,a),Zr(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?mi(zr):Rr;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function Ii(e,t,n){let r=this.cache,i=t.length,a=Qr(n,i);Xr(r,a)||(e.uniform1iv(this.addr,a),Zr(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||Hr,a[e])}function Li(e,t,n){let r=this.cache,i=t.length,a=Qr(n,i);Xr(r,a)||(e.uniform1iv(this.addr,a),Zr(r,a));let o;o=this.type===e.SAMPLER_CUBE_SHADOW?mi(Br):Ur;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function Ri(e,t,n){let r=this.cache,i=t.length,a=Qr(n,i);Xr(r,a)||(e.uniform1iv(this.addr,a),Zr(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||Vr,a[e])}function zi(e){switch(e){case 5126:return bi;case 35664:return xi;case 35665:return Si;case 35666:return Ci;case 35674:return wi;case 35675:return Ti;case 35676:return Ei;case 5124:case 35670:return Di;case 35667:case 35671:return Oi;case 35668:case 35672:return ki;case 35669:case 35673:return Ai;case 5125:return ji;case 36294:return Mi;case 36295:return Ni;case 36296:return Pi;case 35678:case 36198:case 36298:case 36306:case 35682:return Fi;case 35679:case 36299:case 36307:return Ii;case 35680:case 36300:case 36308:case 36293:return Li;case 36289:case 36303:case 36311:case 36292:return Ri}}var Bi=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=yi(t.type)}},Vi=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=zi(t.type)}},Hi=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},Ui=/(\w+)(\])?(\[|\.)?/g;function Wi(e,t){e.seq.push(t),e.map[t.id]=t}function Gi(e,t,n){let r=e.name,i=r.length;for(Ui.lastIndex=0;;){let a=Ui.exec(r),o=Ui.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Wi(n,l===void 0?new Bi(s,e,t):new Vi(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new Hi(s),Wi(n,e)),n=e}}}var Ki=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);Gi(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function qi(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var Ji=37297,Yi=0;function Xi(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var Zi=new b;function Qi(e){je._getMatrix(Zi,je.workingColorSpace,e);let t=`mat3( ${Zi.elements.map(e=>e.toFixed(4))} )`;switch(je.getTransfer(e)){case Me:return[t,`LinearTransferOETF`];case Jn:return[t,`sRGBTransferOETF`];default:return an(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function $i(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+Xi(e.getShaderSource(t),r)}return i}function ea(e,t){let n=Qi(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}var ta={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function na(e,t){let n=ta[t];return n===void 0?(an(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var ra=new V;function ia(){return je.getLuminanceCoefficients(ra),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${ra.x.toFixed(4)}, ${ra.y.toFixed(4)}, ${ra.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function aa(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(ca).join(`
`)}function oa(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function sa(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function ca(e){return e!==``}function la(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function ua(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var da=/^[ \t]*#include +<([\w\d./]+)>/gm;function fa(e){return e.replace(da,pa)}function pa(e,t){let n=U[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return fa(n)}var ma=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function ha(e){return e.replace(ma,ga)}function ga(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function _a(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var va={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function ya(e){return va[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var ba={302:`ENVMAP_MODE_REFRACTION`};function xa(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:ba[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var Sa={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function Ca(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:Sa[e.combine]||`ENVMAP_BLENDING_NONE`}function wa(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=ya(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=xa(n),d=Ca(n),f=aa(n),p=oa(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(ca).join(`
`),h.length>0&&(h+=`
`),g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(ca).join(`
`),g.length>0&&(g+=`
`)):(h=[_a(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(ca).join(`
`),g=[_a(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:U.tonemapping_pars_fragment,n.toneMapping===0?``:na(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,U.colorspace_pars_fragment,ea(`linearToOutputTexel`,n.outputColorSpace),ia(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(ca).join(`
`)),o=fa(o),o=la(o,n),o=ua(o,n),s=fa(s),s=la(s,n),s=ua(s,n),o=ha(o),s=ha(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=qi(i,i.VERTEX_SHADER,v),x=qi(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=$i(i,b,`vertex`),n=$i(i,x,`fragment`);kt(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):an(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new Ki(i,m),w=sa(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,Ji)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=Yi++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var Ta=0,Ea=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Da(e),t.set(e,n)),n}},Da=class{constructor(e){this.id=Ta++,this.code=e,this.usedTimes=0}};function Oa(e){return e===1030||e===37490||e===36285}function ka(e,t,n,r,i,a){let o=new se,s=new Ea,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(i,o,l,u,m,h){let g=u.fog,_=m.geometry,v=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,b=t.get(i.envMap||v,y),x=f[i.type],S=r.precision;i.precision!==null&&(S=r.getMaxPrecision(i.precision),S!==i.precision&&an(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,S,`instead.`));let C=_.morphAttributes.position||_.morphAttributes.normal||_.morphAttributes.color,w=C===void 0?0:C.length,T=0;_.morphAttributes.position!==void 0&&(T=1),_.morphAttributes.normal!==void 0&&(T=2),_.morphAttributes.color!==void 0&&(T=3);let E,D,O,k;if(x){let e=rr[x];E=e.vertexShader,D=e.fragmentShader}else{E=i.vertexShader,D=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),O=e.id,k=t.id}let A=e.getRenderTarget(),ee=e.state.buffers.depth.getReversed(),j=m.isInstancedMesh===!0,te=m.isBatchedMesh===!0,ne=!!i.map,M=!!i.matcap,re=!!b,N=re&&b.isPMREMTexture===!0,ie=!!i.aoMap,ae=!!i.lightMap,P=!!i.bumpMap&&i.wireframe===!1,oe=!!i.normalMap,se=!!i.displacementMap,ce=!!i.emissiveMap,le=!!i.metalnessMap,ue=!!i.roughnessMap,de=i.anisotropy>0,fe=i.clearcoat>0,pe=i.diffuseRoughness>0,me=i.dispersion>0,he=i.retroreflectivity>0,ge=i.iridescence>0,_e=i.sheen>0,ve=i.transmission>0,ye=de&&!!i.anisotropyMap,be=fe&&!!i.clearcoatMap,xe=fe&&!!i.clearcoatNormalMap,F=fe&&!!i.clearcoatRoughnessMap,Se=pe&&!!i.diffuseRoughnessMap,Ce=ge&&!!i.iridescenceMap,we=ge&&!!i.iridescenceThicknessMap,Te=_e&&!!i.sheenColorMap,Ee=_e&&!!i.sheenRoughnessMap,I=!!i.specularMap,De=!!i.specularColorMap,Oe=!!i.specularIntensityMap,ke=ve&&!!i.transmissionMap,Ae=ve&&!!i.thicknessMap,L=!!i.gradientMap,Me=!!i.alphaMap,Ne=i.alphaTest>0,Pe=!!i.alphaHash,Fe=!!i.extensions,R=0;i.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(R=e.toneMapping);let Ie=N?b.isCompressedCubeTexture?b.image[0].mipmaps:b.mipmaps:null,Le={shaderID:x,shaderType:i.type,shaderName:i.name,vertexShader:E,fragmentShader:D,defines:i.defines,customVertexShaderID:O,customFragmentShaderID:k,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:S,batching:te,batchingColor:te&&m._colorsTexture!==null,instancing:j,instancingColor:j&&m.instanceColor!==null,instancingMorph:j&&m.morphTexture!==null,outputColorSpace:A===null?e.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:je.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:ne,matcap:M,envMap:re,envMapMode:re&&b.mapping,envMapPMREM:N,envMapMaxLod:N?Ie.length-1:null,envMapSize:N?Ie[0].width:null,aoMap:ie,lightMap:ae,bumpMap:P,normalMap:oe,displacementMap:se,emissiveMap:ce,normalMapObjectSpace:oe&&i.normalMapType===1,normalMapTangentSpace:oe&&i.normalMapType===0,packedNormalMap:oe&&i.normalMapType===0&&Oa(i.normalMap.format),metalnessMap:le,roughnessMap:ue,anisotropy:de,anisotropyMap:ye,clearcoat:fe,clearcoatMap:be,clearcoatNormalMap:xe,clearcoatRoughnessMap:F,diffuseRoughness:pe,diffuseRoughnessMap:Se,dispersion:me,retroreflection:he,iridescence:ge,iridescenceMap:Ce,iridescenceThicknessMap:we,sheen:_e,sheenColorMap:Te,sheenRoughnessMap:Ee,specularMap:I,specularColorMap:De,specularIntensityMap:Oe,transmission:ve,transmissionMap:ke,thicknessMap:Ae,gradientMap:L,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:Me,alphaTest:Ne,alphaHash:Pe,combine:i.combine,mapUv:ne&&p(i.map.channel),aoMapUv:ie&&p(i.aoMap.channel),lightMapUv:ae&&p(i.lightMap.channel),bumpMapUv:P&&p(i.bumpMap.channel),normalMapUv:oe&&p(i.normalMap.channel),displacementMapUv:se&&p(i.displacementMap.channel),emissiveMapUv:ce&&p(i.emissiveMap.channel),metalnessMapUv:le&&p(i.metalnessMap.channel),roughnessMapUv:ue&&p(i.roughnessMap.channel),anisotropyMapUv:ye&&p(i.anisotropyMap.channel),clearcoatMapUv:be&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:xe&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:F&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Se&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:Ce&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:we&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:Te&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:Ee&&p(i.sheenRoughnessMap.channel),specularMapUv:I&&p(i.specularMap.channel),specularColorMapUv:De&&p(i.specularColorMap.channel),specularIntensityMapUv:Oe&&p(i.specularIntensityMap.channel),transmissionMapUv:ke&&p(i.transmissionMap.channel),thicknessMapUv:Ae&&p(i.thicknessMap.channel),alphaMapUv:Me&&p(i.alphaMap.channel),vertexTangents:!!_.attributes.tangent&&(oe||de),vertexNormals:!!_.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!_.attributes.color&&_.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!_.attributes.uv&&(ne||Me),fog:!!g,useFog:i.fog===!0,fogExp2:!!g&&g.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||_.attributes.normal===void 0&&oe===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:ee,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:_.attributes.position!==void 0,morphTargets:_.morphAttributes.position!==void 0,morphNormals:_.morphAttributes.normal!==void 0,morphColors:_.morphAttributes.color!==void 0,morphTargetsCount:w,morphTextureStride:T,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:R,decodeVideoTexture:ne&&i.map.isVideoTexture===!0&&je.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:ce&&i.emissiveMap.isVideoTexture===!0&&je.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Fe&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Fe&&i.extensions.multiDraw===!0||te)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Le.vertexUv1s=c.has(1),Le.vertexUv2s=c.has(2),Le.vertexUv3s=c.has(3),c.clear(),Le}function h(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(g(n,t),_(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function g(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function _(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function v(e){let t=f[e.type],n;if(t){let e=rr[t];n=Qn.clone(e.uniforms)}else n=e.uniforms;return n}function y(t,n){let r=u.get(n);return r===void 0?(r=new wa(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function b(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function x(e){s.remove(e)}function S(){s.dispose()}return{getParameters:m,getProgramCacheKey:h,getUniforms:v,acquireProgram:y,releaseProgram:b,releaseShaderCache:x,programs:l,dispose:S}}function Aa(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function ja(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Ma(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Na(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||ja),r.length>1&&r.sort(t||Ma),i.length>1&&i.sort(t||Ma)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function Pa(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new Na,e.set(t,[i])):n>=r.length?(i=new Na,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function Fa(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new V,color:new T};break;case`SpotLight`:n={position:new V,direction:new V,color:new T,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new V,color:new T,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new V,skyColor:new T,groundColor:new T};break;case`RectAreaLight`:n={color:new T,position:new V,halfWidth:new V,halfHeight:new V}}return e[t.id]=n,n}}}function Ia(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ee};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ee};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ee,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var La=0;function Ra(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function za(e){let t=new Fa,n=Ia(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new V);let i=new V,a=new M,o=new M;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(Ra);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=W.LTC_FLOAT_1,r.rectAreaLTC2=W.LTC_FLOAT_2):(r.rectAreaLTC1=W.LTC_HALF_1,r.rectAreaLTC2=W.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=La++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function Ba(e){let t=new za(e),n=[],r=[],i=[];function a(e){u.camera=e,n.length=0,r.length=0,i.length=0}function o(e){e.isLightProbeGrid?i.push(e):n.push(e)}function s(e){r.push(e)}function c(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)}function l(e){t.setupView(n,e)}let u={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:u,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:s}}function Va(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new Ba(e),t.set(n,[a])):r>=i.length?(a=new Ba(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var Ha=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Ua=`uniform sampler2D shadow_pass;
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
}`,Wa=[new V(1,0,0),new V(-1,0,0),new V(0,1,0),new V(0,-1,0),new V(0,0,1),new V(0,0,-1)],Ga=[new V(0,-1,0),new V(0,-1,0),new V(0,0,1),new V(0,0,-1),new V(0,-1,0),new V(0,-1,0)],Ka=new M,qa=new V,Ja=new V;function Ya(e,t,n){let r=new Gt,i=new ee,a=new ee,o=new Ie,s=new Re,c=new Le,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new Wn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new ee},radius:{value:4}},vertexShader:Ha,fragmentShader:Ua}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new k;m.setAttribute(`position`,new v(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new H(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(an(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){an(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){an(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new ve(i.x,i.y,{format:pt,type:Yn,minFilter:ae,magFilter:ae,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new hn(i.x,i.y,yt),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=Dn,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=Xe,d.map.depthTexture.magFilter=Xe}else l.isPointLight?(d.map=new fr(i.x),d.map.depthTexture=new dn(i.x,Fe)):(d.map=new ve(i.x,i.y),d.map.depthTexture=new hn(i.x,i.y,Fe)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=Dn,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=ae,d.map.depthTexture.magFilter=ae):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=Xe,d.map.depthTexture.magFilter=Xe);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let _=d.camera.layers.mask&4294967294?d.camera.layers:s.layers;for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),qa.setFromMatrixPosition(l.matrixWorld),e.position.copy(qa),Ja.copy(e.position),Ja.add(Wa[t]),e.up.copy(Ga[t]),e.lookAt(Ja),e.updateMatrixWorld(),n.makeTranslation(-qa.x,-qa.y,-qa.z),Ka.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(Ka,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),x(n,s,i,l,_,this.type)}d.isPointLightShadow!==!0&&this.type===3&&y(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function y(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new ve(i.x,i.y,{format:pt,type:Yn}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function b(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,S)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function x(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=b(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=b(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)x(l[e],i,a,o,s,c)}function S(e){e.target.removeEventListener(`dispose`,S);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function Xa(e,t){function n(){let t=!1,n=new Ie,r=null,i=new Ie(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?ue(e.DEPTH_TEST):de(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=vt[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?ue(e.STENCIL_TEST):de(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c={},l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new T(0,0,0),E=0,D=!1,O=null,k=null,A=null,ee=null,j=null,te=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),ne=!1,M=0,re=e.getParameter(e.VERSION);re.indexOf(`WebGL`)===-1?re.indexOf(`OpenGL ES`)!==-1&&(M=parseFloat(/^OpenGL ES (\d)/.exec(re)[1]),ne=M>=2):(M=parseFloat(/^WebGL (\d)/.exec(re)[1]),ne=M>=1);let N=null,ie={},ae=e.getParameter(e.SCISSOR_BOX),P=e.getParameter(e.VIEWPORT),oe=new Ie().fromArray(ae),se=new Ie().fromArray(P);function ce(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let le={};le[e.TEXTURE_2D]=ce(e.TEXTURE_2D,e.TEXTURE_2D,1),le[e.TEXTURE_CUBE_MAP]=ce(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),le[e.TEXTURE_2D_ARRAY]=ce(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),le[e.TEXTURE_3D]=ce(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),ue(e.DEPTH_TEST),o.setFunc(3),ye(!1),be(1),ue(e.CULL_FACE),_e(0);function ue(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function de(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function fe(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function pe(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function me(t){return h!==t&&(e.useProgram(t),h=t,!0)}let he={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};he[103]=e.MIN,he[104]=e.MAX;let ge={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function _e(t,n,r,i,a,o,s,c,l,u){if(t===0)g===!0&&(de(e.BLEND),g=!1);else if(g===!1&&(ue(e.BLEND),g=!0),t!==5){if(t!==_||u!==D){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:kt(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:kt(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:kt(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:kt(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),E=0,_=t,D=u}}else a||=n,o||=r,s||=i,(n!==v||a!==x)&&(e.blendEquationSeparate(he[n],he[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(ge[r],ge[i],ge[o],ge[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==E)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),E=l),_=t,D=!1}function ve(t,n){t.side===2?de(e.CULL_FACE):ue(e.CULL_FACE);let r=t.side===1;n&&(r=!r),ye(r),t.blending===1&&t.transparent===!1?_e(0):_e(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),F(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?ue(e.SAMPLE_ALPHA_TO_COVERAGE):de(e.SAMPLE_ALPHA_TO_COVERAGE)}function ye(t){O!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),O=t)}function be(t){t===0?de(e.CULL_FACE):(ue(e.CULL_FACE),t!==k&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),k=t}function xe(t){t!==A&&(ne&&e.lineWidth(t),A=t)}function F(t,n,r){t?(ue(e.POLYGON_OFFSET_FILL),(ee!==n||j!==r)&&(ee=n,j=r,o.getReversed()&&(n=-n,r=-r),e.polygonOffset(n,r))):de(e.POLYGON_OFFSET_FILL)}function Se(t){t?ue(e.SCISSOR_TEST):de(e.SCISSOR_TEST)}function Ce(t){t===void 0&&(t=e.TEXTURE0+te-1),N!==t&&(e.activeTexture(t),N=t)}function we(t,n,r){r===void 0&&(r=N===null?e.TEXTURE0+te-1:N);let i=ie[r];i===void 0&&(i={type:void 0,texture:void 0},ie[r]=i),(i.type!==t||i.texture!==n)&&(N!==r&&(e.activeTexture(r),N=r),e.bindTexture(t,n||le[t]),i.type=t,i.texture=n)}function Te(){let t=ie[N];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function Ee(){try{e.compressedTexImage2D(...arguments)}catch(e){kt(`WebGLState:`,e)}}function I(){try{e.compressedTexImage3D(...arguments)}catch(e){kt(`WebGLState:`,e)}}function De(){try{e.texSubImage2D(...arguments)}catch(e){kt(`WebGLState:`,e)}}function Oe(){try{e.texSubImage3D(...arguments)}catch(e){kt(`WebGLState:`,e)}}function ke(){try{e.compressedTexSubImage2D(...arguments)}catch(e){kt(`WebGLState:`,e)}}function Ae(){try{e.compressedTexSubImage3D(...arguments)}catch(e){kt(`WebGLState:`,e)}}function je(){try{e.texStorage2D(...arguments)}catch(e){kt(`WebGLState:`,e)}}function L(){try{e.texStorage3D(...arguments)}catch(e){kt(`WebGLState:`,e)}}function Me(){try{e.texImage2D(...arguments)}catch(e){kt(`WebGLState:`,e)}}function Ne(){try{e.texImage3D(...arguments)}catch(e){kt(`WebGLState:`,e)}}function Pe(t){return d[t]===void 0?e.getParameter(t):d[t]}function Fe(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function R(t){oe.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),oe.copy(t))}function Le(t){se.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),se.copy(t))}function z(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))}function B(t,n,r){let i=l.get(n).get(t);c[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),c[i]=r)}function V(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},N=null,ie={},f={},c={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new T(0,0,0),E=0,D=!1,O=null,k=null,A=null,ee=null,j=null,oe.set(0,0,e.canvas.width,e.canvas.height),se.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:ue,disable:de,bindFramebuffer:fe,drawBuffers:pe,useProgram:me,setBlending:_e,setMaterial:ve,setFlipSided:ye,setCullFace:be,setLineWidth:xe,setPolygonOffset:F,setScissorTest:Se,activeTexture:Ce,bindTexture:we,unbindTexture:Te,compressedTexImage2D:Ee,compressedTexImage3D:I,texImage2D:Me,texImage3D:Ne,pixelStorei:Fe,getParameter:Pe,updateUBOMapping:z,uniformBlockBinding:B,texStorage2D:je,texStorage3D:L,texSubImage2D:De,texSubImage3D:Oe,compressedTexSubImage2D:ke,compressedTexSubImage3D:Ae,scissor:R,viewport:Le,reset:V}}function Za(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new ee,u=new WeakMap,d=new Set,f,p=new WeakMap,m=new Set,h=new FinalizationRegistry(e=>m.delete(e)),g=!1;try{g=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function _(e,t){return g?new OffscreenCanvas(e,t):pn(`canvas`)}function v(e,t,n){let r=1,i=Fe(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=_(n,a));let o=t?_(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),an(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&an(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function y(e){return e.generateMipmaps}function b(t){e.generateMipmap(t)}function x(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function S(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];an(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||an(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?Me:je.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function C(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,an(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function w(e,t){return y(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function T(e){let t=new WeakRef(e);r.get(e).__ref=t,m.add(t),h.register(e,t,t)}function E(e){let t=r.get(e).__ref;t!==void 0&&(m.delete(t),h.unregister(t))}function D(e){k(e.target)}function O(e){A(e.target)}function k(e){e.removeEventListener(`dispose`,D),E(e),te(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function A(e){e.removeEventListener(`dispose`,O),E(e),M(e)}function j(){for(let e of m){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?A(t):k(t))}m.clear(),d.clear()}function te(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&ne(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function ne(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function M(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&k(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let re=0;function N(){re=0}function ie(){return re}function P(e){re=e}function oe(){let e=re;return e>=i.maxTextures&&an(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),re+=1,e}function se(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function ce(t,i){let a=r.get(t);if(t.isVideoTexture&&L(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)an(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)an(`WebGLRenderer: Texture marked for update but image is incomplete`);else{ye(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function le(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ye(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))}function ue(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ye(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)}function de(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?be(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let fe={[jn]:e.REPEAT,[Ne]:e.CLAMP_TO_EDGE,[Mt]:e.MIRRORED_REPEAT},pe={[Xe]:e.NEAREST,[Sn]:e.NEAREST_MIPMAP_NEAREST,[nn]:e.NEAREST_MIPMAP_LINEAR,[ae]:e.LINEAR,[$n]:e.LINEAR_MIPMAP_NEAREST,[F]:e.LINEAR_MIPMAP_LINEAR},me={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function he(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&an(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,fe[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,fe[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,fe[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,pe[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,pe[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,me[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function ge(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,D),T(n));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=se(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&ne(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function _e(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ve(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=_e(n.start,r.width,4),c=_e(t.start,r.width,4);n.start<=i+1&&a===c&&_e(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function ye(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=ge(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=je.getPrimaries(je.workingColorSpace),r=o.colorSpace===``?null:je.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=v(o.image,!1,i.maxTextureSize);t=Pe(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=S(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);he(c,o);let h,g=o.mipmaps,_=o.isVideoTexture!==!0,x=f.__version===void 0||l===!0,T=u.dataReady,E=w(o,t);if(o.isDepthTexture)m=C(o.format===Xt,o.type),x&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(g.length>0){_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else _?(x&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),T&&ve(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){_&&x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,g[0].width,g[0].height,t.depth);for(let i=0,a=g.length;i<a;i++)if(h=g[i],o.format!==1023){if(r!==null){if(_){if(T){if(o.layerUpdates.size>0){let t=yn(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else an(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?T&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],o.format===1023?_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?an(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?T&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(_){if(x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),T){if(o.layerUpdates.size>0){let i=yn(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)_?(x&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),T&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(x){if(_)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&x){let t=Fe(g[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(_){if(x){let r=Fe(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}T&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);y(o)&&o.mipmapsAutoUpdate===!0&&b(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function be(t,o,s){if(o.image.length!==6)return;let c=ge(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=je.getPrimaries(je.workingColorSpace),r=o.colorSpace===``?null:je.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=v(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=Pe(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),x=S(o.internalFormat,g,_,o.normalized,o.colorSpace),T=o.isVideoTexture!==!0,E=u.__version===void 0||c===!0,D=l.dataReady,O=w(o,h);he(e.TEXTURE_CUBE_MAP,o);let k;if(o.isDepthTexture){if(x=C(o.format===Xt,o.type),E){if(T)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,x,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,h.width,h.height,0,g,_,null)}}else if(f){T&&E&&n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,h.width,h.height);for(let t=0;t<6;t++){k=m[t].mipmaps;for(let r=0;r<k.length;r++){let i=k[r];o.format===1023?T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,g,_,i.data):g===null?an(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):T?D&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,i.data)}}}else{if(k=o.mipmaps,T&&E){k.length>0&&O++;let t=Fe(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,t.width,t.height)}for(let t=0;t<6;t++)if(p){T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<k.length;r++){let i=k[r].image[t].image;T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,i.width,i.height,0,g,_,i.data)}}else{T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,g,_,m[t]);for(let r=0;r<k.length;r++){let i=k[r];T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,g,_,i.image[t])}}}y(o)&&o.mipmapsAutoUpdate===!0&&b(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function xe(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=S(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),Ae(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,ke(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function Se(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=C(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;Ae(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ke(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ke(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=S(o.internalFormat,c,l,o.normalized,o.colorSpace);Ae(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ke(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ke(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function Ce(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?de(i.depthTexture,0):ce(i.depthTexture,0);let u=c.__webglTexture,d=ke(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)Ae(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)Ae(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function we(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)Ce(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?Ce(i.__webglFramebuffer[0],t,0):Ce(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),Se(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),Se(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}function Te(t,n,i){let a=r.get(t);n!==void 0&&xe(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&we(t)}function Ee(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,O),T(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&Ae(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=S(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=ke(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),Se(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),he(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)xe(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else xe(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);y(i)?b(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),he(c,a),xe(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),y(a)&&b(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),he(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)xe(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else xe(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);y(i)?b(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&we(t)}function I(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(y(a)&&a.mipmapsAutoUpdate===!0){let t=x(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),b(t),n.unbindTexture()}}}let De=[];function Oe(t){if(t.samples>0){if(Ae(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(De.length=0,De.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&De.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,De))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function ke(e){return Math.min(i.maxSamples,e.samples)}function Ae(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function L(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function Pe(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(je.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&an(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):kt(`WebGLTextures: Unsupported texture color space:`,n)),t}function Fe(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=oe,this.resetTextureUnits=N,this.getTextureUnits=ie,this.setTextureUnits=P,this.setTexture2D=ce,this.setTexture2DArray=le,this.setTexture3D=ue,this.setTextureCube=de,this.rebindTextures=Te,this.setupRenderTarget=Ee,this.updateRenderTargetMipmap=I,this.updateMultisampleRenderTarget=Oe,this.setupDepthRenderbuffer=we,this.setupFrameBufferTexture=xe,this.useMultisampledRTT=Ae,this.dispose=j}function Qa(e,t){function n(n,r=``){let i,a=je.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var $a=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,eo=`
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

}`,to=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new it(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new Wn({vertexShader:$a,fragmentShader:eo,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new H(new sn(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},no=class extends xn{constructor(e,t){super();let n=this,r=null,a=1,o=null,s=`local-floor`,c=1,l=null,u=null,d=null,f=null,p=null,m=null,h=typeof XRWebGLBinding<`u`,g=new to,_={},v=t.getContextAttributes(),y=null,b=null,x=[],S=[],w=new ee,T=null,E=null,D=new ut;D.viewport=new Ie;let O=new ut;O.viewport=new Ie;let k=[D,O],A=new ce,j=null,te=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=x[e];return t===void 0&&(t=new ft,x[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=x[e];return t===void 0&&(t=new ft,x[e]=t),t.getGripSpace()},this.getHand=function(e){let t=x[e];return t===void 0&&(t=new ft,x[e]=t),t.getHandSpace()};function ne(e){let t=S.indexOf(e.inputSource);if(t===-1)return;let n=x[t];n!==void 0&&(n.update(e.inputSource,e.frame,l||o),n.dispatchEvent({type:e.type,data:e.inputSource}))}function M(){r.removeEventListener(`select`,ne),r.removeEventListener(`selectstart`,ne),r.removeEventListener(`selectend`,ne),r.removeEventListener(`squeeze`,ne),r.removeEventListener(`squeezestart`,ne),r.removeEventListener(`squeezeend`,ne),r.removeEventListener(`end`,M),r.removeEventListener(`inputsourceschange`,re);for(let e=0;e<x.length;e++){let t=S[e];t!==null&&(S[e]=null,x[e].disconnect(t))}j=null,te=null,g.reset();for(let e in _)delete _[e];if(e.setRenderTarget(y),p=null,f=null,d=null,r=null,b=null,oe.stop(),n.isPresenting=!1,e.setPixelRatio(T),e.setSize(w.width,w.height,!1),E!==null){let e=E.camera;e.fov=E.fov,e.zoom=E.zoom,e.updateProjectionMatrix(),E=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){a=e,n.isPresenting===!0&&an(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){s=e,n.isPresenting===!0&&an(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function(e){l=e},this.getBaseLayer=function(){return f===null?p:f},this.getBinding=function(){return d===null&&h&&(d=new XRWebGLBinding(r,t)),d},this.getFrame=function(){return m},this.getSession=function(){return r},this.setSession=async function(u){if(r=u,r!==null){if(y=e.getRenderTarget(),r.addEventListener(`select`,ne),r.addEventListener(`selectstart`,ne),r.addEventListener(`selectend`,ne),r.addEventListener(`squeeze`,ne),r.addEventListener(`squeezestart`,ne),r.addEventListener(`squeezeend`,ne),r.addEventListener(`end`,M),r.addEventListener(`inputsourceschange`,re),v.xrCompatible!==!0&&await t.makeXRCompatible(),T=e.getPixelRatio(),e.getSize(w),h&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,o=null,s=null;v.depth&&(s=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=v.stencil?Xt:Dn,o=v.stencil?C:Fe);let c={colorFormat:t.RGBA8,depthFormat:s,scaleFactor:a};d=this.getBinding(),f=d.createProjectionLayer(c),r.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),b=new ve(f.textureWidth,f.textureHeight,{format:Te,type:i,depthTexture:new hn(f.textureWidth,f.textureHeight,o,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let n={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:a};p=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),b=new ve(p.framebufferWidth,p.framebufferHeight,{format:Te,type:i,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}b.isXRRenderTarget=!0,this.setFoveation(c),l=null,o=await r.requestReferenceSpace(s),oe.setContext(r),oe.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function re(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=S.indexOf(n);r>=0&&(S[r]=null,x[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=S.indexOf(n);if(r===-1){for(let e=0;e<x.length;e++)if(e>=S.length){S.push(n),r=e;break}else if(S[e]===null){S[e]=n,r=e;break}if(r===-1)break}let i=x[r];i&&i.connect(n)}}function N(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;g.texture!==null&&(g.depthNear>0&&(t=g.depthNear),g.depthFar>0&&(n=g.depthFar)),A.near=O.near=D.near=t,A.far=O.far=D.far=n,(j!==A.near||te!==A.far)&&(r.updateRenderState({depthNear:A.near,depthFar:A.far}),j=A.near,te=A.far),A.layers.mask=e.layers.mask|6,D.layers.mask=A.layers.mask&-5,O.layers.mask=A.layers.mask&-3;let i=e.parent,a=A.cameras;N(A,i);for(let e=0;e<a.length;e++)N(a[e],i);A.projectionMatrix.copy(D.projectionMatrix),A.projectionMatrixInverse.copy(D.projectionMatrixInverse),E===null&&e.isPerspectiveCamera&&(E={camera:e,fov:e.fov,zoom:e.zoom}),ie(e,A,i)};function ie(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=Ln*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return A},this.getFoveation=function(){if(f!==null||p!==null)return c},this.setFoveation=function(e){c=e,f!==null&&(f.fixedFoveation=e),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=e)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(A)},this.getCameraTexture=function(e){return _[e]};let ae=null;function P(t,i){if(u=i.getViewerPose(l||o),m=i,u!==null){let t=u.views;p!==null&&(e.setRenderTargetFramebuffer(b,p.framebuffer),e.setRenderTarget(b));let i=!1;t.length!==A.cameras.length&&(A.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(p!==null)a=p.getViewport(r);else{let t=d.getViewSubImage(f,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(b,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(b))}let o=k[n];o===void 0&&(o=new ut,o.layers.enable(n),o.viewport=new Ie,k[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(A.matrix.copy(o.matrix),A.matrix.decompose(A.position,A.quaternion,A.scale)),i===!0&&A.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&h){d=n.getBinding();let e=d.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&g.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&h){e.state.unbindTexture(),d=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=_[n];e||(e=new it,_[n]=e);let t=d.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<x.length;e++){let t=S[e],n=x[e];t!==null&&n!==void 0&&n.update(t,i,l||o)}ae&&ae(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),m=null}let oe=new tr;oe.setAnimationLoop(P),this.setAnimationLoop=function(e){ae=e},this.dispose=function(){}}},ro=new M,io=new b;io.set(-1,0,0,0,1,0,0,0,1);function ao(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,rt(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(ro.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(io),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function oo(e,t,n,r){let i={},a={};function o(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])}function s(e,n){let o=i[e.id];o===void 0&&(m(e),o=c(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let u=t.render.frame;a[e.id]!==u&&(l(e),a[e.id]=u)}function c(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}function l(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)u(t[n],e,n,a);else u(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function u(t,n,r,i){if(f(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=h(i,!0);d(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else d(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function d(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function f(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)p(i[n],e,n)===!0&&(t=!0);return t}return p(i,r,a)}function p(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=o[e],r=h(t,s),i=n%16,a=i%r.boundary,l=i+a;n+=a,l!==0&&16-l<r.storage&&(n+=16-l),e===0&&(c=n),n+=r.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?an(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):an(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function g(t){let n=t.target;n.removeEventListener(`dispose`,g),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}return{bind:o,update:s,dispose:_}}var so=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),co=null;function lo(){return co===null&&(co=new ye(so,16,16,pt,Yn),co.name=`DFG_LUT`,co.minFilter=ae,co.magFilter=ae,co.wrapS=Ne,co.wrapT=Ne,co.generateMipmaps=!1,co.needsUpdate=!0),co}var uo=class{constructor(e={}){let{canvas:t=Jt(),context:n=null,depth:r=!0,stencil:a=!1,alpha:o=!1,antialias:s=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:u=!1,powerPreference:d=`default`,failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:p=!1,outputBufferType:m=i}=e;this.isWebGLRenderer=!0;let h;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);h=n.getContextAttributes().alpha}else h=o;let g=m,_=new Set([l,En,bn]),v=new Set([i,Fe,un,C,y,ne]),b=new Uint32Array(4),x=new Int32Array(4),S={textures:[],min:[],max:[],resolution:[]},w=null,E=null,D=[],O=[],k=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let A=this,ee=!1,j=null,te=null,re=null,N=null;this._outputColorSpace=Fn;let ie=0,ae=0,P=null,oe=-1,se=null,ce=new Ie,le=new Ie,ue=null,de=new T(0),fe=0,pe=t.width,me=t.height,he=1,ge=null,_e=null,ye=new Ie(0,0,pe,me),be=new Ie(0,0,pe,me),xe=!1,Se=new Gt,Ce=new Et,we=!1,Te=!1,Ee=new M,I=new V,De=new Ie,Oe={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ke=!1;function Ae(){return P===null?he:1}let L=n;function Me(e,n){return t.getContext(e,n)}let Ne,Pe,R,Le,z,B,Re,ze,Be,He,Ue,We,Ge,Ke,qe,Je,Ye,Xe,Ze,Qe,$e,et,tt;try{let e={alpha:!0,depth:r,stencil:a,antialias:s,premultipliedAlpha:c,preserveDrawingBuffer:u,powerPreference:d,failIfMajorPerformanceCaveat:f};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,it,!1),t.addEventListener(`webglcontextrestored`,at,!1),t.addEventListener(`webglcontextcreationerror`,ot,!1),L===null){let t=`webgl2`;if(L=Me(t,e),L===null)throw Me(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}nt()}catch(e){throw t.removeEventListener(`webglcontextlost`,it,!1),t.removeEventListener(`webglcontextrestored`,at,!1),t.removeEventListener(`webglcontextcreationerror`,ot,!1),kt(`WebGLRenderer: `+e.message),e}function nt(){Ne=new Ar(L),Ne.init(),$e=new Qa(L,Ne),Pe=new ur(L,Ne,e,$e),R=new Xa(L,Ne),Pe.reversedDepthBuffer&&p&&R.buffers.depth.setReversed(!0),te=L.createFramebuffer(),re=L.createFramebuffer(),N=L.createFramebuffer(),Le=new Nr(L),z=new Aa,B=new Za(L,Ne,R,z,Pe,$e,Le),Re=new kr(A),ze=new nr(L),et=new cr(L,ze),Be=new jr(L,ze,Le,et),He=new Fr(L,Be,ze,et,Le),Xe=new Pr(L,Pe,B),qe=new dr(z),Ue=new ka(A,Re,Ne,Pe,et,qe),We=new ao(A,z),Ge=new Pa,Ke=new Va(Ne),Ye=new sr(A,Re,R,He,h,c),Je=new Ya(A,He,Pe),tt=new oo(L,Le,Pe,R),Ze=new lr(L,Ne,Le),Qe=new Mr(L,Ne,Le),Le.programs=Ue.programs,A.capabilities=Pe,A.extensions=Ne,A.properties=z,A.renderLists=Ge,A.shadowMap=Je,A.state=R,A.info=Le}g!==1009&&(k=new Lr(g,t.width,t.height,s,r,a));let rt=new no(A,L);this.xr=rt,this.getContext=function(){return L},this.getContextAttributes=function(){return L.getContextAttributes()},this.forceContextLoss=function(){let e=Ne.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Ne.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return he},this.setPixelRatio=function(e){e!==void 0&&(he=e,this.setSize(pe,me,!1))},this.getSize=function(e){return e.set(pe,me)},this.setSize=function(e,n,r=!0){rt.isPresenting?an(`WebGLRenderer: Can't change size while VR device is presenting.`):(pe=e,me=n,t.width=Math.floor(e*he),t.height=Math.floor(n*he),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),k!==null&&k.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(pe*he,me*he).floor()},this.setDrawingBufferSize=function(e,n,r){pe=e,me=n,he=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(g===1009)kt(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){an(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}k.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(ce)},this.getViewport=function(e){return e.copy(ye)},this.setViewport=function(e,t,n,r){e.isVector4?ye.set(e.x,e.y,e.z,e.w):ye.set(e,t,n,r),R.viewport(ce.copy(ye).multiplyScalar(Ae()).round())},this.getScissor=function(e){return e.copy(be)},this.setScissor=function(e,t,n,r){e.isVector4?be.set(e.x,e.y,e.z,e.w):be.set(e,t,n,r),R.scissor(le.copy(be).multiplyScalar(Ae()).round())},this.getScissorTest=function(){return xe},this.setScissorTest=function(e){R.setScissorTest(xe=e)},this.setOpaqueSort=function(e){ge=e},this.setTransparentSort=function(e){_e=e},this.getClearColor=function(e){return e.copy(Ye.getClearColor())},this.setClearColor=function(){Ye.setClearColor(...arguments)},this.getClearAlpha=function(){return Ye.getClearAlpha()},this.setClearAlpha=function(){Ye.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(P!==null){let t=P.texture.format;e=_.has(t)}if(e){let e=P.texture.type,t=v.has(e),n=Ye.getClearColor(),r=Ye.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(b[0]=i,b[1]=a,b[2]=o,b[3]=r,L.clearBufferuiv(L.COLOR,0,b)):(x[0]=i,x[1]=a,x[2]=o,x[3]=r,L.clearBufferiv(L.COLOR,0,x))}else r|=L.COLOR_BUFFER_BIT}t&&(r|=L.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=L.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),r!==0&&L.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),j=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,it,!1),t.removeEventListener(`webglcontextrestored`,at,!1),t.removeEventListener(`webglcontextcreationerror`,ot,!1),Ye.dispose(),Ge.dispose(),Ke.dispose(),B.dispose(),z.dispose(),Re.dispose(),He.dispose(),Be.dispose(),et.dispose(),tt.dispose(),Ue.dispose(),rt.dispose(),rt.removeEventListener(`sessionstart`,pt),rt.removeEventListener(`sessionend`,mt),ht.stop()};function it(e){e.preventDefault(),An(`WebGLRenderer: Context Lost.`),ee=!0}function at(){An(`WebGLRenderer: Context Restored.`),ee=!1;let e=Le.autoReset,t=Je.enabled,n=Je.autoUpdate,r=Je.needsUpdate,i=Je.type;nt(),Le.autoReset=e,Je.enabled=t,Je.autoUpdate=n,Je.needsUpdate=r,Je.type=i}function ot(e){kt(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function st(e){let t=e.target;t.removeEventListener(`dispose`,st),ct(t)}function ct(e){lt(e),z.remove(e)}function lt(e){let t=z.get(e).programs;t!==void 0&&(t.forEach(function(e){Ue.releaseProgram(e)}),e.isShaderMaterial&&Ue.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=Oe);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=Ot(e,t,n,r,i);R.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=Be.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;et.setup(i,r,s,n,c);let h,g=Ze;if(c!==null&&(h=ze.get(c),g=Qe,g.setIndex(h)),i.isMesh)r.wireframe===!0?(R.setLineWidth(r.wireframeLinewidth*Ae()),g.setMode(L.LINES)):g.setMode(L.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),R.setLineWidth(e*Ae()),i.isLineSegments?g.setMode(L.LINES):i.isLineLoop?g.setMode(L.LINE_LOOP):g.setMode(L.LINE_STRIP)}else i.isPoints?g.setMode(L.POINTS):i.isSprite&&g.setMode(L.TRIANGLES);if(i.isBatchedMesh){if(Ne.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?ze.get(c).bytesPerElement:1,o=z.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(L,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function ut(e,t,n,r){j!==null&&e.isNodeMaterial&&j.setObject(r,e),we===!0&&qe.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,Ct(e,t,r),e.side=0,e.needsUpdate=!0,Ct(e,t,r),e.side=2):Ct(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),j!==null&&j.renderStart(e,t,n),E=Ke.get(n),E.init(t),O.push(E),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(E.pushLight(e),e.castShadow&&E.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(E.pushLight(e),e.castShadow&&E.pushShadow(e))}),E.setupLights(),j!==null&&j.updateLights(E.state.lightsArray),Te=this.localClippingEnabled,we=qe.init(this.clippingPlanes,Te),we===!0&&qe.setGlobalState(this.clippingPlanes,t),j!==null&&Je.render(E.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];ut(o,n,t,e),r.add(o)}else ut(i,n,t,e),r.add(i)}}),E=O.pop(),j!==null&&j.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=z.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Ne.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let dt=null;function ft(e){dt&&dt(e)}function pt(){ht.stop()}function mt(){ht.start()}let ht=new tr;ht.setAnimationLoop(ft),typeof self<`u`&&ht.setContext(self),this.setAnimationLoop=function(e){dt=e,rt.setAnimationLoop(e),e===null?ht.stop():ht.start()},rt.addEventListener(`sessionstart`,pt),rt.addEventListener(`sessionend`,mt),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){kt(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(ee===!0)return;j!==null&&j.renderStart(e,t);let n=rt.enabled===!0&&rt.isPresenting===!0,r=k!==null&&(P===null||n)&&k.begin(A,P);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),rt.enabled===!0&&rt.isPresenting===!0&&(k===null||k.isCompositing()===!1)&&(rt.cameraAutoUpdate===!0&&rt.updateCamera(t),t=rt.getCamera()),e.isScene===!0&&e.onBeforeRender(A,e,t,P),E=Ke.get(e,O.length),E.init(t),E.state.textureUnits=B.getTextureUnits(),O.push(E),Ee.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?Ce.setFromArrayCamera(t):Se.setFromProjectionMatrix(Ee,Ve,t.reversedDepth),Te=this.localClippingEnabled,we=qe.init(this.clippingPlanes,Te),w=Ge.get(e,D.length),w.init(),D.push(w),this.info.render.frame++,rt.enabled===!0&&rt.isPresenting===!0){let e=A.xr.getDepthSensingMesh();e!==null&&gt(e,t,-1/0,A.sortObjects)}gt(e,t,0,A.sortObjects),w.finish(),j!==null&&j.updateLights(E.state.lightsArray),A.sortObjects===!0&&w.sort(ge,_e),ke=rt.enabled===!1||rt.isPresenting===!1||rt.hasDepthSensing()===!1,ke&&Ye.addToRenderList(w,e),this.info.autoReset===!0&&this.info.reset(),we===!0&&qe.beginShadows();let i=E.state.shadowsArray;if(Je.render(i,e,t),we===!0&&qe.endShadows(),(r&&k.hasRenderPass())===!1){let n=w.opaque,r=w.transmissive;if(E.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++){let a=i[t];yt(n,r,e,a)}ke&&Ye.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];vt(w,e,n,n.viewport)}}else r.length>0&&yt(n,r,e,t),ke&&Ye.render(e),vt(w,e,t)}P!==null&&ae===0&&(B.updateMultisampleRenderTarget(P),B.updateRenderTargetMipmap(P)),r&&k.end(A),e.isScene===!0&&e.onAfterRender(A,e,t),et.resetDefaultState(),oe=-1,se=null,O.pop(),O.length>0?(E=O[O.length-1],B.setTextureUnits(E.state.textureUnits),we===!0&&qe.setGlobalState(A.clippingPlanes,E.state.camera)):E=null,D.pop(),w=D.length>0?D[D.length-1]:null,j!==null&&j.renderEnd()};function gt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)E.pushLight(e),e.castShadow&&E.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?Ce:Se;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&De.setFromMatrixPosition(e.matrixWorld).applyMatrix4(Ee);let i=He.update(e),a=e.material;a.visible&&w.push(e,i,a,n,De.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?Ce:Se;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=He.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),De.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),De.copy(e.boundingSphere.center)),De.applyMatrix4(e.matrixWorld).applyMatrix4(Ee)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&w.push(e,i,c,n,De.z,s,t)}}else a.visible&&w.push(e,i,a,n,De.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)gt(i[e],t,n,r)}function vt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;E.setupLightsView(n),we===!0&&qe.setGlobalState(A.clippingPlanes,n),r&&R.viewport(ce.copy(r)),i.length>0&&bt(i,t,n),a.length>0&&bt(a,t,n),o.length>0&&bt(o,t,n),R.buffers.depth.setTest(!0),R.buffers.depth.setMask(!0),R.buffers.color.setMask(!0),R.setPolygonOffset(!1)}function yt(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(E.state.transmissionRenderTarget[r.id]===void 0){let e=Ne.has(`EXT_color_buffer_half_float`)||Ne.has(`EXT_color_buffer_float`);E.state.transmissionRenderTarget[r.id]=new ve(1,1,{generateMipmaps:!0,type:e?Yn:i,minFilter:F,samples:Math.max(4,Pe.samples),stencilBuffer:a,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:je.workingColorSpace})}let o=E.state.transmissionRenderTarget[r.id],s=r.viewport||ce;o.setSize(s.z*A.transmissionResolutionScale,s.w*A.transmissionResolutionScale);let c=A.getRenderTarget(),l=A.getActiveCubeFace(),u=A.getActiveMipmapLevel();A.setRenderTarget(o),A.getClearColor(de),fe=A.getClearAlpha(),fe<1&&A.setClearColor(16777215,.5),A.clear(),ke&&Ye.render(n);let d=A.toneMapping;A.toneMapping=0;let f=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),E.setupLightsView(r),we===!0&&qe.setGlobalState(A.clippingPlanes,r),bt(e,n,r),B.updateMultisampleRenderTarget(o),B.updateRenderTargetMipmap(o),Ne.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,xt(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(B.updateMultisampleRenderTarget(o),B.updateRenderTargetMipmap(o))}A.setRenderTarget(c,l,u),A.setClearColor(de,fe),f!==void 0&&(r.viewport=f),A.toneMapping=d}function bt(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&xt(o,t,n,s,l,c)}}function xt(e,t,n,r,i,a){j!==null&&i.isNodeMaterial&&j.setObject(e,i),e.onBeforeRender(A,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(A,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,A.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,A.renderBufferDirect(n,t,r,i,e,a),i.side=2):A.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(A,t,n,r,i,a)}function St(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function Ct(e,t,n){t.isScene!==!0&&(t=Oe);let r=z.get(e),i=E.state.lights,a=E.state.shadowsArray,o=i.state.version,s=Ue.getParameters(e,i.state,a,t,n,E.state.lightProbeGridArray),c=Ue.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Re.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,st),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return Dt(e,s),d}else s.uniforms=Ue.getUniforms(e),j!==null&&e.isNodeMaterial&&j.build(e,n,s),e.onBeforeCompile(s,A),d=Ue.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=qe.uniform),Dt(e,s),r.needsLights=jt(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=St(E.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function wt(e,t,n,r,i){let a=z.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=Ct(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function Tt(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=Ki.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function Dt(e,t){let n=z.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function Ot(e,t,n,r,i){t.isScene!==!0&&(t=Oe),B.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=P===null?A.outputColorSpace:P.isXRRenderTarget===!0?P.texture.colorSpace:je.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Re.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(P===null||P.isXRRenderTarget===!0)&&(h=A.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=z.get(r),y=E.state.lights;if(we===!0&&(Te===!0||e!==se)){let t=e===se&&r.id===oe;qe.setState(r,e,t)}let b=!1,x=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==qe.numPlanes||v.numIntersection!==qe.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===St(E.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(x=!0):b=!0:b=!0:(b=!0,v.__version=r.version);let C=v.currentProgram;(b===!0||x===!0)&&(C=x===!0?wt(r,t,i,s,h):Ct(r,t,i),j&&r.isNodeMaterial&&j.onUpdateProgram(r,C,v));let w=!1,T=!1,D=!1,O=C.getUniforms(),k=v.uniforms;if(R.useProgram(C.program)&&(w=!0,T=!0,D=!0),r.id!==oe&&(oe=r.id,T=!0),w||se!==e){R.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),O.setValue(L,`projectionMatrix`,e.projectionMatrix),O.setValue(L,`viewMatrix`,e.matrixWorldInverse);let t=O.map.cameraPosition;t!==void 0&&t.setValue(L,I.setFromMatrixPosition(e.matrixWorld)),Pe.logarithmicDepthBuffer&&O.setValue(L,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&O.setValue(L,`isOrthographic`,e.isOrthographicCamera===!0),se!==e&&(se=e,T=!0,D=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&O.setValue(L,`sunShadowMap`,y.state.sunShadowMap,B),y.state.directionalShadowMap.length>0&&O.setValue(L,`directionalShadowMap`,y.state.directionalShadowMap,B),y.state.spotShadowMap.length>0&&O.setValue(L,`spotShadowMap`,y.state.spotShadowMap,B),y.state.pointShadowMap.length>0&&O.setValue(L,`pointShadowMap`,y.state.pointShadowMap,B)),i.isSkinnedMesh){O.setOptional(L,i,`bindMatrix`),O.setOptional(L,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),O.setValue(L,`boneTexture`,e.boneTexture,B))}i.isBatchedMesh&&(O.setOptional(L,i,`batchingTexture`),O.setValue(L,`batchingTexture`,i._matricesTexture,B),O.setOptional(L,i,`batchingIdTexture`),O.setValue(L,`batchingIdTexture`,i._indirectTexture,B),O.setOptional(L,i,`batchingColorTexture`),i._colorsTexture!==null&&O.setValue(L,`batchingColorTexture`,i._colorsTexture,B));let ee=n.morphAttributes;if((ee.position!==void 0||ee.normal!==void 0||ee.color!==void 0)&&Xe.update(i,n,C),(T||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,O.setValue(L,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(k.envMapIntensity.value=t.environmentIntensity),k.dfgLUT!==void 0&&(k.dfgLUT.value=lo()),T){if(O.setValue(L,`toneMappingExposure`,A.toneMappingExposure),v.needsLights&&At(k,D),a&&r.fog===!0&&We.refreshFogUniforms(k,a),We.refreshMaterialUniforms(k,r,he,me,E.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=S,t=0;for(let n of E.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;k.probesSH.value=e.textures,k.probesMin.value=e.min,k.probesMax.value=e.max,k.probesResolution.value=e.resolution}Ki.upload(L,Tt(v),k,B)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(Ki.upload(L,Tt(v),k,B),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&O.setValue(L,`center`,i.center),O.setValue(L,`modelViewMatrix`,i.modelViewMatrix),O.setValue(L,`normalMatrix`,i.normalMatrix),O.setValue(L,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];tt.update(n,C),tt.bind(n,C)}}return C}function At(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function jt(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return ie},this.getActiveMipmapLevel=function(){return ae},this.getRenderTarget=function(){return P},this.setRenderTargetTextures=function(e,t,n){let r=z.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),z.get(e.texture).__webglTexture=t,z.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=z.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){P=e,ie=t,ae=n;let r=null,i=!1,a=!1;if(e){let o=z.get(e);if(o.__useDefaultFramebuffer!==void 0){R.bindFramebuffer(L.FRAMEBUFFER,o.__webglFramebuffer),ce.copy(e.viewport),le.copy(e.scissor),ue=e.scissorTest,R.viewport(ce),R.scissor(le),R.setScissorTest(ue),oe=-1;return}if(o.__webglFramebuffer===void 0)B.setupRenderTarget(e);else if(o.__hasExternalTextures)B.rebindTextures(e,z.get(e.texture).__webglTexture,z.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&z.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);B.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=z.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&B.useMultisampledRTT(e)===!1?z.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,ce.copy(e.viewport),le.copy(e.scissor),ue=e.scissorTest}else ce.copy(ye).multiplyScalar(he).floor(),le.copy(be).multiplyScalar(he).floor(),ue=xe;if(n!==0&&(r=te),R.bindFramebuffer(L.FRAMEBUFFER,r)&&R.drawBuffers(e,r),R.viewport(ce),R.scissor(le),R.setScissorTest(ue),i){let r=z.get(e.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=z.get(e.textures[t]);L.framebufferTextureLayer(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=z.get(e.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,t.__webglTexture,n)}oe=-1};function Mt(e){let t=z.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=Pe.textureFormatReadable(e.format),t.__typeReadable=Pe.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){kt(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=z.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){R.bindFramebuffer(L.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+s);let u=Mt(o);if(u.__formatReadable===!1){kt(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){kt(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&L.readPixels(t,n,r,i,$e.convert(c),$e.convert(l),a)}finally{let e=P===null?null:z.get(P).__webglFramebuffer;R.bindFramebuffer(L.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=z.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){R.bindFramebuffer(L.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+s);let d=Mt(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=L.createBuffer();L.bindBuffer(L.PIXEL_PACK_BUFFER,f),L.bufferData(L.PIXEL_PACK_BUFFER,a.byteLength,L.STREAM_READ),L.readPixels(t,n,r,i,$e.convert(l),$e.convert(u),0),L.bindBuffer(L.PIXEL_PACK_BUFFER,null);let p=P===null?null:z.get(P).__webglFramebuffer;R.bindFramebuffer(L.FRAMEBUFFER,p);let m=L.fenceSync(L.SYNC_GPU_COMMANDS_COMPLETE,0);return L.flush(),await _t(L,m,4),L.bindBuffer(L.PIXEL_PACK_BUFFER,f),L.getBufferSubData(L.PIXEL_PACK_BUFFER,0,a),L.bindBuffer(L.PIXEL_PACK_BUFFER,null),L.deleteBuffer(f),L.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;B.setTexture2D(e,0),L.copyTexSubImage2D(L.TEXTURE_2D,n,0,0,o,s,i,a),R.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=$e.convert(t.format),_=$e.convert(t.type),v;t.isData3DTexture?(B.setTexture3D(t,0),v=L.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(B.setTexture2DArray(t,0),v=L.TEXTURE_2D_ARRAY):(B.setTexture2D(t,0),v=L.TEXTURE_2D),R.activeTexture(L.TEXTURE0),R.pixelStorei(L.UNPACK_FLIP_Y_WEBGL,t.flipY),R.pixelStorei(L.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),R.pixelStorei(L.UNPACK_ALIGNMENT,t.unpackAlignment);let y=R.getParameter(L.UNPACK_ROW_LENGTH),b=R.getParameter(L.UNPACK_IMAGE_HEIGHT),x=R.getParameter(L.UNPACK_SKIP_PIXELS),S=R.getParameter(L.UNPACK_SKIP_ROWS),C=R.getParameter(L.UNPACK_SKIP_IMAGES);R.pixelStorei(L.UNPACK_ROW_LENGTH,h.width),R.pixelStorei(L.UNPACK_IMAGE_HEIGHT,h.height),R.pixelStorei(L.UNPACK_SKIP_PIXELS,l),R.pixelStorei(L.UNPACK_SKIP_ROWS,u),R.pixelStorei(L.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=z.get(e),r=z.get(t),h=z.get(n.__renderTarget),g=z.get(r.__renderTarget);R.bindFramebuffer(L.READ_FRAMEBUFFER,h.__webglFramebuffer),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,z.get(e).__webglTexture,i,d+n),L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,z.get(t).__webglTexture,a,m+n)),L.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,L.DEPTH_BUFFER_BIT,L.NEAREST);R.bindFramebuffer(L.READ_FRAMEBUFFER,null),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||z.has(e)){let n=z.get(e),r=z.get(t);R.bindFramebuffer(L.READ_FRAMEBUFFER,re),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,N);for(let e=0;e<c;e++)w?L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):L.framebufferTexture2D(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,n.__webglTexture,i),T?L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):L.framebufferTexture2D(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,r.__webglTexture,a),i===0?T?L.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):L.copyTexSubImage2D(v,a,f,p,l,u,o,s):L.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,L.COLOR_BUFFER_BIT,L.NEAREST);R.bindFramebuffer(L.READ_FRAMEBUFFER,null),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?L.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?L.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):L.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?L.texSubImage2D(L.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?L.compressedTexSubImage2D(L.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):L.texSubImage2D(L.TEXTURE_2D,a,f,p,o,s,g,_,h);R.pixelStorei(L.UNPACK_ROW_LENGTH,y),R.pixelStorei(L.UNPACK_IMAGE_HEIGHT,b),R.pixelStorei(L.UNPACK_SKIP_PIXELS,x),R.pixelStorei(L.UNPACK_SKIP_ROWS,S),R.pixelStorei(L.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&L.generateMipmap(v),R.unbindTexture()},this.initRenderTarget=function(e){z.get(e).__webglFramebuffer===void 0&&B.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?B.setTextureCube(e,0):e.isData3DTexture?B.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?B.setTexture2DArray(e,0):B.setTexture2D(e,0),R.unbindTexture()},this.resetState=function(){ie=0,ae=0,P=null,R.reset(),et.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return Ve}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=je._getDrawingBufferColorSpace(e),t.unpackColorSpace=je._getUnpackColorSpace()}};function fo(e,t,n){let r=!1;for(let i=0,a=e.length-2;i<e.length;a=i,i+=2)e[i+1]>n!=e[a+1]>n&&t<(e[a]-e[i])*(n-e[i+1])/(e[a+1]-e[i+1])+e[i]&&(r=!r);return r}function po(e){let t=0,n=0;for(let r=0;r<e.length;r+=2)t+=e[r],n+=e[r+1];let r=e.length/2;return{x:t/r,z:n/r}}function mo(e,t={x0:1/0,x1:-1/0,z0:1/0,z1:-1/0}){for(let n=0;n<e.length;n+=2)t.x0=Math.min(t.x0,e[n]),t.x1=Math.max(t.x1,e[n]),t.z0=Math.min(t.z0,e[n+1]),t.z1=Math.max(t.z1,e[n+1]);return t}function ho(e,t,n,r,i,a){let o=i-n,s=a-r,c=o*o+s*s;return c?Xn(((e-n)*o+(t-r)*s)/c,0,1):0}function go(e,t,n,r,i,a){let o=ho(e,t,n,r,i,a);return Math.hypot(e-n-(i-n)*o,t-r-(a-r)*o)}function _o(e){let t=0;for(let n=0,r=e.length-2;n<e.length;r=n,n+=2)t+=e[r]*e[n+1]-e[n]*e[r+1];return t/2}function vo(e){return Math.abs(_o(e))}function yo(...e){let t=e.join(`:`),n=2166136261;for(let e=0;e<t.length;e++)n^=t.charCodeAt(e),n=Math.imul(n,16777619);return n>>>0}var bo=(...e)=>yo(...e)/4294967296;function xo(e,t){let n=Math.imul(e|0,668265261)^Math.imul(t|0,374761393);return n=Math.imul(n^n>>>15,2246822507),n=Math.imul(n^n>>>13,3266489909),((n^n>>>16)>>>0)/4294967296}var So={x:-444.96,z:1026.31},Co={x:-.7881,z:.6156},wo={x:-.6156,z:-.7881};-Math.atan2(Co.z,Co.x);var To={uMin:-20,uMax:39,depth:62,gateHalf:6},{uMin:Eo,uMax:Do,depth:Oo,gateHalf:ko}=To,Ao={u:0,v:10},jo={u:-7.5,v:9},Mo={BENCH:`bench`,SHELF:`shelf`,RACK:`rack`,POST:`post`,DRUM:`drum`,STACK:`stack`};Mo.BENCH,Mo.SHELF,Mo.RACK,Mo.POST,Mo.DRUM,Mo.STACK;function No(e,t,n={x:0,z:0}){return n.x=So.x+e*Co.x+t*wo.x,n.z=So.z+e*Co.z+t*wo.z,n}new V,new V,new V,new V,On(8158328),On(2762790),On(8158328);var Po=.7,Fo=5,Io=1;function Lo(e,t,n){if(!t)return{ring:e,yAt:()=>n,roofY:()=>n,sides:[e]};let[r,i,a,o,s]=t,c=Math.hypot(a-r,o-i),l=(i-o)/c,u=(a-r)/c,d=Math.min(s*Po,Fo),f=e=>(e.x-r)*l+(e.z-i)*u,p=e=>{let t=f(e);return Math.abs(t)<1e-6?0:t},m=e=>n+d*(1-Math.abs(f(e))/s),h=e=>Math.max(n,m(e)),g=[],_=[];return e.forEach((t,n)=>{let r=e[(n+1)%e.length],i=p(t),a=p(r);if(g.push(t),_.push(i),i*a<0){let e=i/(i-a);g.push({x:t.x+(r.x-t.x)*e,z:t.z+(r.z-t.z)*e}),_.push(0)}}),{ring:g,yAt:h,roofY:m,sides:[1,-1].map(e=>g.filter((t,n)=>e*_[n]>=0)).filter(e=>e.length>2)}}function Ro(e,t,n,r){for(let i of r??e.b.keys()){let r=e.b[i],a=r.p,o=a.length/2,s=[],c=1e9,l=-1e9,u=1e9,d=-1e9,f=1e9,p=-1e9;for(let e=0;e<o;e++){let n=a[e*2],r=a[e*2+1],i=t.heightAt(n,r);s.push({x:n,z:r}),c=Math.min(c,i),l=Math.max(l,i),u=Math.min(u,n),d=Math.max(d,n),f=Math.min(f,r),p=Math.max(p,r)}let m=c-Io,h=l+r.h,g=_o(a);n({building:r,outline:s,lo:c,hi:l,base:m,top:h,area:Math.abs(g),winding:Math.sign(g),centre:{x:(u+d)/2,z:(f+p)/2},...Lo(s,r.g,h)},i)}}var zo=2.8,Bo=1.25,Vo=.9,Ho=.2,Uo=.25;function Wo(e,t){let n=e+Ho,r=t-Uo;return{yb:n,yt:r,rows:Math.max(1,Math.round((r-n)/zo))}}var Go=3.2,Ko=3,qo=.9,Jo=1.6,Yo=.4;function Xo(e,t){if(e<(t?Jo:Ko))return null;let n=e-2*(t?Yo:qo),r=Math.max(1,Math.round(n/Go)),i=Math.min(Math.max(n/r,.9*Go),1.15*Go,e/r);return{count:r,start:(e-r*i)/2,tile:i}}var Zo=.45;wt.TRACK,No(Ao.u,Ao.v);var Qo=400,$o=35,es=4,ts=22;function ns(e,t,n){let r={s:0,d:1/0,side:1,x:0,z:0},i=0;for(let a=1;a<e.length;a++){let[o,s]=e[a-1],[c,l]=e[a],u=Math.hypot(c-o,l-s),d=go(t,n,o,s,c,l);if(d<r.d){let e=(c-o)*(n-s)-(l-s)*(t-o),a=ho(t,n,o,s,c,l);r={s:i+a*u,d,side:e>0?1:-1,x:o+a*(c-o),z:s+a*(l-s)}}i+=u}return r}function rs(e,t,n,r,i){let a=null,o=new Set;return t.forEachSegmentNear(r,i,$o,(s,c,l,u,d)=>{if(o.has(d))return;o.add(d);let f=t.lines[d];if(f.c>wt.STREET||e.r[d].s===Ke.SIDEWALK||!n(d))return;let p=ns(f.p,r,i);p.d<=$o&&(!a||p.d<a.d)&&(a={ri:d,...p})}),a}function is(e,t,n,r,i){let a=null;for(let o=0;o<i.length;o++){let{p:s}=i[o];for(let[i,c]of[[s[0],s[s.length-1]],[s[s.length-1],s[0]]]){let s=Math.hypot(c[0]-n,c[1]-r);if(s>=(a?.toHouseM??ts))continue;let l=ns(e.p,i[0],i[1]);l.d>Dt[e.c]/2+es||l.side!==t&&l.d>1||(a={di:o,toHouseM:s,alongM:l.s})}}return a}function as(e,t,n){let r=t.lines.flatMap((t,n)=>e.r[n].s===Ke.DRIVEWAY&&t.p.length>1?[n]:[]),i=r.map(e=>t.lines[e]),a=[];for(let r of e.b){let o=vo(r.p);if(r.k!==cn.OTHER||o<40||o>Qo)continue;let{x:s,z:c}=po(r.p),l=rs(e,t,n,s,c);if(!l)continue;let u={key:`h${Math.round(s*10)}.${Math.round(c*10)}`,x:s,z:c,outline:r.p,ri:l.ri,side:l.side,alongM:l.s,atDriveway:!1};a.push({front:u,driveway:is(t.lines[l.ri],l.side,s,c,i)})}let o=new Map;for(let{driveway:e}of a)e&&e.toHouseM<(o.get(e.di)??1/0)&&o.set(e.di,e.toHouseM);return a.map(({front:e,driveway:t})=>t&&o.get(t.di)===t.toHouseM?{...e,alongM:t.alongM,atDriveway:!0,drivewayRi:r[t.di]}:e)}function os(e){let t=[0];for(let n=1;n<e.length;n++)t.push(t[n-1]+Math.hypot(e[n][0]-e[n-1][0],e[n][1]-e[n-1][1]));return t}function ss(e,t,n){let r=0,i=t.length-1;for(;i-r>1;){let e=r+i>>1;t[e]<n?r=e:i=e}let a=e[r],o=e[i],s=t[i]-t[r]||1,c=Math.max(0,Math.min(1,(n-t[r])/s));return{x:a[0]+(o[0]-a[0])*c,z:a[1]+(o[1]-a[1])*c,tx:(o[0]-a[0])/s,tz:(o[1]-a[1])/s}}var cs=1.2,ls=2.1,us=.15,ds=1.6,fs=1.6,ps={GABLE:`gable`,FLAT:`flat`},ms=1.6,hs=2.45,gs={[ps.GABLE]:.3,[ps.FLAT]:.1},_s=.2,vs=.25,ys=7919,bs=.3,xs=1/2;function Ss(e,t,n,r=()=>!0){if(!n)return-1;let i=e.length,a=-1,o=bs,s=0;for(let c=0;c<i;c++){let l=e[c],u=e[(c+1)%i],d=Math.hypot(u.x-l.x,u.z-l.z);if(d<fs||!r(c,d))continue;let f=t*(u.z-l.z)/d,p=-t*(u.x-l.x)/d,m=n.x-(l.x+u.x)/2,h=n.z-(l.z+u.z)/2,g=(f*m+p*h)/(Math.hypot(m,h)||1);(g>o+1e-9||Math.abs(g-o)<=1e-9&&d>s)&&(a=c,o=g,s=d)}return a}function Cs(e,t,n){let r=Math.max(cs,ds,ms)/2;if(!t)return e>=fs?e/2:null;let i=[];if(t.count===1){let n=t.start+t.tile/2;for(let t of[(n-xs)/2,(n+xs+e)/2])t>=r&&t<=e-r&&Math.abs(t-n)>=1.3&&i.push(t)}for(let n=1;n<t.count;n++){let a=t.start+n*t.tile;a>=r&&a<=e-r&&i.push(a)}return i.length?i[Math.min(i.length-1,Math.floor(n*i.length))]:null}var ws=e=>xo(Math.round(e.centre.x*10),Math.round(e.centre.z*10));function Ts(e,t,n){let{ring:r,yAt:i,hi:a,winding:o}=e,s=r.length,c=e.area>450,l=Ss(r,o,t,(e,t)=>Math.min(i(r[e]),i(r[(e+1)%s]))-(a+.45)>2.4&&Cs(t,Xo(t,c),n)!==null);if(l<0)return null;let u=r[l],d=r[(l+1)%s],f=Math.hypot(d.x-u.x,d.z-u.z),p=Cs(f,Xo(f,c),n);if(p===null)return null;let m=(d.x-u.x)/f,h=(d.z-u.z)/f;return{wall:l,along:p,x:u.x+m*p,z:u.z+h*p,nx:o*h,nz:-o*m}}function Es(e,t){let{ring:n,yAt:r,hi:i,building:a,centre:o}=e;if(xo(Math.round(o.x*10)+ys,Math.round(o.z*10))<vs)return null;let s=a.g?ps.GABLE:ps.FLAT,c=i+Zo+hs+gs[s],l=Math.min(r(n[t.wall]),r(n[(t.wall+1)%n.length]));return c+_s<=l?{kind:s,top:c}:null}function Ds(e,t,n,r){let i=rs(e,t,()=>!0,n,r);return i&&{x:i.x,z:i.z}}function Os(e,t,n=as(e,t,()=>!0)){let r=new Map(n.map(e=>[e.outline,e])),i=new Map;return n=>{let a=r.get(n);if(!a){let r=po(n);return Ds(e,t,r.x,r.z)}let o=t.lines[a.ri].p;return i.has(a.ri)||i.set(a.ri,os(o)),ss(o,i.get(a.ri),a.alongM)}}var ks=({building:e,area:t})=>e.k!==cn.CHURCH&&t>=40&&t<=1500,As=(e,t)=>Number.isFinite(t)?Math.floor(e/t):0,js=(e,t,n=250)=>`${As(e,n)},${As(t,n)}`,Ms=class{make;values=new Map;constructor(e){this.make=e}at(e,t){let n=js(e,t),r=this.values.get(n);return r===void 0&&(r=this.make(),this.values.set(n,r)),r}get all(){return[...this.values.values()]}},Ns=(e,t)=>t>0?[...e].reverse():e;function Ps(e,t,n=0){let{ring:r,yAt:i,sides:a,outline:o,base:s,top:c,winding:l}=e,u=Ns(r,l),d=u.length;for(let e=0;e<d;e++){let r=u[e],a=u[(e+1)%d],o=i(r)-n,c=i(a)-n;t(r.x,s,r.z,`wallFoot`),t(a.x,s,a.z,`wallFoot`),t(a.x,c,a.z,`wallTop`),t(r.x,s,r.z,`wallFoot`),t(a.x,c,a.z,`wallTop`),t(r.x,o,r.z,`wallTop`)}for(let e of a){let n=e.map(e=>new ee(e.x,e.z));for(let[r,a,o]of Bn.triangulateShape(n,[]))t(e[o].x,i(e[o]),e[o].z,`roof`),t(e[a].x,i(e[a]),e[a].z,`roof`),t(e[r].x,i(e[r]),e[r].z,`roof`)}let f=e.building.s;if(f){let e=Ns(o,l),n=e.length,r=0,i=0;for(let e of o)r+=e.x/n,i+=e.z/n;for(let a=0;a<n;a++){let o=e[a],s=e[(a+1)%n];t(o.x,c,o.z,`roof`),t(s.x,c,s.z,`roof`),t(r,c+f,i,`roof`)}}}var Fs=(e,t,n)=>{let r=new k;r.setAttribute(`position`,new lt(e,3)),n&&r.setAttribute(`color`,new lt(n,3)),r.computeVertexNormals();let i=new H(r,t);return i.castShadow=!0,i.receiveShadow=!0,i},Is=class{meshes;constructor(e,t,{material:n,colours:r,extra:i,wallDrop:a,indices:o}){let s=new Ms(()=>({positions:[],vertexColours:[]}));Ro(e,t,(e,t)=>{let n=r(e,t);if(!n)return;let{positions:o,vertexColours:c}=s.at(e.centre.x,e.centre.z),l=(e,t,n,r)=>{o.push(e,t,n),c.push(r.r,r.g,r.b)};Ps(e,(e,t,r,i)=>{l(e,t,r,i===`roof`?n.roof:i===`wallTop`?n.wall:n.wallFoot)},a?.(e)),i?.(e,l,t)},o),this.meshes=s.all.map(({positions:e,vertexColours:t})=>Fs(e,n,t))}dispose(){for(let e of this.meshes)e.geometry.dispose()}},Ls=`house shells`,Rs=`house frames`,zs=20,Bs=.06,Vs=`#304d61`,Hs=.1,Us=On(`#f1efe8`),Ws=On(Ee),Gs=On(Vs),Ks=.03,qs=.022,Js=.018,Ys={x:.56,y0:-.56,y1:-.5},Xs=[],Zs=(e,t,n,r,i,a,o,s,c,l)=>{let u=[[e,t],[n,t],[n,r],[e,r]],d=[[i,a],[o,a],[o,s],[i,s]];for(let e=0;e<4;e++){let t=(e+1)%4;Xs.push({q:[[u[e][0],u[e][1],c],[u[t][0],u[t][1],c],[d[t][0],d[t][1],c],[d[e][0],d[e][1],c]],c:l})}},Qs=(e,t,n,r,i,a)=>{let o=[[e,t],[n,t],[n,r],[e,r]];for(let e=0;e<4;e++){let[t,n]=o[e],[r,s]=o[(e+1)%4];Xs.push({q:[[t,n,0],[r,s,0],[r,s,i],[t,n,i]],c:a})}};{let e=Bs,[t,n,r,i]=[-.42,-.436,.42,.436];Zs(-.5,-.5,.5,.5,-.478,-.482,.478,.482,e,Ws),Zs(-.478,-.482,.478,.482,t-qs,n-Js,r+qs,i+Js,e,Us),Zs(t-qs,n-Js,r+qs,i+Js,t,n,r,i,e,Ws),Qs(-.5,-.5,.5,.5,e,Us),Xs.push({q:[[t,n,Ks],[r,n,Ks],[r,i,Ks],[t,i,Ks]],c:Gs});let{x:a,y0:o,y1:s}=Ys,c=Hs,l=s-Js;Xs.push({q:[[-a,o,c],[a,o,c],[a,l,c],[-a,l,c]],c:Us},{q:[[-a,l,c],[a,l,c],[a,s,c],[-a,s,c]],c:Ws},{q:[[-a,s,c],[a,s,c],[a,s,0],[-a,s,0]],c:Us},{q:[[-a,o,0],[-a,o,c],[-a,s,c],[-a,s,0]],c:Us},{q:[[a,o,c],[a,o,0],[a,s,0],[a,s,c]],c:Us})}Xs.length*2;function $s(){let e=[],t=[];for(let{q:n,c:r}of Xs)for(let i of[0,1,2,0,2,3])e.push(...n[i]),t.push(r.r,r.g,r.b);let n=new k;return n.setAttribute(`position`,new lt(e,3)),n.setAttribute(`color`,new lt(t,3)),n.computeVertexNormals(),n}var ec=new M,tc=new V,nc=new Ct,rc=new V,ic=new V(0,1,0),ac=class{windows;mesh;cellStart;cellWindows;x0;z0;cols;rows;span;radiusM;filledX=1/0;filledZ=1/0;constructor(e,t,{radiusM:n}){this.windows=t,this.radiusM=n;let r=t.length/6,i=e=>Math.floor(t[e*6]/zs),a=e=>Math.floor(t[e*6+2]/zs),o=0,s=0,c=0,l=0;for(let e=0;e<r;e++){let t=i(e),n=a(e);(e===0||t<o)&&(o=t),(e===0||n<s)&&(s=n),(e===0||t>c)&&(c=t),(e===0||n>l)&&(l=n)}this.x0=o,this.z0=s,this.cols=c-o+1,this.rows=l-s+1;let u=e=>(a(e)-s)*this.cols+(i(e)-o);this.cellStart=new Int32Array(this.cols*this.rows+1);for(let e=0;e<r;e++)this.cellStart[u(e)+1]++;for(let e=0;e<this.cols*this.rows;e++)this.cellStart[e+1]+=this.cellStart[e];this.cellWindows=new Int32Array(r);let d=this.cellStart.slice(0,-1);for(let e=0;e<r;e++)this.cellWindows[d[u(e)]++]=e;this.span=Math.ceil((n+8)/zs);let f=this.mostInReach()||1;this.mesh=new De($s(),new He({vertexColors:!0,name:Rs}),f),this.mesh.instanceMatrix.setUsage(Ye),this.mesh.count=0,this.mesh.castShadow=!1,this.mesh.receiveShadow=!0,this.mesh.frustumCulled=!1,e.add(this.mesh)}get capacity(){return this.mesh.instanceMatrix.count}get filledAt(){return{x:this.filledX,z:this.filledZ}}update(e,t){if(Math.hypot(e-this.filledX,t-this.filledZ)<8)return;this.filledX=e,this.filledZ=t;let n=this.windows,r=this.radiusM+8,i=Math.floor(e/zs)-this.x0,a=Math.floor(t/zs)-this.z0,o=this.capacity,s=0;for(let c=Math.max(0,a-this.span);c<=Math.min(this.rows-1,a+this.span);c++)for(let a=Math.max(0,i-this.span);a<=Math.min(this.cols-1,i+this.span);a++){let i=c*this.cols+a;for(let a=this.cellStart[i];a<this.cellStart[i+1]&&s<o;a++){let i=this.cellWindows[a]*6;Math.hypot(n[i]-e,n[i+2]-t)>r||(tc.set(n[i],n[i+1],n[i+2]),nc.setFromAxisAngle(ic,n[i+3]),rc.set(n[i+4],n[i+5],1),this.mesh.setMatrixAt(s++,ec.compose(tc,nc,rc)))}}if(this.mesh.count=s,!s)return;let c=this.mesh.instanceMatrix;c.clearUpdateRanges(),c.addUpdateRange(0,s*16),c.needsUpdate=!0}mostInReach(){let{cols:e,rows:t,span:n}=this,r=new Int32Array((e+1)*(t+1)),i=(t,n)=>r[n*(e+1)+t];for(let n=0;n<t;n++)for(let t=0;t<e;t++){let a=n*e+t;r[(n+1)*(e+1)+t+1]=this.cellStart[a+1]-this.cellStart[a]+i(t,n+1)+i(t+1,n)-i(t,n)}let a=0;for(let r=0;r<t;r++)for(let o=0;o<e;o++){let s=Math.max(0,o-n),c=Math.max(0,r-n),l=Math.min(e,o+n+1),u=Math.min(t,r+n+1);a=Math.max(a,i(l,u)-i(s,u)-i(l,c)+i(s,c))}return a}},oc=Go,sc=zo,cc=.04,lc=.07,uc=.08,dc=.2,fc=.28,pc=.08,mc=.05,hc=.045,gc=.065,_c=.5,vc=.15,yc=.05,bc=`#f1efe8`,xc=`#5b5d5b`,Sc=[`#4f5e4e`,`#45566a`,`#5e5148`,`#9c3a2c`,`#899786`].map(e=>On(e)),Cc=.07,wc=.16,Tc=.35,Ec=.15,Dc=.06,Oc=[`#9c3a2c`,`#9c3a2c`,`#a8452f`,`#e8e2d2`,`#e8e2d2`,`#d9b65a`,`#cfc8b8`,`#8d9a8f`],kc=[`#c9c5bb`,`#b8b3a6`,`#d6d0c0`,`#a7aeb0`],Ac=`#4d4a48`,jc=`#a8573f`,Mc=.35;function Nc(e,t){let n=vo(e.p)>450?kc:Oc;return{wall:n[Math.floor(bo(t,`wall`)*n.length)],roof:bo(t,`roof`)<Mc?Ac:jc}}function Pc(e,t,n,{maxAnisotropy:r,skip:i=[],flatWalls:a=!1,boardSeams:o=!1,toonWindows:s=!1,windowFramesM:c=0,litWindows:l,windowSpill:u,streetAt:d,noDoorAt:f=[],shopfronts:m}){let h=e=>i.some(t=>fo(e,t.x,t.z)),g=(t,n)=>e.heightAt(t,n),_=(()=>{let e=document.createElement(`canvas`);e.width=e.height=128;let t=e.getContext(`2d`),n=e=>e/oc*128,i=e=>128-e/sc*128;t.translate(n(oc/2-1.3),0),t.fillStyle=`#f1efe8`;let a=Vo+Bo,o=.08,c=.07,l=Vo+.815;t.fillRect(n(.8),i(a),n(1),i(Vo)-i(a)),t.fillStyle=s?Vs:`#26323a`,t.fillRect(n(.88),i(a-o),n(1-2*o),i(Vo+o)-i(a-o)),s||(t.fillStyle=`#f1efe8`,t.fillRect(n(1.3-c/2),i(a-o),n(c),i(Vo+o)-i(a-o)),t.fillRect(n(.88),i(l+c/2),n(1-2*o),i(l-c/2)-i(l+c/2)));let u=t.getImageData(0,0,128,128).data,d=[0,0,0],f=0;for(let e=0;e<u.length;e+=4)if(u[e+3]>0){for(let t=0;t<3;t++)d[t]+=u[e+t];f++}let p=d.map(e=>Math.round(e/Math.max(f,1))),m=new Uint8Array(u.length);for(let e=0;e<128;e++){let t=e*128*4,n=(127-e)*128*4;for(let e=0;e<512;e+=4){let r=u[t+e+3];for(let i=0;i<3;i++)m[n+e+i]=r>0?u[t+e+i]:p[i];m[n+e+3]=r}}let h=new ye(m,128,128);return h.wrapS=h.wrapT=jn,h.colorSpace=Fn,h.anisotropy=r,h.magFilter=ae,h.minFilter=F,h.generateMipmaps=!0,h.needsUpdate=!0,h})(),v=new T,y=new T,b=new T,x={wall:v,wallFoot:b,roof:y},S=On(bc),C=On(xc),w=(e,...[t,n,r,i,a,o,s,c])=>e.push(t,a,n,r,s,i,r,c,i,t,a,n,r,c,i,t,o,n),E=(e,t,n,...r)=>{let[i,a,o]=r,s=a[0]-i[0],c=a[1]-i[1],l=a[2]-i[2],u=o[0]-i[0],d=o[1]-i[1],f=o[2]-i[2],p=(c*f-l*d)*n[0]+(l*u-s*f)*n[1]+(s*d-c*u)*n[2];for(let n of p>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2])e(r[n][0],r[n][1],r[n][2],t)},D=[0,1,0],O=[0,-1,0],A=(e,t,n,r,i,a,o)=>{let s=a/2,c=[[t-s,n-s],[t-s,n+s],[t+s,n+s],[t+s,n-s]],l=[];for(let e=0;e<4;e++){let t=c[e],n=c[(e+1)%4];w(l,t[0],t[1],n[0],n[1],r,i,r,i)}l.push(t-s,i,n-s,t+s,i,n+s,t+s,i,n-s,t-s,i,n-s,t-s,i,n+s,t+s,i,n+s);for(let t=0;t<l.length;t+=3)e(l[t],l[t+1],l[t+2],o)},ee=({building:e},n)=>{let{wall:r,roof:i}=t[n];return v.set(e.colour||r).convertSRGBToLinear(),y.set(i).convertSRGBToLinear(),h(e.p)?null:(b.copy(v).multiplyScalar(a?1:.62),x)},te=e=>ks(e)&&!h(e.building.p),ne=e=>e.building.g&&te(e)?Ec:0,M=({building:e,area:t})=>o&&!e.k&&t<=450&&!h(e.p),re=e=>{let t=e.length,n=Array(t).fill(0),r=e.map((n,r)=>{let i=e[(r+1)%t],a=Math.hypot(i.x-n.x,i.z-n.z);return a<.001?null:{ux:(i.x-n.x)/a,uz:(i.z-n.z)/a,len:a}}),i=(e,t)=>e.ux*t.ux+e.uz*t.uz>.999,a=e=>{for(let n=1;n<t;n++){let i=r[(e-n+t)%t];if(i)return i}return null},o=Math.max(0,r.findIndex((e,t)=>{let n=a(t);return e&&n&&!i(e,n)})),s=0,c=null;for(let e=0;e<t;e++){let a=(o+e)%t,l=r[a];l&&(n[a]=c&&i(l,c)?s:0,s=n[a]+l.len/dc,c=l)}return n},N=({bp:e,bu:t},n,r,i,a,o,s,c,l,u)=>{let d=s+o/dc;w(e,n.x+i*.02,n.z+a*.02,r.x+i*.02,r.z+a*.02,c,l,c,u),t.push(s,0,d,0,d,1,s,0,d,1,s,1)},ie=(e,{ring:t,yAt:n,base:r,winding:i})=>{let a=re(t);for(let o=0;o<t.length;o++){let s=t[o],c=t[(o+1)%t.length],l=Math.hypot(c.x-s.x,c.z-s.z);l<.001||N(e,s,c,i*(c.z-s.z)/l,-i*(c.x-s.x)/l,l,a[o],r,n(s),n(c))}},P=(e,t,n,r,i,a,o)=>{if(!te(e)){M(e)&&ie(n,e);return}let{building:p,area:h,ring:_,yAt:b,roofY:x,base:T,top:k,hi:ee,winding:j}=e,ne=_.length,{yb:ae,yt:P,rows:oe}=Wo(ee,k),se=i?l:void 0,ce=i?u:void 0,le=0,ue=(e,t)=>{let n=Math.hypot(t.x-e.x,t.z-e.z)||1;return[j*(t.z-e.z)/n,-j*(t.x-e.x)/n]},de=M(e)?re(_):null,fe=d&&!m?.has(o)&&!f.some(e=>fo(p.p,e.x,e.z))?Ts(e,d(p.p),a):null,pe=m?.get(o),me=fe&&Es(e,fe);for(let i=0;i<ne;i++){let o=_[i],l=_[(i+1)%ne],u=l.x-o.x,d=l.z-o.z,f=Math.hypot(u,d);if(f<.001)continue;let m=f<.4,k=u/f,A=d/f,te=j*A,M=-j*k,re=ue(_[(i+ne-1)%ne],o),ie=ue(l,_[(i+2)%ne]),he=(e,t,n)=>-n/Math.max(.3,1+te*e[0]+M*e[1])*(e[0]*k+e[1]*A)*t,ge=(e,t=!0)=>{let n=t?he(re,1,e):0,r=t?he(ie,-1,e):0;return[o.x+te*e-k*n,o.z+M*e-A*n,l.x+te*e+k*r,l.z+M*e+A*r]},_e=e=>f+he(re,1,e)+he(ie,-1,e)>0,ve=!!pe&&[o,l].every(e=>{let t=e.x-pe.ax,n=e.z-pe.az,r=t*pe.ux+n*pe.uz;return Math.abs(t*pe.nx+n*pe.nz)<mc&&r>-.05&&r<pe.len+mc}),ye=Xo(f,h>450);if(ye){let t=ye.count,[i,a,s,l]=ge(cc,!1),u=i+k*ye.start,d=a+A*ye.start,f=s-k*ye.start,p=l-A*ye.start;if(j>0?w(n.wp,f,p,u,d,ae,P,ae,P):w(n.wp,u,d,f,p,ae,P,ae,P),n.wu.push(0,0,t,0,t,oe,0,0,t,oe,0,oe),se||c||ce){let n=ye.tile,i=(P-ae)/oe,a=Math.atan2(te,M);for(let s=0;s<t;s++)for(let t=0;t<oe;t++){let l=ye.start+(s+.5)*n,u=ae+(t+(Vo+Bo/2)/sc)*i,d=le++,f=e.centre,p=(1-2*uc)*n/oc;ve&&t===0||(t===0&&ce?.add(o.x+k*l,o.z+A*l,te,M,k,A,p,f,d),se?.add(o.x+k*l+te*lc,u,o.z+A*l+M*lc,k,A,p/2,(Bo-2*uc)*i/sc/2,f,d),c&&r.push(o.x+k*l+te*cc,u,o.z+A*l+M*cc,a,n*1/oc,i*Bo/sc))}}}let be=b(o),xe=b(l),F=ee+Zo,[Se,Ce,we,Te]=ge(pc),Ee=[te,0,M];if(de){let e=p.g?_e(Tc)?Ec:0:.22;N(n,o,l,te,M,f,de[i],F,be-e,xe-e)}E(t,C,Ee,[Se,T,Ce],[we,T,Te],[we,F,Te],[Se,F,Ce]),E(t,C,D,[o.x,F,o.z],[l.x,F,l.z],[we,F,Te],[Se,F,Ce]);let I=fe?.wall===i?fe.along:null;if(I!==null){let e=(e,t,n)=>[o.x+k*e+te*t,n,o.z+A*e+M*t],n=cs/2,r=1/2,i=ds/2,[s,,c]=e(I,_c,0),l=Math.min(g(s,c),F-vc)-yc;if(E(t,S,Ee,e(I-n,hc,F),e(I+n,hc,F),e(I+n,hc,F+ls+us),e(I-n,hc,F+ls+us)),E(t,Sc[Math.floor(a*997)%Sc.length],Ee,e(I-r,gc,F),e(I+r,gc,F),e(I+r,gc,F+ls),e(I-r,gc,F+ls)),E(t,C,D,e(I-i,pc,F),e(I+i,pc,F),e(I+i,_c,F),e(I-i,_c,F)),E(t,C,Ee,e(I-i,_c,l),e(I+i,_c,l),e(I+i,_c,F),e(I-i,_c,F)),E(t,C,[k,0,A],e(I+i,pc,l),e(I+i,_c,l),e(I+i,_c,F),e(I+i,pc,F)),E(t,C,[-k,0,-A],e(I-i,pc,l),e(I-i,_c,l),e(I-i,_c,F),e(I-i,pc,F)),me){let n=F+hs,r=ms/2,i=hc,a=n+gs[me.kind];if(E(t,S,O,e(I-r,i,n),e(I+r,i,n),e(I+r,1,n),e(I-r,1,n)),me.kind===ps.GABLE){let o=gs[ps.GABLE];E(t,y,[-k*o,r,-A*o],e(I-r,i,n),e(I,i,a),e(I,1,a),e(I-r,1,n)),E(t,y,[k*o,r,A*o],e(I+r,i,n),e(I,i,a),e(I,1,a),e(I+r,1,n)),E(t,S,Ee,e(I-r,1,n),e(I+r,1,n),e(I,1,a),e(I,1,a))}else{E(t,y,D,e(I-r,i,a),e(I+r,i,a),e(I+r,1,a),e(I-r,1,a)),E(t,S,Ee,e(I-r,1,n),e(I+r,1,n),e(I+r,1,a),e(I-r,1,a));for(let o of[-1,1])E(t,S,[o*k,0,o*A],e(I+o*r,i,n),e(I+o*r,1,n),e(I+o*r,1,a),e(I+o*r,i,a))}}}if(p.g&&_e(Tc)){let[e,n,r,i]=ge(Tc),a=Math.min(be,x({x:e,z:n})),s=Math.min(xe,x({x:r,z:i}));E(t,y,D,[o.x,be,o.z],[l.x,xe,l.z],[r,s,i],[e,a,n]),E(t,S,Ee,[e,a,n],[r,s,i],[r,s-Ec,i],[e,a-Ec,n]),E(t,S,O,[o.x,be-Ec,o.z],[l.x,xe-Ec,l.z],[r,s-Ec,i],[e,a-Ec,n])}else if(p.g)E(t,v,Ee,[o.x,be-Ec,o.z],[l.x,xe-Ec,l.z],[l.x,xe,l.z],[o.x,be,o.z]);else{let[e,n,r,i]=ge(Dc),a=-.22;E(t,S,Ee,[e,be+a,n],[r,xe+a,i],[r,xe+.02,i],[e,be+.02,n]),E(t,S,O,[o.x,be+a,o.z],[l.x,xe+a,l.z],[r,xe+a,i],[e,be+a,n]),E(t,S,D,[o.x,be+.02,o.z],[l.x,xe+.02,l.z],[r,xe+.02,i],[e,be+.02,n])}if(m)continue;let De=s?wc:Cc,Oe=ge(De);for(let[e,n,r]of[[o,_[(i+ne-1)%ne],1],[l,_[(i+2)%ne],-1]]){let i=r>0?e.x-n.x:n.x-e.x,a=r>0?e.z-n.z:n.z-e.z,o=Math.hypot(i,a)||1;if(Math.abs((i*A-a*k)/o)<.3)continue;let c=Math.min(s?wc:.18,f/2),l=Oe[r>0?0:2],u=Oe[r>0?1:3],d=e.x+k*c*r,m=e.z+A*c*r,h=b(e)-(p.g?Ec:.2);E(t,S,Ee,[l,F,u],[d+te*De,F,m+M*De],[d+te*De,h,m+M*De],[l,h,u]),E(t,S,[k*r,0,A*r],[d,F,m],[d+te*De,F,m+M*De],[d+te*De,h,m+M*De],[d,h,m])}}if(p.g){let[e,n,r,i]=p.g,a=e+(r-e)*.3,o=n+(i-n)*.3,s=b({x:a,z:o});fo(p.p,a,o)&&A(t,a,o,s-.6,s+.9,.6,g(a,o)*7%1<.5?On(`#8a3b2d`):On(`#d8d2c4`))}},oe=new He({name:Ls,vertexColors:!0,side:2}),se=new He({map:_,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),ce=(e,t,n)=>{let r=new k;return r.setAttribute(`position`,new lt(e,3)),r.setAttribute(`uv`,new lt(t,2)),new H(r,n)},le=o?(()=>{let e=document.createElement(`canvas`);e.width=32,e.height=4;let t=e.getContext(`2d`);t.globalAlpha=fc,t.fillStyle=`#${Ee.toString(16).padStart(6,`0`)}`,t.fillRect(0,0,2,4);let n=new Se(e);return n.colorSpace=Fn,n.wrapS=n.wrapT=jn,n.anisotropy=r,new j({map:n,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})})():null;return(t,r,i=!1)=>{let a={wp:[],wu:[],bp:[],bu:[]},o=[],s=[],c=new Is({b:t},e,{material:oe,colours:ee,extra:(e,t,r)=>P(e,t,a,o,i,n[r],r),wallDrop:ne,indices:r}).meshes;for(let e of c)e.userData[Oe]=!0,e.userData[p]=!0,e.userData[Kn]=!0,s.push(e);if(a.wp.length){let e=ce(a.wp,a.wu,se);e.geometry.computeVertexNormals(),e.receiveShadow=!0,e.renderOrder=-1,s.push(e)}if(le&&a.bp.length){let e=ce(a.bp,a.bu,le);e.renderOrder=-2,s.push(e)}return{objects:s,frames:o}}}var Fc=e=>({p:e.p.slice(),h:e.h,g:e.g?.slice(),colour:e.colour}),Ic=(e,t)=>e===t||!!e&&!!t&&e.length===t.length&&e.every((e,n)=>e===t[n]),Lc=(e,t)=>e.h===t.h&&e.colour===t.colour&&Ic(e.p,t.p)&&Ic(e.g,t.g);function Rc(e){let{x0:t,x1:n,z0:r,z1:i}=mo(e.p);return js((t+n)/2,(r+i)/2)}var zc=e=>e.k?{wall:e.k===2?`#9c3a2c`:`#efece3`,roof:e.k===2?`#a8573f`:`#3f4447`}:null;function Bc(e){let{x0:t,x1:n,z0:r,z1:i}=mo(e.p);return ws({centre:{x:(t+n)/2,z:(r+i)/2}})}var Vc=class{scene;paintByIndex;doorRollByIndex;chunkByIndex=[];meshesByChunk=new Map;framesByChunk=new Map;indicesByChunk=new Map;drawn;draw;windowFramesM;near=null;constructor(e,t,n,r,{rnd:i,pick:a,baseCount:o,...s}){this.scene=e,this.windowFramesM=s.windowFramesM??0,this.paintByIndex=t.map((e,t)=>zc(e)??(t>=o?Nc(e,n[t]):{wall:a(vo(e.p)>450?kc:Oc),roof:i()<Mc?Ac:jc})),this.doorRollByIndex=t.map(Bc),this.draw=Pc(r,this.paintByIndex,this.doorRollByIndex,s),this.drawn=t.map(Fc),t.forEach((e,t)=>{this.join(t,Rc(e))});for(let e of this.indicesByChunk.keys())this.redraw(t,e,!0);s.litWindows?.finish(e),this.windowFramesM&&this.refillFrames()}get frames(){return this.near}update(e,t){let n=[],r=new Set;for(let t=e.length;t<this.drawn.length;t++){let e=this.indicesByChunk.get(this.chunkByIndex[t])??[];e.splice(e.indexOf(t),1),r.add(this.chunkByIndex[t])}this.drawn.length=Math.min(this.drawn.length,e.length),this.paintByIndex.length=this.doorRollByIndex.length=this.chunkByIndex.length=this.drawn.length,e.forEach((e,i)=>{let a=this.drawn[i];if(a&&Lc(a,e))return;n.push(i),a?r.add(this.chunkByIndex[i]):(this.paintByIndex[i]=zc(e)??Nc(e,t[i]),this.doorRollByIndex[i]=Bc(e));let o=Rc(e);this.chunkByIndex[i]!==o&&this.join(i,o),r.add(o),this.drawn[i]=Fc(e)});for(let t of r)this.redraw(e,t);return this.windowFramesM&&r.size&&this.refillFrames(),n}join(e,t){let n=this.chunkByIndex[e];if(n!==void 0){let t=this.indicesByChunk.get(n)??[];t.splice(t.indexOf(e),1)}let r=this.indicesByChunk.get(t)??[],i=r.findIndex(t=>t>e);r.splice(i<0?r.length:i,0,e),this.indicesByChunk.set(t,r),this.chunkByIndex[e]=t}redraw(e,t,n=!1){for(let e of this.meshesByChunk.get(t)??[])this.scene.remove(e),e.traverse(e=>e.geometry?.dispose());let r=this.indicesByChunk.get(t)??[];if(!r.length){this.meshesByChunk.delete(t),this.framesByChunk.delete(t);return}let{objects:i,frames:a}=this.draw(e,r,n);this.scene.add(...i),this.meshesByChunk.set(t,i),this.framesByChunk.set(t,a)}refillFrames(){let e=this.near?.filledAt;this.near&&(this.scene.remove(this.near.mesh),this.near.mesh.geometry.dispose(),this.near.mesh.dispose(),this.near.mesh.material.dispose());let t=[...this.framesByChunk.values()].flat();this.near=t.length?new ac(this.scene,new Float32Array(t),{radiusM:this.windowFramesM}):null,e&&this.near?.update(e.x,e.z)}};new V,new V,new V,new ue,new ue,new M,new M,new Ct,new V,new V(0,1,0),To.gateHalf+.6,new He({vertexColors:!0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),new j({colorWrite:!1,depthWrite:!1,shadowSide:0});function Hc(){let e=be(`#2f4f7f`,`#2f4f7f`,`#b8322a`,!1,!0);return e.add(new H(le([[.29,.04,.16,0,1.74,-.21,`#b8322a`],[.27,.12,.06,0,1.52,-.15,`#b9b4aa`]]),N)),e}new Ct,new tn(0,0,0,`YXZ`),new V,{LOW:`low`,HIGH:`high`}.HIGH,120 .toFixed(1),.9878.toFixed(4),.8.toFixed(2),6e-4.toFixed(5),.3.toFixed(2),(.3/120).toFixed(5),.011.toFixed(4),Math.cos(.0165).toFixed(6),.88.toFixed(2),(0,String.raw)`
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
}`;var Uc=2048,Wc=new V(-.55,.75,.37).normalize(),Gc=2,Kc=1.5;function qc(e,t){return Math.min(t||1,e?Kc:Gc)}function Jc(e,t){e.setPixelRatio(t),e.shadowMap.enabled=!0,e.shadowMap.type=1,e.outputColorSpace=Fn,e.toneMapping=4,e.toneMappingExposure=1}function Yc(e){let t=new et(16777215,On(10134922),.62*ht),n=new jt(On(16774365),.95*ht);return n.castShadow=!0,n.shadow.mapSize.set(Uc,Uc),Object.assign(n.shadow.camera,{left:-e,right:e,top:e,bottom:-e}),n.shadow.bias=-6e-4,n.shadow.normalBias=e/Uc,n.shadow.radius=1.25,{hemi:t,sun:n}}var Xc={PLAYER:`player`,TRAFFIC:`traffic`,PEOPLE:`people`,CATS:`cats`,POLICE:`police`,PHYSICS:`physics`,CAR_MESHES:`car-meshes`,CROWD_MESHES:`crowd-meshes`,LIGHTS:`lights`,EFFECTS:`effects`,RAGDOLLS:`ragdolls`,AUDIO:`audio`,CAMERA:`camera`,HUD:`hud`,SCENE_WALK:`scene-walk`,RENDER:`render`,OTHER:`other`},Zc=Object.values(Xc);Object.fromEntries(Zc.map((e,t)=>[e,t]));var Qc=1e4,$c=.001,el=new V,tl=new V,nl=new V,rl=new V,il=e=>`${Math.round(e.x*Qc)},${Math.round(e.y*Qc)},${Math.round(e.z*Qc)}`;function al(e,t,{noFeet:n=!1},r){let i=e.getAttribute(`position`),a=e.getIndex(),o=a?a.count:i.count,s=Math.cos(Ae.DEG2RAD*t),c=new Map,l=e=>a?a.getX(e):e,u=[``,``,``],d=[0,0,0];for(let e=0;e+2<o;e+=3)if(el.fromBufferAttribute(i,l(e)),tl.fromBufferAttribute(i,l(e+1)),nl.fromBufferAttribute(i,l(e+2)),u[0]=il(el),u[1]=il(tl),u[2]=il(nl),u[0]!==u[1]&&u[1]!==u[2]&&u[2]!==u[0]){d[0]=el.y,d[1]=tl.y,d[2]=nl.y,_.getNormal(el,tl,nl,rl);for(let t=0;t<3;t++){let i=(t+1)%3,a=`${u[t]}_${u[i]}`,o=`${u[i]}_${u[t]}`,l=c.get(o),f=l||(n?c.get(a):null);f?((l?1:-1)*(f.nx*rl.x+f.ny*rl.y+f.nz*rl.z)<=s&&r(f.t,f.j,e,t),n?(c.delete(o),c.delete(a)):c.set(o,null)):c.has(a)||c.set(a,{t:e,j:t,nx:rl.x,ny:rl.y,nz:rl.z,topY:Math.max(d[t],d[i]),apexY:d[(t+2)%3]})}}for(let e of c.values())e&&(!n||e.apexY<=e.topY+$c)&&r(e.t,e.j,-1,-1)}function ol(e,t,n={}){let r=e.getAttribute(`position`),i=e.getIndex(),a=[],o=e=>i?i.getX(e):e;al(e,t,n,(e,t)=>{el.fromBufferAttribute(r,o(e+t)),tl.fromBufferAttribute(r,o(e+(t+1)%3)),a.push(el.x,el.y,el.z,tl.x,tl.y,tl.z)});let s=new k;return s.setAttribute(`position`,new lt(a,3)),s}function sl(e,t,n={}){if(e.hasAttribute(`inkEdge`)||!cl(e))return!1;let r=e.getIndex(),i=r?r.count:e.getAttribute(`position`).count,a=new Uint8Array(Math.floor(i/3)),o=new Uint8Array(a.length);if(al(e,t,n,(e,t,n,r)=>{a[e/3]|=1<<t,n>=0?a[n/3]|=1<<r:o[e/3]|=1<<t}),r){let t=e.toNonIndexed(),n=[e.index,...Object.values(e.attributes)];e.setIndex(null);for(let n of Object.keys(t.attributes))e.setAttribute(n,t.getAttribute(n));e.morphAttributes=t.morphAttributes;for(let e of n)e instanceof v&&e.dispose()}let s=new Uint8Array(i*4);for(let e=0;e+2<i;e+=3){let t=a[e/3],n=o[e/3]*32;for(let r=0;r<3;r++){let i=(e+r)*4;s[i+r]=255,s[i+3]=n;for(let e=0;e<3;e++)t&1<<e||(s[i+(e+2)%3]=255)}}return e.setAttribute(Hn,new v(s,4,!0)),!0}function cl(e){return!Object.values(e.morphAttributes).some(e=>e.length>0)&&!Object.values(e.attributes).some(e=>e.isInstancedBufferAttribute||e.isInterleavedBufferAttribute&&e.data instanceof Vn)}var ll=`paint_matt`,ul={metalness:0,roughness:1},dl=`paintBase`,fl=`paintLook`,pl=`paint`,ml=e=>e.userData[pl],hl=(e,t)=>{e.userData[pl]=t},gl=e=>e.userData[fl];function _l(t,n){t.userData[dl]??={metalness:t.metalness,roughness:t.roughness,name:t.name};let r=t.userData[dl],i=n===ot.METALLIC||n===ot.PEARL,a=n===ot.MATT,o=a?ul:i?Zn:r;t.metalness=o.metalness,t.roughness=o.roughness,t.name=a?ll:r.name,L(t,n===ot.METALLIC),e(t,n===ot.PEARL),t.userData[fl]=n}function vl(e,t,n){let r=t.name===ll;if(e.has(t)&&r===(n===ot.MATT))return t;let i=t.clone();return e.delete(t)&&t.dispose(),e.add(i),i}var yl=[9,45,132,255],bl=32,xl=[[.125,yl[0]],[.375,yl[1]],[.625,yl[2]],[1-.5/bl,yl[3]]],Sl={paint:yl,matt:[60,95,135,185],rubber:[9,26,52,82],metal:[30,200,70,255],glass:[12,28,50,165],lamp:[110,130,150,180],house:[9,32,72,125,185,255],ground:Array.from({length:bl},(e,t)=>{let n=(t+.5)/bl;if(n<=xl[0][0])return xl[0][1];let r=xl.findIndex(([e])=>e>=n),[i,a]=xl[r-1],[o,s]=xl[r];return Math.round(a+(n-i)/(o-i)*(s-a))})},Cl=1.22,wl=.4,Tl=.67,El=20,Dl=`inkSmall`,Ol=new V,kl=e=>(e instanceof He||e instanceof mt||e instanceof Zt)&&(e.onBeforeCompile===w.prototype.onBeforeCompile||r(e)||_e(e)),Al=e=>!e.transparent&&!e.alphaTest,jl=e=>Array.isArray(e)?e.every(Al):Al(e),Ml=e=>e.transparent;function Nl(e){let t=e.name.toLowerCase();return t===`ground relief`?`ground`:t===`house shells`?`house`:/glass|glazing|window/.test(t)?`glass`:/lamp|lens|beam|indicator|reflector/.test(t)?`lamp`:/rubber|tire|tyre|weatherstrip/.test(t)?`rubber`:t===`paint_matt`?`matt`:/chrome|alloy/.test(t)||e instanceof Zt&&e.metalness>=.5?`metal`:`paint`}function Pl(e=yl){let t=new ye(Uint8Array.from(e),e.length,1,en);return t.minFilter=Xe,t.magFilter=Xe,t.needsUpdate=!0,t}var Fl=class{renderer;gradients=new Map;toons=new WeakMap;toonArrays=new WeakMap;inkGeometries=new WeakMap;footlessInkGeometries=new WeakMap;inkChecked=new WeakSet;inkNearM;inkOn=!0;eye=new V;inkMaterial;pullInk=e=>{e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`#include <project_vertex>\nmvPosition.xyz *= ${.999.toFixed(6)};\ngl_Position = projectionMatrix * mvPosition;`)};swapped=[];originals=[];lights=[];intensities=[];makeScreenInk;lap;screenInk=null;screenInkCamera=null;screenInkFailed=!1;drawsScreenInk=!1;inkKinds=new WeakMap;unbakeableInk=new WeakSet;markForScreenInk(e,t){if(!this.drawsScreenInk)return;let n=e.material;if(!n)return;let r=Array.isArray(n)?n.some(Ml):Ml(n);e.userData[u]=+!r;let i=fe.NONE;if(t&&e instanceof H&&jl(e.material)){let t=this.inkKinds.get(e);t===void 0?(i=this.isSmall(e)?fe.SMALL:fe.ANY_DISTANCE,this.inkKinds.set(e,i)):i=t}let a=e.userData.inkPassKind===fe.NONE&&i!==fe.NONE&&e.geometry.hasAttribute(`inkEdge`);if(e.userData[h]=i,a)this.rebuildShaders(e.material);else if(i!==fe.NONE){let{geometry:t,material:n}=e;if(t.hasAttribute(`inkEdge`)||this.unbakeableInk.has(t))return;if(!sl(t,34,{noFeet:!!e.userData.toonInkNoFeet})){this.unbakeableInk.add(t);return}this.rebuildShaders(n)}}rebuildShaders(e){for(let t of Array.isArray(e)?e:[e]){t.needsUpdate=!0;let e=this.toons.get(t);e&&(e.needsUpdate=!0)}}isSmall(e){return e.geometry.boundingSphere||e.geometry.computeBoundingSphere(),e.updateWorldMatrix(!0,!1),!e.userData.toonInkAnyDistance&&(e.geometry.boundingSphere?.radius??0)*e.matrixWorld.getMaxScaleOnAxis()<El}addInk(e){if(!jl(e.material))return;let t=!!e.userData[p],n=t?this.footlessInkGeometries:this.inkGeometries,r=this.isSmall(e),i=n.get(e.geometry);i||(i=ol(e.geometry,34,{noFeet:t}),i.computeBoundingSphere(),n.set(e.geometry,i),this.disposeWith(n,e.geometry,i));let a=new O(i,this.inkMaterial);a.renderOrder=10,a.raycast=()=>{},r&&(a.userData[Dl]=!0),e.add(a),a.updateWorldMatrix(!1,!1)}visit(e,t){if(!e.visible&&!e.userData[Dl])return;let n=t||!!e.userData.toonInk;this.swapIn(e,n);let{children:r}=e;for(let e=0;e<r.length;e++)this.visit(r[e],n)}swapIn(e,t){if(e.userData[Dl]){if(!this.inkOn)return;let t=e.geometry.boundingSphere,n=0;t?(Ol.copy(t.center).applyMatrix4(e.matrixWorld),n=t.radius*e.matrixWorld.getMaxScaleOnAxis()):Ol.setFromMatrixPosition(e.matrixWorld),e.visible=Ol.distanceTo(this.eye)-n<this.inkNearM+(e.visible?5:0);return}if(this.makeScreenInk?this.markForScreenInk(e,t):this.inkOn&&t&&e instanceof H&&!(e instanceof De)&&!this.inkChecked.has(e)&&(this.inkChecked.add(e),this.addInk(e)),e instanceof et?this.scaleLight(e,wl):e instanceof jt&&this.scaleLight(e,Cl),!(e instanceof H))return;let n=e.material,r=this.toonFor(n);r!==n&&(this.swapped.push(e),this.originals.push(n),e.material=r)}constructor(e,{coarse:t=!1,screenInk:n,lap:r}={}){this.renderer=e,this.makeScreenInk=n??null,this.lap=r??null,this.inkMaterial=new he({color:On(Ee),transparent:!0,opacity:Tl,depthWrite:!1}),this.inkMaterial.onBeforeCompile=this.pullInk,this.inkNearM=t?40:60}set ink(e){this.inkOn=e,this.inkMaterial.visible=e}render(e,t){let n=e.matrixWorldAutoUpdate;n&&e.updateMatrixWorld(),t.updateWorldMatrix(!0,!1),this.eye.setFromMatrixPosition(t.matrixWorld);try{e.matrixWorldAutoUpdate=!1;let n=this.inkOn?this.screenInkFor(e,t):null;this.drawsScreenInk=n!==null,this.visit(e,!1),this.lap?.(Xc.SCENE_WALK),n&&this.drewScreenInk(n)||this.renderer.render(e,t),this.lap?.(Xc.RENDER)}finally{e.matrixWorldAutoUpdate=n;for(let e=0;e<this.swapped.length;e++)this.swapped[e].material=this.originals[e];for(let e=0;e<this.lights.length;e++)this.lights[e].intensity=this.intensities[e];this.swapped.length=0,this.originals.length=0,this.lights.length=0,this.intensities.length=0,this.lap?.(Xc.SCENE_WALK)}}screenInkFor(e,t){if(!this.makeScreenInk||this.screenInkFailed||!(t instanceof ut))return null;if(this.screenInk&&this.screenInkCamera!==t){try{this.screenInk.dispose()}catch(e){return this.giveUpScreenInk(e),null}this.screenInk=null}if(!this.screenInk){try{this.screenInk=this.makeScreenInk(e,t)}catch(e){return this.giveUpScreenInk(e),null}this.screenInkCamera=t}return this.screenInk}drewScreenInk(e){try{return e.render(),!0}catch(e){return this.giveUpScreenInk(e),!1}}giveUpScreenInk(e){console.warn(`Ink pass failed: the world is drawn without ink`,e),this.screenInkFailed=!0;try{this.screenInk?.dispose()}catch{}this.screenInk=null,this.screenInkCamera=null}disposeWith(e,t,n){let r=()=>{t.removeEventListener(`dispose`,r),e.delete(t),n.dispose()};t.addEventListener(`dispose`,r)}scaleLight(e,t){this.lights.push(e),this.intensities.push(e.intensity),e.intensity*=t}toonFor(e){if(!Array.isArray(e))return this.toonForOne(e);let t=this.toonArrays.get(e);if(!t)t=e.map(e=>this.toonForOne(e)),this.toonArrays.set(e,t);else for(let n=0;n<e.length;n++)t[n]=this.toonForOne(e[n]);return t}toonForOne(t){if(!kl(t))return t;let n=this.toons.get(t);return n||(n=this.createToon(t),this.toons.set(t,n)),n.color.copy(t.color),n.emissive.copy(t.emissive),n.emissiveIntensity=t.emissiveIntensity,n.opacity=t.opacity,n.visible=t.visible,L(n,r(t)),e(n,_e(t)),n}gradientFor(e){let t=this.gradients.get(e);return t||(t=Pl(Sl[e]),e===`ground`&&(t.minFilter=t.magFilter=ae),this.gradients.set(e,t)),t}createToon(e){let t=Nl(e),n=new gn({name:e.name,gradientMap:this.gradientFor(t),map:e.map,alphaMap:e.alphaMap,normalMap:e.normalMap,emissiveMap:e.emissiveMap,vertexColors:e.vertexColors,side:e.side,forceSinglePass:e.forceSinglePass,transparent:e.transparent,alphaTest:e.alphaTest,depthWrite:e.depthWrite,depthTest:e.depthTest,polygonOffset:e.polygonOffset,polygonOffsetFactor:e.polygonOffsetFactor,polygonOffsetUnits:e.polygonOffsetUnits,fog:e.fog,clippingPlanes:e.clippingPlanes,clipIntersection:e.clipIntersection,clipShadows:e.clipShadows});return n.flatShading=e.flatShading,t===`ground`&&n.normalScale.copy(e.normalScale),e.addEventListener(`dispose`,()=>n.dispose()),n}},Il=class extends k{constructor(e=new H,t=new V,n=new tn,r=new V(1,1,1)){super();let i=[],a=[],o=[],s=new V,c=new b().getNormalMatrix(e.matrixWorld),l=new M;l.makeRotationFromEuler(n),l.setPosition(t);let u=new M;u.copy(l).invert(),d(),this.setAttribute(`position`,new lt(i,3)),this.setAttribute(`uv`,new lt(o,2)),a.length>0&&this.setAttribute(`normal`,new lt(a,3));function d(){let t=[],n=new V,c=new V,u=e.geometry,d=u.attributes.position,m=u.attributes.normal;if(u.index!==null){let e=u.index;for(let r=0;r<e.count;r++)n.fromBufferAttribute(d,e.getX(r)),m?(c.fromBufferAttribute(m,e.getX(r)),f(t,n,c)):f(t,n)}else{if(d===void 0)return;for(let e=0;e<d.count;e++)n.fromBufferAttribute(d,e),m?(c.fromBufferAttribute(m,e),f(t,n,c)):f(t,n)}t=p(t,s.set(1,0,0)),t=p(t,s.set(-1,0,0)),t=p(t,s.set(0,1,0)),t=p(t,s.set(0,-1,0)),t=p(t,s.set(0,0,1)),t=p(t,s.set(0,0,-1));for(let e=0;e<t.length;e++){let n=t[e];o.push(.5+n.position.x/r.x,.5+n.position.y/r.y),n.position.applyMatrix4(l),i.push(n.position.x,n.position.y,n.position.z),n.normal!==null&&a.push(n.normal.x,n.normal.y,n.normal.z)}}function f(t,n,r=null){n.applyMatrix4(e.matrixWorld),n.applyMatrix4(u),r?(r.applyNormalMatrix(c),t.push(new Ll(n.clone(),r.clone()))):t.push(new Ll(n.clone()))}function p(e,t){let n=[],i=.5*Math.abs(r.dot(t));for(let r=0;r<e.length;r+=3){let a=0,o,s,c,l,u=e[r+0].position.dot(t)-i,d=e[r+1].position.dot(t)-i,f=e[r+2].position.dot(t)-i,p=u>0,h=d>0,g=f>0;switch(a=+!!p+ +!!h+ +!!g,a){case 0:n.push(e[r]),n.push(e[r+1]),n.push(e[r+2]);break;case 1:if(p&&(o=e[r+1],s=e[r+2],c=m(e[r],o,t,i),l=m(e[r],s,t,i)),h){o=e[r],s=e[r+2],c=m(e[r+1],o,t,i),l=m(e[r+1],s,t,i),n.push(c),n.push(s.clone()),n.push(o.clone()),n.push(s.clone()),n.push(c.clone()),n.push(l);break}g&&(o=e[r],s=e[r+1],c=m(e[r+2],o,t,i),l=m(e[r+2],s,t,i)),n.push(o.clone()),n.push(s.clone()),n.push(c),n.push(l),n.push(c.clone()),n.push(s.clone());break;case 2:p||(o=e[r].clone(),s=m(o,e[r+1],t,i),c=m(o,e[r+2],t,i),n.push(o),n.push(s),n.push(c)),h||(o=e[r+1].clone(),s=m(o,e[r+2],t,i),c=m(o,e[r],t,i),n.push(o),n.push(s),n.push(c)),g||(o=e[r+2].clone(),s=m(o,e[r],t,i),c=m(o,e[r+1],t,i),n.push(o),n.push(s),n.push(c))}}return n}function m(e,t,n,r){let i=e.position.dot(n)-r,a=i/(i-(t.position.dot(n)-r)),o=new V(e.position.x+a*(t.position.x-e.position.x),e.position.y+a*(t.position.y-e.position.y),e.position.z+a*(t.position.z-e.position.z)),s=null;return e.normal!==null&&t.normal!==null&&(s=new V(e.normal.x+a*(t.normal.x-e.normal.x),e.normal.y+a*(t.normal.y-e.normal.y),e.normal.z+a*(t.normal.z-e.normal.z))),new Ll(o,s)}}},Ll=class{constructor(e,t=null){this.position=e,this.normal=t}clone(){let e=this.position.clone(),t=this.normal===null?null:this.normal.clone();return new this.constructor(e,t)}},Rl=`decal`,zl=new H,Bl=.45,Vl=.25,Hl=new V(0,1,-.5).normalize(),Ul=.7,Wl=.04,Gl=.001,Kl=.1,ql=new V(0,1,0),Jl=new V(1,0,0),Yl=.006,Xl=.62,Zl=.45,Ql=.85,$l=.02,eu=5,tu=.1,nu=.6,ru=.62;function iu(e,t,n,r=null,i=null,a){let o=ou(n);return o?au(cu(e,t,o,r?.box??null,i,a),n,r):[]}function au(e,t,n){let r=[];for(let i of e){let e=[];for(let r of t){zl.geometry=r.geometry,zl.matrixWorld.copy(r.toFrame);let t=mu(new Il(zl,i.pos,i.rot,i.size),i.facing,i.facingMin??Bl,n,i.lift??Yl);t&&e.push(t)}if(!e.length)continue;let a=e.length===1?e[0]:P(e);if(e.length>1)for(let t of e)t.dispose();if(!a)continue;let o=new H(a,zu(i.tex));o.name=Rl,o.receiveShadow=!0,i.order&&(o.renderOrder=i.order),r.push(o)}return r}function ou(e){let t=new ue,n=new ue;for(let r of e)r.geometry.boundingBox??r.geometry.computeBoundingBox(),t.union(n.copy(r.geometry.boundingBox).applyMatrix4(r.toFrame));return t.isEmpty()?null:t}function su(e){for(let t of e)t.removeFromParent(),t.geometry.dispose()}function cu(e,t,n,r,i,a){let{min:o,max:s}=n,c=s.z-o.z,l=s.x-o.x,u=s.y-o.y,d=(e,t,r,i,a,o)=>lu(n,e,t,r,i,a,o),f=(e,t,r,i)=>uu(n,e,t,r,i);if(e===Nn.FLAMES){let e=o.z-Wl*c,t=.42*c,n=o.y+.32*u,r=.44*u,i=.34*c;return[d(1,e+t/2,t,n,r,Hu().flamesNoseRight),d(-1,e+t/2,t,n,r,Hu().flames),{...f(e+i/2,i,.85*l,Hu().flamesBonnet),facing:Hl,facingMin:Ul}]}if(e===Nn.STRIPES)return[f((o.z+s.z)/2,1.02*c,nu,Qu(t))];let p=o.z+(a?.at??Zl)*c,m=r&&i?.(p,r.min.y),h=m&&m.high-m.low>=tu?m:null,g=h?Math.min(Xl,Ql*(h.high-h.low)):Xl,_=h?Math.min((h.low+h.high)/2+(a?.lift??0),h.high-g/2):o.y+.3*u;return[d(1,p,g,_,g,Hu().rallyNumber),d(-1,p,g,_,g,Hu().rallyNumber)]}function lu(e,t,n,r,i,a,o){let s=e.max.x-e.min.x;return{pos:new V((e.min.x+e.max.x)/2+t*s/2,i,n),rot:new tn(0,t*Math.PI/2,0),size:new V(r,a,s),facing:new V(t,0,0),tex:o}}function uu(e,t,n,r,i){return{pos:new V((e.min.x+e.max.x)/2,e.max.y,t),rot:new tn(-Math.PI/2,0,0),size:new V(r,n,1.2*(e.max.y-e.min.y)),facing:new V(0,1,0),tex:i}}function du(e,t,n){let r=n.clone().invert(),i=new M,a=new V,o=[],s=[],c=(e,t)=>{let n=e.geometry.getAttribute(`position`),c=e.geometry.getIndex(),l=c?c.count:n.count;i.multiplyMatrices(r,e.matrixWorld);for(let e=0;e<l;e++)a.fromBufferAttribute(n,c?c.getX(e):e).applyMatrix4(i),o.push(a.x,a.y,a.z),e%3==0&&s.push(t)};for(let t of e)c(t,!0);if(!o.length)return null;let l=new ue().setFromArray(o);for(let e of t)c(e,!1);let u=new Map,d=new mn,f=new V,p=new V,m=new V,h=new V;return{box:l,covers:(e,t)=>{if(!d.set(e,t).intersectsBox(l))return!1;let n=`${t.x},${t.y},${t.z}`,r=u.get(n);r||(r=fu(o,t),u.set(n,r));let i=Gl,a=!1;for(let n of r.cellAt(e)){if(f.fromArray(o,n*9),p.fromArray(o,n*9+3),m.fromArray(o,n*9+6),!d.intersectTriangle(f,p,m,!1,h))continue;let r=h.sub(e).dot(t);r>i&&(i=r,a=s[n])}return a}}}function fu(e,t){let n=new V().crossVectors(t,Math.abs(t.y)<.9?ql:Jl).normalize(),r=new V().crossVectors(t,n),i=new V,a=new Map,o=e=>Math.floor(e/Kl);for(let t=0;t*9<e.length;t++){let s=1/0,c=-1/0,l=1/0,u=-1/0;for(let a=0;a<3;a++){i.fromArray(e,t*9+a*3);let o=i.dot(n),d=i.dot(r);s=Math.min(s,o),c=Math.max(c,o),l=Math.min(l,d),u=Math.max(u,d)}for(let e=o(s);e<=o(c);e++)for(let n=o(l);n<=o(u);n++){let r=`${e},${n}`,i=a.get(r);i?i.push(t):a.set(r,[t])}}let s=[];return{cellAt:e=>a.get(`${o(e.dot(n))},${o(e.dot(r))}`)??s}}function pu(e,t,n){let r=new At,i=new V,a=new V;return(o,s)=>{let c=null,l=null;for(let u=s-$l;u>0;u-=$l){i.set(eu,u,o).applyMatrix4(n),r.set(i,a.set(-1,0,0).transformDirection(n));let s=r.intersectObjects(e,!1)[0];if(s&&t.has(s.object)){let e=!!l&&l.low-u<=.07+1e-6;l=l&&e?{low:u,high:l.high}:{low:u,high:u},(!c||l.high-l.low>c.high-c.low)&&(c=l)}}return c&&c.high>c.low?c:null}}function mu(e,t,n,r,i){let a=e.getAttribute(`position`),o=e.getAttribute(`normal`),s=e.getAttribute(`uv`);if(!a?.count||!o)return e.dispose(),null;let c=e=>{let r=o.getX(e),i=o.getY(e),a=o.getZ(e),s=(r*t.x+i*t.y+a*t.z)/(Math.hypot(r,i,a)||1);return Math.min(1,Math.max(0,(s-(n-Vl))/Vl))},l=[];for(let e=0;e+2<a.count;e+=3)Math.max(c(e),c(e+1),c(e+2))>0&&!(r&&gu(a,e,r,t))&&l.push(e,e+1,e+2);if(!l.length)return e.dispose(),null;let u=(e,t,n=0)=>{let r=new Float32Array(l.length*t);return l.forEach((i,a)=>{for(let s=0;s<t;s++)r[a*t+s]=e.getComponent(i,s)+n*o.getComponent(i,s)}),new v(r,t)},d=new Float32Array(l.length*4).fill(1);l.forEach((e,t)=>{d[t*4+3]=c(e)});let f=new k;return f.setAttribute(`position`,u(a,3,i)),f.setAttribute(`normal`,u(o,3)),s&&f.setAttribute(`uv`,u(s,2)),f.setAttribute(`color`,new v(d,4)),e.dispose(),f}var hu=new V;function gu(e,t,n,r){return hu.set((e.getX(t)+e.getX(t+1)+e.getX(t+2))/3,(e.getY(t)+e.getY(t+1)+e.getY(t+2))/3,(e.getZ(t)+e.getZ(t+1)+e.getZ(t+2))/3),n.covers(hu,r)}var _u=.003,vu=-1,yu=.009,bu=1,xu=.38,Su=.02,Cu=.55,wu=.35;function Tu(e,t,n=null){let r=ou(t);if(!r)return[];let{side:i,top:a}=Mu(e),o=r.max.z-r.min.z,s=r.max.x-r.min.x,c=r.max.y-r.min.y,l=(r.min.z+r.max.z)/2,u=(r.min.y+r.max.y)/2,d=[lu(r,1,l,o,u,c,i),lu(r,-1,l,o,u,c,i),uu(r,l,o,s,a)];for(let e of d)e.lift=_u,e.order=vu;return au(d,t,n)}function Eu(e,t,n=null){let r=ou(t);if(!r)return[];let i=Du[e];if(!i)return[];let a=r.max.x-r.min.x,o=r.max.y-r.min.y,s=i.share===void 0?i.widthM:i.share*a,c=s/i.aspect,l=r.min.y+xu*o,u=n?n.box.min.y-Su-c/2:r.min.y+Cu*o,d=i.share===void 0?l:Math.max(u,r.min.y+c/2);return au([{pos:new V((r.min.x+r.max.x)/2,d,r.max.z),rot:new tn(0,0,0),size:new V(s,c,.6),facing:new V(0,0,1),facingMin:wu,tex:ku(e,i),lift:yu,order:bu}],t,n)}var Du={[Ze.ELK]:{text:rn[Ze.ELK],widthM:.7,aspect:4.4,background:`#f2d21b`,ink:`#161616`},[Ze.VRIGSTAD]:{text:rn[Ze.VRIGSTAD],widthM:.46,aspect:2.6,background:`#f6f3ea`,ink:`#b3121f`},[Ze.RAGGARE]:{text:rn[Ze.RAGGARE],share:.8,aspect:4.5,ink:`#f6f3ea`,outline:`#161616`}},Ou=new Map;function ku(e,t){let n=Ou.get(e);if(!n){let r=1024,i=Math.round(r/t.aspect);n=Bu(r,i,e=>{let n=i*.08;t.background&&(e.beginPath(),e.roundRect(n/2,n/2,r-n,i-n,i*.18),e.fillStyle=t.background,e.fill(),e.lineWidth=n,e.strokeStyle=`#161616`,e.stroke());let a=i*.62,o=e=>`900 ${e}px "Arial Black", Arial, sans-serif`;e.font=o(a);let s=r-4*n,c=e.measureText(t.text).width;c>s&&(a*=s/c),e.font=o(a),e.textAlign=`center`,e.textBaseline=`middle`,e.lineJoin=`round`,t.outline&&(e.lineWidth=a*.16,e.strokeStyle=t.outline,e.strokeText(t.text,r/2,i/2+a*.04)),e.fillStyle=t.ink,e.fillText(t.text,r/2,i/2+a*.04)}),Ou.set(e,n)}return n}function Au(e){let t=e;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var ju=new Map;function Mu(e){let t=ju.get(e);if(!t){let n=e===Nt.RUST?Lu:Fu;t={side:Bu(1024,320,e=>n(e,1024,320,1)),top:Bu(512,1024,e=>n(e,512,1024,2))},ju.set(e,t)}return t}var Nu=`#8a7d4b`,Pu=[`#4e5a2a`,`#5b4026`,`#2c3b22`];function Fu(e,t,n,r){let i=Au(1e3+r);e.fillStyle=Nu,e.fillRect(0,0,t,n);let a=Math.min(t,n);for(let r of Pu){e.fillStyle=r;for(let r=0;r<16;r++){let r=i()*t,o=i()*n;for(let t=0;t<4;t++)e.beginPath(),e.ellipse(r+(i()-.5)*a*.2,o+(i()-.5)*a*.12,a*(.07+i()*.12),a*(.04+i()*.07),i()*Math.PI,0,Math.PI*2),e.fill()}}}var Iu=[`#7a3d1a`,`#a2531f`,`#5a2c14`,`#c27a37`];function Lu(e,t,n,r){let i=Au(2e3+r),a=Math.min(t,n),o=t>n,s=(t,n,r)=>{for(let a=0;a<5;a++)e.globalAlpha=.35+i()*.45,e.fillStyle=Iu[Math.floor(i()*Iu.length)],e.beginPath(),e.ellipse(t+(i()-.5)*r,n+(i()-.5)*r*.6,r*(.4+i()*.6),r*(.25+i()*.4),i()*Math.PI,0,Math.PI*2),e.fill()};if(o)for(let e=0;e<70;e++)s(i()*t,n*(.78+i()*.22),a*(.04+i()*.07));for(let e=0;e<(o?22:34);e++)s(i()*t,i()*n*(o?.85:1),a*(.015+i()*.05));e.globalAlpha=1}var Ru=new Map;function zu(e){let t=Ru.get(e);return t||(t=new Zt({map:e,vertexColors:!0,transparent:!0,alphaTest:.02,depthWrite:!1,roughness:.4}),Ru.set(e,t)),t}function Bu(e,t,n){let r=document.createElement(`canvas`);r.width=e,r.height=t,n(r.getContext(`2d`));let i=new Se(r);return i.colorSpace=Fn,i.anisotropy=4,i}var Vu=null,Hu=()=>Vu??=Uu();function Uu(){let e=Bu(1024,280,e=>Xu(e,1024,280,Wu)),t=e.clone();return t.repeat.x=-1,t.offset.x=1,t.needsUpdate=!0,{flames:e,flamesNoseRight:t,flamesBonnet:Bu(512,1024,e=>{e.translate(512,0),e.rotate(Math.PI/2),Xu(e,1024,512,Gu)}),rallyNumber:Bu(256,256,e=>{e.beginPath(),e.arc(128,128,118,0,Math.PI*2),e.fillStyle=`#f6f3ea`,e.fill(),e.lineWidth=10,e.strokeStyle=`#161616`,e.stroke(),e.fillStyle=`#161616`,e.font=`900 132px "Arial Black", Arial, sans-serif`,e.textAlign=`center`,e.textBaseline=`middle`,e.fillText(`69`,128,136)})}}var Wu=[{y:.26,tipX:.95,tipY:.2,half:.14,bend:.12,phase:.4,waves:7.5},{y:.44,tipX:.7,tipY:.38,half:.15,bend:.2,phase:2.6,waves:7},{y:.6,tipX:.9,tipY:.58,half:.15,bend:.2,phase:4.6,waves:7.5},{y:.76,tipX:.6,tipY:.78,half:.12,bend:.1,phase:1.5,waves:7}],Gu=[{y:.12,tipX:.78,tipY:.08,half:.09,bend:.06,phase:3},{y:.3,tipX:.98,tipY:.24,half:.1,bend:.07,phase:.6},{y:.5,tipX:.72,tipY:.5,half:.1,bend:.08,phase:2},{y:.7,tipX:.98,tipY:.76,half:.1,bend:.07,phase:4.4},{y:.88,tipX:.78,tipY:.92,half:.09,bend:.06,phase:1.4}],Ku=.16,qu=40;function Ju(e,t,n,r,i){let a=Ku*t,o=a+(e.tipX*t-a)*i,s=t=>{let r=t*t*(3-2*t);return[a*(1-t)*.4+o*t,(e.y+(e.tipY-e.y)*r)*n+Math.sin(e.phase+t*(e.waves??5.2))*e.bend*n*Math.sin(Math.PI*t)-t**4*.06*n]},c=[],l=[];for(let t=0;t<=qu;t++){let i=t/qu,[a,o]=s(i),[u,d]=s(Math.min(1,i+.01)),[f,p]=s(Math.max(0,i-.01)),m=u-f,h=d-p,g=Math.hypot(m,h)||1,_=e.half*n*r*(1-i)**.75*(1+.18*Math.sin(e.phase*2+i*9));c.push([a+h/g*_,o-m/g*_]),l.push([a-h/g*_,o+m/g*_])}return[...c,...l.reverse()]}function Yu(e,t){e.moveTo(t[0][0],t[0][1]);for(let n=1;n<t.length-1;n++){let[r,i]=t[n],[a,o]=t[n+1];e.quadraticCurveTo(r,i,(r+a)/2,(i+o)/2)}let n=t.at(-1);e.lineTo(n[0],n[1])}function Xu(e,t,n,r){let i=e.createLinearGradient(0,0,t,0);i.addColorStop(0,`#fff3b0`),i.addColorStop(.3,`#ffd21f`),i.addColorStop(.65,`#ff7a12`),i.addColorStop(1,`#d4231a`);let a=e.createLinearGradient(0,0,t,0);a.addColorStop(0,`#fffbe6`),a.addColorStop(.5,`#ffe45c`),a.addColorStop(1,`#ffb020`);let o=Math.min(...r.map(e=>e.y-e.half))*n,s=Math.max(...r.map(e=>e.y+e.half))*n,c=Ku*t,l=()=>{e.beginPath(),e.rect(0,o,c,s-o);for(let i of r)Yu(e,Ju(i,t,n,1,1))};e.lineJoin=`round`,l(),e.lineWidth=.05*n,e.strokeStyle=`#7a1208`,e.stroke(),l(),e.fillStyle=i,e.fill(`nonzero`),e.beginPath();for(let i of r)Yu(e,Ju(i,t,n,.42,.72));e.fillStyle=a,e.fill(`nonzero`)}var Zu=new Map;function Qu(e){let t=Number.parseInt(e.slice(1),16),n=(.2126*(t>>16)+.7152*(t>>8&255)+.0722*(t&255))/255>ru?`#1b1b1b`:`#f4f1e6`,r=Zu.get(n);return r||(r=Bu(120,8,e=>{e.fillStyle=n,e.fillRect(0,0,44,8),e.fillRect(76,0,44,8)}),Zu.set(n,r)),r}function $u(e){let t=new Set,n=[],r=[];e.getObjectByName(Pe)?.traverse(e=>t.add(e));let i=t=>!!t&&t!==e&&(t.name.startsWith(`glass_`)||i(t.parent));return e.traverse(e=>{e instanceof H&&!t.has(e)&&!e.userData.cockpitStandIn&&(i(e)?n:r).push(e)}),{windows:n,solid:r}}function ed(e,t){let n=e.parent,r=e.getObjectByName(ke);if(!n||!r?.parent)return[];let i=r.parent,a={y:i.position.y,x:i.rotation.x,z:i.rotation.z};i.position.y=i.rotation.x=i.rotation.z=0;try{n.updateMatrixWorld(!0);let i=n.matrixWorld.clone().invert(),a=[];r.traverse(e=>{e instanceof H&&R(e.name)&&a.push({geometry:e.geometry,toFrame:i.clone().multiply(e.matrixWorld)})});let{windows:o,solid:s}=$u(e),c=t({panels:a,glass:du(o,s,n.matrixWorld),sideSpan:()=>pu(s,new Set(s.filter(e=>R(e.name))),n.matrixWorld)}),l=i.clone().multiply(r.matrixWorld).invert();for(let e of c)e.geometry.applyMatrix4(l),r.add(e);return c}finally{i.position.y=a.y,i.rotation.x=a.x,i.rotation.z=a.z,n.updateMatrixWorld(!0)}}var td=256,nd=128,rd=128,id=`#c4261b`,ad=`#f6c21c`,od=[`#4b5a2f`,`#2c3320`],sd=46,cd={STRIPES:`stripes`,FLAMES:`flames`,CAMO:`camo`},ld=new Map;function ud(e,t,n,r){let i=ld.get(e);if(!i){let a=document.createElement(`canvas`);a.width=t,a.height=n,r(a.getContext(`2d`)),i=new Se(a),i.colorSpace=Fn,i.anisotropy=4,ld.set(e,i)}return i}var dd=e=>fd(e)>.55?`#14161a`:`#f2f3f5`;function fd(e){let t=Number.parseInt(e.slice(1),16);return(.2126*(t>>16)+.7152*(t>>8&255)+.0722*(t&255))/255}function pd(e,t){return ud(`${e}:${t}`,td,nd,n=>{if(n.fillStyle=t,n.fillRect(0,0,td,nd),e===cd.STRIPES)n.fillStyle=dd(t),n.fillRect(0,nd*.34,td,nd*.11),n.fillRect(0,nd*.55,td,nd*.11);else if(e===cd.FLAMES)for(let[e,t]of[[id,1],[ad,.6]]){n.fillStyle=e;for(let e=0;e<4;e++){let r=nd*(.15+.22*e),i=td*(.55+.12*(e*3%4))*t,a=nd*.15*t;n.beginPath(),n.moveTo(td,r-a),n.quadraticCurveTo(td-i*.5,r-a*.6,td-i,r+a*.2),n.quadraticCurveTo(td-i*.45,r+a*.5,td,r+a),n.closePath(),n.fill()}}else{let e=7,t=()=>(e=e*16807%2147483647,e/2147483647);for(let e=0;e<sd;e++)n.fillStyle=od[e%2],n.beginPath(),n.ellipse(t()*td,t()*nd,14+t()*22,8+t()*14,t()*Math.PI,0,7),n.fill()}})}function md(e,t){return ud(`nr:${e}:${t}`,rd,rd,n=>{n.fillStyle=t,n.fillRect(0,0,rd,rd),n.fillStyle=dd(t),n.font=`900 ${String(e).length>1?82:100}px Arial Black, Arial, sans-serif`,n.textAlign=`center`,n.textBaseline=`middle`,n.fillText(String(e),rd/2,68,rd*.86)})}var hd={PATTERN:`pattern`,SIDE_NUMBER:`side-number`,FRONT_NUMBER:`front-number`},gd=`bikeUvMode`;function _d(e,t){if(e.userData[gd]===t)return;e.computeBoundingBox();let{min:n,max:r}=e.boundingBox,i=e.attributes.position,a=new Float32Array(i.count*2),o=Math.max(r.x-n.x,1e-6),s=Math.max(r.y-n.y,1e-6),c=Math.max(r.z-n.z,1e-6);for(let e=0;e<i.count;e++){let l=i.getX(e),u=i.getY(e),d=i.getZ(e),f;f=t===hd.FRONT_NUMBER?(r.x-l)/o:t===hd.SIDE_NUMBER&&l<0?(d-n.z)/c:(r.z-d)/c,a[e*2]=f,a[e*2+1]=(u-n.y)/s}e.setAttribute(`uv`,new v(a,2)),e.userData[gd]=t}var vd={PLASTICS:`plastics`,GRAPHICS:`graphics`,NUMBER:`number`},yd={BODY:`body`,PANEL:`panel`,TRIM:`trim`,PLATE:`plate`},bd=[[/white plastic/,yd.BODY],[/tank stripe blue/,yd.PANEL],[/tank stripe yellow|plate ring/,yd.TRIM],[/plate white/,yd.PLATE]],xd=`#1b1d22`,Sd=`#f2f3f5`,Cd=`#1c4fb5`,wd={orange:{body:`#f26a1b`,panel:xd,trim:Sd,plate:Sd},"white-blue":{body:Sd,panel:Cd,trim:Cd,plate:Cd},lime:{body:`#86c440`,panel:xd,trim:Sd,plate:Sd},yellow:{body:`#f2c21b`,panel:xd,trim:Sd,plate:Sd}},Td=`stockBikeMaterial`,Ed=`steering`,Dd=/^nr-(\d+)$/,Od=new WeakMap;function kd(e){let t=e.clone().convertLinearToSRGB(),n=e=>Math.round(Math.min(Math.max(e,0),1)*255).toString(16).padStart(2,`0`);return`#${n(t.r)}${n(t.g)}${n(t.b)}`}function Ad({root:e,materials:t},n,r){let i=Od.get(e)??{choice:{plastics:null,graphics:null,number:null},made:[]};Od.set(e,i),i.choice[n]=r;for(let e of i.made)t.delete(e),e.dispose();i.made=[];let{plastics:a,graphics:o,number:s}=i.choice,c=a?wd[a]:void 0,l=s?Number(Dd.exec(s)?.[1]):NaN,u=new Map;e.traverse(e=>{if(!(e instanceof H)||Array.isArray(e.material))return;e.userData[Td]??=e.material;let n=e.userData[Td],r=bd.find(([e])=>e.test(n.name.toLowerCase()))?.[1];if(!r||!(n instanceof Zt))return;let a=e.parent?.name===Ed,s=r===yd.BODY&&o?o:null,d=r===yd.PLATE&&!Number.isNaN(l),f=c?c[r]:kd(n.color);if(!c&&!s&&!d){e.material=n;return}let p=`${n.uuid}:${f}:${s??``}:${d?(a?`f`:`s`)+l:``}`,m=u.get(p);if(!m){m=n.clone();let e=m;s?(e.map=pd(s,f),e.color.set(16777215)):d?(e.map=md(l,f),e.color.set(16777215)):e.color.copy(On(f)),e.name=n.name,u.set(p,m),i.made.push(m),t.add(m)}s&&_d(e.geometry,hd.PATTERN),d&&_d(e.geometry,a?hd.FRONT_NUMBER:hd.SIDE_NUMBER),e.material=m})}var jd={apply:(e,t)=>Ad(e,vd.PLASTICS,t)},Md={apply:(e,t)=>Ad(e,vd.GRAPHICS,t)},Nd={apply:(e,t)=>Ad(e,vd.NUMBER,t)},Pd=/^rim /,Fd=`stockBikeRimMaterial`,Id={black:{colour:1447706,metalness:.3,roughness:.4,name:`rim_black`},blue:{colour:1922504,metalness:.35,roughness:.25,name:`rim_alloy_blue`},silver:{colour:14672872,metalness:.35,roughness:.15,name:`rim_chrome`}},Ld={apply({root:e,materials:t},n){let r=n?Id[n]:void 0,i=new Map,a=new Set;e.traverse(e=>{if(!(e instanceof H)||Array.isArray(e.material))return;e.userData[Fd]??=e.material;let n=e.userData[Fd];if(!Pd.test(n.name))return;if(e.material!==n&&a.add(e.material),!r||!(n instanceof Zt)){e.material=n;return}let o=i.get(n);o||(o=n.clone(),o.color.copy(On(r.colour)),o.metalness=r.metalness,o.roughness=r.roughness,o.name=r.name,i.set(n,o),t.add(o)),e.material=o});for(let e of a)t.delete(e),e.dispose()}},Rd={apply({root:e,materials:t},n){e.getObjectByName(ke)?.traverse(e=>{if(!(e instanceof H)||!R(e.name))return;let r=e=>{if(!(e instanceof Zt)||e.clippingPlanes?.length||!n&&!t.has(e))return e;let r=Ht(n??void 0,ml(e));if(t.has(e)&&gl(e)===r)return e;let i=vl(t,e,r);return _l(i,r),i};e.material=Array.isArray(e.material)?e.material.map(r):r(e.material)})}},zd={apply(){}},Bd=/^trim_(rim|spokes)_(?!whitewall)/,Vd=`stockRimMaterial`,Hd={[Cn.CHROME]:{colour:16185595,metalness:.35,roughness:.08,name:`rim_chrome`},[Cn.GOLD]:{colour:13936170,metalness:.35,roughness:.25,name:`rim_alloy_gold`},[Cn.BLACK]:{colour:1447706,metalness:.3,roughness:.4,name:`rim_black`}},Ud={apply({root:e,materials:t},n){let r=n&&Object.hasOwn(Hd,n)?Hd[n]:void 0,i=new Map,a=new Set;e.traverse(e=>{if(!(e instanceof H)||!Bd.test(e.name)||Array.isArray(e.material))return;e.userData[Vd]??=e.material;let n=e.userData[Vd];if(e.material!==n&&a.add(e.material),!r||!(n instanceof Zt)){e.material=n;return}let o=i.get(n);o||(o=n.clone(),o.color.copy(On(r.colour)),o.metalness=r.metalness,o.roughness=r.roughness,o.name=r.name,i.set(n,o),t.add(o)),e.material=o});for(let e of a)t.delete(e),e.dispose()}};function Wd(e){let t=new WeakMap,n=e=>{let n=t.get(e);n&&su(n.meshes),t.delete(e)};return{apply({root:r},i){(t.get(r)?.id??null)!==i&&(n(r),i&&t.set(r,{id:i,meshes:ed(r,({panels:t,glass:n})=>e(i,t,n))}))},release:n}}var Gd=Wd(Tu),Kd=Wd(Eu),qd={apply(){}},Jd={[dt.RIMS]:Ud,[dt.FINISH]:Rd,[dt.VINYL]:Gd,[dt.STICKER]:Kd,[dt.SUSPENSION]:qd,[dt.BIKE_PLASTICS]:jd,[dt.BIKE_GRAPHICS]:Md,[dt.BIKE_NUMBER]:Nd,[dt.BIKE_RIMS]:Ld,[dt.NEON]:zd},Yd=new Ct,Xd={OFF:`off`,RUN:`run`,FULL:`full`},Zd=120,Qd=15,$d=3,ef=8,tf=.35,nf=1,rf=.7,af={head:16771010,rear:12849178,reverse:16775408,hazard:16751135},of=15922431,sf=.5,cf=2,lf=new WeakMap,uf=new V,df=new V,ff=new V;function pf(e){let t=lf.get(e);if(t!==void 0)return t;let n=e.attributes.position,r=e.index,i=r?r.count:n.count;t=0;for(let e=0;e+2<i;e+=3)uf.fromBufferAttribute(n,r?r.getX(e):e),df.fromBufferAttribute(n,r?r.getX(e+1):e+1).sub(uf),ff.fromBufferAttribute(n,r?r.getX(e+2):e+2).sub(uf),t+=df.cross(ff).length()/2;return lf.set(e,t),t}function mf(e){return e.name===`body`||B.includes(e.name)?!0:!e.name.startsWith(`glass_`)&&pf(e.geometry)>=nf}function hf(e,t){return e===`head`?t.head>=.5?Xd.FULL:t.head>0?Xd.RUN:Xd.OFF:e===`rear`?t.brake?Xd.FULL:t.rear>0?Xd.RUN:Xd.OFF:t[e]?Xd.FULL:Xd.OFF}function gf(e,t){for(let n=0;n<e.wheels.length;n++){let r=e.wheels[n],i=n===t?rf:1;r.pivot.scale.y=i,r.pivot.position.y=r.y-(1-i)*r.radius}e.squashed=t}var _f=class{coarse;onBody;lampsOf;loader=new de().setMeshoptDecoder(It);templates=new Map;views=[];records=new WeakMap;elapsed=tf;time=0;lit=new Map;constructor(e,t,n){this.coarse=e,this.onBody=t,this.lampsOf=n}template(e){let t=this.templates.get(e.id);return t||(t=this.loader.loadAsync(e.url).then(e=>e.scene),this.templates.set(e.id,t)),t}loadModel(e){e.status===`idle`&&(e.status=`loading`,this.template(e.definition).then(t=>{if(e.removed)return;let n=t.clone(!0);n.updateMatrixWorld(!0);let r=B.map(e=>n.getObjectByName(e));if(r.some(e=>!e)||!n.getObjectByName(`body`))throw Error(`Missing body/wheel nodes`);let i=n.getObjectByName(ln);for(let t=0;t<r.length;t++){let a=r[t],o=new In,s=new In,c=i&&a.parent===i?i:n;c.attach(a),o.position.copy(a.position),a.removeFromParent(),a.position.set(0,0,0),s.add(a),o.add(s),c.add(o);let l=t<2,u=e.definition;e.wheels.push({pivot:o,spin:s,front:l,radius:l&&`frontRadius`in u?u.frontRadius:u.radius,y:o.position.y,steered:c!==n})}if(i){let t=Ae.degToRad(`rakeDeg`in e.definition?e.definition.rakeDeg:0);n.attach(i),e.steering={node:i,rest:i.quaternion.clone(),axis:new V(0,Math.cos(t),Math.sin(t))}}e.squashed=-1;let a=n.getObjectByName(ke),o=new In;n.attach(a),o.add(a),n.add(o);let s=e.definition.lamps,c=`coolHead`in e.definition&&e.definition.coolHead;n.traverse(t=>{if(!(t instanceof H))return;let n=Object.keys(s).find(e=>s[e]?.includes(t.name));if(n&&!Array.isArray(t.material)){let r=this.litVariants(t.material,n===`head`&&c?of:af[n]);e.lamps.push({mesh:t,group:n,off:t.material,lit:r,look:Xd.OFF})}t.castShadow=!this.coarse&&mf(t),t.receiveShadow=!0,e.definition.police&&S.test(t.name)&&(t.material=t.material.clone(),e.materials.add(t.material),t.material.emissive.set(1535231).convertSRGBToLinear(),e.beacons.push(t.material))}),e.root=n,e.car.mesh.add(n),e.status=`loaded`,e.undress=this.onBody?.(e.car,o),e.color&&this.paint(e.car,e.color),e.decal&&this.dress(e),Object.keys(e.parts).length&&this.fit(e),this.updateVisibility(e)}).catch(t=>{e.removed||(e.status=`failed`,console.warn(`Vehicle asset failed:`,e.definition.id,t))}))}litVariants(e,t){let n=this.lit.get(e);if(!n){let r=n=>{let r=e.clone();return r.emissive.set(t).convertSRGBToLinear(),r.emissiveIntensity=n,r.toneMapped=!1,r};n={[Xd.RUN]:r(sf),[Xd.FULL]:r(cf)},this.lit.set(e,n)}return n}light(e,t){for(let n of e.lamps){let e=hf(n.group,t);e!==n.look&&(n.look=e,n.mesh.material=e===Xd.OFF?n.off:n.lit[e])}}updateVisibility(e){let t=e.selected&&e.status===`loaded`;e.fallback.visible=!t,e.root&&(e.root.visible=t)}paint(e,t){let n=this.records.get(e);if(!n||n.definition.police||`bakedPaint`in n.definition||(n.color=t,!n.root))return;let r=n.root.getObjectByName(ke),i=Ht(n.parts[dt.FINISH],t),a=e=>{let r=e.clippingPlanes?.length?e:vl(n.materials,e,i);return r.color.set(t).convertSRGBToLinear(),hl(r,t),_l(r,i),r};r?.traverse(e=>{e instanceof H&&R(e.name)&&(e.material=Array.isArray(e.material)?e.material.map(a):a(e.material))})}decorate(e,t,n){let r=this.records.get(e);r&&!r.definition.police&&(r.decal=t,r.color=n,r.root&&this.dress(r))}setParts(e,t){let n=this.records.get(e);n&&!n.definition.police&&(n.parts=t,this.fit(n))}fit(e){if(!e.root)return;let t={root:e.root,materials:e.materials};for(let n of Object.keys(Jd))Jd[n].apply(t,e.parts[n]??null)}dress(e){if(su(e.decals),e.decals=[],!e.decal||!e.root)return;let t=e.decal;e.decals=ed(e.root,({panels:n,glass:r,sideSpan:i})=>iu(t,e.color??`#ffffff`,n,r,t===Nn.RALLY_NUMBER?i():null,`rallyNumber`in e.definition?e.definition.rallyNumber:void 0))}attach(e,t,n,r){let i={car:e,definition:Be(t),fallback:n,status:`idle`,wheels:[],materials:new Set,beacons:[],lamps:[],decal:null,decals:[],parts:e.parts??xt(),selected:!1,removed:!1,x:e.x,z:e.z,heading:e.h,travel:0,squashed:-1,distance:0,color:r,steer:0};this.views.push(i),this.records.set(e,i)}sync(e,t=e){let n=this.records.get(e);if(!n)return;let r=t.x-n.x,i=t.z-n.z,a=Math.hypot(r,i),o=t.h-n.heading;o=Math.atan2(Math.sin(o),Math.cos(o));let s=r*Math.sin(t.h)-i*Math.cos(t.h),c=Math.abs(s)>.001&&a<20?-Math.max(-.6,Math.min(.6,Math.atan(n.definition.wheelbase*o/s))):0;a<20&&(n.travel+=s),n.steer=c;let l=n.steering;l&&l.node.quaternion.copy(l.rest).multiply(Yd.setFromAxisAngle(l.axis,c));for(let e of n.wheels)e.pivot.rotation.y=e.front&&!e.steered?c:0,e.spin.rotation.x=-n.travel/e.radius;n.x=t.x,n.z=t.z,n.heading=t.h}update(e,t){if(this.elapsed+=t,this.time+=t,this.elapsed>=tf){this.elapsed=0;for(let t of this.views)t.distance=Math.hypot(t.car.x-e.x,t.car.z-e.z)-(t.selected?Qd:0);this.views.sort((e,t)=>e.distance-t.distance);let t=0;for(let e of this.views)e.selected=e.status!==`failed`&&e.distance<Zd&&(!!e.car.saleKr||t++<(this.coarse?$d:ef)),e.selected&&this.loadModel(e),this.updateVisibility(e)}for(let e of this.views){e.squashed!==(e.car.flat??-1)&&gf(e,e.car.flat??-1);for(let t of e.beacons)t.emissiveIntensity=e.selected&&Math.floor(this.time/.22)%2?1.8:0;this.lampsOf&&e.lamps.length&&e.root?.visible&&this.light(e,this.lampsOf(e.car))}}loaded(e){return this.records.get(e)?.status===`loaded`}visibleModel(e){let t=this.records.get(e)?.root;return t?.visible?t:null}steeringOf(e){let t=this.records.get(e);return t?.root?.visible&&t.steering?t.steering.node:null}definition(e){return this.records.get(e)?.definition}state(e){let t=this.records.get(e);return t?{id:t.definition.id,status:t.status,detailed:!!t.root?.visible,wheels:t.wheels.map(e=>({steer:e.steered?t.steer:e.pivot.rotation.y,spin:e.spin.rotation.x})),fallback:t.fallback.visible,lamps:Object.fromEntries(t.lamps.map(e=>[e.group,e.look])),decals:t.decals.length}:null}dispose(e){let t=this.records.get(e);if(t){if(t.removed=!0,t.root?.removeFromParent(),su(t.decals),t.root)for(let e of Object.keys(Jd))Jd[e].release?.(t.root);t.undress?.();for(let e of t.materials)e.dispose();this.views.splice(this.views.indexOf(t),1),this.records.delete(e)}}};Kt.UNKNOWN,Kt.PARALLEL,Kt.DIAGONAL,Kt.PERPENDICULAR,Kt.UNKNOWN,Kt.PARALLEL,Kt.DIAGONAL,Kt.PERPENDICULAR,Dt.length,Rn.UNKNOWN,Rn.ASPHALT,Rn.PAVING,Rn.CONCRETE,Rn.GRAVEL,Rn.UNPAVED,Rn.GRASS;function vf(e,t,n,{addedKeys:r=[],roads:i,...a}){let o=t.b.length-r.length,s=[...Array(o).fill(``),...r],c=i&&Os(t,i);return new Vc(e,t.b,s,n,{...a,baseCount:o,streetAt:c})}var yf={"street-lamp":{kind:`street-lamp`,modelId:`lamp-arm`,widthM:.3,depthM:.3,heightM:6.5,clearanceM:.5,carriagewayClearanceM:.5,treeClearanceM:1.5,dedupeRadiusM:12,junctionKeepM:0,maxSlopeDeg:15,emitter:{offset:[0,6.43,1.25],direction:[0,-1,0],coneDeg:120,rangeM:18}},bench:{kind:`bench`,modelId:`bench-wood`,widthM:1.8,depthM:.6,heightM:.8,clearanceM:.6,carriagewayClearanceM:1,treeClearanceM:2.5,dedupeRadiusM:4,junctionKeepM:8,maxSlopeDeg:8},"waste-bin":{kind:`waste-bin`,modelId:`bin-green`,widthM:.45,depthM:.45,heightM:.8,clearanceM:.3,carriagewayClearanceM:.6,treeClearanceM:2.5,dedupeRadiusM:4,junctionKeepM:8,maxSlopeDeg:8},"wheelie-bin":{kind:`wheelie-bin`,modelId:`wheelie-bin-green`,widthM:.6,depthM:.72,heightM:1.05,clearanceM:.15,carriagewayClearanceM:.5,treeClearanceM:1,dedupeRadiusM:2,junctionKeepM:3,maxSlopeDeg:10},mailbox:{kind:`mailbox`,modelId:`mailbox-green`,widthM:.36,depthM:.26,heightM:1.3,clearanceM:.3,carriagewayClearanceM:.5,treeClearanceM:1,dedupeRadiusM:3,junctionKeepM:3,maxSlopeDeg:15},"mailbox-stand":{kind:`mailbox-stand`,modelId:`mailbox-stand-4`,widthM:2.6,depthM:.3,heightM:1.3,clearanceM:.4,carriagewayClearanceM:.6,treeClearanceM:1.5,dedupeRadiusM:5,junctionKeepM:5,maxSlopeDeg:12},"street-cabinet":{kind:`street-cabinet`,modelId:`street-cabinet`,widthM:.8,depthM:.4,heightM:1.2,clearanceM:.3,carriagewayClearanceM:.8,treeClearanceM:1.2,dedupeRadiusM:4,junctionKeepM:3,maxSlopeDeg:12},"roadside-post":{kind:`roadside-post`,modelId:`roadside-post`,widthM:.12,depthM:.12,heightM:1.05,clearanceM:.2,carriagewayClearanceM:.4,treeClearanceM:.5,dedupeRadiusM:10,junctionKeepM:2,maxSlopeDeg:25},"silage-bale":{kind:`silage-bale`,modelId:`silage-bale-white`,widthM:1.3,depthM:1.5,heightM:1.5,clearanceM:.1,carriagewayClearanceM:3,treeClearanceM:1,dedupeRadiusM:1,junctionKeepM:0,maxSlopeDeg:12}};Rn.ASPHALT,Object.keys(yf),2*Math.max(...Object.values(yf).map(e=>Math.hypot(e.widthM,e.depthM)/2+e.clearanceM/2));var bf=3884098,xf=11449269,Sf=9080978,Cf=9067066,wf=3027507,Tf=3099194,Ef=2373676;function Df(e){let t=[],n=[],r=[],i=new T;for(let[a,o]of e){let e=a.index?a.toNonIndexed():a;i.set(o).convertSRGBToLinear();let s=e.getAttribute(`position`),c=e.getAttribute(`normal`);for(let e=0;e<s.count;e++)t.push(s.getX(e),s.getY(e),s.getZ(e)),n.push(c.getX(e),c.getY(e),c.getZ(e)),r.push(i.r,i.g,i.b);e.dispose(),e!==a&&a.dispose()}let a=new k;return a.setAttribute(`position`,new lt(t,3)),a.setAttribute(`normal`,new lt(n,3)),a.setAttribute(`color`,new lt(r,3)),a.computeBoundingSphere(),a}var Of=(e,t,n,r,i,a,o=0)=>new ge(e,t,n).rotateX(o).translate(r,i,a),kf=(e,t,n,r,i,a=!1)=>new ze(e,t,n,r,1,a).translate(0,i+n/2,0);function Af(e,t,n){let r=-.18,i=e-.25;return{body:Df([[kf(.16,.18,.45,8,0),Sf],[kf(.055,.1,e-.45,8,.45,!0),xf],[Of(.07,.07,t,0,i+Math.sin(.18)*t/2,t/2*Math.cos(r),r),xf],[Of(.26*n,.1*n,.55*n,0,i+Math.sin(.18)*t+.02,t),Sf]]),glass:Df([[Of(.2*n,.03,.45*n,0,i+Math.sin(.18)*t-.045,t),16051408]])}}var jf=.1,Mf=-.215-.195*Math.tan(jf)+.035/2;function Nf(){let e=[];for(let t of[-.13,0,.13])e.push([Of(1.8,.04,.11,0,.45,t),Cf]);for(let t of[.6,.74])e.push([Of(1.8,.1,.035,0,t,Mf-(t-.6)*Math.tan(jf),-.1),Cf]);for(let t of[-.78,.78])e.push([Of(.05,.43,.05,t,.215,.2),wf]),e.push([Of(.05,.8,.05,t,.405,-.24,-.1),wf]),e.push([Of(.05,.04,.5,t,.42,-.02),wf]);return{body:Df(e)}}function Pf(){return{body:Df([[kf(.025,.03,.85,6,0,!0),bf],[kf(.2,.18,.55,10,.25),Tf],[kf(.215,.215,.05,10,.8),Ef]])}}var Ff={green:3104058,black:2763821},If=1842204,Lf={green:3100474,grey:7041129,black:2763564},Rf=Object.values(Lf),zf=1974560,Bf=8022616,Vf=8227456,Hf=5068112;function Uf(e){let t=e=>new ze(.1,.1,.06,8).rotateZ(Math.PI/2).translate(e,.1,-.25);return{body:Df([[Of(.56,.92,.66,0,.5,.02),e],[Of(.6,.05,.72,0,.985,0),e],[Of(.5,.04,.04,0,1.03,-.33),If],[t(-.25),If],[t(.25),If]])}}function Wf(e,t){return[[Of(.34,.4,.2,e,1.05,0),t],[Of(.36,.025,.24,e,1.265,0,.18),t],[Of(.3,.015,.005,e,1.17,.1025),zf]]}function Gf(e){return{body:Df([[Of(.07,.86,.07,0,.43,-.02),Bf],...Wf(0,e)])}}function Kf(e){let t=.4,n=e*t,r=[[Of(.08,.9,.08,-n/2,.45,-.06),Bf],[Of(.08,.9,.08,n/2,.45,-.06),Bf],[Of(n+.08,.06,.26,0,.84,0),Bf]];for(let i=0;i<e;i++)r.push(...Wf(-n/2+t*(i+.5),Rf[i%Rf.length]));return{body:Df(r)}}function qf(){return{body:Df([[Of(.78,.12,.38,0,.06,0),Hf],[Of(.76,.98,.36,0,.61,0),Vf],[Of(.8,.08,.4,0,1.14,0),Vf]])}}var Jf=15658730,Yf=1908255,Xf=14210248;function Zf(){return{body:Df([[Of(.1,1.05,.1,0,.525,0),Jf],[Of(.105,.2,.105,0,.82,0),Yf],[Of(.01,.1,.05,-.057,.82,0),Xf],[Of(.01,.1,.05,.057,.82,0),Xf]])}}var Qf=1.5,$f=1.3,ep=.15;function tp(e){let t=Qf/2,n=$f/2,r=ep,i=[[0,-.65],[.6,-.65],[.6+r*Math.sin(Math.PI/4),-.5-r*Math.cos(Math.PI/4)],[t,-.5],[t,.5],[.6+r*Math.sin(Math.PI/4),.5+r*Math.cos(Math.PI/4)],[.6,n],[0,n]].map(([e,t])=>new ee(e,t));return{body:Df([[new Ft(i,12).rotateZ(Math.PI/2).translate(0,t,0),e]])}}var np={"lamp-arm":()=>Af(6.5,1.25,1),"lamp-arm-short":()=>Af(5,1,.8),"bench-wood":Nf,"bin-green":Pf,"wheelie-bin-green":()=>Uf(Ff.green),"wheelie-bin-black":()=>Uf(Ff.black),"mailbox-green":()=>Gf(Lf.green),"mailbox-grey":()=>Gf(Lf.grey),"mailbox-black":()=>Gf(Lf.black),"mailbox-stand-3":()=>Kf(3),"mailbox-stand-4":()=>Kf(4),"mailbox-stand-5":()=>Kf(5),"mailbox-stand-6":()=>Kf(6),"street-cabinet":qf,"roadside-post":Zf,"silage-bale-white":()=>tp(15330278),"silage-bale-green":()=>tp(4023621)},rp={GEGGA:`gegga`,PANG:`pang`,DANS:`dans`,FOTANGLAR:`fotanglar`},ip={SPLAT:`splat`,STARE:`stare`,THROW:`throw`,SHOVE:`shove`,DAMAGE:`damage`,DANCE:`dance`,SPIKES:`spikes`,SPATTER:`spatter`,PUNCTURE:`puncture`,KNOCK:`knock`},ap=[{id:rp.GEGGA,name:`Gegga`,colours:[`#ff3b6b`,`#ffd400`,`#22d3a0`,`#2e9bff`,`#b45cff`,`#39ff14`],anyWeapon:!0,effects:[{kind:ip.SPLAT,sizeK:1,onPeople:!0},{kind:ip.KNOCK},{kind:ip.STARE,s:2.5},{kind:ip.SPATTER,drops:7}]},{id:rp.PANG,name:`Pang`,colours:[`#1a1714`,`#24201c`,`#2e2924`],flightColour:`#f3ead2`,anyWeapon:!0,effects:[{kind:ip.SPLAT,sizeK:1,onPeople:!0},{kind:ip.SPATTER,drops:5},{kind:ip.THROW},{kind:ip.SHOVE},{kind:ip.DAMAGE},{kind:ip.PUNCTURE}]},{id:rp.DANS,name:`Dans`,colours:[`#ff5fd2`],anyWeapon:!0,effects:[{kind:ip.SPLAT,sizeK:.45,onPeople:!1},{kind:ip.DANCE,s:6}]},{id:rp.FOTANGLAR,name:`Fotanglar`,colours:[`#b4bcc3`],anyWeapon:!1,effects:[{kind:ip.SPIKES}]}],op={RAYS:`rays`,WORDS:`words`};function sp(e,t){let n=new In;return n.userData.effectLayer=e,t.length&&n.add(...t),n}var cp=(e,t)=>{let n=Math.sin(e*91.31+t*7.17)*43758.5453;return Math.floor((n-Math.floor(n))*t)},lp=256,up=128,dp=`#${Ee.toString(16).padStart(6,`0`)}`,fp=new Map;function pp(e,t,r=up){let i=fp.get(e);if(!i){let a=document.createElement(`canvas`);a.width=a.height=r;let o=a.getContext(`2d`);o.lineJoin=`round`,o.lineCap=`round`,o.scale(r/lp,r/lp),t(o);let s=new Se(a);s.colorSpace=Fn,i=new n({map:s,alphaTest:.5,transparent:!1}),fp.set(e,i)}return i}function mp(e,t,n){e.strokeStyle=dp,e.lineWidth=10;for(let t of n)e.beginPath(),t(e),e.stroke();e.fillStyle=t;for(let t of n)e.beginPath(),t(e),e.fill()}var hp=(e,t,n)=>r=>r.arc(e,t,n,0,Math.PI*2),gp=e=>pp(`cloud${e}`,t=>{mp(t,e,[hp(90,150,60),hp(150,120,70),hp(180,170,50),hp(120,185,45)]),t.fillStyle=`rgba(255,255,255,0.35)`,t.beginPath(),t.arc(130,100,26,Math.PI,Math.PI*1.6),t.lineTo(130,100),t.fill()}),_p=(e,t)=>pp(`word${e}${t}`,n=>{mp(n,t,[e=>{for(let t=0;t<=24;t++){let n=t/24*Math.PI*2,r=t%2?78:120;e.lineTo(128+Math.cos(n)*r,128+Math.sin(n)*r*.75)}}]),n.save(),n.translate(128,132),n.rotate(-.12),n.font=`900 ${e.length>5?46:58}px "Arial Black", Impact, sans-serif`,n.textAlign=`center`,n.textBaseline=`middle`,n.lineWidth=8,n.strokeStyle=dp,n.strokeText(e,0,0),n.fillStyle=Mp,n.fillText(e,0,0),n.restore()}),vp=new x(.5,1,3).translate(0,.5,0),yp=new Map,bp=e=>{let t=yp.get(e);return t||(t=new j({color:On(e)}),yp.set(e,t)),t},xp=new V(0,1,0);function Sp(e){let t=(e.BEATS_S??[0]).flatMap(t=>Array.from({length:e.COUNT},(n,r)=>{let i=new H(vp,bp(e.COLOURS[r%e.COLOURS.length]));return i.userData.shared=!0,i.userData.owned=[],i.renderOrder=1,{mesh:i,beat:t,slot:r,dir:new V,reach:0,width:0,delay:0}})),n=new V(...e.DIR).normalize(),r=new V().crossVectors(n,Math.abs(n.y)>.9?new V(1,0,0):xp).normalize(),i=new V().crossVectors(n,r),a=a=>{let o=Math.abs(Math.floor(a))%2147483646+1,s=()=>(o=o*16807%2147483647,o/2147483647);for(let a of t){let t=a.slot/e.COUNT*Math.PI*2+s()*.8,o=e.SPREAD_RAD*Math.sqrt(s());a.dir.copy(n).multiplyScalar(Math.cos(o)).addScaledVector(r,Math.sin(o)*Math.cos(t)).addScaledVector(i,Math.sin(o)*Math.sin(t)).normalize(),a.mesh.quaternion.setFromUnitVectors(xp,a.dir),a.reach=e.LENGTH_M*(.55+s()*.45),a.width=e.WIDTH_M*(.6+s()*.8),a.delay=a.beat+s()*.06}};return a(7),{list:t,roll:a}}function Cp(e,t){let n=new Lt(e);return n.userData.sizeM=t,n.userData.shared=!0,n.userData.owned=[],n}var wp=e=>1-(1-e)**3,Tp=e=>e<.08?e/.08*1.2:e<.16?1.2-(e-.08)/.08*.2:e>.9?(1-e)/.1:1,Ep=8,Dp=.07,Op=.08,kp=(e,t)=>{let n=Math.sin((Math.floor(e*Ep)+1)*12.9898+t*78.233)*43758.5453;return n-Math.floor(n)-.5},Ap=`tickEffects`,jp={PERIOD_S:1.4,PUFF_LIFE_S:.45,WORD_LIFE_S:.6,PUFFS:3},Mp=`#ffffff`,Np=e=>ap.find(t=>t.id===e)?.colours??[Mp],Pp=new Set([`4`,`gp`,`j`]),Fp=.6,Ip={[rp.GEGGA]:[`PLOPP!`,`SPLAT!`,`PANG!`,`PFFT!`],[rp.DANS]:[`DUNKA!`,`BOM!`]},Lp=new Set([`k`,`j`]),Rp=new Set([`rr`,`tj`,`hk`,`dk`,`km`]),zp=e=>/^d\d/.test(e)||/^m\d/.test(e)||/^f\d/.test(e)||Rp.has(e)?null:Lp.has(e)?rp.DANS:rp.GEGGA,Bp=new V;function Vp(e){e.updateMatrixWorld(!0);let t=new M().copy(e.matrixWorld).invert(),n=[];e.traverse(e=>{let r=e.geometry?.attributes?.position;if(e.isMesh&&r)for(let i=0;i<r.count;i++)n.push(Bp.fromBufferAttribute(r,i).applyMatrix4(e.matrixWorld).applyMatrix4(t).clone())});let r=Math.min(...n.map(e=>e.z)),i=n.filter(e=>e.z<r+.012);return i.reduce((e,t)=>e.add(t),new V).divideScalar(i.length).setZ(r)}function Hp(e,t){let n=zp(e);if(!n)return null;let r=Np(n),i={COLOURS:[Mp,...r.slice(0,3),Mp],DIR:[0,.03,-1],COUNT:8,SPREAD_RAD:.2,LENGTH_M:.9,WIDTH_M:.022,LIFE_S:.25},a=new In,o=Sp(i),s=Array.from({length:jp.PUFFS},(e,t)=>Cp(gp(`#${new T(r[t%r.length]).lerp(new T(Mp),Fp).getHexString()}`),.05)),c=Pp.has(e)?(Ip[n]??[]).map(e=>Cp(_p(e,r[0]),.32)):[];a.position.copy(Vp(t));for(let e of c)e.renderOrder=2;a.add(sp(op.RAYS,o.list.map(e=>e.mesh)),...s,sp(op.WORDS,c));let l=-1;return a.userData[Ap]=e=>{let t=e%jp.PERIOD_S,n=Math.floor(e/jp.PERIOD_S);n!==l&&o.roll(n*7919+101),l=n;for(let e of o.list){let n=(t-e.delay)/i.LIFE_S,r=wp(Math.min(1,Math.max(0,n*1.6))),a=wp(Math.min(1,Math.max(0,(n-.3)/.7))),o=e.width*(1-a*.6);e.mesh.visible=n>=0&&n<=1,e.mesh.position.copy(e.dir).multiplyScalar(a*e.reach),e.mesh.scale.set(o,Math.max((r-a)*e.reach,.001),o)}for(let n=0;n<s.length;n++){let r=s[n],i=t/jp.PUFF_LIFE_S,a=r.userData.sizeM*(1+wp(Math.min(i,1))*2)*Tp(Math.min(i,1))*(1+kp(e,30+n)*Dp);r.visible=i<=1,r.position.set((n-1)*.025,wp(Math.min(i,1))*.04+n*.01,-wp(Math.min(i,1))*(.08+n*.04)),r.scale.set(a,a,1)}let r=c.length?cp(n,c.length):-1;for(let n=0;n<c.length;n++){let i=c[n],a=t/jp.WORD_LIFE_S,o=i.userData.sizeM*Tp(Math.min(a,1))*(1+kp(e,40)*Dp);i.visible=n===r&&a<=1,i.position.set(.06,.12+a*.03,-.1),i.scale.set(o,o*.75,1)}},a}var G=`#2f363c`,Up=`#59636b`,Wp=`#aeb7bd`,K=`#a9803a`,Gp=`#23282c`,Kp=`#8a5a34`,qp=`#0c0e10`,Jp=`#cfe9f2`,Yp=`#1c1c1c`,Xp=`#c8261c`,Zp=`#5d7487`,Qp=`#f4f1ea`,$p=`#0c0e10`,em=`#fff3c4`,tm=`#f5c842`,nm=`#2f8f3a`,rm=`#f2c84b`,im=`#8f2d20`,am=`#c9ced3`,om=`#e9e2cf`,sm=`#3a3f44`,cm=`#a8402f`,lm=`#24262a`,um=`#ff3b6b`,dm=.016,fm=.0065,pm=.28,mm=`#355e52`,hm=`#b3261e`,gm=`#f2c230`,_m=`#d2692f`,vm=`#56616a`,ym=`#3a3a36`,bm=`#2f4a2e`,xm=`#ff6a13`,Sm=`#a87a45`,Cm=`#6b3f22`,wm=`#4a2c18`,Tm=`#efe6d2`,Em=`#26282a`,Dm=`#d9c39a`,Om=`#b7c0c4`,km=`#d4a52a`;function Am(e,t,n){let r=new c;r.moveTo(e[0][0],e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(t,n);let i=(t-n)*2;return new Bt(r,{depth:i,bevelEnabled:!0,bevelThickness:n,bevelSize:n,bevelSegments:1,curveSegments:4}).rotateY(-Math.PI/2).translate(i/2,0,0)}var jm=.01,Mm=(e,t)=>Math.max(e,t)<jm?8:12;function q(e,t,n,r,i,a=Mm(n,r)){return new ze(r,n,Math.abs(t-e),a).rotateX(t<e?-Math.PI/2:Math.PI/2).translate(0,i,(e+t)/2)}var Nm=(e,t,n,r,i,a=Mm(n,r))=>new ze(r,n,t-e,a).translate(0,(e+t)/2,i),J=(e,t,n,r,i,a)=>new ge(e,t,n).translate(r,i,a);function Pm(e,t=fm){let n=new er(e.map(([e,t,n])=>new V(e,t,n)));return new D(n,e.length*3,t,12)}var Fm=new V(0,1,0),Im=new Ct,Lm=(e,t,n)=>e.applyQuaternion(Im.setFromUnitVectors(Fm,t.clone().normalize())).translate(n.x,n.y,n.z);function Rm(e,t,n,r=fm){let i=new er(e.map(([e,t,n])=>new V(e,t,n))),a=e=>[Lm(new ze(r*1.7,r*1.7,.008,6),i.getTangentAt(e),i.getPointAt(e)),n];return[[Pm(e,r),t],a(.02),a(.98)]}var zm=(e,t=um,n=dm)=>e.map(([e,r,i])=>[new Gn(n,0).translate(e,r,i),t]);function Bm(e,t,n){let r=new c;r.moveTo(e[0][0],-e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(t,-n);return new Bt(r,{depth:t,bevelEnabled:!1}).rotateX(-Math.PI/2).translate(0,n-t,0)}var Vm=e=>[[Am([[.012,.035],[.07,.035],[.1,-.085],[.085,-.1],[.045,-.1],[.034,-.085]],.024,.006),G],[Am([[.03,.01],[.064,.01],[.084,-.074],[.05,-.074]],.029,.004),e]],Hm=e=>[[new ge(.012,.036,.01).rotateX(-.3).translate(0,.008,-.014),e],[J(.014,.006,.076,0,-.03,-.015),G],[J(.014,.062,.006,0,-.002,-.05),G]],Um=(e,t,n,r,i,a)=>[[q(e,t,n,n,r),i],[new f(n,12,6).translate(0,r,t),i],[q(e,e+.018,n*.6,n*.6,r,8),a]];function Wm(e){let t=e===4,n=t?km:hm,r=e>=3?K:Up,i=.066,a=e===1?.015:.019,o=.104,s=e===1?-.225:-.29,[c,l,u,d]=[[-.118,-.2,.015,.03],[-.1,-.205,.02,.014],[-.1,-.215,.021,.012],[-.1,-.215,.021,.012]][e-1],p=[[Am([[.08,.03],[.086,.09],[.07,o],[-.095,o],[-.11,.09],[-.11,.042],[-.08,.03]],.03,.008),n],...Vm(e===1?gm:Kp),...Hm(r),[q(-.105,s,a,a,i),G],[J(.005,.012,.012,0,i+a+(e>=3?.024:.01),s+.008),r],...Um(c,l,u,d,e>=3?mm:Wp,e>=3?K:G),...(e>=3?[-.135,-.19]:[-.16]).map(e=>[J(.01,i-d,.008,0,(i+d)/2,e),Up]),...Rm([[.012,d,c+.012],[.045,d-.01,c+.03],[.06,.02,-.02],[.058,.06,.045],[.03,.08,.092],[0,.076,.094]],e>=3?rm:Gp,r)],m;if(e===1?p.push([q(s-5e-4,s-.0015,a-.004,a-.004,i),qp]):e>=3?p.push([q(s+.055,s,a,a+.02,i),G],[q(s+.006,s-.006,a+.024,a+.024,i),K],[q(s-.0065,s-.0075,a+.012,a+.012,i),qp]):p.push([q(s+.018,s-.004,a+.006,a+.006,i),Up],[q(s-.0045,s-.0055,a-.004,a-.004,i),qp]),e===1){let e=.02,t=.141;m=q(.062,-.058,e,e,t),p.push([q(.074,.06,.023,.023,t),gm],[q(-.056,-.072,.023,.023,t),gm],...[.035,-.03].map(e=>[J(.03,.016,.012,0,.11699999999999999,e),Up]),...zm([.04,.007,-.026].map(e=>[0,.13899999999999998,e])))}else if(e===2){let e=.036,t=(e,t)=>[0,1,2].map(n=>{let r=t+n*Math.PI*2/3;return[Math.sin(r)*.018,e,Math.cos(r)*.018]});m=Nm(.12,.19,e,e,0),p.push([Nm(.10999999999999999,.126,.039999999999999994,.039999999999999994,0),Up],[Nm(.186,.202,.04,.04,0),gm],...zm([...t(.142,0),...t(.16599999999999998,Math.PI/3)]),[J(.064,.012,.15,0,.06,-.012),gm])}else{let e=.174,n=.136;m=new f(.052,14,10).translate(0,e,0),p.push([Nm(.10999999999999999,.134,.026,.03,0),Up],[Nm(.13,.142,.036,.036,0),K],[Nm(.21399999999999997,.22999999999999998,.03,.026,0),K],[Nm(.22999999999999998,.24399999999999997,.009,.012,0,8),K],[new ze(.012,.012,.006,10).rotateZ(Math.PI/2).translate(.04,n,0),K],[J(.004,.004,.025,.045,n,.012),K],[Nm(.134,.14800000000000002,.004,.004,.024,6).translate(.05,0,0),gm],[J(.064,.012,.15,0,.06,-.012),t?hm:im],...[-.07,.055].map(e=>[J(.06999999999999999,.007,.007,0,.06,e),K]),[q(-.108,-.13,a+.012,a+.008,i),K],[q(.08,.1,.014,.014,.076,8),K],...Rm([[-.03,.136,0],[-.06,.128,-.025],[-.064,.11,-.075],[-.044,.09,-.104],[-.02,.078,-.114]],Gp,K,fm*.85)),t&&p.push([J(.002,.05,.09,-.031,.058,-.02),Tm],[J(.002,.024,.074,-.032,.054,-.02),am],...[-.044,-.02].map(e=>[J(.002,.016,.016,-.033,.054,e),gm]),[Pm([[-.034,.04,.06],[-.03-.012,0,.07],[-.04,-.03,.06]],.0015),Wp],[new ze(.013,.013,.003,12).rotateZ(Math.PI/2).translate(-.04,-.044,.06),K]),p.push(...zm([[-.02,-.024,-.012],[.014,-.027,-.018],[0,-.028,.018],[-.026,-.012,.014],[.028,-.014,.008],[.004,-.004,-.004],[-.012,.004,-.028],[.018,.008,.024],[-.016,.014,.012]].map(([t,n,r])=>[t,e+n,r])).map(([e,n],r)=>[e,t&&r===5?km:n]))}return{name:[`Ärtpuffra`,`Pickadoll`,`Pistol 3`,`Trisspuffran`][e-1],parts:p,glass:m}}function Gm(e){let t=e===1?Sm:Cm,n=e===3?K:Up,r=.088,i=.01,a=[-.62,-.7,-.8][e-1],o=.058,s=.016,c=e===1?4:5,l=e=>-.11399999999999999-.16000000000000003/c*e,u=[[Am([[.36,.064],[.13,.07],[.05,.075],[-.075,.075],[-.082,.058],[-.072,.042],[.07,.03],[.36,-.08]],.02,.006),t],[J(.038,.15,.012,0,-.008,.368),bm],...Vm(t),...Hm(n),[q(.05,-.07,.016,.016,r),G],[q(-.07,a,i,i,r),G],[q(a+.02,a-.004,.014,.014,r),n],[q(a-.0045,a-.0055,.006,.006,r),qp],[q(-.278,-.29200000000000004,.019,.019,o),n],[J(.03,.052,.012,0,.075,-.30000000000000004),n],...zm(Array.from({length:c},(e,t)=>[0,o,l(t)]),um,.012),[Pm([[0,-.055,.29],[.004,-.13,.13],[.004,-.12,-.02],[0,.03,-.065]],.0045),xm]];if(e===1&&u.push([J(.004,.014,.01,0,.105,a+.03),G],[J(.018,.012,.008,0,.108,-.02),G]),e>=2){let t=.128,r=e===3?.014:.011,i=e===3?.06:.04,a=e===3?-.2:-.14;u.push([q(i,a,r,r,t),G],[q(a,a-.035,r,r+.008,t),n],[q(i+.02,i,r+.005,r,t),n],...[i-.04,a+.04].map(e=>[J(.008,.026,.012,0,.108,e),Up]),[J(.042,.02,.1,0,.078,.2),bm],...Array.from({length:c-1},(e,t)=>[q(l(t+.5)+.002,l(t+.5)-.002,.018000000000000002,.018000000000000002,o),K]))}if(e===3){let e=-.31000000000000005;u.push([q(a+.09,a+.05,.02,.02,r),Up],[q(a+.096,a+.09,.022,.022,r),K],[Nm(.13999999999999999,.154,.008,.008,-.07,8),K],[J(.044,.036,.018,0,.058,-.087),Tm],[Lm(new x(.006,.05,5).translate(0,.025,0),new V(1,.5,.25),new V(.014,r,.03)),Tm],...[-1,1].map(t=>[Pm([[t*.008,.046,e],[t*.06,-.07200000000000001,-.3400000000000001]],.005),G]),[J(.03,.012,.014,0,.042,e),K])}else u.push([Lm(new ze(.005,.005,.03,6).translate(0,.015,0),new V(1,.3,0),new V(.014,r,.03)),G]);return{name:[`Luftgevär`,`Rifle 2`,`Älgstudsare`][e-1],parts:u,glass:q(-.09,-.28,s,s,o)}}function Km(e,t=!1){let n=t?km:om,r=e===1?Up:K,i=.078,a=.012,o=[-.34,-.38,-.42][e-1],s=.047,c=[-.2,-.3,-.34][e-1],l=e===1?3:4,u=l*.033+.01,d=.012,f=.044+.006,p=(e,t=0)=>[f,.08+t,.04-e],m=(e,t,n)=>new ze(n,n,t,12).rotateX(-Math.PI/2).translate(...p(e)),h=e=>.026000000000000002+e*.033,g=d/2+u+.005,_=d/2+u/2,v=[[Am([[.072,.034],[.082,.078],[.064,.094],[-.08,.094],[-.1,.082],[-.1,.036]],.024,.007),n],...Vm(e===1?sm:Kp),...Hm(e===3?K:Up),[q(-.1,o,a,a,i),G],[q(o+.03,o-.006,.019,.019,i),G],[q(o-.0065,o-.0075,.009000000000000001,.009000000000000001,i),qp],[J(.005,.012,.012,0,.09+.011,o+.01),Up],[q(-.1,c,.016,.016,s),Up],[q(c,c-.018,.018,.018,s),r],[J(.008,.04,.008,0,.125/2,c+.05),G],...Rm([[0,.062,.084],[-.032,.054,.055],[-.032,.046,-.03],[-.03,.044,-.1],[-.014,s,-.13]],cm,r,fm*.85)],y=[[m(0,d,.024),Up],[m(g,.012,.023),r],...zm(Array.from({length:l},(e,t)=>p(h(t))),t?tm:um)],b=[m(_,u,.02)];e>=2&&y.push(...Array.from({length:l-1},(e,t)=>[m(h(t+.5),.004,.022),K]),[m(g+.02,.03,.004),Up],[m(g+.038,.008,.01),K]),e===3&&y.push(...[-1,1].map(e=>[new ge(.004,.006,u).translate(...p(_,e*.023)),K]));for(let t of e===3?[1,-1]:[1]){let e=t===1?0:-2*f;v.push(...[.015,-.06].map(e=>[J(.02,.016,.014,t*.03,.08,e),G]),...y.map(([n,r])=>[t===1?n:n.clone().translate(e,0,0),r])),t===-1&&b.push(b[0].clone().translate(e,0,0))}if(e===2){let e=.111,t=.009;v.push([q(-.075,-.19,t,t,e),G],[q(-.19,-.21,t,.013999999999999999,e),K],[q(-.075,-.06,t,.012,e),K],...[-.1,-.17].map(e=>[J(.006,.016,.01,0,.096,e),Up]))}if(e===3){let e=.12,n=t?.019:.013,r=c+.04;v.push([q(o+.07,o+.03,.022,.022,i),Up],[q(o+.076,o+.07,.024,.024,i),K],[q(-.04,-.25,n,n,e),G],[q(-.25,-.285,n,n+.008,e),K],[q(-.04,-.018,n,n+.005,e),K],[Nm(e+n-.002,e+n+.012,.008,.008,-.13,8),K],...[-.075,-.21].map(e=>[J(.008,.022,.012,0,.098,e),Up]),...t?[[Nm(e+n-.002,e+n+.09,.0025,.0015,-.2,6),K],[new Gn(.008,1).translate(0,e+n+.096,-.2),tm],[J(.002,.02,.12,-.025,.06,-.01),Tm]]:[],...[-1,1].map(e=>[Pm([[e*.008,.035,r],[e*.055,-.063,r-.03]],.004),G]),[J(.03,.012,.014,0,.033,r),K])}return{name:t?`Guldärtpuffran`:`Air pistol ${e}`,parts:v,glass:E(b.map(e=>[e,Jp]))}}function qm(e){let t=-.02,n=e===3?K:Up,r=.028,i=.068,a=e===3?-.215:-.2,o=[.015,.012,.011][e-1],s=[[[0,0]],[[-.013,0],[.013,0]],[[0,.013],[-.012,-.008],[.012,-.008]]][e-1],c=[.013,.017,.021][e-1],l=[Wp,Xp,Zp][e-1],u=.106+c+.007,d=.045,f=[2,5,7][e-1],p=f*.033+.012,m=e===3?.07:0,h=e=>[0,-.1-p*e,d-m*e*e],g=new er([0,.25,.5,.75,1].map(e=>new V(...h(e)))),_=Math.atan2(2*m,p),v=[[Am([[.085,.036],[.091,.09],[.081,.1],[t,.1],[t,.036]],r,.006),vm],[Am([[t,.036],[t,.1],[-.105,.1],[-.115,.09],[-.115,.036]],r,.006),_m],[J(.06,.07,.007,0,.068,t),ym],[J(.044,.14,.052,0,-.035,d),G],[J(.05,.07,.04,0,-.04,d),e===1?sm:Kp],...Hm(n),...s.flatMap(([e,t])=>[[q(-.111,a,o,o,i+t).translate(e,0,0),G],[q(a-5e-4,a-.0015,o-.004,o-.004,i+t).translate(e,0,0),qp]]),[J(.016,.014,.024,.034,.082,-.03),n],[J(.006,.014,.008,0,.113,-.105),G],...Um(.045,-.06,c,u,l,e===3?K:G),...[.02,-.045].map(e=>[J(.026,.014,.01,0,.11,e),Up]),...Rm([[0,u,.051],[.012,u+.004,.078],[.016,.09,.103],[0,.07,.093]],e===3?rm:Gp,n)],y;if(e===1){let e=.028;y=Nm(-.181,-.10600000000000001,e,e,d),v.push([Nm(-.10800000000000001,-.092,.031,.031,d),Xp],...zm([-.128,-.158].map((e,t)=>[t?.006:-.005,e,d+(t?-.004:.004)])))}else y=new D(g,16,.02,12),v.push([Nm(-.112,-.096,.025,.025,d),n],[new ze(.023,.023,.012,12).rotateX(_).translate(...h(1)),n],...zm(Array.from({length:f},(e,t)=>h((.026000000000000002+t*.033)/p))));return e===2&&v.push([J(.058,.03,.01,0,i,a+.016),n],[J(.012,.012,.03,0,u+c+.004,.06),Yp]),e===3&&v.push([q(a+.022,a+.01,.03,.03,.069),K],[q(-.109,-.121,.03,.03,.069),K],[Nm(-.05,.036,.015,.013,-.09),Kp],[Nm(-.058,-.05,.017,.017,-.09),K],...Rm([[-.028,.08,0],[-.048,.09,-.04],[-.046,.094,-.1],[-.022,.086,-.14]],Gp,K,fm*.85)),{name:e===1?`Kpisten`:`Sprayer ${e}`,parts:v,glass:y}}function Jm(e){let t=e===1?Dm:Em,n=.016,r=-.97,i=[[new ze(.012,.012,.1,8).rotateZ(Math.PI/2),Dm],[new me(.05,.01,6,12,Math.PI).rotateX(-Math.PI/2),t],[q(-.05,-.94,n,n,0,10),t],[q(-.9099999999999999,r,.019,.022,0,10),e===1?Om:Em]];if(e===1)i.push([J(.2,.004,.26,0,0,-1.1),Om],[q(-.42,-.48,.018000000000000002,.018000000000000002,0,10),Yp]);else{let t=[[-.1,r],[.1,r],[.1,-1.16],[0,-1.25],[-.1,-1.16]];if(i.push([Bm(t,.005,.0025),Om],...[-1,1].map(e=>[J(.07,.012,.02,e*.062,.004,-.98),Em]),[new ze(.045,.05,.002,9).translate(.02,.0035,-1.0899999999999999),um],[new ze(.012,.014,.002,6).translate(-.04,.0035,-1.04),um]),e===3){let e=`#8a6a3a`;i.push(...[-1,1].map(e=>[Pm([[e*.1,5e-4,-1.16],[0,5e-4,-1.25]],.004),K]),[Pm([[.026,.006,-.3],[.026,.008,-.6],[.03,.012,-.78]],.005),e],...[-1,1].map(t=>[Pm([[.03,.012,-.78],[.03+t*.03,.03,-.9],[.03+t*.05,.05,-.97]],.004),e]),...[-.36,-.62].map(e=>[q(e,e-.03,.028,.028,.004,10),Yp]))}}for(let[e]of i)e.rotateZ(Math.PI/2);return{name:`Shovel ${e}`,parts:i,glass:new k}}function Ym(){let e=.02,t=new V,n=[[new at(.014),ym]];for(let[r,i,a]of[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]){let o=new V(r,i,a).normalize();n.push([Lm(new ze(.0035,.009,.05,3,1,!0).translate(0,.05/2,0),o,t),_m],[Lm(new x(.0035,e,3,1,!0).translate(0,.07-e/2,0),o,t),um])}let r=new Ct().setFromUnitVectors(new V(1,1,1).normalize(),Fm);return n.map(([e,t])=>[e.applyQuaternion(r).translate(0,.023333333333333334,0),t])}function Xm(e){let t=[];for(let n=0;n<e;n++){let r=n*2.39996,i=e===1?0:.12+.07*Math.sqrt(n);t.push(...Ym().map(([t,n])=>[t.rotateY(r*1.7).translate(Math.cos(r)*i,-.12,Math.sin(r)*i-(e===1?0:.25)),n]))}return{name:e===1?`Fotangel`:`Fotanglar on the road`,parts:t,glass:new k}}function Zm(){let e=.072,t=.27,n=-.29,r=(r,i)=>Pm([[-r,e+i,n+(t-r)*.25],[-r*.5,e+i,-.385],[0,e+i,-.395],[r*.5,e+i,-.385],[r,e+i,n+(t-r)*.25]],.011).translate(0,-(e+i),0).scale(1,.4,1).translate(0,e+i,0),i=.04,a=.045;return{name:`Gamla Bettan`,parts:[[Am([[.3,.06],[.1,.066],[.05,e],[-.38,e],[-.39,.05],[-.1,.04],[.07,.028],[.3,-.07]],.022,.006),wm],...Vm(wm),...Hm(K),[J(.012,.006,.38,0,.075,-.15),G],[J(.03,.02,.025,0,.08199999999999999,-.02),K],[r(t,.004),km],[r(t*.62,-.006),km],[J(.05,.03,.03,0,.06799999999999999,-.38),Em],...[-1,1].map(e=>[Pm([[e*t,.076,n],[e*.012,.08399999999999999,-.03]],.0025),xm]),[q(-.035,-.33,.004,.004,.08199999999999999,6),Tm],...zm([[0,.08199999999999999,-.345]]),[new me(.026,.006,6,14).scale(1,.8,1).translate(0,.056,-.16),Wp],[J(.003,.034,.13,-.023,0,.19),Tm],[new me(.045,.007,6,16,Math.PI*1.5).rotateZ(Math.PI*.75).rotateX(Math.PI/2).translate(0,.06199999999999999,-.44999999999999996),Em],...[-.11,-.24].map(e=>[J(.03,.012,.014,.025,a,e),Em]),[q(-.07,-.08,.019,.019,a).translate(i,0,0),K],[q(-.27,-.28,.019,.019,a).translate(i,0,0),K],...zm([-.1,-.13].map(e=>[i,a,e]),um,.012),...[-.16,-.2].map(e=>[q(e,-.26,.003,.003,.051,6).translate(i,0,0),Tm])],glass:q(-.08,-.27,.016,.016,a).translate(i,0,0)}}var Qm=`#ff5fd2`,$m=`#1d1f22`,eh=nt,th=`#a9adb0`,nh=`#cfd2cc`,rh=`#d42a1e`,ih=`#ff6a2a`,ah=`#c9d0d6`,oh=`#111214`,sh=`#d9541a`,ch=`#e6a419`,lh=`#555b63`;function uh(e,t,n=.002){let r=new c;r.moveTo(-e[0][0],e[0][1]);for(let[t,n]of e.slice(1))r.lineTo(-t,n);let i=t<0?-n:0;return new Bt(r,{depth:n,bevelEnabled:!1}).rotateY(Math.PI/2).translate(t+i,0,0)}function dh(e,t,n,r){let i=(e,t)=>[[r+e/2,n+t],[r-e/2,n+t],[r,n+t+e*.866]],a=t<0?-.001:.001;return[[uh(i(e,0),t),rh],[uh(i(e*.55,e*.13),t+a),ih]]}var fh=(e,t,n,r)=>[[new me(e,e*.12,6,20).translate(t,n,r),$m],[q(r,r+e*.5,e,e*.3,n,16).translate(t,0,0),lh],[new f(e*.3,10,6).scale(1,1,.5).translate(t,n,r-e*.05),$m]];function ph(e){let t=[...Vm($m),...Hm(Up)],n;if(e===1){let e=.07,r=.026,i=.196;n=new Ft([[.009,.10200000000000001],[.022,.116],[.022,i],[0,i]].map(([e,t])=>new ee(e,t)),12).translate(0,0,0),t.push([q(.085,-.25,r,r,e),nh],[q(.095,.08,.028999999999999998,.028999999999999998,e),nh],[Nm(.092,.10400000000000001,.012,.012,0),Xp],...zm([.132,.156,.178].map((e,t)=>[t===1?.004:-.003,e,0]),Qm),[J(.07,.064,.085,0,e,-.29),$m],...fh(.024,0,e,-.3335),[J(.074,.068,.018,0,e,-.262),th],[q(-.13,-.155,.027999999999999997,.027999999999999997,e),th],[J(.072,.004,.06,0,.036000000000000004,-.29),eh],...dh(.05,.036,.04800000000000001,-.29))}else{let e=.15,r=.075,i=-.231,a=.15,o=-.15/2-.022;n=q(-.08,-.22,.018,.018,.045).translate(o,0,0),t.push([J(.05,.05,.1,0,.06,-.02),$m],[J(.15,e,.16,0,r,-.30000000000000004/2),lm],...fh(.06,0,r,i),...[-1,1].flatMap(t=>[[J(.154,.006,.006,0,r+t*.077,i),eh],[J(.006,e,.006,t*.077,r,i),eh]]),[Pm([[0,a,-.1],[0,.185,-.30000000000000004/2],[0,a,-.2]],.008),$m],...[-.1,-.2].map(e=>[J(.03,.01,.016,-.085,.045,e),G]),...zm(Array.from({length:4},(e,t)=>[o,.045,-.1-t*.031]),Qm,.014),...dh(.08,.076,.024999999999999994,-.30000000000000004/2))}return{name:`Dunken ${e}`,parts:t,glass:n}}function mh(){let e=`#1b1b1b`,t=-.1025,n=.235;return{name:`Dunken 3 (Basbazookan)`,parts:[[J(.045,.15,.045,0,0,0),eh],[J(.06,.05,.045,0,.045,-.045),e],[J(.03,.03,.02,0,.045,-.0775),Up],[J(.32,.32,.46,.03,n,.14),`#55585e`],[J(.28,.04,.025,.03,.355,t),e],[J(.28,.04,.025,.03,.11499999999999999,t),e],[J(.04,.2,.025,-.09,n,t),e],[J(.04,.2,.025,.15,n,t),e],[J(.2,.2,.01,.03,n,-.095),lh],[J(.1,.1,.035,.03,n,-.1075),eh],[J(.33,.33,.05,.03,n,0),th],[J(.01,.08,.26,.195,.265,.21),Qp],[J(.01,.03,.16,.2,.265,.22),eh],...[.3,.05].map(e=>[J(.03,.01,.016,-.162,.13499999999999998,e),G]),...zm(Array.from({length:6},(e,t)=>[-.16999999999999998,.13499999999999998,.32-t*.031]),Qm,.014),...dh(.1,.18,.10499999999999998,.06)],glass:q(.34,.14,.018,.018,.13499999999999998).translate(-.16999999999999998,0,0)}}function hh(){let e=-.2,t=-.03,n=e=>{let t=(e,t)=>[[-.18000000000000002,t],[-.18000000000000002,t+.04*e],[-.08,t+.042*e],[-.04,t+.028*e],[-.01,t+.036*e],[.02,t+.02*e],[.05,t+.022*e],[.02,t+.008*e],[-.03,t+.006*e]];return[[uh(t(1,.045),e),sh],[uh(t(.55,.052),e+(e<0?-.001:.001)),ch]]};return{name:`Kassettbandaren`,parts:[[Am([[.085,.03],[.09,.1],[.04,.11],[-.19,.1],[e,.085],[e,.035]],.034,.006),oh],...Vm(Tm),...Hm(ah),...n(.034),...n(-.034),[J(.07,.034,.008,0,.058,-.20400000000000001),ah],...[-.012,0,.012].map(e=>[J(.004,.024,.004,e,.058,-.20900000000000002),oh]),...[-1,1].flatMap(e=>[[q(-.198,-.20800000000000002,.014,.014,.09).translate(e*.022,0,0),ah],[q(-.20800000000000002,-.21000000000000002,.01,.01,.09).translate(e*.022,0,0),em],[q(-.18000000000000002,-.27,.011,.013,.018).translate(e*.02,0,0),ah],[q(-.2705,-.2715,.008,.008,.018).translate(e*.02,0,0),qp]]),[J(.08,.012,.014,0,.034,-.20600000000000002),ah],[J(.03,.018,.06,0,.115,-.12),ah],[J(.024,.012,.002,0,.116,-.151),oh],[J(.02,.012,.11,0,.112,t),ah],[J(.013,.018,.1,0,.16899999999999998,t),Tm],...[-.025,.025].map(e=>[new ze(.011,.011,.014,10).rotateZ(Math.PI/2).translate(0,.149,t+e),Qp]),...zm([-.04,-.012,.012,.04].map(e=>[0,.12499999999999999,t+e]),Qm,.005),[Pm([[-.036,.09,.06],[-.046,.05,.068],[-.048,.02,.064]],.0012),Qp],[new ge(.022,.022,.022).rotateY(.5).rotateX(.3).translate(-.05,.004,.072),Qp],[new ge(.022,.022,.022).rotateY(-.3).rotateZ(.4).translate(-.044,-.02,.054),Qm],[Pm([[.016,.12,-.12],[.03,.11,-.12],[.04,.09,-.12]],.001),Qp],[uh([[-.12,.09],[-.105,.07],[-.11,.07],[-.1,.05],[-.106,.05],[-.1,.035],[-.14,.035],[-.134,.05],[-.14,.05],[-.13,.07],[-.135,.07]],.04,.003),nm]],glass:J(.012,.064,.1,0,.145,t)}}function gh(){let e=.09,t=-.07,n=.15,r=.035,i=.045;return{name:`Ljuva åren`,parts:[[J(.11,.12,.14,0,e,t),km],...Vm(Kp),...Hm(K),[new me(.05500000000000001,.005,6,20,Math.PI).translate(0,n,t),ah],[new me(.017000000000000005,.004,6,20,Math.PI).translate(0,n,t),ah],...[.06,.075,.09,.105].map(e=>[J(.08,.005,.004,0,e,-.14200000000000002),ah]),[q(-.14,-.24,.014,.014,i),ah],[q(-.24,-.29,.014,.04,i,16),K],[q(-.2905,-.2915,.034,.034,i,16),qp],[new ze(.052,.052,.004,24).rotateZ(Math.PI/2).translate(.058,e,t),$p],[new ze(.016,.016,.0045,12).rotateZ(Math.PI/2).translate(.059,e,t),Xp],[J(.002,.024,.11,-.056,.06,t),Tm],...zm(Array.from({length:9},(e,i)=>{let a=Math.PI*(i+.5)/9;return[Math.cos(a)*r,n+Math.sin(a)*r,t]}),Qm,.012)],glass:new me(r,.017,10,24,Math.PI).translate(0,n,t)}}var _h=`#f2f0ea`,vh=`#b5562a`,yh=`#7d6a86`,bh=`#8c8f8a`,xh=`#4b5134`,Sh=[_h,vh,yh,eh],Ch={Y:.09,BARREL_R:.02,BUNDLE_R:.06,REAR_Z:-.38,MUZZLE_Z:-1.02};function wh(e,t,n){let r=e=>{let t=e/6*Math.PI*2;return[Math.cos(t)*Ch.BUNDLE_R,Math.sin(t)*Ch.BUNDLE_R]};return[...Array.from({length:6},(i,a)=>{let[o,s]=r(a);return[[q(e,t,Ch.BARREL_R,Ch.BARREL_R,n).translate(o,s,0),G],[q(t,t-.004,Ch.BARREL_R*.6,Ch.BARREL_R*.6,n).translate(o,s,0),qp]]}).flat(),[q(e,t+.02,.012,.012,n),Em]]}function Th(){let{Y:e,REAR_Z:t,MUZZLE_Z:n}=Ch,r=(t,n,r)=>[q(t,t-.03,n,n,e),r];return{name:`Minigun`,parts:[[J(.13,.14,.3,0,e,-.05),Em],[J(.134,.06,.09,0,e+.025,.03),vm],[J(.136,.022,.05,0,e-.045,-.13),_m],[J(.06,.012,.08,0,e+.08,-.3),_m],...Vm(Gp),...Hm(G),[q(-.2,t,.08,.08,e),Em],[q(-.25,-.28,.083,.083,e),vm],...wh(t,n,e),r(-.66,.085,Em),[q(-.8,-.85,.083,.083,e),bh],r(n+.04,.086,Em),[Nm(e+.07,e+.16,.01,.01,.02),G],[Nm(e+.07,e+.16,.01,.01,-.26),G],[q(.04,-.28,.012,.012,e+.16),G],[q(-.04,-.2,.017,.017,e+.16),bh],[J(.04,.03,.05,0,e-.085,-.3),Em],[Nm(e-.21,e-.09,.017,.017,-.3),Gp],[J(.09,.1,.14,-.13,e-.08,-.08),xh],[new ge(.006,.08,.14).rotateZ(.6).translate(-.195,e,-.08),xh],...zm([[-.14,e-.022,-.08],[-.11,e-.018,-.05],[-.12,e-.02,-.11],[-.15,e-.016,-.03]],um),...Rm([[-.13,e-.03,-.14],[-.14,e+.06,-.21],[-.066,e+.05,-.19]],Gp,G,.02)],glass:new k}}var Eh=`#c9ccc8`,Dh=`#ece3cc`,Oh={Y:.045,CYLINDER_R:.028,CYLINDER_Z:[-.012,-.072],MUZZLE_Z:-.34};function kh(){let{Y:e,CYLINDER_R:t,MUZZLE_Z:n}=Oh,[r,i]=Oh.CYLINDER_Z,a=Array.from({length:6},(n,r)=>{let a=r/6*Math.PI*2+Math.PI/6;return[new Gn(.007,0).translate(Math.cos(a)*t*.62,e+Math.sin(a)*t*.62,i-.002),Sh[r%Sh.length]]});return{name:`Rock-Rullen`,parts:[[J(.03,.07,.11,0,e-.005,-.04),oh],[J(.016,.012,.13,0,e+.035,-.08),oh],[q(r,i,t,t,e),Eh],...[r,i+.006].map(n=>[q(n,n-.006,t+.002,t+.002,e),km]),...a,[q(-.075,n,.011,.011,e),Eh],[q(-.08,n+.09,.005,.005,e-.017),Eh],[q(n+.02,n,.0135,.0135,e),km],[q(n-.001,n-.003,.006,.006,e),qp],[J(.003,.012,.016,0,e+.016,n+.012),Eh],[new ge(.01,.034,.012).rotateX(.5).translate(0,e+.04,.022),oh],[Am([[-.002,.02],[.03,.03],[.06,.005],[.078,-.05],[.072,-.095],[.045,-.1],[.032,-.06],[.012,-.02]],.015,.004),Eh],[Am([[.022,.012],[.05,0],[.064,-.05],[.058,-.086],[.045,-.088],[.035,-.055],[.018,-.018]],.0175,.003),Dh],[J(.036,.016,.014,0,-.04,.048),vh],...Hm(Eh),[new me(.008,.002,6,12).rotateY(Math.PI/2).translate(0,-.106,.058),Eh],[new x(.012,.06,8).rotateX(Math.PI).translate(0,-.143,.058),vh],[new x(.005,.014,8).rotateX(Math.PI).translate(0,-.179,.058),_h]],glass:new k}}var Ah=()=>new k,jh=`#16181b`;function Mh(e,t,n,r){let i=t.clone().sub(e);return Lm(new ge(n,i.length(),r),i,e.clone().add(t).multiplyScalar(.5))}function Nh(){return{name:`Däckjärnet`,parts:[[q(.07,-.55,.016,.016,0),G],[J(.026,.006,.05,0,0,.09),G],[Nm(-.075,.012,.018,.018,-.56),G],[Nm(-.08,-.07,.012,.012,-.56),qp]],glass:Ah()}}function Ph(){let e=-.32;return{name:`Hjulkorset`,parts:[[q(.05,-.62,.012,.012,0),oh],[new ze(.012,.012,.6,12).rotateZ(Math.PI/2).translate(0,0,e),oh],[q(.06,-.08,.017,.017,0),jh],[q(-.62,-.665,.02,.018,0),ah],...[-1,1].map(t=>[new ze(.019,.02,.045,12).rotateZ(Math.PI/2).translate(t*.32,0,e),ah]),[J(.032,.032,.032,0,0,e),ah],[q(-.52,-.62,.0135,.0135,0),vh],...[-1,1].map(t=>[new ze(.0135,.0135,.1,12).rotateZ(Math.PI/2).translate(t*.25,0,e),vh]),[Nm(-.05,-.012,.002,.002,-.29000000000000004),Gp],[J(.06,.06,.06,0,-.08,-.29000000000000004),_h],...[-.015,.015].map(e=>[J(.012,.012,.002,e,-.08,-.259),oh])],glass:Ah()}}function Fh(){let e=new V(0,0,-.42),t=new V(0,0,-.72),n=new V(0,.1,-.57),r=new V(0,-.1,-.57);return{name:`Domkraften`,parts:[[q(.05,-.07,.016,.016,0),jh],[q(-.07,e.z,.008,.008,0),G],[q(e.z,t.z-.02,.011,.011,0),K],...[-.47,-.52,-.62,-.67].map(e=>[q(e,e-.006,.015,.015,0),K]),...[[e,n],[n,t],[e,r],[r,t]].map(([e,t])=>[Mh(e,t,.036,.012),Em]),...[e,t].map(e=>[new ze(.014,.014,.05,10).rotateZ(Math.PI/2).translate(e.x,e.y,e.z),K]),[J(.07,.016,.1,0,n.y+.012,n.z),oh],[J(.09,.014,.24,0,r.y-.012,r.z),oh],[J(.03,.004,.12,0,r.y-.003,r.z),vh]],glass:Ah()}}function Ih(){return{name:`Kammen`,parts:[[J(.01,.026,.42,0,.012,-.12),ah],...Array.from({length:16},(e,t)=>[J(.008,.034,.006,0,-.018,-.09+-.23*t/15),ah]),[J(.012,.03,.1,0,.012,.04),oh]],glass:Ah()}}var Lh={1:()=>Wm(1),2:()=>Wm(2),3:()=>Wm(3),4:()=>Wm(4),r1:()=>Gm(1),r2:()=>Gm(2),r3:()=>Gm(3),gp:()=>Km(3,!0),g:Zm,s1:()=>qm(1),s2:()=>qm(2),s3:()=>qm(3),m1:()=>Jm(1),m2:()=>Jm(2),m3:()=>Jm(3),d1:()=>ph(1),d2:()=>ph(2),d3:mh,k:hh,j:gh,mg:Th,rr:kh,tj:Nh,hk:Ph,dk:Fh,km:Ih,f1:()=>Xm(1),f7:()=>Xm(7)},Rh=new He({color:new T(Jp).convertSRGBToLinear(),transparent:!0,opacity:pm,depthWrite:!1});function zh(e){return Bh((Object.hasOwn(Lh,e)?Lh[e]:Lh[1])())}function Bh(e){let t=new In,n=new H(E(e.parts),N);return n.castShadow=!0,t.add(n),e.glass.getAttribute(`position`)?.count&&t.add(new H(e.glass,Rh)),{name:e.name,model:t}}var Vh=`#806a55`,Hh=`#574a40`,Uh=`#c8bfae`,Wh=`#c9b48e`,Gh=[[.75,.85,1.9,0,1.45,-.15,Vh],[.7,.3,.7,0,1.95,.45,Hh],[.5,.55,.5,0,1.85,.95,Hh],[.38,.4,.55,0,1.8,1.38,Vh],[.34,.34,.32,0,1.72,1.75,Hh],[.12,.28,.12,0,1.45,1.25,Hh],...m([.08,.18,.06,.2,2.08,1.2,Vh]),...m([.35,.07,.08,.3,2.12,1.2,Wh]),...m([.22,.13,.1,.3,2,1.06,Hh]),[.4,.14,.42,.62,2.21,1.15,Wh],[.08,.14,.08,.82,2.33,1.3,Wh],[.08,.14,.08,.82,2.33,1.12,Wh],[.08,.14,.08,.78,2.33,.96,Wh],[.34,.12,.36,-.59,2.2,1.17,Wh],[.08,.12,.08,-.76,2.3,1.28,Wh],[.08,.12,.08,-.76,2.3,1.08,Wh],...m([.2,.5,.24,.24,.85,.5,Vh]),...m([.2,.5,.24,.24,.85,-.8,Vh]),...m([.14,.62,.16,.24,.31,.5,Uh]),...m([.14,.62,.16,.24,.31,-.8,Uh]),...m([.17,.1,.21,.24,.05,.52,Hh]),...m([.17,.1,.21,.24,.05,-.78,Hh]),[.12,.16,.06,0,1.72,-1.13,Hh]],Kh=.375,qh=Gh.map(([e,t,n,r,i,a,o])=>[e,t,n,r,i,a-Kh,o]);Math.max(...qh.map(([,,e,,,t])=>Math.abs(t)+e/2));var Jh=e=>[e,[e[0],e[1],e[2],-e[3],e[4],e[5],e[6]]],Yh={SKATA:`skata`,GRASAND:`grasand`,TRANA:`trana`,HAVSORN:`havsorn`,ALG:`alg`,HOFMASTAREN:`hofmastaren`},Xh=`#33373f`,Zh=`#9a9c98`,Qh=`#2b2f36`,$h=`#3a3d44`,eg={[Yh.HOFMASTAREN]:{name:`Hofmästaren`,scale:1.1,parts:[[.13,.16,.13,0,.14,0,Zh],[.09,.1,.012,0,.17,.071,wn],[.075,.028,.014,0,.222,.083,gt],[.024,.032,.014,0,.222,.085,`#b85a22`],[.09,.06,.09,0,.245,.015,Xh],[.1,.1,.11,0,.32,.025,Xh],[.04,.032,.06,0,.33,.105,Qh],[.022,.02,.04,0,.338,.15,Qh],...Jh([.025,.15,.16,.0775,.165,-.025,Xh]),...Jh([.03,.12,.03,.025,.075,-.085,Xh]),...Jh([.02,.06,.02,.03,.03,.005,$h]),...Jh([.035,.012,.06,.03,.006,.02,$h])]},[Yh.SKATA]:{name:`Skata`,scale:1.5,parts:[[.16,.15,.26,0,.19,0,`#33373f`],[.17,.1,.18,0,.145,.03,`#eeeae0`],...Jh([.02,.06,.14,.106,.22,-.01,`#eeeae0`]),...Jh([.025,.1,.22,.09,.2,-.05,`#34415a`]),[.11,.11,.11,0,.3,.14,`#33373f`],[.03,.03,.07,0,.29,.225,`#2b2f36`],[.045,.006,.045,0,.285,.265,`#b8bcc0`],[.05,.025,.36,0,.23,-.3,`#2f4a52`],[.075,.025,.1,0,.24,-.45,`#2f4a52`],...Jh([.02,.12,.02,.04,.06,0,`#33373f`])]},[Yh.GRASAND]:{name:`Gräsand`,scale:1.4,parts:[[.26,.2,.5,0,.04,0,`#a7a59c`],[.24,.16,.12,0,.08,.22,`#8a6a50`],[.2,.12,.12,0,.09,-.23,`#33373f`],[.16,.04,.08,0,.12,-.3,`#e8e4da`],[.03,.06,.03,0,.18,-.25,`#33373f`],[.03,.03,.06,0,.22,-.22,`#33373f`],...Jh([.03,.1,.3,.13,.1,-.03,`#8f8a82`]),[.12,.025,.12,0,.2,.22,`#eeeae0`],[.1,.08,.1,0,.25,.23,`#2c5e45`],[.12,.12,.16,0,.33,.25,`#2c5e45`],[.07,.03,.1,0,.31,.37,`#d9b84a`]]},[Yh.TRANA]:{name:`Trana`,scale:1.3,parts:[...Jh([.03,.78,.03,.06,.39,0,`#3a3d44`]),...Jh([.05,.02,.12,.06,.01,.04,`#3a3d44`]),[.3,.3,.6,0,.92,-.02,`#9aa0a6`],...Jh([.04,.24,.5,.16,.95,-.04,`#8f949a`]),[.32,.2,.26,0,.86,-.34,`#5d6268`],[.09,.3,.1,0,1.18,.24,`#9aa0a6`],[.08,.26,.08,0,1.45,.27,`#33373f`],...Jh([.02,.22,.05,.045,1.46,.27,`#eeeae0`]),[.09,.09,.13,0,1.62,.3,`#33373f`],[.03,.03,.14,0,1.61,.43,`#6a6e72`]]},[Yh.HAVSORN]:{name:`Havsörn`,scale:1.4,lift:2.2,parts:[[.3,.26,.8,0,0,0,`#5b4636`],[.2,.2,.24,0,.04,.48,`#c9b99a`],[.08,.1,.14,0,0,.64,`#d6b545`],[.34,.05,.3,0,0,-.52,`#ece8e0`],...Jh([.9,.06,.62,.6,.04,.02,`#5b4636`]),...Jh([.5,.05,.5,1.3,.06,0,`#4a392c`]),...Jh([.18,.03,.08,1.64,.07,.16,`#3a2e26`]),...Jh([.18,.03,.08,1.64,.07,.04,`#3a2e26`]),...Jh([.18,.03,.08,1.64,.07,-.08,`#3a2e26`]),...Jh([.08,.06,.1,.08,-.15,-.25,`#d6b545`])]},[Yh.ALG]:{name:`Älg`,scale:1,parts:qh}},tg=Object.keys(eg),ng=e=>eg[e].name;function rg(e){let t=eg[e],n=new In,r=new H(le(t.parts),N);return r.scale.setScalar(t.scale),r.position.y=t.lift??0,n.add(r),n}var Y={NOTES:`notes`,BASS:`bass`,DUNK:`dunk`,BURP:`burp`,FART:`fart`,HORN:`horn`,SING:`sing`},ig={SOFT:`soft`,COMIC:`comic`,INKED:`inked`},ag={[ig.SOFT]:`See-through boxes`,[ig.COMIC]:`Comic stickers`,[ig.INKED]:`Inked boxes`},og={[qt.EPA_SHORT]:[{kind:Y.NOTES,at:[-.235,1.3,.2]}],[qt.EPA_KID]:[{kind:Y.BASS,at:[-.33,1.05,.3],armed:!0}],[qt.EPA]:[{kind:Y.DUNK,at:[-.27,.895,.29],armed:!0}],[qt.RAGGARE]:[{kind:Y.BURP,at:[.03,1.64,.16]}],[qt.RAGGARE_CONNY]:[{kind:Y.FART,at:[0,.82,-.2]}],[qt.RAGGARE_FUSION]:[{kind:Y.HORN,at:[-.45,2.33,.24]}],[qt.RAGGARE_LEGEND]:[{kind:Y.SING,at:[-.32,1.75,.42],unarmed:!0},{kind:Y.SING,at:[.3,.945,.49],armed:!0}]},sg=[nt,`#f4f1ea`],cg=[`#f2f0ea`,`#b5562a`,`#7d6a86`,nt],lg=e=>e===Y.NOTES||e===Y.SING,ug=nt,dg={[Y.BURP]:`#b9b27a`,[Y.FART]:`#a39463`,[Y.HORN]:`#c4bb83`},fg={[Y.BASS]:ug,[Y.DUNK]:ug,[Y.BURP]:`#b5562a`,[Y.FART]:`#b5562a`,[Y.HORN]:`#b5562a`,[Y.SING]:`#b5562a`},pg={[Y.BASS]:[`DUNK!`,`BOM!`,`WUMM!`],[Y.DUNK]:[`DUNKA!`,`BOM BOM!`,`DUNK!`,`WUMM!`],[Y.BURP]:[`RAAAP!`,`BÖÖRP!`,`RAP!`],[Y.FART]:[`PRUTT!`,`PRRRT!`,`PFFT!`],[Y.HORN]:[`TUUUT!`,`HONK!`,`TUUT-TUT!`],[Y.SING]:[`WOP-BOP!`,`JA MÄN!`,`ROCK!`]},mg=1.8,hg=e=>e===Y.BASS||e===Y.DUNK,gg=e=>e===Y.BURP||e===Y.FART||e===Y.HORN,_g={PERIOD_S:4.2,LIFE_S:1.8,PIECES:6,SPREAD_S:.5},vg={[Y.NOTES]:{PERIOD_S:2.4,LIFE_S:2.2,PIECES:5,SPREAD_S:2.4},[Y.BASS]:{PERIOD_S:2.6,LIFE_S:.9,PIECES:3,SPREAD_S:.3},[Y.DUNK]:{PERIOD_S:2.2,LIFE_S:.6,PIECES:4,SPREAD_S:1.2},[Y.BURP]:_g,[Y.FART]:{..._g,PERIOD_S:10,LIFE_S:2.2,PIECES:7,SPREAD_S:.7},[Y.HORN]:{..._g,PERIOD_S:3.4,LIFE_S:1.4},[Y.SING]:{PERIOD_S:2.8,LIFE_S:.9,PIECES:8,SPREAD_S:.5}},yg={[Y.FART]:2.1},bg=.9,xg=[[.07,.05,.025,0,0,0,`#000`],[.016,.15,.016,.03,.075,0,`#000`],[.05,.016,.016,.05,.14,0,`#000`]],Sg=(e,t)=>[[e,t,t,0,e/2,0,ug],[e,t,t,0,-e/2,0,ug],[t,e,t,e/2,0,0,ug],[t,e,t,-e/2,0,0,ug]],Cg=(e,t)=>e.map(e=>[...e.slice(0,6),t]),wg=e=>e===Y.SING?cg:sg,Tg=(e,t)=>lg(e)?Cg(xg,wg(e)[t%wg(e).length]):hg(e)?Sg(.3,.025):[[.08,.08,.08,0,0,0,dg[e]]],Eg=new Map;function Dg(e,t,n){let r=Tg(e,t),i=JSON.stringify(r),a=Eg.get(i)??le(r);Eg.set(i,a);let o=new H(a,n?N:new He({vertexColors:!0,transparent:!0,depthWrite:!1}));return o.castShadow=n,o.receiveShadow=!0,o.userData.shared=!0,o.userData.owned=n?[]:[o.material],o}var Og=`#d42a1e`,kg=`#ff6a2a`;function Ag(e,t,n){let r=e=>[0,1,2].map(t=>{let n=Math.PI/2+t/3*Math.PI*2;return new ee(Math.cos(n)*e,Math.sin(n)*e)}),i=new c(r(e));return i.holes.push(new Mn(r(t).reverse())),new Bt(i,{depth:n,bevelEnabled:!1}).translate(0,0,-n/2)}var jg=null;function Mg(e){jg??=E([[Ag(.5,.38,.06),Og],[Ag(.38,.29,.05),kg]]);let t=new H(jg,N);return t.userData.sizeM=e,t.userData.shared=!0,t.userData.owned=[],t}var Ng=[`#b5562a`,`#f2f0ea`,`#ffffff`,`#b5562a`],Pg=[nt,nt,`#ffffff`,nt,nt],Fg={[Y.DUNK]:{COLOURS:Pg,DIR:[0,.05,1],COUNT:7,SPREAD_RAD:.28,LENGTH_M:1.4,WIDTH_M:.05,LIFE_S:.28,BEATS_S:[0,.3,.6,.9]},[Y.BASS]:{COLOURS:Pg,DIR:[0,0,1],COUNT:10,SPREAD_RAD:.32,LENGTH_M:1.6,WIDTH_M:.05,LIFE_S:.35},[Y.BURP]:{COLOURS:Ng,DIR:[0,.25,1],COUNT:8,SPREAD_RAD:.4,LENGTH_M:.9,WIDTH_M:.04,LIFE_S:.5},[Y.FART]:{COLOURS:Ng,DIR:[0,-.2,-1],COUNT:7,SPREAD_RAD:.45,LENGTH_M:.8,WIDTH_M:.045,LIFE_S:.55},[Y.SING]:{COLOURS:[`#f2f0ea`,`#b5562a`,`#ffffff`,`#7d6a86`,nt],DIR:[0,.05,1],COUNT:8,SPREAD_RAD:.35,LENGTH_M:1.4,WIDTH_M:.045,LIFE_S:.35,BEATS_S:[0,.25]},[Y.HORN]:{COLOURS:Ng,DIR:[0,.1,1],COUNT:10,SPREAD_RAD:.3,LENGTH_M:1.3,WIDTH_M:.045,LIFE_S:.45}},Ig=(e,t)=>lg(e)?Dg(e,t,!0):hg(e)?Mg(.34):Cp(gp(dg[e]),.16),Lg=`#7d8a2e`,Rg=`#5f5a22`,zg={RANGE_M:4,HALF_ANGLE_RAD:Math.PI/6,WIND_UP_S:.8,GROW_S:.15,GONE_S:.4},Bg={RADIUS_M:1.25,HEIGHT_M:1.2,BEHIND_M:.6,HOLD_S:8,THIN_S:2,END_SCALE:.6,FLIES:2},Vg=(e,t)=>new j({color:On(e),transparent:!0,opacity:t,depthWrite:!1,side:2});function Hg(e){let{RANGE_M:t,HALF_ANGLE_RAD:n}=zg,r=Vg(Lg,.25),i=new H(new o(t,16,Math.PI/2-n,n*2).rotateX(Math.PI/2),r),a=Vg(Lg,.4),s=new H(new x(t*Math.tan(n),t,20,1,!0).rotateX(-Math.PI/2).translate(0,0,t/2).scale(1,.5,1),a);return i.position.y=.02-e[1],{parts:[i,s],tick:(e,t)=>{let n=e>t-zg.WIND_UP_S,o=e<zg.GONE_S;if(i.visible=n||o,r.opacity=n?.25*((e-(t-zg.WIND_UP_S))/zg.WIND_UP_S):.3,s.visible=o,!o)return;let c=wp(Math.min(1,e/zg.GROW_S));s.scale.set(c,c,c),a.opacity=.4*Math.min(1,(zg.GONE_S-e)/.15)}}}function Ug(e){let{RADIUS_M:t,HEIGHT_M:n,HOLD_S:r,THIN_S:i,END_SCALE:a}=Bg,o=new In,s=Vg(Lg,.28),c=new H(new f(t,20,8,0,Math.PI*2,0,Math.PI/2).scale(1,n/t,1),s),l=new H(new on(t-.08,t+.04,40).rotateX(-Math.PI/2).translate(0,.015,0),new He({color:On(Rg)})),u=[0,1,2,3].map(()=>Cp(gp(dg[Y.FART]),.35)),d=Array.from({length:Bg.FLIES},()=>new H(le([[.03,.02,.04,0,0,0,`#151515`]]),N));return o.position.set(0,-e[1],-Bg.BEHIND_M),o.add(c,l,...u,...d),{parts:[o],tick:(e,f,p)=>{if(o.visible=e<r,!o.visible)return;let m=Math.max(0,(e-(r-i))/i),h=Math.min(1,e/.3)*(1-m*(1-a));c.scale.setScalar(h),l.scale.setScalar(h),s.opacity=.28*(1-m*.6);for(let n=0;n<u.length;n++){let r=e*.35+n/u.length*Math.PI*2;u[n].position.set(Math.cos(r)*t*h,.18+Math.sin(e*2+n)*.04,Math.sin(r)*t*h)}for(let e=0;e<d.length;e++){let t=p*(5+e)+e*Math.PI;d[e].position.set(Math.cos(t)*.35,n*h+.25+Math.sin(p*13+e)*.05,Math.sin(t*1.3)*.3)}}}}function Wg({kind:e,at:t},n){let r=new In,i=vg[e],a=n===ig.COMIC,o=n!==ig.SOFT,s=o,c=[];r.position.set(...t);for(let t=0;t<i.PIECES;t++){let i=a?Ig(e,t):Dg(e,t,n!==ig.SOFT);c.push(i),r.add(i)}let l=s?(pg[e]??[]).map(t=>Cp(_p(t,fg[e]??ug),.5)):[],u=s?Fg[e]:void 0,d=u?Sp(u):null;for(let e of l)e.renderOrder=2;r.add(sp(op.WORDS,l),sp(op.RAYS,d?d.list.map(e=>e.mesh):[]));let f=e===Y.BURP?Hg(t):e===Y.FART?Ug(t):null;f&&r.add(...f.parts);let p=-1,m=e===Y.FART?-1:1,h=(t,n,r,s)=>{let c=Math.min(1,r/.12),l=Math.min(1,(1-r)/.4),u=n%2?1:-1,d=o?kp(s,n):0,f=1;if(e===Y.SING){let e=(n/(i.PIECES-1)-.5)*1.1;t.position.set(Math.sin(e)*wp(r)*.9,Math.sin(r*7+n)*.06+wp(r)*.15,wp(r)*2.2),t.rotation.set(0,e,r*6*(n%2?1:-1)+d*Op),f=1.3}else if(e===Y.NOTES)t.position.set(Math.sin(r*6+n)*.12,wp(r)*.8,wp(r)*.35),t.rotation.z=Math.sin(r*5+n)*.4+d*Op*2,f=o?1:.4+.6*c;else if(hg(e))t.position.set(0,0,wp(r)*1.4),t.rotation.set(Math.sin(r*4+n)*.35,Math.sin(r*3+n*2)*.45,d*Op),f=.8+wp(r)*1.8;else{let o=(n/i.PIECES-.5)*.3,s=e===Y.FART?r*.1-r*r*.05:r*.35;t.position.set(o+u*r*.12,s,m*wp(r)*.55),a||t.rotation.set(r*2+n,r*1.5+n*.7,d*Op),f=.6+wp(r)*mg}let p=(t.userData.sizeM??1)*f*(o?Tp(r)*(1+d*Dp*2):1);t.scale.set(p,p,p),o||(t.material.opacity=c*l*(gg(e)?.85:1))};return r.userData.tick=t=>{let n=(t+(yg[e]??0))%i.PERIOD_S,r=Math.floor((t+(yg[e]??0))/i.PERIOD_S);r!==p&&d&&d.roll((r+1)*7919+e.length*31),p=r,f?.tick(n,i.PERIOD_S,t);let a=l.length?l[cp(r,l.length)]:null;for(let e of l)e.visible=!1;for(let r=0;r<c.length;r++){let a=c[r],o=(n-r/i.PIECES*i.SPREAD_S)/i.LIFE_S,s=e===Y.NOTES?(o%1+1)%1:o;a.visible=s>=0&&s<=1,a.visible&&h(a,r,s,t)}if(a){let r=n/bg,i=a.userData.sizeM*Tp(Math.min(r,1))*(1+kp(t,7)*Dp);a.visible=r<=1,a.scale.set(i,i*.75,1),a.position.set(e===Y.FART?-.25:.25,.3+r*.08,m*.1)}if(u&&d)for(let e of d.list){let t=(n-e.delay)/u.LIFE_S,r=wp(Math.min(1,Math.max(0,t*1.6))),i=wp(Math.min(1,Math.max(0,(t-.3)/.7))),a=Math.max((r-i)*e.reach,.001),o=e.width*(1-i*.6);e.mesh.visible=t>=0&&t<=1,e.mesh.position.copy(e.dir).multiplyScalar(i*e.reach),e.mesh.scale.set(o,a,o)}},r}var Gg={MUSIC:`music`,BASS:`bass`,GAS:`gas`,SHOTS:`shots`,KNOCKOUT:`knockout`},Kg={[Gg.MUSIC]:`Music (the DJ, Freddie)`,[Gg.BASS]:`Bass (the Dunkens)`,[Gg.GAS]:`Gas (burps, farts, the horn)`,[Gg.SHOTS]:`Shots (the guns)`,[Gg.KNOCKOUT]:`Knockout`},qg={[Y.NOTES]:Gg.MUSIC,[Y.BASS]:Gg.BASS,[Y.DUNK]:Gg.BASS,[Y.BURP]:Gg.GAS,[Y.FART]:Gg.GAS,[Y.HORN]:Gg.GAS,[Y.SING]:Gg.MUSIC};function Jg(e,t,n,r){let i=(og[e]??[]).filter(e=>(!e.armed||t)&&!(e.unarmed&&t)&&r(qg[e.kind]));if(!i.length)return null;let a=new In,o=i.map(e=>Wg(e,n));return a.add(...o),a.userData[Ap]=e=>{for(let t of o)t.userData.tick(e)},a}var Yg={PERIOD_S:3.2,OUT_S:[.08,2.4],STAR_ORBIT_M:.24,STAR_LIFT_M:.1,STAR_TURN_RAD_S:4.5},Xg={COLOURS:[`#fff3b0`,`#ffffff`,`#fff3b0`],DIR:[0,1,.35],COUNT:12,SPREAD_RAD:1.3,LENGTH_M:.55,WIDTH_M:.035,LIFE_S:.3},Zg=()=>pp(`star`,e=>mp(e,`#ffd93b`,[e=>{for(let t=0;t<=10;t++){let n=-Math.PI/2+t/10*Math.PI*2,r=t%2?46:110;e.lineTo(128+Math.cos(n)*r,128+Math.sin(n)*r)}}])),Qg=new He({vertexColors:!0,transparent:!0});function $g([e,t,n,r,i,a,o]){let s=new In,c=i+t/2,l=Sp(Xg),u=[0,1,2].map(()=>Cp(Zg(),.17)),d=i+t*.1,f=a+n/2,p=new H(E([-1,1].flatMap(n=>{let i=r+n*e*.21;return[[new ge(e*.26,t*.2,.004).translate(i,d,f+.013),o],...[-1,1].map(t=>[new ge(e*.22,e*.05,.004).rotateZ(t*Math.PI/4).translate(i,d,f+.017),dp])]})),Qg);for(let e of l.list)e.mesh.position.set(r,c,a);s.add(sp(op.RAYS,l.list.map(e=>e.mesh))),p.receiveShadow=!0,p.userData.shared=!0,p.userData.owned=[p.geometry],s.add(...u,p);let m=-1;return s.userData[Ap]=e=>{let t=e%Yg.PERIOD_S,n=Math.floor(e/Yg.PERIOD_S),i=t>=Yg.OUT_S[0]&&t<=Yg.OUT_S[1];n!==m&&l.roll(n*7919+13),m=n;for(let e of l.list){let n=(t-e.delay)/Xg.LIFE_S,i=wp(Math.min(1,Math.max(0,n*1.6))),o=wp(Math.min(1,Math.max(0,(n-.3)/.7))),s=e.width*(1-o*.6);e.mesh.visible=n>=0&&n<=1,e.mesh.position.set(r,c,a).addScaledVector(e.dir,o*e.reach),e.mesh.scale.set(s,Math.max((i-o)*e.reach,.001),s)}for(let n=0;n<u.length;n++){let o=u[n],s=e*Yg.STAR_TURN_RAD_S+n/3*Math.PI*2,l=t-Yg.OUT_S[0],d=Yg.OUT_S[1]-t,f=l<.2?Tp(l/.2*.16)/1.2*1.2:d<.12?d/.12:1,p=o.userData.sizeM*f*(1+kp(e,20+n)*Dp);o.visible=i,o.position.set(r+Math.cos(s)*Yg.STAR_ORBIT_M,c+Yg.STAR_LIFT_M+Math.sin(s*2)*.02,a+Math.sin(s)*Yg.STAR_ORBIT_M),o.scale.set(p,p,1)}p.visible=i},s}var e_=`#b8322a`,t_=`#bdb6a8`,n_=`#2f4f7f`,r_=`#f4f1e6`,i_=`#b3171b`,a_=[.27,.27,.27,0,1.62,0,tt],o_={id:`plat-pelle`,body:{hipY:.8,legX:.13,leg:[[.19,.68,.21,0,-.34,0,n_],[.2,.05,.22,0,-.64,0,`#24406a`],[.21,.13,.27,0,-.735,.03,`#3a3d44`]],body:[[.55,.65,.28,0,1.13,0,n_],[.46,.3,.12,0,.95,.18,n_],...m([.14,.34,.2,.345,1.27,.04,n_]),[.62,.13,.17,0,1.12,.2,n_],...m([.1,.11,.08,.27,1.15,.27,tt]),[.13,.13,.02,.13,.38,.115,`#d2692f`],a_,[.29,.1,.29,0,1.78,0,e_],[.29,.04,.16,0,1.74,.21,e_],[.1,.07,.01,.04,1.83,.152,r_],[.07,.015,.012,.04,1.83,.158,i_],[.29,.22,.08,0,1.45,.17,t_]]},head:a_,face:{brow:t_,browH:.035,browCock:.02,eyeH:.6,smile:!1},grime:{mudM:.3,mud:.45,wear:.15}},s_={GINGER:`ginger`,BLACK:`black`,GREY:`grey`,WHITE:`white`,BROWN:`brown`,POINTED:`pointed`,TUXEDO:`tuxedo`,TABBY:`tabby`,CALICO:`calico`,TORTIE:`tortie`,BICOLOUR:`bicolour`},c_=.004,l_=.11,u_=.12,d_=(e,t,n)=>[.17800000000000002,.04,e,0,.259,t,n],f_=(e,t,n,r,i,a=!1)=>[2*((a?u_:l_)+c_),e,n,0,t,r,i],p_=(e,t,n,r,i,a,o=!1)=>[.03,t,r,e*((o?u_:l_)+c_-.015),n,i,a],m_=(e,t)=>[.088,.075,.138,e*.04,.3415,-.24,t],h_=(e,t)=>[.053,.02,.053,0,e,.29,t],g_=e=>({body:[...[-.12,-.04,.05,.13].map(t=>d_(.03,t,e)),f_(.1,.209,.025,-.12,e),f_(.1,.209,.025,-.04,e),f_(.1,.209,.025,.05,e),f_(.11,.204,.025,.13,e,!0)],head:[[.03,.03,.138,0,.364,-.24,e]],tail:[h_(.29,e),h_(.36,e)]}),__=`#d9822b`,v_=`#1e1e20`,y_=`#a8552a`;s_.GINGER,g_(`#a8561e`),s_.BLACK,s_.GREY,s_.WHITE,s_.BROWN,s_.POINTED,s_.TUXEDO,s_.TABBY,g_(`#4a3e32`),s_.CALICO,p_(-1,.09,.18,.12,.13,__,!0),p_(1,.08,.19,.1,-.12,v_),m_(-1,__),s_.TORTIE,p_(-1,.07,.2,.09,-.06,y_),p_(1,.06,.17,.07,0,`#d4923a`),p_(1,.07,.19,.08,.14,y_,!0),m_(1,y_),s_.BICOLOUR,f_(.1,.19,.12,0,v_),.025-c_/2;var b_={TOOL:`tool`,COUNTED:`counted`},x_={UNKNOWN_ITEM:`unknown-item`,NOT_OWNED:`not-owned`,NOT_HOLDABLE:`not-holdable`};x_.UNKNOWN_ITEM,x_.NOT_OWNED,x_.NOT_HOLDABLE,[`Dä kommer svida ett tag.`,`Dä kommer synas i mårra.`,`Din lilla skitkatt!`].map(e=>`”AJAJAJ! Kattafan rev mä! `+e+`”`),b_.COUNTED,No(jo.u,jo.v),``+Pt(t),Nn.FLAMES,Nn.STRIPES,Nn.RALLY_NUMBER;var S_={ROAM:0,GREET:1,PETTED:2,CHASE:3,GUARD:4,LEAP:5,CAT:6,SNIFF:7,PLAY:8};To.uMin+2,To.uMax-2,To.depth-4,No(0,0),No(0,To.depth/2),S_.CAT,S_.SNIFF,S_.PLAY;function C_(){let e=`#6f6b65`,t=`#45423e`,n=`#aaa49a`,r=`#7b6650`;return[[.26,.24,.6,0,.42,0,e],[.27,.05,.42,0,.555,.03,t],[.1,.05,.08,-.05,.595,-.16,t],[.08,.06,.07,.06,.6,-.02,e],[.11,.045,.09,-.03,.59,.13,t],[.07,.05,.06,.04,.585,.25,e],[.03,.08,.14,-.14,.33,-.05,e],[.03,.07,.12,.14,.32,.1,e],[.03,.06,.1,-.14,.34,.2,t],[.2,.17,.06,0,.38,-.31,n],[.12,.08,.05,.02,.29,-.3,n],[.08,.32,.08,-.085,.16,-.22,e],[.08,.32,.08,.085,.16,-.22,e],[.09,.32,.09,-.085,.16,.22,e],[.09,.32,.09,.085,.16,.22,e],[.1,.1,.1,-.085,.09,-.22,r],[.1,.12,.1,.085,.08,-.22,r],[.11,.09,.11,-.085,.1,.22,r],[.11,.11,.11,.085,.09,.22,r],[.1,.03,.11,-.085,.015,-.24,n],[.1,.03,.11,.085,.015,-.24,n],[.19,.05,.16,0,.58,-.33,`#b8322a`],[.22,.2,.2,0,.66,-.4,e],[.08,.06,.06,.03,.78,-.37,t],[.14,.1,.15,0,.6,-.555,e],[.16,.08,.1,0,.53,-.57,n],[.07,.05,.04,.02,.48,-.58,n],[.05,.04,.03,0,.64,-.635,`#141414`],[.03,.03,.01,-.055,.7,-.505,`#141414`],[.03,.03,.01,.055,.7,-.505,`#141414`],[.08,.04,.04,-.06,.735,-.505,n],[.08,.04,.04,.065,.74,-.505,n],[.04,.15,.08,-.125,.64,-.38,t],[.07,.07,.03,.08,.79,-.36,t],[.07,.03,.06,.1,.82,-.39,t]]}function w_(){return[[.05,.05,.2,0,.05,.1,`#6f6b65`],[.08,.07,.12,0,.05,.22,`#45423e`]]}var T_={y:.52,z:.3},E_={PELLE_NOW:`pelle-now`,PELLE:`pelle`,BULTEN_NOW:`bulten-now`,BULTEN:`bulten`},D_=`#a8843f`,O_={mudM:.3,mud:.5,wear:.2};function k_(){let e=`#6f6b65`,t=`#45423e`,n=`#7b6650`;return[[.26,.24,.6,0,.36,0,e],[.27,.05,.42,0,.495,.03,t],[.1,.05,.08,-.05,.535,-.16,t],[.08,.06,.07,.06,.54,-.02,e],[.11,.045,.09,-.03,.53,.13,t],[.07,.05,.06,.04,.525,.25,e],[.03,.08,.14,-.14,.27,-.05,e],[.03,.07,.12,.14,.26,.1,e],[.03,.06,.1,-.14,.28,.2,t],[.2,.17,.06,0,.32,-.31,t_],[.12,.08,.05,.02,.23,-.3,t_],...m([.08,.26,.08,.085,.13,-.22,e]),...m([.09,.26,.09,.085,.13,.22,e]),[.1,.1,.1,-.085,.09,-.22,n],[.1,.12,.1,.085,.08,-.22,n],[.11,.09,.11,-.085,.1,.22,n],[.11,.11,.11,.085,.09,.22,n],...m([.1,.03,.11,.085,.015,-.24,t_]),[.27,.07,.14,0,.47,-.29,e_],[.07,.06,.02,0,.455,-.37,D_],[.025,.025,.005,0,.455,-.382,`#2e2e2e`],[.25,.23,.22,0,.6,-.4,e],[.08,.06,.06,.03,.735,-.37,t],[.16,.1,.12,0,.55,-.56,e],[.19,.07,.09,0,.5,-.56,t_],[.07,.05,.04,0,.585,-.635,`#141414`],...m([.03,.03,.01,.06,.64,-.515,`#141414`]),[.08,.04,.04,-.065,.675,-.515,t_],[.08,.04,.04,.07,.68,-.515,t_],[.04,.15,.08,-.14,.58,-.38,t],[.07,.07,.03,.09,.745,-.36,t],[.07,.03,.06,.11,.775,-.39,t]]}function A_(e,t,n=!1){let r=e=>le(n?e.map(d):e),i=r(e),a=r(w_()),o=new M().compose(new V(0,t,T_.z),new Ct().setFromEuler(new tn(-.5,0,0)),new V(1,1,1));if(n){let e=P([i,a.clone().applyMatrix4(o)]),t=e.attributes.color.array,n=i.attributes.color.array.length;I(e,O_,E_.BULTEN.length),i.attributes.color.array.set(t.subarray(0,n)),a.attributes.color.array.set(t.subarray(n)),e.dispose()}let s=new H(i,N),c=new H(a,N);return c.position.set(0,t,T_.z),c.rotation.x=-.5,s.add(c),j_(s)}function j_(e){let t=new In;return e.rotation.y=Math.PI,t.add(e),t}var M_={[E_.PELLE_NOW]:{name:`Plåt-Pelle today`,build:()=>j_(Hc())},[E_.PELLE]:{name:`Plåt-Pelle · draft`,build:()=>{let e=new In;return e.add(zn(o_)),e}},[E_.BULTEN_NOW]:{name:`Bulten today`,build:()=>A_(C_(),T_.y)},[E_.BULTEN]:{name:`Bulten · draft`,build:()=>A_(k_(),T_.y-.06,!0)}},N_=Object.keys(M_),P_=e=>M_[e].name,F_=e=>M_[e].build(),I_=`kaparen`,L_=`knallen-shop`,R_=`knallen-cards`,X=qt,Z=new URLSearchParams(location.search),z_=`traktor`,B_=[...A.map(e=>({id:e.id,name:e.name})),{id:z_,name:_n.traktor.name}],V_=Object.keys(np),H_=e=>e[0].toUpperCase()+e.slice(1).replaceAll(`-`,` `);function U_(e){let t=np[e](),n=new In;return n.add(new H(t.body,new He({vertexColors:!0}))),t.glass&&n.add(new H(t.glass,new He({vertexColors:!0}))),n}var W_=[[`lamp-arm`,-6.5],[`bench-wood`,-4.6],[`bin-green`,-3.4],[`mailbox-stand-3`,8.4],[`silage-bale-white`,10.4]],G_={PEOPLE:`people`,ANIMALS:`animals`,WEAPONS:`weapons`,PROPS:`props`,SCENES:`scenes`},K_={[G_.PEOPLE]:`People`,[G_.ANIMALS]:`Animals`,[G_.WEAPONS]:`Weapons`,[G_.PROPS]:`Props`,[G_.SCENES]:`Scenes`},q_={DRAFT:`draft`,IN_GAME:`in-game`,SKETCH:`sketch`},J_={[q_.DRAFT]:`Draft`,[q_.IN_GAME]:`In the game`,[q_.SKETCH]:`Sketch`},Y_=`all`,X_={[G_.PEOPLE]:`docs/plans/npc-drafts/people-model.ts`,[G_.ANIMALS]:`docs/plans/npc-drafts/animals-model.ts`,[G_.WEAPONS]:`docs/plans/paintball-pistol/pickadoll-model.ts`,[G_.PROPS]:`src/world/mesh/street-furniture.ts`,[G_.SCENES]:`docs/plans/npc-drafts/preview.html`},Z_=[[`Jaktlaget`,[X.JAGARE,X.JAGARE_SHORT]],[`EPA-gänget`,[X.EPA_GIRL,X.EPA,X.EPA_KID,X.EPA_SHORT]],[`Raggarna`,[X.RAGGARE_BRUD,X.RAGGARE,X.RAGGARE_CONNY,X.RAGGARE_FUSION,X.RAGGARE_LEGEND]],[`Pigga Pensionärer`,[X.PENSIONER,X.PENSIONER_MAN]],[`Kiosken`,[X.KIOSK_KEEPER,X.KIOSK_KEEPER_NIGHT]],[`Polisen`,[X.POLICE_DONK,X.POLICE_DUNK,X.POLICE_LOCAL,X.POLICE_CITY,X.POLICE_RIOT,X.POLICE_SWAT,X.LANDSFISKAL,X.P_VAKT]],[`The crowd`,[X.JOGGER,X.PRAM_PARENT,X.FARMER,X.JKPG,X.CHILD]],[`On the road`,[X.KNALLEN,X.DRAGEN]],[`Player characters`,[X.KAPAREN]]],Q_={[X.RAGGARE_LEGEND]:`Also a Pigga Pensionär`,[X.RAGGARE_FUSION]:`Wagge and Conny fused`,[X.KIOSK_KEEPER_NIGHT]:`After dark`,[X.POLICE_LOCAL]:`One star`,[X.POLICE_CITY]:`Two stars`,[X.POLICE_RIOT]:`Three stars`,[X.P_VAKT]:`Not police`,[X.POLICE_DONK]:`Before the stars`,[X.POLICE_DUNK]:`Before the stars`,[X.POLICE_SWAT]:`When Värnamo doesn't come`,[X.LANDSFISKAL]:`For unpaid fines`,[X.KAPAREN]:`Left Jaktlaget for the woods; rides for his own pirate crew`,[X.KNALLEN]:`A pedlar from Borås on a round of the village; armed, his staff`,[X.DRAGEN]:`Knallen's old bandmate; plays at his stops`},$_=[[`Pistol`,`Kiosken`,[[`1`,`Tier 1`],[`2`,`Tier 2`],[`3`,`Tier 3`],[`4`,`Trisspuffran`,!0]]],[`Rifle`,`Jaktlaget`,[[`r1`,`Tier 1`],[`r2`,`Tier 2`],[`r3`,`Tier 3`],[`gp`,`Guldärtpuffran`,!0]]],[`Sprayer`,`Skroten`,[[`s1`,`Tier 1`],[`s2`,`Tier 2`],[`s3`,`Tier 3`]]],[`Dunken`,`EPA-gänget`,[[`d1`,`Tier 1`],[`d2`,`Tier 2`],[`d3`,`Tier 3 · Basbazookan`]]],[`Dans`,`Moheda’s raggare`,[[`k`,`Kassettbandaren`],[`j`,`Ljuva åren`,!0]]],[`Crossbow`,`Jaktlaget`,[[`g`,`Gamla Bettan`,!0]]],[`Revolver`,`Freddie För Tusan`,[[`rr`,`Rock-Rullen`,!0]]],[`Minigun`,`no gang yet`,[[`mg`,`Minigun`]]],[`Shovel`,`Smedjan`,[[`m1`,`Tier 1`],[`m2`,`Tier 2`],[`m3`,`Tier 3`]]],[`Garage`,`Raggarna`,[[`tj`,`Tier 1 · Däckjärnet`],[`hk`,`Tier 2 · Hjulkorset`],[`dk`,`Tier 3 · Domkraften`],[`km`,`Kammen`]]],[`Fotanglar`,`Skroten`,[[`f1`,`One`],[`f7`,`On the road`]]]],ev=[...Z_.flatMap(([e,t])=>t.map(t=>({id:`p:${t}`,name:Qe(t),category:G_.PEOPLE,family:e,status:q_.DRAFT,kind:t,note:Q_[t]}))),{id:`pelle`,name:`Plåt-Pelle`,category:G_.PEOPLE,family:`Skroten`,status:q_.IN_GAME,source:`src/game/render/skroten.ts`,note:`As the game draws him today (Martina’s)`},{id:`sk:${E_.PELLE}`,name:P_(E_.PELLE),category:G_.PEOPLE,family:`Skroten`,status:q_.DRAFT,source:`src/game/cast/plat-pelle.ts`,note:`A belly, crossed arms, boots and his own price card in his cap band (skroten-model.ts)`},...[E_.BULTEN_NOW,E_.BULTEN].map(e=>({id:`sk:${e}`,name:P_(e),category:G_.ANIMALS,family:`Skroten`,status:e===E_.BULTEN?q_.DRAFT:q_.IN_GAME,source:e===E_.BULTEN?`docs/plans/npc-drafts/skroten-model.ts`:`src/game/yard-dog.ts`,note:e===E_.BULTEN?`Shorter legs, a bigger head and nose, his red collar showing and a brass nut for a tag`:`As the game draws him today (src/game/yard-dog.ts)`})),...[[`now`,`Today’s one body`],[`a`,`A · Tidier boxes`],[`b`,`B · Toy figures`],[`c`,`C · Pixel skins`]].map(([e,t])=>({id:`v:${e}`,name:t,category:G_.PEOPLE,family:`Earlier sketches`,status:q_.SKETCH})),...tg.map(e=>({id:`a:${e}`,name:ng(e),category:G_.ANIMALS,family:`Style samples`,status:q_.DRAFT})),...$_.flatMap(([e,t,n])=>n.map(([n,r,i])=>({id:`w:${n}`,name:r,category:G_.WEAPONS,family:e,maker:t,legendary:i,status:q_.DRAFT,gun:n}))),...V_.map(e=>({id:`prop:${e}`,name:H_(e),category:G_.PROPS,family:H_(e.split(`-`)[0]),status:q_.IN_GAME})),...B_.map(e=>({id:`ctx:${e.id}`,name:`By the ${e.name}`,category:G_.SCENES,family:`Street scenes`,status:q_.DRAFT,note:`Three villagers, a house and street props beside one of the game’s cars`})),{id:I_,name:`Kaparen and his crosser`,category:G_.SCENES,family:`Player characters`,status:q_.DRAFT,note:`The game’s Husqvarna in camo, specced up, with the crew’s flag on a whip`},{id:L_,name:`Knallen’s shop at a stop`,category:G_.SCENES,family:`On the road`,status:q_.DRAFT,note:`The pack off, the rug out and the goods on it, Dragen beside him; the day’s find in gold on a crate`},{id:R_,name:`Knallen and Dragen at cards`,category:G_.SCENES,family:`On the road`,status:q_.DRAFT,note:`The pack laid down for a table, poker by the lamp; Dragen has an ace up his sleeve`},{id:`sk:${N_.join(`,`)}`,name:`Pelle and Bulten, today and the draft`,category:G_.SCENES,family:`Skroten`,status:q_.DRAFT,note:`Red is their household colour, and the owner’s beard is his dog’s grey`}],tv=new Map(ev.map(e=>[e.id,e])),nv=Un(`d`);function rv(e){let t=e.filter(e=>e.kind).map(e=>e.kind);if(t.length>1)return`g:${[...nv.filter(e=>t.includes(e)),...t.filter(e=>!nv.includes(e))].join(`,`)}`;for(let t of[`a:`,`prop:`])if(e.length>1&&e.every(e=>e.id.startsWith(t)))return`${t}${e.map(e=>e.id.slice(t.length)).join(`,`)}`;return null}var iv=rv(ev.filter(e=>e.kind)),av=new Map([[iv,`Everyone`]]),ov=new Set([X.KIOSK_KEEPER,X.KNALLEN]),sv={[X.JAGARE]:{hand:[-.4,.84,.05],gun:`r3`},[X.JAGARE_SHORT]:{hand:[-.26,.72,.05],gun:`r1`},[X.EPA_GIRL]:{hand:[-.3,.83,.05],gun:`d1`},[X.EPA]:{hand:[-.27,.82,.05],gun:`d2`},[X.EPA_KID]:{hand:Pn(X.EPA_KID),gun:`d3`},[X.RAGGARE_LEGEND]:{hand:[.3,.9,.15],gun:`rr`},[X.RAGGARE]:{hand:St(X.RAGGARE),gun:`hk`},[X.RAGGARE_CONNY]:{hand:St(X.RAGGARE_CONNY),gun:`dk`},[X.RAGGARE_BRUD]:{hand:St(X.RAGGARE_BRUD),gun:`km`}},cv={OWN:`own`,NONE:`none`},lv=$_.flatMap(([,,e])=>e.map(([e])=>e));function uv(e){return Q.weapon===cv.NONE?{held:null}:Q.weapon===cv.OWN?{held:sv[e]?{...sv[e],own:!0}:ov.has(e)?{own:!0}:null}:{held:{gun:Q.weapon,hand:Pn(e)??sv[e]?.hand??St(e)}}}var dv=matchMedia(`(pointer: coarse)`).matches,fv=new uo({antialias:!0});fv.info.autoReset=!1,Jc(fv,qc(dv,devicePixelRatio)),document.body.prepend(fv.domElement);var pv=new $e;pv.background=Qt(`#dfe7ea`);var mv=new ut(30,1,.05,120),{hemi:hv,sun:gv}=Yc(14);gv.position.copy(Wc).multiplyScalar(20),gv.shadow.camera.far=60,pv.add(hv,gv,gv.target);var _v=new Fl(fv,{coarse:dv}),vv=new j({color:0}),yv=new H(new sn(60,60).rotateX(-Math.PI/2),new we({opacity:.22}));yv.receiveShadow=!0,pv.add(yv);var bv={COLOUR:`colour`,SILHOUETTE:`silhouette`,GRAY:`gray`},Q={id:Z.get(`model`)??iv,weapon:Z.has(`armed`)?cv.OWN:lv.includes(Z.get(`weapon`))?Z.get(`weapon`):cv.NONE,page:Math.max(0,(Number(Z.get(`page`))||1)-1),names:Z.get(`names`)!==`off`,test:Object.values(bv).includes(Z.get(`test`))?Z.get(`test`):bv.COLOUR,side:Z.has(`side`),fx:Object.values(ig).includes(Z.get(`fx`))?Z.get(`fx`):ig.COMIC,edges:Object.values(zt).includes(Z.get(`edges`))?Z.get(`edges`):zt.BOX},xv=Object.values(Gg),Sv=e=>`fx:${e}`,Cv=e=>Q[Sv(e)],wv=new Set((Z.get(`fx-off`)??``).split(`,`));for(let e of xv)Q[Sv(e)]=e===Gg.KNOCKOUT?Z.has(`ko`):!wv.has(e);var Tv=Object.values(op),Ev=e=>`layer:${e}`,Dv=e=>Q[Ev(e)],Ov=new Set((Z.get(`fx-layers-off`)??``).split(`,`));for(let e of Tv)Q[Ev(e)]=!Ov.has(e);var kv=e=>{if(!e.isMesh)return;let t=Array.isArray(e.material)?e.material[0]:e.material;t.isMeshBasicMaterial?e.visible=Q.test!==bv.SILHOUETTE:(e.castShadow=!t.transparent&&!e.userData.inHand,e.receiveShadow=!0)},Av=new Set([X.KIOSK_KEEPER,X.KIOSK_KEEPER_NIGHT]),jv=[[1.06,1,.5,0,.5,.45,`#e9e4d8`],[1.1,.05,.54,0,1.025,.45,`#b8bcc0`],[1.06,.08,.02,0,.92,.71,`#f2c230`]];function Mv(e,t){let{held:n}=e===`d`?uv(t):{held:null},r=!!n?.own,i=Tt(e,t,Q.edges,r&&ov.has(t)||!!n?.gun&&!!Pn(t),r);i.userData.triangles=s(i),i.userData.label=Qe(t),i.userData.name=Qe(t);let a=Jg(t,r,Q.fx,Cv);if(a&&i.add(a),Cv(Gg.KNOCKOUT)&&e===`d`&&i.add($g(We(t))),Av.has(t)&&i.add(new H(le(jv),N)),n?.gun){let e=zh(n.gun).model,t=Cv(Gg.SHOTS)&&Hp(n.gun,e);for(let t of e.children)t.userData.inHand=!0;t&&e.add(t),e.rotation.y=Math.PI,e.position.set(...n.hand),i.add(e)}return i}function Nv(e){let t=new In;return e.forEach((n,r)=>{n.position.x=(r-(e.length-1)/2)*1.15,n.rotation.y+=Q.side?Math.PI/2:0,t.add(n)}),t}function Pv(e,t=.6){let n=new In,r=e.map(e=>new ue().setFromObject(e).getSize(new V).x),i=-(r.reduce((e,t)=>e+t,0)+t*(e.length-1))/2;return e.forEach((e,a)=>{e.position.x=i+r[a]/2,e.rotation.y+=Q.side?Math.PI/2:0,i+=r[a]+t,n.add(e)}),n}var Fv=null,Iv=new _f(!1);async function Lv(e){if(e===z_){let e=_n.traktor.cols[0],t=new H(pe(z_,e),g(e));return t.castShadow=t.receiveShadow=!0,Object.assign(new In().add(t),{userData:{shared:!0,owned:[]}})}let t=Be(e),n=_n[t.archetype].cols[0],r=(await Iv.template({id:t.id,url:`./${t.url}`})).clone(!0);return r.userData.shared=!0,r.userData.owned=[],r.traverse(e=>{e.isMesh&&(e.castShadow=!e.name.startsWith(`glass_`),e.receiveShadow=!0,R(e.name)&&(e.material=e.material.clone(),e.material.color.copy(On(n)),r.userData.owned.push(e.material)))}),r}function Rv(){let e=new In,t=[-5,-4,-5,4,5,4,5,-4];return e.userData.ownShadows=!0,{village:e,frames:vf(e,{b:[{p:t,h:5.5,k:0,g:[-5,0,5,0,4]}]},{heightAt:()=>0},{rnd:()=>.5,pick:e=>e[0],maxAnisotropy:fv.capabilities.getMaxAnisotropy(),flatWalls:!0,boardSeams:!0,toonWindows:!0,windowFramesM:80})}}async function zv(e){let t=new In,n=Nv([X.JAGARE,X.EPA_GIRL,X.RAGGARE].map(e=>Mv(`d`,e))),r=await Lv(e),i=new In,{village:a,frames:o}=Rv(),s=new H(new sn(40,40).rotateX(-Math.PI/2),new He({color:On(`#7d8f5a`)}));r.rotation.y=-Math.PI/2,r.position.set(4,0,.6),a.position.set(.5,0,-9),s.position.y=-.005,s.receiveShadow=!0;for(let[e,t]of W_){let n=U_(e);n.position.set(t,0,-2.2),i.add(n)}return t.add(n,r,a,i),{model:t,lawn:s,frames:o,caption:`By the ${B_.find(t=>t.id===e).name}, a house and street props, as the game draws them`,context:!0,fit:[n,r],fitK:2.2,group:!0}}var Bv=`husqvarna-250cr`,Vv=[qe,Ot,$t,fn].map(e=>On(e)),Hv=`camo`,Uv=[[/white plastic|plate white/,Hv],[/frame/,`#2e302c`],[/seat/,`#2b2722`],[/rim/,`#2f3032`],[/tank stripe yellow|plate ring|spring/,wn],[/tank stripe blue/,kn]],Wv=(e,t,n)=>{let r=Math.sin(Math.floor(e/.09)*127.1+Math.floor(t/.09)*311.7+Math.floor(n/.09)*74.7)*43758.5;return r-Math.floor(r)};function Gv(e){let t=e.index?e.toNonIndexed():e.clone(),n=t.attributes.position,r=new Float32Array(n.count*3);for(let e=0;e<n.count;e+=3){let t=(n.getX(e)+n.getX(e+1)+n.getX(e+2))/3,i=(n.getY(e)+n.getY(e+1)+n.getY(e+2))/3,a=(n.getZ(e)+n.getZ(e+1)+n.getZ(e+2))/3,o=Vv[Math.floor(Wv(t,i,a)*Vv.length)];for(let t=0;t<3;t++)r.set([o.r,o.g,o.b],(e+t)*3)}return t.setAttribute(`color`,new v(r,3)),t}var Kv=[[.2,.03,.5,0,.36,.02,`#5a5d58`],...[-1,1].flatMap(e=>[[.05,.06,.15,e*.39,1.22,-.25,$t],[.09,.22,.34,e*.23,.82,.5,`#4a3f38`]]),[.5,.16,.16,0,1.06,.78,qe],...[-.14,.14].map(e=>[.03,.17,.17,e,1.06,.78,gt]),[.1,.26,.18,-.3,.86,.05,`#4f5a3a`],[.03,.04,.1,-.3,1.01,.05,kn]],qv={x:.16,z:.92,bottom:.92,top:2.45},Jv={w:.5,h:.34};function Yv(){let e=qv.top-Jv.h/2-.02,t=qv.z+Jv.w/2+.015,n=n=>{let r=new In;return r.add(new H(le(qn(0,0,.008,.26,1,.006)),N)),r.rotation.y=n*Math.PI/2,r.position.set(qv.x,e,t),r},r=new In;return r.add(new H(le([[.016,qv.top-qv.bottom,.016,qv.x,(qv.top+qv.bottom)/2,qv.z,gt],[.01,Jv.h,Jv.w,qv.x,e,t,`#2b2c2e`]]),N),n(1),n(-1)),r}async function Xv(){let e=Be(Bv),t=(await Iv.template({id:e.id,url:`./${e.url}`})).clone(!0);t.userData.shared=!0,t.userData.owned=[],t.traverse(e=>{if(!e.isMesh)return;let n=e.material.name.toLowerCase(),r=Uv.find(([e])=>e.test(n))?.[1];r&&(e.material=e.material.clone(),t.userData.owned.push(e.material),r===Hv?(e.geometry=Gv(e.geometry),e.material.vertexColors=!0,e.material.color.set(16777215),t.userData.owned.push(e.geometry)):e.material.color.copy(On(r)))});let n=[];if(t.getObjectByName(`steering`)?.traverse(e=>e.isMesh&&/^plate white/i.test(e.material.name)&&n.push(e)),n[0]){let e=new ue().setFromObject(n[0]),t=new H(le([-.055,.055].map(t=>[.07,.06,.04,t,(e.min.y+e.max.y)/2,e.min.z-.015,`#fff6c8`])),N);n[0].parent.attach(t)}return t.add(new H(le(Kv),N),Yv()),t.traverse(e=>e.isMesh&&e.material===N&&t.userData.owned.push(e.geometry)),t.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),t.rotation.z=.08,t}async function Zv(){let e=new In,t=Mv(`d`,X.KAPAREN),n=await Xv(),r=rg(Yh.HOFMASTAREN);return r.position.set(.29,1.55,-.02),t.add(r),n.rotation.y=-Math.PI/2,n.position.set(.45,0,-.8),t.position.set(-.95,0,.75),t.rotation.y=.3,e.add(t,n),{model:e,caption:`Kaparen and Hofmästaren, his crow: left Jaktlaget for the woods, rides speedway for his own pirate crew. The game’s Husqvarna, in camo and specced up`,context:!0,fit:[t,n],fitK:2.6}}function Qv(){let e=new In,{man:t,stall:n}=Ce(Q.edges),r=Mv(`d`,X.DRAGEN);return t.userData.triangles=s(t),r.position.set(-1.25,0,.35),r.rotation.y=.5,e.add(t,n,r),e.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),{model:e,caption:`Knallen at a stop on his round: the pack off, the rug out, every good tagged. Dragen plays while he sells`,context:!0,fit:[e],fitK:3}}var $v=new Set(Object.values(X)),ey=e=>tv.has(e),ty=()=>innerWidth<700?3:8;function ny(e){let t=ty(),n=Math.max(1,Math.ceil(e.length/t)),r=Math.min(Math.max(Q.page,0),n-1);return r!==Q.page&&(Q.page=r,sb()),e.slice(Q.page*t,(Q.page+1)*t)}var ry=(e,t)=>(e.userData.label=t,e);function iy(e){let[t,n]=e.includes(`:`)?e.split(/:(.*)/s):[e,``],r=n.split(`,`);if(t===`p`&&$v.has(n))return{model:Nv([Mv(`d`,n)]),caption:Qe(n)};if(t===`g`&&r.every(e=>$v.has(e))){let e=ny(r);return{model:Nv(e.map(e=>Mv(`d`,e))),caption:e.map(Qe).join(` · `),group:!0,total:r.length}}if(t===`v`&&ey(e)){let e=ny(st);return{model:Nv(e.map(e=>ry(Tt(n,e),Qe(e)))),caption:e.map(Qe).join(` · `),group:!0,total:st.length}}if(t===`w`&&ey(e)){let{name:e,model:t}=zh(n),r=Cv(Gg.SHOTS)&&Hp(n,t);return r&&t.add(r),{model:t,caption:e,weapon:!0}}if(t===`a`&&r.every(e=>tg.includes(e))){let e=ny(r);return{model:Pv(e.map(e=>ry(rg(e),ng(e)))),caption:`${e.map(ng).join(` · `)}, birds bigger than life to read from the chase camera`,group:r.length>1,total:r.length,animals:!0}}if(t===`sk`&&r.every(e=>N_.includes(e)))return{model:Pv(r.map(e=>ry(F_(e),P_(e)))),caption:r.map(P_).join(` · `),group:r.length>1,total:r.length,animals:!0};if(t===`ctx`&&B_.some(e=>e.id===n))return zv(n);if(e===I_)return Zv();if(e===L_)return Qv();if(e===R_){let e=Ut(Q.edges);return e.traverse(e=>{e.isMesh&&(e.castShadow=e.receiveShadow=!0)}),{model:e,caption:`An evening at a stop: poker over the pack, by the lamp. Dragen has an ace up his sleeve; Knallen knows`,context:!0,fit:[e],fitK:2.6}}if(t===`prop`&&r.every(e=>V_.includes(e))){let e=ny(r);return{model:Pv(e.map(e=>ry(U_(e),H_(e)))),caption:e.map(H_).join(` · `),group:r.length>1,total:r.length,props:!0}}if(e===`pelle`){let e=Hc();return e.rotation.y=Math.PI,{model:Nv([e]),caption:`Plåt-Pelle, as the game draws him today (Martina’s)`}}return{model:new In,caption:`Unknown model: ${e}`,unknown:!0}}var ay=new In;ay.userData[Oe]=!0,pv.add(ay);var oy=new Ge(20,20,On(10135213),On(12766417));oy.material.transparent=!0,oy.material.opacity=.6,pv.add(oy);var sy=(e,t)=>{let n=Number(Z.get(e)??t);return Number.isFinite(n)?n:t},cy=Ae.degToRad(sy(`yaw`,20)),ly=Ae.degToRad(sy(`pitch`,8));mv.position.set(Math.sin(cy)*Math.cos(ly),Math.sin(ly),Math.cos(cy)*Math.cos(ly));var uy=new Rt(mv,fv.domElement),dy=matchMedia(`(prefers-reduced-motion: reduce)`).matches;uy.autoRotateSpeed=1.5,uy.addEventListener(`start`,()=>uy.autoRotate=!1);var fy=!0,py=()=>fy=!0;uy.addEventListener(`change`,py);var my=document.querySelector(`.caption`),hy=new V,gy=new ue,_y=new V,vy=null,yy=[],by=[];function xy(e){if(!(e.userData.shared||e.userData.ownShadows)){kv(e);for(let t of e.children)xy(t)}}var Sy=new Set([N,vv]);function Cy(e,t){if(e.userData.shared)for(let t of e.userData.owned??[])t.dispose();else{if(e.isMesh){e.isInstancedMesh&&e.dispose(),e.geometry&&!t.has(e.geometry)&&e.geometry.dispose();for(let n of[e.material].flat())n&&!Sy.has(n)&&!t.has(n)&&(n.map?.dispose(),n.dispose())}for(let n of e.children)Cy(n,t)}}var wy=e=>{let t=new Set;return e.traverse(e=>{e.geometry&&t.add(e.geometry);for(let n of[e.material??[]].flat())t.add(n)}),t},Ty=null,Ey=0;async function Dy(){let e=++Ey,t=await iy(Q.id);if(e!==Ey){Cy(t.model,wy(vy??new In)),t.lawn&&Cy(t.lawn,new Set);return}let n=wy(t.model);vy&&(ay.remove(vy),Cy(vy,n)),Ty&&(pv.remove(Ty),Cy(Ty,n)),Ty=t.lawn??null,Ty&&pv.add(Ty),Fv=t.frames??null,vy=t.model,xy(vy),vy.traverse(e=>{e.userData.effectLayer&&(e.visible=Dv(e.userData.effectLayer))}),yy=[],by=[],vy.traverse(e=>{e.userData.tickEffects&&(yy.push(e.userData[Ap]),by.push(e))}),ay.add(vy),py(),fv.domElement.style.filter=Q.test===bv.GRAY?`grayscale(1)`:``,oy.visible=!t.weapon&&!t.unknown&&!t.context&&Q.test!==bv.SILHOUETTE;let r=jy.some(e=>Q.id.startsWith(e));hb.disabled=vb.disabled=!r,gb.hidden=yb.hidden=r;let i=r||Q.id.startsWith(`w:`);xb.disabled=Cb.disabled=!i,bb.hidden=i,Xy(),Oy=t,ab={},Nb(t),t.unknown?(my.textContent=t.caption,Fb=[],Pb.replaceChildren(),ob()):(uy.autoRotate=!t.group&&!Z.has(`yaw`)&&!dy,ky(t))}var Oy=null;function ky(e){hy.copy(mv.position).sub(uy.target).normalize(),gy.makeEmpty();let t=by.map(e=>[e,e.parent]);for(let[e,n]of t)n.remove(e);for(let t of e.fit??[vy])gy.expandByObject(t);if(Fb=[],Pb.replaceChildren(),e.group)for(let e of vy.children){if(!e.userData.label)continue;let t=new ue().setFromObject(e),n=$(`span`,`label`,e.userData.label);Pb.append(n),Fb.push({el:n,at:new V((t.min.x+t.max.x)/2,t.max.y+.06,t.max.z)})}for(let[e,n]of t)n.add(e);gy.getCenter(uy.target);let n=gy.getSize(_y),r=Math.max(n.x,n.y,n.z),i=Math.max(n.x,n.z)*1.9/Math.max(mv.aspect,.4),a=innerWidth<700?1.3:1,o=Math.max(e.weapon?1.1:2.4,r*(e.fitK??2.4),i)*a;mv.position.copy(hy).multiplyScalar(o).add(uy.target);let c=e=>e<1?`${Math.round(e*100)} cm`:`${e.toFixed(2)} m`;my.textContent=e.context?e.caption:e.weapon?`${e.caption} — ${c(n.z)} long, ${s(vy)} triangles`:e.animals||e.props?`${e.caption} — up to ${Ay(vy)} triangles each`:`${e.caption} — ${e.group?`up to `:``}${Ay(vy)} triangles${e.group?` a person`:`, ${c(n.y)} tall`}`;let l=e.weapon?s(vy):Ay(vy),u=e.group||e.animals||e.props;ab=e.context?{}:e.weapon?{triangles:String(l),size:c(n.z),sizeName:`Length`}:{triangles:u?`up to ${l} each`:String(l),size:u?``:c(n.y),sizeName:`Height`},ob(),window.__drawn=!1,py()}var Ay=e=>Math.max(...e.children.map(e=>e.userData.triangles??s(e))),jy=[`p:`,`g:`,`ctx:`],My=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`,Ny=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`,$=(e,t,n)=>{let r=document.createElement(e);return t&&(r.className=t),n!==void 0&&(r.textContent=n),r},Py={find:Z.get(`find`)??``,cat:Object.values(G_).includes(Z.get(`cat`))?Z.get(`cat`):Y_,status:Object.values(q_).includes(Z.get(`status`))?Z.get(`status`):Y_},Fy=()=>Py.find.toLowerCase().split(/\s+/).filter(Boolean),Iy=e=>[e.name,e.family,e.maker,e.note,K_[e.category],J_[e.status],e.id,e.legendary&&`legendary`].filter(Boolean).join(` `).toLowerCase(),Ly=(e,t)=>(t===`cat`||Py.cat===Y_||e.category===Py.cat)&&(Py.status===Y_||e.status===Py.status)&&Fy().every(t=>Iy(e).includes(t)),Ry=document.querySelector(`.search`),zy=document.querySelector(`.chips`),By=document.querySelector(`.seg`),Vy=document.querySelector(`.list`);Ry.value=Py.find;var Hy=[],Uy=new Map,Wy=new Set,Gy=new Set,Ky=(e,t)=>`${e}/${t}`;function qy(e,t,n,r){e.replaceChildren(...t.map(([e,t,i])=>{let a=$(`button`,``,t);return a.type=`button`,a.setAttribute(`aria-pressed`,String(n===e)),i!==void 0&&a.append($(`span`,`n`,String(i))),a.addEventListener(`click`,()=>r(e)),a}))}function Jy(e,t){let n=$(`button`,`all`,`Show all`);return n.type=`button`,n.title=`${t} in a lineup`,n.addEventListener(`click`,n=>{n.preventDefault(),av.set(e,t),Zy(e)}),n}function Yy(){let e=Object.fromEntries(Object.values(G_).map(e=>[e,ev.filter(t=>t.category===e&&Ly(t,`cat`)).length]));if(qy(zy,[[Y_,`All`,Object.values(e).reduce((e,t)=>e+t,0)],...Object.values(G_).map(t=>[t,K_[t],e[t]])],Py.cat,e=>{Py.cat=e,sb(),Yy()}),qy(By,[[Y_,`All`],[q_.DRAFT,J_[q_.DRAFT]],[q_.IN_GAME,J_[q_.IN_GAME]]],Py.status,e=>{Py.status=e,sb(),Yy()}),Hy=ev.filter(e=>Ly(e)),Uy.clear(),Vy.replaceChildren(),!Hy.length){Vy.append($(`p`,`empty`,`Nothing matches. Clear the search or pick All.`));return}let t=Fy().length>0;for(let e of Object.values(G_)){let n=Hy.filter(t=>t.category===e);if(!n.length)continue;let r=$(`div`,`cat-title`,K_[e]);r.append($(`span`,`count`,String(n.length)));let i=rv(n);if(i){let t=i===iv?`Everyone`:`Every ${K_[e].toLowerCase()}`;r.append(Jy(i,t))}Vy.append(r);for(let r of[...new Set(n.map(e=>e.family))]){let i=n.filter(e=>e.family===r),a=Ky(e,r),o=$(`details`,`family`),s=$(`summary`);s.innerHTML=My,s.append(r,$(`span`,`count`,String(i.length)));let c=rv(i);c&&s.append(Jy(c,r)),o.append(s);for(let e of i){let t=$(`a`,`row`,e.name);t.href=`?model=${encodeURIComponent(e.id)}`;let n=[e.maker,e.legendary&&`Legendary`,J_[e.status],e.note].filter(Boolean).join(` · `);t.append($(`span`,`meta`,n)),t.addEventListener(`click`,t=>{t.preventDefault(),Zy(e.id)}),Uy.set(e.id,t),o.append(t)}let l=i.some(e=>e.id===Q.id);o.open=!Gy.has(a)&&(t||l||Wy.has(a)),o.addEventListener(`toggle`,()=>{(o.open?Wy:Gy).add(a),(o.open?Gy:Wy).delete(a)}),Vy.append(o)}}Xy()}function Xy(){for(let[e,t]of Uy)e===Q.id?t.setAttribute(`aria-current`,`page`):t.removeAttribute(`aria-current`);let e=Uy.get(Q.id)?.closest(`details`);e&&!e.open&&(e.open=!0)}Ry.addEventListener(`input`,()=>{Py.find=Ry.value,sb(),Yy()}),Ry.addEventListener(`keydown`,e=>{e.key===`Enter`&&Hy.length&&Zy(Hy[0].id)});function Zy(e){Q.id=e,Q.page=0,sb(),Dy(),nb()}function Qy(e){if(!Hy.length)return;let t=Hy.findIndex(e=>e.id===Q.id),n=t<0?e>0?0:Hy.length-1:(t+e+Hy.length)%Hy.length;Zy(Hy[n].id),Uy.get(Hy[n].id)?.scrollIntoView({block:`nearest`})}var $y=document.querySelectorAll(`.phone-bar [data-sheet]`),eb=document.querySelector(`.phone-name`);eb.insertAdjacentHTML(`beforeend`,My);function tb(e){document.body.dataset.sheet=e;for(let t of $y)t.setAttribute(`aria-expanded`,String(t.dataset.sheet===e))}function nb(){delete document.body.dataset.sheet;for(let e of $y)e.setAttribute(`aria-expanded`,`false`)}for(let e of $y)e.addEventListener(`click`,()=>document.body.dataset.sheet===e.dataset.sheet?nb():tb(e.dataset.sheet));var rb=document.querySelector(`.inspector`),ib=document.querySelector(`.side .sr`),ab={};function ob(){let e=tv.get(Q.id),t=e?.name??av.get(Q.id)??Oy?.caption??Q.id,n=[];e?(n.push([`Status`,J_[e.status]]),e.maker&&n.push([`Made by`,e.maker])):Oy?.total&&n.push([`Lineup`,`${Oy.total} models`]),ab.triangles&&n.push([`Triangles`,ab.triangles]),ab.size&&n.push([ab.sizeName,ab.size]),e?.note&&n.push([`Note`,e.note]);let r=$(`h2`,``,t),i=$(`p`,`sub`,e?[K_[e.category],e.family].join(` · `):Oy?.total?`A lineup`:`Not in the library`),a=$(`dl`);for(let[e,t]of n)a.append($(`dt`,``,e),$(`dd`,``,t));let o=e?.source??(e?X_[e.category]:null);if(o){let e=$(`button`,`source`,o);e.type=`button`,e.title=`Copy the path`,e.addEventListener(`click`,()=>navigator.clipboard?.writeText(o).catch(()=>{})),a.append($(`dt`,``,`Source`),$(`dd`,``,``)),a.lastChild.append(e)}rb.replaceChildren(r,i,a),eb.firstChild.textContent=t,eb.setAttribute(`aria-label`,`${t}: what it is, and the switches`),ib.textContent!==t&&(ib.textContent=t)}eb.prepend(document.createTextNode(``));function sb(){Z.set(`model`,Q.id);for(let[e,t]of[[`side`,Q.side],[`armed`,Q.weapon===cv.OWN]])t?Z.set(e,``):Z.delete(e);let e=(e,t,n)=>t===n?Z.delete(e):Z.set(e,t);e(`weapon`,[cv.OWN,cv.NONE].includes(Q.weapon)?``:Q.weapon,``),e(`page`,String(Q.page+1),`1`),e(`names`,Q.names?``:`off`,``),e(`test`,Q.test,bv.COLOUR),e(`edges`,Q.edges,zt.BOX),e(`fx`,Q.fx,ig.COMIC),e(`find`,Py.find,``),e(`cat`,Py.cat,Y_),e(`status`,Py.status,Y_),e(`fx-off`,xv.filter(e=>e!==Gg.KNOCKOUT&&!Cv(e)).join(`,`),``),e(`fx-layers-off`,Tv.filter(e=>!Dv(e)).join(`,`),``),Cv(Gg.KNOCKOUT)?Z.set(`ko`,``):Z.delete(`ko`),history.replaceState(null,``,`?${Z}`.replaceAll(`=&`,`&`).replace(/=$/,``))}var cb=document.querySelector(`.switches`),lb={},ub=(e,t,n=Dy)=>{let r=$(`label`),i=$(`input`);return i.type=`checkbox`,i.checked=Q[t],i.addEventListener(`change`,()=>{Q[t]=i.checked,sb(),n()}),lb[t]=i,r.append(i,e),r},db=(e,...t)=>{let n=$(`fieldset`);return e&&n.append($(`legend`,``,e)),n.append(...t),n},fb=(e,t,n)=>db(e,...Object.entries(n).map(([e,n])=>{let r=$(`label`),i=$(`input`);return i.type=`radio`,i.name=t,i.value=e,i.checked=Q[t]===e,i.addEventListener(`change`,()=>{Q[t]=e,sb(),Dy()}),r.append(i,n),r})),pb=(e,...t)=>{let n=$(`details`,`section`),r=$(`summary`);return n.open=!0,r.innerHTML=My,r.append(e),n.append(r,...t),n},mb=fb(`Test`,`test`,{[bv.COLOUR]:`Colour`,[bv.SILHOUETTE]:`Silhouette`,[bv.GRAY]:`Grey`}),hb=fb(`Edges`,`edges`,vn),gb=$(`small`,`why`,`People only`),_b=$(`select`);_b.setAttribute(`aria-label`,`Weapon in hand`),_b.append(new Option(`Their own, as their story has it`,cv.OWN),new Option(`None`,cv.NONE),...$_.map(([e,,t])=>{let n=$(`optgroup`);return n.label=e,n.append(...t.map(([t,n])=>new Option(n===e?n:`${e} · ${n}`,t))),n})),_b.value=Q.weapon,_b.addEventListener(`change`,()=>{Q.weapon=_b.value,sb(),Dy()});var vb=db(`Weapon in hand`,_b),yb=$(`small`,`why`,`People only`),bb=$(`small`,`why`,`People and weapons only`),xb=db(`Effects`,...xv.map(e=>ub(Kg[e],Sv(e)))),Sb={[op.RAYS]:`Rays`,[op.WORDS]:`Comic words`},Cb=db(`On every effect`,...Tv.map(e=>ub(Sb[e],Ev(e)))),wb=$(`details`,`looks`),Tb=$(`summary`);Tb.innerHTML=My,Tb.append(`Earlier looks`),wb.append(Tb,fb(``,`fx`,ag)),wb.open=Q.fx!==ig.COMIC;var Eb=$(`small`,`why`);Eb.innerHTML=`<kbd>/</kbd> search · <kbd>[</kbd> <kbd>]</kbd> step · <kbd>S</kbd> side · <kbd>T</kbd> test · <kbd>N</kbd> names · <kbd>R</kbd> reset`,cb.append(pb(`View`,ub(`Side-on`,`side`),ub(`Names over a lineup`,`names`,py),Eb),pb(`Check`,mb,hb,gb,vb,yb),pb(`Effects`,bb,xb,Cb,wb));var Db=document.querySelector(`.cost`),Ob=document.querySelector(`.pager`),[kb,Ab]=Ob.querySelectorAll(`button`),jb=Ob.querySelector(`.range`);kb.innerHTML=Ny,Ab.innerHTML=My;var Mb=e=>{Q.page+=e,sb(),Dy()};kb.addEventListener(`click`,()=>Mb(-1)),Ab.addEventListener(`click`,()=>Mb(1));function Nb(e){let t=ty(),n=e.total?Math.ceil(e.total/t):1;if(Ob.hidden=n<2,Ob.hidden)return;let r=Q.page*t+1;jb.textContent=`${r}–${Math.min(r+t-1,e.total)} of ${e.total}`,kb.disabled=Q.page===0,Ab.disabled=Q.page>=n-1}var Pb=document.querySelector(`.labels`),Fb=[],Ib=new V;function Lb(){if(Pb.hidden=!Q.names||!Fb.length,!Pb.hidden)for(let{el:e,at:t}of Fb){Ib.copy(t).project(mv);let n=(Ib.x+1)/2*innerWidth,r=(1-Ib.y)/2*innerHeight;e.style.transform=`translate(${n}px, ${r}px) translate(-50%, -100%)`,e.hidden=Ib.z>1}}addEventListener(`keydown`,e=>{let t=e.key===`[`||e.key===`]`;if(e.metaKey||(e.ctrlKey||e.altKey)&&!t)return;let n=e.target.closest?.(`input:not([type="checkbox"], [type="radio"]), select, textarea`);if(e.key===`Escape`){n&&e.target.blur(),nb();return}if(n)return;let r=(e,t=Dy)=>{Q[e]=!Q[e],lb[e].checked=Q[e],sb(),t()};switch(e.key.toLowerCase()){case`/`:e.preventDefault(),Rb.matches||tb(`library`),Ry.focus();break;case`[`:Qy(-1);break;case`]`:Qy(1);break;case`s`:r(`side`);break;case`n`:r(`names`,py);break;case`t`:{let e=Object.values(bv);Q.test=e[(e.indexOf(Q.test)+1)%e.length];for(let e of mb.querySelectorAll(`input`))e.checked=e.value===Q.test;sb(),Dy();break}case`r`:mv.position.set(Math.sin(cy)*Math.cos(ly),Math.sin(ly),Math.cos(cy)*Math.cos(ly)),Dy()}});var Rb=matchMedia(`(min-width: 700px)`);Rb.addEventListener(`change`,()=>{nb(),Oy?.total&&(Q.page=Math.floor(Q.page*(Rb.matches?3:8)/ty()),sb(),Dy())}),Yy();var zb=()=>{fv.setSize(innerWidth,innerHeight,!1),mv.aspect=innerWidth/innerHeight,mv.updateProjectionMatrix()};zb(),Dy(),addEventListener(`resize`,()=>{zb(),py(),Oy&&!Oy.unknown&&ky(Oy)});var Bb=0,Vb=0,Hb=0,Ub=performance.now(),Wb=``;fv.setAnimationLoop(()=>{uy.update();let e=performance.now();e-Ub>=1e3&&(Hb=Vb,Vb=0,Ub=e,Gb());let t=yy.length>0&&!dy;if(!fy&&!t)return;fy=!1;let n=dy?1.2:e/1e3;for(let e of yy)e(n);let r=Q.test===bv.SILHOUETTE;pv.overrideMaterial=r?vv:null;for(let e of by)e.visible=!r;_v.ink=!r,yv.visible=!r&&!Ty,Ty&&(Ty.visible=!r),Fv?.update(mv.position.x,mv.position.z),fv.info.reset(),_v.render(pv,mv),Lb(),Bb+=(performance.now()-e-Bb)*.2,Vb++,window.__drawn=!0});function Gb(){let{calls:e,triangles:t}=fv.info.render,n=`${e} draw calls · ${t.toLocaleString(`en`)} triangles · ${Hb} draws/s · ${Bb.toFixed(1)} ms each`;n!==Wb&&(Db.textContent=Wb=n)}