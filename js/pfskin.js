/* 잿빛 고리 · pfskin — 살빛의 표와, 얼굴 살갗의 재질 하나(살·눈알·젖은 눈시울·속눈썹을 한 번에 그린다).
   q 0은 Standard(윤기 있음), q 1은 Lambert에 값싼 윤기. 정점 특성: aF = [눈꺼풀이 감기는 몫(눈알이면 그늘), 눈알, 젖은 살(+)·입 안(−), 털(1 머리카락, 0.5 속눈썹)], aM0·aM1 = 표정(웃음 xyz, 찡그림 x | 입 벌림 yz, 찡그림 yz)
   표정·눈꺼풀·눈길은 뼈 자리 x[0](36번) 행렬 열여섯 칸으로 넘긴다. 칸의 뜻과 정점 특성은 pflife.js 머리말에 있다

   ── 살빛은 여기 한 곳에서만 정한다(얼굴·목·몸·손 모두) ──
   G.PF.skinOf(look) · G.PF.skinRGB(hex) → [r, g, b] 선형 바탕색. pmpeople.js의 G.human.skinRGB도 이것을 부른다.
   몸과 손의 재질이 같은 빛깔로 보이려면 바탕색만으로는 모자란다(그늘의 따뜻한 가장자리, 햇빛에 하얗게 타지 않는 눌림). G.PF.GL의 셰이더 조각을 함께 쓴다:
     GL.fn     함수 셋(<common> 뒤에): vec3 pfWrapS(float NdotL, float 몫) 살의 확산 / vec3 pfAoS(float ao, vec3 바탕색, float 몫) 붉은 그늘(짙은 살은 그늘에서 새까매지지 않게 간접광을 1.55배까지 더 받는다) / vec3 pfTone(vec3 빛, float 몫) 밝은 쪽 누르기
     GL.warm   살의 간접광에 곱하는 vec3 글자   GL.sun  살의 직접광에 곱하는 vec3 글자(노란 햇빛에 살이 주황으로 타지 않게)
     쓰는 법   irradiance = pfWrapS( dot( N, L ), 살 ) * mix( vec3( 1.0 ), GL.sun, 살 ) * directLight.color;   간접광 *= pfAoS( ao, diffuseColor.rgb, 살 ) * mix( vec3( 1.0 ), GL.warm, 살 );   마지막 outgoingLight = pfTone( outgoingLight, 살 );
   얼굴 그림은 목 고리에서 밝기 1·핏기 0으로 끝나므로, 몸이 이 셋을 쓰면 이음매가 보이지 않는다 */
