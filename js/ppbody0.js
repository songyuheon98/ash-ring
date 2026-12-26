/* 잿빛 고리 · ppbody0 — "재단사": 사람의 몸과 옷을 치수표에서 바로 짓는 도구
   차례: 치수표(단면) → 부피 함수(거리장: 겨드랑이와 가랑이가 한 장으로 이어진다) → 본(그물의 짜임) → 부피에 붙이고 고르기 → 주름만큼 들기 → 뼈 무게
   좌표는 뿌리 틀의 바탕 자세(m). 높이 y는 엉덩이 관절(HIP)에서 잰다(부피 함수 안에서만). 왼쪽(+x)만 재고 오른쪽은 뒤집는다 */
(function () {
  'use strict';
  const G = window.G, RG = G.RIG, B = RG.B, PP = G.PP, H0 = RG.BUILD[0].HIP;
  const st = (a, b, x) => { const t = (x - a) / (b - a); return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, cl = (x, a, b) => (x < a ? a : x > b ? b : x);
  const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h <= 0 ? Math.min(a, b) : Math.min(a, b) - (h * h) / (4 * k); };

  /* ───── 치수표 ───── 줄 [키, 값…]을 단조 3차 곡선으로 이어 촘촘한 표로 펴 둔다 */
  const TN = 160;
  function table(rows) {
    const n = rows.length, m = rows[0].length - 1, k0 = rows[0][0], k1 = rows[n - 1][0], T = new Float64Array((TN + 2) * m);
    for (let c = 0; c < m; c++) {
      const d = [], t = []; for (let i = 0; i < n - 1; i++) d.push((rows[i + 1][c + 1] - rows[i][c + 1]) / (rows[i + 1][0] - rows[i][0]));
      for (let i = 0; i < n; i++) t.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
      let i = 0; for (let q = 0; q <= TN; q++) { const x = k0 + ((k1 - k0) * q) / TN; while (i < n - 2 && x > rows[i + 1][0]) i++; const h = rows[i + 1][0] - rows[i][0], u = (x - rows[i][0]) / h, u2 = u * u, u3 = u2 * u; T[q * m + c] = rows[i][c + 1] * (2 * u3 - 3 * u2 + 1) + t[i] * h * (u3 - 2 * u2 + u) + rows[i + 1][c + 1] * (3 * u2 - 2 * u3) + t[i + 1] * h * (u3 - u2); }
      T[(TN + 1) * m + c] = T[TN * m + c];
    }
    return { k0: k0, k1: k1, m: m, T: T, f: TN / (k1 - k0) };
  }
  const at = (t, k, c) => { let x = (k - t.k0) * t.f; x = x < 0 ? 0 : x > TN ? TN : x; const i = x | 0, u = x - i, o = i * t.m + c; return t.T[o] * (1 - u) + t.T[o + t.m] * u; };

  /* ───── 몸의 치수 ─────
     몸통 줄: [높이, 반너비, 앞 깊이, 뒤 깊이, 앞 모서리, 뒤 모서리]  (모서리: 2 타원, 클수록 네모)
     팔 줄: [어깨 관절에서의 거리, 바깥, 안쪽, 앞(이두), 뒤(삼두), 가운데가 밀린 만큼(바깥, 앞)]   팔꿈치 0.298, 손목 0.56. 손목은 앞뒤가 넓다(손등이 바깥을 본다)
     다리 줄: [높이, 바깥, 안쪽, 앞, 뒤, 가운데 x에서 밀린 만큼, z] */
  const TRUNK = [[
    [-0.10, 0.172, 0.082, 0.118, 2.2, 2.3], [-0.05, 0.183, 0.092, 0.138, 2.2, 2.4], [0, 0.184, 0.096, 0.136, 2.2, 2.4], [0.05, 0.174, 0.098, 0.116, 2.2, 2.4], [0.10, 0.156, 0.097, 0.093, 2.3, 2.5], [0.15, 0.139, 0.093, 0.078, 2.3, 2.6], [0.20, 0.131, 0.091, 0.073, 2.3, 2.6], [0.25, 0.133, 0.095, 0.078, 2.3, 2.6],
    [0.30, 0.140, 0.104, 0.087, 2.3, 2.6], [0.35, 0.147, 0.112, 0.096, 2.4, 2.6], [0.40, 0.148, 0.108, 0.103, 2.4, 2.6], [0.44, 0.142, 0.094, 0.104, 2.3, 2.5], [0.48, 0.122, 0.072, 0.096, 2.2, 2.3], [0.51, 0.092, 0.053, 0.086, 2.1, 2.1], [0.55, 0.058, 0.047, 0.070, 2, 2], [0.585, 0.049, 0.046, 0.055, 2, 2], [0.65, 0.047, 0.046, 0.054, 2, 2]
  ], [
    [-0.10, 0.165, 0.086, 0.114, 2.3, 2.3], [-0.05, 0.173, 0.096, 0.130, 2.3, 2.4], [0, 0.174, 0.100, 0.127, 2.3, 2.4], [0.05, 0.168, 0.102, 0.111, 2.4, 2.4], [0.10, 0.157, 0.102, 0.092, 2.4, 2.5], [0.15, 0.148, 0.101, 0.081, 2.4, 2.6], [0.20, 0.146, 0.103, 0.078, 2.4, 2.6], [0.25, 0.151, 0.109, 0.085, 2.4, 2.6],
    [0.30, 0.160, 0.116, 0.096, 2.4, 2.6], [0.35, 0.168, 0.122, 0.107, 2.5, 2.7], [0.40, 0.170, 0.122, 0.114, 2.6, 2.7], [0.44, 0.163, 0.108, 0.116, 2.5, 2.6], [0.48, 0.140, 0.083, 0.106, 2.3, 2.4], [0.51, 0.106, 0.061, 0.096, 2.1, 2.2], [0.55, 0.068, 0.055, 0.079, 2, 2], [0.585, 0.058, 0.053, 0.063, 2, 2], [0.65, 0.056, 0.053, 0.061, 2, 2]
  ]];
  /* 표면의 불룩·오목: [높이, 각(도, 0 앞 180 뒤), 높이 폭, 각 폭, 높이(m)] 좌우로 같이 */
  const BUMP = [[[0.345, 30, 0.04, 22, 0.017], [0.30, 28, 0.03, 26, 0.004], [0.41, 145, 0.055, 17, 0.006], [0.22, 180, 0.13, 9, -0.007], [-0.045, 145, 0.055, 24, 0.018], [-0.03, 180, 0.05, 8, -0.01]],
    [[0.385, 34, 0.04, 20, 0.009], [0.36, 0, 0.08, 9, -0.004], [0.41, 145, 0.055, 17, 0.008], [0.22, 180, 0.15, 9, -0.008], [-0.045, 145, 0.055, 24, 0.014], [-0.03, 180, 0.05, 8, -0.01]]];
  const ARMS = [[
    [-0.05, 0.004, 0.038, 0.034, 0.036, 0, 0], [0, 0.025, 0.046, 0.044, 0.047, 0.001, 0], [0.05, 0.041, 0.044, 0.045, 0.048, 0.001, 0], [0.10, 0.043, 0.040, 0.043, 0.046, 0, 0], [0.16, 0.039, 0.037, 0.042, 0.045, 0, 0], [0.22, 0.037, 0.036, 0.038, 0.040, 0, 0], [0.27, 0.037, 0.038, 0.034, 0.037, 0, 0], [0.298, 0.037, 0.040, 0.032, 0.038, 0, 0],
    [0.33, 0.040, 0.037, 0.035, 0.036, 0, 0], [0.36, 0.041, 0.036, 0.036, 0.035, 0, 0.002], [0.40, 0.037, 0.033, 0.034, 0.033, 0, 0.001], [0.45, 0.030, 0.027, 0.029, 0.028, 0, 0], [0.50, 0.024, 0.022, 0.026, 0.025, 0, 0], [0.54, 0.019, 0.018, 0.026, 0.025, 0, 0], [0.57, 0.019, 0.018, 0.027, 0.026, 0, 0]
  ], [
    [-0.05, 0.004, 0.042, 0.040, 0.042, 0, 0], [0, 0.029, 0.050, 0.050, 0.052, 0.002, 0], [0.05, 0.048, 0.049, 0.053, 0.055, 0.002, 0], [0.10, 0.051, 0.045, 0.051, 0.053, 0.001, 0], [0.16, 0.045, 0.042, 0.050, 0.052, 0, 0], [0.22, 0.043, 0.041, 0.046, 0.046, 0, 0], [0.27, 0.042, 0.043, 0.039, 0.043, 0, 0], [0.298, 0.042, 0.045, 0.037, 0.044, 0, 0],
    [0.33, 0.047, 0.042, 0.041, 0.041, 0, 0], [0.36, 0.049, 0.041, 0.043, 0.040, 0, 0.003], [0.40, 0.045, 0.038, 0.041, 0.038, 0, 0.002], [0.45, 0.036, 0.031, 0.035, 0.032, 0, 0], [0.50, 0.028, 0.025, 0.030, 0.028, 0, 0], [0.54, 0.022, 0.021, 0.0295, 0.028, 0, 0], [0.57, 0.022, 0.021, 0.0305, 0.029, 0, 0]
  ]];
  const LEGS = [[
    [-0.87, 0.034, 0.035, 0.036, 0.044, 0, -0.002], [-0.84, 0.031, 0.032, 0.034, 0.041, 0, -0.004], [-0.77, 0.032, 0.033, 0.034, 0.041, 0, -0.005], [-0.70, 0.040, 0.041, 0.036, 0.050, 0.001, -0.008], [-0.63, 0.049, 0.050, 0.042, 0.062, 0.002, -0.009], [-0.57, 0.053, 0.055, 0.046, 0.066, 0.002, -0.008], [-0.52, 0.052, 0.053, 0.049, 0.060, 0.001, -0.005], [-0.47, 0.051, 0.053, 0.054, 0.051, 0, 0],
    [-0.435, 0.053, 0.055, 0.060, 0.050, 0, 0.002], [-0.40, 0.055, 0.056, 0.058, 0.054, 0, 0.003], [-0.36, 0.061, 0.058, 0.063, 0.060, 0, 0.004], [-0.28, 0.074, 0.067, 0.075, 0.071, 0, 0.004], [-0.20, 0.084, 0.075, 0.084, 0.081, 0, 0.003], [-0.12, 0.091, 0.082, 0.087, 0.091, 0, 0], [-0.06, 0.093, 0.086, 0.084, 0.096, 0, -0.004], [0.02, 0.088, 0.086, 0.078, 0.090, 0, -0.006]
  ], [
    [-0.87, 0.036, 0.037, 0.038, 0.046, 0, -0.002], [-0.84, 0.034, 0.035, 0.036, 0.043, 0, -0.004], [-0.77, 0.036, 0.037, 0.037, 0.044, 0, -0.005], [-0.70, 0.045, 0.046, 0.040, 0.054, 0.001, -0.008], [-0.63, 0.054, 0.055, 0.045, 0.067, 0.002, -0.009], [-0.57, 0.058, 0.060, 0.049, 0.071, 0.002, -0.008], [-0.52, 0.057, 0.058, 0.052, 0.065, 0.001, -0.005], [-0.47, 0.055, 0.056, 0.058, 0.055, 0, 0],
    [-0.435, 0.057, 0.058, 0.064, 0.053, 0, 0.002], [-0.40, 0.059, 0.058, 0.062, 0.057, 0, 0.003], [-0.36, 0.064, 0.060, 0.067, 0.063, 0, 0.004], [-0.28, 0.074, 0.067, 0.079, 0.073, 0, 0.004], [-0.20, 0.082, 0.074, 0.087, 0.081, 0, 0.003], [-0.12, 0.087, 0.080, 0.090, 0.089, 0, 0], [-0.06, 0.089, 0.084, 0.088, 0.093, 0, -0.004], [0.02, 0.085, 0.084, 0.082, 0.088, 0, -0.006]
  ]];
  /* 어깨 위(등세모근에서 어깨뼈 끝까지): [x, 높이, z, 반지름] 둘 */
  const YOKE = [[[0.028, 0.514, -0.018, 0.042], [0.146, 0.476, -0.008, 0.030]], [[0.030, 0.514, -0.020, 0.047], [0.164, 0.476, -0.010, 0.033]]];

  /* ───── 부피 함수 ───── V = { sex, trunk, bump, arm, leg, yoke, ease…, sd(x, y, z) }  y는 HIP에서 잰 높이 */
  const pw = Math.pow, ab = Math.abs, SN = Math.sin(RG.ARM), CS = Math.cos(RG.ARM), SE = Math.sin(RG.ELB), CE = Math.cos(RG.ELB), AL1 = 0.298, AL2 = 0.262, SHO = 0.485, SHZ = -0.005;
  function trunkR(V, y, s, c) {
    const t = V.trunk, W = at(t, y, 0), D = at(t, y, c >= 0 ? 1 : 2), n = at(t, y, c >= 0 ? 3 : 4); let r = pw(pw(ab(s) / W, n) + pw(ab(c) / D, n), -1 / n);
    if (V.bump) { const a = (Math.atan2(ab(s), c) * 180) / Math.PI; for (const b of V.bump) { const p = (y - b[0]) / b[2], q = (a - b[1]) / b[3]; if (p > -3 && p < 3 && q > -3 && q < 3) r += b[4] * Math.exp(-0.5 * (p * p + q * q)); } }
    return r;
  }
  const quad = (o, i, f, b, n, x, z) => { const l = Math.hypot(x, z) || 1e-6, X = ab(x) / l / (x > 0 ? o : i), Z = ab(z) / l / (z > 0 ? f : b); return pw(pw(X, n) + pw(Z, n), -1 / n); };
  /* 팔 틀: s 어깨에서 뼈를 따라 잰 거리, lx 바깥(위), lz 앞 */
  const A3 = [0, 0, 0];
  function armLocal(V, x, y, z) {
    const X = x - V.SHX, Y = y - SHO, Z = z - SHZ, s1 = X * SN - Y * CS, lx = X * CS + Y * SN, w = st(AL1 - 0.04, AL1 + 0.04, s1), s2 = s1 - AL1;
    const a2 = s2 * CE + Z * SE, z2 = Z * CE - s2 * SE; A3[0] = s1 + (AL1 + a2 - s1) * w; A3[1] = lx; A3[2] = Z + (z2 - Z) * w; return A3;
  }
  /* 팔 틀 → 뿌리 틀(왼팔, y는 HIP 기준) */
  function armPoint(V, s, lx, lz, o) {
    const w = st(AL1 - 0.04, AL1 + 0.04, s), s2 = s - AL1, sa = AL1 + s2 * CE - lz * SE, za = s2 * SE + lz * CE, S = s + (sa - s) * w, Z = lz + (za - lz) * w;
    o[0] = V.SHX + S * SN + lx * CS; o[1] = SHO - S * CS + lx * SN; o[2] = SHZ + Z; return o;
  }
  const armR = (V, s, x, z) => quad(at(V.arm, s, 0), at(V.arm, s, 1), at(V.arm, s, 2), at(V.arm, s, 3), V.armN || 2.15, x, z);
  const legR = (V, y, x, z) => quad(at(V.leg, y, 0), at(V.leg, y, 1), at(V.leg, y, 2), at(V.leg, y, 3), V.legN || 2.15, x, z);
  function cone(p, x, y, z) { const a = p[0], b = p[1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = cl(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - mix(a[3], b[3], t); }
  function legD(V, x, y, z) { const c = V.HPX + at(V.leg, y, 4), X = x - c, Z = z - at(V.leg, y, 5), yy = y > 0.0 ? (y - 0.0) * 1.3 : 0; return Math.hypot(X, Z, yy) - legR(V, y, X, Z); }
  const trunkD = (V, x, y, z) => { const yb = -0.06, l = Math.hypot(x, z) || 1e-6, r = trunkR(V, y < yb ? yb : y, x / l, z / l); return (y < yb ? Math.hypot(l, (yb - y) * V.capK) : l) - r; };
  function sdTop(V, x, y, z) {                                 // 윗몸: 몸통 + 어깨 + 팔
    x = ab(x); const d = smin(trunkD(V, x, y, z) * 0.94, cone(V.yoke, x, y, z), 0.035), L = armLocal(V, x, y, z), s = L[0], lx = L[1] - at(V.arm, s, 4), lz = L[2] - at(V.arm, s, 5);
    return smin(d, (s < 0 ? Math.hypot(lx, lz, s * 1.1) : Math.hypot(lx, lz)) - armR(V, s, lx, lz), V.armK);
  }
  function sdLow(V, x, y, z) { x = ab(x); let d = legD(V, x, y, z); if (x < 0.07) d = smin(d, legD(V, -x, y, z), V.legK); return smin(trunkD(V, x, y, z), d, V.hipK); }      // 아랫몸: 골반 + 다리
  /* 옷이나 몸의 부피를 만든다. o: { trunk, arm, leg, yoke, bump } 줄들(없으면 몸 그대로), easeT(y)·easeA(s)·easeL(y): 몸에서 떨어진 만큼 */
  function volume(sex, o) {
    o = o || {}; const J = RG.BUILD[sex], add = (r, n, e) => r.map((q) => { const v = typeof e === 'function' ? e(q[0]) : e || 0; return q.map((x, i) => (i > 0 && i <= n ? x + (v.length ? v[i - 1] : v) : x)); });
    const e = o.yoke || 0, V = { sex: sex, SHX: J.SHX, HPX: J.HPX, trunk: table(o.trunk || add(TRUNK[sex], 3, o.easeT)), arm: table(o.arm || add(ARMS[sex], 4, o.easeA)), leg: table(o.leg || add(LEGS[sex], 4, o.easeL)), yoke: YOKE[sex].map((p) => [p[0], p[1], p[2], p[3] + e]), bump: o.bump === undefined ? BUMP[sex] : o.bump, armK: o.armK || 0.028, legK: o.legK || 0.02, hipK: o.hipK || 0.05, capK: o.capK || 1.5, armN: o.armN, legN: o.legN };
    V.top = (x, y, z) => sdTop(V, x, y, z); V.low = (x, y, z) => sdLow(V, x, y, z); return V;
  }
  /* 드리우기: 천은 튀어나온 곳(가슴, 등, 배, 엉덩이)에서 아래로 떨어진다. rows는 아래에서 위로. k: [옆, 앞, 뒤]가 1 m 내려올 때 몸 쪽으로 파고들 수 있는 만큼 */
  function drape(rows, k, y1) { const o = rows.map((r) => r.slice()); for (let i = o.length - 2; i >= 0; i--) if (o[i + 1][0] <= y1) for (let c = 0; c < 3; c++) o[i][c + 1] = Math.max(o[i][c + 1], o[i + 1][c + 1] - k[c] * (o[i + 1][0] - o[i][0])); return o; }

  /* 걸치기: 넉넉한 옷은 가슴에서 엉덩이까지 허리를 건너뛰고 곧게 떨어진다. 칸(1 옆, 2 앞, 3 뒤)마다 볼록한 겉줄을 구해 f만큼 그쪽으로 옮긴다(0 몸을 따름, 1 곧게) */
  function hang(rows, f, y0, y1) { const o = rows.map((r) => r.slice()), I = []; rows.forEach((r, i) => { if (r[0] >= y0 && r[0] <= y1) I.push(i); }); for (let c = 1; c <= 3; c++) { const h = []; for (const i of I) { while (h.length > 1) { const a = rows[h[h.length - 2]], b = rows[h[h.length - 1]], d = rows[i]; if ((b[c] - a[c]) * (d[0] - a[0]) <= (d[c] - a[c]) * (b[0] - a[0])) h.pop(); else break; } h.push(i); } let q = 0; for (const i of I) { while (q < h.length - 2 && rows[h[q + 1]][0] < rows[i][0]) q++; const a = rows[h[q]], b = rows[h[Math.min(h.length - 1, q + 1)]], t = b[0] > a[0] ? (rows[i][0] - a[0]) / (b[0] - a[0]) : 0; o[i][c] = Math.max(rows[i][c], mix(rows[i][c], mix(a[c], b[c], t), f[c - 1])); } } return o; }

  /* 점을 부피의 겉면(+off)에 붙인다 */
  const GE = 0.0015;
  function project(sd, p, i, off, n) {
    for (let k = 0; k < n; k++) { const x = p[i], y = p[i + 1] - H0, z = p[i + 2], d = sd(x, y, z) - off, gx = (sd(x + GE, y, z) - off - d) / GE, gy = (sd(x, y + GE, z) - off - d) / GE, gz = (sd(x, y, z + GE) - off - d) / GE, l = gx * gx + gy * gy + gz * gz || 1, m = cl(d / l, -0.03, 0.03); p[i] -= gx * m; p[i + 1] -= gy * m; p[i + 2] -= gz * m; if (ab(d) < 2e-4) break; }
  }

  /* ───── 뼈 무게 ───── 자리에서 바로 셈한다(겹쳐 입은 옷과 살이 똑같이 움직여 서로 뚫고 나오지 않는다). k: 0 몸통·골반·바지 윗부분, 1 팔(소매), 2 다리(바짓가랑이), 3 신발, 4 머리 쪽, 5 손(자세마다 제 무게), 6 골반 아래로 늘어진 자락(코트·치마) */
  const wi = new Int32Array(16), ww = new Float64Array(16); let wn = 0; const add = (b, w) => { if (w <= 0.001) return; for (let i = 0; i < wn; i++) if (wi[i] === b) { ww[i] += w; return; } wi[wn] = b; ww[wn++] = w; };
  function armW(i, s, f) {                                     // 팔: s 어깨에서의 거리, f 이 뼈들이 갖는 몫
    if (f <= 0) return; const e = st(AL1 - 0.065, AL1 - 0.002, s), e2 = 1 - st(AL1 + 0.002, AL1 + 0.065, s), r = st(AL1 + 0.07, AL1 + AL2 - 0.02, s), h = st(AL1 + AL2 - 0.03, AL1 + AL2 + 0.012, s);
    if (s < AL1) { add(B.uaT[i], f * (1 - e)); add(B.el[i], f * e); } else { add(B.el[i], f * e2); const g = f * (1 - e2); add(B.hd[i], g * h); add(B.fa[i], g * (1 - h) * (1 - r)); add(B.faT[i], g * (1 - h) * r); }
  }
  function weigh(k, side, x, Y, z, oi, ow, o) {
    wn = 0; const y = Y - H0, X = ab(x), hang6 = k === 6 && y <= 0.1; if (k === 6 && y > 0.1) k = 0; const i = side < 0 ? (x > 0 ? 1 : 0) : side, bx = i ? x : -x;
    if (k === 1 || (k === 0 && y > 0.1)) {
      const J = weigh.J, rx = bx - J.SHX, ry = y - SHO, q = 0.993 * rx - 0.113 * ry; const L = armLocal(weigh, bx, y, z), s = L[0], tp = mix(weigh.tp, 1, st(-0.045, 0.03, L[1])); let A = st(-0.062, 0.072 + 0.07 * (1 - tp), q); if (k === 0) A *= st(0.23, 0.44, y); const c0 = mix(1 - A, 1 - Math.min(1, A * 2), tp), hf = (1 - Math.abs(A * 2 - 1)) * tp, u = mix(A, Math.max(0, A * 2 - 1), tp), lat = k === 0 ? 0.0 * st(0.08, 0.33, y) * st(0.43, 0.35, y) * st(0.1, 0.165, X) * (1 - tp) * (1 - A) : 0;      // 어깨 위쪽은 반만 돈 뼈로 부피를 지키고, 겨드랑이는 곧장 섞어 옆으로 부풀지 않게 한다
      const c = c0 * (1 - lat); if (c > 0) { const a = k === 1 ? 0 : 1 - st(0, 0.17, y), ch = k === 1 ? 1 : st(0.13, 0.34, y), n = 0.3 * st(0.44, 0.535, y), cx = 0.65 * st(0.04, 0.15, X) * st(0.38, 0.5, y); add(B.pel, c * a); add(B.spi, c * (1 - a - ch)); add(B.nek, c * ch * n); add(B.cla[i], c * ch * (1 - n) * cx); add(B.che, c * ch * (1 - n) * (1 - cx)); }
      add(B.x[i], hf + c0 * lat); if (u > 0) armW(i, s, u);
    } else if (hang6) {                                        // 골반 아래로 늘어진 옷자락(코트, 치마, 앞치마): 앞·뒤·옆 자락 뼈 + 같은 쪽 허벅지(앞자락은 거의 허벅지를 따라 무릎 위에 얹힌다)
      const l = Math.hypot(x, z) || 1, sx = x / l, cz = z / l, fr = st(-0.35, 0.35, cz), ql = y - (X - 0.09) * 0.55 * mix(0.4, 1, fr) - (1 - fr) * 0.012, p = mix(st(0.08, -0.12, y), st(0.085, -0.09, ql), fr), t = st(0.0, 0.06, X) * mix(0, 0.96, st(-0.72, 0.3, cz)), f = p * (1 - t), a6 = 1 - st(0, 0.17, y); add(B.pel, (1 - p) * a6); add(B.spi, (1 - p) * (1 - a6)); add(B.fl[cz > 0 ? 0 : 1], f * cz * cz); add(B.fl[x > 0 ? 3 : 2], f * sx * sx); add(B.th[x > 0 ? 1 : 0], p * t);
    } else if (k === 3) { const f = st(0.17, 0.075, Y), t = st(0.1, 0.165, z) * (Y < 0.1 ? 1 : 0); add(B.sh[i], 1 - f); add(B.ft[i], f * (1 - t)); add(B.to[i], f * t);
    } else if (k === 4) { const n = st(0.5, 0.6, y); add(B.che, 1 - n); add(B.nek, n);
    } else {
      const ql = y - (X - 0.09) * 0.55 * (z > 0 ? 1 : 0.4) - (z > 0 ? 0 : 0.012); let A = st(0.085, -0.09, ql); if (z < 0) A *= mix(1, 0.42, st(0, -0.05, z) * st(-0.15, -0.055, y));      // 엉덩이 위쪽은 덜 돈다(윗옷과 바지가 같은 마당을 써서 서로 뚫지 않는다)
      A *= 1 - 0.45 * Math.exp(-((x / 0.035) ** 2)) * st(-0.2, -0.1, y); const p = 1 - A; if (p > 0) { const a = 1 - st(0, 0.17, y), c = st(0.13, 0.34, y); add(B.pel, p * a); add(B.spi, p * (1 - a - c)); add(B.che, p * c); }
      for (let j = 0; j < 2; j++) { const lr = k === 2 ? (j === i ? mix(st(-0.05, 0.05, bx), 1, st(-0.13, -0.2, y)) : 1 - mix(st(-0.05, 0.05, bx), 1, st(-0.13, -0.2, y))) : j ? st(-0.05, 0.05, x) : st(0.05, -0.05, x), f = A * lr; if (f <= 0) continue;
        const t = st(-0.06, -0.36, y), e = st(-0.355, -0.432, y), e2 = 1 - st(-0.438, -0.52, y); if (y > -0.435) { add(B.th[j], f * (1 - e) * (1 - t)); add(B.thT[j], f * (1 - e) * t); add(B.kn[j], f * e); } else { add(B.kn[j], f * e2); const a = o === 'foot' ? st(0.135, 0.075, Y) : 0; add(B.sh[j], f * (1 - e2) * (1 - a)); add(B.ft[j], f * (1 - e2) * a); } }
    }
    for (let a = 0; a < 4; a++) { let m = -1; for (let j = a; j < wn; j++) if (m < 0 || ww[j] > ww[m]) m = j; if (m < 0) { oi[a] = 0; ow[a] = 0; continue; } const ti = wi[a], tw = ww[a]; wi[a] = wi[m]; ww[a] = ww[m]; wi[m] = ti; ww[m] = tw; oi[a] = wi[a]; ow[a] = ww[a]; }
    const s = ow[0] + ow[1] + ow[2] + ow[3] || 1; for (let a = 0; a < 4; a++) ow[a] /= s;
  }

  /* ───── 그물 짓기 ─────
     점(cp)은 자리와 무게의 종류만 갖는다. 판(patch)은 점들을 격자로 엮고 무늬 좌표·재질·색 칸을 정한다. 같은 점을 쓰는 판끼리는 솔기 없이 매끈하게 이어진다 */
  weigh.tp = 1;
  /* 나누어 짓기: function*은 쉴 자리마다 멈춘다. run은 끝까지 한 번에 돌린다. paintS는 그 옷에 드는 주름 그림을 하나씩 그린다 */
  PP.run = (g) => { let z; do z = g.next(); while (!z.done); return z.value; };
  PP.paintS = function* (m) { for (const o of m.patches) { const L = PP.layers[o.lay]; if (L && !L.on) { yield; L.need(); yield; } } };
  class Mesh {
    constructor(sex) { this.sex = sex; this.P = []; this.K = []; this.F = []; this.patches = []; }
    cp(x, y, z, k, side) { this.P.push(x, y, z); this.K.push(k | 0, side === undefined ? -1 : side); return this.K.length / 2 - 1; }
    dup(i, dx, dy, dz) { return this.cp(this.P[i * 3] + (dx || 0), this.P[i * 3 + 1] + (dy || 0), this.P[i * 3 + 2] + (dz || 0), this.K[i * 2], this.K[i * 2 + 1]); }
    /* o: { R, C 칸 수, id(i, j) 점, uv(i, j) → [u, v] 0..1, lay 주름 그림 이름, wv 짜임 이름, a·b 색 칸, ao 수 또는 (i, j), rough, skip(i, j), flip, k 주름 높이 배율, tint, wk 무게 고르는 말 } */
    patch(o) { const n = (o.R + 1) * (o.C + 1); o.ids = new Int32Array(n); for (let i = 0; i <= o.R; i++) for (let j = 0; j <= o.C; j++) o.ids[i * (o.C + 1) + j] = o.id(i, j); this.patches.push(o); return o; }
    faces(fn) { for (const o of this.patches) { const w = o.C + 1; for (let i = 0; i < o.R; i++) for (let j = 0; j < o.C; j++) { if (o.skip && o.skip(i, j)) continue; const a = o.ids[i * w + j], b = o.ids[i * w + j + 1], c = o.ids[(i + 1) * w + j], d = o.ids[(i + 1) * w + j + 1]; if (o.flip) fn(a, c, b, d, o, i, j); else fn(a, b, c, d, o, i, j); } } }
    normals() {
      const P = this.P, N = (this.N = new Float64Array(P.length)), tri = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const i of [a, b, c]) { N[i] += x; N[i + 1] += y; N[i + 2] += z; } };
      this.faces((a, b, c, d) => { tri(a, b, d); tri(a, d, c); }); for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N;
    }
    /* 고르기: free(점) 무게만큼 이웃의 가운데로 옮기고 부피에 다시 붙인다. off(점)는 겉면에서 떨어질 거리 */
    relax(free, sd, times, off) { return PP.run(this.relaxS(free, sd, times, off)); }
    *relaxS(free, sd, times, off) {
      const n = this.K.length / 2, P = this.P, ids = [], S = new Float64Array(n * 3), c = new Float64Array(n), E = []; this.faces((a, b, c0, d) => { E.push(a, b, b, d, d, c0, c0, a); });
      for (let i = 0; i < n; i++) { const w = free(i); if (w > 0) ids.push([i, w]); } const set = new Set(ids.map((q) => q[0])), EE = []; for (let e = 0; e < E.length; e += 2) if (set.has(E[e]) || set.has(E[e + 1])) EE.push(E[e], E[e + 1]);
      for (let t = 0; t < times; t++) { yield; S.fill(0); c.fill(0); for (let e = 0; e < EE.length; e += 2) { const a = EE[e], b = EE[e + 1]; for (let k = 0; k < 3; k++) { S[a * 3 + k] += P[b * 3 + k]; S[b * 3 + k] += P[a * 3 + k]; } c[a]++; c[b]++; }
        for (const q of ids) { const i = q[0], w = q[1] * 0.6; if (!c[i]) continue; for (let k = 0; k < 3; k++) P[i * 3 + k] += (S[i * 3 + k] / c[i] - P[i * 3 + k]) * w; if (sd) project(sd, P, i * 3, off ? off(i) : 0, 1); } }
      let nn = 0; if (sd) for (const q of ids) { if (!(nn++ & 255)) yield; project(sd, P, q[0] * 3, off ? off(q[0]) : 0, 3); }
    }
    /* 주름 그림만큼 겉면을 든다(판마다 k 배) */
    fold(k) { const N = this.normals(), done = new Uint8Array(this.K.length / 2), P = this.P; for (const o of this.patches) { const L = PP.layers[o.lay]; if (!L || o.k === 0) continue; L.need(); if (!L.low) continue; const w = o.C + 1; for (let i = 0; i <= o.R; i++) for (let j = 0; j <= o.C; j++) { const c = o.ids[i * w + j]; if (done[c]) continue; done[c] = 1; const q = o.uv(i, j), du = 0.6 / o.C, dv = 0.6 / o.R, h = (0.32 * L.geo(q[0], q[1]) + 0.17 * (L.geo(q[0] - du, q[1]) + L.geo(q[0] + du, q[1]) + L.geo(q[0], q[1] - dv) + L.geo(q[0], q[1] + dv))) * (o.k === undefined ? 1 : typeof o.k === 'function' ? o.k(i, j) : o.k) * (k === undefined ? 1 : k); for (let e = 0; e < 3; e++) P[c * 3 + e] += N[c * 3 + e] * h; } } }
    /* 다 된 그물을 옷 한 점의 배열로 */
    bake() { return PP.run(this.bakeS()); }
    * bakeS() {
      weigh.J = RG.BUILD[this.sex]; weigh.SHX = weigh.J.SHX; const N = this.normals(), P = this.P; let nv = 0, ni = 0; for (const o of this.patches) { nv += (o.R + 1) * (o.C + 1); ni += o.R * o.C * 6; }
      const r = { n: nv, pos: new Float32Array(nv * 3), nor: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), met: new Float32Array(nv * 4), slot: new Uint8Array(nv * 2), ao: new Uint8Array(nv), rough: new Uint8Array(nv), tint: new Uint8Array(nv), si: new Uint8Array(nv * 4), sw: new Float32Array(nv * 4), kind: new Uint8Array(nv), side: new Int8Array(nv), cp: new Int32Array(nv), idx: null }, I = [], oi = [0, 0, 0, 0], ow = [0, 0, 0, 0]; let v = 0;
      let nx = 1200; for (const o of this.patches) {
        if (v > nx) { nx = v + 1200; yield; weigh.J = RG.BUILD[this.sex]; weigh.SHX = weigh.J.SHX; }      // 쉬는 사이 다른 몸이 weigh의 뼈대를 바꿀 수 있다
        const w = o.C + 1, base = v, L = (PP.layers[o.lay] || PP.layers.flat).need(), T4 = L.T, W = PP.WEAVE[o.wv] || 0, ms = o.met || [L.su, L.sv];
        for (let i = 0; i <= o.R; i++) for (let j = 0; j <= o.C; j++) {
          const c = o.ids[i * w + j], q = o.uv(i, j), sg = o.inside ? -1 : 1; r.cp[v] = c; for (let e = 0; e < 3; e++) { r.pos[v * 3 + e] = P[c * 3 + e]; r.nor[v * 3 + e] = N[c * 3 + e] * sg; }
          r.uv[v * 2] = T4[1] === 1 ? q[0] : T4[0] + T4[1] * q[0]; r.uv[v * 2 + 1] = T4[3] === 1 ? q[1] : T4[2] + T4[3] * cl(q[1], 0, 1); r.met[v * 4] = q[0] * ms[0]; r.met[v * 4 + 1] = q[1] * ms[1]; r.met[v * 4 + 2] = L.id; r.met[v * 4 + 3] = W; r.slot[v * 2] = typeof o.a === 'function' ? o.a(i, j) : o.a || 0; r.slot[v * 2 + 1] = o.b === undefined ? o.a || 0 : o.b;
          r.ao[v] = 255 * cl(o.ao === undefined ? 1 : typeof o.ao === 'function' ? o.ao(i, j) : o.ao, 0, 1); r.rough[v] = 255 * (o.rough === undefined ? 0.88 : o.rough); r.tint[v] = 128 + 127 * (typeof o.tint === 'function' ? o.tint(i, j) : o.tint || 0);
          const k = this.K[c * 2], s = this.K[c * 2 + 1]; r.kind[v] = k; r.side[v] = s; if (o.weight) o.weight(i, j, oi, ow, P, c * 3); else weigh(k, s, P[c * 3], P[c * 3 + 1], P[c * 3 + 2], oi, ow, o.wk); for (let e = 0; e < 4; e++) { r.si[v * 4 + e] = oi[e]; r.sw[v * 4 + e] = ow[e]; } v++;
        }
        const T = (a, b, c) => { if (r.cp[a] === r.cp[b] || r.cp[b] === r.cp[c] || r.cp[a] === r.cp[c]) return; const R = r.pos, i = a * 3, j = b * 3, k = c * 3, ux = R[j] - R[i], uy = R[j + 1] - R[i + 1], uz = R[j + 2] - R[i + 2], wx = R[k] - R[i], wy = R[k + 1] - R[i + 1], wz = R[k + 2] - R[i + 2]; if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) > 1e-9) I.push(a, b, c); };      // 넓이가 없는 삼각형은 버린다
        for (let i = 0; i < o.R; i++) for (let j = 0; j < o.C; j++) { if (o.skip && o.skip(i, j)) continue; const a = base + i * w + j, b = a + 1, c = a + w, d = c + 1; if (o.flip) { T(a, c, d); T(a, d, b); } else { T(a, b, d); T(a, d, c); } }
      }
      /* 접힌 모서리처럼 법선이 서로 지워진 점은 제 삼각형의 면 법선을 쓴다(검은 점이 생기지 않게) */
      const R = r.pos, Q = r.nor; for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = I[t + e] * 3; if (Q[a] * Q[a] + Q[a + 1] * Q[a + 1] + Q[a + 2] * Q[a + 2] > 0.25) continue; const b = I[t] * 3, c = I[t + 1] * 3, d = I[t + 2] * 3, ux = R[c] - R[b], uy = R[c + 1] - R[b + 1], uz = R[c + 2] - R[b + 2], wx = R[d] - R[b], wy = R[d + 1] - R[b + 1], wz = R[d + 2] - R[b + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.hypot(x, y, z); if (l > 1e-9) { Q[a] = x / l; Q[a + 1] = y / l; Q[a + 2] = z / l; } }
      r.idx = Uint16Array.from(I); return r;
    }
    /* 옷 끝단: 고리 점들(ids, 끝에서 처음으로 돌아옴)을 안으로 접어 넣는다. 두께 t, 깊이 d, up 접혀 들어가는 쪽(단위) */
    hem(ids, o) {
      const sh = o.shut || 0, n = ids.length, P = this.P, t = o.t || 0.004, d = o.d || 0.02, closed = o.closed !== false, a = [], b = []; let cx = 0, cy = 0, cz = 0; for (const i of ids) { cx += P[i * 3]; cy += P[i * 3 + 1]; cz += P[i * 3 + 2]; } cx /= n; cy /= n; cz /= n;
      for (const i of ids) { const u = o.up; let x = P[i * 3] - (o.cx === undefined ? cx : o.cx), y = P[i * 3 + 1] - cy, z = P[i * 3 + 2] - cz; const k = x * u[0] + y * u[1] + z * u[2]; x -= k * u[0]; y -= k * u[1]; z -= k * u[2]; const l = Math.hypot(x, y, z) || 1; a.push(this.dup(i, (-x / l) * t, (-y / l) * t, (-z / l) * t)); const e = t * 1.3 + sh * l; b.push(this.dup(i, (-x / l) * e + u[0] * d, (-y / l) * e + u[1] * d, (-z / l) * e + u[2] * d)); }
      const RW = [ids, a, b], m = closed ? n : n - 1; this.patch(Object.assign({ R: 2, C: m, id: (i, j) => RW[i][j % n], uv: (i, j) => [j / m, i * 0.02], lay: 'flat', wk: o.wk, wv: o.wv, a: o.a, ao: (i) => (i === 2 ? 0.25 : i ? 0.55 : 0.9), flip: o.flip, k: 0, rough: o.rough, met: [0.5, 0.5] }, o.weight ? { weight: o.weight } : null)); return a;
    }
  }

  /* 어깨가 반만 돌아간 도움 뼈를 남는 뼈 x[0], x[1]에 적는다(팔을 머리 위로 들어도 어깨가 꺼지지 않는다). 뼈대 파일은 그대로 두고 write 뒤에 덧붙인다 */
  const w0 = RG.write, qh = new THREE.Quaternion(), qr = new THREE.Quaternion();
  RG.write = function (R, T) {
    w0(R, T); const m = R.boneMatrices, Z = RG.REST[R.build]; for (let i = 0; i < 2; i++) { const o = B.uaT[i] * 16; M.fromArray(m, o); qh.setFromRotationMatrix(M); qr.copy(T.cq); if (qh.dot(qr) < 0) qh.set(-qh.x, -qh.y, -qh.z, -qh.w); qr.slerp(qh, 0.5); RG.put(R, B.x[i], T.S[i], qr); }
    /* 뒷자락은 골반이 앞으로 숙은 만큼 땅 쪽으로 처진다(숙이거나 쪼그릴 때 코트 뒤가 꼬리처럼 뻗지 않게). 움직임이 자락 각을 직접 주면 그대로 둔다 */
    if (!T.flap[1]) { fv.set(0, 1, 0).applyQuaternion(T.pq); const tl = Math.atan2(fv.z, fv.y); if (tl > 0.04) { let bk = 9; qr.copy(T.pq).invert(); for (let i = 0; i < 2; i++) { fv.subVectors(T.K[i], T.H[i]).applyQuaternion(qr); bk = Math.min(bk, Math.atan2(fv.z, -fv.y)); } const k = B.fl[1]; fv.subVectors(Z.p[k], Z.p[B.pel]).applyQuaternion(T.pq).add(T.pel); qr.copy(T.pq).multiply(qh.setFromAxisAngle(AX, Math.max(0, -bk) * 0.7 - mix(0.3, 0.72, st(0.9, 1.5, bk)) * Math.min(1.1, tl) * st(0.6, -0.1, -bk))); RG.put(R, k, fv, qr); } }
  };
  const fv = new THREE.Vector3(), AX = new THREE.Vector3(1, 0, 0), M = new THREE.Matrix4(); for (const Z of RG.REST) for (let i = 0; i < 2; i++) { const p = Z.p[B.ua[i]], k = B.x[i] * 7; Z.p[B.x[i]].copy(p); Z.T[k] = p.x; Z.T[k + 1] = p.y; Z.T[k + 2] = p.z; }

  PP.kit = { H0: H0, st: st, mix: mix, cl: cl, smin: smin, table: table, at: at, TRUNK: TRUNK, ARMS: ARMS, LEGS: LEGS, BUMP: BUMP, YOKE: YOKE, volume: volume, drape: drape, hang: hang, trunkR: trunkR, armPoint: armPoint, armLocal: armLocal, armR: armR, legR: legR, quad: quad, cone: cone, project: project, weigh: weigh, Mesh: Mesh, AL1: AL1, AL2: AL2, SHO: SHO, SHZ: SHZ };
  PP.layers = {}; PP.WEAVE = {};
})();
