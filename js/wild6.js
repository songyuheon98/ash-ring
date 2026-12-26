/* 잿빛 고리 · wild6 — 용암 굴의 벽과 지붕, 강의 징검돌, 짐승 길, 그리고 지도에 그리는 것(길·줄타기·굴·작은 자리) */
(function () {
  'use strict';
  const G = window.G, W = G.wilds, C = W.C, T = G.TEX, L = G.wildland, K = G.kit;

  /* ── 용암 굴 ── wild1이 판 골 위에 둥근 천장과 벽을 두르고 둔덕의 거죽을 덮는다. 안쪽으로 갈수록 어둡고 가운데는 조금 넓다. 양 끝이 트여 있어 건너편 빛이 보인다 */
  const RING = [[-1.95, -0.1], [-2.2, 1.15], [-1.85, 2.2], [-0.8, 2.85], [0.8, 2.85], [1.85, 2.2], [2.2, 1.15], [1.95, -0.1]], SK = [-9.4, -6.2, -3, 0, 0, 3, 6.2, 9.4], H = L.HALF;
  const wide = (s) => 1 + 0.6 * G.smooth(G.clamp(1 - Math.abs(s) / 7.5, 0, 1));
  for (const t of L.tubes) { const a = t.ax ? H + 14 : 11, b = t.ax ? 11 : H + 14; W.clear(t.x - a, t.x + a, t.z - b, t.z + b); for (const e of [-1, 1]) { const p = t.at(e * (H + 20), t.mid(e * (H + 20))); W.clear(p[0] - 7, p[0] + 7, p[1] - 7, p[1] + 7); } }
  function tube(t) {
    const at = (s, d, y) => { const p = t.at(s, d + t.mid(s)); return [p[0], y, p[1]]; }, n = 20, st = (H * 2) / n;
    W.job(t.x, t.z, 0, t.seed, (S) => {
      const M = S.M, r = S.r, rings = [], tops = [], dark = K.rgb(0x7a7168), crust = K.rgb(0x7d766a);
      for (let j = 0; j <= n; j++) {
        const s = -H + j * st, f = t.floor(s), w = wide(s), a = [], b = [], end = j === 0 || j === n;
        for (let i = 0; i < 8; i++) { const q = RING[i], jt = i === 0 || i === 7 ? 0 : 0.2; a.push(at(s + (end ? 0 : (r() - 0.5) * 0.5), q[0] * w + (r() - 0.5) * jt, f + q[1] * (1 + (w - 1) * 0.35) + (r() - 0.5) * jt)); }
        for (let i = 0; i < 8; i++) { const d = SK[i], y = t.top(s, d) + (Math.abs(d) > 9 ? -0.5 : 0.16 + (r() - 0.5) * 0.34); b.push(at(s, d, y)); }
        a.k = 0.2 + 0.78 * Math.exp(-(H - Math.abs(s)) / 4.6); rings.push(a); tops.push(b);
      }
      const side = (s) => { const p = at(s, 0, 0), q = at(s + 1, 0, 0); return [q[0] - p[0], 0, q[2] - p[2]]; };
      for (let j = 0; j < n; j++) {
        const A = rings[j], B = rings[j + 1], s = -H + (j + 0.5) * st, c = at(s, 0, t.floor(s) + 1.4);
        M.use(T.rock, 1, 0); for (let i = 0; i < 7; i++) { const m = [(A[i][0] + B[i + 1][0]) / 2, (A[i][1] + B[i + 1][1]) / 2, (A[i][2] + B[i + 1][2]) / 2]; M.face(A[i], A[i + 1], B[i + 1], B[i], dark, [A.k, A.k, B.k, B.k], [c[0] - m[0], c[1] - m[1], c[2] - m[2]]); }
        /* 바닥: 지형보다 3 cm 위에 어두운 흙을 깐다(지붕 밑인데 땅만 환한 것을 막는다) */
        const fl = (u) => { const w = wide(u) * 2.05, y = t.floor(u) + 0.035; return [at(u, -w, y), at(u, w, y)]; }, p = fl(-H + j * st), q = fl(-H + (j + 1) * st); M.use(T.dirt, 1, 0); M.face(p[0], p[1], q[1], q[0], K.rgb(0x7d7062), [A.k, A.k, B.k, B.k], [0, 1, 0]); M.use(T.rock, 0, 0);
        const a = tops[j], b = tops[j + 1]; for (let i = 0; i < 7; i++) if (i !== 3) M.face(a[i], a[i + 1], b[i + 1], b[i], crust, 0.86 + r() * 0.2, [0, 1, 0]);
      }
      for (const e of [0, n]) { const a = rings[e], b = tops[e], d = side(0), k = e ? 1 : -1; for (let i = 0; i < 7; i++) M.face(a[i], a[i + 1], b[i + 1], b[i], crust, [0.5, 0.5, 0.95, 0.95], [d[0] * k, 0, d[2] * k]); for (const i of [0, 7]) { const g = a[i], o = b[i], m = at(e ? H : -H, (i ? 1 : -1) * 9.4, t.floor(e ? H : -H) - 0.3); M.face(g, o, m, m, crust, 0.7, [d[0] * k, 0, d[2] * k]); } }
      /* 충돌 상자: 1.5 m 토막. 옆벽 둘씩과 천장 */
      const m = Math.round((H * 2) / 1.5), q = (H * 2) / m, bx = (s0, s1, d0, d1, y0, y1) => { const u = t.ax ? [t.x + s0, t.x + s1, t.z + d0, t.z + d1] : [t.x + d0, t.x + d1, t.z + s0, t.z + s1]; W.solid(u[0], u[1], y0, y1, u[2], u[3]); };
      for (let i = 0; i < m; i++) { const s0 = -H + i * q, s = s0 + q / 2, f = t.floor(s), c = t.mid(s), w = 1.98 * wide(s); for (const k of [-1, 1]) { const T1 = t.top(s, k * 3.4), T2 = t.top(s, k * 7); bx(s0, s0 + q, c + (k < 0 ? -4.7 : w), c + (k < 0 ? -w : 4.7), f - 1, T1); bx(s0, s0 + q, c + (k < 0 ? -8.8 : 4.7), c + (k < 0 ? -4.7 : 8.8), f - 1, T2); } bx(s0, s0 + q, c - w - 0.1, c + w + 0.1, f + 2.72, t.top(s, 0) + 0.05); }
      /* 어귀의 무너진 돌과 가운데의 숨긴 짐 */
      for (const e of [-1, 1]) for (const k of [-1, 1]) { const p = at(e * (H + 1.6 + r() * 2.4), k * (3.6 + r() * 0.8), 0); W.rock(M, r, p[0], p[2], 0.95 + r() * 0.4, 1.0 + r() * 0.7, 0.9 + r() * 0.3, C.bas, Math.min(W.gy(p[0] - 0.75, p[2]), W.gy(p[0] + 0.75, p[2]), W.gy(p[0], p[2] - 0.75), W.gy(p[0], p[2] + 0.75))); }      // 가파른 옆비탈에 걸치므로 가장 낮은 쪽 땅에 앉힌다(밑이 공중에 뜨지 않게)
      for (let i = 0; i < 4; i++) { const p = at(-13 + i * 9, (i % 2 ? 1 : -1) * 6.4, 0), y = t.top(-13 + i * 9, (i % 2 ? 1 : -1) * 6.4) + 0.05; W.rock(M, r, p[0], p[2], 0.9 + r() * 0.6, 0.8 + r() * 0.7, 0.9 + r() * 0.5, C.bas2, y); }
      const c = at(0.8, -2.35, 0), f = t.floor(0.8); W.crate(M, c[0], c[2], 0.8, 0.7, C.old, f); W.crate(M, c[0] + (t.ax ? 0.95 : 0), c[2] + (t.ax ? 0 : 0.95), 0.6, 0.5, C.wood, f); const l1 = at(-1.8, -2.2, 0), l2 = at(1.2, 2.2, 0); W.loot(l1[0], l1[2], 2); W.loot(l2[0], l2[2], 2);
    });
  }

  /* ── 징검돌 ── 강을 걸어서 건너는 두 곳. 돌과 돌 사이는 한 걸음이다 */
  L.steps = [338, 566];
  function stones(z0, n) {
    let a = null, b = null; for (let x = 250; x < 480; x += 0.5) { const w = G.heightAt(x, z0) < 0.3 && G.riverD(x, z0) < 6; if (w && a === null) a = x; if (w) b = x; }
    if (a === null || b - a > 60) return; L.steps[n] = [a, b, z0];
    W.job((a + b) / 2, z0, 0, 640 + n, (S) => { const c = Math.ceil((b - a + 2) / 1.45); for (let i = 0; i <= c; i++) { const x = a - 1 + ((b - a + 2) * i) / c, z = z0 + Math.sin(i * 0.9) * 0.45, R = 0.6 + S.r() * 0.12, g = Math.min(-0.2, G.heightAt(x, z)), P = K.pose(S.M, x, 0, z, i); S.M.use(T.stone, 0, 0); P.cyl(0, 0, Math.max(-1.2, g - 0.3), R * 1.15, R, 0.3 - Math.max(-1.2, g - 0.3), 7, i % 3 ? C.bas2 : C.dry, 't', 0.6, 1); const hx = Math.max(R * 0.88, (b - a + 2) / c / 2 + 0.01); W.solid(x - hx, x + hx, g - 0.5, 0.3, z - R * 0.88, z + R * 0.88);      /* 돌 사이 한 뼘 틈은 발이 건너간다: 상자를 서로 잇는다(안 그러면 걸을 때마다 틈으로 빠진다) */ } });
  }
  W.extra.push(() => { for (const t of L.tubes) tube(t); L.steps.slice().forEach(stones); });

  /* ── 짐승 길 ── 장소나 작은 자리를 잇는, 풀이 눌린 가는 길. 물을 건너지 않는다 */
  const at = (id) => { if (typeof id !== 'string') return id; const s = W.sites.find((q) => q.id === id) || G.poiById[id]; return s && [s.x, s.z]; }, tb = (i, e) => { const t = L.tubes[i], p = t.at(e * 34, t.mid(e * 34)); return [p[0], p[1]]; };
  const J = [['quarry', 'giants', 'stones'], ['hut', 'geo'], ['hut', 'spring', 'bunker'], ['village', 'glider', 'well', 'scrap'], ['village', 'swing', 'town'], ['farm', 'bus'], ['farm', 'cart', 'hives', 'grove'], ['school', 'stage', 'shrine', 'chapel'], ['lodge', 'picnic', 'station', 'screen'], ['ferryp', 'inn'], ['camp', 'sheep', 'ranch', 'kite'], ['harbor', 'pump'], ['depot', 'truck', 'green'], ['nets', 'tanks'], ['light', 'kiln', 'radar'], ['weather', 'markN'], ['ferryp', 'markSE'], ['well', 'markSW', 'racks'], ['pump', 'markE'], ['markNE', 'nets'], ['radar', 'tower', 'north', 'stay'], ['weather', 'mine'], ['hot', 'dolmen', 'cabin'], ['battery', 'arch', 'dock'], ['scrap', 'mound', 'port'], ['wind', 'pots', 'port'], ['dive', 'racks', 'fort', 'warm'], ['dome', 'buoy'],
    ['quarry', tb(1, 1)], [tb(1, -1), 'giants'], ['bunker', tb(0, 1)], [tb(0, -1), 'stay'], ['tanks', tb(2, 1)], [tb(2, -1), 'cabin']];
  J.forEach((j, n) => {
    const r = G.mulberry(5200 + n); let run = [];
    for (let i = 0; i < j.length - 1; i++) {
      const a = at(j[i]), b = at(j[i + 1]); if (!a || !b) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(3, Math.round(l / 9)), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, w1 = (r() - 0.5) * 22, w2 = (r() - 0.5) * 14;
      for (let k = 0; k <= m; k++) { const t = k / m, o = Math.sin(t * Math.PI) * w1 + Math.sin(t * Math.PI * 3) * w2 * 0.5, x = a[0] + (b[0] - a[0]) * t + nx * o, z = a[1] + (b[1] - a[1]) * t + nz * o; if (G.heightAt(x, z) < 0.7) { if (run.length > 2) W.trails.push(run); run = []; } else run.push([x, z]); }
    }
    if (run.length > 2) W.trails.push(run);
  });

  /* ── 지도 ── 모양으로 가린다: 가는 점선 = 오솔길, 끝에 화살촉이 달린 실선 = 줄타기(아래쪽을 가리킨다), 굵은 이중선 양 끝의 반원 = 굴, 마름모 = 작은 자리, 뾰족한 세모 = 멀리서 보이는 표지 */
  G.on('chart', (g, M, k) => {
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = 'rgba(92,70,44,0.75)'; g.lineWidth = Math.max(0.8, 0.9 * k); g.setLineDash([Math.max(2.5, 3.2 * k), Math.max(2.5, 3 * k)]);
    for (const t of W.trails) { g.beginPath(); t.forEach((p, i) => (i ? g.lineTo(M(p[0]), M(p[1])) : g.moveTo(M(p[0]), M(p[1])))); g.stroke(); } g.setLineDash([]);
    for (const t of L.tubes) { const p = t.at(-H, t.mid(-H)), q = t.at(H, t.mid(H)), a = Math.atan2(M(q[1]) - M(p[1]), M(q[0]) - M(p[0])); for (const z of [[Math.max(4, 6 * k), '#2c2a28'], [Math.max(2, 3.2 * k), '#8d857a']]) { g.strokeStyle = z[1]; g.lineWidth = z[0]; g.beginPath(); for (let s = -H; s <= H; s += 4.6) { const c = t.at(s, t.mid(s)); if (s === -H) g.moveTo(M(c[0]), M(c[1])); else g.lineTo(M(c[0]), M(c[1])); } g.stroke(); } g.strokeStyle = '#2c2a28'; g.lineWidth = Math.max(1, 1.2 * k); const R = Math.max(3.5, 5 * k); g.beginPath(); g.arc(M(p[0]), M(p[1]), R, a + 1.57, a + 4.71); g.stroke(); g.beginPath(); g.arc(M(q[0]), M(q[1]), R, a - 1.57, a + 1.57); g.stroke(); }
    for (const s of L.steps) if (s.length) { g.fillStyle = '#e6dcc2'; g.strokeStyle = '#4a4238'; g.lineWidth = 0.7; for (let x = s[0]; x <= s[1]; x += Math.max(3.4, 3 / k)) { g.beginPath(); g.arc(M(x), M(s[2]), Math.max(1.1, 0.9 * k), 0, 6.2832); g.fill(); g.stroke(); } }
    for (const s of G.slides ? G.slides.list : []) { const x0 = M(s.ax), y0 = M(s.az), x1 = M(s.bx), y1 = M(s.bz), a = Math.atan2(y1 - y0, x1 - x0), R = Math.max(4.5, 4.5 * k); for (const z of [[Math.max(2.6, 2.2 * k), 'rgba(255,250,235,0.85)'], [Math.max(1.1, 0.9 * k), '#1f2a30']]) { g.strokeStyle = z[1]; g.lineWidth = z[0]; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.moveTo(x1 - Math.cos(a - 0.45) * R * 1.7, y1 - Math.sin(a - 0.45) * R * 1.7); g.lineTo(x1, y1); g.lineTo(x1 - Math.cos(a + 0.45) * R * 1.7, y1 - Math.sin(a + 0.45) * R * 1.7); g.stroke(); } g.fillStyle = '#1f2a30'; g.beginPath(); g.rect(x0 - R * 0.45, y0 - R * 0.45, R * 0.9, R * 0.9); g.fill(); }
    for (const s of W.sites) { const x = M(s.x), y = M(s.z), big = s.mark || s.id === 'giants', R = Math.max(2.4, 2.2 * k) * (big ? 1.7 : 1); g.beginPath(); if (big) { g.moveTo(x, y - R * 1.3); g.lineTo(x + R * 0.8, y + R * 0.6); g.lineTo(x - R * 0.8, y + R * 0.6); } else { g.moveTo(x, y - R); g.lineTo(x + R, y); g.lineTo(x, y + R); g.lineTo(x - R, y); } g.closePath(); g.fillStyle = '#f0e4c0'; g.fill(); g.lineWidth = Math.max(0.8, 0.5 * k); g.strokeStyle = '#33291d'; g.stroke(); if (k > 1.6) { g.font = '600 ' + Math.round(Math.min(15, 5.2 * k)) + 'px sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(245,238,220,0.85)'; g.strokeText(s.name, x, y - R * 1.7); g.fillStyle = '#33291d'; g.fillText(s.name, x, y - R * 1.7); } }
  });
})();
