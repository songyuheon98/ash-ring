/* 잿빛 고리 · pfhstyle — 머리 모양의 설명, 묶은 꼬리·땋은 줄·곱슬 덩어리, 눈썹·수염, G.PP.head(얼굴 + 머리카락)
   스타일 한 벌(카드로 심는 머리):
     n 카드 수(q 0, q 1은 그 34%), seg 마디, w 너비(m), len 길이(m), vol 겉 층의 높이(mm), lift 뿌리가 서는 각(도): 숫자 하나 또는 [위, 앞, 옆, 뒤, 뒷목]
     flow H.FLOW.whorl·part·back·down·to, follow 결을 따르는 정도, stick 정한 높이에 붙는 정도, grav 처지는 정도, loose 흐트러짐, jit 길이 차이, stray 잔머리 수
     curl [너비 m, 1 m에 도는 수, 이웃과 맞는 정도(0 제멋대로), 바깥으로 도는 몫], tiles 층마다 쓸 그림 칸, cutY 이 높이에서 가지런히 자른다, line 머리선(H.line), mask(az, el, 층) 심는 자리
     cap 두피 { uv, h, mask, skin, tint }, more(b, S, sex, q, ctx) 꼬리·땋은 줄 따위 */
(function () {
  'use strict';
  const G = window.G, Q = !!G.isQuest, H = (G.PFH = G.PFH || {}), B = G.RIG.B, F = H.FLOW, D = Math.PI / 180, { sm, mix, cl, rr, rnd, C, unit } = H;
  const SH = [['l0', 'l1'], ['l6', 'l2', 'l6'], ['l6', 'l7', 'l7']], LG = [['l0', 'l1'], ['l2', 'l3', 'l1'], ['l3', 'l4', 'l2']], CU = [['curl0'], ['curl0', 'curl1'], ['curl1', 'curl0']];

  /* ───── 묶은 꼬리 ───── o: { at 묶은 자리, dir 처음 나가는 쪽, len, r 가장 굵은 반지름, n 카드 수, curl, tie 끈의 색 표 번호, seg, grav, end 끝의 굵기 } */
  function tail(b, S, sex, o, q, ctx) {
    const seg = q ? 6 : 10, st = o.len / seg, ax = [o.at.slice()], d = o.dir.slice(), p = o.at.slice(), L = H.BODY[sex]; for (let i = 0; i < seg; i++) { const t = (i + 1) / seg, l = Math.hypot(d[0], d[1], d[2]); for (let k = 0; k < 3; k++) p[k] += d[k] / l * st; H.pushOut(p, L, 0.008 + o.r * 0.75); const u = [p[0], p[1] - C[1], p[2] - C[2]], m = Math.hypot(u[0], u[1], u[2]), s = S(u[0] / m, u[1] / m, u[2] / m) + 0.008 + o.r * 0.55; if (m < s && p[1] > 1.62) for (let k = 0; k < 3; k++) p[k] = C[k] + u[k] * s / m; ax.push(p.slice()); d[1] -= (o.grav || 0.5) * (0.5 + t); if (o.pull) d[2] += o.pull * sm(1.62, 1.52, p[1]); const dk = Math.pow(0.72, st / 0.02); d[0] *= dk; d[2] *= dk; }
    const rad = (t) => mix(0.008, o.r, sm(0, 0.3, t)) * mix(1, o.end || 0.35, sm(0.5, 1, t)), n = Math.round(o.n * (q ? 0.38 : 1));
    for (let c = 0; c < n; c++) {
      const f = Math.sqrt((c + 0.5) / n), a = c * 2.39996 + rr(-0.3, 0.3), ln = rr(0.82, 1.02), pts = [], axs = [], k0 = f > 0.75 ? 1 : f;
      for (let i = 0; i <= seg; i++) { const t = i / seg * ln, x = t * seg, j = Math.min(seg - 1, x | 0), w = x - j, A = ax[j], E = ax[j + 1], c0 = [mix(A[0], E[0], w), mix(A[1], E[1], w), mix(A[2], E[2], w)], T = [E[0] - A[0], E[1] - A[1], E[2] - A[2]], l = Math.hypot(T[0], T[1], T[2]); const e1 = [1 - T[0] * T[0] / l / l, -T[0] * T[1] / l / l, -T[0] * T[2] / l / l], l1 = Math.hypot(e1[0], e1[1], e1[2]); for (let k = 0; k < 3; k++) e1[k] /= l1; const e2 = [(T[1] * e1[2] - T[2] * e1[1]) / l, (T[2] * e1[0] - T[0] * e1[2]) / l, (T[0] * e1[1] - T[1] * e1[0]) / l], r = rad(t) * k0, tw = a + t * (o.tw || 0.5), cx = o.curl ? Math.sin(t * o.len * o.curl[1] * 6.283 + a * 0.35) * o.curl[0] * sm(0.08, 0.35, t) : 0, cs = Math.cos(tw) * r + cx, sn = Math.sin(tw) * r + (o.curl ? Math.cos(t * o.len * o.curl[1] * 6.283 + a * 0.35) * o.curl[0] * 0.6 * sm(0.08, 0.35, t) : 0); pts.push([c0[0] + e1[0] * cs + e2[0] * sn, c0[1] + e1[1] * cs + e2[1] * sn, c0[2] + e1[2] * cs + e2[2] * sn]); axs.push(c0); }
      H.ribbon(b, pts, { w: (o.w || 0.026) * (q ? 1.5 : 1) * rr(0.8, 1.15), uv: f < 0.6 ? (rnd() < 0.5 ? 'l0' : 'l1') : ['l2', 'l3', 'l1', 'l4'][(rnd() * 4) | 0], axis: axs, flip: rnd() < 0.5, roll: rr(-0.25, 0.25), occ: mix(0.4, 1, f * f), tint: rr(0.86, 1.14), tip: 0.7, sw: 1, v0: 0.04, root: 0.85, prof: (t) => mix(0.55, 1, sm(0, 0.2, t)) * mix(1, 0.6, sm(0.6, 1, t)) });
    }
    if (o.tie !== 0) band(b, o.at, o.dir, 0.0105, 0.009, o.tie || 3);
    return ax;
  }
  /* 머리끈: 짧은 고리 */
  function band(b, p, d, r, h, pal) {
    const l = Math.hypot(d[0], d[1], d[2]), T = [d[0] / l, d[1] / l, d[2] / l], e1 = [1, 0, 0], e2 = [0, -T[2], T[1]], U = H.UV.cloth, N = 10, prof = [[0.75, -0.6], [1.12, -0.25], [1.12, 0.35], [0.75, 0.7]]; const l2 = Math.hypot(e2[1], e2[2]) || 1; e2[1] /= l2; e2[2] /= l2; let prev = -1;
    for (const f of prof) { const at = b.k; for (let j = 0; j <= N; j++) { const a = j / N * 6.2832, x = Math.cos(a), y = Math.sin(a), n = [e1[0] * x + e2[0] * y, e1[1] * x + e2[1] * y, e1[2] * x + e2[2] * y]; b.v([p[0] + n[0] * r * f[0] + T[0] * h * f[1], p[1] + n[1] * r * f[0] + T[1] * h * f[1], p[2] + n[2] * r * f[0] + T[2] * h * f[1]], n, mix(U[0], U[2], j / N), mix(U[1], U[3], f[1] * 0.1 + 0.3), T, -1, [1, 0.5, 0, 0], [1, 0, 1, pal], H.HEDW); } if (prev >= 0) for (let j = 0; j < N; j++) b.quad(prev + j, prev + j + 1, at + j, at + j + 1); prev = at; }
  }
  H.band = band;

  /* ───── 땋은 줄 ───── 길 pts를 따라 매듭 무늬의 관. r(t) 반지름, kn 매듭 하나의 길이(반지름의 배수) */
  function braid(b, pts, r, o) {
    o = o || {}; const N = o.sides || 6, U = H.UV.braid, n = pts.length, rnd0 = rnd(); let acc = 0, vv = 0; const ring = (i, v) => { const t = i / (n - 1), a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], p = pts[i], T = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(T[0], T[1], T[2]) || 1; for (let k = 0; k < 3; k++) T[k] /= l; const nn = H.normalAt(p, [0, 0, 0]); let d = nn[0] * T[0] + nn[1] * T[1] + nn[2] * T[2]; for (let k = 0; k < 3; k++) nn[k] -= T[k] * d; d = Math.hypot(nn[0], nn[1], nn[2]) || 1; for (let k = 0; k < 3; k++) nn[k] /= d; const e = [T[1] * nn[2] - T[2] * nn[1], T[2] * nn[0] - T[0] * nn[2], T[0] * nn[1] - T[1] * nn[0]], R = r(t), at = b.k;
      for (let j = 0; j <= N; j++) { const an = j / N * 6.2832 - 1.5708, x = Math.cos(an), y = Math.sin(an), q = [e[0] * x + nn[0] * y, e[1] * x + nn[1] * y, e[2] * x + nn[2] * y], u = (j / N * 2) % 1, uu = j === N / 2 ? 1 : j === N ? 1 : u; b.v([p[0] + q[0] * R, p[1] + q[1] * R * 1, p[2] + q[2] * R], q, mix(U[0], U[2], Math.abs(((j / N * 2 + 0.5) % 2) - 1)), mix(U[1], U[3], v), T, o.sp === undefined ? 0.7 : o.sp, [mix(0.35, 1, sm(-0.7, 0.3, y)) * (o.occ || 1), rnd0, (o.sw || 0) * sm(0.3, 1, t), 0], [(o.tint || 1.25) * rr(0.98, 1.02), (o.tip || 0) * sm(0.5, 1, t), 1, 0]); } return at; };
    for (let i = 0; i < n - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]), dv = l / (r(i / (n - 1)) * 2 * (o.kn || 1.0)) / 6; if (vv + dv > 1.001) vv = 0; const a = ring(i, vv), c = ring(i + 1, Math.min(1, vv + dv)); vv = (Math.round((vv + dv) * 6) / 6) % 1; for (let j = 0; j < N; j++) b.quad(a + j, a + j + 1, c + j, c + j + 1); }
  }
  H.braid = braid; H.tail = tail;
  /* 줄 땋기: 앞에서 뒤로 난 줄 k개. 두피에 붙어 가다가 뒷목에서 늘어진다 */
  function cornrows(b, S, sex, q, ctx, o) {
    const K = o.k || 11, sg = q ? 9 : 17, hang = o.hang || 0.1;
    for (let c = 0; c < K; c++) {
      const s = (c / (K - 1)) * 2 - 1, az0 = s * 66, a1 = s * 40, pts = [], e0 = H.line(az0, o.line) + 1; const p0 = unit(az0, e0), pe = unit(180 - s * 34 * 1, -44 + Math.abs(s) * 5), side = s * 0.95; const mid = [Math.sin(side) * 0.98, Math.cos(side), -0.12];
      for (let i = 0; i <= sg; i++) { const t = i / sg, u = [0, 0, 0]; for (let k = 0; k < 3; k++) u[k] = p0[k] * (1 - t) * (1 - t) + mid[k] * 2.1 * t * (1 - t) + pe[k] * t * t; const l = Math.hypot(u[0], u[1], u[2]); for (let k = 0; k < 3; k++) u[k] /= l; const r = S(u[0], u[1], u[2]) + 0.0026 * sm(0, 0.06, t); const p = [C[0] + u[0] * r, C[1] + u[1] * r, C[2] + u[2] * r]; if (ctx.rim) H.press(p, ctx.rim, ctx.rk); pts.push(p); }
      if (hang > 0.02) { const p = pts[pts.length - 1].slice(), d = [p[0] * -5, -1, -0.25], hs = q ? 3 : 6, ln = hang * rr(0.8, 1.15); for (let i = 0; i < hs; i++) { const l = Math.hypot(d[0], d[1], d[2]); for (let k = 0; k < 3; k++) p[k] += d[k] / l * ln / hs; d[2] *= 0.6; d[0] = d[0] * 0.8 + rr(-0.05, 0.05); H.pushOut(p, H.BODY[sex], 0.007); pts.push(p.slice()); } }
      const n = pts.length - 1, r0 = o.r || 0.0052; braid(b, pts, (t) => r0 * mix(0.55, 1, sm(0, 0.09, t)) * (n > sg ? mix(1, 0.24, sm(0.74, 1, t)) : mix(1, 0.6, sm(0.9, 1, t))), { sides: q ? 4 : 6, sw: hang > 0.05 ? 0.5 : 0, kn: 0.95 });
    }
  }

  /* ───── 곱슬 덩어리 ───── 부푼 껍질 둘(안은 어두운 바탕) + 겉에 비스듬히 얹은 곱슬 조각. h: 부위마다의 높이(mm) */
  function puff(b, S, sex, o, q, ctx) {
    const h = o.h, sc = (k) => h.map((v) => v * k); H.cap(b, S, sex, { uv: 'scalp', h: sc(0.5), h0: 0.001, occ: 0.3, tint: 0.6, line: o.line, sp: 0.1 }, q, ctx); if (!q) H.cap(b, S, sex, { uv: 'curl0', h: sc(0.8), h0: 0.004, occ: 0.6, tint: 0.85, line: o.line, sp: 0.3, nj: 22, ni: 8 }, q, ctx);
    const n = Math.round(o.n * (q ? 0.3 : 1));
    for (const [az, el] of H.roots(n, 0.21, (a, e) => e > H.line(a, o.line) + 0.5)) {
      const u = unit(az, el), z = H.zones(az, el), hh = H.zv(h, z) * 0.001 * sm(-2, 16, el - H.line(az, o.line) + 6), k = rr(0.72, 1.04), r = S(u[0], u[1], u[2]) + hh * k, p = [C[0] + u[0] * r, C[1] + u[1] * r, C[2] + u[2] * r]; if (ctx.rim) H.press(p, ctx.rim, ctx.rk);
      const a = rnd() * 6.28, t1 = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [u[2], 0, -u[0]], l = Math.hypot(t1[0], t1[1], t1[2]); for (let i = 0; i < 3; i++) t1[i] /= l; const t2 = [u[1] * t1[2] - u[2] * t1[1], u[2] * t1[0] - u[0] * t1[2], u[0] * t1[1] - u[1] * t1[0]], ca = Math.cos(a), sa = Math.sin(a), tilt = rr(-0.75, 0.75), s = (o.s || 0.024) * rr(0.8, 1.2) * (q ? 1.75 : 1), X = [0, 1, 2].map((i) => t1[i] * ca + t2[i] * sa), Y = [0, 1, 2].map((i) => (t2[i] * ca - t1[i] * sa) * Math.cos(tilt) + u[i] * Math.sin(tilt)), U = H.UV[rnd() < 0.6 ? 'curl1' : 'curl0'], tn = rr(0.93, 1.07), oc = mix(0.55, 1, sm(0.7, 1.0, k)) * mix(0.75, 1, sm(-30, 20, el)), id = [];
      for (const [x, y] of [[-1, 1.35], [1, 1.35], [-1, -1.35], [1, -1.35]]) { const bend = -0.18 * s, pp = [0, 1, 2].map((i) => p[i] + X[i] * x * s * 0.9 + Y[i] * y * s * 0.9 + u[i] * bend); if (ctx.rim) H.press(pp, ctx.rim, ctx.rk); id.push(b.v(pp, [0, 1, 2].map((i) => u[i] + X[i] * x * 0.22 + Y[i] * y * 0.16), x < 0 ? U[0] : U[2], y > 0 ? U[1] : U[3], [u[2], 0.15, -u[0]], 0.1, [oc, rnd(), 0, 0], [tn, 0.1, 1, 0], H.HEDW)); } b.quad(id[0], id[1], id[2], id[3]);
    }
  }

  /* ───── 쪽(당고) ───── at 가운데, d 바깥쪽, r 크기: 도넛 모양으로 감아 돈 띠들 */
  function bun(b, at, d, r, q, tn) {
    const l = Math.hypot(d[0], d[1], d[2]), T = d.map((v) => v / l), e1 = Math.abs(T[0]) > 0.9 ? [0, 0, 1] : [1 - T[0] * T[0], -T[0] * T[1], -T[0] * T[2]], l1 = Math.hypot(e1[0], e1[1], e1[2]); for (let k = 0; k < 3; k++) e1[k] /= l1; const e2 = [T[1] * e1[2] - T[2] * e1[1], T[2] * e1[0] - T[0] * e1[2], T[0] * e1[1] - T[1] * e1[0]], n = q ? 12 : 34, seg = q ? 5 : 8, R = r * 0.5, m = r * 0.6;
    for (let i = 0; i < n; i++) { const f = i < n * 0.3 ? 0.86 : 1, ph = (i * 0.618 % 1) * 4.0 - 1.0, a0 = i * 2.39996, arc = rr(2.2, 3.4), pts = [], ax = []; for (let j = 0; j <= seg; j++) { const t = j / seg, a = a0 + arc * t, p2 = ph + (t - 0.5) * 0.9, w = R + m * f * Math.cos(p2) * (1 + 0.05 * Math.sin(a * 3 + i)), h = m * f * Math.sin(p2) * 0.9 + r * 0.25, c = Math.cos(a), s = Math.sin(a); pts.push([0, 1, 2].map((k) => at[k] + (e1[k] * c + e2[k] * s) * w + T[k] * h)); ax.push([0, 1, 2].map((k) => at[k] + (e1[k] * c + e2[k] * s) * R * 0.8 + T[k] * r * 0.2)); }
      H.ribbon(b, pts, { w: r * (q ? 0.95 : 0.62), uv: ['l0', 'l1', 'l2'][i % 3], axis: ax, flip: i & 1, occ: f < 1 ? 0.5 : 1, tint: rr(0.9, 1.1), ro: 0.9, root: 1, v1: 0.6, prof: () => 1, sk: H.HEDW }); }
  }
  H.bun = bun;
  /* 땋아 늘어뜨린 꼬리: 묶은 자리에서 몸을 따라 처진다 */
  function plait(b, S, sex, o, q) { const seg = q ? 9 : 20, st = o.len / seg, p = o.at.slice(), d = o.dir.slice(), pts = [p.slice()]; for (let i = 0; i < seg; i++) { const l = Math.hypot(d[0], d[1], d[2]); for (let k = 0; k < 3; k++) p[k] += d[k] / l * st; H.pushOut(p, H.BODY[sex], o.r + 0.002); const u = [p[0], p[1] - C[1], p[2] - C[2]], m = Math.hypot(u[0], u[1], u[2]), s = S(u[0] / m, u[1] / m, u[2] / m) + o.r; if (m < s && p[1] > 1.6) for (let k = 0; k < 3; k++) p[k] = C[k] + u[k] * s / m; pts.push(p.slice()); const dk = Math.pow(0.8, st / 0.02); d[0] = d[0] * dk + (o.pull ? o.pull[0] * 0.2 : 0); d[2] = d[2] * dk + (o.pull ? o.pull[2] * 0.2 : 0); d[1] -= 0.35; }
    braid(b, pts, (t) => o.r * mix(0.8, 1, sm(0, 0.1, t)) * mix(1, 0.62, sm(0.3, 1, t)), { sides: q ? 5 : 8, sw: 0.8, tint: 1.15, tip: 0.3, kn: 0.8 }); const e = pts[pts.length - 1], f = pts[pts.length - 2], dd = [e[0] - f[0], e[1] - f[1], e[2] - f[2]]; band(b, e, dd, o.r * 0.62, 0.005, 3); for (let i = 0; i < (q ? 3 : 8); i++) { const a = i * 0.9, c = [Math.cos(a) * o.r * 0.4, 0, Math.sin(a) * o.r * 0.4]; H.ribbon(b, [0, 1, 2].map((k) => [e[0] + c[0] * (1 + k * 0.4), e[1] - k * 0.022, e[2] + c[2] * (1 + k * 0.4)]), { w: 0.014, uv: 'l3', axis: [0, 1, 2].map((k) => [e[0], e[1] - k * 0.022, e[2]]), occ: 0.95, tint: 1, tip: 0.4, sw: 0.8, v0: 0.2 }); } }
  /* 굵게 꼰 줄 여럿이 가마에서 늘어진다 */
  function ropes(b, S, sex, o, q, ctx) { const fl = F.part({ x: 0.004, fwd: -0.1 }), sg = q ? 5 : 9; for (const [az, el] of H.roots(Math.round(o.n * (q ? 0.45 : 1)), 0.4, (a, e) => e > H.line(a, o.line) + 2)) { const z = H.zones(az, el), g = { seg: sg, f: rr(0.6, 1.05), flow: fl, lift: mix(26, 8, sm(80, 40, Math.abs(az))), follow: 0.6, stick: 0.6, grav: 0.34, len: o.len * rr(0.8, 1.15) * (1 - 0.25 * z[1]), jx: rr(-0.12, 0.12), jz: rr(-0.12, 0.12), rim: ctx.rim, rk: ctx.rk }; const R = o.r * rr(0.85, 1.1) * (q ? 1.45 : 1); braid(b, H.grow(S, sex, unit(az, el), g, { vol: o.vol }), (t) => R * mix(0.8, 1, sm(0, 0.15, t)) * mix(1, 0.7, sm(0.8, 1, t)), { sides: q ? 3 : 4, sw: 0.4, kn: 1.5, tip: 0.35, tint: 1.2, occ: mix(0.6, 1, g.f) }); } }

  /* ───── 스타일 표 ───── */
  const bun0 = 0, dist = (a, e, T) => { const u = unit(a, e), v = [T[0] - C[0], T[1] - C[1], T[2] - C[2]], l = Math.hypot(v[0], v[1], v[2]); return Math.acos(cl((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / l, -1, 1)); };
  const tied = (T, o) => Object.assign({ hold: 1, n: 190, seg: 6, w: 0.026, vol: [8, 5, 5, 9, 7], lift: 2, roll: 0.07, fv: 0.04, flow: F.to(T), lenf: (a, e) => dist(a, e, T) * (0.108 + 0.016 * sm(60, 20, e) * sm(120, 60, Math.abs(a))) + 0.004, follow: 0.85, stick: 0.85, grav: 0.02, jit: 0.02, tiles: LG, cap: { h: 3, tint: 0.92, occ: 0.85 }, edge: 34, stray: 0, prof: (t) => mix(1, 0.45, sm(0.45, 1, t)), sway: 0, ro: 0.9, root: 0.95, tip: 0.1 }, o);
  const ST = (H.STYLES = {
    /* 짧은 머리: 가마에서 퍼져 앞으로 흐른다 */
    4: { n: 500, seg: 3, taper: [7, 12], ro: 0.86, root: 0.92, sp: 0.42, w: [0.0165, 0.016, 0.0135, 0.015, 0.012], len: [0.055, 0.058, 0.028, 0.036, 0.018], vol: [22, 17, 7, 13, 4], lift: [30, 34, 12, 16, 5], flow: F.whorl({ sw: 26, fwd: 0.35 }), tiles: SH, loose: 0.22, stray: 40, cap: { h: [6, 4, 2.5, 4, 1.2] }, jit: 0.25 },
    /* 옆 가르마 짧은 머리 */
    18: { px: 0.032, pl: 0.8, n: 350, seg: 4, taper: [7, 12], ro: 0.82, root: 0.88, sp: 0.6, w: [0.018, 0.018, 0.0135, 0.015, 0.012], len: [0.09, 0.105, 0.032, 0.04, 0.018], vol: [23, 23, 7, 13, 4], lift: [28, 48, 8, 12, 5], flow: F.part({ x: 0.032, fwd: -0.12 }), tiles: [['l0', 'l1'], ['l2', 'l3', 'l6'], ['l3', 'l2', 'l7']], follow: 0.6, loose: 0.1, stray: 26, tip: 0.18, cap: { h: [6, 4, 2.5, 4, 1.2] }, jit: 0.16 },
    /* 투블럭: 옆과 뒤는 짧게 깎고 윗머리를 뒤로 넘긴다 */
    21: { n: 340, seg: 4, ro: 0.8, root: 0.88, sp: 0.75, w: [0.018, 0.018, 0.0135, 0.015, 0.012], len: [0.088, 0.1, 0.05, 0.06, 0.02], vol: [27, 27, 8, 14, 5], lift: [26, 52, 10, 12, 5], flow: F.back({ in: 0.1, up: 0.05 }), tiles: [['l0', 'l1'], ['l2', 'l3', 'l6'], ['l3', 'l2', 'l7']], follow: 0.5, stick: 0.42, loose: 0.14, stray: 26, line: { rec: 2 }, mask: (a, e) => sm(26, 34, e - 6 * sm(60, 120, Math.abs(a))), cap: { h: [6, 4, 1, 1, 0.8] }, fade: 34, jit: 0.2 },
    /* 곱슬 짧은 머리 */
    22: { n: 400, ro: 0.75, sp: 0.35, flatT: 1, tip: 0.1, seg: 4, w: [0.027, 0.027, 0.022, 0.025, 0.018], len: [0.06, 0.062, 0.034, 0.042, 0.022], vol: [32, 28, 12, 20, 6], lift: [55, 58, 35, 40, 15], flow: F.whorl({ sw: 40, fwd: 0.3 }), tiles: CU, curl: [0.006, 14, 0, 0.8], loose: 0.5, stray: 0, roll: 0.5, stick: 0.3, cap: { h: [14, 11, 5, 9, 2], occ: 0.4, tint: 0.65 }, jit: 0.3, extra: (b, S, sex, q, ctx) => { } },
    /* 픽시컷: 짧고 결이 살아 있으며 앞머리를 옆으로 넘긴다 */
    27: { px: 0.03, pl: 0, n: 360, seg: 4, taper: [0, 7], ro: 0.82, root: 0.9, sp: 0.7, w: [0.0165, 0.017, 0.014, 0.0145, 0.012], len: [0.078, 0.088, 0.05, 0.05, 0.03], vol: [21, 15, 10, 15, 5], lift: [22, 24, 10, 12, 4], flow: F.part({ x: 0.03, fwd: 0.55 }), tiles: [['l0', 'l1'], ['l2', 'l3', 'l6'], ['l7', 'l3', 'l7']], follow: 0.42, loose: 0.2, stray: 36, cap: { h: [6, 4, 3, 4, 1.4] }, jit: 0.22 },
    /* 단발: 턱선에서 가지런히 */
    5: { px: 0.018, n: 196, seg: 7, w: [0.03, 0.028, 0.027, 0.029, 0.028], len: 0.34, vol: [15, 14, 17, 21, 21], lift: [14, 20, 8, 8, 5], flow: F.part({ x: 0.018, fwd: -0.05 }), tiles: LG, follow: 0.6, stick: 0.6, grav: 0.25, v1: 0.76, cutY: (a) => 1.572 + 0.014 * sm(90, 180, Math.abs(a)), tip: 0.15, loose: 0.05, stray: 10, cap: { h: [6, 4, 5, 6, 5] }, tuck: 1, sway: 0.35, face: 0.034 },
    /* 긴 머리: 가운데 가까운 가르마 */
    6: { px: 0.01, drape: 1, v1: 0.88, n: 176, seg: 8, w: [0.033, 0.032, 0.03, 0.033, 0.032], len: 0.62, vol: [13, 12, 14, 17, 20], lift: [12, 18, 8, 8, 5], flow: F.part({ x: 0.01, fwd: -0.08 }), tiles: LG, follow: 0.6, stick: 0.6, grav: 0.3, cutY: (a) => 1.355 + 0.02 * Math.sin(a * 0.13) + 0.03 * sm(120, 70, Math.abs(a)), tip: 0.15, loose: 0.05, stray: 12, cap: { h: [6, 4, 5, 6, 5] }, face: 0.036 },
    /* 물결 긴 머리 */
    12: { px: 0.022, pl: 0.5, drape: 1, tip: 0.2, v1: 0.9, n: 112, seg: 13, w: [0.042, 0.04, 0.04, 0.043, 0.043], len: 0.64, vol: [16, 14, 19, 23, 26], lift: [16, 24, 10, 10, 5], flow: F.part({ x: 0.022, fwd: -0.05 }), tiles: LG, follow: 0.55, stick: 0.55, grav: 0.3, curl: [0.0115, 6.2, 0.06, 0.8, 0.14], cutY: (a) => 1.365 + 0.02 * Math.sin(a * 0.17) + 0.03 * sm(120, 70, Math.abs(a)), loose: 0.08, stray: 8, cap: { h: [6, 4, 6, 7, 6] }, face: 0.036 },
    /* 묶은 머리(낮게)와 긴 포니테일(높게) */
    7: tied([0, 1.7, -0.108], { more: (b, S, sex, q, ctx) => { tail(b, S, sex, { at: [0, 1.699, -0.111], dir: [0, -0.35, -1], len: 0.2, r: 0.025, n: 46, grav: 0.8 }, q, ctx); wisps(b, S, sex, q, 0.075); } }),
    16: tied([0, 1.772, -0.088], { more: (b, S, sex, q, ctx) => { tail(b, S, sex, { at: [0, 1.776, -0.092], dir: [0, 0.2, -1], len: 0.38, r: 0.031, n: 58, grav: 2.1, end: 0.32 }, q, ctx); wisps(b, S, sex, q, 0.09); } }),
    /* 반삭 */
    20: { n: 0, buzz: 1 },
    /* 아프로 */
    23: { n: 0, puff: { h: [58, 40, 50, 58, 34], n: 560, s: 0.026 } },
    /* 촘촘히 땋은 머리 */
    24: { n: 0, rows: { k: 13, hang: 0.085, r: 0.0052 } }
  });
  const two = (L) => { const a = F.to(L), c = F.to([-L[0], L[1], L[2]]); return (u, az, el, out) => (u[0] > 0 ? a : c)(u, az, el, out); }, dist2 = (L) => (a, e) => dist(a, e, [a > 0 ? L[0] : -L[0], L[1], L[2]]) * 0.108 + 0.004, bang = (len, n, w) => ({ n: n || 70, seg: 5, layers: 2, w: 0.022, len: len, vol: [12, 9, 9, 9, 9], lift: 22, flow: (u, az, el, o) => { o[0] = u[0] * 0.25; o[1] = -0.55; o[2] = 1; }, tiles: [['l0', 'l1'], ['l0', 'l2'], ['l2']], edge: 0, stick: 0.6, follow: 0.6, grav: 0.1, jit: 0.05, v1: 0.8, sway: 0, mask: (a, e) => (Math.abs(a) < (w || 40) && e < H.line(a) + 17 ? 1 : 0), ro: 0.9, root: 0.9, tip: 0.1, sp: 0.4 });
  const sides = (at, f) => { for (const s of [-1, 1]) f([at[0] * s, at[1], at[2]], s); };
  Object.assign(ST, {
    8: tied([0.074, 1.7, -0.055], { flow: two([0.074, 1.7, -0.055]), lenf: dist2([0.074, 1.7, -0.055]), more: (b, S, sex, q, ctx) => sides([0.082, 1.7, -0.058], (p, s) => tail(b, S, sex, { at: p, dir: [s * 0.8, -0.1, -0.35], len: 0.26, r: 0.024, n: 34, grav: 1.1 }, q, ctx)) }),
    9: tied([0, 1.655, -0.092], { more: (b, S, sex, q, ctx) => { plait(b, S, sex, { at: [0, 1.655, -0.094], dir: [0, -0.8, -0.6], len: 0.34, r: 0.0165 }, q); wisps(b, S, sex, q, 0.07); } }),
    10: Object.assign({}, ST[6], { flow: F.part({ x: 0.002, fwd: -0.05 }), px: 0.002, also: [bang(0.066, 120, 50)] }),
    11: tied([0, 1.77, -0.085], { more: (b, S, sex, q, ctx) => { bun(b, [0, 1.776, -0.09], [0, 0.55, -1], 0.031, q); wisps(b, S, sex, q, 0.08); } }),
    13: tied([0.066, 1.655, -0.062], { more: (b, S, sex, q, ctx) => { tail(b, S, sex, { at: [0.07, 1.652, -0.062], dir: [0.25, -0.6, 0.8], len: 0.19, r: 0.025, n: 46, grav: 0.6, pull: 0.2 }, q, ctx); wisps(b, S, sex, q, 0.08); } }),
    14: tied([0.05, 1.645, -0.078], { flow: two([0.05, 1.645, -0.078]), lenf: dist2([0.05, 1.645, -0.078]), more: (b, S, sex, q, ctx) => sides([0.054, 1.64, -0.078], (p, s) => tail(b, S, sex, { at: p, dir: [s * 0.35, -0.8, 0.7], len: 0.165, r: 0.021, n: 32, grav: 0.6, pull: 0.2 }, q, ctx)) }),
    17: tied([0, 1.79, -0.06], { more: (b, S, sex, q, ctx) => { bun(b, [0, 1.8, -0.066], [0, 1, -0.75], 0.035, q); wisps(b, S, sex, q, 0.07); } }),
    19: { n: 400, seg: 4, ro: 0.88, root: 0.92, sp: 0.8, w: [0.02, 0.02, 0.0145, 0.016, 0.012], len: [0.1, 0.11, 0.05, 0.05, 0.02], vol: [16, 13, 7, 11, 4], lift: [12, 26, 5, 6, 4], flow: F.back({ in: 0.05 }), tiles: LG, follow: 0.7, stick: 0.65, loose: 0.05, stray: 10, taper: [6, 11], cap: { h: [5, 4, 2.5, 4, 1.2] }, jit: 0.12 },
    25: { n: 0, ropes: { n: 70, len: 0.17, r: 0.0054, vol: [15, 12, 15, 20, 16] } },
    26: { px: 0.016, pl: 0, tip: 0.3, n: 270, seg: 6, w: [0.022, 0.022, 0.02, 0.021, 0.018], len: [0.13, 0.12, 0.14, 0.17, 0.15], vol: [27, 20, 17, 19, 12], lift: [32, 34, 16, 12, 6], flow: F.part({ x: 0.016, fwd: 0.35 }), tiles: [['l0', 'l1'], ['l2', 'l3', 'l6'], ['l3', 'l7', 'l4']], curl: [0.005, 8, 0.05, 0.6], follow: 0.45, stick: 0.4, grav: 0.25, loose: 0.24, stray: 26, cap: { h: [6, 4, 5, 6, 3] }, jit: 0.3, ro: 0.8 },
    28: { n: 0, puff: { h: [36, 27, 32, 35, 30], n: 520, s: 0.021 } },
    29: tied([0, 1.665, -0.09], { px: 0.002, more: (b, S, sex, q, ctx) => { bun(b, [0, 1.662, -0.096], [0, -0.25, -1], 0.032, q); } }),
    30: { px: 0.02, tip: 0.15, v1: 0.8, n: 186, seg: 7, w: [0.031, 0.03, 0.029, 0.031, 0.03], len: 0.42, vol: [19, 15, 18, 20, 20], lift: [12, 20, 8, 8, 5], flow: F.part({ x: 0.02, fwd: -0.05 }), tiles: LG, follow: 0.6, stick: 0.6, grav: 0.28, cutY: (a) => 1.51 + 0.012 * sm(90, 180, Math.abs(a)), loose: 0.05, stray: 10, cap: { h: [6, 4, 5, 6, 5] }, sway: 0.7 },
    31: tied([0.06, 1.648, -0.068], { more: (b, S, sex, q, ctx) => { plait(b, S, sex, { at: [0.063, 1.645, -0.066], dir: [0.25, -0.7, 0.9], len: 0.27, r: 0.0155, pull: [0, 0, 1.6] }, q); wisps(b, S, sex, q, 0.08); } }),
    33: { n: 260, seg: 3, ro: 0.9, root: 0.95, sp: 0.5, w: [0.016, 0.016, 0.0135, 0.015, 0.012], len: [0.04, 0.036, 0.026, 0.032, 0.018], vol: [5, 4, 4, 6, 3], lift: [6, 6, 5, 7, 4], flow: F.back({ in: 0.1 }), tiles: [['l4'], ['l4', 'l5'], ['l5', 'l4']], line: { up: 8, rec: 6 }, taper: [6, 11], thin: 1, mask: (a, e) => mix(0, 1, sm(40, 18, e - 12 * sm(90, 160, Math.abs(a)))), cap: { uv: 'stip', skin: 0.4, h: 1.6, occ: 0.95, tint: 1, mask: (a, e) => sm(45, 20, e - 12 * sm(90, 160, Math.abs(a))) }, edge: 0, stray: 0, jit: 0.2 },
    34: { px: 0.01, pl: 0, n: 380, seg: 4, ro: 0.8, root: 0.88, sp: 0.5, w: [0.021, 0.02, 0.018, 0.019, 0.015], len: [0.085, 0.09, 0.062, 0.07, 0.04], vol: [30, 23, 16, 22, 9], lift: [34, 34, 18, 18, 6], flow: F.whorl({ sw: 32, fwd: 0.55 }), tiles: [['l0', 'l1'], ['l2', 'l3', 'l6'], ['l3', 'l7', 'l4']], curl: [0.004, 9, 0, 0.7], follow: 0.45, stick: 0.38, grav: 0.18, loose: 0.42, stray: 40, cap: { h: [7, 5, 4, 5, 2] }, jit: 0.3 }
  });
  ST[32] = Object.assign({}, ST[6], { flow: (() => { const a = F.part({ x: 0.001, fwd: -0.1 }), c = F.to([0, 1.755, -0.1]); return (u, az, el, o) => { const top = el > 26 - 20 * sm(60, 110, Math.abs(az)) && Math.abs(az) < 150; if (top) c(u, az, el, o); else a(u, az, el, o); }; })(), px: undefined, n: 150, also: [Object.assign({}, ST[6], { px: undefined, n: 0, layers: 2, edge: 0, stray: 0, flow: F.down(), vol: [16, 14, 17, 18, 20], at: [66, 76, 86, 96, 106, 116, 128, 140].reduce((l, a) => l.concat([[a, 23 - 20 * sm(60, 110, a)], [-a, 23 - 20 * sm(60, 110, a)]]), []) })], more: (b, S, sex, q, ctx) => { tail(b, S, sex, { at: [0, 1.752, -0.105], dir: [0, -0.5, -0.8], len: 0.3, r: 0.024, n: 30, grav: 0.9 }, q, ctx); wisps(b, S, sex, q, 0.1); } }); ST[15] = ST[32];
  /* 얼굴 둘레의 가는 잔머리(묶은 머리) */
  function wisps(b, S, sex, q, len) { const l = [[72, 2], [-72, 2], [66, 10], [-68, 8], [60, 18], [-61, 19]]; for (const [a, e] of q ? l.slice(0, 2) : l) { const o = { seg: 5, f: 1, flow: F.down(), lift: 10, follow: 0.4, stick: 0.4, grav: 0.4, len: len * rr(0.7, 1.15), curl: [0.004, 9, 1, 0.5] }; H.ribbon(b, H.grow(S, sex, unit(a, e), o, { vol: 5 }), { w: 0.012, uv: rnd() < 0.5 ? 'l5' : 'l4', roll: rr(-0.3, 0.3), occ: 0.95, tint: 1, tip: 0.5, sw: 0.4 }); } }

  /* 아직 정하지 않은 번호는 가까운 모양으로 */
  const LIKE = {}; const LIKE0 = { 8: 7, 9: 6, 10: 6, 11: 7, 13: 7, 14: 7, 15: 6, 17: 7, 19: 21, 25: 24, 26: 27, 28: 22, 29: 7, 30: 5, 31: 7, 32: 6, 33: 20, 34: 4 }; H.LIKE = LIKE; void LIKE0;

  /* ───── 눈썹·수염 ───── marks: { brow: [[x, y] 미간, 산, 꼬리], bw 눈썹 띠의 높이, mouth: [너비의 반, y, 위아래 반], nose 코밑 y } */
  const MARK = (H.MARKS = { brow: [[0.0115, 1.7065], [0.0365, 1.7155], [0.0535, 1.7085]], bw: 0.0155, mouth: [0.0255, 1.6295, 0.0088], nose: 1.6475 });
  function brows(b, S, sex, M, kind, tint, q) {
    const [A, E, Z] = M.brow, U = H.UV['brow' + kind], N = q ? 5 : 9, hw = (M.bw || 0.0155) / 2 * (sex ? 1.08 : 0.92);
    for (const s of [-1, 1]) for (let L = 0; L < (q ? 1 : 2); L++) { let prev = -1; for (let i = 0; i <= N; i++) { const t = i / N, k = t < 0.62 ? t / 0.62 : (t - 0.62) / 0.38, x = t < 0.62 ? mix(A[0], E[0], k) : mix(E[0], Z[0], k), y = t < 0.62 ? mix(A[1], E[1], Math.sin(k * 1.57)) : mix(E[1], Z[1], 1 - Math.cos(k * 1.57)), at = b.k;
      for (let j = 0; j < 3; j++) { const v = j / 2 * 2 - 1, X = s * (x + (s > 0 ? 0.0004 : 0)), Y = y - v * hw + (s > 0 ? 0.0005 : 0), z = H.zAt(S, X, Y), n = [X, (Y - C[1]) * 0.9, z - C[2]], l = Math.hypot(n[0], n[1], n[2]), off = (0.0006 + L * 0.0011 * (1 - Math.abs(v) * 0.6)) / l; b.v([X + n[0] * off, Y + n[1] * off, z + n[2] * off], n, mix(U[0], U[2], cl(t * 0.98 + (L ? 0.02 : 0), 0, 1)), mix(U[1], U[3], j / 2), [s * 0.95, 0.25, -0.2], 0.12, [1, 0.5, 0, 0], [tint * (L ? 1.1 : 0.95), 0, 1, 1], H.HEDW); } if (prev >= 0) for (let j = 0; j < 2; j++) b.quad(prev + j, prev + j + 1, at + j, at + j + 1); prev = at; } }
  }
  /* 수염이 나는 정도(0~1): 자리 (x, y)와 az. kind 0 까칠한 수염(온 얼굴), 1 짧은 턱수염, 2 콧수염, 3 턱 끝 */
  const YM = [[0, 1.6465], [16, 1.6455], [22, 1.641], [30, 1.63], [42, 1.631], [55, 1.643], [66, 1.665], [76, 1.695], [90, 1.70]];
  H.beardAt = function (x, y, az, kind, M) {
    const a = Math.abs(az), ax = Math.abs(x); let i = 1; while (i < YM.length - 1 && YM[i][0] < a) i++; const p = YM[i - 1], q = YM[i], top = mix(p[1], q[1], cl((a - p[0]) / (q[0] - p[0]), 0, 1)), mw = M.mouth[0], my = M.mouth[1], mh = M.mouth[2];
    const lip = sm(0.9, 1.25, Math.hypot(ax / (mw * 1.08), (y - my) / (mh + 0.0012))), full = sm(top + 0.004, top - 0.008, y) * sm(1.535, 1.56, y) * sm(88, 70, a + Math.max(0, 1.655 - y) * 330 + 4 * Math.sin(y * 900)), lm = sm(0.7, 0.92, Math.hypot(ax / (mw * 1.05), (y - my) / (mh + 0.0005))), mous = lm * sm(M.nose + 0.0015, M.nose - 0.003, y) * sm(my - 0.0075, my + 0.0005, y) * sm(mw + 0.004, mw - 0.007, ax), chin = sm(my - mh + 0.002, my - mh - 0.006, y) * sm(1.555, 1.57, y) * sm(0.026, 0.017, ax);
    const soul = 1 - 0.75 * sm(0.007, 0.011, ax) * sm(0.02, 0.016, ax) * sm(my - 0.02, my - 0.013, y) * (y < my ? 1 : 0);
    return kind === 2 ? mous : ( kind === 3 ? Math.max(chin, mous * 0.55) : full * soul) * lip;
  };
  function beard(b, S, sex, M, kind, q) {
    const da = q ? 7 : kind > 1 ? 2.4 : 3.8, de = q ? 6 : kind > 1 ? 1.8 : 3, U = H.UV.stip, shells = kind === 0 ? [[0.0021, 0.73]] : q ? [[0.0028, 0.95], [0.0055, 0.75]] : [[0.0016, 0.95], [0.0036, 0.84]], a1 = kind === 2 ? 30 : kind === 3 ? 34 : 86, e0 = kind === 2 ? -34 : -4, e1 = kind === 2 ? -52 : -72;
    for (const [h, k] of shells) { const na = Math.round(a1 * 2 / da), ne = Math.round((e0 - e1) / de), P = []; for (let i = 0; i <= ne; i++) for (let j = 0; j <= na; j++) { const az = -a1 + 2 * a1 * j / na, el = e0 + (e1 - e0) * i / ne, u = unit(az, el), r = S(u[0], u[1], u[2]) + h, p = [C[0] + u[0] * r, C[1] + u[1] * r, C[2] + u[2] * r]; P.push([p, u, H.beardAt(p[0], p[1], az, kind, M) * k]); }
      for (let i = 0; i < ne; i++) for (let j = 0; j < na; j++) { const t = [P[i * (na + 1) + j], P[i * (na + 1) + j + 1], P[(i + 1) * (na + 1) + j], P[(i + 1) * (na + 1) + j + 1]]; if (Math.max(t[0][2], t[1][2], t[2][2], t[3][2]) < 0.12) continue; const uw = (U[2] - U[0]) * 0.55, vw = (U[3] - U[1]) * 0.55, ux = U[0] + (U[2] - U[0]) * rr(0.03, 0.42), vy = U[1] + (U[3] - U[1]) * rr(0.03, 0.42), id = t.map((r, c) => b.v(r[0], [r[1][0], r[1][1] * 0.35, r[1][2]], ux + (c & 1 ? uw : 0), vy + (c > 1 ? vw : 0), [0, -1, 0.2], 0.1, [0.95, 0.5, 0, 0], [kind ? 1.85 : 0.9, 0, r[2], 4], H.HEDW)); b.quad(id[0], id[1], id[2], id[3]); } }
    if (kind && !q) for (let i = 0, k = 0; i < 2600 && k < (kind === 1 ? 230 : kind === 3 ? 90 : 120); i++) { const az = rr(-a1, a1), el = rr(e1 + 8, e0), u = unit(az, el), r = S(u[0], u[1], u[2]), p = [C[0] + u[0] * r, C[1] + u[1] * r, C[2] + u[2] * r]; if (H.beardAt(p[0], p[1], az, kind, M) < (kind === 2 ? 0.3 : 0.6)) continue; k++; const up = p[1] > M.mouth[1] + 0.002, len = up ? 0.009 : 0.0125, sx = Math.sign(p[0]) || 1, d = [up ? sx * 0.7 : p[0] * 4, -1, 0.35], pts = [p]; for (let s = 1; s <= 2; s++) pts.push([p[0] + (d[0] * 0.8 + u[0] * 0.5 / s) * len * s / 2, p[1] + d[1] * len * s / 2, p[2] + (d[2] * 0.3 + u[2] * 0.42 / s) * len * s / 2]); H.ribbon(b, pts, { w: 0.0072, uv: 'tuft', flip: rnd() < 0.5, roll: rr(-0.4, 0.4), occ: 0.95, tint: rr(1.08, 1.34), sp: 0.3, sk: H.HEDW, pal: 4, ro: 0.95, root: 0.9, prof: () => 1 }); }
  }

  /* 모자와 장신구는 pfhat.js: H.hatOf(look) 열쇠, H.hatCtx(look, S, sex, face) → { rim 누르는 함수들, grow(b, q), nobeard }, H.hatPal(look) 색 표 */
  const PI2 = Math.PI / 2;

  /* ───── 한 사람의 머리카락 ───── */
  const cache = new Map(); H.cache = cache;
  const FB = { 11: 1, 1: 1, 3: 1, 13: 1, 25: 1, 0: 2, 4: 2, 8: 2, 18: 2, 24: 2 }, BEARD0 = { 13: 0, 14: 1, 25: 2, 27: 3 }, beardOf = (f) => { const c = G.PF && G.PF.CAST && G.PF.CAST[f]; if (c) return c.beard >= 0 ? c.beard : undefined; return BEARD0[f]; };      // 수염은 pfcast.js의 표가 먼저다
  H.styleOf = (look) => { let h = look.hat === undefined ? 4 : look.hat | 0; if (h < 4) h = G.sexOf(look) ? [4, 18, 4][(look.face | 0) % 3] : [5, 7, 6][(look.face | 0) % 3]; return ST[h] ? h : LIKE[h] === undefined ? 4 : LIKE[h]; };
  function* make(id, sex, q, S, M, face, ctx) {
    H.over = ctx.over; const D0 = ST[id], b = new H.Buf(); H.seed(id * 7919 + sex * 31 + 5);
    ctx.px = D0.px; if (D0.make) yield D0.make(b, S, sex, q, ctx, M); else if (D0.buzz) { const line = D0.line || (sex ? { rec: 1.5 } : null), fl = F.whorl({ sw: 35 }); yield H.cap(b, S, sex, { uv: 'stip', h: 1.2, h0: 0.0008, soft: 12, line: line, skin: 0.3, tint: 1.05, occ: 1, sp: 0.18, flow: fl, nj: q ? 32 : 40, ni: q ? 6 : 12 }, q, ctx); yield H.cap(b, S, sex, { uv: 'stip', h: 2.3, h0: 0.0013, soft: 14, line: line, tint: 1, occ: 1, sp: 0.25, flow: fl, mask: () => 0.8, nj: q ? 32 : 40, ni: q ? 6 : 12 }, q, ctx); if (!q) yield H.cap(b, S, sex, { uv: 'stip', h: 3.6, h0: 0.002, soft: 16, line: line, tint: 1.15, occ: 1, sp: 0.3, flow: fl, mask: () => 0.68, nj: 40, ni: 12 }, q, ctx); }
    else if (D0.ropes) { yield H.cap(b, S, sex, { uv: 'scalp', h: [5, 4, 4, 5, 3], h0: 0.001, tint: 0.5, occ: 0.4, sp: 0.1, line: D0.line }, q, ctx); yield ropes(b, S, sex, D0.ropes, q, ctx); }
    else if (D0.puff) yield puff(b, S, sex, D0.puff, q, ctx);
    else if (D0.rows) { yield H.cap(b, S, sex, { uv: 'stip', h: 1.4, h0: 0.001, line: D0.line, skin: 0.42, tint: 1, occ: 0.85, sp: 0.1, nj: q ? 32 : 40, ni: q ? 6 : 12, soft: 11 }, q, ctx); yield cornrows(b, S, sex, q, ctx, D0.rows); }
    else {
      const E = Object.assign({}, D0); if (D0.lenf) E.len = 0.1; const c = Object.assign({ flow: D0.flow, line: D0.line }, D0.cap);
      if (D0.fade) { const f0 = D0.fade, ln = D0.line, fl = F.whorl({ sw: 20 }); yield H.cap(b, S, sex, { uv: 'stip', h: 1.2, h0: 0.0008, soft: 11, line: ln, skin: (a, e) => mix(q ? 0.5 : 0.72, 0.3, sm(-30, 26, e)), tint: 1, occ: 0.95, sp: 0.15, flow: fl }, q, ctx); if (!q) yield H.cap(b, S, sex, { uv: 'stip', h: [3, 3, 2.2, 2.4, 1.2], h0: 0.0012, line: ln, tint: 1.05, occ: 1, sp: 0.25, flow: fl, mask: (a, e) => mix(0.68, 0.9, sm(-20, 28, e)) }, q, ctx); yield H.cap(b, S, sex, Object.assign({}, c, { line: { up: 0, rec: 2 }, mask: (a, e) => sm(f0 - 9, f0 - 1, e - 6 * sm(60, 120, Math.abs(a))) }), q, ctx); }
      else { const T = D0.taper || [0, 0], fl = F.whorl({ sw: 20 }), ln = Object.assign({}, D0.line); ln.up = (ln.up || 0) - 2.5; const th = D0.thin ? (a, e) => sm(45, 20, e - 12 * sm(90, 160, Math.abs(a))) : () => 1; yield H.cap(b, S, sex, { mask: th, uv: 'stip', h: 1.1, h0: 0.0008, line: ln, skin: (a) => (q ? 0.03 : 0.42) * sm(50, 85, Math.abs(a)), tint: 0.95, occ: 0.9, sp: 0.12, flow: fl, el0: 48, ni: 6, soft: 11 }, q, ctx);
        if (D0.taper) { if (!q) yield H.cap(b, S, sex, { uv: 'stip', h: [2, 2, 2.4, 2.6, 1.6], h0: 0.0014, line: D0.line, tint: 1.05, occ: 1, sp: 0.25, flow: fl, mask: (a, e) => 0.84 * th(a, e), el0: 44, ni: 6 }, q, ctx); E.line = Object.assign({}, D0.line, { side: ((D0.line || 0).side || 0) + T[0], nape: ((D0.line || 0).nape || 0) + T[1] }); c.line = E.line; } c.soft = 5; yield H.cap(b, S, sex, c, q, ctx); }
      yield; yield H.cards(b, S, sex, E, q, ctx); yield; if (D0.also) for (const E2 of D0.also) yield H.cards(b, S, sex, E2, q, ctx); if (D0.more) yield D0.more(b, S, sex, q, ctx);
    }
    yield; (H.brows || brows)(b, S, sex, M, FB[face] === undefined ? (sex ? 0 : 2) : FB[face], sex ? 1 : 0.95, q); if (beardOf(face) !== undefined && sex && !ctx.nobeard) (H.beard || beard)(b, S, sex, M, beardOf(face), q);
    if (ctx.grow) { yield; ctx.grow(b, q); } yield; return H.pack(b);
  }
  /* 어깨 아래로 내려오는 머리는 모자 달린 옷과 목도리 위로 넘긴다 */
  const UP = { 4: 1, 11: 1, 17: 1, 18: 1, 19: 1, 20: 1, 21: 1, 22: 1, 23: 1, 24: 1, 26: 1, 27: 1, 28: 1, 29: 1, 33: 1, 34: 1 }, HOODED = { 0: 1, 11: 1, 17: 1, 18: 1, 24: 1 }, over = (look, id) => (UP[id] ? '' : HOODED[look.outfit] ? 'hood' : look.acc === 26 ? 'scarf' : '');
  const ctxOf = (look, S, sex, face, q) => (H.hatCtx ? H.hatCtx(look, S, sex, face, q) : {}), hatKey = (look) => (H.hatOf ? H.hatOf(look) : '');
  /* G.PFH.hair(look, q, face): face = { surf, key, marks } (없으면 표준 머리뼈). 반환 { parts: [하나], ms } */
  H.hair = (look, q, face) => G.PP.run(H.hairS(look, q, face)); H.hairS = function* (look, q, face) {
    const sex = G.sexOf(look), id = H.styleOf(look), f = Math.abs(look.face | 0) % 28, S = (face && face.surf) || H.skull(sex), M = Object.assign({}, MARK, face && face.marks), key = [id, sex, q ? 1 : 0, (face && face.key) || 'sk', FB[f] || 0, beardOf(f) === undefined || !sex ? '' : beardOf(f), f in FB ? 1 : 0, hatKey(look), over(look, id)].join('|');
    let A = cache.get(key); if (!A) { A = yield* H.hold(make(id, sex, q ? 1 : 0, S, M, f, Object.assign(ctxOf(look, S, sex, face, q ? 1 : 0), { over: H.OVER[over(look, id)] || null }))); H.over = null; cache.set(key, A); if (cache.size > (G.isQuest ? 72 : 150)) cache.delete(cache.keys().next().value); } const K = H.colors(look), gr = K.lum > 0.2 ? 0.85 : 1; K.pal = [K.brow, K.hat, [0.012, 0.011, 0.011], K.brow.map((v, i) => mix(v, K.base[i], K.lum > 0.2 ? 0.8 : 0.5) * gr), [0.6, 0.57, 0.52]].concat(H.hatPal ? H.hatPal(look) : []);
    return { parts: [{ geo: H.dress(A, K), mat: H.hairMat(), depth: H.hairDepth(), order: 1 }], style: id };
  };
  /* ───── 흔들림 ───── 머리의 빠르기가 바뀌면 자락이 뒤처졌다가 돌아온다(용수철 하나). 값은 뼈 38번의 빈 칸에 적는다 */
  const V3 = THREE.Vector3, v = new V3(), m4 = new THREE.Matrix4(), I = B.x[2] * 16;
  H.sway = function (p, dt) {
    const r = p.rig; if (!r || !(dt > 0)) return; const s = p.hs || (p.hs = { x: new V3(), v: new V3(), o: new V3(), pv: new V3(), n: 0, t: Math.random() * 9 }), M = r.boneMatrices, h = B.hed * 16; m4.fromArray(M, h); v.set(0, C[1], C[2]).applyMatrix4(m4); if (p.root) { p.root.updateMatrixWorld(); v.applyMatrix4(p.root.matrixWorld); }
    dt = Math.min(dt, 0.05); if (!s.n++) { s.o.copy(v); return; } const vx = (v.x - s.o.x) / dt, vy = (v.y - s.o.y) / dt, vz = (v.z - s.o.z) / dt, big = Math.abs(vx) + Math.abs(vz) + Math.abs(vy) > 30; s.o.copy(v); if (big) { s.pv.set(0, 0, 0); return; }
    const ax = (vx - s.pv.x) / dt, ay = (vy - s.pv.y) / dt, az = (vz - s.pv.z) / dt; s.pv.set(vx, vy, vz); s.t += dt; const K = 70, c = 7.5, L = (a) => cl(a, -28, 28);
    s.v.x += (-K * s.x.x - c * s.v.x - L(ax) * 0.45 - vx * 0.95 + Math.sin(s.t * 1.7) * 0.05) * dt; s.v.y += (-K * s.x.y - c * s.v.y - L(ay) * 0.25) * dt; s.v.z += (-K * s.x.z - c * s.v.z - L(az) * 0.45 - vz * 0.95 + Math.sin(s.t * 1.1) * 0.05) * dt; s.x.addScaledVector(s.v, dt); const l = s.x.length(); if (l > 0.14) s.x.multiplyScalar(0.14 / l);
    /* 세계 → 머리 틀(회전만 거꾸로) */ let e = m4.elements; if (p.root) { m4.premultiply(p.root.matrixWorld); e = m4.elements; } const k = 1 / (e[0] * e[0] + e[1] * e[1] + e[2] * e[2]); M[I + 2] = (e[0] * s.x.x + e[1] * s.x.y + e[2] * s.x.z) * k; M[I + 6] = (e[4] * s.x.x + e[5] * s.x.y + e[6] * s.x.z) * k; M[I + 4] = (e[8] * s.x.x + e[9] * s.x.y + e[10] * s.x.z) * k; M[I + 3] = 1; r.dirty = true;
  };
  H.helm = (p, lv) => { if (p && p.rig) { p.rig.boneMatrices[I + 1] = lv > 0 ? 1 : 0; p.rig.dirty = true; } };

  /* ───── 얼굴 + 머리카락 ───── G.PF.face(또는 G.PFH.face)(look, q, o) → { parts, surf, key, marks, face, life, dispose }가 있으면 그것을, 없으면 대역을 쓴다 */
  const own = !G.PP.head; H.headOf = function (look, q, o) {
    const f = (H.face || (G.PF && G.PF.face) || H.face0)(look, q, o), h = H.hair(look, q, f);
    return { parts: f.parts.concat(h.parts), face: f.face, helm: H.helm, life(p, dt) { if (f.life) f.life(p, dt); H.sway(p, dt); }, dispose() { for (const s of h.parts) s.geo.dispose(); if (f.dispose) f.dispose(); } };
  };
  /* 다른 사람이 지은 얼굴에 머리카락 씌우기: base(look, q, o) → { parts, face, life, helm, dispose }. o2: { keep(parts) 남길 조각(기본: 첫 조각 = 살), marks(look) 눈썹·입·코의 자리 } */
  let wn = 0; const WK = new WeakMap(); H.wear = (base, o2) => { const wS = function* (look, q, o) {
    const f = yield* (base.steps || function* (a, b, c) { return base(a, b, c); })(look, q, Object.assign({}, o, { hair: false })); let ok = false; try { yield; const keep = o2 && o2.keep ? o2.keep(f.parts) : f.parts.slice(0, 1), g = keep[0].geo; if (!WK.has(g)) WK.set(g, 'w' + wn++); const key = WK.get(g);
    const S0 = yield* H.fieldS(g, G.sexOf(look), key); yield; const mk0 = H.marksOf ? H.marksOf(look, S0) : null; yield; const h = yield* H.hairS(look, q, { surf: S0, key: key, geo: g, marks: Object.assign({}, mk0, o2 && o2.marks ? o2.marks(look) : f.marks) });
    ok = true; for (const s of f.parts) if (keep.indexOf(s) < 0) s.geo.dispose(); return { parts: keep.concat(h.parts), face: f.face, helm(p, lv) { if (f.helm) f.helm(p, lv); H.helm(p, lv); }, life(p, dt) { if (f.life) f.life(p, dt); H.sway(p, dt); }, dispose() { for (const s of h.parts) s.geo.dispose(); if (f.dispose) f.dispose(); } };
    } finally { if (!ok && f.dispose) f.dispose(); } /* 짓다 만 머리: 얼굴 그림을 쥐고 있지 않게 */
  }; return Object.assign((look, q, o) => G.PP.run(wS(look, q, o)), { steps: wS }); };
  H.wear1 = 1; if (own) G.PP.head = H.headOf; else G.PP.head = H.wear(G.PP.head);
})();
