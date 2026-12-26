/* 잿빛 고리 · places13d — 폐차장.
   남쪽 정문에서 들어오면 왼쪽은 눌러 쌓은 차로 된 골목, 오른쪽은 간이 막사를 포갠 사무실과 타이어 마당, 안쪽은 자석 기중기와 파쇄동.
   골목 한 줄은 위에 널을 깔아 올라설 수 있고, 버려진 버스 두 대는 속을 지나갈 수 있다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX;
  const PAINT = [0x8f3a2a, 0x2f5f86, 0xc89a34, 0xcfcabc, 0x3c4348, 0x5f8088, 0x9a5f2c, 0x747a50, 0x2b4660, 0xa8a294], RUST = 0x7a4a30, IRON = 0x33373a, OCHRE = 0xc48f2c, DARK = 0x1b1e20, WOOD = 0x86684a, TYRE = 0x2a2c2e;

  /* 차 한 대의 껍데기: 옆모습대로 접은 판. h가 1.3이면 멀쩡한 높이, 0.6이면 눌린 차. yaw는 라디안, 길이는 z축이 기준 */
  function husk(K, x, y, z, yaw, h, c, o) {
    o = o || {}; const r = K.r, w = 0.86 + r() * 0.05, L = [[-2.1, 0.06], [-2.1, 0.52], [-1.05, 0.58], [-0.55, 1], [0.8, 1], [1.3, 0.58], [2.05, 0.5], [2.1, 0.06]], cs = Math.cos(yaw), sn = Math.sin(yaw), j = o.flat ? 0.09 : 0.03, S = [];
    for (const s of [-1, 1]) S.push(L.map((p, i) => { const v = s * (i === 3 || i === 4 ? w * 0.84 : w) + (r() - 0.5) * j, u = p[0] + (r() - 0.5) * j; return [x + u * sn + v * cs, y + p[1] * h + (i > 0 && i < 7 ? (r() - 0.5) * j : 0), z + u * cs - v * sn]; }));
    const A = S[0], B = S[1], up = [K.shade(c, 0.8), K.shade(c, 1.05), DARK, K.shade(c, 1.1), DARK, K.shade(c, 1.05), K.shade(c, 0.8)], p = G.tex(K.MET);
    for (let i = 0; i < 7; i++) K.face(A[i], B[i], B[i + 1], A[i + 1], i === 0 ? -sn : i === 6 ? sn : 0, i === 0 || i === 6 ? 0 : 1, i === 0 ? -cs : i === 6 ? cs : 0, i === 2 && o.hood ? RUST : up[i]);
    for (const q of [[A, -1], [B, 1]]) { const P = q[0], nx = q[1] * cs, nz = -q[1] * sn; K.face(P[0], P[1], P[6], P[7], nx, 0, nz, K.shade(c, 0.85)); K.face(P[1], P[2], P[5], P[6], nx, 0, nz, c); K.face(P[2], P[3], P[4], P[5], nx, 0, nz, K.shade(c, o.flat ? 0.5 : 0.92));
      if (!o.flat) { const V = (u, t) => { const a = P[2], b = P[5], m = P[3], n = P[4], lo = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * (0.08 + u * 0.84)), hi = [0, 1, 2].map((i) => m[i] + (n[i] - m[i]) * (0.04 + u * 0.92)); return [0, 1, 2].map((i) => lo[i] + (hi[i] - lo[i]) * t + (i === 0 ? nx : i === 2 ? nz : 0) * 0.015); }; for (const e of [[0, 0.46], [0.53, 1]]) K.face(V(e[0], 0.1), V(e[1], 0.1), V(e[1], 0.88), V(e[0], 0.88), nx, 0, nz, DARK); } }
    if (!o.flat) { for (const e of [[0, -1], [7, 1]]) { const a = A[e[0]], b = B[e[0]], f = e[1] * 0.07; K.beam([a[0] + sn * f, y + 0.24 * h, a[2] + cs * f], [b[0] + sn * f, y + 0.24 * h, b[2] + cs * f], 0.13, 0x8d9294, 0.16); }                  // 앞뒤 범퍼
      for (const q of [[A, -1], [B, 1]]) for (const t of [0.17, 0.82]) { const P = q[0], c0 = [0, 2].map((i) => P[0][i] + (P[7][i] - P[0][i]) * t), n0 = q[1] * cs * 0.02, n2 = -q[1] * sn * 0.02, V = (u, v) => [c0[0] + sn * u + n0, y + v * h, c0[1] + cs * u + n2]; K.face(V(-0.4, 0.07), V(0.4, 0.07), V(0.27, 0.36), V(-0.27, 0.36), n0, 0, n2, 0x121314); } }      // 바퀴집
    if (o.under) K.face(A[0], B[0], B[7], A[7], 0, -1, 0, 0x2a2623);
    if (!o.flat) for (const e of [[6, 7, 1, 0xd8d2b8], [1, 0, -1, 0x7a2c22]]) for (const s of [0.06, 0.74]) { const V = (a, b) => [0, 1, 2].map((i) => { const u = A[e[0]][i] + (B[e[0]][i] - A[e[0]][i]) * a, d = A[e[1]][i] + (B[e[1]][i] - A[e[1]][i]) * a; return u + (d - u) * b + (i === 0 ? sn : i === 2 ? cs : 0) * e[2] * 0.015; }); K.face(V(s, 0.12), V(s + 0.2, 0.12), V(s + 0.2, 0.45), V(s, 0.45), sn * e[2], 0, cs * e[2], e[3]); }      // 앞뒤 등
    G.tex(p);
  }
  /* 땅에 버려진 차: 바퀴가 빠져 주저앉았다. 엄폐물 */
  function wreck(K, x, z, ax, o) {
    const g = K.g(x, z), c = (o && o.c) || K.pick(PAINT), yaw = (ax ? 1.5708 : 0) + (K.r() - 0.5) * 0.12 + (K.r() < 0.5 ? 3.1416 : 0); husk(K, x, g + 0.12, z, yaw, 1.32, c, o);
    const p = G.tex(K.MET); for (const a of [-1, 1]) for (const b of [-1, 1]) K.deco(x + (ax ? a * 1.35 : b * 0.72), g - 0.1, z + (ax ? b * 0.72 : a * 1.35), ax ? 0.55 : 0.2, 0.42, ax ? 0.2 : 0.55, 0x1d1f21); G.tex(p);
    const u = ax ? 2.05 : 0.86, v = ax ? 0.86 : 2.05; K.sol(x - u, x + u, g - 0.2, g + 0.9, z - v, z + v); const m = ax ? 0.95 : 0.76, n = ax ? 0.76 : 0.95; K.sol(x - m, x + m, g + 0.9, g + 1.42, z - n, z + n);
  }
  /* 눌러 쌓은 더미: n대. top을 주면 꼭대기 높이를 거기에 맞춘다 */
  function stack(K, x, z, ax, n, top) {
    const g = K.g(x, z) - 0.05, r = K.r; let y = g; const hs = []; for (let i = 0; i < n; i++) hs.push(0.56 + r() * 0.16); const sum = hs.reduce((a, b) => a + b, 0), k = top === undefined ? 1 : (top - g) / sum;
    for (let i = 0; i < n; i++) { const h = hs[i] * k, e = top === undefined ? 0.16 : 0.06; husk(K, x + (r() - 0.5) * e, y, z + (r() - 0.5) * e, (ax ? 1.5708 : 0) + (r() - 0.5) * 0.09 + (r() < 0.5 ? 3.1416 : 0), h, K.shade(K.pick(PAINT), 0.75 + r() * 0.3), { flat: true }); y += h * 0.985; }
    const u = ax ? 2.1 : 0.95, v = ax ? 0.95 : 2.1, p = G.tex(T.rock); K.box(x, g - 0.1, z, ax ? 3.7 : 1.45, y - g - 0.3, ax ? 1.45 : 3.7, 0x37322e, false); G.tex(p); K.sol(x - u, x + u, g - 0.3, y, z - v, z + v); return y;
  }
  /* 타이어 탑: 두 개씩 어긋나게 */
  function tyres(K, x, z, n) {
    const g = K.g(x, z), r = K.r, p = G.tex(T.rock); let y = g - 0.03, ox = 0, oz = 0;
    for (let i = 0; i < n; i += 2) { const h = Math.min(2, n - i) * 0.24; ox = (r() - 0.5) * 0.14; oz = (r() - 0.5) * 0.14; K.cyl(x + ox, y, z + oz, 0.5, 0.47, h * 0.94, 8, K.shade(TYRE, 0.85 + r() * 0.5), r() * 3); y += h; }
    K.cyl(x + ox, y - 0.03, z + oz, 0.25, 0.25, 0.03, 6, 0x0c0d0e); K.sol(x - 0.44, x + 0.44, g - 0.1, y, z - 0.44, z + 0.44); G.tex(p);
  }
  /* 눌러 만든 쇳덩이 */
  function bale(K, x, z, y, s) {
    const g = y === undefined ? K.g(x, z) : y, r = K.r, c = K.shade(K.pick(PAINT), 0.7), p = G.tex(T.rock); s = s || 1.15; K.box(x, g - (y === undefined ? 0.1 : 0), z, s, s * 0.92 + (y === undefined ? 0.1 : 0), s, c); G.tex(K.MET);
    K.deco(x + (r() - 0.5) * 0.4, g + s * 0.2, z, s * 0.45, s * 0.3, s + 0.03, K.shade(K.pick(PAINT), 0.8)); K.deco(x, g + s * 0.45, z + (r() - 0.5) * 0.4, s + 0.03, s * 0.25, s * 0.4, K.shade(K.pick(PAINT), 0.8)); G.tex(p); return g + s * 0.92;
  }
  /* 버스 껍데기: 속을 지나갈 수 있다. 앞은 +쪽. 문 쪽(v+)에 문 둘, 반대쪽은 찢긴 틈, 뒤는 통째로 떨어져 나갔다 */
  function bus(K, x, z, ax, c, band, name) {
    const g = Math.max(K.g(x, z), K.g(x + (ax ? 4 : 0), z + (ax ? 0 : 4)), K.g(x - (ax ? 4 : 0), z - (ax ? 0 : 4))) - 0.02, F = g + 0.36, prev = G.tex(K.MET), r = K.r;
    const B = (u0, u1, y0, y1, v0, v1, col, solid) => (ax ? K.span(x + u0, x + u1, g + y0, g + y1, z + v0, z + v1, col, solid) : K.span(x + v0, x + v1, g + y0, g + y1, z + u0, z + u1, col, solid));
    B(-5, 5, -0.4, 0.36, -1.2, 1.2, 0x4a4d50); if (ax) K.deck(x - 5, x + 5, z - 1.2, z + 1.2, F); else K.deck(x - 1.2, x + 1.2, z - 5, z + 5, F);
    const side = (v, gaps) => {
      const s = v > 0 ? 1 : -1, v0 = v - 0.05, v1 = v + 0.05; let cur = -5;
      for (const q of gaps.concat([[5, 5]])) { if (q[0] - cur > 0.05) { B(cur, q[0], 0.1, 1.25, v0, v1, K.shade(c, 0.95 + r() * 0.1)); B(cur, q[0], 0.98, 1.16, s > 0 ? v1 : v0 - 0.02, s > 0 ? v1 + 0.02 : v0, band, false); const m = Math.max(1, Math.round((q[0] - cur) / 1.5)); for (let i = 0; i <= m; i++) { const u = cur + 0.06 + ((q[0] - cur - 0.12) * i) / m; B(u - 0.06, u + 0.06, 1.25, 2.2, v0, v1, K.shade(c, 0.8)); } } cur = q[1]; }
      B(-5, 5, 2.2, 2.9, v0, v1, c);
    };
    side(1.25, [[-1.0, 0.4], [3.4, 4.7]]); side(-1.25, [[-3.6, -2.2]]);
    B(-5, 5, 2.9, 3.0, -1.32, 1.32, K.shade(c, 0.85)); if (ax) K.ceil(x, g + 2.9, z, 10, 2.5, 0x8a8880); else K.ceil(x, g + 2.9, z, 2.5, 10, 0x8a8880);
    B(4.95, 5.05, 0.1, 1.3, -1.25, 1.25, c); B(4.95, 5.05, 2.35, 2.9, -1.25, 1.25, c); B(5.05, 5.12, 0.25, 0.5, -1.2, 1.2, 0x55595c, false); for (const s of [-1, 1]) { B(5.05, 5.1, 0.62, 0.86, s * 0.9 - 0.2, s * 0.9 + 0.2, 0xd8d2b8, false); B(4.95, 5.05, 1.3, 2.35, s * 1.2 - 0.06, s * 1.2 + 0.06, K.shade(c, 0.8)); }
    for (const u of [-1.5, 0.1, 1.5, 2.8]) { B(u - 0.25, u + 0.2, 0.36, 0.8, -1.15, -0.3, 0x3f5a66); B(u + 0.12, u + 0.22, 0.8, 1.35, -1.15, -0.3, 0x3f5a66, false); } B(-4.7, -3.9, 0.36, 0.86, -1.15, 0.0, 0x6a4a34);
    for (const u of [-3.0, 2.6]) for (const v of [-1.18, 1.18]) { if (u > 0 || v < 0) { if (ax) K.wheel(x + u, g + 0.36, z + v, true, 0.46, 0.3, 0x1d1f21, 0x6a6e70); else K.wheel(x + v, g + 0.36, z + u, false, 0.46, 0.3, 0x1d1f21, 0x6a6e70); } }
    K.sign(name, x + (ax ? 5.06 : 0), g + 2.44, z + (ax ? 0 : 5.06), ax ? 'e' : 's', 1.7, 0.36, 0x16181a, 0xe2c878); if (ax) K.foot(x - 5.2, x + 5.2, z - 1.4, z + 1.4); else K.foot(x - 1.4, x + 1.4, z - 5.2, z + 5.2); G.tex(prev); return F;
  }

  /* 자석 기중기: 궤도 위에 앉은 몸통과 위로 뻗은 격자 팔. 끝에 매단 자석이 차 한 대를 물고 있다 */
  function crane(K, x, z) {
    const g = K.g(x, z), prev = G.tex(K.MET), Y = (v) => g + v;
    for (const s of [-1, 1]) { K.box(x, Y(0.1), z + s * 1.65, 4.6, 0.95, 0.85, IRON); for (const e of [-1, 1]) K.wheel(x + e * 2.3, Y(0.58), z + s * 1.65, true, 0.48, 0.85, 0x26292b); for (let i = -2; i <= 2; i++) K.deco(x + i * 0.95, Y(0.3), z + s * 2.09, 0.36, 0.36, 0.05, 0x5a5f62); }
    K.box(x, Y(0.3), z, 3.0, 0.7, 2.5, 0x4a4f52); K.cyl(x, Y(1.0), z, 1.2, 1.2, 0.3, 10, 0x2c3032); K.box(x + 0.7, Y(1.3), z, 4.0, 2.1, 2.9, OCHRE); K.box(x + 3.1, Y(1.2), z, 1.0, 1.7, 3.1, 0x3c4144); K.box(x + 0.9, Y(3.4), z + 0.6, 1.6, 0.35, 1.0, 0x55595a, false);
    K.box(x - 1.95, Y(1.3), z + 0.95, 1.5, 2.2, 1.1, OCHRE); K.box(x - 2.2, Y(2.15), z + 0.95, 1.06, 1.05, 1.14, DARK, false); K.sign('15톤', x + 0.9, Y(1.9), z + 1.46, 's', 1.8, 0.8, null, 0x23272a); K.sign('팔 밑에 서지 마시오', x + 0.7, Y(1.44), z + 1.46, 's', 2.6, 0.34, null, 0x23272a); K.sign('15톤', x + 0.9, Y(1.9), z - 1.46, 'n', 1.8, 0.8, null, 0x23272a);
    const A = [x - 1.5, Y(1.9), z - 0.35], H = [x - 9.0, Y(24.5), z - 2.6], w = [H[0] - A[0], H[1] - A[1], H[2] - A[2]], l = Math.hypot(w[0], w[1], w[2]); for (let i = 0; i < 3; i++) w[i] /= l; const m = Math.hypot(w[0], w[2]), u = [-w[2] / m, 0, w[0] / m], v = [w[1] * u[2], w[2] * u[0] - w[0] * u[2], -w[1] * u[0]];
    const wd = (t) => (t < 0.14 ? 0.25 + (t / 0.14) * 0.4 : t > 0.84 ? 0.65 - ((t - 0.84) / 0.16) * 0.42 : 0.65), at = (t, a, b) => { const s = wd(t); return [0, 1, 2].map((i) => A[i] + w[i] * l * t + (u[i] * a + v[i] * b) * s); };
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const q of [[0, 0.14], [0.14, 0.84], [0.84, 1]]) K.beam(at(q[0], a, b), at(q[1], a, b), 0.15, OCHRE);
    const n = 13; for (let i = 0; i < n; i++) { const p = 0.05 + (i / n) * 0.92, q = 0.05 + ((i + 1) / n) * 0.92, s = i % 2 ? 1 : -1; for (const e of G.isQuest ? [1] : [-1, 1]) { K.beam(at(p, -s, e), at(q, s, e), 0.075, 0xa87822); K.beam(at(p, e, -s), at(q, e, s), 0.075, 0xa87822); } }
    const top = [x + 1.6, Y(7.6), z - 0.1]; for (const s of [-1, 1]) { K.beam([x + 0.2, Y(3.3), z + s * 1.1], [top[0], top[1], z + s * 0.35], 0.17, IRON); K.beam([x + 2.6, Y(3.3), z + s * 1.1], [top[0], top[1], z + s * 0.35], 0.13, IRON); K.beam([top[0], top[1], z + s * 0.35], at(0.98, s, 1), 0.05, 0x24282a); }
    K.beam([H[0], H[1], H[2] - 0.35], [H[0], H[1], H[2] + 0.35], 0.7, 0x3a3e41); const mx = H[0] - 0.2, my = Y(9.2), mz = H[2]; for (const s of [-1, 1]) K.beam([mx + s * 0.18, H[1], mz], [mx + s * 0.1, my + 1.3, mz], 0.055, 0x24282a);
    K.box(mx, my + 0.95, mz, 0.5, 0.4, 0.4, IRON, false); for (const s of [0, 1, 2]) { const a = s * 2.094; K.beam([mx, my + 0.95, mz], [mx + Math.cos(a) * 1.0, my + 0.45, mz + Math.sin(a) * 1.0], 0.07, IRON); } K.cyl(mx, my, mz, 1.3, 1.2, 0.45, 12, 0x3a3e41); K.cyl(mx, my + 0.02, mz, 1.33, 1.33, 0.14, 12, OCHRE); K.ceil(mx, my, mz, 1.8, 1.8, 0x1e2022);
    husk(K, mx, my - 1.3, mz, 0.7, 1.28, 0xc4c0b2, { under: true }); K.foot(x - 2.8, x + 3.6, z - 2.2, z + 2.2); G.tex(prev); return [mx, mz];
  }

  G.place(function () {
    const P = G.poiById.scrap, K = G.kit13(P), prev = G.tex(T.plaster), r = K.r;
    /* 정문: 쇠기둥 둘 위에 가로보, 그 위에 차 한 대를 얹어 간판으로 삼았다 */
    for (const x of [-9.6, -0.6]) { G.tex(K.MET); K.gb(x, -0.3, 27.4, 0.5, 5.4, 0.5, 0x55595a); K.gb(x, 0, 27.4, 0.8, 0.5, 0.8, 0x8a8880); }
    { const y = K.g(-5, 27.4) + 5.0; K.box(-5.1, y, 27.4, 9.6, 0.4, 0.5, OCHRE); K.sign('재너머 폐차장|고철 · 부속 · 헌 차 삽니다', -5.1, y - 1.25, 27.52, 's', 6.4, 1.25, 0x23384a, 0xe9e4d6, { board: 0x2c2f31, st: 'edge' }); K.sign('나가는 길', -5.1, y - 0.75, 27.26, 'n', 2.6, 0.6, 0x23384a, 0xe9e4d6, { board: 0x2c2f31 }); husk(K, -5.1, y + 0.4, 27.4, 1.4, 1.32, 0xc89a34, { under: true }); for (const s of [-1, 1]) K.wheel(-5.1 + s * 1.35, y + 0.62, 27.4 + 0.75, true, 0.32, 0.2, 0x1d1f21, 0x8a8e90); }
    K.fence(-22, 27.6, -9.9, 27.6, 2.3, [0x7c8488, 0x8a5f48, 0x6a7478], [2]); K.fence(-0.3, 27.6, 18, 27.6, 2.3, [0x7c8488, 0x8a5f48, 0x6a7478], [4]); K.fence(-27.6, -13, -27.6, 17, 2.3, [0x7c8488, 0x8a5f48, 0x6a7478], [3, 8]); K.fence(-15, -27.2, 13, -27.2, 2.3, [0x7c8488, 0x8a5f48, 0x6a7478], [2, 6, 7]); K.fence(27.4, -4, 27.4, 15, 2.3, [0x7c8488, 0x8a5f48, 0x6a7478], [1, 5]);

    /* 차 골목: 네 줄. 둘째 줄 가운데는 널을 깔아 위로 다닌다. 줄마다 끊긴 자리를 어긋나게 두어 가로로도 빠진다 */
    const ROW = [[-24.0, [[-9.6, 3], [-5.2, 4], [1.4, 3], [5.8, 5], [12.6, 2]]], [-19.4, [[-10.4, 4], [-3.4, 5], [1.0, 3], [8.0, 3], [12.4, 4], [16.8, 2]]], [-10.6, [[-6.6, 2], [-2.2, 4], [4.6, 3], [9.0, 4], [15.6, 3]]]];
    for (const q of ROW) for (const e of q[1]) stack(K, q[0], e[0], false, e[1]);
    { const x = -15.0, H = 2.86; for (const z of [-2.6, 1.7, 6.0]) stack(K, x, z, false, 4, H); G.tex(T.wood); for (let i = 0; i < 9; i++) K.box(x + (r() - 0.5) * 0.1, H - 0.02, -4.05 + i * 1.44, 2.1 + r() * 0.3, 0.1, 1.36, i % 2 ? WOOD : 0x75593e, false);
      K.sol(x - 1.0, x + 1.0, 0, H + 0.08, -4.8, 8.2); K.deck(x - 1.0, x + 1.0, -4.8, 8.2, H + 0.08); K.steps(x, 8.2 + 0.34 * 12, 'n', K.g(x, 12), H + 0.08, 1.5, WOOD); stack(K, x, 16.2, true, 2); stack(K, x + 0.2, -11.6, true, 3);
      G.tex(T.ribbed); K.box(x - 1.02, H + 0.08, 1.2, 0.08, 1.0, 3.6, 0x8a5f48); K.box(x + 1.02, H + 0.08, -2.6, 0.08, 1.0, 2.6, 0x7c8488); K.box(x, H + 0.08, -4.72, 1.8, 0.95, 0.08, 0x6a7478); tyres(K, -24.0, 9.2, 4); K.loot(x, -3.6, H + 0.1, 2); K.loot(x - 0.2, 5.0, H + 0.1); }
    K.loot(-21.7, 3.8); K.loot(-12.8, 13.0); K.loot(-21.8, -7.6, undefined, 2);
    K.sign('3열|앞바퀴 굴림', -10.6 + 0.97, 1.0, 9.0, 'e', 1.3, 0.6, 0xc89a34, 0x1c1c1c); K.sign('2열|짐차', -9.63, 1.0, -2.2, 'e', 1.3, 0.6, 0xc89a34, 0x1c1c1c);

    /* 버스 둘 */
    const f1 = bus(K, 5.6, 4.6, false, 0xb8a878, 0x2f5f86, '7 · 읍내'); K.loot(5.9, 1.2, f1); const f2 = bus(K, -18.6, -18.2, true, 0x5f8088, 0xcfcabc, '항구 급행'); K.loot(-19.6, -17.8, f2, 2);
    G.tex(T.wood); K.box(7.35, K.g(7.3, 4.3), 4.3, 0.7, 0.2, 1.3, WOOD, false);
    /* 기중기, 압착기, 쇳덩이 */
    crane(K, -1.6, -13.2);
    { const x = -6.4, z = -22.4, g = Math.max(K.g(x - 3, z), K.g(x + 3, z)); G.tex(K.MET); K.box(x, g - 0.5, z, 8.4, 0.56, 3.2, 0x4a4f52); for (const s of [-1, 1]) { K.box(x + 0.6, g + 0.06, z + s * 1.35, 7.0, 1.55, 0.42, 0x3f6f78); for (let i = 0; i < 4; i++) K.deco(x - 2.2 + i * 1.9, g + 0.06, z + s * 1.6, 0.2, 1.55, 0.12, 0x2c4e55); } K.box(x - 3.4, g + 0.06, z, 1.4, 1.9, 2.9, 0x3f6f78); K.box(x - 2.4, g + 0.1, z, 0.7, 1.4, 2.2, 0x9aa0a2); K.box(x - 4.6, g + 0.4, z, 1.2, 0.7, 0.7, 0x9aa0a2);
      for (const s of [-1, 1]) K.box(x + 0.8, g + 1.6, z + s * 1.35, 0.9, 1.9, 0.42, OCHRE); K.box(x + 0.8, g + 3.2, z, 1.1, 0.8, 3.2, OCHRE); K.box(x + 0.8, g + 2.5, z, 0.8, 0.7, 2.2, 0x3a3e41); K.sign('압착기|손 넣지 마시오', x + 0.2, g + 0.5, z + 1.67, 's', 2.4, 0.86, 0xd8b23c, 0x1c1c1c, { st: 'warn' }); K.loot(x + 2.6, z, undefined, 2); }
    for (const q of [[0.6, -21.4], [1.9, -21.6], [1.2, -23.0], [3.4, -24.6], [-12.6, -23.2], [-13.9, -23.0], [2.8, -6.4], [4.0, -6.0], [-7.4, -9.6], [-6.2, -9.9]]) { const t = bale(K, q[0], q[1]); if (q[1] === -21.6 || q[0] === -13.9 || q[0] === 4.0) bale(K, q[0] - 0.2, q[1] + 0.1, t, 1.05); }

    /* 파쇄동: 큰 문 둘, 안에 물어뜯는 기계, 벽을 뚫고 나간 이송대 끝에 쇳조각 산 */
    const hall = K.bld({ x: 13.2, z: -16.0, w: 16, d: 11, n: 1, h: 6.4, wall: 0xa9b4b6, base: 0xa9b4b6, trim: 0x55595a, tex: T.ribbed, floor: 0x8a867c, roof: 'gable', roofC: 0x7a4a36, use: 'bare', furnish: false, loot: 0, extras: false, chimney: false, canopy: false, doors: [{ s: 'w', c: 1.8, w: 3.6, h: 4.0 }, { s: 's', c: -3.6, w: 4.2, h: 4.2 }, { s: 'n', c: 4.0, w: 1.4 }, { s: 'e', c: 3.2, w: 1.5, h: 2.3 }], win: { w: 2.4, h: 1.0, sill: 4.5, gap: 4.2, sides: 'ns' } });
    { const q = G.indoor(true), y = hall.y + 0.04, x = 14.6, z = -17.0, TEAL = 0x3f6f78; G.tex(K.MET); K.box(x, y, z, 4.6, 2.1, 2.6, TEAL); K.box(x, y + 0.5, z + 1.31, 2.6, 1.1, 0.04, DARK, false); for (let i = 0; i < 4; i++) K.box(x - 0.9 + i * 0.6, y + 0.55, z + 1.36, 0.16, 1.0, 0.1, 0x8a9092, false);
      const a = [[-2.3, -1.3], [2.3, -1.3], [2.3, 1.3], [-2.3, 1.3]], b = a.map((p) => [p[0] * 1.24, p[1] * 1.5]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, V = (p, h) => [x + p[0], y + h, z + p[1]], n = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]; K.face(V(a[i], 2.1), V(a[j], 2.1), V(b[j], 3.7), V(b[i], 3.7), n[0], -0.3, n[1], OCHRE); K.face(V(a[i], 2.1), V(a[j], 2.1), V(b[j], 3.7), V(b[i], 3.7), -n[0], 0.3, -n[1], K.shade(OCHRE, 0.7)); } K.sol(x - 2.5, x + 2.5, y + 2.1, y + 3.7, z - 1.6, z + 1.6); husk(K, x, y + 2.75, z, 1.5708, 1.3, 0x8f3a2a, { hood: true });
      { const t = bale(K, 16.6, -11.5, y, 1.1); bale(K, 15.3, -11.4, y, 1.1); bale(K, 16.2, -11.5, t, 1.0); bale(K, 6.4, -20.6, y, 1.15); } G.tex(K.MET);
      K.sign('오늘 부순 차 47대|사고 없는 날 0일', 9.4, y + 2.5, hall.z0 + 0.27, 's', 3.4, 1.15, 0x274036, 0xe9e4d6, { board: WOOD }); K.sign('떨어지는 쇠 조심', hall.x1 - 0.27, y + 3.0, -16.0, 'w', 2.4, 0.5, 0xd8b23c, 0x1c1c1c, { board: true });
      for (const e of [[18.4, -13.9], [19.3, -14.6]]) K.barrel(e[0], e[1], K.pick([0x3f7390, OCHRE, 0x6a4a30]), y); G.tex(T.ribbed); for (const e of [7.0, 8.3]) K.box(e, y, -11.2, 1.1, 1.5, 0.7, 0x5f7074); G.tex(T.rock); K.cyl(7.0, y + 1.5, -11.2, 0.42, 0.2, 0.3, 7, 0x7a5238); K.cyl(8.3, y + 1.5, -11.2, 0.42, 0.2, 0.22, 7, 0x9aa0a2); G.tex(K.MET);
      
      K.beam([x + 2.2, y + 1.2, z], [hall.x1, y + 3.0, z], 0.95, IRON, 0.4); K.box(x + 4.2, y, z, 0.3, 1.6, 0.9, IRON); K.box(x - 1.2, y, z + 3.4, 0.9, 1.15, 0.6, 0x55666a); K.box(x - 1.2, y + 1.15, z + 3.4, 0.7, 0.08, 0.4, OCHRE, false); for (const s of [-3.4, 4.6]) K.box(x + s - 1.4, y + 5.4, -16, 0.28, 0.4, 10.6, OCHRE, false); K.beam([11.2, y + 5.4, -14.6], [11.2, y + 3.2, -14.6], 0.06, 0x24282a); K.box(11.2, y + 2.7, -14.6, 0.7, 0.5, 0.5, IRON, false);
      K.box(19.8, y, -20.4, 1.2, 1.9, 1.6, 0x6a5a48); K.box(12.6, y, -20.9, 3.0, 0.95, 0.8, WOOD); for (const e of [[11.6, 0.5], [12.7, 0.4], [13.6, 0.55]]) K.box(e[0], y + 0.95, -20.9, 0.5, e[1], 0.5, K.pick([0x5a5f62, 0x3c4144, 0x7a4a30]), false); G.tex(prev); G.indoor(q);
      wreck(K, 8.0, -19.2, false, { hood: true, c: 0xcfcabc }); K.loot(17.0, -19.4, undefined, 2); K.loot(11.2, -12.6); K.loot(8.6, -15.6); }
    { const y = hall.y + 3.05, z = -17.0, x = hall.x1; G.tex(K.MET); K.beam([x - 0.1, y, z], [x + 6.6, y + 2.3, z], 0.95, IRON, 0.22); for (const s of [-1, 1]) K.beam([x - 0.1, y + 0.2, z + s * 0.52], [x + 6.6, y + 2.5, z + s * 0.52], 0.07, OCHRE, 0.32); K.box(x + 0.1, y - 0.5, z, 0.3, 1.5, 1.5, 0x55595a); for (const s of [-1, 1]) K.beam([x + 3.6, K.g(x + 3.6, z) - 0.2, z + s * 1.0], [x + 3.6, y + 1.2, z + s * 0.4], 0.16, 0x55595a); K.sol(x + 3.4, x + 3.8, K.g(x + 3.6, z), y + 1.2, z - 1, z + 1);
      G.tex(T.rock); for (const q of [[28.0, -17.0, 3.8, 3.2, 0x7a5238], [24.6, -12.4, 2.3, 1.5, 0x6a4c3a], [26.8, -22.0, 2.0, 1.2, 0x7c6a58]]) { const g = K.g(q[0], q[1]) - 0.4; K.cyl(q[0], g, q[1], q[2], q[2] * 0.52, q[3] * 0.6 + 0.4, 10, q[4], r()); K.cyl(q[0] + 0.1, g + q[3] * 0.6 + 0.38, q[1], q[2] * 0.52, 0.25, q[3] * 0.4, 8, K.shade(q[4], 1.1), r()); K.round(q[0], q[1], q[2] * 0.84, g, g + 0.4 + q[3] * 0.4); K.round(q[0], q[1], q[2] * 0.5, g + 0.4 + q[3] * 0.4, g + 0.4 + q[3] * 0.8); G.tex(K.MET); for (let i = 0; i < 6; i++) { const a = r() * 6.28, d = q[2] * (0.5 + r() * 0.35); K.deco(q[0] + Math.cos(a) * d, g + 0.4 + q[3] * (0.62 - d / q[2] * 0.5) , q[1] + Math.sin(a) * d, 0.3 + r() * 0.5, 0.25, 0.3 + r() * 0.4, K.pick(PAINT)); } G.tex(T.rock); } K.loot(23.0, -9.6); }
    K.sign('파쇄동', hall.x - 3.6, hall.y + 4.7, hall.z1 + 0.05, 's', 3.4, 1.05, 0x23384a, 0xe9e4d6, { board: 0x2c2f31 }); K.sign('귀마개|꼭 끼시오', hall.x0 - 0.03, hall.y + 1.4, -17.9, 'w', 1.3, 0.8, 0xd8b23c, 0x1c1c1c, { st: 'warn' });

    /* 사무실: 간이 막사를 두 층으로 포갰다. 옆 막사의 지붕이 마루 노릇을 한다 */
    const off = K.bld({ x: 12.6, z: 18.6, w: 9.4, d: 5.6, n: 2, h: 2.7, wall: 0xd0a040, base: 0x3f7390, trim: 0x3c4144, tex: T.ribbed, roof: 'flat', parapet: 0.3, access: false, roofC: 0x6d7478, use: ['office', 'home'], loot: 1, stair: 'nw', chimney: false, doors: [{ s: 'w', c: 0.8 }, { s: 's', c: 2.6 }, { s: 'e', c: 0.6, f: 1, w: 1.3 }], win: { w: 1.5, h: 1.1, sill: 0.95, gap: 3.0 } });
    const cab = K.bld({ x: 20.2, z: 18.6, w: 5.6, d: 5.6, n: 1, h: 2.7, y: off.y, wall: 0xb0b8ba, base: 0xb0b8ba, trim: 0x3c4144, tex: T.ribbed, roof: 'flat', parapet: 0, access: false, roofC: 0x6d7478, use: 'store', loot: 1, chimney: false, extras: false, stair: false, doors: [{ s: 's', c: -0.8 }, { s: 'n', c: 0.8 }], win: { w: 1.4, h: 1.0, sill: 1.0, gap: 2.8, sides: 'e' } });
    G.tex(K.MET); for (const x of [off.x0, off.x, off.x1]) for (const z of [off.z0, off.z1]) K.box(x, off.y - 0.2, z, 0.26, 5.6, 0.26, 0x3c4144, false); for (const z of [off.z0, off.z1]) K.box(off.x, off.y + 2.62, z, 9.6, 0.2, 0.22, 0x3c4144, false); for (const e of [[cab.x1, cab.z0], [cab.x1, cab.z1]]) K.box(e[0], off.y - 0.2, e[1], 0.26, 3.0, 0.26, 0x3c4144, false);
    K.rail(cab.x0 + 0.2, cab.z0 + 0.06, cab.x1 - 0.06, cab.z0 + 0.06, cab.top, 0x3c4144, 0.95); K.rail(cab.x1 - 0.06, cab.z0 + 0.06, cab.x1 - 0.06, 17.9, cab.top, 0x3c4144, 0.95); K.rail(cab.x1 - 0.06, 19.4, cab.x1 - 0.06, cab.z1 - 0.06, cab.top, 0x3c4144, 0.95);
    { const g = K.g(cab.x1 + 0.7, 22.6), n = Math.ceil((cab.top - g) / 0.25); G.tex(T.steel); K.stair(cab.x1 + 0.64, 19.3 + n * 0.3, 'n', g, cab.top, 1.1, 0x5a6266, { rail: 1, bot: { b: cab.id, f: 0, to: [cab.x1 - 0.7, 18.6] } }); G.tex(T.steel); K.slab(cab.x1 - 0.02, cab.x1 + 1.2, cab.top - 0.12, cab.top, 18.0, 19.31, 0x5a6266, IRON); G.tex(K.MET); K.box(cab.x1 + 1.08, g - 0.2, 18.1, 0.12, cab.top - g + 0.1, 0.12, IRON); K.rail(cab.x1 + 0.05, 18.05, cab.x1 + 1.15, 18.05, cab.top, 0x3c4144, 0.95); } K.rail(cab.x0 + 0.2, cab.z1 - 0.06, cab.x1 - 0.06, cab.z1 - 0.06, cab.top, 0x3c4144, 0.95); K.loot(cab.x + 1.4, cab.z - 1.2, cab.top + 0.05, 2);
    G.tex(T.wood); K.box(cab.x + 0.2, cab.top + 0.02, cab.z + 1.8, 1.8, 0.42, 0.6, WOOD); G.tex(T.cloth === undefined ? T.plaster : T.cloth); { const y = cab.top; for (const e of [[18.4, 16.2], [22.6, 16.2], [18.4, 19.2], [22.6, 19.2]]) K.box(e[0], y, e[1], 0.07, 2.3, 0.07, 0x55595a, false); K.quad([18.2, y + 2.35, 16.0], [18.2, y + 2.2, 19.4], [22.8, y + 2.2, 19.4], [22.8, y + 2.35, 16.0], 0x2f5f86, true); }      // 볕 가리개
    K.sign('사무실|헌 차 · 고철 삽니다', off.x0 - 0.03, off.y + 3.0, 18.4, 'w', 3.2, 0.95, 0x23384a, 0xe9e4d6, { board: 0x2c2f31, st: 'edge' }); K.sign('부속 창고', 21.0, off.y + 2.28, cab.z0 - 0.03, 'n', 1.7, 0.36, 0x23384a, 0xe9e4d6, { board: 0x2c2f31 });
    /* 저울과 개집, 간이 뒷간 */
    G.tex(T.steel); K.box(-3.2, -0.2, 20.4, 3.2, 0.26, 7.4, 0x7a8082, false); G.tex(K.MET); for (const s of [-1, 1]) K.box(-3.2 + s * 1.7, -0.2, 20.4, 0.14, 0.3, 7.4, OCHRE, false); K.post('저울|올라서서 멈추시오', 1.6, 20.6, 'w', 1.5, 0.8, 1.2, 0xd8b23c, 0x1c1c1c, { st: 'warn' });
    { const x = 3.6, z = 23.8, g = K.g(x, z); G.tex(T.wood); K.box(x, g, z, 1.3, 0.85, 1.1, 0x7a5638); K.box(x - 0.66, g + 0.05, z, 0.03, 0.6, 0.5, DARK, false); K.gable(x - 0.8, x + 0.8, z - 0.7, z + 0.7, g + 0.85, 0.45, true, 0x8a3f2c, T.wood, undefined, true); K.sign('뭉치', x - 0.68, g + 0.68, z, 'w', 0.5, 0.18, null, 0xe9e4d6); }
    { const x = 24.4, z = 9.6, g = K.g(x, z); G.tex(K.MET); K.box(x, g - 0.2, z, 1.3, 2.5, 1.3, 0x3f7390); K.box(x - 0.66, g + 0.1, z, 0.04, 1.9, 0.8, 0xcfcabc, false); K.box(x, g + 2.3, z, 1.45, 0.16, 1.45, 0xcfcabc, false); }

    /* 타이어 마당: 탑으로 두른 네모난 울과 가운데 산더미 */
    for (const q of [[10.6, -0.4, 5], [11.6, -0.6, 7], [12.6, -0.3, 4], [15.8, -0.5, 6], [16.8, -0.2, 7], [17.8, -0.6, 5], [23.4, 1.2, 6], [23.6, 2.3, 4], [10.4, 3.4, 6], [10.2, 4.5, 7], [10.6, 8.2, 4], [11.7, 8.5, 6], [14.8, 9.4, 5], [15.9, 9.2, 7], [16.9, 9.6, 3], [22.4, 8.0, 5], [9.3, -7.6, 4], [1.6, 9.8, 3]]) tyres(K, q[0], q[1], q[2]);
    { const x = 17.2, z = 4.4, g = K.g(x, z) - 0.2; G.tex(T.rock); K.cyl(x, g, z, 3.3, 2.1, 1.2, 10, 0x212325); K.cyl(x + 0.2, g + 1.18, z, 2.1, 0.7, 1.0, 9, 0x2a2c2e, 0.4); K.round(x, z, 2.8, g, g + 1.1); K.round(x + 0.2, z, 1.6, g + 1.1, g + 1.9); for (let i = 0; i < 16; i++) { const k = 0.9 + r() * 0.6, a = i * 2.4, d = 0.7 + (i % 5) * 0.62, y = g + (d < 2.1 ? 2.2 - (d - 0.7) * 0.72 : 1.2 - (d - 2.1) * 1.0) - 0.06; if (G.isQuest && i > 8) continue; K.cyl(x + Math.cos(a) * d, y, z + Math.sin(a) * d, 0.5, 0.46, 0.24, 8, K.shade(TYRE, k), a); if (i % 2) K.cyl(x + Math.cos(a) * d, y + 0.22, z + Math.sin(a) * d, 0.24, 0.24, 0.03, 6, 0x0c0d0e); } K.loot(20.9, 3.6); K.loot(13.2, 6.6); }

    /* 떼어 낸 문짝 걸이 두 줄: 어깨 높이의 엄폐물. 한 짝씩 빠진 자리로 내다본다 */
    for (const e of [[-4.6, 4.6, 5, 2], [-1.4, 8.4, 5, 3]]) { const x = e[0], z0 = e[1], n = e[2], l = n * 1.12; G.tex(K.MET);
      for (let i = 0; i <= 2; i++) { const z = z0 + (l * i) / 2, g = K.g(x, z); K.box(x, g - 0.2, z, 0.09, 2.1, 0.09, 0x55595a, false); K.box(x, g - 0.05, z, 0.8, 0.09, 0.09, 0x55595a, false); } { const g = K.g(x, z0 + l / 2); K.box(x, g + 1.78, z0 + l / 2, 0.08, 0.08, l + 0.1, 0x55595a, false);
        for (let i = 0; i < n; i++) { if (i === e[3]) continue; const z = z0 + 0.56 + i * 1.12, c = K.pick(PAINT), y = g + 0.42; K.box(x + 0.02, y, z, 0.13, 0.74, 1.02, c); K.box(x + 0.02, y + 1.22, z, 0.1, 0.08, 0.7, K.shade(c, 0.8), false); K.box(x + 0.02, y + 0.74, z - 0.47, 0.1, 0.5, 0.07, K.shade(c, 0.8), false); K.box(x + 0.02, y + 0.74, z + 0.36, 0.1, 0.52, 0.07, K.shade(c, 0.8), false); K.deco(x + 0.1, y + 0.52, z + 0.32, 0.04, 0.06, 0.18, 0xb8bcb8); K.sol(x - 0.05, x + 0.09, y + 0.74, y + 1.3, z - 0.5, z - 0.38); } } }
    K.sign('문짝 · 골라 가시오', -1.4, K.g(-1.4, 11.2) + 1.9, 14.06, 's', 1.6, 0.36, 0x23384a, 0xe9e4d6, { board: 0x2c2f31 });
    /* 떼어 낸 기관: 깔판 위에 줄지어 놓았다 */
    for (const e of [[-1.8, 2.2], [0.0, 2.6], [-4.8, 1.0]]) { const x = e[0], z = e[1], g = K.g(x, z), c = K.pick([0x4a5257, 0x5a5f62, 0x6a4a38]); G.tex(T.wood); K.box(x, g - 0.05, z, 1.2, 0.19, 1.0, WOOD); G.tex(K.MET); K.box(x, g + 0.14, z, 0.85, 0.5, 0.6, c); K.box(x, g + 0.64, z, 0.72, 0.16, 0.34, K.shade(c, 1.35)); K.tube([[x + 0.42, g + 0.42, z], [x + 0.56, g + 0.42, z]], 0.21, 8, 0x5a5f62, false, 0, 0x1b1e20); K.tube([[x - 0.3, g + 0.86, z - 0.1], [x + 0.26, g + 0.86, z - 0.1]], 0.1, 6, 0xb8bcb8, false, 0, 0x55595a); for (const s of [-0.24, -0.02, 0.2]) K.beam([x + s, g + 0.6, z + 0.2], [x + s, g + 0.3, z + 0.42], 0.08, 0x8a4a34); }
    K.loot(-0.9, 4.0);
    /* 불 쬐는 자리: 구멍 뚫은 드럼통과 뜯어낸 차 의자 셋 */
    { const x = 6.6, z = 16.8, g = K.g(x, z); K.barrel(x, z, 0x5a3a2a); G.tex(K.MET); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { K.box(x + (i - 1) * 0.16, g + 0.25, z + s * 0.285, 0.07, 0.12, 0.03, 0xff7a1e, false); } K.cyl(x, g + 0.885, z, 0.24, 0.08, 0.06, 6, 0xff6a18);
      G.tex(T.cloth === undefined ? T.plaster : T.cloth); for (const e of [[-1.5, 0.1, -1, 0], [0.2, 1.5, 0, 1], [0.5, -1.45, 0, -1]]) { const c = K.pick([0x3f5a66, 0x6a4a34, 0x4a4f52]); K.box(x + e[0], g + 0.08, z + e[1], 0.62, 0.32, 0.62, c); K.box(x + e[0] + e[2] * 0.3, g + 0.4, z + e[1] + e[3] * 0.3, e[2] ? 0.16 : 0.58, 0.55, e[2] ? 0.58 : 0.16, c, false); } }

    /* 버려진 차들: 마당 곳곳의 낮은 엄폐물 */
    for (const q of [[8.8, 11.6, true, {}], [2.6, -0.6, false, { hood: true }], [-7.2, 0.8, false, {}], [-6.6, -5.0, true, { hood: true }], [24.2, -4.6, true, {}], [13.6, -7.4, true, {}], [-23.0, 20.8, true, {}], [-16.6, 21.6, true, { hood: true }], [20.6, 25.0, true, {}], [-24.6, -14.4, false, {}]]) wreck(K, q[0], q[1], q[2], q[3]);
    for (const q of [[-8.0, 5.6, 1.1], [7.2, -8.6, 1.2], [22.4, 12.8, 1.1], [-11.0, 20.8, 1.0]]) K.crate(q[0], q[1], q[2]);
    K.barrel(8.0, 14.8, 0x3f7390); K.barrel(8.7, 14.6, OCHRE); K.barrel(-8.4, -17.6, 0x3f7390); K.barrel(-7.7, -17.9, 0x6a4a30); K.barrel(4.4, -10.4, OCHRE); K.barrel(-20.8, 21.4, 0x3f7390);
    /* 불빛 기둥 둘 */
    G.tex(K.MET); for (const q of [[7.8, -4.0, -1], [-7.9, 12.6, 1]]) { const g = K.g(q[0], q[1]); K.gb(q[0], -0.3, q[1], 0.22, 8.6, 0.22, 0x55595a); K.box(q[0], g + 8.0, q[1], 1.6, 0.14, 0.14, 0x55595a, false); for (const s of [-0.6, 0, 0.6]) K.box(q[0] + s, g + 8.14, q[1], 0.4, 0.34, 0.26, 0xd8d2b8, false); }
    G.tex(T.wood); for (let i = 0; i < 3; i++) K.box(-22.0 + i * 0.1, K.g(-22, 24.4) + i * 0.16 - 0.03, 24.4, 1.3, 0.14, 1.3, i % 2 ? WOOD : 0x75593e); K.ash(-8.6, -25.0, 1.6, 0.5, undefined, 0x4c4440); K.ash(20.6, -7.6, 1.5, 0.4, undefined, 0x55483e); K.loot(-22.4, 23.0);
    K.car(3.0, 14.4, 0.1); K.car(-7.6, 23.2, 0.3);
    K.plant('dead', -25.4, 25.0, 1.1); K.plant('dead', 24.8, 23.6, 1.0); K.plant('reed', -26.0, 5.0, 0.8); K.plant('reed', 25.6, 5.6, 0.9); K.plant('reed', -13.0, -25.6, 0.8); K.plant('pine', -29.8, -18.6, 1.3); K.plant('pine', 30.2, 12.0, 1.2); K.plant('broad', 30.6, -4.6, 1.2);
    G.tex(prev);
  });
  G.on('groundmask', (g, M, k) => {
    const P = G.poiById.scrap, q = (c, x0, x1, z0, z1) => { g.fillStyle = c; g.fillRect(M(P.x + x0), M(P.z + z0), (x1 - x0) * k, (z1 - z0) * k); };
    g.filter = 'blur(' + (1.2 * k).toFixed(1) + 'px)'; q('rgb(170,60,0)', -26, 25, -25, 26); q('rgb(120,150,0)', -7, 9, -8, 26); g.filter = 'none';
  });
  /* 지도: 차 더미 줄과 기중기 */
  G.on('chart', (g, M, k) => {
    const P = G.poiById.scrap; g.save(); g.fillStyle = '#8d8478'; for (const q of [[-24, -11.7, 14.7], [-19.4, -12.5, 18.9], [-15, -4.8, 8.2], [-10.6, -8.7, 17.7]]) g.fillRect(M(P.x + q[0] - 1), M(P.z + q[1]), 2 * k, (q[2] - q[1]) * k);
    g.strokeStyle = '#59646a'; g.lineWidth = Math.max(1, 0.9 * k); g.beginPath(); g.moveTo(M(P.x + 1.5), M(P.z - 13)); g.lineTo(M(P.x - 10.6), M(P.z - 15.8)); g.stroke(); g.restore();
  });
})();
