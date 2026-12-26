/* 잿빛 고리 · breakfx — 부서지는 물건의 생김새와 소리. 상자·나무통·기름통·가스통·독·의자·울타리·좌판이 모두 여기서 만들어지고, 한 덩어리로 묶여 그리기 한 번에 나온다.
   물건마다 자세(자리·회전·칠)를 작은 그림 한 장에 적어 두고 꼭짓점 셰이더가 읽는다: 굴러다녀도 꼭짓점을 다시 올리지 않는다.
   물건의 종류와 움직임은 breakit.js에 있다. G.BX: 그림·조각·소리 */
(function () {
  'use strict';
  const G = window.G; if (!G || !window.THREE) return; const hyp = G.bkHyp;
  const Q = !!G.isQuest, T = G.TEX, BX = (G.BX = {}), rgb = G.hexRGB;
  const WOOD = 0xa8834f, WOOD2 = 0x8b6a42, OLD = 0x8f8676, DARK = 0x3b3027, IRON = 0x3a3d40, STEEL = 0x8d9496, RUB = 0x1d1e20, WHITE = 0xe4e2da, BLACK = 0x17181a;

  /* ── 모형 짓기 ── lv 0 가까이, 1 중간, 2 멀리(상자 하나 꼴). F: 0 그대로, 1 물건마다 다른 칠, 2 스스로 빛남 */
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), eu = new THREE.Euler();
  function Geo(lv) { this.lv = lv; this.p = []; this.n = []; this.c = []; this.t = []; this.f = []; this.i = []; this.T = T.wood; this.F = 0; this.M = null; }
  Geo.prototype.at = function (x, y, z, rx, ry, rz, fn) { const k = this.M, m = new THREE.Matrix4().makeRotationFromEuler(eu.set(rx || 0, ry || 0, rz || 0)); m.setPosition(x, y, z); this.M = k ? k.clone().multiply(m) : m; fn(); this.M = k; };
  Geo.prototype.v = function (x, y, z, nx, ny, nz, c, k) {
    if (this.M) { v3.set(x, y, z).applyMatrix4(this.M); x = v3.x; y = v3.y; z = v3.z; v3.set(nx, ny, nz).transformDirection(this.M); nx = v3.x; ny = v3.y; nz = v3.z; }
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0] * k, c[1] * k, c[2] * k); this.t.push(this.T); this.f.push(this.F); return this.p.length / 3 - 1;
  };
  Geo.prototype.quad = function (a, b, c, d, col, k0, k1) {
    const C = typeof col === 'number' ? rgb(col) : col, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; k0 = k0 === undefined ? 1 : k0; k1 = k1 === undefined ? k0 : k1;
    const i = this.v(a[0], a[1], a[2], nx, ny, nz, C, k0); this.v(b[0], b[1], b[2], nx, ny, nz, C, k0); this.v(c[0], c[1], c[2], nx, ny, nz, C, k1); this.v(d[0], d[1], d[2], nx, ny, nz, C, k1); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  Geo.prototype.quad2 = function (a, b, c, d, col, k0, k1) { this.quad(a, b, c, d, col, k0, k1); this.quad(b, a, d, c, col, k0, k1); };
  /* 상자: 가운데 자리와 크기, skip에 든 면(t u f k r l)은 만들지 않는다 */
  Geo.prototype.box = function (x, y, z, lx, ly, lz, col, skip, k0, k1) {
    const a = lx / 2, b = ly / 2, c = lz / 2, s = skip || ''; k0 = k0 === undefined ? 0.8 : k0; k1 = k1 === undefined ? 1 : k1;
    const P = (i, j, k) => [x + i * a, y + j * b, z + k * c];
    if (s.indexOf('t') < 0) this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), col, k1 * 1.04);
    if (s.indexOf('u') < 0) this.quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), col, k0 * 0.7);
    if (s.indexOf('f') < 0) this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), col, k0, k1);
    if (s.indexOf('k') < 0) this.quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), col, k0, k1);
    if (s.indexOf('r') < 0) this.quad(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), col, k0, k1);
    if (s.indexOf('l') < 0) this.quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), col, k0, k1);
  };
  /* 돌림꼴: 줄 [반지름, 높이, 다음 줄까지의 빛깔, 칠(0·1)]. 아래에서 위로 */
  Geo.prototype.lathe = function (pr, seg, col, x, z) {
    x = x || 0; z = z || 0; const F0 = this.F;
    for (let j = 0; j + 1 < pr.length; j++) {
      const a = pr[j], b = pr[j + 1], C = rgb(a[2] === undefined ? col : a[2]), dr = b[0] - a[0], dy = b[1] - a[1], l = hyp(dr, dy) || 1, nr = dy / l, ny = -dr / l, k = a[4] === undefined ? 1 : a[4]; this.F = a[3] === undefined ? F0 : a[3];
      const i0 = this.p.length / 3;
      for (let s = 0; s <= seg; s++) { const t = (s / seg) * 6.28319, c = Math.cos(t), n = Math.sin(t); this.v(x + c * a[0], a[1], z + n * a[0], c * nr, ny, n * nr, C, k * 0.92); this.v(x + c * b[0], b[1], z + n * b[0], c * nr, ny, n * nr, C, k); }
      for (let s = 0; s < seg; s++) { const q = i0 + s * 2; if (a[0] > 1e-4) this.i.push(q, q + 1, q + 2); if (b[0] > 1e-4) this.i.push(q + 1, q + 3, q + 2); }
    }
    this.F = F0;
  };
  Geo.prototype.octa = function (x, y, z, r, col, k) { const C = rgb(col), V = [[r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r]], up = this.v(x, y + r * 0.9, z, 0, 1, 0, C, k * 1.1), lo = this.p.length / 3; for (const q of V) this.v(x + q[0], y, z + q[2], q[0] / r, 0.35, q[2] / r, C, k * 0.85); for (let i = 0; i < 4; i++) this.i.push(up, lo + ((i + 1) % 4), lo + i); const dn = this.v(x, y - r * 0.8, z, 0, -1, 0, C, k * 0.6); for (let i = 0; i < 4; i++) this.i.push(dn, lo + i, lo + ((i + 1) % 4)); };

  /* ── 모형들 ── (가운데가 원점, 값은 m) */
  const S = (g, a, b, c) => (g.lv === 0 ? a : g.lv === 1 ? b : c || b);
  function crate(g, X, Y, Z, st) {                            // st 0 널상자, 1 낡은 상자, 2 보급 상자(쇠띠와 마름모 표시)
    const C = st === 2 ? 0x5f6a48 : st === 1 ? 0x97875f : WOOD, D = st === 2 ? 0x4a5338 : st === 1 ? 0x7a6a4c : 0x916d3f; g.T = T.wood;
    if (g.lv > 0) { g.box(0, 0, 0, X, Y, Z, C, '', 0.78, 0.98); if (g.lv === 1) for (const s of [-1, 1]) g.box(0, s * (Y / 2 - 0.045), 0, X + 0.02, 0.08, Z + 0.02, D, 'tu'); if (st === 2 && g.lv === 1) mark(g, X, Y, Z); return; }
    const x = X - 0.03, y = Y - 0.03, z = Z - 0.03, n = 4;
    for (let i = 0; i < n; i++) {                              // 널마다 조금씩 다른 빛
      const a = -0.5 + i / n, b = a + 1 / n - 0.012, k = 0.8 + ((i * 7 + st * 3) % 5) * 0.06, y0 = -y / 2, y1 = y / 2, p = (u, v, s) => [u * x, v, s * z / 2], q = (u, v, s) => [s * x / 2, v, u * z];
      g.quad(p(a, y0, 1), p(b, y0, 1), p(b, y1, 1), p(a, y1, 1), C, k * 0.78, k); g.quad(p(b, y0, -1), p(a, y0, -1), p(a, y1, -1), p(b, y1, -1), C, k * 0.78, k);
      g.quad(q(b, y0, 1), q(a, y0, 1), q(a, y1, 1), q(b, y1, 1), C, k * 0.76, k * 0.96); g.quad(q(a, y0, -1), q(b, y0, -1), q(b, y1, -1), q(a, y1, -1), C, k * 0.76, k * 0.96);
      g.quad([a * x, y1, z / 2], [b * x, y1, z / 2], [b * x, y1, -z / 2], [a * x, y1, -z / 2], C, k * 1.05);
    }
    g.quad([-x / 2, -y / 2, -z / 2], [x / 2, -y / 2, -z / 2], [x / 2, -y / 2, z / 2], [-x / 2, -y / 2, z / 2], C, 0.55);
    const w = 0.075; for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * (X - w) / 2, 0, b * (Z - w) / 2, w, Y, w, D, 'u', 0.8, 1);
    for (const s of [-1, 1]) { const yy = s * (Y - w) / 2; for (const b of [-1, 1]) { g.box(0, yy, b * (Z - 0.03) / 2, X - w * 2, w, 0.03, D, 'rl' + (b > 0 ? 'k' : 'f')); g.box(b * (X - 0.03) / 2, yy, 0, 0.03, w, Z - w * 2, D, 'fk' + (b > 0 ? 'l' : 'r')); } }
    if (st === 2) { mark(g, X, Y, Z); g.T = T.steel; for (const s of [-1, 1]) g.box(s * X * 0.24, 0, 0, 0.035, Y + 0.012, Z + 0.012, IRON, 'u'); }
  }
  const mark = (g, X, Y, Z) => { const t = g.T, s = Math.min(Y, Z) * 0.24; g.T = T.plaster; for (const k of [-1, 1]) { const z = k * (Z / 2 + 0.008), a = k * s; g.quad([-a, 0, z], [0, -s, z], [a, 0, z], [0, s, z], WHITE, 1); const u = a * 0.5, v = s * 0.5, z2 = z + k * 0.004; g.quad([-u, 0, z2], [0, -v, z2], [u, 0, z2], [0, v, z2], 0x2c3324, 1); } g.T = t; };
  function keg(g) {
    g.T = T.wood; const n = S(g, 11, 7, 6), W = 0x86603a, H = 0x34302c;
    if (g.lv === 0) { g.lathe([[0.265, -0.475, W, 0, 0.6], [0.29, -0.4, H, 0, 0.9], [0.302, -0.35, W, 0, 0.8], [0.335, -0.13, H, 0, 1], [0.338, -0.08, W, 0, 0.95], [0.34, 0.08, H, 0, 1], [0.338, 0.13, W, 0, 1], [0.302, 0.35, H, 0, 1.05], [0.29, 0.4, W, 0, 1.05], [0.265, 0.475, 0x6f4f31, 0, 1], [0.245, 0.475, DARK, 0, 1], [0.24, 0.445, 0x94703f, 0, 0.95], [0, 0.445]], n, W); g.lathe([[0, -0.46, DARK], [0.265, -0.475]], n, DARK); }
    else g.lathe(g.lv === 1 ? [[0, -0.475, DARK], [0.265, -0.475, W, 0, 0.72], [0.325, -0.18, H, 0, 0.9], [0.34, 0.08, W, 0, 1], [0.265, 0.475, 0x94703f, 0, 1], [0, 0.475]] : [[0.3, -0.475, W, 0, 0.85], [0.3, 0.475, W], [0, 0.475]], n, W);
  }
  function drum(g, fuel) {
    g.T = T.steel; const n = S(g, 11, 7, 6), W = 0xffffff, I = 0x2a2c2e;
    if (g.lv === 0) {
      g.lathe([[0.282, -0.45, W, 1, 0.6], [0.302, -0.438, W, 1, 0.75], [0.292, -0.42, W, 1, 0.72], [0.292, -0.16, W, 1, 0.9], [0.306, -0.142, W, 1, 0.8], [0.292, -0.124, fuel ? WHITE : W, fuel ? 0 : 1, 0.88], [0.292, 0.124, W, 1, 1.05], [0.306, 0.142, W, 1, 0.85], [0.292, 0.16, W, 1, 0.95], [0.292, 0.42, W, 1, 1.1], [0.302, 0.438, W, 1, 1], [0.284, 0.45, I, 0, 1], [0.278, fuel ? 0.425 : 0.3, fuel ? W : 0x111214, fuel ? 1 : 0, fuel ? 0.8 : 0.7], [0, fuel ? 0.425 : 0.28]], n, W); g.lathe([[0, -0.44, I], [0.282, -0.45]], n, I);
      if (fuel) { g.box(0.15, 0.435, 0.05, 0.07, 0.03, 0.07, IRON, 'u'); g.box(-0.14, 0.435, -0.08, 0.05, 0.025, 0.05, IRON, 'u'); }
    } else g.lathe(g.lv === 1 ? [[0, -0.45, I], [0.295, -0.45, W, 1, 0.75], [0.295, -0.13, fuel ? WHITE : W, fuel ? 0 : 1, 0.88], [0.295, 0.13, W, 1, 1], [0.295, 0.45, fuel ? W : 0x18191b, fuel ? 1 : 0, 0.85], [0, fuel ? 0.45 : 0.36]] : [[0.28, -0.45, W, 1, 0.85], [0.28, 0.45, W, 1, 0.9], [0, 0.45]], n, W);
    if (fuel && g.lv < 2) { g.T = T.plaster; for (const s of [-1, 1]) { const z = s * 0.3, a = s * 0.115, z2 = s * 0.304, b = s * 0.1; g.quad([-a, 0, z], [0, -0.115, z], [a, 0, z], [0, 0.115, z], BLACK, 1); g.quad([-b, 0, z2], [0, -0.1, z2], [b, 0, z2], [0, 0.1, z2], 0xe8b52a, 1); const z3 = s * 0.308; g.quad([-s * 0.04, -0.045, z3], [s * 0.04, -0.045, z3], [s * 0.012, 0.055, z3], [-s * 0.02, 0.03, z3], BLACK, 1); } }
  }
  function gas(g) {
    g.T = T.steel; const n = S(g, 10, 6), W = 0xffffff;
    if (g.lv > 1) { g.box(0, -0.06, 0, 0.28, 0.98, 0.28, 0x9aa39c); return; }
    g.lathe(g.lv === 0 ? [[0, -0.54, IRON], [0.13, -0.55, IRON], [0.15, -0.52, W, 1, 0.7], [0.163, -0.48, W, 1, 0.8], [0.163, 0.05, WHITE, 0, 0.95], [0.163, 0.17, W, 1, 1], [0.163, 0.3, W, 1, 1.05], [0.135, 0.39, W, 1, 1.05], [0.07, 0.44, IRON, 0], [0.045, 0.46, 0xa8862f, 0], [0.04, 0.52, 0xa8862f, 0], [0, 0.525]] : [[0.15, -0.55, W, 1, 0.7], [0.16, 0.05, WHITE, 0], [0.16, 0.17, W, 1], [0.16, 0.32, W, 1], [0.05, 0.45, IRON], [0.04, 0.55, IRON], [0, 0.55]], n, W);
    if (g.lv === 0) { for (let i = 0; i < 7; i++) { if (i === 2) continue; const a = (i / 7) * 6.283, b = ((i + 1) / 7) * 6.283, r = 0.095; g.quad2([Math.cos(a) * r, 0.43, Math.sin(a) * r], [Math.cos(b) * r, 0.43, Math.sin(b) * r], [Math.cos(b) * r, 0.55, Math.sin(b) * r], [Math.cos(a) * r, 0.55, Math.sin(a) * r], IRON, 1.2); } g.box(0.05, 0.49, 0, 0.09, 0.035, 0.035, 0xa8862f, ''); }
  }
  function bottle(g) { g.T = T.steel; g.F = 1; g.lathe(g.lv === 0 ? [[0, -0.14, undefined, 1, 0.5], [0.036, -0.14, undefined, 1, 0.6], [0.041, -0.125, undefined, 1, 1], [0.041, -0.045, WHITE, 0, 0.8], [0.0415, 0.0, undefined, 1, 1.1], [0.041, 0.03, undefined, 1, 1.3], [0.016, 0.075, undefined, 1, 1.4], [0.015, 0.125, IRON, 0, 1], [0.017, 0.14, IRON, 0, 1], [0, 0.14]] : [[0.04, -0.14, undefined, 1, 0.9], [0.04, 0.03, undefined, 1, 1.2], [0.014, 0.075, undefined, 1, 1.2], [0.014, 0.14]], S(g, 8, 5), 0xffffff); }
  function pot(g, R, H, lid) {
    g.T = T.plaster; g.F = 1; const n = S(g, 12, 7, 6), h = H / 2, W = 0xffffff, P = [[0, -1, W, 1, 0.4], [0.58, -1, W, 1, 0.65], [0.8, -0.55, W, 1, 0.85], [0.98, 0.05, W, 1, 1.05], [0.94, 0.45, 0x2b1a12, 0, 1], [0.9, 0.53, W, 1, 1.1], [0.68, 0.84, W, 1, 1.2], [0.76, 0.95, W, 1, 1.25], [0.72, 1, W, 1, 0.8]];
    const L = g.lv === 0 ? P.slice() : g.lv === 1 ? [P[1], P[3], P[6], P[8]].map((q) => q.slice()) : [[0.85, -1, W, 1, 0.8], [0.8, 0.9, W, 1, 1]].map((q) => q.slice());
    if (lid) L.push([0.8, 1, W, 1, 1.15], [0.62, 1.12, W, 1, 1.25], [0.12, 1.18, W, 1, 1.1], [0.1, 1.27, W, 1, 1.2], [0, 1.28]); else L.push([0.62, 0.8, 0x120c09, 0, 1], [0, 0.7]);
    g.lathe(L.map((q) => [q[0] * R, q[1] * h, q[2], q[3], q[4]]), n, W);
  }
  function bucket(g) { g.T = T.steel; const n = S(g, 11, 6), W = 0xffffff; g.lathe([[0, -0.15, W, 1, 0.5], [0.108, -0.15, W, 1, 0.75], [0.145, 0.13, W, 1, 1.1], [0.156, 0.14, W, 1, 1.15], [0.15, 0.152, W, 1, 0.8], [0.115, -0.11, 0x26282a, 0, 0.8], [0, -0.115]], n, W); if (g.lv === 0) { let a = [-0.152, 0.12, 0]; for (let i = 1; i <= 6; i++) { const t = Math.PI * (1 - i / 6), b = [Math.cos(t) * 0.152, 0.12 - Math.sin(t) * 0.07, Math.sin(t) * 0.145]; g.quad2([a[0], a[1], a[2] - 0.006], [b[0], b[1], b[2] - 0.006], [b[0], b[1] + 0.004, b[2] + 0.006], [a[0], a[1] + 0.004, a[2] + 0.006], IRON, 1.3); a = b; } } }
  function cone(g) { g.T = T.plaster; const O = 0xe0501a, n = S(g, 10, 6); g.box(0, -0.285, 0, 0.38, 0.03, 0.38, 0x23262a, g.lv ? 'u' : ''); g.lathe(g.lv === 0 ? [[0.145, -0.27, O, 0, 0.85], [0.112, -0.09, WHITE, 0, 1], [0.082, 0.05, O, 0, 1], [0.064, 0.13, WHITE, 0, 1], [0.045, 0.21, O, 0, 1.05], [0.026, 0.3, 0x2a1008], [0, 0.29]] : [[0.145, -0.27, O, 0, 0.85], [0.112, -0.09, WHITE], [0.07, 0.1, O], [0.026, 0.3, O], [0, 0.3]], n, O); }
  function tyre(g) { g.T = T.concrete; const n = S(g, 14, 8, 7), R = 0.355, C = 0x2a2b2d; g.lathe(g.lv === 0 ? [[0.2, -0.085, C, 0, 0.6], [0.31, -0.1, C, 0, 0.75], [R, -0.06, 0x1b1c1e, 0, 0.9], [R + 0.004, 0.06, C, 0, 0.95], [0.31, 0.1, 0x3a3b3d, 0, 1.05], [0.29, 0.103, C, 0, 1], [0.2, 0.085, C, 0, 0.7], [0.185, 0, C, 0, 0.55], [0.2, -0.085]] : [[0.2, -0.09, C, 0, 0.7], [R, -0.08, C, 0, 0.85], [R, 0.08, C, 0, 1], [0.2, 0.09, C, 0, 0.6], [0.2, -0.09]], n, C); }
  function chair(g, v) {
    g.T = v ? T.plaster : T.wood; g.F = v ? 1 : 0; const C = v ? 0xffffff : 0x8d6b44, w = 0.2;
    g.box(0, 0.0, 0, 0.42, 0.035, 0.42, C, ''); if (g.lv > 0) { g.box(0, -0.22, 0.17, 0.36, 0.4, 0.03, C, 'tu', 0.6, 0.7); g.box(0, 0.24, -0.19, 0.4, 0.4, 0.03, C, 'u'); return; }
    for (const a of [-1, 1]) { g.box(a * (w - 0.02), -0.228, w - 0.02, 0.036, 0.42, 0.036, C, 't', 0.7, 0.9); g.box(a * (w - 0.02), 0, -w + 0.02, 0.036, 0.876, 0.036, C, '', 0.7, 1); g.box(a * (w - 0.02), -0.27, 0, 0.022, 0.022, 0.33, C, 'fk'); }
    for (const y of [0.2, 0.31, 0.41]) g.box(0, y, -w + 0.02, 0.35, 0.055, 0.018, C, 'rl');
  }
  function fence(g, v) {
    g.T = T.wood; const C = v ? 0x9b9384 : 0x83663f, D = v ? 0x7f786b : 0x6c5232;
    if (g.lv > 1) { g.box(0, 0.02, 0, 1.96, 1.02, 0.05, C, 'u'); return; }
    for (const s of [-1, 1]) g.box(s * 0.95, 0.0, -0.02, 0.085, 1.18, 0.085, D, 'u', 0.75, 1);
    if (g.lv > 0) { for (let i = 0; i < 3; i++) g.box(-0.62 + i * 0.62, 0.03 - (i % 2) * 0.03, 0.03, 0.56, 1.0, 0.022, C, 'u', 0.78, 0.95 + (i % 2) * 0.08); return; }
    for (const y of [-0.3, 0.32]) g.box(0, y, 0, 1.9, 0.075, 0.032, D, 'rl');
    for (let i = 0; i < 8; i++) { if (i === (v ? 5 : 9)) continue; const x = -0.83 + i * 0.237, t = ((i * 5 + v * 3) % 4) * 0.022, k = 0.88 + ((i * 3 + v) % 4) * 0.06; g.box(x, 0.02 - t / 2, 0.028, 0.2, 1.06 - t, 0.022, C, '', 0.75 * k, k); }
  }
  function sign(g, v) {                                       // 세움 간판(두 널을 맞대어 세운 것)과 화살표
    g.T = T.wood; for (const s of [-1, 1]) g.at(0, 0, s * 0.115, -s * 0.24, 0, 0, () => {
      g.box(0, 0, 0, 0.58, 0.96, 0.026, v ? 0x6a4a2f : 0x55606a, g.lv ? 'tu' : ''); if (g.lv > 1) return; const z = s * 0.0145, q = (x0, y0, x1, y1, c, e) => g.quad(s > 0 ? [x0, y0, z + s * e] : [x1, y0, z + s * e], s > 0 ? [x1, y0, z + s * e] : [x0, y0, z + s * e], s > 0 ? [x1, y1, z + s * e] : [x0, y1, z + s * e], s > 0 ? [x0, y1, z + s * e] : [x1, y1, z + s * e], c, 1);
      q(-0.25, -0.26, 0.25, 0.43, v ? 0x23282a : WHITE, 0); const I = v ? WHITE : 0x23282a;
      if (g.lv === 0) { q(-0.18, 0.28, 0.18, 0.35, I, 0.002); q(-0.18, 0.18, 0.1, 0.21, I, 0.002); q(-0.18, 0.1, 0.14, 0.13, I, 0.002); q(-0.16, -0.1, 0.05, -0.05, I, 0.002); const a = [0.04, -0.17, z + s * 0.002], b = [0.17, -0.075, z + s * 0.002], c = [0.04, 0.02, z + s * 0.002]; g.quad(s > 0 ? a : c, b, b, s > 0 ? c : a, I, 1); }
    });
  }
  const FRUIT = [0xe07a1c, 0xb5342a, 0x7f9a3a, 0xd8b23c];
  function tray(g, x, y, z, X, Y, Z, c, seed) {
    const w = 0.018; g.T = T.wood; g.box(x, y - Y / 2 + 0.01, z, X, 0.02, Z, 0x8a6f48, g.lv ? 'u' : '');
    for (const s of [-1, 1]) { g.box(x, y, z + s * (Z - w) / 2, X, Y, w, 0xb08c58, 'u'); g.box(x + s * (X - w) / 2, y, z, w, Y, Z - w * 2, 0xa37f4d, 'ufk'); }
    const p = g.T; g.T = T.plaster; if (g.lv === 0) { const nx = Math.round(X / 0.17), nz = Math.round(Z / 0.17); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const h = ((i * 7 + j * 5 + seed) % 5) / 5; g.octa(x - X / 2 + ((i + 0.5) * X) / nx + (h - 0.4) * 0.03, y + Y * 0.12 + h * 0.05, z - Z / 2 + ((j + 0.5) * Z) / nz + (h - 0.5) * 0.02, 0.082, c, 0.8 + h * 0.35); } } else g.box(x, y + Y * 0.1, z, X * 0.9, Y * 0.7, Z * 0.88, c, 'u'); g.T = p;
  }
  function stall(g, v) {
    const A = v ? 0x2f6f8f : 0xc9b88a, B = v ? 0xe4e2da : 0x7a3b2c, y0 = -1.1; g.T = T.wood;
    if (g.lv > 1) { g.box(0, y0 + 0.45, 0, 2.1, 0.9, 0.9, WOOD2, 'u'); g.T = T.plaster; g.quad2([-1.15, 0.85, 0.75], [1.15, 0.85, 0.75], [1.15, 1.08, -0.65], [-1.15, 1.08, -0.65], A, 1); return; }
    g.box(0, y0 + 0.87, 0, 2.14, 0.05, 0.94, WOOD, g.lv ? 'u' : '');
    if (g.lv > 0) { g.box(0, y0 + 0.43, 0, 2.02, 0.84, 0.82, WOOD2, 'tu', 0.7, 0.9); } else { for (let i = 0; i < 9; i++) g.box(-0.9 + i * 0.225, y0 + 0.44 - (i % 3) * 0.01, 0.4, 0.21, 0.8, 0.024, WOOD2, 'tu', 0.7 + (i % 3) * 0.05, 0.86 + (i % 3) * 0.08); for (const s of [-1, 1]) g.box(s * 1.0, y0 + 0.43, 0, 0.026, 0.8, 0.8, WOOD2, 'tufk', 0.7, 0.9); g.box(0, y0 + 0.2, -0.05, 1.95, 0.03, 0.75, OLD, 'ufrl'); }
    for (const a of [-1, 1]) { g.box(a * 1.06, -0.06, 0.62, 0.055, 2.05, 0.055, WOOD2, 'tu', 0.7, 1); g.box(a * 1.06, 0.02, -0.6, 0.055, 2.22, 0.055, WOOD2, 'tu', 0.7, 1); }
    g.T = T.plaster; const n = g.lv ? 4 : 8, sg = [[0.8, 0.84], [0.1, 1.0], [-0.66, 1.1]];
    for (let i = 0; i < n; i++) { const x0 = -1.2 + (2.4 * i) / n, x1 = x0 + 2.4 / n, c = i % 2 ? A : B; for (let j = 0; j < 2; j++) { const p = sg[j], q = sg[j + 1]; g.quad2([x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]], c, 0.95, 1.05); } if (!g.lv) g.quad2([x0 + 0.02, 0.84 - 0.13, 0.81], [x1 - 0.02, 0.84 - 0.13, 0.81], [x1, 0.84, 0.8], [x0, 0.84, 0.8], c, 0.9); }
    for (let i = 0; i < 3; i++) tray(g, -0.68 + i * 0.68, y0 + 0.99, 0.02, 0.6, 0.16, 0.52, FRUIT[(i + v) % 4], i * 3 + v);
  }
  function market(g, v) {                                    // 장터의 큰 좌판: 앞(+z)이 낮은 천막, 줄무늬 하나는 물건마다 다른 칠
    const y0 = -1.2, C2 = 0xc9c1a6; g.T = T.wood;
    if (g.lv > 1) { g.box(0, y0 + 0.45, 0, 2.8, 0.9, 1.05, WOOD2, 'u'); g.T = T.plaster; g.F = 1; g.quad2([-1.62, 0.73, 1.35], [1.62, 0.73, 1.35], [1.62, 1.3, -1.0], [-1.62, 1.3, -1.0], 0xffffff, 1); return; }
    g.box(0, y0 + 0.87, 0, 2.84, 0.06, 1.14, WOOD, g.lv ? 'u' : '');
    if (g.lv) g.box(0, y0 + 0.42, 0, 2.7, 0.84, 1.0, WOOD2, 'tu', 0.7, 0.9);
    else { for (let i = 0; i < 11; i++) { const x = -1.23 + i * 0.246, k = 0.72 + ((i * 5) % 4) * 0.06; g.box(x, y0 + 0.42, 0.49, 0.232, 0.84, 0.024, WOOD2, 'tu', k * 0.85, k * 1.1); if (i % 2) g.box(x, y0 + 0.42, -0.49, 0.47, 0.84, 0.02, WOOD2, 'tuf', k * 0.8, k); } for (const s of [-1, 1]) g.box(s * 1.34, y0 + 0.42, 0, 0.024, 0.84, 0.96, WOOD2, 'tufk', 0.65, 0.92); g.box(0, y0 + 0.24, 0, 2.6, 0.03, 0.9, OLD, 'ufkrl'); }
    for (const a of [-1.5, 1.5]) { g.box(a, y0 + 1.22, -0.8, 0.08, 2.44, 0.08, 0x6a4f34, 'tu', 0.7, 1); g.box(a, y0 + 0.99, 1.0, 0.08, 1.98, 0.08, 0x6a4f34, 'tu', 0.7, 1); }
    if (!g.lv) for (const s of [[-0.8, 2.4], [1.0, 1.96]]) g.box(0, y0 + s[1], s[0], 3.06, 0.06, 0.06, 0x6a4f34, 'rl');
    g.T = T.plaster; const n = g.lv ? 4 : 8, W = 3.24, sg = [[1.35, 0.73], [0.2, 0.97], [-1.0, 1.3]];
    for (let i = 0; i < n; i++) { g.F = i % 2 ? 0 : 1; const c = i % 2 ? C2 : 0xffffff, x0 = -W / 2 + (W * i) / n, x1 = x0 + W / n; for (let j = 0; j < 2; j++) { const p = sg[j], q = sg[j + 1]; g.quad2([x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]], c, 0.95, 1.05); } if (g.lv) g.quad2([x0, 0.5, 1.37], [x1, 0.5, 1.37], [x1, 0.73, 1.35], [x0, 0.73, 1.35], c, 0.9); else g.quad2([x0 + W / n * 0.18, 0.49, 1.37], [x1 - W / n * 0.18, 0.49, 1.37], [x1, 0.73, 1.35], [x0, 0.73, 1.35], c, 0.88); }
    g.F = 0; for (let i = 0; i < 3; i++) tray(g, -0.88 + i * 0.88, y0 + 0.99, 0.02, 0.8, 0.18, 0.66, FRUIT[(i + v) % 4], i * 3 + v);
  }
  function lamp(g) { g.T = T.steel; if (g.lv) { g.box(0, -0.12, 0, 0.07, 0.72, 0.07, IRON, 'u'); g.F = 2; g.box(0, 0.32, 0, 0.13, 0.17, 0.13, 0xffd9a0, ''); g.F = 0; g.box(0, 0.44, 0, 0.21, 0.05, 0.21, IRON, 'u'); return; } g.lathe([[0.1, -0.475, IRON, 0, 0.8], [0.095, -0.44, IRON], [0.032, -0.41, IRON], [0.03, 0.2, IRON], [0.085, 0.215, IRON], [0.085, 0.23, IRON], [0, 0.23]], 8, IRON); g.F = 2; g.box(0, 0.32, 0, 0.115, 0.17, 0.115, 0xffd9a0, 'tu'); g.F = 0; for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.072, 0.32, b * 0.072, 0.016, 0.18, 0.016, IRON, 'tu'); g.lathe([[0.13, 0.41, IRON, 0, 0.9], [0.125, 0.425, IRON], [0.03, 0.475, IRON], [0, 0.48]], 8, IRON); }
  function ext(g) {
    g.T = T.steel; const W = 0xffffff, n = S(g, 10, 6); g.lathe(g.lv === 0 ? [[0, -0.27, BLACK], [0.078, -0.27, W, 1, 0.75], [0.084, -0.25, W, 1, 0.9], [0.084, -0.06, WHITE, 0, 1], [0.0845, 0.06, W, 1, 1.05], [0.084, 0.13, W, 1, 1.1], [0.035, 0.19, IRON], [0.03, 0.22, IRON], [0, 0.22]] : [[0.082, -0.27, W, 1, 0.85], [0.082, -0.06, WHITE, 0], [0.082, 0.06, W, 1], [0.082, 0.13, W, 1], [0.03, 0.2, IRON], [0, 0.22]], n, W);
    if (g.lv === 0) { g.box(0.03, 0.235, 0, 0.13, 0.02, 0.03, BLACK, ''); g.box(0.035, 0.265, 0, 0.12, 0.016, 0.026, BLACK, ''); g.box(-0.05, 0.215, 0, 0.09, 0.022, 0.022, BLACK, ''); g.at(-0.105, 0.05, 0, 0, 0, 0.09, () => g.box(0, 0, 0, 0.022, 0.32, 0.022, BLACK, 't')); g.at(-0.12, -0.13, 0, 0, 0, 0.09, () => g.box(0, 0, 0, 0.034, 0.08, 0.034, BLACK, '')); }
  }
  function bar(g) {                                           // 길막이: 밝고 어두운 빗금 널 두 장
    g.T = T.plaster; const L = 1.5, y1 = [0.32, -0.02];
    if (g.lv > 1) { g.box(0, 0.12, 0, L, 0.6, 0.06, 0xb9b6ac, 'u'); return; }
    for (const y of y1) { const n = g.lv ? 5 : 8, w = L / n, k = 0.09; g.box(0, y, 0, L, 0.2, 0.03, WHITE, g.lv ? 'fku' : 'fk'); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = -L / 2 + i * w, z = s * 0.016, c = i % 2 ? WHITE : 0x20242c, a = [x + (i ? -k / 2 : 0), y - 0.1, z], b = [x + w + (i < n - 1 ? -k / 2 : 0), y - 0.1, z], e = [x + w + (i < n - 1 ? k / 2 : 0), y + 0.1, z], d = [x + (i ? k / 2 : 0), y + 0.1, z]; if (s > 0) g.quad(a, b, e, d, c, 1); else g.quad(b, a, d, e, c, 1); } }
    g.T = T.wood; for (const a of [-1, 1]) for (const s of [-1, 1]) g.at(a * 0.62, 0, s * 0.12, -s * 0.24, 0, 0, () => g.box(0, -0.02, 0, 0.05, 1.0, 0.035, WOOD2, g.lv ? 'tu' : ''));
  }
  function rail(g, v) {                                       // 들판 울타리 한 칸: 말뚝과 가로대 둘. v 1이면 끝 말뚝까지
    g.T = T.wood; const C = 0x7d6446, D = 0x6a5238, y0 = -0.53;
    for (const y of [0.485, 0.885]) g.box(0, y0 + y, 0, 2.0, 0.07, 0.05, C, g.lv > 1 ? 'urlt' : 'rl', 0.85, 1);
    for (const s of v ? [-1, 1] : [-1]) g.box(s, y0 + 0.43, 0, 0.1, 1.26, 0.1, D, g.lv > 1 ? 'ut' : 'u', 0.7, 1);
  }
  const MODELS = (BX.models = {
    rail: [2, rail],
    crateS: [2, (g, v) => crate(g, 0.62, 0.58, 0.62, v)], crateM: [2, (g, v) => crate(g, 0.96, 0.86, 0.96, v)], crateL: [2, (g, v) => crate(g, 1.5, 0.62, 0.72, v)], supply: [1, (g) => crate(g, 0.94, 0.64, 0.64, 2)],
    keg: [1, keg], fuel: [1, (g) => drum(g, true)], drum: [1, (g) => drum(g, false)], gas: [1, gas], bottle: [1, bottle], pot: [2, (g, v) => pot(g, 0.235, 0.46, v)], jar: [2, (g, v) => pot(g, 0.4, 0.8, v)], bucket: [1, bucket], cone: [1, cone], tyre: [1, tyre], chair: [2, chair],
    fence: [2, fence], sign: [2, sign], stall: [2, stall], market: [4, market], fruit: [4, (g, v) => tray(g, 0, 0, 0, 0.56, 0.26, 0.4, FRUIT[v], v)], lamp: [1, lamp], ext: [1, ext], bar: [1, bar]
  });

  /* ── 한 덩어리 그물 ── */
  const NS = Q ? 150 : 300, ND = Q ? 26 : 52, IC = Q ? 15000 : 30000, VC = Q ? 11000 : 22000, LOD = Q ? [11, 34, 130] : [24, 62, 220];
  BX.NS = NS; BX.ND = ND;
  const geo = {}, mats = new Float32Array((NS + ND) * 32);      // 한 줄에 여덟 칸: 자세 셋, 칠, 구멍 넷
  let mesh = null, tex = null, g = null, aPos, aNor, aCol, aTl, aPk, idx, bk = { night: { value: 0.2 }, m: { value: null } }, vn = 0, inn = 0, dv = 0, di = 0, texDirty = false;
  function bake(name, v, lv) {
    const k = name + v + '.' + lv; if (geo[k]) return geo[k]; const D = MODELS[name], q = new Geo(lv); D[1](q, v % D[0]);
    const n = q.p.length / 3, o = { n: n, m: q.i.length, p: new Float32Array(q.p), nr: new Int8Array(n * 4), c: new Uint8Array(n * 4), t: new Float32Array(q.t), f: new Float32Array(q.f), i: new Uint16Array(q.i) };
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { o.nr[i * 4 + j] = Math.round(q.n[i * 3 + j] * 127); o.c[i * 4 + j] = Math.round(Math.sqrt(Math.min(1, Math.max(0, q.c[i * 3 + j]))) * 255); }
    for (let i = 0; i < n; i++) o.c[i * 4 + 3] = 255; return (geo[k] = o);
  }
  BX.bake = bake;
  function put(o, slot) {                                     // 모형 하나를 덩어리 끝에 붙인다
    aPos.array.set(o.p, vn * 3); aNor.array.set(o.nr, vn * 4); aCol.array.set(o.c, vn * 4); aTl.array.set(o.t, vn);
    const P = aPk.array, F = o.f, I = idx.array, J = o.i, b = vn; for (let i = 0; i < o.n; i++) P[b + i] = slot + F[i] * 0.25; for (let i = 0; i < o.m; i++) I[inn + i] = J[i] + b;
    vn += o.n; inn += o.m;
  }
  /* 자세를 적는다: 회전(넷), 크기, 칠(rgb), 무늬 밀기 */
  BX.pose = function (s, x, y, z, qx, qy, qz, qw, sx, sy, sz, r, gg, b, sd) {
    const o = s * 32, x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2, M = mats;
    M[o] = (1 - yy - zz) * sx; M[o + 1] = (xy - wz) * sy; M[o + 2] = (xz + wy) * sz; M[o + 3] = x; M[o + 4] = (xy + wz) * sx; M[o + 5] = (1 - xx - zz) * sy; M[o + 6] = (yz - wx) * sz; M[o + 7] = y; M[o + 8] = (xz - wy) * sx; M[o + 9] = (yz + wx) * sy; M[o + 10] = (1 - xx - yy) * sz; M[o + 11] = z;
    M[o + 12] = r; M[o + 13] = gg; M[o + 14] = b; M[o + 15] = sd; texDirty = true;
  };
  BX.hide = function (s) { const o = s * 32; for (let i = 0; i < 12; i++) mats[o + i] = 0; mats[o + 7] = -500; texDirty = true; };
  /* 총알 구멍 넷: 물건 기준 자리와 (결 + 반지름). 없으면 지운다 */
  BX.marks = function (s, k) { const o = s * 32 + 16; if (k) for (let i = 0; i < 16; i++) mats[o + i] = k[i]; else mats[o + 3] = mats[o + 7] = mats[o + 11] = mats[o + 15] = 0; texDirty = true; };

  const HEAD = 'uniform highp sampler2D bkM; attribute float pk; mat3 bkR; vec3 bkT; vec4 bkC; float bkD;\nvoid bkGo() { int s = int(floor(pk + 0.01)); vec4 a = texelFetch(bkM, ivec2(0, s), 0), b = texelFetch(bkM, ivec2(1, s), 0), c = texelFetch(bkM, ivec2(2, s), 0); bkC = texelFetch(bkM, ivec2(3, s), 0); bkD = floor(bkC.w / 8.0); bkC.w -= bkD * 8.0; bkR = mat3(a.x, b.x, c.x, a.y, b.y, c.y, a.z, b.z, c.z); bkT = vec3(a.w, b.w, c.w); }';
  /* 구멍과 갈라짐: 나무는 검은 구멍 둘레에 허옇게 뜯긴 속살, 쇠는 벗겨진 고리. 반쯤 부서진 상자는 널이 세로로 갈라진다 */
  const FX = ['', 'uniform highp sampler2D bkM; varying vec3 vBkL, vBkN; flat varying vec2 vBkS;', 'float bkH(float n) { return fract(sin(n * 12.9898 + 2.3) * 43758.5453); }',
    'void bkWear(inout vec3 c) { vec3 n = normalize(vBkN); float px = max(length(dFdx(vBkL)), length(dFdy(vBkL)));',
    '  if (vBkS.y > 0.5) { vec3 a = abs(n); float u = a.y > 0.6 ? vBkL.x : a.x > a.z ? vBkL.z + 7.0 : vBkL.x + 3.0, v = a.y > 0.6 ? vBkL.z : vBkL.y, q = floor(u / 0.17), h = bkH(q + floor(n.x * 2.0 + n.z * 5.0 + n.y * 9.0 + 0.5) * 7.0);',
    '    if (h < 0.36 * vBkS.y) { float z = v * 11.0 + h * 40.0, w = fract(z), k = floor(z), m = mix(bkH(k), bkH(k + 1.0), w), d = abs(u / 0.17 - q - 0.3 - 0.4 * m) * 0.17, L = smoothstep(0.05, 0.25, abs(fract(v * 0.9 + h * 9.0) - 0.5) + 0.12 * vBkS.y), t = (0.003 + 0.005 * vBkS.y * bkH(k + 9.0)) * L; c = mix(c, c * 1.5 + 0.03, (1.0 - smoothstep(t, t + 0.016 + px, d)) * L * 0.6); c *= mix(1.0, 0.1, (1.0 - smoothstep(t - 0.001, t + 0.002 + px, d)) * L); } }',
    '  if (vBkS.x > -0.5) for (int i = 0; i < 4; i++) { vec4 h = texelFetch(bkM, ivec2(4 + i, int(vBkS.x + 0.5)), 0); if (h.w <= 0.0) break; vec3 d = vBkL - h.xyz; float k = dot(d, n); if (abs(k) > 0.13) continue; d -= k * n; float r = length(d); float t = floor(h.w), R = h.w - t; if (r > R * 3.6) continue;',
    '    float a = atan(d.y, d.x + d.z) * 2.2 + h.x * 40.0, j = floor(a), f = fract(a), e = mix(bkH(j + h.y * 31.0), bkH(j + 1.0 + h.y * 31.0), f), rg = R * (t < 0.5 ? 1.25 + 1.9 * e : t < 1.5 ? 1.5 + 0.35 * e : 1.3 + 0.6 * e);',
    '    vec3 rc = t < 0.5 ? vec3(0.6, 0.41, 0.2) : t < 1.5 ? vec3(0.5, 0.51, 0.52) : c * 0.45; c = mix(c, rc, (1.0 - smoothstep(rg * 0.8, rg + px, r)) * (t < 0.5 ? 0.85 : 0.75)); c = mix(c, vec3(0.012), 1.0 - smoothstep(R * 0.75, R + px, r)); } }', ''].join('\n');
  function material() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); G.texturize(mat, 'local', 0.9); if (G.cloudify) G.cloudify(mat);
    const f0 = mat.onBeforeCompile, k0 = mat.customProgramCacheKey;
    mat.onBeforeCompile = function (sh, r) {
      f0.call(this, sh, r); sh.uniforms.bkM = bk.m; sh.uniforms.bkN = bk.night;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD + '\nvarying float vBkE; varying vec3 vBkL, vBkN; flat varying vec2 vBkS;')
        .replace('#include <color_vertex>', '#include <color_vertex>\nbkGo(); { float f = fract(pk + 0.01); vColor.rgb *= vColor.rgb; if (f > 0.2 && f < 0.4) vColor.rgb *= bkC.rgb; else vColor.rgb *= min(1.0, bkC.r + bkC.g + bkC.b); vBkE = f > 0.45 ? 1.0 : 0.0; vBkL = position * vec3(length(bkR[0]), length(bkR[1]), length(bkR[2])); vBkN = normal; float si = floor(pk + 0.01); vBkS = vec2(texelFetch(bkM, ivec2(4, int(si)), 0).w > 0.0 ? si : -1.0, bkD); }')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(bkR * normal);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = bkR * transformed + bkT;')
        .replace('vTp = position', 'vTp = position + bkC.w').replace('vTn = objectNormal', 'vTn = normal').replace(/vTm = normalMatrix;/, 'vTm = normalMatrix * bkR;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBkE; uniform float bkN;' + FX).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vBkS.x > -0.5 || vBkS.y > 0.5) bkWear(diffuseColor.rgb);\ntotalEmissiveRadiance += vColor.rgb * vBkE * bkN;');
    };
    mat.customProgramCacheKey = () => k0.call(mat) + '|bk'; return mat;
  }
  BX.init = function () {
    g = new THREE.BufferGeometry(); const A = (n, a, s, norm) => { const q = new THREE.BufferAttribute(a, s, norm); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); return q; };
    aPos = A('position', new Float32Array(VC * 3), 3); aNor = A('normal', new Int8Array(VC * 4), 4, true); aCol = A('color', new Uint8Array(VC * 4), 4, true); aTl = A('tl', new Float32Array(VC), 1); aPk = A('pk', new Float32Array(VC), 1);
    idx = new THREE.BufferAttribute(new Uint16Array(IC), 1); idx.setUsage(THREE.DynamicDrawUsage); g.setIndex(idx);
    tex = new THREE.DataTexture(mats, 8, NS + ND, THREE.RGBAFormat, THREE.FloatType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true; bk.m.value = tex;
    for (let i = 0; i < NS + ND; i++) BX.hide(i);
    /* 부서진 조각은 언제나 덩어리 맨 앞에 있다 */
    for (let i = 0; i < ND; i++) { const t = pieceType(i), q = new Geo(0); PIECE[t](q); const n = q.p.length / 3, o = { n: n, m: q.i.length, p: q.p, nr: new Int8Array(n * 4), c: new Uint8Array(n * 4).fill(255), t: q.t, f: q.f, i: q.i }; for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) { o.nr[k * 4 + j] = Math.round(q.n[k * 3 + j] * 127); o.c[k * 4 + j] = Math.round(Math.sqrt(Math.min(1, q.c[k * 3 + j])) * 255); } put(o, NS + i); pieces.push({ on: false, t: t, slot: NS + i, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, q: new THREE.Quaternion(), sx: 1, sy: 1, sz: 1, r: 1, g: 1, b: 1, age: 0, life: 9, rest: false, sd: (i * 0.37) % 7, fy: 0, hit: 0 }); }
    dv = vn; di = inn;
    mesh = new THREE.Mesh(g, material()); mesh.frustumCulled = false; mesh.visible = false; mesh.receiveShadow = true; mesh.castShadow = !Q; mesh.matrixAutoUpdate = false;
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = (sh) => { sh.uniforms.bkM = bk.m; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\nbkGo(); transformed = bkR * transformed + bkT;'); }; dm.customProgramCacheKey = () => 'bkdepth'; mesh.customDepthMaterial = dm;
    G.scene.add(mesh); BX.mesh = mesh;
  };
  /* 보이는 물건을 가까운 것부터 채운다. list: 물건들, n개, D: 거리. 물건에는 slot이 적힌다 */
  BX.fill = function (list, D, n) {
    vn = dv; inn = di; let s = 0, room = true;
    for (let i = 0; i < n; i++) {
      const p = list[i], d = D[i]; p.slot = -1; if (!room || s >= NS) continue;
      let lv = d < LOD[0] ? 0 : d < LOD[1] ? 1 : 2; if (lv === 2 && !p.K.far) { if (d > LOD[1] * 1.12) continue; lv = 1; }
      let o = bake(p.K.model, p.v, lv); while (lv < (p.K.far ? 2 : 1) && inn + o.m > IC * (0.55 + 0.22 * lv)) o = bake(p.K.model, p.v, ++lv);
      if (inn + o.m > IC || vn + o.n > VC) { room = false; continue; }
      put(o, s); p.slot = s; s++;
    }
    for (let k = s; k < NS; k++) BX.hide(k);
    for (const a of [aPos, aNor, aCol, aTl, aPk]) { a.updateRange.offset = dv * a.itemSize; a.updateRange.count = Math.max(1, vn - dv) * a.itemSize; a.needsUpdate = true; } idx.updateRange.offset = di; idx.updateRange.count = Math.max(1, inn - di); idx.needsUpdate = true;
    BX.shown = s; BX.tris = (inn - di) / 3;
  };
  BX.flush = function () { if (!mesh) return; const live = BX.live > 0; g.setDrawRange(live ? 0 : di, live ? inn : inn - di); mesh.visible = live || inn > di; if (texDirty) { tex.needsUpdate = true; texDirty = false; } bk.night.value = 0.12 + (G.nightK || 0) * 2.6; };

  /* ── 부서진 조각 ── 널 / 판 / 사금파리 / 열매 / 천. 빙글 돌며 튀고, 바닥에 누웠다가 스러진다 */
  const pieces = (BX.pieces = []); BX.live = 0;
  const pieceType = (i) => { const k = i % 13; return k < 7 ? 0 : k < 8 ? 1 : k < 10 ? 2 : k < 11 ? 4 : 3; };
  const PIECE = [(q) => { q.T = T.wood; q.F = 1; q.box(0, 0, 0, 1, 1, 1, 0xffffff, ''); }, (q) => { q.T = T.steel; q.F = 1; for (const s of [-1, 1]) q.quad2([s < 0 ? -0.5 : 0, s < 0 ? 0.12 : -0.05, 0.5], [s < 0 ? 0 : 0.5, s < 0 ? -0.05 : 0.2, 0.42], [s < 0 ? 0 : 0.5, s < 0 ? -0.05 : 0.16, -0.5], [s < 0 ? -0.5 : 0, s < 0 ? 0.16 : -0.05, -0.44], 0xffffff, 1); },
    (q) => { q.T = T.plaster; q.F = 1; q.quad2([-0.5, 0, 0.1], [0.05, 0.12, 0.5], [0.5, 0.03, 0], [-0.1, 0.14, -0.45], 0xffffff, 1, 0.8); }, (q) => { q.T = T.plaster; q.F = 1; q.octa(0, 0, 0, 0.5, 0xffffff, 1); },
    (q) => { q.T = T.plaster; const Z = [0.5, 0.1, -0.22, -0.5], Y = [0.02, 0.3, 0.06, 0.24], n = Q ? 3 : 5;      // 찢긴 천막: 줄무늬가 있는 구겨진 천
      for (let i = 0; i < n; i++) { q.F = i % 2 ? 0 : 1; const a = i / n - 0.5, b = (i + 1) / n - 0.5, rag = i % 2 ? 0.07 : -0.05; for (let j = 0; j < 3; j++) { const w0 = (i % 2 ? 0.1 : 0), w1 = (i % 2 ? 0 : 0.1), e0 = j === 0 ? rag : 0, e1 = j === 2 ? rag : 0; q.quad2([a, Y[j] + w0, Z[j] + e0], [b, Y[j] + w1, Z[j] + e0], [b, Y[j + 1] + w1, Z[j + 1] + e1], [a, Y[j + 1] + w0, Z[j + 1] + e1], i % 2 ? 0xc9c1a6 : 0xffffff, 0.8 + (j % 2) * 0.2); } } }];
  const cur = [0, 0, 0, 0, 0];
  BX.piece = function (t, x, y, z, vx, vy, vz, sx, sy, sz, r, gg, b, life) {
    let p = null; for (let k = 0; k < ND; k++) { const i = (cur[t] + k) % ND; if (pieces[i].t === t) { p = pieces[i]; cur[t] = i + 1; if (!p.on || k > ND * 0.8) break; if (p.rest) break; } } if (!p) return;
    p.on = true; p.rest = false; p.age = 0; p.life = life || 9; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.sx = sx; p.sy = sy; p.sz = sz; p.r = r; p.g = gg; p.b = b; p.wx = (Math.random() - 0.5) * 16; p.wy = (Math.random() - 0.5) * 12; p.wz = (Math.random() - 0.5) * 16; p.hit = 0;
    p.q.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); p.fy = G.standAt ? G.standAt(x, z, y) : G.floorAt(x, z); BX.live = Math.max(1, BX.live);
  };
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), ax = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  BX.movePieces = function (dt) {
    if (!BX.live) return; let live = 0;
    for (const p of pieces) {
      if (!p.on) continue; p.age += dt; if (p.age >= p.life) { p.on = false; BX.hide(p.slot); continue; } live++;
      const end = Math.min(1, (p.life - p.age) / 0.7); if (p.rest && end >= 1) continue;
      if (!p.rest) {
        p.vy -= 11 * dt; if (p.t === 4) { const k = Math.exp(-3.4 * dt); p.vy *= k; p.vx *= k; p.vz *= k; p.wx *= k; p.wz *= k; p.vx += Math.sin(p.age * 5 + p.slot) * dt * 3; } const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt; p.y += p.vy * dt;
        const f = G.standAt ? G.standAt(nx, nz, p.y + 0.1) : G.floorAt(nx, nz); if (f > p.y + 0.35) { p.vx *= -0.35; p.vz *= -0.35; } else { p.x = nx; p.z = nz; p.fy = f; }
        const lie = p.t === 3 ? p.sy * 0.42 : p.t === 0 ? p.sy * 0.5 + 0.004 : p.sy * 0.03 + 0.006, w = hyp(p.wx, p.wy, p.wz); if (w > 0.01) { q1.setFromAxisAngle(ax.set(p.wx / w, p.wy / w, p.wz / w), w * dt); p.q.premultiply(q1); }
        if (p.y < p.fy + lie) {
          p.y = p.fy + lie; if (p.vy < -1.2 && p.hit < 3) { p.vy *= -0.28; p.hit++; } else p.vy = 0; const k = p.t === 3 ? Math.exp(-1.6 * dt) : Math.exp(-7 * dt); p.vx *= k; p.vz *= k; p.wx *= 0.7; p.wy *= 0.7; p.wz *= 0.7;
          if (p.t !== 3) { ax.set(0, 1, 0).applyQuaternion(p.q); if (ax.y < 0) ax.negate(); q2.setFromUnitVectors(ax, UP); q1.identity().slerp(q2, 1 - Math.exp(-14 * dt)); p.q.premultiply(q1); if (Math.abs(p.vx) + Math.abs(p.vz) < 0.15 && ax.y > 0.995 && p.vy === 0) p.rest = true; } else if (Math.abs(p.vx) + Math.abs(p.vz) < 0.12 && p.vy === 0) p.rest = true;
          if (G.heightAt(p.x, p.z) < -0.05 && p.fy < 0) p.age = Math.max(p.age, p.life - 0.7);
        }
      }
      BX.pose(p.slot, p.x, p.y - (1 - end) * 0.05, p.z, p.q.x, p.q.y, p.q.z, p.q.w, p.sx * end, p.sy * end, p.sz * end, p.r, p.g, p.b, p.sd);
    }
    BX.live = live;
  };
  BX.clear = function () { for (const p of pieces) if (p.on) { p.on = false; BX.hide(p.slot); } BX.live = 0; };

  /* ── 부서지는 모습 ── */
  const rnd = (a, b) => a + Math.random() * (b - a), eye = new THREE.Vector3();
  const far = (x, y, z) => { const P = G.player; G.camera.getWorldPosition(eye); return Math.min(hyp(eye.x - x, eye.z - z), hyp(P.hx - x, P.hz - z)); };
  BX.far = far;
  const snd = (n, v, ref, cut, x, z, d, key, max) => { if (G.audio.play) G.audio.play(n, v, ref, cut, d, G.panTo ? G.panTo(x, z) : 0, 5, key || 'bk', max || 5); };
  BX.snd = snd;
  /* 물건 p가 (dx, dz) 쪽으로 부서진다. sp: 튀는 세기 */
  BX.smash = function (p, dx, dy, dz, sp) {
    const K = p.K, d = far(p.x, p.y, p.z), x = p.x, y = p.y, z = p.z, l = hyp(dx, dz) || 1, ux = dx / l, uz = dz / l; sp = Math.min(9, sp || 2.5);
    snd(K.brs || 'b.wood', K.brv || 0.6, 10, 120, x, z, d);
    if (d > 80) return; const near = d < 40, V = G.vfx, c = p.tint, w = K.w, h = K.h;
    const fly = (t, n, S0, S1, S2, col, life) => { if (Q) n = Math.ceil(n * 0.6); const C = typeof col === 'number' ? rgb(col) : col; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.random() * 0.4, k = rnd(0.7, 1.15), s = rnd(0.25, 1); BX.piece(t, x + Math.cos(a) * w * r, y + rnd(-0.35, 0.4) * h, z + Math.sin(a) * w * r, ux * sp * s + Math.cos(a) * rnd(0.4, 1.7), rnd(0.8, 2.9) + dy * sp * 0.3, uz * sp * s + Math.sin(a) * rnd(0.4, 1.7), S0 * rnd(0.55, 1.1), S1, S2 * rnd(0.7, 1.2), C[0] * k, C[1] * k, C[2] * k, (life || 11) + Math.random() * 5); } };
    const m = K.mat;
    if (m === 'wood') { fly(0, K.pieces || 7, K.plank || 0.6, 0.024, 0.12, K.col || WOOD); if (near && V) V.debris(x, y - h * 0.2, z, 9, 'wood', 0.33, 0.23, 0.12, 3.4, p.gy); }
    else if (m === 'clay' || m === 'glass') { fly(2, K.pieces || 6, w * 0.55, w * 0.5, w * 0.5, c, 9); if (near && G.puff) G.puff(x, y, z, 0.4, 0.33, 0.27, 5, 2); }
    else if (m === 'metal') { fly(1, 2, w * 1.1, w, h * 0.7, c, 12); if (near && V) V.debris(x, y, z, 5, 'metal', 0.25, 0.25, 0.26, 4, p.gy); }
    else fly(1, 1, w, w, w, c, 7);
    if (K.fruit) { fly(3, Q ? 4 : 8, 0.15, 0.15, 0.15, FRUIT[p.v % 4], 12); }
    if (K.cloth) fly(4, 2, 1.7, 0.5, 1.3, K.name === 'market' ? c : p.v ? 0x2f6f8f : 0xa8823f, 12);
    if (near && G.dust) for (let i = 0; i < (Q ? 2 : 4); i++) G.dust(x + rnd(-w, w) * 0.4, y + rnd(-0.4, 0.3) * h, z + rnd(-w, w) * 0.4, 0.55, 0.49, 0.4, 0.5 + w * 0.5, 0.9 + Math.random() * 0.6, 0.5);
  };
  /* 부딪히는 소리: 세기에 따라 */
  BX.knock = function (p, v) { const d = far(p.x, p.y, p.z); if (d > 55 || v < 0.6) return; snd(p.K.snd || 'b.knock', Math.min(0.75, 0.1 + v * 0.11) * (p.K.sv || 1), 5, 60, p.x, p.z, d, 'bkk', 6); };
  /* 새어 나오는 줄기: kind 0 가스, 1 소화 가루, 2 기름 연기, 3 날아가는 가스통의 꼬리 */
  BX.jet = function (x, y, z, dx, dy, dz, kind) {
    const V = G.vfx; if (!V || far(x, y, z) > 90) return; const q = V.get(); if (!q) return; const s = kind === 1 ? 5.5 : kind === 3 ? 1.6 : 7;
    V.at(q, x + dx * 0.05, y + dy * 0.05, z + dz * 0.05, dx * s + rnd(-0.6, 0.6), dy * s + rnd(-0.3, 0.6), dz * s + rnd(-0.6, 0.6)); if (kind === 1) V.col(q, 0.93, 0.94, 0.95); else if (kind === 2) V.col(q, 0.1, 0.09, 0.08, 0.2, 0.19, 0.18); else V.col(q, 0.8, 0.83, 0.85);
    q.life = kind === 1 ? rnd(1.6, 2.8) : kind === 2 ? 2.2 : kind === 3 ? rnd(0.9, 1.5) : 0.45; q.s0 = kind ? 0.18 : 0.09; q.s1 = kind === 1 ? rnd(1.7, 2.6) : kind === 2 ? 1.8 : kind === 3 ? 1.1 : 0.8; q.drag = kind === 1 ? 2.6 : 2; q.a = kind === 1 ? 0.75 : 0.6;
  };
  /* 소화기가 터진다: 하얀 가루가 뭉게뭉게 */
  BX.cloud = function (x, y, z) { const V = G.vfx; snd('b.ext', 0.6, 9, 80, x, z, far(x, y, z)); if (!V || far(x, y, z) > 110) return; for (let i = 0; i < (Q ? 8 : 16); i++) { const q = V.get(); if (!q) return; const a = Math.random() * 6.283, s = rnd(1, 4.2); V.col(V.at(q, x, y + rnd(0, 0.3), z, Math.cos(a) * s, rnd(0.2, 1.8), Math.sin(a) * s), 0.92, 0.93, 0.94); q.life = rnd(3.2, 6); q.s0 = 0.4; q.s1 = rnd(2.4, 3.8); q.drag = 1.9; q.a = 0.85; } };
})();
