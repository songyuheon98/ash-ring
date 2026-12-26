/* 잿빛 고리 · places13c — 솥골 온천과 돌무지 당터.
   온천: 가운데 마당에 커다란 무쇠솥과 온천 탑, 북쪽에 안마당을 둔 두 층짜리 목욕집, 동쪽에 기와집 손님채, 남서쪽 비탈에 층층이 놓인 노천탕과 나무 다리.
   당터: 헝겊을 매단 늙은 나무를 낮은 돌담이 소용돌이로 감고, 둘레에 돌무지와 창 뚫린 돌이 섰다. 남쪽 단 위에 작은 당집, 서쪽에 당지기네 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX;
  const WOOD = 0x7a5c40, DWOOD = 0x5a4430, STONE = 0x8c8781, PALE = 0xaaa69d, WHITE = 0xe9e4d6, GIWA = 0x4a5258, IRON = 0x2c2e31, NAVY = 0x23384a;

  /* 기와지붕만: 가운데가 처지고 끝이 들린 지붕(정자·대문). ax면 용마루가 x축을 따른다 */
  function tiled(K, x0, x1, z0, z1, y, rh, ax, c) {
    const gx = T.giwa === undefined ? T.roof : T.giwa, gz = T.giwaZ === undefined ? T.roof : T.giwaZ, p = (u, v, h) => (ax ? [u, h, v] : [v, h, u]), U0 = ax ? x0 : z0, U1 = ax ? x1 : z1, V0 = ax ? z0 : x0, V1 = ax ? z1 : x1, vm = (V0 + V1) / 2, hw = (V1 - V0) / 2, n = 4, ts = [0, 0.45, 1];
    const Y = (i, t) => y + 0.12 + rh * (0.5 * t + 0.5 * t * t) + 0.26 * Math.pow(Math.abs((2 * i) / n - 1), 2.4) * (1 - t * 0.6), prev = G.tex(gx);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = U0 + ((U1 - U0) * i) / n, b = U0 + ((U1 - U0) * (i + 1)) / n, v = (t) => vm + s * hw * (1 - t); G.tex(ax ? gx : gz);
      for (let j = 0; j < 2; j++) K.face(p(a, v(ts[j]), Y(i, ts[j])), p(b, v(ts[j]), Y(i + 1, ts[j])), p(b, v(ts[j + 1]), Y(i + 1, ts[j + 1])), p(a, v(ts[j + 1]), Y(i, ts[j + 1])), ax ? 0 : s * 0.4, 1, ax ? s * 0.4 : 0, K.shade(c, j ? 1 : 0.9));
      G.tex(T.wood); K.face(p(a, v(0), Y(i, 0) - 0.13), p(b, v(0), Y(i + 1, 0) - 0.13), p(b, vm, Y(i + 1, 1) - 0.13), p(a, vm, Y(i, 1) - 0.13), 0, -1, 0, 0x8a6a48); K.face(p(a, v(0), Y(i, 0) - 0.13), p(b, v(0), Y(i + 1, 0) - 0.13), p(b, v(0), Y(i + 1, 0)), p(a, v(0), Y(i, 0)), ax ? 0 : s, 0, ax ? s : 0, K.shade(c, 0.7));
    }
    for (const e of [0, n]) for (const s of [-1, 1]) { const u = e ? U1 : U0; K.face(p(u, vm + s * hw, Y(e, 0) - 0.13), p(u, vm + s * hw, Y(e, 0)), p(u, vm, Y(e, 1)), p(u, vm, Y(e, 1) - 0.13), ax ? (e ? 1 : -1) : 0, 0, ax ? 0 : e ? 1 : -1, DWOOD); }
    G.tex(T.concrete); const m = p((U0 + U1) / 2, vm, 0); K.box(m[0], y + rh + 0.08, m[2], ax ? U1 - U0 + 0.1 : 0.22, 0.26, ax ? 0.22 : U1 - U0 + 0.1, K.shade(c, 0.75), false);
    for (const u of [U0, U1]) { const q = p(u, vm, 0); K.box(q[0], y + rh + 0.2, q[2], ax ? 0.16 : 0.3, 0.34, ax ? 0.3 : 0.16, K.shade(c, 0.65), false); }
    G.tex(prev); for (let i = 0; i < 3; i++) { const lo = p(U0, V0 + hw * i * 0.3, 0), hi = p(U1, V1 - hw * i * 0.3, 0); K.sol(lo[0], hi[0], y + rh * i * 0.28, y + 0.12 + rh * (i * 0.28 + 0.3), lo[2], hi[2]); }
  }
  /* 둥글넓적한 돌 하나 */
  const rock = (K, x, y, z, R, h, c, solid) => { const p = G.tex(T.rock), k = 0.9 + K.r() * 0.2; K.cyl(x, y, z, R, R * (0.62 + K.r() * 0.2), h, 6, K.shade(c, k), K.r() * 3); if (solid) K.sol(x - R * 0.8, x + R * 0.8, y, y + h, z - R * 0.8, z + R * 0.8); G.tex(p); };

  /* ───────────────────────── 솥골 온천 ───────────────────────── */
  /* 노천탕: 둘레에 돌을 두르고 뿌연 물을 채웠다. 걸어 들어갈 수 있다(턱 0.4 m). y는 단의 높이 */
  function pool(K, x, z, rx, rz, y, skip) {
    const n = 12, r = K.r, at = (i, k) => [x + Math.cos((i / n) * 6.28318) * rx * k, y + 0.27, z + Math.sin((i / n) * 6.28318) * rz * k], c = 0x3f8f92;
    G.tex(T.roof); for (let i = 0; i < n; i += 2) K.quad([x, y + 0.27, z], at(i + 2, 0.98), at(i + 1, 0.98), at(i, 0.98), c); if (rx > 2.3) for (let i = 0; i < n; i += 2) K.quad([x, y + 0.275, z], at(i + 2, 0.45), at(i + 1, 0.45), at(i, 0.45), 0x5fb0ac);
    const m = Math.round((rx + rz) * 1.95);
    for (let i = 0; i < m; i++) {
      const a = (i / m) * 6.28318, px = x + Math.cos(a) * (rx + 0.12), pz = z + Math.sin(a) * (rz + 0.12), big = r() < 0.16;
      if (skip && skip.some((q) => px > q[0] && px < q[1] && pz > q[2] && pz < q[3])) continue;
      rock(K, px, y - 0.05, pz, 0.62 + r() * 0.2, big ? 0.95 + r() * 0.35 : 0.34 + r() * 0.12, r() < 0.3 ? PALE : STONE, true);
    }
    G.steamVents.push([K.P.x + x, K.P.z + z, 0.7]);
  }
  /* 나무 다리: 널을 가로로 깐 길. 밑은 막혀 있다. rail 1·-1이면 그쪽에 밧줄 난간 */
  function walk(K, x0, x1, z0, z1, y, base, rail) {
    const ax = x1 - x0 > z1 - z0, l = ax ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(l / 1.2)); G.tex(T.wood);
    if (G.isQuest) { K.span(x0, x1, y - 0.1, y, z0, z1, WOOD, false); for (let i = 1; i < n; i++) G.mapRand(); } else for (let i = 0; i < n; i++) { const a = (l * i) / n + 0.02, b = (l * (i + 1)) / n - 0.02; if (ax) K.span(x0 + a, x0 + b, y - 0.1, y, z0, z1, i % 3 ? WOOD : 0x866749, false); else K.span(x0, x1, y - 0.1, y, z0 + a, z0 + b, i % 3 ? WOOD : 0x866749, false); }
    K.span(x0 + 0.1, x1 - 0.1, base, y - 0.1, z0 + 0.1, z1 - 0.1, DWOOD, false); K.sol(x0, x1, base - 0.2, y, z0, z1); K.deck(x0, x1, z0, z1, y);
    if (rail) { const m = Math.max(1, Math.round(l / 1.9)); for (let i = 0; i <= m; i++) { const u = 0.1 + ((l - 0.2) * i) / m, px = ax ? x0 + u : rail > 0 ? x1 - 0.08 : x0 + 0.08, pz = ax ? (rail > 0 ? z1 - 0.08 : z0 + 0.08) : z0 + u; K.box(px, y, pz, 0.1, 0.85, 0.1, DWOOD, false); if (i < m) { const v = (l - 0.2) / m, qx = ax ? px + v : px, qz = ax ? pz : pz + v; K.beam([px, y + 0.8, pz], [(px + qx) / 2, y + 0.66, (pz + qz) / 2], 0.05, 0xb59a6a); K.beam([(px + qx) / 2, y + 0.66, (pz + qz) / 2], [qx, y + 0.8, qz], 0.05, 0xb59a6a); } } }
  }
  /* 돌등: 네모난 받침, 기둥, 불집, 납작한 갓 */
  const lamp = (K, x, z, y) => { const g = y === undefined ? K.g(x, z) : y; G.tex(T.rock); K.box(x, g, z, 0.55, 0.25, 0.55, PALE, false); K.box(x, g + 0.25, z, 0.24, 0.75, 0.24, PALE, false); K.box(x, g + 1.0, z, 0.46, 0.38, 0.46, PALE, false); K.deco(x, g + 1.05, z, 0.24, 0.26, 0.48, 0xe0be78); K.deco(x, g + 1.05, z, 0.48, 0.26, 0.24, 0xe0be78); K.cyl(x, g + 1.38, z, 0.52, 0.1, 0.28, 4, PALE, 0.785); K.sol(x - 0.22, x + 0.22, g, g + 1.6, z - 0.22, z + 0.22); };
  /* 항아리 무리 */
  const jars = (K, L) => { G.tex(K.MET); for (const q of L) { const g = K.g(q[0], q[1]), s = q[2]; K.cyl(q[0], g, q[1], 0.26 * s, 0.42 * s, 0.4 * s, 7, 0x6a4030); K.cyl(q[0], g + 0.4 * s, q[1], 0.42 * s, 0.32 * s, 0.46 * s, 7, 0x784c38); K.sol(q[0] - 0.34 * s, q[0] + 0.34 * s, g, g + 0.9 * s, q[1] - 0.34 * s, q[1] + 0.34 * s); } };

  G.place(function () {
    const P = G.poiById.hot, K = G.kit13(P), prev = G.tex(T.plaster), r = K.r;
    G.steamVents = G.steamVents || [];
    /* 목욕집: 북채(두 층), 서채(탕), 동채(옥상 마당). 가운데 안마당에 노천탕 */
    const N = K.bld({ x: -5, z: -17.6, w: 18, d: 6.4, n: 2, h: 3, wall: 0xfde4cc, base: 0xe2c49e, trim: 0x6a4e36, roof: 'tile', roofC: GIWA, use: ['inn', 'inn'], split: true, loot: 1, doors: [{ s: 's', c: 0, w: 1.8 }, { s: 'e', c: 1.0 }, { s: 'w', c: 1.2 }, { s: 's', c: 6.3, w: 1.3, f: 1 }], win: { w: 1.6, h: 1.25, sill: 0.95, gap: 4.3, shutters: false } });
    const W = K.bld({ x: -11.3, z: -9.75, w: 5.4, d: 9, n: 1, h: 3, y: N.y, wall: 0xfbdec2, base: 0xe6ccaa, trim: 0x6a4e36, roof: 'tile', roofC: GIWA, use: 'bare', furnish: false, loot: 0, doors: [{ s: 'e', c: 1.0 }, { s: 's', c: 1.7 }], win: { w: 1.0, h: 0.8, sill: 1.35, gap: 2.6, sides: 'we' }, chimney: false, extras: false });
    const E = K.bld({ x: 1.3, z: -9.75, w: 5.4, d: 9, n: 1, h: 3, y: N.y, wall: 0xfbdec2, base: 0xe6ccaa, trim: 0x6a4e36, roof: 'flat', parapet: 0, roofC: 0x8a7a62, use: 'shop', stair: false, loot: 1, doors: [{ s: 'w', c: 1.0 }, { s: 's', c: 0.6 }], win: { w: 1.4, h: 1.1, sill: 1.0, gap: 2.6, sides: 'we' } });
    /* 서채 안: 네모난 탕 둘 */
    { const q = G.indoor(true), y = W.y + 0.06; for (const e of [[-12.5, -12.2, 2.0, 2.6], [-12.4, -7.2, 2.2, 2.6]]) { G.tex(T.tile === undefined ? T.concrete : T.tile); for (const s of [-1, 1]) { K.box(e[0] + (s * e[2]) / 2, y, e[1], 0.2, 0.55, e[3], 0x7fa0a6); K.box(e[0], y, e[1] + (s * e[3]) / 2, e[2], 0.55, 0.2, 0x7fa0a6); } G.tex(T.roof); K.box(e[0], y, e[1], e[2] - 0.2, 0.4, e[3] - 0.2, 0x5aa8a6, false); } G.tex(T.tile === undefined ? T.concrete : T.tile); for (const e of [[-13.73, -9.75, 0.05, 8.4], [-11.3, -13.98, 4.9, 0.05], [-12.1, -5.52, 3.3, 0.05], [-8.87, -11.7, 0.05, 4.4]]) K.box(e[0], y, e[1], e[2], 1.25, e[3], 0x9fc4c8, false); K.box(-13.55, y, -9.7, 0.45, 0.5, 2.2, 0xcfd8d6); G.tex(T.wood); K.box(-9.4, y, -13.2, 0.9, 0.42, 1.6, WOOD); for (const e of [[-13.0, -10.3, 0], [-13.0, -9.1, 0], [-12.9, -8.75, 0.3]]) { K.box(e[0], y, e[1], 0.34, 0.05 + e[2] * 0.4, 0.28, 0xa8834f, false); K.cyl(e[0] + 0.05, y + 0.05 + e[2] * 0.4, e[1] + (e[2] ? 0 : 0.42), 0.13, 0.19, 0.13, 8, 0xc49a5c); }
      G.tex(K.MET); for (const z of [-10.4, -9.7, -9.0]) { K.box(-13.69, y + 0.7, z, 0.04, 0.58, 0.5, 0xdfeaec, false); K.box(-13.62, y + 0.6, z, 0.16, 0.06, 0.06, 0xb8bcb8, false); }      // 거울과 물꼭지
      G.tex(T.wood); K.box(-8.98, y, -13.2, 0.34, 1.7, 1.5, 0x8a6a48); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) K.box(-9.17, y + 0.12 + i * 0.52, -13.2 + s * 0.37, 0.04, 0.4, 0.62, i === 1 && s > 0 ? 0x3a281c : [0x9fb4bc, 0xd8cfb8, 0xc9a878][i], false);      // 옷 바구니 시렁
      G.tex(T.cloth === undefined ? T.plaster : T.cloth); for (const z of [-7.9, -7.3, -6.7]) K.box(-8.84, y + 1.15, z, 0.05, 0.7, 0.4, z === -7.3 ? 0x9fb4bc : 0xe6e0d0, false); G.indoor(q); K.sign('씻고 들어갈 것', -11.6, y + 1.75, -13.97, 's', 1.7, 0.36, WHITE, NAVY, { board: DWOOD }); K.loot(-10.4, -11.4, undefined); }
    /* 동채 옥상: 난간, 평상, 빨랫줄 */
    const ty = E.top + 0.02; K.rail(E.x0 + 0.05, E.z0 + 0.3, E.x0 + 0.05, E.z1 - 0.05, E.top, DWOOD, 0.9, 1.5); K.rail(E.x0 + 0.05, E.z1 - 0.05, E.x1 - 0.05, E.z1 - 0.05, E.top, DWOOD, 0.9, 1.5); K.rail(E.x1 - 0.05, E.z0 + 0.3, E.x1 - 0.05, -9.6, E.top, DWOOD, 0.9, 1.5);
    G.tex(T.wood); K.box(0.3, ty, -7.2, 1.9, 0.42, 1.5, WOOD); K.box(2.6, ty, -12.4, 1.2, 1.0, 0.9, 0x9a7a4c); K.loot(1.2, -10.8, E.top + 0.06, 2);
    K.stair(E.x1 + 0.62, -4.4, 'n', K.g(4.7, -4), E.top, 1.1, WOOD, { rail: 1, railC: DWOOD, bot: { b: E.id, f: 0, to: [E.x1 - 0.7, -8.6] } });
    { const n = Math.ceil((E.top - K.g(4.7, -4)) / 0.25), z = -4.4 - n * 0.3; G.tex(T.wood); K.slab(E.x1 - 0.02, E.x1 + 1.2, E.top - 0.12, E.top, z - 1.3, z + 0.01, WOOD, DWOOD); K.box(E.x1 + 1.05, K.g(5, z) - 0.2, z - 1.15, 0.14, E.top - K.g(5, z) + 0.1, 0.14, DWOOD); }
    /* 안마당: 담과 기와 얹은 대문, 바닥 돌, 노천탕, 돌등 */
    const y0 = N.y; K.pave(-8.5, -1.5, -13.8, -6.3, 0xa39e92, T.stone); G.tex(T.stone); K.wall(true, -5.5, W.x1, E.x0, -0.3, 2.4, 0.45, [{ c: -5, w: 2.2, y1: 9 }], STONE); G.tex(T.wood);
    for (const s of [-1, 1]) K.span(-5 + s * 1.15 - 0.13, -5 + s * 1.15 + 0.13, 0, 2.75, -5.65, -5.35, 0x6a3f2c); K.span(-6.5, -3.5, 2.5, 2.75, -5.62, -5.38, 0x6a3f2c, false); tiled(K, -7.2, -2.8, -6.5, -4.5, 2.75, 0.85, true, GIWA);
    K.sign('솥 골 탕', -5, 2.12, -5.36, 's', 1.9, 0.55, 0x4a3324, WHITE, { board: 0x3a281c, st: 'edge' });
    pool(K, -5, -10.2, 2.2, 1.9, 0.02); lamp(K, -7.6, -6.7); lamp(K, -2.4, -13.2); G.tex(T.wood); K.box(-7.7, 0, -12.6, 0.8, 0.45, 1.8, WOOD); K.loot(-2.6, -7.2, undefined, 2);
    K.sign('큰 탕', W.x1 + 0.02, y0 + 2.32, -8.75, 'e', 0.9, 0.36, NAVY, WHITE, { board: DWOOD }); K.sign('매 점', E.x0 - 0.02, y0 + 2.32, -8.75, 'w', 1.2, 0.36, NAVY, WHITE, { board: DWOOD });
    K.sign('목욕|하루 세 번 물을 간다', E.x - 1.75, y0 + 1.4, E.z1 + 0.02, 's', 1.4, 0.62, 0xe2dac4, 0x4a2c20, { board: DWOOD });

    /* 온천 탑: 물을 끌어올리는 나무 탑(멀리서 보이는 표지). 김이 꼭대기로 빠진다 */
    { const x = 8.6, z = -1.8, g = K.g(x, z), H = 15.5, w = (y) => 2.1 - (y / H) * 1.25; G.tex(T.wood);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { K.beam([x + a * w(0), g - 0.3, z + b * w(0)], [x + a * w(H), g + H, z + b * w(H)], 0.26, WOOD); K.sol(x + a * 1.95 - 0.16, x + a * 1.95 + 0.16, g, g + 3.4, z + b * 1.95 - 0.16, z + b * 1.95 + 0.16); }
      const L = [3.0, 6.0, 9.0, 11.8, 14.2]; let last = 0.2;
      L.forEach((y, i) => { const v = w(y); for (const s of [-1, 1]) { K.box(x, g + y, z + s * v, v * 2 + 0.3, 0.18, 0.14, DWOOD, false); K.box(x + s * v, g + y, z, 0.14, 0.18, v * 2 + 0.3, DWOOD, false); if (i) { const u = w(last); K.beam([x - u, g + last, z + s * u], [x + v, g + y, z + s * v], 0.12, DWOOD); K.beam([x + s * u, g + last, z + u], [x + s * v, g + y, z - v], 0.12, DWOOD); } } last = y; });
      G.tex(T.stone); K.box(x, g - 0.3, z, 1.7, 1.0, 1.7, STONE); G.tex(T.roof); K.box(x, g + 0.7, z, 1.2, 0.03, 1.2, 0x5aa8a6, false);
      G.tex(K.MET); K.tube([[x, g + 0.7, z], [x, g + H + 0.6, z]], 0.16, 7, 0x8a6a48, false); G.steamVents.push([P.x + x, P.z + z, 1.4]);
      G.tex(T.wood); K.slab(x - 1.5, x + 1.5, g + 6.05, g + 6.2, z - 1.5, z + 1.5, WOOD, DWOOD); K.slab(x - 1.35, x + 1.35, g + 11.9, g + 12.05, z - 1.35, z + 1.35, WOOD, DWOOD);
      tiled(K, x - 1.7, x + 1.7, z - 1.7, z + 1.7, g + H, 1.1, true, 0x6a4636);
      for (const s of ['s', 'e', 'w']) K.sign('온천', x + (s === 'e' ? 1.72 : s === 'w' ? -1.72 : 0), g + 6.9, z + (s === 's' ? 1.72 : 0), s, 1.7, 1.7, 0xe2dac4, 0x4a2c20, { st: 'edge', board: DWOOD, ppm: 60 });
      /* 물길: 탑에서 솥 위로 걸친 나무 홈통 */
      const tr = (a, b) => { K.beam(a, b, 0.42, 0x866749, 0.12); K.beam([a[0], a[1] + 0.14, a[2] - 0.2], [b[0], b[1] + 0.14, b[2] - 0.2], 0.07, DWOOD, 0.24); K.beam([a[0], a[1] + 0.14, a[2] + 0.2], [b[0], b[1] + 0.14, b[2] + 0.2], 0.07, DWOOD, 0.24); G.tex(T.roof); K.beam([a[0], a[1] + 0.08, a[2]], [b[0], b[1] + 0.08, b[2]], 0.3, 0x9ccfca, 0.04); G.tex(T.wood); };
      G.tex(T.wood); tr([x - 1.6, g + 4.3, z], [0.6, 3.35, -0.6]); tr([0.6, 3.3, -0.6], [-2.6, 2.95, 0.2]); for (const e of [[4.0, -1.2, 3.75], [0.6, -0.6, 3.2]]) for (const s of [-1, 1]) K.beam([e[0], -0.2, e[1] + s * 0.5], [e[0], e[2], e[1] + s * 0.16], 0.13, DWOOD); }
    /* 이름이 된 커다란 무쇠솥: 돌 부뚜막에 걸려 늘 김이 난다 */
    { const x = -3.9, z = 0.6, g = K.g(x, z); G.tex(T.concrete); K.cyl(x, g - 0.4, z, 3.5, 3.4, 0.45, 13, 0x9a958a); G.tex(T.stone); K.box(x, g - 0.3, z, 3.7, 0.95, 3.7, STONE); K.box(x, g + 0.65, z, 3.1, 0.4, 3.1, 0x5e5a57); K.box(x + 1.86, g + 0.05, z, 0.05, 0.5, 1.1, 0x141210, false);
      G.tex(K.MET); const L = [[0.9, 1.0], [1.25, 1.62], [1.75, 1.9], [2.25, 1.82]]; for (let i = 0; i + 1 < L.length; i++) K.cyl(x, g + L[i][0], z, L[i][1], L[i + 1][1], L[i + 1][0] - L[i][0], 14, i === 1 ? 0x3a3d40 : IRON); K.cyl(x, g + 2.25, z, 2.05, 2.05, 0.12, 14, 0x3a3d40); K.cyl(x, g + 2.38, z, 1.72, 1.72, 0.015, 14, 0x5aa8a6);
      for (const a of [0.7, 2.27, 3.84, 5.41]) K.box(x + Math.cos(a) * 2.0, g + 1.75, z + Math.sin(a) * 2.0, 0.5, 0.18, 0.5, IRON, false); K.round(x, z, 1.85, g + 0.9, g + 2.4); G.steamVents.push({ x: P.x + x, y: P.y + g + 2.3, z: P.z + z, s: 1.6 });
      K.sign('솥 골', x, g + 0.16, z + 1.87, 's', 1.3, 0.42, null, WHITE); K.box(x + 2.4, g, z + 0.9, 0.9, 0.35, 0.5, 0x6a4a30, false); K.loot(x - 2.7, z + 1.2); }

    /* 달걀 삶는 자리: 솥 옆의 좌판. 차양 밑에 바구니와 걸상 */
    { const x = -9.0, z = 1.0; G.tex(T.wood); K.box(x, 0, z, 0.9, 0.82, 2.0, 0x8a6a48); K.box(x, 0.82, z, 1.05, 0.06, 2.15, 0xa8895c, false); for (const s of [-1, 1]) K.span(x - 0.75, x - 0.63, 0, 2.25, z + s * 1.25 - 0.06, z + s * 1.25 + 0.06, DWOOD); for (const s of [-1, 1]) K.span(x + 0.95, x + 1.07, 0, 2.6, z + s * 1.25 - 0.06, z + s * 1.25 + 0.06, DWOOD);
      G.tex(T.cloth === undefined ? T.plaster : T.cloth); K.face([x - 0.95, 2.22, z - 1.5], [x - 0.95, 2.22, z + 1.5], [x + 1.3, 2.68, z + 1.5], [x + 1.3, 2.68, z - 1.5], -0.2, 1, 0, 0xd8cfb8); K.face([x - 0.95, 2.2, z - 1.5], [x - 0.95, 2.2, z + 1.5], [x + 1.3, 2.66, z + 1.5], [x + 1.3, 2.66, z - 1.5], 0.2, -1, 0, 0x9a917c); for (let i = 0; i < 3; i++) K.face([x + 1.3, 2.68, z - 1.5 + i], [x + 1.3, 2.68, z - 0.5 + i], [x + 1.34, 2.42, z - 0.5 + i], [x + 1.34, 2.42, z - 1.5 + i], 1, 0, 0, i % 2 ? 0xe6e0d0 : 0x2f5d8a);
      G.tex(T.wood); for (const e of [[-0.55, 0.36], [0.35, 0.3]]) { K.cyl(x, 0.88, z + e[0], e[1] * 0.8, e[1], 0.2, 8, 0xb59a6a); G.tex(K.MET); for (let i = 0; i < 4; i++) K.cyl(x + Math.cos(i * 1.7) * 0.14, 1.06, z + e[0] + Math.sin(i * 1.7) * 0.14, 0.075, 0.03, 0.1, 5, i % 2 ? 0xe8d2b0 : 0xf2ece0); G.tex(T.wood); } for (const s of [-0.6, 0.5]) K.box(x + 1.5, 0, z + s, 0.4, 0.42, 0.4, 0x7a5c40, false);
      K.sign('솥에 삶은 달걀|한 줄 두 냥', x + 0.45, 0.2, z, 'e', 1.4, 0.52, 0xe2dac4, 0x4a2c20); }
    /* 대문에서 별채와 정자로 이어지는 디딤돌 */
    G.tex(T.rock); for (const q of [[-3.2, -4.2, 1.1, 0.8], [-1.6, -3.7, 0.9, 1.0], [0.1, -2.9, 1.2, 0.8], [1.3, -1.7, 0.8, 0.9], [2.3, -0.3, 1.0, 1.0], [3.6, 0.9, 1.1, 0.8], [5.2, 1.8, 0.9, 0.8], [6.8, 2.6, 1.2, 0.9], [8.6, 3.2, 0.9, 1.0], [12.6, 4.1, 1.0, 1.1], [3.9, 3.0, 0.9, 1.0], [4.4, 5.0, 1.0, 0.9]]) K.cyl(q[0], K.g(q[0], q[1]) - 0.02, q[1], (q[2] + q[3]) * 0.29, (q[2] + q[3]) * 0.27, 0.065, 6, K.shade(STONE, 0.8 + r() * 0.25), r() * 3);

    /* 노천탕 비탈: 세 단. 가운데로 나무 다리와 층계가 곧게 오른다 */
    const st = (x0, x1, z0, z1, y) => K.plat((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y, STONE, T.stone);
    const A = 0.55, B = 1.35, C = 2.35; st(-20.6, -1.2, 6.6, 13.8, A); st(-22.4, -5.4, 13.8, 20.0, B); st(-20.0, -7.4, 20.0, 25.6, C); G.tex(T.dirt);
    pool(K, -16.3, 10.2, 2.7, 2.5, A, [[-13.9, -12.1, 6, 14]]); pool(K, -8.6, 10.2, 3.1, 2.4, A); pool(K, -17.6, 16.9, 2.9, 2.0, B); pool(K, -9.4, 17.0, 2.5, 1.9, B); pool(K, -10.7, 23.0, 2.2, 1.7, C);
    walk(K, -13.7, -12.3, 5.0, 13.0, A + 0.26, 0, 1); K.steps(-13.0, 3.98, 's', 0, A, 1.4, WOOD); K.steps(-13.0, 12.98, 's', A + 0.26, B, 1.4, WOOD); walk(K, -13.7, -12.3, 14.0, 18.9, B + 0.22, B - 0.3, 1); K.steps(-13.0, 18.92, 's', B + 0.22, C, 1.4, WOOD); walk(K, -19.6, -12.3, 19.95, 21.3, C + 0.14, C - 0.3, 0);
    K.steps(-2.6, 5.58, 's', 0, A, 2.2, PALE); K.steps(-6.4, 12.4, 's', A, B, 1.8, PALE); K.steps(-23.8, 16.0, 'e', K.g(-24.2, 16), B, 1.8, PALE);
    /* 물이 단에서 단으로 넘쳐 내린다 */
    G.tex(T.roof); for (const q of [[-10.2, 20.0, C, B + 0.1, 1.0], [-16.0, 13.8, B, A + 0.1, 1.1], [-8.4, 13.8, B, A + 0.1, 0.9], [-9.4, 6.6, A, 0, 1.2]]) { K.face([q[0] - q[4] / 2, q[2] + 0.04, q[1] - 0.03], [q[0] + q[4] / 2, q[2] + 0.04, q[1] - 0.03], [q[0] + q[4] / 2 + 0.15, q[3] - 0.02, q[1] - 0.28], [q[0] - q[4] / 2 - 0.15, q[3] - 0.02, q[1] - 0.28], 0, 0.2, -1, 0xbfe0dc); K.box(q[0], q[2], q[1] + 0.35, q[4], 0.03, 0.9, 0x9ccfca, false); }
    K.box(-9.4, -0.02, 5.6, 1.6, 0.04, 1.6, 0x5aa8a6, false);
    /* 옷 벗는 칸막이와 발, 바구니 */
    G.tex(T.wood); for (const q of [[-20.2, 8.2, 0.1, 3.0, A], [-3.6, 7.6, 2.0, 0.1, A], [-21.9, 18.4, 0.1, 2.6, B], [-6.1, 16.6, 0.1, 2.4, B]]) { K.box(q[0], q[4], q[1], q[2], 1.75, q[3], 0xa8895c); K.box(q[0], q[4] + 1.75, q[1], q[2] + 0.1, 0.08, q[3] + 0.1, DWOOD, false); }
    lamp(K, -15.0, 7.4, A); lamp(K, -6.3, 14.6, B); lamp(K, -14.6, 22.4, C); K.box(-18.7, A, 13.2, 1.8, 0.42, 0.7, WOOD); K.box(-15.6, B, 19.4, 1.8, 0.42, 0.7, WOOD);
    K.loot(-5.0, 12.8, undefined, 2); K.loot(-20.4, 14.6); K.loot(-17.4, 24.0, undefined, 2);
    K.sign('뛰지 마시오', -12.18, A + 0.5, 6.4, 'e', 0.9, 0.3, 0xd8b23c, 0x1c1c1c);

    /* 찻집: 마루를 두른 작은 집. 탕을 내려다본다 */
    const tea = K.bld({ x: -19.2, z: -1.2, w: 6.4, d: 5.2, n: 1, h: 2.8, y: 0.62, wall: 0xf6d2ae, base: 0xcc9c6a, trim: DWOOD, tex: T.plaster, roof: 'tile', roofC: 0x5a4a44, use: 'shop', loot: 1, canopy: false, doors: [{ s: 'e', c: 0.4 }, { s: 's', c: -1.0 }], win: { w: 1.7, h: 1.4, sill: 0.7, gap: 2.4 } });
    K.plat(-15.2, -1.0, 1.7, 5.4, 0.6, WOOD, T.wood); K.plat(-19.0, 2.3, 7.4, 1.8, 0.6, WOOD, T.wood); K.steps(-13.68, -1.0, 'w', 0, 0.6, 1.8, PALE); K.steps(-20.2, 4.22, 'n', K.g(-20, 4.2), 0.6, 1.8, PALE); G.tex(T.wood); K.box(-17.0, 0.6, 2.6, 1.1, 0.4, 0.8, 0x6a4a30); for (const x of [-22.5, -18.6, -15.0]) K.box(x, 0.6, 3.05, 0.14, 2.3, 0.14, DWOOD);
    K.sign('김 서린 찻집', tea.x1 + 0.02, tea.y + 2.3, -0.8, 'e', 1.8, 0.42, 0x4a3324, WHITE, { board: 0x3a281c });

    /* 손님채: ㄱ자 기와집과 두 층짜리 별채, 돌담 두른 뜰 */
    const g1 = K.bld({ x: 16.4, z: -13.8, w: 9.2, d: 5, n: 1, h: 2.8, wall: 0xfee8d2, base: 0xdcae7c, trim: 0x7a4a34, roof: 'tile', roofC: GIWA, use: 'inn', loot: 1, split: true, doors: [{ s: 's', c: -1.6 }, { s: 'w', c: 0.4 }], porch: { s: 's', c: -1.6 }, win: { w: 1.3, h: 1.1, sill: 0.95, gap: 2.4 } });
    const g2 = K.bld({ x: 18.6, z: -7.9, w: 4.8, d: 6, n: 1, h: 2.8, y: g1.y, wall: 0xfee8d2, base: 0xdcae7c, trim: 0x7a4a34, roof: 'tile', roofC: GIWA, use: 'home', loot: 1, doors: [{ s: 'w', c: 0.8 }, { s: 's', c: 0 }], win: { w: 1.2, h: 1.1, sill: 0.95, gap: 2.4, sides: 'we', shutters: false }, chimney: false, extras: false });
    const g3 = K.bld({ x: 18.2, z: 3.6, w: 8.6, d: 5.6, n: 2, h: 2.9, wall: 0xf8d8b8, base: 0xc48a5c, trim: 0x5e4a38, roof: 'tile', roofC: 0x3f4a52, use: ['inn', 'home'], loot: 1, stair: 'ne', balcony: { s: 's', f: 1, c: -0.6, w: 3.4 }, doors: [{ s: 'w', c: 0.6 }, { s: 's', c: 2.4 }], win: { w: 1.4, h: 1.2, sill: 0.9, gap: 2.6 } });
    K.sign('손님채 · 방마다 물이 다르다', g1.x - 1.6, g1.y + 2.3, g1.z1 + 0.03, 's', 2.2, 0.26, 0x4a3324, WHITE, { board: 0x3a281c }); K.sign('별 채', g3.x0 - 0.02, g3.y + 2.4, 4.2, 'w', 1.3, 0.42, 0x4a3324, WHITE, { board: 0x3a281c });
    K.stone(11.0, -10.6, 5.6, false, 0, 1.5); K.stone(11.0, -3.4, 2, true, 0, 1.5); K.stone(14.6, -3.4, 2.6, true, 0, 1.5); K.stone(20.8, -3.4, 2.2, true, 0, 1.3); K.stone(22.6, -14, 10, false, 0, 1.2);
    jars(K, [[21.8, -4.6, 1.1], [13.0, -9.4, 1.0], [12.4, -8.8, 1.2], [13.3, -8.5, 0.8]]); lamp(K, 12.6, -4.6); G.tex(T.wood); K.box(13.4, g1.y, -6.4, 1.9, 0.42, 1.5, WOOD);

    /* 발 담그는 정자와 길목 */
    { const x = 7.6, z = 16.8; G.tex(T.wood); K.plat(x, z, 5.6, 4.4, 0.42, WOOD, T.wood); for (const a of [-1, 1]) for (const b of [-1, 1]) K.span(x + a * 2.4 - 0.13, x + a * 2.4 + 0.13, 0.42, 3.0, z + b * 1.8 - 0.13, z + b * 1.8 + 0.13, 0x6a3f2c); for (const s of [-1, 1]) K.span(x - 2.6, x + 2.6, 2.75, 2.98, z + s * 1.8 - 0.09, z + s * 1.8 + 0.09, 0x6a3f2c, false); tiled(K, x - 3.3, x + 3.3, z - 2.7, z + 2.7, 2.98, 1.35, true, GIWA);
      for (const s of [-1, 1]) { G.tex(T.stone); K.box(x, 0.42, z + s * 0.62, 3.6, 0.36, 0.26, STONE); K.box(x + s * 1.7, 0.42, z, 0.26, 0.36, 1.1, STONE); G.tex(T.wood); K.box(x, 0.42, z + s * 1.35, 3.4, 0.45, 0.4, 0x8a6a48); } G.tex(T.roof); K.box(x, 0.44, z, 3.3, 0.24, 1.0, 0x5aa8a6, false); K.steps(x, z - 2.55, 's', 0, 0.42, 1.8, PALE); K.sign('발 담그는 곳', x, 2.42, z - 1.9, 'n', 1.9, 0.38, 0x4a3324, WHITE, { board: 0x3a281c }); G.steamVents.push([P.x + x, P.z + z, 0.6]); K.loot(x + 2.1, z + 0.2, undefined); }
    /* 표 받는 곳: 판자로 지은 작은 간이 막사 */
    { const x = 16.4, z = 20.4, g = K.g(x, z) - 0.05; G.tex(T.wood); for (const q of [[-1.3, -1, 0.1, 2], [1.3, -1, 0.1, 2]]) K.box(x + q[0], g, z, q[2], 2.35, q[3], 0xa8895c); K.box(x, g, z + 0.95, 2.6, 2.35, 0.1, 0xa8895c); K.box(x + 0.65, g, z - 0.95, 1.2, 1.05, 0.12, 0x8a6a48); K.box(x + 0.65, g + 1.05, z - 1.0, 1.2, 0.06, 0.45, DWOOD, false); K.box(x, g + 0.02, z, 2.5, 0.06, 1.8, WOOD, false); K.gable(x - 1.8, x + 1.8, z - 1.5, z + 1.3, g + 2.35, 0.55, true, 0x5a4a44, undefined, undefined, true);
      K.sign('어른 석 냥|아이 한 냥', x + 0.65, g + 0.3, z - 1.03, 'n', 1.1, 0.56, 0xe2dac4, 0x4a2c20); K.loot(x - 0.4, z + 0.2); K.foot(x - 1.4, x + 1.4, z - 1.1, z + 1.1); }
    K.post('솥골 온천|김 나는 골짜기', 24.4, 13.0, 'e', 3.0, 1.0, 1.7, 0x4a3324, WHITE, { st: 'edge' });
    for (const q of [[13.6, 14.6, 2.6, false], [2.2, 12.6, 3.6, true], [1.2, 17.6, 4, false], [25.6, 2.2, 6, false], [-9.4, -3.4, 4.2, true], [-24.4, -8.8, 5, false], [5.4, 7.6, 2.4, false], [12.0, 6.2, 2.4, true], [-1.0, 20.6, 5, true]]) K.stone(q[0], q[1], q[2], q[3], 0, 1.1);
    G.tex(T.wood); for (const s of [0, 1]) K.box(5.2 + s * 6.2, K.g(5, 21.6) - 0.1, 21.6, 0.1, 2.0, 0.1, DWOOD, false); K.beam([5.2, 1.85, 21.6], [11.4, 1.85, 21.6], 0.03, 0xb59a6a); G.tex(T.cloth === undefined ? T.plaster : T.cloth); for (let i = 0; i < 6; i++) K.quad([5.6 + i * 0.95, 1.84, 21.6], [5.6 + i * 0.95, 0.95 + r() * 0.2, 21.62], [6.3 + i * 0.95, 0.95 + r() * 0.2, 21.62], [6.3 + i * 0.95, 1.84, 21.6], K.pick([0xe6e0d0, 0xd8cfb8, 0x9fb4bc]), true);      // 수건 말리는 줄
    K.crate(4.9, -13.6, 1.1); K.crate(-15.6, -13.0, 1.0); K.crate(15.4, 8.0, 1.0); K.barrel(-15.0, -19.6, 0x6a4a30); K.barrel(9.8, 12.6, 0x6a4a30);
    for (const q of [[-22.6, 9.6, 0.9, 1.3], [-23.0, 12.0, 0.7, 0.9], [-4.4, 21.4, 0.9, 1.2], [-21.6, 22.8, 1.0, 1.5], [3.2, 9.4, 0.7, 1.0], [6.0, -20.6, 0.9, 1.2], [23.8, 8.4, 0.8, 1.1]]) rock(K, q[0], K.g(q[0], q[1]) - 0.25, q[1], q[2], q[3], STONE, true);
    K.car(22.6, 20.4, 1.1); K.car(10.6, 5.2, 0.4);
    K.plant('camellia', -14.8, 3.6, 0.9); K.plant('camellia', 12.2, 1.0, 1.0); K.plant('broad', -24.6, 4.6, 1.2); K.plant('broad', 5.2, 23.6, 1.1); K.plant('pine', -23.6, -14.2, 1.3); K.plant('pine', 9.6, -19.4, 1.2); K.plant('pine', -16.2, 27.4, 1.2); K.plant('pine', -5.4, 27.6, 1.0); K.plant('camellia', 23.8, -1.6, 0.9); K.plant('reed', -21.4, 6.0, 0.8); K.plant('reed', -4.0, 14.6, 0.8); K.plant('flower', -10.8, 4.8, 0.8); K.plant('flower', 10.4, 13.4, 0.8); K.plant('hedge', 8.2, -8.2, 1); K.plant('hedge', 8.2, -10.8, 1);
    G.tex(prev);
  });

  /* ───────────────────────── 돌무지 당터 ───────────────────────── */
  G.place(function () {
    const P = G.poiById.stones, K = G.kit13(P), prev = G.tex(T.plaster), r = K.r, TX = 0, TZ = 3.4;

    /* 돌무지: 둥근 돌을 층층이 쌓아 올렸다. h 높이, w 밑 반지름 */
    const cairn = (x, z, h, w) => {
      const g = K.g(x, z) - 0.15, n = Math.max(3, Math.round(h / 0.42)); w = w || h * 0.4; let y = g;
      for (let i = 0; i < n; i++) { const t = i / n, R = w * (1 - t * 0.78) * (0.93 + r() * 0.14), hh = (h / n) * (0.85 + r() * 0.3); G.tex(i % 2 ? T.stone : T.rock); K.cyl(x + (r() - 0.5) * w * 0.12, y, z + (r() - 0.5) * w * 0.12, R, R * 0.88, hh, 7, K.shade(i % 3 ? STONE : PALE, 0.85 + r() * 0.3), r() * 3); y += hh * 0.97; }
      rock(K, x, y - 0.03, z, w * 0.24, w * 0.3, PALE); K.round(x, z, w * 0.94, g, g + h * 0.42); K.round(x, z, w * 0.62, g + h * 0.42, g + h);
    };
    for (const q of [[-9.6, -11.8, 2.3], [-5.6, -14.4, 1.5], [-2.2, -11.4, 2.7], [10.6, -10.8, 2.4], [14.8, -8.2, 1.6], [-14.8, 2.4, 2.2], [-15.8, 6.2, 1.3], [-12.6, 9.0, 2.8], [12.8, 7.2, 2.3], [15.6, 4.2, 1.4], [-8.6, 15.8, 1.9], [9.0, 14.8, 2.2], [-17.6, -9.6, 1.9], [6.4, -20.6, 1.3], [-5.4, -19.8, 1.8], [13.8, 12.2, 1.7], [-13.4, 13.2, 1.5]]) cairn(q[0], q[1], q[2]);
    /* 길목을 지키는 큰 돌탑 둘: 위가 좁은 원뿔, 꼭대기에 초승달처럼 파인 돌 */
    for (const q of [[2.6, -16.6, 5.4], [12.6, -17.4, 6.2]]) {
      const x = q[0], z = q[1], h = q[2], g = K.g(x, z) - 0.5; G.tex(T.stone); const L = [[0, 2.15], [0.34, 1.8], [0.68, 1.4], [1, 1.05]]; for (let i = 0; i < 3; i++) K.cyl(x, g + L[i][0] * h, z, L[i][1], L[i + 1][1], (L[i + 1][0] - L[i][0]) * h, 11, K.shade(0x7d7974, 1 - i * 0.06), i * 0.2);
      G.tex(T.rock); K.cyl(x, g + h, z, 1.18, 1.1, 0.2, 9, PALE); K.box(x, g + h + 0.2, z, 0.5, 0.7, 0.42, 0x5e5a57, false); for (const s of [-1, 1]) K.beam([x + s * 0.1, g + h + 0.8, z], [x + s * 0.62, g + h + 1.35, z], 0.3, 0x5e5a57, 0.34);
      K.round(x, z, 1.95, g, g + h * 0.4); K.round(x, z, 1.45, g + h * 0.4, g + h); K.sol(x - 0.9, x + 0.9, g + h, g + h + 0.2, z - 0.9, z + 0.9);
    }

    /* 두 돌탑 사이로 길 위에 건너지른 금줄: 이 밑을 지나야 당터다 */
    { const a = [3.4, K.g(2.6, -16.6) + 4.5, -16.7], b = [11.7, K.g(12.6, -17.4) + 5.0, -17.3], at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.5 * 4 * t * (1 - t) * 0.62, a[2] + (b[2] - a[2]) * t], CL2 = [0xf0ead8, 0xe8e2d2, 0x2f5d8a, 0xf0ead8, 0xd8b04a, 0xe8e2d2, 0x8a3226];
      G.tex(T.wood); for (let i = 0; i < 6; i++) K.beam(at(i / 6), at((i + 1) / 6), 0.1, 0xc2a468); G.tex(T.cloth === undefined ? T.plaster : T.cloth); for (let i = 1; i < 14; i++) { const p = at(i / 14), l = 0.55 + r() * 0.5, s = (r() - 0.5) * 0.2, w = 0.08 + r() * 0.05; K.quad([p[0] - w, p[1], p[2]], [p[0] - w + s, p[1] - l, p[2] + s], [p[0] + w + s, p[1] - l * 0.92, p[2] + s], [p[0] + w, p[1], p[2]], CL2[i % 7], true); } }

    /* 늙은 나무: 울퉁불퉁한 밑동과 뿌리, 갈라져 뻗은 굵은 가지. 잎은 큰 활엽수 몇 그루의 수관을 겹쳐 얻는다 */
    { const g = K.g(TX, TZ), BK = 0x5e4c3c; G.tex(T.wood);
      const L = [[-0.2, 1.75], [0.5, 1.3], [1.6, 1.12], [3.2, 1.2], [4.6, 1.0]]; for (let i = 0; i + 1 < L.length; i++) K.cyl(TX + i * 0.05, g + L[i][0], TZ, L[i][1], L[i + 1][1], L[i + 1][0] - L[i][0], 9, K.shade(BK, 0.9 + r() * 0.2), i * 0.33);
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + r() * 0.3, l = 2.4 + r() * 1.3; K.beam([TX + Math.cos(a) * 0.7, g + 0.75, TZ + Math.sin(a) * 0.7], [TX + Math.cos(a) * l, g - 0.15, TZ + Math.sin(a) * l], 0.5, K.shade(BK, 0.85), 0.62); }
      const limb = (a, l, up, w) => { const x1 = TX + Math.cos(a) * l * 0.5, z1 = TZ + Math.sin(a) * l * 0.5, x2 = TX + Math.cos(a + 0.25) * l, z2 = TZ + Math.sin(a + 0.25) * l; K.beam([TX + Math.cos(a) * 0.4, g + 3.9, TZ + Math.sin(a) * 0.4], [x1, g + 5 + up * 0.45, z1], w, BK, w); K.beam([x1, g + 5 + up * 0.45, z1], [x2, g + 5 + up, z2], w * 0.66, BK, w * 0.66); K.beam([x1, g + 5 + up * 0.45, z1], [TX + Math.cos(a - 0.5) * l * 0.85, g + 5.6 + up, TZ + Math.sin(a - 0.5) * l * 0.85], w * 0.5, BK); return [x2, g + 5 + up, z2]; };
      const ends = []; for (const q of [[0.3, 5.6, 1.6, 0.62], [1.7, 4.8, 2.6, 0.55], [2.9, 6.0, 1.2, 0.64], [4.3, 5.0, 2.4, 0.56], [5.4, 5.4, 1.9, 0.6]]) ends.push(limb(q[0], q[1], q[2], q[3]));
      K.round(TX, TZ, 1.35, g - 0.2, g + 4.8);
      for (const q of [[0.9, 0.5, 2.0], [-1.0, 0.7, 1.9], [0.1, -1.1, 2.1]]) K.plant('broad', TX + q[0] * 0.5, TZ + q[1] * 0.5, q[2]);
      /* 금줄과 헝겊: 밑동을 두른 새끼줄, 가지에서 둘레 기둥으로 건너간 줄마다 소원 헝겊 */
      G.tex(T.wood); K.cyl(TX + 0.05, g + 1.75, TZ, 1.24, 1.24, 0.16, 10, 0xc2a468); const CL = [0xe8e2d2, 0x2f5d8a, 0xd8b04a, 0x8a3226, 0x2b2e30], cloth = T.cloth === undefined ? T.plaster : T.cloth;
      const strip = (x, y, z, l) => { G.tex(cloth); const a = r() * 3.14, dx = Math.cos(a) * 0.09, dz = Math.sin(a) * 0.09, s = (r() - 0.5) * 0.3; K.quad([x - dx, y, z - dz], [x - dx + s, y - l, z - dz + s], [x + dx + s, y - l * 0.94, z + dz + s], [x + dx, y, z + dz], K.pick(CL), true); };
      for (let i = 0; i < 12; i++) { const a = i * 0.5236; strip(TX + 0.05 + Math.cos(a) * 1.28, g + 1.78, TZ + Math.sin(a) * 1.28, 0.55 + r() * 0.4); }
      const posts = [[4.6, 0.2], [3.9, 7.4], [-4.4, 6.6], [-3.4, -1.2]]; for (let i = 0; i < 4; i++) { const p = posts[i], y = K.g(p[0], p[1]); G.tex(T.wood); K.box(p[0], y - 0.2, p[1], 0.16, 2.9, 0.16, 0x6a523a); const a = [p[0], y + 2.6, p[1]], b = [TX + Math.cos(i * 1.57 - 0.6) * 1.1, g + 3.5, TZ + Math.sin(i * 1.57 - 0.6) * 1.1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.35, (a[2] + b[2]) / 2]; K.beam(a, m, 0.05, 0xc2a468); K.beam(m, b, 0.05, 0xc2a468); for (let k = 1; k < 6; k++) { const t = k / 6, h = t < 0.5 ? [a, m, t * 2] : [m, b, t * 2 - 1]; strip(h[0][0] + (h[1][0] - h[0][0]) * h[2], h[0][1] + (h[1][1] - h[0][1]) * h[2], h[0][2] + (h[1][2] - h[0][2]) * h[2], 0.5 + r() * 0.5); } }
      for (const e of ends) for (let k = 0; k < 3; k++) strip(e[0] + (r() - 0.5) * 0.34, e[1] - 0.1, e[2] + (r() - 0.5) * 0.34, 1.0 + r() * 0.9);
      const ga = K.g(TX, TZ - 3.7); G.tex(T.rock); K.box(TX - 0.2, ga - 0.1, TZ - 3.7, 1.7, 0.52, 0.8, PALE); G.tex(K.MET); for (const q of [-0.6, -0.1, 0.4]) K.cyl(TX + q, ga + 0.42, TZ - 3.7, 0.08, 0.13, 0.09, 7, 0xcfc8b8); }      // 밑동 앞 제단과 사발

    /* 소용돌이 돌담: 북쪽에서 들어가 한 바퀴 반을 감아 든다. 낮아서 넘어 쏠 수 있고, 두 군데가 무너졌다 */
    { const A0 = -1.25, TURN = 9.6, n = 58, rad = (t) => 11.6 - t * 6.2, at = (t, o) => { const a = A0 + t * TURN, R = rad(t) + o; return [TX + Math.cos(a) * R, TZ + Math.sin(a) * R]; };
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, tm = (t0 + t1) / 2; if ((tm > 0.235 && tm < 0.27) || (tm > 0.49 && tm < 0.535) || (tm > 0.74 && tm < 0.79)) continue;
        const o = 0.3, a = at(t0, o), b = at(t1, o), c = at(t1, -o), d = at(t0, -o), m = at(tm, 0), g = Math.min(K.g(a[0], a[1]), K.g(c[0], c[1]), K.g(b[0], b[1])) - 0.35, h = K.g(m[0], m[1]) + 1.22 - tm * 0.35 + (r() - 0.5) * 0.12, u = A0 + tm * TURN, nx = Math.cos(u), nz = Math.sin(u), col = K.shade(STONE, 0.95 + r() * 0.2);
        G.tex(T.stone); K.face([a[0], g, a[1]], [b[0], g, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], nx, 0, nz, col); K.face([d[0], g, d[1]], [c[0], g, c[1]], [c[0], h, c[1]], [d[0], h, d[1]], -nx, 0, -nz, col); K.face([a[0], h, a[1]], [b[0], h, b[1]], [c[0], h, c[1]], [d[0], h, d[1]], 0, 1, 0, K.shade(col, 1.1));
        for (const e of [[a, d, 1], [b, c, -1]]) K.face([e[0][0], g, e[0][1]], [e[1][0], g, e[1][1]], [e[1][0], h, e[1][1]], [e[0][0], h, e[0][1]], nz * e[2], 0, -nx * e[2], col);
        const sx = Math.max(0.36, (Math.abs(a[0] - b[0]) + 0.35) / 2), sz = Math.max(0.36, (Math.abs(a[1] - b[1]) + 0.35) / 2); K.sol(m[0] - sx, m[0] + sx, g, h, m[1] - sz, m[1] + sz);
        if (i % 5 === 2) { let y = h - 0.02; for (let k = 0; k < 3; k++) { const R = 0.24 - k * 0.06; rock(K, m[0], y, m[1], R, 0.14, PALE); y += 0.13; } }      // 담 위에 올려놓은 작은 돌탑
      }
      for (const t of [0.252, 0.512, 0.765]) for (let k = 0; k < 4; k++) { const p = at(t + (r() - 0.5) * 0.05, (r() - 0.5) * 2.0); rock(K, p[0], K.g(p[0], p[1]) - 0.08, p[1], 0.2 + r() * 0.16, 0.24, STONE); }      // 무너져 구른 돌
      const l = (t, tt) => { const p = at(t, -1.9); K.loot(p[0], p[1], undefined, tt); }; l(0.12); l(0.36, 2); l(0.62); l(0.86, 2); }

    /* 창 뚫린 돌: 어른 키를 넘는 납작한 돌 위쪽에 네모난 창이 뚫렸고, 그 안에 둥근 돌이 하나씩 앉았다. 길을 따라 세 쌍, 언덕 쪽에 하나 */
    const eye = (x, z, ax, h) => {
      const g = K.g(x, z), c = K.shade(0x96918a, 0.9 + r() * 0.22), S = (a, y, w, hh, solid) => K.box(x + (ax ? a : 0), g + y, z + (ax ? 0 : a), ax ? w : 0.46, hh, ax ? 0.46 : w, c, solid); G.tex(T.rock);
      K.box(x, g - 0.3, z, ax ? 1.5 : 0.95, 0.5, ax ? 0.95 : 1.5, K.shade(c, 0.85)); S(0, 0.2, 1.0, h - 1.15); S(-0.36, h - 0.95, 0.28, 0.62, false); S(0.36, h - 0.95, 0.28, 0.62, false); S(0, h - 0.33, 1.0, 0.26, false); S(0.1, h - 0.07, 0.72, 0.16, false);
      K.sol(x - (ax ? 0.5 : 0.23), x + (ax ? 0.5 : 0.23), g + h - 0.95, g + h + 0.09, z - (ax ? 0.23 : 0.5), z + (ax ? 0.23 : 0.5)); K.cyl(x, g + h - 0.95, z, 0.2, 0.14, 0.32, 7, 0xb8b2a6);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y = g + 0.65 + i * 0.36; K.deco(x + (ax ? 0 : s * 0.235), y, z + (ax ? s * 0.235 : 0), ax ? 0.62 - i * 0.14 : 0.02, 0.07, ax ? 0.02 : 0.62 - i * 0.14, 0x4e4a47); }      // 새긴 물결 세 줄
    };
    eye(4.4, -11.4, true, 2.5); eye(8.6, -12.6, true, 2.2); eye(3.0, -8.4, true, 2.2); eye(-6.6, -8.8, true, 2.6); eye(9.6, -6.6, false, 2.4); eye(-11.4, 5.6, false, 2.3); eye(6.8, 12.2, true, 2.4); eye(-5.8, 12.6, true, 2.4);

    /* 당집: 돌단 위의 작은 기와집. 앞은 통으로 트였고 옆문이 하나 더 있다 */
    const dy = 1.0, dz = 17.6; K.plat(0, dz, 8.2, 6.4, dy, STONE, T.stone); K.steps(0, dz - 3.2 - 1.36, 's', 0, dy, 2.6, PALE); K.steps(5.48, dz + 0.8, 'w', K.g(5.6, dz + 0.8), dy, 1.6, PALE);
    const D = K.bld({ x: 0, z: dz + 0.5, w: 5, d: 3.9, n: 1, h: 2.5, y: dy + 0.02, wall: 0x7a4634, base: 0x6a3a2c, trim: 0x2f4a4a, tex: T.wood, roof: 'tile', roofC: GIWA, use: 'farm', furnish: false, loot: 0, win: false, canopy: false, extras: false, chimney: false, doors: [{ s: 'n', c: 0, w: 2.2, h: 2.1 }, { s: 'e', c: 0.6, w: 1.2, h: 2.0 }] });
    G.tex(T.wood); for (const s of [-1, 1]) K.span(s * 2.3 - 0.14, s * 2.3 + 0.14, dy, dy + 2.45, dz - 2.7, dz - 2.42, 0x8a3f2e); K.span(-2.6, 2.6, dy + 2.3, dy + 2.5, dz - 2.65, dz - 2.47, 0x8a3f2e, false);
    { const q = G.indoor(true); K.box(-0.2, dy + 0.08, dz + 1.75, 2.6, 0.95, 0.75, 0x5a3626); K.box(-0.2, dy + 1.03, dz + 1.9, 2.4, 0.3, 0.4, 0x6a4432, false); G.tex(K.MET); for (const x of [-1.2, 0.8]) { K.cyl(x, dy + 1.03, dz + 1.55, 0.07, 0.05, 0.3, 6, 0xc2a24a); K.box(x, dy + 1.33, dz + 1.55, 0.05, 0.12, 0.05, 0xffe2a0, false); } K.cyl(-0.2, dy + 1.03, dz + 1.55, 0.1, 0.16, 0.12, 7, 0xcfc8b8); G.tex(T.wood); K.box(-2.0, dy + 0.08, dz + 0.2, 0.6, 1.0, 1.2, 0x5a4632); G.indoor(q); }
    K.sign('돌 할 망 당', 0, dy + 2.06, dz - 2.68, 'n', 1.9, 0.46, 0x2a3a3a, 0xe2c878, { board: 0x4a2c20 }); K.sign('바람 자고|재 그치게', -0.2, dy + 1.5, D.z1 - 0.29, 'n', 1.0, 0.8, 0xe6dcc0, 0x3a2620);
    K.loot(1.4, dz + 0.9, undefined, 3); lamp(K, -3.4, dz - 2.5, dy); lamp(K, 3.4, dz - 2.5, dy);
    for (const q of [[-6.2, 17.0, 2.6, true], [4.6, 21.4, 3, true], [-4.6, 21.6, 6, true]]) K.stone(q[0], q[1], q[2], q[3], 0, 1.3);

    /* 당지기네: 돌벽에 새(띠) 지붕을 얹은 낮은 집과 헛간, 우물, 장독 */
    const hut = K.bld({ x: -13.4, z: -4.6, w: 6.6, d: 5.0, n: 1, h: 2.5, wall: 0x9a958e, base: 0x8c8781, trim: 0x5a4632, tex: T.stone, roof: 'gable', roofC: 0x93805a, use: 'home', loot: 1, chimney: false, extras: false, doors: [{ s: 'e', c: 0.4 }, { s: 'n', c: -1.4 }], win: { w: 0.95, h: 0.8, sill: 1.05, gap: 2.4 } });
    G.tex(T.wood); for (let i = -2; i <= 2; i++) K.beam([hut.x + i * 1.6, hut.top + 0.1, hut.z - 3.0], [hut.x + i * 1.6, hut.top + 1.86, hut.z], 0.05, 0x6a5a3a), K.beam([hut.x + i * 1.6, hut.top + 1.86, hut.z], [hut.x + i * 1.6, hut.top + 0.1, hut.z + 3.0], 0.05, 0x6a5a3a);      // 지붕을 눌러 맨 새끼줄
    const barn = K.bld({ x: 14.8, z: -1.4, w: 4.8, d: 6, n: 1, h: 2.6, wall: 0x8a6a48, base: 0x6e6a66, trim: DWOOD, tex: T.wood, roof: 'gable', roofC: 0x5f5a4a, use: 'farm', loot: 1, chimney: false, extras: false, doors: [{ s: 'w', c: 0.8, w: 1.8 }, { s: 's', c: 0.4 }], win: { w: 0.9, h: 0.7, sill: 1.2, gap: 2.6 } });
    K.sign('제기 곳간', barn.x0 - 0.02, barn.y + 2.26, -0.6, 'w', 1.3, 0.32, 0x4a3324, WHITE, { board: 0x3a281c }); K.sign('돌 하나 얹고|소원 하나', 6.6, K.g(6.6, -9.4) + 0.9, -9.4, 'n', 1.2, 0.6, 0x5a4430, WHITE, { board: 0x4a3324 }); G.tex(T.wood); K.gb(6.6, -0.2, -9.33, 0.12, 1.8, 0.1, DWOOD, false);
    { const x = -9.0, z = 0.4, g = K.g(x, z); G.tex(T.stone); K.cyl(x, g - 0.2, z, 0.95, 0.9, 1.0, 9, STONE); K.cyl(x, g + 0.81, z, 0.66, 0.66, 0.01, 9, 0x16202a); K.round(x, z, 0.92, g, g + 0.8); G.tex(T.wood); for (const s of [-1, 1]) K.box(x + s * 0.85, g + 0.6, z, 0.12, 1.6, 0.12, DWOOD, false); K.box(x, g + 2.15, z, 2.1, 0.12, 0.12, DWOOD, false); tiled(K, x - 1.3, x + 1.3, z - 0.9, z + 0.9, g + 2.25, 0.5, true, 0x6f6446); }
    jars(K, [[-9.2, -7.4, 1.1], [-8.5, -6.6, 0.9], [-9.4, -6.3, 0.8], [-8.4, -7.7, 1.0]]);
    K.stone(-17.6, -0.8, 5, true, 0, 1.1); K.stone(-18.2, -8.4, 7, false, 0, 1.1); K.stone(-16.6, -9.6, 6, true, 0, 1.1); K.stone(10.6, -4.6, 3.4, false, 0, 1.0); K.stone(16.6, 9.4, 4, false, 0, 1.1);
    /* 고인돌: 받침돌 셋에 얹힌 넓은 덮개돌. 밑에 들어가 숨을 수 있다 */
    { const x = 14.0, z = -13.0, g = K.g(x, z); G.tex(T.rock); for (const q of [[-1.1, 0, 0.6, 1.9], [1.1, 0.2, 0.6, 1.7], [0, 1.1, 1.3, 0.5]]) K.box(x + q[0], g - 0.4, z + q[1], q[2], 2.2, q[3], 0x8a857f); K.slab(x - 1.9, x + 1.9, g + 1.8, g + 2.3, z - 1.5, z + 1.6, 0x98938c, 0x5a5652); K.cyl(x + 0.2, g + 2.29, z, 1.5, 0.9, 0.22, 8, 0xa09b92); K.loot(x, z - 0.3, undefined, 2); }
    G.tex(T.wood); { const x = -10.0, z = -1.9; for (let i = 0; i < 3; i++) for (let j = 0; j < 4 - i; j++) K.box(x - 0.6 + j * 0.34 + i * 0.17, K.g(x, z) + i * 0.27, z - 0.6, 0.3, 0.27, 1.4, i % 2 ? 0x7d5f40 : 0x6a5036, false); K.sol(x - 0.8, x + 0.65, 0, 0.8, z - 1.3, z + 0.1); }      // 장작
    K.loot(-9.2, 11.4); K.loot(8.4, -15.0); K.loot(16.6, -6.2); K.loot(11.4, 10.0); K.loot(-16.4, 9.6); K.loot(2.4, 21.6, undefined, 2); K.loot(-7.8, -16.6, undefined, 2);
    K.ash(-14.6, -13.4, 1.4, 0.4); K.ash(8.6, 9.6, 1.2, 0.3); K.car(8.4, -26.6, 0.35); K.car(-1.0, -22.6, 1.2);
    K.plant('pine', -19.4, 9.8, 1.2); K.plant('pine', 18.6, -5.6, 1.1); K.plant('camellia', -9.8, 18.6, 1.0); K.plant('camellia', 9.4, 18.8, 1.1); K.plant('pine', 19.6, 14.6, 1.3); K.plant('dead', -12.6, -17.6, 1.0); K.plant('flower', -3.6, -6.4, 0.8); K.plant('flower', 7.4, 8.6, 0.8); K.plant('reed', -16.6, -13.2, 0.9); K.plant('broad', 18.6, -15.4, 1.1);
    G.tex(prev);
  });
  G.on('groundmask', (g, M, k) => {
    const H = G.poiById.hot, S = G.poiById.stones, arc = (x, z, R) => { g.beginPath(); g.arc(M(x), M(z), R * k, 0, 6.2832); g.fill(); };
    g.filter = 'blur(' + (1.0 * k).toFixed(1) + 'px)'; g.fillStyle = 'rgb(0,120,0)'; g.beginPath(); g.moveTo(M(H.x - 3), M(H.z + 3)); g.lineTo(M(H.x + 4), M(H.z - 4)); g.lineTo(M(H.x + 9), M(H.z + 8)); g.lineTo(M(H.x + 2), M(H.z + 9)); g.fill(); arc(S.x, S.z + 3.4, 11.4);
    g.filter = 'none';
  });
})();
