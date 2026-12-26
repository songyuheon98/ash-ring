/* 잿빛 고리 · places15b — 물레방앗간과 감귤 과수원 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, K = G.k15, C = K.C, F = K.face;
  const RUST = 0x99583a, TEAL = 0x2f5560, WATER = 0x2c5966;

  /* ═════════ 물레방앗간 ═════════
     다리 남쪽 강가의 3층 돌집. 서쪽 벼랑의 샘에서 나무 물길이 마당 위를 건너와 물레를 돌린다(물길은 걸어서 건널 수 있는 높은 길이다).
     길 북쪽에 방앗간집과 층진 텃밭, 서쪽에 곡식 창고, 강에는 나루 */
  let wheel = null, gear = null, stream = null;
  const FLOW = [];                                           // 흐르는 물 [위쪽 왼, 위쪽 오른, 아래쪽 오른, 아래쪽 왼, 길이 m, 빠르기 배율]
  const WR = 3.0;                                            // 물레 반지름
  K.place('mill', () => {
    const L = K.at(G.poiById.mill), y = L.y, r = G.mulberry(60607), prev = G.tex(T.plaster), in0 = (fn) => { const p = G.indoor(true); fn(); G.indoor(p); };
    const sack = (x, yy, z, al) => { K.sack(L.X + x, yy, L.Z + z, al, r() < 0.5 ? 0 : 2); L.solid(x - (al ? 0.36 : 0.23), x + (al ? 0.36 : 0.23), yy, yy + 0.3, z - (al ? 0.23 : 0.36), z + (al ? 0.23 : 0.36)); };

    /* ── 방앗간 ── */
    const B = G.bld({ x: L.X + 19, z: L.Z + 16.5, w: 9, d: 10, n: 3, h: 3, y: y + 0.06, roof: 'gable', use: ['work', 'work', 'store'], furnish: false, loot: 0, stair: 'nw', tex: T.stone, wall: 0xc2bbae, base: 0xaaa498, trim: 0xd9d2c0, roofC: RUST, floor: 0x86694a, extras: false,
      doors: [{ s: 'n', c: 1.7, w: 1.6, h: 2.3 }, { s: 's', c: 1.5, w: 1.3 }, { s: 'n', c: 1.7, w: 1.2, f: 1 }] });
    const f = [0, 1, 2].map((i) => B.floorY(i));
    G.plat(L.X + 18.9, L.Z + 10.25, 8.8, 2.5, y + 0.03, 0x857f74, T.stone); L.a(18.9, y - 1.4, 8.72, 8.8, 1.13, 0.6, 0x857f74);                     // 북쪽 문 앞 돌마당과 디딤돌
    { const g = L.g(20.5, 26.2); G.plat(L.X + 20.5, L.Z + 22.3, 2.4, 1.5, B.y, 0x857f74, T.stone); G.steps(L.X + 20.5, L.Z + 23.05 + Math.ceil((B.y - g) / 0.26) * 0.34, 'n', g, B.y, 1.8, 0x7d786e); }      // 남쪽 문에서 강가로 내려가는 층계
    G.tex(T.stone);                                          // 강 쪽으로 깊은 돌 밑동과 버팀벽
    L.a(23.72, y - 3.4, 16.5, 0.34, 3.5, 10.4, 0x77726a); L.a(19, y - 3.2, 21.72, 9.6, 3.3, 0.34, 0x77726a);
    for (const z of [11.9, 21.2]) L.a(24.0, y - 3.4, z, 0.7, 4.6, 0.7, 0x857f74); L.a(14.8, y - 1.6, 21.9, 0.7, 3.6, 0.6, 0x857f74);
    G.tex(T.wood);                                           // 귀틀과 도르래 보
    for (const s of [-1, 1]) L.a(19 + s * 4.53, B.y + 5.92, 16.5, 0.1, 0.2, 10.1, C.DARKW, false);
    L.a(17.6, B.y + 8.55, 10.6, 0.2, 0.22, 2.2, C.DARKW, false); L.a(17.6, B.y + 6.4, 9.75, 0.03, 2.15, 0.03, 0x4a4036, false); L.a(17.6, B.y + 6.1, 9.75, 0.26, 0.3, 0.16, C.IRON, false);
    L.sign(18.0, B.y + 6.02, 11.4, 'n', 3.8, 0.8, '물레방앗간', '#4a3a26', '#efe2ba'); L.sign(18.2, B.y + 1.6, 11.42, 'n', 0.9, 0.8, '메밀 · 밀\n고추 · 떡쌀\n빻습니다', '#e6dcc0', '#3a2a1c');

    /* 1층: 톱니바퀴 구덩이와 자루, 빻은 가루가 내려오는 홈통 */
    G.tex(T.wood); for (const z of [14.9, 18.1]) { L.a(21.9, f[0], z, 2.8, 0.95, 0.09, C.OLDW); } L.a(20.5, f[0], 16.5, 0.09, 0.95, 3.2, C.OLDW);
    in0(() => {
      G.tex(T.wood); L.a(21.6, f[0], 16.5, 0.26, 2.7, 0.26, C.DARKW, false);
      for (const z of [13.6, 19.4]) { K.beam([L.X + 20.6, f[0] + 2.7, L.Z + z], [L.X + 18.4, f[0] + 1.2, L.Z + z], 0.36, 0.26, C.WOOD, true); L.a(18.2, f[0], z, 0.7, 0.72, 0.7, C.OLDW, false); G.tex(T.plaster); L.a(18.2, f[0] + 0.7, z, 0.58, 0.06, 0.58, 0xd9d4c4, false); G.tex(T.wood); }
    });
    L.solid(17.85, 18.55, f[0], f[0] + 0.76, 13.25, 13.95); L.solid(17.85, 18.55, f[0], f[0] + 0.76, 19.05, 19.75);
    for (const q of [[22.7, 12.5, 0], [22.7, 13.1, 0], [22.7, 12.8, 1], [21.9, 12.4, 0], [16.9, 20.7, 0], [17.7, 20.8, 0], [17.3, 20.7, 1], [22.8, 20.6, 0], [22.8, 20.0, 0], [22.8, 20.3, 1]]) sack(q[0], f[0] + q[2] * 0.3, q[1], q[1] > 20.5 && q[0] < 19);
    L.loot(17.4, 16.9); L.loot(21.8, 19.5);
    /* 2층(가는 층): 맷돌 두 틀과 깔때기 */
    for (const z of [14.2, 18.8]) {
      const g = f[1]; G.tex(T.wood); L.cyl(20.8, g, z, 0.95, 0.95, 0.5, 12, C.OLDW); G.tex(T.concrete); L.cyl(20.8, g + 0.5, z, 0.78, 0.78, 0.24, 12, 0xa9a59a); L.solid(20.0, 21.6, g, g + 0.74, z - 0.8, z + 0.8);
      in0(() => { G.tex(T.wood); G.cyl(L.X + 20.8, g + 1.15, L.Z + z, 0.18, 0.62, 0.62, 4, C.WOOD, Math.PI / 4); for (const a of [-0.55, 0.55]) for (const b of [-0.55, 0.55]) L.a(20.8 + a, g + 0.5, z + b, 0.07, 1.25, 0.07, C.DARKW, false); L.a(20.8, g + 1.74, z, 0.86, 0.03, 0.86, 0xc9a24a, false); });
    }
    in0(() => { G.tex(T.wood); L.a(21.6, f[1], 16.5, 0.24, 2.7, 0.24, C.DARKW, false); });
    L.solid(21.45, 21.75, f[1], f[1] + 2.7, 16.35, 16.65);
    for (const q of [[17.6, 20.7, 0], [18.4, 20.8, 0], [18.0, 20.7, 1], [22.8, 16.0, 0], [22.8, 16.7, 0], [22.8, 16.3, 1]]) sack(q[0], f[1] + q[2] * 0.3, q[1], q[1] > 20);
    G.tex(T.wood); L.a(17.6, f[1], 14.6, 0.7, 0.85, 1.7, C.WOOD); G.tex(T.steel); L.a(17.6, f[1] + 0.85, 14.4, 0.4, 0.35, 0.3, 0x8f9a9c, false);                      // 저울 탁자
    L.loot(18.7, 17.6, 2, f[1]); L.loot(22.6, 12.7, 0, f[1]);
    /* 3층(곡식 층): 뒤주 둘, 창가의 자루 */
    G.tex(T.wood); G.ceil(L.X + 19, B.top - 0.15, L.Z + 16.5, 8.4, 9.4, 0xb39c78); for (const z of [13.6, 16.5, 19.4]) L.a(19, B.top - 0.38, z, 8.4, 0.22, 0.2, C.DARKW, false);
    for (const z of [14.2, 18.8]) { for (const s of [-1, 1]) L.a(20.9, f[2], z + s * 0.95, 2.4, 1.15, 0.09, C.OLDW); for (const s of [-1, 1]) L.a(20.9 + s * 1.2, f[2], z, 0.09, 1.15, 1.9, C.WOOD); G.tex(T.dirt); L.a(20.9, f[2], z, 2.3, 0.75, 1.8, 0xb08d44); G.tex(T.wood); }
    for (const q of [[17.4, 20.8, 0], [18.2, 20.8, 0], [17.9, 20.7, 1], [18.9, 20.8, 0]]) sack(q[0], f[2] + q[2] * 0.3, q[1], true);
    L.loot(17.9, 18.9, 2, f[2]); L.loot(19.0, 12.6, 0, f[2]);

    /* ── 샘과 나무 물길 ── */
    const fy = y + 4.3, z0 = 9.9, X1 = 24.75;
    G.tex(T.stone);
    for (const s of [-1, 1]) L.a(-20.0, y + 2.6, z0 + s * 1.35, 3.2, 3.0, 0.4, 0x6d6a63); L.a(-21.6, y + 3.4, z0, 0.4, 2.7, 3.1, 0x6d6a63); L.a(-18.5, y + 2.6, z0, 0.36, 1.95, 2.4, 0x6d6a63);
    G.tex(T.plaster); L.a(-20.0, y + 4.1, z0, 2.9, 0.5, 2.4, WATER, false);
    G.tex(T.wood);
    L.a(-21.2, y + 6.0, z0, 0.18, 0.14, 3.0, C.DARKW, false); for (const s of [-1.3, 1.3]) L.a(-21.2, y + 4.4, z0 + s, 0.16, 1.7, 0.16, C.DARKW);
    const flume = (x, z, l, al) => {                        // 물길 한 토막: 바닥은 밟고, 옆판은 낮아서 넘어선다
      G.tex(T.wood); L.a(x, fy - 0.16, z, al ? l : 1.5, 0.16, al ? 1.5 : l, C.OLDW); G.ceil(L.X + x, fy - 0.16, L.Z + z, al ? l : 1.5, al ? 1.5 : l, 0x5a4a38);
      for (const s of [-0.7, 0.7]) L.a(x + (al ? 0 : s), fy, z + (al ? s : 0), al ? l : 0.1, 0.42, al ? 0.1 : l, C.WOOD);
    };
    for (let i = 0; i < 9; i++) flume(-18.2 + (i + 0.5) * 4.65, z0, i === 4 ? 4.65 : 4.63, true);
    flume(X1, z0 + 2.2, 4.0, false);
    const wq = (a, b, c, d, len, k) => FLOW.push([a, b, c, d].map((q) => [L.X + q[0], q[1], L.Z + q[2]]).concat([len, k || 1]));
    wq([-18.5, fy + 0.2, z0 - 0.65], [-18.5, fy + 0.2, z0 + 0.65], [X1 + 0.65, fy + 0.16, z0 + 0.65], [X1 + 0.65, fy + 0.16, z0 - 0.65], 43.9); wq([X1 + 0.65, fy + 0.165, z0 + 0.6], [X1 - 0.65, fy + 0.165, z0 + 0.6], [X1 - 0.65, fy + 0.14, z0 + 4.2], [X1 + 0.65, fy + 0.14, z0 + 4.2], 3.6);
    wq([-18.75, y + 4.61, z0 - 0.5], [-18.75, y + 4.61, z0 + 0.5], [-18.3, fy + 0.2, z0 + 0.5], [-18.3, fy + 0.2, z0 - 0.5], 0.6, 1.6);
    G.tex(T.wood);
    for (let i = 1; i < 9; i++) {                            // 가랑이 기둥
      const x = -18.2 + i * 4.65, g0 = L.g(x, z0); if (fy - g0 < 0.6) continue;
      for (const s of [-0.62, 0.62]) L.a(x, g0 - 0.4, z0 + s, 0.2, fy - g0 + 0.24, 0.2, C.DARKW);
      L.a(x, fy - 0.38, z0, 0.24, 0.22, 1.9, C.DARKW, false);
      if (fy - g0 > 2) { K.beam([L.X + x, g0 + 0.3, L.Z + z0 - 0.6], [L.X + x, g0 + 2.6, L.Z + z0 + 0.6], 0.09, 0.12, C.OLDW, true); for (const s of [-1, 1]) K.beam([L.X + x + s * 1.3, fy - 0.3, L.Z + z0], [L.X + x + s * 0.1, fy - 1.5, L.Z + z0], 0.12, 0.12, C.OLDW, true); }
    }
    /* 새는 이음매: 물줄기와 이끼 낀 물웅덩이 */
    { const lx = 0.5, g = L.g(lx, z0 + 0.8); wq([lx - 0.18, fy + 0.1, z0 + 0.78], [lx + 0.18, fy + 0.1, z0 + 0.78], [lx + 0.32, g, z0 + 1.0], [lx - 0.32, g, z0 + 1.0], fy - g, 2.2); G.tex(T.stone); L.cyl(lx, g - 0.02, z0 + 1.2, 0.95, 0.9, 0.05, 9, 0x3b4a3a); G.tex(T.plaster); L.cyl(lx, g + 0.02, z0 + 1.2, 0.7, 0.7, 0.03, 9, WATER); }
    /* 수문 탑: 물길이 꺾이는 돌기둥, 문짝과 손바퀴 */
    G.tex(T.stone); { const g = L.g(X1, z0); L.a(X1, g - 1.0, z0, 1.9, fy - 0.16 - g + 1.0, 1.9, 0x857f74); }
    G.tex(T.wood); for (const s of [-0.85, 0.85]) L.a(X1 + s, fy, z0 + 0.95, 0.16, 1.9, 0.16, C.DARKW); L.a(X1, fy + 1.8, z0 + 0.95, 2.0, 0.18, 0.2, C.DARKW, false); L.a(X1, fy + 0.45, z0 + 0.95, 1.4, 0.7, 0.07, 0x5d4a34, false); G.tex(T.plaster); L.a(X1, fy + 1.1, z0 + 0.95, 0.06, 0.75, 0.06, C.IRON, false); K.drumH(L.X + X1, fy + 1.95, L.Z + z0 + 0.72, 0.3, 0.06, 'z', 8, 0xb08a2e, 0xb08a2e);
    /* 2층 문 앞의 난간마루: 물길과 이어진다 */
    G.tex(T.wood); L.a(20.7, B.y + 2.86, 11.0, 3.4, 0.14, 1.1, 0x86735a); G.ceil(L.X + 20.7, B.y + 2.86, L.Z + 11.0, 3.4, 1.1, 0x5a4a38); for (const x of [19.1, 22.3]) K.beam([L.X + x, B.y + 1.7, L.Z + 11.45], [L.X + x, B.y + 2.7, L.Z + 10.6], 0.12, 0.14, C.DARKW, true); L.a(19.05, B.y + 3.0, 11.0, 0.08, 0.9, 1.1, C.OLDW);
    L.sign(-6.6, fy - 0.62, z0 - 0.8, 'n', 2.6, 0.42, '물길 밟지 마시오', '#d9cfae', '#7a2a1c');

    /* 물레 자리: 돌 물받이, 떨어지는 물, 충돌 상자. 물레 자체는 도는 메시라 아래 init에서 만든다 */
    const wy = y + 1.1, wz = 16.5;
    G.tex(T.stone); L.a(26.15, y - 4.2, 16.6, 0.5, 2.95, 10.6, 0x8d877d); L.a(24.9, y - 4.2, 11.5, 2.6, 3.45, 0.5, 0x77726a); L.a(25.0, y - 4.2, 17, 2.2, 1.9, 10.8, 0x5f5b54);
    G.tex(T.plaster); L.a(25.0, y - 2.35, 16.9, 2.1, 0.5, 10.4, WATER, false); wq([24.0, y - 1.82, 11.9], [25.95, y - 1.82, 11.9], [25.95, y - 1.84, 22.1], [24.0, y - 1.84, 22.1], 10.2, 0.8); wq([24.3, y - 1.79, 13.4], [25.7, y - 1.79, 13.4], [25.8, y - 1.78, 15.6], [24.2, y - 1.78, 15.6], 2.2, 3.4);
    wq([24.15, fy + 0.15, 14.08], [25.35, fy + 0.15, 14.08], [25.3, y + 3.2, 14.55], [24.2, y + 3.2, 14.55], 1.4, 2.2);
    wq([24.1, y - 1.84, 22.08], [25.9, y - 1.84, 22.08], [26.1, 0.02, 23.2], [24.0, 0.02, 23.2], 1.9, 2); wq([24.0, 0.03, 23.2], [26.1, 0.03, 23.2], [26.6, 0.03, 25.0], [23.6, 0.03, 25.0], 2.4, 3.2);
    for (const q of [[2.9, 1.1], [2.15, 2.15], [1.1, 2.9]]) L.solid(24.15, 25.35, wy - q[1], wy + q[1], wz - q[0], wz + q[0]);
    G.tex(T.wood); L.a(25.85, wy - 0.4, wz, 0.5, 0.35, 0.9, C.DARKW, false);

    /* ── 곡식 창고: 돌 밑동에 널벽, 두 층 ── */
    const Q = G.bld({ x: L.X - 10.3, z: L.Z + 3, w: 6.6, d: 9, n: 2, h: 2.75, roof: 'gable', use: 'store', loot: 1, stair: 'nw', tex: T.wood, wall: 0x8f7a5e, base: 0x7d6a52, trim: 0x5a4632, roofC: 0x5a6a70, floor: 0x86694a, win: { w: 0.9, h: 0.8, sill: 1.3, gap: 2.8 }, doors: [{ s: 'e', c: -1.2, w: 1.8 }, { s: 's', c: 1.3, w: 1.2 }] });
    G.tex(T.stone); for (const s of [-1, 1]) L.a(-10.3 + s * 3.36, Q.y - 0.4, 3 + (s > 0 ? 2.7 : 0), 0.12, 1.25, s > 0 ? 3.7 : 9.1, 0x716d66, false);
    L.sign(-6.94, Q.y + 2.9, 1.8, 'e', 1.9, 0.44, '곡식 창고', '#4a3a26', '#efe2ba'); sack(-6.5, L.g(-6.5, 4.6), 4.6); sack(-6.5, L.g(-6.5, 5.4), 5.4); sack(-6.5, L.g(-6.5, 5) + 0.3, 5.0);

    /* ── 방앗간집과 뜰 ── */
    const H = G.bld({ x: L.X + 10, z: L.Z - 8.4, w: 8, d: 6.6, n: 1, h: 2.9, roof: 'gable', use: 'home', doors: [{ s: 's', c: -1.4 }, { s: 'e', c: 0.8, w: 1.2 }], stair: false, wall: 0xd6cfba, base: 0xd6cfba, trim: TEAL, roofC: RUST });
    L.sign(9.7, H.y + 1.7, -5.04, 's', 0.7, 0.26, '방앗간집', '#4a3a26', '#efe6cc');
    G.tex(T.wood); K.lean(L, 6.2, 11.2, -5.1, -3.3, H.y + 2.62, H.y + 2.35, RUST); for (const x of [6.4, 11.0]) L.a(x, y - 0.2, -3.5, 0.13, 2.65, 0.13, C.WHITE);
    L.b(6.9, 0, -4.6, 1.2, 0.44, 0.45, C.WOOD); for (let i = 0; i < 3; i++) for (let j = 0; j < 4 - i; j++) { G.tex(T.wood); L.b(5.6, 0.02 + i * 0.26, -10.9 + j * 0.62 + i * 0.3, 0.8, 0.24, 0.54, j % 2 ? 0x8a6a45 : 0x6f5538, i * 4 + j < 7); }
    /* 층진 텃밭: 돌담 두 줄로 강까지 내려간다. 벌통, 콩 받침대 */
    G.stone(L.X + 15.6, L.Z - 15.6, 9, true, 0, 0.95); G.stone(L.X + 19.6, L.Z - 14.6, 4, false, 0, 0.9); G.stone(L.X + 19.6, L.Z - 7.6, 5, false, 0, 0.9); G.stone(L.X + 25.0, L.Z - 15.6, 4.4, false, 0, 0.9); G.stone(L.X + 25.0, L.Z - 7.6, 4.4, false, 0, 0.9);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { L.plant('crop', 16.4 + (j % 2) * 1.6, -14 + i * 1.8 + (j > 1 ? 0.8 : 0), 0.9); if (j < 2) L.plant('crop', 21.2 + j * 1.7, -14 + i * 2.6, 1); }
    G.tex(T.wood); for (let i = 0; i < 3; i++) { const x = 21.6, z = -13.6 + i * 1.5, g = L.g(x, z); for (const s of [-0.5, 0.5]) K.beam([L.X + x + s, g, L.Z + z], [L.X + x, g + 1.9, L.Z + z], 0.05, 0.05, C.OLDW); }
    for (const q of [[17.0, -4.0, 0xc9a640], [18.0, -4.2, 0x3f6b86], [19.0, -4.0, 0xd8d2bd]]) { G.tex(T.wood); L.b(q[0], 0, q[1], 0.1, 0.3, 0.4, C.DARKW, false); L.b(q[0], 0.25, q[1], 0.55, 0.6, 0.5, q[2]); L.b(q[0], 0.85, q[1], 0.68, 0.08, 0.62, 0x7f8886, false); }
    L.plant('camellia', 14.9, -5.2, 1); L.plant('flower', 12.4, -4.2, 1); L.plant('flower', 5.2, -6.6, 1); L.plant('broad', 3.6, -12.4, 1.2); L.plant('broad', 15.4, -19.8, 1.0); L.loot(22.6, -9.2); L.loot(4.4, -8.8);

    /* ── 나루와 조각배 ── */
    const jy = 1.0, jz = -10.6;
    G.tex(T.wood); for (let i = 0; i < 17; i++) L.a(27.4 + i * 0.7, jy - 0.1, jz, 0.62, 0.1, 2.1, i % 3 ? 0x8a6a48 : 0x7c5e40, false);
    for (const s of [-0.95, 0.95]) { L.a(33, jy - 0.28, jz + s, 11.8, 0.18, 0.18, C.DARKW, false); for (const x of [30, 34.4, 38.6]) L.a(x, L.g(x, jz + s) - 0.5, jz + s, 0.24, jy - L.g(x, jz + s) + (x > 38 ? 1.4 : 0.5), 0.24, 0x5c4430); }
    L.solid(27.0, 38.95, jy - 0.7, jy, jz - 1.05, jz + 1.05); G.decks.push({ x0: L.X + 27.0, x1: L.X + 38.95, z0: L.Z + jz - 1.05, z1: L.Z + jz + 1.05, y: jy }); L.foot(30, 39, jz - 1.05, jz + 1.05);
    L.b(28.4, 0.0, -13.2, 0.5, 0.9, 0.5, C.OLDW); L.barrel(31.0, -9.95 + 0.0, 0); L.loot(37.6, jz, 2);
    { const bx = 35.4, bz = -13.0, h = 0.02, col = 0x3f6b86; G.tex(T.wood);                     // 조각배
      L.a(bx, h - 0.25, bz, 3.0, 0.3, 1.1, 0x6a5238); for (const s of [-1, 1]) F([L.X + bx - 1.7, h + 0.5, L.Z + bz + s * 0.62], [L.X + bx + 1.5, h + 0.5, L.Z + bz + s * 0.66], [L.X + bx + 1.4, h - 0.2, L.Z + bz + s * 0.46], [L.X + bx - 1.4, h - 0.2, L.Z + bz + s * 0.44], [0, 0, s], col), F([L.X + bx - 1.7, h + 0.5, L.Z + bz + s * 0.6], [L.X + bx + 1.5, h + 0.5, L.Z + bz + s * 0.64], [L.X + bx + 1.4, h - 0.2, L.Z + bz + s * 0.44], [L.X + bx - 1.4, h - 0.2, L.Z + bz + s * 0.42], [0, 0, -s], 0x8a6a48), F([L.X + bx + 1.5, h + 0.5, L.Z + bz + s * 0.66], [L.X + bx + 2.3, h + 0.62, L.Z + bz], [L.X + bx + 2.0, h - 0.1, L.Z + bz], [L.X + bx + 1.4, h - 0.2, L.Z + bz + s * 0.46], [0.5, 0, s], col);
      G.quad([L.X + bx - 1.7, h + 0.5, L.Z + bz - 0.62], [L.X + bx - 1.7, h + 0.5, L.Z + bz + 0.62], [L.X + bx - 1.4, h - 0.2, L.Z + bz + 0.44], [L.X + bx - 1.4, h - 0.2, L.Z + bz - 0.44], col, true); for (const u of [-0.8, 0.5]) L.a(bx + u, h + 0.22, bz, 0.32, 0.05, 1.12, 0x9a7a4e, false); L.solid(bx - 1.7, bx + 1.7, h - 0.3, h + 0.45, bz - 0.62, bz + 0.62); }
    for (const q of [[27.4, -19], [28.4, -17.4], [28.8, -5.4], [27.2, 24.6], [28.0, 26.4], [26.4, 27.6], [29.4, -21.5], [27.6, 9.0]]) L.plant('reed', q[0], q[1], 1);

    /* ── 마당 ── */
    G.steps(L.X - 10.4, L.Z + 12.9, 'w', y + 0.05, y + 4.95, 1.7, 0x7d786e);                      // 벼랑으로 오르는 돌층계(물길 머리로 간다)
    G.tex(T.stone); G.tex(T.rock); for (const q of [[13.2, 13.4, 0.5], [13.4, 14.8, 0.66]]) { K.drumH(L.X + q[0], y + 0.72, L.Z + q[1], 0.75, 0.26, 'z', 12, 0x8d8a80, 0x9a968c); L.solid(q[0] - 0.7, q[0] + 0.7, y, y + 1.4, q[1] - 0.14, q[1] + 0.14); }      // 갈다 만 맷돌
    G.tex(T.wood); { const x = 8.4, z = 12.6, g = L.g(x, z);                                      // 손수레와 자루
      L.a(x, g + 0.55, z, 2.0, 0.1, 1.1, C.WOOD); for (const s of [-0.52, 0.52]) { L.a(x, g + 0.65, z + s, 2.0, 0.25, 0.06, C.OLDW, false); K.beam([L.X + x + 1.0, g + 0.6, L.Z + z + s], [L.X + x + 2.0, g + 0.3, L.Z + z + s], 0.06, 0.07, C.DARKW); K.drumH(L.X + x - 0.2, g + 0.45, L.Z + z + s * 1.24, 0.45, 0.08, 'z', 10, C.DARKW, C.OLDW); } sack(x - 0.4, g + 0.66, z, true); sack(x + 0.4, g + 0.66, z, false); L.solid(x - 1, x + 1, g + 0.5, g + 0.95, z - 0.6, z + 0.6); }
    L.pallet(2.6, 13.2, 3, 0); L.pallet(4.0, 13.4, 2, 0); L.pallet(-3.4, 12.6, 2, 0xc9a24a); L.barrel(-1.6, 12.8, 0x6a5238); L.barrel(-0.9, 13.3, 0x6a5238); G.crate(L.X + 11.4, L.Z + 10.7, 1.0); L.loot(6.0, 14.2);
    G.stone(L.X - 4, L.Z + 15.6, 13, true, 0, 1.05); G.stone(L.X + 9.2, L.Z + 15.6, 5, false, 0, 1.0);
    G.tex(T.wood); for (const z of [9.1, 7.3]) L.b(5.4, 0, z, 0.12, 2.2, 0.12, C.DARKW, z < 8); L.sign(5.47, L.g(5.4, 8.2) + 1.75, 8.2, 'e', 1.9, 0.6, '물레방앗간\n방아 삯은 곡식으로', '#e9e2cf', '#2d4b54'); L.sign(5.33, L.g(5.4, 8.2) + 1.75, 8.2, 'w', 1.9, 0.6, '재 섞인 강물\n마시지 말 것', '#d8c24a', '#24221c');
    L.plant('broad', -15.6, 15.4, 1.1); L.plant('broad', 12.6, 24.2, 1.2); L.plant('camellia', -5.6, 9.0 - 0.2, 0.9); L.plant('flower', -4.6, 8.4, 1); L.plant('broad', -20.5, 5.6, 1.2);
    L.loot(-19.9, 13.0); L.loot(17.2, 25.4);
    L.car(2, 6.9, Math.PI / 2); L.car(10, -17, Math.PI / 2);
    G.tex(prev);
  });

  /* 도는 물레와 톱니바퀴: 섬에 하나뿐인 작은 메시 둘. 200 m 안에서만 돌리고 그린다 */
  G.on('init', () => {
    const P = G.poiById.mill, pos = [], col = [];
    const bar = (c, u, v, w, su, sv, sw, color, k) => {      // 가운데 c, 축 셋(단위 벡터)과 크기로 놓는 각재
      const q = G.hexRGB(color), a = [], put = (i) => { pos.push(a[i][0], a[i][1], a[i][2]); col.push(q[0] * k, q[1] * k, q[2] * k); };
      for (let i = 0; i < 8; i++) { const s = [(i & 1 ? 1 : -1) * su / 2, (i & 2 ? 1 : -1) * sv / 2, (i & 4 ? 1 : -1) * sw / 2]; a.push([0, 1, 2].map((j) => c[j] + u[j] * s[0] + v[j] * s[1] + w[j] * s[2])); }
      for (const f of [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]]) for (const i of [0, 1, 2, 0, 2, 3]) put(f[i]);
    };
    const X = [1, 0, 0], N = 16;
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2, R = [0, Math.cos(t), Math.sin(t)], Q = [0, -Math.sin(t), Math.cos(t)], at = (rr, x) => [x, R[1] * rr, R[2] * rr], k = 0.86 + ((i * 7) % 5) * 0.06;
      for (const s of [-0.6, 0.6]) { const m = t + Math.PI / N, R2 = [0, Math.cos(m), Math.sin(m)], Q2 = [0, -Math.sin(m), Math.cos(m)]; bar([s, R2[1] * (WR - 0.32), R2[2] * (WR - 0.32)], X, R2, Q2, 0.1, 0.46, 1.18, 0x6f5538, k); if (i % 2 === 0) bar(at(WR * 0.48, s), X, R, Q, 0.12, WR * 0.86, 0.17, 0x5a4632, k); }
      bar(at(WR - 0.28, 0), X, R, Q, 1.12, 0.62, 0.06, i % 5 ? 0x86694a : 0x4f5a3c, k);
      bar([0, R[1] * (WR - 0.56) + Q[1] * 0.5, R[2] * (WR - 0.56) + Q[2] * 0.5], X, R, Q, 1.12, 0.05, 1.04, 0x6f5538, k);
    }
    for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI / 2; bar([-0.55, 0, 0], X, [0, Math.cos(t), Math.sin(t)], [0, -Math.sin(t), Math.cos(t)], 3.4, 0.38, 0.38 * 0.6, 0x4a3a2a, 1); }
    for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2, R = [0, Math.cos(t), Math.sin(t)], Q = [0, -Math.sin(t), Math.cos(t)]; bar([-1.95, R[1] * 0.92, R[2] * 0.92], X, R, Q, 0.18, 0.2, 0.42, 0x7d6a52, 1); bar([-2.1, R[1] * 0.92, R[2] * 0.92], X, R, Q, 0.16, 0.1, 0.1, 0xb39c78, 1); if (i % 4 === 0) bar([-1.95, R[1] * 0.45, R[2] * 0.45], X, R, Q, 0.12, 0.85, 0.12, 0x5a4632, 1); }
    const mat = G.cloudify ? G.cloudify(new THREE.MeshLambertMaterial({ vertexColors: true })) : new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = () => { const g = G.geoFrom(pos, col); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; G.scene.add(m); pos.length = col.length = 0; return m; };
    wheel = mesh(); wheel.position.set(P.x + 24.75, P.y + 1.1, P.z + 16.5);
    /* 흐르는 물: 줄무늬 그림을 물길을 따라 밀어 준다 */
    if (FLOW.length) {
      const c = document.createElement('canvas'), g = c.getContext('2d'), r = G.mulberry(9), ps = [], uv = [], ix = [];
      c.width = 64; c.height = 256; g.fillStyle = '#2b6673'; g.fillRect(0, 0, 64, 256);
      for (let i = 0; i < 90; i++) { const x = r() * 64, yy = r() * 256, h = 14 + r() * 70; g.strokeStyle = 'rgba(' + (r() < 0.6 ? '190,222,224,' : '16,58,72,') + (0.12 + r() * 0.32).toFixed(2) + ')'; g.lineWidth = 0.7 + r() * 2.2; for (const o of [0, -256]) { g.beginPath(); g.moveTo(x, yy + o); g.quadraticCurveTo(x + (r() - 0.5) * 5, yy + o + h / 2, x, yy + o + h); g.stroke(); } }
      for (const q of FLOW) { const v = q[4] / 2.4 / q[5], n = ps.length / 3; for (let i = 0; i < 4; i++) { ps.push(...q[i]); uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? -v : 0); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }
      const t = new THREE.CanvasTexture(c), geo = new THREE.BufferGeometry(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
      geo.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals(); geo.computeBoundingSphere();
      stream = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ map: t, specular: 0x9fc4cc, shininess: 60, transparent: true, opacity: 0.88, side: THREE.DoubleSide })); stream.matrixAutoUpdate = false; stream.renderOrder = 1; G.scene.add(stream);
    }
    const Y = [0, 1, 0];
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, R = [Math.cos(t), 0, Math.sin(t)], Q = [-Math.sin(t), 0, Math.cos(t)]; bar([R[0] * 0.62, 0, R[2] * 0.62], Y, R, Q, 0.16, 0.18, 0.36, 0x7d6a52, 1); bar([R[0] * 0.74, -0.02, R[2] * 0.74], Y, R, Q, 0.1, 0.14, 0.1, 0xb39c78, 1); if (i % 3 === 0) bar([R[0] * 0.3, 0, R[2] * 0.3], Y, R, Q, 0.1, 0.55, 0.12, 0x5a4632, 1); }
    gear = mesh(); gear.position.set(P.x + 21.6, P.y + 2.25, P.z + 16.5);
  });
  const EYE = new THREE.Vector3();
  G.on('tick', (dt) => {
    if (!wheel) return;
    G.camera.getWorldPosition(EYE);
    const dx = EYE.x - wheel.position.x, dz = EYE.z - wheel.position.z, d = dx * dx + dz * dz, near = d < 40000;
    wheel.visible = d < 360000; gear.visible = d < 2500; if (stream) stream.visible = d < 250000;
    if (!near) return;
    wheel.rotation.x -= dt * 0.42; gear.rotation.y += dt * 0.62; if (stream) { const o = stream.material.map.offset; o.y = (o.y + dt * 0.55) % 1; }
  });
  G.on('groundmask', (g, P, k) => {
    const X = G.poiById.mill.x, Z = G.poiById.mill.z;
    K.grass(g, P, k, X + 20, Z - 9, 9, 12, 0.75); K.paint(g, P, k, X + 17.2, Z - 11, 3.2, 7, 'rgb(120,0,0)', 0.8); K.paint(g, P, k, X + 22, Z - 11, 3.4, 7, 'rgb(110,0,0)', 0.8); K.grass(g, P, k, X - 1, Z + 17.4, 18, 3, 0.7);
  });
  G.on('chart', (g, M, k) => {
    const X = G.poiById.mill.x, Z = G.poiById.mill.z;
    g.save(); g.strokeStyle = 'rgba(70,120,140,0.9)'; g.lineWidth = Math.max(0.8, 1.4 * k); g.beginPath(); g.moveTo(M(X - 19), M(Z + 9.9)); g.lineTo(M(X + 24.75), M(Z + 9.9)); g.lineTo(M(X + 24.75), M(Z + 14)); g.stroke(); g.restore();
  });

  /* ═════════ 감귤 과수원 ═════════
     검은 돌담과 산울타리, 키 큰 방풍 솔이 귤나무밭을 방처럼 나눈다. 한가운데 선과장(지붕 위의 커다란 귤 모형이 표지)과 앞마당, 남서와 동쪽에 농가 둘과 마당,
     북쪽 비탈은 층진 밭: 외줄 궤도차가 귤을 실어 내린다. 남쪽 밭 사이에 원두막 */
  K.place('grove', () => {
    const L = K.at(G.poiById.grove), y = L.y, r = G.mulberry(77123), prev = G.tex(T.plaster), in0 = (fn) => { const p = G.indoor(true); fn(); G.indoor(p); };
    const ORANGE = 0xd9742b, CRATE = 0xc9a02e, st = (x, z, len, al, h) => G.stone(L.X + x, L.Z + z, len, al, 0, h || 1.15);
    const trail = (x, z) => Math.abs(x - (-3 - (z + 3) * 0.4253)) * 0.92;          // 남서쪽 오솔길 가운데까지의 거리
    const tree = (x, z) => { L.plant('mandarin', x + (r() - 0.5) * 0.7, z + (r() - 0.5) * 0.7, 0.86 + r() * 0.26); };
    const hedge = (x, z, len, al) => { const n = Math.round(len / 1.1); for (let i = 0; i <= n; i++) L.plant('hedge', x + (al ? (len * i) / n : 0), z + (al ? 0 : (len * i) / n), 1); };
    /* 노란 귤 상자 무더기: 가로로 n줄, m단 */
    const crates = (x, z, n, m, al, full) => {
      const g = L.g(x, z), W = 0.62 * n; G.tex(T.plaster);
      for (let i = 0; i < m; i++) { L.a(x, g + i * 0.36, z, al ? W : 0.46, 0.32, al ? 0.46 : W, i % 2 ? CRATE : 0xb98f28, false); L.a(x, g + i * 0.36 + 0.31, z, (al ? W : 0.46) + 0.05, 0.05, (al ? 0.46 : W) + 0.05, 0x8f6c1e, false); }
      if (full) { G.tex(T.dirt); L.a(x, g + m * 0.36 - 0.02, z, al ? W - 0.1 : 0.36, 0.08, al ? 0.36 : W - 0.1, ORANGE, false); }
      L.solid(x - (al ? W / 2 : 0.24), x + (al ? W / 2 : 0.24), g, g + m * 0.36, z - (al ? 0.24 : W / 2), z + (al ? 0.24 : W / 2));
    };
    const ladder = (x, z) => { const g = L.g(x, z); G.tex(T.wood); for (const s of [-0.28, 0.28]) { K.beam([L.X + x + s, g, L.Z + z - 0.55], [L.X + x + s * 0.6, g + 2.0, L.Z + z], 0.06, 0.08, C.OLDW); K.beam([L.X + x + s, g, L.Z + z + 0.55], [L.X + x + s * 0.6, g + 2.0, L.Z + z], 0.05, 0.06, C.OLDW); } for (let i = 1; i < 6; i++) L.a(x, g + i * 0.36, z - 0.55 + i * 0.1, 0.56 - i * 0.04, 0.05, 0.1, C.OLDW, false); };

    /* ── 선과장: 귤을 고르고 담는 큰 채 ── */
    const B = K.hall(L, {
      x: 4.5, z: -15.6, w: 16, d: 10, h: 4.3, rh: 2.4, ax: true, wall: 0xc4b48c, tex: T.ribbed, base: 1.0, trim: TEAL, roofC: 0x3f6072, floor: 0x8b877c,
      open: {
        s: [{ c: -4.2, w: 4.0, y0: 0, y1: 3.2, door: 1 }, { c: 3.6, w: 4.0, y0: 0, y1: 3.2, door: 1 }], n: [{ c: -6.2, w: 1.8, y0: 0, y1: 2.3, door: 1 }, { c: -1.5, w: 1.6, y0: 1.5, y1: 2.6 }, { c: 2.5, w: 1.6, y0: 1.5, y1: 2.6 }],
        e: [{ c: 1.6, w: 1.4, y0: 0, y1: 2.2, door: 1 }, { c: -2.4, w: 1.6, y0: 1.4, y1: 2.6 }], w: [{ c: 0.6, w: 1.6, y0: 1.4, y1: 2.6 }]
      }
    }), f = B.y + 0.06, lo = f + 2.6;
    G.tex(T.wood);                                           // 동쪽 끝의 다락(빈 상자 보관): 층계와 상자 더미로 오른다
    L.a(10.45, lo - 0.18, -15.6, 3.6, 0.18, 9.4, 0x8a7352); G.ceil(L.X + 10.45, lo - 0.18, L.Z - 15.6, 3.6, 9.4, 0x8a7352); for (const z of [-19.4, -15.0, -12.2]) L.a(8.75, f, z, 0.2, 2.5, 0.2, C.DARKW); L.a(8.72, lo, -16.6, 0.08, 0.95, 5.2, C.OLDW);
    K.stair(L, 6.0, -19.95, 'e', f, lo, 1.05, 0, B);
    L.loot(10.9, -13.2, 2, lo); G.tex(T.plaster); for (const q of [[11.6, -19.3, 3], [11.6, -17.9, 4], [11.6, -16.4, 2]]) { L.a(q[0], lo, q[1], 0.9, 0.36 * q[2], 1.2, CRATE); for (let i = 1; i < q[2]; i++) L.a(q[0], lo + i * 0.36 - 0.03, q[1], 0.94, 0.05, 1.24, 0x8f6c1e, false); }
    in0(() => {                                              // 고르는 기계: 받이 통, 굴림대, 크기별 칸
      G.tex(T.plaster); L.a(1.2, f + 0.7, -16.2, 8.0, 0.14, 1.0, 0x4f7a86, false); for (const x of [-2.2, 0.4, 3.0, 4.8]) L.a(x, f, -16.2, 0.12, 0.7, 0.8, 0x5d6669, false); for (let i = 0; i < 12; i++) L.a(-2.4 + i * 0.64, f + 0.84, -16.2, 0.08, 0.05, 0.92, 0xb9c0bd, false);
      G.tex(T.steel); K.drumH(L.X + 2.0, f + 1.22, L.Z - 16.2, 0.44, 3.2, 'x', 10, 0x8f9a9c, 0x5d6669);
      G.tex(T.dirt); for (let i = 0; i < 9; i++) L.a(-2.4 + r() * 2.2, f + 0.86, -16.5 + r() * 0.6, 0.14, 0.13, 0.14, ORANGE, false);
      G.tex(T.plaster); for (let i = 0; i < 4; i++) { L.a(0.2 + i * 1.3, f + 0.3, -15.2, 1.2, 0.3, 0.9, 0xc4beb0, false); L.a(0.2 + i * 1.3, f + 0.56, -15.2, 1.05, 0.08, 0.75, ORANGE, false); }
      for (const x of [0, 6]) { L.a(x, B.top - 0.5, -14.6, 0.9, 0.12, 0.2, 0xfff0bc, false); }
    });
    L.solid(-2.8, 5.2, f + 0.55, f + 0.9, -16.7, -15.7); L.solid(-0.4, 4.7, f + 0.3, f + 0.62, -15.65, -14.75);
    G.tex(T.plaster); L.a(-2.6, f, -19.6, 1.1, 0.8, 1.6, 0x8f9a9c); L.a(-2.6, f + 0.8, -19.6, 0.4, 0.5, 0.1, 0x20262a, false);
    crates(6.2, -12.0, 4, 4, true, 1); crates(-2.5, -11.6, 3, 3, true, 1); crates(7.8, -14.2, 3, 3, false, 0); crates(3.4, -20.0, 3, 5, true, 0); L.loot(-1.2, -18.6); L.loot(6.4, -16.4);
    /* 앞 차양과 싣고 있던 짐차 */
    G.tex(T.plaster); for (const x of [-3.2, 0.6, 4.4, 8.2, 12.2]) L.a(x, y - 0.2, -7.4, 0.14, 3.45, 0.14, TEAL); K.lean(L, -3.9, 12.9, -10.55, -7.1, B.y + 3.55, B.y + 3.1, 0x3f6072, false, 0x9fb0b4);
    L.sign(4.5, B.y + 4.0, -10.42, 's', 4.6, 0.62, '감귤 과수원 선과장', '#e6dcc0', '#a34a12'); crates(4.2, -9.5, 4, 3, true, 1); crates(11.4, -9.6, 3, 2, true, 1); crates(-2.8, -9.4, 2, 4, false, 0);
    L.truck(-10.8, -4.0, 'e', 0xb8a24a, (b, q) => { for (const u of [-1.9, -0.9, 0.1]) { G.tex(T.plaster); q(u, 0.76, 0, 0.8, 0.7, 1.5, CRATE); G.tex(T.dirt); q(u, 1.46, 0, 0.7, 0.07, 1.36, ORANGE, false); } });
    /* 지붕 위의 커다란 귤: 400 m 밖에서도 보이는 표지 */
    { const ox = L.X + 4.5, oy = B.top + 4.55, oz = L.Z - 15.6, R = 2.15, p = (i, j) => { const a = (i / 12) * Math.PI * 2, b = (j / 7) * Math.PI, k = Math.sin(b) * R; return [ox + Math.cos(a) * k, oy + Math.cos(b) * R * 0.86, oz + Math.sin(a) * k]; };
      G.tex(T.plaster); for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); F(j ? a : p(i, 0), b, c, d, j === 0 ? [0, 1, 0] : [(a[0] + c[0]) / 2 - ox, (a[1] + c[1]) / 2 - oy, (a[2] + c[2]) / 2 - oz], j === 0 ? 0xb5601c : 0xd9701f); }
      G.tex(T.wood); G.cyl(ox, oy + R * 0.8, oz, 0.16, 0.12, 0.6, 6, 0x5a4632); G.tex(T.grass); for (const s of [-1, 1]) G.quad([ox, oy + R * 0.98, oz], [ox + s * 0.7, oy + R * 1.12, oz - 0.5], [ox + s * 1.7, oy + R * 0.98, oz], [ox + s * 0.7, oy + R * 1.05, oz + 0.5], 0x3f6b34, true);
      G.tex(T.plaster); for (const a of [-1.2, 1.2]) for (const b of [-1.0, 1.0]) K.beam([ox + a, B.top + 1.78, oz + b * 1.4], [ox + a * 0.7, oy - R * 0.55, oz + b * 0.8], 0.14, 0.16, 0x5d6669, true);
      G.solid(ox - 1.7, ox + 1.7, oy - 1.3, oy + 1.3, oz - 1.7, oz + 1.7); G.solid(ox - 1.0, ox + 1.0, oy - 1.8, oy + 1.85, oz - 1.0, oz + 1.0); }

    /* ── 농가 하나(남서): 두 층, 돌담 마당 ── */
    const H = G.bld({ x: L.X - 27, z: L.Z + 8.2, w: 9.4, d: 7.6, n: 2, h: 2.8, roof: 'gable', use: 'home', loot: 1, doors: [{ s: 'e', c: 1.6 }, { s: 's', c: 2.4, w: 1.2 }], stair: 'nw', wall: 0xd6cfba, base: 0x9a9488, trim: 0x6a4e34, roofC: RUST });
    st(-14.4, 1.2, 6.4, false); st(-14.4, 11.0, 5.4, false); st(-32.4, 1.2, 18, true); st(-32.4, 16.6, 14, true); L.plant('camellia', -21.2, 13.6, 1); L.plant('broad', -16.2, 12.9, 1.1); L.plant('flower', -21.4, 4.0, 1); L.plant('flower', -22.4, 15.4, 1);
    for (const q of [[-19.6, 2.6], [-18.6, 2.4], [-18.9, 3.5], [-17.8, 3.0]]) { const g = L.g(q[0], q[1]); G.tex(T.plaster); L.cyl(q[0], g, q[1], 0.3, 0.42, 0.42, 9, 0x4a3226); L.cyl(q[0], g + 0.42, q[1], 0.42, 0.24, 0.3, 9, 0x4a3226); L.cyl(q[0], g + 0.72, q[1], 0.28, 0.2, 0.08, 9, 0x5a4030); L.solid(q[0] - 0.36, q[0] + 0.36, g, g + 0.78, q[1] - 0.36, q[1] + 0.36); }
    G.tex(T.wood); for (const q of [[-18.4, 7.2], [-19.4, 12.9]]) { for (const s of [-0.9, 0.9]) L.b(q[0] + s, 0, q[1], 0.09, 0.8, 1.1, C.DARKW, false); L.b(q[0], 0.8, q[1], 2.2, 0.06, 1.3, 0x9a7a4e); G.tex(T.dirt); L.b(q[0], 0.86, q[1], 2.0, 0.05, 1.1, 0xc07a30, false); G.tex(T.wood); }                    // 귤껍질 말리는 평상
    L.b(-21.4, 0, 6.2, 0.6, 0.44, 1.7, C.WOOD); G.tex(T.stone); L.cyl(-16.4, y, 5.2, 0.8, 0.8, 0.8, 9, 0x77726a); K.round(L.X - 16.4, L.Z + 5.2, 0.8, y, y + 0.8); G.tex(T.wood); for (const s of [-0.75, 0.75]) L.b(-16.4 + s, 0, 5.2, 0.1, 2.0, 0.1, C.DARKW, false); K.lean(L, -17.5, -15.3, 4.4, 6.0, y + 2.1, y + 2.0, RUST); G.tex(T.plaster); L.a(-16.4, y + 0.72, 5.2, 1.1, 0.03, 1.1, 0x24414f, false);
    L.sign(-22.28, H.y + 1.62, 8.4, 'e', 0.7, 0.26, '윗귤집', '#4a3a26', '#efe6cc'); L.loot(-16.0, 15.0);

    /* ── 농가 둘(동쪽): 낮은 돌집과 헛간 ── */
    const E = G.bld({ x: L.X + 24, z: L.Z + 8, w: 8.6, d: 7, n: 1, h: 2.9, roof: 'gable', use: 'home', loot: 1, split: true, doors: [{ s: 'w', c: -0.6 }, { s: 's', c: 1.8, w: 1.2 }], stair: false, tex: T.stone, wall: 0xb4ada0, trim: 0xd6cfba, roofC: 0x3f6072 });
    G.house(L.X + 29.6, L.Z + 14.6, 4, 3.6, 2.4, 'w', 0x8f7a5e, 0x5a6a70, 1.3, 2.0, T.wood);
    st(14.6, 2.2, 4.6, false); st(14.6, 10.2, 6.6, false); st(14.6, 16.9, 5.4, true); st(23, 16.9, 9.6, true); st(14.6, 2.0, 18, true); hedge(32.8, 3.4, 9, false); L.plant('camellia', 18.4, 4.0, 1); L.plant('flower', 18.4, 11.8, 1); L.plant('broad', 16.8, 14.2, 1.0);
    L.sign(19.58, E.y + 1.62, 6.1, 'w', 0.7, 0.26, '아랫귤집', '#4a3a26', '#efe6cc'); G.tex(T.wood); L.b(17.4, 0, 8.6, 1.6, 0.42, 1.2, C.WOOD); G.tex(T.plaster); for (const x of [20.4, 26.6]) L.b(x, 0, 14.4, 0.09, 2.0, 0.09, C.DARKW, false); L.b(23.5, 1.9, 14.4, 6.2, 0.02, 0.02, 0xcfcabc, false); for (const q of [[21.6, 0.9, 1.2, 0x3f6b86], [23.0, 0.8, 0.8, 0xd9d6cc], [24.8, 1.4, 1.2, 0xc9a06a]]) L.b(q[0], 1.9 - q[2], 14.4, q[1], q[2], 0.03, q[3], false);
    crates(18.0, 15.8, 3, 2, true, 1); L.barrel(28.4, 12.0, 0x3b5560); L.loot(20.6, 13.0);

    /* ── 귤밭: 돌담과 산울타리로 나눈 방들 ── */
    /* 북서밭 */
    st(-33, -8.4, 11.4, true); st(-18.4, -8.4, 9.6, true); st(-8.0, -32, 9.6, false); st(-8.0, -19, 10.6, false); hedge(-20.4, -31, 9.4, false); hedge(-20.4, -18.4, 7.4, false); st(-33.4, -33, 11, true); st(-19, -33, 11, true);
    for (const x of [-31.2, -27.4, -23.6, -17, -13.2, -10.2]) for (const z of [-29.6, -25.8, -22, -18.2, -14.4, -11]) { if (x < -30 && z < -24 || r() < 0.07 || x === -10.2 && z > -23 && z < -17) continue; tree(x, z); }
    /* 북동밭 */
    st(15.0, -32, 9.6, false); st(15.0, -18.8, 9.8, false); st(15.0, -8.6, 8, true); st(26.4, -9.4, 4, true); st(30.8, -12.4, 5.6, true); hedge(25.2, -31, 8.6, false); hedge(25.2, -18, 7.6, false); st(16, -33, 8.4, true); st(27.6, -33, 8.8, true); hedge(36.6, -30, 19, false);
    for (const x of [17.8, 21.6, 28.6, 32.4]) for (const z of [-30, -26.2, -22.4, -18.6, -14.8, -11.4]) { if (r() < 0.07 || x > 21 && z > -12) continue; tree(x, z); }
    /* 남서밭 */
    hedge(-33, 18.6, 9.6, true); st(-34, 19.4, 9.6, false); st(-34, 31.6, 5, false);
    for (const x of [-31.4, -27.6, -23.8, -20]) for (const z of [21.8, 25.6, 29.4, 33.2, 37]) { if (trail(x, z) < 3 || r() < 0.06) continue; tree(x, z); }
    /* 남쪽밭: 산울타리로 두 방 */
    st(-1.6, 3.4, 6, true); st(7.6, 3.4, 7, true); hedge(-5.4, 14.2, 7.0, true); hedge(5.2, 14.2, 8.6, true); st(-10.8, 35.2, 9, true); st(1.6, 35.2, 10, true); st(13.6, 19, 5.4, false); st(13.6, 27.4, 7.4, false);
    for (const x of [-11.4, -7.6, -3.8, 0, 3.8, 7.6, 11.2]) for (const z of [5.4, 8.8, 12, 17, 20.8, 24.6, 28.4, 32.2]) { if (trail(x, z) < 3.1 || x < -3 - (z + 3) * 0.4253 || r() < 0.07 || Math.abs(x) < 1 && z > 27) continue; tree(x, z); }
    /* 남동밭 */
    st(31.8, 18.6, 9.4, false); for (const x of [20.8, 24.6, 28.4]) for (const z of [20, 23.8, 27.6, 31.2]) { if (r() < 0.06) continue; tree(x, z); }
    /* 허수아비, 사다리, 따다 만 상자 */
    G.tex(T.wood); { const g = L.g(0.2, 29.8); L.a(0.2, g, 29.8, 0.1, 1.95, 0.1, C.OLDW); L.a(0.2, g + 1.35, 29.8, 1.7, 0.08, 0.08, C.OLDW, false); G.tex(T.plaster); L.a(0.2, g + 0.85, 29.8, 0.52, 0.66, 0.24, 0x3f6b86, false); for (const s of [-0.55, 0.55]) L.a(0.2 + s, g + 1.22, 29.8, 0.6, 0.2, 0.16, 0x3f6b86, false); L.a(0.2, g + 1.55, 29.8, 0.28, 0.3, 0.28, 0xd2b98a, false); G.tex(T.dirt); L.cyl(0.2, g + 1.78, 29.8, 0.5, 0.12, 0.28, 8, 0xb08d44); }
    for (const q of [[-25.4, -20.4], [30.6, -20.8], [5.6, 19.0], [-2.0, 9.8], [26.6, 25.6]]) ladder(q[0], q[1]);
    crates(-15.2, -20.2, 3, 2, true, 1); crates(-25.6, -13.0, 2, 3, false, 1); crates(19.8, -20.6, 3, 2, false, 1); crates(30.4, -13.2, 2, 2, true, 1); crates(-1.8, 6.4, 3, 2, false, 1); crates(5.8, 22.6, 3, 3, true, 1); crates(-6.0, 26.6, 2, 2, true, 1); crates(-25.8, 27.6, 3, 2, true, 1); crates(22.8, 29.4, 2, 2, false, 1); crates(9.6, 13.0, 2, 3, true, 0);
    L.loot(-29.2, -16.2); L.loot(-15.0, -27.8); L.loot(30.4, -24.4); L.loot(19.6, -16.6); L.loot(-25.8, 31.4); L.loot(3.0, 26.6); L.loot(5.6, 10.0);

    /* ── 원두막: 기둥 위 마루, 초가지붕. 남쪽 밭을 내려다본다 ── */
    { const x = 16.8, z = 24.2, g = Math.max(L.g(x - 2, z - 2), L.g(x + 2, z + 2), L.g(x - 2, z + 2), L.g(x + 2, z - 2)), h = g + 2.9;
      G.tex(T.wood); for (const a of [-1.75, 1.75]) for (const b of [-1.75, 1.75]) L.a(x + a, g - 1.2, z + b, 0.2, 6.2, 0.2, C.DARKW);
      L.a(x, h - 0.16, z, 4.2, 0.16, 4.2, 0x8a7352); G.ceil(L.X + x, h - 0.16, L.Z + z, 4.2, 4.2, 0x6a5a46);
      for (const q of [[0, -2.0, 4.0, 0.07], [2.0, 0, 0.07, 4.0], [0.9, 2.0, 2.2, 0.07], [-2.0, 0.6, 0.07, 2.8]]) { L.a(x + q[0], h, z + q[1], q[2], 0.62, q[3], C.OLDW); L.a(x + q[0], h + 0.62, z + q[1], q[2] + 0.06, 0.07, q[3] + 0.06, C.DARKW, false); }
      K.stair(L, x - 1.1, z + 2.1 + Math.ceil((h - L.g(x - 1.1, z + 4)) / 0.29) * 0.3, 'n', L.g(x - 1.1, z + 5), h, 1.1);
      G.tex(T.dirt); G.cyl(L.X + x, h + 2.05, L.Z + z, 3.5, 0.25, 1.75, 4, 0xa58545, Math.PI / 4); G.quad([L.X + x - 2.47, h + 2.06, L.Z + z - 2.47], [L.X + x + 2.47, h + 2.06, L.Z + z - 2.47], [L.X + x + 2.47, h + 2.06, L.Z + z + 2.47], [L.X + x - 2.47, h + 2.06, L.Z + z + 2.47], 0x8a7040, true); L.solid(x - 2.3, x + 2.3, h + 2.05, h + 2.5, z - 2.3, z + 2.3); L.solid(x - 1.4, x + 1.4, h + 2.5, h + 3.1, z - 1.4, z + 1.4);
      G.tex(T.plaster); L.a(x + 1.1, h, z - 1.2, 0.9, 0.08, 1.4, 0x7a5a6a, false); L.a(x + 1.2, h, z + 1.2, 0.5, 0.5, 0.5, CRATE); L.loot(x + 0.2, z - 0.6, 2, h); L.foot(x - 2.1, x + 2.1, z - 2.1, z + 2.1); L.sign(x - 2.1, h - 0.6, z, 'w', 1.5, 0.4, '원두막', '#4a3a26', '#efe2ba'); }

    /* ── 외줄 궤도차와 북쪽 비탈의 층진 밭 ── */
    const rx = -5.6, za = -10.4, zb = -60;
    for (let z = za; z > zb + 0.1; z -= 2.48) {
      const g = L.g(rx, z), n = Math.max(zb, z - 2.48), g2 = L.g(rx, n); G.tex(T.plaster);
      L.b(rx, -0.2, z, 0.1, 0.72, 0.1, 0x5d6669, false); K.beam([L.X + rx, g + 0.5, L.Z + z], [L.X + rx, g2 + 0.5, L.Z + n], 0.12, 0.14, 0x7f8886);
    }
    const cart = (z, full) => { const g = L.g(rx, z) + 0.68; G.tex(T.plaster); L.a(rx, g, z, 1.1, 0.12, 2.0, 0x4f7a86, false); for (const s of [-0.52, 0.52]) { L.a(rx + s, g + 0.12, z, 0.06, 0.4, 2.0, 0x4f7a86, false); L.a(rx, g + 0.12, z + s * 1.9, 1.1, 0.4, 0.06, 0x4f7a86, false); } L.a(rx, g + 0.12, z, 0.95, 0.42, 1.8, CRATE, false); if (full) { G.tex(T.dirt); L.a(rx, g + 0.5, z, 0.85, 0.1, 1.7, ORANGE, false); } L.solid(rx - 0.56, rx + 0.56, g, g + 0.58, z - 1.02, z + 1.02); };
    cart(-24.6, 1); cart(-27.0, 1); cart(-50.6, 0); { const g = L.g(rx, -22.6) + 0.66; G.tex(T.plaster); L.a(rx, g, -22.6, 0.8, 0.5, 1.3, 0xb8a24a); L.a(rx, g + 0.5, -22.3, 0.5, 0.08, 0.5, 0x1e1e20, false); L.a(rx, g + 0.5, -22.95, 0.06, 0.5, 0.06, C.IRON, false); }
    { const z = -58.6, g = Math.max(L.g(rx - 2, z - 1.6), L.g(rx + 2, z - 1.6)); G.tex(T.wood); L.a(rx, g - 1.4, z - 1.7, 4.6, 3.7, 0.14, 0x7d6a52); L.a(rx - 2.25, g - 1.4, z, 0.14, 3.6, 3.4, 0x7d6a52); for (const s of [-2.2, 2.2]) L.a(rx + s, g - 1.8, z + 1.7, 0.16, 4.2, 0.16, C.DARKW); K.lean(L, rx - 2.7, rx + 2.7, z - 2.2, z + 2.2, g + 2.25, g + 2.6, 0x5a6a70); L.foot(rx - 2.4, rx + 2.4, z - 1.9, z + 1.8); L.loot(rx + 1.4, z - 0.6, 2); L.sign(rx, g + 2.2, z + 1.86, 's', 1.7, 0.4, '윗역', '#4a3a26', '#efe2ba'); crates(rx + 1.7, z + 0.6, 2, 3, false, 0); }
    L.sign(-7.0, y + 1.5, -9.9, 's', 1.3, 0.56, '궤도차\n올라타지 말 것', '#d8c24a', '#24221c'); G.tex(T.wood); L.b(-7.0, 0, -10.0, 0.1, 1.8, 0.1, C.DARKW, false);
    for (const z of [-38.4, -44.6, -50.8]) { st(-2.6, z, 9, true, 0.95); st(9.4, z, 9.6, true, 0.95); }
    for (const z of [-41.4, -47.6, -53.8]) for (const x of [-1.2, 2.6, 6.4, 10.2, 14, 17.6]) if (r() > 0.08) tree(x, z);
    L.loot(8.2, -45.6); st(20.2, -56, 18, false, 1.0);

    /* ── 방풍 솔: 북쪽 두 겹, 서쪽 한 줄 ── */
    for (let i = 0; i < 19; i++) { const x = -33 + i * 3.7; if (Math.abs(x - rx) < 3) continue; L.plant('pine', x, -35.6 - (i % 2) * 0.9, 0.78 + r() * 0.22); }
    for (let i = 0; i < 12; i++) L.plant('pine', -36.4 - (i % 2) * 0.8, -6 + i * 3.4, 0.78 + r() * 0.22);
    for (let i = 0; i < 6; i++) L.plant('pine', 35.4 + (i % 2) * 0.8, 17 + i * 3.4, 0.76 + r() * 0.2);

    /* ── 앞마당과 길가 ── */
    G.tex(T.plaster); crates(-9.4, -0.9, 3, 3, true, 1); L.pallet(-14.6, -6.4, 3, 0); L.barrel(12.8, -9.0, 0x3b5560); L.trough(-10.6, -7.0, true); L.plant('camellia', 13.8, 0.9, 0.9);
    G.tex(T.wood); { const g = L.g(39, -12.6); L.a(39, g, -12.6, 0.14, 2.4, 0.14, C.DARKW); L.a(39, g, -14.6, 0.14, 2.4, 0.14, C.DARKW); L.sign(39.1, g + 1.9, -13.6, 'e', 2.4, 0.8, '감귤 과수원', '#e6dcc0', '#a34a12'); L.a(39, g + 1.45, -13.6, 0.08, 0.9, 2.5, C.OLDW, false); }
    L.sign(-9.5, L.g(-9.5, 1.4) + 1.5, 1.4, 'e', 1.3, 0.62, '귤에 앉은 재는\n씻어서 담을 것', '#e6dcc0', '#7a2a1c'); G.tex(T.wood); L.b(-9.58, 0, 1.4, 0.1, 1.9, 0.1, C.DARKW, false);
    L.car(8, 1.6, Math.PI / 2); L.car(34.5, -1.4, Math.PI / 2);
    G.tex(prev);
  });
  G.on('groundmask', (g, P, k) => {
    const X = G.poiById.grove.x, Z = G.poiById.grove.z, W = (x, z, w, d, a) => K.grass(g, P, k, X + x, Z + z, w, d, a);
    W(-20.5, -20.6, 23, 22, 0.72); W(26, -20.6, 20, 22, 0.72); W(-27, 28, 12, 18, 0.7); W(3, 26, 17, 16, 0.72); W(5.5, 8.4, 12, 9, 0.7); W(25, 26, 12, 14, 0.72); W(-19, 14, 6, 3.4, 0.6);
    for (const q of [[-15, -20.4, 12, 1.6], [-26, -20.4, 10, 1.6], [20, -20.6, 9, 1.6], [31, -20.6, 9, 1.6], [2.6, 20, 1.6, 26]]) K.paint(g, P, k, X + q[0], Z + q[1], q[2], q[3], 'rgb(110,0,0)', 0.9);      // 나무 사이로 난 발자국 길
  });
  G.on('chart', (g, M, k) => {
    const X = G.poiById.grove.x, Z = G.poiById.grove.z;
    g.save(); g.fillStyle = 'rgba(74,104,52,0.34)'; for (const q of [[-33, -32, 24, 23], [15.6, -32, 20.6, 22.6], [-33, 19, 16, 19], [-9, 14.8, 22, 20], [-2, 2.6, 15, 11], [18, 18, 13.4, 14.6], [-3, -56, 22.6, 18]]) g.fillRect(M(X + q[0]), M(Z + q[1]), q[2] * k, q[3] * k);
    g.strokeStyle = 'rgba(60,64,66,0.8)'; g.lineWidth = Math.max(0.6, 0.5 * k); g.setLineDash([2, 2]); g.beginPath(); g.moveTo(M(X - 5.6), M(Z - 10.4)); g.lineTo(M(X - 5.6), M(Z - 60)); g.stroke(); g.restore();
  });
})();
