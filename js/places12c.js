/* 잿빛 고리 · places12c — 호숫가의 물안개 별장과 동남쪽 바닷가의 파도 여관 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, MET = T.plaster;      // MET 칠한 쇠: 강판 무늬(T.steel)는 골이 깊어 컨테이너·쓰레기통·철판 바닥에만 쓴다

  /* 파라솔: 기둥과 뾰족한 천 지붕. closed면 접힌 것 */
  const parasol = (K, x, y, z, c, closed) => { const p = G.tex(T.wood); K.cyl(x, y, z, 0.04, 0.035, 2.4, 5, 0x7a6044); G.tex(T.plaster); if (closed) K.cyl(x, y + 1.0, z, 0.16, 0.05, 1.35, 6, c); else { K.cyl(x, y + 2.05, z, 1.45, 0.06, 0.55, 8, c, 0.4); K.cyl(x, y + 1.93, z, 1.47, 1.45, 0.12, 8, 0xd9d2be, 0.4); } K.sol(x - 0.05, x + 0.05, y, y + 2.4, z - 0.05, z + 0.05); G.tex(p); };
  /* 둥근 탁자와 걸상 셋 */
  const table = (K, x, y, z, c) => { const p = G.tex(T.wood); K.cyl(x, y + 0.7, z, 0.62, 0.62, 0.06, 9, c || 0x8a6a45); K.cyl(x, y, z, 0.08, 0.06, 0.7, 5, 0x3f3a34); K.sol(x - 0.45, x + 0.45, y + 0.62, y + 0.76, z - 0.45, z + 0.45); for (const a of [[0.95, 0.1], [-0.6, 0.75], [-0.5, -0.8]]) { K.box(x + a[0], y, z + a[1], 0.4, 0.44, 0.4, 0x6a5238, false); K.deco(x + a[0] * 1.2, y + 0.44, z + a[1] * 1.2, a[0] > 0.9 ? 0.06 : 0.4, 0.42, a[0] > 0.9 ? 0.4 : 0.06, 0x6a5238); } G.tex(p); };
  /* 누워 쉬는 긴 의자 */
  const lounger = (K, x, y, z, ax, c) => { const p = G.tex(T.wood), S = (a, b, yy, la, h, lb, col) => K.box(x + (ax ? a : b), y + yy, z + (ax ? b : a), ax ? la : lb, h, ax ? lb : la, col, false); S(0.1, 0, 0.24, 1.7, 0.07, 0.62, 0x8a6a45); S(0, 0, 0, 1.4, 0.24, 0.08, 0x6a5238); G.tex(T.plaster); S(0.1, 0, 0.31, 1.5, 0.05, 0.54, c); S(-0.86, 0, 0.3, 0.12, 0.6, 0.62, c); G.tex(p); };
  /* 나룻배: 뱃전이 솟은 작은 배. y는 물 위나 모래 위의 높이 */
  const skiff = (K, x, y, z, ax, c, flip) => {
    const p = G.tex(T.wood), S = (a, b, yy, la, h, lb, col, sol) => K.box(x + (ax ? a : b), y + yy, z + (ax ? b : a), ax ? la : lb, h, ax ? lb : la, col, sol);
    if (flip) { S(0, 0, 0, 3.0, 0.42, 1.2, c, false); S(0, 0, 0.42, 2.7, 0.16, 0.7, c, false); S(0, 0, 0.56, 2.9, 0.08, 0.1, 0x3f3a34, false); S(1.7, 0, 0.02, 0.5, 0.34, 0.8, c, false); S(-1.7, 0, 0.02, 0.4, 0.36, 1.0, c, false); K.sol(x - (ax ? 1.8 : 0.6), x + (ax ? 1.8 : 0.6), y, y + 0.6, z - (ax ? 0.6 : 1.8), z + (ax ? 0.6 : 1.8)); }
    else { S(0, 0, -0.12, 3.2, 0.2, 1.1, 0x5a4632, false); for (const s of [-1, 1]) { S(0, s * 0.6, -0.1, 3.0, 0.5, 0.08, c, false); S(1.75, s * 0.34, -0.05, 0.7, 0.5, 0.08, c, false); } S(-1.55, 0, -0.1, 0.08, 0.5, 1.2, c, false); S(2.1, 0, 0.0, 0.1, 0.55, 0.65, c, false); S(-0.5, 0, 0.18, 0.3, 0.06, 1.1, 0x8a6a45, false); S(0.7, 0, 0.18, 0.3, 0.06, 1.1, 0x8a6a45, false); K.sol(x - (ax ? 1.7 : 0.62), x + (ax ? 2.1 : 0.62), y - 0.3, y + 0.38, z - (ax ? 0.62 : 1.7), z + (ax ? 0.62 : 2.1)); }
    G.tex(p);
  };

  /* ══ 물안개 별장 ══ 남쪽은 호수, 북쪽과 동쪽은 벼랑. 벼랑에는 층계로 이어진 뜰이 세 단이라 고원에서 걸어 내려올 수 있다.
     2층 별장과 옥상 뜰이 있는 곁채, 물 위로 기둥을 세운 넓은 마루, 나루, 배 창고, 손님 오두막 둘 */
  G.place(function () {
    const P = G.poiById.lodge;
    if (!P) return;
    const K = G.kit12(P), prev = G.tex(T.wood), LAKE = -P.y, WHT = 0xcbc3b0, TIM = 0x4a3826, SLATE = 0x39434a, STN = 0x6d685e, DK = 0x7d6246;

    /* 본채: 호수 쪽은 넓은 창과 문, 위층에는 물을 내려다보는 발코니 */
    const V = K.bld({ x: -10.2, z: 9.5, w: 13.4, d: 9, n: 2, h: 3.2, wall: WHT, base: 0x9d9484, trim: TIM, roof: 'gable', roofC: SLATE, rh: 3.1, stair: 'nw', split: true, doors: [{ s: 'n', c: 3.4, w: 1.6 }, { s: 's', c: -3.2, w: 2.4, h: 2.4 }, { s: 's', c: 3.3, w: 2.4, h: 2.4 }, { s: 'e', c: 2.2, w: 1.3 }, { s: 's', c: -3.2, w: 2.2, h: 2.3, f: 1, gap: true }, { s: 'e', c: 2.2, w: 1.3, f: 1, gap: true }], canopy: false, win: { w: 1.9, h: 1.6, sill: 0.75, gap: 3.2, sides: 'nsw' }, loot: 2, use: ['home', 'inn'] });
    const ty = 0.085;
    G.tex(T.wood); for (const x of [V.x0, V.x1]) for (const z of [V.z0, V.z1]) K.box(x, V.y, z, 0.3, 6.3, 0.3, TIM, false);      // 모서리의 검은 기둥
    K.slab(V.x + 3.4, V.y + 2.55, V.z0 - 1.0, 3.4, 0.14, 2.0, SLATE, 0x8a7a60); for (const s of [-1.5, 1.5]) { K.box(V.x + 3.4 + s, -0.1, V.z0 - 1.8, 0.2, V.y + 2.7, 0.2, TIM); } K.sign('물안개', V.x + 3.4, V.y + 2.24, V.z0 - 1.95, 'n', 1.9, 0.5, '#efe8d6', '#2f2419', { board: 0x4a3826 });
    K.slab(-13.4, V.y + 3.045, V.z1 + 0.95, 6.2, 0.16, 1.9, DK, 0x5a4632); K.rail(-16.5, V.z1 + 1.85, -10.3, V.z1 + 1.85, V.y + 3.22, TIM, 1, 1.6); K.rail(-16.5, V.z1 + 0.1, -16.5, V.z1 + 1.85, V.y + 3.22, TIM, 1, 1.8); K.rail(-10.3, V.z1 + 0.1, -10.3, V.z1 + 1.85, V.y + 3.22, TIM, 1, 1.8); for (const x of [-16.3, -10.5]) K.box(x, ty, V.z1 + 1.7, 0.18, V.y + 3.0 - ty, 0.18, TIM);

    /* 곁채: 평지붕이 본채 위층에서 이어지는 옥상 뜰이다 */
    const S = K.bld({ x: -0.5, z: 11.3, w: 6, d: 6.4, y: V.y - 0.014, n: 1, h: 3.2, wall: 0x7d7568, base: 0x7d7568, trim: TIM, tex: T.stone, roofC: 0x6f5a42, stair: false, parapet: 0, doors: [{ s: 'w', c: 0.4, w: 1.3 }, { s: 's', c: -1.7, w: 1.5 }], canopy: false, win: { w: 2.0, h: 1.6, sill: 0.75, gap: 2.8, sides: 'nse' }, loot: 1, use: 'inn', extras: false });
    /* 옥상 뜰의 난간(본채 쪽은 트였다)과 마루에서 바로 오르는 바깥 층계 */
    G.tex(T.stone); for (const q of [[-0.5, S.z0 + 0.1, 6.1, 0.2], [2.4, 11.3, 0.2, 6.2], [-1.15, S.z1 - 0.1, 4.7, 0.2]]) { K.box(q[0], S.top, q[1], q[2], 0.85, q[3], 0x7d7568); K.box(q[0], S.top + 0.85, q[1], q[2] + 0.1, 0.08, q[3] + 0.1, 0x9a9486, false); }
    K.stair(-1.25, S.z1 + 0.62, 'e', ty, S.top, 1.05, 0x6a5238, 0.4); G.stairs.push({ x0: P.x - 1.6, z0: P.z + S.z1 + 0.62, y0: P.y + ty, x1: P.x + 1.9, z1: P.z + S.z1 - 0.7, y1: P.y + S.top, b: G.blds.indexOf(S.B), f: 0 });
    G.tex(T.wood); for (let i = 0; i < 4; i++) K.box(-2.4 + i * 1.5, S.top + 2.3, 10.9, 0.1, 0.14, 4.6, TIM, false); for (const a of [-2.7, 2.2]) for (const b of [8.9, 13.0]) K.box(a, S.top, b, 0.13, 2.35, 0.13, TIM); G.tex(T.concrete); K.box(1.7, S.top, 10.4, 0.7, 0.65, 3.4, 0x8f8b80); for (let i = 0; i < 3; i++) { G.tex(T.grass); K.box(1.7, S.top + 0.65, 9.3 + i * 1.1, 0.55, 0.45, 0.8, 0x46652f, false); } table(K, -1.2, S.top, 10.4, 0x8a6a45); K.loot(-0.2, 13.1, S.top, 2);

    /* 물 위의 마루: 기둥을 물에 박고 널을 깔았다. 나루와 뜰 양쪽으로 드나든다 */
    G.tex(T.wood); K.slab(-7.4, ty - 0.3, 18.9, 20, 0.3, 9.4, DK, 0x4a3826); K.deck(-17.4, 2.6, 14.2, 23.6, ty); K.foot(-17.4, 2.6, 14.2, 23.6);
    for (let i = 0; i < 9; i++) K.deco(-7.4, ty - 0.005, 14.8 + i * 1.02, 19.9, 0.015, 0.05, 0x55412d);
    for (const x of [-17, -11.8, -7, -2.2, 2.2]) for (const z of [18.6, 23.2]) { const g = K.g(x, z) - 0.5; K.box(x, g, z, 0.32, ty - 0.3 - g, 0.32, 0x4a3826); }
    K.rail(-17.3, 23.5, -8.3, 23.5, ty, TIM, 1, 1.8); K.rail(-5.7, 23.5, 2.5, 23.5, ty, TIM, 1, 1.8); K.rail(2.5, 18.2, 2.5, 23.5, ty, TIM, 1, 1.8); K.rail(-17.3, 17.6, -17.3, 23.5, ty, TIM, 1, 1.9);
    table(K, -13.8, ty, 19.4); parasol(K, -13.8, ty, 19.4, 0xcfc4a4); table(K, -9.6, ty, 21.4); table(K, 0.2, ty, 20.6); parasol(K, 0.2, ty, 20.6, 0x31596f, false); lounger(K, -3.6, ty, 21.6, false, 0xcfc4a4); lounger(K, -2.4, ty, 21.6, false, 0x31596f);
    G.tex(T.stone); K.box(-6.6, ty, 18.2, 3.4, 1.05, 0.7, STN); G.tex(T.wood); K.box(-6.6, ty + 1.05, 18.2, 3.6, 0.08, 0.9, TIM, false); G.tex(T.concrete); for (const q of [[-16.4, 20.6, 0.8, 2.4], [-3.0, 16.4, 2.4, 0.8], [1.6, 17.4, 0.8, 0.8]]) { K.box(q[0], ty, q[1], q[2], 0.7, q[3], 0x8f8b80); G.tex(T.grass); K.box(q[0], ty + 0.7, q[1], q[2] - 0.2, 0.5, q[3] - 0.2, 0x46652f, false); G.tex(T.concrete); }
    K.loot(-11.4, 17.2, null, 0); K.loot(-0.9, 18.8, null, 2);

    /* 나루: 마루에서 내려서는 긴 잔교와 끝의 정자 마루 */
    const jy = LAKE + 0.75, je = K.steps(-7, 23.6 + 0.34 * Math.ceil((ty - jy) / 0.26), 'n', jy, ty, 2.4, DK); void je; const j0 = 23.6 + 0.34 * Math.ceil((ty - jy) / 0.26);
    G.tex(T.wood); K.slab(-7, jy - 0.22, (j0 + 42) / 2, 2.4, 0.22, 42 - j0, DK, 0x4a3826); K.deck(-8.2, -5.8, j0, 42, jy); K.foot(-8.2, -5.8, 23.6, 42);
    K.slab(-7, jy - 0.22, 44.4, 7.6, 0.22, 4.8, 0x86694a, 0x4a3826); K.deck(-10.8, -3.2, 42, 46.8, jy); K.foot(-10.8, -3.2, 42, 46.8);
    for (let z = 28; z < 42; z += 4.4) for (const s of [-1, 1]) { K.box(-7 + s * 1.1, -4.8, z, 0.2, 4.8 + jy + 0.7, 0.2, 0x4a3826); } for (const a of [-10.5, -3.5]) for (const b of [42.3, 46.5]) K.box(a, -4.8, b, 0.24, 4.8 + jy + 2.7, 0.24, 0x4a3826);
    G.tex(T.roof); { const y = jy + 2.6, A = [-11.1, y, 41.7], B = [-2.9, y, 41.7], C = [-2.9, y, 47.1], D = [-11.1, y, 47.1], E = [-9, y + 1.2, 44.4], F = [-5, y + 1.2, 44.4]; K.quad(B, A, E, F, SLATE, true); K.quad(D, C, F, E, SLATE, true); K.quad(A, D, E, E, SLATE, true); K.quad(C, B, F, F, SLATE, true); }
    G.tex(T.wood); K.box(-10.3, jy, 44.4, 0.5, 0.45, 3.6, 0x6a5238); K.box(-4.2, jy, 45.8, 0.9, 0.8, 0.9, 0xa8834f); K.loot(-7.6, 45, null, 3); K.loot(-6.6, 34, null, 0); skiff(K, -4.6, LAKE + 0.1, 31, false, 0x8a4030); skiff(K, -9.6, LAKE + 0.1, 37.4, false, 0xb9b29c); G.tex(MET); K.box(-5.95, jy, 30, 0.12, 0.3, 0.12, 0x23282b, false);

    /* 배 창고와 뱃길, 마루로 이어지는 널다리 */
    const B = K.bld({ x: -27, z: 16, w: 8, d: 9.6, y: -1.0, n: 1, h: 3.5, wall: 0x5d4530, base: 0x5d4530, trim: 0xb9b09a, tex: T.wood, roof: 'gable', roofC: 0x55392c, stair: false, doors: [{ s: 's', c: 0, w: 4.4, h: 2.9, gap: true }, { s: 'e', c: -0.6, w: 1.4 }, { s: 'n', c: -1.8 }], canopy: false, win: { w: 1.2, h: 1.0, sill: 1.2, gap: 3, sides: 'we' }, loot: 0, furnish: false, use: 'boat', extras: false, chimney: false });
    { const y = B.fy(0); G.tex(T.wood); for (let i = 0; i < 6; i++) K.plat(-27, B.z1 + 0.6 + i * 1.2, 4.6, 1.2, -1.0 - 0.36 * (i + 1), 0x77705f, T.concrete); const q = G.indoor(true); skiff(K, -28.6, y + 0.4, 16.6, false, 0x31596f); G.tex(T.wood); for (const z of [15.4, 17.8]) K.box(-28.6, y, z, 1.5, 0.3, 0.2, 0x3f3226); K.box(-30.3, y, 13.4, 0.8, 0.9, 3, 0x6a5238); K.box(-24.4, y, 13.0, 1.6, 1.6, 0.6, 0x6a5238); K.barrel(-23.9, 18.9, 0x8a4f30, y); for (let i = 0; i < 4; i++) K.beam(-30.75, y + 1.4 + i * 0.3, 14, -30.75, y + 1.4 + i * 0.3, 19, 0.06, 0x8a6a45); G.indoor(q); }
    K.sign('배 창고', -27, B.y + 3.62, B.z1, 's', 2.4, 0.6, '#d8d0ba', '#2f2419'); K.loot(-26.2, 17.8, null, 2); K.loot(-25.2, 14.6); K.sign('배 창고', B.x1, B.y + 2.45, 15.4, 'e', 1.7, 0.42, '#d8d0ba', '#2f2419');
    { const y = -1.0; K.plat(-20.98, 15.4, 3.76, 1.86, y - 0.012, DK, T.wood); K.steps(-17.4 - 0.34 * Math.ceil((ty - y) / 0.26), 15.4, 'e', y, ty, 1.9, DK); K.rail(-23, 16.4, -19.2, 16.4, y, TIM, 1, 1.7); }
    skiff(K, -20.4, K.g(-20.4, 20.8) + 0.05, 9.8 + 9.8, true, 0xb9b29c, true); for (const q of [[-33, 21, 1], [-21.4, 24.2, 1], [-34.4, 18.6, 0.9], [-19.6, 25.4, 0.9], [6.8, 26.4, 1], [9.4, 28.4, 1.1]]) for (let i = 0; i < 3; i++) K.plant('reed', q[0] + (i - 1) * 0.8, q[1] + (i % 2) * 0.7, q[2]);

    /* 뜰: 벼랑을 깎은 세 단. 층계가 좌우로 엇갈려 오른다 */
    const Q = [[-0.5, -20.6, 18, 4.6, 2.2], [-0.5, -25.1, 16, 4.4, 5.0], [-0.5, -29.3, 14, 4.0, 8.4]];
    for (const q of Q) { K.plat(q[0], q[1], q[2], q[3], q[4], 0x6f6a5f, T.stone); }
    const front = (z, y, x0, x1, gap) => { G.tex(T.stone); for (const e of [[x0, gap - 1.3], [gap + 1.3, x1]]) if (e[1] - e[0] > 0.5) { K.box((e[0] + e[1]) / 2, y, z, e[1] - e[0], 0.6, 0.45, 0x7d776a); K.box((e[0] + e[1]) / 2, y + 0.6, z, e[1] - e[0] + 0.05, 0.08, 0.55, 0x8f897b, false); } };
    front(-18.55, 2.2, -9.5, 8.5, -6); front(-23.15, 5.0, -8.5, 7.5, 4.4); front(-27.55, 8.4, -7.5, 6.5, -3.5);
    K.steps(-6, -18.3 + 0.34 * 9, 'n', 0, 2.2, 2.2, 0x857f72); K.steps(4.4, -22.9 + 0.34 * 11, 'n', 2.2, 5.0, 2.0, 0x857f72); K.steps(2.0, -26.55, 'w', 5.0, 8.4, 1.5, 0x857f72); K.plat(-3.5, -26.55, 1.5, 1.5, 8.4, 0x857f72, T.stone); K.steps(2.6, -30.0, 'n', 8.4, 12.4, 2.0, 0x857f72);
    const bed = (x, y, z, w, d) => { G.tex(T.dirt); K.box(x, y - 0.02, z, w, 0.14, d, 0x453628, false); for (let i = 0; i < w * d * 0.8; i++) K.plant('flower', x + (K.r() - 0.5) * (w - 0.4), z + (K.r() - 0.5) * (d - 0.4), 0.9); }, bush = (x, y, z, w, d, h) => { G.tex(T.grass); K.box(x, y, z, w, h, d, 0x3f5f2c); };
    bed(-1.2, 2.2, -21.3, 4.2, 1.6); bush(-1.4, 2.2, -19.7, 2.4, 0.8, 0.95); bush(-8.6, 2.2, -21, 0.8, 2.6, 1.0); bush(0.2, 5.0, -24.4, 3.6, 0.8, 0.95); bed(-6.4, 5.0, -24.6, 2.2, 1.6); bush(0.6, 8.4, -28.6, 3.0, 0.8, 0.95); bed(4.6, 8.4, -29, 2.2, 1.6);
    G.tex(T.wood); for (const a of [-7.9, -5.3]) for (const b of [-26.8, -24.2]) K.box(a, 5.0, b, 0.16, 2.4, 0.16, TIM); for (let i = 0; i < 5; i++) K.box(-8.2 + i * 0.8, 7.4, -25.5, 0.1, 0.12, 3.3, TIM, false); K.box(-6.6, 5.0, -26.8, 2.4, 0.46, 0.5, 0x8a6a45);      // 넝쿨 시렁과 긴 의자
    G.tex(T.stone); for (const q of [[6.6, 2.2, -19.8], [6.6, 5.0, -26.2], [5.4, 8.4, -30]]) { K.cyl(q[0], q[1], q[2], 0.3, 0.2, 0.7, 6, 0x8f897b); K.box(q[0], q[1] + 0.7, q[2], 0.5, 0.4, 0.5, 0x9a9486, false); K.cyl(q[0], q[1] + 1.1, q[2], 0.5, 0.08, 0.35, 4, 0x77716a, 0.785); K.sol(q[0] - 0.25, q[0] + 0.25, q[1], q[1] + 1.4, q[2] - 0.25, q[2] + 0.25); }      // 돌 등
    K.loot(-3.4, -20.4, null, 0); K.loot(6.2, -21.6, null, 2); K.loot(-6.6, -25.6, null, 0); K.loot(0.8, -30.2, null, 3);
    for (const q of [['camellia', -11.6, -18.6, 1], ['pine', 11, -24, 1], ['pine', -12.4, -26, 1.1], ['camellia', 8.8, -17, 0.9], ['pine', 14, -34, 1.2], ['broad', -8, -34, 1]]) K.plant(q[0], q[1], q[2], q[3]);

    /* 본채의 멋: 창 밑 꽃 상자, 벽을 타는 담쟁이, 덧문, 마루 위의 알전구 줄 */
    for (const u of [-4.47, 0, 4.47]) { const y = V.y + 3.2 + 0.4, z = V.z0 - 0.17, x = V.x + u; G.tex(T.wood); K.box(x, y, z, 1.9, 0.26, 0.3, TIM, false); G.tex(T.grass); K.box(x, y + 0.24, z, 1.76, 0.2, 0.26, 0x46652f, false); G.tex(T.plaster); for (let i = 0; i < 4; i++) K.deco(x - 0.66 + i * 0.44, y + 0.4, z - 0.03, 0.15, 0.12, 0.15, [0xc9b04a, 0xd9d2c0, 0xb5563a][(i + (u > 0 ? 1 : 0)) % 3]); G.tex(T.wood); for (const s of [-1, 1]) K.box(x + s * 1.24, V.y + 3.2 + 0.72, V.z0 - 0.04, 0.44, 1.66, 0.07, SLATE, false); }
    G.tex(T.grass); for (const q of [[-0.35, 0.7, 3.9, 0], [-0.95, 0.75, 2.6, 0.014], [-1.6, 0.7, 1.4, 0], [0.02, 0.3, 5.2, 0.014]]) K.box(V.x1 + q[0] - 0.4, V.y + 0.05, V.z0 - 0.07 - q[3], q[1], q[2], 0.12, 0x3f5f2c, false); for (const q of [[0.4, 0.9, 4.4], [1.2, 0.8, 3.0], [1.95, 0.8, 1.7]]) K.box(V.x0 - 0.07, V.y + 0.05, V.z0 + q[0], 0.12, q[2], q[1], 0x46652f, false);
    G.tex(T.wood); for (const x of [-17.2, -7.4, 2.4]) K.box(x, ty, 23.42, 0.12, 2.9, 0.12, TIM, false); K.bulbs(-17.2, ty + 2.85, 23.42, -7.4, ty + 2.85, 23.42, 0.4); K.bulbs(-7.4, ty + 2.85, 23.42, 2.4, ty + 2.85, 23.42, 0.4); K.jars(4.4, 9.0, 5); K.gas(S.x1 + 0.3, 12.9, false);

    /* 앞뜰: 물이 마른 돌 연못, 대문 기둥, 산울타리, 세워 둔 차 */
    G.tex(T.stone); const fx = 1.4, fz = -12.8; K.cyl(fx, 0, fz, 2.1, 2.1, 0.55, 12, 0x7d776a); K.cyl(fx, 0.5, fz, 1.75, 1.75, 0.07, 12, 0x3f5560); K.cyl(fx, 0, fz, 0.3, 0.22, 1.5, 8, 0x8f897b); K.cyl(fx, 1.5, fz, 0.2, 0.8, 0.25, 10, 0x8f897b); K.sol(fx - 1.8, fx + 1.8, 0, 0.55, fz - 1.8, fz + 1.8); K.sol(fx - 0.35, fx + 0.35, 0, 1.75, fz - 0.35, fz + 0.35);
    K.hedge(-9.6, -12.6, 6, true); K.hedge(-13.2, 1.8, 6, true); K.hedge(-17.8, 4.6, 5, false); K.hedge(6.4, -9.4, 4, false); K.wreck(-11.6, -15.7, true, 0x2f3b46); K.wreck(-15.8, -12.8, true, 0x8f8a7a, 'van'); K.crate(-9.0, -13.9, 1.0, true); K.lamp(-2.6, 0.4, 0, -1); K.lamp(9.4, -3.0, -1, 0); K.car(-1.8, -8.9, 1.35); K.car(9.6, 7.6, 0.63);
    for (const q of [[-24.6, -14.6], [-22.8, -6.0]]) { const g = K.g(q[0], q[1]); G.tex(T.stone); K.box(q[0], g - 0.3, q[1], 0.9, 2.6, 0.9, 0x7d776a); G.tex(T.concrete); K.box(q[0], g + 2.3, q[1], 1.1, 0.16, 1.1, 0x9a9486, false); K.box(q[0], g + 2.46, q[1], 0.4, 0.4, 0.4, 0xf1e6bd, false); } K.sign('물안개 별장', -25.06, K.g(-24.6, -14.6) + 1.1, -14.6, 'w', 0.84, 0.34, '#efe8d6', '#2f2419'); K.stone(-24.6, -19.6, 4.6, false); K.stone(-22.8, -5.4, 5, false);

    /* 손님 오두막 둘 */
    const cab = (x, z, name, sd) => {
      const c = K.bld({ x: x, z: z, w: 6.2, d: 5.4, n: 1, h: 2.9, wall: 0x6b5138, base: 0x6b5138, trim: 0xb9b09a, tex: T.wood, roof: 'gable', roofC: SLATE, stair: false, doors: [{ s: sd, c: 1.2 }, { s: 'n', c: -1.6, w: 1.2 }], canopy: false, win: { w: 1.4, h: 1.2, sill: 0.9, gap: 2.6, sides: 'nswe' }, loot: 1, use: 'inn' }), d = sd === 'w' ? -1 : 1, px = sd === 'w' ? c.x0 - 0.9 : x, pz = sd === 'w' ? z : c.z1 + 0.9;
      G.tex(T.wood); K.plat(px, pz, sd === 'w' ? 1.8 : 6.2, sd === 'w' ? 5.4 : 1.8, c.y, DK, T.wood); for (const s of [-1, 1]) K.box(sd === 'w' ? c.x0 - 1.6 : x + s * 2.9, c.y, sd === 'w' ? z + s * 2.5 : c.z1 + 1.6, 0.16, 2.6, 0.16, TIM); K.slab(px, c.y + 2.6, pz, sd === 'w' ? 2.1 : 6.6, 0.12, sd === 'w' ? 5.8 : 2.1, SLATE, 0x5a4632);
      K.sign(name, sd === 'w' ? c.x0 : x - 0.8, c.y + 1.5, sd === 'w' ? z - 0.4 : c.z1, sd, 1.1, 0.4, '#d8d0ba', '#2f2419'); void d; return c;
    };
    cab(13.4, -8.4, '첫째 채', 'w'); cab(14, 1.6, '둘째 채', 'w'); G.tex(T.wood); for (let i = 0; i < 3; i++) K.box(17.0, i * 0.34, -3.6, 0.9, 0.32, 2.6 - i * 0.4, i % 2 ? 0x7a6044 : 0x8a6a45); K.barrel(9.2, 5.4, 0x55656a); K.loot(17.2, -1.8);
    G.tex(T.stone); K.stone(7.6, 18.6 + 6.4, 5, false); K.hedge(3.9, 16.2, 3, false); for (const q of [[-17.2, 3.2, 1.3, 0.5], [3.6, 6.4, 1.0, 0.4], [16.2, 5.6, 1.6, 0.6]]) K.ash(q[0], q[1], q[2], q[3]);
    G.tex(prev);
  });

  /* ══ 파도 여관 ══ 길과 바다 사이에 길게 누운 3층 여관. 가운데 복도 양쪽으로 방이 늘어서고, 바다 쪽 방들은 긴 발코니로 이어진다.
     남쪽에 물 빠진 수영장(가슴 깊이의 참호가 된다), 바다 쪽에 돌로 쌓은 식당 마당, 모래밭에 줄무늬 오두막 */
  G.place(function () {
    const P = G.poiById.inn;
    if (!P) return;
    const K = G.kit12(P), prev = G.tex(T.plaster), WHT = 0xcdc8b8, BLU = 0x2f5f82, TRM = 0x274a63, TIM = 0x6a5238, SEA = -P.y;
    const L = 24, D = 11, X = 10.6, Z = -8, H = 3.2, x0 = X - D / 2, z0 = Z - L / 2, zc = (u) => u - L / 2;
    const I = K.bld({ x: X, z: Z, w: D, d: L, n: 3, h: H, wall: WHT, base: BLU, trim: TRM, floor: 0x7a5f46, roofC: 0x5c5f5d, stair: 'nw', pentC: 0xb9b4a4, canopy: false, loot: 0, furnish: false, use: 'inn',
      doors: [{ s: 'w', c: zc(9.2), w: 2.4, h: 2.4 }, { s: 'n', c: 1.6, w: 1.3 }, { s: 'e', c: zc(18.1), w: 2.6, h: 2.4 }, { s: 's', c: 0, w: 1.4 }, { s: 's', c: 0, w: 1.3, f: 1, gap: true }, { s: 's', c: 0, w: 1.3, f: 2, gap: true }].concat([1, 2].reduce((a, f) => a.concat([9.2, 15.1, 20.9].map((u) => ({ s: 'e', c: zc(u), w: 1.8, h: 2.2, f: f, gap: true }))), [])),
      win: { w: 1.7, h: 1.35, sill: 0.9, gap: 5.35, sides: 'wen' } });
    /* 방 가르기: u는 북쪽 끝에서 잰 길이. 1층은 현관 홀과 넓은 식당 */
    {
      const pin = G.indoor(true), hh = H - 0.22, PAPER = [0xb9c2c0, 0xc9bfa4, 0xa9b9c4, 0xc7b08e], C0 = 4.55, C1 = 6.45, U = [6.3, 12.2, 18.1, L - 0.26];
      G.tex(T.plaster);
      const W = (ax, f0, a, b, y, gaps, c) => { let cur = a; const seg = (p, e, yy, h) => { if (e - p < 0.04) return; if (ax) K.box((x0 + p + x0 + e) / 2, yy, z0 + f0, e - p, h, 0.13, c); else K.box(x0 + f0, yy, z0 + (p + e) / 2, 0.13, h, e - p, c); }; for (const g of gaps) { seg(cur, g[0] - g[1] / 2, y, hh); seg(g[0] - g[1] / 2, g[0] + g[1] / 2, y + 2.1, hh - 2.1); cur = g[0] + g[1] / 2; } seg(cur, b, y, hh); };
      for (let f = 0; f < 3; f++) {
        const y = I.y + f * H, c = PAPER[f], dr = (i) => [(U[i] + U[i + 1]) / 2, 1.05];
        if (f) { W(false, C0, U[0], U[3], y, [dr(0), dr(1), dr(2)], c); W(false, C1, U[0], U[3], y, [dr(0), dr(1), dr(2)], c); for (const i of [0, 1, 2]) { W(true, U[i], 0.26, C0 - 0.07, y, i === 2 && f === 1 ? [[1.4, 1.1]] : [], PAPER[(f + i) % 4]); W(true, U[i], C1 + 0.07, D - 0.26, y, i === 1 && f === 2 ? [[8.2, 1.1]] : [], PAPER[(f + i + 1) % 4]); } }
        else { W(false, C0, U[1], U[3], y, [dr(1), dr(2)], c); W(true, U[1], 0.26, C0 - 0.07, y, [], c); W(true, U[2], 0.26, C0 - 0.07, y, [[1.4, 1.1]], c); W(false, C1, U[0], U[3], y, [dr(0), [(U[1] + U[3]) / 2, 2.6]], c); W(true, U[0], C1 + 0.07, D - 0.26, y, [], c); W(true, U[1], C1 + 0.07, D - 0.26, y, [[7.4, 1.1]], c); }
        for (const i of [0, 1, 2]) for (const s of [0, 1]) {
          const a = s ? C1 : 0.2, b = s ? D - 0.2 : C0, um = (U[i] + U[i + 1]) / 2, cx = x0 + (a + b) / 2, cz = z0 + um, lt = { '101': 2, '120': 0, '210': 3, '221': 2, '020': 2 }['' + f + i + s];
          if (!f && !(i && !s)) continue;                    // 1층 홀·식당·부엌은 아래에서 따로 꾸민다
          if (lt !== undefined) K.loot(cx + (K.r() - 0.5) * 1.2, cz + 1.2, f ? I.fy(f) : undefined, lt);
          if (!(f === 1 && i === 2 && !s) && !(f === 2 && i === 0 && s)) K.room(cx, cz, b - a, U[i + 1] - U[i], hh, I.fy(f) - 0.06, s ? 'w' : 'e', 1.05, s && f ? [{ x0: X + D / 2 - 1.7, x1: X + D / 2, z0: cz - 1.1, z1: cz + 1.1 }] : [], 'inn', f);
        }
      }
      /* 현관 홀: 접수대와 열쇠함, 긴 의자. 식당: 식탁들과 배식대. 부엌: 화덕과 선반 */
      const y = I.fy(0); G.tex(T.wood); K.box(x0 + 3.5, y, z0 + 11.3, 1.9, 1.05, 0.6, TIM); K.box(x0 + 2.55, y, z0 + 10.4, 0.0 + 0.55, 1.05, 1.6, TIM); K.box(x0 + 3.0, y + 1.5, z0 + 12.08, 1.6, 0.9, 0.1, 0x4a3826, false); for (let i = 0; i < 8; i++) K.deco(x0 + 2.4 + (i % 4) * 0.4, y + 1.65 + (i > 3 ? 0.35 : 0), z0 + 12.0, 0.08, 0.16, 0.04, 0xc9b25a);
      for (const u of [13.7, 16.2, 20.2, 22.4]) { const tx = x0 + 9.2, tz = z0 + u; if (u === 16.2) continue; K.box(tx, y + 0.7, tz, 1.5, 0.06, 0.85, 0x8a6a45, false); K.box(tx, y, tz, 0.16, 0.7, 0.5, TIM, false); K.sol(tx - 0.7, tx + 0.7, y + 0.6, y + 0.76, tz - 0.4, tz + 0.4); for (const s of [-1.1, 1.1]) K.box(tx + s, y, tz, 0.4, 0.45, 0.4, TIM, false); } K.box(x0 + 7.3, y, z0 + 20.6, 0.6, 1.0, 2.6, 0x55707f);
      G.tex(MET); K.box(x0 + 9.9, y, z0 + 8.4, 0.7, 0.9, 2.6, 0x7d8488); K.box(x0 + 8.2, y, z0 + 6.65, 2.0, 1.9, 0.5, 0x6f7d80); K.loot(x0 + 8.4, z0 + 10.6); K.loot(x0 + 9.0, z0 + 16.2, undefined, 0);
      G.tex(T.plaster); for (let f = 1; f < 3; f++) K.box(x0 + 5.5, I.fy(f) - 0.04, z0 + 15, 1.0, 0.05, 16.6, f === 1 ? 0x6a3a30 : 0x31506a, false);      // 복도 깔개
      G.indoor(pin);
    }
    /* 현관 처마와 간판, 옥상의 큰 글씨 */
    G.tex(T.concrete); K.slab(x0 - 1.4, I.y + 2.75, z0 + 9.2, 2.8, 0.2, 4.4, TRM, 0xb9b4a4); for (const s of [-1.8, 1.8]) K.box(x0 - 2.5, -0.1, z0 + 9.2 + s, 0.28, I.y + 2.85, 0.28, WHT); K.sign('파도 여관', x0 - 2.82, I.y + 2.78, z0 + 9.2, 'w', 3.4, 0.7, '#24496b', '#f2ead2', { board: 0x24496b });
    for (const s of [-1, 1]) K.sign('파도 여관', s < 0 ? x0 + 1.6 : x0 + 1.75, I.top + 1.5, Z + 3.4, s < 0 ? 'w' : 'e', 10.5, 2.7, null, s < 0 ? '#c8502c' : '#c8502c');
    G.tex(MET); for (let i = 0; i <= 4; i++) { const z = Z - 1.8 + i * 2.6; K.box(x0 + 1.67, I.top, z, 0.1, 4.3, 0.1, 0x3f4a4e, i % 2 === 0); K.beam(x0 + 1.67, I.top + 3.4, z, x0 + 3.4, I.top + 0.1, z, 0.08, 0x3f4a4e); } for (const y of [1.42, 2.8, 4.2]) K.box(x0 + 1.67, I.top + y, Z + 3.4, 0.07, 0.08, 10.6, 0x3f4a4e, false);
    K.tank(x0 + 8.8, I.top, z0 + 3, 0.95, 1.5, 0x3f6f9a); G.tex(T.concrete); K.box(x0 + 7.4, I.top, z0 + 13, 1.3, 1.1, 2.4, 0x9a968c); K.box(x0 + 8.8, I.top, z0 + 19.6, 1.0, 0.9, 1.0, 0x8f8b80); K.laundry(x0 + 7.4, z0 + 17, 4.6, false, I.top); K.loot(x0 + 5.2, z0 + 21.6, I.top, 2);
    K.sign('파도\n여관', X + 3.3, I.top - 2.75, z0, 'n', 2.4, 2.3, null, '#24496b');
    /* 바다 쪽 긴 발코니 두 층 */
    for (const f of [1, 2]) { const y = I.y + f * H, bx = X + D / 2; G.tex(T.concrete); K.slab(bx + 0.75, y - 0.195, z0 + 15.1, 1.5, 0.18, 17.6, 0x9a968c, 0xa9a597); K.rail(bx + 1.45, z0 + 6.35, bx + 1.45, z0 + 23.85, y, 0xb9bdb6, 1, 2.2); for (const u of [6.35, 23.85]) K.rail(bx + 0.05, z0 + u, bx + 1.45, z0 + u, y, 0xb9bdb6, 1, 1.5); G.tex(T.plaster); for (const u of [12.2, 18.1]) K.box(bx + 0.45, y, z0 + u, 0.9, 1.5, 0.1, BLU); }
    /* 남쪽 끝의 철제 비상 층계: 땅 → 2층 → 3층 */
    { const sx = X, sz = Z + L / 2; K.perch(sx, I.y + H, sz + 0.9, 3.0, 1.8, 0x5d6669, 'nsew'); K.rail(sx - 1.5, sz + 1.8, sx + 1.5, sz + 1.8, I.y + H, 0x3f4a4e, 1, 1.5); K.stair(sx - 1.5 - K.run(0, I.y + H), sz + 1.2, 'e', 0, I.y + H, 1.1, 0x5d6669); K.stair(sx + 1.5, sz + 1.2, 'e', I.y + H, I.y + H * 2, 1.1, 0x5d6669); const e = sx + 1.5 + K.run(0, H); K.slab(e + 0.6, I.y + H * 2 - 0.135, sz + 0.85, 1.2, 0.12, 1.9, 0x5d6669, 0x3f4a4e); K.slab((sx - 0.7 + e) / 2, I.y + H * 2 - 0.135, sz + 0.31, e - sx + 0.7, 0.12, 0.7 - 0.1, 0x5d6669, 0x3f4a4e); K.rail(e + 1.2, sz + 0.05, e + 1.2, sz + 1.75, I.y + H * 2, 0x3f4a4e, 1, 1.8); for (const q of [[sx - 1.4, 1], [sx + 1.4, 1], [e + 1.1, 2]]) { G.tex(MET); K.box(q[0], -0.2, sz + 1.7, 0.12, I.y + H * q[1], 0.12, 0x3f4a4e); } }

    /* 식당 마당: 바다 쪽으로 돌축대를 쌓았다. 술청(작은 건물)과 시렁, 식탁들 */
    const gy = 0.12;
    K.plat(22.4, -8, 9.8, 18, gy, 0x7d786c, T.stone); G.tex(T.stone); for (const q of [[27.05, -14.4, 0.4, 5.0], [27.05, -5.6, 0.4, 5.6], [22.6, 0.8, 9.2, 0.4]]) { K.box(q[0], gy, q[1], q[2], 0.65, q[3], 0x8a8476); K.box(q[0], gy + 0.65, q[1], q[2] + 0.1, 0.09, q[3] + 0.1, 0x9a9486, false); }
    const R = K.bld({ x: 22.2, z: -13.6, w: 6.6, d: 5.2, y: gy + 0.05, n: 1, h: 3, wall: 0xb9b19c, base: 0x7a4a38, trim: TRM, roofC: 0x5c5f5d, stair: false, parapet: 0.5, shop: 's', doors: [{ s: 's', c: 2.4, w: 1.15 }, { s: 'w', c: 0.4, w: 1.2 }], win: { w: 1.5, h: 1.2, sill: 1.0, gap: 2.8, sides: 'nse' }, loot: 1, use: 'shop', canopy: false });
    K.sign('갈매기 식당', 21.2, R.y + 2.9, R.z1 + 0.08, 's', 3.6, 0.62, '#7a2f22', '#f2ead2', { board: true }); G.tex(T.plaster); if (!G.kit) for (let i = 0; i < 5; i++) K.quad([R.x0 + 1.0 + i * 0.85, R.y + 2.5, R.z1 + 0.04], [R.x0 + 0.15 + i * 0.85, R.y + 2.5, R.z1 + 0.04], [R.x0 + 0.15 + i * 0.85, R.y + 2.05, R.z1 + 1.3], [R.x0 + 1.0 + i * 0.85, R.y + 2.05, R.z1 + 1.3], i % 2 ? 0xd8d2be : BLU, true);
    G.tex(T.wood); for (const a of [18.6, 25.8]) for (const b of [-8.6, -4.8]) K.box(a, gy, b, 0.16, 2.5, 0.16, TIM); for (let i = 0; i < 6; i++) K.box(18.8 + i * 1.36, gy + 2.5, -6.7, 0.1, 0.14, 4.6, TIM, false); K.quad([18.8, gy + 2.66, -8.8], [22.4, gy + 2.66, -8.8], [22.4, gy + 2.45, -4.6], [18.8, gy + 2.45, -4.6], 0xc9bf9f, true);
    table(K, 20.2, gy, -7.0); table(K, 24.2, gy, -6.4); table(K, 19.6, gy, -1.6); parasol(K, 19.6, gy, -1.6, BLU); table(K, 24.6, gy, -1.2); parasol(K, 24.6, gy, -1.2, 0xb8923a, true); G.tex(T.wood); K.box(22.2, gy, -3.4, 0.8, 1.0, 2.2, TIM); K.loot(21.8, -8.6, null, 0); G.tex(T.concrete); K.box(17.9, gy, -3.9, 0.8, 0.75, 1.8, 0x8f8b80); G.tex(T.grass); K.box(17.9, gy + 0.75, -3.9, 0.6, 0.45, 1.6, 0x46652f, false);
    { const y0 = K.g(31.4, -10.2) + 0.05, m = Math.ceil((gy - y0) / 0.26); K.steps(27.3 + 0.34 * m, -10.2, 'w', y0, gy, 2.4, 0x857f72); }

    /* 수영장: 땅 위로 1.4 m 솟은 둘레 바닥과, 물이 빠진 바닥. 층계 셋과 바닷가로 내려가는 긴 층계 */
    const py = 1.4, PC = 0x9f998a, PX0 = 2.6, PX1 = 21.4, PZ0 = 9.4, PZ1 = 24, bx0 = 6, bx1 = 18, bz0 = 13, bz1 = 20.6;
    K.plat((PX0 + PX1) / 2, (PZ0 + bz0) / 2, PX1 - PX0, bz0 - PZ0, py, PC); K.plat((PX0 + PX1) / 2, (bz1 + PZ1) / 2, PX1 - PX0, PZ1 - bz1, py, PC); K.plat((PX0 + bx0) / 2, (bz0 + bz1) / 2, bx0 - PX0, bz1 - bz0, py, PC); K.plat((bx1 + PX1) / 2, (bz0 + bz1) / 2, PX1 - bx1, bz1 - bz0, py, PC);
    G.tex(T.plaster); K.box((bx0 + bx1) / 2, -0.25, (bz0 + bz1) / 2, bx1 - bx0, 0.3, bz1 - bz0, 0x5f93a8); K.deck(bx0, bx1, bz0, bz1, 0.05);
    for (const q of [[bx0 + 0.02, 0, 0.04, bz1 - bz0], [bx1 - 0.02, 0, 0.04, bz1 - bz0]]) K.box(q[0], 0.05, (bz0 + bz1) / 2, q[2], py - 0.06, q[3], 0x6fa3b5, false); for (const z of [bz0 + 0.02, bz1 - 0.02]) K.box((bx0 + bx1) / 2, 0.05, z, bx1 - bx0, py - 0.06, 0.04, 0x6fa3b5, false); for (const z of [bz0 + 2.5, bz0 + 5.1]) K.box((bx0 + bx1) / 2, 0.052, z, bx1 - bx0 - 1, 0.012, 0.22, 0x24496b, false);
    for (const q of [[(bx0 + bx1) / 2, bz0 - 0.15, bx1 - bx0 + 0.6, 0.3], [(bx0 + bx1) / 2, bz1 + 0.15, bx1 - bx0 + 0.6, 0.3], [bx0 - 0.15, (bz0 + bz1) / 2, 0.3, bz1 - bz0], [bx1 + 0.15, (bz0 + bz1) / 2, 0.3, bz1 - bz0]]) K.box(q[0], py, q[1], q[2], 0.07, q[3], 0xd3cdbb, false);
    K.steps(bx0 + 0.34 * 6 + 0.02, bz1 - 1.1, 'w', 0.05, py, 2.0, 0x86afbc); G.tex(T.dirt); K.cyl(15.6, 0, 14.6, 1.9, 0.5, 0.4, 8, 0x6b6864); K.cyl(9.6, 0, 18.4, 1.4, 0.4, 0.28, 8, 0x625f5a); G.tex(MET); lounger(K, 11.4, 0.05, 15.0, true, 0xcfc4a4); K.barrel(16.6, 19.2, 0x3a5f7a, 0.05); G.tex(T.wood); K.box(13.4, 0.05, 18.3, 1.6, 0.85, 0.9, 0xa8834f); K.loot(12.6, 16.8, null, 2);
    G.tex(MET); K.box(17.2, py, 16.8, 0.16, 0.8, 0.5, 0x7d8488, false); K.box(16.4, py + 0.75, 16.8, 3.0, 0.08, 0.5, 0xd3cdbb); for (const s of [-0.25, 0.25]) { K.beam(bx1 + 0.3, py, bz0 + 1.4 + s, bx1 + 0.3, py + 0.8, bz0 + 1.4 + s, 0.05, 0xb9bdb6); K.beam(bx1 - 0.1, 0.4, bz0 + 1.4 + s, bx1 - 0.1, py + 0.8, bz0 + 1.4 + s, 0.05, 0xb9bdb6); }      // 뜀판과 사다리
    K.steps(10.6, PZ0 - 0.34 * 6, 's', 0, py, 2.6, 0x8f897b); K.steps(PX0 - 0.34 * 6, 17, 'e', 0, py, 2.4, 0x8f897b); { const y0 = K.g(18.6, 30.6) + 0.05, m = Math.ceil((py - y0) / 0.26); K.steps(18.6, PZ1 + 0.34 * m, 'n', y0, py, 2.4, 0x8f897b); }
    G.tex(T.stone); for (const q of [[5.6, PZ0 + 0.2, 5.8, 0.35], [16.8, PZ0 + 0.2, 9, 0.35], [PX0 + 0.2, 12.2, 0.35, 5.2], [PX0 + 0.2, 21.2, 0.35, 5.4], [9.8, PZ1 - 0.2, 14.4, 0.35]]) K.box(q[0], py, q[1], q[2], 0.6, q[3], 0x8a8476); K.rail(PX1 - 0.1, PZ0 + 0.4, PX1 - 0.1, PZ1 - 0.1, py, 0xb9bdb6, 1, 2.4);
    parasol(K, 4.4, py, 15.2, 0xb8923a); lounger(K, 4.2, py, 20.2, true, BLU); lounger(K, 4.2, py, 21.4, true, 0xcfc4a4); parasol(K, 20, py, 21.6, BLU); lounger(K, 19.9, py, 15.0, true, 0xcfc4a4); G.tex(T.concrete); for (const q of [[8.4, 11.2, 2.4, 0.8], [14.6, 22.4, 2.4, 0.8]]) { K.box(q[0], py, q[1], q[2], 0.7, q[3], 0x8f8b80); G.tex(T.grass); K.box(q[0], py + 0.7, q[1], q[2] - 0.2, 0.5, q[3] - 0.2, 0x46652f, false); G.tex(T.concrete); }
    G.tex(T.wood); for (let i = 0; i < 3; i++) { K.box(14.6 + i * 1.5, py, 10.5, 0.08, 2.1, 1.4, BLU); K.box(15.35 + i * 1.5, py, 9.85, 1.5, 2.1, 0.08, i % 2 ? BLU : 0xc9c4b4); } K.box(19.1, py, 10.5, 0.08, 2.1, 1.4, BLU); K.slab(16.85, py + 2.1, 10.5, 4.8, 0.08, 1.6, 0xc9c4b4, 0x8f8b80); K.sign('수영장  깊이 1.4 m', 9.8, 0.35, PZ0, 'n', 0.01 + 5.2, 0.7, null, '#24496b'); K.foot(PX0, PX1, PZ0, PZ1);

    /* 바닷가: 줄무늬 오두막 다섯, 망루, 뒤집힌 배, 파라솔, 바람막이 */
    const hut = (x, z, c, shut) => {
      const g = Math.max(K.g(x - 1.4, z), K.g(x + 1.4, z), K.g(x, z - 1.4), K.g(x, z + 1.4)) + 0.14, w = 2.9; K.plat(x, z, w + 0.2, w + 0.2, g, 0x8a7252, T.wood); K.foot(x - 1.55, x + 1.55, z - 1.55, z + 1.55);
      G.tex(T.wood); if (shut) K.box(x, g, z, w, 2.2, w, c); else { K.box(x, g, z - w / 2 + 0.05, w, 2.2, 0.1, c); K.box(x, g, z + w / 2 - 0.05, w, 2.2, 0.1, c); K.box(x - w / 2 + 0.05, g, z, 0.1, 2.2, w - 0.2, 0xd3cdbb); for (const s of [-1, 1]) K.box(x + w / 2 - 0.05, g, z + s * 1.02, 0.1, 2.2, 0.66, c); K.loot(x - 0.4, z, null, 0); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) K.box(x - 0.96 + i * 0.96, g + 0.02, z + s * (w / 2 + 0.012), 0.42, 2.14, 0.03, 0xd3cdbb, false); if (shut) { K.box(x + w / 2 + 0.015, g + 0.05, z, 0.04, 1.95, 0.95, 0xd3cdbb, false); K.box(x + w / 2 + 0.04, g + 0.95, z + 0.3, 0.05, 0.1, 0.1, 0x3f3a34, false); }
      G.tex(T.roof); const y = g + 2.2, e = 1.7; K.quad([x - e, y - 0.12, z + e], [x + e, y - 0.12, z + e], [x + e, y + 1.0, z], [x - e, y + 1.0, z], c, true); K.quad([x + e, y - 0.12, z - e], [x - e, y - 0.12, z - e], [x - e, y + 1.0, z], [x + e, y + 1.0, z], c, true); G.tex(T.wood); for (const s of [-1, 1]) K.quad([x + s * 1.44, y, z - 1.44], [x + s * 1.44, y, z + 1.44], [x + s * 1.44, y + 0.95, z], [x + s * 1.44, y + 0.95, z], 0xd3cdbb, true); K.sol(x - 1.5, x + 1.5, y, y + 0.45, z - 1.5, z + 1.5); K.sol(x - 1.5, x + 1.5, y + 0.45, y + 0.9, z - 0.7, z + 0.7);
      { const y0 = K.g(x + 2.2, z), m = Math.ceil((g - y0) / 0.26); K.steps(x + 1.54 + 0.34 * m, z, 'w', y0, g, 1.5, 0x8a7252); }
    };
    [[34.6, -17, BLU, false], [35.2, -11.6, 0xb8923a, true], [34.4, -5.6, 0x7a2f22, false], [35.4, 0.4, BLU, true], [34.6, 6.2, 0xb8923a, false]].forEach((q) => hut(q[0], q[1], q[2], q[3]));
    { const x = 34.4, z = 14.4, g = K.g(x, z); G.tex(T.wood); for (const a of [-1.1, 1.1]) for (const b of [-1.1, 1.1]) K.box(x + a, g - 0.4, z + b, 0.18, 5.6, 0.18, 0xd3cdbb, a > 0); K.perch(x, g + 2.9, z, 2.7, 2.7, 0x8a7252, 'w'); K.slab(x, g + 5.2, z, 3.2, 0.12, 3.2, 0x7a2f22, 0x5a4632); K.stair(x - 1.35 - K.run(g, g + 2.9), z, 'e', g, g + 2.9, 1.1, 0x8a7252); K.loot(x + 0.5, z + 0.5, g + 2.9, 3); K.beam(x + 1.1, g + 5.3, z + 1.1, x + 1.1, g + 7.4, z + 1.1, 0.05, 0x8f9a9c); G.tex(T.plaster); K.quad([x + 1.1, g + 6.5, z + 1.1], [x + 2.2, g + 6.6, z + 1.4], [x + 2.2, g + 7.2, z + 1.4], [x + 1.1, g + 7.3, z + 1.1], 0xc2a24a, true); }
    skiff(K, 38.6, K.g(38.6, -8) + 0.02, -8, true, 0x7a2f22, true); skiff(K, 39.4, K.g(39.4, 3.4) + 0.12, 3.4, true, 0xb9b29c); skiff(K, 30.6, K.g(30.6, 20.6) + 0.02, 20.6, false, BLU, true); for (const q of [[38.4, -13.4, BLU], [39.2, -1.6, 0xb8923a], [30.4, 26.4, 0x7a2f22]]) { const g = K.g(q[0], q[1]); parasol(K, q[0], g, q[1], q[2]); lounger(K, q[0] + 0.9, g, q[1] + 0.9, true, 0xcfc4a4); }
    G.tex(T.plaster); for (const q of [[37.4, 9.8, 3], [30.4, 9.8, 3.4], [24.6, 31.4, 3]]) { const g = K.g(q[0], q[1]); K.box(q[0], g, q[1], 0.08, 1.25, q[2], q[2] > 3 ? BLU : 0xb8923a); for (const s of [-0.5, 0, 0.5]) K.box(q[0], g, q[1] + s * q[2], 0.1, 1.5, 0.1, 0x8a7252, false); } G.tex(T.rock); for (const q of [[29.6, -20.4, 2.4, 1.3], [28.8, -22.2, 1.6, 1.0], [40.6, 13.4, 1.8, 0.9], [27.6, 28.2, 1.7, 0.9], [36.4, 18.4, 1.4, 0.8]]) K.gb(q[0], -0.4, q[1], q[2], q[3] + 0.4, q[2] * 0.8, 0x4d4a46); K.loot(31.6, 17.8);

    /* 길 건너 별채와 주차장 */
    const A = K.bld({ x: -20, z: 1.6, w: 8.4, d: 7.2, n: 2, h: 3, wall: 0xb9a884, base: 0x7d7568, trim: TRM, roof: 'gable', roofC: 0x3f5f7a, stair: 'nw', doors: [{ s: 'e', c: 1.0 }, { s: 's', c: -1.6 }], win: { w: 1.6, h: 1.25, sill: 0.9, gap: 3.4, sides: 'swe' }, loot: 1, use: ['work', 'inn'] });
    K.sign('여관 별채', A.x1, A.y + 2.62, 2.6, 'e', 2.8, 0.55, '#24496b', '#f2ead2', { board: true }); K.wreck(-12.8, 6.8, true, 0x8f8a7a); K.wreck(-13.2, -2.4, true, 0x31596f, 'van'); K.dumpster(-14.8, -6, false); K.laundry(-20, 9.4, 6, true); K.crate(-25.4, -1.2, 1.1); K.crate(-25.3, 0.1, 0.85); K.loot(-24.4, 8.2); K.car(-11.8, 11.6, 1.57); K.car(-1.2, 11.8, 0.32); K.hedge(-15.6, 14.8, 6, true); K.stone(-26, -8.6, 9, true); K.fence(-26, 11.6, -26, 18.6, 1.8, 0x8a7252, [1], T.wood);
    G.tex(MET); K.gb(0.8, 0, -16.2, 0.2, 6.2, 0.2, 0x3f4a4e); K.sign('파도 여관', 0.8, 4.4, -16.3, 'n', 3.0, 1.0, '#24496b', '#f2ead2', { board: 0x24496b, edge: true }); K.sign('파도 여관', 0.8, 4.4, -16.1, 's', 3.0, 1.0, '#24496b', '#f2ead2', { board: 0x24496b, edge: true }); K.sign('빈방 있음', 0.8, 3.75, -16.3, 'n', 1.8, 0.45, '#d9d2ba', '#7a2f22', { board: true }); K.sign('빈방 있음', 0.8, 3.75, -16.1, 's', 1.8, 0.45, '#d9d2ba', '#7a2f22', { board: true });
    K.hedge(2.4, -15.8, 5, false); K.hedge(3.4, 1.0, 4, false); K.planter(3.2, -4.6, 0.9, 2.6); K.lamp(2.0, -9.6, -1, 0); K.lamp(1.4, 7.6, 1, 0); K.bench(3.9, -6.9, false); K.stone(2.8, 6.6, 5, true); K.crate(17.8, 6.2, 1.05, true); K.barrel(17.2, 3.4, 0x3a5f7a); K.bags(23.6, 6.8, 3.7, false); K.bags(-3.4, 20.4, 3.1, true); K.gas(X + D / 2 + 0.28, z0 + 7.6, false); K.jars(17.4, -17.6, 5); K.bulbs(18.6, 2.6, -4.6, 19.6, 2.5, 0.6, 0.2); K.bulbs(25.8, 2.6, -4.6, 26.9, 2.3, 0.6, 0.2); for (const q of [[36.55, -4.6, 0xb8923a], [36.6, -18.0, 0x2f5f82]]) { G.tex(MET); K.gb(q[0], 0, q[1], 0.09, 1.7, 0.5, q[2], false); K.gb(q[0], 1.7, q[1], 0.08, 0.28, 0.28, q[2], false); K.gb(q[0] + 0.05, 0.3, q[1], 0.02, 1.3, 0.1, 0xd9d2be, false); }
    for (const q of [['palm', 1.4, -19.8, 1], ['palm', 3.4, 5.2, 0.9], ['palm', 22.8, 3.6, 1], ['palm', 24.4, 12.6, 1.05], ['palm', 0.6, 22.6, 1], ['pine', -27, 6, 1.1], ['pine', -18, 20, 1], ['palm', 28.4, -2.4, 0.9]]) K.plant(q[0], q[1], q[2], q[3]);
    for (const q of [[17.6, -21, 1.8, 0.6], [-16.6, 6.2, 1.1, 0.4], [3.4, -21, 1.4, 0.5]]) K.ash(q[0], q[1], q[2], q[3]);
    void SEA; void R; G.tex(prev);
  });
  G.on('groundmask', (g, V, k) => {
    const R = (P, x, z, w, d, c, b) => { if (b) g.filter = 'blur(' + (b * k).toFixed(1) + 'px)'; g.fillStyle = c; g.fillRect(V(P.x + x - w / 2), V(P.z + z - d / 2), w * k, d * k); g.filter = 'none'; };
    const I = G.poiById.inn, L = G.poiById.lodge;
    if (I) { R(I, -12, 4, 7, 20, 'rgb(0,0,235)', 0); R(I, 3, -4, 4, 16, 'rgb(0,0,235)', 0); }
    if (L) { R(L, -6, 2, 12, 4, 'rgb(0,60,235)', 0); R(L, 4, -10, 8, 8, 'rgb(0,60,235)', 0); }
  });
  /* 별장 뒤 벼랑을 층층 뜰의 높이로 깎는다(3 m 칸): 단 안쪽은 마루보다 낮게, 단과 단 사이는 돌담이 가린다. 맨 뒤는 고원으로 오르는 층계를 따라 비탈을 남긴다 */
  (function terrace() {
    const L = G.poiById.lodge; if (!L) return;
    const N = G.cfg.SEG + 1, cell = G.cfg.SIZE / G.cfg.SEG, H = G.cfg.SIZE / 2, hg = G.hgrid;
    /* [z, 단 안쪽 x0, x1, 높이, 동쪽 바로 바깥 칸의 높이] (별장 기준) */
    for (const q of [[-20, -10, 8, 2.0, 4.0], [-23, -10, 8, 2.1, 3.4], [-26, -7, 8, 2.8, 7.5], [-29, -7, 8, 7.6, 10.5], [-32, -7, 8, 8.4, 12.0], [-35, -1, 5, 11.7, 12.8]]) {
      const iz = Math.round((L.z + q[0] + H) / cell);
      for (let ix = Math.round((L.x + q[1] + H) / cell); ix <= Math.round((L.x + q[2] + H) / cell) + 1; ix++) { const i = iz * N + ix; hg[i] = Math.min(hg[i], L.y + (-H + ix * cell > L.x + q[2] + 1.5 ? q[4] : q[3])); }
    }
    const i = Math.round((L.z - 26 + H) / cell) * N + Math.round((L.x - 10 + H) / cell); hg[i] = Math.min(hg[i], L.y + 3.4);
  })();
  /* 지도: 나루와 물 위 마루, 수영장 */
  G.on('chart', (g, V, k) => {
    const L = G.poiById.lodge, I = G.poiById.inn;
    if (L) { g.fillStyle = '#8a7252'; g.fillRect(V(L.x - 8.2), V(L.z + 25), 2.4 * k, 17 * k); g.fillRect(V(L.x - 10.8), V(L.z + 42), 7.6 * k, 4.8 * k); }
    if (I) { g.fillStyle = '#6fa3b5'; g.fillRect(V(I.x + 6), V(I.z + 13), 12 * k, 7.6 * k); }
  });
})();
