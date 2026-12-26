/* 잿빛 고리 · ppbody1 — 옷감: 주름·솔기 그림(배열 무늬 한 장)과 짜임 그림을 켤 때 셈해 만든다. 재질은 하나뿐이다(사람마다의 색은 정점에 있다)
   PP.layer(이름, su, sv, 그리는 함수(L), 크기): 가로 su m, 세로 sv m인 천 한 폭. 크기는 한 장(512)에서 차지하는 [가로, 세로] 몫(1, 0.5, 0.25). 처음 쓰일 때 그린다.
   가로가 1이면 u가 이어지고(통, 소매), 1보다 작으면 u는 0..1 안에서만 쓴다. L.folds(구운 주름, 배율), L.line(점들, {w, h}), L.stitch, L.ribs, L.mask… 높이(m)로 그리면 기울기와 그늘은 저절로 셈한다 */
(function () {
  'use strict';
  const G = window.G, PP = G.PP, K = PP.kit, Q = !!G.isQuest, SZ = Q ? 256 : 512, st = K.st, cl = K.cl;
  const list = [], pages = [], hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, sm = (t) => t * t * (3 - 2 * t);
  const HT = new Float32Array(65536); { let r = 20251; for (let i = 0; i < 65536; i++) { r = (r * 16807) % 2147483647; HT[i] = r / 2147483647; } }
  const noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y), p = x - a, q = y - b, u = p * p * (3 - 2 * p), v = q * q * (3 - 2 * q), i = (a & 255) | ((b & 255) << 8), j = ((a + 1) & 255) | ((b & 255) << 8), k = (a & 255) | (((b + 1) & 255) << 8), l = ((a + 1) & 255) | (((b + 1) & 255) << 8); return (HT[i] * (1 - u) + HT[j] * u) * (1 - v) + (HT[k] * (1 - u) + HT[l] * u) * v; };
  let bt = new Float32Array(0), bc = new Float32Array(0);
  function blur(a, w, h, r) {                                  // 상자 흐림 두 번(u는 이어짐). 세로는 줄 단위로 더해 간다(빠르다)
    const n = w * h, d = new Float32Array(n), k = 1 / (2 * r + 1); if (bt.length < n) bt = new Float32Array(n); if (bc.length < w) bc = new Float32Array(w); const t = bt, c = bc; let s = a;
    for (let p = 0; p < 2; p++) {
      for (let y = 0; y < h; y++) { const o = y * w, e = o + w; let v = 0; for (let x = -r; x <= r; x++) v += s[o + ((x + w) % w)]; let i = o, f = o + r + 1, g = o - r + w; for (; i < e; i++, f++, g++) { if (f >= e) f -= w; if (g >= e) g -= w; t[i] = v * k; v += s[f] - s[g]; } }
      c.fill(0); for (let y = -r; y <= r; y++) { const o = cl(y, 0, h - 1) * w; for (let x = 0; x < w; x++) c[x] += t[o + x]; }
      for (let y = 0; y < h; y++) { const o = y * w, f = Math.min(h - 1, y + r + 1) * w, g = Math.max(0, y - r) * w; for (let x = 0; x < w; x++) { d[o + x] = c[x] * k; c[x] += t[f + x] - t[g + x]; } } s = d; }
    return d;
  }
  const fresh = [], LW = 96;                                               // 그물을 들 때 쓰는 성긴 높이 그림
  class Layer {
    constructor(name, su, sv, paint, z) { const k = !z ? [1, 1] : z.length ? z : [z, z]; this.id0 = list.length; this.name = name; this.su = su; this.sv = sv; this.W = SZ * k[0]; this.H = SZ * k[1]; this.paint = paint; this.on = false; this.f = this.h = this.m = null; this.place(k[0] * 4, k[1] * 4); }
    /* 한 장(4 × 4칸)에서 빈자리를 찾는다. 작은 그림 여럿이 한 장을 나눠 쓴다 */
    place(w, h) { for (let p = 0; ; p++) { const g = pages[p] || (pages[p] = new Uint8Array(16)); for (let y = 0; y + h <= 4; y += h) for (let x = 0; x + w <= 4; x += w) { let ok = 1; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (g[(y + j) * 4 + x + i]) ok = 0; if (!ok) continue; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g[(y + j) * 4 + x + i] = 1; this.id = p; this.x = (x * SZ) / 4; this.y = (y * SZ) / 4; const pu = w < 4 ? 1.5 / SZ : 0, pv = h < 4 ? 1.5 / SZ : 0; this.T = [x / 4 + pu, w / 4 - 2 * pu, y / 4 + pv, h / 4 - 2 * pv]; return; } } }
    /* 그림을 그린다(한 번만) */
    need() { if (this.on) return this; this.on = true; const t = performance.now(); this.h = new Float32Array(this.W * this.H); this.m = new Float32Array(this.W * this.H); if (this.paint) this.paint(this); this.done(); fresh.push(this); PP.paintMs = (PP.paintMs || 0) + performance.now() - t; return this; }
    /* 구운 주름을 얹는다(여러 번 부르면 더해진다). k 배율, o.v0·v1: 이 천의 세로에서 차지하는 자리, o.du: 둘레로 돌리기, o.even: 얼룩 없이 그대로(통째로 드리운 바지 주름 drapeA~D) */
    folds(name, k, o) {
      const F = PP.FOLD && PP.FOLD[name]; if (!F) return this; o = o || {}; if (!F.a) { const s = atob(F.d); F.a = new Float32Array(s.length); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); F.a[i] = (c > 127 ? c - 256 : c) * F.k; } }
      const S = this.W, H = this.H, wy = this.sv / 0.1 / H, cs = new Float32Array(S * 2), rr = this.su / 0.1 / 6.283; for (let x = 0; x < S; x++) { cs[x] = 20 + rr * Math.cos((x / S) * 6.2832); cs[x + S] = 20 + rr * Math.sin((x / S) * 6.2832); }
      const a = F.a, nu = F.nu, nv = F.nv, f = this.f || (this.f = new Float32Array(S * H)), v0 = o.v0 || 0, v1 = o.v1 === undefined ? 1 : o.v1, du = o.du || 0, even = !!o.even;
      for (let y = 0; y < H; y++) { const v = ((y + 0.5) / H - v0) / (v1 - v0); if (v < 0 || v > 1) continue; const gy = Math.min(nv - 1.001, v * (nv - 1)), j = gy | 0, q = gy - j, o0 = j * nu, o1 = o0 + nu; for (let x = 0; x < S; x++) { const gx = ((((x + 0.5) / S + du) % 1) + 1) % 1 * nu - 0.5, i0 = Math.floor(gx), p = gx - i0, i = (i0 + nu) % nu, e = (i + 1) % nu; f[y * S + x] += k * ((a[o0 + i] * (1 - p) + a[o0 + e] * p) * (1 - q) + (a[o1 + i] * (1 - p) + a[o1 + e] * p) * q) * (even ? 1 : 0.3 + 1.5 * sm(cl(noise(cs[x] + y * wy * 0.55 + 3.7 * this.id0, cs[x + S] + y * wy * 0.85 + 1.3), 0, 1))); } } return this;
    }
    /* uv 꺾은줄을 따라 높이 h(m, -면 골), 너비 w(m)인 줄을 긋는다. o.m: 색 바꿈 칸(0..1), o.dash: 땀 길이(m), o.flat: 납작한 띠 */
    line(p, o) {
      const S = this.W, H = this.H, w = o.w || 0.003, pu = (w * 1.6) / this.su, pv = (w * 1.6) / this.sv; let run = 0;
      for (let q = 0; q < p.length - 1; q++) {
        const a = p[q], b = p[q + 1], lx = (b[0] - a[0]) * this.su, ly = (b[1] - a[1]) * this.sv, L = Math.hypot(lx, ly) || 1e-6, x0 = Math.floor((Math.min(a[0], b[0]) - pu) * S), x1 = Math.ceil((Math.max(a[0], b[0]) + pu) * S), y0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - pv) * H)), y1 = Math.min(H - 1, Math.ceil((Math.max(a[1], b[1]) + pv) * H));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = ((x + 0.5) / S - a[0]) * this.su, py = ((y + 0.5) / H - a[1]) * this.sv, t = (px * lx + py * ly) / L; if (t < 0 || t > L) continue; const d = Math.abs(px * ly - py * lx) / L / w; let f = o.flat ? 1 - st(0.8, 1.2, d) : Math.exp(-d * d * 2.2); if (f < 0.01) continue; if (o.dash && ((t + run) / o.dash) % 1 > 0.62) f *= 0.15; const i = y * S + ((x % S) + S) % S; if (o.h) this.h[i] += o.h * f; if (o.m) this.m[i] = Math.max(this.m[i], o.m * f); }
        run += L;
      } return this;
    }
    /* 겹쳐 박은 솔기: 골 하나 + 옆에 박음질 한두 줄 */
    seam(p, o) { o = o || {}; this.line(p, { w: 0.0035, h: -0.0016 }); const dx = o.dx || 0, dy = o.dy || 0; for (const k of o.rows || [0.006]) this.stitch(p.map((q) => [q[0] + (dx * k) / this.su, q[1] + (dy * k) / this.sv]), o); return this; }
    stitch(p, o) { return this.line(p, { w: 0.0016, h: -0.0009, m: (o && o.m) || 0, dash: Q ? 0 : 0.006 }); }
    /* 네모(주머니 따위): 모서리가 들리고 둘레를 박는다 */
    rect(u0, v0, u1, v1, o) { const p = [[u0, v0], [u1, v0], [u1, v1], [u0, v1], [u0, v0]]; if (o.lift) this.each((u, v, i) => { if (u > u0 && u < u1 && v > v0 && v < v1) this.h[i] += o.lift; }, v0, v1); if (o.seam !== false) this.line(p, { w: 0.003, h: -0.0012 }); const a = 0.006 / this.su, b = 0.006 / this.sv; if (o.stitch !== false) this.stitch([[u0 + a, v0 + b], [u1 - a, v0 + b], [u1 - a, v1 - b], [u0 + a, v1 - b], [u0 + a, v0 + b]], o); return this; }
    each(fn, v0, v1) { const S = this.W, H = this.H, y0 = v0 === undefined ? 0 : Math.max(0, Math.floor(v0 * H)), y1 = v1 === undefined ? H : Math.min(H, Math.ceil(v1 * H)); for (let y = y0; y < y1; y++) for (let x = 0; x < S; x++) fn((x + 0.5) / S, (y + 0.5) / H, y * S + x); return this; }
    /* 골지(시보리): 세로 줄. n 둘레의 골 수 */
    ribs(v0, v1, n, h) { return this.each((u, v, i) => { this.h[i] += h * Math.sin(u * n * Math.PI * 2) * st(v0 - 0.004, v0 + 0.006, v) * st(v1 + 0.004, v1 - 0.006, v); }, v0 - 0.01, v1 + 0.01); }
    button(u, v, r, m) { return this.each((a, b, i) => { const d = Math.hypot((a - u) * this.su, (b - v) * this.sv) / r; if (d < 1.3) { this.h[i] += 0.0022 * (1 - st(0.85, 1.05, d)) - 0.0008 * (1 - st(0.4, 0.7, d)); this.m[i] = Math.max(this.m[i], (m === undefined ? 1 : m) * (1 - st(0.9, 1.05, d))); } }, v - (r * 1.4) / this.sv, v + (r * 1.4) / this.sv); }
    done() {
      const S = this.W, H = this.H, n = S * H, f = this.f, out = new Uint8Array(n * 4), T = new Float32Array(n), Z = Math.max(S, H); let lowS = null;
      if (f) { const r = Math.max(1, Math.round((0.007 / Math.max(this.su, this.sv * 0.8)) * Z)); lowS = blur(f, S, H, r); this.low = new Float32Array(LW * LW); for (let y = 0; y < LW; y++) for (let x = 0; x < LW; x++) this.low[y * LW + x] = lowS[(((y + 0.5) / LW * H) | 0) * S + (((x + 0.5) / LW * S) | 0)]; }
      for (let i = 0; i < n; i++) T[i] = this.h[i] + (f ? f[i] - lowS[i] * 0.72 : 0);
      const full = f ? f.map((v, i) => v + this.h[i]) : this.h, c1 = blur(full, S, H, Math.max(1, Math.round(Z * 0.006))), c2 = blur(full, S, H, Math.max(2, Math.round(Z * 0.02))), kx = S / (2 * this.su), ky = H / (2 * this.sv);
      for (let y = 0; y < H; y++) { const ya = Math.max(0, y - 1) * S, yb = Math.min(H - 1, y + 1) * S, o = y * S; for (let x = 0; x < S; x++) { const i = o + x, xa = o + ((x + S - 1) % S), xb = o + ((x + 1) % S), sx = (T[xb] - T[xa]) * kx, sy = (T[yb + x] - T[ya + x]) * ky, cv = (full[i] - c1[i]) * 170 + (full[i] - c2[i]) * 42; out[i * 4] = 128 + cl(sx * 0.7, -1, 1) * 127; out[i * 4 + 1] = 128 + cl(sy * 0.7, -1, 1) * 127; out[i * 4 + 2] = 255 * cl(0.7 + cv, 0, 1); out[i * 4 + 3] = 255 * cl(this.m[i], 0, 1); } }
      this.px = out; this.h = this.m = this.f = null; return this;
    }
    geo(u, v) { if (!this.low) return 0; const x = ((u % 1) + 1) % 1 * LW - 0.5, y = cl(v * LW - 0.5, 0, LW - 1.001), a = Math.floor(x), b = y | 0, p = x - a, q = y - b, i = (a + LW) % LW, j = (i + 1) % LW, l = this.low, o = b * LW; return (l[o + i] * (1 - p) + l[o + j] * p) * (1 - q) + (l[o + LW + i] * (1 - p) + l[o + LW + j] * p) * q; }
  }
  PP.layer = function (name, su, sv, paint, size) { const L = new Layer(name, su, sv, paint, size); list.push(L); PP.layers[name] = L; return L; };
  PP.layer('flat', 1, 1, null, 0.25).need();

  /* ───── 짜임 ───── 한 칸 2.4 cm 네모, 128 화소. R G 기울기, B 밝기(0.5가 그대로), A 매끈함 */
  const WS = 128, wl = [];
  function weave(name, fn) { const h = new Float32Array(WS * WS), l = new Float32Array(WS * WS).fill(0.5), out = new Uint8Array(WS * WS * 4), o = [0, 0.5]; for (let y = 0; y < WS; y++) for (let x = 0; x < WS; x++) { fn(x, y, o); h[y * WS + x] = o[0]; l[y * WS + x] = o[1]; }
    for (let y = 0; y < WS; y++) for (let x = 0; x < WS; x++) { const i = y * WS + x, sx = h[y * WS + ((x + 1) % WS)] - h[y * WS + ((x + WS - 1) % WS)], sy = h[((y + 1) % WS) * WS + x] - h[((y + WS - 1) % WS) * WS + x]; out[i * 4] = 128 + cl(sx, -1, 1) * 127; out[i * 4 + 1] = 128 + cl(sy, -1, 1) * 127; out[i * 4 + 2] = 255 * cl(l[i], 0, 1); out[i * 4 + 3] = 255; } PP.WEAVE[name] = wl.length; wl.push(out); }
  const TAU = Math.PI * 2, per = (x, y, n, s) => { const g = WS / n, a = Math.floor(x / g), b = Math.floor(y / g), u = sm(x / g - a), v = sm(y / g - b), h = (i, j) => hash((i % n) + s, (j % n) + s * 3); return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - v) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * v; };
  weave('flat', (x, y, o) => { o[0] = 0; o[1] = 0.5; });
  weave('twill', (x, y, o) => { const t = ((x + y * 1) % 8) / 8, r = per(x, y, 32, 1) - 0.5; o[0] = 0.22 * Math.sin(t * TAU) + r * 0.15; o[1] = 0.5 + 0.05 * Math.sin(t * TAU) + (per(x, y, 8, 5) - 0.5) * 0.09 + r * 0.06; });            // 면 능직(건빵 바지, 재킷)
  weave('denim', (x, y, o) => { const t = ((x + y) % 8) / 8, r = hash(x >> 1, y) - 0.5, s = per(x, y * 0 + 3, 64, 2) - 0.5; o[0] = 0.26 * Math.sin(t * TAU) + r * 0.12; o[1] = 0.5 + (t < 0.35 ? 0.16 : -0.05) + r * 0.09 + s * 0.12 + (per(x, y, 6, 7) - 0.5) * 0.1; });
  weave('jersey', (x, y, o) => { const u = (x % 8) / 8, v = ((y + (u < 0.5 ? x % 8 : 8 - (x % 8)) * 0.9) % 8) / 8; o[0] = 0.18 * Math.abs(Math.sin(u * TAU)) * (0.6 + 0.4 * Math.sin(v * TAU)); o[1] = 0.5 + 0.035 * Math.sin(v * TAU) + (per(x, y, 10, 3) - 0.5) * 0.08; });          // 티셔츠
  weave('fleece', (x, y, o) => { const r = per(x, y, 32, 4) - 0.5, s = per(x, y, 12, 9) - 0.5; o[0] = r * 0.45 + 0.1 * Math.abs(Math.sin((x / 16) * TAU)); o[1] = 0.5 + s * 0.14 + r * 0.1; });          // 후드티
  weave('nylon', (x, y, o) => { const g = x % 16 === 0 || y % 16 === 0 ? 1 : 0, r = hash(x, y) - 0.5; o[0] = g * 0.35 + r * 0.05; o[1] = 0.5 + g * 0.06 + r * 0.03; });
  weave('leather', (x, y, o) => { const a = per(x, y, 32, 6), b = per(x, y, 16, 11); o[0] = 0.55 * Math.abs(a - 0.5) + 0.5 * Math.abs(b - 0.5); o[1] = 0.5 + (b - 0.5) * 0.12 - Math.max(0, 0.08 - Math.abs(a - 0.5)) * 0.8; });
  weave('skin', (x, y, o) => { const a = per(x, y, 32, 8), b = per(x, y, 16, 13); o[0] = 0.16 * (a - 0.5) + 0.1 * Math.abs(b - 0.5); o[1] = 0.5 + (per(x, y, 5, 17) - 0.5) * 0.07 + (a - 0.5) * 0.04; });
  weave('rubber', (x, y, o) => { const a = per(x, y, 64, 12); o[0] = 0.12 * a; o[1] = 0.5 + (per(x, y, 9, 14) - 0.5) * 0.08; });
  weave('mesh', (x, y, o) => { const u = Math.sin((x / 8) * TAU), v = Math.sin((y / 8) * TAU + (((x / 8) | 0) % 2) * Math.PI); o[0] = 0.3 * u * v; o[1] = 0.5 + (u * v > 0.35 ? -0.16 : 0.04); });

  /* 입던 옷의 구김과 얼룩(모든 천이 같이 쓴다): R G 접힌 금의 기울기, B 얼룩(0.5가 그대로), A 잔먼지. 한 칸 34 cm */
  { const h = new Float32Array(WS * WS), out = new Uint8Array(WS * WS * 4), P2 = (x, y, n, s) => per(((x % WS) + WS) % WS, ((y % WS) + WS) % WS, n, s), rg = (x, y, n, s) => 1 - Math.abs(P2(x, y, n, s) * 2 - 1), a = new Float32Array(WS * WS);
    for (let y = 0; y < WS; y++) for (let x = 0; x < WS; x++) { const wx = x + (P2(x, y, 4, 21) - 0.5) * 34 + (P2(x, y, 9, 25) - 0.5) * 9, wy = y + (P2(x, y, 4, 23) - 0.5) * 34 + (P2(x, y, 9, 27) - 0.5) * 9, r1 = rg(wx, wy, 5, 31), r2 = rg(wx + wy * 0.0, wy, 11, 37), m = st(0.3, 0.75, P2(x, y, 3, 41)); h[y * WS + x] = 1.7 * Math.pow(r1, 5) * (0.35 + 0.65 * m) + 0.75 * Math.pow(r2, 4) * (1 - 0.6 * m) + 0.5 * P2(x, y, 7, 43) + 0.12 * P2(x, y, 32, 47); }
    for (let y = 0; y < WS; y++) for (let x = 0; x < WS; x++) { const i = y * WS + x, sx = h[y * WS + ((x + 1) % WS)] - h[y * WS + ((x + WS - 1) % WS)], sy = h[((y + 1) % WS) * WS + x] - h[((y + WS - 1) % WS) * WS + x]; out[i * 4] = 128 + cl(sx * 1.5, -1, 1) * 127; out[i * 4 + 1] = 128 + cl(sy * 1.5, -1, 1) * 127; out[i * 4 + 2] = 255 * cl(0.5 + (P2(x, y, 3, 51) - 0.5) * 0.62 + (P2(x, y, 8, 53) - 0.5) * 0.4 + (P2(x, y, 32, 55) - 0.5) * 0.16, 0, 1); out[i * 4 + 3] = 255 * cl(P2(x, y, 16, 57) * 0.55 + P2(x, y, 5, 59) * 0.45, 0, 1); } PP.WEAVE.worn = wl.length; wl.push(out); }

  /* ───── 재질 ───── 모든 사람의 몸·옷·신·손이 재질 하나를 같이 쓴다. ppA 색1+그늘, ppB 색2+거침, ppM 천 위의 자리(m)·그림 번호·짜임 번호 */
  const U = { ppMap: { value: null }, ppWv: { value: null }, ppK: { value: new THREE.Vector4(1.45, 0.42, 0.8, 0) } };
  function arrayTex(px, s, aniso) { const d = px.d || new Uint8Array(px.length * s * s * 4); if (!px.d) px.forEach((p, i) => d.set(p, i * s * s * 4)); const t = new THREE.DataArrayTexture(d, s, s, px.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; t.clone = () => t; return t; }
  const VP = 'attribute vec4 ppA;\nattribute vec4 ppB;\nattribute vec4 ppM;\nattribute vec2 ppU;\nvarying vec4 vA;\nvarying vec4 vB;\nvarying vec4 vM;\nvarying vec4 vU;\n';
  /* 살의 셈(번짐, 붉은 그늘, 햇빛 누르기)은 얼굴과 한 식이어야 목과 손목에서 빛깔이 이어진다: G.PF.GL을 쓰고, 얼굴 파일이 없을 때만 같은 식의 사본을 쓴다 */
  /* pfAoS의 되비침은 Jimenez 외 2016의 근사식이다 */
  const GL0 = { fn: `
    vec3 pfWrapS( float d, float k ) { vec3 w = vec3( 0.155, 0.115, 0.095 ) * k, x = clamp( ( d + w ) / ( 1.0 + w ), 0.0, 1.0 ); return mix( vec3( clamp( d, 0.0, 1.0 ) ), x * mix( vec3( 1.0 ), x, 0.36 * k ), k ); }
    vec3 pfAoS( float ao, vec3 al, float k ) { float a = 1.0 - pow( max( 1.0 - ao, 0.0 ), mix( 1.0, 1.35, k ) ); vec3 b = max( vec3( a ), ( ( a * ( 2.04 * al - 0.33 ) + ( 0.64 - 4.8 * al ) ) * a + ( 2.755 * al + 0.69 ) ) * a ); b = mix( b, vec3( dot( b, vec3( 0.4, 0.5, 0.1 ) ) ), 0.45 ); return mix( vec3( ao ), pow( b, vec3( 0.93, 1.0, 1.03 ) ) * 1.24 * ( 1.0 + 0.40 * smoothstep( 0.20, 0.05, dot( al, vec3( 0.4, 0.5, 0.1 ) ) ) ), k ); }
    vec3 pfTone( vec3 c, float k ) { float l = dot( c, vec3( 0.32, 0.58, 0.10 ) ), a = 0.38; if ( k < 0.1 || l < a ) return c; float m = a + 0.44 * ( 1.0 - exp( ( a - l ) / 0.44 ) ); return c * mix( 1.0, m / l, k ); }
  `, warm: 'vec3( 1.17, 1.0, 0.87 )', sun: 'vec3( 0.94, 0.905, 1.04 )' };
  /* 사진 같은 얼굴을 단 사람(ppK.w = 1): 목에서 가슴·팔·손까지 한 살로 보이게 pfrskin.js의 셈(퍼진 빛, 흐린 하늘의 몫, 간접광의 배, 누르기, 하늘의 비침)을 그대로 쓴다. 한쪽을 고치면 다른 쪽도 고친다 */
  const SKN = `
    float skSoft = 0.0;
    float skL( vec3 c ) { return dot( c, vec3( 0.32, 0.58, 0.10 ) ); }
    vec3 skShade( float s ) { return vec3( mix( s, sqrt( s ), 0.26 * ( 1.0 - s ) ), s, s * mix( 0.93, 1.0, s ) ); }
    float skDV( float a, float nh, float nl, float nv ) { float a2 = a * a, d = nh * nh * ( a2 - 1.0 ) + 1.0, k = a * 0.5; return a2 / ( 3.14159 * d * d ) * 0.25 / ( ( nl * ( 1.0 - k ) + k ) * ( nv * ( 1.0 - k ) + k ) ); }
#if NUM_DIR_LIGHTS > 0 && NUM_HEMI_LIGHTS > 0
#define skTone( c, al ) skTone0( c, al, skDim0( directionalLights[ 0 ].color, hemisphereLights[ 0 ].skyColor, pmKey.x, ilO, textureLod( ilC, ( ( ( - vViewPosition - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix ) ).xz - ilO.xy ) * ilS.x, 0.0 ), ( ( ( - vViewPosition - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix ) ).xz - ilO.xy ) * ilS.x, ( ( - vViewPosition - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix ) ).y ) )
#else
#define skTone( c, al ) skTone0( c, al, vec2( 1.0, 0.0 ) )
#endif
    vec3 skDir( vec3 n, vec3 l, vec3 col, vec3 v, vec3 al ) {
      float d = dot( n, l ), so = 0.0;
      #if NUM_DIR_LIGHTS > 0
        if ( dot( l, directionalLights[0].direction ) > 0.9999 ) {
          vec3 c0 = directionalLights[0].color; float s = mix( 1.0, clamp( skL( col ) / max( skL( c0 ), 1e-4 ), 0.0, 1.0 ), smoothstep( 0.04, 0.46, d ) ); col = c0 * skShade( s );
          #if NUM_HEMI_LIGHTS > 0
            so = 1.0 - smoothstep( 1.3, 2.9, skL( col ) / max( max( s, 0.05 ) * skL( hemisphereLights[0].skyColor ), 1e-3 ) );
          #endif
          skSoft = so; }
      #endif
      vec3 b = vec3( 0.19, 0.082, 0.053 ), x = clamp( ( d + b ) / ( 1.0 + b ), 0.0, 1.0 ), w = x * mix( vec3( 1.0 ), x, b );
      w = mix( w, pow( clamp( ( d + vec3( 0.34, 0.28, 0.26 ) ) / vec3( 1.34, 1.28, 1.26 ), 0.0, 1.0 ), vec3( 1.5 ) ), 0.65 );
      vec3 lc = mix( col, vec3( skL( col ) ), 0.38 ), H = normalize( l + v ); float nl = max( d, 0.0 ), nv = max( dot( n, v ), 0.0 ), nh = max( dot( n, H ), 0.0 ), vh = max( dot( v, H ), 0.0 ), r = 0.535 * mix( 1.0, 1.25, so ), F = 0.028 + 0.972 * exp2( ( -5.55473 * vh - 6.98316 ) * vh ), gv = 1.0 - nv;
      skSp += lc * ( 0.52 * nl * F * mix( skDV( r * r * 2.25, nh, nl, nv ), skDV( r * r * 0.64, nh, nl, nv ), 0.42 ) + 0.018 * gv * gv * gv * clamp( d * 0.75 + 0.45, 0.0, 1.0 ) * ( 1.0 + 2.2 * pow( clamp( - dot( l, v ), 0.0, 1.0 ), 2.0 ) ) * ( 0.5 + al ) );
      return mix( w, vec3( 0.335 + 0.23 * d ), so ) * lc;
    }
    /* x_light: pfrskin.js와 같은 셈 */ vec2 skDim0( vec3 sun, vec3 sky, float key, vec4 o, vec4 c, vec2 q, float y ) { if ( key > 0.001 ) return vec2( 1.0, 0.0 ); vec2 d = abs( q - 0.5 ); float ed = max( d.x, d.y ), ins = o.w <= 0.0 || ed >= 0.5 ? 0.0 : smoothstep( 0.38, 0.62, c.g ) * smoothstep( -0.12, 0.12, c.r * 32.0 + o.z - y ) * min( o.w, 1.0 ) * smoothstep( 0.5, 0.43, ed ); float s = smoothstep( 0.25, 1.2, dot( sun, vec3( 0.32, 0.58, 0.10 ) ) * 0.31831 ), h = mix( 0.82, 0.62, smoothstep( 0.15, 0.40, dot( sky, vec3( 0.32, 0.58, 0.10 ) ) * 0.31831 ) ); return vec2( min( mix( h, 1.0, s ), mix( 1.0, 0.62, ins ) ), ins ); }
    vec3 skTone0( vec3 c, vec3 al, vec2 dm ) { float a = skL( al ), l = skL( c ), e = l / max( a, 1e-3 ), e2 = e < 1.0 ? e : 1.0 + 0.3 * ( 1.0 - exp( ( 1.0 - e ) / 0.55 ) ); e2 *= mix( dm.x, 1.0, smoothstep( 1.2, 3.0, e ) ); c = max( l + ( c - l ) * pow( clamp( e2, 0.12, 1.7 ), ( e2 > 1.0 ? 0.35 : 0.85 ) * clamp( 0.03 + 1.05 * a, 0.05, 0.62 ) ), 0.0 ); return c * ( e2 / max( e, 1e-3 ) ); }
  `;
  const FP = 'uniform mediump sampler2DArray ppMap;\nuniform mediump sampler2DArray ppWv;\nuniform vec4 ppK;\nvarying vec4 vA;\nvarying vec4 vB;\nvarying vec4 vM;\nvarying vec4 vU;\nvec4 ppT; vec4 ppW; vec4 ppN; float ppS = 0.0, ppC = 0.0, ppI = 0.0; vec3 skSp = vec3( 0.0 );\n';
  const cut = (s, a, b) => { if (s.indexOf(a) < 0) { console.error('ppbody1: 셰이더 조각이 없다 ' + a.slice(0, 60)); return s; } return s.replace(a, b); };
  /* 짜임마다 구김이 지는 만큼: flat twill denim jersey fleece nylon leather skin rubber mesh */
  const CR = [0.5, 0.95, 0.85, 0.6, 0.4, 0.75, 0.45, 0, 0.12, 0.35], FZ = [0.3, 0.55, 0.45, 0.7, 1.0, 0.15, 0.1, 0, 0, 0.3];
  const arr = (a) => { while (a.length < wl.length) a.push(0); return 'float[' + a.length + '](' + a.map((v) => v.toFixed(2)).join(', ') + ')'; };
  function patch(mat, near) {
    mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); const GL = (G.PF && G.PF.GL) || GL0, CH = THREE.ShaderChunk, DN = 'vec3 irradiance = dotNL * directLight.color;', DW = 'vec3 irradiance; if ( ppS * ppK.w > 0.5 ) irradiance = skDir( geometry.normal, directLight.direction, directLight.color, geometry.viewDir, material.diffuseColor ); else irradiance = pfWrapS( dot( geometry.normal, directLight.direction ), ppS ) * mix( vec3( 1.0 ), ' + GL.sun + ', ppS ) * directLight.color;';
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <begin_vertex>', '#include <begin_vertex>\n vA = vec4(pow(ppA.rgb, vec3(2.2)), ppA.a); vB = vec4(pow(ppB.rgb, vec3(2.2)), ppB.a); vM = ppM; vU = vec4(ppU, 0.9, position.y);\n#ifdef USE_SKINNING\n { vec4 fI = getBoneMatrix(39.0)[0]; for (int i = 0; i < 4; i++) { float b = skinIndex[i], w = skinWeight[i]; vU.z += w * 0.55 * (abs(b - 11.0) < 0.5 ? fI.x : abs(b - 12.0) < 0.5 ? fI.y : abs(b - 23.0) < 0.5 ? fI.z : abs(b - 24.0) < 0.5 ? fI.w : 0.0); } }\n#else\n vU.w = 1.2;\n#endif\n');
      let f = s.fragmentShader; f = cut(f, '#include <common>', '#include <common>\n' + FP + GL.fn);
      /* 색: 짜임 + 얼룩 + 등마루의 바램과 골의 짙음 + 바짓단과 신발의 흙먼지 */
      f = cut(f, '#include <map_fragment>', `#include <map_fragment>
        const float ppCr[${wl.length}] = ${arr(CR.slice())}; const float ppFz[${wl.length}] = ${arr(FZ.slice())};
        ppT = texture( ppMap, vec3( vU.xy, floor( vM.z + 0.5 ) ) ); { float wi = floor( vM.w + 0.5 ); int w = int( wi ); ppS = 1.0 - step( 0.5, abs( wi - ${PP.WEAVE.skin}.0 ) ); ppC = ppCr[ w ]; ppI = ppFz[ w ]; ppW = texture( ppWv, vec3( vM.xy * 41.7, wi ) ); }
        ppN = texture( ppWv, vec3( vM.xy * vec2( 2.9, 2.5 ) + vM.z * 0.37, ${PP.WEAVE.worn}.0 ) );
        { vec3 c = mix( vA.rgb, vB.rgb, ppT.a ) * ( 0.86 + 0.2 * ppT.b ) * ( 0.35 + 1.3 * ppW.b );
          if ( ppS < 0.5 ) { float cv = ppT.b - 0.7, l = dot( c, vec3( 0.3, 0.6, 0.1 ) ), k = ppC * 0.9 + 0.1; c = mix( vec3( l ), c, ppK.z ) + 0.0035; c *= 1.0 + ( ppN.b - 0.5 ) * 0.34 * k; c = mix( c, vec3( l ) * 1.12 + 0.012, clamp( cv * 1.5, 0.0, 0.32 ) * k ); c *= 1.0 + min( cv, 0.0 ) * 0.7;
            float d = smoothstep( 0.42, 0.03, vU.w ) * smoothstep( 0.25, 0.85, ppN.a + 0.35 * smoothstep( 0.2, 0.0, vU.w ) ); c = mix( c, vec3( 0.205, 0.165, 0.118 ), d * 0.30 ); }
          else if ( ppK.w > 0.5 ) c *= 1.0 + ( ppN.b - 0.5 ) * vec3( 0.03, -0.05, -0.06 ) + ( ppN.a - 0.5 ) * 0.05;
          else c *= vec3( 0.90, 0.905, 0.82 ) + ( ppN.b - 0.5 ) * vec3( 0.10, -0.10, -0.12 ) + ( ppN.a - 0.5 ) * 0.10 - 0.05 * smoothstep( 0.55, 1.0, length( ppN.xy * 2.0 - 1.0 ) );      /* 핏기와 잔얼룩 */
          diffuseColor.rgb = c; }`);
      if (near && mat.isMeshStandardMaterial) f = cut(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( clamp( vB.a + ( 0.7 - ppT.b ) * 0.12 + ( ppN.a - 0.5 ) * 0.16, 0.2, 1.0 ), clamp( vB.a, 0.46, 0.7 ), ppS );');
      /* 결: 주름 그림 + 짜임 + 구김(주름진 곳과 굽은 관절에서 세다) */
      f = cut(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 sl = ( ppT.xy * 2.0 - 1.0 ) * ppK.x * vU.z + ( ppW.xy * 2.0 - 1.0 ) * 0.55 + ( ppN.xy * 2.0 - 1.0 ) * ppC * ppK.y * ( 0.3 + 0.7 * smoothstep( 0.02, 0.12, abs( ppT.b - 0.7 ) ) ) * vU.z;
          vec3 q0 = dFdx( -vViewPosition ), q1 = dFdy( -vViewPosition ); vec2 s0 = dFdx( vM.xy ), s1 = dFdy( vM.xy ); vec3 c0 = cross( q1, normal ), c1 = cross( normal, q0 ), T = c0 * s0.x + c1 * s1.x, Bt = c0 * s0.y + c1 * s1.y; float dt = max( dot( T, T ), dot( Bt, Bt ) ); if ( dt > 0.0 ) { float k = inversesqrt( dt ); normal = normalize( normal - ( T * sl.x + Bt * sl.y ) * k ); }
          if ( ppS * ppK.w > 0.5 ) { vec3 V = normalize( vViewPosition ); float nv = dot( normal, V ); if ( nv < 0.05 ) normal = normalize( normal + V * ( 0.05 - nv ) ); } }`);
      if (mat.isMeshStandardMaterial) f = cut(f, '#include <lights_physical_pars_fragment>', SKN + cut(CH.lights_physical_pars_fragment, DN, DW)); else f = cut(f, '#include <lights_lambert_pars_fragment>', SKN + cut(CH.lights_lambert_pars_fragment, DN, DW));
      /* 그늘: 살은 얼굴과 같은 붉은 그늘, 천은 비스듬히 볼 때 잔털이 빛을 머금는다(플라스틱처럼 보이지 않게) */
      f = cut(f, '#include <aomap_fragment>', `if ( ppS * ppK.w > 0.5 ) {
          float o = vA.a * clamp( 1.0 + ( ppT.b - 0.7 ) * vU.z, 0.0, 1.0 ); vec3 a = pow( vec3( o ), vec3( 0.92, 1.0, 1.02 ) ), V = normalize( vViewPosition ), up = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
          #if NUM_HEMI_LIGHTS > 0
            { vec3 sk = hemisphereLights[0].skyColor, gr = hemisphereLights[0].groundColor; float nv = max( dot( V, normal ), 0.0 ), gv = 1.0 - nv, env = skL( reflectedLight.indirectDiffuse ) * 3.14159 / max( skL( diffuseColor.rgb * mix( gr, sk, 0.5 * dot( normal, up ) + 0.5 ) ), 1e-3 ), a4 = min( 0.2025, exp2( -9.28 * nv ) ) * 0.45 + 0.0274;
              skSp += mix( gr * 0.8, sk, smoothstep( -0.55, 0.65, dot( reflect( - V, normal ), up ) ) ) * RECIPROCAL_PI * env * ( 0.028 * ( 0.7254 - 1.04 * a4 ) + max( 1.04 * a4 - 0.0279, 0.0 ) + 0.055 * gv * gv * gv ) * o * o * 0.75; }
          #endif
          reflectedLight.indirectDiffuse *= a * mix( vec3( 1.27, 1.24, 1.19 ), vec3( 1.03, 1.0, 0.985 ), skSoft ) * ( 1.0 + 1.10 * smoothstep( 0.60, -0.75, dot( normal, up ) ) ); reflectedLight.directDiffuse *= mix( vec3( 1.0 ), a, 0.38 );
          reflectedLight.directSpecular = vec3( 0.0 );
        } else { float o = vA.a * clamp( 1.0 + ( ppT.b - 0.7 ) * vU.z, 0.0, 1.0 ); vec3 a = pfAoS( o, diffuseColor.rgb, ppS ) * mix( vec3( 1.0 ), ${GL.warm}, ppS ); reflectedLight.indirectDiffuse *= mix( vec3( o * 1.1 ), a, ppS ); reflectedLight.directDiffuse *= mix( vec3( mix( 0.45, 1.0, o ) ), mix( vec3( 1.0 ), a, 0.38 ), ppS );
          float fz = 1.0 - max( dot( normal, normalize( vViewPosition ) ), 0.0 ); fz = fz * fz * fz * ppI; reflectedLight.directSpecular *= mix( 1.0, 0.72 * o, ppS ); if ( ppS > 0.5 ) reflectedLight.directSpecular /= 1.0 + 5.0 * max( reflectedLight.directSpecular.r, reflectedLight.directSpecular.g ); reflectedLight.indirectDiffuse *= 1.0 + 0.9 * fz; reflectedLight.directDiffuse *= 1.0 + 0.55 * fz; }`);
      f = cut(f, '#include <output_fragment>', 'if ( ppS * ppK.w > 0.5 ) outgoingLight = skTone( outgoingLight, diffuseColor.rgb ) + skSp / ( 1.0 + 0.9 * max( skSp.r, skSp.g ) ); else outgoingLight = pfTone( outgoingLight, mix( 0.55, 1.0, ppS ) );\n#include <output_fragment>');
      s.fragmentShader = f;
    }; mat.customProgramCacheKey = () => 'pp4' + (near ? 1 : 0) + (G.PF && G.PF.GL ? 'f' : ''); return PP.hook(mat);
  }
  PP.mats = null;
  let map = null, mapN = 0;
  /* 새로 그린 그림을 무늬 배열에 옮긴다. 이미 GPU에 올라간 뒤면 그 장의 그 자리만 다시 올린다 */
  PP.flush = function () {
    if (!map || (map.image.depth < pages.length)) { const d = new Uint8Array(pages.length * SZ * SZ * 4); for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = 128; d[i + 2] = 178; } if (map) { d.set(map.image.data); map.dispose(); } map = U.ppMap.value = arrayTex({ length: pages.length, d: d }, SZ, Q ? 2 : 4); mapN = 0; PP.texMB = ((pages.length * SZ * SZ + wl.length * WS * WS) * 4 * 1.334) / 1048576; }
    if (!fresh.length) return; const d = map.image.data, R = G.renderer, wt = R && R.properties.get(map), live = wt && wt.__webglTexture && !map.needsUpdate && wt.__version === map.version, gl = live && R.getContext(); if (live) { R.state.bindTexture(gl.TEXTURE_2D_ARRAY, wt.__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
    for (const L of fresh) { for (let y = 0; y < L.H; y++) d.set(L.px.subarray(y * L.W * 4, (y + 1) * L.W * 4), ((L.id * SZ + L.y + y) * SZ + L.x) * 4); if (live) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, L.x, L.y, L.id, L.W, L.H, 1, gl.RGBA, gl.UNSIGNED_BYTE, L.px); L.px = null; }
    if (live) { gl.generateMipmap(gl.TEXTURE_2D_ARRAY); R.state.unbindTexture(); } else map.needsUpdate = true; fresh.length = 0;
  };
  PP.getMats = function () { PP.flush(); U.ppK.value.w = G.PFR && G.PFR.bodyOf && G.PFR.real !== false && G.PFR.ready && !(G.PF && G.PF.real === false) ? 1 : 0; if (PP.mats) return PP.mats; U.ppWv.value = arrayTex(wl, WS, Q ? 1 : 4); PP.mats = [patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), true), patch(new THREE.MeshLambertMaterial({}), true)]; return PP.mats; };
  PP.noise = noise; PP.TU = U; PP.nLayers = () => list.length; PP.nPages = () => pages.length; PP.pageMap = () => list.map((l) => l.name + ' ' + l.id + ':' + l.x + ',' + l.y + ' ' + l.W + 'x' + l.H + (l.on ? '' : ' (아직)'));
})();
