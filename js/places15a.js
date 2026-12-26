/* 잿빛 고리 · places15a — 바람꽃 목장과 유리 온실 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, K = G.k15, C = K.C, F = K.face;

  /* 한쪽으로 기운 지붕 한 장(처마·차양·헛간): 장소 좌표의 네모, 높이는 n(z가 작은 쪽)·s 또는 along이 참이면 w·e */
  K.lean = function (L, x0, x1, z0, z1, ya, yb, c, along, under) {
    const X = L.X, Z = L.Z, k = 0.1, y = (x, z) => ya + (yb - ya) * (along ? (x - x0) / (x1 - x0) : (z - z0) / (z1 - z0)), p = (x, z, u) => [X + x, y(x, z) + u, Z + z], t = G.tex(T.ribbed);
    K.sunlit(() => F(p(x0, z0, k), p(x1, z0, k), p(x1, z1, k), p(x0, z1, k), [0, 1, 0], c)); G.tex(T.wood); F(p(x0, z0, 0), p(x1, z0, 0), p(x1, z1, 0), p(x0, z1, 0), [0, -1, 0], under || 0xb39c78);
    F(p(x0, z0, 0), p(x1, z0, 0), p(x1, z0, k), p(x0, z0, k), [0, 0, -1], c); F(p(x0, z1, 0), p(x1, z1, 0), p(x1, z1, k), p(x0, z1, k), [0, 0, 1], c); F(p(x0, z0, 0), p(x0, z1, 0), p(x0, z1, k), p(x0, z0, k), [-1, 0, 0], c); F(p(x1, z0, 0), p(x1, z1, 0), p(x1, z1, k), p(x1, z0, k), [1, 0, 0], c);
    const m = Math.max(1, Math.ceil(Math.abs(yb - ya) / 0.4));
    for (let i = 0; i < m; i++) { const a = i / m, b = (i + 1) / m, h = ya + (yb - ya) * (a + b) / 2 + k; if (along) L.solid(x0 + (x1 - x0) * a, x0 + (x1 - x0) * b, h - 0.2, h, z0, z1); else L.solid(x0, x1, h - 0.2, h, z0 + (z1 - z0) * a, z0 + (z1 - z0) * b); }
    G.tex(t);
  };

  /* ═════════ 바람꽃 목장 ═════════
     서쪽 길로 들어서면 문기둥, 길 양쪽은 방목장, 안마당 북쪽에 본채와 큰 건초 창고, 동쪽에 긴 마구간, 북동쪽에 쌍둥이 사일로(멀리서 보이는 표지), 남쪽에 승마장과 안장방, 건초 헛간 */
  K.place('ranch', () => {
    const L = K.at(G.poiById.ranch), y = L.y, r = G.mulberry(41507), rs = G.mulberry(515), BLUE = 0x2f5560, prev = G.tex(T.plaster);

    /* ── 큰 건초 창고(다락) ── */
    const B = K.hall(L, {
      x: 1, z: -21, w: 18, d: 13, h: 5.2, rh: 3.5, ax: true, wall: 0x97684c, base: 1.0, trim: C.WHITE, roofC: 0x5a6a70, floor: 0x7a6a50, ft: T.dirt,
      open: {
        w: [{ c: 0, w: 4.2, y0: 0, y1: 3.0, door: 1 }, { c: 0, w: 1.9, y0: 3.75, y1: 5.0 }], e: [{ c: 0, w: 4.2, y0: 0, y1: 3.4, door: 1 }, { c: -3.6, w: 1.2, y0: 3.7, y1: 4.6 }, { c: 3.6, w: 1.2, y0: 3.7, y1: 4.6 }],
        s: [{ c: 6.2, w: 1.5, y0: 0, y1: 2.2, door: 1 }, { c: 1.6, w: 1.5, y0: 1.2, y1: 2.2 }, { c: -6, w: 1.2, y0: 3.95, y1: 4.8 }, { c: -2.6, w: 1.2, y0: 3.95, y1: 4.8 }],
        n: [{ c: 6.4, w: 1.4, y0: 0, y1: 2.2, door: 1 }, { c: -6, w: 1.2, y0: 3.95, y1: 4.8 }, { c: -2.6, w: 1.2, y0: 3.95, y1: 4.8 }]
      }
    }), f = B.y + 0.06, lo = f + 3.3;
    G.tex(T.wood);
    L.a(-3.55, lo - 0.2, -21, 8.3, 0.2, 12.4, 0x8a7352); G.ceil(L.X - 3.55, lo - 0.2, L.Z - 21, 8.3, 12.4, 0x9c8462);
    for (const q of [[0.45, -24.8], [0.45, -20.2], [0.45, -16.4], [-3.8, -21]]) L.a(q[0], f, q[1], 0.24, 3.1, 0.24, C.DARKW);
    L.a(0.5, lo - 0.34, -21, 0.2, 0.16, 12.4, C.DARKW, false);
    K.stair(L, 4.2, -26.55, 'w', f, lo, 1.15, 0, B);
    L.a(0.52, lo, -23.4, 0.09, 0.95, 4.0, C.OLDW); L.a(0.52, lo, -16.2, 0.09, 0.95, 2.6, C.OLDW);       // 다락 난간(가운데는 터져 있다)
    /* 다락의 건초: 창 앞에 하나, 난간 뒤에 둘 */
    const bale = (x, yy, z, al, c) => { G.tex(T.grass); L.a(x, yy, z, al ? 1.9 : 0.95, 0.9, al ? 0.95 : 1.9, c || C.STRAW); if (yy < f + 0.2 && yy > f - 0.2) K.fringe(L.X + x, yy, L.Z + z, al ? 1.9 : 0.95, al ? 0.95 : 1.9); G.tex(T.plaster); for (const s of [-0.5, 0.5]) L.a(x + (al ? s : 0), yy + 0.004, z + (al ? 0 : s), al ? 0.04 : 0.97, 0.9, al ? 0.97 : 0.04, 0x6a5426, false); };
    bale(-6.9, lo, -25.4, false); bale(-6.9, lo, -17.0, false); bale(-6.9, lo + 0.9, -17.2, false); bale(-0.7, lo, -24.2, false); bale(-0.8, lo, -16.0, true); bale(-3.6, lo, -26.4, true); bale(-4.4, lo, -15.5, true); bale(-4.2, lo + 0.9, -15.5, true, 0xbe9450);
    L.loot(-5.4, -26, 2, lo); L.loot(-2.6, -16.6, 0, lo);
    /* 바닥: 다락으로 오르는 건초 계단, 마차, 자루, 갈퀴 */
    bale(4.9, f, -16.0, true); bale(4.9, f, -17.0, true, 0xbe9450); bale(2.9, f, -16.0, true); bale(2.9, f, -17.0, true); bale(2.9, f + 0.9, -16.0, true, 0xbe9450); bale(2.9, f + 0.9, -17.0, true); bale(1.5, f, -18.6, false); bale(1.5, f + 0.9, -18.4, false, 0xbe9450);
    bale(8.7, f, -26.2, false); bale(8.8, f + 0.9, -26.2, false); bale(8.6, f, -16.6, false, 0xbe9450);
    G.tex(T.wood);                                          // 낡은 마차: 다락 밑
    L.a(-4.6, f + 0.62, -24.9, 3.0, 0.12, 1.5, C.WOOD); for (const s of [-0.72, 0.72]) L.a(-4.6, f + 0.74, -24.9 + s, 3.0, 0.42, 0.07, C.OLDW); L.a(-6.05, f + 0.74, -24.9, 0.07, 0.42, 1.44, C.OLDW, false); L.a(-2.4, f + 0.45, -24.9, 1.6, 0.09, 0.09, C.DARKW, false);
    for (const u of [-5.6, -3.7]) for (const s of [-0.88, 0.88]) K.drumH(L.X + u, f + 0.52, L.Z - 24.9 + s, 0.52, 0.1, 'z', 10, C.DARKW, 0x6f5738);
    G.tex(T.plaster);
    for (const q of [[-7.1, -16.2, 0], [-7.1, -16.9, 0], [-7.1, -16.5, 1], [-6.4, -16.0, 0]]) { K.sack(L.X + q[0], f + q[2] * 0.28, L.Z + q[1], false, q[2]); L.solid(q[0] - 0.3, q[0] + 0.3, f + q[2] * 0.28, f + q[2] * 0.28 + 0.3, q[1] - 0.36, q[1] + 0.36); }       // 사료 자루
    L.loot(-5.6, -18.2); L.loot(6.6, -22.6);
    G.tex(T.wood);                                          // 서쪽 다락창 위의 도르래 보
    L.a(-9.1, B.y + 5.35, -21, 2.4, 0.18, 0.18, C.DARKW, false); L.a(-9.9, B.y + 4.3, -21, 0.03, 1.05, 0.03, 0x4a4036, false); L.a(-9.9, B.y + 4.1, -21, 0.2, 0.22, 0.12, C.IRON, false);
    L.a(-8.16, B.y, -24.4, 0.08, 3.05, 2.2, 0x835538, false); L.a(-8.16, B.y, -17.6, 0.08, 3.05, 2.2, 0x835538, false);         // 옆으로 밀어 둔 큰 문짝
    for (const z of [-24.4, -17.6]) { L.a(-8.22, B.y + 1.4, z, 0.05, 0.14, 2.1, C.WHITE, false); L.a(-8.22, B.y + 0.1, z, 0.05, 0.14, 2.1, C.WHITE, false); L.a(-8.22, B.y + 2.85, z, 0.05, 0.14, 2.1, C.WHITE, false); }
    L.sign(-8.2, B.y + 3.38, -21, 'w', 2.6, 0.5, '건초 창고', '#d9d2bd', '#5a2a1c');
    /* 용마루의 통풍탑과 말 풍향계 */
    const rt = B.top + 3.5;
    G.tex(T.wood); L.a(1, rt - 0.5, -21, 1.7, 1.5, 1.7, C.WHITE); L.a(1, rt + 0.05, -20.1, 1.1, 0.7, 0.12, 0x4a4036, false); L.a(1, rt + 0.05, -21.9, 1.1, 0.7, 0.12, 0x4a4036, false); G.tex(T.roof); G.cyl(L.X + 1, rt + 1.0, L.Z - 21, 1.6, 0.05, 1.0, 4, 0x5a6a70, Math.PI / 4);
    G.tex(T.steel); L.a(1, rt + 1.9, -21, 0.05, 1.1, 0.05, C.IRON, false); L.a(1, rt + 2.35, -21, 1.3, 0.04, 0.04, C.IRON, false);
    for (const q of [[1.0, 2.75, 0.72, 0.26], [1.42, 2.92, 0.2, 0.36], [1.58, 3.12, 0.3, 0.15], [0.62, 2.62, 0.08, 0.36], [0.74, 2.5, 0.07, 0.26], [1.26, 2.5, 0.07, 0.26], [1.38, 2.55, 0.16, 0.08], [0.56, 2.9, 0.18, 0.08]]) L.a(q[0], rt + q[1], -21, q[2], q[3], 0.05, C.IRON, false);

    /* ── 긴 마구간: 칸 열둘, 가운데와 양 끝으로 트인다 ── */
    const S = K.hall(L, {
      x: 22, z: 1, w: 9.4, d: 26, h: 3.0, rh: 2.6, ax: false, wall: 0xcfc8b6, tex: T.plaster, base: 1.05, trim: BLUE, roofC: 0x99583a, floor: 0x76706a,
      open: {
        n: [{ c: 0, w: 2.8, y0: 0, y1: 2.7, door: 1 }], s: [{ c: 0, w: 2.8, y0: 0, y1: 2.7, door: 1 }],
        w: [{ c: 0, w: 2.4, y0: 0, y1: 2.35, door: 1 }].concat([-10.5, -6.93, -3.38, 3.38, 6.93, 10.5].map((c) => ({ c: c, w: 1.0, y0: 1.45, y1: 2.25 }))),
        e: [{ c: 0, w: 2.4, y0: 0, y1: 2.35, door: 1 }].concat([-10.5, -6.93, -3.38, 3.38, 6.93, 10.5].map((c) => ({ c: c, w: 1.0, y0: 1.45, y1: 2.25 })))
      }
    }), sf = S.y + 0.06, NAMES = ['보리', '먹구름', '별똥이', '감자', '노을', '쑥떡', '새벽', '콩이', '서리', '단풍', '잔별', '파도'];
    let nm = 0;
    for (const e of [-1, 1]) {
      const xw = e < 0 ? 17.56 : 26.44, xf = e < 0 ? 20.35 : 23.65, xm = (xw + xf) / 2, len = 2.79;
      for (const h of [-1, 1]) for (let i = 0; i < 3; i++) {
        const a = 1 + h * (1.6 + 3.55 * i), b = 1 + h * (1.6 + 3.55 * (i + 1)), m = (a + b) / 2, shut = r() < 0.26, inner = Math.min(a, b), k = nm % 2 ? -1 : 1;
        G.tex(T.wood);
        L.a(xm, sf, a, len, 1.4, 0.1, C.WOOD); L.a(xm, sf + 1.95, a, len, 0.07, 0.07, C.DARKW, false); L.a(xf, sf, a, 0.16, S.h - 0.1, 0.16, C.DARKW);            // 칸막이와 기둥
        const fc = inner + (k > 0 ? 0.95 : 2.6), dc = inner + (k > 0 ? 2.67 : 0.88);
        L.a(xf, sf, fc, 0.09, 1.28, 1.85, C.WOOD); L.a(xf, sf + 1.28, fc, 0.13, 0.07, 1.85, BLUE, false);
        if (shut) { L.a(xf, sf + 0.12, dc, 0.07, 1.12, 1.45, 0x9a7a4e); L.a(xf + (e < 0 ? 0.05 : -0.05), sf + 0.95, dc, 0.05, 0.08, 1.4, BLUE, false); }
        else L.a(xf - e * -0.62, sf + 0.12, dc + (k > 0 ? 0.7 : -0.7), 1.2, 1.12, 0.07, 0x9a7a4e, false);
        const pi = G.indoor(true);
        G.tex(T.grass); L.a(xm, sf, m, len - 0.1, 0.03, 3.4, 0xb89a55, false); for (let j = 0; j < 3; j++) K.card(7, L.X + xm + (rs() - 0.5) * 1.8, sf, L.Z + m + (rs() - 0.5) * 2.2, 0.9, 0.22, rs() * 3, 0.9);
        G.tex(T.wood); L.a(e < 0 ? xw + 0.28 : xw - 0.28, sf + 0.85, m + h * 1.05, 0.46, 0.08, 1.1, C.DARKW, false); L.a(e < 0 ? xw + 0.26 : xw - 0.26, sf + 0.92, m + h * 1.05, 0.34, 0.16, 1.0, C.STRAW, false);
        G.tex(T.steel); if (r() < 0.6) G.cyl(L.X + xm + (r() - 0.5), sf, L.Z + m - h * 1.2, 0.16, 0.2, 0.3, 7, 0x6d7a80);
        G.indoor(pi);
        L.sign(xf + (e < 0 ? 0.055 : -0.055), sf + 0.98, fc, e < 0 ? 'e' : 'w', 0.62, 0.22, NAMES[nm++], '#2d4b54', '#f0ead8');
      }
    }
    G.tex(T.wood); bale(21.0, sf, -5.6, false); bale(22.9, sf, 8.6, false, 0xbe9450); bale(22.9, sf + 0.9, 8.4, false);
    { const pi = G.indoor(true); G.tex(T.plaster); for (const z of [-8, -2, 4, 10]) { L.a(22, S.top - 0.55, z, 0.3, 0.16, 0.3, 0xfff0bc, false); L.a(22, S.top - 0.4, z, 0.03, 0.3, 0.03, C.IRON, false); } G.indoor(pi); }
    L.loot(18.7, 7.9); L.loot(25.2, -9.6, 2); L.loot(18.6, -3.0);
    L.sign(17.2, S.y + 2.72, 1, 'w', 1.7, 0.42, '큰 마구간', '#2d4b54', '#f0ead8'); L.sign(22, S.y + 3.2, 14.12, 's', 1.9, 0.44, '말 드나드는 문', '#2d4b54', '#f0ead8');
    const st = S.top + 2.6;                                  // 용마루를 따라 난 통풍창
    G.tex(T.wood); L.a(22, st - 0.35, 1, 1.5, 0.75, 17, 0xb9b19c); L.a(22 - 0.77, st - 0.12, 1, 0.04, 0.34, 16.4, 0x4a4036, false); L.a(22 + 0.77, st - 0.12, 1, 0.04, 0.34, 16.4, 0x4a4036, false); G.tex(T.ribbed); K.sunlit(() => L.a(22, st + 0.4, 1, 2.1, 0.12, 17.6, 0x99583a));

    /* ── 본채: 2층집, 남쪽 툇마루와 그 지붕(위층 창에서 내려설 수 있다) ── */
    const H = G.bld({ x: L.X - 18, z: L.Z - 18.6, w: 11, d: 9, n: 2, h: 2.9, roof: 'gable', use: 'home', doors: [{ s: 's', c: 1.6 }, { s: 'e', c: 2.2, w: 1.2 }], stair: 'nw', wall: 0xd9cfae, base: 0xbfb79f, trim: BLUE, roofC: 0x99583a, floor: 0x8a6f4e });
    const py = H.y + 0.02;
    G.plat(L.X - 18, L.Z - 12.75, 11, 2.7, py, 0x8a7352, T.wood);
    G.tex(T.wood);
    for (const x of [-23.2, -19.8, -14.6, -12.8]) L.a(x, py, -11.6, 0.16, 2.55, 0.16, C.WHITE);
    for (const q of [[-21.5, 3.2], [-13.7, 1.6]]) L.a(q[0], py + 0.82, -11.6, q[1], 0.1, 0.09, C.WHITE);
    K.lean(L, -23.9, -12.1, -14.1, -11.1, py + 2.75, py + 2.5, 0x99583a);
    L.a(-21.6, py, -13.5, 1.7, 0.42, 0.55, C.WOOD); L.a(-21.6, py + 0.42, -13.75, 1.7, 0.5, 0.07, C.WOOD, false);                       // 긴 의자
    L.a(-13.4, py, -13.4, 0.7, 0.72, 0.7, C.DARKW); L.barrel(-24.4, -13.0, 0x3b5560);
    L.sign(-17.6, py + 2.02, -14.13, 's', 1.0, 0.3, '목장지기 집', '#4a3a26', '#efe6cc');
    /* 집 둘레: 바람막이 돌담, 텃밭, 장독대, 빨랫줄 */
    G.stone(L.X - 27.2, L.Z - 29, 19, false, 0, 1.15); G.stone(L.X - 26.8, L.Z - 29.3, 12, true, 0, 1.15); G.stone(L.X - 12.4, L.Z - 29.3, 3.4, true, 0, 1.15);
    for (const q of [[-24.6, -26.2], [-23.4, -26.6], [-24.2, -25.0], [-22.4, -25.9]]) { const g = L.g(q[0], q[1]); G.tex(T.plaster); L.cyl(q[0], g, q[1], 0.3, 0.42, 0.42, 9, 0x4a3226); L.cyl(q[0], g + 0.42, q[1], 0.42, 0.24, 0.3, 9, 0x4a3226); L.cyl(q[0], g + 0.72, q[1], 0.28, 0.2, 0.08, 9, 0x5a4030); L.solid(q[0] - 0.36, q[0] + 0.36, g, g + 0.78, q[1] - 0.36, q[1] + 0.36); }
    G.tex(T.wood); for (const x of [-20.6, -14.4]) L.b(x, 0, -25.6, 0.12, 2.1, 0.12, C.DARKW); L.b(-17.5, 1.98, -25.6, 6.2, 0.02, 0.02, 0xcfcabc, false);
    G.tex(T.plaster); for (const q of [[-19.4, 0.8, 1.1, 0xd9d6cc], [-18.2, 0.9, 0.7, 0x3f6b86], [-16.6, 1.5, 1.3, 0xc9b27a]]) L.b(q[0], 1.98 - q[2], -25.6, q[1], q[2], 0.03, q[3], false);
    for (let i = 0; i < 12; i++) L.plant('crop', -21.5 + (i % 6) * 1.5, -28.2 + Math.floor(i / 6) * 1.2, 0.9);
    L.plant('camellia', -11.2, -12.6, 1); L.plant('camellia', -25.4, -11.0, 0.9); L.plant('flower', -22.6, -10.6, 1); L.plant('flower', -13.6, -10.6, 1); L.plant('broad', -25.2, -20.5, 1.1);

    /* ── 쌍둥이 사일로와 사료 받이 단 ── */
    G.tex(T.steel);
    [[17.6, -23.2, 2.7, 13.6, 0x3f6072], [23.4, -20.2, 2.5, 11.4, 0x3f6072]].forEach((s) => {
      const g = L.g(s[0], s[1]) - 0.6, yb = y + 0.5;
      G.tex(T.concrete); L.cyl(s[0], g, s[1], s[2] + 0.35, s[2] + 0.35, yb - g, 14, 0x8d8a80); K.round(L.X + s[0], L.Z + s[1], s[2] + 0.35, g, yb);
      G.tex(T.ribbed); L.cyl(s[0], yb, s[1], s[2], s[2], s[3], 14, 0xa9b0ae); K.round(L.X + s[0], L.Z + s[1], s[2], yb, yb + s[3] + 1);
      G.tex(T.steel); for (const h of [0.03, 0.34, 0.67, 0.99]) L.cyl(s[0], yb + s[3] * h - 0.05, s[1], s[2] + 0.07, s[2] + 0.07, 0.16, 14, h > 0.9 ? s[4] : 0x7f8886);
      G.tex(T.roof); L.cyl(s[0], yb + s[3] + 0.1, s[1], s[2] + 0.1, s[2] * 0.62, 0.95, 14, s[4]); L.cyl(s[0], yb + s[3] + 1.05, s[1], s[2] * 0.62, 0.3, 0.5, 14, s[4]); L.cyl(s[0], yb + s[3] + 1.5, s[1], 0.28, 0.28, 0.45, 8, 0x7f8886);
      G.tex(T.plaster); const lx = s[0] + s[2] + 0.16, lz = s[1];               // 동쪽 벽 사다리(장식)
      for (const k of [-0.22, 0.22]) L.a(lx, yb + 1.2, lz + k, 0.05, s[3] - 1.0, 0.05, 0x5d6669, false);
      for (let h = 1.5; h < s[3]; h += 0.8) L.a(lx, yb + h, lz, 0.04, 0.04, 0.44, 0x5d6669, false);
    });
    L.a(20.5, y + 11.2, -21.7, 6.2, 0.12, 0.8, 0x6d7678, false); for (const s of [-0.38, 0.38]) L.a(20.5, y + 12.1, -21.7 + s, 6.2, 0.05, 0.05, 0xc9a640, false);       // 두 지붕 사이의 다리
    K.signArc(L.X + 17.6, y + 10.2, L.Z - 23.2, 2.79, -0.62, 5.4, 2.3, '바람꽃\n목장', '#28505f', '#f4ecd2');                    // 안마당 쪽 벽에 두른 큰 글씨
    G.tex(T.steel);                                          // 사료 받이: 2.05 m 통을 짚고 올라 4.1 m 단에 선다(안마당과 마구간 지붕이 보인다)
    L.b(15.6, 0, -18.0, 2.0, 2.05, 1.5, 0xb0803a); L.b(15.6, 2.0, -18.0, 2.2, 0.1, 1.7, 0x8a6a34, false);
    L.a(17.7, y + 4.0, -19.4, 5.4, 0.14, 1.5, 0x6d7678); G.ceil(L.X + 17.7, y + 4.0, L.Z - 19.4, 5.4, 1.5, 0x5a6264);
    for (const x of [15.15, 20.25]) for (const z of [-20.0, -18.75]) L.a(x, y - 0.3, z, 0.14, 4.3, 0.14, 0x6d7678);
    L.a(18.4, y + 4.14, -18.7, 4.0, 1.0, 0.06, 0xc9a640, false); L.solid(16.4, 20.4, y + 4.14, y + 5.1, -18.74, -18.66); L.a(20.36, y + 4.14, -19.4, 0.06, 1.0, 1.4, 0xc9a640);
    L.loot(19.2, -19.5, 2, y + 4.14);
    L.cyl(19.9, y + 4.6, -20.6, 0.22, 0.22, 0.1, 8, 0x7f8886); K.beam([L.X + 15.8, y + 2.3, L.Z - 18.3], [L.X + 16.4, y + 8.4, L.Z - 20.9], 0.3, 0.3, 0x7f8886, true);      // 사료를 올리는 관

    /* ── 안장방·사무실: 옥상이 승마장과 안마당을 내려다본다 ── */
    const O = G.bld({ x: L.X + 9, z: L.Z + 23, w: 8.6, d: 7, n: 1, h: 3, use: 'office', doors: [{ s: 'n', c: -1.8 }, { s: 'w', c: -1.2, w: 1.2 }], stair: 'se', wall: 0xb99a62, trim: BLUE, roofC: 0x6a6e6a, parapet: 0.8 });
    G.tex(T.wood); for (const q of [[5.4, 20.3], [5.4, 24.4], [8.6, 20.3], [8.6, 24.4]]) L.a(q[0], O.top, q[1], 0.1, 2.3, 0.1, C.DARKW);
    G.tex(T.plaster); K.lean(L, 5.1, 8.9, 20.0, 24.7, O.top + 2.35, O.top + 2.2, 0x3f6b86, false, 0x3a5a6c); G.tex(T.wood); L.a(5.7, O.top, 22.4, 0.8, 0.75, 1.9, C.WOOD); L.loot(7.4, 22.2, 0, O.top);
    L.sign(7.2, O.y + 2.72, 19.42, 'n', 1.9, 0.4, '안장방 · 사무실', '#2d4b54', '#f0ead8');
    L.sign(9.9, O.y + 1.5, 19.44, 'n', 1.1, 0.8, '말 열두 마리는\n북끝 마을로\n옮겼습니다', '#e6dcc0', '#7a2a1c');
    G.tex(T.wood); for (const x of [11.4, 12.4]) { L.b(x, 0, 18.9, 0.12, 1.0, 0.12, C.DARKW, false); } L.b(11.9, 0.95, 18.9, 1.5, 0.12, 0.3, C.WOOD); G.tex(T.plaster); L.b(11.6, 1.05, 18.9, 0.5, 0.2, 0.42, 0x4a2c1c, false); L.b(12.3, 1.05, 18.9, 0.46, 0.18, 0.42, 0x2c2420, false);       // 말뚝에 얹은 안장

    /* ── 승마장: 흰 울타리, 장애물 ── */
    L.fence(-22, 13.6, 2.6, 13.6, { broken: 0.12 }); L.fence(-22, 30.2, 2.6, 30.2, { broken: 0.12 }); L.fence(-22, 13.6, -22, 19.6); L.fence(-22, 23.2, -22, 30.2); L.fence(2.6, 13.6, 2.6, 20.6); L.fence(2.6, 24, 2.6, 30.2);
    const jump = (x, z, al, c) => {                          // 가로 장대 장애물: 장대만 막는다
      G.tex(T.wood); for (const s of [-1.7, 1.7]) { L.b(x + (al ? s : 0), 0, z + (al ? 0 : s), 0.14, 1.35, 0.14, C.WHITE); L.b(x + (al ? s : 0), 0, z + (al ? 0 : s), al ? 0.5 : 0.12, 0.1, al ? 0.12 : 0.5, C.WHITE, false); }
      G.tex(T.plaster); for (const h of [0.42, 0.88]) { L.b(x, h, z, al ? 3.3 : 0.11, 0.13, al ? 0.11 : 3.3, 0xd8d6cc); for (const s of [-1.1, 0, 1.1]) L.b(x + (al ? s : 0), h - 0.005, z + (al ? 0 : s), al ? 0.5 : 0.13, 0.14, al ? 0.13 : 0.5, c, false); }
    };
    jump(-15.6, 17.6, true, 0x2f5d8a); jump(-3.4, 25.2, false, 0xb08a2e); jump(-13.8, 26.6, true, 0x2f5d8a); jump(-8.4, 18.2, false, 0xb08a2e);
    G.tex(T.stone); L.b(-9.4, -0.1, 23.0, 3.0, 1.12, 0.45, 0x8a6a58); L.b(-18.6, -0.1, 22.4, 0.45, 1.12, 2.8, 0x8a6a58); G.tex(T.concrete); L.b(-9.4, 1.0, 23.0, 3.1, 0.08, 0.55, 0xc9c3b4, false); L.b(-18.6, 1.0, 22.4, 0.55, 0.08, 2.9, 0xc9c3b4, false);
    L.barrel(-5.6, 20.4, 0x2f5d8a); L.barrel(-12.8, 21.0, 0xb08a2e); L.barrel(-16.6, 28.4, 0x2f5d8a); L.barrel(0.8, 28.6, 0xb08a2e); L.roll(-6.2, 28.2, 'x'); L.roll(-20.4, 15.4, 'z'); L.bale(0.6, 0, 15.2, true);
    L.sign(-10, y + 1.45, 13.5, 'n', 2.4, 0.5, '승마 연습장', '#e9e2cf', '#2d4b54'); G.tex(T.wood); for (const x of [-11, -9]) L.b(x, 0, 13.62, 0.1, 1.7, 0.1, C.WHITE, false);
    L.loot(-16.4, 24.6); L.loot(-1.0, 27.4);

    /* ── 건초 헛간: 지붕만 있고 속은 층층이 쌓은 건초 ── */
    const hy = L.g(18, 21);
    G.tex(T.wood); for (const x of [16.8, 21, 25.2]) for (const z of [19.4, 26]) L.a(x, hy - 1.6, z, 0.2, z < 20 ? 5.35 : 4.95, 0.2, C.DARKW);
    K.lean(L, 16.2, 25.8, 18.8, 26.6, hy + 3.9, hy + 3.4, 0x5a6a70);
    for (const q of [[18.0, 25.0, 0, 1], [20.0, 25.0, 0, 1], [22.0, 25.0, 0, 1], [24.0, 25.0, 0, 1], [18.9, 25.0, 0.9, 1], [21.0, 25.0, 0.9, 1], [23.0, 25.0, 0.9, 1], [20.0, 25.1, 1.8, 1], [22.4, 25.1, 1.8, 1], [24.4, 22.8, 0, 0], [24.4, 20.8, 0, 0], [24.4, 22.4, 0.9, 0], [18.2, 23.9, 0, 1], [22.2, 23.9, 0, 1]]) L.bale(q[0], hy - L.g(q[0], q[1]) + q[2], q[1], !!q[3]);
    L.foot(16.4, 25.6, 19, 26.4); L.loot(20.6, 22.4);

    /* ── 안마당: 물통과 늙은 나무, 트랙터와 짐수레, 헛물건 ── */
    G.stone(L.X + 3.2, L.Z + 5.2, 5, true, 0, 0.62); G.stone(L.X + 3.2, L.Z + 10.2, 5, true, 0, 0.62); G.stone(L.X + 3.2, L.Z + 5.2, 5, false, 0, 0.62); G.stone(L.X + 8.2, L.Z + 5.2, 5, false, 0, 0.62);
    L.plant('broad', 5.7, 7.7, 1.45); L.plant('flower', 4.4, 6.6, 1); L.plant('flower', 7.0, 8.9, 1); L.trough(0.6, 8.6, false);
    /* 트랙터(앞이 서쪽) */
    { const X = 3.6, Zt = -9.6, g = y;
      G.tex(T.plaster); L.a(X - 1.05, g + 0.75, Zt, 1.7, 0.75, 0.78, 0x2f5d8a); L.a(X - 1.92, g + 0.8, Zt, 0.06, 0.62, 0.66, 0x23282b, false); L.a(X + 0.55, g + 0.62, Zt, 1.5, 0.5, 1.0, 0x34474f); L.a(X + 0.85, g + 1.12, Zt, 0.55, 0.16, 0.56, 0x1e1e20, false); L.a(X + 1.12, g + 1.12, Zt, 0.1, 0.6, 0.56, 0x1e1e20, false);
      for (const s of [-0.86, 0.86]) { L.a(X + 0.85, g + 1.38, Zt + s, 1.35, 0.09, 0.46, 0x2f5d8a, false); K.drumH(L.X + X + 0.85, g + 0.74, L.Z + Zt + s, 0.74, 0.42, 'z', 12, 0x1a1a1c, 0xc2933a); K.drumH(L.X + X - 1.45, g + 0.42, L.Z + Zt + s * 0.72, 0.42, 0.26, 'z', 10, 0x1a1a1c, 0xc2933a); }
      G.tex(T.steel); L.a(X - 0.55, g + 1.5, Zt + 0.25, 0.09, 0.95, 0.09, 0x2a2a2a, false); for (const s of [-0.5, 0.5]) for (const u of [0.2, 1.4]) L.a(X + u, g + 1.1, Zt + s, 0.06, 1.35, 0.06, 0x2a2e30, false); L.a(X + 0.8, g + 2.45, Zt, 1.5, 0.07, 1.25, 0x2f5d8a, false); K.beam([L.X + X - 0.05, g + 1.2, L.Z + Zt], [L.X + X + 0.25, g + 1.5, L.Z + Zt], 0.4, 0.05, 0x1e1e20);
      L.solid(X + 0.1, X + 1.6, g, g + 1.45, Zt - 1.05, Zt + 1.05);
      /* 뒤에 매단 짐수레: 건초를 싣고 있다 */
      G.tex(T.wood); L.a(X + 3.7, g + 0.72, Zt, 3.6, 0.14, 1.9, C.OLDW); for (const s of [-0.92, 0.92]) L.a(X + 3.7, g + 0.86, Zt + s, 3.6, 0.34, 0.07, C.WOOD); L.a(X + 1.75, g + 0.55, Zt, 0.6, 0.1, 0.12, C.IRON, false);
      for (const s of [-0.98, 0.98]) K.drumH(L.X + X + 4.1, g + 0.42, L.Z + Zt + s, 0.42, 0.24, 'z', 10, 0x1a1a1c, 0x7f8886);
      bale(X + 3.0, g + 0.86, Zt, false); bale(X + 4.1, g + 0.86, Zt, false, 0xbe9450); }
    L.bale(11.4, 0, 1.6, false); L.bale(11.4, 0.9, 1.4, false); L.bale(12.4, 0, 2.2, false); L.bale(-6.4, 0, -10.6, true); L.roll(-9.4, 7.6, 'x'); L.roll(-10.9, 8.2, 'z', true); L.roll(-9.6, 9.4, 'x', true);
    L.pallet(14.6, 12.4, 3, 0); L.pallet(13.2, 12.6, 2, 0xb0702c); G.crate(L.X + 14.8, L.Z - 6.4, 1.1, true); G.crate(L.X + 14.4, L.Z - 7.6, 0.9);
    G.tex(T.steel); L.b(-10.2, 0, -8.2, 0.9, 1.2, 0.9, 0x5d6669); L.b(-10.2, 1.2, -8.2, 0.16, 0.6, 0.16, 0x8a3b2e, false);                               // 마당 펌프
    /* 마구간 동쪽: 두엄 더미와 손수레 */
    G.tex(T.dirt); L.b(30.2, -0.6, 4.6, 3.2, 1.25, 3.6, 0x4a3a28); L.b(30.0, 0.5, 4.4, 2.0, 0.55, 2.2, 0x54432f); G.tex(T.wood); L.b(29.4, 0, -2.6, 1.0, 0.7, 0.7, 0x5d6669); L.fence(28.6, -12, 28.6, -4.4, { broken: 0.3 }); L.roll(29.6, 10.6, 'z');
    L.car(-14.6, -5.8, Math.PI / 2); L.car(13.4, 7.4, 0); L.car(-45, 2.4, Math.PI / 2);

    /* ── 문과 방목장 둘 ── */
    G.tex(T.stone); for (const z of [-7.4, 2.4]) { L.b(-36, -0.3, z, 0.9, 3.0, 0.9, C.BASALT); L.b(-36, 2.7, z, 1.1, 0.16, 1.1, 0x77736a, false); }
    G.tex(T.wood); const gy = L.g(-36, -2.4); L.a(-36, gy + 4.4, -2.5, 0.28, 0.34, 11.4, C.DARKW); for (const z of [-7.4, 2.4]) L.a(-36, gy + 2.4, z, 0.26, 2.0, 0.26, C.DARKW);
    L.sign(-36.17, gy + 3.85, -2.5, 'w', 4.6, 0.86, '바람꽃 목장', '#4a3a26', '#efe2ba'); L.sign(-35.83, gy + 3.85, -2.5, 'e', 4.6, 0.86, '안녕히 가세요', '#4a3a26', '#efe2ba'); L.a(-36, gy + 3.36, -2.5, 0.2, 1.0, 4.8, C.DARKW, false);
    L.sign(-36.47, L.g(-36, 2.4) + 1.5, 2.4, 'w', 0.72, 0.7, '재 날림 주의\n말 먹이\n덮어 둘 것', '#d8c24a', '#24221c');
    const far = { step: 3.1, broken: 0.1, c: 0xb9b2a0 };
    L.fence(-60, -9.6, -42, -9.6, far); L.fence(-60, -33, -28.6, -33, far); L.fence(-60, -33, -60, -9.6, far); L.fence(-28.6, -33, -28.6, -23.4, far); L.fence(-28.6, -19.4, -28.6, -9.6, far); L.fence(-38.6, -9.6, -28.6, -9.6, far);
    L.fence(-60, 5.6, -50, 5.6, far); L.fence(-46, 5.6, -27.4, 5.6, far); L.fence(-60, 32, -27.4, 32, far); L.fence(-60, 5.6, -60, 32, far); L.fence(-27.4, 5.6, -27.4, 18.6, far); L.fence(-27.4, 22.6, -27.4, 32, far); L.fence(-44, 5.6, -44, 14, far);
    const shelter = (x, z, face) => {                        // 비바람 피하는 헛간: 세 면이 막히고 한 면이 트였다
      const yy = Math.max(L.g(x - 3.4, z - 1.8), L.g(x + 3.4, z - 1.8), L.g(x - 3.4, z + 1.8), L.g(x + 3.4, z + 1.8)), k = face === 's' ? -1 : 1;
      G.tex(T.wood); L.a(x, yy - 1.2, z + k * 1.8, 7, 3.3, 0.14, 0x7d6a52); L.a(x - 3.45, yy - 1.2, z, 0.14, 3.2, 3.6, 0x7d6a52); L.a(x + 3.45, yy - 1.2, z, 0.14, 3.2, 3.6, 0x86735a);
      for (const u of [-3.4, 0, 3.4]) L.a(x + u, yy - 1.2, z - k * 1.8, 0.16, 3.7, 0.16, C.DARKW);
      K.lean(L, x - 3.9, x + 3.9, z - 2.3, z + 2.3, yy + (k < 0 ? 2.1 : 2.55), yy + (k < 0 ? 2.55 : 2.1), 0x99583a); L.foot(x - 3.5, x + 3.5, z - 1.9, z + 1.9);
    };
    shelter(-49, -29, 's'); shelter(-40, 28, 'n'); L.loot(-47.6, -29.2); L.loot(-41.4, 27.8); L.trough(-45.6, -25.4, true); L.trough(-36, 24.2, true); L.bale(-51.4, 0, -29.6, true); L.bale(-38, 0, 28.8, true);
    for (const q of [[-36, -15.4, 'x', 0], [-43.6, -19.6, 'z', 0], [-53.4, -16, 'x', 1], [-34.4, -27, 'z', 0], [-56, -25, 'x', 0], [-33.6, 11.8, 'z', 0], [-39.4, 17.6, 'x', 1], [-50.6, 12.4, 'x', 0], [-54.8, 21.8, 'z', 0], [-48.4, 26.4, 'z', 0], [-31.4, 28.4, 'x', 0], [-66, 10, 'z', 0], [-68, -12, 'x', 0], [-24.8, 9.2, 'x', 0], [-12, 38.6, 'x', 0], [6, 36.4, 'z', 0], [-30, 40, 'z', 0]]) L.roll(q[0], q[1], q[2], q[3]);
    G.tex(T.wood); L.b(-49.6, 0, -13.4, 1.5, 0.75, 1.5, 0x6d7a80); G.tex(T.dirt); L.b(-49.6, 0.7, -13.4, 1.3, 0.3, 1.3, C.STRAW, false);
    L.plant('broad', -55.6, -13.2, 1.2); L.plant('broad', -40.6, -26.6, 1.05); L.plant('broad', -56.4, 16.6, 1.25); L.plant('broad', -36.4, 8.6, 1.0); L.plant('broad', -30.6, 21.4, 1.1);
    for (let i = 0; i < 9; i++) L.plant('pine', -21.5 + i * 4.1, -33.2 - (i % 2) * 1.3, 0.85 + r() * 0.25);                 // 북쪽 바람막이
    for (let i = 0; i < 6; i++) L.plant('pine', 31.6 + (i % 2) * 1.2, 13 + i * 3.6, 0.8 + r() * 0.25);
    G.tex(prev);
  });
  G.on('groundmask', (g, P, k) => {
    const X = G.poiById.ranch.x, Z = G.poiById.ranch.z;
    K.grass(g, P, k, X - 29, Z + 18, 9, 26, 0.7); K.grass(g, P, k, X - 24, Z - 27, 16, 12, 0.75); K.grass(g, P, k, X - 30, Z - 21, 8, 20, 0.7); K.grass(g, P, k, X - 10, Z + 35, 40, 7, 0.8); K.grass(g, P, k, X + 31.5, Z + 2, 6, 34, 0.7);
    K.paint(g, P, k, X - 9.7, Z + 21.9, 22, 14, 'rgb(60,0,0)', 1.5);                     // 승마장 모래
    for (const q of [[-45.6, -24], [-36, 23], [-49, -26.6], [-40, 25.6], [-31, -21], [-30, 20.6]]) K.paint(g, P, k, X + q[0], Z + q[1], 4.6, 3.6, 'rgb(120,0,0)', 1.4);       // 말이 밟아 드러난 흙
  });
  G.on('chart', (g, M, k) => {
    const X = G.poiById.ranch.x, Z = G.poiById.ranch.z;
    g.save(); g.strokeStyle = 'rgba(70,60,44,0.75)'; g.lineWidth = Math.max(0.7, 0.7 * k);
    for (const q of [[-60, -33, 31.4, 23.4], [-60, 5.6, 32.6, 26.4], [-22, 13.6, 24.6, 16.6]]) g.strokeRect(M(X + q[0]), M(Z + q[1]), q[2] * k, q[3] * k);
    g.restore();
  });

  /* ═════════ 유리 온실 ═════════
     세 갈래 길이 만나는 농장. 북서쪽에 온실 셋(세로), 남쪽에 온실 셋(가로, 하나는 무너졌다), 북동쪽에 2층 선별장과 짐 싣는 단, 보일러실과 높은 굴뚝(표지), 물탱크 */
  const FRAME = 0xeef2ec;
  /* 온실 한 동. o: x, z 가운데 / len 길이 / ax 참이면 x를 따라 눕는다 / white·broken 흰 칠과 깨진 유리의 비율 / gaps [칸 번호(부호가 면)] 옆으로 드나드는 틈 / rust 녹슨 뼈대 */
  function glasshouse(L, o) {
    const X = L.X + o.x, Z = L.Z + o.z, hw = 3.6, len = o.len, ax = !!o.ax, n = Math.round(len / 2.7), st = len / n, r = G.mulberry(o.seed), col = o.rust ? 0x8b6a55 : FRAME, h2 = len / 2;
    const p = (u, v, y) => (ax ? [X + u, y, Z + v] : [X + v, y, Z + u]), g = (u, v) => { const q = p(u, v, 0); return G.heightAt(q[0], q[2]); };
    let lo = 1e9, hi = -1e9;
    for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 0, 1]) { const q = g(a * h2, b * hw); lo = Math.min(lo, q); hi = Math.max(hi, q); }
    const Y = hi, E = Y + 2.5, R = E + 1.75, flat = hi - lo < 0.25;
    const bx = (u, v, y, lu, h, lv, c, s) => { const q = p(u, v, 0); G.box(q[0], y + h / 2, q[2], ax ? lu : lv, h, ax ? lv : lu, c, s); };
    /* 유리 한 칸: 멀쩡함 · 흰 칠 · 판자로 막음 · 깨져서 조각만 남음 · 텅 빔 */
    const pane = (al, f, c, y0, w, h) => {
      const q = r(), P = (u, y) => (al ? [u, y, f] : [f, y, u]), a = c - w / 2, b = c + w / 2;
      if (q < o.broken * 0.5) return;
      if (q < o.broken) { if (r() < 0.5) K.pane(al, f, c, y0, w, h * (0.16 + r() * 0.3)); else { const k = 0.2 + r() * 0.25; K.pane(al, f, r() < 0.5 ? a + (w * k) / 2 : b - (w * k) / 2, y0, w * k, h); } return; }
      if (q < o.broken + o.white) { G.tex(T.plaster); G.quad(P(a, y0), P(b, y0), P(b, y0 + h * 0.94), P(a, y0 + h * 0.94), 0xc9d2cb, true); return; }
      if (q < o.broken + o.white + 0.045) { G.tex(T.wood); for (let i = 0; i < 3; i++) { const yy = y0 + 0.1 + i * 0.5; if (al) G.box(c, yy + 0.18, f, w + 0.1, 0.36, 0.05, C.OLDW); else G.box(f, yy + 0.18, c, 0.05, 0.36, w + 0.1, C.OLDW); } return; }
      K.pane(al, f, c, y0, w, h);
    };
    for (const s of [-1, 1]) {
      let from = null;
      const kick = (a, b, top) => { G.tex(T.concrete); bx((a + b) / 2, s * hw, lo - 0.4, b - a, top - lo + 0.4, 0.18, 0xa9aba2); };
      for (let i = 0; i <= n; i++) {
        const a = -h2 + i * st, b = a + st, gap = i === n || o.gaps && o.gaps.indexOf(s * (i + 1)) >= 0, t = i < n ? Math.max(g(a, s * hw), g(b, s * hw)) + 0.6 : 0;
        if (flat) { if (gap) { if (from !== null) kick(from, a, Y + 0.6); from = null; } else if (from === null) from = a; } else if (!gap) kick(a, b, t);
        G.tex(T.plaster); bx(a, s * hw, lo - 0.2, 0.1, E - lo + 0.2, 0.1, col);
        if (i === n) break;
        if (!gap) { const q = p(a + st / 2, s * hw, 0); pane(ax, ax ? q[2] : q[0], ax ? q[0] : q[2], (flat ? Y + 0.6 : t) + 0.02, st - 0.1, E - (flat ? Y + 0.6 : t) - 0.08); }
        /* 지붕 유리 */
        const w = r(), A = p(a + 0.05, s * hw, E + 0.1), B = p(b - 0.05, s * hw, E + 0.1), D = p(b - 0.05, 0, R + 0.1), Q = p(a + 0.05, 0, R + 0.1);
        if (w > o.broken * 0.9) { if (w < o.broken + o.white) { G.tex(T.plaster); F(A, B, D, Q, [0, 1, 0], 0xc9d2cb); F(A, B, D, Q, [0, -1, 0], 0xf4f7f0); } else K.roofPane(A, B, D, Q); }
      }
      G.tex(T.plaster);
      for (let i = 0; i <= n; i++) if (!o.rust || r() < 0.75) K.beam(p(-h2 + i * st, s * hw, E), p(-h2 + i * st, 0, R), 0.07, 0.09, col, true);
      bx(0, s * hw, E - 0.06, len + 0.2, 0.13, 0.15, col); bx(0, s * hw * 0.5, E + 0.86, len, 0.06, 0.06, col, false);
    }
    G.tex(T.plaster); bx(0, 0, R, len + 0.2, 0.14, 0.2, col); for (const s of [-1, 1]) bx(0, s * (hw + 0.02), Y + 1.52, len, 0.05, 0.06, col, false);
    for (const e of [-1, 1]) {                               // 양 끝: 가운데가 문
      const u = e * h2, gd = g(u, 0), hv = (v) => E + 1.75 * (1 - v / hw);
      for (const s of [-1, 1]) {
        const t = Math.max(g(u, s * 1.1), g(u, s * hw)) + 0.6, q = p(u, s * 2.35, 0);
        G.tex(T.concrete); bx(u, s * 2.35, lo - 0.4, 0.18, t - lo + 0.4, 2.5, 0xa9aba2); G.tex(T.plaster); bx(u, s * 1.12, lo - 0.2, 0.1, hv(1.12) - lo + 0.2, 0.1, col);
        pane(!ax, ax ? q[0] : q[2], ax ? q[2] : q[0], t + 0.02, 2.36, E - t - 0.08);
      }
      G.tex(T.plaster); bx(u, 0, gd + 2.35, 0.1, 0.1, 2.3, col, false); bx(u, 0, E - 0.04, 0.08, 0.08, hw * 2, col, false);
      if (r() > o.broken) { if (r() < 0.5) { G.tex(T.plaster); G.quad(p(u, -hw, E), p(u, hw, E), p(u, 0, R), p(u, 0, R), 0xc9d2cb, true); } else K.glassQuad(p(u, -hw, E), p(u, hw, E), p(u, 0, R), p(u, 0, R)); }
    }
    G.footprints.push({ x0: X - (ax ? h2 : hw), x1: X + (ax ? h2 : hw), z0: Z - (ax ? hw : h2), z1: Z + (ax ? hw : h2) });
    const H = { Y: Y, E: E, R: R, p: p, g: g, bx: bx, r: r, len: len, h2: h2, n: n, st: st, ax: ax };
    /* 잎 그림판: 온실 좌표(u 길이 쪽, v 옆)에 세운다 */
    H.card = (kind, u, v, yy, w, h, yaw, tone) => { const q = p(u, v, 0); K.card(kind, q[0], yy, q[2], w, h, ax ? yaw : yaw + Math.PI / 2, tone); };
    H.clump = (kind, u, v, yy, w, h, yaw, tone) => { const q = p(u, v, 0); K.clump(kind, q[0], yy, q[2], w, h, yaw, tone); };
    H.loot = (u, v, t) => { const q = p(u, v, 0); G.lootSpots.push(t ? { x: q[0], z: q[2], t: t } : { x: q[0], z: q[2] }); };
    H.sign = (e, t) => { const q = p(e * (h2 + 0.09), 0, 0), d = ax ? (e < 0 ? 'w' : 'e') : e < 0 ? 'n' : 's'; K.sign(q[0], g(e * h2, 0) + 2.66, q[2], d, 1.9, 0.44, t, '#dfe5dd', '#23402c'); };
    /* 재배대 두 줄: 상판이 막고 밑으로는 총알이 지난다. top(자리) → 위에 올린 것 */
    H.tables = (top) => {
      const m = Math.floor((len - 1.6) / 5.1), s0 = -((m - 1) * 5.1) / 2;
      for (let i = 0; i < m; i++) for (const s of [-1, 1]) {
        const u = s0 + i * 5.1 + (s > 0 ? 0.5 : -0.4), v = s * 1.9, y = g(u, v);
        G.tex(T.plaster); bx(u, v, y + 0.74, 3.6, 0.1, 1.5, 0x8d9692); for (const k of [-1.55, 1.55]) bx(u + k, v, y, 0.08, 0.74, 1.3, 0x6d7672, false);
        for (const k of [-1.2, 0, 1.2]) top(u + k, v, y + 0.84);
      }
    };
    return H;
  }

  K.place('green', () => {
    const L = K.at(G.poiById.green), y = L.y, r = G.mulberry(92311), prev = G.tex(T.plaster), in0 = (fn) => { const p = G.indoor(true); fn(); G.indoor(p); };
    let H;

    /* 1동 모종: 재배대에 모판 */
    H = glasshouse(L, { x: -24.2, z: -16, len: 24, seed: 11, white: 0.1, broken: 0.2, gaps: [5, -4] });
    H.tables((u, v, yy) => in0(() => { G.tex(T.plaster); H.bx(u, v, yy, 1.08, 0.06, 1.3, 0x2c2f30, false); if (r() < 0.84) { const h = 0.2 + r() * 0.3, t = 0.8 + r() * 0.35; for (const k of [-0.45, -0.15, 0.15, 0.45]) H.card(1, u, v + k, yy + 0.05, 1.04, h * (0.85 + r() * 0.3), 0, t); for (const k of [-0.36, 0.1, 0.42]) H.card(1, u + k, v, yy + 0.05, 1.2, h, 1.57, t * 0.9); } }));
    H.loot(-9.2, 0.4); H.sign(1, '1동 모종'); H.sign(-1, '1동 모종');

    /* 2동 토마토: 키 큰 덩굴 세 줄(몸을 숨기지만 총알은 지난다) */
    H = glasshouse(L, { x: -14.6, z: -22, len: 26, seed: 12, white: 0.16, broken: 0.16, gaps: [3, -7] });
    for (const v of [-2.3, 0, 2.3]) for (let i = 0; i < H.n; i++) {
      if ((i + (v ? 1 : 0)) % 4 === 2 || !v && (i === 0 || i === H.n - 1)) continue;
      const u = -H.h2 + (i + 0.5) * H.st, yy = H.g(u, v);
      G.tex(T.concrete); H.bx(u, v, yy - 0.1, H.st - 0.06, 0.62, 0.5, 0x9aa09a); in0(() => { G.tex(T.grass); for (const k of [-0.13, 0.13]) H.card(0, u + (r() - 0.5) * 0.2, v + k, yy + 0.42, 2.5, 1.75 + r() * 0.25, (r() - 0.5) * 0.12, 0.85 + r() * 0.3); for (const k of [-0.95, -0.35, 0.3, 0.9]) H.card(0, u + k + (r() - 0.5) * 0.2, v, yy + 0.42, 0.95, 1.6 + r() * 0.4, 1.3 + r() * 0.6, 0.8 + r() * 0.3); });
    }
    H.loot(10.6, 1.2); H.sign(1, '2동 토마토');

    /* 3동 딸기: 허리 높이로 매단 물받이 넉 줄 */
    H = glasshouse(L, { x: -5, z: -20, len: 26, seed: 13, white: 0.2, broken: 0.2, gaps: [6, -3] });
    for (const v of [-2.7, -1.35, 1.35, 2.7]) for (const s of [-1, 1]) {
      const l = H.h2 - 2.2, u = s * (1.0 + l / 2), yy = H.g(u, v);
      G.tex(T.plaster); H.bx(u, v, yy + 0.98, l, 0.18, 0.28, 0xd5d9d2); G.tex(T.steel); for (const k of [-0.42, 0, 0.42]) H.bx(u + k * l, v, yy, 0.06, 1.0, 0.06, 0x7f8886, false);
      
      in0(() => { for (let k = 0.35; k < l; k += 0.66) if (r() < 0.9) { const t = 0.85 + r() * 0.3; H.card(2, u - l / 2 + k, v - 0.13, yy + 0.84, 0.82, 0.58, (r() - 0.5) * 0.3, t); H.card(2, u - l / 2 + k, v + 0.13, yy + 0.84, 0.82, 0.58, (r() - 0.5) * 0.3, t); H.card(2, u - l / 2 + k, v, yy + 0.9, 0.62, 0.52, 1.57, t * 0.85); } });
    }
    H.loot(-9.8, 0.2); H.sign(1, '3동 딸기');

    /* 4동 꽃: 흰 칠을 한 그늘 온실 */
    H = glasshouse(L, { x: 0.5, z: 20.6, len: 26, ax: true, seed: 14, white: 0.46, broken: 0.16, gaps: [-5, 7] });
        H.tables((u, v, yy) => { const c = 4 + ((r() * 3) | 0); in0(() => { G.tex(T.plaster); for (const a of [-0.28, 0.28]) for (const b of [-0.34, 0.34]) { H.bx(u + a, v + b, yy, 0.34, 0.2, 0.34, 0xa8623c, false); H.clump(c, u + a, v + b, yy + 0.14, 0.62, 0.52 + r() * 0.16, r() * 1.5, 0.85 + r() * 0.3); } }); });
    H.loot(8.6, -0.3); H.sign(-1, '4동 꽃'); H.sign(1, '4동 꽃');

    /* 5동 참외: 낮은 이랑과 수확 상자 */
    H = glasshouse(L, { x: -4, z: 30.4, len: 24, ax: true, seed: 15, white: 0.24, broken: 0.24, gaps: [3, -7] });
    for (const v of [-2.0, 2.0]) for (const s of [-1, 1]) {
      const u = s * 5.6, yy = H.g(u, v); G.tex(T.dirt); H.bx(u, v, yy - 0.1, 9.4, 0.38, 1.6, 0x4f3a28);
      for (let k = 0; k < 6; k++) { in0(() => { for (const b of [-0.6, 0, 0.6]) H.card(3, u + (k - 2.5) * 1.5 + (r() - 0.5) * 0.4, v + b, yy + 0.2, 1.7, 0.62, (r() - 0.5) * 0.5, 0.85 + r() * 0.3); H.card(3, u + (k - 2.2) * 1.5, v, yy + 0.2, 1.5, 0.6, 1.3 + r() * 0.5, 0.85); }); }
    }
    { const q = (u, v, m, c) => { const w = H.p(u, v, 0); L.pallet(w[0] - L.X, w[2] - L.Z, m, c); }; q(-0.6, -2.4, 3, 0xd9b23a); q(0.4, 1.9, 2, 0xd9b23a); q(9.9, 0.9, 3, 0); q(-10.2, -1.0, 2, 0xd9b23a); }
    H.loot(-7.8, 0.1); H.sign(-1, '5동 참외'); H.sign(1, '5동 참외');

    /* 6동: 무너진 온실. 뼈대가 주저앉고 가운데서 나무가 자란다 */
    H = glasshouse(L, { x: 20.4, z: 30.2, len: 17, ax: true, seed: 16, white: 0.05, broken: 0.72, gaps: [2, -4, 5], rust: true });
    G.tex(T.plaster); K.beam(H.p(-3.2, -2.9, H.g(-3, -3)), H.p(-3.2, 0.6, H.R - 0.4), 0.09, 0.1, 0x8b6a55, true); K.beam(H.p(-1.0, 3.2, H.g(-1, 3) + 0.1), H.p(-1.0, -0.6, H.g(-1, 0) + 1.9), 0.09, 0.1, 0x8b6a55, true); K.beam(H.p(0.6, -1.4, H.g(1, -1) + 0.05), H.p(5.4, -1.4, H.g(5, -1) + 1.3), 0.09, 0.1, 0x8b6a55, true);
    H.bx(4.8, 1.7, H.g(5, 2) - 0.1, 0.12, 1.45, 2.2, 0x7f6a5c); H.bx(-5.6, -1.4, H.g(-5, -1) - 0.1, 2.4, 1.2, 0.12, 0x7f6a5c);                 // 넘어져 선 재배대
    G.tex(T.dirt); for (const q of [[-4.2, 1.9, 2.6, 1.9], [2.6, -2.3, 3.0, 1.5], [6.6, -0.2, 1.8, 2.2]]) { H.bx(q[0], q[1], H.g(q[0], q[1]) - 0.2, q[2], 0.45, q[3], 0x6d6a66); H.bx(q[0] + 0.2, q[1], H.g(q[0], q[1]) + 0.2, q[2] * 0.6, 0.2, q[3] * 0.6, 0x7a7772, false); }       // 쏟아진 재
    { const w = H.p(0.8, 0.9, 0); G.plant('dead', w[0], w[2], 0.8); G.plant('broad', H.p(-7, 5.4, 0)[0], H.p(-7, 5.4, 0)[2], 0.9); }
    H.loot(7.2, 2.4, 2); H.sign(-1, '6동 들어가지 마시오');

    /* ── 선별장: 2층, 앞에 짐 싣는 단과 차양 ── */
    const n0 = G.rooms.length, B = G.bld({ x: L.X + 23, z: L.Z - 8.5, w: 17, d: 12, n: 2, h: 3.6, y: y + 0.58, use: ['store', 'office'], stair: 'ne', split: false, wall: 0xb7c0bd, base: 0x8f9a98, tex: T.ribbed, trim: 0x2f5560, roofC: 0x7a7e78, floor: 0x8b877c, win: { w: 1.7, h: 1.3, sill: 1.1, gap: 3.3 }, doors: [{ s: 's', c: -4.2, w: 3.2, h: 2.7 }, { s: 's', c: 3.8, w: 3.2, h: 2.7 }, { s: 'w', c: 2.4, w: 1.4 }, { s: 'e', c: 2.6, w: 1.4 }] });
    for (let i = G.rooms.length - 1; i >= n0; i--) if (G.rooms[i].f === 0) G.rooms.splice(i, 1);
    const fy = B.y + 0.06;
    G.plat(L.X + 23, L.Z - 1.25, 17, 2.5, B.y + 0.02, 0x9a978e); G.steps(L.X + 13.1, L.Z - 1.25, 'e', y, B.y + 0.02, 2.2); G.steps(L.X + 32.9, L.Z - 1.25, 'w', y, B.y + 0.02, 2.2);
    G.tex(T.plaster); for (let i = 0; i < 9; i++) L.a(15.2 + i * 1.95, B.y - 0.38, 0.06, 0.55, 0.34, 0.14, i % 2 ? 0x1f1f20 : 0xc9a640, false);
    G.tex(T.plaster); for (const x of [14.8, 20.3, 25.7, 31.2]) L.a(x, y - 0.3, 0.55, 0.16, 4.3, 0.16, 0x2f5560);
    K.lean(L, 14.2, 31.8, -2.55, 1.0, B.y + 3.35, B.y + 3.0, 0x3f6072, false, 0x9fb0b4);
    L.sign(23, B.y + 4.35, -2.42, 's', 5.2, 0.95, '유리 온실 선별장', '#2f5560', '#eef0e6'); L.sign(20.9, B.y + 1.7, -2.44, 's', 0.9, 0.7, '지게차\n조심', '#d8c24a', '#24221c');
    in0(() => {                                              // 고르는 줄: 굴림대와 상자
      G.tex(T.steel); L.a(22, fy + 0.72, -7.2, 10.4, 0.12, 0.9, 0x7f8886); L.a(22, fy + 0.84, -6.72, 10.4, 0.1, 0.06, 0x2f5560, false); L.a(22, fy + 0.84, -7.68, 10.4, 0.1, 0.06, 0x2f5560, false);
      for (const x of [17.4, 20.4, 23.6, 26.6]) L.a(x, fy, -7.2, 0.1, 0.72, 0.8, 0x5d6669, false);
      for (let i = 0; i < 16; i++) L.a(17.2 + i * 0.64, fy + 0.84, -7.2, 0.07, 0.04, 0.86, 0xb9c0bd, false);
      G.tex(T.wood); for (const q of [[17.9, 0xc8452b], [19.6, 0xd9b23a], [21.8, 0x5a8a3c], [24.7, 0xc8452b], [26.2, 0xd9b23a]]) { L.a(q[0], fy + 0.88, -7.2, 0.62, 0.26, 0.46, 0xa8834f, false); L.a(q[0], fy + 1.1, -7.2, 0.54, 0.09, 0.38, q[1], false); }
      G.tex(T.steel); L.a(29.3, fy, -7.2, 1.2, 1.0, 1.2, 0x8f9a9c); L.a(29.3, fy + 1.0, -7.2, 0.5, 0.45, 0.1, 0x20262a, false);                                           // 저울
    });
    L.solid(16.8, 27.2, fy + 0.7, fy + 0.86, -7.65, -6.75);
    const pal = (x, z, m, c) => { G.tex(T.wood); L.a(x, fy, z, 1.2, 0.13 + 0.34 * m, 1.05, 0xa8834f); for (let i = 1; i <= m; i++) L.a(x, fy + 0.1 + (i - 1) * 0.34, z, 1.24, 0.05, 1.09, C.DARKW, false); if (c) { G.tex(T.grass); L.a(x, fy + 0.13 + 0.34 * m, z, 1.04, 0.09, 0.9, c, false); } };
    pal(15.7, -13.4, 4, 0); pal(17.1, -13.3, 3, 0x5a8a3c); pal(15.7, -11.9, 2, 0xd9742b); pal(20.6, -10.6, 3, 0xc8452b); pal(24.2, -10.4, 2, 0xd9b23a); pal(23.0, -4.0, 3, 0x5a8a3c); pal(29.9, -3.9, 3, 0); pal(15.7, -3.9, 2, 0xc8452b);
    L.loot(30.2, -11.6, 0, B.top);

    /* ── 보일러실과 굴뚝 ── */
    const Q = K.hall(L, { x: 20, z: -25.6, w: 9, d: 8, h: 4.4, rh: 1.9, ax: true, wall: 0x8e5b45, tex: T.concrete, base: 0.8, baseC: 0x6d6a63, trim: 0xb9b4a6, roofC: 0x4f5a60, floor: 0x6d6a63, open: { s: [{ c: -1.6, w: 3.0, y0: 0, y1: 2.9, door: 1 }], e: [{ c: 2.2, w: 1.3, y0: 0, y1: 2.2, door: 1 }], w: [{ c: 0, w: 1.6, y0: 2.0, y1: 3.2 }], n: [{ c: -2.2, w: 1.4, y0: 1.3, y1: 2.5 }, { c: 2.2, w: 1.4, y0: 1.3, y1: 2.5 }] } }), qy = Q.y + 0.06;
    G.tex(T.steel); K.drumH(L.X + 21.4, qy + 1.45, L.Z - 27.0, 1.15, 4.2, 'x', 14, 0x3f5a64, 0x2c3f47); L.solid(19.3, 23.5, qy + 0.35, qy + 2.6, -28.0, -26.0);
    for (const x of [20.1, 22.7]) L.a(x, qy, -27.0, 0.4, 0.5, 1.7, 0x5d6669); for (const x of [19.9, 21.4, 22.9]) K.drumH(L.X + x, qy + 1.45, L.Z - 27.0, 1.19, 0.12, 'x', 14, 0xb08a2e, 0xb08a2e);
    in0(() => { G.tex(T.steel); L.a(19.24, qy + 0.95, -27.0, 0.08, 0.8, 0.8, 0x22282b, false); L.a(19.2, qy + 2.0, -26.6, 0.08, 0.26, 0.26, 0xe9e6dc, false); L.a(22.2, qy + 2.55, -27.0, 0.3, 1.5, 0.3, 0x7f8886, false); L.a(22.2, qy + 3.9, -26.4, 0.24, 0.24, 1.4, 0x7f8886, false); });
    G.tex(T.plaster); for (const q of [[16.4, -28.8, 0], [16.4, -28.1, 0], [16.4, -28.5, 1], [17.2, -28.8, 0], [17.2, -28.7, 1]]) { K.sack(L.X + q[0], qy + q[2] * 0.28, L.Z + q[1], true, 1); L.solid(q[0] - 0.36, q[0] + 0.36, qy + q[2] * 0.28, qy + q[2] * 0.28 + 0.3, q[1] - 0.3, q[1] + 0.3); }       // 목재 연료 자루
    L.barrel(16.3, -22.6, 0x8a4a2a); L.loot(17.6, -26.4, 2); L.loot(22.6, -24.0);
    L.sign(18.4, Q.y + 3.5, -21.48, 's', 1.9, 0.5, '보일러실', '#b9b4a6', '#3a2a20');
    const cx = 27.6, cz = -26.6, cg = L.g(cx, cz) - 0.6;
    G.tex(T.concrete); L.a(cx, cg, cz, 3.2, 1.5 + y - cg - 0.4, 3.2, 0x77736a); L.cyl(cx, y + 1.1, cz, 1.2, 0.82, 18.4, 12, 0x99614a); K.round(L.X + cx, L.Z + cz, 1.12, y + 1, y + 19.5);
    for (const h of [5.2, 10.4]) L.cyl(cx, y + 1.1 + h, cz, 1.25 - h * 0.0207, 1.24 - h * 0.0207, 0.22, 12, 0x5d6669);
    G.tex(T.plaster); L.cyl(cx, y + 15.0, cz, 0.955, 0.915, 1.5, 12, 0xdedace); L.cyl(cx, y + 18.0, cz, 0.89, 0.86, 1.5, 12, 0xdedace); G.tex(T.concrete); L.cyl(cx, y + 19.4, cz, 1.02, 1.02, 0.4, 12, 0x4a4642);
    G.tex(T.plaster); for (const s of [-0.2, 0.2]) L.a(cx + s, y + 1.6, cz + 1.2, 0.05, 17.4, 0.05, 0x4a4f52, false); for (let h = 1.8; h < 18.6; h += 1.2) L.a(cx, y + h, cz + 1.2, 0.4, 0.05, 0.05, 0x4a4f52, false);
    L.a(25.4, y + 4.9, -26.6, 2.6, 0.7, 0.7, 0x7f8886, false);                                          // 연도
    /* 보일러에서 온실로 길을 건너가는 온수관(4.6 m 위) */
    G.tex(T.plaster); for (const s of [0, 0.42]) L.a(7.0, y + 4.72 + s * 0.4, -23.6 + s, 17.0, 0.24, 0.24, s ? 0xa35a34 : 0xb9c0bd, false);
    for (const x of [14.7, 4.6, 0.4]) { L.b(x, -0.2, -23.4, 0.18, 4.85, 0.18, 0x5d6669); L.a(x, y + 4.55, -23.4, 0.14, 0.14, 1.1, 0x5d6669, false); }
    L.sign(9.4, y + 4.3, -23.1, 's', 2.4, 0.4, '높이 4.5 m', '#d8c24a', '#24221c'); L.sign(9.4, y + 4.3, -23.9, 'n', 2.4, 0.4, '높이 4.5 m', '#d8c24a', '#24221c');

    /* ── 물탱크 셋과 급수관 ── */
    const tank = (x, z, R, h, c, up) => { const g = L.g(x, z), b = Math.max(g, y - 0.4) + (up || 0); G.tex(T.concrete); if (!up) { L.cyl(x, g - 0.5, z, R + 0.2, R + 0.2, b - g + 0.66, 12, 0x8d8a80); K.round(L.X + x, L.Z + z, R + 0.2, g - 0.5, b + 0.16); } G.tex(T.steel); L.cyl(x, b + 0.15, z, R, R, h, 14, c); L.cyl(x, b + 0.15 + h, z, R + 0.05, 0.2, R * 0.28, 14, 0x7f8886); K.round(L.X + x, L.Z + z, R, b + 0.15, b + h + 0.35); L.cyl(x, b + h * 0.62, z, R + 0.03, R + 0.03, 0.3, 14, 0xd5d9d2); };
    tank(31.2, -20.4, 2.1, 3.2, 0x3f6072); tank(35.6, -16.6, 1.8, 2.7, 0x3f6072); tank(-14.6, -40.4, 1.5, 2.0, 0x4f7a86, 4.6);
    { const g = L.g(-14.6, -40.4); G.tex(T.plaster); for (const a of [-1.1, 1.1]) for (const b of [-1.1, 1.1]) L.a(-14.6 + a, g - 0.3, -40.4 + b, 0.16, 4.9, 0.16, 0x5d6669); L.a(-14.6, g + 4.5, -40.4, 2.9, 0.2, 2.9, 0x5d6669); for (const s of [-1.1, 1.1]) { K.beam([L.X - 15.7, g + 0.4, L.Z - 40.4 + s], [L.X - 13.5, g + 4.3, L.Z - 40.4 + s], 0.06, 0.08, 0x5d6669); K.beam([L.X - 14.6 + s, g + 0.4, L.Z - 39.3], [L.X - 14.6 + s, g + 4.3, L.Z - 41.5], 0.06, 0.08, 0x5d6669); }
      L.sign(-14.6, g + 5.9, -38.88, 's', 2.2, 0.7, '유리 온실', '#d5d9d2', '#2c4c5c'); L.a(-13.4, g, -37.8, 0.12, 5.0, 0.12, 0x4f7a86, false); }
    G.tex(T.plaster);
    const pipe = (x, z, l, al, h) => { L.b(x, h || 0.12, z, al ? l : 0.13, 0.13, al ? 0.13 : l, 0x4f7a86, false); };
    pipe(-9.8, -22, 25, false); pipe(-19.4, -20, 26, false); pipe(-14.4, -36.2, 13.6, true, 0.3); pipe(3.6, 25.4, 26, true); for (const q of [[-9.8, -10], [-9.8, -30], [-19.4, -12], [-19.4, -30], [-6, 25.4], [9, 25.4]]) { L.b(q[0], 0.1, q[1], 0.2, 0.5, 0.2, 0x3a5a66, false); L.b(q[0], 0.6, q[1], 0.42, 0.05, 0.42, 0xb08a2e, false); }

    /* ── 관리동(2층): 서쪽 오솔길 어귀 ── */
    const A = G.bld({ x: L.X - 21.6, z: L.Z + 3.4, w: 8, d: 6.4, n: 2, h: 2.9, roof: 'gable', use: ['office', 'home'], doors: [{ s: 's', c: 1.4 }, { s: 'e', c: 0.6, w: 1.2 }], stair: 'nw', wall: 0xd2cdb8, base: 0x9c8f78, trim: 0x2f5560, roofC: 0x3f6072 });
    L.sign(-18.6, A.y + 2.75, 6.72, 's', 1.4, 0.34, '관리실', '#2f5560', '#eef0e6'); L.sign(-22.4, A.y + 1.55, 6.72, 's', 1.0, 0.86, '재가 지붕에\n쌓이면 바로\n털어 낼 것', '#e6dcc0', '#7a2a1c');
    G.tex(T.wood); L.b(-24.6, 0, 7.2, 1.7, 0.45, 0.5, C.WOOD); L.plant('camellia', -16.6, 1.8, 0.9); L.plant('flower', -25.2, 8.2, 1); L.plant('flower', -17.0, 6.6, 1);

    /* ── 마당: 상자 더미, 지게차, 짐차, 냉장 컨테이너 ── */
    L.truck(18.8, 2.75, 's', 0x3f6b86, (b, q) => { G.tex(T.wood); q(-1.7, 0.76, -0.4, 1.0, 0.7, 0.95, 0xa8834f); q(-0.5, 0.76, 0.35, 1.0, 0.42, 1.0, 0xa8834f); G.tex(T.grass); q(-0.5, 1.18, 0.35, 0.86, 0.08, 0.86, 0x5a8a3c, false); });
    { const x = 26.4, z = 2.6; G.tex(T.plaster); L.b(x, 0.3, z, 1.1, 0.75, 1.9, 0xb08a2e); L.b(x, 1.05, z - 0.65, 1.0, 0.35, 0.55, 0x2a2e30, false); G.tex(T.steel); for (const s of [-0.48, 0.48]) { L.b(x + s, 0.1, z + 1.12, 0.1, 2.3, 0.12, 0x3a3f42, false); L.b(x + s * 0.7, 0.12, z + 1.7, 0.12, 0.06, 1.1, 0x3a3f42, false); for (const u of [-0.62, 0.62]) K.drumH(L.X + x + s * 1.15, L.g(x, z) + 0.28, L.Z + z + u, 0.28, 0.2, 'x', 8, 0x1c1c1e, 0x5d6669); } for (const s of [-0.45, 0.45]) for (const u of [-0.75, 0.6]) L.b(x + s, 1.05, z + u, 0.06, 1.0, 0.06, 0x3a3f42, false); L.b(x, 2.02, z - 0.08, 1.0, 0.06, 1.5, 0x3a3f42, false); }
    G.container(L.X + 30.6, L.Z + 5.0, true); L.pallet(26.4, 4.8, 2, 0xd9742b);
    [[-13.2, -4.6, 3, 0xc8452b], [-11.8, -4.4, 2, 0], [-13.0, -3.2, 4, 0], [-8.4, 0.6, 3, 0x5a8a3c], [-7.0, 0.9, 1, 0xd9b23a], [-13.2, 13.2, 2, 0], [12.4, -5.8, 3, 0xd9b23a], [12.6, -7.2, 4, 0], [11.4, -14.8, 2, 0x5a8a3c], [15.6, 17.0, 3, 0], [15.8, 21.6, 2, 0xd9b23a], [9.6, 26.8, 3, 0xd9b23a], [-15.6, 23.6, 4, 0], [-28.6, -30.6, 2, 0], [26.6, -18.6, 3, 0], [-9.8, -36.4, 3, 0], [2.0, -35.4, 2, 0]].forEach((q) => L.pallet(q[0], q[1], q[2], q[3]));
    L.loot(-10.4, -3.0); L.loot(-9.4, 26.2); L.loot(13.2, -16.0);
    G.tex(T.concrete);                                       // 퇴비 칸 셋
    for (const z of [18.2, 21.4, 24.6, 27.8]) L.b(-20.6, -0.4, z, 3.0, 1.7, 0.2, 0x8d8f86); L.b(-22.1, -0.4, 23, 0.2, 1.7, 9.8, 0x8d8f86); G.tex(T.dirt); L.b(-21, -0.4, 19.8, 1.9, 1.3, 2.6, 0x4a3a28); L.b(-21, -0.4, 23.0, 1.9, 0.9, 2.6, 0x5a4a34); L.b(-21.2, -0.4, 26.2, 1.4, 1.5, 2.4, 0x3f3226); L.foot(-22.4, -19, 18, 28);
    /* 남서쪽 노지 밭: 이랑, 물뿌리개 줄 */
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) L.plant('crop', -42 + i * 2.1, 30.5 + j * 2.4, 0.9 + r() * 0.3);
    G.tex(T.steel); for (const x of [-40, -34, -28]) { L.b(x, 0, 35.2, 0.07, 1.5, 0.07, 0x7f8886, false); L.b(x, 1.5, 35.2, 0.5, 0.05, 0.05, 0x7f8886, false); } pipe(-34, 35.2, 18, true, 0.1); L.pallet(-24.4, 30.6, 2, 0x5a8a3c); L.pallet(-24.2, 38.2, 3, 0); G.stone(L.X - 44.5, L.Z + 42.2, 22, true, 0, 1.0); G.stone(L.X - 23, L.Z + 29.6, 12.6, false, 0, 1.0);
    G.stone(L.X - 32, L.Z - 32, 26, false, 0, 1.05); G.stone(L.X - 34, L.Z + 2, 10, false, 0, 1.05);
    /* 바람막이와 나무 */
    for (let i = 0; i < 8; i++) L.plant('pine', -27 + i * 3.7, -43.6 + (i % 2) * 1.2, 0.8 + r() * 0.25);
    for (let i = 0; i < 5; i++) L.plant('broad', 33 + (i % 2) * 2, 31 - i * 0.2 + i * 5 * (i % 2 ? 0.4 : 0.9), 0.9 + r() * 0.2);
    L.plant('broad', 35.4, 1.6, 1.0); L.plant('broad', 33.8, -7.6, 0.9); L.plant('broad', -30.2, 14.6, 1.1); for (let i = 0; i < 9; i++) L.plant('hedge', 35.4, -5 - i * 1.15 + 1, 1);
    L.sign(-5.6, y + 1.75, 6.2, 'e', 2.2, 0.6, '유리 온실 · 모종 팝니다', '#e9e2cf', '#23402c'); G.tex(T.wood); for (const z of [5.3, 7.1]) L.b(-5.68, 0, z, 0.1, 2.1, 0.1, C.DARKW, false);
    L.car(10, -0.8, 0); L.car(36, 14, Math.PI / 2); L.car(8.4, -38.4, 0);
    G.tex(prev);
  });
  G.on('groundmask', (g, P, k) => {
    const X = G.poiById.green.x, Z = G.poiById.green.z, B = (x, z, w, d, c, s) => K.paint(g, P, k, X + x, Z + z, w, d, c, s);
    K.grass(g, P, k, X - 31, Z - 14, 5, 40, 0.8); K.grass(g, P, k, X - 13, Z + 39, 34, 7, 0.8); K.grass(g, P, k, X + 34, Z - 6, 5, 26, 0.7); K.grass(g, P, k, X - 14, Z - 39.5, 30, 5, 0.8);
    B(22.5, 3.4, 20, 6.6, 'rgb(0,170,0)', 1.0); B(20, -19.6, 10, 4, 'rgb(0,130,0)', 1.2);                    // 선별장 앞 자갈 마당
    B(-33.6, 35.4, 19, 12.4, 'rgb(110,0,78)', 1.0);
  });
  G.on('chart', (g, M, k) => {
    const X = G.poiById.green.x, Z = G.poiById.green.z;
    g.save(); g.fillStyle = 'rgba(214,232,236,0.75)';                                                            // 온실은 밝은 유리빛으로
    for (const q of [[-24.2, -16, 7.2, 24], [-14.6, -22, 7.2, 26], [-5, -20, 7.2, 26], [0.5, 20.6, 26, 7.2], [-4, 30.4, 24, 7.2], [20.4, 30.2, 17, 7.2]]) g.fillRect(M(X + q[0] - q[2] / 2), M(Z + q[1] - q[3] / 2), q[2] * k, q[3] * k);
    g.restore();
  });
})();
