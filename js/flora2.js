/* 잿빛 고리 · flora2 — 심기(2/2). 이끼 낀 현무암, 숲 가장자리 덤불, 물가 갈대, 쓰러진 통나무와 그루터기, 꽃 무더기, 산울타리와 밭작물,
   잎에 가려 안 보이는 것(G.bushBlocks), 바람과 풍력 날개 */
(function () {
  'use strict';
  const G = window.G, TAU = Math.PI * 2;

  /* ── 잎에 가리기 ── 덤불·갈대·수관을 둥근 덩어리로 보고, 시선이 잎 속을 지난 길이 × 짙은 정도(1이 되면 안 보인다)를 잰다.
     보는 사람 코앞(1.3 m)의 잎은 세지 않는다: 덤불에 숨은 사람은 내다볼 수 있다 */
  const BC = 16, BH = G.cfg.SIZE / 2, BW = Math.ceil(G.cfg.SIZE / BC), blob = [], cell = new Map();
  let seen = null, stamp = 0;
  G.sightBlob = function (x, z, y0, y1, r, k) {
    const i = blob.length / 6;
    blob.push(x, (y0 + y1) / 2, z, r, Math.max(0.2, (y1 - y0) / 2), k);
    for (let j = Math.floor((z - r + BH) / BC); j <= Math.floor((z + r + BH) / BC); j++) for (let c = Math.floor((x - r + BH) / BC); c <= Math.floor((x + r + BH) / BC); c++) { const q = j * BW + c; if (!cell.has(q)) cell.set(q, []); cell.get(q).push(i); }
  };
  G.bushBlocks = function (ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 3.5) return false;                                               // 코앞이면 덤불 속도 보인다
    /* 키 큰 마른풀에 엎드린 사람: 9 m 넘게 떨어지면 안 보인다 */
    if (d > 9 && G.tallGrass && by - G.heightAt(bx, bz) < 0.62 && G.tallGrass(bx, bz) > 0.5) return true;
    if (!seen || seen.length < blob.length / 6) seen = new Uint32Array(blob.length / 6);
    stamp++;
    const t0 = 1.3 / d;
    let sum = 0;
    const visit = (L) => {
      for (let q = 0; q < L.length; q++) {
        const i = L[q]; if (seen[i] === stamp) continue; seen[i] = stamp;
        const o = i * 6, r = blob[o + 3], h = blob[o + 4], ox = (ax - blob[o]) / r, oy = (ay - blob[o + 1]) / h, oz = (az - blob[o + 2]) / r, vx = dx / r, vy = dy / h, vz = dz / r;
        const a = vx * vx + vy * vy + vz * vz, b = ox * vx + oy * vy + oz * vz, c = ox * ox + oy * oy + oz * oz - 1, D = b * b - a * c;
        if (D <= 0) continue;
        const e = Math.sqrt(D), s0 = Math.max(t0, (-b - e) / a), s1 = Math.min(1, (-b + e) / a);
        if (s1 > s0) sum += (s1 - s0) * d * blob[o + 5];
        if (sum >= 1) return true;
      }
      return false;
    };
    let cx = Math.floor((ax + BH) / BC), cz = Math.floor((az + BH) / BC);
    const ex = Math.floor((bx + BH) / BC), ez = Math.floor((bz + BH) / BC), sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    let tx = dx ? ((cx + (dx > 0 ? 1 : 0)) * BC - BH - ax) / dx : 9, tz = dz ? ((cz + (dz > 0 ? 1 : 0)) * BC - BH - az) / dz : 9;
    const gx = dx ? BC / Math.abs(dx) : 9, gz = dz ? BC / Math.abs(dz) : 9;
    for (let n = 0; n < 200; n++) {
      const L = cell.get(cz * BW + cx);
      if (L && visit(L)) return true;
      if (cx === ex && cz === ez) break;
      if (Math.min(tx, tz) > 1) break;
      if (tx < tz) { cx += sx; tx += gx; } else { cz += sz; tz += gz; }
    }
    return false;
  };

  /* ── 심기 ── low: 장소 파일이 부탁한 낮은 것들 [[부탁, 바닥 높이]…], taken·key: 나무가 선 칸 */
  G.initFlora2 = function (low, taken, key) {
    const r = G.mulberry(90417), S = G.floraSites(), hue = () => (r() - 0.45) * 0.4, k1 = () => 0.84 + r() * 0.32;
    const put = (id, x, y, z, s, rot, sy, h, k) => { const sh = G.floraAdd(id, x, y, z, s, rot, sy, h, k); if (sh.sight) G.sightBlob(x, z, y + sh.sight[0] * s, y + sh.sight[1] * s * sy, sh.sight[2] * s, sh.sight[3]); return sh; };

    /* 장소의 산울타리·밭작물·갈대·꽃 */
    const hedges = low.filter((p) => p[0].kind === 'hedge');
    for (const q of hedges) {
      const p = q[0], y = q[1];
      /* 이웃한 울타리 쪽으로 눕히고, 사이가 벌어졌으면 채운다 */
      let nx = 0, nz = 0;
      for (const w of hedges) { const dx = w[0].x - p.x, dz = w[0].z - p.z; if (w === q) continue; if (Math.abs(dz) < 0.4 && Math.abs(dx) < 2.7) nx = Math.max(nx, dx); if (Math.abs(dx) < 0.4 && Math.abs(dz) < 2.7) nz = Math.max(nz, dz); if (Math.abs(dz) < 0.4 && Math.abs(dx) < 2.7 && !nx) nx = -0.01; }
      const alongZ = nz > 0 && nx <= 0 || (nx === 0 && hedges.some((w) => w !== q && Math.abs(w[0].x - p.x) < 0.4 && Math.abs(w[0].z - p.z) < 2.7)), H = 1.3 * p.s, one = (x, z, rot) => { const hh = G.heightAt(x, z); put('hedge', x, Math.abs(hh - y) < 1.4 ? Math.max(hh, y > hh + 0.05 ? y : hh) : y, z, p.s, rot, 0.97 + r() * 0.06, hue() * 0.6, k1()); };
      const hx = (alongZ ? 0.46 : 0.64) * p.s, hz = (alongZ ? 0.64 : 0.46) * p.s;
      one(p.x, p.z, (alongZ ? Math.PI / 2 : 0) + (r() < 0.5 ? Math.PI : 0));
      G.solid(p.x - hx, p.x + hx, y - 0.3, y + H, p.z - hz, p.z + hz);
      if (nx > 1.3 * p.s) { for (let t = 1.2 * p.s; t < nx - 0.3; t += 1.2 * p.s) one(p.x + t, p.z, 0); G.solid(p.x + hx, p.x + nx - hx, y - 0.3, y + H, p.z - 0.46 * p.s, p.z + 0.46 * p.s); }
      if (nz > 1.3 * p.s) { for (let t = 1.2 * p.s; t < nz - 0.3; t += 1.2 * p.s) one(p.x, p.z + t, Math.PI / 2); G.solid(p.x - 0.46 * p.s, p.x + 0.46 * p.s, y - 0.3, y + H, p.z + 0.64 * p.s, p.z + nz - 0.64 * p.s); }
    }
    for (const q of low) {
      const p = q[0], y = q[1], kd = p.kind, n = G.noise2(p.x * 0.021 + 3.3, p.z * 0.021 + 8.1);
      if (kd === 'hedge') continue;
      if (kd === 'crop') put('crop' + G.clamp(Math.floor(n * 4.6 - 0.3), 0, 3), p.x, y, p.z, p.s * (0.9 + r() * 0.25), r() * TAU, 0.9 + r() * 0.3, hue() * 0.5, k1());      // 한 밭에는 같은 작물이 자란다
      else if (kd === 'flower') put('flower' + G.clamp(Math.floor(G.noise2(p.x * 0.09 + 13, p.z * 0.09 + 4) * 4.8 - 0.4), 0, 3), p.x, y, p.z, p.s * (0.9 + r() * 0.3), r() * TAU, 0.9 + r() * 0.25, 0, 0.95 + r() * 0.2);
      else if (kd === 'reed') put('reed', p.x, y - 0.05, p.z, p.s * (0.85 + r() * 0.3), r() * TAU, 0.9 + r() * 0.2, hue() * 0.5, k1());
      else if (kd === 'bush') put('bush' + (1 + ((r() * 2) | 0)), p.x, y - 0.05, p.z, p.s, r() * TAU, 1, hue(), k1());
      else if (kd === 'log') logAt(p.x, p.z, p.s, 0); else if (kd === 'stump') stumpAt(p.x, p.z, p.s); else if (kd === 'rock') rockAt(p.x, p.z, p.s, 0.5);
    }

    /* 바위: 분화구 둘레에 많고, 솔숲에서는 이끼가 두껍다. 몇 개씩 무리 지어 눕는다 */
    function rockAt(x, z, s, moss) {
      const id = r() < 0.4 ? 'rock1' : r() < 0.6 ? 'rock2' : 'rock3', h = G.heightAt(x, z), w = s * 0.72, top = id === 'rock3' ? 0.78 : id === 'rock1' ? 0.66 : 0.5, sy = 0.9 + r() * 0.2, c = 0.8 + r() * 0.36;
      G.floraAdd(id, x, h + s * 0.08, z, s, r() * TAU, sy, moss, (moss ? 0.18 : 0.085) * c);      // 분화구 둘레의 현무암은 검다
      G.solid(x - w, x + w, h - 0.5, h + s * top * sy + s * 0.08, z - w, z + w);
    }
    const ROCK = { low: 0.6, path: 3.2, river: -1, house: 2.4, body: 1.7, ash: 14 };
    G.floraScatter(r, (k, s) => {
      const b = s.b[k], v = s.v[k];
      if (b === 1) return v < 16 ? 0 : 1.1;
      return b === 0 ? (s.sea[k] < 60 ? 0.35 : 0.05) : s.q[k] < 0.36 ? 0.55 : b === 3 ? 0.2 : 0.09;
    }, 1700, (x, z, k, s) => {
      const h = G.heightAt(x, z), b = s.b[k], moss = b === 3 ? 0.75 : b === 1 || b === 0 ? 0 : s.g[k] > 0.5 ? 0.5 : 0.18;
      if (!G.floraFree(x, z, h, ROCK)) return false;
      const S0 = 0.6 + r() * r() * 1.9;
      rockAt(x, z, S0, moss);
      if (r() < 0.4) { const a = r() * TAU, q = S0 * 1.35 + 0.3, x1 = x + Math.cos(a) * q, z1 = z + Math.sin(a) * q; if (G.floraFree(x1, z1, G.heightAt(x1, z1), ROCK)) rockAt(x1, z1, S0 * (0.35 + r() * 0.3), moss); }
      return true;
    });

    /* 쓰러진 통나무와 그루터기: 솔숲과 섞인 숲. 통나무는 네 방향으로만 눕히고 1 m씩 상자를 이어 붙인다(비스듬히 누워도 몸에 맞게) */
    function logAt(x, z, s, dir) {
      const a = dir * Math.PI / 4 + (dir === 0 ? 0 : 0), c = Math.cos(a), sn = Math.sin(a), h = G.heightAt(x, z), e0 = G.heightAt(x + c * 1.6 * s, z - sn * 1.6 * s), e1 = G.heightAt(x - c * 1.6 * s, z + sn * 1.6 * s);
      if (Math.abs(e0 - h) > 0.32 || Math.abs(e1 - h) > 0.32) return false;
      const y = Math.min(h, (e0 + e1) / 2);
      G.floraAdd('log', x, y - 0.04, z, s, a, 1, 0.1, 0.86 + r() * 0.25);
      const n = dir % 2 ? 7 : 1, L = 2 * s, w = dir % 2 ? 0.3 * s : 0.32 * s;
      if (n === 1) { const ax = dir === 0 ? L : w, az = dir === 0 ? w : L; G.solid(x - ax, x + ax, y - 0.3, y + 0.56 * s, z - az, z + az); }
      else for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * 2 * (L - 0.12), X = x + c * t, Z = z - sn * t; G.solid(X - w, X + w, y - 0.3, y + 0.56 * s, Z - w, Z + w); }
      return true;
    }
    function stumpAt(x, z, s) { const h = G.heightAt(x, z); G.floraAdd('stump', x, h - 0.03, z, s, r() * TAU, 1, 0.1, 0.86 + r() * 0.25); G.solid(x - 0.34 * s, x + 0.34 * s, h - 0.3, h + 0.5 * s, z - 0.34 * s, z + 0.34 * s); }
    const LOG = { low: 2.4, path: 4, river: 3, house: 4, body: 2.1 }, STUMP = { low: 2.4, path: 3.4, river: 3, house: 2.4, body: 0.9 };
    G.floraScatter(r, (k, s) => (s.b[k] === 3 ? (s.g[k] > 0.5 ? 0.2 : 0.06) : s.b[k] === 6 && s.q[k] > 0.58 ? 0.09 : s.b[k] === 1 && s.v[k] > 38 ? 0.05 : 0), 420, (x, z) => (G.floraFree(x, z, G.heightAt(x, z), LOG) ? logAt(x, z, 0.85 + r() * 0.45, (r() * 4) | 0) : false));
    G.floraScatter(r, (k, s) => (s.b[k] === 3 ? (s.g[k] < 0.53 ? 0.14 : 0.05) : 0), 300, (x, z) => { if (!G.floraFree(x, z, G.heightAt(x, z), STUMP)) return false; stumpAt(x, z, 0.8 + r() * 0.6); return true; });

    /* 덤불: 숲 가장자리와 빈터에 두껍게, 길섶과 풀밭에는 무리 지어, 바닷가에는 낮게 퍼진 것. 부딪히지 않지만 앉으면 몸이 가린다 */
    const BUSH = { low: 1.9, path: 2.4, river: 1.5, house: 1.3, body: 0.7, ash: 40 };
    let nb = 0;
    G.floraScatter(r, (k, s) => {
      const b = s.b[k], g = s.g[k], q = s.q[k], sea = s.sea[k];
      if (s.h[k] < 1.7 || b === 1) return 0;
      if (b === 3) return g > 0.4 && g < 0.5 ? 1.8 : g < 0.4 ? 0.35 : 0.6;
      if (sea < 95 && sea > 6) return q > 0.44 ? 1.5 : 0.2;
      return b === 6 ? (q > 0.53 && q < 0.6 ? 1.7 : q > 0.6 ? 0.7 : g > 0.56 ? 1.2 : 0.12) : b === 2 ? 0.45 : b === 4 ? (g > 0.55 ? 0.9 : 0.1) : g > 0.57 ? 0.8 : 0.06;
    }, 2700, (x, z, k, s) => {
      const h = G.heightAt(x, z), b = s.b[k], a = r();
      if (!G.floraFree(x, z, h, BUSH)) return false;
      const sea = s.sea[k] < 95 && b !== 3, id = sea ? (a < 0.75 ? 'bush2' : 'bush1') : b === 3 ? (a < 0.42 ? 'bush1' : a < 0.68 ? 'bush3' : a < 0.8 ? 'bush2' : 'pineS') : b === 6 && a < 0.12 ? 'bush3' : a < 0.7 ? 'bush1' : 'bush2';
      put(id, x, h - 0.06, z, id === 'pineS' ? 0.7 + r() * 0.8 : 0.82 + r() * 0.5, r() * TAU, 0.9 + r() * 0.22, hue() + (sea ? -0.1 : b === 4 ? 0.15 : 0), k1() * (sea ? 1.12 : 1));
      nb++;
      /* 옆으로 번진 작은 것들: 낱낱이 흩어지지 않고 한 무더기로 뭉친다 */
      for (let i = 0, n = id === 'pineS' ? 1 : (r() * 3.4) | 0, a0 = r() * TAU; i < n; i++) { const a1 = a0 + i * 1.9 + r() * 0.6, q = 1.0 + r() * 1.5, x1 = x + Math.cos(a1) * q, z1 = z + Math.sin(a1) * q, h1 = G.heightAt(x1, z1); if (!G.floraFree(x1, z1, h1, BUSH)) continue; put(r() < 0.75 ? id : 'bush2', x1, h1 - 0.06, z1, 0.5 + r() * 0.5, r() * TAU, 0.85 + r() * 0.3, hue() + (sea ? -0.1 : b === 4 ? 0.15 : 0), k1()); nb++; }
      return true;
    });

    /* 갈대: 강과 호숫가를 따라 띠로, 늪에는 군데군데 */
    G.floraScatter(r, (k, s) => { const v = s.rv[k]; return v > -9 && v < 13 ? (s.g[k] > 0.4 ? 3.4 : 0.9) : s.b[k] === 2 && v < 40 && s.h[k] < 3 ? (s.q[k] > 0.5 ? 1.6 : 0.15) : 0; }, 3400, (x, z) => {
      const h = G.heightAt(x, z), v = G.riverD(x, z);
      if (h < -0.75 || h > 3 || v < -4.5 || (v > 5.5 && r() < 0.6) || G.pathD(x, z) < 2.2 || G.flatW(x, z) > 0.1 || G.under(x, z, 1) || G.floorAt(x, z) > h + 0.1 || G.pushOut({ x: x, z: z }, Math.max(h, -0.4), 0.8)) return false;
      put('reed', x, h - 0.08, z, 0.8 + r() * 0.42, r() * TAU, 0.86 + r() * 0.3, hue(), k1());
      for (let i = 0, n = 2 + r() * 5; i < n; i++) {           // 뿌리로 번져 빽빽한 띠를 이룬다. 물 쪽일수록 키가 크다
        const a = r() * TAU, q = 0.7 + r() * 1.9, x1 = x + Math.cos(a) * q, z1 = z + Math.sin(a) * q, h1 = G.heightAt(x1, z1), v1 = G.riverD(x1, z1);
        if (h1 < -0.75 || h1 > 1.9 || v1 < -4.5 || (v1 > 6.5 && h1 > 0.9) || G.under(x1, z1, 1) || G.floorAt(x1, z1) > h1 + 0.1) continue;
        put('reed', x1, h1 - 0.08, z1, 0.72 + r() * 0.4, r() * TAU, (h1 < 0.1 ? 1 : 0.8) + r() * 0.25, hue(), k1());
      }
      return true;
    });

    /* 들꽃 무더기: 풀밭 군데군데 한 가지 꽃이 모여 핀다 */
    G.floraScatter(r, (k, s) => (s.b[k] === 6 || s.b[k] === 5 ? (s.g[k] < 0.4 ? 2.4 : 0.05) : 0), 1500, (x, z) => {
      const h = G.heightAt(x, z), n = G.noise2(x * 0.017 + 3, z * 0.017 + 7);
      if (!G.floraFree(x, z, h, STUMP) || G.fbm(x * 0.06 + 2, z * 0.06, 2) < 0.48) return false;
      put('flower' + G.clamp(Math.floor(n * 5 - 0.5), 0, 3), x, h - 0.04, z, 0.75 + r() * 0.45, r() * TAU, 0.85 + r() * 0.3, 0, 0.9 + r() * 0.25);
      return true;
    });

    blades(r);
  };

  /* 풍력 날개: 날 하나를 120°씩 돌려 세 장을 한 메시로 */
  function blades(r) {
    const b1 = G.buildBoxes([[0, 5.4, 0, 0.6, 10, 0.16, 0xe8eae6]]), sp = b1.attributes.position.array, sc = b1.attributes.color.array, pos = [], col = [];
    for (let k = 0; k < 3; k++) {
      const c = Math.cos(k * 2.0944), s = Math.sin(k * 2.0944);
      for (let i = 0; i < sp.length; i += 3) { pos.push(sp[i] * c - sp[i + 1] * s, sp[i] * s + sp[i + 1] * c, sp[i + 2]); col.push(sc[i], sc[i + 1], sc[i + 2]); }
    }
    const bladeG = G.geoFrom(pos, col), bladeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    G.blades = [];
    for (const t of G.turbines) {
      const m = new THREE.Mesh(bladeG, bladeMat);
      m.position.set(t.x, t.y, t.z); m.rotation.z = r() * 6; m.castShadow = true;
      G.scene.add(m); G.blades.push(m);
    }
  }

  /* 바람: 비 오는 날 세고, 재 폭풍 속에서는 더 거세다. 나무·덤불·풀이 같은 바람을 받는다 */
  let gale = 1, wt = 0;
  G.updateFlora = function (dt) {
    for (const b of G.blades) b.rotation.z += dt * 0.9 * gale;
    const want = 1 + (G.wetK && G.wetK.value ? 0.5 : 0) + (G.stormK > 0 ? 1.3 : 0);
    gale += (want - gale) * Math.min(1, dt * 0.7);
    wt = (wt + dt * (0.75 + gale * 0.35)) % 6283.2;                           // 세찰수록 빠르게 흔들린다
    const w = G.floraU.wind.value; w.z = wt; w.w = gale;
  };
})();
