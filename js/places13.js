/* 잿빛 고리 · places13 — 다섯 곳(1/5): 이 묶음이 같이 쓰는 연장(G.kit13).
   places13a.js 벽돌 공장, places13b.js 지열 발전소, places13c.js 솥골 온천·돌무지 당터, places13d.js 폐차장이 뒤따른다.
   연장의 좌표는 모두 장소 한가운데(P.x, P.y, P.z)에서 잰 값이고, 상자의 y는 밑면이다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX, FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';

  /* ── 글씨 ── 다섯 곳의 간판과 벽글씨를 그림 한 장에 모아 그리고 메시도 하나로 합친다(그리기 한 번) */
  const signs = [];
  function buildSigns() {
    if (!signs.length) return;
    const W = 2048, H = 1024, k = G.isQuest ? 0.5 : 1, cv = document.createElement('canvas'), g = cv.getContext('2d'), r = G.mulberry(1313), pos = [], uv = [], nor = [];
    cv.width = W * k; cv.height = H * k; g.scale(k, k);
    const cells = new Map(), draw = [], key = (s) => [s.text, s.w, s.h, s.bg, s.fg, s.st].join('~'), css = (c) => '#' + ('000000' + c.toString(16)).slice(-6);
    for (const s of signs) if (!cells.has(key(s))) cells.set(key(s), { s: s, pw: s.w * s.ppm, ph: s.h * s.ppm });
    let x = 3, y = 3, row = 0;
    for (const c of Array.from(cells.values()).sort((a, b) => b.ph - a.ph || b.pw - a.pw)) {
      if (x + c.pw + 4 > W) { x = 3; y += row + 6; row = 0; }
      if (y + c.ph + 4 > H) { c.x = 0; c.y = 0; continue; }
      c.x = x; c.y = y; x += c.pw + 6; row = Math.max(row, c.ph);
      draw.push(() => {
      const s = c.s, w = c.pw, h = c.ph;
      g.save(); g.translate(c.x, c.y);
      if (s.bg !== null) { g.fillStyle = css(s.bg); g.fillRect(-2, -2, w + 4, h + 4); }
      g.beginPath(); g.rect(-1, -1, w + 2, h + 2); g.clip();
      g.strokeStyle = g.fillStyle = css(s.fg);
      if (s.st === 'edge') { g.lineWidth = Math.max(2, h * 0.04); g.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14); }
      if (s.st === 'warn') { const q = h * 0.15; for (const v of [0, h - q]) for (let i = -1; i < w / q; i += 2) { g.beginPath(); g.moveTo(i * q, v + q); g.lineTo((i + 1) * q, v); g.lineTo((i + 2) * q, v); g.lineTo((i + 1) * q, v + q); g.fill(); } }
      const L = s.st === 'tall' ? Array.from(s.text) : s.text.split('|'), n = L.length, inner = s.st === 'warn' ? h * 0.66 : h, top = (h - inner) / 2;
      let px = s.st === 'tall' ? Math.min(w * 0.94, (h / n) * 0.98) : (inner / (n > 1 ? n + 0.25 : n)) * 0.74;
      const font = (v) => { g.font = '900 ' + v.toFixed(1) + 'px ' + FONT; };
      g.textAlign = 'center'; g.textBaseline = 'middle'; font(px);
      const wide = Math.max.apply(null, L.map((q) => g.measureText(q).width));
      if (wide > w * 0.9) { px *= (w * 0.9) / wide; font(px); }
      L.forEach((q, i) => { const one = n > 1 && i > 0 && s.st !== 'tall' && s.st !== 'same'; font(one ? px * 0.72 : px); g.fillText(q, w / 2, top + (inner * (i + 0.53)) / n); });
      if (s.bg !== null) for (let i = 0; i < w * h * 0.0013; i++) { g.fillStyle = r() < 0.55 ? 'rgba(72,50,34,0.32)' : 'rgba(206,202,192,0.25)'; g.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 3); }      // 녹과 재
      else { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < w * h * 0.004; i++) { g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 2); } }                                    // 벽에 칠한 글씨는 군데군데 벗겨졌다
      g.restore(); });
    }
    const R = { n: [-1, 0], s: [1, 0], e: [0, -1], w: [0, 1] }, N = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
    for (const s of signs) {
      const c = cells.get(key(s)), q = R[s.side], m = N[s.side], a = s.w / 2;
      const V = (u, v) => { const o = 0.03 - s.lean * v; pos.push(s.x + q[0] * a * u + m[0] * o, s.y + s.h * v, s.z + q[1] * a * u + m[1] * o); nor.push(m[0], 0, m[1]); uv.push((c.x + (c.pw * (u + 1)) / 2) / W, 1 - (c.y + c.ph * (1 - v)) / H); };
      V(-1, 0); V(1, 0); V(1, 1); V(-1, 0); V(1, 1); V(-1, 1);
    }
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = G.isQuest ? 2 : 8;
    G.late(function* () { for (const f of draw) { f(); yield; } t.needsUpdate = true; });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, G.cloudify(new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.45, color: 0xd2d2d2 })));
    m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; G.scene.add(m);
  }
  G.on('init', buildSigns);

  /* ── 장소 하나의 연장 ── */
  G.kit13 = function (P) {
    const X = P.x, Y = P.y, Z = P.z, K = { P: P }, r = G.mulberry((Math.round(X) * 6151) ^ (Math.round(Z) * 86243));
    const MET = T.plaster, BRK = T.brick === undefined ? T.concrete : T.brick, RIBZ = T.ribZ === undefined ? T.ribbed : T.ribZ;
    K.r = r; K.BRK = BRK; K.MET = MET;                         // MET 칠한 쇠: 강판 무늬(T.steel)는 골이 깊어 큰 판에만 쓴다
    K.pick = (L) => L[(r() * L.length) | 0];
    K.shade = (c, k) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); };
    K.use = (t, fn) => { const p = G.tex(t); fn(); G.tex(p); };
    K.g = (x, z) => G.heightAt(X + x, Z + z) - Y;
    K.box = (x, y, z, sx, sy, sz, c, s) => G.box(X + x, Y + y + sy / 2, Z + z, sx, sy, sz, c, s);
    K.gb = (x, y, z, sx, sy, sz, c, s) => K.box(x, K.g(x, z) + y, z, sx, sy, sz, c, s);      // 땅에서 잰 높이
    K.span = (x0, x1, y0, y1, z0, z1, c, s) => G.box(X + (x0 + x1) / 2, Y + (y0 + y1) / 2, Z + (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, s);
    /* 보기만 하는 잔부품: 퀘스트에서는 빼되 섬을 짓는 난수의 차례는 똑같이 맞춘다 */
    K.deco = (x, y, z, sx, sy, sz, c) => { if (G.isQuest) G.mapRand(); else K.box(x, y, z, sx, sy, sz, c, false); };
    K.cyl = (x, y, z, r0, r1, h, n, c, rot) => G.cyl(X + x, Y + y, Z + z, r0, r1, h, n, c, rot);
    K.sol = (x0, x1, y0, y1, z0, z1) => G.solid(X + x0, X + x1, Y + y0, Y + y1, Z + z0, Z + z1);
    /* 둥근 것의 몸통: 축에 나란한 상자 셋을 겹쳐 원에 맞춘다 */
    K.round = (x, z, rr, y0, y1) => { if (rr < 0.45) { K.sol(x - rr * 0.88, x + rr * 0.88, y0, y1, z - rr * 0.88, z + rr * 0.88); return; } for (const q of [[0.97, 0.4], [0.74, 0.74], [0.4, 0.97]]) K.sol(x - rr * q[0], x + rr * q[0], y0, y1, z - rr * q[1], z + rr * q[1]); };
    K.quad = (a, b, c, d, col, two) => G.quad([X + a[0], Y + a[1], Z + a[2]], [X + b[0], Y + b[1], Z + b[2]], [X + c[0], Y + c[1], Z + c[2]], [X + d[0], Y + d[1], Z + d[2]], col, two);
    /* (nx, ny, nz) 쪽을 바라보게 순서를 맞춰 붙이는 네모 면 */
    K.face = (a, b, c, d, nx, ny, nz, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], s = (u[1] * v[2] - u[2] * v[1]) * nx + (u[2] * v[0] - u[0] * v[2]) * ny + (u[0] * v[1] - u[1] * v[0]) * nz; if (s >= 0) K.quad(a, b, c, d, col); else K.quad(d, c, b, a, col); };
    K.ceil = (x, y, z, sx, sz, c) => G.ceil(X + x, Y + y, Z + z, sx, sz, c);
    K.slab = (x0, x1, y0, y1, z0, z1, c, under) => { K.span(x0, x1, y0, y1, z0, z1, c); K.ceil((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, z1 - z0, under || 0x5d5a54); };      // 밑에서도 보이는 판
    K.deck = (x0, x1, z0, z1, y) => G.decks.push({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1, y: Y + y });
    K.foot = (x0, x1, z0, z1) => G.footprints.push({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1 });
    K.loot = (x, z, y, t) => { const s = { x: X + x, z: Z + z }; if (y !== undefined && y !== null) s.y = Y + y; if (t) s.t = t; G.lootSpots.push(s); };
    K.plant = (k, x, z, s) => G.plant(k, X + x, Z + z, s);
    K.car = (x, z, a) => G.carSpots.push({ x: X + x, z: Z + z, a: a });
    K.stone = (x, z, len, ax, c, h) => G.stone(X + x, Z + z, len, ax, c, h);
    K.steps = (x, z, dir, y0, y1, w, c) => { const e = G.steps(X + x, Z + z, dir, Y + y0, Y + y1, w, c); return { x: e.x - X, z: e.z - Z }; };
    K.plat = (x, z, w, d, y, c, tex) => G.plat(X + x, Z + z, w, d, Y + y, c, tex);
    K.crate = (x, z, s, l) => G.crate(X + x, Z + z, s, l);
    /* 건물: 자리와 바닥 높이만 장소 기준으로 바꾼다. 돌려주는 값에는 장소 기준의 자리를 새로 적는다 */
    K.bld = (o) => {
      const q = Object.assign({}, o, { x: X + o.x, z: Z + o.z }); if (o.y !== undefined) q.y = Y + o.y;
      const B = G.bld(q);
      return { x0: B.x0 - X, x1: B.x1 - X, z0: B.z0 - Z, z1: B.z1 - Z, x: o.x, z: o.z, y: B.y - Y, top: B.top - Y, h: B.h, fy: (f) => B.floorY(f) - Y, B: B, id: G.blds.length - 1 };
    };
    /* 두께 있는 벽: ax면 x축을 따라 선다. f 벽의 가운데 줄, a~b 범위, open [{c 가운데, w, y0, y1}] */
    K.wall = (ax, f, a, b, y, h, th, open, c) => {
      const put = (p, q, lo, hi) => { if (q - p > 0.03 && hi - lo > 0.03) { if (ax) K.span(p, q, y + lo, y + hi, f - th / 2, f + th / 2, c); else K.span(f - th / 2, f + th / 2, y + lo, y + hi, p, q, c); } };
      let cur = a;
      for (const o of (open || []).slice().sort((p, q) => p.c - q.c)) { const p = o.c - o.w / 2, q = o.c + o.w / 2; put(cur, p, 0, h); put(p, q, 0, o.y0 || 0); put(p, q, o.y1, h); cur = q; }
      put(cur, b, 0, h);
    };
    /* 뚫린 자리의 위쪽 귀퉁이를 메워 아치로 보이게 한다. c 가운데, w 너비, y 아치 꼭대기, k 아치 높이 */
    K.arch = (ax, f, c, w, y, k, th, col) => {
      const p = (u, v, o) => (ax ? [u, v, f + o] : [f + o, v, u]), t = th / 2 - 0.004;
      for (const s of [-1, 1]) {
        const A = [c + (s * w) / 2, y - k], B = [c + s * w * 0.36, y - k * 0.36], C = [c + s * w * 0.13, y], D = [c + (s * w) / 2, y];
        for (const o of [-1, 1]) K.face(p(D[0], D[1], o * t), p(A[0], A[1], o * t), p(B[0], B[1], o * t), p(C[0], C[1], o * t), ax ? 0 : o, 0, ax ? o : 0, col);
        for (const q of [[A, B], [B, C]]) K.face(p(q[0][0], q[0][1], -t), p(q[0][0], q[0][1], t), p(q[1][0], q[1][1], t), p(q[1][0], q[1][1], -t), ax ? -s : 0, -0.6, ax ? 0 : -s, K.shade(col, 0.7));
      }
    };
    /* 두 점을 잇는 각재(부딪히지 않는다) */
    K.beam = (a, b, t, c, t2) => {
      let wx = b[0] - a[0], wy = b[1] - a[1], wz = b[2] - a[2]; const l = Math.hypot(wx, wy, wz); wx /= l; wy /= l; wz /= l;
      let ux = -wz, uz = wx, m = Math.hypot(ux, uz); if (m < 1e-4) { ux = 1; uz = 0; m = 1; } ux /= m; uz /= m;
      const vx = wy * uz, vy = wz * ux - wx * uz, vz = -wy * ux, p = t / 2, q = (t2 || t) / 2, C = [[p, q], [-p, q], [-p, -q], [p, -q]];
      const at = (o, e) => [o[0] + ux * e[0] + vx * e[1], o[1] + vy * e[1], o[2] + uz * e[0] + vz * e[1]];
      for (let i = 0; i < 4; i++) K.quad(at(a, C[i]), at(a, C[(i + 1) % 4]), at(b, C[(i + 1) % 4]), at(b, C[i]), c);
    };
    /* 둥근 관: 꺾이는 점들을 차례로 잇는다(축에 나란하면 상자도 넣는다). n각. 마디마다 이음테 */
    K.tube = (L, rr, n, c, solid, ring, cap) => {
      for (let i = 0; i + 1 < L.length; i++) {
        const a = L[i], b = L[i + 1]; let w = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(w[0], w[1], w[2]); w = w.map((v) => v / l);
        const u = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : (() => { const m = Math.hypot(w[0], w[2]); return [-w[2] / m, 0, w[0] / m]; })(), v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
        const dir = (p, q) => { const t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], h = Math.hypot(t[0], t[1], t[2]); return t.map((e) => e / h); };
        /* 꺾이는 자리: 두 관을 반으로 가르는 면에서 만나게 비스듬히 자른다(바깥 모서리에 틈이 없다) */
        const cut = (m) => { if (!m) return () => 0; const k = w[0] * m[0] + w[1] * m[1] + w[2] * m[2]; return k < 0.3 ? () => 0 : (o) => -(o[0] * m[0] + o[1] * m[1] + o[2] * m[2]) / k; };
        const c0 = cut(i ? dir(L[i - 1], a).map((e, j) => e + w[j]) : null), c1 = cut(i + 2 < L.length ? dir(b, L[i + 2]).map((e, j) => e + w[j]) : null);
        const seg = (s0, s1, R, col, joint) => { for (let k = 0; k < n; k++) { const A = (k / n) * 6.28318 + 0.4, B = ((k + 1) / n) * 6.28318 + 0.4, d = (t) => u.map((q, j) => q * Math.cos(t) * R + v[j] * Math.sin(t) * R), p = (o, s) => [a[0] + w[0] * s + o[0], a[1] + w[1] * s + o[1], a[2] + w[2] * s + o[2]], A0 = d(A), B0 = d(B); K.quad(p(A0, s0 + (joint ? c0(A0) : 0)), p(B0, s0 + (joint ? c0(B0) : 0)), p(B0, s1 + (joint ? c1(B0) : 0)), p(A0, s1 + (joint ? c1(A0) : 0)), col); } };
        seg(i ? -rr * 0.08 : 0, l + (i + 2 < L.length ? rr * 0.08 : 0), rr, c, true);
        if (cap !== undefined) for (const e of [0, 1]) if (e ? i + 2 === L.length : !i) {      // 막힌 끝(또는 속이 어두운 끝)
          const o = e ? b : a, k = (j) => { const t = (j / n) * 6.28318 + 0.4; return o.map((q, m) => q + (u[m] * Math.cos(t) + v[m] * Math.sin(t)) * rr); }, s = e ? 1 : -1;
          for (let j = 1; j + 1 < n; j += 2) K.face(k(0), k(j), k(j + 1), k(Math.min(n, j + 2)), w[0] * s, w[1] * s, w[2] * s, cap);
        }
        if (ring) for (let s = ring * 0.5; s < l; s += ring) if (!G.isQuest) seg(s - 0.06, s + 0.06, rr * 1.13, K.shade(c, 0.62));
        if (solid !== false && w.filter((q) => Math.abs(q) > 0.02).length === 1) { const m = rr * 0.9; K.sol(Math.min(a[0], b[0]) - m, Math.max(a[0], b[0]) + m, Math.min(a[1], b[1]) - m, Math.max(a[1], b[1]) + m, Math.min(a[2], b[2]) - m, Math.max(a[2], b[2]) + m); }
      }
    };
    /* 박공지붕만(헛간·지붕 달린 단): ax면 용마루가 x축을 따른다. y 처마 높이, rh 솟은 높이. 밟는 상자도 놓는다 */
    K.gable = (x0, x1, z0, z1, y, rh, ax, c, tex, under, thin) => {
      const p = (u, v, h) => (ax ? [u, h, v] : [v, h, u]), U0 = ax ? x0 : z0, U1 = ax ? x1 : z1, V0 = ax ? z0 : x0, V1 = ax ? z1 : x1, vm = (V0 + V1) / 2, k = 0.12;
      const prev = G.tex(tex === undefined ? (ax ? T.ribbed : RIBZ) : tex);
      for (const s of [-1, 1]) {
        const v = s < 0 ? V0 : V1, n = ax ? [0, 1, s * 0.4] : [s * 0.4, 1, 0];
        K.face(p(U0, v, y + k), p(U1, v, y + k), p(U1, vm, y + rh + k), p(U0, vm, y + rh + k), n[0], 1, n[2], c); K.face(p(U0, v, y), p(U1, v, y), p(U1, vm, y + rh), p(U0, vm, y + rh), -n[0], -1, -n[2], under || K.shade(c, 0.6));
        G.tex(MET); K.face(p(U0, v, y), p(U1, v, y), p(U1, v, y + k), p(U0, v, y + k), ax ? 0 : s, 0, ax ? s : 0, K.shade(c, 0.7));
        for (const e of [-1, 1]) { const u = e < 0 ? U0 : U1; K.face(p(u, v, y), p(u, v, y + k), p(u, vm, y + rh + k), p(u, vm, y + rh), ax ? e : 0, 0, ax ? 0 : e, K.shade(c, 0.7)); }
        G.tex(tex === undefined ? (ax ? T.ribbed : RIBZ) : tex);
      }
      G.tex(prev);
      const m = thin ? 1 : Math.max(2, Math.ceil(rh / 0.45));
      for (let i = 0; i < m; i++) { const a = V0 + ((vm - V0) * i) / m, b = V1 - ((V1 - vm) * i) / m, lo = p(U0, a, 0), hi = p(U1, b, 0); K.sol(lo[0], hi[0], y + (rh * Math.max(0, i - 0.3)) / m, y + (rh * (i + 0.6)) / m + k, lo[2], hi[2]); }
    };
    /* 바깥 층계(밑이 빈 쇠·나무 층계): 판(deck)이 아니라 상자라서 봇은 밑으로 다닌다. bot이 {b 건물, f 층, to 다 오른 뒤 건물 안쪽 자리}면 봇도 오르내리는 층계로 알린다 */
    K.stair = (x, z, dir, y0, y1, w, c, o) => {
      o = o || {};
      const n = Math.max(1, Math.ceil((y1 - y0) / 0.25)), rise = (y1 - y0) / n, run = o.run || 0.3, dx = dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dz = dir === 's' ? 1 : dir === 'n' ? -1 : 0, len = n * run;
      for (let i = 0; i < n; i++) { const e = run * (i + 0.5), t = y0 + rise * (i + 1), lo = o.full ? y0 - 0.3 : t - 0.1; K.box(x + dx * e, lo, z + dz * e, dx ? run : w, t - lo, dx ? w : run, i % 2 ? c : K.shade(c, 0.9)); }
      const p = G.tex(MET), sx = dz ? 1 : 0, sz = dx ? 1 : 0;
      if (!o.full) for (const s of [-1, 1]) K.beam([x + sx * s * (w / 2 + 0.03), y0 - 0.1, z + sz * s * (w / 2 + 0.03)], [x + dx * len + sx * s * (w / 2 + 0.03), y1 - 0.1, z + dz * len + sz * s * (w / 2 + 0.03)], 0.06, K.shade(c, 0.6), 0.26);
      if (o.rail !== false) for (const s of o.rail ? [o.rail] : [-1, 1]) {
        const a = [x + sx * s * (w / 2), y0 + 0.95, z + sz * s * (w / 2)], b = [x + dx * len + sx * s * (w / 2), y1 + 0.95, z + dz * len + sz * s * (w / 2)], q = o.railC || 0x6d7478;
        K.beam(a, b, 0.06, q); const m = Math.max(1, Math.round(len / 1.5)); for (let i = 0; i <= m; i++) { const t = i / m; K.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.95, a[2] + (b[2] - a[2]) * t, 0.05, 0.95, 0.05, q, false); }
      }
      G.tex(p);
      if (o.bot) { const e = o.bot.to || [x + dx * (len + 0.45), z + dz * (len + 0.45)]; G.stairs.push({ x0: X + x - dx * 0.45, z0: Z + z - dz * 0.45, y0: Y + y0, x1: X + e[0], z1: Z + e[1], y1: Y + y1, b: o.bot.b, f: o.bot.f }); }
      return { x: x + dx * len, z: z + dz * len };
    };
    /* 난간: 몸은 막고 총알은 위로 넘어간다. solid 상자 하나 */
    K.rail = (x0, z0, x1, z1, y, c, h, step) => {
      const l = Math.abs(x1 - x0) + Math.abs(z1 - z0), n = Math.max(1, Math.round(l / (step || 2.8))), p = G.tex(MET); h = h || 1; c = c || 0x6d7478;
      for (let i = 0; i <= n; i++) K.box(x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n, 0.06, h, 0.06, c, false);
      for (const q of [h * 0.5, h - 0.06]) K.box((x0 + x1) / 2, y + q, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.06, 0.06, Math.abs(z1 - z0) + 0.06, c, false);
      K.sol(Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05, y, y + h, Math.min(z0, z1) - 0.05, Math.max(z0, z1) + 0.05); G.tex(p);
    };
    /* 판 울타리: 땅을 따라 토막토막. skip에 든 토막은 떨어져 나간 틈 */
    K.fence = (x0, z0, x1, z1, h, c, skip, tex) => {
      const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)), n = Math.max(1, Math.round(l / 2.6)), s = l / n, p = G.tex(MET);
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; G.tex(MET); K.gb(x, -0.2, z, 0.1, h + 0.35, 0.1, 0x55595a, false);
        if (i === n || (skip && skip.indexOf(i) >= 0)) continue;
        const mx = x + (x1 - x0) / n / 2, mz = z + (z1 - z0) / n / 2, g = Math.min(K.g(x, z), K.g(x + (x1 - x0) / n, z + (z1 - z0) / n)), hh = h * (0.93 + r() * 0.12);
        G.tex(tex === undefined ? T.ribbed : tex); K.box(mx, g - 0.25, mz, ax ? s - 0.06 : 0.08, hh + 0.25, ax ? 0.08 : s - 0.06, Array.isArray(c) ? K.pick(c) : c);
      }
      G.tex(p);
    };
    K.barrel = (x, z, c, y) => { const p = G.tex(MET), g = y === undefined ? K.g(x, z) : y; K.cyl(x, g, z, 0.3, 0.3, 0.88, 8, c); K.cyl(x, g + 0.42, z, 0.325, 0.325, 0.05, 8, K.shade(c, 0.6)); K.sol(x - 0.27, x + 0.27, g, g + 0.88, z - 0.27, z + 0.27); G.tex(p); };
    /* 글씨판의 밑변 한가운데 (x, y, z), side 쪽을 본다. bg가 null이면 벽에 칠한 글씨. o.board 뒤에 대는 판의 색, o.st 'edge' 테두리 'warn' 빗금 'tall' 한 글자씩 아래로 'same' 줄마다 같은 크기, o.lean 위로 갈수록 뒤로 물러나는 길이 */
    K.sign = (text, x, y, z, side, w, h, bg, fg, o) => {
      o = o || {};
      const d = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[side], th = 0.08, e = o.board ? th : 0;
      if (o.board) { const p = G.tex(MET); K.box(x + (d[0] * th) / 2, y - 0.05, z + (d[1] * th) / 2, d[0] ? th : w + 0.1, h + 0.1, d[0] ? w + 0.1 : th, o.board === true ? 0x4a4f52 : o.board, false); G.tex(p); }
      signs.push({ text: text, x: X + x + d[0] * e, y: Y + y, z: Z + z + d[1] * e, side: side, w: w, h: h, bg: bg, fg: fg, st: o.st, lean: o.lean || 0, ppm: o.ppm || (h > 3 ? 40 : h > 1.2 ? 72 : 110) });
    };
    /* 기둥 위 간판(양면) */
    K.post = (text, x, z, side, w, h, y, bg, fg, o) => {
      const ns = side === 'n' || side === 's', back = { n: 's', s: 'n', e: 'w', w: 'e' }[side], g = K.g(x, z), p = G.tex(MET);
      for (const s of w > 1.6 ? [-1, 1] : [0]) { K.box(x + (ns ? (s * w) / 2.6 : 0), g - 0.3, z + (ns ? 0 : (s * w) / 2.6), 0.12, y + h + 0.4, 0.12, 0x4a4f52, false); K.sol(x + (ns ? (s * w) / 2.6 : 0) - 0.07, x + (ns ? (s * w) / 2.6 : 0) + 0.07, g, g + y, z + (ns ? 0 : (s * w) / 2.6) - 0.07, z + (ns ? 0 : (s * w) / 2.6) + 0.07); }
      K.box(x, g + y - 0.05, z, ns ? w + 0.12 : 0.16, h + 0.1, ns ? 0.16 : w + 0.12, 0x4a4f52); G.tex(p);
      const q = 0.08; K.sign(text, x + (side === 'e' ? q : side === 'w' ? -q : 0), g + y, z + (side === 's' ? q : side === 'n' ? -q : 0), side, w, h, bg, fg, o);
      K.sign(text, x - (side === 'e' ? q : side === 'w' ? -q : 0), g + y, z - (side === 's' ? q : side === 'n' ? -q : 0), back, w, h, bg, fg, o);
    };
    /* 둥근 바퀴(차 바퀴·궤도차 바퀴): ax면 차가 x축을 따른다 */
    K.wheel = (x, y, z, ax, rr, w, c, hub) => {
      const p = G.tex(T.rock), n = 8, at = (a, o, k) => (ax ? [x + Math.cos(a) * rr * k, y + Math.sin(a) * rr * k, z + o] : [x + o, y + Math.sin(a) * rr * k, z + Math.cos(a) * rr * k]), A = (i) => (i + 0.5) * 0.7854;
      for (let i = 0; i < n; i++) K.face(at(A(i), -w / 2, 1), at(A(i), w / 2, 1), at(A(i + 1), w / 2, 1), at(A(i + 1), -w / 2, 1), ax ? Math.cos(A(i) + 0.39) : 0, Math.sin(A(i) + 0.39), ax ? 0 : Math.cos(A(i) + 0.39), c);
      for (const s of [-1, 1]) { for (const q of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) K.face(at(A(q[0]), (s * w) / 2, 1), at(A(q[1]), (s * w) / 2, 1), at(A(q[2]), (s * w) / 2, 1), at(A(q[3]), (s * w) / 2, 1), ax ? 0 : s, 0, ax ? s : 0, K.shade(c, 0.85)); if (hub) K.face(at(0, s * (w / 2 + 0.01), 0.55), at(1.571, s * (w / 2 + 0.01), 0.55), at(3.1416, s * (w / 2 + 0.01), 0.55), at(4.712, s * (w / 2 + 0.01), 0.55), ax ? 0 : s, 0, ax ? s : 0, hub); }
      G.tex(p);
    };
    /* 벽돌 더미: 받침 나무와 쌓은 벽돌, 헐린 윗단 */
    K.bricks = (x, z, w, h, d, c, y, bare) => {
      const g = y === undefined ? K.g(x, z) : y; c = K.shade(c === undefined ? 0x9a5240 : c, 0.9 + r() * 0.2);
      if (!bare) { const p = G.tex(T.wood); K.box(x, g - 0.05, z, w + 0.08, 0.17, d + 0.08, 0x7d6448, false); G.tex(p); }
      const p = G.tex(BRK), t = bare ? 0 : 0.12; K.box(x, g + t, z, w, h, d, c);
      const a = r(); if (a < 0.7) { const ww = w * (0.3 + r() * 0.35), s = r() < 0.5 ? -1 : 1; K.box(x + (s * (w - ww)) / 2, g + t + h, z, ww, 0.14 + (a < 0.3 ? 0.14 : 0), d * (0.6 + r() * 0.4), K.shade(c, 0.94), false); }
      G.tex(p);
    };
    /* 포장 바닥: 다진 평지 위에 얇게 깐 판. 귀퉁이가 떨어져 나간 듯 조금씩 어긋난 토막을 겹친다 */
    K.pave = (x0, x1, z0, z1, c, tex) => {
      const p = G.tex(tex === undefined ? T.concrete : tex), n = Math.max(1, Math.round((x1 - x0) / 7)), w = (x1 - x0) / n;
      for (let i = 0; i < n; i++) K.span(x0 + w * i, x0 + w * (i + 1), -0.35, 0.045 + (i % 2) * 0.008, z0 - r() * 0.7, z1 + r() * 0.7, K.shade(c || 0x9a978c, 0.94 + r() * 0.1), false);
      G.tex(p);
    };
    /* 재 무더기: 바람 없는 구석과 지붕에 쌓인 화산재(납작한 원뿔) */
    K.ash = (x, z, rr, h, y, c) => { const a = r() * 3; if (G.isQuest && rr < 1) return; const p = G.tex(T.dirt), g = y === undefined ? K.g(x, z) - 0.06 : y; K.cyl(x, g, z, rr, rr * 0.45, h, 7, c || 0x6f6c66, a); G.tex(p); };
    return K;
  };
})();
