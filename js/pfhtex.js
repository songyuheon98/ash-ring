/* 잿빛 고리 · pfhtex — 머리카락 그림 한 장(1024², 헤드셋 512²). 머리·눈썹·수염·모자가 모두 이 한 장을 쓴다.
   칸: R 가닥의 밝기(가닥 둥글기·겹친 그늘), G 가닥마다의 난수(윤기 자리를 어긋나게), B 앞쪽에 나온 정도, A 알파(0.5에서 자른다)
   작은 그림(mip)은 칸마다 '남는 넓이'가 같도록 알파를 다시 맞춘다: 멀어져도 머리숱이 줄지 않는다 */
(function () {
  'use strict';
  const G = window.G, Q = !!G.isQuest, S = Q ? 512 : 1024, K = S / 1024, H = (G.PFH = G.PFH || {});
  const px = new Uint8Array(S * S * 4);
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, rr = (a, b) => a + (b - a) * rnd(), cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  /* 칸의 자리(1024 기준 [x, y, 너비, 높이]) */
  const R = {}; for (let i = 0; i < 8; i++) R['l' + i] = [i * 128, 0, 128, 640];
  R.curl0 = [0, 640, 256, 384]; R.curl1 = [256, 640, 256, 384]; R.stip = [512, 640, 256, 192]; R.scalp = [512, 832, 256, 192];
  R.brow0 = [768, 640, 256, 56]; R.brow1 = [768, 696, 256, 56]; R.brow2 = [768, 752, 256, 56]; R.braid = [768, 808, 64, 216]; R.tuft = [832, 808, 96, 216]; R.cloth = [928, 808, 96, 216];
  const rect = (k) => R[k].map((v) => v * K);

  let X0, Y0, W, HH, WRAP = false;                               // 지금 그리는 칸
  const tile = (k, wrap) => { const r = rect(k), g = wrap ? GUT * K : 0; X0 = r[0] + g; Y0 = r[1] + g; W = r[2] - g * 2; HH = r[3] - g * 2; WRAP = !!wrap; }, GUT = 8;
  /* 이어지는 칸의 둘레 8화소를 맞은편에서 베껴 채운다(작은 그림에서 옆 칸이 새어 들지 않게) */
  function gutter() { const g = GUT * K; for (let y = -g; y < HH + g; y++) for (let x = -g; x < W + g; x++) { if (x >= 0 && y >= 0 && x < W && y < HH) continue; const o = ((Y0 + y) * S + X0 + x) * 4, q = ((Y0 + (y + HH) % HH) * S + X0 + (x + W) % W) * 4; for (let k = 0; k < 4; k++) px[o + k] = px[q + k]; } }
  function dot(x, y, v, id, z, c) {
    if (WRAP) { x = ((x % W) + W) % W; y = ((y % HH) + HH) % HH; } else if (x < 0 || y < 0 || x >= W || y >= HH) return;
    const o = ((Y0 + (y | 0)) * S + X0 + (x | 0)) * 4, k = c > 1 ? 1 : c; px[o] += (v * 255 - px[o]) * k; px[o + 1] += (id * 255 - px[o + 1]) * k; px[o + 2] += (z * 255 - px[o + 2]) * k; px[o + 3] = Math.max(px[o + 3], 255 * k);
  }
  function fill(v, id, z, a) { for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { const o = ((Y0 + y) * S + X0 + x) * 4; px[o] = v * 255; px[o + 1] = id * 255; px[o + 2] = z * 255; px[o + 3] = a * 255; } }
  /* 세로로 흐르는 가닥 하나: fx(t) 가로 자리(칸 화소), 너비 w(화소) */
  function strand(fx, y0, y1, w, v, id, z) {
    for (let y = Math.max(0, y0 | 0); y < y1 && y < HH; y++) {
      const t = (y - y0) / (y1 - y0), x = fx(y / HH), hw = Math.max(0.36, w * 0.5 * (1 - 0.82 * sm(0.45, 1, t)));
      for (let i = Math.floor(x - hw - 0.5); i <= x + hw + 0.5; i++) { const d = Math.abs(i + 0.5 - x), c = cl(hw + 0.5 - d, 0, 1); if (c > 0.03) dot(i, y, v * (1 - 0.3 * Math.pow(Math.min(1, d / hw), 2)) * (0.8 + 0.2 * sm(0, 0.25, t)), id, z, c); }
    }
  }
  /* 아무 쪽으로나 가는 가닥: 점을 찍어 잇는다. pts [[x, y]…] */
  function stroke(f, len, w, v, id, z, taper) {
    const n = Math.ceil(len / 0.7); for (let i = 0; i <= n; i++) { const t = i / n, p = f(t), hw = Math.max(0.42, w * 0.5 * (1 - (taper === undefined ? 0.75 : taper) * sm(0.35, 1, t))); for (let a = Math.floor(p[0] - hw - 0.5); a <= p[0] + hw + 0.5; a++) for (let b = Math.floor(p[1] - hw - 0.5); b <= p[1] + hw + 0.5; b++) { const d = Math.hypot(a + 0.5 - p[0], b + 0.5 - p[1]), c = cl(hw + 0.5 - d, 0, 1); if (c > 0.03) dot(a, b, v * (1 - 0.25 * Math.min(1, d / hw)) * (p[2] === undefined ? 1 : p[2]), id, z, c); } }
  }

  /* ── 긴 가닥 칸 여덟 ── n 가닥 수, k 뭉치 수, cl 뭉치는 정도, e 끝나는 자리, back 뒤판(빈틈없는 바탕) */
  const LONG = [
    { n: 150, k: 7, c: 0.35, e: [0.8, 1], w: 3.0, back: 0.62, wave: 3 }, { n: 140, k: 6, c: 0.42, e: [0.76, 1], w: 3.0, back: 0.55, wave: 5 },
    { n: 96, k: 5, c: 0.6, e: [0.7, 1], w: 2.8, back: 0.16, wave: 5 }, { n: 92, k: 4, c: 0.62, e: [0.66, 1], w: 2.8, back: 0.12, wave: 7 },
    { n: 46, k: 3, c: 0.72, e: [0.62, 1], w: 2.5, back: 0, wave: 7 }, { n: 15, k: 3, c: 0.3, e: [0.55, 1], w: 2.0, back: 0, wave: 9 },
    { n: 118, k: 8, c: 0.6, e: [0.42, 1], w: 2.9, back: 0.1, wave: 3 }, { n: 60, k: 6, c: 0.7, e: [0.45, 1], w: 2.8, back: 0, wave: 3 }];
  function longTile(i) {
    const o = LONG[i], m = 7 * K; tile('l' + i); fill(0.42, 0.5, 0.2, 0);
    if (o.back) for (let y = (26 * K) | 0; y < HH; y++) { const t = y / HH; if (t > o.back + 0.1) break; const e = 9 * K + 5 * K * Math.sin(y * 0.021 / K + i) + 4 * K * Math.sin(y * 0.057 / K + i * 2) + W * 0.5 * sm(o.back - 0.12, o.back + 0.1, t); for (let x = e | 0; x < W - e; x++) dot(x, y, 0.34, 0.5, 0.1, 1); }
    const cx = []; for (let j = 0; j < o.k; j++) cx.push([m + (W - 2 * m) * (j + 0.5 + rr(-0.3, 0.3)) / o.k, rr(0, 6.28), rr(o.e[0], o.e[1]), rr(0.86, 1.1)]);
    for (let s = 0; s < o.n; s++) {
      const z = s / o.n, x0 = m + (W - 2 * m) * (0.5 + 0.5 * Math.sign(rnd() - 0.5) * Math.pow(rnd(), 0.8)); let b = 0, bd = 1e9; for (let j = 0; j < o.k; j++) { const d = Math.abs(cx[j][0] - x0) * rr(0.7, 1.3); if (d < bd) { bd = d; b = j; } }
      const C = cx[b], ph = C[1], a = rr(0, 6.28), wa = o.wave * K, off = (x0 - C[0]), end = C[2] * rr(0.84, 1.0), id = rnd(), v = (0.42 + 0.5 * z) * rr(0.72, 1.18) * C[3];
      strand((t) => { const u = Math.min(1, t / end), g = 1 - o.c * Math.pow(u, 1.4); return C[0] + off * g + wa * (Math.sin(t * 7 + ph) - Math.sin(ph)) * t * 1.2 + 1.4 * K * Math.sin(t * 17 + a); }, (i === 0 || i === 1 ? 22 : 46) * K * rnd() * rnd(), HH * end, o.w * K * rr(0.65, 1.25), cl(v, 0, 1), id, z);
    }
  }

  /* ── 곱슬 칸 둘 ── 0: 느슨하게 감긴 굵은 타래들(짧은 곱슬·파마의 겉). 1: 촘촘한 잔 코일(부푼 머리의 겉)
     타래 하나 = 휘어 도는 길을 따라 나란히 놓은 가닥 다발. 밑에 어두운 테를 먼저 깔아 타래끼리 갈라 보이게 한다 */
  function lockCurl(x, y, h, R0, turn, w, v, z, m) {
    const L = R0 * turn * 6.283, ds = 0.7, N = Math.ceil(L / ds), sg = rnd() < 0.5 ? -1 : 1, X = [], dr = rr(0.12, 0.42), h0 = h; for (let i = 0; i <= N; i++) { const t = i / N; X.push([x, y, h]); h += sg * ds / (R0 * (1.18 - 0.5 * t)); x += Math.cos(h) * ds + Math.cos(h0) * dr * ds; y += Math.sin(h) * ds + Math.sin(h0) * dr * ds; }
    const at = (o) => (t) => { const p = X[Math.min(N, Math.round(t * N))], k = o * w * 0.5 * (0.55 + 0.45 * sm(0, 0.25, t)) * (1 - 0.72 * sm(0.5, 1, t)); return [p[0] - Math.sin(p[2]) * k, p[1] + Math.cos(p[2]) * k, 0.62 + 0.38 * Math.sin(p[2] * 1 - 0.9)]; };
    stroke(at(0), L, w * 1.25, 0.07, 0.5, z, 0.8);
    for (let j = 0; j < m; j++) { const o = m < 2 ? 0 : (j / (m - 1)) * 2 - 1 + rr(-0.12, 0.12); stroke(at(o), L * rr(0.9, 1), Math.max(1.5 * K, w / m * 1.35), cl(v * (1 - 0.5 * o * o) * rr(0.72, 1.22), 0, 1), rnd(), z, 0.55); }
  }
  function curlTile(k) {
    tile('curl' + k); fill(0.3, 0.5, 0.2, 0); const n = k ? 120 : 30;
    for (let s = 0; s < n; s++) { const z = s / n, a = rr(0, 6.28), d = Math.sqrt(rnd()) * (0.33 - 0.05 * z), x = W * (0.5 + Math.cos(a) * d), y = HH * (0.5 + Math.sin(a) * d * 0.98), v = 0.3 + 0.62 * z; if (k) lockCurl(x, y, rr(0, 6.283), rr(8, 14) * K, rr(1.0, 1.7), rr(6.5, 10) * K, v * rr(0.8, 1.15), z, 3); else lockCurl(x, y, rr(0, 6.283), rr(19, 33) * K, rr(0.8, 1.35), rr(17, 26) * K, v * rr(0.85, 1.12), z, 8); }
    /* 잔 코일의 알파는 높이를 겸한다(밝은 올일수록 높다): 겹친 껍질에서 바깥으로 갈수록 성기게 남는다 */
    if (k) for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { const o = ((Y0 + y) * S + X0 + x) * 4; if (px[o + 3] > 127) px[o + 3] = 132 + 123 * Math.min(1, px[o] / 215); }
  }

  /* ── 두피 칸 둘(네 변이 이어진다) ── stip: 짧게 깎은 털. 털은 알파 1, 사이는 0.5~0.9(머리선에서 털만 남기고 사라지게). scalp: 결이 있는 바탕 */
  function scalpTiles() {
    tile('stip', true); for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) dot(x, y, 0.6, 0.5, 0, 1); for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) px[((Y0 + y) * S + X0 + x) * 4 + 3] = 152 + rnd() * 46;
    const n = 5200 * (Q ? 0.4 : 1); for (let i = 0; i < n; i++) { const x = rnd() * W, y = rnd() * HH, l = rr(4.5, 10) * K, a = rr(-0.4, 0.4), v = rr(0.1, 0.36), z = rnd(); const id = rnd(); for (let t = 0; t <= l; t += 0.7) { const xx = ((x + Math.sin(a) * t) % W + W) % W, yy = ((y + Math.cos(a) * t) % HH + HH) % HH, o = ((Y0 + (yy | 0)) * S + X0 + (xx | 0)) * 4, c = 0.85 * (1 - 0.5 * t / l); px[o] += (v * 255 - px[o]) * c; px[o + 1] = id * 255; px[o + 3] = Math.max(px[o + 3], 255 * (0.5 + 0.5 * z)); } }
    gutter(); tile('scalp', true); fill(0.4, 0.5, 0.3, 0.72); const ns = 420; for (let i = 0; i < ns; i++) { const x = rnd() * W, y = rnd() * HH, l = rr(70, 190) * K, id = rnd(), v = (0.38 + 0.4 * i / ns) * rr(0.75, 1.2), a = rr(-3, 3) * K, p = rr(0, 6); for (let t = 0; t < l; t += 0.8) { const u = t / l, xx = x + a * Math.sin(u * 4 + p); for (let q = 0; q < (Q ? 1 : 2); q++) { const o = ((Y0 + ((((y + t) % HH) + HH) % HH | 0)) * S + X0 + ((((xx + q) % W) + W) % W | 0)) * 4, c = 0.8 * Math.sin(u * 3.14); px[o] += (v * 255 - px[o]) * c; px[o + 1] += (id * 255 - px[o + 1]) * c; px[o + 3] = Math.max(px[o + 3], 255 * (0.55 + 0.45 * Math.min(1, c * 1.2))); } } }
    gutter();
  }

  /* ── 눈썹 셋 ── 왼쪽(u 0)이 미간, 오른쪽이 관자놀이. 미간 쪽 털은 서고 꼬리로 갈수록 눕는다. 0 보통, 1 굵고 짙은, 2 가는 */
  function browTile(k) {
    tile('brow' + k); fill(0.4, 0.5, 0.5, 0); const n = [230, 330, 170][k], T = [0.3, 0.38, 0.22][k];
    for (let i = 0; i < n; i++) {
      const u = Math.pow(rnd(), 0.86), th = T * (u < 0.55 ? 0.72 + 0.28 * sm(0, 0.35, u) : 1 - 0.72 * sm(0.55, 1, u)), up = rnd() * 2 - 1, x = (0.03 + u * 0.86) * W, y = (0.5 + up * th * 0.8) * HH, ang = u < 0.16 ? rr(1.0, 1.5) - u * 2 : (up > 0 ? 0.62 - u * 0.42 : -0.12 - u * 0.1) + rr(-0.16, 0.16) + (u < 0.35 ? 0.35 : 0), l = (u < 0.2 ? rr(12, 19) : rr(17, 28)) * K * (1 - 0.35 * sm(0.6, 1, u));
      if (u < 0.12 && rnd() < 0.45) continue; const cur = rr(-0.25, -0.05); stroke((t) => [x + Math.cos(ang + cur * t) * l * t, y - Math.sin(ang + cur * t) * l * t], l, rr(1.5, 2.3) * K * (Q ? 1.5 : 1), rr(0.35, 0.7), rnd(), 1, 0.8);
    }
  }
  /* ── 땋은 결 ── 세로로 이어진다: 두 줄의 잎 모양 매듭이 엇갈려 겹친다 */
  function braidTile() {
    tile('braid', true); fill(0.12, 0.5, 0, 1); const rows = 6, rh = HH / rows;
    for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) for (const s of [0, 1]) {
      const q = (x + 0.5) / W, side = s ? 1 - q : q, yy = y / rh + (s ? 0.5 : 0) - side * 1.15 + 8, f = yy - Math.floor(yy); if (side > 0.62) continue; const id = (Math.floor(yy) * 7 + s * 3) % 5 / 5;
      const bx = Math.sin(Math.min(1, side / 0.62) * 3.14 * 0.86 + 0.32), by = Math.sin(f * 3.14), h = Math.pow(Math.max(0, bx * by), 0.55) * (side < 0.5 ? 1 : 1 - (side - 0.5) / 0.12); if (h <= 0.02) continue;
      const g = 0.5 + 0.5 * Math.sin((f * 5 + side * 1.2 + Math.sin(side * 9 + id * 9) * 0.12) * 6.283), o = ((Y0 + y) * S + X0 + x) * 4, v = (0.16 + 0.68 * h) * (0.78 + 0.26 * g); if (v * 255 > px[o]) { px[o] = v * 255; px[o + 1] = (0.25 + 0.5 * id + 0.2 * g) * 255; px[o + 2] = h * 255; } }
    gutter();
  }
  /* ── 수염 뭉치와 천 ── */
  function tuftTile() { tile('tuft'); fill(0.4, 0.5, 0.3, 0); for (let i = 0; i < 90; i++) { const z = i / 90, x = W * rr(0.08, 0.92), l = HH * rr(0.5, 0.96), a = rr(-0.13, 0.13), c = rr(-0.5, 0.5); stroke((t) => [x + (Math.sin(a) * t + Math.sin(t * 5 + c * 9) * 0.02 + (W * 0.5 - x) / l * 0.35 * t * t) * l, l * t], l, rr(1.9, 3) * K, (0.4 + 0.5 * z) * rr(0.8, 1.2), rnd(), z); } }
  function clothTile() { tile('cloth', true); for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { const o = ((Y0 + y) * S + X0 + x) * 4, p = Math.sin(x / W * 6.283 * 16), q = Math.sin((y / HH * 36 + x / W * 16) * 6.283); px[o] = (0.5 + 0.045 * q + 0.03 * p + (rnd() - 0.5) * 0.07) * 255; px[o + 1] = 128; px[o + 2] = 128; px[o + 3] = 255; } gutter(); }

  function mips() {                                              // 색은 알파로 무게를 주어 줄이고, 칸마다 0.5를 넘는 넓이가 원래와 같아지는 배율을 찾는다
    const out = [{ data: px, width: S, height: S }], cov = {}; let cur = px, n = S;
    const count = (d, n, r, k) => { const f = n / S; let c = 0, m = 0; for (let y = Math.floor(r[1] * f); y < (r[1] + r[3]) * f; y++) for (let x = Math.floor(r[0] * f); x < (r[0] + r[2]) * f; x++) { m++; if (d[(y * n + x) * 4 + 3] * k > 127.5) c++; } return c / m; };
    const keys = Object.keys(R).filter((k) => !/stip|scalp|braid|cloth/.test(k)); for (const k of keys) cov[k] = count(px, S, rect(k), 1);
    while (n > 1) {
      const m = n >> 1, d = new Uint8Array(m * m * 4), raw = new Uint8Array(m * m * 4);
      for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { let r = 0, g = 0, b = 0, a = 0, w = 0; for (let q = 0; q < 4; q++) { const o = ((y * 2 + (q >> 1)) * n + x * 2 + (q & 1)) * 4, k = cur[o + 3] + 2; r += cur[o] * k; g += cur[o + 1] * k; b += cur[o + 2] * k; a += cur[o + 3]; w += k; } const o = (y * m + x) * 4; raw[o] = r / w; raw[o + 1] = g / w; raw[o + 2] = b / w; raw[o + 3] = a / 4; }
      d.set(raw); if (m >= 16) for (const k of keys) { const r = rect(k), f = m / S; let lo = 0.5, hi = 6; for (let i = 0; i < 9; i++) { const c = (lo + hi) / 2; if (count(raw, m, r, c) < cov[k]) lo = c; else hi = c; } for (let y = Math.floor(r[1] * f); y < (r[1] + r[3]) * f; y++) for (let x = Math.floor(r[0] * f); x < (r[0] + r[2]) * f; x++) { const o = (y * m + x) * 4 + 3; d[o] = Math.min(255, raw[o] * hi); } }
      out.push({ data: d, width: m, height: m }); cur = raw; n = m;
    }
    return out;
  }

  /* 화면 없이 이름만 필요한 쪽을 위해 uv 상자를 먼저 낸다: [u0, v0, u1, v1] (가장자리 2화소는 비운다. 이어지는 칸은 그대로) */
  H.UV = {}; for (const k in R) { const r = R[k], g = /stip|scalp|braid|cloth/.test(k) ? GUT : 1.5; H.UV[k] = [(r[0] + g) / 1024, (r[1] + g) / 1024, (r[0] + r[2] - g) / 1024, (r[1] + r[3] - g) / 1024]; }
  let tex = null; H.texMs = 0;
  H.hairTex = function () {
    if (tex) return tex; const t0 = performance.now(); for (let i = 0; i < 8; i++) longTile(i); curlTile(0); curlTile(1); scalpTiles(); for (let i = 0; i < 3; i++) browTile(i); braidTile(); tuftTile(); clothTile();
    tex = new THREE.DataTexture(px, S, S, THREE.RGBAFormat); tex.mipmaps = mips(); tex.generateMipmaps = false; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = Q ? 2 : 4; tex.clone = () => tex; tex.needsUpdate = true; H.texMs = Math.round(performance.now() - t0); return tex;
  };
  H.hairPx = () => ({ data: px, S: S });
})();
