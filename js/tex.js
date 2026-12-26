/* 잿빛 고리 · tex — 재질 무늬를 캔버스에 그린다(1/2). 밝기 평균을 0.72쯤에 맞춰, 셰이더에서 2.06배 하면 원래 색에 결만 얹힌다 */
(function () {
  'use strict';
  const G = window.G, S = 256;
  let dice = G.mulberry(9917);
  const rnd = () => dice();
  G.TEX = { grass: 0, dirt: 1, rock: 2, plaster: 3, concrete: 4, wood: 5, ribbed: 6, roof: 7, stone: 8, steel: 9 };
  /* seed: 무늬마다 주사위를 따로 던진다(거친 판과 고운 판에 같은 무늬가 나오게) */
  const T = (G._tex = { S: S, rnd: rnd, draw: [], seed: (i) => { dice = G.mulberry(9917 + i * 7919); } });

  /* 회색 바탕에 고운 잡티 */
  T.base = function (g, v, amp, tint) {
    const img = g.createImageData(S, S), d = img.data;
    for (let i = 0; i < S * S; i++) {
      const n = v + (rnd() - 0.5) * amp, k = i * 4;
      d[k] = n * tint[0]; d[k + 1] = n * tint[1]; d[k + 2] = n * tint[2]; d[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  };
  /* 가장자리를 넘는 것은 반대쪽에도 그려 이음매를 없앤다 */
  T.wrap = function (x, y, r, fn) {
    for (let ox = -S; ox <= S; ox += S) for (let oy = -S; oy <= S; oy += S) {
      if (x + ox + r < 0 || x + ox - r > S || y + oy + r < 0 || y + oy - r > S) continue;
      fn(x + ox, y + oy);
    }
  };
  /* 번진 얼룩 */
  T.blotch = function (g, n, r0, r1, rgb, alpha) {
    for (let i = 0; i < n; i++) {
      const r = r0 + rnd() * (r1 - r0);
      T.wrap(rnd() * S, rnd() * S, r, (x, y) => {
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
  };
  /* 짧은 선: 풀잎, 나뭇결, 긁힘. ang 기준 각, spread 흩어짐, light 밝은 선의 비율 */
  T.strokes = function (g, n, len, wid, ang, spread, light, alpha) {
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = ang + (rnd() - 0.5) * spread, l = len * (0.5 + rnd());
      g.strokeStyle = (rnd() < light ? 'rgba(255,250,228,' : 'rgba(28,30,24,') + (alpha * (0.5 + rnd() * 0.5)).toFixed(3) + ')';
      g.lineWidth = wid * (0.6 + rnd() * 0.8);
      T.wrap(rnd() * S, rnd() * S, l, (x, y) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); });
    }
  };
  T.dots = function (g, n, r0, r1, light, alpha) {
    for (let i = 0; i < n; i++) {
      const r = r0 + rnd() * (r1 - r0);
      g.fillStyle = (rnd() < light ? 'rgba(255,250,235,' : 'rgba(26,24,22,') + (alpha * (0.4 + rnd() * 0.6)).toFixed(3) + ')';
      T.wrap(rnd() * S, rnd() * S, r, (x, y) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); });
    }
  };
  /* 구불구불한 금 */
  T.cracks = function (g, n, steps, alpha) {
    g.lineWidth = 1; g.strokeStyle = 'rgba(22,20,18,' + alpha + ')';
    for (let i = 0; i < n; i++) {
      let a = rnd() * 6.283;
      const pts = [[0, 0]];
      for (let k = 0; k < steps; k++) { a += (rnd() - 0.5) * 1.3; const p = pts[pts.length - 1]; pts.push([p[0] + Math.cos(a) * 9, p[1] + Math.sin(a) * 9]); }
      T.wrap(rnd() * S, rnd() * S, steps * 9, (x, y) => { g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(x + p[0], y + p[1]) : g.moveTo(x, y))); g.stroke(); });
    }
  };

  /* 녹: 칠이 벗겨진 자리에 자잘한 점이 뭉치고, 아래로 가는 물줄기가 흘러내린다(캔버스의 아래가 땅 쪽이다) */
  T.rust = function (g, n, r0, r1, drip) {
    const C = ['112,58,26', '138,76,38', '84,42,20', '152,92,52'], bell = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    for (let i = 0; i < n; i++) {
      const r = r0 + rnd() * rnd() * (r1 - r0), cx = rnd() * S, cy = rnd() * S, m = Math.round(20 + r * 9), P = [], D = [], el = 0.7 + rnd() * 1.6;
      for (let k = 0; k < m; k++) P.push([bell() * r * 1.5, bell() * r * 1.5 * el, 0.35 + Math.pow(rnd(), 3) * (0.8 + r * 0.2), C[(rnd() * 4) | 0], (0.12 + rnd() * 0.4).toFixed(2)]);
      for (let k = 0; k < drip; k++) D.push([bell() * r, r * (3 + rnd() * 9), 0.6 + rnd() * 1.8, (0.1 + rnd() * 0.2).toFixed(2)]);
      T.wrap(cx, cy, r * 12, (x, y) => {
        const h = g.createRadialGradient(x, y, 0, x, y, r * 1.7); h.addColorStop(0, 'rgba(128,72,36,0.3)'); h.addColorStop(1, 'rgba(128,72,36,0)'); g.fillStyle = h; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
        for (const d of D) { const gr = g.createLinearGradient(0, y, 0, y + d[1]); gr.addColorStop(0, 'rgba(116,64,32,' + d[3] + ')'); gr.addColorStop(1, 'rgba(116,64,32,0)'); g.fillStyle = gr; g.fillRect(x + d[0], y, d[2], d[1]); }
        for (const q of P) { g.fillStyle = 'rgba(' + q[3] + ',' + q[4] + ')'; g.beginPath(); g.arc(x + q[0], y + q[1], q[2], 0, 6.2832); g.fill(); }
      });
    }
  };

  const W = '255,252,244', K = '34,30,26';
  T.draw[0] = (g) => {                                   // 풀: 짧은 잎이 빽빽하다
    T.base(g, 180, 44, [0.98, 1.02, 0.9]); T.blotch(g, 34, 18, 60, K, 0.12); T.blotch(g, 26, 16, 50, W, 0.12);
    T.strokes(g, 3200, 7, 1.2, -1.5708, 1.1, 0.5, 0.42);
  };
  T.draw[1] = (g) => {                                   // 흙·모래: 알갱이와 자갈
    T.base(g, 184, 58, [1.02, 1, 0.95]); T.blotch(g, 26, 20, 70, K, 0.1); T.blotch(g, 20, 20, 60, W, 0.1);
    T.dots(g, 700, 0.6, 2.4, 0.45, 0.4);
  };
  T.draw[2] = (g) => {                                   // 현무암: 얼룩, 금, 숭숭 뚫린 구멍
    T.base(g, 178, 46, [1, 1, 1.02]); T.blotch(g, 46, 10, 44, K, 0.2); T.blotch(g, 30, 10, 40, W, 0.14);
    T.cracks(g, 16, 9, 0.5); T.dots(g, 900, 0.5, 1.8, 0.1, 0.5);
  };
  T.draw[3] = (g) => {                                   // 회벽: 빗물 자국과 잔금
    T.base(g, 190, 18, [1, 1, 0.985]); T.blotch(g, 14, 30, 90, K, 0.07); T.blotch(g, 12, 30, 80, W, 0.08);
    T.strokes(g, 26, 70, 5, 1.5708, 0.08, 0, 0.05); T.cracks(g, 5, 7, 0.22);
  };
  T.draw[4] = (g) => {                                   // 콘크리트: 거푸집 줄과 얼룩
    T.base(g, 182, 32, [1, 1, 1]); T.blotch(g, 22, 20, 70, K, 0.1); T.dots(g, 380, 0.5, 1.6, 0.3, 0.35);
    g.fillStyle = 'rgba(30,28,26,0.22)';
    for (let y = 0; y < S; y += 64) g.fillRect(0, y, S, 1.5);
    T.strokes(g, 14, 60, 4, 1.5708, 0.1, 0, 0.06);
  };
})();
