/* 잿빛 고리 · places13a — 벽돌 공장. 큰길이 북서에서 남동으로 비스듬히 지난다.
   길 북쪽: 불 지피던 긴 가마(칸마다 아치, 두 줄 굴을 걸어서 지난다)와 30 m 굴뚝, 싣는 단, 쉼터. 길 남쪽: 성형실, 말림 헛간 두 채, 벽돌 더미 골목, 사무소, 흙구덩이 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX;
  const RED = 0xcf8468, DARK = 0xa3664f, BUFF = 0xd6b083, SOOT = 0x2c2623, CLAY = 0xbe7a50, RUST = 0x7a5238, WHITE = 0xe9e4d6, NAVY = 0x23384a;

  /* 긴 가마: x -4~26, z -23~-12. 굴 두 줄(너비 4.1)이 가운데 벽을 사이에 두고 나란하다 */
  function kiln(K) {
    const B = K.BRK, x0 = -4, x1 = 26, z0 = -23, z1 = -12, H = 3.5, C = 2.95, W = 0.7, mz = -17.5, IN = 0xb98068;
    const cx = (i) => x0 + W + 5.72 * (i + 0.5), wick = (i) => ({ c: cx(i), w: 1.35, y1: 2.15 });
    G.tex(B);
    K.wall(true, z1 - W / 2, x0, x1, -0.4, H + 0.4, W, [{ c: cx(0), w: 1.35, y1: 2.55 }, { c: cx(2), w: 2.0, y1: 2.8 }, { c: cx(3), w: 1.35, y0: 1.5, y1: 2.55 }, { c: cx(4), w: 1.35, y1: 2.55 }], RED);
    K.wall(true, z0 + W / 2, x0, x1, -1.2, H + 1.2, W, [{ c: cx(1), w: 1.35, y1: 3.35 }, { c: cx(3), w: 1.35, y1: 3.35 }], RED);
    K.wall(false, x0 + W / 2, z0 + W, z1 - W, -0.4, H + 0.4, W, [{ c: -20.25, w: 2.3, y1: 2.95 }], RED);
    K.wall(false, x1 - W / 2, z0 + W, z1 - W, -1.0, H + 1.0, W, [{ c: -14.75, w: 2.3, y1: 3.55 }, { c: -20.4, w: 1.35, y1: 3.15 }], RED);
    for (const i of [0, 4]) K.arch(true, z1 - W / 2, cx(i), 1.35, 2.15, 0.5, W, RED);
    K.arch(true, z1 - W / 2, cx(2), 2.0, 2.4, 0.65, W, RED);
    for (const i of [1, 3]) K.arch(true, z0 + W / 2, cx(i), 1.35, 2.15, 0.5, W, RED);
    K.arch(false, x0 + W / 2, -20.25, 2.3, 2.55, 0.7, W, RED); K.arch(false, x1 - W / 2, -14.75, 2.3, 2.55, 0.7, W, RED);
    /* 버팀벽: 바깥벽을 받치는 비스듬한 벽돌 기둥(엄폐물) */
    for (const i of [1, 2, 3, 4]) { const x = x0 + W + 5.72 * i; K.span(x - 0.35, x + 0.35, -0.3, 1.9, z1, z1 + 0.75, DARK); K.span(x - 0.3, x + 0.3, 1.9, 2.7, z1, z1 + 0.4, DARK); }
    for (const i of [1, 2, 3, 4]) { const x = x0 + W + 5.72 * i; K.span(x - 0.35, x + 0.35, -1.2, 1.9, z0 - 0.75, z0, DARK); K.span(x - 0.3, x + 0.3, 1.9, 2.7, z0 - 0.4, z0, DARK); }
    G.tex(K.MET); for (const x of [x0 + 0.5, x0 + W + 5.72 * 1.5, x0 + W + 5.72 * 3.5 + 1.2, x1 - 0.5]) for (const s of [-1, 1]) K.deco(x, 0.2, s < 0 ? z0 - 0.02 : z1 + 0.02, 0.12, H - 0.4, 0.05, 0x3a3d3f);      // 벌어진 벽을 죄는 쇠띠
    for (const e of [[0, '첫째 칸'], [2, '셋째 칸'], [4, '다섯째 칸']]) K.sign(e[1], cx(e[0]), 2.82, z1 + 0.02, 's', e[0] === 4 ? 1.5 : 1.25, 0.4, WHITE, NAVY, { board: 0x3a2c22 });
    K.sign('넷째 칸 식는 중|손대지 말 것', cx(3) + 1.75, 0.95, z1 + 0.02, 's', 1.3, 0.62, 0xd8b23c, 0x1c1c1c, { st: 'warn', board: true });
    G.tex(B);
    /* 옅은 벽돌 줄과 돌갓: 긴 벽에 그늘과 줄눈을 만든다 */
    for (const s of [-1, 1]) { const f = s < 0 ? z0 : z1; G.tex(K.MET); K.span(x0 - 0.05, x1 + 0.05, 2.46, 2.68, f - 0.05, f + 0.05, 0xe0cfae, false); G.tex(T.concrete); K.span(x0 - 0.14, x1 + 0.14, H - 0.02, H + 0.1, f - 0.16, f + 0.16, 0xb5b0a2, false); }
    G.tex(K.MET); for (const x of [x0, x1]) K.span(x - 0.05, x + 0.05, 2.96, 3.14, z0, z1, 0xe0cfae, false); G.tex(B);
    /* 가운데 벽과 칸 사이의 좁은 목 */
    K.wall(true, mz, x0 + W, x1 - W, 0, C + 0.1, 1.4, [{ c: cx(0), w: 1.6, y1: 2.3 }, { c: cx(2), w: 1.6, y1: 2.3 }, { c: cx(4), w: 1.6, y1: 2.3 }], IN);
    for (const i of [0, 2, 4]) K.arch(true, mz, cx(i), 1.6, 2.3, 0.5, 1.4, IN);
    for (const s of [-1, 1]) {
      const a = s < 0 ? z0 + W : mz + 0.7, b = s < 0 ? mz - 0.7 : z1 - W, m = (a + b) / 2;
      for (let i = 1; i < 5; i++) { const x = x0 + W + 5.72 * i, off = i % 2 ? 0.25 : -0.25; K.wall(false, x, a, b, 0, C + 0.1, 0.6, [{ c: m + off, w: 1.9, y1: 2.4 }], IN); K.arch(false, x, m + off, 1.9, 2.4, 0.6, 0.6, IN); }
      G.tex(T.concrete); K.ceil((x0 + x1) / 2, C, m, x1 - x0 - 1, b - a, SOOT);
      G.tex(B);                                              // 둥근 천장: 벽 위쪽이 안으로 기운다
      K.face([x0 + W, 1.9, a], [x1 - W, 1.9, a], [x1 - W, C, a + 0.85], [x0 + W, C, a + 0.85], 0, -0.5, 1, 0x94604c); K.face([x0 + W, 1.9, b], [x1 - W, 1.9, b], [x1 - W, C, b - 0.85], [x0 + W, C, b - 0.85], 0, -0.5, -1, 0x94604c);
    }
    G.tex(T.dirt); K.span(x0 + W, x1 - W, -0.3, 0.05, z0 + W, z1 - W, 0x564a42, false);
    G.tex(T.concrete); K.span(x0 - 0.1, x1 + 0.1, C + 0.1, H, z0 - 0.1, z1 + 0.1, 0x6f5a4e);                    // 가마 위: 탄을 넣던 마루
    /* 칸마다 다 구운 것, 굽다 만 것 */
    const q = G.indoor(true);
    for (const e of [[2.6, -13.5, 1.5, 1.25, 1.0], [6.7, -13.4, 1.2, 1.7, 1.1], [7.0, -16.0, 1.0, 0.8, 0.9], [15.2, -15.9, 1.6, 1.35, 1.0], [18.4, -13.6, 1.4, 1.8, 1.0], [24.2, -13.6, 1.3, 1.0, 1.1], [-1.9, -21.6, 1.5, 1.5, 1.0], [4.0, -21.7, 1.8, 1.1, 0.9], [9.4, -19.0, 1.4, 1.7, 1.0], [12.6, -21.6, 1.7, 1.2, 0.9], [18.1, -19.0, 1.2, 1.0, 1.0], [23.8, -21.7, 1.4, 1.6, 0.9]]) K.bricks(e[0], e[1], e[2], e[3], e[4], RED, 0.05);
    for (const e of [[1.3, -20.9, 0.9], [10.9, -13.7, 0.8], [21.2, -20.6, 1.0]]) K.ash(e[0], e[1], e[2], 0.3, 0.05, 0x3a3634);
    G.indoor(q);
    { const q2 = G.indoor(true), x = cx(3) - 3.7, z = z1 - W - 0.42; G.tex(K.MET); K.box(x + 1.75, 0.05, z, 0.5, 1.0, 0.7, 0x3a3634);                                              // 넷째 칸: 아직 불씨가 남은 아궁이
      for (let i = 0; i < 3; i++) K.box(x + 1.75, 0.2 + i * 0.24, z - 0.36, 0.36, 0.1, 0.03, 0xff7a1e, false); for (const e of [[1.2, -0.7, 0.34], [1.75, -0.9, 0.42], [2.2, -0.75, 0.3]]) { K.cyl(x + e[0], 0.05, z + e[1], e[2], e[2] * 0.4, 0.16, 6, 0x2a2523, e[0]); K.cyl(x + e[0], 0.17, z + e[1], e[2] * 0.45, 0.02, 0.08, 5, 0xff6a18, e[0]); } G.indoor(q2); }
    K.loot(cx(0) + 1.1, -15.2, 0.05, 2); K.loot(cx(1) - 1.4, -14.6, 0.05); K.loot(cx(3) + 0.2, -15.6, 0.05, 2); K.loot(cx(3) - 0.2, -20.8, 0.05, 2); K.loot(cx(4) - 1.0, -19.4, 0.05);
    /* 가마 위: 헛지붕, 탄 구멍 두 줄, 탄 더미, 가장자리 턱 */
    G.tex(T.wood);
    for (const x of [3.4, 8.6, 13.8, 19]) for (const z of [-22.4, -12.6]) K.span(x - 0.12, x + 0.12, H, H + 2.5, z - 0.12, z + 0.12, 0x5e4a36);
    for (const z of [-22.4, -12.6]) K.span(3.2, 19.2, H + 2.4, H + 2.62, z - 0.1, z + 0.1, 0x5e4a36, false);
    K.gable(2.4, 20, -23.6, -11.4, H + 2.6, 1.9, true, RUST);
    G.tex(B);
    for (const e of [[-4, 0.6, -12.2, 0.8], [2.2, 7.4, -12.2, 0.5], [9.8, 16.8, -12.2, 0.8], [18.6, 23.4, -12.2, 0.5], [-1.4, 5.6, -22.8, 0.8], [8.2, 13.6, -22.8, 0.5], [15.6, 26, -22.8, 0.8]]) K.span(e[0], e[1], H, H + e[3], e[2] - 0.2, e[2] + 0.2, DARK);
    G.tex(K.MET); for (let i = 0; i < 9; i++) for (const z of [-14.8, -20.2]) if (!G.isQuest) K.cyl(-1.6 + i * 3.1, H, z, 0.24, 0.2, 0.12, 6, 0x2c2e2f);
    K.bricks(6.2, -16.4, 2.2, 1.0, 1.1, RED, H); K.bricks(15.6, -18.6, 1.2, 1.25, 2.4, RED, H); K.bricks(22.6, -15.2, 1.3, 0.9, 1.3, RED, H); K.bricks(-1.8, -19.4, 1.3, 1.2, 1.2, RED, H);
    K.ash(11, -19.6, 1.5, 0.7, H, 0x232325); K.ash(12.4, -20.7, 1.0, 0.45, H, 0x232325); K.sol(10.2, 11.8, H, H + 0.55, -20.4, -18.8);
    K.loot(9.6, -15.0, H, 2);
    K.foot(x0, x1, z0, z1);
    /* 오르는 길: 서쪽 벽돌 층계와 동쪽 흙길(밀차가 오르던 비탈) */
    G.tex(B); K.stair(-4.75, -12.6, 'n', 0, H, 1.3, DARK, { full: true, rail: false });
    K.span(-5.4, -4.1, -0.3, H, -18.0, -16.8, DARK);
    const n = 14; G.tex(B);
    for (let i = 0; i < n; i++) { const a = -4.6 - i * 0.86, t = 0.02 + ((H - 0.02) * (i + 1)) / n; K.span(26.1, 28.9, -1.6, t, a - 0.86, a, i % 2 ? 0x94604c : 0x8a5847); K.deck(26.1, 28.9, a - 0.86, a, t); }
    K.span(26.1, 28.9, -1.8, H, -18.8, -4.6 - n * 0.86, 0x8a5847); K.deck(26.1, 28.9, -18.8, -4.6 - n * 0.86, H);
    K.rail(28.8, -18.7, 28.8, -9.5, H - 1.7, 0x5a4a3a, 2.6, 3); K.foot(26.1, 28.9, -18.8, -4.6);
  }

  /* 굴뚝: 네모난 밑동(그을음 문으로 들어간다) 위에 여덟 모 기둥 */
  function chimney(K) {
    const x = -10.4, z = -18.2, B = K.BRK, h0 = 5;
    G.tex(B);
    K.wall(true, z + 2.0, x - 2.4, x + 2.4, -0.4, h0 + 0.4, 0.8, [{ c: x + 0.4, w: 1.25, y1: 2.4 }], RED); K.arch(true, z + 2.0, x + 0.4, 1.25, 2.0, 0.45, 0.8, RED);
    K.span(x - 2.4, x + 2.4, -0.4, h0, z - 2.4, z - 1.6, RED); K.span(x - 2.4, x - 1.6, -0.4, h0, z - 1.6, z + 1.6, RED); K.span(x + 1.6, x + 2.4, -0.4, h0, z - 1.6, z + 1.6, RED);
    K.slab(x - 2.4, x + 2.4, h0 - 0.9, h0, z - 2.4, z + 2.4, RED, 0x16130f);
    G.tex(T.concrete); K.span(x - 2.62, x + 2.62, h0 - 0.02, h0 + 0.28, z - 2.62, z + 2.62, 0x8d8a80, false); K.span(x - 1.6, x + 1.6, -0.2, 0.04, z - 1.6, z + 1.6, 0x2a2725, false);
    G.tex(B); K.cyl(x, h0 + 0.28, z, 2.25, 1.85, 0.8, 8, DARK, 0.3927);
    const y0 = h0 + 1.05, y1 = 29.2, R = (y) => 1.78 - ((y - y0) / (y1 - y0)) * 0.72, m = 5;
    for (let i = 0; i < m; i++) { const a = y0 + ((y1 - y0) * i) / m, b = y0 + ((y1 - y0) * (i + 1)) / m; G.tex(i === 2 ? T.plaster : B); K.cyl(x, a, z, R(a), R(b), b - a, 8, i === m - 1 ? 0x6e483c : i === 2 ? 0xe2dccb : K.shade(RED, 1 - i * 0.05), 0.3927); }
    G.tex(K.MET); for (let i = 0; i < 9; i++) { const y = 7.4 + i * 2.45; K.cyl(x, y, z, R(y) + 0.05, R(y) + 0.05, 0.13, 8, 0x3a3d3f, 0.3927); }
    G.tex(B); K.cyl(x, y1, z, 1.08, 1.42, 0.7, 8, DARK, 0.3927); K.cyl(x, y1 + 0.7, z, 1.42, 1.3, 0.35, 8, SOOT, 0.3927);
    K.beam([x, y1 + 0.8, z], [x, y1 + 2.7, z], 0.07, 0x4a4f52);
    K.round(x, z, 2.0, h0, 12); K.round(x, z, 1.6, 12, 20); K.round(x, z, 1.2, 20, 30.2);
    /* 오르다 끊긴 쇠사다리 */
    G.tex(K.MET); for (let i = 0; i < 26; i++) { const y = 6.2 + i * 0.42; K.deco(x + R(y) * 0.924 + 0.14, y, z, 0.05, 0.05, 0.5, 0x4a4f52); }
    for (const s of ['s', 'w', 'e', 'n']) { const y = 15.55, a = R(y) * 0.924 + 0.02; K.sign('재오름', x + (s === 'w' ? -a : s === 'e' ? a : 0), y, z + (s === 's' ? a : s === 'n' ? -a : 0), s, 1.08, 3.3, null, 0x2a2624, { st: 'tall', lean: 0.1, ppm: 90 }); }      // 흰 칠한 띠에 세로로 쓴 이름: 어느 쪽에서 와도 보인다
    K.loot(x + 0.5, z - 0.4, 0.04, 3); K.foot(x - 2.4, x + 2.4, z - 2.4, z + 2.4);
    /* 가마에서 굴뚝으로 연기가 지나던 낮은 굴(엄폐물) */
    G.tex(B); K.span(x + 2.4, -4, -0.3, 1.15, -18.9, -17.3, DARK); K.span(x + 2.6, -4.2, 1.15, 1.5, -18.6, -17.6, DARK);
    K.ash(x - 2.9, z + 3.1, 1.3, 0.6, undefined, 0x2e2c2c);
  }

  /* 말림 헛간: 벽 없이 기둥과 지붕뿐. 안에는 말리던 날벽돌 시렁이 줄줄이 섰다 */
  function shed(K, x0, x1, z0, z1, rows, seed) {
    const r = G.mulberry(seed), m = (x0 + x1) / 2, n = Math.round((z1 - z0) / 3.3), y = 2.75;
    for (let i = 0; i <= n; i++) {
      const z = z0 + 0.3 + ((z1 - z0 - 0.6) * i) / n; G.tex(T.wood);
      for (const x of [x0 + 0.3, x1 - 0.3]) K.span(x - 0.1, x + 0.1, K.g(x, z) - 0.2, y + 0.05, z - 0.1, z + 0.1, 0x6a523a);
      K.span(x0 + 0.2, x1 - 0.2, y - 0.12, y + 0.06, z - 0.07, z + 0.07, 0x5a4632, false);
      if (!G.isQuest) { K.beam([x0 + 0.3, y - 0.7, z], [x0 + 1.2, y - 0.05, z], 0.08, 0x5a4632); K.beam([x1 - 0.3, y - 0.7, z], [x1 - 1.2, y - 0.05, z], 0.08, 0x5a4632); }
      if (i < n && (i % 2 === 0) === (seed % 2 === 0)) { const s = r() < 0.5 ? x0 + 0.3 : x1 - 0.3; K.span(s - 0.05, s + 0.05, 0.15, 1.15, z + 0.12, z + (z1 - z0 - 0.6) / n - 0.12, 0x7d6448); }      // 바람막이 널
    }
    K.gable(x0 - 0.5, x1 + 0.5, z0 - 0.4, z1 + 0.4, y, 1.25, false, seed % 2 ? 0x6e5a4a : 0x59646a);
    for (const x of rows) {
      let z = z0 + 0.9 + r() * 0.5;
      while (z < z1 - 2.4) {
        const l = 2.2 + r() * 1.3, h = 1.05 + r() * 0.75, c = K.shade(0xb07a54, 0.86 + r() * 0.24), e = Math.min(z + l, z1 - 0.8);
        G.tex(K.BRK); K.span(x - 0.34, x + 0.34, 0.16, h, z, e, c);
        G.tex(T.wood); K.span(x - 0.4, x + 0.4, 0, 0.16, z - 0.06, e + 0.06, 0x6a523a, false); K.span(x - 0.42, x + 0.42, h, h + 0.07, z - 0.08, e + 0.08, 0x8a7250, false);
        if (h < 1.5 && r() < 0.5) { G.tex(K.BRK); K.span(x - 0.3, x + 0.3, h + 0.07, h + 0.28, z + 0.2, z + 0.2 + (e - z) * 0.5, c, false); }
        z = e + 1.25 + r() * 0.4;
      }
    }
    K.foot(x0, x1, z0, z1);
  }

  /* 흙구덩이: 비탈을 계단처럼 파 들어간 자리. 붉은 진흙 턱이 세 단 */
  function clayPit(K) {
    const r = G.mulberry(77), put = (x0, x1, z0, z1, y, c) => { G.tex(T.dirt); const e = K.shade(c || CLAY, 0.88 + r() * 0.2); K.span(x0, x1, -1.4, y, z0, z1, e); K.span(x0 - 0.05, x1 + 0.05, y * 0.52, y * 0.66, z0 - 0.05, z1 + 0.05, K.shade(e, 1.3), false); if (y > 1.3) K.span(x0 - 0.04, x1 + 0.04, y * 0.24, y * 0.32, z0 - 0.04, z1 + 0.04, K.shade(e, 0.7), false); G.tex(T.grass); if (y > 2) K.span(x0 - 0.08, x1 + 0.08, y, y + 0.08, z0 + 0.5, z1 + 0.1, 0x7d8a4a, false); };      // 흙 켜가 드러난 턱
    for (const q of [[-21, -14.6, 35.2, 41, 3.1], [-14.6, -8.8, 36.4, 41.5, 2.7], [-8.8, -3.2, 35.6, 41, 3.0], [-3.2, 1.8, 36.6, 41, 2.5]]) put(q[0], q[1], q[2], q[3], q[4], 0xa8694a);
    for (const q of [[-20.4, -16.4, 33.0, 35.2, 1.7], [-16.4, -11.0, 34.0, 36.4, 1.45], [-11.0, -6.0, 33.2, 35.9, 1.75], [-6.0, 0.6, 34.4, 36.6, 1.5], [-23.0, -20.4, 30.4, 37, 1.9], [1.8, 4.2, 32.0, 38, 1.75]]) put(q[0], q[1], q[2], q[3], q[4]);
    for (const q of [[-18.6, -14.4, 31.6, 34.0, 0.7], [-10.2, -7.0, 31.8, 33.2, 0.8], [-3.4, 1.8, 32.8, 34.4, 0.75]]) put(q[0], q[1], q[2], q[3], q[4], 0xcc8a5c);
    G.tex(T.roof); K.cyl(-12.4, K.g(-12.4, 30.8) - 0.02, 30.8, 1.9, 1.9, 0.05, 9, 0x6a4632);                                                        // 고인 흙탕물
    K.loot(-15.4, 34.9, 1.45); K.loot(-2.6, 31.6);
    /* 두레박 굴착기: 녹슨 몸통, 꺾인 팔, 흙에 박힌 바가지 */
    const x = -19.2, z = 27.6, g = K.g(x, z), Y = 0xb8892e, D = 0x3a3d3f; G.tex(K.MET);
    for (const s of [-1, 1]) { K.box(x, g - 0.05, z + s * 0.95, 3.0, 0.75, 0.5, 0x2c2e30); K.box(x, g + 0.1, z + s * 1.21, 2.5, 0.4, 0.04, 0x55595a, false); }
    K.box(x, g + 0.7, z, 1.6, 0.25, 1.5, D, false); K.box(x - 0.35, g + 0.95, z, 2.5, 0.95, 2.1, Y); K.box(x + 0.35, g + 1.9, z + 0.45, 1.25, 1.05, 1.1, Y); K.box(x + 0.4, g + 2.1, z + 0.45, 1.2, 0.6, 1.14, 0x1c2226, false); K.box(x + 0.35, g + 2.95, z + 0.45, 1.35, 0.08, 1.2, 0x86827a, false); K.box(x - 1.1, g + 1.9, z, 0.8, 0.35, 1.9, D, false); K.box(x - 1.72, g + 1.0, z, 0.5, 0.8, 2.2, D); for (let i = 0; i < 4; i++) K.deco(x - 1.985, g + 1.12 + i * 0.16, z, 0.03, 0.07, 1.4, 0x8d9294); K.deco(x - 1.0, g + 2.25, z - 0.6, 0.12, 0.6, 0.12, 0x2a2c2e); K.box(x + 0.94, g + 1.2, z - 0.55, 0.1, 0.5, 0.6, D, false);
    K.beam([x + 0.7, g + 1.3, z - 0.45], [x + 2.9, g + 3.7, z + 1.6], 0.34, Y, 0.42); K.beam([x + 2.9, g + 3.7, z + 1.6], [x + 3.9, g + 1.0, z + 3.4], 0.26, Y, 0.34); K.beam([x + 1.1, g + 1.5, z - 0.1], [x + 2.4, g + 3.0, z + 1.2], 0.12, 0xb8b8b0); K.box(x + 3.9, g + 0.1, z + 3.6, 0.95, 0.85, 0.8, D);
    /* 궤도: 구덩이에서 헛간 사이를 지나 성형실로. 흙 싣는 밀차 둘 */
    const rx = -5.25, R0 = 5.4, R1 = 31.4; G.tex(K.MET);
    for (const s of [-1, 1]) K.span(rx + s * 0.38 - 0.035, rx + s * 0.38 + 0.035, 0.04, 0.14, R0, R1, 0x6a4a38, false);
    G.tex(T.wood); for (let i = 0; i < 26; i++) K.deco(rx, -0.02, R0 + i + 0.1, 1.24, 0.07, 0.2, 0x54412f);
    const cart = (z, full, c) => { G.tex(K.MET); K.box(rx, 0.3, z, 0.9, 0.12, 1.5, D, false); K.box(rx, 0.42, z, 1.08, 0.78, 1.5, c); for (const a of [-0.5, 0.5]) for (const s of [-1, 1]) K.wheel(rx + s * 0.4, 0.27, z + a, false, 0.18, 0.09, 0x2c2e30); if (full) { G.tex(T.dirt); K.cyl(rx, 1.18, z, 0.6, 0.2, 0.3, 6, CLAY); } };
    cart(27.0, true, 0x55666a); cart(12.4, false, 0x7a4a34); K.box(rx, 0, R0 - 0.2, 1.2, 0.8, 0.25, 0x5a4632);
  }

  /* 비 맞지 말라고 덮어 둔 천막 천: 더미 윗면과 옆으로 늘어진 자락, 눌러 둔 벽돌 */
  function cover(K, x, z, w, h, d, c) {
    const y = K.g(x, z) + h + 0.15, a = w / 2 + 0.05, b = d / 2 + 0.05, ax = w > d, p = G.tex(T.cloth === undefined ? T.plaster : T.cloth); K.box(x, y - 0.03, z, a * 2, 0.05, b * 2, c, false);
    for (const s of [-1, 1]) { const f = 0.55 + K.r() * 0.4, e = 0.4 + K.r() * 0.5; if (ax) K.face([x - a, y, z + s * b], [x + a, y, z + s * b], [x + a, y - f, z + s * (b + 0.12)], [x - a, y - e, z + s * (b + 0.12)], 0, 0.2, s, K.shade(c, 0.85)); else K.face([x + s * a, y, z - b], [x + s * a, y, z + b], [x + s * (a + 0.12), y - f, z + b], [x + s * (a + 0.12), y - e, z - b], s, 0.2, 0, K.shade(c, 0.85)); }
    for (const s of [-1, 1]) { const f = 0.22 + K.r() * 0.2; if (ax) K.face([x + s * a, y, z - b], [x + s * a, y, z + b], [x + s * (a + 0.06), y - f, z + b + 0.05], [x + s * (a + 0.06), y - f, z - b - 0.05], s, 0.2, 0, K.shade(c, 0.75)); else K.face([x - a, y, z + s * b], [x + a, y, z + s * b], [x + a + 0.05, y - f, z + s * (b + 0.06)], [x - a - 0.05, y - f, z + s * (b + 0.06)], 0, 0.2, s, K.shade(c, 0.75)); }
    G.tex(K.BRK); for (const s of [-1, 1]) K.deco(x + (ax ? s * a * 0.7 : s * 0.2), y + 0.02, z + (ax ? s * 0.2 : s * b * 0.7), 0.24, 0.1, 0.13, RED); G.tex(p);
  }

  G.place(function () {
    const P = G.poiById.brick, K = G.kit13(P), prev = G.tex(T.plaster), r = K.r, B = K.BRK;
    kiln(K); chimney(K);
    K.pave(-3.6, 25.4, -11.6, -0.8); K.pave(5.8, 17.4, 14.6, 16.8);

    /* 길 남쪽의 건물 셋과 헛간 둘 */
    const hall = K.bld({ x: -21.2, z: 13.6, w: 9.4, d: 12.6, n: 1, h: 4.6, wall: RED, base: RED, trim: 0xcfc6b2, tex: B, floor: 0x77706a, roof: 'gable', roofC: 0x4f5a60, use: 'work', loot: 4, doors: [{ s: 'e', c: -2.6, w: 2.4, h: 2.8 }, { s: 'n', c: 1.4 }, { s: 's', c: -1.5 }], win: { w: 1.7, h: 1.7, sill: 1.2, gap: 3.1 }, chimney: false });
    K.sign('성 형 실', hall.x1, 3.15, 11.0, 'e', 2.6, 0.62, NAVY, WHITE, { board: true, st: 'edge' });
    const off = K.bld({ x: 11.8, z: 20.6, w: 10.2, d: 8, n: 2, h: 3.1, wall: 0xcdbb98, base: RED, trim: 0x6a4436, tex: B, roof: 'flat', roofC: 0x5c5f5e, use: ['office', 'office'], split: true, stair: 'sw', doors: [{ s: 'n', c: -2.4 }, { s: 'e', c: 1.0 }], win: { w: 1.5, h: 1.3, sill: 0.95, gap: 2.6 } });
    K.sign('재오름 벽돌|흙으로 짓는 집', off.x + 1.3, off.y + 3.02, off.z0 - 0.02, 'n', 3.9, 0.84, NAVY, WHITE, { board: 0x2c3a44, st: 'edge' });
    K.sign('오늘의 불 세기|1호 940도  2호 꺼짐', off.x1 + 0.01, off.y + 1.15, off.z - 1.6, 'e', 1.5, 0.9, 0x274036, WHITE, { board: 0x7d6448 });
    K.loot(off.x + 2.6, off.z - 1.4, off.top, 2); K.bricks(off.x + 0.4, off.z - 2.4, 2.2, 0.8, 1.0, RED, off.top); K.bricks(off.x + 3.6, off.z + 1.6, 1.0, 1.1, 1.8, RED, off.top);
    const hut = K.bld({ x: 24.4, z: 2.8, w: 6, d: 4.8, n: 1, h: 2.8, wall: 0xb9b19c, base: 0x7f8a86, trim: 0x5a4632, roof: 'shed', roofC: RUST, use: 'home', doors: [{ s: 'w', c: 0.4 }, { s: 's', c: -1.2 }], win: { w: 1.3, h: 1.1, sill: 1.0, gap: 2.6 } });
    K.sign('쉼 터', hut.x0, 2.42, 3.2, 'w', 1.3, 0.42, 0x7a4a34, WHITE, { board: true });
    shed(K, -14.4, -7.8, 4.8, 24.4, [-13.0, -11.1, -9.2], 12); shed(K, -2.9, 3.9, 10.6, 27.0, [-1.4, 0.5, 2.4], 15);
    K.sign('1호 말림막', -14.4 + 3.3, 2.32, 4.33, 'n', 1.7, 0.42, 0xb9a988, 0x3a2c22, { board: 0x6a523a }); K.sign('2호 말림막', 0.5, 2.32, 10.13, 'n', 1.7, 0.42, 0xb9a988, 0x3a2c22, { board: 0x6a523a });
    K.loot(-12.05, 9.4); K.loot(-0.45, 14.4); K.loot(1.45, 23.6);
    clayPit(K);

    /* 벽돌 더미 골목: 길 서쪽 가장자리. 사람 키보다 높은 것과 낮은 것이 엇갈린다 */
    for (const q of [[-28.6, -6.6, 1.1, 2.0, 2.6], [-25.6, -7.4, 2.6, 1.25, 1.1], [-22.4, -5.6, 1.1, 2.1, 2.4], [-26.2, -4.4, 2.2, 2.1, 1.1], [-19.6, -4.8, 1.1, 1.2, 2.6], [-29.4, -2.4, 2.4, 1.3, 1.1], [-24.3, -1.9, 1.1, 1.9, 2.6], [-21.6, -1.6, 2.4, 1.1, 1.1], [-27.2, 0.8, 1.1, 2.1, 2.4], [-30.2, 2.6, 2.2, 1.2, 1.1], [-24.0, 2.3, 2.6, 1.3, 1.1], [-20.2, 1.6, 1.1, 2.0, 2.4], [-28.0, 4.4, 2.4, 1.9, 1.1], [-17.4, -1.4, 2.2, 1.9, 1.1], [-17.0, 1.8, 1.1, 1.1, 2.2]]) { const a = r(); K.bricks(q[0], q[1], q[2], q[3], q[4], a < 0.2 ? 0x5e4038 : a < 0.42 ? BUFF : RED); if (q[3] > 1.85 && a > 0.55) cover(K, q[0], q[1], q[2], q[3] + 0.12, q[4], a > 0.78 ? 0x3f6470 : 0xb7ab8e); }
    K.loot(-25.9, -2.9, undefined, 2); K.loot(-22.4, 0.6);
    K.post('손대지 마시오|갓 구운 벽돌', -15.6, -4.4, 'n', 1.9, 0.75, 1.35, 0xd8b23c, 0x1c1c1c, { st: 'warn' });

    /* 싣는 단: 가마 앞에서 길까지. 짐차가 뒤를 대는 높이 */
    G.tex(T.concrete); K.plat(15.6, -5.2, 13.6, 4.2, 1.05, 0x8d8a80); K.foot(8.8, 22.4, -7.3, -3.1);
    K.steps(7.1, -5.6, 'e', 0, 1.05, 1.8, 0x857f74); K.steps(19.6, -8.75, 's', 0, 1.05, 1.6, 0x857f74);
    G.tex(K.MET); for (const x of [10, 14, 18, 21.6]) K.box(x, 0.72, -3.06, 0.9, 0.22, 0.1, 0x1f2122, false);
    for (const q of [[11.0, -6.0, 1.3, 1.15, 1.1], [12.9, -4.1, 1.2, 1.3, 1.1], [16.2, -6.2, 2.0, 0.85, 1.1], [20.9, -4.4, 1.3, 1.3, 1.2]]) K.bricks(q[0], q[1], q[2], q[3], q[4], RED, 1.05);
    G.tex(T.wood); for (const x of [14.4, 22.0]) for (const z of [-7.0, -3.4]) K.span(x - 0.1, x + 0.1, 1.05, 4.1, z - 0.1, z + 0.1, 0x5a4632);
    K.gable(13.8, 22.6, -7.7, -2.6, 4.1, 0.9, true, 0x59646a, undefined, undefined, true);
    K.sign('싣는 곳', 18.2, 3.55, -2.58, 's', 2.0, 0.5, 0xd8b23c, 0x1c1c1c, { board: true });
    K.loot(18.6, -5.4);
    /* 뒤를 댄 채 버려진 짐차 */
    { const x = 14.4, z = -1.4, D = 0x2a2e30, C = 0x3f6470; G.tex(K.MET);
      K.box(x - 1.0, 0.75, z, 4.6, 0.18, 2.1, 0x54412f); K.box(x + 2.35, 0.55, z, 1.7, 0.75, 2.0, C); K.box(x + 2.2, 1.3, z, 1.35, 0.95, 1.9, C); K.box(x + 2.3, 1.45, z, 1.3, 0.55, 1.94, 0x1c2226, false); K.box(x + 2.2, 2.25, z, 1.45, 0.07, 1.96, 0x86827a, false);
      G.tex(T.wood); for (const s of [-1, 1]) K.box(x - 1.0, 0.93, z + s * 1.0, 4.6, 0.55, 0.07, 0x7d6448); K.box(x + 1.28, 0.93, z, 0.07, 1.0, 2.0, 0x7d6448);
      for (const a of [-2.4, -1.4, 2.4]) for (const s of [-1, 1]) K.wheel(x + a, 0.42, z + s * 0.92, true, 0.42, 0.28, 0x222426, 0x7d8385);
      K.box(x - 0.8, 0.4, z, 3.6, 0.35, 0.8, D); K.bricks(x - 2.0, z, 1.6, 0.85, 1.4, RED, 0.93, true); G.tex(K.MET); K.box(x + 3.22, 0.75, z, 0.03, 0.18, 1.6, 0xd8d6c8, false); }

    /* 마당의 엄폐물과 살림: 깨진 벽돌, 외바퀴 수레, 통, 물통 */
    for (const q of [[3.4, -7.6, 1.2, 1.2, 2.4], [6.0, -9.3, 2.4, 1.9, 1.1], [0.2, -8.2, 1.1, 2.0, 1.4], [-6.6, -9.4, 2.2, 1.1, 1.1], [4.4, -2.0, 2.4, 1.05, 1.1], [23.6, -8.8, 1.2, 1.2, 1.4]]) K.bricks(q[0], q[1], q[2], q[3], q[4], RED);
    K.loot(1.9, -9.6); K.loot(-7.0, -13.4);
    const pile = (x, z, R) => { G.tex(B); const g = K.g(x, z); for (let i = 0; i < 11; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R; (i < 5 ? K.box : K.deco)(x + Math.cos(a) * d, g - 0.05, z + Math.sin(a) * d, 0.3 + r() * 0.5, 0.14 + (1 - d / R) * 0.5 * r() + 0.08, 0.25 + r() * 0.5, K.shade(RED, 0.75 + r() * 0.4), false); } };
    pile(-13.6, -13.2, 1.5); pile(2.6, -25.2, 1.8); pile(21.4, -10.2, 1.2); pile(6.6, 25.6, 1.4); pile(-16.6, 22.2, 1.3);
    G.tex(B); K.wall(true, -27.4, -6, 4.6, -1.4, 2.9, 0.4, [{ c: -3.0, w: 1.6, y1: 9 }, { c: 2.0, w: 2.2, y0: 2.0, y1: 9 }], DARK);                    // 북쪽의 무너진 담
    /* 가마 뒤의 탄 곳간: 벽 세 면과 양철 지붕, 무너져 내린 석탄 */
    { const g = K.g(12, -28); G.tex(B); K.span(6.4, 17.6, g - 1.2, g + 2.3, -31.6, -31.2, DARK); for (const x of [6.4, 12.0, 17.2]) K.span(x, x + 0.4, g - 1.2, g + 2.3, -31.2, -27.4, DARK);
      G.tex(T.ribbed); K.slab(6.0, 13.2, g + 2.3, g + 2.4, -31.9, -27.0, 0x6e5a4a); G.tex(T.wood); K.span(6.5, 6.7, g - 0.6, g + 2.3, -27.3, -27.1, 0x5a4632);
      K.ash(9.6, -29.6, 2.0, 1.25, g - 0.5, 0x232325); K.ash(14.6, -29.4, 1.9, 1.0, g - 0.4, 0x232325); K.sol(8.6, 10.6, g - 0.4, g + 0.6, -30.6, -28.6); K.sol(13.6, 15.6, g - 0.4, g + 0.45, -30.4, -28.4);
      K.loot(8.0, -28.0); K.loot(16.4, -28.2); K.foot(6.4, 17.6, -31.6, -27.4); }
    K.barrel(-6.0, -13.6, 0x3f6470); K.barrel(-6.5, -14.2, 0x7a4a34); K.barrel(20.9, 0.9, 0x55666a); K.barrel(5.9, 17.4, 0x7a4a34);
    { const x = 0.6, z = -4.6; G.tex(K.MET); K.box(x, 0.38, z, 1.0, 0.4, 0.7, 0x55666a, false); K.wheel(x + 0.72, 0.24, z, true, 0.24, 0.1, 0x222426); for (const s of [-1, 1]) { K.beam([x - 0.4, 0.42, z + s * 0.28], [x - 1.35, 0.72, z + s * 0.3], 0.05, 0x6a523a); K.box(x - 0.45, 0, z + s * 0.26, 0.05, 0.4, 0.05, 0x3a3d3f, false); } G.tex(B); K.box(x, 0.76, z, 0.7, 0.2, 0.5, RED, false); }      // 외바퀴 수레
    G.tex(T.concrete); K.box(6.2, 0, 13.4, 1.6, 0.75, 0.9, 0x8d8a80); K.box(6.2, 0.7, 13.4, 1.3, 0.02, 0.6, 0x4a6a70, false); G.tex(K.MET); K.box(6.2, 0.75, 13.75, 0.06, 0.7, 0.06, 0x7d8385, false);                    // 씻는 곳
    /* 길가의 문기둥과 담, 전봇대 */
    G.tex(B);
    for (const q of [[25.6, 19.6], [28.0, 11.6]]) { const g = K.g(q[0], q[1]); K.box(q[0], g - 0.4, q[1], 0.8, 3.0, 0.8, RED); G.tex(T.concrete); K.box(q[0], g + 2.6, q[1], 1.0, 0.16, 1.0, 0x8d8a80, false); G.tex(B); }
    K.sign('재오름 벽돌 공장', 28.41, K.g(28, 11.6) + 0.5, 11.6, 'e', 0.7, 2.0, 0x3a2c22, WHITE, { st: 'tall', ppm: 90 });
    K.span(28.4, 31.4, K.g(30, 9.6) - 0.6, K.g(30, 9.6) + 1.3, 9.4, 9.8, RED); K.span(19.8, 25.2, K.g(22, 21.6) - 0.6, K.g(22, 21.6) + 1.25, 21.4, 21.8, RED);
    K.span(20.2, 20.6, K.g(20.4, 24) - 0.6, K.g(20.4, 24) + 1.7, 21.8, 26.4, DARK);
    K.crate(20.0, 17.6, 1.05, true); K.crate(5.4, 24.4, 1.1); K.crate(-15.6, 6.4, 1.0);
    K.ash(26.6, -1.4, 1.4, 0.4); K.ash(-16.0, 10.0, 1.1, 0.35); K.ash(17.6, 25.6, 1.3, 0.4);
    K.car(24.8, 15.6, 2.0); K.car(-1.2, -4.6, 0.6); K.car(-14.6, -8.0 + 10.4, 0.1);
    K.plant('broad', 21.6, 28.0, 1.1); K.plant('pine', -31.6, 10.2, 1.1); K.plant('pine', 30.2, -24.2, 1.0); K.plant('dead', -16.2, -23.4, 0.9); K.plant('hedge', 18.6, 25.0, 1); K.plant('reed', -14.8, 29.6, 1); K.plant('reed', -10.6, 32.0, 0.9); K.plant('flower', 7.6, 15.6, 0.8);
    G.tex(prev);
  });
  /* 마당 바닥: 가마 앞과 싣는 단 둘레의 다진 포장, 구덩이의 붉은 흙 */
  G.on('groundmask', (g, M, k) => {
    const P = G.poiById.brick, q = (c, x0, x1, z0, z1) => { g.fillStyle = c; g.fillRect(M(P.x + x0), M(P.z + z0), (x1 - x0) * k, (z1 - z0) * k); };
    g.filter = 'blur(' + (1.1 * k).toFixed(1) + 'px)';
    q('rgb(150,0,0)', -22, 4, 26, 37); q('rgb(0,90,0)', -15.5, 5, 4, 27);
    g.filter = 'none';
  });
})();
