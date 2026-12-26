/* 잿빛 고리 · places10b — 새바람 항: 섬의 일터이자 마지막 대피선이 뜨던 항구.
   안벽과 문형 기중기 둘, 컨테이너 골목, 긴 하역 창고 둘, 세관, 선원 숙소, 정비소, 냉동 창고, 구내식당, 기름 탱크, 계근대, 대합실, 도선사 대기소,
   안벽에 묶인 화물선 가온 3호(갑판·화물칸·세 층 선교)와 등이 달린 방파제 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, C = G.C10;
  const Q = 3.22, SZ = 95.6;                                 // 안벽 높이, 화물선 가운데 줄(z)
  const CRANE = 0xb9822a, HULLC = 0x38607a, BOX = [0xa8553a, 0x3a7f8c, 0xcb9a3c, 0x4b6b8e, 0xb4b6ae, 0x71865e, 0x96705a];

  G.on('groundmask', (g, V, k) => {                          // 포장 바닥: 안마당·부두·길가. 짙기를 달리해 이어 붙인 자국이 남는다
    const P = G.poiById.port, R = (x, z, w, d, b) => { g.fillStyle = 'rgb(0,0,' + b + ')'; g.fillRect(V(P.x + x), V(P.z + z), w * k, d * k); };
    const L = [[-74, -8, 66, 74, 225], [-8, -34, 82, 60, 215], [-8, 26, 66, 42, 210], [-60, -52, 52, 44, 205], [-10, -62, 62, 30, 205], [-84, 60, 76, 28, 235]];
    g.fillStyle = 'rgb(90,0,0)'; g.filter = 'blur(' + (1.8 * k).toFixed(1) + 'px)'; for (const q of L) g.fillRect(V(P.x + q[0] - 1.6), V(P.z + q[1] - 1.6), (q[2] + 3.2) * k, (q[3] + 3.2) * k); g.filter = 'none';      // 둘레의 다져진 흙
    for (const q of L) R(q[0], q[1], q[2], q[3], q[4]);      // 파랑이 흐려지면 그 띠가 밭이랑으로 보이므로 또렷하게 자른다
  });
  G.on('chart', (g, M, k) => {                               // 지도: 방파제·잔교·화물선
    const P = G.poiById.port, R = (x, z, w, d, c) => { g.fillStyle = c; g.fillRect(M(P.x + x), M(P.z + z), w * k, d * k); };
    R(1.5, 86, 5, 66, '#b9b5a8'); R(68, 40, 24, 3, '#b9b5a8'); R(-84, 64, 72, 24, '#c6c2b4');
    g.fillStyle = '#5d6a74'; g.beginPath(); g.moveTo(M(P.x - 85), M(P.z + SZ)); g.lineTo(M(P.x - 74), M(P.z + SZ - 5.6)); g.lineTo(M(P.x - 24), M(P.z + SZ - 5.8)); g.lineTo(M(P.x - 24), M(P.z + SZ + 5.8)); g.lineTo(M(P.x - 74), M(P.z + SZ + 5.6)); g.closePath(); g.fill();
  });

  G.place(function () {
    const P = G.poiById.port, K = G.tools10(P, 'port'), Y = P.y, prev = G.tex(T.plaster), r = G.mulberry(10101), tx = K.tx, B = K.box, sh = C.shade;

    /* ── 안벽 ── 콘크리트 판, 갓돌, 기중기 레일, 매는 말뚝, 타이어 */
    K.plat(-48, 76, 72, 24, Q, 0x94938a);
    tx(T.concrete, () => { B(-48, Q + 0.09, 87.75, 72, 0.18, 0.5, 0x7d7c74); for (let i = 0; i < 9; i++) B(-82 + i * 8.5, 0.6, 88.12, 0.9, 5.0, 0.24, 0x6f6e67, false); });
    tx(T.plaster, () => { for (const z of [66.6, 83.4]) for (const o of [-0.12, 0.12]) B(-48, Q + 0.02, z + o, 71, 0.05, 0.07, 0x5a4a40, false); });
    tx(T.plaster, () => { for (let i = 0; i < 18; i++) B(-82 + i * 4, Q + 0.004, 87.2, 2, 0.012, 0.34, i % 2 ? 0x2a2b2c : C.YEL, false); });
    for (const x of [-80, -70, -58, -44, -32, -20]) K.bollard(x, 86.9, Q);
    for (let i = 0; i < 7; i++) K.tyre(-79 + i * 9, 2.0, 88.36, true);
    K.steps(-11.9, 79, 'w', 2.6, Q, 3, 0x8a877d);
    K.foot(-84, -12, 80, 88);

    /* ── 문형 기중기 ── cx 가운데, dir 붐이 뻗는 쪽 [x, z], tip 끝 높이, reach 뻗는 길이, no 번호 */
    function crane(cx, dir, reach, tip, no) {
      const TOP = 14.35, z0 = 66.6, z1 = 83.4, c = CRANE, d = sh(CRANE, 0.8);
      tx(T.plaster, () => {
        for (const a of [-1, 1]) {
          for (const z of [z0, z1]) {
            B(cx + a * 4.2, Q + 0.55, z, 2.5, 1.0, 0.95, 0x4a4f50); B(cx + a * 4.2, 8.6, z, 0.85, 9.0, 0.85, c);
            K.fine(() => { for (const u of [-0.8, 0.8]) K.tube([cx + a * 4.2 + u, Q + 0.4, z - 0.52], [cx + a * 4.2 + u, Q + 0.4, z + 0.52], 0.36, 0.36, 8, C.DARK, 2); });
            K.beam([cx + a * 4.2, 9.6, z], [cx + a * 4.2, 13.2, z + (z === z0 ? 3.4 : -3.4)], 0.34, d);
          }
          B(cx + a * 4.2, 13.5, 75, 0.8, 1.1, 17.6, c); K.ceil(cx + a * 4.2, 12.95, 75, 0.8, 17.6, d);
        }
        for (const z of [z0, z1]) { B(cx, 12.6, z, 7.6, 0.8, 0.6, c); K.ceil(cx, 12.2, z, 7.6, 0.6, d); K.beam([cx - 4.2, 7.4, z], [cx, 12.3, z], 0.3, d); K.beam([cx + 4.2, 7.4, z], [cx, 12.3, z], 0.3, d); }
        B(cx, TOP - 0.15, 75, 10, 0.3, 13, 0x6c7274); K.ceil(cx, TOP - 0.3, 75, 10, 13, 0x4c5254);
      });
      /* 기계실 겸 운전실: 북·동쪽 문, 바다 쪽 큰 창 */
      const hx0 = cx - 2.9, hx1 = cx + 2.9, hz0 = 71.4, hz1 = 78.6, h = 3.1, W = 0xcfcec2;
      tx(T.ribbed, () => {
        G.wall(true, P.z + hz0, P.x + hx0, P.x + hx1, TOP, h, [{ s: P.x + cx - 2.2, w: 1.3, y0: 0, y1: 2.15 }], W);
        G.wall(true, P.z + hz1, P.x + hx0, P.x + hx1, TOP, h, [{ s: P.x + cx - 2.3, w: 4.6, y0: 0.95, y1: 2.35 }], W);
        G.wall(false, P.x + hx1, P.z + hz0, P.z + hz1, TOP, h, [{ s: P.z + 73, w: 1.2, y0: 0, y1: 2.15 }, { s: P.z + 75.6, w: 1.9, y0: 1.0, y1: 2.2 }], W);
        G.wall(false, P.x + hx0, P.z + hz0, P.z + hz1, TOP, h, [{ s: P.z + 74.4, w: 2.4, y0: 1.0, y1: 2.2 }], W);
      });
      tx(T.plaster, () => {
        B(cx, TOP + h + 0.1, 75, 6.3, 0.2, 7.7, d); K.ceil(cx, TOP + h, 75, 6.2, 7.6, 0xb8b6a8);
        const pi = G.indoor(true); B(cx - 1.7, TOP + 0.55, 73.4, 1.5, 1.1, 2.4, 0x55707a); K.tube([cx - 1.7, TOP + 1.2, 72.2], [cx - 1.7, TOP + 1.2, 74.7], 0.42, 0.42, 8, 0x3f4446, 2); B(cx + 0.4, TOP + 0.5, 77.6, 1.8, 0.95, 0.6, 0x47545a); B(cx + 0.4, TOP + 1.0, 77.5, 1.5, 0.06, 0.4, 0x22282c, false); for (const k of [-0.5, 0.5]) B(cx + 0.4 + k, TOP + 1.12, 77.5, 0.05, 0.28, 0.05, C.YEL, false); B(cx + 0.4, TOP + 0.3, 76.5, 0.55, 0.5, 0.5, 0x2b2e30); B(cx + 0.4, TOP + 0.8, 76.2, 0.55, 0.6, 0.1, 0x2b2e30, false); G.indoor(pi);
        /* 돛대 틀, 평형추, 격자 붐 */
        const ap = [cx, 29.5, 73.4], l = Math.hypot(dir[0], dir[1]), ux = dir[0] / l, uz = dir[1] / l, sx = -uz, sz = ux, F = [cx + ux * 2.4, TOP + h + 0.4, 75 + uz * 2.4], E = [cx + ux * reach, tip, 75 + uz * reach], bk = [cx - ux * 6.4, TOP + h + 1.6, 75 - uz * 6.4];
        for (const s of [-1, 1]) { K.beam([cx + s * 2.6, TOP + h + 0.1, 78], [ap[0] + s * 0.4, ap[1], ap[2]], 0.34, c); K.beam([cx + s * 2.6, TOP + h + 0.1, 72], [ap[0] + s * 0.4, ap[1], ap[2]], 0.34, c); K.beam([cx + s * 1.86, 22.2, 76.4], [cx + s * 1.86, 22.2, 72.5], 0.2, d); }
        K.beam([cx - 1.86, 22.2, 76.4], [cx + 1.86, 22.2, 76.4], 0.2, d); K.beam([cx, TOP + h + 0.5, 75], bk, 0.7, c); K.rope(ap, bk, 0, 0.1, C.DARK, 1);
        B(bk[0], bk[1], bk[2], 3.0, 2.3, 2.4, 0x7c7b74); K.ceil(bk[0], bk[1] - 1.15, bk[2], 3, 2.4, 0x5c5b55);
        const N = 9, at = (k, a, b) => { const w = 1.25 - 0.85 * k, u = 0.95 - 0.55 * k; return [F[0] + (E[0] - F[0]) * k + sx * a * w, F[1] + (E[1] - F[1]) * k + b * u, F[2] + (E[2] - F[2]) * k + sz * a * w]; };
        for (const a of [-1, 1]) for (const b of [-1, 1]) K.beam(at(0, a, b), at(1, a, b), 0.2, c);
        for (let i = 0; i < N; i++) { const k0 = i / N, k1 = (i + 1) / N, s = i % 2 ? 1 : -1; for (const a of [-1, 1]) K.beam(at(k0, a, s), at(k1, a, -s), 0.1, d); K.beam(at(k0, s, 1), at(k1, -s, 1), 0.1, d); K.beam(at(k0, s, -1), at(k1, -s, -1), 0.1, d); }
        K.tube([E[0] - sx * 0.6, E[1], E[2] - sz * 0.6], [E[0] + sx * 0.6, E[1], E[2] + sz * 0.6], 0.6, 0.6, 9, 0x4a4f50, 2);
        for (const s of [-0.35, 0.35]) { K.rope([ap[0] + s, ap[1], ap[2]], [E[0] + sx * s, E[1] + 0.3, E[2] + sz * s], 0.15, 0.09, C.DARK, 2); K.rope([E[0] + s * 0.6, E[1], E[2]], [E[0] + s * 0.5, 9.4, E[2]], 0, 0.05, C.DARK, 1); }
        B(E[0], 8.9, E[2], 0.8, 1.1, 0.5, C.YEL); B(E[0], 8.1, E[2], 0.22, 0.6, 0.22, C.DARK, false);
      });
      /* 바깥 층계 세 도막과 층계참 */
      K.stair(cx + 5.55, 79, 'n', Q, 6.93, 1.0, 0x7d8486, CRANE); K.stair(cx + 6.65, 74.64, 's', 6.93, 10.64, 1.0, 0x7d8486, CRANE); K.stair(cx + 5.55, 79, 'n', 10.64, TOP, 1.0, 0x7d8486, CRANE);
      tx(T.plaster, () => { for (const q of [[73.94, 6.93], [79.7, 10.64], [73.94, TOP]]) { B(cx + 6.1, q[1] - 0.08, q[0], 2.2, 0.16, 1.4, 0x6c7274); K.ceil(cx + 6.1, q[1] - 0.16, q[0], 2.2, 1.4, 0x4c5254); } for (const z of [73.3, 80.3]) B(cx + 7.1, (Q + 11) / 2, z, 0.16, 11 - Q, 0.16, d); });
      K.rail(cx + 5.0, 73.28, cx + 7.15, 73.28, 6.93, c); K.rail(cx + 5.0, 80.36, cx + 7.15, 80.36, 10.64, c); K.rail(cx + 7.15, 73.3, cx + 7.15, 74.6, TOP, c); K.rail(cx + 5.1, 73.28, cx + 7.15, 73.28, TOP, c); K.rail(cx + 7.15, 79.1, cx + 7.15, 80.3, 10.64, c);
      K.rail(cx - 4.95, 68.6, cx - 4.95, 81.4, TOP, c); K.rail(cx - 4.95, 68.6, cx + 4.95, 68.6, TOP, c); K.rail(cx - 4.95, 81.4, cx + 4.95, 81.4, TOP, c); K.rail(cx + 4.95, 68.6, cx + 4.95, 73.2, TOP, c); K.rail(cx + 4.95, 74.7, cx + 4.95, 81.4, TOP, c);
      for (const z of [z0, z1]) K.paint(cx, z, 11.6, 2.2, 0x8a7a3c, Q); K.sign(cx, TOP + 2.75, hz1 + 0.17, 's', 2.2, 0.55, '새바람 ' + no, { bg: null, fg: '#22384a' }); K.sign(hx0 - 0.17, TOP + 1.7, 72.9, 'w', 1.5, 1.8, String(no), { bg: null, fg: '#22384a', wt: 900 }); K.sign(hx1 + 0.17, TOP + 2.65, 76.5, 'e', 2.4, 0.6, no + '호기', { bg: null, fg: '#22384a' });
      K.board(cx - 4.65, 5.2, z1, 'w', 1.5, 0.8, '머리 위 조심', { bg: '#d8a12c', fg: '#1d1f20' });
      K.loot(cx + 1.6, 73.4, TOP, 3);
    }
    crane(-60, [-0.32, 1], 31, 37, 1); crane(-24, [0.75, 0.66], 27, 41, 2);

    /* ── 화물선 가온 3호 ── 갑판 4.3 m, 화물칸 바닥 0.5 m */
    (function () {
      const D = 4.3, S = SZ, DECKC = 0x6d4a3c, IN = 0x5c6a6e;
      const secs = [{ x: -86, xb: -81.5, w: 0.25, b: 0.1, y: 7.5 }, { x: -81, xb: -78, w: 2.9, b: 0.9, y: 7.2 }, { x: -76, xb: -74.5, w: 4.9, b: 3.2, y: 6.95 }, { x: -69, w: 6.128, b: 5.2, y: 6.8 }];
      const mid = [{ x: -69, w: 6, b: 5.2, y: D + 0.02 }, { x: -60, w: 6, b: 5.9, y: D + 0.02 }, { x: -32, w: 6, b: 5.8, y: D + 0.02 }, { x: -24, xb: -26.5, w: 5.5, b: 3.6, y: D + 0.02 }], band = [[-0.1, 0x6a3426], [0.35, 0xc9c8bc], [null, HULLC]];
      tx(T.plaster, () => {
        K.hull(secs, S, -7, [[-0.1, 0x6a3426], [0.35, 0xc9c8bc], [5.9, HULLC], [null, HULLC, true]]); K.hull(mid, S, -7, band, [1]);
        /* 뱃전(안팎이 보인다): 현문 자리 둘은 비운다 */
        const bw = (x0, x1, s) => { B((x0 + x1) / 2, D + 0.46, S + s * 5.95, x1 - x0, 0.92, 0.1, HULLC); B((x0 + x1) / 2, D + 0.95, S + s * 5.95, x1 - x0, 0.07, 0.22, 0xc9c8bc, false); };
        bw(-69, -31, 1); bw(-69, -67.6, -1); bw(-65.4, -40.6, -1); bw(-38.2, -31, -1);
        for (const s of [-1, 1]) { const a = [-31, D, S + s * 5.95], b = [-24, D, S + s * 5.5]; K.quad(a, b, [b[0], D + 0.95, b[2]], [a[0], D + 0.95, a[2]], HULLC, true); K.skew(-31, a[2], -24, b[2], D, D + 0.95, 3); K.skew(-86, S, -81, S + s * 2.9, 6, 7.3, 4); K.skew(-81, S + s * 2.9, -76, S + s * 4.9, 6, 7.1, 4); K.skew(-76, S + s * 4.9, -69, S + s * 5.9, 6, 6.9, 4); }
        B(-24, D + 0.46, S, 0.1, 0.92, 11, HULLC);
        /* 갑판 */
        B(-66, D - 0.1, S, 6, 0.2, 11.8, DECKC); B(-33, D - 0.1, S, 16, 0.2, 11.2, DECKC); for (const s of [-1, 1]) B(-52, D - 0.1, S + s * 4.9, 22.2, 0.2, 2.1, DECKC);
        K.quad([-69, 6, S - 5.7], [-69, 6, S + 5.7], [-76, 6, S + 4.7], [-76, 6, S - 4.7], DECKC); K.quad([-76, 6, S - 4.7], [-76, 6, S + 4.7], [-81, 6, S + 2.8], [-81, 6, S - 2.8], DECKC); K.quad([-81, 6, S - 2.8], [-81, 6, S + 2.8], [-85.6, 6, S + 0.1], [-85.6, 6, S - 0.1], DECKC);
        B(-69.05, 5.1, S, 0.14, 1.8, 11.4, 0xcfcec2); B(-68.95, 5.05, S + 0.2, 0.08, 1.4, 1.0, 0x4a5a60, false);
      });
      K.solid(-69, -24, -7, D, S - 5.9, S - 3.85); K.solid(-69, -24, -7, D, S + 3.85, S + 5.9); K.solid(-69, -63, -7, D, S - 3.9, S + 3.9); K.solid(-41, -24, -7, D, S - 3.9, S + 3.9); K.solid(-63, -41, -7, 0.5, S - 3.9, S + 3.9);
      K.solid(-76, -69, -7, 6, S - 4.9, S + 4.9); K.solid(-81, -76, -7, 6, S - 3, S + 3); K.solid(-84.5, -81, -7, 6, S - 1.2, S + 1.2);
      K.deck(-69, -63, S - 5.9, S + 5.9, D); K.deck(-41, -24, S - 5.9, S + 5.9, D); K.deck(-63, -41, S - 5.9, S - 3.9, D); K.deck(-63, -41, S + 3.9, S + 5.9, D); K.deck(-63, -41, S - 3.9, S + 3.9, 0.5);
      K.deck(-76, -69, S - 4.9, S + 4.9, 6); K.deck(-81, -76, S - 3, S + 3, 6); K.deck(-84.5, -81, S - 1.2, S + 1.2, 6);
      K.foot(-84, -24, S - 6, S + 6);
      for (const s of [-1, 1]) K.steps(-66.6, S + s * 4.3, 'w', D, 6, 1.5, 0x7d8486);
      /* 화물칸: 안벽과 턱, 덮개 셋, 양 끝의 층계 */
      tx(T.plaster, () => {
        for (const s of [-1, 1]) B(-52, 2.85, S + s * 3.82, 22.1, 4.7, 0.16, IN);
        for (const q of [[-63, -1], [-41, 1]]) { B(q[0], 2.4, S, 0.16, 3.8, 7.6, IN); B(q[0], D + 0.45, S + q[1] * -0.95, 0.16, 0.9, 5.7, IN); }
        B(-52, 0.52, S, 22, 0.04, 7.6, 0x4f4a44, false); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) B(-62 + i * 3.4, 2.6, S + s * 3.68, 0.14, 4.2, 0.14, sh(IN, 0.8), false);
        for (const q of [[-59.4, 7.2, S + 1.2, 5.6], [-45.2, 5.4, S - 1.3, 5.4], [-50.6, 3.2, S - 1.3, 5.4]]) { B(q[0], D + 1.03, q[2], q[1], 0.24, q[3], 0x7f5a3a); K.ceil(q[0], D + 0.91, q[2], q[1], q[3], 0x4a3a2c); }
      });
      K.steps(-46.1, S + 2.95, 'e', 0.5, D, 1.5, 0x767c7e); K.steps(-57.9, S - 2.95, 'w', 0.5, D, 1.5, 0x767c7e);
      K.cont(-55.2, S + 2.2, true, 0.52, BOX[2], { open: 2, up: true });
      const pi = G.indoor(true);
      for (const q of [[-61.6, 2.9, 1], [-61.6, 1.5, 2], [-60.3, 2.9, 0], [-49.8, -2.8, 1], [-48.4, -2.9, 1], [-49.1, -1.4, 2], [-43, -2.8, 0], [-43, -1.4, 0], [-44.4, -2.8, 2]]) K.pallet(q[0], S + q[1], q[2], 1.1 + r() * 0.5);
      G.indoor(pi);
      K.loot(-59.8, S + 0.4, undefined, 3); K.loot(-42.4, S + 0.6, undefined, 3); K.loot(-51.4, S - 0.2);
      /* 갑판 위: 데릭 돛대, 양묘기, 통풍구, 앞 돛대 */
      tx(T.plaster, () => {
        for (const s of [-1, 1]) { K.tube([-64.6, D, S + s * 1.7], [-64.6, 17.5, S + s * 1.1], 0.34, 0.2, 8, 0xc9c4b0); K.solid(-64.95, -64.25, D, 12, S + s * 1.7 - 0.35, S + s * 1.7 + 0.35); K.beam([-64.2, 5.6, S + s * 1.8], [-47, 11.4 + s, S + s * 5.2], 0.3, 0xc9c4b0); K.rope([-64.6, 17.2, S + s * 1.1], [-47, 11.4 + s, S + s * 5.2], 0.2, 0.06, C.DARK, 3); K.rope([-47, 11.4 + s, S + s * 5.2], [-47, 5.6, S + s * 4.8], 0, 0.05, C.DARK, 1); }
        K.beam([-64.6, 16.4, S - 1.3], [-64.6, 16.4, S + 1.3], 0.3, 0xc9c4b0); B(-66.4, D + 0.5, S, 1.2, 1.0, 2.6, 0x55707a);
        K.tube([-75, 6, S], [-75, 15.5, S], 0.2, 0.09, 7, 0xc9c4b0); K.solid(-75.2, -74.8, 6, 15, S - 0.2, S + 0.2); K.beam([-75, 13.4, S - 1], [-75, 13.4, S + 1], 0.1, 0xc9c4b0);
        B(-78, 6.4, S, 1.1, 0.8, 2.2, 0x55707a); for (const s of [-1, 1]) K.tube([-78, 6.6, S + s * 1.1], [-78, 6.6, S + s * 1.6], 0.5, 0.5, 9, 0x3f4446, 2);
        for (const q of [[-40, S - 3.1], [-40, S + 3.3], [-71.4, S + 3.4]]) { const y = K.fl(q[0], q[1]); K.cyl(q[0], y, q[1], 0.26, 0.26, 1.1, 8, 0xc9c4b0); K.tube([q[0], y + 1.2, q[1]], [q[0] - 0.55, y + 1.45, q[1]], 0.36, 0.46, 8, 0xc9c4b0, 1); K.solid(q[0] - 0.3, q[0] + 0.3, y, y + 1.5, q[1] - 0.3, q[1] + 0.3); }
        for (const q of [[-70, -86.6], [-80, -83], [-32, -27], [-20, -24.6]]) K.rope([q[0], Q + 0.45, 86.9], [q[1], D + 1 + (q[1] < -70 ? 2.2 : 0), S - (q[1] < -80 ? 1.5 : 5.6)], 0.5, 0.09, 0xa09068, 6);
      });
      /* 현문 다리 둘 */
      for (const x of [-66.5, -39.4]) { K.steps(x, 87.86, 's', Q, D, 1.9, 0x8b9294); tx(T.plaster, () => { for (const s of [-1, 1]) { K.beam([x + s * 0.95, Q + 0.95, 87.8], [x + s * 0.95, D + 0.95, 89.7], 0.06, C.YEL); B(x + s * 0.95, Q + 0.5, 87.8, 0.06, 1, 0.06, C.YEL, false); } }); }
      /* 선교: 세 층짜리 살림집 */
      const H = K.bld({ x: -32.4, z: S, y: D + 0.03, w: 12, d: 9, n: 3, h: 2.75, wall: 0xd2d1c6, base: 0xc6c5ba, trim: 0x55707a, floor: 0x5f6f68, tex: T.plaster, use: ['boat', 'boat', 'boat'], stair: 'nw', doors: [{ s: 'w', c: 1.6, w: 1.2 }, { s: 'e', c: 0, w: 1.2 }, { s: 's', f: 2, c: 3.4, w: 1.2 }, { s: 'n', f: 2, c: 3.8, w: 1.2 }, { s: 'e', f: 1, c: 1.5, w: 1.2 }], win: { w: 1.5, h: 0.95, sill: 1.05, gap: 4 }, loot: 1, tier: 2, extras: false, canopy: false, roofC: 0x55707a, parapet: 0.8 });
      const w3 = H.floorY(2) - 0.06, w2 = H.floorY(1) - 0.06;
      tx(T.plaster, () => {
        for (const s of [-1, 1]) { B(-29, w3 - 0.08, S + s * 5.9, 5, 0.16, 2.8, 0x6d7a7c); K.ceil(-29, w3 - 0.16, S + s * 5.9, 5, 2.8, 0x8f9a9a); K.beam([-30.9, w3 - 0.1, S + s * 7.1], [-30.9, w3 - 2.2, S + s * 4.6], 0.12, 0xc9c4b0); K.beam([-27.1, w3 - 0.1, S + s * 7.1], [-27.1, w3 - 2.2, S + s * 4.6], 0.12, 0xc9c4b0); B(-29, w3 + 0.5, S + s * 7.25, 5, 1.0, 0.08, 0xd2d1c6); }
        B(-25.2, w2 - 0.08, S + 1.5, 2.4, 0.16, 5, 0x6d7a7c); K.ceil(-25.2, w2 - 0.16, S + 1.5, 2.4, 5, 0x8f9a9a);
        B(-28.4, H.top + 1.9, S + 1.6, 2.6, 3.8, 2.2, HULLC); B(-28.4, H.top + 2.9, S + 1.6, 2.64, 0.7, 2.24, CRANE, false); K.cyl(-28.8, H.top + 3.8, S + 1.6, 0.4, 0.36, 1.1, 8, C.DARK); K.cyl(-27.9, H.top + 3.8, S + 1.6, 0.25, 0.22, 0.8, 7, C.DARK);
        K.tube([-36.6, H.top, S + 1], [-36.6, H.top + 5.6, S + 1], 0.14, 0.07, 6, 0xc9c4b0); B(-36.6, H.top + 3.6, S + 1, 0.2, 0.18, 2.4, 0xe0e0d8, false); B(-36.6, H.top + 4.7, S + 1, 0.08, 0.08, 3, 0xc9c4b0, false); K.cyl(-34.6, H.top, S + 3, 0.1, 0.1, 1.0, 6, 0xc9c4b0); K.ball(-34.6, H.top + 1.4, S + 3, 0.5, 0xdedfd8);
      });
      tx(T.steel, () => {                                    // 조타실 창 띠, 챙, 층마다 두른 색 띠
        const y = w3 + 1.525, GL = 0x18232a, ctr = [-32.4, y, S], v = (z0, z1) => K.face(ctr, [-38.43, y - 0.475, z0], [-38.43, y - 0.475, z1], [-38.43, y + 0.475, z1], [-38.43, y + 0.475, z0], GL), u = (x0, x1, s) => K.face(ctr, [x0, y - 0.475, S + s * 4.53], [x1, y - 0.475, S + s * 4.53], [x1, y + 0.475, S + s * 4.53], [x0, y + 0.475, S + s * 4.53], GL);
        v(S - 4.4, S - 3.12); v(S - 1.38, S + 1.38); v(S + 3.12, S + 4.4); for (const s of [-1, 1]) { u(-38.3, -36.27, s); u(-34.53, -30.2, s); }
        B(-38.9, w3 + 2.2, S, 1.1, 0.1, 9.6, 0x55707a, false); K.ceil(-38.9, w3 + 2.15, S, 1.1, 9.6, 0x3f5660);
        for (const s of [-1, 1]) K.face([-32.4, D + 1, S], [-38.4, D + 2.2, S + s * 4.54], [-26.4, D + 2.2, S + s * 4.54], [-26.4, D + 2.5, S + s * 4.54], [-38.4, D + 2.5, S + s * 4.54], CRANE);
      });
      for (const s of [-1, 1]) { K.rail(-31.5, S + s * 4.7, -31.5, S + s * 7.2, w3, 0xc9c4b0); K.rail(-26.5, S + s * 4.7, -26.5, S + s * 7.2, w3, 0xc9c4b0); }
      K.rail(-24.1, S - 1, -24.1, S + 4, w2, 0xc9c4b0); K.rail(-26.3, S - 1, -24.1, S - 1, w2, 0xc9c4b0); K.stair(-25, S + 7.6, 'n', w2 - 0.01, w2, 0.1, C.STEEL, false);
      K.ring(-38.5, D + 1.5, S - 1.4, 'w'); K.ring(-30, w3 + 0.55, S - 7.3, 'n');
      K.sign(-74.2, 5.55, S - 5.42, 'n', 4.4, 0.95, '가온 3호', { bg: null, fg: '#dedccf', wt: 900 }); K.sign(-51, 2.6, S - 6.06, 'n', 15, 1.7, '새바람 해운', { bg: null, fg: '#c9c8bc', wt: 900 }); K.sign(-51, 2.6, S + 6.06, 's', 15, 1.7, '새바람 해운', { bg: null, fg: '#c9c8bc', wt: 900 }); K.sign(-23.95, 2.9, S, 'e', 4.6, 1.3, '가온 3호', { bg: null, fg: '#dedccf', sub: '새바람' });
    })();

    /* ── 컨테이너 골목 ── 숫자는 쌓은 층, o는 양 끝이 열려 지나갈 수 있는 짐칸, x는 한쪽이 막힌 빈 짐칸 */
    const ROWS = [[-4.5, '21 o 1  '], [-1.95, '32 1 2  '], [8, '13 2 11 '], [10.55, '2 x2 3 1'], [20.5, '2  231 2'], [23.05, '1 o 21 3'], [33, ' 23 12 1'], [35.55, '11 x2 1 '], [45.5, ' 1 21 1 '], [48.05, ' 2 3 o 1']];
    let ci = 0;
    for (const q of ROWS) for (let i = 0; i < 8; i++) {
      const c = q[1][i], x = -66 + i * 6.4;
      if (c === ' ' || c === '0' || c === undefined) continue;
      if (c === 'o' || c === 'x') { K.cont(x, q[0], true, K.h(x, q[0]) - 0.02, BOX[ci++ % 7], { open: c === 'o' ? 1 : 2 }); if (ci % 2) K.loot(x + (c === 'x' ? 1.4 : 0.6), q[0], K.h(x, q[0]) + 0.1, 0); continue; }
      K.solid(x - 3.03, x + 3.03, K.h(x, q[0]) - 0.02, K.h(x, q[0]) - 0.02 + 2.61 * +c - 0.02, q[0] - 1.22, q[0] + 1.22); for (let l = 0; l < +c; l++) { ci += 1 + ((r() * 3) | 0); const ox = l ? (r() - 0.5) * 0.16 : 0; K.cont(x + ox, q[0], true, K.h(x, q[0]) - 0.02 + l * 2.61, BOX[ci % 7], { up: l > 0, reefer: ci % 7 === 4, solid: false }); if (l === +c - 1 && r() < 0.4) K.sign(x + ox, K.h(x, q[0]) + l * 2.61 + 1.45, q[0] + (r() < 0.5 ? 1.25 : -1.25), 's', 3.2, 0.8, ['누리해운', '새바람 해운', '큰섬물산', '한마루'][ci % 4], { bg: null, fg: '#d6d3c4' }); }
    }
    K.cont(-70.5, 15.2, false, K.h(-70.5, 15.2), BOX[0]); K.cont(-13.6, 27.6, false, Y, BOX[3]); K.cont(-13.6, 27.6, false, Y + 2.6, BOX[1], { up: true }); K.cont(-15.2, 57.5, true, Y, BOX[5], { open: 1 });
    /* 골목 바닥의 칸 줄과 구역 팻말: 어느 골목에 있는지 알 수 있다 */
    [-3.2, 9.3, 21.8, 34.3, 46.8].forEach((z, i) => {
      for (const s of [-1, 1]) K.paint(-43.6, z + s * 2.86, 52, 0.12, 0xb9b6a4); K.paint(-16.4, z, 0.16, 5.7, C.YEL);
      tx(T.steel, () => B(-16.4, K.h(-16.4, z) + 1.5, z, 0.12, 3.0, 0.12, C.DARK)); K.board(-16.3, K.h(-16.4, z) + 2.5, z, 'e', 0.95, 0.95, '가나다라마'[i], { bg: '#22455c', sub: '적치 구역' }); K.sign(-16.47, K.h(-16.4, z) + 2.5, z, 'w', 0.95, 0.95, '가나다라마'[i], { bg: '#22455c', sub: '나가는 곳' });
    });
    /* 골목 안의 낮은 엄폐와 오르는 발판 */
    for (const q of [[-56.5, 2.9, 1, 1.2], [-43, 4, 2, 1.4], [-30, 3, 0, 1.0], [-61, 14.7, 2, 1.3], [-37.4, 16.2, 1, 1.3], [-24.4, 14.4, 0, 1.1], [-51, 27.8, 0, 1.2], [-29, 28.6, 2, 1.3], [-63, 30, 1, 1.15], [-40.6, 40.6, 1, 1.3], [-22.6, 41, 2, 1.2], [-55, 40, 0, 1.1], [-46.6, 21.6, 1, 1.1], [-59.4, 34.2, 1, 1.2]]) K.pallet(q[0], q[1], q[2], q[3], r() < 0.5);
    for (const q of [[-49, 15.4, true], [-33.5, 29.5, true], [-18, 3.4, false], [-47, 40.6, true], [-68, 40, false]]) K.jersey(q[0], q[1], q[2]);
    /* 지게차 둘 */
    for (const q of [[-34, 15.6, 1], [-6, 50, -1]]) { const x = q[0], z = q[1], g = K.fl(x, z), s = q[2]; tx(T.plaster, () => { B(x, g + 0.62, z, 2.3, 0.75, 1.25, CRANE); B(x - s * 0.8, g + 1.15, z, 0.7, 0.4, 1.2, sh(CRANE, 0.8)); for (const a of [-1, 1]) { B(x + s * 1.3, g + 1.4, z + a * 0.4, 0.12, 2.6, 0.12, C.DARK, false); B(x + s * 1.9, g + 0.16, z + a * 0.35, 1.2, 0.06, 0.14, C.DARK, false); B(x + s * 0.4, g + 1.6, z + a * 0.55, 0.07, 1.3, 0.07, C.DARK, false); B(x - s * 0.7, g + 1.6, z + a * 0.55, 0.07, 1.3, 0.07, C.DARK, false); } B(x - s * 0.15, g + 2.26, z, 1.3, 0.08, 1.25, C.DARK, false); for (const a of [-0.75, 0.75]) for (const b of [-0.6, 0.6]) K.tube([x + a, g + 0.32, z + b - 0.1], [x + a, g + 0.32, z + b + 0.1], 0.32, 0.32, 7, C.RUBBER, 2); }); }
    K.mast(-72, 27.6, 17); K.mast(-14.5, 5.2, 17); K.mast(-30, 62, 15);

    /* ── 세관(세 층) ── */
    K.bld({ x: -27, z: -26, w: 16, d: 10, n: 3, h: 3.1, wall: 0xc4bda8, base: 0x6d7f86, trim: 0x3d5766, floor: 0x7d7a70, use: ['office', 'office', 'office'], doors: [{ s: 's', c: 3, w: 1.8, h: 2.3 }, { s: 'e', c: 1.5, w: 1.3 }], stair: 'nw', split: true, loot: 0, tier: 2, roofC: 0x5a5f5c, win: { w: 2.0, h: 1.3, gap: 5.2 } });
    K.loot(-22, -24.4); K.loot(-23, -23.4, Y + 3.2, 0); K.loot(-31.4, -23.6, Y + 6.3, 3);
    K.board(-30.6, Y + 2.95, -20.86, 's', 5.2, 0.75, '새바람항 세관', { bg: '#22455c', edge: '#cfcab6' }); K.board(-18.86, Y + 7.6, -26, 'e', 1.0, 3.4, '세관', { bg: '#22455c', key: 'port' });
    tx(T.plaster, () => { K.cyl(-34, Y + 9.3, -30, 0.08, 0.05, 5, 6, 0xc4c6c0); K.quad([-34, Y + 13.1, -30], [-31.4, Y + 12.9, -29.6], [-31.4, Y + 14.1, -29.6], [-34, Y + 14.2, -30], 0x3b6a86, true); });
    /* ── 해운 사무소(두 층) ── */
    K.bld({ x: -5.5, z: -20.5, w: 10, d: 9, n: 2, h: 3.0, wall: 0x7f9099, base: 0x5d6d76, trim: 0xcfcab8, floor: 0x7a6a56, use: ['office', 'office'], doors: [{ s: 's', c: 1.8, w: 1.4 }, { s: 'w', c: 1.6, w: 1.2 }], stair: 'nw', loot: 1, tier: 2, roofC: 0x4b5256, shop: 's', win: { w: 1.7, h: 1.25, gap: 4.2 } });
    K.board(-5.5, Y + 3.0, -15.86, 's', 5.6, 0.7, '새바람 해운', { bg: '#dcd7c4', fg: '#22384a' });
    /* ── 선원 숙소(세 층) ── */
    K.bld({ x: 3, z: -41.5, w: 24, d: 9, n: 3, h: 2.9, wall: 0xb8a184, base: 0x8a7460, trim: 0xd6d0c0, floor: 0x75695a, use: ['barracks', 'inn', 'inn'], doors: [{ s: 's', c: 4, w: 1.6 }, { s: 'e', c: 1.4, w: 1.2 }], stair: 'nw', split: true, loot: 0, tier: 2, roofC: 0x6a5a4c, win: { w: 1.5, h: 1.25, gap: 7 } });
    K.loot(11, -41); K.loot(-3, -40, Y + 2.95); K.loot(10, -42.4, Y + 5.85);
    K.board(7, Y + 2.95, -36.86, 's', 4.4, 0.7, '선원 숙소', { bg: '#5a3f2c' });
    tx(T.plaster, () => { for (let i = 0; i < 6; i++) if (i !== 2) { const x = -7.4 + i * 3.6, y = Y + (i % 2 ? 6.7 : 3.8); B(x, y + 0.55, -36.7, 1.4, 0.9, 0.05, [0xb9b2a0, 0x4f6a7a, 0xa07a3a][i % 3], false); } });      // 창밖에 넌 빨래와 이불

    /* ── 긴 하역 창고 1·2 ── */
    K.bld({ x: 30, z: -19.5, w: 40, d: 14, n: 1, h: 6.2, wall: 0x9c8a62, base: 0x9c8a62, trim: 0x4f5456, floor: 0x84827a, tex: T.ribbed, roof: 'gable', rh: 2.6, roofC: 0x5a6266, use: 'store', furnish: false, loot: 0, chimney: false, doors: [{ s: 's', c: -11, w: 4.6, h: 4.6 }, { s: 's', c: 9, w: 4.6, h: 4.6 }, { s: 'e', c: 1.5, w: 3.4, h: 3.6 }, { s: 'n', c: 0, w: 1.4 }], win: { w: 3.0, h: 0.9, sill: 4.5, gap: 8, sides: 'ns' } });
    K.bld({ x: 33, z: 13, w: 36, d: 14, n: 1, h: 6.0, wall: 0x4f6f78, base: 0x4f6f78, trim: 0xb9b4a2, floor: 0x84827a, tex: T.ribbed, roof: 'gable', rh: 2.4, roofC: 0x7a6a58, use: 'store', furnish: false, loot: 0, chimney: false, doors: [{ s: 'n', c: -8, w: 4.6, h: 4.4 }, { s: 'n', c: 10, w: 4.6, h: 4.4 }, { s: 's', c: 0, w: 4.0, h: 4.2 }, { s: 'w', c: 2, w: 1.4 }], win: { w: 3.0, h: 0.9, sill: 4.4, gap: 8, sides: 'ns' } });
    K.sign(30, Y + 5.55, -12.44, 's', 9, 1.0, '하역 창고 1', { bg: null, fg: '#26302f', wt: 900 }); K.sign(33.5, Y + 5.3, 5.95, 'n', 9, 1.0, '하역 창고 2', { bg: null, fg: '#d8d4c4', wt: 900 });
    /* 창고 안: 높은 선반, 짐 더미, 위층 사무실(내려다보는 자리) */
    const rack = (x, z, len, y, seed) => {                   // x 방향으로 놓인 세 단 선반(1.1 m 깊이). 밑단 사이로는 총알이 지난다
      const q = G.mulberry(seed);
      tx(T.plaster, () => { for (let i = 0; i <= 3; i++) for (const s of [-0.5, 0.5]) B(x - len / 2 + (i * len) / 3, y + 1.9, z + s, 0.09, 3.8, 0.09, 0x3f5a74, false); });
      tx(T.wood, () => { for (const h of [0.12, 1.45, 2.8]) { B(x, y + h, z, len, 0.09, 1.1, 0x8b6f4c, false); for (let u = -len / 2 + 0.55; u < len / 2 - 0.4; u += 1.05) if (q() < 0.68) { const w = 0.7 + q() * 0.25, hh = 0.5 + q() * 0.45; B(x + u, y + h + 0.05 + hh / 2, z, w, hh, 0.85, [0xa07c4c, 0x8f8a78, 0x5f7480, 0x9a6a44][(q() * 4) | 0], false); } } });
      K.solid(x - len / 2, x + len / 2, y, y + 1.0, z - 0.55, z + 0.55); K.solid(x - len / 2, x + len / 2, y + 1.4, y + 2.2, z - 0.55, z + 0.55); K.solid(x - len / 2, x + len / 2, y + 2.7, y + 3.4, z - 0.55, z + 0.55);
    };
    const loft = (x0, x1, z0, z1, y, sx, sz, dir, c) => {    // 창고 안 다락 사무실: 바닥판, 기둥, 난간, 층계
      const hy = y + 3.0; tx(T.wood, () => B((x0 + x1) / 2, hy - 0.08, (z0 + z1) / 2, x1 - x0, 0.16, z1 - z0, 0x7d6a52)); tx(T.plaster, () => { K.ceil((x0 + x1) / 2, hy - 0.16, (z0 + z1) / 2, x1 - x0, z1 - z0, 0x5a5a52); for (const x of [x0 + 0.2, x1 - 0.2]) for (const z of [z0 + 0.2, z1 - 0.2]) B(x, y + 1.42, z, 0.18, 2.84, 0.18, c); });
      K.stair(sx, sz, dir, y, hy, 1.1, 0x7d8486, c); return hy;
    };
    (function () {
      const pi = G.indoor(true), y = Y + 0.1;
      rack(24, -24.8, 9, y, 11); rack(36, -24.8, 9, y, 12); rack(29, -20.6, 8, y, 13); rack(40, -19.2, 6, y, 14);
      const hy = loft(10.4, 16.4, -26.2, -19.6, y, 20.08, -20.6, 'w', 0x6a5a3a);
      K.rail(16.35, -26, 16.35, -21.3, hy, 0x6a5a3a); K.rail(10.6, -19.65, 16.3, -19.65, hy, 0x6a5a3a);
      tx(T.wood, () => { B(12.2, hy + 0.38, -24.8, 1.6, 0.76, 0.8, 0x7a5c3c); B(11, hy + 0.95, -22, 0.5, 1.9, 1.4, 0x4f5a5c); }); K.loot(14.6, -23, hy, 3);
      for (const q of [[18, -16, 1, 1.4], [19.4, -16.4, 1, 1.1], [27, -15.4, 2, 1.5], [33.4, -15.2, 0, 1.2], [47.6, -24.6, 2, 1.6], [47.4, -23.2, 1, 1.2], [13, -14.6, 0, 1.2]]) K.pallet(q[0], q[1], q[2], q[3]);
      K.loot(45, -15.4);
      /* 창고 2: 구호물자를 부리다 만 자리. 짐칸 하나가 안에 들어와 있다 */
      rack(22, 18.6, 9, y, 21); rack(44.5, 18.6, 9, y, 22); K.cont(44.6, 13.2, true, y - 0.04, BOX[1], { open: 1, up: true });
      const hz = loft(15.4, 21, 6.4, 11.6, y, 24.68, 10.6, 'w', 0x4f5456); K.rail(20.95, 6.6, 20.95, 9.9, hz, 0xb9b4a2); K.rail(15.6, 11.55, 21, 11.55, hz, 0xb9b4a2); K.loot(17.4, 8.6, hz);
      for (const q of [[30, 9.4, 1, 1.3], [31.4, 9.2, 1, 1.0], [30.4, 14.2, 0, 1.2], [38.4, 13.4, 2, 1.5], [37, 18.4, 1, 1.2], [29, 18.6, 2, 1.4]]) K.pallet(q[0], q[1], q[2], q[3]);
      K.bags(34, 11.2, 9, 5); K.loot(33.6, 16.6); G.indoor(pi);
    })();

    /* ── 냉동 창고(두 층, 하역 턱) ── */
    K.bld({ x: 37, z: 35, w: 16, d: 12, n: 2, h: 3.9, wall: 0xb4bfc0, base: 0x9aa8ab, trim: 0x3d5766, floor: 0x8a8d88, tex: T.ribbed, use: ['store', 'work'], doors: [{ s: 'n', c: 2, w: 3.0, h: 3.0 }, { s: 'w', c: 2, w: 1.4 }], stair: 'sw', loot: 1, tier: 2, roofC: 0x62696b, win: { w: 1.6, h: 0.9, sill: 2.0, gap: 6.6, sides: 'nse' } });
    K.board(33.4, Y + 4.4, 28.86, 'n', 4.4, 0.75, '냉동 창고', { bg: '#dfe2dc', fg: '#22455c' });
    tx(T.plaster, () => { for (const x of [31.5, 34.5, 42]) { B(x, Y + 8.5, 36, 1.7, 1.1, 1.4, 0x9aa3a4); K.cyl(x, Y + 9.05, 36, 0.55, 0.55, 0.12, 10, C.DARK); } });
    /* ── 정비소 ── */
    K.bld({ x: -52, z: -43.5, w: 14, d: 11, n: 1, h: 4.8, wall: 0x7b4a38, base: 0x6d6258, trim: 0x3f4648, floor: 0x5f5d58, tex: T.ribbed, roof: 'shed', roofC: 0x6f777a, use: 'work', loot: 1, tier: 2, doors: [{ s: 's', c: -2.6, w: 4.2, h: 3.8 }, { s: 'e', c: 2, w: 1.3 }], win: { w: 2.0, h: 1.1, sill: 1.6, gap: 4.2 } });
    K.board(-48, Y + 4.0, -37.86, 's', 3.6, 0.75, '정비소', { bg: '#d8a12c', fg: '#1d1f20' });
    for (const q of [[-58.4, -36.2, 0x34465c], [-57.6, -36.4, 0x8e4630], [-58, -35.4, 0x34465c]]) K.drum(q[0], q[1], q[2]);
    K.wreck(-46.4, -35, 'e', 2, 0x5f7480); tx(T.plaster, () => { for (let i = 0; i < 4; i++) K.tube([-42.6, Y + 0.13 + i * 0.26, -41], [-42.6, Y + 0.36 + i * 0.26, -41], 0.5, 0.5, 9, C.RUBBER, 1); }); K.solid(-43, -42.2, Y, Y + 1.05, -41.4, -40.6);
    /* ── 구내식당 '닻'(옥상 자리) ── */
    K.bld({ x: 62, z: 8.4, w: 14, d: 10, n: 1, h: 3.3, wall: 0xc7b48c, base: 0x55707a, trim: 0xe0dac6, floor: 0x7a6a56, use: 'shop', shop: 'n', doors: [{ s: 'n', c: -3.6, w: 1.6 }, { s: 'e', c: -2, w: 1.3 }], stair: 'se', loot: 1, tier: 2, roofC: 0x7d6a52 });
    K.board(64, Y + 3.0, 3.26, 'n', 6, 0.75, '구내식당 닻', { bg: '#8a3f2c', sub: '새벽 네 시부터' });
    tx(T.wood, () => { for (const q of [[58, 5.8], [62.6, 5.6], [65.4, 9.6]]) { const y = Y + 3.34; B(q[0], y + 0.72, q[1], 1.5, 0.07, 0.8, 0x8a6a45, false); B(q[0], y + 0.35, q[1], 1.2, 0.7, 0.12, 0x6a4e34, false); K.solid(q[0] - 0.75, q[0] + 0.75, y, y + 0.76, q[1] - 0.4, q[1] + 0.4); for (const s of [-1, 1]) B(q[0], y + 0.42, q[1] + s * 0.75, 1.5, 0.06, 0.3, 0x8a6a45, false); } });
    /* ── 도선사 대기소(두 층, 옥상 망루)와 통선 잔교 ── */
    K.bld({ x: 63, z: 28.5, w: 9, d: 8, n: 2, h: 3.0, wall: 0xd0cfc4, base: 0xd0cfc4, trim: 0x2f5a78, floor: 0x6d6a60, use: ['office', 'office'], doors: [{ s: 'n', c: -1.4 }, { s: 'e', c: 1.6, w: 1.2 }], stair: 'sw', loot: 1, tier: 2, roofC: 0x2f5a78, win: { w: 1.9, h: 1.3, gap: 4.2 } });
    K.board(63.6, Y + 2.95, 24.36, 'n', 3.4, 0.6, '도선사 대기소', { bg: '#dfe2dc', fg: '#22455c' });
    K.plat(80, 41.5, 26, 3, 1.55, 0x8c8a80, T.wood); K.deck(66.6, 67, 40, 43, 2.7);
    for (const q of [[66.9, 2.55], [67.24, 2.3], [67.58, 2.05], [67.92, 1.8]]) { tx(T.concrete, () => B(q[0] - 0.2, q[1] - 0.8, 41.5, 0.42, 1.6, 3, 0x8a877d)); K.deck(q[0] - 0.4, q[0] + 0.05, 40, 43, q[1]); }
    for (const x of [74, 82, 91]) { K.bollard(x, 42.7, 1.55); tx(T.wood, () => { for (const z of [39.9, 43.1]) K.tube([x, -5, z], [x, 2.3, z], 0.2, 0.18, 7, 0x4a3a2c, 1); }); }
    K.boat(83, 44.4, 'e', 9.5, 3, 0x2c5a70, { water: true, fb: 1.6 }); K.loot(85.6, 44.55, undefined, 0); K.rope([82, 2, 42.7], [80, 1.5, 44.2], 0.2, 0.05, 0xa09068, 3); tx(T.concrete, () => K.lamp(91.6, 40.4, 'w'));

    /* ── 기름 탱크 셋과 방유벽 ── */
    tx(T.concrete, () => { for (const q of [[62, -33, 18.4, 0.3], [62, -14.6, 6.2, 0.3, -6.1], [62, -14.6, 6.2, 0.3, 6.1]]) B(q[0] + (q[4] || 0), Y + 0.5, q[1], q[2], 1.2, q[3], 0x8d8b82); for (const q of [[52.9, -23.8, 18.4], [71.1, -23.8, 18.4]]) B(q[0], Y + 0.5, q[1], 0.3, 1.2, q[2], 0x8d8b82); });
    tx(T.plaster, () => {
      for (const q of [[58, -27.6, 4.1, 7.2, 0xc3c2b6], [66.4, -26, 3.5, 6.0, 0xc3c2b6], [60, -18.8, 3.0, 4.6, 0xa8602e]]) {
        const g = K.h(q[0], q[1]); K.cyl(q[0], g - 0.4, q[1], q[2], q[2], q[3] + 0.4, 16, q[4]); K.cyl(q[0], g + q[3], q[1], q[2] + 0.06, 0.4, 0.6, 16, sh(q[4], 0.85)); K.cyl(q[0], g + q[3] * 0.5, q[1], q[2] + 0.05, q[2] + 0.05, 0.16, 16, sh(q[4], 0.7));
        const s = q[2] * 0.74, t = q[2] * 0.95; K.solid(q[0] - s, q[0] + s, g, g + q[3] + 0.2, q[1] - s, q[1] + s); K.solid(q[0] - t, q[0] + t, g, g + q[3] + 0.2, q[1] - q[2] * 0.36, q[1] + q[2] * 0.36); K.solid(q[0] - q[2] * 0.36, q[0] + q[2] * 0.36, g, g + q[3] + 0.2, q[1] - t, q[1] + t); K.foot(q[0] - q[2], q[0] + q[2], q[1] - q[2], q[1] + q[2]);
      }
      K.tube([60, Y + 0.5, -15.8], [60, Y + 0.5, -11.6], 0.14, 0.14, 7, 0x6d7478, 1); K.tube([66.4, Y + 0.5, -22.6], [66.4, Y + 0.5, -11.6], 0.14, 0.14, 7, 0x6d7478, 1); B(63.2, Y + 0.9, -11.4, 8, 1.8, 0.9, 0x55707a); K.beam([60.5, Y + 1.4, -11], [60.5, Y + 1.4, -10.9], 0.6, 0x22282c);
    });
    K.stair(63.2, -28.1, 'w', Y, Y + 0.01, 0.1, C.STEEL, false); K.board(62, Y + 1.3, -10.92, 's', 4, 0.6, '화기 엄금', { bg: '#d8a12c', fg: '#1d1f20', sub: '새바람항 급유소' }); K.loot(63.2, -22.6);

    /* ── 여객 대합실과 대피 승선장 ── 마지막 배를 기다리던 사람들의 자리 */
    K.bld({ x: 10, z: 70, w: 20, d: 9, n: 1, h: 3.6, wall: 0xc9c8bc, base: 0x55707a, trim: 0x3d5766, floor: 0x86847a, use: 'office', shop: 's', doors: [{ s: 'n', c: -5, w: 2.0, h: 2.4 }, { s: 'n', c: 5.4, w: 2.0, h: 2.4 }, { s: 'w', c: 0, w: 1.8, h: 2.4 }], stair: false, loot: 0, furnish: false, tier: 2, roofC: 0x3d5766, win: { w: 2.2, h: 1.5, sill: 0.8, gap: 3.4 } });
    K.board(10, Y + 3.15, 65.36, 'n', 7, 0.9, '여객 대합실', { bg: '#22455c', sub: '새바람 — 큰뭍 하루 두 번' });
    (function () {
      const pi = G.indoor(true), y = K.fl(10, 70);
      for (const z of [68.4, 71]) for (const x of [4, 9.4, 14.8]) { tx(T.plaster, () => { for (let i = 0; i < 5; i++) B(x - 1.4 + i * 0.7, y + 0.46, z, 0.6, 0.08, 0.5, 0x2f5a78, false); B(x, y + 0.75, z + 0.27, 3.4, 0.5, 0.06, 0x2f5a78, false); for (const s of [-1.3, 1.3]) B(x + s, y + 0.22, z, 0.08, 0.44, 0.5, C.DARK, false); }); K.solid(x - 1.7, x + 1.7, y, y + 0.95, z - 0.25, z + 0.3); }
      K.bags(6.7, 69.6, 4, 3); K.bags(12, 72.2, 6, 4); tx(T.wood, () => { B(18.6, y + 0.55, 70.6, 1.0, 1.1, 5, 0x7a5c3c); B(18.6, y + 1.13, 70.6, 1.15, 0.06, 5.1, 0x4a4f52, false); }); K.loot(12, 69.6); K.board(19.7, Y + 2.3, 70.6, 'w', 3.6, 0.8, '승선표', { bg: '#dfe2dc', fg: '#22455c' });
      G.indoor(pi);
    })();
    const tents = [[7.5, 32, 7, 5, true, 0xb6b29c, -1], [16.5, 33, 6, 5, true, 0xb6b29c, 1], [8, 43, 6, 5, true, 0x7f8a68, 0], [20.5, 45, 5, 7, false, 0xb6b29c, 0]];
    tents.forEach((q, i) => { K.tent(q[0], q[1], q[2], q[3], q[4], q[5], q[6]); const pi = G.indoor(true), g = K.fl(q[0], q[1]); tx(T.plaster, () => { for (let k = -1; k <= 1; k += 2) { const x = q[0] + (q[4] ? k * 1.5 : -1), z = q[1] + (q[4] ? 0.6 : k * 2); B(x, g + 0.42, z, q[4] ? 0.75 : 1.9, 0.1, q[4] ? 1.9 : 0.75, i % 2 ? 0x5f7480 : 0x8a8f78, false); B(x, g + 0.2, z, q[4] ? 0.6 : 1.7, 0.34, q[4] ? 1.7 : 0.6, 0x4a4f4c, false); K.solid(x - 0.4 * (q[4] ? 1 : 2.3), x + 0.4 * (q[4] ? 1 : 2.3), g, g + 0.48, z - 0.4 * (q[4] ? 2.3 : 1), z + 0.4 * (q[4] ? 2.3 : 1)); } }); G.indoor(pi); });
    K.loot(20.8, 44.6); K.board(3.9, Y + 1.5, 32, 'w', 2.2, 1.0, '구호소', { bg: '#dfe2dc', fg: '#22455c', sub: '진료 · 급수' });
    /* 줄 세우던 막음돌과 난간, 버려진 짐 */
    for (const q of [[1, 49, true], [4.4, 49, true], [13, 50.6, true], [16.4, 50.6, true], [1.5, 55, true], [8, 56.4, true], [11.4, 56.4, true], [-2.6, 36, false], [-2.6, 45, false], [26.5, 40, false]]) K.jersey(q[0], q[1], q[2]);
    K.rail(3.6, 52, 3.6, 64, Y, 0x8b9294, 1.0, 2.4); K.rail(6.8, 57.5, 6.8, 64, Y, 0x8b9294, 1.0, 2.4);
    K.bags(5.2, 54.5, 8); K.bags(1.2, 60.6, 12); K.bags(13, 54.4, 7); K.bags(22.6, 51.4, 9); K.bags(12.4, 38.2, 5);
    K.wreck(23, 58.6, 'w', 3, 0xb59a52); K.wreck(28.6, 48.8, 's', 1, 0xc9c8bc); K.wreck(-8, 60.6, 'e', 0, 0x6d7478); K.wreck(27.4, 25.4, 'e', 2, 0x4f6f78);
    tx(T.plaster, () => { for (const x of [-1.4, 6.2]) B(x, Y + 1.9, 62.6, 0.12, 3.8, 0.12, 0x8b9294, false); }); K.sign(2.4, Y + 3.2, 62.6, 'n', 7.4, 1.1, '최종 대피 승선장', { bg: '#dcd7c4', fg: '#7a2f22', sub: '가족과 손을 놓지 마십시오' }); K.sign(2.4, Y + 3.2, 62.62, 's', 7.4, 1.1, '최종 대피 승선장', { bg: '#dcd7c4', fg: '#7a2f22', sub: '가족과 손을 놓지 마십시오' });

    /* ── 계근대와 검문소 ── */
    tx(T.plaster, () => { B(-8, Y + 0.09, 14.5, 3.4, 0.18, 13, 0x5b6164); for (const s of [-1, 1]) B(-8 + s * 1.5, Y + 0.19, 14.5, 0.12, 0.03, 12.6, C.YEL, false); }); K.deck(-9.7, -6.3, 8, 21, Y + 0.18);
    K.wreck(-8, 15, 's', 2, 0xb0842f); K.bld({ x: -2.6, z: 14.5, w: 3.6, d: 4.2, n: 1, h: 2.8, wall: 0xc9c8bc, trim: 0x3d5766, use: 'office', furnish: false, stair: false, access: false, loot: 0, tier: 2, parapet: 0.2, extras: false, doors: [{ s: 'e', c: 0.6, w: 1.1 }], win: { w: 1.5, h: 1.1, sill: 1.0, gap: 2.2 } });
    K.board(-4.46, Y + 2.5, 14.5, 'w', 2.6, 0.5, '계근대', { bg: '#d8a12c', fg: '#1d1f20' }); tx(T.wood, () => B(-3.8, Y + 0.45, 13.4, 0.6, 0.9, 1.6, 0x7a5c3c));
    /* 서쪽 정문: 길 위의 문틀, 초소, 차단봉 */
    tx(T.plaster, () => { for (const z of [-30.4, -17.4]) B(-56, K.h(-56, z) + 2.9, z, 0.4, 5.8, 0.4, 0x3d5766); B(-56, Y + 5.7, -23.9, 0.5, 1.2, 13.4, 0x3d5766); K.ceil(-56, Y + 5.1, -23.9, 0.5, 13.4, 0x2d4756); B(-52.6, Y + 1.0, -18.9, 0.22, 0.12, 5.6, C.YEL, false); B(-52.6, Y + 0.55, -16.2, 0.4, 1.1, 0.4, 0x4a4f52); });
    K.sign(-56.28, Y + 5.7, -23.9, 'w', 9, 1.0, '새바람 항', { bg: null, fg: '#e6e1cf', wt: 900 }); K.sign(-55.72, Y + 5.7, -23.9, 'e', 9, 1.0, '안전 운항 · 다시 만납시다', { bg: null, fg: '#e6e1cf' });
    K.bld({ x: -50.2, z: -14.4, w: 3.4, d: 3.4, n: 1, h: 2.7, wall: 0x3d5766, trim: 0xcfcab8, use: 'office', furnish: false, stair: false, access: false, loot: 0, parapet: 0.2, extras: false, doors: [{ s: 's', c: 0, w: 1.1 }], win: { w: 1.6, h: 1.1, sill: 1.0, gap: 2.4 } });
    for (const q of [[-61, -17, true], [-64, -32.6, true], [-39, -7.8, true], [-66, -17.4, true]]) K.jersey(q[0], q[1], q[2]);
    /* 울타리 도막: 철망 기둥과 아래 담 */
    for (const q of [[-74, -38, 14, true], [-44, -32.4, 7, true], [-75.6, -20, 16, false]]) { K.stone(q[0], q[1], q[2], q[3], 0x8b8980, 0.7); tx(T.plaster, () => { for (let i = 0; i <= q[2]; i += 2) { const x = q[0] + (q[3] ? i : 0), z = q[1] + (q[3] ? 0 : i), g = K.h(x, z); B(x, g + 1.4, z, 0.07, 1.6, 0.07, C.STEEL, false); } }); }

    /* ── 소파블록 야적장과 뭍에 올린 배 ── */
    for (const q of [[26, -40.4, 1.25], [29.8, -39.6, 1.25], [33.4, -40.4, 1.25], [37, -39.6, 1.25]]) K.tetra(q[0], K.h(q[0], q[1]) + 0.62, q[1], q[2], r() * 2, 0x8d8b82);
    K.board(33, Y + 0.9, -36.4, 's', 2.6, 0.7, '소파블록 야적', { bg: '#dcd7c4', fg: '#33383b' }); K.cont(43, -56, true, K.h(43, -56), BOX[3], { open: 2 }); K.loot(41.4, -56, K.h(43, -56) + 0.12);
    /* 부표 정비장: 뭍에 올려 녹을 벗기던 뱃길 부표들. 멀리서도 보이고 몸을 가린다 */
    const buoy = (x, z, c, mark, no) => {
      const g = K.h(x, z), y = g + 0.5, a = 1.05;
      tx(T.wood, () => { for (const s of [-0.62, 0.62]) B(x + s, g + 0.22, z, 0.3, 0.5, 2.2, 0x6a5236, false); });
      tx(T.plaster, () => {
        K.cyl(x, y, z, a * 0.72, a, 0.35, 10, 0x6d4634); K.cyl(x, y + 0.35, z, a, a, 0.75, 10, c); K.cyl(x, y + 1.1, z, a, 0.42, 0.4, 10, sh(c, 0.9));
        for (let i = 0; i < 4; i++) { const t = i * 1.5708 + 0.785, p = (r0, h) => [x + Math.cos(t) * r0, y + h, z + Math.sin(t) * r0], q = (r0, h) => [x + Math.cos(t + 1.5708) * r0, y + h, z + Math.sin(t + 1.5708) * r0]; K.beam(p(0.6, 1.35), p(0.26, 3.4), 0.09, c); K.beam(p(0.43, 2.4), q(0.43, 2.4), 0.06, c); }
        B(x, y + 3.45, z, 0.62, 0.1, 0.62, C.DARK, false); K.cyl(x, y + 3.5, z, 0.16, 0.14, 0.4, 7, 0xe8e2c4);
        if (mark === 1) K.cyl(x, y + 4.0, z, 0.34, 0.02, 0.6, 7, C.DARK); else if (mark === 2) { K.ball(x, y + 4.2, z, 0.24, C.DARK); K.ball(x, y + 4.7, z, 0.24, C.DARK); } else B(x, y + 4.2, z, 0.44, 0.5, 0.44, C.DARK, false);
      });
      K.solid(x - 0.85, x + 0.85, g, y + 1.4, z - 0.85, z + 0.85); K.solid(x - 0.35, x + 0.35, y + 1.4, y + 3.9, z - 0.35, z + 0.35); K.sign(x, y + 0.72, z + a * 0.97 + 0.03, 's', 0.8, 0.5, no, { bg: null, fg: '#1d1f20', wt: 900 });
    };
    buoy(27, -52, C.YEL, 2, '3'); buoy(31.4, -50.2, 0x55707a, 1, '7'); buoy(35.4, -52.6, 0xb5b3a8, 3, '4'); buoy(39.4, -48.4, C.YEL, 1, '9'); buoy(24.6, -46.4, 0x55707a, 2, '1');
    K.board(33, Y + 1.5, -57.6, 's', 3.4, 0.8, '항로 부표 정비', { bg: '#22455c', sub: '번호 확인 후 반출' }); tx(T.steel, () => { for (const x of [31.6, 34.4]) B(x, Y + 0.75, -57.7, 0.1, 1.6, 0.1, C.DARK, false); });
    tx(T.steel, () => { for (let i = 0; i < 4; i++) K.tube([44.6, Y + 0.24 + (i === 3 ? 0.4 : 0), -52.4 + (i % 3) * 0.5 + (i === 3 ? 0.25 : 0)], [48.6, Y + 0.24 + (i === 3 ? 0.4 : 0), -52.4 + (i % 3) * 0.5 + (i === 3 ? 0.25 : 0)], 0.24, 0.24, 7, 0x7a5a48, 2); }); K.solid(44.6, 48.6, Y, Y + 0.85, -52.7, -51.1); K.pallet(30.2, -46, 2, 1.3); K.drum(34.6, -46.2, 0xb5b3a8); K.drum(35.3, -46, 0x55707a);
    /* 숙소 뒤 족구장: 금과 그물, 앉는 자리 */
    (function () { const x = 2, z = -54.4, c = 0xcfccbc; for (const s of [-1, 1]) { K.paint(x, z + s * 3.4, 15, 0.1, c); K.paint(x + s * 7.5, z, 0.1, 6.9, c); K.paint(x + s * 3.2, z, 0.1, 6.8, c); } tx(T.steel, () => { for (const s of [-1, 1]) B(x, Y + 0.6, z + s * 3.7, 0.1, 1.2, 0.1, C.STEEL); }); K.fine(() => { for (const h of [0.45, 0.7, 0.95, 1.15]) K.rope([x, Y + h, z - 3.7], [x, Y + h, z + 3.7], 0.05, h > 1 ? 0.07 : 0.03, h > 1 ? 0xdcdcd2 : 0x55585a, 3); }); tx(T.wood, () => { for (const u of [-5, 0, 5]) { B(x + u, Y + 0.44, -49.6, 2.6, 0.08, 0.42, 0x86684a, false); for (const e of [-1, 1]) B(x + u + e, Y + 0.2, -49.6, 0.1, 0.42, 0.36, C.DARK, false); K.solid(x + u - 1.3, x + u + 1.3, Y, Y + 0.48, -49.8, -49.4); } }); K.ball(5.6, Y + 0.2, -51.4, 0.12, 0xdcdcd2); })();
    const bx = -26, bz = -48;                                // 받침에 올린 고깃배: 밑으로 지나다닐 수 있다
    tx(T.wood, () => { for (const z of [-5, -1.6, 1.8, 4.6]) { B(bx, Y + 0.75, bz + z, 0.6, 1.5, 0.5, 0x6a5236); for (const s of [-1, 1]) { K.beam([bx + s * 2.3, Y, bz + z], [bx + s * 1.3, Y + 2.2, bz + z], 0.18, 0x6a5236); } } });
    K.boat(bx, bz, 's', 14, 4.2, 0x7a3a2c, { y: Y + 1.5, fb: 1.5 }); K.stair(bx + 3.2, bz + 4.4, 'n', Y, Y + 3.0, 0.9, 0x86684a, false); tx(T.wood, () => B(bx + 2.5, Y + 2.95, bz + 0.2, 2.2, 0.1, 1.6, 0x86684a)); K.loot(bx, bz + 3.4, Y + 3.0, 0);
    K.drum(bx - 3.4, bz + 3, 0x55707a); K.pallet(bx - 3.6, bz - 2, 1, 1.0); K.net(bx + 4.8, bz - 3, 1.1);
    /* 변전 상자, 드럼통, 쓰레기통 */
    tx(T.plaster, () => { B(-14.6, Y + 1.0, -42, 2.6, 2.0, 1.8, 0x5c6f52); B(-14.6, Y + 1.2, -41.06, 1.0, 1.4, 0.05, 0x46563e, false); B(-14.4, Y + 0.65, -17.6, 2.4, 1.3, 1.2, 0x2c5a48); B(-14.4, Y + 1.34, -17.6, 2.5, 0.08, 1.3, 0x22463a, false); });
    K.sign(-14.6, Y + 1.5, -41.03, 's', 0.6, 0.5, '고압', { bg: '#d8a12c', fg: '#1d1f20' }); for (const q of [[17.6, 23.4], [18.3, 23.6], [51.6, 22], [53, -10.6], [53.7, -10.4], [-20, 60.6]]) K.drum(q[0], q[1], r() < 0.5 ? 0x34465c : 0x8e4630);
    /* 어판장: 기둥과 지붕뿐인 경매장. 어상자 줄이 허리 높이의 엄폐가 되고, 하늘에서는 안이 안 보인다 */
    function fishHall(x, z) {
      const w = 19, d = 10, e = 3.5, h = 1.6, g = Y, q = G.mulberry(515);
      tx(T.steel, () => {
        for (const a of [-1, -0.34, 0.34, 1]) for (const b of [-1, 1]) B(x + (a * (w - 1)) / 2, g + e / 2, z + (b * (d - 1.2)) / 2, 0.24, e, 0.24, 0x55707a);
        for (const a of [-1, -0.34, 0.34, 1]) { const u = x + (a * (w - 1)) / 2; K.beam([u, g + e - 0.1, z - d / 2 + 0.6], [u, g + e - 0.1, z + d / 2 - 0.6], 0.16, 0x47545a); for (const b of [-1, 1]) K.beam([u, g + e - 0.1, z + b * 2.2], [u, g + e + h * 0.5, z + b * 2.4], 0.1, 0x47545a); }
      });
      tx(T.ribbed, () => { for (const b of [-1, 1]) K.quad([x - w / 2, g + e, z + (b * d) / 2], [x + w / 2, g + e, z + (b * d) / 2], [x + w / 2, g + e + h, z], [x - w / 2, g + e + h, z], b > 0 ? 0x5f8a92 : 0x557c84, true); for (const a of [-1, 1]) K.quad([x + (a * w) / 2, g + e, z - d / 2], [x + (a * w) / 2, g + e, z + d / 2], [x + (a * w) / 2, g + e + h, z], [x + (a * w) / 2, g + e + h, z], 0xb4b6ae, true); });
      for (let i = 0; i < 4; i++) { const v = (d / 2) * (1 - i / 4); K.solid(x - w / 2, x + w / 2, g + e + (i ? h * (i - 0.4) / 4 : -0.05), g + e + (h * (i + 0.6)) / 4, z - v, z + v); }
      K.foot(x - w / 2, x + w / 2, z - d / 2, z + d / 2); K.paint(x, z, w - 1.6, d - 1.8, 0x6d7a7c); for (const v of [-1.5, 1.5]) K.paint(x, z + v, w - 1.6, 0.1, 0xb9b6a4, Y + 0.012);
      /* 어상자: 두세 단씩 줄지어 쌓였다 */
      const FC = [0x3f6f9a, 0xb98a2c, 0x4f7a80, 0xb4b6ae];
      tx(T.plaster, () => { for (const p of [[-6.6, -2.8, 4], [-1.6, -2.9, 3], [4.6, -2.7, 4], [-5.2, 0.1, 3], [1.4, 0.2, 4], [6.6, 0.0, 2], [-3.4, 3.0, 4], [3.6, 2.9, 3]]) { let hi = 0; for (let i = 0; i < p[2]; i++) { const n = 1 + ((q() * 3) | 0), cx = x + p[0] + (i - (p[2] - 1) / 2) * 0.86, c = FC[(q() * 4) | 0], H = n * 0.3; hi = Math.max(hi, H); B(cx, g + H / 2, z + p[1], 0.8, H, 0.56, c, false); if (n < 3) K.paint(cx, z + p[1], 0.66, 0.42, n === 1 ? 0xb9c4c8 : 0x2a3034, g + H - 0.012); } K.solid(x + p[0] - p[2] * 0.43, x + p[0] + p[2] * 0.43, g, g + hi, z + p[1] - 0.28, z + p[1] + 0.28); } });
      tx(T.steel, () => { B(x + 8.2, g + 0.5, z + 3.0, 1.0, 1.0, 0.8, 0x8b9294); B(x + 8.2, g + 1.35, z + 3.3, 0.7, 0.6, 0.12, 0xdcdcd2, false); B(x - 8.3, g + 0.55, z + 2.6, 0.9, 1.1, 1.8, 0x3a5f6a); });
      K.board(x, g + e + 0.1, z - d / 2 - 0.06, 'n', 6, 0.8, '새바람 어판장', { bg: '#22455c', sub: '경매 새벽 다섯 시' }); K.board(x - w / 2 - 0.06, g + e + 0.15, z, 'w', 3, 0.6, '어판장', { bg: '#22455c' }); K.loot(x + 0.4, z - 1.3); K.loot(x - 7.6, z + 1.0);
    }
    /* 컨테이너를 실은 채 멈춘 트레일러 */
    K.wreck(5.6, 5.4, 'w', 4, 0x3f6f9a); K.cont(6.0, 5.4, true, Y + 1.16, BOX[0], { up: true });
    /* 마당의 칠: 주차 칸, 계근대 앞 멈춤 줄, 기름 얼룩, 창고 벽의 큰 번호 */
    for (let i = 0; i < 5; i++) K.paint(3.4 + i * 3.1, 14, 0.12, 5.2, 0xb9b6a4); K.paint(9.6, 16.6, 12.5, 0.12, 0xb9b6a4); K.paint(-8, 6.2, 3.6, 0.4, 0xb9b6a4); for (const s of [-1, 1]) K.paint(-8 + s * 2.4, 14.5, 0.12, 17, C.YEL);
    for (const q of [[12.6, 13.4, 2.0, 1.4], [18.6, -7.6, 2.6, 1.2], [-46, -33, 2.4, 1.6], [24, 26.8, 1.8, 1.5], [-31, 17.6, 1.6, 1.2], [54, 24, 1.4, 1.8], [38, 26.6, 3.2, 1.1]]) K.stain(q[0], q[1], q[3] * 0.62, 0x74726a, q[0]);
    for (const q of [[14.93, 9.6, 'w', '2', '#d8d4c4'], [9.93, -20.6, 'w', '1', '#3a4244'], [51.07, 13, 'e', '2', '#d8d4c4']]) K.sign(q[0], Y + 3.3, q[1], q[2], 3.4, 3.4, q[3], { bg: null, fg: q[4], wt: 900 });
    /* 길가: 짐차와 트레일러, 가로등, 차가 설 자리 */
    K.wreck(18, -9.6, 'e', 2, 0xc3c2b6); K.cont(50.6, -10.2, true, Y + 0.02, BOX[5], { open: 2 }); K.pallet(6.4, -30, 1, 1.2); K.pallet(12, -31.6, 2, 1.4); K.jersey(-1, -31, true); K.crate(17, -33, 1.2, false); K.pallet(52, 19, 1, 1.3); K.pallet(23, 24.6, 2, 1.4); K.jersey(46, 23.4, true); K.pallet(47.6, 28, 0, 1.1); K.pallet(54, 33, 2, 1.4); K.jersey(52, 42, false); K.net(54.6, 50.4, 1.3, 0x4a5f50, 5); K.net(30.8, 61, 1.1, 0x5a4a3a, 4); K.crate(29.2, 55.4, 1.3, true); fishHall(42.4, 52.6);
    for (const q of [[-33, -10.2, 's'], [8, -8.6, 's'], [40, 1, 'n'], [72, 0.6, 'n'], [0.4, 27, 'e'], [30, 62, 'n']]) K.lamp(q[0], q[1], q[2]);
    K.car(10.6, 14, 0); K.car(2.6, -11.6, 1.5708); K.car(-25, 57.6, 1.5708); K.car(56, 38, 0);

    /* ── 방파제 ── 소파블록이 감싼 길 끝에 등이 서 있다 */
    K.plat(4, 119, 5, 64, 2.2, 0x908e85); K.foot(1.5, 6.5, 88, 151);
    tx(T.concrete, () => { for (let i = 0; i < 9; i++) if (i !== 3 && i !== 6) B(1.85, 2.7, 94 + i * 6.2, 0.6, 1.0, 4.4, 0x85837a); });
    for (let i = 0; i < 10; i++) { K.tetra(-0.5 - r() * 0.9, 0.5 + r() * 0.5, 94 + i * 6.1, 1.35, r() * 2, i % 3 ? 0x85837a : 0x77766d, 4); if (i % 3 === 1) K.tetra(8.2 + r(), 0.2 + r() * 0.4, 94 + i * 6.1, 1.2, r() * 2, 0x7d7b72, 4); }
    tx(T.plaster, () => { K.cyl(4, 2.2, 147.4, 1.5, 1.35, 0.8, 12, 0x6d6b64); K.cyl(4, 3.0, 147.4, 1.15, 0.95, 2.0, 12, 0xd6d4c8); K.cyl(4, 5.0, 147.4, 0.95, 0.85, 1.4, 12, CRANE); K.cyl(4, 6.4, 147.4, 0.85, 0.8, 1.0, 12, 0xd6d4c8); });
    tx(T.plaster, () => { K.cyl(4, 7.4, 147.4, 1.3, 1.3, 0.12, 12, C.DARK); K.cyl(4, 7.52, 147.4, 0.5, 0.5, 0.9, 8, 0xe8e0b8); K.cyl(4, 8.42, 147.4, 0.75, 0.1, 0.5, 8, CRANE); }); K.solid(2.9, 5.1, 2.2, 7.6, 146.3, 148.5);
    K.loot(4, 149.9, undefined, 3); K.loot(3.6, 122); for (const z of [100, 113, 131]) { K.bollard(6, z, 2.2); } K.pallet(4.6, 108, 1, 1.1); K.pallet(3.4, 137, 2, 1.2); K.crate(4.4, 128.6, 1.1, false);
    for (let i = 0; i < 9; i++) { const a = [[60, 58], [64, 55], [54, 64], [48, 71], [43, 78], [70, 51], [78, 36], [82, 31], [87, 24]][i]; K.tetra(a[0], K.h(a[0], a[1]) + 0.55, a[1], 1.15 + r() * 0.2, r() * 2, 0x807e75, 4); }
    G.tex(prev);
  });
})();
