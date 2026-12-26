/* 잿빛 고리 · nav — 봇의 길 찾기. 가까운 곳은 0.5 m 칸에서 벽·바위·깊은 물을 돌아가는 길을, 먼 곳은 10 m 칸에서 바다·호수·절벽을 돌고 다리로 강을 건너는 길을 찾는다.
   0.5 m 칸은 32 m 네모씩, 처음 물어볼 때 재서 적어 둔다(섬 전체를 미리 재면 2,300만 칸이라 메모리를 너무 먹는다) */
(function () {
  'use strict';
  const G = window.G, SIZE = G.cfg.SIZE, HALF = SIZE / 2, CELL = 0.5, N = Math.round(SIZE / CELL), CH = 64, CN = Math.ceil(N / CH), R = 0.28;
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
  const HW = CH + 2, chunks = new Array(CN * CN).fill(null), near = [], hs = new Float32Array(HW * HW);      // hs: 네모 하나의 바닥 높이에 둘레 한 줄을 더한 것
  const LIP = 0.46, DROP = 3.2;                               // 이보다 높은 턱은 걸어 오르지 못하고(collide.js pushOut), 이보다 깊은 데로는 뛰어내리지 않는다
  let on = false, made = 0;
  const ci = (v) => Math.floor((v + HALF) / CELL), cc = (i) => (i + 0.5) * CELL - HALF;

  /* 가장 싼 칸이 맨 위에 오는 더미 */
  function Heap(n) { this.c = new Int32Array(n); this.f = new Int32Array(n); this.n = 0; this.max = n; }
  Heap.prototype.push = function (c, f) {
    if (this.n >= this.max) return;
    const C = this.c, F = this.f;
    let i = this.n++;
    while (i > 0) { const p = (i - 1) >> 1; if (F[p] <= f) break; C[i] = C[p]; F[i] = F[p]; i = p; }
    C[i] = c; F[i] = f;
  };
  Heap.prototype.pop = function () {
    const C = this.c, F = this.f, top = C[0], n = --this.n, c = C[n], f = F[n];
    let i = 0;
    for (;;) {
      let k = i * 2 + 1;
      if (k >= n) break;
      if (k + 1 < n && F[k + 1] < F[k]) k++;
      if (F[k] >= f) break;
      C[i] = C[k]; F[i] = F[k]; i = k;
    }
    C[i] = c; F[i] = f;
    return top;
  };

  /* 높이가 뚝 다른 두 칸 사이가 턱인가. 층계면 가운데가 그 사이 높이다. 비탈진 땅은 위의 벼랑 셈이 맡는다: 높은 쪽이 사람이 놓은 판일 때만 턱으로 친다 */
  function lip(xa, za, ha, xb, zb, hb) {
    const m = G.floorAt((xa + xb) / 2, (za + zb) / 2);
    if (Math.abs(m - ha) <= LIP && Math.abs(hb - m) <= LIP) return false;
    return ha > hb ? ha - G.heightAt(xa, za) > 0.08 : hb - G.heightAt(xb, zb) > 0.08;
  }
  /* 32 m 네모 하나를 잰다: 서 있는 몸(발 위 0.45~1.6 m)에 닿는 상자가 있거나 깊은 물이면 막힌 칸. 고정된 건물·바위·나무만 본다(차와 보급 상자는 뺀다).
     칸의 비트: 1 막힘, 2 턱의 위쪽, 4 턱의 아래쪽. 4에서 2로는 오르지 못하고(축대·성벽·마루), 2에서 4로는 뛰어내린다 */
  function measure(kx, kz) {
    const c = new Uint8Array(CH * CH), x0 = kx * CH, z0 = kz * CH, W = CH * CELL, wx = x0 * CELL - HALF, wz = z0 * CELL - HALF;
    for (let j = -1; j <= CH; j++) for (let i = -1; i <= CH; i++) { const h = (hs[(j + 1) * HW + i + 1] = G.floorAt(cc(x0 + i), cc(z0 + j))); if (h < -0.35 && i >= 0 && j >= 0 && i < CH && j < CH) c[j * CH + i] = 1; }
    /* 딛고 오를 수 없는 벼랑. 다리·부두의 끝도 높이가 뚝 떨어지므로 땅의 기울기를 다시 재서 가린다 */
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
      const k = j * CH + i, q = (j + 1) * HW + i + 1, dx = hs[q + 1] - hs[q - 1], dz = hs[q + HW] - hs[q - HW];
      if (dx * dx + dz * dz > 1.3 && c[k] === 0 && G.slopeAt(cc(x0 + i), cc(z0 + j)).g > G.STEEP && Math.abs(hs[q] - G.heightAt(cc(x0 + i), cc(z0 + j))) < 0.1) c[k] = 1;
    }
    /* 턱: 이웃한 두 칸(오른쪽, 아래쪽)의 높이를 견준다. 네모의 가장자리는 옆 네모의 칸과도 견준다 */
    for (let j = -1; j < CH; j++) for (let i = -1; i < CH; i++) for (let s = 0; s < 2; s++) {
      if (s ? i < 0 : j < 0) continue;
      const q = (j + 1) * HW + i + 1, i2 = s ? i : i + 1, j2 = s ? j + 1 : j, a = hs[q], b = hs[s ? q + HW : q + 1], d = Math.abs(a - b);
      if (d <= LIP || !lip(cc(x0 + i), cc(z0 + j), a, cc(x0 + i2), cc(z0 + j2), b)) continue;
      const hi = d > DROP ? 3 : 2;
      if (i >= 0 && j >= 0) c[j * CH + i] |= a > b ? hi : 4;
      if (i2 < CH && j2 < CH) c[j2 * CH + i2] |= a > b ? 4 : hi;
    }
    for (const b of G.nearBoxes(wx - R, wx + W + R, wz - R, wz + W + R, near, true)) {
      if (b.door) continue;                                   // 문은 열고 지나간다(doors.js)
      const i0 = Math.max(0, ci(b.x0 - R) - x0), i1 = Math.min(CH - 1, ci(b.x1 + R) - x0), j0 = Math.max(0, ci(b.z0 - R) - z0), j1 = Math.min(CH - 1, ci(b.z1 + R) - z0);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = cc(x0 + i), z = cc(z0 + j), h = hs[(j + 1) * HW + i + 1];
        if (x < b.x0 - R || x > b.x1 + R || z < b.z0 - R || z > b.z1 + R) continue;
        if (h + 0.45 <= b.y1 && h + 1.6 >= b.y0) c[j * CH + i] |= 1;
      }
    }
    made++;
    return (chunks[kz * CN + kx] = c);
  }
  /* 물건이 부서지거나 밀려난 네모만 다시 잰다(breakit.js). 아직 재지 않은 곳은 그대로 둔다. 셈은 measure와 같고, 바닥 높이가 달라지면 턱도 달라지므로 한 칸 바깥까지 턱의 비트를 새로 적는다 */
  let ht = new Float32Array(400);
  G.navTouch = function (x0, x1, z0, z1) {
    const i0 = Math.max(0, ci(x0 - R) - 1), i1 = Math.min(N - 1, ci(x1 + R) + 1), j0 = Math.max(0, ci(z0 - R) - 1), j1 = Math.min(N - 1, ci(z1 + R) + 1), w = i1 - i0 + 3, n = w * (j1 - j0 + 3);
    let any = false;
    for (let kz = j0 >> 6; kz <= j1 >> 6; kz++) for (let kx = i0 >> 6; kx <= i1 >> 6; kx++) if (chunks[kz * CN + kx]) any = true;
    if (!any || i1 < i0 || j1 < j0) return;
    if (ht.length < n) ht = new Float32Array(n);
    for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) ht[(j - j0 + 1) * w + i - i0 + 1] = G.floorAt(cc(i), cc(j));
    const B = G.nearBoxes(cc(i0) - R, cc(i1) + R, cc(j0) - R, cc(j1) + R, near, true);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const c = chunks[(j >> 6) * CN + (i >> 6)]; if (!c) continue;
      const x = cc(i), z = cc(j), q = (j - j0 + 1) * w + i - i0 + 1, h = ht[q], dx = ht[q + 1] - ht[q - 1], dz = ht[q + w] - ht[q - w];
      let v = h < -0.35 || (dx * dx + dz * dz > 1.3 && G.slopeAt(x, z).g > G.STEEP && Math.abs(h - G.heightAt(x, z)) < 0.1) ? 1 : 0;
      for (let s = 0; s < 4; s++) {                             // 턱: 네 이웃과 견준다(높은 쪽 2, 너무 깊으면 막힘까지 3, 낮은 쪽 4)
        const b = ht[q + (s === 0 ? 1 : s === 1 ? -1 : s === 2 ? w : -w)], d = Math.abs(h - b);
        if (d > LIP && lip(x, z, h, x + DX[s] * CELL, z + DZ[s] * CELL, b)) v |= h > b ? (d > DROP ? 3 : 2) : 4;
      }
      for (const b of B) if (!b.door && x >= b.x0 - R && x <= b.x1 + R && z >= b.z0 - R && z <= b.z1 + R && h + 0.45 <= b.y1 && h + 1.6 >= b.y0) { v |= 1; break; }
      c[((j & 63) << 6) | (i & 63)] = v;
    }
  };
  /* 시험용: 그 자리가 든 네모를 처음부터 다시 잰 것과 지금 적힌 것이 다른 칸의 수 */
  G.navCheck = function (x, z) { const kx = ci(x) >> 6, kz = ci(z) >> 6, c = chunks[kz * CN + kx]; if (!c) return -1; const m = measure(kx, kz); let d = 0; for (let i = 0; i < m.length; i++) if (m[i] !== c[i]) d++; chunks[kz * CN + kx] = c; made--; return d; };
  const bits = (ix, iz) => (chunks[(iz >> 6) * CN + (ix >> 6)] || measure(ix >> 6, iz >> 6))[((iz & 63) << 6) | (ix & 63)];
  /* 그 칸을 걸어서 지날 수 있는가 */
  const free = (ix, iz) => (bits(ix, iz) & 1) === 0;
  /* a칸에서 옆 b칸으로 가는 길이 걸어 오르지 못하는 턱인가. 비트가 턱을 가리킬 때만 높이를 다시 잰다(층계 한쪽이 벽에, 한쪽이 허공에 닿은 자리도 있다) */
  function climb(ax, az, a, bx, bz, b) {
    if (!(a & 4) || !(b & 2)) return false;
    const x0 = cc(ax), z0 = cc(az), x1 = cc(bx), z1 = cc(bz), h0 = G.floorAt(x0, z0), h1 = G.floorAt(x1, z1);
    return h1 - h0 > LIP && lip(x0, z0, h0, x1, z1, h1);
  }
  G.initNav = function () { on = true; if (!cost) initFar(); };      // 먼 길 칸은 불러올 때 재 둔다(판 중에 처음 재면 한 프레임이 길게 멈춘다)
  /* 그 자리에 설 수 있는가 */
  G.navFree = function (x, z) {
    const ix = ci(x), iz = ci(z);
    return ix >= 0 && iz >= 0 && ix < N && iz < N && free(ix, iz);
  };
  /* 벽이나 턱에 붙은 칸인가(층계 어귀, 문, 난간 곁): 꺾이는 점이 이런 데면 모서리를 질러가지 않고 끝까지 가서 꺾는다 */
  function tightAt(ix, iz) {
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const x = ix + i, z = iz + j; if (x >= 0 && z >= 0 && x < N && z < N && bits(x, z) & 7) return true; }
    return false;
  }
  /* 두 점 사이를 곧장 걸어갈 수 있는가(0.25 m마다 칸을 확인한다) */
  G.navClear = function (x0, z0, x1, z1, wary) {
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.25));
    let px = ci(x0), pz = ci(z0), was = px >= 0 && pz >= 0 && px < N && pz < N ? bits(px, pz) : 0;
    for (let i = 1; i <= n; i++) {
      const ix = ci(x0 + ((x1 - x0) * i) / n), iz = ci(z0 + ((z1 - z0) * i) / n);
      if (ix < 0 || iz < 0 || ix >= N || iz >= N) return false;
      if (ix === px && iz === pz) continue;
      const c = bits(ix, iz);
      if (c & 1 || (wary && c & 6) || climb(px, pz, was, ix, iz, c)) return false;      // 막혔거나 걸어 오르지 못하는 턱이다. wary: 턱에 붙은 칸도 피한다(부두나 축대 가장자리를 스치다 떨어지지 않게)
      px = ix; pz = iz; was = c;
    }
    return true;
  };

  /* ── 가까운 길 ── 출발지와 목적지를 감싸는 창(한 변 160 m까지) 안에서만 찾는다 */
  const W = 320, mark = new Uint32Array(W * W), prev = new Int32Array(W * W), gc = new Int32Array(W * W), H1 = new Heap(60000), REACH = 110, MAXN = 16000;
  let stamp = 0;
  /* (x0,z0)에서 (x1,z1)까지 걸어갈 길: 꺾이는 점들 [{x, z, t 벽이나 턱에 붙은 자리}, …](마지막이 목적지 곁). 길이 없으면 null.
     110 m보다 먼 곳이거나 너무 빙 도는 길이면 80 m쯤 앞까지, 또는 가장 가까이 가 본 데까지만 찾아 준다(점들의 part가 참: 다 가면 다시 물어본다).
     보통은 두 자리를 감싸는 네모에서 14 m 밖까지만 뒤진다. wide가 참이면 55 m 밖까지(층계가 축대 반대편에 있을 때) */
  G.navPath = function (x0, z0, x1, z1, wide) {
    if (!on) return null;
    let part = false;
    if (Math.hypot(x1 - x0, z1 - z0) > REACH) {
      const F = G.navFar(x0, z0, x1, z1);
      if (!F) return null;
      let k = 0;
      while (k < F.length - 1 && Math.hypot(F[k + 1].x - x0, F[k + 1].z - z0) < 80) k++;
      x1 = F[k].x; z1 = F[k].z; part = true;
      const d = Math.hypot(x1 - x0, z1 - z0);
      if (d > REACH) { x1 = x0 + ((x1 - x0) / d) * 80; z1 = z0 + ((z1 - z0) / d) * 80; }
    }
    const sx = ci(x0), sz = ci(z0);
    let gx = ci(x1), gz = ci(z1);
    if (sx < 0 || sz < 0 || sx >= N || sz >= N || gx < 0 || gz < 0 || gx >= N || gz >= N) return null;
    if (!free(gx, gz)) {                                     // 목적지가 벽에 붙어 있으면 그 둘레의 빈칸으로 간다
      let ok = false;
      for (let r = 1; r <= (part ? 12 : 3) && !ok; r++) for (let dz = -r; dz <= r && !ok; dz++) for (let dx = -r; dx <= r && !ok; dx++) {
        const ax = gx + dx, az = gz + dz;
        if (ax >= 0 && az >= 0 && ax < N && az < N && free(ax, az)) { gx = ax; gz = az; ok = true; }
      }
      if (!ok) return null;
    }
    const pad = wide ? 110 : 28, padX = Math.min(pad, (W - 1 - Math.abs(sx - gx)) >> 1), padZ = Math.min(pad, (W - 1 - Math.abs(sz - gz)) >> 1);
    const ax0 = Math.max(0, Math.min(sx, gx) - padX), az0 = Math.max(0, Math.min(sz, gz) - padZ), w = Math.min(N - 1, Math.max(sx, gx) + padX) - ax0 + 1, h = Math.min(N - 1, Math.max(sz, gz) + padZ) - az0 + 1;
    const s = (sz - az0) * W + sx - ax0, g = (gz - az0) * W + gx - ax0, lgx = gx - ax0, lgz = gz - az0;
    let found = false, left = wide ? MAXN * 2 : MAXN, best = s, bestD = 1e9;
    /* A*: 목적지 쪽으로 먼저 뻗는다(곧은 걸음 10, 비스듬한 걸음 14). mark가 stamp면 열어 둔 칸, stamp+1이면 끝낸 칸.
       남은 거리를 1.25배로 쳐서 덜 헤맨다(길은 조금 길어질 수 있지만 뒤에서 곧게 편다). 칸을 MAXN개 넘게 뒤지면 그때까지 가장 가까이 간 데까지만 알려 준다 */
    stamp += 2; H1.n = 0;
    mark[s] = stamp; prev[s] = -1; gc[s] = 0; H1.push(s, 0);
    while (H1.n > 0) {
      const c = H1.pop();
      if (mark[c] === stamp + 1) continue;
      mark[c] = stamp + 1;
      if (c === g) { found = true; break; }
      const cx = c % W, cz = (c / W) | 0, bx = cx > lgx ? cx - lgx : lgx - cx, bz = cz > lgz ? cz - lgz : lgz - cz, bd = bx > bz ? bx + bz * 0.4 : bz + bx * 0.4;
      if (bd < bestD) { bestD = bd; best = c; }
      if (--left < 0) break;
      const cb = bits(ax0 + cx, az0 + cz);
      for (let k = 0; k < 8; k++) {
        const nx = cx + DX[k], nz = cz + DZ[k];
        if (nx < 0 || nx >= w || nz < 0 || nz >= h) continue;
        const n = nz * W + nx;
        if (mark[n] === stamp + 1) continue;
        const ux = ax0 + nx, uz = az0 + nz, vx = ax0 + cx, vz = az0 + cz, nb = bits(ux, uz);
        if (nb & 1) continue;
        if (k > 3) {                                          // 모서리를 비스듬히 뚫고 가지 않는다
          const p = bits(ux, vz), q = bits(vx, uz);
          if ((p | q) & 1 || climb(vx, vz, cb, ux, vz, p) || climb(vx, vz, cb, vx, uz, q) || climb(ux, vz, p, ux, uz, nb) || climb(vx, uz, q, ux, uz, nb)) continue;
        } else if (climb(vx, vz, cb, ux, uz, nb)) continue;   // 걸어 오르지 못하는 턱
        const ng = gc[c] + (k > 3 ? 14 : 10) + (nb & 6 ? 9 : 0);      // 턱에 붙은 칸은 조금 비싸다: 되도록 한 칸 안쪽으로 걷는다
        if (mark[n] === stamp && ng >= gc[n]) continue;
        const ax = nx > lgx ? nx - lgx : lgx - nx, az = nz > lgz ? nz - lgz : lgz - nz;
        mark[n] = stamp; gc[n] = ng; prev[n] = c; H1.push(n, ng + ((50 * (ax > az ? ax : az) + 20 * (ax > az ? az : ax)) >> 2));
      }
    }
    let end = g;
    if (!found) { if (left >= 0 || best === s) return null; end = best; part = true; }
    const cells = [], pts = [], X = (c) => cc(ax0 + (c % W)), Z = (c) => cc(az0 + ((c / W) | 0));
    for (let c = end; c !== -1; c = prev[c]) cells.push(c);
    cells.reverse();
    for (let i = 0; i < cells.length - 1;) {                // 곧장 갈 수 있는 구간은 한 걸음으로 줄인다
      let j = Math.min(cells.length - 1, i + 48);
      while (j > i + 1 && !G.navClear(X(cells[i]), Z(cells[i]), X(cells[j]), Z(cells[j]), true)) j--;
      pts.push({ x: X(cells[j]), z: Z(cells[j]), t: tightAt(ax0 + (cells[j] % W), az0 + ((cells[j] / W) | 0)) });
      i = j;
    }
    if (part) pts.part = true;
    return pts;
  };

  /* ── 먼 길 ── 10 m 칸: 바다와 호수, 가파른 비탈은 막힌 칸, 다리는 건널 수 있는 칸. 길 위는 조금 더 싸서 큰길을 따라 걷는다 */
  const FC = 10, FN = Math.ceil(SIZE / FC), fi = (v) => G.clamp(Math.floor((v + HALF) / FC), 0, FN - 1), fc = (i) => (i + 0.5) * FC - HALF;
  let cost = null, fm, fp, fg, H2, fs = 0;
  function initFar() {
    cost = new Uint8Array(FN * FN); fm = new Uint32Array(FN * FN); fp = new Int32Array(FN * FN); fg = new Int32Array(FN * FN); H2 = new Heap(60000);
    for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
      const x = fc(i), z = fc(j), h = G.heightAt(x, z);
      if (h < 0.2 || G.riverD(x, z) < 2) continue;          // 0은 못 가는 칸
      const s = Math.max(Math.abs(G.heightAt(x + 4, z) - G.heightAt(x - 4, z)), Math.abs(G.heightAt(x, z + 4) - G.heightAt(x, z - 4))) / 8;
      if (s < 0.95) cost[j * FN + i] = Math.round(10 + s * 22 - (G.pathD(x, z) < 6 ? 3 : 0));
    }
    for (const b of G.BRIDGES) for (let x = b.x0 - 6; x <= b.x1 + 6; x += 4) cost[fi(b.z) * FN + fi(x)] = 7;
  }
  function openNear(i, j) {                                  // 막힌 칸이면 둘레 60 m 안에서 가장 가까운 열린 칸
    if (cost[j * FN + i]) return j * FN + i;
    for (let r = 1; r <= 6; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const a = i + di, b = j + dj;
      if (a >= 0 && b >= 0 && a < FN && b < FN && cost[b * FN + a]) return b * FN + a;
    }
    return -1;
  }
  function wide(a, b) {                                      // 두 칸 사이가 열린 칸으로만 이어지는가
    const ax = a % FN, az = (a / FN) | 0, bx = b % FN, bz = (b / FN) | 0, n = Math.max(Math.abs(bx - ax), Math.abs(bz - az)) * 2;
    for (let i = 1; i < n; i++) if (!cost[Math.round(az + ((bz - az) * i) / n) * FN + Math.round(ax + ((bx - ax) * i) / n)]) return false;
    return true;
  }
  /* 섬 어디든 걸어서 가는 큰 줄기 [{x,z}, …](점 사이 10~120 m). 못 가면 null */
  G.navFar = function (x0, z0, x1, z1) {
    if (!cost) initFar();
    const s = openNear(fi(x0), fi(z0)), g = openNear(fi(x1), fi(z1));
    if (s < 0 || g < 0) return null;
    if (s === g) return [{ x: x1, z: z1 }];
    const gx = g % FN, gz = (g / FN) | 0;
    fs += 2; H2.n = 0; fm[s] = fs; fp[s] = -1; fg[s] = 0; H2.push(s, 0);
    while (H2.n > 0) {
      const c = H2.pop();
      if (fm[c] === fs + 1) continue;
      fm[c] = fs + 1;
      if (c === g) break;
      const cx = c % FN, cz = (c / FN) | 0;
      for (let k = 0; k < 8; k++) {
        const nx = cx + DX[k], nz = cz + DZ[k];
        if (nx < 0 || nz < 0 || nx >= FN || nz >= FN) continue;
        const n = nz * FN + nx, q = cost[n];
        if (!q || fm[n] === fs + 1) continue;
        if (k > 3 && (!cost[cz * FN + nx] || !cost[nz * FN + cx])) continue;
        const ng = fg[c] + (k > 3 ? Math.round(q * 1.42) : q);
        if (fm[n] === fs && ng >= fg[n]) continue;
        const ax = Math.abs(nx - gx), az = Math.abs(nz - gz);
        fm[n] = fs; fg[n] = ng; fp[n] = c; H2.push(n, ng + 7 * Math.max(ax, az) + 3 * Math.min(ax, az));
      }
    }
    if (fm[g] !== fs + 1) return null;
    const cells = [], out = [];
    for (let c = g; c !== -1; c = fp[c]) cells.push(c);
    cells.reverse();
    const bridge = (c) => cost[c] === 7 && G.BRIDGES.some((b) => Math.abs(fc((c / FN) | 0) - b.z) <= 10 && fc(c % FN) > b.x0 - 12 && fc(c % FN) < b.x1 + 12);
    for (let i = 0; i < cells.length - 1;) {
      let j = Math.min(cells.length - 1, i + 12);
      while (j > i + 1 && (!wide(cells[i], cells[j]) || bridge(cells[j - 1]))) j--;
      const c = cells[j], b = bridge(c) && G.BRIDGES.find((q) => Math.abs(fc((c / FN) | 0) - q.z) <= 10);
      out.push({ x: fc(c % FN), z: b ? b.z : fc((c / FN) | 0) });      // 다리 위에서는 상판 가운데로 걷는다
      i = j;
    }
    if (cost[fi(z1) * FN + fi(x1)]) out[out.length - 1] = { x: x1, z: z1 };
    return out;
  };
  G.navStats = () => ({ chunks: made, of: CN * CN, blocked: chunks.reduce((a, c) => a + (c ? c.reduce((p, v) => p + (v & 1), 0) : 0), 0) });
})();
