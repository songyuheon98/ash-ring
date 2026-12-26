/* 잿빛 고리 · ship — 비행선의 기낭·줄·추진기·등과 땅에 지는 그림자, 갑판에 걸린 명단판(그때그때 다시 그린다).
   갑판(places6.js)까지 한 묶음(G.shipG)으로 모아, 판이 시작되면 섬 위를 가로지르고(flight.js) 대기실·훈련장에서는 섬 한가운데 제자리에 떠 있는다 */
(function () {
  'use strict';
  const G = window.G, S = G.SHIP, Y = S.y;
  const BAND = 0x8a3b2e, DARK = 0x2c3136, STEEL = 0x6d7478, ROPE = 0x4b4235, RX = 4.7, RZ = 20, EY = Y + 15.6, EZ = -2;
  const props = [], discs = [], lamps = [];
  let board, away = false, shade = null, grp = null, spin = 0;

  /* 기낭의 반지름(뱃머리에서 꼬리까지 u: 1 → -1) */
  const fat = (u) => RX * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), u > 0 ? 2.5 : 1.8)));
  /* 기낭 하나: 뱃머리(+z)는 뭉툭하고 꼬리는 뾰족한 시가 모양. 세로 조각마다 색을 조금씩 달리한다 */
  function envelope(ex, pos, nor, col) {
    const pts = [], NS = 22;
    for (let i = 0; i <= NS; i++) { const u = (i / NS) * 2 - 1; pts.push(new THREE.Vector2(fat(u) + 0.001, u * RZ)); }
    const g = new THREE.LatheGeometry(pts, 24).toNonIndexed();
    g.rotateX(Math.PI / 2);
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, u = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 / RZ;
      const gore = Math.floor(((Math.atan2(cy, cx) / 6.2832 + 1) % 1) * 24);
      let hex = gore % 2 ? 0xd9d3c4 : 0xc9c2b0;
      if (Math.abs(Math.abs(u) - 0.32) < 0.05) hex = BAND; else if (u > 0.9) hex = 0x3a4046; else if (cy < -RX * 0.66) hex = 0x9c9584;
      const c = G.hexRGB(hex), sh = 1 - 0.16 * Math.max(0, -cy / RX);
      for (let k = i; k < i + 3; k++) {
        pos.push(p.getX(k) + ex, p.getY(k) + EY, p.getZ(k) + EZ); nor.push(n.getX(k), n.getY(k), n.getZ(k)); col.push(c[0] * sh, c[1] * sh, c[2] * sh);
      }
    }
    g.dispose();
  }
  /* 기낭 바깥 옆구리에 그린 표식: 한쪽이 끊어진 고리와 그 틈의 점. 겉면의 휜 모양을 따라 붙인다 */
  function emblem(sx, pos, nor, col) {
    const c = G.hexRGB(0x23272b), e = G.hexRGB(0xc2461f), at = (z, y, lift) => { const r = fat(z / RZ) + lift, v = G.clamp(y, -r * 0.98, r * 0.98); return [sx * (5.7 + Math.sqrt(r * r - v * v)), EY + v, EZ + z]; };
    const quad = (a, b, d, f, k) => { for (const q of sx > 0 ? [a, d, b, b, d, f] : [a, b, d, b, f, d]) { pos.push(q[0], q[1], q[2]); nor.push(sx, 0.05, 0); col.push(k[0], k[1], k[2]); } };
    const ring = (cz, cy, r0, r1, a0, a1, n, k) => { for (let i = 0; i < n; i++) { const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n, w = (a, r) => at(cz + Math.cos(a) * r, cy + Math.sin(a) * r, 0.05); quad(w(p, r0), w(p, r1), w(q, r0), w(q, r1), k); } };
    ring(-0.4, 0.5, 1.75, 2.35, 1.15, 6.2832 + 0.35, 34, c);
    ring(-0.4 + Math.cos(0.75) * 2.05, 0.5 + Math.sin(0.75) * 2.05, 0.001, 0.42, 0, 6.2832, 12, e);
  }

  G.initShip = function () {
    grp = G.shipG = new THREE.Group();
    G.scene.add(grp);
    const pos = [], nor = [], col = [], parts = [], glow = [];
    for (const sx of [-1, 1]) {
      const ex = sx * 5.7;
      envelope(ex, pos, nor, col); emblem(sx, pos, nor, col);
      parts.push(['box', BAND, ex, EY, EZ - RZ * 0.84, 0.14, 6.4, 3.6], ['box', BAND, ex, EY, EZ - RZ * 0.84, 6.4, 0.14, 3.6],            // 꼬리 날개와 방향타
        ['box', 0xd9d3c4, ex, EY, EZ - RZ * 0.965, 0.1, 5.4, 1.1], ['box', 0xd9d3c4, ex, EY, EZ - RZ * 0.965, 5.4, 0.1, 1.1]);
      for (const k of [[1, 1], [1, -1]]) parts.push(['bone', ROPE, ex + 3 * k[0], EY, EZ - RZ * 0.8, ex, EY + 3 * k[1], EZ - RZ * 0.8, 0.03], ['bone', ROPE, ex - 3 * k[0], EY, EZ - RZ * 0.8, ex, EY + 3 * k[1], EZ - RZ * 0.8, 0.03]);
      for (const z of [-16.6, -8, 2, 12.6]) parts.push(['bone', DARK, sx * 7.85, Y + 1.1, z, ex, EY - RX * 0.9, z * 0.92, 0.045]);        // 굵은 버팀줄
      /* 기낭 옆구리를 따라 맨 굵은 밧줄 하나와, 거기서 난간으로 내려오는 가는 줄들 */
      let last = null;
      for (let i = 0; i <= 10; i++) {
        const z = -15 + i * 2.9, r = fat((z - EZ) / RZ) + 0.04, sag = i % 2 ? 0 : -0.35, y = -RX * 0.3 + sag, x = ex + sx * Math.sqrt(Math.max(0.01, r * r - y * y));
        if (last) parts.push(['bone', ROPE, last[0], last[1], last[2], x, EY + y, z, 0.055]);
        last = [x, EY + y, z];
        if (i % 2 === 0 && z < 12.9) parts.push(['bone', ROPE, x, EY + y, z, sx * 7.9, Y + 1.1, z * 0.96 - 0.4, 0.026]);
      }
      /* 추진기: 팔 셋, 배가 부른 몸통, 앞 흡입구, 배기관 */
      parts.push(['bone', DARK, sx * 7.9, Y - 0.2, -13, sx * 10.4, Y + 1.0, -13, 0.1], ['bone', DARK, sx * 7.9, Y + 1.0, -14.2, sx * 10.4, Y + 1.0, -13.4, 0.07], ['bone', DARK, sx * 7.9, Y - 0.2, -11.4, sx * 10.4, Y + 0.8, -12.4, 0.07],
        ['cyl', DARK, sx * 10.6, Y + 1.0, -13, 0.62, 2.6, 0.62, 1.5708], ['cyl', BAND, sx * 10.6, Y + 1.0, -13.5, 0.67, 0.34, 0.67, 1.5708], ['dome', STEEL, sx * 10.6, Y + 1.0, -14.3, 0.6, 0.9, 0.6, -1.5708],
        ['bone', 0x1c2024, sx * 11.0, Y + 1.5, -13.2, sx * 11.25, Y + 1.75, -14.6, 0.09]);
      /* 배 밑: 착륙 활대와 옆 창 */
      parts.push(['bone', DARK, sx * 3.6, Y - 4.0, -9.5, sx * 3.6, Y - 4.0, 6.5, 0.1]);
      for (const z of [-7, -1.5, 4]) parts.push(['bone', DARK, sx * 3.0, Y - 2.8, z, sx * 3.6, Y - 4.0, z + 0.4, 0.07]);
      for (let i = 0; i < 9; i++) glow.push(['box', 0xe8b45c, sx * 6.27, Y - 1.3, -12.2 + i * 2.6, 0.04, 0.42, 0.9]);
      for (const z of [8.4, -6.4]) parts.push(['box', 0x23272b, sx * 6.3, Y - 1.4, z + 1.3, 0.12, 1.3, 0.16]);
      glow.push(['box', 0xfff0c4, sx * 7.98, Y - 0.36, 12.6, 0.1, 0.16, 0.3]);
    }
    for (const z of [-11, -2, 7]) {                             // 두 기낭을 잇는 들보와 거기 매단 갑판 등
      parts.push(['box', DARK, 0, EY - 1.6, EZ + z, 11.6, 0.28, 0.9]);
      for (const x of [-3.2, 0, 3.2]) if (z > -11 || x) { parts.push(['bone', DARK, x, EY - 1.7, EZ + z, x, EY - 5.2, EZ + z, 0.022], ['cyl', DARK, x, EY - 5.25, EZ + z, 0.22, 0.14, 0.22]); glow.push(['sph', 0xffe2a0, x, EY - 5.4, EZ + z, 0.13, 0.13, 0.13]); }
    }
    /* 배 밑과 상갑판 밑의 판: 고정 지형의 상자에는 밑면이 없어, 땅에서 올려다보면 배 속이 비어 보인다 */
    parts.push(['box', 0xa3adb3, 0, Y - 0.68, -2, 15.9, 0.03, 29.9], ['box', 0x8b969d, 0, Y - 2.17, -2, 12.4, 0.03, 25.9], ['box', 0x747f86, 0, Y - 2.92, -2, 7.4, 0.03, 18.9], ['box', 0x7d878d, 0, S.by - 0.34, -13.75, 15.9, 0.03, 6.4]);
    for (let i = 0; i < 7; i++) parts.push(['box', 0x23272b, 0, Y - 2.16, -13 + i * 3.7, 12.7, 0.12, 0.22]);                              // 선체 늑골
    parts.push(['box', 0x1c2024, 0, Y - 3.05, -2, 1.1, 0.5, 21], ['box', 0x5d676e, 0, Y - 2.94, 2.2, 4.2, 0.1, 5.2]);                      // 용골, 아래 화물문
    parts.push(['bone', 0x6a5238, 0, Y - 0.7, 11, 0, Y + 0.35, 18.4, 0.17, 0.08], ['bone', ROPE, 0, Y + 0.35, 18.2, 5.7, EY - 1.2, EZ + RZ * 0.93, 0.035], ['bone', ROPE, 0, Y + 0.35, 18.2, -5.7, EY - 1.2, EZ + RZ * 0.93, 0.035],
      ['bone', DARK, 0, Y + 0.3, 17.9, 0, Y - 0.25, 17.9, 0.025], ['cyl', DARK, 0, Y - 0.28, 17.9, 0.16, 0.06, 0.16]);                    // 뱃머리에 내민 활대와 그 끝의 등
    glow.push(['sph', 0xffe2a0, 0, Y - 0.44, 17.9, 0.14, 0.17, 0.14]);
    const a = G.assemble(parts), geo = new THREE.BufferGeometry();
    const cat = (own, name) => { const src = a.attributes[name].array, out = new Float32Array(own.length + src.length); out.set(own); out.set(src, own.length); return out; };
    geo.setAttribute('position', new THREE.BufferAttribute(cat(pos, 'position'), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(cat(nor, 'normal'), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cat(col, 'color'), 3));
    a.dispose();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    grp.add(mesh);
    grp.add(new THREE.Mesh(G.assemble(glow), new THREE.MeshBasicMaterial({ vertexColors: true })));      // 스스로 빛나는 것: 창, 등
    /* 추진기 날개와, 빠르게 돌 때 보이는 흐린 원 */
    const blade = G.assemble([['box', STEEL, 0, 0, 0, 3.0, 0.2, 0.05, 0, 0, 0], ['box', STEEL, 0, 0, 0, 0.2, 3.0, 0.05], ['cyl', DARK, 0, 0, 0, 0.22, 0.3, 0.22, 1.5708], ['cyl', BAND, 0, 0, 0.12, 0.12, 0.16, 0.12, 1.5708]]);
    const dm = new THREE.MeshBasicMaterial({ map: blur(), transparent: true, depthWrite: false, side: THREE.DoubleSide }), dg = new THREE.PlaneGeometry(3.3, 3.3);
    for (const sx of [-1, 1]) {
      const m = new THREE.Mesh(blade, mat), d = new THREE.Mesh(dg, dm);
      m.position.set(sx * 10.6, Y + 1.0, -11.6); d.position.set(sx * 10.6, Y + 1.0, -11.52); d.renderOrder = 3;
      grp.add(m, d); props.push(m); discs.push(d);
    }
    /* 항법등: 왼쪽은 두 번씩, 오른쪽은 한 번씩 깜빡이고 꼬리는 켜져 있다(색이 아니라 깜빡임으로 좌우를 안다) */
    const lt = glowTex();
    for (const l of [[10.6, Y + 1.7, -12.6, 0xffffff], [-10.6, Y + 1.7, -12.6, 0xffd36a], [0, EY + 0.3, EZ - RZ * 0.4, 0xffffff]]) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, color: l[3], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
      s.position.set(l[0], l[1], l[2]); s.scale.set(1.8, 1.8, 1); s.renderOrder = 4; grp.add(s); lamps.push(s);
    }

    /* 명단판: 갑판 북쪽 칸막이에 걸린 큰 판 */
    board = G.sheet(1024, 640, 5.2, 3.25);
    board.position.set(S.board[0], S.board[1], S.board[2]); board.material.transparent = false;
    grp.add(board);
    G.shipBoard = board;
  };
  function canvas(n, fn) { const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
  const blur = () => canvas(128, (g, n) => {
    const h = n / 2;
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(40,46,52,' + (0.05 + 0.3 * Math.pow(Math.abs(Math.sin(i * 0.1571 * 1)), 6)).toFixed(3) + ')'; g.lineWidth = 11; g.beginPath(); g.arc(h, h, h * 0.52, i * 0.1571, (i + 1) * 0.1571); g.stroke(); }
    const r = g.createRadialGradient(h, h, 4, h, h, h * 0.98); r.addColorStop(0, 'rgba(40,46,52,0.34)'); r.addColorStop(0.7, 'rgba(60,66,72,0.2)'); r.addColorStop(0.93, 'rgba(230,226,210,0.3)'); r.addColorStop(1, 'rgba(230,226,210,0)');
    g.fillStyle = r; g.beginPath(); g.arc(h, h, h, 0, 6.2832); g.fill();
  });
  const glowTex = () => canvas(64, (g, n) => { const h = n / 2, r = g.createRadialGradient(h, h, 0, h, h, h); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,250,235,0.85)'); r.addColorStop(0.45, 'rgba(255,240,210,0.2)'); r.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); });

  /* ── 갑판을 묶음으로 옮긴다: 고정 지형 덩어리(tl 속성을 가진 그물)에서 비행선 자리의 삼각형만 떼어 내 따로 만든다 ── */
  const mine = (x, y, z) => y > Y - 6 && x > -12 && x < 12 && z > -24 && z < 16;
  /* 꼭짓점 값 묶음. 한 꼭짓점의 크기가 4바이트의 배수가 아니면(작은 정수로 줄인 색·법선) 빈칸을 넣어 맞춘다 */
  function attr(a, sz, nz) {
    const w = Math.ceil((sz * a.BYTES_PER_ELEMENT) / 4) * 4 / a.BYTES_PER_ELEMENT;
    if (w === sz) return new THREE.BufferAttribute(a, sz, nz);
    const n = a.length / sz, o = new a.constructor(n * w);
    for (let i = 0; i < n; i++) for (let q = 0; q < sz; q++) o[i * w + q] = a[i * sz + q];
    return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(o, w), sz, 0, nz);
  }
  /* 비행선 자리(mine이 보는 네모)에 걸치는 덩이인가: 감싸는 공으로 거르고, 남은 것만 네모를 잰다 */
  function nearShip(g) {
    const s = g.boundingSphere;
    if (s && (s.center.y + s.radius < Y - 6 || Math.abs(s.center.x) - s.radius > 12 || s.center.z + s.radius < -24 || s.center.z - s.radius > 16)) return false;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox;
    return b.max.y > Y - 6 && b.min.x < 12 && b.max.x > -12 && b.min.z < 16 && b.max.z > -24;
  }
  function lift() {
    const from = [], got = {};
    G.scene.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && m.geometry.attributes.tl && m.parent !== grp) from.push(m); });
    for (const m of from) {
      if (!nearShip(m.geometry)) continue;                    // 섬의 건물 덩이 수백 개를 하나하나 삼각형으로 풀어 헤치지 않는다
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position.array, n = p.length / 9, keep = [], take = [];
      for (let t = 0; t < n; t++) { const i = t * 9; (mine(p[i], p[i + 1], p[i + 2]) && mine(p[i + 3], p[i + 4], p[i + 5]) && mine(p[i + 6], p[i + 7], p[i + 8]) ? take : keep).push(t); }
      if (!take.length) continue;
      const rest = new THREE.BufferGeometry();
      for (const k in g.attributes) {
        /* 값 사이에 빈칸을 둔 묶음(InterleavedBuffer)이면 그 간격대로 읽는다. 여기서는 빈칸 없이 옮겨 담았다가 attr이 다시 맞춘다 */
        const A = g.attributes[k], il = A.isInterleavedBufferAttribute, src = il ? A.data.array : A.array, st = il ? A.data.stride : A.itemSize, of = il ? A.offset : 0, sz = A.itemSize, w = sz * 3;
        const cut = (L) => { const o = new src.constructor(L.length * w); for (let j = 0; j < L.length; j++) for (let v = 0; v < 3; v++) for (let q = 0; q < sz; q++) o[(j * 3 + v) * sz + q] = src[(L[j] * 3 + v) * st + of + q]; return o; };
        (got[k] = got[k] || { s: sz, nz: A.normalized, l: [] }).l.push(cut(take));
        rest.setAttribute(k, attr(cut(keep), sz, A.normalized));
      }
      m.geometry.dispose(); m.geometry = rest; rest.computeBoundingSphere();
      if (!keep.length) m.visible = false;
    }
    if (!got.position) return;
    const geo = new THREE.BufferGeometry();
    for (const k in got) { const L = got[k].l; let n = 0; for (const a of L) n += a.length; const o = new L[0].constructor(n); n = 0; for (const a of L) { o.set(a, n); n += a.length; } geo.setAttribute(k, attr(o, got[k].s, got[k].nz)); }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide });
    G.texturize(mat, 'local', 0.5);                             // 무늬가 갑판에 붙어 함께 움직인다
    if (G.cloudify) G.cloudify(mat);
    mat.customProgramCacheKey = () => 'shipdeck';
    const deck = new THREE.Mesh(geo, mat);
    deck.castShadow = deck.receiveShadow = true;
    grp.add(deck); G.shipDeck = deck;
  }

  /* 비행선이 제자리를 비우면 그 자리의 부딪힘 상자도 치워 둔다(칸 나눔은 가로 자리만 쓰므로 아래로 내리면 된다) */
  let solids = null;
  function vacate(on) {
    if (away === on) return;
    if (!solids) solids = G.boxes.filter((b) => b.y0 > Y - 6 && b.x0 > -12 && b.x1 < 12 && b.z0 > -24 && b.z1 < 16 && b.y1 < Y + 30);
    away = on;
    if (!G.flight.solids) G.flight.solids = solids.filter((b) => b.y1 > Y + 0.3 && b.y0 < Y + 1.7);      // 갑판을 걸을 때 막는 것(자리는 비행선 기준 그대로다)
    for (const b of solids) { const d = on ? -5000 : 5000; b.y0 += d; b.y1 += d; }
  }
  G.shipHome = function () { vacate(false); if (!grp) return; grp.position.set(0, 0, 0); grp.rotation.y = 0; grp.visible = true; if (shade) shade.visible = false; };
  G.shipAway = function () { vacate(true); place(); };
  function place() {
    const F = G.flight;
    grp.visible = F.vis;
    if (F.vis) { grp.position.set(F.x, F.y - Y, F.z); grp.rotation.y = F.yaw; grp.updateMatrixWorld(true); }
  }

  /* 땅에 지는 그림자: 해가 비치는 쪽으로 밀린 자리의 땅 높이를 따라 얇은 그물을 깐다 */
  let NX = 12, NZ = 14;
  function makeShade() {
    if (G.isQuest) { NX = 7; NZ = 9; }
    const W = 38, L = 58, g = new THREE.PlaneGeometry(W, L, NX, NZ);
    g.rotateX(-Math.PI / 2);
    const t = canvas(128, (c, n) => {
      const k = n / 58, ox = n / 2, oz = n / 2;                // 가로 38 m도 같은 배율로 그리고 uv로 맞춘다
      c.filter = 'blur(5px)'; c.fillStyle = '#fff';
      for (const s of [-1, 1]) { c.beginPath(); c.ellipse(ox + s * 5.7 * k, oz + 2 * k, 4.9 * k, 20 * k, 0, 0, 6.2832); c.fill(); }
      c.fillRect(ox - 8 * k, oz - 13 * k, 16 * k, 30 * k); c.fillRect(ox - 11.5 * k, oz + 11 * k, 23 * k, 3.4 * k);
    });
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + (uv.getX(i) - 0.5) * (W / L));
    shade = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ alphaMap: t, color: 0x0b1218, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
    shade.frustumCulled = false; shade.visible = false; shade.renderOrder = 1; shade.userData.base = g.attributes.position.array.slice();
    G.scene.add(shade);
  }
  function drawShade() {
    const F = G.flight, P = G.player, d = G.sunDir, sky = G.SKIES[G.skyIdx] || {}, a = 0.52 * G.clamp((sky.cs === undefined ? 0.4 : sky.cs) * 1.5, 0.12, 0.85), on = F.vis && G.state !== 'title' && G.state !== 'room' && d && d.y > 0.12;
    shade.visible = !!on;
    if (!on) return;
    const kx = d.x / d.y, kz = d.z / d.y, h0 = Math.max(0, G.heightAt(F.x - kx * F.y, F.z - kz * F.y)), cx = F.x - kx * (F.y - h0), cz = F.z - kz * (F.y - h0);
    if (Math.hypot(cx - P.hx, cz - P.hz) > 900) { shade.visible = false; return; }
    const p = shade.geometry.attributes.position, A = p.array, B = shade.userData.base, c = Math.cos(F.yaw), s = Math.sin(F.yaw);
    for (let i = 0; i < A.length; i += 3) { const x = cx + B[i] * c + B[i + 2] * s, z = cz - B[i] * s + B[i + 2] * c; A[i] = x; A[i + 2] = z; A[i + 1] = Math.max(0.05, G.heightAt(x, z)) + 0.35; }
    p.needsUpdate = true; shade.material.opacity = a;
  }

  G.updateShip = function (dt) {
    const F = G.flight, st = G.state, out = !!(F && F.used) && st !== 'title' && st !== 'room', fast = out && F.vis;
    if (out) { vacate(true); place(); } else if (away || grp.position.x || !grp.visible) G.shipHome();
    if (shade) drawShade();
    if (!grp.visible) return;
    spin += dt * (fast ? 27 : 13);
    for (let i = 0; i < props.length; i++) { props[i].rotation.z = i ? -spin : spin; discs[i].rotation.z = (i ? -spin : spin) * 0.13; discs[i].visible = fast; }
    const t = (G.now || 0) % 1.8;
    lamps[0].visible = t < 0.16; lamps[1].visible = t < 0.12 || (t > 0.28 && t < 0.4);
  };
  G.on('init', () => { lift(); makeShade(); });
})();
