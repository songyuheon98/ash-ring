/* 잿빛 고리 · wildkit — 장소와 장소 사이의 들판에 쓰는 연장(G.wilds). 바위·돌기둥·통나무·돌담·볏가리를 땅 높이에 맞춰 놓고, 그림은 kitmesh의 그릇에 모아
   이미 있는 120 m 칸 묶음에 부어 넣는다(그리기 횟수가 거의 늘지 않는다). 난수는 제 것만 쓴다(G.mulberry) */
(function () {
  'use strict';
  const G = window.G, K = G.kit, T = G.TEX, W = (G.wilds = { sites: [], groups: [], trails: [], n: 0, tris: 0, skip: 0 });
  const C = (W.C = { bas: 0x7c766f, bas2: 0x908980, dry: 0x7a746a, moss: 0x747d58, wood: 0x7d6446, old: 0x8b7c66, dark: 0x4a3b2b, straw: 0xb89a55, hemp: 0xa38a5c, rust: 0x7c4a30, iron: 0x4b4f50, white: 0xcfc8b8, blue: 0x3d6480, yel: 0xc79a34, canvas: 0xb4a685, weed: 0x4c4a2c });
  const gy = (W.gy = (x, z) => G.heightAt(x, z));

  /* 이미 다른 것이 서 있는 자리인가: 다른 묶음이 나중에 무엇을 옮겨 와도 겹쳐 놓지 않는다 */
  W.free = function (x, z, r) {
    if (G.under(x, z, r) || G.pathD(x, z) < 2.4) return false;
    const y = gy(x, z), L = G.nearBoxes(x - r, x + r, z - r, z + r, [], true);
    for (const b of L) if (b.y1 > y + 0.3 && b.y0 < y + 3) return false;
    return true;
  };
  W.clear = (x0, x1, z0, z1) => { (G.clearings = G.clearings || []).push({ x0: x0, x1: x1, z0: z0, z1: z1 }); };
  W.solid = function (x0, x1, y0, y1, z0, z1, sf) { G.solid(x0, x1, y0, y1, z0, z1); G.boxes[G.boxes.length - 1].sf = sf || 'stone'; };
  W.loot = (x, z, t, y) => { const s = { x: x, z: z }; if (y !== undefined) s.y = y; if (t) s.t = t; G.lootSpots.push(s); };

  /* 일감 하나: fn(S)에서 S.M에 그린다. (x, z)는 가운데, 자세 S.P는 th만큼 돌아 있다. 끝나면 그 칸에 붓는다 */
  W.job = function (x, z, th, seed, fn) {
    const M = K.mesh(), use = M.use; M.use = function (tex, lit) { return use.call(M, tex, lit, 0); };      // 들판은 작은 것도 먼 묶음 하나에 넣는다(그리기 횟수를 아낀다. 작은 면은 staticlod가 거리로 뺀다)
    const S = { M: M, x: x, z: z, y: gy(x, z), r: G.mulberry(seed), P: null };
    S.P = K.pose(M, x, S.y, z, th || 0);
    S.w = (a, b) => S.P.at(a, b, 0);                          // 자세 안의 자리 → 섬의 [x, y, z]
    S.g = (a, b) => { const p = S.P.at(a, b, 0); return gy(p[0], p[2]) - S.y; };      // 그 자리 땅이 가운데보다 얼마나 높은가
    fn(S); W.tris += M.n; M.flush(x, S.y, z);
  };

  /* ── 낱개 ── 모두 섬 좌표. y를 주지 않으면 땅 위 */
  const mixv = (c, k) => { const q = K.rgb(c); return [q[0] * k, q[1] * k, q[2] * k]; };
  /* 바위: 섬에 흩어진 것과 똑같은 바위(flora4의 둥글게 깎인 돌, 이끼와 거리별 모양까지)를 크기만 맞춰 놓는다. 그리기 횟수가 늘지 않는다.
     부딪히는 상자는 지금 놓고, 그림은 나무를 심을 때(W.sow) 함께 넘긴다 */
  const later = [], TOP = { rock1: 0.66, rock2: 0.5, rock3: 0.78 };
  W.rock = function (M, r, x, z, rx, h, rz, col, y) {
    const y0 = y === undefined ? gy(x, z) : y, s = (rx + rz) * 0.56, q = h / s, id = q > 1.02 ? 'rock3' : q > 0.8 ? (r() < 0.5 ? 'rock3' : 'rock1') : r() < 0.5 ? 'rock2' : 'rock1', sy = G.clamp(h / (TOP[id] * s) * 0.92, 0.8, 1.6), top = y0 + (TOP[id] * sy + 0.06) * s;
    const moss = col === C.moss ? 0.8 : col === C.dry ? 0.2 : col === C.bas2 ? 0.3 : 0.12, k = (col === C.bas ? 0.115 : 0.17) * (0.85 + r() * 0.3);
    later.push([id, x, y0 + s * 0.06, z, s, r() * 6.2832, sy, moss, k]);
    const w = s * 0.76, u = s * 0.52, lo = y0 + (top - y0) * 0.62; W.solid(x - w, x + w, y0 - h * 0.4, h > 1 ? lo : top, z - w, z + w); if (h > 1) W.solid(x - u, x + u, lo, top, z - u, z + u);
  };
  W.sow = () => { for (const q of later) { const sh = G.floraAdd.apply(null, q), v = sh.sight; if (v && G.sightBlob) G.sightBlob(q[1], q[3], q[2] + v[0] * q[4], q[2] + v[1] * q[4] * q[6], v[2] * q[4], v[3]); } W.sown = later.length; later.length = 0; };
  /* 여섯 모 돌기둥(식은 용암) */
  W.column = function (M, x, z, r, h, col, y, tilt) {
    const y0 = y === undefined ? gy(x, z) : y, c = K.rgb(col || C.bas), P = [], Q = [], t = tilt || 0; M.use(T.rock, 0, 0);
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) * 1.0472; P.push([x + Math.cos(a) * r, y0 - 0.5, z + Math.sin(a) * r]); Q.push([x + Math.cos(a) * r + t, y0 + h + Math.cos(a) * 0.1, z + Math.sin(a) * r]); }
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, s = [0.86, 0.98, 0.9, 0.74, 0.68, 0.76][i]; M.quad(P[j][0], P[j][1], P[j][2], P[i][0], P[i][1], P[i][2], Q[i][0], Q[i][1], Q[i][2], Q[j][0], Q[j][1], Q[j][2], c, s * 0.7, s * 0.7, s, s); if (i > 0 && i < 5) M.tri(Q[0], Q[i + 1], Q[i], c, 1.1); }
    W.solid(x - r * 0.88, x + r * 0.88, y0 - 0.5, y0 + h, z - r * 0.88, z + r * 0.88);
  };
  /* 두 점을 잇는 모난 막대(기둥, 통나무, 줄). r0·r1 굵기, n 모서리 수 */
  W.rod = function (M, a, b, r0, r1, n, col, k, cap) {
    let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    let ux = -dz, uy = 0, uz = dx, m = Math.hypot(ux, uz); if (m < 0.05) { ux = 1; uz = 0; m = 1; } ux /= m; uz /= m;
    const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux, c = K.rgb(col), kk = k || 1, A = [], B = [];
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * 6.2832, p = Math.cos(t), q = Math.sin(t), ox = ux * p + vx * q, oy = uy * p + vy * q, oz = uz * p + vz * q; A.push([a[0] + ox * r0, a[1] + oy * r0, a[2] + oz * r0, 0.8 + 0.2 * oy + 0.06 * oz]); B.push([b[0] + ox * r1, b[1] + oy * r1, b[2] + oz * r1]); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, s = kk * (A[i][3] + A[j][3]) / 2; M.quad(A[i][0], A[i][1], A[i][2], A[j][0], A[j][1], A[j][2], B[j][0], B[j][1], B[j][2], B[i][0], B[i][1], B[i][2], c, s); }
    if (cap) for (let i = 1; i < n - 1; i++) { M.tri(B[0], B[i], B[i + 1], c, kk * 1.1); M.tri(A[0], A[i + 1], A[i], c, kk * 1.1); }
  };
  /* 비스듬한 것의 충돌 상자: 토막토막 나눠 놓는다 */
  W.solidRod = function (a, b, r, sf, step) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / (step || 0.9))); for (let i = 0; i < n; i++) { const p = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p, z = a[2] + (b[2] - a[2]) * p, ex = Math.abs(b[0] - a[0]) / n / 2 + r * Math.abs(b[2] - a[2]) / (l || 1), ez = Math.abs(b[2] - a[2]) / n / 2 + r * Math.abs(b[0] - a[0]) / (l || 1); W.solid(x - Math.max(ex, r * 0.6), x + Math.max(ex, r * 0.6), y - r, y + r * 0.92, z - Math.max(ez, r * 0.6), z + Math.max(ez, r * 0.6), sf || 'wood'); } };
  /* 땅에 박은 기둥 */
  W.post = function (M, x, z, h, r, col, o) { o = o || {}; const y = o.y === undefined ? gy(x, z) : o.y; M.use(o.tex === undefined ? T.wood : o.tex, 0, o.cls || 0); W.rod(M, [x, y - 0.4, z], [x + (o.dx || 0), y + h, z + (o.dz || 0)], r, o.r1 || r * 0.85, o.n || 5, col || C.wood, 1, o.cap); if (o.solid !== false) W.solid(x - r, x + r, y - 0.4, y + h, z - r, z + r, o.sf || 'wood'); };
  /* 쓰러진 나무: 섬의 통나무(껍질과 잘린 면까지 있다)를 눕힌다. 비탈에서는 구르지 않게 등고선을 따라 눕고, 누운 방향을 돌려준다 */
  W.log = function (M, r, x, z, th, len, R) {
    const s = Math.max(0.55, Math.min(len / 4.1, R * 3.4)), n = Math.max(1, Math.round(len / (4 * s))), L = len / 2; let best = 9, a = th;
    for (let i = 0; i < 9; i++) { const t = th + ((i + 1) >> 1) * (i % 2 ? 0.3 : -0.3), d = Math.abs(gy(x + Math.sin(t) * L, z + Math.cos(t) * L) - gy(x - Math.sin(t) * L, z - Math.cos(t) * L)) + 0.03 * i; if (d < best) { best = d; a = t; } }
    const c = Math.sin(a), q = Math.cos(a), k = 0.82 + r() * 0.28;
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 4 * s, X = x + c * o, Z = z + q * o, l = 1.9 * s, h0 = gy(X - c * l, Z - q * l), h1 = gy(X + c * l, Z + q * l), y = Math.min(gy(X, Z), (h0 + h1) / 2) - 0.05;
      later.push(['log', X, y, Z, s, a - 1.5708, 1, 0.1 + r() * 0.3, k]); W.solidRod([X - c * l, y + 0.27 * s, Z - q * l], [X + c * l, y + 0.27 * s, Z + q * l], 0.3 * s, 'wood', 1);
    }
    return a;
  };
  /* 막돌로 쌓은 담 한 줄: 2 m쯤의 토막마다 땅을 따라가고, 높이가 들쭉날쭉하며 군데군데 무너져 있다. gap [[시작, 끝], …]은 드나드는 틈 */
  W.wall = function (M, r, x, z, len, alongX, h, o) {
    o = o || {}; const n = Math.max(1, Math.round(len / 1.7)), st = len / n, c = K.rgb(o.col || C.dry), th = o.th || 0.6; M.use(o.tex === undefined ? T.stone : o.tex, 0, 0);
    for (let i = 0; i < n; i++) {
      const p = (i + 0.5) * st - len / 2, X = alongX ? x + p : x, Z = alongX ? z : z + p, broke = r(); let hh = h * (0.86 + r() * 0.22);
      if (o.gap && o.gap.some((g) => p > g[0] && p < g[1])) continue;
      if (broke < (o.ruin === undefined ? 0.12 : o.ruin)) hh *= 0.35 + r() * 0.3;
      const y = Math.min(gy(X - (alongX ? st / 2 : 0), Z - (alongX ? 0 : st / 2)), gy(X + (alongX ? st / 2 : 0), Z + (alongX ? 0 : st / 2))), off = (r() - 0.5) * 0.1, t2 = th * (0.94 + r() * 0.14), sx = alongX ? st + 0.02 : t2, sz = alongX ? t2 : st + 0.02, ox = alongX ? 0 : off, oz = alongX ? off : 0, k = 0.9 + r() * 0.18, cc = [c[0] * k, c[1] * k, c[2] * k];
      M.box(X + ox, y + hh / 2 - 0.2, Z + oz, sx, hh + 0.4, sz, cc, 'tnswe', 0.62, 1); W.solid(X + ox - sx / 2, X + ox + sx / 2, y - 0.4, y + hh, Z + oz - sz / 2, Z + oz + sz / 2, o.sf || 'stone');
      if (!o.plain && broke > 0.3) { const w = st * (0.35 + r() * 0.3), e = (r() - 0.5) * (st - w); M.box(X + ox + (alongX ? e : 0), y + hh + 0.07, Z + oz + (alongX ? 0 : e), alongX ? w : t2 * 0.8, 0.18, alongX ? t2 * 0.8 : w, mixv(o.col || C.dry, 1.08), 'tnswe', 0.9, 1); }
    }
  };
  /* 둥글게 만 짚단(옆으로 누운 것)과 원뿔로 쌓은 볏가리 */
  W.bale = function (M, x, z, alongX, R, w, y) {
    const n = G.isQuest ? 8 : 11, y0 = (y === undefined ? gy(x, z) : y) + R * 0.96, c = K.rgb(C.straw), hw = (w || 1.3) / 2; M.use(T.roof, 0, 0);
    const at = (t, s) => (alongX ? [x + s * hw, y0 + Math.sin(t) * R, z + Math.cos(t) * R] : [x + Math.cos(t) * R, y0 + Math.sin(t) * R, z + s * hw]);
    for (let i = 0; i < n; i++) { const t0 = (i / n) * 6.2832, t1 = ((i + 1) / n) * 6.2832, a = at(t0, -1), b = at(t1, -1), d = at(t1, 1), e = at(t0, 1), up = [alongX ? 0 : Math.cos((t0 + t1) / 2), Math.sin((t0 + t1) / 2), alongX ? Math.cos((t0 + t1) / 2) : 0], k = 0.78 + 0.26 * up[1]; M.face(a, b, d, e, c, k, up); for (const s of [-1, 1]) { const o = alongX ? [x + s * hw, y0, z] : [x, y0, z + s * hw], p = at(t0, s), q = at(t1, s); M.face(o, p, q, q, c, [0.62, 0.92, 0.92, 0.92], alongX ? [s, 0, 0] : [0, 0, s]); } }
    const e = R * 0.88; W.solid(x - (alongX ? hw : e), x + (alongX ? hw : e), y0 - R, y0 + R * 0.93, z - (alongX ? e : hw), z + (alongX ? e : hw), 'grass');
  };
  W.stack = function (M, r, x, z, R, h, col) {
    const y = gy(x, z), P = K.pose(M, x, y, z, r() * 3); M.use(T.roof, 0, 0); P.cyl(0, 0, -0.2, R * 0.92, R, h * 0.45 + 0.2, 9, col || C.straw, '', 0.65, 1); P.cyl(0, 0, h * 0.45, R * 1.12, 0.16, h * 0.55, 9, col || C.straw, 't', 0.8, 1.06); M.use(T.wood, 0, 0); P.cyl(0, 0, h * 0.95, 0.05, 0.04, 0.55, 4, C.wood, 't');
    W.solid(x - R * 0.86, x + R * 0.86, y - 0.2, y + h * 0.6, z - R * 0.86, z + R * 0.86, 'grass');
  };
  /* 나무 상자, 통 */
  W.crate = function (M, x, z, s, h, col, y) { const y0 = y === undefined ? gy(x, z) : y; M.use(T.wood, 0, 0); M.box(x, y0 + h / 2 - 0.05, z, s, h + 0.1, s, col || C.wood, 'tnswe', 0.72, 1); M.use(T.wood, 0, 1); for (const e of [0.14, 0.86]) M.box(x, y0 + h * e, z, s + 0.05, 0.09, s + 0.05, K.dim(col || C.wood, 0.75), 'nswet'); W.solid(x - s / 2, x + s / 2, y0 - 0.1, y0 + h, z - s / 2, z + s / 2, 'wood'); };
  W.drum = function (M, x, z, R, h, col, y) { const y0 = y === undefined ? gy(x, z) : y, P = K.pose(M, x, y0, z, 0); M.use(T.steel, 0, 0); P.cyl(0, 0, -0.05, R, R, h + 0.05, G.isQuest ? 7 : 9, col, 't', 0.7, 1); P.cyl(0, 0, h * 0.62, R * 1.05, R * 1.05, 0.06, G.isQuest ? 7 : 9, col, 't', 1.1, 1.1); W.solid(x - R * 0.9, x + R * 0.9, y0 - 0.05, y0 + h, z - R * 0.9, z + R * 0.9, 'metal'); };
  /* 늘어진 줄. sag 처짐 */
  W.rope = function (M, a, b, sag, R, col, n, k) { n = n || 6; let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t]; W.rod(M, p, q, R, R, 3, col || C.hemp, k || 1); p = q; } };
  /* 억새 포기: 섬의 갈대를 작게 심는다. 물가·길에는 심지 않는다 */
  W.tuft = function (M, r, x, z, h) { const y = gy(x, z), s = h * 0.62 * (0.8 + r() * 0.45), a = r() * 6.2832, e = r(); if (y < 0.6 || G.pathD(x, z) < 1.5) return; later.push(['reed', x, y - 0.06, z, s, a, 0.85 + e * 0.35, (e - 0.5) * 0.25, 0.85 + e * 0.25]); };

  /* 자리 하나를 올린다: 이름·이야기는 지도와 시험이 같이 쓴다. pad는 나무를 치울 반지름 */
  W.site = function (id, name, x, z, r, th, fn) { W.sites.push({ id: id, name: name, x: x, z: z, r: r, th: th, fn: fn }); if (G.wildland) G.wildland.bare.push([x, z, r * 0.42, 135], [x + r * 0.3, z + r * 0.25, r * 0.3, 90]); W.clear(x - r, x + r, z - r, z + r); };
  /* 사이트와 가림 모둠은 모든 장소가 선 뒤에 한꺼번에 짓는다(다른 장소가 이미 차지한 자리는 비킨다) */
  W.build = function () {
    const f2 = G.initFlora2; G.initFlora2 = function () { const v = f2.apply(this, arguments); W.sow(); G.initFlora2 = f2; return v; };      // 섬의 바위·갈대와 같은 묶음에 들어간다
    const t0 = performance.now(), L0 = G.lootSpots.length, B0 = G.boxes.length;
    for (const s of W.sites) W.job(s.x, s.z, s.th, 7100 + ((s.x * 13 + s.z * 7) | 0), (S) => { S.r0 = s.r; s.fn(S); });
    for (const g of W.groups) W.job(g.x, g.z, 0, 9100 + ((g.x * 11 + g.z * 5) | 0), (S) => W.kinds[g.k](S, g));
    if (W.extra) for (const f of W.extra) f();
    W.stat = { ms: performance.now() - t0, tris: W.tris, loot: G.lootSpots.length - L0, boxes: G.boxes.length - B0, skip: W.skip };
  };
  W.kinds = {}; W.extra = [];
  /* 장소 목록(G.placeFns)의 맨 뒤에 선다: 다른 파일이 돌면서 뒤에 덧붙이는 일이 있어 한 번 더 미룬다 */
  G.place(function () { G.placeFns.push(W.build); });
})();
