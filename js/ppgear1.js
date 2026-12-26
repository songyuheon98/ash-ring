/* 잿빛 고리 · ppgear1 — 몸에 차는 장식: 목도리(acc 26), 왼팔 완장(28), 허리춤의 작은 주머니와 고리(6~8). 장비와 한 덩어리로 그린다 */
(function () {
  'use strict';
  const G = window.G, PP = G.PP, K = PP.kit, C_ = PP.cut, E = PP.eq, RG = G.RIG, H0 = K.H0, st = K.st, mix = K.mix, cl = K.cl, D = Math.PI / 180, TAU = Math.PI * 2, noise = PP.noise;
  /* 목도리: 목을 두 겹으로 감고 한 자락이 앞으로 늘어진다. 옷깃 바깥에 놓인다 */
  function scarf(S) {
    const q = S.q, m = S.m, C = [24, 14, 8][q], X = [8, 6, 4][q];
    for (const L of [{ e: 0.03, y: 0.012, r: 0.023, t: 0.35 }, { e: 0.024, y: 0.044, r: 0.021, t: -0.3 }]) E.sheet(m, X, C, (i, j) => { const a = (j / C) * TAU, b = (i / X) * TAU, n = 1 + 0.22 * (noise(j * 0.8 + L.t * 30, i * 0.9) - 0.5), p = C_.neckAt(S.sex, a, L.e + Math.cos(b) * L.r * 0.8 * n, 0, L.y + Math.sin(b) * L.r * n + 0.006 * Math.sin(a + L.t * 5)); return [p[0], p[1], p[2]]; },
      { wrap: 1, uv: (i, j) => [((j / C) * 3) % 1.0001, i / X], lay: 'gStrap', a: 0, b: 1, wv: 'fleece', rough: 0.95, met: [0.5, 0.12], kind: 0, tint: (i, j) => 0.4 * (noise(i, j) - 0.5), ao: (i) => 0.7 + 0.3 * Math.sin((i / X) * TAU), out: (p, i) => { const l = Math.hypot(p[0], p[2]) || 1, b = ((i + 0.5) / X) * TAU; return [(p[0] / l) * Math.cos(b), Math.sin(b), (p[2] / l) * Math.cos(b)]; } });
    const P = E.way([[0.05, 0.53, 0.07], [0.06, 0.47, 0.1], [0.062, 0.4, 0.12], [0.066, 0.31, 0.12]], [8, 5, 2][q]); E.ribbon(m, P, E.grad(S.T.sd), { sd: S.T.sd, off: 0.012, w: (k) => 0.062 + 0.014 * k, t: 0.012, fat: q < 1, o: { a: 0, b: 1, wv: 'fleece', rough: 0.95, lay: 'gStrap', met: [0.07, 0.25] } });
  }
  /* 완장: 왼팔 소매 위의 넓은 띠와 흰 줄 하나 */
  function band(S) {
    const q = S.q, V = S.T.V, C = [16, 12, 6][q], O = [0, 0, 0], F = (s, lift) => (i, j) => { const f = (j / C) * TAU, c = Math.cos(f), z = Math.sin(f), r = K.armR(V, s(i), c, z); K.armPoint(V, s(i), c * r, z * r, O); const P = [O[0], O[1] + H0, O[2]]; K.project(V.top, P, 0, lift(i), 4); return P; }, o = { wrap: 1, wv: 'twill', rough: 0.88, kind: 1, side: 1, met: [0.4, 0.09], out: (p) => { const L = K.armLocal(V, p[0], p[1], p[2]); return [L[1] * 0.79, L[1] * 0.61, L[2]]; } };
    E.sheet(S.m, 3, C, F((i) => [0.1, 0.1, 0.18, 0.18][i], (i) => [0.001, 0.0075, 0.0075, 0.001][i]), Object.assign({ a: 0, b: 1 }, o)); E.sheet(S.m, 1, C, F((i) => 0.133 + i * 0.014, () => 0.0095), Object.assign({ a: 6, b: 6 }, o));
  }
  /* 허리춤: 천 고리에 단 작은 주머니 */
  function charm(S) { const T = S.T, a = 47 * D, r = T.r(a, -0.01) + 0.024, x = Math.sin(a) * r, z = Math.cos(a) * r; E.bag(S.m, { c: [x, -0.035, z], W: 0.026, D: 0.017, h: 0.034, C: [10, 6, 4][S.q], n: 2.6, prof: E.prof(0.5, 1, S.q), o: { kind: 0, a: 0, b: 1, wv: 'leather', rough: 0.8, lay: 'flat' } }); if (!S.q) C_.cord(S.m, [[x, H0, z], [x * 0.99, H0 + 0.03, z * 0.99], [x * 0.95, H0 + 0.06, z * 0.95]], 0.004, { a: 1, wv: 'nylon' }); }
  E.extra = function (l, look, q, w, T, mk) {
    const a = look.acc | 0, k = w.top + '|' + w.sex + '|' + q, main = look.helm || 0x8a4a3a; if (a === 26) l.push({ b: mk('gx26|' + k, w.sex, q, scarf, T), c: E.pal(main) }); else if (a === 28) l.push({ b: mk('gx28|' + k, w.sex, q, band, T), c: E.pal(main) }); else if (a >= 6 && a <= 8) l.push({ b: mk('gx6|' + k, w.sex, q, charm, T), c: E.pal(0x6a4a32) });
  };
})();
