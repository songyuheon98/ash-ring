/* 잿빛 고리 · ppgear — 장비: 방탄 조끼·방탄모·배낭(1~3단계)을 재단한다. G.PP.gear(look, q, { vest, helm, pack }) → { parts: [하나], dispose }
   한 사람의 장비는 모두 한 덩어리(그리기 한 번)다. 조끼와 끈은 윗옷의 부피(PP.wearing(look).V)를 재서 그 위에 얹고 옷과 같은 뼈 무게로 움직인다. 방탄모는 머리뼈, 배낭은 배낭 뼈에 통째로 붙는다.
   단계는 색이 아니라 모양과 흰 줄 1~3개로 알아본다. 1 가벼운 앞뒤판 / 2 허리띠를 두른 판 조끼 + 탄창 주머니 셋 / 3 목 보호대·어깨 덮개·아랫배판까지 두른 두꺼운 조끼
   q: 0 가까이, 1 중간·헤드셋, 2 먼 모습(ppfar가 쓴다) */
(function () {
  'use strict';
  const G = window.G, PP = G.PP, K = PP.kit, C_ = PP.cut, RG = G.RIG, B = RG.B, H0 = K.H0, st = K.st, mix = K.mix, cl = K.cl, D = Math.PI / 180, TAU = Math.PI * 2;
  const E = (PP.eq = {}), noise = PP.noise;

  /* ───── 무늬 그림 ───── 두 장을 나눠 쓴다. m 칸(색 섞기)은 둘째 색 칸 */
  PP.layer('gHelm', 0.72, 0.3, (L) => {                         // 방탄모 겉: u 둘레, v 0 꼭대기 → 1 테. 긁힌 자국과 나사
    let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) { const u = R(), v = 0.25 + 0.72 * R(), a = R() * 6.3, l = 0.004 + 0.018 * R() * R(); L.line([[u, v], [u + (Math.cos(a) * l) / 0.72, v + (Math.sin(a) * l) / 0.3]], { w: 0.0007 + 0.0008 * R(), h: -0.0003, m: 0.25 + 0.5 * R() }); }
    L.each((u, v, i) => { const n = noise(u * 60, v * 26), e = st(0.9, 1, v); L.m[i] = Math.max(L.m[i], 0.55 * st(0.62, 0.9, n * (0.55 + 0.6 * e))); L.h[i] += 0.0003 * noise(u * 200, v * 90); });
  }, [1, 0.5]);
  PP.layer('gPack', 0.9, 0.42, (L) => {                         // 가방 천: 접힌 결과 솔기. u 둘레(0.25 바깥면), v 0 위 → 1 아래
    L.folds('hoodie', 0.3, { v0: 0, v1: 1 }).folds('cargo', 0.28, { du: 0.3 }); for (const u of [0.12, 0.38, 0.62, 0.88]) { L.line([[u, 0], [u, 1]], { w: 0.004, h: 0.0016 }); L.stitch([[u + 0.007, 0], [u + 0.007, 1]], { m: 0.35 }); L.stitch([[u - 0.007, 0], [u - 0.007, 1]], { m: 0.35 }); } for (const v of [0.05, 0.95]) L.line([[0, v], [1, v]], { w: 0.004, h: 0.0014 });
  }, [1, 0.5]);
  PP.layer('gWeb', 0.26, 0.3, (L) => {                          // 몰리 띠: 2.5 cm 띠를 3.8 cm마다, 3.8 cm마다 세로로 박음
    const n = 7, p = 1 / n; L.each((u, v, i) => { const f = ((v * n) % 1), on = st(0.16, 0.2, f) * st(0.84, 0.8, f); L.h[i] += 0.0022 * on; L.m[i] = 0.75 * on; }); for (let k = 0; k < n; k++) for (let j = 0; j <= 6; j++) { const u = 0.04 + (j / 6) * 0.92; L.line([[u, (k + 0.2) * p], [u, (k + 0.8) * p]], { w: 0.0022, h: -0.0022 }); }
    for (const u of [0.012, 0.988]) L.line([[u, 0], [u, 1]], { w: 0.005, h: 0.002, m: 0.9 });
  }, [0.5, 0.5]);
  PP.layer('gPlate', 0.3, 0.36, (L) => {                        // 판을 넣은 천: 가장자리 바이어스와 두 줄 박음, 옅은 구김
    L.folds('jacket', 0.45, { v0: -0.2, v1: 1.1 }); const b = [[0.02, 0.02], [0.98, 0.02], [0.98, 0.98], [0.02, 0.98], [0.02, 0.02]]; L.line(b, { w: 0.007, h: 0.0024, m: 0.85, flat: 1 }); for (const e of [0.055, 0.075]) L.stitch([[e, e], [1 - e, e], [1 - e, 1 - e], [e, 1 - e], [e, e]], { m: 0.3 });
  }, [0.5, 0.5]);
  PP.layer('gStrap', 0.045, 0.3, (L) => { L.line([[0.08, 0], [0.08, 1]], { w: 0.003, h: 0.0014 }); L.line([[0.92, 0], [0.92, 1]], { w: 0.003, h: 0.0014 }); for (const u of [0.2, 0.8]) L.stitch([[u, 0], [u, 1]], { m: 0.4 }); L.each((u, v, i) => { L.h[i] += 0.0002 * Math.sin(v * 420); }); }, 0.25);
  PP.layer('gPouch', 0.085, 0.13, (L) => {                      // 탄창 주머니: 테두리 바이어스, 가운데 띠와 당김 고리
    L.rect(0.03, 0.02, 0.97, 0.98, { lift: 0.0006 }); L.each((u, v, i) => { const s = st(0.36, 0.39, u) * st(0.64, 0.61, u); if (s > 0) { L.h[i] += 0.002 * s; L.m[i] = 0.8 * s; } }); for (const v of [0.12, 0.2, 0.8]) L.line([[0.37, v], [0.63, v]], { w: 0.0018, h: -0.0016 });
  }, 0.25);
  PP.layer('gPad', 0.12, 0.12, (L) => { L.each((u, v, i) => { L.h[i] += 0.003 * Math.sqrt(Math.abs(Math.sin(u * 9.42) * Math.sin(v * 9.42))); }); for (const e of [1 / 3, 2 / 3]) { L.stitch([[e, 0], [e, 1]]); L.stitch([[0, e], [1, e]]); } }, 0.25);
  PP.layer('gHard', 0.08, 0.08, (L) => { L.line([[0.06, 0.06], [0.94, 0.06], [0.94, 0.94], [0.06, 0.94], [0.06, 0.06]], { w: 0.003, h: 0.0012, m: 0.45 }); for (const p of [[0.18, 0.18], [0.82, 0.82], [0.82, 0.18], [0.18, 0.82]]) L.button(p[0], p[1], 0.0035, 0.3); }, 0.25);

  /* ───── 도구 ───── */
  /* 격자 한 장. p(i, j) → 자리. o.weight가 있으면 그 뼈에 통째로 */
  function sheet(m, R, C, p, o) { const wrap = o.wrap, id = []; for (let i = 0; i <= R; i++) { const r = []; for (let j = 0; j < (wrap ? C : C + 1); j++) { const q = p(i, j), z = j ? r[j - 1] * 3 : -1; r.push(j && Math.abs(m.P[z] - q[0]) + Math.abs(m.P[z + 1] - q[1]) + Math.abs(m.P[z + 2] - q[2]) < 1e-6 ? r[j - 1] : m.cp(q[0], q[1], q[2], o.kind || 0, o.side)); } id.push(r); }
    if (o.out) { const P = m.P; let s = 0; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const a = id[i][j] * 3, b = id[i][wrap ? (j + 1) % C : j + 1] * 3, c = id[i + 1][j] * 3, d = id[i + 1][wrap ? (j + 1) % C : j + 1] * 3, u = [P[d] - P[a], P[d + 1] - P[a + 1], P[d + 2] - P[a + 2]], v = [P[c] - P[b], P[c + 1] - P[b + 1], P[c + 2] - P[b + 2]], n = o.out([(P[a] + P[d]) / 2, (P[a + 1] + P[d + 1]) / 2 - H0, (P[a + 2] + P[d + 2]) / 2], i, j); s += (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; } o.flip = s < 0; }      // 앞면이 바깥을 보게 스스로 고른다
    m.patch(Object.assign({ R: R, C: C, id: (i, j) => id[i][wrap ? j % C : j], uv: (i, j) => [j / C, i / R], lay: 'flat', k: 0, met: [0.2, 0.2] }, o)); return id; }
  const bone = (b) => (i, j, oi, ow) => { oi[0] = b; ow[0] = 1; oi[1] = oi[2] = oi[3] = 0; ow[1] = ow[2] = ow[3] = 0; };
  const hed = { kind: 5, weight: bone(B.hed) }, pk = { kind: 5, weight: bone(B.pk) }, hard = { a: 2, b: 5, wv: 'rubber', rough: 0.5, lay: 'gHard' };
  /* 칸 나누기: 벽(-1) · 가장자리 · 둥근 모서리 · 안쪽. → [[자리 0..1, 높이 몫]…] */
  const cuts = (n, e, q) => { const o = [[0, -1], [0, q ? 0.9 : 0.72]]; if (!q) o.push([e, 1]); for (let i = 1; i < n; i++) o.push([q ? i / n : e + ((1 - 2 * e) * i) / n, 1]); if (!q) o.push([1 - e, 1]); o.push([1, q ? 0.9 : 0.72], [1, -1]); return o; };

  /* 조끼가 얹히는 몸통: 윗옷의 부피에서 가슴·등에서 아래로 곧게 떨어지는 겉면. r(a, y) 반지름, sd 끈이 지나는 길(몸통 + 어깨 위, 소매는 빼고) */
  const TOR = {}; function torso(w) {
    const key = w.top + '|' + w.sex; if (TOR[key]) return TOR[key]; const V = w.V, N = 48, M = 26, y0 = -0.1, y1 = 0.46, T = new Float32Array(N * (M + 1)); for (let j = 0; j < N; j++) { const a = (j / N) * TAU, s = Math.sin(a), c = Math.cos(a); let u = 0; for (let i = M; i >= 0; i--) { const y = y0 + ((y1 - y0) * i) / M, r = K.trunkR(V, y, s, c); u = i > 23 || y < 0.02 ? r : Math.max(r, u - 0.12 * ((y1 - y0) / M)); T[i * N + j] = u; } }
    /* 부피보다 바깥으로 나온 옷(누비 조끼의 솜, 큰 주머니)은 다 지은 그물에서 재어 그만큼 겉면을 민다 */
    { const b = PP.tpl('t', w.top, w.sex, 1), X = new Float32Array(N * (M + 1)); for (let i = 0; i < b.n; i++) { if (b.kind[i] !== 0) continue; const x = b.pos[i * 3], y = b.pos[i * 3 + 1] - H0, z = b.pos[i * 3 + 2]; if (y < 0 || y > 0.42 || Math.abs(x) > V.SHX * (y > 0.3 ? 0.8 : 1.15)) continue; const l = Math.hypot(x, z), j = Math.round((Math.atan2(x, z) / TAU) * N + N) % N, k = Math.round(((y - y0) / (y1 - y0)) * M), e = cl(l - T[k * N + j] - 0.007, 0, 0.045); if (e > 0) for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { const o = cl(k + q, 0, M) * N + ((j + r + N) % N); X[o] = Math.max(X[o], e); } }
      for (let i = 0; i <= M; i++) for (let j = 0; j < N; j++) { let s = 0; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) s += X[cl(i + q, 0, M) * N + ((j + r + N) % N)]; T[i * N + j] += s / 9; } }
    const r = (a, y) => { const x = ((((a / TAU) % 1) + 1) % 1) * N, v = cl(((y - y0) / (y1 - y0)) * M, 0, M - 0.001), i = v | 0, j = x | 0, p = x - j, q = v - i, k = (j + 1) % N; return (T[i * N + j] * (1 - p) + T[i * N + k] * p) * (1 - q) + (T[(i + 1) * N + j] * (1 - p) + T[(i + 1) * N + k] * p) * q; };
    const sd = (x, y, z) => { const l = Math.hypot(x, z), t = (l - r(Math.atan2(x, z), Math.min(y, 0.46))) * 0.95 + Math.max(0, y - 0.46) * 0.8, k = st(0.36, 0.45, y); return k > 0 ? mix(t, V.top(x, y, z), k) : t; };
    return (TOR[key] = { r: r, sd: sd, V: V, sex: w.sex });
  }
  /* 몸통에 얹는 판·주머니. o.f(u, v) → [각, 높이](u 0..1 그 사람의 오른쪽 → 왼쪽, v 0 위 → 1 아래), o.b 밑면이 몸통에서 떨어진 만큼, o.t 두께(수나 함수) */
  function slab(S, o) {
    const m = S.m, q = S.q, us = cuts(o.C[q], o.e || 0.06, q), vs = cuts(o.R[q], o.ev || o.e || 0.06, o.lo ? Math.max(1, q) : q), t = typeof o.t === 'function' ? o.t : () => o.t, b = typeof o.b === 'function' ? o.b : () => o.b || 0;
    return sheet(m, vs.length - 1, us.length - 1, (i, j) => { const u = us[j], v = vs[i], h = Math.min(u[1], v[1]), p = o.f(u[0], v[0]), l = b(u[0], v[0]) + (h < 0 ? -0.004 : t(u[0], v[0]) * h), r = S.T.r(p[0], p[1]) + l; return [Math.sin(p[0]) * r, p[1] + H0, Math.cos(p[0]) * r]; },
      { uv: (i, j) => [us[j][0], vs[i][0]], lay: o.lay || 'gPlate', met: o.met || [0.25, 0.3], a: o.a || 0, b: o.c === undefined ? 1 : o.c, wv: o.wv || 'nylon', rough: o.rough || 0.86, out: radial, ao: (i, j) => (us[j][1] < 0 || vs[i][1] < 0 ? 0.42 : o.ao || 1), tint: (i, j) => 0.35 * (noise(i * 0.7 + 3, j * 0.6 + (o.b0 || 0)) - 0.5) + (Math.min(us[j][1], vs[i][1]) < 1 ? 0.16 : 0) - 0.12 * vs[i][0], kind: 0 });
  }
  /* 흰 줄(단계 표시): n개. 겉면에 얇게 붙는다 */
  function bars(S, n, o) { for (let k = 0; k < n; k++) { const y = o.y - k * 0.0175; sheet(S.m, 1, S.q ? 1 : 3, (i, j) => { const a = o.a + (j / (S.q ? 1 : 3) - 0.5) * o.w, r = S.T.r(a, y) + o.b; return [Math.sin(a) * r, y - i * 0.0095 + H0, Math.cos(a) * r]; }, { a: 6, b: 6, wv: 'twill', rough: 0.8, out: radial }); } }
  /* 점들을 부드럽게 잇는 길 */
  function way(P, n) { const o = [], N = P.length - 1; for (let k = 0; k <= n; k++) { const x = (k / n) * N, i = Math.min(N - 1, x | 0), t = x - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(N, i + 2)]; o.push([0, 1, 2].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t))); } return o; }
  /* 납작한 띠. P 가운데 줄, nr(p, i) 겉을 보는 방향, o.w 너비(수나 함수(0..1)), o.t 두께, o.sd·o.off가 있으면 그 부피 위 off에 붙인다 */
  function ribbon(m, P, nr, o) {
    const n = P.length - 1, sd = o.sd, W = typeof o.w === 'function' ? o.w : () => o.w, X = o.fat ? [[-1, -1], [-1, 0.6], [-0.7, 1], [0.7, 1], [1, 0.6], [1, -1]] : [[-1, -1], [-1, 1], [1, 1], [1, -1]], off = typeof o.off === 'function' ? o.off : () => o.off || 0; if (sd) for (let i = 0; i <= n; i++) { P[i][1] += H0; K.project(sd, P[i], 0, off(i / n), 8); P[i][1] -= H0; }
    const pts = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u = nr(p, i / n); let s = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; const l = Math.hypot(...s) || 1; s = s.map((v) => v / l); return X.map((x) => { const w = (x[0] * W(i / n)) / 2, q = [p[0] + s[0] * w, p[1] + s[1] * w + H0, p[2] + s[2] * w], h = x[1] < 0 ? -0.003 : o.t * x[1]; if (sd) K.project(sd, q, 0, off(i / n) + h, 4); else for (let e = 0; e < 3; e++) q[e] += u[e] * h; return q; }); });
    return sheet(m, n, X.length - 1, (i, j) => pts[i][j], Object.assign({ uv: (i, j) => [cl((X[j][0] + 1) / 2, 0.02, 0.98), ((i / n) * (o.len || 1)) % 1.0001], lay: 'gStrap', met: [0.04, o.L || 0.4], wv: 'nylon', a: 1, b: 5, rough: 0.8, out: (p, i) => nr(p, i / n), ao: (i, j) => (X[j][1] < 0 ? 0.45 : 1), tint: (i) => 0.3 * (noise(i * 0.8, 4) - 0.5) }, o.o)); }
  const radial = (p) => { const l = Math.hypot(p[0], p[2]) || 1; return [p[0] / l, 0, p[2] / l]; };
  /* 몸통 겉면의 바깥 방향 */
  const grad = (sd) => (p) => { const e = 0.004, d = sd(p[0], p[1], p[2]), g = [sd(p[0] + e, p[1], p[2]) - d, sd(p[0], p[1] + e, p[2]) - d, sd(p[0], p[1], p[2] + e) - d], l = Math.hypot(...g) || 1; return g.map((v) => v / l); };

  /* 모서리가 둥근 자루: 네모에 가까운 고리를 쌓고 두 끝을 막는다. o: { c 가운데, W·D 반너비·반깊이, h 반높이, n 네모난 정도, C 둘레 칸, prof [[v -1..1, 너비 몫, 깊이 몫]…], ax 'y' | 'x' 쌓는 방향 } */
  function bag(m, o) {
    const C = o.C, n = 2 / (o.n || 4), F = o.prof, P = (i, j) => { if (i === 0 || i === F.length + 1) { const f = F[i ? F.length - 1 : 0]; return [0, f[0] * o.h, o.D * (f[3] || 0)]; } const f = F[i - 1], a = ((j + 0.5) / C) * TAU, c = Math.cos(a), s = Math.sin(a), b = o.bulge ? 1 + o.bulge * (noise(j * 1.3 + 7 * (o.s || 1), i * 1.1) - 0.5) : 1; return [Math.sign(c) * Math.pow(Math.abs(c), n) * o.W * f[1] * b, f[0] * o.h, Math.sign(s) * Math.pow(Math.abs(s), n) * o.D * f[2] * (s < 0 ? b : 1) + o.D * (f[3] || 0)]; };
    const R = F.length + 1, L = o.o || {}, tilt = o.tilt || 0, ct = Math.cos(tilt), sn = Math.sin(tilt);
    return sheet(m, R, C, (i, j) => { const p = P(i, j), q = o.ax === 'x' ? [p[1], p[0], p[2]] : p, y = q[1] * ct - q[2] * sn, z = q[1] * sn + q[2] * ct; return [o.c[0] + q[0], o.c[1] + y + H0, o.c[2] + z]; }, Object.assign({ wrap: 1, uv: (i, j) => [1 - (j + 0.5) / C, cl(1 - (i - 1) / (R - 2), 0, 1)], lay: 'gPack', met: [3.7 * (o.W + o.D), 2 * o.h], wv: 'nylon', a: 0, b: 1, rough: 0.88, out: (p) => [p[0] - o.c[0], p[1] - o.c[1], p[2] - o.c[2]], tint: (i, j) => 0.45 * (noise(i * 0.9, j * 0.7 + (o.s || 0)) - 0.5) + (i === 1 || i === R - 1 ? 0.12 : 0) }, L)); }
  /* 자루의 옆모습: 두 끝을 둥글린다. e 둥근 몫 */
  const prof = (e, n, q) => { const o = q > 1 ? [[-1, 0.86, 0.8], [1, 0.86, 0.8]] : q ? [[-1, 0.8, 0.7], [-1 + e, 1, 1], [1 - e, 1, 1], [1, 0.8, 0.7]] : [[-1, 0.74, 0.62], [-1 + e * 0.35, 0.93, 0.9], [-1 + e, 1, 1]]; if (q) return o; for (let i = 1; i < n; i++) o.push([mix(-1 + e, 1 - e, i / n), 1, 1]); return o.concat([[1 - e, 1, 1], [1 - e * 0.35, 0.93, 0.9], [1, 0.74, 0.62]]); };

  /* ───── 조끼 ───── */
  const VT = [0, 0.016, 0.026, 0.034], VS = [0, 0.010, 0.018, 0.024];     // 판 두께, 어깨끈 두께
  function vest(S, lv) {
    const T = S.T, q = S.q, m = S.m, t = VT[lv], b0 = [0, 0.008, 0.016, 0.02][lv], fy = [[0.40, 0.16], [0.41, 0.085], [0.415, 0.06]][lv - 1], by = [[0.415, 0.17], [0.42, 0.085], [0.425, 0.06]][lv - 1], hw = [44, 50, 54][lv - 1] * D, tw = [30, 33, 36][lv - 1] * D;
    /* 앞판과 뒤판: 위로 갈수록 좁아지고(팔이 드나들게) 아래 모서리는 둥글다 */
    const face = (Y, back) => (u, v) => { const y = mix(Y[0], Y[1], v), k = st(0.27, Y[0] - 0.01, y), w = mix(hw, tw, k) * (1 - 0.12 * st(0.82, 1, v)), a = (u * 2 - 1) * w; return [back ? Math.PI - a : -a, y - (back ? 0 : 0.014 * Math.cos(a * 1.9) * st(0.2, 0, v))]; };
    const pl = { R: [6, 4, 2], C: [6, 4, 2], e: 0.05, b: b0, t: (u, v) => t * (0.9 + 0.1 * Math.sin(v * Math.PI)) };
    slab(S, Object.assign({}, pl, { f: face(fy, 0), lay: lv > 1 ? 'gWeb' : 'gPlate' })); slab(S, Object.assign({}, pl, { f: face(by, 1), lay: lv > 1 ? 'gWeb' : 'gPlate', b0: 5 }));
    /* 옆: 1단계는 띠 두 줄, 2·3단계는 허리를 두르는 넓은 띠 */
    if (lv === 1) { if (q < 2) for (const s of [-1, 1]) for (const y of [0.2, 0.265]) slab(S, { R: [1, 1, 1], C: [4, 3, 2], e: 0.04, ev: 0.12, b: 0.003, t: 0.005, f: (u, v) => [s * mix(38, 142, s > 0 ? 1 - u : u) * D * 1, y - 0.028 * v], lay: 'gStrap', uv: 1, a: 1, c: 5, met: [0.1, 0.04] }); }
    else { const y0 = lv > 2 ? 0.052 : 0.085, y1 = lv > 2 ? 0.262 : 0.215, tb = lv > 2 ? 0.026 : 0.015; for (const s of [-1, 1]) slab(S, { R: [3, 2, 1], C: [6, 4, 2], e: 0.03, ev: 0.06, b: 0.006, t: tb, f: (u, v) => { const x = s > 0 ? 1 - u : u, a = mix(36, 144, x); return [s * a * D, mix(y1 + 0.012 * Math.sin(x * Math.PI), y0, v)]; }, lay: 'gWeb', b0: 9 }); }
    /* 어깨끈: 앞판 위에서 어깨를 넘어 뒤판 위로 */
    const sx = S.sex ? 0.112 : 0.101, sw = [0, 0.046, 0.062, 0.072][lv];
    for (const s of [-1, 1]) { const a0 = tw * 0.8, r0 = T.r(a0, fy[0] - 0.03), r1 = T.r(Math.PI - a0, by[0] - 0.03), P = way([[s * Math.sin(a0) * r0, fy[0] - 0.045, Math.cos(a0) * r0], [s * (sx - 0.006), 0.445, 0.075], [s * sx, 0.5, 0.012], [s * sx, 0.5, -0.05], [s * (sx - 0.006), 0.455, -0.1], [s * Math.sin(a0) * r1, by[0] - 0.045, -Math.cos(a0) * r1]], [12, 7, 4][q]);
      ribbon(m, P, grad(T.sd), { sd: T.sd, off: (k) => 0.004 + (b0 + t - 0.004) * Math.max(st(0.2, 0.02, k), st(0.8, 0.98, k)), w: sw, t: VS[lv], fat: q < 1, flip: false, o: { a: lv > 1 ? 0 : 1, lay: lv > 1 ? 'gPad' : 'gStrap', uv: (i, j) => [j / (q < 1 ? 5 : 3), (i % 2) * 0.98 + 0.01] } });
      if (!q) slab(S, { R: [1, 1, 1], C: [1, 1, 1], e: 0.1, b: b0 + t + VS[lv] * 0.7, t: 0.006, f: (u, v) => [s * (a0 + (s > 0 ? 0.5 - u : u - 0.5) * 0.3) , fy[0] - 0.034 - 0.024 * v], lay: 'gHard', a: 2, c: 5, wv: 'rubber', rough: 0.45 }); }      // 끈을 조이는 버클
    const top = b0 + t;
    /* 주머니: 각(도) a, 위 y, 너비(도) w, 높이 h, 두께 d */
    const pouch = (a, y, w, h, d, flap, base) => { const bb = base === undefined ? top - 0.004 : base; slab(S, { lo: 1, R: [1, 1, 1], C: [1, 1, 1], e: 0.12, ev: 0.09, b: bb, t: (u, v) => d * (0.86 + 0.14 * st(0, 0.5, v)), f: (u, v) => [(a - (u - 0.5) * w * (1 - 0.06 * v)) * D, y - h * v], lay: 'gPouch', met: [0.085, 0.13], b0: a }); if (flap && (q < 1 || (q < 2 && Math.abs(a) < 50))) slab(S, { lo: 1, R: [1, 1, 1], C: [1, 1, 1], e: 0.07, ev: 0.12, b: bb + 0.004, t: d + 0.0035, f: (u, v) => [(a - (u - 0.5) * (w + 1.6)) * D, y + 0.006 - h * flap * v], lay: 'gPouch', met: [0.085, 0.05], b0: a + 3 }); };
    if (lv === 1) { pouch(-13, 0.262, 25, 0.075, 0.014, 0.5); pouch(17, 0.262, 20, 0.09, 0.02, 0.38); }
    if (lv === 2) { for (const a of [-31, 0, 31]) pouch(a, 0.222, 27, 0.125, 0.03, 0.34); pouch(90, 0.205, 32, 0.11, 0.03, 0.4, 0.019); pouch(-88, 0.2, 24, 0.1, 0.022, 0, 0.019); if (q < 2) pouch(180, 0.24, 44, 0.12, 0.018, 0.3); }
    if (lv === 3) {
      for (const a of [-34, -11.5, 11.5, 34]) pouch(a, 0.212, 21, 0.13, 0.042, 0.3); for (const s of [-1, 1]) pouch(s * 84, 0.232, 38, 0.15, 0.036, 0.34, 0.03); if (q < 2) pouch(180, 0.27, 56, 0.16, 0.03, 0.26); pouch(-18, 0.322, 24, 0.065, 0.016, 0.4);
      /* 무전기와 안테나(왼쪽 가슴) */ if (q < 2) { slab(S, { R: [1, 1, 1], C: [1, 1, 1], e: 0.12, b: top, t: 0.03, f: (u, v) => [(35 - (u - 0.5) * 13) * D, 0.345 - 0.1 * v], lay: 'gHard', a: 2, c: 5, wv: 'rubber', rough: 0.5 }); if (!q) { const a = 37 * D, r = T.r(a, 0.34) + top + 0.018; C_.cord(m, [[Math.sin(a) * r, H0 + 0.34, Math.cos(a) * r], [Math.sin(a) * r * 1.01, H0 + 0.41, Math.cos(a) * r * 0.97], [Math.sin(a) * r * 1.05, H0 + 0.49, Math.cos(a) * r * 0.86]], (k) => 0.0042 - 0.0018 * k, { a: 2, wv: 'rubber', rough: 0.5 }); } }
      /* 아랫배판 */ slab(S, { R: [2, 1, 1], C: [4, 2, 1], e: 0.05, b: 0.012, t: 0.02, f: (u, v) => [-(u * 2 - 1) * (31 - 9 * v) * D, mix(0.075, -0.075, v)], lay: 'gPlate', b0: 11 });
      /* 목 보호대: 앞이 트인 깃 */ const C = [16, 10, 6][q], X = q ? [[0.034, 0.012, 0], [0.05, 0.05, 0], [0.034, 0.058, 1], [0.03, 0.02, 1]] : [[0.036, -0.006, 0], [0.052, 0.02, 0], [0.053, 0.052, 0], [0.046, 0.064, 0], [0.037, 0.06, 1], [0.03, 0.012, 1]];
      sheet(m, X.length - 1, C, (i, j) => { const a = mix(58, 302, j / C) * D, x = X[i], e = Math.min(1, Math.min(j, C - j) / (C * 0.14)), p = C_.neckAt(S.sex, a, x[0] + 0.012 * (1 - e), 0, 0.012 + x[1] * mix(0.45, 1, e)); return [p[0], p[1], p[2]]; }, { uv: (i, j) => [((j / C) * 3) % 1.0001, i / (X.length - 1)], lay: 'gPad', a: (i) => (X[i][2] ? 3 : 0), b: 1, wv: 'nylon', rough: 0.88, kind: 0, flip: true, ao: (i) => (X[i][2] ? 0.55 : 1) });
      /* 어깨 덮개: 소매를 따라 움직인다 */ const V = T.V, RR = [3, 2, 1][q], CC = [5, 3, 2][q], us = cuts(CC, 0.08, q), vs = cuts(RR, 0.1, q), O = [0, 0, 0];
      for (let sd = 0; sd < 2; sd++) { const s = sd ? 1 : -1; sheet(m, vs.length - 1, us.length - 1, (i, j) => { const u = us[j], v = vs[i], h = Math.min(u[1], v[1]), f = mix(-74, 74, u[0]) * (1 - 0.22 * v[0]) * D, sA = mix(0.012, 0.15, v[0]) - 0.012 * Math.cos(f), c = Math.cos(f), z = Math.sin(f), r = K.armR(V, sA, c, z); K.armPoint(V, sA, c * r, z * r, O); const P = [O[0], O[1] + H0, O[2]]; K.project(V.top, P, 0, h < 0 ? 0.004 : 0.008 + 0.019 * h, 4); return [P[0] * s, P[1], P[2]]; },
        { uv: (i, j) => [us[j][0], vs[i][0]], lay: 'gPlate', met: [0.2, 0.16], a: 0, b: 1, wv: 'nylon', rough: 0.86, kind: 1, side: sd, out: (p) => [p[0] - s * (V.SHX - 0.01), p[1] - 0.42, p[2]], ao: (i, j) => (us[j][1] < 0 || vs[i][1] < 0 ? 0.42 : 1), tint: (i, j) => 0.3 * (noise(i + sd * 5, j * 0.7) - 0.5) + (Math.min(us[j][1], vs[i][1]) < 1 ? 0.16 : 0) }); }
    }
    /* 등 손잡이 */ if (!q && lv > 1) { const r = T.r(Math.PI, 0.415) + top; C_.cord(m, way([[-0.045, H0 + 0.405, -r + 0.004], [-0.032, H0 + 0.422, -r - 0.012], [0.032, H0 + 0.422, -r - 0.012], [0.045, H0 + 0.405, -r + 0.004]], 6), 0.0075, { a: 1, wv: 'nylon', up: [0, 0, 1], w: 0.8 }); }
    bars(S, lv, { a: lv === 3 ? 11 * D : 14 * D, y: 0.39, w: (lv === 3 ? 20 : 22) * D, b: top + 0.0025 }); bars(S, lv, { a: Math.PI, y: 0.39, w: 26 * D, b: top + 0.0025 });
  }

  /* ───── 방탄모 ───── 가운데 c, 겉 반지름 r. 앞은 눈썹 위까지만 온다(얼굴이 다 보인다) */
  const HO = (p) => [p[0], p[1] - 0.75, p[2]];
  function helm(S, lv) {
    const m = S.m, q = S.q, sk = RG.SKULL[S.sex], w = S.sex ? 1 : 0.97, cy = 0.752, cz = -0.003, rx = [0, 0.104, 0.112, 0.121][lv] * w, ry = [0, 0.122, 0.128, 0.134][lv], rz = [0, 0.121, 0.127, 0.136][lv] * w, C = [24, 16, 10][q], R = [7, 4, 3][q];
    const A = (a) => { a = Math.abs((((a + Math.PI) % TAU) + TAU) % TAU - Math.PI) / D; return a; }, RIM = [null, [[0, 0.792], [40, 0.788], [70, 0.782], [105, 0.772], [140, 0.735], [180, 0.725]], [[0, 0.79], [42, 0.787], [62, 0.768], [85, 0.73], [112, 0.7], [145, 0.682], [180, 0.678]], [[0, 0.788], [40, 0.784], [58, 0.755], [72, 0.69], [90, 0.664], [120, 0.652], [150, 0.644], [180, 0.64]]][lv], rt = K.table(RIM), rim = (a) => K.at(rt, A(a), 0);
    /* 겉면: 각 a와 높이 몫 f(0 테 → 1 꼭대기). 가운데보다 아래는 곧게 내려온다 */
    const at = (a, f, h) => { const e0 = Math.asin(cl((rim(a) - cy) / ry, -0.95, 0.95)), e = mix(e0, Math.PI / 2, f), ce = e < 0 ? mix(1, Math.cos(e), 0.3) : Math.pow(Math.cos(e), 0.93), s = Math.sin(a), c = Math.cos(a), fl = (lv > 1 ? 0.007 : 0.003) * st(0.16, 0, f) * (0.4 + 0.6 * st(0.5, -0.4, c)), oc = lv === 3 ? 0.007 * Math.exp(-(((A(a) - 90) / 26) ** 2)) * st(0.55, 0.2, f) : lv === 2 ? 0.004 * Math.exp(-(((A(a) - 92) / 24) ** 2)) * st(0.5, 0.15, f) : 0, k = 1 + (h || 0) / 0.115; return [s * (ce * rx * k + fl + oc), cy + Math.sin(e) * ry * k + H0, cz + c * (ce * rz * k + fl)]; };
    const rows = (i) => Math.pow(i / R, 0.92), cover = lv === 2; sheet(m, R, C, (i, j) => (i === R ? [0, cy + ry + H0, cz] : at((j / C) * TAU, rows(i))), Object.assign({ wrap: 1, uv: (i, j) => [j / C, 1 - i / R], out: HO, lay: 'gHelm', met: [0.72, 0.24], a: 0, b: 5, wv: cover ? 'twill' : 'rubber', rough: cover ? 0.9 : 0.62, tint: (i, j) => 0.3 * (noise(j * 0.5 + lv * 7, i * 0.6) - 0.5) - 0.18 * st(1.2, 0, i) }, hed));
    /* 테: 고무 테두리와 안쪽 완충재 */
    const X = q > 1 ? [[0.0, 0.0015, 0], [-0.011, 0.02, 1]] : q ? [[0.0024, 0.006, 0], [0.0014, -0.003, 0], [-0.0125, 0.045, 1]] : [[0.02, 0.0022, 0], [0.0, 0.0032, 0], [-0.006, 0.0, 0], [-0.0085, 0.012, 1], [-0.012, 0.055, 1]];
    { const N = X.length, F = (i, a) => { const e = X[i], p = at(a, 0), l = Math.hypot(p[0], p[2] - cz), in3 = lv === 3 && e[2] ? (i === X.length - 1 ? -0.010 : -0.009) * st(40, 65, A(a)) : 0, h = in3 + (q ? e[0] : [0.0022, 0.0032, -0.004, -0.0085, -0.0135][i]), dy = q ? e[1] : [0.007, -0.0025, -0.0025, 0.01, 0.055][i]; let k = 1 + h / l; if (e[2]) { const e0 = Math.asin(cl((rim(a) - cy) / ry, -0.95, 0.95)), e1 = Math.asin(cl((rim(a) + dy - cy) / ry, -0.95, 0.95)), g = at(a, cl((e1 - e0) / (Math.PI / 2 - e0), 0, 1), -0.006); k = Math.min(k, Math.hypot(g[0], g[2] - cz) / l); } return [p[0] * k, p[1] + dy, cz + (p[2] - cz) * k]; }; sheet(m, N - 1, C, (i, j) => F(i, (j / C) * TAU), Object.assign({ wrap: 1, a: (i) => (X[i][2] ? 3 : 2), b: 2, wv: 'rubber', rough: 0.7, flip: true, ao: (i) => (q > 1 ? [0.8, 0.35] : q ? [1, 0.6, 0.25] : [1, 0.9, 0.6, 0.45, 0.2])[i], uv: (i, j) => [j / C, i / N], met: [0.7, 0.1] }, hed)); }
    /* 겉에 붙는 것: 각 a0..a1, 높이 몫 f0..f1, 두께 t */
    const plate = (a0, a1, f0, f1, t, o) => { const Q = o.lo ? Math.max(1, q) : q, CC = (o.C || [4, 2, 1])[q], RR = (o.R || [1, 1, 1])[q], us = cuts(CC, o.e || 0.1, Q), vs = cuts(RR, o.ev || o.e || 0.1, Q); sheet(m, vs.length - 1, us.length - 1, (i, j) => { const h = Math.min(us[j][1], vs[i][1]), a = mix(a0, a1, us[j][0]) * D; return at(a, mix(typeof f1 === 'function' ? f1(us[j][0]) : f1, typeof f0 === 'function' ? f0(us[j][0]) : f0, vs[i][0]), h < 0 ? -0.002 : t * h); }, Object.assign({ uv: (i, j) => [us[j][0], vs[i][0]], met: [0.08, 0.05], out: HO, ao: (i, j) => (us[j][1] < 0 || vs[i][1] < 0 ? 0.5 : 1) }, hard, hed, o.o)); };
    if (lv === 1) {                                            // 가벼운 안전모: 짧은 챙, 바람구멍, 뒤 다이얼
      const CC = [10, 6, 3][q], y = (u) => 0, Y = [[0, -0.001, 0], [0.034, -0.012, 0], [0.034, -0.016, 1], [0, -0.007, 1]]; sheet(m, 3, CC, (i, j) => { const u = j / CC, a = mix(-52, 52, u) * D, p = at(a, 0.03), e = Math.pow(Math.sin(Math.PI * cl(u, 0.001, 0.999)), 0.55), x = Y[i]; return [p[0] * (1 + x[0] * 0.35 * e * 6), p[1] + x[1] * (0.4 + 0.6 * e), p[2] + x[0] * e * 1.05]; }, Object.assign({ a: (i) => (i > 1 ? 2 : 0), b: 5, lay: 'flat', wv: 'rubber', rough: 0.62, flip: true, ao: (i) => (i > 1 ? 0.6 : 1), met: [0.2, 0.05] }, hed));
      if (q < 2) for (const a of [-38, -13, 13, 38, 142, 167, 193, 218]) plate(a - 5, a + 5, 0.4, 0.68, 0.0034, { lo: 1, C: [1, 1, 1], R: [2, 1, 1], o: { a: 2, b: 2, lay: 'flat', rough: 0.9, ao: 0.3 } });
      if (!q) bag(m, { c: [0, 0.742, -rz - 0.006], W: 0.02, D: 0.009, h: 0.013, C: 8, n: 2.6, prof: prof(0.4, 1, 0), o: Object.assign({}, hard, hed, { lay: 'flat' }) });
      for (const e of [-1, 1]) plate(e * 58, e * 122, 0.16, 0.27, 0.005, { C: [4, 2, 1], o: { a: 1, lay: 'flat' } });
    } else {
      /* 천 덮개의 고무띠(2), 옆 레일, 앞 받침 */
      if (cover && q < 2) sheet(m, 2, C, (i, j) => at((j / C) * TAU, 0.2 + i * 0.045, 0.0028 * (i === 1 ? 1 : 0.4)), Object.assign({ wrap: 1, a: 1, b: 5, wv: 'jersey', rough: 0.9, out: HO, met: [0.7, 0.03] }, hed));
      if (q < 2) for (const e of [-1, 1]) plate(e * 62, e * 116, lv === 3 ? 0.34 : 0.26, lv === 3 ? 0.45 : 0.38, 0.0085, { C: [5, 3, 1] });
      if (q < 2) plate(-12, 12, 0.2, 0.42, 0.007, { C: [2, 1, 1], R: [2, 1, 1] });
      if (q < 2 && cover) plate(166, 194, 0.3, 0.52, 0.02, { C: [2, 1, 1], R: [2, 1, 1], o: { a: 1, b: 5, lay: 'gPouch', wv: 'nylon', rough: 0.88 } });      // 뒤 무게추 주머니
    }
    if (lv === 3) {                                            // 이마 위로 올린 방탄 유리와 경첩, 목덜미 덮개
      const CC = [12, 7, 4][q], Y = q ? [[0.13, 0.006], [0.14, 0.017], [0.46, 0.019], [0.47, 0.008]] : [[0.135, 0.008], [0.13, 0.015], [0.155, 0.0185], [0.3, 0.020], [0.45, 0.019], [0.475, 0.015], [0.47, 0.006]]; sheet(m, Y.length - 1, CC, (i, j) => { const u = (j / CC) * 2 - 1, g = 1 - Math.pow(Math.abs(u), 5) * 0.55, x = Y[i]; return at(u * 78 * D, mix(0.27, x[0], g), x[1] * (0.75 + 0.25 * g)); }, Object.assign({ a: 2, b: 5, lay: 'flat', wv: 'flat', rough: 0.34, met: [0.3, 0.1], out: HO, tint: (i) => (i < 2 || i > Y.length - 3 ? 0.9 : 0.35) }, hed));
      for (const e of [-1, 1]) bag(m, { ax: 'x', c: [e * (rx + 0.011), 0.792, 0.022], W: 0.02, D: 0.02, h: 0.011, C: [10, 6, 4][q], n: 2, prof: prof(0.3, 1, q ? 2 : 0), o: Object.assign({}, hard, hed, { lay: 'flat' }) });
    }
    /* 턱끈: 귀 앞뒤 두 줄이 턱 옆에서 만나 턱 밑을 지난다 */
    if (q < 2) { const o = { w: 0.017, t: 0.0028, o: Object.assign({ a: 1, side: 7 }, hed) }, J = S.sex ? 1 : 0.955, pt = (a, r, y) => [Math.sin(a * D) * r * J, y, Math.cos(a * D) * r * J]; const up = (a) => { const p = at(a * D, 0.02, -0.008); return [p[0], p[1] - H0 + 0.004, p[2]]; };
      for (const s of [-1, 1]) { const j = pt(s * 80, 0.079, 0.668), f0 = up(s * 60), b0 = up(s * 128); ribbon(m, way([f0, [(f0[0] + j[0]) / 2 + s * 0.007, (f0[1] + j[1]) / 2 - 0.004, (f0[2] + j[2]) / 2 + 0.006], j], [5, 3, 1][q]), radial, Object.assign({ flip: false }, o)); ribbon(m, way([b0, [(b0[0] + j[0]) / 2 + s * 0.006, (b0[1] + j[1]) / 2, (b0[2] + j[2]) / 2 - 0.004], [j[0], j[1] - 0.004, j[2]]], [4, 2, 1][q]), radial, Object.assign({ flip: false }, o));
        if (!q) bag(m, { c: [j[0] + s * 0.003, j[1] - 0.002, j[2]], W: 0.004, D: 0.011, h: 0.012, C: 6, n: 3, prof: prof(0.4, 1, 1), o: Object.assign({}, hard, hed, { lay: 'flat', side: 7 }) }); }
      ribbon(m, way([pt(-80, 0.079, 0.668), pt(-58, 0.084, 0.640), pt(-34, 0.089, 0.618), pt(0, 0.089, 0.609), pt(34, 0.089, 0.618), pt(58, 0.084, 0.640), pt(80, 0.079, 0.668)], [14, 8, 2][q]), (p) => { const l = Math.hypot(p[0], p[2]) || 1, k = st(0.655, 0.612, p[1]) * 0.85; const v = [(p[0] / l) * (1 - k), -k, (p[2] / l) * (1 - k)], n = Math.hypot(...v); return v.map((x) => x / n); }, Object.assign({ flip: false }, o, { w: (k) => 0.017 + 0.012 * Math.exp(-(((k - 0.5) / 0.11) ** 2)) })); }
    /* 단계 표시: 양옆과 뒤 */
    for (const a of q ? [-90, 90, 180] : [-90, 90, 180]) for (let k = 0; k < lv; k++) { const f = (a === 180 ? [0, 0.33, 0.7, 0.62][lv] : lv === 1 ? 0.42 : lv === 2 ? 0.56 : 0.62) - k * 0.062, C2 = q ? 1 : 3; sheet(m, 1, C2, (i, j) => at((a + (j / C2 - 0.5) * 19) * D, f + (1 - i) * 0.036, 0.0024), Object.assign({ a: 6, b: 6, wv: 'flat', rough: 0.75, out: HO, met: [0.04, 0.01] }, hed)); }
  }

  /* ───── 배낭 ───── 등에 닿는 면을 z = 0에 놓고 짓는다(사람마다의 등 두께는 나중에 옮긴다). y는 엉덩이 관절에서 */
  const BK = () => [0, 0, -1];
  const PK = [null, { W: 0.125, D: 0.062, y0: 0.13, y1: 0.47 }, { W: 0.15, D: 0.085, y0: 0.06, y1: 0.52 }, { W: 0.168, D: 0.108, y0: 0.05, y1: 0.605 }];
  function pack(S, lv) {
    const m = S.m, q = S.q, k = PK[lv], C = [16, 10, 8][q], cy = (k.y0 + k.y1) / 2, h = (k.y1 - k.y0) / 2, W = k.W, Dp = k.D, F = (o) => Object.assign({}, pk, o), z = -Dp, sd = lv * 3;
    const belly = prof([0, 0.34, 0.3, 0.24][lv], [3, 3, 4, 5][lv], q).map((r) => { const v = (r[0] + 1) / 2; return [r[0], r[1] * mix(1, 0.93, v), r[2] * (lv === 1 ? mix(1, 0.84, v) : mix(1, 0.92, v)), 0]; }); bag(m, { c: [0, cy, z], W: W, D: Dp, h: h, C: C, n: 3.6, prof: belly, bulge: 0.05, s: sd, o: F({}) });
    const bx = (x, y, zz, w, d, hh, o) => bag(m, Object.assign({ c: [x, y, zz], W: w, D: d, h: hh, C: [10, 6, 6][q], n: 3.4, prof: prof(0.35, 1, q), bulge: 0.05, s: sd + x * 9 + y }, o, { o: F((o && o.o) || {}) }));
    /* 두르는 띠와 버클 */ const loop = (y, hh, f) => { if (q) return; const n = 2 / 3.6; sheet(m, 1, C, (i, j) => { const a = ((j + 0.5) / C) * TAU, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), n) * (W * f + 0.0035), y + hh / 2 - i * hh + H0, z + Math.sign(s) * Math.pow(Math.abs(s), n) * (Dp * f + 0.0035)]; }, F({ wrap: 1, a: 1, b: 5, wv: 'nylon', out: (p) => [p[0], 0, p[2] - z], met: [0.9, 0.025] })); };
    const buckle = (x, y, zz) => { if (!q) bx(x, y, zz, 0.013, 0.005, 0.016, { C: 6, prof: prof(0.4, 1, 1), bulge: 0, o: { a: 2, b: 5, lay: 'flat', wv: 'rubber', rough: 0.45 } }); };
    if (lv === 1) { bx(0, 0.225, z - Dp * 0.94, 0.095, 0.022, 0.075, { o: { a: 0 } }); if (!q) for (const y of [0.29, 0.405]) sheet(m, 1, 8, (i, j) => { const u = j / 4 - 1, y1 = y + 0.012 * (1 - u * u); return [u * (y > 0.3 ? 0.1 : 0.075), y1 - i * 0.006 + H0, z - Dp * (y > 0.3 ? 0.9 : 1.02) * Math.pow(1 - 0.5 * Math.pow(Math.abs(u) * (y > 0.3 ? 0.86 : 0.6), 3.6), 1) - 0.002 ]; }, F({ a: 2, b: 5, lay: 'flat', wv: 'rubber', out: BK, rough: 0.5 })); }
    if (lv > 1) {                                              // 덮개, 앞 주머니, 옆 주머니, 두르는 띠
      const ly = k.y1 - (lv > 2 ? 0.03 : 0.02), lid = q > 1 ? prof(0.5, 1, 2) : prof(0.55, 1, q); bag(m, { c: [0, ly, z - 0.004], W: W * 1.03, D: Dp * 1.06, h: lv > 2 ? 0.066 : 0.052, C: C, n: 3.4, prof: lid, bulge: 0.05, s: sd + 5, o: F({}) });
      bx(0, lv > 2 ? 0.235 : 0.2, z - Dp - 0.012, W * 0.74, 0.03, lv > 2 ? 0.115 : 0.095, {}); for (const s of [-1, 1]) bx(s * (W + 0.018), lv > 2 ? 0.2 : 0.17, z + 0.005, 0.031, Dp * 0.66, lv > 2 ? 0.125 : 0.085, { C: [10, 6, 5][q] });
      for (const y of lv > 2 ? [0.4, 0.49] : [0.36]) loop(y, 0.022, 0.965); for (const s of [-1, 1]) { const x = s * W * 0.42; if (q < 2) sheet(m, 3, 1, (i, j) => { const y = mix(ly + 0.02, lv > 2 ? 0.345 : 0.29, i / 3), zz = z - Dp * [1.08, 1.05, 0.985, 0.99][i] - 0.004; return [x + (j - 0.5) * 0.024, y + H0, zz]; }, F({ a: 1, b: 5, lay: 'gStrap', met: [0.03, 0.2], wv: 'nylon', out: BK })); buckle(x, lv > 2 ? 0.43 : 0.385, z - Dp * 1.0 - 0.005); }
    }
    if (lv === 3) {                                            // 밑에 묶은 깔개, 위에 말아 얹은 천막
      const roll = (y, zz, r, hw, s, o) => { bag(m, { ax: 'x', c: [0, y, zz], W: r, D: r, h: hw, C: [12, 8, 6][q], n: 2, prof: q > 1 ? [[-1, 1, 1], [1, 1, 1]] : [[-1, 0.55, 0.55], [-1, 0.97, 0.97], [-0.4, 1, 1], [0.4, 1, 1], [1, 0.97, 0.97], [1, 0.55, 0.55]], bulge: 0.04, s: s, o: F(o) }); if (q < 2) for (const e of [-1, 1]) sheet(m, 1, [12, 8, 6][q], (i, j) => { const C3 = [12, 8, 6][q], a = ((j + 0.5) / C3) * TAU; return [e * hw * 0.52 + (i - 0.5) * 0.022, y + Math.cos(a) * (r + 0.003) + H0, zz + Math.sin(a) * (r + 0.003)]; }, F({ wrap: 1, a: 1, b: 5, wv: 'nylon', met: [0.4, 0.025], out: (p) => [0, p[1] - y, p[2] - zz] })); };
      roll(k.y0 - 0.035, z - 0.012, 0.062, 0.19, 3, { a: 3, wv: 'rubber', rough: 0.9, lay: 'flat', b: 3 }); }
    /* 등판 완충재 */ if (!q) sheet(m, 2, 4, (i, j) => { const u = j / 2 - 1; return [u * W * 0.8, mix(k.y1 - 0.06, k.y0 + 0.04, i / 2) + H0, 0.004 + 0.006 * (1 - u * u)]; }, F({ lay: 'gPad', a: 1, b: 1, wv: 'mesh', met: [0.25, 0.3], ao: 0.6, out: () => [0, 0, 1] }));
    /* 흰 줄: 바깥면 위쪽 */ const by = lv === 1 ? 0.375 : k.y1 - 0.005, bz = lv === 1 ? z - Dp * 0.95 - 0.0045 : z - 0.004 - Dp * 1.06 - 0.0035; for (let i0 = 0; i0 < lv; i0++) sheet(m, 1, 1, (i, j) => [(j - 0.5) * 0.075, by - i0 * 0.021 - i * 0.012 + H0, bz + (lv === 1 ? 0.004 * i0 : 0)], F({ a: 6, b: 6, wv: 'twill', rough: 0.8, out: BK }));
  }
  /* 배낭 어깨끈: 윗옷(과 조끼) 위를 지나 겨드랑이 밑으로 돌아간다. 몸과 같은 무게로 움직인다 */
  function packStraps(S, lv, vl) {
    const T = S.T, q = S.q, k = PK[lv], hw = (S.sex ? 0.112 : 0.101), v = vl ? [0, 0.012, 0.02, 0.026][vl] : 0, side = [0, 0.011, 0.022, 0.034][vl], ty = Math.min(k.y1 - 0.06, 0.43), by = k.y0 + 0.06, P2 = (a, y) => { const r = T.r(a * D, y); return [Math.sin(a * D) * r, y, Math.cos(a * D) * r]; };
    for (const s of [-1, 1]) { const f = (p) => [p[0] * s, p[1], p[2]], P = way([[hw * 0.86, ty, -0.13], [hw * 0.96, 0.482, -0.07], [hw, 0.505, -0.02], [hw + 0.004, 0.485, 0.045], [hw + 0.008, 0.42, 0.095], P2(50, 0.33), P2(60, 0.25), P2(84, 0.2), P2(118, by + 0.03), P2(146, by)].map(f), [20, 12, 7][q]);
      ribbon(S.m, P, grad(T.sd), { sd: T.sd, off: (x) => 0.004 + mix(v + 0.004, side, st(0.5, 0.72, x)), w: (x) => mix([0, 0.05, 0.058, 0.064][lv], 0.026, st(0.56, 0.7, x)), t: [0, 0.009, 0.012, 0.014][lv], fat: q < 1, len: 3, flip: false, o: { a: (i) => (i / P.length > 0.62 ? 1 : 0), b: 1 } }); }
    if (lv > 1 && q < 2) ribbon(S.m, way([P2(-46, 0.325), P2(-22, 0.322), P2(0, 0.32), P2(22, 0.322), P2(46, 0.325)], [8, 4, 2][q]), grad(T.sd), { sd: T.sd, off: vl ? [0, 0.026, 0.044, 0.072][vl] : 0.006, w: 0.022, t: 0.003, flip: true, o: {} });
  }

  /* ───── 묶기 ───── 단계·윗옷·성별·품질마다 틀 하나 */
  const TPL = {}, mk = (key, sex, q, fn, T) => { if (TPL[key]) return TPL[key]; const t0 = performance.now(), S = { m: new K.Mesh(sex), sex: sex, q: q, T: T }; fn(S); const b = S.m.bake(); PP.stat.tpl[key] = Math.round((performance.now() - t0) * 10) / 10 + 'ms ' + b.idx.length / 3; b.key = key; return (TPL[key] = b); };
  /* 등에 닿는 자리의 깊이(체형까지). 등은 옆으로 갈수록 휘므로 2 cm쯤 눌러 앉혀야 옆에서 뜨지 않는다 */
  const pb = { n: 5, kind: new Uint8Array(5), pos: new Float32Array(15) }; function backZ(T, body, sex, y1) { for (let i = 0; i < 5; i++) { const y = mix(0.2, Math.min(y1 - 0.05, 0.42), i / 4), r = T.r(Math.PI, y); pb.pos[i * 3] = 0; pb.pos[i * 3 + 1] = y + H0; pb.pos[i * 3 + 2] = -r; } const o = PP.fit(pb, body, sex); let z = 0; for (let i = 0; i < 5; i++) z = Math.min(z, o[i * 3 + 2]); return z; }
  const shifted = (b, dz) => { const p = new Float32Array(b.pos); for (let i = 2; i < p.length; i += 3) p[i] += dz; return Object.assign({}, b, { pos: p, b0: b, dz: dz }); };
  /* 색: 겉, 띠, 검은 플라스틱, 안감, (살 자리는 안 쓴다), 닳은 자리·쇠, 흰 줄 */
  const pal = (h, kind) => { const c = PP.cloth(h), l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], mu = (k) => c.map((v) => cl(v * k, 26, 224)); return [c, l < 60 ? mu(1.25) : mu(0.82), [40, 41, 43], kind === 'h' ? [52, 50, 47] : mix3(c, [86, 84, 78], 0.7), c, mix3(c, [176, 172, 162], 0.45), [222, 222, 216]]; }, mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const lv3 = (v) => cl(v | 0, 0, 3);
  /* 그림에서 온 새 머리(pfr)는 옛 머리보다 옆이 좁다: 방탄모를 옆 15%, 앞뒤 8%, 턱끈은 옆 24% 줄여 머리에 붙인다(옛 얼굴 스위치면 그대로) */
  const snug = (b) => { if (!(G.PFR && G.PFR.real) || (G.PF && G.PF.real === false)) return b; if (b.snug) return b.snug; const p = new Float32Array(b.pos); for (let i = 0; i < p.length; i += 3) { const t = Math.max(0, Math.min(1, (p[i + 1] - 1.615) / 0.095)), k = t * t * (3 - 2 * t); p[i] *= 0.76 + 0.09 * k; p[i + 2] = 0.004 + (p[i + 2] + 0.003) * (0.9 + 0.02 * k); } return (b.snug = Object.assign({}, b, { pos: p, key: b.key + 'n' })); };
  /* 사람마다 맞추기: 머리뼈가 넓은 사람은 겉껍질을 키우고(작은 사람은 조금 줄이고), 턱끈은 그 사람의 턱과 볼에 붙인다. 살갗의 표는 모자가 쓰는 것과 같다(귀는 뺀 것) */
  const photo = (look) => { const S = G.PFR; return S && S.real && S.ready && S.WHO && S.who && G.PFH && G.PFH.fieldS && !(G.PF && G.PF.real === false) ? S.who(look) : null; };
  const fieldOf = (w) => G.PFH.fieldS(G.PFR.geometry(w, 0), w.sex, 'pfr' + w.no);
  const own = (b, w) => {
    if (!w) return b; const m = b.own || (b.own = new Map()); if (m.has(w.no)) return m.get(w.no); const S = G.PP.run(fieldOf(w)), CC = G.PFH.C, p = new Float32Array(b.pos), n = b.n; let k = 0;
    const at = (i) => { const x = p[i * 3] - CC[0], y = p[i * 3 + 1] - CC[1], z = p[i * 3 + 2] - CC[2], r = Math.hypot(x, y, z) || 1; return [x / r, y / r, z / r, r]; };
    const I = b.idx, tri = (a, c, d, x, y, z) => { const q = [0, 1, 2].map((e) => p[a * 3 + e] * x + p[c * 3 + e] * y + p[d * 3 + e] * z - CC[e]), r = Math.hypot(q[0], q[1], q[2]) || 1, v = q[1] / r; if (v < 0.03 || v > 0.93 || (v < 0.5 && Math.abs(Math.atan2(q[0], q[2])) / D < 60)) return; k = Math.max(k, (S(q[0] / r, v, q[2] / r) + 0.0056) / r); };
    for (let i = 0; i < I.length; i += 3) { const a = I[i], c = I[i + 1], d = I[i + 2]; if (b.slot[a * 2] || b.slot[c * 2] || b.slot[d * 2] || b.side[a] === 7 || b.slot[a * 2 + 1] !== 5) continue; tri(a, c, d, 1 / 3, 1 / 3, 1 / 3); if (b.n < 1400) { tri(a, c, d, 0.5, 0.5, 0); tri(a, c, d, 0, 0.5, 0.5); tri(a, c, d, 0.5, 0, 0.5); } } k = k ? cl(k, 0.96, 1.1) : 1;
    for (let i = 0; i < n; i++) { const o = i * 3; if (b.side[i] !== 7) { for (let e = 0; e < 3; e++) p[o + e] = CC[e] + (p[o + e] - CC[e]) * (e === 1 ? 1 + (k - 1) * 0.5 : k); continue; }
      const u = at(i), h = b.slot[i * 2] === 1 ? (b.ao[i] < 170 ? -0.0012 : 0.0026 + 0.0034 * st(-0.4, -0.72, u[1])) : 0.0035, r = S(u[0], u[1], u[2]) + h, t = u[2] < 0 ? st(1.668, 1.625, p[o + 1]) : st(1.695, 1.655, p[o + 1]), q = Math.max(mix(u[3] * k, r, t), r); for (let e = 0; e < 3; e++) p[o + e] = CC[e] + u[e] * q; }
    const r = Object.assign({}, b, { pos: p, key: b.key + w.no, fit: k }); m.set(w.no, r); return r;
  };
  /* 이 사람의 장비 조각들: [{ b 구운 그물, c 색 }]. 몸이 부풀 만큼은 join이 한다 */
  E.list = function (look, q, g) {
    const w = PP.wearing(look), T = torso(w), sex = w.sex, V = lv3(g.vest), H = lv3(g.helm), P = lv3(g.pack), l = [], tk = w.top + '|' + sex + '|' + q;
    if (V) l.push({ b: mk('gv' + V + '|' + tk, sex, q, (S) => vest(S, V), T), c: pal(look.vest || 0x4d5340) });
    if (H) l.push({ b: own(snug(mk('gh' + H + '|' + sex + '|' + q, sex, q, (S) => helm(S, H), T)), q < 2 ? photo(look) : null), c: pal(look.helm || 0x3c4634, 'h') });
    if (P) { const c = pal(look.pack || 0x8a7a55); l.push({ b: shifted(mk('gp' + P + '|' + sex + '|' + q, sex, q, (S) => pack(S, P), T), backZ(T, w.body, sex, PK[P].y1) + [0.016, 0.004, -0.024, -0.036][V]), c: c }); l.push({ b: mk('gs' + P + V + '|' + tk, sex, q, (S) => packStraps(S, P, V), T), c: c }); }
    if (E.extra) E.extra(l, look, q, w, T, mk, g); for (const e of l) { e.b0 = e.b.b0 || e.b; e.dz = e.b.dz || 0; e.k = e.b0.key; } return l;
  };
  const GEO = new Map();
  PP.gear = (look, q, g) => PP.run(PP.gear.steps(look, q, g));
  /* 이 사람이 걸칠 장비의 틀을 하나씩 */
  E.listS = function* (look, q, g) { if (q < 2 && g.helm > 0) { const w = photo(look); if (w) { yield* fieldOf(w); yield; } } for (const k of ['vest', 'helm', 'pack']) if (g[k] > 0) { yield; E.list(look, q, { [k]: g[k] }); } yield; return E.list(look, q, g); };
  PP.gear.steps = function* (look, q, g) {
    g = g || {}; const Q = q ? 1 : 0, w = PP.wearing(look), key = [w.sex, Q, w.body, w.top, lv3(g.vest), lv3(g.helm), lv3(g.pack), look.vest, look.helm, look.pack, look.acc | 0, look.jacket, lv3(g.helm) && photo(look) ? 'w' + photo(look).no : ''].join(); let e = GEO.get(key);
    if (!e) { const l = yield* E.listS(look, Q, g); if (!l.length) return { parts: [], dispose() {} }; e = { g: yield* PP.joinS(l, w.body, w.sex), n: 0 }; GEO.set(key, e); } e.n++; let on = true;
    return { parts: [{ geo: e.g, mat: PP.getMats()[Q] }], dispose() { if (!on) return; on = false; if (--e.n <= 0 && GEO.size > 24) { GEO.delete(key); e.g.dispose(); } } };
  };
  Object.assign(E, { sheet: sheet, slab: slab, ribbon: ribbon, bag: bag, way: way, prof: prof, cuts: cuts, torso: torso, pal: pal, bone: bone, grad: grad, radial: radial, mix3: mix3, GEO: GEO, TPL: TPL, PK: PK });
})();
