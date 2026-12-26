/* 잿빛 고리 · pphand — 손: 손바닥에서 다섯 손가락이 갈라져 나온 한 장의 살갗(또는 장갑)을 편 손으로 짓고, 마디 각으로 굽힌다. 1인칭·3인칭·VR이 같은 손을 쓴다
   손 틀(왼손): +z 손가락, +y 손등, 엄지가 -x. 오른손은 x를 뒤집는다. 손목 관절이 원점
   손 모양(spec)은 arms.js·xrglove.js와 같은 말: f 손가락 넷의 [첫 마디, 가운데, 끝 마디가 굽은 각(rad), 벌린 각], t 엄지의 [뻗는 쪽 x y z, 마디가 굽은 각 셋, 굽어 가는 쪽 x y z](오른손 기준, +x 엄지 쪽)
   뼈 길이와 관절 자리도 두 파일과 똑같아서, 총에 닿을 때까지 감아쥐는 셈(A.grasp, G.glove.wrap)의 답을 그대로 쓴다
   그물의 결: 0 가까이(3인칭, VR), 1 중간, 2 1인칭(0을 넷으로 쪼개 다시 붙인 것). 장갑: 0 맨손, 1 전술 장갑, 2 작업 장갑, 3 반장갑 */
(function () {
  'use strict';
  const G = window.G, PP = G.PP, K = PP.kit, RG = G.RIG, B = RG.B, st = K.st, mix = K.mix, cl = K.cl, D = Math.PI / 180, TAU = Math.PI * 2, exp = Math.exp, hyp = Math.hypot;
  const FX = [0.0275, 0.0095, -0.0085, -0.0255], FY = [-0.0005, 0.0008, 0, -0.0025], FZ = [0.088, 0.092, 0.088, 0.079], LEN = [[0.042, 0.026, 0.0215], [0.046, 0.0295, 0.0225], [0.042, 0.0275, 0.022], [0.033, 0.021, 0.0195]], FR = [0.0096, 0.0098, 0.0093, 0.0083], SP = [-4, -1, 3, 8];
  /* 손가락 단면: [마디 자리(0 첫 관절, 1 둘째, 2 끝 관절, 3 손끝), 옆, 손등 쪽, 손바닥 쪽]. 마디 사이는 바닥 쪽이 도톰하고 관절은 옆으로 불거진다 */
  const FT = K.table([[0, 1.03, 1.0, 1.05], [0.45, 1.02, 0.92, 1.08], [0.72, 0.97, 0.88, 1.1], [0.88, 1.0, 0.94, 0.98], [1, 1.05, 1.03, 0.9], [1.14, 1.0, 0.93, 0.96], [1.5, 0.94, 0.85, 1.04], [1.84, 0.93, 0.86, 0.92], [2, 0.945, 0.9, 0.84], [2.16, 0.92, 0.82, 0.9], [2.5, 0.89, 0.74, 0.98], [2.78, 0.77, 0.55, 0.84], [2.93, 0.52, 0.33, 0.58], [3, 0.28, 0.16, 0.3]]);
  const TT = K.table([[0, 1.3, 1.1, 1.35], [0.6, 1.2, 1.02, 1.28], [0.84, 1.1, 0.98, 1.12], [1, 1.09, 1.05, 0.98], [1.18, 1.0, 0.95, 1.0], [1.5, 0.94, 0.88, 1.03], [1.86, 0.99, 0.88, 0.92], [2, 1.03, 0.93, 0.88], [2.2, 1.05, 0.84, 0.98], [2.5, 1.04, 0.72, 1.04], [2.78, 0.88, 0.54, 0.86], [2.93, 0.58, 0.33, 0.58], [3, 0.3, 0.16, 0.3]]);
  const FC = [];
  for (let k = 0; k < 4; k++) { const a = SP[k] * D, d = [Math.sin(a), 0, Math.cos(a)]; FC.push({ k: k, p: [-FX[k], FY[k], FZ[k]], l: LEN[k], R: FR[k] * 1.03, d: d, x: [d[2], 0, -d[0]], y: [0, 1, 0], T: FT }); }
  { const nm = (v) => { const l = hyp(...v); return v.map((e) => e / l); }, d = nm([-0.76, -0.30, 0.58]), y0 = [-0.66, 0.66, -0.36], e = y0[0] * d[0] + y0[1] * d[1] + y0[2] * d[2], y = nm(y0.map((v, i) => v - e * d[i])); FC.push({ k: 4, p: [-0.02, -0.0075, 0.016], l: [0.043, 0.0335, 0.0275], R: 0.0118, d: d, y: y, x: [y[1] * d[2] - y[2] * d[1], y[2] * d[0] - y[0] * d[2], y[0] * d[1] - y[1] * d[0]], T: TT }); }
  for (const C of FC) { C.L = [0, C.l[0], C.l[0] + C.l[1], C.l[0] + C.l[1] + C.l[2]]; C.c = C.L.map((s) => C.p.map((v, i) => v + C.d[i] * s)); C.uOf = (s) => (s < C.L[1] ? s / C.l[0] : s < C.L[2] ? 1 + (s - C.L[1]) / C.l[1] : 2 + (s - C.L[2]) / C.l[2]); C.sOf = (u) => (u < 1 ? u * C.l[0] : u < 2 ? C.L[1] + (u - 1) * C.l[1] : C.L[2] + (u - 2) * C.l[2]); }
  const sgp = (v, e) => (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e);
  /* 손가락 겉면의 점: 축을 따라 s, 둘레 k(0 = +x 옆, 2 손등, 4 = -x 옆, 6 바닥), e 장갑 두께 */
  function skinPt(C, s, k, e) { const a = (k / 8) * TAU, X = Math.cos(a), Y = Math.sin(a), u = C.uOf(s), w = K.at(C.T, u, 0) * C.R + e, d = K.at(C.T, u, 1) * C.R + e, p = K.at(C.T, u, 2) * C.R + e, x = sgp(X, 0.9) * w, y = sgp(Y, 0.9) * (Y > 0 ? d : p), t = s + e * st(2.7, 3, u); return [0, 1, 2].map((i) => C.p[i] + C.d[i] * t + C.x[i] * x + C.y[i] * y); }
  /* 손톱: 손끝 등에 살짝 묻힌 판. v 0 뿌리 ~ 1 끝, w -1..1 너비 */
  function nailPt(C, v, w, h) { const th = C.k === 4, Rr = C.R, s0 = C.L[3] - (th ? 0.0158 : 0.0122) * (C.R / 0.0098) * (th ? 0.86 : 1), s1 = C.L[3] - 0.0019, s = mix(s0 + 0.0022 * w * w, s1 - 0.0018 * w * w, v), W = Rr * (th ? 0.86 : 0.73) * (1 - 0.13 * v * v), d1 = K.at(C.T, C.uOf(s0), 1), dy = mix(d1, K.at(C.T, C.uOf(s1), 1) * 1.10, v * (0.55 + 0.45 * v)) * Rr, y = dy - Rr * (0.30 + 0.06 * v) * w * w * (0.6 + 0.4 * w * w) + h; return [0, 1, 2].map((i) => C.p[i] + C.d[i] * s + C.x[i] * w * W + C.y[i] * y); }
  const cone = (a, ra, b, rb, x, y, z) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = cl(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return hyp(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - mix(ra, rb, t); }, ell = (c, r, x, y, z) => { const X = (x - c[0]) / r[0], Y = (y - c[1]) / r[1], Z = (z - c[2]) / r[2]; return (hyp(X, Y, Z) - 1) * Math.min(r[0], r[1], r[2]) * 1.15; };
  const fingerD = (C, x, y, z) => Math.min(cone(C.c[0], C.R * 1.03, C.c[1], C.R, x, y, z), cone(C.c[1], C.R, C.c[2], C.R * 0.92, x, y, z), cone(C.c[2], C.R * 0.92, C.c[3].map((v, i) => v - C.d[i] * C.R * 0.6), C.R * 0.6, x, y, z));
  /* 손바닥: 손허리뼈 넷, 손마디 머리, 엄지 두덩, 새끼 두덩, 손가락 밑의 살, 가운데의 오목, 손목 */
  const MC = FC.slice(0, 4).map((C, i) => [[C.p[0] * 0.55 + 0.001, 0.0015, 0.012], [C.p[0], C.p[1] - 0.0025, C.p[2]], i === 3 ? 0.0104 : 0.0116]);
  function palmD(x, y, z) {
    const sm = K.smin; let d = 1; for (let i = 0; i < 4; i++) { const p = FC[i].p; d = sm(d, cone(MC[i][0], 0.0126, MC[i][1], MC[i][2], x, y, z), 0.0095); d = sm(d, ell([p[0], p[1] + 0.0052, p[2] - 0.0015], [0.0074, 0.0072, 0.0105], x, y, z), 0.005); d = sm(d, ell([p[0], p[1] - 0.0078, p[2] - 0.007], [0.0092, 0.0068, 0.0115], x, y, z), 0.007); }
    d = sm(d, cone([-0.0135, -0.0085, 0.010], 0.0132, FC[4].c[1], 0.0118, x, y, z), 0.013);                     // 엄지 손허리뼈
    d = sm(d, ell([-0.0185, -0.0125, 0.034], [0.0150, 0.0128, 0.0275], x, y, z), 0.010);                        // 엄지 두덩
    d = sm(d, ell([-0.0285, -0.0005, 0.050], [0.0095, 0.0075, 0.0200], x, y, z), 0.014);                        // 엄지와 검지 사이의 살
    d = sm(d, ell([0.0215, -0.0100, 0.033], [0.0130, 0.0118, 0.0320], x, y, z), 0.011);                         // 새끼 두덩
    const h = ell([0.0035, -0.0222, 0.056], [0.0120, 0.0060, 0.0190], x, y, z); d = -sm(-d, h, 0.008);              // 오목한 가운데
    const l = hyp(x / 0.0288, y / 0.0205), w = (l - 1) * 0.0205; return sm(d, z > 0.004 ? hyp(Math.max(0, w + 0.0205), z - 0.004) - 0.0205 : w, 0.013);
  }
  const allD = (x, y, z) => { let d = palmD(x, y, z); for (let f = 0; f < 5; f++) d = K.smin(d, fingerD(FC[f], x, y, z), 0.0055); return d; };

  /* ───── 그물 ───── 장갑의 두께: 1 전술 1.3 mm, 2 작업 2.4 mm, 3 반장갑 1.3 mm(첫 마디 끝까지) */
  const NP = 20, EG = [0, 0.0013, 0.0024, 0.0013], HEM = 0.80;
  function* buildS(q, gl) {
    const m = new K.Mesh(1), A = [], cp = (p, a) => { A.push(a); return m.cp(p[0], p[1] + K.H0, p[2], 1, 1); }, E = EG[gl], full = gl === 1 || gl === 2, half = gl === 3, SK = { lay: 'hand', met: [0.2, 0.2], wv: 'skin', a: 4, b: 4, k: 0, weight: wrist }, GL = { lay: 'glove', met: [0.2, 0.2], wv: gl === 2 ? 'jersey' : 'nylon', a: 0, b: 1, k: 0, weight: wrist, rough: gl === 2 ? 0.86 : 0.8 }, base = gl ? GL : SK;
    const zs = q ? [-0.03, 0.004, 0.016, 0.036, 0.056] : [-0.035, -0.018, -0.002, 0.012, 0.024, 0.038, 0.053, 0.069], t0 = q ? 2 : 3, rows = [], hole = (i, c) => i === t0 + 1 && c === 0;
    const colX = (c) => (c === 0 ? -1 : c <= 9 ? (c - 5) / 4 : c === 10 ? 1 : (15 - c) / 4), init = (c, W, T) => { const u = colX(c) * 0.93, e = Math.sqrt(1 - Math.min(1, u * u)); return c === 0 ? [-W, 0] : c === 10 ? [W, 0] : [u * W, (c < 10 ? 1 : -1) * T * e]; };
    for (let i = 0; i < zs.length; i++) { const r = [], z = zs[i], W = z < 0.01 ? 0.028 : mix(0.032, 0.042, st(0.01, 0.07, z)); for (let c = 0; c < NP; c++) { if (hole(i, c)) { r.push(-1); continue; } const p = init(c, W, 0.02); r.push(cp([p[0], p[1], z], { fr: i === 0 ? 0 : 0.7, z: z })); } rows.push(r); }
    /* 손가락 갈래: 손등 9점·손바닥 9점과 옆의 점들이 네 손가락의 첫 고리(8점씩)가 된다 */
    const P = (f) => FC[f].p, w = [], zf = (f) => P(f)[2] + (f === 3 ? 0.0145 : 0.0185);
    for (let c = 0; c < NP; c++) { const j = c === 0 ? 0 : c <= 9 ? c - 1 : c === 10 ? 8 : 19 - c, f = Math.min(3, j >> 1), edge = j % 2 === 0 && j > 0 && j < 8, x = j === 0 ? P(0)[0] - 0.0095 : j === 8 ? P(3)[0] + 0.0085 : edge ? (P(j / 2 - 1)[0] + P(j / 2)[0]) / 2 : P(f)[0], z = edge ? (zf(j / 2 - 1) + zf(j / 2)) / 2 : zf(f), y = c === 0 || c === 10 ? -0.001 : c < 10 ? (edge ? 0.0075 : 0.011) : edge ? -0.0085 : -0.0105; w.push(cp([x, y, z + (c < 10 && c > 0 ? -0.006 : 0.003)], { fr: 0.25 })); }
    rows.push(w); const mids = []; for (let f = 0; f < 3; f++) mids.push(cp([(P(f)[0] + P(f + 1)[0]) / 2, -0.001, (zf(f) + zf(f + 1)) / 2 + 0.003], { fr: 0.25 }));
    const R = rows.length - 1;
    m.patch(Object.assign({}, base, { R: R, C: NP, id: (i, c) => { const v = rows[i][c % NP]; return v < 0 ? 0 : v; }, uv: (i, c) => [c / NP, 0.02 + 0.44 * (i / R)], rough: gl ? GL.rough : 0.56, flip: true, skip: (i, c) => (i === t0 || i === t0 + 1) && (c === 0 || c === NP - 1), tint: gl ? 0 : (i, c) => (c % NP > 10 ? 0.2 : i === R - 1 && c % NP % 2 === 0 ? 0.3 : 0.03) }));
    for (let f = 0; f < 5; f++) {
      const C = FC[f], th = f === 4, U = q ? (th ? [0.86, 1.02, 2, 2.74] : [0.62, 1, 2, 2.74]) : th ? [0.86, 1, 1.16, 1.5, 1.86, 2, 2.2, 2.52, 2.8, 2.94] : [0.62, 0.87, 1, 1.13, 1.52, 1.86, 2, 2.16, 2.5, 2.79, 2.94];
      let r0; if (th) { const g = (i, c) => rows[t0 + i][(c + NP) % NP]; r0 = [g(2, 0), g(2, 1), g(1, 1), g(0, 1), g(0, 0), g(0, -1), g(1, -1), g(2, -1)]; }
      else { const T = (j) => w[1 + j], Bt = (j) => w[19 - j], j = f * 2; r0 = [f === 3 ? w[10] : mids[f], T(j + 2), T(j + 1), T(j), f === 0 ? w[0] : mids[f - 1], Bt(j), Bt(j + 1), Bt(j + 2)]; }
      const ring = (u, e, dz) => { const r = []; for (let k = 0; k < 8; k++) r.push(cp([0, 0, 0], { f: f, s: C.sOf(u) + (dz || 0), k: k, e: e })); return r; }, tip = (e) => new Array(8).fill(cp([0, 0, 0], { f: f, s: C.L[3], k: -1, e: e }));
      const put = (rr, uu, bs, o) => m.patch(Object.assign({}, bs, { R: rr.length - 1, C: 8, id: (i, k) => rr[i][k % 8], uv: (i, k) => [k / 8, 0.5 + 0.48 * fv(uu[i])] }, o));
      const tint = (uu) => (i, k) => { const s = uu[i], d = k % 8 === 2 ? 1 : k % 8 === 1 || k % 8 === 3 ? 0.6 : 0.2; return 0.36 * d * exp(-(((s - 1) / 0.13) ** 2)) + 0.24 * d * exp(-(((s - 2) / 0.12) ** 2)) + 0.24 * st(2.1, 3, s) + (k % 8 > 4 ? 0.1 : 0.02); };
      if (half) { const h = th ? 1.4 : HEM, U0 = U.filter((u) => u < h - 0.05), U1 = U.filter((u) => u > h + 0.06), a = [r0].concat(U0.map((u) => ring(u, E))), b = [ring(h - 0.03, E * 1.25), ring(h, E * 1.45), ring(h + 0.006, E * 0.6), ring(h - 0.08, -0.0002)], s0 = ring(h - 0.1, 0); put(a.concat(b), [0.36].concat(U0, [h - 0.03, h, h, h]), GL, { ao: (i) => (i === a.length + 3 ? 0.4 : 1) }); put([s0].concat(U1.map((u) => ring(u, 0)), [tip(0)]), [h - 0.1].concat(U1, [3]), SK, { rough: 0.5, tint: tint([h].concat(U1, [3])), ao: (i) => (i === 0 ? 0.35 : 1) }); }
      else put([r0].concat(U.map((u) => ring(u, E)), [tip(E)]), [th ? 0.5 : 0.36].concat(U, [3]), base, { rough: gl ? GL.rough : 0.5, tint: gl ? 0 : tint([0.4].concat(U, [3])), ao: (i, k) => (i === 0 && k % 4 === 0 && !th ? 0.62 : 1) });
      if (!full) { const n = q ? 1 : 3, e = 4, id = [], H = (v, x) => (v < 0 ? -0.0014 : Math.abs(x) > 0.99 ? -0.0007 : 0.0002) + (v > 1 ? -0.0011 : 0); for (let i = -1; i <= n + 1; i++) { const r = []; for (let j = 0; j <= e; j++) { const x = (j / e) * 2 - 1, v = cl(i / n, 0, 1); r.push(cp([0, 0, 0], { f: f, s: 0, nv: i < 0 ? -0.02 : i > n ? 0.985 : v, nw: x, nh: H(i < 0 ? -1 : i > n ? 2 : v, x) })); } id.push(r); }
        m.patch({ R: n + 2, C: e, id: (i, j) => id[i][j], uv: () => [0.5, 0.01], lay: 'flat', met: [0.02, 0.02], wv: 'flat', a: 6, b: 6, k: 0, rough: 0.36, flip: true, weight: wrist, tint: (i, j) => (i >= n + 1 ? -0.1 : i === n ? 0.22 : i < 2 ? -0.06 : -0.14) - (j % 4 === 0 ? 0.12 : 0), ao: (i, j) => (i === 0 || j % 4 === 0 ? 0.62 : 1) }); }
    }
    /* 손목 둘레의 띠: 장갑의 목 */
    if (gl) { const z = q ? [-0.034, -0.03, -0.006, -0.004] : [-0.0345, -0.034, -0.031, -0.018, -0.0055, -0.0045], e = z.map((v, i) => (i === 0 || i === z.length - 1 ? -0.0005 : gl === 2 ? 0.0026 : 0.0018)), id = z.map((v, i) => { const r = []; for (let c = 0; c < NP; c++) { const p = init(c, 0.031, 0.022); r.push(cp([p[0], p[1], v], { fr: 0, z: v, band: E + e[i] })); } return r; }); m.patch(Object.assign({}, GL, { a: 2, b: 2, R: z.length - 1, C: NP, id: (i, c) => id[i][c % NP], uv: (i, c) => [c / NP, 0.02 + 0.05 * (i / (z.length - 1))], flip: true, ao: (i) => (i === z.length - 1 || !i ? 0.5 : 1), wv: gl === 2 ? 'jersey' : 'nylon' })); }
    m.A = A; m.E = E; yield; yield* settle(m, 0); return m;
  }
  const fv = (u) => (u < 1 ? 0.4 * u : u < 2 ? 0.4 + 0.27 * (u - 1) : 0.67 + 0.33 * (u - 2));
  /* 자리 잡기: 손가락과 손톱은 식으로 바로, 손바닥은 이웃과 고르게 편 뒤 부피에 붙인다 */
  function* settle(m, fine) {
    const A = m.A, P = m.P, off = (c) => (A[c].band !== undefined ? A[c].band : m.E), set = (i, p) => { P[i * 3] = p[0]; P[i * 3 + 1] = p[1] + K.H0; P[i * 3 + 2] = p[2]; };
    A.forEach((a, i) => { if (a.nv !== undefined) set(i, nailPt(FC[a.f], a.nv, a.nw, a.nh)); else if (a.f !== undefined) set(i, skinPt(FC[a.f], a.s, a.k < 0 ? 0 : a.k, a.e)); if (a.k === -1) { const C = FC[a.f]; set(i, C.p.map((v, e) => v + C.d[e] * (C.L[3] + a.e))); } });
    const free = (c) => (A[c].f !== undefined ? 0 : A[c].fr || 0), glue = (n) => { for (let i = 0; i < A.length; i++) if (A[i].f === undefined && !A[i].dead) K.project(allD, P, i * 3, off(i), n); };
    if (fine) { glue(3); m.relax((c) => (A[c].f !== undefined ? 0 : 0.35), null, 1); glue(3); } else { m.relax(free, null, 2); for (let t = 0; t < 7; t++) { yield; m.relax(free, null, 1); yield; glue(2); } }
  }
  /* 칸마다 넷으로 쪼개 1인칭용 고운 그물을 만든다 */
  function refine(m) {
    const n = new K.Mesh(1), A = m.A.map((a) => a), key = new Map(); n.P = m.P.slice(); n.K = m.K.slice(); n.A = A; n.E = m.E;
    const mid = (a, b) => { if (a === b) return a; const k = a < b ? a * 65536 + b : b * 65536 + a; let i = key.get(k); if (i !== undefined) return i; i = n.cp((n.P[a * 3] + n.P[b * 3]) / 2, (n.P[a * 3 + 1] + n.P[b * 3 + 1]) / 2, (n.P[a * 3 + 2] + n.P[b * 3 + 2]) / 2, 1, 1); key.set(k, i); const p = A[a], q = A[b]; let r = { fr: 0.4 };
      if (p.nv !== undefined && q.nv !== undefined) r = { f: p.f, s: 0, nv: (p.nv + q.nv) / 2, nw: (p.nw + q.nw) / 2, nh: (p.nh + q.nh) / 2 };
      else if (p.f !== undefined && p.f === q.f) { let k0 = p.k, k1 = q.k; if (k0 < 0) k0 = k1; if (k1 < 0) k1 = k0; if (Math.abs(k0 - k1) > 4) { if (k0 < k1) k0 += 8; else k1 += 8; } r = { f: p.f, s: (p.s + q.s) / 2, k: ((k0 + k1) / 2) % 8, e: (p.e + q.e) / 2 }; if (p.k < 0 || q.k < 0) r.s = mix(r.s, FC[p.f].L[3], 0.35); }
      else if (p.band !== undefined && q.band !== undefined) r = { fr: 0, band: (p.band + q.band) / 2 }; A[i] = r; return i; };
    for (const o of m.patches) {
      const W = o.C + 1, g = [], at = (i, j) => o.ids[i * W + j]; for (let i = 0; i <= o.R * 2; i++) { const r = []; for (let j = 0; j <= o.C * 2; j++) { const a = at(i >> 1, j >> 1), b = at(i >> 1, (j + 1) >> 1), c = at((i + 1) >> 1, j >> 1), d = at((i + 1) >> 1, (j + 1) >> 1); r.push(i & 1 ? (j & 1 ? mid(mid(a, b), mid(c, d)) : mid(a, c)) : j & 1 ? mid(a, b) : a); } g.push(r); }
      const half = (f) => (typeof f !== 'function' ? f : (i, j) => (f(i >> 1, j >> 1) + f((i + 1) >> 1, j >> 1) + f(i >> 1, (j + 1) >> 1) + f((i + 1) >> 1, (j + 1) >> 1)) / 4), uv = (i, j) => { const a = o.uv(i >> 1, j >> 1), b = o.uv((i + 1) >> 1, (j + 1) >> 1); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
      n.patch(Object.assign({}, o, { R: o.R * 2, C: o.C * 2, id: (i, j) => g[i][j], uv: uv, skip: o.skip && ((i, j) => o.skip(i >> 1, j >> 1)), ao: half(o.ao), tint: half(o.tint), rough: half(o.rough) }));
    }
    PP.run(settle(n, 1)); return n;
  }
  function wrist(i, j, oi, ow, P, o) { const h = st(-0.03, 0.01, P[o + 2]), s = wrist.i; oi[0] = B.hd[s]; ow[0] = h; oi[1] = B.faT[s]; ow[1] = 1 - h; oi[2] = oi[3] = 0; ow[2] = ow[3] = 0; }
  wrist.i = 0;

  /* ───── 그림 ───── 살갗의 주름·힘줄·핏줄, 장갑의 솔기·덧댐·손목 띠 */
  const fy = (t) => 0.5 + 0.48 * t;
  PP.layer('hand', 0.2, 0.2, (L) => {
    for (const [u, n, h] of [[1, 5, -0.00042], [2, 4, -0.0003]]) for (let i = 0; i < n; i++) { const e = (i - (n - 1) / 2), y = fy(fv(u)) + e * 0.0085, w = 0.075 - 0.008 * Math.abs(e); L.line([[0.25 - w, y + e * 0.002], [0.25, y - e * 0.002], [0.25 + w, y + e * 0.002]], { w: 0.0016, h: h }); }      // 손가락 등 관절의 잔주름
    for (const [u, n] of [[1, 2], [2, 1], [0.42, 2]]) for (let i = 0; i < n; i++) { const y = fy(fv(u)) + (i - (n - 1) / 2) * 0.014; L.line([[0.6, y], [0.75, y - 0.004], [0.9, y]], { w: 0.0014, h: -0.0007 }); }      // 바닥 쪽 마디 금
    for (const c of [1.9, 3.8, 5.9, 7.9]) L.line([[(c + 0.2) / 20, 0.44], [mix(c, 5, 0.35) / 20, 0.14]], { w: 0.0045, h: 0.00028 });
    for (const p of [[[2.8, 0.42], [3.4, 0.33], [3.1, 0.24], [4.2, 0.12]], [[4.8, 0.43], [4.4, 0.35], [5.4, 0.27], [5, 0.16]], [[6.9, 0.43], [6.4, 0.34], [5.4, 0.27]]]) L.line(p.map((q) => [q[0] / 20, q[1]]), { w: 0.0026, h: 0.0002 });      // 손등의 핏줄
    L.line([[11.4 / 20, 0.36], [14 / 20, 0.385], [17.2 / 20, 0.44]], { w: 0.0016, h: -0.0007 }); L.line([[11.6 / 20, 0.30], [15.2 / 20, 0.33], [19.2 / 20, 0.385]], { w: 0.0016, h: -0.00065 }); L.line([[19.2 / 20, 0.375], [16.9 / 20, 0.31], [15.9 / 20, 0.2], [15.6 / 20, 0.1]], { w: 0.0019, h: -0.0006 });      // 손금
    for (const p of [[[12.6, 0.4], [13.4, 0.35]], [[15.5, 0.38], [14.6, 0.29]], [[17.5, 0.26], [18.8, 0.2]], [[12.3, 0.24], [13.8, 0.2]]]) L.line(p.map((q) => [q[0] / 20, q[1]]), { w: 0.0009, h: -0.0004 });
    L.line([[11 / 20, 0.075], [19 / 20, 0.075]], { w: 0.0013, h: -0.0008 }); L.line([[11.5 / 20, 0.093], [18.5 / 20, 0.09]], { w: 0.0011, h: -0.0005 }); L.line([[2 / 20, 0.08], [8 / 20, 0.083]], { w: 0.0014, h: -0.0004 });
    L.each((u, v, i) => { L.h[i] += 0.0002 * (PP.noise(u * 24, v * 24) - 0.5) + 0.00012 * (PP.noise(u * 90, v * 90) - 0.5); });
  });
  PP.layer('glove', 0.2, 0.2, (L) => {
    const box = (u, v, u0, v0, u1, v1, r) => { const x = Math.max(u0 + r - u, u - u1 + r, 0), y = Math.max(v0 + r - v, v - v1 + r, 0); return st(r + 0.006, r - 0.006, hyp(x, y)); };
    L.each((u, v, i) => { let b = 0, h = 0; if (v < 0.47) { b = st(0.52, 0.532, u) * st(0.985, 0.972, u); const p = box(u, v, 0.075, 0.345, 0.435, 0.445, 0.03), s = box(u, v, 0.1, 0.085, 0.4, 0.15, 0.012); b = Math.max(b, p, s); h = 0.0012 * p + 0.0009 * s; } else { b = st(0.55, 0.565, u) * st(0.95, 0.935, u); b = Math.max(b, st(0.905, 0.915, v)); const p = box(u, v, 0.13, 0.575, 0.37, 0.655, 0.02); b = Math.max(b, p); h = 0.0009 * p; } L.m[i] = b; L.h[i] += h + 0.0006 * (PP.noise(u * 18, v * 18) - 0.5); });
    L.line([[0.526, 0.02], [0.526, 0.46]], { w: 0.0016, h: -0.001 }); L.line([[0.98, 0.02], [0.98, 0.46]], { w: 0.0016, h: -0.001 }); L.stitch([[0.54, 0.02], [0.54, 0.46]]); L.stitch([[0.965, 0.02], [0.965, 0.46]]);
    L.line([[0.557, 0.5], [0.557, 0.91]], { w: 0.0014, h: -0.0009 }); L.line([[0.943, 0.5], [0.943, 0.91]], { w: 0.0014, h: -0.0009 }); L.line([[0, 0.91], [1, 0.91]], { w: 0.0014, h: -0.0008 });
    for (const [u, n] of [[1, 4], [2, 3]]) for (let i = 0; i < n; i++) { const y = fy(fv(u)) + (i - (n - 1) / 2) * 0.012; L.line([[0.6, y], [0.75, y - 0.004], [0.9, y]], { w: 0.0022, h: -0.0011 }); L.line([[0.1, y], [0.25, y + 0.002], [0.4, y]], { w: 0.002, h: -0.0007 }); }      // 마디의 주름
    for (const p of [[[11.5, 0.33], [14.5, 0.36], [18.6, 0.41]], [[12, 0.27], [15.3, 0.3], [18.6, 0.36]], [[18.4, 0.33], [16.6, 0.24], [15.6, 0.12]], [[2.2, 0.2], [5, 0.24], [8, 0.19]], [[2, 0.28], [4.6, 0.3], [8.4, 0.27]]]) L.line(p.map((q) => [q[0] / 20, q[1]]), { w: 0.0032, h: -0.0013 });
  });

  /* ───── 굽히기 ───── 관절 둘레에서 각이 매끈하게 늘어나는 곡선을 따라 손가락을 다시 놓는다. 굽은 관절의 등은 뼈가 불거지고 안쪽은 접힌 만큼 눌린다 */
  const JR = [0.012, 0.0055, 0.0045], NL = 56, S0 = -0.0135;
  function curve(C, a0, a1, a2) {                             // 각(rad) 셋 → 길이를 따라 [z, y, 각, 휨]의 표
    const T = C.lut || (C.lut = new Float64Array((NL + 1) * 4)), L = C.L, len = L[3] + 0.004 - S0, d = len / NL, ang = [a0, a1, a2]; let z = S0, y = 0, th0 = 0; C.ang = ang;
    for (let i = 0; i <= NL; i++) { const s = S0 + i * d; let th = 0, kp = 0; for (let j = 0; j < 3; j++) { const r = JR[j], t = cl((s - L[j] + r) / (2 * r), 0, 1); th += ang[j] * t * t * (3 - 2 * t); kp += (ang[j] * 6 * t * (1 - t)) / (2 * r); } if (i) { const m = (th + th0) / 2; z += Math.cos(m) * d; y -= Math.sin(m) * d; } th0 = th; T[i * 4] = z; T[i * 4 + 1] = y; T[i * 4 + 2] = th; T[i * 4 + 3] = kp; } C.dl = d;
  }
  const O3 = [0, 0, 0];
  function bend(C, s, lx, ly) {
    if (s <= S0) { O3[0] = lx; O3[1] = ly; O3[2] = s; return; } const f = Math.min(NL - 0.001, (s - S0) / C.dl), i = (f | 0) * 4, t = f - (f | 0), T = C.lut, z = T[i] + (T[i + 4] - T[i]) * t, y = T[i + 1] + (T[i + 5] - T[i + 1]) * t, th = T[i + 2] + (T[i + 6] - T[i + 2]) * t, kp = T[i + 3] + (T[i + 7] - T[i + 3]) * t, a = C.ang, L = C.L;
    if (ly > 0) { const b = (j, w) => Math.sin(cl(a[j], 0, 1.57)) * exp(-(((s - L[j]) / w) ** 2)); ly += Math.min(1, ly / (C.R * 0.6)) * ((C.k === 4 ? 0.0012 : 0.0034) * b(0, 0.008) * exp(-((lx / 0.0062) ** 2)) + 0.0021 * b(1, 0.0055) + 0.0011 * b(2, 0.0045)); }
    else if (kp > 1) { const m = 0.93 / kp; if (-ly > m * 0.75) ly = -(m * 0.75 + (m * 0.25) * (1 - exp(-(-ly - m * 0.75) / (m * 0.25)))); lx *= 1 + 0.05 * Math.min(1, kp / 120); }
    const c = Math.cos(th), n = Math.sin(th); O3[0] = lx; O3[1] = y + ly * c; O3[2] = z + ly * n;
  }
  /* 엄지: arms.js와 같은 셈으로 첫 마디의 틀과 두 마디의 각을 구한다(왼손으로 뒤집어서) */
  const V = () => new THREE.Vector3(), d0 = V(), d1 = V(), d2 = V(), tt = V(), ax = V(), nl = V(), xx = V(), M0 = new THREE.Matrix4(), QR = new THREE.Quaternion(), QT = new THREE.Quaternion(), QF = [0, 1, 2, 3, 4].map(() => new THREE.Quaternion());
  { const C = FC[4]; QR.setFromRotationMatrix(M0.makeBasis(ax.set(...C.x), nl.set(...C.y), d0.set(...C.d))).invert(); }
  const toward = (d, a, out) => { ax.crossVectors(d, tt); out.copy(d); if (ax.lengthSq() < 1e-8) return 0; const e = Math.min(a, d.angleTo(tt) + 0.5); out.applyAxisAngle(ax.normalize(), e); return e; };
  function setPose(v) {                                        // v: 숫자 25개(손가락 넷 × 4, 엄지 9)
    for (let k = 0; k < 4; k++) { curve(FC[k], v[k * 4], v[k * 4 + 1], v[k * 4 + 2]); QF[k].setFromAxisAngle(ax.set(0, 1, 0), -v[k * 4 + 3] - SP[k] * D); }
    d1.set(-v[16], v[17], v[18]).normalize(); tt.set(-v[22], v[23], v[24]).normalize(); toward(d1, v[19], d0); const a1 = toward(d0, v[20], d1), a2 = toward(d1, v[21], d2);
    nl.copy(tt).addScaledVector(d0, -tt.dot(d0)).negate(); if (nl.lengthSq() < 1e-6) nl.set(-1, 0, 0); nl.normalize(); xx.crossVectors(nl, d0); QF[4].setFromRotationMatrix(M0.makeBasis(xx, nl, d0)).multiply(QR); if (QF[4].w < 0) QF[4].set(-QF[4].x, -QF[4].y, -QF[4].z, -QF[4].w); curve(FC[4], 0, a1, a2);
  }
  const T3 = [0, 0, 0];
  function move(f, x, y, z) {                                  // 편 손의 점이 손가락 f와 함께 옮겨 간 자리(T3)
    const C = FC[f], o = C.p, a = x - o[0], b = y - o[1], c = z - o[2]; bend(C, a * C.d[0] + b * C.d[1] + c * C.d[2], a * C.x[0] + b * C.x[1] + c * C.x[2], a * C.y[0] + b * C.y[1] + c * C.y[2]);
    const s = a * C.d[0] + b * C.d[1] + c * C.d[2], k = f === 4 ? st(-0.006, 0.032, s) : st(-0.01, 0.02, s), X = C.x[0] * O3[0] + C.y[0] * O3[1] + C.d[0] * O3[2], Y = C.x[1] * O3[0] + C.y[1] * O3[1] + C.d[1] * O3[2], Z = C.x[2] * O3[0] + C.y[2] * O3[1] + C.d[2] * O3[2];
    const q = QF[f]; let qx = q.x * k, qy = q.y * k, qz = q.z * k, qw = 1 + (q.w - 1) * k; if (k < 1) { const l = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw); qx *= l; qy *= l; qz *= l; qw *= l; } const ux = 2 * (qy * Z - qz * Y), uy = 2 * (qz * X - qx * Z), uz = 2 * (qx * Y - qy * X);
    T3[0] = o[0] + X + qw * ux + qy * uz - qz * uy; T3[1] = o[1] + Y + qw * uy + qz * ux - qx * uz; T3[2] = o[2] + Z + qw * uz + qx * uy - qy * ux;
  }
  const FL = {}, ST = {};
  const flat = (q, gl) => FL[q + '|' + gl] || (FL[q + '|' + gl] = q === 2 ? refine(flat(0, gl)) : PP.run(buildS(q, gl)));
  /* 손 한 벌의 틀(그물·무늬·색 칸)과 점마다의 몫 */
  function tpl(q, gl) {
    const key = q + '|' + gl; if (ST[key]) return ST[key]; const m = flat(q, gl), n = m.A.length, P = m.P.slice(); for (let i = 0; i < n; i++) P[i * 3 + 1] -= K.H0;
    const W = new Float32Array(n * 5), F = new Int8Array(n).fill(-1); for (let i = 0; i < n; i++) { const a = m.A[i]; if (a.f !== undefined) { F[i] = a.f; continue; } const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let t = 0; for (let f = 0; f < 4; f++) { const C = FC[f], w = exp(-Math.max(-0.004, cone(MC[f][0], C.R, C.c[1], C.R, x, y, z)) / 0.0032); W[i * 5 + f] = w; t += w; } for (let f = 0; f < 4; f++) W[i * 5 + f] /= t; W[i * 5 + 4] = st(0.031, 0.0135, cone(FC[4].c[0], 0, FC[4].c[1], 0, x, y, z)) * st(0.012, -0.004, x); }
    wrist.i = 0; const b = m.bake(), I = b.idx, tri = new Uint16Array(I.length); for (let i = 0; i < I.length; i++) tri[i] = b.cp[I[i]]; return (ST[key] = { n: n, bare: !gl, P: Float64Array.from(P), F: F, W: W, b: b, tri: tri, out: new Float64Array(n * 3), nor: new Float64Array(n * 3), last: '' });
  }
  /* 손 모양 v를 점들의 자리와 법선으로(왼손, 손 틀) */
  function shape(t, v) {
    setPose(v); const P = t.P, O = t.out, N = t.nor, F = t.F, W = t.W; for (let i = 0; i < t.n; i++) { const o = i * 3, x = P[o], y = P[o + 1], z = P[o + 2], f = F[i]; if (f >= 0) { move(f, x, y, z); O[o] = T3[0]; O[o + 1] = T3[1]; O[o + 2] = T3[2]; continue; }
      let a = 0, b = 0, c = 0; if (z < 0.055) { a = x; b = y; c = z; } else for (let k = 0; k < 4; k++) { const w = W[i * 5 + k]; if (w < 0.002) continue; move(k, x, y, z); a += T3[0] * w; b += T3[1] * w; c += T3[2] * w; } const w = W[i * 5 + 4]; if (w > 0.002) { move(4, x, y, z); a += (T3[0] - a) * w; b += (T3[1] - b) * w; c += (T3[2] - c) * w; } O[o] = a; O[o + 1] = b; O[o + 2] = c; }
    N.fill(0); const T = t.tri; for (let i = 0; i < T.length; i += 3) { const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3, ux = O[b] - O[a], uy = O[b + 1] - O[a + 1], uz = O[b + 2] - O[a + 2], vx = O[c] - O[a], vy = O[c + 1] - O[a + 1], vz = O[c + 2] - O[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z; }
    for (let i = 0; i < N.length; i += 3) { const l = Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  }
  const pack = (p) => { if (p.length === 25) return p; const v = new Float32Array(25); for (let k = 0; k < 4; k++) for (let e = 0; e < 4; e++) v[k * 4 + e] = p.f[k][e] || 0; for (let e = 0; e < 9; e++) v[16 + e] = p.t[e]; return v; };
  /* 손 크기: 여자는 너비 0.92, 길이 0.955 */
  const KW = [0.92, 1], KL = [0.955, 1];
  /* 그림 그리는 배열에 바로 적는다: side 0 오른손(x를 뒤집는다), 1 왼손 */
  function write(t, v, side, sex, pos, nor, kw) { shape(t, v); const c = t.b.cp, m = side ? 1 : -1, w = kw || KW[sex], l = KL[sex], O = t.out, N = t.nor; for (let i = 0; i < t.b.n; i++) { const a = c[i] * 3, o = i * 3; const e = t.bare && O[a + 2] < -0.025 ? w * 0.92 : w; pos[o] = O[a] * m * e; pos[o + 1] = O[a + 1] * e; pos[o + 2] = O[a + 2] * l; nor[o] = N[a] * m; nor[o + 1] = N[a + 1]; nor[o + 2] = N[a + 2]; } }
  const flipI = (I) => { const o = I.slice(); for (let i = 0; i < o.length; i += 3) { const e = o[i + 1]; o[i + 1] = o[i + 2]; o[i + 2] = e; } return o; };

  /* ───── 자세 이름 ───── 총마다의 쥔 모양(예: 'rifle:g')은 PP.handSpec에 등록되면 이름으로 쓸 수 있다 */
  const POSE = {
    open: { f: [[0.3, 0.42, 0.24, 0.045], [0.4, 0.5, 0.28, 0.008], [0.47, 0.56, 0.31, -0.022], [0.53, 0.6, 0.33, -0.06]], t: [0.5, -0.52, 0.7, 0.08, 0.2, 0.24, -0.35, -0.3, 0.88] },
    flat: { f: [[0.03, 0.06, 0.03, 0.08], [0.03, 0.06, 0.03, 0.015], [0.04, 0.07, 0.04, -0.05], [0.06, 0.09, 0.05, -0.13]], t: [0.78, -0.24, 0.6, 0, 0.05, 0.06, -0.25, -0.4, 0.88] },
    grip: { f: [[0.16, 0.3, 0.16, 0.05], [0.98, 1.34, 0.62, 0.02], [1.06, 1.38, 0.64, -0.02], [1.12, 1.36, 0.66, -0.07]], t: [0.56, -0.56, 0.62, 0.1, 0.24, 0.28, -0.35, -0.55, 0.6] },
    support: { f: [[0.62, 0.8, 0.4, 0.07], [0.66, 0.86, 0.44, 0.02], [0.7, 0.9, 0.46, -0.03], [0.74, 0.9, 0.46, -0.09]], t: [0.82, -0.3, 0.5, 0.05, 0.18, 0.24, -0.35, -0.6, 0.55] },
    wrap: { f: [[0.92, 1.26, 0.6, 0.05], [0.98, 1.32, 0.62, 0.02], [1.06, 1.36, 0.64, -0.02], [1.12, 1.34, 0.66, -0.07]], t: [0.5, -0.66, 0.56, 0.15, 0.3, 0.34, -0.45, -0.4, 0.7] },
    fist: { f: [[1.46, 1.84, 1.05, 0.03], [1.5, 1.86, 1.05, 0.01], [1.52, 1.86, 1.05, -0.015], [1.52, 1.8, 1.05, -0.05]], t: [0.44, -0.62, 0.62, 0.16, 0.62, 0.72, -0.92, 0.16, 0.36] },
    point: { f: [[0.03, 0.09, 0.06, 0.02], [1.42, 1.68, 1.0, 0.01], [1.48, 1.72, 1.02, -0.015], [1.5, 1.68, 1.02, -0.05]], t: [0.44, -0.62, 0.62, 0.16, 0.56, 0.62, -0.92, 0.14, 0.38] }
  };
  const VEC = {}, vec = (pose) => (typeof pose === 'string' ? VEC[pose] || (POSE[pose] ? (VEC[pose] = pack(POSE[pose])) : VEC.open || (VEC.open = pack(POSE.open))) : pack(pose));
  PP.handSpec = (name, spec) => { VEC[name] = pack(spec); for (const k in TP) if (k.endsWith('|' + name)) delete TP[k]; };
  /* 쉬는 몸(뿌리 틀)에 붙인 손 [오른손, 왼손]: 자세·성별·품질·장갑마다 한 번만 셈한다 */
  const TP = {}, vv = V();
  function hand(sex, q, pose, gl) {
    q = q ? 1 : 0; gl = gl | 0; const key = sex + '|' + q + '|' + gl + '|' + pose; if (typeof pose === 'string' && TP[key]) return TP[key]; const t = tpl(q, gl), b = t.b, Z = RG.REST[sex], out = [];
    for (let s = 0; s < 2; s++) {
      const o = Object.assign({}, b, { pos: new Float32Array(b.n * 3), nor: new Float32Array(b.n * 3), si: b.si, idx: s ? b.idx : t.idxR || (t.idxR = flipI(b.idx)), kind: t.k5 || (t.k5 = new Uint8Array(b.n).fill(5)) }); write(t, vec(pose), s, sex, o.pos, o.nor); const qd = Z.q[B.hd[s]], pd = Z.p[B.hd[s]]; for (let i = 0; i < b.n; i++) { vv.fromArray(o.pos, i * 3).applyQuaternion(qd).add(pd).toArray(o.pos, i * 3); vv.fromArray(o.nor, i * 3).applyQuaternion(qd).toArray(o.nor, i * 3); }
      if (s) { const kk = t.siL || (t.siL = b.si.map((e, i) => (i % 4 === 0 ? B.hd[1] : i % 4 === 1 ? B.faT[1] : 0))); o.si = kk; } out[s] = o;
    }
    if (typeof pose === 'string') TP[key] = out; return out;
  }
  /* ───── 장갑 ───── 옷차림마다 정한다: 1 전술, 2 작업, 3 반장갑. 색 칸 [천, 덧댐, 손목 띠, -, 살, -, 손톱] */
  const GV = { 2: 3, 3: 1, 11: 1, 12: 1, 14: 1, 15: 2, 17: 1, 18: 1, 19: 2, 22: 3, 23: 2, 24: 3, 28: 1, 29: 2 }, GC = { 2: [64, 64, 58], 3: [72, 74, 64], 11: [50, 52, 56], 12: [46, 50, 56], 14: [92, 68, 50], 15: [128, 108, 80], 17: [84, 64, 50], 18: [62, 66, 72], 19: [150, 112, 66], 22: [74, 78, 86], 23: [138, 122, 96], 24: [66, 70, 76], 28: [96, 66, 48], 29: [122, 128, 104] };
  PP.gloveOf = (L) => GV[(L && L.outfit) | 0] || 0;
  PP.handPal = function (L, sk) { const g = PP.gloveOf(L), c = GC[L.outfit | 0] || [70, 72, 66], dk = c.map((v) => cl(g === 2 ? v * 0.62 : v * 0.55, 30, 224)), nail = sk.map((v, i) => mix(v, [236, 200, 188][i], 0.4)); return g ? [c, dk, dk.map((v) => v * 0.9), dk, sk, dk, nail] : [sk, sk, sk, sk, sk, sk, nail]; };
  /* 손의 틀을 나누어 짓는다(장갑마다 한 번): 한 번에 지으면 한 프레임이 막힌다 */
  PP.handS = function* (sex, q, pose, gl) { q = q ? 1 : 0; gl = gl | 0; const k = q + '|' + gl; if (!FL[k]) { const m = yield* buildS(q, gl); FL[k] = FL[k] || m; yield; } if (!ST[k]) { tpl(q, gl); yield; } return hand(sex, q, pose, gl); };
  PP.hand = hand; PP.HANDPOSE = POSE; PP.handKit = { tpl: tpl, write: write, vec: vec, pack: pack, flipI: flipI, KW: KW, KL: KL };
})();
