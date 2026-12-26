/* 잿빛 고리 · places1 — 모든 장소가 같이 쓰는 돌담(G.stone), 궤짝(G.crate), 컨테이너(G.container).
   돌담 마을은 places1a, 폐창고는 places1b, 선착장은 places1c에 있다(같이 쓰는 연장은 places1t) */
(function () {
  'use strict';
  const G = window.G, mr = G.mapRand;
  const CONT = [0xa5482e, 0x2f6f73, 0xc2933a, 0x34495e, 0xb8b8b0];

  /* 돌담: 2 m 토막마다 땅 높이를 따라간다 */
  G.stone = function (x, z, len, alongX, color, hgt) {
    const n = Math.max(1, Math.round(len / 2)), step = len / n, prevTex = G.tex(color ? G.TEX.concrete : G.TEX.stone);
    for (let i = 0; i < n; i++) {
      const px = alongX ? x + (i + 0.5) * step : x, pz = alongX ? z : z + (i + 0.5) * step;
      const hh = (hgt || 1.1) + (mr() - 0.5) * 0.14;
      G.box(px, G.heightAt(px, pz) + hh / 2 - 0.1, pz, alongX ? step : 0.55, hh + 0.2, alongX ? 0.55 : step, color || 0x7a7672);
    }
    G.tex(prevTex);
  };
  /* 궤짝: loot가 true면 옆에 물자 자리를 만든다 */
  G.crate = function (x, z, s, loot) {
    s = s || 1.05;
    const prevTex = G.tex(G.TEX.wood);
    G.box(x, G.heightAt(x, z) + s / 2, z, s, s, s, 0xa8834f);
    G.tex(prevTex);
    if (loot) G.lootSpots.push({ x: x + s / 2 + 0.7, z: z + 0.2 });
  };
  const shade = (c, k) => (((((c >> 16) & 255) * k) | 0) << 16) | (((((c >> 8) & 255) * k) | 0) << 8) | (((c & 255) * k) | 0);
  G.container = function (x, z, alongX, level) {
    const sx = alongX ? 6.1 : 2.44, sz = alongX ? 2.44 : 6.1, prevTex = G.tex(G.TEX.steel), col = CONT[(mr() * CONT.length) | 0];
    const y0 = G.heightAt(x, z) + (level || 0) * 2.6, dark = shade(col, 0.68), L = 6.1, W = 2.44, STEEL = 0x9a9c98;
    G.box(x, y0 + 1.3, z, sx, 2.6, sz, col);
    /* 생김새: 네 귀퉁이 기둥과 모서리 쇠붙이, 위아래 옆 테, 한쪽 끝의 양문(가운데 틈, 잠금 막대 넷과 손잡이) */
    const at = (a, b) => (alongX ? [x + a, z + b] : [x + b, z + a]);       // a: 길이 방향, b: 너비 방향
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const p = at(a * (L / 2 - 0.07), b * (W / 2 - 0.07));
      G.box(p[0], y0 + 1.3, p[1], 0.17, 2.62, 0.17, dark, false);
      for (const yy of [0.1, 2.52]) G.box(p[0], y0 + yy, p[1], 0.21, 0.19, 0.21, 0x7d807c, false);
    }
    for (const b of [-1, 1]) for (const yy of [0.09, 2.5]) {
      const p = at(0, b * (W / 2 + 0.012));
      G.box(p[0], y0 + yy, p[1], alongX ? L - 0.36 : 0.05, 0.13, alongX ? 0.05 : L - 0.36, dark, false);
    }
    const e = L / 2 + 0.025;
    const door = (off, w, h, cy, c) => { const o = alongX ? -w / 2 : w / 2, a = at(e, off - o), b = at(e, off + o), l = y0 + cy - h / 2, t = l + h; G.quad([a[0], l, a[1]], [b[0], l, b[1]], [b[0], t, b[1]], [a[0], t, a[1]], c); };      // 문짝의 쇠붙이는 앞면만 그린다
    door(0, 0.035, 2.36, 1.3, dark);
    for (const off of [-0.88, -0.32, 0.32, 0.88]) { door(off, 0.045, 2.3, 1.3, STEEL); door(off + (off < 0 ? 0.07 : -0.07), 0.12, 0.05, 1.15, STEEL); }
    G.tex(prevTex);
    if (!level) G.footprints.push({ x0: x - sx / 2, x1: x + sx / 2, z0: z - sz / 2, z1: z + sz / 2 });
  };

  /* 장소를 짓기 전에 불린다: 바람 언덕의 회전 날개는 places2a가 스스로 돌리므로 옛 목록은 비워 둔다 */
  G.initPlaces1 = function () {
    G.turbines = [];
    const fin = G.finishStatic; G.finishStatic = function () { G.footprints = G.footprints.filter((f) => !f.yard); return fin.apply(this, arguments); };      // 나무를 막던 마당 자리(U.yard)를 지운다
  };
})();
