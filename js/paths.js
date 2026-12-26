/* 잿빛 고리 · paths — 장소를 잇는 길(자료는 roads.js). 길을 따라 땅을 깎고 메워 고르게 하고, 땅 색·풀·나무·바위가 길을 비켜 가게 한다.
   큰길(절반 너비 3 m)은 차가 다니는 자갈길, 오솔길(1.3 m)은 사람이 다녀 풀이 벗겨진 흙길이다 */
(function () {
  'use strict';
  const G = window.G, D = window.ISLE_ROADS || { roads: [], bridges: [] }, SIZE = G.cfg.SIZE, SEG = G.cfg.SEG, HALF = SIZE / 2, segs = [];
  G.PATHS = [];                                              // 길마다 [[x, z], …], w는 길의 절반 너비
  for (const r of D.roads) {
    const p = [];
    for (let i = 1; i + 1 < r.length; i += 2) p.push([r[i], r[i + 1]]);
    p.w = r[0]; G.PATHS.push(p);
  }
  /* 다리: 강을 x축 방향으로 건넌다. 상판을 걷고 달릴 수 있다(모양은 places9.js가 만든다) */
  G.BRIDGES = D.bridges.map((b) => ({ x: b[0], z: b[1], half: b[2], y: b[3], w: b[4], x0: b[0] - b[2], x1: b[0] + b[2] }));

  /* ── 땅 고르기 ── 길을 3 m마다 재서 앞뒤로 고르게 만든 높이를 길 너비만큼 땅에 새기고, 바깥 8 m에서 원래 땅으로 잇는다 */
  (function grade() {
    const N = SEG + 1, cell = SIZE / SEG, hg = G.hgrid, bk = new Map();
    for (const p of G.PATHS) {
      const S = [];
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3));
        for (let k = i ? 1 : 0; k <= n; k++) S.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
      }
      let y = S.map((q) => Math.max(1.3, G.heightAt(q[0], q[1])));
      const lock = S.map((q, i) => i === 0 || i === S.length - 1 || G.flatW(q[0], q[1]) > 0.98);      // 길 끝과 다진 땅은 그 높이 그대로
      for (const b of G.BRIDGES) for (const i of [0, S.length - 1]) if (Math.abs(S[i][1] - b.z) < 0.6 && (Math.abs(S[i][0] - b.x0) < 2 || Math.abs(S[i][0] - b.x1) < 2)) y[i] = b.y;
      for (let it = 0; it < 60; it++) {                      // 앞뒤 높이로 거듭 고른다(3 m마다 재므로 60번이면 앞뒤 20 m쯤이 섞인다)
        const q = y.slice();
        for (let i = 1; i < y.length - 1; i++) if (!lock[i]) q[i] = y[i] * 0.34 + (y[i - 1] + y[i + 1]) * 0.33;
        y = q;
      }
      const w0 = p.w + 0.8, w1 = p.w + (p.w > 2 ? 9 : 5), R = Math.ceil(w1 / cell);
      for (let i = 0; i < S.length; i++) {
        const gx = Math.round((S[i][0] + HALF) / cell), gz = Math.round((S[i][1] + HALF) / cell);
        for (let iz = gz - R; iz <= gz + R; iz++) for (let ix = gx - R; ix <= gx + R; ix++) {
          if (ix < 0 || iz < 0 || ix >= N || iz >= N) continue;
          const x = -HALF + ix * cell, z = -HALF + iz * cell, d = Math.hypot(x - S[i][0], z - S[i][1]);
          if (d >= w1) continue;
          const k = d <= w0 ? 1 : G.smooth(1 - (d - w0) / (w1 - w0)), key = iz * N + ix, o = bk.get(key);
          if (!o) bk.set(key, [k, y[i] * k, k, d]); else { const m = 1 / (0.4 + d * d); o[0] = Math.max(o[0], k); o[3] = Math.min(o[3], d); o[1] += y[i] * k * m; o[2] += k * m; }
        }
      }
    }
    bk.forEach((o, key) => {
      const x = -HALF + (key % N) * cell, z = -HALF + ((key / N) | 0) * cell;
      if (G.riverD(x, z) < 3) return;                         // 강바닥은 메우지 않는다
      hg[key] = G.lerp(hg[key], o[1] / o[2], o[0]);
    });
    /* 다리 양 끝: 길은 다리 앞에서 짧게 끝나 상판보다 낮게 남는다. 상판 높이에서 12 m에 걸쳐 원래 땅으로 내려가게 돋운다(차와 사람이 턱에 걸리지 않는다) */
    for (const b of G.BRIDGES) for (const e of [-1, 1]) {
      const X = e < 0 ? b.x0 : b.x1, h = b.w / 2 + 1, L = 11;
      for (let iz = Math.floor((b.z - h - 5 + HALF) / cell); iz <= (b.z + h + 5 + HALF) / cell; iz++) for (let ix = Math.floor((X - 14 + HALF) / cell); ix <= (X + 14 + HALF) / cell; ix++) {
        const u = (-HALF + ix * cell - X) * e, v = Math.abs(-HALF + iz * cell - b.z), i = iz * N + ix;
        if (u < -0.6) continue;
        const k = G.smooth(G.clamp(1 - (u - 1.2) / L, 0, 1)) * G.smooth(G.clamp(1 - (v - h) / 5, 0, 1));
        hg[i] = Math.max(hg[i], G.lerp(hg[i], b.y - 0.04, k));
      }
    }
  })();

  /* ── 길까지의 거리 ── 길 토막을 20 m 칸에 나눠 담아 둔다: 그 칸에서 20 m 안에 올 수 있는 토막만 본다 */
  for (const p of G.PATHS) for (let i = 0; i < p.length - 1; i++) segs.push([p[i][0], p[i][1], p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1], p.w - 1]);
  const CS = 20, GN = Math.ceil(SIZE / CS), cells = new Array(GN * GN).fill(null);
  segs.forEach((s) => {
    const c0 = Math.max(0, Math.floor((Math.min(s[0], s[0] + s[2]) - CS + HALF) / CS)), c1 = Math.min(GN - 1, Math.floor((Math.max(s[0], s[0] + s[2]) + CS + HALF) / CS));
    const r0 = Math.max(0, Math.floor((Math.min(s[1], s[1] + s[3]) - CS + HALF) / CS)), r1 = Math.min(GN - 1, Math.floor((Math.max(s[1], s[1] + s[3]) + CS + HALF) / CS));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) (cells[r * GN + c] || (cells[r * GN + c] = [])).push(s);
  });
  /* 가장 가까운 길까지의 거리(m). 오솔길 너비를 기준으로 재서, 큰길은 넓은 만큼 가깝게 나온다(1이면 길 가장자리).
     20 m 넘게 떨어져 있으면 정확하지 않다(멀다는 뜻으로 큰 값을 돌려준다) */
  G.pathD = function (x, z) {
    const c = Math.floor((x + HALF) / CS), r = Math.floor((z + HALF) / CS), list = c < 0 || r < 0 || c >= GN || r >= GN ? null : cells[r * GN + c];
    if (!list) return 99;
    let best = 1e9;
    for (let i = 0; i < list.length; i++) {
      const s = list[i], px = x - s[0], pz = z - s[1], t = G.clamp((px * s[2] + pz * s[3]) / (s[2] * s[2] + s[3] * s[3]), 0, 1);
      const ex = px - s[2] * t, ez = pz - s[3] * t, d = Math.sqrt(ex * ex + ez * ez) - s[4];
      if (d < best) best = d;
    }
    return best < 0 ? 0 : best;
  };
  /* 길 한가운데는 1, 가장자리에서 2.4 m 밖은 0 */
  G.pathK = (x, z) => G.clamp(1 - (G.pathD(x, z) - 1) / 2.4, 0, 1);

  /* ── 길을 따라가는 길 찾기 ── 길 위의 점을 14 m쯤마다 잇고, 서로 가까운 길 끝을 이어 그물로 만든다(봇과 차가 먼 곳에 갈 때 쓴다) */
  const node = [], link = [];
  function addNode(x, z, w) { node.push([x, z, w]); link.push([]); return node.length - 1; }
  function join(a, b) { if (a === b || link[a].some((l) => l[0] === b)) return; const d = Math.hypot(node[a][0] - node[b][0], node[a][1] - node[b][1]); link[a].push([b, d]); link[b].push([a, d]); }
  for (const p of G.PATHS) {
    let last = addNode(p[0][0], p[0][1], p.w), acc = 0;
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 14));
      for (let k = 1; k <= n; k++) {                         // 곧게 뻗은 긴 구간도 14 m마다 끊는다
        acc += l / n;
        if (acc < 10 && !(i === p.length - 1 && k === n)) continue;
        const q = addNode(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, p.w);
        join(last, q); last = q; acc = 0;
      }
    }
  }
  for (const b of G.BRIDGES) join(addNode(b.x0 - 1, b.z, 3), addNode(b.x1 + 1, b.z, 3));
  const NC = 24, NG = Math.ceil(SIZE / NC), nb = new Map();
  node.forEach((n, i) => { const k = Math.floor((n[1] + HALF) / NC) * NG + Math.floor((n[0] + HALF) / NC); if (!nb.has(k)) nb.set(k, []); nb.get(k).push(i); });
  function nodesNear(x, z, R, fn) {
    const c0 = Math.floor((x - R + HALF) / NC), c1 = Math.floor((x + R + HALF) / NC), r1 = Math.floor((z + R + HALF) / NC);
    for (let r = Math.floor((z - R + HALF) / NC); r <= r1; r++) for (let c = c0; c <= c1; c++) { const L = nb.get(r * NG + c); if (L) for (const i of L) { const d = Math.hypot(node[i][0] - x, node[i][1] - z); if (d <= R) fn(i, d); } }
  }
  node.forEach((n, i) => { if (link[i].length < 2) nodesNear(n[0], n[1], 17, (j) => join(i, j)); });      // 길 끝은 곁을 지나는 길에 잇는다
  G.ROADNET = { node: node, link: link };
  /* 가장 가까운 길 위의 점 {x, z, d}(R m 안에 없으면 null) */
  G.nearRoad = function (x, z, R) { let b = -1, bd = 1e9; nodesNear(x, z, R || 120, (i, d) => { if (d < bd) { bd = d; b = i; } }); return b < 0 ? null : { x: node[b][0], z: node[b][1], d: bd, w: node[b][2], i: b }; };
  /* 두 곳 사이를 길로 가는 점들 [{x, z}, …]. 길이 둘 다에게서 멀거나 돌아가는 편이 훨씬 길면 null */
  const cost = new Float32Array(node.length), prev = new Int32Array(node.length), seen = new Uint32Array(node.length);
  let stamp = 0;
  G.roadRoute = function (x0, z0, x1, z1) {
    const a = G.nearRoad(x0, z0, 160), b = G.nearRoad(x1, z1, 160);
    if (!a || !b || a.i === b.i) return null;
    stamp += 2;
    const open = [a.i], gx = node[b.i][0], gz = node[b.i][1];
    cost[a.i] = 0; prev[a.i] = -1; seen[a.i] = stamp;
    while (open.length) {
      let m = 0, mv = 1e9;
      for (let i = 0; i < open.length; i++) { const n = open[i], v = cost[n] + Math.hypot(node[n][0] - gx, node[n][1] - gz); if (v < mv) { mv = v; m = i; } }
      const n = open[m]; open[m] = open[open.length - 1]; open.pop();
      if (n === b.i) break;
      seen[n] = stamp + 1;
      for (const l of link[n]) {
        const c = cost[n] + l[1];
        if (seen[l[0]] === stamp + 1 || (seen[l[0]] === stamp && c >= cost[l[0]])) continue;
        if (seen[l[0]] !== stamp) open.push(l[0]);
        cost[l[0]] = c; prev[l[0]] = n; seen[l[0]] = stamp;
      }
    }
    if (seen[b.i] < stamp) return null;
    const out = [];
    for (let n = b.i; n !== -1; n = prev[n]) out.push({ x: node[n][0], z: node[n][1] });
    return out.reverse();
  };
})();
