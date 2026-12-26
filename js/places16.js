/* 잿빛 고리 · places16 — 장소와 장소 사이의 들판(1/4): 작은 자리의 좌표틀과 함께 쓰는 부품(통나무·바퀴·모래주머니·울타리·돌담·바위막이).
   자리의 종류는 places16a·places16b가, 놓을 곳의 목록과 땅 다지기는 places16c가, 전깃줄·길 안내판·밭·물가는 places16d가 맡는다 */
(function () {
  'use strict';
  const G = window.G, T = G.TEX;
  const K = (G.wild = { kinds: {}, sites: [], signs: [] });
  const C = (K.C = { wood: 0x7d6a52, plank: 0x8a6a45, dark: 0x5a4632, stone: 0x8b867c, conc: 0x8d8f86, steel: 0x7a8286, iron: 0x3a4046, rust: 0x7a4a34, sand: 0x968763, hay: 0xb09a58, tarp: 0x4d6a78, white: 0xd6d3c6, blue: 0x35688f, yellow: 0xc79a2e, black: 0x23272b });
  K.shade = (c, k) => (Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k);

  /* 80 m 안에서만 보이면 되는 잔것(바퀴, 주머니 주름, 못 자국, 마구리): 실내 살림과 같은 갈래에 담는다 */
  K.fine = (fn) => { const p = G.indoor(true); fn(); G.indoor(p); };
  /* 모난 바위 하나: 여덟 모서리를 저마다 들쭉날쭉하게 민 세 테와 기운 꼭대기. r 반지름, h 땅 위 높이. soft면 몸을 막지 않는다 */
  K.rock = function (x, z, r, h, c, rnd, soft, lift) {
    const n = soft ? 6 : 8, a0 = rnd() * 6.28, sx = 0.82 + rnd() * 0.36, sz = 1.64 - sx, g = Math.min(G.heightAt(x, z), G.heightAt(x - r, z), G.heightAt(x + r, z), G.heightAt(x, z - r), G.heightAt(x, z + r)) + (lift || 0), top = G.heightAt(x, z) + h + (lift || 0), H = top - g, lx = (rnd() - 0.5) * r * 0.5, lz = (rnd() - 0.5) * r * 0.5, R = [[], [], []], p = G.tex(T.rock);
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.2832, k = 0.84 + rnd() * 0.3, e = 0.84 + rnd() * 0.3; [[1.3 * k, -0.2, 0], [(0.92 + rnd() * 0.16) * k, 0.34 + rnd() * 0.24, 0.4], [0.58 * e, 0.78 + rnd() * 0.16, 0.9]].forEach((q, j) => R[j].push([x + Math.cos(a) * r * q[0] * sx + lx * q[2], g + H * q[1], z + Math.sin(a) * r * q[0] * sz + lz * q[2]])); }
    const T0 = [x + lx, top, z + lz];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = 0.8 + 0.24 * ((i * 5) % 8) / 8; if (soft) G.quad(R[0][j], R[0][i], R[2][i], R[2][j], K.shade(c, k)); else { G.quad(R[0][j], R[0][i], R[1][i], R[1][j], K.shade(c, k * 0.96)); G.quad(R[1][j], R[1][i], R[2][i], R[2][j], K.shade(c, k * 1.02)); } if (i % 2 === 0) { const m = (i + 2) % n; G.quad(R[2][m], R[2][j], R[2][i], T0, K.shade(c, 1.06 + (i % 4) * 0.03)); } }
    if (!soft) { G.solid(x - r * 0.8 * sx, x + r * 0.8 * sx, g - 0.2, g + H * 0.62, z - r * 0.8 * sz, z + r * 0.8 * sz); G.solid(x + lx * 0.7 - r * 0.52 * sx, x + lx * 0.7 + r * 0.52 * sx, g + H * 0.6, g + H * 0.94, z + lz * 0.7 - r * 0.52 * sz, z + lz * 0.7 + r * 0.52 * sz); }
    G.tex(p); return top;
  };

  /* 자리 하나의 좌표틀: u 옆(오른쪽 +), v 앞(+). q는 사분의 일 바퀴씩 돈 횟수(앞이 0 남쪽, 1 서쪽, 2 북쪽, 3 동쪽), m이면 좌우를 뒤집는다 */
  const SIDE = { s: 0, w: 1, n: 2, e: 3 }, NAME = ['s', 'w', 'n', 'e'];
  K.frame = function (s) {
    const q = s.q || 0, m = s.m ? -1 : 1, odd = q & 1, x = s.x, z = s.z, F = { s: s, x: x, z: z, q: q, m: m, r: G.mulberry((Math.round(x * 7) * 73856093) ^ (Math.round(z * 7) * 19349663)) };
    const X = (F.X = (u, v) => (q === 0 ? x + m * u : q === 1 ? x - v : q === 2 ? x - m * u : x + v)), Z = (F.Z = (u, v) => (q === 0 ? z + v : q === 1 ? z + m * u : q === 2 ? z - v : z - m * u));
    F.h = (u, v) => G.heightAt(X(u, v), Z(u, v));
    F.side = (a) => { let k = SIDE[a]; if (m < 0 && (k & 1)) k ^= 2; return NAME[(k + q) & 3]; };
    F.flipU = (q < 2 ? 1 : -1) * m; F.flipV = q === 0 || q === 3 ? 1 : -1;
    F.pick = (l) => l[(F.r() * l.length) | 0];
    /* 네 귀퉁이와 가운데에서 가장 낮은 땅 */
    F.low = (u, v, su, sv) => Math.min(F.h(u, v), F.h(u - su / 2, v - sv / 2), F.h(u + su / 2, v - sv / 2), F.h(u - su / 2, v + sv / 2), F.h(u + su / 2, v + sv / 2));
    F.top = (u, v, su, sv) => Math.max(F.h(u, v), F.h(u - su / 2, v - sv / 2), F.h(u + su / 2, v - sv / 2), F.h(u - su / 2, v + sv / 2), F.h(u + su / 2, v + sv / 2));
    /* 상자: y는 밑면 높이, h는 상자 높이 */
    F.box = (u, v, y, su, h, sv, c, solid) => G.box(X(u, v), y + h / 2, Z(u, v), odd ? sv : su, h, odd ? su : sv, c, solid);
    /* 땅에 놓는 상자: 가운데 땅에서 h만큼 솟고, 밑은 가장 낮은 귀퉁이 아래까지 묻는다. 윗면 높이를 돌려준다 */
    F.put = (u, v, su, h, sv, c, solid, lift) => { const t = F.h(u, v) + h + (lift || 0), y = F.low(u, v, su, sv) - 0.08 + (lift || 0); F.box(u, v, y, su, t - y, sv, c, solid); return t; };
    F.solid = (u, v, y0, y1, su, sv) => { const a = X(u, v), b = Z(u, v), w = (odd ? sv : su) / 2, d = (odd ? su : sv) / 2; G.solid(a - w, a + w, y0, y1, b - d, b + d); };
    F.deck = (u, v, su, sv, y) => { const a = X(u, v), b = Z(u, v), w = (odd ? sv : su) / 2, d = (odd ? su : sv) / 2; G.decks.push({ x0: a - w, x1: a + w, z0: b - d, z1: b + d, y: y }); };
    F.foot = (u, v, su, sv) => { const a = X(u, v), b = Z(u, v), w = (odd ? sv : su) / 2, d = (odd ? su : sv) / 2; G.footprints.push({ x0: a - w, x1: a + w, z0: b - d, z1: b + d }); };
    F.cyl = (u, v, y, r0, r1, h, n, c, rot) => G.cyl(X(u, v), y, Z(u, v), r0, r1, h, n, c, rot);
    /* 면 하나: 점은 [u, y, v]. 기준점 o를 등지게 저절로 뒤집는다. o가 없으면 양면 */
    F.quad = (a, b, c, d, col, o) => {
      const P = (p) => [X(p[0], p[2]), p[1], Z(p[0], p[2])], A = P(a), B = P(b), Q = P(c), D = P(d);
      if (!o) { G.quad(A, B, Q, D, col, true); return; }
      const O = P(o), e = [Q[0] - A[0], Q[1] - A[1], Q[2] - A[2]], f = [D[0] - B[0], D[1] - B[1], D[2] - B[2]], nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0];
      if (nx * ((A[0] + Q[0]) / 2 - O[0]) + ny * ((A[1] + Q[1]) / 2 - O[1]) + nz * ((A[2] + Q[2]) / 2 - O[2]) >= 0) G.quad(A, B, Q, D, col); else G.quad(D, Q, B, A, col);
    };
    F.loot = (u, v, y, t) => { const o = { x: X(u, v), z: Z(u, v) }; if (y !== undefined && y !== null) o.y = y; if (t) o.t = t; G.lootSpots.push(o); };
    F.car = (u, v, a) => { G.carSpots.push({ x: X(u, v), z: Z(u, v), a: Math.atan2(X(Math.sin(a), Math.cos(a)) - x, Z(Math.sin(a), Math.cos(a)) - z) }); };
    F.plant = (k, u, v, s1) => G.plant(k, X(u, v), Z(u, v), s1);
    /* 층 있는 건물(G.bld): 문·창·층계 자리를 좌표틀에 맞게 돌린다 */
    F.bld = (o) => {
      const p = Object.assign({}, o, { x: X(o.u || 0, o.v || 0), z: Z(o.u || 0, o.v || 0), w: odd ? o.d : o.w, d: odd ? o.w : o.d });
      p.doors = (o.doors || ['s']).map((d) => { const k = typeof d === 'string' ? { s: d } : d, ns = k.s === 'n' || k.s === 's'; return Object.assign({}, k, { s: F.side(k.s), c: (k.c || 0) * (ns ? F.flipU : F.flipV) }); });
      if (o.win && o.win.sides) p.win = Object.assign({}, o.win, { sides: o.win.sides.split('').map(F.side).join('') });
      if (o.shop) p.shop = F.side(o.shop);
      if (o.stair) { const c = o.stair.split('').map(F.side); p.stair = c[0] === 'n' || c[0] === 's' ? c[0] + c[1] : c[1] + c[0]; }
      return G.bld(p);
    };
    F.sign = (u, v, y, w, h, side, text, st) => { const k = SIDE[F.side(side)], a = [[0, 1], [-1, 0], [0, -1], [1, 0]][k]; K.signs.push({ x: X(u, v), y: y, z: Z(u, v), nx: a[0], nz: a[1], w: w, h: h, text: text, st: st || 'plate' }); };

    /* ── 부품 ── */
    F.rock = (u, v, r, h, c, soft) => K.rock(X(u, v), Z(u, v), r, h, c || F.pick([0x5a5652, 0x4d4a48, 0x635e57]), F.r, soft);
    /* 옆모습을 밀어 만든 몸통(차체): pts = [[앞뒤 a, 높이, 너비의 절반] …] 뒤 밑에서 지붕을 넘어 앞 밑까지. d는 앞이 +쪽이면 1, 아니면 -1. cols는 면마다의 색 */
    F.prism = (u, v, y, along, d, pts, cols, side) => {
      const n = pts.length, M = (q, e) => (along ? [u + q[0] * d, y + q[1], v + e * q[2]] : [u + e * q[2], y + q[1], v + q[0] * d]); let a = 0, h = 0; for (const q of pts) { a += q[0] / n; h += q[1] / n; } const o = M([a, h, 0], 0);
      for (let i = 0; i < n - 1; i++) if (cols[i] !== null) F.quad(M(pts[i], -1), M(pts[i], 1), M(pts[i + 1], 1), M(pts[i + 1], -1), cols[i] === undefined ? side : cols[i], o);
      if (side !== null) for (const e of [-1, 1]) for (let i = 1; i < n - 1; i += 2) F.quad(M(pts[0], e), M(pts[i], e), M(pts[i + 1], e), M(pts[Math.min(i + 2, n - 1)], e), side, o);
    };
    /* 몸통 두 옆에 붙는 판(차창, 띠, 문틈): 네 점 [a, 높이, 너비의 절반] */
    F.pane = (u, v, y, along, d, q, c) => { for (const e of [-1, 1]) { const M = (k) => (along ? [u + k[0] * d, y + k[1], v + e * (k[2] + 0.012)] : [u + e * (k[2] + 0.012), y + k[1], v + k[0] * d]); F.quad(M(q[0]), M(q[1]), M(q[2]), M(q[3]), c, along ? [u, y + q[0][1], v] : [u, y + q[0][1], v]); } };
    /* 주머니 하나(모래주머니, 숯 포대): 가운데가 부르고 귀가 눌린 꼴. y는 밑면 */
    F.sack = (u, v, y, su, h, sv, c, lean, top, mid) => {      // mid: 줄의 가운데 주머니라 양 끝 아래 면이 보이지 않는다(1이면 u쪽, 2면 v쪽으로 이어진 줄)
           // top: 아래쪽 면은 묻혀 있다
      const L = [[0.45, 0], [0.5, 0.45], [0.41, 1]].map((k, j) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((e) => [u + e[0] * su * k[0] + (lean || 0) * j, y + h * k[1] + (j === 1 ? e[0] * 0.012 : 0), v + e[1] * (sv * k[0] - (j === 1 ? 0 : 0.02))])), o = [u, y + h * 0.4, v];
      for (let j = top ? 1 : 0; j < 2; j++) for (let i = 0; i < 4; i++) if (j || !mid || (i % 2 ? mid !== 1 : mid !== 2)) F.quad(L[j][i], L[j][(i + 1) % 4], L[j + 1][(i + 1) % 4], L[j + 1][i], j ? K.shade(c, 1.05) : K.shade(c, 0.86), o); F.quad(L[2][0], L[2][1], L[2][2], L[2][3], K.shade(c, 1.12), o);
    };
    /* 누운 통나무(육각): along이면 u 방향 */
    F.log = (u, v, y, len, r, along, c, end, low) => { const tx = G.tex(T.dirt);        // low: 다른 통나무 위에 얹혀 아래 두 면이 보이지 않는다
      const P = (i, e) => { const a = (i / 6) * 6.2832, s = Math.cos(a) * r, t = y + r + Math.sin(a) * r; return along ? [u + (e * len) / 2, t, v + s] : [u + s, t, v + (e * len) / 2]; }, o = [u, y + r, v];
      for (let i = 0; i < 6; i++) if (i !== 4) F.quad(P(i, -1), P(i, 1), P(i + 1, 1), P(i + 1, -1), low && (i === 3 || i === 5) ? K.shade(c, 0.6) : i % 2 ? c : K.shade(c, 0.88), o);
      const cap = (k, col, w) => { for (const e of [-1, 1]) for (const i of [0, 3]) { const Q = [0, 1, 2, 3].map((j) => { const q = P(i + j, e); return [along ? q[0] + e * w : u + (q[0] - u) * k, y + r + (q[1] - y - r) * k, along ? v + (q[2] - v) * k : q[2] + e * w]; }); F.quad(Q[0], Q[1], Q[2], Q[3], col, o); } };
      G.tex(tx); cap(1, 0x5a4632, 0); K.fine(() => { cap(0.86, end || c, 0.008); cap(0.4, K.shade(end || c, 0.78), 0.014); });
    };
    /* 통나무 더미: 아래 n개에서 위로 갈수록 하나씩 준다. 몸은 층마다 상자 하나로 막는다 */
    F.logs = (u, v, len, r, n, along, c) => {
      const y0 = F.low(u, v, along ? len : n * 2 * r, along ? n * 2 * r : len) - 0.04, p = G.tex(T.wood);
      for (let k = 0, m = n; m > 0 && k < 3; k++, m--) {
        const y = y0 + k * r * 1.74, wd = m * 2 * r;
        for (let i = 0; i < m; i++) { const o = (i - (m - 1) / 2) * 2 * r, d = (F.r() - 0.5) * 0.4; F.log(along ? u + d : u + o, along ? v + o : v + d, y, len * (0.94 + F.r() * 0.1), r, along, F.pick([0x7a6650, 0x867058, 0x6b5a48]), 0xb0946a, k > 0); }
        F.solid(u, v, y - 0.3, y + 2 * r, along ? len : wd - 0.1, along ? wd - 0.1 : len);
      }
      G.tex(p); return y0;
    };
    /* 바퀴: 바깥쪽을 보는 팔각 면과 두께가 있는 검은 상자. 축은 along이면 v 방향(차가 u 방향으로 섰다) */
    F.wheel = (u, v, y, r, along, out) => {
      const P = (i) => { const a = (i / 8) * 6.2832 + 0.3927, s = Math.cos(a) * r, t = y + r + Math.sin(a) * r; return along ? [u + s, t, v + out * 0.13] : [u + out * 0.13, t, v + s]; }, o = along ? [u, y + r, v - out] : [u - out, y + r, v];
      F.quad(P(0), P(1), P(2), P(3), C.black, o); F.quad(P(0), P(3), P(4), P(7), C.black, o); F.quad(P(4), P(5), P(6), P(7), C.black, o);
      F.box(u, v, y + r * 0.32, along ? r * 1.36 : 0.24, r * 1.36, along ? 0.24 : r * 1.36, 0x2b2f33, false);
      F.box(along ? u : u + out * 0.13, along ? v + out * 0.13 : v, y + r * 0.7, along ? r * 0.6 : 0.05, r * 0.6, along ? 0.05 : r * 0.6, 0x8d9296, false);
    };
    /* 드럼통 */
    F.drum = (u, v, c, y) => { const g = y === undefined ? F.h(u, v) - 0.03 : y, p = G.tex(T.steel); F.cyl(u, v, g, 0.29, 0.29, 0.88, 8, c); F.solid(u, v, g, g + 0.88, 0.52, 0.52); G.tex(p); };
    /* 궤짝: 옆에 물자 자리를 둘 때는 loot */
    F.crate = (u, v, s1, loot, y) => {
      const p = G.tex(T.wood), g = y === undefined ? F.low(u, v, s1, s1) - 0.03 : y, t = (y === undefined ? F.h(u, v) : y) + s1, c = F.pick([0xa8834f, 0x94744a, 0x8a7a58]), d = K.shade(c, 0.72); F.box(u, v, g, s1, t - g, s1, c);
      K.fine(() => { const e = s1 / 2 + 0.012, w = s1 * 0.13, b = t - s1 + 0.03; for (const k of [-1, 1]) { for (const q of [[b, b + w], [t - w, t + 0.012]]) { F.quad([-e + u, q[0], v + k * e], [e + u, q[0], v + k * e], [e + u, q[1], v + k * e], [-e + u, q[1], v + k * e], d, [u, q[0], v]); F.quad([u + k * e, q[0], v - e], [u + k * e, q[0], v + e], [u + k * e, q[1], v + e], [u + k * e, q[1], v - e], d, [u, q[0], v]); } F.quad([u - e + w * 0.3, b + w, v + k * e], [u - e + w * 1.5, b + w, v + k * e], [u + e - w * 0.3, t - w, v + k * e], [u + e - w * 1.5, t - w, v + k * e], d, [u, t - s1 / 2, v]); } });
      G.tex(p); if (loot) F.loot(u + s1 / 2 + 0.7, v + 0.2); return t;
    };
    /* 모래주머니 벽: 주머니 줄을 엇갈려 쌓는다. along이면 u 방향 */
    F.bags = (u, v, len, along, rows) => {
      const y0 = F.low(u, v, along ? len : 0.6, along ? 0.6 : len) - 0.05, n = Math.max(1, Math.round(len / 0.8)), st = len / n, p = G.tex(T.cloth || T.plaster), R = rows || 3, hh = 0.33;
      F.box(u, v, y0, along ? len - 0.16 : 0.36, R * hh - 0.05, along ? 0.36 : len - 0.16, 0x6a5f44, false);      // 멀리서도 남는 속심
      K.fine(() => { for (let k = 0; k < R; k++) for (let i = 0; i < n + (k % 2); i++) {      // 홀수 줄은 반 칸 어긋나고 양 끝에 반 토막 주머니가 온다
        const end = i === 0 || i === n - 1 + (k % 2), half = (k % 2) && end, o = half ? (i ? 1 : -1) * (len / 2 - st / 4) : -len / 2 + (i + 0.5 - (k % 2) * 0.5) * st, w = (F.r() - 0.5) * 0.06, a = F.r() * 0.05 + k * 0.03, L = half ? st * 0.56 : st * 1.12; F.sack(along ? u + o : u + w, along ? v + w : v + o, y0 + k * hh - 0.01, along ? L : 0.64 - a, hh * 1.14, along ? 0.64 - a : L, F.pick([0x776b4c, 0x807453, 0x6c6245, 0x676449]), 0, false, end ? 0 : along ? 1 : 2); } });
      F.solid(u, v, y0, y0 + R * hh, along ? len : 0.56, along ? 0.56 : len); G.tex(p);
    };
    /* 콘크리트 방호벽(길이 2.4 m): 넓은 밑과 좁은 위 */
    F.barrier = (u, v, along, c) => { const y = F.low(u, v, along ? 2.4 : 0.6, along ? 0.6 : 2.4) - 0.04, p = G.tex(T.concrete), k = c || C.conc; F.box(u, v, y, along ? 2.4 : 0.62, 0.36, along ? 0.62 : 2.4, k); F.box(u, v, y + 0.36, along ? 2.36 : 0.34, 0.62, along ? 0.34 : 2.36, K.shade(k, 1.08)); G.tex(p); };
    /* 돌담: 땅을 따라 3 m 토막으로(비탈에서는 1.9 m). (u, v)에서 u 또는 v가 커지는 쪽으로 len */
    F.wall = (u, v, len, along, h, c) => {
      const L = Math.abs(F.h(u, v) - (along ? F.h(u + len, v) : F.h(u, v + len))) / len > 0.16 ? 1.9 : 3, n = Math.max(1, Math.round(len / L)), st = len / n, p = G.tex(c ? T.concrete : T.stone);
      for (let i = 0; i < n; i++) { const a = along ? u + (i + 0.5) * st : u, b = along ? v : v + (i + 0.5) * st, k = 0.5 + F.r() * 0.1; const t = F.put(a, b, along ? st : k, (h || 1.1) + (F.r() - 0.5) * 0.2, along ? k : st, c || F.pick([0x8b867c, 0x7f7a72, 0x958f84])); if (!c && F.r() < 0.6) K.fine(() => { const o = (F.r() - 0.5) * (st - 0.7), w = 0.45 + F.r() * 0.5, hh = 0.14 + F.r() * 0.14, q = F.r() * 0.08; F.sack(along ? a + o : a + q - 0.04, along ? b + q - 0.04 : b + o, t - hh * 0.45, along ? w : 0.46, hh * 1.45, along ? 0.46 : w, F.pick([0x7f7a72, 0x9a948a, 0x6d6962]), 0, true); }); }
      G.tex(p);
    };
    /* 나무 울타리: 기둥 사이 3 m, 가로대 둘. 총알은 가로대 사이로 지나가고, 넘을 수 있다 */
    F.fence = (u, v, len, along, c, high) => K.fence(X(u, v), Z(u, v), along ? X(u + len, v) : X(u, v + len), along ? Z(u + len, v) : Z(u, v + len), c, high);
    /* 짚더미: 네모난 묶음 또는 둥근 두루마리 */
    F.bale = (u, v, y, along) => { const p = G.tex(T.grass), g = y === undefined ? F.low(u, v, 1.2, 1.2) - 0.03 : y; F.box(u, v, g, along ? 1.3 : 0.72, 0.62, along ? 0.72 : 1.3, F.pick([0xc4ab62, 0xb79e58, 0xcfb66e])); K.fine(() => { for (const e of [-0.32, 0.32]) for (const k of [-1, 1]) { const w = 0.03, d = 0.372; if (along) F.quad([u + e - w, g, v + k * d], [u + e + w, g, v + k * d], [u + e + w, g + 0.62, v + k * d], [u + e - w, g + 0.62, v + k * d], 0x5a4a30, [u + e, g, v]); else F.quad([u + k * d, g, v + e - w], [u + k * d, g, v + e + w], [u + k * d, g + 0.62, v + e + w], [u + k * d, g + 0.62, v + e - w], 0x5a4a30, [u, g, v + e]); } }); G.tex(p); return g + 0.62; };
    F.roll = (u, v, along) => {
      const r = 0.74, len = 1.25, y = F.low(u, v, 1.2, 1.2) - 0.05, n = 12, p = G.tex(T.grass), o = [u, y + r, v], P = (i, e, k, w) => { const a = ((i + 0.5) / n) * 6.2832, s = Math.cos(a) * r * (k || 1), t = y + r + Math.sin(a) * r * (k || 1), l = (e * len) / 2 + e * (w || 0); return along ? [u + l, t, v + s] : [u + s, t, v + l]; };
      for (let i = 0; i < n; i++) if (i < 7 || i > 9) F.quad(P(i, -1), P(i, 1), P(i + 1, 1), P(i + 1, -1), i % 2 ? 0xc4ab62 : 0xb79e58, o);
      const disc = (k, c, w) => { for (const e of [-1, 1]) { F.quad(P(0, e, k, w), P(2, e, k, w), P(4, e, k, w), P(6, e, k, w), c, o); F.quad(P(6, e, k, w), P(8, e, k, w), P(10, e, k, w), P(0, e, k, w), c, o); if (k === 1) for (let i = 0; i < n; i += 2) F.quad(P(i, e), P(i + 1, e), P(i + 2, e), P(i + 2, e), c, o); } };
      disc(1, 0xb09650, 0); K.fine(() => { disc(0.74, 0x8f7a42, 0.008); disc(0.56, 0xbba25a, 0.014); disc(0.3, 0x84703c, 0.02); });
      F.solid(u, v, y, y + 1.3, along ? len : 1.15, along ? 1.15 : len); G.tex(p);
    };
    /* 기둥 네 개에 얹은 기운 지붕(헛간·차양): 앞(v+)이 높다. 기둥은 몸을 막는다 */
    F.lean = (u, v, w, d, h0, h1, c, posts) => {
      const y = F.h(u, v), a = u - w / 2, b = u + w / 2, n = v - d / 2, f = v + d / 2, ov = 0.35, p = G.tex(T.wood);
      for (const q of [[a, n, h0], [b, n, h0], [a, f, h1], [b, f, h1]]) { if (posts === 'f' && q[1] === n) continue; const g = F.h(q[0], q[1]) - 0.15; F.box(q[0], q[1], g, 0.16, y + q[2] - g, 0.16, C.dark); }
      G.tex(T.roof); const A = [a - ov, y + h0 - 0.06, n - ov], B = [b + ov, y + h0 - 0.06, n - ov], Q = [b + ov, y + h1 + 0.06, f + ov], D = [a - ov, y + h1 + 0.06, f + ov], up = (k) => [k[0], k[1] + 0.1, k[2]], lo = [u, y, v];
      F.quad(up(A), up(B), up(Q), up(D), c, lo); G.tex(T.wood); F.quad(A, B, Q, D, C.wood, [u, y + 9, v]);
      F.quad(D, Q, up(Q), up(D), K.shade(c, 0.8), [u, y + h1, v]); F.quad(A, D, up(D), up(A), K.shade(c, 0.8), [u, y + h1, v]); F.quad(B, Q, up(Q), up(B), K.shade(c, 0.8), [u, y + h1, v]); F.quad(A, B, up(B), up(A), K.shade(c, 0.8), [u, y + h1, v]);
      const m = 3; for (let i = 0; i < m; i++) F.solid(u, v + ((i + 0.5) / m - 0.5) * (d + ov * 2), y + h0 + ((h1 - h0) * i) / m - 0.1, y + h0 + ((h1 - h0) * (i + 0.7)) / m + 0.1, w + ov * 2, (d + ov * 2) / m);      // 지붕 위에 설 수 있다
      G.tex(p);
    };
    /* 네모뿔 지붕: 처마 높이 y, 꼭대기 y+h. 아래에서 올려다본 면도 있다 */
    F.hip = (u, v, w, d, y, h, c, under) => {
      const a = u - w / 2, b = u + w / 2, n = v - d / 2, f = v + d / 2, k = 0.12, t = Math.min(w, d) * k, top = [[u - t, v - t], [u + t, v - t], [u + t, v + t], [u - t, v + t]].map((q) => [q[0], y + h, q[1]]), e = [[a, n], [b, n], [b, f], [a, f]].map((q) => [q[0], y, q[1]]), p = G.tex(T.roof);
      for (let i = 0; i < 4; i++) F.quad(e[i], e[(i + 1) % 4], top[(i + 1) % 4], top[i], i % 2 ? c : K.shade(c, 0.9), [u, y - 2, v]);
      F.quad(top[0], top[1], top[2], top[3], c, [u, y - 2, v]);
      G.tex(T.wood); F.quad(e[0], e[1], e[2], e[3], under || C.wood, [u, y + 9, v]); F.box(u, v, y - 0.1, w + 0.02, 0.14, d + 0.02, K.shade(c, 0.72), false);
      F.solid(u, v, y - 0.1, y + h * 0.4, w, d); F.solid(u, v, y + h * 0.4, y + h * 0.85, w * 0.6, d * 0.6); G.tex(p);
    };
    /* 얇은 벽으로 지은 작은 헛간(기운 지붕): 문은 앞. 바닥이 있고 안에 들어갈 수 있다. 바닥 높이를 돌려준다 */
    F.shed = (u, v, w, d, h, c, roof, tex, dw) => {
      const y = F.top(u, v, w, d) + 0.05, lo = F.low(u, v, w, d) - 0.3, t = 0.14, D = dw || 1.2, p = G.tex(T.concrete), W2 = w / 2, D2 = d / 2;
      F.box(u, v, lo, w + 0.16, y - lo, d + 0.16, 0x77736a); F.deck(u, v, w, d, y);
      const gap = y - F.h(u, v + D2 + 0.6); if (gap > 0.36) { const m = Math.ceil(gap / 0.3) - 1; for (let i = 1; i <= m; i++) { const ty = y - (i * gap) / (m + 1), vv = v + D2 + 0.12 + 0.36 * (i - 0.5) + 0.05; F.box(u, vv, ty - 0.8, D + 0.5, 0.8, 0.38, 0x8a857c); F.deck(u, vv, D + 0.5, 0.38, ty); } }
      G.tex(tex === undefined ? T.wood : tex);
      F.box(u, v - D2 + t / 2, y, w, h, t, c); F.box(u - (W2 - t / 2), v, y, t, h, d - t * 2, c); { const wu = u + W2 - t / 2, L = d - t * 2, ww = 0.9, c1 = v - 0.1, a = v - L / 2, b = v + L / 2, p0 = c1 - ww / 2, p1 = c1 + ww / 2; F.box(wu, (a + p0) / 2, y, t, h, p0 - a, c); F.box(wu, (p1 + b) / 2, y, t, h, b - p1, c); F.box(wu, c1, y, t, 1.12, ww, c); F.box(wu, c1, y + 1.82, t, h - 1.82, ww, c); K.fine(() => { const o = u + W2, k = K.shade(c, 0.55); for (const q of [[1.06, 0.07, ww + 0.24], [1.82, 0.07, ww + 0.16]]) F.box(o + 0.02, c1, y + q[0], 0.09, q[1], q[2], k, false); for (const e of [-1, 1]) F.box(o + 0.01, c1 + e * (ww / 2 + 0.03), y + 1.1, 0.07, 0.74, 0.07, k, false); F.box(o - 0.06, c1, y + 1.1, 0.04, 0.74, 0.04, k, false); }); }
      for (const s1 of [-1, 1]) { F.box(u + s1 * (D / 2 + (W2 - D / 2) / 2), v + D2 - t / 2, y, W2 - D / 2, h, t, c); }
      F.box(u, v + D2 - t / 2, y + 2.05, D, h - 2.05, t, c);
      const e = y + h, o = 0.35, up = 0.1, r1 = 0.45, A = [u - W2 - o, e, v - D2 - o], B = [u + W2 + o, e, v - D2 - o], Q = [u + W2 + o, e + r1, v + D2 + o], E = [u - W2 - o, e + r1, v + D2 + o], T1 = (k) => [k[0], k[1] + up, k[2]];
      G.tex(T.roof); F.quad(T1(A), T1(B), T1(Q), T1(E), roof, [u, y, v]); G.tex(T.wood); F.quad(A, B, Q, E, 0x8a7a62, [u, y + 9, v]);
      F.quad(E, Q, T1(Q), T1(E), K.shade(roof, 0.75), [u, e, v]); F.quad(A, B, T1(B), T1(A), K.shade(roof, 0.75), [u, e, v]); F.quad(A, E, T1(E), T1(A), K.shade(roof, 0.75), [u, e, v]); F.quad(B, Q, T1(Q), T1(B), K.shade(roof, 0.75), [u, e, v]);
      G.tex(tex === undefined ? T.wood : tex);
      const g0 = e + (r1 * o) / (d + 2 * o), g1 = e + (r1 * (d + o)) / (d + 2 * o); F.quad([u - W2 + 0.02, e, v + D2 - 0.02], [u + W2 - 0.02, e, v + D2 - 0.02], [u + W2 - 0.02, g1, v + D2 - 0.02], [u - W2 + 0.02, g1, v + D2 - 0.02], c); for (const s1 of [-1, 1]) F.quad([u + s1 * (W2 - 0.03), e, v - D2], [u + s1 * (W2 - 0.03), e, v + D2], [u + s1 * (W2 - 0.03), g1, v + D2], [u + s1 * (W2 - 0.03), g0, v - D2], c);
      K.fine(() => {
        const k = K.shade(c, 0.62), f = v + D2, wood = tex === undefined || tex === T.wood, bv = [-1, 1]; G.tex(T.wood);
        for (const a of bv) for (const b of bv) F.box(u + a * (W2 - 0.03), v + b * (D2 - 0.03), y, 0.13, h, 0.13, k, false);
        F.box(u, f + 0.02, y + 2.05, D + 0.22, 0.1, 0.07, k, false); for (const a of bv) F.box(u + a * (D / 2 + 0.05), f + 0.02, y, 0.1, 2.06, 0.07, k, false);
        /* 활짝 열어 벽에 붙은 문짝 */
        const m = W2 - D / 2 > D * 0.72 ? 1 : 0.62, dc = wood ? 0x6f5a42 : 0x4f6a78, du = u - D / 2 - 0.1 - (D * m) / 2; F.box(du, f + 0.07, y + 0.06, D * m, 1.94, 0.05, dc, false); for (const q of [0.35, 1.6]) F.box(du, f + 0.105, y + q, D * m - 0.06, 0.11, 0.03, K.shade(dc, 0.7), false); F.box(du - D * m * 0.36, f + 0.13, y + 1.0, 0.04, 0.16, 0.05, 0xb8b2a0, false);
        /* 안: 선반과 깡통, 바닥의 자루 */
        F.box(u - W2 + 0.36, v - D2 + 0.7, y + 1.15, 0.42, 0.05, 1.0, 0x8a7350, false); for (let i = 0; i < 3; i++) F.box(u - W2 + 0.34, v - D2 + 0.4 + i * 0.3, y + 1.2, 0.17, 0.2 + (i % 2) * 0.08, 0.17, [0x35688f, 0xb8862c, 0xcfcabb][i], false); F.sack(u - W2 + 0.45, v - D2 + 0.55, y, 0.6, 0.42, 0.8, 0x756a4c);
      });
      F.solid(u, v, e, e + r1 * 0.6, w + o * 2, d + o * 2); F.solid(u, v + D2 / 2 + o / 2, e + r1 * 0.5, e + r1 + up, w + o * 2, D2 + o);
      F.foot(u, v, w, d); G.tex(p); return y;
    };
    return F;
  };

  /* 울타리 한 줄(축에 나란할 때만 몸을 막는다). 땅을 따라 가로대가 기운다. 길과 물 위에서는 끊긴다 */
  K.fence = function (x0, z0, x1, z1, c, high) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3)), H = high || 1.05, col = c || 0x6f5b45, ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), p = G.tex(T.wood);
    const ok = (x, z) => G.pathD(x, z) > 2.2 && G.riverD(x, z) > 1 && G.heightAt(x, z) > 0.7;
    let was = false;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n, h = G.heightAt(x, z), on = ok(x, z);
      if (on) G.box(x, h + H / 2 - 0.12, z, H > 1.3 ? 0.08 : 0.13, H + 0.3, H > 1.3 ? 0.08 : 0.13, K.shade(col, 0.85), false);
      if (on && was) {
        const px = x0 + ((x1 - x0) * (i - 1)) / n, pz = z0 + ((z1 - z0) * (i - 1)) / n, ph = G.heightAt(px, pz), k = Math.min(h, ph);
        const strand = (y, w) => G.quad([px, ph + H * y, pz], [x, h + H * y, z], [x, h + H * y + w, z], [px, ph + H * y + w, pz], H > 1.3 ? 0x5f666a : col, true);
        if (H > 1.3) { strand(0.97, 0.035); K.fine(() => { for (const y of [0.12, 0.3, 0.47, 0.64, 0.81]) strand(y, 0.025); const a = i % 2 ? [px, ph, pz, x, h, z] : [x, h, z, px, ph, pz]; G.quad([a[0], a[1] + H * 0.12, a[2]], [a[3], a[4] + H * 0.95, a[5]], [a[3], a[4] + H * 0.97 + 0.02, a[5]], [a[0], a[1] + H * 0.12 + 0.03, a[2]], 0x5f666a, true); }); } else for (const y of [0.42, 0.84]) strand(y, 0.13);
        const a = ax ? 0 : 0.05, b = ax ? 0.05 : 0;
        G.solid(Math.min(px, x) - a, Math.max(px, x) + a, k + H * 0.84, Math.max(h, ph) + H * 0.97, Math.min(pz, z) - b, Math.max(pz, z) + b);
      }
      was = on;
    }
    G.tex(p);
  };
})();
