/* 잿빛 고리 · flora4 — 나무와 풀의 모양. 줄기와 큰가지는 통으로, 잎은 그림 판(flora3)으로 짓는다.
   가까운 모습과 중간 모습이 같은 뼈대(가지 자리·길이)에서 나와 바뀌는 순간이 눈에 띄지 않는다. 단위는 m(크기 배율 1일 때) */
(function () {
  'use strict';
  const G = window.G, TAU = Math.PI * 2, L = () => G.LEAF, PAD = 5 / 1024;
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const mixv = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  /* 모양 하나를 쌓는 그릇. c: 수관의 가운데와 반지름(법선과 그늘을 정한다) */
  function Mesh(crown) { this.p = []; this.n = []; this.u = []; this.c = []; this.w = []; this.i = []; this.k = crown; }
  Mesh.prototype.v = function (P, N, u, v, C, ph, sw, fl, lf) {
    this.p.push(P[0], P[1], P[2]); this.n.push(N[0] * 127, N[1] * 127, N[2] * 127, 0); this.u.push(u * 65535, v * 65535);
    this.c.push(Math.min(255, C[0] * 127), Math.min(255, C[1] * 127), Math.min(255, C[2] * 127), 255); this.w.push(ph * 255, Math.min(255, sw * 255), fl * 255, lf * 255);
    return this.p.length / 3 - 1;
  };
  Mesh.prototype.quad = function (a, b, c, d) { this.i.push(a, b, c, a, c, d); };
  /* 그림 칸 번호와 그 안의 부분 [x0, y0, x1, y1](0~1) → uv 범위 */
  function rect(tile, sub) { const x = (tile % 4) / 4, y = ((tile / 4) | 0) / 4, s = sub || [0, 0, 1, 1]; return [x + s[0] / 4 + PAD, y + s[1] / 4 + PAD, x + s[2] / 4 - PAD, y + s[3] / 4 - PAD]; }
  /* 통: 점 [{p, r}]을 따라 옆면 sides개. 껍질 그림은 굵기에 맞는 길이만큼씩 쓰고, 칸 끝에 닿으면 되돌아가며 이어진다 */
  Mesh.prototype.tube = function (path, sides, tile, sub, col, o) {
    o = o || {};
    const R = rect(tile, sub), rows = []; let vv = 0, dir = 1;
    path.forEach((q, k) => {
      if (k) { const e = path[k - 1], dv = Math.min(1, Math.hypot(q.p[0] - e.p[0], q.p[1] - e.p[1], q.p[2] - e.p[2]) / (TAU * (q.r + e.r)) * 1.25); if (vv + dir * dv > 1.001 || vv + dir * dv < -0.001) dir = -dir; vv = G.clamp(vv + dir * dv, 0, 1); }
      const a = path[Math.max(0, k - 1)].p, b = path[Math.min(path.length - 1, k + 1)].p, d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const s = norm(Math.abs(d[1]) > 0.8 ? cross(d, [0, 0, 1]) : cross(d, [0, 1, 0])), t = cross(d, s), row = [];
      for (let i = 0; i <= sides; i++) {
        const an = (i / sides) * TAU, c = Math.cos(an), sn = Math.sin(an), rr = q.r * (k === 0 && o.root ? 1 + o.root * (0.35 + 0.65 * Math.max(0, Math.cos(an * 3 + (o.rot || 0)))) : 1);
        const N = [s[0] * c + t[0] * sn, s[1] * c + t[1] * sn, s[2] * c + t[2] * sn], P = add(q.p, N, rr);
        const f = (o.shade ? o.shade(P, k / (path.length - 1)) : 1);
        row.push(this.v(P, N, G.lerp(R[0], R[2], i / sides), G.lerp(R[3], R[1], vv), [col[0] * f, col[1] * f, col[2] * f], o.ph || 0, q.s || 0, 0, 0));
      }
      rows.push(row);
    });
    for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < sides; i++) this.quad(rows[k][i], rows[k][i + 1], rows[k + 1][i + 1], rows[k + 1][i]);
  };
  /* 자른 면: 나이테 그림을 둥글게 */
  Mesh.prototype.disc = function (c, N, s, rad, n, k) {
    const R = rect(L().bark, RINGS), t = cross(N, s), um = (R[0] + R[2]) / 2, vm = (R[1] + R[3]) / 2, ur = (R[2] - R[0]) * 0.47, vr = (R[3] - R[1]) * 0.47, o = this.v(c, N, um, vm, [k, k, k], 0, 0, 0, 0);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a), y = Math.sin(a); this.v([c[0] + (s[0] * x + t[0] * y) * rad, c[1] + (s[1] * x + t[1] * y) * rad, c[2] + (s[2] * x + t[2] * y) * rad], N, um + ur * x, vm + vr * y, [k, k, k], 0, 0, 0, 0); this.i.push(o, o + 1 + i, o + 1 + ((i + 1) % n)); }
  };
  /* 그늘: 수관 안쪽과 아래쪽일수록 어둡다 */
  Mesh.prototype.ao = function (P) {
    const k = this.k, dx = P[0] - k.c[0], dy = (P[1] - k.c[1]) / k.ry, dz = P[2] - k.c[2], q = Math.sqrt((dx * dx + dz * dz) / (k.r * k.r) + dy * dy);
    return (0.4 + 0.66 * Math.min(1, q)) * (0.82 + 0.2 * G.clamp(dy, -1, 1)) * (k.lit || 1);
  };
  Mesh.prototype.leafN = function (P, N) { const k = this.k, o = norm([P[0] - k.c[0], ((P[1] - k.c[1]) / k.ry) * k.r * 1.1 + k.r * 0.28, P[2] - k.c[2]]); return norm(N ? add(o, N, 0.35) : o); };
  /* 잎 판: 밑동 o에서 d 쪽으로 len, 옆으로 s 쪽 너비 wid. seg 마디로 나눠 drop만큼 처진다 */
  Mesh.prototype.card = function (o, d, len, s, wid, tile, q) {
    q = q || {};
    const R = rect(tile, q.sub), seg = q.seg || 1, C = q.col || [1, 1, 1], rows = [], nn = cross(s, d);
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, m = add(o, d, len * t), w = (wid / 2) * (q.taper ? 1 - q.taper * (1 - t) : 1);
      m[1] -= (q.drop || 0) * t * t;
      const row = [];
      for (const e of [-1, 1]) {
        const P = add(m, s, w * e); if (q.fold) P[1] -= q.fold * w;
        const f = (q.shade === undefined ? this.ao(P) : q.shade) * (q.k || 1), sw = G.lerp(q.s0 || 0, q.s1 === undefined ? 0.4 : q.s1, t);
        row.push(this.v(P, this.leafN(P, q.flat ? null : nn[1] < 0 ? [-nn[0], -nn[1], -nn[2]] : nn), e < 0 ? R[0] : R[2], G.lerp(R[3], R[1], t), [C[0] * f, C[1] * f, C[2] * f], q.ph || 0, sw, q.fl === undefined ? 0.6 * t + 0.25 : q.fl, q.lf === undefined ? 0.5 : q.lf));
      }
      rows.push(row);
    }
    for (let k = 0; k < seg; k++) this.quad(rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0]);
  };
  Mesh.prototype.geo = function () {
    const g = new THREE.InstancedBufferGeometry(), I = this.i;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(this.u), 2, true)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('aW', new THREE.BufferAttribute(new Uint8Array(this.w), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); g.tris = I.length / 3;
    return g;
  };
  /* 점 몇 개를 지나는 매끈한 곡선을 n마디로 */
  function curve(P, n) {
    const out = [], at = (i) => P[G.clamp(i, 0, P.length - 1)], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let k = 0; k <= n; k++) { const f = (k / n) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), t = f - i, A = at(i - 1), B = at(i), C = at(i + 1), D = at(i + 2); out.push({ p: [0, 1, 2].map((q) => cr(A.p[q], B.p[q], C.p[q], D.p[q], t)), r: G.lerp(B.r, C.r, t), s: G.lerp(B.s || 0, C.s || 0, t) }); }
    return out;
  }
  const BL = [0, 0, 0.5, 1], BR = [0.5, 0, 1, 1], RINGS = [0.5, 0, 1, 0.5], Q4 = [[0, 0, 0.5, 0.5], [0.5, 0, 1, 0.5], [0, 0.5, 0.5, 1], [0.5, 0.5, 1, 1]];

  /* ── 곰솔 ── o: H 키, tr 밑동 반지름, base 가지가 시작되는 높이 비율, R 수관 반지름, prof 높이에 따른 가지 길이, n 가지 수, up 가지가 들리는 각, lean 기울기, bend 바람에 쏠린 정도 */
  function pine(seed, o) {
    const r = G.mulberry(seed), H = o.H, wob = r() * TAU, near = new Mesh({ c: [(o.lean || 0) * H * 0.7, H * (o.base + 0.98) / 2, 0], r: o.R, ry: H * (1 - o.base) * 0.55, lit: 1.06 }), mid = new Mesh(near.k);
    const axis = (t) => [(o.lean || 0) * H * Math.pow(t, 1.4) + Math.sin(t * 5 + wob) * 0.16 * o.wob, t * H, Math.cos(t * 4.2 + wob) * 0.14 * o.wob - Math.cos(wob) * 0.14 * o.wob];
    const rad = (t) => o.tr * (1 - 0.8 * t) * (t < 0.04 ? 1.3 : 1), bark = (P, k) => 0.72 + 0.5 * k;
    const path = (n) => { const a = []; for (let k = 0; k <= n; k++) { const t = k === 1 && n > 3 ? 0.05 : k / n; a.push({ p: axis(t * 0.97), r: rad(t) }); } a[0].p[1] = -0.5; return a; };
    near.tube(path(7), 9, L().bark, BL, [1.02, 0.97, 0.94], { shade: bark, root: 0.55, rot: wob });
    mid.tube(path(3), 4, L().bark, BL, [1.02, 0.97, 0.94], { shade: bark });
    for (let j = 0; j < o.n; j++) {
      const f = (j + 0.2 + r() * 0.6) / o.n, t = G.lerp(o.base, 0.95, f), a = j * 2.39996 + r() * 0.7, c = axis(t * 0.97);
      let len = o.R * o.prof(f) * (0.72 + r() * 0.5);
      if (o.bend) len *= 1 + o.bend * Math.cos(a);                          // 바람 받는 쪽 가지는 짧다
      const up = G.lerp(o.up0, o.up1, f) + (r() - 0.5) * 0.22, d = norm([Math.cos(a) + (o.bend || 0) * 0.5, Math.sin(up), Math.sin(a)]), sd = norm(cross(d, [0, 1, 0])), ph = r(), tint = 0.86 + r() * 0.3, C = [tint * (1 + r() * 0.12), tint, tint * 0.95];
      const e = add(c, d, len * 0.8);
      near.tube([{ p: c, r: rad(t) * 0.42 }, { p: e, r: 0.018, s: 0.12 }], 3, L().bark, BL, [0.95, 0.85, 0.78], { ph: ph });
      /* 가까운 모습: 큰가지를 따라 좌우로 갈라진 작은 가지들. 사이사이가 비어 하늘이 보인다 */
      const m = Math.max(3, Math.round(len / 0.4));
      for (let i = 0; i < m; i++) {
        const q = 0.3 + (0.62 * (i + r() * 0.5)) / Math.max(1, m - 0.5), s = i % 2 ? 1 : -1, b = add(c, d, len * q), dd = norm(add(add(d, sd, s * (0.85 - q * 0.3)), [0, 1, 0], 0.16 + r() * 0.34)), ln = (0.5 + len * 0.3) * (0.8 + r() * 0.4), ss = norm(add(cross(dd, [0, 1, 0]), [0, 1, 0], (r() - 0.5) * 1.3));
        near.card(b, dd, ln, ss, ln * 0.92, i % 3 ? L().pineA : L().pineB, { seg: 2, drop: ln * 0.16, ph: ph, s0: 0.12, s1: 0.4, col: C });
      }
      const ln = 0.62 + len * 0.28, ta = norm(add(d, [0, 1, 0], 0.35));
      near.card(add(c, d, len * 0.62), ta, ln * 1.12, norm(add(sd, [0, 1, 0], 0.25)), ln, L().pineB, { seg: 2, drop: ln * 0.14, ph: ph, s0: 0.25, s1: 0.5, col: C });
      near.card(add(c, d, len * 0.42), norm(add(d, [0, 1, 0], 0.7)), ln, norm(add(cross(d, sd), sd, 0.5)), ln * 0.86, L().pineA, { ph: ph, s0: 0.2, s1: 0.45, col: C });
      /* 중간 모습: 같은 가지를 엇갈린 판 두 장으로 */
      const LL = len * 0.88 + 0.62, b0 = add(c, d, len * 0.14);
      for (const s of [-1, 1]) { const dd = norm(add(add(d, sd, s * 0.42), [0, 1, 0], 0.1)), l1 = LL * 0.8; mid.card(add(b0, d, len * (s < 0 ? 0.06 : 0.22)), dd, l1, norm(add(cross(dd, [0, 1, 0]), [0, 1, 0], s * 0.5)), l1 * 0.86, s < 0 ? L().pineA : L().pineB, { drop: LL * 0.06, ph: ph, s0: 0.05, s1: 0.4, col: C }); }
      mid.card(add(c, d, len * 0.5), norm(add(d, [0, 1, 0], 0.5)), LL * 0.62, norm(add(sd, [0, 1, 0], -0.6)), LL * 0.56, L().pineB, { ph: ph, s0: 0.15, s1: 0.45, col: C });
      mid.card(add(add(c, d, len * 0.34), sd, j % 2 ? 0.24 : -0.24), norm(add(add(d, sd, j % 2 ? 0.75 : -0.75), [0, 1, 0], 0.22)), LL * 0.56, norm(add(cross(d, [0, 1, 0]), [0, 1, 0], j % 2 ? 0.9 : -0.9)), LL * 0.5, L().pineA, { ph: ph, s0: 0.15, s1: 0.45, col: C });
    }
    const tp = axis(0.93);                                                   // 우듬지
    for (const M of [near, mid]) for (let i = 0; i < (M === near ? 4 : 2); i++) { const a = i * 1.571 + wob, l = 0.95 + o.R * 0.16; M.card(add(tp, [0, 1, 0], -0.25), norm([Math.cos(a) * 0.42, 1, Math.sin(a) * 0.42]), l, norm([-Math.sin(a), 0, Math.cos(a)]), l * 0.85, L().pineB, { ph: 0.3, s1: 0.3, k: 1.05 }); }
    return { near: near.geo(), mid: mid.geo(), H: H + 0.4, R: o.R * 1.18 + Math.abs(o.lean || 0) * H * 0.6, tr: o.tr, trunk: 0.46, sight: [o.base * H + 0.4, H, o.R * 0.72, 0.3] };
  }

  /* 잎 덩어리들: 덩어리마다 판 여러 장을 겉면을 따라 기울여 붙인다 */
  function puffs(near, mid, r, list, tile, o) {
    for (const b of list) {
      const P = [b[0], b[1], b[2]], R = b[3], ph = r(), out = norm([P[0] - near.k.c[0] + 0.01, P[1] - near.k.c[1] + 0.3, P[2] - near.k.c[2]]), tint = 0.86 + r() * 0.28, C = [tint * (1 + r() * 0.14), tint, tint * 0.94];
      const one = (M, size, tilt, off) => {
        const N = norm([out[0] + (r() - 0.5) * tilt, out[1] + (r() - 0.5) * tilt, out[2] + (r() - 0.5) * tilt]), a = norm(cross(N, [r() - 0.5, r() - 0.5, r() - 0.5])), s = cross(N, a);
        const c = add(P, [r() - 0.5, r() - 0.5, r() - 0.5], off * 2 * R), base = add(add(c, N, R * 0.3), a, -size / 2);
        M.card(base, a, size, s, size * 0.96, tile, { seg: M === near && o.bend ? 2 : 1, drop: o.bend ? size * 0.2 : 0, ph: ph, s0: 0.35, s1: 0.35, fl: o.fl || 0.8, col: C, lf: o.lf });
      };
      for (let i = 0; i < o.near; i++) one(near, R * (1.75 + r() * 0.35), 1.9, 0.34);
      for (let i = 0; i < o.mid; i++) one(mid, R * (i ? 2.0 : 2.3), i ? 1.7 : 0.7, i ? 0.22 : 0.06);
    }
  }
  /* ── 활엽수 ── 굽은 줄기에서 큰가지가 갈라져 잎 덩어리로 들어간다. o: H, tr, R, fork 갈라지는 높이, n 덩어리 수, pr 덩어리 크기, tile, bark */
  function broad(seed, o) {
    const r = G.mulberry(seed), H = o.H, cy = H * o.cy, k = { c: [0, cy, 0], r: o.R, ry: H - cy, lit: 1.05 }, near = new Mesh(k), mid = new Mesh(k), wob = r() * TAU, FK = [Math.cos(wob) * 0.18 * o.tw, H * o.fork, Math.sin(wob) * 0.18 * o.tw];
    const sh = (P, t) => 0.8 + 0.3 * t, B = o.barkCol || [1, 1, 1];
    near.tube(curve([{ p: [0, -0.4, 0], r: o.tr * 1.45 }, { p: [FK[0] * 0.05, 0.3, FK[2] * 0.1], r: o.tr }, { p: [FK[0] * 0.1, FK[1] * 0.55, FK[2] * 0.7], r: o.tr * 0.82 }, { p: FK, r: o.tr * 0.74 }, { p: [FK[0], FK[1] + o.tr * 1.1, FK[2]], r: o.tr * 0.42 }, { p: [FK[0], FK[1] + o.tr * 1.7, FK[2]], r: o.tr * 0.05 }], 9), 9, o.bark, o.sub, B, { shade: sh, root: 0.5, rot: wob });
    mid.tube([{ p: [0, -0.4, 0], r: o.tr * 1.1 }, { p: FK, r: o.tr * 0.7 }], 4, o.bark, o.sub, B, { shade: sh });
    const list = [];
    for (let i = 0; i < o.n; i++) {                            // 덩어리 자리: 수관 겉면을 따라 고르게
      const y = 1 - ((i + 0.4) / o.n) * (o.low || 1.45), q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + wob, m = (0.56 + r() * 0.2) * (1 + (o.lob === undefined ? 0.2 : o.lob) * Math.sin(a * 3 + wob * 2 + y * 2.2));
      list.push([Math.cos(a) * q * o.R * m + FK[0] * 0.5, cy + y * (H - cy) * 0.78, Math.sin(a) * q * o.R * m + FK[2] * 0.5, o.pr * (0.7 + r() * 0.56)]);
    }
    const limb = (to, w, seg) => { const m = mixv(FK, to, 0.5); m[1] += (seg ? 0.12 : 0) * H * 0.3; m[0] += (r() - 0.5) * 0.25; near.tube(curve([{ p: [FK[0], FK[1] - o.tr * 1.1, FK[2]], r: w * 0.96 }, { p: mixv(FK, m, 0.18), r: w * 0.92 }, { p: m, r: w * 0.6, s: 0.04 }, { p: to, r: w * 0.22, s: 0.2 }], 4), 5, o.bark, o.sub, B, { ph: r(), shade: () => 0.85 }); };
    list.forEach((b, i) => { if (i % 2 === 0 || i > o.n * 0.6) limb([b[0] * 0.85, b[1] - b[3] * 0.2, b[2] * 0.85], o.tr * (i < o.n * 0.4 ? 0.42 : 0.5), true); });
    mid.tube([{ p: FK, r: o.tr * 0.55 }, { p: [0, cy + 0.3, 0], r: o.tr * 0.2 }], 3, o.bark, o.sub, B, {});
    list.push([FK[0] * 0.4, cy + (H - cy) * 0.25, 0, o.pr * 1.05]);
    puffs(near, mid, r, list, o.tile, { near: o.cn, mid: o.cm, lf: o.lf, bend: true });
    /* 늘어진 가지(버들): 수관 둘레에서 발처럼 드리운다 */
    if (o.droop) for (const M of [near, mid]) for (let i = 0, n = M === near ? 30 : 15; i < n; i++) {
      const a = (i / n) * TAU * (M === near ? 3 : 1) + wob, q = 0.62 + 0.36 * ((i * 7) % 5) / 4, l = o.droop * (0.75 + ((i * 3) % 7) / 12), P = [Math.cos(a) * o.R * q, cy + (H - cy) * (1.02 - q * 0.75), Math.sin(a) * o.R * q], s = norm([-Math.sin(a), 0, Math.cos(a) + 0.2]), k0 = 0.86 + 0.2 * ((i * 5) % 4) / 3;
      M.card(P, norm([Math.cos(a) * 0.32, -1, Math.sin(a) * 0.32]), l, s, l * 0.52, o.tile, { seg: M === near ? 3 : 2, drop: -0.12, ph: (i * 0.37) % 1, s0: 0.1, s1: 1, fl: 0.7, lf: o.lf, k: k0, sub: [0.18, 0, 0.82, 1] });
    }
    return { near: near.geo(), mid: mid.geo(), H: H + o.pr * 0.5, R: o.R * 1.16 + o.pr * 0.25, tr: o.tr, trunk: o.fork, sight: [Math.max(0.3, cy - (H - cy) * 0.7), H, o.R * 0.8, o.dens || 0.32] };
  }
  /* 덤불: 땅에서부터 무성한 둥근 더미. 앉은 사람을 가린다 */
  function bush(seed, o) {
    const r = G.mulberry(seed), k = { c: [0, o.H * 0.22, 0], r: o.R, ry: o.H * 0.82, lit: 1.12 }, near = new Mesh(k), mid = new Mesh(k), list = [];
    for (let i = 0; i < o.n; i++) { const y = 0.9 - ((i + 0.3) / o.n) * 0.92, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + seed; list.push([Math.cos(a) * q * o.R * 0.66, 0.04 + Math.max(0.02, y) * o.H * 0.8, Math.sin(a) * q * o.R * 0.66, o.pr * (0.85 + r() * 0.35)]); }
    puffs(near, mid, r, list, o.tile, { near: o.cn, mid: o.cm, fl: 0.6 });
    for (const M of [near, mid]) for (let i = 0; i < (M === near ? 6 : 3); i++) {   // 밑동: 땅에서 바깥으로 솟는 가지
      const a = i * (M === near ? 1.047 : 2.094) + 0.4, d = norm([Math.cos(a) * 0.8, 0.75, Math.sin(a) * 0.8]);
      M.card([Math.cos(a) * 0.12 - d[0] * 0.1, -0.12, Math.sin(a) * 0.12 - d[2] * 0.1], d, o.H * 0.98, [-Math.sin(a), 0, Math.cos(a)], o.R * 1.15, o.tile, { ph: r(), s1: 0.3, k: 0.86 });
    }
    return { near: near.geo(), mid: mid.geo(), H: o.H + o.pr * 0.45, R: o.R * 1.2, sight: [0, o.H * 1.02, o.R * 0.92, o.dens] };
  }
  function palm(seed) {
    const r = G.mulberry(seed), H = 6.4, top = [0.75, H, 0.1], k = { c: [0.75, H - 0.7, 0], r: 2.6, ry: 1.9, lit: 1.1 }, near = new Mesh(k), mid = new Mesh(k), ax = (t) => [0.75 * t * t, t * H, 0.1 * t];
    const pth = (n) => { const a = []; for (let i = 0; i <= n; i++) { const t = i / n; a.push({ p: i ? ax(t) : [0, -0.4, 0], r: 0.2 - 0.07 * t + (i === 0 ? 0.08 : 0) + (i === n ? 0.04 : 0) }); } return a; };
    near.tube(pth(9), 7, L().bark, BL, [1.05, 1.05, 1.05], { shade: (P, t) => 0.8 + 0.25 * t }); mid.tube(pth(3), 4, L().bark, BL, [1.05, 1.05, 1.05]);
    for (const [M, n, sg] of [[near, 21, 6], [mid, 13, 3]]) for (let i = 0; i < n; i++) {
      const a = i * 2.39996, up = 1.05 - (i / n) * 1.5, d = norm([Math.cos(a), up, Math.sin(a)]), len = 2.5 + ((i * 7) % 5) * 0.12;
      M.card(top, d, len, [-Math.sin(a), 0, Math.cos(a)], 1.15, L().palm, { seg: sg, drop: 1.15 + 0.35 * up, ph: (i * 0.37) % 1, s0: 0, s1: 0.9, fold: 0.18, k: 0.8 + 0.25 * up, lf: 0.6 });
    }
    return { near: near.geo(), mid: mid.geo(), H: H + 1.6, R: 2.9, tr: 0.2, trunk: 0.8, cx: 0.5 };
  }
  /* 고사목: 부러진 우듬지와 잎 없는 가지 */
  function dead(seed, H, pale) {
    const r = G.mulberry(seed), k = { c: [0, H * 0.6, 0], r: 1.7, ry: H * 0.5, lit: 1.3 }, near = new Mesh(k), mid = new Mesh(k), wob = r() * TAU, C = pale ? [1.5, 1.42, 1.35] : [1.15, 1.08, 1.02], tr = 0.24, ax = (t) => [Math.sin(t * 4 + wob) * 0.16 + t * 0.35, t * H, Math.cos(t * 3 + wob) * 0.14];
    const pth = (n) => { const a = []; for (let i = 0; i <= n; i++) { const t = i / n; a.push({ p: i ? ax(t) : [0, -0.4, 0], r: tr * (1 - t * 0.86) * (i ? 1 : 1.25) }); } return a; };
    near.tube(pth(5), 6, L().bark2, BR, C, { root: 0.6, rot: wob }); mid.tube(pth(2), 4, L().bark2, BR, C);
    for (let j = 0; j < 12; j++) {
      const t = 0.34 + (j / 12) * 0.62, a = j * 2.39996 + r(), len = (2.3 - t * 1.2) * (0.7 + r() * 0.6), d = norm([Math.cos(a), 0.45 + r() * 0.5, Math.sin(a)]), c = ax(t), e = add(c, d, len * 0.6), ph = r();
      near.tube([{ p: c, r: tr * 0.34 * (1.2 - t) + 0.02 }, { p: e, r: 0.018, s: 0.08 }], 4, L().bark2, BR, C, { ph: ph });
      near.card(add(c, d, len * 0.32), d, len * 0.95, norm(cross(d, [0, 1, 0.2])), len * 0.8, L().twig, { ph: ph, s1: 0.22, fl: 0.1, lf: 0.05, k: 1.0 });
      near.card(add(c, d, len * 0.45), norm(add(d, [0, 1, 0], 0.4)), len * 0.8, [0, 0, 1], len * 0.7, L().twig, { ph: ph, s1: 0.22, fl: 0.1, lf: 0.05, k: 1.0 });
      mid.card(c, d, len * 1.25, norm(cross(d, [0, 1, 0.2])), len * 0.95, L().twig, { ph: ph, s1: 0.2, fl: 0.05, lf: 0.05 });
    }
    for (const M of [near, mid]) M.card(ax(0.86), [0.1, 0.99, 0], H * 0.2, [1, 0, 0], H * 0.15, L().twig, { lf: 0.05, fl: 0.05, s1: 0.2 });
    return { near: near.geo(), mid: mid.geo(), H: H * 1.08, R: 2.1, tr: tr, trunk: 0.5 };
  }
  /* 다발로 선 풀: 갈대·꽃·밭작물. n장씩 비스듬히 세운 판 */
  function clump(seed, o) {
    const r = G.mulberry(seed), k = { c: [0, -o.H * 0.2, 0], r: o.R, ry: o.H * 1.1, lit: 1.08 }, out = [];
    for (const n of [o.n, o.m]) {
      const M = new Mesh(k);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI + r() * 0.3, q = (i / n - 0.5) * 1.1 * o.R, c = [Math.cos(a + 1.57) * q * o.off, -0.06, Math.sin(a + 1.57) * q * o.off], ti = (r() - 0.5) * 0.36, d = norm([Math.cos(a + 1.57) * ti, 1, Math.sin(a + 1.57) * ti]);
        M.card(c, d, o.H * (0.86 + r() * 0.24), [Math.cos(a), 0, Math.sin(a)], o.R * 2 * (0.85 + r() * 0.2), o.tile, { sub: o.sub, seg: n === o.n && o.seg ? o.seg : 1, drop: o.drop || 0, ph: r(), s0: 0, s1: o.sw || 0.6, fl: 0.35, lf: 0.55, flat: true, shade: undefined, k: 1 });
      }
      out.push(M.geo());
    }
    return { near: out[0], mid: out[1], H: o.H * 1.08, R: o.R * 1.15, sight: o.sight };
  }
  /* 산울타리 한 칸: 다듬은 네모 몸통(1.25 m)과 삐져나온 잔가지 */
  function hedge(seed) {
    const r = G.mulberry(seed), k = { c: [0, 0.3, 0], r: 0.75, ry: 1.05, lit: 1.12 }, out = [], X = 0.66, Z = 0.46, H = 1.3;
    for (let lod = 0; lod < 2; lod++) {
      const M = new Mesh(k), face = (o, d, len, s, w) => M.card(o, d, len, s, w, L().hedge, { seg: lod ? 1 : 2, s0: 0, s1: 0.05, fl: 0.1, lf: 0.35 });
      const t = 0.05;
      face([0, -0.1, Z], norm([0, 1, -t]), H + 0.1, [1, 0, 0], X * 2); face([0, -0.1, -Z], norm([0, 1, t]), H + 0.1, [-1, 0, 0], X * 2);
      face([X, -0.1, 0], [0, 1, 0], H + 0.1, [0, 0, -1], Z * 2); face([-X, -0.1, 0], [0, 1, 0], H + 0.1, [0, 0, 1], Z * 2); face([0, H - 0.02, Z - 0.05], [0, 0, -1], Z * 2 - 0.1, [1, 0, 0], X * 2);
      const n = lod ? 0 : 16;
      for (let i = 0; i < n; i++) { const top = i % 3 === 0, x = (r() - 0.5) * X * 2, z = top ? (r() - 0.5) * Z * 1.6 : (i % 2 ? 1 : -1) * Z * 0.92, y = top ? H - 0.16 : 0.15 + r() * 0.8, d = norm(top ? [(r() - 0.5) * 0.6, 1, (r() - 0.5) * 0.6] : [(r() - 0.5) * 0.5, 0.75, Math.sign(z) * 0.6]); M.card([x, y, z], d, 0.44, norm(cross(d, [r() - 0.5, 0.2, r() - 0.5])), 0.46, L().bush, { ph: r(), s1: 0.2 }); }
      out.push(M.geo());
    }
    return { near: out[0], mid: out[1], H: 1.5, R: 0.85 };
  }
  /* 쓰러진 통나무(길이 4 m, x 방향)와 그루터기. 위쪽에 이끼, 끝에 나이테 */
  function log(seed) {
    const r = G.mulberry(seed), out = [];
    for (let lod = 0; lod < 2; lod++) {
      const M = new Mesh({ c: [0, 0.3, 0], r: 2.2, ry: 0.6, lit: 1.2 }), n = lod ? 1 : 4, sd = lod ? 5 : 9, p = [];
      for (let i = 0; i <= n; i++) { const t = i / n; p.push({ p: [-2 + 4 * t, 0.26 + 0.03 * Math.sin(t * 5), 0.05 * Math.sin(t * 7)], r: 0.33 - 0.08 * t }); }
      const c0 = M.c.length;
      M.tube(p, sd, L().bark, BL, [1.05, 0.98, 0.9]);
      for (let v = 0; v < M.p.length / 3; v++) if (M.n[v * 4 + 1] > 70) { const o = c0 + v * 4; M.c[o] *= 0.62; M.c[o + 1] *= 0.98; M.c[o + 2] *= 0.5; }     // 위쪽은 이끼로 푸르다
      for (const s of [-1, 1]) { const R = s < 0 ? 0.33 : 0.25, x = s * 2.0; M.disc([x, 0.26 + 0.03 * Math.sin(s < 0 ? 0 : 5), 0.05 * Math.sin(s < 0 ? 0 : 7)], [s, 0, 0], [0, 1, 0], R, sd, 1.1); }
      if (!lod) { for (let i = 0; i < 3; i++) { const x = -1.2 + i * 1.1, a = -0.5 + r() * 1.6; M.tube([{ p: [x, 0.42, 0], r: 0.055 }, { p: [x + 0.12, 0.72 + r() * 0.2, Math.sin(a) * 0.35], r: 0.03 }], 5, L().bark, BL, [0.95, 0.88, 0.8]); }
        for (let i = 0; i < 9; i++) { const x = -1.9 + r() * 3.8, z = (r() < 0.5 ? -1 : 1) * 0.3, d = norm([(r() - 0.5) * 0.9, 0.85, z * 2.2]); M.card([x, 0, z], d, 0.5 + r() * 0.25, norm(cross(d, [0, 1, 0.01])), 0.42, L().fern, { seg: 2, drop: 0.2, ph: r(), s1: 0.25, shade: 0.8 }); } }
      out.push(M.geo());
    }
    return { near: out[0], mid: out[1], H: 0.9, R: 2.3 };
  }
  function stump(seed) {
    const r = G.mulberry(seed), out = [];
    for (let lod = 0; lod < 2; lod++) {
      const M = new Mesh({ c: [0, 0.2, 0], r: 0.6, ry: 0.5, lit: 1.2 });
      M.tube([{ p: [0, -0.25, 0], r: 0.52 }, { p: [0, 0.16, 0], r: 0.36 }, { p: [0.02, 0.52, 0], r: 0.33 }], lod ? 5 : 9, L().bark, BL, [1.05, 0.96, 0.88], { root: 0.6 });
      M.disc([0.02, 0.52, 0], [0, 1, 0], [1, 0, 0], 0.33, lod ? 5 : 9, 1.2);
      if (!lod) for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), d = norm([Math.cos(a), 0.7, Math.sin(a)]); M.card([Math.cos(a) * 0.32, -0.02, Math.sin(a) * 0.32], d, 0.42, [-Math.sin(a), 0, Math.cos(a)], 0.36, i % 2 ? L().fern : L().bush, { ph: r(), s1: 0.2, drop: 0.1, seg: 2, shade: 0.8 }); }
      out.push(M.geo());
    }
    return { near: out[0], mid: out[1], H: 0.7, R: 0.75 };
  }
  /* 바위: 잡음으로 깎은 공. 세 단계 촘촘함이 같은 잡음을 쓴다 */
  function rock(seed, flat) {
    const rr = G.mulberry(seed * 100 | 0), PL = []; for (let i = 0; i < 11; i++) { const y = 1 - ((i + 0.3) / 11) * 1.6, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + seed + rr() * 0.8; PL.push([Math.cos(a) * q, y, Math.sin(a) * q, 0.62 + rr() * 0.26]); }      // 깎아 낼 면 열하나
    const mk = (det) => {
      const g0 = new THREE.IcosahedronGeometry(1, det), P = g0.attributes.position, M = new Mesh({ c: [0, 0, 0], r: 1, ry: 1 }), map = new Map(), idx = [], pts = [], N = [];
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), key = Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500);
        if (!map.has(key)) {
          let k = 0.8 + 0.42 * G.noise2(x * 1.6 + y * 1.3 + seed, z * 1.7 - y * 1.1 + seed * 0.7) + 0.16 * (G.noise2(x * 5 + y * 3.7 + seed, z * 5 - y * 4.1) - 0.5);
          const c = [x * k, y * k, z * k]; for (const q of PL) { const e = c[0] * q[0] + c[1] * q[1] + c[2] * q[2]; if (e > q[3]) { const s = (e - q[3]) * 0.94; c[0] -= q[0] * s; c[1] -= q[1] * s; c[2] -= q[2] * s; } }
          map.set(key, pts.length); pts.push([c[0], c[1] * flat, c[2]]); N.push([0, 0, 0]);
        }
        idx.push(map.get(key));
      }
      for (let i = 0; i < idx.length; i += 3) { const a = pts[idx[i]], b = pts[idx[i + 1]], c = pts[idx[i + 2]], n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]); for (let q = 0; q < 3; q++) N[idx[i + q]] = add(N[idx[i + q]], n, 1); }
      if (det < 2) { pts.forEach((p, i) => { const f = 0.62 + 0.4 * G.clamp(p[1] + 0.55, 0, 1); M.v(p, norm(N[i]), 0, 0, [f, f, f], 0, 0, 0, 0); }); M.i = idx; } else for (let i = 0; i < idx.length; i += 3) {      // 가까이서는 면마다 꺾인 모서리가 살아 있게 면 법선을 섞는다
        const T3 = [pts[idx[i]], pts[idx[i + 1]], pts[idx[i + 2]]], n = norm(cross([T3[1][0] - T3[0][0], T3[1][1] - T3[0][1], T3[1][2] - T3[0][2]], [T3[2][0] - T3[0][0], T3[2][1] - T3[0][1], T3[2][2] - T3[0][2]]));
        for (let q = 0; q < 3; q++) { const p = T3[q], f = 0.62 + 0.4 * G.clamp(p[1] + 0.55, 0, 1); M.i.push(M.v(p, norm(add(norm(N[idx[i + q]]), n, 1.6)), 0, 0, [f, f, f], 0, 0, 0, 0)); }
      }
      return M.geo();
    };
    return { near: mk(2), mid: mk(1), low: mk(0), H: 1, R: 1.1, rock: true };
  }

  /* 모양 모음. cls: 거리 등급(tree 큰 나무, small 덤불·작은 나무, low 낮은 풀, rock, log) */
  G.floraShapes = function () {
    const T = L(), out = {}, cone = (f) => Math.pow(1 - f, 0.72) * 0.94 + 0.1, oldP = (f) => (f < 0.25 ? 0.62 + f * 1.4 : 1 - Math.pow((f - 0.25) / 0.75, 2.4) * 0.72);
    const TL = [['pine', T.pineA], ['pale', T.pale], ['poplar', T.pale], ['willow', T.pale], ['camellia', T.camellia], ['bush3', T.camellia], ['mandarin', T.mandarin], ['palm', T.palm], ['dead', T.twig], ['bush', T.bush], ['reed', T.reed]];
    const def = (id, cls, s) => { const t = TL.find((q) => id.indexOf(q[0]) === 0); s.id = id; s.cls = cls; s.tile = t ? t[1] : T.broad; out[id] = s; };
    def('pine1', 'tree', pine(11, { H: 9.6, tr: 0.22, base: 0.4, R: 2.35, prof: (f) => 1 - Math.pow(Math.abs(f - 0.24) / 0.8, 1.7) * 0.8, n: 20, up0: -0.12, up1: 0.5, lean: 0.03, wob: 1 }));         // 숲속의 키 큰 솔: 아래 줄기가 훤하다
    def('pine2', 'tree', pine(29, { H: 8, tr: 0.21, base: 0.16, R: 2.5, prof: cone, n: 24, up0: -0.2, up1: 0.55, lean: 0.01, wob: 0.6 }));                                       // 들에서 자란 솔: 밑가지까지 넓다
    def('pine3', 'tree', pine(47, { H: 7.4, tr: 0.27, base: 0.42, R: 3.1, prof: oldP, n: 17, up0: 0.02, up1: 0.34, lean: 0.12, wob: 2.4, dense: true }));                          // 늙은 솔: 굽은 줄기에 층층이 얹힌 구름
    def('pineW', 'tree', pine(83, { H: 5.2, tr: 0.24, base: 0.36, R: 2.6, prof: oldP, n: 14, up0: 0.05, up1: 0.25, lean: 0.3, wob: 1.5, bend: 0.55, dense: true }));                 // 바닷바람에 쏠린 솔
    def('pineS', 'small', pine(61, { H: 2.2, tr: 0.05, base: 0.03, R: 0.95, prof: cone, n: 11, up0: 0.1, up1: 0.7, lean: 0.02, wob: 0.2 }));                                       // 어린 솔
    def('broad1', 'tree', broad(13, { H: 7.2, tr: 0.26, R: 2.9, cy: 0.62, fork: 0.32, n: 16, pr: 1.06, tw: 1.4, tile: T.broad, bark: T.bark2, sub: BR, cn: 6, cm: 3 }));
    def('broad2', 'tree', broad(37, { H: 9, tr: 0.3, R: 3.4, cy: 0.63, fork: 0.34, n: 18, pr: 1.2, tw: 2, tile: T.broad, bark: T.bark2, sub: BR, cn: 6, cm: 3 }));
    def('broad3', 'tree', broad(61, { H: 7.8, tr: 0.38, R: 4.7, cy: 0.62, fork: 0.27, n: 21, pr: 1.3, tw: 2.6, tile: T.broad, bark: T.bark2, sub: BR, cn: 6, cm: 3, low: 1.25, lob: 0.26 }));       // 들 한가운데의 정자나무: 낮고 넓다
    def('poplar', 'tree', broad(67, { H: 12.5, tr: 0.2, R: 1.5, cy: 0.52, fork: 0.14, n: 19, pr: 0.92, tw: 0.4, tile: T.pale, bark: T.bark2, sub: BR, cn: 6, cm: 4, low: 1.86, lob: 0.1, dens: 0.4 }));      // 큰길가에 줄지은 미루나무: 높고 좁다
    def('willow', 'tree', broad(89, { H: 6.6, tr: 0.3, R: 3.1, cy: 0.66, fork: 0.3, n: 13, pr: 1.0, tw: 1.8, tile: T.pale, bark: T.bark2, sub: BR, cn: 5, cm: 2, low: 1.1, lob: 0.14, droop: 2.9, dens: 0.45 }));      // 물가의 버들
    def('pale', 'tree', broad(53, { H: 8.2, tr: 0.13, R: 1.75, cy: 0.62, fork: 0.42, n: 12, pr: 0.82, tw: 0.8, tile: T.pale, bark: T.bark2, sub: BL, cn: 6, cm: 2, lf: 0.7, dens: 0.18, barkCol: [1.1, 1.1, 1.1] }));   // 화산재 땅의 흰 나무
    def('camellia', 'small', broad(71, { H: 3.1, tr: 0.11, R: 1.3, cy: 0.56, fork: 0.24, n: 9, pr: 0.68, tw: 0.4, tile: T.camellia, bark: T.bark2, sub: BR, cn: 6, cm: 2, lf: 0.35, dens: 1.1 }));
    def('mandarin', 'small', broad(97, { H: 2.7, tr: 0.09, R: 1.35, cy: 0.55, fork: 0.25, n: 9, pr: 0.66, tw: 0.4, tile: T.mandarin, bark: T.bark2, sub: BR, cn: 6, cm: 2, lf: 0.4, dens: 1.1 }));
    def('palm', 'tree', palm(5)); def('dead1', 'tree', dead(19, 6, false)); def('dead2', 'tree', dead(23, 7.4, true));
    def('bush1', 'small', bush(3, { H: 1.32, R: 1.2, n: 9, pr: 0.6, cn: 5, cm: 1, tile: T.bush, dens: 1.5 }));
    def('bush2', 'small', bush(7, { H: 1.0, R: 1.5, n: 11, pr: 0.55, cn: 4, cm: 1, tile: T.bush, dens: 1.5 }));
    def('bush3', 'small', bush(9, { H: 1.55, R: 1.15, n: 9, pr: 0.6, cn: 5, cm: 1, tile: T.camellia, dens: 1.5 }));
    def('reed', 'small', clump(15, { H: 1.95, R: 0.85, n: 6, m: 3, off: 0.55, seg: 2, drop: 0.12, tile: T.reed, sw: 1, sight: [0, 1.7, 0.8, 1.0] }));
    [0, 1, 2, 3].forEach((q) => def('flower' + q, 'low', clump(21 + q, { H: 0.6, R: 0.55, n: 5, m: 2, off: 0.7, tile: T.flower, sub: Q4[q], sw: 0.5 })));
    [[0.42, 0.42, 5], [0.36, 0.55, 5], [0.62, 0.4, 4], [0.55, 0.45, 5]].forEach((c, q) => def('crop' + q, 'low', clump(31 + q, { H: c[0], R: c[1], n: c[2], m: 2, off: 0.6, tile: T.crop, sub: Q4[q], sw: 0.25 })));
    def('hedge', 'hedge', hedge(77)); def('log', 'log', log(41)); def('stump', 'log', stump(43));
    def('rock1', 'rock', rock(5, 0.82)); def('rock2', 'rock', rock(17.3, 0.62)); def('rock3', 'rock', rock(31.7, 1.05));
    return out;
  };
})();
