/* 잿빛 고리 · map — 해도풍 바탕 지도: 높이 빛깔과 음영, 등고선, 숲 그늘, 밭과 포장 바닥, 강과 물가, 길과 다리, 잔교, 건물(가까이 보면 방 배치까지).
   섬 전체 한 장(G.chart)은 시작할 때 그리고, 확대해서 볼 때 쓰는 조각은 보이는 자리만 그때그때 더 촘촘히 그려 모아 둔다(한 프레임에 조금씩).
   격자·지명·표식은 mapdraw.js가 화면 크기에 맞춰 얹는다(바탕에 새기면 확대할 때 글자가 같이 커지고 흐려진다) */
(function () {
  'use strict';
  const G = window.G, SIZE = G.cfg.SIZE, HALF = SIZE / 2, RES = G.isQuest ? 1024 : 1536, SEG = G.cfg.SEG, CELL = SIZE / SEG, N = SEG + 1;
  G.MAPRES = RES;
  G.w2m = (v) => (v / SIZE + 0.5) * RES;      // 월드 좌표 → 바탕 지도 픽셀
  G.chartVer = 0;                              // 섬 전체 그림이 바뀐 횟수
  G.mapVer = 0;                                // 조각까지 쳐서 바뀐 횟수(조각이 하나 다 그려질 때마다 는다)
  const SEA = 'rgb(150,184,202)';

  /* 높이마다의 빛깔(물가 → 산꼭대기, 사이는 부드럽게 잇는다)과 풍경마다 살짝 다른 기운 */
  const BAND = [[0, 238, 230, 202], [3, 229, 229, 197], [9, 212, 221, 181], [18, 200, 209, 165], [30, 188, 192, 151], [46, 177, 172, 141], [68, 164, 153, 133], [110, 150, 137, 126], [999, 146, 133, 123]];
  const HUE = { pine: [0.9, 0.97, 0.9], dry: [1.05, 1.0, 0.9], field: [1.03, 1.03, 0.93], marsh: [0.92, 1.0, 0.95], ash: [0.82, 0.78, 0.78], beach: [1, 1, 1], meadow: [1, 1, 1] };
  const BC = 16, BN = Math.ceil(SIZE / BC) + 2;                                      // 풍경은 16 m 칸으로 잰다
  let bio = null, mask = null, MR = 0, trees = null, hsBuf = null, rowC = [0, 0, 0];

  function prepare() {
    bio = new Float32Array(BN * BN * 3);
    for (let j = 0; j < BN; j++) for (let i = 0; i < BN; i++) { const q = HUE[G.biome(-HALF + i * BC, -HALF + j * BC)] || HUE.meadow; bio.set(q, (j * BN + i) * 3); }
    /* 땅 덧칠 그림(terrain.js): 빨강 = 흙이 드러난 정도, 파랑 = 밭·포장 바닥. 실제 땅과 똑같은 자리에 밭과 마당이 나온다 */
    const src = G.groundMask && G.groundMask.image;
    if (src && src.width) {
      try {
        MR = Math.min(src.width, G.isQuest ? 1024 : 2048);
        const c = document.createElement('canvas'), g = (c.width = c.height = MR, c.getContext('2d', { willReadFrequently: true }));
        g.drawImage(src, 0, 0, MR, MR);
        const d = g.getImageData(0, 0, MR, MR).data;
        mask = new Uint8Array(MR * MR * 2);
        for (let i = 0; i < MR * MR; i++) { mask[i * 2] = d[i * 4]; mask[i * 2 + 1] = d[i * 4 + 2]; }
      } catch (e) { mask = null; }
    }
    /* 나무는 50 m 칸에 나눠 담는다 */
    trees = new Map();
    for (const t of G.treeList || []) { const k = Math.floor((t.z + HALF) / 50) * 1000 + Math.floor((t.x + HALF) / 50); let L = trees.get(k); if (!L) trees.set(k, (L = [])); L.push(t); }
    peaks(); rose();
    for (const f of G.footprints) { const x = (f.x0 + f.x1) / 2, z = (f.z0 + f.z1) / 2; f.wet = G.heightAt(x, z) < 0.4 && G.floorAt(x, z) > 0.5; }      // 물 위의 잔교는 지붕이 아니라 판으로 그린다
    for (const p of G.PATHS) {
      let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
      for (const q of p) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); }
      p.box = [a - 8, b + 8, c - 8, d + 8];
    }
  }

  /* 봉우리: 둘레 170 m에서 가장 높은 자리. 지도에 세모와 높이(m)로 적는다 */
  function peaks() {
    const hg = G.hgrid, st = 4, R = Math.round(170 / (CELL * st)), L = (G.mapPeaks = []);
    if (!hg) return;
    const at = (i, j) => (i < 0 || j < 0 || i > SEG || j > SEG ? -9 : hg[j * N + i]);
    for (let j = st; j < SEG; j += st) for (let i = st; i < SEG; i += st) {
      const h = at(i, j);
      if (h < 16 || h < at(i - st, j) || h < at(i + st, j) || h < at(i, j - st) || h < at(i, j + st)) continue;
      let ok = true, low = h;
      for (let v = -R; ok && v <= R; v++) for (let u = -R; u <= R; u++) {
        if (u * u + v * v > R * R) continue;
        const q = at(i + u * st, j + v * st);
        if (q > h || (q === h && (v < 0 || (!v && u < 0)))) { ok = false; break; }
        if (q < low) low = q;
      }
      if (ok && h - low > 9) L.push({ x: -HALF + i * CELL, z: -HALF + j * CELL, h: Math.round(h) });
    }
    L.sort((a, b) => b.h - a.h);
  }

  /* 나침반 장미: 지도 틀 안에서 땅과 가장 먼 바다 한가운데. 땅은 60 m 칸으로 어림한다 */
  let R0 = null;
  function rose() {
    const land = [], L = SIZE * 0.42, st = 60;
    for (let z = -HALF; z <= HALF; z += st) for (let x = -HALF; x <= HALF; x += st) if (G.heightAt(x, z) > -2.2) land.push(x, z);
    let best = 0;
    R0 = null;
    for (let z = -L; z <= L; z += st) for (let x = -L; x <= L; x += st) {
      let d = Math.min(L + 20 - Math.abs(x), L + 20 - Math.abs(z)) ** 2;
      for (let i = 0; i < land.length && d > best; i += 2) { const a = land[i] - x, b = land[i + 1] - z, q = a * a + b * b; if (q < d) d = q; }
      if (d > best) { best = d; R0 = { x: x, z: z, r: 0 }; }
    }
    if (R0) { R0.r = Math.min(105, Math.sqrt(best) * 0.7 - 18); if (R0.r < 30) R0 = null; }
  }
  function drawRose(g, M, ppm) {
    const x = M(R0.x), y = M(R0.z), r = R0.r * ppm, ink = 'rgba(38,72,92,0.62)', pale = 'rgba(232,240,238,0.8)';
    g.save(); g.translate(x, y); g.lineJoin = 'miter';
    g.strokeStyle = ink; g.lineWidth = Math.max(0.8, r * 0.012);
    for (const q of [0.52, 0.72, 0.77]) { g.beginPath(); g.arc(0, 0, r * q, 0, 6.2832); g.stroke(); }
    g.beginPath(); for (let i = 0; i < 72; i++) { const a = i * 0.0872665, b = i % 9 === 0 ? 0.6 : i % 3 === 0 ? 0.66 : 0.69; g.moveTo(Math.sin(a) * r * b, -Math.cos(a) * r * b); g.lineTo(Math.sin(a) * r * 0.72, -Math.cos(a) * r * 0.72); } g.stroke();
    for (let i = 0; i < 16; i++) {                              // 바늘 여덟: 한쪽 날은 밝고 한쪽 날은 짙다. 북쪽 바늘이 가장 길다
      const n = i < 8 ? i * 2 + 1 : (i - 8) * 2, a = n * 0.392699, big = n % 4 === 0, l = r * (n === 0 ? 1 : big ? 0.88 : n % 2 ? 0.4 : 0.6), w = r * (big ? 0.13 : 0.085), c = 0.392699;
      const tx = Math.sin(a) * l, ty = -Math.cos(a) * l;
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a + s * c) * w, -Math.cos(a + s * c) * w); g.lineTo(tx, ty); g.closePath();
        g.fillStyle = s < 0 ? pale : ink; g.fill(); g.stroke();
      }
    }
    g.fillStyle = pale; g.beginPath(); g.arc(0, 0, r * 0.045, 0, 6.2832); g.fill(); g.stroke();
    /* 북쪽 글자(글꼴이 늦게 와도 같게 선으로 긋는다) */
    const h = r * 0.075; g.lineCap = 'round'; g.lineWidth = Math.max(1.2, r * 0.032); g.beginPath(); g.moveTo(-h, -r * 1.06); g.lineTo(-h, -r * 1.06 - h * 2.5); g.lineTo(h, -r * 1.06); g.lineTo(h, -r * 1.06 - h * 2.5); g.stroke();
    g.restore();
  }

  /* ── 한 장 그리기 ── (x0, z0)에서 한 변 size m를 px 픽셀로. 여러 프레임에 나눠 돌리도록 군데군데 쉰다(yield) */
  const cv0 = document.createElement('canvas'), g0 = cv0.getContext('2d', { willReadFrequently: true }), MG = 3, near = [];
  function hue(x, z, q) {
    const fx = (x + HALF) / BC, fy = (z + HALF) / BC, bx = G.clamp(fx | 0, 0, BN - 2), by = G.clamp(fy | 0, 0, BN - 2), u = G.smooth(G.clamp(fx - bx, 0, 1)), v = G.smooth(G.clamp(fy - by, 0, 1)), o = (by * BN + bx) * 3 + q, d = BN * 3;
    return (bio[o] * (1 - u) + bio[o + 3] * u) * (1 - v) + (bio[o + d] * (1 - u) + bio[o + d + 3] * u) * v;
  }
  /* 밭(60~100)과 포장 바닥(180~)은 세기로 갈리므로, 포장 바닥의 옅은 가장자리를 밭으로 잘못 보지 않게 둘레를 본다 */
  const mAt = (i, j) => mask[(G.clamp(j, 0, MR - 1) * MR + G.clamp(i, 0, MR - 1)) * 2 + 1];
  const paved = (i, j) => mAt(i - 3, j) > 165 || mAt(i + 3, j) > 165 || mAt(i, j - 3) > 165 || mAt(i, j + 3) > 165;
  function pixel(px, k, x, z, h, gx, gz, st) {
    let r, g, b;
    const sl = Math.sqrt(gx * gx + gz * gz), water = G.clamp(0.5 - h / Math.max(0.05, sl * st), 0, 1);      // 물가는 비탈에 맞춰 부드럽게 섞는다
    if (water < 1) {
      let q = 1;
      const hh = h > 0 ? h : 0;
      while (hh >= BAND[q][0]) q++;
      const A = BAND[q - 1], B = BAND[q], t = (hh - A[0]) / (B[0] - A[0]);
      r = (A[1] + (B[1] - A[1]) * t) * rowC[0]; g = (A[2] + (B[2] - A[2]) * t) * rowC[1]; b = (A[3] + (B[3] - A[3]) * t) * rowC[2];
      if (mask) {
        const mi = G.clamp(((x + HALF) / SIZE) * MR, 0, MR - 1) | 0, mj = G.clamp(((z + HALF) / SIZE) * MR, 0, MR - 1) | 0, o = (mj * MR + mi) * 2, e = mask[o] * 0.0021, f = mask[o + 1];
        r += (224 - r) * e; g += (207 - g) * e; b += (174 - b) * e;                    // 드러난 흙
        if (f > 40) { const pv = f > 150 || paved(mi, mj), w = pv ? 0.86 * Math.min(1, f / 170) : 0.7; r += ((pv ? 208 : 213) - r) * w; g += ((pv ? 208 : 193) - g) * w; b += ((pv ? 203 : 126) - b) * w; }      // 포장 바닥은 회색, 밭은 누런빛
      }
      const cl = G.clamp((sl - 0.6) / 0.7, 0, 1) * 0.55;                                // 가파른 바위 비탈
      r += (150 - r) * cl; g += (140 - g) * cl; b += (130 - b) * cl;
      const sh = G.clamp(1 + (gx + gz) * 0.44, 0.58, 1.17);                             // 북서쪽에서 비추는 음영
      r *= sh; g *= sh; b *= sh;
    }
    if (water > 0) {
      const t = G.clamp(-h / 6.5, 0, 1), s = t * (2 - t), wr = 206 - 56 * s, wg = 225 - 41 * s, wb = 227 - 25 * s;
      if (water >= 1) { r = wr; g = wg; b = wb; } else { r += (wr - r) * water; g += (wg - g) * water; b += (wb - b) * water; }
    }
    px[k] = r; px[k + 1] = g; px[k + 2] = b; px[k + 3] = 255;
  }

  function* paint(g, x0, z0, size, px) {
    const ppm = px / size, st = Math.max(size / px, px / size < 0.9 ? 2.9 : 1.25), rn = Math.round(size / st), sst = size / rn, n = rn + MG * 2, off = Math.max(1, Math.min(MG, Math.round(CELL / sst))), base = ppm < 0.9;
    if (!hsBuf || hsBuf.length < n * n) hsBuf = new Float32Array(n * n);
    const hs = hsBuf, yieldRows = base ? 1e9 : 40;
    const wx = (i) => x0 + (i - MG + 0.5) * sst, wz = (j) => z0 + (j - MG + 0.5) * sst;
    for (let j = 0; j < n; j++) { const z = wz(j); for (let i = 0; i < n; i++) hs[j * n + i] = G.heightAt(wx(i), z); if (j % yieldRows === yieldRows - 1) yield; }
    if (cv0.width !== n) cv0.width = cv0.height = n;
    const img = g0.createImageData(n, n), d = img.data, inv = 1 / (2 * off * sst);
    for (let j = 0; j < n; j++) {
      const z = wz(j), ju = Math.max(0, j - off) * n, jd = Math.min(n - 1, j + off) * n;
      for (let i = 0; i < n; i++) {
        const o = j * n + i, x = wx(i);
        if (!(i & (base ? 1 : 3))) { rowC[0] = hue(x, z, 0); rowC[1] = hue(x, z, 1); rowC[2] = hue(x, z, 2); }
        pixel(d, o * 4, x, z, hs[o], (hs[j * n + Math.min(n - 1, i + off)] - hs[j * n + Math.max(0, i - off)]) * inv, (hs[jd + i] - hs[ju + i]) * inv, sst);
      }
      if (j % (yieldRows >> 1 || 1) === 0 && !base) yield;
    }
    g0.putImageData(img, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setLineDash([]);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.fillStyle = SEA; g.fillRect(0, 0, px, px);
    g.drawImage(cv0, MG, MG, rn, rn, 0, 0, px, px);
    yield;

    const M = (v) => v * ppm, u = base ? RES / 1536 : 1.3, x1 = x0 + size, z1 = z0 + size;
    g.setTransform(1, 0, 0, 1, -x0 * ppm, -z0 * ppm); g.lineCap = g.lineJoin = 'round';

    /* 등고선: 땅의 3 m 칸을 그대로 따라간다. 멀리서는 10 m마다, 가까이서는 5 m마다. 50 m마다 굵게. 물속은 물가를 따라 도는 물결선 */
    const hg = G.hgrid;
    if (hg) {
      const thin = new Path2D(), mid = new Path2D(), bold = new Path2D(), sea = new Path2D(), coast = new Path2D(), step = ppm >= 2 ? 5 : 10;
      const i0 = Math.max(0, Math.floor((x0 + HALF) / CELL)), i1 = Math.min(SEG - 1, Math.floor((x1 + HALF) / CELL)), j0 = Math.max(0, Math.floor((z0 + HALF) / CELL)), j1 = Math.min(SEG - 1, Math.floor((z1 + HALF) / CELL));
      const pt = [0, 0, 0, 0, 0, 0, 0, 0];
      const seg = (path, i, j, a, b, c, e, lv) => {                                       // a 왼쪽 위, b 오른쪽 위, c 왼쪽 아래, e 오른쪽 아래
        let m = 0;
        const X = -HALF + i * CELL, Z = -HALF + j * CELL;
        if (a < lv !== b < lv) { pt[m++] = X + ((lv - a) / (b - a)) * CELL; pt[m++] = Z; }
        if (b < lv !== e < lv) { pt[m++] = X + CELL; pt[m++] = Z + ((lv - b) / (e - b)) * CELL; }
        if (c < lv !== e < lv) { pt[m++] = X + ((lv - c) / (e - c)) * CELL; pt[m++] = Z + CELL; }
        if (a < lv !== c < lv) { pt[m++] = X; pt[m++] = Z + ((lv - a) / (c - a)) * CELL; }
        for (let q = 0; q + 3 < m; q += 4) { path.moveTo(pt[q] * ppm, pt[q + 1] * ppm); path.lineTo(pt[q + 2] * ppm, pt[q + 3] * ppm); }
      };
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const o = j * N + i, a = hg[o], b = hg[o + 1], c = hg[o + N], e = hg[o + N + 1], lo = Math.min(a, b, c, e), hi = Math.max(a, b, c, e);
          if (hi < -3.3) continue;
          if (lo < 0) {
            if (hi >= 0) seg(coast, i, j, a, b, c, e, 0);
            if (lo < -0.8 && hi >= -0.8) seg(sea, i, j, a, b, c, e, -0.8);
            if (lo < -1.9 && hi >= -1.9) seg(sea, i, j, a, b, c, e, -1.9);
            if (!base && lo < -3.2 && hi >= -3.2) seg(sea, i, j, a, b, c, e, -3.2);
          }
          for (let lv = Math.max(step, Math.ceil(lo / step) * step); lv <= hi; lv += step) if (lo < lv) seg(lv % 50 === 0 ? bold : lv % 10 === 0 ? mid : thin, i, j, a, b, c, e, lv);
        }
        if (!base && (j - j0) % 24 === 23) yield;
      }
      g.lineWidth = 0.9 * u; g.strokeStyle = 'rgba(64,110,132,0.42)'; g.stroke(sea);
      g.lineWidth = 0.7 * u; g.strokeStyle = 'rgba(96,74,50,0.3)'; g.stroke(thin);
      g.lineWidth = (base ? 0.75 : 0.9) * u; g.strokeStyle = 'rgba(96,74,50,0.42)'; g.stroke(mid);
      g.lineWidth = (base ? 1.3 : 1.5) * u; g.strokeStyle = 'rgba(84,62,42,0.66)'; g.stroke(bold);
      g.lineWidth = 1.7 * u; g.strokeStyle = '#1c2c36'; g.stroke(coast);
      yield;
    }

    if (R0 && R0.x + R0.r * 1.3 > x0 && R0.x - R0.r * 1.3 < x1 && R0.z + R0.r * 1.3 > z0 && R0.z - R0.r * 1.3 < z1) drawRose(g, M, ppm);

    /* 숲: 나무 한 그루가 점 하나. 빽빽할수록 짙다. 가까이서는 그늘진 나무갓으로 */
    const c0 = Math.floor((x0 - 8 + HALF) / 50), c1 = Math.floor((x1 + 8 + HALF) / 50), r0 = Math.floor((z0 - 8 + HALF) / 50), r1 = Math.floor((z1 + 8 + HALF) / 50);
    const wood = (dx, k, min) => { g.beginPath(); for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const L = trees.get(r * 1000 + c); if (L) for (const t of L) { const q = Math.max(min, 2.1 * t.s * k * ppm), a = M(t.x + dx), b = M(t.z + dx); g.moveTo(a + q, b); g.arc(a, b, q, 0, 6.2832); } } g.fill(); };
    if (base) {
      g.fillStyle = 'rgba(52,84,58,0.34)';
      for (const L of trees.values()) for (const t of L) { g.beginPath(); g.arc(M(t.x), M(t.z), Math.max(1, 2.1 * t.s * ppm), 0, 6.2832); g.fill(); }
    } else {
      g.fillStyle = 'rgba(38,58,42,0.34)'; wood(0.9, 1.05, 1.6);
      g.fillStyle = '#7d9a78'; wood(0, 1, 1.5); yield;
      g.fillStyle = '#93ad8a'; wood(-0.45, 0.55, 0.8);
    }

    /* 길: 큰길은 테두리가 있는 밝은 줄, 오솔길은 점선. 가까이서는 실제 너비대로 */
    const line = (p) => { g.beginPath(); for (let i = 0; i < p.length; i++) { if (i) g.lineTo(M(p[i][0]), M(p[i][1])); else g.moveTo(M(p[i][0]), M(p[i][1])); } g.stroke(); };
    const vis = G.PATHS.filter((p) => p.box[1] > x0 && p.box[0] < x1 && p.box[3] > z0 && p.box[2] < z1), main = vis.filter((p) => p.w > 2), trail = vis.filter((p) => p.w <= 2), wide = 6 * ppm;
    if (ppm > 2) { g.strokeStyle = 'rgba(226,208,170,0.75)'; g.lineWidth = 2.4 * ppm; trail.forEach(line); }
    g.strokeStyle = 'rgba(104,74,46,0.85)'; g.lineWidth = Math.max(1.7 * u, Math.min(3.4, 0.7 * ppm)); g.setLineDash(base ? [5 * u, 4 * u] : [4 + 1.6 * ppm, 3 + 1.4 * ppm]); trail.forEach(line); g.setLineDash([]);
    g.strokeStyle = 'rgba(70,56,42,0.9)'; g.lineWidth = Math.max(5.6 * u, wide + 2.6); main.forEach(line);
    g.strokeStyle = '#f4e9cf'; g.lineWidth = Math.max(3.2 * u, wide); main.forEach(line);
    if (ppm > 2) { g.strokeStyle = 'rgba(150,126,88,0.55)'; g.lineWidth = 1.4; g.setLineDash([4 * ppm, 4 * ppm]); main.forEach(line); g.setLineDash([]); }
    /* 다리: 강을 가로지르는 두 줄 */
    for (const b of G.BRIDGES || []) {
      if (b.x1 < x0 || b.x0 > x1 || b.z + 9 < z0 || b.z - 9 > z1) continue;
      const h = Math.max(2.4 * u, (b.w / 2) * ppm), e = 1.6 * u;
      g.fillStyle = '#f4e9cf'; g.fillRect(M(b.x0), M(b.z) - h, M(b.x1) - M(b.x0), h * 2);
      g.fillStyle = '#14222b'; g.fillRect(M(b.x0), M(b.z) - h - e, M(b.x1) - M(b.x0), e * 1.3); g.fillRect(M(b.x0), M(b.z) + h - e * 0.3, M(b.x1) - M(b.x0), e * 1.3);
    }
    yield;
    /* 잔교·갑판·단: 걸을 수 있는 판 */
    g.fillStyle = '#d3c6a4'; g.strokeStyle = 'rgba(74,58,40,0.7)'; g.lineWidth = 1;
    for (const q of G.decks) {
      if (q.x1 < x0 || q.x0 > x1 || q.z1 < z0 || q.z0 > z1) continue;
      const w = (q.x1 - q.x0) * ppm, h = (q.z1 - q.z0) * ppm;
      g.fillRect(M(q.x0), M(q.z0), Math.max(1, w), Math.max(1, h)); if (ppm > 2 && w > 6 && h > 6) g.strokeRect(M(q.x0), M(q.z0), w, h);
    }
    g.save(); G.emit('chart', g, M, ppm); g.restore();                                  // 지도에 더 그릴 것이 있는 파일의 자리: fn(g, 좌표 → 픽셀, 1 m의 픽셀 수). 조각마다 다시 부른다
    g.setLineDash([]); g.globalAlpha = 1;
    yield;

    /* 건물 */
    const F = G.footprints;
    if (base) {
      g.fillStyle = '#1d2b33';
      for (const f of F) if (!f.wet) g.fillRect(M(f.x0), M(f.z0), Math.max(1.7 * u, (f.x1 - f.x0) * ppm), Math.max(1.7 * u, (f.z1 - f.z0) * ppm));
      return;
    }
    const plan = ppm > 4, fs = F.filter((f) => f.x1 + 2 > x0 && f.x0 - 2 < x1 && f.z1 + 2 > z0 && f.z0 - 2 < z1);
    for (const f of fs) if (f.fl === undefined) f.fl = floors(f);
    yield;
    /* 담·컨테이너·바위·상자처럼 몸을 숨길 만한 것: 허리 높이는 옅게, 키보다 높은 것은 짙게 */
    if (ppm > 2) {
      const L = G.nearBoxes(x0, x1, z0, z1, near, true).slice();
      for (let q = 0; q < L.length; q++) {
        const b = L[q], w = b.x1 - b.x0, h = b.z1 - b.z0, mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2;
        if (q % 500 === 499) yield;
        if (Math.max(w, h) < 0.8 || w > 90 || h > 90 || G.under(mx, mz, 0)) continue;
        const y = G.floorAt(mx, mz), t = b.y1 - y;
        if (b.y0 > y + 1.8 || t < 0.5) continue;
        g.fillStyle = t < 1.4 ? '#a39b86' : '#5b6468';
        g.fillRect(M(b.x0), M(b.z0), Math.max(1.4, w * ppm), Math.max(1.4, h * ppm));
        if (plan) { g.strokeStyle = 'rgba(24,34,40,0.65)'; g.lineWidth = 1; g.strokeRect(M(b.x0), M(b.z0), Math.max(1.4, w * ppm), Math.max(1.4, h * ppm)); }
      }
      yield;
    }
    g.fillStyle = 'rgba(20,30,36,0.36)';
    for (const f of fs) { if (f.wet) continue; const s = 0.7 + f.fl * 0.7; g.fillRect(M(f.x0 + s), M(f.z0 + s), (f.x1 - f.x0) * ppm, (f.z1 - f.z0) * ppm); }
    for (const f of fs) {                                                                // 층이 많을수록 짙은 지붕
      const x = M(f.x0), z = M(f.z0), w = Math.max(2, (f.x1 - f.x0) * ppm), h = Math.max(2, (f.z1 - f.z0) * ppm);
      if (f.wet) continue;
      g.fillStyle = plan ? '#e6e1d3' : f.fl > 2 ? '#2f3d46' : f.fl > 1 ? '#475761' : '#64747c'; g.fillRect(x, z, w, h);
      g.strokeStyle = plan ? 'rgba(20,34,43,0.4)' : '#14222b'; g.lineWidth = plan ? 1 : 1.3; g.strokeRect(x, z, w, h);
    }
    if (!plan) return;
    yield;
    /* 아주 가까이: 1층의 벽과 문 자리(벽이 끊긴 곳이 드나드는 곳), 옅은 것은 가구 */
    for (const f of fs) {
      if (f.wet) continue;
      const area = (f.x1 - f.x0) * (f.z1 - f.z0), L = G.nearBoxes(f.x0, f.x1, f.z0, f.z1, near, true), y = G.floorAt((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2), y0 = Math.min(f.gy === undefined ? y : f.gy, y);
      for (let pass = 0; pass < 2; pass++) for (let q = 0; q < L.length; q++) {
        const b = L[q], w = b.x1 - b.x0, h = b.z1 - b.z0, wall = Math.min(w, h) < 0.46 && Math.max(w, h) > 0.5 && b.y1 > y0 + 0.75;
        if (b.y0 > y0 + 0.7 || b.y1 < y0 + 0.4 || (wall ? 1 : 0) !== pass || (w > 6 && h > 6)) continue;
        g.fillStyle = wall ? '#26343c' : w * h > area * 0.24 && b.y1 > y0 + 1.7 ? '#7f898c' : '#bdb6a5'; g.fillRect(M(b.x0), M(b.z0), Math.max(wall ? 1.6 : 1, w * ppm), Math.max(wall ? 1.6 : 1, h * ppm));
      }
      if ((f.x1 - f.x0) * ppm > 34 && f.fl > 1) {                                       // 층수
        g.font = '700 13px sans-serif'; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.lineWidth = 3; g.strokeStyle = 'rgba(240,238,228,0.95)'; g.fillStyle = '#14222b';
        g.strokeText(f.fl + '층', M(f.x1) - 5, M(f.z1) - 3); g.fillText(f.fl + '층', M(f.x1) - 5, M(f.z1) - 3);
      }
    }
  }
  /* 건물 자리 위로 솟은 상자에서 층수를 어림한다(한 층 3 m쯤) */
  function floors(f) {
    const L = G.nearBoxes(f.x0 + 0.3, f.x1 - 0.3, f.z0 + 0.3, f.z1 - 0.3, near, true), gy = G.heightAt((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2);
    let top = gy;
    f.gy = gy;
    for (let i = 0; i < L.length; i++) { const b = L[i]; if (b.x1 - b.x0 > 2.5 && b.z1 - b.z0 > 2.5 && b.x0 > f.x0 - 1.2 && b.x1 < f.x1 + 1.2 && b.y1 > top && b.y1 < gy + 40) top = b.y1; }
    return G.clamp(Math.round((top - gy) / 3.1), 1, 9);
  }

  /* ── 조각 모아 두기 ── 단계 1~4: 한 변 400, 200, 100, 50 m. 오래 안 쓴 것부터 자리를 물려준다 */
  const TP = 512, LV = G.isQuest ? 3 : 4, CAP = G.isQuest ? 26 : 110, tiles = new Map(), pool = [];
  let job = null, jobT = null, made = 0, clockN = 0, need = false;
  const lsize = (L) => SIZE / (6 << (L - 1));
  function next() {
    let best = null;
    for (const t of tiles.values()) if (!t.ready && t.used > clockN - 40 && (!best || t.pri < best.pri)) best = t;
    if (!best) { need = false; return false; }
    if (made >= CAP && !pool.length) {
      let old = null;
      for (const t of tiles.values()) if (t.ready && (!old || t.used < old.used)) old = t;
      if (old && old.used < clockN - 2) { pool.push(old.c); tiles.delete(old.key); made--; }
    }
    if (!pool.length) { const c = document.createElement('canvas'); c.width = c.height = TP; pool.push(c); }
    best.c = pool.pop(); made++;
    const s = lsize(best.L);
    jobT = best; job = paint(best.c.getContext('2d'), -HALF + best.i * s, -HALF + best.j * s, s, TP);
    return true;
  }
  /* 밀린 조각을 ms만큼만 그린다(매 프레임) */
  G.mapWork = function (ms) {
    if (!job && (!need || !next())) return false;
    const t0 = performance.now();
    do {
      if (job.next().done) { job = null; jobT.ready = true; jobT = null; G.mapVer++; if (!next()) break; }
    } while (performance.now() - t0 < ms);
    return true;
  };
  G.mapTiles = () => ({ made: made, wait: [...tiles.values()].filter((t) => !t.ready).length, busy: !!job });      // 시험용

  function look(L, i, j, d) {                                  // 그 조각(없으면 그려 달라고 적어 둔다)
    const key = L * 1e6 + j * 1000 + i;
    let t = tiles.get(key);
    if (!t) { t = { key: key, L: L, i: i, j: j, c: null, ready: false, used: 0, pri: 0 }; tiles.set(key, t); }
    t.used = clockN; t.pri = d;
    if (!t.ready) need = true;
    return t;
  }
  /* 바탕을 g에 깐다: 땅의 (cx, cz)가 화면의 (ox, oy)에 오고 1 m가 k 픽셀. rot만큼 돌린다. 촘촘한 조각이 아직 없으면 거친 그림으로 메운다 */
  G.mapGround = function (g, W, H, ox, oy, cx, cz, k, rot) {
    clockN++;
    if (tiles.size > CAP * 3) for (const t of tiles.values()) if (!t.ready && t !== jobT && t.used < clockN - 60) tiles.delete(t.key);
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.fillStyle = SEA; g.fillRect(0, 0, W, H);
    let x0, x1, z0, z1;
    if (rot) { const r = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) / k; x0 = cx - r; x1 = cx + r; z0 = cz - r; z1 = cz + r; g.translate(ox, oy); g.rotate(rot); ox = oy = 0; }
    else { x0 = cx - ox / k; x1 = cx + (W - ox) / k; z0 = cz - oy / k; z1 = cz + (H - oy) / k; }
    x0 = Math.max(-HALF, x0); z0 = Math.max(-HALF, z0); x1 = Math.min(HALF, x1); z1 = Math.min(HALF, z1);
    if (x1 > x0 && z1 > z0) {
      const q = RES / SIZE;
      g.drawImage(G.chart, (x0 + HALF) * q, (z0 + HALF) * q, (x1 - x0) * q, (z1 - z0) * q, ox + (x0 - cx) * k, oy + (z0 - cz) * k, (x1 - x0) * k, (z1 - z0) * k);
      let L = 0;
      if (q < k * 0.86) { L = 1; while (L < LV && TP / lsize(L) < k * 0.8) L++; }
      if (L) {
        const s = lsize(L), nMax = SIZE / s - 1, i0 = Math.floor((x0 + HALF) / s), i1 = Math.min(nMax, Math.floor((x1 + HALF) / s)), j0 = Math.floor((z0 + HALF) / s), j1 = Math.min(nMax, Math.floor((z1 + HALF) / s));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const wx = -HALF + i * s, wz = -HALF + j * s, dx = wx + s / 2 - cx, dz = wz + s / 2 - cz, t = look(L, i, j, dx * dx + dz * dz);
          let c = t.c, sx = 0, sy = 0, sw = TP;
          if (!t.ready) {                                      // 아직이면 한두 단계 거친 조각이 있는지 본다
            c = null;
            for (let up = 1; up < L; up++) { const p = tiles.get((L - up) * 1e6 + (j >> up) * 1000 + (i >> up)); if (p && p.ready) { p.used = clockN; sw = TP >> up; sx = (i - ((i >> up) << up)) * sw; sy = (j - ((j >> up) << up)) * sw; c = p.c; break; } }
            if (!c) continue;
          }
          if (rot) g.drawImage(c, sx, sy, sw, sw, (wx - cx) * k - 0.3, (wz - cz) * k - 0.3, s * k + 0.6, s * k + 0.6);
          else { const a = Math.round(ox + (wx - cx) * k), b = Math.round(oy + (wz - cz) * k); g.drawImage(c, sx, sy, sw, sw, a, b, Math.round(ox + (wx + s - cx) * k) - a, Math.round(oy + (wz + s - cz) * k) - b); }
        }
      }
    }
    g.restore();
  };

  G.initMap = function () {
    G.chart = document.createElement('canvas');
    G.chart.width = G.chart.height = RES;
    prepare();
    const all = paint(G.chart.getContext('2d'), -HALF, -HALF, SIZE, RES);
    G.late(function* () {                                       // 셰이더를 기다리는 동안 나눠 그린다(build.js)
      yield* all;
      G.chart.getContext('2d').setTransform(1, 0, 0, 1, 0, 0);
      hsBuf = null; cv0.width = cv0.height = 1;
      G.chartVer++; G.mapVer++;
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { G.chartVer++; G.mapVer++; });      // 글꼴이 늦게 오면 첫 화면 지도의 지명을 다시 그린다
  };
})();
