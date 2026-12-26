/* 잿빛 고리 · places11c — 언덕 위의 재오름 천문대와, 모래톱으로 이어진 물새 섬.
   천문대: 두 층 본관 옥상에 반쯤 열린 큰 돔(안에 망원경과 한 바퀴 도는 난간 길), 두 층 방문자 센터, 해시계 마당, 오솔길을 따라 늘어선 행성 푯돌, 서쪽 등성이의 작은 전파 접시.
   물새 섬: 새를 보던 관찰소, 돌로 쌓은 신호탑, 바람막이 돌담, 부서진 거룻배, 벼랑 밑에 흙을 덮어 숨긴 창고 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, IRON = 0x3a4045, WOOD = 0x8a6a48, NIGHT = '#1a2440', BRASS = '#d9b25a';

  G.on('groundmask', (g, P, k) => {
    const D = G.poiById.dome, S = G.poiById.islet;
    if (D) { G.pave11(g, P, k, D.x - 10, D.x + 7, D.z - 11, D.z + 2, 'rgb(0,0,200)'); G.pave11(g, P, k, D.x + 7, D.x + 18, D.z - 3, D.z + 9, 'rgb(0,0,200)'); }
    if (S) { g.filter = 'none'; g.strokeStyle = 'rgb(150,0,0)'; g.lineWidth = 2.2 * k; g.beginPath(); [[-62, 11], [-50, 9], [-40, 12], [-30, 7], [-20, 4], [-14, 0.8], [-6, 0.3]].forEach((q, i) => (i ? g.lineTo(P(S.x + q[0]), P(S.z + q[1])) : g.moveTo(P(S.x + q[0]), P(S.z + q[1])))); g.stroke(); g.fillStyle = 'rgb(165,0,0)'; g.fillRect(P(S.x - 24), P(S.z + 65), 10 * k, 6.4 * k); g.beginPath(); [[-15, 68], [-12, 72], [-12.6, 64], [-10, 54], [-7.6, 44], [-7, 34], [-4.4, 24], [-2, 15.4]].forEach((q, i) => (i ? g.lineTo(P(S.x + q[0]), P(S.z + q[1])) : g.moveTo(P(S.x + q[0]), P(S.z + q[1])))); g.lineWidth = 1.7 * k; g.stroke(); }
    g.filter = 'none';
  });
  G.on('chart', (g, M, k) => {
    const D = G.poiById.dome; if (!D) return;
    g.fillStyle = 'rgba(226,222,208,0.95)'; g.strokeStyle = 'rgba(40,52,80,0.9)'; g.lineWidth = Math.max(1, 0.9 * k); g.beginPath(); g.arc(M(D.x - 1), M(D.z + 9), 6.2 * k, 0, 6.2832); g.fill(); g.stroke();
  });

  /* 공: 위도 m줄 경도 n칸 */
  const ball = (K, x, y, z, r, c, n, m) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = (a, b) => { const t = (a / n) * 6.28319, u = (b / m) * 3.14159; return [x + Math.sin(u) * Math.cos(t) * r, y + Math.cos(u) * r, z + Math.sin(u) * Math.sin(t) * r]; }; K.q(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), typeof c === 'function' ? c(i, j) : c); } };
  /* 땅을 따라 놓은 디딤돌 길(그림만) */
  const stones = (K, pts, w) => { const r = K.r, p = G.tex(T.stone); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.78); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t + (r() - 0.5) * 0.24, z = a[1] + (b[1] - a[1]) * t + (r() - 0.5) * 0.24; K.v(x, K.gy(x, z) - 0.22, z, w * (0.75 + r() * 0.3), 0.255 + (k % 2) * 0.02 + r() * 0.008, 0.5 + r() * 0.14, k % 2 ? 0x7d786e : 0x8a857a); } } G.tex(p); };

  /* 모난 바위: 아래가 넓고 위가 기운 덩이. 막는 상자는 하나 */
  const rock = (K, x, z, w, h, d, c) => {
    const r = K.r, p = G.tex(T.rock), g = Math.min(K.gy(x - w / 3, z), K.gy(x + w / 3, z), K.gy(x, z - d / 3), K.gy(x, z + d / 3)), n = 7, a0 = r() * 6.28, L = [[1.0, -0.35], [0.98, 0.42], [0.6, 1.0]], k = [], sh = (f) => G.shade11(c, f);
    for (let i = 0; i < n; i++) k.push(0.82 + r() * 0.34); const pt = (i, j) => { const a = a0 + ((i % n) / n) * 6.28319, q = k[(i + j) % n] * L[j][0]; return [x + Math.cos(a) * w * 0.55 * q + (j === 2 ? 0.12 : 0), g + h * L[j][1] * (j === 2 ? 0.86 + 0.24 * k[i % n] - 0.1 : 1), z + Math.sin(a) * d * 0.55 * q]; };
    for (let i = 0; i < n; i++) { K.q(pt(i + 1, 0), pt(i, 0), pt(i, 1), pt(i + 1, 1), sh(0.8 + (i % 3) * 0.08), true); K.q(pt(i + 1, 1), pt(i, 1), pt(i, 2), pt(i + 1, 2), sh(0.95 + (i % 2) * 0.12), true); }
    for (let i = 0; i < 3; i++) K.q(pt(0, 2), pt(i * 2 + 1, 2), pt(i * 2 + 2, 2), pt(Math.min(i * 2 + 3, n), 2), sh(1.18), true);
    K.solid(x - w * 0.44, x + w * 0.44, g - 0.4, g + h * 0.95, z - d * 0.44, z + d * 0.44); G.tex(p);
  };

  /* ══ 재오름 천문대 ══ */
  G.place(function () {
    const P = G.poiById.dome; if (!P) return;
    const K = G.kit11(P), prev = G.tex(T.plaster), cx = -1, cz = 9, WH = 0xe0dccf;

    /* 본관: 북쪽 정문, 동쪽 문. 층계는 남쪽 벽을 따라 옥상까지 */
    const ob = K.bld({ x: cx, z: cz, w: 17, d: 14.4, n: 2, h: 3.3, wall: WH, base: 0x8d8a80, trim: 0x3d4c6c, floor: 0x7c7a76, doors: [{ s: 'n', c: 0, w: 2.2, h: 2.5 }, { s: 'e', c: -3, w: 1.5 }, { s: 'w', c: -2.6, w: 1.4 }], win: { w: 1.2, h: 1.5, sill: 0.9, gap: 3.2, sides: 'nwe' }, stair: 'sw', loot: 2, use: ['office', 'school'], roofC: 0x6c6f74, pentC: 0xc9c5b8, extras: false });
    const RY = ob.top - P.y;
    G.tex(T.concrete); for (const s of [-1, 1]) K.b(cx + s * 1.75, 0, cz - 8.3, 0.36, 2.9, 0.36, 0xcfcabb); K.slab(cx, 3.12, cz - 8.0, 4.6, 2.2, 0.24, 0x3d4c6c, 0xd9d3c4); K.board('재오름 천문대', cx, 3.72, cz - 8.6, 'n', 4.2, 0.8, { bg: NIGHT, fg: '#f2ead0', edge: BRASS });
    K.inside(() => {                                          // 1층 전시실: 태양계 모형, 별자리 벽, 운석
      const f = ob.y - P.y + 0.06; G.tex(T.plaster); K.b(cx + 3.6, f, cz + 1.2, 2.2, 0.9, 2.2, 0x2a3350); ball(K, cx + 3.6, f + 1.44, cz + 1.2, 0.36, 0xe0a83a, 8, 4); for (const q of [[0.7, 0.2, 0.1, 0x9a9890], [-0.5, 0.75, 0.13, 0xb8703a], [-0.9, -0.5, 0.17, 0x4a7aa8]]) ball(K, cx + 3.6 + q[0], f + 1.4, cz + 1.2 + q[1], q[2], q[3], 6, 3);
      K.b(cx - 0.4, f, cz + 1.6, 1.3, 0.8, 1.3, 0x4a4640); G.tex(T.rock); K.b(cx - 0.4, f + 0.8, cz + 1.6, 0.62, 0.5, 0.54, 0x2f2b28); K.sign('하늘에서 온 돌 · 만져 보세요', cx - 0.4, f + 0.44, cz + 0.94, 'n', 1.2, 0.26, { bg: '#1a2440', wear: 0.4 });
      /* 별 방: 북서쪽 구석의 어두운 방. 가운데 별 비추는 기계, 둘레에 걸상 */
      G.tex(T.plaster); const wx = P.x + cx, wz = P.z + cz, wy = P.y + f, hh = 3.0; G.wall(false, wx - 2.3, wz - 7.0, wz + 0.4, wy, hh, [{ s: wz - 4.0, w: 1.4, y0: 0, y1: 2.2 }], 0x28324e); G.wall(true, wz + 0.4, wx - 8.3, wx - 2.15, wy, hh, [{ s: wx - 5.6, w: 1.3, y0: 0, y1: 2.2 }], 0x28324e);
      G.tex(T.sheet11); K.cyl(cx - 5.6, f, cz - 3.6, 0.3, 0.2, 0.9, 8, 0x3a4045, true); ball(K, cx - 5.6, f + 1.25, cz - 3.6, 0.36, 0x23282b, 8, 5); G.tex(T.wood); for (const q of [[-7.4, -5.6, 1.6, 0.5], [-4.2, -5.9, 1.6, 0.5], [-7.6, -0.9, 1.4, 0.5]]) K.b(cx + q[0], f, cz + q[1], q[2], 0.45, q[3], WOOD); K.sign('별 방', cx - 2.12, f + 2.45, cz - 3.3, 'e', 1.2, 0.34, { bg: NIGHT, fg: '#f2ead0' });
      G.tex(T.plaster); G.ceil(wx - 5.4, wy + 2.96, wz - 3.3, 5.9, 7.3, 0x121a30); { const r = G.mulberry(4242); for (let i = 0; i < 34; i++) { const s = i % 7 ? 0.05 : 0.11; G.ceil(wx - 8.0 + r() * 5.4, wy + 2.94, wz - 6.7 + r() * 6.8, s, s, 0xfff6d2); } }      // 천장의 별
      /* 표 파는 곳과 진열장 */
      G.tex(T.wood); K.b(cx + 4.4, f, cz - 5.2, 2.8, 1.05, 0.7, WOOD); K.v(cx + 4.4, f + 1.05, cz - 5.2, 2.9, 0.05, 0.8, 0x3d4c6c); K.b(cx + 5.0, f, cz + 5.6, 2.4, 1.0, 0.8, 0x4a4640); K.v(cx + 4.6, f + 1.0, cz + 5.6, 0.3, 0.34, 0.3, 0xc9a03a); K.v(cx + 5.5, f + 1.0, cz + 5.6, 0.5, 0.2, 0.34, 0x7a4a34); K.sign('봄 · 여름 · 가을 · 겨울\n섬에서 보는 별자리', cx - 2.12, f + 1.65, cz - 1.1, 'e', 2.6, 1.1, { bg: NIGHT, fg: '#e8dca8', sub: 0.6, wear: 0.4 });
    });
    /* 돔: 벽(높이 2.5) 위에 반구. 남동쪽 하늘로 트인 틈, 옆으로 밀려난 덧문 */
    const R = 6.0, N = 24, M = 7, DH = 2.5, SL = (k) => k >= 2 && k <= 4, ox = cx, oz = cz - 0.9, at = (k, r, y) => { const a = (k / N) * 6.28319; return [ox + Math.cos(a) * r, y, oz + Math.sin(a) * r]; };      // k는 동쪽에서 남쪽으로 돈다: 2~4칸이 남동쪽
    const DOOR = (k) => k === 17 || k === 18 || k === 0 || k === 23 || k === 11 || k === 12;                                           // 북·동·서 문
    G.tex(T.plaster);
    for (let k = 0; k < N; k++) {
      const a = at(k, R, 0), b = at(k + 1, R, 0), lo = DOOR(k) ? 2.1 : 0; K.q([b[0], RY + lo, b[2]], [a[0], RY + lo, a[2]], [a[0], RY + DH, a[2]], [b[0], RY + DH, b[2]], k % 2 ? WH : 0xd8d3c4, true);
      const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), z0 = Math.min(a[2], b[2]), z1 = Math.max(a[2], b[2]); K.solid(x0 - 0.05, x1 + 0.05, RY + lo, RY + DH, z0 - 0.05, z1 + 0.05);
    }
    for (let k = 0; k < N; k++) { const a = at(k, R + 0.22, 0), b = at(k + 1, R + 0.22, 0); K.q([b[0], RY + DH - 0.16, b[2]], [a[0], RY + DH - 0.16, a[2]], [a[0], RY + DH + 0.2, a[2]], [b[0], RY + DH + 0.2, b[2]], 0x3d4c6c, true); const c = at(k, R - 0.1, 0), d = at(k + 1, R - 0.1, 0); K.q([a[0], RY + DH + 0.2, a[2]], [c[0], RY + DH + 0.2, c[2]], [d[0], RY + DH + 0.2, d[2]], [b[0], RY + DH + 0.2, b[2]], 0x3d4c6c, true); }      // 돔이 구르는 테
    G.tex(T.sheet11); const dy = RY + DH + 0.1, pt = (k, j, r) => { const u = (j / M) * 1.5708, a = (k / N) * 6.28319; return [ox + Math.cos(a) * Math.cos(u) * r, dy + Math.sin(u) * r * 1.02, oz + Math.sin(a) * Math.cos(u) * r]; };
    for (let j = 0; j < M; j++) for (let k = 0; k < N; k++) {
      if (SL(k)) continue; if (j === M - 1 && k >= 13 && k <= 17) continue;                          // 틈은 꼭대기를 조금 넘어간다
      if ((k === 8 && j === 2) || (k === 9 && j === 2) || (k === 20 && j === 4)) continue;                                           // 폭풍에 떨어져 나간 판
      const c = (k + j * 3) % 11 === 4 ? 0xb8a48c : k % 2 ? 0xd6d2c6 : 0xe2ded2; K.q(pt(k + 1, j, R), pt(k, j, R), pt(k, j + 1, R), pt(k + 1, j + 1, R), c, true);
    }
    for (let j = 0; j < M - 1; j++) for (let k = 5; k < 8; k++) K.q(pt(k + 1.1, j, R + 0.24), pt(k + 0.1, j, R + 0.24), pt(k + 0.1, j + 1, R + 0.24), pt(k + 1.1, j + 1, R + 0.24), k === 6 ? 0x4a5a7c : 0x56678a, true);      // 옆으로 밀어 둔 덧문(짙은 파랑)
    for (const k of [2, 5]) for (let j = 0; j < M; j++) K.q(pt(k - 0.12, j, R + 0.1), pt(k + 0.12, j, R + 0.1), pt(k + 0.12, j + 1, R + 0.1), pt(k - 0.12, j + 1, R + 0.1), 0x3d4c6c, true);      // 틈 가장자리 레일
    for (let j = 0; j < 4; j++) for (let k = 0; k < 12; k++) { if (k === 1 || (k === 2 && j < 4)) continue; const a = pt(k * 2, j, R), b = pt(k * 2 + 2, j, R), c = pt(k * 2, j + 1, R), d = pt(k * 2 + 2, j + 1, R), xs = [a[0], b[0], c[0], d[0]], zs = [a[2], b[2], c[2], d[2]]; K.solid(Math.min(...xs), Math.max(...xs), a[1], c[1], Math.min(...zs), Math.max(...zs)); }
    K.solid(ox - 2.6, ox + 1.2, dy + R * 0.8, dy + R * 1.02, oz - 2.4, oz + 0.4);
    /* 망원경: 기둥, 갈퀴 받침, 굵은 통이 틈을 겨눈다. 둘레를 도는 낮은 관측 마루 */
    { const TY = RY + 2.5, d = [Math.cos(0.92) * 0.72, 0.69, Math.sin(0.92) * 0.72], q = (t, s) => [ox + d[0] * t + (s || 0) * -Math.sin(0.92), TY + d[1] * t, oz + d[2] * t + (s || 0) * Math.cos(0.92)];
      G.tex(T.concrete); K.b(ox, RY, oz, 1.5, 1.1, 1.5, 0x8d8a80); G.tex(T.sheet11); K.b(ox, RY + 1.1, oz, 0.9, 0.7, 0.9, 0x3d4c6c); for (const s of [-1, 1]) K.tube([ox, RY + 1.7, oz], q(0, s * 0.78), 0.2, 0.17, 6, 0x3d4c6c);
      K.tube(q(-2.0), q(2.5), 0.62, 0.62, 12, 0xe8e4d8, 1); K.tube(q(2.5), q(3.3), 0.7, 0.7, 12, 0x3d4c6c, 0, true); K.tube(q(-2.5), q(-2.0), 0.3, 0.5, 8, IRON, 1); K.tube(q(-1.7, 0.78), q(0.6, 0.78), 0.1, 0.12, 6, 0xc9a03a, 3); for (const t of [-0.5, 0.9]) K.tube(q(t), q(t + 0.14), 0.68, 0.68, 12, 0xc9a03a, 3);
      K.solid(ox - 0.75, ox + 0.75, RY + 1.1, RY + 3.0, oz - 0.75, oz + 0.75); for (const t of [-1.6, 1.6, 2.7]) { const c = q(t); K.solid(c[0] - 0.5, c[0] + 0.5, c[1] - 0.5, c[1] + 0.5, c[2] - 0.5, c[2] + 0.5); }
      G.tex(T.wood); for (const s of [[ox - 3.6, oz - 1.0, 1.9, 5.4], [ox - 0.4, oz - 3.9, 6.0, 1.5]]) { K.b(s[0], RY, s[1], s[2], 0.36, s[3], 0x6e553a); }                                            // 관측 마루 한 단
      G.tex(T.sheet11); K.b(ox - 3.9, RY + 0.36, oz + 0.8, 0.8, 0.8, 1.8, 0x4f5a60); K.v(ox - 3.8, RY + 1.16, oz + 0.8, 0.4, 0.36, 1.3, 0x23282b); K.b(ox + 1.7, RY + 0.36, oz - 4.0, 1.5, 0.76, 0.7, WOOD); K.b(ox - 1.6, RY + 0.36, oz - 1.9, 0.5, 0.42, 0.5, 0x7a4a34); K.b(ox + 3.8, RY, oz + 2.3, 1.0, 1.05, 0.8, 0x4f5a60);
      K.loot(ox - 2.6, oz + 2.4, 3, RY); K.loot(ox + 2.8, oz - 1.4, 2, RY); K.loot(ox - 1.9, oz - 3.8, 2, RY + 0.36); }
    G.tex(T.sheet11); K.b(cx + 7.4, RY, cz + 6.0, 0.9, 1.0, 0.9, 0xc9cdc9); K.b(cx - 7.4, RY, cz - 6.2, 0.9, 1.0, 0.9, 0xc9cdc9); K.loot(cx + 7.3, cz + 3.6, 0, RY);

    /* 별자리 마당: 바닥에 그린 별과 이은 선 */
    const star = [[-9.0, -7.4], [-7.0, -9.0], [-4.8, -8.0], [-2.8, -8.8], [-0.8, -6.4], [1.7, -7.4], [1.0, -4.2], [-2.4, -4.0]];
    star.forEach((s, i) => { K.paint('★', s[0], s[1], 0.8, 0.8, i * 0.7, { fg: '#efe6c0' }); if (i) { const a = star[i - 1], dx = s[0] - a[0], dz = s[1] - a[1], l = Math.hypot(dx, dz); K.paint('white', (s[0] + a[0]) / 2, (s[1] + a[1]) / 2, l - 1.1, 0.1, Math.atan2(dz, dx)); } }); K.paint('국자별', -5.0, -6.0, 2.4, 0.8, 0.2, { fg: '#efe6c0' });

    /* ── 방문자 센터 ── 두 층, 짙은 박공지붕 */
    const vc = K.bld({ x: 8.3, z: -9.0, w: 10.8, d: 7.4, n: 2, h: 3, wall: 0xc9c0aa, base: 0x6f6a62, trim: 0x3d4c6c, tex: T.plaster, roof: 'gable', roofC: 0x36425e, shop: 's', doors: [{ s: 's', c: -3.4, w: 1.6 }, { s: 'w', c: 1.4, w: 1.4 }, { s: 'e', c: 1.2, w: 1.4 }], win: { sides: 'nsew' }, stair: 'ne', loot: 1, split: true, use: ['shop', 'office'] }); void vc;
    K.board('방문자 센터', 9.7, 3.05 + (vc.y - P.y) - 0.1, -5.25, 's', 3.2, 0.55, { bg: NIGHT, fg: '#f2ead0' }); K.post('관측 시간\n해 진 뒤 ~ 자정\n흐린 날은 쉽니다', 1.6, -14.2, 'w', 1.7, 1.15, { bg: NIGHT, fg: '#f2ead0', sub: 0.72 });
    G.tex(T.wood); for (const q of [[6.2, -3.6, true], [12.4, -3.4, true]]) { const g = K.gy(q[0], q[1]); K.b(q[0], g, q[1], 1.9, 0.45, 0.5, WOOD); K.v(q[0], g + 0.45, q[1] - 0.24, 1.9, 0.45, 0.07, WOOD); }

    /* ── 해시계 마당 ── 동쪽 등성이에 얹은 돌 단. 야적장과 활주로가 내려다보인다 */
    const ty = 2.7, sx = 23.6, sz = 4.6; G.plat(P.x + sx, P.z + sz, 8.0, 10, P.y + ty, 0x8a857a, T.stone); G.steps(P.x + 19.6 - 0.34 * 11, P.z + sz, 'e', P.y - 0.05, P.y + ty, 2.6, 0x8f8a7e);
    G.tex(T.stone); for (const s of [-1, 1]) { K.b(sx, ty, sz + s * 4.8, 8, 0.95, 0.4, 0x6f6a62); K.b(sx - 3.8, ty, sz + s * 3.25, 0.4, 0.95, 2.7, 0x6f6a62); K.b(sx + 3.8, ty, sz + s * 3.4, 0.4, 0.95, 2.4, 0x6f6a62); K.b(18.0, 0, sz + s * 1.62, 3.4, 1.5, 0.36, 0x6f6a62); }
    K.v(sx, ty + 0.95, sz - 4.8, 8.1, 0.08, 0.5, 0xa39e92); K.v(sx, ty + 0.95, sz + 4.8, 8.1, 0.08, 0.5, 0xa39e92);
    K.cyl(sx + 0.2, ty, sz, 1.75, 1.6, 0.42, 16, 0xb8b2a2); K.solid(sx - 1.3, sx + 1.7, ty, ty + 0.42, sz - 1.5, sz + 1.5); G.tex(T.sheet11); K.q([sx - 0.9, ty + 0.42, sz - 0.03], [sx + 1.1, ty + 0.42, sz - 0.03], [sx + 1.1, ty + 1.9, sz - 0.03], [sx + 1.05, ty + 1.9, sz - 0.03], 0xb8923a, true); K.q([sx - 0.9, ty + 0.42, sz + 0.03], [sx + 1.1, ty + 0.42, sz + 0.03], [sx + 1.1, ty + 1.9, sz + 0.03], [sx + 1.05, ty + 1.9, sz + 0.03], 0xb8923a, true); K.solid(sx + 0.3, sx + 1.1, ty + 0.4, ty + 1.7, sz - 0.05, sz + 0.05);
    for (let i = 0; i < 7; i++) { const a = -1.1 + i * 0.37, r = 1.28; K.paint(['여섯', '여덟', '열', '낮', '둘', '넷', '여섯 '][i], sx + 0.2 - Math.cos(a) * r, sz + Math.sin(a) * r, 0.42, 0.24, -Math.PI / 2 - a, { y: ty + 0.42, fg: '#3a3428' }); }
    for (const z of [sz - 3.2, sz + 3.2]) { G.tex(T.sheet11); K.v(sx + 3.1, ty, z, 0.12, 1.15, 0.12, IRON); K.b(sx + 3.1, ty + 1.15, z, 0.5, 0.26, 0.3, 0x3d5a78); G.tex(T.wood); K.b(sx - 2.4, ty, z, 0.5, 0.45, 1.9, WOOD); } K.loot(sx - 1.8, sz + 3.4, 2); K.loot(20.4, 13.4, 0);

    /* ── 서쪽 등성이의 전파 접시와 발전기 움막 ── */
    stones(K, [[-11, 1], [-17, 1.6], [-22, 2.8], [-25.4, 3.2]], 1.3); const gx = -28, gz = 1.6, gg = K.gy(gx, gz);
    G.tex(T.concrete); K.b(gx, gg - 0.8, gz, 2.4, 1.2, 2.4, 0x8d8a80); G.tex(T.sheet11); K.cyl(gx, gg + 0.4, gz, 0.34, 0.26, 2.0, 8, 0x5b6164, true); K.tube([gx, gg + 2.4, gz], [gx - 0.55, gg + 2.95, gz + 0.2], 0.24, 0.24, 6, 0x5b6164, 3); K.tube([gx - 0.4, gg + 2.8, gz + 0.15], [gx - 1.25, gg + 3.65, gz + 0.45], 0.4, 2.0, 14, 0xe2ded2, 1, true); for (const s of [-1, 0, 1]) K.tube([gx - 1.1 + s * 0.9, gg + 3.4 - Math.abs(s) * 0.5 + (s > 0 ? 1.1 : 0), gz + 0.4 + s * 0.9], [gx - 2.1, gg + 4.4, gz + 0.75], 0.04, 0.04, 4, IRON); K.b(gx - 2.1, gg + 4.3, gz + 0.75, 0.26, 0.26, 0.26, 0x3d4c6c, false); K.solid(gx - 1.6, gx, gg + 2.6, gg + 4.2, gz - 1, gz + 1.6);
    G.house(P.x - 26.4, P.z + 9.4, 4.2, 3.6, 2.6, 'n', 0x8f8a7c, 0x4f5a60, 1.2, 2.1, T.stone); K.sign('전파실', -25.0, 1.9 + K.gy(-26.4, 9.4), 7.45, 'n', 0.9, 0.34, { bg: NIGHT }); K.bags(-24.2, -3.6, 3, false); K.loot(-26.6, 5.0, 2); K.drums(-23.4, 11.6, [[0, 0], [0.66, 0.2]]);

    /* ── 오솔길의 행성 푯돌 ── 해에서 가까운 차례로 문 앞까지 */
    [[-58.2, -14.6, '토성', 0.42, 0xc9a86a], [-41.4, -28.0, '목성', 0.5, 0xb88a5a], [-28.6, -34.6, '화성', 0.2, 0xa8542e], [-19.6, -26.0, '지구', 0.26, 0x3f7aa0], [-9.8, -25.4, '금성', 0.25, 0xd9c48a], [-6.6, -17.8, '수성', 0.16, 0x8f8a80]].forEach((q, i) => { const g = K.gy(q[0], q[1]); G.tex(T.stone); K.b(q[0], g - 0.4, q[1], 0.62, 1.35, 0.62, 0x55524f); G.tex(T.plaster); ball(K, q[0], g + 0.95 + q[3], q[1], q[3], q[4], 8, 5); if (!i) { G.tex(T.sheet11); K.cyl(q[0], g + 0.95 + q[3], q[1], 0.78, 0.78, 0.02, 14, 0xb8a074); } K.sign(q[2], q[0], g + 0.6, q[1] + 0.31, 's', 0.5, 0.26, { bg: NIGHT, fg: BRASS }); K.sign(q[2], q[0], g + 0.6, q[1] - 0.31, 'n', 0.5, 0.26, { bg: NIGHT, fg: BRASS }); });

    /* ── 남쪽 등성이: 별 보는 언덕 ── 뒤로 도는 길 */
    stones(K, [[9.6, 17.6], [6.4, 21], [2, 23.6], [-3, 26]], 1.2); G.tex(T.wood); for (const x of [-5.4, -2.6]) { const g = K.gy(x, 28.4); K.b(x, g - 0.2, 28.4, 0.75, 0.55, 1.7, WOOD); K.q([x - 0.36, g + 0.35, 27.9], [x + 0.36, g + 0.35, 27.9], [x + 0.36, g + 1.0, 27.2], [x - 0.36, g + 1.0, 27.2], WOOD, true); } K.bags(3.4, 27.2, 3.2, true); K.loot(-0.4, 27.8, 2); K.crates(6.8, 26.2, [[0, 0, 1.1]]);
    [[-17.6, -4.6, 1.9, 1.5, 1.6], [-19.4, 7.6, 1.7, 1.3, 1.9], [17.4, 14.8, 1.8, 1.4, 1.6], [21.2, -8.6, 2.0, 1.5, 1.7], [15.0, -17.4, 1.7, 1.3, 1.8], [-3.4, -20.6, 1.8, 1.3, 1.5], [6.4, -22.6, 2.1, 1.6, 1.7], [-33.6, 6.8, 2.0, 1.5, 1.7], [-22.6, -22, 1.9, 1.4, 1.7], [11.4, 30.6, 2.0, 1.5, 1.8], [-13.2, 29.6, 1.8, 1.4, 1.6], [31.6, -3.4, 1.9, 1.5, 1.8], [-43.6, -17.6, 2.0, 1.5, 1.8]].forEach((q) => rock(K, q[0], q[1], q[2], q[3], q[4], 0x6a665e));
    K.loot(16.6, -15.6, 0); K.loot(-9.6, 19.6, 0); K.loot(-29.6, -1.6, 0); K.loot(cx - 6.4, cz + 1.6, 2, RY); K.loot(8.2, 28.6, 0);
    G.stone(P.x - 16, P.z + 21.4, 8, true, undefined, 1.1); G.stone(P.x + 13.6, P.z + 19.6, 6, true, undefined, 1.1); G.stone(P.x - 20.4, P.z - 13, 7, false, undefined, 1.0);

    /* 마당의 엄폐물과 살림 */
    G.tex(T.concrete); for (const q of [[-12.6, -3.6], [4.4, -1.8], [-12.4, 6.6]]) { K.b(q[0], 0, q[1], 1.6, 0.62, 1.6, 0x8d8a80); K.plant(q[1] > 0 ? 'hedge' : 'camellia', q[0], q[1], 0.8); }
    K.truck(12.8, 0.6, 'w', 'box', 0xd2cdbd, { box: 0x3d4c6c }); K.sign('별 배달 · 찾아가는 천문대', 13.75, 1.9, -0.51, 'n', 3.8, 0.7, { bg: null, fg: '#f2ead0' }); K.sign('별 배달 · 찾아가는 천문대', 13.75, 1.9, 1.71, 's', 3.8, 0.7, { bg: null, fg: '#f2ead0' });
    K.crates(10.4, 11.6, [[0, 0, 1.2], [1.25, 0.2, 0.9], [0.1, 0, 0.7, 1.08]]); K.barrier(-13.6, -10.6, true); K.lamp(-9.6, -11.8, 4.2, 's', 1); K.lamp(17.4, -2.6, 4.2, 'w', 1); K.loot(-13, 9.4, 0); K.loot(-14.6, -9.2, 0); K.loot(16.6, 9.2, 0); K.car(-7.4, -14.4, 0.4);
    [[-19, -8, 'pine', 0.8], [-21, 14, 'pine', 0.9], [20.6, -16, 'pine', 0.8], [13, 25, 'pine', 0.9], [-14, 24, 'broad', 0.8], [28, 15.6, 'dead', 0.8], [-9, 21.4, 'flower', 1], [18.6, 11.4, 'flower', 1], [-11.4, -7, 'flower', 1]].forEach((q) => K.plant(q[2], q[0], q[1], q[3]));
    G.tex(prev);
  });

  /* ══ 물새 섬 ══ */
  G.place(function () {
    const P = G.poiById.islet; if (!P) return;
    const K = G.kit11(P), prev = G.tex(T.wood), GREY = 0x9a9484, SEA = 0x5a7a84;

    /* 물새 관찰소: 바람에 바랜 판자벽 두 층, 위층은 사방이 넓은 창 */
    const st = K.bld({ x: -2.6, z: -5.2, w: 8.6, d: 6.6, n: 2, h: 2.8, wall: 0x9a9280, base: 0x6f6a62, trim: 0xd9d3c0, floor: 0x86735a, tex: T.wood, roof: 'shed', roofC: 0x5f6a62, doors: [{ s: 's', c: 1.4, w: 1.4 }, { s: 'e', c: 1.0, w: 1.3 }], win: { w: 1.7, h: 1.0, sill: 0.95, gap: 2.5 }, stair: 'nw', loot: 1, use: ['work', 'home'] }); const sy = st.y - P.y;
    K.board('물새 관찰소', -3.4, sy + 2.62, -1.86, 's', 2.8, 0.5, { bg: '#2f5560' }); K.sign('쉿! 새가 먼저입니다', -5.4, sy + 1.45, -1.86, 's', 1.5, 0.42, { bg: null, fg: '#3a3a34' }); G.tex(T.wood); K.slab(-1.2, sy + 2.42, -0.9, 3.4, 1.9, 0.1, 0x7d6a52, 0x6e553a); for (const x of [-2.7, 0.3]) K.v(x, 0, -0.1, 0.12, sy + 2.36, 0.12, 0x6a5a46);
    K.b(-6.2, 0, -1.3, 1.6, 0.45, 0.5, WOOD); G.tex(T.sheet11); K.cyl(2.6, 0, -7.4, 0.62, 0.62, 1.5, 9, 0x8a9296, true); K.b(-7.7, 0, -5.4, 0.7, 1.0, 1.4, 0xb8b2a0);
    K.inside(() => { G.tex(T.sheet11); for (const q of [[-5.6, -7.0], [0.4, -2.9]]) { const y = sy + 2.8; K.v(q[0], y, q[1], 0.07, 1.15, 0.07, IRON); K.tube([q[0], y + 1.25, q[1] - 0.24], [q[0], y + 1.32, q[1] + 0.3], 0.07, 0.1, 6, 0x3d5a48, 3); } K.sign('오늘 본 새\n저어새 3   물수리 1\n괭이갈매기 셀 수 없음', 1.44, sy + 1.6, -6.4, 'w', 1.5, 0.95, { bg: '#2f3b36', fg: '#e6e6dc', wear: 0.6, sub: 0.7 }); });

    /* 돌 신호탑: 돌단 위에 기둥 넷과 등. 바깥 층계가 한 번 꺾어 오른다(높은 자리) */
    const tx = 5.6, tz = 6.0, H1 = 2.9, H2 = 5.5; G.tex(T.stone); K.b(tx, -0.6, tz, 4, H2 + 0.6, 4, 0x6b665e); G.tex(T.concrete); K.v(tx, H2 - 0.02, tz, 4.5, 0.26, 4.5, 0x6f6a62); G.ceil(P.x + tx, P.y + H2 - 0.02, P.z + tz, 4.5, 4.5, 0x55524c); G.tex(T.stone); K.solid(tx - 2.25, tx + 2.25, H2 - 0.02, H2 + 0.24, tz - 2.25, tz + 2.25);
    const L2 = Math.ceil((H2 + 0.24 - H1) / 0.27) * 0.32; G.tex(T.stone); K.b(tx - 2.7, 0, tz + 1.5 + 0.6, 1.4, H1, 1.2, 0x77726a); K.flightTo(tx - 2.7, tz + 1.5, 's', 0, H1, 1.2, 0x8a857c); K.b(tx - 2.7, -0.3, tz + 2.1, 1.4, 0.3, 1.2, 0x77726a); K.b(tx - 1.4, H1 - 0.3, tz + 2.65, 4.0, 0.3, 1.3, 0x77726a);
    K.flight(tx - 2.0, tz + 2.75, 'e', H1, H2 + 0.24, 1.1, 0x8a857c); K.b(tx - 2.0 + L2 + 0.55, H2 - 0.02, tz + 2.75, 1.2, 0.26, 1.2, 0x8a857a); K.b(tx - 2.0 + L2 + 0.55, -0.8, tz + 2.75, 0.8, H2 + 0.7, 0.8, 0x6b665e); K.b(tx - 2.0 + L2 + 1.08, H2 + 0.24, tz + 2.75, 0.18, 0.95, 1.2, 0x77726a); K.b(tx - 2.0 + L2 + 0.5, H2 + 0.24, tz + 3.28, 1.1, 0.95, 0.18, 0x77726a);
    { const y = H2 + 0.24; G.tex(T.stone); K.b(tx, y, tz - 2.05, 4.5, 0.95, 0.36, 0x77726a); K.b(tx - 2.05, y, tz, 0.36, 0.95, 4.0, 0x77726a); K.b(tx + 2.05, y, tz - 0.9, 0.36, 0.95, 2.6, 0x77726a); K.b(tx - 0.85, y, tz + 2.05, 2.8, 0.95, 0.36, 0x77726a);
      G.tex(T.sheet11); for (const a of [-1.3, 1.3]) for (const b of [-1.3, 1.3]) K.b(tx + a, y, tz + b, 0.12, 2.5, 0.12, 0xb8b2a0); K.slab(tx, y + 2.6, tz, 3.2, 3.2, 0.12, 0x3f6070); K.cyl(tx, y + 2.6, tz, 0.55, 0.5, 0.35, 8, 0xd9d3c0); K.cyl(tx, y + 2.95, tz, 0.36, 0.36, 0.6, 8, 0xe8cf7a); K.cyl(tx, y + 3.55, tz, 0.5, 0.05, 0.45, 8, 0x3f6070); const mx = tx - 3.1, mz = tz - 2.6; K.cyl(mx, 0, mz, 0.17, 0.09, 13.4, 6, 0xd9d3c0, true); K.tube([mx - 2.2, 11.0, mz], [mx + 2.2, 11.0, mz], 0.07, 0.07, 5, 0xd9d3c0); K.tube([mx - 1.4, 8.6, mz], [mx + 1.4, 8.6, mz], 0.06, 0.06, 5, 0xd9d3c0); for (const e of [[-2.1, 0], [2.1, 0], [0, 0]]) K.tube([mx + e[0], e[0] ? 11 : 13.2, mz], [e[0] ? mx + e[0] * 1.5 : tx, 0.05 + (e[0] ? 0 : H2 + 0.3), e[0] ? mz - 1.2 : tz - 2.0], 0.016, 0.016, 3, 0x3a3a34);      // 돛대와 가로대: 바다에서 보이는 신호
      ball(K, mx - 1.9, 9.9, mz, 0.52, 0x23282b, 8, 4); K.cyl(mx + 1.9, 9.3, mz, 0.06, 0.56, 0.95, 8, 0x23282b); K.v(mx - 1.9, 10.4, mz, 0.03, 0.6, 0.03, 0x3a3a34); K.v(mx + 1.9, 10.2, mz, 0.03, 0.8, 0.03, 0x3a3a34); K.q([mx, 13.2, mz], [mx, 12.2, mz], [mx + 1.7, 12.35, mz + 0.3], [mx + 1.7, 13.3, mz + 0.2], 0xe2b53c, true);
      G.tex(T.wood); K.b(tx - 1.0, y, tz - 1.2, 1.2, 0.7, 0.6, WOOD); K.loot(tx + 0.4, tz + 0.2, 3, y); K.sign('물새 섬 신호소', tx, 2.6, tz - 2.0, 'n', 2.2, 0.5, { bg: '#2f5560' }); }
    K.loot(9.4, 9.4, 0);

    /* 바람막이 돌담: ㄴ자와 ㄷ자로 여러 겹 */
    const W = (x, z, l, ax, h) => G.stone(P.x + x, P.z + z, l, ax, undefined, h || 1.35);
    W(-10.6, 2, 5, true); W(-10.6, 2, 6, false); W(-1, 11, 7, true); W(-1.2, 7.2, 4, false, 1.1); W(4.6, -11.4, 7, true); W(11.4, -11, 5, false, 1.2); W(8.6, -2.8, 5, true, 1.2); W(-13.4, -9.4, 6, false); W(-13.4, -9.8, 4, true, 1.2);
    K.loot(-8.4, 4.2, 2); K.loot(1.6, 9.2, 0); K.loot(8.6, -9.4, 2); K.loot(-11.2, -7.2, 0); K.loot(10.4, -0.8, 0);
    G.tex(T.wood); K.crates(-8.8, 6.6, [[0, 0, 1.0], [0.1, -1.1, 0.7]]); K.drums(4.0, -8.8, [[0, 0], [0.62, 0.2]]); K.b(-3.6, 0, 3.0, 1.9, 0.72, 0.9, 0x86735a); for (const s of [-0.75, 0.75]) K.b(-3.6, 0, 3.0 + s, 1.8, 0.42, 0.32, 0x7d6a52);      // 바깥 식탁
    G.tex(T.stone); for (let i = 0; i < 6; i++) { const a = i * 1.047; K.v(-0.9 + Math.cos(a) * 0.7, -0.05, 4.2 + Math.sin(a) * 0.7, 0.4, 0.3, 0.4, 0x55524f); } K.v(-0.9, 0, 4.2, 0.8, 0.12, 0.8, 0x1c1a18);

    /* 숨은 창고: 동쪽 벼랑 밑에 붙여 짓고 흙과 풀로 덮었다. 문은 바다 쪽 돌담 뒤에 있다 */
    const hx = 20.6, hz = 1.8, fy = -4.24, hh = 2.35, X0 = 18.2, X1 = 23.0, Z0 = -1.2, Z1 = 4.8; G.tex(T.concrete); K.b(hx, fy - 1.4, hz, X1 - X0, 1.4, Z1 - Z0, 0x77746b); K.deck(X0, X1, Z0, Z1, fy); K.foot(X0, X1, Z0, Z1);
    K.b(X0 + 0.15, fy, hz, 0.3, hh, Z1 - Z0, 0x8a857a); K.b(hx, fy, Z0 + 0.15, X1 - X0, hh, 0.3, 0x8a857a); G.wall(true, P.z + Z1 - 0.15, P.x + X0, P.x + X1, P.y + fy, hh, [{ s: P.x + 21.75, w: 0.95, y0: 0, y1: 2.0 }], 0x8a857a); K.stoop(22.22, Z1, 's', fy, 1.0); G.wall(false, P.x + X1 - 0.15, P.z + Z0 + 0.3, P.z + Z1 - 0.3, P.y + fy, hh, [{ s: P.z + 0.2, w: 1.3, y0: 0, y1: 2.05 }], 0x8a857a); K.slab(hx, fy + hh + 0.24, hz, X1 - X0 + 0.5, Z1 - Z0 + 0.5, 0.24, 0x77746b, 0x9a958a);
    G.tex(T.dirt); K.b(16.6, fy - 0.4, hz, 3.3, 2.9, 7.2, 0x66663c); K.b(hx - 0.3, fy + hh + 0.24, hz, 4.4, 0.42, 5.6, 0x5f6a38); K.b(hx - 1.2, fy + hh + 0.66, hz + 0.2, 2.6, 0.36, 4.0, 0x66703c); K.b(hx - 0.85, fy - 0.6, Z1 + 0.7, 3.6, 2.2, 1.2, 0x66663c); K.b(hx - 0.8, fy - 0.6, Z0 - 0.7, 3.4, 2.4, 1.2, 0x5f6a38);
    W(25.2, -1.8, 5, false, 1.5); G.tex(T.plaster); K.q([23.1, fy + 2.5, -0.6], [23.1, fy + 2.5, 2.6], [25.4, fy + 1.6, 2.6], [25.4, fy + 1.6, -0.6], 0x5a6238, true);      // 문 위에 드리운 위장망
    K.inside(() => { K.shelf(hx - 0.75, Z1 - 0.65, 2.7, true, fy, 1.9); K.crates(X0 + 1.0, 0.0, [[0, 0, 1.0, 0, 0.75], [1.15, -0.1, 0.8], [0.1, 0, 0.7, 0.75]], fy); G.tex(T.sheet11); K.b(X0 + 0.7, fy, 2.6, 0.7, 0.8, 1.3, 0x4f5a60); K.v(X0 + 0.7, fy + 0.8, 2.6, 0.4, 0.34, 0.6, 0x23282b); K.v(hx, fy + 2.05, hz, 0.3, 0.14, 0.3, 0xffe9a8); });
    K.loot(20.4, 2.6, 3); K.loot(21.6, 0.4, 3); K.loot(19.8, 1.4, 2);

    /* 관찰 움막 둘: 남쪽 비탈과 북서쪽 비탈에 반쯤 묻혀 물가를 내다본다 */
    const hide = (x, z, s) => { const g = Math.max(K.gy(x - 1.9, z - 1.1), K.gy(x + 1.9, z - 1.1), K.gy(x - 1.9, z + 1.1), K.gy(x + 1.9, z + 1.1)) + 0.05; G.tex(T.wood); K.b(x, g - 1.6, z, 4, 1.6, 2.6, 0x7d6a52); K.deck(x - 2, x + 2, z - 1.3, z + 1.3, g); K.foot(x - 2, x + 2, z - 1.3, z + 1.3); K.b(x, g, z + s * 1.2, 3.74, 1.0, 0.14, GREY); K.b(x, g + 1.55, z + s * 1.2, 3.74, 0.55, 0.14, GREY); for (const e of [-1, 1]) { K.b(x + e * 1.93, g, z, 0.14, 2.1, 2.5, e < 0 ? 0x8f8874 : GREY); K.b(x + e * 0.62, g + 1.0, z + s * 1.22, 0.12, 0.55, 0.14, GREY); } K.b(x - 1.35, g, z - s * 1.22, 1.2, 2.1, 0.14, GREY); K.b(x + 1.5, g, z - s * 1.22, 0.9, 2.1, 0.14, GREY); G.tex(T.roof); K.slab(x, g + 2.24, z, 4.6, 3.2, 0.14, 0x5f6a4a, 0x6e553a); K.inside(() => { G.tex(T.wood); K.b(x, g, z + s * 0.6, 2.6, 0.45, 0.4, WOOD); }); K.loot(x + 0.4, z - s * 0.4, 0); K.stoop(x + 0.15, z - s * 1.3, s > 0 ? 'n' : 's', g, 1.4); };
    hide(-6, 19.4, 1); hide(-3.6, -19.4, -1);

    /* 거룻배: 노 젓던 작은 배. up 'keel'은 엎어 놓은 것 */
    const boat = (x, z, dir, up, col, wy) => { const O = K.obj(x, z, dir, wy), p = G.tex(T.wood), c = col, R = [[-2.1, 0.62, 0.25, 0.72], [-1.2, 0.84, 0.1, 0.68], [0.4, 0.86, 0.06, 0.7], [1.5, 0.6, 0.14, 0.78], [2.3, 0.06, 0.4, 0.95]], y = (v) => (up === 'keel' ? 0.95 - v : v);      // [앞뒤, 반 너비, 밑바닥, 뱃전]
      for (let i = 0; i + 1 < R.length; i++) { const a = R[i], b = R[i + 1]; for (const s of [-1, 1]) { O.q([a[0], y(a[2]), s * a[1] * 0.45], [b[0], y(b[2]), s * b[1] * 0.45], [b[0], y(b[3]), s * b[1]], [a[0], y(a[3]), s * a[1]], c, true); O.q([a[0], y(a[3]) + 0.03, s * a[1]], [b[0], y(b[3]) + 0.03, s * b[1]], [b[0], y(b[3]) + 0.03, s * (b[1] + 0.07)], [a[0], y(a[3]) + 0.03, s * (a[1] + 0.07)], 0xd9d3c0, true); } if (up !== 'hole' || i !== 1) O.q([a[0], y(a[2]), -a[1] * 0.45], [a[0], y(a[2]), a[1] * 0.45], [b[0], y(b[2]), b[1] * 0.45], [b[0], y(b[2]), -b[1] * 0.45], 0x6e553a, true); }
      O.q([-2.1, y(0.25), -0.28], [-2.1, y(0.25), 0.28], [-2.1, y(0.72), 0.62], [-2.1, y(0.72), -0.62], c, true); if (up !== 'keel') for (const a of [-1.2, 0.3]) O.v(a, 0.5, 0, 0.26, 0.05, 1.6, WOOD); O.solid(-2.1, 1.9, 0, up === 'keel' ? 0.85 : 0.72, -0.72, 0.72); O.foot(-2.1, 2.1, -0.8, 0.8); G.tex(p); };
    boat(-45, 21, 'e', '', 0x3f6f86); boat(-49.6, 4.6, 's', 'hole', 0xb8a88a); boat(-8.4, -13.2, 'e', 'keel', 0x4a6a5a); boat(16.4, 41, 'n', 'hole', 0x8a5a3c); boat(-41, 13.6, 's', 'keel', 0xb06a34); K.loot(-43.4, 19, 0); K.loot(17.8, 39, 2); K.loot(-39.4, 14.6, 0);

    /* 남쪽 물가: 널을 깐 부두와 배 창고. 배를 묶어 둔 채 떠났다 */
    { const W0 = 0.85 - P.y, jx = -12, z0 = 74, z1 = 98; G.tex(T.wood);
      K.b(jx, W0 - 0.6, (z0 + z1) / 2, 2.2, 0.48, z1 - z0, 0x4f4234); for (let i = 0; i < 24; i++) K.v(jx + (i % 5 === 2 ? 0.06 : 0), W0 - 0.12, z0 + 0.5 + i, 2.5, 0.12, 0.92, [0x8f8066, 0x9a8a6e, 0x857660][(i * 7) % 3]); K.solid(jx - 1.25, jx + 1.25, W0 - 0.6, W0, z0, z1); K.deck(jx - 1.25, jx + 1.25, z0, z1, W0);
      K.b(jx + 2.6, W0 - 0.6, z1 - 1.6, 2.8, 0.6, 3.2, 0x857660); K.deck(jx + 1.2, jx + 4, z1 - 3.2, z1, W0); K.foot(jx - 1.25, jx + 1.25, z0 + 4, z1);
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) K.cyl(jx + s * 1.36, -P.y - 3.2, z0 + 3 + i * 5, 0.13, 0.11, 4.6 + (i % 2) * 0.4, 6, 0x5f5040, false); K.crates(jx + 2.8, z1 - 1.2, [[0, 0, 0.9], [-0.1, -1.0, 0.6]], W0); K.loot(jx + 1.7, z1 - 0.7, 2);
      boat(jx - 2.7, 88, 's', '', 0x3f6f86, -P.y - 0.32); boat(jx + 2.6, 86.5, 'n', '', 0xb06a34, -P.y - 0.3); G.tex(T.wood); const hb = K.bld({ x: -20.6, z: 68, w: 6.2, d: 5, n: 1, h: 2.7, wall: 0x7f8a86, base: 0x6f6a62, trim: 0xd9d3c0, floor: 0x86735a, tex: T.wood, roof: 'gable', roofC: 0x4f5a60, doors: [{ s: 'e', c: -0.6, w: 1.7 }, { s: 's', c: -1.4, w: 1.3 }], win: { w: 1.1, h: 0.9, sill: 1.1, gap: 2.6, sides: 'nw' }, loot: 2, use: 'boat' }), bh = hb.y - P.y; K.board('배 창고', -17.44, bh + 1.95, 69.12, 'e', 1.15, 0.42, { bg: '#2f5560' }); K.stoop(-17.5, 67.4, 'e', bh + 0.06, 1.9); K.stoop(-22, 70.5, 's', bh + 0.06, 1.5); 
      boat(-15.8, 70.6, 's', 'keel', 0x4a6a5a); K.drums(-16.6, 64.6, [[0, 0], [0.62, 0.1]]); for (const q of [[-8.4, 66.2, 1.9], [-23.4, 75.2, 1.6], [-3.6, 71.4, 2.1], [-13.6, 57, 1.9], [-22.8, 52.4, 1.8], [-4.4, 48.6, 1.9], [-16.4, 42, 1.8]]) { rock(K, q[0], q[1], q[2], 1.4, q[2] * 0.9, 0x5a5751); rock(K, q[0] - q[2] * 0.7, q[1] + 0.5, q[2] * 0.6, 0.7, q[2] * 0.6, 0x66625a); }
      stones(K, [[-12, 73], [-12.6, 64], [-10, 54], [-7.6, 44], [-7, 34], [-4.4, 24], [-2, 15.4]], 1.3); K.loot(-10.4, 58.4, 0);
      for (const q of [[jx - 1.36, z0 + 13.0, 's', W0 + 0.95], [jx + 1.36, z0 + 23.0, 'e', W0 + 0.55], [-20.6, 68.1, 'e', bh + 4.35]]) K.gull(q[0], q[3], q[1], q[2]); }
    /* 앉아 쉬는 갈매기들: 섬의 주인 */
    for (const q of [[5.6, 6.69, 3.95, 'w'], [4.4, 6.69, 3.95, 'e'], [3.55, 6.69, 6.4, 'n'], [7.65, 6.69, 4.9, 's'], [-10.6, 1.36, 0.6, 's'], [-1.6, 1.36, 11, 'e'], [-0.4, 1.36, 11, 'w'], [6.2, 1.36, -11.4, 'w']]) K.gull(q[0], q[3] === undefined ? 0 : (q[1] < 2 ? K.gy(q[0], q[2]) + q[1] : q[1]), q[2], q[3]);

    /* 모래톱 쪽 어귀: 푯말과 말뚝 밧줄 길, 디딤돌 */
    K.post('물새 섬\n조용히 걸어 주세요', -52, 13.4, 'w', 2.2, 1.0, { bg: '#2f5560', sub: 0.62 }); stones(K, [[-36, 9.6], [-30, 7], [-20, 4], [-14.4, 0.9], [-8, 0.4]], 1.1); G.tex(T.wood); const rp = [[-47, 10.8], [-42, 13.4], [-37, 11.8], [-32, 9.6], [-27, 7.6], [-22, 6.2]]; rp.forEach((q, i) => { const g = K.gy(q[0], q[1] + 0.8); K.v(q[0], g - 0.3, q[1] + 0.8, 0.14, 1.3, 0.14, 0x6a5a46); if (i) { const a = rp[i - 1], ga = K.gy(a[0], a[1] + 0.8); K.q([a[0], ga + 0.86, a[1] + 0.8], [q[0], g + 0.86, q[1] + 0.8], [q[0], g + 0.9, q[1] + 0.8], [a[0], ga + 0.9, a[1] + 0.8], 0xb8a88a, true); } });
    /* 비탈의 엄폐물: 검은 바위 무더기와 밀려온 통나무 */
    [[-30, 14.8, 2.0, 1.5, 1.6], [-24, -1.8, 1.8, 1.3, 2.0], [-35, 1.2, 2.2, 1.5, 1.6], [8, 20.8, 1.8, 1.4, 1.7], [-17, 13.4, 1.7, 1.3, 1.8], [-18, -14, 1.9, 1.5, 1.7], [14.8, 15.8, 1.8, 1.4, 1.6], [16.4, -9.8, 1.8, 1.5, 1.9], [27.8, 8.6, 1.8, 1.4, 1.6], [-27.4, 6.6 + 14.6, 1.7, 1.3, 1.6], [-42.6, -3.4, 2.1, 1.5, 1.7], [-31.6, -10.8, 1.9, 1.4, 1.8], [2.6, 30.4, 2.0, 1.5, 1.8], [-13.4, 28.8, 1.8, 1.3, 1.6], [25.4, 19.8, 1.9, 1.5, 1.7], [7.6, -24.4, 1.9, 1.5, 1.7], [29.6, -9.6, 2.0, 1.4, 1.8], [-14.4, -27.8, 1.8, 1.3, 1.8]].forEach((q) => { rock(K, q[0], q[1], q[2], q[3], q[4], 0x5a5751); rock(K, q[0] + q[2] * 0.72, q[1] - 0.62, q[2] * 0.62, q[3] * 0.5, q[4] * 0.66, 0x66625a); });
    /* 비탈에 층층이 쌓은 바람막이와 그물 말리는 틀 */
    W(-24.4, 9.6, 4, false, 1.3); W(-23.2, -8.6, 4, true, 1.2); W(-37.4, 17.4, 4, true, 1.2); W(-1.6, 25.4, 5, true, 1.25); W(17.2, 22.6, 4, false, 1.2); W(20.6, -13.6, 4, true, 1.2); W(-9.4, -24.4, 4, false, 1.2);
    G.tex(T.wood); for (const q of [[-33.6, 24.4], [-30.2, 26.0]]) { const g = K.gy(q[0], q[1]); for (const s of [-1.5, 1.5]) { K.tube([q[0] + s, g - 0.2, q[1] - 0.55], [q[0] + s, g + 1.9, q[1]], 0.06, 0.05, 4, 0x8a7a62); K.tube([q[0] + s, g - 0.2, q[1] + 0.55], [q[0] + s, g + 1.9, q[1]], 0.06, 0.05, 4, 0x8a7a62); } K.tube([q[0] - 1.8, g + 1.86, q[1]], [q[0] + 1.8, g + 1.86, q[1]], 0.05, 0.05, 4, 0x8a7a62); K.q([q[0] - 1.5, g + 1.85, q[1]], [q[0] + 1.5, g + 1.85, q[1]], [q[0] + 1.35, g + 0.3, q[1] + 0.5], [q[0] - 1.4, g + 0.2, q[1] + 0.46], 0x4f6a62, true); }
    K.loot(-31.6, 22.6, 0); K.loot(-25.8, 8.2, 0); K.loot(-21.2, -7.4, 0); K.loot(1.2, 23.8, 0); K.loot(18.6, 24.2, 0); K.loot(-8, -22.6, 0); K.loot(22.4, -12.2, 0); K.loot(-4.8, -11.2, 0);
    G.tex(T.wood); for (const q of [[-38, 23.6], [-20, 34], [6, 44]]) { const g = K.gy(q[0], q[1]); K.tube([q[0] - 2.4, g + 0.3, q[1] - 0.2], [q[0] + 2.2, g + 0.42, q[1] + 0.2], 0.34, 0.26, 7, 0xa39a88, 3); K.solid(q[0] - 2.3, q[0] + 2.1, g - 0.2, g + 0.6, q[1] - 0.3, q[1] + 0.3); }
    [[-14.6, 4.4, 'reed', 1], [-12, 12.4, 'reed', 1.1], [2.8, 13.8, 'reed', 1], [12.8, 4.8, 'reed', 1], [12.4, -6, 'flower', 1], [-15.4, -4, 'flower', 1], [-8.8, -10.8, 'reed', 1], [-0.6, -13.4, 'reed', 1.1], [15.0, 2.0, 'reed', 1.1], [14.8, -1.4, 'reed', 1], [-10, 15.8, 'pine', 0.6], [10.8, -14.2, 'pine', 0.55], [23.6, 6.8, 'reed', 1.2], [24.4, -3.6, 'reed', 1.2]].forEach((q) => K.plant(q[2], q[0], q[1], q[3]));
    void SEA; G.tex(prev);
  });
})();
