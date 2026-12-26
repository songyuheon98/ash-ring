/* 잿빛 고리 · places1a — 돌담 마을: 섬에서 가장 오래된 마을. 검은 돌담이 이어지는 고샅길을 따라 돌집(초가)과 회벽집 열아홉 채,
   세 갈래 길목에 큰 팽나무와 우물이 있는 마당, 구멍가게, 마을회관, 헛간과 텃밭. 이층집 지붕과 회관 옥상이 서로를 내려다본다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, PAINT = G.TEX.plaster;
  G.o1paint('village', (Q) => {
    Q.disc(-1.5, 15.5, 10, 'b', 190); Q.rect(-1, 12, -8, -4.4, 'b', 190); Q.rect(14, 29, -10.4, -4.4, 'b', 190);      // 돌을 깐 우물 마당, 가게와 회관 앞
    Q.disc(-1, 13, 14, 'g', 110, 3);
    Q.path([[-38, -20], [-16, -20.5], [0, -21.5], [16, -22.5], [30, -24.5], [46, -25]], 3.4, 'g', 110, 0.8);      // 뒷고샅
    Q.path([[-12, 22], [-20, 32], [-22, 44]], 3, 'g', 100, 0.8); Q.path([[-38, 14], [-38, 32]], 3, 'g', 100, 0.8);
    Q.rect(38, 60, 5, 29, 'b', 85, 1.2); Q.rect(-62, -46, 34, 52, 'b', 80, 1.2); Q.rect(0, 9, 41, 50, 'r', 40, 1);
  });

  G.place(function () {
    const U = G.o1('village', 1101), b = U.b, g = U.g, gy = U.gy, C = U.C, r = U.r, prev = G.tex(T.plaster);
    const CREAM = 0xe0d9c6, SKY = 0xb9c2bf, OCHRE = 0xcdb283, CLAY = 0xc09680, STONE = 0x99928a, OR = 0xb0683c, BL = 0x4a7391, SLATE = 0x5c666a, WIN = { gap: 4.3, w: 1.3, h: 1.15 };

    /* 초가지붕: 둥글게 부푼 짚 이엉을 새끼줄로 바둑판처럼 얽었다. 평지붕 돌집 위에 얹는다 */
    function thatch(B) {
      const cx = (B.x0 + B.x1) / 2 - U.P.x, cz = (B.z0 + B.z1) / 2 - U.P.z, hw = (B.x1 - B.x0) / 2 + 0.55, hd = (B.z1 - B.z0) / 2 + 0.55, y = B.top, c = 0x978a68;
      const L = [[0, -0.42], [-0.06, -0.02], [0.62, 0.62], [1.5, 1.12], [hd - 0.5, 1.42]], ring = (i) => { const a = hw - L[i][0], e = hd - L[i][0], h = y + L[i][1]; return [[cx - a, h, cz - e], [cx + a, h, cz - e], [cx + a, h, cz + e], [cx - a, h, cz + e]]; };
      U.withT(T.dirt, () => {
        for (let i = 0; i < L.length - 1; i++) { const p = ring(i), q = ring(i + 1); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; U.face(p[k], p[n], q[n], q[k], C.shade(c, 0.86 + i * 0.07 + (k % 2) * 0.04), [k === 1 ? 1 : k === 3 ? -1 : 0, 0.4, k === 2 ? 1 : k === 0 ? -1 : 0]); } }
        const t = ring(L.length - 1); U.face(t[0], t[1], t[2], t[3], C.shade(c, 1.1), [0, 1, 0]); const e = ring(0); U.face(e[0], e[1], e[2], e[3], 0x5a4a30, [0, -1, 0]);
      });
      U.withT(T.wood, () => {
        for (let x = -hw + 1.1; x < hw - 0.9; x += 1.35) for (const s of [-1, 1]) for (let i = 1; i < L.length - 1; i++) { if (Math.abs(x) > hw - L[i + 1][0]) continue; const z0 = cz + s * (hd - L[i][0]), z1 = cz + s * (hd - L[i + 1][0]); U.face([cx + x - 0.03, y + L[i][1] + 0.025, z0], [cx + x + 0.03, y + L[i][1] + 0.025, z0], [cx + x + 0.03, y + L[i + 1][1] + 0.025, z1], [cx + x - 0.03, y + L[i + 1][1] + 0.025, z1], 0x5f5238, [0, 1, 0]); }
        for (const i of [1, 2, 3]) for (const s of [-1, 1]) b(cx, y + L[i][1] - 0.01, cz + s * (hd - L[i][0]), (hw - L[i][0]) * 2, 0.05, 0.05, 0x5f5238, false);
      });
      for (let i = 0; i < 4; i++) { const m = [0, 0.62, 1.5, 2.3][i]; if (hd - m > 0.3) U.solid(cx - hw + m, cx + hw - m, y - 0.42, y + [0.1, 0.55, 0.98, 1.4][i], cz - hd + m, cz + hd - m); }
    }
    const hut = (o) => { const B = U.bld(Object.assign({ n: 1, h: 2.6, wall: STONE, trim: 0x5a4632, floor: 0x7a6548, tex: T.stone, roof: 'flat', parapet: 0, access: false, stair: false, extras: false, loot: 1, win: { gap: 4.4, w: 1.1, h: 0.95, sill: 1.0 }, use: 'farm' }, o)); thatch(B); return B; };
    /* 회벽집. 이층집은 위층 가운데에만 물자가 있고(up), 아래층은 down을 준 집에만 있다 */
    const home = (o) => { const B = U.bld(Object.assign({ n: 1, h: 2.9, roof: 'gable', win: WIN, use: 'home', extras: true, loot: o.n === 2 ? 0 : 1 }, o)); if (o.n === 2) { U.loot(o.x + (o.up || 0.8), o.z + 0.6, B.floorY(1)); if (o.down) U.loot(o.x + o.down, o.z + 0.8); } return B; };

    /* ── 집 ── 큰길 북쪽 줄 */
    const shop = home({ x: 6, z: -11.6, w: 10, d: 7.4, n: 2, wall: CREAM, base: 0x8fa39a, roofC: OR, shop: 's', stair: 'nw', doors: [{ s: 's', c: 3.6 }, { s: 'e', c: 1.4 }], use: ['shop', 'home'], down: -1.5 });
    const hall = U.bld({ x: 21.5, z: -15, w: 13, d: 9, n: 2, h: 3.1, wall: 0xc4c6bc, base: 0x9a7f68, trim: 0x54646a, roofC: 0x6d7a72, stair: 'ne', win: { gap: 3.2, w: 1.7, h: 1.3 }, doors: [{ s: 's', c: -1.6, w: 2.0 }, { s: 'w', c: 1.5 }], use: ['office', 'inn'], tier: 2 });
    home({ x: 36.5, z: -14, w: 7.6, d: 7, wall: OCHRE, roofC: BL, doors: ['s', { s: 'n', c: -1.5 }] });
    home({ x: 49, z: -18, w: 7.6, d: 8.6, n: 2, wall: CREAM, base: STONE, roofC: SLATE, stair: 'nw', doors: ['s', { s: 'e', c: 1.6 }] });
    hut({ x: -8.4, z: -12.2, w: 10, d: 6.2, doors: [{ s: 's', c: 1.2 }, { s: 'n', c: -2 }] });
    const inn = home({ roof: 'flat', x: -21.5, z: -11.5, w: 7.4, d: 8.4, n: 2, h: 2.9, wall: SKY, trim: 0xb9b4a6, roofC: 0x7a8a80, stair: 'ne', win: WIN, doors: [{ s: 's', c: -1 }, { s: 'w', c: 2 }], use: 'home' });
    /* 뒷고샅 북쪽 줄 */
    hut({ x: -28, z: -28, w: 9.6, d: 6.4, doors: ['s', { s: 'e', c: 0.8 }] });
    home({ x: -11, z: -29, w: 9, d: 7.8, n: 2, wall: CLAY, roofC: SLATE, stair: 'nw', doors: ['s', { s: 'e', c: 1.6 }] });
    home({ x: 7.5, z: -30, w: 8.2, d: 6.8, wall: CREAM, roofC: OR, doors: [{ s: 's', c: -1 }, { s: 'w', c: 1 }] });
    home({ roof: 'flat', x: 24, z: -34, w: 9, d: 7, n: 2, h: 2.9, wall: OCHRE, base: 0x7d776e, trim: 0xb9b4a6, roofC: 0x75706a, stair: 'nw', win: WIN, doors: ['s', { s: 'w', c: 1.4 }], use: 'home' });
    hut({ x: 40, z: -32, w: 9, d: 6.2, doors: ['s', { s: 'w', c: 0.6 }] });
    /* 서쪽 */
    home({ x: -51, z: 5, w: 8, d: 7, wall: SKY, base: STONE, roofC: OR, doors: ['e', { s: 'n', c: -1 }] });
    home({ x: -46.5, z: 23, w: 8, d: 9, n: 2, wall: CREAM, roofC: BL, stair: 'nw', doors: ['e', { s: 's', c: 1.6 }] });
    /* 남쪽: 마당 둘레 */
    hut({ x: -28.5, z: 26, w: 9.4, d: 6.4, doors: ['n', { s: 's', c: 2 }] });
    home({ x: -33, z: 43, w: 8.4, d: 7, wall: OCHRE, roofC: SLATE, doors: ['n', { s: 'e', c: 1 }] });
    const south = home({ roof: 'flat', x: -11.5, z: 34, w: 9.2, d: 8, n: 2, h: 2.9, wall: CREAM, base: 0x7f93a0, trim: 0x8d8f86, roofC: 0x6f7f78, stair: 'sw', win: WIN, doors: ['n', { s: 'e', c: -1 }], use: ['shop', 'home'], down: 1.5 });
    home({ x: 3.4, z: 35, w: 8, d: 7, wall: CLAY, base: STONE, roofC: OR, doors: ['n', { s: 'e', c: 1 }] });
    home({ x: 31.5, z: 14, w: 8, d: 9.4, n: 2, wall: SKY, base: 0xa39a86, roofC: SLATE, stair: 'ne', doors: ['w', { s: 's', c: -1.4 }] });
    hut({ x: 32, z: 32, w: 9, d: 6.4, doors: ['w', { s: 'n', c: 1.6 }] });

    /* ── 큰 팽나무와 우물 마당 ── 세 갈래 길목 */
    const tx = -1.5, tz = 15.5, ty = gy(tx, tz);
    U.withT(T.wood, () => {
      const BARK = 0x5a4c3e, top = [tx + 0.3, ty + 5.2, tz - 0.2];
      U.tube([tx, ty - 0.3, tz], [tx + 0.1, ty + 1.2, tz], 1.5, 0.95, 9, BARK); U.tube([tx + 0.09, ty + 0.95, tz], top, 0.99, 0.72, 9, BARK);      // 아랫동과 0.25 m 겹쳐 이음매가 벌어지지 않게 한다
      for (const q of [[-3.0, 7.9, 0.7, 0.42], [2.8, 8.1, 1.4, 0.42], [0.8, 8.6, -2.8, 0.4], [-0.6, 8.8, 2.8, 0.38], [0.6, 10.4, 0.4, 0.44]]) U.tube([top[0], top[1] - 0.8, top[2]], [tx + q[0], ty + q[1], tz + q[2]], q[3], 0.14, 6, BARK);
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; U.tube([tx + Math.cos(a) * 0.9, ty + 0.55, tz + Math.sin(a) * 0.9], [tx + Math.cos(a) * 2.1, ty - 0.1, tz + Math.sin(a) * 2.1], 0.34, 0.12, 5, BARK); }
    });
    U.plant('broad', tx, tz, 3.1);      // 가지와 잎은 숲의 나무와 같은 것을 크게 심는다
    U.solid(tx - 0.85, tx + 0.85, ty, ty + 7, tz - 0.85, tz + 0.85); G.footprints.push({ x0: U.P.x + tx - 1.2, x1: U.P.x + tx + 1.2, z0: U.P.z + tz - 1.2, z1: U.P.z + tz + 1.2 });
    U.cyl(tx, ty - 0.2, tz, 2.95, 2.85, 0.68, 12, 0x8a847c, T.stone); U.solid(tx - 2.8, tx + 2.8, ty, ty + 0.46, tz - 1.4, tz + 1.4); U.solid(tx - 1.4, tx + 1.4, ty, ty + 0.46, tz - 2.8, tz + 2.8); U.solid(tx - 2.1, tx + 2.1, ty, ty + 0.46, tz - 2.1, tz + 2.1);
    U.withT(T.dirt, () => U.tube([tx, ty + 1.75, tz], [tx, ty + 1.95, tz], 0.98, 0.98, 10, 0xa89468)); for (let i = 0; i < 7; i++) { const a = i * 0.9; b(tx + Math.cos(a) * 1.02, ty + 1.3, tz + Math.sin(a) * 1.02, 0.14, 0.5, 0.14, [0xd8d4ca, 0x3a5f8a, 0xb08a30][i % 3], false, T.plaster); }      // 나무에 두른 새끼줄과 헝겊
    for (const q of [[-6.6, 11.4], [3.8, 20.6]]) { g(q[0], 0.4, q[1], 2.2, 0.09, 1.6, 0x8a6a45, false, T.wood); for (const i of [-0.95, 0.95]) for (const j of [-0.65, 0.65]) g(q[0] + i, 0, q[1] + j, 0.12, 0.4, 0.12, 0x5a4632, false, T.wood); const y = gy(q[0], q[1]); U.solid(q[0] - 1.1, q[0] + 1.1, y, y + 0.49, q[1] - 0.8, q[1] + 0.8); }      // 평상
    /* 우물: 네모난 돌 테, 기둥 둘과 작은 지붕, 두레박 */
    { const x = 6.8, z = 9.4, y = gy(x, z); b(x, y - 0.1, z, 3.4, 0.2, 3.4, 0x7a756d, false, T.stone); for (const s of [-1, 1]) { b(x + s * 0.85, y, z, 0.32, 0.92, 2.02, 0x8f8982, true, T.stone); b(x, y, z + s * 0.85, 1.4, 0.92, 0.32, 0x8f8982, true, T.stone); b(x + s * 1.15, y, z, 0.13, 2.5, 0.13, 0x5a4632, true, T.wood); } b(x, y + 0.45, z, 1.4, 0.04, 1.4, 0x24343a, false, T.plaster); b(x, y + 1.95, z, 2.3, 0.12, 0.12, 0x6a5238, false, T.wood); U.gable(x, z, 2.6, 1.7, y + 2.45, 0.7, true, 0x5a4a38, T.wood, 0.2); b(x + 0.2, y + 1.0, z, 0.015, 0.95, 0.015, 0x2a2622, false); U.cyl(x + 0.2, y + 0.75, z, 0.13, 0.17, 0.28, 7, 0x7d6446, T.wood); U.foot(x - 1.2, x + 1.2, z - 1.1, z + 1.1); }
    /* 마을 이름돌과 돌탑, 알림판, 정류장 */
    U.withT(T.rock, () => { U.blob(-32.5, gy(-32.5, 0) + 0.8, 0, 0.85, 1.25, 0.5, 0x5f5b57, 0.12, 7); }); U.solid(-33.2, -31.8, gy(-32.5, 0), gy(-32.5, 0) + 1.8, -0.35, 0.35); U.sign(-32.5, gy(-32.5, 0) + 1.05, 0.56, 's', 1.0, 0.75, '돌담\n마을', { bg: null, fg: '#e8e2d0' });
    { const x = -39, z = -7, y = gy(x, z); U.withT(T.stone, () => { U.tube([x, y - 0.4, z], [x, y + 2.7, z], 1.35, 0.85, 9, 0x8b857e); U.tube([x, y + 2.7, z], [x, y + 3.3, z], 0.85, 0.2, 9, 0x97918a, true); }); U.withT(T.rock, () => U.blob(x, y + 3.6, z, 0.2, 0.42, 0.2, 0x77726c, 0.1, 6)); U.solid(x - 1, x + 1, y, y + 2.9, z - 1, z + 1); U.foot(x - 1.2, x + 1.2, z - 1.2, z + 1.2); }
    { const x = -9.4, z = 6.6, y = gy(x, z); for (const s of [-1, 1]) b(x + s * 1.05, y, z, 0.1, 2.3, 0.1, 0x5a4632, false, T.wood); b(x, y + 0.95, z, 2.1, 1.15, 0.08, 0x6a5a44, true, T.wood); b(x, y + 2.25, z, 2.7, 0.08, 0.7, SLATE, false, T.roof); U.sign(x, y + 1.88, z - 0.07, 'n', 1.9, 0.26, '마을 알림', { bg: '#3c4a3f' }); [['화산재 대피 안내\n종이 세 번 울리면\n회관 앞으로', '#e6dfc8', -0.62], ['잃어버린 개\n이름: 구름이', '#d9c98a', 0.05], ['감귤 공동 출하\n연기합니다', '#c9d2cc', 0.64]].forEach((q) => U.sign(x + q[2], y + 1.35, z - 0.07, 'n', 0.58, 0.66, q[0], { bg: q[1], fg: '#2a2620' })); }
    { const x = -0.6, z = -6.6, y = gy(x, z); b(x, y, z - 0.75, 2.8, 2.3, 0.1, 0x8fa0a0, true, T.concrete); for (const s of [-1, 1]) b(x + s * 1.35, y, z - 0.25, 0.1, 2.3, 1.0, 0x8fa0a0, true, T.concrete); b(x, y + 2.3, z - 0.1, 3.2, 0.12, 1.8, 0x3a6b94, true, T.roof); U.ceil(x, y + 2.3, z - 0.1, 3.2, 1.8, 0x9aa6a6); U.bench(x, z - 0.45, true, 2.2); U.sign(x, y + 2.05, z - 0.69, 's', 1.9, 0.36, '돌담 마을 정류장', { bg: '#234a68' }); U.sign(x + 0.85, y + 1.3, z - 0.69, 's', 0.5, 0.7, '첫차 06:10\n막차 20:40\n(운행 중단)', { bg: '#e2ddcb', fg: '#2a2620' }); }

    /* ── 가게와 회관 앞 ── */
    { const y = shop.y, z = -7.9; U.sign(4.2, y + 2.82, z + 0.06, 's', 5.2, 0.62, '동백상회', { bg: '#7c2f22', sub: '담배 · 연탄 · 얼음 · 낚시 미끼', board: true }); U.withT(T.dirt, () => { U.face([0.9, y + 2.48, z], [8.0, y + 2.48, z], [8.0, y + 2.05, z + 1.5], [0.9, y + 2.05, z + 1.5], 0x8f6a2e); }); for (const x of [1.0, 7.9]) b(x, y - 0.1, z + 1.42, 0.06, 2.2, 0.06, 0x6d7478, false, PAINT);
      b(2.0, y, z + 0.6, 1.5, 0.85, 0.7, 0xc9cdc9, true, T.plaster); b(2.0, y + 0.85, z + 0.6, 1.4, 0.05, 0.6, 0x3a4a55, false, PAINT); U.sign(2.0, y + 0.5, z + 0.96, 's', 1.2, 0.4, '얼음과자', { bg: '#2c5f86' });
      U.bins(6.6, z + 0.55, 2); U.bins(7.4, z + 0.5, 3); U.jars(12, z - 0.4, 1.3, 0.9); for (const q of [[4.3, 1.7], [5.2, 2.2]]) { g(q[0], 0, z + q[1], 0.42, 0.42, 0.42, 0x7c2f22, true, T.plaster); g(q[0], 0.42, z + q[1] + 0.19, 0.42, 0.42, 0.05, 0x7c2f22, false, T.plaster); } }
    { const y = hall.y, z = -10.5; U.sign(19.9, y + 3.0, z + 0.62, 's', 3.4, 0.52, '돌담 마을회관', { bg: '#e0dac6', fg: '#24323a', board: true }); U.flag(29.6, -9.2, 7.4); U.flag(30.9, -9.2, 6.6, 0xb08a30);
      { const x = 14.2, zz = -8.6, y0 = gy(x, zz); U.cyl(x, y0, zz, 0.12, 0.08, 9, 6, 0x7d8486, PAINT); U.solid(x - 0.1, x + 0.1, y0, y0 + 9, zz - 0.1, zz + 0.1); for (const s of [[1, 0], [-1, 0], [0, 1], [0, -1]]) U.withT(PAINT, () => U.tube([x + s[0] * 0.12, y0 + 8.3, zz + s[1] * 0.12], [x + s[0] * 0.75, y0 + 8.2, zz + s[1] * 0.75], 0.1, 0.32, 8, 0xb9b6a8)); }      // 확성기 기둥
      U.bench(24.6, z + 0.5, true, 2.4); U.pot(17.6, z + 0.4); U.pot(22.2, z + 0.4); b(26.8, y + 6.2, -17, 1.9, 1.4, 1.9, 0xc9a23a, true, T.roof); b(17.2, y + 6.2, -12.6, 2.2, 0.75, 0.5, 0x8d8f86, true, T.concrete); U.loot(19.5, -13.6, y + 6.2, 2); }
    U.sign(-11.5, south.y + 2.7, 29.92, 'n', 3.2, 0.5, '파란대문 이발소', { bg: '#2c4a6a', board: true }); for (let i = 0; i < 6; i++) b(-8.2, south.y + 1.3 + i * 0.16, 29.84, 0.18, 0.16, 0.18, [0xd8d4ca, 0x2f5d8a][i % 2], false, T.plaster);
    U.sign(-21.5, inn.y + 2.75, -7.22, 's', 2.4, 0.42, '구름 민박', { bg: '#4a5a4a' });

    /* ── 검은 돌담과 고샅 ── [x, z, 길이, x축 방향인가, 높이] */
    for (const w of [[-30, 1.8, 8.6, true], [-18.6, 1.8, 5.2, true], [-30.2, -16, 17.5, false], [-14.6, -17.6, 2.8, true, 1.3], [-8.8, -17.6, 3.4, true, 1.3], [-3, -17.6, 3.2, true, 1.3], [-14.8, -17.4, 6, false], [2, -18.2, 9.6, true, 1.35], [12.4, -23, 5, false], [15.4, -22.2, 3, true], [32, -19.6, 1.7, true, 1.3], [36.6, -19.6, 4, true, 1.3], [32, -19.4, 9, false], [44, -25, 9.4, true], [44.2, -22, 4.6, false], [54.4, -22, 4, false, 1.0], [54.4, -14.8, 3, false, 1.0],
      [-35, -22.4, 5, true, 1.3], [-24.5, -22.4, 8, true, 1.3], [-35.2, -34, 11.4, false], [-16.8, -33, 10.6, false, 1.3], [-14, -23.4, 2, true], [-9, -23.4, 6, true, 1.3], [-3, -33, 9.4, false], [2, -24.6, 3, true, 1.3], [8.4, -24.6, 7.6, true, 1.3], [16.2, -36, 11, false, 1.3], [19, -28.2, 3, true], [26, -28.2, 6, true], [32, -36, 7.6, false], [35, -27.4, 3, true], [41.6, -27.4, 6, true],
      [-43.4, -1.4, 7, false], [-57, 10.6, 12, true, 1.0], [-41.2, 15, 5.6, false], [-41.2, 24.6, 6, false, 1.3], [-52, 30.4, 5.4, true, 1.0], [-43, 30.4, 2.6, true, 1.0], [-34.6, 20.4, 4, true], [-27, 20.4, 5, true], [-34.8, 20.6, 10, false], [-22.4, 27, 10, false, 1.3], [-39.6, 37.6, 5, true], [-31, 37.6, 5, true], [-39.8, 37.8, 12, false], [-17.4, 27.6, 3, true], [-17.6, 27.8, 14, false], [-1.8, 30, 12, false, 1.3],
      [8.6, 28.6, 3.4, true], [26.4, 6.6, 11, true], [26, 21, 2.4, true, 1.3], [32, 21, 5, true, 1.3], [37.4, 7, 13.4, false], [26, 26.4, 3, false], [26.2, 37, 11.4, true], [38, 31, 23, true, 0.9], [38, 4, 22, true, 0.9], [60.6, 4, 27, false, 0.9], [-63, 33, 18, true, 0.9], [-1.6, 52, 12, true, 1.0]]) U.wall(w[0], w[1], w[2], w[3], w[4]);

    /* ── 마당 살림 ── */
    for (const q of [[-24, -3.6, 6.4, 4.4, 0], [-31, -33.6, 5, 2.6, 1], [12.2, -31, 3.6, 5.6, 2], [38.6, -23.2, 7, 4, 1], [-11, 43.4, 9.6, 6.4, 0], [4.4, 45.6, 9, 7, 2], [34.8, 24, 5.6, 4.2, 1]]) U.garden.apply(null, q);
    for (const q of [[-32, -9.2, 2.6, 1.4], [43.4, -36.2, 2.4, 1.3], [-20.4, 38, 2.4, 1.3], [-52, 14.6, 2.4, 1.3]]) U.jars.apply(null, q);
    U.laundry(-23.4, -25, 5, true); U.laundry(16.6, -31, 5.2, false); U.laundry(-55.5, 17.4, 5.5, true); U.laundry(39.4, 9.6, 5.6, false);
    for (const q of [[41, -12], [41, -11.5], [-26, 34], [10.1, -14.6], [36.1, 17.2], [-41.8, 26.4], [-2.6, -30.8]]) U.gas(q[0], q[1]);
    for (const q of [[-9, -8.4], [-5.6, -8.4], [34.8, -9.9], [38.4, -9.9], [1.4, 30.8], [5.4, 30.8], [-45.8, 3.2], [-45.8, 6.8], [26.8, 12.2], [26.8, 15.9]]) U.pot(q[0], q[1]);
    U.wood(-18.6, -26.6, 4, true, true); U.wood(-36.8, 26.4, 3.6, false, true); U.wood(31.6, -13.2, 3.2, false, false);
    /* 헛간 셋과 짐수레 자리 */
    U.house(-20.2, 21, 3.8, 3.4, 2.4, 'e', 0x7d6a52, 0x5f5a52, 1.4, 2.0, T.wood); U.house(46, -9, 3.6, 3.2, 2.4, 's', 0x77706a, 0x5d6668, 1.4, 2.0, T.ribbed); U.house(25.6, 43, 3.8, 3.6, 2.4, 'w', 0x7d6a52, 0x5a4a38, 1.4, 2.0, T.wood);
    { const x = -42.6, z = 35, y = gy(x, z); for (const i of [-1, 1]) for (const j of [-1, 1]) b(x + i * 1.9, y - 0.2, z + j * 2.4, 0.16, 2.6, 0.16, 0x5a4632, true, T.wood); U.gable(x, z, 4, 5, y + 2.35, 0.9, false, 0x6a5f50, T.ribbed); U.tarp(x + 0.4, z + 1.2, 2, 1.4, 1.0, 0x4a5f3a); U.drum(x - 1.1, z - 1.2, C.RUST); U.loot(x + 0.6, z - 1.2); }
    /* 경운기: 발동기, 손잡이, 짐수레 */
    { const x = 12.6, z = 24.2, y = gy(x, z); for (const s of [-1, 1]) { U.withT(T.roof, () => { U.tube([x + s * 0.42 - 0.09, y + 0.42, z - 1.6], [x + s * 0.42 + 0.09, y + 0.42, z - 1.6], 0.42, 0.42, 9, C.RUBBER, true); U.tube([x + s * 0.62 - 0.08, y + 0.32, z + 1.1], [x + s * 0.62 + 0.08, y + 0.32, z + 1.1], 0.32, 0.32, 8, C.RUBBER, true); }); U.beam([x + s * 0.22, y + 0.7, z - 1.4], [x + s * 0.34, y + 1.05, z - 0.3], 0.05, 0x33383b); } b(x, y + 0.5, z - 1.9, 0.5, 0.45, 0.9, 0xa5432e, true, PAINT); b(x, y + 0.42, z + 1.0, 1.2, 0.1, 2.0, 0x6a5238, true, T.wood); for (const s of [-1, 1]) b(x + s * 0.58, y + 0.52, z + 1.0, 0.05, 0.36, 2.0, 0x7d6446, true, T.wood); U.tarp(x, z + 1.2, 0.9, 1.2, 0.95, 0x8a7a50); }
    U.truck(43.5, 2.6, 'w', 'pick', 0x3a5f7a, 2); U.truck(-34.6, -16.8, 'n', 'pick', 0x8a8f8a, 1);
    U.crate(13.4, 27.6, 1.05, false); U.crate(-12.6, 24.2, 1.1, true); U.crate(-37, -3.6, 1.0, false); U.crate(24.4, -24, 1.0, true); U.crate(27.8, -7.2, 1.0, false); U.crate(-8.2, 18, 0.9, false);
    U.tarp(25.4, 23.6, 1.8, 1.4, 1.2, 0x6a5a3a); U.tyres(24.2, 9.4, 3); U.drum(23.6, 10.6, C.BLUE); U.drum(-37.4, -20.6, C.RUST); U.pallets(-14.2, 26.4, 4, true); U.drum(17.4, -24.6, C.TEAL);
    U.loot(43, 14.6); U.loot(9.4, 12.4);

    /* 마당과 고샅의 엄폐물: 짚가리, 감귤 상자, 파라솔 좌판, 손수레, 말리는 고추와 생선, 돌 화단 */
    const hay = (x, z, s) => { const y = gy(x, z); U.cyl(x, y - 0.1, z, 1.15 * s, 1.25 * s, 1.35 * s, 9, 0x8a7a50, T.dirt); U.cyl(x, y + 1.25 * s, z, 1.38 * s, 0.12, 1.1 * s, 9, 0x978a68, T.dirt); U.solid(x - 1.0 * s, x + 1.0 * s, y, y + 1.75 * s, z - 1.0 * s, z + 1.0 * s); };
    hay(-20.4, 36.8, 1); hay(-36.4, -21.6, 0.9); hay(46.4, -29.4, 1); hay(-37.6, 30.4, 1.05); hay(28.6, 24.2, 0.9); hay(13.6, -26, 0.85);
    const bed = (x, z, w, d) => { const y = gy(x, z); b(x, y - 0.1, z, w, 0.6, d, 0x8a847c, true, T.stone); b(x, y + 0.5, z, w - 0.4, 0.06, d - 0.4, 0x4a3a2c, false, T.dirt); const n = Math.round(w * d * 1.1); for (let i = 0; i < n; i++) U.veg(x + (r() - 0.5) * (w - 0.8), y + 0.54, z + (r() - 0.5) * (d - 0.8), 0.24, 0.24 + r() * 0.3, [0x4f7038, 0x5f7a3c, 0x9a6a78][i % 3], 4, i); };
    bed(-12.6, 12, 1.4, 5); bed(4.4, 25, 5, 1.3); bed(12, 15.6, 1.3, 4.4); bed(-4.4, 5.6, 4.6, 1.1); bed(27.6, -4.9, 3.4, 1);
    const fruit = (x, z, n, m) => { for (let i = 0; i < n; i++) { const h = m - (i % 2), y = gy(x + i * 0.62, z); for (let k = 0; k < h; k++) b(x + i * 0.62, y + k * 0.3, z, 0.58, 0.28, 0.42, [0xb0602c, 0x9a7a4a][(i + k) % 2], false, T.wood); b(x + i * 0.62, y + h * 0.3 - 0.02, z, 0.5, 0.06, 0.34, 0xc07a28, false, T.rock); } const y = gy(x, z); U.solid(x - 0.3, x + n * 0.62 - 0.3, y, y + m * 0.3, z - 0.21, z + 0.21); };
    fruit(-17.4, 18.2, 4, 4); fruit(2.2, 4.4, 4, 3); fruit(9.6, 20.4, 3, 4); fruit(32.6, -7.6, 4, 3);
    { const x = -7, z = 23.6, y = gy(x, z); U.table(x, z, 2.2, 1.0, 0.8); b(x + 1.3, y, z, 0.06, 2.6, 0.06, 0xb8b8ae, false, PAINT); U.cyl(x + 1.3, y + 2.2, z, 1.6, 0.05, 0.55, 8, 0x3a6b94, T.dirt); U.cyl(x + 1.3, y + 2.19, z, 0.05, 1.6, 0.01, 8, 0x2c4a66, T.dirt); for (const q of [-0.7, 0, 0.6]) b(x + q, y + 0.8, z, 0.44, 0.14, 0.6, [0xb0602c, 0x6a8a3a, 0xc9b08a][(q + 1) | 0], false, T.rock); }
    { const x = 15, z = -6.4, y = gy(x, z); b(x, y + 0.55, z, 2.1, 0.08, 1.1, 0x8a6a45, true, T.wood); for (const s of [-1, 1]) { b(x, y + 0.63, z + s * 0.53, 2.1, 0.28, 0.04, 0x7d6446, false, T.wood); U.withT(T.wood, () => U.tube([x + 0.1, y + 0.42, z + s * 0.6 - 0.04], [x + 0.1, y + 0.42, z + s * 0.6 + 0.04], 0.42, 0.42, 10, 0x5a4632, true)); U.beam([x - 1.0, y + 0.6, z + s * 0.35], [x - 2.1, y + 0.35, z + s * 0.35], 0.06, 0x7d6446); } U.tarp(x + 0.2, z, 1.3, 0.8, 1.1, 0x8f6a2e); }
    { const x = 0.4, z = -25.9, y = gy(x, z); for (const s of [-1.8, 1.8]) b(x + s, y, z, 0.09, 1.9, 0.09, 0x6a5238, false, T.wood); for (const h of [1.0, 1.45, 1.85]) { b(x, y + h, z, 3.6, 0.03, 0.03, 0x5a4632, false, T.wood); for (let i = 0; i < 8; i++) b(x - 1.5 + i * 0.43, y + h - 0.34, z, 0.13, 0.34, 0.03, i % 3 ? 0x8d8f86 : 0x6d7478, false, T.plaster); } }      // 생선 말리는 대
    U.truck(-9.2, 26.4, 'e', 'pick', 0x7a3a2c, 2);
    for (const q of [[-7.4, -6.6], [13.2, -8.2], [31.2, -10.2], [44.6, -12.4], [-16.8, -21.6], [3.2, -23.4], [20, -23.6], [36.4, -25.6], [-40, 18], [-23.6, 18.6], [27, 21.8], [8.2, 29.2], [-5.4, 28.6], [-36, 8.6]]) U.plant('flower', q[0], q[1], 1);
    for (const q of [[53, -27], [-54.6, 12.6], [-19.4, 1], [33, 39.4]]) U.plant('hedge', q[0], q[1], 1);

    /* ── 전봇대와 전선, 나무 ── */
    const L1 = [[-55.1, -17.9, 0], [-35.3, 0.1, 0], [-16.3, 3.8, 's'], [2.4, -5.2, 0], [27.6, 4.4, 'n'], [54, -10.6, 0]].map((q) => U.pole(q[0], q[1], 7.6, q[2])); U.wires(L1, 0.6);
    const L2 = [L1[4]].concat([[24.8, 26.8, 'w'], [9.6, 47, 0]].map((q) => U.pole(q[0], q[1], 7.4, q[2]))); U.wires(L2, 0.6);
    const L3 = [[0, -22.8, 's'], [30.8, -26.2, 0]].map((q) => U.pole(q[0], q[1], 7.2, q[2])); U.wires(L3, 0.7); U.wires([[L1[3][0], L1[3][1], L1[3][2]], L3[0]], 0.5);
    for (const q of [['mandarin', -24.6, 30.8, 1], ['mandarin', -25, 21.2, 0.9], ['camellia', -13.6, -6.4, 1.1], ['camellia', 11.8, 27.2, 1], ['broad', 53, 9, 1.1], ['camellia', 30.4, -17.8, 1], ['mandarin', -37.6, 41, 1], ['mandarin', -38, 45, 1], ['broad', -58, -4, 1.2], ['broad', 18, -41, 1.2], ['pine', -20, -39, 1.1], ['camellia', 43.4, -22, 1], ['broad', 24, 45, 1.2], ['mandarin', 30.8, -37.2, 1], ['camellia', 27.6, 28, 0.9]]) U.plant.apply(null, q);
    for (let i = 0; i < 26; i++) U.plant('crop', 40 + (i % 13) * 1.55, 12 + ((i / 13) | 0) * 9, 1);
    U.car(24.2, 17, 0); U.car(35.4, -8.2, Math.PI / 2); U.car(-42.4, 10.4, 0.3);
    U.weeds(1111, 52, [['flower', 12, 1], ['reed', 6, 0.8]]); U.done(); G.tex(prev);
  });
})();
