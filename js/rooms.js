/* 잿빛 고리 · rooms — 방마다 살림을 들인다. 쓰임새(use)와 크기에 맞는 차림을 고르고, 가구(furni.js)를 벽을 따라 놓는다.
   지키는 것: 문 앞과 층계는 비운다, 창 앞에는 창턱보다 낮은 것만 놓는다, 물자 자리 둘레는 비운다,
   부딪히는 가구는 놓을 때마다 문·층계·물자 자리까지 걸어갈 수 있는지 재어 보고 막히면 놓지 않는다(1층은 봇의 길찾기와 같은 0.5 m 칸으로 잰다).
   모양은 방의 자리에서 나온 난수로만 정하므로 모든 기기에서 같다. 부딪히는 상자도 모든 기기에서 같다 */
(function () {
  'use strict';
  const G = window.G, K = G.kit, F = K.F, T = G.TEX, SIDES = ['n', 'e', 's', 'w'], TH = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }, BODY = 0.28;
  const pick = (r, L) => L[(r() * L.length) | 0];

  /* 다른 파일이 손으로 적은 방(안쪽 네모와 뚫린 곳을 모르는 방): 벽의 상자를 더듬어 벽의 자리와 문·창을 알아낸다 */
  function feel(H) {
    const q = { x0: H.cx - H.w / 2 + 0.16, x1: H.cx + H.w / 2 - 0.16, z0: H.cz - H.d / 2 + 0.16, z1: H.cz + H.d / 2 - 0.16 }, y = H.y + 0.06, holes = [];
    const L = G.nearBoxes(q.x0 - 0.8, q.x1 + 0.8, q.z0 - 0.8, q.z1 + 0.8, [], true).filter((b) => b.y0 < y + 2 && b.y1 > y + 0.3);
    const at = (x, z, h) => { for (const b of L) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y0 < y + h && b.y1 > y + h) return b; return null; };
    for (const s of SIDES) {
      const ns = s === 'n' || s === 's', k = s === 'n' || s === 'w' ? -1 : 1, e = s === 'n' ? 'z0' : s === 's' ? 'z1' : s === 'w' ? 'x0' : 'x1', v = q[e], a0 = ns ? q.x0 : q.z0, a1 = ns ? q.x1 : q.z1, S = [], D = new Map();
      for (let a = a0 + 0.08; a < a1; a += 0.14) {           // 벽을 따라가며: 바깥쪽으로 처음 닿는 상자(무릎 높이와 눈 높이)
        let lo = null, hi = null, f = 0;
        for (let b = -0.1; b < 0.62 && !(lo && hi); b += 0.09) { const p = v + k * b, x = ns ? a : p, z = ns ? p : a; if (!lo) { lo = at(x, z, 0.5); if (lo) f = lo[k < 0 ? e.replace('0', '1') : e.replace('1', '0')]; } if (!hi) hi = at(x, z, 1.55); }
        S.push([a, lo ? (hi ? 0 : 1) : 2, lo]);
        if (lo && Math.abs(f - v) < 0.6) { const n = Math.round(f * 50) / 50; D.set(n, (D.get(n) || 0) + 1); }
      }
      let best = null, c = 0; D.forEach((n, f) => { if (n > c) { c = n; best = f; } });
      if (best !== null && c > 2) q[e] = best;               // 가장 많이 닿은 자리가 벽이다
      let cur = null;
      for (const p of S.concat([[a1, 0, null]])) { if (cur && p[1] !== cur.t) { holes.push({ s: s, a: cur.a, b: p[0], y0: cur.t === 1 ? Math.max(0.3, cur.y - y) : 0, y1: 2.2, door: cur.t === 2 }); cur = null; } if (p[1] && !cur) cur = { t: p[1], a: p[0] - 0.14, y: p[2] ? p[2].y1 : 0 }; else if (cur && p[2]) cur.y = Math.min(cur.y, p[2].y1); }
    }
    if (q.x1 - q.x0 > 1 && q.z1 - q.z0 > 1) { H.in = q; H.holes = holes; H.felt = true; }
  }

  const boxOf = (P, a0, a1, b0, b1) => { const p = P.at(a0, b0, 0), q = P.at(a1, b1, 0); return { x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), z0: Math.min(p[2], q[2]), z1: Math.max(p[2], q[2]) }; };

  function Room(H) {
    if (!H.in) feel(H);
    const q = H.in || { x0: H.cx - H.w / 2 + 0.16, x1: H.cx + H.w / 2 - 0.16, z0: H.cz - H.d / 2 + 0.16, z1: H.cz + H.d / 2 - 0.16 };
    this.H = H; this.R = q; this.y = H.y + 0.06; this.h = H.ceil !== undefined ? H.ceil - this.y : H.h - 0.06; this.walls = SIDES.slice(); this.w = q.x1 - q.x0; this.d = q.z1 - q.z0; this.area = this.w * this.d;
    this.cx = (q.x0 + q.x1) / 2; this.cz = (q.z0 + q.z1) / 2; this.f = H.f || 0; this.n = H.n || 1;
    this.r = K.seed(this.cx, this.cz, this.f * 7 + 3); this.M = K.mesh(); this.taken = []; this.lay = 0;
    this.side = {};
    for (const s of SIDES) {                                 // 벽마다: 한가운데 원점의 자세, 길이, 뚫린 곳(벽의 옆 방향 a로), 이미 쓴 자리
      const ns = s === 'n' || s === 's', L = ns ? this.w : this.d, m = ns ? this.cx : this.cz, k = s === 'n' || s === 'e' ? 1 : -1;
      const P = K.pose(this.M, ns ? this.cx : s === 'w' ? q.x0 : q.x1, this.y, ns ? (s === 'n' ? q.z0 : q.z1) : this.cz, TH[s]);
      const holes = (H.holes || []).filter((e) => e.s === s).map((e) => { const a = (e.a - m) * k, b = (e.b - m) * k; return { a: Math.min(a, b), b: Math.max(a, b), y0: e.y0, y1: e.y1, door: e.door, inner: e.inner }; });
      if (!H.holes) { if (H.door === s) holes.push({ a: -(H.dw || 1.4) / 2, b: (H.dw || 1.4) / 2, y0: 0, y1: 2.2, door: true }); else if (H.win) holes.push({ a: -L / 2, b: L / 2, y0: 0.9, y1: 2.2 }); }
      this.side[s] = { P: P, L: L, holes: holes, used: [] };
    }
    /* 손댈 수 없는 자리: 층계·문 안쪽, 물자, 그리고 다른 파일이 방 안에 이미 세워 둔 상자 */
    this.avoid = (H.avoid || []).slice();
    if (H.old || H.felt) for (const s of SIDES) for (const e of this.side[s].holes) if (e.door) this.avoid.push(boxOf(this.side[s].P, e.a - 0.08, e.b + 0.08, 0, Math.min(1.25, (s === 'n' || s === 's' ? this.d : this.w) * 0.4)));      // 문 안쪽: 문짝이 열릴 자리까지
    this.loot = G.lootSpots.filter((s) => s.x > q.x0 - 0.2 && s.x < q.x1 + 0.2 && s.z > q.z0 - 0.2 && s.z < q.z1 + 0.2 && (s.y === undefined ? this.f === 0 : Math.abs(s.y - this.y) < 1.2));
    this.solids = G.nearBoxes(q.x0 + 0.02, q.x1 - 0.02, q.z0 + 0.02, q.z1 - 0.02, [], true).filter((b) => b.y1 > this.y + 0.12 && b.y0 < this.y + 1.9 && b.x1 > q.x0 + 0.04 && b.x0 < q.x1 - 0.04 && b.z1 > q.z0 + 0.04 && b.z0 < q.z1 - 0.04);
    this.grid();
    this.max = Math.min(2500, 190 + this.area * (this.H.use === 'school' ? 7.4 : this.area < 80 ? (this.H.n === 1 ? 12.2 : 8.9) : 8.5));
  }
  const RP = Room.prototype;

  /* ── 걸어갈 수 있는가 ── */
  RP.grid = function () {
    const q = this.R, s = (this.step = this.f === 0 ? 0.5 : 0.25), o = s === 0.5 ? 0.25 : 0.125;
    this.gx = Math.ceil((q.x0 - o) / s) * s + o; this.gz = Math.ceil((q.z0 - o) / s) * s + o;
    this.nx = Math.max(1, Math.floor((q.x1 - this.gx) / s) + 1); this.nz = Math.max(1, Math.floor((q.z1 - this.gz) / s) + 1);
    this.B = new Uint8Array(this.nx * this.nz);
    for (const b of G.nearBoxes(q.x0 - 0.4, q.x1 + 0.4, q.z0 - 0.4, q.z1 + 0.4, [], true)) this.mark(this.B, b.x0, b.x1, b.z0, b.z1, b.y0, b.y1);
    const st = this.H.b !== undefined ? G.stairs.filter((e) => e.b === this.H.b) : [], A = [];
    for (const k of SIDES) for (const e of this.side[k].holes) if (e.door) { const p = this.side[k].P.at((e.a + e.b) / 2, 0.45, 0); A.push([p[0], p[2]]); }
    for (const e of st) { if (e.f === this.f) A.push([e.x0, e.z0]); if (e.f === this.f - 1) A.push([e.x1, e.z1]); }
    for (const e of this.loot) A.push([e.x, e.z]);
    this.anchors = [];
    for (const a of A) { if (a[0] < q.x0 - 0.3 || a[0] > q.x1 + 0.3 || a[1] < q.z0 - 0.3 || a[1] > q.z1 + 0.3) continue; const c = this.cellNear(a[0], a[1]); if (c >= 0) this.anchors.push(c); }
    const all = this.flood(this.B);
    this.free0 = all.n; if (all.miss && this.anchors.length) this.anchors = this.anchors.filter((c) => all.seen[c]);      // 처음부터 못 가는 곳은 따지지 않는다
  };
  RP.mark = function (B, x0, x1, z0, z1, y0, y1) {
    if (y1 < this.y + 0.45 || y0 > this.y + 1.6) return;
    const s = this.step, i0 = Math.max(0, Math.ceil((x0 - BODY - this.gx) / s)), i1 = Math.min(this.nx - 1, Math.floor((x1 + BODY - this.gx) / s)), j0 = Math.max(0, Math.ceil((z0 - BODY - this.gz) / s)), j1 = Math.min(this.nz - 1, Math.floor((z1 + BODY - this.gz) / s));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) B[j * this.nx + i] = 1;
  };
  RP.cellNear = function (x, z) {
    let best = -1, bd = 1.21;
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) if (!this.B[j * this.nx + i]) { const a = this.gx + i * this.step - x, b = this.gz + j * this.step - z, d = a * a + b * b; if (d < bd - 1e-9) { bd = d; best = j * this.nx + i; } }
    return best;
  };
  RP.flood = function (B) {
    const seen = new Uint8Array(B.length), Q = [], nx = this.nx, nz = this.nz, A = this.anchors;
    let start = A.length ? A[0] : B.indexOf(0), n = 0;
    if (start < 0 || B[start]) return { n: 0, miss: true, seen: seen };
    Q.push(start); seen[start] = 1;
    while (Q.length) { const c = Q.pop(), x = c % nx, z = (c / nx) | 0; n++; const go = (d) => { if (!B[d] && !seen[d]) { seen[d] = 1; Q.push(d); } }; if (x > 0) go(c - 1); if (x < nx - 1) go(c + 1); if (z > 0) go(c - nx); if (z < nz - 1) go(c + nx); }
    return { n: n, miss: A.some((c) => !seen[c]), seen: seen };
  };

  /* ── 자리 재기 ── */
  const hit = (a, b, m) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m;
  RP.ok = function (P, F0) {
    const q = this.R, w = F0.w, b = boxOf(P, -w / 2, w / 2, 0.01, F0.d), s = !!F0.s;
    if (b.x0 < q.x0 - 0.02 || b.x1 > q.x1 + 0.02 || b.z0 < q.z0 - 0.02 || b.z1 > q.z1 + 0.02) return null;
    for (const a of this.avoid) if (hit(b, a, s ? 0.06 : -0.02)) return null;
    for (const t of this.taken) if (hit(b, t, 0.02) || (t.c && s && hit(b, t.c, -0.04))) return null;
    for (const l of this.loot) if (l.x > b.x0 - (s ? 0.44 : 0.3) && l.x < b.x1 + (s ? 0.44 : 0.3) && l.z > b.z0 - (s ? 0.44 : 0.3) && l.z < b.z1 + (s ? 0.44 : 0.3)) return null;
    for (const e of this.solids) if (hit(b, e, -0.02)) return null;
    let c = null;
    if (F0.c) { c = boxOf(P, -w / 2 + 0.05, w / 2 - 0.05, F0.d, F0.d + F0.c); if (c.x0 < q.x0 - 0.12 || c.x1 > q.x1 + 0.12 || c.z0 < q.z0 - 0.12 || c.z1 > q.z1 + 0.12) return null; for (const t of this.taken) if (t.s && hit(c, t, -0.04)) return null; }
    if (s) {
      const L = Array.isArray(F0.s) ? F0.s : [[0, F0.d / 2, 0, w, F0.d, F0.s]], g = this.B.slice();
      for (const e of L) { const o = boxOf(P, e[0] - e[3] / 2, e[0] + e[3] / 2, e[1] - e[4] / 2, e[1] + e[4] / 2); this.mark(g, o.x0, o.x1, o.z0, o.z1, this.y + e[2], this.y + e[2] + e[5]); }
      const fl = this.flood(g); this.nf++; let open = 0; for (let i = 0; i < g.length; i++) if (!g[i]) open++;
      if (fl.miss || fl.n < open * 0.9 || fl.n < this.free0 * 0.42) return null;
      return { b: b, c: c, g: g, L: L };
    }
    return { b: b, c: c };
  };
  RP.put = function (P, F0, m, name) {
    if (m.g) { this.B = m.g; for (const e of m.L) { const o = boxOf(P, e[0] - e[3] / 2, e[0] + e[3] / 2, e[1] - e[4] / 2, e[1] + e[4] / 2); G.solid(o.x0, o.x1, this.y + e[2], this.y + e[2] + e[5], o.z0, o.z1); } }
    const t = m.b; t.c = m.c; t.s = !!F0.s; t.P = P; t.F = F0; t.name = name; this.taken.push(t);
    F0.draw(P, this); if (F0.s) this.shade(m.b, F0.open || Array.isArray(F0.s) || F0.h - (typeof F0.s === 'number' ? F0.s : 0) > 0.3 || F0.chairs !== undefined);
    return t;
  };
  /* 가구 밑의 그늘: 바닥과 같은 무늬를 어둡게 깔아 물건이 바닥에 붙어 보이게 한다(그림뿐, 세모 몫에는 넣지 않는다) */
  RP.shade = function (b, open) {
    const G0 = this.H.ground, M = this.M, m = M.m;
    if (!G0) return;
    M.fine(() => {
      const e = 0.2, q = this.R, c = K.rgb(G0.c), y = this.y + (G0.dy || 0.0025), k = (x, z, v) => v * K.ao(x, z, G0.R, 0.3), x0 = b.x0 + 0.03, x1 = b.x1 - 0.03, z0 = b.z0 + 0.03, z1 = b.z1 - 0.03, X0 = Math.max(q.x0, x0 - e), X1 = Math.min(q.x1, x1 + e), Z0 = Math.max(q.z0, z0 - e), Z1 = Math.min(q.z1, z1 + e);
      const s = (ax, az, bx, bz, cx, cz, dx, dz) => M.quad(ax, y, az, bx, y, bz, cx, y, cz, dx, y, dz, c, k(ax, az, 0.45), k(bx, bz, 1), k(cx, cz, 1), k(dx, dz, 0.45));
      M.use(G0.t, 1, 2);
      if (open) M.quad(x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0, c, k(x0, z0, 0.45), k(x0, z1, 0.45), k(x1, z1, 0.45), k(x1, z0, 0.45));
      if (Z1 - z1 > 0.05) s(x0, z1, X0, Z1, X1, Z1, x1, z1); if (z0 - Z0 > 0.05) s(x1, z0, X1, Z0, X0, Z0, x0, z0);
      if (X1 - x1 > 0.05) s(x1, z1, X1, Z1, X1, Z0, x1, z0); if (x0 - X0 > 0.05) s(x0, z0, X0, Z0, X0, Z1, x0, z1);
    });
    M.m = m;
  };
  /* 벽에 붙여 놓는다. o: s 벽(목록), at 'corner' 구석부터 | 'mid' 가운데부터 | 없으면 아무 데나, near {x, z} 가까운 데부터, far {x, z} 먼 데부터. 놓은 것(또는 null)을 돌려준다 */
  RP.wall = function (F0, o, name) {
    if (!F0 || this.M.m > this.max && !(o && o.must)) return null;
    o = o || {};
    const C = [], r = this.r, top = F0.low || F0.h;
    (o.s ? (Array.isArray(o.s) ? o.s : [o.s]) : this.walls).forEach((s, i) => {
      const W = this.side[s]; if (W.top && F0.h > W.top + 0.1) return;
      const m = W.L / 2 - F0.w / 2 - 0.01;
      for (let t = -m; t <= m + 0.001; t += Math.max(0.12, Math.min(0.25, m / 6 || 1))) {
        const a = t - F0.w / 2, b = t + F0.w / 2;
        if (W.holes.some((e) => a < e.b + (e.door ? 0.14 : 0.0) && b > e.a - (e.door ? 0.14 : 0.0) && (e.door || top > e.y0 + 0.01))) continue;
        if (W.used.some((e) => a < e[1] && b > e[0] && top > e[2])) continue;
        let k = r() * 0.5 + (o.s ? i * 1.2 : 0); const p = W.P.at(t, F0.d / 2, 0);
        if (o.at === 'corner') k += (m - Math.abs(t)) * 1.4; else if (o.at === 'mid') k += Math.abs(t) * 1.2; else k += r() * 1.5;
        if (o.near) k += Math.hypot(p[0] - o.near.x, p[2] - o.near.z) * 1.5; if (o.far) k -= Math.hypot(p[0] - o.far.x, p[2] - o.far.z);
        if (o.win) k += W.holes.some((e) => !e.door && a < e.b && b > e.a) ? 0 : 3;
        C.push([k, s, t]);
      }
    });
    C.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < C.length && i < 46; i++) {
      const W = this.side[C[i][1]], P = W.P.sub(C[i][2], 0.015, 0, 0); P.th = W.P.th; P.c = W.P.c; P.s = W.P.s;
      const m = this.ok(P, F0);
      if (!m) continue;
      W.used.push([C[i][2] - F0.w / 2, C[i][2] + F0.w / 2, 0, F0.h]);
      const t = this.put(P, F0, m, name); t.side = C[i][1]; t.a = C[i][2]; return t;
    }
    return null;
  };
  /* 방 가운데에 놓는다. near에서 가까운 자리부터, th 방향(없으면 긴 쪽에 맞춘다) */
  RP.mid = function (F0, o, name) {
    if (!F0 || this.M.m > this.max) return null;
    o = o || {};
    const t0 = o.near || { x: this.cx, z: this.cz }, th = o.th !== undefined ? o.th : this.w >= this.d ? 0 : Math.PI / 2, C = [], q = this.R, g = o.gap === undefined ? 0.75 : o.gap, r = this.r;
    for (let x = q.x0 + 0.4; x < q.x1 - 0.3; x += 0.25) for (let z = q.z0 + 0.4; z < q.z1 - 0.3; z += 0.25) C.push([Math.sqrt((x - t0.x) * (x - t0.x) + (z - t0.z) * (z - t0.z)) + r() * 0.3, x, z]);
    C.sort((a, b) => a[0] - b[0]);
    this.nf = 0;
    /* 어림 재기: 물건과 둘레 틈의 네모를 원점에서 한 번만 구해 두고 자리마다 옮겨 견준다. 벽이나 놓인 가구에 틀림없이 걸리는 자리를 여기서 버린다(자리 대부분이 걸리므로 불러오는 시간이 준다) */
    const T0 = K.pose(this.M, 0, this.y, 0, th), O = boxOf(T0, -F0.w / 2 - g, F0.w / 2 + g, -g - F0.d / 2, F0.d / 2 + g), X0 = q.x0 - 0.100001 - O.x0, X1 = q.x1 + 0.100001 - O.x1, Z0 = q.z0 - 0.100001 - O.z0, Z1 = q.z1 + 0.100001 - O.z1;
    const S = this.taken.filter((e) => e.s).map((e) => [e.x0 + 0.120001 - O.x1, e.x1 - 0.120001 - O.x0, e.z0 + 0.120001 - O.z1, e.z1 - 0.120001 - O.z0]);
    next: for (let i = 0; i < C.length && i < 2400 && this.nf < 24; i++) {
      const x = C[i][1], z = C[i][2]; if (x < X0 || x > X1 || z < Z0 || z > Z1) continue;
      for (const e of S) if (x > e[0] && x < e[1] && z > e[2] && z < e[3]) continue next;
      const P0 = K.pose(this.M, C[i][1], this.y, C[i][2], th), P = P0.sub(0, -F0.d / 2, 0, 0); P.th = P0.th; P.c = P0.c; P.s = P0.s;
      const b = boxOf(P, -F0.w / 2 - g, F0.w / 2 + g, -g, F0.d + g);
      if (b.x0 < q.x0 - 0.1 || b.x1 > q.x1 + 0.1 || b.z0 < q.z0 - 0.1 || b.z1 > q.z1 + 0.1) continue;
      if (this.taken.some((e) => e.s && hit(b, e, -0.12))) continue;
      const m = this.ok(P, F0); if (m) return this.put(P, F0, m, name);
    }
    return null;
  };
  /* 벽에 건다: 그림 이름, 폭, 높이, 밑의 높이 */
  RP.hang = function (n, w, h, y, o) {
    o = o || {};
    const C = [], r = this.r;
    for (const s of o.s ? [].concat(o.s) : this.walls) { const W = this.side[s]; if (W.top && y + h > W.top) continue; const m = W.L / 2 - w / 2 - 0.08; for (let t = -m; t <= m; t += 0.2) { const a = t - w / 2, b = t + w / 2; if (W.holes.some((e) => a < e.b + 0.1 && b > e.a - 0.1 && y < e.y1 + 0.08 && y + h > e.y0 - 0.08) || W.used.some((e) => a < e[1] + 0.05 && b > e[0] - 0.05 && y < e[3] + 0.03 && y + h > e[2] - 0.03)) continue; const p = W.P.at(t, 0.3, 0); if (this.avoid.some((e) => e.x1 - e.x0 > 1.9 && p[0] > e.x0 && p[0] < e.x1 && p[2] > e.z0 && p[2] < e.z1)) continue; if (this.solids.some((e) => p[0] > e.x0 - 0.1 && p[0] < e.x1 + 0.1 && p[2] > e.z0 - 0.1 && p[2] < e.z1 + 0.1)) continue; C.push([(o.near ? Math.hypot(p[0] - o.near.x, p[2] - o.near.z) : r() * 3) + (o.mid ? Math.abs(t) : 0), s, t]); } }
    if (!C.length || y + h > this.h - 0.04) return null;
    C.sort((a, b) => a[0] - b[0]);
    const W = this.side[C[0][1]], t = C[0][2];
    W.used.push([t - w / 2, t + w / 2, y, y + h]);
    if (o.board) { this.M.use(T.wood, 1, 2); W.P.box(t, 0.02, y - 0.03, w + 0.06, 0.04, h + 0.06, o.board, 'turl'); }
    G.pic(n, W.P, t, o.board ? 0.045 : 0.018, y, w, h, o.k || 0.97);
    return { s: C[0][1], t: t, P: W.P };
  };
  /* 바닥에 깐다: 빈자리에서 가운데 가까운 곳 */
  RP.rug = function (n, w, d, near) {
    const c = near || { x: this.cx, z: this.cz }, th = this.w >= this.d ? 0 : Math.PI / 2, q = this.R, ex = th ? d : w, ez = th ? w : d;
    if (ex > this.w - 0.6 || ez > this.d - 0.6) return;
    const x = G.clamp(c.x, q.x0 + ex / 2 + 0.1, q.x1 - ex / 2 - 0.1), z = G.clamp(c.z, q.z0 + ez / 2 + 0.1, q.z1 - ez / 2 - 0.1);
    if (this.avoid.some((a) => a.x1 - a.x0 > 1.9 && hit({ x0: x - ex / 2, x1: x + ex / 2, z0: z - ez / 2, z1: z + ez / 2 }, a, 0) && this.f === 0 && a.z1 - a.z0 < 1.4)) return;
    G.pic(n, K.pose(this.M, x, this.y, z, th), 0, 0, 0.004 + (this.lay = this.lay + 0.003), w, d, 0.98, true);
  };
  RP.litter = function (n, kinds) {
    const r = this.r, q = this.R;
    this.M.fine(() => { for (let i = 0; i < n; i++) { const x = q.x0 + 0.4 + r() * (this.w - 0.8), z = q.z0 + 0.4 + r() * (this.d - 0.8), a = r() * 6.28, k = pick(r, kinds || ['sheet', 'sheet', 'news']); if (this.taken.some((t) => x > t.x0 - 0.2 && x < t.x1 + 0.2 && z > t.z0 - 0.2 && z < t.z1 + 0.2) || this.H.b !== undefined && this.avoid.some((t) => x > t.x0 - 0.2 && x < t.x1 + 0.2 && z > t.z0 - 0.2 && z < t.z1 + 0.2 && this.f > 0)) continue; G.pic(k, K.pose(this.M, x, this.y, z, a), 0, 0, 0.012 + i * 0.0015, k === 'news' ? 0.38 : 0.21, k === 'news' ? 0.5 : 0.29, 0.95, true); } });
  };
  /* 재: 문턱과 깨진 창 밑, 구석에 쌓인 낮은 더미 */
  RP.drift = function (p, a, R, h, n) {
    const M = this.M, r = this.r, c = K.dim(0x7d7970, 0.9), P = p; M.use(T.dirt, 1, 2);
    const o = P.at(a, 0.03, h), pt = []; n = n || 6;
    for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI, k = R * (0.72 + r() * 0.42); pt.push(P.at(a + Math.cos(t) * k, 0.02 + Math.sin(t) * k * 0.8, 0.006)); }
    for (let i = 0; i < n; i++) M.tri(o, pt[i + 1], pt[i], c, 1.12, 0.75, 0.75);
  };
  RP.curtains = function (kind) {
    const r = this.r, c = K.dim(pick(r, kind === 'clinic' ? [0xc9d6d4] : [0x7f5a4a, 0x5d7488, 0xb09a62, 0x6b6f56, 0xb8b09a]), 1);
    for (const s of SIDES) for (const e of this.side[s].holes) {
      if (e.door || e.b - e.a > 2 || r() < 0.24) continue;
      const P = this.side[s].P, w = e.b - e.a, y0 = Math.max(0.1, e.y0 - 0.18), y1 = Math.min(this.h - 0.06, e.y1 + 0.12), one = r();
      this.M.use(T.wood, 1, 2); P.box((e.a + e.b) / 2, 0.07, y1, w + 0.5, 0.03, 0.03, 0x54402c, 'tfu');
      this.M.use(T.cloth, 1, 2);
      for (const k of [-1, 1]) {
        if (one < 0.2 && k < 0) continue;
        const o = k < 0 ? e.a - 0.18 : e.b + 0.18, l = (0.26 + r() * 0.16) * -k, y = one > 0.85 && k > 0 ? y0 + 0.3 : y0, m = 2;
        for (let i = 0; i < m; i++) P.face([o + (l * i) / m, 0.05 + (i % 2) * 0.06, y], [o + (l * (i + 1)) / m, 0.05 + ((i + 1) % 2) * 0.06, y], [o + (l * (i + 1)) / m * 1.12, 0.06 + ((i + 1) % 2) * 0.03, y1], [o + (l * i) / m, 0.06 + (i % 2) * 0.03, y1], c, i % 2 ? [0.72, 0.8, 0.95, 0.85] : [0.95, 0.8, 0.95, 1.05], [0, 1, 0], true);
      }
      this.side[s].used.push([e.a - 0.2, e.a, y0, y1], [e.b, e.b + 0.2, y0, y1]);
    }
  };
  /* 천장의 등: 'bulb' 갓등, 'tube' 형광등, 'cage' 작업등. 켜져 있으면 둘레 천장이 밝다 */
  RP.lamps = function (kind) {
    const M = this.M, r = this.r, long = this.w >= this.d, L = long ? this.w : this.d, n = L > 9 ? 2 : 1, off = this.avoid.filter((a) => a.x1 - a.x0 > 1.9 || a.z1 - a.z0 > 1.9);
    for (let i = 0; i < n; i++) {
      const u = -L / 2 + ((i + 0.5) * L) / n; let x = this.cx + (long ? u : 0), z = this.cz + (long ? 0 : u);
      for (const a of off) if (x > a.x0 - 0.4 && x < a.x1 + 0.4 && z > a.z0 - 0.4 && z < a.z1 + 0.4) { if (long) z = a.z0 < this.cz ? a.z1 + 0.7 : a.z0 - 0.7; else x = a.x0 < this.cx ? a.x1 + 0.7 : a.x0 - 0.7; }
      const P = K.pose(M, x, this.y, z, long ? 0 : Math.PI / 2), h = this.h, on = r() < 0.62, lit = on && !G.lamp ? 2 : 1;
      if (G.lamp) { G.roomLamps = true; if (on) G.lamp(x, this.y + h - (kind === 'tube' ? 0.24 : kind === 'cage' ? 0.66 : 0.5), z, { r: this.w * this.d > 40 ? 11 : 9, k: this.w * this.d > 40 ? 0.3 : 0.19, cool: kind === 'tube' }); else G.lampDead.push([x, this.y + h - 0.5, z]); }      // 빛은 lamp.js가 낸다(날씨에 따라 켜지고 총에 맞으면 꺼진다)
      if (on && !G.lamp) { const g = K.rgb(0xddd5c2), R = 1.25; M.use(T.plaster, 1, 2); for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283, b = ((k + 1) / 6) * 6.283; M.tri([x, this.y + h - 0.012, z], [x + Math.cos(a) * R, this.y + h - 0.012, z + Math.sin(a) * R], [x + Math.cos(b) * R, this.y + h - 0.012, z + Math.sin(b) * R], g, 1.75, 0.96, 0.96); } }
      if (kind === 'tube') { M.use(T.steel, 1, 2); P.box(0, 0, h - 0.13, 1.3, 0.16, 0.06, 0xc6cac4, 'frlkt'); for (const s of [-0.5, 0.5]) P.box(s, 0, h - 0.07, 0.02, 0.02, 0.07, 0x50585c, 'fr'); M.use(T.plaster, lit, 2); P.box(0, 0, h - 0.165, 1.2, 0.09, 0.035, on ? 0xf4f6ee : 0xb9bcb4, 'ufrlk'); }
      else if (kind === 'cage') { M.use(T.steel, 1, 2); P.box(0, 0, h - 0.5, 0.02, 0.02, 0.5, 0x2a2c30, 'frlk'); P.cyl(0, 0, h - 0.62, 0.24, 0.06, 0.14, 8, 0x3f5a52); M.use(T.plaster, lit, 2); P.cyl(0, 0, h - 0.7, 0.05, 0.08, 0.1, 6, on ? 0xffe2a8 : 0xb8b4a4); P.box(0, 0, h - 0.7, 0.1, 0.1, 0.01, on ? 0xffe2a8 : 0xb8b4a4, 'u'); }
      else { M.use(T.steel, 1, 2); P.box(0, 0, h - 0.34, 0.015, 0.015, 0.34, 0x2a2c30, 'frlk'); M.use(T.cloth, 1, 2); P.cyl(0, 0, h - 0.52, 0.22, 0.1, 0.18, 8, pick(r, [0xc9b27a, 0x5d7488, 0xb8684a, 0xd8d0b8])); M.use(T.plaster, lit, 2); P.cyl(0, 0, h - 0.55, 0.05, 0.07, 0.12, 6, on ? 0xffe2a8 : 0xc2bda9); P.box(0, 0, h - 0.55, 0.1, 0.1, 0.01, on ? 0xffe2a8 : 0xc2bda9, 'u'); }
    }
  };
  /* 식탁 둘레의 걸상: 앞쪽 둘과 양 끝 */
  RP.chairs = function (t, n, kind) {
    if (!t) return;
    const r = this.r, w = t.F.w, d = t.F.d, S = [[-w / 4, d + 0.02, Math.PI], [w / 4, d + 0.02, Math.PI], [w / 2 + 0.02, d / 2, Math.PI * 1.5], [-w / 2 - 0.02, d / 2, Math.PI / 2], [w / 4, -0.02, 0], [-w / 4, -0.02, 0]], c = pick(r, K.pals.WOOD);
    let m = 0;
    for (const s of S) {
      if (m >= n) break;
      const out = s[2] === Math.PI ? [0, 1] : s[2] === 0 ? [0, -1] : s[2] > 4 ? [1, 0] : [-1, 0], e = 0.5 + r() * 0.12, F0 = F[kind || 'chair'](r, { col: c });
      const P = t.P.sub(s[0] + out[0] * e, s[1] + out[1] * e, 0, s[2] === Math.PI ? Math.PI : s[2] === 0 ? 0 : out[0] > 0 ? -Math.PI / 2 : Math.PI / 2), b = P.at(0, F0.d / 2, 0), q = { x0: b[0] - 0.22, x1: b[0] + 0.22, z0: b[2] - 0.22, z1: b[2] + 0.22 }, R = this.R;
      if (q.x0 < R.x0 || q.x1 > R.x1 || q.z0 < R.z0 || q.z1 > R.z1 || this.avoid.some((a) => hit(q, a, -0.05)) || this.taken.some((e) => e !== t && hit(q, e, -0.02)) || this.loot.some((l) => l.x > q.x0 - 0.2 && l.x < q.x1 + 0.2 && l.z > q.z0 - 0.2 && l.z < q.z1 + 0.2)) continue;
      const J = K.pose(this.M, P.x, P.y, P.z, P.th + (r() - 0.5) * 0.5);
      F0.draw(J, this); q.s = false; this.taken.push(q); m++;
    }
  };
  RP.doorAt = function () { for (const s of SIDES) for (const e of this.side[s].holes) if (e.door) { const p = this.side[s].P.at((e.a + e.b) / 2, 0.8, 0); return { x: p[0], z: p[2], s: s }; } return { x: this.cx, z: this.cz, s: 's' }; };
  /* 가장 넓게 비어 있는 벽(칠판 걸 자리) */
  RP.clearSide = function (w, y0, y1) { let best = null, bl = w; for (const s of SIDES) { const W = this.side[s]; let run = 0; for (let t = -W.L / 2; t <= W.L / 2; t += 0.1) { if (W.holes.some((e) => t > e.a - 0.1 && t < e.b + 0.1 && y0 < e.y1 && y1 > e.y0)) run = 0; else { run += 0.1; const p = W.P.at(t, 0.3, 0); if (this.avoid.some((a) => p[0] > a.x0 && p[0] < a.x1 && p[2] > a.z0 && p[2] < a.z1)) run = 0; if (run > bl + 0.05) { bl = run; best = { s: s, a: t - run / 2 }; } } } } return best; };

  /* ── 차림 ── 쓰임새마다 큰 것부터 차례로 */
  const wallpaperThings = (E, n) => { const r = E.r, L = [['photo1', 0.42, 0.34, 1.5], ['photo2', 0.62, 0.44, 1.45], ['cal', 0.36, 0.48, 1.35], ['clock', 0.36, 0.36, 1.85], ['ink', 1.1, 0.42, 1.6], ['mirror', 0.42, 0.6, 1.3]]; for (let i = 0; i < n; i++) { const e = L.splice((r() * L.length) | 0, 1)[0]; if (e) E.hang(e[0], e[1], e[2], e[3]); } };
  const LAY = {
    home: (E) => {
      const r = E.r, door = E.doorAt(), v = r(), A = E.area, up = E.f > 0 || E.H.part > 0 && E.H.parts > 1 && !E.H.front, one = E.n === 1 && E.H.parts < 2;
      E.lamps('bulb');
      if (up || E.H.bed) {
        if (v < 0.4) {                                       // 어른 방
          const b = E.wall(F.bed(r, { head: true, wide: A > 13 }), { at: 'mid', far: door }) || E.wall(F.bed(r), { at: 'corner' });
          if (b) { E.wall(F.night(r), { s: b.side, near: b.P }); if (A > 14) E.wall(F.night(r), { s: b.side, near: b.P }); }
          E.wall(F.robe(r), { at: 'corner' }); E.wall(F.chest(r), { at: 'mid' }); if (A > 22) { E.wall(F.sofa(r, { n: 2 })); E.wall(F.shelf(r)); } if (A > 34) { E.wall(F.desk(r, { pc: false })); }
        } else if (v < 0.72) {                               // 아이들 방
          const b = r() < 0.5 && E.wall(F.bunk(r), { at: 'corner' }) || E.wall(F.bed(r), { at: 'corner' }); if (A > 15 && b) E.wall(F.bed(r), { at: 'corner' });
          E.wall(F.desk(r, { w: 1.15 }), { win: true }); E.wall(F.shelf(r, { w: 0.9, h: 1.45 })); E.wall(F.robe(r), { at: 'corner' }); E.wall(F.globe(r)); E.hang('post2', 0.6, 0.84, 1.15); E.hang('map', 0.9, 0.64, 1.3);
          toys(E);
        } else {                                             // 온돌방
          E.wall(F.robe(r, { n: 3 }), { at: 'corner' }); E.wall(F.chest(r), { at: 'corner' }); E.wall(F.mat(r), { at: 'corner' }); if (A > 13) E.wall(F.mat(r), { at: 'corner' }); E.wall(F.screen(r), { at: 'mid' });
          const t = E.mid(F.lowtable(r), { gap: 0.55 }); cushions(E, t, 3); E.wall(F.tv(r)); E.hang('ink', 1.3, 0.5, 1.6);
        }
        E.rug(pick(r, ['rug1', 'rug2', 'rug3']), 2.1, 1.5); wallpaperThings(E, 2 + (A > 20 ? 1 : 0)); if (A > 16) E.wall(F.plant(r), { at: 'corner' }); E.wall(F.robeRack(r), { near: door });
      } else {
        const k = E.wall(F.kitchen(r, { full: true, w: A > 24 ? 2.3 : 1.8 }), { at: 'corner', far: door }) || E.wall(F.kitchen(r, { w: 1.7 }), { far: door });
        if (k) E.wall(F.fridge(r), { near: k.P });
        const t = A > 17 ? E.mid(F.table(r), { near: k ? k.P.at ? { x: (k.P.x + E.cx) / 2, z: (k.P.z + E.cz) / 2 } : null : null, gap: 0.62 }) || E.wall(F.table(r, { w: 1.1, d: 0.75 })) : E.wall(F.table(r, { w: 0.95, d: 0.7 }));
        E.chairs(t, A > 24 ? 4 : 2);
        if (one || A < 15) { E.wall(F.bed(r), { at: 'corner' }); if (A > 16) E.wall(F.robe(r), { at: 'corner' }); if (A > 40) E.wall(F.bed(r), { at: 'corner' }); }
        if (A > 26) { const s = E.wall(F.sofa(r), { at: 'mid' }); if (s) { const o = { n: 's', s: 'n', w: 'e', e: 'w' }[s.side]; E.wall(F.tv(r), { s: o, near: s.P }); const p = s.P.at(0, 1.55, 0); E.rug(pick(r, ['rug1', 'rug2', 'rug3']), 2.2, 1.55, { x: p[0], z: p[2] }); E.mid(F.lowtable(r), { near: { x: p[0], z: p[2] }, th: s.P.th, gap: 0.1 }); } }
        else E.rug(pick(r, ['rug1', 'rug2', 'rug3']), 1.7, 1.2);
        E.wall(F.shelf(r, { kind: v < 0.5 ? 'book' : 'jars' })); if (v < 0.5) E.wall(F.jarpots(r, { n: 2 }), { at: 'corner' }); E.wall(F.robeRack(r), { near: door }); if (A > 20) E.wall(F.plant(r), { at: 'corner' });
        wallpaperThings(E, 3); if (r() < 0.5) E.hang('post4', 0.5, 0.7, 1.25, { near: door });
      }
      E.curtains('home');
    },
    office: (E) => {
      const r = E.r, A = E.area, n = Math.max(1, Math.min(7, Math.round(A / 11))), door = E.doorAt();
      E.lamps('tube'); E.hang('white', 1.6, 0.9, 1.05, { board: 0x6d7478, mid: true });
      if (A > 44) { const t = E.mid(F.table(r, { w: 2.2, d: 1.0, n: 6 }), { gap: 0.7 }); E.chairs(t, 6); }
      for (let i = 0; i < n; i++) E.wall(F.desk(r), { win: r() < 0.7 });
      E.wall(F.cabinet(r), { at: 'corner' }); E.wall(F.shelf(r, { kind: 'binder', w: 1.2 })); if (A > 24) { E.wall(F.cabinet(r)); E.wall(F.copier(r)); E.wall(F.shelf(r, { kind: 'binder' })); }
      E.wall(F.water(r), { near: door }); E.wall(F.plant(r), { at: 'corner' }); if (A > 34) E.wall(F.sofa(r, { n: 2 }), { near: door });
      E.hang('clock', 0.36, 0.36, 1.95); E.hang('map', 1.1, 0.78, 1.25); E.hang('notice', 1.3, 0.8, 1.1); E.hang('cal', 0.36, 0.48, 1.35); E.litter(5 + A / 9);
    },
    shop: (E) => {
      const r = E.r, A = E.area, door = E.doorAt(), Q = E.side[door.s].P, sd = r() < 0.5 ? 1 : -1, p = Q.at((E.side[door.s].holes.find((e) => e.door) || { b: 1 }).b * sd + sd * 1.5, 2.0, 0);
      E.lamps('tube');
      const c = E.mid(F.counter(r, { w: A > 26 ? 2.1 : 1.5 }), { near: { x: p[0], z: p[2] }, th: Q.th + Math.PI / 2 * (sd > 0 ? -1 : 1), gap: 0.72 }) || E.wall(F.counter(r, { w: 1.4 }), { near: door });
      if (c) E.hang('menu', 0.9, 0.58, 1.5, { near: c.P });
      E.wall(F.cooler(r), { far: door }); const m = Math.min(6, 2 + A / 12);
      for (let i = 0; i < m; i++) E.wall(F.shelf(r, { kind: r() < 0.72 ? 'goods' : 'jars', w: 1.25, d: 0.4, empty: 0.16 }), {});
      for (let i = 0; i < (A > 60 ? 3 : A > 24 ? 2 : A > 18 ? 1 : 0); i++) E.mid(F.gondola(r, { w: A > 40 ? 2.2 : 1.7 }), { gap: 0.85 });
      E.wall(F.freezer(r), { win: true }); E.wall(F.crates(r)); E.wall(F.sacks(r)); if (A > 40) E.wall(F.vending(r), { near: door });
      E.hang('post2', 0.55, 0.77, 1.2); E.hang('post5', 0.55, 0.77, 1.2); E.hang('clock', 0.36, 0.36, 1.9); E.hang('cal', 0.36, 0.48, 1.35); E.litter(4);
    },
    inn: (E) => {
      const r = E.r, A = E.area, door = E.doorAt();
      if (E.f === 0 && !(E.H.parts > 2 && !E.H.front)) {
        E.lamps('bulb'); const Q = E.side[door.s].P, sd = r() < 0.5 ? 1 : -1, p = Q.at(sd * 2.4, 2.6, 0), c = E.mid(F.counter(r, { inn: true, w: A > 26 ? 2.4 : 1.6 }), { near: { x: p[0], z: p[2] }, th: Q.th + Math.PI / 2 * (sd > 0 ? -1 : 1), gap: 0.75 }) || E.wall(F.counter(r, { inn: true, w: 1.5 }));
        if (c) E.hang('hooks', 1.0, 0.62, 1.25, { near: c.P });
        const s = E.wall(F.sofa(r), { at: 'mid' }); if (s) { const e = s.P.at(0, 1.4, 0); E.rug('rug1', 2.2, 1.55, { x: e[0], z: e[2] }); E.mid(F.lowtable(r), { near: { x: e[0], z: e[2] }, th: s.P.th, gap: 0.1 }); }
        E.wall(F.sofa(r, { n: 2 })); E.wall(F.tv(r)); E.wall(F.vending(r), { near: door }); E.wall(F.plant(r), { at: 'corner' }); E.wall(F.plant(r), { near: door }); E.wall(F.luggage(r), { near: door }); E.wall(F.shelf(r)); E.wall(F.screen(r));
        if (A > 40) { const t = E.wall(F.table(r)); E.chairs(t, 3); }
        E.hang('photo2', 0.9, 0.62, 1.4); E.hang('ink', 1.5, 0.57, 1.55); E.hang('clock', 0.4, 0.4, 1.9); E.hang('post2', 0.55, 0.77, 1.2, { near: door }); E.hang('map', 1.0, 0.72, 1.3);
      } else {
        E.lamps('bulb');
        const n = A > 34 ? 3 : A > 15 ? 2 : 1; let b = null;
        for (let i = 0; i < n; i++) { const e = E.wall(F.bed(r, { head: true, quilt: 1 + (i % 2) }), b ? { s: b.side, near: b.P } : { at: 'corner', far: door }) || E.wall(F.bed(r), { at: 'corner' }); if (e) { E.wall(F.night(r), { s: e.side, near: e.P }); b = b || e; } }
        E.wall(F.robe(r), { at: 'corner' }); E.wall(F.tv(r), { at: 'mid' }); if (A > 13) { const t = E.wall(F.table(r, { w: 0.9, d: 0.65, n: 2 }), { win: true }); E.chairs(t, 2); } E.wall(F.basin(r)); E.wall(F.luggage(r)); if (A > 24) { E.wall(F.sofa(r, { n: 2 })); E.wall(F.screen(r)); E.wall(F.chest(r)); }
        E.rug(pick(r, ['rug1', 'rug2', 'rug3']), 1.9, 1.35); E.hang('ink', 1.1, 0.42, 1.6); E.hang('photo2', 0.6, 0.42, 1.5); E.hang('clock', 0.32, 0.32, 1.9);
      }
      E.curtains('inn');
    },
    school: (E) => {
      const r = E.r, A = E.area, b = A > 20 && E.clearSide(2.2, 0.9, 1.9);
      E.lamps('tube');
      if (b) {                                               // 교실: 칠판을 보는 책걸상 줄
        const W = E.side[b.s], L = W.L, w = Math.min(2.9, 2.2 + r() * 0.7), D = (b.s === 'n' || b.s === 's' ? E.d : E.w); E.M.use(T.wood, 1, 2); W.P.box(b.a, 0.02, 0.86, w + 0.1, 0.05, 1.08, 0x6d5233, 'turl'); W.P.box(b.a, 0.08, 0.84, w, 0.1, 0.03, 0x8f6d47, 'tfrl'); G.pic('black', W.P, b.a, 0.047, 0.9, w, 1.0, 1); W.used.push([b.a - w / 2, b.a + w / 2, 0.84, 1.95]);
        E.wall(F.podium(r), { s: b.s, near: { x: W.P.at(b.a + 1.2, 1, 0)[0], z: W.P.at(b.a + 1.2, 1, 0)[2] } });
        let n = 0; const mx = Math.min(12, Math.round(A / 4.6));
        for (let j = 0; j < 5; j++) for (let i = -4; i <= 4; i++) { const a = b.a + i * 1.12, e = 2.0 + j * 1.42; if (Math.abs(a) > L / 2 - 0.45 || e > D - 1.3 || n >= mx) continue; const F0 = F.sdesk(r), P = W.P.sub(a + (r() - 0.5) * 0.1, e, 0, 0); P.th = W.P.th; P.c = W.P.c; P.s = W.P.s; F0.d = 1.35; const m = E.M.m < E.max * 1.05 && E.ok(P, F0); if (m) { E.put(P, F0, m); n++; } }
        E.wall(F.lockers(r), { far: W.P }); E.wall(F.shelf(r, { kind: 'book', h: 1.3, w: 1.1 }), { far: W.P }); E.wall(F.organ(r)); E.wall(F.globe(r), { near: W.P }); E.wall(F.plant(r), { at: 'corner' }); if (A > 30) E.wall(F.stove(r), { at: 'mid' });
        E.hang('clock', 0.36, 0.36, 2.0, { near: W.P }); E.hang('map', 1.3, 0.92, 1.1); E.hang('notice', 1.4, 0.85, 1.1); E.hang('post4', 0.55, 0.77, 1.2); E.hang('post2', 0.55, 0.77, 1.2);
      } else {                                               // 교무실·자료실
        E.wall(F.desk(r), { win: true }); if (A > 12) E.wall(F.desk(r)); E.wall(F.cabinet(r), { at: 'corner' }); E.wall(F.shelf(r, { kind: 'book' })); E.wall(F.shelf(r, { kind: 'binder' })); E.wall(F.globe(r)); E.wall(F.lockers(r, { n: 1 })); E.hang('map', 1.0, 0.72, 1.25); E.hang('cal', 0.36, 0.48, 1.35);
      }
      E.litter(4 + A / 10, ['sheet']);
    },
    clinic: (E) => {
      const r = E.r, A = E.area, door = E.doorAt(), wait = E.f === 0 && A > 14;
      E.lamps('tube');
      if (wait) { E.wall(F.bench(r, { w: 1.6 }), { near: door }); if (A > 40) E.wall(F.bench(r, { w: 1.6 }), { near: door }); E.wall(F.desk(r), { win: true }); }
      const n = Math.max(1, Math.min(5, Math.round((A - (wait ? 16 : 0)) / 11)));
      for (let i = 0; i < n; i++) { const b = E.wall(F.cbed(r), { at: r() < 0.5 ? 'corner' : undefined, far: door }); if (b) { E.wall(F.iv(r), { s: b.side, near: b.P }); drape(E, b); } }
      E.wall(F.medcab(r)); E.wall(F.basin(r)); if (A > 22) { E.wall(F.medcab(r)); E.wall(F.cabinet(r)); } E.wall(F.shelf(r, { kind: 'jars', w: 0.95, h: 1.7 })); if (A > 18) E.mid(F.wheel(r), { gap: 0.2, near: door });
      E.hang('eye', 0.4, 0.8, 1.1); E.hang('aid', 0.42, 0.48, 1.3); E.hang('clock', 0.36, 0.36, 1.9); E.hang('post4', 0.55, 0.77, 1.2); E.curtains('clinic'); E.litter(3, ['sheet']);
    },
    barracks: (E) => {
      const r = E.r, A = E.area, door = E.doorAt(), n = Math.max(1, Math.min(6, Math.round(A / 13)));
      E.lamps('cage');
      let b = null;
      for (let i = 0; i < n; i++) { b = E.wall(F.bunk(r), { at: i ? undefined : 'corner', far: door }) || b; if (b && i % 2) E.wall(F.footlocker(r), { near: b.P }); }
      E.wall(F.lockers(r), { near: door }); E.wall(F.guns(r)); if (A > 22) { const t = E.mid(F.table(r, { w: 1.7, d: 0.85 }), { gap: 0.7 }); E.chairs(t, 4, 'stool'); E.wall(F.stove(r), { at: 'mid' }); E.wall(F.lockers(r)); }
      E.wall(F.crates(r, { st: 'st1' })); E.wall(F.footlocker(r)); E.hang('map', 1.3, 0.92, 1.1); E.hang('notice', 1.2, 0.73, 1.15); E.hang('post1', 0.55, 0.77, 1.2); E.hang('clock', 0.36, 0.36, 1.95); E.litter(3);
    },
    work: (E) => {
      const r = E.r, A = E.area, door = E.doorAt();
      E.lamps('cage'); E.wall(F.workbench(r, { board: true, w: A > 20 ? 2.2 : 1.7 }), { at: 'mid' });
      const L = A > 18 ? [F.lathe, F.press, F.rack] : [F.press, F.rack]; for (const f of L) E.wall(f(r), {});
      if (A > 34) { const m = E.mid(r() < 0.5 ? F.engine(r) : F.lathe(r), { gap: 0.85 }); if (m) hazard(E, m); E.wall(F.workbench(r), { win: true }); E.wall(F.drum(r, { n: 3 }), { at: 'corner' }); }
      E.wall(F.drum(r, { n: A > 14 ? 2 : 1 }), { at: 'corner' }); E.wall(F.tires(r), { at: 'corner' }); E.wall(F.crates(r, { st: 'st2' })); E.wall(F.tools(r)); if (A > 26) { E.wall(F.lockers(r, { n: 1 })); E.wall(F.rack(r)); E.mid(F.cart(r), { gap: 0.2, near: door }); }
      E.hang('post1', 0.6, 0.84, 1.2); E.hang('aid', 0.42, 0.48, 1.35); E.hang('clock', 0.36, 0.36, 1.95); E.hang('cal', 0.36, 0.48, 1.35); stains(E, 3);
    },
    store: (E) => {
      const r = E.r, A = E.area, door = E.doorAt(), n = Math.max(1, Math.min(7, Math.round(A / 13)));
      E.lamps('cage');
      for (let i = 0; i < n; i++) E.wall(F.rack(r, { w: A > 20 ? 2.4 : 1.7 }), { far: i ? undefined : door });
      const m = A > 90 ? 5 : A > 40 ? 3 : A > 22 ? 1 : 0; for (let i = 0; i < m; i++) E.mid(i % 2 ? F.gondolaCrates(r) : F.crates(r), { gap: 0.9 });
      E.wall(F.sacks(r)); E.wall(F.crates(r), { at: 'corner' }); E.wall(F.drum(r, { n: 2 }), { at: 'corner' }); if (A > 26) { E.wall(F.sacks(r)); E.wall(F.crates(r)); E.mid(F.cart(r), { gap: 0.2, near: door }); E.wall(F.drum(r, { n: 3 })); }
      E.hang('notice', 1.0, 0.6, 1.2, { near: door }); E.hang('post1', 0.55, 0.77, 1.2); stains(E, 2);
    },
    boat: (E) => {
      const r = E.r, A = E.area, door = E.doorAt();
      E.lamps('cage'); E.wall(F.nets(r), { at: 'corner' }); E.wall(F.workbench(r, { board: r() < 0.5 }), { win: true }); E.wall(F.oars(r), { at: 'corner' }); E.wall(F.buoys(r)); E.wall(F.rack(r, { w: 1.7 })); E.wall(F.crates(r, { st: 'st5' })); E.wall(F.rope(r)); E.wall(F.drum(r, { n: 2 }), { at: 'corner' });
      if (A > 24) { E.wall(F.nets(r)); const t = E.mid(F.table(r), { gap: 0.7 }); E.chairs(t, 3, 'stool'); E.wall(F.stove(r)); E.wall(F.harvest(r)); } if (A > 40) { E.wall(F.rack(r)); E.wall(F.buoys(r)); }
      E.wall(F.robeRack(r), { near: door }); E.hang('map', 1.2, 0.85, 1.15); E.hang('photo2', 0.6, 0.42, 1.5); E.hang('cal', 0.36, 0.48, 1.35); stains(E, 2);
    },
    farm: (E) => {
      const r = E.r, A = E.area, door = E.doorAt();
      E.lamps('cage'); E.wall(F.hay(r), { at: 'corner' }); E.wall(F.sacks(r)); E.wall(F.harvest(r)); E.wall(F.tools(r), { near: door }); E.wall(F.seedlings(r), { win: true }); E.wall(F.jarpots(r)); E.wall(F.rack(r, { w: 1.7 }));
      if (A > 22) { E.wall(F.hay(r), { at: 'corner' }); E.wall(F.workbench(r)); E.wall(F.trough(r)); E.mid(F.cart(r), { gap: 0.2, near: door }); E.wall(F.drum(r, { n: 2 })); } if (A > 40) { E.mid(F.hay(r), { gap: 0.9 }); E.wall(F.crates(r, { st: 'st4' })); E.wall(F.sacks(r)); }
      E.hang('cal', 0.36, 0.48, 1.35); E.hang('post5', 0.55, 0.77, 1.2); straw(E, 5);
    },
    bare: (E) => {
      const r = E.r, A = E.area; if (r() < 0.6) E.lamps('bulb');
      E.wall(F.fallen(r)); E.wall(F.rubble(r), { at: 'corner' }); if (A > 14) { E.wall(F.crates(r)); E.wall(F.mat(r), { at: 'corner' }); } if (A > 28) { E.mid(F.rubble(r), { gap: 0.9 }); E.wall(F.tires(r)); E.wall(F.drum(r, { n: 2 }), { at: 'corner' }); E.wall(F.shelf(r, { kind: 'jars', empty: 0.7 })); } E.wall(F.chair(r)); if (A > 40) E.wall(F.rubble(r));
      E.hang('post3', 0.5, 0.7, 1.2); E.hang('post4', 0.5, 0.7, 1.2); E.litter(6 + A / 6); for (const s of SIDES) if (r() < 0.7) E.drift(E.side[s].P, (r() - 0.5) * E.side[s].L * 0.7, 0.7 + r() * 0.5, 0.12);
    },
    hall: (E) => {
      const r = E.r; E.lamps({ home: 'bulb', inn: 'bulb', work: 'cage', store: 'cage', barracks: 'cage' }[E.H.use] || 'tube');
      E.wall(F.bench(r, { w: 1.3 })); E.wall(F.plant(r), { at: 'corner' }); if (r() < 0.6) E.wall(F.water(r)); E.hang('notice', 1.2, 0.73, 1.15); E.hang('photo2', 0.6, 0.42, 1.5); E.hang('clock', 0.36, 0.36, 1.95); E.hang('post4', 0.5, 0.7, 1.2); E.hang('aid', 0.42, 0.48, 1.3); E.litter(3);
    }
  };
  F.gondolaCrates = (r) => { const a = F.crates(r); return a; };
  function toys(E) { const r = E.r, M = E.M; M.fine(() => { for (let i = 0; i < 5; i++) { const x = E.cx + (r() - 0.5) * 1.8, z = E.cz + (r() - 0.5) * 1.4; if (E.taken.some((t) => x > t.x0 && x < t.x1 && z > t.z0 && z < t.z1)) continue; const P = K.pose(M, x, E.y, z, r() * 3), c = pick(r, [0x3f6d86, 0xb98a34, 0x9a4e3a, 0xd8d0b8]); M.use(T.plaster, 1, 2); if (i === 0) { P.cyl(0, 0, 0, 0.05, 0.12, 0.08, 7, c); P.cyl(0, 0, 0.08, 0.12, 0.05, 0.1, 7, 0xe2dccb, 't'); } else if (i === 1) { P.box(0, 0, 0.05, 0.3, 0.12, 0.08, c, 'tfrlk'); P.box(-0.04, 0, 0.13, 0.14, 0.11, 0.07, 0x2f3d4a, 'tfrlk'); for (const s of [-0.09, 0.09]) P.box(s, 0, 0, 0.06, 0.14, 0.06, 0x222426, 'frlk'); } else P.box(0, 0, 0, 0.1, 0.1, 0.1, c, 'tfrlk'); } }); }
  function cushions(E, t, n) { if (!t) return; const r = E.r, S = [[0, t.F.d + 0.05, 0], [0, -0.62, 0], [t.F.w / 2 + 0.34, t.F.d / 2 - 0.26, 0], [-t.F.w / 2 - 0.34, t.F.d / 2 - 0.26, 0]]; for (let i = 0; i < n; i++) { const F0 = F.cushion(r), P = t.P.sub(S[i][0], S[i][1], 0, 0); P.th = t.P.th; P.c = t.P.c; P.s = t.P.s; const m = E.ok(P, F0); if (m) E.put(P, F0, m); } }
  /* 병상을 가리는 천: 천장 레일에 걸려 있다(몸은 지나간다) */
  function drape(E, b) { const r = E.r, P = b.P, M = E.M, k = r() < 0.5 ? 1 : -1, x = k * (b.F.w / 2 + 0.06), top = Math.min(2.25, E.h - 0.1), l = 0.7 + r() * 0.5; M.use(T.steel, 1, 2); P.box(x, 0.65, top, 0.02, 1.3, 0.02, 0xaab0ae, 'urlf'); M.use(T.cloth, 1, 2); const n = 4; for (let i = 0; i < n; i++) { const b0 = 0.02 + (l * i) / n, b1 = 0.02 + (l * (i + 1)) / n, w = (j) => x + (j % 2 ? 0.05 : -0.03); P.face([w(i), b0, 0.35], [w(i + 1), b1, 0.35], [w(i + 1), b1, top], [w(i), b0, top], i % 2 ? 0xb9cdd0 : 0xcbdadb, [0.75, 0.75, 1, 1], [1, 0, 0], true); } }
  function hazard(E, t) { const M = E.M, P = t.P, w = t.F.w + 0.7, d = t.F.d + 0.7, b = t.F.d / 2; M.use(T.concrete, 1, 2); for (const s of [-1, 1]) { P.flat(0, b + (s * d) / 2, 0.006, w, 0.08, 0xc9a22e); P.flat((s * w) / 2, b, 0.006, 0.08, d - 0.08, 0xc9a22e); } }
  function stains(E, n) { const r = E.r, M = E.M; M.fine(() => { M.use(T.concrete, 1, 2); for (let i = 0; i < n; i++) { const P = K.pose(M, E.cx + (r() - 0.5) * (E.w - 1.4), E.y, E.cz + (r() - 0.5) * (E.d - 1.4), r() * 3); if (E.avoid.some((t) => E.f > 0 && P.x > t.x0 - 0.4 && P.x < t.x1 + 0.4 && P.z > t.z0 - 0.4 && P.z < t.z1 + 0.4)) continue; const R = 0.2 + r() * 0.3, t = r() * 3, o = P.at(0, 0, 0.004 + i * 0.001), c = K.rgb(0x6f6b64), q = (k) => { const e = (k / 10) * 6.283, l = R * (1 + 0.16 * Math.sin(e * 2 + t) + 0.1 * Math.sin(e * 3)); return P.at(Math.cos(e) * l, Math.sin(e) * l * 0.8, 0.004 + i * 0.001); }; for (let k = 0; k < 10; k++) M.tri(o, q(k + 1), q(k), c, 0.62, 1.02, 1.02); } }); }
  function straw(E, n) { const r = E.r; E.M.fine(() => { E.M.use(T.grass, 1, 2); for (let i = 0; i < n; i++) K.pose(E.M, E.cx + (r() - 0.5) * (E.w - 1), E.y, E.cz + (r() - 0.5) * (E.d - 1), r() * 3).flat(0, 0, 0.004 + i * 0.001, 0.6 + r() * 0.5, 0.3 + r() * 0.3, 0x9c8246); }); }
  K.LAY = LAY; K.Room = Room; K.toys = toys;

  /* 옛 집의 안벽·천장·바닥: 바깥벽 색이 그대로 비치던 속에 벽지와 허리벽, 장판을 바른다(가까이서만 그린다) */
  function lining(E) {
    const H = E.H, L = K.INNER[H.use] || K.INNER.home, r = K.seed(H.cx, H.cz, 23), M = E.M, R = E.R, y = H.y, h = H.h, w = L.w[1 + ((r() * (L.w.length - 1)) | 0)], d = L.d, tx = (n) => T[n], e = 0.012;
    const rows = d && r() < d[3] ? [[0.06, d[2], d[1], tx(d[0]), 1, 0.7, 1.02], [d[2], h, w, tx(L.w[0]), 1, 1.02, 0.86]] : [[0.06, h, w, tx(L.w[0]), 1, 0.8, 0.98]];
    H.look = { wall: w, wtex: tx(L.w[0]), dado: rows.length > 1 ? [tx(d[0]), d[1], d[2]] : null };      // 칸막이벽(halls.js)도 같은 벽지로
    for (const s of SIDES) {
      const ns = s === 'n' || s === 's', pos = s === 'n' || s === 'w', f = s === 'n' ? R.z0 + e : s === 's' ? R.z1 - e : s === 'w' ? R.x0 + e : R.x1 - e;
      K.side(M, ns, f, pos, y, K.segs(ns ? R.x0 : R.z0, ns ? R.x1 : R.z1, h, H.holes.filter((q) => q.s === s).map((q) => ({ p: q.a, q: q.b, y0: q.door ? 0 : 1.0, y1: q.door ? H.old.dh : 2.0 }))), rows, false, 2);
    }
    const FR = [R.x0, R.x1, R.z0, R.z1]; M.use(tx(L.f[0]), 1, 2); K.plate(M, FR, y + 0.063, L.f[1], FR, 0.3, 1); H.ground = { c: L.f[1], t: tx(L.f[0]), R: FR, dy: 0.0045 };
    M.use(H.use === 'office' || H.use === 'clinic' ? T.tile : T.plaster, 1, 2); M.box(E.cx, y + h - 0.004, E.cz, E.w, 0, E.d, L.w[0] === 'paper' ? 0xddd5c2 : 0xd3d0c6, 'u', 1.5);
    M.use(T.wood, 1, 2); if (L.w[0] === 'paper') for (const s of SIDES) { const Q = E.side[s].P; Q.panel(-E.side[s].L / 2, E.side[s].L / 2, h - 0.2, h - 0.12, 0.02, 0x7a5c3e, 0.95); }
  }
  K.furnishRoom = function (H) {
    const E = new Room(H), use = H.hall ? 'hall' : LAY[H.use] ? H.use : 'home';
    if (E.w < 1 || E.d < 1) return E;
    if (H.old) lining(E);
    const hall = K.HALL && use !== 'hall' && E.area > 52 ? K.HALL[use] : null;      // 넓은 방의 짜임(halls.js): 칸막이·기둥·가운데 놓는 큰 것
    if (hall && hall[0]) hall[0](E);
    const max = E.max; E.max = max * 0.84;                   // 마지막에 빈 마루를 메울 몫을 남긴다
    LAY[use](E);
    if (hall && hall[1]) hall[1](E);
    E.max = max; if (K.fillRoom) K.fillRoom(E, use);
    if (use !== 'bare') for (const s of SIDES) for (const e of E.side[s].holes) if (e.door && !e.inner && E.f === 0 && E.r() < 0.55) E.drift(E.side[s].P, (e.a + e.b) / 2 + (E.r() - 0.5) * 0.4, 0.55 + E.r() * 0.3, 0.05, 5);
    H.tri = [E.M.m, E.max | 0];                              // 쓴 세모와 한도(시험·조율용)
    E.M.flush(E.cx, E.y + 1, E.cz);
    return E;
  };
})();