(function () {
  'use strict';
  const G = window.G, S = (G.PF = G.PF || {}), SLOT = '40.0';
  /* ───── 살빛 표 ───── 여덟 살빛의 바탕색(선형). 밝은 살은 붉은 기보다 노란 기를, 짙은 살은 초콜릿빛이 아니라 황금빛이 도는 갈색을 바탕에 둔다 */
  const SKIN = (S.SKIN = {
    0xf0c8a0: [0.560, 0.345, 0.245], 0xe6bb94: [0.520, 0.305, 0.205], 0xd8a47c: [0.475, 0.262, 0.166], 0xc08a5e: [0.405, 0.208, 0.119],
    0xa9744f: [0.312, 0.151, 0.082], 0x8a5a3c: [0.222, 0.103, 0.056], 0x6b4a32: [0.152, 0.070, 0.040], 0x4e3628: [0.095, 0.044, 0.027]
  });
  S.skinRGB = (hex) => { const h = (hex === undefined || hex === null ? 0xd8a47c : hex) & 0xffffff, t = SKIN[h]; if (t) return t.slice(); const l = [h >> 16 & 255, h >> 8 & 255, h & 255].map((v) => Math.pow(v / 255, 2.2)); return [Math.min(1, l[0] * 0.7), l[1] * 0.52, l[2] * 0.6]; };
  S.skinOf = (look) => S.skinRGB(look && look.skin);
  /* 입술: 살빛에서 나온 타고난 색에 물색(화장)을 섞는다. L = { t 물색, k 몫, r 핏기 } */
  S.lipOf = (skin, L) => { L = L || { t: [0.42, 0.14, 0.12], k: 0, r: 0.45 }; const lum = skin[0] * 0.3 + skin[1] * 0.59 + skin[2] * 0.11, d = Math.max(0, Math.min(1, (lum - 0.05) / 0.3)), r = L.r === undefined ? 0.45 : L.r, nat = [skin[0] * (0.90 + 0.02 * d), skin[1] * (1 - r * (0.55 + 0.3 * d)), skin[2] * (1 - r * (0.30 + 0.35 * d))], k = L.k * (0.55 + 0.45 * d), s = 0.42 + 0.58 * d; return nat.map((v, i) => v + (L.t[i] * s - v) * k); };

  /* pfAoS의 되비침은 Jimenez 외 2016의 근사식이다 */
  const GLF = `
    vec3 pfWrapS( float d, float k ) { vec3 w = vec3( 0.155, 0.115, 0.095 ) * k, x = clamp( ( d + w ) / ( 1.0 + w ), 0.0, 1.0 ); return mix( vec3( clamp( d, 0.0, 1.0 ) ), x * mix( vec3( 1.0 ), x, 0.36 * k ), k ); }
    vec3 pfAoS( float ao, vec3 al, float k ) { float a = 1.0 - pow( max( 1.0 - ao, 0.0 ), mix( 1.0, 1.35, k ) ); vec3 b = max( vec3( a ), ( ( a * ( 2.04 * al - 0.33 ) + ( 0.64 - 4.8 * al ) ) * a + ( 2.755 * al + 0.69 ) ) * a ); b = mix( b, vec3( dot( b, vec3( 0.4, 0.5, 0.1 ) ) ), 0.45 ); return mix( vec3( ao ), pow( b, vec3( 0.93, 1.0, 1.03 ) ) * 1.24 * ( 1.0 + 0.40 * smoothstep( 0.20, 0.05, dot( al, vec3( 0.4, 0.5, 0.1 ) ) ) ), k ); }
    vec3 pfTone( vec3 c, float k ) { float l = dot( c, vec3( 0.32, 0.58, 0.10 ) ), a = 0.34; if ( k < 0.1 || l < a ) return c; float m = a + 0.40 * ( 1.0 - exp( ( a - l ) / 0.40 ) ); return c * mix( 1.0, m / l, k ); }
  `;
  S.GL = { fn: GLF, warm: 'vec3( 1.12, 1.0, 0.90 )', sun: 'vec3( 0.94, 0.905, 1.04 )' };

  /* ───── 무늬 ───── */
  const dt = (d, w, h, rep) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.clone = () => t; return t; };
  /* 되풀이하는 잔무늬 한 장(256): rg 땀구멍의 기울기, b 얼룩, a 머리카락 결 */
  let tile = null; S.tile = function () {
    if (tile) return tile; const N = 256, h = new Float32Array(N * N), d = new Uint8Array(N * N * 4), C = 18, cs = N / C, r = (i, j, k) => { let q = Math.imul(((i + C) % C) * 73856093 ^ ((j + C) % C) * 19349663 ^ k * 83492791, 1274126177); q ^= q >>> 15; q = Math.imul(q, 2246822519); return ((q ^ (q >>> 13)) >>> 0) / 4294967296; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = Math.floor(x / cs), j = Math.floor(y / cs); let m = 9, m2 = 9, p = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const dx = (i + a + r(i + a, j + b, 1)) * cs - x, dy = (j + b + r(i + a, j + b, 2)) * cs - y, e = Math.sqrt(dx * dx + dy * dy) / cs; if (e < m) { m2 = m; m = e; p = r(i + a, j + b, 3); } else if (e < m2) m2 = e; } h[y * N + x] = -Math.exp(-m * m * 22) * (0.35 + p) + Math.min(0.5, m2 - m) * 0.5; }
    const st = new Float32Array(N); let q = 77; for (let x = 0; x < N; x++) { q = (q * 16807) % 2147483647; st[x] = q / 2147483647; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, gx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], gy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; d[o] = 128 - gx * 150; d[o + 1] = 128 - gy * 150; d[o + 2] = 128 + 90 * h[y * N + x]; const wob = Math.sin(y / N * 6.2832) * 3 + Math.sin(y / N * 12.566 + 1) * 1.5, u = (x + wob + N * 2) % N, i = Math.floor(u), f = u - i, a = st[i] * (1 - f) + st[(i + 1) % N] * f, b = st[(i >> 2) % N]; d[o + 3] = 255 * (0.6 * a + 0.4 * b); }
    tile = dt(d, N, N, true); return tile;
  };
  /* 자리 그림 한 장(128, 모두 같이 쓴다. 펼친 그림이 누구나 같으므로 부위가 늘 같은 자리에 온다): r 윤기, g 얇은 살(귓바퀴·콧방울: 빛이 비친다), b 땀구멍의 세기, a 그늘을 덜어 줄 곳(눈밑) */
  let zone = null; S.zone = function () {
    if (zone) return zone; const N = 128, d = new Uint8Array(N * N * 4), inv = (a, b, v) => { let i = 0; while (i < a.length - 2 && v > a[i + 1]) i++; return b[i] + (b[i + 1] - b[i]) * Math.max(0, Math.min(1, (v - a[i]) / (a[i + 1] - a[i]))); }, UA = [0, 0.155, 0.236, 0.31, 0.345, 0.375, 0.43, 0.462, 0.5], UB = [0, 20, 30, 40, 47, 55, 80, 110, 180], VA = [0.004, 0.08, 0.135, 0.8, 0.85, 0.868], VB = [-176, -138, -115, 46, 70, 118];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N, v = (j + 0.5) / N, t = inv(UA, UB, Math.abs(u - 0.5)), y = inv(VA, VB, v), g = (a, b, w, h) => Math.exp(-(((t - a) / w) ** 2) - (((y - b) / h) ** 2)), ear = v > 0.871 && u < 0.26; let R, T, P, A;
      if (ear) { const e = Math.min(1, Math.hypot((u - 0.131) / 0.098, (v - 0.924) / 0.074)); R = 0.3; T = 0.45 + 0.55 * e * e; P = 0.1; A = 0; }
      else { const neck = Math.max(0, Math.min(1, (-104 - y) / 16)); R = 0.2 + 0.45 * g(0, 36, 24, 13) + 0.32 * g(24, 24, 11, 5) + 0.34 * g(0, -14, 6, 18) + 0.55 * g(0, -36, 5, 5) + 0.95 * g(43, -18, 13, 8) + 0.35 * g(0, -100, 9, 7) + 0.35 * g(0, -57, 6, 3) + 0.25 * g(20, -30, 10, 9); R *= 1 - neck * 0.8; T = 0.2 * g(10, -42, 4, 5.5); P = 0.32 + 0.6 * g(0, -32, 11, 16) + 0.55 * g(19, -30, 12, 13) + 0.25 * g(0, 34, 26, 14) - 0.3 * g(22, 1, 14, 9) - 0.2 * neck; A = Math.min(1, g(20, -10, 13, 6.5) + 0.6 * g(38, -13, 12, 7)); }
      const o = (j * N + i) * 4; [R, T, P, A].forEach((q, k) => { d[o + k] = Math.max(0, Math.min(255, q * 255)); });
    }
    zone = dt(d, N, N, false); return zone;
  };
  const VP = 'attribute vec4 aF; attribute vec4 aM0; attribute vec4 aM1; attribute vec4 aM2; attribute vec4 aM3; varying vec4 vF; varying vec4 vG; varying float vS; uniform vec4 pfEZ; uniform vec2 pfLd;\n';
  /* 표정과 눈꺼풀(칸의 뜻은 pflife.js 머리말). VN은 법선(뼈를 먹이기 전), VB는 자리 */
  const VN = `
    mat4 pfL = getBoneMatrix( ${SLOT} ); float pfHair = step( 0.75, aF.w ), pfEye = step( 0.5, aF.y ), pfOwn = 1.0 - pfHair, pfSd = position.x < 0.0 ? -1.0 : 1.0, pfLf = step( 0.0, position.x );
    float pfSm = pfL[1][2] * ( 1.0 + pfSd * pfL[3][2] ), pfUp = pfLd.y + ( 1.0 - pfLd.y ) * clamp( pfL[0][3] + pfLf * ( pfL[0][0] - 1.0 ), -0.12, 1.0 ), pfLo = pfL[1][0] + pfLf * ( pfL[3][3] - 1.0 );
    objectNormal += ( 1.0 - pfHair ) * ( 1.0 - pfEye ) * aM3.xyz * pfSm;
    if ( pfEye < 0.5 && aF.x > 0.01 && aF.w < 0.1 ) { float an = pfUp * pfLd.x * aF.x, c = cos( an ), s = sin( an ); vec2 q = position.yz - vec2( ${(0.955 + 0.735).toFixed(4)}, pfEZ.x ); vec3 n = normalize( vec3( position.x - pfSd * 0.032, q.x * c - q.y * s, q.y * c + q.x * s ) ); objectNormal = normalize( mix( objectNormal, n, clamp( 1.25 * pfUp * aF.x, 0.0, 0.9 ) ) ); }      /* 감긴 눈꺼풀은 눈알의 둥근 겉면을 따른다 */
  `;
  const VB = `
    vF = aF; vS = max( aM1.w, 0.0 ) * max( pfSm, 0.0 ); vG = vec4( pfL[0][1] - pfSd * pfL[3][0], pfL[0][2], pfSd * ( 1.0 + clamp( pfL[3][1], -0.4, 0.8 ) ), pfUp );
    transformed += pfOwn * 0.00635 * ( aM0.xyz * pfSm + vec3( 0.0, aM1.x, aM1.y ) * pfL[1][3] + vec3( aM0.w, aM1.z, -0.156 * aM1.z ) * pfL[2][0] + vec3( 0.0, aM2.x, 0.0 ) * ( pfL[1][1] - 1.0 ) + vec3( aM2.y, 0.0, aM2.z ) * ( pfL[2][2] - 1.0 ) + vec3( 0.0, aM3.w, 0.0 ) * pfL[2][3] );
    if ( aF.w > 0.1 && aF.w < 0.2 ) transformed.z -= 0.007 * ( 1.0 - smoothstep( 0.02, 0.22, pfL[1][3] + 0.7 * ( pfL[1][1] - 1.0 ) ) );      /* 입을 다물면 이는 안쪽으로 물러난다(입술 사이로 비치지 않게) */
    transformed += pfHair * 0.0508 * aM0.xyz * pfL[2][1];
    if ( pfEye < 0.5 && pfOwn > 0.5 && aF.x + aM2.w > 0.01 ) { float an = pfUp * pfLd.x * aF.x - clamp( pfLo, -0.3, 1.2 ) * 0.17 * aM2.w, c = cos( an ), s = sin( an ); vec2 o = vec2( ${(0.955 + 0.735).toFixed(4)}, pfEZ.x ), q = transformed.yz - o; transformed.yz = o + vec2( q.x * c - q.y * s, q.y * c + q.x * s ); }
  `;
  const FP = `
    varying vec4 vF; varying vec4 vG; varying float vS; uniform sampler2D pfC; uniform sampler2D pfD; uniform sampler2D pfZ; uniform vec3 pfSkin; uniform vec3 pfHairC; uniform vec3 pfIris; uniform vec3 pfIris2; uniform vec3 pfIrisL; uniform vec3 pfIris2L; uniform vec4 pfK; uniform vec4 pfLip; uniform vec4 pfEZ;
    float pfFl = 0.0, pfSk = 1.0, pfR = 0.5, pfA = 1.0, pfHk = 0.0, pfEy = 0.0, pfTh = 0.0, pfGl = 0.0, pfTo = 0.0, pfLc = 0.0; vec3 pfNe = vec3( 0.0, 0.0, 1.0 ), pfSp = vec3( 0.0 ); vec2 pfXY = vec2( 0.0 );
    ${GLF}
    vec3 pfWrap( float d ) { float k = max( pfSk, 0.0 ); if ( pfEy > 0.5 ) d = ( d + 0.45 ) / 1.45;      /* 흰자는 속이 비치는 살: 빛이 돌아 들어와 새까매지지 않는다 */
      return pfWrapS( d, k ) * mix( vec3( 1.0 ), ${S.GL.sun}, k ) + pfTh * vec3( 0.21, 0.060, 0.028 ) * clamp( 0.2 - d, 0.0, 0.8 ); }
    vec3 pfShade( float d, float s ) { return mix( vec3( s ), vec3( mix( sqrt( s ), s, s ), s, s * mix( 0.9, 1.0, s ) ), max( pfSk, 0.0 ) * 0.6 ); }
  `;
  /* 색: 살(바탕 살빛 × 밝기 × 핏기) + 입술 + 털, 눈알(흰자·홍채·눈동자), 속눈썹 */
  const FM = `
    vec4 pfT = texture2D( normalMap, vUv ), pfU = texture2D( pfC, vUv ); vec4 pfG = texture2D( pfD, vUv * 27.0 );
    pfHk = step( 0.75, vF.w ); float pfLash = step( 0.25, vF.w ) - pfHk; pfEy = step( 0.5, vF.y );
    if ( pfEy > 0.5 ) {
      /* 눈알: d 눈알에서 본 방향(눈길을 뺀 것), rr 눈동자 테두리까지의 비, di 각막을 지나 꺾여 들어간 자리(홍채가 유리 속에 있는 깊이) */
      vec2 e = ( vUv - 0.5 ) * 2.0; float r2 = dot( e, e ), side = sign( vG.z ), up = clamp( vG.w, 0.0, 1.0 ); vec3 d = vec3( e, sqrt( max( 0.02, 1.0 - r2 ) ) ); float gx = vG.x, gy = vG.y + pfEZ.z, cx = cos( gx ), sx = sin( gx ), cy = cos( gy ), sy = sin( gy );
      d = vec3( d.x * cx - d.z * sx, d.y, d.x * sx + d.z * cx ); d = vec3( d.x, d.y * cy - d.z * sy, d.y * sy + d.z * cy ); float rr = d.z > 0.0 ? length( d.xy ) / pfEZ.y : 3.0;
      vec3 en = normalize( vNormal ), ex = normalize( vTangent - en * dot( vTangent, en ) ), ey = cross( en, ex ), ev = normalize( vViewPosition ); vec2 vl = vec2( dot( ev, ex ), dot( ev, ey ) ) * 0.75; vec2 di = d.xy - vl / sqrt( max( 0.1, 1.0 - dot( vl, vl ) ) ) * 0.17 * smoothstep( 1.08, 0.35, rr ); float ri = length( di ) / pfEZ.y, an = atan( di.y, di.x );
      float lum = 0.5;
      #if NUM_HEMI_LIGHTS > 0
        lum = dot( hemisphereLights[0].skyColor, vec3( 0.35, 0.55, 0.1 ) );
      #endif
      #if NUM_DIR_LIGHTS > 0
        lum += 0.22 * dot( directionalLights[0].color, vec3( 0.35, 0.55, 0.1 ) );
      #endif
      float pu = pfK.y * abs( vG.z ) * mix( 1.38, 0.84, smoothstep( 0.18, 1.0, lum ) );
      float fb = texture2D( pfD, vec2( an * 0.9549, ri * 0.35 ) ).a, fc = texture2D( pfD, vec2( an * 2.2282 + 0.3, ri * 0.2 ) ).a, fm = mix( fb, fc, 0.45 ); vec3 ir = mix( vG.z > 0.0 ? pfIris2L : pfIris2, vG.z > 0.0 ? pfIrisL : pfIris, smoothstep( pu + 0.04, pu + 0.42, ri + ( fb - 0.5 ) * 0.30 ) ) * ( 0.66 + 0.78 * fm );
      ir *= 1.0 + 0.22 * smoothstep( 0.10, 0.0, abs( ri - pu - 0.17 - 0.06 * ( fc - 0.5 ) ) ); ir *= mix( 1.0, 0.25, smoothstep( 0.72, 1.0, rr ) );                    /* 동공 둘레의 밝은 고리, 부드러운 어두운 테 */
      ir *= vec3( 1.06, 1.0, 0.90 ) * ( 0.66 + 0.84 * smoothstep( 0.35, -0.85, di.y / pfEZ.y ) * smoothstep( pu, 0.62, ri ) ); ir = mix( vec3( 0.0045 ), ir, smoothstep( pu - 0.035, pu + 0.045, ri ) );        /* 위에서 든 빛이 아래쪽 홍채에 모인다 */
      float vein = smoothstep( 0.62, 0.95, texture2D( pfD, vec2( d.y * 0.8 + 0.1 * d.x, d.x * 0.35 ) ).a ), sl = dot( pfSkin, vec3( 0.3, 0.6, 0.1 ) ); vec3 sc = vec3( 0.385, 0.305, 0.255 ) * ( 1.0 - 0.10 * pfK.z ) * mix( 0.62, 1.0, smoothstep( 0.03, 0.3, sl ) );
      sc = mix( sc, sc * vec3( 1.0, 0.62, 0.52 ), 0.30 * smoothstep( 0.5, 1.05, abs( e.x ) ) + 0.07 * vein * smoothstep( 0.5, 0.9, length( d.xy ) ) ); sc *= ( 1.0 - 0.42 * smoothstep( 0.30, 0.95, e.x * e.x + 0.4 * e.y * e.y ) ) * ( 1.0 - 0.50 * smoothstep( -0.02, 0.36, e.y ) ); float car = smoothstep( 0.84, 1.0, - e.x * side ); sc = mix( sc, pfSkin * vec3( 0.86, 0.42, 0.38 ), car );      /* 안쪽 끝의 분홍빛 눈물 언덕 */
      float k = 1.0 - smoothstep( 0.90, 1.06, rr ); diffuseColor.rgb = mix( sc, ir, k ); pfA = 1.0; float sh = mix( 0.30, 1.0, vF.x ) * ( 1.0 - 0.45 * smoothstep( 0.05, 0.75, up ) ); sh = mix( sh, max( sh, 0.82 ), car ); diffuseColor.rgb *= sh; pfSk = 0.0; pfR = mix( 0.34, 0.09, k );
      pfNe = normalize( vec3( e, sqrt( max( 0.05, 1.0 - r2 ) ) ) ); pfXY = d.xy * k * 0.32; pfHk = 0.0;
    } else if ( vF.w > 0.1 && vF.w < 0.2 ) {
      /* 이: 하나씩 둥글고 사이가 살짝 어둡다. 옆과 안쪽으로 갈수록 입술의 그늘에 든다 */
      float tx = abs( vUv.x - 0.5 ) * 60.0, ty = ( vUv.y - 0.5 ) * 30.0, lw = step( 0.1, - vF.z ), w0 = mix( 1.0, 0.64, lw ), a0 = 0.0, a1 = 8.3 * w0; if ( tx > a1 ) { a0 = a1; a1 += 6.3 * w0; } if ( tx > a1 ) { a0 = a1; a1 += 6.0 * w0; } if ( tx > a1 ) { a0 = a1; a1 += 4.8 * w0; } if ( tx > a1 ) { a0 = a1; a1 += 4.4 * w0; }
      float f = ( tx - a0 ) / ( a1 - a0 ), ed = min( f, 1.0 - f ) * ( a1 - a0 ); vec3 tc = vec3( 0.68, 0.575, 0.445 ) * mix( 0.80, 1.0, smoothstep( 0.03, 0.3, dot( pfSkin, vec3( 0.3, 0.6, 0.1 ) ) ) ); tc *= mix( 0.74, 1.0, smoothstep( 0.0, 0.45, ed ) ) * ( 1.0 - 0.10 * step( 0.5, fract( a0 * 0.37 ) ) ); tc *= 1.0 - 0.55 * smoothstep( 4.0, 21.0, tx ); tc *= 1.0 - 0.30 * smoothstep( 1.3, 0.0, ed ) * smoothstep( -0.1, -1.8, ty ) * ( 1.0 - lw ); tc *= mix( smoothstep( 7.5, 0.0, ty ) * 0.45 + 0.55, 0.42, lw );
      diffuseColor.rgb = tc * 1.02; pfSk = 0.0; pfR = 0.24; pfA = 0.75; pfXY = vec2( ( f - 0.5 ) * 0.55 * sign( vUv.x - 0.5 ), 0.0 ); pfTo = 1.0;
    } else if ( pfHk + pfLash > 0.5 ) {
      float s = texture2D( pfD, vUv * vec2( 3.0, 1.3 ) ).a, s2 = texture2D( pfD, vUv * vec2( 11.0, 2.7 ) + 0.37 ).a; if ( pfHk > 0.5 ) { float len = ( 0.18 + 0.95 * mix( s, s2, 0.55 ) ) * smoothstep( 0.0, 0.42, vF.y + 0.10 * ( s2 - 0.5 ) ); float gz = 1.0 - abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ); len -= gz * gz * 0.45 * smoothstep( 0.2, 0.7, vF.z ); if ( len < max( vF.z, 0.30 * ( 1.0 - smoothstep( 0.08, 0.45, vF.y ) ) ) + 0.02 ) discard; } diffuseColor.rgb = pfHk > 0.5 ? pfHairC * ( 0.55 + 0.5 * s + 0.45 * s2 ) * ( 0.6 + 0.5 * vF.z ) : min( pfHairC, vec3( 0.05, 0.035, 0.027 ) ) * 0.32 + 0.002; pfSk = 0.0; pfR = pfHk > 0.5 ? 0.74 + 0.12 * s2 : 0.6; pfA = pfHk > 0.5 ? vF.x : 0.6; pfXY = vec2( s2 - 0.5, 0.0 ) * 0.9 * pfHk; pfHk = max( pfHk, pfLash );
    } else {
      pfLc = clamp( 1.5 * max( vF.x, 0.0 ) * max( vG.w, 0.0 ), 0.0, 0.85 ); vec4 zn = texture2D( pfZ, vUv ); float t = pfU.r * 1.3, rd = pfU.g * 1.25 - 0.25, h = pfT.a, wet = max( vF.z, 0.0 ), lip = clamp( ( rd - 0.28 ) / 0.72, 0.0, 1.0 ), sl = dot( pfSkin, vec3( 0.3, 0.6, 0.1 ) ), lt = smoothstep( 0.05, 0.3, sl ); rd *= 2.0 - 2.0 * smoothstep( 0.14, 0.26, rd );
      vec3 c = pfSkin * t * ( 1.0 + rd * vec3( mix( 0.55, 0.42, lt ), mix( -0.16, -0.24, lt ), mix( -0.06, -0.12, lt ) ) ); c = mix( c, pfLip.rgb * t, lip ); 
      #ifdef STANDARD
        vec4 pfG2 = texture2D( pfD, vUv * 10.0 + 0.37 ), pfG3 = texture2D( pfD, vUv * 2.7 + 0.11 ); c *= 1.0 + ( 0.10 * ( pfG.b - 0.5 ) + 0.13 * ( pfG2.b - 0.5 ) ) * zn.b * ( 1.0 - wet ) * ( 1.0 - lip ); c *= vec3( 1.0 ) + vec3( 0.03, 0.055, 0.05 ) * ( pfG3.b - 0.5 ) * 2.0; pfG.rg += 1.5 * ( pfG2.rg - 0.5 );
      #endif
      float hx = max( pfHairC.r, 1e-3 ), hs = smoothstep( 0.08, 0.30, ( hx - min( pfHairC.b, hx ) ) / hx ); c = mix( c, mix( pfHairC * min( 1.0, mix( 0.24, 0.135, hs ) / max( dot( pfHairC, vec3( 0.3, 0.6, 0.1 ) ), 1e-3 ) ), vec3( 0.045, 0.030, 0.022 ), mix( 0.12, 0.4, hs ) ) * 0.9 + pfSkin * 0.04, h ); c = mix( c, pfSkin * vec3( 0.92, 0.52, 0.49 ), wet * 0.7 ); c *= mix( 1.0, 0.25, max( - vF.z, 0.0 ) ) * ( vec3( 1.0 ) - vec3( 0.36, 0.50, 0.52 ) * min( vS, 1.0 ) ); diffuseColor.rgb = c;
      pfA = mix( pfT.b, 1.0, max( 0.62 * zn.a, pfLc ) ); pfGl = zn.r * ( 1.0 + pfK.w ) * ( 1.0 - lip ) * ( 1.0 - min( 1.0, 1.6 * h ) ) + lip * pfLip.a * 0.7; pfR = mix( 0.60, 0.40, min( zn.r, 1.0 ) ); pfR = mix( pfR, mix( 0.60, 0.38, pfLip.a ), lip ); pfR = mix( pfR, 0.2, wet ); pfR += 0.12 * h; pfSk = 1.0 - 0.8 * h; pfFl = 0.42 * smoothstep( 0.10, 0.24, vUv.y ) * ( 1.0 - step( 0.871, vUv.y ) ); pfTh = zn.g; pfXY = ( pfG.rg - 0.5 ) * 0.15 * zn.b * pfK.x * ( 1.0 - lip ) * ( 1.0 - wet );
    }
  `;
  const FN = `
    if ( pfEy > 0.5 ) { normal = normalize( mat3( viewMatrix[0].xyz, viewMatrix[1].xyz, viewMatrix[2].xyz ) * ( vec3( 0.0 ) ) + vNormal ); vec3 ex = normalize( vTangent ), ey = normalize( cross( vNormal, ex ) ); normal = normalize( normal + ex * pfXY.x + ey * pfXY.y ); }
    else if ( pfHk + pfTo > 0.5 ) { normal = normalize( normal + normalize( vTangent ) * pfXY.x ); }
    else {
      #ifdef STANDARD
        float pfNk = smoothstep( 0.005, 0.10, vUv.y );
      #else
        float pfNk = smoothstep( 0.12, 0.17, vUv.y );
      #endif
      vec2 q = ( pfT.xy * 2.0 - 1.0 ) * mix( 0.25, 1.0, pfNk ) * ( 1.0 - pfLc ); q += pfXY; vec3 mapN = vec3( q, sqrt( max( 0.02, 1.0 - dot( q, q ) ) ) ); normal = normalize( vTBN * mapN ); }
    { vec3 V = normalize( vViewPosition ); float nv = dot( normal, V ); if ( nv < 0.06 ) normal = normalize( normal + V * ( 0.06 - nv ) ); }
  `;
  const FA = `
    vec3 pfAc = pfAoS( pfA, diffuseColor.rgb, max( pfSk, 0.0 ) ); reflectedLight.indirectDiffuse *= pfAc * mix( vec3( 1.0 ), ${S.GL.warm}, max( pfSk, 0.0 ) ); reflectedLight.directDiffuse *= mix( vec3( 1.0 ), pfAc, 0.10 );
  `;
  const SP = 'reflectedLight.directSpecular += irradiance * BRDF_GGX', SQ = 'reflectedLight.directSpecular += dotNL * directLight.color * BRDF_GGX';
  const cut = (s, a, b, w) => { if (s.indexOf(a) < 0) { console.error('pfskin: 셰이더 조각이 없다 ' + (w || a)); return s; } return s.replace(a, b); };
  const DN = 'vec3 irradiance = dotNL * directLight.color;', DW = 'vec3 irradiance = pfWrap( dot( geometry.normal, directLight.direction ) ) * directLight.color;';
  const DL = DW + ' pfSp += dotNL * directLight.color * ( pfEy > 0.5 ? 0.0 : 0.020 + 0.042 * pfGl ) * pow( max( dot( geometry.normal, normalize( directLight.direction + geometry.viewDir ) ), 0.0 ), 9.0 + 16.0 * pfGl ) * ( pfSk > 0.1 ? 1.0 : 0.3 );';
  /* 그림자의 가장자리도 붉은 쪽이 먼저 번진다 */
  function lights(s) { const h0 = 'getHemisphereLightIrradiance( hemisphereLights[ i ], geometry.normal )'; if (s.indexOf(h0) < 0) console.error('pfskin: 하늘빛 조각이 없다'); s = s.split(h0).join('getHemisphereLightIrradiance( hemisphereLights[ i ], normalize( geometry.normal + pfFl * normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz + 0.6 * geometry.viewDir ) ) )'); const a = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', i = s.indexOf(a); if (i < 0) return s; const e = s.indexOf(') : 1.0;', i); if (e < 0) return s; return s.slice(0, i) + 'directLight.color *= ( directLight.visible && receiveShadow ) ? pfShade( 1.0, getShadow( directionalShadowMap' + s.slice(i + a.length, e) + ') ) : vec3( 1.0 );' + s.slice(e + 8); }
  function patch(mat, std) {
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, mat.userData.u); const C = THREE.ShaderChunk;
      sh.vertexShader = cut(cut(sh.vertexShader, '#include <common>', '#include <common>\n' + VP), '#include <begin_vertex>', '#include <begin_vertex>\n' + VB); sh.vertexShader = cut(sh.vertexShader, '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + VN);
      let f = sh.fragmentShader; f = cut(f, '#include <common>', '#include <common>\n' + FP); f = cut(f, '#include <map_fragment>', FM); f = cut(f, '#include <normal_fragment_maps>', FN); f = cut(f, '#include <lights_fragment_begin>', lights(C.lights_fragment_begin));
      if (std) { f = cut(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( pfR, 0.05, 1.0 );'); f = cut(f, '#include <lights_physical_pars_fragment>', cut(cut(C.lights_physical_pars_fragment, DN, DW), SP, SQ)); f = cut(f, '#include <aomap_fragment>', FA + 'reflectedLight.directSpecular *= mix( 1.0, pfA, 0.7 ) * ( pfSk > 0.1 ? 0.62 + 0.42 * pfGl : 1.0 ); if ( pfSk > 0.1 ) reflectedLight.directSpecular /= 1.0 + 5.0 * max( reflectedLight.directSpecular.r, reflectedLight.directSpecular.g ); reflectedLight.indirectSpecular *= pfA;'); }
      else { f = cut(f, '#include <lights_lambert_pars_fragment>', cut(C.lights_lambert_pars_fragment, DN, DL)); f = cut(f, '#include <aomap_fragment>', FA); }
      /* 하늘의 반사: 눈물막(어느 빛에서나 눈이 살아 있게)과 살의 엷은 기름기(그늘과 밤에도 이마·콧등·광대가 살아 있게. 짙은 살일수록 이 빛이 얼굴을 빚는다) */
      f = cut(f, '#include <output_fragment>', `#if NUM_HEMI_LIGHTS > 0
        { vec3 V = normalize( vViewPosition ), R = reflect( - V, normal ), up = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ); float u = dot( R, up ), nv = max( dot( V, normal ), 0.0 ), nt = smoothstep( 0.25, 0.5, ( hemisphereLights[0].skyColor.b - 1.6 * hemisphereLights[0].skyColor.r ) / max( hemisphereLights[0].skyColor.b, 1e-3 ) );
          if ( pfEy > 0.5 || vF.z > 0.4 || pfTo > 0.5 ) { float sideL = dot( R, normalize( cross( up, V ) ) ), f0 = 0.035 + 0.55 * pow( 1.0 - nv, 5.0 ); float win = 1.4 * smoothstep( 0.27, 0.11, length( vec2( ( sideL - 0.16 ) * 0.9, u - 0.46 ) ) ); vec3 sk = mix( hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, smoothstep( -0.2, 0.3, u ) ); outgoingLight += sk * ( f0 * 0.7 + win * 0.30 ) * ( pfEy > 0.5 ? mix( 0.35, 1.0, vF.x ) : pfTo > 0.5 ? 0.12 : 0.35 ) + nt * diffuseColor.rgb * dot( hemisphereLights[0].skyColor, vec3( 0.13, 0.20, 0.04 ) ); }
          else if ( pfSk > 0.3 ) { vec3 sk = mix( hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, smoothstep( -0.45, 0.75, u ) ); sk = mix( sk, vec3( dot( sk, vec3( 0.333 ) ) ), 0.35 ); float fr = ( 0.014 + 0.050 * pfGl ) * ( 0.35 + 0.65 * smoothstep( -0.1, 0.9, u ) ) + 0.085 * pow( 1.0 - max( dot( V, normalize( vNormal ) ), 0.0 ), 4.0 ); pfSp += sk * fr * pfA * pfA;
            /* 달밤: 푸른 빛은 살에 거의 다 먹혀 얼굴이 새까매진다. 눈이 어둠에 익은 만큼 얼굴에만 옅은 빛을 더한다(목 고리에서는 0이라 몸과 이어진다) */
            vec3 hs = hemisphereLights[0].skyColor; nt *= smoothstep( 0.09, 0.26, vUv.y ); if ( nt > 0.0 ) { float l = dot( hs, vec3( 0.35, 0.55, 0.10 ) ), nu = dot( normal, up ); pfSp *= 1.0 + 1.6 * nt; pfSp += nt * l * ( diffuseColor.rgb * 0.40 + vec3( 0.052, 0.050, 0.052 ) * ( 0.55 + pfGl ) ) * ( 0.6 + 0.4 * nu ) * ( 0.45 + 0.55 * nv ) * pfA; } }
        }
      #endif
      outgoingLight = pfTone( outgoingLight + pfSp, pfSk );
      #include <output_fragment>`);
      sh.fragmentShader = f;
    };
    mat.customProgramCacheKey = () => 'pfsk4' + (std ? 's' : 'l'); return mat;
  }
  /* 한 사람의 재질: 그림 둘(T, C)과 색. 셰이더 프로그램은 모두 같다. o: { skin, hair, iris, iris2, pore, pupil, age, lip: { t, k, r, g }, glow } */
  S.material = function (q, w, o) {
    const m = q ? new THREE.MeshLambertMaterial({ color: 0xffffff }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0 }), V = (a) => ({ value: new THREE.Vector3(a[0], a[1], a[2]) }), l = S.lipOf(o.skin, o.lip);
    m.normalMap = w.T; m.userData.u = { pfC: { value: w.C }, pfD: { value: S.tile() }, pfZ: { value: S.zone() }, pfSkin: V(o.skin), pfHairC: V(o.hair), pfIris: V(o.iris), pfIris2: V(o.iris2), pfIrisL: V(o.irisL || o.iris), pfIris2L: V(o.iris2L || o.iris2), pfK: { value: new THREE.Vector4(o.pore, o.pupil, o.age, (o.glow === undefined ? 0.4 : o.glow) * 0.5) }, pfLip: { value: new THREE.Vector4(l[0], l[1], l[2], o.lip && o.lip.g !== undefined ? o.lip.g : 0.3) }, pfEZ: { value: new THREE.Vector4(w.eye[1] / 1000, o.irisR || 0.505, o.lid ? o.lid.iy : 0, 0) }, pfLd: { value: new THREE.Vector2(o.lid ? o.lid.lid : 0.8, o.lid ? o.lid.rest : 0) } };
    patch(m, !q); return G.PP.hook(m);
  };
})();
