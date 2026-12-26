/* 잿빛 고리 · places11b — 컨테이너 야적장: 문형 크레인 아래 컨테이너 미로. 큰길이 가운데를 비스듬히 지난다.
   길 북서쪽은 크레인이 다니는 큰 더미(널빤지 다리로 이어진 위층 길), 남쪽은 사무실을 얹은 작은 더미, 동쪽은 정비소, 북동쪽은 트럭 대기장.
   좌표는 한가운데에서 잰 값(x 동쪽, z 남쪽) */
(function () {
  'use strict';
  const G = window.G, T = G.TEX;
  const TEAL = 0x2f6a78, OCHRE = 0xb8862e, BRICK = 0x9c4a30, SLATE = 0x46545e, CREAM = 0xc4bda8, BLUE = 0x2d4c70, IRON = 0x3a4045, CRANE = 0xc98a24, AMBER = '#e2b53c';
  const NAMES = ['오름물류', '남녘해운', '바람상선', '재빛통운'];

  G.on('groundmask', (g, P, k) => {
    const A = G.poiById.yard; if (!A) return;
    const R = (x0, x1, z0, z1, c) => G.pave11(g, P, k, A.x + x0, A.x + x1, A.z + z0, A.z + z1, c);
    R(-27, 27, -36, 34, 'rgb(0,0,205)'); R(-37, -27, -22, 22, 'rgb(0,0,205)'); R(27, 38, -22, 20, 'rgb(0,0,205)');
  });
  G.on('chart', (g, M, k) => {
    const A = G.poiById.yard; if (!A) return;
    g.fillStyle = 'rgba(150,152,150,0.6)'; g.fillRect(M(A.x - 34), M(A.z - 34), 68 * k, 66 * k); G.feet11(g, M, k, A, 42, 44);
    g.strokeStyle = 'rgba(201,138,36,0.95)'; g.lineWidth = Math.max(1, 1.2 * k); for (const x of [-15.6, -12.4]) { g.beginPath(); g.moveTo(M(A.x + x), M(A.z - 40)); g.lineTo(M(A.x + x), M(A.z + 9)); g.stroke(); }
  });

  G.place(function () {
    const P = G.poiById.yard; if (!P) return;
    const K = G.kit11(P), prev = G.tex(T.sheet11), COL = [TEAL, OCHRE, BRICK, SLATE, CREAM, BLUE]; let ci = 0;
    /* 컨테이너 더미: n단. top 색 목록이 없으면 차례로 */
    const stack = (x, z, dir, n, o) => { const g = Math.min(K.gy(x - 2, z), K.gy(x + 2, z), K.gy(x, z - 2), K.gy(x, z + 2)); for (let i = 0; i < n; i++) { const c = COL[(ci = (ci * 5 + 3 + i) % 6)], q = Object.assign({ y: g }, i ? {} : o); if (!q.name && (ci + i) % 3 === 0) { q.name = NAMES[(ci + i) % 4]; q.ink = c === CREAM || c === OCHRE ? '#3a3a36' : '#e8e2d2'; } K.cont(x, z, dir, i, c, q); } return g + n * 2.6; };
    /* 널빤지 다리: 두 끝 사이에 널 세 장. 봇은 밑으로 지나간다 */
    const plank = (x0, z0, x1, z1, y0, y1) => {
      const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = ax ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.4)), p = G.tex(T.wood);
      if (n === 1) { K.slab((x0 + x1) / 2, (y0 + y1) / 2 + 0.07, (z0 + z1) / 2, ax ? l : 0.95, ax ? 0.95 : l, 0.09, 0x9a7a52, 0x6e553a); for (const s of [-0.3, 0.3]) K.v((x0 + x1) / 2 + (ax ? 0 : s), (y0 + y1) / 2 + 0.075, (z0 + z1) / 2 + (ax ? s : 0), ax ? l : 0.03, 0.01, ax ? 0.03 : l, 0x5a4632); }
      else for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; K.slab(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 0.07, z0 + (z1 - z0) * t, ax ? l / n + 0.06 : 0.95, ax ? 0.95 : l / n + 0.06, 0.09, i % 2 ? 0x9a7a52 : 0x8f7049, 0x6e553a); }
      G.tex(p);
    };

    /* ── 바닥 칠 ── */
    const L0 = [-32.54, -30.1, -24.84, -22.4, -17.14, -14.7]; L0.forEach((z, i) => { if (i % 2 === 0) { K.paint('yellow', -13, z - 1.5, 40, 0.14); K.paint('가' + (i / 2 + 1), 10.8, z + 1.2, 2.4, 1.6, -Math.PI / 2, { fg: AMBER }); } });
    for (const z of [-36.5, -5.5]) { G.tex(T.sheet11); K.v(-12, 0, z, 46, 0.07, 0.24, 0x5b6164); }
    K.paint('hazard', -19, -4.2, 3.4, 0.6); K.paint('hazard', -9, -4.2, 3.4, 0.6); [[-24, 9, 6], [12, 4, 7], [22, -26, 7], [-9, 26, 6], [24, 21, 6]].forEach((q, i) => K.paint('crack', q[0], q[1], q[2], q[2], i)); [[-30, -14, 4], [28, 13, 4], [16, -20, 4], [7, 21, 4]].forEach((q, i) => K.paint('oil', q[0], q[1], q[2], q[2], i));
    K.paint('천천히', -26.6, 17.6, 4.4, 1.9, 0.78); K.paint('arrow', 12, -7.4, 1.2, 2.6, Math.PI / 2 - 0.42); K.paint('arrow', 16, -9.6, 1.2, 2.6, -Math.PI / 2 - 0.42);

    /* ── 북서쪽 큰 더미 ── 줄 일곱, 칸 여섯. 줄 사이 골목은 2.8 m */
    const A = -28.88, B = -22.8, C = -14, D = -7.92, E = 1, F = 7.08;
    stack(A, -32.54, 'w', 2); const B1 = stack(B, -32.54, 'e', 3); stack(C, -32.54, 'e', 1, { open: 'fb' }); stack(E, -32.54, 'w', 3); stack(F, -32.54, 'e', 2);
    stack(A, -30.1, 'e', 1); stack(B, -30.1, 'e', 3); stack(C, -30.1, 'w', 1); stack(D, -30.1, 'e', 1); stack(E, -30.1, 'e', 1, { open: 'f', shut: -1 });
    stack(A, -24.84, 'w', 2); stack(B, -24.84, 'e', 1); const C3 = stack(C, -24.84, 'w', 3); const D3 = stack(D, -24.84, 'e', 2); stack(E, -24.84, 'w', 1); const F3 = stack(F, -24.84, 'e', 2);
    stack(B, -22.4, 'e', 2); stack(C, -22.4, 'w', 3); stack(D, -22.4, 'e', 2); stack(F, -22.4, 'e', 1, { open: 'f' });
    stack(A, -17.14, 'e', 1); stack(B, -17.14, 'e', 1, { open: 'fb' }); const D5 = stack(D, -17.14, 'e', 2); const E5 = stack(E, -17.14, 'w', 2);
    stack(A, -14.7, 'w', 2); stack(C, -14.7, 'w', 1); stack(D, -14.7, 'e', 2); const E6 = stack(E, -14.7, 'w', 1);
    stack(B + 0.4, -9.4, 'w', 1); stack(C + 0.6, -9.9, 'e', 2); const F6 = stack(F, -14.7, 'e', 1);
    /* 위층 길: 받침 → F6(1단) → E6 → 궤짝 → E5(2단) → 널다리 → D5 → 널다리 → D4 → D3 → 궤짝 → C3(3단) */
    K.pallet(F + 3.75, -14.7, 7); K.crates(E - 1.6, -14.4, [[0, 0, 1.15, 0, 0.95]], E6); plank(E - 3.0, -17.2, D + 3.0, -17.2, E5, D5); plank(D + 1.2, -18.4, D + 1.2, -21.2, D5, D3); K.crates(D - 2.2, -24.7, [[0, 0, 1.2, 0, 0.95], [1.3, 0.2, 0.7]], D3); plank(E + 3.0, -24.9, F - 3.0, -24.9, E6 + 2.6, F3); plank(D + 2.95, -30.1, E - 2.95, -30.1, 2.6, 2.6); void F6;
    K.bags(C - 0.6, -21.6, 3.4, true, 0.9, C3); K.bags(C - 2.45, -25.5, 1.6, false, 0.9, C3);
    K.loot(C, -32.6, 2); K.loot(E - 1, -30.1, 0); K.loot(F - 1, -22.4, 2); K.loot(B, -17.2, 0); K.loot(D - 0.6, -23.2, 2, D3); K.loot(C + 1.6, -24.4, 3, C3); K.loot(-18.4, -27.4, 0); K.loot(-3.4, -20, 0); K.loot(D + 2, -11.4, 0);
    K.crates(-18.4, -20, [[0, 0, 1.15], [0.1, 1.1, 0.8]]); K.crates(-3.2, -28.2, [[0, 0, 1.2]]); K.drums(-18.4, -13, [[0, 0], [0.6, 0.2], [0.1, 0.66]]); K.pallet(-3.6, -12.4, 4); K.tyres(-32.4, -27, 4); K.crates(-32.6, -20, [[0, 0, 1.3], [1.3, 0.1, 0.9]]);

    for (const q of [[F + 3.12, -14.7, 'e', '▲ 위층 길']]) K.sign(q[3], q[0], 1.9, q[1], q[2], 1.7, 0.46, { bg: '#20211f', fg: AMBER }); K.post('▲ 크레인', -20.6, -40.2, 'w', 1.6, 0.5, { bg: '#20211f', fg: AMBER, top: 2.1 }); K.post('▲ 상황실', 21.6, 24.4, 's', 1.6, 0.5, { bg: '#20211f', fg: AMBER, top: 2.1 });
    /* ── 문형 크레인 ── 다리 넷, 두 줄 들보 사이의 걷는 길, 남쪽 끝 운전실, 길 위에 매달린 컨테이너. 북쪽 다리 뒤 층계로 오른다 */
    G.tex(T.sheet11); const CT = 14, bx = [-15.7, -12.3];
    for (const z of [-36.5, -5.5]) {
      const g = Math.min(0, K.gy(-14, z)); K.b(-14, g + 0.1, z, 13.4, 1.0, 1.0, CRANE); for (const x of [-19.6, -16.8, -11.2, -8.4]) { K.v(x, g, z, 1.3, 0.55, 0.7, IRON); }
      for (const s of [0, 1]) { const x0 = s ? -9 : -19; K.tube([x0, 0.9, z], [bx[s], CT - 0.7, z], 0.52, 0.42, 6, CRANE); for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4, mx = x0 + (bx[s] - x0) * t; K.solid(mx - 0.5, mx + 0.5, 1 + i * 3.1, 1 + (i + 1) * 3.1, z - 0.4, z + 0.4); } }
      K.b(-14, 9.4, z, 6.3, 0.5, 0.5, CRANE); K.tube([-18.2, 4.0, z], [-12.6, 9.4, z], 0.12, 0.12, 4, 0x8f6420); K.tube([-9.8, 4.0, z], [-15.4, 9.4, z], 0.12, 0.12, 4, 0x8f6420);
    }
    for (const x of bx) { K.b(x, CT - 1.0, -14, 0.8, 1.6, 46, CRANE); G.ceil(P.x + x, P.y + CT - 1.0, P.z - 14, 0.8, 46, 0x8f6420); K.v(x + (x < -14 ? -0.42 : 0.42), CT - 0.7, -14, 0.05, 0.16, 45.6, 0x8f6420); }
    K.slab(-14, CT, -14, 2.62, 46, 0.12, 0x6d7478, 0x4a5054);
    for (const x of bx) { K.b(x, CT + 1.05, -14, 0.06, 0.07, 46, 0xe0b840); for (let i = 0; i <= 13; i++) K.v(x, CT + 0.6, -36.9 + i * 3.52, 0.05, 0.46, 0.05, 0xe0b840); }
    K.b(-14, CT + 0.6, 9.2, 4.2, 0.55, 0.12, CRANE); K.b(-14, CT, -27.6, 1.5, 1.7, 2.6, 0x4f5a60); K.v(-14, CT + 1.7, -27.6, 1.7, 0.1, 2.8, IRON);      // 권양기실이 길 한가운데를 가려 준다
    K.b(-14.75, CT, -11, 0.7, 1.0, 1.3, 0x4f5a60);
    { const z = 7.0; for (const x of [-15.2, -12.8]) for (const e of [-1.5, 1.5]) K.b(x, CT, z + e, 0.12, 2.5, 0.12, 0x4f5a60); K.b(-15.25, CT, z, 0.1, 1.0, 3, 0x4f6a78); K.b(-12.75, CT, z, 0.1, 1.0, 3, 0x4f6a78); K.b(-14, CT, z + 1.5, 2.6, 1.0, 0.1, 0x4f6a78); K.b(-14.85, CT, z - 1.5, 0.8, 2.4, 0.1, 0x4f6a78); K.slab(-14, CT + 2.6, z, 3.0, 3.5, 0.14, 0x3a4045); K.glass(-15.2, CT + 1.7, z, 'w', 2.8, 1.4, 'shard'); K.glass(-14, CT + 1.7, z + 1.5, 's', 2.3, 1.4); K.inside(() => { K.b(-14.2, CT, z + 0.9, 0.9, 0.75, 0.5, 0x23282b); K.b(-14.2, CT, z - 0.1, 0.55, 0.45, 0.55, 0x7a4a34); }); K.loot(-13.3, z - 0.5, 3, CT); }
    K.loot(-13.4, -34, 2, CT);
    /* 대차와 매달린 컨테이너 */
    K.v(-14, CT - 1.5, 1.6, 4.6, 0.5, 3.0, 0x4f5a60); for (const x of [-15.2, -12.8]) for (const z of [0.6, 2.6]) K.tube([x, 9.7, z], [x, CT - 1.4, z], 0.035, 0.035, 4, 0x23282b); K.b(-14, 9.35, 1.6, 6.0, 0.34, 2.3, CRANE); G.ceil(P.x - 14, P.y + 9.35, P.z + 1.6, 6, 2.3, 0x8f6420);
    K.cont(-14, 1.6, 'e', 0, BRICK, { y: 6.72, name: '바람상선' }); { const f = G.footprints; f.pop(); } G.ceil(P.x - 14, P.y + 6.78, P.z + 1.6, 6, 2.38, 0x5a2a1c);
    K.sign('오름항만 3호기 · 인양 하중 40톤', -11.88, CT - 0.2, -22, 'e', 11, 0.9, { bg: null, fg: '#2b2d2f' }); K.sign('오름항만 3호기 · 인양 하중 40톤', -16.12, CT - 0.2, -22, 'w', 11, 0.9, { bg: null, fg: '#2b2d2f' });
    /* 층계탑: 네 번 꺾어 14 m */
    { const g = K.gy(-16.2, -38.2), H = [g, 3.7, 7.3, 10.7, CT], z1 = -38.2, z2 = -39.5; G.tex(T.sheet11);
      for (let i = 0; i < 4; i++) { const e = i % 2 === 0, m = Math.ceil((H[i + 1] - H[i]) / 0.27) * 0.32, x0 = e ? -12.2 - m : -12.2; K.flight(x0, e ? z1 : z2, e ? 'e' : 'w', H[i], H[i + 1], 1.1, 0x6d7478, i > 1); K.slab(e ? -11.5 : -17.15, H[i + 1], (z1 + z2) / 2, e ? 1.4 : 1.7, 2.5, 0.14, 0x6d7478, 0x4a5054); if (e) K.rail(-10.85, z1 + 0.55, -10.85, z2 - 0.55, H[i + 1]); else if (i === 3) K.rail(-17.95, z1 + 0.55, -17.95, z2 - 0.55, H[i + 1]); if (e) K.rail(-12, z2 - 0.6, -10.9, z2 - 0.6, H[i + 1]); }
      for (const x of [-10.8, -18]) for (const z of [-37.55, -40.15]) { K.v(x, g - 0.6, z, 0.14, CT + 0.6 - g, 0.14, CRANE); K.solid(x - 0.07, x + 0.07, g - 0.6, CT, z - 0.07, z + 0.07); }
      K.slab(-15.68, CT, -37.6, 4.55, 1.3, 0.12, 0x6d7478, 0x4a5054); K.rail(-17.9, -36.98, -16.2, -36.98, CT); K.rail(-16.1, -38.22, -13.45, -38.22, CT); K.rail(-13.43, -38.2, -13.43, -37.1, CT);
      K.slab(-19.2, 7.3, -38.2, 2.5, 1.2, 0.12, 0x6d7478, 0x4a5054); K.rail(-20.4, -38.78, -18, -38.78, 7.3); plank(-19.9, -37.7, -19.9, -33.7, 7.3, B1); }

    /* ── 남쪽 작은 더미 ── 세로로 놓은 것과 가로로 놓은 것이 섞여 마당 셋을 만든다 */
    stack(2.16, 9.4, 's', 1, { open: 'fb' }); stack(4.6, 9.4, 's', 2); const s46 = stack(4.6, 15.48, 'n', 2); stack(-3.8, 14.4, 's', 2); stack(-3.8, 20.48, 's', 1); stack(-6.24, 20.48, 'n', 2);
    const s10 = stack(10.6, 9.7, 'n', 1); stack(10.6, 15.78, 's', 3); const s13 = stack(13.04, 15.78, 'n', 2); stack(2.16, 24.6, 'n', 2); stack(4.6, 24.6, 's', 1); stack(10.6, 25, 'n', 1, { open: 'f' }); stack(13.04, 25, 's', 2); stack(-1.48, 31.2, 'e', 1); stack(4.6, 31.2, 'w', 2); stack(10.68, 31.2, 'e', 1); stack(29.24, 24.4, 'n', 1); stack(26.8, 24.4, 's', 2);
    plank(5.8, 15.7, 9.4, 15.7, s46, s46);
    K.crates(10.6, 12.0, [[0, 0, 1.1, 0, 0.95]], s10); K.pallet(12.6, 9.6, 6); K.crates(7.6, 21, [[0, 0, 1.25], [0.1, 1.2, 0.9]]); K.crates(-0.4, 17.2, [[0, 0, 1.2], [1.2, 0.2, 0.8]]); K.drums(7.6, 28, [[0, 0], [0.66, 0.1], [0.3, 0.66]]); K.tyres(-0.8, 27.6, 4); K.pallet(7.7, 13.4, 4); K.bags(-8.2, 27.6, 3, true);
    K.loot(2, 9.4, 0); K.loot(10.6, 24.2, 2); K.loot(0.2, 20.6, 0); K.loot(7.4, 18.4, 0); K.loot(16.8, 31, 0); K.loot(13, 13.8, 2, s13);

    /* 사무실: 두 단 위에 얹은 컨테이너 방 둘과 마루. 바깥 층계와 널다리, 두 길로 오른다 */
    const ob = stack(20.4, 14, 'n', 2); stack(22.84, 14, 's', 2); const OY = ob + 0.1; G.tex(T.sheet11); K.slab(21.7, OY, 14, 5.6, 6.4, 0.1, 0x7d8488); K.slab(21.7, OY, 18.6, 5.6, 2.8, 0.14, 0x7a6a50, 0x5a4632); for (const x of [19.1, 24.3]) K.b(x, 0, 19.8, 0.14, OY - 0.1, 0.14, IRON);
    { const wx0 = 19.05, wx1 = 24.35, z0 = 11, z1 = 17, h = 2.5, wc = 0xcfd2c8, X = P.x, Z = P.z, Y = P.y + OY; G.tex(T.ribbed);
      G.wall(true, Z + z1, X + wx0, X + wx1, Y, h, [{ s: X + 19.8, w: 1.2, y0: 0, y1: 2.1 }, { s: X + 21.8, w: 1.9, y0: 0.9, y1: 1.9 }], wc); G.wall(true, Z + z0, X + wx0, X + wx1, Y, h, [{ s: X + 20.3, w: 2.6, y0: 0.9, y1: 1.9 }], wc);
      G.wall(false, X + wx0, Z + z0 + 0.15, Z + z1 - 0.15, Y, h, [{ s: Z + 15.1, w: 1.15, y0: 0, y1: 2.1 }, { s: Z + 12, w: 1.8, y0: 0.9, y1: 1.9 }], wc); G.wall(false, X + wx1, Z + z0 + 0.15, Z + z1 - 0.15, Y, h, [{ s: Z + 12.4, w: 2.8, y0: 0.9, y1: 1.9 }], wc);
      G.tex(T.roof); K.slab(21.7, OY + h + 0.16, 14, 6.0, 6.8, 0.16, 0x4f5a60, 0xd2cec0); G.tex(T.plaster); K.v(21.7, OY + 2.2, z1 + 0.17, 5.4, 0.3, 0.04, 0x2f6a78); K.sign('야적장 상황실', 22.2, OY + 2.35, z1 + 0.2, 's', 2.8, 0.34, { bg: null }); K.b(22.6, OY + h + 0.16, 12.6, 1.1, 0.8, 0.9, 0xc9cdc9); K.cyl(19.8, OY + h + 0.16, 16.4, 0.05, 0.03, 3.6, 4, 0xc9c5b8);
      K.inside(() => { K.bench(21.4, 11.6, 3.2, true, OY); K.lockers(23.9, 16.2, 2, false, OY); G.tex(T.wood); K.b(23.6, OY, 13.8, 0.9, 0.76, 1.8, 0x8a6a48); K.v(23.7, OY + 0.76, 13.6, 0.3, 0.36, 0.5, 0x23282b); K.b(22.6, OY, 13.8, 0.5, 0.45, 0.5, 0x4a6478); G.tex(T.plaster); K.v(20.2, OY + 1.0, 11.18, 0.6, 0.9, 0.03, 0xe6e2d6); }); K.loot(21.2, 13.8, 2, OY); K.loot(23.4, 12, 3, OY); }
    { const m = Math.ceil(OY / 0.27) * 0.32; K.flight(23.4, 20.02 + m, 'n', 0, OY, 1.3); K.rail(18.95, 17.3, 18.95, 19.95, OY); K.rail(18.95, 19.95, 22.6, 19.95, OY); K.rail(24.45, 17.3, 24.45, 19.95, OY); K.loot(20, 18.8, 0, OY); } plank(14.0, 15.7, 18.95, 15.7, s13, OY);

    /* ── 동쪽 정비소, 서쪽 관리동 ── */
    const ws = K.bld({ x: 32, z: 3.4, w: 9.6, d: 12.4, n: 1, h: 4.5, wall: 0x8d9a9c, base: 0x77858a, trim: 0x4a4038, tex: T.ribbed, doors: [{ s: 'w', c: -2.4, w: 3.8, h: 3.4 }, { s: 's', c: -2, w: 1.5 }, { s: 'n', c: -1.4, w: 1.5 }], win: { sides: 'nws', sill: 1.5, h: 1.3 }, stair: 'ne', loot: 2, use: 'work', roofC: 0x5a5f62, canopy: false }); void ws;
    K.sign('지게차 정비소', 27.2, 3.95, 5.8, 'w', 3.4, 0.6, { bg: '#6a4a1f' }); K.tyres(26.2, 8.6, 5); K.tyres(26.1, 7.6, 3); K.drums(28.2, 11.4, [[0, 0], [0.66, 0], [0.3, 0.6]]);
    const mg = K.bld({ x: -31, z: 3.6, w: 8, d: 9.4, n: 2, h: 3.1, wall: 0xd2c9b2, base: 0x5f7f8a, trim: 0x3a5a66, doors: [{ s: 'e', c: 1.6, w: 1.5 }, { s: 's', c: -1.2 }, { s: 'n', c: 1.4 }], stair: 'nw', loot: 1, use: ['office', 'home'], roofC: 0x5b6668 }); void mg;
    K.board('새바람 야적장', -26.92, 4.6, 0.6, 'e', 5.2, 1.0, { bg: '#1d3a5c', edge: AMBER }); K.sign('관리동 · 출입증 확인', -26.98, 2.72, 2.2, 'e', 2.6, 0.4, { bg: null, fg: '#e8e2d2' });
    /* 길목: 차단기와 계량대 */
    G.tex(T.sheet11); K.b(-29.6, -0.1, 15.4, 0.4, 1.3, 0.4, CRANE); K.tube([-29.6, 1.0, 15.4], [-25.6, 4.6, 18.6], 0.07, 0.05, 5, 0xe8e6dc, 2); K.barrier(-35.6, 20, false, CRANE); K.barrier(-22.6, 22.6, true); K.barrier(-19.6, 18, true, CRANE);

    /* ── 북동쪽 트럭 대기장 ── */
    const trailer = (x, z, dir, col, o) => { const O = K.obj(x, z, dir), p = G.tex(T.sheet11); O.b(0, 1.0, 0, 7.4, 0.24, 2.3, 0x4a5054); O.ceil(0, 1.0, 0, 7.4, 2.3, 0x2a2d2f); for (const a of [-1.5, -2.7]) for (const s of [-1, 1]) O.wheel(a, 0.48, s * 0.98, 0.48, 0.3); for (const s of [-0.8, 0.8]) O.b(2.4, 0, s, 0.16, 1.0, 0.16, IRON); O.solid(-3.3, -0.9, 0, 1.1, -1.1, 1.1); if (col) K.cont(x, z, dir, 0, col, Object.assign({ y: O.y + 1.24 }, o)); else O.foot(-3.7, 3.7, -1.15, 1.15); G.tex(p); };
    trailer(19, -21.6, 'w', TEAL, { name: '남녘해운' }); trailer(27, -25.4, 'n', 0); trailer(22.6, -28.6, 's', OCHRE, { name: '재빛통운', ink: '#3a3a36' }); K.truck(13.8, -27.4, 'w', 'flat', 0x4f6a78); K.truck(31.6, -21.4, 'n', 'cargo', 0x8a7a4c, { cover: 0x5f6a70 }); stack(16.4, -33, 'e', 1, { open: 'f' }); K.loot(15.8, -33, 2); K.loot(24.8, -22.4, 0);
    K.crates(27, -25.6, [[0, 0, 1.0], [0.1, -1.6, 0.8]], 1.24); K.barrier(24.4, -18, true); K.barrier(12.6, -18.6, false); K.tyres(30, -28, 3); K.drums(12.4, -23, [[0, 0], [0.4, 0.55]]);
    /* 지게차 둘 */
    const fork = (x, z, dir, up) => { const O = K.obj(x, z, dir), p = G.tex(T.sheet11); O.v(-0.3, 0.35, 0, 1.9, 0.75, 1.2, CRANE); O.v(-1.15, 0.45, 0, 0.5, 0.95, 1.15, IRON); O.v(-0.2, 1.1, 0, 0.5, 0.5, 0.55, 0x23282b); for (const s of [-1, 1]) { O.v(0.55, 1.1, s * 0.52, 0.07, 1.1, 0.07, IRON); O.v(-0.95, 1.4, s * 0.52, 0.07, 0.8, 0.07, IRON); O.v(0.95, 0.1, s * 0.34, 0.12, 2.3, 0.1, 0x4a5054); O.v(1.55, up, s * 0.3, 1.1, 0.06, 0.13, 0x4a5054); O.wheel(0.45, 0.32, s * 0.6, 0.32, 0.24); O.wheel(-0.95, 0.28, s * 0.55, 0.28, 0.22); } O.v(-0.2, 2.2, 0, 1.7, 0.07, 1.15, IRON); O.solid(-1.4, 1.0, 0, 1.6, -0.6, 0.6); O.foot(-1.4, 1, -0.6, 0.6); G.tex(p); const q = O.at(1.6, 0, 0); return q; };
    { const q = fork(18.6, 24, 'w', 0.9); K.pallet(q[0], q[2], 1, 0.95); K.crates(q[0], q[2], [[0, 0, 0.9]], 1.1); fork(-20.8, -2.6, 's', 0.1); K.pallet(-20.8, -0.6, 2); K.crates(-20.8, -0.6, [[0, 0, 1.0]], 0.3); fork(25, -4.4, 'w', 0.1); }

    /* 조명탑, 담장 조각, 차와 나무 */
    K.lamp(16.6, 5.6, 12, 'w', 3); K.lamp(-24.6, -5.2, 12, 'e', 3); K.lamp(12, -15.8, 12, 's', 3); K.lamp(17.4, 28.4, 11, 'n', 2);
    G.tex(T.concrete); [[-19, 32.6, 7, true], [20, 32.6, 6, true], [36.6, 13.6, 6, false], [-37, -7, 7, false], [-36.6, -16, 6, false]].forEach((q) => { const g = K.gy(q[0], q[1]); K.b(q[0], g - 0.6, q[1], q[3] ? q[2] : 0.24, 2.5, q[3] ? 0.24 : q[2], 0xa19c8f); K.v(q[0], g + 1.9, q[1], q[3] ? q[2] + 0.1 : 0.34, 0.1, q[3] ? 0.34 : q[2] + 0.1, 0x7d7a70); });
    K.sign('무단 출입 금지', -19, 1.2, 32.46, 'n', 2.8, 0.7, { bg: null, fg: '#7a2f22' }); K.car(-13, 19.6, 0.8); K.car(22, 1.6, Math.PI / 2); K.car(-33, 13.8, 0.8);
    K.twall(20.6, 2.6 + 3.4, 3, true, 2.2); K.twall(-13.6, 25.6, 3, false, 2.2); K.crates(-20.6, 24.4, [[0, 0, 1.3], [1.35, 0, 1.0]]); K.loot(-19, 25.6, 0); K.barrier(-13.8, 14.6, true); K.bags(20.4, -4.2, 3.2, true); K.crates(-27.6, -6.2, [[0, 0, 1.2]]); K.loot(-29, -4.6, 0);
    [[-41, -20, 'pine', 1], [-42, -4, 'pine', 1.1], [-43, 12, 'pine', 0.9], [-12, 42, 'pine', 1], [8, 41, 'dead', 0.9], [26, 38, 'pine', 0.9], [42, 22, 'pine', 0.8], [-34, 34, 'broad', 0.8], [36, 17.6, 'reed', 1], [-36, 12, 'reed', 1]].forEach((q) => K.plant(q[2], q[0], q[1], q[3]));
    /* 큰길 양옆의 엄폐물: 찻길에서 5 m쯤 떨어져 7~9 m마다 하나 */
    K.crates(10.4, -0.6, [[0, 0, 1.25], [1.3, 0.1, 0.9], [0.1, 0, 0.7, 1.13]]); K.barrier(3.6, 3.4, true, CRANE); K.barrier(5.6, -11.0, true); K.tyres(13.4, -12.8, 5); K.tyres(12.5, -12.6, 3); K.bags(-5.2, 7.6, 3, true); K.pallet(-12.4, 12.2, 6); K.drums(-1.8, 5.6, [[0, 0], [0.64, 0.1], [0.3, 0.62]]); K.crates(-24.8, 3.6, [[0, 0, 1.2], [0, 1.2, 0.85]]); K.barrier(27.2, -8.0, true); K.barrier(-18.6, 9.6 - 6, false);
    G.tex(prev);
  });
})();
