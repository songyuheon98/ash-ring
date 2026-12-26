/* 잿빛 고리 · places6 — 섬 한가운데 위에 뜬 수송 비행선. 아래 갑판은 모두 모이는 출격 대기실, 북쪽 상갑판은 개인 대기실 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, Y = G.DROP, HB = Y + 3.4;
  const STEEL = 0x4a5258, DARK = 0x2c3136, RAIL = 0xd9dbd6, EMBER = 0xf2542d, PAINT = 0x5d676e, PLANK = 0xa98a62, CRATE = 0xa8834f;
  /* y: 갑판 윗면, by: 상갑판 윗면. spawn: 대기실에서 서는 자리, home: 개인 대기실에서 캐릭터가 서는 자리 */
  G.SHIP = { y: Y, by: HB, hx: 8, z0: -17, z1: 13, spawn: [0, Y, 3], home: [0, HB, -19.7], board: [0, Y + 1.72, -10.33] };

  /* 난간: 기둥은 2 m마다, 가로대 둘, 발막이 판. 넘어가지 못하게 막는 얇은 벽을 같이 세운다 */
  function rail(x0, z0, x1, z1, y) {
    const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = ax ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.round(L / 2));
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (let i = 0; i <= n; i++) G.box(x0 + ((x1 - x0) * i) / n, y + 0.56, z0 + ((z1 - z0) * i) / n, 0.07, 1.12, 0.07, RAIL, false);
    for (const h of [0.58, 1.1]) G.box(mx, y + h, mz, ax ? L : 0.05, 0.05, ax ? 0.05 : L, RAIL, false);
    G.box(mx, y + 0.1, mz, ax ? L : 0.03, 0.2, ax ? 0.03 : L, DARK, false);
    G.solid(mx - (ax ? L / 2 : 0.06), mx + (ax ? L / 2 : 0.06), y, y + 1.15, mz - (ax ? 0.06 : L / 2), mz + (ax ? 0.06 : L / 2));
  }
  function crate(x, y, z, s) { const p = G.tex(T.wood); G.box(x, y + s / 2, z, s, s, s, CRATE); G.tex(p); }
  function drum(x, y, z, c) { G.cyl(x, y, z, 0.29, 0.29, 0.88, 10, c); G.solid(x - 0.27, x + 0.27, y, y + 0.88, z - 0.27, z + 0.27); }

  function hull() {
    G.tex(T.steel);                                          // 선체: 아래로 갈수록 좁아진다
    G.box(0, Y - 0.36, -2, 16, 0.6, 30, STEEL, false); G.box(0, Y - 1.4, -2, 12.5, 1.5, 26, DARK, false); G.box(0, Y - 2.5, -2, 7.5, 0.8, 19, 0x23272b, false);
    G.solid(-8, 8, Y - 0.66, Y, -17, 13);
    G.tex(T.roof); G.box(0, Y - 0.03, -2, 15.9, 0.06, 29.9, PAINT, false);     // 칠이 벗겨진 갑판 바닥
    G.tex(T.steel);
    for (const s of [-1, 1]) G.box(s * 7.72, Y + 0.012, -2, 0.45, 0.02, 29.9, EMBER, false);      // 가장자리 경고 띠
    G.box(0, Y + 0.012, 12.75, 15, 0.02, 0.45, EMBER, false);
    G.tex(T.roof); G.cyl(0, Y - 0.006, 3, 2.7, 2.7, 0.02, 28, 0xdfe6e3); G.cyl(0, Y + 0.002, 3, 2.44, 2.44, 0.02, 28, PAINT); G.tex(T.steel);   // 집결 원
    G.box(0, Y + 0.014, 6.4, 11, 0.02, 0.14, 0xdfe6e3, false);                                    // 사격선
    rail(-7.9, 12.9, 7.9, 12.9, Y); rail(-7.9, -16.9, -7.9, 12.9, Y); rail(7.9, -5.6, 7.9, 12.9, Y); rail(-7.9, -16.9, 7.9, -16.9, Y); rail(7.9, -16.9, 7.9, -10.6, Y);
  }

  /* 상갑판(개인 대기실): 나무 바닥, 기둥 넷, 난간, 동쪽 계단 */
  function upper() {
    G.tex(T.steel); G.box(0, HB - 0.2, -13.75, 16, 0.22, 6.5, STEEL, false);
    G.solid(-8, 8, HB - 0.31, HB, -17, -10.5);
    G.tex(T.wood); G.box(0, HB - 0.045, -13.75, 15.9, 0.09, 6.4, PLANK, false);
    G.tex(T.steel);
    for (const x of [-7.6, 7.6]) for (const z of [-16.7, -10.8]) G.box(x, Y + 1.55, z, 0.3, 3.1, 0.3, DARK);
    G.box(0, HB - 0.36, -10.6, 16, 0.1, 0.22, DARK, false);                                       // 처마 보
    rail(-7.9, -16.9, -0.8, -16.9, HB); rail(0.8, -16.9, 7.9, -16.9, HB); rail(-7.9, -16.9, -7.9, -10.6, HB); rail(7.9, -16.9, 7.9, -10.6, HB); rail(-7.9, -10.6, 5.9, -10.6, HB);
    G.tex(T.wood); G.box(0, HB - 0.07, -18.9, 1.4, 0.14, 3.8, PLANK);                             // 난간 밖으로 내민 도약대(개인 대기실에서 캐릭터가 서는 곳)
    G.tex(T.steel); G.box(0, HB - 0.21, -17.7, 1.7, 0.14, 0.22, DARK, false); G.box(0, HB + 0.008, -20.55, 1.4, 0.016, 0.3, EMBER, false);
    for (const s of [-1, 1]) G.box(s * 0.74, HB - 0.2, -18.6, 0.08, 0.12, 3.2, DARK, false);
    for (let i = 0; i < 10; i++) {                                                               // 계단 열 단(한 단 34 cm)
      const h = (i + 1) * 0.34, z = -5.8 - (i + 0.5) * 0.47;
      G.box(6.9, Y + h / 2, z, 1.8, h, 0.47, i % 2 ? STEEL : 0x565f66);
      G.box(6.9, Y + h + 0.006, z + 0.2, 1.8, 0.012, 0.06, EMBER, false);
    }
    G.box(7.92, Y + 2.28, -8.1, 0.07, 4.56, 5.0, STEEL);                                          // 계단 바깥벽
    G.box(5.97, Y + 0.85, -6.5, 0.06, 1.7, 1.5, STEEL, false);
  }

  /* 갑판 위 물건: 명단판을 거는 칸막이, 격납 구역의 컨테이너와 상자, 훈련용 엄폐물, 깃대 */
  function props() {
    G.tex(T.steel);
    G.box(0, Y + 1.55, -10.5, 6.2, 3.1, 0.22, 0x3a4046);                                          // 명단판 칸막이
    G.box(0, Y + 3.0, -10.36, 6.0, 0.08, 0.08, EMBER, false);
    G.box(-4.7, Y + 1.3, -14.9, 6.1, 2.6, 2.44, 0x2f5d8a);                                        // 격납 구역 컨테이너
    G.tex(T.roof); drum(4.2, Y, -15.6, 0xb03a2e); drum(4.9, Y, -15.9, 0x2f5d8a); drum(4.5, Y, -14.9, 0x3f6b3a);
    crate(2.6, Y, -15.4, 1.1); crate(2.5, Y + 1.1, -15.5, 0.8); crate(1.3, Y, -15.6, 0.9);
    crate(-6.3, Y, 0.2, 1.1); crate(-6.25, Y, 1.4, 1.1); crate(-6.3, Y + 1.1, 0.8, 0.9); crate(6.3, Y, 8.4, 1.0); crate(-5.6, Y, 9.6, 1.2);
    G.tex(T.concrete);
    G.box(3.2, Y + 0.55, 1.2, 2.6, 1.1, 0.4, 0x8a8f8a); G.box(-2.6, Y + 0.7, -3.6, 0.4, 1.4, 2.4, 0x8a8f8a);   // 낮은 엄폐벽 둘
    G.tex(T.wood);                                                                               // 사격선 앞 탁자
    G.box(-3.6, Y + 0.86, 5.6, 2.2, 0.07, 0.8, 0x8a6a45); for (const o of [-1, 1]) G.box(-3.6 + o * 0.95, Y + 0.42, 5.6, 0.08, 0.84, 0.7, 0x6a5238, false);
    G.solid(-4.7, -2.5, Y, Y + 0.9, 5.2, 6.0);
    G.tex(T.steel);
    G.box(-3.9, Y + 0.95, 5.6, 0.5, 0.1, 0.24, 0x5f7d4a, false); G.box(-3.2, Y + 0.97, 5.55, 0.34, 0.14, 0.2, 0xc9b25a, false);   // 탄 상자
    G.box(7.3, HB + 3.4, -16.4, 0.07, 6.8, 0.07, RAIL, false); G.box(6.78, HB + 6.3, -16.4, 0.95, 0.6, 0.02, EMBER, false);         // 깃대
    /* 상갑판의 살림: 사물함, 상자와 침낭, 작은 탁자, 등 */
    G.box(-7.3, HB + 0.95, -11.6, 0.6, 1.9, 1.6, 0x3a4a5a); G.box(-6.98, HB + 1.3, -11.6, 0.02, 0.9, 1.4, DARK, false);
    crate(-5.9, HB, -16.2, 0.9); crate(-4.95, HB, -16.3, 0.7);
    G.tex(T.wood); G.box(3.4, HB + 0.74, -16.1, 1.6, 0.06, 0.8, 0x8a6a45); for (const o of [-1, 1]) G.box(3.4 + o * 0.7, HB + 0.36, -16.1, 0.07, 0.72, 0.7, 0x6a5238, false);
    G.solid(2.6, 4.2, HB, HB + 0.78, -16.5, -15.7);
    G.tex(T.roof); G.box(3.4, HB + 0.78, -16.1, 1.1, 0.012, 0.6, 0xdfe6e3, false);                // 탁자 위 해도
    G.box(-5.9, HB + 1.0, -16.2, 0.5, 0.2, 0.3, 0x5f7d4a, false);                                 // 상자 위 탄 상자
    for (const x of [-7.9, 7.9]) G.box(x, HB + 1.28, -16.9, 0.16, 0.22, 0.16, 0xfff2c0, false);   // 난간 등
    for (const z of [12.9, 2.9, -7.1]) for (const x of [-7.9, 7.9]) if (!(x > 0 && z < -5)) G.box(x, Y + 1.28, z, 0.16, 0.22, 0.16, 0xfff2c0, false);
  }

  G.initPlaces6 = function () {
    const prev = G.tex(T.steel);
    hull(); upper(); props();
    G.tex(prev);
  };
})();
