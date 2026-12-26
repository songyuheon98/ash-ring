/* 잿빛 고리 · places8b — 아홉 곳이 함께 쓰는 연장 둘째 묶음: 무늬 석 장(떼어 낸 돌·잎·알갱이), 차, 그림 창문, 벽보, 만국기, 바닥 글씨.
   kit.js 다음에 불러온다(무늬 번호가 뒤에 붙는다). 그림 창문과 벽보는 면 하나씩이라 부딪힘도 없고 값도 거의 들지 않는다 */
(function () {
  'use strict';
  const G = window.G, K = G.kit8, T = K.T, DARK = 0x24282b, GLASS = 0x1d2b33, RUBBER = 0x1b1c1e;

  /* ── 무늬 ── 회색 바탕(밝기 평균 0.72)에 결만 그린다. 빛깔은 면마다 정한 것이 입혀진다 */
  (function () {
    const X = G._tex; if (!X) return;
    const S = X.S, KK = '34,30,26', WW = '255,252,244', add = (n, p, fn) => { G.TEX[n] = X.draw.length; X.draw.push(fn); if (G.TEXP) G.TEXP[n] = p; };
    add('chis8', [0.8, 0.05, 0, 0.3], (g) => {               // 정으로 떼어 낸 돌: 가로로 켠 층, 세로로 뚫은 구멍 자국, 정 자국
      const r = G.mulberry(8101);
      X.base(g, 196, 24, [1, 0.99, 0.96]); X.blotch(g, 12, 24, 70, KK, 0.1); X.blotch(g, 10, 20, 60, WW, 0.12);
      for (let j = 0; j < 4; j++) {
        const y = j * 64; g.fillStyle = 'rgba(' + (j % 2 ? KK : WW) + ',0.07)'; g.fillRect(0, y, S, 64);
        g.fillStyle = 'rgba(' + KK + ',0.3)'; for (let x = 0; x < S; x += 8) g.fillRect(x, y + Math.sin(x * 0.05 + j) * 1.6, 8, 1.6);
        for (let x = 6 + r() * 10; x < S - 6; x += 13 + r() * 3) { if (r() < 0.3) continue; const l = 18 + r() * 36; g.fillStyle = 'rgba(' + KK + ',0.24)'; g.fillRect(x, y + 3, 2.4, l); g.fillStyle = 'rgba(' + WW + ',0.26)'; g.fillRect(x + 2.4, y + 3, 1.6, l); }
      }
      for (let i = 0; i < 420; i++) { const x = r() * S, y = r() * S; g.fillStyle = 'rgba(' + (r() < 0.5 ? KK : WW) + ',' + (0.1 + r() * 0.16).toFixed(2) + ')'; g.fillRect(x, y, 1 + r() * 4, 1 + r() * 1.6); }
      X.dots(g, 160, 0.5, 1.6, 0.4, 0.3);
    });
    add('leaf8', [0.9, 0.12, 0, 0], (g) => {                 // 다듬은 떨기나무: 작은 잎이 겹겹이
      const r = G.mulberry(8102);
      X.base(g, 104, 30, [1, 1, 0.94]);
      for (let i = 0; i < 1700; i++) {
        const k = i / 1700, v = Math.round(110 + k * 80 + r() * 60), x = r() * S, y = r() * S, a = r() * 6.283, l = 5 + r() * 3.5;
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + Math.round(v * 0.9) + ')';
        X.wrap(x, y, 9, (u, w) => { g.save(); g.translate(u, w); g.rotate(a); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.62, l, 0); g.quadraticCurveTo(0, l * 0.62, -l, 0); g.fill(); g.restore(); });
      }
    });
    add('pile8', [1.1, 0.08, 0, 0], (g) => {                 // 알갱이 더미: 과일, 고구마, 자갈
      const r = G.mulberry(8103);
      X.base(g, 66, 14, [1, 0.98, 0.94]);
      for (let i = 0; i < 1100; i++) {
        const x = r() * S, y = r() * S, q = 5.5 + r() * 2.6, v = 176 + r() * 60;
        X.wrap(x, y, 10, (u, w) => { const h = g.createRadialGradient(u - q * 0.3, w - q * 0.4, q * 0.1, u, w, q); h.addColorStop(0, 'rgb(' + [v + 22, v + 20, v + 14].map((c) => Math.min(255, c) | 0) + ')'); h.addColorStop(0.7, 'rgb(' + [v, v - 2, v - 6].map((c) => c | 0) + ')'); h.addColorStop(1, 'rgb(' + [v * 0.5, v * 0.49, v * 0.46].map((c) => c | 0) + ')'); g.fillStyle = h; g.beginPath(); g.arc(u, w, q, 0, 6.2832); g.fill(); });
      }
    });
  })();

  /* ── 차 ── 옆모습을 여러모(볼록한 것)로 그려 너비만큼 뽑는다. pts는 [앞뒤, 높이]를 앞 아래에서 시계 반대쪽으로, col은 변마다의 빛깔(하나면 모두) */
  K.hull = (q, pts, hw, col, side) => {
    const n = pts.length, ca = pts.reduce((s, p) => s + p[0], 0) / n, ch = pts.reduce((s, p) => s + p[1], 0) / n, o = q.pt(ca, ch, 0), dir = (a, h, b) => { const p = q.pt(ca + a, ch + h, b); return [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; };
    for (let i = 0; i < n; i++) {
      const p = pts[i], e = pts[(i + 1) % n], c = Array.isArray(col) ? col[i % col.length] : col; if (c === null) continue;
      let na = e[1] - p[1], nh = p[0] - e[0]; if (na * ((p[0] + e[0]) / 2 - ca) + nh * ((p[1] + e[1]) / 2 - ch) < 0) { na = -na; nh = -nh; }
      K.face(q.pt(p[0], p[1], -hw), q.pt(e[0], e[1], -hw), q.pt(e[0], e[1], hw), q.pt(p[0], p[1], hw), c, ...dir(na, nh, 0));
    }
    for (const s of [-1, 1]) { const d = dir(0, 0, s); for (let i = 1; i < n - 1; i += 2) { const a = pts[0], b = pts[i], c = pts[i + 1], e = pts[Math.min(n - 1, i + 2)]; K.face(q.pt(a[0], a[1], s * hw), q.pt(b[0], b[1], s * hw), q.pt(c[0], c[1], s * hw), q.pt(e[0], e[1], s * hw), side === undefined ? (Array.isArray(col) ? col[0] : col) : side, ...d); } }
  };
  const solid = (q, a, la, y0, y1, w) => { const p = q.pt(a, 0, 0), hx = (q.ax ? la : w) / 2, hz = (q.ax ? w : la) / 2; G.solid(p[0] - hx, p[0] + hx, p[1] + y0, p[1] + y1, p[2] - hz, p[2] + hz); };
  /* 등·번호판처럼 납작한 것은 면 하나로: 앞뒤를 보는 것(pane)과 옆을 보는 것(strip) */
  const pane = (q, a, h, b, y, w, c, k) => { const p = G.tex(T.plaster), o = q.pt(0, 0, 0), e = q.pt(k, 0, 0); K.face(q.pt(a, h - y / 2, b - w / 2), q.pt(a, h - y / 2, b + w / 2), q.pt(a, h + y / 2, b + w / 2), q.pt(a, h + y / 2, b - w / 2), c, e[0] - o[0], 0, e[2] - o[2]); G.tex(p); };
  const strip = (q, h, b, l, y, c, s) => { const p = G.tex(T.plaster); K.face(q.pt(-l, h - y / 2, b), q.pt(l, h - y / 2, b), q.pt(l, h + y / 2, b), q.pt(-l, h + y / 2, b), c, ...nrm(q, s)); G.tex(p); };
  const dim = (c, k) => (((c >> 16) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);
  /* 바퀴집: 바퀴 둘레의 어두운 그늘(바퀴보다 조금 안쪽) */
  const arch = (q, a, w, r) => { const p = G.tex(T.plaster), L = [[1.28, 0.03], [1.12, 1.5], [0.62, 2.16], [-0.62, 2.16], [-1.12, 1.5], [-1.28, 0.03]].map((e) => [a + e[0] * r, 0.32 + (e[1] - 0.96) * r]); for (const s of [-1, 1]) for (const i of [[0, 1, 4, 5], [1, 2, 3, 4]]) K.face(...i.map((j) => q.pt(L[j][0], Math.max(0.35, L[j][1]), s * w)), 0x141617, ...nrm(q, s)); G.tex(p); };
  /* 승용차와 승합차(van). 부딪히는 몸은 몸통과 지붕 두 토막 */
  K.car = (x, z, dir, c, van) => {
    const q = K.here(x, z, dir), p = G.tex(T.steel), d = dim(c, 0.55), W = 0.86;
    if (van) {
      K.hull(q, [[2.28, 0.36], [2.32, 0.86], [2.18, 1.0], [-2.3, 1.0], [-2.32, 0.36]], W, c); K.hull(q, [[2.12, 1.0], [1.62, 1.78], [1.4, 1.86], [-2.2, 1.86], [-2.3, 1.0]], W - 0.05, [GLASS, c, c, c], c);
      for (const s of [-1, 1]) { const b = s * (W - 0.035); G.tex(T.plaster); K.face(q.pt(1.86, 1.06, b), q.pt(1.5, 1.66, b), q.pt(0.78, 1.66, b), q.pt(0.78, 1.06, b), GLASS, ...nrm(q, s)); q(-0.7, 1.36, b, 2.6, 0.56, 0.01, GLASS, false, T.plaster); q(-0.72, 1.36, b, 0.08, 0.6, 0.03, c, false); }
      q(-2.27, 1.4, 0, 0.03, 0.5, 1.4, GLASS, false, T.plaster); solid(q, 0, 4.6, 0, 1.0, 1.72); solid(q, -0.3, 3.9, 1.0, 1.84, 1.62);
    } else {
      K.hull(q, [[2.08, 0.34], [2.12, 0.68], [1.96, 0.8], [0.86, 0.92], [-1.55, 0.94], [-2.08, 0.86], [-2.12, 0.34]], W, c); K.hull(q, [[0.98, 0.9], [0.32, 1.4], [0.1, 1.45], [-0.98, 1.45], [-1.2, 1.4], [-1.66, 0.92]], W - 0.11, [GLASS, c, c, c, GLASS], c);
      for (const s of [-1, 1]) { const b = s * (W - 0.1); G.tex(T.plaster); K.face(q.pt(0.76, 0.96, b), q.pt(0.24, 1.35, b), q.pt(-0.3, 1.35, b), q.pt(-0.3, 0.96, b), GLASS, ...nrm(q, s)); K.face(q.pt(-0.38, 0.96, b), q.pt(-0.38, 1.35, b), q.pt(-1.05, 1.35, b), q.pt(-1.4, 0.96, b), GLASS, ...nrm(q, s)); }
      solid(q, 0, 4.2, 0, 0.92, 1.72); solid(q, -0.35, 2.1, 0.92, 1.45, 1.5);
    }
    G.tex(p); const L = van ? 2.31 : 2.1;
    for (const s of [-1, 1]) { q(L, 0.44, 0, 0.1, 0.18, 1.74, DARK, false, T.plaster); q(-L, 0.44, 0, 0.1, 0.18, 1.74, DARK, false, T.plaster); pane(q, L + 0.045, 0.68, s * 0.6, 0.15, 0.34, 0xe8e2c8, 1); pane(q, -L - 0.045, 0.72, s * 0.64, 0.14, 0.28, 0x7a2a1c, -1); strip(q, 0.5, s * (W + 0.012), 1.0, 0.05, d, s); q(van ? 1.5 : 0.7, 1.02, s * (W + 0.08), 0.1, 0.14, 0.18, d, false, T.plaster); }
    pane(q, L + 0.045, 0.64, 0, 0.2, 0.7, DARK, 1); pane(q, L + 0.062, 0.42, 0, 0.12, 0.44, 0xd5d0bc, 1); pane(q, -L - 0.062, 0.46, 0, 0.12, 0.44, 0xd5d0bc, -1);
    for (const a of [-1.3, 1.3]) { arch(q, a, W + 0.004, 0.33); for (const b of [-0.8, 0.8]) q.wheel(a, 0.32, b, 0.33, 0.2); }
  };
  const nrm = (q, s) => { const a = q.pt(0, 0, 0), b = q.pt(0, 0, s); return [b[0] - a[0], 0, b[2] - a[2]]; };
  /* 짐차: 둥그스름한 운전대, 옆널을 댄 짐칸. load: 짐 빛깔 */
  K.truck = (x, z, dir, c, load) => {
    const q = K.here(x, z, dir), p = G.tex(T.steel), W = 0.92;
    q(0, 0.62, 0, 5.4, 0.24, 1.1, DARK, false, T.plaster); K.hull(q, [[2.74, 0.56], [2.78, 1.16], [2.5, 1.98], [2.3, 2.06], [1.24, 2.06], [1.2, 0.56]], W, [c, GLASS, c, c, c], c);
    for (const s of [-1, 1]) { G.tex(T.plaster); K.face(q.pt(2.56, 1.24, s * (W + 0.012)), q.pt(2.36, 1.86, s * (W + 0.012)), q.pt(1.56, 1.86, s * (W + 0.012)), q.pt(1.56, 1.24, s * (W + 0.012)), GLASS, ...nrm(q, s)); G.tex(T.steel); q(2.79, 0.86, s * 0.66, 0.05, 0.2, 0.28, 0xe8e2c8, false, T.plaster); q(2.5, 1.58, s * 1.0, 0.07, 0.32, 0.16, 0x4a5054, false, T.plaster); }
    q(2.8, 0.88, 0, 0.04, 0.26, 0.86, DARK, false, T.plaster); q(2.8, 0.6, 0, 0.16, 0.2, 1.86, 0x9a9c98, false); solid(q, 1.98, 1.6, 0.3, 2.06, 1.84);
    q(-0.85, 0.86, 0, 3.8, 0.24, 1.86, 0x6d7478, true); for (const b of [-0.9, 0.9]) { q(-0.85, 1.2, b, 3.8, 0.42, 0.06, c, false); for (const a of [-2.6, -1.4, -0.3, 0.9]) q(a, 1.2, b * 1.035, 0.08, 0.46, 0.03, dim(c, 0.6), false); } q(-2.72, 1.2, 0, 0.06, 0.42, 1.86, c, false); q(1.02, 1.5, 0, 0.06, 0.9, 1.7, 0x4a5054, false);
    if (load) { q(-0.4, 1.4, 0, 2.6, 0.8, 1.5, load, true, T.wood); q(-1.9, 1.24, 0.1, 0.7, 0.5, 1.2, load, false, T.wood); for (const a of [-1.2, 0.3]) q(a, 1.4, 0, 0.07, 0.86, 1.56, 0x3a3428, false, T.plaster); }
    for (const a of [-1.8, 1.8]) for (const b of [-0.82, 0.82]) q.wheel(a, 0.4, b, 0.4, 0.24); G.tex(p);
  };

  /* ── 그림 창문 ── 닫힌 덧창·커튼 친 창·널로 막은 창·신문지를 바른 창. 빈 벽에 붙여 집이 살아 보이게 한다 */
  const hex = (c, k) => 'rgb(' + [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => Math.min(255, Math.round(v * (k || 1)))) + ')';
  const WIN = [
    (g, w, h, c) => {                                        // 살을 댄 덧창 두 짝
      for (const s of [0, 1]) { const x = w * (0.07 + s * 0.44), W = w * 0.42; g.fillStyle = hex(c, 0.92); g.fillRect(x, h * 0.07, W, h * 0.86); g.fillStyle = hex(c, 0.48); g.fillRect(x + W * 0.12, h * 0.13, W * 0.76, h * 0.74); const n = 11; for (let i = 0; i < n; i++) { const y = h * (0.135 + (0.73 * i) / n); g.fillStyle = hex(c, 1.02 - (i % 3) * 0.05); g.fillRect(x + W * 0.12, y, W * 0.76, (h * 0.73) / n * 0.62); } g.fillStyle = hex(c, 0.9); g.fillRect(x + W * 0.12, h * 0.48, W * 0.76, h * 0.05); g.fillStyle = '#2a2826'; for (const y of [0.16, 0.8]) g.fillRect(s ? x + W - 3 : x - 1, h * y, 4, h * 0.05); }
    },
    (g, w, h) => {                                           // 유리와 커튼
      const q = g.createLinearGradient(0, 0, w * 0.4, h); q.addColorStop(0, '#5d7683'); q.addColorStop(0.45, '#2c3d47'); q.addColorStop(1, '#1a262d'); g.fillStyle = q; g.fillRect(w * 0.07, h * 0.07, w * 0.86, h * 0.86);
      for (const s of [0, 1]) for (let i = 0; i < 5; i++) { g.fillStyle = ['#b9ad90', '#a39779', '#c6bb9e'][i % 3]; const x = s ? w * (0.93 - 0.052 * (i + 1)) : w * (0.07 + 0.052 * i); g.fillRect(x, h * 0.07, w * 0.052, h * 0.86); }
      g.fillStyle = '#8f8468'; g.fillRect(w * 0.07, h * 0.07, w * 0.86, h * 0.08); g.fillStyle = 'rgba(220,235,240,0.17)'; g.beginPath(); g.moveTo(w * 0.42, h * 0.93); g.lineTo(w * 0.66, h * 0.07); g.lineTo(w * 0.8, h * 0.07); g.lineTo(w * 0.56, h * 0.93); g.fill();
    },
    (g, w, h) => {                                           // 널을 어긋나게 댄 창
      g.fillStyle = '#11181c'; g.fillRect(w * 0.07, h * 0.07, w * 0.86, h * 0.86);
      const P = [[0.2, -0.06], [0.46, 0.05], [0.74, -0.03]]; for (const p of P) { g.save(); g.translate(w / 2, h * p[0] + h * 0.04); g.rotate(p[1]); g.fillStyle = '#7d6446'; g.fillRect(-w * 0.47, -h * 0.085, w * 0.94, h * 0.17); g.fillStyle = 'rgba(30,20,12,0.35)'; for (let i = 0; i < 4; i++) g.fillRect(-w * 0.47, -h * 0.06 + i * h * 0.035, w * 0.94, 1.4); g.fillStyle = '#26221e'; for (const s of [-0.43, 0.41]) g.fillRect(w * s, -h * 0.02, 4, 4); g.restore(); }
    },
    (g, w, h) => {                                           // 신문지를 바르고 테이프로 가위표를 한 창
      g.fillStyle = '#26353d'; g.fillRect(w * 0.07, h * 0.07, w * 0.86, h * 0.86); const r = G.mulberry(77);
      for (let i = 0; i < 5; i++) { const x = w * (0.08 + r() * 0.5), y = h * (0.08 + r() * 0.5), a = w * 0.32, b = h * 0.34; g.fillStyle = ['#b5ad98', '#a89f89', '#c0b9a6'][i % 3]; g.fillRect(x, y, a, b); g.fillStyle = 'rgba(40,36,30,0.45)'; for (let k = 0; k < 7; k++) g.fillRect(x + a * 0.08, y + b * (0.1 + k * 0.12), a * (0.4 + r() * 0.45), 1.6); }
      g.strokeStyle = '#d2c9ac'; g.lineWidth = w * 0.03; g.beginPath(); g.moveTo(w * 0.52, h * 0.08); g.lineTo(w * 0.92, h * 0.92); g.moveTo(w * 0.92, h * 0.08); g.lineTo(w * 0.52, h * 0.92); g.stroke();
    }
  ];
  const winDraw = (k, c, trim) => (g, w, h) => {
    g.fillStyle = hex(trim, 1.0); g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(w * 0.055, h * 0.055, w * 0.89, h * 0.89); WIN[k](g, w, h, c);
    if (k) { g.fillStyle = hex(trim, 1.05); g.fillRect(w * 0.475, h * 0.05, w * 0.05, h * 0.9); if (k !== 2) g.fillRect(w * 0.05, h * 0.36, w * 0.9, h * 0.035); }
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(w * 0.06, h * 0.06, w * 0.88, h * 0.05); g.fillStyle = hex(trim, 1.25); g.fillRect(0, h * 0.95, w, h * 0.05);
    const q = g.createLinearGradient(0, h * 0.5, 0, h); q.addColorStop(0, 'rgba(50,46,42,0)'); q.addColorStop(1, 'rgba(50,46,42,0.3)'); g.fillStyle = q; g.fillRect(0, h * 0.5, w, h * 0.5);
  };
  const SHUT = [0x4f6b5c, 0x4a6274, 0x7d5a40];
  /* 장소를 다 지은 뒤 한 번 부른다: 지은 건물마다 빈 벽에 그림 창문을 낸다. 문·진짜 창·간판·맞닿은 이웃집과 겹치는 자리는 비운다 */
  K.fakeWindows = (list) => {
    const same = (G.signQuads || []).filter((s) => s.at === K.at);
    for (const e of list) {
      const b = e.b, o = e.o, u0 = Array.isArray(o.use) ? o.use[0] : o.use || 'home', r = G.mulberry(Math.round(b.x0 * 13 + b.z0 * 7) + 991);
      if (o.blind === false || o.win === false || (o.blind === undefined && !/home|office|shop|inn|school|clinic|barracks/.test(u0))) continue;
      const W = o.win || {}, ww = Math.min(1.7, W.w || 1.5), wh = W.h || 1.3, sill = W.sill || 0.95, sides = W.sides || 'nsew', trim = o.trim === undefined ? 0x8d8f86 : o.trim, c = SHUT[(r() * 3) | 0];
      for (const s of ['n', 's', 'w', 'e']) {
        const ns = s === 'n' || s === 's', k = s === 'n' || s === 'w' ? -1 : 1, a = ns ? b.x0 : b.z0, L = ns ? b.x1 - b.x0 : b.z1 - b.z0, wall = ns ? (k < 0 ? b.z0 : b.z1) : k < 0 ? b.x0 : b.x1, m = Math.floor((L - 0.8) / (ww + 1.0));
        for (let f = 0; f < b.n; f++) {
          const y = b.y + f * b.h, y0 = y + sill, y1 = Math.min(y + b.h - 0.34, y0 + wh), busy = [];
          if (b.opens) for (const q of b.opens[f][s]) busy.push([q.p, q.q, q.door]);
          else {                                             // 옛 kit: 창 자리를 같은 셈으로 짚는다
            for (const q of b.doors) if (q.s === s && q.f === f) busy.push([a + L / 2 + q.c - q.w / 2, a + L / 2 + q.c + q.w / 2, true]);
            if (sides.indexOf(s) >= 0) { const shop = o.shop === s && f === 0, gap = shop ? 3.6 : W.gap || 2.9, n = Math.floor((L - 0.9) / gap), w = shop ? 2.7 : W.w || 1.3; for (let i = 0; i < n; i++) { const cc = a + ((i + 0.5) * L) / n; busy.push([cc - w / 2, cc + w / 2]); } }
          }
          for (let i = 0; i < m; i++) {
            const u = a + ((i + 0.5) * L) / m, pick = r(), kind = pick < 0.52 ? 0 : pick < 0.8 ? 1 : pick < 0.92 ? 2 : 3;
            if (r() < 0.16 || busy.some((q) => u + ww / 2 > q[0] - (q[2] ? 0.55 : 0.62) && u - ww / 2 < q[1] + (q[2] ? 0.55 : 0.62))) continue;
            const x = ns ? u : wall, z = ns ? wall : u, ox = ns ? 0 : k, oz = ns ? k : 0;
            if (G.footprints.some((p) => x + ox * 0.6 > p.x0 && x + ox * 0.6 < p.x1 && z + oz * 0.6 > p.z0 && z + oz * 0.6 < p.z1)) continue;
            if (!f && Math.max(G.floorAt(x + ox * 0.5, z + oz * 0.5), G.heightAt(x + ox * 0.5, z + oz * 0.5)) > y0 - 0.25) continue;
            if (same.some((q) => { const d = q.q[0], h = q.q[2], cx = (d[0] + h[0]) / 2, cy = (d[1] + h[1]) / 2, cz = (d[2] + h[2]) / 2; return Math.abs((ns ? cz : cx) - wall) < 0.5 && Math.abs((ns ? cx : cz) - u) < (q.w + ww) / 2 + 0.12 && cy + q.h / 2 > y0 - 0.1 && cy - q.h / 2 < y1 + 0.1; })) continue;
            const id = 'w' + kind + (kind ? '' : c) + trim; K.sign('', x, (y0 + y1) / 2, z, s, ww, y1 - y0, { id: id, px: 128, back: 0, lift: 0.022, draw: winDraw(kind, c, trim) });
          }
        }
      }
    }
  };

  /* ── 벽보 ── 눈높이에 붙은 종이. (x, z)는 벽 면 위의 자리, side는 보이는 쪽 */
  const PAPER = [
    { id: 'pa', w: 0.62, h: 0.86, bg: '#d9b23c', l: [['섬마을', 0.15, 0.13], ['노래자랑', 0.34, 0.19], ['상품 고구마 한 가마', 0.78, 0.085], ['장터 광장', 0.9, 0.085]], pic: (g, w, h) => { g.fillStyle = '#26303a'; g.beginPath(); g.arc(w * 0.42, h * 0.54, w * 0.1, 0, 6.2832); g.fill(); g.fillRect(w * 0.48, h * 0.57, w * 0.24, h * 0.055); } },
    { id: 'pb', w: 0.56, h: 0.78, bg: '#dcd6c4', l: [['고양이를 찾습니다', 0.12, 0.1], ['이름 숯검정', 0.76, 0.095], ['보신 분은 다방으로', 0.9, 0.075]], pic: (g, w, h) => { g.fillStyle = '#2c2a28'; g.beginPath(); g.ellipse(w * 0.5, h * 0.52, w * 0.22, h * 0.12, 0, 0, 6.2832); g.arc(w * 0.5, h * 0.37, w * 0.14, 0, 6.2832); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w * (0.5 + s * 0.13), h * 0.35); g.lineTo(w * (0.5 + s * 0.15), h * 0.22); g.lineTo(w * (0.5 + s * 0.03), h * 0.29); g.fill(); g.fillStyle = '#e6c95a'; g.fillRect(w * (0.5 + s * 0.06) - 2, h * 0.36, 4, 4); g.fillStyle = '#2c2a28'; } } },
    { id: 'pc', w: 0.8, h: 0.62, bg: '#2f5a78', fg: '#f3efe2', l: [['여객선 뜨는 때', 0.14, 0.15]], pic: (g, w, h) => { g.fillStyle = '#e9e4d2'; g.fillRect(w * 0.06, h * 0.27, w * 0.88, h * 0.65); g.fillStyle = '#26343c'; for (let i = 0; i < 4; i++) { g.fillRect(w * 0.06, h * (0.27 + i * 0.16), w * 0.88, 1.6); g.fillRect(w * 0.12, h * (0.33 + i * 0.16), w * 0.22, h * 0.05); g.fillRect(w * 0.48, h * (0.33 + i * 0.16), w * 0.14, h * 0.05); g.fillRect(w * 0.74, h * (0.33 + i * 0.16), w * 0.14, h * 0.05); } } },
    { id: 'pd', w: 0.58, h: 0.8, bg: '#c8c2b0', l: [['재 치우는 날', 0.16, 0.12], ['화 · 금', 0.42, 0.22], ['빗자루는 각자', 0.7, 0.1], ['마을 회의', 0.88, 0.09]] },
    { id: 'pe', w: 0.66, h: 0.5, bg: '#e2dcc8', l: [['쌀 · 고구마', 0.3, 0.24], ['삽니다', 0.68, 0.3]] }
  ];
  K.poster = (i, x, z, side, up) => {
    const p = PAPER[i % PAPER.length], X = K.X + x, Z = K.Z + z;
    K.sign('', X, G.floorAt(X, Z) + (up || 1.55), Z, side, p.w, p.h, { id: p.id, px: Math.round(p.h * 190), back: 0, lift: 0.028, draw: (g, w, h) => {
      g.fillStyle = p.bg; g.fillRect(0, 0, w, h); if (p.pic) p.pic(g, w, h);
      g.fillStyle = p.fg || '#26221e'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const t of p.l) { g.font = '900 ' + h * t[2] + "px 'Malgun Gothic','Apple SD Gothic Neo',sans-serif"; g.fillText(t[0], w / 2, h * t[1], w * 0.9); }
      g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(0, h * 0.49, w, 2); g.fillStyle = 'rgba(60,50,40,0.22)'; g.fillRect(0, h * 0.94, w, h * 0.06); g.fillRect(w * 0.9, 0, w * 0.1, h * 0.09);
    } });
  };
  /* 만국기: a에서 b로 늘어진 줄에 세모 깃발 */
  K.flags = (a, b, sag, n) => {
    K.wire(a, b, sag, 0x2a2622, 0.025); const p = G.tex(T.cloth), at = (t, d) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) - d, a[2] + (b[2] - a[2]) * t], C = [0xc49a34, 0x2f5f86, 0xc9c2ae, 0xa8502a];
    for (let i = 0; i < n; i++) { const t = (i + 0.35) / n, u = t + 0.5 / n, m = at((t + u) / 2, 0.42); G.quad(at(t, 0.01), m, m, at(u, 0.01), C[i % 4], true); } G.tex(p);
  };
  /* 바닥에 칠한 것: 건널목(줄이 놓인 쪽이 ax), 차 대는 금, 글씨 */
  K.zebra = (x, z, w, d, ax) => K.sign('', K.X + x, K.Y + 0.045, K.Z + z, 'u', w, d, { id: 'zebra' + (ax ? 1 : 0), px: Math.round(d * 34), draw: (g, W, H) => { const r = G.mulberry(5); g.fillStyle = '#c9c4b2'; const L = ax ? W : H, n = Math.round((ax ? w : d) / 0.9); for (let i = 0; i < n; i++) { const u = ((i + 0.22) * L) / n, v = (L / n) * 0.56; if (ax) g.fillRect(u, 0, v, H); else g.fillRect(0, u, W, v); } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 160; i++) g.fillRect(r() * W, r() * H, 1 + r() * 5, 1 + r() * 4); g.globalCompositeOperation = 'source-over'; } });
  K.bays = (x, z, n, dir) => K.sign('', K.X + x, K.Y + 0.045, K.Z + z, 'u', dir ? 5 : n * 2.7, dir ? n * 2.7 : 5, { id: 'bays' + n + (dir || 0), px: dir ? n * 80 : 150, draw: (g, W, H) => { g.fillStyle = '#c9c4b2'; const t = (dir ? W : H) * 0.022; for (let i = 0; i <= n; i++) { if (dir) g.fillRect(0, Math.min(H - t, (H * i) / n), W, t); else g.fillRect(Math.min(W - t, (W * i) / n), 0, t, H); } if (dir) g.fillRect(dir > 0 ? 0 : W - t, 0, t, H); else g.fillRect(0, 0, W, t); } });
  void RUBBER;
})();
