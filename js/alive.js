/* 잿빛 고리 · alive — 바람과 물결에 움직이는 것들.
   펄럭이는 깃발과 빨래, 깃발 줄, 흔들리는 간판과 갈고리, 풍향계, 물결에 까딱이는 부표와 나룻배, 집 굴뚝의 연기, 온천과 우물의 김,
   철탑과 크레인 끝에서 깜박이는 등, 갱도 천장에서 듣는 물방울.
   움직임은 모두 정점 셰이더가 한다(장소마다 모아 붙인 그물 하나, 연기·등불은 섬 전체에 하나). 멀면 그리지 않으므로 부담도 없다.
   이미 지어진 장소의 천(빨랫줄·깃발)은 지을 때 가로채서 같은 자리에 움직이는 천으로 다시 만든다: 겹치거나 떠 있는 것이 없다.
   다른 파일이 쓰는 문: G.alive.cloth·flag·spin·swing(아래), G.alive.smoke(x, y, z, 굵기), G.alive.steam, G.alive.lamp, G.alive.W(바람) */
(function () {
  'use strict';
  const G = window.G, P = G.player, Q = !!G.isQuest, clamp = G.clamp;
  const A = (G.alive = { on: true, parts: null });
  const hr = (a, b) => { const s = Math.sin(a * 91.7 + b * 263.1) * 43758.5453; return s - Math.floor(s); };
  A.hr = hr;
  /* 플레이어 가까이에서 벌어진 일을 센다(시험용) */
  A.ev = {};
  G.aliveLog = function (k, x, z) { if (Math.abs(x - P.hx) < 90 && Math.abs(z - P.hz) < 90) A.ev[k] = (A.ev[k] || 0) + 1; };

  /* ── 바람과 날씨 ── 날씨 파일(G.weather)이 있으면 그것을, 없으면 하늘 종류로 정한다 */
  const W = (A.W = { t: 0, spin: 0, k: 0.4, x: 0.86, z: 0.5, rain: 0, night: 0, dusk: 0, storm: 0, cold: 0 });
  const uW = { value: new THREE.Vector4(0, 0.4, 0.86, 0.5) }, uV = { value: new THREE.Vector4(0, 0, 0, 0) };      // (시간, 바람 세기, 방향 x·z), (돈 양, 밤, 비, 폭풍)
  A.uW = uW; A.uV = uV;
  function air(dt) {
    const w = G.weather, S = G.SKIES[G.skyIdx] || {}, n = S.name || '';
    let k = 0.3, x = 0.86, z = 0.5;
    if (w && typeof w.windA === 'number') { k = (w.wind || 0) * (0.72 + 0.45 * G.noise2(W.t * 0.19, 7.3)) + 0.45 * (w.gust || 0); x = Math.cos(w.windA); z = Math.sin(w.windA); W.rain = w.rain || 0; W.night = w.night === undefined ? G.nightK || 0 : +w.night; W.storm = w.storm || 0; }
    else {
      const a = 0.52 + (G.noise2(W.t * 0.006, 3.1) - 0.5) * 1.6;
      W.rain = S.rain ? 1 : S.drizzle || 0; W.night = G.nightK || 0; W.storm = G.stormK || 0;
      k = (0.26 + W.rain * 0.34 + W.storm * 0.6) * (0.55 + 0.9 * G.noise2(W.t * 0.19, 7.3)); x = Math.cos(a); z = Math.sin(a);
    }
    W.dusk = /녘|저녁|노을/.test(n) ? 1 : 0;
    const q = Math.min(1, dt * 1.2);
    W.k += (clamp(k, 0, 1.6) - W.k) * q; W.x += (x - W.x) * q * 0.4; W.z += (z - W.z) * q * 0.4;
    const l = Math.hypot(W.x, W.z) || 1;
    W.t += dt; W.spin += dt * (0.25 + W.k);
    uW.value.set(W.t, W.k, W.x / l, W.z / l); uV.value.set(W.spin, Math.max(W.night, W.dusk * 0.45), W.rain, W.storm);
  }

  /* ═════ 움직이는 그물 ═════
     mot: x 갈래(0 멈춤, 1 돌기, 2 흔들이, 3 드리운 천, 4 깃대에 맨 깃발, 5 물에 뜬 것, 6 풍향계), y 크기, z 빠르기, w 어긋남.
     piv: 축이나 매단 자리(4에서는 깃대 꼭대기), axi: 도는 축(1), 흔들리는 축(2), 천이 보는 쪽(3), 깃대에서의 (거리, 높이, 두께)(4) */
  const parts = new Map(); let ids = null;
  function part(x, z) {
    if (!ids) ids = Object.keys(G.poiById);
    let k = '', d = 150;
    for (const n of ids) { const p = G.poiById[n], e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; k = n; } }
    if (!k) k = Math.round(x / 160) + ',' + Math.round(z / 160);
    let b = parts.get(k);
    if (!b) parts.set(k, (b = { k: k, P: [], N: [], C: [], V: [], X: [], M: [] }));
    return b;
  }
  const rgb = (c) => (typeof c === 'number' ? G.hexRGB(c) : c);
  const O3 = [0, 0, 0];
  /* 세모 하나: p 꼭짓점 셋, col 색(0~1), 축과 움직임. amp는 꼭짓점마다 다를 수 있다 */
  function tri(b, p, q, r, col, piv, ax, m, a0, a1, a2) {
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const T = [p, q, r], S = [a0, a1, a2];
    for (let i = 0; i < 3; i++) {
      b.P.push(T[i][0], T[i][1], T[i][2]); b.N.push(nx, ny, nz); b.C.push(col[0], col[1], col[2]); b.V.push(piv[0], piv[1], piv[2]);
      const x = ax.length === 3 && typeof ax[0] === 'object' ? ax[i] : ax; b.X.push(x[0], x[1], x[2]);
      b.M.push(m[0], S[i] === undefined ? m[1] : S[i], m[2], m[3]);
    }
  }
  const quad = (b, p, q, r, s, col, piv, ax, m, a, c, d, e) => { const g = ax.length === 4 ? [[ax[0], ax[1], ax[2]], [ax[0], ax[2], ax[3]]] : [ax, ax]; tri(b, p, q, r, col, piv, g[0], m, a, c, d); tri(b, p, r, s, col, piv, g[1], m, a, d, e); };
  const REST = [0, 0, 0, 0];
  /* 축에 나란한 상자(보이는 다섯 면 + 밑) */
  function box(b, x, y, z, sx, sy, sz, c, piv, ax, m) {
    c = rgb(c); piv = piv || O3; ax = ax || O3; m = m || REST;
    const X0 = x - sx / 2, X1 = x + sx / 2, Y0 = y - sy / 2, Y1 = y + sy / 2, Z0 = z - sz / 2, Z1 = z + sz / 2, F = (p, q, r, s) => quad(b, p, q, r, s, c, piv, ax, m);
    F([X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1]); F([X1, Y0, Z0], [X0, Y0, Z0], [X0, Y1, Z0], [X1, Y1, Z0]); F([X1, Y0, Z1], [X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1]);
    F([X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0]); F([X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0]); F([X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1]);
  }
  /* 두 점을 잇는 가는 줄(엇갈린 두 면) */
  function rope(b, p, q, w, c, piv, ax, m) {
    c = rgb(c); piv = piv || O3; ax = ax || O3; m = m || REST; const h = w / 2, dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, sx = l < 1e-3 ? h : (-dz / l) * h, sz = l < 1e-3 ? 0 : (dx / l) * h;
    quad(b, [p[0] + sx, p[1], p[2] + sz], [q[0] + sx, q[1], q[2] + sz], [q[0] - sx, q[1], q[2] - sz], [p[0] - sx, p[1], p[2] - sz], c, piv, ax, m);
    const up = Math.abs(q[1] - p[1]) > l * 2;
    quad(b, up ? [p[0], p[1], p[2] + h] : [p[0], p[1] - h, p[2]], up ? [q[0], q[1], q[2] + h] : [q[0], q[1] - h, q[2]], up ? [q[0], q[1], q[2] - h] : [q[0], q[1] + h, q[2]], up ? [p[0], p[1], p[2] - h] : [p[0], p[1] + h, p[2]], c, piv, ax, m);
  }

  /* 드리운 천: 위 두 점 a·b, 아래 두 점 c(b 밑)·d(a 밑). 위는 묶여 있고 아래로 갈수록 크게 나부낀다 */
  A.cloth = function (a, b, c, d, color, from) {                 // from: 위로 이어진 천이 있으면 그 길이(세로로 긴 깃발을 토막으로 지은 곳)
    const g = part(a[0], a[2]), col = rgb(color), ux = b[0] - a[0], uz = b[2] - a[2], l = Math.hypot(ux, uz) || 1, n = [-uz / l, 0, ux / l], ph = from ? A.ph : (A.ph = hr(a[0], a[2]) * 6.28), up = from || 0, NY = 3, NX = l > 0.9 ? 2 : 1;
    const at = (i, j) => { const u = i / NX, v = j / NY, k = [0, 1, 2].map((e) => (a[e] + (b[e] - a[e]) * u) * (1 - v) + (d[e] + (c[e] - d[e]) * u) * v); return k; };
    const h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const v0 = up + (j / NY) * h, v1 = up + ((j + 1) / NY) * h, k = 1 - 0.1 * hr(i + a[0], j);
      quad(g, at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), [col[0] * k, col[1] * k, col[2] * k], O3, n, [3, 0, 2.2, ph], v1, v1, v0, v0);
    }
    A.count.cloth++;
  };
  /* 차양의 앞자락: 위(a·b)는 차양에 붙어 있고 아래(c·d)가 잘게 나부낀다 */
  A.fringe = function (a, b, c, d, color) {
    const g = part(a[0], a[2]), col = rgb(color), ux = b[0] - a[0], uz = b[2] - a[2], l = Math.hypot(ux, uz) || 1, N = Math.max(2, Math.min(9, Math.round(l / 0.5))), m = [3, 0, 3.6, hr(a[0], a[2]) * 6.28], n = [-uz / l, 0, ux / l], h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) * 2.4;
    const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    for (let i = 0; i < N; i++) quad(g, mix(d, c, i / N), mix(d, c, (i + 1) / N), mix(a, b, (i + 1) / N), mix(a, b, i / N), col, O3, n, m, h, h, 0, 0);
    A.count.fringe++;
  };
  /* 줄에 매단 세모 깃발 하나: a·b 줄 위의 두 점, c 끝 */
  A.pennant = function (a, b, c, color) {
    const ux = b[0] - a[0], uz = b[2] - a[2], l = Math.hypot(ux, uz) || 1, h = a[1] - c[1];
    tri(part(a[0], a[2]), a, c, b, rgb(color), O3, [-uz / l, 0, ux / l], [3, 0, 3.4, hr(a[0], a[2] + 5) * 6.28], 0, h * 1.5, 0);
    A.count.pennant++;
  };
  /* 깃대에 맨 깃발: (x, y, z) 깃대에 묶인 위 귀퉁이, w 길이, h 높이. 바람 따라 돌고, 바람이 자면 처진다. col 바탕, c2 띠 */
  A.flag = function (x, y, z, w, h, color, c2) {
    const g = part(x, z), c = rgb(color), d = rgb(c2 === undefined ? 0xd8d2c0 : c2), N = 6, ph = hr(x, z) * 6.28, m = [4, 1, 3, ph], piv = [x, y, z];
    for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) {
      const u0 = (i / N) * w, u1 = ((i + 1) / N) * w, v0 = -(j / 3) * h, v1 = -((j + 1) / 3) * h, q = (u, v) => [x + u, y + v, z];
      quad(g, q(u0, v1), q(u1, v1), q(u1, v0), q(u0, v0), j === 1 ? d : c, piv, [[u0, v1, 0], [u1, v1, 0], [u1, v0, 0], [u0, v0, 0]], m);
    }
    A.count.flag++;
  };
  /* 깃대까지: 밑동 (x, y, z)에서 H 높이 */
  A.pole = function (x, y, z, H, color, w, h, c2) {
    const g = part(x, z); box(g, x, y + H / 2, z, 0.07, H, 0.07, 0xb9bab2); box(g, x, y + 0.12, z, 0.42, 0.3, 0.42, 0x77736a); box(g, x, y + H + 0.05, z, 0.14, 0.12, 0.14, 0xb08a3a);
    rope(g, [x + 0.05, y + 0.9, z + 0.04], [x + 0.05, y + H - 0.05, z + 0.04], 0.012, 0xa8a496);
    A.flag(x, y + H - 0.12, z, w || 1.5, h || 0.95, color, c2);
  };
  /* 상자를 축에 매달아 흔든다: 파일 밖에서도 쓰도록 */
  A.swing = function (x, y, z, axis, amp, speed, fn) { const g = part(x, z), m = [2, amp, speed, hr(x, z) * 6.28], piv = [x, y, z]; fn((X, Y, Z, sx, sy, sz, c) => box(g, X, Y, Z, sx, sy, sz, c, piv, axis, m), (p, q, w, c) => rope(g, p, q, w, c, piv, axis, m), (a, b, c, col) => tri(g, a, b, c, rgb(col), piv, axis, m)); A.count.swing++; };
  A.spin = function (x, y, z, axis, speed, fn) { const g = part(x, z), m = [1, 1, speed, hr(x, z) * 6.28], piv = [x, y, z]; fn((X, Y, Z, sx, sy, sz, c) => box(g, X, Y, Z, sx, sy, sz, c, piv, axis, m), (a, b, c, col) => tri(g, a, b, c, rgb(col), piv, axis, m)); A.count.spin++; };
  /* 도는 날개 한 장: 축 자리 o, 축 방향 axis, 네 귀퉁이 p(배열 네 개), 색, 빠르기 */
  A.blade = function (o, axis, p, color, speed) { const g = part(o[0], o[2]), m = [1, 1, speed || 1, 0], c = rgb(color); tri(g, p[0], p[1], p[2], c, o, axis, m); tri(g, p[0], p[2], p[3], c, o, axis, m); A.count.spin++; };
  A.count = { cloth: 0, pennant: 0, flag: 0, swing: 0, spin: 0, vane: 0, float: 0, skiff: 0, fringe: 0 };

  /* 풍향계: 지붕이나 굴뚝 위. 물고기·닭·배 가운데 하나를 얹는다 */
  A.vane = function (x, y, z, s) {
    const g = part(x, z), piv = [x, y, z], m = [6, 0.12, 0.9, hr(x, z) * 6.28], c = rgb(0x2c3236), k = s || 1, f = (a, b, d) => tri(g, [x, y + a[1] * k, z + a[0] * k], [x, y + b[1] * k, z + b[0] * k], [x, y + d[1] * k, z + d[0] * k], c, piv, O3, m), kind = (hr(z, x) * 3) | 0;
    box(g, x, y + 0.36 * k, z, 0.035, 0.72 * k, 0.035, 0x3a4044); box(g, x, y + 0.42 * k, z, 0.02, 0.02, 0.62 * k, 0x3a4044, piv, O3, m);
    f([0.44, 0.42], [0.28, 0.34], [0.28, 0.5]); f([-0.36, 0.33], [-0.22, 0.42], [-0.36, 0.51]);                       // 화살
    if (kind === 0) { f([0.2, 0.62], [-0.1, 0.5], [-0.1, 0.74]); f([-0.05, 0.62], [-0.26, 0.5], [-0.26, 0.74]); }      // 물고기
    else if (kind === 1) { f([0.1, 0.5], [-0.12, 0.5], [0, 0.72]); f([0, 0.62], [0.16, 0.8], [0.06, 0.86]); f([-0.02, 0.56], [-0.24, 0.84], [-0.24, 0.58]); }      // 닭
    else { f([0.24, 0.6], [-0.2, 0.6], [-0.12, 0.5]); f([0.24, 0.6], [-0.12, 0.5], [0.16, 0.5]); f([0.02, 0.62], [0.02, 0.9], [-0.16, 0.62]); }      // 돛배
    A.count.vane++;
  };

  /* ═════ 지을 때 가로채기 ═════ 옛 장소의 빨래·깃발은 G.quad(양면)나 얇은 G.box로 만든 것이다. 천처럼 생긴 것만 골라 움직이는 천으로 바꾼다.
     G.box가 섬의 난수를 하나 쓰므로, 가로챌 때도 하나 쓴다(뒤에 오는 것들이 달라지지 않게) */
  const quad0 = G.quad, seen = (A.seen = []), last = [0, 0, 0, 0]; let ctx = 0; const T = G.TEX || {};
  const CL = new Set([T.plaster, T.cloth]);
  const indoors = () => { const p = G.indoor(false); G.indoor(p); return p; }, layer = () => { const t = G.tex(0); G.tex(t); return t; };
  function asCloth(a, b, c, d, color) {
    if (indoors()) return false;
    const E = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (c === d || E(c, d) < 0.03) {                             // 세모: 줄에 매단 깃발(위 두 점이 비슷한 높이, 끝은 그 밑)
      const w = E(a, b), h = (a[1] + b[1]) / 2 - c[1];
      if (w < 0.24 || w > 0.8 || h < 0.34 || h > 0.5 || Math.abs(a[1] - b[1]) > 0.25) return false;
      A.pennant(a, b, c, G.hexRGB(color)); return true;
    }
    const V = [a, b, c, d].sort((p, q) => q[1] - p[1]), top = V.slice(0, 2), bot = V.slice(2), h = (top[0][1] + top[1][1] - bot[0][1] - bot[1][1]) / 2, w = Math.hypot(top[0][0] - top[1][0], top[0][2] - top[1][2]);
    if (h < 0.3 || h > 1.75 || w < 0.25 || w > 2.3 || Math.abs(top[0][1] - top[1][1]) > 0.3 || Math.abs(bot[0][1] - bot[1][1]) > 0.3) return false;
    const near = Math.hypot(top[0][0] - bot[0][0], top[0][2] - bot[0][2]) < Math.hypot(top[0][0] - bot[1][0], top[0][2] - bot[1][2]) ? [bot[0], bot[1]] : [bot[1], bot[0]];
    if (Math.hypot(top[0][0] - near[0][0], top[0][2] - near[0][2]) > 0.42) return false;
    const y0 = (top[0][1] + top[1][1]) / 2, x = (top[0][0] + top[1][0]) / 2, z = (top[0][2] + top[1][2]) / 2, F = G.poiById.fort, up = y0 - G.heightAt(x, z);
    if (F && Math.hypot(x - F.x, z - F.z) < 45 && Math.abs(w - 0.95) < 0.06 && Math.abs(h - 0.8) < 0.02) {                       // 요새의 드리운 깃발: 네 토막이 한 장이다
      const on = Math.abs(last[0] - x) + Math.abs(last[2] - z) < 0.5 && Math.abs(last[1] - y0) < 0.05 ? last[3] : 0; last[0] = x; last[1] = y0 - h; last[2] = z; last[3] = on + h;
      A.cloth(top[0], top[1], near[1], near[0], G.hexRGB(color), on); return true;
    }
    /* 빨랫줄을 지을 때(ctx)가 아니면 더 까다롭게: 사람 키 높이의 줄에 똑바로 걸린 것만(접시 안테나·그물·유리 따위가 걸리지 않게) */
    const H = G.poiById.chapel; if (!ctx && H && Math.hypot(x - H.x, z - H.z) < 18) return false;      // 색유리 창
    if (!ctx && (w < 0.36 || w > 0.95 || h < 0.5 || h > 1.25 || up < 1.5 || up > 2.5 || Math.abs(top[0][1] - top[1][1]) > 0.1 || Math.abs(bot[0][1] - bot[1][1]) > 0.12 || Math.hypot(top[0][0] - near[0][0], top[0][2] - near[0][2]) > 0.2)) return false;
    seen.push([+a[0].toFixed(1), +a[1].toFixed(1), +a[2].toFixed(1), +w.toFixed(2), +h.toFixed(2)]);
    A.cloth(top[0], top[1], near[1], near[0], G.hexRGB(color)); return true;
  }
  /* 차양과 좌판의 앞자락: 문 높이쯤에 걸린, 낮고 긴 똑바른 천 */
  const HEM = new Set([T.plaster, T.cloth, T.roof]);
  function asHem(a, b, c, d, color) {
    if (indoors() || Math.abs(a[1] - b[1]) > 0.02 || Math.abs(c[1] - d[1]) > 0.02) return false;
    const h = Math.abs(a[1] - d[1]), w = Math.hypot(a[0] - b[0], a[2] - b[2]); if (h < 0.17 || h > 0.32 || w < 0.5 || w > 7 || Math.hypot(a[0] - d[0], a[2] - d[2]) > 0.06) return false;
    const up = Math.max(a[1], d[1]) - G.heightAt(a[0], a[2]); if (up < 1.6 || up > 3.7) return false;
    if (a[1] > d[1]) A.fringe(a, b, c, d, G.hexRGB(color)); else A.fringe(d, c, b, a, G.hexRGB(color)); return true;
  }
  G.quad = function (a, b, c, d, color, two) {
    if (two === true && A.on && HEM.has(layer()) && asHem(a, b, c, d, color)) return undefined;
    if (two === true && A.on && CL.has(layer()) && asCloth(a, b, c, d, color)) return undefined;
    return quad0.apply(this, arguments);
  };
  const box0 = G.box;
  function boxed(cx, cy, cz, sx, sy, sz, color, solid) {
    if (solid === false && A.on && sy > 0.35 && sy < 1.01 && Math.min(sx, sz) < 0.0215 && layer() === T.plaster && !indoors()) {
      const w = Math.max(sx, sz);
      if (w > 0.35 && w < 1.06) {
        G.mapRand();
        if (w === 1 && sy === 0.62) A.flag(cx - 0.52, cy + 0.31, cz, 1.35, 0.8, G.hexRGB(color));                          // 깃대에 붙은 네모 판
        else { const X = sx > sz ? w / 2 : 0, Z = sx > sz ? 0 : w / 2, t = cy + sy / 2, u = cy - sy / 2; A.cloth([cx - X, t, cz - Z], [cx + X, t, cz + Z], [cx + X, u, cz + Z], [cx - X, u, cz - Z], G.hexRGB(color)); }
        return undefined;
      }
    }
    return box0.apply(this, arguments);
  }
  G.box = boxed;
  const inCtx = (o, k) => { const f = o[k]; if (typeof f === 'function') o[k] = function () { ctx++; try { return f.apply(this, arguments); } finally { ctx--; } }; };
  if (G.kit8) inCtx(G.kit8, 'laundry');
  if (G.kit12) { const k12 = G.kit12; G.kit12 = function () { const K = k12.apply(this, arguments); if (K) inCtx(K, 'laundry'); return K; }; }
  /* 옥상 빨랫줄(dress.js): 자세(Pose)의 면으로 그리므로 그 순간만 가로챈다 */
  if (G.kit && G.kit.D && G.kit.D.line) {
    const line0 = G.kit.D.line;
    G.kit.D.line = function (r) {
      const o = line0(r), draw = o.draw;
      o.draw = function (p) {
        const face = p.face;
        p.face = function (a, b, c, d, col, k) {
          if (p.M.dry || !A.on || Q || c === d) return face.apply(p, arguments);
          const V = [a, b, c, d].map((q) => p.at(q[0], q[1], q[2])).sort((s, t) => t[1] - s[1]), C = (G.kit.rgb ? G.kit.rgb(col) : rgb(col)), e = typeof k === 'number' ? k : 1, n = Math.hypot(V[0][0] - V[2][0], V[0][2] - V[2][2]) < Math.hypot(V[0][0] - V[3][0], V[0][2] - V[3][2]) ? [V[2], V[3]] : [V[3], V[2]];
          A.cloth(V[0], V[1], n[1], n[0], [C[0] * e, C[1] * e, C[2] * e]); return undefined;
        };
        try { return draw.call(o, p); } finally { p.face = face; }
      };
      return o;
    };
  }

  /* ═════ 재기 ═════ */
  /* (x, z)를 덮은 상자 가운데 lo~hi 사이에 있는 가장 높은 것의 윗면. 없으면 null */
  const found = [];
  function topAt(x, z, lo, hi) { let y = null; found.length = 0; for (const b of G.nearBoxes(x - 0.2, x + 0.2, z - 0.2, z + 0.2, found, true)) if (b.y1 > lo && b.y1 < hi && (y === null || b.y1 > y)) y = b.y1; return y; }
  function underAt(x, z, lo, hi) { let y = null; found.length = 0; for (const b of G.nearBoxes(x - 0.3, x + 0.3, z - 0.3, z + 0.3, found, true)) if (b.y0 > lo && b.y0 < hi && (y === null || b.y0 < y)) y = b.y0; return y; }
  const free = (x0, x1, z0, z1, y0, y1) => { found.length = 0; for (const b of G.nearBoxes(x0, x1, z0, z1, found, true)) if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1 && b.y1 > y0 && b.y0 < y1) return false; return true; };
  A.topAt = topAt; A.free = free;
  /* 빈 땅 한 칸: (x, z) 둘레에서 가까운 데부터 */
  function spot(x, z, r, h) {
    for (let k = 0; k < 44; k++) { const a = k * 2.4, d = k ? 0.8 + k * 0.42 : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, y = G.heightAt(X, Z); if (y > 0.3 && G.floorAt(X, Z) < y + 0.05 && free(X - r, X + r, Z - r, Z + r, y - 0.2, y + (h || 7)) && G.pathD(X, Z) > 3.9) return [X, y, Z]; }
    return null;
  }

  /* ═════ 떠 있는 것 ═════ 배를 대는 자리 앞바다의 부표와 묶어 둔 나룻배. 배는 부딪히는 상자가 있어야 하므로 장소를 지을 때 놓는다 */
  const SEA = ['harbor', 'dock', 'port', 'ferry', 'light', 'dive', 'salt', 'battery', 'islet', 'north'], floats = (A.floats = []);
  const boatC = [[0x2f5f78, 0xb9b09a], [0x8a4a2c, 0xc2b896], [0x4f6a4a, 0xb8ad8e], [0x6a5a3c, 0x9a8f78]];
  function skiff(x, z, th, c) {
    const g = part(x, z), piv = [x, 0, z], m = [5, 0.05, 0.045, hr(x, z) * 6.28], cs = Math.cos(th), sn = Math.sin(th), at = (u, y, v) => [x + u * cs + v * sn, y, z - u * sn + v * cs], q = (a, b, d, e, col, k) => { const v = rgb(col); quad(g, a, b, d, e, [v[0] * k, v[1] * k, v[2] * k], piv, O3, m); };
    const S = [[-2.1, 0.5, 0.48], [-1.0, 0.78, 0.43], [0.4, 0.82, 0.43], [1.5, 0.5, 0.52], [2.3, 0.02, 0.7]];                 // 이물 쪽 +u: 자리, 반너비, 뱃전 높이
    for (let i = 0; i < S.length - 1; i++) for (const s of [-1, 1]) {
      const a = S[i], b = S[i + 1];
      q(at(a[0], a[2], s * a[1]), at(b[0], b[2], s * b[1]), at(b[0], -0.12, s * b[1] * 0.72), at(a[0], -0.12, s * a[1] * 0.72), c[0], s > 0 ? 1 : 0.82);
      q(at(a[0], a[2], s * a[1]), at(b[0], b[2], s * b[1]), at(b[0], 0.15, s * b[1] * 0.7), at(a[0], 0.15, s * a[1] * 0.7), c[1], 0.62);
      q(at(a[0], a[2] + 0.02, s * a[1] * 1.05), at(b[0], b[2] + 0.02, s * b[1] * 1.05), at(b[0], b[2] + 0.02, s * b[1] * 0.86), at(a[0], a[2] + 0.02, s * a[1] * 0.86), c[1], 1.05);
      if (s > 0) q(at(a[0], 0.16, a[1] * 0.74), at(b[0], 0.16, b[1] * 0.74), at(b[0], 0.16, -b[1] * 0.74), at(a[0], 0.16, -a[1] * 0.74), c[1], 0.55);
    }
    q(at(-2.1, 0.48, 0.5), at(-2.1, 0.48, -0.5), at(-2.1, -0.12, -0.36), at(-2.1, -0.12, 0.36), c[0], 0.9);
    for (const u of [-1.2, 0.2]) q(at(u - 0.16, 0.36, 0.7), at(u + 0.16, 0.36, 0.72), at(u + 0.16, 0.36, -0.72), at(u - 0.16, 0.36, -0.7), c[1], 0.9);
    q(at(-1.7, 0.34, 0.36), at(1.5, 0.4, 0.2), at(1.5, 0.4, 0.13), at(-1.7, 0.34, 0.29), 0x8a744e, 1); q(at(-1.6, 0.36, -0.3), at(1.6, 0.4, -0.2), at(1.6, 0.4, -0.13), at(-1.6, 0.36, -0.23), 0x8a744e, 0.95);      // 노
    A.count.skiff++;
  }
  function buoy(x, z, c) {
    const g = part(x, z), piv = [x, 0, z], m = [5, 0.16, 0.16, hr(x, z) * 6.28], C = rgb(c), D = rgb(0xd9d4c4), I = rgb(0x31363a), N = 7, R = (r, y, i) => { const a = (i / N) * 6.2832; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
    const ring = (r0, y0, r1, y1, col) => { for (let i = 0; i < N; i++) { const k = 0.8 + 0.2 * Math.cos((i / N) * 6.28 - 0.8), v = [col[0] * k, col[1] * k, col[2] * k]; quad(g, R(r0, y0, i + 1), R(r0, y0, i), R(r1, y1, i), R(r1, y1, i + 1), v, piv, O3, m); } };
    ring(0.7, -0.4, 0.78, 0.18, C); ring(0.78, 0.18, 0.3, 0.42, I); ring(0.26, 0.42, 0.16, 1.5, C); ring(0.2, 0.8, 0.185, 1.12, D); ring(0.17, 1.5, 0.05, 1.82, I);
    for (let i = 0; i < 3; i++) { const a = R(0.62, 0.36, i * 2.33), b = R(0.12, 1.5, i * 2.33); rope(g, a, b, 0.05, 0x31363a, piv, O3, m); }
    floats.push({ x: x, z: z }); A.count.float++;
  }
  G.place(function () {
    for (const n of SEA) {
      const p = G.poiById[n]; if (!p) continue;
      const a0 = Math.atan2(p.z, p.x);
      let left = 2;
      for (let k = 0; k < 90 && left; k++) {                       // 나룻배: 물이 무릎보다 깊고 5 m 둘레가 빈 자리
        const a = hr(p.x + k, 41) * 6.2832, r = 12 + hr(p.z + k, 43) * 58, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = G.heightAt(x, z), ax = hr(k, p.x) < 0.5;
        if (h > -0.9 || h < -3.4 || !free(x - 4.2, x + 4.2, z - 4.2, z + 4.2, -4, 9) || floats.some((f) => Math.hypot(f.x - x, f.z - z) < 12)) continue;
        let shore = 99; for (let i = 0; i < 12; i++) for (const e of [7, 12]) { const X = x + Math.cos(i * 0.5236) * e, Z = z + Math.sin(i * 0.5236) * e; if (G.heightAt(X, Z) > -0.2 || !free(X - 0.4, X + 0.4, Z - 0.4, Z + 0.4, -1, 3)) shore = Math.min(shore, e); }
        if (shore > 90) continue;                                                                                                              // 뭍이나 잔교에서 너무 멀다
        skiff(x, z, ax ? 0 : 1.5708, boatC[(hr(k, p.z) * 4) | 0]); floats.push({ x: x, z: z, boat: 1 });
        G.solid(x - (ax ? 2 : 0.7), x + (ax ? 2 : 0.7), -0.5, 0.36, z - (ax ? 0.7 : 2), z + (ax ? 0.7 : 2)); left--;
      }
      let want = n === 'salt' || n === 'north' ? 1 : 3;
      for (let k = 0; k < 60 && want; k++) {                       // 부표: 물길을 따라 바다 쪽으로
        const a = a0 + (hr(p.x + k, 47) - 0.5) * 1.9, r = 45 + k * 2.6 + hr(k, 49) * 30, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
        if (Math.abs(x) > G.cfg.SIZE / 2 + 60 || Math.abs(z) > G.cfg.SIZE / 2 + 60 || G.heightAt(x, z) > -2.4 || !free(x - 5, x + 5, z - 5, z + 5, -6, 12) || floats.some((f) => Math.hypot(f.x - x, f.z - z) < 26)) continue;
        buoy(x, z, want % 2 ? 0xc26a1e : 0xb89a24); want--;
      }
    }
  });

  /* ═════ 자리를 재서 더하는 것 ═════ 모든 장소가 선 뒤(init) 실제 상자 높이를 재서 놓는다 */
  const smokes = (A.smokes = []), steams = (A.steams = []), lamps = (A.lamps = []), drips = (A.drips = []), flames = (A.flames = []), plumes = (A.plumes = []);
  A.smoke = (x, y, z, s) => smokes.push({ x: x, y: y, z: z, s: s || 1 });
  A.steam = (x, y, z, s) => (s >= 1.9 ? plumes : steams).push({ x: x, y: y, z: z, s: s || 1 });
  A.lamp = (x, y, z, s, slow) => lamps.push({ x: x, y: y, z: z, s: s || 1, slow: slow || 0 });
  const HOOK = (x, y, z, L) => A.swing(x, y, z, [0.8, 0, 0.6], 0.09, 1.1, (bx, rp, tr) => {
    rp([x, y, z], [x, y - L, z], 0.05, 0x2f3436); bx(x, y - L - 0.12, z, 0.26, 0.34, 0.16, 0xb08a2a);
    for (const q of [[[-0.03, -0.28], [0.05, -0.28], [0.03, -0.46]], [[-0.03, -0.46], [0.09, -0.4], [0.04, -0.6]], [[0.04, -0.6], [0.09, -0.4], [0.2, -0.54]], [[0.04, -0.6], [0.2, -0.54], [0.16, -0.68]], [[0.2, -0.54], [0.27, -0.4], [0.27, -0.56]]]) tr([x + q[0][0], y - L + q[0][1], z], [x + q[1][0], y - L + q[1][1], z], [x + q[2][0], y - L + q[2][1], z], 0x3a4044);
  });
  /* 간판 그림(볼록한 다각형들): 물고기, 빵, 김 나는 잔, 장화 */
  const dk = (L) => { L.dark = 1; return L; }, ICON = [
    [[-0.13, 0, -0.06, 0.085, 0.06, 0.095, 0.17, 0.04, 0.215, 0, 0.17, -0.05, 0.06, -0.09, -0.06, -0.08], [-0.11, 0, -0.23, 0.1, -0.19, 0, -0.23, -0.1], dk([0.13, 0.035, 0.155, 0.012, 0.13, -0.01, 0.105, 0.012])],
    [[-0.21, -0.1, -0.22, 0.02, -0.16, 0.09, -0.05, 0.12, 0.05, 0.12, 0.16, 0.09, 0.22, 0.02, 0.21, -0.1], dk([-0.11, -0.03, -0.08, 0.075, -0.055, 0.075, -0.085, -0.03]), dk([0.0, -0.03, 0.03, 0.08, 0.055, 0.08, 0.025, -0.03]), dk([0.11, -0.03, 0.14, 0.065, 0.165, 0.055, 0.135, -0.03])],
    [[-0.15, 0.03, 0.1, 0.03, 0.085, -0.09, 0.05, -0.14, -0.1, -0.14, -0.135, -0.09], [0.1, 0.015, 0.18, -0.005, 0.18, -0.03, 0.095, -0.02], [0.18, -0.005, 0.175, -0.08, 0.15, -0.075, 0.155, -0.02], [0.175, -0.08, 0.08, -0.1, 0.085, -0.075, 0.155, -0.06], [-0.09, 0.06, -0.065, 0.11, -0.09, 0.16, -0.07, 0.16, -0.04, 0.11, -0.065, 0.06], [0.01, 0.06, 0.035, 0.11, 0.01, 0.16, 0.03, 0.16, 0.06, 0.11, 0.035, 0.06]],
    [[-0.14, 0.17, 0.03, 0.17, 0.03, -0.02, -0.14, -0.02], [-0.14, -0.01, 0.03, -0.01, 0.13, -0.05, 0.19, -0.1, 0.19, -0.13, -0.14, -0.13], dk([-0.14, 0.115, 0.03, 0.115, 0.03, 0.09, -0.14, 0.09]), [-0.14, -0.12, -0.05, -0.12, -0.05, -0.165, -0.14, -0.165]]];
  /* 처마에 매단 가게 간판: 벽에서 튀어나온 쇠막대 밑에서 흔들린다. 그림은 물고기·빵·잔·장화 */
  function shopSign(x, y, z, nx, nz) {
    const g = part(x, z), X = (o) => x + nx * o, Z = (o) => z + nz * o, C = [0x2f4f66, 0x7a5a22, 0x4a3a2c, 0x38564a], h = hr(x, z), c = C[(h * 4) | 0], pc = rgb(0xe0d6ba), ax = [nx, 0, nz], mk = (h * 97 % 1 * 4) | 0;
    rope(g, [X(0), y, Z(0)], [X(0.92), y, Z(0.92)], 0.045, 0x2c3134); rope(g, [X(0.02), y - 0.34, Z(0.02)], [X(0.4), y, Z(0.4)], 0.03, 0x2c3134);
    A.swing(X(0.5), y, Z(0.5), ax, 0.16, 1.7, (bx, rp, tr) => {
      for (const o of [0.24, 0.76]) rp([X(o), y, Z(o)], [X(o), y - 0.12, Z(o)], 0.016, 0x2c3134);
      bx(X(0.5), y - 0.36, Z(0.5), nx ? 0.68 : 0.045, 0.48, nx ? 0.045 : 0.68, c);
      for (const sd of [-1, 1]) for (const L of ICON[mk]) { const v = (i) => [X(0.5 + L[i * 2]) + (nx ? 0 : sd * 0.026), y - 0.36 + L[i * 2 + 1], Z(0.5 + L[i * 2]) + (nx ? sd * 0.026 : 0)]; for (let i = 1; i < L.length / 2 - 1; i++) tr(v(0), v(i), v(i + 1), L.dark ? c : pc); }
    });
  }
  const FLAGC = [[0x2f5f86, 0xd8d2c0], [0xb87a22, 0x33393d], [0x3f6a5a, 0xd8d2c0], [0x6a4a7a, 0xd9b45a], [0x8a3a26, 0xd8d2c0]];

  function bunting(p) {                                          // 마주 보는 두 건물의 처마 사이에 깃발 줄
    const L = G.blds.filter((b) => Math.hypot((b.x0 + b.x1) / 2 - p.x, (b.z0 + b.z1) / 2 - p.z) < 75 && b.y !== undefined); let n = 0;
    for (let i = 0; i < L.length && n < 2; i++) for (let j = i + 1; j < L.length && n < 2; j++) for (const ax of [true, false]) {
      const a = L[i], b = L[j], lo = ax ? 'x0' : 'z0', hi = ax ? 'x1' : 'z1', l2 = ax ? 'z0' : 'x0', h2 = ax ? 'z1' : 'x1', A0 = a[lo] < b[lo] ? a : b, B0 = A0 === a ? b : a, gap = B0[lo] - A0[hi], s0 = Math.max(a[l2], b[l2]) + 0.8, s1 = Math.min(a[h2], b[h2]) - 0.8;
      if (gap < 4.5 || gap > 15 || s1 < s0) continue;
      const s = s0 + (s1 - s0) * hr(a.x0, b.z0), y = Math.min(a.y + a.h * a.n, b.y + b.h * b.n) - 0.3, u0 = A0[hi], u1 = B0[lo], mid = (u0 + u1) / 2, g = G.heightAt(ax ? mid : s, ax ? s : mid), sag = 0.05 * gap;
      if (y - sag - 0.5 - g < 2.7 || y - g > 9) continue;
      const X = (u) => (ax ? u : s), Z = (u) => (ax ? s : u);
      if (!free(ax ? u0 + 0.5 : s - 0.3, ax ? u1 - 0.5 : s + 0.3, ax ? s - 0.3 : u0 + 0.5, ax ? s + 0.3 : u1 - 0.5, y - sag - 0.8, y + 0.2)) continue;
      if (topAt(X(u0 - 0.15), Z(u0 - 0.15), y - 0.2, 90) === null || topAt(X(u1 + 0.15), Z(u1 + 0.15), y - 0.2, 90) === null) continue;      // 두 끝에 정말 벽이 있나
      const at = (t) => [X(u0 + (u1 - u0) * t), y - sag * 4 * t * (1 - t), Z(u0 + (u1 - u0) * t)], w = part(X(mid), Z(mid)), N = Math.round(gap / 0.62), C = [0xd8d2c0, 0x2f5f86, 0xc08a2a, 0x7a3a2a];
      for (let k = 0; k < 6; k++) rope(w, at(k / 6), at((k + 1) / 6), 0.02, 0x4a4a46);
      for (let k = 1; k < N; k++) { const q = at((k - 0.3) / N), r = at((k + 0.3) / N); A.pennant(q, r, [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2 - 0.4, (q[2] + r[2]) / 2], C[k % 4]); }
      n++; break;
    }
    return n;
  }
  function signsAt(p, most) {                                    // 가게와 여관의 문 옆에 매단 간판
    let n = 0;
    for (const b of G.blds) {
      if (n >= most || b.y === undefined || Math.hypot((b.x0 + b.x1) / 2 - p.x, (b.z0 + b.z1) / 2 - p.z) > 80 || b.h < 2.6) continue;
      const u = b.o && [].concat(b.o.use || 'home')[0]; if (u !== 'shop' && u !== 'inn' && u !== 'cafe') continue;
      for (const s of ['s', 'e', 'n', 'w']) {
        const ns = s === 's' || s === 'n', nx = s === 'e' ? 1 : s === 'w' ? -1 : 0, nz = s === 's' ? 1 : s === 'n' ? -1 : 0, x = ns ? b.x0 + 0.42 : nx > 0 ? b.x1 : b.x0, z = ns ? (nz > 0 ? b.z1 : b.z0) : b.z0 + 0.42, y = b.y + 3.02;
        const g = G.heightAt(x + nx, z + nz); if (y - 0.62 - g < 2.25) continue;
        if (!free(x + (nx < 0 ? -1.05 : nx ? 0.06 : -0.35), x + (nx > 0 ? 1.05 : nx ? -0.06 : 0.35), z + (nz < 0 ? -1.05 : nz ? 0.06 : -0.35), z + (nz > 0 ? 1.05 : nz ? -0.06 : 0.35), y - 0.75, y + 0.15)) continue;
        if (free(x - nx * 0.2 - 0.05, x - nx * 0.2 + 0.05, z - nz * 0.2 - 0.05, z - nz * 0.2 + 0.05, y - 0.05, y + 0.05)) continue;      // 붙일 벽이 없다
        shopSign(x, y, z, nx, nz); n++; break;
      }
    }
  }
  function furnish() {
    const PO = G.poiById, at = (n, x, z) => { const p = PO[n]; return p ? [p.x + x, p.z + z, p.y] : null; };
    /* 집 굴뚝(0.6 m 네모, 2 m): 반은 연기를 피우고, 몇은 풍향계를 얹는다 */
    for (const b of G.boxes) {
      if (Math.abs(b.x1 - b.x0 - 0.6) > 0.01 || Math.abs(b.z1 - b.z0 - 0.6) > 0.01 || Math.abs(b.y1 - b.y0 - 2) > 0.01) continue;
      const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; if (b.y0 < G.heightAt(x, z) + 2) continue;
      const h = hr(x, z); if (h < 0.5) A.smoke(x, b.y1 + 0.35, z, 0.75 + h * 0.6); else if (h > 0.66) A.vane(x + 0.2, b.y1 + 0.1, z + 0.2, 1);
    }
    /* 큰 굴뚝: 재서 있으면 연기 */
    for (const q of [['brick', -10.4, -18.2, 24, 2.2], ['apt', -10.2, 32.2, 15, 2], ['mine', 14.7, 19.6, 18, 2], ['green', 27.6, -26.6, 14, 1.8], ['bunker', -15.6, -14.6, 4, 0.8]]) { const o = at(q[0], q[1], q[2]); if (!o) continue; const y = topAt(o[0], o[1], o[2] + q[3], o[2] + 60); if (y !== null) A.smoke(o[0], y + 0.4, o[1], q[4]); }
    { const o = at('ranch', -21.3, 10.6), y = o && topAt(o[0], o[1], o[2] + 2, o[2] + 9); if (y) A.smoke(o[0], Math.max(y + 0.3, G.heightAt(o[0], o[1]) + 5.0), o[1], 0.9); }
    { const o = at('tanks', 24, 21), y = o && topAt(o[0], o[1], o[2] + 12, o[2] + 24); if (y) { flames.push({ x: o[0], y: y + 0.7, z: o[1], s: 1 }); A.smoke(o[0], y + 2.2, o[1], 0.9); } }
    /* 온천·우물의 김 */
    for (const v of G.steamVents || []) { const x = v.x === undefined ? v[0] : v.x, z = v.z === undefined ? v[1] : v.z; A.steam(x, v.y === undefined ? Math.max(G.heightAt(x, z), 0) + 0.15 : v.y, z, v.s || v[2] || 1); }
    /* 깜박이는 등: 철탑·크레인·높은 굴뚝 끝. 있는 것만 */
    for (const q of [['mast', 9, -4, 30, 1.3, 45.6], ['brick', -10.4, -18.2, 24, 1], ['apt', -10.2, 32.2, 15, 0.9], ['mine', 14.7, 19.6, 18, 0.9], ['green', 27.6, -26.6, 14, 0.9]]) { const o = at(q[0], q[1], q[2]); if (!o) continue; const y = topAt(o[0], o[1], o[2] + q[3], o[2] + 80); if (y !== null || q[5]) A.lamp(o[0] + (q[5] ? 0 : 0.9), q[5] ? o[2] + q[5] : y - 0.6, o[1], q[4]); }
    for (const t of G.turbines || []) if (hr(t.x, t.z) < 0.8) A.lamp(t.x, t.y + 1.3, t.z - 1.5, 0.9, 1);
    for (const f of floats) if (!f.boat) A.lamp(f.x, 1.95, f.z, 0.5, 2);
    if (PO.port) for (const c of [[-60, -0.32, 1, 31, 37], [-24, 0.75, 0.66, 27, 41]]) {
      const l = Math.hypot(c[1], c[2]), x = PO.port.x + c[0] + (c[1] / l) * c[3], z = PO.port.z + 75 + (c[2] / l) * c[3], y = underAt(x, z, 5.5, 12);
      if (y !== null) { HOOK(x, y + 0.05, z, 2.1); A.lamp(x, y + c[4] - 8.3 + 0.9, z, 1); }
    }
    { const o = at('dock', 11.1, 18.9), y = o && underAt(o[0], o[1], 2.5, 12); if (y) HOOK(o[0], y + 0.05, o[1], 1.2); }
    /* 깃대: 사람이 모이는 자리마다 하나씩 */
    let c = 0;
    for (const q of [['harbor', 10, -12, 7.5], ['ferry', -8, -16, 7], ['port', -4, -34, 8], ['air', -36, -30, 8], ['town', -4, 6, 7], ['lodge', 13, 12, 7], ['yard', 6, -30, 7.5], ['tanks', -20, -20, 7], ['mast', -6, 14, 6.5], ['geo', 16, 22, 7], ['salt', 10, 14, 6], ['islet', 0, 8, 6], ['north', 12, 6, 6.5], ['green', 4, 22, 6.5], ['mill', 12, 14, 6], ['ranch', 6, 14, 6.5]]) {
      const p = PO[q[0]], s = p && spot(p.x + q[1], p.z + q[2], 0.45, q[3] + 1); if (!s) continue;
      const f = FLAGC[c++ % 5]; A.pole(s[0], s[1] - 0.1, s[2], q[3], f[0], 1.7, 1.05, f[1]);
    }
    for (const n of ['village', 'harbor', 'town', 'dock', 'ferry', 'camp', 'lodge', 'school', 'north', 'islet', 'chapel']) if (PO[n]) { bunting(PO[n]); signsAt(PO[n], 3); }
    /* 땅속에서 듣는 물: 전리품 자리 가운데 천장이 낮은 곳 */
    for (const n of ['mine', 'bunker', 'geo', 'battery', 'dive']) {
      const p = PO[n]; if (!p) continue; let k = 0;
      for (const s of G.lootSpots) {
        if (k > 9 || Math.hypot(s.x - p.x, s.z - p.z) > 60) continue;
        const f = s.y === undefined ? G.floorAt(s.x, s.z) : s.y, x = s.x + 0.7, z = s.z + 0.5, u = G.rayBoxes(x, f + 0.6, z, 1e-5, 1, 1e-5, 9); if (u > 8 || u < 0.9) continue;
        const d = G.rayBoxes(x, f + 0.6, z, 1e-5, -1, 1e-5, 3); drips.push({ x: x, y: f + 0.6 + u - 0.02, z: z, h: u + Math.min(d, 0.6) - 0.02 }); k++;
      }
    }
  }

  /* ═════ 그물 만들기 ═════ */
  const VS_HEAD = ['#include <common>', 'attribute vec3 piv, axi; attribute vec4 mot; uniform vec4 alW, alV;',
    'vec3 alRot(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }',
    'void alMove(inout vec3 p, inout vec3 n) {',
    ' float T = mot.x, t = alW.x, w = alW.y, h = mot.w; vec2 d = alW.zw;',
    ' if (T < 0.5) return;',
    ' if (T < 1.5) { float a = h + alV.x * mot.z; p = piv + alRot(p - piv, axi, a); n = alRot(n, axi, a); }',
    ' else if (T < 2.5) { float g = mot.y * (0.3 + 1.1 * w), a = g * (0.7 * sin(t * mot.z + h) + 0.3 * sin(t * mot.z * 0.63 + h * 2.1)), b = g * 0.35 * sin(t * mot.z * 0.87 + h * 1.3); vec3 k = vec3(-axi.z, 0.0, axi.x);',
    '  p = piv + alRot(alRot(p - piv, axi, a), k, b); n = alRot(n, axi, a); }',
    ' else if (T < 3.5) { float u = p.x * axi.z - p.z * axi.x, s = dot(d, axi.xz), r = u * 3.1 - t * (mot.z + w * 1.6) + p.y * 2.2 + h, a = mot.y * (0.08 + 0.2 * w);',
    '  float o = mot.y * s * w * 0.55 + a * sin(r) + a * 0.45 * sin(r * 1.7 + h); p.xz += axi.xz * o; p.y += min(mot.y, abs(o)) * abs(o) * 0.45;',
    '  n = normalize(n + vec3(axi.z, 0.0, -axi.x) * (cos(r) * 0.55 * min(1.0, mot.y * 2.0))); }',
    ' else if (T < 4.5) { float L = axi.x, f = clamp(w * 1.25, 0.0, 1.0), dr = mix(1.32, 0.1, f), r = t * (2.6 + 3.2 * w) - L * 3.6 + axi.y * 0.8 + h, o = sin(r) * L * (0.06 + 0.13 * f) + axi.z; vec3 D = vec3(d.x, 0.0, d.y), S = vec3(-d.y, 0.0, d.x);',
    '  p = piv + D * (L * cos(dr)) + S * o + vec3(0.0, axi.y * mix(0.94, 1.0, f) - L * sin(dr), 0.0); n = normalize(S + D * cos(r) * 0.6 + vec3(0.0, 0.25, 0.0)); }',
    ' else if (T < 5.5) { float q = 1.0 + alV.w + 0.6 * w, a = sin(t * 0.9 + h) * mot.z * q, b = sin(t * 0.73 + h * 1.7) * mot.z * 0.8 * q; p = piv + alRot(alRot(p - piv, vec3(1.0, 0.0, 0.0), a), vec3(0.0, 0.0, 1.0), b); p.y += (sin(t * 1.05 + h * 2.0) * 0.7 + sin(t * 1.9 + h) * 0.3) * mot.y * q; }',
    ' else { float a = atan(-d.x, -d.y) + sin(t * mot.z + h) * mot.y * (0.5 + w) * 2.0; p = piv + alRot(p - piv, vec3(0.0, 1.0, 0.0), a); n = alRot(n, vec3(0.0, 1.0, 0.0), a); }',
    '}'].join('\n');
  function material() {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.alW = uW; sh.uniforms.alV = uV;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', VS_HEAD).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 alP = position; alMove(alP, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = alP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.1;');      // 얇은 천은 빛이 조금 비친다
    };
    return G.cloudify ? G.cloudify(m) : m;
  }
  const list = (A.parts = []);
  function build() {
    const mat = material();
    parts.forEach((b) => {
      const g = new THREE.BufferGeometry(), n = b.P.length / 3; if (!n) return;
      for (const [k, v, s] of [['position', b.P, 3], ['normal', b.N, 3], ['color', b.C, 3], ['piv', b.V, 3], ['axi', b.X, 3], ['mot', b.M, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
      g.computeBoundingSphere(); g.boundingSphere.radius += 2;
      const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.receiveShadow = !Q; m.visible = false; G.scene.add(m); m.name = 'alive:' + b.k;
      list.push({ k: b.k, m: m, x: g.boundingSphere.center.x, y: g.boundingSphere.center.y, z: g.boundingSphere.center.z, r: g.boundingSphere.radius, n: n / 3 });
    });
    parts.clear();
  }

  /* ═════ 연기·김·등불·물방울 ═════ 카메라를 보는 네모 하나를 인스턴스로. 멀거나 필요 없으면 인스턴스가 0이라 그리지 않는다 */
  const NS = Q ? 70 : 170; let spr = null, sA = null, sB = null, sn = 0, px = 1e9, pz = 1e9, wait = 0;
  function sprites() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    sA = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4); sB = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4); sA.setUsage(THREE.DynamicDrawUsage); sB.setUsage(THREE.DynamicDrawUsage); g.setAttribute('ia', sA); g.setAttribute('ib', sB); g.instanceCount = 0;
    const U = { alW: uW, alV: uV, pl: G.fxU.pl, fxD: G.fxU.fxD, fogNear: G.fxU.fogNear, fogFar: G.fxU.fogFar, fxA: G.fxU.fxA, fxB: G.fxU.fxB, fxC: G.fxU.fxC };
    spr = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U,
      /* ia 자리와 갈래(0 연기 1 김 2 등 3 물방울 4 물고리 5 불꽃), ib 어긋남·크기·높이·느림 */
      vertexShader: ['attribute vec4 ia, ib; uniform vec4 alW, alV; uniform vec3 pl; varying vec2 vU; varying vec4 vC, vF; varying float vK, vR;', G.fogGLSL,
        'void main() { float K = ia.w, t = alW.x, w = alW.y, k = 0.0, a = 1.0, s = ib.y; vec3 p = ia.xyz, c = vec3(1.0); vec2 q = position.xy; vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);',
        ' vK = K; vR = ib.x * 6.28; vec3 D = vec3(alW.z, 0.0, alW.w);',
        ' if (K < 1.5) { float st = step(0.5, K), T = mix(8.0, 4.6, st); k = fract(t / T + ib.x); float e = k * T; p += vec3(0.0, mix(1.05, 1.25, st) * e * (1.0 - 0.35 * k) * (0.7 + 0.3 * s) / (1.0 + w * 0.5), 0.0) + D * e * (0.18 + 0.85 * w) * (0.35 + 0.65 * k) + vec3(sin(e * 0.9 + vR), 0.0, cos(e * 0.7 + vR)) * 0.22 * k * s;',
        '  a = smoothstep(0.0, 0.06, k) * (1.0 - k) * (1.0 - k * 0.6 * st) * mix(0.95, 0.8, st) * (1.0 - 0.2 * alV.z); s *= mix(0.3, 0.5, st) + k * mix(1.9, 1.7, st); c = mix(vec3(0.56, 0.56, 0.58), vec3(0.95, 0.97, 1.0), st) * pl * (0.85 + 0.15 * k);',
        '  float n = length(p - cameraPosition); a *= smoothstep(0.8, 3.0, n); }',
        ' else if (K < 2.5) { float T = ib.w > 1.5 ? 4.2 : ib.w > 0.5 ? 3.0 : 1.7; k = fract(t / T + ib.x); float on = smoothstep(0.0, 0.06, k) * (1.0 - smoothstep(0.26, 0.42, k)), n = length(p - cameraPosition); s = max(s * (0.3 + 0.75 * alV.y), n * 0.0045 * (0.5 + 0.5 * alV.y)); a = on * mix(0.55, 1.0, alV.y); c = ib.w > 1.5 ? vec3(1.0, 0.9, 0.6) : vec3(1.0, 0.36, 0.2); p += normalize(cameraPosition - p) * 0.35; }',
        ' else if (K < 3.5) { float T = 1.9 + ib.x * 2.4, e = fract(t / T + ib.x * 7.0) * T; p.y -= min(4.9 * e * e, ib.z + 1.0); a = step(4.9 * e * e, ib.z) * 0.75; R *= 0.012; Y = vec3(0.0, 0.05 + e * 0.12, 0.0); s = 1.0; c = vec3(0.8, 0.86, 0.9) * pl; }',
        ' else if (K < 4.5) { float T = 1.9 + ib.x * 2.4, e = fract(t / T + ib.x * 7.0) * T - sqrt(ib.z / 4.9); k = clamp(e / 0.55, 0.0, 1.0); a = step(0.0, e) * (1.0 - k) * 0.5; p.y -= ib.z - 0.015; R = vec3(1.0, 0.0, 0.0); Y = vec3(0.0, 0.0, 1.0); s = 0.03 + 0.2 * k; c = vec3(0.8, 0.86, 0.9) * pl; }',
        ' else { k = fract(t * 2.1 + ib.x); p += vec3(0.0, k * 1.5 * s, 0.0) + D * k * k * (0.2 + w); a = (1.0 - k) * 0.7; s *= 0.42 * (1.0 - 0.7 * k) + 0.05; c = mix(vec3(1.0, 0.72, 0.28), vec3(0.9, 0.3, 0.08), k); }',
        ' vU = q; vec3 v = p + (R * q.x + Y * q.y) * s, f = v - cameraPosition; vF.a = fxFogK(f, cameraPosition.y); vF.rgb = fxFogC(f, vF.a); if (K > 1.5 && K < 2.5) vF.a *= 0.55; vC = vec4(c, a);',
        ' gl_Position = a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(v, 1.0); }'].join('\n'),
      fragmentShader: ['varying vec2 vU; varying vec4 vC, vF; varying float vK, vR;',
        'void main() { float r = length(vU), a = vC.a; if (r > 1.0) discard;',
        ' if (vK < 1.5) { vec2 o = vec2(cos(vR), sin(vR)) * 0.34; float m = max(1.0 - length(vU - o) / 0.66, max(1.0 - length(vU + o.yx * vec2(1.0, -0.8)) / 0.58, 0.9 - length(vU + o * 0.7) / 0.6)); a *= smoothstep(0.0, 0.55, m) * (1.0 - r * r); gl_FragColor = vec4(mix(vC.rgb * (0.86 + 0.16 * vU.y), vF.rgb, vF.a) * a, a); }',
        ' else if (vK < 2.5) { float g = (1.0 - r) * (1.0 - r), e = smoothstep(0.24, 0.1, r); a *= 1.0 - vF.a; gl_FragColor = vec4((vC.rgb * g * 0.8 + vec3(1.0, 0.85, 0.75) * e) * a, e * a * 0.7); }',
        ' else if (vK < 3.5) { a *= 1.0 - r; gl_FragColor = vec4(vC.rgb * a, a); }',
        ' else if (vK < 4.5) { a *= smoothstep(0.55, 0.8, r) * smoothstep(1.0, 0.85, r); gl_FragColor = vec4(vC.rgb * a, a); }',
        ' else { a *= (1.0 - r) * (1.0 - vF.a); gl_FragColor = vec4(vC.rgb * a * 1.6, a * 0.35); } }'].join('\n') }));
    spr.frustumCulled = false; spr.renderOrder = 3; spr.name = 'alive:sprites'; G.scene.add(spr); A.spr = spr;
  }
  function add(x, y, z, k, ph, s, h, sl) { if (sn >= NS) return; const i = sn++ * 4; sA.array[i] = x; sA.array[i + 1] = y; sA.array[i + 2] = z; sA.array[i + 3] = k; sB.array[i] = ph; sB.array[i + 1] = s; sB.array[i + 2] = h || 0; sB.array[i + 3] = sl || 0; }
  const near = []; let lit = true;
  function nearest(L, r, most, fn) {
    near.length = 0; const r2 = r * r;
    for (const o of L) { const dx = o.x - P.hx, dz = o.z - P.hz; o.d = dx * dx + dz * dz; if (o.d < r2) near.push(o); }
    if (near.length > most) { near.sort((a, b) => a.d - b.d); near.length = most; }
    for (const o of near) fn(o);
  }
  const uid = (o) => hr(o.x, o.z);
  function refill() {
    px = P.hx; pz = P.hz; sn = 0;
    nearest(plumes, Q ? 220 : 420, 2, (o) => { const n = Q ? 6 : 10; for (let i = 0; i < n; i++) add(o.x + (hr(i, o.x) - 0.5) * 5, o.y + 2.6, o.z + (hr(i, o.z) - 0.5) * 5, 1, i / n, 5.2, 0, 0); });      // 식힘탑의 큰 김
    nearest(steams, Q ? 75 : 130, Q ? 4 : 9, (o) => { const n = Q ? 4 : o.s > 1 ? 9 : 6; for (let i = 0; i < n; i++) add(o.x + (hr(i, o.x) - 0.5) * 0.7 * o.s, o.y, o.z + (hr(i, o.z) - 0.5) * 0.7 * o.s, 1, i / n + uid(o), 0.8 + 0.5 * o.s, 0, 0); });
    nearest(smokes, Q ? 150 : 330, Q ? 3 : 7, (o) => { const n = Q ? 6 : 11; for (let i = 0; i < n; i++) add(o.x, o.y, o.z, 0, i / n + uid(o), o.s, 0, 0); });
    nearest(flames, Q ? 160 : 420, 2, (o) => { for (let i = 0; i < 4; i++) add(o.x, o.y - 0.5, o.z, 5, i / 4, o.s, 0, 0); });
    nearest(drips, 26, Q ? 3 : 8, (o) => { add(o.x, o.y, o.z, 3, uid(o), 1, o.h, 0); add(o.x, o.y, o.z, 4, uid(o), 1, o.h, 0); });
    if (lit) nearest(lamps, Q ? 420 : 1100, Q ? 9 : 22, (o) => add(o.x, o.y, o.z, 2, uid(o), 1.5 * o.s, 0, o.slow));
    spr.geometry.instanceCount = sn; spr.visible = sn > 0; sA.needsUpdate = sB.needsUpdate = true;
  }

  const FAR = Q ? 85 : 170;
  function cull() { for (const c of list) { const d = Math.hypot(c.x - P.hx, c.z - P.hz); c.m.visible = d - Math.min(c.r * 0.7, 45) < FAR; } }
  A.stats = () => { let c = 0, t = 0; for (const p of list) if (p.m.visible) { c++; t += p.n; } return { calls: c + (spr && spr.visible ? 1 : 0), tris: t + sn * 2, sprites: sn, parts: list.length, all: list.reduce((a, p) => a + p.n, 0), smokes: smokes.length, steams: steams.length, lamps: lamps.length, drips: drips.length, count: A.count }; };

  G.on('init', function () {
    A.on = false; if (G.box === boxed) G.box = box0;                      // 장소가 다 섰으니 가로채기를 그만둔다
    furnish(); build(); sprites();
  });
  G.on('match', function () { px = 1e9; });
  G.on('tick', function (dt) {
    if (!spr) return;
    air(Math.min(0.1, dt));
    if ((wait -= dt) > 0) return;
    wait = 0.35; cull(); const l = !Q || A.W.night > 0.2 || A.W.dusk > 0.4; if (l !== lit) { lit = l; px = 1e9; }      // 퀘스트에서는 낮의 깜빡이등을 그리지 않는다
    if (Math.abs(P.hx - px) + Math.abs(P.hz - pz) > 10) refill();
  });
})();
