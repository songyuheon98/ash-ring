/* 잿빛 고리 · places8 — 아홉 곳(장터·농장·분교·야영지·레이더 기지·저유소·채석장·어항·옛 성터)이 함께 쓰는 연장과 간판.
   짓기는 places80.js(장터), places81.js(농장·분교·야영지), places82.js(레이더 기지·저유소·채석장), places83.js(어항·옛 성터)에 있다.
   좌표는 모두 장소 한가운데에서 잰 것이다(x 동쪽, z 남쪽). 집은 G.bld로 지어 층계·살림·문짝이 다른 곳과 똑같이 붙는다 */
(function () {
  'use strict';
  const G = window.G, P = G.poiById, K = (G.kit8 = {}), T = (K.T = {}), fy = (x, z) => G.floorAt(x, z);
  const DARK = 0x24282b, GLASS = 0x1d2b33, RUBBER = 0x1b1c1e, STEEL = 0x7d868a, WOOD = 0x7a5a3a, CONC = 0x8a8b84, ASH = 0x5b5855;
  /* 무늬 이름표: 쓸 때마다 G.TEX에서 번호를 찾는다. 나중에 붙는 무늬(매끈한 철판·천·벽돌·기와…)가 없으면 비슷한 것으로 갈음한다 */
  for (const e of Object.entries({ grass: [], dirt: [], rock: [], plaster: [], concrete: [], wood: [], ribbed: [], roof: [], stone: [], steel: ['sheet11', 'plaster'], drum: ['sheet11', 'steel'], cloth: ['cloth', 'plaster'], brick: ['brick', 'plaster'], tile: ['tile', 'plaster'], giwa: ['giwa', 'roof'], giwaZ: ['giwaZ', 'roof'], ribZ: ['ribZ', 'ribbed'], sack: ['sack11', 'plaster'], chis: ['chis8', 'concrete'], leaf: ['leaf8', 'grass'], pile: ['pile8', 'stone'] })) Object.defineProperty(T, e[0], { get: () => { for (const n of e[1]) if (G.TEX[n] !== undefined) return G.TEX[n]; return G.TEX[e[0]]; } });
  K.fns = [];                                                // 다른 파일의 장소 짓기 함수(차례대로 불린다)

  /* ── 연장 ── */
  const bx = (K.bx = (tex, cx, cy, cz, sx, sy, sz, c, solid) => { const p = G.tex(tex); G.box(cx, cy, cz, sx, sy, sz, c, solid); G.tex(p); });
  /* 바닥(땅이나 판) 위에 놓는 상자 */
  const put = (K.put = (tex, x, z, sx, sy, sz, c, solid, lift) => bx(tex, x, fy(x, z) + (lift || 0) + sy / 2, z, sx, sy, sz, c, solid));
  K.loot = (x, z, t, y) => { const s = { x: x, z: z }; if (t) s.t = t; if (y !== undefined) s.y = y; G.lootSpots.push(s); };
  /* 면 하나를 (nx, ny, nz) 쪽에서 보이게 깐다: 꼭짓점 차례가 거꾸로면 뒤집는다 */
  const face = (K.face = (a, b, c, d, col, nx, ny, nz) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz >= 0) G.quad(a, b, c, d, col); else G.quad(d, c, b, a, col);
  });
  /* 비스듬한 막대(보이기만): a에서 b까지, 굵기 t */
  const beam = (K.beam = (tex, a, b, t, col, t2) => {
    const p = G.tex(tex), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, h = Math.hypot(d[0], d[2]);
    const u = h > 0.001 * l ? [-d[2] / h, 0, d[0] / h] : [1, 0, 0], v = [(u[1] * d[2] - u[2] * d[1]) / l, (u[2] * d[0] - u[0] * d[2]) / l, (u[0] * d[1] - u[1] * d[0]) / l], q = (t2 || t) / 2, w = t / 2;
    const at = (o, i, j) => [o[0] + u[0] * i * w + v[0] * j * q, o[1] + u[1] * i * w + v[1] * j * q, o[2] + u[2] * i * w + v[2] * j * q];
    for (const s of [-1, 1]) { face(at(a, s, -1), at(b, s, -1), at(b, s, 1), at(a, s, 1), col, u[0] * s, u[1] * s, u[2] * s); face(at(a, -1, s), at(b, -1, s), at(b, 1, s), at(a, 1, s), col, v[0] * s, v[1] * s, v[2] * s); }
    G.tex(p);
  });
  /* 늘어진 줄(전깃줄·빨랫줄): 두 면을 세워 어느 쪽에서도 보인다 */
  const wire = (K.wire = (a, b, sag, col, w) => {
    const m = 4, k = (w || 0.03) / 2, at = (i) => { const t = i / m; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; };
    for (let i = 0; i < m; i++) { const p = at(i), q = at(i + 1); G.quad([p[0], p[1] - k, p[2]], [q[0], q[1] - k, q[2]], [q[0], q[1] + k, q[2]], [p[0], p[1] + k, p[2]], col || 0x1c1e20, true); }
  });
  /* 누운 원통(바퀴·둥근 건초·파이프): ax가 참이면 축이 x 쪽 */
  const roll = (K.roll = (tex, cx, cy, cz, r, w, ax, col, cap, n) => {
    const p = G.tex(tex), m = n || 8, pt = (i, s) => { const a = ((i + 0.5) / m) * 6.28318, c = Math.cos(a) * r, y = cy + Math.sin(a) * r; return ax ? [cx + (s * w) / 2, y, cz + c] : [cx + c, y, cz + (s * w) / 2]; };
    for (let i = 0; i < m; i++) { const a = ((i + 1) / m) * 6.28318, c = Math.cos(a), s = Math.sin(a); face(pt(i, -1), pt(i, 1), pt(i + 1, 1), pt(i + 1, -1), col, ax ? 0 : c, s, ax ? c : 0); }
    if (cap !== false) for (const s of [-1, 1]) for (let i = 0; i < m / 2 - 1; i++) face(pt(i, s), pt(i + 1, s), pt(m - 2 - i, s), pt(m - 1 - i, s), cap || col, ax ? s : 0, 0, ax ? 0 : s);
    G.tex(p);
  });
  /* 물체를 제자리 좌표로 쌓는다: dir('e' 'w' 'n' 's')이 앞(+a), 오른쪽이 +b. 돌려주는 함수(a, 높이 가운데, b, 길이, 높이, 너비, 색, 부딪힘, 무늬) */
  const loc = (K.loc = (x, y, z, dir) => {
    const fx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, fz = dir === 's' ? 1 : dir === 'n' ? -1 : 0, ax = fx !== 0;
    const f = (a, h, b, la, lh, lb, c, solid, tex) => bx(tex === undefined ? T.steel : tex, x + a * fx - b * fz, y + h, z + a * fz + b * fx, ax ? la : lb, lh, ax ? lb : la, c, solid);
    f.pt = (a, h, b) => [x + a * fx - b * fz, y + h, z + a * fz + b * fx]; f.ax = ax;
    f.wheel = (a, h, b, r, w) => { const q = f.pt(a, h, b); roll(T.plaster, q[0], q[1], q[2], r, w, !ax, RUBBER); f(a, h, b, r * 0.8, r * 0.8, w + 0.03, 0x74797c, false); };
    return f;
  });
  /* 큰 둥근 통의 몸: 상자 넷을 돌려 겹쳐 동그라미에 가깝게 막는다 */
  K.solidRound = (x, z, r, y0, y1) => { for (const a of [0.28, 0.62, 0.95, 1.29]) { const p = r * Math.cos(a), q = r * Math.sin(a); G.solid(x - p, x + p, y0, y1, z - q, z + q); } };
  K.foot = (x0, x1, z0, z1) => { G.footprints.push({ x0: x0, x1: x1, z0: z0, z1: z1 }); };

  /* ── 간판 ── 글자와 그림을 한 장(캔버스)에 모아 그리고, 장소마다 메시 하나로 붙인다. face: 보이는 쪽('n' 's' 'e' 'w', 'u'는 바닥에 눕힌 것)
     o: { bg 바탕색(없으면 글자만), fg 글자색, bd 테두리색, two 양면, back 뒤판 두께, px 글자 줄의 화소, draw(g, w, h) 직접 그리기 } */
  const SIGNS = (G.signQuads = []);
  K.sign = (text, x, y, z, side, w, h, o) => {
    o = o || {};
    const q = o.back === undefined ? 0.06 : o.back, NS = side === 'n' || side === 's', k = side === 'n' || side === 'w' ? -1 : 1, e = o.lift || 0.012;
    if (q && side !== 'u') bx(T.steel, x, y, z, NS ? w + 0.08 : q, h + 0.08, NS ? q : w + 0.08, o.rim === undefined ? 0x3a4045 : o.rim, false);
    const add = (s, d) => {
      const n = [s === 'e' ? 1 : s === 'w' ? -1 : 0, s === 'u' ? 1 : 0, s === 's' ? 1 : s === 'n' ? -1 : 0], r = s === 's' || s === 'u' ? [1, 0] : s === 'n' ? [-1, 0] : s === 'e' ? [0, -1] : [0, 1];
      const c = [x + n[0] * d, y + (s === 'u' ? 0 : 0), z + n[2] * d], a = w / 2, b = h / 2, up = s === 'u' ? [0, 0, -1] : [0, 1, 0];
      const p = (i, j) => [c[0] + r[0] * i * a + up[0] * j * b, c[1] + up[1] * j * b, c[2] + r[1] * i * a + up[2] * j * b];
      SIGNS.push({ q: [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], n: n, text: text, w: w, h: h, o: o, at: K.at });
    };
    add(side, q / 2 + e);
    if (o.two) add({ n: 's', s: 'n', e: 'w', w: 'e' }[side], q / 2 + e);
  };
  G.on('init', function () {
    if (!SIGNS.length) return;
    const W = G.isQuest ? 1024 : 2048, S = W / 2048, cv = document.createElement('canvas'), g = cv.getContext('2d'), uniq = new Map(), list = [];
    for (const s of SIGNS) {                                 // 같은 간판은 그림을 나눠 쓴다
      const key = s.text + '|' + (s.w / s.h).toFixed(2) + '|' + (s.o.bg || '') + (s.o.fg || '') + (s.o.draw ? s.o.id : '');
      if (!uniq.has(key)) { const ph = Math.round((s.o.px || 72) * S), pw = Math.min(W, Math.round((ph * s.w) / s.h)); const e = { s: s, pw: pw, ph: ph, x: 0, y: 0 }; uniq.set(key, e); list.push(e); }
      s.e = uniq.get(key);
    }
    list.sort((a, b) => b.ph - a.ph || b.pw - a.pw);
    let x = 0, y = 0, row = 0;
    for (const e of list) { if (x + e.pw + 2 > W) { x = 0; y += row + 2; row = 0; } e.x = x; e.y = y; x += e.pw + 2; row = Math.max(row, e.ph); }
    cv.width = W; cv.height = Math.max(64, Math.pow(2, Math.ceil(Math.log2(y + row))));
    const paint = function* () {
      g.clearRect(0, 0, cv.width, cv.height);
      for (const e of list) {
        const o = e.s.o, w = e.pw, h = e.ph;
        g.save(); g.beginPath(); g.rect(e.x, e.y, w, h); g.clip(); g.translate(e.x, e.y);
        if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
        if (o.draw) o.draw(g, w, h);
        else {
          const V = o.vert, L = String(e.s.text).split('\n'), n = V ? L[0].length : L.length, fs = V ? Math.min(w * 0.82, (h / n) * 0.9) : (h / n) * (n > 1 ? 0.72 : 0.7);
          g.fillStyle = o.fg || '#f3efe2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + fs + "px 'Black Han Sans','Malgun Gothic','Apple SD Gothic Neo',sans-serif";
          if (V) for (let i = 0; i < n; i++) g.fillText(L[0][i], w / 2, ((i + 0.54) * h) / n, w * 0.9);
          else L.forEach((t, i) => { if (i && n > 1) g.font = '700 ' + fs * 0.8 + "px 'Malgun Gothic','Apple SD Gothic Neo',sans-serif"; g.fillText(t, w / 2, ((i + 0.54) * h) / n, w * 0.92); });
        }
        if (o.bd) { g.strokeStyle = o.bd; g.lineWidth = Math.max(2, h * 0.05); g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); }
        if (o.bg) {                                          // 바랜 자국과 빗물에 흘러내린 재
          const r = G.mulberry(e.x * 31 + e.y * 7 + 5);
          for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(40,38,36,' + (0.05 + r() * 0.13).toFixed(2) + ')'; const u = r() * w; g.fillRect(u, 0, (0.01 + r() * 0.05) * w, h * (0.2 + r() * 0.8)); }
        }
        g.restore(); yield;
      }
      tx.needsUpdate = true;
      if (document.fonts && document.fonts.status === 'loading') document.fonts.ready.then(() => G.late(paint));      // 글꼴이 늦게 오면 다시 그린다
    };
    const tx = new THREE.CanvasTexture(cv); G.late(paint); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = G.isQuest ? 2 : 4; tx.flipY = false;
    const mat = G.cloudify(new THREE.MeshLambertMaterial({ map: tx, alphaTest: 0.45, color: 0xb9b6ae, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }));
    for (const at of new Set(SIGNS.map((s) => s.at))) {
      const pos = [], nor = [], uv = [];
      for (const s of SIGNS) if (s.at === at) {
        const e = s.e, H = cv.height, m = 0.6, u0 = (e.x + m) / W, u1 = (e.x + e.pw - m) / W, v0 = (e.y + m) / H, v1 = (e.y + e.ph - m) / H, U = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
        for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(s.q[i][0], s.q[i][1], s.q[i][2]); nor.push(s.n[0], s.n[1], s.n[2]); uv.push(U[i][0], U[i][1]); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; G.scene.add(m);
    }
  });

  /* ── 건물 ── 상자와 삼각형을 아끼려고 창을 조금 넓고 성기게 낸다. keep: 물자를 둘 층(없으면 모든 층) */
  K.bld = (o) => {
    const n0 = G.lootSpots.length, q = Object.assign({}, o, { x: K.X + o.x, z: K.Z + o.z, win: o.win === false ? false : Object.assign({ w: 1.5, h: 1.3, gap: 3.7 }, o.win), loot: o.loot === undefined ? 1 : o.loot }), b = G.bld(q);
    K.built.push({ o: q, b: b }); if (o.keep) for (let i = G.lootSpots.length - 1; i >= n0; i--) { const s = G.lootSpots[i], f = s.y === undefined ? 0 : Math.round((s.y - b.y) / b.h); if (o.keep.indexOf(f) < 0) G.lootSpots.splice(i, 1); }
    return b;
  };
  /* 담: 평평한 땅 위의 곧은 담 한 줄(상자 하나와 갓돌). (x0,z0)~(x1,z1)은 장소 한가운데에서 잰다 */
  K.fence = (x0, z0, x1, z1, h, c, tex, th) => {
    const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), t = th || 0.28, X = K.X + (x0 + x1) / 2, Z = K.Z + (z0 + z1) / 2, L = Math.abs(ax ? x1 - x0 : z1 - z0);
    let lo = 1e9, hi = -1e9; for (const k of [0, 0.5, 1]) { const y = G.heightAt(K.X + x0 + (x1 - x0) * k, K.Z + z0 + (z1 - z0) * k); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const top = hi + h; bx(tex === undefined ? T.stone : tex, X, (top + lo - 0.3) / 2, Z, ax ? L : t, top - lo + 0.3, ax ? t : L, c || 0x5d5a55);
    bx(T.concrete, X, top + 0.04, Z, ax ? L + 0.06 : t + 0.12, 0.09, ax ? t + 0.12 : L + 0.06, 0x7b786f, false);
  };

  /* ── 물건 ── (x, z)는 장소 한가운데에서 잰 자리 */
  const at = (x, z, dir) => loc(K.X + x, fy(K.X + x, K.Z + z), K.Z + z, dir);
  K.here = at;
  /* 버스: 옆 창이 줄지은 큰 엄폐물. 지붕에 올라설 수 있다 */
  K.bus = (x, z, dir, c, c2) => {
    const q = at(x, z, dir);
    q(0, 1.6, 0, 8.8, 2.5, 2.4, c); q(0, 0.75, 0, 8.86, 0.5, 2.46, c2, false); q(0.2, 1.95, 0, 7.8, 0.8, 2.46, GLASS, false); for (const a of [-2.6, -0.7, 1.2, 3.1]) q(a, 1.95, 0, 0.14, 0.82, 2.48, c, false);
    q(4.36, 1.8, 0, 0.16, 1.1, 2.1, GLASS, false); q(4.4, 0.6, 0, 0.16, 0.3, 2.4, DARK, false); q(3.0, 2.93, 0, 1.4, 0.18, 1.2, 0xb9bdb6, false); q(-1.6, 2.93, 0, 1.4, 0.18, 1.2, 0xb9bdb6, false);
    for (const a of [-2.7, 2.6]) for (const b of [-1.12, 1.12]) q.wheel(a, 0.44, b, 0.45, 0.24);
  };
  /* 좌판: 탁자와 기운 천막. 두 빛깔 줄무늬 천, 물건 광주리 */
  K.stall = (x, z, dir, c, c2, goods) => {
    const q = at(x, z, dir), A = 1.45, y = 2.35;
    q(0, 0.42, 0, 1.0, 0.84, 2.7, WOOD, true, T.wood); q(0, 0.87, 0, 1.14, 0.06, 2.84, 0x8e6d48, false, T.wood);
    for (const b of [-1.5, 1.5]) { q(-0.8, 1.2, b, 0.08, 2.4, 0.08, 0x6a4f34, false, T.wood); q(1.0, 1.0, b, 0.08, 2.0, 0.08, 0x6a4f34, false, T.wood); }
    const p = G.tex(T.cloth);
    for (let i = 0; i < 4; i++) { const b0 = -A * 1.12 + i * A * 0.56, b1 = b0 + A * 0.56; G.quad(q.pt(-1.0, y + 0.15, b0), q.pt(-1.0, y + 0.15, b1), q.pt(1.35, y - 0.42, b1), q.pt(1.35, y - 0.42, b0), i % 2 ? c2 : c, true); G.quad(q.pt(1.35, y - 0.42, b0), q.pt(1.35, y - 0.42, b1), q.pt(1.37, y - 0.66, b1), q.pt(1.37, y - 0.66, b0), i % 2 ? c2 : c, true); }
    G.tex(p);
    for (let i = 0; i < 3; i++) { const b = -0.88 + i * 0.88, g = q.pt(0.02, 0, b); q(0.02, 0.95, b, 0.74, 0.13, 0.78, 0x6a5238, false, T.wood); K.heap(g[0] - K.X, g[2] - K.Z, q.ax ? 0.74 : 0.8, q.ax ? 0.8 : 0.74, 0.22, goods[i % goods.length], T.pile, g[1] + 1.0); } q(-0.72, 0.3, 1.0, 0.5, 0.6, 0.5, 0x86693f, false, T.wood);
  };
  /* 가게 앞 차양: 벽(face 쪽)에서 앞으로 기운 천 */
  K.awning = (x, z, side, w, y, c, dep) => {
    const q = loc(K.X + x, y, K.Z + z, side), d = dep || 1.3, p = G.tex(T.cloth);
    G.quad(q.pt(0.05, 0.45, -w / 2), q.pt(0.05, 0.45, w / 2), q.pt(d, 0, w / 2), q.pt(d, 0, -w / 2), c, true); G.quad(q.pt(d, 0, -w / 2), q.pt(d, 0, w / 2), q.pt(d, -0.2, w / 2), q.pt(d, -0.2, -w / 2), c, true); G.tex(p);
    for (const b of [-w / 2 + 0.1, w / 2 - 0.1]) beam(T.steel, q.pt(0.05, -0.25, b), q.pt(d - 0.05, 0, b), 0.04, DARK);
  };
  /* 가로등과 전봇대. pole은 줄을 걸 꼭대기 자리를 돌려준다 */
  K.lamp = (x, z, dir) => { const q = at(x, z, dir); q(0, 2.3, 0, 0.12, 4.6, 0.12, 0x565d61); q(0, 0.2, 0, 0.34, 0.4, 0.34, CONC, false, T.concrete); q(0.55, 4.55, 0, 1.2, 0.08, 0.08, 0x565d61, false); q(1.05, 4.46, 0, 0.5, 0.12, 0.24, 0xe6dfc4, false, T.plaster); };
  K.pole = (x, z, ax) => {
    const y = G.heightAt(K.X + x, K.Z + z), X = K.X + x, Z = K.Z + z, p = G.tex(T.concrete);
    G.cyl(X, y - 0.2, Z, 0.17, 0.11, 7.8, 7, 0x84827a); G.solid(X - 0.13, X + 0.13, y, y + 7.6, Z - 0.13, Z + 0.13); G.tex(p);
    bx(T.wood, X, y + 7.0, Z, ax ? 0.1 : 1.7, 0.12, ax ? 1.7 : 0.1, 0x4a3b2c, false);
    return [[X + (ax ? 0 : 0.75), y + 7.1, Z + (ax ? 0.75 : 0)], [X - (ax ? 0 : 0.75), y + 7.1, Z - (ax ? 0.75 : 0)]];
  };
  K.wires = (a, b, sag) => { wire(a[0], b[0], sag || 0.7); wire(a[1], b[1], (sag || 0.7) * 1.12); };
  /* 걸상, 화분(산울타리), 장독, 드럼통, 자루 더미, 화물 받침, 가스통, 쓰레기통 */
  K.bench = (x, z, dir) => { const q = at(x, z, dir); q(0, 0.42, 0, 0.46, 0.08, 1.7, WOOD, false, T.wood); q(-0.2, 0.72, 0, 0.06, 0.34, 1.7, WOOD, false, T.wood); for (const b of [-0.65, 0.65]) q(0, 0.2, b, 0.4, 0.4, 0.1, 0x55524d, false, T.concrete); G.solid(...solidOf(q, 0, 0.45, 0.5, 1.7)); };
  const solidOf = (q, y0, y1, la, lb) => { const p = q.pt(0, 0, 0), hx = (q.ax ? la : lb) / 2, hz = (q.ax ? lb : la) / 2; return [p[0] - hx, p[0] + hx, p[1] + y0, p[1] + y1, p[2] - hz, p[2] + hz]; };
  K.solidOf = solidOf;
  K.planter = (x, z, w, d) => {
    const X = K.X + x, Z = K.Z + z, ax = w >= d, L = Math.max(w, d), n = Math.max(2, Math.round(L / 0.9)), y = fy(X, Z) + 0.6, p = G.tex(T.concrete), r = G.mulberry(Math.round(x * 31 + z * 17) + 9);
    put(T.concrete, X, Z, w, 0.62, d, 0x6f6c64); put(T.concrete, X, Z, w + 0.1, 0.09, d + 0.1, 0x86827a, false, 0.55); put(T.dirt, X, Z, w - 0.2, 0.04, d - 0.2, 0x3a2f24, false, 0.62);
    G.tex(T.leaf); for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * (L - 0.2), cx = X + (ax ? t : 0), cz = Z + (ax ? 0 : t), h = 0.42 + r() * 0.26, c = r() < 0.5 ? 0x4a6a30 : 0x587838; G.cyl(cx, y, cz, 0.36, 0.5, h * 0.55, 7, c, r() * 3); G.cyl(cx, y + h * 0.55, cz, 0.5, 0.2, h * 0.5, 7, c, r() * 3); if (r() < 0.6) { G.tex(T.plaster); for (let k = 0; k < 1; k++) { const a = r() * 6.28, e = 0.3 + r() * 0.14; G.box(cx + Math.cos(a) * e, y + h * (0.6 + r() * 0.4), cz + Math.sin(a) * e, 0.1, 0.1, 0.1, [0xe2c24a, 0xe6dcc8, 0xc8643a][(r() * 3) | 0], false); } G.tex(T.leaf); } }
    G.tex(p);
  };
  K.jar = (x, z, s) => { const X = K.X + x, Z = K.Z + z, y = fy(X, Z), k = s || 1, p = G.tex(T.plaster); G.cyl(X, y, Z, 0.24 * k, 0.4 * k, 0.42 * k, 8, 0x4a2c1e); G.cyl(X, y + 0.42 * k, Z, 0.4 * k, 0.27 * k, 0.34 * k, 8, 0x55331f); G.cyl(X, y + 0.76 * k, Z, 0.33 * k, 0.1 * k, 0.12 * k, 8, 0x3a2318); G.solid(X - 0.33 * k, X + 0.33 * k, y, y + 0.86 * k, Z - 0.33 * k, Z + 0.33 * k); G.tex(p); };
  K.drum = (x, z, c, lift) => { const X = K.X + x, Z = K.Z + z, y = fy(X, Z) + (lift || 0), p = G.tex(T.steel); G.cyl(X, y, Z, 0.3, 0.3, 0.9, 9, c); for (const h of [0.28, 0.58]) G.cyl(X, y + h, Z, 0.315, 0.315, 0.04, 9, 0x2f3336); G.solid(X - 0.27, X + 0.27, y, y + 0.9, Z - 0.27, Z + 0.27); G.tex(p); };
  K.sacks = (x, z, ax, n, c) => { const X = K.X + x, Z = K.Z + z, y = fy(X, Z); for (let i = 0; i < n; i++) { const r = (i / 3) | 0, k = (i % 3) - 1 + (r % 2) * 0.35; bx(T.plaster, X + (ax ? k * 0.74 : 0), y + 0.14 + r * 0.27, Z + (ax ? 0 : k * 0.74), ax ? 0.7 : 0.46, 0.27, ax ? 0.46 : 0.7, i % 2 ? c || 0xa08f6a : 0x8f8060, false); } const h = Math.ceil(n / 3) * 0.27; G.solid(X - (ax ? 1.1 : 0.23), X + (ax ? 1.1 : 0.23), y, y + h, Z - (ax ? 0.23 : 1.1), Z + (ax ? 0.23 : 1.1)); };
  K.pallet = (x, z, n, c) => { const X = K.X + x, Z = K.Z + z; for (let i = 0; i < 2; i++) put(T.wood, X, Z, 1.25, 0.05, 1.1, 0x7d6546, false, 0.02 + i * 0.1); if (n) { put(T.wood, X, Z, 1.1, 0.55 * n, 0.98, c || 0x8a6f48, true, 0.14); for (let i = 1; i < n; i++) put(T.wood, X, Z, 1.13, 0.04, 1.01, 0x3a3027, false, 0.12 + 0.55 * i); } };
  K.gas = (x, z, n, dir) => { const q = at(x, z, dir); for (let i = 0; i < n; i++) { const p = q.pt(0, 0, (i - (n - 1) / 2) * 0.42), t = G.tex(T.steel); G.cyl(p[0], p[1], p[2], 0.18, 0.18, 1.15, 7, 0x8f948f); G.cyl(p[0], p[1] + 1.15, p[2], 0.18, 0.07, 0.16, 7, 0x6a6f70); G.tex(t); } G.solid(...solidOf(q, 0, 1.2, 0.36, n * 0.42)); };
  K.bins = (x, z, dir) => { const q = at(x, z, dir); q(0, 0.5, -0.45, 0.7, 1.0, 0.72, 0x35535a, false, T.plaster); q(0, 1.03, -0.45, 0.78, 0.08, 0.78, 0x24383d, false, T.plaster); q(0, 0.5, 0.45, 0.7, 1.0, 0.72, 0x7a6a3a, false, T.plaster); q(0.05, 1.03, 0.45, 0.78, 0.08, 0.78, 0x4f4526, false, T.plaster); G.solid(...solidOf(q, 0, 1.05, 0.7, 1.7)); };
  /* 낮은 더미: 가장자리가 들쭉날쭉한 여덟모 둔덕(보이기만). 바람이 몰아 놓은 화산재, 흙무더기, 자갈, 고구마 더미에 두루 쓴다 */
  K.heap = (x, z, w, d, h, c, tex, y0) => {
    const X = K.X + x, Z = K.Z + z, r = G.mulberry(Math.round(x * 90 + z * 7) + 77), p = G.tex(tex === undefined ? T.dirt : tex), top = (y0 === undefined ? fy(X, Z) : y0) + h, A = [], B = [];
    for (let i = 0; i < 8; i++) { const a = ((i + r() * 0.5) / 8) * 6.28318, k = 0.8 + r() * 0.35, u = (Math.cos(a) * w * k) / 2, v = (Math.sin(a) * d * k) / 2; A.push([X + u, (y0 === undefined ? fy(X + u, Z + v) : y0) - 0.06, Z + v]); B.push([X + u * 0.52, top - h * (0.18 + r() * 0.22), Z + v * 0.52]); }
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; face(A[i], A[j], B[j], B[i], c, A[i][0] - X, h * 2, A[i][2] - Z); if (i % 2 === 0) face(B[i], B[j], B[(i + 2) % 8], [X, top, Z], c, 0, 1, 0); } G.tex(p);
  };
  K.ash = (x, z, w, d, h) => K.heap(x, z, w, d, h || 0.3, ASH);
  /* 옥상 물건: 물탱크(노랑·파랑), 환기통 */
  K.tank = (x, z, y, c) => { const X = K.X + x, Z = K.Z + z, p = G.tex(T.plaster); bx(T.concrete, X, y + 0.15, Z, 1.4, 0.3, 1.4, CONC, false); G.cyl(X, y + 0.3, Z, 0.62, 0.62, 1.1, 10, c); G.cyl(X, y + 1.4, Z, 0.62, 0.16, 0.22, 10, c); G.solid(X - 0.55, X + 0.55, y, y + 1.5, Z - 0.55, Z + 0.55); G.tex(p); };
  K.vent = (x, z, y) => { bx(T.steel, K.X + x, y + 0.45, K.Z + z, 1.5, 0.9, 0.9, 0x9a9f9c); bx(T.steel, K.X + x, y + 0.5, K.Z + z + 0.46, 0.7, 0.6, 0.03, DARK, false); };
  /* 빨랫줄: 기둥 둘, 줄, 널린 옷 */
  K.laundry = (x0, z0, x1, z1) => {
    const a = [K.X + x0, 0, K.Z + z0], b = [K.X + x1, 0, K.Z + z1]; for (const p of [a, b]) { p[1] = fy(p[0], p[2]) + 1.9; bx(T.steel, p[0], p[1] - 0.95, p[2], 0.07, 1.9, 0.07, STEEL, false); } wire(a, b, 0.14, 0xb9b4a6);
    const col = [0x8f9aa0, 0x9a5a44, 0xc9c2ae, 0x4a6a80, 0xb08a3e], n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.3)), p = G.tex(T.cloth);
    for (let i = 0; i < n; i++) { const t = (i + 0.3) / n, u = t + 0.55 / n, q = (k, d) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 0.5 * 0.14 * 4 * k * (1 - k) - d, a[2] + (b[2] - a[2]) * k]; G.quad(q(t, 0.75 + (i % 3) * 0.15), q(u, 0.75 + (i % 3) * 0.15), q(u, 0.04), q(t, 0.04), col[i % 5], true); } G.tex(p);
  };

  /* 장소 하나를 짓는다: 이 안에서 쓰는 좌표의 원점을 그 장소로 옮긴다 */
  /* 빛깔 들어올리기: 벽 무늬(특히 돌담과 콘크리트)는 그림 자체가 어두워서 적어 둔 빛깔보다 훨씬 검게 나온다.
     무늬마다 정한 배수로 밝기만 올리고(어두울수록 많이) 색조는 그대로 둔다. 하늘을 보는 넓은 판은 햇빛을 그대로 받으니 조금만 올린다 */
  const GAIN = { grass: 1.1, dirt: 1.3, rock: 2.3, plaster: 2.05, concrete: 2.9, wood: 1.9, ribbed: 2.3, roof: 1.35, stone: 4.0, steel: 2.0, sheet11: 1.4, cloth: 1.5, brick: 2.0, tile: 1.8, giwa: 1.7, giwaZ: 1.7, ribZ: 2.3, sack11: 2.0, chis8: 2.05, leaf8: 1.6, pile8: 2.3 }, FADE = { plaster: 0.3, brick: 0.15, ribbed: 0.24, ribZ: 0.24, roof: 0.2, sheet11: 0.2, sheet: 0.2 };
  const raw = G.hexRGB; let flat = 1, box0 = null, gain = null, fade = null;
  const bright = (c) => { const k = raw(c), l = G.tex(0); G.tex(l); const g = 1 + ((gain[l] || 1) - 1) * flat, v = Math.max(0.004, k[0] * 0.3 + k[1] * 0.59 + k[2] * 0.11), m = Math.max(1, Math.min(g / (1 + (g - 1) * v), 0.92 / Math.max(k[0], k[1], k[2], 0.01))), d = fade[l] || 0, w = v * m * d; return [k[0] * m * (1 - d) + w, k[1] * m * (1 - d) + w, k[2] * m * (1 - d) + w]; };
  const slab = function (x, y, z, w, h, d) { const o = flat, l = G.tex(0); G.tex(l); if (w * d > 5 && w > 1.2 && d > 1.2) flat = h < 0.4 ? 0.06 : h < 3 ? (l === T.stone || l === T.rock || l === T.chis ? 0.22 : 0.25) : 1; box0.apply(G, arguments); flat = o; };
  K.place = (id, fn) => { K.fns.push(() => { const p = P[id]; if (!gain) { gain = []; fade = []; for (const n in G.TEX) { gain[G.TEX[n]] = GAIN[n]; fade[G.TEX[n]] = FADE[n]; } } K.at = id; K.built = []; K.stepT = null; K.X = p.x; K.Z = p.z; K.Y = p.y; const t = G.tex(T.plaster), h = G.hexRGB; box0 = G.box; G.hexRGB = bright; G.box = slab; try { fn(p); K.fakeWindows(K.built); } finally { G.hexRGB = h; G.box = box0; } G.tex(t); }); };
  G.initPlaces8 = function () { for (const f of K.fns) f(); };
  /* 포장(파랑이 짙은 것)은 화소에 딱 맞춰 번지지 않게 칠한다: 번진 가장자리를 땅 셰이더가 밭고랑으로 읽기 때문이다 */
  /* 바닥 칠: 포장 바닥(파랑)·흙(빨강)·밭(옅은 파랑). 목록은 장소마다 [아이디, 색, 번짐 m, x0, z0, x1, z1] 네모 */
  const PAINT = (K.paint = []);
  G.on('groundmask', (g, M, k) => {
    for (const q of PAINT) { const p = P[q[0]], bl = +q[1].split(',')[2].replace(')', ''); if (bl >= 150) { const a = Math.round(M(p.x + q[3])), b = Math.round(M(p.z + q[4])); g.filter = 'none'; g.fillStyle = q[1]; g.fillRect(a, b, Math.max(1, Math.round(M(p.x + q[5])) - a), Math.max(1, Math.round(M(p.z + q[6])) - b)); continue; } g.filter = q[2] ? 'blur(' + Math.max(0.5, q[2] * k).toFixed(1) + 'px)' : 'none'; g.fillStyle = q[1]; g.fillRect(M(p.x + q[3]), M(p.z + q[4]), (q[5] - q[3]) * k, (q[6] - q[4]) * k); }
    g.filter = 'none';
  });
})();
