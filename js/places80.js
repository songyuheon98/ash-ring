/* 잿빛 고리 · places80 — 한가운데 장터: 섬의 읍내. 다섯 갈래 길이 만나는 곳에 시계탑 광장이 있고,
   북서쪽에 면사무소와 의원, 북동쪽에 은행·다방·오락실과 연립 두 동, 서쪽에 식당과 철물점, 남쪽에 장옥(큰 시장 건물)과 떡방앗간, 동쪽에 상가가 둘러선다 */
(function () {
  'use strict';
  const G = window.G, K = G.kit8, T = K.T;
  /* 벽 빛깔: 바랜 크림·청록·벽돌·황토·하늘·회색 */
  const CREAM = 0xb9a988, TEAL = 0x5f8580, BRICK = 0x84503c, OCHRE = 0xa87c3c, SKY = 0x7d97a3, GREY = 0x8b8a83, PINK = 0xa8806c, SAGE = 0x7f8c70, BASALT = 0x514f4c;
  const R_TILE = 0x7a3b24, R_BLUE = 0x2c5876, R_SLATE = 0x3e484d, R_GREEN = 0x2f564a;

  K.paint.push(['town', 'rgb(0,0,205)', 0.6, -3, -4, 30, 24], ['town', 'rgb(0,0,190)', 0.6, 4.5, -12.8, 34, -9.5], ['town', 'rgb(0,0,190)', 0.6, -21.5, -15, -4, -11.6], ['town', 'rgb(0,0,185)', 0.8, -5, 22, 35, 25.5], ['town', 'rgb(0,0,180)', 0.8, 30, 3, 42, 5.5], ['town', 'rgb(0,0,180)', 0.8, -28, -4, -13, -2]);

  K.place('town', function () {
    const B = (o) => K.bld(Object.assign({}, o, { win: o.win === false ? false : Object.assign({}, o.win, { gap: ((o.win && o.win.gap) || 3.7) * 1.7 }) })), Y = K.Y;
    /* ── 시계탑: 네 층을 올라 종루로 나간다. 광장 어디서나 보이고, 다섯 갈래 길이 모두 내려다보인다 ── */
    const t = B({ x: 13.5, z: 8.5, w: 6.4, d: 6.4, n: 4, h: 3.1, wall: 0x9a8f7a, base: BASALT, trim: 0xb7ad94, tex: T.stone, doors: ['s', { s: 'e', c: 1 }], win: { w: 1.1, h: 1.5, gap: 4 }, roofC: 0x5d5a54, stair: 'nw', use: ['store', 'office', 'store', 'bare'], extras: false, keep: [0, 2], tier: 2, canopy: false });
    const bx = K.bx, tx = K.X + 13.5, tz = K.Z + 8.5, top = t.top;
    for (const a of [-1, 1]) for (const b of [-1, 1]) bx(T.stone, tx + a * 2.95, top + 1.9, tz + b * 2.95, 0.6, 3.8, 0.6, 0x9a8f7a);
    for (const s of [-1, 1]) { bx(T.stone, tx, top + 3.65, tz + s * 2.95, 5.4, 0.5, 0.5, 0x9a8f7a, false); bx(T.stone, tx + s * 2.95, top + 3.65, tz, 0.5, 0.5, 5.4, 0x9a8f7a, false); }
    G.tex(T.roof); G.ceil(tx, top + 3.86, tz, 6.4, 6.4, 0x5a4a3a); G.cyl(tx, top + 3.86, tz, 5.05, 0.12, 3.6, 4, R_GREEN, Math.PI / 4); G.tex(T.steel); G.cyl(tx, top + 7.4, tz, 0.06, 0.02, 1.5, 5, 0x9a8a4a); bx(T.steel, tx + 0.35, top + 8.4, tz, 0.9, 0.26, 0.03, 0x9a8a4a, false);
    G.solid(tx - 3.4, tx + 3.4, top + 3.8, top + 4.4, tz - 3.4, tz + 3.4); G.solid(tx - 2, tx + 2, top + 4.4, top + 5.8, tz - 2, tz + 2);
    G.cyl(tx + 1.1, top + 2.3, tz + 1.2, 0.62, 0.34, 0.85, 10, 0x8a6f34); bx(T.wood, tx + 1.1, top + 3.3, tz + 1.2, 0.2, 0.3, 4.6, 0x4f3b28, false);      // 종
    const clock = { id: 'clock', px: 200, back: 0.16, rim: 0x4a4438, draw: (g, w, h) => {
      g.fillStyle = '#e9e1c9'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); const r = w * 0.45;
      g.lineWidth = w * 0.035; g.strokeStyle = '#2a2620'; g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.stroke();
      for (let i = 0; i < 12; i++) { g.save(); g.rotate((i / 12) * 6.2832); g.fillStyle = '#2a2620'; g.fillRect(-w * (i % 3 ? 0.011 : 0.022), -r * 0.93, w * (i % 3 ? 0.022 : 0.044), r * (i % 3 ? 0.13 : 0.22)); g.restore(); }
      g.fillStyle = '#2a2620'; for (const n of [[2.31, 0.5, 0.05], [5.05, 0.78, 0.034]]) { g.save(); g.rotate(n[0]); g.fillRect(-w * n[2] / 2, -r * n[1], w * n[2], r * (n[1] + 0.14)); g.restore(); }
    } };
    for (const s of ['n', 's', 'e', 'w']) { const k = s === 'n' || s === 'w' ? -1 : 1, ns = s === 'n' || s === 's'; K.sign('', tx + (ns ? 0 : k * 3.32), top + 0.32, tz + (ns ? k * 3.32 : 0), s, 2.3, 2.3, clock); }
    K.sign('장터 시계탑', tx, Y + 2.72, tz + 3.26, 's', 2.6, 0.5, { bg: '#2d3a36', fg: '#e8dcb4', back: 0.05 });
    /* 탑 둘레의 돌 계단참과 걸터앉는 단 */
    K.put(T.stone, tx - 4.6, tz + 0.6, 1.0, 0.45, 5.0, BASALT); K.put(T.stone, tx - 0.4, tz - 4.4, 5.4, 0.45, 1.0, BASALT);

    /* ── 북동쪽 거리: 은행 – 다방 – 오락실이 벽을 맞대고 선다(지붕으로 이어진다) ── */
    B({ x: 10, z: -18, w: 10, d: 11, n: 3, h: 3.3, wall: 0x8f897b, base: BASALT, trim: 0xb0a78f, tex: T.stone, doors: [{ s: 's', c: 1, w: 1.8 }, { s: 'w', c: 1.5 }], win: { w: 1.1, h: 1.7, sill: 0.75, gap: 4.2, sides: 'sw' }, stair: 'ne', use: ['shop', 'office', 'office'], tier: 2, keep: [0, 2] });
    K.sign('재오름 은행', K.X + 10.6, Y + 3.05, K.Z - 12.36, 's', 4.6, 0.62, { bg: '#1f3340', fg: '#e8dcb4' }); K.sign('은행', K.X + 4.72, Y + 3.0, K.Z - 20.5, 'w', 1.6, 0.7, { bg: '#1f3340', fg: '#e8dcb4' });
    for (const a of [7.6, 13.4]) { G.tex(T.stone); G.cyl(K.X + a, Y, K.Z - 12.1, 0.3, 0.26, 3.4, 8, 0xa49c88); G.tex(T.plaster); }
    B({ x: 19, z: -17, w: 8, d: 9, n: 2, h: 3.1, wall: PINK, base: 0x4f3526, trim: 0x6a4a34, doors: [{ s: 's', c: 1.8 }, { s: 'n', c: 1.6 }], shop: 's', win: { sides: 'ns' }, stair: 'nw', use: ['shop', 'home'], keep: [1], tier: 2 });
    K.sign('달무리 다방', K.X + 18.4, Y + 2.95, K.Z - 12.36, 's', 3.6, 0.66, { bg: '#4a2a1c', fg: '#f0d9a0' });
    B({ x: 28, z: -16.5, w: 10, d: 8, n: 2, h: 3.1, wall: SKY, base: 0x3b4f5c, trim: 0x56666c, doors: [{ s: 's', c: 3.1 }, { s: 'e', c: 1.6 }], shop: 's', win: { sides: 'ne' }, stair: 'nw', use: ['shop', 'store'], keep: [0] });
    K.sign('별나라 오락실', K.X + 27, Y + 2.98, K.Z - 12.34, 's', 5.6, 0.8, { bg: '#243a66', fg: '#ffe27a', bd: '#ffe27a' }); K.sign('오락', K.X + 33.5, Y + 4.6, K.Z - 12.6, 's', 0.8, 1.7, { bg: '#ffe27a', fg: '#243a66', vert: true, two: true });
    K.vent(29.5, -18, t.y + 6.2); K.tank(25, -14.5, t.y + 6.2, 0x2f5f86); K.tank(7.5, -15.2, t.y + 9.9, 0xc29a34);
    /* 연립 네 층: 동쪽 길을 굽어보는 높은 자리. 뒤 연립 세 층 */
    B({ x: 40.5, z: -14.5, w: 10, d: 12, n: 4, h: 2.9, wall: CREAM, base: 0x6f6a5e, trim: 0x86806e, doors: [{ s: 'w', c: 2 }, { s: 's', c: -2 }], win: { sides: 'ws', gap: 4.2, w: 1.7 }, stair: 'ne', use: 'home', keep: [1, 3], tier: 2 });
    K.sign('가동', K.X + 45.55, Y + 10.2, K.Z - 11.5, 'e', 1.7, 1.2, { fg: '#2c3c46', back: 0 }); K.sign('은하 연립', K.X + 39.5, Y + 3.0, K.Z - 8.36, 's', 2.6, 0.5, { bg: '#5a4a3a', fg: '#efe6cc' });
    B({ x: 21, z: -33.5, w: 12, d: 8, n: 3, h: 2.9, wall: SAGE, base: 0x5b5f52, trim: 0x8b8a74, doors: [{ s: 's', c: 0 }, { s: 'w', c: 1.8 }], win: { sides: 'ns', gap: 4.6, w: 1.8 }, stair: 'ne', use: 'home', keep: [0, 2] });
    K.sign('나동', K.X + 27.06, Y + 7.3, K.Z - 32.5, 'e', 1.7, 1.2, { fg: '#e9e4d2', back: 0 }); K.tank(18.2, -31.6, t.y + 8.7, 0xc29a34);
    for (let f = 1; f < 4; f++) { K.balcony(35.42, -16.5, 'w', 2.6, Y + 0.04 + f * 2.9, 0x6d7478); if (f < 3) K.balcony(24.5, -29.45, 's', 2.8, Y + 0.04 + f * 2.9, 0x6f6a5e); }
    B({ x: 36.5, z: -32, w: 9, d: 7, n: 2, h: 2.8, wall: OCHRE, trim: 0x5a4632, roof: 'hip', roofC: R_TILE, doors: [{ s: 's', c: 1 }, { s: 'w', c: 1.6 }], win: { sides: 'sw' }, stair: 'ne', use: 'home', keep: [1] });

    /* ── 북서쪽: 면사무소(세 층, 앞마당과 국기대)와 의원, 뒷골목 살림집 둘 ── */
    B({ x: -13, z: -20.5, w: 16, d: 12, n: 3, h: 3.3, wall: 0xa7a08c, base: 0x79766c, trim: 0x5e6a66, doors: [{ s: 's', c: 0, w: 2.4, h: 2.5 }, { s: 'e', c: 2.4 }], win: { sides: 'sw', gap: 3.9, w: 2.0, h: 1.5, sill: 0.85 }, stair: 'nw', split: true, use: ['office', 'office', 'store'], tier: 2, keep: [1, 2], roofC: 0x55605f });
    K.sign('재오름 면사무소', K.X - 13, Y + 3.62, K.Z - 12.74, 's', 4.9, 0.72, { bg: '#e5dcc2', fg: '#22384a', bd: '#22384a' });
    for (const a of [-1, 1]) { bx(T.stone, K.X - 13 + a * 1.9, Y + 1.55, K.Z - 13.4, 0.5, 3.1, 0.5, 0x8d8778); } bx(T.concrete, K.X - 13, Y + 3.2, K.Z - 13.7, 5.0, 0.24, 1.8, 0x7c786c);
    G.tex(T.steel); G.cyl(K.X - 18.4, Y, K.Z - 13.3, 0.07, 0.04, 8.5, 6, 0xa9adaa); G.tex(T.roof); bx(T.roof, K.X - 17.7, Y + 7.8, K.Z - 13.3, 1.3, 0.8, 0.03, 0x2c5876, false);
    K.planter(-9.2, -13.6, 2.6, 0.9); K.planter(-16.4, -13.6, 1.8, 0.9);
    B({ x: -31, z: -25, w: 11, d: 9, n: 2, h: 3.1, wall: 0xb4b5a8, base: 0x4f7a78, trim: 0x4f7a78, doors: [{ s: 's', c: 2, w: 1.7 }, { s: 'e', c: 1.6 }], win: { sides: 'sw', w: 1.8 }, stair: 'nw', use: 'clinic', tier: 2, keep: [0, 1] });
    K.sign('솔잎 의원', K.X - 30, Y + 3.0, K.Z - 20.36, 's', 3.2, 0.66, { bg: '#e9e6da', fg: '#1f5a66' }); K.sign('+', K.X - 25.2, Y + 4.7, K.Z - 20.9, 's', 1.0, 1.0, { bg: '#e9e6da', fg: '#1f4f8a', bd: '#1f4f8a', two: true });
    B({ x: -7, z: -37.5, w: 10, d: 8, n: 2, h: 2.8, wall: CREAM, base: 0x6a655a, trim: 0x4f6270, roof: 'tile', roofC: R_SLATE, doors: [{ s: 's', c: -2 }, { s: 'w', c: 1.8 }], win: { sides: 'se' }, stair: 'ne', use: 'home', keep: [0] });
    B({ x: -23, z: -38, w: 8.5, d: 9, n: 2, h: 2.8, wall: BRICK, trim: 0x9a8e74, tex: T.brick, roof: 'hip', roofC: R_SLATE, doors: [{ s: 'e', c: 2 }, { s: 's', c: 1 }], win: { sides: 'se' }, stair: 'nw', use: 'home', keep: [1] });

    /* ── 서쪽 모퉁이: 식당과 셋방 세 층, 철물점, 수리소, 비탈 위 살림집 ── */
    B({ x: -21.5, z: 2.5, w: 11, d: 10, n: 3, h: 3, wall: BRICK, base: 0x6a4434, trim: 0xa08f6e, tex: T.brick, doors: [{ s: 'n', c: 1.4 }, { s: 'e', c: -1.6 }], shop: 'n', win: { sides: 'ne', w: 1.7 }, stair: 'sw', use: ['inn', 'home', 'home'], tier: 2, keep: [0, 2] });
    K.sign('덕이네 국밥', K.X - 22.6, Y + 2.92, K.Z - 2.64, 'n', 4.2, 0.72, { bg: '#7a2f22', fg: '#f4e6bf' }); K.sign('셋방\n있음', K.X - 15.86, Y + 1.5, K.Z + 4.2, 'e', 0.7, 0.5, { bg: '#d8cfb0', fg: '#3a2f22', back: 0.03 });
    B({ x: -32, z: 3, w: 10, d: 9, n: 2, h: 3, wall: OCHRE, base: 0x5d5140, trim: 0x5b5a50, doors: [{ s: 'n', c: -2.6 }, { s: 'w', c: -1.6 }], shop: 'n', win: { sides: 'nw' }, stair: 'sw', use: ['shop', 'store'], keep: [1] });
    K.sign('튼튼 철물', K.X - 30.8, Y + 2.95, K.Z - 1.64, 'n', 3.8, 0.7, { bg: '#c99a2e', fg: '#26221a' }); K.tank(-34.5, 1.4, t.y + 6, 0x2f5f86); K.vent(-24, 4, t.y + 9);
    B({ x: -29.5, z: 19, w: 12, d: 9, n: 1, h: 4, wall: 0x6c7a7e, base: 0x5c676b, trim: 0x3f484c, tex: T.ribbed, roof: 'gable', roofC: 0x59463a, doors: [{ s: 'e', c: 0, w: 3.4, h: 3 }, { s: 'n', c: -3 }], win: { sides: 'nw', sill: 1.5, h: 1.1, gap: 4.4 }, use: 'work', loot: 2 });
    K.sign('덜컹 수리소', K.X - 23.3, Y + 3.45, K.Z + 19, 'e', 3.6, 0.62, { bg: '#26343c', fg: '#ffd23f' });
    B({ x: -35, z: 32.5, w: 8.5, d: 8, n: 2, h: 2.8, wall: SKY, base: 0x55524d, trim: 0x8b8775, roof: 'gable', roofC: R_TILE, doors: [{ s: 'n', c: 1.8 }, { s: 'e', c: 1.5 }], win: { sides: 'en' }, stair: 'sw', use: 'home', keep: [0] });

    /* ── 동쪽 상가(세 층)와 남쪽 장옥, 떡방앗간, 만물상, 뒷집 ── */
    B({ x: 36, z: 12, w: 10, d: 14, n: 3, h: 3.1, wall: TEAL, base: 0x4a5552, trim: 0x9b977f, doors: [{ s: 'w', c: -4.6 }, { s: 's', c: -1.6 }, { s: 'n', c: -2 }], shop: 'w', win: { sides: 'nw', gap: 4.2, w: 1.7 }, stair: 'ne', use: ['shop', 'office', 'home'], split: true, tier: 2, keep: [0, 2] });
    K.sign('고운 양장점', K.X + 30.84, Y + 2.95, K.Z + 14.8, 'w', 4.4, 0.7, { bg: '#5a2f4a', fg: '#f3e2c8' }); K.sign('산호 이발관', K.X + 30.84, Y + 2.95, K.Z + 9.6, 'w', 3.4, 0.7, { bg: '#e3dfd0', fg: '#22507a' }); K.sign('당구장', K.X + 30.5, Y + 5.2, K.Z + 5.4, 'n', 0.8, 2.3, { bg: '#1f4a3c', fg: '#f3efe2', vert: true, two: true });
    K.vent(38, 9, t.y + 9.3); K.tank(33.5, 17, t.y + 9.3, 0xc29a34);
    const H = B({ x: 8, z: 31, w: 24, d: 12, n: 1, h: 4.6, wall: 0x7b6f5c, base: 0x65604f, trim: 0x46554f, tex: T.ribbed, roof: 'gable', roofC: 0x35615a, rh: 3.1, doors: [{ s: 'n', c: -7, w: 3.2, h: 3 }, { s: 'n', c: 6, w: 3.2, h: 3 }, { s: 's', c: -2, w: 3.0, h: 3 }, { s: 'e', c: 0, w: 3.0, h: 3 }, { s: 'w', c: 1, w: 2.4, h: 2.8 }], win: { w: 2.2, h: 1.1, sill: 2.6, gap: 4.6, sides: 'nsew' }, furnish: false, loot: 0, chimney: false, use: 'shop' });
    K.hall(H, Y);
    B({ x: 28.6, z: 30, w: 10, d: 10, n: 2, h: 3.1, wall: 0x96624c, base: 0x5f4a40, trim: 0xa39678, tex: T.brick, doors: [{ s: 'n', c: -1.8, w: 1.8 }, { s: 'w', c: 1.8, w: 1.8 }], win: { sides: 'ne' }, stair: 'se', use: ['work', 'home'], tier: 2, keep: [0, 1] });
    K.sign('참 떡방앗간', K.X + 27.4, Y + 3.0, K.Z + 24.86, 'n', 3.8, 0.7, { bg: '#e6dcc0', fg: '#7a2f22' });
    B({ x: -10.3, z: 32.6, w: 7.6, d: 9.4, n: 2, h: 3, wall: SAGE, base: 0x4d5a52, trim: 0xa49b80, doors: [{ s: 'n', c: 1 }, { s: 'e', c: 2.6 }], shop: 'n', win: { sides: 'nw' }, stair: 'sw', use: ['shop', 'home'], keep: [0] });
    K.sign('없는 것 없는\n만물상', K.X - 10.3, Y + 3.05, K.Z + 27.76, 'n', 3.4, 0.95, { bg: '#2b4a6a', fg: '#ffe27a' });
    B({ x: 8.5, z: 45, w: 9.5, d: 7, n: 2, h: 2.8, wall: CREAM, base: 0x5b564c, trim: 0x57624c, roof: 'gable', roofC: R_SLATE, doors: [{ s: 'n', c: -1.8 }, { s: 'e', c: 1 }], win: { sides: 'nw' }, stair: 'se', use: 'home', keep: [1] });
    G.house(K.X + 21.5, K.Z + 43.5, 6.5, 5.5, 2.7, 'n', 0x6b5a48, 0x4a5054, 1.6, 2.2, T.wood); G.lootSpots.pop();
    B({ x: 42.5, z: 29.5, w: 8, d: 8, n: 2, h: 2.8, wall: 0x9f9a86, base: 0x5b5e5a, trim: 0x6f4f3a, roof: 'gable', roofC: R_BLUE, doors: [{ s: 'w', c: -1 }, { s: 's', c: 1 }], win: { sides: 'ws' }, stair: 'ne', use: 'home', keep: [1] });

    K.square(Y); K.dressTown(Y, top);
  });

  /* 거리의 차림: 시계탑에서 사방으로 건 만국기, 건널목, 벽보, 벽에 쓴 옛 광고 */
  K.dressTown = function (Y, top) {
    const X = K.X, Z = K.Z, h = Y + 7.6, F = (a, b, n) => K.flags([X + a[0], a[2], Z + a[1]], [X + b[0], b[2], Z + b[1]], 1.1, n);
    F([10.2, 5.2, h], [6, -12.3, Y + 8.6], 15); F([16.8, 5.2, h], [27.2, -12.3, Y + 6.2], 16); F([16.8, 10, h], [30.8, 15.4, Y + 8.8], 13); F([10.2, 11.8, h], [-3, 24.7, Y + 5.4], 15); F([10.2, 7, h], [-15.8, 0.4, Y + 8.6], 22); void top;
    K.zebra(9, -8, 4.2, 6, false); K.zebra(0.4, -17, 6, 3.4, true);
    K.sign('천천히', X + 24, Y + 0.045, Z - 6.4, 'u', 4.4, 1.5, { fg: '#c9c4b2', back: 0, px: 96 });
    for (const p of [[0, 4.5, 24.98, 'n'], [2, 5.4, 24.98, 'n'], [3, 10.8, 24.98, 'n'], [1, -15.98, 6.4, 'e'], [4, -15.98, 5.4, 'e'], [2, 4.98, -13.6, 'w'], [0, 4.98, -14.5, 'w'], [3, 10.28, 7.4, 'w'], [1, 10.28, 8.4, 'w'], [4, 31, -20.52, 'n'], [0, 36.6, 4.98, 'n'], [2, -4.98, -23.6, 'e'], [3, -4.98, -22.6, 'e'], [1, 35.48, -9.4, 'w'], [0, -21.5, -30.02, 'n']]) K.poster(p[0], p[1], p[2], p[3]);
    K.sign('재오름 막걸리', X - 21.2, Y + 7.35, Z + 7.52, 's', 6.4, 1.15, { fg: '#e3d6b0', back: 0, px: 110, lift: 0.024 }); K.sign('물을 아껴 씁시다', X + 45.52, Y + 6.9, Z - 15.2, 'e', 6.6, 0.9, { fg: '#3f5a68', back: 0, px: 96, lift: 0.024 }); K.sign('떡 · 방아 · 기름', X + 33.62, Y + 4.7, Z + 30.4, 'e', 5.2, 0.85, { fg: '#e9dfc2', back: 0, px: 90, lift: 0.024 });
  };

  /* 발코니: 벽 앞에 매단 판과 난간(올라설 수 있다) */
  K.balcony = (x, z, side, w, y, c) => {
    const q = K.loc(K.X + x, y, K.Z + z, side);
    q(0.55, -0.08, 0, 1.1, 0.16, w, 0x77736a, true, T.concrete); q(1.06, 0.5, 0, 0.06, 0.08, w, c, false); q(1.06, 0.96, 0, 0.07, 0.07, w, c, false); for (let i = 0; i <= 4; i++) q(1.06, 0.48, -w / 2 + 0.04 + (i * (w - 0.08)) / 4, 0.05, 0.96, 0.05, c, false);
    for (const b of [-w / 2 + 0.03, w / 2 - 0.03]) q(0.55, 0.52, b, 1.0, 0.9, 0.05, c); G.solid(...solidEdge(q, 1.06, 0, 0.95, 0.08, w));
  };
  const solidEdge = (q, a, y0, y1, la, lb) => { const p = q.pt(a, 0, 0), hx = (q.ax ? la : lb) / 2, hz = (q.ax ? lb : la) / 2; return [p[0] - hx, p[0] + hx, p[1] + y0, p[1] + y1, p[2] - hz, p[2] + hz]; };

  /* 장옥 안: 기둥과 들보, 세 줄 좌판, 한쪽 끝의 다락(짐칸)과 층계 */
  K.hall = function (H, Y) {
    const y = Y + 0.1, X = K.X, Z = K.Z, bx = K.bx, pi = G.indoor(true), W = 0x6f553a;
    for (const a of [-1, 5, 11]) for (const b of [28.2, 33.8]) bx(T.wood, X + a + 1.4, y + 2.2, Z + b, 0.26, 4.4, 0.26, W);
    for (const b of [28.2, 33.8]) bx(T.wood, X + 8, y + 4.2, Z + b, 23.4, 0.24, 0.2, W, false);
    /* 좌판: 생선, 나물, 과일, 그릇. 탁자는 부딪히고, 물건은 그림 */
    const goods = [0x8fa3ad, 0x5f7d3a, 0xb0602a, 0x8a8f86, 0x9a3a2a, 0xb59a4a];
    [[1.2, 31, 0], [5.6, 31, 1], [10, 31, 2], [14, 31, 3], [-0.4, 35.4, 4], [10.4, 26.7, 5], [3.6, 26.7, 1]].forEach((s, i) => {
      const wx = X + s[0], wz = Z + s[1], L = 2.7;
      bx(T.wood, wx, y + 0.42, wz, L, 0.84, 1.15, i % 2 ? 0x7a5f40 : 0x6a5238); bx(T.wood, wx, y + 0.88, wz, L + 0.14, 0.06, 1.28, 0x8e7048, false);
      for (let k = 0; k < 4; k++) bx(T.stone, wx - 1.0 + k * 0.66, y + 0.99, wz + (k % 2 ? 0.2 : -0.2), 0.56, 0.18, 0.62, goods[(s[2] + k) % 6], false);
      if (i < 4) bx(T.steel, wx, y + 3.0, wz, 1.2, 0.08, 0.16, 0xe8dfc0, false);
    });
    /* 다락: 동쪽 끝. 상자로만 만든다(아래로도 지나다닌다) */
    const fx = X + 17.6, up = y + 2.55;
    bx(T.wood, fx, up - 0.09, Z + 28.4, 4.2, 0.18, 4.6, 0x7a6042); G.tex(T.wood); G.ceil(fx, up - 0.18, Z + 28.4, 4.2, 4.6, 0x5a4632); G.tex(T.plaster);
    bx(T.wood, fx, up + 0.45, Z + 30.66, 4.2, 0.9, 0.08, 0x6a5238); bx(T.wood, fx - 2.06, up + 0.45, Z + 27.5, 0.08, 0.9, 2.8, 0x6a5238); bx(T.wood, fx - 2, up / 2 + y / 2, Z + 30.6, 0.2, up - y, 0.2, W);
    for (let i = 0; i < 9; i++) bx(T.wood, X + 12.95 + i * 0.3, y + 0.14 + i * 0.283, Z + 29.7, 0.32, 0.28, 1.2, i % 2 ? 0x7d6a52 : 0x86735a);
    K.loot(X + 18.6, Z + 28, 3, up); K.loot(X + 17, Z + 28.9, 2, up); K.loot(X + 3.4, Z + 33.1, 2); K.loot(X + 12, Z + 33.4, 2); K.loot(X - 2.6, Z + 28.6, 2); K.loot(X + 16.8, Z + 34.6, 2);
    bx(T.wood, X + 18.9, up + 0.4, Z + 26.9, 0.9, 0.8, 0.9, 0x8a6f48); bx(T.wood, X + 17.8, up + 0.3, Z + 26.8, 0.8, 0.6, 0.8, 0x7a5f40);
    bx(T.wood, X + 18.6, y + 0.55, Z + 34.9, 1.1, 1.1, 1.1, 0x8a6f48); bx(T.wood, X + 10.4, y + 0.5, Z + 36.2, 1.6, 1.0, 0.8, 0x7a5f40);
    G.indoor(pi);
    K.sign('재오름 장옥', X + 7.6, Y + 4.05, Z + 24.86, 'n', 7.2, 0.95, { bg: '#24463f', fg: '#f3e6bf', bd: '#c9a24a', px: 96 });
    K.sign('생선 · 나물 · 그릇', X + 8, Y + 3.6, Z + 37.14, 's', 5, 0.6, { bg: '#24463f', fg: '#f3e6bf' });
  };

  /* 광장과 골목의 물건들 */
  K.square = function (Y) {
    const X = K.X, Z = K.Z, bx = K.bx, put = K.put;
    /* 샘(분수): 돌 못과 두 겹 물받이. 지금은 물이 말라 재가 앉았다 */
    G.tex(T.stone); G.cyl(X + 3.4, Y, Z + 11, 2.5, 2.5, 0.55, 12, 0x716c63); G.cyl(X + 3.4, Y + 0.56, Z + 11, 2.15, 2.15, 0.01, 12, 0x2f3a3c); G.cyl(X + 3.4, Y + 0.5, Z + 11, 0.4, 0.28, 1.2, 8, 0x7d776c); G.cyl(X + 3.4, Y + 1.6, Z + 11, 0.3, 1.15, 0.32, 12, 0x857f73); G.cyl(X + 3.4, Y + 1.9, Z + 11, 0.2, 0.14, 0.6, 8, 0x7d776c); G.cyl(X + 3.4, Y + 2.4, Z + 11, 0.14, 0.5, 0.2, 10, 0x857f73); G.tex(T.plaster);
    K.solidRound(X + 3.4, Z + 11, 2.45, Y, Y + 0.56); G.solid(X + 2.9, X + 3.9, Y, Y + 2.5, Z + 10.5, Z + 11.5); K.foot(X + 1.2, X + 5.6, Z + 8.8, Z + 13.2);
    /* 좌판 일곱: 남쪽 장옥 앞과 동쪽 가게 앞 */
    const g1 = [0xb0602a, 0x5f7d3a, 0x9a3a2a], g2 = [0x8fa3ad, 0xb7b2a2, 0x5a6a70], g3 = [0xb59a4a, 0x6a4a6a, 0x7a8a4a];
    K.stall(1.6, 19.2, 'n', 0x2c5876, 0xc9c1a6, g2); K.stall(7.4, 19.6, 'n', 0xa8402a, 0xc9c1a6, g1); K.stall(13.6, 18.4, 's', 0xb98a2c, 0xc9c1a6, g3); K.stall(20.6, 19.6, 'n', 0x2f5a4e, 0xc9c1a6, g1); K.stall(25.4, 14, 'e', 0x2c5876, 0xc9c1a6, g3); K.stall(25.2, 7.6, 'w', 0xa8402a, 0xc9c1a6, g2); K.stall(22.4, 2.4, 'n', 0xb98a2c, 0xc9c1a6, g1);
    /* 쌓아 둔 짐, 손수레, 넘어진 좌판 */
    K.pallet(-1.6, 6.6, 2, 0x7a6242); K.pallet(18.8, 13.6, 1); K.sacks(10.4, 14.6, true, 5); K.pallet(28.6, 21.4, 2, 0x5f6a5c); K.sacks(24.6, 23.6, true, 5, 0x8a7a5a); K.crates(4.2, 23.2); K.crates(28.4, 1.4); K.crates(-2, 14.6);
    const c = K.here(8.6, 2.6, 'e'); c(0, 0.62, 0, 1.9, 0.1, 1.1, 0x6a5238, true, T.wood); c(-0.2, 0.92, 0, 1.2, 0.5, 0.9, 0x8f8060, false, T.plaster); for (const b of [-0.6, 0.6]) c.wheel(-0.1, 0.4, b, 0.42, 0.08); for (const b of [-0.4, 0.4]) c(1.5, 0.72, b, 1.3, 0.06, 0.06, 0x5a4632, false, T.wood);
    const f = K.here(18.4, 6.6, 'e'); f(0, 0.5, 0, 0.12, 1.0, 2.6, 0x7a5a3a, true, T.wood); f(-0.5, 0.05, 0.3, 0.9, 0.08, 1.8, 0x9b3b28, false, T.plaster); f(-0.9, 0.12, -0.6, 0.4, 0.24, 0.4, 0xb0602a, false, T.stone); f(-1.3, 0.1, 0.5, 0.36, 0.2, 0.36, 0x5f7d3a, false, T.stone);
    /* 걸상과 화단, 가로등 */
    K.bench(6.8, 11, 'w'); K.bench(0, 11, 'e'); K.bench(3.4, 14.6, 'n'); K.planter(1.2, 0.6, 0.9, 3.4); K.planter(9.4, -2.6, 3.2, 0.9); K.planter(28.6, 10.8, 0.9, 3.0);
    G.plant('broad', X - 1.2, Z + 21.6, 0.9); G.plant('broad', X + 29.4, Z - 0.6, 0.85); G.plant('camellia', X - 21.4, Z - 13.6, 1); G.plant('broad', X - 29.5, Z + 10.6, 0.9); G.plant('pine', X + 31.5, Z - 25.5, 1); G.plant('mandarin', X - 14.6, Z - 32.6, 1); G.plant('mandarin', X + 33.5, Z + 39, 1);
    K.lamp(1.0, -2.8, 'n'); K.lamp(15.6, -10.8, 's'); K.lamp(28.8, 5.6, 'w'); K.lamp(-23.4, -13.4, 's'); K.lamp(-16.8, 14.6, 'e'); K.lamp(22.2, 23.6, 'n');
    /* 버스 정류장과 멈춰 선 버스, 버려진 차들 */
    const s = K.here(24, -1.2, 'n'); s(-0.7, 1.15, 0, 0.08, 2.3, 4.0, 0x4f6f7a, true, T.ribbed); s(0.1, 2.36, 0, 1.9, 0.1, 4.4, 0x3a5560, true, T.steel); for (const b of [-1.9, 1.9]) s(0.8, 1.15, b, 0.08, 2.3, 0.08, 0x565d61, false); s(-0.35, 0.45, 0, 0.5, 0.1, 3.2, 0x7a5a3a, false, T.wood); G.solid(X + 22.4, X + 25.6, Y, Y + 0.5, Z - 1.1, Z - 0.6);
    K.sign('장터 정류장', X + 24, Y + 2.15, Z - 2.12, 'n', 2.4, 0.36, { bg: '#22507a', fg: '#ffffff' }); K.sign('버스', X + 27, Y + 2.6, Z - 2, 'n', 0.6, 0.6, { bg: '#ffd23f', fg: '#1b2226', two: true }); put(T.steel, X + 27, Z - 2, 0.06, 2.9, 0.06, 0x565d61, false);
    K.bus(51.5, -3.4, 'w', 0xa79a7c, 0x2c5876); K.sign('재오름 순환', X + 51.5, Y + 2.72, Z - 4.68, 'n', 3, 0.32, { bg: '#22384a', fg: '#ffe27a', back: 0.03 });
    K.car(25.2, -10.4, 'e', 0x8a2f24); K.car(-31, -18, 'w', 0xb7b5a8, true); K.sign('구급', X - 31.4, Y + 1.3, Z - 16.56, 's', 1.1, 0.4, { fg: '#1f4f8a', back: 0 }); K.car(8.8, -28.4, 'n', 0x3f5a66); K.car(-8.4, 18, 's', 0x9a8a5a); K.car(43.4, 14.6, 'n', 0x4a5a48, true);
    K.truck(-0.9, 42.4, 'e', 0x2f5a78, 0x8a6f48); K.truck(-28.4, 26, 'e', 0x7a6a4a, 0); K.car(33, 23, 'e', 0x55605f);
    G.carSpots.push({ x: X + 16, z: Z - 2, a: Math.PI / 2 }, { x: X - 12.8, z: Z - 10.5, a: Math.PI / 2 }, { x: X - 19.2, z: Z + 11.8, a: 0 });
    /* 뒷마당: 담, 장독대, 빨래, 가스통, 쓰레기통 */
    const F = K.fence, W = 0x5d5a55;
    F(15.2, -24.4, 23, -24.4, 1.5, W); F(28.4, -26.6, 28.4, -21.6, 1.5, W); F(28.6, -37.4, 28.6, -30.5, 1.3, W); F(42, -26, 47, -26, 1.2, W); F(-23.4, -31.4, -17, -31.4, 1.4, W); F(-37.6, -31, -37.6, -22, 1.3, W); F(-14.4, -42.4, -14.4, -35, 1.3, W);
    F(-38.8, -2, -38.8, 8.6, 1.3, W); F(-37, 11.6, -24, 11.6, 1.2, W); F(-41, 25.6, -33, 25.6, 1.3, W); F(-4, 40.2, 3, 40.2, 1.1, W); F(14.8, 40, 14.8, 48, 1.2, W); F(26.4, 38, 36, 38, 1.2, W); F(43, 6, 43, 19, 1.4, 0x7b776c, T.concrete); F(36.5, 24.2, 45.5, 24.2, 1.2, W);
    for (const j of [[17, -23.4, 1], [17.9, -23.2, 0.9], [18.7, -23.5, 1.1], [-16.4, -30.6, 1], [-17.4, -30.4, 1.1], [-18.2, -30.7, 0.8], [-39.5, 27, 1], [-38.6, 26.8, 0.9]]) K.jar(j[0], j[1], j[2]);
    K.laundry(21.5, -26.8, 27, -26.8); K.laundry(-13.2, -31.6, -4, -31.6); K.laundry(37.6, 36.4, 42.4, 36.4); K.gas(23.7, -20.9, 3, 'n'); K.gas(-15.6, 8.4, 3, 'e'); K.bins(34.2, -19, 'w'); K.bins(21.8, 26.4, 'w'); K.bins(-26, -31, 's'); K.bins(-5.2, 25, 'n');
    K.drum(-22.6, 15.6, 0x2f4f6a); K.drum(-22.4, 16.4, 0x8a6a2c); K.drum(-22.7, 22.6, 0x3a4246); K.pallet(-37, 21, 2, 0x5f6a5c); K.pallet(35.2, -24.4, 1); K.crates(-24.4, 9.4); K.crates(16.6, 41.6);
    /* 전봇대와 줄 */
    const p = [K.pole(23.4, -11.6, false), K.pole(34.6, -7.4, false), K.pole(-4.9, -12.4, false), K.pole(-24.2, -14.8, false), K.pole(-15.4, 9.6, true), K.pole(-24.9, 29.4, true), K.pole(-1.7, -27, true)];
    K.wires(p[2], p[0], 1.1); K.wires(p[0], p[1]); K.wires(p[2], p[3]); K.wires(p[2], p[4], 1.0); K.wires(p[4], p[5], 0.9); K.wires(p[2], p[6]);
    /* 바람이 몰아 놓은 재 */
    for (const a of [[-13, -27.4, 11, 1.6, 0.5], [19, 38, 9, 1.4, 0.4], [30.2, 27.6, 1, 0.1, 0.1], [40, 20.2, 7, 1.6, 0.45], [-28, -30.4, 7, 1.5, 0.45], [12, 24, 7, 1.2, 0.25], [44.8, -21.4, 6, 1.6, 0.5], [-33, 8.6, 7, 1.6, 0.4], [51, -5.4, 8, 1.5, 0.35]]) K.ash(a[0], a[1], a[2], a[3], a[4]);
    /* 알림판 */
    put(T.wood, X - 6.4, Z - 13.2, 0.1, 2.0, 0.1, 0x5a4632, false); put(T.wood, X - 8.2, Z - 13.2, 0.1, 2.0, 0.1, 0x5a4632, false);
    K.sign('화산재 대피 안내\n시계탑 광장으로 모이시오', X - 7.3, Y + 1.5, Z - 13.2, 's', 2.0, 0.9, { bg: '#d9cfae', fg: '#4a1f16', two: true });
    K.loot(X + 14.4, Z + 21.6, 2); K.loot(X + 27, Z + 12, 0); K.loot(X + 47.4, Z - 1.4, 2); K.loot(X + 25.4, Z - 24, 0);
  };
  /* 궤짝 더미: 큰 것 하나에 작은 것 둘 */
  K.crates = (x, z) => { K.put(T.wood, K.X + x, K.Z + z, 1.05, 1.05, 1.05, 0x86693f); K.put(T.wood, K.X + x + 1.0, K.Z + z + 0.2, 0.75, 0.75, 0.75, 0x775b36); K.put(T.wood, K.X + x + 0.1, K.Z + z, 0.7, 0.6, 0.7, 0x92754a, true, 1.05); };
})();
