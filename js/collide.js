/* 잿빛 고리 · collide — 밀어내기와 광선 검사 */
(function () {
  'use strict';
  const G = window.G;

  /* 고정된 상자(건물·담·바위·나무)를 12 m 칸에 나눠 담아 둔다: 밀어내기와 광선 검사가 가까운 상자만 본다.
     (섬이 커져 상자가 만 개를 훌쩍 넘는데, 봇 마흔일곱이 프레임마다 전부 훑으면 계산이 튄다.)
     섬을 짓는 동안에는 상자가 늘 때마다 뒤따라 담고(나무가 집을 비켜 서는지 보느라 벌써 여러 번 묻는다), buildBoxGrid로 잠근다.
     잠근 뒤에 더해진 상자(차·보급 상자·출발 발판)는 움직이므로 하나씩 본다 */
  const GC = 12, HALF = G.cfg.SIZE / 2 + 96, GW = Math.ceil((HALF * 2) / GC), grid = new Array(GW * GW).fill(null), nb = [];
  let nStat = 0, locked = false, seen = new Uint32Array(16384), stamp = 0;
  const cell = (v) => { const c = Math.floor((v + HALF) / GC); return c < 0 ? 0 : c >= GW ? GW - 1 : c; };
  function sync() {
    const B = G.boxes;
    if (locked || nStat === B.length) return;
    if (B.length > seen.length) { const s = new Uint32Array(B.length * 2); s.set(seen); seen = s; }
    for (; nStat < B.length; nStat++) {
      const b = B[nStat], c0 = cell(b.x0), c1 = cell(b.x1), r1 = cell(b.z1);
      for (let r = cell(b.z0); r <= r1; r++) for (let c = c0; c <= c1; c++) (grid[r * GW + c] || (grid[r * GW + c] = [])).push(nStat);
    }
  }
  G.buildBoxGrid = function () { sync(); locked = true; };
  /* 움직인 상자(부서지는 물건)를 새 자리의 칸에도 올린다. 옛 칸에 남은 번호는 해가 없다(물을 때마다 자리를 견준다) */
  G.boxShift = function (i) {
    const b = G.boxes[i], c1 = cell(b.x1), r1 = cell(b.z1);
    if (i < nStat) for (let r = cell(b.z0); r <= r1; r++) for (let c = cell(b.x0); c <= c1; c++) { const q = grid[r * GW + c] || (grid[r * GW + c] = []); if (q.indexOf(i) < 0) q.push(i); }
  };
  /* 네모 (x0~x1, z0~z1)에 걸치는 상자들. out을 주지 않으면 돌려 쓰는 배열에 담는다(다음에 부르면 바뀐다). fixed면 움직이는 상자는 뺀다 */
  G.nearBoxes = function (x0, x1, z0, z1, out, fixed) {
    const B = G.boxes, L = out || nb, c0 = cell(x0), c1 = cell(x1), r1 = cell(z1);
    sync(); L.length = 0; stamp++;
    for (let r = cell(z0); r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const q = grid[r * GW + c];
      if (q) for (let k = 0; k < q.length; k++) { const i = q[k]; if (seen[i] === stamp) continue; seen[i] = stamp; const b = B[i]; if (b.x1 >= x0 && b.x0 <= x1 && b.z1 >= z0 && b.z0 <= z1) L.push(b); }
    }
    if (!fixed) for (let i = nStat; i < B.length; i++) { const b = B[i]; if (b.x1 >= x0 && b.x0 <= x1 && b.z1 >= z0 && b.z0 <= z1) L.push(b); }
    return L;
  };

  function pushOne(p, b, yb, yt, r) {
    if (yb > b.y1 || yt < b.y0) return false;
    const nx = p.x < b.x0 ? b.x0 : p.x > b.x1 ? b.x1 : p.x, nz = p.z < b.z0 ? b.z0 : p.z > b.z1 ? b.z1 : p.z;
    const dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return false;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2), k = (r - d) / d;
      p.x += dx * k; p.z += dz * k;
    } else {
      const l = p.x - b.x0, rr = b.x1 - p.x, n = p.z - b.z0, f = b.z1 - p.z, m = Math.min(l, rr, n, f);
      if (m === l) p.x = b.x0 - r; else if (m === rr) p.x = b.x1 + r; else if (m === n) p.z = b.z0 - r; else p.z = b.z1 + r;
    }
    return true;
  }
  /* 원(반지름 r)을 몸통 높이에 걸친 상자 밖으로 밀어낸다. p: {x,z}. 부딪혔으면 true */
  /* 가파른 땅: 49도(물매 1.15)보다 가파르면 딛고 오르지 못하고, 그 위에 서면 미끄러져 내려온다. 땅을 딛고 있을 때만 부른다(계단·지붕·공중은 뺀다).
     (bx,bz)에서 to로 가려는 걸음을 고친다. 미끄러지는 중이면 true */
  G.STEEP = 1.15;
  const SE = 0.5, sg = { x: 0, z: 0, g: 0 };
  G.slopeAt = function (x, z) {
    sg.x = (G.heightAt(x + SE, z) - G.heightAt(x - SE, z)) / (2 * SE); sg.z = (G.heightAt(x, z + SE) - G.heightAt(x, z - SE)) / (2 * SE); sg.g = Math.sqrt(sg.x * sg.x + sg.z * sg.z);
    return sg;
  };
  G.steepStep = function (bx, bz, to, feetY, dt) {
    if (Math.abs(feetY - G.heightAt(bx, bz)) > 0.4) return false;
    let S = G.slopeAt(to.x, to.z), g = S.g;
    if (g > G.STEEP) { const ux = S.x / g, uz = S.z / g, up = (to.x - bx) * ux + (to.z - bz) * uz; if (up > 0) { to.x -= ux * up; to.z -= uz * up; } }      // 오르막 쪽 몫만 없앤다(옆으로는 갈 수 있다)
    S = G.slopeAt(bx, bz); g = S.g;
    if (g <= G.STEEP * 1.06) return false;
    const v = Math.min(6.5, 1.2 + (g - G.STEEP) * 7) * dt;
    to.x -= (S.x / g) * v; to.z -= (S.z / g) * v;
    return true;
  };
  G.pushOut = function (p, feetY, r) {
    const yb = feetY + 0.45, yt = feetY + (G.bodyH || 1.6), B = G.boxes;
    let hit = false;
    sync();
    const c0 = cell(p.x - r - 0.5), c1 = cell(p.x + r + 0.5), r1 = cell(p.z + r + 0.5);
    stamp++;
    for (let rr = cell(p.z - r - 0.5); rr <= r1; rr++) for (let c = c0; c <= c1; c++) {
      const L = grid[rr * GW + c];
      if (!L) continue;
      for (let k = 0; k < L.length; k++) { const i = L[k]; if (seen[i] === stamp) continue; seen[i] = stamp; if (pushOne(p, B[i], yb, yt, r)) hit = true; }
    }
    for (let i = nStat; i < B.length; i++) if (pushOne(p, B[i], yb, yt, r)) hit = true;
    return hit;
  };

  /* 광선과 상자 하나: 지금까지의 가장 가까운 거리 best보다 앞에서 닿으면 그 거리, 아니면 -1 */
  function hitT(b, ox, oy, oz, ix, iy, iz, best) {
    let t1 = (b.x0 - ox) * ix, t2 = (b.x1 - ox) * ix, tmin = t1 < t2 ? t1 : t2, tmax = t1 < t2 ? t2 : t1;
    if (tmin > best || tmax < 0) return -1;
    t1 = (b.y0 - oy) * iy; t2 = (b.y1 - oy) * iy;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return -1;
    t1 = (b.z0 - oz) * iz; t2 = (b.z1 - oz) * iz;
    if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    return tmin <= tmax && tmin > 0 && tmin < best ? tmin : -1;
  }
  /* 광선이 처음 닿는 상자까지의 거리 (없으면 maxT). 방향은 단위 벡터. 고정 상자는 광선이 지나는 칸만 차례로 본다 */
  G.rayBoxes = function (ox, oy, oz, dx, dy, dz, maxT) {
    const B = G.boxes, ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let best = maxT, from = 0;
    sync();
    if (ox > -HALF && ox < HALF && oz > -HALF && oz < HALF) {
      let cx = Math.floor((ox + HALF) / GC), cz = Math.floor((oz + HALF) / GC), tEnter = 0;
      const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ddx = dx !== 0 ? GC * Math.abs(ix) : Infinity, ddz = dz !== 0 ? GC * Math.abs(iz) : Infinity;
      let tx = dx !== 0 ? ((cx + (dx > 0 ? 1 : 0)) * GC - HALF - ox) * ix : Infinity, tz = dz !== 0 ? ((cz + (dz > 0 ? 1 : 0)) * GC - HALF - oz) * iz : Infinity;
      stamp++;
      while (cx >= 0 && cz >= 0 && cx < GW && cz < GW && tEnter <= best) {
        const L = grid[cz * GW + cx];
        if (L) for (let k = 0; k < L.length; k++) {
          const i = L[k];
          if (seen[i] === stamp) continue;
          seen[i] = stamp;
          const t = hitT(B[i], ox, oy, oz, ix, iy, iz, best);
          if (t >= 0) { best = t; G.hitBox = B[i]; }
        }
        if (tx < tz) { tEnter = tx; tx += ddx; cx += sx; } else { tEnter = tz; tz += ddz; cz += sz; }
      }
      from = nStat;
    }
    for (let i = from; i < B.length; i++) { const t = hitT(B[i], ox, oy, oz, ix, iy, iz, best); if (t >= 0) { best = t; G.hitBox = B[i]; } }
    return best;
  };

  /* 광선이 땅이나 바다에 닿는 거리 */
  G.rayTerrain = function (ox, oy, oz, dx, dy, dz, maxT) {
    let t = 0, prev = 0;
    while (t < maxT) {
      t = Math.min(maxT, t + 2.5);
      const y = oy + dy * t;
      if (y < 0 || y < G.heightAt(ox + dx * t, oz + dz * t)) {
        let a = prev, b = t;
        for (let i = 0; i < 5; i++) {
          const m = (a + b) / 2, my = oy + dy * m;
          if (my < 0 || my < G.heightAt(ox + dx * m, oz + dz * m)) b = m; else a = m;
        }
        return b;
      }
      prev = t;
    }
    return maxT;
  };

  G.rayWorld = function (ox, oy, oz, dx, dy, dz, maxT) {
    G.hitBox = null;
    const tb = G.rayBoxes(ox, oy, oz, dx, dy, dz, maxT), t = G.rayTerrain(ox, oy, oz, dx, dy, dz, tb);
    if (t < tb) G.hitBox = null;                             // 상자보다 땅에 먼저 닿았다
    return t;
  };
  /* 방금 광선이 닿은 면의 바깥 방향(탄흔을 붙일 때 쓴다) */
  G.hitNormal = function (x, y, z, n) {
    const b = G.hitBox;
    if (!b) {
      const hx = G.heightAt(x + 0.5, z) - G.heightAt(x - 0.5, z), hz = G.heightAt(x, z + 0.5) - G.heightAt(x, z - 0.5);
      return n.set(-hx, 1, -hz).normalize();
    }
    const dd = [Math.abs(x - b.x0), Math.abs(x - b.x1), Math.abs(y - b.y0), Math.abs(y - b.y1), Math.abs(z - b.z0), Math.abs(z - b.z1)];
    let k = 0;
    for (let i = 1; i < 6; i++) if (dd[i] < dd[k]) k = i;
    return n.set(k === 0 ? -1 : k === 1 ? 1 : 0, k === 2 ? -1 : k === 3 ? 1 : 0, k === 4 ? -1 : k === 5 ? 1 : 0);
  };

  /* 두 점 사이가 뚫려 있는가 */
  G.los = function (ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz);
    if (d < 0.05) return true;
    return G.rayWorld(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - 0.02;
  };

  /* 광선과 축 정렬 상자 하나 (맞으면 거리, 아니면 Infinity) */
  G.rayAABB = function (ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {
    let tmin = -Infinity, tmax = Infinity, t1, t2;
    t1 = (x0 - ox) / dx; t2 = (x1 - ox) / dx; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2));
    t1 = (y0 - oy) / dy; t2 = (y1 - oy) / dy; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2));
    t1 = (z0 - oz) / dz; t2 = (z1 - oz) / dz; tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2));
    return tmax >= tmin && tmax > 0 ? Math.max(tmin, 0) : Infinity;
  };
})();
