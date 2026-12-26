/* 잿빛 고리 · pfhgen — 머리카락 만들기: 재질 하나(결을 따라 흐르는 윤기), 머리 겉면, 카드 심기
   카드 한 장 = 두피에서 시작해 결(flow)을 따라 자라는 띠. 안쪽 층부터 바깥 층까지 겹쳐 심고, 밑에는 머리색 두피(cap)가 있다.
   모든 좌표는 뼈대(pprig.js)의 뿌리 틀(바탕 자세). 방향은 머리뼈 가운데 C에서 본 각: az 0 앞·+가 그 사람의 왼쪽(도), el 위로(도)
   모양의 설명(스타일)은 pfhstyle.js, 그림은 pfhtex.js
   셰이더에 넘기는 값: 뼈 x[2](38번)을 뼈로 쓰지 않고 숫자 칸으로 쓴다(처음 값인 단위행렬 = 아무 일 없음). [1] 헬멧(0·1), [2] 옆으로, [4] 앞뒤로, [6] 위아래로 흔들린 만큼(m, 머리 틀) */
(function () {
  'use strict';
  const G = window.G, Q = !!G.isQuest, H = (G.PFH = G.PFH || {}), B = G.RIG.B, PI = Math.PI, D = PI / 180;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
  const C = G.RIG.SKULL[1].c, CY = C[1], CZ = C[2];
  let seed = 1; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, rr = (a, b) => a + (b - a) * rnd();
  H.seed = (s) => { seed = s >>> 0; };

  /* ───── 재질 ───── 정점: aC 색(제곱근으로 적은 rgb)·남는 정도, aT 결의 쪽·윤기(-1 천), aH 그늘·난수·흔들림·갈래(0 카드, 0.5 빈틈없는 바탕, 1 모자: 헬멧을 쓰면 사라진다) */
  const VP = 'attribute vec4 aC, aH; attribute vec4 aT; varying vec4 vC; varying vec4 vHt; varying vec3 vHo; varying vec2 vUs;\n';
  /* 헬멧 아래: 테 위에서는 머리뼈에 7 mm까지 눌리고, 테 아래로 내려갈수록 풀린다. pfhgen.press와 같은 셈 */
  const VPRESS = [
    'mat4 hX = getBoneMatrix(38.0), hI = getBoneMatrix(39.0);',
    'if (hX[0][1] > 0.5) { vec3 hc = vec3(0.0, ' + CY.toFixed(4) + ', ' + CZ.toFixed(4) + '), hr = vec3(0.0765, 0.0935, 0.097), hd = transformed - hc; float hy = 1.704 + max(hd.z, -0.1) * 0.47, hk = length(hd / hr), hm = 1.055 + max(hy - transformed.y, 0.0) * (aH.w > 0.14 && aH.w < 0.3 ? 34.0 : 13.0); if (hk > hm && transformed.y > 1.5) transformed = hc + hd * ((hm + min((hk - hm) * 0.07, 0.03)) / hk); if (aH.w > 0.75) transformed = hc; }',
    'if (aH.z > 0.0) { float hw = aH.z * aH.z, hq = min(hI[2][1], 9.0); vec3 hv = vec3(hX[0][2], hX[1][2], hX[1][0]) * hw + vec3(0.0, 0.0, -0.004 * hq) * hw * (1.0 - hX[0][3]); if (aH.w < 0.14 || aH.w > 0.3) hv -= min(dot(hv, objectNormal0), 0.0) * objectNormal0; hv += objectNormal0 * (0.0012 * hI[2][0] * hw); transformed += hv;',
    'if (transformed.y < 1.66) { vec2 nc = transformed.xz + vec2(0.0, 0.012); float nd = max(length(nc), 0.0001), nr = 0.054 * smoothstep(1.665, 1.645, transformed.y); if (nd < nr) transformed.xz = nc * (nr / nd) - vec2(0.0, 0.012); vec3 tc = (transformed - vec3(0.0, 1.425, -0.012)) / vec3(0.2, 0.09, 0.1); float tk = length(tc); if (tk < 1.0 && tk > 0.01) transformed += tc * vec3(0.2, 0.09, 0.1) * (1.0 / tk - 1.0); tc = (transformed - vec3(0.0, 1.28, 0.002)) / vec3(0.17, 0.236, 0.13); tk = length(tc); if (tk < 1.0 && tk > 0.01) transformed += tc * vec3(0.17, 0.236, 0.13) * (1.0 / tk - 1.0); } }'].join('\n');
  function vert(sh, depth) {
    sh.fragmentShader = sh.fragmentShader.replace('#include <uv_pars_fragment>', 'centroid varying vec2 vUv;'); sh.vertexShader = VP + sh.vertexShader.replace('#include <uv_pars_vertex>', 'centroid varying vec2 vUv; uniform mat3 uvTransform;').replace('#include <begin_vertex>', 'vec3 transformed = position; vec3 objectNormal0 = normal;\n' + VPRESS)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvC = aC; vC.rgb *= vC.rgb; vHo = aH.xyw; vHo.x = mix(vHo.x, 1.0, 0.5 * smoothstep(0.015, 0.3, dot(vC.rgb, vec3(0.3, 0.6, 0.1)))); vHt = vec4(0.0);' + (depth ? '\nvUv = uv;' : '\nvUs = uv; vHt = vec4(normalMatrix * (mat3(skinMatrix) * aT.xyz), aT.w);'));
  }
  const FP = 'varying vec4 vC; varying vec4 vHt; varying vec3 vHo; varying vec2 vUs; float hAl, hCov; vec3 hT; vec4 hTx;\n';
  /* centroid로 읽으면 세모꼴 가장자리에서 미분이 튀어 흐린 밉이 줄무늬로 보인다: 크기는 매끈한 vUs로 잰다(PC) */
  const ALPHA = () => (H.hairTex().image.width > 512 ? 'hTx = textureGrad(map, vUv, dFdx(vUs), dFdy(vUs));' : 'hTx = texture2D(map, vUv);') + ' hAl = max(hTx.a - (1.0 - vC.a) * (vHo.z > 0.05 && vHo.z < 0.2 ? 0.35 + 1.75 * hTx.g : 1.0), step(0.25, vHo.z) * smoothstep(0.9, 1.0, vC.a));';
  /* 빛: 겉면의 밝기는 감싸듯 부드럽게, 윤기는 결에 수직인 띠 둘(위는 빛의 색, 아래는 머리색), 뒤에서 온 빛은 가장자리로 새어 나온다 */
  const LIT = [
    'vec3 hL = directLight.direction, hV = geometry.viewDir; float hNL = dot(geometry.normal, hL), hS = vHt.w;',
    'if (hS < 0.0) { reflectedLight.directDiffuse += saturate(hNL) * directLight.color * BRDF_Lambert(material.diffuseColor); return; }',
    'float hTL = dot(hT, hL), hSn = sqrt(max(0.0, 1.0 - hTL * hTL)), hW = saturate((hNL + 0.3) / 1.3);',
    'vec3 hE = directLight.color * vHo.x, hEs = mix(hE, vec3(dot(hE, vec3(0.333))), 0.7); float hDk = smoothstep(0.015, 0.16, dot(material.diffuseColor, vec3(0.3, 0.6, 0.1))); reflectedLight.directDiffuse += hE * BRDF_Lambert(material.diffuseColor) * (hW * (0.72 + 0.28 * hSn));',
    'vec3 hH = normalize(hL + hV), hA = normalize(hT + geometry.normal * (0.06 + (hTx.g - 0.5) * 0.34)), hB = normalize(hT - geometry.normal * (0.16 - (hTx.g - 0.5) * 0.42)); float a1 = dot(hA, hH), b1 = dot(hB, hH), hG = smoothstep(-0.25, 0.35, hNL) * hS * vHo.x;',
    'float s1 = pow(max(0.0, 1.0 - a1 * a1), 70.0), s2 = pow(max(0.0, 1.0 - b1 * b1), 16.0);',
    'reflectedLight.directDiffuse += hEs * hG * (s1 * mix(0.021, 0.034, hDk) * mix(vec3(1.0), material.diffuseColor / (max(material.diffuseColor.r, max(material.diffuseColor.g, material.diffuseColor.b)) + 0.004), 0.55) * (0.35 + hTx.r) + s2 * (material.diffuseColor * mix(0.20, 0.13, hDk) + 0.0011) * (0.3 + hTx.r));',
    'float hR = pow(saturate(dot(-hL, hV)), 5.0) * (1.0 - abs(dot(geometry.normal, hV))); reflectedLight.directDiffuse += hE * sqrt(material.diffuseColor + 0.001) * material.diffuseColor * (hR * 1.6 * hS);'].join('\n');
  const IND = [
    'float hO = vHt.w < 0.0 ? 1.0 : vHo.x; reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert(material.diffuseColor) * hO;',
    /* 그늘의 윤기: 머리카락은 결에 수직인 고리로 하늘을 비춘다(세로로 늘어진 머리는 지평선 쪽 하늘). 가닥마다 밝기가 달라 검은 머리도 결이 보인다 */
    'if (vHt.w > 0.0) { vec3 hU = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, hv = geometry.viewDir, ht = normalize(hT + geometry.normal * ((hTx.g - 0.5) * 0.55)); float tv = dot(ht, hv); vec3 np = geometry.normal + hv * 0.25; np = normalize(np - ht * dot(np, ht) + 1e-4); vec3 hR = np * sqrt(max(0.0, 1.0 - tv * tv)) - ht * tv, hN = irradiance;',
    '#if NUM_HEMI_LIGHTS > 0\nhN = max(vec3(0.0), irradiance - getHemisphereLightIrradiance(hemisphereLights[0], geometry.normal)) + getHemisphereLightIrradiance(hemisphereLights[0], hR);\n#endif',
    'float hk = smoothstep(-0.75, 0.7, dot(hR, hU)); reflectedLight.indirectDiffuse += hN * (hk * vHt.w * hO * hO * (0.08 + 1.9 * hTx.r * hTx.r)) * (vec3(0.0235, 0.0218, 0.0202) + material.diffuseColor * 0.15); }'].join('\n');
  let M = null, MD = null;
  H.hairMat = function () {
    if (M) return M; const tex = H.hairTex();
    M = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true });
    M.onBeforeCompile = function (sh) {
      const K = THREE.ShaderChunk; vert(sh); sh.fragmentShader = FP + sh.fragmentShader
        .replace('#include <lights_lambert_pars_fragment>', K.lights_lambert_pars_fragment.replace(/float dotNL = [^;]*;[\s\S]*?BRDF_Lambert\( material\.diffuseColor \);/, LIT).replace(/reflectedLight\.indirectDiffuse \+= irradiance \* BRDF_Lambert\( material\.diffuseColor \);/, IND))
        .replace('#include <map_fragment>', ALPHA() + ' hCov = clamp((hAl - 0.5) / max(fwidth(hAl), 0.06) + 0.5, 0.0, 1.0); if (hCov < 0.12) discard;\n diffuseColor.rgb = vC.rgb * (vHt.w < 0.0 ? hTx.r * 2.0 : vHo.z > 0.25 ? 1.9 * hTx.r : 0.24 + 1.48 * hTx.r);')
        .replace('#include <alphatest_fragment>', '')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); if (vHt.w < 0.0 && !gl_FrontFacing) normal = -normal; vec3 geometryNormal = normal; hT = normalize(vHt.xyz + 1e-5); if (vHt.w >= 0.0) normal = normalize(normal + cross(normal, hT) * ((hTx.g - 0.5) * 0.5));')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = hCov;');
      if (sh.fragmentShader.indexOf('float hTL') < 0 || sh.fragmentShader.indexOf('vec3 hU') < 0) console.error('pfhair: 빛 조각이 끼워지지 않았다');
    };
    M.customProgramCacheKey = () => 'pfhair1'; MD = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    MD.onBeforeCompile = function (sh) { vert(sh, true); sh.uniforms.hMap = { value: tex }; sh.fragmentShader = 'varying vec4 vC; varying vec3 vHo; uniform sampler2D hMap;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec4 hq = texture2D(hMap, vUv); if (hq.a - (1.0 - vC.a) * (vHo.z > 0.05 && vHo.z < 0.2 ? 0.35 + 1.75 * hq.g : 1.0) < 0.5) discard;').replace('#include <alphatest_fragment>', ''); }; MD.customProgramCacheKey = () => 'pfhairD1';
    G.PP.hook(M); return M;
  };
  H.hairDepth = () => { H.hairMat(); return MD; };

  /* ───── 머리 겉면 ───── r(dx, dy, dz): C에서 그 쪽(단위 벡터)으로 살갗까지. 얼굴 그물이 없을 때는 머리뼈+목 */
  function skull(sex) { const r = G.RIG.SKULL[sex].r, a = 1 / (r[0] * r[0]), b = 1 / (r[1] * r[1]), c = 1 / (r[2] * r[2]), n = sex ? 0.0565 : 0.0505;
    return (x, y, z) => { let k = 1 / Math.sqrt(x * x * a + y * y * b + z * z * c); if (y < 0) { const h = Math.hypot(x, z), q = n / Math.max(h, 0.3); if (q > k - 0.012) { const t = cl((q - k + 0.012) / 0.024, 0, 1); k = mix(k, q, t) + 0.006 * t * (1 - t); } } return k; }; }
  const SK = [skull(0), skull(1)]; H.skull = (sex) => SK[sex];
  /* 아무 얼굴 그물에서나 겉면을 재어 둔다(az 3°, el 2.5° 칸). 귀는 뺀다. key가 같으면 다시 재지 않는다 */
  const FC = new Map(), NA = 120, NE = 68;
  H.field = (geo, sex, key) => (key && FC.get(key)) || G.PP.run(H.fieldS(geo, sex, key));
  H.fieldS = function* (geo, sex, key) {
    if (key && FC.has(key)) return FC.get(key); const g = new Float32Array(NA * NE), P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, a = [0, 0, 0], e = [0, 0, 0], r = [0, 0, 0], s0 = SK[sex];
    const BD = [], one = (i, back) => {
      let bad = false; for (let k = 0; k < 3; k++) { const v = I ? I.getX(i + k) : i + k, x = P.getX(v), y = P.getY(v) - CY, z = P.getZ(v) - CZ, l = Math.hypot(x, y, z); r[k] = l; a[k] = (Math.atan2(x, z) / D + 360) % 360 / 3; e[k] = (Math.asin(y / l) / D + 80) / 2.5; const az = Math.min(a[k] * 3, 360 - a[k] * 3), el = e[k] * 2.5 - 80; if (az > 74 && az < 128 && el > (az < 92 ? -34 : -58) && el < 14 && l > s0(x / l, y / l, z / l) + (az > 104 ? 0.0075 : 0.004)) bad = true; if (y < -0.22) return; } if (bad && !back) { BD.push(i); return; } if (back) for (let k = 0; k < 3; k++) { const h = g[Math.max(0, Math.min(NE - 1, Math.round(e[k]))) * NA + Math.round(a[k]) % NA]; const az = Math.min(a[k] * 3, 360 - a[k] * 3); if (!h || r[k] > h + (az < 104 ? 0.0035 : az < 114 ? 0.0055 : 0.0085)) return; }
      for (let k = 1; k < 3; k++) if (a[k] - a[0] > NA / 2) a[k] -= NA; else if (a[0] - a[k] > NA / 2) a[k] += NA; const d = (a[1] - a[0]) * (e[2] - e[0]) - (a[2] - a[0]) * (e[1] - e[0]); if (Math.abs(d) < 1e-9) return;
      for (let y = Math.max(0, Math.ceil(Math.min(e[0], e[1], e[2]) - 0.01)); y <= Math.min(NE - 1, Math.max(e[0], e[1], e[2]) + 0.01); y++) for (let x = Math.ceil(Math.min(a[0], a[1], a[2]) - 0.01); x <= Math.max(a[0], a[1], a[2]) + 0.01; x++) {
        const u = ((x - a[0]) * (e[2] - e[0]) - (a[2] - a[0]) * (y - e[0])) / d, v = ((a[1] - a[0]) * (y - e[0]) - (x - a[0]) * (e[1] - e[0])) / d; if (u < -0.02 || v < -0.02 || u + v > 1.02) continue; const o = y * NA + ((x % NA) + NA) % NA, q = r[0] + u * (r[1] - r[0]) + v * (r[2] - r[0]); if (q > g[o]) g[o] = q; }
    }; for (let i = 0; i < n; i += 3) { if (i && i % 6144 === 0) yield; one(i, false); } yield;
    /* 귀를 뺀 구멍은 같은 높이의 양옆 살에서 이어 메운다(머리뼈 값으로 두면 귀 뒤의 머리카락이 살 속에 묻힌다) */
    for (let y = 0; y < NE; y++) for (const [x0, x1] of [[23, 46], [74, 97]]) for (let x = x0; x <= x1; x++) if (!g[y * NA + x]) { let i = x, j = x; while (i > x0 - 8 && !g[y * NA + i]) i--; while (j < x1 + 8 && !g[y * NA + j]) j++; const p = g[y * NA + i], q = g[y * NA + j]; if (p > 0 && q > 0) { for (let k = i + 1; k < j; k++) g[y * NA + k] = p + (q - p) * (k - i) / (j - i) + 0.0012; } }
    for (let k = 0; k < 3; k++) for (const i of BD) one(i, true); /* 버린 세모 가운데 메운 겉과 거의 맞닿은 것은 귀가 아니라 귀 뒤의 살이다 */
    for (let y = 0; y < NE; y++) for (let x = 0; x < NA; x++) { const o = y * NA + x; if (!g[o]) { const az = x * 3 * D, el = (y * 2.5 - 80) * D; g[o] = s0(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); } }
    const f = (x, y, z) => { if (y > 0.985) return s0(x, y, z); const a = (Math.atan2(x, z) / D + 360) % 360 / 3, e = cl((Math.asin(cl(y, -1, 1)) / D + 80) / 2.5, 0, NE - 1.001), i = a | 0, j = e | 0, u = a - i, v = e - j, i1 = (i + 1) % NA, i0 = i % NA; return (g[j * NA + i0] * (1 - u) + g[j * NA + i1] * u) * (1 - v) + (g[(j + 1) * NA + i0] * (1 - u) + g[(j + 1) * NA + i1] * u) * v; };
    if (key) { FC.set(key, f); if (FC.size > 60) FC.delete(FC.keys().next().value); } return f;
  };
  /* 앞에서 본 자리(x, y)의 살갗 z */
  H.zAt = function (S, x, y) { let z = 0.085; for (let i = 0; i < 9; i++) { const dy = y - CY, dz = z - CZ, l = Math.hypot(x, dy, dz); z += (S(x / l, dy / l, dz / l) - l) * l / Math.max(dz, 0.02) * 0.8; z = cl(z, 0.0, 0.16); } return z; };

  /* ───── 머리선 ───── az(0~180)마다 머리카락이 시작하는 el. o: { up 이마를 넓게(도), rec 관자놀이가 물러남, side 옆을 올려 깎음, nape 뒷목을 올려 깎음 } */
  const LINE = [[0, 31], [24, 32.5], [38, 34], [50, 29], [60, 18], [67, 3], [71, -14], [80, -17], [86, -9], [91, 3], [100, 2], [104, -8], [108, -24], [114, -37], [124, -45], [146, -49], [165, -51], [180, -51]];
  H.line = function (az, o) { const a = Math.min(180, Math.abs(az)), L = (o && o.tab) || LINE; let i = 1; while (L[i][0] < a) i++; const p = L[i - 1], q = L[i], t = (a - p[0]) / (q[0] - p[0]); let e = mix(p[1], q[1], t * t * (3 - 2 * t) * 0.6 + t * 0.4); if (!o) return e; e += (o.up || 0) * sm(66, 45, a) + (o.rec || 0) * sm(16, 38, a) * sm(62, 48, a) + (o.side || 0) * sm(62, 72, a) * sm(128, 112, a) * (e < 3 ? 1 : 0.4) + (o.nape || 0) * sm(118, 140, a) - (o.rnd || 0) * sm(14, 42, a) * sm(72, 56, a); return e; };

  /* ───── 부위의 무게 ───── [위, 앞, 옆, 뒤, 뒷목] */
  const Z = [0, 0, 0, 0, 0];
  function zones(az, el) { const a = Math.abs(az), t = sm(38, 64, el), r = 1 - t, f = r * sm(62, 34, a), b = (r - f) * sm(108, 146, a), n = b * sm(-8, -26, el); Z[0] = t; Z[1] = f; Z[2] = r - f - b; Z[3] = b - n; Z[4] = n; return Z; }
  const zv = (v, z) => (typeof v === 'number' ? v : v[0] * z[0] + v[1] * z[1] + v[2] * z[2] + v[3] * z[3] + v[4] * z[4]);

  /* ───── 부딪침 ───── 타원체들: 턱, 귀 둘, 목, 어깨, 가슴(옷 두께 포함) */
  const BODY = [0, 1].map((s) => { const k = s ? 1 : 0.9; return [[0, 1.637, 0.03, 0.058 * (s ? 1 : 0.95), 0.07, 0.066], [0.079, 1.676, -0.014, 0.018, 0.036, 0.022], [-0.079, 1.676, -0.014, 0.018, 0.036, 0.022], [0, 1.57, -0.012, 0.061 * k, 0.16, 0.064 * k], [0, 1.425, -0.012, 0.225 * k, 0.092, 0.112 * k], [0, 1.28, 0.002, 0.19 * k, 0.24, 0.145 * k]]; });
  /* 옷에 달린 덩어리(등에 늘어진 모자, 목도리): 긴 머리가 그 위로 흘러내린다. pfhstyle.js가 짓는 동안만 H.over에 넣는다 */
  H.OVER = { hood: [[0, 1.5, -0.078, 0.108, 0.104, 0.072], [0, 1.502, -0.008, 0.126, 0.062, 0.096]], scarf: [[0, 1.525, -0.004, 0.106, 0.068, 0.106]] }; H.over = null;
  function push(p, L, m) { for (let i = 0; i < L.length; i++) { const e = L[i], x = p[0] - e[0], y = p[1] - e[1], z = p[2] - e[2], a = e[3] + m, b = e[4] + m, c = e[5] + m, k = (x * x) / (a * a) + (y * y) / (b * b) + (z * z) / (c * c); if (k < 1 && k > 1e-6) { const q = 1 / Math.sqrt(k); if (i === 1 || i === 2) { const q2 = 1 - (y * y) / (b * b) - (z * z) / (c * c); if (q2 > 0 && x * e[0] > -0.0002) p[0] = e[0] + Math.sign(e[0]) * a * Math.sqrt(q2); } else if (i === 3) { p[0] = e[0] + x * q; p[2] = e[2] + z * q; } else { p[0] = e[0] + x * q; p[1] = i < 3 ? p[1] : e[1] + y * q; p[2] = e[2] + z * q; } } } if (H.over) for (const e of H.over) { const x = p[0] - e[0], y = p[1] - e[1], z = p[2] - e[2], a = e[3] + m, b = e[4] + m, c = e[5] + m, k = (x * x) / (a * a) + (y * y) / (b * b) + (z * z) / (c * c); if (k < 1 && k > 1e-6) { const q = 1 / Math.sqrt(k); p[0] = e[0] + x * q; p[1] = e[1] + y * q; p[2] = e[2] + z * q; } } }
  H.press = function (p, rim, k0) { const x = p[0], y = p[1] - CY, z = p[2] - CZ, hy = rim(z, x), k = Math.hypot(x / 0.0765, y / 0.0935, z / 0.097), m = k0 + Math.max(hy - p[1], 0) * 13; if (k > m && p[1] > 1.5) { const q = (m + Math.min((k - m) * 0.07, 0.03)) / k; p[0] = x * q; p[1] = CY + y * q; p[2] = CZ + z * q; } };

  /* ───── 결 ───── 반환값은 정규화하지 않은 쪽. u 단위 벡터(C에서), az·el */
  const F = (H.FLOW = {
    /* 가마에서 퍼져 나간다. a 가마 az, e 가마 el, sw 도는 각, fwd 앞으로 쏠림 */
    whorl: (o) => { o = o || {}; const a = (o.az === undefined ? 165 : o.az) * D, e = (o.el || 60) * D, w = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], sw = (o.sw === undefined ? 28 : o.sw) * D, c = Math.cos(sw), s = Math.sin(sw); return (u, az, el, out) => { const d = u[0] * w[0] + u[1] * w[1] + u[2] * w[2], x = u[0] * d - w[0], y = u[1] * d - w[1], z = u[2] * d - w[2], k = sm(-20, 40, el), s1 = s * k, c1 = mix(1, c, k); out[0] = x * c1 + (u[1] * z - u[2] * y) * s1 + (o.x || 0) * k; out[1] = y * c1 + (u[2] * x - u[0] * z) * s1 - 0.5 * sm(30, -10, el); out[2] = z * c1 + (u[0] * y - u[1] * x) * s1 + (o.fwd || 0) * k; }; },
    /* 가르마: x 가르마 자리(m, +가 왼쪽), fwd 앞(+)·뒤(-)로 쏠림 */
    part: (o) => (u, az, el, out) => { const px = u[0] * 0.09 - o.x * sm(-0.9, -0.2, u[2] * 1), s = px > 0 ? 1 : -1, b = sm(0.15, -0.5, u[2]); out[0] = s * (1 - 0.35 * b); out[1] = -0.35 - 0.9 * b - 0.8 * sm(50, 10, el); out[2] = (o.fwd || 0) * sm(-0.2, 0.5, u[2]) - 0.25 * b; },
    back: (o) => (u, az, el, out) => { out[0] = -u[0] * ((o && o.in) || 0.25); out[1] = -0.12 - 0.5 * sm(20, -20, el) + ((o && o.up) || 0); out[2] = -1; },
    down: () => (u, az, el, out) => { out[0] = u[0] * 0.3; out[1] = -1; out[2] = 0; },
    /* 묶은 자리로 모인다 */
    to: (p) => (u, az, el, out) => { const w = sm(0.45, -0.25, u[2]), x = p[0] - u[0] * 0.09, y = p[1] - CY - u[1] * 0.095, z = p[2] - CZ - u[2] * 0.095, l = Math.hypot(x, y, z) || 1; out[0] = mix(0.12 * Math.sign(p[0]), x / l, w); out[1] = mix(-0.05 + 0.3 * sm(24, 4, el), y / l, w); out[2] = mix(-1, z / l, w); } });

  /* ───── 쌓는 곳 ───── */
  const CAP = 26000, room = () => [new Float32Array(CAP * 3), new Int8Array(CAP * 4), new Float32Array(CAP * 2), new Int8Array(CAP * 4), new Uint8Array(CAP * 4), new Float32Array(CAP * 4), new Uint8Array(CAP * 4), new Uint8Array(CAP * 4), new Uint16Array(CAP * 4)], ROOM0 = room(), ROOMS = [];      // 짓는 동안만 쓰는 칸
  let BP, BN, BU, BT, BH, BC, BS, BW, BI; const use = (r) => { BP = r[0]; BN = r[1]; BU = r[2]; BT = r[3]; BH = r[4]; BC = r[5]; BS = r[6]; BW = r[7]; BI = r[8]; }; use(ROOM0);
  /* 나누어 짓는 머리(function*)마다 제 칸과 제 난수를 쥐여 준다: 짓다 만 머리가 둘이어도 서로 덮어쓰지 않는다 */
  H.hold = function* (g) { const r = ROOMS.pop() || room(); let s = 1, ov = null; try { for (;;) { const s0 = seed, o0 = H.over; let z; use(r); seed = s; H.over = ov; try { z = g.next(); } finally { s = seed; seed = s0; ov = H.over; H.over = o0; use(ROOM0); } if (z.done) return z.value; yield; } } finally { if (ROOMS.length < 3) ROOMS.push(r); } };
  class Buf {
    constructor() { this.k = 0; this.m = 0; this.c = BC; }                       // k 정점 수, m 색인 수
    /* c: [밝기 배율, 끝 색 섞임, 남는 정도, 물들임(색 표 번호)], h: [그늘, 난수, 흔들림, 갈래] */
    v(p, n, u, v, t, sp, h, c, sk) {
      const i = this.k < CAP - 1 ? this.k++ : this.k, a = i * 3, o = i * 4; let l = 127 / (Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1); BP[a] = p[0]; BP[a + 1] = p[1]; BP[a + 2] = p[2]; BN[o] = n[0] * l; BN[o + 1] = n[1] * l; BN[o + 2] = n[2] * l; BU[i * 2] = u; BU[i * 2 + 1] = v;
      l = 127 / (Math.sqrt(t[0] * t[0] + t[1] * t[1] + t[2] * t[2]) || 1); BT[o] = t[0] * l; BT[o + 1] = t[1] * l; BT[o + 2] = t[2] * l; BT[o + 3] = sp * 127; BH[o] = cl(h[0], 0, 1) * 255; BH[o + 1] = h[1] * 255; BH[o + 2] = cl(h[2], 0, 1) * 255; BH[o + 3] = (h[3] || 0) * 255; BC[o] = c[0]; BC[o + 1] = c[1]; BC[o + 2] = c[2]; BC[o + 3] = c[3] || 0; BS[o + 3] = 0; BW[o + 3] = 0;
      if (sk) { BS[o] = sk[0]; BS[o + 1] = sk[1]; BS[o + 2] = sk[2]; BW[o] = sk[3]; BW[o + 1] = sk[4]; BW[o + 2] = sk[5]; } else { /* 머리 → 목 → 가슴: 어깨에 닿는 자락은 가슴을 따른다 */
        const q = sm(1.625, 1.47, p[1]), e = q * (1 - q) * 0.8, f = Math.round((1 - q) * 255), g = Math.round(e * 255); BS[o] = B.hed; BS[o + 1] = B.nek; BS[o + 2] = B.che; BW[o] = f; BW[o + 1] = Math.min(g, 255 - f); BW[o + 2] = 255 - f - BW[o + 1]; }
      return i;
    }
    quad(a, b, c, d) { const m = this.m; if (m > CAP * 4 - 6) return; BI[m] = a; BI[m + 1] = b; BI[m + 2] = c; BI[m + 3] = b; BI[m + 4] = d; BI[m + 5] = c; this.m = m + 6; }
  }
  /* from번째 정점부터 갈래를 적는다: 0.17 풀리는 끝+통째로 흔들림, 0.22 통째로 흔들림 */
  H.mark = (b, from, w) => { for (let i = from; i < b.k; i++) BH[i * 4 + 3] = w * 255 + 0.5; };
  /* from번째 정점부터 흔들림을 한 값으로(끈·술처럼 한 덩이로 움직이는 것) */
  H.sway0 = (b, from, w) => { for (let i = Math.max(0, from); i < b.k; i++) { BH[i * 4 + 2] = w * 255; if (BH[i * 4 + 3] < 30) BH[i * 4 + 3] = 56; } };
  H.Buf = Buf;

  /* 띠 한 장. pts [[x, y, z]…], 겉쪽은 out(p) → n. o: { w 너비, uv 칸, f 층(0~1), roll, sw 흔들림, occ, rnd, tint, tip 끝 색 섞임, v0·v1 결 그림의 쓰는 범위, flip, prof 너비 모양 } */
  const T1 = [0, 0, 0], N1 = [0, 0, 0], W1 = [0, 0, 0], N2 = [0, 0, 0], P1 = [0, 0, 0], NB = [0, 0, 0], TS = [0, 0, 0];
  function ribbon(b, pts, o) {
    for (const p of pts) if (!(Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[2]) < 9)) return;
    const n = pts.length, U = H.UV[o.uv], cols = o.cols || 2, u0 = o.flip ? U[2] : U[0], u1 = o.flip ? U[0] : U[2], nk = o.nk === undefined ? 0.25 : o.nk * 0.7; let prev = -1, r0 = o.rnd === undefined ? rnd() : o.rnd; const cr = Math.cos(o.roll || 0), sr = Math.sin(o.roll || 0);
    for (let i = 0; i < n; i++) {
      const t = pts.s ? pts.s[i] : i / (n - 1), a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], p = pts[i]; for (let k = 0; k < 3; k++) T1[k] = c[k] - a[k]; let l = Math.hypot(T1[0], T1[1], T1[2]) || 1; T1[0] /= l; T1[1] /= l; T1[2] /= l;
      normalAt(p, N1); if (o.axis) { const x = o.axis[i]; let q = 0; for (let k = 0; k < 3; k++) { N2[k] = p[k] - x[k]; q += N2[k] * N2[k]; } q = Math.sqrt(q); if (q > 1e-4) for (let k = 0; k < 3; k++) N1[k] = N2[k] / q * 0.85 + N1[k] * 0.3; } let d = N1[0] * T1[0] + N1[1] * T1[1] + N1[2] * T1[2]; for (let k = 0; k < 3; k++) NB[k] = N1[k] - T1[k] * d; l = Math.hypot(NB[0], NB[1], NB[2]); if (l < 0.05) { NB[0] = 0; NB[1] = 0.3; NB[2] = 1; d = NB[1] * T1[1] + NB[2] * T1[2]; for (let k = 0; k < 3; k++) NB[k] -= T1[k] * d; l = Math.hypot(NB[0], NB[1], NB[2]) || 1; } NB[0] /= l; NB[1] /= l; NB[2] /= l;
      W1[0] = T1[1] * NB[2] - T1[2] * NB[1]; W1[1] = T1[2] * NB[0] - T1[0] * NB[2]; W1[2] = T1[0] * NB[1] - T1[1] * NB[0]; for (let k = 0; k < 3; k++) { const w = W1[k], m = NB[k]; W1[k] = w * cr + m * sr; NB[k] = m * cr - w * sr; }
      const pr = o.prof ? o.prof(t) : 0.72 + 0.28 * sm(0, 0.3, t) - 0.3 * sm(0.55, 1, t), hw = o.w * 0.5 * pr, sway = (o.sw || 0) * (pts.w ? pts.w[i] : t), rk = o.rk || 0.35, occ = o.occ * mix(o.ro === undefined ? 0.72 : mix(o.ro, 1, 0.3), 1, sm(0, rk, t)) * (pts.o ? pts.o[i] : 1), first = b.k;
      for (let j = 0; j < cols; j++) { const s = cols === 1 ? 0 : (j / (cols - 1)) * 2 - 1, bul = cols > 2 ? (1 - s * s) * (o.bulge || 0) : 0; for (let k = 0; k < 3; k++) { P1[k] = p[k] + W1[k] * hw * s + NB[k] * bul; N2[k] = N1[k] * (1 - nk) + NB[k] * nk + W1[k] * s * (o.rnd2 || 0.45) * 0.45; }
        if (!j && o.flatT) { TS[0] = N1[2]; TS[1] = 0.15; TS[2] = -N1[0]; } else if (!j) { const e = (T1[0] * N1[0] + T1[1] * N1[1] + T1[2] * N1[2]) * 0.7; for (let k = 0; k < 3; k++) TS[k] = T1[k] - N1[k] * e; }
        b.v(P1, N2, mix(u0, u1, (s + 1) / 2), mix(U[1], U[3], mix(o.v0 || 0, o.v1 === undefined ? 1 : o.v1, pts.g ? cum(i, n - 1, pts.g) : t)), TS, o.sp === undefined ? 1 : o.sp, [occ, r0, sway, o.a0 === undefined ? 0 : 0.1], [mix(1, o.tint, 0.5) * mix(o.root || 0.7, 1, sm(0, rk * 1.15, t)), (o.tip || 0) * sm(0.45, 1, t) * 0.7, o.a0 === undefined ? 1 : Math.min(mix(o.a0, 1, cl(t / (o.f0 || 0.1), 0, 1)), mix(1, o.a1, cl((t - 1 + (o.f1 || 0.2)) / (o.f1 || 0.2), 0, 1))), o.pal || 0], o.sk); }
      if (prev >= 0) for (let j = 0; j < cols - 1; j++) b.quad(prev + j, prev + j + 1, first + j, first + j + 1); prev = first;
    }
  }
  H.ribbon = ribbon;
  const HEDW = (H.HEDW = [B.hed, 0, 0, 255, 0, 0]);
  /* 자리 p에서 바깥쪽: 머리에서는 C에서, 목 아래로는 몸통 축에서 */
  function normalAt(p, o) { const q = sm(1.66, 1.56, p[1]); o[0] = p[0]; o[1] = (p[1] - CY) * (1 - q) * (p[1] < CY ? 0.6 : 1); o[2] = p[2] - mix(CZ, -0.01, q); const l = Math.hypot(o[0], o[1], o[2]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return o; }
  H.normalAt = normalAt;

  /* ───── 자라기 ───── dir 뿌리의 쪽, o: { len, seg, f 층, vol, flow, lift, follow, stick, grav, curl [너비, 1 m에 도는 수, 위상], cutY, free } */
  const FV = [0, 0, 0], U = [0, 0, 0];
  const cum = (k, n, g) => (k * (1 - g) + g * k * (k - 1) / Math.max(1, n - 1)) / n;       // 마디 k까지의 길이(0~1). g 0 고름, 0.6 앞이 촘촘
  function grow(S, sex, dir, o, D0) {
    const pts = [], g0 = (pts.g = o.g = sm(0.14, 0.3, o.len) * 0.6), L = BODY[sex]; let r = S(dir[0], dir[1], dir[2]); const p = [C[0] + dir[0] * r, CY + dir[1] * r, CZ + dir[2] * r], d = [0, 0, 0]; pts.push([p[0], p[1], p[2]]); let el = Math.asin(cl(dir[1], -1, 1)) / D, az = Math.atan2(dir[0], dir[2]) / D;
    for (let i = 0; i < o.seg; i++) {
      const t = cum(i + 1, o.seg, g0), st = o.len * (t - cum(i, o.seg, g0)); U[0] = p[0]; U[1] = p[1] - CY; U[2] = p[2] - CZ; let l = Math.hypot(U[0], U[1], U[2]); U[0] /= l; U[1] /= l; U[2] /= l; const nh = D0.hold ? 1 : sm(1.625, 1.665, p[1]) * (1 - sm(-30, -46, el));
      o.flow(U, az, el, FV); let q = FV[0] * U[0] + FV[1] * U[1] + FV[2] * U[2]; for (let k = 0; k < 3; k++) FV[k] -= U[k] * q; q = Math.hypot(FV[0], FV[1], FV[2]) || 1; for (let k = 0; k < 3; k++) FV[k] = FV[k] / q * nh; FV[1] -= 1 - nh;
      if (!i) { const c = Math.cos(o.lift * D), s = Math.sin(o.lift * D); for (let k = 0; k < 3; k++) d[k] = FV[k] * c + U[k] * s; } else { const k0 = o.follow; for (let k = 0; k < 3; k++) d[k] += (FV[k] - d[k]) * k0; d[1] -= o.grav * t; }
      if (D0.drape && p[1] < 1.63) { const k = sm(1.63, 1.55, p[1]) * sm(1.45, 1.5, p[1]), fr = Math.abs(o.az) < 70; d[2] = d[2] * 0.55 + (fr ? 0.3 : -0.34) * k; d[0] = d[0] * 0.7 - p[0] * (fr ? 2 : Math.abs(p[0]) > 0.085 ? 8 : 2) * k; }
      if (o.jx) { d[0] += o.jx * t; d[2] += o.jz * t; } q = Math.hypot(d[0], d[1], d[2]) || 1; for (let k = 0; k < 3; k++) { d[k] /= q; p[k] += d[k] * st; }
      U[0] = p[0]; U[1] = p[1] - CY; U[2] = p[2] - CZ; l = Math.hypot(U[0], U[1], U[2]); U[0] /= l; U[1] /= l; U[2] /= l; const e2 = Math.asin(cl(U[1], -1, 1)) / D, a2 = Math.atan2(U[0], U[2]) / D; el = e2; az = a2; const vol = zv(D0.vol, zones(a2, e2)) * 0.001, ht = 0.0012 + st * st * 1.5 + vol * o.f * Math.min(1, t * 2.6 * Math.max(1, o.len / 0.09)), near = D0.hold ? 1 : 1 - sm(-36, -50, e2);
      if (D0.hold && a2 < 122 && a2 > -122) { const h = H.line(a2, D0.line) + 1 + 3 * o.f; if (e2 < h) { const a = a2 * D, e = h * D, c = Math.cos(e); U[0] = Math.sin(a) * c; U[1] = Math.sin(e); U[2] = Math.cos(a) * c; } }
      if (near > 0) { const s = S(U[0], U[1], U[2]), h = l - s; let g = h < ht ? ht : mix(h, ht, o.stick); g = mix(h, g, near); for (let k = 0; k < 3; k++) p[k] = C[k] + U[k] * (s + g); }
      if (D0.drape && Math.abs(o.az) >= 70 && p[1] < 1.6) { const k = sm(1.6, 1.52, p[1]) * 0.16, m = 0.072 + 0.022 * o.f; if (Math.abs(p[0]) > m) p[0] += (Math.sign(p[0]) * m - p[0]) * k * 2; }
      push(p, L, 0.004 + vol * o.f * 0.5); if (o.rim) H.press(p, o.rim, o.rk); pts.push([p[0], p[1], p[2]]);
    }
    return pts;
  }
  /* 꼬임과 매끈하게 하기 */
  function finish(pts, o) {
    const n = pts.length; for (let r = 0; r < 1; r++) { let a = pts[0]; for (let i = 1; i < n - 1; i++) { const b = pts[i].slice(); const g = pts[i], w = sm(1.6, 1.66, b[1]), l0 = Math.hypot(b[0], b[1] - CY, b[2] - CZ); for (let k = 0; k < 3; k++) g[k] = b[k] * 0.5 + (a[k] + pts[i + 1][k]) * 0.25; if (w > 0) { const x = 1 + (l0 / (Math.hypot(g[0], g[1] - CY, g[2] - CZ) || 1) - 1) * w; for (let k = 0; k < 3; k++) g[k] = C[k] + (g[k] - C[k]) * x; } a = b; } }      // 매끈하게 하되 머리통 속으로 꺼지지 않게 C에서의 거리는 지킨다
    if (o.curl) { const D0c = o.curl[4] || 0, A = o.curl[0], f = o.curl[1] * 2 * PI; let s = 0; for (let i = 1; i < n; i++) { const a = pts[i - 1], b = pts[i], dl = o.len / (n - 1); s += dl; normalAt(b, N1); T1[0] = b[0] - a[0]; T1[1] = b[1] - a[1]; T1[2] = b[2] - a[2]; const l = Math.hypot(T1[0], T1[1], T1[2]) || 1, x = (T1[1] * N1[2] - T1[2] * N1[1]) / l, y = (T1[2] * N1[0] - T1[0] * N1[2]) / l, z = (T1[0] * N1[1] - T1[1] * N1[0]) / l, k = A * sm(D0c, 0.35 + D0c, i / (n - 1)), c = Math.cos(s * f + o.curl[2]) * k, e = (Math.sin(s * f + o.curl[2]) * 0.5 + 0.5) * k * (o.curl[3] === undefined ? 0.8 : o.curl[3]); b[0] += x * c + N1[0] * e; b[1] += y * c + N1[1] * e; b[2] += z * c + N1[2] * e; } }
    return pts;
  }
  H.grow = (S, sex, dir, o, D0) => finish(grow(S, sex, dir, o, D0), o);
  const unit = (az, el) => { const a = az * D, e = el * D; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
  H.unit = unit;

  /* 고르게 흩은 뿌리: ok(az, el)이 참인 자리 n개 */
  function roots(n, off, ok) { const l = []; let i = 0; while (l.length < n && i < n * 14) { i++; const a = ((off + i * 0.7548776662) % 1) * 360 - 180, s = ((off * 1.7 + i * 0.5698402910) % 1) * 1.85 - 0.85, el = Math.asin(s) / D; if (ok(a, el)) l.push([a, el]); } return l; }

  /* ───── 카드 심기 ───── D0: 스타일 설명(pfhstyle.js 머리말) */
  H.cards = function (b, S, sex, D0, q, ctx) {
    if (D0.px !== undefined && !q && D0.pl !== 0) { /* 가르마: 살이 비치는 가는 줄 */ const l = [], h = H.line(D0.px / 0.085 * 57, D0.line) - 0.5; for (let i = 0; i < 9; i++) { const e = mix(h, 108, i / 8), yy = Math.sin(e * D), zz = Math.cos(e * D), x = (D0.px * sm(-0.9, -0.2, zz) + 0.0006 * Math.sin(i * 2.3)) / 0.09, k = Math.hypot(x, yy, zz), r = S(x / k, yy / k, zz / k) + 0.0024, p = [C[0] + x / k * r, CY + yy / k * r, CZ + zz / k * r]; if (ctx.rim) H.press(p, ctx.rim, ctx.rk); l.push(p); } ribbon(b, l, { w: 0.0032, uv: 'l1', occ: 0.7, ro: 1, root: 1, tint: 1, pal: 0.3 * (D0.pl || 1), sp: 0.05, sk: HEDW, prof: (t) => mix(1, 0.1, sm(0.2, 0.75, t)) * (0.75 + 0.25 * Math.sin(t * 23)) }); }
    if (D0.lay) return D0.lay(b, S, sex, q, ctx, D0);      // 줄로 설계한 머리(pfhwomen.js)
    const layers = D0.layers || 3, tot = Math.round(D0.n * (q ? 0.34 : 1)), wk = q ? 1.72 : 1, flow = D0.flow, seg = Math.max(2, Math.round((D0.seg || 5) * (q ? 0.62 : 1)));
    for (let L = 0; L < layers; L++) {
      const f = layers > 1 ? mix(0.38, 1, L / (layers - 1)) : 1, share = layers === 3 ? [0.32, 0.36, 0.32][L] : 1 / layers, tl = (D0.tiles || TILES)[Math.min(L, 2)], last = L === layers - 1;
      const add = []; if (D0.px !== undefined && L) for (let i = 0, k = q ? 5 : 11; i < k; i++) for (const s of [-1, 1]) { const e = 33 + (i + rr(0, 0.6)) / k * 74, zz = Math.cos(e * D), yy = Math.sin(e * D), x = (D0.px * sm(-0.9, -0.2, zz) + s * (0.003 + 0.003 * L)) / 0.09, l = Math.hypot(x, yy, zz); add.push([Math.atan2(x / l, zz / l) / D, Math.asin(yy / l) / D]); }
      if (D0.at) D0.at.forEach((r, i) => { if (!q || (i + L) % 3 === 0) add.push([r[0] + rr(-3, 3), r[1] + rr(-1.5, 1.5)]); });
      if (L === layers - 1 && D0.edge !== 0) { const k = q ? 9 : D0.edge || 22; for (let i = 0; i < k; i++) { const a = -66 + 132 * (i + rr(0.1, 0.9)) / k; add.push([a, H.line(a, D0.line) + rr(0.6, 2.4)]); } }
      for (const [az, el] of add.concat(roots(Math.round(tot * share), L * 0.37 + 0.11, (a, e) => { const h = H.line(a, D0.line); if (e < h + (L ? 1.5 : 0.5)) return false; const m = D0.mask ? D0.mask(a, e, L) : 1; return m >= 1 || rnd() < m; }))) {
        const z = zones(az, el), o = { seg: seg, f: f * rr(1 - (D0.fv || 0.1), 1 + (D0.fv || 0.1)), az: az, flow: flow, lift: zv(D0.lift || 20, z) * rr(0.7, 1.3), follow: D0.follow === undefined ? 0.55 : D0.follow, stick: D0.stick === undefined ? 0.5 : D0.stick, grav: D0.grav === undefined ? 0.12 : D0.grav, rim: ctx.rim, rk: ctx.rk };
        o.len = (D0.lenf ? D0.lenf(az, el) : zv(D0.len, z)) * rr(1 - (D0.jit || 0.14), 1 + (D0.jit || 0.14) * 0.6) * (L === 0 ? 0.92 : 1); if (o.len < 0.006) continue; if (D0.loose) { o.jx = rr(-1, 1) * D0.loose; o.jz = rr(-1, 1) * D0.loose; }
        if (D0.curl) o.curl = [D0.curl[0] * rr(0.8, 1.2), D0.curl[1] * rr(0.9, 1.1), (D0.curl[2] === undefined ? az * 0.09 : D0.curl[2] ? az * D0.curl[2] : rr(0, 6.28)) + rr(-0.35, 0.35), D0.curl[3], D0.curl[4]];
        const dir = unit(az, el); let pts = grow(S, sex, dir, o, D0);
        if (D0.cutY) { const cy = typeof D0.cutY === 'function' ? D0.cutY(az) : D0.cutY; let at = -1; for (let i = 1; i < pts.length; i++) if (pts[i][1] < cy) { { const e = (cy - pts[i][1]) / Math.max(1e-4, pts[i - 1][1] - pts[i][1]); at = mix(cum(i, o.seg, o.g), cum(i - 1, o.seg, o.g), e); } break; } if (at > 0) { o.len *= at * rr(0.95, 1.03); pts = grow(S, sex, dir, o, D0); } }
        finish(pts, o); const w = zv(D0.w || 0.022, z) * wk * rr(0.8, 1.2) * (last ? 0.86 : 1.1);
        ribbon(b, pts, { w: w, uv: tl[(rnd() * tl.length) | 0], f: f, roll: rr(-1, 1) * (D0.roll || 0.16) * (last ? 1.4 : 0.8), flip: rnd() < 0.5, occ: mix(0.4, 1, f * f) * (D0.occ || 1), ro: D0.ro, sp: D0.sp, flatT: D0.flatT, tint: rr(0.91, 1.09) * mix(0.92, 1.04, f), tip: (D0.tip === undefined ? 0.4 : D0.tip) * rr(0.5, 1), sw: sm(0.12, 0.32, o.len) * (D0.sway || 1), v1: (D0.v1 || 1) * rr(0.93, 1), cols: D0.cols && last && !q ? D0.cols : 2, bulge: D0.bulge || 0.002, prof: D0.prof, root: D0.root });
      }
    }
    /* 흩날리는 잔머리: 겉 층 위로 삐져나와 윤곽을 깬다 */
    if (D0.stray && !q) for (const [az, el] of roots(D0.stray, 0.63, (a, e) => e > H.line(a, D0.line) + 4 && (!D0.mask || D0.mask(a, e, 2) > 0.5))) { const z = zones(az, el), o = { seg: seg, f: rr(1.0, 1.1), az: az, flow: flow, lift: zv(D0.lift || 20, z) + rr(2, 8), follow: D0.follow === undefined ? 0.5 : D0.follow, stick: (D0.stick === undefined ? 0.5 : D0.stick) * 0.8, grav: D0.grav || 0.1, jx: rr(-0.12, 0.12), jz: rr(-0.12, 0.12), len: (D0.strayLen || zv(D0.len, z)) * rr(0.7, 1.05), rim: ctx.rim, rk: ctx.rk }; if (o.len < 0.02) continue; if (D0.curl) o.curl = [D0.curl[0] * 1.3, D0.curl[1], rr(0, 6.28), D0.curl[3]]; const pts = finish(grow(S, sex, unit(az, el), o, D0), o); if (D0.cutY && pts[pts.length - 1][1] < (typeof D0.cutY === 'function' ? D0.cutY(az) : D0.cutY) - 0.012) continue; ribbon(b, pts, { w: 0.016, uv: 'l5', roll: rr(-0.8, 0.8), flip: rnd() < 0.5, occ: 1, tint: rr(0.95, 1.2), tip: 0.6, sw: sm(0.12, 0.3, o.len) }); }
  };
  const TILES = [['l0', 'l1'], ['l2', 'l3', 'l1'], ['l3', 'l4', 'l2', 'l4']];

  /* ───── 두피 ───── 머리색 바탕. o: { uv 'scalp'·'stip', h 두께(mm, 머리선에서는 0.6), nj, ni, line, mask, tint, al 남는 정도(밀도), mixSkin } */
  H.cap = function (b, S, sex, o, q, ctx) {
    const NJ = o.nj || (q ? 32 : 44), NI = o.ni || (q ? 6 : 10), U0 = H.UV[o.uv || 'scalp'], U = o.tile2 ? [mix(U0[0], U0[2], 0.3), mix(U0[1], U0[3], 0.3), mix(U0[0], U0[2], 0.7), mix(U0[1], U0[3], 0.7)] : U0.map((v, i) => v + (i < 2 ? 1 : -1) * (o.uv === 'stip' ? 0.036 : 0.016)), P = [0, 0, 0], N = [0, 0, 0], T = [0, 0, 0], rows = [], v3 = [0, 0, 0], E0 = o.el0 || 90;
    for (let i = 0; i <= NI; i++) for (let j = 0; j <= NJ; j++) {
      const aj = 2 * j / NJ - 1, az = 180 * (q ? 0.75 * aj + 0.25 * aj * aj * aj : (Math.abs(aj) < 5 / 11 ? aj * 11 / 15 : Math.sign(aj) * (1 / 3 + (Math.abs(aj) - 5 / 11) * 11 / 9))) /* 이마 쪽을 촘촘히(6°): 머리선이 각지지 않게. 뒤통수는 10°를 넘기지 않는다(넘으면 판이 두피 속으로 꺼져 살이 줄처럼 드러난다) */, h = H.line(az, o.line) - 1.5 + (0.9 * Math.sin(az * 0.31 + 1) + 0.7 * Math.sin(az * 0.83)) * sm(180, 160, Math.abs(az)) - (ctx.px === undefined ? 0 : (q ? 6 : 4) * Math.exp(-(((az - Math.atan2(ctx.px, 0.088) * 57.3) / (q ? 15 : 9)) ** 2))) /* 가르마 앞 끝: 두 갈래가 갈라진 틈으로 살이 보이지 않게 두피를 조금 내린다 */, t = i / NI, el = mix(E0 - 0.6, h, Math.pow(t, 0.92)), u = unit(az, el), edge = sm(1, 0.62, t), z = zones(az, el), vol = (o.hf ? o.hf(az, el) : zv(o.h === undefined ? 1.5 : o.h, z)) * 0.001 * (ctx.px === undefined || el < 24 ? 1 : mix(q ? 0.1 + 0.9 * sm(40, 62, el) : 0.1, 1, Math.max(sm(0.1, -0.3, u[2]), sm(0.010, 0.052, Math.abs(u[0] * 0.09 - ctx.px * sm(-0.9, -0.2, u[2])))))), r = S(u[0], u[1], u[2]) + mix(o.h0 || 0.0007, Math.max(0.0007, vol), edge) + (q ? 0.0015 + (ctx.px !== undefined && o.uv !== 'stip' ? 0.0038 * sm(42, 62, el) * sm(0.055, 0.015, Math.abs(u[0] * 0.09 - ctx.px)) : 0) : 0.0002 + 0.0010 * sm(65, 100, Math.abs(az)) /* 옆·뒤는 판이 성기니 조금 띄운다: 두피가 비집고 나오지 않게 */); /* 퀘스트의 성긴 카드: 정수리 가르마 골로 하늘이 비치지 않게 두피를 돋운다 */ P[0] = u[0] * r; P[1] = CY + u[1] * r; P[2] = CZ + u[2] * r; if (ctx.rim) H.press(P, ctx.rim, ctx.rk);
      (o.flow || F.down())(u, az, el, T); const d = T[0] * u[0] + T[1] * u[1] + T[2] * u[2]; for (let k = 0; k < 3; k++) T[k] -= u[k] * d; const l = Math.hypot(T[0], T[1], T[2]) || 1; for (let k = 0; k < 3; k++) T[k] /= l;
      const al = Math.min(i === NI ? 0.38 : mix(0.38, 1, sm(h - 1, h + (o.soft || 6) * (q ? 0.5 : 1), el)), o.mask ? o.mask(az, el) : 1); rows.push([P.slice(), u, T.slice(), al, el, az, t]);
    }
    /* 꼭짓점은 이웃 칸과 함께 쓴다(그림은 거울처럼 오가며 잇는다): 칸마다 넷씩 만들던 것의 1/4 */
    const at = b.k; rows.forEach((r, n) => { const /* 가르마 골: 바탕이 검은 구멍으로 보이지 않게 머리색 밝기로 */ pk = ctx.px === undefined || o.uv === 'stip' ? 0 : sm(0.026, 0.006, Math.abs(r[1][0] * 0.09 - ctx.px * sm(-0.9, -0.2, r[1][2]))) * sm(-0.3, 0.2, r[1][2]), i = (n / (NJ + 1)) | 0, j = n % (NJ + 1), tu = 1 - Math.abs((j / 2 % 2) - 1), tv = 1 - Math.abs((i / 2 % 2) - 1); b.v(r[0], r[1], mix(U[0], U[2], tu), mix(U[1], U[3], tv), r[2], o.sp === undefined ? 0.55 : o.sp, [mix(mix(o.occ || 0.64, 1, sm(0.95, 0.5, r[3])), 1, pk), 0.5, 0, 0.5], [mix(o.tint || 0.75, 1.2, pk), 0, r[3], Math.max(o.uv !== 'stip' ? 0 : o.skin ? (typeof o.skin === 'function' ? o.skin(r[5], r[4]) : o.skin) : 0, (o.uv === 'stip' ? 0.1 : 0) * sm(0.85, 0.42, r[3]))], HEDW); });
    for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) { const a = i * (NJ + 1) + j, c = a + NJ + 1; if (Math.max(rows[a][3], rows[a + 1][3], rows[c][3], rows[c + 1][3]) > 0.44) b.quad(at + a, at + a + 1, at + c, at + c + 1); }
  };

  /* ───── 색 ───── c 칸: [밝기, 끝 색 섞임, 남는 정도, 살빛 섞임(0~1) 또는 1+n: 색 표 n번] */
  H.colors = function (look) {
    const hx = look.hair === undefined ? 0x2a211b : look.hair, b0 = G.hexRGB(hx & 0xffffff), g0 = b0[0] * 0.3 + b0[1] * 0.6 + b0[2] * 0.1, b = b0.map((v, i) => Math.max(mix(v, g0, mix(0.3, 0.2, sm(0.02, 0.1, g0))) * (g0 < 0.06 ? mix(1.6, 0.95, sm(0.012, 0.06, g0)) : mix(0.95, 0.74, sm(0.06, 0.28, g0))), [0.0125, 0.0105, 0.0095][i])), t = hx >>> 24, L = b[0] * 0.3 + b[1] * 0.6 + b[2] * 0.1, tip = t && G.HAIR_TIPS && G.HAIR_TIPS[t] ? G.hexRGB(G.HAIR_TIPS[t]) : [b[0] * 1.32 + 0.012, b[1] * 1.24 + 0.007, b[2] * 1.12 + 0.004];
    return { base: b, tip: tip, two: !!t, skin: G.human && G.human.skinRGB ? G.human.skinRGB(look.skin) : G.hexRGB(look.skin || 0xd8a47c), brow: b.map((v, i) => mix(v, [0.045, 0.030, 0.022][i], 0.5)), hat: G.hexRGB(look.helm || 0x3c4634).map((v, i, a) => mix(v, a[0] * 0.3 + a[1] * 0.6 + a[2] * 0.1, 0.18) * 0.82), lum: L };
  };
  /* 쌓은 것 → 그물. 색만 사람마다 새로 칠하고 나머지 배열은 함께 쓴다 */
  H.pack = (b) => ({ position: BP.slice(0, b.k * 3), normal: BN.slice(0, b.k * 4), uv: BU.slice(0, b.k * 2), aT: BT.slice(0, b.k * 4), aH: BH.slice(0, b.k * 4), skinIndex: BS.slice(0, b.k * 4), skinWeight: BW.slice(0, b.k * 4), c: BC.slice(0, b.k * 4), index: BI.slice(0, b.m) });
  const SIZE = { position: 3, normal: 4, uv: 2, aT: 4, aH: 4, skinIndex: 4, skinWeight: 4 };
  const SCALP = [0.72, 0.85, 1.0];      // 털 사이로 비치는 두피: 얼굴 살보다 핏기가 적다
  H.dress = function (A, K) {
    const g = new THREE.BufferGeometry(), n = A.c.length / 4, o = new Uint8Array(n * 4), pal = K.pal || []; /* 센 머리·밝은 머리: 카드마다 짙은 올이 섞인다(흰 덩어리로 뭉개지지 않게) */ const lt = 0.75 * sm(0.06, 0.24, K.lum), b0 = K.base, gry = sm(0.1, 0.26, K.lum) * (1 - 0.6 * sm(0.08, 0.35, (Math.max(b0[0], b0[1], b0[2]) - Math.min(b0[0], b0[1], b0[2])) / Math.max(b0[0], b0[1], b0[2]))); for (const k in SIZE) g.setAttribute(k, new THREE.BufferAttribute(A[k], SIZE[k], k !== 'position' && k !== 'uv' && k !== 'skinIndex'));
    for (let i = 0; i < n; i++) { const rk = A.aH[i * 4 + 1] / 255, v0 = A.c[i * 4], v = (v0 < 1 ? mix(v0, Math.sqrt(v0), lt) : v0) * (1 - gry * (0.1 + 0.15 * rk * rk)), t = A.c[i * 4 + 1] * (K.two ? 1.6 : 0.8), s = A.c[i * 4 + 3], warm = ((A.aH[i * 4 + 1] / 255) - 0.5) * 0.05; for (let k = 0; k < 3; k++) { let x; if (s >= 1) x = (pal[Math.round(s) - 1] || K.hat)[k] * v; else { x = mix(K.base[k], K.tip[k], Math.min(1, t)) * v * (1 + warm * (k === 0 ? 1 : k === 2 ? -1 : 0)); if (s > 0) x = mix(x, K.skin[k] * SCALP[k], s); } o[i * 4 + k] = Math.min(255, Math.sqrt(Math.max(0, x)) * 255 + 0.5); } o[i * 4 + 3] = A.c[i * 4 + 2] * 255; }
    g.setAttribute('aC', new THREE.BufferAttribute(o, 4, true)); g.setIndex(new THREE.BufferAttribute(A.index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.6, 0), 0.6); return g;
  };
  H.zones = zones; H.zv = zv; H.sm = sm; H.mix = mix; H.cl = cl; H.rr = rr; H.rnd = rnd; H.C = C; H.BODY = BODY; H.pushOut = push; H.roots = roots;
})();
