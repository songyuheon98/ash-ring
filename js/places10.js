/* 잿빛 고리 · places10 — 바닷가 네 곳(새바람 항, 좌초한 배, 물숨 포구, 서쪽 소금밭)이 같이 쓰는 연장:
   비스듬한 기둥·관·밧줄, 배의 선체, 층계와 난간, 글씨 간판, 부두 살림(드럼통·깔판·가로등·타이어…).
   G.tools10(장소)가 그 장소 한가운데를 (0, 0)으로 하는 연장 묶음을 준다. 장소는 places10b(항), places10c(배), places10d(포구·소금밭)에 있다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX;
  const RUST = 0x7a4a30, STEEL = 0x8b9294, DARK = 0x33383b, RUBBER = 0x1d1e20, WOOD = 0x86684a, CONC = 0x8f9088, YEL = 0xc9922a, WHITE = 0xdcdcd2;
  const shade = (c, k) => (Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k);
  G.C10 = { RUST: RUST, STEEL: STEEL, DARK: DARK, RUBBER: RUBBER, WOOD: WOOD, CONC: CONC, YEL: YEL, WHITE: WHITE, shade: shade };

  /* ── 간판 ── 글씨는 그림 한 장(아틀라스)에 모아 그리고, 장소마다 메시 하나로 붙인다. 바탕이 null이면 글씨만 남는다(배 이름, 컨테이너 번호) */
  const signs = [];
  function sign(x, y, z, face, w, h, txt, o) { o = o || {}; signs.push({ x: x, y: y, z: z, f: face, w: w, h: h, t: txt, bg: o.bg === undefined ? '#1f3a4d' : o.bg, fg: o.fg || '#f1efe4', sub: o.sub || '', edge: o.edge, wt: o.wt || 800, key: o.key || 'a' }); }
  G.on('init', function () {
    if (!signs.length) return;
    const W = G.isQuest ? 1024 : 2048, H = W / 2, cv = document.createElement('canvas'), g = cv.getContext('2d'), cells = new Map(), draw = [];
    cv.width = W; cv.height = H;
    /* 자리 잡기: 높은 것부터 줄을 채우고, 그림 한 장에 다 들어갈 때까지 글씨 크기를 줄인다 */
    const idOf = (s) => [s.t, s.sub, s.bg, s.fg, (s.w / s.h).toFixed(2)].join('|'), uniq = new Map(), room = new Map();
    for (const s of signs) { const id = idOf(s); if (!uniq.has(id) || uniq.get(id).h < s.h) uniq.set(id, s); }
    for (let K = G.isQuest ? 48 : 92; K > 12; K *= 0.94) {
      const L = Array.from(uniq.values()).map((s) => { const h = Math.round(K * G.clamp(s.h, 0.6, 1.25)); return { id: idOf(s), h: h, w: Math.min(W - 6, Math.round((h * s.w) / s.h)) }; }).sort((a, b) => b.h - a.h || b.w - a.w);
      let cx = 2, cy = 2, row = 0;
      for (const q of L) { if (cx + q.w + 3 > W) { cx = 2; cy += row + 4; row = 0; } q.x = cx; q.y = cy; cx += q.w + 4; row = Math.max(row, q.h); room.set(q.id, q); }
      if (cy + row + 2 <= H) break;
    }
    const FONT = "'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif";
    const cell = (s) => {
      const id = idOf(s);
      if (cells.has(id)) return cells.get(id);
      const q = room.get(id), w = q.w, h = q.h;
      draw.push(() => {
      if (s.bg) { g.fillStyle = s.bg; g.fillRect(q.x - 1, q.y - 1, w + 2, h + 2); }
      if (s.edge) { g.strokeStyle = s.edge; g.lineWidth = h * 0.05; g.strokeRect(q.x + h * 0.06, q.y + h * 0.06, w - h * 0.12, h - h * 0.12); }
      g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      const two = !!s.sub; let fs = h * (two ? 0.5 : 0.72);
      g.font = s.wt + ' ' + fs + 'px ' + FONT;
      const m = g.measureText(s.t).width, wide = w * 0.9; if (m > wide) { fs *= wide / m; g.font = s.wt + ' ' + fs + 'px ' + FONT; }
      g.fillText(s.t, q.x + w / 2, q.y + h * (two ? 0.37 : 0.53));
      if (two) { let f2 = h * 0.24; g.font = '700 ' + f2 + 'px ' + FONT; const m2 = g.measureText(s.sub).width; if (m2 > wide) { f2 *= wide / m2; g.font = '700 ' + f2 + 'px ' + FONT; } g.fillText(s.sub, q.x + w / 2, q.y + h * 0.78); }
      if (s.bg) { const r = G.mulberry(id.length * 97 + q.x); g.globalAlpha = 0.16; g.fillStyle = '#4a3a28'; for (let i = 0; i < 9; i++) g.fillRect(q.x + r() * w, q.y + r() * h * 0.3, 1 + r() * 2, h * (0.3 + r() * 0.6)); g.globalAlpha = 1; }      // 빗물에 흘러내린 녹
      });
      cells.set(id, q); return q;
    };
    const sets = new Map();
    for (const s of signs) {
      const q = cell(s), a = sets.get(s.key) || { p: [], u: [], n: [] }, ns = s.f === 'n' || s.f === 's', d = s.f === 's' || s.f === 'e' ? 1 : -1;
      sets.set(s.key, a);
      const rx = ns ? d : 0, rz = ns ? 0 : -d, hw = s.w / 2, hh = s.h / 2, P = (k, v) => [s.x + rx * k * hw, s.y + v * hh, s.z + rz * k * hw], u0 = q.x / W, u1 = (q.x + q.w) / W, v0 = 1 - (q.y + q.h) / H, v1 = 1 - q.y / H;
      for (const c of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, -1, u0, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { a.p.push.apply(a.p, P(c[0], c[1])); a.u.push(c[2], c[3]); a.n.push(ns ? 0 : d, 0, ns ? d : 0); }
    }
    const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = G.isQuest ? 2 : 8;
    G.late(function* () { for (const f of draw) { f(); yield; } tex.needsUpdate = true; });
    const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.45, color: 0xc4c4c4 });
    G.cloudify(mat); G.signs10 = [];
    sets.forEach((a) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; G.scene.add(m); G.signs10.push(m);
    });
  });

  /* ── 비스듬한 것들 ── */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mad = (a, s, k, v, m) => [a[0] + s[0] * k + v[0] * m, a[1] + s[1] * k + v[1] * m, a[2] + s[2] * k + v[2] * m];
  const basis = (a, b) => { const d = norm(sub(b, a)), up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = norm(cross(d, up)); return [s, cross(s, d)]; };
  /* a에서 b까지의 각재(굵기 t, 보이기만 한다) */
  function beam(a, b, t, color, t2) {
    const q = basis(a, b), s = q[0], v = q[1], h = t / 2, k = (t2 || t) / 2, A = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
    for (let i = 0; i < 4; i++) { const m = A[i], n = A[(i + 1) % 4]; G.quad(mad(a, s, m[0] * h, v, m[1] * k), mad(b, s, m[0] * h, v, m[1] * k), mad(b, s, n[0] * h, v, n[1] * k), mad(a, s, n[0] * h, v, n[1] * k), color); }
  }
  /* a에서 b까지의 관(굵기 r0 → r1, 모서리 n개). cap 1: b쪽 막음, 2: 양쪽 */
  function tube(a, b, r0, r1, n, color, cap) {
    const q = basis(a, b), s = q[0], v = q[1], P = (o, r, i) => { const t = (i / n) * 6.28319 + 0.4; return mad(o, s, Math.cos(t) * r, v, Math.sin(t) * r); };
    for (let i = 0; i < n; i++) {
      G.quad(P(a, r0, i), P(b, r1, i), P(b, r1, i + 1), P(a, r0, i + 1), shade(color, 0.86 + 0.16 * Math.sin((i / n) * 6.28 + 1)));
      if (cap && i % 2 === 0) { G.quad(b, P(b, r1, i + 2), P(b, r1, i + 1), P(b, r1, i), color); if (cap > 1) G.quad(a, P(a, r0, i), P(a, r0, i + 1), P(a, r0, i + 2), color); }
    }
  }
  /* 늘어진 밧줄·전깃줄: 처짐 sag */
  function rope(a, b, sag, t, color, n) {
    n = n || 5;
    const at = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k], h = (t || 0.04) / 2;
    for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n); G.quad([p[0], p[1] - h, p[2]], [q[0], q[1] - h, q[2]], [q[0], q[1] + h, q[2]], [p[0], p[1] + h, p[2]], color || DARK, true); }
  }

  /* ── 장소마다 쓰는 연장 묶음: 모든 자리는 장소 한가운데에서 잰 값이다 ── */
  G.tools10 = function (P, key) {
    const X = P.x, Z = P.z, K = {}, B = (K.box = (x, y, z, sx, sy, sz, c, s) => G.box(X + x, y, Z + z, sx, sy, sz, c, s));
    const A = (p) => [X + p[0], p[1], Z + p[2]], tx = (t, fn) => { const q = G.tex(t); fn(); G.tex(q); };
    K.tx = tx;
    K.h = (x, z) => G.heightAt(X + x, Z + z); K.fl = (x, z) => G.floorAt(X + x, Z + z);
    K.cyl = (x, y, z, r0, r1, h, n, c, r) => G.cyl(X + x, y, Z + z, r0, r1, h, n, c, r);
    K.quad = (a, b, c, d, col, two) => G.quad(A(a), A(b), A(c), A(d), col, two);
    K.beam = (a, b, t, c, t2) => beam(A(a), A(b), t, c, t2); K.tube = (a, b, r0, r1, n, c, cap) => tube(A(a), A(b), r0, r1, n, c, cap); K.rope = (a, b, sag, t, c, n) => rope(A(a), A(b), sag, t, c, n);
    K.ceil = (x, y, z, sx, sz, c) => G.ceil(X + x, y, Z + z, sx, sz, c);
    /* 한가운데(ctr)에서 바깥을 보도록 알아서 뒤집는 면 */
    K.face = (o, a, b, c, d, col) => { const n = cross(sub(c, a), sub(d, b)), m = [(a[0] + b[0] + c[0] + d[0]) / 4 - o[0], (a[1] + b[1] + c[1] + d[1]) / 4 - o[1], (a[2] + b[2] + c[2] + d[2]) / 4 - o[2]]; if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) K.quad(a, b, c, d, col); else K.quad(d, c, b, a, col); };
    /* 바닥에 칠한 줄·얼룩: 80 m 안에서만 그린다 */
    K.paint = (x, z, w, d, c, y) => { const p = G.indoor(true), h = (y === undefined ? P.y : y) + 0.022, a = w / 2, b = d / 2; tx(T.concrete, () => K.quad([x - a, h, z + b], [x + a, h, z + b], [x + a, h, z - b], [x - a, h, z - b], c)); G.indoor(p); };
    K.stain = (x, z, r, c, k) => K.fine(() => tx(T.concrete, () => { for (const q of [[0, 0, 1], [0.75, 0.4, 0.62], [-0.6, 0.55, 0.5]]) { const a = q[0] * Math.cos(k) - q[1] * Math.sin(k), b = q[0] * Math.sin(k) + q[1] * Math.cos(k); K.cyl(x + a * r, P.y - 0.01, z + b * r, r * q[2] + 0.16, r * q[2], 0.024 + q[2] * 0.008, 9, c, k); } }));      // 바닥의 기름 얼룩
    K.fine = (fn) => { const p = G.indoor(true); fn(); G.indoor(p); };      // 80 m 안에서만 보이면 되는 잔것
    K.solid = (x0, x1, y0, y1, z0, z1) => G.solid(X + x0, X + x1, y0, y1, Z + z0, Z + z1);
    K.deck = (x0, x1, z0, z1, y) => G.decks.push({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1, y: y });
    K.foot = (x0, x1, z0, z1) => G.footprints.push({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1 });
    K.loot = (x, z, y, t) => { const s = { x: X + x, z: Z + z }; if (y !== undefined && y !== null) s.y = y; if (t) s.t = t; G.lootSpots.push(s); };
    K.bld = function (o) {
      const b = G.bld(Object.assign({}, o, { x: X + o.x, z: Z + o.z }));
      if (o.roof === 'gable' && o.tex === T.stone) { const pi = G.indoor(true); tx(T.wood, () => G.ceil(X + o.x, b.top - 0.135, Z + o.z, o.w - 0.26, o.d - 0.26, 0xb8a27e)); G.indoor(pi); }      // 돌집 천장은 널판으로 덮는다
      return b;
    };
    K.plat = (x, z, w, d, y, c, t) => G.plat(X + x, Z + z, w, d, y, c, t); K.steps = (x, z, dir, y0, y1, w, c) => { const q = G.steps(X + x, Z + z, dir, y0, y1, w, c); return { x: q.x - X, z: q.z - Z }; };
    K.crate = (x, z, s, l) => G.crate(X + x, Z + z, s, l); K.stone = (x, z, len, ax, c, h) => {
      if (c) { G.stone(X + x, Z + z, len, ax, c, h); return; }
      const n = Math.max(1, Math.round(len / 2.4)), st = len / n;      // 밝은 현무암 돌담: 토막마다 높이와 빛깔이 조금씩 다르다
      tx(T.stone, () => { for (let i = 0; i < n; i++) { const px = ax ? x + (i + 0.5) * st : x, pz = ax ? z : z + (i + 0.5) * st, q = Math.sin(px * 7.3 + pz * 3.1), hh = (h || 1.1) + q * 0.08; B(px, K.h(px, pz) + hh / 2 - 0.1, pz, ax ? st : 0.55, hh + 0.2, ax ? 0.55 : st, shade(0x9d968a, 1 + q * 0.09)); } });
    };
    K.car = (x, z, a) => G.carSpots.push({ x: X + x, z: Z + z, a: a }); K.plant = (k, x, z, s) => G.plant(k, X + x, Z + z, s);
    K.sign = (x, y, z, f, w, h, t, o) => sign(X + x, y, Z + z, f, w, h, t, Object.assign({ key: key }, o));
    /* 받침판이 있는 간판: 벽 앞에 얇은 판을 대고 글씨를 붙인다 */
    K.board = (x, y, z, f, w, h, t, o) => {
      const ns = f === 'n' || f === 's', d = f === 's' || f === 'e' ? 1 : -1;
      tx(T.plaster, () => B(x, y, z, ns ? w + 0.12 : 0.08, h + 0.12, ns ? 0.08 : w + 0.12, 0x4a4f52, false));
      K.sign(x + (ns ? 0 : d * 0.055), y, z + (ns ? d * 0.055 : 0), f, w, h, t, o);
    };
    /* 땅(또는 판) 위에 놓인 상자 */
    const put = (K.put = (x, z, sx, sy, sz, c, s, lift) => B(x, K.fl(x, z) + (lift || 0) + sy / 2, z, sx, sy, sz, c, s));
    /* 공 모양(부표·전구) */
    K.ball = (x, y, z, r, c) => { K.cyl(x, y - r * 0.8, z, r * 0.5, r, r * 0.8, 7, c); K.cyl(x, y, z, r, r * 0.45, r * 0.85, 7, shade(c, 1.08)); };

    /* 난간: 기둥과 가로대. 몸은 막지만(짚고 넘을 수 있다) 총알은 사이로 지나간다. 축에 나란한 줄만 */
    K.rail = function (x0, z0, x1, z1, y, c, h, step) {
      h = h || 1.0; c = c || STEEL;
      const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = ax ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.max(1, Math.round(L / (step || 3))), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      tx(T.plaster, () => {
        for (let i = 0; i <= n; i++) B(x0 + ((x1 - x0) * i) / n, y + h / 2, z0 + ((z1 - z0) * i) / n, 0.06, h, 0.06, c, false);
        B(mx, y + h, mz, ax ? L + 0.06 : 0.08, 0.07, ax ? 0.08 : L + 0.06, c, false); B(mx, y + h * 0.52, mz, ax ? L : 0.05, 0.05, ax ? 0.05 : L, c, false);
      });
      K.solid(mx - (ax ? L / 2 : 0.05), mx + (ax ? L / 2 : 0.05), y + h - 0.14, y + h + 0.03, mz - (ax ? 0.05 : L / 2), mz + (ax ? 0.05 : L / 2));
    };
    /* 철 층계(밑이 트였다): (x, z)에서 dir 쪽으로 y0에서 y1까지. 돌려주는 값은 다 오른 자리 */
    K.stair = function (x, z, dir, y0, y1, w, c, railC) {
      const n = Math.max(1, Math.ceil((y1 - y0) / 0.265)), RN = 0.31, rise = (y1 - y0) / n, dx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dz = dir === 's' ? 1 : dir === 'n' ? -1 : 0, L = RN * n;
      c = c || STEEL;
      tx(T.plaster, () => {
        for (let i = 0; i < n; i++) { const e = RN * (i + 0.5), t = y0 + rise * (i + 1); const k = i % 2 ? c : shade(c, 0.88), hx = (dx ? RN + 0.04 : w) / 2, hz = (dx ? w : RN + 0.04) / 2, X0 = x + dx * e, Z0 = z + dz * e; K.quad([X0 - hx, t, Z0 + hz], [X0 + hx, t, Z0 + hz], [X0 + hx, t, Z0 - hz], [X0 - hx, t, Z0 - hz], k, true); const f = dx ? [[X0 - dx * hx, t, Z0 - hz], [X0 - dx * hx, t, Z0 + hz]] : [[X0 - hx, t, Z0 - dz * hz], [X0 + hx, t, Z0 - dz * hz]]; K.face([X0, t - 0.05, Z0], f[0], f[1], [f[1][0], t - 0.09, f[1][2]], [f[0][0], t - 0.09, f[0][2]], shade(k, 0.75)); K.solid(X0 - hx, X0 + hx, t - 0.1, t, Z0 - hz, Z0 + hz); }
        for (const s of [-1, 1]) {
          const ox = dx ? 0 : (s * w) / 2, oz = dx ? (s * w) / 2 : 0, a = [x + ox, y0 - 0.06, z + oz], b = [x + ox + dx * L, y1 - 0.12, z + oz + dz * L];
          K.beam(a, b, 0.06, shade(c, 0.7), 0.26);
          if (railC !== false) { K.beam([a[0], y0 + 0.95, a[2]], [b[0], y1 + 0.95, b[2]], 0.05, railC || c); for (const k of [0.04, 0.5, 0.96]) B(a[0] + dx * L * k, y0 + (y1 - y0) * k + 0.45, a[2] + dz * L * k, 0.05, 1.0, 0.05, railC || c, false); }
        }
      });
      return { x: x + dx * L, z: z + dz * L };
    };
    /* 드럼통 */
    K.drum = (x, z, c, y) => { const g = y === undefined ? K.fl(x, z) : y; tx(T.plaster, () => { K.cyl(x, g, z, 0.3, 0.3, 0.88, 8, c); K.fine(() => K.cyl(x, g + 0.3, z, 0.315, 0.315, 0.04, 8, shade(c, 0.7))); }); K.solid(x - 0.27, x + 0.27, g, g + 0.88, z - 0.27, z + 0.27); };
    /* 깔판 위의 짐: 자루(0)·상자(1)·비닐로 싼 짐(2) */
    K.pallet = function (x, z, kind, hh, ax) {
      const g = K.fl(x, z), w = ax ? 1.3 : 1.1, d = ax ? 1.1 : 1.3, H = hh || 1.15;
      tx(T.wood, () => { B(x, g + 0.07, z, w, 0.14, d, 0x8b6f4c, false); });
      if (kind === 0) tx(T.plaster, () => { const n = Math.max(1, Math.round((H - 0.14) / 0.27)), t = (H - 0.14) / n; for (let i = 0; i < n; i++) B(x + (i % 2 ? 0.03 : -0.03), g + 0.14 + t * i + t * 0.48, z + (i % 2 ? -0.02 : 0.03), w - 0.08, t * 0.92, d - 0.08, i % 2 ? 0xb8ab8c : 0xa99c7e, false); });
      else if (kind === 1) tx(T.wood, () => { B(x, g + 0.14 + (H - 0.14) / 2, z, w - 0.06, H - 0.14, d - 0.06, 0xa07c4c, false); B(x, g + H * 0.55, z, w - 0.03, 0.06, d - 0.03, 0x6a4f30, false); });
      else tx(T.plaster, () => { B(x, g + 0.14 + (H - 0.14) / 2, z, w - 0.1, H - 0.14, d - 0.1, 0x9db0b8, false); B(x, g + H + 0.02, z, w - 0.2, 0.05, d - 0.2, 0xc3cfd2, false); });
      K.solid(x - w / 2, x + w / 2, g, g + H, z - d / 2, z + d / 2);
    };
    /* 콘크리트 막음돌(낮은 엄폐) */
    K.jersey = function (x, z, ax, L, c) {
      const g = K.fl(x, z), l = L || 2.4; c = c || 0x9a9a92;
      tx(T.concrete, () => { B(x, g + 0.16, z, ax ? l : 0.62, 0.32, ax ? 0.62 : l, c, false); B(x, g + 0.62, z, ax ? l : 0.3, 0.6, ax ? 0.3 : l, c); });
      K.fine(() => tx(T.plaster, () => { for (const k of [-0.32, 0.32]) for (const e of [-0.158, 0.158]) { const u = k * l, h = l * 0.08; if (ax) K.face([x, g + 0.7, z], [x + u - h, g + 0.59, z + e], [x + u + h, g + 0.59, z + e], [x + u + h, g + 0.81, z + e], [x + u - h, g + 0.81, z + e], YEL); else K.face([x, g + 0.7, z], [x + e, g + 0.59, z + u - h], [x + e, g + 0.59, z + u + h], [x + e, g + 0.81, z + u + h], [x + e, g + 0.81, z + u - h], YEL); } }));
    };
    K.bollard = (x, z, y) => tx(T.plaster, () => { K.cyl(x, y, z, 0.24, 0.2, 0.42, 8, DARK); K.cyl(x, y + 0.42, z, 0.33, 0.27, 0.16, 8, 0x474d50); K.solid(x - 0.2, x + 0.2, y, y + 0.55, z - 0.2, z + 0.2); });
    K.tyre = (x, y, z, ax) => K.fine(() => tx(T.plaster, () => K.tube(ax ? [x, y, z - 0.13] : [x - 0.13, y, z], ax ? [x, y, z + 0.13] : [x + 0.13, y, z], 0.42, 0.42, 8, RUBBER, 2)));
    /* 높은 조명탑 / 가로등 */
    K.mast = function (x, z, h, c) {
      const g = K.fl(x, z);
      tx(T.concrete, () => B(x, g + 0.25, z, 0.9, 0.5, 0.9, CONC));
      tx(T.plaster, () => { K.cyl(x, g + 0.5, z, 0.2, 0.11, h - 0.5, 6, c || STEEL); B(x, g + h, z, 2.2, 0.12, 0.3, DARK, false); for (const s of [-0.8, 0, 0.8]) B(x + s, g + h - 0.16, z, 0.5, 0.26, 0.42, 0xd9d6c4, false); });
      K.solid(x - 0.18, x + 0.18, g, g + h, z - 0.18, z + 0.18);
    };
    K.lamp = function (x, z, dir, c) {
      const g = K.fl(x, z), dx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dz = dir === 's' ? 1 : dir === 'n' ? -1 : 0;
      tx(T.plaster, () => { K.cyl(x, g, z, 0.09, 0.06, 5.2, 6, c || 0x5d6669); K.beam([x, g + 5.15, z], [x + dx * 1.4, g + 5.5, z + dz * 1.4], 0.07, c || 0x5d6669); B(x + dx * 1.5, g + 5.46, z + dz * 1.5, 0.5, 0.1, 0.5, 0x3a4043, false); B(x + dx * 1.5, g + 5.39, z + dz * 1.5, 0.36, 0.05, 0.36, 0xe8e2c4, false); });
      K.solid(x - 0.1, x + 0.1, g, g + 5.2, z - 0.1, z + 0.1);
    };
    /* 짐가방 더미: 피난민이 두고 간 것 */
    K.bags = function (x, z, n, seed) {
      const r = G.mulberry(seed || Math.round(x * 31 + z * 17 + 900)), CC = [0x5a3f2c, 0x2f4f6a, 0x6a6a62, 0x9a7a3a, 0x3a3f46, 0x7a3f38, 0xb0a488];
      K.fine(() => tx(T.plaster, () => { for (let i = 0; i < n; i++) { const a = r() * 6.28, d = 0.25 + r() * 0.28 * Math.sqrt(n), s = 0.45 + r() * 0.35, h = 0.28 + r() * 0.4, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, c = CC[(r() * CC.length) | 0]; put(px, pz, s, h, s * 0.55, c, false); if (h > 0.4) put(px, pz, 0.16, 0.05, 0.05, 0x2a2a2a, false, h); } }));
      if (n > 5) { const g = K.fl(x, z), R = 0.2 + 0.18 * Math.sqrt(n); K.solid(x - R, x + R, g, g + 0.5, z - R, z + R); }
    };
    /* 그물 무더기와 부표 */
    K.net = function (x, z, r, c, n) {
      const g = K.fl(x, z), q = G.mulberry(Math.round(x * 13 + z * 7 + 500));
      tx(T.dirt, () => { K.cyl(x, g - 0.05, z, r, r * 0.55, r * 0.5, 9, c || 0x3d5a58); K.cyl(x + r * 0.2, g + r * 0.4, z, r * 0.6, r * 0.2, r * 0.26, 7, shade(c || 0x3d5a58, 0.82)); });
      tx(T.plaster, () => { for (let i = 0; i < (n === undefined ? 4 : n); i++) { const a = q() * 6.28, d = r * (0.55 + q() * 0.5); K.ball(x + Math.cos(a) * d, g + 0.16 + r * 0.22 * q(), z + Math.sin(a) * d, 0.15, i % 3 ? 0xd9a92e : 0xe2e2da); } });
      K.solid(x - r * 0.7, x + r * 0.7, g, g + r * 0.5, z - r * 0.7, z + r * 0.7);
    };
    /* 네 뿔 소파블록 */
    K.tetra = function (x, y, z, s, rot, c, n) {
      const L = 1.25 * s, r0 = 0.46 * s, r1 = 0.27 * s, col = c || 0x8f9088;
      tx(T.concrete, () => { n = n || 5; K.tube([x, y, z], [x, y + L, z], r0, r1, n, col, 1); for (let i = 0; i < 3; i++) { const a = rot + (i * 6.2832) / 3; K.tube([x, y + 0.08 * s, z], [x + Math.cos(a) * L * 0.94, y - L * 0.34, z + Math.sin(a) * L * 0.94], r0, r1, n, shade(col, 0.94), 1); } });
      K.solid(x - 0.42 * s, x + 0.42 * s, y - L * 0.5, y + L, z - 0.42 * s, z + 0.42 * s); K.solid(x - 0.95 * s, x + 0.95 * s, y - L * 0.6, y + 0.3 * s, z - 0.95 * s, z + 0.95 * s);
    };
    /* 구명부환 */
    K.ring = (x, y, z, f) => { const ns = f === 'n' || f === 's', d = f === 's' || f === 'e' ? 0.05 : -0.05; tx(T.plaster, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, p = (t) => (ns ? [x + Math.cos(t) * 0.32, y + Math.sin(t) * 0.32, z + d] : [x + d, y + Math.sin(t) * 0.32, z + Math.cos(t) * 0.32]); K.beam(p(a), p(b), 0.13, i % 2 ? 0xe6e4da : 0xc9782a); } }); };

    /* 배의 선체를 뜨개질하듯 잇는다. secs: [{x, xb: 바닥의 x(비스듬한 이물), w: 갑판 너비의 절반, b: 물 밑 너비의 절반, y: 뱃전 윗높이}, …] 이물에서 고물까지, cz 가운데 줄.
       bands: 아래에서 위로 [윗높이(또는 null = 뱃전), 색, 양면?]. y0는 바닥. 부딪힘 상자는 [from, to, 위 높이] 구간으로 따로 준다. skip(몇째 칸, 몇째 띠, 옆)이 참이면 그 판은 비운다(찢긴 자리) */
    K.hull = function (secs, cz, y0, bands, ends, skip) {
      const at = (s, y) => { const t = G.clamp((y - y0) / Math.max(0.1, s.y - y0), 0, 1); return s.b + (s.w - s.b) * Math.pow(t, 0.75); };
      const ex = (s, y) => (s.xb === undefined ? s.x : s.xb + (s.x - s.xb) * G.clamp((y - y0) / Math.max(0.1, s.y - y0), 0, 1));
      for (let i = 0; i < secs.length - 1; i++) {
        const p = secs[i], q = secs[i + 1];
        let lp = y0, lq = y0;
        for (const bnd of bands) {
          const hp = bnd[0] === null ? p.y : Math.min(p.y, bnd[0]), hq = bnd[0] === null ? q.y : Math.min(q.y, bnd[0]);
          for (const s of [-1, 1]) { if (skip && skip(i, bands.indexOf(bnd), s)) continue; const a = [ex(p, lp), lp, cz + s * at(p, lp)], b = [ex(q, lq), lq, cz + s * at(q, lq)], c = [ex(q, hq), hq, cz + s * at(q, hq)], d = [ex(p, hp), hp, cz + s * at(p, hp)]; if (s > 0) K.quad(a, b, c, d, bnd[1], bnd[2]); else K.quad(b, a, d, c, bnd[1], bnd[2]); }
          lp = hp; lq = hq;
        }
      }
      for (const e of ends || []) {                          // 막힌 끝(고물): 0이면 첫 단면, 1이면 마지막 단면
        const s = secs[e ? secs.length - 1 : 0];
        let l = y0;
        for (const bnd of bands) { const h = bnd[0] === null ? s.y : Math.min(s.y, bnd[0]), a = [ex(s, l), l, cz - at(s, l)], b = [ex(s, l), l, cz + at(s, l)], c = [ex(s, h), h, cz + at(s, h)], d = [ex(s, h), h, cz - at(s, h)]; if (e) K.quad(b, a, d, c, bnd[1], bnd[2]); else K.quad(a, b, c, d, bnd[1], bnd[2]); l = h; }
      }
      return at;
    };
    /* 비탈판(차 다리·쓰러진 철판): (x0, z0)에서 (x1, z1)까지 y0 → y1. 그림은 비스듬한 판, 밟는 자리는 0.2 m씩 오르는 판(봇도 걷는다). 축에 나란하게 */
    K.ramp = function (x0, z0, x1, z1, w, y0, y1, c, t) {
      const n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.2)), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), h = w / 2, p = (k, v, y) => [x0 + (x1 - x0) * k + (ax ? 0 : v), y, z0 + (z1 - z0) * k + (ax ? v : 0)], f = ax ? x1 > x0 : z1 < z0;
      tx(t === undefined ? T.plaster : t, () => {
        const a = p(0, h, y0), b = p(1, h, y1), d = p(0, -h, y0), e = p(1, -h, y1);
        if (f) K.quad(a, b, e, d, c, true); else K.quad(d, e, b, a, c, true);
        for (const s of [-1, 1]) K.beam(p(0, s * h, y0 - 0.1), p(1, s * h, y1 - 0.1), 0.12, shade(c, 0.7), 0.24);
      });
      for (let i = 0; i < n; i++) { const a = p(i / n, -h, 0), b = p((i + 1) / n, h, 0), y = y0 + ((y1 - y0) * (i + 0.5)) / n, X0 = Math.min(a[0], b[0]), X1 = Math.max(a[0], b[0]), Z0 = Math.min(a[2], b[2]), Z1 = Math.max(a[2], b[2]); K.deck(X0, X1, Z0, Z1, y); K.solid(X0, X1, y - 0.5, y - 0.02, Z0, Z1); }
    };
    /* 구멍이 뚫린 바닥판(윗면 y, 두께 t): holes = [[x0, x1, z0, z1], …](x가 서로 겹치지 않게). 밑면도 그린다 */
    K.floor = function (x0, x1, z0, z1, y, t, holes, c, under) {
      const put = (a, b, d, e) => { if (b - a < 0.02 || e - d < 0.02) return; B((a + b) / 2, y - t / 2, (d + e) / 2, b - a, t, e - d, c); K.ceil((a + b) / 2, y - t, (d + e) / 2, b - a, e - d, under); };
      let cur = x0;
      for (const h of holes.slice().sort((a, b) => a[0] - b[0])) { put(cur, h[0], z0, z1); put(h[0], h[1], z0, h[2]); put(h[0], h[1], h[3], z1); cur = h[1]; }
      put(cur, x1, z0, z1);
    };
    /* 벽 한 줄(두께 th): 좌표는 장소 기준, open = [{c: 뚫린 곳의 가운데 좌표, w, y0, y1}] */
    K.wall = function (ax, f, a, b, y, h, open, c, th) {
      let cur = a; const put = (p, q, l, t) => { if (q - p < 0.02 || t - l < 0.02) return; if (ax) B((p + q) / 2, y + (l + t) / 2, f, q - p, t - l, th || 0.12, c); else B(f, y + (l + t) / 2, (p + q) / 2, th || 0.12, t - l, q - p, c); };
      for (const o of (open || []).slice().sort((p, q) => p.c - q.c)) { const p = Math.max(cur, o.c - o.w / 2), q = Math.min(b, o.c + o.w / 2); put(cur, p, 0, h); put(p, q, 0, o.y0 || 0); put(p, q, o.y1, h); cur = q; }
      put(cur, b, 0, h);
    };
    /* 창·문 둘레의 테: K.wall과 같은 open 목록을 준다. ax 벽이 x 방향인지, f 벽 가운데 좌표, out 바깥으로 민 거리(음수면 북·서쪽) */
    K.trims = (ax, f, y, open, c, out, t) => {
      const e = f + out, d = out > 0 ? 1 : -1; t = t || 0.08;
      tx(T.plaster, () => { for (const o of open) { const a = o.c - o.w / 2, b = o.c + o.w / 2, lo = y + (o.y0 || 0), hi = y + o.y1, q = (p, r, l, h) => { const m = (u, v) => (ax ? [u, v, e] : [e, v, u]); K.face(ax ? [(p + r) / 2, (l + h) / 2, e - d] : [e - d, (l + h) / 2, (p + r) / 2], m(p, l), m(r, l), m(r, h), m(p, h), c); }; q(a - t, a, lo - (o.y0 ? t : 0), hi + t); q(b, b + t, lo - (o.y0 ? t : 0), hi + t); q(a, b, hi, hi + t); if (o.y0) q(a, b, lo - t, lo); } });
    };
    /* 비스듬한 벽(뱃전)의 부딪힘: 짧은 토막으로 나눈다 */
    K.skew = (x0, z0, x1, z1, y0, y1, n) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, p = x0 + (x1 - x0) * a, q = x0 + (x1 - x0) * b, u = z0 + (z1 - z0) * a, v = z0 + (z1 - z0) * b; K.solid(Math.min(p, q), Math.max(p, q), y0, y1, Math.min(u, v) - 0.04, Math.max(u, v) + 0.04); } };
    /* 작은 고깃배. dir: 이물이 보는 쪽. 물 위(water)면 갑판을 걸을 수 있다. 돌려주는 값은 갑판 높이 */
    K.boat = function (x, z, dir, L, w, c, o) {
      o = o || {};
      const y = o.y === undefined ? -0.35 : o.y, dk = y + (o.fb || 1.15), ax = dir === 'e' || dir === 'w', sg = dir === 'e' || dir === 's' ? 1 : -1, M = (u, h, v) => (ax ? [x + sg * u, h, z + v] : [x + v, h, z + sg * u]), flip = ax ? sg > 0 : sg < 0;
      const S = [[-0.5, 0.42, 0.3, 0.35], [-0.2, 0.5, 0.36, 0.3], [0.15, 0.48, 0.32, 0.38], [0.36, 0.3, 0.14, 0.58], [0.5, 0.03, 0.01, 0.85]].map((q) => ({ u: q[0] * L, w: q[1] * w, b: q[2] * w, t: dk + q[3] }));
      const Q = (a, b, cc, d, col, two) => (flip ? K.quad(a, b, cc, d, col, two) : K.quad(b, a, d, cc, col, two));
      tx(T.wood, () => {
        for (let i = 0; i < S.length - 1; i++) { const p = S[i], q = S[i + 1]; for (const s of [-1, 1]) {
          const lo = [M(p.u, y, s * p.b), M(q.u, y + (i > 2 ? 0.35 : 0), s * q.b)], md = [M(p.u, dk - 0.1, s * p.w * 0.96), M(q.u, dk - 0.1, s * q.w * 0.96)], up = [M(p.u, p.t, s * p.w), M(q.u, q.t, s * q.w)], tp = o.trim || 0xd8d4c6;
          if (s > 0) { Q(lo[0], lo[1], md[1], md[0], c, true); Q(md[0], md[1], up[1], up[0], tp, true); } else { Q(lo[1], lo[0], md[0], md[1], c, true); Q(md[1], md[0], up[0], up[1], tp, true); } } }
        const e = S[0]; Q(M(e.u, y, -e.b), M(e.u, y, e.b), M(e.u, e.t, e.w), M(e.u, e.t, -e.w), c, true);
        for (let i = 0; i < 3; i++) { const p = S[i], q = S[i + 1], a = M(p.u, 0, 0), b = M(q.u, 0, 0), ww = Math.min(p.w, q.w) + (i === 2 ? w * 0.05 : 0); B((a[0] + b[0]) / 2, (y + dk) / 2, (a[2] + b[2]) / 2, ax ? Math.abs(b[0] - a[0]) : ww * 1.9, dk - y, ax ? ww * 1.9 : Math.abs(b[2] - a[2]), o.deckC || 0x8f7a5c); }
      });
      const m = M(0, 0, 0), hl = L * 0.43, hw = w * 0.47;
      if (o.water) K.deck(m[0] - (ax ? hl : hw), m[0] + (ax ? hl : hw), m[2] - (ax ? hw : hl), m[2] + (ax ? hw : hl), dk);
      if (o.cabin !== false) {                               // 조타실: 창 띠와 지붕
        const q = M(-L * 0.18, 0, 0), sx = ax ? L * 0.24 : w * 0.6, sz = ax ? w * 0.6 : L * 0.24;
        tx(T.plaster, () => { B(q[0], dk + 0.95, q[2], sx, 1.9, sz, o.cabC || 0xd6d6cc); B(q[0], dk + 1.35, q[2], sx + 0.04, 0.5, sz + 0.04, 0x24313a, false); B(q[0], dk + 1.96, q[2], sx + 0.4, 0.12, sz + 0.4, c, false); });
        tx(T.plaster, () => { K.cyl(q[0], dk + 2.0, q[2], 0.05, 0.03, 2.4, 5, DARK); const f = M(L * 0.3, dk + 0.4, 0); K.rope([q[0], dk + 4.2, q[2]], f, 0.1, 0.03, DARK, 3); });
      }
      if (!o.water) K.foot(m[0] - (ax ? L / 2 : w / 2), m[0] + (ax ? L / 2 : w / 2), m[2] - (ax ? w / 2 : L / 2), m[2] + (ax ? w / 2 : L / 2));
      return dk;
    };
    /* 짐칸 하나. alongX 길이 방향이 x, y 바닥 높이, open: 양 끝이 열려 걸어서 지나간다 */
    K.cont = function (x, z, ax, y, c, o) {
      o = o || {};
      const L = 6.06, W = 2.44, H = 2.59, dk = shade(c, 0.66), bx = (u, yy, v, lu, h, lv, col, s) => B(ax ? x + u : x + v, y + yy, ax ? z + v : z + u, ax ? lu : lv, h, ax ? lv : lu, col, s);
      const at = (u, yy, v) => (ax ? [x + u, y + yy, z + v] : [x + v, y + yy, z + u]), O = at(0, H / 2, 0), fc = (p, q, r, t, col) => K.face(O, at(p[0], p[1], p[2]), at(q[0], q[1], q[2]), at(r[0], r[1], r[2]), at(t[0], t[1], t[2]), col);
      tx(o.reefer ? T.steel : T.ribbed, () => {
        if (!o.open) bx(0, H / 2, 0, L, H, W, c, o.solid);
        else {
          for (const s of [-1, 1]) bx(0, H / 2, s * (W / 2 - 0.05), L, H, 0.1, c);
          bx(0, H - 0.05, 0, L, 0.1, W, c); bx(0, 0.06, 0, L, 0.12, W - 0.2, 0x6a5236, false); K.ceil(x, y + H - 0.1, z, ax ? L : W, ax ? W : L, dk);
          for (const e of [-1, 1]) for (const s of [-1, 1]) if (!(o.open === 2 && e > 0)) { bx(e * (L / 2 + 0.55), H / 2, s * (W / 2 + 0.02), 1.1, H - 0.2, 0.07, shade(c, 0.9)); }      // 바깥으로 젖힌 문짝
          if (o.open === 2) bx(L / 2 - 0.05, H / 2, 0, 0.1, H, W, c);
        }
      });
      tx(T.steel, () => {
        if (o.open) for (const a of [-1, 1]) for (const b of [-1, 1]) bx(a * (L / 2 - 0.07), H / 2, b * (W / 2 - 0.07), 0.18, H + 0.03, 0.18, dk, false); else for (const a of [-1, 1]) bx(a * (L / 2 - 0.12), H / 2, 0, 0.16, H + 0.04, W + 0.04, dk, false);      // 닫힌 짐칸은 양 끝에 테를 하나씩 두른다(삼각형 절약)
        for (const b of [-1, 1]) for (const h of [0.02, H - 0.12]) fc([-L / 2, h, b * (W / 2 + 0.02)], [L / 2, h, b * (W / 2 + 0.02)], [L / 2, h + 0.13, b * (W / 2 + 0.02)], [-L / 2, h + 0.13, b * (W / 2 + 0.02)], dk);
        if (!o.open) K.fine(() => { const e = L / 2 + 0.02; for (const v of [-0.86, -0.34, 0.34, 0.86]) fc([e, 0.14, v - 0.03], [e, H - 0.14, v - 0.03], [e, H - 0.14, v + 0.03], [e, 0.14, v + 0.03], 0xa9aba6); fc([e, 0.1, -0.02], [e, H - 0.1, -0.02], [e, H - 0.1, 0.02], [e, 0.1, 0.02], 0x22262a); for (const v of [-0.34, 0.34]) fc([e + 0.02, 1.0, v - 0.22], [e + 0.02, 1.0, v + 0.22], [e + 0.02, 1.08, v + 0.22], [e + 0.02, 1.08, v - 0.22], 0xa9aba6); });      // 문짝의 빗장
      });
      if (!o.up) { K.foot(x - (ax ? L : W) / 2, x + (ax ? L : W) / 2, z - (ax ? W : L) / 2, z + (ax ? W : L) / 2); }
    };
    /* 버려진 차: 0 승용차, 1 승합차, 2 짐차, 3 버스, 4 트레일러(짐칸 받침만; 컨테이너는 따로 얹는다). dir: 앞이 보는 쪽.
       옆모습(뒤 밑에서 지붕을 넘어 앞 밑까지 [앞뒤 u, 높이, 너비의 절반])을 옆으로 밀어 차체를 만든다 */
    K.wreck = function (x, z, dir, kind, c, y) {
      const D = [[4.3, 1.75], [4.7, 1.84], [6.4, 2.2], [9.6, 2.4], [10.6, 2.4]][kind], L = D[0], W = D[1], g = y === undefined ? K.fl(x, z) : y, ax = dir === 'e' || dir === 'w', sg = dir === 'e' || dir === 's' ? 1 : -1, GL = 0x1b262e, BL = 0x2c3033, lo = 0.32;
      const at = (u, h, v) => (ax ? [x + sg * u, g + h, z + v] : [x + v, g + h, z + sg * u]), bx = (u, yy, v, lu, h, lv, col, s) => { const p = at(u, yy, v); B(p[0], p[1], p[2], ax ? lu : lv, h, ax ? lv : lu, col, s); };
      const sol = (u, h0, h1, lu, lv) => { const a = at(u - lu / 2, h0, -lv / 2), b = at(u + lu / 2, h1, lv / 2); K.solid(Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1], Math.min(a[2], b[2]), Math.max(a[2], b[2])); };
      const prism = (pts, cols, side) => {
        const n = pts.length, M = (q, s) => at(q[0], q[1], s * q[2]), ctr = at((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + Math.max(pts[1][1], pts[2][1])) / 2, 0);
        for (let i = 0; i < n - 1; i++) K.face(ctr, M(pts[i], -1), M(pts[i], 1), M(pts[i + 1], 1), M(pts[i + 1], -1), cols[i] === undefined ? c : cols[i]);
        for (const s of [-1, 1]) for (let i = 1; i < n - 1; i += 2) K.face(ctr, M(pts[0], s), M(pts[i], s), M(pts[i + 1], s), M(pts[Math.min(i + 2, n - 1)], s), side);
      };
      /* 옆 창: 아래 u0~u1, 위 u2~u3 / 높이 h0~h1 / 그 높이의 너비 절반 w0, w1 */
      const pane = (u0, u1, u2, u3, h0, h1, w0, w1, col) => { const ctr = at((u0 + u1) / 2, (h0 + h1) / 2, 0); for (const s of [-1, 1]) K.face(ctr, at(u0, h0, s * (w0 + 0.012)), at(u1, h0, s * (w0 + 0.012)), at(u3, h1, s * (w1 + 0.012)), at(u2, h1, s * (w1 + 0.012)), col); };
      const lamps = (u, h, v, w, t, col) => { const e = u > 0 ? 0.012 : -0.012, ctr = at(0, h, 0); for (const s of [-1, 1]) K.face(ctr, at(u + e, h, s * v), at(u + e, h, s * (v + w)), at(u + e, h + t, s * (v + w)), at(u + e, h + t, s * v), col); };
      tx(T.plaster, () => {
        if (kind === 0) {
          prism([[-2.1, 0.34, 0.82], [-2.15, 0.6, 0.87], [-2.04, 0.97, 0.84], [0.96, 0.94, 0.84], [2.0, 0.79, 0.8], [2.15, 0.6, 0.86], [2.1, 0.34, 0.82]], [BL, c, c, shade(c, 0.94), c, BL], c);
          prism([[-1.56, 0.95, 0.82], [-1.0, 1.43, 0.66], [0.22, 1.46, 0.66], [1.0, 0.92, 0.8]], [GL, shade(c, 1.06), GL], c);
          pane(-1.32, -0.32, -0.95, -0.32, 1.0, 1.37, 0.804, 0.68, GL); pane(-0.22, 0.76, -0.22, 0.26, 1.0, 1.37, 0.804, 0.68, GL); pane(-0.29, -0.26, -0.29, -0.26, 0.45, 0.97, 0.866, 0.85, BL);
          lamps(2.06, 0.62, 0.44, 0.34, 0.13, 0xcfcfc2); lamps(-2.13, 0.68, 0.46, 0.32, 0.15, 0x7c2f24); sol(0, lo, 0.95, 4.3, 1.72); sol(-0.3, 0.95, 1.46, 2.0, 1.5);
        } else if (kind === 1) {
          prism([[-2.3, 0.34, 0.86], [-2.35, 0.62, 0.9], [-2.32, 1.1, 0.9], [1.7, 1.1, 0.9], [2.28, 0.94, 0.86], [2.35, 0.6, 0.9], [2.3, 0.34, 0.86]], [BL, c, c, c, c, BL], c);
          prism([[-2.32, 1.08, 0.89], [-2.18, 1.92, 0.78], [0.84, 1.97, 0.78], [1.74, 1.08, 0.88]], [GL, shade(c, 1.06), GL], c);
          pane(-2.08, -1.12, -2.0, -1.12, 1.16, 1.78, 0.88, 0.8, GL); pane(-1.02, -0.1, -1.02, -0.1, 1.16, 1.78, 0.88, 0.8, GL); pane(0.0, 1.42, 0.0, 0.86, 1.16, 1.78, 0.88, 0.8, GL); pane(-0.07, -0.04, -0.07, -0.04, 0.45, 1.12, 0.895, 0.893, BL);
          lamps(2.3, 0.66, 0.5, 0.3, 0.17, 0xcfcfc2); lamps(-2.34, 0.8, 0.62, 0.2, 0.34, 0x7c2f24); sol(0, lo, 1.1, 4.7, 1.8); sol(-0.4, 1.1, 1.97, 3.6, 1.62);
        } else if (kind === 3) {
          prism([[-4.76, 0.36, 1.14], [-4.8, 2.72, 1.2], [-4.55, 3.0, 1.08], [4.5, 3.0, 1.08], [4.74, 2.66, 1.2], [4.8, 1.22, 1.2], [4.78, 0.36, 1.14]], [c, c, shade(c, 1.08), c, GL, c], c);
          for (let i = 0; i < 5; i++) pane(-4.4 + i * 1.62, -2.94 + i * 1.62, -4.4 + i * 1.62, -2.94 + i * 1.62, 1.5, 2.45, 1.168, 1.193, GL); pane(3.78, 4.52, 3.78, 4.52, 0.55, 2.45, 1.145, 1.193, GL); pane(-4.74, 4.74, -4.74, 4.74, 1.02, 1.2, 1.157, 1.162, 0x55707a);
          lamps(4.79, 0.72, 0.62, 0.36, 0.2, 0xcfcfc2); lamps(-4.78, 0.9, 0.7, 0.3, 0.26, 0x7c2f24); lamps(4.62, 2.72, 0, 0.7, 0.2, 0x22262a); sol(0, lo, 3.0, 9.6, 2.38);
        } else {                                             // 운전칸은 같고 짐칸만 다르다
          const f = L / 2, h = kind === 4 ? 0.3 : 0;
          prism([[f - 1.72, 0.48, W / 2 - 0.04], [f - 1.74, 2.36 + h, W / 2 - 0.06], [f - 1.5, 2.5 + h, W / 2 - 0.16], [f - 0.62, 2.48 + h, W / 2 - 0.14], [f - 0.12, 1.42 + h * 0.6, W / 2 - 0.02], [f, 1.2, W / 2 - 0.02], [f, 0.48, W / 2 - 0.04]], [c, c, shade(c, 1.06), GL, c, shade(c, 0.8)], c);
          pane(f - 1.46, f - 0.28, f - 1.46, f - 0.66, 1.46, 2.16 + h, W / 2 - 0.05, W / 2 - 0.1, GL); pane(f - 1.52, f - 1.49, f - 1.52, f - 1.49, 0.55, 2.2, W / 2 - 0.04, W / 2 - 0.055, BL); lamps(f, 0.74, 0.5, 0.36, 0.18, 0xcfcfc2); bx(f + 0.03, 0.5, 0, 0.12, 0.24, W, BL, false); sol(f - 0.86, 0.36, 2.45 + h, 1.72, W);
          if (kind === 2) {
            bx(-0.88, 0.8, 0, L - 1.86, 0.24, W, BL); for (const v of [-1, 1]) bx(-0.88, 1.16, v * (W / 2 - 0.04), L - 1.86, 0.5, 0.07, 0x7a8286); bx(-L / 2 + 0.05, 1.16, 0, 0.07, 0.5, W, 0x7a8286); K.fine(() => { for (let i = 0; i < 4; i++) pane(-2.9 + i * 1.22, -2.84 + i * 1.22, -2.9 + i * 1.22, -2.84 + i * 1.22, 0.92, 1.4, W / 2, W / 2, 0x4a5256); });
          } else { bx(-1.0, 1.0, 0, 8.4, 0.22, 0.9, BL); bx(-1.0, 1.1, 0, 8.3, 0.1, W - 0.1, 0x5a3f34); for (const v of [-1, 1]) bx(-0.4, 0.8, v * 0.85, 1.4, 0.5, 0.4, 0x5d6669, false); for (const u of [-4.3, -3.2, 1.7]) { bx(u, 0.5, 0, 0.16, 0.16, W - 0.3, BL, false); bx(u, 0.78, 0, 0.3, 0.5, 0.8, BL, false); } }
        }
      });
      tx(T.plaster, () => {
        const r = kind > 1 ? 0.46 : 0.33, e = W / 2 + 0.015, U = kind === 2 ? [-L * 0.27, L * 0.35] : kind === 4 ? [-4.3, -3.2, 1.7, 4.2] : [-L * 0.31, L * 0.3];
        for (const u of U) for (const s of [-1, 1]) { K.tube(at(u, r, s * (e - 0.24)), at(u, r, s * e), r, r, 8, RUBBER, 1); K.fine(() => { const q = r * 0.42, o = at(u, r, 0), v = s * (e + 0.012); K.face(o, at(u - q, r - q, v), at(u + q, r - q, v), at(u + q, r + q, v), at(u - q, r + q, v), 0x7d8284); }); }
      });
      if (y === undefined) K.foot(x - (ax ? L : W) / 2, x + (ax ? L : W) / 2, z - (ax ? W : L) / 2, z + (ax ? W : L) / 2);
    };
    /* 천막: 기둥 넷과 박공 천. wall이면 세 면을 천으로 막는다 */
    K.tent = function (x, z, w, d, ax, c, wall) {
      const g = K.fl(x, z), h = 2.1, r = 0.75, P2 = (u, y, v) => (ax ? [x + u, g + y, z + v] : [x + v, g + y, z + u]), hu = (ax ? w : d) / 2, hv = (ax ? d : w) / 2;
      tx(T.plaster, () => {
        K.quad(P2(-hu, h, hv + 0.15), P2(hu, h, hv + 0.15), P2(hu, h + r, 0), P2(-hu, h + r, 0), c, true); K.quad(P2(hu, h, -hv - 0.15), P2(-hu, h, -hv - 0.15), P2(-hu, h + r, 0), P2(hu, h + r, 0), shade(c, 0.93), true);
        for (const e of [-1, 1]) K.quad(P2(e * hu, h, -hv), P2(e * hu, h, hv), P2(e * hu, h + r, 0), P2(e * hu, h + r, 0), shade(c, 0.9), true);
        if (wall) { const s = wall; K.quad(P2(-hu, 0.05, s * hv), P2(hu, 0.05, s * hv), P2(hu, h, s * hv), P2(-hu, h, s * hv), shade(c, 0.86), true); K.quad(P2(-hu, 0.05, -hv), P2(-hu, 0.05, hv), P2(-hu, h, hv), P2(-hu, h, -hv), shade(c, 0.9), true); }
      });
      tx(T.plaster, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = P2(a * hu, 0, b * hv); B(p[0], g + h / 2, p[2], 0.07, h, 0.07, 0xaeb2ae, false); K.solid(p[0] - 0.05, p[0] + 0.05, g, g + h, p[2] - 0.05, p[2] + 0.05); } });
    };
    return K;
  };
})();
