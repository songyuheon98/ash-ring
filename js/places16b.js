/* 잿빛 고리 · places16b — 들판의 작은 자리(3/4): 톱질터, 장작더미, 숯가마, 배수관 공사장, 떨어진 화물, 바닷가 움막, 배 올리는 비탈, 감시탑, 바람막이 돌담,
   콘크리트 초소, 반원 창고, 건어물 덕장, 벌통, 야영 수레, 물탱크, 햇빛 전지판, 바위 무더기. 쓰는 법은 places16a와 같다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, K = G.wild, C = K.C, D = K.kinds, sh = K.shade;

  /* 거룻배: 길이 L, 뱃머리는 u가 큰 쪽(along이 아니면 v). flip이면 뒤집어 놓았다 */
  K.boat = function (F, u, v, along, L, c, flip, y0) {
    const y = (y0 === undefined ? F.low(u, v, 2, 2) - 0.06 : y0), h = 0.68, P = (a, b, t) => { const k = flip ? h + 0.1 - t : t; return along ? [u + a, y + k, v + b] : [u + b, y + k, v + a]; }, p = G.tex(T.wood), in1 = sh(c, 0.62), o = P(0, 0, 0.35);
    /* 마디 [앞뒤, 뱃전 너비 절반, 바닥 너비 절반, 뱃전 높이, 바닥 높이] */
    const S = [[-0.5, 0.62, 0.42, h + 0.06, 0.06], [-0.22, 0.8, 0.56, h - 0.02, 0], [0.1, 0.8, 0.54, h, 0], [0.34, 0.5, 0.3, h + 0.1, 0.05], [0.5, 0.05, 0.03, h + 0.26, 0.24]].map((q) => [q[0] * L, q[1], q[2], q[3], q[4]]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const A = S[i], B = S[i + 1]; F.quad(P(A[0], s * A[1], A[3]), P(B[0], s * B[1], B[3]), P(B[0], s * B[2], B[4]), P(A[0], s * A[2], A[4]), i % 2 ? sh(c, 1.06) : c); }
    F.quad(P(S[0][0], S[0][1], S[0][3]), P(S[0][0], -S[0][1], S[0][3]), P(S[0][0], -S[0][2], S[0][4]), P(S[0][0], S[0][2], S[0][4]), sh(c, 0.85));
    for (let i = 0; i < 4; i++) { const A = S[i], B = S[i + 1]; F.quad(P(A[0], A[2], A[4] + 0.03), P(A[0], -A[2], A[4] + 0.03), P(B[0], -B[2], B[4] + 0.03), P(B[0], B[2], B[4] + 0.03), flip ? sh(c, 0.9) : in1); }
    K.fine(() => {
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const A = S[i], B = S[i + 1], w = 0.07, t = 0.03; F.quad(P(A[0], s * (A[1] + 0.03), A[3] + t), P(B[0], s * (B[1] + 0.03), B[3] + t), P(B[0], s * (B[1] - w), B[3] + t), P(A[0], s * (A[1] - w), A[3] + t), 0xc9b48a); F.quad(P(A[0], s * (A[1] + 0.03), A[3] + t), P(B[0], s * (B[1] + 0.03), B[3] + t), P(B[0], s * (B[1] + 0.03), B[3] - 0.07), P(A[0], s * (A[1] + 0.03), A[3] - 0.07), 0xa8906a); F.quad(P(A[0], s * (A[1] * 0.86 + A[2] * 0.14 + 0.015), A[3] - 0.2), P(B[0], s * (B[1] * 0.86 + B[2] * 0.14 + 0.015), B[3] - 0.2), P(B[0], s * (B[1] * 0.8 + B[2] * 0.2 + 0.015), B[3] - 0.27), P(A[0], s * (A[1] * 0.8 + A[2] * 0.2 + 0.015), A[3] - 0.27), 0xd6d3c6); }
      if (!flip) { for (const a of [-0.3, 0.02, 0.24]) { const q = P(a * L, 0, 0), w = a > 0.1 ? 1.2 : 1.5; F.box(q[0], q[2], y + 0.4, along ? 0.24 : w, 0.05, along ? w : 0.24, C.plank, false); } for (const b of [-0.34, 0.4]) F.quad(P(-L * 0.4, b, 0.5), P(L * 0.26, b * 0.8, 0.5), P(L * 0.26, b * 0.8 + 0.06, 0.5), P(-L * 0.4, b + 0.06, 0.5), 0xb39a6c); } else F.quad(P(-L * 0.48, 0.04, -0.07), P(-L * 0.48, -0.04, -0.07), P(L * 0.44, -0.04, 0), P(L * 0.44, 0.04, 0), sh(c, 0.7));
    });
    F.solid(along ? u - L * 0.08 : u, along ? v : v - L * 0.08, y, y + h * (flip ? 1.05 : 0.8), along ? L * 0.8 : 1.5, along ? 1.5 : L * 0.8); G.tex(p);
  };
  /* 부표 공 */
  K.float = (F, u, v, y, c, r) => { const p = G.tex(T.plaster); F.cyl(u, v, y, r * 0.6, r, r * 0.8, 6, c); F.cyl(u, v, y + r * 0.8, r, r * 0.35, r * 0.7, 6, c); G.tex(p); };
  /* 모닥불 자리 */
  const fire = (F, u, v) => K.fine(() => { const g = F.h(u, v), p = G.tex(T.wood); for (let i = 0; i < 7; i++) { const a = i * 0.898; K.rock(F.X(u + Math.cos(a) * 0.58, v + Math.sin(a) * 0.58), F.Z(u + Math.cos(a) * 0.58, v + Math.sin(a) * 0.58), 0.19, 0.2, i % 2 ? 0x6a6660 : 0x55514c, F.r, true); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5, c = Math.cos(a), s = Math.sin(a); F.quad([u + c * 0.42 - s * 0.05, g + 0.03, v + s * 0.42 + c * 0.05], [u + c * 0.42 + s * 0.05, g + 0.03, v + s * 0.42 - c * 0.05], [u + s * 0.04, g + 0.34, v - c * 0.04], [u - s * 0.04, g + 0.34, v + c * 0.04], i % 2 ? 0x2c2622 : 0x3f362e); } F.cyl(u, v, g - 0.02, 0.42, 0.36, 0.05, 8, 0x2a2725); G.tex(p); });
  K.fire = fire;

  /* ── 톱질터 ── 지붕 아래 둥근톱 틀, 통나무 더미, 켠 널 */
  D.saw = function (F, s) {
    const p = G.tex(T.wood), y = F.h(0, 0); F.lean(0, 0, 6.6, 4.6, 2.6, 3.4, [0x6d7478, 0x7a4a34][s.v || 0]);
    F.put(0.3, 0, 3.6, 0.85, 0.8, 0x6a5238); G.tex(T.steel); F.box(0.7, 0, y + 0.82, 0.9, 0.42, 0.04, 0xaab0b0, false); F.put(-2.3, 0, 0.8, 1.0, 0.8, 0x4a5a5f); F.log(0.2, 0, y + 0.86, 2.6, 0.17, true, 0x77634c, 0xb0946a);
    F.logs(-0.4, -5.2, 5.4, 0.24, 5, true); F.logs(7.2, 0.6, 4.6, 0.22, 4, false); if (s.v) F.logs(-7, 1, 4.2, 0.26, 4, false);
    G.tex(T.wood); for (let k = 0; k < 4; k++) F.box(-3.6 + (k % 2) * 0.12, 4.6, F.low(-3.6, 4.6, 3, 1.2) + k * 0.24, 3.2, 0.2, 1.2, k % 2 ? 0xa88a5e : 0x9a7c52); G.tex(T.dirt); F.cyl(2.2, 1.7, F.low(2.2, 1.7, 2, 2) - 0.1, 1.3, 0.15, 0.8, 8, 0xb39a68);      // 켠 널과 톱밥
    G.tex(T.wood); for (const q of [[4.6, 4.4], [5.4, 3.6], [-5.4, -2.6]]) { const g = F.low(q[0], q[1], 0.6, 0.6) - 0.05; F.cyl(q[0], q[1], g, 0.34, 0.3, 0.5, 7, 0x6d5a46); }
    G.tex(p); F.loot(1.6, -1.2, null); F.crate(4.4, -3, 1.0, true); if (s.v) F.sign(0, 2.38, y + 3.02, 1.5, 0.4, 's', '솔바람 제재', 'wood');
  };
  /* ── 장작더미 ── 숲속에서 몸을 숨길 만한 나무 더미 */
  D.logs = function (F, s) { F.logs(-1.6, -1.4, 4.6, 0.25, 5, true); F.logs(3.2, 1.6, 3.8, 0.22, 4, false); if (s.v) F.logs(-3.8, 2.8, 3.4, 0.2, 4, true); const p = G.tex(T.wood); F.cyl(0.3, 2.6, F.h(0.3, 2.6) - 0.1, 0.4, 0.36, 0.55, 7, 0x6d5a46); G.tex(p); F.loot(-0.2, 1, null); };

  /* ── 숯가마 ── 흙을 바른 둥근 가마 둘, 불길이 그을린 아궁이, 숯 포대 */
  D.kiln = function (F, s) {
    const one = (u, v, k) => {
      const g = F.low(u, v, 4, 4) - 0.1, p = G.tex(T.dirt), c = 0x7a5f46; F.cyl(u, v, g, 2.15 * k, 1.95 * k, 1.25 * k, 10, c, u); F.cyl(u, v, g + 1.25 * k, 1.95 * k, 1.0 * k, 0.8 * k, 10, sh(c, 1.1), u); F.cyl(u, v, g + 2.05 * k, 1.0 * k, 0.3 * k, 0.26 * k, 10, sh(c, 1.16), u);
      F.solid(u, v, g, g + 1.5 * k, 3.1 * k, 3.1 * k); F.solid(u, v, g + 1.4 * k, g + 2.2 * k, 2.1 * k, 2.1 * k);
      G.tex(T.stone); for (const a of [-0.62, 0.62]) F.put(u + a, v + 2.0 * k, 0.4, 1.15, 0.7, 0x4f4a45); F.box(u, v + 2.0 * k, F.h(u, v + 2 * k) + 1.1, 1.75, 0.3, 0.75, 0x55504a); F.box(u, v + 1.95 * k, F.h(u, v + 2 * k) - 0.05, 0.9, 1.15, 0.5, 0x16130f, false);
      F.cyl(u - 0.9 * k, v - 1.6 * k, g + 0.6, 0.26, 0.2, 2.3 * k, 6, 0x4f4a45); G.tex(p);
    };
    one(-3.2, -1.2, 1); one(3, -2, s.v ? 0.85 : 1.05);
    F.logs(0.2, 4.4, 3, 0.15, 6, true); const p = G.tex(T.cloth || T.plaster), sy = F.h(6.6, 1.9) - 0.04; for (let k = 0; k < 3; k++) for (let i = 0; i < 6 - k * 2; i++) F.sack(6.4 + (i % 2) * 0.68 + k * 0.08, 1.2 + k * 0.28 + ((i / 2) | 0) * 0.54, sy + k * 0.33, 0.78, 0.38, 0.58, [0x6d6350, 0x5a5244, 0x7a6e58][(i + k) % 3]); F.solid(6.74, 1.75, sy, sy + 0.66, 1.3, 1.5); K.fine(() => { const cg = F.h(5.8, 3.4); G.tex(T.rock); F.cyl(5.8, 3.4, cg - 0.12, 0.75, 0.5, 0.26, 8, 0x3a3634, 5.8); F.cyl(5.8, 3.4, cg + 0.14, 0.5, 0.12, 0.2, 8, 0x45403d, 5.8); for (let i = 0; i < 4; i++) F.rock(5.1 + (i % 2) * 1.4 + F.r() * 0.2, 2.9 + ((i / 2) | 0) * 0.9, 0.17 + F.r() * 0.06, 0.12, 0x3a3634, true); });
    G.tex(p); const y = F.shed(-7.8, 1.2, 2.8, 2.6, 2.2, 0x6d5a46, 0x4f5a60, T.wood, 1.1); F.loot(-7.8, 0.8, y); F.loot(0, -0.8, null);
  };

  /* ── 배수관 공사장 ── 사람이 지나갈 만한 콘크리트 관 */
  D.pipes = function (F, s) {
    /* 관 하나: 안지름 1.9 m. along이면 u 방향으로 눕는다 */
    const pipe = (u, v, len, along, y1) => {
      const n = 10, R = 1.16, r = 0.98, y = y1 === undefined ? F.low(u, v, along ? len : 2, along ? 2 : len) - 0.12 : y1, P = (i, k, e) => { const a = ((i + 0.5) / n) * 6.2832, b = Math.cos(a) * k, t = y + R + Math.sin(a) * k; return along ? [u + (e * len) / 2, t, v + b] : [u + b, t, v + (e * len) / 2]; }, o = [u, y + R, v], p = G.tex(T.concrete);
      for (let i = 0; i < n; i++) { F.quad(P(i, R, -1), P(i, R, 1), P(i + 1, R, 1), P(i + 1, R, -1), 0x9a978e, o); const A = P(i, r, -1), B = P(i, r, 1), Q = P(i + 1, r, 1), E = P(i + 1, r, -1), m = [(A[0] + Q[0]) / 2, (A[1] + Q[1]) / 2, (A[2] + Q[2]) / 2]; F.quad(A, B, Q, E, 0x6f6d67, [m[0] * 2 - o[0], m[1] * 2 - o[1], m[2] * 2 - o[2]]); for (const e of [-1, 1]) F.quad(P(i, R, e), P(i + 1, R, e), P(i + 1, r, e), P(i, r, e), 0xaaa79c, o); }
      const a = along; F.solid(a ? u : u - R + 0.1, a ? v - R + 0.1 : v, y, y + R * 1.5, a ? len : 0.24, a ? 0.24 : len); F.solid(a ? u : u + R - 0.1, a ? v + R - 0.1 : v, y, y + R * 1.5, a ? len : 0.24, a ? 0.24 : len); F.solid(u, v, y + R * 2 - 0.26, y + R * 2, a ? len : 1.5, a ? 1.5 : len); F.solid(u, v, y, y + 0.18, a ? len : 1.2, a ? 1.2 : len);
      F.foot(u, v, a ? len : 2.2, a ? 2.2 : len); G.tex(p); return y;
    };
    pipe(-4.4, -1.6, 4, true); pipe(-0.2, -1.4, 3.6, true); pipe(4.8, 0.4, 4.2, false); if (s.v) pipe(-3.4, 2.9, 4, true);
    const p = G.tex(T.dirt); F.cyl(-7.8, 1.4, F.low(-7.8, 1.4, 3, 3) - 0.1, 2.1, 0.5, 1.35, 9, 0x6b5a44); F.solid(-7.8, 1.4, F.h(-7.8, 1.4) - 0.2, F.h(-7.8, 1.4) + 0.95, 2.2, 2.2); G.tex(p);
    F.barrier(1.2, 4.2, true, 0xa88a3a); F.barrier(8, -2.4, false); const g = F.h(2, -4.6); F.put(2, -4.6, 2, 0.9, 0.9, 0x9a7a2c); F.sign(1.2, 4.42, F.h(1.2, 4.2) + 0.62, 1.4, 0.42, 's', '공사 중 · 돌아가시오', 'warn'); void g;
    F.loot(-0.4, 1.2, null); F.crate(7.2, 3, 1.0, true); F.drum(3.4, -4.4, 0x6b4a34);
  };

  /* ── 떨어진 화물 ── 부서진 짐판과 찢어진 낙하산 */
  D.drop = function (F, s) {
    const g = F.low(0, 0, 3, 3) - 0.04, p = G.tex(T.wood); F.box(0, 0, g, 3, 0.26, 2.4, C.dark); F.box(-0.3, -0.2, g + 0.26, 1.9, 1.35, 1.7, 0x8a7a50); G.tex(T.steel); for (const a of [-0.9, 0.3]) F.box(a, -0.2, g + 0.24, 0.1, 1.4, 1.76, C.iron, false);
    F.crate(2.6, 1.6, 0.85, false); F.crate(-3.1, 1.2, 1.0, false); F.crate(3.4, -2.2, 0.7, false); G.tex(T.wood); for (let i = 0; i < 5; i++) { const a = F.r() * 6.28, d = 2.2 + F.r() * 2.4, u = Math.cos(a) * d, v = Math.sin(a) * d; F.box(u, v, F.h(u, v) - 0.03, i % 2 ? 1.3 : 0.16, 0.07, i % 2 ? 0.16 : 1.1, C.plank, false); }
    /* 낙하산 천: 땅에 주저앉은 부채꼴 */
    G.tex(T.plaster); const cu = s.v ? 5.4 : -5.6, cv = -2.6, n = 9, H = (u, v, k) => F.h(u, v) + k, c0 = [cu, H(cu, cv, 0.95), cv], cl = s.v ? [0xc9742e, 0xd2cdbd] : [0x35688f, 0xd2cdbd];
    for (let i = 0; i < n; i++) { const a0 = (i / n) * 6.2832, a1 = ((i + 1) / n) * 6.2832, r0 = 2.6 + (i % 3) * 0.5, r1 = 2.6 + ((i + 1) % n % 3) * 0.5, A = [cu + Math.cos(a0) * r0, 0, cv + Math.sin(a0) * r0], B = [cu + Math.cos(a1) * r1, 0, cv + Math.sin(a1) * r1], m0 = [cu + Math.cos(a0) * r0 * 0.55, 0, cv + Math.sin(a0) * r0 * 0.55], m1 = [cu + Math.cos(a1) * r1 * 0.55, 0, cv + Math.sin(a1) * r1 * 0.55]; A[1] = H(A[0], A[2], 0.04); B[1] = H(B[0], B[2], 0.04); m0[1] = H(m0[0], m0[2], i % 2 ? 0.75 : 0.45); m1[1] = H(m1[0], m1[2], (i + 1) % n % 2 ? 0.75 : 0.45); F.quad(A, B, m1, m0, cl[i % 2]); F.quad(m0, m1, c0, c0, cl[i % 2]); }
    for (const k of [-0.8, 0.8]) F.quad([k, g + 1.6, 0], [k + 0.05, g + 1.6, 0], [cu - cu * 0.3 + k, F.h(cu * 0.7 + k, cv * 0.8) + 0.3, cv * 0.8], [cu - cu * 0.3 + k + 0.05, F.h(cu * 0.7 + k, cv * 0.8) + 0.3, cv * 0.8], 0xbcb8a8);
    G.tex(p); F.loot(1.9, -0.6, null, 2); F.loot(-0.6, 2, null); F.rock(-2.4, -3.6, 1.05, 1.2);
  };

  /* ── 바닷가 움막 ── 돌로 두른 바람막이와 불자리, 그물을 말리는 장대, 작은 집 */
  D.hut = function (F, s) {
    const B = F.bld({ u: -4.6, v: -2.4, w: 6, d: 4.8, n: 1, h: 2.6, wall: [0x7f8a88, 0xb9b09a, 0x8a7a62][(s.c || 0) % 3], tex: s.v ? T.wood : T.stone, trim: 0x54626a, roof: 'gable', roofC: [0x35688f, 0x8f4a2c, 0x3d6b66][(s.c || 0) % 3], doors: [{ s: 's', c: 0.6, w: 1.2 }, { s: 'w', c: 0.4, w: 1.0 }], win: { w: 1.1, h: 0.9, sill: 1, gap: 2.9, sides: 'es' }, use: 'boat', stair: false, extras: false, loot: 1 }); void B;
    const n = 9, R = 2.9, p = G.tex(T.stone); for (let i = 1; i < n; i++) { const a = (i / n) * 6.2832 + 1.571, u = 4.4 + Math.cos(a) * R, v = 0.4 + Math.sin(a) * R, wide = Math.abs(Math.sin(a)) > 0.7; F.put(u, v, wide ? 2.0 : 0.9, 1.35 + F.r() * 0.25, wide ? 0.9 : 1.9, F.pick([0x4d4a48, 0x565350, 0x45423f])); }
    fire(F, 4.4, 0.2); G.tex(T.wood); for (const a of [-7.6, -4, -0.6]) F.box(a, 3.6, F.h(a, 3.6) - 0.1, 0.1, 2.1, 0.1, C.dark, false); const y = F.h(-4, 3.6) + 1.95; F.quad([-7.6, y, 3.6], [-0.6, y, 3.6], [-0.6, y - 0.07, 3.6], [-7.6, y - 0.07, 3.6], C.dark);
    G.tex(T.plaster); F.quad([-7.2, y, 3.6], [-4.4, y, 3.6], [-4.7, y - 1.5, 3.9], [-7, y - 1.3, 3.9], 0x3f6a66); for (let i = 0; i < 4; i++) K.float(F, -1 + (i % 2) * 0.5, -1.2 - i * 0.42, F.h(-1, -1.6) - 0.05, i % 2 ? 0xb8862c : 0xb0552c, 0.3);
    G.tex(p); F.loot(3.4, 1.4, null); F.crate(-0.2, 1.4, 0.8, false); if (s.v) K.boat(F, 0.6, -5.2, true, 4.4, 0x7a6a52, true);
  };

  /* ── 배 올리는 비탈 ── 물(v+)로 내려가는 콘크리트 비탈, 감아올리는 틀, 거룻배 셋 */
  D.slip = function (F, s) {
    const p = G.tex(T.concrete), w = 4.6; let v = -2;
    for (let i = 0; i < 9 && F.h(0, v) > -1.1; i++, v += 2.2) { const a = F.h(0, v - 1.1) + 0.12, b = F.h(0, v + 1.1) + 0.12; F.quad([-w / 2, a, v - 1.1], [w / 2, a, v - 1.1], [w / 2, b, v + 1.1], [-w / 2, b, v + 1.1], i % 2 ? 0x94918a : 0x8b887f, [0, -40, v]); for (const k of [-1, 1]) F.box(k * (w / 2 + 0.12), v, Math.min(a, b) - 0.6, 0.26, 0.6 + Math.abs(a - b) * 0.5 + 0.12, 2.2, 0x7f7c74); }
    G.tex(T.steel); F.put(0, -5.2, 1.7, 0.95, 1.2, 0x4a5a5f); F.log(0, -5.2, F.h(0, -5.2) + 0.9, 1.5, 0.22, true, 0x6d4a34, 0x3a4046);
    K.boat(F, 0.2, 1.4, false, 4.8, [0x35688f, 0x9a5a34][s.c || 0]); K.boat(F, -5.6, -2.2, false, 4.2, 0x8a7a5e, true); K.boat(F, 5.2, 1, true, 4.6, 0x6d8a86); if (s.v) K.boat(F, -6.4, 3.4, true, 4, 0xa88a4a, true);
    const y = F.shed(5.6, -5, 3.6, 2.9, 2.3, 0x7f8a88, 0x35688f, T.wood, 1.2); F.loot(5.4, -5.2, y); F.loot(-3.4, -4, null); F.wall(-9.4, -6.6, 5.6, true, 1.2); for (let i = 0; i < 3; i++) K.float(F, 2.9 + i * 0.1, -3 + i * 0.55, F.h(3, -2.6) - 0.05, i % 2 ? 0xd2cdbd : 0xb0552c, 0.3); G.tex(p);
  };

  /* ── 감시탑 ── 네모나게 돌아 오르는 층계 세 번, 꼭대기에 지붕 있는 망루 */
  D.tower = function (F, s) {
    const y = F.top(0, 0, 5, 5) + 0.05, H = 2.52, n = 9, R = 1.78, P = y + H * 3, p = G.tex(T.steel), c = [0x8d9296, 0x7a4a34][s.v || 0], st = 0x6d7478;
    for (const a of [-2.45, 2.45]) for (const b of [-2.45, 2.45]) { const g = F.h(a, b) - 0.3; G.tex(T.concrete); F.box(a, b, g - 0.2, 0.8, 0.75, 0.8, C.conc); G.tex(T.steel); F.box(a, b, g + 0.4, 0.24, P + 2.3 - g - 0.4, 0.24, c); }
    /* 층계 셋: 서쪽 옆(뒤→앞이 아니라 앞→뒤), 뒤, 동쪽. 모퉁이마다 판 */
    const leg = [[(i) => [-R, 1.2 - i * 0.3], 1.0, 0.34], [(i) => [-1.2 + i * 0.3, -R], 0.34, 1.0], [(i) => [R, -1.2 + i * 0.3], 1.0, 0.34]];
    for (let f = 0; f < 3; f++) for (let i = 0; i < n; i++) { const q = leg[f][0](i); F.box(q[0], q[1], y + f * H + ((i + 1) * H) / n - 0.08, leg[f][1], 0.08, leg[f][2], i % 2 ? st : sh(st, 0.88)); }
    F.box(-R, -R, y + H - 0.12, 1.1, 0.12, 1.1, st); F.box(R, -R, y + 2 * H - 0.12, 1.1, 0.12, 1.1, st);
    for (let f = 0; f < 3; f++) { const a = leg[f][0](-1), b = leg[f][0](n), o = f === 0 ? [-0.55, 0] : f === 1 ? [0, -0.55] : [0.55, 0], y0 = y + f * H, y1 = y0 + H; F.quad([a[0] + o[0], y0 + 0.9, a[1] + o[1]], [a[0] + o[0], y0 + 1.0, a[1] + o[1]], [b[0] + o[0], y1 + 1.0, b[1] + o[1]], [b[0] + o[0], y1 + 0.9, b[1] + o[1]], 0xb8862c); F.quad([a[0] + o[0], y0 - 0.1, a[1] + o[1]], [a[0] + o[0], y0 + 0.2, a[1] + o[1]], [b[0] + o[0], y1 - 0.02, b[1] + o[1]], [b[0] + o[0], y1 - 0.32, b[1] + o[1]], C.iron); }
    /* 가새 */
    for (const b of [-2.45, 2.45]) { F.quad([-2.45, y + 0.6, b], [-2.45, y + 0.75, b], [2.45, y + H * 2, b], [2.45, y + H * 2 - 0.15, b], c); F.quad([2.45, y + 0.6, b], [2.45, y + 0.75, b], [-2.45, y + H * 2, b], [-2.45, y + H * 2 - 0.15, b], c); }
    /* 망루 바닥: 동쪽 층계 위는 비운다 */
    G.tex(T.wood); F.box(-0.65, 0, P - 0.14, 3.7, 0.14, 5.0, C.plank); F.box(1.85, 1.95, P - 0.14, 1.3, 0.14, 1.1, C.plank); F.quad([-2.5, P - 0.15, -2.5], [1.2, P - 0.15, -2.5], [1.2, P - 0.15, 2.5], [-2.5, P - 0.15, 2.5], C.dark, [0, P + 4, 0]);
    G.tex(T.ribbed); const wc = [0xa9b0ac, 0x6d8a86][s.v || 0]; F.box(0, -2.42, P, 5.0, 1.0, 0.1, wc); F.box(0, 2.42, P, 5.0, 1.0, 0.1, wc); F.box(-2.42, 0, P, 0.1, 1.0, 4.7, sh(wc, 0.92)); F.box(2.42, 0, P, 0.1, 1.0, 4.7, sh(wc, 0.92)); F.box(1.25, -0.6, P, 0.08, 0.95, 3.6, sh(wc, 0.8));
    F.hip(0, 0, 5.8, 5.8, P + 2.3, 1.1, [0x35688f, 0x4f5a60][s.v || 0], 0x8a7a62); F.sign(0, 2.485, P + 0.5, 2.6, 0.62, 's', s.t || '산불 감시소', 'warn');
    G.tex(p); F.loot(-1.2, 0.6, P); F.loot(-0.6, -1.4, P); F.crate(-4.4, 1.4, 1.0, true); F.crate(-4.4, 0.2, 0.8, false); F.wall(3.8, -3, 5, false, 1.2);
  };

  /* ── 바람막이 돌담 ── 모양 다섯 가지 */
  D.wind = function (F, s) {
    const v = s.v || 0, h = 1.45, L = [[[-4, 0, 8, 1], [-4.3, 0.3, 4, 0], [4.2, -3.6, 3.4, 0]], [[-3.4, -3, 6.8, 1], [-3.7, -2.7, 4.6, 0], [3.7, -2.7, 4.6, 0]], [[-5, -1, 4.4, 1], [0.4, 1.2, 5, 1], [0, -4, 3.4, 0]], [[-0.2, -4.4, 8.6, 0], [0.2, -0.2, 4.6, 1]], [[-5.6, -2.4, 3.6, 1], [-1.6, -0.4, 3.4, 1], [2.4, 1.6, 3.8, 1]]][v % 5];
    for (const q of L) F.wall(q[0], q[1], q[2], !!q[3], h + (F.r() - 0.5) * 0.3); F.rock(s.m ? 4.6 : -5.4, 3, 0.95, 1.0); F.rock(s.m ? 3.4 : -4.2, 3.9, 0.5, 0.45);
    if (v % 2) fire(F, 1.6, 2.4); F.loot(1.2, 1.4 + (v === 3 ? 1 : 0) - (v === 2 ? 2.4 : 0), null); if (s.l) F.crate(-1.8, 1.9, 0.9, false);
  };

  /* ── 콘크리트 초소 ── 총안이 난 두꺼운 벽 */
  D.pill = function (F, s) {
    const w = 5, d = 4.4, y = F.top(0, 0, w, d) + 0.04, lo = F.low(0, 0, w, d) - 0.4, c = s.v ? 0xb8ae98 : 0xb9bbb0, p = G.tex(T.concrete), t = 0.42;
    F.box(0, 0, lo, w + 0.3, y - lo, d + 0.3, 0x77736a); F.deck(0, 0, w, d, y); const gap = y - F.h(0.9, -d / 2 - 0.7); if (gap > 0.36) { const m = Math.ceil(gap / 0.3) - 1; for (let i = 1; i <= m; i++) { const ty = y - (i * gap) / (m + 1), b = -d / 2 - 0.2 - 0.36 * (i - 0.5); F.box(0.9, b, ty - 0.9, 1.8, 0.9, 0.38, 0x8a857c); F.deck(0.9, b, 1.8, 0.38, ty); } }
    /* 앞(v+)과 두 옆은 총안, 뒤는 출입구 */
    F.box(0, d / 2 - t / 2, y, w, 1.15, t, c); F.box(0, d / 2 - t / 2, y + 1.55, w, 0.75, t, c); for (const a of [-w / 2 + 0.4, 0, w / 2 - 0.4]) F.box(a, d / 2 - t / 2, y + 1.15, a ? 0.8 : 0.4, 0.4, t, sh(c, 0.92));
    for (const k of [-1, 1]) { const u = k * (w / 2 - t / 2); F.box(u, 0, y, t, 1.15, d - t * 2, sh(c, 0.94)); F.box(u, 0, y + 1.55, t, 0.75, d - t * 2, sh(c, 0.94)); for (const b of [-1.45, 1.45]) F.box(u, b, y + 1.15, t, 0.4, 0.75, sh(c, 0.88)); }
    F.box(-1.35, -d / 2 + t / 2, y, 2.3, 2.3, t, c); F.box(2.05, -d / 2 + t / 2, y, 0.9, 2.3, t, c); F.box(0.7, -d / 2 + t / 2, y + 2, 1.8, 0.3, t, c);
    F.box(0, 0, y + 2.3, w + 0.6, 0.45, d + 0.6, sh(c, 1.05)); F.box(0, 0, y + 2.75, w - 0.6, 0.2, d - 0.6, sh(c, 0.96)); G.ceil(F.X(0, 0), y + 2.29, F.Z(0, 0), F.q & 1 ? d + 0.5 : w + 0.5, F.q & 1 ? w + 0.5 : d + 0.5, 0x7f7c74);
    const ins = G.indoor(true); G.tex(T.wood); F.box(-1.5, 1.2, y, 1.0, 0.5, 0.6, 0x5f6a4a); F.box(1.5, 1.3, y, 0.6, 0.35, 0.5, 0x7a6a42); G.indoor(ins); G.tex(p); F.foot(0, 0, w, d);
    F.bags(-0.2, -d / 2 - 2.4, 2.8, true, 3); F.bags(4.6, 1.2, 2.8, false, 3); F.loot(-0.7, -0.4, y); F.crate(-3.9, -1.2, 0.95, false); if (s.v) F.loot(-3.9, 0, null);
  };

  /* ── 반원 창고 ── 골함석을 둥글게 덮은 창고. 앞뒤로 드나든다 */
  D.round = function (F, s) {
    const R = 3.3, L = s.v ? 12 : 10, y = F.top(0, 0, R * 2, L) + 0.05, lo = F.low(0, 0, R * 2, L) - 0.4, n = 8, p = G.tex(T.concrete), c = [0x8a9290, 0x6d7a5e][s.c || 0];
    F.box(0, 0, lo, R * 2 + 0.4, y - lo, L + 0.3, 0x7f7b72); F.deck(0, 0, R * 2, L, y); for (const e of [-1, 1]) { const g = F.h(0, e * (L / 2 + 0.7)), gap = y - g; if (gap > 0.36) { const m = Math.ceil(gap / 0.3) - 1; for (let i = 1; i <= m; i++) { const ty = y - (i * gap) / (m + 1), b = e * (L / 2 + 0.2 + 0.36 * (i - 0.5)); F.box(0, b, ty - 0.9, 3, 0.9, 0.38, 0x8a857c); F.deck(0, b, 3, 0.38, ty); } } }
    G.tex(T.ribbed); const P = (i, r, e) => { const a = (i / n) * Math.PI; return [Math.cos(a) * r, y + Math.sin(a) * r * 1.06, (e * L) / 2]; };
    for (let i = 0; i < n; i++) { const k = i % 2 ? c : sh(c, 0.93); F.quad(P(i, R, -1), P(i, R, 1), P(i + 1, R, 1), P(i + 1, R, -1), k, [0, y, 0]); const A = P(i, R - 0.08, -1), Q = P(i + 1, R - 0.08, 1); F.quad(A, P(i, R - 0.08, 1), Q, P(i + 1, R - 0.08, -1), sh(c, 0.78), [A[0] + Q[0], A[1] + Q[1] - y, 0]); }
    /* 마구리: 문 너비 2.6, 높이 2.5를 비운다 */
    const hs = [[1.3, 2.5], [2.33, 2.47], [3.05, 1.34], [3.3, 0]]; for (const e of [-1, 1]) { const b = (e * L) / 2; for (const k of [-1, 1]) F.quad([k * 1.3, y, b], [k * 1.3, y + 2.95, b], [k * 2.33, y + 2.45, b], [k * 2.33, y, b], sh(c, 0.85)), F.quad([k * 2.33, y, b], [k * 2.33, y + 2.45, b], [k * 3.05, y + 1.34, b], [k * 3.3, y, b], sh(c, 0.85)); F.quad([-1.3, y + 2.5, b], [1.3, y + 2.5, b], [1.3, y + 2.98, b], [-1.3, y + 2.98, b], sh(c, 0.85)); F.quad([-1.3, y + 2.96, b], [1.3, y + 2.96, b], [0.4, y + 3.49, b], [-0.4, y + 3.49, b], sh(c, 0.85)); for (const k of [-1, 1]) { F.solid(k * 2.2, b, y, y + 2.4, 1.8, 0.16); F.box(k * 1.36, b, y, 0.12, 2.5, 0.22, C.iron, false); } F.solid(0, b, y + 2.5, y + 3.3, 2.7, 0.16); } void hs;
    for (const k of [-1, 1]) { F.solid(k * 3.2, 0, y, y + 1.4, 0.2, L); F.solid(k * 2.7, 0, y + 1.35, y + 2.4, 0.5, L); F.solid(k * 1.75, 0, y + 2.35, y + 3.12, 1.5, L); } F.solid(0, 0, y + 3.1, y + 3.48, 2.2, L); F.foot(0, 0, R * 2, L);
    const ins = G.indoor(true); F.crate(-2, -2.6, 1.05, false, y); F.crate(-2.1, -1.4, 0.85, false, y); F.crate(-2, -2.5, 0.75, false, y + 1.05); F.crate(2, 1.6, 1.05, false, y); F.drum(2.1, 3, 0x2f5d8a, y); F.drum(2.3, -3.4, 0x8a5a2f, y); G.tex(T.wood); F.box(2.1, -0.8, y, 0.9, 0.85, 2.2, C.plank); G.indoor(ins); G.tex(p);
    F.loot(0.5, -1.4, y); F.loot(-1.6, 1.8, y); F.crate(-4.8, 1.6, 1.05, false); F.bags(0, L / 2 + 2.6, 2.6, true, 3); F.drum(4.2, 2.4, 0x6d7478); F.loot(1.9, -L / 2 - 2, null); if (s.car) F.car(5.6, 2, 0);
  };

  /* ── 건어물 덕장 ── 장대에 걸어 말리는 오징어와 생선 */
  D.rack = function (F, s) {
    const p = G.tex(T.wood), n = s.v ? 4 : 3;
    for (let k = 0; k < n; k++) { const v = -3.6 + k * 2.6, L = 8.4 - (k % 2) * 1.6, a0 = -L / 2 + (k % 2) * 0.5; G.tex(T.wood); for (let i = 0; i <= 3; i++) { const u = a0 + (L * i) / 3; F.box(u, v, F.h(u, v) - 0.15, 0.12, 2.15, 0.12, C.dark, i % 3 === 0 ? undefined : false); } const y = F.h(0, v) + 1.95; F.box(a0 + L / 2, v, y, L + 0.3, 0.09, 0.09, C.wood, false); F.solid(a0 + L / 2, v, y, y + 0.09, L, 0.09); G.tex(T.plaster); for (let i = 0; i < 9; i++) { const u = a0 + 0.4 + (i * (L - 0.7)) / 9, h = 0.55 + F.r() * 0.3; F.quad([u, y + 0.02, v + 0.05], [u + 0.42, y + 0.02, v + 0.05], [u + 0.34, y - h, v + 0.08], [u + 0.1, y - h, v + 0.08], i % 3 ? 0xb99a86 : 0xa9998c); } }
    G.tex(p); const y = F.shed(-7.2, -1.4, 3, 2.7, 2.2, 0x7a6347, 0x35688f, T.wood, 1.1); F.loot(-7.2, -1.6, y); F.loot(0.6, -2.2, null); F.crate(5.6, -2.2, 0.8, false); F.crate(5.5, -1.1, 0.8, false); F.put(-6.4, 3, 1.5, 0.9, 1.5, 0x4f6d80); F.wall(-5.4, -5.6, 9, true, 1.25);
  };

  /* ── 벌통 ── */
  D.bee = function (F, s) {
    const p = G.tex(T.wood), c = [0xc9c4b4, 0x35688f, 0xb8922f];
    for (let i = 0; i < 8; i++) { const u = -4.6 + (i % 4) * 2.3, v = -1.6 + ((i / 4) | 0) * 3, k = i === 5 ? 0.42 : 0.72 + (i % 3) * 0.12; F.put(u, v, 0.6, 0.16, 0.6, C.dark, false); F.put(u, v, 0.56, k, 0.5, c[i % 3], undefined, 0.14); F.box(u, v, F.h(u, v) + k + 0.14, 0.68, 0.09, 0.62, 0x7d8488, false); }
    G.tex(p); const y = F.shed(6.6, -1.6, 2.7, 2.5, 2.2, 0x9a8a5a, 0x4f5a60, T.wood, 1.1); F.loot(6.6, -1.8, y); F.wall(-6.6, -4.2, 9, true, 1.2); F.wall(-6.9, -3.9, 5.4, false, 1.2); F.crate(4, 2.6, 0.8, true); F.sign(6.6, -0.28, y + 2.36, 1.0, 0.34, 's', '벌 조심', 'warn');
  };

  /* ── 야영 수레 ── 들어갈 수 있는 끌차와 차양, 모닥불 */
  D.camper = function (F, s) {
    const c = [0xc9c4b4, 0xb9a878, 0x9ab0ae][s.c || 0], y = F.top(0, 0, 5.4, 2.4) - 0.02, fy = y + 0.38, lo = F.low(0, 0, 5.4, 2.4) - 0.1, p = G.tex(T.plaster), L = 2.6, W = 1.18, st = [0x35688f, 0xb0602c, 0x54707c][s.c || 0];
    F.box(0, 0, lo, 5.2, fy - lo, 2.36, C.iron); F.deck(0, 0, 5.2, 2.36, fy); G.tex(T.plaster);
    F.box(-1.55, W - 0.04, fy, 2.1, 2.05, 0.08, c); F.box(1.55, W - 0.04, fy, 2.1, 0.9, 0.08, c); F.box(1.55, W - 0.04, fy + 1.6, 2.1, 0.45, 0.08, c); F.box(0, W - 0.04, fy + 1.9, 1, 0.15, 0.08, c); F.box(0, -W + 0.04, fy, 5.2, 0.9, 0.08, c); F.box(0, -W + 0.04, fy + 1.6, 5.2, 0.45, 0.08, c); for (const a of [-2.2, -0.1, 2.2]) F.box(a, -W + 0.04, fy + 0.9, 0.8, 0.7, 0.08, c);
    F.box(L - 0.04, 0, fy, 0.08, 2.05, 2.2, c); F.box(-L + 0.04, -0.75, fy, 0.08, 2.05, 0.8, c); F.box(-L + 0.04, 0.95, fy, 0.08, 2.05, 0.4, c); F.box(0, 0, fy + 2.05, 5.4, 0.14, 2.5, sh(c, 1.06)); F.box(0, 0, fy + 0.62, 5.24, 0.14, 2.4, st, false); G.ceil(F.X(0, 0), fy + 2.04, F.Z(0, 0), F.q & 1 ? 2.3 : 5.1, F.q & 1 ? 5.1 : 2.3, 0xb4ae9c);
    for (const b of [-1, 1]) F.wheel(-0.6, b * 1.12, y - 0.1, 0.36, true, b); G.tex(T.steel); F.box(3.3, 0, y + 0.2, 1.4, 0.1, 0.12, C.iron, false);
    G.tex(T.plaster); const g = F.h(0.6, 3); for (let i = 0; i < 4; i++) F.quad([-0.9 + i * 0.8, fy + 1.98, W], [-0.1 + i * 0.8, fy + 1.98, W], [-0.1 + i * 0.8, g + 1.95, 3.4], [-0.9 + i * 0.8, g + 1.95, 3.4], i % 2 ? 0xd2cdbd : st); for (const a of [-0.85, 2.25]) F.box(a, 3.36, F.h(a, 3.36) - 0.1, 0.06, 2.05, 0.06, 0x8d9296, false);
    const ins = G.indoor(true); G.tex(T.wood); F.box(1.8, -0.5, fy, 1.4, 0.45, 1.2, 0x54707c); F.box(-0.9, -0.85, fy, 1.8, 0.85, 0.5, C.plank); G.indoor(ins); G.tex(p);
    F.foot(0, 0, 5.2, 2.4); fire(F, -2.4, 4.6); for (const q of [[-3.9, 3.9, 0x4b6d86, 1], [-1.0, 5.1, 0xb07a2f, -1]]) { const g2 = F.h(q[0], q[1]); G.tex(T.plaster); F.quad([q[0] - 0.26, g2 + 0.4, q[1] - 0.24], [q[0] + 0.26, g2 + 0.4, q[1] - 0.24], [q[0] + 0.26, g2 + 0.44, q[1] + 0.24], [q[0] - 0.26, g2 + 0.44, q[1] + 0.24], q[2]); F.quad([q[0] - q[3] * 0.26, g2 + 0.42, q[1] - 0.24], [q[0] - q[3] * 0.26, g2 + 0.42, q[1] + 0.24], [q[0] - q[3] * 0.42, g2 + 0.95, q[1] + 0.24], [q[0] - q[3] * 0.42, g2 + 0.95, q[1] - 0.24], sh(q[2], 0.85)); for (const a of [-0.24, 0.24]) for (const b of [-0.22, 0.22]) F.box(q[0] + a, q[1] + b, g2 - 0.05, 0.04, 0.48, 0.04, 0x8d9296, false); } F.put(-3.2, 5.4, 0.62, 0.36, 0.42, 0xd6d3c6); F.put(-3.2, 5.4, 0.66, 0.08, 0.46, 0x35688f, false, 0.36); F.put(1.4, 2.7, 1.3, 0.7, 0.7, C.plank); F.crate(-4.4, -1, 0.85, false); F.loot(0.3, 0.2, fy); F.loot(1.6, 4.4, null); F.wall(3.8, 2, 4.6, false, 1.2);
    if (s.v) { const u = 6.8, v = -3.2, h = F.h(u, v); G.tex(T.plaster); for (const e of [-1, 1]) F.quad([u + e * 1.4, h, v - 1.3], [u + e * 1.4, h, v + 1.3], [u, h + 1.5, v + 1.3], [u, h + 1.5, v - 1.3], [0x9a6a2f, 0x35688f][s.c & 1]); F.quad([u - 1.4, h, v - 1.3], [u + 1.4, h, v - 1.3], [u, h + 1.5, v - 1.3], [u, h + 1.5, v - 1.3], 0x6d5a3a); F.solid(u, v, h, h + 0.7, 2.2, 2.4); F.solid(u, v, h + 0.7, h + 1.3, 0.9, 2.4); G.tex(p); }
  };

  /* ── 물탱크 ── 높은 다리 위의 둥근 통과 펌프실 */
  D.water = function (F, s) {
    const p = G.tex(T.concrete), y = F.h(0, 0), H = 6.4, c = s.v ? 0x35688f : 0xb0a878;
    for (const a of [-1.35, 1.35]) for (const b of [-1.35, 1.35]) { const g = F.h(a, b) - 0.3; F.box(a, b, g, 0.7, 0.7, 0.7, C.conc); F.box(a, b, g + 0.6, 0.3, y + H - g - 0.6, 0.3, 0xa09d92); } F.box(0, 0, y + H * 0.5, 3, 0.24, 0.24, 0xa09d92); F.box(0, 0, y + H * 0.5, 0.24, 0.24, 3, 0xa09d92); F.box(0, 0, y + H, 3.6, 0.3, 3.6, C.conc);
    G.tex(T.plaster); F.cyl(0, 0, y + H + 0.3, 1.7, 1.7, 2.5, 16, c); F.cyl(0, 0, y + H + 2.8, 1.82, 0.3, 0.7, 16, sh(c, 0.72)); F.cyl(0, 0, y + H + 3.5, 0.3, 0.26, 0.25, 8, C.iron); K.fine(() => { for (const q of [0.55, 1.55, 2.55]) F.cyl(0, 0, y + H + q, 1.74, 1.74, 0.09, 16, sh(c, 0.6)); }); G.tex(T.steel); for (const b of [-1.35, 1.35]) { for (const e of [-1, 1]) { F.quad([-1.35 * e, y + 0.8, b], [-1.35 * e, y + 0.92, b], [1.35 * e, y + H * 0.5, b], [1.35 * e, y + H * 0.5 - 0.12, b], 0x6f7678); F.quad([b, y + H * 0.5, -1.35 * e], [b, y + H * 0.5 + 0.12, -1.35 * e], [b, y + H, 1.35 * e], [b, y + H - 0.12, 1.35 * e], 0x6f7678); } } F.solid(0, 0, y + H + 0.3, y + H + 2.9, 2.9, 2.9); G.tex(T.steel); F.box(0.2, 0.2, y - 0.1, 0.22, H + 0.2, 0.22, 0x5f7a86); for (let i = 0; i < 15; i++) F.box(1.35, 1.56, y + 0.3 + i * 0.42, 0.42, 0.05, 0.05, C.iron, false); F.sign(0, 1.8, y + H + 1.6, 1.9, 0.6, 's', s.t || '들물 · 마을 물', 'warn');
    const yy = F.shed(5, -0.6, 3, 2.8, 2.4, 0xc2bda8, 0x4f5a60, T.concrete, 1.1); F.loot(5, -0.8, yy); F.put(2.6, -1.8, 1.4, 0.3, 0.3, 0x5f7a86); F.crate(-3.6, 1.2, 1.0, true); F.wall(-5.4, -3.4, 5.6, false, 1.15); F.logs(-1, 4.4, 2.6, 0.16, 4, true); G.tex(p);
  };

  /* ── 햇빛 전지판 ── 기운 판 두 줄. 뒤로 몸을 숨길 수 있다 */
  D.solar = function (F, s) {
    const p = G.tex(T.steel);
    for (const v of [-3.4, 1.6]) for (let i = 0; i < 4; i++) {
      const u = -6 + i * 3.4, g = F.h(u, v), a = [u - 1.55, g + 0.5, v + 1.05], b = [u + 1.55, g + 0.5, v + 1.05], c = [u + 1.55, g + 1.75, v - 0.85], d = [u - 1.55, g + 1.75, v - 0.85], k = (q) => [q[0], q[1] - 0.05, q[2] - 0.05];
      if (i === (v < 0 ? 2 : 0) && s.v) { F.put(u, v, 0.14, 0.7, 0.14, 0x8d9296, false); continue; }
      G.tex(T.roof); F.quad(a, b, c, d, 0x1f3a56, [u, g - 5, v - 5]); G.tex(T.steel); F.quad(k(a), k(b), k(c), k(d), 0x9a9f9f, [u, g + 9, v + 9]);
      for (let j = 1; j < 3; j++) { const q = -1.55 + j * 1.033; F.quad([u + q, g + 0.52, v + 1.06], [u + q + 0.05, g + 0.52, v + 1.06], [u + q + 0.05, g + 1.77, v - 0.84], [u + q, g + 1.77, v - 0.84], 0xaab2b4, [u, g - 5, v - 5]); }
      for (const e of [-1.2, 1.2]) { F.box(u + e, v - 0.7, g - 0.1, 0.1, 1.75, 0.1, 0x8d9296, false); F.box(u + e, v + 0.85, g - 0.1, 0.1, 0.72, 0.1, 0x8d9296, false); }
      F.solid(u, v + 0.6, g + 0.45, g + 0.9, 3.1, 0.8); F.solid(u, v - 0.15, g + 0.85, g + 1.35, 3.1, 0.8); F.solid(u, v - 0.6, g + 1.3, g + 1.75, 3.1, 0.5);
    }
    G.tex(p); const y = F.shed(8.8, -0.8, 2.7, 2.6, 2.3, 0xc0c0b2, 0x4f5a60, T.concrete, 1.1); F.loot(8.8, -1, y); F.fence(-8.6, -6, 15, true, 0x6d7478, 1.5); F.fence(-8.6, -6, 10, false, 0x6d7478, 1.5); F.crate(6, 3.4, 0.9, true);
  };

  /* ── 바위 무더기 ── 나무가 없는 비탈에서 몸을 숨길 자리 */
  D.rocks = function (F, s) {
    const n = 5 + (s.v || 0), a0 = F.r() * 6.28; F.rock(0, 0, 1.7, 2.1);
    for (let i = 1; i < n; i++) { const a = a0 + i * 2.4 + F.r() * 0.5, d = 1.9 + i * 0.42, r = 0.95 - i * 0.09 + F.r() * 0.25; F.rock(Math.cos(a) * d, Math.sin(a) * d * 0.85, r, r * (0.95 + F.r() * 0.5)); }
    K.fine(() => { for (let i = 0; i < 5; i++) { const a = F.r() * 6.28, d = 3.2 + F.r() * 1.8; F.rock(Math.cos(a) * d, Math.sin(a) * d, 0.2 + F.r() * 0.14, 0.18 + F.r() * 0.1, 0, true); } });
    if (s.l) F.loot(0.4, 5.2, null);
  };
})();
