/* 잿빛 고리 · nav2 — 건물 안 위층까지 가는 길. nav.js는 땅 한 겹만 알아서, 층계가 있는 건물(kit.js의 G.blds·G.stairs)은 층마다 0.4 m 칸을 따로 재고 층계로 잇는다.
   G.levelAt(x, y, z)      → 그 자리가 어느 건물 몇 층인가 {b, f}(땅이나 집 밖이면 null, 옥상은 f = 층수)
   G.upEntry(x, y, z)      → 위층의 그 자리로 가려면 먼저 가야 하는 1층 층계 밑 {x, z, y}
   G.upPath(x0,y0,z0, x1,y1,z1) → 같은 건물 안에서 층을 오르내리는 길 [{x, y, z}, …]. 없으면 null */
(function () {
  'use strict';
  const G = window.G, C = 0.4, R = 0.27, BC = 40, OFF = 4000, bcell = new Map(), maps = new Map(), near = [];
  let bn = -1;
  function index() {
    bcell.clear(); maps.clear(); bn = G.blds.length;
    G.blds.forEach((b, i) => {
      b.id = i; b.up = [];
      for (let r = Math.floor((b.z0 + OFF) / BC); r <= Math.floor((b.z1 + OFF) / BC); r++) for (let c = Math.floor((b.x0 + OFF) / BC); c <= Math.floor((b.x1 + OFF) / BC); c++) {
        const k = r * 1000 + c;
        if (!bcell.has(k)) bcell.set(k, []);
        bcell.get(k).push(b);
      }
    });
    for (const s of G.stairs) G.blds[s.b].up[s.f] = s;
  }
  G.bldAt = function (x, z) {
    if (bn !== G.blds.length) index();
    const L = bcell.get(Math.floor((z + OFF) / BC) * 1000 + Math.floor((x + OFF) / BC));
    if (L) for (let i = 0; i < L.length; i++) { const b = L[i]; if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) return b; }
    return null;
  };
  const yOf = (b, f) => (f >= b.n ? b.top : b.floorY(f));
  const levelOf = (b, y) => { for (let f = b.n; f >= 0; f--) if (y > yOf(b, f) - 0.75) return f; return 0; };
  G.levelAt = function (x, y, z) {
    const b = G.bldAt(x, z);
    if (!b) return null;
    const f = levelOf(b, y);
    return f > 0 ? { b: b, f: f } : null;
  };

  /* 한 층의 빈칸: 몸통 높이에 상자가 있거나 바닥이 없는 칸(층계 구멍)은 막힌 칸 */
  function floorMap(b, f) {
    const key = b.id * 16 + f;
    let m = maps.get(key);
    if (m) return m;
    const w = Math.ceil((b.x1 - b.x0) / C) + 2, h = Math.ceil((b.z1 - b.z0) / C) + 2, x0 = b.x0 - C, z0 = b.z0 - C, y = yOf(b, f), g = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = x0 + (i + 0.5) * C, z = z0 + (j + 0.5) * C;
      if (f && (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || Math.abs(G.standAt(x, z, y + 0.1) - y) > 0.62)) g[j * w + i] = 1;
    }
    for (const q of G.nearBoxes(b.x0 - 1, b.x1 + 1, b.z0 - 1, b.z1 + 1, near, true)) {
      if (q.y1 < y + 0.45 || q.y0 > y + 1.6 || q.door) continue;
      const i0 = Math.max(0, Math.floor((q.x0 - R - x0) / C)), i1 = Math.min(w - 1, Math.floor((q.x1 + R - x0) / C)), j0 = Math.max(0, Math.floor((q.z0 - R - z0) / C)), j1 = Math.min(h - 1, Math.floor((q.z1 + R - z0) / C));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + (i + 0.5) * C, z = z0 + (j + 0.5) * C;
        if (x > q.x0 - R && x < q.x1 + R && z > q.z0 - R && z < q.z1 + R) g[j * w + i] = 1;
      }
    }
    maps.set(key, (m = { w: w, h: h, x0: x0, z0: z0, y: y, g: g }));
    return m;
  }
  const cellOf = (m, x, z) => {                              // 막힌 칸이면 둘레 1.2 m 안의 빈칸
    const i = G.clamp(Math.floor((x - m.x0) / C), 0, m.w - 1), j = G.clamp(Math.floor((z - m.z0) / C), 0, m.h - 1);
    if (!m.g[j * m.w + i]) return j * m.w + i;
    let best = -1, bd = 1e9;
    for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) {
      const a = i + di, c = j + dj, d = di * di + dj * dj;
      if (a >= 0 && c >= 0 && a < m.w && c < m.h && d < bd && !m.g[c * m.w + a]) { bd = d; best = c * m.w + a; }
    }
    return best;
  };
  function clear(m, a, b) {
    const ax = a % m.w, az = (a / m.w) | 0, bx = b % m.w, bz = (b / m.w) | 0, n = Math.max(Math.abs(bx - ax), Math.abs(bz - az)) * 2 || 1;
    for (let i = 1; i < n; i++) if (m.g[Math.round(az + ((bz - az) * i) / n) * m.w + Math.round(ax + ((bx - ax) * i) / n)]) return false;
    return true;
  }
  /* 한 층 안의 길(너비 우선: 칸이 많아야 이삼천이라 가볍다). out에 꺾이는 점을 잇는다 */
  function onFloor(b, f, x0, z0, x1, z1, out) {
    const m = floorMap(b, f), s = cellOf(m, x0, z0), t = cellOf(m, x1, z1);
    if (s < 0 || t < 0) return false;
    if (s !== t) {
      const from = new Int32Array(m.w * m.h).fill(-2), Q = [s];
      from[s] = -1;
      for (let q = 0; q < Q.length && from[t] === -2; q++) {
        const c = Q[q], cx = c % m.w, cz = (c / m.w) | 0;
        for (let k = 0; k < 8; k++) {
          const nx = cx + [1, -1, 0, 0, 1, 1, -1, -1][k], nz = cz + [0, 0, 1, -1, 1, -1, 1, -1][k], n = nz * m.w + nx;
          if (nx < 0 || nz < 0 || nx >= m.w || nz >= m.h || from[n] !== -2 || m.g[n]) continue;
          if (k > 3 && (m.g[cz * m.w + nx] || m.g[nz * m.w + cx])) continue;
          from[n] = c; Q.push(n);
        }
      }
      if (from[t] === -2) return false;
      const L = [];
      for (let c = t; c !== -1; c = from[c]) L.push(c);
      L.reverse();
      for (let i = 0; i < L.length - 1;) {
        let j = L.length - 1;
        while (j > i + 1 && !clear(m, L[i], L[j])) j--;
        if (j < L.length - 1) out.push({ x: m.x0 + ((L[j] % m.w) + 0.5) * C, y: m.y, z: m.z0 + (((L[j] / m.w) | 0) + 0.5) * C });
        i = j;
      }
    }
    out.push({ x: x1, y: m.y, z: z1 });
    return true;
  }
  G.upEntry = function (x, y, z) {
    const b = G.bldAt(x, z), s = b && b.up[0];
    return s ? { x: s.x0, z: s.z0, y: s.y0, b: b } : null;
  };
  G.upPath = function (x0, y0, z0, x1, y1, z1) {
    const b = G.bldAt(x1, z1) || G.bldAt(x0, z0);
    if (!b) return null;
    const out = [], f1 = levelOf(b, y1);
    let f = levelOf(b, y0), x = x0, z = z0;
    /* 층계 위에 서 있으면(층과 층 사이) 그 층계의 가까운 끝에서 시작한다 */
    for (let guard = 0; f !== f1 && guard < 12; guard++) {
      const up = f1 > f, s = b.up[up ? f : f - 1];
      if (!s) return null;
      if (!onFloor(b, f, x, z, up ? s.x0 : s.x1, up ? s.z0 : s.z1, out)) return null;
      out.push(up ? { x: s.x1, y: s.y1, z: s.z1 } : { x: s.x0, y: s.y0, z: s.z0 });
      x = up ? s.x1 : s.x0; z = up ? s.z1 : s.z0; f += up ? 1 : -1;
    }
    if (!onFloor(b, f, x, z, x1, z1, out)) return null;
    return out;
  };
  G.navUpReset = () => { bn = -1; };                         // 건물 안의 상자가 바뀌었을 때(시험용)
})();
