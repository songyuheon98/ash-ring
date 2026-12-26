/* 잿빛 고리 · halls — 넓은 방(52 m² 넘음)의 짜임. 벽에서 튀어나온 칸막이벽과 기둥으로 방을 여러 칸으로 나누고, 가운데에 덩치 큰 물건을 줄지어 놓는다.
   벽만 따라 가구를 놓으면 넓은 방 한가운데가 텅 빈 마루가 되어 숨을 곳도 볼 것도 없다. 여기 있는 것들은 세모를 적게 쓰면서 시야를 끊고 엄폐물이 된다.
   칸막이벽은 새 '벽'이 되어(E.walls) rooms.js의 가구가 그 앞에도 놓인다. 자리는 모두 E.ok로 재므로 문·층계·물자까지 걸어갈 길은 늘 남는다 */
(function () {
  'use strict';
  const G = window.G, K = G.kit, F = K.F, T = G.TEX, RP = K.Room.prototype, OPP = { n: 's', s: 'n', w: 'e', e: 'w' };
  const pick = (r, L) => L[(r() * L.length) | 0], use = (P, t, lit) => P.M.use(t, lit === undefined ? 1 : lit, 2), pic = (n, P, a, b, y, w, h, k, up) => G.pic(n, P, a, b, y, w, h, k, up);
  const BOX = K.pals.BOX, WOOD = K.pals.WOOD, ns = (s) => s === 'n' || s === 's';

  /* ── 가운데 놓는 큰 것 ── furni.js와 같은 꼴: { w, d, h, s, draw(P) }. 앞뒤 어디서나 보인다 */
  /* 책상 섬: 가운데 칸막이를 두고 마주 보는 네 자리 */
  F.cubicle = (r) => { const w = 2.9, d = 1.62, c = pick(r, [0x8f8468, 0x8d948f, 0x9a7a52]), f = pick(r, [0x4f6b7c, 0x6d7466, 0x7f7258]); return { w: w, d: d, h: 1.36, s: [[0, d / 2, 0, w, 0.1, 1.34], [0, d / 2, 0, w, d - 0.06, 0.74]], draw: (P) => {
    use(P, T.cloth); P.box(0, d / 2, 0.1, w, 0.06, 1.22, f, 'fkrl', 0.8); P.box(0, d / 2, 0.12, 0.06, d - 0.1, 1.0, f, 'rlfkt', 0.8);
    use(P, T.steel); P.box(0, d / 2, 1.32, w + 0.03, 0.09, 0.04, 0x9aa19e, 'tfkrl');
    for (const s of [0, 1]) {
      const Q = P.sub(0, d / 2, 0, s ? Math.PI : 0); use(P, T.wood);
      for (const k of [-1, 1]) { Q.box(k * 0.74, 0.4, 0.7, 1.4, 0.74, 0.04, c, 'tuf'); Q.box(k * 1.38, 0.4, 0, 0.05, 0.7, 0.7, K.dim(c, 0.8), 'rlf', 0.7); }
      Q.box(0.2, 0.36, 0, 0.36, 0.6, 0.7, K.dim(c, 0.8), 'rl', 0.7); pic('file', Q, 0.2, 0.662, 0.05, 0.36, 0.62, 0.95);
      for (const k of [-1, 1]) if (r() < 0.62) { const m = Q.sub(k * 0.74 + (r() - 0.5) * 0.2, 0.3, 0, (r() - 0.5) * 0.5), on = r() < 0.25; use(P, T.plaster); m.box(0, 0, 0.74, 0.38, 0.32, 0.34, 0xb9b29c, 'trlk', 0.85); pic(on ? 'scr1' : 'scr0', m, 0, 0.165, 0.76, 0.36, 0.3, on ? 2 : 1); pic('keys', m, 0, 0.33, 0.748, 0.42, 0.14, 1, true); }
      P.M.fine(() => { for (const k of [-1, 1]) pic('sheet', Q.sub(k * 0.74 + 0.36, 0.5, 0, r() * 3), 0, 0, 0.746, 0.21, 0.29, 1, true); pic('cal', Q, -1.1, 0.034, 0.86, 0.2, 0.27); });
      if (r() < 0.8) F.chair(r, { col: 0x3a4a58, metal: true }).draw(Q.sub((r() < 0.5 ? -1 : 1) * 0.74, 1.36 + r() * 0.12, 0, Math.PI + (r() - 0.5) * 1.2));
    }
  } }; };
  /* 등을 맞댄 사물함 */
  F.lockwall = (r) => ({ w: 2.4, d: 0.94, h: 1.82, s: 1.82, draw: (P) => {
    use(P, T.steel); P.box(0, 0.47, 0, 2.4, 0.92, 1.82, 0x55646f, 'trl', 0.72);
    for (const s of [0, 1]) for (const k of [-0.6, 0.6]) pic('locker', P.sub(0, 0.47, 0, s ? Math.PI : 0), k, 0.462, 0.04, 1.2, 1.76);
    use(P, T.cloth); P.box(-0.6, 0.4, 1.82, 0.6, 0.4, 0.22, 0x6f6a50, 'tfrlk', 0.85); P.box(0.5, 0.52, 1.82, 0.42, 0.42, 0.3, 0x5a6248, 'tfrlk', 0.85);
  } });
  /* 양쪽으로 꽂는 책장·약장 */
  F.stack = (r, o) => { const w = (o && o.w) || 2.2, d = 0.7, h = 1.82, kind = (o && o.kind) || 'book', c = kind === 'book' ? pick(r, WOOD) : 0x9aa3a0; return { w: w, d: d, h: h, s: h, draw: (P) => {
    use(P, kind === 'book' ? T.wood : T.steel); P.box(0, d / 2, 0, w, 0.5, h, K.dim(c, 0.4), 'fk', 0.8); P.box(0, d / 2, h, w, d, 0.04, c, 'tufkrl'); P.box(0, d / 2, 0, w, d, 0.1, c, 'fkt', 0.7); for (const s of [-1, 1]) P.box(s * (w / 2 - 0.02), d / 2, 0, 0.05, d, h, c, 'rlfk', 0.72);
    for (const s of [0, 1]) { const Q = P.sub(0, d / 2, 0, s ? Math.PI : 0); for (let i = 0; i < 4; i++) { const y = 0.1 + i * 0.43; use(P, kind === 'book' ? T.wood : T.steel); if (i) Q.box(0, 0.3, y - 0.035, w - 0.08, 0.1, 0.035, c, 'tf'); for (const k of [-1, 1]) { if (r() < 0.1) continue; pic(kind === 'book' ? pick(r, ['book1', 'book2']) : kind === 'goods' ? 'goods' + ((r() * 4) | 0) : 'jars', Q, (k * (w - 0.06)) / 4, 0.3, y, (w - 0.12) / 2, 0.31, 0.98); } } }
  } }; };
  /* 앞뒤로 쓰는 큰 철 선반: 짐이 듬성듬성 실려 틈으로 건너편이 보인다 */
  F.rack2 = (r, o) => { const w = (o && o.w) || 3.3, d = 1.05, h = 2.5, n = Math.round(w / 1.6), c = pick(r, [0x2f5a78, 0x3f5a52, 0x55646f]), st = pick(r, ['st1', 'st2', 'st3']); return { w: w, d: d, h: h, s: h, open: true, draw: (P) => {
    use(P, T.steel); for (let i = 0; i <= n; i++) for (const k of [-1, 1]) P.box(-w / 2 + 0.04 + ((w - 0.08) * i) / n, d / 2 + k * (d / 2 - 0.04), 0, 0.08, 0.08, h, c, 'frlk', 0.75);
    for (let j = 0; j < 3; j++) {
      const y = 0.12 + j * 0.84; use(P, T.wood); P.box(0, d / 2, y, w - 0.04, d - 0.06, 0.05, 0x9a774a, 'tufk', 0.9); use(P, T.steel); for (const k of [-1, 1]) P.box(0, d / 2 + k * (d / 2 - 0.02), y - 0.06, w - 0.06, 0.04, 0.09, 0xc08a2c, k > 0 ? 'fu' : 'ku');
      for (let i = 0; i < n; i++) { if (r() < 0.16) continue; const a = -w / 2 + ((i + 0.5) * w) / n + (r() - 0.5) * 0.12, l = 0.9 + r() * 0.45, hh = 0.4 + r() * 0.3, t = r(), col = pick(r, BOX); use(P, t < 0.8 ? T.wood : T.cloth); P.box(a, d / 2, y + 0.05, l, d - 0.2, hh, col, j === 2 ? 'frlk' : 'tfrlk', 0.8); if (t < 0.8) for (const s of [0, 1]) pic(st, P.sub(0, d / 2, 0, s ? Math.PI : 0), s ? -a : a, (d - 0.2) / 2 + 0.006, y + 0.05 + hh * 0.3, 0.44, 0.24, 0.95); }
    }
  } }; };
  /* 짐판에 쌓아 끈으로 묶은 짐 */
  F.pallet = (r, o) => { const n = (o && o.n) || 2 + ((r() * 2) | 0), H = 0.13 + n * 0.46, c = pick(r, [0xb08d5c, 0xa8834f, 0xbb9a68, 0x7f8a72]), st = (o && o.st) || pick(r, ['st1', 'st2', 'st3']); return { w: 1.24, d: 1.04, h: H, s: H, draw: (P) => {
    use(P, T.wood); P.box(0, 0.52, 0.09, 1.24, 1.04, 0.04, 0x8a6d4a, 'tfrlk', 0.8); for (const k of [-0.5, 0, 0.5]) P.box(k, 0.52, 0, 0.12, 1.02, 0.09, 0x6b4c31, 'fk', 0.7); P.box(0, 0.52, 0, 1.1, 0.9, 0.09, 0x1d1a16, 'frlk', 0.8);
    for (let i = 0; i < n; i++) { const Q = P.sub((r() - 0.5) * 0.05, 0.52 + (r() - 0.5) * 0.05, 0.13 + i * 0.46, (r() - 0.5) * 0.05), top = i === n - 1; use(P, T.wood); Q.box(0, 0, 0, 1.12, 0.94, 0.45, K.dim(c, 0.9 + r() * 0.2), top ? 'tfrlk' : 'frlk', 0.84); for (const s of [0, 1]) { const q = Q.sub(0, 0, 0, s ? Math.PI : 0); q.panel(-0.012, 0.012, 0, 0.45, 0.473, 0x2a2018); pic(st, q, r() < 0.5 ? -0.28 : 0.28, 0.476, 0.13, 0.36, 0.2, 0.95); } }
    use(P, T.plaster); for (const k of [-0.36, 0.36]) P.box(k, 0.52, 0.13, 0.035, 1.0, H - 0.12, 0x2f4a5c, 'tfk');
  } }; };
  /* 나르는 띠: 긴 틀 위에 고무 띠와 짐 */
  F.belt = (r) => { const w = 4.2; return { w: w, d: 0.86, h: 1.3, s: 0.92, open: true, draw: (P) => {
    const c = pick(r, [0x3f5a68, 0x5a6248, 0x6d6a5c]); use(P, T.steel); P.box(0, 0.43, 0.66, w, 0.86, 0.2, c, 'frlku', 0.85); P.flat(0, 0.43, 0.862, w, 0.86, K.dim(c, 0.8)); use(P, T.cloth); P.flat(0, 0.43, 0.9, w - 0.1, 0.62, 0x2b2d2f); use(P, T.steel); for (const s of [-1, 1]) P.box(0, 0.43 + s * 0.38, 0.86, w, 0.08, 0.09, 0xb98a34, 'tfk');
    for (const a of [-w / 2 + 0.2, 0, w / 2 - 0.2]) { P.box(a, 0.43, 0, 0.12, 0.7, 0.66, K.dim(c, 0.75), 'frlk', 0.7); } P.box(-w / 2 + 0.85, 0.43, 0.12, 0.7, 0.5, 0.5, 0x59646a, 'tfrlk', 0.8); pic('panel', P, -w / 2 + 0.85, 0.683, 0.18, 0.5, 0.36);
    for (let i = 0; i < 3; i++) if (r() < 0.8) { const a = -1.1 + i * 1.1 + r() * 0.3, h = 0.24 + r() * 0.14; use(P, T.wood); P.sub(a, 0.43, 0.9, (r() - 0.5) * 0.5).box(0, 0, 0, 0.5, 0.42, h, pick(r, BOX), 'tfrlk', 0.85); }
  } }; };
  /* 큰 기계: 판금 몸통, 계기판, 천장으로 가는 관 */
  F.bigmach = (r) => { const c = pick(r, [0x4f6a5e, 0x3f5a68, 0x7a7048]); return { w: 2.1, d: 1.25, h: 2.0, s: [[-0.35, 0.62, 0, 1.4, 1.2, 1.95], [0.7, 0.62, 0, 0.7, 1.0, 1.1]], draw: (P, E) => {
    use(P, T.steel); P.box(0, 0.62, 0, 2.1, 1.25, 0.14, K.dim(c, 0.55), 'tfrlk'); P.box(-0.35, 0.62, 0.14, 1.4, 1.14, 1.72, c, 'frlk', 0.8); P.box(-0.35, 0.62, 1.86, 1.46, 1.2, 0.08, K.dim(c, 0.7), 'tufrlk'); P.box(0.7, 0.62, 0.14, 0.66, 0.9, 0.86, K.dim(c, 1.15), 'frk', 0.8); P.face([0.37, 1.07, 1.24], [0.37, 0.17, 1.24], [1.03, 0.17, 1.0], [1.03, 1.07, 1.0], K.dim(c, 1.15), 1, [0.3, 0, 1]); for (const b of [0.17, 1.07]) P.face([0.37, b, 1.0], [1.03, b, 1.0], [0.37, b, 1.24], [0.37, b, 1.24], K.dim(c, 1.1), 0.85, [0, b > 0.6 ? 1 : -1, 0]);
    for (const s of [0, 1]) { const Q = P.sub(-0.35, 0.62, 0, s ? Math.PI : 0); pic('panel', Q, s ? 0.2 : -0.24, 0.573, 1.1, 0.7, 0.48); Q.panel(-0.56, 0.56, 0.28, 0.86, 0.573, K.dim(c, 0.6)); P.M.fine(() => { use(P, T.steel); for (let i = 0; i < 4; i++) Q.panel(-0.5, 0.5, 0.36 + i * 0.12, 0.4 + i * 0.12, 0.577, 0x20262a); }); use(P, T.steel); }
    const top = E && E.h ? E.h : 2.7; P.cyl(-0.7, 0.4, 1.94, 0.12, 0.12, top - 1.94, 7, 0x8a9290); P.cyl(-0.7, 0.4, 2.1, 0.16, 0.16, 0.06, 7, 0x5d6466, 't'); P.cyl(0.1, 0.9, 1.94, 0.05, 0.05, top - 1.94, 5, 0xb98a34);
  } }; };
  /* 받침에 올린 작은 배 */
  F.skiff = (r) => { const c = K.rgb(pick(r, [0x4a7488, 0xb9b39c, 0xa8803c, 0x55706a])), dk = K.rgb(0x2f4a5c), W0 = K.rgb(0x9a774a); return { w: 3.9, d: 1.6, h: 1.1, s: [[-0.55, 0.8, 0.0, 2.7, 1.42, 1.0], [1.25, 0.8, 0.0, 0.95, 0.8, 1.02]], draw: (P) => {
    use(P, T.wood); for (const a of [-1.15, 0.75]) { P.box(a, 0.8, 0, 0.14, 1.3, 0.3, 0x6b4c31, 'tfrlk', 0.7); for (const s of [-1, 1]) P.box(a, 0.8 + s * 0.52, 0.3, 0.12, 0.14, 0.24, 0x6b4c31, 'tfrlk', 0.8); }
    const S = [[-1.9, 0.6, 0.4], [-0.6, 0.78, 0.3], [0.7, 0.66, 0.3], [1.95, 0.02, 0.62]], p = (i, k, lv) => { const q = S[i], g = i === 3 ? 0.14 : i === 0 ? 0.04 : 0; return lv === 0 ? [q[0], 0.8, q[2]] : lv === 1 ? [q[0], 0.8 + k * q[1] * 0.82, q[2] + (i === 3 ? 0.12 : 0.2)] : [q[0] + (i === 3 ? 0.06 : 0), 0.8 + k * q[1], 0.96 + g]; };
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { P.face(p(i, k, 0), p(i + 1, k, 0), p(i + 1, k, 1), p(i, k, 1), dk, 0.75, [0, k, -1]); P.face(p(i, k, 1), p(i + 1, k, 1), p(i + 1, k, 2), p(i, k, 2), c, [0.85, 0.85, 1.05, 1.05], [0, k, 0.1]); P.face(p(i, k, 1), p(i + 1, k, 1), p(i + 1, k, 2), p(i, k, 2), W0, [0.5, 0.5, 0.85, 0.85], [0, -k, 0.1]); P.face(p(i, 1, 1), p(i + 1, 1, 1), p(i + 1, -1, 1), p(i, -1, 1), W0, 0.6, [0, 0, 1]); const a = p(i, k, 2), b = p(i + 1, k, 2); P.face([a[0], a[1] - 0.05, a[2] + 0.02], [b[0], b[1] - 0.05, b[2] + 0.02], [b[0], b[1] + 0.05, b[2] + 0.02], [a[0], a[1] + 0.05, a[2] + 0.02], 0x54402c, 1, [0, 0, 1]); }
    P.face(p(0, -1, 1), p(0, 1, 1), p(0, 1, 2), p(0, -1, 2), c, 0.9, [-1, 0, 0], true); P.face(p(0, -1, 1), p(0, 1, 1), p(0, 0, 0), p(0, 0, 0), dk, 0.8, [-1, 0, 0]); for (const a of [-1.2, 0.1]) P.box(a, 0.8, 0.78, 0.26, 1.3, 0.05, 0xa88455, 'turl');
    P.M.fine(() => { use(P, T.plaster); P.cyl(-0.5, 1.6, 0.4, 0.12, 0.12, 0.26, 7, 0xd8862e, 't'); });
  } }; };
  /* 쌓은 짚단 */
  F.haystack = (r) => ({ w: 2.4, d: 1.3, h: 1.6, s: [[0, 0.65, 0, 2.3, 1.2, 1.04], [-0.4, 0.65, 1.04, 1.2, 0.8, 0.5]], draw: (P) => {
    use(P, T.grass); for (const e of [[-0.58, 0.65, 0, 1.12, 1.18], [0.58, 0.65, 0, 1.12, 1.18], [0, 0.35, 0.52, 2.2, 0.56], [0, 0.95, 0.52, 2.2, 0.56], [-0.4, 0.65, 1.04, 1.14, 0.62]]) { const Q = P.sub(e[0], e[1], e[2], (r() - 0.5) * 0.08), k = 0.9 + r() * 0.2; Q.box(0, 0, 0, e[3], e[4], 0.52, K.dim(0xb8994e, k), e[2] < 0.1 ? 'frlk' : 'tfrlk', 0.7, 1.05); for (const x of [-0.26, 0.26]) Q.box(x * e[3], 0, 0.005, 0.03, e[4] + 0.015, 0.52, 0x6b5a34, 'tfk'); }
    P.M.fine(() => { for (let i = 0; i < 4; i++) P.sub((r() - 0.5) * 2.6, r() < 0.5 ? 1.5 : -0.2, 0.006, r() * 3).flat(0, 0, 0, 0.5, 0.24, 0xa88c48); });
  } });
  /* 과일 좌판: 비스듬히 기댄 나무 상자 */
  F.stand = (r) => ({ w: 1.9, d: 1.24, h: 0.95, s: [[0, 0.62, 0, 1.86, 1.2, 0.62], [0, 0.62, 0, 1.86, 0.5, 0.86]], draw: (P) => {
    use(P, T.wood); P.box(0, 0.62, 0, 1.86, 0.98, 0.42, 0x7a5638, 'frlk', 0.65);
    for (const s of [0, 1]) for (let i = 0; i < 3; i++) { const Q = P.sub(0, 0.62, 0, s ? Math.PI : 0), a = -0.62 + i * 0.62, x0 = a - 0.29, x1 = a + 0.29, c = pick(r, [0xd98a2e, 0xc9b04a, 0x6a5a3c, 0x9a4e36, 0x74834a]); use(P, T.wood); Q.face([x0, 0.6, 0.4], [x1, 0.6, 0.4], [x1, 0.6, 0.64], [x0, 0.6, 0.64], 0xb08d5c, 0.9, [0, 1, 0]); for (const k of [x0, x1]) Q.face([k, 0.6, 0.4], [k, 0.0, 0.64], [k, 0.0, 0.88], [k, 0.6, 0.64], 0xa07c50, 0.8, [k > a ? 1 : -1, 0, 0], true); if (r() < 0.12) c && Q.face([x0, 0.6, 0.44], [x1, 0.6, 0.44], [x1, 0, 0.68], [x0, 0, 0.68], 0x6b4c31, 0.6, [0, 0, 1]); else { use(P, T.dirt); Q.face([x0, 0.6, 0.6], [x1, 0.6, 0.6], [x1, 0, 0.84], [x0, 0, 0.84], c, 1, [0, 0, 1]); P.M.fine(() => { use(P, T.plaster); for (let j = 0; j < 4; j++) { const b = 0.1 + r() * 0.42; Q.cyl(x0 + 0.08 + r() * 0.42, b, 0.82 - b * 0.4, 0.055, 0.035, 0.06, 5, K.dim(c, 1.1), 't'); } }); } }
    use(P, T.wood); P.box(0, 0.62, 0.86, 1.86, 0.05, 0.08, 0x54402c, 'tfk');
  } });
  /* 내려앉은 천장판: 비스듬히 기댄 콘크리트와 드러난 철근 */
  F.slabfall = (r) => ({ w: 2.6, d: 1.7, h: 1.3, s: [[-0.85, 0.85, 0, 0.8, 1.5, 0.34], [-0.05, 0.85, 0, 0.8, 1.5, 0.76], [0.75, 0.85, 0, 0.8, 1.5, 1.2]], draw: (P) => {
    use(P, T.concrete); const a0 = -1.25, a1 = 1.15, b0 = 0.1, b1 = 1.6, y0 = 0.02, y1 = 1.24, t = 0.17, c = 0x96918a, d = 0x6f6b64;
    P.face([a0, b0, y0 + t], [a0, b1, y0 + t], [a1, b1 - 0.1, y1], [a1, b0 + 0.05, y1], c, [0.8, 0.8, 1, 1], [0, 0, 1]); P.face([a0 + 0.1, b0, 0], [a0 + 0.1, b1, 0], [a1, b1 - 0.1, y1 - t], [a1, b0 + 0.05, y1 - t], d, 0.5, [0, 0, -1]); for (const s of [0, 1]) P.face([a0, s ? b1 : b0, y0], [a0, s ? b1 : b0, y0 + t], [a1, s ? b1 - 0.1 : b0 + 0.05, y1], [a1, s ? b1 - 0.1 : b0 + 0.05, y1 - t], c, 0.8, [0, s ? 1 : -1, 0]); P.face([a1, b0 + 0.05, y1 - t], [a1, b1 - 0.1, y1 - t], [a1, b1 - 0.1, y1], [a1, b0 + 0.05, y1], d, 1.1, [1, 0, 0]);
    use(P, T.steel); for (let i = 0; i < 4; i++) { const b = 0.35 + i * 0.32, e = 0.12 + r() * 0.2; P.face([a1, b, y1 - 0.1], [a1, b + 0.025, y1 - 0.1], [a1 + e, b + 0.025, y1 - 0.02 - r() * 0.2], [a1 + e, b, y1 - 0.06], 0x6a4230, 1, [0, 0, 1], true); }
    use(P, T.concrete); for (let i = 0; i < 7; i++) { const q = P.sub(0.2 + r() * 1.0, r() < 0.5 ? 0.15 + r() * 0.3 : 1.2 + r() * 0.4, 0, r() * 3); q.box(0, 0, 0, 0.2 + r() * 0.24, 0.16 + r() * 0.2, 0.12 + r() * 0.22, pick(r, [0x9a9488, 0x7d7a72, 0xa06a54]), 'tfrlk', 0.75); }
  } });
  /* 기둥: 벽지 바른 것, 콘크리트(작업장은 노랑·검정 띠) */
  const column = (E, kind) => ({ w: 0.4, d: 0.4, h: E.h, s: E.h, draw: (P) => {
    const r = E.r, L = E.look(), work = kind === 'work'; if (work) use(P, T.concrete); else use(P, L.wtex);
    P.box(0, 0.2, 0, 0.4, 0.4, E.h, work ? 0x9a968c : L.wall, 'frlk', 0.76, 0.98);
    if (work) { use(P, T.plaster); for (let i = 0; i < 4; i++) P.box(0, 0.2, 0.55 + i * 0.16, 0.41, 0.41, 0.16, i % 2 ? 0x26282a : 0xd2a22e, 'frlk'); use(P, T.concrete); P.box(0, 0.2, 0, 0.5, 0.5, 0.16, 0x7f7b72, 'tfrlk', 0.75); }
    else { use(P, L.dado ? L.dado[0] : T.wood); P.box(0, 0.2, 0, 0.43, 0.43, L.dado ? L.dado[2] : 0.14, L.dado ? L.dado[1] : 0x6d553b, 'tfrlk', 0.72, 1); }
    if (r() < 0.6) pic(pick(r, work ? ['post1', 'aid'] : ['cal', 'photo1', 'post4']), P.sub(0, 0.2, 0, ((r() * 4) | 0) * Math.PI / 2), 0, 0.212, 1.35, 0.3, 0.36);
  } });

  /* ── 짜임 ── */
  RP.look = function () { if (this.H.look) return this.H.look; const L = K.INNER[this.H.use] || K.INNER.home, d = L.d; return { wall: this.H.tint || L.w[1], wtex: T[L.w[0]], dado: d ? [T[d[0]], d[1], d[2]] : null }; };
  /* 벽 s에서 방 안으로 튀어나온 칸막이벽. want 놓고 싶은 자리(벽 한가운데에서), len 길이, low면 가슴 높이. 놓이면 그 양면이 새 벽이 된다 */
  RP.wing = function (s, want, len, low) {
    const W = this.side[s], th = 0.14, h = low ? 1.14 : this.h, F0 = { w: th, d: len, h: h, s: h, draw: () => {} };
    for (let e = 0; e <= 2.1; e += 0.15) for (const k of e ? [1, -1] : [1]) {
      const t = want + k * e;
      if (Math.abs(t) > W.L / 2 - 1.5 || W.holes.some((q) => t > q.a - (q.door ? 0.8 : 0.17) && t < q.b + (q.door ? 0.8 : 0.17)) || W.used.some((q) => t > q[0] - 0.1 && t < q[1] + 0.1)) continue;
      const P = W.P.sub(t, 0, 0, 0); P.th = W.P.th; P.c = W.P.c; P.s = W.P.s;
      const m = this.ok(P, F0); if (!m) continue;
      W.used.push([t - th / 2 - 0.02, t + th / 2 + 0.02, 0, h]);
      this.put(P, F0, m, 'wing'); this.drawWing(P, len, h, th, low);
      for (const g of [1, -1]) { const nm = 'q' + this.walls.length, o = P.at((g * th) / 2, len / 2, 0); this.side[nm] = { P: K.pose(this.M, o[0], this.y, o[2], W.P.th + (g * Math.PI) / 2), L: len, holes: [], used: [], top: low ? h : 0 }; this.walls.push(nm); }
      return { P: P, len: len };
    }
    return null;
  };
  RP.drawWing = function (P, len, h, th, low) {
    const M = this.M, L = this.look(), farm = this.H.use === 'farm', b = len / 2;
    if (farm) { M.use(T.wood, 1, 2); for (const e of [0.06, b, len - 0.06]) P.box(0, e, 0, 0.12, 0.12, h, 0x6b4c31, 'tfrlk', 0.75); for (let i = 0; i < 4; i++) P.box(0, b, 0.12 + i * 0.27, 0.05, len, 0.18, i % 2 ? 0x9a774a : 0x8a6a42, 'turlf', 0.9); return; }
    const d = L.dado, R = d ? [[0, d[2], d[1], d[0], 0.7, 1.02], [d[2], h, L.wall, L.wtex, 1.02, low ? 1.02 : 0.88]] : [[0, h, L.wall, L.wtex, 0.8, 0.98]];
    for (const e of R) { M.use(e[3], 1, 2); P.box(0, b, e[0], th, len, e[1] - e[0], e[2], 'rl', e[4], e[5]); }
    const c = L.wtex === T.paper ? 0x6d553b : d ? d[1] : 0x8a857a;
    M.use(L.wtex === T.paper ? T.wood : T.plaster, 1, 2); P.box(0, len - 0.02, 0, th + 0.05, 0.1, h, c, 'frlk', 0.8); P.box(0, b, 0, th + 0.03, len - 0.06, 0.09, K.dim(c, 0.85), 'turl', 0.8);
    if (low) P.box(0, b, h - 0.05, th + 0.1, len + 0.08, 0.06, c, 'tufrl');
  };
  /* 칸막이벽 n장을 긴 쪽을 따라 고르게. 문 맞은편 긴 벽과 문 쪽 긴 벽에서 번갈아 나온다 */
  RP.wings = function (n, low) {
    const long = this.w >= this.d, A = long ? ['n', 's'] : ['w', 'e'], L = long ? this.w : this.d, S = long ? this.d : this.w, r = this.r, door = this.doorAt().s, first = A.indexOf(OPP[door]) >= 0 ? A.indexOf(OPP[door]) : r() < 0.5 ? 0 : 1; let m = 0;
    for (let i = 0; i < n; i++) {
      const u = -L / 2 + ((i + 1) * L) / (n + 1), lo = low === undefined ? r() < 0.4 : low, len = Math.max(1.7, Math.min(3.6, S * (0.36 + r() * 0.12), S - 1.7));
      for (const j of [0, 1]) { const s = A[(first + i + j) % 2], g = s === 'n' || s === 'e' ? 1 : -1; if (this.wing(s, g * u, len, lo)) { m++; break; } }
    }
    return m;
  };
  /* 기둥 줄과 그 위의 보 */
  RP.columns = function (kind) {
    const long = this.w >= this.d, L = long ? this.w : this.d, S = long ? this.d : this.w, rows = S > 11.5 ? [-S / 6, S / 6] : [S * 0.09 * (this.r() < 0.5 ? 1 : -1)], n = Math.max(1, Math.round(L / 5.6) - 1), dn = (v) => this.avoid.some((a) => a.x1 - a.x0 > 1.9 && a.z1 - a.z0 > 0.9 && (long ? this.cz + v > a.z0 - 0.3 && this.cz + v < a.z1 + 0.3 : this.cx + v > a.x0 - 0.3 && this.cx + v < a.x1 + 0.3) && (a.x1 - a.x0 > 3 || a.z1 - a.z0 > 3));
    for (const v of rows) {
      if (dn(v)) continue;
      let m = 0;
      for (let i = 0; i < n; i++) for (const e of [0, 0.35, -0.35, 0.7, -0.7]) { const u = -L / 2 + ((i + 1) * L) / (n + 1) + e, F0 = column(this, kind), P = K.pose(this.M, long ? this.cx + u : this.cx + v, this.y, (long ? this.cz + v : this.cz + u) - 0.2, 0), k = this.ok(P, F0); if (k) { this.put(P, F0, k, 'col'); m++; break; } }
      if (m) { const P = K.pose(this.M, long ? this.cx : this.cx + v, this.y, long ? this.cz + v : this.cz, long ? 0 : Math.PI / 2); this.M.use(kind === 'work' ? T.concrete : T.plaster, 1, 2); P.box(0, 0, this.h - 0.24, L, 0.3, 0.24, kind === 'work' ? 0x8d897f : 0xc9c4b4, 'fku', 1.15, 0.9); }
    }
  };
  /* 큰 것을 긴 쪽을 따라 n군데에. mk(i)가 물건을 준다 */
  RP.isles = function (n, mk, o) {
    const long = this.w >= this.d, L = long ? this.w : this.d, S = long ? this.d : this.w, two = S > 9.5 && n > 2, m = two ? Math.ceil(n / 2) : n, out = [];
    for (let i = 0; i < n; i++) { const a = -L / 2 + (((two ? i >> 1 : i) + 0.5) * L) / m, b = two ? (i % 2 ? S / 4.4 : -S / 4.4) : 0, t = this.mid(mk(i), Object.assign({ near: { x: this.cx + (long ? a : b), z: this.cz + (long ? b : a) }, gap: 0.8 }, o)); if (t) out.push(t); }
    return out;
  };
  /* 아직 가장 넓게 비어 있는 자리를 찾아 채운다(물건·벽·문 앞에서 min m 넘게 떨어진 곳만, n번까지). mk(i)는 물건, after(놓인 것)는 곁들일 것 */
  RP.fill = function (n, min, mk, after) {
    const q = this.R, r = this.r;
    for (let i = 0; i < n; i++) {
      let best = null, bd = min;
      for (let x = q.x0 + 0.5; x < q.x1; x += 0.5) for (let z = q.z0 + 0.5; z < q.z1; z += 0.5) {
        let d = Math.min(x - q.x0, q.x1 - x, z - q.z0, q.z1 - z); const far = (b) => Math.hypot(Math.max(0, b.x0 - x, x - b.x1), Math.max(0, b.z0 - z, z - b.z1));
        for (const b of this.taken) { if (d < bd) break; d = Math.min(d, far(b)); } for (const b of this.avoid) { if (d < bd) break; d = Math.min(d, far(b) + 0.5); } for (const b of this.solids) { if (d < bd) break; d = Math.min(d, far(b)); }
        for (const l of this.loot) { if (d < bd) break; d = Math.min(d, Math.hypot(l.x - x, l.z - z) + 0.6); }
        if (d > bd) { bd = d; best = { x: x, z: z }; }
      }
      if (!best) return;
      const t = this.mid(mk(i), { near: best, gap: 0.55, th: r() < 0.35 ? (this.w >= this.d ? Math.PI / 2 : 0) : undefined }); if (!t) return; if (after) after(t);
    }
  };
  const FILL = {
    home: [(E, i) => (i % 2 ? F.table(E.r) : F.lowtable(E.r)), (E, t) => { if (t.F.chairs !== undefined) E.chairs(t, 3); else E.rug(pick(E.r, ['rug1', 'rug2', 'rug3']), 2.2, 1.55, t.P.at(0, 0.3, 0).reduce((o, v, i) => (i === 0 ? { x: v } : i === 2 ? Object.assign(o, { z: v }) : o), {})); }],
    inn: [(E, i) => (i % 2 ? F.lowtable(E.r) : F.table(E.r)), (E, t) => { if (t.F.chairs !== undefined) E.chairs(t, 3); }],
    office: [(E, i) => (i % 2 ? F.table(E.r, { w: 1.8, d: 0.9 }) : F.cubicle(E.r)), (E, t) => { if (t.F.chairs !== undefined) E.chairs(t, 4); }],
    shop: [(E, i) => (i % 2 ? F.pallet(E.r) : F.stand(E.r))], school: [(E, i) => (i % 2 ? F.stack(E.r, {}) : F.table(E.r, { w: 1.9, d: 0.9 })), (E, t) => { if (t.F.chairs !== undefined) E.chairs(t, 4); }],
    clinic: [(E, i) => (i % 2 ? F.stack(E.r, { kind: 'jars', w: 1.6 }) : F.cbed(E.r))], barracks: [(E, i) => (i % 2 ? F.pallet(E.r, { st: 'st1' }) : F.table(E.r, { w: 1.7, d: 0.85 })), (E, t) => { if (t.F.chairs !== undefined) E.chairs(t, 4, 'stool'); }],
    work: [(E, i) => (i % 2 ? F.engine(E.r) : F.pallet(E.r, { st: 'st2' }))], store: [(E) => F.pallet(E.r)], boat: [(E, i) => (i % 2 ? F.nets(E.r) : F.pallet(E.r, { st: 'st5' }))], farm: [(E, i) => (i % 2 ? F.pallet(E.r, { st: 'st4' }) : F.haystack(E.r))], bare: [(E, i) => (i % 2 ? F.pallet(E.r) : F.rubble(E.r))]
  };
  /* 마지막으로 빈 마루를 메운다. rooms.js가 모든 방에 부른다 */
  K.fillRoom = function (E, use) { const L = FILL[use]; if (!L || E.area < 26) return; E.fill(1 + Math.min(5, (E.area / 45) | 0), 1.75, (i) => L[0](E, i), L[1] && ((t) => L[1](E, t))); };
  const cross = (E) => (E.w >= E.d ? Math.PI / 2 : 0), num = (A, a, b, k) => Math.max(0, Math.min(k, Math.round((A - a) / b)));

  /* 쓰임새마다 [가구보다 먼저, 가구를 놓은 다음] */
  K.HALL = {
    home: [(E) => { E.wings(1 + num(E.area, 60, 40, 2)); }, (E) => {
      const r = E.r, A = E.area; if (A < 62) return;
      if (E.f > 0 || E.H.bed) { const s = E.wall(F.sofa(r), { at: 'mid' }); if (s) { const p = s.P.at(0, 1.5, 0); E.rug(pick(r, ['rug1', 'rug2', 'rug3']), 2.2, 1.55, { x: p[0], z: p[2] }); E.mid(F.lowtable(r), { near: { x: p[0], z: p[2] }, th: s.P.th, gap: 0.1 }); } const t = E.mid(F.table(r), { gap: 0.6 }); E.chairs(t, 3); E.wall(F.shelf(r, { kind: 'book' })); if (A > 100) { E.wall(F.bed(r), { at: 'corner' }); E.wall(F.kitchen(r, { w: 1.7 }), { at: 'corner' }); } }
      else { const b = E.wall(F.bed(r, { wide: true, head: true }), { at: 'corner', far: E.doorAt() }) || E.wall(F.bed(r), { at: 'corner' }); if (b) E.wall(F.night(r), { near: b.P }); E.wall(F.robe(r), { at: 'corner' }); E.wall(F.chest(r)); if (A > 90) { E.wall(F.desk(r, { pc: false }), { win: true }); E.wall(F.sofa(r, { n: 2 })); E.wall(F.robe(r, { n: 3 })); } }
      E.wall(F.crates(r)); E.wall(F.plant(r), { at: 'corner' });
    }],
    office: [(E) => { E.wings(1 + num(E.area, 95, 60, 2), E.r() < 0.5 ? false : undefined); if (E.area > 84) E.columns(); E.isles(1 + num(E.area, 62, 34, 4), () => F.cubicle(E.r), { gap: 0.95 }); }, (E) => { const r = E.r; if (E.area > 90) { E.isles(num(E.area, 60, 60, 2), () => F.stack(r, { kind: 'jars' })); E.wall(F.cabinet(r)); E.wall(F.cabinet(r)); } }],
    shop: [(E) => { if (E.area > 90) { E.wings(1, false); E.columns(); } }, (E) => { const r = E.r, A = E.area; E.isles(1 + num(A, 60, 30, 5), (i) => (i % 3 === 1 ? F.stand(r) : F.gondola(r, { w: 2.2 })), { th: r() < 0.5 ? cross(E) : undefined, gap: 0.85 }); if (A > 80) E.isles(1 + num(A, 90, 60, 2), () => F.pallet(r)); }],
    inn: [(E) => { E.wings(1 + num(E.area, 70, 34, 3), E.f === 0 ? undefined : false); if (E.f === 0 && E.area > 84) E.columns(); }, (E) => {
      const r = E.r, A = E.area;
      if (E.f === 0) { for (const t of E.isles(1 + num(A, 70, 30, 3), () => F.table(r), { gap: 0.72 })) E.chairs(t, 3); }
      else for (let i = 0; i < 1 + num(A, 62, 22, 3); i++) { const b = E.wall(F.bed(r, { head: true, quilt: 1 + (i % 3) }), { at: 'corner' }) || E.wall(F.bed(r), { at: 'corner' }); if (!b) break; E.wall(F.night(r), { near: b.P }); if (i % 2) E.wall(F.robe(r), { near: b.P }); }
    }],
    school: [null, (E) => { const r = E.r, A = E.area; if (A > 84) E.columns(); E.isles(1 + num(A, 70, 32, 4), () => F.stack(r, { kind: 'book' }), { th: cross(E) }); if (A > 80) { const t = E.mid(F.table(r, { w: 2.2, d: 1.0, n: 6 }), { gap: 0.7 }); E.chairs(t, 5); E.wall(F.shelf(r, { kind: 'book' })); E.wall(F.shelf(r, { kind: 'book' })); E.wall(F.bench(r, { w: 1.6 })); } }],
    clinic: [(E) => { E.wings(1 + num(E.area, 66, 34, 3), false); if (E.area > 100) E.columns(); }, (E) => { const r = E.r; E.isles(num(E.area, 50, 44, 3), () => F.stack(r, { kind: 'jars', w: 1.8 }), { th: cross(E) }); E.wall(F.cbed(r)); E.wall(F.bench(r, { w: 1.6 })); }],
    barracks: [(E) => { if (E.area > 84) E.columns(); E.isles(1 + num(E.area, 70, 44, 3), () => F.lockwall(E.r), { th: cross(E) }); }, (E) => { const r = E.r; if (E.area > 80) for (const t of E.isles(1 + num(E.area, 110, 60, 2), () => F.pallet(r, { st: 'st1' }))) void t; }],
    work: [(E) => { const r = E.r, A = E.area; if (A > 84) E.columns('work'); E.isles(1 + num(A, 72, 40, 4), (i) => (i % 2 ? F.bigmach(r) : F.belt(r)), { gap: 0.9 }); }, (E) => { const r = E.r, A = E.area; E.isles(1 + num(A, 80, 36, 4), () => F.pallet(r, { st: 'st2' })); if (A > 100) { E.wall(F.rack(r)); E.wall(F.workbench(r, { board: true })); } }],
    store: [(E) => { const r = E.r, A = E.area; if (A > 100) E.columns('work'); E.isles(2 + num(A, 70, 26, 6), () => F.rack2(r, { w: A > 90 ? 3.3 : 2.6 }), { th: r() < 0.6 ? undefined : cross(E), gap: 0.95 }); }, (E) => { const r = E.r; E.isles(2 + num(E.area, 70, 26, 6), () => F.pallet(r)); }],
    boat: [(E) => { const r = E.r, A = E.area; if (A > 110) E.columns('work'); E.isles(1 + num(A, 100, 60, 2), () => F.skiff(r), { gap: 0.85 }); }, (E) => { const r = E.r; E.isles(1 + num(E.area, 70, 34, 3), () => F.pallet(r, { st: 'st5' })); E.wall(F.buoys(r)); }],
    farm: [(E) => { E.wings(1 + num(E.area, 66, 30, 4), true); if (E.area > 120) E.columns('work'); }, (E) => { const r = E.r, A = E.area; E.isles(1 + num(A, 70, 34, 4), (i) => (i % 2 ? F.pallet(r, { st: 'st4' }) : F.haystack(r))); }],
    bare: [(E) => { E.wings(1 + num(E.area, 84, 40, 2)); if (E.area > 90) E.columns('work'); E.isles(1 + num(E.area, 90, 50, 2), () => F.slabfall(E.r), { gap: 0.8 }); }, (E) => { const r = E.r; E.wall(F.fallen(r)); E.wall(F.crates(r)); if (E.area > 90) E.mid(F.pallet(r), { gap: 0.8 }); }]
  };
})();
