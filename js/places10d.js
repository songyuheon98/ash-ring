/* 잿빛 고리 · places10d — 물숨 포구와 서쪽 소금밭.
   물숨 포구: 물질하는 사람들의 작은 마을. 현무암 집과 낮은 돌담, 몸을 녹이는 불턱, 돌등대, 해초 말리는 덕, 그물과 부표, 뭍에 올린 배, 작은 선창.
   서쪽 소금밭: 하늘이 비치는 얕은 소금판과 흙둑, 하얀 소금 더미, 긴 나무 소금 창고, 바람개비 양수기, 소금 수레 선로, 온 밭이 내려다보이는 큰 창고 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, C = G.C10, sh = C.shade;
  const BASALT = 0xa9a297, BASALT2 = 0xbdb5a6, THATCH = 0x8a7446;

  /* 둥근 돌담: 가운데, 반지름, 두께, 높이, 토막 수, 비울 토막들 */
  function ringWall(K, cx, cz, R, t, h, n, gaps, c) {
    K.tx(T.stone, () => {
      for (let i = 0; i < n; i++) {
        if (gaps.indexOf(i) >= 0) continue;
        const a = (i / n) * 6.28319, b = ((i + 1) / n) * 6.28319, m = (a + b) / 2, hh = h * (0.9 + 0.2 * Math.abs(Math.sin(i * 2.7))), g = K.h(cx + Math.cos(m) * R, cz + Math.sin(m) * R) - 0.3, p = (q, r, y) => [cx + Math.cos(q) * r, y, cz + Math.sin(q) * r], y1 = g + 0.3 + hh, col = sh(c, 0.88 + 0.24 * Math.abs(Math.sin(i * 5.1)));
        K.quad(p(b, R + t, g), p(a, R + t, g), p(a, R + t * 0.9, y1), p(b, R + t * 0.9, y1), col); K.quad(p(a, R, g), p(b, R, g), p(b, R, y1), p(a, R, y1), sh(col, 0.85)); K.quad(p(b, R, y1), p(b, R + t * 0.9, y1), p(a, R + t * 0.9, y1), p(a, R, y1), sh(col, 1.15));
        if (gaps.indexOf((i + 1) % n) >= 0) K.quad(p(b, R, g), p(b, R + t, g), p(b, R + t, y1), p(b, R, y1), col, true); if (gaps.indexOf((i + n - 1) % n) >= 0) K.quad(p(a, R + t, g), p(a, R, g), p(a, R, y1), p(a, R + t, y1), col, true);
        const s = Math.max(t * 0.6, (R * 3.14) / n), x = cx + Math.cos(m) * (R + t / 2), z = cz + Math.sin(m) * (R + t / 2); K.solid(x - s, x + s, g, y1, z - s, z + s);
      }
    });
  }
  const jar = (K, x, z, s, c) => { const g = K.fl(x, z), k = s || 1; c = c || 0x4a2f22; K.tx(T.plaster, () => { K.cyl(x, g, z, 0.24 * k, 0.4 * k, 0.42 * k, 6, c); K.cyl(x, g + 0.42 * k, z, 0.42 * k, 0.24 * k, 0.36 * k, 6, sh(c, 1.08)); }); };

  /* ════ 물숨 포구 ════ */
  G.on('chart', (g, M, k) => { const P = G.poiById.dive; g.fillStyle = '#b9b5a8'; g.fillRect(M(P.x - 53), M(P.z + 2.5), 28.5 * k, 3 * k); g.fillRect(M(P.x - 53), M(P.z + 5.5), 5 * k, 6.5 * k); });
  G.place(function () {
    const P = G.poiById.dive, K = G.tools10(P, 'dive'), Y = P.y, prev = G.tex(T.plaster), r = G.mulberry(30303), tx = K.tx, B = K.box;

    /* ── 집 ── 현무암 벽에 낮은 지붕. 초가에는 바람에 날리지 말라고 줄을 얽는다 */
    function home(x, z, w, d, door, kind, o) {
      const rh = kind === 'thatch' ? 1.75 : 1.35, RC = { thatch: THATCH, blue: 0x3a6684, rust: 0x8a4c30, slate: 0x4b5254 }[kind];
      const b = K.bld(Object.assign({ x: x, z: z, w: w, d: d, n: 1, h: 2.65, wall: r() < 0.5 ? BASALT : BASALT2, trim: 0x8a8272, floor: 0x7a6242, tex: T.stone, roof: 'gable', rh: rh, roofC: RC, stair: false, use: 'home', loot: 1, doors: door, win: { w: 1.1, h: 0.95, sill: 0.95, gap: 3.4 }, extras: kind !== 'thatch', chimney: false }, o || {}));
      if (kind !== 'thatch') return b;
      const ax = w >= d, e = b.top + 0.09, hu = (ax ? w : d) / 2 + 0.52, hv = (ax ? d : w) / 2 + 0.52, p = (u, v, up) => (ax ? [x + u, e + up, z + v] : [x + v, e + up, z + u]);
      tx(T.wood, () => {
        for (let i = 0; i <= 5; i++) { const u = -hu + 0.25 + ((hu * 2 - 0.5) * i) / 5; for (const s of [-1, 1]) K.beam(p(u, s * hv, 0), p(u, 0, rh), 0.055, 0x5f4d2c); }
        for (const s of [-1, 1]) for (const k of [0.12, 0.5]) K.beam(p(-hu, s * hv * (1 - k), rh * k), p(hu, s * hv * (1 - k), rh * k), 0.055, 0x5f4d2c);
        const q = p(0, 0, rh + 0.02); B(q[0], q[1], q[2], ax ? hu * 2 : 0.7, 0.18, ax ? 0.7 : hu * 2, 0x7a6238, false);
      });
      tx(T.stone, () => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = p(-hu + 0.5 + i * ((hu * 2 - 1) / 3), s * (hv + 0.02), -0.34); B(q[0], q[1], q[2], 0.2, 0.22, 0.2, 0x6f6a64, false); } });
      return b;
    }
    home(11.8, 5.6, 9, 6.6, [{ s: 'w', c: 0.6, w: 1.3 }, { s: 's', c: 2.2, w: 1.2 }], 'thatch'); home(13.2, -8.6, 8, 7, [{ s: 'w', c: 1.2, w: 1.3 }, { s: 'n', c: -1.6, w: 1.2 }], 'blue'); home(-8.4, -15.2, 9, 6.4, [{ s: 's', c: 1.4, w: 1.3 }, { s: 'e', c: -0.8, w: 1.2 }], 'thatch');
    home(-12, 21, 8.4, 6.8, [{ s: 'n', c: 1.4, w: 1.3 }, { s: 'e', c: 1.6, w: 1.2 }], 'rust'); home(8, 17.4, 8, 6.4, [{ s: 'w', c: 0, w: 1.3 }, { s: 'n', c: 2.2, w: 1.2 }], 'slate');
    home(-8.6, 6.8, 6.4, 5, [{ s: 'e', c: 0, w: 1.4 }, { s: 'w', c: 1.2, w: 1.2 }], 'blue', { use: 'boat', rh: 1.1, tex: T.plaster, base: 0xd3cfc0, wall: 0xd3cfc0, trim: 0x2f5a78 });
    K.fine(() => tx(T.plaster, () => { for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const x = -11.6 + i * 0.75, y = K.h(-8.6, 6.8) + 0.62, z = 6.8 + s * 2.53, a = i % 2 ? 0.16 : 0; K.face([-8.6, y, 6.8], [x, y + a, z], [x + 0.75, y + 0.16 - a, z], [x + 0.75, y + 0.36 - a, z], [x, y + 0.2 + a, z], 0x2f6a8a); } })); K.board(-8.6, K.h(-8.6, 6.8) + 2.3, 4.22, 'n', 2.4, 0.5, '물질 탈의장', { bg: '#2f5a78' });
    /* 어촌계(두 층): 아래는 작업장, 위는 회의방, 옥상은 망보는 자리 */
    const H = K.bld({ x: -1, z: -24.4, w: 11, d: 7.6, n: 2, h: 2.9, wall: 0xc3c2b4, base: BASALT2, trim: 0x2f5a78, floor: 0x75695a, use: ['work', 'office'], doors: [{ s: 's', c: 1.6, w: 1.8 }, { s: 'e', c: 0.6, w: 1.2 }], stair: 'nw', loot: 1, tier: 1, roofC: 0x6a6f6c, win: { w: 1.6, h: 1.2, gap: 3.4 } });
    K.board(0.6, H.y + 2.9, -20.46, 's', 4.2, 0.62, '물숨 어촌계', { bg: '#22455c' }); K.board(1.8, H.y + 5.1, -20.5, 's', 3.6, 0.55, '물때를 먼저 본다', { bg: '#dcd7c4', fg: '#22384a' });
    tx(T.plaster, () => { const y = H.top; K.cyl(3.2, y, -26.6, 0.07, 0.05, 4.4, 6, 0xb9bab2); B(3.2, y + 4.2, -26.6, 1.2, 0.06, 0.06, 0xb9bab2, false); K.quad([3.2, y + 3.3, -26.6], [5.2, y + 3.1, -26.3], [5.2, y + 4.0, -26.3], [3.2, y + 4.1, -26.6], 0xc9922a, true); });

    /* ── 돌등대 ── 세 단으로 쌓은 돌대 위의 등. 밟고 오른다 */
    tx(T.stone, () => { const x = -22.6, z = -3.4, g = 1.2; B(x, g + 0.7, z, 5.2, 2.4, 5.2, BASALT); B(x, 3.4, z, 3.7, 1.6, 3.7, BASALT2); B(x, 4.75, z, 2.5, 1.5, 2.5, BASALT); for (const a of [-1, 1]) for (const b of [-1, 1]) B(x + a * 0.55, 6.1, z + b * 0.55, 0.24, 1.2, 0.24, BASALT2); B(x, 6.78, z, 1.7, 0.2, 1.7, 0x6e6a63); K.cyl(x, 6.88, z, 0.9, 0.1, 0.5, 4, 0x6e6a63, 0.785); });
    K.deck(-25.2, -20, -6, -0.8, 3.1); K.steps(-18, -3.4, 'w', 1.7, 3.1, 1.6, BASALT2); K.foot(-25.2, -20, -6, -0.8); tx(T.plaster, () => { K.cyl(-22.6, 5.5, -3.4, 0.24, 0.24, 0.6, 7, 0xe9dfae); }); K.loot(-24.82, -3.4, 3.1, 2);
    tx(T.stone, () => B(-20.5, 3.27, -3.4, 0.6, 0.38, 1.3, BASALT2));

    /* ── 불턱 ── 둥근 돌담 안에서 불을 쬔다 */
    ringWall(K, -14, -5.2, 2.9, 0.6, 1.45, 14, [0, 6], BASALT);
    tx(T.stone, () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; B(-14 + Math.cos(a) * 0.62, Y + 0.12, -5.2 + Math.sin(a) * 0.62, 0.3, 0.28, 0.3, 0x6e6a63, false); } for (const a of [1.2, 2.0, 4.1, 5.0]) { const x = -14 + Math.cos(a) * 2.2, z = -5.2 + Math.sin(a) * 2.2; B(x, Y + 0.18, z, 0.6, 0.38, 0.5, BASALT2, false); } });
    tx(T.wood, () => { K.beam([-14.4, Y + 0.1, -5.5], [-13.7, Y + 0.45, -4.9], 0.1, 0x241d18); K.beam([-13.6, Y + 0.1, -5.6], [-14.3, Y + 0.42, -4.9], 0.1, 0x241d18); K.beam([-14, Y + 0.08, -4.6], [-14.1, Y + 0.4, -5.5], 0.09, 0x3a2a1e); }); K.loot(-13, -6.4, undefined, 2);
    /* 테왁(물에 띄우는 둥근 박)과 망사리, 빗창 걸이 */
    tx(T.wood, () => { for (const z of [-0.6, 1.8]) B(-18.4, Y + 0.95, z, 0.1, 1.9, 0.1, C.WOOD, false); B(-18.4, Y + 1.8, 0.6, 0.08, 0.08, 2.7, C.WOOD, false); }); for (let i = 0; i < 4; i++) { const z = -0.3 + i * 0.6; K.ball(-18.4, Y + 1.4, z, 0.2, i % 2 ? 0xdedccf : 0xc9922a); tx(T.dirt, () => K.cyl(-18.4, Y + 0.5, z, 0.08, 0.2, 0.68, 6, 0x3d5a58)); }
    /* 빨랫줄에 걸린 고무 잠수복과 수건 */
    const line = (x0, z0, x1, z1, n) => { const g = K.fl(x0, z0), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0); tx(T.wood, () => { for (const q of [[x0, z0], [x1, z1]]) { B(q[0], g + 1.1, q[1], 0.09, 2.2, 0.09, C.WOOD, false); K.solid(q[0] - 0.05, q[0] + 0.05, g, g + 2.2, q[1] - 0.05, q[1] + 0.05); } }); K.rope([x0, g + 2.1, z0], [x1, g + 2.1, z1], 0.1, 0.03, 0xcfc8b0, 4); tx(T.plaster, () => { for (let i = 0; i < n; i++) { const k = (i + 0.7) / (n + 0.4), x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, s = (a, b, c) => (ax ? [a, b, c] : [c, b, a]), c = i % 3 === 2 ? 0xb9b4a0 : 0x1c1f22; let q = s(0.5, 0.72, 0.1); B(x, g + 1.62, z, q[0], q[1], q[2], c, false); if (c === 0x1c1f22) for (const e of [-1, 1]) { q = s(0.19, 0.72, 0.1); B(x + (ax ? e * 0.13 : 0), g + 0.94, z + (ax ? 0 : e * 0.13), q[0], q[1], q[2], c, false); q = s(0.14, 0.6, 0.09); B(x + (ax ? e * 0.34 : 0), g + 1.62, z + (ax ? 0 : e * 0.34), q[0], q[1], q[2], sh(c, 1.3), false); } } }); };
    line(-4.4, 0.6, -4.4, 5.4, 0); line(-10.4, 1.6, -4.6, 1.6, 5); line(5.4, -4.4, 5.4, -10.6, 5);

    /* ── 해초 말리는 덕 ── 허리 높이의 발(낮은 엄폐)과 장대에 넌 미역 */
    const mat = (x, z, w, d) => { const g = K.fl(x, z); tx(T.wood, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) B(x + a * (w / 2 - 0.12), g + 0.36, z + b * (d / 2 - 0.12), 0.09, 0.74, 0.09, 0x5f4d36, false); B(x, g + 0.75, z, w, 0.06, d, 0x86704a); }); tx(T.dirt, () => { for (let i = 0; i < Math.round(w * 1.2); i++) B(x - w / 2 + 0.45 + i * 0.8, g + 0.81, z + (r() - 0.5) * 0.3, 0.62, 0.07, d * 0.82, i % 2 ? 0x2c3a24 : 0x4a2a24, false); }); K.solid(x - w / 2, x + w / 2, g + 0.1, g + 0.72, z - d / 2 + 0.1, z + d / 2 - 0.1); };
    mat(-18.4, 11, 5, 1.5); mat(-19.4, 14.4, 5, 1.5); mat(-12.4, 13.4, 3.6, 1.4); mat(-20.4, 18, 4, 1.4);
    const pole = (x, z, L) => { const g = K.fl(x, z); tx(T.wood, () => { for (const e of [0, L]) { K.beam([x - 0.6, g, z + e], [x, g + 2.0, z + e], 0.08, C.WOOD); K.beam([x + 0.6, g, z + e], [x, g + 2.0, z + e], 0.08, C.WOOD); K.solid(x - 0.12, x + 0.12, g, g + 1.8, z + e - 0.08, z + e + 0.08); } B(x, g + 1.96, z + L / 2, 0.09, 0.09, L + 0.6, C.WOOD, false); }); tx(T.dirt, () => { for (let i = 0; i < L / 0.36; i++) { const h = 0.8 + r() * 0.75, q = z + 0.2 + i * 0.36; K.quad([x + 0.03, g + 1.95 - h, q], [x - 0.02, g + 1.95 - h + 0.05, q + 0.26], [x, g + 1.95, q + 0.3], [x, g + 1.95, q], i % 3 ? 0x33422a : 0x4d2c26, true); } }); };
    pole(-24.6, 9.4, 5.4); pole(-22.8, -12.6, 5); K.loot(-16, 15.8);
    /* 그물, 부표, 통발 */
    K.net(-19.6, 6.6, 1.2, 0x3d5a58, 3); K.net(-23.2, -15.4, 1.3, 0x4a5a4a, 2); K.net(-4.6, 15.6, 0.9, 0x3d5a58, 1);
    tx(T.plaster, () => { for (let i = 0; i < 6; i++) { const x = -24.6 + (i % 3) * 0.75, z = 7.4 + ((i / 3) | 0) * 0.0, y = K.fl(-24.6, 7.4) + 0.25 + ((i / 3) | 0) * 0.5; K.tube([x - 0.3, y, z], [x + 0.3, y, z], 0.26, 0.26, 7, i % 2 ? 0x34504e : 0x6a4a30, 2); } }); K.solid(-25, -22.8, 1, 2.2, 7.1, 7.7);

    /* ── 선창과 배 ── */
    K.plat(-39, 4, 28, 3, 1.35, 0x8a867b, T.stone); K.plat(-50.5, 8.6, 5, 6.2, 1.35, 0x8a867b, T.stone); K.foot(-53, -25, 2.5, 5.5);
    K.steps(-24.4, 4, 'w', 1.2, 1.35, 3, BASALT2); for (const q of [[-31, 2.9], [-38, 2.9], [-45, 5.1], [-52.4, 11.2]]) K.bollard(q[0], q[1], 1.35);
    tx(T.stone, () => { B(-39, 1.7, 2.6, 13, 0.8, 0.5, BASALT); for (let i = 0; i < 7; i++) { const x = -30 - i * 3.6; K.cyl(x, -1.6 - i * 0.05, 1.4 - (i % 2) * 0.6, 1.3, 0.8, 2.0, 6, i % 2 ? BASALT : 0x6f6b66, i); } });
    K.boat(-40.5, 6.72, 'w', 7.6, 2.5, 0x2c5a70, { water: true, fb: 1.4 }); K.boat(-47.4, 13.9, 'e', 6.4, 2.3, 0x8a4c30, { water: true, cabin: false }); K.loot(-42.4, 6.7, undefined, 0); K.loot(-50.6, 9.4); K.pallet(-51.6, 7, 1, 0.9); K.lamp(-52.4, 4, 'e');
    K.rope([-38, 1.8, 5], [-37.4, 1.6, 6.2], 0.1, 0.05, 0xa09068, 3);
    K.boat(-23, -19.6, 's', 7, 2.3, 0x3a6684, { y: K.h(-23, -19.6) - 0.05, fb: 0.95 }); K.boat(-22.4, 25, 'n', 6.2, 2.1, 0xa58a4a, { y: K.h(-22.4, 25) - 0.05, fb: 0.9, cabin: false });
    tx(T.wood, () => { for (const z of [-22.6, -20, -17.4]) K.tube([-24.6, K.h(-23, z) + 0.05, z], [-21.4, K.h(-23, z) + 0.05, z], 0.13, 0.13, 6, 0x5f4d36, 2); });
    (function () { const g = K.h(-28.4, -9.2); tx(T.wood, () => { K.quad([-31, g + 0.1, -10.2], [-26.4, g + 0.1, -10.2], [-26.4, g + 0.95, -9.2], [-31, g + 0.95, -9.2], 0x6a7a74, true); K.quad([-26.4, g + 0.1, -8.2], [-31, g + 0.1, -8.2], [-31, g + 0.95, -9.2], [-26.4, g + 0.95, -9.2], 0x5a6a64, true); K.quad([-26.4, g + 0.1, -10.2], [-24.9, g + 0.3, -9.2], [-26.4, g + 0.95, -9.2], [-26.4, g + 0.95, -9.2], 0x5a6a64, true); K.quad([-24.9, g + 0.3, -9.2], [-26.4, g + 0.1, -8.2], [-26.4, g + 0.95, -9.2], [-26.4, g + 0.95, -9.2], 0x6a7a74, true); K.quad([-31, g + 0.1, -8.2], [-31, g + 0.1, -10.2], [-31, g + 0.95, -9.2], [-31, g + 0.95, -9.2], 0x4f5d58, true); }); K.solid(-31, -25.6, g, g + 0.8, -9.8, -8.6); })();      // 엎어 놓은 거룻배

    /* ── 돌담과 텃밭, 장독, 당나무 ── */
    for (const q of [[5.2, 1.4, 4.6, false], [5.2, 8.6, 3.2, false], [5.8, 1.4, 10, true], [14.4, -13.6, 3.4, true], [18.4, -13, 9.5, false], [-15.6, -20, 5.6, false], [-15.4, -11, 7.4, true], [-3, -10.8, 3.6, true], [-17.6, 16.6, 8, false], [-17, 25.6, 9.6, true], [2.6, 21.8, 9.6, true], [3.4, 13, 3.2, true], [17.4, 9.2, 8.6, false], [-15.4, 4.6, 4.6, true], [-15.4, 9.4, 4.4, true], [-6.6, -30.4, 8, true]]) K.stone(q[0], q[1], q[2], q[3], 0, 1.0 + r() * 0.35);
    for (let i = 0; i < 7; i++) jar(K, 9.2 + (i % 4) * 0.95, 10.4 + ((i / 4) | 0) * 0.95, 0.8 + r() * 0.35); K.solid(8.8, 12.4, Y, Y + 0.6, 10, 11.8); for (let i = 0; i < 4; i++) jar(K, -13.4 + i * 0.8, -11.9, 0.9); K.solid(-13.8, -10.6, Y, Y + 0.6, -12.2, -11.5);
    tx(T.dirt, () => { for (let i = 0; i < 4; i++) B(14, Y + 0.09, 11.6 + i * 1.0, 5, 0.2, 0.5, 0x4a3a2a, false); }); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { tx(T.grass, () => K.cyl(12 + j * 1.0, Y + 0.16, 11.6 + i * 1.0, 0.12, 0.26, 0.24, 5, 0x4a6a3a)); K.plant('crop', 12 + j, 11.6 + i, 0.8); }
    K.plant('broad', 21, -1.6, 1.5); ringWall(K, 21, -1.6, 1.5, 0.5, 0.55, 10, [], BASALT2);                       // 바다 신을 모신 당나무: 둥근 돌단, 색 천, 작은 돌상
    tx(T.stone, () => { B(18.2, Y + 0.3, -1.6, 0.9, 0.7, 1.5, BASALT); B(18.2, Y + 0.7, -1.6, 1.1, 0.12, 1.7, 0x6e6a63, false); }); tx(T.plaster, () => { for (let i = 0; i < 6; i++) { const a = 1.9 + i * 0.5; K.quad([21 + Math.cos(a) * 1.8, 3.0, -1.6 + Math.sin(a) * 1.8], [21 + Math.cos(a) * 1.9, 3.0, -1.4 + Math.sin(a) * 1.9], [21 + Math.cos(a) * 1.5, 4.0, -1.45 + Math.sin(a) * 1.5], [21 + Math.cos(a) * 1.5, 4.0, -1.6 + Math.sin(a) * 1.5], [0xb9b4a0, 0x2f5a78, 0xc9922a][i % 3], true); } }); K.rope([18.9, 3.0, -4], [18.9, 3.1, 1.4], 0.25, 0.05, 0xcfc8b0, 5); tx(T.wood, () => { for (const z of [-4, 1.4]) { B(18.9, Y + 0.85, z, 0.12, 1.9, 0.12, C.WOOD, false); } }); K.loot(17.2, -3);
    /* 용천수 샘: 마을 한가운데의 엄폐 */
    ringWall(K, -0.6, 8.6, 0.95, 0.45, 0.85, 9, [], BASALT2); tx(T.plaster, () => K.cyl(-0.6, Y + 0.05, 8.6, 0.95, 0.95, 0.4, 9, 0x23434e)); K.solid(-1.5, 0.3, Y, Y + 0.45, 7.7, 9.5);
    tx(T.wood, () => { for (const s of [-1, 1]) { B(-0.6 + s * 1.25, Y + 1.1, 8.6, 0.13, 2.3, 0.13, 0x6a5236); K.quad([-2.3, Y + 2.15, 8.6 + s * 1.0], [1.1, Y + 2.15, 8.6 + s * 1.0], [1.1, Y + 2.75, 8.6], [-2.3, Y + 2.75, 8.6], 0x7a6238, true); } B(-0.6, Y + 2.1, 8.6, 2.6, 0.1, 0.1, 0x6a5236, false); K.cyl(-0.3, Y + 1.0, 8.6, 0.14, 0.18, 0.3, 7, 0x86684a); }); K.rope([-0.3, Y + 2.1, 8.6], [-0.3, Y + 1.3, 8.6], 0, 0.03, 0xb9a878, 1); K.board(-0.6, Y + 2.0, 7.52, 'n', 1.0, 0.36, '먹는 샘', { bg: '#5a3f2c' });
    /* 그물 깁는 틀과 말리는 오징어 줄 */
    (function () { const g = Y; tx(T.wood, () => { for (const x of [-3.8, 0.4]) { K.beam([x, g, 16.2], [x, g + 1.9, 16.7], 0.09, C.WOOD); K.beam([x, g, 17.2], [x, g + 1.9, 16.7], 0.09, C.WOOD); K.solid(x - 0.1, x + 0.1, g, g + 1.8, 16.4, 17); } B(-1.7, g + 1.88, 16.7, 4.6, 0.09, 0.09, C.WOOD, false); }); K.fine(() => { for (let i = 0; i < 9; i++) K.rope([-3.7 + i * 0.5, g + 1.88, 16.7], [-3.8 + i * 0.52, g + 0.15, 16.3], 0, 0.035, 0x3d5a58, 1); for (let i = 1; i < 5; i++) K.rope([-3.8, g + i * 0.38, 16.33 + i * 0.07], [0.4, g + i * 0.38, 16.33 + i * 0.07], 0.06, 0.035, 0x3d5a58, 3); for (let i = 0; i < 9; i++) { const x = 6.3 + i * 0.42; K.quad([x, g + 1.05, -16.0], [x + 0.26, g + 1.05, -16.0], [x + 0.2, g + 1.55, -16.0], [x + 0.06, g + 1.55, -16.0], i % 2 ? 0xc9b594 : 0xb99e7c, true); } }); K.rope([6, g + 1.6, -16], [10.4, g + 1.6, -16], 0.06, 0.03, 0xcfc8b0, 3); tx(T.wood, () => { for (const x of [6, 10.4]) B(x, g + 0.85, -16, 0.09, 1.7, 0.09, C.WOOD); }); })();
    /* 마을 살림: 손수레, 상자, 표지판, 가스통, 평상 */
    tx(T.wood, () => { const g = Y; B(4.2, g + 0.62, 25.4, 1.1, 0.1, 1.9, 0x7a5c3c, false); for (const s of [-1, 1]) { B(4.2 + s * 0.52, g + 0.82, 25.4, 0.06, 0.34, 1.9, 0x7a5c3c, false); K.tube([4.2 + s * 0.62 - 0.04, g + 0.4, 25.2], [4.2 + s * 0.62 + 0.04, g + 0.4, 25.2], 0.4, 0.4, 9, 0x33302c, 2); } B(-2.4, g + 0.38, -7.2, 2.4, 0.12, 1.6, 0x8f7448); for (const a of [-1, 1]) for (const b of [-0.65, 0.65]) B(-2.4 + a, g + 0.17, -7.2 + b, 0.1, 0.34, 0.1, 0x5f4d36, false); }); K.solid(3.6, 4.8, 1.6, 2.7, 24.4, 26.4);
    K.crate(-4.6, -19.5, 1.05, true); K.crate(-16.2, 1.6, 0.9, false); K.crate(7.6, -3, 1.05, false); K.pallet(-6.2, 11.8, 0, 0.95); K.crate(-3.4, 24.6, 1.0, false);
    tx(T.plaster, () => { for (const q of [[17.5, -4.6], [17.9, -4.7], [-3.6, -11.6]]) K.cyl(q[0], K.fl(q[0], q[1]), q[1], 0.18, 0.18, 1.1, 7, 0x8a8f8c); }); tx(T.wood, () => B(3.6, 2.9, -6.6, 0.1, 2.4, 0.1, C.WOOD, false)); K.board(3.6, 3.7, -6.5, 's', 2.4, 0.72, '물숨 포구', { bg: '#5a3f2c', sub: '천천히 — 물질하는 이가 지나갑니다' }); K.sign(3.6, 3.7, -6.57, 'n', 2.4, 0.72, '물숨 포구', { bg: '#5a3f2c', sub: '소금밭 가는 길' });
    K.lamp(-2.8, -9.4, 'e'); K.car(4.4, 27.6 - 14.8, 0.1); K.car(9.6, -27.6, 2.8);
    for (const q of [['reed', -27, 22], ['reed', -28, -21], ['flower', 6, -12], ['flower', -5.4, 18.6], ['camellia', 17.6, -11.6], ['camellia', 16.4, 14.8], ['pine', 24, 14], ['pine', 23, -14]]) K.plant(q[0], q[1], q[2], 1);
    G.tex(prev);
  });

  /* ════ 서쪽 소금밭 ════ */
  /* 소금판 두 벌: [서쪽 끝, 북쪽 끝, 칸 너비, 칸 깊이, 칸 수(x), 칸 수(z)] */
  const PANS = [[-45, 2, 11.4, 9, 3, 4], [8.4, -26.4, 10.3, 8.1, 3, 4]], brine = [];
  G.on('groundmask', (g, V, k) => { const P = G.poiById.salt; g.filter = 'blur(' + (1.2 * k).toFixed(1) + 'px)'; g.fillStyle = 'rgb(125,0,0)'; for (const q of PANS) g.fillRect(V(P.x + q[0] - 2), V(P.z + q[1] - 2), (q[2] * q[4] + 4) * k, (q[3] * q[5] + 4) * k); g.filter = 'none'; });
  G.on('chart', (g, M, k) => { const P = G.poiById.salt; for (const q of PANS) { g.fillStyle = '#a9c4cf'; g.fillRect(M(P.x + q[0]), M(P.z + q[1]), q[2] * q[4] * k, q[3] * q[5] * k); g.strokeStyle = '#e9e6da'; g.lineWidth = Math.max(1, 0.7 * k); for (let i = 0; i <= q[4]; i++) { g.beginPath(); g.moveTo(M(P.x + q[0] + i * q[2]), M(P.z + q[1])); g.lineTo(M(P.x + q[0] + i * q[2]), M(P.z + q[1] + q[3] * q[5])); g.stroke(); } for (let j = 0; j <= q[5]; j++) { g.beginPath(); g.moveTo(M(P.x + q[0]), M(P.z + q[1] + j * q[3])); g.lineTo(M(P.x + q[0] + q[2] * q[4]), M(P.z + q[1] + j * q[3])); g.stroke(); } } });
  const PUMPS = [[-46.8, -4.6, 0.4], [41.6, 9.6, 2.2], [6.4, 40.4, 4.1]];
  G.place(function () {
    const P = G.poiById.salt, K = G.tools10(P, 'salt'), Y = P.y, prev = G.tex(T.plaster), r = G.mulberry(40404), tx = K.tx, B = K.box;
    const SALT = 0xd9d8d0, DYKE = 0x7a6650, TAR = 0xb68f6a, AGED = [0xbcad96, 0xb98e68, 0xa69a8b];
    const heap = (x, z, a, h) => { const g = K.fl(x, z), q = x * 1.7 + z; tx(T.plaster, () => { K.cyl(x, g - 0.02, z, a, a * 0.58, h * 0.52, 9, SALT, q); K.cyl(x, g + h * 0.52 - 0.02, z, a * 0.58, a * 0.07, h * 0.48, 9, 0xe2e1da, q); }); K.solid(x - a * 0.7, x + a * 0.7, g, g + h * 0.42, z - a * 0.7, z + a * 0.7); K.solid(x - a * 0.46, x + a * 0.46, g, g + h * 0.72, z - a * 0.46, z + a * 0.46); K.solid(x - a * 0.2, x + a * 0.2, g, g + h * 0.93, z - a * 0.2, z + a * 0.2); };

    /* ── 소금판 ── 흙둑, 바닥(물·검은 장판·하얗게 앉은 소금), 둑 위의 널 */
    PANS.forEach((q, pi) => {
      const W = q[2] * q[4], D = q[3] * q[5], cx = q[0] + W / 2, cz = q[1] + D / 2;
      tx(T.dirt, () => { for (let i = 0; i <= q[4]; i++) { const o = i % q[4] ? 0 : 0.6; B(q[0] + i * q[2], Y + 0.08 - o / 2, cz, 0.7, 0.42 + o, D + 0.7, DYKE); } for (let j = 0; j <= q[5]; j++) { const o = j % q[5] ? 0 : 0.6; B(cx, Y + 0.075 - o / 2, q[1] + j * q[3], W + 0.7, 0.42 + o, 0.7, DYKE); } });      // 가장자리 둑은 비탈에서 뜨지 않게 깊이 박는다
      for (let i = 0; i < q[4]; i++) for (let j = 0; j < q[5]; j++) {
        const x0 = q[0] + i * q[2] + 0.35, x1 = x0 + q[2] - 0.7, z0 = q[1] + j * q[3] + 0.35, z1 = z0 + q[3] - 0.7, k = (i * 2 + j * 3 + pi) % 5, c = k === 0 ? 0xb4b2a6 : k < 3 ? 0x2b3134 : 0x4d4a42;
        tx(k === 1 || k === 2 ? T.concrete : T.dirt, () => K.quad([x0, Y + 0.03, z1], [x1, Y + 0.03, z1], [x1, Y + 0.03, z0], [x0, Y + 0.03, z0], c));
        if (k) brine.push([P.x + x0, P.z + z0, P.x + x1, P.z + z1, Y + (k === 3 ? 0.13 : 0.08)]);
        tx(T.plaster, () => { for (let n = 0; n < (k === 0 ? 1 : k === 1 ? 4 : 0); n++) { const a = 0.7 + r() * 1.3; K.cyl(x0 + a + r() * (x1 - x0 - a * 2), Y + 0.03, z0 + a + r() * (z1 - z0 - a * 2), a, a * 0.8, k ? 0.07 : 0.1, 8, SALT, r() * 3); } });
      }
      tx(T.wood, () => { for (let i = 1; i < q[4]; i++) for (let j = 0; j < q[5]; j++) if ((i + j) % 2) B(q[0] + i * q[2], Y + 0.31, q[1] + (j + 0.5) * q[3], 0.34, 0.05, q[3] * 0.8, 0x86704a, false); for (let j = 1; j < q[5]; j++) { B(q[0] + q[2] * 0.5, Y + 0.4, q[1] + j * q[3], 0.7, 0.34, 0.1, 0x6a5236, false); B(q[0] + q[2] * 0.5, Y + 0.62, q[1] + j * q[3], 0.08, 0.5, 0.08, 0x6a5236, false); } });      // 물꼬 막는 널
    });
    /* 하얀 소금 더미: 판 가장자리를 따라. 이 너른 밭에서 몸을 숨길 거의 유일한 것 */
    for (const q of [[-43.4, 12, 1.5, 1.7], [-32.4, 9.4, 1.3, 1.5], [-32, 20.9, 1.7, 1.9], [-23.6, 15.6, 1.4, 1.6], [-13, 11.6, 1.6, 1.8], [-14, 28.4, 1.5, 1.7], [-26, 29.6, 1.6, 1.8], [-39.6, 28.2, 1.4, 1.5], [-20.4, 36.6, 1.7, 1.9], [12, -22.6, 1.5, 1.7], [20.8, -13.6, 1.7, 1.9], [30.6, -20.6, 1.5, 1.7], [38.6, -11.4, 1.6, 1.8], [22.4, -26, 1.4, 1.5], [31.6, -4.6, 1.6, 1.8], [12.4, 1.8, 1.5, 1.7], [-9, 17.4, 1.9, 2.2], [-8.6, 28.8, 1.7, 2.0]]) heap(q[0], q[1], q[2], q[3]);
    for (const q of [[-31, 21.9], [21.4, -15.2], [-13.6, 13]]) tx(T.wood, () => { K.beam([q[0], Y + 0.1, q[1]], [q[0] + 0.5, Y + 1.7, q[1] - 0.7], 0.06, 0x86684a); });      // 꽂아 둔 넉가래

    /* ── 큰 창고 ── 두 층. 다락 문 앞 받침에서 온 밭이 내려다보인다 */
    const H = K.bld({ x: 1.2, z: -21.4, w: 12, d: 14, n: 2, h: 4.1, wall: TAR, base: 0xa9835e, trim: 0xcdb990, floor: 0x7a6242, tex: T.wood, roof: 'gable', rh: 3.4, roofC: 0x6a4030, stair: 'ne', use: ['store', 'store'], furnish: false, loot: 0, chimney: false, extras: false, doors: [{ s: 's', c: -0.8, w: 3.2, h: 3.0 }, { s: 'w', c: 2.6, w: 1.4 }, { s: 'n', c: -2.4, w: 1.4 }, { s: 's', f: 1, c: -0.8, w: 1.9, h: 2.3 }, { s: 'n', f: 1, c: -2.4, w: 1.6, h: 2.2 }, { s: 'w', f: 1, c: -1, w: 1.5, h: 2.2 }], win: { w: 1.2, h: 1.0, sill: 1.2, gap: 4.6 } });
    const up = H.floorY(1) - 0.06;
    tx(T.wood, () => {
      const zs = -14.4, zn = -28.4, xw = -4.8;
      B(0.4, up - 0.08, zs + 0.85, 3.6, 0.16, 1.7, 0x6a5236); K.ceil(0.4, up - 0.16, zs + 0.85, 3.6, 1.7, 0x4a392c); for (const a of [-1.6, 1.6]) K.beam([0.4 + a, up - 0.2, zs + 1.5], [0.4 + a, up - 1.5, zs], 0.14, 0x6a5236);
      B(xw - 0.85, up - 0.08, -22.4, 1.7, 0.16, 3.2, 0x6a5236); K.ceil(xw - 0.85, up - 0.16, -22.4, 1.7, 3.2, 0x4a392c); for (const a of [-1.4, 1.4]) K.beam([xw - 1.5, up - 0.2, -22.4 + a], [xw, up - 1.5, -22.4 + a], 0.14, 0x6a5236);
      B(0.4, H.top + 1.9, zs + 0.9, 0.24, 0.28, 2.4, 0x6a5236, false); K.rope([0.4, H.top + 1.8, zs + 1.8], [0.4, 3.4, zs + 1.9], 0, 0.05, 0xb9a878, 1); K.cyl(0.4, 2.9, zs + 1.9, 0.12, 0.3, 0.6, 7, 0xb8ab8c);      // 도르래와 자루
      B(1.2, H.top + 3.9, -21.4, 2.2, 1.7, 2.6, 0x57432f, false); K.quad([-0.3, H.top + 4.7, -19.8], [1.2, H.top + 5.6, -19.8], [1.2, H.top + 5.6, -23], [-0.3, H.top + 4.7, -23], 0x6a4030, true); K.quad([1.2, H.top + 5.6, -19.8], [2.7, H.top + 4.7, -19.8], [2.7, H.top + 4.7, -23], [1.2, H.top + 5.6, -23], 0x6a4030, true); for (const z of [-20.08, -22.72]) { K.quad([0.1, H.top + 4.7, z], [2.3, H.top + 4.7, z], [1.2, H.top + 5.55, z], [1.2, H.top + 5.55, z], 0x57432f, true); B(1.2, H.top + 4.1, z, 1.2, 0.8, 0.06, 0x2a221c, false); }
    });
    K.rail(-1.3, -12.85, 2.1, -12.85, up, 0x86704a, 1.0, 1.8); for (const x of [-1.35, 2.15]) K.rail(x, -14.3, x, -12.85, up, 0x86704a, 1.0, 1.4); K.rail(-6.45, -23.95, -6.45, -20.85, up, 0x86704a, 1.0, 1.6); for (const z of [-23.95, -20.85]) K.rail(-6.45, z, -4.9, z, up, 0x86704a, 1.0, 1.5);
    tx(T.plaster, () => { K.cyl(1.2, H.top + 5.5, -21.4, 0.05, 0.04, 1.5, 5, C.DARK); K.quad([0.5, H.top + 6.6, -21.4], [2.1, H.top + 6.6, -21.4], [1.7, H.top + 6.95, -21.4], [0.6, H.top + 6.85, -21.4], C.YEL, true); });
    K.board(2.0, Y + 3.7, -14.3, 's', 5.4, 0.72, '서쪽 소금밭 조합', { bg: '#dcd7c4', fg: '#3a2a1e' }); K.sign(1.2, H.top + 1.1, -14.24, 's', 3.2, 1.6, '소금', { bg: null, fg: '#cfc9b4', wt: 900 }); K.sign(1.2, H.top + 1.1, -28.56, 'n', 3.2, 1.6, '소금', { bg: null, fg: '#cfc9b4', wt: 900 });
    (function () {
      const pi = G.indoor(true), y = H.y + 0.06;
      tx(T.plaster, () => { K.cyl(-2, y, -25.4, 2.2, 1.2, 0.9, 9, SALT); K.cyl(-2, y + 0.9, -25.4, 1.2, 0.1, 0.7, 9, 0xe2e1da); }); K.solid(-3.6, -0.6, y, y + 0.8, -26.9, -24.2); K.solid(-2.9, -1.2, y, y + 1.3, -26.2, -24.6);
      const bags = (x, z, f, nx, nz, hh) => tx(T.plaster, () => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (let k = 0; k < hh; k++) B(x + i * 0.82 + (k % 2) * 0.06, f + 0.14 + k * 0.25, z + j * 0.52, 0.78, 0.23, 0.48, (i + j + k) % 3 ? 0xc9c6b6 : 0xaeb8ba, false); K.solid(x - 0.4, x + nx * 0.82 - 0.4, f, f + hh * 0.25 + 0.02, z - 0.26, z + nz * 0.52 - 0.26); });
      bags(-3.6, -23.2, y, 2, 3, 4); bags(2.6, -17.4, y, 2, 2, 5); bags(0.4, -26.8, up + 0.06, 3, 2, 4); bags(-3.8, -17, up + 0.06, 2, 3, 3); bags(2.4, -16.4, up + 0.06, 2, 2, 3);
      tx(T.plaster, () => { B(1.4, y + 0.5, -21.8, 1.4, 1.0, 1.0, 0x55707a); B(1.4, y + 1.2, -21.8, 0.7, 0.5, 0.5, 0x3f4446, false); }); tx(T.wood, () => { for (const z of [-25, -18]) for (const x of [-1.6, 2.2]) B(x, y + 2, z, 0.24, 3.9, 0.24, 0x6a5236); });
      const F = up + 0.06; bags(-3.6, -21.4, F, 1, 3, 4); bags(3.6, -23.6, F, 2, 2, 5); bags(-0.4, -20.6, F, 3, 1, 4);
      tx(T.wood, () => { B(4.6, F + 0.74, -19.4, 1.0, 0.07, 1.7, 0x9a7a50); B(4.7, F + 0.36, -19.4, 0.7, 0.7, 0.1, 0x6a5236, false); B(3.6, F + 0.23, -19.4, 0.4, 0.45, 0.4, 0x7a5c3c, false); B(-3.9, F + 0.2, -27.2, 2.0, 0.3, 0.95, 0x7a5c3c); for (const z of [-25.4, -17.6]) for (const x of [-1.4, 3.4]) B(x, F + 1.95, z, 0.2, 3.9, 0.2, 0x7a5f42); for (const z of [-25.4, -17.6]) B(1.2, F + 3.6, z, 11.2, 0.22, 0.2, 0x7a5f42, false); });
      tx(T.plaster, () => { B(4.6, F + 0.8, -19.6, 0.42, 0.05, 0.56, 0xcfc8b0, false); B(4.5, F + 0.86, -18.9, 0.14, 0.2, 0.14, 0x33383b, false); B(-3.9, F + 0.4, -27.2, 1.9, 0.1, 0.85, 0x4f6a7a, false); B(-4.6, F + 0.5, -27.2, 0.4, 0.12, 0.6, 0xcfc8b0, false); K.tube([-0.1, F + 0.7, -15.7], [0.9, F + 0.7, -15.7], 0.22, 0.22, 8, 0x55585a, 2); for (const x of [-0.2, 1.0]) B(x, F + 0.4, -15.7, 0.1, 0.8, 0.4, 0x4a4f52, false); K.solid(-0.2, 1.0, F, F + 0.9, -15.95, -15.45); });
      K.sign(1.2, F + 2.0, -28.2, 's', 2.4, 0.7, '소금은 비를 싫어한다', { bg: '#dcd7c4', fg: '#3a2a1e' });
      tx(T.plaster, () => { for (const q of [[1.2, up - 0.5, -21.4], [1.2, F + 3.2, -21.4]]) { K.cyl(q[0], q[1] - 0.14, q[2], 0.12, 0.16, 0.3, 6, 0xfff0c0); K.cyl(q[0], q[1] + 0.16, q[2], 0.24, 0.05, 0.14, 6, C.DARK); } });
      K.loot(3.2, -23.8, undefined, 2); K.loot(-1.4, -19, up + 0.06); K.loot(-2.6, -25, up + 0.06, 2); G.indoor(pi);
    })();
    /* ── 긴 소금 창고 셋 ── */
    let sn = 0;
    const store = (x, z, w, d, doors, rc, no, face, sx, sz) => {
      const wood = AGED[sn++ % 3];
      const b = K.bld({ x: x, z: z, w: w, d: d, n: 1, h: 3.2, wall: wood, trim: 0xb7a67e, floor: 0x6d5a40, tex: T.wood, roof: 'gable', rh: 1.9, roofC: rc, stair: false, use: 'store', furnish: false, loot: 0, chimney: false, extras: false, doors: doors, win: { w: 1.5, h: 0.8, sill: 1.3, gap: 5.4 } }), pi = G.indoor(true), y = b.y + 0.06, ax = w > d, L = ax ? w : d;
      for (let u = -L / 2 + 2.6; u < L / 2 - 2; u += 4.4) { const s = Math.round((u + L / 2) / 4.4) % 2 ? 1 : -1, px = x + (ax ? u : s * (w / 2 - 1.75)), pz = z + (ax ? s * (d / 2 - 1.75) : u); if (doors.some((q) => Math.hypot(px - (x + (q.s === 'e' ? w / 2 : q.s === 'w' ? -w / 2 : q.c)), pz - (z + (q.s === 's' ? d / 2 : q.s === 'n' ? -d / 2 : q.c))) < 2.6)) continue; tx(T.plaster, () => { K.cyl(px, y, pz, 1.35, 0.7, 0.75, 8, SALT, u); K.cyl(px, y + 0.75, pz, 0.7, 0.08, 0.55, 8, 0xe2e1da, u); }); K.solid(px - 0.95, px + 0.95, y, y + 0.75, pz - 0.95, pz + 0.95); K.solid(px - 0.45, px + 0.45, y, y + 1.15, pz - 0.45, pz + 0.45); const qx = ax ? px + 2.0 : x + s * (w / 2 - 1.7), qz = ax ? z + s * (d / 2 - 1.7) : pz + 2.0; if (!doors.some((q) => Math.hypot(qx - (x + (q.s === 'e' ? w / 2 : q.s === 'w' ? -w / 2 : q.c)), qz - (z + (q.s === 's' ? d / 2 : q.s === 'n' ? -d / 2 : q.c))) < 2.8)) tx(T.wood, () => B(qx, y + 0.55, qz, ax ? 0.1 : 2.8, 1.1, ax ? 2.8 : 0.1, 0xa08058)); }
      /* 서까래와 등, 벽에 세운 소금 밀대 */
      for (let u = -L / 2 + 3; u < L / 2 - 1; u += 5) { tx(T.wood, () => { B(ax ? x + u : x, y + 2.86, ax ? z : z + u, ax ? 0.16 : w - 0.4, 0.2, ax ? d - 0.4 : 0.16, 0x8a6e4c, false); }); tx(T.plaster, () => { K.cyl(ax ? x + u : x, y + 2.36, ax ? z : z + u, 0.1, 0.13, 0.26, 6, 0xfff0c0); K.cyl(ax ? x + u : x, y + 2.62, ax ? z : z + u, 0.2, 0.04, 0.12, 6, C.DARK); }); }
      G.indoor(pi); if (no) K.board(sx, Y + 2.6, sz, face, 2.2, 0.5, no, { bg: '#dcd7c4', fg: '#3a2a1e' }); return b;
    };
    store(0, 23.5, 7.6, 26, [{ s: 'n', c: 0, w: 2.4, h: 2.4 }, { s: 's', c: 0, w: 2.4, h: 2.4 }, { s: 'e', c: -4, w: 1.4 }, { s: 'w', c: 5, w: 1.4 }], 0x6f6a62, '1호 소금 창고', 'n', 2.4, 10.36);
    store(-30, -11.6, 24, 7.6, [{ s: 'e', c: 0, w: 2.4, h: 2.4 }, { s: 's', c: -5, w: 1.6 }, { s: 'n', c: 5, w: 1.6 }], 0x7a4c34, '2호 소금 창고', 'e', -17.84, -14.2);
    store(24.6, 17.4, 25, 7.8, [{ s: 'w', c: 0, w: 2.4, h: 2.4 }, { s: 'n', c: 5.4, w: 1.6 }, { s: 's', c: -4, w: 1.6 }, { s: 'e', c: 0, w: 1.3 }], 0x5f686a, '3호 소금 창고', 'w', 11.96, 14.8);
    for (const q of [[1.2, 14.5], [-1, 31.4], [-38.4, -11.4], [-23, -10.8], [17, 17.2], [31.6, 18]]) K.loot(q[0], q[1]);
    /* 관리소와 일꾼 숙소 */
    K.bld({ x: -29.6, z: -30.6, w: 8, d: 6.4, n: 1, h: 2.8, wall: 0xb9b09a, base: 0x6f7f78, trim: 0x55707a, floor: 0x75695a, roof: 'gable', rh: 1.5, roofC: 0x3a5f6a, stair: false, use: 'office', loot: 1, doors: [{ s: 'e', c: 0.6, w: 1.3 }, { s: 's', c: -2, w: 1.2 }], win: { w: 1.4, h: 1.1, gap: 3.2 } });
    K.board(-25.5, Y + 2.6, -32.4, 'e', 2.0, 0.55, '염전 관리소', { bg: '#22455c' });
    K.bld({ x: -3, z: -39.8, w: 11, d: 6.4, n: 1, h: 2.8, wall: 0xa89a80, trim: 0x7a6a4c, floor: 0x75695a, tex: T.wood, roof: 'gable', rh: 1.5, roofC: 0x6f6a62, stair: false, use: 'barracks', loot: 1, doors: [{ s: 's', c: 2.4, w: 1.3 }, { s: 'w', c: 0, w: 1.2 }], win: { w: 1.3, h: 1.0, gap: 3.4 } });
    /* ── 해주 ── 비가 오면 소금물을 숨겨 두는 낮은 지붕 구덩이. 가슴 높이의 엄폐 */
    for (const q of [[-8.6, 8, 3.2, 5], [13.6, 9.6, 5, 2.8], [-46.6, -18.6, 5, 3.2], [27.6, 8.4, 5.6, 2.8], [-27, 41.4, 6, 3.2]]) { const g = K.h(q[0], q[1]), ax = q[2] > q[3], u = (ax ? q[2] : q[3]) / 2, v = (ax ? q[3] : q[2]) / 2, p = (a, b, y) => (ax ? [q[0] + a, g + y, q[1] + b] : [q[0] + b, g + y, q[1] + a]); tx(T.roof, () => { K.quad(p(-u, v, 0.12), p(u, v, 0.12), p(u, 0, 1.5), p(-u, 0, 1.5), 0x5f5a50, true); K.quad(p(u, -v, 0.12), p(-u, -v, 0.12), p(-u, 0, 1.5), p(u, 0, 1.5), 0x57524a, true); }); tx(T.wood, () => { for (const e of [-u + 0.1, u - 0.1]) K.quad(p(e, -v, 0), p(e, v, 0), p(e, 0, 1.44), p(e, 0, 1.44), 0x57432f, true); }); const s = (k, y) => { const a = p(-u, -v * k, 0), b = p(u, v * k, 0); K.solid(Math.min(a[0], b[0]), Math.max(a[0], b[0]), g, g + y, Math.min(a[2], b[2]), Math.max(a[2], b[2])); }; s(0.85, 0.5); s(0.55, 0.95); s(0.22, 1.38); K.foot(q[0] - q[2] / 2, q[0] + q[2] / 2, q[1] - q[3] / 2, q[1] + q[3] / 2); }

    /* ── 선로와 소금 수레 ── */
    const RAIL = 0x6a4a38;
    tx(T.plaster, () => { for (const s of [-0.38, 0.38]) { B(6.6 + s, Y + 0.1, 12.5, 0.07, 0.1, 53, RAIL, false); B(-14.8, Y + 0.1, -5.4 + s, 42.6, 0.1, 0.07, RAIL, false); } });
    tx(T.wood, () => { for (let i = 0; i < 33; i++) B(6.6, Y + 0.03, -13.4 + i * 1.62, 1.2, 0.07, 0.2, 0x4f3f2e, false); for (let i = 0; i < 26; i++) B(-35.6 + i * 1.66, Y + 0.03, -5.4, 0.2, 0.07, 1.2, 0x4f3f2e, false); });
    const cart = (x, z, ax, full, tip) => { const g = Y, p = (u, y, v) => (ax ? [x + u, g + y, z + v] : [x + v, g + y, z + u]); tx(T.wood, () => { for (const s of [-1, 1]) { const a = p(-0.75, 0.45, s * 0.38), b = p(0.75, 0.45, s * 0.38), c = p(0.95, 1.12, s * 0.58), d = p(-0.95, 1.12, s * 0.58); K.quad(a, b, c, d, 0x6a5236, true); const e = p(s * 0.75, 0.45, -0.38), f = p(s * 0.75, 0.45, 0.38), h = p(s * 0.95, 1.12, 0.58), i = p(s * 0.95, 1.12, -0.58); K.quad(e, f, h, i, 0x5f4830, true); } const q = p(0, 0.4, 0); B(q[0], q[1], q[2], ax ? 1.5 : 0.76, 0.12, ax ? 0.76 : 1.5, C.DARK, false); }); tx(T.plaster, () => { for (const u of [-0.5, 0.5]) for (const s of [-1, 1]) K.tube(p(u, 0.26, s * 0.42), p(u, 0.26, s * 0.34), 0.2, 0.2, 8, C.DARK, 2); }); if (full) { const q = p(0, 0.9, 0); tx(T.plaster, () => { for (const u of [-0.42, 0.42]) K.cyl(q[0] + (ax ? u : 0), q[1], q[2] + (ax ? 0 : u), 0.47, 0.08, 0.5, 7, SALT); }); } const lo = p(-0.95, 0, -0.55), hi = p(0.95, 0, 0.55); K.solid(Math.min(lo[0], hi[0]), Math.max(lo[0], hi[0]), g, g + (full ? 1.3 : 1.12), Math.min(lo[2], hi[2]), Math.max(lo[2], hi[2])); void tip; };
    cart(6.6, 3, false, true); cart(6.6, 5.2, false, true); cart(6.6, 27, false, false); cart(-15, -5.4, true, true); cart(-34.6, -5.4, true, false); cart(6.6, -11.6, false, false); tx(T.wood, () => B(6.6, Y + 0.5, 39.2, 1.4, 1.0, 0.4, 0x5f4830));
    /* 자루 더미와 깔판, 수차 */
    for (const q of [[-3.6, -8.6, 1.1], [-2.2, -8.8, 0.9], [4.2, 1.6, 1.2], [9.4, 13.2, 1.0], [-15.6, -14.8, 1.15], [-6.4, 38.4, 1.1], [35, 23.4, 1.1]]) K.pallet(q[0], q[1], 0, q[2]);
    for (const q of [[-10.2, 2.4], [8.6, -14.2]]) { const g = Y, x = q[0], z = q[1]; tx(T.wood, () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, b = ((i + 1) / 9) * 6.283, p = (t, rr, zz) => [x + Math.cos(t) * rr, g + 1.15 + Math.sin(t) * rr, z + zz]; for (const s of [-0.3, 0.3]) K.beam(p(a, 1.1, s), p(b, 1.1, s), 0.07, 0x7a5c3c); K.beam(p(a, 0, 0), p(a, 1.1, 0), 0.06, 0x6a5236); const m = p(a, 1.15, 0); B(m[0], m[1], m[2], 0.14, 0.14, 0.66, 0x86704a, false); } for (const s of [-0.5, 0.5]) { K.beam([x - 0.8, g, z + s], [x, g + 1.2, z + s], 0.1, 0x5f4830); K.beam([x + 0.8, g, z + s], [x, g + 1.2, z + s], 0.1, 0x5f4830); K.beam([x - 0.9, g + 2.6, z + s], [x - 0.9, g, z + s], 0.07, 0x5f4830); } K.beam([x - 0.9, g + 2.4, z - 0.6], [x - 0.9, g + 2.4, z + 0.6], 0.07, 0x5f4830); }); K.solid(x - 0.9, x + 0.9, g, g + 1.9, z - 0.35, z + 0.35); }

    /* ── 바람개비 양수기의 탑 ── 날개는 아래에서 따로 돌린다 */
    PUMPS.forEach((q, i) => {
      const x = q[0], z = q[1], g = K.h(x, z), top = g + 8.2; q[3] = P.x + x; q[4] = top + 0.3; q[5] = P.z + z;
      tx(T.wood, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) { K.beam([x + a * 1.25, g - 0.2, z + b * 1.25], [x + a * 0.28, top, z + b * 0.28], 0.17, 0x6a5236); K.solid(x + a * 1.1 - 0.16, x + a * 1.1 + 0.16, g, g + 2.2, z + b * 1.1 - 0.16, z + b * 1.1 + 0.16); } for (const k of [0.25, 0.5, 0.75]) { const w = 1.25 - 0.97 * k, y = g + 8.2 * k; for (const s of [-1, 1]) { K.beam([x - w, y, z + s * w], [x + w, y, z + s * w], 0.09, 0x5f4830); K.beam([x + s * w, y, z - w], [x + s * w, y, z + w], 0.09, 0x5f4830); K.beam([x - w, y, z + s * w], [x + w * 0.8, y + 1.9, z + s * w * 0.8], 0.06, 0x5f4830); } } B(x, top, z, 0.9, 0.12, 0.9, 0x5f4830, false); });
      tx(T.plaster, () => { K.tube([x, top + 0.3, z - 0.5], [x, top + 0.3, z + 0.9], 0.13, 0.13, 7, C.DARK, 2); K.quad([x, top + 0.1, z - 0.4], [x, top + 0.05, z - 2.2], [x, top + 1.0, z - 2.4], [x, top + 0.5, z - 0.4], 0x8a4c30, true); K.cyl(x, g, z, 0.07, 0.05, 8.2, 5, C.STEEL); K.tube([x, g + 0.5, z], [x + (i === 1 ? -2.4 : 2.4), g + 0.35, z], 0.13, 0.13, 7, C.STEEL, 1); B(x, g + 0.45, z, 0.6, 0.9, 0.6, 0x55707a); });
    });
    K.loot(-44.6, -6.2, undefined, 0); K.loot(39.4, 11.6); K.loot(-24.2, 14.2); K.loot(29.2, -18.8); K.loot(-7.6, 23.6); K.loot(20.4, -36.4);
    /* 가장자리: 울, 갈대, 표지판, 가로등, 차 */
    for (const q of [[14, -35.6, 9, true], [36, -33.6, 6, true], [-46.6, 40.6, 14, true], [-14, -47.6, 9, true]]) K.stone(q[0], q[1], q[2], q[3], 0, 0.9); tx(T.wood, () => { for (let i = 0; i < 10; i++) { const x = -11.4 + i * 0.0, z = 2 + i * 4; B(x, Y + 0.5, z, 0.1, 1.0, 0.1, 0x6a5236, false); } }); K.rope([-11.4, Y + 0.9, 2], [-11.4, Y + 0.9, 20], 0.12, 0.04, 0xb9a878, 6);
    tx(T.wood, () => { for (const x of [-15.2, -12.2]) B(x, K.h(x, -44) + 1.4, -44, 0.14, 2.8, 0.14, 0x5f4830); }); K.board(-13.7, K.h(-13.7, -44) + 2.4, -43.9, 's', 3.2, 0.9, '서쪽 소금밭', { bg: '#dcd7c4', fg: '#3a2a1e', sub: '둑 위로만 다니시오' }); K.sign(-13.7, K.h(-13.7, -44) + 2.4, -43.97, 'n', 3.2, 0.9, '서쪽 소금밭', { bg: '#dcd7c4', fg: '#3a2a1e', sub: '둑 위로만 다니시오' });
    K.wreck(-11.4, -31.6, 's', 2, 0x7a8a86); K.lamp(-7.4, -8.6, 'e'); K.crate(-18.6, -34, 1.1, true); K.crate(5.2, -9.8, 1.0, false); K.tent(-20.4, -0.8, 3.6, 3, true, 0xa8a490); K.car(-24.6, -38.6, 2.7); K.car(-9.4, -22.8, 0.45); K.car(-4.4, 6.8, 0);
    for (let i = 0; i < 14; i++) { const a = 2.2 + i * 0.16, d = 50 + r() * 7; K.plant('reed', Math.cos(a) * d, Math.sin(a) * d, 1 + r() * 0.4); } K.plant('pine', -36.6, -36.4, 1); K.plant('pine', 13, -41, 1.1); K.plant('pine', 40, 27, 0.9); K.plant('broad', 4.6, -45, 0.9);
    G.tex(prev);
  });

  /* 소금물: 얕은 물에 하늘빛이 비친다(비스듬히 볼수록 하늘색). 안개 색을 하늘빛으로 쓰므로 날씨를 따라간다 */
  G.on('init', function () {
    if (brine.length) {
      const p = [], n = []; for (const q of brine) { p.push(q[0], q[4], q[3], q[2], q[4], q[3], q[2], q[4], q[1], q[0], q[4], q[3], q[2], q[4], q[1], q[0], q[4], q[1]); for (let i = 0; i < 6; i++) n.push(0, 1, 0); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.computeBoundingSphere();
      const mat = new THREE.MeshPhongMaterial({ color: 0x31474c, specular: 0x9a958a, shininess: 160, transparent: true, opacity: 0.62, depthWrite: false });
      mat.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBx = position.xz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBx;')
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(sin(vBx.x * 3.1 + vBx.y * 1.7) * 0.012, 0.0, sin(vBx.y * 3.7 - vBx.x * 1.3) * 0.012, 0.0)).xyz);')
          .replace('#include <fog_fragment>', '{ float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6);\n#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * 1.02, fr * 0.85);\n#endif\n gl_FragColor.a = mix(gl_FragColor.a, 0.97, fr); }\n#include <fog_fragment>');
      };
      const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.renderOrder = 1; G.scene.add(m); G.brineMesh = m;
    }
    /* 바람개비: 나무 살 여덟에 천 돛. 세 채를 한 번에 그리고, 가까이 있을 때만 돌린다 */
    if (!PUMPS[0][5]) return;
    const pos = [], nor = [], col = [], tri = (a, b, c, k) => { for (const q of [a, b, c, a, c, b]) pos.push(q[0], q[1], q[2]); const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(w[0], w[1], w[2]) || 1, h = G.hexRGB(k); for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1; nor.push((s * w[0]) / l, (s * w[1]) / l, (s * w[2]) / l); col.push(h[0], h[1], h[2]); } };
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28319, c = Math.cos(a), s = Math.sin(a), R = 2.5, q = (x, y, z) => [x * c - y * s, x * s + y * c, z], w = 0.05; tri(q(-w, 0, 0), q(w, 0, 0), q(w, R, 0), 0x5f4830); tri(q(-w, 0, 0), q(w, R, 0), q(-w, R, 0), 0x5f4830); tri(q(w, 0.6, 0.02), q(w + 0.95, R * 0.94, 0.34), q(w, R * 0.96, 0.02), i % 4 === 1 ? 0x9a9684 : 0xc4bfae); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), PUMPS.length), M = new THREE.Matrix4(), O = new THREE.Vector3(); im.frustumCulled = false; im.castShadow = true;
    const pose = (t) => { for (let i = 0; i < PUMPS.length; i++) { const q = PUMPS[i]; M.makeRotationZ(-(t * (0.7 + i * 0.13) + q[2])); M.setPosition(q[3], q[4], q[5] + 0.95); im.setMatrixAt(i, M); } im.instanceMatrix.needsUpdate = true; };
    let t = 0, wait = 0; pose(0); G.scene.add(im);
    G.on('tick', function (dt) {
      if ((wait -= dt) <= 0) { wait = 1; G.camera.getWorldPosition(O); const d = Math.hypot(O.x - PUMPS[0][3] - 44, O.z - PUMPS[0][5]); im.visible = d < 750; im.userData.near = d < 260; }
      if (im.userData.near) pose((t += dt));
    });
  });
})();
