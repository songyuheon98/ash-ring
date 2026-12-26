/* 잿빛 고리 · places16a — 들판의 작은 자리(2/4): 농가, 주유소, 길가 가게, 정류장, 검문 자리, 멈춘 수송 대열과 버스, 중계소, 사냥 망대, 정자, 당집, 묘역, 양 우리, 다랑이 돌담, 건초밭.
   함수 하나가 종류 하나다. F는 자리의 좌표틀(앞 = v+), s는 목록에 적은 값(v 모양 번호, n 층수, c 색 번호 …) */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, K = G.wild, C = K.C, D = K.kinds, sh = K.shade;
  const WALL = [0xcdc4ae, 0xaeb8b6, 0xb99a68, 0xb27a60, 0xd2cdbd], ROOF = [0x8f4a2c, 0x35688f, 0x4f5a60, 0x6a4a3a, 0x3d6b66];

  /* ── 탈것과 살림 ── */
  /* 짐차(길이 6.6 m): 앞은 u가 큰 쪽(rev면 반대), along이 아니면 v 방향으로 선다. kind 0 덮개, 1 빈 짐칸, 2 궤짝을 실은 짐칸 */
  const GLASS = 0x1c272f, LAMP = 0xd2d0c0, TAIL = 0x7c3226;
  K.truck = function (F, u, v, along, rev, kind, c) {
    const d = rev ? -1 : 1, at = (a, b) => (along ? [u + a * d, v + b] : [u + b, v + a * d]), y = F.h(u, v) - 0.06, B = (a, b, y0, la, h, lb, col, solid) => { const p = at(a, b); F.box(p[0], p[1], y + y0, along ? la : lb, h, along ? lb : la, col, solid); }, p = G.tex(T.plaster), body = (pts, cols, side) => F.prism(u, v, y, along, d, pts, cols, side), pane = (q, col) => F.pane(u, v, y, along, d, q, col), sol = (a, h0, h1, la, lb) => { const q = at(a, 0); F.solid(q[0], q[1], y + h0, y + h1, along ? la : lb, along ? lb : la); };
    B(-0.1, 0, 0.44, 6.3, 0.3, 0.86, C.black, false);
    /* 운전칸: 앞이 눕고 지붕이 둥근 네모 */
    body([[1.28, 0.6, 1.08], [1.28, 2.2, 1.0], [1.5, 2.36, 0.92], [2.55, 2.36, 0.92], [2.86, 2.16, 1.0], [3.2, 1.36, 1.08], [3.26, 0.6, 1.08]], [sh(c, 0.8), sh(c, 0.92), sh(c, 1.08), c, GLASS, c], c); sol(2.25, 0.5, 2.3, 1.95, 2.1);
    K.fine(() => {
      pane([[1.62, 1.42, 1.075], [2.98, 1.42, 1.075], [2.76, 2.06, 1.015], [1.62, 2.06, 1.015]], GLASS); pane([[1.5, 0.72, 1.08], [1.53, 0.72, 1.08], [1.53, 2.1, 1.01], [1.5, 2.1, 1.01]], sh(c, 0.5)); pane([[2.95, 0.78, 1.08], [2.98, 0.78, 1.08], [2.98, 1.36, 1.075], [2.95, 1.36, 1.075]], sh(c, 0.5)); pane([[1.3, 1.16, 1.08], [3.2, 1.16, 1.08], [3.2, 1.24, 1.08], [1.3, 1.24, 1.08]], sh(c, 0.72));
      for (const b of [-0.78, 0.78]) { B(3.24, b, 0.86, 0.06, 0.22, 0.3, LAMP, false); B(3.24, b, 1.12, 0.05, 0.08, 0.3, 0xb8782c, false); B(2.9, b * 1.55, 1.5, 0.06, 0.36, 0.18, C.black, false); } B(3.24, 0, 0.84, 0.05, 0.3, 1.05, 0x26292c, false); for (const h of [0.9, 1.0, 1.1]) B(3.27, 0, h, 0.03, 0.03, 1.0, 0x6b7072, false); B(3.05, 0.3, 2.0, 0.03, 0.03, 0.7, C.black, false); B(3.1, -0.35, 1.72, 0.03, 0.03, 0.6, C.black, false);
      for (const a of [2.35, -2.1]) for (const b of [-1, 1]) { const q = at(a, b); F.wheel(q[0], q[1], y, 0.5, along, b); } const q2 = at(-1.05, 0.95); void q2; for (const b of [-1.04, 1.04]) { B(0.45, b, 0.4, 0.95, 0.42, 0.34, 0x33383a, false); B(-3.24, b * 0.86, 0.66, 0.05, 0.16, 0.34, TAIL, false); }
    });
    for (const a of [2.35, -2.1]) B(a, 0, 0.02, 0.62, 0.7, 1.86, 0x1d2022, false);      // 멀리서 보이는 바퀴 덩이
    B(3.32, 0, 0.42, 0.16, 0.26, 2.2, C.iron, false);
    G.tex(T.wood); B(-1.05, 0, 0.88, 4.4, 0.18, 2.3, 0x6d5842); for (const b of [-1.11, 1.11]) B(-1.05, b, 1.06, 4.4, 0.5, 0.07, sh(c, 0.95)); B(-3.21, 0, 1.06, 0.07, 0.5, 2.3, sh(c, 0.95)); G.tex(T.plaster); B(1.12, 0, 1.06, 0.07, 1.1, 2.3, sh(c, 0.8));
    K.fine(() => { for (let i = 0; i < 5; i++) for (const b of [-1.16, 1.16]) B(-3.05 + i * 1.02, b, 0.9, 0.09, 0.68, 0.05, C.iron, false); });
    if (kind === 0) {                                        // 낡은 천 덮개: 살대마다 조금 꺼졌고 뒤는 걷혀 있다
      G.tex(T.cloth || T.plaster); const L = [[-1.14, 1.42], [-1.1, 2.3], [-0.72, 2.72], [0, 2.86], [0.72, 2.72], [1.1, 2.3], [1.14, 1.42]], Z = [1.12, 0.05, -1.03, -2.1, -3.2], P = (a, q, k) => { const w = at(a, q[0] * (1 - k * 0.3)); return [w[0], y + q[1] - (q[1] > 2 ? k : 0), w[1]]; }, o = [u, y + 1.6, v], k0 = 0x7d7c62;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const m = (Z[j] + Z[j + 1]) / 2, e = 0.09, t = (i * 7 + j * 3) % 5 * 0.03 + 0.92; F.quad(P(Z[j], L[i], 0), P(m, L[i], e), P(m, L[i + 1], e), P(Z[j], L[i + 1], 0), sh(k0, t), o); F.quad(P(m, L[i], e), P(Z[j + 1], L[i], 0), P(Z[j + 1], L[i + 1], 0), P(m, L[i + 1], e), sh(k0, t * 0.9), o); }
      F.quad(P(1.1, L[1], 0), P(1.1, L[5], 0), P(1.1, L[4], 0), P(1.1, L[2], 0), sh(k0, 0.7)); F.quad(P(1.1, L[0], 0), P(1.1, L[6], 0), P(1.1, L[5], 0), P(1.1, L[1], 0), sh(k0, 0.7)); F.quad(P(-3.21, L[2], 0), P(-3.21, L[4], 0), P(-3.21, [0.95, 2.35], 0), P(-3.21, [-0.95, 2.35], 0), sh(k0, 0.75)); sol(-1, 1.06, 2.72, 4.2, 2.2);
    } else if (kind === 2) { const a = at(-0.2, -0.3), b = at(-1.9, 0.35), e = at(-0.3, -0.25); F.crate(a[0], a[1], 1.1, false, y + 1.06); F.crate(b[0], b[1], 1.0, false, y + 1.06); F.crate(e[0], e[1], 0.7, false, y + 2.16); }
    G.tex(p);
  };
  /* 버려진 승용차 */
  K.wreck = function (F, u, v, along, c) {
    const y = F.h(u, v) - 0.05, d = F.r() < 0.5 ? 1 : -1, pick = F.r() < 0.4, B = (a, b, y0, la, h, lb, col, solid) => F.box(along ? u + a * d : u + b, along ? v + b : v + a * d, y + y0, along ? la : lb, h, along ? lb : la, col, solid), p = G.tex(T.plaster), body = (pts, cols, side) => F.prism(u, v, y, along, d, pts, cols, side), pane = (q, col) => F.pane(u, v, y, along, d, q, col), sol = (a, h0, h1, la, lb) => F.solid(along ? u + a * d : u, along ? v : v + a * d, y + h0, y + h1, along ? la : lb, along ? lb : la), dk = sh(c, 0.55);
    body([[-2.08, 0.3, 0.8], [-2.16, 0.58, 0.87], [-2.02, 0.94, 0.83], [0.98, 0.96, 0.84], [1.92, 0.82, 0.79], [2.14, 0.58, 0.86], [2.06, 0.3, 0.8]], [C.black, c, pick ? 0x24292c : c, sh(c, 1.06), c, C.black], c); sol(0, 0.15, 0.95, 4.25, 1.72);
    const cab = pick ? [[-0.42, 0.94, 0.8], [-0.3, 1.5, 0.67], [0.38, 1.52, 0.67], [1.04, 0.94, 0.79]] : [[-1.58, 0.94, 0.8], [-1.02, 1.44, 0.65], [0.26, 1.47, 0.65], [1.0, 0.94, 0.79]]; body(cab, [GLASS, sh(c, 1.08), GLASS], c); sol(pick ? 0.3 : -0.3, 0.95, 1.46, pick ? 1.1 : 2.0, 1.45);
    if (pick) { for (const b of [-0.8, 0.8]) B(-1.22, b, 0.92, 1.6, 0.16, 0.09, c, false); B(-2.02, 0, 0.92, 0.08, 0.16, 1.68, c, false); }
    for (const a of [-1.32, 1.32]) B(a, 0, 0.02, 0.44, 0.46, 1.5, 0x1d2022, false);
    K.fine(() => {
      if (pick) pane([[-0.28, 1.0, 0.79], [0.82, 1.0, 0.79], [0.34, 1.42, 0.69], [-0.22, 1.42, 0.69]], GLASS); else { pane([[-1.3, 1.0, 0.79], [-0.34, 1.0, 0.79], [-0.34, 1.38, 0.68], [-0.94, 1.38, 0.68]], GLASS); pane([[-0.22, 1.0, 0.79], [0.78, 1.0, 0.79], [0.28, 1.38, 0.68], [-0.22, 1.38, 0.68]], GLASS); }
      pane([[-0.3, 0.42, 0.835], [-0.27, 0.42, 0.835], [-0.27, 0.94, 0.835], [-0.3, 0.94, 0.835]], dk); pane([[0.86, 0.42, 0.83], [0.89, 0.42, 0.83], [0.89, 0.92, 0.832], [0.86, 0.92, 0.832]], dk); pane([[-1.95, 0.6, 0.868], [1.95, 0.6, 0.862], [1.95, 0.66, 0.856], [-1.95, 0.66, 0.862]], dk); pane([[-0.62, 0.76, 0.853], [-0.42, 0.76, 0.853], [-0.42, 0.8, 0.85], [-0.62, 0.8, 0.85]], C.black);
      for (const b of [-0.58, 0.58]) { B(2.1, b, 0.56, 0.05, 0.14, 0.34, LAMP, false); B(-2.13, b, 0.62, 0.05, 0.15, 0.32, TAIL, false); B(0.78, b * 1.55, 1.0, 0.08, 0.13, 0.18, c, false); } B(2.13, 0, 0.34, 0.1, 0.14, 1.64, 0x3a3e40, false); B(-2.13, 0, 0.34, 0.1, 0.14, 1.64, 0x3a3e40, false); B(2.12, 0, 0.56, 0.03, 0.12, 0.7, C.black, false);
      let miss = (F.r() * 6) | 0; for (const a of [-1.32, 1.32]) for (const b of [-1, 1]) if (miss-- !== 0) F.wheel(along ? u + a * d : u + b * 0.8, along ? v + b * 0.8 : v + a * d, y, 0.33, along, b);
      B(1.45, 0.12, 0.885, 0.7, 0.02, 0.5, 0x6b4a34, false);      // 녹
    });
    G.tex(p);
  };
  /* 경운기와 짐수레 */
  K.tractor = function (F, u, v, c) {
    const y = F.h(u, v) - 0.04, p = G.tex(T.steel);
    F.box(u, v + 1.1, y + 0.55, 0.75, 0.62, 1.6, c); F.box(u, v + 1.92, y + 0.6, 0.6, 0.5, 0.08, C.iron, false); F.box(u, v - 0.3, y + 0.5, 0.9, 0.3, 1.3, C.iron); F.box(u, v - 0.6, y + 0.8, 0.5, 0.35, 0.45, 0x2b2f33); F.box(u + 0.28, v + 1.0, y + 1.17, 0.09, 0.7, 0.09, C.black, false);
    for (const a of [-0.75, 0.75]) for (const b of [-0.95, 0.35]) F.box(u + a, v + b * 0.7 - 0.2, y + 1.05, 0.06, 1.0, 0.06, C.iron, false);
    F.box(u, v - 0.4, y + 2.05, 1.7, 0.08, 1.3, c, false); F.solid(u, v + 0.35, y, y + 1.2, 1.3, 2.9);
    for (const k of [-1, 1]) { F.wheel(u + k * 0.62, v - 0.5, y, 0.62, false, k); F.wheel(u + k * 0.45, v + 1.5, y, 0.34, false, k); }
    G.tex(p);
  };
  /* 장독: 항아리 하나 */
  const jar = (F, u, v, k) => { const g = F.h(u, v) - 0.04, c = F.pick([0x4a2f22, 0x55382a, 0x3f2a20]), p = G.tex(T.plaster); F.cyl(u, v, g, 0.21 * k, 0.33 * k, 0.42 * k, 5, c); F.cyl(u, v, g + 0.42 * k, 0.33 * k, 0.24 * k, 0.24 * k, 5, sh(c, 1.15)); if (k > 1) F.solid(u, v, g, g + 0.66 * k, 0.5 * k, 0.5 * k); G.tex(p); };
  /* 빨랫줄 */
  const laundry = (F, u, v, len) => K.fine(() => { const p = G.tex(T.wood), g = F.h(u, v); for (const a of [0, len]) F.box(u + a, v, F.h(u + a, v) - 0.1, 0.09, 2.0, 0.09, C.dark, false); G.tex(T.plaster); const L = [0xc9c4b4, 0x4b6d86, 0xb99a4a, 0xd8d4c8]; for (let i = 0, a = 0.5; a < len - 0.7; i++) { const w = 0.55 + F.r() * 0.5, h = 0.6 + F.r() * 0.5; F.quad([u + a, g + 1.78, v], [u + a + w, g + 1.76, v], [u + a + w, g + 1.76 - h, v + 0.08], [u + a, g + 1.78 - h, v + 0.08], L[i % 4]); a += w + 0.25; } G.tex(p); });
  /* 긴 의자 */
  const bench = (F, u, v, along, y) => { const g = y === undefined ? F.h(u, v) : y, p = G.tex(T.wood); F.box(u, v, g + 0.38, along ? 1.6 : 0.42, 0.08, along ? 0.42 : 1.6, C.plank); for (const a of [-0.6, 0.6]) F.box(along ? u + a : u, along ? v : v + a, g - 0.1, along ? 0.1 : 0.36, 0.48, along ? 0.36 : 0.1, C.dark, false); G.tex(p); };
  K.bench = bench; K.jar = jar;
  /* 격자 철탑: 다리 넷과 지그재그 살. 납작한 띠라서 싸다. 세운 높이 h, 밑너비 w0, 윗너비 w1, lv 단 */
  K.mast = function (x, z, y, w0, w1, h, lv, c, t) {
    const p = G.tex(T.plaster), k = t || 0.1, W = (i) => (w0 + (w1 - w0) * (i / lv)) / 2, Y = (i) => y + h * (1 - Math.pow(1 - i / lv, 1.25));
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const A = [x + (a * w0) / 2, y, z + (b * w0) / 2], B = [x + (a * w1) / 2, y + h, z + (b * w1) / 2];
      G.quad(A, [A[0] - a * k, y, A[2]], [B[0] - a * k, B[1], B[2]], B, c, true); G.quad(A, [A[0], y, A[2] - b * k], [B[0], B[1], B[2] - b * k], B, sh(c, 0.85), true);
    }
    for (let i = 0; i < lv; i++) for (let f = 0; f < 4; f++) {
      const s = (i + f) % 2 ? 1 : -1, a = W(i), b = W(i + 1), y0 = Y(i), y1 = Y(i + 1), q = k * 0.8, o = f < 2 ? -1 : 1;
      if (f % 2) G.quad([x - s * a, y0, z + o * a], [x - s * a, y0 + q, z + o * a], [x + s * b, y1, z + o * b], [x + s * b, y1 - q, z + o * b], sh(c, 0.92), true); else G.quad([x + o * a, y0, z - s * a], [x + o * a, y0 + q, z - s * a], [x + o * b, y1, z + s * b], [x + o * b, y1 - q, z + s * b], sh(c, 0.92), true);
    }
    G.tex(p);
  };

  /* 곡식 저장통: 골함석 원통에 고깔 지붕. 멀리서도 농가를 알아보게 한다 */
  K.silo = function (F, u, v, r, h, c) {
    const g = F.low(u, v, r * 2, r * 2) - 0.15, p = G.tex(T.concrete); F.cyl(u, v, g, r + 0.25, r + 0.25, 0.5, 14, 0x8d8f86); G.tex(T.ribbed); F.cyl(u, v, g + 0.5, r, r, h, 14, c); G.tex(T.plaster); F.cyl(u, v, g + 0.5 + h, r + 0.12, 0.25, r * 0.62, 14, sh(c, 0.82)); F.cyl(u, v, g + 0.5 + h + r * 0.62, 0.25, 0.2, 0.3, 8, C.iron); F.solid(u, v, g, g + 0.5 + h, r * 1.72, r * 1.72); F.solid(u, v, g, g + 0.5 + h, r * 1.95, r * 1.1); F.solid(u, v, g, g + 0.5 + h, r * 1.1, r * 1.95); F.solid(u, v, g + 0.5 + h, g + 0.5 + h + r * 0.55, r, r); F.foot(u, v, r * 2, r * 2);
    K.fine(() => { const q = v + r + 0.1; for (const e of [-0.2, 0.2]) F.box(u + e, q, g + 0.7, 0.04, h, 0.04, C.iron, false); for (let i = 0; i < h / 0.38; i++) F.box(u, q, g + 0.9 + i * 0.38, 0.4, 0.035, 0.035, C.iron, false); for (const k of [0.3, 0.62]) F.box(u - r * 0.5, v + r * 0.9, g + 0.5 + h * k, 0.5, 0.5, 0.06, 0x6b4a34, false); }); G.tex(p);
  };
  /* 비닐 온실: 쇠살대 아홉에 찢어진 비닐. 옆은 낮은 널로 막혀 웅크리면 몸이 가려진다 */
  K.tunnel = function (F, u, v, L, rip) {
    const R = 1.75, n = 6, m = Math.round(L / 1.5), st = L / m, y = F.h(u, v) - 0.05, p = G.tex(T.plaster), P = (i, a) => { const t = (i / n) * Math.PI; return [u + Math.cos(t) * R, y + 0.25 + Math.sin(t) * R * 1.12, v - L / 2 + a * st]; };
    for (const e of [-1, 1]) F.box(u + e * R, v, F.low(u + e * R, v, 0.1, L) - 0.1, 0.09, y + 0.72 - F.low(u + e * R, v, 0.1, L), L, 0x7a6a52);
    for (let a = 0; a < m; a++) for (let i = 0; i < n; i++) if ((a * 5 + i * 3 + rip) % 9 > 1) F.quad(P(i, a), P(i, a + 1), P(i + 1, a + 1), P(i + 1, a), (a + i) % 3 ? 0xc3cdc8 : 0xaebbb8);
    K.fine(() => { G.tex(T.plaster); for (let a = 0; a <= m; a++) for (let i = 0; i < n; i++) { const A = P(i, a), B = P(i + 1, a); F.quad(A, B, [B[0], B[1], B[2] + 0.05], [A[0], A[1], A[2] + 0.05], 0x8d9296); } G.tex(T.dirt); for (const e of [-0.85, 0.85]) F.box(u + e, v, y - 0.05, 0.75, 0.22, L - 0.8, 0x6b5138, false); });
    for (const e of [-1, 1]) for (let b = v - L / 2 + 1.4; b < v + L / 2 - 1; b += 1.5) G.plant('crop', F.X(u + e * 0.85, b), F.Z(u + e * 0.85, b), 0.7);
    F.solid(u, v, y + 1.95, y + 2.2, 1.6, L); G.tex(p);
  };
  /* 둘째 배치: 살림집은 같고, 헛간은 뒤로 물러나 옆을 보며, 저장통과 온실이 마당을 두른다 */
  function farm2(F, s, v, c) {
    const bc = [0x7a4f3c, 0x5f7470][v & 1], B = F.bld({ u: 6.4, v: -5.6, w: 9, d: 5.8, n: 1, h: 3.3, wall: bc, tex: v & 1 ? T.ribbed : T.wood, trim: sh(bc, 0.7), roof: 'gable', roofC: ROOF[(c + v + 2) % 5], doors: [{ s: 's', c: 1.8, w: 2.8, h: 2.6 }, { s: 'w', c: 0.9, w: 1.1 }], win: { w: 1.2, h: 0.7, sill: 1.8, gap: 4.4, sides: 'e' }, use: 'farm', furnish: false, loot: 0, extras: false, canopy: false, chimney: false }), y = B.y + 0.06, ins = G.indoor(true); F.loot(6.2, -6.4, y);
    F.bale(3.1, -7.8, y, true); F.bale(4.5, -7.8, y, true); F.bale(3.8, -7.8, y + 0.62, true); F.crate(9.9, -7.4, 0.9, false, y); G.indoor(ins);
    K.silo(F, 13.2, -4.2, 1.7, v & 1 ? 6.2 : 7.4, v & 1 ? 0xa9aca2 : 0x8f9a98);
    if (v & 1) { K.tunnel(F, 9.4, 3.4, 7.5, c); K.wreck(F, -7, 4, true, 0x5f7a86); F.logs(3.4, 4.6, 2.6, 0.17, 5, true); F.put(5, 2.2, 0.5, 0.42, 0.5, 0x6d5a46); }
    else { F.wall(5.4, 2.2, 5.6, true, 1.0); F.wall(5.2, 2.5, 3.8, false, 1.0); F.lean(9.4, 3.9, 2.4, 1.9, 1.5, 1.8, 0x6d7478); F.bale(9.2, 3.6, undefined, true); laundry(F, -9, 4, 4.4); K.tractor(F, 2.4, 1.0, 0x35688f); }
    F.wall(-12, 6.4, 11, true, 1.15); F.wall(-12, -5, 11.4, false, 1.2); if (!(v & 1)) F.wall(3.2, 6.4, 8.8, true, 1.15);
    const p = G.tex(T.stone); for (const a of [-0.7, 2.9]) F.put(a, 6.4, 0.7, 1.6, 0.7, 0x7c776e); G.tex(p);
    for (const q of [[-10.9, 1.8, 1.25], [-10.1, 1.6, 0.95], [-10.7, 2.7, 1.15], [-11.1, 3.5, 0.9]]) jar(F, q[0], q[1], q[2]);
    F.crate(-0.4, -6.6, 1.0, true); if (s.car) F.car(2, 10, Math.PI / 2);
  }

  /* ── 외딴 농가 ── 살림집, 헛간, 돌담 두른 마당. v로 마당의 물건이 달라진다 */
  D.farm = function (F, s) {
    const v = s.v || 0, c = s.c || 0, two = s.n === 2, w = two ? 8.4 : 9.2;
    F.bld({ u: -5.4, v: -2.4, w: w, d: 6.4, n: two ? 2 : 1, h: 2.9, wall: WALL[c % 5], base: two ? 0x8b8478 : undefined, trim: [0x6b5a45, 0x8d8f86, 0x54707c][c % 3], roof: 'gable', roofC: ROOF[(c + v) % 5], doors: [{ s: 's', c: 1.1 }, two ? { s: 'e', c: 1.6, w: 1.1 } : { s: 'n', c: -2.2, w: 1.1 }], win: { w: 1.4, h: 1.15, sill: 0.95, gap: 4.1 }, use: 'home', stair: two ? 'nw' : false, loot: 1, extras: false });
    if (v > 1) { farm2(F, s, v, c); return; }
    /* 헛간: 앞은 넓은 문, 옆은 작은 문. 안에는 짚단과 궤짝 */
    const bc = [0x7d8488, 0x7a4f3c, 0x5f7470, 0x8c7a58][(v + c) % 4], B = F.bld({ u: 7, v: -2.6, w: 6.2, d: 8, n: 1, h: 3.4, wall: bc, tex: v % 2 ? T.wood : T.ribbed, trim: sh(bc, 0.7), roof: 'gable', roofC: ROOF[(c + v + 2) % 5], doors: [{ s: 's', c: -0.6, w: 2.8, h: 2.7 }, { s: 'w', c: -2, w: 1.1 }], win: { w: 1.2, h: 0.7, sill: 1.9, gap: 4.4, sides: 'e' }, use: 'farm', furnish: false, loot: 1, extras: false, canopy: false, chimney: false }), y = B.y + 0.06, ins = G.indoor(true);
    F.bale(9.1, -5.6, y); F.bale(9.1, -4.2, y); F.bale(9.1, -4.9, y + 0.62); F.bale(8.2, -5.7, y, true); F.crate(4.9, -5.7, 0.9, false, y); G.indoor(ins);
    /* 돌담: 앞은 대문 자리를 비우고, 왼쪽 옆 */
    F.wall(-12, 6.4, 11, true, 1.15); F.wall(3.2, 6.4, 8.8, true, 1.15); F.wall(-12, -5, 11.4, false, 1.2);
    const p = G.tex(T.stone); for (const a of [-0.7, 2.9]) F.put(a, 6.4, 0.7, 1.6, 0.7, 0x7c776e); G.tex(p);
    for (const q of [[-10.9, 1.8, 1.25], [-10.1, 1.6, 0.95], [-10.7, 2.7, 1.15]]) jar(F, q[0], q[1], q[2]);
    if (v === 0) { K.tractor(F, 4.6, 3.2, 0xa5482e); laundry(F, -8.6, 4.3, 5); }
    else if (v === 1) { F.bale(8.2, 3.2, undefined, true); F.bale(9.5, 3.2, undefined, true); const t = F.bale(8.6, 3.9, undefined, true); F.bale(8.8, 3.4, t, true); F.roll(-7, 4.4, true); }
    if (v % 2) F.crate(0.4, -6, 1.0, true); else F.loot(-1.2, 3.4, null); if (s.car) F.car(2, 10, Math.PI / 2);
  };

  /* ── 주유소 ── 지붕 아래 주유기 둘, 유리창 넓은 매점, 높은 값판 */
  D.fuel = function (F) {
    const y = F.h(0, 1.5), p = G.tex(T.concrete);
    for (const a of [-3, 3]) { F.box(a, 1.5, y - 0.2, 1.1, 0.36, 4.6, 0x9a978e); G.tex(T.plaster); F.box(a, 1.5, y - 0.2, 0.38, 4.8, 0.38, 0xb9bcb6); for (const q of [-1.3, 1.3]) { F.box(a, 1.5 + q, y + 0.16, 0.62, 1.5, 0.85, 0xb8862c); for (const k of [-1, 1]) F.box(a + k * 0.32, 1.5 + q, y + 1.0, 0.02, 0.42, 0.6, C.black, false); F.box(a, 1.5 + q, y + 1.66, 0.7, 0.18, 0.92, 0x2f5d7a, false); K.fine(() => { for (const k of [-1, 1]) { F.box(a + k * 0.33, 1.5 + q, y + 1.2, 0.02, 0.16, 0.44, 0x9fb8a8, false); for (const e of [-0.2, 0.2]) F.box(a + k * 0.35, 1.5 + q + e, y + 0.72, 0.08, 0.24, 0.08, 0x2b2f33, false); F.quad([a + k * 0.36, y + 0.74, 1.3 + q], [a + k * 0.62, y + 0.3, 1.36 + q], [a + k * 0.62, y + 0.3, 1.41 + q], [a + k * 0.36, y + 0.79, 1.35 + q], 0x1b1e20); F.quad([a + k * 0.62, y + 0.3, 1.36 + q], [a + k * 0.4, y + 0.95, 1.6 + q], [a + k * 0.4, y + 0.99, 1.65 + q], [a + k * 0.62, y + 0.35, 1.41 + q], 0x1b1e20); } }); } G.tex(T.concrete); }
    K.fine(() => { for (const a of [-1.6, 1.6]) for (const b of [-0.4, 3.4]) F.box(a * 1.6, b, y + 4.44, 1.5, 0.06, 0.4, 0xe4e2d4, false); for (const b of [-2.0, 5.0]) for (const a of [-4.6, -1.4, 1.4, 4.6]) F.box(a, b, y + 0.012, 0.14, 0.012, 1.6, 0xd2cda8, false); }); G.tex(T.plaster); F.box(0, 1.5, y + 4.5, 11, 0.62, 7.6, 0xcfd2cc); F.box(0, 1.5, y + 4.62, 11.06, 0.2, 7.66, 0x2f5d7a, false); G.ceil(F.X(0, 1.5), y + 4.49, F.Z(0, 1.5), F.q & 1 ? 7.6 : 11, F.q & 1 ? 11 : 7.6, 0xb4b6ae);
    const B = F.bld({ u: 0, v: -7.4, w: 9.6, d: 5.6, n: 1, h: 3.1, wall: 0xc4c6be, base: 0x9aa6a8, trim: 0x2f5d7a, roof: 'flat', roofC: 0x6b6f6c, shop: 's', stair: 'nw', doors: [{ s: 's', c: 0.2, w: 1.6 }, { s: 'e', c: 1.4, w: 1.1 }], win: { w: 1.4, h: 0.9, sill: 1.2, gap: 4.4 }, use: 'shop', loot: 1, extras: false });
    F.sign(0, 5.38, y + 4.81, 3.2, 0.52, 's', '해오름 주유소|매점 · 화장실', 'shop');
    G.tex(T.plaster); const g = F.h(-7.6, 5); F.box(-7.6, 5, g - 0.2, 0.3, 4.35, 0.3, 0x8d9296); F.box(-7.6, 5, g + 4.1, 1.7, 2.0, 0.24, 0x2f5d7a, false); for (const k of ['s', 'n']) F.sign(-7.6, 5 + (k === 's' ? 0.14 : -0.14), g + 5.1, 1.5, 1.8, k, '해오름|휘발유|경유|없음', 'price');
    K.wreck(F, 5.6, 1.6, false, 0x8a8f8a); F.drum(-5.4, -4, 0x2f5d8a); F.drum(-6, -3.6, 0xb8862c); F.barrier(8, 5.4, true); F.barrier(-9.2, 0.4, false); F.crate(-6.6, -7.4, 1.1, false); F.crate(-6.5, -6.2, 0.9, true);
    G.tex(p); F.foot(0, 1.5, 11, 7.6); F.loot(1.2, 1.2, null); F.car(-0.2, 1.4, 0);
  };

  /* ── 길가 가게 ── */
  D.shop = function (F, s) {
    const c = s.c || 0, two = s.n === 2, nm = s.t || '들머리 상회', B = F.bld({ u: 0, v: -3, w: 8.4, d: 6.2, n: two ? 2 : 1, h: 3, wall: WALL[c % 5], base: [0x5f7f86, 0x9a8a5a, 0x8c8f88][c % 3], trim: 0x6b5a45, roof: two ? 'flat' : 'gable', roofC: ROOF[(c + 1) % 5], shop: 's', stair: two ? 'nw' : false, access: false, doors: [{ s: 's', c: 0.1, w: 1.5 }, { s: 'e', c: 1.5, w: 1.1 }], win: { w: 1.3, h: 1.1, sill: 1, gap: 4 }, use: two ? ['shop', 'home'] : 'shop', extras: false, loot: 1 });
    const own = !(G.kit && G.kit.INNER), sy = own ? B.y + 2.86 : B.y + 3.42, sv = own ? 0.16 : 0.62; if (!own) { const q = G.tex(T.plaster); F.box(-0.2, sv - 0.09, sy - 0.42, 4.7, 0.84, 0.12, 0x26323a, false); for (const a of [-1.9, 1.5]) F.box(a, sv - 0.4, sy - 0.1, 0.06, 0.06, 0.6, C.iron, false); G.tex(q); }
    F.sign(-0.2, sv, sy, 4.4, 0.66, 's', nm, 'shop');
    /* 차양: 두 색 띠 */
    const p = G.tex(T.plaster); if (own) for (let i = 0; i < 8; i++) { const a = -4 + i, k = i % 2 ? 0xcfcabb : [0x35688f, 0xa87b2a, 0x54707c][c % 3]; if (i > 2 && i < 6) continue; F.quad([a, B.y + 2.5, 0.1], [a + 1, B.y + 2.5, 0.1], [a + 1, B.y + 2.12, 1.3], [a, B.y + 2.12, 1.3], k); }
    /* 자동판매기, 평상, 빈 궤짝 */
    G.tex(T.plaster); F.put(-5, -0.7, 0.95, 1.85, 0.8, 0x2f5d8a); K.fine(() => { const g = F.h(-5, -0.7); F.box(-5.08, -0.28, g + 0.72, 0.62, 0.98, 0.03, 0x1b262e, false); for (let i = 0; i < 9; i++) F.box(-5.28 + (i % 3) * 0.2, -0.265, g + 0.8 + ((i / 3) | 0) * 0.3, 0.1, 0.19, 0.03, [0xc79a2e, 0xd6d3c6, 0x7fa0ae, 0xb0602c][(i * 5) % 4], false); F.box(-4.64, -0.28, g + 1.1, 0.1, 0.3, 0.03, 0xd2d6cf, false); F.box(-5.06, -0.28, g + 0.3, 0.6, 0.2, 0.03, C.black, false); }); G.tex(T.wood); F.put(3.2, 2.6, 2.4, 0.42, 1.7, C.plank); G.tex(p);
    bench(F, -2.6, 2.2, true); F.crate(5.1, -4.6, 1.05, !two); F.crate(5.1, -3.4, 0.8); F.drum(-4.9, -4.8, 0x8a5a2f); if (two) F.loot(0.6, 2.4, null); if (s.car) F.car(-1, 6, Math.PI / 2);
    if (c % 2) F.wall(-9, 1.4, 3, true, 1.1); else F.barrier(6.6, 1.6, true);
  };

  /* ── 정류장 ── 등 뒤가 막힌 작은 지붕. 앞(v+)이 길 */
  D.stop = function (F, s) {
    const v = s.v || 0, y = F.h(0, 0), p = G.tex(v ? T.wood : T.concrete), c = v ? 0x7a6347 : 0xb2ab9b;
    F.box(0, 0, F.low(0, 0, 3.8, 1.9) - 0.1, 3.8, y + 0.14 - F.low(0, 0, 3.8, 1.9), 1.9, 0x8d8f86); F.deck(0, 0, 3.8, 1.9, y + 0.04);
    if (v === 2) { F.box(0, -0.82, y, 3.6, 1.0, 0.16, c); for (const a of [-1.72, 1.72]) for (const b of [-0.82, 0.7]) F.box(a, b, y, 0.14, 2.35, 0.14, c); } else { F.box(0, -0.82, y, 3.6, 2.35, 0.16, c); for (const a of [-1.72, 1.72]) F.box(a, -0.25, y, 0.16, 2.35, 1.1, c); }
    G.tex(T.roof); F.box(0, 0, y + 2.35, 4.2, 0.16, 2.3, ROOF[(s.c || 0) % 5]); G.ceil(F.X(0, 0), y + 2.34, F.Z(0, 0), F.q & 1 ? 2.2 : 4, F.q & 1 ? 4 : 2.2, 0xa8a294);
    bench(F, -0.2, -0.45, true, y + 0.04); G.tex(T.steel); const g = F.h(2.8, 0.7); F.box(2.8, 0.7, g - 0.1, 0.09, 2.2, 0.09, 0x8d9296, false); F.box(2.8, 0.7, g + 2.05, 0.62, 0.62, 0.05, 0x2f5d7a, false);
    for (const k of ['s', 'n']) F.sign(2.8, 0.7 + (k === 's' ? 0.035 : -0.035), g + 2.36, 0.6, 0.6, k, s.t || '들머리', 'stop');
    F.sign(0, -0.73, y + 1.75, 1.7, 0.4, 's', s.t || '들머리', 'plate'); G.tex(p); F.foot(0, 0, 3.8, 1.9); if (v !== 1) F.loot(1, 0.15, y + 0.04);
    if (v === 1) F.crate(-2.7, -0.2, 0.9); else F.drum(-2.5, 0, 0x6d7478);
  };

  /* ── 검문 자리 ── 길은 u 방향으로 한가운데(v = 0)를 지난다. 모래주머니를 엇갈려 쌓아 4 m만 틔웠다 */
  D.block = function (F, s) {
    const W = s.v ? 0.6 : 0, k = s.w || 3.7;                     // k: 막은 것의 가운데가 길 한가운데에서 떨어진 거리
    F.bags(-5, -k, 3.2, false, 3); F.bags(5.4, k, 3.2, false, 3); F.bags(-6.2, -k - 1.9, 2.0, true, 3); F.bags(6.6, k + 1.9, 2.0, true, 3);
    F.barrier(-1.4, k - 0.2, true); F.barrier(1.6, -k + 0.2, true, 0xa08a4a); F.barrier(-4.4, k + 1.2, false); if (W) F.barrier(4.2, -k - 1.3, false);
    const y = F.shed(0.4, -k - 4.2, 2.3, 2.1, 2.3, 0x9aa3a0, 0x35688f, T.ribbed, 1.0);
    /* 부러진 차단봉 */
    const p = G.tex(T.steel), g = F.h(-0.4, -k - 1.4); F.put(-0.4, -k - 1.4, 0.4, 1.05, 0.4, 0xb8862c); for (let i = 0; i < 4; i++) F.quad([-0.35, g + 0.95 + i * 0.75, -k - 1.35 + i * 0.5], [-0.35, g + 1.1 + i * 0.75, -k - 1.4 + i * 0.5], [-0.35, g + 1.85 + i * 0.75, -k - 0.9 + i * 0.5], [-0.35, g + 1.7 + i * 0.75, -k - 0.85 + i * 0.5], i % 2 ? 0x2b2f33 : 0xd2cfc2);
    F.sign(0.4, -k - 3.08, y + 2.5, 1.7, 0.42, 's', '검문 · 정지', 'warn'); G.tex(p);
    F.drum(3.4, -k - 0.6, 0x8a5a2f); F.drum(-6.9, -k - 0.6, 0x2f5d8a); F.crate(-3.6, -k - 1.7, 1.0, false); F.loot(0.4, -k - 4.4, y); F.loot(6.8, k + 0.9, null);
    if (W) K.wreck(F, 9.6, k + 1.4, true, 0x6b7a6e);
  };

  /* ── 멈춘 수송 대열 ── 길섶을 따라 u 방향으로 늘어섰다 */
  D.convoy = function (F, s) {
    const v = s.v || 0, c = [0x59604a, 0x5b6468, 0x6e6348][v % 3];
    K.truck(F, -9, 0.2, true, v === 1, 0, c); K.truck(F, 0.4, v === 2 ? 1.4 : -0.5, true, v === 1, 2, sh(c, 1.1)); if (v !== 1) K.truck(F, 9.4, -2.4, false, false, 1, c); else K.wreck(F, 9, 0, true, c);
    F.crate(4.9, 0.6, 1.05, false); F.crate(4.8, -0.8, 0.8); F.crate(-4.4, -1.5, 0.9, false); F.bags(-4.3, 1.5, 2.6, true, 2); F.barrier(5.2, -4.2, true); F.drum(12, 0.4, 0x2f5d8a); F.drum(11.7, 1.1, 0x59604a);
    F.loot(-13.2, 0, null); F.loot(0.6, -2.6, null); F.loot(7, -4.6, null);
  };

  /* ── 버려진 버스 ── 안으로 들어가 앞문에서 뒷문으로 빠져나갈 수 있다. 앞은 u+ */
  D.bus = function (F, s) {
    const c = [0x35688f, 0xb08a34, 0x6d8a86][(s.c || 0) % 3], y = F.top(0, 0, 9.4, 2.5) - 0.02, L = 4.7, fy = y + 0.38, lo = F.low(0, 0, 9.4, 2.5) - 0.1, p = G.tex(T.plaster), W = 1.25, up = sh(c, 0.9);
    F.box(0, 0, lo, 9.4, fy - lo, 2.5, C.iron); F.deck(0, 0, 9.4, 2.5, fy);
    /* 옆판: 앞문은 +v 쪽 앞, 뒷문은 뒤 끝 */
    F.box(-0.75, W - 0.05, fy, 7.9, 0.85, 0.1, c); F.box(4.5, W - 0.05, fy, 0.4, 0.85, 0.1, c); F.box(0, -W + 0.05, fy, 9.4, 0.85, 0.1, c);
    F.box(L - 0.05, 0, fy, 0.1, 0.8, 2.3, c); for (const b of [-0.88, 0.88]) F.box(-L + 0.05, b, fy, 0.1, 2.1, 0.7, c);
    { const R = 0xc9c8bc; F.prism(0, 0, fy, true, 1, [[-4.7, 1.94, 1.25], [-4.66, 2.14, 1.2], [-4.45, 2.3, 1.02], [4.45, 2.3, 1.02], [4.66, 2.14, 1.2], [4.7, 1.94, 1.25]], [c, R, R, R, c], null); for (const e of [-1, 1]) { F.quad([-4.7, fy + 1.94, e * 1.25], [4.7, fy + 1.94, e * 1.25], [4.66, fy + 2.14, e * 1.2], [-4.66, fy + 2.14, e * 1.2], c, [0, fy + 1.9, 0]); F.quad([-4.66, fy + 2.14, e * 1.2], [4.66, fy + 2.14, e * 1.2], [4.45, fy + 2.3, e * 1.02], [-4.45, fy + 2.3, e * 1.02], R, [0, fy + 1.5, 0]); } F.solid(0, 0, fy + 1.98, fy + 2.28, 9.4, 2.5); }
    K.fine(() => {
      for (const e of [-1, 1]) { F.box(e * 4.72, 0, fy - 0.26, 0.14, 0.24, 2.44, 0x3a3e40, false); F.box(4.62, e * 1.36, fy + 1.05, 0.08, 0.42, 0.2, C.black, false); F.box(-4.73, e * 0.95, fy + 0.35, 0.05, 0.34, 0.2, TAIL, false); }
      F.box(4.66, 0, fy + 0.8, 0.12, 0.07, 2.36, C.black, false); F.box(4.64, 0, fy + 0.8, 0.07, 1.14, 0.07, C.black, false); F.box(4.75, 0, fy + 0.12, 0.03, 0.42, 1.0, 0x2b3033, false);
      for (const e of [-1, 1]) for (const a of [-3, 2.6]) { const q = (i, k) => { const t = Math.PI * i / 6; return [a + Math.cos(t) * k, fy - 0.36 + Math.sin(t) * k * 0.92, e * 1.262]; }; for (let i = 0; i < 6; i += 1) F.quad(q(i, 0.56), q(i + 1, 0.56), q(i + 1, 0.42), q(i, 0.42), 0x1b1e20, [a, fy, 0]); }
      F.quad([-4.6, fy + 0.52, -1.262], [4.6, fy + 0.52, -1.262], [4.6, fy + 0.64, -1.262], [-4.6, fy + 0.64, -1.262], 0xd6d3c6, [0, fy, 0]); F.quad([-4.6, fy + 0.52, 1.262], [3.1, fy + 0.52, 1.262], [3.1, fy + 0.64, 1.262], [-4.6, fy + 0.64, 1.262], 0xd6d3c6, [0, fy, 0]);
      for (const a of [-3.6, -1.9, 0]) { F.quad([a, fy + 0.86, -1.24], [a + 0.62, fy + 0.86, -1.24], [a + 0.2, fy + 1.5, -1.24], [a, fy + 1.86, -1.24], 0x9fb4b8); F.quad([a + 1.5, fy + 1.9, -1.24], [a + 0.9, fy + 1.9, -1.24], [a + 1.3, fy + 1.55, -1.24], [a + 1.5, fy + 1.3, -1.24], 0x9fb4b8); }      // 깨지고 남은 유리
      for (const b of [-0.5, 0.5]) F.box(-0.6, b, fy + 1.78, 6.6, 0.04, 0.04, 0xb9bcb6, false);      // 손잡이 봉
    }); G.ceil(F.X(0, 0), fy + 1.96, F.Z(0, 0), F.q & 1 ? 2.4 : 9.3, F.q & 1 ? 9.3 : 2.4, 0x9a9a90);
    for (const a of [-4.62, -2.8, -1.0, 0.9, 2.75, 4.62]) for (const b of [-W + 0.05, W - 0.05]) F.box(a, b, fy + 0.85, 0.12, 1.1, 0.08, up);
    for (const b of [-0.7, 0.7]) F.box(L + 0.02, b, fy + 0.22, 0.04, 0.22, 0.34, 0xd6d0ae, false);
    F.box(4.66, 0, fy + 1.66, 0.1, 0.34, 1.7, C.black, false); F.sign(L + 0.022, 0, fy + 1.83, 1.5, 0.3, 'e', s.t || '섬 순환 3', 'plate');
    for (const a of [-3, 2.6]) for (const b of [-1, 1]) F.wheel(a, b * 1.18, y - 0.18, 0.46, true, b);
    const ins = G.indoor(true); G.tex(T.plaster);
    for (const a of [-3.6, -2.4, -1.2, 0, 1.2]) for (const b of [-0.82, 0.82]) { if (a === -1.2 && b > 0 || a === 1.2 && b > 0) continue; F.box(a, b, fy, 0.5, 0.42, 0.72, 0x4a5a66); F.box(a - 0.24, b, fy + 0.4, 0.12, 0.6, 0.72, 0x41505c, false); }
    F.box(3.7, -0.75, fy, 0.5, 0.45, 0.6, 0x2b2f33); F.box(4.3, -0.7, fy, 0.45, 0.95, 0.9, C.iron); G.indoor(ins);
    F.foot(0, 0, 9.4, 2.5); F.loot(0.9, 0.55, fy); F.loot(-6, 0.4, null); F.crate(-6.2, -1.2, 0.9); F.crate(2.2, -2.6, 1.0, false); F.barrier(6.4, 1.6, false); G.tex(p);
  };

  /* ── 중계소 ── 작은 기계실과 격자 철탑, 둘레 철망 */
  D.relay = function (F, s) {
    const y = F.shed(-1.8, -1.2, 3.4, 3, 2.5, 0xc2c2b4, 0x4f5a60, T.concrete, 1.1), X = F.X(3, -1.4), Z = F.Z(3, -1.4), g = G.heightAt(X, Z), h = 15 + (s.v || 0) * 3, p = G.tex(T.concrete);
    F.put(3, -1.4, 1.9, 0.35, 1.9, C.conc); K.mast(X, Z, g + 0.3, 1.5, 0.45, h, 7, 0xa8483a, 0.1); G.solid(X - 0.6, X + 0.6, g, g + 6, Z - 0.6, Z + 0.6);
    G.tex(T.steel); G.box(X, g + h + 1.1, Z, 0.08, 1.8, 0.08, 0xd2cfc2, false); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; G.box(X + Math.cos(a) * 0.5, g + h - 1.4 - i * 1.2, Z + Math.sin(a) * 0.5, 0.5, 0.9, 0.22, 0xc9ccc6, false); }
    F.put(-4.6, 0.2, 1.1, 1.1, 1.5, 0x5f7470); F.put(-4.6, -1.9, 0.7, 1.4, 0.9, 0x8d9296); for (const a of [-0.3, 0.3]) F.box(-4.02, 0.2 + a, F.h(-4.6, 0.2) + 0.3, 0.03, 0.5, 0.4, C.black, false);
    const c = 0x6d7478; F.fence(-6.4, -4.6, 12.6, true, c, 1.7); F.fence(-6.4, -4.6, 9, false, c, 1.7); F.fence(6.2, -4.6, 9, false, c, 1.7); F.fence(-6.4, 4.4, 5, true, c, 1.7); F.fence(1.6, 4.4, 4.6, true, c, 1.7);
    F.sign(-1.9, 4.52, F.h(-1.9, 4.4) + 1.15, 1.1, 0.5, 's', '출입 금지', 'warn'); F.box(-1.9, 4.46, F.h(-1.9, 4.4) + 0.85, 1.2, 0.6, 0.05, C.iron, false);
    const ins = G.indoor(true); F.box(-2.9, -2.1, y, 0.8, 1.7, 0.7, 0x54626a); F.box(-2.9, -1.74, y + 0.9, 0.6, 0.5, 0.02, 0x9fb8a8, false); F.box(-1, -2.3, y, 1.3, 0.75, 0.5, C.plank); G.indoor(ins); G.tex(p);
    F.loot(-1.4, -0.9, y); F.loot(4.9, 1.4, null); F.crate(4.6, 2.7, 0.9);
  };

  /* ── 사냥 망대 ── 기둥 위 3 m의 판자집. 층계로 오른다 */
  D.stand = function (F, s) {
    const y = F.top(0, 0, 3, 3), P = y + 3, p = G.tex(T.wood), w = 1.4, c = s.v ? 0x6d5a46 : 0x7a6347;
    for (const a of [-w, w]) for (const b of [-w, w]) { const g = F.h(a, b) - 0.2; F.box(a, b, g, 0.2, P + 2.25 - g, 0.2, C.dark); }
    F.box(0, 0, P - 0.14, 3.1, 0.14, 3.1, c); G.tex(T.wood); F.quad([-1.5, P - 0.15, -1.5], [1.5, P - 0.15, -1.5], [1.5, P - 0.15, 1.5], [-1.5, P - 0.15, 1.5], C.dark, [0, P + 5, 0]);
    F.box(0, -w, P, 2.8, 0.95, 0.09, c); F.box(-w, 0, P, 0.09, 0.95, 2.8, sh(c, 0.9)); F.box(w, 0, P, 0.09, 0.95, 2.8, sh(c, 0.9)); F.box(-0.95, w, P, 0.9, 0.95, 0.09, c);
    F.hip(0, 0, 3.7, 3.7, P + 2.2, 0.75, s.v ? 0x54626a : 0x8a7440);
    /* 층계: 디딤판 열 장과 옆널 */
    for (let i = 0; i < 10; i++) F.box(0.55, w + 0.2 + (9 - i) * 0.3 + 0.1, y + (i + 1) * 0.3 - 0.1, 1.3, 0.1, 0.34, i % 2 ? C.plank : c);
    for (const a of [-0.12, 1.22]) F.quad([a, P - 0.3, w + 0.1], [a, P, w + 0.1], [a, y + 0.2, w + 3.3], [a, y - 0.12, w + 3.3], C.dark);
    for (const k of [-1, 1]) F.quad([k * w, y + 0.2, -w], [k * w, y + 0.36, -w], [k * w, P - 0.3, w], [k * w, P - 0.46, w], C.dark);
    G.tex(p); F.loot(-0.4, -0.3, P); F.crate(-2.7, 0.8, 1.0, false); F.logs(-3, -1.6, 1.8, 0.17, 3, false); if (s.v) F.loot(-0.2, -2.6, null); if (s.v) F.wall(2.6, -3.4, 5, false, 1.3);
  };

  /* ── 정자 ── 마루가 있는 네모 정자와 소풍 탁자 */
  D.pavil = function (F, s) {
    const y = F.top(0, 0, 5, 5) + 0.02, fy = y + 0.36, lo = F.low(0, 0, 5, 5) - 0.2, p = G.tex(T.stone), rc = [0x4a565c, 0x7a4a34, 0x3d6b66][(s.c || 0) % 3];
    F.box(0, 0, lo, 4.6, y - lo + 0.05, 4.6, 0x6b675f); G.tex(T.wood); F.box(0, 0, y + 0.05, 5, 0.31, 5, C.plank); F.deck(0, 0, 5, 5, fy);
    for (const a of [-2.1, 2.1]) for (const b of [-2.1, 2.1]) F.box(a, b, fy, 0.26, 2.5, 0.26, 0x5f3f2f);
    for (const b of [-2.1, 2.1]) { F.box(-2.1, b * 0.52, fy, 0.1, 0.6, 1.9, 0x6f4a36); F.box(2.1, b * 0.52, fy, 0.1, 0.6, 1.9, 0x6f4a36); } F.box(0, -2.1, fy, 4, 0.6, 0.1, 0x6f4a36);
    F.hip(0, 0, 6.6, 6.6, fy + 2.45, 1.7, rc, 0x8a6a4a); F.box(0, 0, fy + 4.1, 0.4, 0.5, 0.4, sh(rc, 0.7), false); F.sign(0, 2.26, fy + 2.2, 1.7, 0.5, 's', s.t || '바람쉼터', 'wood'); F.box(0, 2.2, fy + 1.92, 1.8, 0.56, 0.08, C.dark, false);
    /* 소풍 탁자 둘 */
    for (const q of [[-5.4, 1.4], [5.2, -1.2]]) { const g = F.h(q[0], q[1]); F.box(q[0], q[1], g + 0.68, 0.9, 0.09, 2.1, C.plank); F.box(q[0], q[1], g - 0.1, 0.5, 0.78, 0.4, C.dark); for (const k of [-0.95, 0.95]) F.box(q[0] + k, q[1], g + 0.36, 0.36, 0.08, 2.1, C.plank); }
    G.tex(p); F.foot(0, 0, 5, 5); F.loot(0.3, -0.6, fy); if (s.v) { F.wall(-3.6, -4.6, 7, true, 1.2); F.crate(4.6, 3.2, 1.0, true); } else { F.crate(3.9, 2.8, 0.9, true); F.put(-3.6, -3.8, 1.8, 0.95, 1.1, 0x625d57); }
  };

  /* ── 들판의 당집 ── 돌담 두른 신목, 제단, 돌탑 둘 */
  D.shrine = function (F, s) {
    const R = 4.4, n = 10, p = G.tex(T.stone);
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 6.2832 + 1.571; if (i === 0 || i === n - 1) continue; const u = Math.cos(a) * R, v = Math.sin(a) * R, wide = Math.abs(Math.sin(a)) > 0.7; F.put(u, v, wide ? 2.9 : 1.1, 1.15 + F.r() * 0.3, wide ? 1.0 : 2.7, F.pick([0x87827a, 0x7d786f, 0x918b80])); }
    F.put(0, -2.2, 1.9, 0.7, 0.8, 0x6d6a64); const t = F.h(0, -2.2) + 0.7; F.box(0, -2.2, t, 2.2, 0.16, 1.05, 0x7b776f); F.box(-0.6, -2.2, t + 0.16, 0.16, 0.24, 0.16, 0xcfcabb, false); F.box(0.6, -2.2, t + 0.16, 0.16, 0.24, 0.16, 0xcfcabb, false); F.cyl(0, -2.2, t + 0.16, 0.2, 0.14, 0.26, 6, 0x7a5a3a);
    /* 신목(나무 꾸러미가 있으면 활엽수가 선다)과 새끼줄에 묶은 천 조각 */
    F.plant(s.v ? 'camellia' : 'broad', -1.6, -0.4, s.v ? 1.5 : 1.35);
    G.tex(T.wood); for (const a of [-2.6, 2.6]) F.box(a, 0.9, F.h(a, 0.9) - 0.1, 0.12, 2.3, 0.12, C.dark, false);
    G.tex(T.plaster); const y = F.h(0, 0.9) + 2.0; F.quad([-2.6, y + 0.1, 0.9], [2.6, y + 0.1, 0.9], [2.6, y + 0.06, 0.9], [-2.6, y + 0.06, 0.9], 0x9a8448); for (let i = 0; i < 9; i++) { const a = -2.2 + i * 0.55, h = 0.5 + F.r() * 0.35; F.quad([a, y + 0.08, 0.9], [a + 0.2, y + 0.08, 0.9], [a + 0.24, y - h, 0.98], [a + 0.05, y - h, 0.98], [0xd2cdbd, 0xb8922f, 0x35688f, 0xd2cdbd, 0x9a4a3a][i % 5]); }
    /* 돌탑: 방사탑처럼 위가 좁다 */
    G.tex(T.stone); for (const a of [-1, 1]) { const u = a * 5.8, v = 3.4 + (a > 0 ? 0 : 1.2), g = F.low(u, v, 2, 2) - 0.1, h = a > 0 ? 3 : 2.3; F.cyl(u, v, g, 1.25, 0.8, h, 9, 0x807b72, a); F.box(u, v, g + h, 0.55, 0.5, 0.4, 0x6a6661, false); F.solid(u, v, g, g + h, 1.75, 1.75); }
    G.tex(p); F.loot(1.7, -1.4, null); F.loot(-4, 6.2, null);
  };

  /* ── 묘역 ── 낮은 돌담 두른 봉분들 */
  D.grave = function (F, s) {
    const one = (u, v, k) => {
      const g = F.h(u, v) - 0.12, p = G.tex(T.grass), c = F.pick([0x6d7440, 0x767a48, 0x65703e]);
      F.cyl(u, v, F.low(u, v, 3.4, 3.4) - 0.25, 1.95 * k, 1.66 * k, g + 0.45 * k - F.low(u, v, 3.4, 3.4) + 0.25, 14, sh(c, 1.12), u); F.cyl(u, v, g + 0.45 * k, 1.66 * k, 1.12 * k, 0.45 * k, 14, sh(c, 1.18), u); F.cyl(u, v, g + 0.9 * k, 1.12 * k, 0.3 * k, 0.27 * k, 14, sh(c, 1.24), u); F.solid(u, v, g, g + 0.9 * k, 2.5 * k, 2.5 * k);
      G.tex(T.concrete); { const hh = 0.95 + F.r() * 0.3, t = F.put(u + 0.1, v + 2.2 * k, 0.46, hh, 0.2, 0x8a8780); F.box(u + 0.1, v + 2.2 * k, t, 0.66, 0.14, 0.36, 0x77736b); F.box(u + 0.1, v + 2.2 * k, t + 0.14, 0.44, 0.1, 0.24, 0x77736b, false); } F.put(u, v + 2.75 * k, 1.3, 0.3, 0.7, 0x7f7c75);
      if (F.r() < 0.6) for (const a of [-1.2, 1.2]) F.put(u + a * k, v + 2.4 * k, 0.3, 0.8, 0.3, 0x67635e);
      G.tex(p);
    };
    const L = s.v ? [[-5.5, -0.6, 1], [0, -1.6, 1.15], [5.4, -0.4, 0.95]] : [[-3.4, -1.6, 1.1], [3.2, -1.2, 1]];
    const w = s.v ? 17 : 13, d = 9.5; for (const q of L) one(q[0], q[1], q[2]);
    F.wall(-w / 2, -d / 2, w, true, 0.95); F.wall(-w / 2, -d / 2 + 0.3, d - 0.6, false, 0.95); F.wall(w / 2, -d / 2 + 0.3, d - 0.6, false, 0.95); F.wall(-w / 2, d / 2, w / 2 - 1.3, true, 0.95); F.wall(1.3, d / 2, w / 2 - 1.3, true, 0.95);
    F.loot(0.4, s.v ? 3.2 : 1.6, null); if (s.v) F.crate(-w / 2 + 1.3, d / 2 - 1.3, 0.8, false);
    F.put(w / 2 + 1.4, d / 2 - 0.4, 0.5, 1.7, 0.4, 0x77736b); F.sign(w / 2 + 1.4, d / 2 - 0.18, F.h(w / 2 + 1.4, d / 2 - 0.4) + 1.2, 0.4, 0.8, 's', '산|담', 'stele');
  };

  /* ── 양 우리 ── 울타리 두른 마당, 비바람을 막는 헛간, 물통 */
  D.pen = function (F, s) {
    const w = s.v ? 17 : 14, d = 11, a = -w / 2, b = -d / 2, c = s.v ? 0x8a8478 : 0x6f5b45;
    F.fence(a, b, w, true, c); F.fence(a, b, d, false, c); F.fence(-a, b, d - 3, false, c); F.fence(a, -b, w / 2 - 1.6, true, c); F.fence(1.8, -b, w / 2 - 1.8, true, c); if (s.v) F.fence(a + w * 0.45, b, 5.4, false, c);
    /* 헛간: 세 면을 판자로 막았다 */
    const u = -a - 3.4, v = b + 2.4, p = G.tex(T.wood), k = [0x7a6347, 0x6d6a60][s.v || 0]; F.lean(u, v, 5.2, 3.4, 2.1, 2.7, ROOF[(s.c || 0) % 5]); G.tex(T.wood); F.put(u, v - 1.66, 5.1, 2.05, 0.1, k); F.put(u - 2.55, v, 0.1, 2.05, 3.2, sh(k, 0.92)); F.put(u + 2.55, v - 0.3, 0.1, 2.05, 2.6, sh(k, 0.92));
    F.bale(u - 1.7, v - 1, undefined, true); F.bale(u - 0.4, v - 1.05, undefined, true); F.bale(u - 1.1, v - 1, F.h(u - 1.1, v - 1) + 0.6, true); F.loot(u + 1.2, v - 0.4, null);
    F.put(a + 2.4, 0.8, 0.7, 0.5, 2.6, 0x7a7a72); F.box(a + 2.4, 0.8, F.h(a + 2.4, 0.8) + 0.44, 0.5, 0.05, 2.4, 0x4a6470, false);      // 물통
    F.roll(a + 4.6, 3.2, false); F.roll(a + 1.8, -3.4, true); G.tex(p); F.crate(s.v ? 1.2 : -1, b + 1.2, 0.9, !s.v); if (s.v) F.loot(-a + 1.8, 3.4, null);
  };

  /* ── 다랑이 ── 비탈을 따라 층층이 쌓은 돌담(등고선 방향으로 저절로 돌아선다) */
  D.terrace = function (F, s) {
    const n = s.n || 3, L = 17, gap = 6.2, c = undefined;
    for (let i = 0; i < n; i++) { const v = (i - (n - 1) / 2) * gap, o = i % 2 ? 2.2 : -1.6, cut = i % 2 ? 0.36 : 0.62; F.wall(-L / 2 + o, v, L * cut - 1, true, 1.25, c); F.wall(-L / 2 + o + L * cut + 1, v, L * (1 - cut) - 1, true, 1.25, c); if (i < n - 1 && !(i % 2)) F.wall(L / 2 + o - 0.4, v + 0.6, gap - 2, false, 1.15); }
    F.loot(5.2, gap * 0.5 - 0.4, null);
    if (s.v) { F.shed(-L / 2 - 1.6, 1.2, 2.6, 2.4, 2.1, 0x7a6347, 0x8a7440, T.wood, 1.0); F.loot(-L / 2 - 1.6, 1.2, F.top(-L / 2 - 1.6, 1.2, 2.6, 2.4) + 0.05); } else { F.crate(6.6, -gap - 1.4, 0.95, false); F.put(-6.4, gap * 0.5, 1.6, 1.0, 1.2, 0x5a5652); }
  };

  /* ── 건초밭 ── 둥근 두루마리와 네모 묶음 더미, 수레 */
  D.hay = function (F, s) {
    const L = [[-7, -4, 1], [-1.5, -6, 0], [5.5, -4.8, 1], [8.2, 1.6, 0], [2.4, 3.8, 1], [-5.4, 4.6, 0], [-10, 1.2, 0]];
    for (let i = 0; i < L.length - (s.v ? 1 : 0); i++) F.roll(L[i][0] + (F.r() - 0.5) * 1.6, L[i][1] + (F.r() - 0.5) * 1.6, !!L[i][2]);
    /* 묶음 더미: 계단처럼 올라탈 수 있다 */
    const g = F.low(0, 0, 4, 2) - 0.03; for (let k = 0; k < 3; k++) for (let i = 0; i < 3 - k; i++) { F.bale(-1.4 + i * 1.34 + k * 0.66, -0.4, g + k * 0.62, true); if (k < 2) F.bale(-1.4 + i * 1.34 + k * 0.66, 0.36, g + k * 0.62, true); }
    F.loot(0.2, -1.8, null);
    if (s.v) K.tractor(F, -8.6, -1.4, 0x35688f); else { F.crate(3.6, -0.2, 1.0, false); }
  };
})();
