/* 잿빛 고리 · kit — 층이 있는 건물 짓기: 정말로 뚫린 창(내다보고 쏘고 넘는다), 층계, 층마다 바닥과 천장, 평지붕(난간과 옥탑)·박공·모임지붕·기와지붕.
   새 장소 파일(places10.js…)은 G.place(fn)으로 등록하고, 그 안에서 G.bld로 건물을 세운다. 방은 G.rooms에 적혀 places7.js·rooms.js가 살림을 들인다.
   그림은 kitmesh.js의 그릇에 모아 보이는 면만 그린다. 창틀·문틀·지붕·돌출 부분의 생김새는 kitlook.js에 있다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, TH = 0.26, STEPS = 12, RUN = 0.3, SW = 1.2, SLAB = 0.22, PT = 0.14;
  G.rooms = [];                                              // 살림을 들일 방 {cx, cz, w, d, h, y, door, dw, avoid: [{x0,x1,z0,z1}], use, f, in 안쪽 네모, holes 뚫린 곳, ceil 천장 높이, look 벽지, ground 바닥 {c, t, R}}
  G.stairs = [];                                             // 층계 하나하나 {x0,z0,y0 아래 끝, x1,z1,y1 위 끝, b 건물 번호(G.blds), f 층}
  G.blds = [];                                               // 지은 건물 {x0,x1,z0,z1,y,h,n,top,stair,floorY(f)}
  G.carSpots = [];                                           // 차가 서 있으면 어울리는 자리 {x, z, a 방향}
  G.plants = [];                                             // 심어 달라고 부탁한 나무·풀 {kind, x, z, s}
  /* 나무 심기: kind = 'pine' 곰솔, 'broad' 활엽수, 'mandarin' 감귤나무, 'camellia' 동백, 'palm' 야자, 'dead' 고사목, 'hedge' 산울타리(높이 1.3 m), 'crop' 밭작물, 'reed' 갈대, 'flower' 꽃 무더기. s는 크기 배율(1이 보통) */
  const TREES = { pine: 1, broad: 1, dead: 1, birch: 1, mandarin: 1, camellia: 1, palm: 1, poplar: 1, willow: 1 };
  /* 길 한복판에는 나무를 세우지 않는다: 길 안에 들면 길 가장자리에서 1.3 m 바깥으로 옮긴다(pathD 1이 길 가장자리) */
  G.plant = (kind, x, z, s) => {
    if (TREES[kind] && G.pathD(x, z) < 1.4) for (let i = 0; i < 14 && G.pathD(x, z) < 2.2; i++) { const a = G.pathD(x + 0.4, z) - G.pathD(x - 0.4, z), b = G.pathD(x, z + 0.4) - G.pathD(x, z - 0.4), l = Math.hypot(a, b); if (l < 0.02) x += 0.6; else { x += (a / l) * 0.5; z += (b / l) * 0.5; } }
    G.plants.push({ kind: kind, x: x, z: z, s: s || 1 });
  };
  G.placeFns = [];
  G.place = (fn) => { G.placeFns.push(fn); };                // 지형과 옛 장소가 선 다음, 창틀·살림·나무보다 먼저 불린다

  const NS = (s) => s === 'n' || s === 's';
  const seedAt = (x, z) => G.mulberry((Math.round(x * 10) * 73856093) ^ (Math.round(z * 10) * 19349663));
  const FACE = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };          // 바깥을 보는 방향

  /* 쓰임새마다 집 안의 벽·허리벽·바닥 [무늬, 색…]. 층마다 하나를 고른다 */
  const INNER = {
    home: { w: ['paper', 0xcfc2a2, 0xb3bba2, 0xcdb094, 0xa9b8bd, 0xd6cdb4], d: ['wood', 0x7a5c3e, 0.95, 0.35], f: ['wood', 0x9c7a52] },
    office: { w: ['plaster', 0xc6cbc6, 0xc4c6b6, 0xbac4c9], d: ['plaster', 0x6f8088, 0.95, 0.8], f: ['check', 0x9b9c94] },
    shop: { w: ['plaster', 0xdccda0, 0xbccdc8, 0xd8c3a8], d: ['tile', 0xc9c2ae, 0.95, 0.9], f: ['check', 0xaaa292] },
    inn: { w: ['paper', 0xa8745e, 0x7d959e, 0xbfa474, 0x8f7f6a], d: ['wood', 0x6d4d32, 0.95, 1], f: ['wood', 0x85603e] },
    school: { w: ['plaster', 0xdcd6c0], d: ['plaster', 0x7f9c98, 0.95, 1], f: ['wood', 0xa58154] },
    clinic: { w: ['plaster', 0xdfe4e0], d: ['tile', 0xb7cdd4, 0.95, 1], f: ['tile', 0xb9bdb6] },
    barracks: { w: ['plaster', 0xbbb7a0], d: ['plaster', 0x66705a, 0.95, 1], f: ['concrete', 0x8f8c80] },
    work: { w: ['brick', 0xa87c66, 0xa49d90], d: null, f: ['concrete', 0x86827a] },
    store: { w: ['concrete', 0xaea99c, 0xa3a7a4], d: null, f: ['concrete', 0x8b877e] },
    boat: { w: ['wood', 0xa3b4b8, 0xb5a78c], d: null, f: ['concrete', 0x8a8c86] },
    farm: { w: ['wood', 0xa58660, 0xb39c78], d: null, f: ['dirt', 0x8a7354] },
    bare: { w: ['plaster', 0xb0aa9c, 0xa4a49c], d: ['plaster', 0x86867c, 0.95, 0.5], f: ['concrete', 0x817c72] }
  };
  G.kit.INNER = INNER;

  /* 벽 한 줄을 뚫린 곳 [{p, q, y0, y1}]으로 나눈 토막들 [p, q, 밑, 위, 0 기둥 | 1 창 밑 | 2 창 위] */
  function segs(a, b, h, ops) {
    const S = [];
    let cur = a;
    const put = (p, q, lo, hi, t) => { if (q - p >= 0.03 && hi - lo >= 0.03) S.push([p, q, lo, hi, t]); };
    for (const o of ops) { const p = Math.max(cur, o.p), q = Math.min(b, o.q); put(cur, p, 0, h, 0); put(p, q, 0, o.y0, 1); put(p, q, o.y1, h, 2); cur = q; }
    put(cur, b, 0, h, 0);
    return S;
  }
  /* 벽의 한 면. ax면 x를 따라가고 자리(fixed)는 z. pos면 + 쪽을 본다. rows [[y0, y1, 색, 무늬, 빛, 밑 밝기, 위 밝기]] */
  function side(M, ax, fixed, pos, y, S, rows, stain, cls) {
    const e = ax ? (pos ? 0.92 : 0.76) : pos ? 0.86 : 0.8;
    for (const w of rows) {
      const c = G.kit.rgb(w[2]);
      M.use(w[3], w[4], cls || 0);
      for (const s of S) {
        const lo = Math.max(s[2], w[0]), hi = Math.min(s[3], w[1]);
        if (hi - lo < 0.02) continue;
        const g = (v) => e * (w[5] + ((w[6] - w[5]) * (v - w[0])) / (w[1] - w[0])), k0 = g(lo), k1 = g(hi) * (stain && s[4] === 1 ? 0.84 : 1), u0 = pos === ax ? s[0] : s[1], u1 = pos === ax ? s[1] : s[0];
        if (ax) M.quad(u0, y + lo, fixed, u1, y + lo, fixed, u1, y + hi, fixed, u0, y + hi, fixed, c, k0, k0, k1, k1);
        else M.quad(fixed, y + lo, u0, fixed, y + lo, u1, fixed, y + hi, u1, fixed, y + hi, u0, c, k0, k0, k1, k1);
      }
    }
  }
  /* 뚫린 곳의 네 옆면 */
  function reveal(M, ax, p0, p1, y, o, c, lit) {
    const m = (p0 + p1) / 2, d = p1 - p0, u = (o.p + o.q) / 2, w = o.q - o.p, h = o.y1 - o.y0, cy = y + (o.y0 + o.y1) / 2, e = 0.02;
    M.use(T.plaster, lit, 0);
    const b = (du, dy, su, sy, mk) => (ax ? M.box(u + du, cy + dy, m, su, sy, d, c, mk) : M.box(m, cy + dy, u + du, d, sy, su, c, mk));
    b(-w / 2 - e / 2, 0, e, h, ax ? 'e' : 's'); b(w / 2 + e / 2, 0, e, h, ax ? 'w' : 'n'); b(0, h / 2 + e / 2, w, e, 'u');
    if (o.y0 > 0.02) b(0, -h / 2 - e / 2, w, e, 't');
  }
  /* 바닥·천장 면: 벽에 가까울수록 어둡게(구석의 그늘). R은 그늘을 재는 네모, amt 세기. 헤드셋에서는 한 장으로 그린다 */
  const EDGE = 0.95, ao = (G.kit.ao = (x, z, R, amt) => { const f = (d) => 1 - amt * Math.max(0, Math.min(1, 1 - d / EDGE)); return f(Math.min(x - R[0], R[1] - x)) * f(Math.min(z - R[2], R[3] - z)); });
  const plate = (G.kit.plate = function (M, q, y, c, R, amt, k, down) {
    const cut = (a, b, r0, r1) => { const L = [a]; for (const v of [r0 + EDGE, r1 - EDGE]) if (v > L[L.length - 1] + 0.04 && v < b - 0.04) L.push(v); L.push(b); return L; };
    let X = cut(q[0], q[1], R[0], R[1]), Z = cut(q[2], q[3], R[2], R[3]); const e = (x, z) => (G.isQuest ? k : k * ao(x, z, R, amt));
    if (G.isQuest) { M.m += 2 * ((X.length - 1) * (Z.length - 1) - 1); X = [q[0], q[1]]; Z = [q[2], q[3]]; }      // 세모 수(M.m)는 PC와 똑같이 센다: 방에 가구를 몇 개 놓을지 이 수로 정하므로, 다르면 헤드셋에만 상자가 하나 더 생긴다
    c = G.kit.rgb(c);
    for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Z.length; j++) {
      const a = X[i], b = X[i + 1], s = Z[j], t = Z[j + 1];
      if (down) M.quad(a, y, t, a, y, s, b, y, s, b, y, t, c, e(a, t), e(a, s), e(b, s), e(b, t)); else M.quad(a, y, s, a, y, t, b, y, t, b, y, s, c, e(a, s), e(a, t), e(b, t), e(b, s));
    }
  });
  G.kit.segs = segs; G.kit.side = side; G.kit.reveal = reveal;

  /* 바닥판(윗면이 y): hole은 층계 구멍. 부딪히는 상자는 네 토막, 그림은 윗면과 천장 면, 구멍의 옆면 */
  function slab(M, B, y, hole, top, under, grow, edge) {
    const g = grow || 0, X0 = B.x0 - g, X1 = B.x1 + g, Z0 = B.z0 - g, Z1 = B.z1 + g, L = [];
    if (!hole) L.push([X0, X1, Z0, Z1]);
    else L.push([X0, X1, Z0, hole.z0], [X0, X1, hole.z1, Z1], [X0, hole.x0, hole.z0, hole.z1], [hole.x1, X1, hole.z0, hole.z1]);
    for (const q of L) {
      const w = q[1] - q[0], d = q[3] - q[2], cx = (q[0] + q[1]) / 2, cz = (q[2] + q[3]) / 2;
      if (w < 0.02 || d < 0.02) continue;
      G.solid(q[0], q[1], y - SLAB, y, q[2], q[3]);
      M.use(top[1], top[2], 0); if (top[2]) plate(M, q, y, top[0], [X0, X1, Z0, Z1], 0.3, 1); else M.box(cx, y - SLAB / 2, cz, w, SLAB, d, top[0], 't');
      M.use(under[1], 1, 0); plate(M, q, y - SLAB, under[0], [X0, X1, Z0, Z1], 0.24, 0.98, true);
    }
    if (hole) { M.use(T.plaster, 1, 0); M.box((hole.x0 + hole.x1) / 2, y - SLAB / 2, hole.z0 - 0.01, hole.x1 - hole.x0, SLAB, 0.02, 0x8d8474, 's'); M.box((hole.x0 + hole.x1) / 2, y - SLAB / 2, hole.z1 + 0.01, hole.x1 - hole.x0, SLAB, 0.02, 0x8d8474, 'n'); M.box(hole.x0 - 0.01, y - SLAB / 2, (hole.z0 + hole.z1) / 2, 0.02, SLAB, hole.z1 - hole.z0, 0x8d8474, 'e'); M.box(hole.x1 + 0.01, y - SLAB / 2, (hole.z0 + hole.z1) / 2, 0.02, SLAB, hole.z1 - hole.z0, 0x8d8474, 'w'); }
    if (edge) { M.use(T.concrete, 0, 0); M.box((X0 + X1) / 2, y - SLAB / 2, (Z0 + Z1) / 2, X1 - X0, SLAB, Z1 - Z0, edge, 'nswe'); }
  }

  /* 건물 하나. o:
     x, z 한가운데 / w, d 가로(x)·세로(z) / n 층수(기본 2) / h 층 높이(기본 3) / y 바닥 높이(없으면 네 귀퉁이 땅에 맞춘다)
     wall 벽 색, base 1층 벽 색(없으면 wall), trim 띠·창틀 색, floor 바닥 색, tex 벽 무늬(G.TEX.plaster)
     doors ['s', {s: 'e', c: 2, w: 1.4, h: 2.2, f: 0}] 문(한 글자면 그 면 한가운데) / win false 또는 {w, h, sill, gap, sides: 'nsew'} / shop 's' 그 면 1층은 넓은 가게 창
     stair 'nw' 층계가 놓이는 구석(긴 쪽 벽을 따라간다), false면 층계 없음 / roof 'flat' | 'gable' | 'shed' | 'hip' 모임지붕 | 'tile' 기와지붕 / access 옥상에 올라가는 층계와 옥탑(기본: 평지붕이고 층계가 있으면 참)
     use 쓰임새 'home' 'office' 'shop' 'inn' 'school' 'clinic' 'barracks' 'work' 'store' 'boat' 'farm' 'bare'(층마다 다르면 목록) — 살림의 종류를 정한다
     split 가운데를 가르는 벽(참이면 큰 쪽을 반으로) / loot 방마다 물자 자리 수(기본 1, 45 m²가 넘으면 2) / furnish false면 살림을 들이지 않는다 / extras false면 실외기·홈통·옥상 물건 없음
     더 고를 수 있는 것:
     win.type 'tall' 길쭉한 창 | 'wide' 넓은 창 | 'pair' 둘씩 짝지은 창 / shutters 덧창 색(false면 없음) / boarded 0~1 널로 막은 창의 비율
     rooms 층마다 방 수(목록도 된다): 층계를 따라 복도를 두고 나머지를 이만큼 나눈다. 방마다 문이 있다(짧은 쪽 6.4 m, 방 하나에 긴 쪽 2.6 m가 있어야 한다)
     balcony 's' 또는 {s, f 1, c 0, w 2.8, d 1.2}(목록도 된다) 난간 있는 발코니와 나가는 문 / gallery 's' 또는 {s, w 1.4, doors [c…]} 위층마다 바깥 복도 / porch 's' 또는 {s, c, w 3.4, d 1.8} 문 앞 툇마루와 지붕
     sign '글씨|작은 글씨' 또는 {text, s, c, w, h, bg, fg, st 'board' | 'wood' | 'warn' | 'blade'}(목록도 된다) 간판 / stairC 층계 색 / rh 지붕 높이 / parapet 난간 높이 / chimney·canopy false면 없음
     돌려주는 값: {x0, x1, z0, z1, y, h, n, top(지붕 바닥 높이), stair(층계 자리), floorY(f), inner(안쪽 문 [{ax, u, p, q, y1, f}])} */
  G.bld = function (o) {
    const K = G.kit, r = seedAt(o.x, o.z), r2 = seedAt(o.x + 3.7, o.z - 1.9), H = o.h || 3, n = o.n || 2, w = o.w, d = o.d, wall = o.wall === undefined ? 0xd8d2c2 : o.wall, base = o.base === undefined ? wall : o.base;
    const trim = o.trim === undefined ? 0x8d8f86 : o.trim, tex = o.tex === undefined ? T.plaster : o.tex, roof = o.roof || 'flat', prev = G.tex(T.concrete);
    const B = { cx: o.x, cz: o.z, w: w, d: d, x0: o.x - w / 2, x1: o.x + w / 2, z0: o.z - d / 2, z1: o.z + d / 2 }, M = K.mesh();
    let lo = 1e9, hi = -1e9;
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const g = G.heightAt(o.x + a * w / 2, o.z + b * d / 2); if (g < lo) lo = g; if (g > hi) hi = g; }
    const Y = o.y !== undefined ? o.y : hi + 0.04, floorY = (f) => Y + f * H + (f ? 0 : 0.06);
    const useAt = (f) => (Array.isArray(o.use) ? o.use[Math.min(f, o.use.length - 1)] : o.use) || 'home';
    /* 층마다의 안쪽 생김새 */
    const look = [];
    for (let f = 0; f < n; f++) {
      const I = INNER[useAt(f)] || INNER.home, c = I.w[1 + ((r2() * (I.w.length - 1)) | 0)], dd = I.d && r2() < I.d[3] ? I.d : null;
      look.push({ wall: c, wtex: T[I.w[0]], dado: dd ? [T[dd[0]], dd[1], dd[2]] : null, floor: o.floor || I.f[1], ftex: T[I.f[0]] });
    }
    const inRows = (f, h) => { const L = look[f]; return L.dado ? [[0, L.dado[2], L.dado[1], L.dado[0], 1, 0.7, 1.02], [L.dado[2], h, L.wall, L.wtex, 1, 1.02, 0.86]] : [[0, h, L.wall, L.wtex, 1, 0.8, 0.98]]; };
    const CEIL = (f) => [look[f].wtex === T.paper ? 0xddd5c2 : 0xd3d0c6, useAt(f) === 'office' || useAt(f) === 'clinic' ? T.tile : T.plaster];
    /* 기초와 1층 바닥 */
    if (Y - lo > 0.12) G.box(o.x, (Y + lo - 0.5) / 2, o.z, w + 0.24, Y - lo + 0.5, d + 0.24, 0x77736a);
    M.use(look[0].ftex, 1, 0); plate(M, [B.x0 + 0.05, B.x1 - 0.05, B.z0 + 0.05, B.z1 - 0.05], Y + 0.06, look[0].floor, [B.x0, B.x1, B.z0, B.z1], 0.3, 1);
    G.decks.push({ x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, y: Y + 0.06 });      // 봇은 땅과 판(deck) 위만 걷는다: 1층 바닥도 판으로 알린다

    /* 층계 자리: 긴 쪽 벽을 따라 한 줄로 오르고, 층마다 같은 자리에 겹쳐 놓는다 */
    const ax = w >= d, c = o.stair === undefined ? 'nw' : o.stair, len = STEPS * RUN, inner = (ax ? w : d) - TH * 2, has = !!c && inner > len + 1.5;
    const access = has && roof === 'flat' && o.access !== false, climbs = has ? (access ? n : n - 1) : 0;
    let st = null, hole = null;
    if (climbs > 0) {
      const dir = ax ? (c[1] === 'w' ? 1 : -1) : c[0] === 'n' ? 1 : -1, land = Math.min(1.15, (inner - len) / 2);
      const u0 = ax ? (dir > 0 ? B.x0 + TH + land : B.x1 - TH - land) : dir > 0 ? B.z0 + TH + land : B.z1 - TH - land;
      const v0 = ax ? (c[0] === 'n' ? B.z0 + TH : B.z1 - TH - SW) : c[1] === 'w' ? B.x0 + TH : B.x1 - TH - SW;
      const rect = (a, b, p, q) => { const ua = u0 + dir * a, ub = u0 + dir * b, U0 = Math.min(ua, ub), U1 = Math.max(ua, ub), p0 = v0 + (p || 0), p1 = v0 + (q === undefined ? SW : q); return ax ? { x0: U0, x1: U1, z0: p0, z1: p1 } : { x0: p0, x1: p1, z0: U0, z1: U1 }; };
      const open = ax ? c[0] === 'n' : c[1] === 'w';         // 참이면 트인 쪽이 v가 큰 쪽
      st = { rect: rect(0, len), dir: dir, ax: ax, land: land, all: rect(-land, len + land) };
      /* 구멍이 시작하는 곳: 넷째 단에 올라설 때 바닥판 밑면까지 1.62 m가 넘어야 걸어 오른다(player.js). 층이 낮은 집은 한 칸 일찍 뚫는다 */
      const HS = RUN * (H - SLAB - (H / STEPS) * 4 < 1.63 ? 1.6 : 2.6);
      hole = rect(HS, len);
      const P = (a, v, y) => { const u = u0 + dir * a, q = v0 + v; return ax ? [u, y, q] : [q, y, u]; };
      const kind = o.stairC ? T.wood : { work: T.steel, store: T.steel, boat: T.wood, barracks: T.concrete, office: T.concrete, school: T.concrete, clinic: T.concrete, bare: T.concrete }[useAt(0)] || T.wood;
      const tread = o.stairC || (kind === T.wood ? 0x8a6d4c : kind === T.steel ? 0x6d7478 : 0x9a978c);
      for (let f = 0; f < climbs; f++) {
        const y = Y + f * H, rise = H / STEPS;
        for (let i = 0; i < STEPS; i++) { const q = rect(i * RUN, (i + 1) * RUN); G.solid(q.x0, q.x1, f ? y + i * rise - 0.12 : y, y + (i + 1) * rise, q.z0, q.z1); }
        K.flight(M, { P: P, y: y, rise: rise, run: RUN, sw: SW, n: STEPS, len: len, f: f, open: open, tex: kind, color: tread, ax: ax, dir: dir, H: H });
        const p0 = P(-0.55, SW / 2, 0), p1 = P(len + 0.45, SW / 2, 0);
        G.stairs.push({ x0: p0[0], z0: p0[2], y0: f ? y : y + 0.06, x1: p1[0], z1: p1[2], y1: y + H, b: G.blds.length, f: f });
        /* 위층 바닥 구멍 둘레의 난간(부딪힌다): 트인 쪽 옆과 오르기 시작하는 쪽 끝 */
        if (f < climbs - (access ? 1 : 0)) {
          const s1 = open ? rect(HS, len - 0.1, SW, SW + 0.09) : rect(HS, len - 0.1, -0.09, 0), s2 = open ? rect(HS - 0.09, HS, 0, SW + 0.09) : rect(HS - 0.09, HS, -0.09, SW);
          const put = (q) => { G.solid(q.x0, q.x1, y + H, y + H + 0.95, q.z0, q.z1); K.railBox(M, q, y + H, 0.95, kind, tread); };
          put(s1); if (f === climbs - 1) put(s2);            // 위로 더 오르는 층계가 있으면 그 층계가 막아 준다
        }
      }
    }

    /* 돌출 부분의 문: 발코니와 바깥 복도로 나가는 문은 그 층의 문으로 센다 */
    const doors = (o.doors || ['s']).map((q) => (typeof q === 'string' ? { s: q, c: 0, w: 1.4, h: 2.2, f: 0 } : { s: q.s, c: q.c || 0, w: q.w || 1.4, h: q.h || 2.2, f: q.f || 0 }));
    const list = (v) => (!v ? [] : Array.isArray(v) ? v : [v]).map((q) => (typeof q === 'string' ? { s: q } : Object.assign({}, q)));
    const balc = list(o.balcony).map((q) => Object.assign({ f: 1, c: 0, w: 2.8, d: 1.2 }, q)).filter((q) => q.f < n), gal = list(o.gallery).map((q) => Object.assign({ w: 1.4 }, q)), porch = list(o.porch);
    for (const q of balc) if (!doors.some((e) => e.s === q.s && e.f === q.f && Math.abs(e.c - q.c) < 1)) doors.push({ s: q.s, c: q.c, w: 1.1, h: Math.min(2.1, H - 0.4), f: q.f, out: true });
    for (const q of gal) for (let f = 1; f < n; f++) {
      const L = NS(q.s) ? w : d, m = Math.max(1, Math.round(L / 5.4)), at = q.doors || Array.from({ length: m }, (_, i) => -L / 2 + ((i + 0.5) * L) / m);
      for (const e of at) doors.push({ s: q.s, c: e, w: 1.1, h: Math.min(2.1, H - 0.4), f: f, out: true });
    }

    /* 층마다 벽과 바닥 */
    const TYPES = { tall: { w: 1.0, h: 1.95, sill: 0.4, gap: 2.3 }, wide: { w: 2.3, h: 1.2, sill: 0.95, gap: 3.5 }, pair: { w: 0.8, h: 1.3, sill: 0.95, gap: 3.2 } };
    const W = o.win === false ? null : Object.assign({ w: 1.3, h: 1.25, sill: 0.95, gap: 2.9, sides: 'nsew' }, o.win && TYPES[o.win.type], o.win);
    const style = K.winStyle(o, r2, trim), opens = [], wallTop = (f) => H - (f < n - 1 || roof === 'flat' ? SLAB : 0);
    const roomsAt = (f) => (Array.isArray(o.rooms) ? o.rooms[Math.min(f, o.rooms.length - 1)] : o.rooms) || 0;
    const longL = ax ? w : d, deep = ax ? d : w, corr = st ? SW + 1.12 : 1.5, vSide = ax ? (c && c[0] === 's' ? 1 : -1) : c && c[1] === 'e' ? 1 : -1;      // 복도는 층계 쪽 벽을 따라간다
    const planV = (ax ? B.cz : B.cx) + vSide * (deep / 2 - TH - corr - PT / 2), manyAt = (f) => (deep >= 6.4 ? Math.min(roomsAt(f), Math.floor((longL - TH * 2) / 2.6)) : 0);
    for (let f = 0; f < n; f++) {
      const y = Y + f * H, OP = (opens[f] = { n: [], s: [], w: [], e: [] }), hh = wallTop(f);
      for (const s of ['n', 's', 'w', 'e']) {
        const ns = NS(s), L = ns ? w : d, m0 = ns ? B.cx : B.cz, open = [], shop = o.shop === s && f === 0;
        for (const q of doors) if (q.s === s && q.f === f) open.push({ c: q.c, w: q.w, h: q.h, y0: 0, y1: q.h, door: true });
        if (W && W.sides.indexOf(s) >= 0) {
          const gap = shop ? 3.6 : W.gap, m = Math.floor((L - 0.9) / gap), ww = shop ? 2.7 : W.w, pair = !shop && W.type === 'pair';
          for (let i = 0; i < m; i++) {
            const cc = -L / 2 + ((i + 0.5) * L) / m, full = pair ? ww * 2 + 0.24 : ww;
            if (open.some((q) => q.door && Math.abs(q.c - cc) < (q.w + full) / 2 + 0.3)) continue;
            if (manyAt(f) > 1 && ns !== ax && Math.abs(m0 + cc - planV) < full / 2 + 0.15) continue;      // 복도 벽이 지나는 자리에는 창을 내지 않는다
            const y0 = shop ? 0.55 : W.sill, y1 = shop ? 2.35 : Math.min(H - 0.3, W.sill + W.h);
            if (pair) for (const k of [-1, 1]) open.push({ c: cc + k * (ww / 2 + 0.12), w: ww, y0: y0, y1: y1 }); else open.push({ c: cc, w: ww, y0: y0, y1: y1, shop: shop });
          }
        }
        open.sort((p, q) => p.c - q.c);
        const fx = s === 'n' ? B.z0 : s === 's' ? B.z1 - TH : s === 'w' ? B.x0 : B.x1 - TH, a = ns ? B.x0 : B.z0 + TH, b = ns ? B.x1 : B.z1 - TH, pos = s === 's' || s === 'e';
        for (const q of open) { q.p = m0 + q.c - q.w / 2; q.q = m0 + q.c + q.w / 2; }
        open.forEach((q, i) => { q.fr = Math.min(i ? q.p - open[i - 1].q : (q.p - (m0 - L / 2)) * 2, i < open.length - 1 ? open[i + 1].p - q.q : (m0 + L / 2 - q.q) * 2); });      // 옆으로 비어 있는 폭(덧창이 들어갈 자리)
        for (const q of segs(a, b, hh, open)) { if (ns) G.solid(q[0], q[1], y + q[2], y + q[3], fx, fx + TH); else G.solid(fx, fx + TH, y + q[2], y + q[3], q[0], q[1]); }
        /* 바깥 면(밑동은 어둡고, 창 밑에는 물 자국)과 안쪽 면 */
        const col = f ? wall : base, ht = hh + (f < n - 1 || roof === 'flat' ? SLAB : 0), out = f ? [[0, ht, col, tex, 0, 0.9, 1]] : [[0, 0.62, col, tex, 0, 0.6, 0.9], [0.62, ht, col, tex, 0, 0.9, 1]];
        const So = segs(ns ? B.x0 : B.z0, ns ? B.x1 : B.z1, out[out.length - 1][1], open), Si = segs(ns ? B.x0 + TH : B.z0 + TH, ns ? B.x1 - TH : B.z1 - TH, hh, open);
        side(M, ns, pos ? fx + TH : fx, pos, y, So, out, true); side(M, ns, pos ? fx : fx + TH, !pos, y, Si, inRows(f, hh));
        const Q = K.pose(M, ns ? B.cx : pos ? B.x1 : B.x0, y, ns ? (pos ? B.z1 : B.z0) : B.cz, FACE[s]), dA = s === 's' || s === 'w' ? 1 : -1;
        for (const q of open) {
          reveal(M, ns, fx, fx + TH, y, q, q.door ? K.dim(trim, 0.9) : K.dim(col, 0.92), 0);
          if (!q.door) { if (q.w > 0.9) r(); K.window(Q, dA * q.c, q, style, r2, f); continue; }
          K.doorway(Q, dA * q.c, q, trim, f, style, o.canopy !== false && f === 0 && !shop && !porch.some((e) => e.s === s), r2);
          if (f === 0 && !(o.stoop && lowDoor(B, s, q, Y)) && !porch.some((e) => e.s === s && Math.abs((e.c === undefined ? q.c : e.c) - q.c) < 1.4)) doorSteps(B, s, q, Y, 0);
        }
        if (shop) K.shopfront(Q, L, open, dA, style, r2, y);
        M.use(T.plaster, 0, 1);
        if (f) Q.box(0, 0.03, -0.16, L + 0.12, 0.06, 0.16, trim, 'tfu', 0.8);      // 층 사이 띠
        else { let cur = -L / 2 - 0.05; const E = open.filter((q) => q.door).map((q) => [dA * q.c - q.w / 2 - 0.1, dA * q.c + q.w / 2 + 0.1]).sort((p, q) => p[0] - q[0]); for (const e of E.concat([[L / 2 + 0.05, 0]])) { if (e[0] - cur > 0.05) Q.box((cur + e[0]) / 2, 0.03, 0, e[0] - cur, 0.06, 0.32, 0x6f6b62, 'tf', 0.7); cur = e[1]; } }      // 밑동 띠
        for (const q of open) OP[s].push({ s: s, p: q.p, q: q.q, y0: q.y0, y1: q.y1, door: !!q.door });
      }
      if (f) slab(M, B, y, f <= climbs ? hole : null, [look[f].floor, look[f].ftex, 1], CEIL(f - 1), -0.02);
    }

    /* 지붕 */
    const top = Y + n * H, rc = o.roofC === undefined ? 0x4f5a60 : o.roofC;
    if (roof === 'flat') {
      slab(M, B, top, access ? hole : null, [rc, T.concrete, 0], CEIL(n - 1), 0.12, K.dim(trim, 0.9));
      const ph = o.parapet === undefined ? 0.85 : o.parapet;
      if (ph > 0) for (const s of ['n', 's', 'w', 'e']) {
        const ns = NS(s), L = ns ? w + 0.24 : d - 0.12, f = s === 'n' ? B.z0 - 0.03 : s === 's' ? B.z1 + 0.03 : s === 'w' ? B.x0 - 0.03 : B.x1 + 0.03, x = ns ? B.cx : f, z = ns ? f : B.cz, o1 = s, i1 = { n: 's', s: 'n', w: 'e', e: 'w' }[s];
        G.solid(x - (ns ? L : 0.18) / 2, x + (ns ? L : 0.18) / 2, top, top + ph, z - (ns ? 0.18 : L) / 2, z + (ns ? 0.18 : L) / 2);
        M.use(tex, 0, 0); M.box(x, top + ph / 2, z, ns ? L : 0.18, ph, ns ? 0.18 : L, wall, o1, 0.98, 0.86); M.box(x, top + ph / 2, z, ns ? L : 0.18, ph, ns ? 0.18 : L, wall, i1, 0.72, 1);
        M.use(T.plaster, 0, 0); M.box(x, top + ph + 0.04, z, ns ? L + 0.08 : 0.28, 0.08, ns ? 0.28 : L + 0.08, trim, 't' + o1 + i1);
      }
      if (access) {                                          // 옥탑: 층계 위를 덮고, 다 오른 쪽으로 트여 있다
        const q = hole, hh = 2.3, t = 0.16, col = o.pentC || 0xb9b4a6;
        const S = ax ? [[q.x0 - (st.dir > 0 ? t : 0), q.x1 + (st.dir < 0 ? t : 0), q.z0 - t, q.z0], [q.x0 - (st.dir > 0 ? t : 0), q.x1 + (st.dir < 0 ? t : 0), q.z1, q.z1 + t], st.dir > 0 ? [q.x0 - t, q.x0, q.z0, q.z1] : [q.x1, q.x1 + t, q.z0, q.z1]]
          : [[q.x0 - t, q.x0, q.z0 - (st.dir > 0 ? t : 0), q.z1 + (st.dir < 0 ? t : 0)], [q.x1, q.x1 + t, q.z0 - (st.dir > 0 ? t : 0), q.z1 + (st.dir < 0 ? t : 0)], st.dir > 0 ? [q.x0, q.x1, q.z0 - t, q.z0] : [q.x0, q.x1, q.z1, q.z1 + t]];
        const mx = (q.x0 + q.x1) / 2, mz = (q.z0 + q.z1) / 2, rw = q.x1 - q.x0 + 0.6, rd = q.z1 - q.z0 + 0.6;
        for (const s of S) {
          const x = (s[0] + s[1]) / 2, z = (s[2] + s[3]) / 2, thin = s[1] - s[0] < s[3] - s[2], ins = thin ? (x < mx ? 'e' : 'w') : z < mz ? 's' : 'n';
          G.solid(s[0], s[1], top, top + hh, s[2], s[3]);
          M.use(T.plaster, 0, 0); M.box(x, top + hh / 2, z, s[1] - s[0], hh, s[3] - s[2], col, 'nswe'.replace(ins, ''), 0.72, 1); M.use(T.plaster, 1, 0); M.box(x, top + hh / 2, z, s[1] - s[0], hh, s[3] - s[2], col, ins, 0.8, 1);
        }
        G.solid(mx - rw / 2, mx + rw / 2, top + hh, top + hh + 0.16, mz - rd / 2, mz + rd / 2);
        M.use(T.roof, 0, 0); M.box(mx, top + hh + 0.08, mz, rw, 0.16, rd, trim, 'tnswe'); M.use(T.plaster, 1, 0); M.box(mx, top + hh + 0.01, mz, rw, 0.02, rd, 0xe0dccf, 'u');
        const Q = K.pose(M, ax ? (st.dir > 0 ? q.x1 : q.x0) : mx, top, ax ? mz : st.dir > 0 ? q.z1 : q.z0, ax ? (st.dir > 0 ? FACE.e : FACE.w) : st.dir > 0 ? FACE.s : FACE.n);      // 옥탑 문틀과 등
        M.use(T.steel, 0, 1); for (const k of [-1, 1]) Q.box(k * (SW / 2 + 0.03), 0.02, 0, 0.1, 0.1, 2.1, 0x5d676c, 'fkrl'); Q.box(0, 0.02, 2.1, SW + 0.16, 0.1, 0.2, 0x5d676c, 'fku');
        M.use(T.plaster, 2, 1); Q.box(0, 0.12, 2.02, 0.22, 0.12, 0.1, 0xffe9b0, 'ufrl');
      }
    } else K.roof({ M: M, B: B, o: o, roof: roof, ax: ax, top: top, rc: rc, trim: trim, wall: wall, tex: tex, r: r, r2: r2, under: CEIL(n - 1), TH: TH, use: useAt(n - 1), seen: H - SLAB });

    /* 방: 가르는 벽, 살림, 물자 자리 */
    const inR = (q, x, z, m) => q && x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m, inners = [], bi = G.blds.length;
    /* 안쪽 벽 한 줄(두께 14 cm): along면 x를 따라간다. u는 벽 한가운데의 자리, ops는 문 [{p, q, y0, y1}] */
    const partition = (along, u, from, to, f, ops, ends) => {
      const y = Y + f * H, hh = H - SLAB;
      for (const q of segs(from, to, hh, ops)) { if (along) G.solid(q[0], q[1], y + q[2], y + q[3], u - PT / 2, u + PT / 2); else G.solid(u - PT / 2, u + PT / 2, y + q[2], y + q[3], q[0], q[1]); }
      const S = segs(from, to, hh, ops), R = inRows(f, hh);
      side(M, along, u - PT / 2, false, y, S, R); side(M, along, u + PT / 2, true, y, S, R);
      for (const e of ops) { reveal(M, along, u - PT / 2, u + PT / 2, y, e, 0x8a7a62, 1); inners.push({ ax: along, u: u, p: e.p, q: e.q, y1: e.y1, f: f }); K.innerFrame(M, along, u, y, e, trim, PT); }
      M.use(T.plaster, 1, 0);
      for (const e of ends || []) { if (along) M.box(e[0], y + hh / 2, u, 0.02, hh, PT, look[f].wall, e[1] > 0 ? 'e' : 'w'); else M.box(u, y + hh / 2, e[0], PT, hh, 0.02, look[f].wall, e[1] > 0 ? 's' : 'n'); }
    };
    for (let f = 0; f < n; f++) {
      const y = floorY(f), parts = [], avoid = st ? [st.all] : [], many = manyAt(f);
      for (const q of doors) if (q.f === f) {                // 문마다 안쪽 1.5 m를 비워 둔다
        const ns = NS(q.s), m = q.w / 2 + 0.35, a = q.s === 'n' ? B.z0 : q.s === 's' ? B.z1 - 1.8 : q.s === 'w' ? B.x0 : B.x1 - 1.8;
        avoid.push(ns ? { x0: B.cx + q.c - m, x1: B.cx + q.c + m, z0: a, z1: a + 1.8 } : { x0: a, x1: a + 1.8, z0: B.cz + q.c - m, z1: B.cz + q.c + m });
      }
      if (many > 1) {                                        // 복도와 방 여럿
        const U0 = (ax ? B.x0 : B.z0) + TH, U1 = (ax ? B.x1 : B.z1) - TH, far = ax ? (vSide < 0 ? 's' : 'n') : vSide < 0 ? 'e' : 'w', V = (ax ? B.cz : B.cx) - vSide * (deep / 2 - TH), cuts = [U0];
        for (let i = 1; i < many; i++) {                     // 가르는 벽은 창과 문을 피해 선다
          const want = U0 + ((U1 - U0) * i) / many; let best = want, bd = 1e9;
          for (let e = -1.6; e <= 1.6; e += 0.1) { const u = want + e; if (u - cuts[cuts.length - 1] < 2.2 || U1 - u < 2.2) continue; if (opens[f][far].some((q) => u > q.p - 0.22 && u < q.q + 0.22)) continue; if (Math.abs(e) < bd) { bd = Math.abs(e); best = u; } }
          cuts.push(best);
        }
        cuts.push(U1);
        const ops = [];                                      // 문 폭은 1.1 m 넘게: 봇 길은 0.5 m 칸이라 더 좁으면 자리에 따라 막힌다
        for (let i = 0; i < many; i++) {
          const a = cuts[i] + PT / 2, b = cuts[i + 1] - PT / 2, front = opens[f][far].some((q) => q.door && f === 0 && (q.p + q.q) / 2 > a && (q.p + q.q) / 2 < b), gw = front ? 1.7 : 1.2, u = a + (b - a) * (front ? 0.5 : i % 2 ? 0.3 : 0.7), m = Math.max(a + gw / 2 + 0.12, Math.min(b - gw / 2 - 0.12, u));
          ops.push({ p: m - gw / 2, q: m + gw / 2, y0: 0, y1: 2.12 });
          const v0 = Math.min(V, planV - vSide * PT / 2), v1 = Math.max(V, planV - vSide * PT / 2);
          parts.push(ax ? { cx: (a + b) / 2, cz: (v0 + v1) / 2, w: b - a + TH, d: v1 - v0 + TH, front: front } : { cx: (v0 + v1) / 2, cz: (a + b) / 2, w: v1 - v0 + TH, d: b - a + TH, front: front });
          for (const e of [-1, 1]) avoid.push(ax ? { x0: m - gw / 2 - 0.1, x1: m + gw / 2 + 0.1, z0: planV + e * 0.55 - 0.55, z1: planV + e * 0.55 + 0.55 } : { x0: planV + e * 0.55 - 0.55, x1: planV + e * 0.55 + 0.55, z0: m - gw / 2 - 0.1, z1: m + gw / 2 + 0.1 });
          if (i) { const c0 = Math.min(V, planV), c1 = Math.max(V, planV); partition(!ax, cuts[i], c0, c1, f, []); }
        }
        partition(ax, planV, U0, U1, f, ops);
        const e = planV + (vSide * (corr + PT)) / 2;         // 복도
        parts.push(ax ? { cx: B.cx, cz: e, w: w, d: corr + TH, hall: true } : { cx: e, cz: B.cz, w: corr + TH, d: d, hall: true });
      } else if (o.split && (ax ? w : d) > 8.5) {
        r();
        const m = st ? st.dir * 0.9 : 0, g = 1.15, off = (st ? (ax ? (c[0] === 'n' ? 1 : -1) : c[1] === 'w' ? 1 : -1) : 1) * ((ax ? d : w) / 2 - 1.5);
        const a = (ax ? B.z0 : B.x0) + TH, b = (ax ? B.z1 : B.x1) - TH, mid = ax ? B.cz : B.cx, u = (ax ? B.cx : B.cz) + m, p0 = mid + off - g / 2, p1 = mid + off + g / 2;
        const clear = st ? (ax ? [st.all.z0, st.all.z1] : [st.all.x0, st.all.x1]) : null;
        const from = clear && clear[0] <= a + 0.05 ? clear[1] + 0.05 : a, to = clear && clear[1] >= b - 0.05 ? clear[0] - 0.05 : b, ends = [];      // 층계 쪽은 비워 둔다
        if (from > a + 0.1) ends.push([from + 0.01, -1]); if (to < b - 0.1) ends.push([to - 0.01, 1]);
        partition(!ax, u, from, to, f, [{ p: Math.max(from, p0), q: Math.min(to, p1), y0: 0, y1: 2.15 }], ends);
        for (const k of [-1, 1]) { const L = (ax ? w : d) / 2 + k * -m, mm = u + k * L / 2; parts.push(ax ? { cx: mm, cz: B.cz, w: L, d: d } : { cx: B.cx, cz: mm, w: w, d: L }); }
      } else parts.push({ cx: B.cx, cz: B.cz, w: w, d: d });
      let pi = 0;
      for (const q of parts) {
        const mine = doors.filter((e) => e.f === f), dr = mine.length ? mine[0] : { s: 's', c: 0, w: 1.4 };
        const R = { x0: Math.max(B.x0 + TH, q.cx - q.w / 2 + (many > 1 ? TH / 2 : 0.08)), x1: Math.min(B.x1 - TH, q.cx + q.w / 2 - (many > 1 ? TH / 2 : 0.08)), z0: Math.max(B.z0 + TH, q.cz - q.d / 2 + (many > 1 ? TH / 2 : 0.08)), z1: Math.min(B.z1 - TH, q.cz + q.d / 2 - (many > 1 ? TH / 2 : 0.08)) }, holes = [];
        if (R.x0 - B.x0 - TH < 0.3) R.x0 = B.x0 + TH; if (B.x1 - TH - R.x1 < 0.3) R.x1 = B.x1 - TH; if (R.z0 - B.z0 - TH < 0.3) R.z0 = B.z0 + TH; if (B.z1 - TH - R.z1 < 0.3) R.z1 = B.z1 - TH;      // 끝 방은 바깥벽까지(그 벽의 창을 알아야 한다)
        for (const s of ['n', 's', 'w', 'e']) {              // 이 방의 벽에 뚫린 곳들
          const ns = NS(s), v = R[s === 'n' ? 'z0' : s === 's' ? 'z1' : s === 'w' ? 'x0' : 'x1'], bv = s === 'n' ? B.z0 + TH : s === 's' ? B.z1 - TH : s === 'w' ? B.x0 + TH : B.x1 - TH, a = ns ? R.x0 : R.z0, b = ns ? R.x1 : R.z1;
          if (Math.abs(v - bv) < 0.02) { for (const e of opens[f][s]) if (e.q > a && e.p < b) holes.push({ s: s, a: e.p, b: e.q, y0: e.y0, y1: e.y1, door: e.door }); }
          else for (const e of inners) if (e.f === f && e.ax === ns && Math.abs(e.u - v) < 0.3 && e.q > a && e.p < b) holes.push({ s: s, a: e.p, b: e.q, y0: 0, y1: e.y1, door: true, inner: true });
        }
        if (o.furnish !== false) G.rooms.push({ cx: q.cx, cz: q.cz, w: q.w, d: q.d, h: H - SLAB, y: y - 0.06, door: dr.s, dw: dr.w, avoid: avoid, win: !!W, use: useAt(f), f: f, in: R, holes: holes, hall: !!q.hall, front: !!q.front, b: bi, n: n, part: pi++, parts: parts.length, tint: look[f].wall, look: look[f], ceil: Y + (f + 1) * H - (f < n - 1 || roof === 'flat' ? SLAB : 0.12), ground: { c: look[f].floor, t: look[f].ftex, R: [B.x0, B.x1, B.z0, B.z1] } });
        const cnt = q.hall ? 0 : o.loot === undefined ? (q.w * q.d > 45 ? 2 : 1) : o.loot;
        for (let i = 0; i < cnt; i++) for (let t = 0; t < 12; t++) {
          const x = q.cx + (r() - 0.5) * (q.w - 2.4), z = q.cz + (r() - 0.5) * (q.d - 2.4);
          if (avoid.some((a) => inR(a, x, z, 0.35)) || o.split && Math.abs((ax ? x : z) - ((ax ? q.cx : q.cz))) > (ax ? q.w : q.d) / 2 - 1) continue;
          const s = { x: x, z: z, t: o.tier || 0 };
          if (f || Math.abs(y - G.floorAt(x, z)) > 0.25) s.y = y;      // 땅이 아닌 바닥에 놓이는 물자
          G.lootSpots.push(s); break;
        }
      }
    }

    /* 돌출 부분 */
    const Qs = (s, f) => K.pose(M, NS(s) ? B.cx : s === 'e' ? B.x1 : B.x0, Y + f * H, NS(s) ? (s === 's' ? B.z1 : B.z0) : B.cz, FACE[s]), sg = (s) => (s === 's' || s === 'w' ? 1 : -1);
    for (const q of balc) K.balcony(Qs(q.s, q.f), sg(q.s) * q.c, q.w, q.d, trim, wall, style, false, r2);
    for (const q of gal) for (let f = 1; f < n; f++) {
      const L = NS(q.s) ? w : d, Q = Qs(q.s, f), post = (a) => { const p = Q.at(a, q.w - 0.12, 0); return f > 1 ? Y + (f - 1) * H : G.heightAt(p[0], p[2]) - 0.3; };
      post.off = (a) => { for (const e of doors) if (e.s === q.s && !e.f) { const m = sg(q.s) * e.c, g = e.w / 2 + 0.45; if (Math.abs(a - m) < g) return m + (a < m ? -g : g); } return a; };      // 기둥이 1층 문 앞을 막지 않게 옆으로 비킨다
      K.balcony(Q, 0, L, q.w, trim, wall, style, true, r2, post);
    }
    for (const q of porch) {
      const dr = doors.find((e) => e.s === q.s && e.f === 0) || { c: 0, w: 1.4 }, e = Object.assign({ c: dr.c, w: 3.4, d: 1.8 }, q);
      K.porch(Qs(q.s, 0), sg(q.s) * e.c, e.w, e.d, trim, rc, style, Y);
      doorSteps(B, q.s, { c: dr.c, w: Math.min(e.w - 0.8, dr.w + 0.4) }, Y, e.d);
    }

    G.tex(prev);
    M.flush(o.x, Y + (n * H) / 2, o.z);
    G.footprints.push({ x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1 });
    const out = { x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, y: Y, h: H, n: n, top: top, stair: st, floorY: floorY, doors: doors, roof: roof, access: access, inner: inners, opens: opens, hole: access ? hole : null, o: o, lo: lo };
    G.blds.push(out);
    for (const q of list(o.sign && typeof o.sign === 'string' ? { text: o.sign } : o.sign)) K.signOn(out, q, trim);
    return out;
  };

  /* 문 앞 디딤돌: 땅이 문턱보다 낮으면 벽에서 off만큼 나간 자리부터 한 단씩 내려간다(봇도 밟는다) */
  /* 장소 파일이 층계(K.stoop)를 따로 놓는 집(o.stoop)은, 그 층계가 서는 낮은 문에 디딤돌을 겹쳐 놓지 않는다 */
  function lowDoor(B, s, q, Y) {
    const ns = NS(s), k = s === 'n' || s === 'w' ? -1 : 1, x = ns ? B.cx + q.c : k < 0 ? B.x0 : B.x1, z = ns ? (k < 0 ? B.z0 : B.z1) : B.cz + q.c;
    return Y - G.heightAt(x + (ns ? 0 : k * 1.6), z + (ns ? k * 1.6 : 0)) >= 0.36;
  }
  function doorSteps(B, s, q, Y, off) {
    const ns = NS(s), dirO = s === 'n' || s === 'w' ? -1 : 1, fx = s === 'w' ? B.x0 - off : s === 'e' ? B.x1 + off : B.cx + q.c, fz = s === 'n' ? B.z0 - off : s === 's' ? B.z1 + off : B.cz + q.c;
    const gx = fx + (ns ? 0 : dirO * 0.9), gz = fz + (ns ? dirO * 0.9 : 0), gap = Y - G.heightAt(gx, gz), m = Math.min(8, Math.ceil(gap / 0.3) - 1), t0 = G.tex(T.stone);
    for (let i = 1; i <= m; i++) { const t = Y - i * (gap / (m + 1)), e = 0.12 + 0.36 * (i - 0.5); G.box(fx + (ns ? 0 : dirO * e), (t + G.heightAt(gx, gz) - 0.4) / 2, fz + (ns ? dirO * e : 0), ns ? q.w + 0.5 : 0.36, t - G.heightAt(gx, gz) + 0.4, ns ? 0.36 : q.w + 0.5, 0x8a857c); const ex = fx + (ns ? 0 : dirO * e), ez = fz + (ns ? dirO * e : 0), lx = ns ? q.w / 2 + 0.25 : 0.18, lz = ns ? 0.18 : q.w / 2 + 0.25; G.decks.push({ x0: ex - lx, x1: ex + lx, z0: ez - lz, z1: ez + lz, y: t }); }
    G.tex(t0);
  }

  /* 단: 땅 위로 솟은 평평한 판(부두·승강장·돈대·계단식 터). 봇도 그 위를 걷는다. 윗면 높이 y, 밑은 땅속까지 채운다 */
  G.plat = function (x, z, w, d, y, color, tex) {
    let lo = 1e9;
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) lo = Math.min(lo, G.heightAt(x + a * w / 2, z + b * d / 2));
    const p = G.tex(tex === undefined ? T.concrete : tex);
    G.box(x, (y + lo - 0.6) / 2, z, w, y - lo + 0.6, d, color || 0x8d8f86);
    G.tex(p); G.decks.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y: y });
  };

  /* 바깥 층계: (x, z)에서 dir('n' 's' 'w' 'e') 쪽으로 올라가 y0에서 y1까지. 너비 w. 봇도 오르내린다(판으로도 알린다). 돌려주는 값은 다 오른 자리 {x, z} */
  G.steps = function (x, z, dir, y0, y1, w, color) {
    const m = Math.max(1, Math.ceil((y1 - y0) / 0.26)), dx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dz = dir === 's' ? 1 : dir === 'n' ? -1 : 0, rise = (y1 - y0) / m, RN = 0.34;
    for (let i = 0; i < m; i++) { const t = y0 + rise * (i + 1), e = RN * (i + 0.5), hx = (dx ? RN : w) / 2, hz = (dx ? w : RN) / 2; G.decks.push({ x0: x + dx * e - hx, x1: x + dx * e + hx, z0: z + dz * e - hz, z1: z + dz * e + hz, y: t }); G.box(x + dx * e, (y0 - 0.3 + t) / 2, z + dz * e, dx ? RN : w, t - y0 + 0.3, dx ? w : RN, color || 0x8a857c); }
    return { x: x + dx * RN * m, z: z + dz * RN * m };
  };
})();
