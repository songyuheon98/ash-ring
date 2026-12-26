/* 잿빛 고리 · places13b — 지열 발전소. 큰길이 남쪽에서 들어와 한가운데서 북동쪽으로 꺾인다.
   길 서쪽: 발전기 둘과 윗마루가 있는 터빈동(바깥 층계로 지붕까지), 3층 제어동, 변압기 마당. 길 동쪽: 밑으로 걸어 들어가는 냉각탑 둘, 펌프실. 북쪽: 증기 가르는 통 셋과 우물.
   무릎 높이의 증기관이 마당을 가르고, 군데군데 문처럼 솟은 자리로 지나간다. 김이 오르는 우물 자리는 G.steamVents에 적어 둔다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX;
  const SILVER = 0xa9b0b0, DUCT = 0x8f979a, CON = 0x8f8f88, IRON = 0x4a5257, TEAL = 0x2f6a78, OCHRE = 0xc08a34, WHITE = 0xe9e4d6, NAVY = 0x21394b, DARKS = 0x2a2f32;

  /* 냉각탑: 아래는 기둥만 둘러서 있어 걸어 들어가고, 안에서 올려다보면 둥근 하늘이 보인다 */
  function tower(K, cx, cz, seed) {
    const r = G.mulberry(seed), S = 18, A = (i) => (i / S) * 6.28318, L = [[2.9, 7.05], [6.2, 6.15], [10.6, 5.3], [15.8, 4.78], [20.4, 4.85], [23.4, 5.2]], at = (i, R, y) => [cx + Math.cos(A(i)) * R, y, cz + Math.sin(A(i)) * R];
    G.tex(T.concrete); K.cyl(cx, -0.5, cz, 8.0, 8.0, 0.56, S, 0x7f7e76); G.tex(T.roof); K.cyl(cx, 0.0, cz, 5.4, 5.4, 0.09, 12, 0x54605f);
    G.tex(T.concrete);
    for (let b = 0; b + 1 < L.length; b++) for (let i = 0; i < S; i++) {
      const c = b === L.length - 2 ? 0x6f7b80 : K.shade(0xa3a299, 0.9 + r() * 0.14 - (b < 2 ? 0.05 : 0)), p = [at(i, L[b][1], L[b][0]), at(i + 1, L[b][1], L[b][0]), at(i + 1, L[b + 1][1], L[b + 1][0]), at(i, L[b + 1][1], L[b + 1][0])], a = A(i + 0.5), n = [Math.cos(a), Math.sin(a)];
      K.face(p[0], p[1], p[2], p[3], n[0], 0, n[1], c); K.face(p[0], p[1], p[2], p[3], -n[0], 0, -n[1], K.shade(c, 1.05));
    }
    for (let i = 0; i < S; i++) {                             // 아래 테와 위 테의 두께
      const n = [Math.cos(A(i + 0.5)), Math.sin(A(i + 0.5))];
      K.face(at(i, 7.3, 2.6), at(i + 1, 7.3, 2.6), at(i + 1, 7.3, 3.2), at(i, 7.3, 3.2), n[0], 0, n[1], 0x86857c); K.face(at(i, 7.3, 2.6), at(i + 1, 7.3, 2.6), at(i + 1, 6.8, 2.6), at(i, 6.8, 2.6), 0, -1, 0, 0x55544e); K.face(at(i, 7.3, 3.2), at(i + 1, 7.3, 3.2), at(i + 1, 6.9, 3.2), at(i, 6.9, 3.2), 0, 1, 0, 0x8f8e86);
      K.face(at(i, 5.45, 23.4), at(i + 1, 5.45, 23.4), at(i + 1, 5.0, 23.4), at(i, 5.0, 23.4), 0, 1, 0, 0x8f8e86); K.face(at(i, 5.45, 22.8), at(i + 1, 5.45, 22.8), at(i + 1, 5.45, 23.4), at(i, 5.45, 23.4), n[0], 0, n[1], 0x86857c);
    }
    /* 부딪히는 벽: 둘레를 열여덟 토막으로 나눠 세 층 */
    for (const b of [[2.6, 5.6, 6.95, 6.4, 1], [5.6, 11, 6.1, 5.4, 1], [11, 23.4, 5.1, 4.85, 2]]) for (let i = 0; i < S; i += b[4]) { const x = [], z = []; for (const e of [i, i + b[4]]) for (const R of [b[2], b[3]]) { x.push(cx + Math.cos(A(e)) * R); z.push(cz + Math.sin(A(e)) * R); } K.sol(Math.min(...x) - 0.05, Math.max(...x) + 0.05, b[0], b[1], Math.min(...z) - 0.05, Math.max(...z) + 0.05); }
    /* 비스듬한 다리: 둘씩 기대 섰다 */
    for (let i = 0; i < 10; i++) { const q = (a, R, y) => [cx + Math.cos(a) * R, y, cz + Math.sin(a) * R], a = (i / 10) * 6.28318 + 0.13; for (const s of [-0.16, 0.16]) K.beam(q(a, 7.7, 0), q(a + s, 7.05, 2.7), 0.34, 0x8a8980); const m = q(a, 7.4, 0); K.box(m[0], -0.1, m[2], 0.8, 0.55, 0.8, 0x7a7972); K.sol(m[0] - 0.22, m[0] + 0.22, 0.4, 2.7, m[2] - 0.22, m[2] + 0.22); }
    /* 안쪽: 물을 끌어올리던 굵은 관, 물 뿌리는 팔, 떨어진 물받이 틀(엄폐물) */
    G.tex(K.MET); K.cyl(cx, 0, cz, 0.95, 0.8, 3.3, 10, 0x5f7f86); K.cyl(cx, 3.3, cz, 1.15, 1.15, 0.25, 10, IRON); K.round(cx, cz, 0.95, 0, 3.5);
    for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.3; K.beam([cx + Math.cos(a) * 0.8, 3.45, cz + Math.sin(a) * 0.8], [cx + Math.cos(a) * 5.9, 3.45, cz + Math.sin(a) * 5.9], 0.2, 0x5f7f86); }
    G.tex(T.wood); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + r() * 0.6 + seed, R = 3.7 + r() * 0.9, w = 1.2 + r() * 0.8; K.box(cx + Math.cos(a) * R, 0.05, cz + Math.sin(a) * R, w, 0.75 + r() * 0.65, 0.9 + r() * 0.6, 0x7a6a50); }
    K.loot(cx + 1.75, cz - 0.4, undefined, 2); K.loot(cx - 1.75, cz + 0.4, undefined, 2);
    K.foot(cx - 5.4, cx + 5.4, cz - 5.4, cz + 5.4);
    /* 바깥 쇠사다리와 경고등 */
    G.tex(K.MET); if (!G.isQuest) for (let i = 0; i + 1 < L.length; i++) for (const s of [-0.2, 0.2]) K.beam([cx + s, L[i][0], cz - L[i][1] - 0.22], [cx + s, L[i + 1][0], cz - L[i + 1][1] - 0.22], 0.05, IRON);
    for (const a of [0.6, 3.74]) K.box(cx + Math.cos(a) * 5.2, 23.4, cz + Math.sin(a) * 5.2, 0.3, 0.45, 0.3, 0xd8a03a, false);
  }

  /* 우물: 콘크리트 테 안에 밸브를 탑처럼 쌓은 우물 머리. 김이 샌다 */
  function well(K, x, z, name, side) {
    const g = K.g(x, z); G.tex(T.concrete);
    for (const s of [-1, 1]) { K.box(x + s * 1.6, g - 0.4, z, 0.3, 0.75, 3.5, CON); K.box(x, g - 0.4, z + s * 1.6, 2.9, 0.75, 0.3, CON); }
    K.box(x, g - 0.2, z, 2.9, 0.24, 2.9, 0x5c5b55, false); G.tex(K.MET);
    K.cyl(x, g, z, 0.32, 0.26, 2.3, 8, 0x7c3f30); for (const y of [0.45, 1.1, 1.75]) { K.box(x, g + y, z, 0.72, 0.34, 0.5, 0xa24a34, false); K.cyl(x + 0.46, g + y - 0.06, z, 0.0, 0.26, 0.05, 7, OCHRE); }
    K.cyl(x, g + 2.3, z, 0.34, 0.34, 0.14, 8, IRON); K.box(x, g + 2.44, z, 0.12, 0.35, 0.12, 0xd8d6c8, false); K.sol(x - 0.4, x + 0.4, g, g + 2.45, z - 0.35, z + 0.35);
    K.sign(name + '|만지면 덴다', x + (side === 'e' ? 1.78 : side === 'w' ? -1.78 : 0), g + 0.42, z + (side === 's' ? 1.78 : side === 'n' ? -1.78 : 0), side, 1.0, 0.5, 0xd8b23c, 0x1c1c1c, { st: 'warn', board: true });
    G.steamVents.push([K.P.x + x, K.P.z + z]);
  }

  /* 증기관: 받침 위로 기고, up에 적은 구간[a, b]에서는 문처럼 솟아 사람과 봇이 지나간다. ax면 x축을 따른다 */
  function line(K, ax, f, a, b, ups, h, rr, c) {
    const L = [], y = h, s = b > a ? 1 : -1, p = (u, v) => (ax ? [u, v, f] : [f, v, u]); L.push(p(a, y));
    for (const q of ups) { L.push(p(q[0], y), p(q[0], q[2] || 3.1), p(q[1], q[2] || 3.1), p(q[1], y)); }
    L.push(p(b, y)); G.tex(K.MET); K.tube(L, rr, 8, c || SILVER, true, 3.4, 0x6a6e6c);
    G.tex(T.concrete);
    for (let u = a + s * 0.8; s * (b - u) > 0.4; u += s * 3.1) if (!ups.some((q) => s * (u - q[0]) > -0.5 && s * (q[1] - u) > -0.5)) { const e = p(u, 0), g = K.g(e[0], e[2]); K.box(e[0], g - 0.3, e[2], ax ? 0.35 : 1.0, y - rr - g + 0.36, ax ? 1.0 : 0.35, 0x7d7c74, false); }
    for (const q of ups) for (const u of q.slice(0, 2)) { const e = p(u, 0); K.box(e[0], K.g(e[0], e[2]) - 0.3, e[2], 0.8, 0.5, 0.8, 0x7d7c74, false); }
  }

  /* 터빈동: x -29~-8, z -16.5~-2.5. 아래는 콘크리트, 위는 골함석. 북쪽과 서쪽 벽을 따라 윗마루가 있다 */
  function hall(K) {
    const x0 = -29, x1 = -8, z0 = -16.5, z1 = -2.5, M = 4.3, H = 8.7, TH = 0.3, F = 0.1, low = 0xc6c4b8, up = 0x9db6ba;
    const lowW = (cs) => cs.map((c) => ({ c: c, w: 1.9, y0: 1.15, y1: 2.75 })), hiW = (cs) => cs.map((c) => ({ c: c, w: 2.5, y0: 1.35, y1: 3.3 }));
    G.tex(T.concrete);
    K.wall(true, z1 - TH / 2, x0, x1, -0.4, M + 0.4, TH, lowW([-25.6, -15.2]).map((o) => Object.assign(o, { y0: 1.55, y1: 3.15 })).concat([{ c: -20.4, w: 4.2, y1: 4.2 }, { c: -10.6, w: 1.4, y1: 2.65 }]), low);
    K.wall(true, z0 + TH / 2, x0, x1, -0.8, M + 0.8, TH, [{ c: -26.4, w: 1.4, y1: 3.05 }, { c: -20.2, w: 1.9, y0: 1.95, y1: 3.5 }, { c: -15.4, w: 1.9, y0: 1.95, y1: 3.5 }], low);
    K.wall(false, x0 + TH / 2, z0 + TH, z1 - TH, -0.8, M + 0.8, TH, [{ c: -5.0, w: 1.4, y1: 3.05 }, { c: -13.2, w: 1.9, y0: 1.95, y1: 3.5 }], low);
    K.wall(false, x1 - TH / 2, z0 + TH, z1 - TH, -0.4, M + 0.4, TH, [{ c: -8.2, w: 4.4, y1: 4.3 }, { c: -13.4, w: 1.9, y0: 1.55, y1: 3.15 }], low);
    G.tex(T.ribbed);
    K.wall(true, z1 - TH / 2, x0, x1, M, H - M, TH, hiW([-26.4, -22.4, -18.4, -14.4, -10.4]), up); K.wall(true, z0 + TH / 2, x0, x1, M, H - M, TH, hiW([-22.4, -18.4, -13.6]), up);
    K.wall(false, x0 + TH / 2, z0 + TH, z1 - TH, M, H - M, TH, [{ c: -11.4, w: 1.4, y1: 2.25 }, { c: -6.2, w: 2.5, y0: 1.35, y1: 3.3 }], up); K.wall(false, x1 - TH / 2, z0 + TH, z1 - TH, M, H - M, TH, hiW([-13.2, -5.6]), up);
    G.tex(K.MET);                                            // 벽 사이의 쇠기둥과 띠
    for (const x of [x0, -24.4, -20.4, -16.4, -12.4, x1]) for (const s of [-1, 1]) { const z = s < 0 ? z0 : z1; if (x === -20.4 && s > 0) continue; K.span(x - 0.16, x + 0.16, s < 0 ? -0.8 : -0.3, H, z - 0.12, z + 0.12, IRON, false); }
    for (const z of [z0 - 0.04, z1 + 0.04]) K.span(x0 - 0.05, x1 + 0.05, M - 0.12, M + 0.12, z - 0.06, z + 0.06, TEAL, false); for (const x of [x0 - 0.04, x1 + 0.04]) K.span(x - 0.06, x + 0.06, M - 0.12, M + 0.12, z0, z1, TEAL, false);
    for (const q of [[-20.4, 2.1], [-10.6, 0.7]]) for (const s of [-1, 1]) K.span(q[0] + s * q[1] - 0.09, q[0] + s * q[1] + 0.09, 0, q[1] > 1 ? 3.8 : 2.25, z1 - 0.34, z1 + 0.06, OCHRE, false);
    for (const s of [-1, 1]) K.span(x1 - 0.34, x1 + 0.06, 0, 3.9, -8.2 + s * 2.2 - 0.09, -8.2 + s * 2.2 + 0.09, OCHRE, false);
    G.tex(T.ribbed); K.span(-17.9, -14.2, 0.1, 3.75, z1 + 0.08, z1 + 0.18, 0x8a7a52); K.span(x1 + 0.08, x1 + 0.18, 0.1, 3.85, -5.9, -3.0, 0x8a7a52);                                  // 옆으로 밀어 둔 큰 문짝
    G.tex(T.concrete); K.span(x0 + 0.1, x1 - 0.1, -0.5, F, z0 + 0.1, z1 - 0.1, 0x83857f, false); K.deck(x0, x1, z0, z1, F); K.foot(x0, x1, z0, z1);
    /* 지붕: 난간, 환기 지붕(엄폐물), 통풍기 */
    G.tex(T.roof); K.slab(x0 - 0.15, x1 + 0.15, H, H + 0.25, z0 - 0.15, z1 + 0.15, 0x5b6468, 0x5f6a6e);
    G.tex(T.ribbed); const R = H + 0.25; K.span(x0 - 0.15, x1 + 0.15, R, R + 0.85, z1 - 0.05, z1 + 0.15, up); K.span(x0 + 1.1, x1 + 0.15, R, R + 0.85, z0 - 0.15, z0 + 0.05, up); K.span(x1 - 0.05, x1 + 0.15, R, R + 0.85, z0 + 0.05, z1 - 0.05, up); K.span(x0 - 0.15, x0 + 0.05, R, R + 0.85, z0 - 0.15, z1 - 0.05, up);      // 북서 귀퉁이는 바깥 층계의 다리가 닿는 자리라 튼다
    K.span(-25.5, -11.5, R, R + 1.15, -10.6, -8.4, 0x7c8a8e); K.gable(-26, -11, -11.1, -7.9, R + 1.15, 0.5, true, 0x4f5a60, undefined, undefined, true); G.tex(K.MET); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) K.span(-24.8 + i * 2, -23.4 + i * 2, R + 0.25, R + 0.95, -9.5 + s * 1.12 - 0.02, -9.5 + s * 1.12 + 0.02, 0x23282b, false);
    for (const q of [[-26.6, -5.2], [-10.6, -14.4], [-17.2, -5.0]]) { K.box(q[0], R, q[1], 1.3, 0.6, 1.3, CON); K.cyl(q[0], R + 0.6, q[1], 0.45, 0.45, 0.5, 8, SILVER); K.cyl(q[0], R + 1.1, q[1], 0.75, 0.25, 0.3, 8, 0x7d8588); }
    K.loot(-13.4, -5.6, R, 2);

    const q = G.indoor(true);
    /* 윗마루: 북쪽 벽과 서쪽 벽. 쇠판 바닥과 난간, 밑을 받치는 기둥 */
    const g0 = M - 0.16; G.tex(T.steel); K.slab(x0 + TH, x1 - TH, g0, M, z0 + TH, -13.7, 0x6d7478, 0x4a5054); K.slab(x0 + TH, -26.3, g0, M, -13.7, z1 - TH, 0x6d7478, 0x4a5054);
    G.tex(K.MET); for (const x of [-25.9, -21.2, -16.6, -11.0]) K.span(x - 0.12, x + 0.12, F, g0, -13.98, -13.74, IRON); for (const z of [-9.2, -4.4]) K.span(-26.58, -26.34, F, g0, z - 0.12, z + 0.12, IRON);
    K.rail(-26.3, -13.7, -16.6, -13.7, M, OCHRE); K.rail(-15.0, -13.7, x1 - TH, -13.7, M, OCHRE); K.rail(-26.3, -13.7, -26.3, z1 - TH, M, OCHRE);
    K.stair(-9.6, -13.05, 'w', F, M, 1.15, 0x5a6266, { rail: 1, run: 0.32 });
    K.loot(-10.2, -15.0, M, 2); K.loot(-27.6, -4.0, M, 3);
    G.tex(K.MET); K.box(-19.6, M, -15.9, 2.4, 1.0, 0.5, 0x5f6f74); K.box(-19.6, M + 1.0, -15.95, 2.3, 0.05, 0.4, 0x2a2f32, false); K.box(-13.2, M, -15.6, 0.7, 1.9, 0.7, 0x55666a); K.box(-28.2, M, -8.4, 0.6, 1.1, 1.8, 0x5f6f74);      // 윗마루의 조작대와 사물함
    /* 터빈과 발전기 두 벌: 콘크리트 단 위에 앉았다. 한 벌은 뚜껑을 열어 둔 채다 */
    for (const s of [0, 1]) {
      const x = s ? -13.6 : -21.4, z = s ? -7.4 : -8.2, n = s ? 2 : 1; G.tex(T.concrete); K.span(x - 3.4, x + 3.4, F - 0.2, 0.95, z - 1.35, z + 1.35, 0x74736b);
      G.tex(K.MET); K.span(x - 3.0, x - 0.2, 0.95, 1.35, z - 1.05, z + 1.05, IRON); K.tube([[x - 2.9, 1.95, z], [x - 1.7, 1.95, z]], 0.72, 10, 0x8aaaa4, false, 0, 0x5a7a7c); K.tube([[x - 1.7, 1.95, z], [x - 0.5, 1.95, z]], 1.0, 10, 0x3f8494, false, 0, 0x4a6a6c); K.tube([[x - 0.5, 1.95, z], [x + 3.0, 1.95, z]], 0.2, 6, 0xb8bcb8, false);
      K.sol(x - 3.0, x - 0.4, 0.95, 2.85, z - 0.9, z + 0.9);
      K.span(x + 0.3, x + 2.7, 0.95, 1.95, z - 0.95, z + 0.95, s ? 0x7c8a8e : OCHRE); K.tube([[x + 0.3, 1.86, z], [x + 2.7, 1.86, z]], 0.98, 12, s ? 0x8c9a9e : 0xd09a3c, false, 0, IRON); K.sol(x + 0.3, x + 2.7, 1.95, 2.8, z - 0.7, z + 0.7); for (let i = 0; i < 6; i++) K.span(x + 0.5 + i * 0.36, x + 0.68 + i * 0.36, 1.05, 1.6, z - 0.99, z + 0.99, 0x3a4246, false); K.span(x + 0.9, x + 2.1, 2.75, 3.0, z - 0.4, z + 0.4, IRON, false); K.box(x + 3.05, 0.95, z, 0.6, 1.2, 0.8, IRON);
      K.sign(n + '호 발전기', x + 1.5, 1.68, z + 0.97, 's', 1.5, 0.36, WHITE, NAVY, { board: true }); K.sign(n + '호 발전기', x + 1.5, 1.68, z - 0.97, 'n', 1.5, 0.36, WHITE, NAVY, { board: true });
      K.tube([[x - 1.1, 2.8, z], [x - 1.1, 6.5, z], [x - 1.1, 6.5, z0 + 0.1]], 0.3, 7, SILVER, false);
    }
    K.loot(-17.5, -6.4, F, 2); K.loot(-10.0, -10.4, F, 2);
    /* 천장 기중기: 레일 둘을 건너는 들보, 갈고리에 매달린 뚜껑 */
    G.tex(K.MET); for (const z of [z0 + 0.5, z1 - 0.5]) K.span(x0 + 0.4, x1 - 0.4, 7.2, 7.5, z - 0.12, z + 0.12, IRON, false); for (const x of [-18.0, -16.9]) K.span(x - 0.13, x + 0.13, 7.5, 8.05, z0 + 0.4, z1 - 0.4, OCHRE, false); K.box(-17.45, 7.0, -7.4, 1.5, 0.75, 1.1, IRON, false); K.beam([-17.45, 7.0, -7.4], [-17.45, 4.6, -7.4], 0.05, DARKS); K.tube([[-18.4, 4.0, -7.4], [-16.5, 4.0, -7.4]], 0.85, 8, 0x8aaaa4, false, 0, 0x4a6a6c);
    /* 바닥의 엄폐물: 공구 수레, 부품 상자, 비상 물통 */
    G.tex(T.wood); K.box(-17.6, F, -11.0, 1.4, 1.1, 1.1, 0x9a7a4c); K.box(-25.2, F, -7.0, 1.1, 1.2, 1.6, 0x8a6a42); K.box(-9.4, F, -4.6, 1.0, 0.9, 1.0, 0x9a7a4c); G.tex(K.MET); K.box(-18.2, F, -4.4, 1.6, 0.95, 0.75, 0x7c3f30); K.box(-12.2, F, -11.2, 1.8, 1.25, 0.8, 0x55666a); K.box(-22.6, F, -12.2, 0.8, 1.9, 1.6, 0x5f6f74);
    K.barrel(-28.2, -12.8, TEAL, F); K.barrel(-28.1, -12.1, 0x7c3f30, F); K.barrel(-11.6, -3.3, OCHRE, F);
    G.indoor(q);
    /* 바깥 층계: 땅 → 윗마루 문 → 지붕 */
    const lx = -30.2; G.tex(T.steel); K.stair(lx, -4.9, 'n', K.g(lx, -4.4), M, 1.2, 0x5a6266, {}); const e0 = -4.9 - Math.ceil((M - K.g(lx, -4.4)) / 0.25) * 0.3;
    G.tex(T.steel); K.slab(lx - 0.75, x0 + 0.02, M - 0.14, M, -12.4, e0 + 0.02, 0x6d7478, 0x4a5054); K.stair(lx, -12.4, 'n', M, R, 1.2, 0x5a6266, {});
    const e1 = -12.4 - Math.ceil((R - M) / 0.25) * 0.3; G.tex(T.steel); K.slab(lx - 0.75, x0 - 0.16, R - 0.14, R, e1 - 1.4, e1 + 0.02, 0x6d7478, 0x4a5054); K.slab(x0 - 0.17, x0 + 1.1, R - 0.14, R, e1 - 1.4, z0 + 0.06, 0x6d7478, 0x4a5054);
    G.tex(K.MET); K.rail(lx - 0.72, e1 - 1.36, x0 + 1.08, e1 - 1.36, R, OCHRE); K.rail(x0 + 1.08, e1 - 1.3, x0 + 1.08, z0 - 0.2, R, OCHRE); K.rail(lx - 0.72, e1 - 1.36, lx - 0.72, e1 - 0.1, R, OCHRE); K.rail(lx - 0.72, -12.3, lx - 0.72, e0, M, OCHRE);
    for (const q2 of [[lx - 0.65, -12.2, M], [lx - 0.65, e0 - 0.1, M], [lx - 0.65, e1 - 1.3, R], [x0 - 0.3, e1 - 1.3, R], [x0 + 1.0, e1 - 1.3, R]]) { const g = K.g(q2[0], q2[1]); K.span(q2[0] - 0.07, q2[0] + 0.07, g - 0.5, q2[2] - 0.1, q2[1] - 0.07, q2[1] + 0.07, IRON); }
    K.sign('재오름 지열 발전소|땅의 숨으로 불을 켠다', x1 + 0.03, 5.9, -9.4, 'e', 5.2, 1.5, NAVY, WHITE, { board: 0x2c3a44, st: 'edge' });
    K.sign('터 빈 동', -25.6, 0.42, z1 + 0.03, 's', 2.2, 0.75, null, 0x23384a);
    K.sign('안전모를 쓰시오', -10.6, 2.3, z1 + 0.05, 's', 1.4, 0.3, 0xd8b23c, 0x1c1c1c);
  }

  G.place(function () {
    const P = G.poiById.geo, K = G.kit13(P), prev = G.tex(T.plaster), r = K.r;
    G.steamVents = G.steamVents || [];
    hall(K); K.pave(-29.4, -7.4, -2.5, 8.4); K.pave(-7.9, -3.6, -14.0, -2.4);
    tower(K, 15.6, 8.4, 3); tower(K, 12.2, 27.0, 5);
    G.steamVents.push({ x: P.x + 15.6, y: P.y + 21, z: P.z + 8.4, s: 2 });                         // 돌아가고 있는 탑의 김
    for (const q of [['1', 15.6, 8.4, 's'], ['1', 15.6, 8.4, 'w'], ['2', 12.2, 27.0, 'w'], ['2', 12.2, 27.0, 'n']]) K.sign(q[0], q[1] - (q[3] === 'w' ? 6.3 : 0), 6.0, q[2] + (q[3] === 's' ? 6.3 : q[3] === 'n' ? -6.3 : 0), q[3], 3.6, 5.2, null, 0x2a3c48, { lean: 1.05, ppm: 26 });

    /* 제어동 3층: 마당과 길을 내려다본다 */
    const C = K.bld({ x: -19, z: 14.2, w: 13, d: 9, n: 3, h: 3.2, wall: 0xe4e6dc, base: 0x86a6ac, trim: 0x3a5a68, tex: T.plaster, roof: 'flat', roofC: 0x5b6468, use: ['office', 'work', 'office'], split: true, stair: 'sw', doors: [{ s: 'e', c: -1.6, w: 1.6 }, { s: 'n', c: -2.6 }, { s: 'w', c: -1.0 }], win: { w: 1.8, h: 1.35, sill: 0.95, gap: 2.7 } });
    K.sign('제 어 동', C.x1 + 0.01, C.y + 3.4, C.z + 1.6, 'e', 2.6, 0.7, NAVY, WHITE, { board: true, st: 'edge' });
    K.loot(C.x + 3.6, C.z - 2.2, C.top, 2); G.tex(T.steel); K.box(C.x - 0.6, C.top, C.z - 2.8, 2.6, 1.1, 1.3, SILVER); K.box(C.x + 4.8, C.top, C.z + 2.4, 1.3, 1.0, 1.8, SILVER);
    G.tex(K.MET); K.cyl(C.x - 5.0, C.top, C.z - 3.2, 0.09, 0.05, 6.2, 6, WHITE); K.box(C.x - 5.0, C.top + 5.2, C.z - 3.2, 1.6, 0.05, 0.05, WHITE, false); K.box(C.x - 5.0, C.top + 4.4, C.z - 3.2, 1.0, 0.05, 0.05, WHITE, false);
    const pump = K.bld({ x: 22.6, z: -4.6, w: 8, d: 5.8, n: 1, h: 3.4, wall: 0xc2ccc6, base: 0xa4b0ac, trim: 0x8c4c3a, tex: T.concrete, roof: 'flat', roofC: 0x5b6468, parapet: 0.42, stair: false, use: 'work', loot: 2, doors: [{ s: 'w', c: 0.6, w: 1.6 }, { s: 'n', c: 1.8 }], win: { w: 1.6, h: 1.1, sill: 1.3, gap: 2.7 } });
    K.sign('물 펌프실', pump.x0, pump.y + 2.62, -5.6, 'w', 1.7, 0.42, WHITE, NAVY, { board: true });
    G.tex(T.steel); K.stair(20.0, -8.1, 'e', K.g(19.6, -8.1), pump.top, 1.0, 0x5a6266, { rail: -1, bot: { b: pump.id, f: 0, to: [25.2, -6.6] } }); K.slab(24.2, 26.4, pump.top - 0.12, pump.top, -8.6, -7.4, 0x6d7478); K.loot(22.0, -3.6, pump.top);
    const gate = K.bld({ x: -6.6, z: 35.2, w: 4, d: 3.6, n: 1, h: 2.7, wall: 0xe4e6dc, base: 0x86a6ac, trim: 0x3a5a68, roof: 'flat', stair: false, use: 'office', doors: [{ s: 'e', c: 0 }], win: { w: 1.5, h: 1.2, sill: 0.95, gap: 2 } });
    K.sign('들어온 사람은 이름을 적으시오', gate.x1, gate.y + 2.3, 35.2, 'e', 2.0, 0.3, WHITE, NAVY);
    K.post('재오름 지열 발전소', 7.0, 36.6, 's', 4.2, 1.0, 1.7, NAVY, WHITE, { st: 'edge' });
    G.tex(K.MET); { const g = K.g(-4, 33); K.box(-3.6, g, 33.2, 0.35, 1.05, 0.35, OCHRE); K.beam([-4.5, g + 0.23, 33.12], [0.6, g + 4.6, 33.6], 0.12, WHITE); for (const t of [0.3, 0.55, 0.8]) K.beam([-3.6 + 4.2 * t, g + 1.0 + 3.6 * t, 33.2 + 0.4 * t], [-3.6 + 4.2 * (t + 0.1), g + 1.0 + 3.6 * (t + 0.1), 33.2 + 0.4 * (t + 0.1)], 0.135, 0x23282b); K.box(-4.4, g + 0.05, 33.12, 0.4, 0.42, 0.3, DARKS, false); }      // 치켜 올라간 차단기

    /* 북쪽: 증기 가르는 통 셋을 잇는 쇠마루(두 쪽에서 오른다) */
    const V = [[-6.4, -23.4], [-1.0, -23.4], [4.4, -23.4]], my = 3.3;
    for (const v of V) {
      const g = K.g(v[0], v[1]); G.tex(T.concrete); K.box(v[0], g - 0.5, v[1], 3.0, 0.75, 3.0, CON); G.tex(K.MET);
      for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(v[0] + a * 0.85, g + 0.2, v[1] + b * 0.85, 0.2, 1.4, 0.2, IRON); K.cyl(v[0], g + 1.1, v[1], 0.35, 1.2, 0.6, 10, DUCT); K.cyl(v[0], g + 1.7, v[1], 1.2, 1.2, 4.6, 10, SILVER); K.cyl(v[0], g + 6.3, v[1], 1.2, 0.45, 0.6, 10, DUCT);
      for (const y of [2.6, 5.2]) K.cyl(v[0], g + y, v[1], 1.25, 1.25, 0.12, 10, 0x6d7478); K.round(v[0], v[1], 1.2, g + 1.3, g + 6.8); K.cyl(v[0], g + 0.2, v[1], 0.2, 0.2, 1.1, 6, DUCT);
      K.tube([[v[0], g + 6.8, v[1]], [v[0], 7.6, v[1]], [v[0], 7.6, -19.4]], 0.3, 7, SILVER, false);
    }
    G.tex(T.steel); K.slab(-9.2, 7.4, my - 0.14, my, -21.9, -20.4, 0x6d7478, 0x4a5054);
    K.stair(-14.1, -21.15, 'e', K.g(-14, -21), my, 1.2, 0x5a6266, {}); { const n = Math.ceil((my - K.g(12, -21)) / 0.25) * 0.3; G.tex(T.steel); K.stair(7.4 + n, -21.15, 'w', K.g(12, -21), my, 1.2, 0x5a6266, {}); }
    K.rail(-9.2, -20.45, 7.4, -20.45, my, OCHRE); K.rail(-9.2, -21.85, 7.4, -21.85, my, OCHRE); G.tex(K.MET); for (const x of [-9.0, -3.7, 1.7, 7.2]) for (const z of [-21.8, -20.5]) K.span(x - 0.08, x + 0.08, K.g(x, z) - 0.4, my - 0.1, z - 0.08, z + 0.08, IRON);
    K.loot(-3.7, -21.2, my, 2); K.loot(1.6, -25.0, undefined, 2);
    /* 모인 증기는 굵은 관 하나로 터빈동에 들어간다 */
    G.tex(K.MET); K.tube([[4.4, 7.6, -19.4], [-14.7, 7.6, -19.4], [-14.7, 6.5, -19.4], [-14.7, 6.5, -16.6]], 0.5, 9, SILVER, false, 3.6); K.tube([[-14.7, 7.0, -19.4], [-22.5, 7.0, -19.4], [-22.5, 6.5, -19.4], [-22.5, 6.5, -16.6]], 0.42, 8, SILVER, false, 3.6);
    for (const x of [-18.5, -11.6, 0.4]) { const g = K.g(x, -19.4); for (const s of [-1, 1]) K.beam([x, g - 0.2, -19.4 + s * 0.75], [x, 6.9, -19.4 + s * 0.2], 0.16, IRON); K.box(x, 6.75, -19.4, 0.3, 0.2, 1.5, IRON, false); K.sol(x - 0.12, x + 0.12, g, 2.2, -19.9, -18.9); }

    /* 우물 넷과 마당을 기는 증기관 */
    well(K, -19.4, -25.6, '1호 우물', 's'); well(K, 17.6, -27.0, '2호 우물', 's'); well(K, 30.6, -6.4, '3호 우물', 'w'); well(K, 30.0, 14.6, '4호 우물', 'w');
    line(K, true, -25.6, -17.6, -8.0, [[-13.6, -11.4]], K.g(-14, -25.6) + 0.62, 0.34); line(K, true, -26.4, 15.8, 6.0, [[11.6, 9.2]], K.g(12, -26.4) + 0.62, 0.34);
    line(K, false, 28.2, 13.4, -10.8, [[5.4, 3.0], [-6.2, -8.6]], K.g(28.2, 8) + 0.62, 0.32);
    G.tex(K.MET); { const y = K.g(28.2, 8) + 0.62; K.tube([[28.2, y, -10.8], [28.2, 5.7, -14.6], [28.2, 5.7, -26.4], [28.2, K.g(28, -26.4) + 0.62, -26.4]], 0.32, 8, SILVER, false, 3.6); K.sol(27.9, 28.5, 5.4, 6.0, -26.4, -14.6); K.sol(27.9, 28.5, -0.5, 5.7, -26.7, -26.1); line(K, true, -26.4, 28.2, 19.2, [[24.6, 22.2]], K.g(24, -26.4) + 0.62, 0.32); }
    for (const z of [-14.4, -25.2]) { const g = K.g(28.2, z); for (const s of [-1, 1]) { K.beam([28.2 + s * 1.3, g - 0.2, z], [28.2 + s * 0.35, 5.5, z], 0.18, IRON); K.sol(28.2 + s * 1.05 - 0.2, 28.2 + s * 1.05 + 0.2, g, 2.4, z - 0.12, z + 0.12); } K.box(28.2, 5.25, z, 1.6, 0.18, 0.3, IRON, false); K.box(28.2, 2.6, z, 1.9, 0.1, 0.1, IRON, false); }
    line(K, false, -9.6, -1.2, 19.6, [[4.6, 7.0], [12.0, 14.2]], 0.62, 0.36, 0xb0a48c); line(K, true, 3.6, -26.6, -13.0, [[-21.4, -18.6]], 0.62, 0.34, 0xb0a48c); G.tex(K.MET); K.tube([[-26.6, 0.62, 3.6], [-26.6, 0.62, -2.4]], 0.34, 8, 0xb0a48c, true); K.tube([[-13.0, 0.62, 3.6], [-9.6, 0.62, 3.6]], 0.34, 8, 0xb0a48c, false);
    K.sign('뜨 거 움', -11.4, 0.4, 3.97, 's', 1.2, 0.34, null, 0x8a2e1c); K.sol(-13.2, -9.6, 0.25, 0.95, 3.3, 3.9);
    /* 길을 건너는 냉각수 관 둘: 문처럼 선 다리 위로 */
    G.tex(K.MET); for (const s of [0, 1]) { const z = -5.0 - s * 1.3, y = 5.6, e = 14.6 + s * 1.4; K.tube([[-8.1, y, z], [e, y, z], [e, y, 1.6]], 0.44, 9, s ? 0x5f7f86 : 0x7a8a86, false, 3.8); K.sol(-8, e, y - 0.42, y + 0.42, z - 0.42, z + 0.42); }
    for (const x of [-1.6, 10.6]) { for (const z of [-7.2, -4.1]) K.span(x - 0.16, x + 0.16, -0.3, 6.0, z - 0.16, z + 0.16, IRON); K.span(x - 0.14, x + 0.14, 4.95, 5.18, -7.6, -3.7, IRON, false); K.beam([x, 0.4, -7.2], [x, 4.9, -4.1], 0.1, IRON); K.beam([x, 0.4, -4.1], [x, 4.9, -7.2], 0.1, IRON); }
    K.sign('높이 4.8 미터', 4.4, 5.2, -4.54, 's', 2.6, 0.5, 0xd8b23c, 0x1c1c1c, { st: 'warn', board: true }); K.sign('높이 4.8 미터', 4.4, 5.2, -6.76, 'n', 2.6, 0.5, 0xd8b23c, 0x1c1c1c, { st: 'warn', board: true });

    /* 변압기 마당: 불막이벽 사이의 변압기 셋, 전깃줄 걸이, 철망 */
    G.tex(T.concrete); K.span(-22.4, -6.6, -1.4, 0.12, 21.6, 31.4, 0x86867e); K.deck(-22.4, -6.6, 21.6, 31.4, 0.12);
    for (const x of [-17.2, -12.2]) K.span(x - 0.18, x + 0.18, 0.12, 3.3, 24.0, 28.6, 0x9a998f);
    for (let i = 0; i < 3; i++) {
      const x = -19.8 + i * 5, z = 26.4, y = 0.12, c = i === 1 ? 0x6a5a4a : 0x5f7468; G.tex(K.MET);
      K.box(x, y, z, 3.0, 0.3, 2.2, 0x6d6c65); K.box(x, y + 0.3, z, 2.3, 2.0, 1.5, c); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) K.deco(x - 0.9 + k * 0.36, y + 0.55, z + s * 0.95, 0.09, 1.45, 0.4, K.shade(c, 0.8)); K.tube([[x - 1.1, y + 2.75, z + 0.3], [x + 1.1, y + 2.75, z + 0.3]], 0.28, 8, K.shade(c, 0.9), false);
      for (const k of [-0.7, 0, 0.7]) { K.cyl(x + k, y + 2.3, z - 0.4, 0.13, 0.08, 1.1, 6, 0x7a3f2c); K.beam([x + k, y + 3.4, z - 0.4], [x + k, 7.4, 30.0], 0.035, 0x1c1e20); }
      K.sign('고압', x + 0.02, y + 0.9, z - 0.77, 'n', 0.8, 0.55, 0xd8b23c, 0x1c1c1c, { st: 'warn' });
    }
    G.tex(K.MET); for (const x of [-21.8, -7.2]) { for (const s of [-1, 1]) K.beam([x, 0, 30 + s * 0.9], [x, 8.2, 30], 0.18, IRON); K.box(x, 0.12, 30, 0.5, 0.5, 1.9, CON); K.box(x, 3.4, 30, 0.1, 0.1, 1.2, IRON, false); } K.beam([-22.6, 7.9, 29.7], [-6.4, 7.9, 29.7], 0.12, IRON); K.beam([-22.6, 7.9, 30.3], [-6.4, 7.9, 30.3], 0.12, IRON); if (!G.isQuest) for (let i = 0; i < 10; i++) K.beam([-22.4 + i * 1.6, 7.9, i % 2 ? 29.7 : 30.3], [-20.8 + i * 1.6, 7.9, i % 2 ? 30.3 : 29.7], 0.07, IRON);
    for (const x of [-20.5, -14.5, -8.5]) { K.cyl(x, 8.0, 30, 0.12, 0.08, 0.9, 6, 0x7a3f2c); K.beam([x, 8.8, 30], [x - 10, 11.2, 46], 0.04, 0x1c1e20); if (x < -12) { const w = x < -18 ? -18.6 : x; K.cyl(w, 12.05, 14.2, 0.12, 0.08, 0.4, 6, 0x7a3f2c); K.beam([x, 8.8, 30], [w, 12.42, 14.2], 0.04, 0x1c1e20); K.beam([w, 12.42, 14.2], [w, 8.95, -2.4], 0.04, 0x1c1e20); } else K.beam([x, 8.8, 30], [x + 0.2, 8.95, -2.4], 0.04, 0x1c1e20); }
    for (const x of [-19.4, -13.7]) K.box(x, C.top, 14.2, 0.18, 12.0 - C.top, 0.18, IRON); K.beam([-19.6, 12.0, 14.2], [-13.5, 12.0, 14.2], 0.14, IRON);      // 전깃줄은 제어동 옥상의 받침틀을 넘어 터빈동으로 간다
    { const x = -24.5, z = 46, g = K.g(x, z); for (const a of [-1, 1]) for (const b of [-1, 1]) K.beam([x + a * 1.5, g - 0.4, z + b * 1.5], [x + a * 0.3, g + 15, z + b * 0.3], 0.2, 0x6d7478); for (let i = 0; i < 5; i++) { const w = 1.5 - i * 0.24, y = g + i * 3; for (const s of [-1, 1]) { K.beam([x - w, y, z + s * w], [x + w - 0.24, y + 3, z + s * (w - 0.24)], 0.09, 0x6d7478); K.beam([x + s * w, y, z - w], [x + s * (w - 0.24), y + 3, z + w - 0.24], 0.09, 0x6d7478); } } K.beam([x - 0.5, g + 12, z - 0.2], [x + 16.4, 11.4, z], 0.02, 0x1c1e20); for (const y of [11.6, 14]) K.box(x, g + y, z, 6.4, 0.16, 0.3, 0x6d7478, false); K.sol(x - 1.4, x + 1.4, g, g + 1.6, z - 1.4, z + 1.4); K.round(x, z, 0.8, g + 1.6, g + 14); }      // 송전탑
    const net = (x0, z0, x1, z1) => { const l = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)), n = Math.round(l / 2.6), y = 0.12; G.tex(K.MET); for (let i = 0; i <= n; i++) K.box(x0 + ((x1 - x0) * i) / n, -0.6, z0 + ((z1 - z0) * i) / n, 0.08, 2.9, 0.08, 0x7d8588, false); for (const q of [0.4, 0.95, 1.5, 2.1]) (q === 0.95 || q === 2.1 ? K.box : K.deco)((x0 + x1) / 2, y + q, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.05, 0.035, Math.abs(z1 - z0) + 0.05, 0x7d8588, false); K.sol(Math.min(x0, x1) - 0.04, Math.max(x0, x1) + 0.04, 0, y + 2.1, Math.min(z0, z1) - 0.04, Math.max(z0, z1) + 0.04); };
    net(-22.3, 21.7, -16.2, 21.7); net(-13.4, 21.7, -6.7, 21.7); net(-22.3, 21.7, -22.3, 27.2); net(-6.7, 21.7, -6.7, 26.0); net(-6.7, 28.6, -6.7, 31.3); net(-22.3, 31.3, -14, 31.3); net(-11.4, 31.3, -6.7, 31.3);
    K.sign('들어가지 마시오|2만 볼트', -10.0, 1.0, 21.64, 'n', 1.6, 0.7, 0xd8b23c, 0x1c1c1c, { st: 'warn', board: true }); K.loot(-14.8, 24.2, undefined, 2);

    /* 마당의 엄폐물: 쌓아 둔 새 관, 전선 감개, 부품 상자, 지게차 */
    const pipes = (x, z, ax, n) => { const g = K.g(x, z); G.tex(K.MET); for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { const o = (j - (n - i - 1) / 2) * 0.74, y = g + 0.38 + i * 0.64; K.tube(ax ? [[x - 2.6, y, z + o], [x + 2.6, y, z + o]] : [[x + o, y, z - 2.6], [x + o, y, z + 2.6]], 0.36, 7, i % 2 ? 0x9aa3a4 : 0x7f898b, false, 0, 0x16181a); } const w = n * 0.37; for (let i = 0; i < n; i++) { const e = w - i * 0.36; if (ax) K.sol(x - 2.6, x + 2.6, g + i * 0.64, g + 0.74 + i * 0.64, z - e, z + e); else K.sol(x - e, x + e, g + i * 0.64, g + 0.74 + i * 0.64, z - 2.6, z + 2.6); } };
    pipes(-15.8, 6.6, true, 3); pipes(9.6, -31.0, true, 2); pipes(-29.6, 20.8, false, 2); pipes(23.8, 3.4, false, 2);
    const reel = (x, z, R) => { const g = K.g(x, z), q = K.MET; G.tex(T.wood); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = i * 0.7854, b = a + 0.7854, y = g + R; K.face([x, y, z + s * 0.55], [x + Math.cos(a) * R, y + Math.sin(a) * R, z + s * 0.55], [x + Math.cos(b) * R, y + Math.sin(b) * R, z + s * 0.55], [x, y, z + s * 0.55], 0, 0, s, 0x8a6a42); K.face([x, y, z + s * 0.47], [x + Math.cos(a) * R, y + Math.sin(a) * R, z + s * 0.47], [x + Math.cos(b) * R, y + Math.sin(b) * R, z + s * 0.47], [x, y, z + s * 0.47], 0, 0, -s, 0x6a5232); } G.tex(q); K.tube([[x, g + R, z - 0.5], [x, g + R, z + 0.5]], R * 0.72, 9, 0x3a3c3e, false); K.sol(x - R * 0.8, x + R * 0.8, g, g + R * 1.9, z - 0.55, z + 0.55); };
    reel(-22.4, 0.4, 0.95); reel(-24.8, 6.9, 0.8); reel(3.4, 18.0, 0.9); reel(20.6, 17.6, 0.85);
    { const x = -14.6, z = 0.4; G.tex(K.MET); K.box(x, 0.25, z, 2.0, 0.75, 1.1, OCHRE); K.box(x - 0.55, 1.0, z, 0.85, 0.5, 1.05, OCHRE); for (const s of [-1, 1]) { K.box(x + 0.35, 1.0, z + s * 0.48, 0.07, 1.1, 0.07, DARKS, false); K.box(x - 0.8, 1.5, z + s * 0.48, 0.07, 0.6, 0.07, DARKS, false); K.box(x + 1.15, 0.1, z + s * 0.32, 0.12, 2.3, 0.1, DARKS, false); K.box(x + 1.75, 0.12, z + s * 0.32, 1.1, 0.06, 0.14, DARKS, false); for (const a of [-0.65, 0.65]) K.wheel(x + a, 0.28, z + s * 0.5, true, 0.28, 0.22, 0x222426, OCHRE); } K.box(x - 0.2, 2.1, z, 1.35, 0.07, 1.1, OCHRE, false); G.tex(T.wood); K.box(x + 1.75, 0.18, z, 1.0, 0.9, 1.1, 0x9a7a4c); }
    for (const q of [[5.4, 1.0, 1.3], [3.8, 13.0, 1.1], [-7.2, 9.2, 1.1], [23.4, 11.4, 1.2], [20.6, 20.8, 1.2], [-25.8, 21.0, 1.1], [12.6, -20.6, 1.2], [-11.0, 9.9, 1.0], [21.6, -23.4, 1.2]]) K.crate(q[0], q[1], q[2]);
    K.loot(14.4, -21.6);
    for (const q of [[-31.6, -1.2, 9.6, false], [-32.0, 11.2, 7.4, false], [-28.2, 29.4, 5, true]]) K.stone(q[0], q[1], q[2], q[3], 0x9a998f, 1.15);
    K.stone(20.0, 23.4, 6, false, 0x9a998f, 1.1); K.stone(4.4, -15.6, 5, true, 0x9a998f, 1.1); K.stone(-4.6, -13.6, 5.2, false, 0x9a998f, 1.1);
    /* 길 가장자리의 콘크리트 막이: 낮게 숨어 건널 수 있다 */
    for (const q of [[2.9, 21.6, 0], [2.6, 3.4, 0], [8.9, -4.2, 1], [-6.6, 13.2, 0], [-5.9, 23.8, 0], [15.6, -19.6, 1], [22.0, -10.6, 1]]) { const g = K.g(q[0], q[1]), a = q[2]; G.tex(T.concrete); K.box(q[0], g - 0.2, q[1], a ? 2.6 : 0.62, 0.5, a ? 0.62 : 2.6, 0xa9a79c); K.box(q[0], g + 0.3, q[1], a ? 2.6 : 0.3, 0.62, a ? 0.3 : 2.6, 0xb4b2a6); G.tex(K.MET); K.box(q[0], g + 0.55, q[1], a ? 2.0 : 0.32, 0.16, a ? 0.32 : 2.0, 0xd8b23c, false); }
    K.barrel(2.9, -28.0, TEAL); K.barrel(3.6, -28.3, OCHRE); K.barrel(-7.2, 21.0, TEAL); K.barrel(19.0, -1.0, 0x7c3f30); K.barrel(-7.4, -1.6, OCHRE);
    /* 침묵통: 우물에서 터진 증기를 재우는 콘크리트 통 */
    { const x = -13.0, z = -30.6, g = K.g(x, z); G.tex(T.concrete); for (const s of [-1, 1]) { K.cyl(x + s * 1.5, g - 1, z, 1.45, 1.45, 4.2, 12, 0x86857c); K.cyl(x + s * 1.5, g + 3.21, z, 1.15, 1.15, 0.02, 12, 0x1c1e1f); K.round(x + s * 1.5, z, 1.45, g - 1, g + 3.2); } G.steamVents.push([P.x + x, P.z + z]); K.loot(x + 4.0, z + 1.0); }
    K.ash(-6.9, 17.6, 1.3, 0.4); K.ash(6.6, 17.6, 1.6, 0.5); K.ash(18.8, -10.4, 1.2, 0.35); K.ash(-28.0, -20.0, 1.5, 0.5);
    K.car(-5.4, 6.6, 0.0); K.car(-5.6, 27.4, 3.1); K.car(15.4, -4.4, 1.57);
    K.plant('pine', 36.5, -14.5, 1.1); K.plant('pine', 34.8, 24.5, 1.2); K.plant('pine', -30.6, -24.0, 0.9); K.plant('dead', 22.8, 32.6, 1.0); K.plant('dead', -3.2, -32.6, 0.9); K.plant('hedge', -11.0, 11.4, 1); K.plant('hedge', -11.0, 17.0, 1); K.plant('reed', -28.8, 25.8, 1); K.plant('flower', 9.6, 36.8, 0.9);
    G.tex(prev);
  });
  G.on('groundmask', (g, M, k) => {
    const P = G.poiById.geo, q = (c, x0, x1, z0, z1) => { g.fillStyle = c; g.fillRect(M(P.x + x0), M(P.z + z0), (x1 - x0) * k, (z1 - z0) * k); };
    g.filter = 'blur(' + (0.9 * k).toFixed(1) + 'px)'; q('rgb(0,130,0)', -26, -6.8, 20.5, 32.5); q('rgb(0,120,0)', -12, 10, -28.5, -18);
    g.filter = 'none';
  });
  /* 지도: 냉각탑은 둥글게, 길을 건너는 관은 줄로 */
  G.on('chart', (g, M, k) => {
    const P = G.poiById.geo; g.save(); g.lineWidth = Math.max(1, 1.2 * k); g.strokeStyle = '#59646a'; g.fillStyle = '#aeb4b2';
    for (const c of [[15.6, 8.4], [12.2, 27.0]]) { g.beginPath(); g.arc(M(P.x + c[0]), M(P.z + c[1]), 7.2 * k, 0, 6.2832); g.fill(); g.stroke(); g.beginPath(); g.arc(M(P.x + c[0]), M(P.z + c[1]), 4.4 * k, 0, 6.2832); g.stroke(); }
    g.beginPath(); g.moveTo(M(P.x - 8), M(P.z - 5.6)); g.lineTo(M(P.x + 14.6), M(P.z - 5.6)); g.stroke(); g.restore();
  });
})();
