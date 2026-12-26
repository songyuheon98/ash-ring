/* 잿빛 고리 · breakit — 부서지고 굴러다니는 물건들: 상자·나무통·기름통·가스통·독·의자·울타리·좌판·고깔·바퀴·소화기…
   집 둘레와 마당, 야영지, 길가에 제 주사위로 놓인다(지도 주사위 G.mapRand는 쓰지 않으므로 다른 것이 달라지지 않는다). 몸을 잠깐 가려 주지만 오래 버티지 못한다.
   가벼운 것은 발에 채이고, 폭발과 차에 밀려나 굴러가다 멎는다. 물리는 손으로 짠 작은 강체다(한꺼번에 40개까지 깨어 있다).
     G.breakable({ x, y, z, w, h, d, kind, hp })  다른 파일이 부서지는 물건을 하나 더 놓는다. 번호를 돌려준다
     G.breakAt(x, y, z, r, dmg)                   그 자리의 물건(과 유리)을 때린다. 맞은 것의 수를 돌려준다
     G.props                                       물건 목록 / G.propInfo() 시험용
   여럿이 할 때: 때린 사람이 [때림 1] [날아감 3] [멎은 자리 4] [가스 6] [경보 7]을 알리고 모두 같은 셈을 한다. 상자 속 물건은 방장만 꺼낸다. 그림은 breakfx.js */
