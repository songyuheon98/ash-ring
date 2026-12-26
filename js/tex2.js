/* 잿빛 고리 · tex2 — 재질 무늬(2/2)와 텍스처 배열 만들기 */
(function () {
  'use strict';
  const G = window.G, T = G._tex, S = T.S, rnd = T.rnd, K = '34,30,26', W = '255,252,244';

  T.draw[5] = (g) => {                                   // 널빤지: 세로 판 8장, 나뭇결, 못
    for (let i = 0; i < 8; i++) {
      const v = 160 + rnd() * 44;
      g.fillStyle = 'rgb(' + (v | 0) + ',' + ((v * 0.985) | 0) + ',' + ((v * 0.95) | 0) + ')'; g.fillRect(i * 32, 0, 32, S);
    }
    T.strokes(g, 900, 46, 1, 1.5708, 0.07, 0.3, 0.2); T.blotch(g, 14, 6, 14, K, 0.22);
    g.fillStyle = 'rgba(20,18,16,0.6)';
    for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 0, 1.6, S); g.fillRect(i * 32 + 14, 20, 2, 2); g.fillRect(i * 32 + 14, 148, 2, 2); }
  };
  T.draw[6] = (g) => {                                   // 골함석: 세로 골과 녹
    const img = g.createImageData(S, S), d = img.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const v = 184 + Math.sin((x / 16) * 6.2832) * 34 + (rnd() - 0.5) * 12, k = (y * S + x) * 4;
      d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    T.blotch(g, 10, 10, 40, '120,62,30', 0.12); T.rust(g, 7, 2, 16, 4); T.strokes(g, 30, 60, 3, 1.5708, 0.05, 0, 0.1);
    g.fillStyle = 'rgba(20,18,16,0.35)'; g.fillRect(0, 126, S, 2);
  };
  T.draw[7] = (g) => {                                   // 칠한 슬래브 지붕: 물 고인 자국, 벗겨진 칠
    T.base(g, 186, 24, [1, 1, 1]); T.blotch(g, 26, 20, 80, K, 0.11); T.blotch(g, 16, 10, 40, W, 0.14);
    T.cracks(g, 6, 8, 0.25); T.dots(g, 160, 1, 4, 0.5, 0.16);
  };
  T.draw[8] = (g) => {                                   // 돌담: 크기가 제각각인 모난 돌이 서로 맞물려 있다. 틈은 좁고 어둡다
    g.fillStyle = 'rgb(84,79,74)'; g.fillRect(0, 0, S, S);
    /* 씨앗을 줄마다 어긋나게 뿌리고(가로로 긴 돌), 이웃과의 가운데 선으로 잘라 돌 모양을 얻는다. 큰 돌은 w만큼 이웃 쪽으로 밀고 나간다 */
    const P = [], NY = 7, SX = 1.45;
    for (let j = 0; j < NY; j++) { const nx = 4 + (rnd() * 2.99 | 0), o = rnd(); for (let i = 0; i < nx; i++) P.push({ x: ((i + o + (rnd() - 0.5) * 0.5) / nx) * S, y: ((j + 0.5 + (rnd() - 0.5) * 0.55) / NY) * S, w: (rnd() - 0.5) * 9, v: 168 + rnd() * 62, c: rnd() }); }
    for (const p of P) {
      let poly = [[-70, -50], [70, -50], [70, 50], [-70, 50]];
      for (const q of P) for (let ox = -S; ox <= S; ox += S) for (let oy = -S; oy <= S; oy += S) {
        const dx = (q.x + ox - p.x) / SX, dy = q.y + oy - p.y, l = Math.hypot(dx, dy);
        if (l < 0.01 || l > 110) continue;
        const nx = dx / l / SX, ny = dy / l, c = l / 2 + Math.max(-l * 0.18, Math.min(l * 0.18, (p.w - q.w) / 2)) - 1.7, out = [];      // 1.7: 틈의 반
        for (let k = 0; k < poly.length; k++) {
          const a = poly[k], b = poly[(k + 1) % poly.length], da = a[0] * nx + a[1] * ny - c, db = b[0] * nx + b[1] * ny - c;
          if (da <= 0) out.push(a);
          if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
        }
        poly = out; if (poly.length < 3) break;
      }
      if (poly.length < 3) continue;
      /* 모서리를 조금 깎고 흔든다 */
      const R = [];
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k], b = poly[(k + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(0.36, 4.5 / Math.max(l, 1)), m = l > 26 ? 1 : 0;
        R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        if (m) R.push([(a[0] + b[0]) / 2 * (0.95 + rnd() * 0.06), (a[1] + b[1]) / 2 * (0.95 + rnd() * 0.06)]);
        R.push([b[0] - (b[0] - a[0]) * t, b[1] - (b[1] - a[1]) * t]);
      }
      const y0 = Math.min(...R.map((q) => q[1])), y1 = Math.max(...R.map((q) => q[1])), v = p.v, tr = p.c < 0.25 ? 10 : 0;
      const shape = (x, y, k) => { g.beginPath(); R.forEach((q, i) => (i ? g.lineTo(x + q[0] * k, y + q[1] * k) : g.moveTo(x + q[0] * k, y + q[1] * k))); g.closePath(); };
      const rgb = (d) => 'rgb(' + ((v + d + tr) | 0) + ',' + ((v + d - 1) | 0) + ',' + ((v + d - 3 - tr) | 0) + ')';
      const spots = []; for (let k = 0; k < 7; k++) spots.push([(rnd() - 0.5) * 46, (rnd() - 0.5) * 26, 5 + rnd() * 11, rnd() < 0.5 ? K : W, 0.1 + rnd() * 0.12]);
      T.wrap(p.x, p.y, 72, (x, y) => {
        shape(x, y, 1); g.fillStyle = rgb(-46); g.fill();                      // 둥글게 말려 들어간 가장자리
        shape(x, y, 0.93); g.fillStyle = rgb(-16); g.fill();
        const gr = g.createLinearGradient(x, y + y0, x, y + y1); gr.addColorStop(0, rgb(20)); gr.addColorStop(0.55, rgb(4)); gr.addColorStop(1, rgb(-18));
        shape(x, y - 0.5, 0.85); g.fillStyle = gr; g.fill();
        g.save(); shape(x, y, 0.9); g.clip();
        for (const q of spots) { const r = g.createRadialGradient(x + q[0], y + q[1], 0, x + q[0], y + q[1], q[2]); r.addColorStop(0, 'rgba(' + q[3] + ',' + q[4] + ')'); r.addColorStop(1, 'rgba(' + q[3] + ',0)'); g.fillStyle = r; g.fillRect(x + q[0] - q[2], y + q[1] - q[2], q[2] * 2, q[2] * 2); }
        g.restore();
      });
    }
    T.dots(g, 1500, 0.4, 1.5, 0.15, 0.42); T.blotch(g, 14, 10, 30, K, 0.1); T.blotch(g, 8, 8, 24, '150,160,110', 0.12);      // 숨구멍, 얼룩, 이끼
  };
  T.draw[9] = (g) => {                                   // 컨테이너 강판: 넓은 골, 긁힘, 녹
    const img = g.createImageData(S, S), d = img.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const p = (x % 32) / 32, r = p < 0.15 ? p / 0.15 : p < 0.5 ? 1 : p < 0.65 ? 1 - (p - 0.5) / 0.15 : 0;
      const v = 162 + r * 46 + (rnd() - 0.5) * 5, k = (y * S + x) * 4;
      d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    T.blotch(g, 8, 10, 40, '34,30,26', 0.07); T.rust(g, 8, 1.5, 13, 4); T.strokes(g, 26, 26, 0.8, 0.3, 2.5, 0.75, 0.22);
  };
})();
