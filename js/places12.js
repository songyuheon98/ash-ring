/* 잿빛 고리 · places12 — 섬 안쪽과 물가의 다섯 곳(1/3): 이 묶음이 같이 쓰는 연장(G.kit12)과 언덕 아파트.
   places12b.js 송신탑·유황 광산, places12c.js 물안개 별장·파도 여관이 뒤따른다. 좌표는 모두 장소 한가운데(P.x, P.y, P.z)에서 잰 값이다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, MET = T.plaster;      // MET 칠한 쇠: 강판 무늬(T.steel)는 골이 깊어 컨테이너·쓰레기통·철판 바닥에만 쓴다

  /* ── 간판 ── 글씨는 모두 그림 한 장에 모아 그리고, 메시도 하나로 합친다(그리기 한 번) */
  const signs = [];
  function buildSigns() {
    if (!signs.length) return;
    const W = 2048, H = 1024, k = G.isQuest ? 0.5 : 1, c = document.createElement('canvas'), g = c.getContext('2d'), rnd = G.mulberry(1212), pos = [], uv = [], nor = [], L = signs.slice();
    c.width = W * k; c.height = H * k; g.scale(k, k);
    for (const s of L) { s.ph = s.h * s.ppm; s.pw = s.w * s.ppm; }
    L.sort((a, b) => b.ph - a.ph);
    let x = 4, y = 4, row = 0;
    for (const s of L) {
      if (x + s.pw + 4 > W) { x = 4; y += row + 6; row = 0; }
      if (y + s.ph > H) break;
      row = Math.max(row, s.ph);
      if (s.bg !== null) { g.fillStyle = s.bg; g.fillRect(x - 2, y - 2, s.pw + 4, s.ph + 4); }
      if (s.edge) { g.strokeStyle = s.fg; g.lineWidth = Math.max(2, s.ph * 0.045); g.strokeRect(x + s.ph * 0.07, y + s.ph * 0.07, s.pw - s.ph * 0.14, s.ph - s.ph * 0.14); }
      const lines = s.text.split('\n'), n = lines.length; let px = (s.ph / n) * (n > 1 ? 0.72 : 0.7);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = s.fg;
      const font = (v) => { g.font = '900 ' + v.toFixed(0) + 'px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif'; };
      font(px); const wide = Math.max.apply(null, lines.map((q) => g.measureText(q).width)); if (wide > s.pw * 0.9) { px *= (s.pw * 0.9) / wide; font(px); }
      lines.forEach((q, i) => g.fillText(q, x + s.pw / 2, y + (s.ph * (i + 0.53)) / n));
      if (s.bg !== null) for (let i = 0; i < s.pw * s.ph * 0.0016; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(70,52,36,0.35)' : 'rgba(210,206,196,0.28)'; g.fillRect(x + rnd() * s.pw * 0.98, y + rnd() * s.ph * 0.96, 1 + rnd() * 5, 1 + rnd() * 3); }      // 녹과 재
      const R = { n: [-1, 0], s: [1, 0], e: [0, -1], w: [0, 1] }[s.side], N = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[s.side], a = s.w / 2;
      const V = (u, v, tu, tv) => { pos.push(s.x + R[0] * a * u + N[0] * 0.035, s.y + s.h * v, s.z + R[1] * a * u + N[1] * 0.035); nor.push(N[0], 0, N[1]); uv.push((x + s.pw * tu) / W, 1 - (y + s.ph * (1 - tv)) / H); };
      V(-1, 0, 0, 0); V(1, 0, 1, 0); V(1, 1, 1, 1); V(-1, 0, 0, 0); V(1, 1, 1, 1); V(-1, 1, 0, 1);
      x += s.pw + 6;
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = G.isQuest ? 2 : 8;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, G.cloudify(new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.45, color: 0xd6d6d6 })));
    m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; G.scene.add(m);
  }
  G.on('init', buildSigns);

  /* ── 장소 하나의 연장 ── */
  G.kit12 = function (P) {
    const X = P.x, Y = P.y, Z = P.z, K = { P: P }, r = G.mulberry((Math.round(X) * 7919) ^ (Math.round(Z) * 104729));
    K.r = r; K.t = (n) => G.tex(n);
    K.g = (x, z) => G.heightAt(X + x, Z + z) - Y;
    K.box = (x, y, z, sx, sy, sz, c, s) => G.box(X + x, Y + y + sy / 2, Z + z, sx, sy, sz, c, s);      // y는 밑면
    K.gb = (x, y, z, sx, sy, sz, c, s) => K.box(x, K.g(x, z) + y, z, sx, sy, sz, c, s);                 // 땅에서 잰 높이
    /* 보기만 하는 잔부품: 퀘스트에서는 빼되 섬을 짓는 난수의 차례는 똑같이 맞춘다 */
    K.deco = (x, y, z, sx, sy, sz, c) => { if (G.isQuest) G.mapRand(); else K.box(x, y, z, sx, sy, sz, c, false); };
    K.cyl = (x, y, z, r0, r1, h, n, c, rot) => G.cyl(X + x, Y + y, Z + z, r0, r1, h, n, c, rot);
    K.sol = (x0, x1, y0, y1, z0, z1) => G.solid(X + x0, X + x1, Y + y0, Y + y1, Z + z0, Z + z1);
    K.quad = (a, b, c, d, col, two) => G.quad([X + a[0], Y + a[1], Z + a[2]], [X + b[0], Y + b[1], Z + b[2]], [X + c[0], Y + c[1], Z + c[2]], [X + d[0], Y + d[1], Z + d[2]], col, two);
    K.ceil = (x, y, z, sx, sz, c) => G.ceil(X + x, Y + y, Z + z, sx, sz, c);
    K.slab = (x, y, z, sx, sy, sz, c, under) => { K.box(x, y, z, sx, sy, sz, c); K.ceil(x, y, z, sx, sz, under || 0x5d5a54); };      // 밑에서도 보이는 판
    K.deck = (x0, x1, z0, z1, y) => G.decks.push({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1, y: Y + y });
    K.foot = (x0, x1, z0, z1) => G.footprints.push({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1 });
    K.loot = (x, z, y, t) => { const s = { x: X + x, z: Z + z }; if (y !== undefined && y !== null) s.y = Y + y; if (t) s.t = t; G.lootSpots.push(s); };
    K.plant = (k, x, z, s) => G.plant(k, X + x, Z + z, s);
    K.car = (x, z, a) => G.carSpots.push({ x: X + x, z: Z + z, a: a });
    K.stone = (x, z, len, ax, c, h) => G.stone(X + x, Z + z, len, ax, c, h);
    K.steps = (x, z, dir, y0, y1, w, c) => { const e = G.steps(X + x, Z + z, dir, Y + y0, Y + y1, w, c); return { x: e.x - X, z: e.z - Z }; };
    K.plat = (x, z, w, d, y, c, tex) => G.plat(X + x, Z + z, w, d, Y + y, c, tex);
    K.crate = (x, z, s, l) => G.crate(X + x, Z + z, s, l);
    K.cont = (x, z, ax, l) => G.container(X + x, Z + z, ax, l);
    /* 건물: 자리와 바닥 높이만 장소 기준으로 바꾼다. 돌려주는 값에는 장소 기준의 자리(x0…z1, y, top)를 새로 적는다 */
    K.bld = (o) => {
      const q = Object.assign({ doors: ['s'] }, o, { x: X + o.x, z: Z + o.z }); if (o.y !== undefined) q.y = Y + o.y;
      const B = G.bld(q);
      if (!G.kit && q.roof && q.roof !== 'flat' && q.tex !== undefined && q.tex !== T.wood) { const p = G.tex(T.wood), i = G.indoor(true); G.ceil(q.x, B.top - 0.14, q.z, q.w - 0.5, q.d - 0.5, 0xb09a78); G.indoor(i); G.tex(p); }
      B.doors = B.doors.filter((e, i) => !(q.doors[i] && q.doors[i].gap));      // 문짝이 달리지 않는 트인 자리(복도 난간, 발코니, 무너진 벽)
      return { x0: B.x0 - X, x1: B.x1 - X, z0: B.z0 - Z, z1: B.z1 - Z, x: o.x, z: o.z, w: o.w, d: o.d, h: B.h, n: B.n, y: B.y - Y, top: B.top - Y, fy: (f) => B.floorY(f) - Y, B: B };
    };
    K.room = (cx, cz, w, d, h, y, door, dw, avoid, use, f) => G.rooms.push({ cx: X + cx, cz: Z + cz, w: w, d: d, h: h, y: Y + y, door: door, dw: dw, avoid: (avoid || []).map((q) => ({ x0: X + q.x0, x1: X + q.x1, z0: Z + q.z0, z1: Z + q.z1 })), win: true, use: use || 'home', f: f || 0 });
    /* 두 점을 잇는 각재(부딪히지 않는다): 철탑·지붕틀·줄 */
    K.beam = (ax, ay, az, bx, by, bz, t, c, t2) => {
      let wx = bx - ax, wy = by - ay, wz = bz - az; const l = Math.hypot(wx, wy, wz); wx /= l; wy /= l; wz /= l;
      let ux = -wz, uy = 0, uz = wx, m = Math.hypot(ux, uz); if (m < 1e-4) { ux = 1; uz = 0; m = 1; } ux /= m; uz /= m;
      const vx = wy * uz - wz * uy, vy = wz * ux - wx * uz, vz = wx * uy - wy * ux, a = t / 2, b = (t2 || t) / 2, C = [[a, b], [-a, b], [-a, -b], [a, -b]];
      const p = (o, q) => [o[0] + ux * q[0] + vx * q[1], o[1] + uy * q[0] + vy * q[1], o[2] + uz * q[0] + vz * q[1]], A = [ax, ay, az], B = [bx, by, bz];
      for (let i = 0; i < 4; i++) K.quad(p(A, C[i]), p(A, C[(i + 1) % 4]), p(B, C[(i + 1) % 4]), p(B, C[i]), c);
    };
    /* 간판: 글씨판의 밑변 한가운데 (x, y, z), side 쪽을 본다. bg가 null이면 글씨만(벽에 칠한 것), board면 뒤에 판을 댄다 */
    K.sign = (text, x, y, z, side, w, h, bg, fg, o) => {
      o = o || {};
      const d = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[side], th = 0.08;
      if (o.board) { const p = G.tex(MET); K.box(x + (d[0] * th) / 2, y - 0.04, z + (d[1] * th) / 2, d[0] ? th : w + 0.08, h + 0.08, d[0] ? w + 0.08 : th, o.board === true ? 0x4a4f52 : o.board, false); G.tex(p); }
      const e = o.board ? th : 0;
      signs.push({ text: text, x: X + x + d[0] * e, y: Y + y, z: Z + z + d[1] * e, side: side, w: w, h: h, bg: bg, fg: fg, edge: o.edge, ppm: (o.ppm || (h > 1.6 ? 40 : h > 0.8 ? 64 : 88)) * 1.25 });
    };
    /* 난간: (x0, z0)에서 (x1, z1)까지 축에 나란히. 몸은 막고 총알은 위로 넘어간다 */
    K.rail = (x0, z0, x1, z1, y, c, h, step) => {
      const l = Math.abs(x1 - x0) + Math.abs(z1 - z0), n = Math.max(1, Math.round(l / (step || 2.4))), p = G.tex(MET); h = h || 1; c = c || 0x6d7478;
      for (let i = 0; i <= n; i++) K.box(x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n, 0.07, h, 0.07, c, false);
      for (const q of [h * 0.52, h - 0.06]) K.box((x0 + x1) / 2, y + q, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.07, 0.06, Math.abs(z1 - z0) + 0.07, c, l < 2.6 ? false : false);
      K.sol(Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05, y, y + h, Math.min(z0, z1) - 0.05, Math.max(z0, z1) + 0.05); G.tex(p);
    };
    /* 판자·골함석 울타리: 땅을 따라 토막토막. skip에 든 토막은 떨어져 나간 틈 */
    K.fence = (x0, z0, x1, z1, h, c, skip, tex) => {
      const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = ax ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.round(l / 2.5)), s = l / n, p = G.tex(tex === undefined ? T.ribbed : tex);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; G.tex(MET); K.gb(x, -0.2, z, 0.1, h + 0.35, 0.1, 0x5a5f60, false);
        if (i === n || (skip && skip.indexOf(i) >= 0)) continue;
        const mx = x0 + ((x1 - x0) * (i + 0.5)) / n, mz = z0 + ((z1 - z0) * (i + 0.5)) / n, g = Math.min(K.g(x, z), K.g(x + (x1 - x0) / n, z + (z1 - z0) / n)), hh = h * (0.94 + r() * 0.1);
        G.tex(tex === undefined ? T.ribbed : tex); K.box(mx, g - 0.25, mz, ax ? s - 0.06 : 0.09, hh + 0.25, ax ? 0.09 : s - 0.06, c);
      }
      G.tex(p);
    };
    K.barrel = (x, z, c, y) => { const p = G.tex(MET), g = y === undefined ? K.g(x, z) : y; K.cyl(x, g, z, 0.3, 0.3, 0.88, 8, c); K.cyl(x, g + 0.42, z, 0.32, 0.32, 0.05, 8, 0x4a4a46); K.sol(x - 0.27, x + 0.27, g, g + 0.88, z - 0.27, z + 0.27); G.tex(p); };
    /* 보는 쪽 (nx, ny, nz)을 바라보게 순서를 맞추어 붙이는 네모 면 */
    K.face = (a, b, c, d, nx, ny, nz, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], s = (u[1] * v[2] - u[2] * v[1]) * nx + (u[2] * v[0] - u[0] * v[2]) * ny + (u[0] * v[1] - u[1] * v[0]) * nz; if (s >= 0) K.quad(a, b, c, d, col); else K.quad(d, c, b, a, col); };
    /* 바퀴: 여덟 모난 원판과 바퀴 살 뚜껑. ax면 차가 x축을 따라 서고 s는 바깥쪽(+1·-1) */
    K.tyre = (x, y, z, ax, s, rr, w) => {
      const p = G.tex(T.rock), O = [], I = [], pt = (l, h, o) => (ax ? [x + l, y + h, z + o] : [x + o, y + h, z + l]);
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) * 0.7854, l = Math.cos(a) * rr, h = Math.sin(a) * rr; O.push(pt(l, h, (s * w) / 2)); I.push(pt(l, h, (-s * w) / 2)); }
      const nx = ax ? 0 : s, nz = ax ? s : 0, k = 0x1d1e1f; for (const q of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) K.face(O[q[0]], O[q[1]], O[q[2]], O[q[3]], nx, 0, nz, k);
      for (const i of [3, 4, 5, 6, 7]) { const e = (i + 1) % 8, a = (i + 1) * 0.7854, l = Math.cos(a), h = Math.sin(a); K.face(O[i], O[e], I[e], I[i], ax ? l : 0, h, ax ? 0 : l, 0x26272a); }
      G.tex(MET); const u = rr * 0.5, f = (s * w) / 2 + s * 0.012; K.face(pt(-u, 0, f), pt(0, -u, f), pt(u, 0, f), pt(0, u, f), nx, 0, nz, 0x7d8385); G.tex(p);
    };
    /* 버려진 차: 기운 유리칸, 둥근 바퀴, 등과 번호판, 지붕과 보닛에 쌓인 재. ax면 x축을 따라 서고 앞은 + 쪽. kind 'van'은 짐차 */
    K.wreck = (x, z, ax, c, kind) => {
      const g = K.g(x, z), p = G.tex(MET), van = kind === 'van', dark = 0x1c2226, ash = 0x86827a, S = (a, b, y, la, h, lb, col, sol) => K.box(x + (ax ? a : b), g + y, z + (ax ? b : a), ax ? la : lb, h, ax ? lb : la, col, sol);
      const pt = (a, y, b) => (ax ? [x + a, g + y, z + b] : [x + b, g + y, z + a]), N = (a, b) => (ax ? [a, b] : [b, a]);
      /* 비스듬한 칸: 밑 [뒤, 앞, 높이, 반너비]에서 위 [뒤, 앞, 높이, 반너비]로 좁아진다 */
      const cab = (L, U, col) => {
        const q = (r, k, s) => pt(r[k], r[2], s * r[3]), nf = N(1, 0), nb = N(-1, 0);
        K.face(q(L, 1, -1), q(L, 1, 1), q(U, 1, 1), q(U, 1, -1), nf[0], 0.6, nf[1], dark); if (L[0] !== U[0]) K.face(q(L, 0, -1), q(L, 0, 1), q(U, 0, 1), q(U, 0, -1), nb[0], 0.6, nb[1], dark);
        for (const s of [-1, 1]) { const n = N(0, s); K.face(q(L, 0, s), q(L, 1, s), q(U, 1, s), q(U, 0, s), n[0], 0.3, n[1], dark); for (const k of [0, 1]) { const a = q(L, k, s), b = q(U, k, s); K.beam(a[0], a[1], a[2], b[0], b[1], b[2], 0.09, col); } }
      };
      S(0, 0, 0.34, 4.2, van ? 0.62 : 0.5, 1.72, c); for (const a of [-1, 1]) S(a * 2.12, 0, 0.36, 0.14, 0.2, 1.76, 0x34383a, false);
      if (van) {
        S(-0.62, 0, 0.96, 2.96, 1.12, 1.74, c); cab([0.86, 1.72, 0.96, 0.84], [0.86, 1.28, 1.84, 0.76], c); S(1.06, 0, 1.84, 0.5, 0.07, 1.54, c, false); K.sol(...(ax ? [x + 0.86, x + 1.5, g + 0.96, g + 1.9, z - 0.8, z + 0.8] : [x - 0.8, x + 0.8, g + 0.96, g + 1.9, z + 0.86, z + 1.5]));
        S(-0.62, 0, 1.38, 2.3, 0.08, 1.78, 0x3a3f41, false); S(-2.12, 0, 1.02, 0.03, 0.98, 1.4, 0x3a3f41, false); S(-0.62, 0, 2.08, 2.7, 0.05, 1.46, ash, false);
      } else {
        S(1.42, 0, 0.84, 1.2, 0.09, 1.58, c, false); S(-1.68, 0, 0.84, 0.78, 0.13, 1.58, c, false); cab([-1.38, 0.88, 0.84, 0.8], [-1.0, 0.24, 1.4, 0.66], c); for (const s of [-1, 1]) { const a = pt(-0.32, 0.84, s * 0.8), b = pt(-0.36, 1.4, s * 0.66); K.beam(a[0], a[1], a[2], b[0], b[1], b[2], 0.09, c); }
        S(-0.38, 0, 1.4, 1.3, 0.07, 1.36, c, false); S(-0.4, 0, 1.47, 1.1, 0.05, 1.1, ash, false); S(1.4, 0, 0.93, 0.8, 0.04, 1.2, ash, false); K.sol(...(ax ? [x - 1.2, x + 0.6, g + 0.84, g + 1.47, z - 0.72, z + 0.72] : [x - 0.72, x + 0.72, g + 0.84, g + 1.47, z - 1.2, z + 0.6]));
      }
      for (const s of [-1, 1]) { S(2.11, s * 0.62, 0.62, 0.03, 0.15, 0.32, 0xd8d6c8, false); S(-2.11, s * 0.66, 0.62, 0.03, 0.13, 0.26, 0x7a2a20, false); for (const a of [-1.3, 1.3]) { const o = N(a, s * 0.8); K.tyre(x + o[0], g + 0.33, z + o[1], ax, s, 0.34, 0.24); } }
      S(-2.2, 0, 0.42, 0.02, 0.12, 0.5, 0xcfccbf, false); G.tex(p);
    };
    /* 버려진 버스: 속이 비어 앞문·뒷문으로 드나든다. 사람과 봇이 다 지나다니는 엄폐물. 길쪽(+z)에 문이 있고 x축을 따라 선다 */
    K.bus = (x, z, c, c2) => {
      const g = K.g(x, z), p = G.tex(MET), L = 9.4, W = 2.5, S = (a, b, y, la, h, lb, col, sol) => K.box(x + a, g + y, z + b, la, h, lb, col, sol), F = 0.34, dk = 0x23282b;
      S(0, 0, 0.2, L - 0.1, 0.14, W - 0.1, 0x4a4640); K.deck(x - L / 2 + 0.1, x + L / 2 - 0.1, z - W / 2 + 0.08, z + W / 2 - 0.08, g + F); K.foot(x - L / 2, x + L / 2, z - W / 2, z + W / 2);
      S(0, -W / 2 + 0.05, 0.22, L, 1.0, 0.1, c); for (const q of [[-2.9, 3.6], [1.35, 2.5], [4.35, 0.7]]) S(q[0], W / 2 - 0.05, 0.22, q[1], 1.0, 0.1, c);      // 옆판: 앞문과 뒷문 자리는 트였다
      for (const s of [-1, 1]) { S(0, s * (W / 2 - 0.05), 2.1, L, 0.34, 0.1, c2, false); S((s * (L - 0.1)) / 2, 0, 0.22, 0.1, s > 0 ? 0.85 : 1.0, W - 0.2, c); S((s * (L - 0.1)) / 2, 0, 2.1, 0.1, 0.34, W - 0.2, c2, false); }
      for (const a of [-4.65, -3.0, -1.12, 0.1, 2.6, 4.0, 4.65]) for (const s of [-1, 1]) S(a, s * (W / 2 - 0.05), 0.3, 0.1, 1.85, 0.12, c2, false);
      S(0, W / 2 + 0.002, 0.78, L - 0.02, 0.12, 0.01, c2, false); S(0, -W / 2 - 0.002, 0.78, L, 0.12, 0.01, c2, false);
      K.slab(x, g + 2.44, z, L + 0.06, 0.12, W + 0.06, c, 0x8a867a); S(-0.6, 0, 2.56, 6.8, 0.06, 1.9, 0x86827a, false);      // 지붕과 쌓인 재
      for (const s of [-0.8, 0.8]) { S(4.72, s, 0.55, 0.03, 0.2, 0.36, 0xd8d6c8, false); S(-4.72, s, 0.6, 0.03, 0.26, 0.2, 0x7a2a20, false); for (const a of [-3.0, 3.1]) K.tyre(x + a, g + 0.42, z + Math.sign(s) * 1.16, true, Math.sign(s), 0.46, 0.26); }
      const q = G.indoor(true); for (const a of [-3.9, -2.9, -1.9, 1.0, 2.0]) { S(a, -0.72, F, 0.45, 0.42, 0.85, 0x3f5a6a); S(a - 0.24, -0.72, F + 0.42, 0.1, 0.55, 0.85, 0x355060, false); } S(3.9, -0.6, F, 0.5, 0.5, 0.6, dk); G.indoor(q);
      K.loot(x - 1.7, z + 0.55, undefined, 2); G.tex(p); return g;
    };
    /* 장독대: 배가 부른 옹기 몇 개 */
    K.jars = (x, z, n, y) => { const p = G.tex(MET); for (let i = 0; i < n; i++) { const a = x + (i % 3) * 0.62 + (i > 2 ? 0.3 : 0), b = z + (i > 2 ? 0.58 : 0), s = 0.75 + r() * 0.4, g = y === undefined ? K.g(a, b) : y, k = i % 2 ? 0x4a2c1e : 0x57341f; K.cyl(a, g, b, 0.17 * s, 0.31 * s, 0.4 * s, 8, k); K.cyl(a, g + 0.4 * s, b, 0.31 * s, 0.2 * s, 0.26 * s, 8, k); K.cyl(a, g + 0.66 * s, b, 0.25 * s, 0.1 * s, 0.09 * s, 8, 0x3a2418); K.sol(a - 0.22 * s, a + 0.22 * s, g, g + 0.74 * s, b - 0.22 * s, b + 0.22 * s); } G.tex(p); };
    /* 부엌 벽에 세워 둔 가스통 둘 */
    K.gas = (x, z, ax, y) => { const p = G.tex(MET); for (const s of [-0.22, 0.22]) { const a = x + (ax ? s : 0), b = z + (ax ? 0 : s), g = y === undefined ? K.g(a, b) : y; K.cyl(a, g, b, 0.18, 0.18, 1.0, 8, 0x8f9a9c); K.cyl(a, g + 1.0, b, 0.17, 0.06, 0.16, 8, 0x8f9a9c); K.box(a, g + 1.14, b, 0.1, 0.14, 0.1, 0xb8862e, false); } K.sol(x - (ax ? 0.4 : 0.18), x + (ax ? 0.4 : 0.18), y === undefined ? K.g(x, z) : y, (y === undefined ? K.g(x, z) : y) + 1.15, z - (ax ? 0.18 : 0.4), z + (ax ? 0.18 : 0.4)); G.tex(p); };
    /* 알전구 줄: 두 자리 사이에 처진 줄과 전구 */
    K.bulbs = (ax, ay, az, bx, by, bz, sag) => { const p = G.tex(MET), n = 6, at = (t) => [ax + (bx - ax) * t, ay + (by - ay) * t - sag * 4 * t * (1 - t), az + (bz - az) * t]; for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n); K.beam(a[0], a[1], a[2], b[0], b[1], b[2], 0.03, 0x23282b); if (i) K.box(a[0], a[1] - 0.15, a[2], 0.1, 0.14, 0.1, 0xf6e7b4, false); } G.tex(p); };
    /* 가로등 */
    K.lamp = (x, z, dx, dz) => { const g = K.g(x, z), p = G.tex(MET); K.cyl(x, g, z, 0.1, 0.06, 5.4, 6, 0x5f676a); K.sol(x - 0.1, x + 0.1, g, g + 5.4, z - 0.1, z + 0.1); K.box(x + dx * 0.55, g + 5.3, z + dz * 0.55, dx ? 1.2 : 0.07, 0.07, dz ? 1.2 : 0.07, 0x5f676a, false); K.box(x + dx * 1.05, g + 5.2, z + dz * 1.05, 0.4, 0.1, 0.4, 0xf1e6bd, false); G.tex(p); };
    K.bench = (x, z, ax) => { const g = K.g(x, z), p = G.tex(T.wood); K.box(x, g + 0.4, z, ax ? 1.8 : 0.42, 0.07, ax ? 0.42 : 1.8, 0x8a6a45, false); G.tex(T.concrete); for (const s of [-0.65, 0.65]) K.box(x + (ax ? s : 0), g, z + (ax ? 0 : s), ax ? 0.14 : 0.4, 0.4, ax ? 0.4 : 0.14, 0x85827a, false); K.sol(x - (ax ? 0.9 : 0.2), x + (ax ? 0.9 : 0.2), g, g + 0.47, z - (ax ? 0.2 : 0.9), z + (ax ? 0.2 : 0.9)); G.tex(p); };
    /* 자루 하나: 여섯 모난 통이라 옆이 불룩하고 단 사이에 그늘이 진다 */
    const sack = (x, y, z, ax, l, h, w, c) => {
      const S = [[-0.3, 0], [-0.5, 0.45], [-0.28, 1], [0.28, 1], [0.5, 0.45], [0.3, 0]], pt = (q, s) => (ax ? [x + (s * l) / 2, y + q[1] * h, z + q[0] * w] : [x + q[0] * w, y + q[1] * h, z + (s * l) / 2]);
      for (let i = 0; i < 5; i++) { const o = (S[i][0] + S[i + 1][0]) / 2; K.face(pt(S[i], -1), pt(S[i], 1), pt(S[i + 1], 1), pt(S[i + 1], -1), ax ? 0 : o, i === 2 ? 1 : i % 4 ? 0.2 : -0.1, ax ? o : 0, c); }
      for (const s of [-1, 1]) { K.face(pt(S[1], s), pt(S[2], s), pt(S[3], s), pt(S[4], s), ax ? s : 0, 0, ax ? 0 : s, c); K.face(pt(S[0], s), pt(S[1], s), pt(S[4], s), pt(S[5], s), ax ? s : 0, 0, ax ? 0 : s, c); }
    };
    /* 모래주머니 벽: 두 단으로 어긋나게 */
    K.bags = (x, z, len, ax, rows) => {
      const p = G.tex(T.dirt), n = Math.round(len / 0.62), at = (o) => [x + (ax ? o : 0), z + (ax ? 0 : o)]; rows = rows || 3;
      for (let j = 0; j < rows; j++) for (let i = 0; i < n - (j % 2); i++) { const q = at(-len / 2 + (i + 0.5 + (j % 2) * 0.5) * (len / n)); const e = (r() - 0.5) * 0.1, l = 0.54 + r() * 0.07, w = 0.36 + r() * 0.1, C = [0x9a8c6a, 0x83765a, 0x8f7f5c, 0x766b52]; sack(q[0] + (ax ? 0 : e), K.g(q[0], q[1]) - 0.06 + j * 0.28, q[1] + (ax ? e : 0), ax, l - 0.02, 0.29, w, C[(r() * 4) | 0]); }
      for (const s of [-1, 1]) { const q = at((s * len) / 4), g = K.g(q[0], q[1]); K.sol(q[0] - (ax ? len / 4 : 0.21), q[0] + (ax ? len / 4 : 0.21), g - 0.2, g + rows * 0.3, q[1] - (ax ? 0.21 : len / 4), q[1] + (ax ? 0.21 : len / 4)); }
      G.tex(p);
    };
    /* 산울타리: 속심(엄폐가 된다) 위에 잎은 꽃밭 파일이 입힌다 */
    K.hedge = (x, z, len, ax) => { const n = Math.max(1, Math.round(len / 2)), s = len / n, p = G.tex(T.grass); for (let i = 0; i < n; i++) { const o = -len / 2 + (i + 0.5) * s, a = x + (ax ? o : 0), b = z + (ax ? 0 : o); K.gb(a, -0.1, b, ax ? s : 0.7, 1.15, ax ? 0.7 : s, 0x3c5a2c); } G.tex(p); for (let i = 0; i < Math.round(len); i++) { const o = -len / 2 + i + 0.5; K.plant('hedge', x + (ax ? o : 0), z + (ax ? 0 : o), 1); } };
    /* 화분·화단 상자 */
    K.planter = (x, z, sx, sz, h) => { const g = K.g(x, z), p = G.tex(T.concrete); K.box(x, g - 0.1, z, sx, (h || 0.6) + 0.1, sz, 0x8f8b80); G.tex(T.dirt); K.box(x, g + (h || 0.6), z, sx - 0.2, 0.05, sz - 0.2, 0x4a3d30, false); G.tex(p); for (let i = 0; i < Math.max(1, Math.round((sx * sz) / 1.2)); i++) K.plant('flower', x + (r() - 0.5) * (sx - 0.5), z + (r() - 0.5) * (sz - 0.5), 0.9); };
    /* 재 더미: 바람에 쓸려 벽 밑에 쌓인 화산재 */
    K.ash = (x, z, w, h) => { const p = G.tex(T.dirt); const a = r() * 6; K.cyl(x, K.g(x, z) - 0.08, z, w * 1.15, w * 0.62, h * 0.4, 9, 0x625f5a, a); K.cyl(x + 0.1, K.g(x, z) - 0.08 + h * 0.4, z, w * 0.62, w * 0.12, h * 0.3, 9, 0x6b6864, a); G.tex(p); };
    /* 평상 */
    K.pyeong = (x, z, w, d) => { const g = K.g(x, z), p = G.tex(T.wood); K.slab(x, g + 0.36, z, w, 0.09, d, 0x9a7549); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(x + a * (w / 2 - 0.12), g, z + b * (d / 2 - 0.12), 0.1, 0.36, 0.1, 0x6a5238, false); G.tex(p); };
    /* 빨랫줄: 기둥 둘, 줄 둘, 널린 빨래 */
    K.laundry = (x, z, len, ax, y) => {
      const g = y === undefined ? K.g(x, z) : y, p = G.tex(MET), Q = (o, s, h) => [x + (ax ? o : s), g + h, z + (ax ? s : o)], C = [0xd9d6cc, 0x5b7fa6, 0xd2b45a, 0xb9c3c6, 0x8a5a48];
      for (const e of [-1, 1]) { const a = Q((e * len) / 2, 0, 0); K.box(a[0], g, a[2], 0.08, 2.1, 0.08, 0x7d8488, false); K.box(a[0], g + 2.02, a[2], ax ? 0.06 : 1.1, 0.06, ax ? 1.1 : 0.06, 0x7d8488, false); K.sol(a[0] - 0.06, a[0] + 0.06, g, g + 2.1, a[2] - 0.06, a[2] + 0.06); }
      G.tex(T.plaster);
      for (const s of [-0.48, 0.48]) {
        const a = Q(-len / 2, s, 2.05), b = Q(len / 2, s, 2.05); K.beam(a[0], a[1], a[2], b[0], b[1], b[2], 0.025, 0xc9c6bc);
        for (let o = -len / 2 + 0.7; o < len / 2 - 1.2; o += 1.1 + r() * 1.2) { const w = 0.6 + r() * 0.8, h = 0.7 + r() * 0.8, sw = (r() - 0.5) * 0.3; K.quad(Q(o, s + sw, 2.03 - h), Q(o + w, s + sw, 2.03 - h), Q(o + w, s, 2.05), Q(o, s, 2.05), C[(r() * C.length) | 0], true); }
      }
      G.tex(p);
    };
    /* 철제 쓰레기통 */
    K.dumpster = (x, z, ax, c) => { const g = K.g(x, z), p = G.tex(T.steel); K.box(x, g + 0.12, z, ax ? 2.2 : 1.2, 1.1, ax ? 1.2 : 2.2, c || 0x2f5a5c); K.box(x, g + 1.2, z, ax ? 2.3 : 1.3, 0.08, ax ? 1.3 : 2.3, 0x3a3f41, false); K.sol(x - (ax ? 1.1 : 0.6), x + (ax ? 1.1 : 0.6), g, g + 0.2, z - (ax ? 0.6 : 1.1), z + (ax ? 0.6 : 1.1)); G.tex(p); };
    /* 물탱크: 받침 위의 둥근 통 */
    K.tank = (x, y, z, rr, h, c, n) => { const p = G.tex(MET); K.box(x, y, z, rr * 1.7, 0.3, rr * 1.7, 0x6a6e6c, false); K.cyl(x, y + 0.3, z, rr, rr, h, n || 9, c); K.cyl(x, y + 0.3 + h, z, rr * 1.02, rr * 0.25, 0.25, n || 9, c); K.sol(x - rr * 0.85, x + rr * 0.85, y, y + h + 0.4, z - rr * 0.85, z + rr * 0.85); G.tex(p); };
    /* 층계처럼 오르는 돌무더기: cells = [[x, z, sx, sz, 윗면], …]. 봇도 밟는다 */
    K.pile = (cells, cols, tex, soft) => { const p = G.tex(tex === undefined ? T.concrete : tex); for (const c of cells) { const g = Math.min(K.g(c[0], c[1]), K.g(c[0] - c[2] / 2, c[1] - c[3] / 2), K.g(c[0] + c[2] / 2, c[1] + c[3] / 2)) - 0.3; K.box(c[0], g, c[1], c[2], c[4] - g, c[3], cols[(r() * cols.length) | 0], !soft); if (!soft) K.deck(c[0] - c[2] / 2, c[0] + c[2] / 2, c[1] - c[3] / 2, c[1] + c[3] / 2, c[4]); } G.tex(p); };
    /* 초소: 앞(+z)이 트인 작은 칸. 허리 높이 벽과 지붕 */
    K.booth = (x, z, c, rc, back) => {
      const g = Math.max(K.g(x - 1.2, z - 1.2), K.g(x + 1.2, z + 1.2), K.g(x - 1.2, z + 1.2), K.g(x + 1.2, z - 1.2)) + 0.05, k = back ? -1 : 1, p = G.tex(T.concrete); K.box(x, g - 0.7, z, 2.7, 0.75, 2.7, 0x857f74); G.tex(T.plaster);
      for (const q of [[0, -1.2 * k, 2.5, 0.12], [-1.2, 0, 0.12, 2.3], [1.2, 0, 0.12, 2.3]]) { K.box(x + q[0], g + 0.05, z + q[1], q[2], 0.95, q[3], c); K.box(x + q[0], g + 2.0, z + q[1], q[2], 0.35, q[3], c); }
      for (const a of [-1.2, 1.2]) for (const b of [-1.2, 1.2]) K.box(x + a, g, z + b, 0.14, 2.35, 0.14, rc, false);
      G.tex(T.roof); K.slab(x, g + 2.35, z, 3.2, 0.14, 3.2, rc, 0xb9b3a2); K.foot(x - 1.3, x + 1.3, z - 1.3, z + 1.3); K.deck(x - 1.35, x + 1.35, z - 1.35, z + 1.35, g + 0.05); K.loot(x, z + 0.1 * k); G.tex(p); return g;
    };
    /* 접시 안테나: 받침 위에서 (dx, dz) 쪽을 up만큼 올려다본다 */
    K.dish = (x, y, z, dx, dz, up, R, c, seg) => {
      const l = Math.hypot(dx, up, dz), w = [dx / l, up / l, dz / l], m = Math.hypot(w[0], w[2]), u = [-w[2] / m, 0, w[0] / m], v = [u[2] * w[1] * -1, u[2] * w[0] - u[0] * w[2], u[0] * w[1]], n = seg || 12, RG = [0, 0.45, 0.75, 1], p = G.tex(T.plaster);
      const at = (k, a) => { const e = R * k, o = R * 0.32 * k * k, ca = Math.cos(a) * e, sa = Math.sin(a) * e; return [x + u[0] * ca + v[0] * sa + w[0] * o, y + v[1] * sa + w[1] * o, z + u[2] * ca + v[2] * sa + w[2] * o]; };
      for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; K.quad(at(RG[j], a), at(RG[j + 1], a), at(RG[j + 1], b), at(RG[j], b), i % 2 ? c : 0xbfc3bf, true); }
      G.tex(MET); const f = [x + w[0] * R * 0.78, y + w[1] * R * 0.78, z + w[2] * R * 0.78]; for (const a of [0.5, 2.6, 4.7]) { const q = at(0.95, a); K.beam(q[0], q[1], q[2], f[0], f[1], f[2], R * 0.018, 0x6d7478); } K.beam(f[0], f[1], f[2], f[0] - w[0] * R * 0.16, f[1] - w[1] * R * 0.16, f[2] - w[2] * R * 0.16, R * 0.11, 0x4a4f52);
      const h = R * 0.62, ax = Math.abs(dx) > Math.abs(dz); K.sol(x - (ax ? 0.25 : h), x + (ax ? 0.25 : h), y - h * 0.8, y + h * 0.8, z - (ax ? h : 0.25), z + (ax ? h : 0.25)); G.tex(p);
    };
    /* 트인 철제 층계: 디딤판만 있다(사람만 오른다). dir 쪽으로 오른다. 돌려주는 값은 다 오른 자리 */
    K.stair = (x, z, dir, y0, y1, w, c, run) => {
      const m = Math.max(1, Math.ceil((y1 - y0) / 0.36)), rn = run || 0.42, dx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dz = dir === 's' ? 1 : dir === 'n' ? -1 : 0, rise = (y1 - y0) / m, p = G.tex(T.steel), L = m * rn;
      for (let i = 0; i < m; i++) { const e = (i + 0.5) * rn; K.box(x + dx * e, y0 + rise * (i + 1) - 0.09, z + dz * e, dx ? rn : w, 0.09, dx ? w : rn, i % 2 ? c : 0x596164); }
      G.tex(MET); for (const s of [-1, 1]) { const ox = dz ? (s * w) / 2 : 0, oz = dx ? (s * w) / 2 : 0; K.beam(x + ox, y0 - 0.02, z + oz, x + dx * L + ox, y1 - 0.08, z + dz * L + oz, 0.07, 0x4a5053, 0.2); K.beam(x + ox, y0 + 0.95, z + oz, x + dx * L + ox, y1 + 0.95, z + dz * L + oz, 0.05, 0x4a5053); }
      G.tex(p); return { x: x + dx * L, z: z + dz * L };
    };
    K.run = (y0, y1, run) => Math.max(1, Math.ceil((y1 - y0) / 0.36)) * (run || 0.42);      // K.stair가 차지하는 길이
    /* 세로로 선 바퀴(감기 바퀴·물레): (nx, nz)가 축 방향 */
    K.wheel = (x, y, z, R, alongX, c, n) => { const p = G.tex(MET), at = (a, r2) => (alongX ? [x + Math.cos(a) * r2, y + Math.sin(a) * r2, z] : [x, y + Math.sin(a) * r2, z + Math.cos(a) * r2]); n = n || 10; for (let i = 0; i < n; i++) { const a = at((i / n) * 6.2832, R), b = at(((i + 1) / n) * 6.2832, R); K.beam(a[0], a[1], a[2], b[0], b[1], b[2], 0.14, c); if (i % 2 === 0) K.beam(x, y, z, a[0], a[1], a[2], 0.07, c); } G.tex(p); };
    /* 궤도와 광차 */
    K.rails = (x0, z0, x1, z1, y) => { const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = Math.abs(ax ? x1 - x0 : z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, g = y === undefined ? K.g(mx, mz) : y, p = G.tex(T.wood), n = Math.round(l / 1.1); for (let i = 0; i < n; i++) { const o = -l / 2 + (i + 0.5) * (l / n), a = mx + (ax ? o : 0), b = mz + (ax ? 0 : o); K.deco(a, (y === undefined ? K.g(a, b) : g) - 0.04, b, ax ? 0.2 : 1.3, 0.1, ax ? 1.3 : 0.2, 0x4a3a2c); } G.tex(MET); for (const s of [-0.38, 0.38]) K.box(mx + (ax ? 0 : s), g + 0.03, mz + (ax ? s : 0), ax ? l : 0.07, 0.11, ax ? 0.07 : l, 0x6a5a4e, false); G.tex(p); };
    K.cart = (x, z, ax, load, c, y) => { const g = y === undefined ? K.g(x, z) : y, p = G.tex(MET), S = (a, b, yy, la, h, lb, col, sol) => K.box(x + (ax ? a : b), g + yy, z + (ax ? b : a), ax ? la : lb, h, ax ? lb : la, col, sol); S(0, 0, 0.42, 1.7, 0.72, 1.05, c || 0x5b4a3e); S(0, 0, 1.12, 1.84, 0.08, 1.18, 0x463a32, false); G.tex(T.rock); for (const a of [-0.5, 0.5]) for (const b of [-0.4, 0.4]) S(a, b, 0.12, 0.42, 0.42, 0.1, 0x2a2725, false); if (load) { K.cyl(x, g + 1.1, z, 0.62, 0.16, 0.4, 6, load); } K.sol(x - (ax ? 0.85 : 0.52), x + (ax ? 0.85 : 0.52), g, g + 0.5, z - (ax ? 0.52 : 0.85), z + (ax ? 0.52 : 0.85)); G.tex(p); };
    /* 난간 두른 네모 판(사람만 오른다): open에 든 면은 난간을 비운다 */
    K.perch = (x, y, z, w, d, c, open) => { const p = G.tex(T.steel); K.slab(x, y - 0.155, z, w, 0.14, d, c || 0x6d7478, 0x4a4f52); for (const q of [['n', -1, 0], ['s', 1, 0], ['w', 0, -1], ['e', 0, 1]]) if (!open || open.indexOf(q[0]) < 0) K.rail(x + (q[1] ? -w / 2 : (q[2] * w) / 2), z + (q[1] ? (q[1] * d) / 2 : -d / 2), x + (q[1] ? w / 2 : (q[2] * w) / 2), z + (q[1] ? (q[1] * d) / 2 : d / 2), y, 0x8a7a3a, 1, 3); G.tex(p); };
    return K;
  };

  /* ── 복도형 집합주택 한 동 ── 긴 쪽 한 면은 복도, 다른 면은 방 넷(두 칸짜리 살림집 둘).
     o: x, z, L 길이, D 깊이, ax(참이면 x축), n, h, corr 복도 쪽 면, start 층계가 있는 끝, 벽 색들, bal [[층, 방 번호], …], bare 살림을 들이지 않을 [[층, 방], …], loot [[층, 방, t], …] */
  const block = (G.block12 = function (K, o) {
    const ax = o.ax, L = o.L, D = o.D, q = L / 4, CW = 2.75, opp = { n: 's', s: 'n', w: 'e', e: 'w' }, far = opp[o.corr], end = opp[o.start], sg = (s) => (s === 'n' || s === 'w' ? 1 : -1);
    /* (u 층계 끝에서 긴 쪽으로, v 복도 벽에서 안쪽으로) → 장소 좌표 */
    const at = (u, v) => { const a = sg(o.start) * (u - L / 2), b = sg(o.corr) * (v - D / 2); return ax ? [o.x + a, o.z + b] : [o.x + b, o.z + a]; };
    const rect = (u0, u1, v0, v1) => { const a = at(u0, v0), b = at(u1, v1); return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]) }; };
    const off = (u) => sg(o.start) * (u - L / 2), offv = (v) => sg(o.corr) * (v - D / 2);
    const doors = [{ s: o.start, c: offv(2.08), w: 1.15 }, { s: end, c: offv(1.5), w: 1.2 }];
    if (o.patio !== undefined) doors.push({ s: far, c: off((o.patio + 0.5) * q), w: 1.3 });
    for (const b of o.bal || []) doors.push({ s: far, c: off((b[1] + 0.5) * q), w: 1.7, h: 2.15, f: b[0], gap: true });
    const GU = [6.55, L - 0.55], GM = (GU[0] + GU[1]) / 2, GW = GM - GU[0] - 0.25;      // 바깥으로 트인 복도: 층마다 넓은 구멍 둘과 가슴 높이 난간벽
    for (let f = 0; f < o.n; f++) for (const s of [-1, 1]) doors.push({ s: o.corr, c: off(GM + s * (GW / 2 + 0.25)), w: GW, h: 2.42, f: f, gap: true });
    const B = K.bld({ x: o.x, z: o.z, w: ax ? L : D, d: ax ? D : L, y: o.y, n: o.n, h: o.h || 2.9, wall: o.wall, base: o.base, trim: o.trim, floor: o.floor || 0x86796a, roofC: o.roofC || 0x5c5f5d, doors: doors.concat(o.doors || []), win: { w: 1.8, h: 1.3, sill: 0.95, gap: L / 4.45, sides: far }, canopy: false, roof: o.roof, stair: ax ? o.corr + o.start : o.start + o.corr, loot: 0, furnish: false, use: 'home', extras: o.extras, pentC: o.pent, shop: o.shop });
    const H = B.h, hh = H - 0.22, PAPER = [0xc9bfa4, 0xa9b6a8, 0xc2a98c, 0xb4bcc4, 0xcdb98a], prev = G.tex(T.plaster), pin = G.indoor(true);
    const put = (u0, u1, v0, v1, y, h, c, sol) => { const a = rect(u0, u1, v0, v1); K.box((a.x0 + a.x1) / 2, y, (a.z0 + a.z1) / 2, a.x1 - a.x0, h, a.z1 - a.z0, c, sol); };
    /* 벽 한 줄(긴 쪽 along u 또는 짧은 쪽)과 문 구멍들 [[가운데, 너비, 높이], …] */
    const line = (alongU, fixed, a, b, y, gaps, c) => { let cur = a; const t = 0.07, seg = (p, e, y0, h, sol) => { if (e - p > 0.04 && h > 0.03) { if (alongU) put(p, e, fixed - t, fixed + t, y0, h, c, sol); else put(fixed - t, fixed + t, p, e, y0, h, c, sol); } }; for (const g of gaps) { seg(cur, g[0] - g[1] / 2, y, hh); seg(g[0] - g[1] / 2, g[0] + g[1] / 2, y + g[2], hh - g[2], false); cur = g[0] + g[1] / 2; } seg(cur, b, y, hh); };
    const has = (A, f, i) => (A || []).find((e) => e[0] === f && e[1] === i);
    for (let f = o.f0 || 0; f < o.n; f++) {
      const y = B.y + f * H, c = PAPER[(K.r() * PAPER.length) | 0], c2 = PAPER[(K.r() * PAPER.length) | 0], V = CW + 0.07, dv = 4.4;
      line(true, V, 0.26, L - 0.26, y, [[1.5 * q, 1.05, 2.1], [2.5 * q, 1.05, 2.1]], 0xc4c0b2);
      line(false, q, V + 0.07, D - 0.26, y, [[dv, 1.0, hh]], c); line(false, 3 * q, V + 0.07, D - 0.26, y, [[dv, 1.0, hh]], c2);
      line(false, 2 * q, V + 0.07, D - 0.26, y, has(o.hole, f, 1) || (o.hole || []).indexOf(f) >= 0 ? [[D - 1.5, 1.2, 1.75]] : [], c);
      for (let i = 0; i < 4; i++) {
        const a = rect(i * q + 0.07, (i + 1) * q - 0.07, V + 0.07, D - 0.26), mid = i === 1 || i === 2, avoid = [rect(i === 0 || i === 2 ? (i + 1) * q - 1.3 : i * q, i === 0 || i === 2 ? (i + 1) * q : i * q + 1.3, dv - 0.8, dv + 0.8)];
        if (has(o.bal, f, i) || (!f && o.patio === i)) avoid.push(rect((i + 0.5) * q - 1.1, (i + 0.5) * q + 1.1, D - 1.7, D));
        if ((o.hole || []).indexOf(f) >= 0 && mid) avoid.push(rect(2 * q - 1.3, 2 * q + 1.3, D - 2.3, D));
        const lt = has(o.loot, f, i);
        if (lt) { const e = at((i + 0.5) * q + (K.r() - 0.5) * (q - 3), (V + D) / 2 + 0.3 + (K.r() - 0.5) * 1.6); K.loot(e[0], e[1], f ? B.fy(f) : undefined, lt[2]); }
        if (!has(o.bare, f, i)) K.room((a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2, a.x1 - a.x0 + 0.4, a.z1 - a.z0 + 0.4, hh, B.fy(f) - 0.06, mid ? o.corr : i === 0 ? end : o.start, 1.0, avoid, 'home', f);
      }
    }
    /* 복도의 잔살림: 우편함, 소화기, 신발장, 쌓인 재 */
    G.tex(MET); { const a = rect(L - 2.4, L - 0.9, CW - 0.2, CW); K.box((a.x0 + a.x1) / 2, B.y + 1.0, (a.z0 + a.z1) / 2, a.x1 - a.x0, 0.7, a.z1 - a.z0, 0x7a8a8c, false); for (let f = o.f0 || 0; f < o.n; f++) { const e = rect(2 * q - 0.12, 2 * q + 0.12, CW - 0.3, CW - 0.06); K.box((e.x0 + e.x1) / 2, B.fy(f), (e.z0 + e.z1) / 2, 0.2, 0.5, 0.2, 0xa8402c, false); } }
    G.indoor(pin);
    G.tex(T.plaster); for (let f = 0; f < o.n; f++) for (const s of [-1, 1]) { const u = GM + s * (GW / 2 + 0.25), a = rect(u - GW / 2, u + GW / 2, 0.02, 0.2); K.box((a.x0 + a.x1) / 2, B.y + f * H, (a.z0 + a.z1) / 2, a.x1 - a.x0, 1.02, a.z1 - a.z0, f ? o.wall : o.base); }
    /* 두 끝 현관의 처마 */
    G.tex(T.concrete); for (const e of [[-1.1, 0, 2.08], [L, L + 1.1, 1.5]]) { const a = rect(e[0], e[1], e[2] - 1.1, e[2] + 1.1); K.slab((a.x0 + a.x1) / 2, B.y + 2.45, (a.z0 + a.z1) / 2, a.x1 - a.x0, 0.12, a.z1 - a.z0, o.trim); }
    /* 발코니: 바닥판과 콘크리트 난간 */
    for (const b of o.bal || []) {
      const y = B.y + b[0] * H, u = (b[1] + 0.5) * q, w = 1.75, dp = 1.35, a = rect(u - w, u + w, D, D + dp), f = rect(u - w, u + w, D + dp - 0.1, D + dp), col = o.balC || o.base;
      G.tex(T.concrete); K.slab((a.x0 + a.x1) / 2, y - 0.215, (a.z0 + a.z1) / 2, a.x1 - a.x0, 0.2, a.z1 - a.z0, 0x9a968c, 0x8d897e);
      G.tex(T.plaster); if (b[2] !== 'open') K.box((f.x0 + f.x1) / 2, y, (f.z0 + f.z1) / 2, f.x1 - f.x0, 0.95, f.z1 - f.z0, col);
      for (const e of [u - w, u + w - 0.1]) { const s = rect(e, e + 0.1, D, D + dp - 0.1); K.box((s.x0 + s.x1) / 2, y, (s.z0 + s.z1) / 2, s.x1 - s.x0, 0.95, s.z1 - s.z0, col); }
      if (K.r() < 0.5) { const e = at(u + (K.r() < 0.5 ? -1.2 : 1.2), D + 0.5); G.tex(T.concrete); K.box(e[0], y, e[1], 0.4, 0.4, 0.4, 0x7a4f3a, false); K.box(e[0], y + 0.4, e[1], 0.34, 0.35, 0.34, 0x40592f, false); }
      else { const e = rect(u - 1.5, u + 1.5, D + dp - 0.03, D + dp + 0.0); G.tex(T.plaster); if (K.r() < 0.6) K.box((e.x0 + e.x1) / 2 + (ax ? 0.4 : 0), y + 0.1, (e.z0 + e.z1) / 2 + (ax ? 0 : 0.4), ax ? 1.3 : 0.12, 0.95, ax ? 0.12 : 1.3, [0xc9c4b6, 0x4f6f92, 0xc2a24a][(K.r() * 3) | 0], false); }      // 화분이나 널어 둔 이불
    }
    if (o.roof === 'gable') { G.tex(prev); B.at = at; B.rect = rect; return B; }
    /* 옥상: 노란 물탱크, 안테나, 환기통 */
    const ty = B.top; let e = at(L - 3, D - 2.2); K.tank(e[0], ty, e[1], 0.85, 1.35, o.tankC || 0xc0a03c);
    G.tex(T.concrete); e = at(L * 0.45, D - 1.3); K.box(e[0], ty, e[1], ax ? 2.2 : 0.9, 1.1, ax ? 0.9 : 2.2, 0xa39d90); e = at(L * 0.62, 1.4); K.box(e[0], ty, e[1], 0.9, 0.8, 0.9, 0x8e8a80);
    G.tex(MET); e = at(L * 0.55, D - 3); K.beam(e[0], ty, e[1], e[0], ty + 3.2, e[1], 0.06, 0x83898b); for (const s of [2.3, 2.7, 3.1]) K.beam(e[0] - 0.7, ty + s, e[1], e[0] + 0.7, ty + s, e[1], 0.04, 0x83898b);
    G.tex(prev);
    B.at = at; B.rect = rect; return B;
  });

  /* ══ 언덕 아파트 ══ 큰길이 남서쪽 언덕에서 올라와 동쪽으로 빠지고, 오솔길이 북쪽으로 난다.
     101동(북서) 102동(북동) 103동(동남) 104동(남쪽, 1층 가게) 105동(북쪽, 화산재에 절반이 무너졌다) + 보일러실·굴뚝, 차고, 언덕 위의 물탱크 탑 */
  G.place(function () {
    const P = G.poiById.apt;
    if (!P) return;
    const K = G.kit12(P), prev = G.tex(T.plaster), ASH = 0x6b6864;

    /* 101동: 복도는 북쪽, 발코니는 길 쪽(남쪽) */
    const A = block(K, { x: -20.5, z: -13.5, L: 22, D: 9, ax: true, n: 4, corr: 'n', start: 'w', wall: 0xcdb98c, base: 0x96694a, trim: 0x6f6152, pent: 0xb9a67c, patio: 2, bal: [[1, 1], [1, 3], [2, 1], [2, 2], [3, 0], [3, 2]], hole: [1, 3], bare: [[0, 0], [1, 2], [2, 3], [3, 1], [3, 3]], loot: [[0, 1], [1, 3], [2, 2], [3, 0, 3]] });
    K.sign('101', A.x0, A.top - 3.6, -13.5, 'w', 4.4, 2.6, null, '#5a3f2c'); K.sign('101', A.x1, A.top - 3.6, -13.5, 'e', 4.4, 2.6, null, '#5a3f2c');
    /* 102동: 세로로 길다. 복도는 오솔길 쪽(서), 발코니는 주차장 쪽(동) */
    const C2 = block(K, { x: 15, z: -22, L: 22, D: 9, ax: false, n: 4, corr: 'w', start: 's', wall: 0x9fb0b5, base: 0x55666f, trim: 0x47525a, pent: 0x8a9a9f, patio: 1, bal: [[1, 0], [1, 2], [2, 1], [2, 3], [3, 1], [3, 2]], hole: [2], bare: [[0, 3], [1, 1], [2, 2], [3, 0]], loot: [[0, 2], [1, 0], [2, 1], [3, 2]], tankC: 0x3f6f9a });
    K.sign('102', 15, C2.top - 3.6, C2.z1, 's', 4.4, 2.6, null, '#2c3a44'); K.sign('102', 15, C2.top - 3.6, C2.z0, 'n', 4.4, 2.6, null, '#2c3a44');
    /* 103동: 동남쪽 */
    const C3 = block(K, { x: 28, z: 18, L: 20, D: 9, ax: false, n: 3, corr: 'e', start: 'n', roof: 'gable', roofC: 0x7a4a38, wall: 0xb98f4c, base: 0x6f5638, trim: 0x54452f, pent: 0x9c7c48, patio: 2, bal: [[1, 1], [1, 2], [2, 0], [2, 2]], hole: [1], bare: [[0, 0], [1, 3], [2, 1]], loot: [[0, 2], [1, 1], [2, 3]] });
    K.sign('103', 28, C3.top - 2.9, C3.z0, 'n', 4.2, 2.4, null, '#3b2c18'); K.sign('103', 28, C3.top - 2.9, C3.z1, 's', 4.2, 2.4, null, '#3b2c18');

    /* 104동: 1층은 길을 보는 가게 둘, 위 두 층은 살림집 */
    const D4 = K.bld({ x: 3, z: 16.5, w: 19, d: 10, n: 3, h: 3.1, wall: 0xcfc9b8, base: 0x3d6f7a, trim: 0x5c5a52, roofC: 0x5c5f5d, stair: 'se', shop: 'n', doors: [{ s: 'n', c: -4.75, w: 1.5 }, { s: 'n', c: 4.75, w: 1.5 }, { s: 'w', c: 1.5 }, { s: 'e', c: 1.6, w: 1.2 }, { s: 'n', c: 4.75, w: 1.7, f: 1, gap: true }, { s: 'n', c: -4.75, w: 1.7, f: 2, gap: true }], win: { w: 1.8, h: 1.35, sill: 0.95, gap: 4.3, sides: 'ns' }, split: true, loot: 1, use: ['shop', 'home', 'home'] });
    K.sign('언덕상회', D4.x0 + 4.8, 2.72, D4.z0, 'n', 5.2, 0.75, '#1f4f7a', '#f3ecd2', { board: true }); K.sign('재오름 이발관', 7.75, D4.y + 3.2, D4.z0 - 1.3, 'n', 3.3, 0.68, '#e8e0c6', '#23303a'); K.sign('104', D4.x0, D4.top - 3.3, 16.5, 'w', 4.2, 2.4, null, '#5a564c'); K.sign('104', D4.x1, D4.top - 3.3, 16.5, 'e', 4.2, 2.4, null, '#5a564c');
    for (const s of [[1, 7.75], [2, -1.75]]) { const y = D4.y + s[0] * 3.1; G.tex(T.concrete); K.slab(s[1], y - 0.215, D4.z0 - 0.65, 3.6, 0.2, 1.3, 0x9a968c); G.tex(T.plaster); K.box(s[1], y, D4.z0 - 1.25, 3.6, 0.95, 0.1, 0x3d6f7a); for (const k of [-1.75, 1.75]) K.box(s[1] + k, y, D4.z0 - 0.62, 0.1, 0.95, 1.2, 0x3d6f7a); }
    G.tex(T.plaster); if (!G.kit) for (let i = 0; i < 7; i++) K.quad([D4.x0 + 1.4 + i * 0.95, 2.62, D4.z0 - 0.05], [D4.x0 + 0.45 + i * 0.95, 2.62, D4.z0 - 0.05], [D4.x0 + 0.45 + i * 0.95, 2.1, D4.z0 - 1.5], [D4.x0 + 1.4 + i * 0.95, 2.1, D4.z0 - 1.5], i % 2 ? 0xd8d2be : 0x2f5d8a, true);      // 차양(새 연장통 G.kit이 있으면 가게 창 위에 알아서 달아 준다)
    K.tank(D4.x0 + 2.5, D4.top, D4.z0 + 2.4, 0.85, 1.35, 0xc0a03c); K.laundry(1.5, D4.z0 + 3, 6, true, D4.top); K.loot(-2, 18.5, D4.top, 2);
    G.tex(MET); K.box(D4.x0 + 0.9, D4.y + 0.03, D4.z0 - 0.55, 0.9, 1.75, 0.7, 0xb8412a); K.box(D4.x0 + 0.9, D4.y + 0.75, D4.z0 - 0.91, 0.7, 0.8, 0.02, 0xc9d3d6, false);       // 자판기
    G.tex(T.wood); for (const q of [[-3.6, 9.4, 0xa8834f], [-2.7, 9.7, 0x5f7d4a], [-3.3, 10.3, 0xa8834f]]) K.gb(q[0], 0, q[1], 0.75, 0.5, 0.55, q[2]); K.pyeong(9.9, 8.2, 2.4, 1.7); K.cyl(9.6, 0.45, 8.1, 0.16, 0.12, 0.22, 6, 0xb79a3a);

    /* 105동: 서쪽 절반만 서 있다. 동쪽은 무너져 돌무더기가 되었고, 그 비탈로 2층과 3층에 걸어 오를 수 있다 */
    const E = K.bld({ x: -21, z: -35, w: 14, d: 10, n: 4, h: 2.9, wall: 0x8f8a80, base: 0x6d5a4a, trim: 0x565650, roofC: 0x565856, stair: 'nw', doors: [{ s: 'w', c: 1.8 }, { s: 's', c: 3.4, w: 1.4 }, { s: 'e', c: -1.9, w: 5.4, h: 2.5, f: 1, gap: true }, { s: 'e', c: 1.4, w: 6.0, h: 2.55, f: 2, gap: true }, { s: 'e', c: 0.4, w: 7.4, h: 2.6, f: 3, gap: true }], win: { w: 1.8, h: 1.3, sill: 0.95, gap: 4.4, sides: 'sw' }, loot: 0, use: ['home', 'home', 'home', 'bare'], extras: false });
    K.loot(-17, -33, undefined, 0); K.loot(-23, -32.8, E.fy(2), 3); K.loot(-18, -33.5, E.fy(3), 3); K.loot(-24.5, -31.8, E.top, 3);
    K.sign('105', E.x0, E.top - 3.6, -35, 'w', 4.4, 2.6, null, '#3f3b34'); K.sign('105', -24.5, E.top - 3.6, E.z0, 'n', 4.4, 2.6, null, '#3f3b34');
    {
      const cells = [], cols = [0x77736a, 0x6b6864, 0x5d5a55, 0x847c6e, 0x7d6250], n = 16, s = 0.715, x1 = E.x1 + 0.02, y0 = K.g(-1.6, -35);
      const TO = [E.y + 2.9, E.y + 2.9, E.y + 5.8, E.y + 5.8], ZL = [-38.8, -36.3, -33.8, -31.3], WZ = [2.52, 2.52, 2.52, 2.52];
      for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {                 // i = 0이 건물 쪽(높은 끝)
        const k = 1 - i / n, y = y0 + (TO[j] - y0) * k + (i ? (K.r() - 0.5) * 0.06 : 0);
        cells.push([x1 + (i + 0.5) * s, ZL[j], s + 0.02, WZ[j], Math.max(y0 + 0.15, y)]);
      }
      K.pile(cells, cols, T.rock, true);
      for (const j of [0, 2]) for (let i = 0; i < n; i++) { const y = y0 + (TO[j] - y0) * (1 - i / n), x = x1 + i * s, z = ZL[j] - 1.26; K.sol(x, x + s + 0.02, y0 - 0.5, y, z, z + 5.04); K.deck(x, x + s + 0.02, z, z + 5.04, y); }      // 부딪히는 상자는 두 줄로 묶는다
      /* 비스듬히 꽂힌 판과 들보, 삐져나온 철근 */
      G.tex(T.concrete);
      K.beam(E.x1 + 0.6, E.y + 5.2, -32.2, E.x1 + 6.4, 1.6, -30.6, 1.5, 0x8d897f, 0.2); K.beam(E.x1 + 1.5, 3.9, -38.6, E.x1 + 6.8, 1.0, -39.6, 1.7, 0x98836a, 0.2); K.beam(E.x1 + 3.2, 3.2, -35.4, E.x1 + 8.6, 1.9, -34.6, 0.4, 0x847f75); K.beam(E.x1 + 7.2, 0.6, -31.2, E.x1 + 9.4, 3.4, -30.7, 0.38, 0x847f75);
      for (const f of [2, 3, 4]) { const w = [0, 0, 2.6, 1.7, 1.1][f], y = E.y + f * 2.9; K.slab(E.x1 + w / 2 + (f > 3 ? 0.13 : 0.07), y - 0.235, -38.6 + (f === 2 ? 0 : 1), w, 0.22, f === 4 ? 6.5 : 3.4, 0x8a857a, 0x7d786e); if (f > 2) K.slab(E.x1 + w * 0.3 + (f > 3 ? 0.13 : 0.07), y - 0.235, -32.2, w * 0.6, 0.22, 3.2, 0x8a857a, 0x7d786e); }      // 끊긴 층바닥
      G.tex(MET); for (let i = 0; i < 12; i++) { const f = 2 + (i % 3), y = E.y + f * 2.9 - 0.1, z = -39.4 + i * 0.75; K.beam(E.x1 + 0.2, y, z, E.x1 + 1.2 + K.r() * 1.6, y - 0.2 + K.r() * 0.7, z + (K.r() - 0.5) * 0.7, 0.035, 0x5a3a28); }
      G.tex(T.plaster); K.box(-9.5, 0, -40.2, 9, 2.1, 0.28, 0x8f8a80); K.box(-12.4, 2.1, -40.2, 3.2, 1.5, 0.28, 0x8f8a80); K.box(-6.2, 0, -29.9, 3.4, 1.3, 0.28, 0x8f8a80); K.box(-10.4, 0, -29.9, 2.4, 2.4, 0.28, 0x8f8a80);       // 남은 벽 토막
      K.foot(E.x1, E.x1 + n * s, -40.4, -29.8); K.loot(-8.2, -37.5, undefined, 2);
      for (const q of [[-1.6, -31, 1.8, 0.6], [-3, -41, 2.4, 0.8], [-29.5, -31, 1.7, 0.6]]) K.ash(q[0], q[1], q[2], q[3]);
    }

    /* 가운뎃마당: 놀이터와 빨랫줄(101동과 105동 사이) */
    G.tex(MET);
    for (const s of [-1.9, 1.9]) for (const k of [-0.8, 0.8]) K.beam(-27.5 + s, 0, -23.6 + k, -27.5 + s, 2.5, -23.6, 0.09, 0x3a6a9a); K.beam(-29.5, 2.5, -23.6, -25.5, 2.5, -23.6, 0.1, 0x3a6a9a);      // 그네
    for (const s of [-0.9, 0.9]) { for (const k of [-0.22, 0.22]) K.beam(-27.5 + s + k, 2.45, -23.6, -27.5 + s + k, 0.5, -23.6 + (s > 0 ? 0.3 : 0), 0.025, 0x8f9a9c); K.box(-27.5 + s, 0.46, -23.6 + (s > 0 ? 0.3 : 0), 0.5, 0.05, 0.22, 0x9a7549, false); }
    G.tex(T.concrete); K.slab(-18.6, 1.55, -23.6, 1.8, 0.15, 1.8, 0xb59a3a); for (const a of [-0.8, 0.8]) for (const b of [-0.8, 0.8]) K.box(-18.6 + a, 0, -23.6 + b, 0.12, a < 0 ? 2.6 : 1.55, 0.12, 0x3a6a9a, false);      // 미끄럼틀
    for (let i = 0; i < 4; i++) K.box(-20.1 + i * 0.3 - 0.0, 0, -23.6, 0.3, 0.34 * (i + 1), 1.2, 0x8f8b80); K.box(-18.6, 1.7, -24.45, 1.8, 0.7, 0.08, 0x3a6a9a); K.box(-18.6, 1.7, -22.75, 1.8, 0.7, 0.08, 0x3a6a9a);
    G.tex(MET); K.quad([-17.7, 1.68, -24.1], [-17.7, 1.68, -23.1], [-14.9, 0.3, -23.1], [-14.9, 0.3, -24.1], 0xa9b2b5, true); for (let i = 0; i < 4; i++) K.sol(-17.7 + i * 0.7, -17 + i * 0.7, 0, 1.45 - i * 0.36, -24.15, -23.05); for (const z of [-24.13, -23.07]) K.beam(-17.7, 1.8, z, -14.9, 0.42, z, 0.08, 0xc2a24a);
    G.tex(T.stone); for (const q of [[-10.6, -25.4, 4.4, 0.3], [-10.6, -21.6, 4.4, 0.3], [-12.65, -23.5, 0.3, 3.5], [-8.55, -23.5, 0.3, 3.5]]) K.box(q[0], -0.1, q[1], q[2], 0.45, q[3], 0x7a766c);       // 모래밭
    G.tex(T.concrete); for (const q of [[-23.6, -26.6], [-22.1, -26.6]]) { K.box(q[0], 0, q[1] - 0.62, 1.3, 1.45, 0.16, 0x9a968c); K.box(q[0], 0, q[1] + 0.62, 1.3, 1.45, 0.16, 0x9a968c); K.slab(q[0], 1.45, q[1], 1.3, 0.16, 1.4, 0xa39e92); }      // 기어드는 콘크리트 굴
    K.laundry(-12.5, -28.2, 6.5, true); K.laundry(-5.2, -24.5, 5.5, false); K.bench(-15.6, -20.2, true); K.bench(-24.8, -20.2, true); K.lamp(-7.2, -19.4, 0, -1); K.pyeong(-3.4, -18.6, 2.2, 1.6);
    for (const q of [['broad', -30.5, -20.8, 1.1], ['broad', -7.6, -27.0, 0.95], ['broad', -1.4, -13.6, 0.9], ['dead', -31, -28, 0.9]]) K.plant(q[0], q[1], q[2], q[3]);
    for (const q of [[-33.6, -11, 3.4, false], [-21.7, -7.2, 4.6, true], [-28.6, -7.2, 4, true]]) K.hedge(q[0], q[1], q[2], q[3]);
    K.planter(-11.2, -7.3, 3.4, 0.9); K.crate(-32.6, -25.8, 1.05); K.dumpster(-8.6, -6.4, true);

    /* 주차장과 차고(102동 동쪽) */
    K.wreck(23.6, -9.4, false, 0x8c8f8a); K.wreck(26.8, -9.0, false, 0x3f5f7d); K.wreck(33.4, -9.6, false, 0xb39a56, 'van'); K.wreck(29.6, -18.6, true, 0x6a3f34); K.wreck(23.4, -17.6, false, 0x9aa3a5);
    const GR = K.bld({ x: 29, z: -26, w: 14, d: 6, n: 1, h: 2.7, wall: 0x9b948a, base: 0x7d776d, trim: 0x55544e, roofC: 0x5f625f, stair: false, win: false, parapet: 0.35, doors: [{ s: 's', c: -4.6, w: 3, h: 2.3 }, { s: 's', c: 0, w: 3, h: 2.3 }, { s: 's', c: 4.6, w: 3, h: 2.3 }], canopy: false, loot: 0, furnish: false, use: 'store' });
    G.tex(T.concrete); for (const c of [-2.3, 2.3]) K.box(29 + c, GR.y, -26, 0.16, 2.48, 5.5, 0x8d877c); K.sign('차고 1  차고 2  차고 3', 29, GR.y + 2.33, GR.z1 + 0.05, 's', 11, 0.36, null, '#e9e2cc');
    { const q = G.indoor(true); K.t(T.wood); K.box(24.1, GR.y, -28.3, 3.4, 0.9, 0.7, 0x7a5f40); K.box(29, GR.y, -28.4, 3.4, 1.8, 0.5, 0x6a6e6c); K.t(T.rock); for (let i = 0; i < 4; i++) K.cyl(34.9, GR.y + i * 0.22, -28.1, 0.36, 0.36, 0.2, 9, 0x1f2021); K.sol(34.55, 35.25, GR.y, GR.y + 0.9, -28.45, -27.75); G.indoor(q); }
    K.loot(29.3, -25.6, undefined, 2); K.dumpster(37.4, -27.6, false, 0x4a5a3a); K.barrel(37.6, -23.6, 0x9a4a30); K.barrel(38.3, -23.2, 0x3a6a8a); K.crate(38.9, -20, 1.2); K.crate(38.7, -18.7, 0.9);
    G.tex(T.stone); K.stone(22.4, -4.8, 6, true, 0x8f8b80, 0.8); K.stone(33, -4.6, 7, true, 0x8f8b80, 0.8); K.lamp(21.4, -14.4, 1, 0); K.hedge(41.6, -13, 8, false);
    K.car(37.3, -10.6, 0); K.car(18.8, 6.2, 1.57);

    /* 101동 앞길에 멈춰 선 마을버스, 분리수거장, 103동 뒷마당 */
    K.bus(-15.5, -2.7, 0xb9b19a, 0x2f5d8a); K.sign('마을 12  언덕 아파트 ↔ 재오름', -15.5, K.g(-15.5, -2.7) + 2.14, -1.44, 's', 5.6, 0.26, null, '#f2ead2');
    G.tex(T.concrete); K.box(-28.6, -0.3, 0.6, 5.2, 1.75, 0.22, 0x9b948a); K.box(-31.1, -0.3, 2.0, 0.22, 1.75, 2.6, 0x9b948a); K.box(-28.6, -0.3, 2.0, 0.18, 1.45, 2.4, 0x8d877c); K.dumpster(-29.9, 1.6, true); K.dumpster(-27.0, 1.6, true, 0x7a6234); K.sign('분리수거장', -28.6, 0.75, 0.71, 's', 2.4, 0.5, '#d9d2ba', '#2f3a3d'); K.bags(-24.6, 5.2, 3.1, false); K.loot(-29.9, 3.0);
    G.tex(T.stone); K.stone(37.4, 12, 7, false, 0x8f8b80, 0.95); K.laundry(35.4, 22.4, 5, false); K.jars(34.0, 16.6, 5); K.gas(8.4, D4.z1 + 0.3, true); K.gas(-4.6, D4.z1 + 0.3, true); K.jars(D4.x1 - 1.7, D4.z0 + 1.5, 5, D4.top); K.jars(-25.4, -19.0, 4);

    /* 버스 정류장과 알림판(길 북쪽) */
    G.tex(MET); for (const x of [6.4, 9.4]) K.box(x, 0, -6.9, 0.09, 2.4, 0.09, 0x4f5f66, false); G.tex(T.ribbed); K.box(7.9, 0, -7.1, 3.4, 2.2, 0.08, 0x6f8790); K.slab(7.9, 2.35, -6.5, 3.8, 0.1, 1.6, 0x3d5560); K.bench(7.9, -6.7, true); K.sign('언덕 아파트 앞', 7.9, 1.75, -7.06, 's', 2.6, 0.42, '#24496b', '#f4eed8');
    G.tex(T.wood); K.box(-2.9, 0, -6.6, 0.1, 1.9, 0.1, 0x5a4632, false); K.box(-0.9, 0, -6.6, 0.1, 1.9, 0.1, 0x5a4632, false); K.box(-1.9, 0.8, -6.6, 2.2, 1.1, 0.08, 0x7a5f40); K.sign('대피 안내\n차고 앞으로 모이세요', -1.9, 0.86, -6.56, 's', 2.0, 0.95, '#ded6bf', '#2a2f36');

    /* 농구 마당(104동과 103동 사이) */
    G.tex(MET); K.box(18, 0, 26.2, 0.16, 3.2, 0.16, 0x4f5f66); K.box(18, 2.7, 25.6, 1.8, 1.1, 0.08, 0xcfcabd); K.box(18, 2.75, 25.25, 0.5, 0.05, 0.5, 0xb8582a, false); K.lamp(14.4, 26.6, 0, -1);
    K.fence(13.4, 27.6, 22.6, 27.6, 1.9, 0x5d6d68, [2]); K.bench(14.2, 18, false); K.stone(20.8, 8.4, 6, false, 0x8f8b80, 0.9); K.planter(16.8, 9.2, 2.6, 0.9); K.barrel(21.9, 26.6, 0x3a6a8a); K.crate(15, 23.4, 1.1, true); K.wreck(17.8, 14.6, true, 0x55656a);
    G.tex(MET); K.box(13.9, 0, 13.2, 1.1, 1.7, 1.6, 0x6f7d72); K.sign('위험 고압', 14.45, 0.95, 13.2, 'e', 0.9, 0.32, '#d8b23a', '#1c1c1c');

    /* 보일러실: 굴뚝과 석탄 더미, 땅 위를 지나는 난방관 */
    const BO = K.bld({ x: -18.5, z: 28.4, w: 12, d: 9.5, n: 1, h: 4.6, wall: 0xa56e56, base: 0x85564a, trim: 0x57524a, tex: T.stone, roof: 'shed', roofC: 0x4d5355, stair: false, doors: [{ s: 'n', c: 2.6, w: 2.6, h: 2.9 }, { s: 'e', c: -1.5 }], win: { w: 1.6, h: 1.5, sill: 1.9, gap: 3.8, sides: 'nsw' }, loot: 2, use: 'work', chimney: false });
    K.sign('보일러실', -21.8, BO.y + 3.35, BO.z0, 'n', 2.6, 0.55, '#d9d2ba', '#3a2a22', { board: true });
    { const q = G.indoor(true); G.tex(MET); for (const x of [-22.1, -19.1]) { K.cyl(x, BO.fy(0) + 0.2, 30.8, 1.05, 1.05, 2.1, 9, 0x5d5148); K.cyl(x, BO.fy(0) + 2.3, 30.8, 0.3, 0.3, 1.6, 6, 0x4a4643); K.sol(x - 0.9, x + 0.9, BO.fy(0), BO.fy(0) + 2.3, 29.9, 31.7); K.box(x, BO.fy(0) + 0.5, 29.7, 0.7, 0.6, 0.12, 0x2a2624, false); } G.indoor(q); }
    G.tex(T.stone); K.box(-10.2, -0.4, 32.2, 3.2, 1.8, 3.2, 0x6b4234); { const g = 1.4; K.cyl(-10.2, g, 32.2, 1.28, 0.86, 21, 10, 0x9a5a44); G.tex(T.plaster); K.cyl(-10.2, g + 15, 32.2, 1.02, 0.98, 1.4, 10, 0xd4cfc2); K.cyl(-10.2, g + 17.8, 32.2, 0.97, 0.93, 1.4, 10, 0xd4cfc2); G.tex(T.concrete); K.cyl(-10.2, g + 20.9, 32.2, 1.0, 1.05, 0.5, 10, 0x57524c); K.sol(-11.2, -9.2, g, g + 21, 31.2, 33.2); }
    G.tex(T.concrete); K.box(-29.2, -0.4, 29.4, 0.3, 1.9, 5.6, 0x837d72); K.box(-31.6, -0.4, 32.3, 4.8, 1.9, 0.3, 0x837d72); G.tex(T.rock); K.cyl(-31.2, K.g(-31.2, 29.6) - 0.1, 29.6, 1.9, 0.3, 1.3, 7, 0x242424); K.sol(-32.2, -30.2, 0, 1.0, 28.7, 30.6);
    G.tex(MET); for (const z of [28.6, 29.5]) { K.box(-9.35, 0.42, z, 6.4, 0.5, 0.5, 0x9aa09c); for (const x of [-12.0, -7.2]) K.box(x, 0, z, 0.2, 0.45, 0.6, 0x77736a, false); } K.box(-6.35, 0.42, 26.45, 0.5, 0.5, 6.6, 0x9aa09c); K.box(-6.35, 0.42, 23.0, 0.5, 2.9, 0.5, 0x9aa09c); K.box(-6.35, 2.85, 21.9, 0.5, 0.5, 2.2, 0x9aa09c, false);
    K.barrel(-11.6, 23.4, 0x9a4a30); K.barrel(-11.0, 23.9, 0x5a5f60); K.wreck(-31.4, 25.4, false, 0x5b6c4e, 'van'); K.crate(-25.6, 23.2, 1.05); K.crate(-25.5, 24.2, 0.8);

    /* 언덕: 층층이 쌓은 텃밭과 돌층계, 꼭대기의 물탱크 탑 */
    K.plat(-3, 43.2, 20, 5.6, 1.75, 0x6e685c, T.stone); K.plat(-6, 49, 17, 6, 3.35, 0x6e685c, T.stone);
    K.steps(-1, 40.4 - 0.34 * 6, 's', 0.2, 1.75, 1.8, 0x857f74); K.steps(-11, 46.0 - 0.34 * 7, 's', 1.75, 3.35, 1.6, 0x857f74);
    G.tex(T.dirt); for (const q of [[-9.4, 42.4, 4.6, 2.6], [4.0, 43.0, 4.4, 3.4]]) K.box(q[0], 1.72, q[1], q[2], 0.16, q[3], 0x4d3f31, false); K.box(-1.6, 3.32, 49.4, 5.6, 0.16, 3.4, 0x4d3f31, false);
    G.tex(T.stone); K.box(-9.4, 1.75, 40.65, 6.6, 0.55, 0.4, 0x77715f); K.box(4.4, 1.75, 40.65, 5, 0.55, 0.4, 0x77715f); K.box(-3.4, 3.35, 46.25, 11, 0.6, 0.4, 0x77715f);
    for (let i = 0; i < 9; i++) K.plant('crop', -11 + i * 0.45, 41.8 + (i % 3) * 0.7, 1); for (let i = 0; i < 9; i++) K.plant('crop', 2.4 + i * 0.4, 42 + (i % 4) * 0.7, 1);
    K.crate(6.4, 44.6, 0.9); G.tex(T.wood); K.box(-12.9, 1.75, 44.8, 1.2, 0.9, 1.4, 0x7a5f40); K.loot(0.8, 43.6); 
    const wx = -15.5, wz = 57, wy = K.g(wx, wz), LEG = 0x5f6a6d;
    G.tex(MET);
    for (const a of [-2.4, 2.4]) for (const b of [-2.4, 2.4]) { K.box(wx + a, wy - 1.2, wz + b, 0.7, 1.5, 0.7, 0x857f74); K.beam(wx + a, wy + 0.2, wz + b, wx + a * 0.86, wy + 10, wz + b * 0.86, 0.3, LEG); K.sol(wx + a - 0.2, wx + a + 0.2, wy, wy + 10, wz + b - 0.2, wz + b + 0.2); }
    for (const h of [3.4, 6.7]) for (const s of [-2.25, 2.25]) { K.beam(wx - 2.25, wy + h, wz + s, wx + 2.25, wy + h, wz + s, 0.16, LEG); K.beam(wx + s, wy + h, wz - 2.25, wx + s, wy + h, wz + 2.25, 0.16, LEG); }
    for (const s of [-2.2, 2.2]) for (const h of [0.3, 3.5, 6.8]) { K.beam(wx - 2.2, wy + h, wz + s, wx + 2.2, wy + h + 3.1, wz + s, 0.07, LEG); K.beam(wx + s, wy + h + 3.1, wz - 2.2, wx + s, wy + h, wz + 2.2, 0.07, LEG); }
    G.tex(T.concrete); K.slab(wx, wy + 10, wz, 7.6, 0.25, 7.6, 0x7a7f7e, 0x5d605f); K.rail(wx - 3.7, wz - 3.7, wx + 3.7, wz - 3.7, wy + 10.25, LEG, 0.9, 3.7); K.rail(wx - 3.7, wz + 3.7, wx + 3.7, wz + 3.7, wy + 10.25, LEG, 0.9, 3.7); K.rail(wx - 3.7, wz - 3.7, wx - 3.7, wz + 3.7, wy + 10.25, LEG, 0.9, 3.7); K.rail(wx + 3.7, wz - 3.7, wx + 3.7, wz + 3.7, wy + 10.25, LEG, 0.9, 3.7);
    G.tex(MET); K.cyl(wx, wy + 10.25, wz, 3, 3, 4.6, 14, 0x9fb0b5); K.cyl(wx, wy + 13.2, wz, 3.03, 3.03, 0.7, 14, 0x2f5d8a); K.cyl(wx, wy + 14.85, wz, 3.2, 0.3, 1.5, 14, 0x4f5f66); K.sol(wx - 2.4, wx + 2.4, wy + 10.25, wy + 15, wz - 2.4, wz + 2.4); K.cyl(wx, wy, wz, 0.22, 0.22, 10, 7, 0x8a9294);
    K.sign('언덕 아파트', wx, wy + 11.0, wz - 3.0, 'n', 5, 1.4, '#cfd6d6', '#1f3d57'); G.tex(T.stone); K.box(wx + 0.9, wy - 0.6, wz + 0.6, 2.4, 1.6, 1.6, 0x7a766c); K.loot(wx - 1.1, wz - 0.9, undefined, 2);
    K.bags(-19.2, 53.2, 3.7, true); for (const q of [['pine', -24, 50, 1], ['pine', 4, 55, 1.1], ['pine', -9, 62, 0.9], ['broad', 12, 47, 0.8]]) K.plant(q[0], q[1], q[2], q[3]);

    /* 남서쪽 들머리: 돌에 새긴 이름과 관리 초소 */
    G.tex(T.stone); K.gb(-37.5, -0.3, 27.4, 0.8, 1.9, 5.4, 0x5d5a55); K.sign('언덕\n아파트', -37.1, K.g(-37.5, 27.4) + 0.25, 27.4, 'e', 2.6, 1.2, null, '#e6dfca', { ppm: 80 }); K.sign('언덕 아파트', -37.9, K.g(-37.5, 27.4) + 0.4, 27.4, 'w', 4.4, 0.8, null, '#e6dfca', { ppm: 80 });
    K.booth(-37.6, 10.4, 0xc9c0a6, 0x3d5560); G.tex(MET); K.gb(-35.4, 0, 12.8, 0.2, 1.1, 0.2, 0x4a4f52);
    K.lamp(-9.5, 9.4, 0, -1); K.lamp(24, 5.2, 0, -1); for (const q of [[A.x0 - 1.2, -9, 1.5, 0.5], [21, -33.6, 1.8, 0.6], [33.6, 29.4, 1.6, 0.5], [13.6, 21.8, 1.2, 0.4], [-27, 36, 1.8, 0.6]]) K.ash(q[0], q[1], q[2], q[3]);
    void ASH; G.tex(prev);
  });
  G.on('groundmask', (g, V, k) => {
    const P = G.poiById.apt; if (!P) return;
    const R = (x, z, w, d, c, b) => { if (b) g.filter = 'blur(' + (b * k).toFixed(1) + 'px)'; g.fillStyle = c; g.fillRect(V(P.x + x - w / 2), V(P.z + z - d / 2), w * k, d * k); g.filter = 'none'; };
    R(31, -15, 20, 20, 'rgb(0,0,235)', 0); R(3, 7.5, 21, 7, 'rgb(0,0,235)', 0); R(18, 17, 8, 18, 'rgb(0,0,235)', 0); R(-28.6, 2.4, 6, 4, 'rgb(0,0,235)', 0); R(-3, 43.4, 18, 4, 'rgb(0,0,80)', 0.8);
  });
})();