(function () {
  'use strict';
  const G = window.G; if (!G || !G.BX || !G.bk) return;
  const Q = !!G.isQuest, P = G.player, BX = G.BX, bk = G.bk, hash = G.bkHash, hyp = G.bkHyp, rgb = G.hexRGB, MAXA = Q ? 26 : 40, GRAV = 9.8, PI2 = Math.PI * 2;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ── 종류 ── w·h·d 크기, r 둥근 것의 반지름, m 무게(kg), hp 버티는 힘, box 몸과 총알을 막는가, far 멀리서도 보이는가, fix 땅에 박힘, brk 이보다 세게 부딪히면 깨짐, loot 물건이 들 확률 */
  const WD = 0xa8834f, K = (G.propKinds = {
    crateS: { w: 0.62, h: 0.58, d: 0.62, m: 13, hp: 48, box: 1, far: 1, mat: 'wood', loot: 0.14, nv: 2, plank: 0.5, pieces: 7 },
    crateM: { w: 0.96, h: 0.86, d: 0.96, m: 34, hp: 92, box: 1, far: 1, mat: 'wood', loot: 0.24, nv: 2, plank: 0.8, pieces: 11 },
    crateL: { w: 1.5, h: 0.62, d: 0.72, m: 38, hp: 100, box: 1, far: 1, mat: 'wood', loot: 0.24, nv: 2, plank: 0.95, pieces: 11 },
    supply: { w: 0.94, h: 0.64, d: 0.64, m: 30, hp: 78, box: 1, far: 1, mat: 'wood', loot: 1, plank: 0.7, pieces: 9, col: 0x5f6a48 },
    keg: { r: 0.33, h: 0.95, m: 28, hp: 95, box: 1, far: 1, mat: 'wood', loot: 0.1, plank: 0.7, pieces: 9, col: 0x86603a },
    fuel: { r: 0.3, h: 0.9, m: 60, hp: 80, box: 1, far: 1, mat: 'metal', sf: 'metal', bm: 'sheet', snd: 'b.drum', brs: 'b.drum', tints: [0xa8321f, 0x9a4a1c, 0x7e2a22] },
    drum: { r: 0.3, h: 0.9, m: 17, hp: 170, box: 1, far: 1, mat: 'metal', sf: 'metal', bm: 'sheet', snd: 'b.drum', brs: 'b.drum', tints: [0x2f5d8a, 0x5d6a63, 0x3f6f6a, 0x7a7f80] },
    gas: { r: 0.165, h: 1.1, m: 24, hp: 26, box: 1, mat: 'metal', sf: 'metal', bm: 'sheet', snd: 'b.tin', brs: 'b.tin', tints: [0x8f9a92, 0x5f7a86, 0xa08a5c] },
    bottle: { r: 0.04, h: 0.28, m: 0.5, hp: 1, mat: 'glass', sf: 'glass', snd: 'b.glas', sv: 0.45, brs: 'b.glas', brv: 0.42, brk: 4.6, tints: [0x2f5a34, 0x5a3718, 0x5f8a86, 0x20341f], pieces: 3 },
    pot: { r: 0.22, h: 0.46, m: 7, hp: 8, mat: 'clay', sf: 'stone', snd: 'b.clay', sv: 0.35, brs: 'b.clay', brk: 3.6, nv: 2, tints: [0x5b3320, 0x4a2a1c, 0x7a4a2c] },
    jar: { r: 0.38, h: 0.8, m: 24, hp: 30, box: 1, far: 1, mat: 'clay', sf: 'stone', snd: 'b.clay', sv: 0.35, brs: 'b.clay', brk: 3.4, nv: 2, tints: [0x4a2a1c, 0x57341f, 0x3f241a], pieces: 9 },
    bucket: { r: 0.14, h: 0.3, m: 1.2, hp: 60, mat: 'metal', sf: 'metal', snd: 'b.tin', brs: 'b.tin', tints: [0x8d9496, 0x2f6f8f, 0x8a8f8c, 0xb58a2c] },
    cone: { r: 0.17, r1: 0.05, h: 0.6, m: 2.4, hp: 90, mat: 'plas', sf: 'cloth', snd: 'b.plas', brs: 'b.plas', tints: [0xe0501a] },
    tyre: { r: 0.355, h: 0.2, m: 9, hp: 220, mat: 'plas', sf: 'cloth', snd: 'b.plas', brs: 'b.plas', tints: [0x2a2b2d] },
    chair: { w: 0.42, h: 0.88, d: 0.42, m: 4, hp: 34, mat: 'wood', nv: 2, brk: 7, plank: 0.4, pieces: 5, tints: [0x2f6f8f, 0xb9b3a4, 0x8a3b2e, 0x4a5a4a] },
    fence: { w: 1.98, h: 1.18, d: 0.12, m: 26, hp: 44, box: 1, far: 1, fix: 1, mat: 'wood', nv: 2, plank: 0.95, pieces: 9, bm: 'plank' },
    sign: { w: 0.6, h: 0.94, d: 0.42, m: 7, hp: 36, mat: 'wood', nv: 2, brk: 8, plank: 0.6, pieces: 5, col: 0x6a5a48 },
    stall: { w: 2.14, h: 2.2, d: 0.94, m: 70, hp: 125, box: 1, far: 1, fix: 1, bh: 0.92, mat: 'wood', nv: 2, plank: 1.1, pieces: 13, fruit: 1, cloth: 1, loot: 0.16 },
    market: { w: 2.8, h: 2.4, d: 1.1, m: 90, hp: 150, box: 1, far: 1, fix: 1, bh: 0.9, mat: 'wood', nv: 4, plank: 1.3, pieces: 14, fruit: 1, cloth: 1, loot: 0.16 },
    fruit: { w: 0.56, h: 0.3, d: 0.4, m: 6, hp: 20, mat: 'wood', nv: 4, brk: 5, plank: 0.42, pieces: 4, fruit: 1 },
    lamp: { r: 0.1, h: 0.95, m: 8, hp: 14, fix: 1, mat: 'metal', sf: 'metal', snd: 'b.tin', brs: 'b.glas', tints: [0x3a3d40] },
    ext: { r: 0.09, h: 0.54, m: 6, hp: 12, mat: 'metal', sf: 'metal', snd: 'b.tin', brs: 'b.tin', tints: [0xa82a20, 0xa82a20] },
    rail: { w: 2.0, h: 1.06, d: 0.1, m: 12, hp: 26, far: 1, fix: 1, rail: 1, mat: 'wood', nv: 2, plank: 1.1, pieces: 5, col: 0x7d6446 },
    bar: { w: 1.5, h: 0.96, d: 0.4, m: 14, hp: 60, far: 1, mat: 'wood', plank: 0.8, pieces: 6, col: 0xb9b6ac }
  });
  function shape(n) {
    const k = K[n]; k.name = n; k.model = k.model || n; k.cyl = !!k.r; if (k.cyl) { k.w = k.d = k.r * 2; if (k.r1 === undefined) k.r1 = k.r; } k.hx = k.w / 2; k.hy = k.h / 2; k.hz = k.d / 2; k.R = hyp(k.hx, k.hy, k.hz); k.rin = Math.min(k.hx, k.hy, k.hz) * 0.94; k.sf = k.sf || 'wood'; k.bm = k.bm || 'plank'; k.nv = k.nv || 1; k.im = 1 / k.m;
    const a = k.cyl ? (k.m * (3 * k.r * k.r + k.h * k.h)) / 12 : (k.m * (k.h * k.h + k.d * k.d)) / 12, b = k.cyl ? (k.m * k.r * k.r) / 2 : (k.m * (k.w * k.w + k.d * k.d)) / 12, c = k.cyl ? a : (k.m * (k.w * k.w + k.h * k.h)) / 12; k.ix = 1 / (a * 1.15); k.iy = 1 / (b * 1.15); k.iz = 1 / (c * 1.15); k.tc = (k.tints || [k.col || WD]).map((q) => rgb(q));
  }
  Object.keys(K).forEach(shape);

  /* ── 물건 ── st: 0 제자리, 1 깨어 움직임, 2 밀려나 멎음, 3 부서짐, 4 남이 알려 준 자리로 미끄러짐 */
  const props = (G.props = []), grid = G.bkGrid(8), awake = [], act = [];
  let dirty = true, homeN = 0;
  function add(id, name, x, y, z, yaw, o) {
    o = o || {}; const k = K[name], s = Math.sin(yaw / 2), c = Math.cos(yaw / 2);
    const p = { id: id, K: k, v: o.v === undefined ? Math.floor(hash(id, 31) * k.nv) : o.v, tint: k.tc[Math.floor(hash(id, 32) * k.tc.length)], sd: hash(id, 33) * 5, X: x, Y: y + k.hy, Z: z, QY: s, QW: c, x: x, y: y + k.hy, z: z, qx: 0, qy: s, qz: 0, qw: c, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, st: 0, hp: o.hp || k.hp, HP: o.hp || k.hp,
      b: null, bi: -1, slot: -1, tk: -1, dir: 0, mt: -1, kt: 0, sndT: 0, still: 0, age: 0, mine: false, by: null, t: 0, burn: 0, fly: 0, gy: y, pnx: 0, pny: 1, pnz: 0, pnh: y, ppx: 1e9, ppz: 0, near: null, g0: 0, g1: 0, g2: 0, g3: 0, imp: 0, noise: 0, own: false, mk: null, mn: 0 };
    props[id] = p; list.push(p); reg(p); return p;
  }
  const list = [];
  const reg = (p) => { const e = p.K.R; p.g0 = p.x - e; p.g1 = p.x + e; p.g2 = p.z - e; p.g3 = p.z + e; grid.add(p.id, p.g0, p.g1, p.g2, p.g3); };
  const unreg = (p) => grid.del(p.id, p.g0, p.g1, p.g2, p.g3);
  /* 자세에서 회전 행렬 */
  let A = 1, B = 0, C = 0, D = 0, E = 1, F = 0, H = 0, I = 0, J = 1;
  function rot(p) { const x = p.qx, y = p.qy, z = p.qz, w = p.qw; A = 1 - 2 * (y * y + z * z); B = 2 * (x * y - w * z); C = 2 * (x * z + w * y); D = 2 * (x * y + w * z); E = 1 - 2 * (x * x + z * z); F = 2 * (y * z - w * x); H = 2 * (x * z - w * y); I = 2 * (y * z + w * x); J = 1 - 2 * (x * x + y * y); }
  /* 멎은 물건의 막는 상자를 자세에 맞춘다 */
  function boxOn(p) {
    const b = p.b; if (!b) return; rot(p); const k = p.K; let ex, ey, ez;
    if (k.cyl) { const r = Math.max(k.r, k.r1), h = k.hy, f = (v) => Math.abs(v) * h + r * Math.sqrt(Math.max(0, 1 - v * v)) * 0.94; ex = f(B); ey = f(E); ez = f(I); }      // 둥근 것은 돌려 놓아도 넓이가 같다
    else { const sh = 0.95 - 0.5 * Math.abs(A * C); ex = (Math.abs(A) * k.hx + Math.abs(B) * k.hy + Math.abs(C) * k.hz) * sh; ey = Math.abs(D) * k.hx + Math.abs(E) * k.hy + Math.abs(F) * k.hz; ez = (Math.abs(H) * k.hx + Math.abs(I) * k.hy + Math.abs(J) * k.hz) * sh; }
    b.x0 = p.x - ex; b.x1 = p.x + ex; b.z0 = p.z - ez; b.z1 = p.z + ez; b.y0 = p.y - ey; b.y1 = k.bh ? p.y - k.hy + k.bh : p.y + ey;
    if (p.st === 2) { if (G.boxShift) G.boxShift(p.bi); else if (hyp(p.x - p.X, p.z - p.Z) > 3) { b.y0 = b.y1 = -99; return; } }
    nav(b.x0, b.x1, b.z0, b.z1);
  }
  function boxOff(p) { const b = p.b; if (!b || b.y1 < -90) return; nav(b.x0, b.x1, b.z0, b.z1); b.y0 = b.y1 = -99; }
  const navQ = []; let locked = false;
  function nav(x0, x1, z0, z1) { if (locked && G.navTouch) navQ.push(x0, x1, z0, z1); }

  /* 지도에 원래 있던 나무 상자(G.crate)와 장터 좌판(kit8.stall)도 부서지게 한다. 막는 상자는 그 자리에 그대로 쌓고 그림만 이쪽으로 옮긴다.
     지도 주사위는 원래와 똑같은 번수로 굴려 섬의 나머지가 달라지지 않게 한다 */
  const conv = [];
  function borrow(fn, self, args) {                           // 그리기를 막고 불러서 막는 상자와 첫 네모 면만 받아 온다
    const b0 = G.box, q0 = G.quad, y0 = G.cyl, n = G.boxes.length, R = { box: null, q: null };
    G.box = (cx, cy, cz, sx, sy, sz, c, solid) => { G.mapRand(); if (solid !== false) { G.solid(cx - sx / 2, cx + sx / 2, cy - sy / 2, cy + sy / 2, cz - sz / 2, cz + sz / 2); } }; G.quad = (a, b, c, d) => { if (!R.q) R.q = [a, d]; }; G.cyl = () => {};
    try { fn.apply(self, args); } finally { G.box = b0; G.quad = q0; G.cyl = y0; } R.box = G.boxes[n]; return R;
  }
  const crate0 = G.crate, K8 = G.kit8;
  if (crate0) G.crate = function (x, z, s, loot) {
    s = s || 1.05; const R = borrow(crate0, this, arguments), n = 'c' + Math.round(s * 100); if (!R.box) return;
    if (!K[n]) { K[n] = Object.assign({}, { w: s, h: s, d: s, m: 34 * s, hp: 96 * s, box: 1, far: 1, mat: 'wood', loot: 0.3, nv: 2, plank: 0.85 * s, pieces: 11, model: 'crateM', sc: [s / 0.96, s / 0.86, s / 0.96] }); shape(n); }
    conv.push([n, x, R.box.y0, z, 0, R.box, null]);
  };
  if (K8 && K8.stall) { const st0 = K8.stall; K8.stall = function (x, z, dir, c, c2) {
    const R = borrow(st0, this, arguments); if (!R.box || !R.q) return; const a = R.q[0], d = R.q[1], b = R.box; conv.push(['market', (b.x0 + b.x1) / 2, b.y0, (b.z0 + b.z1) / 2, Math.atan2(d[0] - a[0], d[2] - a[2]), b, G.hexRGB(c).slice()]);
  }; }

  /* 지도에 원래 있던 드럼통·장독·가스통·들판 울타리·정비소 상자도 똑같이 부서진다. 그리는 부름의 크기를 보고 알아낸다(막는 상자는 그 자리의 것을 쓴다).
     똑같이 생긴 통이 어떤 것은 터지고 어떤 것은 꿈쩍도 않으면 안 된다. 붉은 통은 모두 기름통이다 */
  const more = [], L0 = { x: 1e9, z: 0, y: 0, t: '' };
  const far1 = (a, b) => Math.abs(a - b) < 0.002, seen = (x, z) => far1(x, L0.x) && far1(z, L0.z);
  const cyl0 = G.cyl;
  if (cyl0) G.cyl = function (x, y, z, r0, r1, h, sides, color) {
    if (!locked && y < 150) {                                // 하늘의 비행선 갑판에 있는 것은 그대로 둔다
      if (seen(x, z) && y >= L0.y && y < L0.y + 1.2 && ((L0.t === 'drum' && h < 0.08) || (L0.t === 'jar' && r0 < 0.6) || (L0.t === 'gas' && r1 < 0.1))) return;       // 테·뚜껑
      const c = typeof color === 'number' ? color : 0, red = ((c >> 16) & 255) > 120 && ((c >> 8) & 255) < 90 && (c & 255) < 80; let t = '', o = null;
      if (far1(r0, r1) && r0 > 0.28 && r0 < 0.31 && h > 0.86 && h < 0.92) { t = 'drum'; o = [red ? 'fuel' : 'drum', x, y, z, 0, red ? null : rgb(c).slice()]; }
      else if (far1(r0, r1) && far1(r0, 0.18) && h > 0.95 && h < 1.2) { t = 'gas'; o = ['gas', x, y, z, 0, null]; }
      else if (far1(r0 / r1, 0.6) && far1(h / r1, 1.05) && r1 > 0.2 && r1 < 0.6) { t = 'jar'; o = [jarOf(r1 / 0.4, (r1 / 0.4) * 0.88 / 0.8), x, y, z, 0, null]; }
      else if (Math.abs(r0 / r1 - 0.17 / 0.31) < 0.002 && Math.abs(h / r1 - 0.4 / 0.31) < 0.004 && r1 > 0.15 && r1 < 0.5) { t = 'jar'; o = [jarOf(r1 / 0.4, (r1 / 0.31) * 0.75 / 0.8), x, y, z, 0, null]; }
      if (o) { L0.x = x; L0.z = z; L0.y = y; L0.t = t; o.push(G.boxes.length); more.push(o); return; }
    }
    return cyl0.apply(this, arguments);
  };
  function jarOf(a, b) { const n = 'j' + Math.round(a * 20) + '_' + Math.round(b * 20), q = Math.round(a * 20) / 20, u = Math.round(b * 20) / 20; if (!K[n]) { K[n] = Object.assign({}, K.jar, { r: 0.38 * q, r1: undefined, h: 0.8 * u, m: 24 * q * q * u, hp: 30, model: 'jar', sc: [q, u, q] }); shape(n); } return n; }
  const box00 = G.box;
  if (box00) G.box = function (cx, cy, cz, sx, sy, sz) { if (!locked && L0.t === 'gas' && seen(cx, cz) && sy < 0.16) { G.mapRand(); return; } return box00.apply(this, arguments); };      // 가스통 꼭지
  const prop0 = G.prop, rails = [];
  if (prop0) G.prop = function (x, yb, z, sx, sy, sz, color, solid) {
    if (!locked && solid === false && color === 0x6a5238 && sx === 0.1 && sy === 1.05) { G.mapRand(); return; }
    if (!locked && solid === false && color === 0x7d6446 && sy === 0.07 && (sx === 2 || sz === 2)) { G.mapRand(); if (yb < 0.6) rails.push([x, z, sx === 2]); return; }
    return prop0.apply(this, arguments);
  };
  /* 여러 상자를 한꺼번에 놓는 연장(정비소·창고의 상자 더미) */
  function boxes(fn, self, args) {
    const b0 = G.box; G.box = (cx, cy, cz, sx, sy, sz, c, solid) => {
      G.mapRand(); if (solid === false) return; const n0 = G.boxes.length; G.solid(cx - sx / 2, cx + sx / 2, cy - sy / 2, cy + sy / 2, cz - sz / 2, cz + sz / 2);
      const q = (v) => Math.round(v * 20) / 20, w = q(sx), h = q(sy), d = q(sz), n = 'x' + Math.round(w * 100) + '_' + Math.round(h * 100) + '_' + Math.round(d * 100), v = w * h * d;
      if (!K[n]) { K[n] = { w: w, h: h, d: d, m: 30 * v + 6, hp: 60 + 40 * v, box: 1, far: 1, mat: 'wood', loot: 0.24, nv: 2, plank: 0.85 * w, pieces: v > 0.5 ? 11 : 7, model: 'crateM', sc: [w / 0.96, h / 0.86, d / 0.96] }; shape(n); }
      more.push([n, cx, cy - sy / 2, cz, 0, null, n0]);
    };
    try { fn.apply(self, args); } finally { G.box = b0; }
  }
  const kit11 = G.kit11;
  if (kit11) G.kit11 = function () { const K1 = kit11.apply(this, arguments), c0 = K1 && K1.crates; if (c0) K1.crates = function () { boxes(c0, this, arguments); }; return K1; };
  if (K8 && K8.crates) { const c0 = K8.crates; K8.crates = function () { boxes(c0, this, arguments); }; }
  /* 알아낸 것들을 물건으로 만든다. 번호는 다른 물건과 겹치지 않게 131072부터 */
  const ID2 = 131072;
  function adopt() {
    more.forEach((c, i) => {
      const k = K[c[0]], id = ID2 + i, x = c[1], y = c[2], z = c[3]; let b = null;
      for (let j = Math.max(0, c[6] - 3); j < Math.min(G.boxes.length, c[6] + 9) && !b; j++) {      // 그 자리를 막던 상자
        const q = G.boxes[j]; if (q.prop !== undefined || q.y1 < -90 || x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1 || Math.abs(q.y0 - y) > 0.35 || q.y1 < y + 0.05 || q.y1 - q.y0 > 1.6 || (q.x1 - q.x0) * (q.z1 - q.z0) > 3) continue;
        if (Math.abs((q.x0 + q.x1) / 2 - x) < 0.03 && Math.abs((q.z0 + q.z1) / 2 - z) < 0.03) b = q; else q.y0 = q.y1 = -99;       // 여럿이 함께 쓰던 상자는 없애고 하나씩 새로 놓는다
      }
      const p = add(id, c[0], x, y, z, c[4]); if (c[5]) p.tint = c[5]; p.map = true;
      if (!b) { b = { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0 }; G.boxes.push(b); p.b = b; boxOn(p); } p.b = b; b.mat = k.bm; b.sf = k.sf; b.prop = id; p.bi = G.boxes.indexOf(b);
    });
  }
  function fences() {
    for (const p of list) if (p.map) { const t = gen.top(p.x, p.z, p.y - p.K.hy + 0.03, p.y - p.K.hy + (p.K.cyl && p.K.h > 0.8 ? 0.75 : 0.5)); if (t > -90) { unreg(p); p.y = p.Y = t + p.K.hy; reg(p); boxOn(p); } }      // 마루에 파묻혀 있던 것을 올려놓는다
    rails.forEach((c, i) => { const last = !rails.some((d) => d !== c && d[2] === c[2] && far1(d[0], c[0] + (c[2] ? 2 : 0)) && far1(d[1], c[1] + (c[2] ? 0 : 2))), p = add(ID2 + 4096 + i, 'rail', c[0], G.floorAt(c[0], c[1]), c[1], c[2] ? 0 : -Math.PI / 2, { v: last ? 1 : 0 }); p.map = true; gen.took(p, c[2] ? 1 : 0.1, c[2] ? 0.1 : 1, p.y - p.K.hy); });
  }

  /* ── 놓기 ── */
  let gen = null;
  function place(id, name, x, z, yaw, o) {                    // 자리가 비어 있으면 놓는다. 둘레의 상자·문·물건 자리·길·물·비탈을 피한다
    o = o || {}; const k = K[name], q = Math.round(yaw / (Math.PI / 2)), j = o.jit === undefined ? (k.cyl ? Math.PI : 0.07) : o.jit, yw = yaw + (hash(id, 40) - 0.5) * 2 * j;
    const sw = Math.abs(q % 2) ? k.hz : k.hx, sd = Math.abs(q % 2) ? k.hx : k.hz, m = o.gap === undefined ? 0.05 : o.gap, y = gen.floor(x, z);
    if (y < 0.35 || G.under(x, z, 0.12)) return null;
    let lo = y, hi = y; for (const a of [-1, 1]) for (const b of [-1, 1]) { const h = gen.floor(x + a * sw, z + b * sd); if (h < lo) lo = h; if (h > hi) hi = h; } if (hi - lo > (k.box ? 0.2 : 0.14) + sw * 0.1) return null;
    if (!o.on && (gen.hit(x - sw - m, x + sw + m, z - sd - m, z + sd + m, lo + 0.06, y + k.h) || gen.busy(x, z, Math.max(sw, sd)))) return null;
    if (k.box && !o.road && G.pathK(x, z) > 0.3) return null;
    const yy = o.on ? o.on.y + o.on.K.hy + 0.003 : k.box ? (y + lo) / 2 - 0.01 : y; const p = add(id, name, x, yy, z, yw, o); if (o.on) p.on = o.on.id; gen.took(p, sw, sd, yy); return p;
  }
  function generator() {
    /* 상자가 3만 개가 넘으므로 이때만 쓰는 칸 나눔을 만든다 */
    const S = 8, W = 256, half = 1024, cell = new Map(), pts = new Map(), key = (i, j) => i * W + j, ci = (v) => cl(Math.floor((v + half) / S), 0, W - 1);
    const reg0 = (b) => { for (let i = ci(b.x0); i <= ci(b.x1); i++) for (let j = ci(b.z0); j <= ci(b.z1); j++) { const k = key(i, j), c = cell.get(k); if (c) c.push(b); else cell.set(k, [b]); } };
    for (const b of G.boxes) if (b.x1 - b.x0 < 400) reg0(b);
    const pt = (x, z, r) => { const k = key(ci(x), ci(z)), c = pts.get(k); if (c) c.push(x, z, r); else pts.set(k, [x, z, r]); };
    for (const l of G.lootSpots) pt(l.x, l.z, 0.85); for (const c of G.carSpots || []) pt(c.x === undefined ? c[0] : c.x, c.z === undefined ? c[1] : c.z, 3.6);
    const doors = [], edge = [];
    for (const h of G.houses) edge.push({ x0: h.cx - h.w / 2 - 0.15, x1: h.cx + h.w / 2 + 0.15, z0: h.cz - h.d / 2 - 0.15, z1: h.cz + h.d / 2 + 0.15, doors: [{ s: h.door, c: 0, w: h.dw || 1.5, f: 0 }] });
    for (const b of G.blds) edge.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, doors: b.doors || [] });
    for (const e of edge) for (const d of e.doors) { if (d.f) continue; const cx = (e.x0 + e.x1) / 2, cz = (e.z0 + e.z1) / 2, x = d.s === 'w' ? e.x0 : d.s === 'e' ? e.x1 : cx + d.c, z = d.s === 'n' ? e.z0 : d.s === 's' ? e.z1 : cz + d.c, nx = d.s === 'w' ? -1 : d.s === 'e' ? 1 : 0, nz = d.s === 'n' ? -1 : d.s === 's' ? 1 : 0; for (const a of [0.5, 1.6, 2.8]) pt(x + nx * a, z + nz * a, d.w / 2 + 0.5); doors.push([x, z]); }
    gen = {
      edge: edge, floor: (x, z) => G.floorAt(x, z),
      hit: (x0, x1, z0, z1, y0, y1) => { for (let i = ci(x0); i <= ci(x1); i++) for (let j = ci(z0); j <= ci(z1); j++) { const c = cell.get(key(i, j)); if (c) for (let k = 0; k < c.length; k++) { const b = c[k]; if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1 && b.y1 > y0 && b.y0 < y1) return true; } } return false; },
      top: (x, z, y0, y1) => { let t = -99; const c = cell.get(key(ci(x), ci(z))); if (c) for (const b of c) if (b.prop === undefined && b.y1 > y0 && b.y1 < y1 && b.y0 < y0 && b.y1 > t && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) t = b.y1; return t; },
      busy: (x, z, r) => { const a = ci(x), b = ci(z); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const c = pts.get(key(i, j)); if (c) for (let k = 0; k < c.length; k += 3) if (hyp(c[k] - x, c[k + 1] - z) < c[k + 2] + r) return true; } return false; },
      took: (p, a, b, y) => reg0({ x0: p.x - a, x1: p.x + a, z0: p.z - b, z1: p.z + b, y0: y, y1: y + p.K.h })
    };
  }
  /* 곳마다 어울리는 물건 [집 둘레, 마당에 흩어진 것] */
  const TH = {
    home: ['jar jar pot bucket chair crateS crateM keg fruit lamp gas bottle sign fence', 'crateM keg jar chair fruit crateS bucket crateL stall fence supply'],
    trade: ['crateS crateM fruit bucket keg bottle chair sign ext jar', 'stall stall fruit crateM crateL sign keg crateS chair supply bar'],
    port: ['crateM crateL drum fuel keg bucket gas ext tyre cone', 'crateL crateM keg fuel drum cone bar tyre crateS supply'],
    work: ['fuel drum gas crateM ext tyre bucket cone crateS', 'fuel drum crateM crateL cone bar tyre gas crateS supply'],
    camp: ['crateM crateS keg gas bucket chair bottle', 'crateM keg crateL crateS drum chair bar supply bucket bottle'],
    town: ['chair bucket cone sign crateS lamp ext tyre bottle gas', 'cone bar crateM sign chair crateS lamp tyre supply crateL']
  };
  for (const k in TH) TH[k] = TH[k].map((s) => s.split(' '));
  const WHERE = { village: 'home', north: 'home', farm: 'home', ranch: 'home', lodge: 'home', hot: 'home', inn: 'home', mill: 'home', cabin: 'home', chapel: 'home', grove: 'home', green: 'home', stones: 'camp', town: 'trade', harbor: 'port', dock: 'port', port: 'port', dive: 'port', yard: 'port', salt: 'port', ferry: 'port',
    depot: 'work', tanks: 'work', brick: 'work', quarry: 'work', scrap: 'work', mine: 'work', geo: 'work', air: 'work', school: 'town', apt: 'town' };
  /* 한 무리: 큰 것 하나에 작은 것을 곁들인다. ux·uz는 벽을 따라가는 쪽, nx·nz는 벽에서 나오는 쪽 */
  function group(id, name, x, z, ux, uz, nx, nz, wall) {
    const k = K[name], yaw = Math.atan2(nx, nz), off = (q) => (wall ? q.hz + 0.09 : 0), r = (n) => hash(id, n), at = (i, n, a, o) => { const q = K[n]; return place(id + i, n, x + ux * a + nx * off(q), z + uz * a + nz * off(q), yaw + ((o && o.turn) || 0), o); };
    if (name === 'fence') return;                              // 울타리는 따로 줄지어 세운다
    const p = at(0, name, 0, { gap: wall ? 0.02 : 0.25 }); if (!p) return;
    const s = r(3) < 0.5 ? -1 : 1, e = k.w / 2;
    if (name === 'crateM' || name === 'crateL') {
      if (r(4) < 0.5) at(1, 'crateS', s * (e + 0.4), {}); if (r(5) < 0.32 && name === 'crateM') place(id + 2, 'crateS', p.x + (r(6) - 0.5) * 0.2, p.z + (r(7) - 0.5) * 0.2, yaw, { on: p, jit: 0.3 });
      else if (r(5) < 0.7) for (let i = 0; i < 2 + r(8) * 2; i++) place(id + 3 + i, 'bottle', p.x + ux * (-0.3 + i * 0.22) * (k.w / 0.96), p.z + uz * (-0.3 + i * 0.22) * (k.w / 0.96), yaw, { on: p });
    } else if (name === 'jar' || name === 'pot') { for (let i = 1; i <= 1 + r(4) * 2.4; i++) at(i, r(5 + i) < 0.6 ? 'jar' : 'pot', s * i * 0.86, {}); }
    else if (name === 'fuel' || name === 'drum') { if (r(4) < 0.6) at(1, r(5) < 0.35 ? 'fuel' : 'drum', s * 0.68, {}); if (r(6) < 0.3) at(2, 'drum', -s * 0.7, {}); }
    else if (name === 'gas') { if (r(4) < 0.55) at(1, 'gas', s * 0.4, {}); }
    else if (name === 'tyre') { let q = p; for (let i = 1; i <= 1 + r(4) * 2; i++) { q = place(id + i, 'tyre', p.x + (r(8 + i) - 0.5) * 0.07, p.z + (r(12 + i) - 0.5) * 0.07, yaw, { on: q }) || q; } }
    else if (name === 'chair') { if (r(4) < 0.4) at(1, 'chair', s * 0.7, { jit: 0.5 }); else if (r(4) < 0.7) at(1, 'bottle', s * 0.45, {}); }
    else if (name === 'keg') { if (r(4) < 0.45) at(1, 'keg', s * 0.76, {}); if (r(5) < 0.3) place(id + 2, 'bottle', p.x, p.z, yaw, { on: p }); }
    else if (name === 'fruit') { if (r(4) < 0.6) at(1, 'fruit', s * 0.66, {}); if (r(5) < 0.4) place(id + 2, 'fruit', p.x, p.z, yaw, { on: p, v: p.v }); }
    else if (name === 'cone') { for (let i = 1; i <= 1 + r(4) * 3; i++) at(i, 'cone', s * i * 1.3, {}); }
    else if (name === 'stall') { if (r(4) < 0.6) at(1, 'fruit', s * 1.5, {}); if (r(5) < 0.5) at(2, 'crateS', -s * 1.5, {}); }
    else if (name === 'bucket') { if (r(4) < 0.35) at(1, 'bucket', s * 0.42, {}); }
  }
  function generate() {
    const POI = G.POI, near = (x, z) => { let b = null, d = 1e9; for (const p of POI) { const q = hyp(p.x - x, p.z - z) - p.r; if (q < d) { d = q; b = p; } } return d < 60 ? b : null; };
    let base = 256;
    gen.edge.forEach((e, n) => {                               // 집 둘레: 벽마다 몇 자리
      const id0 = base + n * 192, cx = (e.x0 + e.x1) / 2, cz = (e.z0 + e.z1) / 2, poi = near(cx, cz), th = TH[(poi && WHERE[poi.id]) || 'camp'][0];
      ['n', 's', 'w', 'e'].forEach((s, si) => {
        const ns = s === 'n' || s === 's', L = ns ? e.x1 - e.x0 : e.z1 - e.z0, m = Math.min(6, Math.floor(L / 2.9)), nx = s === 'w' ? -1 : s === 'e' ? 1 : 0, nz = s === 'n' ? -1 : s === 's' ? 1 : 0;
        for (let k = 0; k < m; k++) {
          const id = id0 + (si * 6 + k) * 8; if (hash(id, 1) > 0.36) continue; const c = -L / 2 + ((k + 0.5 + (hash(id, 2) - 0.5) * 0.4) * L) / m;
          if (e.doors.some((d) => d.s === s && !d.f && Math.abs(d.c - c) < d.w / 2 + 1.15)) continue;
          group(id, th[Math.floor(hash(id, 9) * th.length)], ns ? cx + c : s === 'w' ? e.x0 : e.x1, ns ? (s === 'n' ? e.z0 : e.z1) : cz + c, ns ? 1 : 0, ns ? 0 : 1, nx, nz, true);
        }
      });
    });
    base += (gen.edge.length + 8) * 192;
    POI.forEach((q, n) => {                                    // 마당과 빈터
      const id0 = base + n * 512, th = TH[WHERE[q.id] || 'camp'][1], N = Math.min(44, Math.round(12 + q.r * 0.62));
      for (let k = 0; k < N; k++) {
        const id = id0 + k * 8; if (hash(id, 1) > 0.62) continue; const a = hash(id, 2) * PI2, d = q.r * Math.sqrt(0.03 + 0.97 * hash(id, 3)) * 1.05, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d, t = th[Math.floor(hash(id, 9) * th.length)];
        const f = Math.floor(hash(id, 10) * 4), nx = [0, 1, 0, -1][f], nz = [1, 0, -1, 0][f];
        if (t === 'fence') { const n2 = 3 + Math.floor(hash(id, 11) * 3); for (let i = 0; i < n2; i++) place(id + i, 'fence', x + nz * (i - n2 / 2) * 2.0, z + nx * (i - n2 / 2) * 2.0, nx ? Math.PI / 2 : 0, { jit: 0.012, v: Math.floor(hash(id, 12) * 2), gap: 0.02 }); }
        else group(id, t, x, z, nz, nx, nx, nz, false);
      }
    });
    base += (POI.length + 4) * 512;
    G.PATHS.forEach((w, n) => {                                // 길가: 고깔과 길막이, 쏟아진 짐, 헌 바퀴
      let s = 70 + hash(n, 50) * 90, run = 0, c = 0;
      for (let i = 0; i + 1 < w.length && c < 12; i++) {
        const a = w[i], b = w[i + 1], l = hyp(b[0] - a[0], b[1] - a[1]); if (!(l > 0)) continue;
        while (s < run + l && c < 12) {
          const id = base + n * 128 + c * 10, t = (s - run) / l, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, sd = hash(id, 1) < 0.5 ? -1 : 1, nx = -uz * sd, nz = ux * sd, k = hash(id, 2), ow = (w.w || 2) + 0.5, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, at = (j, nm, u, v, y) => place(id + j, nm, x + ux * u + nx * (ow + v), z + uz * u + nz * (ow + v), y === undefined ? Math.atan2(nx, nz) : y, { road: 1, jit: K[nm].cyl ? 3 : 0.25 }); c++; s += 130 + hash(id, 3) * 150;
          if (k < 0.34) { for (let j = 0; j < 5; j++) at(j, 'cone', (j - 2) * 1.7, j * 0.14 - 0.2); at(5, 'bar', 5.2, 0.7, Math.atan2(ux, uz)); }
          else if (k < 0.52) { at(0, 'crateM', 0, 0.7); at(1, 'crateS', 1.1, 0.4); at(2, 'fruit', -1.0, 0.3); at(3, 'fruit', -1.7, 0.9); at(4, 'keg', 2.1, 1.0); }
          else if (k < 0.7) { group(id, 'tyre', x + nx * (ow + 0.5), z + nz * (ow + 0.5), ux, uz, nx, nz, false); at(6, 'cone', 1.5, 0.2); }
          else if (k < 0.8) { at(0, 'fuel', 0, 0.6); at(1, 'drum', 0.8, 0.9); at(2, 'bucket', -0.6, 0.4); }
        }
        run += l;
      }
    });
    homeN = base + (G.PATHS.length + 2) * 128;
  }
  const lock0 = G.buildBoxGrid;
  G.buildBoxGrid = function () {
    if (!locked) {
      const t0 = performance.now();
      conv.forEach((c, i) => { const p = add(i, c[0], c[1], c[2], c[3], c[4]); if (c[6]) p.tint = c[6]; p.b = c[5]; p.b.mat = p.K.bm; p.b.sf = p.K.sf; p.b.prop = i; p.bi = G.boxes.indexOf(c[5]); });
      try { adopt(); generator(); fences(); more.length = rails.length = 0; generate(); } catch (e) { if (window.console) console.error('breakit', e); }
      for (const p of list) if (p.K.box && !p.b) { rot(p); p.b = { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0, sf: p.K.sf, mat: p.K.bm, prop: p.id }; boxOn(p); p.bi = G.boxes.push(p.b) - 1; }
      gen = null; G.propMs = performance.now() - t0;
    }
    const r = lock0.apply(this, arguments); locked = true; return r;
  };
  /* 차가 서는 자리는 새로 뿌린 물건 때문에 달라지지 않는다: 자리를 고르는 동안 물건을 없는 셈 치고, 고른 자리에 걸친 물건은 치운다 */
  if (G.initVehicles) { const iv0 = G.initVehicles; G.initVehicles = function () {
    const own = [], mine = (p) => p.id >= 256 && p.id < ID2 && !p.map; for (const p of list) if (mine(p) && p.b && p.b.y1 > -90) { own.push(p, p.b.y0, p.b.y1); p.b.y0 = p.b.y1 = -99; }
    const r = iv0.apply(this, arguments); for (let i = 0; i < own.length; i += 3) { own[i].b.y0 = own[i + 1]; own[i].b.y1 = own[i + 2]; }
    const drop = (i) => { const p = list[i]; unreg(p); if (p.b) p.b.y0 = p.b.y1 = -99; props[p.id] = null; list.splice(i, 1); };
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i]; if (!mine(p)) continue;
      for (const v of G.vehicles) {
        const dx = p.x - v.home[0], dz = p.z - v.home[1]; if (dx * dx + dz * dz > 36) continue; const sn = Math.sin(v.home[2]), cs = Math.cos(v.home[2]), m = p.K.R + 0.35;
        if (Math.abs(dx * sn + dz * cs) > (v.K.half || 1.2) + m || Math.abs(dx * cs - dz * sn) > (v.K.wide || 0.5) + m) continue;
        drop(i); break;
      }
    }
    for (let n = 1; n;) { n = 0; for (let i = list.length - 1; i >= 0; i--) if (list[i].on !== undefined && props[list[i].on] === null) { drop(i); n++; } }      // 밑의 것이 치워졌으면 위의 것도
    return r;
  }; }
  /* 다른 파일이 하나 더 놓을 때(판 도중에 놓은 상자는 칸에 들지 않아 조금 느리게 찾는다). kind가 없으면 크기에 맞는 상자 */
  G.breakable = function (o) {
    if (!o || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return -1;
    const w = Math.max(o.w || 0.9, o.d || 0), n = K[o.kind] ? o.kind : w > 1.2 ? 'crateL' : w > 0.8 ? 'crateM' : 'crateS', id = props.length > homeN ? props.length : homeN; homeN = id + 1;
    const p = add(id, n, o.x, o.y === undefined ? G.floorAt(o.x, o.z) : o.y, o.z, o.yaw || 0, { hp: o.hp }); p.extra = true; if (p.K.box) { p.b = { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0, sf: p.K.sf, mat: p.K.bm, prop: id }; boxOn(p); p.bi = G.boxes.push(p.b) - 1; } dirty = true; return id;
  };

  /* ── 깨우기·멎기 ── */
  function free(i) { const p = awake[i]; awake[i] = awake[awake.length - 1]; awake.length--; return p; }
  function wake(p) {
    if (p.st === 1) return; if (awake.length >= MAXA) { let o = 0; for (let i = 1; i < awake.length; i++) if (awake[i].age > awake[o].age) o = i; settle(awake[o]); sleep(o); }
    if (p.st !== 4) unreg(p); boxOff(p); p.st = 1; p.still = 0; p.age = 0; p.ppx = 1e9; awake.push(p); if (p.slot < 0) dirty = true; above(p);
  }
  /* 위에 얹혀 있던 것도 함께 깬다 */
  function above(p) { const y = p.y + p.K.hy, n = grid.near(p.x - 1, p.x + 1, p.z - 1, p.z + 1), L = []; for (let i = 0; i < n; i++) { const q = props[grid.L[i]]; if (q && q !== p && (q.st === 0 || q.st === 2) && !q.K.fix && q.y - q.K.hy > p.y - 0.1 && q.y - q.K.hy < y + 0.35 && hyp(q.x - p.x, q.z - p.z) < p.K.R + q.K.R * 0.5) L.push(q); } for (const q of L) { wake(q); q.mine = p.mine; } }
  function settle(p) { probe(p); const lie = Math.abs(p.qx * p.qx + p.qz * p.qz) > 0.25; if (p.y - (lie ? p.K.hx : p.K.hy) > p.pnh + 0.12) p.y = p.pnh + (lie ? p.K.hx : p.K.hy); }
  function sleep(i) {
    const p = free(i); p.vx = p.vy = p.vz = p.wx = p.wy = p.wz = 0; p.st = 2; reg(p); if (p.b) { if (clear(p)) boxOn(p); else p.t = G.now + 0.4, act.indexOf(p) < 0 && act.push(p); }
    pose(p); if (p.mine) { bk.send(4, p.id, p.x * 100, p.y * 100, p.z * 100, p.qx * 1000, p.qy * 1000, p.qz * 1000, p.qw * 1000); p.mine = false; }
  }
  /* 사람이 겹쳐 서 있으면 막는 상자를 미룬다 */
  function clear(p) { const r = p.K.R * 0.7 + 0.35; const bad = (x, y, z) => Math.abs(x - p.x) < r && Math.abs(z - p.z) < r && y < p.y + p.K.hy && y + 1.7 > p.y - p.K.hy; if (P.alive && bad(P.hx, P.y, P.hz)) return false; for (const b of G.bots) if (b.alive && bad(b.x, b.y, b.z)) return false; for (const v of G.vehicles) if (hyp(v.x - p.x, v.z - p.z) < 3) return false; return true; }
  function launch(p, vx, vy, vz, wx, wy, wz, mine) {
    if (p.st === 3 || p.K.fix) return; wake(p); p.vx = cl(p.vx + vx, -16, 16); p.vy = cl(p.vy + vy, -14, 12); p.vz = cl(p.vz + vz, -16, 16); p.wx = cl(p.wx + wx, -22, 22); p.wy = cl(p.wy + wy, -22, 22); p.wz = cl(p.wz + wz, -22, 22); p.still = 0; if (mine) p.mine = true;
  }
  const tellFly = (p) => bk.send(3, p.id, p.x * 100, p.y * 100, p.z * 100, p.vx * 10, p.vy * 10, p.vz * 10, p.wx * 10, p.wy * 10, p.wz * 10);
  /* 한 점에 준 충격: r은 가운데에서 맞은 자리까지 */
  function hitAt(p, rx, ry, rz, jx, jy, jz) { const im = p.K.im, tx = ry * jz - rz * jy, ty = rz * jx - rx * jz, tz = rx * jy - ry * jx; launch(p, jx * im, jy * im, jz * im, tx * p.K.ix * 0.6, ty * p.K.iy * 0.6, tz * p.K.iz * 0.6, true); }

  /* ── 상하기 ── */
  const G1 = (id, k) => hash(id, k), REW = ['amS', 'amM', 'amM', 'amB', 'amH', 'bandage', 'bandage', 'med', 'drink', 'drink', 'nade', 'smoke', 'flash'];
  const RICH = ['med', 'med', 'drink', 'nade', 'fire', 'smoke', 'flash', 'amB', 'amS', 'vest1', 'helm1', 'dot', 'x2', 'comp', 'grip', 'mag', 'sup'];      // 초록 보급 상자에서 나오는 것
  let seed = 1;
  /* 물건이 나왔다: 맑은 두 음과 솟는 빛 알갱이로 알린다(빛깔이 아니라 소리와 움직임으로) */
  function glint(x, y, z) {
    const d = BX.far(x, y, z), V = G.vfx; if (d > 45) return; BX.snd('b.find', 0.5, 5, 45, x, z, d, 'bkf', 2); if (!V) return;
    for (let i = 0; i < (Q ? 6 : 10); i++) { const q = V.get(); if (!q) return; const a = i * 0.7, r = 0.16 + 0.12 * (i % 3); V.col(V.at(q, x + Math.cos(a) * r, y + 0.1 + (i % 4) * 0.08, z + Math.sin(a) * r, Math.cos(a) * 0.15, 0.7 + (i % 5) * 0.16, Math.sin(a) * 0.15), 1, 0.93, 0.72); q.life = 0.9 + (i % 3) * 0.25; q.s0 = 0.11; q.s1 = 0.02; q.add0 = q.add1 = 1; q.em0 = 2.4; q.em1 = 1.2; q.a = 0.95; }
  }
  bk.op(10, 3, (a, i, late) => { if (!late) glint(a[i] / 100, a[i + 1] / 100, a[i + 2] / 100); });
  function remove(p) { if (p.st === 1) { const i = awake.indexOf(p); if (i >= 0) free(i); } else if (p.st !== 3 && p.st !== 4) unreg(p); boxOff(p); p.st = 3; p.burn = 0; p.fly = 0; if (p.slot >= 0) { BX.hide(p.slot); p.slot = -1; } }
  function destroy(p, dx, dy, dz, sp, late) {
    if (p.st === 3) return; const y = p.y, x = p.x, z = p.z; p.hp = 0;
    if (!late) { above(p); BX.smash(p, dx, dy, dz, sp); G.bkNoise(x, z, p.K.mat === 'wood' || p.K.mat === 'metal' ? 34 : 22, p.by || undefined); if (p.K === K.ext) BX.cloud(x, y, z); }
    remove(p); if (late || !bk.host() || G.state !== 'play' || !(p.K.loot > 0) || G1(p.id, 60 + seed) > p.K.loot) return;
    const T = p.K === K.supply ? RICH : REW, kind = T[Math.floor(G1(p.id, 90 + seed) * T.length)]; glint(x, y, z); bk.send(10, x * 100, y * 100, z * 100); try { G.dropItem(kind, x, z, y - p.K.hy > G.floorAt(x, z) + 0.4 ? { y: y - p.K.hy } : undefined); } catch (e) { /* 놓을 수 없는 자리 */ }
  }
  /* 때린다. quiet: 0 내가 때렸다(알린다), 1 남이 알려 주었다, 2 폭발(모두가 똑같이 셈한다). own: 불붙은 통을 누가 터뜨릴지 */
  function hurt(p, dmg, dx, dy, dz, sp, who, quiet) {
    if (p.st === 3 || !(dmg > 0)) return false; if (who) p.by = who; const h0 = p.hp; p.hp -= dmg; if (p.K.mat === 'wood' && p.hp > 0 && ((h0 >= p.HP * 0.7) !== (p.hp >= p.HP * 0.7) || (h0 >= p.HP * 0.4) !== (p.hp >= p.HP * 0.4))) pose(p); if (!quiet) { bk.send(1, p.id, dmg, dx * 10, dy * 10, dz * 10, sp * 10); p.mine = true; }
    const own = !quiet || (quiet === 2 && bk.host());
    if (p.K === K.fuel) { ignite(p, p.hp <= 0 ? 0.12 + G1(p.id, 70) * 0.5 : p.hp < p.HP * 0.72 ? 3 + G1(p.id, 71) * 2.6 : 0, own); return true; }
    if (p.K === K.gas) { if (p.hp <= 0 || quiet !== 2) vent(p, own); return true; }
    if (p.hp <= 0) { destroy(p, dx, dy, dz, sp); if (quiet === 2 && bk.host()) bk.send(2, p.id); } return true;      // 폭발은 저마다 셈하고, 방장이 결과를 한 번 더 알려 어긋남을 없앤다
  }
  /* 기름통: 구멍이 나면 불이 붙고, 몇 초 뒤 터진다 */
  function ignite(p, t, mine) {
    if (!(t > 0)) return; if (p.burn > 0) { if (t < p.burn - G.now) p.burn = G.now + t; return; }
    p.burn = G.now + t; p.own = mine; if (act.indexOf(p) < 0) act.push(p); if (t > 1) BX.snd('b.whom', 0.7, 10, 110, p.x, p.z, BX.far(p.x, p.y, p.z)); if (t > 1 && G.bkNoise) G.bkNoise(p.x, p.z, 40, p.by || undefined);
  }
  /* 가스통: 쉭 새다가 그 자리에서 터지거나 로켓처럼 날아간다 */
  function vent(p, mine) {
    if (p.burn > 0) { if (p.hp < -60) p.burn = Math.min(p.burn, G.now + 0.2); return; }
    p.own = mine; p.burn = G.now + 1.0 + G1(p.id, 72) * 1.6; p.fly = G1(p.id, 73 + seed) < 0.5 ? G.now + 0.5 + G1(p.id, 74) * 0.5 : 0; if (p.fly) p.burn = p.fly + 0.9 + G1(p.id, 75) * 0.9; if (act.indexOf(p) < 0) act.push(p); BX.snd('b.hiss', 0.6, 9, 80, p.x, p.z, BX.far(p.x, p.y, p.z));
  }
  function blow(p) {                                          // 펑: 피해는 수류탄의 폭발을 빌린다(때린 사람이 알린다)
    const x = p.x, y = Math.max(p.y, G.heightAt(p.x, p.z) + 0.2), z = p.z, own = p.own || !inNet(), by = p.by && (p.by === P || (G.bots.indexOf(p.by) >= 0 && bk.host())) ? p.by : null, fuel = p.K === K.fuel, id = p.id; remove(p); p.hp = 0; p.own = false;
    if (!own) return;                                          // 터뜨릴 사람의 알림을 끝내 받지 못했다: 조용히 치운다
    if (by && G.state === 'play') { if (!G.throwNade(x, y, z, 0, 0, 0, by, false, 'nade', 0.03)) G.explode(x, y, z); if (fuel) G.addFire(x, y + 0.2, z, by, false); bk.send(5, id); }
    else { pop(x, y, z, fuel); bk.send(8, id); }
    const c = p.tint; BX.piece(1, x, y + 0.3, z, (Math.random() - 0.5) * 7, 6 + Math.random() * 3, (Math.random() - 0.5) * 7, 0.6, 0.5, 0.5, c[0] * 0.5, c[1] * 0.5, c[2] * 0.5, 14);
  }
  /* 때린 사람이 없는 폭발(운석 따위로 터진 것): 저마다 제 몸의 피해만 셈한다 */
  function pop(x, y, z, fuel) { G.explode(x, y, z); if (!P.alive || G.state !== 'play') return; const d = hyp(P.hx - x, P.y + 1 - y, P.hz - z); if (d < 5 && G.los(x, y + 0.4, z, P.hx, P.y + 1, P.hz)) G.hurtPlayer(75 * Math.pow(1 - d / 5, 1.2), { name: fuel ? '기름통 폭발' : '가스통 폭발', x: x, z: z }, fuel ? '기름통' : '가스통', 'blast'); }
  const inNet = () => !!(G.net && G.net.inGame && G.net.inGame());

  /* ── 총알과 날 ── glass.js의 G.glassHit이 부른다 */
  const HT = { t: 0 }, HL = new Array(24).fill(null), HD = new Float64Array(24);
  function rayProp(p, ox, oy, oz, dx, dy, dz, tmax) {          // 물건의 자세에 맞춘 상자와 광선
    const k = p.K, rx = ox - p.x, ry = oy - p.y, rz = oz - p.z, b = rx * dx + ry * dy + rz * dz, c = rx * rx + ry * ry + rz * rz - k.R * k.R; if ((c > 0 && b > 0) || b * b - c < 0) return false;
    rot(p); const e = k.cyl ? 0.93 : 1, hy1 = k.bh ? k.bh - k.hy : k.hy; let t0 = 0, t1 = tmax;
    for (let i = 0; i < 3; i++) { const o = i === 0 ? A * rx + D * ry + H * rz : i === 1 ? B * rx + E * ry + I * rz : C * rx + F * ry + J * rz, d = i === 0 ? A * dx + D * dy + H * dz : i === 1 ? B * dx + E * dy + I * dz : C * dx + F * dy + J * dz, h = i === 0 ? k.hx * e : i === 1 ? k.hy : k.hz * e, hi = i === 1 ? hy1 : h; if (Math.abs(d) < 1e-7) { if (o < -h || o > hi) return false; continue; } let a = (-h - o) / d, q = (hi - o) / d; if (a > q) { const m = a; a = q; q = m; } if (a > t0) t0 = a; if (q < t1) t1 = q; if (t0 > t1) return false; }
    if (k.rail && !G.bkBlade()) { const m = (t0 + t1) / 2, X = rx + dx * m, Y = ry + dy * m, Z = rz + dz * m, ly = B * X + E * Y + I * Z, lx = A * X + D * Y + H * Z; if (Math.abs(ly + 0.04) > 0.07 && Math.abs(ly - 0.36) > 0.07 && Math.abs(lx) < 0.9) return false; }      // 가로대 사이로 지나간다
    HT.t = t0; return true;
  }
  /* 누가 쏘았나: 봇의 탄은 총구 자리(botfight.js)에서 곧바로 나온다. 그 밖은 모두 나다 */
  function shooter(ox, oz) { if (!G.bkBlade()) for (const b of G.bots) if (b.alive && Math.abs(ox - b.x - Math.sin(b.yaw) * 0.8) < 0.03 && Math.abs(oz - b.z - Math.cos(b.yaw) * 0.8) < 0.03) return b; return P; }
  function slab(b, ox, oy, oz, dx, dy, dz, t1) {              // 광선이 t1 안에 상자에 들어가는가
    let t0 = 0, a, c; if (Math.abs(dx) < 1e-7) { if (ox < b.x0 || ox > b.x1) return false; } else { a = (b.x0 - ox) / dx; c = (b.x1 - ox) / dx; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); }
    if (Math.abs(dy) < 1e-7) { if (oy < b.y0 || oy > b.y1) return false; } else { a = (b.y0 - oy) / dy; c = (b.y1 - oy) / dy; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); }
    if (Math.abs(dz) < 1e-7) { if (oz < b.z0 || oz > b.z1) return false; } else { a = (b.z0 - oz) / dz; c = (b.z1 - oz) / dz; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); }
    return t0 <= t1;
  }
  G.propRay = function (ox, oy, oz, dx, dy, dz, tmax, tick, key) {
    const n = grid.ray(ox, oz, dx, dz, tmax + 0.4), melee = G.bkBlade(), who = shooter(ox, oz), pad = who === P ? 0.12 : 0.36, cnt = n + awake.length; let m = 0;
    for (let i = 0; i < cnt && m < 24; i++) {                  // 먼저 모으고 나서 때린다(때리는 동안 목록이 바뀐다)
      const p = i < n ? props[grid.L[i]] : awake[i - n]; if (!p || p.st === 3) continue; const solid = !!p.b && p.b.y1 > -90; if (solid && G.tracing) continue; if (p.tk === tick && Math.abs(p.dir - key) < 1e-6) continue; if (melee && p.mt === tick) continue;
      /* 막는 상자가 있는 것은 총알이 바로 그 상자에서 멎었는지를 본다(모양이 조금 달라도 헛맞지 않는다) */
      const b = p.b, ex = ox + dx * tmax, ey = oy + dy * tmax, ez = oz + dz * tmax;
      if (solid && ex > b.x0 - pad && ex < b.x1 + pad && ey > b.y0 - pad && ey < b.y1 + pad && ez > b.z0 - pad && ez < b.z1 + pad && slab(b, ox, oy, oz, dx, dy, dz, tmax + pad)) HT.t = tmax;
      else if (!rayProp(p, ox, oy, oz, dx, dy, dz, tmax + (solid ? 0.12 : 0)) || (!solid && HT.t >= tmax)) continue; HL[m] = p; HD[m] = HT.t; m++;
    }
    if (!m) return false;
    for (let i = 0; i < m; i++) { const p = HL[i], t = HD[i]; HL[i] = null; if (p.st === 3) continue; p.tk = tick; p.dir = key; p.mt = tick; struck(p, melee ? 45 : 34, ox + dx * t, oy + dy * t, oz + dz * t, dx, dy, dz, melee ? 1.2 : 1, who, !!p.b && p.b.y1 > -90); }
    return true;
  };
  /* 맞은 자리에 구멍을 남긴다(넷까지): 물건의 몸을 기준으로 적으므로 굴러가도 따라다닌다. 옆 숫자는 결(0 나무, 1 쇠, 2 그 밖)과 반지름 */
  function mark(p, x, y, z, big) {
    const k = p.K, m = k.mat; if (p.st === 3 || m === 'glass' || k.cloth) return; rot(p); const rx = x - p.x, ry = y - p.y, rz = z - p.z; let lx = A * rx + D * ry + H * rz, ly = B * rx + E * ry + I * rz, lz = C * rx + F * ry + J * rz;
    if (k.cyl && Math.abs(ly) < k.hy - 0.03) { const r = k.r + (k.r1 - k.r) * (ly / k.h + 0.5), l = r / (hyp(lx, lz) || 1); lx *= l; lz *= l; }
    if (!p.mk) p.mk = new Float32Array(16); const o = (p.mn++ & 3) * 4; p.mk[o] = lx; p.mk[o + 1] = ly; p.mk[o + 2] = lz; p.mk[o + 3] = (m === 'wood' ? 0 : m === 'metal' ? 1 : 2) + (big ? 0.028 : 0.015); if (p.slot >= 0) { BX.marks(p.slot, p.mk); pose(p); }
  }
  /* 남이 쏜 자리는 방향만 온다: 그쪽 겉면의 둘레 어딘가에 남긴다 */
  function markFrom(p, dx, dy, dz) { const l = hyp(dx, dy, dz); if (!(l > 0.3) || p.st === 3) return; const j = () => (Math.random() - 0.5) * p.K.rin, a = p.x + j(), b = p.y + j(), c = p.z + j(); dx /= l; dy /= l; dz /= l; if (rayProp(p, a - dx * 3, b - dy * 3, c - dz * 3, dx, dy, dz, 6)) mark(p, a + dx * (HT.t - 3), b + dy * (HT.t - 3), c + dz * (HT.t - 3), false); }
  function struck(p, dmg, x, y, z, dx, dy, dz, k, who, solid) {
    const kd = p.K; if (!solid && G.impact && BX.far(x, y, z) < 60) G.impact(x, y, z, kd.sf, -dx, -dy, -dz); BX.knock(p, 3.4); mark(p, x, y, z, k > 1); hurt(p, dmg, dx, dy, dz, 2.6, who, 0); if (p.st === 3 || kd.fix || (solid && kd.m > 20) || p.fly) return;
    const j = 7.5 * k * (kd.m > 8 ? 1 : 0.55 + kd.m * 0.05); hitAt(p, x - p.x, y - p.y, z - p.z, dx * j, dy * j * 0.6 + Math.min(1.6, kd.m * 0.5), dz * j); tellFly(p);
  }
  G.breakAt = function (x, y, z, r, dmg, dx, dy, dz) {
    if (!(r > 0) || !(dmg > 0)) return 0; let c = 0; dx = dx || 0; dy = dy || 0; dz = dz || 0;
    if (r > 0.6 && G.blastGlass && !G.blastGlass.busy) { for (const g of near3(x, y, z, r)) { hurt(g, dmg, g.x - x, 0.4, g.z - z, 3, P, 0); c++; } return c; }
    const n = grid.near(x - r - 1.2, x + r + 1.2, z - r - 1.2, z + r + 1.2), L = [];
    for (let i = 0; i < n; i++) { const p = props[grid.L[i]]; if (p && p.st !== 3 && p.b && p.b.y1 > -90 && x > p.b.x0 - r && x < p.b.x1 + r && z > p.b.z0 - r && z < p.b.z1 + r && y > p.b.y0 - r && y < p.b.y1 + r) L.push(p); }
    for (const p of L) { c++; if (!dx && !dz) { const l = hyp(p.x - x, p.z - z) || 1; struck(p, dmg, x, y, z, (p.x - x) / l, 0, (p.z - z) / l, 1, P, true); } else struck(p, dmg, x, y, z, dx, dy, dz, 1, P, true); }
    return c;
  };
  const near3 = (x, y, z, r) => { const L = [], n = grid.near(x - r, x + r, z - r, z + r); for (let i = 0; i < n + awake.length; i++) { const p = i < n ? props[grid.L[i]] : awake[i - n]; if (p && p.st !== 3 && hyp(p.x - x, p.y - y, p.z - z) < r + p.K.rin) L.push(p); } return L; };
  /* 폭발: 어느 화면에서나 같은 셈을 한다. 벽 뒤에 있으면 덜 다친다 */
  G.blastProps = function (x, y, z, r) {
    const R = r * 1.45, L = near3(x, y + 0.2, z, R); let who = null; for (const g of G.nadeList) if (Math.abs(g.x - x) < 0.02 && Math.abs(g.z - z) < 0.02 && g.owner) { who = g.owner; break; } const host = bk.host();
    for (const p of L) {
      const dx = p.x - x, dy = p.y - y, dz = p.z - z, d = hyp(dx, dy, dz) || 0.1, k = Math.max(0, 1 - d / R), s = Math.max(0.05, d - p.K.R - 0.12) / d, open = d < 1.4 || G.los(x, y + 0.45, z, x + dx * s, y + 0.45 + (dy - 0.25) * s, z + dz * s), q = open ? 1 : 0.22; if (p.st === 3) continue;
      if (who) p.by = who; hurt(p, (210 * k * q + 12 * q) * (p.K.mat === 'plas' || p.K === K.bucket ? 0.25 : 1), dx / d, 0.6, dz / d, 3 + 7 * k, who, 2); if (p.st === 3 || p.K.fix) continue;
      const v = (9.5 * k + 1.2) * q * cl(Math.pow(14 / p.K.m, 0.45), 0.35, 1.6); if (v < 0.5) continue; launch(p, (dx / d) * v, v * 0.55 + 0.8, (dz / d) * v, (G1(p.id, 80) - 0.5) * 14, (G1(p.id, 81) - 0.5) * 10, (G1(p.id, 82) - 0.5) * 14, host);
    }
  };

  /* ── 물리 ── */
  const carBox = new Map();
  function probe(p) {                                         // 밑에 있는 바닥: 땅의 기울기, 다리·마루, 가장 높은 상자 윗면
    const x = p.x, z = p.z, h = G.heightAt(x, z), d = G.floorAt(x, z); if (!p.near) p.near = []; p.ppx = x; p.ppz = z; p.pnh = h; p.wet = h < -0.06 && d < 0.1;
    if (d > h + 0.04 && p.y > d - 0.3) { p.pnh = d; p.pnx = p.pnz = 0; p.pny = 1; p.wet = false; } else { const e = 0.35, a = (h - G.heightAt(x + e, z)) / e, b = (h - G.heightAt(x, z + e)) / e, l = 1 / hyp(a, 1, b); p.pnx = a * l; p.pny = l; p.pnz = b * l; }
    const r = p.K.R + 0.35, N = p.near; G.nearBoxes(x - r, x + r, z - r, z + r, N); if (carBox.size) for (let i = N.length - 1; i >= 0; i--) { const v = carBox.get(N[i]); if (v && Math.abs(v.speed) > 0.8) { N[i] = N[N.length - 1]; N.length--; } }      // 달리는 차에는 이미 치였다
    for (const b of p.near) if (b.y1 > p.pnh && b.y1 < p.y + 0.02 && b.y1 > -90 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) { p.pnh = b.y1; p.pnx = p.pnz = 0; p.pny = 1; p.wet = false; }
  }
  const cp = new Float64Array(24 * 8); let cn = 0;
  const touch = (rx, ry, rz, nx, ny, nz, d) => { if (cn > 23) return; const o = cn++ * 8; cp[o] = rx; cp[o + 1] = ry; cp[o + 2] = rz; cp[o + 3] = nx; cp[o + 4] = ny; cp[o + 5] = nz; cp[o + 6] = d; cp[o + 7] = 0; };
  const SP = new Float64Array(8 * 3);
  function step(p, h) {
    const k = p.K, im = k.im; p.vy -= GRAV * h; const dv = 1 - 0.12 * h; p.vx *= dv; p.vz *= dv; const dw = 1 - 0.5 * h; p.wx *= dw; p.wy *= dw; p.wz *= dw;
    if (p.fly && G.now > p.fly) { rot(p); const f = 34 * h, w = Math.sin(G.now * 9 + p.id) * 3.5 * h; p.vx += B * f + w; p.vy += E * f * 0.8 + 7 * h; p.vz += H * 0 + I * f + w; p.wx += w * 2; p.wz -= w * 2; }
    p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h;
    const wl = hyp(p.wx, p.wy, p.wz); if (wl > 1e-4) { const a = wl * h * 0.5, s = Math.sin(a) / wl, c = Math.cos(a), x = p.wx * s, y = p.wy * s, z = p.wz * s, X = p.qx, Y = p.qy, Z = p.qz, W = p.qw; let nx = c * X + x * W + y * Z - z * Y, ny = c * Y - x * Z + y * W + z * X, nz = c * Z + x * Y - y * X + z * W, nw = c * W - x * X - y * Y - z * Z; const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw); p.qx = nx * l; p.qy = ny * l; p.qz = nz * l; p.qw = nw * l; }
    rot(p); cn = 0; const hx = k.hx, hy = k.hy, hz = k.hz;
    /* 받침점 여덟: 상자는 귀퉁이, 둥근 것은 위아래 테의 네 점 */
    for (let i = 0; i < 8; i++) { let a, c; const b = i & 4 ? hy : -hy; if (k.cyl) { const r = b > 0 ? k.r1 : k.r; a = (i & 3) === 0 ? r : (i & 3) === 1 ? -r : 0; c = (i & 3) === 2 ? r : (i & 3) === 3 ? -r : 0; } else { a = i & 1 ? hx : -hx; c = i & 2 ? hz : -hz; } SP[i * 3] = A * a + B * b + C * c; SP[i * 3 + 1] = D * a + E * b + F * c; SP[i * 3 + 2] = H * a + I * b + J * c; }
    /* 바닥 */
    const nx = p.pnx, ny = p.pny, nz = p.pnz, gh = (x, z) => p.pnh - (nx * (x - p.ppx) + nz * (z - p.ppz)) / ny;
    const upr = k.cyl ? B * nx + E * ny + I * nz : 0;
    if (k.cyl && Math.abs(upr) < 0.94) for (const s of [-1, 1]) { const r = s > 0 ? k.r1 : k.r, ax = -(nx - upr * B), ay = -(ny - upr * E), az = -(nz - upr * I), l = r / hyp(ax, ay, az), x = B * hy * s + ax * l, y = E * hy * s + ay * l, z = I * hy * s + az * l, d = (gh(p.x + x, p.z + z) - p.y - y) * ny; if (d > 0) touch(x, y, z, nx, ny, nz, d); }
    else for (let i = 0; i < 8; i++) { const x = SP[i * 3], y = SP[i * 3 + 1], z = SP[i * 3 + 2], d = (gh(p.x + x, p.z + z) - p.y - y) * ny; if (d > 0) touch(x, y, z, nx, ny, nz, d); }
    /* 벽과 상자 */
    const L = p.near, R = k.R;
    for (let j = 0; j < L.length; j++) {
      const b = L[j]; if (b.y1 < p.y - R || b.y0 > p.y + R || b.x1 < p.x - R || b.x0 > p.x + R || b.z1 < p.z - R || b.z0 > p.z + R || b === p.b) continue; const topOk = p.y > b.y1 - 0.02;
      for (let i = 0; i < 8; i++) { const x = p.x + SP[i * 3], y = p.y + SP[i * 3 + 1], z = p.z + SP[i * 3 + 2]; if (x <= b.x0 || x >= b.x1 || z <= b.z0 || z >= b.z1 || y <= b.y0 || y >= b.y1) continue; const a = x - b.x0, c = b.x1 - x, e = z - b.z0, f = b.z1 - z, m = Math.min(a, c, e, f), t = b.y1 - y; if (topOk && t < Math.max(m, 0.12)) touch(SP[i * 3], SP[i * 3 + 1], SP[i * 3 + 2], 0, 1, 0, t); else if (p.y < b.y0 && y - b.y0 < m) touch(SP[i * 3], SP[i * 3 + 1], SP[i * 3 + 2], 0, -1, 0, y - b.y0); else touch(SP[i * 3], SP[i * 3 + 1], SP[i * 3 + 2], m === a ? -1 : m === c ? 1 : 0, 0, m === e ? -1 : m === f ? 1 : 0, m); }
      const qx = cl(p.x, b.x0, b.x1), qy = cl(p.y, b.y0, b.y1), qz = cl(p.z, b.z0, b.z1), ex = p.x - qx, ey = p.y - qy, ez = p.z - qz, d2 = ex * ex + ey * ey + ez * ez; if (d2 > 1e-8 && d2 < k.rin * k.rin) { const d = Math.sqrt(d2); touch(-ex, -ey, -ez, ex / d, ey / d, ez / d, k.rin - d); } else if (d2 <= 1e-8) { const a = p.x - b.x0, c = b.x1 - p.x, e = p.z - b.z0, f = b.z1 - p.z, t = b.y1 - p.y, m = Math.min(a, c, e, f, t); touch(0, 0, 0, m === a ? -1 : m === c ? 1 : 0, m === t ? 1 : 0, m === e ? -1 : m === f ? 1 : 0, m + k.rin); }
    }
    if (!cn) { p.still = 0; return; }
    /* 충격을 차례로 푼다: 튐과 문지름 */
    let hit = 0; const mu = k.mat === 'plas' ? 0.7 : 0.5, bounce = k.mat === 'plas' ? 0.42 : k.mat === 'metal' ? 0.3 : 0.22;
    for (let it = 0; it < 4; it++) for (let c = 0; c < cn; c++) {
      const o = c * 8, rx = cp[o], ry = cp[o + 1], rz = cp[o + 2], ax = cp[o + 3], ay = cp[o + 4], az = cp[o + 5]; let ux = p.vx + p.wy * rz - p.wz * ry, uy = p.vy + p.wz * rx - p.wx * rz, uz = p.vz + p.wx * ry - p.wy * rx; const vn = ux * ax + uy * ay + uz * az; if (it === 0 && -vn > hit) hit = -vn;
      let j = 0; if (vn < 0) { const e = it === 0 && vn < -0.9 ? bounce : 0; j = (-(1 + e) * vn) / eff(k, im, rx, ry, rz, ax, ay, az); cp[o + 7] += j; apply(p, k, im, rx, ry, rz, ax * j, ay * j, az * j); ux = p.vx + p.wy * rz - p.wz * ry; uy = p.vy + p.wz * rx - p.wx * rz; uz = p.vz + p.wx * ry - p.wy * rx; }
      const lim = mu * cp[o + 7]; if (lim <= 0) continue; const w = ux * ax + uy * ay + uz * az; let tx = ux - ax * w, ty = uy - ay * w, tz = uz - az * w; const tl = hyp(tx, ty, tz); if (tl < 1e-4) continue; tx /= tl; ty /= tl; tz /= tl; const jt = Math.min(tl / eff(k, im, rx, ry, rz, tx, ty, tz), lim); apply(p, k, im, rx, ry, rz, -tx * jt, -ty * jt, -tz * jt);
    }
    /* 파고든 만큼 밀어낸다: 축마다 가장 깊은 것만 */
    let mx = 0, my = 0, mz = 0; for (let c = 0; c < cn; c++) { const o = c * 8, d = Math.max(0, cp[o + 6] - 0.003) * 0.55, a = cp[o + 3] * d, b = cp[o + 4] * d, e = cp[o + 5] * d; if (Math.abs(a) > Math.abs(mx)) mx = a; if (Math.abs(b) > Math.abs(my)) my = b; if (Math.abs(e) > Math.abs(mz)) mz = e; } p.x += mx; p.y += my; p.z += mz;
    const q = 1 - 0.9 * h, s = 1 - 2.2 * h; p.vx *= q; p.vz *= q; p.wx *= s; p.wy *= s * (1 - 2 * h); p.wz *= s; if (p.age > 2.5) { const f = 1 - 2.5 * h; p.vx *= f; p.vz *= f; p.wx *= f; p.wz *= f; } if (hit > p.imp) p.imp = hit;
    const en = p.vx * p.vx + p.vy * p.vy + p.vz * p.vz, ew = p.wx * p.wx + p.wy * p.wy + p.wz * p.wz; if (en < 0.03 && ew < 0.12 + (p.age > 5 ? 0.6 : 0)) p.still += h; else p.still = Math.max(0, p.still - h * 2);
  }
  /* 역관성을 돌려 건 유효 질량 */
  function eff(k, im, rx, ry, rz, nx, ny, nz) { const tx = ry * nz - rz * ny, ty = rz * nx - rx * nz, tz = rx * ny - ry * nx, a = A * tx + D * ty + H * tz, b = B * tx + E * ty + I * tz, c = C * tx + F * ty + J * tz; return im + a * a * k.ix + b * b * k.iy + c * c * k.iz; }
  function apply(p, k, im, rx, ry, rz, jx, jy, jz) { p.vx += jx * im; p.vy += jy * im; p.vz += jz * im; const tx = ry * jz - rz * jy, ty = rz * jx - rx * jz, tz = rx * jy - ry * jx, a = (A * tx + D * ty + H * tz) * k.ix, b = (B * tx + E * ty + I * tz) * k.iy, c = (C * tx + F * ty + J * tz) * k.iz; p.wx += A * a + B * b + C * c; p.wy += D * a + E * b + F * c; p.wz += H * a + I * b + J * c; }
  function move(dt) {
    const n = Math.min(5, Math.max(1, Math.ceil(dt * 118))), h = Math.min(dt, 0.045) / n;
    for (let i = awake.length - 1; i >= 0; i--) {
      const p = awake[i]; if (!p) continue; p.age += dt; p.imp = 0; const v = hyp(p.vx, p.vy, p.vz);
      if (v > 7 && G.rayWorld) { const l = v * dt + p.K.rin, t = G.rayWorld(p.x, p.y, p.z, p.vx / v, p.vy / v, p.vz / v, l); if (t < l - 0.01 && !carBox.has(G.hitBox)) { const m = Math.max(0, t - p.K.rin) / (v * dt); if (m < 1) { const s = Math.max(0.12, m); p.vx *= s; p.vy *= s; p.vz *= s; if (v > p.imp) p.imp = v * 0.7; } } }
      probe(p); for (let s = 0; s < n; s++) { step(p, h); const a = p.x - p.ppx, b = p.z - p.ppz; if (a * a + b * b > 0.05) probe(p); }
      if (p.wet && p.y < 0.05) { const fl = p.K.m / (p.K.w * p.K.h * p.K.d * 1000) < 0.35 && p.K.mat !== 'clay'; p.vy += (fl ? 16 : 6) * dt; const q = Math.exp(-2.4 * dt); p.vx *= q; p.vy *= q; p.vz *= q; p.wx *= q; p.wy *= q; p.wz *= q; if (p.age > 8) { p.still = 1; } }
      if (p.y < G.heightAt(p.x, p.z) - 1.5 || !(p.y === p.y)) { p.y = G.heightAt(p.x, p.z) + p.K.hy; p.vx = p.vy = p.vz = 0; if (!(p.x === p.x)) { p.x = p.X; p.y = p.Y; p.z = p.Z; p.qx = p.qz = 0; p.qy = p.QY; p.qw = p.QW; } }
      if (p.imp > 0.9 && G.now - p.sndT > 0.11) { p.sndT = G.now; BX.knock(p, p.imp); if (p.imp > 3.5 && G.now - p.noise > 1) { p.noise = G.now; G.bkNoise(p.x, p.z, 16, p.by || undefined); } if (p.imp > 3 && G.dust && BX.far(p.x, p.y, p.z) < 35) G.dust(p.x, p.pnh + 0.05, p.z, 0.5, 0.45, 0.37, 0.4, 0.7, 0.4); }
      if (p.fly && p.imp > 6 && G.now > p.fly) p.burn = Math.min(p.burn, G.now + 0.05);
      if (p.K.brk && p.imp > p.K.brk && (p.mine || !inNet())) { hurt(p, 999, p.vx * 0.2, 0.3, p.vz * 0.2, 1.8, null, 0); continue; }
      if (p.imp > 1.5 || v > 3) domino(p, v);
      if (p.still > 0.32 && !p.fly) sleep(i); else if (p.age > 14 && !p.fly) { settle(p); sleep(i); } else pose(p);
    }
  }
  /* 굴러간 것이 다른 것을 친다 */
  function domino(p, v) { if (v < 1.4) return; const r = p.K.R + 0.5, n = grid.near(p.x - r, p.x + r, p.z - r, p.z + r), L = []; for (let i = 0; i < n; i++) { const q = props[grid.L[i]]; if (q && q !== p && (q.st === 0 || q.st === 2) && !q.K.fix && q.K.m < p.K.m * 4 && Math.abs(q.y - p.y) < q.K.hy + p.K.rin && hyp(q.x - p.x, q.z - p.z) < q.K.hx + p.K.rin + 0.1 && G.now - q.kt > 0.4) L.push(q); } for (const q of L) { q.kt = G.now; const s = Math.min(1, p.K.m / q.K.m) * 0.7; launch(q, p.vx * s, 0.4, p.vz * s, p.wx * 0.4, (Math.random() - 0.5) * 3, p.wz * 0.4, p.mine); q.by = p.by; p.vx *= 0.75; p.vz *= 0.75; } }
  function pose(p) { if (p.slot < 0) return; const t = p.tint, k = p.burn > 0 && p.K === K.fuel ? 0.45 : 1; const c = p.K.sc; BX.pose(p.slot, p.x, p.y, p.z, p.qx, p.qy, p.qz, p.qw, c ? c[0] : 1, c ? c[1] : 1, c ? c[2] : 1, t[0] * k, t[1] * k, t[2] * k, p.sd + (p.K.mat === 'wood' && p.hp < p.HP * 0.7 ? (p.hp < p.HP * 0.4 ? 16 : 8) : 0)); }

  /* ── 차기와 차 ── */
  const feet = (o, x, y, z, dt, mine) => {
    const px = o._bx, pz = o._bz; o._bx = x; o._bz = z; if (px === undefined || !(dt > 0)) return; const vx = (x - px) / dt, vz = (z - pz) / dt, sp = hyp(vx, vz); if (sp < 0.5 || sp > 14) return;
    const c = grid.at(x, z), m = c ? c.length : 0; for (let i = 0; i < m + awake.length; i++) {
      const p = i < m ? props[c[i]] : awake[i - m];
      if (p && p.K.rail && p.st !== 3 && sp > 1.2) { rot(p); const a = x - p.x, b = z - p.z, lx = A * a + H * b, lz = C * a + J * b; if (Math.abs(lz) < 0.3 && Math.abs(lx) < 1.05 && Math.abs(p.y - 0.4 - y) < 0.75 && (C * vx + J * vz) * lz < 0) { hurt(p, 999, vx / sp, 0.25, vz / sp, 0.8 + sp * 0.35, o, 0); return; } }      // 삭은 울타리는 몸으로 밀고 지나간다
      if (!p || p.st === 3 || p.b || p.K.fix || G.now - p.kt < 0.22) continue; const dx = p.x - x, dz = p.z - z, d = hyp(dx, dz) || 0.01, r = 0.3 + Math.min(p.K.hx, 0.3); if (d > r || p.y - p.K.hy > y + 0.75 || p.y + p.K.hy < y - 0.1) continue; const to = (vx * dx + vz * dz) / d; if (to < 0.3) continue;
      p.kt = G.now; const s = cl(Math.pow(5 / p.K.m, 0.4), 0.35, 1.5), a = (to * 0.55 + sp * 0.45) * s + 0.3, soft = sp < 2, side = (dx * vz - dz * vx) / (d * sp); launch(p, (vx / sp) * a * 0.8 + (dx / d) * a * 0.5, soft ? 0.15 : 0.5 + sp * 0.2 * s, (vz / sp) * a * 0.8 + (dz / d) * a * 0.5, (vz / sp) * a * 1.6, side * 5, -(vx / sp) * a * 1.6, mine); p.by = o; if (mine) tellFly(p);
      if (!soft) { BX.knock(p, 2 + sp * 0.35); if (mine) G.bkNoise(p.x, p.z, 8 + sp * 1.6, o); } if (o === P && G.haptic && sp > 2.5) G.haptic('right', 0.18, 25); return;
    }
  };
  const CL = [];
  function cars(dt) {
    for (const v of G.vehicles) {
      const sp = hyp(v.speed || 0, v.lat || 0); if (v.dead || sp < 0.8) continue; const mine = v.driver ? v.driver === P || (bk.host() && G.others.indexOf(v.driver) < 0) : bk.host(); if (!mine) continue;
      const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), vx = sn * v.speed + cs * (v.lat || 0), vz = cs * v.speed - sn * (v.lat || 0), la = 0.05 + dt, cr = v.K.cr;
      const e = v.K.half + 1.6, n = grid.near(v.x - e, v.x + e, v.z - e, v.z + e); CL.length = 0; for (let i = 0; i < n; i++) CL.push(props[grid.L[i]]);
      for (const p of CL) {
        if (!p || p.st === 3 || p.st === 1 || G.now - p.kt < 0.15 || p.y + p.K.hy < v.y + 0.02 || p.y - p.K.hy > v.y + 1.3) continue; let near = 9, k = p.K; rot(p); const ex = Math.abs(A) * k.hx + Math.abs(C) * k.hz, ez = Math.abs(H) * k.hx + Math.abs(J) * k.hz;
        for (const at of v.K.circ) { const x = v.x + sn * at + vx * la, z = v.z + cs * at + vz * la, dx = Math.max(0, Math.abs(p.x - x) - ex), dz = Math.max(0, Math.abs(p.z - z) - ez), d = hyp(dx, dz); if (d < near) near = d; } if (near > cr + 0.1) continue;
        p.kt = G.now; const dx = p.x - v.x, dz = p.z - v.z, d = hyp(dx, dz) || 1, ux = vx / sp, uz = vz / sp, who = v.driver || null; p.by = who; if (ux * dx + uz * dz < -0.2) continue;
        const brk = k.fix || (k.mat === 'wood' && k.box && sp > 4.5) || (k.mat === 'clay' && sp > 2.5) || k.mat === 'glass'; v.speed *= 1 - Math.min(0.22, (k.m / (260 * (v.K.mass || 1))) * (brk ? 1.4 : 0.7));
        if (brk) { if (k.fix && sp < 2.2) continue; hurt(p, 999, ux, 0.35, uz, sp * 0.75, who, 0); } else { if (k === K.fuel || k === K.gas) { if (sp > 7) hurt(p, sp * 4, ux, 0.3, uz, 3, who, 0); } const s = cl(1.12 - k.m * 0.004, 0.6, 1.12), up = Math.min(4.2, 0.4 + sp * 0.16), c = (dx * uz - dz * ux) / d; launch(p, ux * sp * s + (dx / d) * sp * 0.22, up, uz * sp * s + (dz / d) * sp * 0.22, uz * sp * 0.8, c * sp * 0.6, -ux * sp * 0.8, true); tellFly(p); BX.knock(p, 2 + sp * 0.4); }
        if (v === P.vehicle) { if (G.shake && k.m > 5) G.shake(Math.min(0.3, 0.04 + sp * 0.012)); if (G.haptic) { G.haptic('left', 0.5, 50); G.haptic('right', 0.5, 50); } }
      }
    }
  }
  /* ── 서 있는 차의 경보 ── */
  const FL = { t: 0 };
  function alarm(v, quiet) { if (!v || !v.K || !(v.K.wx > 0.5) || v.driver || v.dead || (v.alarmAt && G.now - v.alarmAt < 26)) return; v.alarmAt = G.now; v.alarmT = 0; if (!quiet) bk.send(7, G.vehicles.indexOf(v)); }
  function alarms() {
    if (G.now - FL.t < 0.4) return; FL.t = G.now; for (const v of G.vehicles) {
      if (!v.alarmAt || G.now - v.alarmAt > 14 || v.dead || v.driver) { if (v.driver) v.alarmAt = 0; continue; } const d = BX.far(v.x, v.y, v.z), n = v.alarmT = (v.alarmT || 0) + 1; if (n % 4 === 1) { BX.snd('b.alarm', 0.5, 16, 170, v.x, v.z, d, 'alarm', 2); G.bkNoise(v.x, v.z, 60, v.hurtBy || undefined); }
      if (n % 2 && d < 130 && G.vfx) { const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw); for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = G.vfx.get(); if (!q) return; const l = v.K.half * 0.97 * a, w = v.K.wide * 0.8 * b; G.vfx.col(G.vfx.at(q, v.x + sn * l + cs * w, v.y + 0.75, v.z + cs * l - sn * w), 1, 0.55, 0.12); q.life = 0.32; q.s0 = 0.5; q.s1 = 0.42; q.add0 = q.add1 = 1; q.em0 = q.em1 = 2.2; q.a = 0.9; } }
    }
  }

  /* ── 불붙은 통과 새는 통 ── */
  let jt = 0;
  function active(dt) {
    jt += dt; const puff = jt > (Q ? 0.09 : 0.05); if (puff) jt = 0;
    for (let i = act.length - 1; i >= 0; i--) {
      const p = act[i]; if (p.st === 3) { act.splice(i, 1); continue; }
      if (!(p.burn > 0)) { if (p.st === 2 && p.b && p.b.y1 < -90) { if (G.now > p.t) { p.t = G.now + 0.3; if (clear(p)) { boxOn(p); act.splice(i, 1); } } } else act.splice(i, 1); continue; }
      const left = p.burn - G.now, late = inNet() && !p.own ? 1.6 : 0; if (left + late <= 0) { act.splice(i, 1); blow(p); continue; }
      if (p.fly && G.now > p.fly && p.st !== 1) { p.fix = 0; const s = p.id; wake(p); p.vy = 2.6; p.vx += (G1(s, 76) - 0.5) * 3; p.vz += (G1(s, 77) - 0.5) * 3; p.wx += (G1(s, 78) - 0.5) * 7; p.wz += (G1(s, 79) - 0.5) * 7; }
      if (!puff) continue; rot(p); const h = p.K.hy;
      if (p.K === K.fuel) { if (left > 0.6) { const s = Math.min(1, 0.45 + (1 - left / 5) * 0.8), a = Math.random() * PI2, r = 0.22; if (G.flameAt) G.flameAt(p.x + B * h + Math.cos(a) * r, p.y + E * h * 0.9, p.z + I * h + Math.sin(a) * r, 0.5 * s + Math.random() * 0.25, 0.45); if (Math.random() < 0.4) BX.jet(p.x + B * h, p.y + E * h + 0.4, p.z + I * h, 0, 0.35, 0, 2); if (P.alive && hyp(P.hx - p.x, P.y + 0.6 - p.y, P.hz - p.z) < 0.95 && Math.random() < 0.3) G.hurtPlayer(3, { name: '불붙은 기름통', x: p.x, z: p.z }, '불', 'limb'); } }
      else if (p.fly && G.now > p.fly) { const nq = Q ? 2 : 4, gt = (Q ? 0.09 : 0.05) / nq; for (let q = 0; q < nq; q++) BX.jet(p.x - B * h - p.vx * gt * q, p.y - E * h - p.vy * gt * q, p.z - I * h - p.vz * gt * q, -B, -E, -I, 3); if (G.flameAt) G.flameAt(p.x - B * h, p.y - E * h, p.z - I * h, 0.4, 0.2); }
      else BX.jet(p.x + B * h * 0.9, p.y + E * h * 0.9, p.z + I * h * 0.9, C * 0.8 + B * 0.4, 0.3, J * 0.8 + I * 0.4, 0);
    }
  }

  /* ── 받은 일 ── */
  const live = (i) => { const p = props[i]; return p && p.st !== 3 ? p : null; }, okPos = (x, y, z) => Math.abs(x) < 1100 && Math.abs(z) < 1100 && y > -20 && y < 260;
  bk.op(1, 6, (a, i, late, q) => { const p = live(a[i]); if (!p || late) return; hurt(p, cl(a[i + 1], 0, 999), a[i + 2] / 10, a[i + 3] / 10, a[i + 4] / 10, cl(a[i + 5] / 10, 0, 12), q || null, 1); if (a[i + 1] < 200) markFrom(p, a[i + 2] / 10, a[i + 3] / 10, a[i + 4] / 10); });
  bk.op(2, 1, (a, i, late) => { const p = live(a[i]); if (!p) return; if (late || p.K === K.fuel || p.K === K.gas) { p.hp = 0; remove(p); } else destroy(p, 0, 0.5, 0, 2.5); });
  bk.op(3, 10, (a, i, late) => { const p = live(a[i]); if (!p || p.K.fix || late) return; const x = a[i + 1] / 100, y = a[i + 2] / 100, z = a[i + 3] / 100; if (!okPos(x, y, z)) return; wake(p); if (hyp(p.x - x, p.y - y, p.z - z) > 0.25) { p.x = x; p.y = y; p.z = z; } p.vx = p.vy = p.vz = p.wx = p.wy = p.wz = 0; launch(p, a[i + 4] / 10, a[i + 5] / 10, a[i + 6] / 10, a[i + 7] / 10, a[i + 8] / 10, a[i + 9] / 10, false); p.mine = false; });
  bk.op(4, 8, (a, i, late) => {
    const p = live(a[i]); if (!p || p.K.fix) return; const x = a[i + 1] / 100, y = a[i + 2] / 100, z = a[i + 3] / 100, l = hyp(a[i + 4], a[i + 5], a[i + 6], a[i + 7]); if (!okPos(x, y, z) || !(l > 100)) return;
    if (p.st === 1) { const k = awake.indexOf(p); if (k >= 0) free(k); } else if (p.st !== 4) unreg(p); boxOff(p); p.goal = [x, y, z, a[i + 4] / l, a[i + 5] / l, a[i + 6] / l, a[i + 7] / l]; p.st = 4; p.t = late || hyp(p.x - x, p.z - z) > 12 ? 0 : 0.3; if (glide.indexOf(p) < 0) glide.push(p); });
  const glide = [];
  function gliding(dt) { for (let i = glide.length - 1; i >= 0; i--) { const p = glide[i], g = p.goal; if (p.st !== 4) { glide.splice(i, 1); continue; } const k = p.t > dt ? dt / p.t : 1, s = p.qx * g[3] + p.qy * g[4] + p.qz * g[5] + p.qw * g[6] < 0 ? -1 : 1; p.t -= dt; p.x += (g[0] - p.x) * k; p.y += (g[1] - p.y) * k; p.z += (g[2] - p.z) * k; p.qx += (g[3] * s - p.qx) * k; p.qy += (g[4] * s - p.qy) * k; p.qz += (g[5] * s - p.qz) * k; p.qw += (g[6] * s - p.qw) * k; const l = hyp(p.qx, p.qy, p.qz, p.qw) || 1; p.qx /= l; p.qy /= l; p.qz /= l; p.qw /= l; if (k >= 1) { glide.splice(i, 1); p.st = 2; reg(p); if (p.b) { if (clear(p)) boxOn(p); else { p.t = G.now + 0.4; act.push(p); } } } pose(p); if (p.slot < 0) dirty = true; } }
  bk.op(5, 1, (a, i, late, q) => { const p = live(a[i]); if (!p) return; const f = p.K === K.fuel; p.hp = 0; remove(p); if (f && !late) G.addFire(p.x, p.y + 0.2, p.z, q || null, true); });      // 터졌다(폭발은 던진 것의 알림으로 온다)
  bk.op(8, 1, (a, i, late) => { const p = live(a[i]); if (!p) return; const x = p.x, y = p.y, z = p.z, f = p.K === K.fuel; p.hp = 0; remove(p); if (!late) pop(x, y, z, f); });
  bk.op(7, 1, (a, i) => { const v = G.vehicles[a[i]]; if (v) alarm(v, true); });
  function state(a) { for (const p of list) if (!p.extra) { if (p.st === 3) a.push(2, p.id); else if (p.st === 2 || p.st === 1) a.push(4, p.id, Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.z * 100), Math.round(p.qx * 1000), Math.round(p.qy * 1000), Math.round(p.qz * 1000), Math.round(p.qw * 1000)); } return a; }
  if (G.netSnap) G.netSnap('bk', () => state(G.paneState([])), (a) => { if (Array.isArray(a)) bk.read(a, true); });
  else {                                                       // 옛 통신에서는 깨진 창 목록에 얹어 보낸다(100000부터 부서진 물건)
    const b0 = G.brokenPanes, a0 = G.applyBrokenPanes; G.brokenPanes = () => b0().concat(list.filter((p) => p.st === 3 && !p.extra).map((p) => 100000 + p.id));
    G.applyBrokenPanes = (l) => { if (!Array.isArray(l)) return; a0(l.filter((i) => i < 100000)); for (const i of l) { const p = i >= 100000 && live(i - 100000); if (p) { p.hp = 0; remove(p); } } };
  }

  /* 새 판: 모두 제자리로 */
  G.resetBreakables = function () {
    awake.length = 0; act.length = 0; glide.length = 0; BX.clear(); seed = 1 + Math.floor(Math.random() * 900); for (const v of G.vehicles || []) v.alarmAt = 0;
    for (const p of list) { if (p.st === 0 && p.hp === p.HP && !p.burn) continue; if (p.st === 2) unreg(p); const was = p.st; p.st = 0; p.x = p.X; p.y = p.Y; p.z = p.Z; p.qx = p.qz = 0; p.qy = p.QY; p.qw = p.QW; p.vx = p.vy = p.vz = p.wx = p.wy = p.wz = 0; p.hp = p.HP; p.burn = p.fly = 0; p.own = p.mine = false; p.by = null; p.kt = 0; p.slot = -1; p.mk = null; p.mn = 0; if (was) { if (p.b && p.b.y1 > -90) nav(p.b.x0, p.b.x1, p.b.z0, p.b.z1); reg(p); if (p.b) boxOn(p); } }
    dirty = true;
  };

  /* ── 매 프레임 ── */
  const eye = new THREE.Vector3(), VL = [], VD = new Float32Array(4096), ORD = []; let ex = 1e9, ez = 1e9;
  function view() {                                           // 둘레의 물건을 가까운 것부터 다시 담는다
    ex = eye.x; ez = eye.z; dirty = false; VL.length = 0; ORD.length = 0; const R1 = Q ? 40 : 70, R2 = Q ? 135 : 226; for (const p of list) { if (p.st === 3) { p.slot = -1; continue; } const dx = p.x - ex, dz = p.z - ez, d = Math.sqrt(dx * dx + dz * dz), r = p.K.far ? R2 : p.K.R < 0.36 ? R1 * 0.62 : R1; p.slot = -1; if (d < r) { p.vd = d; ORD.push(p); } }
    ORD.sort((a, b) => a.vd - b.vd); const n = Math.min(4096, ORD.length); for (let i = 0; i < n; i++) { VL.push(ORD[i]); VD[i] = ORD[i].vd; } BX.fill(VL, VD, n); for (let i = 0; i < n; i++) { const p = VL[i]; pose(p); if (p.slot >= 0) BX.marks(p.slot, p.mk); }
  }
  /* ── 봇이 통을 노린다 ── 상대가 기름통이나 가스통 곁에 있으면 가끔 사람 대신 통을 쏜다 */
  function hot(b, x, y, z) {
    const n = grid.near(x - 3.4, x + 3.4, z - 3.4, z + 3.4), ey = b.y + (b.crouch ? 1.1 : 1.45);
    for (let i = 0; i < n; i++) {
      const p = props[grid.L[i]]; if (!p || (p.K !== K.fuel && p.K !== K.gas) || p.st === 3 || p.burn > 0 || hyp(p.x - x, p.z - z) > 3.2 || Math.abs(p.y - y) > 2) continue;
      const dx = p.x - b.x, dy = p.y + 0.15 - ey, dz = p.z - b.z, l = hyp(dx, dy, dz); if (l < 8 || G.rayWorld(b.x, ey, b.z, dx / l, dy / l, dz / l, l) < l - p.K.R) continue;
      if (G.mate(b, P) && hyp(P.hx - p.x, P.hz - p.z) < 7) continue; let ok = true; for (const q of G.bots) if (q !== b && q.alive && G.mate(b, q) && hyp(q.x - p.x, q.z - p.z) < 7) { ok = false; break; } if (ok) return p;
    }
    return null;
  }
  function snipe(b, p) {
    b.yaw = Math.atan2(p.x - b.x, p.z - b.z); const sn = Math.sin(b.yaw), cs = Math.cos(b.yaw), ax = b.x + sn * 0.8, ay = b.y + (b.crouch ? 1.1 : 1.45), az = b.z + cs * 0.8, dx = p.x - ax, dy = p.y + 0.15 - ay, dz = p.z - az, l = hyp(dx, dy, dz), e = Math.max(0.1, l - p.K.r), x = ax + (dx / l) * e, y = ay + (dy / l) * e, z = az + (dz / l) * e, pd = BX.far(b.x, b.y, b.z), N = G.net;
    b.mags[b.weapon]--; b.shotT = G.now; if (pd < 420) { G.tracer(ax, ay, az, x, y, z, G.mate(b, P) ? 0x9fd0ff : 0xffc27a); G.audio.shot(b.weapon, b.quiet < 1 ? pd * 2.2 + 9 : pd, G.panTo(b.x, b.z)); G.botFlash(b.x + sn * 0.95, ay, b.z + cs * 0.95); G.kickAvatar(b.av); }
    G.BA.noise(b.x, b.z, 150 * b.quiet, b); if (N && N.isHost && N.live) N.send({ t: 'bshot', b: b.id, w: b.weapon, h: [N.r2(x), N.r2(y), N.r2(z)] });
    struck(p, G.WEAPONS[b.weapon].dmg, x, y, z, dx / l, dy / l, dz / l, 1, b, true);
  }
  G.on('init', function () {
    const BA = G.BA, fire0 = BA && BA.fire; if (!fire0) return;
    BA.fire = function (b, t, d) {
      if (d > 8 && d < 95 && G.now > (b.hotT || 0) && b.diff !== 0 && bk.host() && !(b.ai.rl > 0) && !(b.reactT > 0) && !(b.ai.swT > 0) && b.mags[b.weapon] > 0) {
        b.hotT = G.now + 1.1 + Math.random() * 1.4; if (Math.random() < 0.2 + 0.5 * (b.skill || 0.5)) { const p = hot(b, BA.tx(t), t.y, BA.tz(t)); if (p) { snipe(b, p); b.pauseT = 0.35; return; } }
      }
      return fire0.apply(this, arguments);
    };
  });

  /* ── VR의 손 ── 빈손이나 총으로 물건을 툭 치면 밀리고, 세게 휘두르면 부서진다 */
  function hands() {
    for (const s of ['R', 'L']) {
      const h = G.xrHand[s]; if (!h.on || G.now < (h.bkT || 0) || h.busy === 'panel' || h.busy === 'steer' || h.busy === 'climb') continue; const v = h.vel, sp = hyp(v.x, v.y, v.z); if (sp < 0.5 || sp > 14) continue; const q = h.pos, c = grid.at(q.x, q.z), m = c ? c.length : 0;
      for (let i = 0; i < m + awake.length; i++) {
        const p = i < m ? props[c[i]] : awake[i - m]; if (!p || p.st === 3) continue; const rx = q.x - p.x, ry = q.y - p.y, rz = q.z - p.z, k = p.K; if (rx * rx + ry * ry + rz * rz > (k.R + 0.1) * (k.R + 0.1)) continue; rot(p); if (Math.abs(A * rx + D * ry + H * rz) > k.hx + 0.07 || Math.abs(B * rx + E * ry + I * rz) > k.hy + 0.07 || Math.abs(C * rx + F * ry + J * rz) > k.hz + 0.07) continue; if (rx * v.x + ry * v.y + rz * v.z > 0) continue;
        const ux = v.x / sp, uy = v.y / sp, uz = v.z / sp, hard = sp > 2.4; h.bkT = G.now + (hard ? 0.32 : 0.16); G.haptic(G.opt.lefty ? (s === 'R' ? 'left' : 'right') : s === 'R' ? 'right' : 'left', hard ? 0.7 : 0.25, hard ? 55 : 25);
        if (hard) struck(p, Math.min(34, 6 + sp * 5), q.x, q.y, q.z, ux, uy, uz, 0.6, P, !!p.b && p.b.y1 > -90); else if (!k.fix && k.m < 12) { const a = sp * cl(3 / k.m, 0.35, 1); launch(p, ux * a, uy * a * 0.6 + 0.15, uz * a, uz * a * 2, 0, -ux * a * 2, true); p.by = P; tellFly(p); BX.knock(p, 1 + sp * 0.5); } break;
      }
    }
  }

  /* 처음 만났을 때 한 번 알려 준다(coach.js의 안내) */
  const nearK = (k, r) => { const n = grid.near(P.hx - r, P.hx + r, P.hz - r, P.hz + r); for (let i = 0; i < n; i++) { const p = props[grid.L[i]]; if (p && p.K === K[k] && p.st !== 3 && Math.abs(p.y - P.y) < 2 && hyp(p.x - P.hx, p.z - P.hz) < r) return true; } return false; };
  G.on('init', function () {
    const L = G.coachList; if (!L) return; const free = () => P.alive && !P.air && !P.vehicle && !P.down;
    L.push(['supply', 'crate', '초록 상자', '마름모 표시가 있는 초록 상자에는 물건이 하나 들어 있습니다. {melee}로 두 번 내리치거나 쏘아서 부수세요.', '마름모 표시가 있는 초록 상자를 부수면 물건이 나옵니다', () => free() && nearK('supply', 3.5)],
      ['fuel', 'nade', '붉은 기름통', '불꽃 표시가 있는 통은 맞으면 불이 붙고 몇 초 뒤 터집니다. 곁에서는 싸우지 마세요.', '불꽃 표시가 있는 통은 맞으면 불이 붙고 몇 초 뒤 터집니다', () => free() && nearK('fuel', 4)]);
  });

  G.on('init', function () {
    BX.init();
    for (const v of G.vehicles) if (v.box) carBox.set(v.box, v);
    const hv = G.hurtVehicle; if (hv) G.hurtVehicle = function (v, dmg, by, quiet) { const r = hv.apply(this, arguments); if (v && dmg > 2 && G.state === 'play') alarm(v, false); return r; };
    /* 부서지는 상자에는 총알 자국을 남기지 않는다(부서진 뒤 허공에 남는다) */
    const dc = G.decal; if (dc) G.decal = function (x, y, z) { const c = grid.at(x, z); if (c) for (let i = 0; i < c.length; i++) { const p = props[c[i]], b = p && p.b; if (b && x > b.x0 - 0.05 && x < b.x1 + 0.05 && z > b.z0 - 0.05 && z < b.z1 + 0.05 && y > b.y0 - 0.05 && y < b.y1 + 0.05) return; } return dc.apply(this, arguments); };
  });
  G.on('tick', G.propTick = function (dt) {
    if (!BX.mesh) return; G.camera.getWorldPosition(eye); dt = Math.min(dt, 0.05);
    if (G.state === 'play') {
      if (P.alive && !P.vehicle && !P.ride && !P.fall) feet(P, P.hx, P.y, P.hz, dt, true); else P._bx = undefined; const host = bk.host(); if (host) for (const b of G.bots) if (b.alive && !b.ride && !b.fall && !b.drop && !b.hide) feet(b, b.x, b.y, b.z, dt, true); else b._bx = undefined;
      cars(dt); alarms(); if (G.inVR && G.xrHand && P.alive && !P.vehicle) hands();
    }
    if (awake.length) move(dt); if (glide.length) gliding(dt); if (act.length) active(dt); BX.movePieces(dt);
    if (navQ.length) { const k = navQ.splice(0, 4); G.navTouch(k[0], k[1], k[2], k[3]); if (navQ.length > 240) for (let i = 0; i < 8; i++) { const q = navQ.splice(0, 4); if (q.length === 4) G.navTouch(q[0], q[1], q[2], q[3]); } }
    const dx = eye.x - ex, dz = eye.z - ez, far = P.vehicle || P.fall || P.glide ? 81 : 16; if (dirty || dx * dx + dz * dz > far) view();
    BX.flush();
  });
  G.propInfo = () => { const by = {}; for (const p of list) by[p.K.name] = (by[p.K.name] || 0) + 1; return { all: list.length, boxes: list.filter((p) => p.b).length, awake: awake.length, broken: list.filter((p) => p.st === 3).length, moved: list.filter((p) => p.st === 2).length, shown: BX.shown, tris: BX.tris, by: by, ms: G.propMs }; };
  /* 시험용: 받칠 것 없이 떠 있거나 땅에 묻힌 것 */
  G.propAudit = function () { const bad = []; for (const p of list) { if (p.st !== 0 && p.st !== 2) continue; if (!p.near) p.near = []; const st = p.st, k = p.near; probe(p); rot(p); const low = Math.abs(D) * p.K.hx * (p.K.cyl ? hyp(D, F) / (Math.abs(D) || 1) : 1) + Math.abs(E) * p.K.hy + (p.K.cyl ? 0 : Math.abs(F) * p.K.hz), gap = p.y - low - p.pnh; if ((gap > 0.12 || (gap < -0.35 && !p.K.fix)) && !p.wet) bad.push([p.id, p.K.name, st, +gap.toFixed(2), Math.round(p.x), Math.round(p.z), p.on === undefined ? '' : 'on']); p.near = k; } return bad; };
})();
