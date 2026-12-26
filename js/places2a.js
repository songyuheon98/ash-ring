/* 잿빛 고리 · places2a — 등대 곶(안쪽 나선 층계로 전망 난간까지 걸어 오르는 22 m 등대, 등대지기 집, 무적실, 주상절리 바위벽)과
   바람 언덕(34 m 풍력 발전기 넷, 변전소, 정비동, 제어동, 바람 전망대) */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, PAINT = G.TEX.plaster, IRONC = 0x5d6b70;

  /* ───────────────────────── 등대 곶 ───────────────────────── */
  G.o1paint('light', (Q) => { Q.disc(5, -11, 6.4, 'b', 190); Q.rect(-8, 9, 3.4, 15, 'b', 185); Q.path([[5, -5], [6, 2]], 2.6, 'b', 190); Q.path([[12, 2], [16, 3]], 2, 'g', 120, 0.6); Q.path([[-12, -6], [-20, -16], [-24, -24]], 2.2, 'r', 120, 0.8); });
  G.place(function () {
    const U = G.o1('light', 4404), b = U.b, g = U.g, gy = U.gy, C = U.C, r = U.r, prev = G.tex(T.plaster), WHITE = 0xe6e2d6, NAVY = 0x64788a;
    U.yard(-9, 14, 0, 17); U.yard(-8, 14, -17, 0); U.yard(-30, -23, -20, -11);
    const X = 5, Z = -11, B0 = gy(X, Z), F = B0 + 0.32, HS = 2.05, RISE = 1.75, N = 9, H = RISE * N, Y1 = F + H;
    /* 변 네 개: 동(북으로 오른다) → 북(서로) → 서(남으로) → 남(동으로). 바깥 방향 n, 나아가는 방향 t */
    const SD = [{ n: [1, 0], t: [0, -1], f: 'e' }, { n: [0, -1], t: [-1, 0], f: 'n' }, { n: [-1, 0], t: [0, 1], f: 'w' }, { n: [0, 1], t: [1, 0], f: 's' }], at = (s, a, o, y) => [X + SD[s].t[0] * a + SD[s].n[0] * o, y, Z + SD[s].t[1] * a + SD[s].n[1] * o];
    const RS = (y) => 3.75 - (0.42 * (y - F)) / H, holes = [[], [], [], [{ y0: 0, y1: 2.3, door: true }]];
    for (const k of [2, 4, 5, 6, 7]) holes[k % 4].push({ y0: k * RISE + 1.75, y1: k * RISE + 2.95 });
    const HW = 0.62, box3 = (s, a0, a1, o0, o1, y0, y1) => { const p = at(s, a0, o0, 0), q = at(s, a1, o1, 0); U.solid(Math.min(p[0], q[0]), Math.max(p[0], q[0]), y0, y1, Math.min(p[2], q[2]), Math.max(p[2], q[2])); };
    /* 기단 */
    U.withT(T.stone, () => { U.cyl(X, B0 - 1.2, Z, 4.6, 4.4, 1.52, 16, 0x9a948a, undefined, 0.196); }); U.solid(X - 4.1, X + 4.1, B0 - 1.4, F, Z - 1.8, Z + 1.8); U.solid(X - 1.8, X + 1.8, B0 - 1.4, F, Z - 4.1, Z + 4.1); U.solid(X - 3.2, X + 3.2, B0 - 1.4, F, Z - 3.2, Z + 3.2); U.deck(X - 1.9, X + 1.9, Z - 1.9, Z + 4.35, F); U.steps(X, Z + 4.35 + 0.68, 'n', B0 - 0.02, F, 2.2, 0x8a857c);
    U.withT(T.concrete, () => b(X, F - 0.02, Z, 4.1, 0.05, 4.1, 0x8a877e, false));
    /* 겉껍데기: 열여섯 모. 색 띠와 구멍에 맞춰 나눈다 */
    U.withT(T.plaster, () => {
      const BANDS = [0, 4.4, 8.0, 11.6, H];
      for (let i = 0; i < 16; i++) {
        const a0 = (i - 0.5) * 0.3926991, a1 = (i + 0.5) * 0.3926991, side = { 0: 0, 4: 3, 8: 2, 12: 1 }[i], hs = side === undefined ? [] : holes[side], ys = new Set(BANDS); for (const h of hs) { ys.add(h.y0); ys.add(h.y1); } const L = [...ys].sort((p, q) => p - q);
        for (let j = 0; j < L.length - 1; j++) { const m = (L[j] + L[j + 1]) / 2; if (hs.some((h) => m > h.y0 && m < h.y1)) continue; const c = m > 4.4 && m < 8.0 || m > 11.6 ? NAVY : WHITE, y0 = F + L[j], y1 = F + L[j + 1], p = (a, y) => [X + Math.cos(a) * RS(y), y, Z + Math.sin(a) * RS(y)]; U.face(p(a0, y0), p(a1, y0), p(a1, y1), p(a0, y1), C.shade(c, 0.92 + (i % 3) * 0.04), [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)]); }
      }
    });
    /* 안벽과 창 */
    for (let s = 0; s < 4; s++) {
      const n = [-SD[s].n[0], 0, -SD[s].n[1]], IN = 0xb9b5a8, quad = (a0, a1, y0, y1) => U.face(at(s, a0, HS, F + y0), at(s, a1, HS, F + y0), at(s, a1, HS, F + y1), at(s, a0, HS, F + y1), y0 < 1.3 ? 0x6f8a8f : IN, n);
      U.withT(T.plaster, () => { for (const k of [-1, 1]) { quad(k < 0 ? -HS : HW, k < 0 ? -HW : HS, 0, 1.3); quad(k < 0 ? -HS : HW, k < 0 ? -HW : HS, 1.3, H + 0.01); } });
      for (const k of [-1, 1]) { box3(s, k * HW, k * 1.35, HS, 3.42, F, Y1); box3(s, k * 1.35, k * 2.62, HS, 2.72, F, Y1); }
      let y = 0; for (const h of holes[s].concat([{ y0: H, y1: H }])) {
        if (h.y0 - y > 0.02) { U.withT(T.plaster, () => { if (y < 1.3 && h.y0 > 1.3) { quad(-HW, HW, y, 1.3); quad(-HW, HW, 1.3, h.y0); } else quad(-HW, HW, y, h.y0); }); box3(s, -HW, HW, HS, 3.42, F + y, F + h.y0); }
        if (h.y1 > h.y0) { const w1 = RS(F + h.y0) * 0.199, o1 = RS(F + h.y0) * 0.981, J = 0xc9c5b8, up = [SD[s].t[0], 0, SD[s].t[1]]; U.withT(T.plaster, () => { for (const k of [-1, 1]) U.face(at(s, k * HW, HS, F + h.y0), at(s, k * w1, o1, F + h.y0), at(s, k * w1, o1, F + h.y1), at(s, k * HW, HS, F + h.y1), J, [-k * up[0], 0, -k * up[2]]); U.face(at(s, -HW, HS, F + h.y1), at(s, HW, HS, F + h.y1), at(s, w1, o1, F + h.y1), at(s, -w1, o1, F + h.y1), J, [0, -1, 0]); U.face(at(s, -HW, HS, F + h.y0 + 0.01), at(s, HW, HS, F + h.y0 + 0.01), at(s, w1, o1, F + h.y0 + 0.01), at(s, -w1, o1, F + h.y0 + 0.01), 0xa9a598, [0, 1, 0]); });
          for (const k of [-1, 1]) { const p = at(s, k * (w1 + 0.06), o1 + 0.03, 0), ns = s % 2 === 1; b(p[0], F + h.y0, p[2], ns ? 0.14 : 0.16, h.y1 - h.y0, ns ? 0.16 : 0.14, 0x6a5a44, false, T.wood); } const p = at(s, 0, o1 + 0.05, 0); b(p[0], F + h.y1, p[2], s % 2 ? w1 * 2 + 0.4 : 0.24, 0.14, s % 2 ? 0.24 : w1 * 2 + 0.4, 0x6a5a44, false, T.wood); if (!h.door) b(p[0], F + h.y0 - 0.12, p[2], s % 2 ? w1 * 2 + 0.3 : 0.3, 0.12, s % 2 ? 0.3 : w1 * 2 + 0.3, 0x8a857c, false, T.stone); }
        y = h.y1;
      }
    }
    /* 나선 층계: 한 변에 여섯 단, 모퉁이마다 층계참. 가운데는 꼭대기까지 트여 있고 시계추 줄이 내려온다 */
    { const SW = 1.05, m = 6, run = (HS * 2 - SW * 2) / m, IRON = 0x5d6b70;
      for (let k = 0; k < N; k++) {
        const s = k % 4, y0 = F + k * RISE, a0 = -HS + SW, mid = HS - SW / 2, ns = s % 2 === 1;
        for (let i = 0; i < m; i++) { const p = at(s, a0 + (i + 0.5) * run, mid, 0), y = y0 + 0.25 * (i + 1); b(p[0], y - (k ? 0.24 : Math.min(0.24, 0.25 * (i + 1))), p[2], ns ? run + 0.01 : SW, 0.24, ns ? SW : run + 0.01, i % 2 ? 0x8d8a80 : 0x9a978c, true, T.concrete); }
        const c = at(s, HS - SW / 2, mid, 0); b(c[0], y0 + RISE - 0.24, c[2], SW, 0.24, SW, 0x8d8a80, true, T.concrete); U.ceil(c[0], y0 + RISE - 0.24, c[2], SW, SW, 0x77746a);
        U.withT(T.concrete, () => U.face(at(s, a0, HS - SW, y0 + 0.0), at(s, a0, HS, y0 + 0.0), at(s, HS - SW, HS, y0 + RISE - 0.26), at(s, HS - SW, HS - SW, y0 + RISE - 0.26), 0x77746a, [0, -1, 0]));
        const q0 = at(s, a0 - 0.02, HS - SW + 0.04, y0 + 1.12), q1 = at(s, HS - SW, HS - SW + 0.04, y0 + RISE + 0.92); U.withT(PAINT, () => { U.beam(q0, q1, 0.06, IRON); U.beam([q0[0], q0[1] - 0.45, q0[2]], [q1[0], q1[1] - 0.45, q1[2]], 0.035, IRON); }); for (const f of [0.02, 0.5, 0.98]) b(q0[0] + (q1[0] - q0[0]) * f, y0 + 0.12 + RISE * f, q0[2] + (q1[2] - q0[2]) * f, 0.045, 0.92, 0.045, IRON, false, PAINT);
        for (const e of [0, 1]) { const u0 = a0 + e * run * 3, yy = y0 + 0.25 + e * 0.75; box3(s, u0, u0 + run * 3, HS - SW - 0.01, HS - SW + 0.06, yy, yy + 1.0); }
      }
      U.cyl(X, F, Z, 0.45, 0.45, 0.5, 9, 0x6a5a44, T.wood); U.cyl(X, F + 0.5, Z, 0.09, 0.09, H - 0.9, 6, 0x8a6a30, PAINT); U.cyl(X, F + 6, Z, 0.24, 0.24, 1.1, 8, 0x5d5a50, PAINT); U.solid(X - 0.35, X + 0.35, F, F + 0.5, Z - 0.35, Z + 0.35); }
    /* 전망층 바닥과 당직실 */
    { const S1 = 0.22, SW = 1.05, HB = 0.4, top = Y1, FL = 0x8d8a80;      /* HB: 마지막 층계참에 올라설 때 머리가 바닥판에 걸리지 않게 구멍을 넓힌 만큼 */ U.slab(X - SW / 2 - HB / 2, Z, HS * 2 - SW - HB, HS * 2, top, S1, FL, T.concrete, 0x9a978c); U.slab(X + HS - SW / 2 - HB / 2, Z - HS + SW / 2, SW + HB, SW, top, S1, FL, T.concrete, 0x9a978c);
      const sq = (a) => { const c = Math.cos(a), s = Math.sin(a), k = 2.05 / Math.max(Math.abs(c), Math.abs(s)); return [c * k, s * k]; };
      U.withT(T.concrete, () => { for (let i = 0; i < 16; i++) { const a0 = i * 0.3926991, a1 = (i + 1) * 0.3926991, q0 = sq(a0), q1 = sq(a1), R = 4.4, o0 = [Math.cos(a0) * R, Math.sin(a0) * R], o1 = [Math.cos(a1) * R, Math.sin(a1) * R], P3 = (v, y) => [X + v[0], y, Z + v[1]], rs = RS(top), i0 = [Math.cos(a0) * rs, Math.sin(a0) * rs], i1 = [Math.cos(a1) * rs, Math.sin(a1) * rs], out = [o0[0] + o1[0], 0, o0[1] + o1[1]];
        U.face(P3(q0, top), P3(q1, top), P3(o1, top), P3(o0, top), 0x99968c, [0, 1, 0]); U.face(P3(i0, top - 1.3), P3(i1, top - 1.3), P3(o1, top - 0.24), P3(o0, top - 0.24), 0xc9c5b8, [out[0], -3, out[2]]); U.face(P3(o0, top - 0.24), P3(o1, top - 0.24), P3(o1, top), P3(o0, top), 0x4a555a, out);
        const e = [Math.cos(a0) * 4.24, Math.sin(a0) * 4.24], e1 = [Math.cos(a1) * 4.24, Math.sin(a1) * 4.24]; b(X + e[0], top, Z + e[1], 0.06, 1.05, 0.06, 0xd8d4c8, false, PAINT); for (const h of [0.55, 1.04]) U.beam([X + e[0], top + h, Z + e[1]], [X + e1[0], top + h, Z + e1[1]], h > 1 ? 0.07 : 0.04, 0xd8d4c8); } });
      for (const s of [0, 1, 2, 3]) { box3(s, -2.45, 2.45, HS, 4.15, top - 0.3, top); box3(s, -2.45, 2.45, 4.12, 4.2, top, top + 1.05); box3(s, 2.05, 3.25, 2.05, 3.25, top - 0.3, top); box3(s, 2.42, 3.25, 3.22, 3.3, top, top + 1.05); box3(s, 3.22, 3.3, 2.42, 3.25, top, top + 1.05); box3(s, 2.42, 2.5, 3.25, 4.15, top, top + 1.05); box3(s, 3.25, 4.15, 2.42, 2.5, top, top + 1.05); }
      /* 당직실 벽: 북·남에 문, 동·서에 창 */
      const WH = 2.35, wall = (s, list) => { let a = -HS - 0.25; const put = (a0, a1, y0, y1) => { if (a1 - a0 < 0.02 || y1 - y0 < 0.02) return; const p0 = at(s, (a0 + a1) / 2, HS + 0.12, 0); b(p0[0], top + y0, p0[2], s % 2 ? a1 - a0 : 0.24, y1 - y0, s % 2 ? 0.24 : a1 - a0, WHITE, true, T.plaster); }; for (const h of list) { put(a, h[0], 0, WH); put(h[0], h[1], 0, h[2]); put(h[0], h[1], h[3], WH); a = h[1]; } put(a, HS + 0.25, 0, WH); };
      wall(0, [[-1.1, 1.1, 1.0, 1.9]]); wall(1, [[0.1, 1.3, 0, 2.1]]); wall(2, [[-1.1, 1.1, 1.0, 1.9]]); wall(3, [[-1.3, -0.1, 0, 2.1]]);
      U.rail(X + HS - SW - HB, Z - HS + SW, X + HS - SW - HB, Z + HS, top, IRONC, 0.95);
      b(X - 1.5, top, Z + 0.2, 0.7, 0.75, 1.5, 0x7a5f3f, true, T.wood); b(X - 1.5, top + 0.75, Z + 0.4, 0.3, 0.3, 0.4, 0x33383b, false); b(X - 1.6, top + 0.75, Z - 0.2, 0.34, 0.05, 0.24, 0xd9d3c0, false);
      /* 등롯방 */
      const LY = top + WH; U.slab(X, Z, 5.2, 5.2, LY + 0.2, 0.2, 0x4a555a, T.plaster, 0xc9c6ba); U.withT(PAINT, () => { U.cyl(X, LY + 0.2, Z, 1.95, 1.95, 0.5, 12, WHITE); U.cyl(X, LY + 0.7, Z, 0.85, 0.85, 1.7, 10, 0xf6e2a4); for (let i = 0; i < 12; i++) { const a = i * 0.5236; b(X + Math.cos(a) * 1.85, LY + 0.7, Z + Math.sin(a) * 1.85, 0.07, 1.75, 0.07, 0x3a4348, false); } U.cyl(X, LY + 1.5, Z, 1.9, 1.9, 0.06, 12, 0x3a4348); U.cyl(X, LY + 2.45, Z, 2.25, 2.1, 0.22, 12, 0x3a4348); U.cyl(X, LY + 2.67, Z, 2.1, 1.35, 0.62, 12, 0xa8582c); U.cyl(X, LY + 3.29, Z, 1.35, 0.28, 0.5, 12, 0xb0623a); U.cyl(X, LY + 3.79, Z, 0.28, 0.2, 0.35, 8, 0x3a4348); U.cyl(X, LY + 4.1, Z, 0.04, 0.02, 1.5, 5, 0x3a4348); });
      U.solid(X - 1.7, X + 1.7, LY + 0.2, LY + 3.4, Z - 1.7, Z + 1.7); G.LAMP = { x: U.P.x + X, y: LY + 1.55, z: U.P.z + Z };      // 불빛이 나오는 자리(ambient.js가 쓴다)
      U.loot(X - 0.6, Z - 1.4, top, 3); U.loot(X - 3.2, Z + 0.6, top, 2); }
    U.foot(X - 3.4, X + 3.4, Z - 3.4, Z + 3.4); U.sign(X + 1.9, F + 1.7, Z + 3.42, 's', 0.9, 0.7, '재오름\n등대', { bg: '#6a5a44', fg: '#efe7cf' }); U.loot(X - 1.3, Z + 1.2);

    /* ── 등대지기 집, 창고, 무적실, 배 넣는 헛간 ── */
    const K = U.bld({ x: -2.6, z: 9, w: 10, d: 7.6, n: 2, h: 2.9, wall: WHITE, base: 0x9a948a, trim: NAVY, roof: 'gable', roofC: 0xa8582c, stair: 'sw', win: { gap: 3.6, w: 1.3 }, canopy: false, doors: [{ s: 'n', c: 1.2 }, { s: 'e', c: -1.6 }], use: ['home', 'home'], loot: 0 }); U.loot(-3.6, 8.2); U.loot(-1.4, 8.6, K.floorY(1), 2); U.sign(-3.2, K.y + 2.68, 5.13, 'n', 2.6, 0.4, '등대지기 사택', { bg: '#3a4f66' });
    b(-7.95, K.y - 0.2, 9.4, 0.7, 8.4, 1.1, 0x8a7f74, true, T.stone);      // 굴뚝
    U.bld({ x: 6, z: 12.2, w: 5, d: 5.4, n: 1, h: 2.7, wall: 0x9f9a90, tex: T.stone, trim: 0x5a4632, roof: 'shed', roofC: 0x5d6668, stair: false, win: { gap: 3.2, w: 1.0, h: 0.8, sill: 1.2 }, doors: [{ s: 'n', c: 0, w: 1.6 }], use: 'store', loot: 1, extras: false });
    const FH = U.bld({ x: 17, z: 4.8, w: 4.8, d: 4.6, n: 1, h: 2.8, y: 3.38, wall: 0xc9c5b8, base: 0x7d857f, trim: NAVY, roof: 'flat', parapet: 0.3, access: false, roofC: 0x6d7478, stair: false, win: { gap: 2.4, w: 1.1, h: 0.9, sides: 'nsw' }, doors: [{ s: 'w', c: 0 }], use: 'work', loot: 1, extras: false });
    { const y = FH.top, x = 17.4, z = 4.8; U.withT(PAINT, () => { U.tube([x - 0.8, y + 0.9, z - 0.6], [x + 0.9, y + 0.9, z - 0.6], 0.16, 0.2, 8, NAVY); U.tube([x + 0.9, y + 0.9, z - 0.6], [x + 2.4, y + 1.0, z - 0.6], 0.2, 0.75, 10, 0xa8582c); U.tube([x + 2.4, y + 1.0, z - 0.6], [x + 0.95, y + 0.9, z - 0.6], 0.73, 0.18, 10, 0x33383b); U.tube([x - 0.8, y + 0.9, z + 0.9], [x + 0.6, y + 0.9, z + 0.9], 0.12, 0.15, 8, NAVY); U.tube([x + 0.6, y + 0.9, z + 0.9], [x + 1.7, y + 1.0, z + 0.9], 0.15, 0.5, 10, 0xa8582c); }); b(x - 0.8, y, z, 0.9, 1.3, 2.6, 0x7d8486, true, PAINT); U.sign(17, FH.y + 2.4, 2.44, 'n', 1.6, 0.34, '무적실 · 귀마개 착용', { bg: '#c9a23a', fg: '#1f2326' }); }
    U.withT(PAINT, () => { U.cyl(14.6, gy(14.6, 9.2), 9.2, 0.8, 0.8, 1.9, 10, 0xb9bcb4); U.cyl(14.6, gy(14.6, 9.2) + 1.9, 9.2, 0.8, 0.2, 0.3, 10, 0xa9aca4); }); U.solid(13.9, 15.3, gy(14.6, 9.2), gy(14.6, 9.2) + 2, 8.5, 9.9);
    U.house(-26.6, -14.4, 5, 6, 2.7, 'n', 0x7f8f94, 0x5d6668, 2.6, 2.3, T.wood); U.sign(-26.6, gy(-26.6, -14.4) + 2.52, -17.5, 'n', 1.8, 0.3, '구명정', { bg: '#a8582c' }); for (const x of [-27.4, -25.8]) U.beam([x, gy(x, -17) + 0.08, -17], [x, gy(x, -27) + 0.05, -27], 0.16, 0x5d5148);

    /* ── 바위벽: 곶 끝의 주상절리(여섯모 돌기둥)와 난간 ── */
    U.withT(T.rock, () => { const L = [[-7, -17.4], [-4, -18.2], [-1, -18.6], [2, -18.8], [5, -18.4], [8, -17.6], [11, -15.6], [13.4, -12.8], [15.2, -9.8], [17, -6.6], [18.6, -3.4], [20, 0], [21.4, 3.4], [22.6, 7]]; for (const q of L) for (let i = 0; i < 4; i++) { const x = q[0] + (r() - 0.5) * 2.6 + i * 0.55, z = q[1] - i * 0.75 + (r() - 0.5) * 0.8, y = gy(x, z), R = 0.62 + r() * 0.3, h = Math.max(0.3, 2.9 - i * 0.72 + r() * 0.8 - Math.max(0, y) * 0.55); U.cyl(x, y - 0.8, z, R, R * 0.97, h + 0.8, 6, C.shade(0x6f6a66, 0.82 + r() * 0.3), undefined, r() * 1); if (i < 3) U.solid(x - R * 0.75, x + R * 0.75, y - 0.8, y + h, z - R * 0.75, z + R * 0.75); } });
    U.fence(-2.4, -16.2, 11, true, 'rail', 1.05); U.fence(13.4, -7.6, 6, false, 'rail', 1.05);

    /* ── 마당 ── */
    U.wall(-9.8, 4.6, 8.6, false, 1.1, 0xa09a90); U.wall(-9.6, 14.2, 11, true, 1.2, 0xa09a90); U.wall(-6, -9.4, 4.4, true, 1.0, 0xa09a90); U.wall(-6.2, -14.6, 5.4, false, 1.0, 0xa09a90); U.wall(10.4, -5.2, 4.2, true, 0.95, 0xa09a90); U.wall(3.6, 16.6, 5.2, true, 1.1, 0xa09a90);
    U.garden(-6.8, 17.2, 4.6, 3, 1); U.laundry(-4.6, 15.4, 5, true); U.jars(3.8, 6.4, 1.6, 1.2); U.wood(1.0, 14.4, 2.8, true, false); U.gas(2.8, 9.4); U.gas(2.8, 9.9);
    U.truck(-15.6, -2.2, 'e', 'pick', 0xb9b6aa, 2); U.crate(-3.8, -8.6, 1.1, true); U.crate(-5.0, -8.3, 0.8, false); U.crate(11.8, -3.6, 1.0, false); U.drum(9.6, 9.4, C.BLUE); U.drum(9.2, 8.7, C.RUST); U.lying(13.4, 7.4, true, C.RUST);
    U.tarp(12.6, -9.4, 1.6, 1.2, 1.1, NAVY); U.bench(-0.4, -14.8, true, 2); U.bench(15, -2.2, false, 1.8); { const x = 2.4, z = -15.6, y = gy(x, z); U.cyl(x, y, z, 0.12, 0.08, 1.2, 6, 0x5d6668, PAINT); U.withT(PAINT, () => U.tube([x, y + 1.35, z + 0.35], [x + 0.1, y + 1.4, z - 0.4], 0.09, 0.13, 7, NAVY, true)); U.solid(x - 0.1, x + 0.1, y, y + 1.3, z - 0.1, z + 0.1); }
    U.flag(10.8, -5.8, 7, 0xa8582c); U.post(-14.4, 3.6, 'w', 2.4, 1.0, '등대 곶', { bg: '#3a4f66', sub: '절벽 추락 주의' });
    for (const q of [[-21, -25.4], [-29.4, -21.4]]) U.buoy(q[0], q[1], 0xb0623a, 1.6); U.net(-23.2, -19.6, 2, 1.4, 0.7, 0x3a5560); U.loot(-23, -22.6); U.loot(-18.4, -13.6); U.loot(12, -11.6); U.loot(11.4, 17.6);
    const L = [[-30, 9.6, 0], [-13.6, 6.6, 0], [1.6, 4.0, 'n']].map((q) => U.pole(q[0], q[1], 7, q[2])); U.wires(L, 0.6);
    for (const q of [['pine', -14, 15, 0.9], ['pine', -17, 13, 1.1], ['camellia', 8.8, 5.6, 0.9], ['reed', -14, -15, 1], ['reed', -31, -10, 1], ['flower', 0.8, 5, 1], ['pine', 23, 22, 1]]) U.plant.apply(null, q);
    U.car(-18.4, 11.6, 0.9); U.car(20.6, 17, 0.45);
    U.weeds(4444, 34, [['reed', 9, 0.9], ['flower', 7, 1]]); U.done(); G.tex(prev);
  });

  /* ───────────────────────── 바람 언덕 ───────────────────────── */
  const HUB = 34, BL = 14.5, spin = [];
  G.o1paint('wind', (Q) => { Q.rect(-14.5, 2.6, -13.4, 0.6, 'b', 185); Q.rect(-18.6, -3.4, 4, 16, 'g', 150, 0.5); Q.rect(7.6, 18, -2, 8, 'b', 185); for (const t of TUR) Q.disc(t[0], t[1], 4.2, 'g', 130, 1); Q.path([[4, 6], [-1, 18]], 3, 'g', 110, 0.8); });
  const TUR = [[-21.4, -11.6, 0.2], [13.6, -20.4, 1.3], [24, 2.6, 2.4], [-3.4, -25.4, null]];        // 넷째는 날이 부러져 멈췄다
  G.place(function () {
    const U = G.o1('wind', 5505), b = U.b, g = U.g, gy = U.gy, C = U.C, r = U.r, prev = G.tex(T.plaster), WHITE = 0xdedfd8, TEAL = 0x3f6f78;
    U.yard(-19, 19, -14, 17); U.yard(-6, 7, 17, 31);
    TUR.forEach((q, i) => {
      const x = q[0], z = q[1], y = gy(x, z), dead = q[2] === null;
      U.withT(T.concrete, () => U.cyl(x, y - 1.2, z, 2.9, 2.7, 1.45, 12, 0x99968c)); U.solid(x - 2.1, x + 2.1, y - 1.2, y + 0.25, z - 2.1, z + 2.1);
      U.withT(T.plaster, () => { let y0 = y + 0.2, r0 = 1.45; for (let k = 0; k < 4; k++) { const h = (HUB - 1) / 4, r1 = 1.45 - 0.16 * (k + 1); U.cyl(x, y0, z, r0, r1, h, 12, k === 0 ? 0x7f9298 : dead && k > 1 ? 0xb9b5aa : WHITE); y0 += h; r0 = r1; } });
      U.solid(x - 1.1, x + 1.1, y, y + HUB, z - 1.1, z + 1.1); U.foot(x - 1.5, x + 1.5, z - 1.5, z + 1.5);
      b(x, y + HUB - 0.9, z - 0.3, 2.0, 2.0, 5.4, dead ? 0x8a857c : WHITE, false, T.plaster); b(x, y + HUB + 1.1, z - 1.8, 1.2, 0.5, 1.2, 0x5d6668, false, PAINT); U.ceil(x, y + HUB - 0.9, z - 0.3, 2.0, 5.4, 0x9a9a92);
      b(x, y + 0.25, z + 1.42, 0.95, 2.0, 0.12, TEAL, false, PAINT); U.steps(x, z + 2.95, 'n', y - 0.05, y + 0.24, 1.4); U.sign(x, y + 3.1, z + 1.46, 's', 1.1, 0.7, (i + 1) + '호기', { bg: null, fg: '#2f4a52' });
      b(x + 3.4, y - 0.1, z + 0.6, 1.3, 1.5, 1.1, TEAL, true, PAINT); U.sign(x + 3.4, y + 1.0, z + 1.17, 's', 0.6, 0.4, '고압\n위험', { bg: '#c9a23a', fg: '#1f2326' });
      spin.push({ x: U.P.x + x, y: y + HUB + 0.1, z: U.P.z + z + 2.7, a: q[2] || 0.35, dead: dead });
    });
    /* 떨어진 날: 비스듬히 누운 13 m짜리 엄폐물 */
    { const x0 = -10.4, z0 = -19.6, n = 5; U.withT(T.plaster, () => { for (let i = 0; i < n; i++) { const f = (k) => [x0 + k * 2.5, gy(x0 + k * 2.5, z0 + k * 0.62) - 0.1, z0 + k * 0.62], a = f(i), e = f(i + 1), w0 = 1.25 - i * 0.17, w1 = 1.25 - (i + 1) * 0.17; U.face([a[0], a[1], a[2] - 0.42], [e[0], e[1], e[2] - 0.4], [e[0], e[1] + w1, e[2]], [a[0], a[1] + w0, a[2]], WHITE, [0, 0.3, -1]); U.face([a[0], a[1], a[2] + 0.42], [e[0], e[1], e[2] + 0.4], [e[0], e[1] + w1, e[2]], [a[0], a[1] + w0, a[2]], 0xc9cac2, [0, 0.3, 1]); if (i < 4) U.solid(a[0], e[0], a[1], a[1] + w0 - 0.1, a[2] - 0.2, e[2] + 0.2); } }); for (let i = 0; i < 7; i++) g(x0 + r() * 12, -0.05, z0 + (r() - 0.3) * 6, 0.3 + r() * 0.5, 0.12, 0.3 + r() * 0.4, 0xb9b5aa, false, T.plaster); }

    /* ── 정비동 ── */
    const M = U.hall({ x: -6, z: -6.6, w: 15, d: 11, h: 5.2, wall: 0x9fb0b0, base: 0x8f8d84, trim: 0x46606c, roofC: 0x5f7a84, sky: true, bays: 4, open: { s: [{ c: -3.4, w: 4.4, y1: 4.0, roll: true }, { c: 3.6, w: 3.4, y0: 1.2, y1: 2.6, bar: 2 }], n: [{ c: 4, w: 3.4, y0: 1.2, y1: 2.6, bar: 2 }, { c: -4.6, w: 1.4, y1: 2.2 }], e: [{ c: 2.6, w: 1.4, y1: 2.2 }, { c: -2, w: 2.6, y0: 1.2, y1: 2.6, bar: 1 }], w: [{ c: 0, w: 2.6, y0: 1.2, y1: 2.6, bar: 1 }] } });
    { const y = M.y, p = G.indoor(true); b(-1.6, y, -10.6, 4.2, 0.9, 1.0, 0x7a5f3f, true, T.wood); b(-0.8, y + 0.9, -10.7, 0.7, 0.4, 0.4, 0x5a7f98, false); b(-2.6, y + 0.9, -10.5, 0.4, 0.25, 0.5, 0x33383b, false); U.rack(-11.8, -8, 5, false, y, 3); b(-4.4, y, -7.2, 2.2, 0.5, 1.6, 0x33383b, true, PAINT); U.withT(PAINT, () => { U.tube([-5.4, y + 1.2, -7.2], [-3.2, y + 1.2, -7.2], 0.68, 0.62, 10, 0x8b9294, true); U.tube([-3.2, y + 1.2, -7.2], [-2.6, y + 1.2, -7.2], 0.2, 0.2, 7, 0xb8b8ae, true); }); U.solid(-5.4, -3.2, y + 0.5, y + 1.8, -7.8, -6.6); b(-0.2, y, -5.6, 0.9, 1.9, 0.5, 0xa5432e, true, PAINT); G.indoor(p); U.loot(-7.6, -9.4, undefined, 2); U.loot(-8.6, -3.4); U.loot(-1.2, -8.4); U.sign(-2.4, y + 4.55, -1.02, 's', 5, 0.8, '바람 언덕 정비동', { bg: null, fg: '#2f4a52' }); }
    /* ── 제어동: 이층, 옥상에 풍속계 ── */
    const K = U.bld({ x: 13, z: 3, w: 9.2, d: 7.6, n: 2, h: 3, wall: 0xd6d5c9, base: 0x6f8a90, trim: 0x46606c, roofC: 0x75807c, stair: 'nw', win: { gap: 3.1, w: 1.8, h: 1.2 }, doors: [{ s: 'w', c: 1.4 }, { s: 's', c: 2 }], use: ['office', 'office'], loot: 0 }); U.loot(12, 4); U.loot(14.2, 4.2, K.floorY(1), 2); U.loot(15.6, 4.6, K.top); U.sign(8.37, K.y + 2.7, 3.2, 'w', 2.8, 0.44, '재오름 풍력 제어동', { bg: '#2f4a52', board: true }); U.cyl(16.6, K.top, 0.2, 0.05, 0.03, 4, 5, C.STEEL, PAINT); b(16.6, K.top + 3.7, 0.2, 1.1, 0.04, 0.04, C.STEEL, false); for (const s of [-0.55, 0.55]) U.cyl(16.6 + s, K.top + 3.74, 0.2, 0.1, 0.16, 0.14, 6, 0x33383b, PAINT); b(10.4, K.top, 5.2, 1.4, 1.0, 1.0, 0x9aa0a0, true, PAINT);
    /* ── 변전소: 철망 안의 변압기 둘, 철 구조물, 애자 ── */
    { const x = -11, z = 10, y = gy(x, z); U.fence(-18, 4.4, 5.4, true, 'mesh'); U.fence(-9.6, 4.4, 5.8, true, 'mesh'); U.fence(-18, 15.8, 14.2, true, 'mesh'); U.fence(-18, 4.4, 11.4, false, 'mesh'); U.fence(-3.8, 4.4, 5, false, 'mesh'); U.fence(-3.8, 12.4, 3.4, false, 'mesh');
      for (const k of [-14.6, -9]) { b(k, y - 0.1, 9, 3, 0.4, 2.4, 0x8f8d84, true, T.concrete); b(k, y + 0.3, 9, 2.2, 1.7, 1.4, 0x6f8a80, true, PAINT); for (let i = 0; i < 5; i++) b(k - 0.9 + i * 0.45, y + 0.45, 9.95, 0.1, 1.3, 0.5, 0x5f7a70, false, PAINT); U.withT(PAINT, () => U.tube([k - 0.9, y + 2.5, 9], [k + 0.7, y + 2.5, 9], 0.24, 0.24, 8, 0x6f8a80, true)); for (const s of [-0.6, 0, 0.6]) U.cyl(k + s, y + 2.0, 8.6, 0.09, 0.05, 0.9, 6, 0x7a4a36, T.roof); }
      for (const k of [-16.6, -5.6]) { b(k, y, 12.8, 0.28, 6.4, 0.28, C.STEEL, true, PAINT); } b(-11.1, y + 6.2, 12.8, 11.3, 0.3, 0.3, C.STEEL, false, PAINT); for (const k of [-14.6, -13.4, -9.6, -8.4]) { U.cyl(k, y + 5.4, 12.8, 0.1, 0.1, 0.8, 6, 0x7a4a36, T.roof); U.rope([k, y + 5.4, 12.8], [k > -11 ? -9 : -14.6, y + 2.9, 8.7], 0.1, 0.02); }
      b(-6, y, 6.6, 2.2, 2.0, 1.0, 0x9aa9a4, true, PAINT); U.sign(-6, y + 1.3, 7.12, 's', 1.2, 0.6, '22,900 V', { bg: '#c9a23a', fg: '#1f2326', sub: '접근 금지' }); U.sign(-15.4, y + 1.4, 4.33, 'n', 1.3, 0.7, '고압 위험', { bg: '#c9a23a', fg: '#1f2326', sub: '변전소' }); U.loot(-11.8, 7.4, undefined, 2); U.loot(-6, 14); }
    /* ── 바람 전망대: 층계로 오르는 나무 판, 지붕, 망원경 ── */
    { const x = 2.4, z = 27, y0 = gy(x, z - 3), y = y0 + 3.4; const lo = Math.min(gy(x - 3.4, z + 2.6), gy(x + 3.4, z + 2.6)); for (const i of [-1, 0, 1]) for (const j of [-1, 1]) b(x + i * 3.2, (j > 0 ? lo : y0) - 1.6, z + j * 2.4, 0.26, y - (j > 0 ? lo : y0) + 1.5, 0.26, 0x6a5238, true, T.wood); U.slab(x, z, 7, 5.6, y, 0.2, 0x94794f, T.wood, 0x6a5238);
      U.withT(T.wood, () => { for (const i of [-3.2, 0]) { U.beam([x + i, y0 - 0.4, z - 2.4], [x + i + 3.2, y - 0.3, z - 2.4], 0.1, 0x6a5238); U.beam([x + i, lo - 0.6, z + 2.4], [x + i + 3.2, y - 0.3, z + 2.4], 0.1, 0x6a5238); } }); U.rail(x - 3.5, z + 2.75, x + 3.5, z + 2.75, y, 0x7d6446); U.rail(x + 3.5, z - 2.75, x + 3.5, z + 2.75, y, 0x7d6446); U.rail(x - 3.5, z - 1.2, x - 3.5, z + 2.75, y, 0x7d6446); U.rail(x - 3.5, z - 2.75, x + 3.5, z - 2.75, y, 0x7d6446);
      const L = 0.3 * Math.ceil(3.4 / 0.27); U.flight(x - 3.5 - L, z - 2.0, 'e', gy(x - 3.5 - L, z - 2), y, 1.3, 0x86684a, T.wood); for (const i of [-1.6, 1.8]) for (const j of [-0.4, 2.2]) b(x + 1.4 + i, y, z + j, 0.14, 2.4, 0.14, 0x6a5238, true, T.wood); U.gable(x + 1.5, z + 0.9, 3.6, 2.8, y + 2.41, 0.8, true, 0x5f7a84, T.ribbed, 0.35); b(x + 1.5, y, z + 0.6, 2.2, 0.42, 0.4, 0x8a6a45, true, T.wood); U.cyl(x - 2.2, y, z + 2.0, 0.1, 0.08, 1.15, 6, 0x5d6668, PAINT); U.withT(PAINT, () => U.tube([x - 2.2, y + 1.3, z + 1.7], [x - 2.2, y + 1.28, z + 2.5], 0.1, 0.14, 7, TEAL, true)); U.sign(x, y + 0.55, z - 2.8, 'n', 2.6, 0.6, '바람 전망대', { bg: '#2f4a52', sub: '해발 68 m', board: true }); U.loot(x - 1, z + 0.6, y, 2); }

    /* ── 마당: 날 받침대와 새 날, 케이블 드럼, 짐차, 바위 담 ── */
    { const z = 12.8; for (const k of [10.6, 15.4, 20.2]) b(k, gy(k, z) - 0.1, z, 0.5, 0.75, 1.6, 0x6a5238, true, T.wood); U.withT(T.plaster, () => { const P = [[9, 0.55, 0.5], [11.4, 0.75, 0.42], [16, 0.52, 0.3], [21.4, 0.22, 0.14]]; for (let i = 0; i < 3; i++) { const p = P[i], q = P[i + 1], yy = gy(15, z) + 1.05; for (const s of [-1, 1]) { U.face([p[0], yy, z + s * p[1]], [q[0], yy, z + s * q[1]], [q[0], yy + q[2], z], [p[0], yy + p[2], z], WHITE, [0, 1, s]); U.face([p[0], yy, z + s * p[1]], [q[0], yy, z + s * q[1]], [q[0], yy - q[2], z], [p[0], yy - p[2], z], 0xb9bab2, [0, -1, s]); } } }); U.solid(9, 18, gy(14, z) + 0.6, gy(14, z) + 1.5, z - 0.4, z + 0.4); }
    const reel = (x, z, s) => { const y = gy(x, z); U.withT(T.wood, () => { for (const k of [-0.42, 0.42]) U.tube([x + k * s - 0.05, y + 0.85 * s, z], [x + k * s + 0.05, y + 0.85 * s, z], 0.85 * s, 0.85 * s, 12, 0x94794f, true); U.tube([x - 0.4 * s, y + 0.85 * s, z], [x + 0.4 * s, y + 0.85 * s, z], 0.55 * s, 0.55 * s, 9, 0x24262a); }); U.solid(x - 0.5 * s, x + 0.5 * s, y, y + 1.6 * s, z - 0.75 * s, z + 0.75 * s); };
    reel(4.4, -9.6, 1); reel(6.2, -10.4, 0.85); reel(-18, 1.4, 1);
    U.truck(7.4, -6.2, 's', 'cargo', 0xb08a30, 3); U.truck(-16.4, -4.4, 'n', 'pick', 0x3f6f78, 1); U.fork(-11, 1.6, 'e');
    for (const q of [[-17.6, -17.4, 6, true], [16.8, -10.6, 7, true], [19.4, -10, 5, false], [-24.6, 1, 7, false], [-22, 18.6, 6, true], [9, 19.6, 6, true], [18.4, 9.4, 5, false], [-6, 19.4, 5, true], [7.4, -14.6, 4, false]]) U.wall(q[0], q[1], q[2], q[3], 1.05, 0x8f8a80);
    U.crate(1.8, -0.2, 1.1, true); U.crate(8, 9.4, 1.0, false); U.crate(-20.4, 7.6, 1.1, true); U.crate(19.6, -16.4, 1.0, false); U.tarp(-1.4, 1.8, 2.4, 1.4, 1.2, 0x46606c); U.tarp(19.8, -4.6, 1.6, 2, 1.2, 0x8a7a50); U.pallets(3.4, -4.4, 6, true); U.drum(3, -13.4, C.TEAL); U.drum(3.7, -13.8, C.RUST); U.drum(-3, 17.6, C.BLUE); U.tyres(-14.8, 1.6, 3); U.jersey(5.6, 21.6, true, 1);
    U.post(8.6, 14.8, 'w', 2.4, 1.0, '바람 언덕', { bg: '#2f4a52', sub: '날개 낙하 주의' }); U.lamp(3.6, 0.6, 'w', 5); U.lamp(-3, 3.2, 's', 5); U.loot(-23.4, -7.6); U.loot(20.8, 6.6); U.loot(-7.2, -17); U.loot(12.6, -15.6);
    U.container(17.2, -13.6, true, 0); U.opencon(-19.6, 11, 'n', 0x9aa9a4); U.loot(-19.6, 11.6);
    for (const q of [['dead', -25, -3, 1], ['reed', 9, -17, 1], ['reed', -24, 14, 1], ['flower', 5, 22, 1], ['reed', 26, -8, 1], ['pine', -14, 26, 0.8]]) U.plant.apply(null, q);
    U.car(5.4, 2.6, 0.2); U.car(-1.4, 8.4, 0);
    /* 바람 자루, 마당에 내려놓은 날개 축, 전선 도랑의 콘크리트 뚜껑 */
    { const x = 3.4, z = 19.6, y = gy(x, z); U.cyl(x, y, z, 0.08, 0.05, 6.4, 6, C.STEEL, PAINT); U.solid(x - 0.08, x + 0.08, y, y + 6, z - 0.08, z + 0.08); U.withT(T.dirt, () => { for (let i = 0; i < 4; i++) U.tube([x + 0.1 + i * 0.5, y + 6.2 - i * i * 0.05, z + i * 0.12], [x + 0.6 + i * 0.5, y + 6.2 - (i + 1) * (i + 1) * 0.05, z + (i + 1) * 0.12], 0.34 - i * 0.05, 0.29 - i * 0.05, 7, i % 2 ? 0xe8e4d8 : 0xc8702c); }); }
    { const x = 14.6, z = 17.2, y = gy(x, z); U.withT(T.plaster, () => { U.cyl(x, y - 0.1, z, 1.0, 1.05, 0.9, 10, WHITE); U.cyl(x, y + 0.8, z, 1.05, 0.45, 0.45, 10, 0xc9cac2); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; U.tube([x + Math.cos(a) * 0.8, y + 0.42, z + Math.sin(a) * 0.8], [x + Math.cos(a) * 1.55, y + 0.42, z + Math.sin(a) * 1.55], 0.38, 0.36, 8, 0x8b9294, true); } }); U.solid(x - 1.1, x + 1.1, y, y + 1.15, z - 1.1, z + 1.1); }
    for (let i = 0; i < 11; i++) { if (i === 6) continue; const x = -2.8 + i * 1.02, z = 10.9; b(x, gy(x, z) - 0.05, z, 0.96, 0.1, 0.62, i % 2 ? 0x99968c : 0x8f8d84, false, T.concrete); }
    U.weeds(5555, 32, [['reed', 24, 0.85], ['flower', 9, 1]]); U.done(); G.tex(prev);
  });

  /* 도는 날: 날 셋과 가운데 원뿔을 메시 하나로. 부러진 넷째는 날이 둘뿐이고 돌지 않는다 */
  G.on('init', function () {
    if (!spin.length || G.rotors) return;
    const make = (n) => {
      const pos = [], col = [], tri = (a, e, c, k) => { for (const p of [a, e, c]) { pos.push(p[0], p[1], p[2]); col.push(0.68 * k, 0.69 * k, 0.65 * k); } };
      const S = [[0.9, 0.34, 0.3], [2.6, 0.72, 0.2], [7.5, 0.46, 0.12], [BL, 0.12, 0.03]];
      for (let k = 0; k < n; k++) { const c = Math.cos(k * 2.0944), s = Math.sin(k * 2.0944), R = (x, y, z) => [x * c - y * s, x * s + y * c, z]; for (let i = 0; i < 3; i++) { const p = S[i], q = S[i + 1], A = R(-p[1] * 0.35, p[0], p[2] * 0.6), B = R(p[1], p[0], -p[2] * 0.4), D = R(q[1], q[0], -q[2] * 0.4), E = R(-q[1] * 0.35, q[0], q[2] * 0.6), A2 = R(0, p[0], p[2]), E2 = R(0, q[0], q[2]), kk = i === 2 ? 1 : 1; tri(A, B, D, kk); tri(A, D, E, kk); tri(B, A2, E2, kk); tri(B, E2, D, kk); tri(A2, A, E, kk); tri(A2, E, E2, kk); } }
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28319, e = ((i + 1) / 10) * 6.28319; tri([Math.cos(a) * 1.05, Math.sin(a) * 1.05, -0.5], [Math.cos(e) * 1.05, Math.sin(e) * 1.05, -0.5], [Math.cos(e) * 0.95, Math.sin(e) * 0.95, 0.5], 0.9); tri([Math.cos(a) * 1.05, Math.sin(a) * 1.05, -0.5], [Math.cos(e) * 0.95, Math.sin(e) * 0.95, 0.5], [Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.5], 0.9); tri([Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.5], [Math.cos(e) * 0.95, Math.sin(e) * 0.95, 0.5], [0, 0, 1.4], 0.95); }
      return G.geoFrom(pos, col);
    };
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), g3 = make(3); G.rotors = [];
    for (const t of spin) { const m = new THREE.Mesh(t.dead ? make(2) : g3, mat); m.position.set(t.x, t.y, t.z); m.rotation.z = t.a; m.castShadow = true; G.scene.add(m); G.rotors.push(m); m.userData.w = t.dead ? 0 : 0.62 + 0.05 * G.rotors.length; }
  });
  G.on('tick', function (dt) { if (G.rotors) for (let i = 0; i < G.rotors.length; i++) G.rotors[i].rotation.z -= dt * G.rotors[i].userData.w; });
})();
