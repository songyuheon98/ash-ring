/* 잿빛 고리 · env2 — 물·땅·폭풍이 같이 쓰는 바탕(water.js 바로 뒤에 불러온다)
   G.env.tex   : 코드로 만든 그림 두 장. wav(물결의 기울기 rg, 높이 b, 거품 그물 a), nse(구름결 r, 뭉게뭉게 g, 고운 결 b, 갈라진 금 a)
   G.env.map   : 섬 전체를 3 m 칸으로 잰 그림(높이, 물가까지의 거리(물 쪽 +), 길 가운데에서 옆으로 몇 m(왼쪽 -, 오른쪽 +), 길 가운데까지의 거리)
   G.env.flow  : 강이 흐르는 쪽과 빠르기(rg), 강·호수인 정도(b)
   G.env.GLSL  : 파도·모래를 적시는 물·안전 구역 고리를 그리는 셰이더 함수. 물과 땅이 같은 식을 써서 물가의 거품이 이어진다
   G.env.plume : 연기·김 덩이(그래픽 칩이 움직인다. 그리기 호출 한 번) */
(function () {
  'use strict';
  const G = window.G, C = G.cfg, SIZE = C.SIZE, SEG = C.SEG, N = SEG + 1, half = SIZE / 2, cell = SIZE / SEG, Q = !!G.isQuest;
  const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ss = (a, b, v) => G.smooth(sat((v - a) / (b - a)));
  const V4 = (x, y, z, w) => ({ value: new THREE.Vector4(x || 0, y || 0, z || 0, w || 0) });
  const U = { eMap: { value: null }, eFlow: { value: null }, eWav: { value: null }, eNse: { value: null },
    eO: V4(), eP: V4(),                                         // 물결 무늬 두 겹씩의 흐름(한 바퀴를 1로)
    eW: V4(),                                                   // 파도의 때(한 물결이 1), 흐르는 시간(초), 바다의 거칠기, 폭풍 속 정도
    eZ: V4(0, 0, 1e5, 0), eN: V4(0, 0, 1e5, 0),                 // 지금 안전 구역(가운데 x·z, 반지름, 세기), 다음 구역
    eCam: { value: new THREE.Vector3() },                       // 눈의 자리. three.js는 Lambert 재질에 cameraPosition을 넘기지 않아서(늘 0) 땅은 이 값을 쓴다
    eR: { value: [] }, eRn: { value: new THREE.Vector2() },                       // 물에 번지는 둥근 물결(자리 x·z, 지난 초, 세기), 비의 세기와 번지는 물결이 있는지
    eL: { value: new THREE.Color(1, 1, 1) }, eSun: { value: G.sunDir || new THREE.Vector3(0, 1, 0) }, eSk: { value: new THREE.Color(0.5, 0.6, 0.7) }, eFogC: { value: new THREE.Color() }, fogNear: { value: 90 }, fogFar: { value: 900 } };
  const NR = Q ? 4 : 10;
  for (let i = 0; i < NR; i++) U.eR.value.push(new THREE.Vector4(0, 0, 9, 0));
  const E = (G.env = { U: U, size: SIZE + cell, hq: !Q });

  /* ── 그림 두 장 ── 이어 붙여도 티 나지 않는다(256칸 주기) */
  const S = 256;
  function worley(n, seed) {                                    // 흩어 놓은 점까지의 거리(가장 가까운 것, 둘째): 거품 그물·뭉게구름·금에 쓴다
    const r = G.mulberry(seed), px = new Float32Array(n * n), py = new Float32Array(n * n), A = new Float32Array(S * S), B = new Float32Array(S * S);
    for (let i = 0; i < n * n; i++) { px[i] = 0.12 + 0.76 * r(); py[i] = 0.12 + 0.76 * r(); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const fx = (x * n) / S, fy = (y * n) / S, ix = fx | 0, iy = fy | 0;
      let a = 9, b = 9;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        const k = ((iy + j + n) % n) * n + ((ix + i + n) % n), dx = ix + i + px[k] - fx, dy = iy + j + py[k] - fy, d = dx * dx + dy * dy;
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      A[y * S + x] = Math.sqrt(a); B[y * S + x] = Math.sqrt(b);
    }
    return [A, B];
  }
  function vnoise(p, seed) {                                    // 주기 p칸의 값 잡음
    const r = G.mulberry(seed), a = new Float32Array(p * p), o = new Float32Array(S * S), T = new Float32Array(S), I = new Int16Array(S);
    for (let i = 0; i < a.length; i++) a[i] = r();
    for (let i = 0; i < S; i++) { const f = (i * p) / S; I[i] = f | 0; T[i] = G.smooth(f - I[i]); }
    for (let y = 0; y < S; y++) { const y0 = I[y] * p, y1 = ((I[y] + 1) % p) * p, v = T[y];
      for (let x = 0; x < S; x++) { const x0 = I[x], x1 = (x0 + 1) % p, u = T[x]; o[y * S + x] = (a[y0 + x0] * (1 - u) + a[y0 + x1] * u) * (1 - v) + (a[y1 + x0] * (1 - u) + a[y1 + x1] * u) * v; } }
    return o;
  }
  function tex(data, an) {
    const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true;
    return t;
  }
  function waveTex() {
    const H = new Float32Array(S * S), cs = new Float32Array(S), r = G.mulberry(4021), d = new Uint8Array(S * S * 4);
    for (let i = 0; i < S; i++) cs[i] = Math.cos((i / S) * 6.283185);
    /* 바람 쪽으로 몰린 크고 작은 물결 백여 개를 겹친다. 방향과 길이가 모두 달라 줄무늬가 생기지 않는다 */
    for (let i = 0; i < 104; i++) {
      const k = 2 * Math.pow(17, r()), a = (r() + r() + r() - 1.5) * 1.75, kx = Math.round(k * Math.cos(a)), kz = Math.round(k * Math.sin(a)), l = Math.hypot(kx, kz);
      if (!l) continue;
      const m = Math.pow(l, -1.28) * (0.4 + r()), ph = (r() * S) | 0;
      for (let y = 0; y < S; y++) for (let x = 0, q = kz * y + ph, o = y * S; x < S; x++, q += kx) H[o + x] += m * cs[q & 255];
    }
    let s2 = 0; for (let i = 0; i < H.length; i++) s2 += H[i] * H[i];
    s2 = Math.sqrt(s2 / H.length);
    for (let i = 0; i < H.length; i++) { const h = H[i] / s2; H[i] = h + 0.22 * (h * h - 1); }      // 마루는 뾰족하게, 골은 넓게
    let g2 = 0;
    const gx = new Float32Array(S * S), gz = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x; gx[i] = H[y * S + ((x + 1) & 255)] - H[y * S + ((x + 255) & 255)]; gz[i] = H[((y + 1) & 255) * S + x] - H[((y + 255) & 255) * S + x]; g2 += gx[i] * gx[i] + gz[i] * gz[i];
    }
    g2 = Math.sqrt(g2 / H.length);                              // 기울기의 평균 크기를 1로 맞춘다
    const w1 = worley(9, 71), w2 = worley(21, 72);
    for (let i = 0; i < S * S; i++) {
      const web = (b, a, k) => 1 - sat((b - a) * k), l = Math.max(web(w1[1][i], w1[0][i], 1.55), 0.8 * web(w2[1][i], w2[0][i], 1.35));
      d[i * 4] = 255 * sat(0.5 + (gx[i] / g2) * 0.15625); d[i * 4 + 1] = 255 * sat(0.5 + (gz[i] / g2) * 0.15625);
      d[i * 4 + 2] = 255 * sat(0.5 + H[i] / 7); d[i * 4 + 3] = 255 * l;
    }
    return tex(d, Q ? 2 : 8);
  }
  function noiseTex() {
    const d = new Uint8Array(S * S * 4), a = [vnoise(4, 11), vnoise(8, 12), vnoise(16, 13), vnoise(32, 14), vnoise(64, 15)], w = [worley(5, 21), worley(11, 22), worley(23, 23)], c = worley(7, 31);
    for (let i = 0; i < S * S; i++) {
      d[i * 4] = 255 * sat(0.5 + 1.25 * (a[0][i] * 0.4 + a[1][i] * 0.28 + a[2][i] * 0.18 + a[3][i] * 0.09 + a[4][i] * 0.05 - 0.5));
      d[i * 4 + 1] = 255 * sat(1.12 - (w[0][0][i] * 0.62 + w[1][0][i] * 0.36 + w[2][0][i] * 0.2));
      d[i * 4 + 2] = 255 * sat(0.5 + 1.35 * (a[2][i] * 0.3 + a[3][i] * 0.35 + a[4][i] * 0.35 - 0.5));
      d[i * 4 + 3] = 255 * sat((c[1][i] - c[0][i]) * 1.5 + (a[4][i] - 0.5) * 0.08);
    }
    return tex(d, Q ? 1 : 4);
  }

  /* ── 섬 지도 ── */
  /* 물가까지의 거리(칸): 물과 뭍이 바뀌는 자리를 높이로 정확히 잡은 뒤, 네 방향으로 한 번씩 훑어 퍼뜨린다 */
  function shoreDist() {
    const h = G.hgrid, D = new Float32Array(N * N).fill(1e4), F = new Uint8Array(N * N);
    for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
      const i = z * N + x, a = h[i], w = a < 0;
      let tx = 9, tz = 9;
      if (h[i - 1] < 0 !== w) tx = Math.min(tx, a / (a - h[i - 1])); if (h[i + 1] < 0 !== w) tx = Math.min(tx, a / (a - h[i + 1]));
      if (h[i - N] < 0 !== w) tz = Math.min(tz, a / (a - h[i - N])); if (h[i + N] < 0 !== w) tz = Math.min(tz, a / (a - h[i + N]));
      if (tx > 1 && tz > 1) continue;
      F[i] = 1; D[i] = tx > 1 ? tz : tz > 1 ? tx : (tx * tz) / Math.sqrt(tx * tx + tz * tz + 1e-9);
    }
    const relax = (i) => {
      if (F[i]) return;
      const a = Math.min(D[i - 1], D[i + 1]), b = Math.min(D[i - N], D[i + N]), q = Math.abs(a - b);
      if (a > 34 && b > 34) return;
      const v = q >= 1 ? Math.min(a, b) + 1 : (a + b + Math.sqrt(2 - q * q)) / 2;
      if (v < D[i]) D[i] = v;
    };
    for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) relax(z * N + x);
    for (let z = 1; z < N - 1; z++) for (let x = N - 2; x > 0; x--) relax(z * N + x);
    for (let z = N - 2; z > 0; z--) for (let x = N - 2; x > 0; x--) relax(z * N + x);
    for (let z = N - 2; z > 0; z--) for (let x = 1; x < N - 1; x++) relax(z * N + x);
    return D;
  }
  /* 길 가운데에서 옆으로 떨어진 거리: 바퀴 자국을 길과 나란히 새기는 데 쓴다 */
  function pathLat() {
    const L = new Float32Array(N * N).fill(12), A = new Float32Array(N * N).fill(12), R = 11;
    for (const p of G.PATHS || []) for (let i = 1; i < p.length; i++) {
      const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
      const x0 = Math.max(0, Math.ceil((Math.min(ax, ax + dx) - R + half) / cell)), x1 = Math.min(SEG, Math.floor((Math.max(ax, ax + dx) + R + half) / cell));
      const z0 = Math.max(0, Math.ceil((Math.min(az, az + dz) - R + half) / cell)), z1 = Math.min(SEG, Math.floor((Math.max(az, az + dz) + R + half) / cell));
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const px = -half + x * cell - ax, pz = -half + z * cell - az, t = G.clamp(px * ux + pz * uz, 0, l), ex = px - ux * t, ez = pz - uz * t, d = Math.sqrt(ex * ex + ez * ez), k = z * N + x;
        if (d < A[k]) { A[k] = d; L[k] = px * uz - pz * ux < 0 ? -d : d; }
      }
    }
    return [L, A];
  }
  function mapTex(D, P) {
    const h = G.hgrid, d = new Uint16Array(N * N * 4), f = THREE.DataUtils.toHalfFloat, far = f(12), deep = f(-7), w9 = f(90);
    for (let i = 0; i < N * N; i++) {
      const s = Math.min(90, D[i] * cell), wet = h[i] < 0;
      d[i * 4] = h[i] === -7 ? deep : f(h[i]); d[i * 4 + 1] = wet && s >= 90 ? w9 : f(wet ? s : -s);
      d[i * 4 + 2] = P[1][i] === 12 ? far : f(P[0][i]); d[i * 4 + 3] = P[1][i] === 12 ? far : f(P[1][i]);
    }
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
    t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  }
  /* 강: 바다까지 물길로 몇 m인지 재고, 그 값이 줄어드는 쪽이 흐르는 쪽이다. 넓은 데(호수·하구)는 느리다. 6 m 칸 */
  const M = SEG / 2 + 1, fc = cell * 2;
  function flowTex(D) {
    const h = G.hgrid, inl = new Uint8Array(M * M), g = new Float32Array(M * M).fill(1e9), q = [], data = new Uint8Array(M * M * 4), hh = (x, z) => h[z * 2 * N + x * 2];
    let list = [];
    for (let z = 1; z < M - 1; z++) for (let x = 1; x < M - 1; x++) if (hh(x, z) < 0 && D[z * 2 * N + x * 2] < 99 && G.riverD(-half + x * fc, -half + z * fc) < 3) { inl[z * M + x] = 1; list.push(z * M + x); }
    const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]];
    for (const i of list) for (const n of NB) { const j = i + n[0] + n[1] * M; if (!inl[j] && hh(j % M, (j / M) | 0) < 0) { g[i] = 0; q.push(i); break; } }
    for (let c = 0; c < q.length; c++) { const i = q[c]; for (const n of NB) { const j = i + n[0] + n[1] * M; if (inl[j] && g[j] > g[i] + n[2] * fc + 0.01) { g[j] = g[i] + n[2] * fc; q.push(j); } } }
    let fx = new Float32Array(M * M), fz = new Float32Array(M * M), k = new Float32Array(M * M);
    for (const i of list) {
      if (g[i] > 1e8) { k[i] = 1; continue; }                   // 바다와 이어지지 않은 웅덩이: 고여 있다
      let x = 0, z = 0, w = 0;
      for (const n of NB) { const j = i + n[0] + n[1] * M; if (inl[j]) { const e = (g[i] - g[j]) / n[2]; x += n[0] * e; z += n[1] * e; } }
      for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const j = (((i / M) | 0) + b) * 2 * N + ((i % M) + a) * 2; if (h[j] < 0) w = Math.max(w, D[j] * cell); }
      const l = Math.hypot(x, z) || 1, v = 1 - ss(17, 40, w);
      fx[i] = (x / l) * v; fz[i] = (z / l) * v; k[i] = ss(0, 110, g[i]);
    }
    for (let pass = 0; pass < 5; pass++) {                      // 고르게 섞고, 뭍 쪽으로도 조금 번지게 한다(물가에서 끊기지 않게)
      const a = fx.slice(), b = fz.slice(), c = k.slice(), grow = [];
      for (const i of list) { let x = 0, z = 0, m = 0, w = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const j = i + u + v * M; if (inl[j]) { x += fx[j]; z += fz[j]; m += k[j]; w++; } else if (hh(j % M, (j / M) | 0) >= 0) grow.push(j); } a[i] = x / w; b[i] = z / w; c[i] = m / w; }
      for (const j of grow) { if (inl[j]) continue; let x = 0, z = 0, m = 0, w = 0; for (const n of NB) { const i = j + n[0] + n[1] * M; if (inl[i]) { x += fx[i]; z += fz[i]; m += k[i]; w++; } } a[j] = x / w; b[j] = z / w; c[j] = m / w; }
      for (const j of grow) if (!inl[j]) { inl[j] = 2; list.push(j); }
      fx = a; fz = b; k = c;
    }
    for (let i = 0; i < M * M; i++) { data[i * 4] = 127.5 + 127.5 * fx[i]; data[i * 4 + 1] = 127.5 + 127.5 * fz[i]; data[i * 4 + 2] = 255 * sat(k[i]); data[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(data, M, M, THREE.RGBAFormat);
    t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  }

  /* 땅과 물이 만들어지기 전에 한 번(terrain.js의 initWorld가 부른다) */
  E.build = function () {
    if (E.tex) return;
    const t0 = performance.now();
    E.tex = { wav: waveTex(), nse: noiseTex() };
    const t1 = performance.now(), D = shoreDist(), t2 = performance.now(), PL = pathLat(), t3 = performance.now();
    E.map = mapTex(D, PL); const t4 = performance.now(); E.flow = flowTex(D);
    U.eMap.value = E.map; U.eFlow.value = E.flow; U.eWav.value = E.tex.wav; U.eNse.value = E.tex.nse;
    E.ms = [t1 - t0, t2 - t1, t3 - t2, t4 - t3, performance.now() - t4].map(Math.round);      // 무늬, 물가 거리, 길, 지도, 강(ms)
  };

  /* ── 높은 하늘의 안개 ── 비행선이나 낙하산에서 내려다볼 때는 안개가 땅을 다 덮지 않는다: 먼 바닷가·산줄기·숲이 옅게 남아 어디로 뛰어내릴지 보인다.
     render.js의 안개 식을 여기서 한 번 고쳐 땅·건물·나무·물이 모두 똑같이 옅어지게 한다(재질은 첫 그림 때 만들어지므로 이때 바꾸면 모두에 듣는다) */
  const clearAir = (s) => s.replace('return smoothstep(fogNear, fogFar, length(v) * a * fxA.w);',
    'float fd = length(v); return smoothstep(fogNear, fogFar, fd * a * fxA.w) * (1.0 - 0.3 * smoothstep(50.0, 170.0, cy) * (1.0 - smoothstep(1500.0, 3400.0, fd)) * smoothstep(150.0, 350.0, fogFar));');
  THREE.ShaderChunk.fog_pars_fragment = clearAir(THREE.ShaderChunk.fog_pars_fragment);

  /* ── 셰이더에서 같이 쓰는 함수 ── */
  E.GLSL = [
    'uniform sampler2D eMap, eFlow, eWav, eNse; uniform vec4 eO, eP, eW, eZ, eN; uniform vec3 eL;',
    /* 밀려오는 파도(물 쪽). s 물가까지 m, l 거품 그물 → x 거품, y 부서지기 직전의 앞면, z 모래톱을 오르내리는 물의 거품 */
    'float envRun(float age, float a) { return (0.35 + 2.7 * a) * (age < 0.26 ? sin(age * 6.04) : 1.0 - smoothstep(0.26, 0.95, age)); }',
    'vec3 envSurf(float s, vec2 p, float l) {',
    '  float n = texture2D(eNse, p * 0.0043).r - 0.5, w = eW.x + n * 2.4, ph = s / 10.5 + w + 0.16, f = fract(ph), id = floor(ph);',
    '  float a = smoothstep(0.34, 0.62, texture2D(eNse, p * 0.0121 + vec2(id * 0.371, id * 0.173)).r), e = smoothstep(24.0, 7.0, s) * a, q = max(f - 0.16, 0.0) / 0.84;',
    '  float th = mix(0.16, 0.98, pow(q, 0.42)), fo = smoothstep(0.16, 0.175, f) * smoothstep(th, th + 0.3, l + 0.1) * (1.0 - smoothstep(0.2, 0.72, q)) * e;',
    '  float g = fract(w), id0 = floor(w), a0 = smoothstep(0.34, 0.62, texture2D(eNse, p * 0.0121 + vec2(id0 * 0.371, id0 * 0.173)).r);',
    '  float t2 = 0.44 + g * 0.9; return vec3(fo, smoothstep(0.0, 0.14, f) * step(f, 0.17) * e, smoothstep(t2, t2 + 0.32, l) * smoothstep(3.6 - g * 1.6, 0.0, s) * (1.0 - g)); }',
    /* 모래를 적시는 물(뭍 쪽). d 물가에서 뭍으로 m → x 얇게 덮인 물, y 그 끝의 거품, z 젖은 모래 */
    'vec3 envWash(float d, vec2 p, float l) {',
    '  float n = texture2D(eNse, p * 0.0043).r - 0.5, w = eW.x + n * 2.4, g = fract(w), id = floor(w);',
    '  float a = smoothstep(0.34, 0.62, texture2D(eNse, p * 0.0121 + vec2(id * 0.371, id * 0.173)).r), r = envRun(g, a) + (texture2D(eNse, p * 0.09).b - 0.5) * 0.7 * (0.4 + a), x = d - r;',
    '  float film = 1.0 - smoothstep(-0.25, 0.0, x), ed = exp(-x * x * 60.0) * (1.0 - g * 0.75) + film * smoothstep(0.44 + g * 0.9, 0.76 + g * 0.9, l) * (1.0 - g);',
    '  return vec3(film, clamp(ed, 0.0, 1.0) * smoothstep(-0.6, 0.0, d), 1.0 - smoothstep(1.1, 3.9, d + n * 2.2)); }',
    /* 안전 구역: 지금 가장자리는 잔잔히 빛나는 줄, 그 밖은 재빛으로 물든 땅, 다음 구역은 지도처럼 끊긴 줄(하늘에서 잘 보이고 땅에서는 옅다)
       → rgb 줄의 빛, a 폭풍에 덮인 정도 */
    'vec4 envRing(vec2 p, float dist) {',
    '  vec4 o = vec4(0.0); float w = 0.22 + dist * 0.0017, up = smoothstep(18.0, 170.0, cameraPosition.y);',
    '  if (eZ.w > 0.0) { float e = length(p - eZ.xy) - eZ.z; o.a = smoothstep(-1.0, 26.0, e) * eZ.w; o.rgb += vec3(1.0, 0.86, 0.66) * (1.0 - smoothstep(w, w * 1.9, abs(e))) * eZ.w * mix(0.5, 0.8, up); }',
    '  if (eN.w > 0.0) { vec2 q = p - eN.xy; float e = abs(length(q) - eN.z); w *= mix(0.8, 1.25, up);',
    '    if (e < w * 2.0) { float n = max(8.0, floor(eN.z * 6.2832 / 22.0)), k = abs(fract(atan(q.y, q.x) / 6.2832 * n) - 0.5); o.rgb += vec3(0.62, 0.84, 1.0) * (1.0 - smoothstep(w, w * 1.8, e)) * smoothstep(0.33, 0.29, k) * eN.w * mix(0.16, 0.8, up); } }',
    '  o.rgb *= clamp(dot(eL, vec3(0.34)), 0.2, 1.0); return o; }'
  ].join('\n');

  /* 물낯에만 쓰는 함수: 사람·차·총알이 일으킨 둥근 물결(xy 기울기, z 거품)과 빗방울 자국 */
  E.RIPPLE = [
    'uniform vec4 eR[' + NR + ']; uniform vec2 eRn;',
    'vec3 envRip(vec2 p) { vec3 o = vec3(0.0); for (int i = 0; i < ' + NR + '; i++) { vec4 q = eR[i]; if (q.w <= 0.0) continue; vec2 e = p - q.xy; float r = length(e), R0 = 0.25 + q.z * 1.55, x = r - R0; if (x > 0.9 || x < -1.8) continue;',
    '  float g = q.w * (1.0 - q.z / 2.6) * exp(-x * x * (x > 0.0 ? 7.0 : 1.7)); o += vec3(e / (r + 0.05) * cos(x * 7.5) * g * 0.42, g * smoothstep(0.35, 0.0, abs(x)) * exp(-q.z * 1.6)); } return o; }',
    'vec2 envDrop(vec2 p, float t) { vec2 g = floor(p), f = p - g - 0.5; vec3 h = fract(vec3(dot(g, vec2(0.4827, 0.92736)), dot(g, vec2(0.61803, 0.2939)), dot(g, vec2(0.3571, 0.7713)))); h = fract((h + 0.2) * (h.zxy * 6.03 + 1.0) * 152.87);',
    '  float a = fract(t * (0.8 + 0.5 * h.x) + h.y), x; vec2 e = f - (h.xz - 0.5) * 0.4; float r = length(e); x = (r - a * 0.42) * 40.0; return abs(x) < 3.1416 ? e / (r + 0.01) * sin(x) * (1.0 - a) * (1.0 - a) : vec2(0.0); }'
  ].join('\n');

  /* 안개: render.js가 높이를 아는 안개(G.fogGLSL)를 내놓으면 그것을, 아니면 거리만 보는 안개를 쓴다. envFog(눈에서 물체까지) → 안개 색, 짙기 */
  E.fog = function () {
    if (G.fogGLSL) G.fogGLSL = clearAir(G.fogGLSL);
    if (G.fogGLSL && G.fxU) return G.fogGLSL + '\nvec4 envFog(vec3 v) { float k = fxFogK(v, cameraPosition.y); return vec4(fxFogC(v, k), k); }\nvec4 envFogMin(vec3 v, float m) { float k = max(fxFogK(v, cameraPosition.y), m); return vec4(fxFogC(v, k), k); }';
    return 'uniform float fogNear, fogFar; uniform vec3 eFogC;\nvec4 envFog(vec3 v) { return vec4(eFogC, smoothstep(fogNear, fogFar, length(v))); }\nvec4 envFogMin(vec3 v, float m) { return vec4(eFogC, max(smoothstep(fogNear, fogFar, length(v)), m)); }';
  };
  /* ShaderMaterial에 줄 값 묶음: 같이 쓰는 값(안개·색 보정·시간)은 복사하지 않고 그대로 건다 */
  E.uni = function (o) {
    const K = G.sky && G.sky.material.uniforms, r = Object.assign({}, U);
    if (G.fxU) for (const k of ['fxA', 'fxB', 'fxC', 'fxD', 'fogNear', 'fogFar']) if (G.fxU[k]) r[k] = G.fxU[k];
    if (K) for (const k of ['fxS', 'fxH']) if (K[k]) r[k] = K[k];
    return Object.assign(r, o);
  };

  /* ── 연기와 김 ── 덩이마다 태어난 자리·빠르기·수명만 넘기면 그래픽 칩이 움직이고 키운다. 켜져 있는 것이 없으면 그리지 않는다 */
  const NP = Q ? 110 : 340, iA = new Float32Array(NP * 4), iB = new Float32Array(NP * 4), iC = new Float32Array(NP * 4), iD = new Float32Array(NP * 4);
  let pl = null, pg = null, pi = 0, clk = 0, last = 0, dirty = false, hemi = null, sun = null;
  const WIND = (E.wind = new THREE.Vector3(1.5, 0, 0.55));
  function initPlume() {
    for (let i = 0; i < NP; i++) { iA[i * 4 + 3] = -1e4; iB[i * 4 + 3] = 1; }
    pg = new THREE.InstancedBufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); pg.setIndex([0, 1, 2, 2, 1, 3]);
    const at = (n, a) => { const b = new THREE.InstancedBufferAttribute(a, 4); b.setUsage(THREE.DynamicDrawUsage); pg.setAttribute(n, b); };
    at('iA', iA); at('iB', iB); at('iC', iC); at('iD', iD); pg.instanceCount = NP;
    pl = new THREE.Mesh(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: E.uni({ pT: { value: 0 }, wind: { value: WIND }, sunDir: { value: G.sunDir } }),
      vertexShader: ['attribute vec4 iA, iB, iC, iD; uniform float pT; uniform vec3 wind; varying vec2 vU, vQ; varying vec4 vC, vF; varying float vG;', E.fog(),
        'void main() { float t = pT - iA.w, k = t / iB.w; if (k < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }',
        '  float dr = (1.0 - exp(-t * 0.55)) / 0.55, fall = min(iC.w, 0.0); vec3 w = iA.xyz + iB.xyz * dr + wind * t * t / (t + 5.0) * 0.8; w.y += fall * t * t * 0.5;',
        '  float sz = mix(iC.x, iC.y, 1.0 - (1.0 - k) * (1.0 - k)), a = fract(iA.w * 7.31 + iA.x) * 6.2832 + t * (fract(iA.w * 3.7) - 0.5) * 0.5, c = cos(a), s = sin(a);',
        '  vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vec2 q = vec2(position.x * c - position.y * s, position.x * s + position.y * c);',
        '  vec3 P = w + (X * position.x + Y * position.y) * sz; float ds = length(cameraPosition - w);',
        '  vU = q; vQ = q * 0.17 + vec2(fract(iA.w * 0.731), fract(iA.w * 1.917)) + vec2(t * 0.012, -t * 0.02); vG = max(iC.w, 0.0) * exp(-t * 2.6 - k * 2.0);',
        '  vC = vec4(iD.rgb, iC.z * smoothstep(0.0, 0.1, k) * pow(1.0 - k, 1.25) * smoothstep(sz * 0.35, sz * 1.1 + 0.8, ds)); vF = envFog(w - cameraPosition); vF.a = min(vF.a, mix(1.0, 0.66, step(11.9, iC.y)));',      // 큰 연기 기둥은 안개 너머로도 어렴풋이 보인다
        '  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); }'].join('\n'),
      fragmentShader: ['varying vec2 vU, vQ; varying vec4 vC, vF; varying float vG; uniform sampler2D eNse; uniform vec3 eL, sunDir;',
        'void main() { float r = dot(vU, vU); if (r > 1.0) discard; vec4 n = texture2D(eNse, vQ); float d = n.g * 0.75 + n.r * 0.35, a = vC.a * smoothstep(1.0, 0.1, r + (0.62 - d) * 1.1);',
        '  if (a < 0.005) discard; float l = 0.62 + 0.3 * vU.y * (1.0 - r) + 0.55 * (d - 0.5);',
        '  gl_FragColor = vec4(vC.rgb * eL * l + vec3(2.4, 0.42, 0.04) * vG * n.g * (1.2 - r), a);',
        '  #include <tonemapping_fragment>', '  #include <encodings_fragment>', '  gl_FragColor.rgb = mix(gl_FragColor.rgb, vF.rgb, vF.a); }'].join('\n') }));
    pl.frustumCulled = false; pl.renderOrder = 3; pl.visible = false; G.scene.add(pl);
    E.plumes = pl;
  }
  /* 자리, 빠르기(m/s), 수명(초), 처음 크기·끝 크기(반지름 m), 짙기, 색(선형), hot: 처음에 달아오른 빛(0~1), 음수면 아래로 떨어지는 빠르기 */
  E.plume = function (x, y, z, vx, vy, vz, life, s0, s1, a, r, g, b, hot) {
    if (!pl) return;
    const o = pi * 4; pi = (pi + 1) % NP;
    iA[o] = x; iA[o + 1] = y; iA[o + 2] = z; iA[o + 3] = clk; iB[o] = vx; iB[o + 1] = vy; iB[o + 2] = vz; iB[o + 3] = life;
    iC[o] = s0; iC[o + 1] = s1; iC[o + 2] = a; iC[o + 3] = hot || 0; iD[o] = r; iD[o + 1] = g; iD[o + 2] = b;
    dirty = true; last = Math.max(last, clk + life);
  };
  E.clearPlumes = function () { for (let i = 0; i < NP; i++) iA[i * 4 + 3] = -1e4; dirty = true; last = 0; };

  /* 화산: 분화구에서 오르는 큰 연기 기둥(멀리서도 섬의 중심이 어디인지 알려 준다)과 비탈의 김. 다른 파일이 G.steamVents에 자리를 넣으면 그곳에서도 김이 오른다.
     G.steamVents = [{ x, z, y?(없으면 땅), s?(세기 1) } 또는 [x, z, 세기]] */
  const vents = [], cam = new THREE.Vector3(), R = Math.random;
  let colT = 0;
  function initVents() {
    const V = G.VOLCANO, r = G.mulberry(515);
    for (let i = 0; i < 6; i++) { const a = r() * 6.283, d = (i < 3 ? 4 + r() * 6 : 17 + r() * 12) * V.s; vents.push({ x: V.x + Math.cos(a) * d, z: V.z + Math.sin(a) * d, s: i < 3 ? 1.1 : 0.7, t: r() }); }
    for (const q of G.steamVents || []) vents.push(Array.isArray(q) ? { x: q[0], z: q[1], s: q[2] || 1, t: r() } : { x: q.x, y: q.y, z: q.z, s: q.s || 1, t: r() });
    for (const v of vents) if (v.y === undefined) v.y = G.floorAt(v.x, v.z);
  }
  function steam(dt) {
    const V = G.VOLCANO, far = G.scene.fog.far, dv = Math.hypot(cam.x - V.x, cam.z - V.z);
    if ((colT -= dt) <= 0) {
      colT = Q ? 2.4 : 1.15;
      if (dv < far * 1.5) { const e = E.erupt || 0, y = Math.max(2, G.heightAt(V.x, V.z)); E.plume(V.x + (R() - 0.5) * 14, y + 4, V.z + (R() - 0.5) * 14, (R() - 0.5) * 1.5, 5.5 + 4 * e, (R() - 0.5) * 1.5, Q ? 15 : 17, 8, 34 + 16 * e, 0.34 + 0.4 * e, 0.42 - 0.26 * e, 0.4 - 0.26 * e, 0.4 - 0.27 * e, e * 0.5); }
    }
    for (const v of vents) {
      const dx = v.x - cam.x, dz = v.z - cam.z;
      if (dx * dx + dz * dz > 48400) continue;
      if ((v.t -= dt) > 0) continue;
      v.t = (Q ? 0.9 : 0.42) * (0.7 + R() * 0.6);
      E.plume(v.x + (R() - 0.5) * 0.7, v.y + 0.1, v.z + (R() - 0.5) * 0.7, (R() - 0.5) * 0.3, 1.9 + R() * 0.8, (R() - 0.5) * 0.3, 3.2 + R() * 1.6, 0.25, 1.5 + v.s * 1.1, 0.3 * v.s, 0.75, 0.77, 0.8, 0);
    }
  }

  /* 둥근 물결: 물속을 걷거나 헤엄치는 사람과 물에 든 차가 지나간 자리, 물에 떨어진 총알과 화산탄 */
  let ripI = 0, ripT = 0;
  E.ripple = function (x, z, s) { const v = U.eR.value[ripI]; ripI = (ripI + 1) % NR; v.set(x, z, 0, s); };
  const wake = (o, x, y, z, s) => {
    const dx = x - cam.x, dz = z - cam.z;
    if (dx * dx + dz * dz > 1600 || y > 0.15) return;
    const m = Math.abs(x - (o.ripX || 0)) + Math.abs(z - (o.ripZ || 0)); o.ripX = x; o.ripZ = z;
    if (m > 0.12 && G.heightAt(x, z) < -0.06) E.ripple(x, z, s * Math.min(1, 0.35 + m * 0.7));
  };
  function ripples(dt) {
    let on = 0;
    for (const v of U.eR.value) if (v.w > 0) { if ((v.z += dt) > 2.6) v.w = 0; else on = 1; }
    U.eRn.value.y = on; U.eRn.value.x = G.weather ? G.weather.rain || 0 : (G.SKIES[G.skyIdx] || {}).rain ? 1 : 0;
    if ((ripT -= dt) > 0 || G.state !== 'play') return;
    ripT = 0.3;
    const P = G.player;
    if (P.alive && !P.air) wake(P, P.hx, P.y, P.hz, 0.8);
    for (const b of G.bots) if (b.alive && !b.hide && !b.air) wake(b, b.x, b.y, b.z, 0.8);
    if (!G.solo && G.others) for (const o of G.others) if (o.alive && o.seen) wake(o, o.x, o.y || 0, o.z, 0.8);
    if (G.vehicles) for (const v of G.vehicles) wake(v, v.x, v.y || 0, v.z, 1.3);
  }

  /* 프레임마다(water.js가 부른다) */
  E.tick = function (now) {
    const dt = Math.min(0.1, Math.max(0, now - (E.now0 || now))); E.now0 = now;
    clk += dt;
    /* 물결 무늬 네 겹이 흘러가는 거리(무늬 한 장을 1로). 두 배 정밀도로 재서 넘기므로 오래 켜 둬도 떨리지 않는다 */
    U.eO.value.set((now * 0.115) % 1, (now * 0.034) % 1, (now * -0.031) % 1, (now * 0.052) % 1);
    U.eP.value.set((now * 0.017) % 1, (now * -0.0125) % 1, (now * -0.0031) % 1, (now * 0.0042) % 1);
    U.eW.value.x = (now / 6.6) % 64; U.eW.value.y = now % 600;
    const S = G.SKIES[G.skyIdx], want = (S && S.rain ? 1.35 : S && (S.drizzle || S.cover > 0.25) ? 1.12 : 0.9) + 0.35 * (G.stormK || 0) + (G.weather ? 0.22 * (G.weather.wind || 0) : 0);
    U.eW.value.z += (want - U.eW.value.z) * (U.eW.value.z ? Math.min(1, dt) : 1); U.eW.value.w = G.stormV || 0;
    /* 새 render.js가 없으면 기본 재질의 안개는 색을 한 번 더 밝힌다: 물과 벽도 똑같이 맞춰야 땅과 바다의 안개가 이어진다 */
    const fog = G.scene.fog; U.eFogC.value.copy(fog.color); if (!G.fxU) U.eFogC.value.convertLinearToSRGB(); U.fogNear.value = fog.near; U.fogFar.value = fog.far;
    if (G.sky) { const K = G.sky.material.uniforms; U.eSk.value.copy(K.horizon.value).lerp(K.zenith.value, 0.3).lerp(U.eFogC.value, 0.7 * U.eW.value.w); }      // 젖은 모래에 비치는 하늘빛
    /* 먼지와 연기가 받는 빛: 하늘빛과 햇빛을 어림한 것 */
    if (!sun) G.scene.traverse((o) => { if (o.isDirectionalLight && !sun) sun = o; if (o.isHemisphereLight && !hemi) hemi = o; });
    if (sun && hemi) { const L = U.eL.value, a = hemi.color, b = sun.color, i = hemi.intensity * 0.95, j = sun.intensity * 0.32; L.setRGB(a.r * i + b.r * j, a.g * i + b.g * j, a.b * i + b.b * j); }
    G.camera.getWorldPosition(cam); U.eCam.value.copy(cam); ripples(dt);
    if (!pl) return;
    if (G.state !== 'title') steam(dt);
    if (dirty) { dirty = false; const a = pg.attributes; a.iA.needsUpdate = a.iB.needsUpdate = a.iC.needsUpdate = a.iD.needsUpdate = true; }
    pl.material.uniforms.pT.value = clk; pl.visible = clk < last;
  };
  G.on('init', () => {
    initPlume(); initVents();
    if (G.splash) { const s0 = G.splash; G.splash = function (x, z, k) { s0(x, z, k); if (Math.abs(x - cam.x) + Math.abs(z - cam.z) < 60) E.ripple(x, z, 1); }; }
  });
  G.on('match', () => { E.erupt = 0; });
})();
