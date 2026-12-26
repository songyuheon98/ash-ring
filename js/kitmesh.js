/* 잿빛 고리 · kitmesh — 건물·살림의 그림을 모아 담는 그릇과 새 재질 무늬.
   G.box는 안 보이는 면까지 다섯 면을 그리고 색도 한 가지뿐이다. 여기서는 보이는 면만, 꼭짓점마다 다른 밝기로 모았다가
   무늬·갈래별로 한 번에 넘긴다(같은 삼각형 수로 훨씬 많은 것을 그릴 수 있다). 부딪히는 상자는 G.solid로 따로 놓는다.
   G.kit.mesh() 그릇 / G.kit.pose(M, x, y, z, th) 어느 쪽을 보고 놓인 물건의 자리 / G.roomLit 집 안의 밝기 */
(function () {
  'use strict';
  const G = window.G, K = (G.kit = {});

  /* ── 새 무늬 ── 무늬판(G._tex.draw)의 뒤에 덧붙인다: 앞의 열 장과 그 번호는 그대로다. 밝기 평균 0.72 */
  const T0 = G._tex, S = T0.S, rnd = T0.rnd, KK = '34,30,26', WW = '255,252,244';
  const add = (name, fn) => { G.TEX[name] = T0.draw.length; T0.draw.push(fn); };
  add('paper', (g) => {                                      // 벽지: 가는 줄무늬와 작은 꽃무늬, 들뜬 자국
    T0.base(g, 190, 10, [1, 1, 0.985]);
    for (let x = 0; x < S; x += 32) { g.fillStyle = 'rgba(' + KK + ',0.07)'; g.fillRect(x, 0, 10, S); g.fillStyle = 'rgba(' + WW + ',0.1)'; g.fillRect(x + 11, 0, 1.5, S); }
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const x = i * 32 + 21, y = j * 32 + (i % 2) * 16 + 8;
      g.fillStyle = 'rgba(' + KK + ',0.13)';
      for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.785; g.beginPath(); g.ellipse(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6, 3, 1.7, a, 0, 6.2832); g.fill(); }
    }
    T0.blotch(g, 10, 20, 70, KK, 0.07);
  });
  add('tile', (g) => {                                       // 사기 타일: 한 변 25 cm, 이 빠진 것 몇 장
    T0.base(g, 192, 8, [1, 1, 1]);
    const c = S / 8;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const v = rnd(); g.fillStyle = v < 0.5 ? 'rgba(' + KK + ',' + (v * 0.1).toFixed(3) + ')' : 'rgba(' + WW + ',' + ((v - 0.5) * 0.24).toFixed(3) + ')'; g.fillRect(i * c, j * c, c, c);
      g.fillStyle = 'rgba(' + WW + ',0.22)'; g.fillRect(i * c + 3, j * c + 3, c - 6, 1.6);
    }
    g.fillStyle = 'rgba(40,38,36,0.42)';
    for (let i = 0; i < 8; i++) { g.fillRect(i * c, 0, 1.8, S); g.fillRect(0, i * c, S, 1.8); }
    T0.cracks(g, 5, 5, 0.3); T0.blotch(g, 9, 14, 50, KK, 0.1);
  });
  add('check', (g) => {                                      // 바둑판 장판: 한 변 50 cm
    T0.base(g, 186, 12, [1, 1, 1]);
    const c = S / 4;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if ((i + j) % 2) { g.fillStyle = 'rgba(' + KK + ',0.24)'; g.fillRect(i * c, j * c, c, c); } else { g.fillStyle = 'rgba(' + WW + ',0.2)'; g.fillRect(i * c, j * c, c, c); }
    g.fillStyle = 'rgba(30,28,26,0.3)';
    for (let i = 0; i < 4; i++) { g.fillRect(i * c, 0, 1.2, S); g.fillRect(0, i * c, S, 1.2); }
    T0.strokes(g, 60, 30, 1, 0.6, 3, 0.3, 0.12); T0.blotch(g, 14, 14, 50, KK, 0.1);
  });
  const giwa = (g) => {                                      // 기와: 볼록한 수키와 줄(25 cm)과 암키와의 겹친 자리
    const img = g.createImageData(S, S), d = img.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const p = (x % 32) / 32, r = p < 0.44 ? Math.sin((p / 0.44) * Math.PI) : 0, lap = (y % 24) / 24;
      const v = (p < 0.44 ? 150 + r * 72 : 118 + 40 * lap) - (lap < 0.1 ? 34 : 0) + (rnd() - 0.5) * 22, k = (y * S + x) * 4;
      d[k] = d[k + 1] = v; d[k + 2] = v * 1.01; d[k + 3] = 255;
    }
    g.putImageData(img, 0, 0); T0.blotch(g, 26, 8, 30, KK, 0.16); T0.blotch(g, 14, 8, 26, '150,150,120', 0.2);
  };
  const flip = (fn) => (g) => { const c = document.createElement('canvas'); c.width = c.height = S; fn(c.getContext('2d')); g.save(); g.setTransform(0, 1, 1, 0, 0, 0); g.drawImage(c, 0, 0); g.restore(); };      // 가로세로를 바꾼 것(x로 기운 지붕용)
  add('giwa', giwa); add('giwaZ', flip(giwa)); add('ribZ', flip(T0.draw[6]));
  add('brick', (g) => {                                      // 벽돌: 길이 21 cm, 높이 7 cm
    g.fillStyle = 'rgb(150,146,138)'; g.fillRect(0, 0, S, S);
    const bh = S / 28, bw = S / 9;
    for (let j = 0; j < 28; j++) for (let i = 0; i < 9; i++) {
      const v = 158 + rnd() * 62, x = i * bw + (j % 2 ? bw / 2 : 0);
      g.fillStyle = 'rgb(' + (v | 0) + ',' + ((v * 0.97) | 0) + ',' + ((v * 0.95) | 0) + ')';
      for (const o of [0, -S]) g.fillRect(x + o + 1, j * bh + 1, bw - 1.8, bh - 1.8);
    }
    T0.dots(g, 500, 0.5, 1.6, 0.3, 0.3); T0.blotch(g, 20, 14, 50, KK, 0.14); T0.blotch(g, 8, 10, 30, WW, 0.16);
  });
  add('cloth', (g) => {                                      // 천: 고운 씨실·날실과 구김
    const img = g.createImageData(S, S), d = img.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = 186 + ((x >> 1) + (y >> 1)) % 2 * 10 + (rnd() - 0.5) * 16, k = (y * S + x) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; }
    g.putImageData(img, 0, 0); T0.blotch(g, 24, 12, 44, KK, 0.1); T0.blotch(g, 24, 12, 44, WW, 0.1); T0.strokes(g, 40, 40, 3, 0.9, 2.4, 0.5, 0.08);
  });

  /* ── 색 ── */
  const cache = new Map();
  const rgb = (K.rgb = (c) => { if (typeof c !== 'number') return c; let v = cache.get(c); if (!v) cache.set(c, (v = G.hexRGB(c))); return v; });
  K.mix = (a, b, k) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  K.dim = (a, k) => { a = rgb(a); return [a[0] * k, a[1] * k, a[2] * k]; };
  K.seed = (x, z, n) => G.mulberry((Math.round(x * 10) * 73856093) ^ (Math.round(z * 10) * 19349663) ^ ((n || 0) * 83492791));

  /* ── 그릇 ── cls 0 큰 것(멀리서도 보이고 그림자를 드리운다), 1 잔부품(150 m), 2 집 안(80 m).
     lit 0 바깥, 1 집 안(하늘빛이 막혀도 어둡지 않다), 2 스스로 빛나는 것(전등). 빛의 세기는 무늬 번호의 소수 자리에 실어 보낸다 */
  const LIT = [0, 0.2, 0.4];
  function Mesh() { this.b = new Map(); this.P = this.C = null; this.dry = false; this.n = 0; this.m = 0; }      // n 그린 세모, m 헤드셋에서 뺀 것까지 친 세모(기기마다 같다: 가구를 얼마나 놓을지는 이것으로 정한다)
  Mesh.prototype.use = function (tex, lit, cls) {
    const k = (cls | 0) * 1000 + tex * 10 + (lit | 0);
    let s = this.b.get(k);
    if (!s) this.b.set(k, (s = { P: [], C: [], layer: tex + LIT[lit | 0], cls: cls | 0 }));
    this.P = s.P; this.C = s.C;
    return this;
  };
  /* 헤드셋에서는 빼는 장식: 그리지는 않지만 그릇은 만들어 둔다(상자를 넘길 때마다 섬의 난수가 하나씩 나가므로, 넘기는 횟수가 기기마다 같아야 한다) */
  Mesh.prototype.fine = function (fn) { const d = this.dry; this.dry = d || !!G.isQuest; fn(); this.dry = d; };
  /* 네모 면 하나: 앞에서 볼 때 시계 반대 방향. c 색, k0~k3 꼭짓점마다 밝기 */
  Mesh.prototype.quad = function (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, c, k0, k1, k2, k3) {
    this.m += 2;
    if (this.dry) return;
    if (k1 === undefined) k1 = k2 = k3 = k0;
    const r = c[0], g = c[1], b = c[2];
    this.P.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz);
    this.C.push(r * k0, g * k0, b * k0, r * k1, g * k1, b * k1, r * k2, g * k2, b * k2, r * k0, g * k0, b * k0, r * k2, g * k2, b * k2, r * k3, g * k3, b * k3);
    this.n += 2;
  };
  Mesh.prototype.tri = function (a, b, c, col, k0, k1, k2) {
    this.m++;
    if (this.dry) return;
    if (k1 === undefined) k1 = k2 = k0;
    this.P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.C.push(col[0] * k0, col[1] * k0, col[2] * k0, col[0] * k1, col[1] * k1, col[2] * k1, col[0] * k2, col[1] * k2, col[2] * k2);
    this.n++;
  };
  /* 점 넷으로 된 면. up 쪽(벡터)을 보게 알아서 뒤집는다. two면 양면 */
  Mesh.prototype.face = function (a, b, c, d, col, k, up, two) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const q = typeof k === 'number' ? [k, k, k, k] : k, s = (uy * vz - uz * vy) * up[0] + (uz * vx - ux * vz) * up[1] + (ux * vy - uy * vx) * up[2];
    if (c === d) { if (s >= 0 || two) this.tri(a, b, c, col, q[0], q[1], q[2]); if (s < 0 || two) this.tri(a, c, b, col, q[0], q[2], q[1]); return; }
    if (s >= 0 || two) this.quad(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2], col, q[0], q[1], q[2], q[3]);
    if (s < 0 || two) this.quad(a[0], a[1], a[2], d[0], d[1], d[2], c[0], c[1], c[2], b[0], b[1], b[2], col, q[0], q[3], q[2], q[1]);
  };
  /* 축에 나란한 상자의 보이는 면. mask: t 위 u 밑 n -z s +z w -x e +x. k0 밑동, k1 위의 밝기 */
  Mesh.prototype.box = function (cx, cy, cz, sx, sy, sz, c, mask, k0, k1) {
    if (this.dry) { this.m += 2 * mask.length; return; }
    c = rgb(c);
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, a = k0 === undefined ? 1 : k0, b = k1 === undefined ? 1 : k1;
    for (let i = 0; i < mask.length; i++) {
      const m = mask[i];
      if (m === 't') this.quad(x0, y1, z0, x0, y1, z1, x1, y1, z1, x1, y1, z0, c, b);
      else if (m === 'u') this.quad(x0, y0, z1, x0, y0, z0, x1, y0, z0, x1, y0, z1, c, 0.6 * a);
      else if (m === 'n') this.quad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, c, 0.76 * a, 0.76 * a, 0.76 * b, 0.76 * b);
      else if (m === 's') this.quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, c, 0.92 * a, 0.92 * a, 0.92 * b, 0.92 * b);
      else if (m === 'w') this.quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, c, 0.8 * a, 0.8 * a, 0.8 * b, 0.8 * b);
      else this.quad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, c, 0.86 * a, 0.86 * a, 0.86 * b, 0.86 * b);
    }
  };
  /* 모은 것을 섬의 메시에 넘긴다. (cx, cy, cz)는 이 물건이 속할 칸을 정하는 자리.
     G.box가 자기 칸의 배열을 G.pushBox에 건네는 순간에 모아 둔 꼭짓점을 대신 붓는다 */
  Mesh.prototype.flush = function (cx, cy, cz) {
    this.b.forEach((q) => {
      const pb = G.pushBox, t = G.tex(q.layer), p = G.indoor(q.cls === 2), s = q.cls === 1 ? 0.1 : 5;
      G.pushBox = function (pos, col) { const P = q.P, C = q.C; for (let i = 0; i < P.length; i++) { pos.push(P[i]); col.push(C[i]); } };
      try { G.box(cx, cy, cz, s, s, s, 0x808080, false); } finally { G.pushBox = pb; G.indoor(p); G.tex(t); }
    });
    this.b.clear(); this.P = this.C = null;
  };
  K.mesh = () => new Mesh();

  /* ── 자세 ── 원점 (x, y, z)에 놓여 th 쪽을 보는 물건. a 오른쪽(보는 사람이 물건을 마주 볼 때의 왼쪽이 아니라 +x를 th만큼 돌린 쪽), b 앞쪽, y 위.
     th 0이면 앞이 +z, π/2이면 +x, π이면 -z, -π/2이면 -x */
  const snap = (v) => (Math.abs(v) < 1e-9 ? 0 : Math.abs(v - 1) < 1e-9 ? 1 : Math.abs(v + 1) < 1e-9 ? -1 : v);
  function Pose(M, x, y, z, th) { this.M = M; this.x = x; this.y = y; this.z = z; this.th = th || 0; this.c = snap(Math.cos(this.th)); this.s = snap(Math.sin(this.th)); }
  K.pose = (M, x, y, z, th) => new Pose(M, x, y, z, th);
  Pose.prototype.at = function (a, b, y) { return [this.x + a * this.c + b * this.s, this.y + (y || 0), this.z - a * this.s + b * this.c]; };
  /* 이 자세 안의 다른 자세(걸상을 비스듬히 놓을 때) */
  Pose.prototype.sub = function (a, b, y, th) { const p = this.at(a, b, y); return new Pose(this.M, p[0], p[1], p[2], this.th + (th || 0)); };
  const shade = (nx, nz) => 0.835 + 0.08 * nz + 0.03 * nx;
  /* 상자: a·b 가운데, y 밑. mask t 위 u 밑 f 앞(+b) k 뒤(-b) r +a l -a */
  Pose.prototype.box = function (a, b, y, la, lb, h, col, mask, k0, k1) {
    const M = this.M;
    if (M.dry) { M.m += 2 * mask.length; return; }
    col = rgb(col);
    const c = this.c, s = this.s, X = this.x + a * c + b * s, Z = this.z - a * s + b * c, y0 = this.y + y, y1 = y0 + h, ha = la / 2, hb = lb / 2;
    const ax = ha * c, az = -ha * s, bx = hb * s, bz = hb * c, p = k0 === undefined ? 1 : k0, q = k1 === undefined ? 1 : k1;
    /* 네 귀퉁이: 0 (-a,-b) 1 (+a,-b) 2 (+a,+b) 3 (-a,+b) */
    const x0 = X - ax - bx, z0 = Z - az - bz, x1 = X + ax - bx, z1 = Z + az - bz, x2 = X + ax + bx, z2 = Z + az + bz, x3 = X - ax + bx, z3 = Z - az + bz;
    let e;
    for (let i = 0; i < mask.length; i++) {
      const m = mask[i];
      if (m === 't') M.quad(x0, y1, z0, x3, y1, z3, x2, y1, z2, x1, y1, z1, col, q);
      else if (m === 'u') M.quad(x3, y0, z3, x0, y0, z0, x1, y0, z1, x2, y0, z2, col, 0.6 * p);
      else if (m === 'f') { e = shade(s, c); M.quad(x3, y0, z3, x2, y0, z2, x2, y1, z2, x3, y1, z3, col, e * p, e * p, e * q, e * q); }
      else if (m === 'k') { e = shade(-s, -c); M.quad(x1, y0, z1, x0, y0, z0, x0, y1, z0, x1, y1, z1, col, e * p, e * p, e * q, e * q); }
      else if (m === 'r') { e = shade(c, -s); M.quad(x2, y0, z2, x1, y0, z1, x1, y1, z1, x2, y1, z2, col, e * p, e * p, e * q, e * q); }
      else { e = shade(-c, s); M.quad(x0, y0, z0, x3, y0, z3, x3, y1, z3, x0, y1, z0, col, e * p, e * p, e * q, e * q); }
    }
  };
  /* 서 있는 판(앞 또는 양면): b 자리에 a0~a1, y0~y1 */
  Pose.prototype.panel = function (a0, a1, y0, y1, b, col, k0, k1, two) {
    const p = this.at(a0, b, y0), q = this.at(a1, b, y0), e = shade(this.s, this.c), u = k0 === undefined ? 1 : k0, v = k1 === undefined ? u : k1, M = this.M;
    col = rgb(col);
    M.quad(p[0], p[1], p[2], q[0], q[1], q[2], q[0], this.y + y1, q[2], p[0], this.y + y1, p[2], col, e * u, e * u, e * v, e * v);
    if (two) M.quad(q[0], q[1], q[2], p[0], p[1], p[2], p[0], this.y + y1, p[2], q[0], this.y + y1, q[2], col, e * u, e * u, e * v, e * v);
  };
  /* 누운 판(위를 본다): 깔개, 종이, 얼룩 */
  Pose.prototype.flat = function (a, b, y, la, lb, col, k) { this.box(a, b, y, la, lb, 0, col, 't', 1, k); };
  /* 점 넷(자세 안의 [a, b, y]) */
  Pose.prototype.face = function (a, b, c, d, col, k, up, two) {
    const u = up || [0, 0, 1], n = [u[0] * this.c + u[1] * this.s, u[2], -u[0] * this.s + u[1] * this.c];
    const C = this.at(c[0], c[1], c[2]);
    this.M.face(this.at(a[0], a[1], a[2]), this.at(b[0], b[1], b[2]), C, c === d ? C : this.at(d[0], d[1], d[2]), rgb(col), k === undefined ? 1 : k, n, two);
  };
  /* 둥근 기둥: r0 아래, r1 위 반지름, n 모서리 수, cap 't' 뚜껑 */
  Pose.prototype.cyl = function (a, b, y, r0, r1, h, n, col, cap, k0, k1) {
    const M = this.M;
    if (M.dry) { M.m += n * (cap && r1 > 0.005 ? 3 : 2); return; }
    col = rgb(col);
    const o = this.at(a, b, y), y0 = o[1], y1 = y0 + h, p = k0 === undefined ? 1 : k0, q = k1 === undefined ? 1 : k1;
    for (let i = 0; i < n; i++) {
      const t0 = (i / n) * 6.28318, t1 = ((i + 1) / n) * 6.28318, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1), e = shade((c0 + c1) / 2, (s0 + s1) / 2);
      M.quad(o[0] + c1 * r0, y0, o[2] + s1 * r0, o[0] + c0 * r0, y0, o[2] + s0 * r0, o[0] + c0 * r1, y1, o[2] + s0 * r1, o[0] + c1 * r1, y1, o[2] + s1 * r1, col, e * p, e * p, e * q, e * q);
      if (cap && r1 > 0.005) M.tri([o[0], y1, o[2]], [o[0] + c1 * r1, y1, o[2] + s1 * r1], [o[0] + c0 * r1, y1, o[2] + s0 * r1], col, q);
    }
  };
  /* 이 자세의 네모에 부딪히는 상자를 놓는다(축에 나란할 때만 뜻이 있다) */
  Pose.prototype.solid = function (a, b, y, la, lb, h) {
    const p = this.at(a, b, y), ex = (Math.abs(this.c) * la + Math.abs(this.s) * lb) / 2, ez = (Math.abs(this.s) * la + Math.abs(this.c) * lb) / 2;
    G.solid(p[0] - ex, p[0] + ex, p[1], p[1] + h, p[2] - ez, p[2] + ez);
  };

  /* 섬의 메시를 가볍게: 꼭짓점 하나 40바이트 → 28바이트(법선은 1바이트씩, 색은 2바이트씩). 건물이 많아 헤드셋의 메모리를 아낀다 */
  const finish = G.finishStatic;
  /* 집 안에 든 세모에 방의 빛을 준다: 다른 파일이 방 안에 세운 칸막이·물건도 벽지와 같은 밝기로 보이게 한다. 20 m 칸마다 건물을 이어 두고 찾는다 */
  function lightRooms() {
    const V = [], C = 20, W = 150, O = 1500, head = new Int32Array(W * W).fill(-1), nx = [], vi = [];
    for (const b of G.blds || []) V.push([b.x0 + 0.24, b.x1 - 0.24, b.y - 0.7, b.top - 0.004, b.z0 + 0.24, b.z1 - 0.24]);
    for (const h of G.houses) V.push([h.cx - h.w / 2 + 0.13, h.cx + h.w / 2 - 0.13, h.y - 0.7, h.y + h.h + 0.02, h.cz - h.d / 2 + 0.13, h.cz + h.d / 2 - 0.13]);
    const cl = (v) => Math.max(0, Math.min(W - 1, ((v + O) / C) | 0));
    V.forEach((v, i) => { for (let j = cl(v[4]); j <= cl(v[5]); j++) for (let k = cl(v[0]); k <= cl(v[1]); k++) { nx.push(head[j * W + k]); vi.push(i); head[j * W + k] = nx.length - 1; } });
    for (const m of G.staticGroup.children) {
      const P = m.geometry.attributes.position.array, L = m.geometry.attributes.tl.array;
      for (let t = 0; t < L.length; t += 3) {
        if (L[t] - Math.floor(L[t] + 0.01) > 0.1) continue;
        const p = t * 3;
        for (let e = head[cl(P[p + 2]) * W + cl(P[p])]; e >= 0; e = nx[e]) {
          const v = V[vi[e]]; let ok = true;
          for (let i = p; i < p + 9 && ok; i += 3) ok = P[i] > v[0] && P[i] < v[1] && P[i + 1] > v[2] && P[i + 1] < v[3] && P[i + 2] > v[4] && P[i + 2] < v[5];
          if (ok) { L[t] += LIT[1]; L[t + 1] += LIT[1]; L[t + 2] += LIT[1]; break; }
        }
      }
    }
  }
  G.finishStatic = function () {
    finish.apply(this, arguments);
    lightRooms();
    for (const m of G.staticGroup.children) {
      const g = m.geometry, N = g.attributes.normal, C = g.attributes.color; if (N.data) continue;      // build.js가 이미 그렇게 담았다
      const n = N.count, nn = new Int8Array(n * 4), cc = new Uint16Array(n * 4), na = N.array, ca = C.array;
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { nn[i * 4 + k] = Math.round(na[i * 3 + k] * 127); cc[i * 4 + k] = Math.min(65535, Math.max(0, Math.round(ca[i * 3 + k] * 65535))); }
      g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nn, 4), 3, 0, true));
      g.setAttribute('color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(cc, 4), 3, 0, true));
    }
  };

  /* ── 집 안의 빛 ── 빛 등급이 실린 면에는 하늘빛과 따로 은은한 빛을 더하고, 그림자 지도가 닿지 않는 먼 방에는 지붕을 뚫고 드는 햇빛을 막는다 */
  G.roomLit = { value: new THREE.Vector3(0.44, 0.41, 0.36) };
  G.on('init', () => {
    const mat = G.staticMat;
    if (!mat || mat.userData.room) return;
    const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.userData.room = true;
    mat.onBeforeCompile = function (sh, r) {
      prev.call(this, sh, r);
      sh.uniforms.roomLit = G.roomLit;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 roomLit;')
        .replace('#include <aomap_fragment>', ['#include <aomap_fragment>', '{ float rk = clamp((vTl - floor(vTl + 0.5)) * 5.0, 0.0, 2.0);', '  if (rk > 0.5) {', '    float seen = 0.0;',
          '#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0', '    vec3 sc = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w;', '    seen = all(greaterThan(sc, vec3(0.0))) && all(lessThan(sc, vec3(1.0))) ? 1.0 : 0.0;', '#endif',
          '    reflectedLight.directDiffuse *= mix(0.12, 1.0, seen);', '    reflectedLight.indirectDiffuse += diffuseColor.rgb * (rk > 1.5 ? vec3(3.2) : roomLit); } }'].join('\n'));
    };
    mat.customProgramCacheKey = () => key + '|room';
    mat.needsUpdate = true;
  });
})();
