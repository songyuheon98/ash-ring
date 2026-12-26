/* 잿빛 고리 · pptop1 — 윗옷의 본 셋(2 재킷, 0 후드티, 26 줄무늬 티). 새 윗옷은 pptop2.js부터 PP.tops[번호]로 더한다 */
(function () {
  'use strict';
  const G = window.G, PP = G.PP, K = PP.kit, C_ = PP.cut, RG = G.RIG, H0 = K.H0, st = K.st, mix = K.mix, cl = K.cl, D = Math.PI / 180, TAU = Math.PI * 2;
  const wear = C_.wear, easeArm = C_.easeArm, tubeArm = C_.tubeArm, { waist, teeVol, innerTee, shirtCollar, facing, hoodDown } = C_.top;
  /* ── 2 재킷과 티셔츠: 앞을 연 작업 재킷(뒤 요크, 뚜껑 달린 가슴주머니, 셔츠 깃) ── */
  PP.layer('jkT', 1.15, 0.66, (L) => {
    L.folds('jacket', 1); for (const u of [0.25, 0.75]) L.seam([[u, 0.02], [u, 0.64]], { dx: 1, rows: [0.005, 0.011] });
    L.seam([[0.3, 0.8], [0.4, 0.775], [0.6, 0.775], [0.7, 0.8]], { dy: 1, rows: [0.005, 0.011] }); L.seam([[0.12, 0.9], [0.25, 0.905], [0.38, 0.9]], { dy: 1 }); L.seam([[0.62, 0.9], [0.75, 0.905], [0.88, 0.9]], { dy: 1 });
    L.stitch([[0, 0.035], [1, 0.035]]); L.stitch([[0, 0.045], [1, 0.045]]); for (const s of [0, 1]) { const x = (u) => (s ? 1 - u : u); L.line([[x(0.003), 0], [x(0.003), 1]], { w: 0.004, h: 0.002, m: 1, flat: 1, dash: 0.004 }); L.stitch([[x(0.014), 0], [x(0.014), 1]]); L.stitch([[x(0.036), 0], [x(0.036), 1]]); L.seam([[x(0.13), 0.13], [x(0.105), 0.36]], { dx: s ? -1 : 1, rows: [0.004, 0.014] }); }
    L.seam([[0.36, 0.05], [0.365, 0.775]], { dx: 1 }); L.seam([[0.64, 0.05], [0.635, 0.775]], { dx: -1 });
  });
  PP.layer('jkS', 0.42, 0.56, (L) => { L.folds('sleeve', 1); L.seam([[0.0, 0], [0.0, 1]], { dx: 1 }); L.seam([[0.72, 0], [0.74, 0.9]], { dx: 1, rows: [0.005, 0.011] }); L.seam([[0, 0.9], [1, 0.9]], { dy: 1 }); L.stitch([[0, 0.98], [1, 0.98]]); L.button(0.8, 0.945, 0.007); }, [0.5, 1]);
  PP.tops[2] = { wv: 'twill', rough: 0.86, lay: 'jkT', neck: [0.013, 0.012], hem: (a) => -0.062 - 0.006 * Math.cos(2 * a), yHem: -0.062, k: 1, RL: 12, calm: (a, y) => 1 - 0.85 * st(0.42, 0.3, Math.abs(Math.abs(a) - 0.7)) * st(0.2, 0.235, y) * st(0.4, 0.36, y),
    vol: (sex) => K.volume(sex, { trunk: wear(sex, (y) => [mix(0.022, 0.03, st(0.32, 0.12, y)) + waist(sex, y), 0.021, 0.021 + 0.5 * waist(sex, y)], [sex ? 0.05 : 0.12, 0.03, 0.12]), arm: tubeArm(easeArm(sex, [[-0.05, 0.009], [0.05, 0.016], [0.15, 0.02], [0.3, 0.019], [0.42, 0.02], [0.6, 0.02]]), 0.44, 0.052, 0.0385), yoke: 0.011, armK: 0.026, bump: [[0.36, 32, 0.05, 24, sex ? 0.003 : 0.007]] }),
    open: (y) => mix(0.05, 0.034, st(-0.05, 0.42, y)) + 0.012 * st(0.4, 0.52, y), sleeve: { r: [20, 10], end: 0.545, lay: 'jkS' },
    extra: (C) => { facing(C); shirtCollar(C, { a0: 40, e: 0.012, drop: 0.012, stand: 0.03, fall: 0.042, point: 0.074, spread: 0.022 }); innerTee(C); const V = C.V; for (const s of [-1, 1]) { const c = s * 40 * D, w = 19 * D, m = s < 0; C_.plate(C, V, { R: C.q ? 2 : 5, C: C.q ? 2 : 5, t: 0.004, puff: 0.007, lay: 'pocket', met: [0.13, 0.14], wv: 'twill', shape: (u, v) => [c + (u - 0.5) * w * 2, mix(0.235, 0.345, v) + 0.009 * st(0.36, 0.5, Math.abs(u - 0.5)) * st(0.2, 0, v)] }); C_.plate(C, V, { R: C.q ? 1 : 3, C: C.q ? 2 : 6, t: 0.0135, puff: 0.003, lay: 'flap', met: [0.14, 0.055], wv: 'twill', shape: (u, v) => [c + (u - 0.5) * w * 2.12, mix(0.31 - 0.013 * (1 - Math.abs(u * 2 - 1)), 0.362, v)] }); } } };

  /* ── 0 후드티: 두툼한 기모, 시보리 단, 앞주머니, 등에 늘어진 모자, 끈 ── */
  PP.layer('hdT', 1.15, 0.66, (L) => { L.folds('hoodie', 1); L.ribs(0, 0.085, 190, 0.0009); L.seam([[0, 0.088], [1, 0.088]], { dy: 1 }); for (const u of [0.25, 0.75]) L.seam([[u, 0.09], [u, 0.64]], { dx: 1 }); });
  PP.layer('hdS', 0.42, 0.56, (L) => { L.folds('knitslv', 1, { v1: 0.93 }); L.ribs(0.885, 1, 70, 0.0009); L.seam([[0, 0.88], [1, 0.88]], { dy: -1 }); L.seam([[0, 0], [0, 0.88]], { dx: 1 }); }, [0.5, 1]);
  PP.layer('kanga', 0.3, 0.19, (L) => { L.stitch([[0, 0.03], [1, 0.03]]); L.stitch([[0.0, 0.5], [0.23, 0.97], [0.77, 0.97], [1, 0.5]]); L.stitch([[0.02, 0.45], [0.25, 0.92], [0.75, 0.92], [0.98, 0.45]]); L.each((u, v, i) => { L.h[i] += 0.004 * (PP.noise(u * 4 + 7, v * 3) - 0.5) + 0.002 * (PP.noise(u * 9, v * 7 + 3) - 0.5); }); }, 0.5);
  PP.tops[0] = { col: (c) => [, , , , , [206, 200, 188]], wv: 'fleece', rough: 0.95, lay: 'hdT', neck: [0.014, 0.012], hem: -0.05, RL: 14, band: [0.05, 0.011, -0.05], calm: (a, y) => 1 - 0.9 * st(1.0, 0.85, Math.abs(a)) * st(0.23, 0.19, y),
    vol: (sex) => K.volume(sex, { trunk: wear(sex, (y) => [mix(0.021, 0.026, st(0.32, 0.12, y)) + waist(sex, y), mix(0.02, 0.022, st(0.3, 0.1, y)), 0.021 + 0.5 * waist(sex, y)], [sex ? 0.05 : 0.09, 0.02, 0.08]), arm: tubeArm(easeArm(sex, [[-0.05, 0.009], [0.05, 0.017], [0.15, 0.022], [0.3, 0.022], [0.42, 0.024], [0.6, 0.02]]), 0.475, 0.054, 0.031), yoke: 0.011, armK: 0.034, bump: [[0.36, 32, 0.05, 24, sex ? 0.003 : 0.007]] }),
    sleeve: { r: [21, 10], end: 0.548, lay: 'hdS' },
    extra: (C) => { const V = C.V, m = C.m; hoodDown(C, { e: 0.013, drop: 0.012 }); C_.chestSkin(C, 0.012, 0.014);
      C_.plate(C, V, { R: C.q ? 4 : 8, C: C.q ? 6 : 14, t: 0.006, puff: 0.012, lay: 'kanga', met: [0.3, 0.19], wv: 'fleece', rough: 0.95, sd: (x, y, z) => { const l = Math.hypot(x, z), r = K.trunkR(V, y, x / l, z / l); return (l - r + 0.016 * st(0.027, 0.001, y)) * 0.95; }, shape: (u, v) => { const w = mix(48, 27, st(0.42, 1, v)); return [(u * 2 - 1) * w * D, mix(0.012, 0.185, v)]; } });
      if (!C.q) for (const s of [-1, 1]) { const pts = [], b = C_.neckAt(C.sex, s * 0.32, 0.02, 0.018).slice(); for (let i = 0; i <= 9; i++) { const t = i / 9, p = [b[0] + s * (0.004 + 0.006 * t + 0.003 * Math.sin(t * 5 + s)), b[1] - 0.004 - t * (s > 0 ? 0.17 : 0.155), b[2] + 0.01]; K.project(V.top, p, 0, 0.0045, 3); pts.push(p); } C_.cord(m, pts, (t) => (t > 0.9 ? 0.0036 : 0.0027), { a: 5, up: [0, 0, 1], flip: false }); } } };

  /* ── 26 줄무늬 티: 반소매, 맨팔 ── */
  const stripe = (L, n, w) => L.each((u, v, i) => { const t = (v * n) % 1; L.m[i] = st(0, 0.06, t) * (1 - st(w, w + 0.06, t)); });
  PP.layer('stT', 1.05, 0.66, (L) => { L.folds('tee', 1.1); L.each((u, v, i) => { const f = Math.cos(u * TAU), T = mix(0.51, f > 0 ? 0.462 : 0.5, Math.pow(Math.abs(f), 1.3)), nk = 0.5425 - 0.0365 * f, y = v < 0.64 ? (v / 0.64) * 0.407 : 0.055 + (v < 0.86 ? mix(0.352, T, (v - 0.64) / 0.22) : mix(T, nk, (v - 0.86) / 0.14)), t = (y / 0.042) % 1; L.m[i] = st(0, 0.05, t) * (1 - st(0.42, 0.47, t)); }); for (const u of [0.25, 0.75]) L.line([[u, 0], [u, 0.64]], { w: 0.003, h: -0.0012 }); L.stitch([[0, 0.03], [1, 0.03]]); L.stitch([[0, 0.037], [1, 0.037]]); });
  PP.layer('stS', 0.42, 0.2, (L) => { L.folds('shortslv', 1); L.each((u, v, i) => { const t = ((v * 0.2) / 0.042 + 0.3) % 1; L.m[i] = st(0, 0.05, t) * (1 - st(0.42, 0.47, t)); }); L.stitch([[0, 0.9], [1, 0.9]]); L.stitch([[0, 0.93], [1, 0.93]]); L.line([[0, 0], [0, 1]], { w: 0.003, h: -0.001 }); }, [0.5, 0.5]);
  PP.tops[26] = { col: (c) => [, , , , , c.j, c.lum(c.j) > 120 ? [48, 54, 70] : [208, 202, 190]], wv: 'jersey', rough: 0.93, lay: 'stT', neck: [0.017, 0.014], hem: (a) => -0.055 - 0.004 * Math.cos(2 * a), b: 6, RL: 13, vol: (sex) => teeVol(sex, 1), sleeve: { r: [8, 4], end: 0.205, lay: 'stS', b: 6 },
    extra: (C) => { C_.neckRib(C, C.V, 0.018, 0.0145, 0.004, 0.002, { a: 0 }); C_.chestSkin(C, 0.008, 0.006); C_.bareArms(C, 0.13); } };
  PP.topOf = (o) => (PP.tops[o] ? o : [0, 1, 6, 9, 10, 16, 17, 19, 20, 25].indexOf(o) >= 0 ? 0 : [4, 5, 7, 8, 13, 26, 29].indexOf(o) >= 0 ? 26 : 2);
})();
