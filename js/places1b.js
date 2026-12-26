/* 잿빛 고리 · places1b — 폐창고: 새벽물류의 버려진 창고 단지. 하역장이 딸린 큰 창고(1동: 짐 선반과 2층 난간길), 화산탄에 지붕이 뚫린 2동(분류 벨트),
   이층 사무동, 경비실과 차단기, 층층이 쌓인 컨테이너 골목. 걸어 오를 수 있는 물탱크 탑이 멀리서도 보인다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, PAINT = G.TEX.plaster;
  G.o1paint('depot', (Q) => {
    Q.rect(-43, 21, -14, 23, 'b', 190); Q.rect(-43, 11, 23, 44, 'b', 185);      // 콘크리트 마당
    Q.disc(-23, 30, 4, 'r', 120, 1.5);
  });

  G.place(function () {
    const U = G.o1('depot', 2202), b = U.b, g = U.g, gy = U.gy, C = U.C, r = U.r, prev = G.tex(PAINT);
    U.yard(-43, 21, -14, 22.9); U.yard(-43, 11, 22.9, 44);
    const Y0 = U.P.y, GREY = 0xa9adab, BLUE = 0x5a7f98, RUST = 0x8f5a3c, CON = [0x9c5038, 0x3c7277, 0xb28a3a, 0x45617d, 0xa8a8a0, 0x66724a];

    /* ── 1동: 하역장 높이로 돋운 큰 창고 ── */
    const F0 = Y0 + 1.0, A = U.hall({ x: -27, z: -3.5, w: 26, d: 17, h: 6.6, y: F0, wall: GREY, base: 0x8f8d84, baseH: 1.2, trim: 0x4f6470, roofC: 0x77858a, sky: true, bays: 6, gone: ['3a'],
      open: { s: [-9.2, -3.2, 3.2, 9.2].map((c, i) => ({ c: c, w: 3.4, y0: 0, y1: i === 2 ? 1.25 : 3.3, roll: true })).concat([-9.2, -3.2, 3.2, 9.2].map((c) => ({ c: c, w: 3.6, y0: 4.6, y1: 5.7, bar: 2 }))),
        n: [{ c: -7, w: 1.4, y1: 2.2 }, { c: 10.4, w: 1.4, y1: 2.2 }].concat([-9, -3, 3, 9].map((c) => ({ c: c, w: 3.6, y0: 4.6, y1: 5.7, bar: 2 }))), e: [{ c: 3.6, w: 4.6, y1: 4.0, roll: true }, { c: -5, w: 1.5, y0: 1.0, y1: 2.2, bar: 1 }], w: [{ c: -3.4, w: 1.6, y1: 2.2 }, { c: 4.4, w: 2.6, y0: 4.6, y1: 5.7, bar: 2 }] } });
    /* 남쪽 하역대, 지붕 차양, 완충 고무, 양 끝 층계 */
    U.plat(-27, 6.6, 26, 3.2, A.y, 0x8f8d84); b(-27, A.y - 0.1, 8.17, 26, 0.12, 0.08, 0xc08a28, false, T.plaster);
    for (const c of [-36.2, -30.2, -23.8, -17.8]) for (const s of [-1.3, 1.3]) b(c + s, A.y - 0.85, 8.24, 0.3, 0.6, 0.14, C.RUBBER, false, T.roof);
    U.withT(T.ribbed, () => { U.face([-40.6, A.y + 4.35, 5], [-13.4, A.y + 4.35, 5], [-13.4, A.y + 3.9, 8.6], [-40.6, A.y + 3.9, 8.6], 0x7a878b); }); for (const x of [-40.2, -33.6, -27, -20.4, -13.8]) b(x, A.y, 8.0, 0.14, 3.95, 0.14, 0x4f6470, true, PAINT);
    { const y = gy(-11, 6.6), n = Math.ceil((A.y - y) / 0.26); U.steps(-13.96 + 0.34 * n, 6.6, 'w', y, A.y, 2.2, 0x8a857c); const y2 = gy(-42.6, 6.6), m = Math.ceil((A.y - y2) / 0.26); U.steps(-40.04 - 0.34 * m, 6.6, 'e', y2, A.y, 2.2, 0x8a857c); }
    /* 동쪽·서쪽 문의 경사로(얕은 턱) */
    for (const s of [[-13.9, 0.1, 1, 5.4]]) { const yo = gy(s[0] + s[2] * 6, s[1]), m = Math.max(2, Math.ceil((A.y - yo) / 0.25)); for (let i = 0; i < m; i++) { const y = A.y - ((i + 1) * (A.y - yo)) / (m + 1), x = s[0] + s[2] * (0.5 + i * 0.9); b(x, yo - 0.6, s[1], 0.92, y - yo + 0.6, s[3], i % 2 ? 0x8f8d84 : 0x99968c, true, T.concrete); U.deck(x - 0.46, x + 0.46, s[1] - s[3] / 2, s[1] + s[3] / 2, y); } }
    const up = (x, z, dir, w, ex, ez) => { const y0 = gy(ex, ez), L = 0.34 * Math.ceil((A.y - y0) / 0.26), dx = dir === 'e' ? 1 : 0, dz = dir === 's' ? 1 : 0; U.steps(x - dx * L, z - dz * L, dir, y0, A.y, w, 0x8a857c); };
    up(-34, -12.1, 's', 1.8, -34, -14.4); up(-16.6, -12.1, 's', 1.8, -16.6, -14); up(-40.1, -6.9, 'e', 1.9, -42.6, -6.9);
    /* 짐 선반 넷과 바닥의 짐 */
    U.rack(-33.4, -7.2, 8.6, true, A.y, 3); U.rack(-33.4, -3.6, 8.6, true, A.y, 3); U.rack(-21.6, -5.4, 7.2, true, A.y, 3); U.rack(-22.4, -1.6, 7.2, true, A.y, 2);
    const pi = G.indoor(true);
    for (const q of [[-37.6, 1.2, 1.4], [-31.4, 0.6, 1.1], [-30.4, 2.2, 1.3], [-25.6, 1.6, 1.0], [-19, 2.2, 1.4], [-17.2, -8.6, 1.2]]) { b(q[0], A.y + 0.14, q[1], q[2], q[2] * 0.95, q[2], [0xa8834f, 0x7f6a48, 0x5f7d4a][(q[2] * 10) % 3 | 0], true, T.wood); b(q[0], A.y, q[1], q[2] + 0.15, 0.14, q[2] + 0.15, 0x8a6a45, false, T.wood); }
    /* 2층 난간길: 북쪽 벽과 동쪽 벽을 따라간다. 동남쪽 구석에서 오르고, 서쪽 끝은 짐 선반 위로 뛰어내릴 수 있다 */
    const LV = A.y + 3.3; U.slab(-27.4, -10.7, 24.4, 2.1, LV, 0.16, 0x7d8588, T.steel); U.slab(-15.25, -7.2, 2.0, 5.0, LV, 0.16, 0x7d8588, T.steel);
    U.flight(-15.25, -0.8, 'n', A.y, LV, 1.5, 0x6d7a80);
    U.rail(-39.5, -9.6, -16.3, -9.6, LV); U.rail(-16.3, -9.6, -16.3, -4.8, LV); U.rail(-39.6, -11.7, -39.6, -9.6, LV); for (const x of [-38, -32, -26, -20]) b(x, A.y, -9.75, 0.14, 3.2, 0.14, 0x4f6470, true, PAINT);
    b(-36.6, LV, -10.9, 3.6, 1.0, 1.0, 0x8a8f8a, true, PAINT); b(-36.6, LV + 1.0, -10.9, 0.5, 0.35, 0.4, 0x24262a, false); b(-24, LV, -11.2, 1.0, 0.9, 0.7, 0xa8834f, true, T.wood); b(-20.4, LV, -11.3, 0.8, 1.7, 0.5, 0x5a7f98, true, PAINT);
    G.indoor(pi);
    U.fork(-28.2, -0.6, 'w', A.y); U.fork(-7.4, 12.6, 's');
    U.loot(-29.6, -10.6, LV, 2); U.loot(-18.2, -10.6, LV, 2); U.loot(-15.4, -7.4, LV, 3); for (const q of [[-37.4, -5.4], [-27.4, -5.6], [-26.8, 3.4], [-16.6, 3.6], [-38.2, 3.4]]) U.loot(q[0], q[1]); U.loot(-28, 6.8);

    /* ── 2동: 화산탄이 지붕을 뚫었다 ── */
    const B2 = U.hall({ x: -23, z: 30.5, w: 24, d: 15, h: 4.6, wall: 0xb0a795, tex: T.concrete, trim: 0x6a5a48, roofC: 0x96705a, bays: 6, gone: [2, '3b'], rh: 2.2,
      open: { n: [{ c: -7.6, w: 3.6, y1: 3.2, roll: true }, { c: 6.8, w: 3.6, y1: 3.2, roll: true }, { c: -1, w: 2.4, y0: 1.2, y1: 2.4, bar: 2 }], e: [{ c: -2.6, w: 1.4, y1: 2.2 }, { c: 3.2, w: 2.4, y0: 1.2, y1: 2.4, bar: 2 }], w: [{ c: 2.5, w: 3.4, y1: 3.2, roll: true }, { c: -3.6, w: 2.4, y0: 1.2, y1: 2.4, bar: 2 }], s: [{ c: 3.4, w: 3.0, y1: 2.6 }, { c: -8, w: 2.4, y0: 1.2, y1: 2.4, bar: 2 }, { c: -3.6, w: 2.4, y0: 1.2, y1: 2.4, bar: 2 }, { c: 9, w: 2.4, y0: 1.2, y1: 2.4, bar: 2 }] } });
    { const y = B2.y, x = -24.4, z = 30.6, q = G.indoor(true); U.withT(T.rock, () => { U.blob(x, y + 0.5, z, 1.7, 1.35, 1.5, 0x4a4340, 0.2, 9); U.blob(x + 0.3, y + 0.4, z + 0.2, 1.2, 1.3, 1.1, 0x7a3a22, 0.1, 7); }); U.solid(x - 1.25, x + 1.25, y, y + 1.6, z - 1.1, z + 1.1);
      for (let i = 0; i < 12; i++) { const a = i * 0.55, d = 2.1 + r() * 1.3; b(x + Math.cos(a) * d, y - 0.02, z + Math.sin(a) * d, 0.4 + r() * 0.7, 0.18 + r() * 0.3, 0.4 + r() * 0.6, r() < 0.4 ? 0x96705a : 0x8f8a80, false, r() < 0.4 ? T.ribbed : T.concrete); }
      U.withT(T.ribbed, () => { U.face([x - 1.4, y + 4.9, z - 4], [x + 2.4, y + 4.9, z - 4.4], [x + 1.6, y + 0.5, z - 1.8], [x - 0.8, y + 0.4, z - 1.6], 0x96705a); U.face([x + 3.8, y + 5.4, z + 0.8], [x + 4, y + 4.7, z + 4.2], [x + 2.1, y + 0.2, z + 3], [x + 2, y + 0.4, z + 1.4], 0x7f5f4c); }); U.beam([x - 2.4, y + 5.6, z - 2], [x + 1.6, y + 0.8, z + 1.2], 0.16, 0x5d6668);
      /* 분류 벨트와 작업대, 우편 수레 */
      b(-16.4, y, 28.2, 6.4, 0.72, 1.1, 0x5d6668, true, PAINT); b(-16.4, y + 0.72, 28.2, 6.4, 0.08, 0.9, 0x24262a, true, T.roof); for (const k of [-2.2, -0.6, 1.6]) b(-16.4 + k, y + 0.8, 28.2, 0.6, 0.45, 0.5, 0xa8834f, false, T.wood);
      b(-32.2, y, 34.6, 4.2, 0.8, 1.0, 0x7d6446, true, T.wood); b(-31.2, y + 0.8, 34.6, 0.7, 0.4, 0.5, 0xc9b08a, false, T.wood); for (const k of [[-33, 26], [-31.9, 25.4]]) { b(k[0], y + 0.15, k[1], 0.8, 1.5, 1.0, 0x8b9294, true, PAINT); }
      G.indoor(q); U.pallets(-14.4, 35, 8, true); U.pallets(-12.6, 33.2, 5, false); U.loot(-15.4, 31.4); U.loot(-21.2, 33.4, undefined, 3); U.loot(-32.4, 29.8); U.loot(-27, 26.6); U.loot(-18.6, 25.2); }

    /* ── 사무동과 경비실 ── */
    const O = U.bld({ x: 14.6, z: -9.6, w: 10, d: 8.4, n: 2, h: 3, wall: 0xcfcbbd, base: 0x8fa0a2, trim: 0x4f6470, roofC: 0x7a7f78, stair: 'ne', win: { gap: 3.2, w: 1.7, h: 1.25 }, doors: ['w', { s: 's', c: -2 }], use: 'office', tier: 2, loot: 2, split: false });
    U.sign(9.52, O.y + 2.75, -9.6, 'w', 4.6, 0.62, '새벽물류', { bg: '#2b4a5e', sub: '재오름 지점', board: true }); U.sign(12.6, O.y + 2.72, -5.32, 's', 2.2, 0.4, '배차 사무실', { bg: '#d9d3c0', fg: '#26343c' });
    b(17.4, O.top, -11.4, 2.4, 1.1, 1.0, 0x9aa0a0, true, PAINT); U.dish(11.4, -6.8, 0.9, 200, 35, 0.9, O.top); U.loot(12.4, -11.6, O.top, 2); U.bench(8.9, -12, false, 1.6); U.pot(9, -7.6); U.pot(9, -13.4);
    U.house(-2.2, -17, 3.4, 3.2, 2.5, 'e', 0xcfcbbd, 0x4f6470, 1.2, 2.1); U.sign(-0.42, gy(-2, -17) + 2.32, -17, 'e', 1.4, 0.26, '경비실', { bg: '#2b4a5e' });
    { const y = gy(1, -14.4); b(0.6, y, -14.4, 0.4, 1.1, 0.4, 0xc08a28, true, PAINT); for (let i = 0; i < 6; i++) U.beam([0.8 + i * 1.05, y + 1.0 + i * 0.55, -14.4], [1.85 + i * 1.05, y + 1.55 + i * 0.55, -14.4], 0.11, i % 2 ? 0xa5432e : 0xdcdcd2); U.post(9.6, -16.6, 'n', 1.7, 0.9, '일단 멈춤', { bg: '#c9a23a', fg: '#1f2326', sub: '모든 차량 검문' }); }

    /* ── 물탱크 탑 ── 다리 넷을 감고 오르는 층계, 난간 두른 바닥(11 m), 그 위의 물통 */
    { const x = 14.6, z = 8.6, y = gy(x, z), R = 2.7, H = 10.4, S = 0x6f7f86;
      const top = U.tower({ x: x, z: z, R: R, H: H, c: S, floor: 0x7d8a90 }).y;
      U.withT(PAINT, () => { U.cyl(x + 0.3, top + 0.0, z, 0.5, 0.5, 2.1, 8, S); for (const i of [-1, 1]) for (const j of [-1, 1]) b(x + 0.3 + i * 1.5, top, z + j * 1.5, 0.2, 2.1, 0.2, S, true); U.cyl(x + 0.3, top + 2.1, z, 2.5, 2.5, 0.25, 14, 0x5d6668); U.cyl(x + 0.3, top + 2.35, z, 2.75, 2.75, 4.1, 14, 0x9fb0b4); for (const h of [3.1, 5.2]) U.cyl(x + 0.3, top + h, z, 2.8, 2.8, 0.12, 14, 0x6f7f86); U.cyl(x + 0.3, top + 6.45, z, 2.95, 0.35, 1.25, 14, 0x55707c); U.cyl(x + 0.3, top + 7.7, z, 0.06, 0.04, 1.8, 5, 0x8b9294); });
      U.solid(x + 0.3 - 2.3, x + 0.3 + 2.3, top + 2.1, top + 6.5, z - 2.3, z + 2.3); U.ceil(x + 0.3, top + 2.1, z, 4.2, 4.2, 0x4a5458); U.sign(x + 0.3, top + 4.4, z - 2.86, 'n', 3.0, 1.3, '새벽', { bg: null, fg: '#24404e' }); U.sign(x + 0.3, top + 4.4, z + 2.86, 's', 3.0, 1.3, '새벽', { bg: null, fg: '#24404e' });
      U.loot(x + 3.4, z + 3.0, top, 3); b(x + 3.6, top, z - 3.3, 1.1, 0.8, 0.8, 0x59633f, true, T.wood); b(x - 1.4, top, z - 3.6, 1.6, 0.55, 0.5, C.SAND, true, T.dirt); U.foot(x - R, x + R, z - R, z + R); }

    /* ── 컨테이너 골목 ── */
    for (const q of [[-6.6, 18.4, false, 0], [-6.6, 24.8, false, 0], [-6.6, 24.8, false, 1], [-1.6, 21.4, false, 0], [-1.6, 21.4, false, 1], [1.0, 35.9, true, 0], [-6.6, 36.4, false, 0], [3.4, 31, false, 0], [3.4, 31, false, 1], [2.6, 39.8, true, 0], [-8.4, 41.6, true, 0], [-41.9, 20.4, false, 0], [-41.9, 20.4, false, 1], [-39.0, 20.0, false, 0], [16.4, -1.8, true, 0]]) U.container(q[0], q[1], q[2], q[3]);
    U.opencon(-1.6, 27.7, 's', CON[1]); U.opencon(3.4, 23.4, 'n', CON[0]); U.opencon(-30.6, 17.4, 'e', CON[2]); U.loot(-1.6, 27); U.loot(3.4, 24.4); U.loot(-31.6, 17.4);
    U.loot(-4.2, 39.4, undefined, 3);

    /* ── 마당: 짐차, 저울, 연료통, 잡동사니 ── */
    U.truck(-23.8, 12, 's', 'cargo', 0x3f6f8a, 3); U.truck(-36.2, 12.4, 's', 'cargo', 0xa8a39a, 0); U.truck(-5.4, 4.2, 'n', 'cargo', 0x8a4a34, 4); U.truck(9.8, 15.6, 'e', 'van', 0xb9b6aa); U.truck(-9.8, -8.2, 'e', 'pick', 0x5a6a50, 1);
    { const x = 4.4, z = 4.2, y = gy(x, z); b(x - 8.6, y - 0.04, z + 4.4, 3.2, 0.1, 7, 0x6d7274, false, PAINT); b(x - 6.4, y, z + 4.4, 0.5, 1.4, 0.4, 0x4f6470, true, PAINT); U.sign(x - 6.4, y + 1.1, z + 4.62, 's', 0.42, 0.3, '40t', { bg: '#1d2a22', fg: '#c9d27a' }); }      // 차 무게를 재는 저울
    { const y = gy(18.2, 17); U.withT(PAINT, () => U.tube([16.4, y + 1.35, 17.6], [16.4, y + 1.35, 13.9], 0.85, 0.85, 10, 0xc9c5b6, true)); for (const z of [14.5, 17]) b(16.4, y, z, 1.5, 0.6, 0.24, 0x8f8d84, true, T.concrete); U.solid(15.6, 17.2, y + 0.4, y + 2.15, 13.9, 17.6); b(14.6, y, 15.8, 0.6, 1.5, 0.45, 0xa5432e, true, PAINT); U.sign(15.53, y + 1.4, 15.8, 'w', 1.8, 0.5, '경유 · 화기 엄금', { bg: '#a5432e' }); }
    for (const q of [[-11.4, 14.8, 7, true], [-12, 18.4, 5, false], [-41.6, 21.2, 9, true], [5.8, 12.4, 6, false], [-9.2, -11.6, 4, true], [7.2, 35.4, 7, true]]) U.pallets(q[0], q[1], q[2], q[3]);
    for (const q of [[-12.6, -12.4, C.BLUE], [-12.0, -12.9, 0xa5432e], [-11.7, -12.1, C.BLUE], [12.4, 3.4, C.TEAL], [11.8, 3.9, C.RUST], [-37.8, 38.6, C.RUST], [-37.2, 39.2, C.BLUE], [9.2, 27.6, C.TEAL]]) U.drum(q[0], q[1], q[2]); U.lying(-10.6, -12.8, true, C.RUST); U.lying(8.3, 27.2, false, C.BLUE);
    U.tarp(1.6, 9.6, 2.4, 1.6, 1.3, 0x4a6076); U.tarp(-17.4, 18.6, 1.8, 2.4, 1.25, 0x6a6a4a); U.tarp(-28, 41, 3.0, 1.6, 1.4, 0x4a6076); U.tyres(6.8, 5.4, 4); U.tyres(7.6, 6, 2); U.tyres(-40.8, 11.6, 4); U.tyres(-11.2, 22.4, 3);
    U.jersey(-0.4, 14.6, true, 2); U.jersey(-22, 19.2, true, 2); U.jersey(5.4, -4.6, true, 1); U.jersey(-8.6, 6.4, false, 1); U.jersey(9.6, 1.0, false, 1);
    U.crate(-14.2, 14.4, 1.2, true); U.crate(-13, 13.8, 0.9, false); U.crate(5.4, 17.6, 1.1, true); U.crate(-34, 21, 1.1, false);
    U.loot(-5, -11.6); U.loot(-41, -1.8);
    { U.lamp(-10.6, 10.4, 's', 7.5); U.lamp(-43.6, 15.4, 'e', 7.5); U.lamp(8.4, 10.6, 'w', 7.5); }

    /* ── 담과 철망 ── 뚫린 곳이 여럿이다 */
    const cw = (x, z, len, ax) => { const n = Math.max(1, Math.round(len / 4)), s = len / n; for (let i = 0; i < n; i++) { const px = ax ? x + (i + 0.5) * s : x, pz = ax ? z : z + (i + 0.5) * s, lo = Math.min(gy(px - (ax ? s / 2 : 0), pz - (ax ? 0 : s / 2)), gy(px + (ax ? s / 2 : 0), pz + (ax ? 0 : s / 2))); b(px, lo - 0.3, pz, ax ? s - 0.02 : 0.2, 2.5, ax ? 0.2 : s - 0.02, C.shade(0xaaa598, 0.92 + r() * 0.12), true, T.concrete); b(px, lo + 2.2, pz, ax ? s : 0.3, 0.1, ax ? 0.3 : s, 0x8f8a7e, false, T.concrete); } };
    cw(-44, -17, 12, true); cw(-28, -17, 9, true); cw(-15.4, -17, 11, true); cw(-45, -17, 8, false); cw(-45, -4, 20, false);
    U.fence(-45, 16.4, 13, false, 'mesh'); U.fence(-45, 33, 11.6, false, 'mesh'); U.fence(-45, 44.8, 20, true, 'mesh'); U.fence(-21, 44.8, 14, true, 'mesh'); U.fence(-3, 44.8, 9, true, 'mesh'); U.fence(20.6, -4.4, 14, false, 'mesh'); U.fence(20.2, 13.6, 6, false, 'mesh'); U.fence(8.2, 21.6, 9, false, 'mesh');
    U.sign(-10, gy(-10, -17) + 1.3, -17.12, 'n', 6.4, 1.1, '새벽물류 재오름 창고', { bg: null, fg: '#38505c' }); U.sign(-23.4, gy(-23, -17) + 1.2, -17.12, 'n', 4, 0.8, '추락 · 충돌 주의', { bg: null, fg: '#8a4a2c' });
    U.sign(-27, A.y + 4.45, 8.7, 's', 5.6, 0.9, '제 1 창고', { bg: '#dfe2dc', fg: '#2f4a58', board: true }); U.sign(-13.98, F0 + 5.1, -6.6, 'e', 1.8, 1.8, '1', { bg: null, fg: '#2f4a58' });
    ['가', '나', '다', '라'].forEach((t, i) => U.sign([-36.2, -30.2, -23.8, -17.8][i] + 2.35, A.y + 2.6, 5.03, 's', 0.7, 0.7, t, { bg: '#c9a23a', fg: '#1f2326' })); U.sign(-23, B2.base + 3.95, 22.97, 'n', 4.4, 0.8, '제 2 창고', { bg: null, fg: '#5a3f30' }); U.sign(-28.8, B2.base + 1.8, 22.95, 'n', 1.8, 0.5, '출입 금지\n지붕 붕괴', { bg: '#a5432e' });
    const L = [[30.6, -30, 0], [-1.8, -19.8, 0], [-27, -19.4, 0], [-47.4, -20.6, 0]].map((q) => U.pole(q[0], q[1], 8, q[2])); U.wires(L.slice(1), 0.7);
    for (const q of [['broad', -48, 10, 1.1], ['pine', -47, -10, 1.1], ['pine', 24, -27, 1.2], ['dead', -10.4, 32.6, 1], ['reed', -42, 40, 1], ['reed', -9.4, 35.4, 0.9], ['reed', 18.6, 3, 1], ['broad', 12, 30, 1.1]]) U.plant.apply(null, q);
    U.car(5, -9.6, 0); U.car(-14.6, 21, 0.2); U.car(11.4, 24.4, 0.3);
    U.weeds(2222, 46, [['reed', 14, 0.8], ['flower', 4, 0.9]]); U.done(); G.tex(prev);
  });
})();
