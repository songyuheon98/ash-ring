/* 잿빛 고리 · doors — 여닫는 문짝. 건물(G.blds)의 바깥문과 방문, 옛 집(G.houses)의 문 자리마다 문을 단다: 여닫이, 두 짝 여닫이(1.7 m 넘는 문), 감아올리는 셔터(아주 넓은 문).
   바깥문은 열다섯에 둘쯤 문짝이 없거나 열린 채 굳어 있고, 방문은 절반만 달려 있다(자리로 정해 늘 같다). 판을 시작하면 모두 닫혀 있으니, 열린 문은 누가 다녀갔다는 표시다.
   · 닫힌 문은 몸·시야·총알을 막는다(문짝마다 충돌 상자 하나). 열리면 그 상자를 땅속(-99)으로 치운다. 상자에는 door 표시가 있어 봇의 길 찾기는 문을 없는 셈 친다
   · 살짝 열린 문: 상자가 돌쩌귀 쪽으로 줄어 손잡이 쪽에 한 뼘 틈이 난다. 그 틈으로 내다보고 쏘고 던질 수 있지만 몸은 지나가지 못한다. 셔터는 올린 만큼 아래가 빈다
   · PC는 문을 보고 [사용](앉아서 누르면 조용히 살짝 연다), VR은 손잡이를 쥐고 밀거나 당긴다. 여는 사람의 반대쪽으로 열린다. 달려들면 박차고, 자물쇠를 쏘면 열리고, 많이 맞거나 폭발하면 넘어간다
   G.doors = [{ id, x, y, z, open, slit, broken, inner, … }] · G.doorNear(x, y, z, r) 가장 가까운 문 · G.setDoor(id, open, by, how) 여닫기(open은 참·거짓·'slit' 살짝, by 연 사람, how 'kick' 박참·'shot' 총·'blast' 폭발·'bot'·'slow' 조용히)
   G.breakDoor(id, side) 문을 넘어뜨린다 · G.on('door', (문, 연 사람, how) => …) · G.doorHint 화면 안내 한 줄 · G.doorHold 참이면 [사용]은 문의 것(desk.js가 벽을 오르지 않는다) */
