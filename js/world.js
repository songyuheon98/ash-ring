/* 잿빛 고리 · world — 재오름 섬의 높이 함수와 이름 붙은 장소.
   섬은 지름 1,900 m쯤이다(격자 2,400 m, 3 m 칸). 북서쪽에 큰 화산과 산줄기, 곳곳에 작은 오름, 남동쪽 바다에서 가운데 호수까지 이어지는 샛강, 북쪽과 서쪽의 바다 절벽 */
(function () {
  'use strict';
  const G = window.G, C = G.cfg, SIZE = C.SIZE, SEG = C.SEG, N = SEG + 1, half = SIZE / 2, cell = SIZE / SEG;
  const DEG = Math.PI / 180, clamp = G.clamp, smooth = G.smooth, sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  /* ── 해안선 ── 방향마다 반지름이 다른 울퉁불퉁한 원에, 잡음으로 만과 곶을 새긴다 */
  function baseR(a) { return 880 + 88 * Math.sin(3 * a + 0.7) + 50 * Math.sin(5 * a + 2.1) + 32 * Math.sin(9 * a + 4.0) + 16 * Math.sin(14 * a + 1.3); }
  const bump = (a, deg, w) => { const d = Math.abs(G.angDiff(a, deg * DEG)) / DEG / w; return d >= 1 ? 0 : smooth(1 - d); };
  /* 바다 절벽인 방향(0 모래밭 ~ 1 절벽) */
  /* 크게 파고든 만과 튀어나온 곶 [방위각, 폭(°), 깊이 m(안쪽으로 +)] */
  const BAYS = [[121, 11, 175], [196, 9, 90], [12, 9, 70], [66, 8, 60], [236, 9, 95], [292, 8, 85], [100, 7, -45], [140, 8, -40], [330, 8, -50]];
  const cliffK = (a) => Math.min(1, bump(a, 262, 44) + bump(a, 150, 17) + 0.9 * bump(a, 314, 13) + 0.85 * bump(a, 24, 11) + 0.7 * bump(a, 112, 9));
  /* 해안에서 안쪽으로 몇 m인가(바다 쪽은 음수, 잡음으로 만과 곶을 새긴 값) */
  /* 세 값 모두 방향(a)만으로 정해지므로 1/20도마다 미리 재어 두고 잇는다: 격자 64만 점마다 다시 셈하면 시작이 길어진다 */
  const AN = 7200, TB = new Float64Array(AN + 2), TY = new Float64Array(AN + 2), TC = new Float64Array(AN + 2);
  for (let i = 0; i < AN + 2; i++) { const a = (i / AN) * 2 * Math.PI - Math.PI; TB[i] = baseR(a); TC[i] = cliffK(a); for (const b of BAYS) TY[i] += b[2] * bump(a, b[0], b[1]); }
  const byA = (T, a) => { const f = (a + Math.PI) * (AN / (2 * Math.PI)), i = f < 0 ? 0 : f > AN ? AN : f | 0; return T[i] + (T[i + 1] - T[i]) * (f - i); };
  function inland(x, z, a, d) {
    let D = byA(TB, a) - d;
    if (D > 640 || D < -330) return D;                        // 해안에서 멀면 잡음이 필요 없다
    D -= byA(TY, a);
    const k = 1 - sat((Math.abs(D) - 170) / 110);
    return k <= 0 ? D : D + k * (190 * (G.fbm(x * 0.0058 + 3.3, z * 0.0058 + 7.7, 3) - 0.5) + 30 * (G.noise2(x * 0.031 + 1.7, z * 0.031 + 5.2) - 0.5));
  }

  /* ── 큰 지형: 화산, 작은 오름, 산줄기, 강과 호수 ── */
  const VOL = { x: -150, z: -455 }, VS = 3.1;                  // VS: 화산의 치수 배율(반경 186 m, 높이 81 m)
  /* 작은 오름 [x, z, 반지름, 높이, 정상 우묵한 정도] */
  const CONES = [[-585, 95, 128, 40, 0.35], [262, -520, 112, 34, 0.3], [668, -340, 120, 37, 0.35], [-235, 610, 105, 31, 0.3], [668, 205, 92, 27, 0], [-430, 355, 150, 46, 0], [80, 690, 70, 17, 0], [-660, -245, 90, 24, 0.3], [505, -90, 82, 20, 0], [330, 560, 80, 19, 0]];
  /* 산줄기: 꺾은선 둘레로 뾰족한 능선이 선다 */
  const RIDGE = [[-690, -420], [-470, -505], [-300, -470], [60, -600], [330, -640]];
  /* 샛강: 바다(남동쪽)에서 가운데 호수까지. [x, z, 강폭의 절반] */
  const RIVER = [[438, 985, 34], [420, 880, 26], [452, 770, 17], [430, 660, 13], [372, 560, 12], [388, 450, 12], [352, 350, 12], [286, 286, 13], [250, 222, 16], [226, 166, 26]];
  const LAKE = { x: 212, z: 118, rx: 92, rz: 74 };
  /* 꺾은선을 부드러운 곡선으로(구간마다 다섯 토막) */
  const RV = [];
  for (let i = 0; i < RIVER.length - 1; i++) {
    const a = RIVER[Math.max(0, i - 1)], b = RIVER[i], c = RIVER[i + 1], d = RIVER[Math.min(RIVER.length - 1, i + 2)];
    for (let k = 0; k < 5; k++) {
      const t = k / 5, q = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      RV.push([q(0), q(1), q(2)]);
    }
  }
  RV.push(RIVER[RIVER.length - 1]);
  /* 작은 섬 [x, z, 반지름, 높이]과 물이 얕은 모랫길 [x0, z0, x1, z1](썰물 때 드러난 바닷길처럼 걸어서 건넌다) */
  const ISLETS = [[960, -470, 78, 13], [-430, 985, 66, 10], [-1010, 40, 48, 7]];
  const BARS = [[900, -460, 792, -412], [-440, 930, -474, 842], [-474, 842, -500, 728], [-968, 30, -800, 10]];
  function segD(px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, t = sat(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)), ex = px - ax - dx * t, ez = pz - az - dz * t;
    segD.t = t; return Math.sqrt(ex * ex + ez * ez);
  }
  /* 물가까지의 거리(물 위는 음수): 강과 호수 */
  G.riverD = function (x, z) {
    let best = 1e9;
    if (x > -70 && x < 640 && z > -120 && z < 1100) {
      const w = 9 * (G.noise2(x * 0.021 + 4.1, z * 0.021 + 2.2) - 0.5);
      for (let i = 0; i < RV.length - 1; i++) {
        const p = RV[i], q = RV[i + 1];
        if (z < p[1] - 170 && z < q[1] - 170 || z > p[1] + 170 && z > q[1] + 170) continue;
        const d = segD(x, z, p[0], p[1], q[0], q[1]) - (p[2] + (q[2] - p[2]) * segD.t);
        if (d < best) best = d;
      }
      best += w;
      const ux = (x - LAKE.x) / LAKE.rx, uz = (z - LAKE.z) / LAKE.rz, l = Math.sqrt(ux * ux + uz * uz);
      if (l < 3.2) {                                        // 호숫가: 들쭉날쭉한 물가와 갈대 곶
        const ld = (l - 1) * 80 + 52 * (G.noise2(x * 0.0155 + 1.2, z * 0.0155 + 6.4) - 0.5) + 16 * (G.noise2(x * 0.052 + 7.1, z * 0.052 + 0.4) - 0.5);
        if (ld < best) best = ld;
      }
    }
    return best;
  };

  function rawH(x, z) {
    const d = Math.sqrt(x * x + z * z), a = Math.atan2(z, x), D = inland(x, z, a, d), cl = D > 400 ? 0 : byA(TC, a);
    if (D <= 0) {                                                                                // 바다 밑: 모래밭 앞은 완만하게, 절벽 앞은 가파르게
      let s = Math.max(-7, D * (0.15 + 0.5 * cl));
      if (d > 760) {
        for (const q of ISLETS) {
          const l = Math.hypot(x - q[0], z - q[1]) + 22 * (G.noise2(x * 0.03 + 8.8, z * 0.03 + 3.1) - 0.5), e = q[2] - l;
          if (e > -45) s = Math.max(s, e < 0 ? e * 0.17 : 0.3 + q[3] * smooth(sat(e / (q[2] * 0.7))) * (0.75 + 0.5 * G.noise2(x * 0.045, z * 0.045)));
        }
        for (const b of BARS) { const l = segD(x, z, b[0], b[1], b[2], b[3]) + 5 * (G.noise2(x * 0.06, z * 0.06 + 4) - 0.5); if (l < 40) s = Math.max(s, 0.62 - Math.max(0, l - 5) * 0.16); }
      }
      return s;
    }
    const rise = G.lerp(smooth(sat(D / 95)), 0.42 * smooth(sat(D / 9)) + 0.58 * smooth(sat(D / 130)), cl);      // 물가에서 섬 높이까지 오르는 모양
    let h = 0.35 * sat(D / 9) + rise * (2.6 + 11 * G.fbm(x * 0.0098 + 11.3, z * 0.0098 + 4.7, 4) + 13 * cl * (1 - sat((D - 140) / 260)));
    const deep = smooth(sat((D - 60) / 300));
    h += deep * 24 * Math.pow(G.fbm(x * 0.0031 + 3.1, z * 0.0031 + 8.4, 3), 1.4);                // 섬 안쪽의 큰 굴곡
    /* 산줄기 */
    let rd = 1e9;
    for (let i = 0; i < RIDGE.length - 1; i++) { const s = segD(x, z, RIDGE[i][0], RIDGE[i][1], RIDGE[i + 1][0], RIDGE[i + 1][1]); if (s < rd) rd = s; }
    if (rd < 230) {
      const k = smooth(1 - rd / 230), n = 1 - Math.abs(2 * G.fbm(x * 0.0072 + 20.5, z * 0.0072 + 1.4, 3) - 1);     // 능선 잡음: 1에 가까울수록 등마루
      h += deep * k * (9 + 40 * n * n * n);
    }
    /* 화산 */
    const vd = Math.hypot(x - VOL.x, z - VOL.z) / VS;
    if (vd < 60) {
      let cone = 26 * VS * smooth(1 - vd / 60) * (0.94 + 0.12 * G.noise2(x * 0.02, z * 0.02));
      if (vd < 15) cone -= 9.5 * VS * smooth(1 - vd / 15);
      h += cone * sat(D / 40);
    }
    /* 작은 오름: 둥글고 봉긋하게, 몇 곳은 정상이 우묵하다 */
    for (const c of CONES) {
      const dx = x - c[0], dz = z - c[1], q2 = dx * dx + dz * dz;
      if (q2 > c[2] * c[2]) continue;
      const q = Math.sqrt(q2) / c[2];
      h += sat(D / 40) * c[3] * (smooth(1 - q) - (q < 0.24 ? c[4] * smooth(1 - q / 0.24) * 0.6 : 0));
    }
    /* 강과 호수: 물가에서 멀어질수록 원래 높이로 돌아가는 골짜기 */
    const rv = G.riverD(x, z);
    if (rv < 120) {
      const bed = rv < 0 ? Math.max(-2.6, rv * 0.3) : rv < 7 ? rv * 0.16 : 1.12 + (rv - 7) * (0.05 + 0.1 * G.noise2(x * 0.017 + 9.2, z * 0.017 + 6.1));
      const k = smooth(sat((rv - 4) / 116));
      h = Math.min(h, G.lerp(bed, h, k));
    }
    return h;
  }

  /* 그 방향의 실제 해안까지 거리: 바깥에서 안쪽으로 훑어 처음 땅이 나오는 곳(잔교와 배가 바다에 닿게 장소를 놓을 때 쓴다) */
  const CR = new Float32Array(720);
  for (let i = 0; i < 720; i++) {
    const a = (i / 720) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let d = 1180;
    while (d > 300 && rawH(c * d, s * d) < 0.05) d -= 4;
    while (d < 1190 && rawH(c * d, s * d) >= 0.05) d += 0.5;
    CR[i] = d;
  }
  G.coastR = function (a) { const f = ((((a / (Math.PI * 2)) % 1) + 1) % 1) * 720, i = f | 0, t = f - i; return CR[i] * (1 - t) + CR[(i + 1) % 720] * t; };

  /* ── 장소 ── at: 방위각(동쪽 0°, 남쪽 90°)과 해안에서 안쪽으로 몇 m(바닷가 장소), 또는 좌표.
     r: 평평하게 다진 반경(0이면 다지지 않는다), h: 다진 높이(없으면 그 자리 높이), hx·hz: 네모나게 다질 때의 절반 크기,
     tier: 물자의 값어치(1 보통, 2 좋음, 3 아주 좋음), big: 큰 도로가 지나는 곳 */
  G.POI = [];
  const byId = (G.poiById = {});
  function add(id, name, at, r, o) {
    const p = Object.assign({ id: id, name: name, x: 0, z: 0, r: r, h: undefined, y: 0, a: 0, tier: 1 }, o);
    if (at.length === 3) { const a = at[0] * DEG, d = G.coastR(a) - at[2]; p.x = Math.cos(a) * d; p.z = Math.sin(a) * d; } else { p.x = at[0]; p.z = at[1]; }
    p.a = Math.atan2(p.z, p.x);
    G.POI.push(p); byId[id] = p;
  }
  const isle = window.ISLE_POIS || [];
  for (const p of isle) add.apply(null, p);

  /* 장소를 평평하게 다지는 정도 0~1: 안쪽은 1, 가장자리에서 원래 땅으로 이어진다 */
  function flatK(p, x, z) {
    const dx = Math.abs(x - p.x), dz = Math.abs(z - p.z);
    if (p.hx) {
      const ex = Math.max(0, dx - p.hx), ez = Math.max(0, dz - p.hz), m = 26;
      return ex >= m || ez >= m ? 0 : smooth(sat(1 - Math.sqrt(ex * ex + ez * ez) / m));
    }
    const d2 = dx * dx + dz * dz, R = p.r * 1.5;
    if (d2 >= R * R) return 0;
    return smooth(sat((R - Math.sqrt(d2)) / (p.r * 0.5)));
  }
  /* 장소 둘레만 표시해 둔 8 m 격자: 대부분의 땅(장소 밖)은 장소를 훑지 않고 바로 0을 돌려준다. 칸마다 걸치는 장소 하나 또는 여럿의 번호를 적는다 */
  const FC = 8, FN = Math.ceil(SIZE / FC), near = new Array(FN * FN).fill(null);
  G.POI.forEach((p) => {
    if (!p.r) return;
    const Rx = (p.hx ? p.hx + 26 : p.r * 1.5) + FC * 1.5, Rz = (p.hz ? p.hz + 26 : p.r * 1.5) + FC * 1.5;
    const c0 = Math.max(0, Math.floor((p.x - Rx + half) / FC)), c1 = Math.min(FN - 1, Math.floor((p.x + Rx + half) / FC));
    for (let r = Math.max(0, Math.floor((p.z - Rz + half) / FC)); r <= Math.min(FN - 1, Math.floor((p.z + Rz + half) / FC)); r++) for (let c = c0; c <= c1; c++) (near[r * FN + c] || (near[r * FN + c] = [])).push(p);
  });
  /* 장소 주변을 다진 정도 0~1 */
  G.flatW = function (x, z) {
    const c = Math.floor((x + half) / FC), r = Math.floor((z + half) / FC), L = c < 0 || r < 0 || c >= FN || r >= FN ? null : near[r * FN + c];
    if (!L) return 0;
    let w = 0;
    for (let i = 0; i < L.length; i++) { const k = flatK(L[i], x, z); if (k > w) w = k; }
    return w;
  };

  const hg = (G.hgrid = new Float32Array(N * N));
  for (const p of G.POI) p.y = p.h !== undefined ? p.h : rawH(p.x, p.z);
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const x = -half + ix * cell, z = -half + iz * cell;
    if (x * x + z * z > 1290000) { hg[iz * N + ix] = -7; continue; }                           // 섬에서 먼 깊은 바다
    let h = rawH(x, z);
    const c = Math.min(FN - 1, Math.floor((x + half) / FC)), r = Math.min(FN - 1, Math.floor((z + half) / FC)), L = near[r * FN + c];
    if (L) for (let i = 0; i < L.length; i++) { const k = flatK(L[i], x, z); if (k > 0) h = G.lerp(h, L[i].y, k); }
    hg[iz * N + ix] = h;
  }

  /* 지형 삼각형과 똑같이 보간한 높이 (발이 땅에 정확히 붙는다) */
  G.heightAt = function (x, z) {
    const fx = clamp((x + half) / cell, 0, SEG - 1e-4), fz = clamp((z + half) / cell, 0, SEG - 1e-4);
    const ix = fx | 0, iz = fz | 0, u = fx - ix, v = fz - iz, i = iz * N + ix;
    const h00 = hg[i], h10 = hg[i + 1], h01 = hg[i + N], h11 = hg[i + N + 1];
    return u + v <= 1 ? h00 + u * (h10 - h00) + v * (h01 - h00) : h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
  };
  /* 분화구 중심까지 거리. 화산을 키우기 전의 치수로 돌려준다(둘레 13·34·46 같은 기준을 쓰는 곳들이 커진 화산에도 그대로 맞게) */
  G.crater = function (x, z) { const dx = x - VOL.x, dz = z - VOL.z; return Math.sqrt(dx * dx + dz * dz) / VS; };
  G.VOLCANO = { x: VOL.x, z: VOL.z, s: VS };

  /* 그 자리의 풍경: ash 화산재 땅, pine 솔숲, marsh 갈대 늪, dry 마른 억새, field 들과 밭, meadow 풀밭, beach 물가.
     나무·풀·땅빛·소리·새가 모두 이 구분을 같이 쓴다 */
  G.biome = function (x, z) {
    const h = G.heightAt(x, z);
    if (h < 1.3) return 'beach';
    const v = G.crater(x, z), n = G.fbm(x * 0.0046 + 31.7, z * 0.0046 + 12.9, 3), rv = G.riverD(x, z);
    if (v < 44 + n * 12) return 'ash';
    if (rv < 34 + n * 20 && h < 6) return 'marsh';
    if (z < -90 + (n - 0.5) * 260 && n > 0.4) return 'pine';
    if (n > 0.6) return 'pine';
    if (x < -120 && n < 0.47) return 'dry';
    if (h < 16 && n < 0.5) return 'field';
    return 'meadow';
  };
})();
