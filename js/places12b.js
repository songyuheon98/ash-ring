/* 잿빛 고리 · places12b — 언덕 꼭대기의 송신탑과 화산 밑의 유황 광산 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, MET = T.plaster;      // MET 칠한 쇠: 강판 무늬(T.steel)는 골이 깊어 컨테이너·쓰레기통·철판 바닥에만 쓴다

  /* ══ 송신탑 ══ 45 m 철탑이 섬 어디서나 보인다. 탑 안의 나선 층계로 9.8 m와 19.6 m의 두 발판에 오른다.
     남쪽 송신소 본관(2층), 동쪽 발전실, 접시 안테나 셋, 북서쪽 둔덕의 관측 초소, 군데군데 뚫린 울타리 */
  G.place(function () {
    const P = G.poiById.mast;
    if (!P) return;
    const K = G.kit12(P), prev = G.tex(MET), mx = 9, mz = -4, OR = 0xc05a26, WH = 0xd6d4ca, IRON = 0x5d6669;
    const hw = (h) => (h < 20 ? 3.2 - h * 0.03 : h < 38 ? 2.6 - ((h - 20) / 18) * 1.9 : 0.7), LV = [0, 4.9, 9.8, 14.7, 19.6, 23.4, 27, 30.4, 33.4, 36, 38.2, 40.4];
    /* 네 다리와 엇갈린 살. 주황과 흰 띠가 번갈아 선다 */
    G.tex(T.concrete); for (const a of [-3.2, 3.2]) for (const b of [-3.2, 3.2]) K.box(mx + a, -1.2, mz + b, 1.3, 1.6, 1.3, 0x8f8b80);
    G.tex(MET);
    for (let i = 0; i + 1 < LV.length; i++) {
      const y0 = LV[i], y1 = LV[i + 1], a = hw(y0), b = hw(y1), c = i % 2 ? WH : OR, t = i < 4 ? 0.26 : 0.17, th = i < 4 ? 0.11 : 0.075;
      for (const s of [-1, 1]) for (const q of [-1, 1]) K.beam(mx + s * a, y0 + (i ? 0 : 0.3), mz + q * a, mx + s * b, y1, mz + q * b, t, c);
      for (const s of [-1, 1]) {
        K.beam(mx - a, y0 + 0.3, mz + s * a, mx + b, y1, mz + s * b, th, c); K.beam(mx + s * a, y0 + 0.3, mz + a, mx + s * b, y1, mz - b, th, c);
        if (i < 9) { K.beam(mx + a, y0 + 0.3, mz + s * a, mx - b, y1, mz + s * b, th, c); K.beam(mx + s * a, y0 + 0.3, mz - a, mx + s * b, y1, mz + b, th, c); }
        K.beam(mx - b, y1, mz + s * b, mx + b, y1, mz + s * b, th, c); K.beam(mx + s * b, y1, mz - b, mx + s * b, y1, mz + b, th, c);
      }
      if (i < 5) for (const s of [-1, 1]) for (const q of [-1, 1]) K.sol(mx + s * a - 0.16, mx + s * a + 0.16, y0, y1, mz + q * a - 0.16, mz + q * a + 0.16);
    }
    K.cyl(mx, 40.4, mz, 0.24, 0.14, 5, 6, OR); K.cyl(mx, 45.4, mz, 0.05, 0.03, 2.4, 4, WH); K.cyl(mx, 45.3, mz, 0.3, 0.3, 0.4, 6, 0xc23a22);
    for (const h of [41.2, 42.6, 44]) { K.beam(mx - 1.2, h, mz, mx + 1.2, h, mz, 0.08, WH); K.beam(mx, h + 0.4, mz - 1.2, mx, h + 0.4, mz + 1.2, 0.08, WH); }
    for (const q of [[25.2, 1, 0.3], [28.8, -0.6, 1], [31.8, 0.2, -1]]) { const l = Math.hypot(q[1], q[2]); K.dish(mx + (q[1] / l) * 2.2, q[0], mz + (q[2] / l) * 2.2, q[1], q[2], 0.05, 0.95, 0xcfd1cb, 8); }

    /* 나선 층계: 네 면을 돌며 한 바퀴에 9.8 m 오른다. 디딤판만 있어 안팎으로 내다보인다 */
    const HS = 1.62, SWD = 1.05, RN = (HS * 2 - SWD) / 7;
    for (let f = 0; f < 8; f++) {
      const s = f % 4, y0 = f * 2.45 + 0.02, dir = [[1, 0], [0, 1], [-1, 0], [0, -1]][s], cr = [[-1, -1], [1, -1], [1, 1], [-1, 1]][s];
      for (let i = 0; i < 7; i++) { const e = SWD / 2 + (i + 0.5) * RN, x = mx + cr[0] * HS + dir[0] * e, z = mz + cr[1] * HS + dir[1] * e; K.box(x, y0 + 0.35 * (i + 1) - 0.1, z, dir[0] ? RN + 0.03 : SWD, 0.1, dir[0] ? SWD : RN + 0.03, i % 2 ? 0x757c7e : IRON); }
      const ex = mx + cr[0] * HS + dir[0] * (HS * 2), ez = mz + cr[1] * HS + dir[1] * (HS * 2); K.slab(ex, y0 + 2.45 - 0.12, ez, SWD, 0.12, SWD, 0x757c7e, 0x4a4f52);
      const ox = -dir[1] * -0.52, oz = dir[0] * -0.52;      // 바깥쪽 손잡이
      K.beam(mx + cr[0] * HS + ox, y0 + 1.0, mz + cr[1] * HS + oz, ex + ox, y0 + 3.45, ez + oz, 0.05, 0x8a7a3a);
    }
    /* 아래 발판: 탑 둘레를 한 바퀴 도는 통로. 남쪽과 서쪽에는 철판을 대어 몸을 숨길 수 있다 */
    const ring = (y, a, b, c) => { G.tex(T.steel); for (const q of [[0, -(a + b) / 2, b * 2, b - a], [0, (a + b) / 2, b * 2, b - a], [-(a + b) / 2, 0, b - a, a * 2], [(a + b) / 2, 0, b - a, a * 2]]) K.slab(mx + q[0], y - 0.14, mz + q[1], q[2], 0.14, q[3], c, 0x4a4f52); G.tex(MET); };
    ring(9.8, 2.16, 4.3, 0x7d8486); for (const s of [-1, 1]) { K.rail(mx - 4.3, mz + s * 4.3, mx + 4.3, mz + s * 4.3, 9.8, 0x8a7a3a, 1.05, 2.9); K.rail(mx + s * 4.3, mz - 4.3, mx + s * 4.3, mz + 4.3, 9.8, 0x8a7a3a, 1.05, 2.9); }
    G.tex(MET); K.box(mx - 1.9, 9.8, mz + 4.2, 2.6, 1.25, 0.07, 0x6b7a72); K.box(mx - 4.2, 9.8, mz - 1.6, 0.07, 1.25, 2.4, 0x6b7a72); K.box(mx + 3.2, 9.8, mz - 3.4, 0.9, 1.5, 0.7, 0x8f9a9c); K.box(mx - 3.4, 9.8, mz + 1.2, 0.7, 0.5, 0.7, 0x4f6b46);
    K.loot(mx + 3.3, mz + 2.4, 9.8, 2); K.loot(mx - 1.4, mz - 3.3, 9.8, 0);
    /* 위 발판: 장비함과 작은 지붕. 탑에서 가장 멀리 보인다 */
    ring(19.6, 2.16, 3.7, 0x7d8486); K.slab(mx + 0.55, 19.46, mz + 0.55, 3.2, 0.14, 3.2, 0x757c7e, 0x4a4f52); for (const s of [-1, 1]) { K.rail(mx - 3.7, mz + s * 3.7, mx + 3.7, mz + s * 3.7, 19.6, 0x8a7a3a, 1.05, 2.5); K.rail(mx + s * 3.7, mz - 3.7, mx + s * 3.7, mz + 3.7, 19.6, 0x8a7a3a, 1.05, 2.5); }
    G.tex(MET); K.box(mx + 0.9, 19.6, mz + 0.9, 1.7, 1.9, 0.8, 0x8f9a9c); K.box(mx + 1.7, 19.6, mz - 1.2, 0.8, 1.2, 1.3, 0x55707a); K.box(mx - 3.6, 19.6, mz + 2.2, 0.07, 1.25, 2.2, 0x6b7a72); K.loot(mx - 0.8, mz + 3.1, 19.6, 3); K.loot(mx + 3.1, mz + 0.6, 19.6, 3);
    /* 당김줄과 닻 */
    for (const q of [[-21, -17, 34], [27, -23, 34], [27, 16, 34], [-13, 20, 34]]) { const g = K.g(q[0], q[1]); G.tex(T.concrete); K.box(q[0], g - 0.6, q[1], 1.5, 1.5, 1.5, 0x8f8b80); G.tex(MET); K.beam(mx, q[2], mz, q[0], g + 0.8, q[1], 0.05, 0x3a4044); K.beam(mx, 20.6, mz, q[0], g + 0.8, q[1], 0.05, 0x3a4044); }

    /* 송신소 본관: 1층 기계실, 2층 숙직실과 조정실 */
    const H = K.bld({ x: 4, z: 12.6, w: 15, d: 8.6, n: 2, h: 3.3, wall: 0xaaa69a, base: 0x4c6268, trim: 0x3f4a4e, roofC: 0x575c5c, stair: 'se', split: true, doors: [{ s: 'n', c: -4.2, w: 2.2, h: 2.4 }, { s: 'w', c: -1.6 }, { s: 'n', c: 5.0 }, { s: 'n', c: 3.75, w: 1.3, f: 1, gap: true }], win: { w: 1.7, h: 1.25, sill: 1.0, gap: 3.7, sides: 'nsw' }, loot: 0, use: ['work', 'office'] });
    K.loot(-1.8, 11.2); K.loot(9.4, 10.6, undefined, 2); K.loot(-1.4, 13.2, H.fy(1), 2); K.loot(9.8, 11.4, H.fy(1), 0); K.loot(6.4, 13.4, H.fy(1), 3);
    K.sign('재오름 송신소', H.x + 0.2, H.y + 2.62, H.z0, 'n', 4.6, 0.62, '#26373d', '#e9e4d2', { board: true }); K.sign('관계자 외 출입 금지', H.x0, H.y + 1.75, 14.6, 'w', 2.6, 0.42, '#d8b23a', '#1f1f1f');
    { const q = G.indoor(true), y = H.fy(0); G.tex(MET); for (const x of [-1.9, -0.7, 0.5]) { K.box(x, y, 15.9, 1.05, 2.05, 0.75, 0x5f6d70); K.box(x, y + 1.35, 15.51, 0.8, 0.4, 0.03, 0x1f2a2c, false); K.box(x - 0.2, y + 0.9, 15.51, 0.3, 0.12, 0.03, 0xd2a83a, false); } G.indoor(q); }
    /* 2층 문에서 탑 쪽으로 나가는 짧은 난간 다리와 바깥 층계 */
    K.perch(H.x + 3.75, H.y + 3.3, H.z0 - 1.05, 3.2, 2.1, 0x757c7e, 'sw'); K.rail(H.x + 2.15, H.z0 - 2.1, H.x + 2.15, H.z0 - 1.2, H.y + 3.3, 0x8a7a3a, 1, 3); K.stair(H.x + 2.15 - K.run(0, H.y + 3.3), H.z0 - 0.6, 'e', 0, H.y + 3.3, 1.1, 0x757c7e);
    G.tex(MET); K.dish(H.x0 + 3, H.top + 1.7, 13.4, -0.7, 0.8, 0.8, 1.5, 0xc6c9c4, 10); K.cyl(H.x0 + 3, H.top, 13.4, 0.12, 0.12, 1.5, 6, IRON); G.tex(T.concrete); K.box(6.8, H.top, 11.2, 2.0, 1.1, 1.3, 0x9a968c); K.box(2.3, H.top, 15.2, 1.2, 0.9, 1.2, 0x8f8b80); K.loot(4.6, 12.4, H.top, 2);

    /* 발전실과 기름통 */
    const GN = K.bld({ x: 15.4, z: 4.6, w: 5.6, d: 5.2, n: 1, h: 3, wall: 0x7a8274, base: 0x5a5f56, trim: 0x44483f, tex: T.ribbed, roof: 'shed', roofC: 0x4a5254, stair: false, doors: [{ s: 'w', c: 0.3, w: 2.2, h: 2.4 }, { s: 'n', c: 1.4, w: 1.1 }], win: { w: 1.1, h: 0.7, sill: 1.7, gap: 2.4, sides: 'se' }, loot: 0, furnish: false, use: 'work', chimney: false });
    { const q = G.indoor(true), y = GN.fy(0); G.tex(MET); K.box(15.6, y, 5.9, 2.6, 0.35, 1.2, 0x3d4244); K.box(15.6, y + 0.35, 5.9, 2.4, 0.95, 1.0, 0x8a6a2c); K.cyl(15.0, y + 1.3, 5.9, 0.12, 0.12, 1.5, 6, 0x3a3634); K.box(17.6, y, 6.4, 0.5, 1.5, 0.9, 0x6f7d72); G.indoor(q); } K.loot(14.2, 3.4); K.loot(17.2, 3.4, undefined, 2);
    K.sign('위험 고압', GN.x0, GN.y + 2.44, 4.9, 'w', 1.5, 0.4, '#d8b23a', '#1c1c1c'); G.tex(MET); K.cyl(17.2, 2.9, 6.4, 0.13, 0.13, 1.6, 6, 0x3a3634);
    { const g = K.g(16.6, 9.2); K.box(16.6, g + 0.55, 9.2, 3.4, 1.25, 1.25, 0x8a4f30); K.box(16.6, g + 0.7, 9.2, 3.5, 0.95, 1.05, 0x9a5a36, false); for (const s of [-1.2, 1.2]) K.box(16.6 + s, g - 0.2, 9.2, 0.3, 0.8, 1.3, 0x77736a); } K.barrel(19.2, 9.0, 0x8a4f30); K.barrel(19.6, 9.7, 0x3a5f7a); K.barrel(18.9, 9.8, 0x5a5f60);
    /* 본관에서 탑으로 가는 굵은 전선 받침 */
    G.tex(MET); for (const z of [0.6, 4, 7.4]) for (const s of [-0.35, 0.35]) K.box(9.9 + s, 0, z, 0.1, 2.75, 0.1, IRON, false); K.slab(9.9, 2.75, 4.1, 0.9, 0.12, 8.2, 0x6d7478, 0x4a4f52); for (const s of [-0.25, 0, 0.25]) K.box(9.9 + s, 2.87, 4.1, 0.14, 0.12, 8.2, 0x23282b, false);

    /* 접시 안테나 둘과 받침, 전선 얼레, 컨테이너, 모래주머니 */
    for (const q of [[-5.2, -11.6, -0.75, 0.55, 0.75, 3.1], [17.2, -12.4, 0.8, -0.5, 0.65, 2.5]]) { const g = K.g(q[0], q[1]); G.tex(T.concrete); K.box(q[0], g - 0.8, q[1], 2.4, 1.6, 2.4, 0x8f8b80); G.tex(MET); K.cyl(q[0], g + 0.8, q[1], 0.42, 0.3, 1.9, 8, 0x7d8486); K.sol(q[0] - 0.3, q[0] + 0.3, g + 0.8, g + 2.7, q[1] - 0.3, q[1] + 0.3); K.dish(q[0] + q[2] * 0.5, g + 3.0, q[1] + q[3] * 0.5, q[2], q[3], q[4], q[5], 0xcfd1cb, 14); K.loot(q[0] + 1.9, q[1] + 1.4, undefined, 0); }
    K.cont(-10.8, -1.5, false); K.loot(-8.7, -1.2); G.tex(T.wood); for (const q of [[17.4, -1.6], [18.7, -0.8]]) { K.cyl(q[0], K.g(q[0], q[1]), q[1], 0.75, 0.75, 0.12, 10, 0x8a6a45); K.cyl(q[0], K.g(q[0], q[1]) + 0.12, q[1], 0.42, 0.42, 0.7, 8, 0x23282b); K.cyl(q[0], K.g(q[0], q[1]) + 0.82, q[1], 0.75, 0.75, 0.12, 10, 0x8a6a45); K.sol(q[0] - 0.62, q[0] + 0.62, K.g(q[0], q[1]), K.g(q[0], q[1]) + 0.94, q[1] - 0.62, q[1] + 0.62); }
    K.bags(-3.4, 1.4, 3.1, false); K.bags(2.0, 1.2, 3.1, true); K.crate(11.2, -11.8, 1.15, true); K.crate(4.6, -9.4, 1.05); K.crate(4.8, -8.4, 0.75); K.wreck(14.4, -7.8, false, 0x5b6c4e, 'van'); K.bags(20.4, -4.2, 3.7, false); K.loot(19.2, -4.4);

    /* 둔덕의 관측 초소와 그리로 오르는 돌층계 */
    const kx = -14.6, kz = -22.6, kg = K.g(kx, kz);
    G.tex(T.stone); { const g = Math.max(K.g(kx - 1.9, kz - 1.9), K.g(kx + 1.9, kz + 1.9), K.g(kx + 1.9, kz - 1.9), K.g(kx - 1.9, kz + 1.9)) + 0.05; K.box(kx, g - 1.2, kz, 4.4, 1.25, 4.4, 0x6f6b62); K.deck(kx - 2.2, kx + 2.2, kz - 2.2, kz + 2.2, g + 0.05); G.tex(T.concrete); for (const q of [[0, -1.95, 4.2, 0.3, 1.05], [0, -1.95, 4.2, 0.3, 0], [-1.95, 0, 0.3, 3.6, 0], [1.95, -0.6, 0.3, 2.4, 0]]) if (!q[4]) K.box(kx + q[0], g + 0.05, kz + q[1], q[2], 1.05, q[3], 0x8f8b80); for (const a of [-1.95, 1.95]) for (const b of [-1.95, 1.95]) K.box(kx + a, g, kz + b, 0.34, 2.3, 0.34, 0x8f8b80); K.slab(kx, g + 2.3, kz, 4.8, 0.3, 4.8, 0x77736a, 0x8d897e); K.foot(kx - 2.2, kx + 2.2, kz - 2.2, kz + 2.2); K.loot(kx - 0.8, kz - 0.7, undefined, 3); K.loot(kx + 0.8, kz + 1.0); }
    K.bags(kx + 5.4, kz + 1.2, 3.1, false); K.bags(kx - 0.6, kz + 5.2, 3.7, true); void kg;
    for (let i = 0; i < 7; i++) { const x = -8.6 - i * 0.2, z = -13.2 - i * 0.95; G.tex(T.stone); K.gb(x, -0.6, z, 1.7, 0.66, 0.7, 0x857f74, false); }

    /* 울타리(뚫린 데가 여럿)와 들머리의 초소·차단기 */
    K.fence(-6, 19.4, 19, 19.4, 2.1, 0x6d7a74, [3, 6]); K.fence(23.4, -15, 23.4, 15, 2.1, 0x6d7a74, [2, 7, 8]); K.fence(-1, -17.6, 21, -17.6, 2.1, 0x6d7a74, [1, 5]); K.fence(-16.6, -10, -16.6, 3, 2.1, 0x6d7a74, [2]);
    K.booth(-15.8, 6.2, 0xc4c0b2, 0x4c6268); G.tex(MET); K.gb(-13.6, 0, 8.6, 0.3, 1.1, 0.3, 0x4a4f52); K.beam(-13.6, K.g(-13.6, 8.6) + 1.0, 8.6, -10.2, K.g(-13.6, 8.6) + 3.4, 12.2, 0.12, 0xd6d4ca);
    K.sign('전파 주의', mx - 3.3, 1.5, mz + 3.4, 's', 1.3, 0.5, '#d8b23a', '#1c1c1c', { board: true }); K.sign('재오름 송신탑', mx + 1.1, 10.02, mz + 4.38, 's', 3.6, 0.72, '#e9e4d2', '#26373d', { board: true }); K.sign('10 m', mx - 4.42, 9.98, mz + 1.6, 'w', 1.6, 0.7, '#e9e4d2', '#26373d', { board: true }); K.sign('20 m', mx - 3.82, 19.78, mz - 1.4, 'w', 1.6, 0.7, '#e9e4d2', '#26373d', { board: true });
    K.gas(-3.8, 9.6, false, 0.02); K.bags(-13.4, 0.2, 2.5, true);
    K.loot(-12.8, -4.4); K.loot(20.6, 11.4); K.loot(1.4, -13.8, undefined, 2); K.lamp(-6.6, 6.2, 1, 0); K.lamp(15.0, -0.7, 0, -1); K.car(-3.4, 5.4, 1.57); K.car(-9.6, 8.6, 0.9);
    for (const q of [['pine', -22, -8, 0.9], ['pine', -7, -27, 0.8], ['dead', 22, 21, 0.9], ['pine', 28, 2, 0.8], ['pine', 4, 25, 0.9]]) K.plant(q[0], q[1], q[2], q[3]);
    for (const q of [[-4.6, 17.4, 1.6, 0.6], [22, 11.6, 1.4, 0.5], [6, -16.6, 1.8, 0.6]]) K.ash(q[0], q[1], q[2], q[3]);
    G.tex(prev);
  });
  G.on('groundmask', (g, V, k) => {
    const P = G.poiById.mast; if (!P) return;
    g.fillStyle = 'rgb(0,60,235)'; g.fillRect(V(P.x + 3), V(P.z - 10), 13 * k, 17 * k);
  });

  /* ══ 유황 광산 ══ 화산 비탈을 깎은 터. 북쪽 벼랑 밑으로 지붕 덮인 갱도 회랑이 지나고, 서쪽 비탈은 누렇게 물든 채굴 단이다.
     선별장(3층)의 꼭대기에서 컨베이어 다리를 건너 광석 저장고 위로 갈 수 있다. 가운데 권양탑, 동쪽 권양기실, 남쪽 제련소와 굴뚝, 서쪽 씻는 집 */
  G.place(function () {
    const P = G.poiById.mine;
    if (!P) return;
    const K = G.kit12(P), prev = G.tex(MET), SUL = 0xb89416, SUL2 = 0x9c8224, RUST = 0x7a4a30, IRON = 0x565d60, TIM = 0x5d4732, CONC = 0x8a857a;

    /* 갱도 회랑: 북쪽은 막힌 옹벽, 남쪽은 기둥 사이가 트였다. 지붕은 벼랑으로 이어져 위로도 지나다닌다 */
    const gx0 = -11, gx1 = 11, gz0 = -25.7, gz1 = -21.2;
    G.tex(T.concrete);
    K.box(0, -0.4, gz0, gx1 - gx0, 3.85, 0.4, CONC); K.slab(0, 3.45, -25, gx1 - gx0 + 0.8, 0.35, 8.8, 0x77736a, 0x6d695f);
    for (let i = 0; i <= 8; i++) { const x = gx0 + 0.3 + i * 2.675; K.box(x, -0.4, gz1, 0.55, 3.85, 0.55, i % 2 ? CONC : 0x948e82); if (i < 8 && [1, 4, 6].indexOf(i) >= 0) K.box(x + 1.34, -0.4, gz1, 2.15, 1.4, 0.3, 0x807b70); K.deco(x, 3.1, (gz0 + gz1) / 2, 0.35, 0.35, 4.2, 0x6d695f); }
    G.tex(T.wood); for (const x of [-9.4, 5.3]) for (let j = 0; j < 4; j++) K.box(x + 1.33 * 0, 0.2 + j * 0.62, gz1, 2.15, 0.5, 0.09, j % 2 ? 0x6d543a : 0x7a6044, true);
    G.tex(T.rock); for (const q of [[-8, -25.6, 2.6, 1.3], [-3.5, -26.6, 3.4, 1.7], [2.5, -26.2, 2.4, 1.1], [7.6, -26.4, 3.6, 1.8], [-6, -22.6, 1.1, 0.7]]) K.box(q[0], 3.7, q[1], q[2], q[3] * 0.55, q[3], 0x55504a);
    K.loot(-1.6, -23.4, 3.8, 0);
    { const q = G.indoor(true);
      G.tex(T.wood); K.box(1.4, 0, gz0 + 0.3, 3.4, 2.8, 0.25, 0x1a1613, false); for (const s of [-1.5, 1.5]) K.box(1.4 + s, 0, gz0 + 0.45, 0.3, 2.9, 0.3, TIM); K.box(1.4, 2.7, gz0 + 0.45, 3.5, 0.32, 0.32, TIM); for (const h of [0.5, 1.2, 1.9]) K.box(1.4, h, gz0 + 0.42, 2.9, 0.26, 0.08, 0x7a6044, false); K.beam(-0.1, 0.4, gz0 + 0.5, 2.9, 2.4, gz0 + 0.5, 0.2, 0x7a6044, 0.07);
      G.tex(MET); for (let i = 0; i < 5; i++) { K.box(-9 + i * 4.5, 3.05, -23.4, 0.3, 0.24, 0.3, i % 2 ? 0x3a3a36 : 0xf1e2a8, false); } K.box(0, 3.2, -24.7, 21.6, 0.12, 0.12, 0x23282b, false); G.tex(T.rock); K.cyl(-6.6, 0, -24.4, 1.2, 0.3, 0.8, 7, SUL2); K.box(7.2, 0, -24.9, 1.5, 0.8, 1.0, 0x55504a);
      G.indoor(q); }
    K.sign('제1갱  막힘', 1.4, 2.3, gz0 + 0.62, 's', 2.4, 0.42, '#d8b23a', '#1c1c1c'); K.sign('낙석 조심', gx1 + 0.42, 3.48, -23.2, 'e', 2.4, 0.3, null, '#e6dfca');
    K.rails(-11.6, -22.7, 13, -22.7); K.cart(-3.4, -22.7, true, SUL); K.cart(6.8, -22.7, true, 0); K.cart(9.0, -22.7, true, SUL); K.loot(-8, -23.9); K.loot(3.6, -24.6, undefined, 2); K.foot(gx0, gx1, -28, gz1);

    /* 선별장: 3층 골함석 건물 */
    const C = K.bld({ x: -13, z: -11, w: 10.5, d: 9.4, n: 3, h: 3.4, wall: 0x86704a, base: 0x6f6a60, trim: 0x3f3a32, tex: T.ribbed, roof: 'gable', roofC: 0x5f3f2e, stair: 'nw', doors: [{ s: 's', c: -2.4, w: 2.6, h: 2.7 }, { s: 'e', c: 1.5, w: 1.4 }, { s: 'w', c: 2 }, { s: 's', c: 3.2, w: 2.0, h: 2.35, f: 2, gap: true }], win: { w: 1.7, h: 1.2, sill: 1.05, gap: 3.4, sides: 'nswe' }, loot: 2, tier: 0, use: 'work', extras: false, chimney: false });
    K.sign('선별장', C.x - 0.6, C.y + 5.84, C.z1, 's', 3.0, 0.82, null, '#f4e8ba'); K.sign('재오름 유황', C.x1, C.y + 6.9, -11, 'e', 5.0, 0.92, null, '#f4e8ba');      // 창과 층 띠 사이의 빈 벽
    { const q = G.indoor(true); G.tex(MET); K.box(-14.2, C.fy(1), -9.6, 2.4, 1.5, 2.0, 0x5d6669); K.cyl(-14.2, C.fy(1) + 1.5, -9.6, 1.0, 0.5, 0.7, 8, RUST); K.box(-14.2, C.fy(2), -9.4, 1.7, 1.2, 1.7, 0x5d6669); G.tex(T.rock); K.cyl(-14.2, C.fy(2) + 1.2, -9.4, 0.8, 0.2, 0.4, 7, SUL); G.indoor(q); }

    /* 컨베이어 다리: 선별장 3층에서 저장고 위로 내려가는 지붕 덮인 통로. 옆 창으로 내다보고 쏠 수 있다 */
    const bx = C.x + 3.2, by1 = 5.7, z0 = C.z1, z1 = 9.95, y0 = C.fy(2) - 0.02, n = 7, sg = (z1 - z0) / n, yA = (z) => y0 + ((by1 - y0) * (z - z0)) / (z1 - z0);
    for (let i = 0; i < n; i++) {
      const zc = z0 + (i + 0.5) * sg, y = yA(zc); G.tex(MET);
      K.slab(bx, y - 0.16, zc, 2.7, 0.16, sg + 0.02, 0x6d6a5e, 0x46443e); K.box(bx + 0.72, y, zc, 0.95, 0.72, sg + 0.02, 0x4a4640); if (i % 2) K.box(bx + 0.72, y + 0.72, zc, 0.6, 0.16, sg * 0.7, SUL, false);      // 벨트와 그 위의 광석
      G.tex(T.ribbed); for (const s of [-1, 1]) { K.box(bx + s * 1.36, y - 0.16, zc, 0.09, 1.22, sg + 0.02, 0x86704a); if ((i + (s > 0 ? 1 : 0)) % 3 !== 1) K.box(bx + s * 1.36, y + 1.75, zc, 0.09, 0.65, sg + 0.02, 0x7a6644, false); else K.box(bx + s * 1.36, y + 1.0, zc, 0.09, 1.4, sg + 0.02, 0x86704a); }
      G.tex(MET); for (const s of [-1, 1]) K.box(bx + s * 1.36, y + 1.0, zc - sg / 2, 0.12, 1.45, 0.12, IRON, false);
    }
    G.tex(T.roof); { const a = yA(z0) + 2.4, b = yA(z1) + 2.4; K.quad([bx - 1.6, a, z0], [bx - 1.6, b, z1], [bx, b + 0.5, z1], [bx, a + 0.5, z0], 0x5f3f2e, true); K.quad([bx + 1.6, b, z1], [bx + 1.6, a, z0], [bx, a + 0.5, z0], [bx, b + 0.5, z1], 0x5f3f2e, true); }
    G.tex(MET); for (const z of [-1.4, 4.6]) { const y = yA(z) - 0.2; for (const s of [-1, 1]) { K.beam(bx + s * 1.9, 0, z, bx + s * 1.15, y, z, 0.24, RUST); K.sol(bx + s * 1.7 - 0.2, bx + s * 1.7 + 0.2, 0, y - 1, z - 0.15, z + 0.15); } K.beam(bx - 1.7, 1.6, z, bx + 1.3, y - 0.4, z, 0.12, RUST); K.beam(bx + 1.7, 1.6, z, bx - 1.3, y - 0.4, z, 0.12, RUST); }

    /* 광석 저장고: 다리 여섯 위의 콘크리트 통 셋. 밑으로 궤도가 지난다 */
    const sx = -10.2, sz = 13;
    G.tex(T.concrete); for (const x of [-4.7, 0, 4.7]) for (const z of [-2.7, 2.7]) K.box(sx + x, -0.4, sz + z, 0.8, 3.1, 0.8, CONC);
    K.slab(sx, 2.7, sz, 10.4, 0.5, 6.4, 0x807b70, 0x6d695f); for (const s of [-1, 1]) K.box(sx, 3.2, sz + s * 3.05, 10.38, 2.44, 0.28, s < 0 ? CONC : 0x918b7f); for (const x of [-5.03, -1.7, 1.7, 5.03]) K.box(sx + x, 3.2, sz, 0.3, 2.44, 5.8, CONC);
    G.tex(T.rock); for (const x of [-3.4, 0, 3.4]) K.box(sx + x, 3.2, sz, 3.1, x ? 2.1 : 1.5, 5.8, x ? SUL : SUL2);
    G.tex(MET); for (const x of [-3.4, 0, 3.4]) { K.cyl(sx + x, 1.95, sz, 0.35, 0.85, 0.75, 4, RUST, 0.785); }
    K.slab(sx, 5.58, sz - 1.9, 10.4, 0.12, 2.4, 0x6d6a5e, 0x46443e); K.slab(sx - 3.35, 5.58, sz + 1.2, 3.7, 0.11, 3.78, 0x6d6a5e, 0x46443e);      // 위를 건너는 철판
    K.rail(sx - 5.2, sz + 3.1, sx + 5.2, sz + 3.1, 5.7, 0x8a7a3a, 1, 2.6); K.rail(sx + 5.2, sz - 3.1, sx + 5.2, sz + 3.1, 5.7, 0x8a7a3a, 1, 3.1); K.rail(sx - 5.2, sz - 0.6, sx - 5.2, sz + 3.1, 5.7, 0x8a7a3a, 1, 3.6); K.rail(sx - 5.2, sz - 3.1, sx - 1.2, sz - 3.1, 5.7, 0x8a7a3a, 1, 4);
    G.tex(MET); K.box(sx - 3.9, 5.7, sz + 1.8, 1.4, 1.3, 1.1, 0x5d6669); K.loot(sx - 3.6, sz - 1.9, 5.7, 3); K.loot(sx + 3.9, sz - 1.5, 5.7, 0);
    { const g = K.g(sx - 6.25, sz + 5.2); K.stair(sx - 6.25, sz - 1.2 + K.run(g, 5.7), 'n', g, 5.7, 1.2, 0x6d6a5e); } K.slab(sx - 5.95, 5.54, sz - 1.9, 1.5, 0.15, 1.5, 0x6d6a5e, 0x46443e);
    K.sign('유황 저장고', sx, 3.9, sz + 3.2, 's', 4.6, 1.0, null, '#3a3018'); K.rails(sx, 2, sx, 24, 0); K.cart(sx, 11.6, false, SUL2, undefined, 0); K.cart(sx, 19.2, false, 0, undefined, 0); K.foot(sx - 5.2, sx + 5.2, sz - 3.2, sz + 3.2); K.loot(sx - 2.4, sz + 1.6);

    /* 권양탑: 수직갱 위의 목·철 탑. 중간 발판은 회랑 지붕에서 층계로 건너온다 */
    const hx = 3.6, hz = -11.8;
    G.tex(T.concrete); for (const q of [[0, -2.1, 4.6, 0.4], [0, 2.1, 1.4, 0.4, -1.6], [0, 2.1, 1.4, 0.4, 1.6], [-2.1, 0, 0.4, 3.8], [2.1, 0, 0.4, 3.8]]) K.box(hx + q[0] + (q[4] || 0), -0.2, hz + q[1], q[2], 1.25, q[3], CONC);
    G.tex(MET); K.box(hx, 0.02, hz, 3.8, 0.06, 3.8, 0x24211f, false); for (let i = 0; i < 6; i++) K.deco(hx - 1.6 + i * 0.64, 0.06, hz, 0.1, 0.05, 3.8, 0x4a4640); K.box(hx + 0.7, 0.1, hz - 0.8, 1.7, 2.3, 1.7, RUST); K.box(hx + 0.7, 0.6, hz + 0.07, 1.3, 1.3, 0.04, 0x2a2624, false); K.loot(hx - 1.0, hz + 0.9, undefined, 2);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { K.beam(hx + a * 2.7, 0, hz + b * 2.7, hx + a * 1.5, 14.4, hz + b * 1.5, 0.32, TIM); K.sol(hx + a * 2.55 - 0.2, hx + a * 2.55 + 0.2, 0, 5.4, hz + b * 2.55 - 0.2, hz + b * 2.55 + 0.2); }
    for (const h of [[0.2, 2.68, 5.2, 2.27], [5.4, 2.25, 9.8, 1.88], [9.8, 1.88, 14.2, 1.52]]) for (const s of [-1, 1]) { const a = h[1], b = h[3]; K.beam(hx - a, h[0], hz + s * a, hx + b, h[2], hz + s * b, 0.15, RUST); K.beam(hx + a, h[0], hz + s * a, hx - b, h[2], hz + s * b, 0.15, RUST); K.beam(hx + s * a, h[0], hz - a, hx + s * b, h[2], hz + b, 0.15, RUST); K.beam(hx - b, h[2], hz + s * b, hx + b, h[2], hz + s * b, 0.18, TIM); K.beam(hx + s * b, h[2], hz - b, hx + s * b, h[2], hz + b, 0.18, TIM); }
    for (const b of [-1, 1]) { K.beam(hx + 1.5, 14.2, hz + b * 1.4, hx + 9.2, 0, hz + 7.2 + b * 1.1, 0.34, TIM); } K.beam(hx + 5.3, 7.2, hz + 2.0, hx + 5.3, 7.2, hz + 5.2, 0.2, TIM); for (const b of [-1, 1]) K.sol(hx + 8.7, hx + 9.5, 0, 1.6, hz + 6.7 + b * 1.1, hz + 7.5 + b * 1.1);
    K.slab(hx, 14.3, hz, 4.2, 0.16, 4.2, 0x6d5a44, 0x4a3d2e); K.wheel(hx + 0.4, 16.2, hz - 0.7, 1.6, true, 0x2f3436, 12); K.wheel(hx + 0.4, 16.2, hz + 0.7, 1.6, true, 0x2f3436, 12); for (const z of [-1.3, 0, 1.3]) { K.beam(hx - 1.2, 14.4, hz + z, hx + 0.4, 16.2, hz + z, 0.16, TIM); K.beam(hx + 2, 14.4, hz + z, hx + 0.4, 16.2, hz + z, 0.16, TIM); }
    G.tex(T.roof); K.quad([hx - 2.4, 17.9, hz - 2.3], [hx - 2.4, 17.9, hz], [hx + 2.6, 17.9, hz], [hx + 2.6, 17.9, hz - 2.3], 0x5f3f2e, true); K.quad([hx - 2.4, 17.9, hz], [hx - 2.4, 17.5, hz + 2.3], [hx + 2.6, 17.5, hz + 2.3], [hx + 2.6, 17.9, hz], 0x5f3f2e, true); G.tex(MET); for (const a of [-2, 2.2]) for (const b of [-2, 2]) K.beam(hx + a, 14.4, hz + b, hx + a, 17.9, hz + b, 0.12, TIM);
    for (const b of [-0.7, 0.7]) { K.beam(hx + 0.6, 17.7, hz + b, 18.4, 3.2, -2.4 + b, 0.05, 0x23282b); K.beam(hx - 1.1, 16, hz + b, hx + 0.7, 2.4, hz - 0.8, 0.05, 0x23282b); }
    /* 중간 발판(5.4 m)과 회랑 지붕에서 오는 층계 */
    G.tex(T.wood); for (const q of [[0, -2.9, 6.8, 1.0], [0, 2.9, 6.8, 1.0], [-2.9, 0, 1.0, 4.8], [2.9, 0, 1.0, 4.8]]) K.slab(hx + q[0], 5.26, hz + q[1], q[2], 0.14, q[3], 0x7a6044, 0x4a3d2e); K.rail(hx - 3.4, hz + 3.4, hx + 3.4, hz + 3.4, 5.4, 0x8a7a3a, 1, 3.4); K.rail(hx + 3.4, hz - 3.4, hx + 3.4, hz + 3.4, 5.4, 0x8a7a3a, 1, 3.4); K.rail(hx - 3.4, hz - 3.4, hx - 3.4, hz + 3.4, 5.4, 0x8a7a3a, 1, 3.4); K.rail(hx + 0.8, hz - 3.4, hx + 3.4, hz - 3.4, 5.4, 0x8a7a3a, 1, 2.6);
    K.stair(hx - 0.6, -20.7, 's', 3.8, 5.4, 1.3, 0x6d6a5e); K.slab(hx - 0.6, 5.25, -16.9, 1.3, 0.14, 3.6, 0x7a6044, 0x4a3d2e); K.rail(hx - 1.25, -18.7, hx - 1.25, -15.2, 5.4, 0x8a7a3a, 1, 3.4); K.rail(hx + 0.05, -18.7, hx + 0.05, -15.2, 5.4, 0x8a7a3a, 1, 3.4); K.loot(hx + 2.9, hz + 1.4, 5.4, 2);

    /* 권양기실: 두 오솔길 사이 */
    const W = K.bld({ x: 18.6, z: -2, w: 7.4, d: 6.2, n: 1, h: 3.8, wall: 0xa06c54, base: 0x7d5244, trim: 0x3f3a32, tex: T.stone, roof: 'gable', roofC: 0x4d5355, stair: false, doors: [{ s: 'w', c: 0.2, w: 1.8, h: 2.5 }, { s: 'e', c: -1 }], win: { w: 1.4, h: 1.3, sill: 1.1, gap: 3.1, sides: 'ns' }, loot: 1, furnish: false, use: 'work', chimney: false });
    K.sign('권양기실', W.x0, W.y + 2.75, -1.8, 'w', 2.2, 0.5, '#2f3a3d', '#e6dfca', { board: true });
    { const q = G.indoor(true), y = W.fy(0); K.wheel(18.8, y + 1.3, -3.4, 1.1, true, 0x4a4f52, 10); K.wheel(18.8, y + 1.3, -2.4, 1.1, true, 0x4a4f52, 10); G.tex(MET); K.box(18.8, y, -2.9, 1.6, 1.0, 1.5, RUST); K.box(18.8, y + 1.0, -2.9, 1.2, 0.8, 0.9, 0x23282b, false); K.box(20.9, y, -0.2, 0.8, 1.4, 1.5, 0x5f6d70); K.box(17.2, y, 0.4, 1.4, 0.9, 0.6, 0x6d5a44); G.indoor(q); }

    /* 제련소: 벽돌 건물과 굴뚝, 유황 덩이를 쌓은 마당 */
    const S = K.bld({ x: 6.2, z: 17.4, w: 13, d: 9, n: 2, h: 3.4, wall: 0xa06c54, base: 0x7d5244, trim: 0x3f3a32, tex: T.stone, roof: 'gable', roofC: 0x4d5355, rh: 2.6, stair: 'sw', doors: [{ s: 'n', c: -2.6, w: 2.6, h: 2.7 }, { s: 'e', c: -1.4 }, { s: 'w', c: -1.6 }], win: { w: 1.6, h: 1.4, sill: 1.0, gap: 4.1, sides: 'nse' }, loot: 2, use: ['work', 'store'], extras: false, chimney: false });
    K.sign('제련소', 7.6, S.y + 2.85, S.z0, 'n', 2.8, 0.75, '#e0c65a', '#2a2418', { board: true });
    { const q = G.indoor(true), y = S.fy(0); G.tex(T.stone); K.box(10.9, y, 20.4, 2.2, 1.7, 2.0, 0x55352a); K.box(9.77, y + 0.4, 20.4, 0.05, 0.8, 0.9, 0xd8791e, false); G.tex(MET); K.cyl(10.9, y + 1.7, 20.4, 0.4, 0.4, 1.5, 8, 0x3f3a38); G.indoor(q); }
    { const x = 14.7, z = 19.6, g = K.g(x, z); G.tex(T.stone); K.box(x, g - 0.8, z, 3.2, 3.0, 3.2, 0x5d3a2c); K.cyl(x, g + 2.2, z, 1.3, 0.8, 23, 10, 0x7a4a38); G.tex(T.plaster); K.cyl(x, g + 24.0, z, 0.86, 0.84, 1.3, 10, SUL2); K.cyl(x, g + 19.6, z, 0.98, 0.94, 0.9, 10, SUL2); K.sol(x - 1, x + 1, g + 2, g + 25, z - 1, z + 1); G.tex(MET); K.box(13.0, S.y + 4.6, z, 1.6, 0.8, 0.8, 0x4a4640, false); }
    G.tex(T.rock); for (const q of [[-1.6, 5.4, 2.1, 1.7], [1.5, 7.4, 1.7, 1.3], [-24.2, 16.4, 2.2, 1.5]]) { const g = K.g(q[0], q[1]); K.cyl(q[0], g - 0.1, q[1], q[2], q[2] * 0.18, q[3], 9, SUL, q[0]); K.sol(q[0] - q[2] * 0.6, q[0] + q[2] * 0.6, g, g + q[3] * 0.55, q[1] - q[2] * 0.6, q[1] + q[2] * 0.6); K.sol(q[0] - q[2] * 0.3, q[0] + q[2] * 0.3, g, g + q[3] * 0.85, q[1] - q[2] * 0.3, q[1] + q[2] * 0.3); }
    const blocks = (x, z, a, b, h) => { const g = K.g(x, z); G.tex(T.wood); K.box(x, g, z, a + 0.1, 0.14, b + 0.1, 0x7a6044, false); G.tex(T.plaster); K.box(x, g + 0.14, z, a, h, b, SUL); K.box(x + 0.1, g + 0.14 + h, z, a * 0.62, 0.42, b * 0.9, 0xc2a02a); };
    blocks(13.6, 10.6, 2.2, 1.3, 0.85); blocks(10.6, 9.4, 1.3, 1.3, 1.3); blocks(-3.6, 21.4, 1.4, 2.4, 0.85); blocks(-4.6, 1.2, 1.4, 1.4, 0.9); K.loot(12.2, 11.8); K.loot(-2.4, 8.6);

    /* 씻는 집: 갱에서 나온 이들이 재와 유황을 씻던 곳. 천장에는 옷 바구니가 매달려 있다 */
    const B = K.bld({ x: -22.4, z: 8.6, w: 9.4, d: 7.4, n: 1, h: 3.2, wall: 0xc4beaa, base: 0x5a7a80, trim: 0x55564e, roofC: 0x5c5f5d, stair: false, parapet: 0.4, doors: [{ s: 'e', c: 1.4 }, { s: 'n', c: -2.4 }], win: { w: 1.5, h: 0.8, sill: 1.6, gap: 3.0, sides: 'swe' }, loot: 0, furnish: false, use: 'bare' });
    K.sign('씻는 집', B.x1, B.y + 2.5, 7.2, 'e', 2.4, 0.55, '#e6e2d4', '#274a55', { board: true }); K.tank(-24.8, B.top, 9.8, 0.9, 1.3, 0x3f6f9a); K.loot(-19.6, 6.6); K.loot(-24.9, 10.3, undefined, 2);
    { const q = G.indoor(true), y = B.fy(0); G.tex(T.plaster); for (let i = 0; i < 4; i++) { K.box(-26.6 + i * 1.25, y, 11.1, 0.09, 1.9, 1.7, 0x9fb5b5); if (i < 3) { K.box(-26.0 + i * 1.25, y + 2.1, 11.75, 0.06, 0.1, 0.4, 0x8f9a9c, false); K.box(-26.0 + i * 1.25, y + 0.01, 11.1, 1.0, 0.03, 1.4, 0x7d9496, false); } } G.tex(MET); for (let i = 0; i < 5; i++) K.box(-23.6 + i * 0.62, y, 5.35, 0.58, 1.85, 0.46, i % 2 ? 0x5a7076 : 0x64797d); G.tex(T.wood); K.box(-20.9, y + 0.4, 10.2, 2.4, 0.08, 0.4, 0x8a6a45, false); K.sol(-22.1, -19.7, y, y + 0.48, 10, 10.4); for (let i = 0; i < 5; i++) { K.deco(-25 + i * 1.2, y + 2.4, 8.2, 0.02, 0.6, 0.02, 0x3a3a36); K.deco(-25 + i * 1.2, y + 2.1, 8.2, 0.4, 0.3, 0.4, [0x5b7fa6, 0x8a7a5a, 0x7a4a30][i % 3]); } G.indoor(q); }

    /* 채굴 단: 서쪽 비탈을 깎은 두 단. 유황에 물든 돌과 말리는 판, 돌층계 */
    K.plat(-31, -1.3, 8.4, 11.4, 2.1, 0x857444, T.rock); K.plat(-39, -2, 8.8, 12, 4.4, 0x7d6c40, T.rock);
    G.tex(T.plaster); for (const q of [[-30.2, -5.1, 4.4, 2.7, 2.1], [-29.2, 2.1, 3.0, 2.9, 2.1], [-40.6, -5.2, 4.6, 4.4, 4.4]]) { K.box(q[0], q[4], q[1], q[2], 0.05, q[3], SUL, false); for (const s of [-1, 1]) { K.box(q[0], q[4], q[1] + (s * q[3]) / 2, q[2] + 0.2, 0.24, 0.18, 0x6d5a44, false); K.box(q[0] + (s * q[2]) / 2, q[4], q[1], 0.18, 0.24, q[3], 0x6d5a44, false); } }
    G.tex(T.stone); for (const q of [[-27.05, -5.1, 0.5, 3.8], [-27.05, 1.9, 0.5, 5.0], [-31, 4.15, 7.6, 0.5]]) K.box(q[0], 2.1, q[1], q[2], 0.75, q[3], 0x6e6750); for (const q of [[-34.85, -3.9, 0.5, 8.2], [-34.85, 3.3, 0.5, 1.4], [-39.2, 3.75, 8.2, 0.5]]) K.box(q[0], 4.4, q[1], q[2], 0.75, q[3], 0x6e6750);
    K.steps(-26.8 + 0.34 * 9, -1.9, 'w', 0.0, 2.1, 2.2, 0x7a7358); K.steps(-34.6 + 0.34 * 9, 1.4, 'w', 2.1, 4.4, 2.2, 0x7a7358);
    K.box(-33.9, 2.1, -5.4, 1.1, 1.1, 1.1, 0xa8834f); K.box(-28, 2.1, -1.9 + 1.9, 0.9, 0.9, 0.9, 0xa8834f); K.cart(-33.2, -3.2, false, SUL, undefined, 2.1); K.loot(-31.4, -1.4); K.loot(-37.0, -5.6, undefined, 2);
    { G.tex(T.wood); const g = 4.4, x = -40.6, z = 0.8; for (const a of [-1.5, 1.5]) for (const b of [-1.3, 1.3]) K.box(x + a, g, z + b, 0.16, 2.4, 0.16, TIM, false); K.box(x, g, z - 1.3, 3.2, 1.9, 0.1, 0x6d543a); K.box(x - 1.5, g, z, 0.1, 1.9, 2.6, 0x6d543a); G.tex(T.roof); K.slab(x, g + 2.4, z, 3.8, 0.14, 3.4, 0x5f3f2e, 0x4a3d2e); K.loot(x - 0.2, z - 0.2, undefined, 2); K.foot(x - 1.6, x + 1.6, z - 1.4, z + 1.4); G.tex(MET); K.box(x + 0.9, g, z - 0.8, 0.9, 1.0, 0.6, 0x5a7076); }
    /* 단 옆 벼랑에 드러난 누런 광맥 */
    G.tex(T.rock); for (const q of [[-36.4, -9.6, 3.2, 1.1], [-30.4, -9.2, 2.4, 0.9], [-43.8, -8.6, 2.6, 1.0], [-26.2, -11.4, 2.2, 1.0]]) { K.gb(q[0], -0.6, q[1], q[2], q[3] + 0.6, 1.5, SUL2); K.gb(q[0] + q[2] * 0.4, -0.6, q[1] + 0.8, q[2] * 0.5, q[3] * 0.6 + 0.6, 1.2, 0x5d5746); }
    for (const q of [[-22.6, -9.4, 1.8, 1.0], [-20.6, -1.6, 1.4, 0.8], [14.4, -19.4, 1.9, 1.1], [24.4, -9.6, 1.6, 0.9]]) { G.tex(T.rock); K.gb(q[0], -0.3, q[1], q[2] * 1.2, q[3] + 0.3, q[2], 0x5d5746); K.gb(q[0] + 0.5, -0.3, q[1] + 0.7, q[2] * 0.8, q[3] * 0.6 + 0.3, q[2] * 0.7, SUL2); }

    /* 땅에 스민 유황: 낮게 부푼 누런 자국 */
    G.tex(T.rock); for (const q of [[-0.6, 12.4, 2.6], [2.8, 4.0, 1.9], [-5.8, 6.2, 1.6], [-14.6, 21.4, 2.2], [-21.4, 15.4, 1.8], [9.6, 6.6, 1.5], [-6.0, -9.4, 1.7], [12.4, -15.6, 1.8], [-22.8, -4.6, 1.6]]) K.cyl(q[0], K.g(q[0], q[1]) - 0.03, q[1], q[2], q[2] * 0.45, 0.1, 9, q[2] > 1.8 ? 0xa88a20 : 0x94802c, q[0]);
    /* 갱도 회랑 바닥: 잔돌을 깔고 북쪽에 배수로 턱 */
    K.box(0, -0.35, -23.35, 21.4, 0.37, 4.0, 0x6d665a, false);
    K.jars(-17.0, 12.8, 3); K.gas(-17.4, 5.4, false);

    /* 마당의 잔것: 기름통, 모래주머니, 버려진 짐차, 울타리, 이정표 */
    K.wreck(23.4, 4.6, true, 0x8a6a2c, 'van'); K.barrel(16.4, 4.2, RUST); K.barrel(17.1, 4.5, 0x3a5f7a); K.barrel(16.7, 5.1, SUL2); K.crate(-5.2, -6.2, 1.2); K.crate(-5.0, -7.4, 0.9); K.crate(0.4, 24.6, 1.1); K.bags(-1.2, -4.8, 3.1, true); K.bags(12.7, 1.0, 3.1, false); K.stone(-17.6, 2.6, 6, true, 0x7a7566, 1.0); K.stone(-18.4, 16.4, 6, false, 0x7a7566, 1.0); K.dumpster(-14.6, 2.0, true, 0x5d6a4a);
    K.fence(17, 24, 27, 24, 1.9, 0x7a6644, [1, 3]); K.fence(-27, 21.4, -16, 21.4, 1.9, 0x7a6644, [2]); K.lamp(-3.2, -3.4, 1, 0); K.lamp(14.2, 7.8, -1, 0); K.car(21.6, 13.6, 0.6); K.car(-4.4, 26.6, 1.57);
    G.tex(T.wood); K.gb(24.6, 0, 11.2, 0.12, 2.3, 0.12, TIM, false); K.sign('유황 광산', 24.6, K.g(24.6, 11.2) + 1.75, 11.27, 's', 1.9, 0.5, '#6d543a', '#efe6c8', { board: 0x4a3a2c }); K.sign('유황 광산', 24.6, K.g(24.6, 11.2) + 1.75, 11.13, 'n', 1.9, 0.5, '#6d543a', '#efe6c8', { board: 0x4a3a2c });
    for (const q of [['dead', 27, -4, 1], ['dead', -20, 24, 0.9], ['dead', -46, 6, 1], ['pine', 32, 6, 0.9], ['pine', -30, 26, 1], ['dead', 12, 29, 0.8]]) K.plant(q[0], q[1], q[2], q[3]);
    for (const q of [[C.x0 - 0.4, -4.4, 1.6, 0.6], [13.4, 23.6, 1.6, 0.6], [-16.6, 6.2, 1.2, 0.4], [22.6, -6.2, 1.5, 0.5]]) K.ash(q[0], q[1], q[2], q[3]);
    G.tex(prev);
  });
  G.on('groundmask', (g, V, k) => {
    const P = G.poiById.mine; if (!P) return;
    g.filter = 'blur(' + (2 * k).toFixed(1) + 'px)'; g.fillStyle = 'rgb(120,20,0)'; g.fillRect(V(P.x - 26), V(P.z - 20), 48 * k, 44 * k); g.fillStyle = 'rgb(190,0,0)'; g.fillRect(V(P.x - 13), V(P.z - 27), 28 * k, 9 * k); g.filter = 'none';
  });
})();
