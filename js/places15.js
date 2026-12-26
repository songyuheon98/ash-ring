/* 잿빛 고리 · places15 — 농사짓던 곳 넷에 같이 쓰는 도구(G.k15).
   바람꽃 목장·유리 온실은 places15a.js, 물레방앗간·감귤 과수원은 places15b.js에 있다. 상자는 모두 G.box·G.quad로 쌓아 섬의 건물 메시에 합쳐지고, 따로 그리는 것은 간판 한 장과 온실 지붕 유리 한 장뿐이다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, K = (G.k15 = {});
  const WOOD = 0x8a6a45, DARKW = 0x5a4632, OLDW = 0x7d6a52, STEEL = 0x8f9a9c, IRON = 0x3a3f42, BASALT = 0x55524f, STRAW = 0xd2a862, WHITE = 0xdad8cc;

  /* 빛깔 들어올리기: 벽 무늬는 그림 자체가 어두워서 적어 둔 빛깔보다 검게 나온다. 무늬마다 정한 배수로 밝기만 올리고(어두울수록 많이) 색조는 둔다.
     이 파일들의 장소를 짓는 동안, 상자·면을 쌓는 그 순간에만 건다(다른 곳의 빛깔은 건드리지 않는다) */
  const GAIN = [1.35, 1.3, 1.9, 2.1, 2.3, 1.9, 2.1, 1.35, 2.7, 1.8], raw = G.hexRGB; let soft = 1;      // soft: 햇빛을 바로 받는 지붕은 조금만 올린다
  const bright = (c) => { const k = raw(c), l = G.tex(0); G.tex(l); const g = 1 + ((GAIN[l] || 1) - 1) * soft, v = k[0] * 0.3 + k[1] * 0.59 + k[2] * 0.11, m = Math.min(g / (1 + (g - 1) * v), 0.92 / Math.max(k[0], k[1], k[2], 0.01)); return m > 1 ? [k[0] * m, k[1] * m, k[2] * m] : k; };
  const lift = (c, t) => { const p = G.tex(t), k = bright(c); G.tex(p); const e = (v) => Math.round(255 * (v < 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); return (e(k[0]) << 16) | (e(k[1]) << 8) | e(k[2]); };
  K.sunlit = (fn) => { const p = soft; soft = 0.2; try { fn(); } finally { soft = p; } };
  let KEY = '';
  K.place = (key, fn) => G.place(() => {
    const old = {};
    for (const n of ['box', 'quad', 'cyl', 'ceil']) { const f = (old[n] = G[n]); G[n] = function () { const h = G.hexRGB; G.hexRGB = bright; try { return f.apply(G, arguments); } finally { G.hexRGB = h; } }; }
    old.bld = G.bld; G.bld = (o) => { const q = Object.assign({}, o), t = q.tex === undefined ? T.plaster : q.tex; for (const n of ['wall', 'base', 'trim']) if (typeof q[n] === 'number') q[n] = lift(q[n], n === 'trim' ? T.plaster : t); return old.bld(q); };
    KEY = key;
    try { fn(); } finally { Object.assign(G, old); KEY = ''; }
  });

  /* ── 도구 ── */
  const tx = (K.tx = (t, fn) => { const p = G.tex(t); fn(); G.tex(p); });
  /* 네모 면 하나를 n 쪽이 앞이 되게 놓는다 */
  const face = (K.face = function (a, b, c, d, n, color) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) G.quad(d, c, b, a, color); else G.quad(a, b, c, d, color);
  });
  /* 기울어도 되는 각재: p에서 q까지(밑면 가운데 선), 두께 t, 높이 h. 보이기만 한다. 밑면은 under가 참일 때만 */
  const beam = (K.beam = function (p, q, t, h, color, under) {
    const ax = Math.abs(q[0] - p[0]) >= Math.abs(q[2] - p[2]), dx = ax ? 0 : t / 2, dz = ax ? t / 2 : 0, o = (e, s, y) => [e[0] + dx * s, e[1] + y, e[2] + dz * s];
    for (const s of [-1, 1]) face(o(p, s, 0), o(q, s, 0), o(q, s, h), o(p, s, h), [dx * s, 0, dz * s], color);
    face(o(p, -1, h), o(q, -1, h), o(q, 1, h), o(p, 1, h), [0, 1, 0], color);
    if (under) face(o(p, -1, 0), o(q, -1, 0), o(q, 1, 0), o(p, 1, 0), [0, -1, 0], color);
  });
  /* 옆으로 누운 원통(바퀴·둥근 건초·보일러): 가운데 (x, y, z), 축 ax 'x' | 'z' */
  const drumH = (K.drumH = function (x, y, z, r, w, ax, n, side, cap) {
    const X = ax === 'x', p = (i, s) => { const t = (i / n) * Math.PI * 2, u = Math.cos(t) * r, v = Math.sin(t) * r; return X ? [x + (s * w) / 2, y + v, z + u] : [x + u, y + v, z + (s * w) / 2]; };
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * Math.PI * 2; face(p(i, -1), p(i + 1, -1), p(i + 1, 1), p(i, 1), X ? [0, Math.sin(t), Math.cos(t)] : [Math.cos(t), Math.sin(t), 0], side); }
    for (const s of [-1, 1]) for (let i = 0; i < n / 2 - 1; i++) face(p(i, s), p(i + 1, s), p(n - 2 - i, s), p(n - 1 - i, s), X ? [s, 0, 0] : [0, 0, s], cap);
  });
  /* 곡식 자루 하나: 가운데가 부푼 베개꼴. (x, y, z)는 밑면 가운데, al이 참이면 x로 눕는다 */
  K.sack = function (x, y, z, al, k) {
    const a = al ? 0.4 : 0.27, b = al ? 0.27 : 0.4, c = [0x9c8354, 0x8a744c, 0xa89468][k % 3], ring = (q, h, s) => [[x - a * q, y + h, z - b * q], [x + a * q, y + h, z - b * q], [x + a * q, y + h, z + b * q], [x - a * q, y + h, z + b * q]].map((v, i) => [v[0], v[1] + s * (i % 2 ? 0.02 : 0), v[2]]), A = ring(0.88, 0, 0), B = ring(1.02, 0.14, 1), D = ring(0.82, 0.29, 1), N = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]], p = G.tex(T.grass);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(A[i], A[j], B[j], B[i], N[i], c); face(B[i], B[j], D[j], D[i], [N[i][0], 0.7, N[i][2]], c); }
    face(D[0], D[1], D[2], D[3], [0, 1, 0], c);
    for (const q of [-1, 1]) { const u = al ? [x + q * 0.4, z] : [x, z + q * 0.4], w = al ? [0.09 * q, 0.07] : [0.07, 0.09 * q]; G.quad([u[0], y + 0.17, u[1] - (al ? w[1] : 0)], [u[0] + (al ? w[0] : 0), y + 0.24, u[1] + (al ? -w[1] : w[1])], [u[0] + (al ? w[0] : w[0]), y + 0.22, u[1] + w[1]], [u[0], y + 0.15, u[1] + (al ? w[1] : 0)], c, true); }      // 묶은 귀
    G.tex(p);
  };
  /* 선 원통의 충돌 상자 셋(팔각에 가깝게) */
  K.round = function (x, z, r, y0, y1) {
    G.solid(x - r * 0.96, x + r * 0.96, y0, y1, z - r * 0.38, z + r * 0.38); G.solid(x - r * 0.38, x + r * 0.38, y0, y1, z - r * 0.96, z + r * 0.96); G.solid(x - r * 0.71, x + r * 0.71, y0, y1, z - r * 0.71, z + r * 0.71);
  };

  /* 간판: 글씨를 한 장의 그림에 모아 그리고 메시도 하나로 합친다. (x, y, z) 가운데, dir 바라보는 쪽 */
  const SIGNS = [];
  K.sign = (x, y, z, dir, w, h, text, bg, fg) => { SIGNS.push({ x: x, y: y, z: z, d: dir, w: w, h: h, t: text, bg: bg || '#e9e2cf', fg: fg || '#2b2a26' }); };
  /* 둥근 벽에 그린 큰 글씨(사일로): 축 (x, z), 반지름 R, 가운데 방향 a(0이면 남쪽, 커질수록 동쪽) */
  K.signArc = (x, y, z, R, a, w, h, text, bg, fg) => { SIGNS.push({ x: x, y: y, z: z, R: R, a: a, w: w, h: h, t: text, bg: bg, fg: fg }); };
  function buildSigns() {
    if (!SIGNS.length) return;
    const S = 1024, c = document.createElement('canvas'), g = c.getContext('2d'), pos = [], uv = [], nor = [], r = G.mulberry(77);
    c.width = c.height = S; g.textAlign = 'center'; g.textBaseline = 'middle';
    const L0 = SIGNS.slice().sort((a, b) => b.h - a.h), cell = [];
    for (let z = 1, end = S; end > S - 2 && z > 0.3; z *= 0.94) {        // 한 장에 다 들어갈 때까지 줄인다
      let cx = 2, cy = 2, row = 0;
      L0.forEach((s, i) => {
        const k = Math.min(150, 90 / s.h) * z, w = Math.min(S - 4, Math.max(40, Math.round(s.w * k))), h = Math.max(20, Math.round(s.h * k));
        if (cx + w + 2 > S) { cx = 2; cy += row + 3; row = 0; }
        cell[i] = [cx, cy, w, h]; cx += w + 3; row = Math.max(row, h);
      });
      end = cy + row; K.signEnd = [z, end];
    }
    for (let n = 0; n < L0.length; n++) {
      const s = L0[n], cx = cell[n][0], cy = cell[n][1], w = cell[n][2], h = cell[n][3];
      g.fillStyle = s.bg; g.fillRect(cx, cy, w, h);
      const L = s.t.split('\n'), m = L.reduce((a, q) => Math.max(a, q.length), 1);
      let f = Math.min((h * 0.78) / L.length, (w * 0.94) / (m * 0.94));
      g.fillStyle = s.fg; g.font = '800 ' + f.toFixed(0) + 'px "Malgun Gothic", sans-serif';
      while (f > 8 && L.some((q) => g.measureText(q).width > w * 0.92)) { f -= 1; g.font = '800 ' + f.toFixed(0) + 'px "Malgun Gothic", sans-serif'; }
      L.forEach((q, i) => g.fillText(q, cx + w / 2, cy + h / 2 + (i - (L.length - 1) / 2) * f * 1.12));
      g.save(); g.globalAlpha = 0.28; g.fillStyle = '#6b6256';                                  // 볕에 바래고 재가 앉은 자국
      for (let i = 0; i < 9; i++) g.fillRect(cx + r() * w * 0.94, cy + r() * h * 0.9, 1 + r() * 5, 1 + r() * h * 0.22);
      g.globalAlpha = 0.2; g.fillRect(cx, cy + h * 0.86, w, h * 0.14); g.restore();
      const d = s.d, rx = d === 's' ? 1 : d === 'n' ? -1 : 0, rz = d === 'e' ? -1 : d === 'w' ? 1 : 0, nx = d === 'e' ? 1 : d === 'w' ? -1 : 0, nz = d === 's' ? 1 : d === 'n' ? -1 : 0, a = s.w / 2, b = s.h / 2;
      const P = (i, j) => [s.x + rx * a * i, s.y + b * j, s.z + rz * a * i], U = (i, j) => [(cx + ((i + 1) / 2) * w) / S, 1 - (cy + ((1 - j) / 2) * h) / S];
      if (s.R) { const n = 12, q = (i, j) => { const t = s.a + ((i / n - 0.5) * s.w) / s.R; pos.push(s.x + Math.sin(t) * s.R, s.y + b * j, s.z + Math.cos(t) * s.R); uv.push(...U((i / n) * 2 - 1, j)); nor.push(Math.sin(t), 0, Math.cos(t)); }; for (let i = 0; i < n; i++) { q(i, -1); q(i + 1, -1); q(i + 1, 1); q(i, -1); q(i + 1, 1); q(i, 1); } continue; }
      for (const q of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { pos.push(...P(q[0], q[1])); uv.push(...U(q[0], q[1])); nor.push(nx, 0, nz); }
    }
    const t = new THREE.CanvasTexture(c), geo = new THREE.BufferGeometry();
    t.encoding = THREE.sRGBEncoding; t.anisotropy = G.isQuest ? 2 : 8;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t })); m.matrixAutoUpdate = false; m.receiveShadow = true;
    G.scene.add(m); K.signMesh = m;
  }

  /* 유리: 옆면 유리는 섬의 다른 창유리처럼 총알에 깨진다(G.glassPane이 있을 때). 지붕 유리는 여기서 따로 그리고, 위에서 떨어지면 깨지며 뚫린다 */
  const flat = [], roofs = [];                                // roofs: {x0,x1,z0,z1,y0,y1 높이 범위, v 꼭짓점 시작, dead}
  K.pane = function (alongX, f, c, y0, len, hh) {
    if (G.glassPane) return G.glassPane(alongX, f, c, y0, len, hh);
    const a = c - len / 2, b = c + len / 2, y1 = y0 + hh, p = (u, y) => (alongX ? [u, y, f] : [f, y, u]);
    for (const q of [p(a, y0), p(b, y0), p(b, y1), p(a, y0), p(b, y1), p(a, y1)]) flat.push(...q);
  };
  K.roofPane = function (a, b, c, d) {
    const xs = [a[0], b[0], c[0], d[0]], zs = [a[2], b[2], c[2], d[2]], ys = [a[1], b[1], c[1], d[1]];
    roofs.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y0: Math.min(...ys), y1: Math.max(...ys), v: flat.length / 3, dead: false });
    for (const q of [a, b, c, a, c, d]) flat.push(...q);
  };
  K.glassQuad = (a, b, c, d) => { for (const q of [a, b, c, a, c, d]) flat.push(...q); };
  let glass = null, orig = null, py = 0, wasM = false, box = null;
  function buildGlass() {
    if (!flat.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3)); g.computeVertexNormals(); orig = new Float32Array(flat);
    glass = new THREE.Mesh(g, G.glassMesh ? G.glassMesh.material : new THREE.MeshPhongMaterial({ color: 0x51707d, specular: 0xdfefff, shininess: 80, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
    glass.renderOrder = 1; glass.matrixAutoUpdate = false; G.scene.add(glass);
    if (roofs.length) box = roofs.reduce((b, p) => ({ x0: Math.min(b.x0, p.x0), x1: Math.max(b.x1, p.x1), z0: Math.min(b.z0, p.z0), z1: Math.max(b.z1, p.z1), y0: Math.min(b.y0, p.y0), y1: Math.max(b.y1, p.y1) }), Object.assign({}, roofs[0]));
  }
  G.on('init', () => { buildSigns(); buildGlass(); buildLeaves(); });
  G.on('match', () => { if (glass && roofs.some((p) => p.dead)) { const a = glass.geometry.attributes.position; a.array.set(orig); a.needsUpdate = true; for (const p of roofs) p.dead = false; } });
  G.on('tick', () => {
    const P = G.player, M = G.mantle;
    if (leaves.length && (lt = (lt + 1) % 15) === 0) { G.camera.getWorldPosition(LE); for (const q of leaves) q.m.visible = LE.x > q.x0 - q.far && LE.x < q.x1 + q.far && LE.z > q.z0 - q.far && LE.z < q.z1 + q.far && LE.y < q.y1 + q.far; }
    if (M && M.on && !wasM && G.glassHit) {                   // 유리창으로 넘어 들어가면 그 유리가 깨진다
      const dx = M.x1 - M.x0, dz = M.z1 - M.z0, l = Math.hypot(dx, dz) || 1;
      if (M.top - M.y0 < 1.4) G.glassHit(M.x0, M.top + 0.35, M.z0, dx / l, 0, dz / l, l);
    }
    wasM = !!(M && M.on);
    const y = P.y, was = py; py = y;
    if (!box || y >= was || P.hx < box.x0 || P.hx > box.x1 || P.hz < box.z0 || P.hz > box.z1 || was < box.y0 - 0.5 || y > box.y1 + 0.5) return;
    for (let i = 0; i < roofs.length; i++) {
      const p = roofs[i];
      if (p.dead || P.hx < p.x0 - 0.1 || P.hx > p.x1 + 0.1 || P.hz < p.z0 - 0.1 || P.hz > p.z1 + 0.1) continue;
      const m = (p.y0 + p.y1) / 2;
      if (was < m || y > m) continue;
      p.dead = true;
      const a = glass.geometry.attributes.position, A = a.array, j = p.v * 3;
      for (let k = 1; k < 6; k++) { A[j + k * 3] = A[j]; A[j + k * 3 + 1] = A[j + 1]; A[j + k * 3 + 2] = A[j + 2]; }
      a.needsUpdate = true;
      if (G.audio.glass) G.audio.glass(0.5, 0);
      if (G.shards) G.shards({ ax: false, f: P.hx, a: p.z0, b: p.z1, y0: m - 0.4, y1: m + 0.4 }, P.hx, m, P.hz, 0, 0);
    }
  });

  /* ── 잎 그림판: 온실 작물·흩어진 짚·이끼는 오려 낸 그림 한 장을 세운 판으로 그린다(장소마다 메시 하나, 가까울 때만) ──
     그림 여덟 칸: 0 토마토 덩굴, 1 모종, 2 딸기, 3 참외 덩굴, 4 흰 꽃, 5 주황 꽃, 6 보라 꽃, 7 짚 */
  const cards = {}, leaves = [], LE = new THREE.Vector3(); let lt = 0;
  K.card = function (kind, x, y, z, w, h, yaw, tone) { const b = cards[KEY] || (cards[KEY] = { pos: [], uv: [], col: [] }), dx = (Math.cos(yaw) * w) / 2, dz = (Math.sin(yaw) * w) / 2, u0 = (kind % 4) / 4 + 0.004, u1 = u0 + 0.242, v0 = kind < 4 ? 0.504 : 0.004, v1 = v0 + 0.492, t = tone || 1;
    for (const q of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { b.pos.push(x + dx * q[0], y + h * q[1], z + dz * q[0]); b.uv.push(q[0] < 0 ? u0 : u1, q[1] ? v1 : v0); const k = t * (q[1] ? 1 : 0.62); b.col.push(k, k, k); }
  };
  /* 포기 하나: 엇갈린 판 둘 */
  K.clump = (kind, x, y, z, w, h, yaw, tone) => { K.card(kind, x, y, z, w, h, yaw, tone); K.card(kind, x, y, z, w, h, yaw + 1.45, (tone || 1) * 0.92); };
  /* 건초 밑동에 흩어진 짚 */
  K.fringe = function (x, y, z, sx, sz) { for (const s of [-1, 1]) { K.card(7, x, y - 0.03, z + s * (sz / 2 + 0.05), sx * 1.12, 0.3, 0, 1); K.card(7, x + s * (sx / 2 + 0.05), y - 0.03, z, sz * 1.12, 0.3, Math.PI / 2, 0.95); } };
  function leafArt() {
    const S = 256, c = document.createElement('canvas'), g = c.getContext('2d'), r = G.mulberry(20317), TAU = Math.PI * 2;
    c.width = S * 4; c.height = S * 2;
    const leaf = (x, y, l, w, a, col, rib) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill(); g.fillStyle = 'rgba(0,20,0,0.22)'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, w, l, 0); g.fill(); g.strokeStyle = rib || 'rgba(214,232,160,0.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.92, 0); g.stroke(); g.restore(); };
    const G1 = ['#3f7a2c', '#4d8c34', '#5f9d3f', '#356a28', '#74ab4a'], pick = (L) => L[(r() * L.length) | 0];
    const stem = (x0, y0, x1, y1, w, col) => { g.strokeStyle = col || '#6d8a3e'; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + (r() - 0.5) * 14, (y0 + y1) / 2, x1, y1); g.stroke(); };
    const ball = (x, y, R, a, b) => { const k = g.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R); k.addColorStop(0, a); k.addColorStop(1, b); g.fillStyle = k; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); };
    const cell = (i, fn) => { g.save(); g.beginPath(); g.rect((i % 4) * S + 2, i < 4 ? 2 : S + 2, S - 4, S - 4); g.clip(); g.translate((i % 4) * S, i < 4 ? 0 : S); fn(); g.restore(); };
    /* 0 토마토: 줄을 타고 오른 줄기 둘, 갈라진 잎, 익은 열매와 덜 익은 열매 */
    cell(0, () => { for (const x of [84, 172]) { g.strokeStyle = '#c9c4a8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 250); g.stroke(); stem(x, 256, x + 4, 12, 5); for (let y = 238; y > 14; y -= 17) for (const s of [-1, 1]) { const a = (s < 0 ? Math.PI : 0) + s * (0.25 - r() * 0.7), l = 44 + r() * 22, ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; stem(x, y, ex, ey, 2); for (const t of [0.35, 0.62, 0.95]) for (const k of [-0.75, 0.75]) leaf(x + Math.cos(a) * l * t, y + Math.sin(a) * l * t, 20 + r() * 12, 8, a + k, pick(G1)); leaf(ex, ey, 24, 9, a, pick(G1)); } }
      for (const q of [[66, 200], [104, 168], [150, 208], [190, 150], [78, 118], [178, 96]]) for (let i = 0; i < 4; i++) { const k = r(); ball(q[0] + (r() - 0.5) * 24, q[1] + i * 8, 8 + r() * 3, k < 0.66 ? '#ff8a5c' : '#e9d06a', k < 0.66 ? '#b3261a' : '#7d9a34'); } });
    /* 1 모종: 어린 싹이 촘촘하다 */
    cell(1, () => { for (let i = 0; i < 26; i++) { const x = 8 + i * 9.6, h = 90 + r() * 90; stem(x, 256, x + (r() - 0.5) * 16, 256 - h, 3, '#8fb35a'); for (let k = 0; k < 5; k++) leaf(x + (r() - 0.5) * 6, 256 - h * (0.4 + k * 0.15), 26 + r() * 20, 9, -Math.PI / 2 + (k % 2 ? 1 : -1) * (0.5 + r() * 0.8), pick(['#5fa23c', '#74b548', '#4d8f34', '#8cc45c'])); } });
    /* 2 딸기: 세 갈래 잎, 늘어진 열매, 흰 꽃 */
    cell(2, () => { for (let i = 0; i < 22; i++) { const x = 26 + r() * 204, y = 60 + r() * 104, t = r() * 0.9 - 0.45; stem(128 + (x - 128) * 0.35, 190, x, y, 2.4, '#8aa04a'); for (const k of [-1.0, 0, 1.0]) leaf(x, y, 38 + r() * 10, 17, -Math.PI / 2 + t + k, pick(G1)); } for (let i = 0; i < 9; i++) { const x = 24 + i * 26 + r() * 10, y = 196 + r() * 34; stem(x + 6, 168, x, y, 2, '#8aa04a'); g.fillStyle = r() < 0.75 ? '#c9241f' : '#e8d9a0'; g.beginPath(); g.moveTo(x - 10, y - 4); g.quadraticCurveTo(x, y - 14, x + 10, y - 4); g.quadraticCurveTo(x + 7, y + 13, x, y + 18); g.quadraticCurveTo(x - 7, y + 13, x - 10, y - 4); g.fill(); g.fillStyle = 'rgba(255,240,180,0.8)'; for (let k = 0; k < 5; k++) g.fillRect(x - 5 + r() * 10, y - 3 + r() * 12, 1.6, 2); leaf(x, y - 8, 10, 4, 0.4, '#4d8c34'); leaf(x, y - 8, 10, 4, 2.7, '#4d8c34'); } for (let i = 0; i < 5; i++) { const x = 40 + r() * 176, y = 50 + r() * 80; for (let k = 0; k < 5; k++) ball(x + Math.cos(k * 1.257) * 6, y + Math.sin(k * 1.257) * 6, 5, '#ffffff', '#d9dccc'); ball(x, y, 4, '#ffe27a', '#c99a2a'); } });
    /* 3 참외 덩굴: 낮고 넓은 잎, 노란 열매와 꽃 */
    cell(3, () => { for (let i = 0; i < 30; i++) { const x = 20 + r() * 216, y = 108 + r() * 126, R = 20 + r() * 14; stem(128, 250, x, y, 2.5); g.fillStyle = pick(G1); g.beginPath(); for (let k = 0; k <= 10; k++) { const a = (k / 10) * TAU, q = R * (k % 2 ? 1.08 : 0.86); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8); } g.fill(); g.strokeStyle = 'rgba(210,228,150,0.4)'; g.lineWidth = 1.3; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x, y + R * 0.4); g.lineTo(x + Math.cos(k * 0.7 + 3.5) * R * 0.85, y + Math.sin(k * 0.7 + 3.5) * R * 0.65); g.stroke(); } } for (const q of [[52, 226], [128, 214], [204, 230]]) { g.save(); g.translate(q[0], q[1]); g.scale(1.45, 1); ball(0, 0, 18, '#ffe98a', '#c08a1a'); g.strokeStyle = 'rgba(255,250,214,0.85)'; g.lineWidth = 2; for (const k of [-8, 0, 8]) { g.beginPath(); g.moveTo(-15, k); g.quadraticCurveTo(0, k * 1.3, 15, k); g.stroke(); } g.restore(); } for (let i = 0; i < 6; i++) ball(30 + r() * 196, 104 + r() * 60, 7, '#fff0a0', '#e0a820'); });
    /* 4·5·6 꽃: 줄기 끝에 겹꽃 */
    [['#ffffff', '#d9dfe0', '#e8b83a'], ['#ffc46a', '#d9641a', '#6a2f10'], ['#cfa8f2', '#6f45ae', '#ffe08a']].forEach((C3, n) => cell(4 + n, () => { for (let i = 0; i < 15; i++) { const x = 20 + r() * 216, y = 34 + r() * 100; stem(128 + (x - 128) * 0.6, 256, x, y, 3); for (let k = 0; k < 4; k++) leaf(128 + (x - 128) * (0.65 + k * 0.08), 236 - k * 26, 34, 10, r() * -3.1, pick(G1)); } for (let i = 0; i < 17; i++) { const x = 24 + r() * 208, y = 26 + r() * 118, R = 13 + r() * 6; for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; g.save(); g.translate(x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.5); g.rotate(a); g.scale(1.5, 0.8); ball(0, 0, R * 0.42, C3[0], C3[1]); g.restore(); } ball(x, y, R * 0.34, C3[2], C3[2]); } }));
    /* 7 짚: 밑으로 갈수록 빽빽하다 */
    cell(7, () => { for (let i = 0; i < 260; i++) { const x = r() * 256, h = 40 + r() * r() * 210, a = (r() - 0.5) * 1.9; g.strokeStyle = pick(['#d9b45c', '#c39a40', '#e8cc80', '#a57e30', '#f0dc9c']); g.lineWidth = 2 + r() * 2.6; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + Math.sin(a) * h * 0.8, 256 - Math.cos(a) * h * 0.8); g.stroke(); } });
    /* 비친 데의 숨은 빛깔을 잎 빛으로 채워 멀리서 검은 테두리가 생기지 않게 한다 */
    const im = g.getImageData(0, 0, c.width, c.height).data, out = new Uint8Array(im.length), W = c.width, HH = c.height;
    for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = ((HH - 1 - y) * W + x) * 4, st = y >= S && x >= S * 3; if (im[i + 3] > 24) { out[j] = im[i]; out[j + 1] = im[i + 1]; out[j + 2] = im[i + 2]; } else { out[j] = st ? 190 : 74; out[j + 1] = st ? 150 : 128; out[j + 2] = st ? 70 : 50; } out[j + 3] = im[i + 3]; }
    const t = new THREE.DataTexture(out, W, HH, THREE.RGBAFormat); t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = G.isQuest ? 2 : 6; t.needsUpdate = true;
    return t;
  }
  function buildLeaves() {
    const keys = Object.keys(cards);
    if (!keys.length) return;
    const m = new THREE.MeshLambertMaterial({ map: leafArt(), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
    m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };      // 판의 뒷면도 앞면과 같은 빛을 받는다
    const mat = G.cloudify ? G.cloudify(m) : m;
    for (const k of keys) {
      const b = cards[k], g = new THREE.BufferGeometry(), n = b.pos.length / 3, nor = new Float32Array(n * 3), q = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y1: -1e9, far: G.isQuest ? 55 : 90 };
      for (let i = 0; i < n; i++) { nor[i * 3 + 1] = 0.96; nor[i * 3 + 2] = 0.28; q.x0 = Math.min(q.x0, b.pos[i * 3]); q.x1 = Math.max(q.x1, b.pos[i * 3]); q.z0 = Math.min(q.z0, b.pos[i * 3 + 2]); q.z1 = Math.max(q.z1, b.pos[i * 3 + 2]); q.y1 = Math.max(q.y1, b.pos[i * 3 + 1]); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.computeBoundingSphere();
      q.m = new THREE.Mesh(g, mat); q.m.matrixAutoUpdate = false; q.m.receiveShadow = true; q.n = n / 3; q.key = k; G.scene.add(q.m); leaves.push(q); delete cards[k];
    }
  }
  K.leaves = leaves;


  /* 장소 하나의 자리에서 짓는 도구. 자리는 장소 한가운데에서 잰 (x, z)이고, b는 땅에서, a는 정해진 높이(절대)에서 밑면을 잰다 */
  K.at = function (P) {
    const X = P.x, Z = P.z, L = { P: P, X: X, Z: Z, y: P.y };
    L.g = (x, z) => G.heightAt(X + x, Z + z);
    L.b = (x, y, z, sx, sy, sz, c, s) => G.box(X + x, L.g(x, z) + y + sy / 2, Z + z, sx, sy, sz, c, s);
    L.a = (x, y, z, sx, sy, sz, c, s) => G.box(X + x, y + sy / 2, Z + z, sx, sy, sz, c, s);
    L.cyl = (x, y, z, r0, r1, h, n, c) => G.cyl(X + x, y, Z + z, r0, r1, h, n, c);
    L.solid = (x0, x1, y0, y1, z0, z1) => G.solid(X + x0, X + x1, y0, y1, Z + z0, Z + z1);
    L.loot = (x, z, t, y) => { const s = { x: X + x, z: Z + z }; if (t) s.t = t; if (y !== undefined) s.y = y; G.lootSpots.push(s); };
    L.foot = (x0, x1, z0, z1) => G.footprints.push({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1 });
    L.car = (x, z, a) => G.carSpots.push({ x: X + x, z: Z + z, a: a });
    L.plant = (k, x, z, s) => G.plant(k, X + x, Z + z, s);
    L.sign = (x, y, z, d, w, h, t, bg, fg) => K.sign(X + x, y, Z + z, d, w, h, t, bg, fg);

    /* 울타리: 축을 따라 (x0, z0)에서 (x1, z1)까지. 가로대는 땅을 따라 기울고, 위 가로대와 기둥만 막는다(사이로 총알이 지나가고, 짚고 넘을 수 있다) */
    L.fence = function (x0, z0, x1, z1, o) {
      o = o || {};
      const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = ax ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(Math.abs(len) / (o.step || 2.5))), col = o.c || WHITE, H = o.h || 1.12, r = G.mulberry(Math.round((x0 * 7 + z0 * 13 + x1) * 10) + 991);
      const p = G.tex(T.wood);
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n;
        L.b(x, -0.2, z, 0.13, H + 0.32, 0.13, o.pc || col, false);
        if (i === n) break;
        const xb = x0 + ((x1 - x0) * (i + 1)) / n, zb = z0 + ((z1 - z0) * (i + 1)) / n, ya = L.g(x, z), yb = L.g(xb, zb), ym = (ya + yb) / 2, broke = r() < (o.broken || 0);
        for (const h of o.rails || [0.5, H - 0.14]) {
          if (broke && h > 0.7) { beam([X + x, ya + h, Z + z], [X + (x + xb) / 2, ym + 0.08, Z + (z + zb) / 2], 0.06, 0.13, col); continue; }      // 한쪽이 떨어져 늘어진 가로대
          beam([X + x, ya + h, Z + z], [X + xb, yb + h, Z + zb], 0.06, 0.13, col);
          if (h > 0.7) L.solid(Math.min(x, xb) - (ax ? 0 : 0.05), Math.max(x, xb) + (ax ? 0 : 0.05), ym + h, ym + h + 0.13, Math.min(z, zb) - (ax ? 0.05 : 0), Math.max(z, zb) + (ax ? 0.05 : 0));
        }
      }
      G.tex(p);
    };
    /* 네모난 건초 더미 하나(짚고 오를 수 있다): y는 땅에서 */
    L.bale = function (x, y, z, along, k) {
      const l = 1.9 * (k || 1), w = 0.95, h = 0.9, p = G.tex(T.grass);
      L.b(x, y, z, along ? l : w, h, along ? w : l, STRAW);
      G.tex(T.plaster);
      for (const s of [-0.28, 0.28]) L.b(x + (along ? s * l : 0), y + 0.005, z + (along ? 0 : s * l), along ? 0.04 : w + 0.02, h, along ? w + 0.02 : 0.04, 0x6a5426, false);      // 묶은 끈
      if (y < 0.1) K.fringe(X + x, L.g(x, z), Z + z, along ? l : w, along ? w : l);
      G.tex(p);
    };
    /* 둥근 건초 더미 */
    L.roll = function (x, z, ax, wrap) {
      const y = L.g(x, z), R = 0.78, W = 1.35, p = G.tex(wrap ? T.plaster : T.grass);
      drumH(X + x, y + R - 0.06, Z + z, R, W, ax, 10, wrap ? 0xcfd6d2 : STRAW, wrap ? 0xb9c2bf : 0xd6ae58);
      if (!wrap) K.fringe(X + x, y, Z + z, ax === 'x' ? W : R * 1.5, ax === 'x' ? R * 1.5 : W);
      G.tex(p);
      L.solid(x - (ax === 'x' ? W / 2 : R * 0.9), x + (ax === 'x' ? W / 2 : R * 0.9), y, y + R * 1.8, z - (ax === 'x' ? R * 0.9 : W / 2), z + (ax === 'x' ? R * 0.9 : W / 2));
    };
    /* 나무 상자 무더기: 깔판 위에 n단. top 색이 있으면 맨 위에 농산물이 보인다 */
    L.pallet = function (x, z, n, top, sx, sz) {
      sx = sx || 1.2; sz = sz || 1.05;
      const p = G.tex(T.wood), h = 0.34 * n;
      L.b(x, 0, z, sx, 0.13, sz, OLDW, false); L.b(x, 0.13, z, sx - 0.06, h, sz - 0.06, 0xa8834f);
      for (let i = 1; i < n; i++) L.b(x, 0.12 + i * 0.34, z, sx - 0.03, 0.05, sz - 0.03, DARKW, false);
      if (top) { G.tex(T.grass); for (const a of [-0.27, 0.27]) for (const b of [-0.24, 0.24]) L.b(x + a * sx, 0.13 + h - 0.02, z + b * sz, sx * 0.44, 0.12, sz * 0.4, top, false); }
      L.solid(x - sx / 2, x + sx / 2, L.g(x, z), L.g(x, z) + 0.13 + h, z - sz / 2, z + sz / 2);
      G.tex(p);
    };
    L.barrel = function (x, z, c) { const y = L.g(x, z), p = G.tex(T.steel); L.cyl(x, y, z, 0.3, 0.3, 0.9, 9, c); L.solid(x - 0.28, x + 0.28, y, y + 0.9, z - 0.28, z + 0.28); G.tex(p); };
    /* 구유: 돌통에 물 */
    L.trough = function (x, z, along, c) { const p = G.tex(T.stone); L.b(x, -0.1, z, along ? 2.4 : 0.8, 0.82, along ? 0.8 : 2.4, c || 0x6d6b68); G.tex(T.plaster); L.b(x, 0.7, z, along ? 2.16 : 0.56, 0.03, along ? 0.56 : 2.16, 0x24414f, false); G.tex(p); };
    /* 멈춰 선 짐차: 앞이 dir 쪽. 짐칸에 load(함수: 짐칸 바닥 높이를 받아 짐을 놓는다) */
    L.truck = function (x, z, dir, col, load) {
      const ns = dir === 'n' || dir === 's', k = dir === 's' || dir === 'e' ? 1 : -1, y = L.g(x, z), p = G.tex(T.plaster);
      const q = (u, yb, v, lu, h, lv, c, s) => L.a(x + (ns ? v : u * k), y + yb, z + (ns ? u * k : v), ns ? lv : lu, h, ns ? lu : lv, c, s);
      q(1.75, 0.55, 0, 1.5, 0.75, 1.85, col); q(1.62, 1.3, 0, 1.2, 0.72, 1.7, col); q(1.66, 1.36, 0, 1.2, 0.5, 1.74, 0x1e2a30, false); q(1.62, 2.02, 0, 1.26, 0.07, 1.76, col, false);
      G.tex(T.steel); q(-0.75, 0.62, 0, 3.4, 0.14, 1.9, 0x4a4f52); q(2.52, 0.5, 0, 0.1, 0.22, 1.86, IRON, false); q(0, 0.42, 0, 4.4, 0.16, 0.9, IRON, false);
      for (const s of [-0.72, 0.72]) q(2.51, 0.86, s, 0.04, 0.2, 0.3, 0xf2efdc, false);
      G.tex(T.wood); for (const s of [-0.93, 0.93]) q(-0.75, 0.76, s, 3.4, 0.4, 0.06, OLDW); q(-2.43, 0.76, 0, 0.06, 0.4, 1.86, OLDW);
      G.tex(T.plaster);
      for (const u of [1.6, -1.55]) for (const s of [-0.82, 0.82]) { const wx = x + (ns ? s : u * k), wz = z + (ns ? u * k : s); drumH(X + wx, y + 0.4, Z + wz, 0.4, 0.26, ns ? 'x' : 'z', 10, 0x1c1c1e, 0x3f4346); }
      if (load) load(y + 0.76, q);
      G.tex(p);
    };
    return L;
  };

  /* 큰 채(헛간·창고·보일러실): 벽마다 뚫을 곳을 마음대로 적는다. 속은 서까래까지 트여 있다.
     o: x, z(장소 좌표) w, d, h, y / wall, tex, base(밑동 돌벽 높이), trim, roofC, rh(지붕 높이), ax(참이면 용마루가 x를 따라간다), flat(평지붕) / open {n: [{c, w, y0, y1, door}], …} */
  K.hall = function (L, o) {
    const X = L.X + o.x, Z = L.Z + o.z, w = o.w, d = o.d, H = o.h, TH = 0.26, x0 = X - w / 2, x1 = X + w / 2, z0 = Z - d / 2, z1 = Z + d / 2, trim = o.trim || WHITE, BH = o.base || 0, prev = G.tex(T.concrete);
    let lo = 1e9, hi = -1e9;
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const g = G.heightAt(X + (a * w) / 2, Z + (b * d) / 2); lo = Math.min(lo, g); hi = Math.max(hi, g); }
    const Y = o.y === undefined ? hi + 0.04 : o.y, NS = (s) => s === 'n' || s === 's', doors = [];
    if (Y - lo > 0.12) G.box(X, (Y + lo - 0.5) / 2, Z, w + 0.2, Y - lo + 0.5, d + 0.2, 0x77736a);
    G.tex(o.ft === undefined ? T.concrete : o.ft); G.box(X, Y + 0.03, Z, w - 0.1, 0.06, d - 0.1, o.floor || 0x857b6c, false);
    G.decks.push({ x0: x0, x1: x1, z0: z0, z1: z1, y: Y + 0.06 });
    for (const s of ['n', 's', 'w', 'e']) {
      const ns = NS(s), f = s === 'n' ? z0 + TH / 2 : s === 's' ? z1 - TH / 2 : s === 'w' ? x0 + TH / 2 : x1 - TH / 2, a = (ns ? x0 : z0) + TH, b = (ns ? x1 : z1) - TH, m = ns ? X : Z, list = (o.open && o.open[s]) || [];
      const seg = (p, q, l, h) => {
        if (q - p < 0.03 || h - l < 0.03) return;
        if (BH && l < BH - 0.01 && h > BH + 0.01) { seg(p, q, l, BH); seg(p, q, BH, h); return; }
        if (h > H - 0.005) h = H - 0.01;                       // 벽 안쪽 면이 방 빛의 테두리(지붕 밑) 안에 온전히 들게 한다
        const low = BH && h <= BH + 0.01; G.tex(low ? T.stone : o.tex === undefined ? T.wood : o.tex);
        const t = low ? TH + 0.1 : TH, c = low ? o.baseC || 0x716d66 : o.wall;
        if (ns) G.box((p + q) / 2, Y + (l + h) / 2, f, q - p, h - l, t, c); else G.box(f, Y + (l + h) / 2, (p + q) / 2, t, h - l, q - p, c);
      };
      /* 뚫린 곳들의 위아래 경계로 벽을 가로 띠로 자르고, 띠마다 막힌 데를 길게 채운다(위아래로 겹친 창도 된다). 세로로 이어지는 토막은 하나로 잇는다 */
      const ys = [0, H]; for (const q of list) ys.push(q.y0, Math.min(H, q.y1));
      ys.sort((p, q) => p - q);
      if (ns) { seg(x0, a, 0, H); seg(b, x1, 0, H); }          // 귀퉁이는 따로: 긴 벽면이 통째로 방 안에 든다
      let run = [];
      for (let i = 0; i < ys.length - 1; i++) {
        const l = ys[i], h = ys[i + 1], c = (l + h) / 2, now = [];
        if (h - l < 0.01) continue;
        let cur = a;
        for (const e of list.filter((q) => c > q.y0 && c < q.y1).sort((p, q) => p.c - q.c)) { if (m + e.c - e.w / 2 > cur + 0.01) now.push([cur, m + e.c - e.w / 2, l, h]); cur = Math.max(cur, m + e.c + e.w / 2); }
        if (cur < b - 0.01) now.push([cur, b, l, h]);
        for (const q of now) { const e = run.find((e) => Math.abs(e[0] - q[0]) < 0.01 && Math.abs(e[1] - q[1]) < 0.01); if (e) { q[2] = e[2]; e[4] = 1; } }
        for (const e of run) if (!e[4]) seg(e[0], e[1], e[2], e[3]);
        run = now;
      }
      for (const e of run) seg(e[0], e[1], e[2], e[3]);
      G.tex(T.wood);
      const out = s === 'n' || s === 'w' ? -1 : 1, fo = s === 'n' ? z0 : s === 's' ? z1 : s === 'w' ? x0 : x1;
      const on = (c, y, off, len, h, dep, col) => { if (ns) G.box(X + c, Y + y, fo + out * off, len, h, dep, col, false); else G.box(fo + out * off, Y + y, Z + c, dep, h, len, col, false); };
      for (const q of list) {
        if (q.door) doors.push({ s: s, c: q.c, w: q.w, h: q.y1, f: 0 });
        if (q.bare) continue;
        const mh = (q.y0 + q.y1) / 2, hh = q.y1 - q.y0;
        for (const k of [-1, 1]) on(q.c + k * (q.w / 2 + 0.06), mh, 0.01, 0.13, hh, 0.32, trim);
        on(q.c, q.y1 + 0.07, 0.01, q.w + 0.26, 0.14, 0.32, trim);
        if (!q.door) on(q.c, q.y0 - 0.04, 0.03, q.w + 0.26, 0.09, 0.36, trim);
      }
    }
    const top = Y + H, rc = o.roofC || 0x4f5a60;
    if (o.flat) {
      G.tex(T.concrete); G.box(X, top + 0.1, Z, w + 0.5, 0.2, d + 0.5, rc); G.tex(T.plaster); G.ceil(X, top, Z, w, d, 0xc4beb0);
      if (o.parapet) { G.tex(o.tex === undefined ? T.wood : o.tex); for (const s of [-1, 1]) { G.box(X, top + 0.2 + o.parapet / 2, Z + s * (d / 2 + 0.12), w + 0.4, o.parapet, 0.18, o.wall); G.box(X + s * (w / 2 + 0.12), top + 0.2 + o.parapet / 2, Z, 0.18, o.parapet, d + 0.06, o.wall); } }
    } else {
      const ax = o.ax === undefined ? w >= d : o.ax, ov = 0.55, rh = o.rh || (ax ? d : w) * 0.29, e = top - 0.08, U0 = (ax ? x0 : z0) - ov, U1 = (ax ? x1 : z1) + ov, V0 = (ax ? z0 : x0) - ov, V1 = (ax ? z1 : x1) + ov, vm = (V0 + V1) / 2, k = 0.14, p = (u, v, y) => (ax ? [u, y, v] : [v, y, u]);
      G.tex(T.ribbed);
      for (const V of [V0, V1]) { const s = V < vm ? -1 : 1, n = ax ? [0, 1, s] : [s, 1, 0], nd = [0, -1, 0]; K.sunlit(() => face(p(U0, V, e + k), p(U1, V, e + k), p(U1, vm, e + rh + k), p(U0, vm, e + rh + k), n, rc)); G.tex(T.wood); face(p(U0, V, e), p(U1, V, e), p(U1, vm, e + rh), p(U0, vm, e + rh), nd, o.under || 0xb39c78); G.tex(T.ribbed); }
      G.tex(T.wood);
      for (const u of [U0, U1]) for (const V of [V0, V1]) G.quad(p(u, V, e - 0.06), p(u, V, e + k), p(u, vm, e + rh + k), p(u, vm, e + rh - 0.1), trim, true);
      for (const V of [V0, V1]) G.quad(p(U0, V, e), p(U1, V, e), p(U1, V, e + k), p(U0, V, e + k), trim, true);
      G.box(ax ? X : vm, e + rh + k + 0.02, ax ? vm : Z, ax ? U1 - U0 : 0.3, 0.1, ax ? 0.3 : U1 - U0, trim, false);
      G.tex(o.tex === undefined ? T.wood : o.tex);
      const Va = ax ? z0 : x0, Vb = ax ? z1 : x1, hAt = (v) => e + (1 - Math.abs(v - vm) / (vm - V0)) * rh;
      for (const u of [(ax ? x0 : z0) + 0.05, (ax ? x1 : z1) - 0.05]) { G.quad(p(u, Va, e), p(u, vm, e), p(u, vm, hAt(vm)), p(u, Va, hAt(Va)), o.wall, true); G.quad(p(u, Vb, e), p(u, vm, e), p(u, vm, hAt(vm)), p(u, Vb, hAt(Vb)), o.wall, true); }
      const m = Math.max(3, Math.ceil(rh / 0.42)), q = (a, b, y0, y1) => { const A = p(U0, a, 0), B = p(U1, b, 0); G.solid(Math.min(A[0], B[0]), Math.max(A[0], B[0]), y0, y1, Math.min(A[2], B[2]), Math.max(A[2], B[2])); };
      for (let i = 0; i < m; i++) {                          // 밟는 계단: 두 면에 따로(속은 비어 있다)
        const y1 = e + rh * ((i + 0.6) / m) + k, a = (vm - V0) * (i / m), b = (vm - V0) * ((i + 1) / m) + (i < m - 1 ? 0.02 : 0);
        q(V0 + a, V0 + b, y1 - rh / m - 0.12, y1); q(V1 - b, V1 - a, y1 - rh / m - 0.12, y1);
      }
      for (const u of [ax ? x0 : z0, (ax ? x1 : z1) - TH]) for (let i = 0; i < 4; i++) {      // 박공 벽의 충돌 상자(위로 갈수록 좁다)
        const hw = ((Vb - Va) / 2) * (1 - (i + 0.5) / 4), A = p(u, vm - hw, 0), B = p(u + TH, vm + hw, 0); G.solid(Math.min(A[0], B[0]), Math.max(A[0], B[0]), top + (rh * i) / 4 - 0.02, top + (rh * (i + 1)) / 4, Math.min(A[2], B[2]), Math.max(A[2], B[2]));
      }
      if (o.truss !== false) {                               // 지붕틀: 가로보, 가운데 기둥, 서까래
        const n = Math.max(1, Math.round((U1 - U0) / 4.6)), L0 = ax ? x0 : z0, L1 = ax ? x1 : z1;
        G.tex(T.wood);
        for (let i = 1; i < n; i++) { const u = L0 + ((L1 - L0) * i) / n, c = o.beamC || DARKW; if (ax) G.box(u, top - 0.12, Z, 0.2, 0.24, d - 0.3, c, false); else G.box(X, top - 0.12, u, w - 0.3, 0.24, 0.2, c, false); G.box(ax ? u : X, top + rh / 2 - 0.1, ax ? Z : u, 0.16, rh - 0.1, 0.16, c, false); }
      }
    }
    G.tex(prev);
    G.footprints.push({ x0: x0, x1: x1, z0: z0, z1: z1 });
    const out = { x0: x0, x1: x1, z0: z0, z1: z1, y: Y, h: H, n: 1, top: top, stair: null, floorY: () => Y + 0.06, doors: doors, roof: o.flat ? 'flat' : 'gable', access: false, open: true };
    G.blds.push(out);
    return out;
  };

  /* 집 안의 나무 층계(판으로 알리지 않는다: 밑으로도 사람이 다니는 다락에 쓴다). 장소 좌표, 절대 높이 */
  K.stair = function (L, x, z, dir, y0, y1, w, c, B) {
    const m = Math.ceil((y1 - y0) / 0.29), dx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dz = dir === 's' ? 1 : dir === 'n' ? -1 : 0, rise = (y1 - y0) / m, R = 0.3, p = G.tex(T.wood);
    for (let i = 0; i < m; i++) { const e = R * (i + 0.5), t = y0 + rise * (i + 1), b = Math.max(y0, t - 0.55); L.a(x + dx * e, b, z + dz * e, dx ? R : w, t - b, dx ? w : R, c || (i % 2 ? 0x7d6a52 : 0x86735a)); }
    const q = (u, v, yy) => [L.X + x + dx * u + (dz ? v : 0), yy, L.Z + z + dz * u + (dx ? v : 0)], U = R * m;
    G.quad(q(0, -w / 2, y0 - 0.25), q(U, -w / 2, y1 - 0.56), q(U, w / 2, y1 - 0.56), q(0, w / 2, y0 - 0.25), 0x6a5a46, true);
    G.tex(p);
    if (B) G.stairs.push({ x0: L.X + x - dx * 0.4, z0: L.Z + z - dz * 0.4, y0: y0, x1: L.X + x + dx * (U + 0.4), z1: L.Z + z + dz * (U + 0.4), y1: y1, b: G.blds.indexOf(B), f: 0 });
    return { x: x + dx * R * m, z: z + dz * R * m };
  };
  /* 바닥 색을 되돌리는 붓: 다진 땅(흙빛)을 풀밭으로. 길 위에는 쓰지 않는다 */
  K.grass = function (g, P, k, x, z, w, d, a) {
    const o = g.globalCompositeOperation;
    g.globalCompositeOperation = 'source-over'; g.filter = 'blur(' + (2.2 * k).toFixed(1) + 'px)'; g.fillStyle = 'rgba(0,0,0,' + (a || 0.85) + ')'; g.fillRect(P(x - w / 2), P(z - d / 2), w * k, d * k); g.filter = 'none'; g.globalCompositeOperation = o;
  };
  K.paint = function (g, P, k, x, z, w, d, c, soft) { g.filter = 'blur(' + ((soft || 1.2) * k).toFixed(1) + 'px)'; g.fillStyle = c; g.fillRect(P(x - w / 2), P(z - d / 2), w * k, d * k); g.filter = 'none'; };
  K.C = { WOOD: WOOD, DARKW: DARKW, OLDW: OLDW, STEEL: STEEL, IRON: IRON, BASALT: BASALT, STRAW: STRAW, WHITE: WHITE };
})();
