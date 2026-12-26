/* 잿빛 고리 · places9 — 샛강의 다리 셋(roads.js의 bridges): 돌기둥 위에 얹은 상판, 난간, 양 끝의 흙막이. 상판은 걷고 달릴 수 있고, 난간은 넘을 수 있다 */
(function () {
  'use strict';
  const G = window.G;

  G.initPlaces9 = function () {
    const T = G.TEX, prev = G.tex(T.concrete);
    for (const b of G.BRIDGES) {
      const big = b.w > 5, len = b.x1 - b.x0, y = b.y, h = b.w / 2;
      G.decks.push({ x0: b.x0 - 0.4, x1: b.x1 + 0.4, z0: b.z - h, z1: b.z + h, y: y });
      G.tex(big ? T.concrete : T.wood);
      const top = big ? 0x9a978e : 0x8a6a48, side = big ? 0x7f7c74 : 0x6a4e34, n = Math.max(2, Math.round(len / 4));
      if (big) {                                              // 큰 다리: 콘크리트 상판에 연석, 기둥과 들보
        G.box(b.x, y - 0.25, b.z, len + 1.6, 0.5, b.w, top);
        for (const s of [-1, 1]) G.box(b.x, y + 0.09, b.z + s * (h - 0.35), len + 1.6, 0.18, 0.7, side, false);
      } else {                                                // 나무 다리: 널을 한 장씩 가로로 깐다
        for (const s of [-1, 1]) G.box(b.x, y - 0.32, b.z + s * (h - 0.5), len + 1.2, 0.34, 0.24, side, false);
        const m = Math.round(len / 0.62);
        for (let i = 0; i <= m; i++) G.box(b.x0 + (len * i) / m, y - 0.07, b.z, 0.52, 0.14, b.w, i % 3 ? top : 0x7c5e40, false);
        G.solid(b.x0 - 0.6, b.x1 + 0.6, y - 0.5, y, b.z - h, b.z + h);
      }
      /* 난간: 기둥과 가로대 두 줄. 총알은 사이로 지나가고 몸은 막힌다 */
      for (const s of [-1, 1]) {
        const z = b.z + s * (h - 0.12);
        for (let i = 0; i <= n; i++) G.box(b.x0 + (len * i) / n, y + 0.5, z, 0.16, 1.0, 0.16, side, false);
        for (const q of [0.55, 0.95]) G.box(b.x, y + q, z, len + 0.2, 0.1, 0.09, big ? 0x5d6366 : side, false);
        G.solid(b.x0, b.x1, y, y + 1.0, z - 0.08, z + 0.08);
      }
      /* 물속까지 내려가는 기둥 */
      const piers = big ? 3 : 4;
      G.tex(big ? T.stone : T.wood);
      for (let i = 0; i < piers; i++) {
        const x = b.x0 + (len * (i + 0.5)) / piers, g = Math.min(y - 1, G.heightAt(x, b.z)) - 0.6;
        if (big) G.box(x, (g + y - 0.5) / 2, b.z, 1.1, y - 0.5 - g, b.w - 1.4, 0x8a857c);
        else for (const s of [-1, 1]) G.box(x, (g + y - 0.4) / 2, b.z + s * (h - 0.5), 0.34, y - 0.4 - g, 0.34, 0x5c4430);
      }
      G.tex(T.stone);                                         // 양 끝 흙막이
      for (const s of [-1, 1]) { const x = s < 0 ? b.x0 - 0.5 : b.x1 + 0.5; G.box(x, y - 1.05, b.z, 1.0, 1.9, b.w + 0.8, 0x857f74); }
    }
    G.tex(prev);
  };
})();
