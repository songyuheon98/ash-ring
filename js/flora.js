/* 잿빛 고리 · flora — 나무 심기(1/2). 풍경(G.biome)과 잡음으로 숲의 짜임새를 정한다: 빽빽한 솔숲과 숲속 빈터, 섞인 숲, 골짜기의 작은 숲,
   밭 사이 방풍림, 풀밭의 외톨이 나무, 화산재 땅의 흰 나무와 고사목, 바닷바람에 쏠린 해송. 어느 기기에서나 똑같은 자리에 선다(줄기가 몸과 총알을 막으므로) */
(function () {
  'use strict';
  const G = window.G, TAU = Math.PI * 2;

  /* ── 풍경 조사 ── 12.5 m 칸마다 한 번만 재어 나무·덤불·갈대·풀이 같이 쓴다 */
  const SC = 12.5, SN = Math.ceil(2080 / SC), S0 = -1040, BI = { beach: 0, ash: 1, marsh: 2, pine: 3, dry: 4, field: 5, meadow: 6 };
  let S = null;
  G.floraSites = function () {
    if (S) return S;
    const n = SN * SN;
    S = { n: SN, c: SC, o: S0, h: new Float32Array(n), b: new Uint8Array(n), g: new Float32Array(n), q: new Float32Array(n), sea: new Float32Array(n), rv: new Float32Array(n), v: new Float32Array(n) };
    /* 강까지의 거리는 재는 값이 비싸다: 50 m 칸의 값이 넉넉히 멀면 그대로 쓰고 물가만 꼼꼼히 잰다 */
    const RC = new Float32Array(1764).fill(1e9), river = (x, z) => { const i = Math.floor((x + 1050) / 50), j = Math.floor((z + 1050) / 50), q = j * 42 + i; if (RC[q] === 1e9) RC[q] = G.riverD(-1025 + i * 50, -1025 + j * 50); return RC[q] > 110 ? RC[q] : G.riverD(x, z); };
    for (let j = 0; j < SN; j++) for (let i = 0; i < SN; i++) {
      const x = S0 + (i + 0.5) * SC, z = S0 + (j + 0.5) * SC, k = j * SN + i, d = Math.sqrt(x * x + z * z), h = (S.h[k] = d > 1060 ? -9 : G.heightAt(x, z));
      if (h < -1) { S.h[k] = -9; continue; }
      S.b[k] = BI[G.biome(x, z)]; S.v[k] = G.crater(x, z); S.rv[k] = river(x, z);
      S.g[k] = G.fbm(x * 0.0125 + 5, z * 0.0125 + 1, 3);                     // 숲의 짙고 옅음(빈터)
      S.q[k] = G.fbm(x * 0.0095 + 41, z * 0.0095 + 9, 2);                    // 어떤 나무가 섞이는지, 풀밭의 작은 숲
      S.sea[k] = G.coastR(Math.atan2(z, x)) - d;                             // 바다까지
    }
    return S;
  };
  G.floraSiteAt = (x, z) => { const s = G.floraSites(), i = Math.floor((x - S0) / SC), j = Math.floor((z - S0) / SC); return i < 0 || j < 0 || i >= SN || j >= SN ? -1 : j * SN + i; };
  /* 칸마다 want(칸)그루를 흩뿌린다. 모두 합쳐 target쯤 되게 고르게 줄인다(모자라면 그대로) */
  G.floraScatter = function (rand, want, target, fn) {
    const s = G.floraSites(), W = new Float32Array(SN * SN);
    let sum = 0;
    for (let k = 0; k < W.length; k++) if (s.h[k] > -9) sum += W[k] = want(k, s) * ((SC * SC) / 100);      // want는 100 m²에 몇 그루인지
    const m = Math.min(1, target / Math.max(1, sum));
    let made = 0;
    for (let k = 0; k < W.length; k++) {
      let w = W[k] * m; if (!w) continue;
      const i = k % SN, j = (k / SN) | 0;
      for (w += rand(); w >= 1; w--) if (fn(S0 + (i + rand()) * SC, S0 + (j + rand()) * SC, k, s)) made++;
    }
    return made;
  };

  /* 빽빽한 숲 바닥에는 솔잎과 낙엽이 쌓여 흙빛이 얼룩얼룩 비친다(땅 덧칠 그림의 빨강). 숲이 짙을수록 넓다 */
  const litter = (k) => { const g = S.g[k], i = k % SN, j = (k / SN) | 0, c = G.poiById.cabin, dc = c ? Math.hypot(S0 + (i + 0.5) * SC - c.x, S0 + (j + 0.5) * SC - c.z) : 999; return dc < 105 ? (g < 0.36 ? 20 : 84) : S.b[k] === 3 ? G.clamp((g - 0.46) / 0.1, 0, 1) * 84 : S.b[k] === 6 && S.q[k] > 0.59 ? 60 : 0; };
  G.on('groundmask', (g, P, k) => {
    G.floraSites();
    const c = document.createElement('canvas'), q = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = SN;
    const im = q.createImageData(SN, SN); for (let i = 0; i < SN * SN; i++) { im.data[i * 4] = S.h[i] > 2 ? litter(i) : 0; im.data[i * 4 + 3] = 255; }
    q.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(c, P(S0), P(S0), SN * SC * k, SN * SC * k);
  });
  /* 장소 파일이 덧칠한 마당·포장·밭이 얼마나 짙은가(0~1). 풀이 그 위로 자라지 않게 한다. 솔잎 깔린 숲 바닥(84 이하)은 세지 않는다.
     그림의 픽셀은 기기마다 조금씩 다르므로 몸과 총알을 막는 것(나무·바위) 심기에는 쓰지 않는다: 장소가 나무를 치우고 싶으면 G.clearings에 네모를 넣는다 */
  let MK = null; const MR = 1024, soil = (v) => (v <= 0 ? 0 : v >= 51 ? 1 : v / 51);
  G.floraMask = function (x, z) {
    if (!MK) {
      const src = G.groundMask && G.groundMask.image;
      if (src) { const c = document.createElement('canvas'), q = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = MR; q.drawImage(src, 0, 0, MR, MR); MK = q.getImageData(0, 0, MR, MR).data; } else MK = [];
    }
    const i = Math.floor((x / G.cfg.SIZE + 0.5) * MR), j = Math.floor((z / G.cfg.SIZE + 0.5) * MR);
    return i < 0 || j < 0 || i >= MR || j >= MR || !MK.length ? 0 : Math.max(soil(MK[(j * MR + i) * 4] + MK[(j * MR + i) * 4 + 1] * 0.6 - 100), soil(MK[(j * MR + i) * 4 + 2]));
  };

  /* 나무·바위를 심지 않을 네모들 { x0, x1, z0, z1 }: 장소 파일이 G.initFlora 전에 넣는다(밭, 활주로 둘레, 시야를 틔울 자리) */
  G.clearings = G.clearings || [];
  const cleared = (x, z) => { for (const c of G.clearings) if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return true; return false; };

  /* 심어도 되는 자리인가: 다진 땅·길·강·절벽·건물·바위를 비켜 선다 */
  G.floraFree = function (x, z, h, o) {
    if (h < o.low || G.flatW(x, z) > 0.05 || cleared(x, z) || G.crater(x, z) < (o.ash || 34) || G.pathD(x, z) < o.path) return false;
    const k = G.floraSiteAt(x, z); if ((k < 0 || S.rv[k] < o.river + 14) && G.riverD(x, z) < o.river) return false;
    if (Math.abs(G.heightAt(x + 2, z) - h) + Math.abs(G.heightAt(x, z + 2) - h) > 2.2) return false;
    return !G.under(x, z, o.house) && !G.pushOut({ x: x, z: z }, h, o.body);
  };
  const TREE = { low: 2.2, path: 4, river: 3, house: 2.6, body: 1.1 }, WIND_ROT = -Math.atan2(0.5, 0.86);

  const SPEC = { pine1: 'pine', pine2: 'pine', pine3: 'pine', pineW: 'pine', broad1: 'broad', broad2: 'broad', broad3: 'broad', poplar: 'broad', willow: 'broad', pale: 'birch', camellia: 'camellia', mandarin: 'mandarin', palm: 'palm', dead1: 'dead', dead2: 'dead' };
  G.initFlora = function () {
    const r = G.mulberry(77231), grove = G.poiById.cabin, trees = [], taken = new Set(), T0 = performance.now();
    G.initLeafTex();
    const key = (x, z, c) => Math.floor((x + 1500) / c) * 2000 + Math.floor((z + 1500) / c);
    /* 나무 하나를 세운다: 줄기 상자는 모양의 밑동 굵기와 높이를 따른다 */
    G.floraTree = function (id, x, z, s, rot, sy, hue, k, y) {
      const h = y === undefined ? G.heightAt(x, z) : y, sh = G.floraAdd(id, x, h - 0.12, z, s, rot, sy, hue, k), w = Math.max(id === 'pale' ? 0.13 : 0.16, sh.tr * s * 1.05), top = sh.H * s * sy * Math.min(0.5, sh.trunk || 0.3);
      if (sh.tr) G.solid(x - w, x + w, h - 0.4, h + top, z - w, z + w);
      if (sh.sight) G.sightBlob(x, z, h + sh.sight[0] * s * sy, h + sh.sight[1] * s * sy, sh.sight[2] * s, sh.sight[3]);
      trees.push({ x: x, z: z, y: h, top: h + sh.H * s * sy, s: s * (sh.R / 2.8), r: rot, kind: SPEC[id], leaf: SPEC[id] !== 'pine' && SPEC[id] !== 'dead' });
      return sh;
    };
    const tint = (x, z) => [(r() - 0.42) * 0.36 + (G.noise2(x * 0.017 + 31, z * 0.017 + 5) - 0.5) * 0.44 + (r() < 0.02 ? 0.35 : 0), 0.82 + r() * 0.36];      // 나무마다, 그리고 숲의 자리마다 빛깔이 다르다
    const stand = (id, x, z, s, rot, hueUp) => { const t = tint(x, z); G.floraTree(id, x, z, s, rot === undefined ? r() * TAU : rot, 0.92 + r() * 0.18, t[0] + (hueUp || 0), t[1]); };

    /* 장소 파일이 부탁한 나무를 먼저(정한 자리 그대로) */
    const low = [], walls = (G.blds || []).map((b) => [b.x0, b.x1, b.z0, b.z1]).concat((G.houses || []).map((h) => [h.cx - h.w / 2, h.cx + h.w / 2, h.cz - h.d / 2, h.cz + h.d / 2]));
    /* 집 안이나 벽에 바짝 붙은 나무는 벽에서 떼어 놓는다(가지와 잎이 방 안으로 들어가지 않게) */
    const offWall = (p, m) => { for (const w of walls) { const a = p.x - w[0] + m, b = w[1] + m - p.x, c = p.z - w[2] + m, d = w[3] + m - p.z, k = Math.min(a, b, c, d); if (k <= 0) continue; if (k === a) p.x -= a; else if (k === b) p.x += b; else if (k === c) p.z -= c; else p.z += d; } };
    /* 바깥문 앞 2.6 m는 비운다: 문 앞에 선 나무는 벽을 따라 가까운 쪽 옆으로 옮긴다 */
    const gates = []; for (const b of G.blds || []) for (const q of b.doors || []) { if (q.f) continue; const ns = q.s === 'n' || q.s === 's', k = q.s === 'n' || q.s === 'w' ? -1 : 1; gates.push([ns ? (b.x0 + b.x1) / 2 + q.c : k < 0 ? b.x0 : b.x1, ns ? (k < 0 ? b.z0 : b.z1) : (b.z0 + b.z1) / 2 + q.c, ns, k, q.w / 2]); }
    const offDoor = (p, m) => { for (const g of gates) { const u = (g[2] ? p.z - g[1] : p.x - g[0]) * g[3], v = g[2] ? p.x - g[0] : p.z - g[1], w = g[4] + m; if (u < -0.2 || u > 2.6 || Math.abs(v) >= w) continue; const t = (v < 0 ? -w : w) - v; if (g[2]) p.x += t; else p.z += t; } };
    for (const p of G.plants) {
      if (p.kind === 'camellia' || p.kind === 'mandarin') offWall(p, 0.5 + 0.8 * p.s); else if (p.kind === 'pine' || p.kind === 'broad' || p.kind === 'dead') offWall(p, 0.8);
      if (p.kind === 'camellia' || p.kind === 'mandarin') offDoor(p, 0.4 + 0.8 * p.s); else if (p.kind !== 'reed' && p.kind !== 'flower' && p.kind !== 'hedge') offDoor(p, 0.8);
      const f = G.floorAt(p.x, p.z), g = G.heightAt(p.x, p.z), y = f > g && f - g < 1.4 ? f : g;
      const id = p.kind === 'pine' ? (r() < 0.65 ? 'pine2' : 'pine3') : p.kind === 'broad' ? (r() < 0.6 ? 'broad1' : 'broad2') : p.kind === 'dead' ? (r() < 0.5 ? 'dead1' : 'dead2') : p.kind === 'birch' ? 'pale' : p.kind === 'mandarin' || p.kind === 'camellia' || p.kind === 'palm' || p.kind === 'poplar' || p.kind === 'willow' ? p.kind : '';
      if (!id) { low.push([p, y]); continue; }
      G.floraTree(id, p.x, p.z, p.s * (id === 'broad2' ? 0.86 : 1), r() * TAU, 0.95 + r() * 0.1, (r() - 0.5) * 0.24, 0.92 + r() * 0.2, y);
      taken.add(key(p.x, p.z, 3));
    }

    /* 숲: 칸(100 m²)마다 몇 그루 */
    const want = (k, s) => {
      const b = s.b[k], g = s.g[k], q = s.q[k], h = s.h[k], sea = s.sea[k], v = s.v[k];
      if (h < 1.8) return 0;
      const i = k % SN, j = (k / SN) | 0, dc = Math.hypot(S0 + (i + 0.5) * SC - grove.x, S0 + (j + 0.5) * SC - grove.z);
      if (dc < 105) return g < 0.36 ? 1.2 : 5.4;                              // 솔밭 산장 둘레는 어디보다 빽빽하다
      if (b === 1) return v < 37 ? 0 : v < 60 ? (q > 0.45 ? 1.5 : 0.35) : 0.2;
      let w = 0;
      if (b === 3) w = (g < 0.4 ? 0.06 : g < 0.46 ? 0.7 : g < 0.54 ? 1.9 : 3.7) * (0.45 + 1.1 * G.noise2(i * 0.75 + 3, j * 0.75 + 7));      // 솔숲: 빽빽한 숲과 성긴 숲, 빈터가 번갈아 나온다
      else if (b === 6) w = q > 0.6 ? 3.6 : q > 0.56 ? 1.1 : s.rv[k] > 0 && s.rv[k] < 60 && g > 0.5 ? 2.4 : 0.13;
      else if (b === 2) w = g > 0.52 ? 1.5 : 0.16;
      else if (b === 4) w = q > 0.62 ? 1.6 : 0.09;
      else if (b === 5) w = q > 0.64 ? 2.4 : 0.05;
      if (s.rv[k] > 3 && s.rv[k] < 17) w = Math.max(w, g > 0.45 ? 1.5 : 0.3);      // 물가의 버들
      if (sea < 110 && sea > 8 && h > 2.4 && b !== 2) w = Math.max(w, g > 0.46 ? 1.9 : 0.35);      // 바닷가 해송
      return w;
    };
    const place = (x, z, k, s) => {
      const h = G.heightAt(x, z), b = s.b[k], g = s.g[k], q = s.q[k], a = r(), c = r(), sea = s.sea[k], ky = key(x, z, 2.7);
      if (taken.has(ky) || !G.floraFree(x, z, h, TREE)) return false;
      taken.add(ky);
      if (b === 1) { if (a < 0.72) stand('pale', x, z, 0.75 + c * 0.5); else stand(c < 0.5 ? 'dead1' : 'dead2', x, z, 0.7 + r() * 0.4); return true; }
      if (s.rv[k] > 0 && s.rv[k] < 18 && sea > 40 && a < 0.62) { stand('willow', x, z, 0.8 + c * 0.4, undefined, 0.08); return true; }
      if (sea < 110 && b !== 3 && b !== 2) { if (a < 0.85) stand('pineW', x, z, 0.75 + c * 0.6, WIND_ROT + (r() - 0.5) * 0.7); else stand('pine3', x, z, 0.7 + c * 0.4); return true; }
      if (b === 3 || Math.hypot(x - grove.x, z - grove.z) < 105) {
        const mixed = q > 0.52 && Math.hypot(x - grove.x, z - grove.z) > 125, edge = g < 0.5;
        if (mixed && a < 0.55) { stand(c < 0.45 ? 'broad1' : 'broad2', x, z, 0.85 + r() * 0.45); if (r() < 0.12) return true; }
        else if (a > 0.972) stand('dead1', x, z, 0.8 + c * 0.5);
        else if (edge) stand(a < 0.62 ? 'pine2' : a < 0.9 ? 'pine3' : 'broad1', x, z, 0.78 + c * 0.45);
        else stand(a < 0.84 ? 'pine1' : a < 0.93 ? 'pine2' : 'pine3', x, z, 0.82 + c * 0.5);
        return true;
      }
      if (b === 2) { stand(a < 0.8 ? 'broad1' : 'pale', x, z, 0.72 + c * 0.35, undefined, 0.16); return true; }
      if (b === 4) { stand(a < 0.6 ? 'pine3' : a < 0.78 ? 'dead1' : 'broad1', x, z, 0.75 + c * 0.45, undefined, 0.12); return true; }
      const lone = b === 6 ? q < 0.56 : q < 0.62;
      stand(lone ? (a < 0.42 ? 'broad3' : a < 0.6 ? 'broad2' : a < 0.84 ? 'pine3' : 'broad1') : a < 0.42 ? 'broad1' : a < 0.78 ? 'broad2' : a < 0.9 ? 'pine2' : 'pale', x, z, (lone ? 1 : 0.8) + c * 0.42);
      return true;
    };
    /* 방풍림: 들과 밭을 가르는 솔 줄. 비스듬한 두 방향 가운데 자리마다 하나 */
    const ca = Math.cos(0.34), sa = Math.sin(0.34);
    let belts = 0;
    for (let v = -960; v < 960; v += 82) for (let u = -1000; u < 1000; u += 2.7) {
      const on = G.noise2(Math.floor(u / 62) * 7.31 + 3.5, v * 0.13 + 1.7) > 0.52, e = r(), f = r();
      if (!on || e < 0.08) continue;
      const x = u * ca - (v + f * 1.1) * sa, z = u * sa + (v + f * 1.1) * ca, k = G.floraSiteAt(x, z), s = G.floraSites();
      if (k < 0 || s.h[k] < 2.5 || (s.b[k] !== 5 && s.b[k] !== 4) || taken.has(key(x, z, 2.2)) || !G.floraFree(x, z, G.heightAt(x, z), TREE)) continue;
      taken.add(key(x, z, 2.2)); taken.add(key(x, z, 2.7)); belts++;
      stand('pine2', x, z, 0.62 + f * 0.22);
    }
    /* 가로수: 들과 풀밭을 지나는 큰길 군데군데 미루나무가 두 줄로 섰다(길에서 먼 데서도 길이 어디인지 보인다) */
    let rows = 0;
    G.PATHS.forEach((p, pi) => {
      if (p.w !== 3) return;
      let run = 0, next = 6;
      for (let i = 1; i < p.length; i++) {
        const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az, L = Math.hypot(dx, dz) || 1;
        for (; next < run + L; next += 9.5) {
          const t = (next - run) / L, sec = Math.floor(next / 150), on = G.noise2(sec * 3.7 + pi * 11.3 + 0.5, pi * 5.1 + 2.2) > 0.5, kind = G.noise2(sec * 1.9 + 7, pi * 3.3 + 40) > 0.4 ? 'poplar' : 'broad1';
          for (const e of [-1, 1]) {
            const o = 8.3 + r() * 0.5, u = r(), x = ax + dx * t - (dz / L) * o * e, z = az + dz * t + (dx / L) * o * e, k = G.floraSiteAt(x, z), s = G.floraSites();
            if (!on || u < 0.1 || k < 0 || s.h[k] < 2.4 || (s.b[k] !== 5 && s.b[k] !== 6 && s.b[k] !== 4) || taken.has(key(x, z, 2.7)) || !G.floraFree(x, z, G.heightAt(x, z), TREE)) continue;
            taken.add(key(x, z, 2.7)); rows++; stand(kind, x, z, 0.78 + u * 0.24);
          }
        }
        run += L;
      }
    });
    const TARGET = 10900 - trees.length;
    G.floraScatter(r, want, TARGET * 1.26, place);
    G.treeList = trees;
    G.initFlora2(low, taken, key);
    G.floraStats.placeMs = Math.round(performance.now() - T0) ; G.floraStats.belts = belts; G.floraStats.rows = rows;
    G.floraBuild();
    G.floraStats.initMs = Math.round(performance.now() - T0);
  };

  /* ── 다른 파일이 쓰는 추리기 ── 수가 많은 InstancedMesh를 시야 안의 것만 그리게 한다(60 m 칸으로 묶어 재고, reach 밖은 버린다) */
  const culls = [], fr = new THREE.Frustum(), pm = new THREE.Matrix4(), cp = new THREE.Vector3(), CC = 60;
  G.cullable = function (m, list, rad, reach) {                // list: [{x, y, z}], rad(항목) → 둘러싸는 공의 반지름
    const n = list.length, SM = m.instanceMatrix.array, SC = m.instanceColor ? m.instanceColor.array : null, cells = new Map();
    list.forEach((t, i) => { const k = Math.floor((t.z + 3000) / CC) * 200 + Math.floor((t.x + 3000) / CC); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); });
    const c = { m: m, n: n, M: new Float32Array(n * 16), C: SC ? new Float32Array(n * 3) : null, P: new Float32Array(n * 4), cells: [], reach: reach || 1e9 };
    let o = 0;
    cells.forEach((L) => {
      let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      const from = o;
      for (const i of L) {
        const t = list[i], r = rad(t), y = t.y + r * 0.7;
        c.M.set(SM.subarray(i * 16, i * 16 + 16), o * 16); if (SC) c.C.set(SC.subarray(i * 3, i * 3 + 3), o * 3);
        c.P[o * 4] = t.x; c.P[o * 4 + 1] = y; c.P[o * 4 + 2] = t.z; c.P[o * 4 + 3] = r; o++;
        x0 = Math.min(x0, t.x - r); x1 = Math.max(x1, t.x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); z0 = Math.min(z0, t.z - r); z1 = Math.max(z1, t.z + r);
      }
      c.cells.push({ a: from, b: o, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 });
    });
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (m.instanceColor) m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    culls.push(c);
  };
  /* 공이 시야에 -1 안 들어옴, 0 걸침, 1 온전히 들어옴 */
  function inView(x, y, z, r) {
    let all = 1;
    for (let i = 0; i < 6; i++) { const p = fr.planes[i], d = p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant; if (d < -r) return -1; if (d < r) all = 0; }
    return all;
  }

  G.cullInstances = function () {
    G.cullFlora(G.camera);
    if (!culls.length) return;
    const cam = G.camera, fogFar = G.scene.fog.far + 40;
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); cam.getWorldPosition(cp);
    for (const c of culls) {
      const A = c.m.instanceMatrix.array, CA = c.C ? c.m.instanceColor.array : null, P = c.P, M = c.M, C = c.C, far = Math.min(fogFar, c.reach), far2 = far * far;
      let k = 0;
      for (let ci = 0; ci < c.cells.length; ci++) {
        const L = c.cells[ci], cd = Math.hypot(L.x - cp.x, L.z - cp.z);
        if (cd - L.r > far) continue;
        const v = inView(L.x, L.y, L.z, L.r), close = cd - L.r < 40;
        if (v < 0 && !close) continue;
        if (v > 0 && cd + L.r < far) {
          A.set(M.subarray(L.a * 16, L.b * 16), k * 16); if (CA) CA.set(C.subarray(L.a * 3, L.b * 3), k * 3);
          k += L.b - L.a; continue;
        }
        for (let i = L.a; i < L.b; i++) {
          const x = P[i * 4], z = P[i * 4 + 2], dx = x - cp.x, dz = z - cp.z, d2 = dx * dx + dz * dz;
          if (d2 > far2) continue;                              // 안개 너머(폭풍 속에서는 훨씬 가깝다)
          if (d2 > 1600 && inView(x, P[i * 4 + 1], z, P[i * 4 + 3]) < 0) continue;
          const a = k * 16, b = i * 16;
          for (let q = 0; q < 16; q++) A[a + q] = M[b + q];
          if (CA) { CA[k * 3] = C[i * 3]; CA[k * 3 + 1] = C[i * 3 + 1]; CA[k * 3 + 2] = C[i * 3 + 2]; }
          k++;
        }
      }
      c.m.count = k;
      const im = c.m.instanceMatrix; im.updateRange.offset = 0; im.updateRange.count = k * 16; im.needsUpdate = true;
      if (CA) { const ic = c.m.instanceColor; ic.updateRange.offset = 0; ic.updateRange.count = k * 3; ic.needsUpdate = true; }
    }
  };
})();
