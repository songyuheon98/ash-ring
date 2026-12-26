/* 잿빛 고리 · places11 — 장소 짓는 연장(1/2)과 옛 활주로.
   G.kit11(P)는 장소 한가운데를 원점으로 하는 연장 한 벌을 준다: 상자, 둥근 통, 아치 지붕, 차, 컨테이너, 방호벽, 난간, 바깥 층계, 글씨 간판과 바닥 칠.
   글씨와 바닥 칠은 그림 한 장(1024²)에 모아 장소마다 메시 하나로 그린다. 컨테이너 야적장·천문대·물새 섬은 places11b.js에 있다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX;
  const DIR = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] };
  const IRON = 0x3a4045, STEEL = 0x7d8488, CONC = 0x9a978e, WOOD = 0x8a6a48, RUBBER = 0x1f2124, SAND = 0x9a8a62;

  /* 바닥 그림 거들기: pave는 화소에 딱 맞춘 네모(가장자리가 번지면 셰이더가 밭고랑으로 읽는다), feet는 지도에 칠한 포장 위로 건물 자리를 다시 그린다 */
  G.pave11 = (g, P, k, x0, x1, z0, z1, c) => { const a = Math.round(P(x0)), b = Math.round(P(z0)); g.filter = 'none'; g.fillStyle = c; g.fillRect(a, b, Math.max(1, Math.round(P(x1)) - a), Math.max(1, Math.round(P(z1)) - b)); };
  G.feet11 = (g, M, k, A, hx, hz) => { g.fillStyle = '#1f2a30'; for (const f of G.footprints) { const x = (f.x0 + f.x1) / 2 - A.x, z = (f.z0 + f.z1) / 2 - A.z; if (Math.abs(x) < hx && Math.abs(z) < hz) g.fillRect(M(f.x0), M(f.z0), (f.x1 - f.x0) * k, (f.z1 - f.z0) * k); } };

  /* ── 무늬 두 장 더 ── 매끈하게 칠한 철판(비행기·차·들보)과 모래주머니. 텍스처 배열 끝에 덧붙이므로 다른 무늬의 차례는 그대로다 */
  (function () {
    const X = G._tex; if (!X) { T.sheet11 = T.roof; T.sack11 = T.stone; return; }
    const S = X.S, K = '34,30,26', W = '255,252,244';
    T.sheet11 = X.draw.length; X.draw.push((g) => {           // 철판: 2 m마다 이음매와 못대가리, 옅은 때와 긁힌 자국, 이음매에서 흘러내린 녹물
      const r = G.mulberry(1187);
      X.base(g, 188, 9, [1, 1, 1]); X.blotch(g, 14, 24, 80, K, 0.09); X.blotch(g, 10, 20, 60, W, 0.09); X.strokes(g, 46, 26, 1, 0.3, 2.6, 0.75, 0.2);
      const seam = (x, y, w, h) => { g.fillStyle = 'rgba(20,18,16,0.34)'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,252,244,0.2)'; g.fillRect(x + (h > w ? w : 0), y + (h > w ? 0 : h), h > w ? 1 : w, h > w ? h : 1); };
      seam(0, 0, 1.6, S); seam(0, 128, S, 1.6); seam(128, 0, 1.6, 128);
      const dot = (x, y) => { g.fillStyle = 'rgba(20,18,16,0.3)'; g.fillRect(x, y + 1, 2, 2); g.fillStyle = 'rgba(255,252,244,0.34)'; g.fillRect(x, y, 2, 1.4); };
      for (let i = 0; i < 16; i++) { dot(5, i * 16 + 7); dot(i * 16 + 7, 133); if (i < 8) dot(133, i * 16 + 7); }
      for (let i = 0; i < 12; i++) { const x = r() * S, l = 14 + r() * 44, q = g.createLinearGradient(0, 130, 0, 130 + l); q.addColorStop(0, 'rgba(120,66,34,0.3)'); q.addColorStop(1, 'rgba(120,66,34,0)'); g.fillStyle = q; g.fillRect(x, 130, 1.4 + r() * 3, l); }
      X.blotch(g, 5, 4, 13, '120,62,30', 0.26);
    });
    T.sack11 = X.draw.length; X.draw.push((g) => {            // 모래주머니: 한 줄 17 cm, 벽돌처럼 어긋나게
      const r = G.mulberry(1193), H = S / 12, L = S / 4; g.fillStyle = 'rgb(52,48,42)'; g.fillRect(0, 0, S, S);
      for (let j = 0; j < 12; j++) for (let i = -1; i < 5; i++) {
        const x = (i + (j % 2) * 0.5) * L + 1, y = j * H + 0.6, v = 172 + ((i + 4) % 4 * 37 + j * 23) % 40, q = g.createLinearGradient(0, y, 0, y + H);
        q.addColorStop(0, 'rgb(' + (v + 26) + ',' + (v + 24) + ',' + (v + 18) + ')'); q.addColorStop(0.55, 'rgb(' + v + ',' + (v - 2) + ',' + (v - 6) + ')'); q.addColorStop(1, 'rgb(' + (v - 78) + ',' + (v - 80) + ',' + (v - 82) + ')');
        g.fillStyle = q; const w = L - 2, h = H - 1.2, c = 7; g.beginPath(); g.moveTo(x + c, y); g.lineTo(x + w - c, y); g.quadraticCurveTo(x + w, y + 1, x + w, y + h / 2); g.quadraticCurveTo(x + w, y + h, x + w - c, y + h); g.lineTo(x + c, y + h); g.quadraticCurveTo(x, y + h, x, y + h / 2); g.quadraticCurveTo(x, y + 1, x + c, y); g.fill();
        g.fillStyle = 'rgba(40,34,26,0.35)'; g.fillRect(x + 4, y + 3, 1.2, h - 6);
      }
      for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,34,26,0.16)' : 'rgba(255,250,236,0.14)'; g.fillRect(r() * S, r() * S, 3, 1); }
      X.blotch(g, 14, 10, 40, K, 0.14);
    });
  })();

  /* ── 글씨와 칠 ── 목록만 모아 두고, 다 지은 뒤('init')에 그림과 메시를 만든다. 땅과 벽에 바짝 붙어도 어른거리지 않게 깊이를 조금 당긴다 */
  const decals = (G.decals11 = []);                          // {id 장소, k 그림 열쇠, p 네 귀퉁이(왼위·왼아래·오른아래·오른위), c 미리보기 색}
  const cells = new Map();                                   // 그림 열쇠 → {w, h, draw}
  const cellOf = (key, w, h, draw) => { if (!cells.has(key)) cells.set(key, { w: w, h: h, draw: draw }); return key; };
  /* 낡은 칠: 군데군데 벗겨 낸다 */
  function wear(g, w, h, seed, k) {
    const r = G.mulberry(seed);
    g.save(); g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < w * h * 0.0016 * k + 6; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.25 + r() * 0.6).toFixed(2) + ')'; const s = 0.6 + r() * r() * 7; g.beginPath(); g.ellipse(r() * w, r() * h, s, s * (0.3 + r() * 0.7), r() * 3, 0, 7); g.fill(); }
    g.restore();
  }
  const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  function drawSign(o) {
    return (g, w, h) => {
      if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
      if (o.stripe) { g.save(); g.beginPath(); g.rect(0, h * 0.84, w, h * 0.16); g.clip(); g.fillStyle = o.stripe; for (let x = -h; x < w; x += h * 0.22) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h * 0.11, h); g.lineTo(x + h * 0.27, h * 0.84); g.lineTo(x + h * 0.16, h * 0.84); g.fill(); } g.restore(); }
      if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = Math.max(1.5, h * 0.05); g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); }
      const L = o.t.split('\n'), usable = h * (o.stripe ? 0.8 : 1), s0 = Math.min((usable * (o.edge ? 0.74 : 0.86)) / L.length, 200);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.fg || '#fff';
      L.forEach((s, i) => { let z = s0 * (i && o.sub ? o.sub : 1); g.font = '800 ' + z + 'px ' + FONT; const m = g.measureText(s).width; if (m > w * 0.9) { z *= (w * 0.9) / m; g.font = '800 ' + z + 'px ' + FONT; } g.fillText(s, w / 2, usable * ((i + 0.5) / L.length) + z * 0.04); });
      if (o.wear !== 0) wear(g, w, h, 77 + w * 3 + o.t.length * 131, o.wear || 1);
    };
  }
  const PAINT = {
    white: [64, 64, (g, w, h) => { g.fillStyle = 'rgba(232,230,220,0.9)'; g.fillRect(0, 0, w, h); wear(g, w, h, 11, 5); }],
    yellow: [64, 64, (g, w, h) => { g.fillStyle = 'rgba(232,186,60,0.9)'; g.fillRect(0, 0, w, h); wear(g, w, h, 12, 4); }],
    hazard: [128, 32, (g, w, h) => { g.fillStyle = '#e2b53c'; g.fillRect(0, 0, w, h); g.fillStyle = '#20211f'; for (let x = -32; x < w; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 48, 0); g.lineTo(x + 32, 0); g.fill(); } wear(g, w, h, 13, 3); }],
    checker: [128, 64, (g, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#d9742b' : '#ece8dc'; g.fillRect(i * 16, j * 16, 16, 16); } wear(g, w, h, 14, 2); }],
    crack: [192, 192, (g, w, h) => {
      const r = G.mulberry(15); g.strokeStyle = 'rgba(24,22,20,0.75)'; g.lineCap = 'round';
      for (let i = 0; i < 7; i++) { let x = w / 2, y = h / 2, a = i * 0.9 + r() * 0.6; g.lineWidth = 2.6; for (let k = 0; k < 9; k++) { const x1 = x + Math.cos(a) * 11, y1 = y + Math.sin(a) * 11; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); if (r() < 0.4) { const b = a + (r() < 0.5 ? 1 : -1); g.save(); g.lineWidth = 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + Math.cos(b) * 13, y1 + Math.sin(b) * 13); g.stroke(); g.restore(); } x = x1; y = y1; a += (r() - 0.5) * 1.1; g.lineWidth *= 0.86; } }
      g.fillStyle = 'rgba(70,84,44,0.5)'; for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = r() * 40; g.beginPath(); g.arc(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 1 + r() * 4, 0, 7); g.fill(); }
    }],
    tar: [96, 96, (g, w, h) => { const r = G.mulberry(16); g.fillStyle = 'rgba(26,25,24,0.55)'; g.fillRect(6, 10, w - 12, h - 20); wear(g, w, h, 17, 2); g.strokeStyle = 'rgba(14,13,12,0.6)'; g.lineWidth = 3; g.strokeRect(6, 10, w - 12, h - 20); void r; }],
    skid: [256, 24, (g, w, h) => { const r = G.mulberry(18); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(20,18,17,' + (0.05 + r() * 0.12).toFixed(2) + ')'; const x = r() * w * 0.7; g.fillRect(x, 2 + r() * (h - 8), 30 + r() * (w - x - 30), 2 + r() * 4); } }],
    oil: [96, 96, (g, w, h) => { const r = G.mulberry(19); for (let i = 0; i < 22; i++) { const x = w / 2 + (r() - 0.5) * w * 0.6, y = h / 2 + (r() - 0.5) * h * 0.6, s = 4 + r() * 16, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(18,16,14,0.4)'); q.addColorStop(1, 'rgba(18,16,14,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } }],
    glass: [128, 128, (g, w, h) => { g.fillStyle = 'rgba(176,206,216,0.26)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(20, h); g.lineTo(70, 0); g.lineTo(96, 0); g.lineTo(46, h); g.fill(); g.fillStyle = 'rgba(120,112,96,0.35)'; g.fillRect(0, h - 10, w, 10); }],
    shard: [128, 128, (g, w, h) => { g.fillStyle = 'rgba(186,214,222,0.34)'; for (const q of [[0, 0, 60, 0, 0, 44], [w, 0, w, 70, 88, 0], [0, h, 0, 74, 40, h], [w, h, 74, h, w, 92], [40, h, 52, 96, 66, h]]) { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.lineTo(q[4], q[5]); g.fill(); } }],
    arrow: [64, 128, (g, w, h) => { g.fillStyle = 'rgba(232,230,220,0.9)'; g.beginPath(); g.moveTo(32, 4); g.lineTo(60, 50); g.lineTo(42, 50); g.lineTo(42, 124); g.lineTo(22, 124); g.lineTo(22, 50); g.lineTo(4, 50); g.fill(); wear(g, w, h, 20, 4); }]
  };
  const PREV = { white: 0xe8e6dc, yellow: 0xe8ba3c, hazard: 0xa08030, checker: 0xe0a070, crack: 0x4a4844, tar: 0x3a3836, skid: 0x4a4744, oil: 0x3a3630, glass: 0x9fb8c0, shard: 0x9fb8c0, arrow: 0xe8e6dc };
  G.on('init', function () {
    if (!decals.length) return;
    /* 칸을 1024 너비에 줄줄이 채운다(높은 것부터) */
    const L = [...cells.entries()].map((e) => ({ k: e[0], w: e[1].w, h: e[1].h, draw: e[1].draw })).sort((a, b) => b.h - a.h || b.w - a.w), S = 1024;
    let k = 1, H = 0;
    for (let tries = 0; tries < 12; tries++) {
      let x = 0, y = 0, row = 0;
      for (const c of L) { c.W = Math.max(4, Math.min(S - 4, Math.round(c.w * k))); c.H = Math.max(4, Math.round(c.h * k)); if (x + c.W + 4 > S) { x = 0; y += row + 4; row = 0; } c.x = x + 2; c.y = y + 2; x += c.W + 4; row = Math.max(row, c.H); }
      H = y + row + 4; if (H <= S) break; k *= 0.94;
    }
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), at = new Map(); cv.width = cv.height = S;
    for (const c of L) at.set(c.k, c);
    const paint = (c) => { g.save(); g.beginPath(); g.rect(c.x, c.y, c.W, c.H); g.clip(); g.translate(c.x, c.y); g.scale(c.W / c.w, c.H / c.h); const one = document.createElement('canvas'), q = one.getContext('2d'); one.width = c.w; one.height = c.h; c.draw(q, c.w, c.h); g.drawImage(one, 0, 0); g.restore(); };
    const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = G.isQuest ? 2 : 8;
    G.late(function* () { for (const c of L) { paint(c); yield; } tex.needsUpdate = true; });
    const mat = G.cloudify(new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -6, alphaTest: 0.02 }));
    const by = {};
    for (const d of decals) (by[d.id] = by[d.id] || []).push(d);
    for (const id in by) {
      const pos = [], uv = [];
      for (const d of by[id]) {
        const c = at.get(d.k), u0 = (c.x + 0.5) / S, u1 = (c.x + c.W - 0.5) / S, v1 = 1 - (c.y + 0.5) / S, v0 = 1 - (c.y + c.H - 0.5) / S, p = d.p, q = [[u0, v1], [u0, v0], [u1, v0], [u1, v1]];
        for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(p[i][0], p[i][1], p[i][2]); uv.push(q[i][0], q[i][1]); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'decal11:' + id; G.scene.add(m);
    }
  });

  /* ── 연장 한 벌 ── 좌표는 모두 장소 한가운데(P)에서 잰 값, 높이는 다진 땅(P.y)에서 잰 값 */
  G.kit11 = function (P) {
    const X = P.x, Z = P.z, Y = P.y, K = { X: X, Y: Y, Z: Z, r: G.mulberry(Math.round(X * 7 + Z * 13) ^ 0x51ab) };
    K.gy = (x, z) => G.heightAt(X + x, Z + z) - Y;           // 그 자리 땅의 높이(다진 땅이 0)
    /* 상자: y는 밑면 */
    K.b = (x, y, z, sx, sy, sz, c, s) => G.box(X + x, Y + y + sy / 2, Z + z, sx, sy, sz, c, s);
    K.v = (x, y, z, sx, sy, sz, c) => G.box(X + x, Y + y + sy / 2, Z + z, sx, sy, sz, c, false);
    K.solid = (x0, x1, y0, y1, z0, z1) => G.solid(X + x0, X + x1, Y + y0, Y + y1, Z + z0, Z + z1);
    K.q = (a, b, c, d, col, two) => G.quad([X + a[0], Y + a[1], Z + a[2]], [X + b[0], Y + b[1], Z + b[2]], [X + c[0], Y + c[1], Z + c[2]], [X + d[0], Y + d[1], Z + d[2]], col, two);
    /* 판: 윗면 높이 y, 밑면도 보인다(위층 바닥·날개·다리) */
    K.slab = (x, y, z, sx, sz, t, c, under) => { G.box(X + x, Y + y - t / 2, Z + z, sx, t, sz, c); G.ceil(X + x, Y + y - t, Z + z, sx, sz, under || c); };
    K.deck = (x0, x1, z0, z1, y) => { G.decks.push({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1, y: Y + y }); };
    K.foot = (x0, x1, z0, z1) => { G.footprints.push({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1 }); };
    K.loot = (x, z, t, y) => { const s = { x: X + x, z: Z + z }; if (t) s.t = t; if (y !== undefined) s.y = Y + y; G.lootSpots.push(s); };
    K.car = (x, z, a) => { G.carSpots.push({ x: X + x, z: Z + z, a: a || 0 }); };
    K.plant = (kind, x, z, s) => G.plant(kind, X + x, Z + z, s);
    K.bld = (o) => G.bld(Object.assign({}, o, { x: X + o.x, z: Z + o.z, y: o.y === undefined ? undefined : Y + o.y }));
    K.tex = (t, fn) => { const p = G.tex(t); fn(); G.tex(p); };
    K.inside = (fn) => { const p = G.indoor(true); fn(); G.indoor(p); };
    /* 선 원기둥. solid면 네모난 충돌 상자도 */
    K.cyl = (x, y, z, r0, r1, h, n, c, solid) => { G.cyl(X + x, Y + y, Z + z, r0, r1, h, n, c); if (solid) { const r = Math.max(r0, r1) * 0.86; K.solid(x - r, x + r, y, y + h, z - r, z + r); } };
    /* 아무 방향으로나 뻗은 통: a에서 b까지, 반지름 ra → rb. caps 1 앞 막음, 2 뒤 막음, 3 둘 다 */
    K.tube = (a, b, ra, rb, n, c, caps, two) => {
      let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      let ux = Math.abs(dy) > 0.9 ? 1 : 0, uy = ux ? 0 : 1, uz = 0; const k = ux * dx + uy * dy; ux -= dx * k; uy -= dy * k; uz -= dz * k; const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
      const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux, A = [], B = [];
      for (let i = 0; i < n; i++) { const t = (i / n) * 6.28319 + 3.14159 / n, cs = Math.cos(t), sn = Math.sin(t), rx = ux * cs + vx * sn, ry = uy * cs + vy * sn, rz = uz * cs + vz * sn; A.push([a[0] + rx * ra, a[1] + ry * ra, a[2] + rz * ra]); B.push([b[0] + rx * rb, b[1] + ry * rb, b[2] + rz * rb]); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; K.q(A[i], A[j], B[j], B[i], c, two); }
      for (let i = 1; i + 1 < n; i += 2) { const j = i + 1, m = Math.min(n - 1, i + 2); if (caps & 1) K.q(A[0], A[m], A[j], A[i], c); if (caps & 2) K.q(B[0], B[i], B[j], B[m], c); }
    };
    /* 간판: dir 쪽을 보는 벽에 붙는 글씨. (x, z)는 벽 면 위의 자리, y는 한가운데 높이 */
    K.sign = (text, x, y, z, dir, w, h, o) => {
      o = Object.assign({ t: text, bg: '#1d3a5c', fg: '#f4f1e6' }, o); const f = DIR[dir], rx = f[1], rz = -f[0], px = Math.min(o.px || 64, 420 / w, 150 / h), e = 0.012;
      const key = cellOf('s|' + text + '|' + (o.bg || '') + '|' + o.fg + '|' + w.toFixed(1) + 'x' + h.toFixed(1), Math.max(24, Math.round(w * px)), Math.max(14, Math.round(h * px)), drawSign(o));
      const p = (a, b) => [X + x + rx * a + f[0] * e, Y + y + b, Z + z + rz * a + f[1] * e];
      decals.push({ id: P.id, k: key, p: [p(-w / 2, h / 2), p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2)], c: parseInt((o.bg || o.fg || '#fff').slice(1), 16) });
    };
    /* 판때기에 쓴 간판: 뒤에 판을 하나 대고 쓴다 */
    K.board = (text, x, y, z, dir, w, h, o) => { const f = DIR[dir]; G.box(X + x - f[0] * 0.03, Y + y, Z + z - f[1] * 0.03, f[0] ? 0.06 : w + 0.08, h + 0.08, f[0] ? w + 0.08 : 0.06, (o && o.back) || IRON, false); K.sign(text, x, y, z, dir, w, h, o); };
    /* 기둥에 세운 간판 */
    K.post = (text, x, z, dir, w, h, o) => { const g = K.gy(x, z), f = DIR[dir], top = (o && o.top) || 1.9; for (const s of [-1, 1]) K.v(x + f[1] * s * (w / 2 - 0.1) - f[0] * 0.08, g - 0.2, z + f[0] * s * (w / 2 - 0.1) - f[1] * 0.08, 0.08, top + 0.2, 0.08, IRON); K.board(text, x, g + top - h / 2, z, dir, w, h, o); };
    /* 바닥 칠: kind(PAINT) 또는 글씨. w 가로 d 세로(위에서 볼 때), rot 시계 방향 라디안 */
    K.paint = (kind, x, z, w, d, rot, o) => {
      const a = rot || 0, cs = Math.cos(a), sn = Math.sin(a), y = (o && o.y !== undefined ? o.y : K.gy(x, z)) + 0.012; let key;
      if (PAINT[kind]) key = cellOf('p|' + kind, PAINT[kind][0], PAINT[kind][1], PAINT[kind][2]);
      else { const px = Math.min(22, 200 / d); key = cellOf('g|' + kind + w + 'x' + d, Math.round(w * px), Math.round(d * px), drawSign({ t: kind, fg: (o && o.fg) || '#e8e6dc', wear: 3 })); }
      const p = (u, v) => [X + x + cs * u + sn * v, Y + y, Z + z + sn * u - cs * v];
      decals.push({ id: P.id, k: key, p: [p(-w / 2, d / 2), p(-w / 2, -d / 2), p(w / 2, -d / 2), p(w / 2, d / 2)], c: PREV[kind] || 0xe8e6dc });
    };
    /* 유리 한 장(그림만, 총알도 몸도 지나간다): 세운 면. kind 'glass' 성한 것, 'shard' 깨지고 남은 조각 */
    K.glass = (x, y, z, dir, w, h, kind) => { const k = kind || 'glass', key = cellOf('p|' + k, PAINT[k][0], PAINT[k][1], PAINT[k][2]); for (const s of [1, -1]) { const f = DIR[dir], rx = f[1] * s, rz = -f[0] * s, p = (a, b) => [X + x + rx * a, Y + y + b, Z + z + rz * a]; decals.push({ id: P.id, k: key, p: [p(-w / 2, h / 2), p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2)], c: PREV[k] }); } };
    /* 난간: 몸은 막고 총알은 가로대 사이로 지나간다 */
    K.rail = (x0, z0, x1, z1, y, c) => {
      const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = ax ? Math.abs(x1 - x0) : Math.abs(z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, n = Math.max(1, Math.round(l / 2.8)), col = c || 0xc9a03a, p = G.tex(T.sheet11);
      K.b(mx, y + 0.92, mz, ax ? l + 0.06 : 0.07, 0.08, ax ? 0.07 : l + 0.06, col); K.v(mx, y + 0.5, mz, ax ? l : 0.05, 0.05, ax ? 0.05 : l, col);
      for (let i = 0; i <= n; i++) K.v(x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n, 0.06, 0.95, 0.06, col);
      G.tex(p);
    };
    /* 쇠 층계: (x, z)에서 dir로 올라 y0 → y1. 발판만 있는 층계라 봇은 오르지 않는다(위층은 사람 자리). 돌려주는 값: 다 오른 자리와 길이 */
    K.flight = (x, z, dir, y0, y1, w, c, noRail) => {
      const f = DIR[dir], m = Math.max(1, Math.ceil((y1 - y0) / 0.27)), rise = (y1 - y0) / m, RN = 0.32, L = m * RN, p = G.tex(T.sheet11), col = c || 0x6d7478;
      for (let i = 0; i < m; i++) { const e = RN * (i + 0.5), t = y0 + rise * (i + 1), h = i === 0 ? t - y0 : 0.1; K.b(x + f[0] * e, t - h, z + f[1] * e, f[0] ? RN : w, h, f[0] ? w : RN, col); }
      const at = (a, s, y) => [x + f[0] * a - f[1] * s, y, z + f[1] * a + f[0] * s];
      for (const s of [-w / 2, w / 2]) {                      // 옆 테와 손잡이
        K.q(at(0, s, y0 - 0.05), at(L, s, y1 - 0.3), at(L, s, y1 + 0.02), at(0, s, y0 + 0.27), 0x4a5054, true);
        if (!noRail) { K.q(at(0, s, y0 + 0.95), at(L, s, y1 + 0.68), at(L, s, y1 + 0.76), at(0, s, y0 + 1.03), 0xc9a03a, true); for (const a of [0.1, L / 2, L - 0.1]) { const q = at(a, s, y0 + ((y1 - y0) * a) / L); K.v(q[0], q[1], q[2], 0.05, 0.98, 0.05, 0xc9a03a); } }
      }
      G.tex(p);
      return { x: x + f[0] * L, z: z + f[1] * L, L: L };
    };
    /* 다 오른 자리 (x, z)를 정해 두고 거꾸로 재는 층계 */
    K.flightTo = (x, z, dir, y0, y1, w, c, noRail) => { const f = DIR[dir], L = Math.max(1, Math.ceil((y1 - y0) / 0.27)) * 0.32; return K.flight(x - f[0] * L, z - f[1] * L, dir, y0, y1, w, c, noRail); };
    /* 문 앞 디딤돌: 문이 있는 벽 면 (x, z)에서 바깥 dir로 내려간다. 봇도 오르내린다 */
    K.stoop = (x, z, dir, y, w) => {
      const f = DIR[dir], inv = { s: 'n', n: 's', e: 'w', w: 'e' }[dir];
      x += f[0] * 0.16; z += f[1] * 0.16;                      // 기초가 벽 밖으로 15 cm 나와 있다
      for (let m = 1; m < 16; m++) { const e = 0.34 * m, g = K.gy(x + f[0] * (e + 0.1), z + f[1] * (e + 0.1)); if (y - 0.02 - g > 0.26 * m) continue; if (y - g < 0.36) return; G.steps(X + x + f[0] * e, Z + z + f[1] * e, inv, Y + y - 0.02 - 0.26 * m + 0.001, Y + y - 0.02, w, 0x8a857c); return; }
    };

    /* ── 엄폐물 ── */
    /* 세운 콘크리트 방호벽: 한 장 1.2 m씩 n장, 높이 h. alongX면 x축으로 늘어선다 */
    K.twall = (x, z, n, alongX, h) => {
      const p = G.tex(T.concrete), H = h || 2.2, L = n * 1.2; let g = 1e9; for (const s of [-L / 2, 0, L / 2]) g = Math.min(g, K.gy(x + (alongX ? s : 0), z + (alongX ? 0 : s)));
      for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.2, px = x + (alongX ? o : 0), pz = z + (alongX ? 0 : o), c = [0xa3a097, 0x99968c, 0xaaa69b][(i + n) % 3]; K.v(px, g - 0.3, pz, alongX ? 1.17 : 0.26, H + 0.3, alongX ? 0.26 : 1.17, c); }
      K.v(x, g - 0.1, z, alongX ? L - 0.06 : 0.8, 0.34, alongX ? 0.8 : L - 0.06, 0x8a877e);
      K.solid(x - (alongX ? L / 2 : 0.13), x + (alongX ? L / 2 : 0.13), g - 0.3, g + H, z - (alongX ? 0.13 : L / 2), z + (alongX ? 0.13 : L / 2)); G.tex(p);
    };
    /* 낮은 콘크리트 분리대 2 m */
    K.barrier = (x, z, alongX, paint) => { const p = G.tex(T.concrete), g = K.gy(x, z); K.v(x, g - 0.1, z, alongX ? 2 : 0.62, 0.42, alongX ? 0.62 : 2, 0xa39f94); K.b(x, g + 0.32, z, alongX ? 2 : 0.3, 0.62, alongX ? 0.3 : 2, paint || 0xb0ab9f); G.tex(p); };
    /* 모래주머니 담: 길이 l, 높이 1.05 */
    K.bags = (x, z, l, alongX, h, y) => {
      const p = G.tex(T.sack11), g = y === undefined ? K.gy(x, z) : y, H = h || 1.05, C = [0x857550, 0x94855e, 0x8a7a55], put = (o, yy, w, hh, t, c) => K.v(x + (alongX ? o : 0), yy, z + (alongX ? 0 : o), alongX ? w : t, hh, alongX ? t : w, c);
      for (let i = 0; i < 3; i++) put(i % 2 ? 0.07 : -0.05, g - (i ? 0 : 0.15) + (i * H) / 3, l - i * 0.26, H / 3 + (i ? 0 : 0.15), 0.78 - i * 0.1, C[i]);
      for (let o = -l / 2 + 0.6, i = 0; o < l / 2 - 0.5; o += 0.5, i++) if ((i * 5 + Math.round(l * 10)) % 7 > 2) put(o, g + H, 0.46, 0.1 + (i % 3) * 0.03, 0.36, C[i % 3]);      // 맨 위에 얹은 것은 들쭉날쭉하다
      K.solid(x - (alongX ? l / 2 : 0.3), x + (alongX ? l / 2 : 0.3), g, g + H, z - (alongX ? 0.3 : l / 2), z + (alongX ? 0.3 : l / 2)); G.tex(p);
    };
    K.drum = (x, z, c, y) => { const p = G.tex(T.sheet11), g = y === undefined ? K.gy(x, z) : y; K.cyl(x, g, z, 0.29, 0.29, 0.88, 8, c || 0x2f5d8a, true); G.tex(p); };
    K.drums = (x, z, list) => { const C = [0x2f5d8a, 0xc2933a, 0x8a8f8c, 0x6a3a2c]; list.forEach((q, i) => K.drum(x + q[0], z + q[1], C[(i + (q[2] || 0)) % 4])); };
    K.tyres = (x, z, n) => { const p = G.tex(T.concrete), g = K.gy(x, z); for (let i = 0; i < n; i++) K.cyl(x + (i % 2) * 0.05, g + i * 0.24, z, 0.44, 0.44, 0.22, 8, i % 2 ? 0x26282b : RUBBER); K.solid(x - 0.4, x + 0.4, g, g + n * 0.24, z - 0.4, z + 0.4); G.tex(p); };
    K.pallet = (x, z, n, y) => { const p = G.tex(T.wood), g = y === undefined ? K.gy(x, z) : y; for (let i = 0; i < n; i++) { K.v(x, g + i * 0.15, z, 1.1, 0.05, 1.1, 0x6e553a); K.b(x, g + i * 0.15 + 0.09, z, 1.2, 0.05, 1.1, 0x9a7a52, i === n - 1 ? undefined : false); } if (n > 2) K.solid(x - 0.6, x + 0.6, g, g + n * 0.15, z - 0.55, z + 0.55); G.tex(p); };
    K.crates = (x, z, list, y) => { const p = G.tex(T.wood), g = y === undefined ? K.gy(x, z) : y, C = [0x9a7a4c, 0x5f6d4a, 0x8a6a48, 0x7a7a6c]; list.forEach((q, i) => { const s = q[2]; K.b(x + q[0], g + (q[3] || 0), z + q[1], s, s * (q[4] || 0.9), s, C[(i + (q[5] || 0)) % 4]); K.v(x + q[0], g + (q[3] || 0) + s * (q[4] || 0.9) * 0.42, z + q[1], s + 0.03, 0.08, s + 0.03, 0x4a3a2a); }); G.tex(p); };
    /* 등 달린 기둥 */
    K.lamp = (x, z, h, dir, n) => { const p = G.tex(T.sheet11), g = K.gy(x, z), f = DIR[dir || 's']; K.b(x, g - 0.2, z, 0.5, 0.6, 0.5, 0x8a877e); K.cyl(x, g + 0.3, z, 0.1, 0.06, h - 0.3, 5, 0x6d7478); K.solid(x - 0.1, x + 0.1, g, g + h, z - 0.1, z + 0.1); for (let i = 0; i < (n || 1); i++) { const s = (i - ((n || 1) - 1) / 2) * 0.6; K.v(x + f[0] * 0.3 - f[1] * s, g + h - 0.1, z + f[1] * 0.3 + f[0] * s, f[0] ? 0.5 : 0.36, 0.2, f[0] ? 0.36 : 0.5, 0xd8d5c8); } G.tex(p); };

    /* ── 방향이 있는 물건 ── (x, z)에 놓고 dir을 보게 한다. a 앞쪽, c 오른쪽 */
    K.obj = (x, z, dir, y) => {
      const f = DIR[dir], rx = -f[1], rz = f[0], y0 = y === undefined ? K.gy(x, z) : y, O = { y: y0 };
      O.at = (a, h, c) => [x + f[0] * a + rx * c, y0 + h, z + f[1] * a + rz * c];
      O.b = (a, h, c, la, hh, lc, col, s) => { const p = O.at(a, h, c); return K.b(p[0], p[1], p[2], f[0] ? la : lc, hh, f[0] ? lc : la, col, s); };
      O.v = (a, h, c, la, hh, lc, col) => O.b(a, h, c, la, hh, lc, col, false);
      O.solid = (a0, a1, h0, h1, c0, c1) => { const p = O.at(a0, h0, c0), q = O.at(a1, h1, c1); K.solid(Math.min(p[0], q[0]), Math.max(p[0], q[0]), p[1], q[1], Math.min(p[2], q[2]), Math.max(p[2], q[2])); };
      O.q = (A, B, C, D, col, two) => K.q(O.at(A[0], A[1], A[2]), O.at(B[0], B[1], B[2]), O.at(C[0], C[1], C[2]), O.at(D[0], D[1], D[2]), col, two);
      O.ceil = (a, h, c, la, lc, col) => { const p = O.at(a, h, c); G.ceil(X + p[0], Y + p[1], Z + p[2], f[0] ? la : lc, f[0] ? lc : la, col); };
      O.tube = (A, B, ra, rb, n, col, caps, two) => K.tube(O.at(A[0], A[1], A[2]), O.at(B[0], B[1], B[2]), ra, rb, n, col, caps, two);
      O.wheel = (a, h, c, r, w, flat) => { const p = G.tex(T.concrete), s = c < 0 ? -1 : 1; O.tube([a, h - (flat ? 0.06 : 0), c - w / 2], [a, h - (flat ? 0.06 : 0), c + w / 2], r, r, 8, RUBBER, s < 0 ? 1 : 2); O.v(a, h - r * 0.45, c + s * (w / 2 + 0.01), r * 0.9, r * 0.9, 0.03, 0x8f928c); G.tex(p); };
      O.sign = (text, a, h, c, side, w, hh, o) => { const p = O.at(a, h, c), S = { f: dir, b: { s: 'n', n: 's', e: 'w', w: 'e' }[dir], r: { s: 'w', n: 'e', e: 's', w: 'n' }[dir], l: { s: 'e', n: 'w', e: 'n', w: 's' }[dir] }; K.sign(text, p[0], p[1], p[2], S[side], w, hh, o); };
      /* 고리들을 이어 만든 몸통. R: [{a, h, c, ry, rc}], n각형. skip(i, k)이 참이면 그 조각은 뚫린다 */
      O.loft = (R, n, col, two, skip) => {
        const pt = (q, k) => { const t = ((k + 0.5) / n) * 6.28319; return [q.a, q.h + Math.cos(t) * q.ry, (q.c || 0) + Math.sin(t) * q.rc]; };
        for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < n; k++) if (!skip || !skip(i, k)) O.q(pt(R[i], k), pt(R[i], k + 1), pt(R[i + 1], k + 1), pt(R[i + 1], k), typeof col === 'function' ? col(i, k) : col, two);
      };
      O.foot = (a0, a1, c0, c1) => { const p = O.at(a0, 0, c0), q = O.at(a1, 0, c1); K.foot(Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[2], q[2])); };
      return O;
    };
    /* 짐차: kind 'cargo' 덮개 씌운 짐칸, 'flat' 빈 짐칸, 'fuel' 급유차, 'box' 상자 짐칸, 'fire' 소방차. 앞이 dir */
    K.truck = (x, z, dir, kind, col, o) => {
      o = o || {}; const O = K.obj(x, z, dir, o.y), p = G.tex(T.sheet11), c = col || 0x5f6a4a, d = 0x2a2d2f, bed = o.bed || 0x6a6a5c;
      O.v(0.2, 0.55, 0, 6.6, 0.3, 1.0, d); O.solid(-3.2, 3.8, 0.45, 0.85, -0.95, 0.95); O.solid(1.55, 3.05, 0.6, 2.42, -1.05, 1.05); O.solid(3.0, 3.72, 0.6, 1.4, -0.95, 0.95);                                                    // 뼈대
      O.v(2.35, 0.75, 0, 1.55, 0.75, 2.1, c); O.v(3.35, 0.7, 0, 0.75, 0.7, 1.9, c);           // 운전실 아래, 코
      O.b(2.3, 1.5, 0, 1.4, 0.12, 2.05, c, false); O.v(1.62, 1.5, 0, 0.1, 0.85, 2.0, c); O.v(2.25, 2.3, 0, 1.45, 0.12, 2.1, c);
      for (const s of [-1, 1]) { O.v(2.98, 1.5, s * 0.98, 0.09, 0.82, 0.09, c); O.v(3.74, 0.95, s * 0.68, 0.06, 0.22, 0.3, 0xe9e3cc); for (const w of [2.75, -1.1, -2.25]) O.wheel(w, 0.46, s * 0.95, 0.46, 0.3, o.flat && w < 0); }
      O.v(2.99, 1.55, 0, 0.03, 0.72, 1.9, 0x37454d); O.v(3.78, 0.6, 0, 0.14, 0.2, 2.1, d);    // 앞유리, 범퍼
      if (kind === 'fuel') { G.tex(T.sheet11); O.tube([1.4, 1.72, 0], [-3.1, 1.72, 0], 0.86, 0.86, 10, o.tank || 0xcfcabb, 3); O.solid(-3.1, 1.4, 0.85, 2.5, -0.8, 0.8); O.v(-0.9, 2.5, 0, 0.7, 0.14, 0.7, d); O.v(-0.9, 1.6, 0.87, 3.4, 0.24, 0.04, 0xc2933a); O.v(-0.9, 1.6, -0.87, 3.4, 0.24, 0.04, 0xc2933a); O.b(-3.2, 0.7, 0, 0.3, 0.7, 1.7, d); }
      else if (kind === 'box' || kind === 'fire') { const H = kind === 'fire' ? 1.75 : 2.05; O.b(-0.95, 0.85, 0, 4.5, H, 2.2, o.box || c); if (kind === 'fire') { O.v(-0.95, 1.2, 0, 3.9, 0.9, 2.24, 0xb8b8b0); for (const s of [-0.35, 0.35]) O.v(-0.6, 2.68, s, 5.2, 0.08, 0.08, 0xcfcabb); for (let i = 0; i < 8; i++) O.v(-3 + i * 0.68, 2.68, 0, 0.06, 0.07, 0.7, 0xcfcabb); O.v(2.3, 2.42, 0, 0.3, 0.18, 1.2, 0x2f7fc0); } else O.v(-3.21, 0.95, 0, 0.03, 1.85, 1.9, d); }
      else {
        G.tex(T.wood); O.b(-0.95, 0.85, 0, 4.5, 0.16, 2.2, bed); G.tex(T.sheet11);
        for (const s of [-1, 1]) O.b(-0.95, 1.01, s * 1.07, 4.5, 0.42, 0.07, c); O.b(1.26, 1.01, 0, 0.07, 0.55, 2.2, c); if (!o.open) O.b(-3.17, 1.01, 0, 0.07, 0.42, 2.2, c);
        if (kind === 'cargo') { G.tex(T.plaster); const cv = o.cover || 0x7d7a58, R = [[-1.09, 1.4], [-1.09, 2.35], [-0.6, 2.85], [0.6, 2.85], [1.09, 2.35], [1.09, 1.4]]; for (let i = 0; i < 5; i++) O.q([-3.2, R[i][1], R[i][0]], [1.3, R[i][1], R[i][0]], [1.3, R[i + 1][1], R[i + 1][0]], [-3.2, R[i + 1][1], R[i + 1][0]], cv, true); O.q([1.3, 1.4, -1.09], [1.3, 1.4, 1.09], [1.3, 2.5, 1.0], [1.3, 2.5, -1.0], cv, true); O.solid(-3.2, 1.3, 1.4, 2.8, -1.08, 1.08); }
      }
      O.foot(-3.3, 3.8, -1.15, 1.15); G.tex(p); return O;
    };
    /* 버려진 버스: 앞이 dir. 오른쪽 앞문과 뒤 비상문으로 들어가 속을 지나갈 수 있다 */
    K.bus = (x, z, dir, col, text) => {
      const O = K.obj(x, z, dir), p = G.tex(T.sheet11), c = col, d = 0x2a2d2f, cr = 0xe2dccb;
      O.b(0, 0.18, 0, 9.6, 0.24, 2.4, d); { const q = O.at(-4.7, 0, -1.1), r = O.at(4.7, 0, 1.1); K.deck(Math.min(q[0], r[0]), Math.max(q[0], r[0]), Math.min(q[2], r[2]), Math.max(q[2], r[2]), O.y + 0.42); }
      O.b(0, 0.5, -1.18, 9.6, 0.95, 0.08, c); O.b(-1.35, 0.5, 1.18, 6.9, 0.95, 0.08, c); O.b(4.6, 0.5, 1.18, 0.4, 0.95, 0.08, c); O.b(4.78, 0.45, 0, 0.08, 1.0, 2.4, c); O.b(-4.78, 0.45, -0.88, 0.08, 1.0, 0.62, c); O.b(-4.78, 0.45, 0.88, 0.08, 1.0, 0.62, c);
      O.b(0, 2.5, 0, 9.7, 0.14, 2.44, cr); O.ceil(0, 2.5, 0, 9.7, 2.44, 0xb8b2a0); O.v(0, 2.3, 1.18, 9.6, 0.22, 0.08, cr); O.v(0, 2.3, -1.18, 9.6, 0.22, 0.08, cr);
      for (const s of [-1, 1]) { for (const a of [-4.76, -3.2, -1.6, 0, 1.6, 2.1, 3.1, 4.76]) if (s > 0 || a !== 2.1) O.v(a, 1.45, s * 1.18, 0.1, 0.9, 0.1, cr); for (const a of [3.0, -2.9]) O.wheel(a, 0.44, s * 1.06, 0.46, 0.28, a < 0); }
      for (const s of [-0.8, 0.8]) for (let i = 0; i < 4; i++) { if (s > 0 && i === 3) continue; const a = -3.6 + i * 1.6; O.b(a, 0.42, s, 0.5, 0.45, 0.68, 0x4a6478); O.v(a - 0.24, 0.87, s, 0.08, 0.5, 0.68, 0x4a6478); }
      O.v(3.9, 0.56, -0.6, 0.5, 0.8, 0.6, 0x4a6478); O.v(4.83, 0.7, 0, 0.04, 0.3, 1.9, 0xc9c5b8); for (const s of [-0.8, 0.8]) O.v(4.84, 0.72, s, 0.05, 0.24, 0.3, 0xf0e8c8);
      if (text) { O.sign(text, -1.2, 1.0, 1.23, 'r', 4.2, 0.5, { bg: null, fg: '#f0ead8', wear: 2 }); O.sign(text, 0.6, 1.0, -1.23, 'l', 4.2, 0.5, { bg: null, fg: '#f0ead8', wear: 2 }); }
      O.foot(-4.9, 4.9, -1.25, 1.25); G.tex(p); return O;
    };
    /* 콘크리트 관: a에서 길이 l. 속이 비어 기어들 수 있는 큰 관은 r 1 이상 */
    K.pipe = (x, y, z, l, alongX, r, c) => { const p = G.tex(T.concrete), a = alongX ? [x - l / 2, y + r, z] : [x, y + r, z - l / 2], b = alongX ? [x + l / 2, y + r, z] : [x, y + r, z + l / 2]; K.tube(a, b, r, r, 10, c || 0x9d998e, 0, true); const q = r * 0.86; K.solid(x - (alongX ? l / 2 : q), x + (alongX ? l / 2 : q), y, y + r * 1.9, z - (alongX ? q : l / 2), z + (alongX ? q : l / 2)); G.tex(p); };
    /* 컨테이너: lv 단(0 땅, 1 두 번째), o.open 'f' 앞문이 열린 것, 'fb' 앞뒤로 뚫린 것. 앞(dir)에 양문이 있다 */
    K.cont = (x, z, dir, lv, col, o) => {
      o = o || {}; const O = K.obj(x, z, dir, (o.y === undefined ? K.gy(x, z) : o.y) + (lv || 0) * 2.6), p = G.tex(T.ribbed), c = col, dk = shade(c, 0.62), L = 6.06, W = 2.44;
      if (!o.open) { O.b(0, 0.06, 0, L - 0.06, 2.5, W - 0.06, c); G.tex(T.sheet11); O.v(L / 2 - 0.01, 0.12, 0, 0.05, 2.36, W - 0.3, shade(c, 0.86)); for (const s of [-0.78, -0.3, 0, 0.3, 0.78]) { const e = L / 2 + (s ? 0.055 : 0.03), t = s ? 0.028 : 0.02; O.q([e, 0.14, s + t], [e, 0.14, s - t], [e, 2.46, s - t], [e, 2.46, s + t], s ? 0xa5a7a2 : dk); } if (lv) O.ceil(0, 0.06, 0, L, W, dk); }
      else {
        const both = o.open === 'fb';
        for (const s of [-1, 1]) O.b(0, 0.1, s * (W / 2 - 0.05), L - 0.06, 2.42, 0.08, c); O.b(0, 2.48, 0, L - 0.04, 0.1, W - 0.04, c); O.ceil(0, 2.48, 0, L, W, dk);
        G.tex(T.wood); O.b(0, 0.02, 0, L - 0.04, 0.12, W - 0.1, 0x6e553a); if (lv) O.ceil(0, 0.02, 0, L, W, dk); G.tex(T.ribbed); if (!both) O.b(-L / 2 + 0.06, 0.1, 0, 0.08, 2.42, W - 0.12, c);
        G.tex(T.sheet11);
        for (const e of both ? [1, -1] : [1]) for (const s of [-1, 1]) { if (o.shut === s && e > 0) { O.b(e * (L / 2 - 0.04), 0.12, s * 0.58, 0.07, 2.34, 1.14, shade(c, 0.86)); continue; } O.b(e * (L / 2 + 0.6), 0.12, s * (W / 2 - 0.02), 1.16, 2.34, 0.07, shade(c, 0.86)); O.v(e * (L / 2 + 0.6), 0.12, s * (W / 2 + 0.04), 0.05, 2.3, 0.05, 0x9a9c98); }      // 활짝 연 문짝은 몸을 숨길 벽이 된다
      }
      for (const a of [-1, 1]) for (const s of [-1, 1]) O.v(a * (L / 2 - 0.06), 0, s * (W / 2 - 0.06), 0.16, 2.6, 0.16, dk);
      if (o.name) for (const s of ['r', 'l']) O.sign(o.name, o.off || 0, 1.45, s === 'r' ? W / 2 - 0.03 : -W / 2 + 0.03, s, o.nw || 3.4, o.nh || 0.8, { bg: null, fg: o.ink || '#ece8da', wear: 2.5 });
      if (!lv) O.foot(-L / 2, L / 2, -W / 2, W / 2);
      G.tex(p); return O;
    };
    /* 아치 지붕을 인 큰 집(격납고·반원 막사). (x, z) 한가운데, w 너비(x), d 길이(z), 옆벽 높이 sh, 지붕이 솟은 높이 rise, 바닥 높이 fy
       gate {s: 's'|'n'|'sn', w, h}, side [{s: 'w'|'e', c, w, h, y0}] 옆벽의 문·창, holes(u) 지붕의 뚫린 칸, back [{c, w, h, y0}] 막힌 박공의 문·창 */
    K.vault = (o) => {
      const x = o.x, z = o.z, w = o.w, d = o.d, sh = o.sh, rise = o.rise, fy = o.fy === undefined ? 0.06 : o.fy, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, wall = o.wall, roof = o.roof, phi = o.phi || 1.15, p = G.tex(T.concrete);
      let lo = 1e9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) lo = Math.min(lo, K.gy(x + (a * w) / 2, z + (b * d) / 2));
      K.b(x, lo - 0.5, z, w + 0.3, fy - lo + 0.5, d + 0.3, o.floor || 0x8b897f); K.deck(x0 - 0.15, x1 + 0.15, z0 - 0.15, z1 + 0.15, fy); K.foot(x0, x1, z0, z1);
      const hAt = (u) => sh + (rise * (Math.cos(u * phi) - Math.cos(phi))) / (1 - Math.cos(phi)), N = o.n || 10, U = []; for (let i = 0; i <= N; i++) U.push(-1 + (2 * i) / N);
      G.tex(o.tex === undefined ? T.ribbed : o.tex);
      for (const s of ['w', 'e']) G.wall(false, X + (s === 'w' ? x0 : x1), Z + z0, Z + z1, Y + fy, sh - fy, (o.side || []).filter((q) => q.s === s).map((q) => ({ s: Z + z + q.c - q.w / 2, w: q.w, y0: q.y0 || 0, y1: (q.y0 || 0) + q.h })), wall);
      for (const s of ['n', 's']) {
        const zz = s === 'n' ? z0 : z1, gate = o.gate && o.gate.s.indexOf(s) >= 0, op = gate ? [{ s: X + x - o.gate.w / 2, w: o.gate.w, y0: 0, y1: o.gate.h }] : s === 'n' ? (o.back || []).map((q) => ({ s: X + x + q.c - q.w / 2, w: q.w, y0: q.y0 || 0, y1: (q.y0 || 0) + q.h })) : [];
        G.wall(true, Z + zz, X + x0 + 0.15, X + x1 - 0.15, Y + fy, sh - fy, op, wall);
        for (let i = 0; i < N; i++) { const a = x + (U[i] * w) / 2, b = x + (U[i + 1] * w) / 2, ha = hAt(U[i]), hb = hAt(U[i + 1]); K.q([a, sh, zz], [b, sh, zz], [b, hb, zz], [a, ha, zz], wall, true); if (i % 2 === 0) { const c = x + (U[Math.min(N, i + 2)] * w) / 2; K.solid(a, c, sh, hb, zz - 0.14, zz + 0.14); } }
        if (gate && o.leaf !== false) for (const e of [-1, 1]) { const lw = o.gate.w * 0.36, cx = x + e * (o.gate.w / 2 + lw * 0.32); K.b(cx, fy, zz + (s === 's' ? 0.32 : -0.32), lw, o.gate.h + 0.05, 0.16, o.gateC || shade(wall, 0.8)); }      // 옆으로 밀어 둔 문짝
        if (gate && o.leaf !== false) { G.tex(T.sheet11); K.v(x, fy + o.gate.h, zz + (s === 's' ? 0.32 : -0.32), o.gate.w + 3, 0.22, 0.3, IRON); G.tex(o.tex === undefined ? T.ribbed : o.tex); }
      }
      /* 지붕: 보이는 면은 휘어진 한 겹, 부딪히는 것은 계단처럼 놓은 얇은 상자(걸어 올라갈 수 있다) */
      G.tex(T.ribbed); const M = o.bays || 1, ov = 0.35;
      for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
        if (o.holes && o.holes(i, j)) continue;
        const a = x + (U[i] * w) / 2 * (i ? 1 : 1.02), b = x + (U[i + 1] * w) / 2 * (i === N - 1 ? 1.02 : 1), ha = hAt(U[i]) + 0.05, hb = hAt(U[i + 1]) + 0.05, za = z0 - (j ? 0 : ov) + (d * j) / M, zb = z0 + (d * (j + 1)) / M + (j === M - 1 ? ov : 0), c = o.roofAlt && (i * 5 + j * 3) % 7 === 0 ? o.roofAlt : roof;
        K.q([a, ha, za], [a, ha, zb], [b, hb, zb], [b, hb, za], c, true);
        if (j && !(o.holes && o.holes(i, j - 1))) continue; let j1 = j; while (j1 + 1 < M && !(o.holes && o.holes(i, j1 + 1))) j1++;
        const zc = z0 + (d * (j1 + 1)) / M + (j1 === M - 1 ? ov : 0), m = Math.max(1, Math.ceil(Math.abs(hb - ha) / 0.42)); for (let k = 0; k < m; k++) { const t0 = k / m, t1 = (k + 1) / m, y0 = ha + (hb - ha) * t0, y1 = ha + (hb - ha) * t1; K.solid(a + (b - a) * t0, a + (b - a) * t1, Math.min(y0, y1) - 0.3, (y0 + y1) / 2, za, zc); }
      }
      if (o.ribs) { G.tex(T.sheet11); for (let k = 0; k <= o.ribs; k++) { const zz = z0 + 0.25 + ((d - 0.5) * k) / o.ribs; for (let i = 0; i < N; i++) { const a = x + (U[i] * (w - 0.3)) / 2, b = x + (U[i + 1] * (w - 0.3)) / 2, ha = hAt(U[i]) - 0.02, hb = hAt(U[i + 1]) - 0.02; K.q([a, ha - 0.42, zz], [b, hb - 0.42, zz], [b, hb, zz], [a, ha, zz], 0x5b6164, true); } for (const e of [x0 + 0.28, x1 - 0.28]) K.v(e, fy, zz, 0.2, sh - fy, 0.2, 0x5b6164); if (o.tie) K.v(x, sh - 0.1, zz, w - 0.4, 0.12, 0.12, 0x5b6164); } }
      G.tex(p); return { x0: x0, x1: x1, z0: z0, z1: z1, hAt: hAt, fy: fy };
    };
    /* 깨져 기운 콘크리트판: dir 쪽 끝이 h만큼 들렸다. 낮은 엄폐물 */
    K.wedge = (x, z, l, w, h, dir, c) => {
      const O = K.obj(x, z, dir), p = G.tex(T.concrete), a0 = -l / 2, a1 = l / 2, b = w / 2, t = 0.26, d = shade(c, 0.72);
      O.q([a0, 0.04, b], [a0, 0.04, -b], [a1, h, -b], [a1, h, b], c, true); for (const e of [-b, b]) O.q([a0, -0.2, e], [a1, h - t, e], [a1, h, e], [a0, 0.04, e], d, true); O.q([a1, h - t, b], [a1, h - t, -b], [a1, h, -b], [a1, h, b], d, true); O.q([a1, h - t, -b], [a1, h - t, b], [a0, -0.2, b], [a0, -0.2, -b], 0x4a4640, true);
      O.v(a1 - 0.5, 0, 0, 0.7, Math.max(0.12, h * (1 - 0.85 / l) - 0.3), w * 0.7, 0x6f6a5c); const n = Math.max(2, Math.round(h / 0.32)); for (let i = 0; i < n; i++) O.solid(a0 + (l * i) / n, a0 + (l * (i + 1)) / n, -0.1, (h * (i + 0.6)) / n, -b, b); G.tex(p);
    };
    /* 갈매기 한 마리: 앉은 새(그림만). dir 부리 쪽 */
    K.gull = (x, y, z, dir) => { const O = K.obj(x, z, dir, y), p = G.tex(T.plaster); O.v(0, 0.1, 0, 0.3, 0.15, 0.15, 0xeceae2); O.v(-0.1, 0.17, 0, 0.32, 0.09, 0.17, 0x8f979c); O.v(-0.27, 0.19, 0, 0.1, 0.05, 0.1, 0x23282b); O.v(0.15, 0.22, 0, 0.12, 0.13, 0.11, 0xf2f0e8); O.v(0.24, 0.25, 0, 0.09, 0.035, 0.04, 0xd9a02e); O.v(0, 0, 0, 0.03, 0.1, 0.1, 0xb88a3a); G.tex(p); };
    /* 멈춰 선 구조 헬리콥터: 몸통, 늘어진 날개깃, 썰매 다리. 앞이 dir */
    K.heli = (x, z, dir, c, belly, text) => {
      const O = K.obj(x, z, dir), p = G.tex(T.sheet11), n = 10, R = (a, h, ry, rc) => ({ a: a, h: h, ry: ry, rc: rc }), GL = 0x2c3a42;
      O.loft([R(3.7, 1.15, 0.16, 0.2), R(3.3, 1.25, 0.6, 0.62), R(2.3, 1.55, 1.04, 0.98), R(1.0, 1.7, 1.2, 1.1), R(-0.9, 1.72, 1.18, 1.1), R(-2.0, 1.9, 0.86, 0.8), R(-3.0, 2.15, 0.4, 0.34), R(-7.0, 2.5, 0.2, 0.15)], n, (i, k) => (i < 3 && (k <= 2 || k >= 7) && !(i === 0) ? GL : k >= 4 && k <= 5 ? belly : k === 3 || k === 6 ? shade(c, 0.86) : c), true);
      for (const s of [-1, 1]) { O.q([0.9, 0.95, s * 1.13], [-0.7, 0.95, s * 1.13], [-0.7, 2.35, s * 1.0], [0.9, 2.35, s * 1.0], shade(c, 0.9), true); O.q([0.7, 1.6, s * 1.125], [-0.5, 1.6, s * 1.125], [-0.5, 2.25, s * 1.035], [0.7, 2.25, s * 1.035], GL, true); O.tube([2.4, 0.09, s * 1.15], [-1.9, 0.09, s * 1.15], 0.06, 0.06, 6, IRON, 3); O.tube([2.4, 0.09, s * 1.15], [2.9, 0.34, s * 1.15], 0.06, 0.05, 6, IRON); for (const a of [1.4, -1.1]) O.tube([a, 0.09, s * 1.15], [a, 0.8, s * 0.6], 0.045, 0.045, 5, IRON); }
      O.v(-0.4, 2.8, 0, 2.6, 0.42, 1.0, shade(c, 0.9)); O.v(0.95, 2.86, 0, 0.12, 0.26, 0.8, 0x23282b); O.tube([0, 3.2, 0], [0, 3.75, 0], 0.12, 0.1, 7, IRON); O.v(0, 3.62, 0, 0.5, 0.16, 0.5, 0x4a5054);
      for (let i = 0; i < 4; i++) { const t = i * 1.5708 + 0.42, u = Math.cos(t), v = Math.sin(t), L = i === 2 ? 2.4 : 5.4, P1 = (r, e, dh) => [u * r - v * e, 3.72 - r * r * 0.016 + dh, v * r + u * e]; for (const g of [[0.2, L / 2], [L / 2, L]]) O.q(P1(g[0], -0.15, 0), P1(g[1], -0.15, 0), P1(g[1], 0.15, 0.02), P1(g[0], 0.15, 0.02), i === 2 ? 0x4a4038 : 0x2b2d2f, true); }
      O.q([-6.4, 2.4, 0.04], [-7.3, 2.4, 0.04], [-7.9, 4.0, 0.04], [-7.3, 4.0, 0.04], belly, true); O.v(-6.2, 2.42, 0, 0.6, 0.06, 2.0, belly); O.q([-7.35, 2.6, 0.2], [-7.2, 2.6, 0.2], [-7.45, 4.1, 0.2], [-7.6, 4.1, 0.2], 0x2b2d2f, true); O.q([-7.9, 3.4, 0.2], [-7.9, 3.26, 0.2], [-6.6, 3.26, 0.2], [-6.6, 3.4, 0.2], 0x2b2d2f, true);
      O.solid(-1.6, 2.6, 0.45, 2.85, -1.0, 1.0); O.solid(2.6, 3.6, 0.6, 1.9, -0.6, 0.6); O.solid(-1.7, 0.8, 2.8, 3.2, -0.5, 0.5); O.solid(-7.2, -1.6, 1.9, 2.7, -0.22, 0.22); O.solid(-1.9, 2.4, 0, 0.45, -1.2, 1.2); O.foot(-2, 3.6, -1.2, 1.2);
      if (text) { O.sign(text, -4.6, 2.3, 0.31, 'r', 2.2, 0.3, { bg: null, fg: '#1d3a5c', wear: 1 }); O.sign(text, -4.6, 2.3, -0.31, 'l', 2.2, 0.3, { bg: null, fg: '#1d3a5c', wear: 1 }); } G.tex(p); return O;
    };
    /* 비행기에 대는 계단차: 뒤에서 올라 3 m 높이 발판에 선다. 앞이 dir */
    K.stairs = (x, z, dir, c, text) => {
      const O = K.obj(x, z, dir), p = G.tex(T.sheet11), d = 0x2a2d2f, H = 3.0; let q = O.at(-3.5, 0, 0); K.flight(q[0], q[2], dir, O.y, O.y + H, 1.3, 0xb8b4a6);
      O.v(0.6, 0.5, 0, 5.2, 0.32, 1.7, d); O.solid(-1.2, 3.2, 0.45, 0.82, -0.85, 0.85); O.b(2.45, 0.82, 0.0, 1.5, 0.72, 1.9, c); O.v(2.3, 1.54, 0, 1.1, 0.75, 1.8, 0x37454d); O.v(2.3, 2.29, 0, 1.2, 0.08, 1.9, c); O.solid(1.7, 2.9, 1.54, 2.35, -0.95, 0.95); for (const s of [-1, 1]) { O.v(3.22, 1.0, s * 0.62, 0.05, 0.2, 0.28, 0xe9e3cc); for (const a of [2.3, -0.9]) O.wheel(a, 0.42, s * 0.88, 0.42, 0.26); for (const a of [0.55, 1.5]) O.v(a, 0.8, s * 0.7, 0.1, H - 0.95, 0.1, 0x8a8f8c); }
      q = O.at(1.45, H, 0); const f = DIR[dir]; K.slab(q[0], O.y + H, q[2], f[0] ? 2.3 : 1.7, f[0] ? 1.7 : 2.3, 0.14, 0x7d8488, 0x4a5054); for (const s of [-0.82, 0.82]) { const a = O.at(0.35, 0, s), b = O.at(2.55, 0, s); K.rail(a[0], a[2], b[0], b[2], O.y + H); }
      O.sign(text, -0.2, 1.0, 0.86, 'r', 2.4, 0.42, { bg: '#e2b53c', fg: '#20211f' }); O.sign(text, -0.2, 1.0, -0.86, 'l', 2.4, 0.42, { bg: '#e2b53c', fg: '#20211f' }); for (const s of [-1, 1]) O.v(-0.2, 0.78, s * 0.82, 2.5, 0.46, 0.06, 0x8a8f8c); O.foot(-3.4, 3.2, -0.95, 0.95); G.tex(p); return O;
    };
    /* 선반·작업대·사물함·책상 같은 방 안 물건(alongX면 x축으로 길다) */
    K.shelf = (x, z, l, alongX, y, h) => { const p = G.tex(T.sheet11), H = h || 2.0, C = [0xa8834f, 0x5f6d4a, 0x2f5d8a, 0xb8a47a, 0x6d7478]; for (const s of [-1, 0, 1]) for (const e of [-0.28, 0.28]) K.v(x + (alongX ? s * (l / 2 - 0.05) : e), y, z + (alongX ? e : s * (l / 2 - 0.05)), 0.06, H, 0.06, 0x5b6164); for (let i = 0; i < 3; i++) { const yy = y + 0.25 + (i * (H - 0.3)) / 2; K.v(x, yy, z, alongX ? l : 0.6, 0.05, alongX ? 0.6 : l, 0x7d8488); for (let a = -l / 2 + 0.4; a < l / 2 - 0.2; a += 0.62) if (K.r() < 0.62 && i < 2) { const s = 0.3 + K.r() * 0.22; K.v(x + (alongX ? a : 0), yy + 0.05, z + (alongX ? 0 : a), s, s * 0.8, s, C[(K.r() * 5) | 0]); } } K.solid(x - (alongX ? l / 2 : 0.3), x + (alongX ? l / 2 : 0.3), y, y + H, z - (alongX ? 0.3 : l / 2), z + (alongX ? 0.3 : l / 2)); G.tex(p); };
    K.bench = (x, z, l, alongX, y) => { const p = G.tex(T.wood); K.b(x, y + 0.82, z, alongX ? l : 0.8, 0.08, alongX ? 0.8 : l, WOOD); for (const s of [-1, 1]) K.b(x + (alongX ? s * (l / 2 - 0.2) : 0), y, z + (alongX ? 0 : s * (l / 2 - 0.2)), alongX ? 0.3 : 0.7, 0.82, alongX ? 0.7 : 0.3, 0x5b6164); G.tex(T.sheet11); K.v(x + (alongX ? l * 0.25 : 0), y + 0.9, z + (alongX ? 0 : l * 0.25), 0.3, 0.26, 0.22, 0x2f5d8a); K.v(x - (alongX ? l * 0.2 : 0), y + 0.9, z - (alongX ? 0 : l * 0.2), 0.5, 0.18, 0.3, 0xb03a2e); G.tex(p); };
    K.lockers = (x, z, n, alongX, y) => { const p = G.tex(T.sheet11); K.b(x, y, z, alongX ? n * 0.5 : 0.5, 1.85, alongX ? 0.5 : n * 0.5, 0x6f8088); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.5; K.v(x + (alongX ? o : 0), y + 0.1, z + (alongX ? 0 : o), alongX ? 0.44 : 0.53, 1.65, alongX ? 0.53 : 0.44, i % 3 === 1 ? 0x5b6b73 : 0x7f9098); } G.tex(p); };
    return K;
  };
  const shade = (G.shade11 = (c, k) => ((Math.min(255, ((c >> 16) & 255) * k) | 0) << 16) | ((Math.min(255, ((c >> 8) & 255) * k) | 0) << 8) | (Math.min(255, (c & 255) * k) | 0));
})();
