/* 잿빛 고리 · places14 — 갱도 진지(흙을 덮은 콘크리트 진지와 굴길), 북끝 마을, 땅끝 포대, 종소리 언덕.
   앞쪽은 이 네 곳이 함께 쓰는 연장: 흙더미, 모래주머니, 위장망, 굴복도, 관, 팻말, 등불 빛 번짐.
   상자를 하나 쌓을 때마다 G.mapRand가 한 번 돌므로, 기기에 따라 상자 수를 달리하면 안 된다(그 뒤의 섬 전체가 어긋난다) */
(function () {
  'use strict';
  const G = window.G, T = G.TEX;
  const CONC = 0xece4d0, CONC2 = 0xd0c9b6, CDARK = 0x96928a, EARTH = 0x9a7f4e, GRASSY = 0x7d8743, BAG = 0xb8a478, OLIVE = 0x7c8656, IRON = 0x4c5256, STEEL = 0x9aa2a6, RUST = 0x84492b, PLANK = 0x7a5f3e, LIT = 0xfff0c0, ASH = 0x8e8c88;

  /* ───────── 연장 ───────── */
  const ht = (x, z) => G.heightAt(x, z);
  /* y0에서 h만큼 솟은 상자 */
  const bx = (cx, y0, cz, sx, h, sz, c, solid) => G.box(cx, y0 + h / 2, cz, sx, h, sz, c, solid);
  const tx = (t, fn) => { const p = G.tex(t); fn(); G.tex(p); };
  const mix = (a, b, k) => { let o = 0; for (const s of [16, 8, 0]) { const p = (a >> s) & 255, q = (b >> s) & 255; o |= Math.round(p + (q - p) * k) << s; } return o; };
  const dim = (c, k) => { let o = 0; for (const s of [16, 8, 0]) o |= Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))) << s; return o; };
  const loot = (x, z, t, y) => { const s = { x: x, z: z }; if (t) s.t = t; if (y !== undefined) s.y = y; G.lootSpots.push(s); };

  /* 네모 면: 앞면이 (nx, ny, nz) 쪽을 보게 돌려서 깐다 */
  function face(a, b, c, d, color, nx, ny, nz, two) {
    const px = c[0] - a[0], py = c[1] - a[1], pz = c[2] - a[2], qx = d[0] - b[0], qy = d[1] - b[1], qz = d[2] - b[2];
    if ((py * qz - pz * qy) * nx + (pz * qx - px * qz) * ny + (px * qy - py * qx) * nz >= 0) G.quad(a, b, c, d, color, two); else G.quad(d, c, b, a, color, two);
  }
  /* 두 점을 잇는 가는 막대(철골·밧줄·깃대): 서로 엇갈린 면 둘 */
  function basis(a, b) {
    let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    let ux, uy, uz; if (Math.abs(dy) > 0.9) { ux = 1; uy = 0; uz = 0; } else { ux = 0; uy = 1; uz = 0; }
    let vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux; const M = Math.hypot(vx, vy, vz); vx /= M; vy /= M; vz /= M;
    return { v: [vx, vy, vz], w: [vy * dz - vz * dy, vz * dx - vx * dz, vx * dy - vy * dx] };
  }
  function bar(a, b, w, color) {
    const B = basis(a, b), h = w / 2;
    for (const u of [B.v, B.w]) { const p = (q, s) => [q[0] + u[0] * s, q[1] + u[1] * s, q[2] + u[2] * s]; G.quad(p(a, -h), p(b, -h), p(b, h), p(a, h), color, true); }
  }
  /* 두 점을 잇는 관(포신·바퀴·굴뚝·드럼통): r0 → r1, n각. cap이 참이면 양 끝을 막는다 */
  function tube(a, b, r0, r1, n, color, cap) {
    const B = basis(a, b), at = (q, r, i) => { const t = ((i + 0.5) / n) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; return [q[0] + B.v[0] * c + B.w[0] * s, q[1] + B.v[1] * c + B.w[1] * s, q[2] + B.v[2] * c + B.w[2] * s]; };
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    for (let i = 0; i < n; i++) {
      const p = at(a, r0, i), q = at(a, r0, i + 1), s = at(b, r1, i + 1), t = at(b, r1, i), m = [(p[0] + q[0]) / 2 - a[0], (p[1] + q[1]) / 2 - a[1], (p[2] + q[2]) / 2 - a[2]];
      face(p, q, s, t, dim(color, 0.86 + 0.14 * Math.abs(Math.cos((i / n) * 6.283 + 0.7))), m[0], m[1], m[2]);
      if (cap) { face(p, q, a, a, dim(color, 0.8), -d[0], -d[1], -d[2]); face(t, s, b, b, dim(color, 0.8), d[0], d[1], d[2]); }
    }
  }

  /* 철골 탑: 밑너비 w0에서 위너비 w1(반쪽)로 좁아지는 n마디. 마디마다 cols를 번갈아 칠한다 */
  function lattice(x, z, y0, h, w0, w1, n, cols, t) {
    const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < n; k++) {
      const ya = y0 + (h * k) / n, yb = y0 + (h * (k + 1)) / n, a = w0 + ((w1 - w0) * k) / n, b = w0 + ((w1 - w0) * (k + 1)) / n, c = cols[k % cols.length];
      for (let i = 0; i < 4; i++) { const u = Q[i], v = Q[(i + 1) % 4]; bar([x + u[0] * a, ya, z + u[1] * a], [x + u[0] * b, yb, z + u[1] * b], t, c); bar([x + u[0] * a, ya, z + u[1] * a], [x + v[0] * b, yb, z + v[1] * b], t * 0.58, c); bar([x + u[0] * b, yb, z + u[1] * b], [x + v[0] * b, yb, z + v[1] * b], t * 0.5, c); }
    }
  }

  /* 흙더미: 네모 (x0~x1, z0~z1)의 윗면을 높이 y까지 흙으로 덮고, 면마다 o.n·s·w·e m만큼 비스듬히 흘러내린다(0이면 깎아지른 면).
     roof: 흙 밑의 지붕 높이(그 위만 단단하다: 밑에는 방이 있다) / gaps: {s: [[a, b]]} 문과 굴길이 지나가는 곳은 비우고 옆막이 벽을 세운다 / foot: {w: 높이} 땅 대신 닿는 높이 / bare: 옆막이 벽 없는 면
     비탈은 0.42 m 안쪽의 단으로 부딪혀서 어느 쪽에서든 걸어 올라갈 수 있다 */
  function mound(o) {
    const r = G.mulberry(Math.round(Math.abs(o.x0 * 31 + o.z0 * 17)) + 5), R = { n: o.n || 0, s: o.s || 0, w: o.w || 0, e: o.e || 0 }, y1 = o.y, c0 = o.c0 || EARTH, c1 = o.c1 || GRASSY, gaps = o.gaps || {}, foot = o.foot || {}, bare = o.bare || '';
    const tint = (up) => dim(mix(c0, c1, Math.min(1, Math.max(0, up * 0.75 + (r() - 0.35) * 0.6))), 0.93 + r() * 0.12), prev = G.tex(T.grass);
    /* 윗면 */
    const nx = Math.max(1, Math.round((o.x1 - o.x0) / 2.8)), nz = Math.max(1, Math.round((o.z1 - o.z0) / 2.8)), top = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) top.push([o.x0 + ((o.x1 - o.x0) * i) / nx, i && j && i < nx && j < nz ? y1 + r() * 0.16 : y1, o.z0 + ((o.z1 - o.z0) * j) / nz]);
    if (o.top !== false) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; face(top[k], top[k + 1], top[k + nx + 2], top[k + nx + 1], tint(0.95), 0, 1, 0); }
    if (o.roof !== undefined) G.solid(o.x0, o.x1, o.roof, y1, o.z0, o.z1);
    const ROW = [0, 0.34, 0.7, 1];
    for (const s of ['n', 's', 'w', 'e']) {
      if (!R[s]) continue;
      const ns = s === 'n' || s === 's', sg = s === 'n' || s === 'w' ? -1 : 1, run = R[s], f = s === 'n' ? o.z0 : s === 's' ? o.z1 : s === 'w' ? o.x0 : o.x1, a0 = ns ? o.x0 : o.z0, a1 = ns ? o.x1 : o.z1, A = ns ? 'w' : 'n', B = ns ? 'e' : 's';
      const P3 = (u, d, y) => (ns ? [u, y, f + sg * d] : [f + sg * d, y, u]), gy = (u, d) => (foot[s] !== undefined ? foot[s] - 0.06 : ns ? ht(u, f + sg * d) : ht(f + sg * d, u)) - 0.12;
      const cuts = []; let cur = a0;
      for (const g of (gaps[s] || []).slice().sort((p, q) => p[0] - q[0])) { if (g[0] > cur) cuts.push([cur, g[0]]); cur = g[1]; }
      if (cur < a1) cuts.push([cur, a1]);
      for (const q of cuts) {
        const len = q[1] - q[0], m = Math.max(1, Math.round(len / 2.6)), grid = [];
        for (let i = 0; i <= m; i++) { const u = q[0] + (len * i) / m, e = i === 0 || i === m; for (const t of ROW) { const j = t > 0 && t < 1 && !e ? (r() - 0.5) * 0.5 : 0, g = gy(u, run); grid.push(P3(u + (t > 0 && !e ? j * 0.6 : 0), run * t + j * 0.4, y1 + (g - y1) * t + j * 0.35)); } }
        for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k; face(grid[a], grid[a + 1], grid[a + 5], grid[a + 4], tint(1 - ROW[k]), ns ? 0 : sg, 0.8, ns ? sg : 0); }
        /* 부딪히는 단 */
        const parts = Math.max(1, Math.round(len / (Math.abs(gy(q[0], run) - gy(q[1], run)) > 0.5 ? 2.6 : 6)));
        for (let i = 0; i < parts; i++) {
          const p0 = q[0] + (len * i) / parts, p1 = q[0] + (len * (i + 1)) / parts, g = Math.min(gy(p0, run), gy((p0 + p1) / 2, run), gy(p1, run)) + 0.12, n = Math.ceil((y1 - g) / 0.42);
          for (let k = 0; k < n; k++) {
            const d0 = run * (1 - k / n), d1 = run * (1 - (k + 1) / n), t = g + ((y1 - g) * (k + 0.55)) / n;
            const lo = Math.min(f + sg * d0, f + sg * d1), hi = Math.max(f + sg * d0, f + sg * d1);
            if (ns) G.solid(p0, p1, g - 1.2, t, lo, hi); else G.solid(lo, hi, g - 1.2, t, p0, p1);
          }
        }
        /* 옆막이 벽: 문 옆이나 깎아지른 면과 만나는 끝 */
        for (const [u, sd, at] of [[q[0], -1, a0], [q[1], 1, a1]]) {
          const edge = u === at; if (edge && !R[sd < 0 ? A : B] && bare.indexOf(s) >= 0) { const g = gy(u, run) - 0.3; tx(T.concrete, () => face(P3(u, 0, y1), P3(u, run, g), P3(u, 0, g), P3(u, 0, g), CONC2, ns ? sd : 0, 0, ns ? 0 : sd)); }      // 앞벽 뒤로 보이던 세모 빈틈을 막는다
          if (edge && R[sd < 0 ? A : B] || !edge && o.cheek === false || edge && bare.indexOf(s) >= 0) continue;
          const g = gy(u, run), v = u + sd * 0.26, h0 = y1 + 0.22, h1 = g + 0.42, dn = run + 0.12, nn = ns ? [sd, 0, 0] : [0, 0, sd];
          tx(T.concrete, () => {
            face(P3(v, 0, h0), P3(v, dn, h1), P3(v, dn, g - 0.4), P3(v, 0, g - 0.4), CONC2, nn[0], nn[1], nn[2]);
            face(P3(u, 0, h0), P3(u, dn, h1), P3(v, dn, h1), P3(v, 0, h0), CONC, 0, 1, 0);
            face(P3(u, 0, h0), P3(u, dn, h1), P3(u, dn, g - 0.4), P3(u, 0, g - 0.4), CONC2, -nn[0], 0, -nn[2]);
            face(P3(u, dn, h1), P3(v, dn, h1), P3(v, dn, g - 0.4), P3(u, dn, g - 0.4), CONC2, ns ? 0 : sg, 0, ns ? sg : 0);
          });
        }
      }
      /* 모퉁이: 두 비탈이 만나는 둥근 자락(남북 면에서 한 번만) */
      if (ns) for (const [cx, dx, w] of [[o.x0, -1, 'w'], [o.x1, 1, 'e']]) {
        if (!R[w] || (gaps[s] || []).some((g) => cx > g[0] - 0.1 && cx < g[1] + 0.1)) continue;
        const L = ROW.map((t) => { const g = (x, z) => (foot[s] !== undefined ? foot[s] - 0.06 : ht(x, z)) - 0.12, p = [cx, 0, f + sg * run * t], q = [cx + dx * R[w] * t * 0.76, 0, f + sg * run * t * 0.76], v = [cx + dx * R[w] * t, 0, f]; for (const e of [p, q, v]) e[1] = y1 + (g(e === p ? cx : cx + dx * R[w] * (e === q ? 0.76 : 1), e === v ? f : f + sg * run * (e === q ? 0.76 : 1)) - y1) * t; return [p, q, v]; });
        for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) face(L[k][j], L[k][j + 1], L[k + 1][j + 1], L[k + 1][j], tint(1 - ROW[k]), dx, 1, sg);
        const lw = (a, b) => (foot[s] !== undefined ? 1e9 : ht(cx + dx * R[w] * a, f + sg * run * b)), g = Math.min(L[3][0][1] + 0.12, L[3][1][1] + 0.12, L[3][2][1] + 0.12, lw(0.84, 0.84), lw(0.84, 0), lw(0, 0.84)), m = Math.ceil((y1 - g) / 0.4);      // 부딪히는 단: 모퉁이에서 겹겹이 작아지는 상자
        if (foot[s] === undefined && y1 - g > 4.2) {             // 땅이 꺼진 깊은 모퉁이: 폭 0.3 m의 단을 땅에 닿을 때까지 겹친다
          for (let k = 0; k < 26; k++) {
            const t = y1 - 0.42 * (k + 0.45), ex = 0.3 * (k + 1), in_ = Math.max(ex * 0.5, ex - 0.6), at = (a, b) => ht(cx + dx * a, f + sg * b);
            if (t < Math.min(at(ex, 0), at(0, ex), at(ex, in_), at(in_, ex)) - 0.6) break;
            for (const q of [[ex, in_], [in_, ex]]) { const x = cx + dx * q[0], z = f + sg * q[1]; G.solid(Math.min(cx, x), Math.max(cx, x), t - 1.6, t, Math.min(f, z), Math.max(f, z)); }
          }
          continue;
        }
        for (let k = 0; k < m; k++) { const e = 0.84 * (1 - k / m), x = cx + dx * R[w] * e, z = f + sg * run * e; G.solid(Math.min(cx, x), Math.max(cx, x), g - 1.2, g + ((y1 - g) * (k + 0.55)) / m, Math.min(f, z), Math.max(f, z)); }
      }
    }
    G.tex(prev);
  }

  /* 굴복도: 안쪽 너비가 (x0~x1, z0~z1)인 콘크리트 통로. ends: 뚫린 두 끝의 방향 'ns' 또는 'we', 바닥 y, 안 높이 h. open: 옆벽에서 뚫는 곳 [[a, b]] */
  function hall(x0, x1, z0, z1, ends, y, h, o) {
    o = o || {};
    const ns = ends === 'ns', w = o.wall || 0.3, c = o.color || CONC2;
    tx(T.concrete, () => {
      bx((x0 + x1) / 2, y - 0.3, (z0 + z1) / 2, x1 - x0, 0.36, z1 - z0, CDARK, false);
      for (const s of [-1, 1]) {
        const f = ns ? (s < 0 ? x0 - w / 2 : x1 + w / 2) : s < 0 ? z0 - w / 2 : z1 + w / 2, a = ns ? z0 : x0, b = ns ? z1 : x1; let cur = a;
        const put = (p, q, lo, hi) => { if (q - p > 0.02) { if (lo < 0 && o.dado !== false) { const u = f - (s * w) / 2 - s * 0.012, D = (y0, y1, c2) => { if (ns) face([u, y + y0, p], [u, y + y0, q], [u, y + y1, q], [u, y + y1, p], c2, -s, 0, 0); else face([p, y + y0, u], [q, y + y0, u], [q, y + y1, u], [p, y + y1, u], c2, 0, 0, -s); }; tx(T.plaster, () => { D(0.06, 1.05, o.dado || 0x7f9486); D(1.05, 1.11, 0x3a4038); }); } if (ns) bx(f, y + lo, (p + q) / 2, w, hi - lo, q - p, c); else bx((p + q) / 2, y + lo, f, q - p, hi - lo, w, c); } };
        for (const g of (s < 0 ? o.openA : o.openB) || []) { put(cur, g[0], -0.3, h); put(g[0], g[1], g[2] || 2.2, h); cur = g[1]; }
        put(cur, b, -0.3, h);
      }
      G.ceil((x0 + x1) / 2, y + h, (z0 + z1) / 2, x1 - x0 + 0.1, z1 - z0 + 0.1, 0x8a887f);
      bx((x0 + x1) / 2, y + h, (z0 + z1) / 2, x1 - x0 + (ns ? w * 2 : 0), o.slab || 0.22, z1 - z0 + (ns ? 0 : w * 2), c);
    });
    G.decks.push({ x0: x0, x1: x1, z0: z0, z1: z1, y: y + 0.06 });
  }

  /* 모래주머니 벽: 한가운데 (x, z), 길이 len. 엇갈려 쌓은 자루 */
  function bags(x, z, len, alongX, rows, y) {
    rows = rows || 4; const g = y === undefined ? Math.min(ht(x, z), ht(x + (alongX ? len / 2 : 0), z + (alongX ? 0 : len / 2)), ht(x - (alongX ? len / 2 : 0), z - (alongX ? 0 : len / 2))) : y, L = 0.86, n = Math.max(1, Math.round(len / L)), st = len / n, r = G.mulberry(Math.round(x * 7 + z * 13) >>> 0);
    tx(T.dirt, () => {
      for (let k = 0; k < rows; k++) for (let i = 0; i < n - (k % 2); i++) {
        const u = -len / 2 + (i + 0.5 + (k % 2) * 0.5) * st, j = (r() - 0.5) * 0.07, c = dim(BAG, 0.86 + r() * 0.24);
        G.box(alongX ? x + u : x + j, g + 0.12 + k * 0.235, alongX ? z + j : z + u, alongX ? st - 0.05 : 0.46, 0.235, alongX ? 0.46 : st - 0.05, c, false);
      }
    });
    G.solid(alongX ? x - len / 2 : x - 0.24, alongX ? x + len / 2 : x + 0.24, g - 0.2, g + rows * 0.235, alongX ? z - 0.24 : z - len / 2, alongX ? z + 0.24 : z + len / 2);
  }
  /* 위장망: 기둥 위에 늘어진 그물. 군데군데 뚫려 빛이 든다 */
  function net(x0, x1, z0, z1, h, cols) {
    const nx = Math.max(2, Math.round((x1 - x0) / 1.45)), nz = Math.max(2, Math.round((z1 - z0) / 1.45)), r = G.mulberry(Math.round(Math.abs(x0 * 3 + z0 * 5))), C = cols || [0x6a7340, 0x757045, 0x5b653a, 0x827750], y0 = Math.max(ht(x0, z0), ht(x1, z1), ht(x0, z1), ht(x1, z0)), p = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / nz, e = !i || !j || i === nx || j === nz; p.push([x0 + (x1 - x0) * u + (e ? 0 : (r() - 0.5) * 0.9), y0 + h - 0.55 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) - (e && (i % nx || j % nz) ? 0.18 + r() * 0.2 : e ? 0 : r() * 0.25), z0 + (z1 - z0) * v + (e ? 0 : (r() - 0.5) * 0.9)]); }
    tx(T.grass, () => {
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (r() < 0.2) continue; const k = j * (nx + 1) + i; G.quad(p[k], p[k + 1], p[k + nx + 2], p[k + nx + 1], C[(r() * C.length) | 0], true); }
      for (let i = 0; i < nx; i++) if (r() < 0.7) { const a = p[i], b = p[i + 1], d = 0.5 + r() * 0.8; G.quad(a, b, [b[0], b[1] - d * r(), b[2]], [a[0], a[1] - d, a[2]], C[(r() * C.length) | 0], true); }
    });
    for (const q of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { const g = ht(q[0], q[1]); bar([q[0], g - 0.2, q[1]], [q[0], y0 + h + 0.1, q[1]], 0.12, PLANK); G.solid(q[0] - 0.06, q[0] + 0.06, g, y0 + h, q[1] - 0.06, q[1] + 0.06); }
  }
  const drum = (x, z, c, y) => { const g = y === undefined ? ht(x, z) : y; tx(T.steel, () => { G.cyl(x, g, z, 0.3, 0.3, 0.88, 9, c); G.cyl(x, g + 0.28, z, 0.315, 0.315, 0.05, 9, dim(c, 0.7)); G.cyl(x, g + 0.58, z, 0.315, 0.315, 0.05, 9, dim(c, 0.7)); }); G.solid(x - 0.27, x + 0.27, g, g + 0.88, z - 0.27, z + 0.27); };
  /* 길가의 콘크리트 방호벽(밑이 넓다) */
  const jersey = (x, z, alongX, len) => { const g = ht(x, z), L = len || 2.6; tx(T.concrete, () => { bx(x, g - 0.1, z, alongX ? L : 0.62, 0.38, alongX ? 0.62 : L, CONC2, false); bx(x, g + 0.28, z, alongX ? L : 0.34, 0.66, alongX ? 0.34 : L, CONC, false); }); tx(T.plaster, () => { for (const k of [-0.3, 0.1]) bx(x + (alongX ? k * L : 0), g + 0.5, z + (alongX ? 0 : k * L), alongX ? 0.4 : 0.36, 0.24, alongX ? 0.36 : 0.4, 0xd8b23a, false); }); G.solid(x - (alongX ? L / 2 : 0.24), x + (alongX ? L / 2 : 0.24), g, g + 0.94, z - (alongX ? 0.24 : L / 2), z + (alongX ? 0.24 : L / 2)); };
  /* 용치: 차를 막는 콘크리트 뿔 */
  const tooth = (x, z, k) => { const g = ht(x, z), s = k || 1; tx(T.concrete, () => { G.cyl(x, g - 0.2, z, 0.78 * s, 0.34 * s, 1.15 * s, 4, CONC2, Math.PI / 4); }); G.solid(x - 0.42 * s, x + 0.42 * s, g - 0.2, g + 0.95 * s, z - 0.42 * s, z + 0.42 * s); };
  /* 돌담: 2.7 m 토막마다 땅 높이와 높낮이가 조금씩 다르다. (x, z)에서 len만큼 */
  function dry(x, z, len, alongX, h, c, w) {
    const n = Math.max(1, Math.round(len / 2.7)), st = len / n, r = G.mulberry(Math.round(Math.abs(x * 11 + z * 5)));
    tx(T.stone, () => { for (let i = 0; i < n; i++) { const a = alongX ? x + (i + 0.5) * st : x, b = alongX ? z : z + (i + 0.5) * st, g = Math.min(ht(a - (alongX ? st / 2 : 0), b - (alongX ? 0 : st / 2)), ht(a + (alongX ? st / 2 : 0), b + (alongX ? 0 : st / 2))), y = ht(a, b) + h + (r() - 0.5) * 0.16; G.box(a, (g - 0.25 + y) / 2, b, alongX ? st : w || 0.5, y - g + 0.25, alongX ? w || 0.5 : st, dim(c || 0x96918a, 0.92 + r() * 0.16)); } });
  }
  const ashPile = (x, z, r, h) => tx(T.dirt, () => G.cyl(x, ht(x, z) - 0.05, z, r, r * 0.25, h + 0.05, 7, ASH, x));
  /* 콘크리트 마당: 바닥 그림(1 m가 한 점)으로는 가장자리가 번져서 얇은 판으로 깐다. 4 m 안팎마다 줄눈 */
  const slab = (x0, z0, x1, z1, y, c, deep) => tx(T.concrete, () => {
    G.box((x0 + x1) / 2, y - (deep || 0.4) / 2, (z0 + z1) / 2, x1 - x0, deep || 0.4, z1 - z0, c || 0xa8a294, !!deep);
    if (deep) G.decks.push({ x0: x0, x1: x1, z0: z0, z1: z1, y: y });      // 비탈 위로 내민 마당은 봇도 디디게 판으로 알린다
    const nx = Math.round((x1 - x0) / 4), nz = Math.round((z1 - z0) / 4), e = y + 0.012, w = 0.035, J = 0x6e695e;
    for (let i = 1; i < nx; i++) { const x = x0 + ((x1 - x0) * i) / nx; face([x - w, e, z0], [x + w, e, z0], [x + w, e, z1], [x - w, e, z1], J, 0, 1, 0); }
    for (let i = 1; i < nz; i++) { const z = z0 + ((z1 - z0) * i) / nz; face([x0, e, z - w], [x1, e, z - w], [x1, e, z + w], [x0, e, z + w], J, 0, 1, 0); }
  });
  const boxAt = (x, y, z, s, c) => { tx(T.wood, () => { bx(x, y, z, s, s * 0.8, s * 0.8, c || 0x6b6a42); bx(x, y + s * 0.3, z, s + 0.03, 0.07, s * 0.8 + 0.03, 0x4a4a30, false); }); };

  /* ───────── 팻말과 등불 ───────── */
  const SG = [], GL = [];                                    // 팻말 / 빛 번짐
  /* 팻말·벽 글씨: 벽면 위의 자리 (x, y, z)에 side 쪽을 보고 붙는다. o: {bg, fg, sub 둘째 줄, frame, board 판때기 색} bg가 없으면 벽에 그대로 쓴 글씨.
     draw(g, W, H, r) 글씨 대신(또는 밑에) 그리는 그림 / side 'up'은 바닥이나 탁자에 눕힌 그림(위쪽이 북쪽) / strips [[y0, y1, z], …] 그림을 층계 챌판마다 한 줄씩 나눠 붙인다 / clean 때를 묻히지 않는다 */
  function sign(text, x, y, z, side, w, h, o) {
    o = o || {}; const ns = side === 'n' || side === 's', sg = side === 'n' || side === 'w' ? -1 : 1;
    if (o.board !== undefined) tx(T.wood, () => G.box(x + (ns ? 0 : sg * 0.03), y, z + (ns ? sg * 0.03 : 0), ns ? w + 0.1 : 0.06, h + 0.1, ns ? 0.06 : w + 0.1, o.board, false));
    const e = o.board !== undefined ? 0.075 : 0.022;
    SG.push({ t: text, x: x + (ns ? 0 : sg * e), y: y, z: z + (ns ? sg * e : 0), side: side, w: w, h: h, o: o });
  }
  /* 섬 지도: 해안선·길·이름난 곳을 실제 땅에서 옮겨 그린다. (mx, mz) 한가운데, span 가로 폭(m), here = 표시할 곳 */
  const chart = (mx, mz, span, here, o) => function (g, W, H) {
    o = o || {}; const k = W / span, X = (x) => W / 2 + (x - mx) * k, Z = (z) => H / 2 + (z - mz) * k, C = o.c || ['#b9c4bc', '#d8c998', '#7d6a48', '#3a3222'];
    g.fillStyle = C[0]; g.fillRect(0, 0, W, H);
    const ring = (e) => { g.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * 6.2832, r = G.coastR(a) * e; g.lineTo(X(Math.cos(a) * r), Z(Math.sin(a) * r)); } g.closePath(); };
    ring(1); g.fillStyle = C[1]; g.fill(); g.lineWidth = Math.max(1, W * 0.006); g.strokeStyle = C[2]; g.stroke();
    g.lineWidth = 1; g.globalAlpha = 0.45; for (const e of [1.07, 1.15]) { ring(e); g.stroke(); }
    const V = G.VOLCANO; if (V) { for (const r of [90, 150, 215]) { g.beginPath(); g.arc(X(V.x || 0), Z(V.z || 0), r * k, 0, 6.2832); g.stroke(); } } g.globalAlpha = 1;
    for (const p of G.PATHS) { g.lineWidth = p.w > 2 ? Math.max(1.4, W * 0.007) : 1; g.strokeStyle = C[2]; g.beginPath(); for (const q of p) g.lineTo(X(q[0]), Z(q[1])); g.stroke(); }
    g.fillStyle = C[3]; for (const q of G.POI) { const s = Math.max(1.5, W * 0.009); g.fillRect(X(q.x) - s, Z(q.z) - s, s * 2, s * 2); }
    g.globalAlpha = 0.3; g.strokeStyle = C[3]; g.lineWidth = 1; for (let v = -1200; v <= 1200; v += 200) { g.beginPath(); g.moveTo(X(v), 0); g.lineTo(X(v), H); g.moveTo(0, Z(v)); g.lineTo(W, Z(v)); g.stroke(); } g.globalAlpha = 1;
    if (here) { const x = X(here.x), y = Z(here.z), r = Math.max(6, W * 0.035); g.strokeStyle = '#1f4f86'; g.lineWidth = Math.max(2, W * 0.011); g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.moveTo(x - r * 1.6, y); g.lineTo(x + r * 1.6, y); g.moveTo(x, y - r * 1.6); g.lineTo(x, y + r * 1.6); g.stroke(); }
  };
  /* 벽화 셋: 등에 마을을 지고 가는 고래 / 물질하는 해녀 / 층계 챌판의 바다와 별과 종. 오래돼 군데군데 벗겨졌다 */
  const peel = (g, W, H, r, n) => { g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < n; k++) { const x = r() * W, y = r() * H, a = 2 + r() * r() * W * 0.035; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i * 1.05) * a * (0.5 + r()), y + Math.sin(i * 1.05) * a * (0.5 + r())); g.fill(); } g.globalCompositeOperation = 'source-over'; };
  const waves = (g, W, y, a, n, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, y + a * 40); for (let i = 0; i <= n * 8; i++) g.lineTo((W * i) / (n * 8), y + Math.sin((i / 8) * 6.2832) * a); g.lineTo(W, y + a * 40); g.fill(); };
  const muralWhale = (g, W, H, r) => {
    g.fillStyle = '#e9dfc2'; g.fillRect(0, 0, W, H); g.fillStyle = '#e2b04a'; g.beginPath(); g.arc(W * 0.78, H * 0.24, H * 0.13, 0, 7); g.fill();
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); waves(g, W, H * 0.62, H * 0.02, 5, '#8fb6c2');
    g.fillStyle = '#2c5670'; g.beginPath(); g.moveTo(W * 0.1, H * 0.62); g.bezierCurveTo(W * 0.12, H * 0.36, W * 0.55, H * 0.36, W * 0.74, H * 0.56); g.quadraticCurveTo(W * 0.82, H * 0.6, W * 0.86, H * 0.45); g.quadraticCurveTo(W * 0.8, H * 0.42, W * 0.77, H * 0.36); g.quadraticCurveTo(W * 0.86, H * 0.36, W * 0.885, H * 0.41); g.quadraticCurveTo(W * 0.92, H * 0.35, W * 0.985, H * 0.37); g.quadraticCurveTo(W * 0.96, H * 0.45, W * 0.9, H * 0.46); g.bezierCurveTo(W * 0.88, H * 0.8, W * 0.4, H * 0.9, W * 0.2, H * 0.8); g.quadraticCurveTo(W * 0.09, H * 0.74, W * 0.1, H * 0.62); g.fill();
    g.fillStyle = '#cfd8d0'; g.beginPath(); g.moveTo(W * 0.105, H * 0.67); g.bezierCurveTo(W * 0.3, H * 0.74, W * 0.5, H * 0.76, W * 0.62, H * 0.77); g.bezierCurveTo(W * 0.4, H * 0.86, W * 0.12, H * 0.84, W * 0.105, H * 0.67); g.fill();
    g.fillStyle = '#efe7d0'; g.beginPath(); g.arc(W * 0.2, H * 0.62, H * 0.018, 0, 7); g.fill();
    const C = ['#e9e2cf', '#d98a3a', '#e2b04a', '#8fb6c2', '#e9e2cf']; for (let i = 0; i < 5; i++) { const x = W * (0.24 + i * 0.082), w = W * 0.06, h = H * (0.09 + (i % 3) * 0.035), y = H * (0.465 + Math.abs(i - 1.6) * 0.012); g.fillStyle = C[i]; g.fillRect(x, y - h, w, h + H * 0.02); g.fillStyle = i % 2 ? '#2c4a5c' : '#8a4a32'; g.beginPath(); g.moveTo(x - w * 0.12, y - h); g.lineTo(x + w / 2, y - h - H * 0.055); g.lineTo(x + w * 1.12, y - h); g.fill(); g.fillStyle = '#3a3a38'; g.fillRect(x + w * 0.36, y - h * 0.45, w * 0.28, h * 0.45); }
    waves(g, W, H * 0.84, H * 0.022, 4, '#5f93a8'); waves(g, W, H * 0.92, H * 0.02, 6, '#2f6680'); g.strokeStyle = '#2c4a5c'; g.lineWidth = H * 0.012; for (const q of [[0.12, 0.16, 1], [0.24, 0.1, 0.8], [0.52, 0.17, 0.9]]) { g.beginPath(); g.arc(W * q[0], H * q[1], H * 0.035 * q[2], 3.4, 6.1); g.stroke(); g.beginPath(); g.arc(W * q[0] + H * 0.066 * q[2], H * q[1], H * 0.035 * q[2], 3.4, 6.1); g.stroke(); }
    g.restore(); peel(g, W, H, r, 46);
  };
  const muralDiver = (g, W, H, r) => {
    g.fillStyle = '#2f6680'; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(210,228,220,' + (0.2 - i * 0.03) + ')'; g.beginPath(); g.moveTo(W * (0.1 + i * 0.15), 0); g.lineTo(W * (0.2 + i * 0.15), 0); g.lineTo(W * (0.02 + i * 0.17), H); g.lineTo(W * (-0.12 + i * 0.17), H); g.fill(); }
    waves(g, W, H * 0.9, H * 0.02, 3, '#6a5a44'); g.save(); g.translate(W * 0.46, H * 0.44); g.rotate(0.5);
    g.fillStyle = '#20262c'; g.beginPath(); g.ellipse(0, 0, W * 0.2, H * 0.075, 0, 0, 7); g.fill(); g.lineCap = 'round'; g.strokeStyle = '#20262c'; g.lineWidth = H * 0.055; g.beginPath(); g.moveTo(-W * 0.16, 0); g.lineTo(-W * 0.36, -H * 0.05); g.moveTo(-W * 0.16, H * 0.02); g.lineTo(-W * 0.35, H * 0.08); g.stroke(); g.fillStyle = '#d98a3a'; for (const d of [-0.07, 0.09]) { g.beginPath(); g.ellipse(-W * 0.42, H * d, W * 0.075, H * 0.03, 0.2, 0, 7); g.fill(); }
    g.fillStyle = '#20262c'; g.beginPath(); g.arc(W * 0.24, -H * 0.02, H * 0.07, 0, 7); g.fill(); g.fillStyle = '#e8c9a4'; g.beginPath(); g.arc(W * 0.262, -H * 0.005, H * 0.047, 0, 7); g.fill(); g.fillStyle = '#8fb6c2'; g.beginPath(); g.ellipse(W * 0.275, -H * 0.012, H * 0.034, H * 0.024, 0.3, 0, 7); g.fill(); g.strokeStyle = '#20262c'; g.lineWidth = H * 0.04; g.beginPath(); g.moveTo(W * 0.1, H * 0.03); g.lineTo(W * 0.3, H * 0.17); g.lineTo(W * 0.4, H * 0.13); g.stroke(); g.restore();
    g.fillStyle = '#e2b04a'; g.beginPath(); g.arc(W * 0.72, H * 0.1, H * 0.075, 0, 7); g.fill(); g.strokeStyle = '#e9dfc2'; g.lineWidth = 2; g.beginPath(); g.moveTo(W * 0.7, H * 0.17); g.quadraticCurveTo(W * 0.62, H * 0.3, W * 0.5, H * 0.4); g.stroke();
    for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(W * (0.72 + r() * 0.08), H * (0.52 - k * 0.04), 2 + r() * 5, 0, 7); g.stroke(); }
    for (const q of [[0.14, 0.86, '#d98a3a'], [0.34, 0.9, '#e9dfc2'], [0.8, 0.86, '#e2b04a'], [0.62, 0.92, '#d98a3a']]) { g.fillStyle = q[2]; g.beginPath(); g.arc(W * q[0], H * q[1], H * 0.035, 3.14, 6.3); g.fill(); } g.strokeStyle = '#7f9a5a'; g.lineWidth = W * 0.012; for (const u of [0.06, 0.22, 0.9, 0.95]) { g.beginPath(); g.moveTo(W * u, H * 0.95); g.bezierCurveTo(W * (u + 0.05), H * 0.8, W * (u - 0.05), H * 0.75, W * (u + 0.02), H * 0.62); g.stroke(); }
    peel(g, W, H, r, 46);
  };
  /* f: 아래에서 몇 번째 토막인가(0 바다, 1 배, 2 별밤, 3 종) */
  const stairArt = (f) => (g, W, H, r) => {
    g.fillStyle = ['#2f6680', '#6fa3b4', '#24384e', '#e6d3a0'][f]; g.fillRect(0, 0, W, H);
    if (f === 0) { waves(g, W, H * 0.2, H * 0.03, 4, '#4f8ba2'); waves(g, W, H * 0.45, H * 0.03, 3, '#2a5a76'); waves(g, W, H * 0.7, H * 0.03, 5, '#1f4560'); g.fillStyle = '#e9dfc2'; for (const q of [[0.25, 0.36, 1], [0.68, 0.6, -1], [0.46, 0.84, 1]]) { const x = W * q[0], y = H * q[1], a = H * 0.09, d = q[2]; g.beginPath(); g.ellipse(x, y, a * 1.7, a * 0.7, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - d * a * 1.4, y); g.lineTo(x - d * a * 2.6, y - a * 0.8); g.lineTo(x - d * a * 2.6, y + a * 0.8); g.fill(); } }
    if (f === 1) { waves(g, W, H * 0.72, H * 0.03, 4, '#2f6680'); g.fillStyle = '#e9e2cf'; g.beginPath(); g.moveTo(W * 0.5, H * 0.08); g.lineTo(W * 0.5, H * 0.58); g.lineTo(W * 0.74, H * 0.58); g.fill(); g.fillStyle = '#d98a3a'; g.beginPath(); g.moveTo(W * 0.48, H * 0.16); g.lineTo(W * 0.48, H * 0.58); g.lineTo(W * 0.32, H * 0.58); g.fill(); g.fillStyle = '#5a3a26'; g.beginPath(); g.moveTo(W * 0.26, H * 0.62); g.lineTo(W * 0.78, H * 0.62); g.lineTo(W * 0.68, H * 0.8); g.lineTo(W * 0.35, H * 0.8); g.fill(); }
    if (f === 2) { g.fillStyle = '#f0e2b0'; for (let k = 0; k < 22; k++) { const x = r() * W, y = r() * H * 0.9, a = 3 + r() * 8; g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(x + Math.cos(i * 0.785) * a * (i % 2 ? 0.35 : 1), y + Math.sin(i * 0.785) * a * (i % 2 ? 0.35 : 1)); g.fill(); } g.beginPath(); g.arc(W * 0.72, H * 0.34, H * 0.2, 0, 7); g.fill(); g.fillStyle = '#24384e'; g.beginPath(); g.arc(W * 0.755, H * 0.29, H * 0.18, 0, 7); g.fill(); }
    if (f === 3) { g.strokeStyle = 'rgba(200,120,50,0.6)'; g.lineWidth = W * 0.02; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * H * 0.52, H * 0.5 + Math.sin(a) * H * 0.52); g.lineTo(W / 2 + Math.cos(a) * W * 0.6, H * 0.5 + Math.sin(a) * W * 0.6); g.stroke(); } g.fillStyle = '#9a6a24'; g.beginPath(); g.moveTo(W * 0.5, H * 0.1); g.bezierCurveTo(W * 0.36, H * 0.12, W * 0.42, H * 0.55, W * 0.33, H * 0.78); g.lineTo(W * 0.67, H * 0.78); g.bezierCurveTo(W * 0.58, H * 0.55, W * 0.64, H * 0.12, W * 0.5, H * 0.1); g.fill(); g.beginPath(); g.arc(W * 0.5, H * 0.84, H * 0.06, 0, 7); g.fill(); g.fillStyle = '#e2b04a'; g.fillRect(W * 0.345, H * 0.68, W * 0.31, H * 0.035); }
    peel(g, W, H, r, 40);
  };
  /* 돌탑(마을 어귀의 액막이): 층층이 좁아지며 쌓은 돌무더기 위에 뾰족한 돌 하나 */
  const cairn = (x, z, r, h) => { const g = ht(x, z), n = 5; tx(T.stone, () => { for (let k = 0; k < n; k++) { const a = r * (1 - 0.42 * (k / n)), b = r * (1 - 0.42 * ((k + 0.85) / n)); G.cyl(x, g - (k ? 0 : 0.4) + (h * k) / n, z, a, b, h / n + (k ? 0 : 0.4), 9, k % 2 ? 0x8c8780 : 0xa09b92, k * 0.6); } G.cyl(x, g + h - 0.02, z, b0(r) * 0.96, 0.1, 0.16, 9, 0x8c8780, 0.4); G.cyl(x, g + h + 0.1, z, 0.24, 0.1, 0.75, 5, 0x77726a, 0.5); }); G.solid(x - r * 0.78, x + r * 0.78, g - 0.3, g + h * 0.55, z - r * 0.78, z + r * 0.78); G.solid(x - r * 0.55, x + r * 0.55, g + h * 0.55, g + h, z - r * 0.55, z + r * 0.55); G.footprints.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r }); };
  const b0 = (r) => r * (1 - 0.42 * 0.97);
  /* 돌기둥 대문: 구멍 뚫린 돌 두 개에 나무 막대 셋을 걸쳐 집에 사람이 있는지 알렸다. 지금은 한쪽 끝이 다 내려와 있다 */
  const poleGate = (x, z, w, alongX) => { const P = (u, v) => (alongX ? [x + u, z + v] : [x + v, z + u]); for (const s of [-1, 1]) { const p = P((s * w) / 2, 0), g = ht(p[0], p[1]); tx(T.stone, () => bx(p[0], g - 0.2, p[1], 0.34, 1.6, 0.34, 0x8c8780)); tx(T.plaster, () => { for (const y of [0.4, 0.75, 1.1]) { const q = P((s * w) / 2, 0.172), q2 = P((s * w) / 2, -0.172); for (const e of [q, q2]) bx(e[0], g + y - 0.07, e[1], alongX ? 0.15 : 0.01, 0.15, alongX ? 0.01 : 0.15, 0x1f1e1c, false); } }); }
    const a = P(-w / 2, 0), g = ht(a[0], a[1]); for (let k = 0; k < 3; k++) { const b = P(w / 2 - 0.35 - k * 0.12, 0.35 + k * 0.17); tube([a[0], g + 0.42 + k * 0.35, a[1]], [b[0], ht(b[0], b[1]) + 0.07, b[1]], 0.055, 0.055, 5, k % 2 ? 0x8a6a48 : 0x73553a, true); } };
  /* 뒤집혀 뭍에 얹힌 배: 용골이 위로 온 선체. (x, z) 한가운데, 길이 len, 남북으로 눕는다 */
  const hulk = (x, z, len, c) => { const g = ht(x, z), S = [[-0.5, 0.05, 0.5], [-0.32, 0.62, 0.95], [0, 0.78, 1.1], [0.3, 0.7, 1.05], [0.5, 0.5, 0.95]]; tx(T.wood, () => { for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = S[i], b = S[i + 1], za = z + a[0] * len, zb = z + b[0] * len, k = i === 1 && s > 0 ? 0.45 : 1; face([x + s * a[1] * 1.35, g - 0.1, za], [x + s * b[1] * 1.35, g - 0.1, zb], [x + s * b[1], g + b[2] * 0.62, zb], [x + s * a[1], g + a[2] * 0.62, za], dim(c, 0.86 + i * 0.05), s, 0.4, 0, true); face([x + s * a[1], g + a[2] * 0.62, za], [x + s * b[1], g + b[2] * 0.62, zb], [x, g + b[2], zb], [x + s * a[1] * (1 - k), g + a[2], za], dim(c, 0.7 + i * 0.06), s * 0.4, 1, 0, true); } for (let i = 0; i < 4; i++) bar([x, g + S[i][2] + 0.04, z + S[i][0] * len], [x, g + S[i + 1][2] + 0.04, z + S[i + 1][0] * len], 0.14, 0x5a4632); face([x - 0.67, g - 0.1, z + len / 2], [x + 0.67, g - 0.1, z + len / 2], [x + 0.5, g + 0.59, z + len / 2], [x - 0.5, g + 0.59, z + len / 2], dim(c, 0.8), 0, 0, 1, true); face([x - 0.5, g + 0.59, z + len / 2], [x + 0.5, g + 0.59, z + len / 2], [x, g + 0.95, z + len / 2], [x, g + 0.95, z + len / 2], dim(c, 0.8), 0, 0, 1, true); }); G.solid(x - 0.85, x + 0.85, g - 0.3, g + 0.85, z - len * 0.4, z + len * 0.5); G.footprints.push({ x0: x - 1, x1: x + 1, z0: z - len / 2, z1: z + len / 2 }); };
  /* 줄에 매단 세모 깃발 */
  const pennants = (a, b, n, sag, cols) => { const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * Math.sin(Math.PI * t), a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < 6; i++) bar(at(i / 6), at((i + 1) / 6), 0.025, 0xd8d2c4); tx(T.plaster, () => { for (let i = 1; i < n; i++) { const p = at((i - 0.32) / n), q = at((i + 0.32) / n), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.42, (p[2] + q[2]) / 2 + 0.06]; G.quad(p, q, m, m, cols[i % cols.length], true); } }); };
  /* 그물코: 뚫린 데는 투명한 그림 */
  const mesh_ = (c) => (g, W, H, r) => { g.strokeStyle = c; g.lineWidth = 2.4; for (let k = -H; k < W + H; k += 15) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + H, H); g.moveTo(k, 0); g.lineTo(k - H, H); g.stroke(); } g.lineWidth = 5; g.beginPath(); g.moveTo(0, 3); g.lineTo(W, 3); g.stroke(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(W * r(), H * (0.4 + r() * 0.6), W * 0.05, H * 0.14, r(), 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; };
  /* 둥근 철조망: 말뚝 둘 사이에 세 갈래로 감긴 줄. 사람은 못 지나간다 */
  function wireCoil(x, z, len, alongX) {
    const n = Math.round(len / 0.21), at = (i, k) => { const u = -len / 2 + (len * i) / n, a = i * 0.98 + k * 3.14, px = alongX ? x + u : x, pz = alongX ? z : z + u; return [px + (alongX ? 0 : Math.cos(a) * 0.42), ht(px, pz) + 0.45 + Math.sin(a) * 0.42, pz + (alongX ? Math.cos(a) * 0.42 : 0)]; };
    tx(T.steel, () => { for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = at(i, k), b = at(i + 1, k), e = alongX ? 0 : 0.022, f = alongX ? 0.022 : 0; G.quad(a, b, [b[0] + e, b[1] + 0.03, b[2] + f], [a[0] + e, a[1] + 0.03, a[2] + f], k ? 0x7a6a5a : 0x5a4436, true); } });
    for (const s of [-1, 0, 1]) { const px = alongX ? x + (s * len) / 2 : x, pz = alongX ? z : z + (s * len) / 2, g = ht(px, pz); bar([px, g - 0.2, pz], [px, g + 1.1, pz], 0.08, RUST); }
    const g = ht(x, z); G.solid(x - (alongX ? len / 2 : 0.35), x + (alongX ? len / 2 : 0.35), g - 0.4, g + 0.85, z - (alongX ? 0.35 : len / 2), z + (alongX ? 0.35 : len / 2));
  }
  /* 빛 번짐: 어두운 방의 바닥(up)·천장(down)·벽(n s w e)에 드리우는 둥근 빛 */
  const glow = (x, y, z, side, w, h, k) => GL.push([x, y, z, side, w, h, k || 1]);
  /* 천장에 달린 철망 등 */
  function lamp(x, y, z, k, floor) {
    const p = G.indoor(true); tx(T.steel, () => { bx(x, y - 0.1, z, 0.34, 0.1, 0.34, IRON, false); }); tx(T.plaster, () => bx(x, y - 0.24, z, 0.2, 0.14, 0.2, LIT, false)); G.indoor(p);
    glow(x, floor + 0.03, z, 'up', 4.2, 4.2, k); glow(x, y - 0.03, z, 'down', 2.6, 2.6, (k || 1) * 1.2);
  }
  G.on('init', function () {
    if (!SG.length && !GL.length) return;
    const DIR = { up: [0, 1, 0, 1, 0, 0], n: [0, 0, -1, -1, 0, 0], s: [0, 0, 1, 1, 0, 0], w: [-1, 0, 0, 0, 0, 1], e: [1, 0, 0, 0, 0, -1] };      // 면의 바깥쪽과, 글씨가 읽히는 오른쪽
    const N = 1024, sheets = [], draw = [], texs = []; let cv, g, cx, cy, row; const pages = new Map();
    const blank = () => { cv = document.createElement('canvas'); g = cv.getContext('2d'); cv.width = cv.height = N; cx = cy = 2; row = 0; sheets.push(cv); };
    blank(); SG.sort((a, b) => b.h * (b.o.px || 104) - a.h * (a.o.px || 104));      // 키 큰 것부터 채워야 빈틈이 적다
    const put = (key, q) => { let L = pages.get(key); if (!L) pages.set(key, (L = { p: [], u: [], n: [], c: [] })); return L; };
    for (const s of SG) {
      const o = s.o, W = Math.min(500, Math.round(s.w * (o.px || 104))), H = Math.round((W * s.h) / s.w);
      if (cx + W + 2 > N) { cx = 2; cy += row + 4; row = 0; }
      if (cy + H > N) blank();
      draw.push([sheets.length - 1, ((g, cx, cy) => () => {
      g.save(); g.beginPath(); g.rect(cx, cy, W, H); g.clip(); g.translate(cx, cy);
      if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, W, H); }
      if (o.frame) { g.strokeStyle = o.frame; g.lineWidth = Math.max(2, H * 0.06); g.strokeRect(g.lineWidth * 0.8, g.lineWidth * 0.8, W - g.lineWidth * 1.6, H - g.lineWidth * 1.6); }
      if (o.stripe) { g.fillStyle = o.stripe; for (let k = -H; k < W + H; k += H * 0.9) { g.beginPath(); g.moveTo(k, H); g.lineTo(k + H * 0.45, H); g.lineTo(k + H * 1.45, 0); g.lineTo(k + H, 0); g.fill(); } }
      if (o.draw) { g.save(); o.draw(g, W, H, G.mulberry(W * 31 + H)); g.restore(); }
      const line = (t, y, h) => { G.fitFont(g, t, W * 0.9, h, 900, '"Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif'); g.fillText(t, W / 2, y); };
      g.fillStyle = o.fg || '#efe9d8'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (s.t) { if (o.sub) { line(s.t, H * 0.36, H * 0.5); line(o.sub, H * 0.77, H * 0.26); } else line(s.t, H * 0.53, H * 0.72); }
      const r = G.mulberry(s.t.length * 77 + W);              // 벗겨진 칠과 녹물
      if (o.clean) ; else if (o.bg) for (let k = 0; k < 26; k++) { g.fillStyle = k % 3 ? 'rgba(60,40,24,' + (0.05 + r() * 0.14) + ')' : 'rgba(150,140,128,' + (0.15 + r() * 0.3) + ')'; const x = r() * W, y = r() * H; g.fillRect(x, y, 1 + r() * (k % 3 ? 3 : 7), k % 3 ? H * r() * 0.6 : 1 + r() * 3); }
      else { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (let k = 0; k < 40; k++) g.fillRect(r() * W, r() * H, 1 + r() * 5, 1 + r() * 2); }
      g.restore();
      })(g, cx, cy)]);
      const D = DIR[s.side], u0 = (cx + 0.5) / N, u1 = (cx + W - 0.5) / N, v0 = 1 - (cy + 0.5) / N, v1 = 1 - (cy + H - 0.5) / N, L = put(sheets.length - 1 + ',' + Math.round(s.x / 300) + ',' + Math.round(s.z / 300)), up = s.side === 'up';
      if (o.strips) { for (const q of o.strips) { const h0 = v1 + (v0 - v1) * (q[0] - s.y + s.h / 2) / s.h, h1 = v1 + (v0 - v1) * (q[1] - s.y + s.h / 2) / s.h, a = s.x - s.w / 2, b = s.x + s.w / 2; for (const e of [[a, q[0], u0, h0], [b, q[0], u1, h0], [b, q[1], u1, h1], [a, q[0], u0, h0], [b, q[1], u1, h1], [a, q[1], u0, h1]]) { L.p.push(e[0], e[1], q[2]); L.u.push(e[2], e[3]); L.n.push(0, 0, 1); } } cx += W + 4; row = Math.max(row, H); continue; }
      const P = (a, b) => [s.x + D[3] * a * s.w / 2, s.y + (up ? 0 : b * s.h / 2), s.z + (up ? -b * s.h / 2 : D[5] * a * s.w / 2)];
      for (const [a, b, u, v] of [[-1, -1, u0, v1], [1, -1, u1, v1], [1, 1, u1, v0], [-1, -1, u0, v1], [1, 1, u1, v0], [-1, 1, u0, v0]]) { L.p.push(...P(a, b)); L.u.push(u, v); L.n.push(D[0], D[1], D[2]); }
      cx += W + 4; row = Math.max(row, H);
    }
    const mats = sheets.map((c) => { const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; texs.push(tex); return G.cloudify(new THREE.MeshLambertMaterial({ map: tex, emissive: 0x2e2c28, emissiveMap: tex, alphaTest: 0.35, side: THREE.DoubleSide })); }), all = [];
    G.late(function* () { let i = 0; for (const [k, f] of draw) { if (k !== i) { texs[i].needsUpdate = true; i = k; } f(); yield; } texs[i].needsUpdate = true; });      // 글씨는 자리만 잡아 두고 나중에 그린다
    const mesh = (L, m, far) => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(L.u, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3));
      if (L.c.length) geo.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3));
      geo.computeBoundingSphere(); const q = new THREE.Mesh(geo, m); q.matrixAutoUpdate = false; q.castShadow = false; q.receiveShadow = !L.c.length; G.scene.add(q); all.push([q, geo.boundingSphere.center, geo.boundingSphere.radius + far]); return q;
    };
    pages.forEach((L, k) => mesh(L, mats[+k.split(',')[0]], 130)); pages.clear();
    /* 빛 번짐: 더하기 섞기라 안개색이 끼면 안 된다. 가까이에서만 그린다 */
    const UP = { up: [1, 0, 0, 0, 0, 1], down: [1, 0, 0, 0, 0, 1], n: [1, 0, 0, 0, 1, 0], s: [1, 0, 0, 0, 1, 0], w: [0, 0, 1, 0, 1, 0], e: [0, 0, 1, 0, 1, 0] };
    for (const q of GL) {
      const D = UP[q[3]], L = put(Math.round(q[0] / 300) + ',' + Math.round(q[2] / 300)), k = q[6];
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { L.p.push(q[0] + D[0] * a * q[4] / 2 + D[3] * b * q[5] / 2, q[1] + D[1] * a * q[4] / 2 + D[4] * b * q[5] / 2, q[2] + D[2] * a * q[4] / 2 + D[5] * b * q[5] / 2); L.u.push((a + 1) / 2, (b + 1) / 2); L.n.push(0, 1, 0); L.c.push(0.24 * k, 0.165 * k, 0.075 * k); }
    }
    const gm = new THREE.MeshBasicMaterial({ map: G.softTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    pages.forEach((L) => { mesh(L, gm, 60).renderOrder = 3; });
    let t = 0; const e = new THREE.Vector3();
    G.on('tick', (dt) => { t -= dt; if (t > 0 || !G.camera) return; t = 0.4; G.camera.getWorldPosition(e); for (const a of all) a[0].visible = e.distanceTo(a[1]) < a[2]; });
  });

  /* ───────── 갱도 진지 ─────────
     큰길이 흙 언덕 밑의 굴(제3 갱도)을 지난다. 굴의 서쪽 문은 지휘실·발전실·생활관으로, 동쪽 문은 긴 굴복도 끝의 금고로 이어진다.
     금고 뒤에는 교통호로 빠지는 숨은 통로가 있고, 네 층 관측탑의 둘째 층은 언덕 위로 나간다 */
  G.on('groundmask', (g, Q, k) => {
    const P = G.poiById.bunker, X = (a) => Q(P.x + a), Z = (b) => Q(P.z + b);
    g.filter = 'blur(' + (1.6 * k).toFixed(1) + 'px)'; g.fillStyle = 'rgb(150,0,0)';
    g.fillRect(X(-9), Z(-22), 24 * k, 12 * k); g.fillRect(X(3), Z(13), 17 * k, 9 * k); g.fillRect(X(-9), Z(9), 14 * k, 12 * k);
    
    g.filter = 'none';
  });
  G.place(function () {
    const P = G.poiById.bunker, Y = P.y, X = (a) => P.x + a, Z = (b) => P.z + b, F = Y + 0.1;
    slab(X(-5.5), Z(-3.6), X(1.5), Z(13), Y + 0.04, 0xa8a294);
    const cell = (x, z, w, d, o) => G.bld(Object.assign({ x: X(x), z: Z(z), w: w, d: d, n: 1, h: 3, y: Y + 0.04, wall: CONC, trim: CDARK, floor: 0x5c5a54, roofC: 0x6a685f, tex: T.concrete, win: false, stair: false, parapet: 0, extras: false, canopy: false, furnish: false, loot: 0, tier: 3, use: 'bare' }, o));
    /* 방 넷 */
    cell(-12.5, -12.5, 9, 7, { doors: [{ s: 'e', c: 0.6, w: 1.6 }, { s: 's', c: -1.5 }] });
    cell(-12.6, 2, 11, 8.5, { doors: [{ s: 'n', c: -1.4 }, { s: 'e', c: 2, w: 1.5 }, { s: 's', c: 1.1 }], win: { w: 1.9, h: 0.55, sill: 1.2, gap: 2.7, sides: 'w' } });
    cell(-13, 14.5, 9, 7, { doors: [{ s: 'n', c: 1.5 }, { s: 'e', c: 0.8 }], win: { w: 1.2, h: 0.5, sill: 1.25, gap: 3, sides: 'w' } });
    cell(15.6, 4.2, 7.2, 6.4, { doors: [{ s: 'w', c: -0.6, w: 1.3 }, { s: 's', c: 1.9, w: 1.0, h: 2.0 }], floor: 0x52575a });
    /* 굴복도 */
    hall(X(-14.95), X(-13.05), Z(-9), Z(-2.25), 'ns', Y, 2.5); hall(X(-12.45), X(-10.55), Z(6.25), Z(11), 'ns', Y, 2.5);
    hall(X(-7.1), X(-6.1), Z(3.15), Z(4.85), 'we', Y, 2.4); hall(X(2.1), X(12), Z(2.65), Z(4.55), 'we', Y, 2.5);
    hall(X(17.0), X(18.0), Z(7.4), Z(10.9), 'ns', Y, 2.15);
    /* 큰길이 지나는 굴: 양쪽 벽에 옆문, 3 m마다 버팀 틀 */
    hall(X(-5.6), X(1.6), Z(-1.2), Z(10.8), 'ns', Y, 4.4, { wall: 0.5, slab: 0.6, color: 0x7f7d75, openA: [[Z(3.2), Z(4.8), 2.3]], openB: [[Z(2.8), Z(4.4), 2.3]] });
    tx(T.concrete, () => {
      for (const b of [0.6, 6.4, 9.2]) { for (const a of [-5.45, 1.45]) bx(X(a), Y, Z(b), 0.3, 4.4, 0.45, CONC2); G.box(X(-2), Y + 4.25, Z(b), 7.2, 0.3, 0.45, CONC2, false); G.ceil(X(-2), Y + 4.095, Z(b), 7.2, 0.45, CDARK); }
      /* 앞뒤 문틀: 양 기둥과 이마벽, 위 턱 */
      for (const [z, w0, w1] of [[-1.7, -7.1, 3.3], [11.3, -8.2, 4.4]]) {
        const s = z < 0 ? -1 : 1;
        bx(X((w0 - 5.6) / 2), Y - 0.4, Z(z), -5.6 - w0, 6.2, 1.0, CONC); bx(X((w1 + 1.6) / 2), Y - 0.4, Z(z), w1 - 1.6, 6.2, 1.0, CONC); bx(X(-2), Y + 4.4, Z(z), 7.2, 1.4, 1.0, CONC); G.ceil(X(-2), Y + 4.39, Z(z), 7.2, 1.0, CONC2);
        bx(X((w0 + w1) / 2), Y + 5.8, Z(z + s * 0.1), w1 - w0 + 0.3, 0.3, 1.4, CONC2);
        for (const a of [-5.75, 1.75]) bx(X(a), Y, Z(z + s * 0.56), 0.5, 4.5, 0.16, CDARK, false);
        for (const a of [-6.15, 2.15]) bx(X(a), Y, Z(z + s * 0.95), 0.7, 0.75, 0.7, 0xcaa634);
        tx(T.plaster, () => { for (const a of [w0 + 0.7, w1 - 0.8, -3.6]) bx(X(a), a === -3.6 ? Y + 4.5 : Y + 1.7 + (a > 0 ? 0.8 : 0), Z(z + s * 0.507), 0.28, a === -3.6 ? 1.2 : 3.2, 0.02, 0x6e6a60, false); });      // 빗물 자국
      }
    });
    /* 반쯤 올라가다 멈춘 방폭문: 앞뒤 문틀에 매달린 두꺼운 강철판, 밑단은 노랑·검정 빗금 */
    tx(T.steel, () => {
      for (const [z, s] of [[-1.7, -1], [11.3, 1]]) {
        bx(X(-2), Y + 3.62, Z(z + s * 0.12), 7.1, 0.8, 0.26, 0x6d757a); G.ceil(X(-2), Y + 3.4, Z(z + s * 0.12), 7.1, 0.3, 0x3a3f42);
        for (let i = 0; i < 9; i++) bx(X(-5.16 + i * 0.79), Y + 3.4, Z(z + s * 0.12), 0.79, 0.24, 0.32, i % 2 ? 0x24262a : 0xd8b23a, false);
        for (const a of [-4.6, -2, 0.6]) bx(X(a), Y + 3.64, Z(z + s * 0.28), 0.14, 0.76, 0.08, 0x596166, false);
        for (const a of [-5.5, 1.5]) bx(X(a), Y, Z(z + s * 0.12), 0.16, 4.4, 0.4, 0x4c5256, false);
        for (const a of [-4.4, 0.4]) { bx(X(a), Y + 4.75, Z(z + s * 0.62), 0.5, 0.12, 0.26, IRON, false); tx(T.plaster, () => bx(X(a), Y + 4.6, Z(z + s * 0.62), 0.34, 0.16, 0.18, LIT, false)); glow(X(a), Y + 3.9, Z(z + s * 0.52), s > 0 ? 's' : 'n', 2.6, 3.0, 0.7); }
      }
      /* 앞면을 타고 내려오는 전선관과 배전함, 모래 양동이 걸이 */
      for (const [a, z, s] of [[-7.7, 11.8, 1], [2.9, -2.2, -1]]) { for (const d of [0, 0.13]) bx(X(a + d), Y + 1.5, Z(z + s * 0.05), 0.06, 4.0, 0.06, 0x5a4a38, false); bx(X(a + 0.06), Y + 0.95, Z(z + s * 0.12), 0.55, 0.75, 0.24, 0x7d9674, false); bx(X(a + 0.06), Y + 1.3, Z(z + s * 0.25), 0.2, 0.16, 0.02, 0xd8b23a, false); }
      const q = [X(3.6), Z(11.95)]; bx(q[0], Y + 1.0, q[1], 1.3, 0.08, 0.16, PLANK, false); for (const d of [-0.42, 0, 0.42]) { G.cyl(q[0] + d, Y + 0.62, q[1] + 0.1, 0.12, 0.16, 0.3, 7, 0x9a4a2e); bar([q[0] + d, Y + 0.92, q[1] + 0.1], [q[0] + d, Y + 1.02, q[1] + 0.05], 0.03, IRON); }
    });
    for (let i = 0; i < 4; i++) tx(T.plaster, () => bx(X(-2), Y + 0.05, Z(0.2 + i * 2.7), 0.16, 0.012, 1.3, 0xd8c890, false));      // 바닥의 가운데 줄
    sign('3', X(-5.58), Y + 1.6, Z(8.4), 'e', 1.6, 1.8, { fg: '#e9e2cc', px: 80 }); sign('3', X(1.58), Y + 1.6, Z(0.4), 'w', 1.6, 1.8, { fg: '#e9e2cc', px: 80 });
    for (const z of [2.1, 7.8]) lamp(X(-2), Y + 4.3, Z(z), 1.5, Y);
    for (const [a, s] of [[-5.58, 'e'], [1.58, 'w']]) for (const b of [-0.4, 7.7]) { tx(T.plaster, () => bx(X(a), Y + 2.6, Z(b), 0.12, 0.18, 0.4, LIT, false)); glow(X(a + (s === 'e' ? 0.04 : -0.04)), Y + 2.3, Z(b), s, 3.2, 3.6, 0.9); }
    tx(T.steel, () => { for (const y of [3.3, 3.5]) { bx(X(1.5), Y + y, Z(4.8), 0.1, 0.1, 12, 0x5a4a38, false); } bx(X(-5.5), Y + 3.2, Z(4.8), 0.16, 0.16, 12, 0x6c7060, false); });
    /* 흙더미: 방마다 하나씩, 굴길 위는 낮은 안장 */
    const R = Y + 3.04;
    mound({ x0: X(-17.4), x1: X(-7.7), z0: Z(-16.4), z1: Z(-9), y: Y + 3.5, roof: R, n: 3.2, w: 3.6, s: 2.5, gaps: { s: [[X(-15.3), X(-12.7)]] } });
    mound({ x0: X(-18.1), x1: X(-6.1), z0: Z(-2.25), z1: Z(6.25), y: Y + 3.55, roof: R, n: 2.6, s: 2.6, gaps: { n: [[X(-15.3), X(-12.7)]], s: [[X(-12.8), X(-10.2)]] } });
    mound({ x0: X(-17.5), x1: X(-8.3), z0: Z(11), z1: Z(18.4), y: Y + 3.4, roof: R, n: 2.4, s: 3.0, gaps: { n: [[X(-12.8), X(-10.2)]] } });
    mound({ x0: X(-15.3), x1: X(-12.7), z0: Z(-9), z1: Z(-2.25), y: Y + 3.0, roof: Y + 2.7, w: 3, e: 3 }); mound({ x0: X(-12.8), x1: X(-10.2), z0: Z(6.25), z1: Z(11), y: Y + 3.0, roof: Y + 2.7, w: 3, e: 2.6 });
    mound({ x0: X(2.1), x1: X(19.8), z0: Z(-1.2), z1: Z(8.4), y: Y + 3.16, roof: R - 0.2, n: 3.2, s: 3.4, e: 4.4, gaps: { n: [[X(5.6), X(16.4)]], s: [[X(16.7), X(18.3)]] } });
    mound({ x0: X(-6.1), x1: X(2.1), z0: Z(-1.2), z1: Z(6.25), y: Y + 5.4, roof: Y + 5, w: 2.4, e: 2.6, foot: { w: Y + 3.5, e: Y + 3.16 }, bare: 'we' });
    mound({ x0: X(-6.1), x1: X(2.1), z0: Z(6.25), z1: Z(10.8), y: Y + 5.4, roof: Y + 5, w: 4.2, e: 3.6, foot: { e: Y + 1.5 }, bare: 'we' });
    tx(T.concrete, () => {                                   // 지붕 턱: 흙이 앞으로 흘러내리지 않게
      bx(X(-7.75), R, Z(-12.7), 0.5, 0.62, 7.6, CONC); bx(X(-18.2), R, Z(2), 0.6, 0.66, 8.9, CONC); bx(X(-17.6), R, Z(14.7), 0.6, 0.52, 7.8, CONC); bx(X(-8.3), R, Z(14.7), 0.5, 0.52, 7.8, CONC);
      /* 총안이 있는 서쪽 면: 두꺼운 앞벽을 덧대 구멍이 깊다 */
      for (const [x, z, d, ws, ww, y0, y1] of [[-18.35, 2, 8.7, [-2.125, 2.125], 2.3, 1.1, 1.95], [-17.75, 14.5, 7.2, [-1.525, 1.525], 1.6, 1.15, 1.9]]) {
        const g = Math.min(ht(X(x), Z(z - d / 2)), ht(X(x), Z(z + d / 2))) - 0.5; let c = -d / 2;
        for (const w of ws.concat([99])) { const e = Math.min(d / 2, w - ww / 2); G.box(X(x), (g + Y + 3.1) / 2, Z(z + (c + e) / 2), 0.62, Y + 3.1 - g, e - c, CONC); if (w < 99) { G.box(X(x), (g + Y + y0) / 2, Z(z + w), 0.62, Y + y0 - g, ww, CONC2); G.box(X(x), Y + (y1 + 3.1) / 2, Z(z + w), 0.62, 3.1 - y1, ww, CONC); tx(T.steel, () => G.box(X(x - 0.1), Y + y1 + 0.07, Z(z + w), 0.7, 0.12, ww + 0.3, RUST, false)); } c = w + ww / 2; }
      }
      /* 숨은 통로의 끝: 낮은 콘크리트 틀 */
      bx(X(17.5), Y + 2.15, Z(11.1), 1.9, 0.35, 0.5, CONC2); G.ceil(X(17.5), Y + 2.14, Z(11.1), 1.9, 0.5, CDARK); for (const a of [16.75, 18.25]) bx(X(a), Y - 0.3, Z(11.1), 0.4, 2.5, 0.5, CONC2);
    });
    tx(T.grass, () => { for (let i = 0; i < 4; i++) G.quad([X(16.7 + i * 0.42), Y + 2.5, Z(11.42)], [X(17.1 + i * 0.42), Y + 2.5, Z(11.42)], [X(17.15 + i * 0.42), Y + 1.0 + (i % 2) * 0.4, Z(11.6)], [X(16.72 + i * 0.42), Y + 1.15, Z(11.6)], i % 2 ? 0x5f6a38 : 0x7a6b3e, true); });      // 입구를 가린 그물 자락

    /* 관측탑: 언덕에서 솟은 네 층 */
    const W = G.bld({ x: X(11), z: Z(-4.7), w: 6, d: 4.6, n: 4, h: 3, y: Y + 0.04, wall: 0xc9c2ae, base: 0xaea898, trim: 0x7d7a70, floor: 0x6f6d66, tex: T.concrete, doors: [{ s: 'w', c: 1.2, w: 1.2 }, { s: 'e', c: 1.1, w: 1.2 }, { s: 's', c: 0.6, w: 1.2, f: 1 }], win: { w: 1.9, h: 0.75, sill: 1.1, gap: 2.8, sides: 'nswe' }, stair: 'nw', roof: 'flat', roofC: 0x55574f, pentC: 0x77756b, use: 'barracks', loot: 1, tier: 3, extras: false });
    tx(T.concrete, () => {
      bx(X(11), Y - 0.2, Z(-1.8), 6.4, 3.2, 1.2, CONC2); bx(X(6.7), Y - 0.2, Z(-1.35), 2.4, 3.5, 0.4, CONC); bx(X(15.3), Y - 0.2, Z(-1.35), 2.4, 3.5, 0.4, CONC);
      for (const y of [6.0, 9.0]) for (const [x, z, w, d] of [[11, -7.05, 6.9, 0.5], [11, -2.35, 6.9, 0.5], [7.95, -4.7, 0.5, 4.2], [14.05, -4.7, 0.5, 4.2]]) bx(X(x), Y + y + 0.02, Z(z), w, 0.14, d, 0x6a685f, false);      // 층마다 비를 막는 눈썹
    });
    /* 지붕: 탐조등 받침, 차양, 옆에 선 붉고 흰 안테나 탑 */
    tx(T.steel, () => {
      const t = W.top; for (const [a, b] of [[8.6, -3.2], [11.9, -3.2]]) bar([X(a), t, Z(b)], [X(a), t + 2.2, Z(b)], 0.09, IRON);
      G.quad([X(8.3), t + 2.25, Z(-2.5)], [X(12.2), t + 2.25, Z(-2.5)], [X(12.2), t + 2.05, Z(-4.4)], [X(8.3), t + 2.05, Z(-4.4)], 0x6d7046, true);
      G.cyl(X(13.4), t, Z(-3), 0.16, 0.1, 1.15, 6, IRON); tube([X(13.2), t + 1.45, Z(-3.1)], [X(13.75), t + 1.4, Z(-2.7)], 0.36, 0.42, 9, 0x5d6166, false); tube([X(13.2), t + 1.45, Z(-3.1)], [X(13.22), t + 1.45, Z(-3.09)], 0.36, 0.36, 9, 0x3a3e40, true);
    });
    const M0 = Y + 5.4, MX = X(-3.4), MZ = Z(3.6), MH = 24;
    tx(T.steel, () => {
      lattice(MX, MZ, M0, MH, 0.85, 0.23, 7, [0xb04a26, 0xe6e0d2], 0.12);
      bar([MX, M0 + MH, MZ], [MX, M0 + MH + 4.5, MZ], 0.09, 0xd8d2c4);
      for (const [y, l] of [[M0 + MH + 1.4, 1.5], [M0 + MH + 2.5, 1.1], [M0 + MH + 3.5, 0.7]]) { bar([MX - l, y, MZ], [MX + l, y, MZ], 0.06, 0xd8d2c4); bar([MX, y, MZ - l], [MX, y, MZ + l], 0.06, 0xd8d2c4); }
      G.cyl(MX + 0.55, M0 + 14.5, MZ - 0.5, 0.75, 0.75, 0.3, 8, 0xcfcabb); tube([MX + 0.4, M0 + 17, MZ + 0.4], [MX + 0.75, M0 + 17.05, MZ + 0.8], 0.2, 0.75, 9, 0xd8d3c6, false);
      bx(MX, M0 + MH - 0.1, MZ, 0.5, 0.24, 0.5, 0xe8d9a0, false);
      for (const [a, b, y] of [[-16.8, -14.5, 3.4], [-16.5, 13, 3.3], [17.5, 7.5, 3.1], [6.3, -1, 3.1]]) bar([MX, M0 + MH * 0.72, MZ], [X(a), Y + y, Z(b)], 0.05, 0x3f4446);
      G.box(MX - 1.4, M0 + 0.55, MZ + 0.6, 0.9, 1.1, 0.6, 0x5d6a5a); G.solid(MX - 0.75, MX + 0.75, M0 - 0.2, M0 + 5, MZ - 0.75, MZ + 0.75);
    });
    tx(T.concrete, () => bx(MX, M0 - 0.3, MZ, 2.3, 0.5, 2.3, CONC2));

    /* 언덕 위: 쌍열 대공포 자리, 굴뚝과 환기구, 잠망경 */
    const TP = Y + 3.55;
    bags(X(-14.6), Z(-0.4), 5.2, true, 4, TP); bags(X(-17), Z(2.2), 4.2, false, 4, TP); bags(X(-14.2), Z(4.8), 4.4, true, 4, TP);
    tx(T.plaster, () => {
      G.cyl(X(-14.3), TP, Z(2.2), 0.95, 0.7, 0.35, 8, 0x6e764e); G.cyl(X(-14.3), TP + 0.35, Z(2.2), 0.28, 0.24, 0.75, 7, IRON); G.solid(X(-15), X(-13.6), TP, TP + 0.4, Z(1.5), Z(2.9)); G.solid(X(-14.7), X(-13.9), TP, TP + 1.4, Z(1.9), Z(2.5));
      bx(X(-14.3), TP + 1.0, Z(2.2), 0.7, 0.42, 0.8, OLIVE, false); for (const d of [-0.2, 0.2]) tube([X(-14.5), TP + 1.25, Z(2.2 + d)], [X(-16.9), TP + 2.15, Z(2.2 + d)], 0.07, 0.045, 6, 0x2c3032, true);
      face([X(-14.75), TP + 0.9, Z(1.4)], [X(-14.75), TP + 0.9, Z(3)], [X(-14.95), TP + 1.75, Z(2.85)], [X(-14.95), TP + 1.75, Z(1.55)], 0x6e764e, -1, 0, 0, true); bx(X(-13.75), TP + 0.75, Z(2.2), 0.4, 0.08, 0.4, 0x3f4530, false);
      /* 발전실 배기 굴뚝, 환기구 */
      for (const [a, b, h] of [[-15.6, -14.6, 2.6], [-14.7, -14.6, 2.1]]) { G.cyl(X(a), Y + 3.4, Z(b), 0.17, 0.17, h, 7, RUST); G.cyl(X(a), Y + 3.4 + h, Z(b), 0.3, 0.05, 0.22, 7, 0x5a3420); G.solid(X(a - 0.15), X(a + 0.15), Y + 3.4, Y + 3.4 + h, Z(b - 0.15), Z(b + 0.15)); }
      for (const [a, b, y] of [[-9.6, -12, 3.5], [-10, 14.6, 3.4], [-15.6, 15.8, 3.4], [15.3, 3.4, 3.16], [5.2, 5.8, 3.16]]) { bx(X(a), Y + y - 0.1, Z(b), 0.8, 0.75, 0.8, 0x949b8c); bx(X(a), Y + y + 0.72, Z(b), 1.05, 0.12, 1.05, 0x4d5248, false); for (const d of [-0.15, 0.12]) bx(X(a + 0.41), Y + y + 0.2 - d, Z(b), 0.03, 0.08, 0.6, 0x23261f, false); }
      tube([X(-8.8), TP - 0.1, Z(0.5)], [X(-8.8), TP + 0.9, Z(0.5)], 0.09, 0.09, 6, IRON, false); bx(X(-8.8), TP + 0.85, Z(0.42), 0.2, 0.22, 0.34, IRON, false);
    });
    bags(X(18.2), Z(1.2), 4.2, false, 3, Y + 3.16); bags(X(16.2), Z(7.6), 3.4, true, 3, Y + 3.16); boxAt(X(16.9), Y + 3.16, Z(0.6), 0.9);
    loot(X(-14), Z(-5.8), 2, Y + 3.0); loot(X(10.4), Z(6.4), 2, Y + 3.16); loot(X(-0.4), Z(1.2), 3, Y + 5.4);

    /* ── 방 안 ── */
    const was = G.indoor(true);
    /* 발전실: 발전기 두 대, 기름 탱크, 배전반 */
    for (const b of [-14.3, -11.6]) {
      const x = -14.4;
      tx(T.steel, () => { bx(X(x), F, Z(b), 3.4, 0.2, 1.3, IRON); bx(X(x - 0.3), F + 0.2, Z(b), 2.0, 0.55, 0.85, 0x6d8468, false); bx(X(x - 0.3), F + 0.75, Z(b), 1.9, 0.42, 0.55, 0x7d9674, false); G.solid(X(x - 1.4), X(x + 1.6), F, F + 1.2, Z(b - 0.52), Z(b + 0.52)); });
      tx(T.plaster, () => {                                  // 여섯 기통 기관, 바람개비 통, 둥근 발전 뭉치, 계기판
        for (let k = 0; k < 6; k++) { G.cyl(X(x - 1.1 + k * 0.32), F + 1.17, Z(b), 0.13, 0.11, 0.2, 7, 0x4a5f4a); tube([X(x - 1.1 + k * 0.32), F + 1.05, Z(b + 0.26)], [X(x - 1.1 + k * 0.32), F + 0.92, Z(b + 0.5)], 0.05, 0.05, 5, RUST, false); } tube([X(x - 1.2), F + 0.9, Z(b + 0.5)], [X(x + 0.65), F + 0.9, Z(b + 0.5)], 0.08, 0.08, 6, RUST, true);
        tube([X(x - 1.55), F + 0.72, Z(b)], [X(x - 1.32), F + 0.72, Z(b)], 0.5, 0.5, 10, 0x2c332e, true); tube([X(x - 1.58), F + 0.72, Z(b)], [X(x - 1.55), F + 0.72, Z(b)], 0.12, 0.12, 6, 0xd8b23a, true);
        tube([X(x + 0.72), F + 0.7, Z(b)], [X(x + 1.6), F + 0.7, Z(b)], 0.44, 0.44, 11, 0x5f6e66, true); for (const e of [0.85, 1.15, 1.45]) tube([X(x + e), F + 0.7, Z(b)], [X(x + e + 0.06), F + 0.7, Z(b)], 0.47, 0.47, 11, 0x46524c, false);
        bx(X(x + 1.15), F + 1.12, Z(b), 0.55, 0.42, 0.24, 0xcaa634, false); for (const e of [-0.14, 0.12]) tube([X(x + 1.15 + e), F + 1.36, Z(b + 0.12)], [X(x + 1.15 + e), F + 1.36, Z(b + 0.135)], 0.09, 0.09, 8, 0xe9e2cf, true);
      });
      G.cyl(X(x - 0.9), F + 1.2, Z(b), 0.11, 0.11, 1.7, 6, RUST);
    }
    tx(T.steel, () => { bx(X(-10.2), F, Z(-15.35), 2.6, 1.9, 0.5, 0x95a2a8); for (const k of [-0.85, 0, 0.85]) { bx(X(-10.2 + k), F + 1.2, Z(-15.09), 0.5, 0.4, 0.03, 0xd8d3c0, false); bx(X(-10.2 + k), F + 0.75, Z(-15.09), 0.12, 0.22, 0.05, k ? 0x2f5d8a : 0xcaa634, false); } bx(X(-9.0), F, Z(-9.75), 1.5, 1.35, 1.0, 0x8a6a3a); bx(X(-9.0), F + 1.35, Z(-9.75), 0.3, 0.12, 0.3, IRON, false); });
    drum(X(-10.6), Z(-9.7), 0x4a5a6a, F); drum(X(-11.3), Z(-9.6), 0x7a5a34, F); loot(X(-11.2), Z(-13.4), 0); loot(X(-12.2), Z(-12.95), 0);
    lamp(X(-12), Y + 2.82, Z(-12.4), 1.3, F); lamp(X(-14), Y + 2.5, Z(-5.6), 1.1, Y + 0.08);
    /* 지휘실: 섬 지도를 편 작전 탁자, 무전기 벽, 상황판, 총안 밑의 발판과 탄통 */
    tx(T.wood, () => { bx(X(-12.4), F + 0.78, Z(2.2), 3.0, 0.08, 1.7, 0x5f4a32); for (const [a, b] of [[-1.35, -0.7], [1.35, -0.7], [-1.35, 0.7], [1.35, 0.7]]) bx(X(-12.4 + a), F, Z(2.2 + b), 0.1, 0.78, 0.1, 0x4a3a28, false); });
    G.solid(X(-13.9), X(-10.9), F + 0.5, F + 0.86, Z(1.35), Z(3.05));
    tx(T.plaster, () => { for (const [a, b, c] of [[-13.2, 2.5, 0x2f5d8a], [-12.1, 1.9, 0xd8b23a], [-11.6, 2.6, 0x2f5d8a]]) bx(X(a), F + 0.89, Z(b), 0.08, 0.14, 0.08, c, false); });
    tx(T.steel, () => {
      bx(X(-9.6), F, Z(-1.55), 3.6, 0.8, 0.75, 0x727c76);
      for (const [a, w, h, c] of [[-11, 0.7, 0.55, 0x7a8668], [-10.2, 0.75, 0.75, 0x5c696c], [-9.35, 0.7, 0.5, 0x7a8668], [-8.5, 0.75, 0.85, 0x5c696c]]) { bx(X(a), F + 0.8, Z(-1.7), w, h, 0.45, c, false); bx(X(a - 0.12), F + 0.95, Z(-1.465), 0.26, 0.2, 0.02, 0xa8c0a0, false); bx(X(a + 0.2), F + 0.95, Z(-1.465), 0.08, 0.08, 0.04, 0xd8b23a, false); }
      for (const a of [-10.4, -8.8]) { bx(X(a), F + 0.42, Z(-0.6), 0.42, 0.06, 0.42, 0x2f3335, false); bx(X(a), F, Z(-0.6), 0.08, 0.42, 0.08, IRON, false); bx(X(a), F + 0.48, Z(-0.4), 0.42, 0.45, 0.06, 0x2f3335, false); }
      bx(X(-16.9), F, Z(5.65), 1.6, 1.9, 0.5, 0x828d78); bx(X(-16.9), F + 0.1, Z(5.38), 0.03, 1.7, 0.02, 0x2f342b, false);
      for (const b of [-0.15, 4.1]) bx(X(-17.35), F, Z(b), 0.8, 0.3, 2.2, 0x5f4a32);
    });
    boxAt(X(-17.2), F + 0.3, Z(-0.7), 0.6); boxAt(X(-16.2), F, Z(-1.3), 0.8);
    /* 섬 지도 두 장: 탁자에 편 것과 벽에 건 것. 실제 해안선과 길이다 */
    sign('', X(-12.42), F + 0.868, Z(2.2), 'up', 2.6, 1.45, { draw: chart(P.x * 0.6, P.z * 0.6, 1500, P, { c: ['#6f8c96', '#b8a878', '#4a3a24', '#1f1a12'] }), px: 150, clean: true }); sign('', X(-14.0), F + 1.75, Z(5.98), 'n', 2.5, 1.6, { draw: chart(0, 0, 3300, P, { c: ['#8fa3a6', '#cfc39a', '#6b5a3c', '#33291c'] }), px: 150, board: 0x4a3a28 });
    sign('재오름 방어구역', X(-14.0), F + 2.68, Z(5.98), 'n', 2.5, 0.24, { bg: '#c9bd96', fg: '#3a3222' }); sign('교대 07:00 / 19:00', X(-12.1), F + 1.9, Z(5.98), 'n', 1.0, 0.5, { bg: '#c9bd96', fg: '#3a3222' });
    loot(X(-10.0), Z(0.55), 2); loot(X(-15.4), Z(4.4), 0); loot(X(-15.6), Z(1.0), 0); loot(X(-8.9), Z(5.2), 0);
    lamp(X(-12.4), Y + 2.82, Z(2.2), 1.7, F); lamp(X(-8.6), Y + 2.82, Z(3.6), 0.9, F); lamp(X(-11.5), Y + 2.5, Z(8.6), 1.0, Y + 0.08);
    /* 생활관: 이층 침대 넷, 사물함, 난로 */
    for (const [a, b] of [[-16.3, 12.3], [-14.0, 12.3], [-16.3, 16.9], [-14.0, 16.9], [-11.7, 16.9]]) {
      tx(T.steel, () => { for (const d of [-0.92, 0.92]) for (const e of [-0.4, 0.4]) bx(X(a + d), F, Z(b + e), 0.06, 1.75, 0.06, 0x6a767b, false); });
      tx(T.plaster, () => { for (const [y, c] of [[0.42, 0x66704a], [1.32, 0x7a7a5a]]) { bx(X(a), F + y - 0.08, Z(b), 1.9, 0.08, 0.86, 0x6a767b, false); bx(X(a), F + y, Z(b), 1.84, 0.14, 0.8, c, false); bx(X(a - 0.7), F + y + 0.14, Z(b), 0.36, 0.1, 0.6, 0xd8d2be, false); } });
      G.solid(X(a - 0.95), X(a + 0.95), F, F + 0.56, Z(b - 0.43), Z(b + 0.43)); G.solid(X(a - 0.95), X(a + 0.95), F + 1.24, F + 1.5, Z(b - 0.43), Z(b + 0.43));
    }
    tx(T.steel, () => { for (const b of [16.2, 17.1]) { bx(X(-9.1), F, Z(b), 0.5, 1.8, 0.8, 0x76806c); bx(X(-9.36), F + 1.3, Z(b), 0.02, 0.2, 0.4, 0x4a5244, false); } G.cyl(X(-13.0), F, Z(14.6), 0.32, 0.26, 0.85, 8, IRON); G.cyl(X(-13.0), F + 0.85, Z(14.6), 0.08, 0.08, 2.1, 6, IRON); });
    G.solid(X(-13.28), X(-12.72), F, F + 0.85, Z(14.32), Z(14.88));
    loot(X(-15.4), Z(14.6), 0); loot(X(-10.4), Z(14.9), 0); loot(X(-12.9), Z(15.7), 0); lamp(X(-13), Y + 2.82, Z(14.6), 1.4, F);
    /* 금고: 두꺼운 강철문, 총기 걸이, 철망 선반, 붉은 띠를 두른 궤짝 */
    tx(T.steel, () => {
      for (const d of [-0.82, 0.82]) bx(X(11.86), Y, Z(3.6 + d), 0.32, 2.5, 0.3, 0x7d868c); bx(X(11.86), F + 2.2, Z(3.6), 0.32, 0.3, 1.9, 0x7d868c, false);
      bx(X(11.2), F, Z(2.78), 1.3, 2.1, 0.16, 0x6d757a); for (const y of [0.45, 1.05, 1.65]) bx(X(11.2), F + y, Z(2.88), 1.1, 0.1, 0.06, 0x596166, false); tube([X(11.2), F + 1.1, Z(2.9)], [X(11.2), F + 1.1, Z(3.0)], 0.2, 0.2, 8, 0xcaa634, true);
      bx(X(15.0), F, Z(1.55), 4.4, 0.9, 0.55, 0x727c76); for (let i = 0; i < 9; i++) { const a = X(13.1 + i * 0.47); if (i === 5) continue; bx(a, F + 1.22, Z(1.44), 0.035, 0.72, 0.035, 0x2c3032, false); bx(a, F + 1.12, Z(1.47), 0.05, 0.32, 0.09, 0x3a3f42, false); bx(a, F + 1.0, Z(1.55), 0.035, 0.18, 0.05, 0x2c3032, false); bx(a, F + 0.92, Z(1.46), 0.05, 0.24, 0.12, 0x7a5636, false); } bx(X(15.0), F + 1.75, Z(1.36), 4.4, 0.08, 0.12, 0x596166, false);
      for (const b of [2.5, 5.0]) { for (const y of [0.5, 1.15, 1.8]) bx(X(18.6), F + y, Z(b), 0.6, 0.05, 1.7, 0x6d757a, false); for (const d of [-0.82, 0.82]) for (const a of [18.34, 18.86]) bx(X(a), F, Z(b + d), 0.05, 1.95, 0.05, 0x596166, false); G.solid(X(18.3), X(18.9), F, F + 1.9, Z(b - 0.85), Z(b + 0.85)); }
    });
    for (const [y, b, c] of [[0.55, 2.1, 0x6b6a42], [0.55, 2.9, 0x8a6a3a], [1.2, 2.6, 0x4a5a6a], [0.55, 4.7, 0x6b6a42], [1.2, 5.3, 0x8a6a3a], [1.2, 4.6, 0x6b6a42]]) tx(T.wood, () => bx(X(18.6), F + y, Z(b), 0.46, 0.34, 0.6, c, false));
    boxAt(X(13.0), F, Z(6.5), 0.95); boxAt(X(14.2), F, Z(6.6), 0.8, 0x8a6a3a); boxAt(X(13.0), F + 0.76, Z(6.5), 0.75, 0x4a5a6a);
    loot(X(14.6), Z(2.7), 3); loot(X(16.2), Z(2.6), 3); loot(X(17.4), Z(3.7), 3); loot(X(15.4), Z(5.0), 3); loot(X(14.0), Z(5.2), 3); loot(X(17.2), Z(6.3), 3); lamp(X(15.4), Y + 2.82, Z(4), 1.8, F);
    lamp(X(5), Y + 2.5, Z(3.6), 0.9, Y + 0.08); lamp(X(9.2), Y + 2.5, Z(3.6), 0.7, Y + 0.08);
    G.indoor(was);

    /* ── 바깥 ── */
    /* 북쪽 터: 위장망 밑의 짐차, 연료, 컨테이너 */
    net(X(-6.4), X(3.4), Z(-21.6), Z(-14.4), 3.7);
    const tk = [X(-1.6), Z(-18.2)], tg = Y;
    tx(T.plaster, () => {
      bx(tk[0], tg + 0.62, tk[1], 6.4, 0.22, 1.5, IRON, false); bx(tk[0] - 2.3, tg + 0.8, tk[1], 1.7, 1.55, 2.1, OLIVE, false); bx(tk[0] - 3.5, tg + 0.75, tk[1], 0.9, 0.75, 1.7, OLIVE, false); bx(tk[0] - 3.17, tg + 1.62, tk[1], 0.05, 0.55, 1.7, 0x2a3238, false); for (const s of [-1, 1]) bx(tk[0] - 2.35, tg + 1.6, tk[1] + s * 1.06, 1.0, 0.5, 0.02, 0x2a3238, false);
      bx(tk[0] + 1.05, tg + 0.86, tk[1], 4.5, 0.12, 2.2, 0x6a7348, false); for (const s of [-1, 1]) bx(tk[0] + 1.05, tg + 0.98, tk[1] + s * 1.06, 4.5, 0.6, 0.07, 0x727c4e, false); bx(tk[0] - 1.18, tg + 0.98, tk[1], 0.07, 0.9, 2.15, 0x727c4e, false);
      for (const a of [-2.5, 0.7, 2.1]) for (const s of [-1, 1]) tube([tk[0] + a, tg + 0.5, tk[1] + s * 0.75], [tk[0] + a, tg + 0.5, tk[1] + s * 1.1], 0.5, 0.5, 9, 0x24262a, true);
    });
    G.solid(tk[0] - 3.95, tk[0] - 1.4, tg + 0.3, tg + 1.5, tk[1] - 1.05, tk[1] + 1.05); G.solid(tk[0] - 3.15, tk[0] - 1.4, tg + 1.5, tg + 2.35, tk[1] - 1.05, tk[1] + 1.05); G.solid(tk[0] - 1.4, tk[0] + 3.3, tg + 0.3, tg + 0.98, tk[1] - 1.1, tk[1] + 1.1); for (const s of [-1, 1]) G.solid(tk[0] - 1.2, tk[0] + 3.3, tg + 0.98, tg + 1.58, tk[1] + s * 1.06 - 0.05, tk[1] + s * 1.06 + 0.05);
    G.footprints.push({ x0: tk[0] - 4, x1: tk[0] + 3.4, z0: tk[1] - 1.2, z1: tk[1] + 1.2 }); boxAt(tk[0] + 0.2, tg + 0.98, tk[1] - 0.4, 0.8); loot(tk[0] + 1.8, tk[1], 2, tg + 0.98);
    G.container(X(9.6), Z(-20.4), true); bags(X(5.2), Z(-16.2), 3.4, false); bags(X(-8.0), Z(-19.6), 3.6, false);
    for (const [a, b, c] of [[-5.6, -15.4, 0x4a5a6a], [-5.0, -15.0, 0x7a5a34], [-5.8, -14.7, 0x4a5a6a], [6.6, -18.6, 0x7a8668]]) drum(X(a), Z(b), c);
    boxAt(X(1.8), Y, Z(-15.6), 1.1); boxAt(X(2.9), Y, Z(-15.9), 1.0, 0x8a6a3a); boxAt(X(2.2), Y + 0.86, Z(-15.7), 0.9);
    loot(X(0.2), Z(-15.7), 2); loot(X(-5.6), Z(-20.6), 0); loot(X(4.4), Z(-20.6), 0); loot(X(9.2), Z(-18.5), 0); bags(X(-5.6), Z(-11.6), 2.6, false); ashPile(X(5.6), Z(-21.4), 1.6, 0.4); ashPile(X(-6.4), Z(-8.6), 1.2, 0.3);
    /* 남쪽: 생활관 앞마당과 갱도 입구의 엄폐물 */
    bags(X(-11.4), Z(23), 2.6, true); jersey(X(2.6), Z(13.2), false, 2.2); drum(X(3.0), Z(20.8), 0x7a5a34); drum(X(3.5), Z(21.4), 0x7a8668); boxAt(X(4.4), Y, Z(12.9), 1.0); loot(X(-7.4), Z(13.6), 0);
    drum(X(-5.26), Z(1.6), 0x7a8668); drum(X(-5.26), Z(2.25), 0x7a5a34); boxAt(X(1.12), Y, Z(5.4), 0.9); boxAt(X(1.16), Y, Z(7.6), 0.8, 0x8a6a3a); loot(X(0.2), Z(8.2), 0); loot(X(-4.6), Z(5.9), 0);
    /* 끄는 수레에 실은 작은 레이더: 접시가 바다 쪽을 본 채 멈췄다 */
    { const a = X(20), b = Z(-7.4), g = Math.max(ht(X(18.6), b), ht(X(21.4), b)); tx(T.plaster, () => { bx(a, g + 0.55, b, 3.0, 0.2, 1.8, 0x5d6650, false); bx(a - 0.75, g + 0.75, b, 1.3, 1.25, 1.6, OLIVE, false); bx(a - 0.75, g + 1.2, b + 0.81, 0.7, 0.5, 0.03, 0x2f3528, false); for (const s of [-1, 1]) tube([a + 0.3, g + 0.42, b + s * 0.75], [a + 0.3, g + 0.42, b + s * 1.0], 0.42, 0.42, 9, 0x24262a, true); bar([a + 1.5, g + 0.6, b], [a + 2.7, g + 0.25, b], 0.12, IRON); });
      tx(T.steel, () => { G.cyl(a + 0.75, g + 0.75, b, 0.2, 0.13, 1.7, 7, IRON); const c = [a + 0.75, g + 2.75, b], f = (r, t, d) => [c[0] - 0.35 * d + Math.cos(t) * r * 0.25, c[1] + Math.sin(t) * r * 0.75 + 0.18 * d, c[2] - 0.8 * d + Math.cos(t) * r]; for (let i = 0; i < 12; i++) { const p = i * 0.5236, q = p + 0.5236; for (const [r0, r1, d0, d1] of [[0, 0.75, -0.1, 0], [0.75, 1.35, 0, 0.32]]) G.quad(f(r0, p, d0), f(r0, q, d0), f(r1, q, d1), f(r1, p, d1), i % 2 ? 0xb8bfae : 0xa8b09e, true); } bar(c, f(0, 0, 1.0), 0.06, IRON); bx(f(0, 0, 1)[0], f(0, 0, 1)[1] - 0.08, f(0, 0, 1)[2], 0.18, 0.18, 0.18, 0xcaa634, false); });
      G.solid(a - 1.5, a + 1.5, g + 0.3, g + 0.76, b - 0.9, b + 0.9); G.solid(a - 1.4, a - 0.1, g + 0.76, g + 2.0, b - 0.8, b + 0.8); G.footprints.push({ x0: a - 1.5, x1: a + 1.5, z0: b - 1, z1: b + 1 }); }
    /* 교통호: 널을 댄 낮은 벽이 갈지자로 꺾여 숨은 통로까지 간다. 한 토막은 통나무로 덮었다 */
    const tw = (a0, b0, a1, b1, out) => {                    // 벽 한 줄: 안쪽은 널, 바깥쪽(out)은 흙 비탈
      const ax = b0 === b1, L = ax ? a1 - a0 : b1 - b0, n = Math.max(1, Math.round(L / 2.2)), st = L / n;
      for (let i = 0; i < n; i++) {
        const u0 = (ax ? a0 : b0) + i * st, u1 = u0 + st, um = (u0 + u1) / 2, x = X(ax ? um : a0), z = Z(ax ? b0 : um), g = Math.min(ht(x, z), ht(X(ax ? um : a0 + out * 1.2), Z(ax ? b0 + out * 1.2 : um))), h = ht(x, z) + 1.12 + ((i * 7) % 3) * 0.05;
        tx(T.wood, () => G.box(x, (g - 0.3 + h) / 2, z, ax ? st : 0.42, h - g + 0.3, ax ? 0.42 : st, i % 2 ? PLANK : 0x6c5436));
        const e = 1.35, f = (u, d, y) => (ax ? [X(u), y, Z(b0) + out * d] : [X(a0) + out * d, y, Z(u)]), gg = (u) => (ax ? ht(X(u), Z(b0) + out * e) : ht(X(a0) + out * e, Z(u))) - 0.1;
        tx(T.grass, () => { face(f(u0, 0.1, h + 0.05), f(u1, 0.1, h + 0.05), f(u1, e, gg(u1)), f(u0, e, gg(u0)), mix(EARTH, GRASSY, ((i * 5) % 7) / 9), ax ? 0 : out, 0.7, ax ? out : 0); face(f(u0, -0.24, h + 0.02), f(u1, -0.24, h + 0.02), f(u1, 0.12, h + 0.05), f(u0, 0.12, h + 0.05), EARTH, 0, 1, 0); });
        G.solid(ax ? X(u0) : Math.min(X(a0), X(a0) + out * 0.75), ax ? X(u1) : Math.max(X(a0), X(a0) + out * 0.75), g - 0.3, g + 0.55, ax ? Math.min(Z(b0), Z(b0) + out * 0.75) : Z(u0), ax ? Math.max(Z(b0), Z(b0) + out * 0.75) : Z(u1));
      }
    };
    tw(5.4, 14.8, 12.2, 14.8, -1); tw(5.4, 17.2, 9.8, 17.2, 1); tw(12.2, 14.8, 12.2, 18.8, 1); tw(9.8, 17.2, 9.8, 21.2, -1); tw(9.8, 21.2, 18.7, 21.2, 1); tw(12.2, 18.8, 16.3, 18.8, -1); tw(16.3, 14.8, 16.3, 18.8, -1); tw(18.7, 13.2, 18.7, 21.2, 1);
    tx(T.wood, () => {
      const g = ht(X(14), Z(20)); for (let i = 0; i < 7; i++) tube([X(12.9 + i * 0.36), g + 2.05, Z(18.3)], [X(12.9 + i * 0.36), g + 2.05, Z(21.7)], 0.17, 0.17, 6, i % 2 ? 0x5c4630 : 0x6a5238, true);
      G.solid(X(12.7), X(15.3), g + 1.9, g + 2.25, Z(18.3), Z(21.7)); for (const [a, b] of [[12.8, 18.6], [15.2, 18.6], [12.8, 21.4], [15.2, 21.4]]) bx(X(a), g, Z(b), 0.18, 1.95, 0.18, PLANK);
      for (let i = 0; i < 9; i++) bx(X(10.6 + i * 0.85), ht(X(10.6 + i * 0.85), Z(20)) - 0.02, Z(20), 0.6, 0.06, 1.3, 0x80663f, false);
    });
    loot(X(11), Z(18.2), 2); loot(X(14), Z(20), 2); loot(X(17.6), Z(19.4), 0); loot(X(8.2), Z(16), 0); loot(X(17.5), Z(10.2), 2);
    /* 검문소: 남쪽과 북동쪽 */
    const by = G.bld({ x: X(1.6), z: Z(24.6), w: 3.4, d: 3.0, n: 1, h: 2.7, wall: 0x8d9268, trim: 0x4a4f36, tex: T.plaster, floor: 0x6f6d66, stair: false, roof: 'shed', roofC: 0x4d5338, rh: 0.35, doors: [{ s: 'e', w: 1.1 }], win: { w: 1.5, h: 0.9, sill: 1.05, gap: 2.3 }, use: 'bare', furnish: false, loot: 0, extras: false, canopy: false, chimney: false });
    const wb = G.indoor(true); tx(T.wood, () => { bx(X(0.35), by.y + 0.75, Z(24.6), 0.6, 0.06, 2.2, 0x5f4a32, false); bx(X(0.35), by.y + 0.81, Z(24.2), 0.3, 0.02, 0.4, 0xd8d2be, false); }); G.indoor(wb); G.solid(X(0.05), X(0.65), by.y, by.y + 0.81, Z(23.5), Z(25.7)); loot(X(1.7), Z(24.2), 0);
    tx(T.steel, () => { const g = ht(X(-1.6), Z(22.2)); bx(X(-1.6), g, Z(22.2), 0.4, 1.05, 0.4, 0xcaa634); for (let i = 0; i < 6; i++) bar([X(-1.6 - i * 0.24), g + 1 + i * 0.86, Z(22.2)], [X(-1.84 - i * 0.24), g + 1.86 + i * 0.86, Z(22.2)], 0.12, i % 2 ? 0xe6e0d2 : 0x24262a); bx(X(-1.15), g + 0.75, Z(22.2), 0.5, 0.35, 0.3, IRON, false); });
    jersey(X(-13), Z(24.6), true); jersey(X(-0.6), Z(28.4), true); bags(X(-13.6), Z(27.6), 3, false);
    for (const [a, b, k] of [[-14.6, 23.6, 1], [-17, 24.4, 0.9], [-19.2, 22.8, 1.05], [-16, 26.6, 1], [5.2, 27.4, 1], [7.6, 26.6, 0.9], [9.8, 27.8, 1.05], [12.4, 25.6, 1], [-22.6, -10.2, 1], [-23.4, -13, 0.9], [-22.4, -17.6, 1.05], [-20, -20.4, 1]]) tooth(X(a), Z(b), k);
    bags(X(16.3), Z(-10.7), 3.4, true); jersey(X(19.6), Z(-11.8), true); jersey(X(16.0), Z(-20.4), true); bags(X(20.8), Z(-22.6), 3, true); loot(X(16), Z(-10.0), 0); loot(X(18.6), Z(-21.6), 0);
    tx(T.steel, () => { const g = ht(X(14.6), Z(-9)); bar([X(14.9), g - 0.2, Z(-10.2)], [X(14.9), g + 2.6, Z(-10.2)], 0.09, IRON); });
    /* 두 번째 그물은 숨은 통로와 교통호를 탑에서 못 보게 가린다. 둥근 철조망은 비탈 밑과 검문소 곁 */
    net(X(12.9), X(18.9), Z(12.6), Z(17.8), 3.2);
    for (const [a, b, l, ax] of [[-21.6, 3.4, 5.5, false], [-21.2, 14, 5, false], [8.8, 24.6, 5, true], [23.6, -8.4, 4.4, false]]) wireCoil(X(a), Z(b), l, ax);
    /* 글씨 */
    sign('제3 갱도', X(-2), Y + 5.1, Z(11.8), 's', 3.6, 0.95, { fg: '#e9e2cc', px: 90 }); sign('제3 갱도', X(-2), Y + 5.1, Z(-2.2), 'n', 3.6, 0.95, { fg: '#e9e2cc', px: 90 });
    sign('통제구역', X(3.15), Y + 2.1, Z(11.8), 's', 1.5, 0.95, { bg: '#d9c070', fg: '#1d1a14', sub: '허가 없이 들어오면 발포함', frame: '#1d1a14' }); sign('높이 3.4 m', X(-6.9), Y + 2.6, Z(11.8), 's', 1.5, 0.5, { bg: '#e6e0d0', fg: '#1d1a14', frame: '#1d1a14' });
    sign('지휘실 ←', X(-5.58), Y + 2.55, Z(4), 'e', 1.5, 0.42, { bg: '#2c3a44', fg: '#e9e2cc' }); sign('→ 금고', X(1.58), Y + 2.55, Z(3.6), 'w', 1.5, 0.42, { bg: '#2c3a44', fg: '#e9e2cc' }); sign('화기 엄금', X(11.98), F + 2.62, Z(3.6), 'w', 1.2, 0.34, { bg: '#d9c070', fg: '#1d1a14' });
    sign('발전실', X(-7.97), Y + 2.62, Z(-11.9), 'e', 1.4, 0.42, { bg: '#2c3a44', fg: '#e9e2cc' }); sign('생활관', X(-8.47), Y + 2.62, Z(15.3), 'e', 1.4, 0.42, { bg: '#2c3a44', fg: '#e9e2cc' });
    sign('정지', X(14.9), ht(X(14.9), Z(-10.2)) + 2.2, Z(-10.26), 'n', 1.2, 0.8, { bg: '#d9c070', fg: '#1d1a14', sub: '신분 확인', board: 0x4a4a40 }); sign('검문소', X(1.6), by.y + 2.45, Z(26.13), 's', 1.4, 0.4, { bg: '#e6e0d0', fg: '#1d1a14' });
    for (const [a, b, s, k] of [[23, 12, 1.1, 'pine'], [25, 18, 1, 'pine'], [-24, -4, 0.8, 'dead'], [-24, 20, 1, 'pine'], [14, -27, 1.05, 'pine'], [-13, -24, 1, 'pine'], [21.5, 14.5, 0.9, 'dead'], [4.6, 24, 0.9, 'dead']]) G.plant(k, X(a), Z(b), s);
    G.carSpots.push({ x: X(0.4), z: Z(17.3), a: -0.34 }, { x: X(24), z: Z(-14), a: 1.99 });
  });

  /* ───────── 북끝 마을 ─────────
     바닷바람을 막느라 집집이 돌담을 두른 섬 북쪽 끝 마을. 큰길이 비스듬히 지나고, 길 북쪽에 급수탑과 낡은 버스가 선 마당이 있다.
     급수탑 밑 펌프장 옥상은 물탱크가 지붕이 되어 주는 전망 자리, 동쪽 끝에는 레이더 기지로 가는 길목 초소 */
  /* 장독, 장작더미, 빨랫줄, 부표 더미, 생선 말리는 덕, 전봇대 */
  const jar = (x, z, s, y) => { const g = y === undefined ? ht(x, z) : y; tx(T.plaster, () => { G.cyl(x, g, z, 0.2 * s, 0.31 * s, 0.38 * s, 8, 0x6b4630); G.cyl(x, g + 0.38 * s, z, 0.31 * s, 0.2 * s, 0.26 * s, 8, 0x5c3a28); G.cyl(x, g + 0.64 * s, z, 0.25 * s, 0.06, 0.09 * s, 8, 0x7a5238); }); G.solid(x - 0.26 * s, x + 0.26 * s, g, g + 0.7 * s, z - 0.26 * s, z + 0.26 * s); };
  const logs = (x, z, alongX, len) => { const g = ht(x, z); tx(T.wood, () => { for (let k = 0; k < 3; k++) for (let i = 0; i < 3 - (k > 1 ? 1 : 0); i++) { const o = (i - 1 + (k > 1 ? 0.5 : 0) + (k === 1 ? 0.12 : 0)) * 0.3, y = g + 0.16 + k * 0.28; tube(alongX ? [x - len / 2, y, z + o] : [x + o, y, z - len / 2], alongX ? [x + len / 2, y, z + o] : [x + o, y, z + len / 2], 0.155, 0.155, 6, (i + k) % 2 ? 0x8a6a48 : 0x73553a, true); } }); G.solid(x - (alongX ? len / 2 : 0.45), x + (alongX ? len / 2 : 0.45), g, g + 0.85, z - (alongX ? 0.45 : len / 2), z + (alongX ? 0.45 : len / 2)); };
  function laundry(x0, z0, x1, z1, cols) {
    const g0 = ht(x0, z0), g1 = ht(x1, z1), r = G.mulberry(Math.round(x0 * 9 + z0) >>> 0), at = (t, d) => [x0 + (x1 - x0) * t, g0 + (g1 - g0) * t + 1.95 - 0.24 * Math.sin(Math.PI * t) - d, z0 + (z1 - z0) * t];
    bar([x0, g0 - 0.2, z0], [x0, g0 + 2.05, z0], 0.08, PLANK); bar([x1, g1 - 0.2, z1], [x1, g1 + 2.05, z1], 0.08, PLANK); for (let i = 0; i < 4; i++) bar(at(i / 4, 0), at((i + 1) / 4, 0), 0.025, 0xd8d2c4);
    let t = 0.1; tx(T.plaster, () => { while (t < 0.82) { const w = 0.09 + r() * 0.07, d = 0.55 + r() * 0.6, c = cols[(r() * cols.length) | 0], p = at(t, d), q = at(t + w, d); p[0] += 0.08; q[2] += 0.1; G.quad(at(t, 0), at(t + w, 0), q, p, c, true); t += w + 0.03 + r() * 0.05; } });
  }
  const buoys = (x, z, n) => { const g = ht(x, z), r = G.mulberry(Math.round(x * 5 + z * 3) >>> 0), C = [0xd87a2a, 0xe6dfcc, 0x2f6f9a, 0xd8b23a]; tx(T.plaster, () => { for (let i = 0; i < n; i++) { const a = x + (r() - 0.5) * 1.3, b = z + (r() - 0.5) * 0.9, y = g + (i > n * 0.6 ? 0.34 : 0), c = C[i % 4], s = 0.2 + r() * 0.05; G.cyl(a, y, b, s * 0.6, s, s * 0.8, 7, c); G.cyl(a, y + s * 0.8, b, s, s * 0.5, s * 0.8, 7, c); } }); };
  const rack = (x, z, alongX, len) => { const g = ht(x, z), p = (u, v, y) => (alongX ? [x + u, g + y, z + v] : [x + v, g + y, z + u]), r = G.mulberry(Math.round(x * 3 + z * 7) >>> 0); for (const u of [-len / 2, len / 2]) { bar(p(u, -0.5, -0.1), p(u, 0, 1.9), 0.08, PLANK); bar(p(u, 0.5, -0.1), p(u, 0, 1.9), 0.08, PLANK); } for (const y of [1.0, 1.45, 1.86]) bar(p(-len / 2 - 0.2, 0, y), p(len / 2 + 0.2, 0, y), 0.06, 0x8a6a48); tx(T.plaster, () => { for (const y of [1.44, 1.85]) for (let u = -len / 2 + 0.3; u < len / 2 - 0.2; u += 0.42) if (r() < 0.8) G.quad(p(u - 0.1, 0.02, y), p(u + 0.1, 0.02, y), p(u + 0.03, 0.05, y - 0.38), p(u - 0.03, 0.05, y - 0.38), r() < 0.5 ? 0xb8a890 : 0x9a8a78, true); }); };
  const pole = (x, z, h) => { const g = ht(x, z); tx(T.concrete, () => G.cyl(x, g - 0.2, z, 0.17, 0.12, h + 0.2, 6, 0xa8a498)); bar([x - 0.7, g + h - 0.5, z], [x + 0.7, g + h - 0.5, z], 0.1, 0x5a4a3a); G.solid(x - 0.13, x + 0.13, g, g + h, z - 0.13, z + 0.13); return [x, g + h - 0.42, z]; };
  const wire = (a, b, o) => { const m = [(a[0] + b[0]) / 2 + o, (a[1] + b[1]) / 2 - 0.9, (a[2] + b[2]) / 2]; bar([a[0] + o, a[1], a[2]], m, 0.035, 0x23262a); bar(m, [b[0] + o, b[1], b[2]], 0.035, 0x23262a); };

  G.on('groundmask', (g, Q, k) => {
    const P = G.poiById.north, R = (a, b, w, d) => g.fillRect(Q(P.x + a), Q(P.z + b), w * k, d * k);
    
    g.filter = 'blur(' + (1.2 * k).toFixed(1) + 'px)'; g.fillStyle = 'rgb(140,0,0)'; R(-20, -6, 13, 6); R(-24, 4, 5, 12); R(24, -8, 9, 13); g.fillStyle = 'rgb(0,0,82)'; R(29, 21, 13, 10); R(-41, 8, 10, 14);
    g.filter = 'none';
  });
  G.place(function () {
    const P = G.poiById.north, Y = P.y, X = (a) => P.x + a, Z = (b) => P.z + b, L0 = G.lootSpots.length;
    slab(X(1.5), Z(-17.6), X(13.5), Z(-6.2), Y + 0.06);
    const WH = 0xfbf5e4, MINT = 0xc6e0d0, SKY = 0xbcd6e2, OCH = 0xecd096, GRAY = 0xd8d4c6, BAS = 0xcfc8ba, NAVY = 0x34566e, SLATE = 0x4a5c66, BRICKR = 0x8a5240, TEAL = 0x3f6e70;
    const HM = [], home = (x, z, w, d, n, doors, o) => { const b = G.bld(Object.assign({ x: X(x), z: Z(z), w: w, d: d, n: n, h: 2.8, doors: doors, use: 'home', loot: 1, win: { w: 1.25, h: 1.15, sill: 0.95, gap: 3.7, sides: (o && o.sides) || 'nsew' }, extras: false }, o)); HM.push([b, (o && o.sides) || 'nsew', doors[0]]); return b; };
    /* 길 북쪽 */
    const shop = home(20.2, -9.8, 8, 9, 2, [{ s: 'w', c: 2.2, w: 1.5 }, { s: 's', c: -2.2, w: 1.1 }], { wall: WH, base: 0xc9b48a, trim: 0x7a5a3e, shop: 'w', stair: 'ne', use: ['shop', 'home'], roofC: 0x6a6860, h: 3 });
    const hall_ = home(7.6, -24.2, 10, 7.4, 3, [{ s: 's', c: 1.2, w: 1.7 }, { s: 'e', c: 1.6, w: 1.1 }], { wall: MINT, base: 0x9fb0a6, trim: 0x54605a, use: ['office', 'home', 'home'], h: 3, roofC: 0x5a6360, sides: 'sw' });
    home(-10.6, -24.6, 8, 7, 2, [{ s: 's', c: 1.0 }, { s: 'e', c: 1.9, w: 1.1 }], { wall: SKY, base: BAS, tex: T.plaster, trim: 0xe0dccf, roof: 'gable', roofC: NAVY, sides: 'swe' });
    home(-23, -26, 7, 6.6, 1, [{ s: 's' }, { s: 'w', c: 1.2, w: 1.1 }], { wall: WH, base: 0xc4beb0, trim: 0x5a4a3a, roof: 'gable', roofC: BRICKR, sides: 'nse' });
    home(20.6, -23.6, 7.4, 7, 2, [{ s: 's', c: -1.4 }, { s: 'e', c: 1.6, w: 1.1 }], { wall: OCH, trim: 0x6d5a3e, roof: 'gable', roofC: TEAL, sides: 'nsw' });
    home(31.4, -15, 7, 8, 1, [{ s: 'w', c: 1.6 }, { s: 's', w: 1.2 }], { wall: WH, base: 0xc4beb0, trim: 0x4f6a78, roof: 'gable', roofC: SLATE, sides: 'wse' });
    /* 길 남쪽 */
    home(-28, -3.4, 7, 8, 2, [{ s: 'e', c: 1.6 }, { s: 'n', c: 1.5, w: 1.1 }], { wall: GRAY, trim: 0x5f6a6e, roof: 'gable', roofC: NAVY, stair: 'sw', sides: 'new' });
    const wk = G.bld({ x: X(-13.6), z: Z(2.6), w: 10.6, d: 8, n: 1, h: 4.2, wall: 0x9fb0b4, base: 0x9fb0b4, trim: 0x4f5a5e, tex: T.ribbed, stair: false, roof: 'shed', roofC: 0x5f6a6e, rh: 1.1, doors: [{ s: 'n', c: -1.6, w: 3.4, h: 3.1 }, { s: 's', c: 3.2, w: 1.2 }], win: { w: 1.6, h: 0.9, sill: 1.9, gap: 3.4 }, use: 'work', loot: 1, canopy: false });
    const ns = G.bld({ x: X(-27.4), z: Z(11.6), w: 6.4, d: 10, n: 1, h: 3.4, wall: 0x9a7a54, trim: 0x5a4632, tex: T.wood, floor: 0x7a6a52, stair: false, roof: 'gable', roofC: 0x5a5648, doors: [{ s: 'e', c: 0, w: 3, h: 2.7 }, { s: 'n', w: 1.2 }], win: { w: 1.1, h: 0.8, sill: 1.5, gap: 3.4, sides: 'wse' }, use: 'boat', loot: 1, canopy: false });
    home(1.2, 8.6, 8, 7, 2, [{ s: 'n', c: 2.4, w: 1.3 }, { s: 'e', c: -1.8, w: 1.1 }], { wall: WH, base: BAS, trim: 0x3f6078, roofC: 0x7a8a8a, stair: 'sw', sides: 'new' });
    home(13, 14.4, 7, 7.6, 1, [{ s: 'w', c: 1.2 }, { s: 'n', w: 1.2 }], { wall: SKY, base: 0xc4beb0, trim: 0xe0dccf, roof: 'gable', roofC: BRICKR, tex: T.stone, sides: 'nse' });
    const t = home(24, 21.6, 8, 7, 2, [{ s: 'n', c: -2.2 }, { s: 'e', c: 0.8, f: 1, w: 1.2 }, { s: 'w', c: 1.4, w: 1.1 }], { wall: OCH, base: GRAY, trim: 0x6d5a3e, roof: 'gable', roofC: SLATE, stair: 'sw', sides: 'nws' });
    const mt = home(-12.4, 17.6, 8, 7.4, 3, [{ s: 'n', c: 2.4 }, { s: 'e', c: 1.2, w: 1.1 }], { wall: MINT, base: GRAY, trim: 0x54605a, roofC: 0x5a6360, stair: 'sw', sides: 'ns' });
    home(1.6, 24, 8, 6.6, 1, [{ s: 'n', c: -1 }, { s: 'e', c: 1, w: 1.1 }], { wall: WH, base: 0xc4beb0, trim: 0x5a4a3a, roof: 'gable', roofC: TEAL, tex: T.stone, sides: 'nsw' });
    /* 둘째 층으로 바로 올라가는 바깥 돌층계와 돌 곳간 지붕의 옥상 마당 */
    G.plat(t.x1 + 1.7, Z(20.8), 3.4, 6, t.y + 2.8, 0x8a857c, T.stone); tx(T.stone, () => G.steps(t.x1 + 2.3, Z(27.9), 'n', ht(t.x1 + 2.3, Z(27.9)), t.y + 2.8, 1.5, 0xb4aca0)); jar(t.x1 + 2.7, Z(18.5), 0.9, t.y + 2.8); jar(t.x1 + 2.0, Z(18.4), 0.7, t.y + 2.8); G.footprints.push({ x0: t.x1, x1: t.x1 + 3.4, z0: Z(17.8), z1: Z(28) }); loot(t.x1 + 1.4, Z(22.4));

    /* 급수탑: 두 층 펌프장 위에 강철 다리로 받친 물탱크 */
    const w = G.bld({ x: X(-4.2), z: Z(-14.6), w: 6.2, d: 5.4, n: 2, h: 3, wall: 0xe0d9c6, base: 0xc4bdac, trim: 0x7d7a70, tex: T.stone, doors: [{ s: 's', c: 1.4, w: 1.2 }, { s: 'e', c: 0.9, w: 1.1 }], win: { w: 0.9, h: 1.2, sill: 1.0, gap: 2.6, sides: 'sw' }, use: ['work', 'store'], loot: 1, tier: 2, extras: false, roofC: 0x6a675e, pentC: 0x9a9586 });
    const tk = w.top + 3.5, cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2;
    tx(T.steel, () => {
      const L = [[-2.85, -2.45], [2.85, -2.45], [2.85, 2.45], [-2.85, 2.45]], k = 0.72;
      L.forEach((p, i) => { const q = L[(i + 1) % 4], a = [cx + p[0], w.top, cz + p[1]], b = [cx + p[0] * k, tk, cz + p[1] * k], a2 = [cx + q[0], w.top, cz + q[1]], b2 = [cx + q[0] * k, tk, cz + q[1] * k]; bar(a, b, 0.24, 0x8fa2aa); bar(a, b2, 0.09, 0x8fa2aa); bar(a2, b, 0.09, 0x8fa2aa); G.solid(a[0] - 0.1, a[0] + 0.1, w.top, tk, a[2] - 0.1, a[2] + 0.1); });
      G.cyl(cx, tk, cz, 2.75, 2.75, 0.18, 12, 0x6f7f86); G.cyl(cx, tk + 0.18, cz, 2.3, 2.3, 3.5, 12, 0xbccfd4); for (const y of [0.9, 2.1, 3.3]) G.cyl(cx, tk + y, cz, 2.36, 2.36, 0.1, 12, 0x7f929a);
      G.cyl(cx, tk + 3.68, cz, 2.65, 0.25, 1.15, 12, NAVY); G.cyl(cx, tk + 4.8, cz, 0.12, 0.1, 0.7, 6, 0x5f6e76); tx(T.plaster, () => G.ceil(cx, tk, cz, 3.9, 3.9, 0x7f8c92)); G.solid(cx - 2.3, cx + 2.3, tk, tk + 3.8, cz - 2.3, cz + 2.3);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, b = ((i + 1) / 12) * 6.283, p = (q, y) => [cx + Math.cos(q) * 2.68, tk + y, cz + Math.sin(q) * 2.68]; bar(p(a, 0.15), p(a, 1.05), 0.05, 0x6f7f86); bar(p(a, 1.05), p(b, 1.05), 0.05, 0x6f7f86); }
      G.cyl(cx + 1.2, w.top, cz + 1.4, 0.13, 0.13, 3.5, 6, 0x8fa2aa); bar([cx + 2.42, w.top + 0.5, cz + 0.3], [cx + 2.42, tk + 3.6, cz + 0.3], 0.05, 0x5f6e76); bar([cx + 2.42, w.top + 0.5, cz - 0.1], [cx + 2.42, tk + 3.6, cz - 0.1], 0.05, 0x5f6e76);
    });
    for (const q of ['s', 'n']) sign('북끝', cx, tk + 2.0, cz + (q === 's' ? 2.44 : -2.44), q, 2.0, 1.0, { fg: '#23475c', px: 110 });
    bags(cx - 0.6, w.z1 - 0.6, 2.6, true, 3, w.top); loot(cx + 1.7, cz + 1.0, 2, w.top);

    /* 마당: 바퀴가 주저앉은 버스(안에 들어갈 수 있다), 정자, 느티나무와 걸터앉는 돌단 */
    const bz = Z(-13.4), bx0 = X(4.2), bl = 8.6, by = ht(X(8.5), bz), B1 = 0x2f6f86, B2 = 0xe0dac8, bf = by + 0.34;
    tx(T.plaster, () => {
      bx(bx0 + bl / 2, by + 0.12, bz, bl, 0.22, 2.4, 0x3a4044, false); G.decks.push({ x0: bx0 + 0.1, x1: bx0 + bl - 0.1, z0: bz - 1.15, z1: bz + 1.15, y: bf }); G.solid(bx0, bx0 + bl, by, bf, bz - 1.2, bz + 1.2);
      const side = (z, cuts) => { let u = 0; for (const q of cuts.concat([[bl, bl]])) { if (q[0] > u) { bx(bx0 + (u + q[0]) / 2, bf, z, q[0] - u, 0.5, 0.09, B1); bx(bx0 + (u + q[0]) / 2, bf + 0.5, z, q[0] - u, 0.42, 0.09, B2); } u = q[1]; } };
      side(bz - 1.2, []); side(bz + 1.2, [[0.9, 1.95], [5.7, 6.75]]);
      for (const x of [bx0, bx0 + bl]) { bx(x, bf, bz, 0.09, 0.95, 2.4, x === bx0 ? B1 : B2); bx(x, bf + 2.0, bz, 0.09, 0.42, 2.4, B2); }
      for (const z of [bz - 1.2, bz + 1.2]) { for (const u of [0.05, 0.9, 1.95, 3.2, 4.45, 5.7, 6.75, 7.7, bl - 0.05]) bx(bx0 + u, bf + 0.9, z, 0.1, 1.2, 0.1, B2, false); bx(bx0 + bl / 2, bf + 2.0, z, bl, 0.42, 0.1, B2); }
      bx(bx0 + bl / 2, bf + 2.4, bz, bl + 0.1, 0.12, 2.5, B2); G.ceil(bx0 + bl / 2, bf + 2.38, bz, bl, 2.4, 0xb8b4a4); bx(bx0 + 5.4, bf + 2.52, bz, 1.4, 0.22, 1.1, 0xb8b4a4, false);
      for (const u of [1.5, 6.3]) if (u) for (const s of [-1, 1]) if (s < 0 || u > 9) tube([bx0 + u + 0.7, by + 0.3, bz + s * 1.0], [bx0 + u + 0.7, by + 0.3, bz + s * 1.25], 0.44, 0.44, 9, 0x2a2c30, true);
      for (const u of [2.7, 7.3]) tube([bx0 + u, by + 0.3, bz + 1.0], [bx0 + u, by + 0.3, bz + 1.25], 0.44, 0.44, 9, 0x2a2c30, true);
      const ins = G.indoor(true); for (const u of [2.9, 3.9, 4.9, 7.3, 8.1]) for (const s of u > 7 ? [-1, 1] : [-1]) { bx(bx0 + u, bf + 0.3, bz + s * 0.75, 0.42, 0.12, 0.8, 0x3f6a7a, false); bx(bx0 + u + 0.22, bf + 0.35, bz + s * 0.75, 0.1, 0.6, 0.8, 0x3f6a7a, false); G.solid(bx0 + u - 0.22, bx0 + u + 0.27, bf, bf + 0.9, bz + s * 0.75 - 0.4, bz + s * 0.75 + 0.4); } bx(bx0 + 0.55, bf + 0.75, bz - 0.55, 0.4, 0.12, 0.5, 0x2a2c30, false); bar([bx0 + 0.6, bf, bz - 0.55], [bx0 + 0.6, bf + 0.8, bz - 0.55], 0.06, IRON); G.indoor(ins);
    });
    loot(bx0 + 4.2, bz + 0.45, 2); G.footprints.push({ x0: bx0, x1: bx0 + bl, z0: bz - 1.25, z1: bz + 1.25 }); sign('북끝 ↔ 장터', bx0, bf + 2.21, bz, 'w', 1.7, 0.34, { bg: '#1d2226', fg: '#e8d9a0', px: 150 }); sign('섬돌이 버스', bx0 + 4.0, bf + 0.72, bz - 1.25, 'n', 2.4, 0.4, { fg: '#23475c' }); ashPile(bx0 + 7.8, bz - 1.7, 1.1, 0.3);
    /* 정자 */
    const jx = X(11.0), jz = Z(-6.9), jy = ht(jx, jz) + 0.42;
    G.plat(jx, jz, 3.6, 3.2, jy, 0x8a6a48, T.wood); G.footprints.push({ x0: jx - 1.8, x1: jx + 1.8, z0: jz - 1.6, z1: jz + 1.6 });
    for (const [a, b] of [[-1.55, -1.35], [1.55, -1.35], [-1.55, 1.35], [1.55, 1.35]]) { tx(T.wood, () => G.cyl(jx + a, jy, jz + b, 0.11, 0.11, 2.3, 6, 0x7a4a34)); G.solid(jx + a - 0.1, jx + a + 0.1, jy, jy + 2.3, jz + b - 0.1, jz + b + 0.1); }
    tx(T.roof, () => { const e = jy + 2.25, q = [[-2.4, -2.2], [2.4, -2.2], [2.4, 2.2], [-2.4, 2.2]]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], n = [a[0] + b[0], a[1] + b[1]]; face([jx + a[0], e, jz + a[1]], [jx + b[0], e, jz + b[1]], [jx + b[0] * 0.1, e + 1.25, jz + b[1] * 0.1], [jx + a[0] * 0.1, e + 1.25, jz + a[1] * 0.1], i % 2 ? SLATE : 0x43545e, n[0], 2, n[1]); } G.solid(jx - 2.2, jx + 2.2, e, e + 0.45, jz - 2, jz + 2); G.solid(jx - 1.2, jx + 1.2, e + 0.45, e + 1.0, jz - 1.1, jz + 1.1); });
    tx(T.wood, () => G.ceil(jx, jy + 2.24, jz, 4.8, 4.4, 0x9a7a54));
    G.plant('broad', X(2.6), Z(-10), 1.45); tx(T.stone, () => { for (const [a, b, sx, sz] of [[0, -1.2, 2.8, 0.4], [0, 1.2, 2.8, 0.4], [-1.2, 0, 0.4, 2], [1.2, 0, 0.4, 2]]) bx(X(2.6 + a), ht(X(2.6), Z(-10)) - 0.1, Z(-10 + b), sx, 0.55, sz, 0x7d7870); });

    /* 돌담: 북쪽은 사람 키만큼, 골목 쪽은 가슴 높이 */
    const S = (x, z, len, ax, h) => dry(X(x), Z(z), len, ax, h || 1.25);
    S(-27.5, -31.4, 14, true, 1.75); S(-10.5, -31.2, 10, true, 1.8); S(3, -30, 11, true, 1.7); S(17, -29.6, 12, true, 1.75);
    S(-28.4, -31, 8, false, 1.5); S(-28.2, -21.4, 3.8, true); S(-21.4, -21.4, 4, true); S(-17.4, -31, 9.6, false, 1.45); S(-15.6, -18.4, 4.6, true); S(-9.0, -18.4, 1.6, true);
    S(0.4, -29.6, 9, false, 1.5); S(15.2, -29, 6.4, false, 1.4); S(26, -28.8, 9, false, 1.5); S(15.2, -18.6, 2.6, true); S(20.6, -18.6, 5.4, true); S(27.2, -19.8, 8.6, true, 1.4); S(35.8, -19.4, 10, false, 1.4); S(27, -9.4, 3, true); S(32.6, -9.4, 3.2, true);
    S(-32.4, -9.2, 6, true); S(-32.8, -9, 8.6, false, 1.5); S(-32.4, 1.6, 6.8, true); S(-20.8, -1, 6, false); S(-20.8, 8, 9, false); S(-19.8, 11.2, 7, true); S(-17.8, 14.6, 8, false); S(-17.8, 23, 11.6, true, 1.4);
    S(-4.6, 2.8, 5.6, true); S(-5, 3, 6, false); S(-5, 11.6, 5.6, false); S(-4.4, 14.6, 4, true); S(7.4, 7.6, 7, false); S(8, 20.4, 4, true); S(-4, 19.2, 3.4, true); S(1.8, 19.2, 5.6, true); S(-4.2, 19.4, 9, false, 1.4); S(-4, 28.8, 12, true, 1.4); S(17.6, 9.4, 4, false); S(17.8, 16.4, 9.6, false); S(18, 26.8, 8, true);

    /* 돌기둥 대문 넷과 마을 양쪽 어귀의 돌탑 */
    poleGate(X(-22.9), Z(-21.4), 2.7, true); poleGate(X(-10.0), Z(-18.4), 1.9, true); poleGate(X(19.2), Z(-18.6), 2.5, true); poleGate(X(31.3), Z(-9.4), 2.3, true); cairn(X(-37), Z(-27), 1.7, 2.9); cairn(X(45.5), Z(20.5), 1.6, 2.6);
    /* 살림의 흔적 */
    for (const [a, b, s] of [[-14.9, -21.3, 1], [-15.4, -22.1, 0.8], [-15.6, -21.2, 1.1], [-7.4, 9.6, 1], [-7.9, 10.4, 0.85], [-8.3, 9.5, 1.05], [15.8, 9.6, 0.9], [15.2, 9.3, 0.7]]) jar(X(a), Z(b), s);
    logs(X(-24.6), Z(-20.4), true, 2.2); logs(X(4.4), Z(18.2), true, 2.4); logs(X(29.9), Z(-8), true, 2.4);
    laundry(X(-5.4), Z(-20.6), X(-1.2), Z(-20.2), [0xe4dfd0, 0x2f6f9a, 0xd8b23a, 0xe4dfd0]); laundry(X(-14.6), Z(12.6), X(-8.8), Z(12.9), [0xe4dfd0, 0x8a4a3a, 0x3f6078]); laundry(X(9), Z(20.0), X(14.2), Z(19.7), [0xe4dfd0, 0x2f6f9a, 0xb8a890]);
    buoys(X(-22.6), Z(7.4), 6); buoys(X(-22.9), Z(15.4), 4); rack(X(-22.4), Z(19.2), true, 4.2); rack(X(-27.4), Z(19.6), true, 4); boxAt(X(-23.2), Y, Z(9.8), 1.0, 0x6a7f8a); boxAt(X(-23.0), Y, Z(14.0), 0.9, 0x8a6a3a);
    tx(T.plaster, () => { const g = ht(X(-28), Z(24.4)); bx(X(-28), g + 0.35, Z(24.4), 1.5, 0.12, 4.4, 0x7a6a52, false); for (const s of [-1, 1]) { G.quad([X(-28 + s * 0.75), g + 0.4, Z(22.4)], [X(-28 + s * 0.75), g + 0.4, Z(26.2)], [X(-28 + s * 1.0), g + 1.0, Z(26.4)], [X(-28 + s * 1.0), g + 1.0, Z(22.2)], 0x3f7f9a, true); G.quad([X(-28 + s * 0.75), g + 0.4, Z(22.4)], [X(-28 + s * 1.0), g + 1.0, Z(22.2)], [X(-28), g + 1.15, Z(20.9)], [X(-28), g + 0.5, Z(21.5)], 0x3f7f9a, true); } G.quad([X(-28.75), g + 0.4, Z(26.2)], [X(-27.25), g + 0.4, Z(26.2)], [X(-27), g + 1, Z(26.4)], [X(-29), g + 1, Z(26.4)], 0xe0dac8, true); for (const z of [22.8, 25.4]) bx(X(-28), g, Z(z), 1.9, 0.36, 0.25, PLANK, false); G.solid(X(-28.9), X(-27.1), g, g + 1.0, Z(21.4), Z(26.4)); });      // 뭍에 올려 둔 거룻배
    /* 공업사 앞: 드럼통, 타이어, 정비대 */
    for (const [a, b, q] of [[-7.9, -2.7, 0x7a5a34], [-7.3, -2.3, 0x4a6a8a], [-20.0, 3.6, 0x4a6a8a]]) drum(X(a), Z(b), q);
    tx(T.dirt, () => { for (const [a, b, n] of [[-17.9, -2.4, 4], [-18.7, -2.0, 3], [-18.3, -3.1, 2]]) { const g = ht(X(a), Z(b)); for (let i = 0; i < n; i++) G.cyl(X(a) + (i % 2) * 0.06, g + i * 0.23, Z(b), 0.36, 0.36, 0.21, 9, i % 2 ? 0x2c2e32 : 0x36383c); G.solid(X(a) - 0.3, X(a) + 0.3, g, g + n * 0.23, Z(b) - 0.3, Z(b) + 0.3); } });
    tx(T.steel, () => { const g = Y; for (const z of [-3.5, -2.4]) bx(X(-10), g, Z(z), 2.8, 0.42, 0.42, 0xcaa634); });
    /* 길가: 경운기 짐수레, 고기 상자, 화분, 낮은 담 — 길을 건너는 사람이 몸을 숨길 것들 */
    const cg = ht(X(1.7 + -24), Z(-10.4)); tx(T.steel, () => { bx(X(1.7 + -24), cg + 0.5, Z(-9.6), 2.9, 0.14, 1.5, 0x3f7f9a, false); for (const s of [-1, 1]) bx(X(1.7 + -24), cg + 0.64, Z(-9.6 + s * 0.73), 2.9, 0.42, 0.06, 0x3f7f9a, false); bx(X(1.7 + -22.58), cg + 0.64, Z(-9.6), 0.06, 0.42, 1.5, 0x3f7f9a, false); bx(X(1.7 + -26.7), cg + 0.45, Z(-9.6), 0.9, 0.62, 0.6, 0xc85a2a, false); for (const [a, r] of [[-23.6, 0.36], [-26.7, 0.42]]) bar([X(1.7 + a), cg + r, Z(-10.4)], [X(1.7 + a), cg + r, Z(-8.8)], 0.09, IRON); bx(X(1.7 - 23.6), cg + 0.36, Z(-9.6), 0.3, 0.16, 0.9, IRON, false); bar([X(1.7 + -26.4), cg + 0.6, Z(-9.6)], [X(1.7 + -25.3), cg + 0.55, Z(-9.6)], 0.08, IRON); bar([X(1.7 + -26.4), cg + 1.0, Z(-9.95)], [X(1.7 + -25.6), cg + 1.15, Z(-10.0)], 0.05, IRON); bar([X(1.7 + -26.4), cg + 1.0, Z(-9.25)], [X(1.7 + -25.6), cg + 1.15, Z(-9.2)], 0.05, IRON); for (const [a, s, r] of [[-23.6, 0.86, 0.36], [-23.6, -0.86, 0.36], [-26.7, 0.42, 0.42], [-26.7, -0.42, 0.42]]) tube([X(1.7 + a), cg + r, Z(-9.6 + s - 0.1)], [X(1.7 + a), cg + r, Z(-9.6 + s + 0.1)], r, r, 8, 0x2a2c30, true); }); G.solid(X(1.7 + -25.45), X(1.7 + -22.5), cg + 0.3, cg + 1.05, Z(-10.4), Z(-8.8)); G.solid(X(1.7 + -27.2), X(1.7 + -26.2), cg, cg + 1.05, Z(-9.95), Z(-9.25));
    tx(T.plaster, () => { for (const [a, b, n] of [[5.2, 3.4, 3], [6.1, 3.7, 2], [-8.6, -16.4, 3], [28.8, 1.8, 2]]) { const g = ht(X(a), Z(b)); for (let i = 0; i < n; i++) bx(X(a) + (i % 2) * 0.05, g + i * 0.33, Z(b), 0.82, 0.31, 0.56, i % 2 ? 0x3f7fb0 : 0xd87a2a, false); G.solid(X(a) - 0.42, X(a) + 0.45, g, g + n * 0.33, Z(b) - 0.28, Z(b) + 0.28); } });
    S(-8.2, -0.8, 3.4, true, 0.95); S(8.2, 5.4, 3.2, true, 0.95); S(28.2, -0.8, 3.4, true, 1.0); S(17.4, 13.6, 2.4, true, 1.05);
    for (const [a, b] of [[14.4, -4.6], [16.0, -4.6], [2.2, -19.2], [4.2, -19.2]]) { tx(T.concrete, () => bx(X(a), Y - 0.05, Z(b), 1.0, 0.55, 0.6, 0xb0a898)); G.plant('flower', X(a), Z(b), 0.6); }
    /* 파란 물통, 가스통, 우체통, 의자 */
    tx(T.plaster, () => { for (const [q, a, b] of [[shop, 1.6, 2.6], [hall_, 2.4, -1.6]]) { G.cyl((q.x0 + q.x1) / 2 + a, q.top, (q.z0 + q.z1) / 2 + b, 0.75, 0.8, 1.3, 10, 0x3f7fb0); G.cyl((q.x0 + q.x1) / 2 + a, q.top + 1.3, (q.z0 + q.z1) / 2 + b, 0.8, 0.25, 0.22, 10, 0x35709c); G.solid((q.x0 + q.x1) / 2 + a - 0.65, (q.x0 + q.x1) / 2 + a + 0.65, q.top, q.top + 1.4, (q.z0 + q.z1) / 2 + b - 0.65, (q.z0 + q.z1) / 2 + b + 0.65); } for (const [a, b] of [[25.0, -13.2], [-6.0, -21.6], [-17.0, 13.6]]) { G.cyl(X(a), Y, Z(b), 0.19, 0.19, 1.05, 8, 0xb8b4a4); G.cyl(X(a), Y + 1.05, Z(b), 0.19, 0.06, 0.2, 8, 0xb8b4a4); } });
    tx(T.wood, () => { bx(X(14.9), Y + 0.38, Z(-10.2), 0.5, 0.08, 2.0, 0x8a6a48); for (const d of [-0.8, 0.8]) bx(X(14.9), Y, Z(-10.2 + d), 0.4, 0.38, 0.1, 0x6a4e34, false); bx(X(15.2), Y, Z(-13.6), 0.9, 1.0, 1.3, 0xd87a2a); bx(X(14.74), Y + 0.45, Z(-13.6), 0.02, 0.4, 1.0, 0xe4dfd0, false); });      // 가게 앞 걸상과 얼음통
    G.quad([X(16.2), Y + 2.75, Z(-14)], [X(16.2), Y + 2.75, Z(-5.6)], [X(14.6), Y + 2.35, Z(-5.6)], [X(14.6), Y + 2.35, Z(-14)], 0x3f7f9a, true); for (const b of [-13.9, -5.7]) bar([X(14.7), Y, Z(b)], [X(14.7), Y + 2.4, Z(b)], 0.07, IRON);      // 차양
    /* 초소: 옥상까지 바깥 층계가 난 작은 콘크리트 막사 */
    const gp = G.bld({ x: X(38), z: Z(2.4), w: 4.6, d: 3.8, n: 1, h: 2.8, wall: 0x8d9a6e, trim: 0x4f5a3c, tex: T.concrete, floor: 0x6f6d66, stair: false, parapet: 0, roofC: 0x6d7156, doors: [{ s: 's', c: -0.8, w: 1.1 }], win: { w: 1.6, h: 0.8, sill: 1.1, gap: 3, sides: 'ew' }, use: 'barracks', loot: 1, tier: 2, extras: false });
    G.steps(X(34.9), Z(-0.1), 'e', ht(X(34.9), Z(-0.1)), gp.top, 1.2, 0x9a968a); G.plat(X(40.0), Z(-0.1), 1.9, 1.2, gp.top, 0x9a968a); for (const [a, b, l, ax] of [[38, 4.0, 4.2, true], [40.1, 3.1, 2.2, false], [35.9, 2.6, 3.2, false]]) bags(X(a), Z(b), l, ax, 3, gp.top); loot(X(42.2), Z(2.6), 2);
    tx(T.steel, () => { bar([X(36), gp.top, Z(0.8)], [X(36), gp.top + 4.6, Z(0.8)], 0.09, 0xc8ccc8); G.quad([X(36), gp.top + 4.5, Z(0.8)], [X(37.6), gp.top + 4.3, Z(1.0)], [X(37.5), gp.top + 3.4, Z(0.9)], [X(36), gp.top + 3.5, Z(0.8)], 0x2f5d8a, true); });
    jersey(X(32.2), Z(2.6), false); jersey(X(42), Z(7.8), true); bags(X(34.2), Z(20.4), 3, true); tooth(X(44.6), Z(5.4), 0.9); tooth(X(37.4), Z(17.4), 0.9);
    tx(T.steel, () => { const g = ht(X(35), Z(5.4)); bx(X(35), g, Z(5.4), 0.35, 1.0, 0.35, 0xcaa634); for (let i = 0; i < 5; i++) bar([X(35) + i * 0.2, g + 0.95 + i * 0.85, Z(5.5)], [X(35.2) + i * 0.2, g + 1.8 + i * 0.85, Z(5.5)], 0.1, i % 2 ? 0x24262a : 0xe6e0d2); });
    /* 정류장 팻말, 나무에 묶은 소원 천, 말리는 그물, 가게 앞 귤 상자 */
    bar([X(5), Y - 0.2, Z(-6.9)], [X(5), Y + 2.6, Z(-6.9)], 0.09, IRON); for (const q of ['s', 'n']) sign('북끝 정류장', X(5), Y + 2.25, Z(-6.9) + (q === 's' ? 0.03 : -0.03), q, 1.3, 0.62, { bg: '#2f5a72', fg: '#f0e8d0', sub: '장터 · 등대 · 항구', frame: '#f0e8d0' });
    tx(T.plaster, () => { for (let i = 0; i < 11; i++) { const a = i * 0.571, e = 0.95 + (i % 3) * 0.35, x = X(2.6) + Math.cos(a) * e, z = Z(-10) + Math.sin(a) * e, y = Y + 2.75 + (i % 4) * 0.16, w = 0.09, d = 0.7 + (i % 3) * 0.25; G.quad([x - Math.sin(a) * w, y, z + Math.cos(a) * w], [x + Math.sin(a) * w, y, z - Math.cos(a) * w], [x + Math.sin(a) * w * 1.3 + 0.06, y - d, z - Math.cos(a) * w], [x - Math.sin(a) * w * 0.7 + 0.06, y - d, z + Math.cos(a) * w], [0xe9e2cf, 0x2f6f9a, 0xe2b04a][i % 3], true); } });
    { const g = ht(X(-23.5), Z(27)); for (const a of [-26.1, -23.5, -20.9]) bar([X(a), g - 0.3, Z(27)], [X(a), g + 2.1, Z(27)], 0.09, PLANK); for (const a of [-24.8, -22.2]) sign('', X(a), g + 1.25, Z(27), 's', 2.5, 1.6, { draw: mesh_(a < -23 ? '#3f7f8a' : '#c8b48a'), px: 90, clean: true }); G.solid(X(-26.1), X(-20.9), g, g + 1.9, Z(26.96), Z(27.04)); }
    tx(T.wood, () => { for (const b of [-12.35, -11.55]) { bx(X(15.55), Y + 0.12, Z(b), 0.62, 0.42, 0.7, 0x9a7a54, false); bx(X(15.55), Y, Z(b), 0.5, 0.12, 0.6, 0x6a4e34, false); } }); tx(T.plaster, () => { for (const b of [-12.35, -11.55]) for (let i = 0; i < 6; i++) G.cyl(X(15.4 + (i % 2) * 0.28), Y + 0.5, Z(b - 0.22 + (i >> 1) * 0.22), 0.11, 0.07, 0.13, 6, b < -12 ? 0xe08a2a : 0xe2b84a); });
    /* 집집의 문패와, 창 없는 벽에 기대거나 걸어 둔 것들: 사다리 / 그물과 부표 / 계량기와 전선관, 가스통 */
    HM.forEach((q, i) => {
      const b = q[0], d = q[2], ns = d.s === 'n' || d.s === 's', c = (d.c || 0) - (d.w || 1.4) / 2 - 0.42, mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2;
      sign('북끝길 ' + (i * 2 + 1), ns ? mx + c : d.s === 'w' ? b.x0 - 0.01 : b.x1 + 0.01, b.y + 1.72, ns ? (d.s === 'n' ? b.z0 - 0.01 : b.z1 + 0.01) : mz + c, d.s, 0.46, 0.2, { bg: '#2f5a72', fg: '#f0e8d0', px: 190, clean: true });
      for (const w of 'nsew') {
        if (q[1].indexOf(w) >= 0 || b === hall_ && w === 'e' || b === mt && w === 'w') continue;
        const wn = w === 'n' || w === 's', sg = w === 'n' || w === 'w' ? -1 : 1, f = w === 'n' ? b.z0 : w === 's' ? b.z1 : w === 'w' ? b.x0 : b.x1, L = wn ? b.x1 - b.x0 : b.z1 - b.z0, u = -L * 0.24, W = (a, o, y) => (wn ? [mx + a, y, f + sg * o] : [f + sg * o, y, mz + a]), gy = (a, o) => { const p = W(a, o, 0); return ht(p[0], p[2]); };
        if (i % 3 === 0) { const g = gy(u, 0.95); for (const e of [-0.24, 0.24]) bar(W(u + e, 0.95, g), W(u + e, 0.1, g + 3), 0.08, 0x8a6a48); for (let k = 1; k < 7; k++) { const t = k / 7.2; bar(W(u - 0.24, 0.95 - 0.85 * t, g + 3 * t), W(u + 0.24, 0.95 - 0.85 * t, g + 3 * t), 0.05, 0x73553a); } }
        else if (i % 3 === 1) { const p = W(u, 0.05, b.y + 1.75); sign('', p[0], p[1], p[2], w, 2.0, 1.2, { draw: mesh_('#5a7f86'), px: 80, clean: true }); tx(T.plaster, () => { for (let k = 0; k < 4; k++) { const e = W(u - 0.7 + k * 0.46, 0.16, b.y + 1.02 + (k % 2) * 0.26); G.cyl(e[0], e[1], e[2], 0.09, 0.15, 0.14, 7, [0xd87a2a, 0xe6dfcc, 0xd8b23a][k % 3]); G.cyl(e[0], e[1] + 0.14, e[2], 0.15, 0.07, 0.13, 7, [0xd87a2a, 0xe6dfcc, 0xd8b23a][k % 3]); } }); }
        else { const p = W(u, 0.1, b.y + 1.35), z = (h, s2, o) => (wn ? [s2, h, o] : [o, h, s2]), m = z(0.5, 0.36, 0.2), q2 = z(2.4, 0.05, 0.05), t = W(u + 0.1, 0.05, b.y + 2.8); tx(T.plaster, () => { G.box(p[0], p[1], p[2], m[0], m[1], m[2], 0xb8b8ae, false); G.box(t[0], t[1], t[2], q2[0], q2[1], q2[2], 0x6a6e70, false); for (const e of [0.62, 1.05]) { const c2 = W(u + e, 0.3, 0), g = gy(u + e, 0.3); G.cyl(c2[0], g, c2[2], 0.18, 0.18, 0.95, 8, e < 1 ? 0x8a9298 : 0xd8b23a); G.cyl(c2[0], g + 0.95, c2[2], 0.18, 0.07, 0.16, 8, 0x5f666a); } }); }
      }
    });
    /* 전봇대와 전깃줄 */
    const E = [[-31, -22.4], [-14.6, -15.8], [-0.4, -9.6], [16.4, -2.0], [30.2, 3.2], [43.4, 8.6]].map((q) => pole(X(q[0]), Z(q[1]), 6.6)); for (let i = 0; i < E.length - 1; i++) for (const o of [-0.6, 0.6]) wire(E[i], E[i + 1], o);
    for (const i of [2, 4]) { const q = E[i]; tx(T.steel, () => { bar([q[0], q[1] - 1.2, q[2]], [q[0] + 0.3, q[1] - 0.9, q[2] + 1.4], 0.07, IRON); bx(q[0] + 0.3, q[1] - 1.02, q[2] + 1.5, 0.3, 0.12, 0.6, 0xd8d2c0, false); }); }
    /* 간판 */
    sign('북끝상회', shop.x0 - 0.05, Y + 3.18, Z(-9.8), 'w', 4.2, 0.72, { bg: '#2f5a72', fg: '#f0e8d0', board: 0x5a4632 }); sign('담배 · 라면 · 낚시', shop.x0 - 0.01, Y + 2.62, Z(-12.7), 'w', 1.7, 0.3, { bg: '#e8dfc4', fg: '#3a3222' });
    sign('북끝 마을회관', X(7.6), hall_.y + 3.3, hall_.z1 + 0.04, 's', 3.8, 0.55, { bg: '#e8dfc4', fg: '#2f4a40', board: 0x54605a }); sign('급수탑 · 펌프장', cx, w.y + 2.85, w.z1 + 0.02, 's', 2.1, 0.4, { bg: '#e8dfc4', fg: '#23475c' });
    sign('북끝공업사', X(-10.7), Y + 3.55, wk.z0 - 0.03, 'n', 3.2, 0.62, { bg: '#d8b23a', fg: '#1d1a14', sub: '용접 · 엔진 · 모터보트' }); sign('어구 창고', ns.x1 + 0.03, Y + 3.02, Z(11.6), 'e', 1.9, 0.42, { bg: '#e8dfc4', fg: '#3a3222', board: 0x5a4632 }); sign('초소 2', gp.x0 - 0.02, gp.y + 2.4, Z(2.4), 'w', 1.1, 0.34, { bg: '#d9c070', fg: '#1d1a14' });
    bar([X(29), ht(X(29), Z(2.6)) - 0.2, Z(2.6)], [X(29), ht(X(29), Z(2.6)) + 2.4, Z(2.6)], 0.09, PLANK); sign('레이더 기지 →', X(29), ht(X(29), Z(2.6)) + 2.1, Z(2.66), 's', 1.9, 0.46, { bg: '#e8dfc4', fg: '#1d1a14', board: 0x5a4632 });
    sign('', hall_.x1 + 0.02, hall_.y + 5.9, Z(-24.5), 'e', 6.4, 4.4, { draw: muralWhale, px: 78, clean: true }); sign('', mt.x0 - 0.02, mt.y + 5.6, Z(17.6), 'w', 6.6, 4.6, { draw: muralDiver, px: 75, clean: true });      // 벽화: 두 삼층집의 막힌 벽
    /* 밭과 나무 */
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { G.plant('crop', X(30.6 + i * 2.4), Z(22.6 + j * 2.8), 0.9 + ((i * 3 + j) % 4) * 0.08); if (j < 2) G.plant('crop', X(-39.4 + i * 1.9), Z(10 + j * 4 + (i % 2)), 1); }
    for (const [a, b, k, s] of [[-19, -28.6, 'camellia', 1], [13, -28.4, 'camellia', 1], [28.6, -26, 'broad', 0.95], [-32, 18, 'broad', 0.9], [9.6, 26, 'camellia', 1.1], [-15.6, 26.6, 'pine', 1], [-7, -33.6, 'pine', 1.05], [22, -33, 'pine', 1], [36, -24, 'pine', 0.95], [-34, -14, 'pine', 0.95], [31.6, 1.6, 'camellia', 1]]) G.plant(k, X(a), Z(b), s);
    ashPile(X(-14.4), Z(-27.8), 1.5, 0.4); ashPile(X(24.6), Z(-6.4), 1.3, 0.35); ashPile(X(5.6), Z(13.6), 1.2, 0.3);
    /* 물자는 스무 곳만: 고르게 덜어 내되 등급이 있는 자리는 남긴다 */
    for (let n = 0; G.lootSpots.length - L0 > 20 && n < 99; n++) { const i = L0 + ((n * 5 + 1) % (G.lootSpots.length - L0)); if (!G.lootSpots[i].t) G.lootSpots.splice(i, 1); }
    G.carSpots.push({ x: X(-15), z: Z(-5.9), a: 1.19 }, { x: X(23.2), z: Z(-0.6), a: 1.19 }, { x: X(33.8), z: Z(15), a: 1.19 });

  });

  /* ───────── 땅끝 포대 ─────────
     남쪽 바다를 겨눈 큰 대포 두 문. 포좌는 둥근 흙벽 안에 있고, 덮인 복도가 두 포좌와 두 층 관측소를 잇는다.
     북쪽 언덕에는 반쯤 묻힌 탄약고, 바다 쪽에는 총안이 난 둥근 담 */
  /* 둥근 담: 중심 (cx, cz), 안팎 반지름 r0~r1, 각 a0~a1, 높이 y0~y1(y0이 null이면 땅속까지). o: {solid: false, under 밑면, seg 토막 길이, top 윗면 색} */
  function arc(cx, cz, r0, r1, a0, a1, y0, y1, c, o) {
    o = o || {}; const n = Math.max(1, Math.round(((a1 - a0) * r1) / (o.seg || 1.8))), A = (i) => a0 + ((a1 - a0) * i) / n, th = r1 - r0;
    for (let i = 0; i < n; i++) {
      const p = A(i), q = A(i + 1), m = (p + q) / 2, C = Math.cos(m), S = Math.sin(m), P = (a, r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], g = y0 === null ? Math.min(ht(cx + C * r0, cz + S * r0), ht(cx + C * r1, cz + S * r1)) - 0.5 : y0, k = 0.94 + ((i * 5) % 4) * 0.035;
      face(P(p, r0, g), P(q, r0, g), P(q, r0, y1), P(p, r0, y1), dim(c, k * 0.94), -C, 0, -S); face(P(p, r1, g), P(q, r1, g), P(q, r1, y1), P(p, r1, y1), dim(c, k), C, 0, S); face(P(p, r0, y1), P(q, r0, y1), P(q, r1, y1), P(p, r1, y1), o.top || dim(c, 1.05), 0, 1, 0);
      if (o.under) face(P(p, r0, g), P(q, r0, g), P(q, r1, g), P(p, r1, g), dim(c, 0.8), 0, -1, 0);
      if (!i) face(P(p, r0, g), P(p, r1, g), P(p, r1, y1), P(p, r0, y1), c, S, 0, -C); if (i === n - 1) face(P(q, r0, g), P(q, r1, g), P(q, r1, y1), P(q, r0, y1), c, -S, 0, C);
      if (o.solid !== false) { const len = ((a1 - a0) / n) * (r0 + r1) / 2, j = len > 1.3 ? 2 : 1; for (let k2 = 0; k2 < j; k2++) { const u = p + ((q - p) * (k2 + 0.5)) / j, x = cx + Math.cos(u) * (r0 + r1) / 2, z = cz + Math.sin(u) * (r0 + r1) / 2, hx = (Math.abs(Math.cos(u)) * th + Math.abs(Math.sin(u)) * (len / j) * 0.95) / 2, hz = (Math.abs(Math.sin(u)) * th + Math.abs(Math.cos(u)) * (len / j) * 0.95) / 2; G.solid(x - hx, x + hx, g, y1, z - hz, z + hz); } }
    }
  }
  /* 총안이 난 둥근 담: 아랫담, 기둥, 윗담. 군데군데 포격에 허물어졌다 */
  function loopWall(cx, cz, r, a0, a1, y, c, seed) {
    const rn = G.mulberry(seed), n = Math.max(1, Math.round(((a1 - a0) * r) / 2.5)), st = (a1 - a0) / n, w = 0.62, pw = 0.34 / r;
    tx(T.concrete, () => {
      for (let i = 0; i < n; i++) {
        const p = a0 + i * st, q = p + st, broke = rn() < 0.16;
        arc(cx, cz, r, r + w, p, q, null, y + (broke ? 0.5 + rn() * 0.3 : 1.08), c, { seg: 1.35 });
        if (broke) { const m = (p + q) / 2; for (let k = 0; k < 4; k++) { const e = r + 1.1 + rn() * 1.3, a = m + (rn() - 0.5) * st * 0.9, s = 0.25 + rn() * 0.35, x = cx + Math.cos(a) * e, z = cz + Math.sin(a) * e; bx(x, ht(x, z) - 0.08, z, s * 1.3, s, s, CONC2, false); } continue; }
        for (const [u, v] of [[p, p + pw], [q - pw, q]]) arc(cx, cz, r, r + w, u, v, y + 1.08, y + 1.62, dim(c, 0.92), { seg: 9 });
        arc(cx, cz, r - 0.06, r + w + 0.06, p, q, y + 1.62, y + 2.02, c, { under: true, seg: 1.35 });
      }
    });
  }
  /* 해안포: (cx, y, cz)에서 yaw(라디안, x = cos, z = sin) 쪽을 겨눈다 */
  function gun(cx, y, cz, yaw, el, c) {
    const D = [Math.cos(yaw), Math.sin(yaw)], L = (u, v, w) => [cx + D[0] * u - D[1] * v, y + w, cz + D[1] * u + D[0] * v], up = Math.tan(el), F2 = (pts, col) => G.quad(L(...pts[0]), L(...pts[1]), L(...pts[2]), L(...pts[3]), col, true);
    tx(T.plaster, () => {
      tx(T.concrete, () => G.cyl(cx, y - 0.4, cz, 5.0, 5.0, 0.44, 18, 0xb9b3a4)); G.cyl(cx, y, cz, 2.5, 2.45, 0.16, 14, 0x5e4436); G.cyl(cx, y + 0.16, cz, 1.75, 1.6, 0.42, 12, dim(c, 0.86));
      for (const s of [-1, 1]) { F2([[-1.5, s * 0.72, 0.5], [0.9, s * 0.72, 0.5], [0.7, s * 0.72, 1.95], [-0.7, s * 0.72, 1.9]], dim(c, 0.8)); F2([[0.95, s * 1.55, 0.55], [-1.2, s * 1.7, 0.55], [-1.0, s * 1.6, 2.5], [0.55, s * 1.4, 2.75]], c); }
      F2([[0.95, -1.55, 0.55], [0.95, 1.55, 0.55], [0.78, 1.5, 1.45], [0.78, -1.5, 1.45]], dim(c, 1.06)); F2([[0.78, -1.5, 1.45], [0.78, -0.42, 1.45], [0.55, -0.42, 2.75], [0.55, -1.4, 2.75]], c); F2([[0.78, 1.5, 1.45], [0.78, 0.42, 1.45], [0.55, 0.42, 2.75], [0.55, 1.4, 2.75]], c);
      F2([[0.55, -1.4, 2.75], [0.55, 1.4, 2.75], [-1.0, 1.6, 2.5], [-1.0, -1.6, 2.5]], dim(c, 1.1));
      const B = (u) => L(u, 0, 1.75 + (u + 0.4) * up), t = (a, b, r0, r1, n, col, cap) => tube(B(a), B(b), r0, r1, n, col, cap);
      t(-1.75, 0.6, 0.42, 0.42, 9, dim(c, 0.75), true); t(-1.95, -1.75, 0.3, 0.3, 8, 0x8a7a4a, true); t(0.6, 3.1, 0.34, 0.31, 9, dim(c, 0.95), false); t(3.1, 7.4, 0.25, 0.2, 9, c, false); t(7.4, 7.75, 0.27, 0.27, 9, dim(c, 0.8), true); t(7.75, 7.77, 0.15, 0.15, 8, 0x17181a, true);
      /* 방패 앞 덧판과 테두리, 주퇴기 두 개, 포신의 흰 줄, 포수 의자, 장전 받침 */
      for (const s of [-1, 1]) { F2([[1.02, s * 0.5, 1.5], [1.02, s * 1.3, 1.5], [0.74, s * 1.22, 2.55], [0.74, s * 0.5, 2.55]], dim(c, 0.9)); F2([[0.55, s * 1.4, 2.75], [0.55, s * 1.4, 2.66], [-1.0, s * 1.6, 2.41], [-1.0, s * 1.6, 2.5]], dim(c, 0.72)); tube(L(0.75, s * 0.2, 2.13 + 1.15 * up), L(2.7, s * 0.2, 2.1 + 3.1 * up), 0.11, 0.1, 7, dim(c, 0.85), true); bar(L(-0.95, s * 1.62, 0.6), L(-0.95, s * 1.6, 2.45), 0.09, dim(c, 0.7)); tube(L(-1.3, s * 1.1, 0.58), L(-1.3, s * 1.1, 0.98), 0.04, 0.04, 5, IRON, false); tube(L(-1.3, s * 1.1, 0.98), L(-1.3, s * 1.1, 1.05), 0.2, 0.2, 8, 0x5a3e26, true); }
      F2([[-1.0, -1.6, 2.5], [-1.0, 1.6, 2.5], [-1.0, 1.6, 2.4], [-1.0, -1.6, 2.4]], dim(c, 0.72)); for (const u of [5.6, 6.1, 6.6]) t(u, u + 0.16, 0.236 - (u - 5.6) * 0.012, 0.234 - (u - 5.6) * 0.012, 9, 0xe9e2cc, false);
      F2([[-2.0, -0.28, 1.45], [-3.1, -0.28, 1.35], [-3.1, 0, 1.18], [-2.0, 0, 1.28]], 0x8a7a4a); F2([[-2.0, 0.28, 1.45], [-3.1, 0.28, 1.35], [-3.1, 0, 1.18], [-2.0, 0, 1.28]], 0x7a6a3e); bar(L(-2.9, 0, 0.05), L(-2.9, 0, 1.2), 0.08, IRON); bar(L(-2.2, 0, 0.05), L(-2.2, 0, 1.28), 0.08, IRON); tube(L(-2.9, 0, 1.4), L(-2.15, 0, 1.46), 0.15, 0.15, 7, 0x9a8f5e, true);
      tube(L(0.2, 0.62, 1.25), L(2.4, 0.3, 1.75 + 2.6 * up - 0.3), 0.1, 0.1, 6, IRON, true); tube(L(-0.9, -0.95, 1.2), L(-0.9, -1.15, 1.2), 0.34, 0.34, 9, 0x6a5a3a, false); tube(L(-0.9, -0.72, 1.2), L(-0.9, -1.15, 1.2), 0.06, 0.06, 5, IRON, true);
    });
    G.solid(cx - 1.55, cx + 1.55, y, y + 0.56, cz - 1.55, cz + 1.55); G.solid(cx - 1.15, cx + 1.15, y + 0.56, y + 2.6, cz - 1.15, cz + 1.15);
    for (const u of [1.8, 2.8, 3.8, 4.8, 5.8, 6.8]) { const q = B2(u); G.solid(q[0] - 0.4, q[0] + 0.4, q[1] - 0.25, q[1] + 0.22, q[2] - 0.4, q[2] + 0.4); }
    function B2(u) { return L(u, 0, 1.75 + (u + 0.4) * up); }
  }

  G.on('groundmask', (g, Q, k) => {
    const P = G.poiById.battery, X = (a) => Q(P.x + a), Z = (b) => Q(P.z + b);
        g.filter = 'blur(' + (1.4 * k).toFixed(1) + 'px)'; g.fillStyle = 'rgb(130,0,0)'; g.lineWidth = 3 * k; g.strokeStyle = 'rgb(130,0,0)'; g.beginPath(); g.arc(X(0), Z(0), 18.8 * k, 0.1, 3.1); g.stroke(); g.filter = 'none';
  });
  G.place(function () {
    const P = G.poiById.battery, Y = P.y, X = (a) => P.x + a, Z = (b) => P.z + b, F = Y + 0.1, AIM = 1.86, OLD = 0x7f8c86;
    slab(X(-3.4), Z(-13.6), X(6.4), Z(-11.6), Y + 0.06);
    /* 포좌 둘: 콘크리트 테, 즉응탄 벽감, 바깥은 흙 비탈. 덮인 복도 쪽으로 트여 있다 */
    for (const [cx, cz, open, name, yaw] of [[-11.5, 8, -0.72, '제1 포좌', AIM + 0.1], [11.5, 8, Math.PI + 0.72, '제2 포좌', AIM - 0.12]]) {
      const h = 0.27, a0 = open + h, a1 = open + Math.PI * 2 - h;
      tx(T.concrete, () => { arc(X(cx), Z(cz), 5, 5.9, a0, a1, null, Y + 1.22, CONC, { seg: 1.7 }); arc(X(cx), Z(cz), 4.9, 5.35, a0, a1, Y + 1.22, Y + 1.36, CONC2, { solid: false, seg: 2.6 }); });
      tx(T.grass, () => {
        const n = 18, r = G.mulberry(Math.round(cx * 3 + 90)), R0 = 5.86, pt = (i, k) => { const a = a0 + ((a1 - a0) * i) / n, e = R0 + [0, 1.5, 3.3][k] + (k && i && i < n ? (r() - 0.5) * 0.3 : 0), x = X(cx) + Math.cos(a) * e, z = Z(cz) + Math.sin(a) * e, g = ht(x, z) - 0.12; return [x, k === 2 ? g : k ? g + 0.62 + r() * 0.1 : Y + 1.24, z]; }, V = [0, 1, 2].map((k) => { const L = []; for (let i = 0; i <= n; i++) L.push(pt(i, k)); return L; });
        for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / n; face(V[k][i], V[k][i + 1], V[k + 1][i + 1], V[k + 1][i], dim(mix(GRASSY, EARTH, k * 0.35 + r() * 0.45), 0.94 + r() * 0.12), Math.cos(a), 1, Math.sin(a)); }
        /* 흙 비탈의 부딪힘: 0.8 m 칸마다 그 칸에서 비탈이 가장 낮은 높이까지 채운다. 상자가 눈에 보이는 비탈 밖으로 나오지 않아 총알 자국이 허공에 뜨지 않는다 */
        const top = (x, z) => { const d = Math.max(0, Math.hypot(x, z) - R0), g = ht(X(cx) + x, Z(cz) + z); return d < 1.5 ? G.lerp(Y + 1.24, g + 0.52, d / 1.5) : G.lerp(g + 0.52, g - 0.12, (d - 1.5) / 1.8); };
        for (let i = -11; i <= 11; i++) for (let j = -11; j <= 11; j++) {
          const x = i * 0.8, z = j * 0.8, d = Math.hypot(x, z), a = (((Math.atan2(z, x) - a0) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); if (d < 6 || d > 8.8 || a > a1 - a0) continue;
          const t = Math.min(top(x - 0.4, z - 0.4), top(x + 0.4, z - 0.4), top(x - 0.4, z + 0.4), top(x + 0.4, z + 0.4)), g = ht(X(cx) + x, Z(cz) + z); if (t > g + 0.1) G.solid(X(cx) + x - 0.4, X(cx) + x + 0.4, g - 0.4, t, Z(cz) + z - 0.4, Z(cz) + z + 0.4);
        }
      });
      gun(X(cx), Y + 0.02, Z(cz), yaw, 0.1, OLD);
      for (const a of [2.6, 0.5, 4.2]) { const u = cx > 0 ? Math.PI - a : a, x = X(cx) + Math.cos(u) * 4.93, z = Z(cz) + Math.sin(u) * 4.93, ns = Math.abs(Math.sin(u)) > 0.7; tx(T.plaster, () => bx(x, Y + 0.25, z, ns ? 1.1 : 0.14, 0.6, ns ? 0.14 : 1.1, 0x2b2a27, false)); tx(T.steel, () => { for (const d of [-0.3, 0, 0.3]) G.cyl(x + (ns ? d : -Math.cos(u) * 0.2), Y + 0.02, z + (ns ? -Math.sin(u) * 0.2 : d), 0.1, 0.1, 0.62, 6, 0x8a7a4a); }); }
      loot(X(cx) + (cx > 0 ? 3.4 : -3.4), Z(cz + 1.2), 2); loot(X(cx) + (cx > 0 ? -1.2 : 1.2), Z(cz + 3.4), 0);
      sign(name, X(cx), Y + 0.72, Z(cz - 4.86), 's', 1.9, 0.5, { fg: '#2a2620' });
    }
    boxAt(X(-14.4), Y, Z(5.2), 0.8); boxAt(X(-8.3), Y, Z(10.6), 0.75, 0x8a6a3a); boxAt(X(14.8), Y, Z(5.6), 0.8, 0x8a6a3a);

    /* 포좌 바닥의 방위 눈금: 열두 칸, 북쪽 칸은 세모 */
    tx(T.plaster, () => { for (const cx of [-11.5, 11.5]) for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832, b = i % 2 ? 0.035 : 0.06, r0 = i % 2 ? 3.45 : 3.2, C = Math.cos(a), S = Math.sin(a), q = (r, o) => [X(cx) + C * r - S * o, Y + 0.068, Z(8) + S * r + C * o]; if (i === 18) face(q(2.8, 0), q(2.8, 0), q(3.7, 0.3), q(3.7, -0.3), 0xe9e2cc, 0, 1, 0); else face(q(r0, -b), q(r0, b), q(3.7, b), q(3.7, -b), 0xe9e2cc, 0, 1, 0); } });
    /* 덮인 복도: 두 포좌 사이, 가운데에서 북쪽 마당과 관측소로 트인다. 지붕에는 흙 */
    hall(X(-7.2), X(7.2), Z(3.2), Z(5.1), 'we', Y, 2.35, { color: 0xb0aa9a, openA: [[X(-4.6), X(-3.0), 2.1], [X(5.0), X(6.0), 2.1]], openB: [[X(0.25), X(1.55), 2.15]] }); hall(X(0.25), X(1.55), Z(5.1), Z(6.4), 'ns', Y, 2.3);
    mound({ x0: X(-7.2), x1: X(7.2), z0: Z(2.9), z1: Z(5.4), y: Y + 2.8, roof: Y + 2.55, n: 2.7, gaps: { n: [[X(-4.8), X(-2.8)], [X(4.8), X(6.2)]] } });
    tx(T.concrete, () => { for (const a of [-7.2, 7.2]) { bx(X(a), Y + 2.35, Z(4.15), 0.5, 0.62, 2.7, CONC); } bx(X(-3.6), Y + 2.35, Z(5.5), 7.2, 0.55, 0.3, CONC2); bx(X(4.9), Y + 2.35, Z(5.5), 4.6, 0.55, 0.3, CONC2); for (const [a, w] of [[-3.8, 2.4], [5.5, 1.8]]) bx(X(a), Y + 2.2, Z(2.75), w, 0.75, 0.3, CONC); });
    for (const a of [-5.4, 0.9, 4.4]) lamp(X(a), Y + 2.33, Z(4.15), 1.0, Y + 0.08); loot(X(-1.6), Z(4.2), 2); loot(X(3.2), Z(4.1), 0); drum(X(-6.6), Z(4.8), 0x7a5a34, Y + 0.06);

    /* 관측소: 두 층, 바다 쪽으로 길게 찢어진 창. 옥상에 거리 재는 큰 망원경과 신호 기둥 */
    const ob = G.bld({ x: X(0), z: Z(10.1), w: 6.4, d: 7.4, n: 2, h: 3, y: Y + 0.04, wall: CONC, base: 0xb8b2a2, trim: 0x7d7a70, floor: 0x5f5d56, roofC: 0x6f6c62, pentC: 0xb3aea0, tex: T.concrete, doors: [{ s: 'n', c: 0.9, w: 1.3 }, { s: 's', c: 1.2, w: 1.2 }], win: { w: 2.3, h: 0.85, sill: 1.05, gap: 2.75, sides: 'swe' }, stair: 'nw', use: 'barracks', furnish: false, loot: 0, tier: 2, extras: false, canopy: false });
    tx(T.concrete, () => { for (const y of [2.28, 5.28]) { bx(X(0), Y + y, Z(14.05), 7.2, 0.16, 0.8, CONC2, false); for (const a of [-3.45, 3.45]) bx(X(a), Y + y, Z(10.4), 0.7, 0.16, 6.6, CONC2, false); } });
    const t = ob.top;
    tx(T.plaster, () => {
      G.cyl(X(1.2), t, Z(11.8), 0.28, 0.2, 1.2, 8, 0x6e7a74); G.solid(X(0.95), X(1.45), t, t + 1.4, Z(11.55), Z(12.05)); tube([X(-0.3), t + 1.4, Z(11.95)], [X(2.7), t + 1.4, Z(11.65)], 0.17, 0.17, 8, 0x7f8c86, true); for (const [a, b] of [[-0.25, 12.12], [2.62, 11.84]]) tube([X(a), t + 1.4, Z(b - 0.2)], [X(a - 0.02), t + 1.4, Z(b + 0.12)], 0.14, 0.14, 7, 0x2a2e30, true);
      /* 신호탑: 가로대에 검은 공과 원뿔을 걸어 먼바다 배에 알렸다 */
      const sx = X(2.35), sz = Z(7.45); lattice(sx, sz, t, 11.5, 0.42, 0.16, 5, [0xc8602e, 0xefe8d8], 0.11); bar([sx, t + 11.4, sz], [sx, t + 14.4, sz], 0.1, 0xefe8d8); G.solid(sx - 0.42, sx + 0.42, t, t + 6, sz - 0.42, sz + 0.42);
      bar([sx - 2.6, t + 10.2, sz], [sx + 2.6, t + 10.2, sz], 0.14, 0xefe8d8); bar([sx, t + 12.6, sz], [sx - 2.5, t + 10.2, sz], 0.04, IRON); bar([sx, t + 12.6, sz], [sx + 2.5, t + 10.2, sz], 0.04, IRON);
      for (const [d, k] of [[-2.2, 0], [-1.1, 1], [2.1, 2]]) { bar([sx + d, t + 10.2, sz], [sx + d, t + 9.4, sz], 0.03, IRON); if (k === 1) { G.cyl(sx + d, t + 8.2, sz, 0.55, 0.04, 1.0, 8, 0x2c3034); continue; } G.cyl(sx + d, t + 8.35, sz, 0.2, 0.52, 0.42, 8, 0x2c3034); G.cyl(sx + d, t + 8.77, sz, 0.52, 0.2, 0.42, 8, 0x2c3034); }
      G.quad([sx, t + 14.2, sz], [sx + 1.9, t + 14.0, sz + 0.2], [sx + 1.8, t + 13.0, sz + 0.1], [sx, t + 13.1, sz], 0x2f5d8a, true); G.cyl(sx, t + 14.4, sz, 0.16, 0.05, 0.3, 6, 0xe8d9a0);
    });
    loot(X(-0.2), Z(12.2), 2, t);
    /* 바다에서 보이는 낮 표지: 둘째 층을 두른 흑백 바둑판 띠 */
    const check = (g, W, H, r) => { const n = Math.round(W / (H / 2)), w = W / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#26282a' : '#e6dfcc'; g.fillRect(i * w, (j * H) / 2, w + 1, H / 2 + 1); } peel(g, W, H, r, 30); };
    for (const [s, x, z, w] of [['s', 0, ob.z1 + 0.05, 6.5], ['n', 0, ob.z0 - 0.05, 6.5], ['w', ob.x0 - 0.05, 10.1, 7.5], ['e', ob.x1 + 0.05, 10.1, 7.5]]) sign('', s === 'w' || s === 'e' ? x : X(x), Y + 3.58, s === 'w' || s === 'e' ? Z(z) : z, s, w, 0.84, { draw: check, px: 60, clean: true });
    const was = G.indoor(true);
    /* 관측소 안: 아래는 전화와 해도 탁자, 위는 방위판 */
    tx(T.wood, () => { bx(X(2.1), F, Z(11.0), 1.3, 0.85, 2.2, 0x6a5038); bx(X(2.55), F, Z(8.0), 0.55, 1.7, 1.2, 0x7a6248); for (const y of [0.5, 1.0, 1.4]) bx(X(2.26), F + y, Z(8.0), 0.03, 0.3, 1.0, 0xc8b88a, false); });
    tx(T.plaster, () => { bx(X(2.3), F + 0.86, Z(11.8), 0.36, 0.24, 0.3, 0x2f3436, false); const y = ob.floorY(1); G.cyl(X(1.4), y, Z(12.4), 0.4, 0.34, 0.95, 9, 0x6e7a74); G.cyl(X(1.4), y + 0.95, Z(12.4), 0.62, 0.62, 0.08, 12, 0xb8a268); bar([X(0.9), y + 1.08, Z(12.4)], [X(1.9), y + 1.08, Z(12.4)], 0.07, IRON); G.solid(X(1.05), X(1.75), y, y + 1.0, Z(12.05), Z(12.75)); bx(X(2.6), y, Z(8.2), 0.6, 0.45, 1.8, 0x6a767b); G.cyl(X(2.55), y + 0.45, Z(7.8), 0.13, 0.13, 0.5, 6, 0x8a7a4a); });
    loot(X(0.6), Z(9.4), 0); loot(X(-0.4), Z(12.6), 0); loot(X(0.8), Z(10.4), 2, ob.floorY(1)); loot(X(0.2), Z(8.0), 0, ob.floorY(1)); lamp(X(0.6), Y + 2.8, Z(10.2), 1.2, F); lamp(X(0.6), Y + 5.8, Z(10.2), 1.0, ob.floorY(1));
    sign('', X(2.1), F + 0.862, Z(11.0), 'up', 1.15, 2.0, { draw: chart(P.x, P.z + 260, 900, P, { c: ['#a9bcc0', '#d8cba4', '#6b5a3c', '#33291c'] }), px: 170, clean: true });
    /* 배 식별표: 까만 옆모습 넷과 눈금 */
    sign('', X(-0.6), ob.floorY(1) + 1.75, ob.z0 + 0.27, 's', 2.2, 1.3, { px: 130, board: 0x5a4632, bg: '#d8cba4', draw: (g, W, H) => { g.fillStyle = '#d8cba4'; g.fillRect(0, 0, W, H); g.fillStyle = '#26282a'; for (let i = 0; i < 4; i++) { const x = W * (0.06 + (i % 2) * 0.49), y = H * (0.3 + (i >> 1) * 0.42), L = W * 0.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + L, y - H * 0.02); g.lineTo(x + L * 0.93, y + H * 0.08); g.lineTo(x + L * 0.06, y + H * 0.08); g.fill(); for (const q of [[[0.3, 0.2, 0.09], [0.42, 0.1, 0.13]], [[0.68, 0.22, 0.13]], [[0.25, 0.12, 0.08], [0.45, 0.12, 0.17], [0.62, 0.14, 0.08]], [[0.12, 0.16, 0.12], [0.5, 0.06, 0.07]]][i]) g.fillRect(x + L * q[0], y - H * q[2], L * q[1], H * q[2] + 2); g.font = '700 ' + Math.round(H * 0.075) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(['화물선', '유조선', '경비정', '어선'][i], x + L / 2, y + H * 0.17); } g.font = '900 ' + Math.round(H * 0.09) + 'px sans-serif'; g.fillText('배 식별표', W / 2, H * 0.1); } });
    G.indoor(was);

    /* 탄약고: 언덕에 반쯤 묻힌 긴 방. 문이 둘이고, 뒤쪽으로 흙을 덮었다 */
    const am = G.bld({ x: X(1), z: Z(-16.2), w: 11, d: 5.6, n: 1, h: 3, y: Y + 0.04, wall: CONC, trim: CDARK, floor: 0x5f5d56, tex: T.concrete, win: false, stair: false, parapet: 0, extras: false, canopy: false, furnish: false, loot: 0, tier: 2, use: 'store', doors: [{ s: 's', c: 3, w: 1.8, h: 2.3 }, { s: 's', c: -3.4, w: 1.2 }] });
    mound({ x0: am.x0 - 0.3, x1: am.x1 + 0.3, z0: am.z0 - 0.3, z1: am.z1 - 0.1, y: Y + 3.55, roof: Y + 3.04, n: 3.4, w: 3.2, e: 2.5 });
    tx(T.concrete, () => { bx(X(1), Y + 3.0, am.z1 + 0.1, 11.8, 0.85, 0.5, CONC); G.ceil(X(1), Y + 2.99, am.z1 + 0.1, 11.8, 0.5, CONC2); for (const a of [-4.7, -0.9, 2.3, 5.7, 6.7]) bx(X(a), Y - 0.3, am.z1 + 0.2, 0.5, 3.4, 0.6, CONC2); for (const a of [-2.4, 4.2]) { bx(X(a), Y + 3.5, Z(-16.6), 0.6, 0.9, 0.6, CONC2); bx(X(a), Y + 4.4, Z(-16.6), 0.85, 0.12, 0.85, CDARK, false); } });
    const wa = G.indoor(true);
    for (const [a, n] of [[-3.8, 5], [3.4, 5]]) {
      for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const x = X(a + i * 0.46), z = Z(-18.35 + k * 0.46); tx(T.plaster, () => { G.cyl(x, F + 0.12, z, 0.17, 0.17, 0.62, 6, (i + k) % 4 ? 0x9a8f5e : 0x6f828c); G.cyl(x, F + 0.74, z, 0.17, 0.03, 0.36, 6, 0x9aa6a2); }); }
      tx(T.wood, () => bx(X(a + (n - 1) * 0.23), F, Z(-18.12), n * 0.46 + 0.1, 0.12, 1.0, PLANK, false)); G.solid(X(a - 0.25), X(a + (n - 1) * 0.46 + 0.25), F, F + 1.05, Z(-18.6), Z(-17.65));
    }
    tx(T.plaster, () => { bar([X(-4.1), Y + 2.7, Z(-15.8)], [X(6.1), Y + 2.7, Z(-15.8)], 0.14, RUST); bar([X(1.6), Y + 2.7, Z(-15.8)], [X(1.6), F + 1.3, Z(-15.8)], 0.04, IRON); G.cyl(X(1.6), F + 1.1, Z(-15.8), 0.12, 0.05, 0.22, 6, 0xcaa634); });
    for (const [a, b, s, y] of [[-3.9, -14.4, 0.95, 0], [-3.8, -15.4, 0.85, 0], [-3.9, -14.5, 0.75, 0.76], [6.0, -14.5, 0.9, 0], [1.0, -18.4, 1.0, 0], [1.0, -18.4, 0.8, 0.8]]) boxAt(X(a), F + y, Z(b), s, y ? 0x8a6a3a : 0x6b6a42);
    loot(X(-2.4), Z(-16.8), 2); loot(X(0.0), Z(-15.0), 0); loot(X(2.6), Z(-16.8), 2); loot(X(5.2), Z(-16.4), 0); loot(X(0.6), Z(-17.0), 3); lamp(X(-1.8), Y + 2.82, Z(-15.8), 1.3, F); lamp(X(3.8), Y + 2.82, Z(-15.8), 1.3, F);
    G.indoor(wa);
    /* 포탄을 나르던 좁은 철길과 수레 */
    const rail = (a0, b0, a1, b1) => { const ax = b0 === b1, L = ax ? a1 - a0 : b1 - b0, n = Math.round(L / 0.95); for (let i = 0; i <= n; i++) { const x = X(ax ? a0 + (L * i) / n : a0), z = Z(ax ? b0 : b0 + (L * i) / n); tx(T.wood, () => bx(x, ht(x, z) - 0.05, z, ax ? 0.2 : 1.1, 0.1, ax ? 1.1 : 0.2, 0x5f4a34, false)); } const y = ht(X((a0 + a1) / 2), Z((b0 + b1) / 2)); tx(T.steel, () => { for (const s of [-0.35, 0.35]) bx(X((a0 + a1) / 2 + (ax ? 0 : s)), y + 0.04, Z((b0 + b1) / 2 + (ax ? s : 0)), ax ? L : 0.06, 0.08, ax ? 0.06 : L, RUST, false); }); };
    rail(4, -12.9, 4, -1.2); rail(-6.6, -0.6, 7.6, -0.6); tx(T.steel, () => G.cyl(X(4), Y - 0.02, Z(-0.6), 0.95, 0.95, 0.07, 10, 0x6a5a48));
    const cq = Y + 0.12; tx(T.plaster, () => { for (const [a, b] of [[-0.55, -0.42], [0.55, -0.42], [-0.55, 0.42], [0.55, 0.42]]) tube([X(4 + b - 0.04), cq + 0.16, Z(-4.4 + a)], [X(4 + b + 0.04), cq + 0.16, Z(-4.4 + a)], 0.17, 0.17, 8, 0x2c2e32, true); bx(X(4), cq + 0.26, Z(-4.4), 1.0, 0.12, 1.8, 0x6a7a72, false); for (const d of [-0.25, 0.1]) tube([X(4 + d), cq + 0.55, Z(-5.1)], [X(4 + d), cq + 0.55, Z(-3.9)], 0.16, 0.16, 7, 0x8a7f52, true); bar([X(3.6), cq + 0.3, Z(-5.3)], [X(3.6), cq + 1.0, Z(-5.45)], 0.06, IRON); bar([X(4.4), cq + 0.3, Z(-5.3)], [X(4.4), cq + 1.0, Z(-5.45)], 0.06, IRON); bar([X(3.6), cq + 1.0, Z(-5.45)], [X(4.4), cq + 1.0, Z(-5.45)], 0.06, IRON); }); G.solid(X(3.5), X(4.5), Y, cq + 0.75, Z(-5.4), Z(-3.5));

    /* 막사: 돌로 지은 단층, 처마가 내려앉은 양철 지붕 */
    G.bld({ x: X(-11.4), z: Z(-12.6), w: 9.4, d: 6.4, n: 1, h: 2.9, wall: 0xd8d0bc, base: 0xd8d0bc, trim: 0x5f6a5e, tex: T.stone, floor: 0x7a6a52, stair: false, roof: 'gable', roofC: 0x7a4a34, split: true, doors: [{ s: 's', c: 2.4, w: 1.3 }, { s: 'n', c: -2.6, w: 1.1 }], win: { w: 1.3, h: 1.0, sill: 1.0, gap: 3.4 }, use: 'barracks', loot: 1, tier: 2, extras: false });
    /* 바다 쪽 비탈의 작은 토치카 */
    const pb = G.bld({ x: X(-19.4), z: Z(21.2), w: 4.6, d: 4.2, n: 1, h: 2.6, wall: CONC, trim: CDARK, floor: 0x5f5d56, tex: T.concrete, stair: false, parapet: 0, win: { w: 2.2, h: 0.45, sill: 1.2, gap: 3.2, sides: 'sw' }, doors: [{ s: 'n', c: 0.8, w: 1.1 }], furnish: false, loot: 0, use: 'bare', extras: false, canopy: false });
    mound({ x0: pb.x0 + 0.2, x1: pb.x1 + 0.2, z0: pb.z0 + 0.3, z1: pb.z1 - 0.2, y: pb.top + 0.4, roof: pb.top, e: 2.8 }); loot(X(-18.8), Z(20.6), 2); boxAt(X(-20.7), pb.y + 0.06, Z(20.2), 0.8);

    /* 총안이 난 둥근 담: 세 토막, 사이는 드나드는 틈 */
    loopWall(X(0), Z(0), 20.2, -0.12, 0.86, Y - 0.1, CONC, 11); loopWall(X(0), Z(0), 20.2, 1.03, 2.08, Y - 0.35, CONC, 24); loopWall(X(0), Z(0), 20.2, 2.36, 3.12, Y - 0.1, CONC, 5);
    dry(X(18.4), Z(-9.4), 5, true, 1.2); dry(X(-21), Z(-13), 5.4, false, 1.2); dry(X(-19.8), Z(-16.8), 8, true, 1.2);
    /* 탐조등: 동쪽 돈대 위 */
    const ly = Y + 1.45, lx = X(16.6), lz = Z(-3.2);
    G.plat(lx, lz, 3.8, 3.8, ly, 0xb3aea0); G.steps(lx - 1.9 - 0.34 * 5, lz + 0.8, 'e', ht(lx - 3.6, lz + 0.8), ly, 1.4, 0xa8a294); G.footprints.push({ x0: lx - 1.9, x1: lx + 1.9, z0: lz - 1.9, z1: lz + 1.9 });
    tx(T.plaster, () => {
      G.cyl(lx + 0.3, ly, lz, 0.75, 0.6, 0.35, 10, 0x6a5a48); for (const s of [-1, 1]) bar([lx + 0.3, ly + 0.35, lz + s * 0.86], [lx + 0.3, ly + 1.55, lz + s * 0.86], 0.16, RUST); bar([lx + 0.3, ly + 0.42, lz - 0.86], [lx + 0.3, ly + 0.42, lz + 0.86], 0.16, RUST);
      tube([lx + 0.75, ly + 1.4, lz - 0.02], [lx - 0.35 + 0.0, ly + 1.62, lz + 0.02], 0.55, 0.8, 11, 0x8a5a3a, false); tube([lx + 0.75, ly + 1.4, lz], [lx + 0.6, ly + 1.43, lz], 0.55, 0.55, 11, 0x5a4030, true); tube([lx - 0.2, ly + 1.59, lz], [lx - 0.18, ly + 1.587, lz], 0.74, 0.74, 11, 0xc8d4d4, true); for (const d of [-0.4, 0, 0.4]) bar([lx - 0.4, ly + 0.95, lz + d], [lx - 0.36, ly + 2.3, lz + d], 0.04, IRON);
    });
    G.solid(lx - 0.5, lx + 1.0, ly, ly + 2.2, lz - 0.85, lz + 0.85); loot(lx - 1.2, lz - 1.3, 0); bags(lx + 0.4, lz + 1.6, 2.6, true, 3, ly);

    /* 마당의 엄폐물과 살던 흔적 */
    bags(X(-2.2), Z(-9.6), 3.4, true); bags(X(7.8), Z(-3.8), 3.0, false); bags(X(-8.4), Z(-7.6), 2.6, true, 3); bags(X(2.4), Z(16.9), 3.6, true); bags(X(-5.6), Z(16.4), 2.6, false); jersey(X(-15.2), Z(-1.6), true); jersey(X(15.8), Z(-10.8), true, 2.2);
    for (const [a, b, c] of [[-6.0, -10.4, 0x4a5a6a], [-5.4, -10.9, 0x7a5a34], [8.4, -14.8, 0x7a5a34], [9.0, -15.3, 0x4a5a6a], [-16.8, -9.4, 0x56604a]]) drum(X(a), Z(b), c);
    boxAt(X(1.2), Y, Z(-12.4), 1.0); boxAt(X(0.2), Y, Z(-12.5), 0.85, 0x8a6a3a); boxAt(X(9.6), Y, Z(-2.6), 0.95); logs(X(-17.4), Z(-12.4), false, 2.2); laundry(X(-16.6), Z(-6.4), X(-12.0), Z(-6.8), [0xb8b49a, 0x7a8456, 0xd8d2be]);
    loot(X(-2.6), Z(-11.2), 0); loot(X(8.0), Z(-0.6), 0); loot(X(-0.2), Z(17.8), 0); loot(X(15.4), Z(10.2), 0); loot(X(-14.6), Z(-3.2), 0); loot(X(-17.6), Z(-0.4), 0); loot(X(12.4), Z(-17.6), 0);
    /* 바닷가에서 올라오는 비탈의 몸 숨길 곳: 무너진 앞담 셋, 뒤집힌 배, 폭 팬 자리의 흙둑 */
    dry(X(-9.6), Z(33), 4.4, true, 0.95); dry(X(5.4), Z(34.4), 4.2, true, 1.0); dry(X(17.6), Z(28.6), 4, false, 0.95); hulk(X(-1.4), Z(37.6), 4.6, 0x6d8c94); bags(X(-15.6), Z(30.6), 3, true, 3); boxAt(X(9.2), ht(X(9.2), Z(38)), Z(38), 0.9, 0x8a6a3a); loot(X(1.0), Z(37.2), 0);
    /* 바다로 내려가는 자락: 물에 잠기다 만 가시 철책과 용치 */
    for (const [a, b, k] of [[-10, 29, 1], [-6.6, 30.4, 0.9], [-2.6, 29.2, 1.05], [1.6, 30.8, 1], [6, 29.6, 0.95], [10.2, 30.6, 1]]) tooth(X(a), Z(b), k);
    tx(T.steel, () => { let q = null; for (let i = 0; i <= 7; i++) { const x = X(-15 + i * 4.4), z = Z(26.2 + (i % 2) * 0.9), g = ht(x, z), p = [x, g + 1.05, z]; bar([x, g - 0.2, z], [x + (i % 3 - 1) * 0.12, g + 1.15, z], 0.09, 0x6a4a34); if (q && i !== 4) { for (const d of [0, -0.4, -0.75]) bar([q[0], q[1] + d, q[2]], [p[0], p[1] + d, p[2]], 0.03, 0x4a3a30); } q = p; } });
    wireCoil(X(-13), Z(25.6), 5, true); wireCoil(X(14), Z(23.6), 4.4, true);
    /* 글씨 */
    sign('탄약고', X(1), Y + 3.42, am.z1 + 0.36, 's', 2.4, 0.62, { fg: '#2a2620' }); sign('화기 엄금', X(0.7), Y + 1.9, am.z1 + 0.02, 's', 1.5, 0.5, { bg: '#d9c070', fg: '#1d1a14', frame: '#1d1a14' }); sign('관측소', X(-1.3), Y + 2.62, ob.z0 - 0.0, 'n', 1.4, 0.4, { fg: '#2a2620' });
    sign('땅끝 포대', X(-22.4), ht(X(-22.4), Z(-8.6)) + 1.9, Z(-8.6), 'w', 2.2, 0.7, { bg: '#e8dfc4', fg: '#2a2620', sub: '마지막 불빛까지 지킨다', board: 0x5a4632 }); for (const b of [-9.5, -7.7]) bar([X(-22.35), ht(X(-22.35), Z(b)) - 0.2, Z(b)], [X(-22.35), ht(X(-22.35), Z(b)) + 2.35, Z(b)], 0.1, PLANK);
    for (const [a, b, k, s] of [[-24.4, 9, 'pine', 0.9], [-21, -20.6, 'pine', 1.05], [22.4, 7, 'pine', 1], [21.4, -8.6, 'dead', 1], [18.6, 19.4, 'pine', 0.95], [-5, -21.6, 'broad', 0.9], [-14.4, -20.6, 'dead', 0.9], [8.6, 24.6, 'reed', 1], [-12, 23.8, 'reed', 1], [-3, 24.4, 'reed', 1], [16.4, 24.4, 'reed', 1]]) G.plant(k, X(a), Z(b), s);
    ashPile(X(-5.8), Z(-17.8), 1.0, 0.35); ashPile(X(18.8), Z(-7.6), 1.2, 0.3); G.carSpots.push({ x: X(-25.4), z: Z(-1.6), a: 1.35 }, { x: X(12.2), z: Z(-7.6), a: 2.1 });
  });

  /* ───────── 종소리 언덕 ─────────
     바다가 내려다보이는 언덕 위의 작은 성당. 층계로 끝까지 오르는 종탑(종이 보인다), 낮은 돌이 선 뒤뜰, 두 층 사제관, 호두나무.
     남쪽 바닷가에서는 양옆에 담을 두른 긴 돌층계가 네 번 꺾어 쉬며 올라온다 */
  G.on('groundmask', (g, Q, k) => {
    const P = G.poiById.chapel, X = (a) => Q(P.x + a), Z = (b) => Q(P.z + b);
    
    g.filter = 'blur(' + (1.1 * k).toFixed(1) + 'px)'; g.fillStyle = 'rgb(130,0,0)'; g.fillRect(X(11.2), Z(17), 3.8 * k, 28 * k); g.fillRect(X(-11), Z(-7), 11 * k, 2.4 * k); g.fillRect(X(-19), Z(-1.6), 9 * k, 1.8 * k); g.fillStyle = 'rgb(0,0,82)'; g.fillRect(X(-16), Z(-17), 5 * k, 8 * k); g.filter = 'none';
  });
  G.place(function () {
    const P = G.poiById.chapel, Y = P.y, X = (a) => P.x + a, Z = (b) => P.z + b, WALL = 0xfffaee, TRIM = 0x9a9486, ROOF = 0x41586a, FL = Y + 0.45, F = FL + 0.06;
    slab(X(-5.4), Z(3.6), X(-1.0), Z(10.4), Y + 0.06, 0xb6ae9a); slab(X(11.2), Z(12.4), X(17.2), Z(18.2), Y + 0.05, 0xb6ae9a, 3.2);
    /* 예배당 */
    const nv = G.bld({ x: X(11.4), z: Z(7), w: 13, d: 8.4, n: 1, h: 5.0, y: FL, wall: WALL, base: WALL, trim: TRIM, tex: T.plaster, floor: 0x7a6248, stair: false, roof: 'gable', roofC: ROOF, rh: 3.6, chimney: false, doors: [{ s: 'w', c: -0.9, w: 1.7, h: 2.5 }, { s: 's', c: 4.6, w: 1.2 }, { s: 'n', c: 4.6, w: 1.1 }], win: { w: 1.15, h: 2.5, sill: 1.25, gap: 2.9, sides: 'ns' }, use: 'bare', furnish: false, loot: 0, extras: false });
    /* 종탑: 네 층을 오르면 종 밑의 종루 */
    const tw = G.bld({ x: X(1.9), z: Z(7), w: 6.0, d: 5.4, n: 4, h: 3.1, y: FL, wall: WALL, base: 0xe6dfcd, trim: TRIM, tex: T.plaster, floor: 0x8a7050, roofC: 0x8d877a, pentC: 0xdcd6c6, doors: [{ s: 'w', c: -0.9, w: 1.7, h: 2.5 }, { s: 'e', c: -0.9, w: 1.7, h: 2.5 }], win: { w: 0.85, h: 1.5, sill: 0.95, gap: 2.8, sides: 'ns' }, stair: 'sw', use: ['bare', 'store', 'home', 'store'], loot: 1, tier: 1, extras: false, canopy: false });
    const t = tw.top, cx = X(1.9), cz = Z(7), eY = t + 4.3;
    G.plat(X(16), Z(12.0), 2.2, 1.5, FL - 0.28, 0xcac2ae, T.concrete);
    /* 옆벽의 버팀벽과 창 위의 아치, 남은 색유리 */
    tx(T.concrete, () => { for (const a of [8.0, 10.9, 13.8]) for (const s of [-1, 1]) { const z = 7 + s * 4.45, g = Math.min(ht(X(a), Z(z)), FL) - 0.3; bx(X(a), g, Z(z), 0.55, FL + 3.3 - g, 0.55, 0xc9c2b2); bx(X(a), FL + 3.3, Z(z - s * 0.1), 0.5, 0.35, 0.3, 0xc9c2b2, false); } });
    const GLASS = [0x2f5d9a, 0xe0b84a, 0xe8e2d0, 0x3f8fb0, 0xc8702a], gr = G.mulberry(77);
    tx(T.plaster, () => {
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
        const a = 11.4 - 6.5 + (i + 0.5) * 3.25, z = 7 + s * 4.07; if (i === 3) continue;
        for (let k = 0; k < 8; k++) { if (gr() < 0.45) continue; const u = -0.57 + (k % 2) * 0.57, v = 1.27 + (k >> 1) * 0.62; G.quad([X(a + u), FL + v, Z(z)], [X(a + u + 0.56), FL + v, Z(z)], [X(a + u + 0.56), FL + v + 0.6 - gr() * 0.2, Z(z)], [X(a + u), FL + v + 0.6, Z(z)], GLASS[(gr() * 5) | 0], true); }
        for (let k = 0; k < 4; k++) { const p = Math.PI * (k / 4), q = Math.PI * ((k + 1) / 4), o = 7 + s * 4.23; face([X(a + Math.cos(p) * 0.58), FL + 3.75 + Math.sin(p) * 0.58, Z(o)], [X(a + Math.cos(q) * 0.58), FL + 3.75 + Math.sin(q) * 0.58, Z(o)], [X(a + Math.cos(q) * 0.82), FL + 3.75 + Math.sin(q) * 0.82, Z(o)], [X(a + Math.cos(p) * 0.82), FL + 3.75 + Math.sin(p) * 0.82, Z(o)], TRIM, 0, 0, s); face([X(a), FL + 3.75, Z(o - s * 0.012)], [X(a), FL + 3.75, Z(o - s * 0.012)], [X(a + Math.cos(q) * 0.58), FL + 3.75 + Math.sin(q) * 0.58, Z(o - s * 0.012)], [X(a + Math.cos(p) * 0.58), FL + 3.75 + Math.sin(p) * 0.58, Z(o - s * 0.012)], GLASS[k % 5], 0, 0, s); }
      }
      /* 동쪽 박공의 둥근 꽃창 */
      const ex = nv.x1 + 0.03, ry = FL + 4.3; for (let k = 0; k < 12; k++) { const p = (k / 12) * 6.2832, q = ((k + 1) / 12) * 6.2832, O = (r, a, d) => [ex + d, ry + Math.sin(a) * r, Z(7) + Math.cos(a) * r]; face(O(0.25, p, 0), O(0.25, q, 0), O(0.95, q, 0), O(0.95, p, 0), GLASS[k % 5], 1, 0, 0); face(O(0.95, p, 0.02), O(0.95, q, 0.02), O(1.2, q, 0.02), O(1.2, p, 0.02), TRIM, 1, 0, 0); if (k % 2) continue; face(O(0, p, 0.01), O(0, p, 0.01), O(0.25, q + 0.5, 0.01), O(0.25, p, 0.01), 0xe0b84a, 1, 0, 0); }
      for (const y of [6.2, 9.3, 12.4]) for (const s of [-1, 1]) { bx(cx, FL + y - 0.06, cz + s * 2.76, 6.3, 0.2, 0.16, TRIM, false); bx(cx + s * 3.06, FL + y - 0.06, cz, 0.16, 0.2, 5.6, TRIM, false); }
      /* 시계: 11시 7분에 멈췄다 */
      tube([cx - 3.0, FL + 10.95, cz], [cx - 3.09, FL + 10.95, cz], 1.2, 1.2, 12, TRIM, false);
      for (const y of [3.7, 6.8]) { bx(cx - 3.03, FL + y + 0.1, cz, 0.08, 1.75, 1.0, 0x6d7a80, false); bx(cx - 3.06, FL + y, cz, 0.12, 0.1, 1.24, TRIM, false); for (const s of [-1, 1]) bx(cx - 3.06, FL + y + 0.1, cz + s * 0.56, 0.12, 1.75, 0.12, TRIM, false); bx(cx - 3.06, FL + y + 1.85, cz, 0.12, 0.14, 1.24, TRIM, false); for (let k = 0; k < 5; k++) bx(cx - 3.075, FL + y + 0.26 + k * 0.33, cz, 0.04, 0.07, 0.94, 0x55626a, false); }      // 닫힌 덧창
      const Q = (r, a, d) => [cx - 3.06 - d, FL + 10.95 + Math.sin(a) * r, cz + 0.0 - Math.cos(a) * r]; for (let k = 0; k < 12; k++) { const p = (k / 12) * 6.2832, q = ((k + 1) / 12) * 6.2832; face(Q(0, p, 0.02), Q(0, p, 0.02), Q(0.95, q, 0.02), Q(0.95, p, 0.02), 0xf0ead8, -1, 0, 0); face(Q(0.95, p, 0.04), Q(0.95, q, 0.04), Q(1.12, q, 0.04), Q(1.12, p, 0.04), 0x4a4640, -1, 0, 0); }
      bar([cx - 3.12, FL + 10.95, cz], [cx - 3.12, FL + 11.45, cz - 0.28], 0.1, 0x24262a); bar([cx - 3.12, FL + 10.95, cz], [cx - 3.12, FL + 11.55, cz + 0.55], 0.07, 0x24262a); for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.2832; bx(cx - 3.1, FL + 10.9 + Math.sin(a) * 0.8, cz + Math.cos(a) * 0.8, 0.03, 0.12, 0.08, 0x4a4640, false); }
    });
    /* 종루: 네 기둥과 아치, 들보에 매단 종, 뾰족지붕 */
    tx(T.plaster, () => {
      for (const a of [-2.7, 2.7]) for (const b of [-2.4, 2.4]) bx(cx + a, t, cz + b, 0.62, 3.6, 0.62, WALL);
      for (const s of [-1, 1]) { bx(cx, t + 3.45, cz + s * 2.4, 6.02, 0.85, 0.62, WALL); bx(cx + s * 2.7, t + 3.45, cz, 0.62, 0.85, 4.2, WALL); bx(cx, eY - 0.04, cz + s * 2.75, 6.7, 0.2, 0.5, TRIM, false); bx(cx + s * 3.05, eY - 0.04, cz, 0.5, 0.2, 5.4, TRIM, false); }
      /* 기둥 위 홍예: 앞뒤 면과 휜 밑면 */
      const ARC = [[0, 2.25], [0.22, 2.85], [0.62, 3.25], [1.25, 3.45]];
      for (const s of [-1, 1]) for (const d of [-1, 1]) for (const ew of [0, 1]) {
        const P3 = (u, v, k) => (ew ? [cx + d * (2.7 + k * 0.25), t + v, cz + s * (2.09 - u)] : [cx + d * (2.39 - u), t + v, cz + s * (2.4 + k * 0.25)]);
        for (let i = 0; i < 3; i++) { const p = ARC[i], q = ARC[i + 1]; for (const k of [-1, 1]) face(P3(p[0], p[1], k), P3(q[0], q[1], k), P3(q[0], 3.45, k), P3(p[0], 3.45, k), WALL, ew ? d * k : 0, 0, ew ? 0 : s * k); face(P3(p[0], p[1], -1), P3(q[0], q[1], -1), P3(q[0], q[1], 1), P3(p[0], p[1], 1), 0xd8d2c2, ew ? 0 : -d, -1, ew ? -s : 0); }
      }
    });
    tx(T.roof, () => { const q = [[-3.4, -3.1], [3.4, -3.1], [3.4, 3.1], [-3.4, 3.1]]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; face([cx + a[0], eY + 0.05, cz + a[1]], [cx + b[0], eY + 0.05, cz + b[1]], [cx + b[0] * 0.5, eY + 1.7, cz + b[1] * 0.5], [cx + a[0] * 0.5, eY + 1.7, cz + a[1] * 0.5], i % 2 ? ROOF : 0x3a4f60, a[0] + b[0], 2, a[1] + b[1]); face([cx + a[0] * 0.5, eY + 1.7, cz + a[1] * 0.5], [cx + b[0] * 0.5, eY + 1.7, cz + b[1] * 0.5], [cx, eY + 6.2, cz], [cx, eY + 6.2, cz], i % 2 ? ROOF : 0x3a4f60, a[0] + b[0], 1.4, a[1] + b[1]); } });
    G.solid(cx - 3.0, cx + 3.0, eY, eY + 1.3, cz - 2.7, cz + 2.7); G.solid(cx - 1.1, cx + 1.1, eY + 1.3, eY + 3.6, cz - 1, cz + 1); tx(T.wood, () => G.ceil(cx, eY - 0.1, cz, 5.4, 4.8, 0x8a7050));
    bar([cx, eY + 6.0, cz], [cx, eY + 7.7, cz], 0.12, 0xd8c890); bar([cx, eY + 7.1, cz - 0.5], [cx, eY + 7.1, cz + 0.5], 0.12, 0xd8c890);
    const by = t + 2.75, bz = cz - 0.75; tx(T.wood, () => { bx(cx, by + 0.5, bz, 5.0, 0.26, 0.26, 0x5a4632); for (const s of [-1, 1]) bx(cx + s * 2.35, t, bz, 0.22, 3.5, 0.22, 0x5a4632); });
    tx(T.plaster, () => { G.cyl(cx, by + 0.36, bz, 0.16, 0.16, 0.2, 8, 0x4a4030); G.cyl(cx, by - 0.02, bz, 0.42, 0.2, 0.4, 12, 0xb8893a); G.cyl(cx, by - 0.62, bz, 0.52, 0.42, 0.6, 12, 0xa87a30); G.cyl(cx, by - 0.86, bz, 0.7, 0.52, 0.24, 12, 0xb8893a); G.ceil(cx, by - 0.8, bz, 0.9, 0.9, 0x3a2c18); bar([cx, by - 0.4, bz], [cx, by - 1.05, bz], 0.06, 0x3a3630); G.cyl(cx, by - 1.12, bz, 0.09, 0.09, 0.16, 6, 0x3a3630); bar([cx + 0.7, by + 0.6, bz], [cx + 0.9, t + 0.9, bz + 0.2], 0.03, 0xd8d0b8); });
    G.solid(cx - 0.55, cx + 0.55, by - 0.86, by + 0.4, bz - 0.55, bz + 0.55); bags(cx - 1.4, cz - 2.1, 2.2, true, 2, t); loot(cx + 1.8, cz - 1.8, 2, t); loot(cx - 1.6, cz + 0.4, 0, t);

    /* 예배당 안: 긴 걸상, 제대, 촛대, 풍금, 찬송 번호판 */
    const was = G.indoor(true);
    tx(T.wood, () => {
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { if (i === 1 && s > 0 || i === 4 && s < 0) continue; const x = X(6.9 + i * 1.25), z = Z(6.15 + s * 1.95 + 0.35); bx(x, F + 0.4, z, 0.42, 0.06, 2.3, 0x7a5636, false); bx(x + (0 - 0.2), F + 0.45, z, 0.06, 0.5, 2.3, 0x6a4a2e, false); for (const d of [-1.1, 1.1]) bx(x, F, z + d, 0.46, 0.75, 0.07, 0x5f4228, false); G.solid(x - 0.25, x + 0.22, F, F + 0.92, z - 1.15, z + 1.15); }
      bx(X(8.6), F, Z(9.3), 2.2, 0.4, 0.42, 0x7a5636); bar([X(10.0), F + 0.1, Z(4.0)], [X(11.9), F + 0.7, Z(4.5)], 0.42, 0x7a5636);      // 넘어진 걸상
      bx(X(16.4), F, Z(7), 2.4, 0.2, 5.4, 0x8a6a48); bx(X(16.6), F + 0.2, Z(7), 0.9, 0.95, 2.4, 0xd8d0bc); bx(X(16.6), F + 1.15, Z(7), 1.1, 0.08, 2.7, 0x6a4a2e, false); bx(X(15.5), F + 0.2, Z(4.9), 0.5, 1.1, 0.5, 0x6a4a2e); bx(X(15.35), F + 1.3, Z(4.9), 0.5, 0.05, 0.55, 0x5a3e26, false);
      bx(X(17.62), FL + 2.0, Z(7), 0.1, 2.2, 0.18, 0x5a3e26, false); bx(X(17.62), FL + 3.2, Z(7), 0.1, 0.18, 1.2, 0x5a3e26, false);
      bx(X(6.2), F, Z(10.4), 1.5, 1.15, 0.65, 0x5a3e26); bx(X(6.2), F + 0.75, Z(10.0), 1.3, 0.05, 0.25, 0xe8e2d0, false); bx(X(6.2), F, Z(9.5), 0.8, 0.45, 0.35, 0x6a4a2e, false);
    });
    tx(T.wood, () => { for (const a of [7.6, 10.9, 14.2]) { bx(X(a), FL + 4.42, Z(7), 0.24, 0.3, 7.9, 0x6a4a2e, false); for (const s of [-1, 1]) bar([X(a), FL + 3.5, Z(7 + s * 3.85)], [X(a), FL + 4.5, Z(7 + s * 2.8)], 0.18, 0x6a4a2e); } });
    for (const a of [7.6, 14.2]) { bar([X(a), FL + 4.42, Z(7)], [X(a), FL + 3.2, Z(7)], 0.03, IRON); tx(T.plaster, () => { for (let k = 0; k < 8; k++) { const p = (k / 8) * 6.2832, q = ((k + 1) / 8) * 6.2832; bar([X(a) + Math.cos(p) * 0.6, FL + 3.0, Z(7) + Math.sin(p) * 0.6], [X(a) + Math.cos(q) * 0.6, FL + 3.0, Z(7) + Math.sin(q) * 0.6], 0.06, 0x3a3630); if (k % 2) continue; bar([X(a) + Math.cos(p) * 0.6, FL + 3.0, Z(7) + Math.sin(p) * 0.6], [X(a), FL + 3.35, Z(7)], 0.03, 0x3a3630); bx(X(a) + Math.cos(p) * 0.6, FL + 3.03, Z(7) + Math.sin(p) * 0.6, 0.06, 0.18, 0.06, 0xf2ecd8, false); } }); }
    tx(T.plaster, () => { bx(X(16.6), F + 1.235, Z(7), 0.7, 0.012, 2.72, 0xe8e2d0, false); for (const d of [-1.0, 1.0]) { G.cyl(X(16.6), F + 1.23, Z(7 + d), 0.1, 0.03, 0.34, 6, 0xc8a24a); G.cyl(X(16.6), F + 1.55, Z(7 + d), 0.035, 0.035, 0.26, 5, 0xf2ecd8); bx(X(16.6), F + 1.82, Z(7 + d), 0.03, 0.06, 0.03, LIT, false); } bx(X(10), F + 0.012, Z(6.1), 9.6, 0.012, 1.3, 0x7a2f38, false); });
    G.indoor(was); sign('찬송 113 · 42 · 7', nv.x1 - 0.3, FL + 2.5, Z(9.6), 'w', 1.2, 0.5, { bg: '#3a2c1e', fg: '#e8dfc4' });
    glow(X(16.7), F + 0.23, Z(7), 'up', 4, 5, 0.9); glow(nv.x1 - 0.29, FL + 2.3, Z(7), 'w', 3.6, 3.2, 0.9);
    loot(X(14.4), Z(8.6), 2); loot(X(9.0), Z(6.0), 0); loot(X(13.2), Z(5.4), 0);

    /* 사제관: 두 층, 뒷마당 텃밭 */
    const ho = G.bld({ x: X(-7.2), z: Z(-11.4), w: 8.6, d: 7, n: 2, h: 2.9, wall: 0xf6e6be, base: 0xd6cdb6, trim: 0x7d8f80, tex: T.plaster, floor: 0x8a7050, roof: 'gable', roofC: 0x7a4a38, stair: 'nw', doors: [{ s: 's', c: 1.6, w: 1.3 }, { s: 'e', c: 1.6, w: 1.1 }], win: { w: 1.25, h: 1.2, sill: 0.95, gap: 3.0 }, use: 'home', loot: 1, extras: true });
    tx(T.wood, () => { for (const a of [-9.6, -7.1, -4.4]) { bx(X(a), Y, Z(-5.9), 0.16, 2.5, 0.16, 0x6a5a44); } G.quad([X(-11.6), Y + 2.95, Z(-7.88)], [X(-2.8), Y + 2.95, Z(-7.88)], [X(-2.8), Y + 2.5, Z(-5.6)], [X(-11.6), Y + 2.5, Z(-5.6)], 0x6d7f72, true); bx(X(-9.4), Y, Z(-7.2), 1.8, 0.42, 0.5, 0x8a6a48); });
    G.plat(X(-7.2), Z(-6.8), 8.8, 2.2, Math.max(ht(X(-3), Z(-6)), ho.y) - 0.02, 0xa29c8e, T.stone);
    /* 종지기 헛간 */
    G.bld({ x: X(8.6), z: Z(-14.4), w: 5.4, d: 4.6, n: 1, h: 2.7, wall: 0x9a7a54, trim: 0x5a4632, tex: T.wood, floor: 0x7a6a52, stair: false, roof: 'shed', roofC: 0x5a6468, rh: 0.7, doors: [{ s: 's', c: 0.6, w: 1.6 }, { s: 'w', c: 0.4, w: 1.0 }], win: { w: 1.0, h: 0.8, sill: 1.2, gap: 2.4, sides: 'ne' }, use: 'store', loot: 1, extras: false, canopy: false });
    logs(X(12.2), Z(-13.8), false, 2.6); drum(X(5.2), Z(-12.8), 0x4a6a8a); bx(X(4.9), Y, Z(-14.4), 0.8, 0.8, 1.0, 0x6a5a44); buoys(X(12.4), Z(-11.6), 4);

    /* 뒤뜰의 낮은 돌: 모양이 셋이고, 몇은 기울거나 쓰러졌다 */
    const stoneAt = (a, b, k) => {
      const x = X(a), z = Z(b), g = ht(x, z), c = [0x9a968c, 0x8a8880, 0xaaa496][k % 3];
      tx(T.concrete, () => {
        if (k % 5 === 4) { bx(x, g - 0.05, z, 0.8, 0.24, 1.2, c); return; }
        bx(x, g - 0.1, z, 0.95, 0.24, 0.5, 0x7a776e, false);
        if (k % 3 === 0) { bx(x, g + 0.12, z, 0.7, 0.75, 0.2, c, false); tube([x, g + 0.87, z - 0.1], [x, g + 0.87, z + 0.1], 0.35, 0.35, 8, c, true); }
        else if (k % 3 === 1) { bx(x, g + 0.12, z, 0.2, 1.05, 0.16, c, false); bx(x, g + 0.68, z, 0.66, 0.2, 0.16, c, false); }
        else { bx(x, g + 0.12, z, 0.62, 0.9, 0.3, c, false); bx(x, g + 1.02, z, 0.75, 0.12, 0.42, dim(c, 0.9), false); }
        G.solid(x - 0.4, x + 0.4, g, g + (k % 3 === 1 ? 1.1 : 1.0), z - 0.15, z + 0.15);
      });
    };
    [[-18.4, -3.8], [-16.4, -4.0], [-14.2, -3.7], [-17.4, -0.9], [-15.2, -1.2], [-18.6, 1.8], [-16.6, 2.2], [-14.4, 1.6], [-12.2, -4.2], [-12.0, -1.0], [6.0, 14.4], [8.0, 15.2], [6.4, 17.2], [9.2, 13.8], [3.6, 16.0], [1.4, 14.0], [1.0, 16.8]].forEach((q, i) => stoneAt(q[0], q[1], i));
    const S = (x, z, len, ax, h) => dry(X(x), Z(z), len, ax, h || 1.1);
    S(-20.6, -6.2, 10.4, true); S(-20.6, -6, 10.6, false); S(-20.4, 4.4, 2.6, true); S(-10.2, -5.0, 2.6, false); S(-3.2, 11.6, 7.6, false); S(-3, 19.2, 8.4, true); S(7.8, 19.2, 3.2, true); S(17.8, 13.2, 3, true); S(18.8, -1.4, 4.6, false); S(8, -0.6, 4, true, 0.9);
    S(-18.6, -18.2, 7, true); S(-18.6, -18, 7.6, false); S(-1.0, -17.4, 4.6, false); S(13.4, -17.4, 6.6, false);
    /* 호두나무와 둘러앉는 돌, 그네 */
    G.plant('broad', X(1.3), Z(-10.4), 1.6); tx(T.stone, () => { for (const [a, b, sx, sz] of [[0, -1.4, 3.2, 0.42], [0, 1.4, 3.2, 0.42], [-1.4, 0, 0.42, 2.4], [1.4, 0, 0.42, 2.4]]) bx(X(1.3 + a), Y - 0.1, Z(-10.4 + b), sx, 0.55, sz, 0xa29c8e); });
    tx(T.wood, () => { for (const d of [-0.25, 0.25]) bar([X(3.7 + d), Y + 3.4, Z(-9.4)], [X(3.7 + d), Y + 0.5, Z(-9.4)], 0.03, 0xc8b890); bar([X(1.6), Y + 3.4, Z(-10.2)], [X(4.4), Y + 3.42, Z(-9.2)], 0.16, 0x5a4632); bx(X(3.7), Y + 0.46, Z(-9.4), 0.62, 0.05, 0.26, 0x8a6a48, false); });
    for (const [a, b, r] of [[-11.8, -4.6, 'camellia'], [18.7, 14.4, 'camellia'], [-21.8, 8.6, 'pine'], [21.6, 3.4, 'pine'], [-20.4, -13.4, 'pine'], [3.4, -19.8, 'pine'], [17.6, -19.4, 'broad'], [4.6, 21.6, 'pine'], [20.6, 20.4, 'pine'], [6.6, 33.6, 'pine'], [19.4, 32.4, 'broad'], [9.4, 25.6, 'camellia'], [16.8, 27.6, 'camellia']]) G.plant(r, X(a), Z(b), 0.95 + ((a * 7 + b * 3) % 5) * 0.03);
    for (const [a, b] of [[-15, -15], [-14.8, -13], [-13, -15.4], [-13.2, -12.6], [-12.6, -10.6]]) G.plant('crop', X(a), Z(b), 1); for (const [a, b] of [[-2.4, 3.2], [-2.4, 10.8], [5.6, 12.2], [-10.8, -6.6]]) G.plant('flower', X(a), Z(b), 0.8);

    /* 긴 돌층계: 바닷가에서 언덕까지 네 토막, 쉬는 자리마다 등롱 기둥. 양옆 담은 층계를 따라 오른다 */
    const SX = 13, W = 3.0, zB = 43.5, low = ht(X(SX), Z(zB)), nF = 4, rise = (Y - low) / nF, m = Math.max(4, Math.ceil(rise / 0.2)), RUN = 0.4, land = (zB - 18.2 - nF * m * RUN) / nF;
    let y = low, z = zB;
    for (let f = 0; f < nF; f++) {
      const z0 = z, art = [];
      for (let i = 0; i < m; i++) { const h = y + (rise * (i + 1)) / m, b = z - RUN * (i + 0.5), g = Math.min(ht(X(SX), Z(b)), h) - 0.4; tx(T.concrete, () => G.box(X(SX), (g + h) / 2, Z(b), W, h - g, RUN, i % 2 ? 0xc4bca8 : 0xd2cab6)); art.push([h - rise / m, h, Z(b + RUN / 2) + 0.012]); G.decks.push({ x0: X(SX - W / 2), x1: X(SX + W / 2), z0: Z(b - RUN / 2), z1: Z(b + RUN / 2), y: h }); }
      sign('', X(SX), y + rise / 2, Z(zB), 's', W - 0.1, rise, { draw: stairArt(f), strips: art, px: 120, clean: true });      // 챌판마다 한 줄씩 그린 그림: 아래에서 보면 이어진다
      y += rise; z -= m * RUN;
      if (f < nF - 1 || land > 0.3) { G.plat(X(SX), Z(z - land / 2), W, land, y + 0.02, 0xcac2ae, T.concrete); }
      const zm = z - land;
      for (const s of [-1, 1]) {                             // 옆담: 층계 옆은 비스듬한 갓돌, 쉼터 옆은 반듯하게
        const x = SX + s * (W / 2 + 0.22), lo = Math.min(ht(X(x), Z(z0)), ht(X(x), Z(zm)), y - rise) - 0.4;
        tx(T.stone, () => { for (let k = 0; k < 2; k++) { const za = z0 - ((z0 - z) * k) / 2, zb = z0 - ((z0 - z) * (k + 1)) / 2, h = y - rise + (rise * (k + 1)) / 2 + 0.72; G.box(X(x), (lo + h) / 2, Z((za + zb) / 2), 0.44, h - lo, za - zb, 0x9a968c); } if (!(f === 1 && s > 0) && !(f === 2 && s < 0)) G.box(X(x), (lo + y + 0.78) / 2, Z((z + zm) / 2), 0.44, y + 0.78 - lo, z - zm, 0xa29e94); });
        tx(T.concrete, () => { bx(X(x), y - 0.2, Z(z), 0.56, 1.75, 0.56, 0xb4aea0); bx(X(x), y + 1.55, Z(z), 0.72, 0.1, 0.72, TRIM, false); });
        tx(T.plaster, () => { bx(X(x), y + 1.95, Z(z), 0.62, 0.05, 0.62, 0x4a4a44, false); bx(X(x), y + 1.65, Z(z), 0.3, 0.34, 0.3, f % 2 === (s > 0 ? 1 : 0) ? LIT : 0xb8b4a4, false); G.cyl(X(x), y + 1.99, Z(z), 0.34, 0.04, 0.26, 4, 0x4a4a44, 0.785); });
      }
      if (f === 1 || f === 2) loot(X(SX + (f === 1 ? 0.7 : -0.7)), Z(z - land * 0.5), 0);
      z = zm;
    }

    /* 층계 위의 돌문과 아래의 쉼터 */
    tx(T.concrete, () => { for (const s of [-1, 1]) bx(X(SX + s * 1.85), Y, Z(17.6), 0.7, 3.2, 0.7, 0xc9c2b2); bx(X(SX), Y + 3.2, Z(17.6), 5.2, 0.45, 0.8, 0xc9c2b2); G.ceil(X(SX), Y + 3.19, Z(17.6), 5.2, 0.8, 0xa8a090); bx(X(SX), Y + 3.65, Z(17.6), 4.2, 0.22, 0.95, 0x8a8478, false); });
    sign('종소리 언덕', X(SX), Y + 3.43, Z(18.02), 's', 2.6, 0.36, { fg: '#3a342a' });
    boxAt(X(9.6), ht(X(9.6), Z(42.4)), Z(42.4), 1.0, 0x8a6a3a); boxAt(X(16.8), ht(X(16.8), Z(41)), Z(41), 1.1); tx(T.wood, () => { bx(X(17), ht(X(17), Z(44.6)) + 0.38, Z(44.6), 2.2, 0.1, 0.5, 0x8a6a48); for (const d of [-0.9, 0.9]) bx(X(17 + d), ht(X(17), Z(44.6)) - 0.1, Z(44.6), 0.12, 0.5, 0.42, 0x6a4e34, false); }); loot(X(10.4), Z(44), 0);
    /* 뒤뜰 서쪽 담에 붙인 촛불 벽감: 아직 누가 불을 켜 둔다 */
    { const q = X(-19.95), z = Z(-1), g = ht(q, z); tx(T.stone, () => { for (const s of [-1, 1]) bx(q, g - 0.2, z + s * 0.95, 0.9, 2.0, 0.34, 0xa29c8e); bx(q - 0.33, g - 0.2, z, 0.24, 2.0, 1.6, 0x8c8780); }); tx(T.concrete, () => { bx(q + 0.02, g + 1.8, z, 1.1, 0.2, 2.5, 0xc9c2b2); bx(q + 0.02, g + 2.0, z, 0.8, 0.16, 1.7, 0xb8b1a0, false); bx(q + 0.08, g - 0.1, z, 0.6, 0.75, 1.56, 0xb8b1a0); G.ceil(q, g + 1.79, z, 1.0, 1.6, 0x77736a); });
      tx(T.plaster, () => { G.cyl(q, g + 0.65, z, 0.2, 0.1, 0.62, 8, 0xe6dfcd); G.cyl(q, g + 1.25, z, 0.1, 0.09, 0.2, 7, 0xe6dfcd); for (const [d, h, e] of [[-0.6, 0.2, 0.05], [-0.42, 0.12, 0.2], [-0.3, 0.26, 0], [0.36, 0.16, 0.18], [0.5, 0.28, 0.02], [0.64, 0.1, 0.14]]) { G.cyl(q + e, g + 0.65, z + d, 0.045, 0.045, h, 6, 0xf2ecd8); bx(q + e, g + 0.65 + h, z + d, 0.025, 0.07, 0.025, LIT, false); } }); glow(q - 0.2, g + 1.1, z, 'e', 1.9, 1.8, 1.6); glow(q + 0.1, g + 0.66, z, 'up', 1.2, 1.8, 1.4); }
    /* 종탑에서 사제관과 헛간까지 늘어뜨린 깃발 줄: 찻길 위 5 m */
    pennants([cx - 3.0, FL + 7.4, cz - 2.6], [X(-3.0), Y + 5.9, Z(-8.2)], 18, 0.9, [0xe9e2cf, 0x2f6f9a, 0xe2b04a]); pennants([cx + 2.6, FL + 7.4, cz - 2.75], [X(6.6), Y + 3.5, Z(-12.1)], 20, 0.7, [0xe2b04a, 0xe9e2cf, 0x2f6f9a]);
    /* 앞마당: 알림판, 자전거 세우는 틀, 짐수레, 물 긷는 펌프 */
    tx(T.wood, () => { for (const d of [-1.05, 1.05]) bx(X(-4.8), Y - 0.1, Z(12.8 + d), 0.12, 2.1, 0.12, PLANK, false); bx(X(-4.8), Y + 1.95, Z(12.8), 0.5, 0.08, 2.6, 0x5a4632, false); }); sign('이번 주 말씀', X(-4.84), Y + 1.4, Z(12.8), 'w', 1.9, 0.9, { bg: '#d8cfb4', fg: '#3a342a', sub: '재가 내려도 종은 울린다', board: 0x6a5038 }); G.solid(X(-4.9), X(-4.7), Y + 0.8, Y + 1.95, Z(11.7), Z(13.9));
    tx(T.plaster, () => { G.cyl(X(-4.2), Y, Z(-3.6 - 1.9), 0.12, 0.1, 0.95, 7, 0x3f6078); bar([X(-4.2), Y + 0.9, Z(-5.5)], [X(-3.6), Y + 1.25, Z(-5.5)], 0.06, 0x3f6078); bar([X(-4.2), Y + 0.75, Z(-5.5)], [X(-4.2), Y + 0.62, Z(-5.1)], 0.07, 0x3f6078); bx(X(-4.2), Y - 0.05, Z(-4.8), 0.9, 0.35, 0.8, 0xa29c8e); });
    bags(X(-3.6), Z(8.2), 2.6, false, 3); boxAt(X(-1.2), Y, Z(11.0), 0.95, 0x8a6a3a); boxAt(X(-1.9), Y, Z(-14.0), 1.0); S(-1.4, -7.6, 2.8, true, 1.0); loot(X(-16), Z(0.5), 0); loot(X(4.2), Z(14.4), 0); loot(X(-3.8), Z(-13.4), 0); loot(X(15.2), Z(-16.8), 0);
    ashPile(X(-9.8), Z(-16.6), 1.3, 0.35); ashPile(X(17.4), Z(12.4), 1.0, 0.3); ashPile(X(-1.8), Z(4.6), 0.9, 0.25);
    G.carSpots.push({ x: X(-17.6), z: Z(7.3), a: -0.93 }, { x: X(17.4), z: Z(-13), a: 1.95 });
  });

})();
