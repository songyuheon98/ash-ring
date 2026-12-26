/* 잿빛 고리 · skinart — 총 마감에 쓰는 무늬 그림을 코드로 그린다. 무늬마다 256×256 한 장(이어 붙여도 이음매가 없다):
   r 둘째 색의 자리, g 셋째 색의 자리, b 밝기(128이 그대로), a 칠이 벗겨지는 차례(흠집과 얼룩).
   색은 여기 없고 셰이더가 입힌다(skins.js). 그래서 같은 무늬를 색만 달리해 나눠 쓴다.
   한 장을 조금씩 나눠 만든다(function*): 한 프레임에 몇 ms만 쓰므로 경기 중에도 화면이 멈칫하지 않는다 */
(function () {
  'use strict';
  const G = window.G, W = 256, TAU = Math.PI * 2;
  const A = (G.skinArt = {}), done = {}, jobs = [];
  const rng = (s) => G.mulberry(s);
  /* 이어지는 잡음: f칸 격자, 칸마다 아무 값 */
  const LAT = {};
  function lat(f, s) { const k = f + '|' + s; if (LAT[k]) return LAT[k]; const r = rng(s * 7919 + f), a = new Float32Array(f * f); for (let i = 0; i < a.length; i++) a[i] = r(); return (LAT[k] = a); }
  function noise(x, y, f, s, fy) {
    const L = lat(f, s), g = fy || f, u = (x / W) * f, v = (y / W) * g, i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    const X = ((i % f) + f) % f, X1 = (X + 1) % f, Y = ((j % g) + g) % g % f, Y1 = (((j + 1) % g) + g) % g % f, p = L[Y * f + X], q = L[Y * f + X1], r = L[Y1 * f + X], t = L[Y1 * f + X1];
    return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b;
  }
  const fbm = (x, y, f, s) => noise(x, y, f, s) * 0.55 + noise(x, y, f * 2, s + 1) * 0.29 + noise(x, y, f * 4, s + 2) * 0.16;
  const sm = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };

  /* 칠이 벗겨지는 차례: 넓은 얼룩, 잔 점, 길게 그은 흠집. 모든 무늬가 함께 쓴다 */
  let wear = null;
  function* wearMap() {
    const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true }), r = rng(4711);
    g.fillStyle = '#000'; g.fillRect(0, 0, W, W); g.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = r() * W, a = (r() - 0.5) * 0.7 + (r() < 0.2 ? 1.2 : 0), l = 8 + r() * r() * 90, k = 0.25 + r() * 0.6;
      g.strokeStyle = 'rgba(255,255,255,' + k.toFixed(2) + ')'; g.lineWidth = 0.5 + r() * 1.3;
      for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(a) * l * 0.5, y + dy + Math.sin(a) * l * 0.5 + 3, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); }
    }
    yield; const s = g.getImageData(0, 0, W, W).data, o = new Uint8Array(W * W);
    for (let y = 0; y < W; y++) { for (let x = 0; x < W; x++) { const n = fbm(x, y, 6, 31), d = noise(x, y, 64, 37), v = n * 0.62 + d * 0.2 + (s[(y * W + x) * 4] / 255) * 0.3; o[y * W + x] = Math.min(255, v * 235); } if ((y & 31) === 31) yield; }
    wear = o;
  }

  /* 점마다 셈하는 무늬의 바탕: 흩은 점까지의 거리(가장 가까운 것, 둘째, 점의 번호). ax·ay로 칸을 늘이거나 줄인다 */
  function sites(nx, ny, jit, s) { const r = rng(s), a = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) a.push([((i + 0.5 + (j & 1 ? 0.5 : 0) + (r() - 0.5) * jit) / nx) * W, ((j + 0.5 + (r() - 0.5) * jit) / ny) * W, r()]); a.nx = nx; a.ny = ny; return a; }
  const V = { d: 0, e: 0, k: 0, x: 0, y: 0 };
  function near(P, x, y) {
    let d = 1e9, e = 1e9, k = 0, bx = 0, by = 0, ex = 0, ey = 0; const nx = P.nx, ny = P.ny, ci = Math.floor((x / W) * nx), cj = Math.floor((y / W) * ny);
    for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) {
      const n = (((j % ny) + ny) % ny) * nx + (((i % nx) + nx) % nx), p = P[n], px = p[0] + Math.floor(i / nx) * W, py = p[1] + Math.floor(j / ny) * W, q = (px - x) * (px - x) + (py - y) * (py - y);
      if (q < d) { e = d; ex = bx; ey = by; d = q; k = n; bx = px; by = py; } else if (q < e) { e = q; ex = px; ey = py; }
    }
    /* e: 두 점 사이의 경계선까지의 거리(px) */
    const mx = (bx + ex) / 2, my = (by + ey) / 2, ux = ex - bx, uy = ey - by, l = Math.hypot(ux, uy) || 1;
    V.d = Math.sqrt(d); V.e = Math.max(0, ((mx - x) * ux + (my - y) * uy) / l); V.k = k; V.x = x - bx; V.y = y - by; return V;
  }

  /* 그리는 무늬의 도구: a 둘째 색 판, b 셋째 색 판, t 밝기 판. rep은 가장자리에 걸친 그림이 반대쪽에도 이어지게 아홉 번 그린다 */
  function kit(seed) {
    const mk = (v) => { const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = v; g.fillRect(0, 0, W, W); g.lineCap = g.lineJoin = 'round'; return g; };
    const K = { a: mk('#000'), b: mk('#000'), t: mk('#808080'), r: rng(seed) };
    K.rep = (x, y, R, fn) => { for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { if (x + dx < -R || x + dx > W + R || y + dy < -R || y + dy > W + R) continue; for (const g of [K.a, K.b, K.t]) { g.save(); g.translate(x + dx, y + dy); } fn(K.a, K.b, K.t); for (const g of [K.a, K.b, K.t]) g.restore(); } };
    return K;
  }
  const line = (g, col, w, pts, close) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); g.stroke(); };
  const disc = (g, col, x, y, r, ry) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, ry || r, 0, 0, TAU); g.fill(); };
  const shape = (g, col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
  const O = '#fff', X = '#000';

  /* 셈하는 무늬: f(x, y, out) → out[0..2] = 둘째 색, 셋째 색, 밝기(0.5가 그대로) */
  const PIX = {
    basalt() {
      const P = sites(5, 6, 0.42, 91);
      return (x, y, o) => { const v = near(P, x, y), h = P[v.k][2], j = 1 - sm(1.2, 2.8, v.e), l = (-v.x - v.y) / 40; o[0] = j; o[1] = (1 - sm(3, 5.2, v.e)) * (1 - j) * sm(0.12, 0.5, l); o[2] = 0.36 + h * 0.24 + l * 0.12 + (noise(x, y, 48, 5) - 0.5) * 0.12; };
    },
    stone() {
      const P = sites(4, 6, 0.75, 17);
      return (x, y, o) => { const wx = x + (noise(x, y, 14, 3) - 0.5) * 7, wy = y + (noise(x, y, 14, 4) - 0.5) * 7, v = near(P, wx, wy), h = P[v.k][2], j = 1 - sm(1.6, 4.4, v.e), m = fbm(x, y, 5, 8); o[0] = j; o[1] = (1 - j) * sm(0.6, 0.72, m) * sm(0.35, 0.6, noise(x, y, 40, 9)) * 0.9; o[2] = 0.34 + h * 0.26 + sm(2, 14, v.e) * 0.1 - v.y / 190 + (noise(x, y, 56, 6) - 0.5) * 0.18; };
    },
    crystal() {
      const P = sites(5, 5, 0.95, 23), N = P.map((p, i) => { const r = rng(i * 31 + 5), a = r() * TAU; return [Math.cos(a), Math.sin(a), r()]; });
      return (x, y, o) => {      // 모난 면: 결정마다 세 면으로 깎여 저마다 다른 빛을 받는다
        const v = near(P, x, y), n = N[v.k], a = Math.atan2(v.y, v.x) + n[2] * 6, f = Math.floor(((a + TAU * 2) % TAU) / (TAU / 3)), e = 1 - sm(0.6, 1.9, v.e), fa = ((a + TAU * 2) % (TAU / 3)) / (TAU / 3), rib = (1 - sm(0.6, 1.6, Math.min(fa, 1 - fa) * (TAU / 3) * v.d)) * sm(3, 9, v.e);
        const big = n[2] > 0.38 ? 1 : 0, lit = [0.62, 0.42, 0.52][f] + (n[2] - 0.5) * 0.14; o[0] = big * sm(0.8, 2, v.e); o[1] = big * Math.max(e * 0.0, rib, f === 0 ? sm(0.72, 1, 1 - v.d / 34) : 0); o[2] = big ? lit : 0.34 + (lit - 0.5) * 0.4; };
    },
    crack() {
      const P = sites(4, 4, 0.9, 61), Q2 = sites(8, 8, 0.9, 62);
      return (x, y, o) => { const wx = x + (fbm(x, y, 8, 11) - 0.5) * 26, wy = y + (fbm(x, y, 8, 15) - 0.5) * 26, a = near(P, wx, wy).e, b = near(Q2, wx, wy).e, w = 0.5 + noise(x, y, 6, 13) * 1.5, m = Math.min(a / w, b * 2.6 / w + 1.2); o[1] = 1 - sm(0.7, 2, m); o[0] = (1 - sm(1.4, 6.5, m)) * 0.95; o[2] = 0.36 + sm(4, 24, a) * 0.16 + (fbm(x, y, 20, 19) - 0.5) * 0.3; };
    },
    chart() {
      const H = (x, y) => fbm(x, y, 3, 41) * 11, r = rng(3), dots = [];
      for (let i = 0; i < 34; i++) dots.push([r() * W, r() * W]);
      return (x, y, o) => {      // 등고선: 값이 정수를 지나는 자리. 기울기로 나눠 어디서나 같은 굵기로 긋는다
        const h = H(x, y), gx = H(x + 1, y) - h, gy = H(x, y + 1) - h, g = Math.hypot(gx, gy) + 0.004, f = Math.abs(h - Math.round(h)) / g, major = ((Math.round(h) % 3) + 3) % 3 === 0;
        let a = 1 - sm(major ? 1 : 0.35, major ? 2.1 : 1.35, f); const gr = Math.min(x % 64, 64 - (x % 64), y % 64, 64 - (y % 64));
        a = Math.max(a, (1 - sm(0.2, 0.9, gr)) * 0.55); let b = 0;
        /* 물길: 붉은 끊어진 줄 하나와 닿는 점 */
        const ry = 128 + Math.sin((x / W) * TAU) * 52 + Math.sin((x / W) * TAU * 2 + 1) * 14; if (Math.abs(y - ry) < 4 && x % 18 < 11) b = 1 - sm(0.8, 1.8, Math.abs(y - ry) * 0.72);
        for (const p of dots) { const dx = p[0] - x, dy = p[1] - y; if (dx * dx + dy * dy < 4) a = Math.max(a, 1); }
        o[0] = a * (1 - b); o[1] = b; o[2] = 0.44 + (Math.floor(h) % 2 ? 0.05 : 0) + (fbm(x, y, 7, 47) - 0.5) * 0.22; };
    },
    grain() {
      const kn = [[70, 90, 1], [190, 200, 0.7]];
      return (x, y, o) => { let v = y + (fbm(x, y, 3, 71) - 0.5) * 46; for (const k of kn) { let dx = x - k[0], dy = y - k[1]; dx -= Math.round(dx / W) * W; dy -= Math.round(dy / W) * W; const q = Math.exp(-(dx * dx * 0.0011 + dy * dy * 0.006)); v += q * 34 * k[2] * Math.sign(dy + 0.01); } const s = Math.sin((v / W) * TAU * 15), f = noise(x, y, 12, 73, 96) ; o[0] = sm(0.35, 0.95, s) * (0.45 + f * 0.6); o[1] = sm(0.93, 1, -s) * sm(0.45, 0.7, noise(x, y, 6, 75)) * 0.8; o[2] = 0.42 + f * 0.2; };
    },
    grass() {
      return (x, y, o) => {      // 물살에 눕는 긴 잎: 여러 겹의 줄이 저마다 다르게 흔들린다
        let a = 0, b = 0, t = 0.4; for (let l = 0; l < 4; l++) {
          const n = [9, 12, 15, 11][l], u = x + Math.sin((y / W) * TAU + l * 1.9) * [15, 11, 8, 18][l] + Math.sin((y / W) * TAU * 2 + l * 2.7) * 5, c = u / (W / n), i = Math.floor(c), h = lat(16, 80 + l)[(((i % n) + n) % n)], w = 0.16 + h * 0.2, d = Math.abs(c - i - 0.5), m = 1 - sm(w - 0.07, w, d), z = sm(0.25, 0.6, h);
          if (m > 0.02 && z > 0) { t += (0.34 + l * 0.09 + (0.5 - d / w) * 0.08 - t) * m * z; if (h > 0.45) { a = Math.max(a * (1 - m), m); b *= 1 - m; } else { a *= 1 - m; b *= 1 - m; } if (h > 0.8 && l > 1) b = Math.max(b, (1 - sm(0.02, 0.075, d)) * m); } }
        o[0] = a; o[1] = b; o[2] = t; };
    },
    wave() {
      return (x, y, o) => { let a = 0, b = 0; const q = (y / W) * 9, n = Math.floor(q), u = y + Math.sin((x / W) * TAU * 2 + n * 0) * 5 + (fbm(x, y, 5, 101) - 0.5) * 20, s = Math.sin((u / W) * TAU * 12), k = noise(x, y, 5, 103), g = noise(x, y, 10, 107, 40);
        a = sm(0.3 + k * 0.4, 0.75 + k * 0.3, s); const c = Math.abs(((x + (noise(x, y, 6, 109) - 0.5) * 30) % W) - 128) / 128; b = sm(0.55, 0.7, g) * sm(0.55, 0.9, s) * (1 - sm(0.25, 0.75, c)); o[0] = a * (1 - b); o[1] = b; o[2] = 0.4 + s * 0.08 + k * 0.14; };
    }
  };

  /* 붓으로 그리는 무늬. 도막마다 yield로 쉬어 간다 */
  const DRAW = {
    *rings(K) {
      const c = [[64, 64, 92], [192, 192, 92], [192, 64, 46], [64, 192, 46]];
      for (const q of c) { K.rep(q[0], q[1], q[2], (a, b, t) => {
        const R = q[2] * 0.72; disc(a, X, 0, 0, R + 3); disc(b, X, 0, 0, R + 3); disc(t, '#777', 0, 0, R + 3);
        const r = rng(q[2] + q[0]);
        for (let i = 0; i < 6; i++) { const w = R * (1 - i * 0.17); if (w < 4) break; const s = r() * TAU, g = 0.25 + r() * 0.5; for (const z of [[a, O]]) { z[0].strokeStyle = z[1]; z[0].lineWidth = i === 0 ? R * 0.1 : R * 0.055; z[0].beginPath(); z[0].arc(0, 0, w, s, s + TAU - (i === 0 ? 0.55 : g)); z[0].stroke(); } if (i & 1) { t.strokeStyle = '#5a5a5a'; t.lineWidth = R * 0.08; t.beginPath(); t.arc(0, 0, w - R * 0.08, 0, TAU); t.stroke(); } }
        disc(a, X, 0, 0, R * 0.14); disc(b, O, 0, 0, R * 0.12); for (let i = 0; i < 5; i++) { const s = r() * TAU, d = R * (0.35 + r() * 0.6); disc(b, O, Math.cos(s) * d, Math.sin(s) * d, 1.2 + r() * 1.6); } }); yield; }
    },
    *peel(K) {      // 귤을 가로로 자른 조각들
      const r = K.r; K.t.fillStyle = '#7a7a7a'; for (let i = 0; i < 420; i++) { const x = r() * W, y = r() * W; disc(K.t, i & 1 ? '#6a6a6a' : '#8f8f8f', x, y, 1.6); } yield;
      const L = [[62, 60, 48, 0.2], [188, 70, 36, 0.8], [126, 158, 50, 0.5], [30, 196, 32, 0], [222, 178, 40, 1.1], [120, 248, 24, 0.3]];
      for (const q of L) { K.rep(q[0], q[1], q[2] + 4, (a, b, t) => { const R = q[2]; disc(a, X, 0, 0, R); disc(b, O, 0, 0, R); disc(b, X, 0, 0, R * 0.93); disc(t, '#808080', 0, 0, R); disc(b, O, 0, 0, R * 0.86); a.fillStyle = O;
        for (let i = 0; i < 9; i++) { const s = q[3] + (i / 9) * TAU, e = s + TAU / 9, m = (s + e) / 2, ix = Math.cos(m) * R * 0.13, iy = Math.sin(m) * R * 0.13; for (const g of [a, b]) { g.fillStyle = g === a ? O : X; g.beginPath(); g.moveTo(ix, iy); g.arc(ix * 0.45, iy * 0.45, R * 0.77, s + 0.07, e - 0.07); g.closePath(); g.fill(); } t.strokeStyle = '#9a9a9a'; t.lineWidth = 1.6; t.beginPath(); t.moveTo(ix * 2.2, iy * 2.2); t.lineTo(Math.cos(m) * R * 0.66, Math.sin(m) * R * 0.66); t.stroke(); } }); yield; }
    },
    *blossom(K) {
      const r = K.r, F = (x, y, R, s) => K.rep(x, y, R * 2.2, (a, b, t) => { const q = rng(s); for (let i = 0; i < 5; i++) { const u = (i / 5) * TAU + s, px = Math.cos(u) * R * 0.62, py = Math.sin(u) * R * 0.62; a.save(); a.translate(px, py); a.rotate(u); disc(a, O, 0, 0, R * 0.52, R * 0.4); a.restore(); t.save(); t.translate(px, py); t.rotate(u); disc(t, '#8a8a8a', 0, 0, R * 0.52, R * 0.4); t.strokeStyle = '#6c6c6c'; t.lineWidth = R * 0.07; t.beginPath(); t.moveTo(-R * 0.4, 0); t.lineTo(R * 0.2, 0); t.stroke(); t.restore(); } for (let i = 0; i < 6; i++) { const u = q() * TAU; disc(b, O, Math.cos(u) * R * 0.26, Math.sin(u) * R * 0.26, R * 0.09); } disc(b, O, 0, 0, R * 0.16); });
      for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * W, u = r() * TAU, l = 22 + r() * 30; K.rep(x, y, 60, (a, b, t) => { t.strokeStyle = '#a2a2a2'; t.lineWidth = 2; t.beginPath(); t.moveTo(0, 0); t.quadraticCurveTo(Math.cos(u) * l * 0.5 + 6, Math.sin(u) * l * 0.5, Math.cos(u) * l, Math.sin(u) * l); t.stroke(); }); } yield;
      const pts = []; for (let i = 0; i < 400 && pts.length < 34; i++) { const x = r() * W, y = r() * W, R = 8 + r() * 10; if (pts.every((p) => { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, W - dx); dy = Math.min(dy, W - dy); return Math.hypot(dx, dy) > (p[2] + R) * 0.98; })) pts.push([x, y, R]); }
      let n = 0; for (const p of pts) { F(p[0], p[1], p[2], (n++) + 1); if (n % 9 === 0) yield; }
    },
    *net(K) {
      const n = 5, s = W / n, sag = 5; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) K.rep(i * s + s / 2, j * s + s / 2, s, (a, b, t) => {
        const h = s / 2, L = [[0, -h, h, 0], [h, 0, 0, h], [0, h, -h, 0], [-h, 0, 0, -h]]; for (const g of [t, a]) for (const q of L) { g.strokeStyle = g === a ? O : '#565656'; g.lineWidth = g === a ? 4.2 : 9; g.beginPath(); g.moveTo(q[0], q[1] + (g === t ? 2.5 : 0)); g.quadraticCurveTo((q[0] + q[2]) / 2, (q[1] + q[3]) / 2 + sag + (g === t ? 2.5 : 0), q[2], q[3] + (g === t ? 2.5 : 0)); g.stroke(); } });
      yield; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const o of [[s / 2, 0], [0, s / 2]]) K.rep(i * s + o[0], j * s + o[1], 10, (a, b, t) => { disc(a, X, 0, 0, 6.4); disc(b, O, 0, 0, 5.4, 6.6); disc(t, '#909090', 0, 0, 5.6, 6.8); line(t, '#666', 1.6, [[-4, 2], [4, -2]]); });
      yield; for (let i = 0; i < 140; i++) disc(K.t, i & 1 ? 'rgba(90,90,90,.5)' : 'rgba(150,150,150,.4)', K.r() * W, K.r() * W, 1 + K.r() * 2);
    },
    *patch(K) {      // 조각보: 네모 조각을 이어 붙이고 이음매를 바느질로 누른다
      const r = K.r, R = []; (function cut(x, y, w, h, d) { if (d > 0 && (w > 74 || h > 74 || (d > 2 && r() < 0.8))) { if (w > h * (0.8 + r() * 0.5)) { const c = Math.round(w * (0.32 + r() * 0.36)); cut(x, y, c, h, d - 1); cut(x + c, y, w - c, h, d - 1); } else { const c = Math.round(h * (0.32 + r() * 0.36)); cut(x, y, w, c, d - 1); cut(x, y + c, w, h - c, d - 1); } } else R.push([x, y, w, h]); })(0, 0, W, W, 5);
      yield; R.forEach((q, i) => { const k = (i * 7 + ((r() * 3) | 0)) % 5; if (k === 1 || k === 3) { K.a.fillStyle = O; K.a.fillRect(q[0], q[1], q[2], q[3]); } else if (k === 4) { K.b.fillStyle = O; K.b.fillRect(q[0], q[1], q[2], q[3]); } const v = 108 + ((r() * 44) | 0); K.t.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; K.t.fillRect(q[0], q[1], q[2], q[3]);
        K.t.strokeStyle = 'rgba(255,255,255,.07)'; K.t.lineWidth = 1; for (let j = 0; j < q[2] + q[3]; j += 5) { K.t.save(); K.t.beginPath(); K.t.rect(q[0], q[1], q[2], q[3]); K.t.clip(); K.t.beginPath(); K.t.moveTo(q[0] + j, q[1]); K.t.lineTo(q[0] + j - (i & 1 ? q[3] : 0), q[1] + q[3]); K.t.stroke(); K.t.restore(); } });
      yield; for (const q of R) { K.t.strokeStyle = '#3c3c3c'; K.t.lineWidth = 2.2; K.t.strokeRect(q[0], q[1], q[2], q[3]); K.t.setLineDash([5, 4]); K.t.strokeStyle = '#b4b4b4'; K.t.lineWidth = 1.2; K.t.strokeRect(q[0] + 4, q[1] + 4, q[2] - 8, q[3] - 8); K.t.setLineDash([]); }
    },
    *lantern(K) {
      const one = (x, y, s) => K.rep(x, y, 60 * s, (a, b, t) => { for (const g of [a, b, t]) g.scale(s, s);
        for (let i = 0; i < 12; i++) { const u = (i / 12) * TAU + 0.13, r0 = 33, r1 = i & 1 ? 43 : 52; for (const g of [b, t]) line(g, g === b ? O : '#a0a0a0', 2, [[Math.cos(u) * r0, Math.sin(u) * r0], [Math.cos(u) * r1, Math.sin(u) * r1]]); }
        a.strokeStyle = O; a.lineWidth = 3; a.beginPath(); a.arc(0, -13, 15, Math.PI * 1.04, Math.PI * 1.96); a.stroke(); line(a, O, 3, [[-14.5, -12], [-14.5, 16]]); line(a, O, 3, [[14.5, -12], [14.5, 16]]);
        shape(a, O, [[-6, -22], [6, -22], [9, -15], [-9, -15]]); shape(a, O, [[-12, 13], [12, 13], [16, 25], [-16, 25]]); a.strokeStyle = O; a.lineWidth = 2.6; a.beginPath(); a.ellipse(0, -1, 10.5, 13.5, 0, 0, TAU); a.stroke();
        b.fillStyle = O; b.beginPath(); b.moveTo(0, -10); b.bezierCurveTo(9, 0, 6, 9, 0, 9); b.bezierCurveTo(-6, 9, -7, 1, 0, -10); b.fill(); });
      one(62, 66, 1.18); yield; one(190, 194, 1.18); yield; one(190, 66, 1.18); one(62, 194, 1.18); yield; for (let i = 0; i < 60; i++) disc(K.t, 'rgba(60,60,60,.4)', K.r() * W, K.r() * W, 1 + K.r() * 2.4);
    },
    *hull(K) {      // 뱃전: 넓은 띠, 가는 줄, 물에 잠기는 아랫도리, 못과 철판 이음매
      const a = K.a, b = K.b, t = K.t, r = K.r; a.fillStyle = O; a.fillRect(0, 78, W, 30); a.fillRect(0, 116, W, 7); a.fillRect(0, 226, W, 9); b.fillStyle = O; b.fillRect(0, 168, W, 58); b.fillRect(0, 12, W, 6);
      for (const x of [0, 128]) { t.fillStyle = '#5c5c5c'; t.fillRect(x, 0, 2.4, W); t.fillStyle = '#969696'; t.fillRect(x + 2.4, 0, 1.6, W); } for (const y of [40, 150]) { t.fillStyle = '#5c5c5c'; t.fillRect(0, y, W, 2.2); t.fillStyle = '#969696'; t.fillRect(0, y + 2.2, W, 1.6); } yield;
      for (let x = 8; x < W; x += 16) for (const y of [34, 46, 144, 156]) { disc(t, '#5e5e5e', x + 0.8, y + 1, 2.4); disc(t, '#a4a4a4', x, y, 1.7); } for (let i = 0; i < 46; i++) { const x = r() * W, y = [42, 152, 124, 108][(r() * 4) | 0], h = 10 + r() * 46, g = t.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(62,52,44,.42)'); g.addColorStop(1, 'rgba(62,52,44,0)'); t.fillStyle = g; t.fillRect(x, y, 1.5 + r() * 3.5, h); }
      yield; /* 물에 잠긴 깊이를 재는 눈금 */ for (let i = 0; i < 6; i++) { const y = 170 + i * 9; a.fillStyle = O; a.fillRect(60, y, i % 2 ? 9 : 17, 2.6); a.fillRect(188, y, i % 2 ? 9 : 17, 2.6); }
    },
    *rope(K) {      // 굵은 밧줄 네 가닥이 나란히, 가닥마다 꼬임이 번갈아 돈다
      const n = 4, h = W / n; for (let j = 0; j < n; j++) { const d = j & 1 ? -1 : 1, y0 = j * h, m = 8, s = W / m; for (const g of [K.a, K.b, K.t]) { g.save(); g.beginPath(); g.rect(0, y0 + 1.5, W, h - 3); g.clip(); } K.a.fillStyle = O; K.a.fillRect(0, y0, W, h);
        for (let i = -1; i <= m; i++) { const x = i * s + s / 2; for (const g of [K.a, K.t, K.b]) { g.save(); g.translate(x, y0 + h / 2); g.transform(1, 0, -d * 0.62, 1, 0, 0); }
          K.a.fillStyle = X; K.a.beginPath(); K.a.ellipse(0, 0, s * 0.43, h * 0.62, 0, 0, TAU); K.a.fill(); const g = K.t.createLinearGradient(-s * 0.45, 0, s * 0.45, 0); g.addColorStop(0, '#5a5a5a'); g.addColorStop(0.4, '#9c9c9c'); g.addColorStop(1, '#565656'); K.t.fillStyle = g; K.t.fillRect(-s / 2, -h, s, h * 2);
          K.b.strokeStyle = 'rgba(255,255,255,.85)'; K.b.lineWidth = 1.5; for (const q of [-0.2, 0.02]) { K.b.beginPath(); K.b.moveTo(q * s, -h * 0.4); K.b.lineTo(q * s, h * 0.4); K.b.stroke(); } for (const z of [K.a, K.t, K.b]) z.restore(); }
        for (const g of [K.a, K.b, K.t]) g.restore(); K.a.fillStyle = O; K.a.fillRect(0, y0 - 1.5, W, 3); K.t.fillStyle = '#3e3e3e'; K.t.fillRect(0, y0 - 2, W, 4); yield; }
    },
    *feather(K) {
      const n = 5, s = W / n, m = 6, h = W / m; for (let j = m + 1; j >= -1; j--) { for (let i = -1; i <= n; i++) { const x = (i + 0.5 + (j & 1 ? 0.5 : 0)) * s, y = j * h; for (const g of [K.a, K.b, K.t]) { g.save(); g.translate(x, y); }
        const P = (g, k) => { g.beginPath(); g.moveTo(0, -h * 0.5); g.bezierCurveTo(s * 0.62 * k, -h * 0.4, s * 0.55 * k, h * 0.75 * k, 0, h * 1.12 * k); g.bezierCurveTo(-s * 0.55 * k, h * 0.75 * k, -s * 0.62 * k, -h * 0.4, 0, -h * 0.5); g.fill(); };
        K.a.fillStyle = O; P(K.a, 1); K.a.fillStyle = X; P(K.a, 0.82); K.b.fillStyle = X; P(K.b, 1); const v = 104 + ((((i + n) % n) * 37 + ((j + m) % m) * 53) % 40); K.t.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; P(K.t, 1);
        K.t.strokeStyle = 'rgba(40,40,40,.4)'; K.t.lineWidth = 1; for (let q = -3; q < 7; q++) for (const z of [-1, 1]) { K.t.beginPath(); K.t.moveTo(0, q * h * 0.13); K.t.lineTo(z * s * 0.4, q * h * 0.13 + h * 0.24); K.t.stroke(); } line(K.b, O, 2.4, [[0, -h * 0.4], [0, h * 0.86]]); for (const g of [K.a, K.b, K.t]) g.restore(); } if (j & 1) yield; }
    },
    *star(K) {
      const r = K.r, P = []; for (let i = 0; i < 400 && P.length < 22; i++) { const x = r() * W, y = r() * W; if (P.every((p) => Math.hypot(Math.min(Math.abs(p[0] - x), W - Math.abs(p[0] - x)), Math.min(Math.abs(p[1] - y), W - Math.abs(p[1] - y))) > 36)) P.push([x, y, 3 + r() * r() * 9]); }
      P.forEach((p, i) => { let b = null, bd = 78; P.forEach((q, j) => { if (j <= i) return; let dx = q[0] - p[0], dy = q[1] - p[1]; dx -= Math.round(dx / W) * W; dy -= Math.round(dy / W) * W; const d = Math.hypot(dx, dy); if (d < bd) { bd = d; b = [dx, dy]; } }); if (b) K.rep(p[0], p[1], 90, (a) => line(a, 'rgba(255,255,255,.9)', 1.7, [[b[0] * 0.14, b[1] * 0.14], [b[0] * 0.86, b[1] * 0.86]])); }); yield;
      for (const p of P) K.rep(p[0], p[1], 30, (a, b, t) => { const R = p[2]; b.fillStyle = O; b.beginPath(); for (let i = 0; i < 8; i++) { const u = (i / 8) * TAU, q = i & 1 ? R * 0.26 : R * (i % 4 === 0 ? 1.5 : 1.05); b.lineTo(Math.sin(u) * q, -Math.cos(u) * q); } b.fill(); const g = t.createRadialGradient(0, 0, 0, 0, 0, R * 2.6); g.addColorStop(0, 'rgba(200,200,200,.5)'); g.addColorStop(1, 'rgba(200,200,200,0)'); t.fillStyle = g; t.fillRect(-30, -30, 60, 60); });
      yield; for (let i = 0; i < 90; i++) disc(K.b, 'rgba(255,255,255,' + (0.45 + r() * 0.5).toFixed(2) + ')', r() * W, r() * W, 0.7 + r() * 0.8); for (let i = 0; i < 24; i++) { const x = r() * W, y = r() * W, R = 20 + r() * 40; K.rep(x, y, R, (a, b, t) => { const g = t.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, 'rgba(170,170,170,.16)'); g.addColorStop(1, 'rgba(170,170,170,0)'); t.fillStyle = g; t.fillRect(-R, -R, R * 2, R * 2); }); }
    },
    /* 꼬리별: 한쪽으로 흐르는 긴 꼬리(둘째 색)와 빛나는 머리(셋째 색), 사이사이 잔별 */
    *comet(K) {
      const r = K.r, P = []; for (let i = 0; i < 600 && P.length < 15; i++) { const x = r() * W, y = r() * W; if (P.every((p) => Math.hypot(Math.min(Math.abs(p[0] - x), W - Math.abs(p[0] - x)) * 0.6, Math.min(Math.abs(p[1] - y), W - Math.abs(p[1] - y))) > 33)) P.push([x, y, 3.4 + r() * r() * 5.5, 46 + r() * 70, 0.3 + r() * 0.16]); }
      for (const p of P) { K.rep(p[0], p[1], 130, (a, b, t) => { const R = p[2], l = p[3]; for (const g of [a, b, t]) g.rotate(p[4]); const q = a.createLinearGradient(0, 0, -l, 0); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,.3)'); a.fillStyle = q; for (const k of [[-0.95, 0.5, 1, 0], [-0.5, 0.95, 0.72, 0.16], [-0.8, 0.3, 0.55, -0.2]]) { a.beginPath(); a.moveTo(0, k[0] * R); a.quadraticCurveTo(-l * k[2] * 0.4, k[0] * R * 0.5 + k[3] * l * 0.3, -l * k[2], k[3] * l * 0.5); a.quadraticCurveTo(-l * k[2] * 0.4, k[1] * R * 0.5 + k[3] * l * 0.3, 0, k[1] * R); a.fill(); }
        const h = t.createRadialGradient(0, 0, 0, 0, 0, R * 3.4); h.addColorStop(0, 'rgba(225,225,225,.7)'); h.addColorStop(1, 'rgba(200,200,200,0)'); t.fillStyle = h; t.fillRect(-40, -40, 80, 80); disc(b, O, 0, 0, R * 0.92); line(b, O, R * 0.36, [[R * 2, 0], [-l * 0.42, 0]]); line(b, O, R * 0.3, [[0, -R * 1.9], [0, R * 1.9]]); }); yield; }
      for (let i = 0; i < 110; i++) disc(K.b, 'rgba(255,255,255,' + (0.45 + r() * 0.5).toFixed(2) + ')', r() * W, r() * W, 0.6 + r() * 0.8);
    },
    *camellia(K) {
      const r = K.r, L = [[66, 70, 44, 0.3], [194, 188, 48, 1.4], [196, 58, 27, 2.1], [58, 196, 30, 0.8]]; for (const q of L) { for (let i = 0; i < 3; i++) { const u = q[3] + (i / 3) * TAU + 0.5; K.rep(q[0], q[1], q[2] * 2, (a, b, t) => { t.rotate(u); a.rotate(u); const l = q[2]; t.fillStyle = '#a4a4a4'; t.beginPath(); t.moveTo(l * 0.7, 0); t.quadraticCurveTo(l * 1.25, -l * 0.42, l * 1.72, 0); t.quadraticCurveTo(l * 1.25, l * 0.42, l * 0.7, 0); t.fill(); line(t, '#5c5c5c', 1.5, [[l * 0.7, 0], [l * 1.62, 0]]); }); } } yield;
      for (const q of L) { K.rep(q[0], q[1], q[2] + 4, (a, b, t) => { const R = q[2]; for (let i = 0; i < 6; i++) { const u = q[3] + (i / 6) * TAU, x = Math.cos(u) * R * 0.5, y = Math.sin(u) * R * 0.5; disc(b, O, x, y, R * 0.53); disc(b, X, x, y, R * 0.53 - 2); disc(a, X, x, y, R * 0.53); disc(a, O, x, y, R * 0.53 - 2.2); const g = t.createRadialGradient(x * 0.4, y * 0.4, 0, x, y, R * 0.55); g.addColorStop(0, '#606060'); g.addColorStop(1, '#9a9a9a'); disc(t, g, x, y, R * 0.53); }
        disc(a, X, 0, 0, R * 0.24); for (let i = 0; i < 11; i++) { const u = (i / 11) * TAU; line(b, O, 1.6, [[0, 0], [Math.cos(u) * R * 0.25, Math.sin(u) * R * 0.25]]); disc(b, O, Math.cos(u) * R * 0.27, Math.sin(u) * R * 0.27, R * 0.05 + 0.5); } }); yield; }
    },
    *scale(K) {
      const n = 6, s = W / n, m = 8, h = W / m; for (let j = m + 1; j >= -1; j--) { for (let i = -1; i <= n; i++) { const x = (i + 0.5 + (j & 1 ? 0.5 : 0)) * s, y = j * h; const v = 104 + ((((i + n) % n) * 29 + ((j + m) % m) * 47) % 50); disc(K.a, X, x, y, s * 0.54, h * 1.06); disc(K.b, X, x, y, s * 0.54, h * 1.06); disc(K.t, '#4a4a4a', x, y, s * 0.545, h * 1.07); const g = K.t.createLinearGradient(x, y - h * 0.2, x, y + h * 1.05); g.addColorStop(0, 'rgb(' + (v - 26) + ',' + (v - 26) + ',' + (v - 26) + ')'); g.addColorStop(1, 'rgb(' + (v + 26) + ',' + (v + 26) + ',' + (v + 26) + ')'); disc(K.t, g, x, y, s * 0.51, h * 1.01);
        const q = K.a.createLinearGradient(x, y + h * 0.1, x, y + h); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,1)'); disc(K.a, q, x, y, s * 0.5, h); K.b.strokeStyle = O; K.b.lineWidth = 2; K.b.beginPath(); K.b.ellipse(x, y, s * 0.42, h * 0.84, 0, 0.35, 1.35); K.b.stroke(); } if (j & 1) yield; }
    },
    *rain(K) {
      const r = K.r; for (let i = 0; i < 74; i++) { const x = r() * W, y = r() * W, l = 16 + r() * 46, w = 1.6 + r() * 2.6; K.rep(x, y, 80, (a, b, t) => { line(a, 'rgba(255,255,255,' + (0.6 + r() * 0.4).toFixed(2) + ')', w, [[0, 0], [l * 0.42, l]]); }); if (i % 25 === 24) yield; }
      for (let i = 0; i < 15; i++) { const x = r() * W, y = r() * W, R = 5 + r() * 9; K.rep(x, y, 24, (a, b, t) => { disc(a, X, 0, 0, R + 3, (R + 3) * 0.5); b.strokeStyle = O; b.lineWidth = 1.8; b.beginPath(); b.ellipse(0, 0, R, R * 0.42, 0, 0, TAU); b.stroke(); b.beginPath(); b.ellipse(0, 0, R * 0.45, R * 0.18, 0, 0, TAU); b.stroke(); }); } yield; for (let i = 0; i < 200; i++) disc(K.t, i & 1 ? 'rgba(100,100,100,.3)' : 'rgba(165,165,165,.25)', r() * W, r() * W, 2 + r() * 6);
    },
    *foot(K) {
      const r = K.r, T = [[20, 40, 0.35], [20, 170, -0.25]]; for (const q of T) for (let i = 0; i < 6; i++) { const x = q[0] + i * 42.7, y = q[1] + Math.sin(i * TAU / 6) * 16 + (i & 1 ? 15 : -4), u = Math.PI / 2 + Math.cos(i * TAU / 6) * 0.35; K.rep(x, y, 26, (a, b, t) => { for (const g of [t, a]) { g.rotate(u); const c = g === a ? O : '#5a5a5a', w = g === a ? 3.6 : 7; for (const f of [-0.62, 0, 0.62]) line(g, c, w, [[0, 5], [Math.sin(f) * 18, 5 - Math.cos(f) * 19]]); line(g, c, w, [[0, 5], [0, 12]]); } }); } yield;
      for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * W, R = 1.4 + r() * 2.8; K.rep(x, y, 8, (a, b, t) => { disc(t, '#666', 1, 1.4, R + 0.6); disc(b, O, 0, 0, R, R * 0.8); }); } yield; for (let i = 0; i < 26; i++) { const y = r() * W, x = r() * W, l = 40 + r() * 60; K.rep(x, y, 110, (a, b, t) => { t.strokeStyle = 'rgba(155,155,155,.5)'; t.lineWidth = 1.6; t.beginPath(); t.moveTo(0, 0); t.quadraticCurveTo(l / 2, 7, l, 0); t.stroke(); }); }
    }
  };
  A.names = Object.keys(PIX).concat(Object.keys(DRAW));

  /* 무늬 한 장을 만드는 일. 끝나면 Uint8Array(위아래를 뒤집어 v가 위로 자란다) */
  function* make(m) {
    if (!wear) yield* wearMap();
    const D = new Uint8Array(W * W * 4), seed = m.length * 97 + m.charCodeAt(0);
    if (PIX[m]) { const f = PIX[m](), o = [0, 0, 0.5]; for (let y = 0; y < W; y++) { for (let x = 0; x < W; x++) { f(x, y, o); const i = ((W - 1 - y) * W + x) * 4; D[i] = Math.max(0, Math.min(255, o[0] * 255)); D[i + 1] = Math.max(0, Math.min(255, o[1] * 255)); D[i + 2] = Math.max(0, Math.min(255, o[2] * 255)); D[i + 3] = wear[y * W + x]; } if ((y & 7) === 7) yield; } }
    else { const K = kit(seed); yield* DRAW[m](K); yield; const a = K.a.getImageData(0, 0, W, W).data; yield; const b = K.b.getImageData(0, 0, W, W).data; yield; const t = K.t.getImageData(0, 0, W, W).data; yield;
      for (let y = 0; y < W; y++) { const r = (W - 1 - y) * W * 4; for (let x = 0; x < W; x++) { const i = r + x * 4, j = (y * W + x) * 4; D[i] = a[j]; D[i + 1] = b[j]; D[i + 2] = t[j]; D[i + 3] = wear[y * W + x]; } } }
    return D;
  }
  /* 무늬를 달라고 한다. 다 되면 fn(그림 자료). 이미 있으면 곧바로 */
  A.get = function (m, fn, first) {
    if (done[m]) { if (fn) fn(done[m]); return done[m]; }
    let j = jobs.find((q) => q.m === m);
    if (!j) { if (!PIX[m] && !DRAW[m]) return null; j = { m: m, fn: [], it: null }; if (first) jobs.unshift(j); else jobs.push(j); }
    if (fn) j.fn.push(fn); return null;
  };
  A.has = (m) => !!done[m];
  A.pending = () => jobs.length;
  /* 한 프레임에 ms만큼만 그린다 */
  A.work = function (ms) {
    if (!jobs.length) return;
    const t0 = performance.now(); A.busy = 0;
    while (jobs.length && performance.now() - t0 < ms) { const j = jobs[0]; if (!j.it) j.it = make(j.m); const q = j.it.next(); if (q.done) { jobs.shift(); done[j.m] = q.value; for (const f of j.fn) f(q.value); } }
    A.ms = performance.now() - t0; if (A.ms > (A.max || 0)) A.max = A.ms;
  };
  A.W = W; A.noise = noise; A.fbm = fbm; A.sm = sm;
})();
