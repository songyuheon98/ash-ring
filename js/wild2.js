/* 잿빛 고리 · wild2 — 장소와 장소 사이의 가림: 땅에 어울리게 자란 모둠들. 주상절리, 막돌 밭담(드나드는 틈), 마른 도랑의 둑과 널다리, 짚단·볏가리,
   쓰러진 나무, 떠돌이 바위, 다랑논 축대, 말뚝 박힌 모래 언덕, 집 헐린 자리. 6~10 m마다 몸을 숨길 것이 하나씩 있다 */
(function () {
  'use strict';
  const G = window.G, W = G.wilds, KD = W.kinds, C = W.C, T = G.TEX, L = G.wildland;
  const A = (k, l) => { for (const q of l) W.groups.push({ k: k, x: q[0], z: q[1], v: q[2] || 0 }); };
  A('columns', [[-660, 240, 1], [-480, 150], [510, -105], [-675, 330], [180, -450, 1], [-570, -270], [75, -345], [390, -345]]);
  A('walls', [[-405, -112, 1], [-150, 420], [-330, -75, 1], [-15, 590], [-255, 465], [645, -30, 1], [120, 45], [360, 600, 1], [600, 135]]);
  A('hay', [[-120, 0], [60, 610], [435, -45], [-30, 210], [-420, 585], [810, -20], [610, 60]]);
  A('logs', [[720, -255], [-540, -165, 1], [-45, -210], [480, 480, 1], [-765, 465], [315, 30], [105, 262, 1], [-655, -178, 1]]);
  A('erratic', [[315, 165], [750, 465], [360, 300], [-585, 480], [-240, -60], [150, -810], [255, 630], [225, 285], [-660, 120]]);
  A('terrace', [[630, 270], [-300, 360], [810, 240], [720, 240], [-120, 540]]);
  A('ruin', [[-630, 585], [420, -735], [-135, -120], [165, -660], [15, 30], [420, 405]]);
  for (const q of L.dunes) W.groups.push({ k: 'dune', x: q[0], z: q[1], v: 0 });
  for (const q of L.ditches) W.groups.push({ k: 'ditch', x: q[0], z: q[1], q: q });
  for (const g of W.groups) { const e = g.k === 'ditch' ? 6 : 9; W.clear(g.x - e, g.x + e, g.z - e, g.z + e); }

  /* 모둠의 낱개 자리: 가운데에서 고르게 퍼지되 줄 서지 않게(해바라기 씨 차례). 막힌 자리는 건너뛴다 */
  function spots(S, n, R, r, fn) { const a0 = S.r() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + i * 2.4 + (S.r() - 0.5) * 0.5, d = R * Math.sqrt((i + 0.55) / n), x = S.x + Math.cos(a) * d, z = S.z + Math.sin(a) * d; if (W.gy(x, z) < 0.8 || !W.free(x, z, r)) { W.skip++; S.r(); continue; } fn(x, z, i, d / R); } }
  const grass = (S, n, R, h, col) => S.M.fine(() => { for (let i = 0; i < n; i++) { const a = S.r() * 6.28, d = R * Math.sqrt(S.r()); W.tuft(S.M, S.r, S.x + Math.cos(a) * d, S.z + Math.sin(a) * d, h, col); } });

  /* 주상절리: 여섯 모 기둥이 무리 지어 서고, 가장자리로 갈수록 낮아지고, 부러진 토막이 둘레에 흩어진다. v 1이면 멀리서도 보이는 큰 무리 */
  KD.columns = function (S, g) {
    const M = S.M, r = S.r, big = g.v === 1, ang = r() * 6.28, cols = [];
    for (const c of [[0, 0, 1], [Math.cos(ang) * 11, Math.sin(ang) * 11, 0.55], [Math.cos(ang + 2.3) * 13, Math.sin(ang + 2.3) * 13, 0.42]]) {
      const n = Math.round((big ? 15 : 11) * (0.45 + c[2] * 0.55)), R = 0.72;
      for (let i = 0; i < n; i++) { const a = i * 2.4 + ang, d = R * 0.98 * Math.sqrt(i) * 1.02, x = S.x + c[0] + Math.cos(a) * d * 1.25, z = S.z + c[1] + Math.sin(a) * d; if (!W.free(x, z, 0.2) && !cols.length) continue; const h = Math.max(0.5, (big ? 5.6 : 3.4) * c[2] * (1 - (d / (R * Math.sqrt(n) * 1.5))) * (0.72 + r() * 0.5)); W.column(M, x, z, R * (0.9 + r() * 0.16), h, r() < 0.3 ? C.bas2 : C.bas, undefined, (r() - 0.5) * 0.12); cols.push(1); }
    }
    spots(S, 6, 17, 1.2, (x, z) => W.rock(M, r, x, z, 0.7 + r() * 0.6, 0.55 + r() * 0.7, 0.6 + r() * 0.5, C.bas));
    if (big) W.loot(S.x + Math.cos(ang + 0.8) * 5.4, S.z + Math.sin(ang + 0.8) * 5.4, 1);
    grass(S, 5, 12, 0.7);
  };
  /* 밭담: ㄱ자와 외줄이 어긋나게 놓이고, 틈으로 드나든다. 담 모퉁이에 돌무더기 */
  KD.walls = function (S, g) {
    const M = S.M, r = S.r, f = r() < 0.5 ? 1 : -1, o = { ruin: 0.16, gap: [[-1.1, 1.1]] }, x = S.x, z = S.z;
    W.wall(M, r, x, z - 7 * f, 17, true, 1.25, o); W.wall(M, r, x - 8.6 * f, z, 13, false, 1.2, { ruin: 0.2, gap: [[1.5, 3.7]] }); W.wall(M, r, x + 6.4 * f, z + 2.2 * f, 8, false, 1.35, {}); W.wall(M, r, x - 1.5 * f, z + 8.6 * f, 10, true, 1.1, { ruin: 0.25 });
    if (g.v) { W.wall(M, r, x + 13 * f, z - 1.5 * f, 9, true, 1.3, { gap: [[-0.4, 1.8]] }); W.wall(M, r, x - 13 * f, z + 9 * f, 7, false, 1.2, {}); }
    for (const q of [[8.7, -6.2], [-8, 7.2]]) W.rock(M, r, x + q[0] * f, z + q[1] * f, 0.95, 0.85, 0.8, C.dry);
    W.crate(M, x + 2.4 * f, z - 5.6 * f, 0.8, 0.7, C.old); if (g.v) W.loot(x + 3.8 * f, z - 5.4 * f); grass(S, 6, 12, 0.75);
  };
  KD.hay = function (S) {
    const M = S.M, r = S.r;
    spots(S, 7, 14, 1.4, (x, z, i) => { if (i % 3 === 0) W.stack(M, r, x, z, 1.3 + r() * 0.3, 2.7 + r() * 0.7); else { const al = r() < 0.5; W.bale(M, x, z, al, 0.78, 1.35); if (r() < 0.5) W.bale(M, x + (al ? 1.42 : 0.1), z + (al ? 0.1 : 1.42), al, 0.74, 1.3); } });
    /* 볏단을 걸어 말리던 시렁 */
    const a = [S.x - 3.2, W.gy(S.x - 3.2, S.z + 5) + 1.5, S.z + 5], b = [S.x + 3.2, W.gy(S.x + 3.2, S.z + 5) + 1.5, S.z + 5]; if (W.free(S.x, S.z + 5, 1)) { for (const p of [a, b]) W.post(M, p[0], p[2], 1.62, 0.07, C.wood); M.use(T.wood, 0, 0); W.rod(M, a, b, 0.05, 0.05, 4, C.wood); M.use(T.roof, 0, 0); for (let i = 0; i < 6; i++) { const X = a[0] + 0.7 + i * 0.96, y = W.gy(X, S.z + 5); M.box(X, y + 1.12, S.z + 5, 0.78, 0.95, 0.42, C.straw, 'tnswe', 0.7, 1); } W.solid(a[0], b[0], a[1] - 0.9, a[1] + 0.1, S.z + 4.8, S.z + 5.2, 'grass'); }
  };
  KD.logs = function (S, g) {
    const M = S.M, r = S.r, th = r() * 3.14;
    const la = W.log(M, r, S.x - 2, S.z - 3, th, 8.5, 0.52); W.log(M, r, S.x + 7, S.z + 5, th + 1.2, 6.5, 0.42, C.wood); if (g.v) W.log(M, r, S.x - 9, S.z + 6, th + 0.5, 7, 0.46);
    spots(S, 5, 15, 1.3, (x, z, i) => { if (i % 2) W.rock(M, r, x, z, 0.9 + r() * 0.5, 0.9 + r() * 0.6, 0.8 + r() * 0.4, C.moss); else { const y = W.gy(x, z); M.use(T.wood, 0, 0); const P = G.kit.pose(M, x, y, z, 0); P.cyl(0, 0, -0.2, 0.5, 0.4, 0.85, 8, C.dark, '', 0.7, 1); P.cyl(0, 0, 0.64, 0.4, 0.4, 0.015, 8, C.old, 't'); W.solid(x - 0.4, x + 0.4, y - 0.2, y + 0.65, z - 0.4, z + 0.4, 'wood'); } });
    if (g.v) W.loot(S.x - 2 + Math.cos(la) * 2.1, S.z - 3 - Math.sin(la) * 2.1); grass(S, 5, 11, 0.6, 0x5f6b3a);
  };
  KD.erratic = function (S) {
    const M = S.M, r = S.r;
    W.rock(M, r, S.x, S.z, 2.2 + r() * 0.7, 2.5 + r() * 0.9, 1.8 + r() * 0.6, C.bas2);
    spots(S, 7, 16, 1.4, (x, z, i, k) => { if (k < 0.3) return; W.rock(M, r, x, z, 0.8 + r() * 1.0, 0.8 + r() * 1.1, 0.8 + r() * 0.8, r() < 0.4 ? C.moss : C.bas); });
    grass(S, 6, 9, 0.7);
  };
  /* 다랑밭: 비탈을 가로지르는 축대 세 줄. 끝이 어긋나 있어 그 사이로 오르내린다 */
  KD.terrace = function (S) {
    const M = S.M, r = S.r, gx = W.gy(S.x + 6, S.z) - W.gy(S.x - 6, S.z), gz = W.gy(S.x, S.z + 6) - W.gy(S.x, S.z - 6), al = Math.abs(gz) > Math.abs(gx);
    for (let i = -1; i <= 1; i++) { const off = i * 6.6, sh = (i % 2 ? 1 : -1) * 3.2; W.wall(M, r, S.x + (al ? sh : off), S.z + (al ? off : sh), 15, al, 1.2, { ruin: 0.08, th: 0.8, col: C.bas2 }); }
    spots(S, 4, 13, 1.2, (x, z) => W.rock(M, r, x, z, 0.8, 0.8, 0.7, C.bas2)); W.loot(S.x + (al ? 1 : 3.4), S.z + (al ? 3.4 : 1));
  };
  /* 집 헐린 자리: 주춧돌과 무너진 벽 모서리, 혼자 남은 굴뚝, 아궁이 */
  KD.ruin = function (S) {
    const M = S.M, r = S.r, x = S.x, z = S.z, f = r() < 0.5 ? 1 : -1, o = (g2) => ({ ruin: 0.4, col: 0x8a8377, gap: g2, th: 0.5 });
    W.wall(M, r, x, z - 3.6, 9, true, 1.7, o([[1, 2.6]])); W.wall(M, r, x - 4.4, z, 6.8, false, 1.9, o()); W.wall(M, r, x + 4.4, z + 0.4, 6, false, 1.1, o()); W.wall(M, r, x - 2.6, z + 3.6, 3.6, true, 1.4, o());
    const cx = x - 3.2 * f, cz = z - 2.2, y = W.gy(cx, cz); M.use(T.brick, 0, 0); M.box(cx, y + 1.7, cz, 0.95, 3.8, 0.95, 0x8d5e49, 'tnswe', 0.75, 1); M.box(cx, y + 3.6, cz, 1.15, 0.22, 1.15, 0x7a5140, 'tnsweu'); W.solid(cx - 0.48, cx + 0.48, y - 0.2, y + 3.7, cz - 0.48, cz + 0.48); M.use(T.stone, 0, 0); M.box(cx + 0.95 * f, y + 0.25, cz, 1.0, 0.7, 1.05, C.bas, 'tnswe', 0.7, 1); W.solid(cx + 0.95 * f - 0.5, cx + 0.95 * f + 0.5, y - 0.1, y + 0.6, cz - 0.52, cz + 0.52);
    M.use(T.wood, 0, 0); W.rod(M, [x + 0.5, W.gy(x, z) + 0.1, z + 1.6], [x + 3.9, W.gy(x + 3.9, z) + 1.0, z - 0.6], 0.13, 0.12, 4, C.dark, 1, true); W.rod(M, [x + 0.8, W.gy(x, z) + 0.12, z - 1.2], [x + 2.4, W.gy(x + 2.4, z + 2) + 0.12, z + 1.9], 0.12, 0.11, 4, C.dark, 1, true);
    W.loot(x + 1.2 * f, z + 0.2); spots(S, 5, 15, 1.2, (X, Z) => W.rock(M, r, X, Z, 0.8 + r() * 0.5, 0.7 + r() * 0.7, 0.8, C.bas)); grass(S, 4, 9, 0.6);
  };
  /* 모래 언덕: 모래를 붙들어 두던 말뚝 줄과 끊어진 그물 */
  KD.dune = function (S) {
    const M = S.M, r = S.r, a = r() * 3.14, c = Math.cos(a), s = Math.sin(a);
    for (let j = -1; j <= 1; j += 2) { let pr = null; for (let i = 0; i < 7; i++) { const t = (i - 3) * 2.3, x = S.x + c * t - s * j * 6, z = S.z + s * t + c * j * 6, h = 0.95 + r() * 0.5; if (W.gy(x, z) < 0.7 || !W.free(x, z, 0.3)) { pr = null; continue; } W.post(M, x, z, h, 0.075, C.old, { dx: (r() - 0.5) * 0.25, dz: (r() - 0.5) * 0.25, n: 4 }); const q = [x, W.gy(x, z) + h * 0.86, z]; if (pr && r() < 0.8) { M.use(T.cloth, 0, 1); W.rope(M, pr, q, 0.12, 0.016, C.hemp, 3); const y0 = W.gy(x, z) + 0.05, y1 = W.gy(pr[0], pr[2]) + 0.05; if (i % 3 !== 1) { M.use(T.cloth, 0, 0); M.face([pr[0], y1, pr[2]], [x, y0, z], [q[0], q[1] - 0.1, q[2]], [pr[0], pr[1] - 0.1, pr[2]], G.kit.rgb(C.hemp), [0.6, 0.6, 0.9, 0.9], [-s, 0, c], true); W.solidRod([pr[0], (y0 + pr[1]) / 2, pr[2]], [x, (y0 + pr[1]) / 2, z], 0.42, 'cloth', 1); for (const b of G.boxes.slice(-2)) if (b.sf === 'cloth') b.thin = true; } } pr = q; } }
    spots(S, 5, 18, 1.2, (x, z) => W.rock(M, r, x, z, 0.7 + r() * 0.7, 0.6 + r() * 0.6, 0.7, C.bas2)); grass(S, 14, 17, 0.95, 0xa39a62);
  };
  /* 도랑: 가운데 널다리(그 밑으로 기어 지난다), 물막이 나무 문, 둑 위의 짚단과 돌 */
  KD.ditch = function (S, g) {
    const q = g.q, al = q[2], M = S.M, r = S.r, at = (s, d) => (al ? [q[0] + s, q[1] + d] : [q[0] + d, q[1] + s]);
    const p = at(4, 0), a = at(4, -3.1), b = at(4, 3.1), y = Math.max(W.gy(a[0], a[1]), W.gy(b[0], b[1])) + 0.06; M.use(T.wood, 0, 0);
    for (let i = 0; i < 4; i++) { const o = (i - 1.5) * 0.36; M.box(p[0] + (al ? o : 0), y + (i % 2) * 0.012, p[1] + (al ? 0 : o), al ? 0.33 : 6.8, 0.09, al ? 6.8 : 0.33, i % 2 ? C.old : C.wood, 'tnsweu', 0.9, 1); }
    W.solid(p[0] - (al ? 0.72 : 3.4), p[0] + (al ? 0.72 : 3.4), y - 0.05, y + 0.05, p[1] - (al ? 3.4 : 0.72), p[1] + (al ? 3.4 : 0.72), 'wood');
    const w = at(-9, 0), wy = W.gy(w[0], w[1]); for (const e of [-0.95, 0.95]) { const c = at(-9, e); W.post(M, c[0], c[1], 1.7 - 0.0, 0.1, C.dark, { y: wy }); }
    M.use(T.wood, 0, 0); M.box(w[0], wy + 0.75, w[1], al ? 0.1 : 1.8, 0.95, al ? 1.8 : 0.1, C.old, 'tnswe', 0.7, 1); W.solid(w[0] - (al ? 0.08 : 0.9), w[0] + (al ? 0.08 : 0.9), wy + 0.27, wy + 1.22, w[1] - (al ? 0.9 : 0.08), w[1] + (al ? 0.9 : 0.08), 'wood');
    for (const e of [[-15, 4.6], [13, -4.8], [-3, -5.2], [19, 5]]) { const c = at(e[0], e[1]); if (!W.free(c[0], c[1], 1)) { r(); continue; } if (r() < 0.55) W.bale(M, c[0], c[1], !al, 0.76, 1.3); else W.rock(M, r, c[0], c[1], 1, 1, 0.8, C.bas2); }
    const c = at(-6.5, 0); W.loot(c[0], c[1]); M.fine(() => { for (let i = 0; i < 9; i++) { const d = at((r() - 0.5) * 40, (r() < 0.5 ? -1 : 1) * (2.6 + r())); W.tuft(M, r, d[0], d[1], 0.7, 0x7f8a45); } });
  };
})();