(function () {
  'use strict';
  let P = null;                                               // player.js보다 먼저 읽히므로 시작할 때 넣는다
  const G = window.G, Q = !!G.isQuest, NS = (s) => s === 'n' || s === 's';
  const SWING = 1.5, T_OPEN = 0.35, T_KICK = 0.15, T_GATE = 0.95, T_SLOW = 0.95, T_FALL = 0.5, HALF = 0.03, GONE = -99, CELL = 16, OFF = 4000, REACH = 2.1, K_SLIT = 0.34, GAP = 0.82;
  const D = (G.doors = []), cells = new Map(), hot = [], HOW = ['', 'kick', 'shot', 'blast', 'bot', 'slow'];
  G.doorHint = ''; G.doorHold = false;
  const PAINT = [0x2f6f73, 0x335f86, 0x7c5b3e, 0x6e4a37, 0x4a5a4a, 0x8c826c, 0x3a4a5c, 0x74402f], STEEL = [0x5d696e, 0x46555c, 0x6b6c5a, 0x4d5d50, 0x77736a], WOOD = [0x775a3d, 0x6e573f, 0x80684d, 0x65513d], ROOM = [0x9c9482, 0x7f8a86, 0x6b7f8c, 0x8f7a5d, 0x8c6b48, 0x7d6448];
  const HP = [130, 110, 340, 95, 1e9];                       // 0 판문, 1 널문, 2 철문, 3 반유리문, 4 셔터

  /* ── 문 자리 모으기 ── */
  const key = (x, z) => Math.floor((z + OFF) / CELL) * 1000 + Math.floor((x + OFF) / CELL);
  function put(o, r) {
    const v = r(), pick = r(), tint = r(), gate = o.w > o.wide, L = [], none = o.inner ? 0.46 : 0.07, stuck = o.inner ? 0.54 : 0.145, d = { id: D.length, x: o.x, y: o.y, z: o.z, ax: o.ax, w: o.w, h: o.h, gate: gate, open: false, slit: false, broken: false, inner: !!o.inner, held: false, kt: 0, fixed: false, gone: false, side: 1, k: 0, T: T_OPEN, wob: 0, fall: 0, hp: 0, floor: o.f || 0 };
    const c = gate ? STEEL : o.sty === 2 ? STEEL : o.sty === 1 ? WOOD : o.inner ? ROOM : PAINT;
    d.sty = gate ? 4 : o.sty; d.col = G.hexRGB(c[(pick * c.length) | 0]).map((q) => q * (0.86 + tint * 0.24) * (o.inner && o.sty ? 1.3 : 1));
    d.rot = r(); const hinge = r() < 0.5 ? -1 : 1;
    if (v < none) d.gone = d.fixed = d.open = true;           // 문짝이 떨어져 나갔다
    else if (v < stuck) { d.fixed = d.open = true; d.side = d.rot < 0.5 ? -1 : 1; d.k0 = gate ? 0.74 + d.rot * 0.26 : 0.45 + d.rot * 0.55; }      // 열린 채 굳었다
    if (!d.gone) {
      if (gate) L.push({ u: 0, e: 1, w: o.w });
      else if (o.w > 1.7) L.push({ u: -o.w / 2, e: 1, w: o.w / 2 }, { u: o.w / 2, e: -1, w: o.w / 2 });
      else L.push({ u: (-hinge * o.w) / 2, e: hinge, w: o.w });
    }
    d.L = L;                                                  // 문짝: 돌쩌귀 자리 u(문 가운데에서 벽을 따라), 뻗는 쪽 e, 너비 w
    d.B = o.ax ? [o.x - o.w / 2, o.x + o.w / 2, o.y - 0.08, o.y + o.h + 0.03, o.z - HALF, o.z + HALF] : [o.x - HALF, o.x + HALF, o.y - 0.08, o.y + o.h + 0.03, o.z - o.w / 2, o.z + o.w / 2];
    if (!d.fixed) for (const l of L) {
      const metal = d.sty === 2 || gate;
      l.box = { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0, door: true, id: d.id, mat: metal ? 'sheet' : 'plank', sf: metal ? 'metal' : 'wood' };
      span(d, l, 1); l.box.y0 = d.B[2]; l.box.y1 = d.B[3]; G.boxes.push(l.box);
    }
    D.push(d);
    const k = key(d.x, d.z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(d);
  }
  /* 문짝 상자의 가로 범위: 돌쩌귀에서 너비의 f배까지(셔터는 늘 전부) */
  function span(d, l, f) {
    const b = l.box, a = d.gate ? -l.w / 2 : Math.min(l.u, l.u + l.e * l.w * f), c = d.gate ? l.w / 2 : Math.max(l.u, l.u + l.e * l.w * f);
    if (d.ax) { b.x0 = d.x + a; b.x1 = d.x + c; b.z0 = d.B[4]; b.z1 = d.B[5]; } else { b.x0 = d.B[0]; b.x1 = d.B[1]; b.z0 = d.z + a; b.z1 = d.z + c; }
  }
  const at = (v, i) => (Array.isArray(v) ? v[Math.min(i, v.length - 1)] : v) || '';
  function build() {
    const r = G.mulberry(90417);
    for (const b of G.blds || []) for (const q of b.doors || []) {
      const ns = NS(q.s), use = b.o ? at(b.o.use, q.f) : '', a = r(), y = b.y + q.f * b.h + 0.08, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, th = 0.13;
      const sty = q.out ? (a < 0.6 ? 3 : 0) : use === 'work' || use === 'store' || use === 'barracks' || use === 'boat' ? (a < 0.68 ? 2 : 1) : use === 'farm' || use === 'bare' ? (a < 0.75 ? 1 : 0) : use === 'shop' || use === 'office' || use === 'school' || use === 'clinic' ? (a < 0.62 ? 3 : a < 0.85 ? 0 : 2) : a < 0.55 ? 0 : a < 0.8 ? 1 : 3;
      put({ x: ns ? cx + q.c : q.s === 'w' ? b.x0 + th : b.x1 - th, z: ns ? (q.s === 'n' ? b.z0 + th : b.z1 - th) : cz + q.c, y: y, ax: ns, w: q.w, h: q.h - 0.09, wide: 2.6, sty: sty, f: q.f }, r);
    }
    for (const H of G.houses || []) {
      const ns = NS(H.door), a = r();
      put({ x: ns ? H.cx : H.cx + (H.door === 'w' ? -H.w / 2 : H.w / 2), z: ns ? H.cz + (H.door === 'n' ? -H.d / 2 : H.d / 2) : H.cz, y: H.y + 0.11, ax: ns, w: H.dw, h: H.dh - 0.12, wide: 2.99, sty: a < 0.5 ? 1 : a < 0.9 ? 0 : 3 }, r);
    }
    /* 방문(칸막이 벽의 문 자리). 바깥문의 번호와 생김새가 달라지지 않게 맨 뒤에 제 난수로 붙인다 */
    const r2 = G.mulberry(55021);
    for (const b of G.blds || []) for (const e of b.inner || []) {
      const a = r2(), w = e.q - e.p, m = (e.p + e.q) / 2, use = b.o ? at(b.o.use, e.f) : '', raw = use === 'work' || use === 'store' || use === 'farm' || use === 'bare' || use === 'barracks';
      if (w < 0.7 || w > 2.3 || !(e.y1 > 1.7)) continue;
      put({ x: e.ax ? m : e.u, z: e.ax ? e.u : m, y: b.y + e.f * b.h + 0.068, ax: !!e.ax, w: w - 0.01, h: e.y1 - 0.076, wide: 99, sty: raw ? (a < 0.75 ? 1 : 2) : a < 0.78 ? 0 : a < 0.9 ? 3 : 1, f: e.f, inner: true }, r2);
    }
  }
  /* 상자 칸을 잠그기 바로 전에 문 상자를 넣는다: 그래야 고정 상자와 같은 빠른 칸에 담긴다 */
  const lock0 = G.buildBoxGrid;
  G.buildBoxGrid = function () { build(); return lock0.apply(this, arguments); };

  /* (x,z)에서 r m 안의 칸에 있는 문을 out에 담고 몇인지 돌려준다. 담는 배열은 쓰는 곳마다 따로 두고 돌려쓴다 */
  function gather(x, z, r, out) {
    const c0 = Math.floor((x - r + OFF) / CELL), c1 = Math.floor((x + r + OFF) / CELL), r1 = Math.floor((z + r + OFF) / CELL);
    let n = 0;
    for (let j = Math.floor((z - r + OFF) / CELL); j <= r1; j++) for (let i = c0; i <= c1; i++) { const L = cells.get(j * 1000 + i); if (L) for (let k = 0; k < L.length; k++) out[n++] = L[k]; }
    return n;
  }
  const N1 = [], N2 = [], N3 = [], N4 = [], N5 = [], N6 = [], NH = [];
  G.doorNear = function (x, y, z, r) {
    let best = null, bd = r || 2;
    for (let i = 0, n = gather(x, z, bd + 2, N1); i < n; i++) {
      const d = N1[i]; if (d.gone) continue;
      const u = d.ax ? x - d.x : z - d.z, a = d.ax ? z - d.z : x - d.x, du = Math.max(0, Math.abs(u) - d.w / 2), dy = Math.max(0, d.y - y, y - d.y - d.h), e = Math.sqrt(du * du + a * a + dy * dy);
      if (e < bd) { bd = e; best = d; }
    }
    return best;
  };
  /* 문에서 본 자리: 벽을 따라 u, 벽에서 a(+는 축이 커지는 쪽) */
  const U = (d, x, z) => (d.ax ? x - d.x : z - d.z), A = (d, x, z) => (d.ax ? z - d.z : x - d.x);

  /* ── 여닫기 ── */
  /* 충돌 상자를 지금 자세에 맞춘다: 닫힘 = 전부, 살짝 = 돌쩌귀 쪽만, 열림 = 치운다. 셔터는 올라간 만큼 아래를 비운다 */
  const ease = (k) => k * k * (3 - 2 * k), inv = (e) => (e <= 0 ? 0 : e >= 1 ? 1 : 0.5 - Math.sin(Math.asin(1 - 2 * e) / 3)), LIFTK = 0.94;
  function fit(d) {
    const B = d.B, k = d.k, up = d.gate ? ease(k) * LIFTK * d.h : 0;
    const mode = d.broken ? 0 : d.gate ? (up < 1.72 ? 1 : 0) : d.open && !d.held ? 0 : k < 0.12 ? 1 : (d.slit || d.held) && k < 0.54 ? 2 : 0;
    for (const l of d.L) {
      const b = l.box; if (!b) continue;
      if (!mode) { b.y0 = b.y1 = GONE; continue; }
      b.y0 = up > 0.04 ? d.y + up : B[2]; b.y1 = B[3];
      if (l.md !== mode) span(d, l, mode === 2 ? GAP : 1);
      l.md = mode;
    }
  }
  const px = (t) => (t.isPlayer || t === P ? t.hx : t.x), pz = (t) => (t.isPlayer || t === P ? t.hz : t.z);
  const inWay = (d, t) => Math.abs(A(d, px(t), pz(t))) < 0.44 && Math.abs(U(d, px(t), pz(t))) < d.w / 2 + 0.12 && Math.abs(t.y - d.y) < 1.7;
  function busy(d) {                                          // 문턱에 누가 서 있으면 닫지 않는다
    if (P.alive && !P.vehicle && inWay(d, P)) return true;
    for (const b of G.bots) if (b.alive && !b.hide && inWay(d, b)) return true;
    for (const o of G.others) if (o.alive && inWay(d, o)) return true;
    return false;
  }
  const wake = (d) => { if (hot.indexOf(d) < 0) hot.push(d); };
  const code = (d) => (d.broken ? 2 : d.open ? 1 : d.slit ? 3 : 0);
  function tell(d, how) {
    G.emit('door', d, d.by, how);
    const N = G.net;
    if (N && N.inGame && N.inGame()) N.send({ t: 'door', i: d.id, o: code(d), s: d.side, h: Math.max(0, HOW.indexOf(how)) });
  }
  function noise(d, by, r) {                                  // 문소리를 들은 봇은 그쪽을 돌아본다
    if (!by || G.state === 'room' || (G.puppet && G.puppet())) return;
    for (const b of G.bots) if (b !== by && b.alive && !b.target && !G.mate(b, by) && Math.abs(b.y - d.y) < 5 && Math.hypot(b.x - d.x, b.z - d.z) < r) { b.alertBy = by; b.alertT = 2.5; }
  }
  G.setDoor = function (id, open, by, how, side, net) {
    const d = D[id], slit = open === 'slit', was = d && (d.open || d.slit);
    open = !!open && !slit;
    if (!d || d.fixed || d.broken || (d.open === open && d.slit === slit) || (!net && (!open && !slit || slit && d.open) && busy(d))) return false;
    if ((open || slit) && d.k < 0.03) d.side = side || (by ? (A(d, px(by), pz(by)) > 0 ? -1 : 1) : d.side);      // 여는 사람의 반대쪽으로 열린다
    d.open = open; d.slit = slit; d.kt = open ? 1 : slit ? K_SLIT : 0; d.used = G.now; d.wob = 0; d.by = by || null;
    const hard = how === 'kick' || how === 'blast', slow = how === 'slow';
    d.T = d.gate ? (slow ? T_GATE * 1.7 : T_GATE) : hard ? T_KICK : slow ? T_SLOW : T_OPEN;
    fit(d); wake(d);
    snd(d, d.gate ? 'gate' : hard ? 'kick' : how === 'shot' ? 'pop' : slow ? (open || slit ? 'slow' : 'latch') : open || slit ? (d.sty === 2 ? 'openS' : 'open') : d.sty === 2 ? 'shutS' : 'shut', slow && d.gate ? 0.4 : was && open ? 0.6 : 1);
    if (hard && !d.gate) { splinter(d, 5); if (by === P && G.shake) G.shake(0.22); }
    noise(d, by, how === 'kick' ? 22 : slow ? (d.gate ? 6 : 1.8) : d.gate ? 16 : 5);
    if (!net) tell(d, how); else G.emit('door', d, d.by, how);
    return true;
  };
  /* 문을 넘어뜨린다(폭발, 총에 많이 맞음, 차가 들이받음). 셔터는 넘어지지 않고 위로 말려 올라가 굳는다 */
  G.breakDoor = function (id, side, net, quiet) {
    const d = D[id];
    if (!d || d.fixed || d.broken) return false;
    d.side = side || d.side; d.broken = true; d.open = true; d.slit = false; d.kt = 1; d.used = G.now; d.fall = d.gate ? 1 : 0;
    fit(d);
    if (d.gate) d.T = 0.3;
    else for (const l of d.L) {                               // 넘어진 문짝이 놓일 바닥 높이
      const u = l.u + l.e * l.w / 2, a = d.side * d.h * 0.5, x = d.ax ? d.x + u : d.x + a, z = d.ax ? d.z + a : d.z + u;
      l.y = Math.max(-1.2, (G.standAt ? G.standAt(x, z, d.y + 0.1) : G.floorAt(x, z)) + 0.035 - d.y);
    }
    wake(d); if (!quiet) { splinter(d, 14); snd(d, 'break'); }
    if (!net) tell(d, '');
    return true;
  };
  function splinter(d, n) {
    if (Math.hypot(d.x - P.hx, d.z - P.hz) > 60) return;
    const m = d.sty === 2 || d.gate, y = d.y + 1.0;
    if (G.puff) for (let i = 0; i < 2; i++) G.puff(d.x + (d.ax ? (i - 0.5) * d.w * 0.5 : 0), y + i * 0.5, d.z + (d.ax ? 0 : (i - 0.5) * d.w * 0.5), m ? 0.9 : 0.62, m ? 0.75 : 0.45, m ? 0.45 : 0.26, n, 2.4);
    if (G.dust) G.dust(d.x, d.y + 0.4, d.z, 0.62, 0.57, 0.5, 0.9, 0.9, 0.3);
  }

  /* ── 소리 ── 재료는 doorsnd.js. 소리 창고가 없는 옛 소리판에서는 비슷한 소리로 때운다 */
  const VOL = { open: [0.34, 5, 42], openS: [0.36, 6, 48], shut: [0.42, 6, 50], shutS: [0.46, 7, 60], kick: [0.95, 15, 120], pop: [0.6, 9, 70], gate: [0.62, 11, 95], break: [1, 16, 130], hit: [0.4, 6, 45], slow: [0.13, 2.5, 16], latch: [0.12, 2.5, 14] }, spot = { x: 0, y: 0, z: 0 };
  function snd(d, name, q) {
    const A2 = G.audio, V = VOL[name], dist = Math.hypot(d.x - P.hx, d.y + 1 - P.hy, d.z - P.hz);
    if (!A2 || !A2.ctx || dist > V[2] || G.state === 'title') return;
    spot.x = d.x; spot.y = d.y + 1; spot.z = d.z;
    if (A2.play && G.foley && G.foley.has && G.foley.has('d.' + name)) A2.play('d.' + name, V[0] * (q || 1) * (d.inner && name !== 'kick' ? 0.8 : 1), V[1], V[2], Math.max(0.7, dist), spot, name === 'kick' || name === 'break' ? 6 : 4, 'dr', 5);
    else if (A2.clink) { const p = G.panTo(d.x, d.z); A2.clink(dist, p); if (A2.foot) A2.foot(name === 'gate' || d.sty === 2, dist, p); }
  }

  /* ── 자세(행렬) ── 문짝마다 행렬 하나. 셔터는 두께 배율에 말려 올라간 정도를, 여닫이는 문의 생김새를 실어 셰이더로 보낸다 */
  let leaf = null, gate = null;
  function pose(d) {
    const kk = d.broken && !d.gate ? 0 : ease(Math.min(1, d.k)), ex = d.ax ? 1 : 0, ez = d.ax ? 0 : 1, s = d.side;
    for (const l of d.L) {
      const M = l.m;
      if (d.gate) {
        const zs = 1 + kk * 0.94 * 0.5;
        M[0] = ex * l.w; M[1] = 0; M[2] = ez * l.w; M[4] = 0; M[5] = d.h; M[6] = 0; M[8] = -ez * zs; M[9] = 0; M[10] = ex * zs; M[12] = d.x; M[13] = d.y; M[14] = d.z;
        continue;
      }
      let ang = kk * SWING;
      if (d.wob > 0) ang -= 0.16 * d.wob * Math.abs(Math.sin((1 - d.wob) * 9));      // 박찬 문은 벽에 부딪혀 떨린다
      const f = d.broken ? d.fall * d.fall : 0, th = f * 1.571, cs = Math.cos(ang), sn = Math.sin(ang) * s, ct = Math.cos(th), st = Math.sin(th) * s;
      /* 뻗는 쪽 X, 위 Y, 두께 Z = X × Y (nx, nz: 벽에 수직) */
      const nx = d.ax ? 0 : 1, nz = d.ax ? 1 : 0, Xx = ex * l.e * cs + nx * sn, Xz = ez * l.e * cs + nz * sn, Yx = nx * st, Yy = ct, Yz = nz * st, zs = 1 + d.sty * 0.1;
      M[0] = Xx * l.w; M[1] = 0; M[2] = Xz * l.w; M[4] = Yx * d.h; M[5] = Yy * d.h; M[6] = Yz * d.h;
      M[8] = -Xz * Yy * zs; M[9] = (Xz * Yx - Xx * Yz) * zs; M[10] = Xx * Yy * zs;
      M[12] = d.x + ex * l.u + nx * s * f * 0.12; M[13] = d.y + (l.y || 0) * f * f; M[14] = d.z + ez * l.u + nz * s * f * 0.12;
    }
    dirty = true;
  }
  let dirty = true;
  function animate(dt) {
    for (let i = hot.length - 1; i >= 0; i--) {
      const d = hot[i];
      let done = false;
      if (d.broken && !d.gate) { d.fall = Math.min(1, d.fall + dt / T_FALL); done = d.fall >= 1; }
      else {
        const to = d.kt, was = d.k;
        if (!d.held) d.k = to > d.k ? Math.min(to, d.k + dt / d.T) : Math.max(to, d.k - dt / d.T);
        if (d.k === 1 && was < 1 && d.T === T_KICK && !d.gate) d.wob = 1;
        if (d.wob > 0) d.wob = Math.max(0, d.wob - dt * 2.2);
        fit(d);
        done = d.held || (d.k === to && !(d.wob > 0));
      }
      pose(d);
      if (done) { hot[i] = hot[hot.length - 1]; hot.pop(); }
    }
  }
  function reset() {
    hot.length = 0; G.doorHint = ''; G.doorHold = false;
    for (const d of D) {
      d.open = d.fixed; d.slit = d.broken = d.held = false; d.k = d.kt = d.fixed ? d.k0 || 1 : 0; d.wob = d.fall = 0; d.hp = HP[d.sty]; d.used = 0; d.pops = 0; d.by = null;
      if (!d.fixed) { d.side = 1; for (const l of d.L) { l.y = 0; l.hn = 0; if (l.hol) l.hol.fill(0); } fit(d); }
      if (leaf) pose(d);
    }
  }

  /* ── 그림 ── */
  function geoLeaf() {                                        // 너비·높이 1인 문짝 하나(두께는 미터)와 앞뒤 손잡이. h가 1이면 쇠붙이
    const p = [], n = [], h = [];
    const box = (x0, x1, y0, y1, z0, z1, m) => {
      const f = [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]]];
      for (const q of f) { if (m && q[4][1] < 0 && z1 - z0 > 0.02) continue; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(q[i][0], q[i][1], q[i][2]); n.push(q[4][0], q[4][1], q[4][2]); h.push(m); } }
    };
    const T = 0.023;
    box(0.004, 0.996, 0, 1, -T, T, 0);
    for (const k of [-1, 1]) {
      const z = (a, b) => (k > 0 ? [T + a, T + b] : [-T - b, -T - a]);
      box(0.915, 0.955, 0.42, 0.52, ...z(0, 0.007), 1);       // 받침판
      box(0.928, 0.944, 0.472, 0.481, ...z(0.007, 0.045), 1); // 목
      box(0.83, 0.946, 0.471, 0.482, ...z(0.038, 0.052), 1);  // 손잡이
    }
    return bake(p, n, h);
  }
  function geoGate() {                                        // 가로 살 24줄이 물결치는 셔터와 아래 막대. 위로 넘친 부분은 셰이더가 감는다
    const p = [], n = [], h = [], N = Q ? 14 : 24;
    const quad = (a, b, c, d, m, q) => { for (const i of [a, b, c, a, c, d]) { p.push(i[0], i[1], i[2]); n.push(q[0], q[1], q[2]); h.push(m); } };
    for (const k of [1, -1]) for (let i = 0; i < N; i++) {
      const y0 = i / N, y1 = (i + 0.72) / N, y2 = (i + 1) / N, z0 = k * 0.012, z1 = k * 0.026, X = k > 0 ? [-0.5, 0.5] : [0.5, -0.5];
      quad([X[0], y0, z1], [X[1], y0, z1], [X[1], y1, z1], [X[0], y1, z1], 0, [0, 0.12, k]);
      quad([X[0], y1, z1], [X[1], y1, z1], [X[1], y2, z0], [X[0], y2, z0], 0, [0, 0.9, k * 0.45]);
    }
    for (const k of [1, -1]) { const X = k > 0 ? [-0.5, 0.5] : [0.5, -0.5], z = k * 0.04; quad([X[0], 0, z], [X[1], 0, z], [X[1], 0.045, z], [X[0], 0.045, z], 1, [0, 0, k]); quad([X[0], 0.045, z], [X[1], 0.045, z], [X[1], 0.045, 0], [X[0], 0.045, 0], 1, [0, 1, 0]); const H = k > 0 ? [-0.03, 0.03] : [0.03, -0.03]; quad([H[0], 0.06, k * 0.05], [H[1], 0.06, k * 0.05], [H[1], 0.1, k * 0.05], [H[0], 0.1, k * 0.05], 1, [0, 0, k]); }
    quad([-0.5, 0, -0.04], [0.5, 0, -0.04], [0.5, 0, 0.04], [-0.5, 0, 0.04], 1, [0, -1, 0]);
    return bake(p, n, h);
  }
  function bake(p, n, h) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('dm', new THREE.Float32BufferAttribute(h, 1));
    return g;
  }
  const LIFT = 'float dz = (length(instanceMatrix[2].xyz) - 1.0) * 2.0; transformed.y = min(position.y + dz, 1.0);\n';
  const PAT = [
    'float dHash(vec2 p) { vec2 q = fract(p * vec2(0.4827, 0.92736)); return fract((q.x + 0.48) * (q.y + 1.21) * (q.x * 3.3 + q.y + 1.0) * 54.43); }',
    'float dNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dHash(i), dHash(i + vec2(1.0, 0.0)), f.x), mix(dHash(i + vec2(0.0, 1.0)), dHash(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'float dGroove(float d, float w, float a) { return 1.0 - smoothstep(w, w + a, abs(d)); }',
    /* 파인 판: 테두리의 위쪽은 그늘지고 아래쪽은 빛을 받는다 */
    'float dPanel(vec2 p, vec2 a, vec2 b, float fw) { vec2 c = (a + b) * 0.5, q = abs(p - c) - (b - a) * 0.5; float d = max(q.x, q.y), e = 0.024;',
    '  float s = q.y > q.x ? (p.y > c.y ? 0.55 : 1.3) : 0.8; float in1 = smoothstep(fw, -fw, d), in2 = smoothstep(fw, -fw, d + e); return mix(mix(1.0, s, in1), 0.93, in2); }'
  ].join('\n');
  /* 탄 구멍: 나무는 결을 따라 하얗게 뜯기고, 쇠는 칠이 벗겨진 테가 남고, 유리는 금이 간다 */
  const HOLE = [
    'varying vec4 vHa;\nvarying vec4 vHb;',
    'void dHole(vec2 p, vec2 S, float q, float st, float glass, float fw, inout vec3 c) { if (q < 0.5) return; vec2 o = vec2((floor(q) - 0.5) / 255.0, fract(q)) * S, e = p - o; float d = length(e); if (d > 0.14) return; float a = atan(e.y, e.x), n = dHash(floor(vec2(a * 2.6 + q * 7.0, q)));',
    '  if (glass > 0.5) { float ray = 1.0 - smoothstep(0.0, 0.0016 + fw, abs(fract(a * 1.6 + q * 5.0) - 0.5) * d * 1.2); c = mix(c, vec3(0.62, 0.68, 0.68), max(ray * 0.6 * step(d, 0.05 + 0.09 * n), 0.75 * smoothstep(0.022, 0.012, d))); }',
    '  else if (st > 1.5 && st < 2.5) c = mix(c, vec3(0.42, 0.41, 0.38), 0.85 * smoothstep(0.019, 0.013, d));',
    '  else { vec2 w = e * vec2(1.0, 0.42); c = mix(c, vec3(0.50, 0.37, 0.22) * (0.8 + 0.4 * n), 0.9 * smoothstep(0.022, 0.012, length(w) * (0.72 + 0.6 * n))); }',
    '  c = mix(c, vec3(0.008), smoothstep(0.0075 + fw, 0.0065, d)); }',
    'void dHoles(vec2 p, vec2 S, vec4 h, float st, float glass, float fw, inout vec3 c) { dHole(p, S, h.x, st, glass, fw, c); dHole(p, S, h.y, st, glass, fw, c); dHole(p, S, h.z, st, glass, fw, c); dHole(p, S, h.w, st, glass, fw, c); }'
  ].join('\n');
  const FRAG = [
    'if (vDm > 0.5) diffuseColor.rgb = vec3(0.30, 0.285, 0.25) * (0.8 + 0.4 * dNoise(vDp * 90.0));',
    'else {',
    '  vec2 p = vDp, S = vDs.xy; float st = floor(vDs.z + 0.5), fw = max(fwidth(p.x), fwidth(p.y)) + 0.0006, id = floor(vDs.w) * 0.119, k = 1.0, near = 1.0 - smoothstep(0.004, 0.02, fw), glass = 0.0;',
    '  float big = dNoise(p * 2.3 + id), g = mix(0.5, dNoise(vec2(p.x * 70.0, p.y * 3.0) + id), near);',
    '  if (vDf < 0.5) k = 0.72;',
    '  else if (st < 0.5) {',                                                       // 판문: 위아래 두 칸(넓으면 네 칸)
    '    vec2 q = p; float m = S.x; if (S.x > 0.78) { q.x = p.x > S.x * 0.5 ? S.x - p.x : p.x; m = S.x * 0.5 + 0.05; }',
    '    k = dPanel(q, vec2(0.12, 0.2), vec2(m - 0.1, S.y * 0.42), fw) * dPanel(q, vec2(0.12, S.y * 0.52), vec2(m - 0.1, S.y - 0.14), fw) * (0.86 + 0.28 * g);',
    '  } else if (st < 1.5) {',                                                     // 널문: 세로 널과 가로 띠, 비스듬한 버팀
    '    float n = max(3.0, floor(S.x / 0.16 + 0.53)), pw = S.x / n, i = floor(p.x / pw); k = (0.8 + 0.34 * dHash(vec2(i, id))) * (0.78 + 0.42 * g) * (1.0 - 0.6 * dGroove(p.x - (i + (fract(p.x / pw) > 0.5 ? 1.0 : 0.0)) * pw, 0.004, fw + 0.003));',
    '    float y0 = 0.3, y1 = S.y - 0.32, dg = (p.y - mix(y0, y1, p.x / S.x)) * S.x / length(vec2(S.x, y1 - y0)), b = min(min(abs(p.y - y0), abs(p.y - y1)) - 0.055, max(abs(dg) - 0.05, max(y0 - p.y, p.y - y1)));',
    '    k *= 1.0 - 0.5 * smoothstep(0.03, 0.0, b) * step(0.0, b); k = mix(k, (0.92 + 0.3 * mix(0.5, dNoise(vec2(p.x * 4.0, p.y * 60.0) + id), near)), smoothstep(fw, -fw, b));',
    '  } else if (st < 2.5) {',                                                     // 철문: 눌러 접은 테, 발판, 철망 넣은 작은 창, 녹
    '    k = dPanel(p, vec2(0.09, 0.34), vec2(S.x - 0.09, S.y - 0.09), fw) * (0.94 + 0.12 * big); if (p.y < 0.26) k *= 1.16 - 0.5 * dGroove(p.y - 0.26, 0.003, fw + 0.002);',
    '    float rs = smoothstep(0.62, 0.86, dNoise(p * vec2(9.0, 5.0) + id) * 0.55 + dNoise(p * 27.0 + id) * 0.25 + max(0.0, 0.5 - p.y) * 0.75); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.075, 0.032), rs * 0.8);',
    '    vec2 w = abs(p - vec2(S.x * 0.5, S.y * 0.74)) - vec2(0.13, 0.17); float wd = max(w.x, w.y); if (wd < 0.03) { k *= 0.7; if (wd < 0.0) { diffuseColor.rgb = vec3(0.045, 0.06, 0.068) * (1.0 + 0.8 * smoothstep(0.0, 0.3, p.x - S.x * 0.5 + p.y - S.y * 0.74 + 0.1)); k = 1.0 + 0.9 * near * max(dGroove(fract(p.x * 32.0) - 0.5, 0.05, 0.1), dGroove(fract(p.y * 32.0) - 0.5, 0.05, 0.1)); } }',
    '  } else {',                                                                   // 반유리문: 위쪽은 젖빛 유리 칸
    '    k = dPanel(p, vec2(0.11, 0.18), vec2(S.x - 0.11, S.y * 0.4), fw) * (0.88 + 0.24 * g); vec2 a = vec2(0.11, S.y * 0.47), b = vec2(S.x - 0.11, S.y - 0.12), c = (p - a) / (b - a);',
    '    if (c.x > 0.0 && c.x < 1.0 && c.y > 0.0 && c.y < 1.0) { vec2 m = abs(vec2(c.x - 0.5, fract(c.y * 3.0 - 0.5) - 0.5)) * (b - a) * vec2(1.0, 0.3333); if (c.y > 0.1667 && c.y < 0.8333 ? min(m.x, m.y) > 0.014 : m.x > 0.014) { diffuseColor.rgb = vec3(0.30, 0.36, 0.365) * (0.8 + 0.3 * c.y + 0.12 * big); k = 1.0; glass = 1.0; } }',
    '  }',
    '  if ((st < 0.5 || st > 2.5) && vDf > 0.5 && glass < 0.5) {',                       // 칠이 벗겨져 나뭇결이 드러난 자리: 문마다 정도가 다르고 아래쪽과 손잡이 둘레가 심하다
    '    float worn = 0.03 + 0.15 * dHash(vec2(id, 3.7)), e = min(p.x, S.x - p.x), q = dNoise(p * vec2(15.0, 5.0) + id) * 0.62 + dNoise(p * vec2(52.0, 21.0) + id) * 0.3, lim = 0.86 - worn - 0.13 * smoothstep(0.55, 0.0, p.y) - 0.08 * smoothstep(0.05, 0.0, e) - 0.12 * smoothstep(0.3, 0.05, distance(p, vec2(S.x - 0.08, S.y * 0.48)));',
    '    float m = smoothstep(lim, lim + 0.012 + fw * 6.0, q); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.185, 0.14, 0.095) * (0.65 + 0.6 * g), m); k *= 1.0 + 0.16 * near * (smoothstep(lim - 0.03, lim, q) - m);',
    '  }',
    '  diffuseColor.rgb *= k * (0.86 + 0.24 * big);',
    '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.125, 0.09), 0.5 * smoothstep(0.42, 0.0, p.y + 0.25 * dNoise(p * vec2(11.0, 3.0) + id)) + 0.1 * smoothstep(0.35, 0.0, distance(p, vec2(S.x - 0.08, S.y * 0.48))));',
    '  if (vHa.x + vHb.x > 0.5) { dHoles(p, S, vHa, st, glass, fw, diffuseColor.rgb); dHoles(p, S, vHb, st, glass, fw, diffuseColor.rgb); }',      // 밑동의 흙때와 손때
    '}'
  ].join('\n');
  const FRAGG = [
    'if (vDm > 0.5) diffuseColor.rgb *= 0.55;',
    'else { vec2 p = vDp; float id = floor(vDs.w) * 0.119, big = dNoise(p * 1.4 + id), rs = smoothstep(0.6, 0.85, dNoise(p * vec2(6.0, 1.1) + id) * 0.6 + dNoise(p * vec2(23.0, 9.0) + id) * 0.25 + max(0.0, 0.7 - p.y) * 0.35);',
    '  diffuseColor.rgb = mix(diffuseColor.rgb * (0.84 + 0.3 * big), vec3(0.17, 0.08, 0.036), rs * 0.75); }'
  ].join('\n');
  function material(isGate) {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff }), fn = function (sh) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float dm;\nvarying vec2 vDp;\nvarying vec4 vDs;\nvarying float vDm;\nvarying float vDf;' + (isGate ? '' : '\nattribute vec4 hol0;\nattribute vec4 hol1;\nvarying vec4 vHa;\nvarying vec4 vHb;'))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (isGate ? LIFT : 'vHa = hol0; vHb = hol1;\n') +
          'vec2 dS = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));\nvDp = vec2(' + (isGate ? 'position.x + 0.5' : 'position.x') + ', position.y) * dS; vDm = dm; vDf = abs(normal.z);\nvDs = vec4(dS, (length(instanceMatrix[2].xyz) - 1.0) * 10.0, floor(fract(dot(instanceColor, vec3(91.7, 147.3, 253.1))) * 512.0) + 0.5);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vDp;\nvarying vec4 vDs;\nvarying float vDm;\nvarying float vDf;\n' + PAT + (isGate ? '' : HOLE))
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (isGate ? FRAGG : FRAG));
    };
    fn.toString = () => 'doors ' + (isGate ? 'gate' : 'leaf');
    m.onBeforeCompile = fn; m.customProgramCacheKey = fn.toString;
    return G.cloudify ? G.cloudify(m) : m;
  }
  const HOLES = 8, M = { cells: [] };
  function make(L, g, isGate) {
    if (!L.length) return null;
    const cap = Math.min(L.length, 700), m = new THREE.InstancedMesh(g, material(isGate), cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !Q; m.count = 0; m.visible = false; m.matrixAutoUpdate = false;
    if (isGate && !Q) {
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
      dm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + LIFT); };
      m.customDepthMaterial = dm;
    }
    m.name = isGate ? 'doors-gate' : 'doors-leaf';
    let ha = null;
    if (!isGate) { ha = [0, 1].map((i) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('hol' + i, a); return a; }); for (const l of L) { l.hol = new Float32Array(HOLES); l.hn = 0; } }
    G.scene.add(m);
    return { m: m, cap: cap, n: 0, last: new Int32Array(cap).fill(-1), ha: ha };
  }
  function draw() {
    const A1 = [], A2 = [];
    for (const d of D) for (const l of d.L) { l.m = new Float32Array(16); l.m[15] = 1; l.i = d.gate ? A2.length : A1.length; (d.gate ? A2 : A1).push(l); }
    leaf = make(A1, geoLeaf(), false) || { n: 0, cap: 0 }; gate = make(A2, geoGate(), true);
    cells.forEach((L) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const d of L) { const r = d.w / 2 + d.h; x0 = Math.min(x0, d.x - r); x1 = Math.max(x1, d.x + r); y0 = Math.min(y0, d.y - 1); y1 = Math.max(y1, d.y + d.h + 0.3); z0 = Math.min(z0, d.z - r); z1 = Math.max(z1, d.z + r); } M.cells.push({ L: L, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 }); });
  }
  /* 무늬의 씨는 색에서 얻는다(문이 움직여도 그대로다). 그래서 두 짝은 색을 조금 달리해 서로 다른 얼룩을 갖는다 */
  /* 시야 안의 문짝만 앞쪽에 모아 그린다(문은 움직이므로 G.cullable의 고정된 사본을 쓸 수 없다). 지난 프레임과 같으면 아무것도 올리지 않는다 */
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), cp = new THREE.Vector3();
  const seen = (x, y, z, r) => { for (let i = 0; i < 6; i++) { const p = fr.planes[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return false; } return true; };
  function add(R, d) {
    for (let i = 0; i < d.L.length; i++) {
      const l = d.L[i], k = R.n;
      if (k >= R.cap) return;
      if (dirty || R.last[k] !== l.i) { R.last[k] = l.i; R.up = true; R.m.instanceMatrix.array.set(l.m, k * 16); const C = R.m.instanceColor.array, c = d.col; const q = i ? 0.965 : 1; C[k * 3] = c[0] * q; C[k * 3 + 1] = c[1] * q; C[k * 3 + 2] = c[2] * q; if (R.ha) for (let j = 0; j < 4; j++) { R.ha[0].array[k * 4 + j] = l.hol[j]; R.ha[1].array[k * 4 + j] = l.hol[j + 4]; } }
      R.n++;
    }
  }
  function close(R) {
    if (!R || !R.m) return;
    R.m.count = R.n; R.m.visible = R.n > 0;
    if (R.up) { const a = R.m.instanceMatrix, c = R.m.instanceColor; a.updateRange.count = R.n * 16; c.updateRange.count = R.n * 3; a.needsUpdate = c.needsUpdate = true; R.up = false; if (R.ha) for (const h of R.ha) { h.updateRange.count = R.n * 4; h.needsUpdate = true; } }
  }
  function cull() {
    if (!leaf || !G.camera) return;
    const cam = G.camera, far = Math.min(G.scene.fog ? G.scene.fog.far + 10 : 1e9, (Q ? 95 : 230) * (G.inVR ? 1 : 0.7265 / Math.tan((cam.fov * Math.PI) / 360)));
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); cam.getWorldPosition(cp);
    leaf.n = 0; if (gate) gate.n = 0;
    if (G.state !== 'title') for (let i = 0; i < M.cells.length; i++) {
      const c = M.cells[i], e = Math.hypot(c.x - cp.x, c.y - cp.y, c.z - cp.z) - c.r;
      if (e > far || (e > 12 && !seen(c.x, c.y, c.z, c.r))) continue;
      for (let k = 0; k < c.L.length; k++) {
        const d = c.L[k], r = d.w + 1.4, q = Math.hypot(d.x - cp.x, d.y - cp.y, d.z - cp.z);
        if (q < far && (q < 14 || seen(d.x, d.y + 1, d.z, r))) add(d.gate ? gate : leaf, d);      // 가까운 문은 등 뒤에 있어도 그림자를 드리운다
      }
    }
    close(leaf); close(gate); dirty = false;
  }

  /* ── 문짝에 닿는 광선 ── 닫힌 문이든 열린 문짝이든 지금 자세 그대로 잰다. 맞으면 거리, 아니면 Infinity */
  function rayLeaf(d, ox, oy, oz, dx, dy, dz, pad) {
    let best = Infinity;
    for (const l of d.L) {
      const m = l.m, w = l.w, ux = m[0] / w, uz = m[2] / w, X = ox - m[12], Z = oz - m[14], lo = d.gate ? ease(d.k) * 0.94 * d.h : 0;
      const t = G.rayAABB(X * ux + Z * uz, oy - d.y, -X * uz + Z * ux, dx * ux + dz * uz || 1e-9, dy || 1e-9, -dx * uz + dz * ux || 1e-9, (d.gate ? -w / 2 : 0) - pad, (d.gate ? Math.max(0, lo - 0.5) : 0), -0.06 - pad, (d.gate ? w / 2 : w) + pad, d.h, 0.06 + pad);
      if (t < best) best = t;
    }
    return best;
  }
  /* 두 점 사이를 문짝이 가리는가. 열린 문짝은 부딪힘 상자가 없어 G.rayWorld에 걸리지 않으므로, 지켜보는 자리를 고를 때 따로 묻는다(xrmenu.js) */
  G.doorHides = function (ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz); if (l < 0.1) return false;
    for (let i = 0, n = gather((ax + bx) / 2, (az + bz) / 2, l / 2 + 2, NH); i < n; i++) { const d = NH[i]; if (!d.gone && !d.broken && rayLeaf(d, ax, ay, az, dx / l, dy / l, dz / l, 0) < l - 0.3) return true; }
    return false;
  };
  const dir = new THREE.Vector3(), eye = new THREE.Vector3();
  let aimed = null, wait = 0, held = false, mine = false, offer = false, told = 0;
  function look() {                                           // PC: 보고 있는 문
    const cam = G.camera;
    cam.getWorldPosition(eye); cam.getWorldDirection(dir);
    let best = null, bt = REACH;
    for (let i = 0, n = gather(eye.x, eye.z, REACH + 2, N2); i < n; i++) { const d = N2[i]; if (d.fixed || d.broken || Math.abs(P.y - d.y) > 1.6) continue; const t = rayLeaf(d, eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, d.open ? 0.1 : 0.05) * (d.gate && d.k > 0.1 ? 0.68 : 1); if (t < bt) { bt = t; best = d; } }
    if (best && bt > 0.25) { const kb = G.hitBox, t = G.rayBoxes(eye.x, eye.y, eye.z, dir.x || 1e-9, dir.y || 1e-9, dir.z || 1e-9, bt); G.hitBox = kb; if (t < bt - 0.2 && !best.open && !best.slit) best = null; if (t < bt - 0.5) best = null; }      // 벽 너머의 문은 안 된다
    return best;
  }
  function usePC(dt) {
    const can = P.alive && !P.down && !P.vehicle && !P.swim && !G.invOpen && !(P.air && P.y - G.floorAt(P.hx, P.hz) > 4), rev = G.sq && G.sq.revTarget;
    if ((wait -= dt) <= 0) { wait = 0.05; aimed = can ? look() : null; }
    const E = !!(G.sq && G.sq.hold), press = E && !held, d = aimed, mineNow = !!d && !offer && !G.swapOffer && !rev;
    held = E; offer = !!G.swapOffer;                          // 총 바꾸기를 권하는 중이면 그 누름은 총의 것이다
    const low = P.crouch || P.prone || (P.stance && P.stance !== 'stand'), peek = low && d && !d.open && !d.slit;      // 앉아서 누르면 살짝, 한 번 더 누르면 활짝
    if (press && mineNow) { mine = true; wait = 0; if (G.setDoor(d.id, peek ? 'slit' : !d.open, P, low ? 'slow' : '')) told++; else if (d.open) G.feed('문턱에 누가 서 있다', 'info'); }
    if (!E) mine = false;
    G.doorHold = mine || mineNow;
    G.doorHint = mineNow ? '[' + (G.keyName ? G.keyName('use') : 'E') + '] ' + (d.gate ? (d.open ? '셔터 내리기' : peek ? '셔터 살짝 올리기' : '셔터 올리기') : d.open ? '문 닫기' : peek ? '살짝 열기' : d.slit ? '활짝 열기' : '문 열기' + (told < 3 ? ' · 달려들면 박찬다' : told < 6 ? ' · 앉아서 누르면 살짝' : '')) : '';
  }

  /* ── VR 손 ── 손잡이를 쥐면 문이 손을 따라 움직인다(밀든 당기든, 셔터는 들어 올린다). 짧게 쥐었다 놓으면 여닫고, 홱 밀거나 당기며 놓으면 그 기세로 끝까지 간다.
     쥐지 않아도 닫힌 문을 손으로 세게 밀치면 열리고, 살짝 열린 문은 가볍게 밀어도 열린다 */
  const hp = new THREE.Vector3(), hands = [{ x: 0, y: 0, z: 0, ok: false, grip: false, near: null }, { x: 0, y: 0, z: 0, ok: false, grip: false, near: null }];
  let toast = false;
  function handle(d, l, out, side) {                          // 손잡이의 자리(여닫이는 자유로운 끝, 셔터는 아래 막대). side를 주면 그쪽 면으로 나온다
    const m = l.m, u = d.gate ? 0 : 0.89, y = d.gate ? Math.min(d.h - 0.1, ease(d.k) * LIFTK * d.h + 0.08) : 0.477 * d.h, o = side ? (side * 0.045) / Math.hypot(m[8], m[10]) : 0;
    return out.set(m[12] + m[0] * u + m[8] * o, d.y + y, m[14] + m[2] * u + m[10] * o);
  }
  const hv = new THREE.Vector3();
  let atL = null, atD = 0;
  function atHandle(x, y, z, r) {
    let best = null, bd = r;
    for (let i = 0, n = gather(x, z, r + 3, N3); i < n; i++) {
      const d = N3[i];
      if (d.fixed || d.broken || Math.abs(y - d.y - 1) > 1.8) continue;
      for (const l of d.L) {
        handle(d, l, hv); const g = d.gate ? Math.max(0, Math.abs(d.ax ? x - hv.x : z - hv.z) - d.w * 0.4) : 0;
        const e = d.gate ? Math.hypot(g, (y - hv.y) * 0.6, d.ax ? z - hv.z : x - hv.x) : Math.hypot(x - hv.x, y - hv.y, z - hv.z);
        if (e < bd) { bd = e; best = d; atL = l; }
      }
    }
    atD = bd;
    return best;
  }
  G.doorHandle = (x, y, z, r) => atHandle(x, y, z, r || 0.24);
  /* 쥐고 움직이기: 손이 돌쩌귀를 도는 각이 곧 문의 각이다 */
  const PI2 = Math.PI * 2, grips = [{ d: null, l: null }, { d: null, l: null }];
  const polar = (d, l, x, z) => Math.atan2(A(d, x, z), (U(d, x, z) - l.u) * l.e);
  function holdOn(H, d, l, x, y, z) {
    H.d = d; H.l = l; H.t = 0; H.v = 0; H.go = 0; H.y0 = y; H.p0 = d.gate ? 0 : polar(d, l, x, z); H.s = H.s0 = d.gate ? ease(d.k) : d.side * ease(d.k) * SWING; H.turn = 0;
    d.held = true; d.by = P;
  }
  function holdMove(H, x, y, z, dt) {
    const d = H.d, l = H.l; H.t += dt;
    if (!d || d.broken || !d.held) return false;
    handle(d, l, hv);
    if (d.gate ? Math.abs(d.ax ? z - hv.z : x - hv.x) > 0.6 || Math.abs(y - hv.y) > 0.5 && d.k > 0 && d.k < 1 : Math.hypot(x - hv.x, z - hv.z) > 0.5) return false;      // 손이 미끄러졌다
    let s;
    if (d.gate) s = Math.max(0, Math.min(1, H.s0 + (y - H.y0) / (LIFTK * d.h)));
    else { let q = polar(d, l, x, z) - H.p0; q -= Math.round(q / PI2) * PI2; s = Math.max(-SWING, Math.min(SWING, H.s0 + q)); }
    if (H.t < 0.12 && Math.abs(s - H.s0) < 0.1) return true;  // 쥐는 순간의 흔들림
    H.go = Math.max(H.go, Math.abs(s - H.s0));
    if (dt > 0) H.v += ((s - H.s) / dt - H.v) * Math.min(1, dt * 14);
    const e = d.gate ? s : Math.abs(s) / SWING; let k = inv(e);
    if (k < 0.12 && d.k >= 0.12 && busy(d)) { k = 0.13; s = H.s; }      // 문틈에 사람이 끼어 있다
    H.s = s; if (!d.gate && e > 0.004) d.side = s < 0 ? -1 : 1;
    const st = k < 0.09 ? 0 : k < 0.52 ? 3 : 1, was = code(d);
    d.k = d.kt = k;
    if (st !== was) {
      const loud = Math.abs(H.v) > (d.gate ? 0.8 : 2.6);
      d.open = st === 1; d.slit = st === 3; d.used = G.now;
      if (was === 0) snd(d, d.gate ? 'gate' : loud ? (d.sty === 2 ? 'openS' : 'open') : 'slow', d.gate && !loud ? 0.4 : 1);
      else if (!st) snd(d, d.gate ? 'hit' : loud ? (d.sty === 2 ? 'shutS' : 'shut') : 'latch');
      noise(d, P, loud ? (d.gate ? 16 : 5) : 1.8); tell(d, loud ? '' : 'slow');
      H.turn = 1;
    }
    fit(d); pose(d);
    return true;
  }
  function holdOff(H) {
    const d = H.d; H.d = null;
    if (!d) return;
    d.held = false;
    if (!d.broken) {
      if (H.t < 0.45 && H.go < (d.gate ? 0.06 : 0.14)) G.setDoor(d.id, !d.open, P);
      else if (Math.abs(H.v) > (d.gate ? 1 : 2.4)) {          // 홱 밀거나 당기며 놓았다
        const out = d.gate ? H.v > 0 : H.v * H.s > 0;
        if (out) { if (!G.setDoor(d.id, true, P, Math.abs(H.v) > 7 && !d.gate ? 'kick' : '')) { d.kt = 1; d.T = T_OPEN; wake(d); } } else G.setDoor(d.id, false, P);
      } else if (d.k < 0.09) { d.kt = 0; d.T = T_OPEN; wake(d); }
      else if (d.gate && d.k > 0.6 && d.k < 0.8) { d.kt = 0.8; d.T = T_GATE; wake(d); }      // 반 넘게 올린 셔터는 지나갈 만큼 마저 올라간다
      fit(d);
    }
  }
  /* 손 꾸러미(xrhands.js)가 있으면 거기에 '문'을 넣는다: 장전·줍기와 다투지 않고 가까운 것이 잡힌다. 총을 든 손은 예전처럼 눌러서 여닫는다 */
  const vrCan = () => G.state === 'play' && P.alive && !P.down && !P.vehicle && !P.swim;
  function vrGrabs(X) {
    const no = (h) => (h.role === 'L' ? 0 : 1);
    X.grabs.push({
      id: 'leaf', busy: 'leaf', roles: 'LR',
      score: (h) => (vrCan() && atHandle(h.wp.x, h.wp.y, h.wp.z, 0.2) ? (atD / 0.2) * 0.5 : -1),
      start: function (h) { const d = atHandle(h.wp.x, h.wp.y, h.wp.z, 0.2); if (!d || d.held) return false; holdOn(grips[no(h)], d, atL, h.wp.x, h.wp.y, h.wp.z); X.haptic(h, 0.6, 40); },
      tick: function (h, dt) { const H = grips[no(h)]; if (!vrCan() || !holdMove(H, h.wp.x, h.wp.y, h.wp.z, dt)) return false; if (H.turn) { H.turn = 0; X.haptic(h, 0.5, 35); } else if (Math.abs(H.v) > 0.5 && (H.buzz = (H.buzz || 0) + dt) > 0.07) { H.buzz = 0; X.haptic(h, 0.1, 10); } return true; },
      end: function (h) { holdOff(grips[no(h)]); X.haptic(h, 0.25, 20); }
    });
    const gp = new THREE.Vector3();
    if (X.lates) X.lates.push(function (dt, first) {          // 쥔 손은 손잡이에 붙어 있다
      if (!first) return;
      for (let i = 0; i < 2; i++) {
        const h = i ? X.R : X.L, H = grips[i];
        if (!H.d || !h.hold || h.hold.id !== 'leaf' || !h.np) continue;
        const m = H.l.m; handle(H.d, H.l, gp, (h.wp.x - m[12]) * m[8] + (h.wp.z - m[14]) * m[10] > 0 ? 1 : -1);
        if (H.d.gate) { if (H.d.ax) gp.x = h.wp.x; else gp.z = h.wp.z; }
        X.root.worldToLocal(gp); h.np.add(gp.sub(h.palm)); h.nsrc = 'leaf'; if (G.glove && G.glove.POSES && G.glove.POSES.hook) h.pose = G.glove.POSES.hook;
      }
    });
  }
  function useVR(dt) {
    const s = G.renderer.xr.getSession(), can = P.alive && !P.down && !P.vehicle && !P.swim && !(G.xrGrab && (G.xrGrab.L.on || G.xrGrab.R.on));
    G.doorHint = ''; G.doorHold = false;
    if (!s) return;
    for (let i = 0; i < 2; i++) {
      const c = G.renderer.xr.getController(i), h = hands[i], side = c.userData.hand;
      let grip = false;
      for (const q of s.inputSources) if (q.handedness === side && q.gamepad && q.gamepad.buttons[1]) grip = q.gamepad.buttons[1].pressed;
      if (!side || !can) { h.ok = false; h.grip = grip; h.near = null; continue; }
      c.getWorldPosition(hp);
      const d = atHandle(hp.x, hp.y, hp.z, 0.24), role = side === (G.opt.lefty ? 'left' : 'right') ? 'right' : 'left';
      if (d && d !== h.near) { G.haptic(role, 0.25, 18); if (!toast && G.vrToast) { toast = true; G.vrToast(G.vrh && G.vrh.grabs ? '문 손잡이 · 쥐고 밀거나 당긴다' : '문 손잡이 · 그립을 쥐면 여닫는다', 'pick'); } }
      h.near = d;
      const X = G.vrh && G.vrh.grabs ? G.vrh : null, poll = !X || (role === 'right' && X.gunOut && !X.R.hold);      // 빈손은 vrGrabs가 맡는다
      if (poll && grip && !h.grip && d && !(G.nadeHeld && G.nadeHeld())) { if (G.setDoor(d.id, !d.open, P)) G.haptic(role, 0.6, 50); }
      else if (h.ok && dt > 0) {
        const vx = (hp.x - h.x) / dt, vz = (hp.z - h.z) / dt;
        const v0 = Math.abs(vx) + Math.abs(vz);
        if (v0 > 0.35 && v0 < 14 && !(X && X[role === 'left' ? 'L' : 'R'].hold)) for (let j = 0, n = gather(hp.x, hp.z, 2.5, N4); j < n; j++) {
          const e = N4[j];
          if (e.open || e.fixed || e.gate || e.held || hp.y < e.y || hp.y > e.y + e.h) continue;
          const a = A(e, hp.x, hp.z), v = e.ax ? vz : vx, body = A(e, P.hx, P.hz);
          if (Math.abs(U(e, hp.x, hp.z)) > e.w / 2 || Math.abs(a) > (e.slit ? 0.4 : 0.075) || Math.abs(v) < (e.slit ? 0.35 : h.near === e ? 2.2 : 1.1) || body * v > 0) continue;      // 몸에서 멀어지는 쪽으로 밀 때만. 손잡이를 잡으러 가는 손은 웬만큼 빨라도 밀친 것이 아니다
          if (G.setDoor(e.id, true, P, Math.abs(v) > 3 ? 'kick' : Math.abs(v) < 0.9 ? 'slow' : '', v > 0 ? 1 : -1)) G.haptic(role, 0.8, 60);
          break;
        }
      }
      h.x = hp.x; h.y = hp.y; h.z = hp.z; h.ok = true; h.grip = grip;
    }
  }

  /* ── 달려들어 박차기, 차로 들이받기 ── */
  function shove() {
    const v = P.vehicle;
    if (v) {
      if (Math.abs(v.speed) > 5) for (let i = 0, n = gather(v.x, v.z, 5, N5); i < n; i++) {
        const d = N5[i], a = A(d, v.x, v.z), c = d.ax ? Math.cos(v.yaw) : Math.sin(v.yaw), vn = c * v.speed, K = v.K || {};      // 앞(뒤)머리가 문에 닿기 바로 전에만: 문 앞을 나란히 지나갈 때는 넘어가지 않는다
        if (d.open || d.fixed || a * vn >= 0 || Math.abs(vn) < 4 || Math.abs(U(d, v.x, v.z)) > d.w / 2 + 0.7 || Math.abs(v.y - d.y) > 1.4) continue;
        if (Math.abs(a) < Math.abs(c) * (K.half || 1.9) + Math.sqrt(1 - c * c) * (K.wide || 0.9) + 0.45 + Math.abs(vn) * 0.05) { G.breakDoor(d.id, a > 0 ? -1 : 1); v.speed *= 0.86; }
      }
      return;
    }
    if (!P.alive || P.down || P.air || P.swim) return;
    const run = (P.sprint || P.slideT > 0) && P.speed >= 4.4;
    if (!run && P.speed < 0.5) return;
    for (let i = 0, n = gather(P.hx, P.hz, 2.4, N5); i < n; i++) {
      const d = N5[i];
      if (d.open || d.fixed || d.gate || d.held || Math.abs(P.y - d.y) > 0.6 || Math.abs(U(d, P.hx, P.hz)) > d.w / 2 - 0.05) continue;
      const a = A(d, P.hx, P.hz), vn = d.ax ? P.vz : P.vx;
      if (a * vn >= 0) continue;
      if (!run) {                                             // 살짝 열린 문은 걸어가 밀면 마저 열린다
        if (d.slit && Math.abs(vn) > 0.4 && Math.abs(a) < 0.62 && G.setDoor(d.id, true, P, P.crouch ? 'slow' : '')) return;
        continue;
      }
      if (Math.abs(vn) < 3 || Math.abs(a) > 0.36 + Math.abs(vn) * 0.075) continue;      // 부딪히기 바로 전에 연다: 몸이 문에 걸려 멈칫하지 않는다
      if (!G.setDoor(d.id, true, P, 'kick', a > 0 ? -1 : 1)) continue;
      const k = d.inner ? 0.85 : d.sty === 2 ? 0.5 : 0.72; P.vx *= k; P.vz *= k;
      if (G.haptic) { G.haptic('left', 0.9, 80); G.haptic('right', 0.9, 80); }
      return;
    }
  }

  /* ── 봇 ── 한 프레임에 여섯에 하나씩 본다. 가는 쪽 1.2 m 안에 닫힌 문이 있으면 열고, 지나간 뒤 가끔 닫는다 */
  let turn = 0;
  function bots() {
    const B = G.bots;
    turn = (turn + 1) % 6;
    for (let i = turn; i < B.length; i += 6) {
      const b = B[i];
      if (!b.alive || b.down || b.hide || b.drop || b.ride || b.vault) { b.dfx = undefined; continue; }
      const mx = b.x - (b.dfx === undefined ? b.x : b.dfx), mz = b.z - (b.dfz === undefined ? b.z : b.dfz), ml = Math.hypot(mx, mz);
      b.dfx = b.x; b.dfz = b.z;
      const c = b.doorOut;
      if (c) {                                                // 방금 지나온 문
        const q = Math.abs(A(c, b.x, b.z));
        if (c.broken || !c.open || G.now - b.doorT > 6 || q > 4) b.doorOut = null;
        else if (q > 1.3 && (A(c, b.x, b.z) > 0 ? 1 : -1) !== b.doorS) { b.doorOut = null; if (Math.random() < 0.24 && !b.target && !(G.sq && G.sq.on && G.mate(b, P)) && !(c.gate && Math.random() < 0.6)) G.setDoor(c.id, false, b, 'bot'); }
      }
      for (let j = 0, n = gather(b.x, b.z, 2.6, N5); j < n; j++) {
        const d = N5[j];
        if (d.open || d.fixed || d.held || Math.abs(b.y - d.y) > 1.3) continue;
        const a = A(d, b.x, b.z);
        if (Math.abs(a) > 1.2 || Math.abs(U(d, b.x, b.z)) > d.w / 2 + 0.3) continue;
        const v = d.ax ? mz : mx, to = ml > 0.05 ? (-v * (a > 0 ? 1 : -1)) / ml > 0.35 : b.speed > 0.4 && Math.abs(a) < 0.62;      // 문 쪽으로 걷거나, 걷는데 문에 막혀 있다
        if (!to) continue;
        if (d.slit ? G.now - d.used < 0.7 && d.by === b : !d.gate && !b.target && b.speed < 4.6 && Math.random() < 0.16) { if (!d.slit) G.setDoor(d.id, 'slit', b, 'slow'); break; }      // 가끔은 살짝 열고 안을 살핀 뒤 들어간다
        if (!G.setDoor(d.id, true, b, b.speed > 4.8 && !d.gate && Math.random() < 0.4 ? 'kick' : b.crouch ? 'slow' : 'bot')) continue;
        b.doorOut = d; b.doorT = G.now; b.doorS = a > 0 ? 1 : -1;
        break;
      }
    }
  }

  /* ── 총알과 폭발 ── 다른 파일을 고치지 않으려고 두루 불리는 함수를 감싼다: G.impact(탄이 박힌 자리), G.decal(탄흔: 움직이는 문에는 붙이지 않는다), G.blastGlass(폭발마다 불린다) */
  function doorAt(x, y, z) {
    for (let i = 0, n = gather(x, z, 2.6, N6); i < n; i++) {
      const d = N6[i];
      if (d.fixed || d.broken) continue;
      for (const l of d.L) { const b = l.box; if (y > b.y0 && y < b.y1 && x > b.x0 - 0.05 && x < b.x1 + 0.05 && z > b.z0 - 0.05 && z < b.z1 + 0.05) { hitL = l; return d; } }
    }
    return null;
  }
  let hitL = null;
  /* 문짝에 뚫린 탄 구멍: 문짝의 너비·높이로 잰 자리를 수 하나에 담아 여덟 개까지 돌려 적는다(문이 움직이면 같이 움직인다) */
  function hole(d, l, x, y, z) {
    if (d.gate || !l.hol) return;
    const u = ((U(d, x, z) - l.u) * l.e) / l.w, v = (y - d.y) / d.h;
    if (u < 0.01 || u > 0.99 || v < 0.01 || v > 0.985) return;
    l.hol[l.hn++ % HOLES] = 1 + Math.floor(u * 255) + v; dirty = true;
  }
  let shotT = -9;
  function struck(d, x, y, z) {                                // 산탄은 세 알까지만 알려 오므로 한 알에 나머지 몫을 얹는다
    const mineShot = G.now - shotT < 0.7 || P.trig, W = mineShot && G.wstat && P.weapons[P.cur] ? G.wstat(P.weapons[P.cur]) : null, melee = W && W.slot === 'melee', n = W ? Math.max(1, W.pellets || 1) : 1, dmg = W ? (W.dmg * n / Math.min(3, n)) * (melee ? 1.3 : 1) : 26, a = A(d, P.hx, P.hz);
    if (n === 1 && d.hitT === G.now) return;                  // 뚫고 나간 자리도 알려 온다: 같은 한 발이다
    d.hitT = G.now; if (!melee) hole(d, hitL, x, y, z);
    if (!mineShot && G.puppet && G.puppet()) return;          // 남의 총알은 쏜 쪽이 셈한다
    const side = a > 0 ? -1 : 1;
    if (!d.gate) {
      for (const l of d.L) { handle(d, l, hv); if (Math.hypot(x - hv.x, y - hv.y, z - hv.z) < 0.2 && (++d.pops >= (d.sty === 2 ? 3 : 1) || melee)) { G.setDoor(d.id, true, P, 'shot', side); return; } }      // 자물쇠를 맞혔다
      if ((d.hp -= dmg * (d.inner ? 1.4 : 1)) <= 0) G.breakDoor(d.id, side);
    } else if (melee) snd(d, 'hit');
  }
  const N7 = [];
  function blast(x, y, z, r) {
    const N = G.net, net = N && N.inGame && N.inGame(), f = (r || 4.5) / 4.5;
    if (f < 0.7) return;                                      // 섬광탄의 폭음으로는 문이 넘어지지 않는다
    for (let i = 0, n = gather(x, z, 7, N7); i < n; i++) {
      const d = N7[i];
      if (d.fixed || d.broken) continue;
      const e = Math.hypot(Math.max(0, Math.abs(U(d, x, z)) - d.w / 2), A(d, x, z), Math.max(0, d.y - y, y - d.y - d.h)) / f, s = A(d, x, z) > 0 ? -1 : 1, q = net && !N.isHost;      // 폭발은 모두가 저마다 그린다. 방장만 결과를 알려 어긋남을 맞춘다
      if (e < (d.gate ? 1.9 : d.sty === 2 ? 2.4 : 3.3)) G.breakDoor(d.id, s, q); else if (e < 5 && !d.open && !d.gate) G.setDoor(d.id, true, null, 'blast', s, q);
    }
  }

  G.on('init', function () {
    P = G.player; draw(); reset();
    const cull0 = G.cullInstances, imp0 = G.impact, dec0 = G.decal, bl0 = G.blastGlass, grab0 = G.grabbable, send0 = G.sendWorld, N = G.net;
    if (cull0) G.cullInstances = function () { cull0.apply(this, arguments); cull(); };
    if (imp0) G.impact = function (x, y, z) { const r = imp0.apply(this, arguments), d = G.state === 'play' ? doorAt(x, y, z) : null; if (d) struck(d, x, y, z); return r; };
    if (dec0) G.decal = function (x, y, z) { if (doorAt(x, y, z)) return undefined; return dec0.apply(this, arguments); };
    if (bl0) G.blastGlass = function (x, y, z, r) { blast(x, y, z, r); return bl0.apply(this, arguments); };
    if (grab0) G.grabbable = function (x, y, z) { return G.inVR && atHandle(x, y, z, 0.24) ? false : grab0.apply(this, arguments); };      // 손잡이를 쥐는 그립으로 벽을 타지 않는다
    if (G.vrh && G.vrh.grabs) vrGrabs(G.vrh);
    if (G.filter) G.filter('hint', (t) => (G.doorHint && !(G.nadeAiming && G.nadeAiming()) && !(G.wheelOpen) ? G.doorHint : t));
    if (!N) return;
    /* 늦게 들어온 사람에게는 판의 상태 바로 뒤에, 바뀐 문만 [번호 × 8 + 상태(1 열림, 2 넘어짐, 3 살짝) × 2 + 열린 쪽] 꼴로 보낸다 */
    if (send0) G.sendWorld = function (to) { send0.apply(this, arguments); const a = []; for (const d of D) if (!d.fixed && code(d)) a.push(d.id * 8 + code(d) * 2 + (d.side > 0 ? 1 : 0)); if (a.length) { const m = { t: 'doors', a: a }; if (to) m.to = to; N.send(m); } };
    if (G.netType) { G.netType('door', { i: 'i:0:20000', o: 'i:0:3', s: 'i:-1:1', h: 'i:0:9?' }); G.netType('doors', { a: 'a:9000' }, { host: true }); }
    const H = N.handlers, int = (v) => typeof v === 'number' && v % 1 === 0;
    H.door = function (m, p) {
      const d = int(m.i) ? D[m.i] : null, s = m.s < 0 ? -1 : 1, how = HOW[m.h] || '';
      if (!N.inMatch || !d || !(m.o === 0 || m.o === 1 || m.o === 2 || m.o === 3)) return;
      if (m.o === 2) G.breakDoor(d.id, s, true); else G.setDoor(d.id, m.o === 3 ? 'slit' : m.o === 1, p && p.x !== undefined && how !== 'bot' ? p : null, how, s, true);
    };
    H.doors = function (m) {
      if (!N.inMatch || !Array.isArray(m.a) || (m.id !== undefined && m.id !== N.host)) return;
      for (const v of m.a) {
        const d = int(v) ? D[v >> 3] : null, st = (v >> 1) & 3;
        if (!d || d.fixed) continue;
        d.open = st !== 3; d.slit = st === 3; d.side = v & 1 ? 1 : -1; d.k = d.kt = st === 3 ? K_SLIT : 1; fit(d);
        if (st === 2) { G.breakDoor(d.id, d.side, true, true); d.fall = 1; }
        pose(d);
      }
    };
  });
  G.on('fire', () => { shotT = G.now; });
  G.on('match', reset); G.on('title', reset);
  G.on('tick', function (dt, now, s) {
    if (hot.length) animate(dt);
    if (s === 'play') { if (G.inVR) useVR(dt); else usePC(dt); shove(); } else { G.doorHint = ''; G.doorHold = false; held = !!(G.sq && G.sq.hold); aimed = null; }
    if (G.simLive() && !(G.puppet && G.puppet())) bots();
  });
  G.doorStats = () => ({ doors: D.length, leaves: D.reduce((a, d) => a + d.L.length, 0), gates: D.filter((d) => d.gate).length, gone: D.filter((d) => d.gone).length, stuck: D.filter((d) => d.fixed && !d.gone).length, open: D.filter((d) => !d.fixed && d.open).length, slit: D.filter((d) => d.slit).length, broken: D.filter((d) => d.broken).length, inner: D.filter((d) => d.inner).length, innerLeaf: D.filter((d) => d.inner && !d.gone).length, drawn: (leaf ? leaf.n : 0) + (gate ? gate.n : 0), sty: [0, 1, 2, 3, 4].map((k) => D.filter((d) => d.sty === k).length), hash: D.reduce((a, d) => (Math.imul(a, 31) + Math.round(d.x * 100) + Math.round(d.z * 100) * 7 + d.sty + (d.fixed ? 5 : 0)) | 0, 7) });
})();
