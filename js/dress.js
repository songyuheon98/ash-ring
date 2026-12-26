/* 잿빛 고리 · dress — 건물 바깥 살림: 옥상의 물탱크·환풍기·접시 안테나·빨랫줄·화분, 벽의 실외기·홈통·계량기·가스통·문패·장작더미.
   K.dressBlds()는 모든 장소가 선 다음 places7.js가 부른다. extras: false인 건물은 건너뛴다.
   부딪히는 것은 옥상 물탱크와 환풍기 상자, 땅의 큰 물건뿐이고, 물자·층계·다른 상자·문·창 앞에는 놓지 않는다 */
(function () {
  'use strict';
  const G = window.G, K = G.kit, T = G.TEX, D = (K.D = {});
  const pick = (r, L) => L[(r() * L.length) | 0];
  const FACE = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };

  /* ── 옥상에 놓는 것 ── P는 놓을 자리(가운데 바닥), w·d는 차지하는 네모, s는 부딪히는 높이 */
  D.tank = (r) => { const c = pick(r, [0xd9a93a, 0x3f7fb0, 0xc9ccc4]), leg = r() < 0.3; return { w: 1.35, d: 1.35, s: 1.6, draw: (P) => { const M = P.M, y = leg ? 0.42 : 0.18; M.use(leg ? T.steel : T.concrete, 0, 1); if (leg) { for (const i of [-1, 1]) for (const j of [-1, 1]) P.box(i * 0.42, j * 0.42, 0, 0.08, 0.08, 0.4, 0x6d7478, 'fr', 0.75); P.box(0, 0, 0.36, 1.05, 1.05, 0.06, 0x6d7478, 'frlk'); } else P.box(0, 0, 0, 1.2, 1.2, 0.18, 0x8d8f86, 'tfrlk', 0.8); M.use(T.plaster, 0, 0); P.cyl(0, 0, y, 0.55, 0.6, 0.5, 9, c, '', 0.7, 0.9); P.cyl(0, 0, y + 0.5, 0.6, 0.57, 0.5, 9, c, '', 1, 1.04); P.cyl(0, 0, y + 1.0, 0.57, 0.16, 0.18, 9, c, '', 1.05); M.use(T.steel, 0, 1); M.fine(() => P.box(0, 0, y + 1.16, 0.3, 0.3, 0.05, K.dim(c, 0.7), 'tfr')); } }; };
  D.ac = (r) => ({ w: 0.9, d: 0.42, s: 0, draw: (P) => { const M = P.M; M.use(T.steel, 0, 1); P.box(0, 0, 0.06, 0.86, 0.34, 0.62, 0xcfd2ca, 'tfrlk', 0.72, 1); P.panel(-0.32, 0.12, 0.14, 0.58, 0.173, 0x34393b); P.panel(-0.34, 0.34, 0, 0.06, 0.12, 0x54585a); M.fine(() => { for (let i = 0; i < 2; i++) P.panel(-0.32, 0.12, 0.26 + i * 0.14, 0.28 + i * 0.14, 0.176, 0x9da19c); }); } });
  D.vent = (r) => { const big = r() < 0.5; return big ? { w: 1.1, d: 0.9, s: 0.75, draw: (P) => { P.M.use(T.steel, 0, 0); P.box(0, 0, 0, 1.05, 0.85, 0.62, 0x8f9692, 'frlk', 0.75); P.box(0, 0, 0.62, 1.15, 0.95, 0.1, 0x7d8480, 'tfrlk'); P.panel(-0.42, 0.42, 0.14, 0.52, 0.43, 0x33383a); P.M.fine(() => { for (let i = 0; i < 3; i++) P.panel(-0.42, 0.42, 0.2 + i * 0.12, 0.225 + i * 0.12, 0.434, 0xa7ada8); }); } } : { w: 0.5, d: 0.5, s: 0, draw: (P) => { P.M.use(T.steel, 0, 1); P.cyl(0, 0, 0, 0.12, 0.12, 0.7, 7, 0x8f9692, '', 0.75); P.cyl(0, 0, 0.7, 0.2, 0.05, 0.16, 7, 0xa7ada8); } }; };
  D.dish = (r) => ({ w: 0.8, d: 0.8, s: 0, draw: (P) => { const M = P.M, c = K.rgb(0xd0d2cc), o = [0, 0.02, 0.72]; M.use(T.steel, 0, 1); P.box(0, -0.1, 0, 0.06, 0.06, 0.72, 0x6d7478, 'frlk'); const n = 8; for (let i = 0; i < n; i++) { const q = (a) => [Math.cos(a) * 0.4, 0.16 - Math.sin(a) * 0.16, 0.72 + Math.sin(a) * 0.36], a = q((i / n) * 6.283), b = q(((i + 1) / n) * 6.283); P.face(o, a, b, b, c, [0.7, 1, 1], [0, 0.9, 0.42], true); } P.face([-0.015, 0.02, 0.5], [0.015, 0.02, 0.5], [0.015, 0.42, 0.88], [-0.015, 0.42, 0.88], 0x6d7478, 1, [0, 0, 1], true); P.box(0, 0.42, 0.85, 0.07, 0.07, 0.07, 0x3a3d40, 'tufrlk'); } });
  D.line = (r) => ({ w: 3.4, d: 0.5, s: 0, draw: (P) => { const M = P.M; M.use(T.steel, 0, 1); for (const s of [-1, 1]) { P.box(s * 1.6, 0, 0, 0.05, 0.05, 1.75, 0x7d8480, 'frlk', 0.8); P.box(s * 1.6, 0, 1.7, 0.05, 0.5, 0.05, 0x7d8480, s > 0 ? 'tr' : 'tl'); } P.box(0, 0.2, 1.72, 3.2, 0.012, 0.012, 0xb9b6a8, 'tf'); P.box(0, -0.2, 1.72, 3.2, 0.012, 0.012, 0xb9b6a8, 'tk'); M.use(T.cloth, 0, 1); let a = -1.4; while (a < 1.1) { const w = 0.35 + r() * 0.55, l = 0.5 + r() * 0.55, b = r() < 0.5 ? 0.2 : -0.2, c = K.rgb(pick(r, [0xd8d4c6, 0x7d95a6, 0xc7a85c, 0xb0674e, 0x9aa090, 0x55606e])), t = (r() - 0.5) * 0.16; if (a + w > 1.5) break; P.face([a, b + t, 1.72 - l], [a + w, b + t * 0.6, 1.72 - l * (0.9 + r() * 0.12)], [a + w, b, 1.72], [a, b, 1.72], c, [0.78, 0.8, 1, 1], [0, 1, 0], true); a += w + 0.12 + r() * 0.25; } } });
  D.pots = (r) => ({ w: 1.6, d: 0.5, s: 0, draw: (P) => { const M = P.M; for (let i = 0; i < 3; i++) { const a = -0.52 + i * 0.52, t = r(); M.use(T.plaster, 0, 1); if (t < 0.6) { P.cyl(a, 0, 0, 0.14, 0.2, 0.3, 6, pick(r, [0x9a5a3e, 0x7a4a34, 0xb8a888]), 't', 0.75); M.use(T.cloth, 0, 1); for (let k = 0; k < 3; k++) { const e = k * 2.09 + r(), h = 0.25 + r() * 0.3, u = Math.cos(e), v = Math.sin(e); P.face([a, 0, 0.28], [a + u * 0.12 - v * 0.05, v * 0.12 + u * 0.05, 0.3 + h * 0.6], [a + u * 0.2, v * 0.2, 0.3 + h], [a + u * 0.12 + v * 0.05, v * 0.12 - u * 0.05, 0.3 + h * 0.6], K.dim(0x5f7a44, 0.8 + r() * 0.4), [0.6, 0.9, 1.1, 0.9], [0, 0, 1], true); } } else { P.cyl(a, 0, 0, 0.15, 0.24, 0.32, 7, 0x6a3f2a, '', 0.7); P.cyl(a, 0, 0.32, 0.24, 0.13, 0.28, 7, 0x75472f, 't', 1); } } } });
  D.box = (r) => ({ w: 0.8, d: 0.8, s: 0.62, draw: (P) => { const M = P.M, c = pick(r, [0xa8834f, 0x9a7a4e, 0x6f7f5c]); M.use(T.wood, 0, 1); P.box(0, 0, 0, 0.72, 0.72, 0.62, c, 'tfrlk', 0.75); for (const y of [0.03, 0.5]) for (const s of [-1, 1]) P.box(0, s * 0.37, y, 0.74, 0.02, 0.09, K.dim(c, 0.72), s > 0 ? 'tf' : 'tk'); } });
  D.mast = (r) => ({ w: 0.5, d: 0.5, s: 0, draw: (P) => { const M = P.M; M.use(T.steel, 0, 1); P.box(0, 0, 0, 0.3, 0.3, 0.06, 0x6d7478, 'tfrlk'); P.box(0, 0, 0, 0.045, 0.045, 2.6, 0x9aa19e, 'frlk'); for (const e of [[2.4, 0.9], [2.15, 0.7], [1.9, 0.5]]) P.box(0, 0, e[0], e[1], 0.03, 0.03, 0x9aa19e, 'tfk'); } });

  /* 자리 고르기: 네모 [x0, x1, z0, z1] 안에서, 상자·물자·층계와 겹치지 않는 곳 */
  function clear(x0, x1, z0, z1, y, h, m, avoid) {
    for (const b of G.nearBoxes(x0 - m, x1 + m, z0 - m, z1 + m, [], true)) if (b.y1 > y + 0.06 && b.y0 < y + h) return false;
    for (const s of G.lootSpots) { const sy = s.y === undefined ? G.floorAt(s.x, s.z) : s.y; if (Math.abs(sy - y) < 1.4 && s.x > x0 - 0.55 && s.x < x1 + 0.55 && s.z > z0 - 0.55 && s.z < z1 + 0.55) return false; }
    for (const a of avoid) if (x0 < a.x1 && x1 > a.x0 && z0 < a.z1 && z1 > a.z0) return false;
    return true;
  }
  const spread = (F0, th) => { const q = Math.abs(Math.sin(th)) > 0.5; return [(q ? F0.d : F0.w) / 2, (q ? F0.w : F0.d) / 2]; };

  function roofDress(b, M, r, cap, soft) {
    const y = b.top, avoid = [], A = (b.x1 - b.x0) * (b.z1 - b.z0), use = b.lo && b.o ? [].concat(b.o.use || 'home')[0] : 'home';
    for (const q of G.stairs) if (G.blds[q.b] === b && q.y1 > b.top - 0.6) avoid.push({ x0: Math.min(q.x0, q.x1) - 1.2, x1: Math.max(q.x0, q.x1) + 1.2, z0: Math.min(q.z0, q.z1) - 1.2, z1: Math.max(q.z0, q.z1) + 1.2 });
    if (b.hole) avoid.push({ x0: b.hole.x0 - 0.9, x1: b.hole.x1 + 0.9, z0: b.hole.z0 - 0.9, z1: b.hole.z1 + 0.9 });
    const homey = use === 'home' || use === 'inn' || use === 'shop', L = [D.tank(r)];
    if (homey) { L.push(D.line(r), D.pots(r), D.dish(r)); if (A > 90) L.push(D.pots(r), D.ac(r)); } else { L.push(D.vent(r), D.ac(r), D.ac(r)); if (A > 90) L.push(D.vent(r), D.mast(r), D.box(r)); }
    if (r() < 0.5) L.push(D.box(r)); if (r() < 0.4) L.push(D.vent(r));
    const x0 = b.x0 + 0.42, x1 = b.x1 - 0.42, z0 = b.z0 + 0.42, z1 = b.z1 - 0.42;
    for (const F0 of L) {
      if (soft && F0.s) continue;                             // 옛 집 옥상의 물탱크는 places3.js가 이미 놓았다
      if (F0 !== L[0] && (r() < 0.2 || M.m > cap)) continue;
      for (let i = 0; i < 26; i++) {                          // 난간 가까이부터: 한가운데는 비워 총싸움할 자리를 남긴다
        const th = [0, Math.PI / 2, Math.PI, -Math.PI / 2][(r() * 4) | 0], e = spread(F0, th), k = (r() * 4) | 0, t = r(), w = x1 - x0 - e[0] * 2, d = z1 - z0 - e[1] * 2;
        if (w < 0.3 || d < 0.3) continue;
        const u = i < 18 ? r() * 0.22 : r() * 0.5, x = x0 + e[0] + w * (k === 0 ? u : k === 1 ? 1 - u : t), z = z0 + e[1] + d * (k === 2 ? u : k === 3 ? 1 - u : t);
        if (!clear(x - e[0], x + e[0], z - e[1], z + e[1], y, 1.9, F0.s ? 0.62 : 0.05, avoid)) continue;
        const P = K.pose(M, x, y, z, th);
        F0.draw(P); if (F0.s) P.solid(0, 0, 0, F0.w - 0.1, F0.d - 0.1, F0.s);
        avoid.push({ x0: x - e[0] - (F0.s ? 0.65 : 0.1), x1: x + e[0] + (F0.s ? 0.65 : 0.1), z0: z - e[1] - (F0.s ? 0.65 : 0.1), z1: z + e[1] + (F0.s ? 0.65 : 0.1) });
        break;
      }
    }
  }

  /* ── 벽에 붙는 것 ── 벽의 자세 Q(가운데, 바깥이 b). holes: 이 벽의 뚫린 곳 [{a, b, y0, y1, door}] (a는 벽 방향) */
  K.dressWalls = function (M, W, r, o) {
    const plates = { home: ['문패', '김씨네', '고씨네', '강씨네', '양씨네', '송씨네', '문씨네'], office: ['사무실', '관계자 외 출입 금지'], shop: ['영업 중', '외상 사절'], inn: ['빈방 있음', '영업 중'], school: ['교무실', '정숙'], clinic: ['진료 중', '접수'], barracks: ['초소', '용무자 외 출입 금지'], work: ['안전제일', '작업 중'], store: ['창고', '적재 금지'], boat: ['선구 창고', '그물 말림'], farm: ['감귤 창고', '농기구'] };
    const cap = o.cap || 1e9;
    for (const w of W) {
      const Q = w.Q, L = w.L, free = (a, la, y0, y1) => a - la / 2 > -L / 2 + 0.05 && a + la / 2 < L / 2 - 0.05 && !w.used.some((e) => a - la / 2 < e.b && a + la / 2 > e.a && y0 < e.y1 && y1 > e.y0);
      const ground = (a, b) => { const p = Q.at(a, b, 0); return Math.abs(G.floorAt(p[0], p[2]) - (Q.y)) < 0.22; };
      const open = (a, la, d, h) => { const p = Q.at(a - la / 2, 0.24, 0), q = Q.at(a + la / 2, 0.24 + d, 0); return clear(Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[2], q[2]), Q.y, h, 0.02, []); };
      const try1 = (la, y0, y1, d, fn, n, near) => { for (let i = 0; i < (n || 8); i++) { const a = near !== undefined ? near + (i % 2 ? 1 : -1) * i * 0.12 : (r() - 0.5) * (L - la - 0.2); if (!free(a, la + 0.1, y0, y1)) continue; if (d && (!ground(a, d) || !open(a, la, d, y1))) continue; w.used.push({ a: a - la / 2, b: a + la / 2, y0: y0, y1: y1 }); fn(a); return true; } return false; };
      const door = w.used.find((e) => e.door);
      if (door) {                                            // 문 옆의 이름판과 전등
        const s = r() < 0.5 ? 1 : -1, T0 = plates[o.use] || plates.home, t = pick(r, T0), pw = t.length > 5 ? 0.62 : 0.4, dark = r() < 0.5;
        try1(pw, 1.4, 1.66, 0, (a) => { const p = Q.at(a, 0.045, 1.53); G.sign({ x: p[0], y: p[1], z: p[2], th: Q.th, w: pw, h: 0.18, text: t === '문패' ? pick(r, ['바람집', '돌담집', '큰집', '끝집']) : t, st: 'plate', bg: dark ? 0x4a3828 : 0xd8d2be, fg: dark ? 0xf0e8d2 : 0x2c241c, dep: 0 }); M.use(T.wood, 0, 1); Q.box(a, 0.02, 1.42, pw + 0.04, 0.035, 0.22, 0x3d2f24, 'turl'); }, 6, s > 0 ? door.b + 0.42 : door.a - 0.42);
       
      }
      if (r() < 0.5 && M.m < cap && !w.noAC) try1(0.95, 0, 0.8, 0.5, (a) => { D.ac(r).draw(Q.sub(a, 0.24, 0.02, 0)); M.use(T.steel, 0, 1); M.fine(() => Q.box(a + 0.36, 0.03, 0.55, 0.05, 0.05, 1.5, 0xc9c4b4, 'frl')); });
      if (w.n > 1 && r() < 0.6) for (let f = 1; f < w.n; f++) if (r() < 0.6 && M.m < cap) try1(0.95, f * w.H + 0.12, f * w.H + 0.95, 0, (a) => { const y = f * w.H + 0.24; D.ac(r).draw(Q.sub(a, 0.26, y, 0)); M.use(T.steel, 0, 1); for (const s of [-0.3, 0.3]) { Q.box(a + s, 0.22, y, 0.04, 0.44, 0.04, 0x54585a, 'uf'); } });
      if (r() < 0.5 && M.m < cap) try1(0.42, 1.25, 1.85, 0, (a) => { M.use(T.steel, 0, 1); Q.box(a, 0.07, 1.3, 0.34, 0.14, 0.46, 0x9aa19c, 'tufrl', 0.85); Q.panel(a - 0.1, a + 0.1, 1.5, 1.68, 0.144, 0x2c3236); Q.box(a, 0.03, 1.76, 0.04, 0.05, Math.max(0.1, w.h - 1.9), 0x7d8480, 'frl'); });
      if (o.use !== 'bare' && r() < 0.34 && M.m < cap) try1(0.85, 0, 1.15, 0.42, (a) => { M.use(T.steel, 0, 1); for (const s of [-0.2, 0.2]) { Q.cyl(a + s, 0.24, 0, 0.16, 0.17, 0.86, 7, 0x8a9096, 't', 0.7, 1); Q.box(a + s, 0.24, 0.86, 0.1, 0.1, 0.12, 0xb98a34, 'tfrl'); } Q.box(a, 0.04, 0.7, 0.85, 0.03, 0.05, 0x3a3d40, 'tf'); });
      if (o.homey && r() < 0.42 && M.m < cap) try1(1.5, 0, 0.95, 0.42, (a) => { M.use(T.wood, 0, 1); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { if (r() < 0.06) continue; const x = a - 0.58 + i * 0.22 + (j % 2) * 0.1, y = j * 0.21, k = 0.8 + r() * 0.4; Q.panel(x - 0.1, x + 0.1, y + 0.01, y + 0.2, 0.44 + r() * 0.05, K.dim(pick(r, [0x9a774a, 0xb08d5c]), k), 0.8, 1); } Q.box(a, 0.23, 0, 1.36, 0.4, 0.63, 0x54402c, 'trlf', 0.6); });
      else if (o.homey && r() < 0.5 && M.m < cap) try1(1.6, 0, 0.7, 0.5, (a) => D.pots(r).draw(Q.sub(a, 0.28, 0, 0)));
      else if (!o.homey && r() < 0.4 && M.m < cap) try1(1.3, 0, 1.2, 0.55, (a) => { M.use(T.wood, 0, 1); const P = Q.sub(a, 0.12, 0, 0); for (let i = 0; i < 3; i++) P.face([-0.6, 0.34 - i * 0.05, 0], [0.6, 0.34 - i * 0.05, 0], [0.6, 0.02 - i * 0.0, 1.15 - i * 0.03], [-0.6, 0.02, 1.15 - i * 0.03], K.dim(0x9a774a, 0.55 + i * 0.05), 1, [0, 1, 0]); for (let i = 0; i < 6; i++) { const y = i * 0.2, t = (v) => 0.36 - (v / 1.15) * 0.32; P.face([-0.62, t(y), y], [0.62, t(y), y], [0.62, t(y + 0.12), y + 0.12], [-0.62, t(y + 0.12), y + 0.12], 0xa88455, [0.8, 0.8, 1, 1], [0, 1, 0]); } });
    }
  };

  /* 홈통: 지붕 물이 내려오는 관 */
  K.downpipe = function (Q, a, h, col) { Q.M.use(T.steel, 0, 1); Q.box(a, 0.07, 0.18, 0.09, 0.09, h - 0.2, col, 'frl', 0.72, 1); Q.box(a, 0.13, 0.1, 0.09, 0.2, 0.09, col, 'tfrl', 0.7); for (const y of [0.9, h * 0.62]) Q.panel(a - 0.085, a + 0.085, y, y + 0.05, 0.12, 0x5d6466); };

  /* 옛 집(G.house) 한 채: 덧창이나 창 차양, 벽의 살림, 옥상의 빨래와 화분, 큰 창고의 이름판 */
  function dressHouse(H) {
    const R = H.room, M = K.mesh(), r = K.seed(H.cx, H.cz, 57), W = [], use = R ? R.use : 'home', x0 = H.cx - H.w / 2 - 0.15, x1 = H.cx + H.w / 2 + 0.15, z0 = H.cz - H.d / 2 - 0.15, z1 = H.cz + H.d / 2 + 0.15;
    const homey = use === 'home' || use === 'farm', shut = !H.big && r() < 0.5 ? pick(r, [0x2f5a6a, 0x6a4a34, 0x3b4f63, 0x8c6b3c]) : null, cap = H.big ? 220 : 170;
    for (const s of ['n', 'e', 's', 'w']) {
      const ns = s === 'n' || s === 's', L = ns ? H.w : H.d, k = s === 's' || s === 'w' ? 1 : -1, Q = K.pose(M, ns ? H.cx : s === 'w' ? x0 : x1, H.y, ns ? (s === 'n' ? z0 : z1) : H.cz, FACE[s]), used = [];
      if (s === H.door) {
        const a0 = -H.dw / 2 - 0.45, a1 = H.dw / 2 + 0.22, ac = [H.dw / 2 + 0.6, H.dw / 2 + 1.6]; used.push({ a: Math.min(a0 * k, a1 * k), b: Math.max(a0 * k, a1 * k), y0: 0, y1: H.dh + 0.5, door: true }, { a: Math.min(ac[0] * k, ac[1] * k), b: Math.max(ac[0] * k, ac[1] * k), y0: 0, y1: 0.95 });
        if (H.big && H.h > H.dh + 1.25 && H.dw > 2.4) { const p = Q.at(0, 0.05, H.dh + 0.86); G.sign({ x: p[0], y: p[1], z: p[2], th: Q.th, w: 2.2, h: 0.46, text: pick(r, { boat: ['선구 창고', '공동 어구 창고'], work: ['공동 작업장', '정비 창고'], farm: ['감귤 선과장', '마을 곳간'], store: ['공동 창고', '자재 창고', '보급 창고'] }[use] || ['공동 창고']), bg: pick(r, [0x26425a, 0x3d3a30, 0x5a4030]), fg: 0xf0e8d2, st: 'board' }); M.use(T.wood, 0, 1); Q.box(0, 0.02, H.dh + 0.6, 2.28, 0.05, 0.52, 0x3a3128, 'turl'); }
      } else if (L > 5) {
        used.push({ a: -0.95, b: 0.95, y0: 0.85, y1: 2.12 });
        if (shut) { M.use(T.wood, 0, 1); for (const e of [-1, 1]) { if (r() < 0.12) continue; const x = e * 1.2, sag = r() < 0.15 ? 0.06 : 0; Q.box(x, 0.03, 0.98 - sag, 0.6, 0.05, 1.04, shut, e > 0 ? 'frt' : 'flt', 0.86); Q.panel(x - 0.2, x + 0.2, 1.46 - sag, 1.52 - sag, 0.06, K.dim(shut, 0.6)); } used.push({ a: -1.55, b: 1.55, y0: 0.85, y1: 2.12 }); }
        else if (r() < 0.45) { const c = pick(r, [0x66787f, 0x7a5c40]); M.use(T.ribbed, 0, 1); for (const e of [[0.03, 1], [0, -1]]) Q.face([-1.05, 0, 2.42 + e[0]], [1.05, 0, 2.42 + e[0]], [1.05, 0.62, 2.2 + e[0]], [-1.05, 0.62, 2.2 + e[0]], c, e[1] > 0 ? [0.85, 0.85, 1, 1] : 0.6, [0, 0, e[1]]); Q.panel(-1.05, 1.05, 2.17, 2.23, 0.62, c, 0.85); used.push({ a: -1.1, b: 1.1, y0: 2.1, y1: 2.5 }); }
      }
      W.push({ Q: Q, L: L - 0.3, H: H.h, h: H.h - 0.1, n: 1, used: used, canopy: true, noAC: s === H.door, s: s });
    }
    K.dressWalls(M, W, r, { use: use, homey: homey, cap: cap });
    if (!H.big) roofDress({ x0: H.cx - H.w / 2 - 0.1, x1: H.cx + H.w / 2 + 0.1, z0: H.cz - H.d / 2 - 0.1, z1: H.cz + H.d / 2 + 0.1, top: H.y + H.h + 0.26, lo: 1, o: { use: homey ? 'home' : 'store' } }, M, r, cap + 110, true);
    M.flush(H.cx, H.y + 2, H.cz);
  }

  K.dressBlds = function () {
    for (const H of G.houses) dressHouse(H);
    for (const b of G.blds) {
      if (!b.o || b.o.extras === false || !b.opens) continue;
      const M = K.mesh(), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, r = K.seed(cx, cz, 91), use = [].concat(b.o.use || 'home')[0], H = b.h, flat = b.roof === 'flat', W = [], y = b.y, area = (b.x1 - b.x0) * (b.z1 - b.z0), cap = 40 + area + b.n * 20;      // 세모 몫: 건물 크기에 맞춘다
      if (flat) roofDress(b, M, r, cap * 0.5);
      const front = b.doors[0] && b.doors[0].s;
      for (const s of ['n', 'e', 's', 'w']) {
        const ns = s === 'n' || s === 's', L = ns ? b.x1 - b.x0 : b.z1 - b.z0, k = s === 's' || s === 'w' ? 1 : -1, Q = K.pose(M, ns ? cx : s === 'w' ? b.x0 : b.x1, y, ns ? (s === 'n' ? b.z0 : b.z1) : cz, FACE[s]), used = [], m = ns ? cx : cz;
        for (let f = 0; f < b.n; f++) for (const q of b.opens[f][s]) { const a = (q.p - m) * k, e = (q.q - m) * k; used.push({ a: Math.min(a, e) - (q.door ? 0.22 : 0.16), b: Math.max(a, e) + (q.door ? 0.22 : 0.16), y0: f * H + q.y0 - 0.2, y1: f * H + q.y1 + (q.door ? 0.3 : 0.16), door: q.door && f === 0 }); }
        for (const e of [].concat(b.o.balcony || [], b.o.gallery ? [].concat(b.o.gallery).map((g) => ({ s: g.s || g, wide: 1 })) : [])) if (e && e.s === s) used.push({ a: e.wide ? -L : (e.c || 0) * k - 1.6, b: e.wide ? L : (e.c || 0) * k + 1.6, y0: e.wide ? H - 0.3 : (e.f || 1) * H - 0.4, y1: e.wide ? b.n * H : (e.f || 1) * H + H });
        const porch = b.o.porch && (b.o.porch === s || b.o.porch.s === s || (b.o.porch === true && s === front)), shop = [].concat(b.o.shop || []).indexOf(s) >= 0; if (porch || shop) used.push({ a: -L / 2, b: L / 2, y0: shop ? 0 : 1.9, y1: H + 0.6 }); if (b.o.sign && s === front) used.push({ a: -2.2, b: 2.2, y0: 2.2, y1: H + 1.4 });
        const w = { Q: Q, L: L, H: H, h: H * b.n - 0.1, n: b.n, used: used, canopy: porch || shop, s: s };
        W.push(w);
        if (!porch && !shop) for (const e of [-1, 1]) if (r() < 0.4) { const a = e * (L / 2 - 0.2); if (!used.some((q) => a > q.a - 0.06 && a < q.b + 0.06)) { K.downpipe(Q, a, H * b.n + (flat ? 0.05 : -0.1), pick(r, [0x8a8d88, 0x6f7a80, 0x9a8f7a])); used.push({ a: a - 0.12, b: a + 0.12, y0: 0, y1: H * b.n }); } }
      }
      K.dressWalls(M, W, r, { use: use, homey: use === 'home' || use === 'farm' || use === 'inn', cap: cap });
      M.flush(cx, y + 2, cz);
    }
  };
})();
