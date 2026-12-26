/* 잿빛 고리 · kitlook — kit.js가 짓는 건물의 생김새: 층계와 난간, 창틀·덧창·깨진 유리·널로 막은 창, 문틀과 차양, 가게 앞, 지붕(박공·외쪽·모임·기와), 발코니·바깥 복도·툇마루, 간판.
   부딪히는 것은 G.solid로, 보이는 것은 kitmesh.js의 그릇(M)과 자세(Q: a 옆, b 바깥쪽, y 위)로 만든다 */
(function () {
  'use strict';
  const G = window.G, K = G.kit, T = G.TEX;
  const pick = (r, L) => L[(r() * L.length) | 0], up = [0, 1, 0];
  const FACE = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };

  /* 층계 한 줄: 디딤판·챌판·트인 옆면·밑면, 기둥과 비스듬한 손잡이 */
  K.flight = function (M, q) {
    const P = q.P, c = K.rgb(q.color), dk = K.dim(q.color, 0.8), o = P(0, 0, 0), a1 = P(1, 0, 0), v1 = P(0, 1, 0), da = [a1[0] - o[0], 0, a1[2] - o[2]], dv = [v1[0] - o[0], 0, v1[2] - o[2]], nv = q.open ? dv : [-dv[0], 0, -dv[2]], V = q.open ? q.sw : 0;
    M.use(q.tex, 1, 0);
    for (let i = 0; i < q.n; i++) {
      const a = i * q.run, b = a + q.run, y0 = q.y + i * q.rise, y1 = y0 + q.rise, u = q.f ? y0 - 0.12 : q.y;
      M.face(P(a, 0, y1), P(a, q.sw, y1), P(b, q.sw, y1), P(b, 0, y1), c, [1.08, 1.08, 0.8, 0.8], up);
      M.face(P(a, 0, y0), P(a, q.sw, y0), P(a, q.sw, y1), P(a, 0, y1), dk, [0.66, 0.66, 0.86, 0.86], [-da[0], 0, -da[2]]);
      M.face(P(a, V, u), P(b, V, u), P(b, V, y1), P(a, V, y1), dk, [0.72, 0.72, 0.95, 0.95], nv);
    }
    const yb = q.y + q.H - q.rise;
    if (q.f) M.face(P(0, 0, q.y - 0.13), P(0, q.sw, q.y - 0.13), P(q.len, q.sw, yb - 0.13), P(q.len, 0, yb - 0.13), dk, 0.74, [0, -1, 0]);      // 위층 층계의 밑면
    M.face(P(q.len, 0, q.f ? yb - 0.12 : q.y), P(q.len, q.sw, q.f ? yb - 0.12 : q.y), P(q.len, q.sw, q.y + q.H), P(q.len, 0, q.y + q.H), dk, [0.6, 0.6, 0.85, 0.85], da);
    const v = q.open ? q.sw - 0.05 : 0.05, t = q.tex === T.steel ? 0.045 : 0.065, k = 0.88, slope = q.H / q.len, rail = q.tex === T.steel ? 0x3c4549 : 0x54402c;
    M.use(q.tex === T.steel ? T.steel : T.wood, 1, 2);
    for (let i = 0; i <= 4; i++) { const a = Math.min(q.len - 0.06, i * q.run * 3 + 0.06), y = q.y + (Math.floor(a / q.run) + 1) * q.rise, p = P(a, v, 0), h = q.y + a * slope + k - y + 0.12; M.box(p[0], y + h / 2, p[2], t, h, t, rail, 'nswe'); }
    for (const e of [[k + 0.1, 0.06], [k * 0.52 + 0.1, 0.035]]) {
      const w = e[1], a0 = -0.05, a1 = q.len + 0.02, y0 = q.y + a0 * slope + e[0], y1 = q.y + a1 * slope + e[0];
      M.face(P(a0, v - w, y0), P(a0, v + w, y0), P(a1, v + w, y1), P(a1, v - w, y1), K.rgb(rail), 1.05, up);
      for (const s of [-1, 1]) M.face(P(a0, v + s * w, y0 - w * 1.4), P(a1, v + s * w, y1 - w * 1.4), P(a1, v + s * w, y1), P(a0, v + s * w, y0), K.rgb(rail), 0.85, [dv[0] * s, 0, dv[2] * s]);
    }
  };
  /* 층계 구멍 둘레의 난간: 널판과 양 끝 기둥, 위 가로대 */
  K.railBox = function (M, q, y, h, tex, color) {
    const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, sx = q.x1 - q.x0, sz = q.z1 - q.z0, lx = sx > sz, c = tex === T.steel ? 0x3c4549 : 0x54402c;
    M.use(tex === T.concrete ? T.plaster : tex, 1, 2); M.box(cx, y + h * 0.46, cz, lx ? sx : 0.05, h * 0.92, lx ? 0.05 : sz, tex === T.concrete ? 0xb5b1a4 : K.dim(color, 0.9), 'nswe', 0.8, 1);
    M.use(T.wood, 1, 2); M.box(cx, y + h - 0.035, cz, lx ? sx + 0.06 : 0.11, 0.07, lx ? 0.11 : sz + 0.06, c, 'tnswe');
    for (const s of [-1, 1]) M.box(cx + (lx ? s * sx / 2 : 0), y + h * 0.52, cz + (lx ? 0 : s * sz / 2), 0.1, h * 1.04, 0.1, c, 'tnswe');
  };

  /* ── 창 ── 건물마다 창 모양 하나 */
  K.winStyle = function (o, r, trim) {
    const u = Array.isArray(o.use) ? o.use[0] : o.use || 'home', soft = u === 'home' || u === 'inn' || u === 'farm' || u === 'boat' || u === 'shop';
    const auto = r() < (soft ? 0.42 : 0.06) ? pick(r, [0x2f5a6a, 0x6a4a34, 0x3b4f63, 0x8c6b3c, 0x5c6a5a]) : null, bars = pick(r, soft ? [1, 2, 2, 3, 0] : [1, 1, 3, 4]);
    return { bars: bars, bc: pick(r, soft ? [0x5a4634, 0xd8d3c4, 0x44403a] : [0x4c5559, 0x9aa09e, 0x3a4246]), c: K.mix(trim, 0xe2dccb, r() * 0.3), shut: o.shutters === false ? null : o.shutters || auto, hood: r() < 0.3, can: (r() * 3) | 0, rail: (r() * 3) | 0, glass: 0.24 + r() * 0.3, nail: u === 'bare' ? 0.4 : 0.07, board: o.boarded || 0, use: u, trim: trim };
  };
  /* 창 하나: 창턱, 위·옆 테, 살(반쯤은 떨어졌다), 깨진 유리 조각, 덧창, 못질한 널. Q는 바깥을 보는 자세 */
  K.window = function (Q, a, q, st, r, f) {
    const M = Q.M, w = q.w, h = q.y1 - q.y0, y0 = q.y0, y1 = q.y1, c = st.c, hw = w / 2;
    M.use(T.plaster, 0, 1);
    Q.box(a, 0.03, y0 - 0.08, w + 0.22, 0.22, 0.08, c, 'tfrl'); Q.box(a, 0.02, y1, w + 0.22, st.hood ? 0.2 : 0.08, 0.1, c, st.hood ? 'furlt' : 'fu');
    for (const k of [-1, 1]) Q.box(a + k * (hw + 0.05), 0.02, y0, 0.1, 0.05, h, c, 'f', 0.9);
    const bar = (a0, a1, b0, b1) => Q.panel(a + a0, a + a1, b0, b1, -0.13, st.bc, 1, 1, true), n = q.shop ? 2 : st.bars === 0 ? 0 : 1, full = r() < st.board;
    const lost = r();                                        // 살이 남은 정도
    if (!full) {
      if (n === 1) { bar(-0.028, 0.028, lost < 0.3 ? y0 + h * 0.4 : y0, y1); if (st.bars === 2 && lost > 0.18) bar(lost > 0.75 ? 0 : -hw, hw, y0 + h * 0.55, y0 + h * 0.55 + 0.045); if (st.bars >= 3) { bar(-hw, lost < 0.5 ? 0 : hw, y1 - h * 0.3, y1 - h * 0.3 + 0.04); if (st.bars === 4 && lost > 0.4) bar(-hw, 0, y0 + h * 0.3, y0 + h * 0.3 + 0.04); } }
      else if (n === 2) for (const k of [-1, 1]) if (lost < 0.8 || k > 0) bar(k * hw * 0.36 - 0.03, k * hw * 0.36 + 0.03, y0, y1);
      if (r() < st.glass) {                                  // 창틀에 남은 유리 조각
        const g = K.rgb(0x9db7bd), s = r() < 0.5 ? -1 : 1, e = 0.16 + r() * 0.2, p = Q.at(a + s * hw, -0.13, y1), p1 = Q.at(a + s * (hw - e), -0.13, y1), p2 = Q.at(a + s * hw, -0.13, y1 - e * 1.7), t = Q.at(a - s * hw, -0.13, y0), t1 = Q.at(a - s * (hw - e * 0.8), -0.13, y0), t2 = Q.at(a - s * hw, -0.13, y0 + e);
        for (const v of [[p, p1, p2], [t, t1, t2]]) { M.tri(v[0], v[1], v[2], g, 0.9); M.tri(v[0], v[2], v[1], g, 0.9); }
      }
    }
    M.use(T.wood, 0, 1);
    if (full || (f > 0 || !q.shop) && r() < st.nail) {       // 널로 막은 창: 다 막은 창은 몸도 막힌다. 저절로 생기는 것은 위쪽에 널 한둘만 남아 있다
      const m = full ? Math.max(3, Math.round(h / 0.27)) : 1 + ((r() * 2) | 0);
      for (let i = 0; i < m; i++) { const y = full ? y0 + ((i + 0.5) * h) / m : y1 - 0.16 - i * 0.3, s = (r() - 0.5) * 0.14, e = hw + 0.1 + r() * 0.08, z = 0.06 + (i % 2) * 0.012, col = K.dim(0x8a6d4a, 0.8 + r() * 0.4), hh = 0.1; Q.face([a - e, z, y - hh - s], [a + e, z, y - hh + s], [a + e, z, y + hh + s], [a - e, z, y + hh - s], col, 0.95, [0, 1, 0], true); }
      if (full) Q.solid(a, -0.05, y0, w, 0.14, h);
    }
    if (st.shut && !q.shop && q.fr > 0.5) {                  // 덧창
      const lw = Math.min(hw, q.fr / 2 - 0.12), one = r();
      if (lw > 0.24) for (const k of [-1, 1]) { if (one < 0.16 && k > 0) continue; const x = a + k * (hw + 0.11 + lw / 2), sag = one > 0.86 && k < 0 ? 0.07 : 0; Q.box(x, 0.045, y0 - 0.02 - sag, lw, 0.05, h + 0.04, st.shut, k > 0 ? 'frt' : 'flt', 0.86); M.use(T.plaster, 0, 1); Q.panel(x - lw * 0.32, x + lw * 0.32, y0 + h * 0.48 - sag, y0 + h * 0.53 - sag, 0.075, K.dim(st.shut, 0.6)); M.use(T.wood, 0, 1); }
    }
  };
  /* 안쪽 벽의 문틀(양면) */
  K.innerFrame = function (M, along, u, y, e, trim, pt) {
    const m = (e.p + e.q) / 2, w = e.q - e.p, c = 0x6d553b;
    M.use(T.wood, 1, 2);
    for (const s of [0, 1]) { const Q = along ? K.pose(M, m, y, u + (s ? 1 : -1) * pt / 2, s ? 0 : Math.PI) : K.pose(M, u + (s ? 1 : -1) * pt / 2, y, m, s ? Math.PI / 2 : -Math.PI / 2); for (const k of [-1, 1]) Q.box(k * (w / 2 + 0.05), 0.012, 0, 0.1, 0.024, e.y1, c, 'f'); Q.box(0, 0.012, e.y1, w + 0.2, 0.024, 0.1, c, 'f'); }
  };
  /* 바깥 문: 문틀, 문지방, 차양(콘크리트 판·함석·나무), 문등 */
  K.doorway = function (Q, a, q, trim, f, st, canopy, r) {
    const M = Q.M, w = q.w, h = q.y1, hw = w / 2, wide = w > 2.6;
    M.use(T.plaster, 0, 1);
    for (const k of [-1, 1]) Q.box(a + k * (hw + 0.07), 0.0, 0, 0.14, 0.12, h, st.c, k > 0 ? 'frl' : 'flr', 0.8);
    Q.box(a, 0.0, h, w + 0.28, 0.12, 0.14, st.c, 'fturl');
    M.use(T.concrete, 0, 1); if (!q.out) Q.box(a, -0.06, 0, w, 0.38, 0.075, 0x8f8a80, 'tfk');
    if (canopy && !wide) {
      const cw = w + 0.9, y = h + 0.27;
      if (st.can === 0) { M.use(T.concrete, 0, 1); Q.box(a, 0.5, y, cw, 1.0, 0.1, trim, 'tufrl'); }
      else {                                                 // 비스듬한 함석·널 차양과 까치발
        const c = st.can === 1 ? 0x66787f : 0x7a5c40; M.use(st.can === 1 ? T.steel : T.wood, 0, 1);
        for (const e of [[0.05, 1], [0, -1]]) Q.face([a - cw / 2, 0, y + 0.3 + e[0]], [a + cw / 2, 0, y + 0.3 + e[0]], [a + cw / 2, 1.0, y - 0.04 + e[0]], [a - cw / 2, 1.0, y - 0.04 + e[0]], c, e[1] > 0 ? [0.85, 0.85, 1, 1] : 0.6, [0, 0, e[1]]);
        Q.panel(a - cw / 2, a + cw / 2, y - 0.05, y + 0.02, 1.0, c, 0.9);
        M.use(T.wood, 0, 1); for (const k of [-1, 1]) Q.face([a + k * (cw / 2 - 0.12), 0.02, y - 0.42], [a + k * (cw / 2 - 0.12), 0.02, y + 0.26], [a + k * (cw / 2 - 0.12), 0.86, y], [a + k * (cw / 2 - 0.12), 0.6, y - 0.02], 0x54402c, 0.9, [1, 0, 0], true);
      }
    }
    if (wide) { M.use(T.steel, 0, 1); Q.box(a, 0.12, h + 0.12, w + 0.3, 0.3, 0.32, 0x6d7478, 'tufrl'); }                          // 셔터 통
    else if (f === 0 && r() < 0.7) { const k = a > 0 ? -1 : 1, x = a + k * (hw + 0.32); M.use(T.steel, 0, 1); Q.box(x, 0.06, h - 0.24, 0.05, 0.12, 0.05, 0x3a4246, 'turl'); M.use(T.plaster, 2, 1); Q.box(x, 0.14, h - 0.36, 0.12, 0.12, 0.15, 0xffe2a8, 'furl'); M.use(T.steel, 0, 1); Q.box(x, 0.14, h - 0.21, 0.18, 0.18, 0.03, 0x3a4246, 'tfrl'); }
  };
  /* 가게 앞: 창 밑의 판, 줄무늬 천막과 드리운 자락 */
  K.shopfront = function (Q, L, open, dA, st, r, y) {
    const M = Q.M, P = pick(r, [[0x27506e, 0xe6dfca], [0xb98a34, 0xe9e2cd], [0x7a4a36, 0xe4d8bd], [0x3a4a55, 0xc9ced0], [0x2f6a72, 0xeae4d0]]), n = Math.max(3, Math.round(L / 0.85)), w = (L - 0.16) / n, top = 2.68, bot = 2.32, out = 1.05;
    M.use(T.wood, 0, 1);
    for (const q of open) if (!q.door) { Q.box(dA * q.c, 0.02, 0.1, q.w + 0.1, 0.05, q.y0 - 0.2, K.dim(P[0], 0.7), 'f', 0.75); for (const k of [-1, 1]) Q.panel(dA * q.c + k * q.w * 0.24 - q.w * 0.19, dA * q.c + k * q.w * 0.24 + q.w * 0.19, 0.16, q.y0 - 0.16, 0.052, P[0], 0.9); }
    M.use(T.cloth, 0, 0);
    for (let i = 0; i < n; i++) {
      const a0 = -L / 2 + 0.08 + i * w, a1 = a0 + w, c = P[i % 2];
      Q.face([a0, 0.02, top], [a1, 0.02, top], [a1, out, bot], [a0, out, bot], c, [0.8, 0.8, 1, 1], [0, 0, 1]);
      Q.face([a0, out, bot], [a1, out, bot], [(a0 + a1) / 2 + w * 0.4, out + 0.01, bot - 0.17], [(a0 + a1) / 2 - w * 0.4, out + 0.01, bot - 0.17], c, 0.95, [0, 1, 0], true);
    }
    Q.face([-L / 2 + 0.08, 0.02, top - 0.02], [L / 2 - 0.08, 0.02, top - 0.02], [L / 2 - 0.08, out, bot - 0.02], [-L / 2 + 0.08, out, bot - 0.02], P[1], 0.62, [0, 0, -1]);
    M.use(T.steel, 0, 1); for (const k of [-1, 1]) Q.box(k * (L / 2 - 0.12), out / 2, bot - 0.02, 0.04, out, 0.04, 0x3a4246, 'furl');
  };

  /* ── 지붕 ── 기운 면은 그림이고, 밟는 자리는 계단처럼 쌓은 상자다(한 단이 0.42 m를 넘지 않는다) */
  K.roof = function (q) {
    const M = q.M, B = q.B, o = q.o, ax = q.ax, kind = q.roof, top = q.top, tile = kind === 'tile', hip = kind === 'hip', sh = kind === 'shed', TH = q.TH, w = B.w, d = B.d, r = q.r, r2 = q.r2;
    const ov = tile ? 0.75 : 0.5, X0 = B.x0 - ov, X1 = B.x1 + ov, Z0 = B.z0 - ov, Z1 = B.z1 + ov, span = ax ? d + ov * 2 : w + ov * 2, rh = o.rh || span * (sh ? 0.16 : tile ? 0.3 : hip ? 0.27 : 0.29), e = top - 0.1, k = 0.14;
    const p = (u, v, y) => (ax ? [u, y, v] : [v, y, u]), U0 = ax ? X0 : Z0, U1 = ax ? X1 : Z1, V0 = ax ? Z0 : X0, V1 = ax ? Z1 : X1, vm = sh ? V1 : (V0 + V1) / 2, half = Math.abs(vm - V0), uu = (v) => (ax ? [v, 0, 0] : [0, 0, v]), vv = (v) => (ax ? [0, 0, v] : [v, 0, 0]);
    const rc = K.rgb(q.rc), trim = K.rgb(q.trim), metal = { work: 1, store: 1, farm: 1, boat: 1, barracks: 1 }[q.use], rib = ax ? T.ribbed : T.ribZ, rib2 = ax ? T.ribZ : T.ribbed, gw = ax ? T.giwa : T.giwaZ, gw2 = ax ? T.giwaZ : T.giwa, look = tile ? 1 : metal ? 2 : r2() < 0.6 ? 1 : 0;
    const tx = look === 1 ? gw : look === 2 ? rib : T.roof, tx2 = look === 1 ? gw2 : look === 2 ? rib2 : T.roof, step = (a, b, c0, c1, y0, y1) => { const s = p(a, c0, 0), t = p(b, c1, 0); G.solid(Math.min(s[0], t[0]), Math.max(s[0], t[0]), y0, y1, Math.min(s[2], t[2]), Math.max(s[2], t[2])); };
    const m = Math.max(3, Math.ceil(rh / 0.42)), prof = tile ? (t) => 0.5 * t + 0.5 * t * t : (t) => t, inv = tile ? (y) => (-1 + Math.sqrt(1 + 8 * y)) / 2 : (y) => y;
    for (let i = 0; i < m; i++) {
      const t = inv(i / m), y1 = e + rh * ((i + 0.6) / m) + k, y0 = i ? e + rh * ((i - 0.4) / m) : e, a = V0 + (vm - V0) * t, b = sh ? V1 : V1 - (V1 - vm) * t, iu = hip ? Math.min((U1 - U0) / 2 - 0.1, half * t) : 0;
      step(U0 + iu, U1 - iu, a, b, y0, y1);
    }
    /* 용마루와 내림마루: 비스듬한 막대(위와 두 옆) */
    const bar = (A, C, wd, hh, c, sd) => { const s = [sd[0] * wd, 0, sd[2] * wd], q0 = (P, g, y) => [P[0] + s[0] * g, P[1] + y, P[2] + s[2] * g]; M.face(q0(A, -1, hh), q0(A, 1, hh), q0(C, 1, hh), q0(C, -1, hh), c, 1.05, up); for (const g of [-1, 1]) M.face(q0(A, g, -0.05), q0(C, g, -0.05), q0(C, g, hh), q0(A, g, hh), c, 0.8, [sd[0] * g, 0, sd[2] * g]); };
    const I0 = (ax ? B.x0 : B.z0) + 0.02, I1 = (ax ? B.x1 : B.z1) - 0.02, Va = ax ? B.z0 : B.x0, Vb = ax ? B.z1 : B.x1;
    if (tile) {
      const nu = 6, ts = [0, ov / half, 0.55, 1], lift = (u) => 0.34 * Math.pow(Math.abs((2 * (u - U0)) / (U1 - U0) - 1), 2.6), Y = (u, t) => e + k + rh * prof(t) + lift(u) * (1 - t * 0.55), dark = K.dim(rc, 0.72), wd = K.rgb(0x7a5a3c);
      for (const s of [-1, 1]) for (let i = 0; i < nu; i++) {
        const u0 = U0 + ((U1 - U0) * i) / nu, u1 = U0 + ((U1 - U0) * (i + 1)) / nu, v = (t) => vm + s * half * (1 - t);
        M.use(gw, 0, 0);
        for (let j = 0; j < 3; j++) { const a = ts[j], b = ts[j + 1]; M.face(p(u0, v(a), Y(u0, a)), p(u1, v(a), Y(u1, a)), p(u1, v(b), Y(u1, b)), p(u0, v(b), Y(u0, b)), rc, [0.8 + a * 0.2, 0.8 + a * 0.2, 0.8 + b * 0.2, 0.8 + b * 0.2], up); }
        M.use(T.wood, 0, 0); M.face(p(u0, v(0), Y(u0, 0) - k), p(u1, v(0), Y(u1, 0) - k), p(u1, v(ts[1]), Y(u1, ts[1]) - k), p(u0, v(ts[1]), Y(u0, ts[1]) - k), wd, 0.72, [0, -1, 0]);      // 처마 밑
        const c0 = Math.max(u0, I0), c1 = Math.min(u1, I1), vw = v(ts[1]) - s * 0.01; if (c1 > c0 + 0.02) { M.use(q.tex, 0, 0); M.face(p(c0, vw, top - 0.1), p(c1, vw, top - 0.1), p(c1, vw, Y(c1, ts[1]) - k + 0.02), p(c0, vw, Y(c0, ts[1]) - k + 0.02), K.rgb(q.wall), 0.8, vv(s)); }      // 들린 처마와 벽 사이를 메운다
        M.use(T.plaster, 0, 0); M.face(p(u0, v(0), Y(u0, 0) - k), p(u1, v(0), Y(u1, 0) - k), p(u1, v(0), Y(u1, 0)), p(u0, v(0), Y(u0, 0)), dark, 0.9, vv(s));
      }
      for (const g of [-1, 1]) {
        const u = g < 0 ? U0 : U1, iu = g < 0 ? I0 : I1;
        for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
          const a = ts[j], b = ts[j + 1], v = (t) => vm + s * half * (1 - t);
          M.use(T.wood, 0, 0); M.face(p(u, v(a), Y(u, a) - 0.3), p(u, v(b), Y(u, b) - 0.3), p(u, v(b), Y(u, b)), p(u, v(a), Y(u, a)), wd, 0.85, uu(g), true);      // 박공널
          M.face(p(u, v(a), Y(u, a) - k), p(iu, v(a), Y(iu, a) - k), p(iu, v(b), Y(iu, b) - k), p(u, v(b), Y(u, b) - k), wd, 0.62, [0, -1, 0]);      // 박공 처마 밑
          M.use(gw, 0, 0); bar(p(u - g * 0.16, v(a), Y(u, a)), p(u - g * 0.16, v(b), Y(u, b)), 0.13, 0.13, dark, uu(1));
          if (j) { M.use(q.tex, 0, 0); M.face(p(iu, v(a), e - 0.05), p(iu, v(b), e - 0.05), p(iu, v(b), Y(iu, b) - 0.02), p(iu, v(a), Y(iu, a) - 0.02), K.rgb(q.wall), 0.86, uu(g)); }
        }
      }
      const yr = Y((U0 + U1) / 2, 1); M.use(T.plaster, 0, 0);
      bar(p(U0 + 0.6, vm, yr), p(U1 - 0.6, vm, yr), 0.15, 0.3, dark, vv(1));
      for (const g of [-1, 1]) { const u = g < 0 ? U0 : U1, c = p(u - g * 0.35, vm, yr + 0.24); M.box(c[0], c[1], c[2], ax ? 0.6 : 0.36, 0.56, ax ? 0.36 : 0.6, dark, 'tnswe'); }      // 망와
    } else {
      const ru = hip ? Math.max(0, (U1 - U0) / 2 - half) : 0, um = (U0 + U1) / 2, R0 = hip ? um - ru : U0, R1 = hip ? um + ru : U1, dn = [0, -1, 0], wk = [0.82, 0.82, 1, 1];
      for (const s of sh ? [-1] : [-1, 1]) {
        const v = s < 0 ? V0 : V1;
        M.use(tx, 0, 0); M.face(p(U0, v, e + k), p(U1, v, e + k), p(R1, vm, e + rh + k), p(R0, vm, e + rh + k), rc, wk, up);
        M.use(T.wood, 0, 0); M.face(p(U0, v, e), p(U1, v, e), p(R1, vm, e + rh), p(R0, vm, e + rh), K.rgb(0x8a6f50), 0.66, dn);
        M.use(T.plaster, 0, 0); M.face(p(U0, v, e), p(U1, v, e), p(U1, v, e + k), p(U0, v, e + k), trim, 0.9, vv(s));
      }
      if (hip) for (const g of [-1, 1]) {
        const u = g < 0 ? U0 : U1, R = g < 0 ? R0 : R1, A = p(u, V0, e + k), C = p(u, V1, e + k), D = p(R, vm, e + rh + k), flat = [A, C, D].map((x) => [x[0], x[1] - k, x[2]]);
        M.use(tx2, 0, 0); M.face(A, C, D, D, rc, wk, up); M.use(T.wood, 0, 0); M.face(flat[0], flat[1], flat[2], flat[2], K.rgb(0x8a6f50), 0.66, dn);
        M.use(T.plaster, 0, 0); M.face(p(u, V0, e), p(u, V1, e), p(u, V1, e + k), p(u, V0, e + k), trim, 0.9, uu(g));
        for (const v of [V0, V1]) bar(p(u, v, e + k), D, 0.1, 0.09, K.dim(rc, 0.7), ax ? [0, 0, 1] : [1, 0, 0]);
      } else {
        const hAt = (v) => e + (sh ? (v - V0) / (V1 - V0) : 1 - Math.abs(v - vm) / half) * rh, wc = K.rgb(q.wall);
        for (const g of [-1, 1]) {
          const u = g < 0 ? U0 : U1, iu = g < 0 ? I0 : I1;
          M.use(T.wood, 0, 0); for (const v of sh ? [V0] : [V0, V1]) M.face(p(u, v, e - 0.06), p(u, vm, e + rh - 0.06), p(u, vm, e + rh + k + 0.02), p(u, v, e + k + 0.02), trim, 0.85, uu(g), true);      // 박공널
          M.use(q.tex, 0, 0);
          if (sh) M.face(p(iu, Va, e), p(iu, Vb, e), p(iu, Vb, hAt(Vb)), p(iu, Va, hAt(Va)), wc, 0.86, uu(g));
          else { for (const v of [Va, Vb]) M.face(p(iu, v, e), p(iu, vm, e), p(iu, vm, hAt(vm)), p(iu, v, hAt(v)), wc, 0.86, uu(g)); if (rh > 1.15) attic(M, p(iu + g * 0.03, vm, e + rh * 0.36), ax ? (g > 0 ? FACE.e : FACE.w) : g > 0 ? FACE.s : FACE.n, Math.min(0.42, rh * 0.22), q, r2); }
        }
        if (sh) M.face(p(I0, Vb - 0.02, e), p(I1, Vb - 0.02, e), p(I1, Vb - 0.02, hAt(Vb)), p(I0, Vb - 0.02, hAt(Vb)), wc, 0.88, vv(1));
      }
      if (!sh) { M.use(T.plaster, 0, 0); if (R1 - R0 > 0.2) bar(p(R0, vm, e + rh + k), p(R1, vm, e + rh + k), 0.16, 0.1, K.dim(rc, 0.7), vv(1)); }
      if (r2() < 0.8) for (const v of sh ? [V0] : [V0, V1]) { const s = v === V0 ? -1 : 1, c = p(um, v + s * 0.06, e - 0.03); M.use(T.steel, 0, 1); M.box(c[0], c[1], c[2], ax ? U1 - U0 - 0.06 : 0.12, 0.1, ax ? 0.12 : U1 - U0 - 0.06, 0x7f878a, 'tu' + (ax ? 'ns' : 'we')); }      // 처마 물받이
    }
    M.use(q.under[1], 1, 0); M.quad(B.x0 + TH / 2, top - 0.12, B.z1 - TH / 2, B.x0 + TH / 2, top - 0.12, B.z0 + TH / 2, B.x1 - TH / 2, top - 0.12, B.z0 + TH / 2, B.x1 - TH / 2, top - 0.12, B.z1 - TH / 2, K.rgb(q.under[0]), 0.92);
    if (o.chimney !== false && r() < 0.6 && !tile) {
      const c = p(U0 + (U1 - U0) * 0.28, vm + (V1 - vm) * 0.35, 0), y = e + rh * 0.65 + 0.7;
      G.solid(c[0] - 0.3, c[0] + 0.3, y - 1, y + 1, c[2] - 0.3, c[2] + 0.3);
      M.use(T.brick, 0, 0); M.box(c[0], y, c[2], 0.6, 2.0, 0.6, 0x9a6650, 'nswe', 0.7, 1); M.use(T.concrete, 0, 0); M.box(c[0], y + 1.05, c[2], 0.74, 0.1, 0.74, 0x8d8a80, 'tunswe'); K.pose(M, c[0], y + 1.1, c[2], 0).cyl(0, 0, 0, 0.13, 0.1, 0.26, 6, 0x7a4a3a, 't');
    }
  };
  /* 다락창: 둥근 창 또는 미늘 창 */
  function attic(M, c, th, R, q, r) {
    const Q = K.pose(M, c[0], c[1], c[2], th), t = r(), n = 10;
    if (t < 0.45) {
      M.use(T.plaster, 0, 1);
      for (let i = 0; i < n; i++) { const a0 = (i / n) * 6.28318, a1 = ((i + 1) / n) * 6.28318, P = (a, rr, b) => [Math.cos(a) * rr, b, Math.sin(a) * rr + R]; Q.face(P(a0, R, 0.05), P(a1, R, 0.05), P(a1, R + 0.1, 0.05), P(a0, R + 0.1, 0.05), q.trim, 1, [0, 1, 0]); { const m = [0, 0.012, R]; Q.face(P(a0, R, 0.012), P(a1, R, 0.012), m, m, 0x1f2a30, 1, [0, 1, 0]); } }
      Q.panel(-0.02, 0.02, 0, R * 2, 0.03, q.trim); Q.panel(-R, R, R - 0.02, R + 0.02, 0.03, q.trim);
    } else if (t < 0.85) {
      M.use(T.wood, 0, 1); Q.box(0, 0.02, 0, R * 1.7, 0.05, R * 2, q.trim, 'frlt'); for (let i = 0; i < 4; i++) Q.panel(-R * 0.68, R * 0.68, R * (0.24 + i * 0.4), R * (0.44 + i * 0.4), 0.052, 0x2a2f31);
    }
  }

  /* ── 돌출 부분 ── */
  /* 발코니 또는 바깥 복도: Q는 그 층 바닥 높이의 바깥을 보는 자세. 밑판·난간은 부딪힌다. postTo(a)를 주면 그 높이까지 기둥을 내린다 */
  K.balcony = function (Q, a, w, d, trim, wall, st, long, r, postTo) {
    const M = Q.M, k = st.rail, c = K.dim(trim, 0.92), rail = k === 0 ? K.rgb(wall) : k === 1 ? K.rgb(0x86684a) : K.rgb(0x4a555a), tx = k === 0 ? T.plaster : k === 1 ? T.wood : T.ribbed;
    Q.solid(a, d / 2, -0.2, w, d, 0.18); M.use(T.concrete, 0, 0); Q.box(a, d / 2, -0.2, w, d, 0.18, c, 'tufrl');
    const run = (x, b, la, lb) => { Q.solid(x, b, -0.02, la, lb, 1.02); M.use(tx, 0, 0); Q.box(x, b, k === 0 ? -0.02 : 0.1, la, lb, k === 0 ? 0.94 : 0.74, rail, 'frlk', 0.82); M.use(k === 1 ? T.wood : T.plaster, 0, 1); Q.box(x, b, 0.92, la + 0.05, lb + 0.05, 0.08, k === 0 ? trim : K.dim(rail, 0.75), 'tufrlk'); };
    run(a, d - 0.05, w, 0.08); for (const s of [-1, 1]) run(a + s * (w / 2 - 0.04), d / 2 - 0.04, 0.08, d - 0.1);
    M.use(k === 1 ? T.wood : T.steel, 0, 1);
    const n = Math.max(1, Math.round(w / 2.6));
    for (let i = 0; i <= n; i++) { const x = a - w / 2 + 0.08 + ((w - 0.16) * i) / n; Q.box(x, d - 0.05, 0, 0.09, 0.12, 0.96, K.dim(rail, 0.7), 'frl'); if (!postTo) Q.face([x, 0, -0.72], [x, 0, -0.2], [x, d * 0.75, -0.2], [x, d * 0.7, -0.26], K.dim(trim, 0.7), 0.8, [1, 0, 0], true); }
    if (postTo) {
      const m = Math.max(1, Math.round(w / 4.2));
      for (let i = 0; i <= m; i++) { let x = a - w / 2 + 0.12 + ((w - 0.24) * i) / m; if (postTo.off) x = postTo.off(x); const g = postTo(x) - Q.y; Q.solid(x, d - 0.1, g, 0.18, 0.18, -0.2 - g); M.use(T.concrete, 0, 0); Q.box(x, d - 0.1, g, 0.18, 0.18, -0.2 - g, c, 'frlk', 0.7); }
    }
  };
  /* 툇마루: 마루판(봇도 밟는다), 기둥 넷과 난간, 외쪽 지붕 */
  K.porch = function (Q, a, w, d, trim, rc, st, Y) {
    const M = Q.M, p0 = Q.at(a - w / 2, 0, 0), p1 = Q.at(a + w / 2, d, 0), X0 = Math.min(p0[0], p1[0]), X1 = Math.max(p0[0], p1[0]), Z0 = Math.min(p0[2], p1[2]), Z1 = Math.max(p0[2], p1[2]), wood = 0x86684a, dk = 0x5c4630;
    let lo = Y; for (const x of [X0, X1]) for (const z of [Z0, Z1]) lo = Math.min(lo, G.heightAt(x, z));
    G.solid(X0, X1, lo - 0.4, Y + 0.06, Z0, Z1); G.decks.push({ x0: X0, x1: X1, z0: Z0, z1: Z1, y: Y + 0.06 }); G.footprints.push({ x0: X0, x1: X1, z0: Z0, z1: Z1 });
    M.use(T.wood, 0, 0); Q.box(a, d / 2, lo - 0.4 - Y, w, d, Y + 0.46 - lo, wood, 'tfrl', 0.6);
    for (const s of [-1, 1]) {
      const x = a + s * (w / 2 - 0.09);
      Q.solid(x, d - 0.1, 0.06, 0.14, 0.14, 2.4); M.use(T.wood, 0, 0); Q.box(x, d - 0.1, 0.06, 0.14, 0.14, 2.4, dk, 'frlk', 0.75);
      Q.solid(x, d / 2 - 0.08, 0.06, 0.08, d - 0.3, 0.82); Q.box(x, d / 2 - 0.08, 0.2, 0.05, d - 0.3, 0.58, wood, 'rl', 0.8); M.use(T.wood, 0, 1); Q.box(x, d / 2 - 0.08, 0.8, 0.1, d - 0.3, 0.07, dk, 'turl');
    }
    const y0 = 2.98, y1 = 2.46, e = 0.3, W = w / 2 + 0.25;
    M.use(Math.abs(Q.s) > 0.5 ? T.giwaZ : T.giwa, 0, 0); Q.face([a - W, 0, y0], [a + W, 0, y0], [a + W, d + e, y1], [a - W, d + e, y1], rc, [0.8, 0.8, 1, 1], [0, 0, 1]);
    M.use(T.wood, 0, 0); Q.face([a - W, 0, y0 - 0.1], [a + W, 0, y0 - 0.1], [a + W, d + e, y1 - 0.1], [a - W, d + e, y1 - 0.1], wood, 0.7, [0, 0, -1]);
    M.use(T.plaster, 0, 1); Q.panel(a - W, a + W, y1 - 0.1, y1, d + e, trim, 0.9); for (const s of [-1, 1]) Q.face([a + s * W, 0, y0 - 0.1], [a + s * W, 0, y0], [a + s * W, d + e, y1], [a + s * W, d + e, y1 - 0.1], trim, 0.85, [s, 0, 0]);
    M.use(T.wood, 0, 1); Q.box(a, d - 0.1, 2.36, w, 0.12, 0.14, dk, 'fuk');
    for (let i = 0; i < 2; i++) Q.solid(a, ((i + 0.5) * (d + e)) / 2, y1 - 0.1 + (1 - i) * 0.26, W * 2, (d + e) / 2, 0.2);
  };

  /* ── 간판 ── */
  K.signOn = function (b, q, trim) {
    const o = b.o, s = q.s || o.shop || (b.doors[0] && b.doors[0].s) || 's', ns = s === 'n' || s === 's', L = ns ? b.x1 - b.x0 : b.z1 - b.z0, dr = b.doors.find((e) => e.s === s && !e.f), dA = s === 's' || s === 'w' ? 1 : -1, blade = q.st === 'blade', T0 = String(q.text).split('|')[0], len = Array.from(T0).length;
    const high = b.n > 1 || b.roof === 'flat', shop = o.shop === s, h = q.h || (blade ? Math.min(2.4, 0.42 * len + 0.2) : 0.62), w = q.w || (blade ? 0.52 : Math.max(1.5, Math.min(L - 0.5, len * h * 0.78 + 0.6))), c = q.c === undefined ? (blade ? (dr ? dr.c + dr.w / 2 + 1.0 : 0) : dr && !shop ? dr.c : 0) : q.c;
    const cc = Math.max(-L / 2 + w / 2 + 0.1, Math.min(L / 2 - w / 2 - 0.1, c)), M = K.mesh(), Q = K.pose(M, ns ? (b.x0 + b.x1) / 2 : s === 'e' ? b.x1 : b.x0, b.y, ns ? (s === 's' ? b.z1 : b.z0) : (b.z0 + b.z1) / 2, FACE[s]), a = dA * cc;
    const col = { bg: q.bg, fg: q.fg }, pal = [[0x20384c, 0xf2ecd8], [0xe8dfc6, 0x2a2622], [0x5a3a26, 0xf0e2b8], [0xd9a62e, 0x1d1d1f], [0x2f5f68, 0xf2ecd8], [0x33363a, 0xffd76a]], P = pal[(Math.abs(Math.round(b.x0 * 7 + b.z0 * 13)) + len) % pal.length];
    if (q.st === 'wood') { P[0] = 0x6a4a30; P[1] = 0xf0e4c4; } if (q.st === 'warn') { P[0] = 0xe0b02e; P[1] = 0x17181a; }
    const put = (x, bb, y, th, two, dep) => { const p = Q.at(x, bb, y); G.sign({ x: p[0], y: p[1], z: p[2], th: th, w: w, h: h, text: q.text, bg: col.bg === undefined ? P[0] : col.bg, fg: col.fg === undefined ? P[1] : col.fg, st: q.st || 'board', two: two, dep: dep }); };
    M.use(T.steel, 0, 1);
    if (blade) {
      const y = (q.y === undefined ? (high ? 2.7 : 1.9) : q.y) + h / 2, dep = 0.14;
      Q.box(a, 0.16 + w / 2, y - h / 2 - 0.03, dep - 0.01, w + 0.06, h + 0.06, 0x3c4448, 'tufk'); for (const k of [-0.3, 0.3]) Q.box(a, 0.09, y + k * h, 0.05, 0.18, 0.05, 0x3c4448, 'turl');
      put(a + dep / 2, 0.16 + w / 2, y, FACE[s] + Math.PI / 2, true, dep);
    } else {
      /* 바깥 복도·발코니가 있으면 난간 바깥에, 툇마루가 있으면 그 처마 끝에 세워 단다(벽에 달면 난간·지붕에 가린다) */
      const L1 = (v) => (v === undefined || v === false || v === null ? [] : Array.isArray(v) ? v : [v]).map((e) => (typeof e === 'string' ? { s: e } : e)), near = (e, D) => e.s === s && Math.abs((e.c === undefined ? (D === 3.4 && dr ? dr.c : 0) : e.c) - cc) < ((e.w || D) + w) / 2;
      const free = q.y === undefined, gal = free && b.n > 1 && L1(o.gallery).find((e) => e.s === s), balc = free && b.n > 1 && L1(o.balcony).find((e) => (e.f || 1) === 1 && near(e, 2.8) && (e.w || 2.8) > w), por = free && !gal && !balc && L1(o.porch).find((e) => near(e, 3.4));
      const out = gal ? (gal.w || 1.4) : balc ? balc.d || 1.2 : 0, front = !high && !shop && !por, y = out ? b.h + 0.42 : por ? 2.52 + h / 2 : free ? (front ? (dr ? dr.h : 2.2) + 0.4 + h / 2 : 2.76 + h / 2) : q.y, bb = out ? out + 0.1 : por ? (por.d || 1.8) + 0.24 : front ? 1.0 : 0.1;
      if (por) for (const k of [-0.4, 0.4]) Q.face([a + k * w, bb - 0.06, y + h * 0.3], [a + k * w, bb - 0.06, y + h * 0.3 - 0.05], [a + k * w, bb - 0.75, 2.62], [a + k * w, bb - 0.75, 2.68], 0x3c4448, 0.9, [1, 0, 0], true);
      Q.box(a, bb - 0.045, y - h / 2 - 0.03, w + 0.06, 0.09, h + 0.06, 0x3c4448, 'turlk'); put(a, bb + 0.004, y, FACE[s], false);
      if (!front && !por && !out) for (const k of [-0.28, 0.28]) { Q.box(a + k * w, 0.28, y + h / 2 + 0.1, 0.04, 0.4, 0.03, 0x3c4448, 'turl'); M.use(T.plaster, 2, 1); Q.box(a + k * w, 0.45, y + h / 2 + 0.02, 0.14, 0.1, 0.05, 0xffe6b4, 'uf'); M.use(T.steel, 0, 1); }
    }
    M.flush((b.x0 + b.x1) / 2, b.y + 2, (b.z0 + b.z1) / 2);
  };
})();
