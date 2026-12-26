/* 잿빛 고리 · inlight — 집 안 빛: 창과 문으로 들어온 하늘빛이 방 안에 어떻게 퍼지는지 미리 재어 둔다(창가는 밝고 안쪽은 어둑하다).
   지붕 아래 자리마다 여러 쪽으로 빛줄기를 쏘아 밖이 보이는 몫과 그 쪽을 구하고, 카메라 둘레의 것만 작은 3차원 무늬(ilV)에 담아
   모든 재질의 하늘빛(반구광)에 곱한다. 집·가구·사람·손에 든 총이 모두 같은 빛을 받는다. 그림에만 쓰고 놀이의 판정에는 쓰지 않는다.
   등불(lamp.js의 G.lamps)도 같은 무늬의 넷째 칸에 담는다: 벽에 가린 데는 어둡고, 창과 문으로는 새어 나온다. 등이 몇 개든 그리는 값은 같다.
   G.inLight.k: 1 켬, 0 끔 · at(x, y, z): 그 자리의 밝기(0~1, 밖이면 1) · lampAt(x, y, z): 등불 밝기 · relight(x, z, r): 등이 꺼지거나 켜졌으니 둘레를 다시 잰다 */
(function () {
  'use strict';
  const G = window.G, Q = G.isQuest, CH = 16, N = Q ? 4 : 6, NX = CH * N, NY = Q ? 16 : 24, C2 = NX * 2, DOWN = Q ? 5 : 8;
  const vol = new Uint8Array(NX * NX * NY * 4), cov = new Uint8Array(C2 * C2 * 4);
  const tV = new THREE.Data3DTexture(vol, NX, NX, NY), tC = new THREE.DataTexture(cov, C2, C2, THREE.RGBAFormat);
  for (const t of [tV, tC]) { t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.clone = () => t; t.needsUpdate = true; }
  tV.wrapR = THREE.ClampToEdgeWrapping;
  /* ilO: 무늬의 왼쪽 앞 구석 x·z, 맨 아래 높이, 켜짐 / ilS: 가로 크기의 역수, 높이의 역수, 가장 어두운 데의 밝기, 창빛의 세기 */
  const O = new Float32Array(4), S = new Float32Array([1 / NX, 1 / NY, 0.56, 5.2]), LC = new Float32Array(4), IMAX = 2;      // LC: 등불의 빛깔×세기, 켜짐
  const I = (G.inLight = { k: 1, floor: 0.56, gain: 5.2, chunks: new Map(), todo: 0, ms: 0, made: 0, tV: tV, tC: tC, lampC: [1, 0.66, 0.34], lampGain: 11 });

  (function patch() {
    const C = THREE.ShaderChunk;
    C.lights_pars_begin = [
      'uniform vec4 ilO, ilS, ilL; uniform sampler2D ilC; uniform highp sampler3D ilV;',      // fsO: 하늘 트임(farshade.js가 이 앞에 끼운다). 지붕 아래에서는 되돌린다
      '#ifndef FS_SKY', 'const float fsO = 1.0;', '#endif',
      'void inLight(vec3 vp, vec3 vn, inout vec3 irr) {',
      '  if (ilO.w <= 0.0) return;',
      '  mat3 m = mat3(viewMatrix); vec3 p = (vp - viewMatrix[3].xyz) * m, n = vn * m; vec2 q = (p.xz + n.xz * 0.34 - ilO.xy) * ilS.x, e = abs(q - 0.5);',
      '  float ed = max(e.x, e.y); if (ed >= 0.5) return;',
      '  vec4 c = textureLod(ilC, q, 0.0); float ins = smoothstep(0.38, 0.62, c.g) * smoothstep(-0.12, 0.12, c.r * 32.0 + ilO.z - p.y - n.y * 0.25), lp = c.b * ilL.w;',      // c.r 지붕 밑면의 높이, c.g 지붕 아래인가, c.b 등불이 닿는 자리인가
      '  if (ins <= 0.0 && lp <= 0.0) return;',
      '  float fd = smoothstep(0.5, 0.43, ed);',
      '  vec4 v = textureLod(ilV, vec3(q, (p.y + n.y * 0.45 - ilO.z) * ilS.y), 0.0);',
      '  if (ins > 0.0) {',
      '    vec2 d = v.gb * 2.0 - 1.0; float w = pow(v.r, 0.9) * max(0.12, 1.0 + dot(n.xz, d) * 1.9 + n.y * 0.1);',      // 창을 마주 보는 면은 밝고 등진 면은 어둡다
      '    vec3 l = ilS.z * vec3(1.06, 1.0, 0.9) + ilS.w * w * vec3(0.96, 1.0, 1.05);',
      '    irr *= mix(vec3(1.0), min(l, vec3(mix(2.9, 0.97, smoothstep(0.2, 0.4, v.r)))) / fsO, ins * ilO.w * fd);',      // 처마·바깥 층계 밑처럼 하늘이 널리 보이는 데는 한데보다 밝아지지 않는다(2.9배까지 밝히는 것은 창가뿐)
      '  }',
      '  if (lp > 0.0) {',
      Q ? '    float a = v.a * (0.92 + 0.08 * n.y);' :
        '    float a = textureLod(ilV, vec3(q + n.xz * 0.36 * ilS.x, (p.y + n.y * 0.7 - ilO.z) * ilS.y), 0.0).a, b = textureLod(ilV, vec3(q - n.xz * 0.9 * ilS.x, (p.y - n.y * 0.6 - ilO.z) * ilS.y), 0.0).a; a *= clamp(0.86 + (a - b) * 1.5, 0.4, 1.25);',      // 등 쪽을 보는 면이 더 밝다
      '    irr += ilL.rgb * (a * a * lp * fd);',
      '  }',
      '}', ''].join('\n') + C.lights_pars_begin;
    const a = '#if defined( RE_IndirectSpecular )';
    if (C.lights_fragment_begin.indexOf(a) < 0) { console.warn('inlight: 셰이더 조각이 끼워지지 않았다'); return; }
    C.lights_fragment_begin = C.lights_fragment_begin.replace(a, '#if defined( RE_IndirectDiffuse ) && ( NUM_HEMI_LIGHTS > 0 )\n\tinLight( geometry.position, geometry.normal, irradiance );\n#endif\n' + a);
    for (const k in THREE.ShaderLib) {
      const U = THREE.ShaderLib[k].uniforms;
      if (U && U.directionalLights) { U.ilO = { value: O }; U.ilS = { value: S }; U.ilL = { value: LC }; U.ilC = { value: tC }; U.ilV = { value: tV }; }
    }
  })();

  /* 빛줄기의 쪽: 위쪽 반구 전체와 수평 아래 조금. 하늘은 1, 바깥 땅에서 되비치는 빛은 0.4로 친다 */
  const DIR = [], NR = Q ? 26 : 44;
  let wAll = 0;
  for (let i = 0; i < NR; i++) {
    const y = 1 - ((i + 0.5) / NR) * 1.42, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, w = y >= -0.02 ? 1 : 0.4;
    DIR.push([Math.cos(a) * r, y, Math.sin(a) * r, w]); wAll += w;
  }

  /* 한 칸(16 m 네모)을 재는 일. 조금씩 나눠서 한다(yield 때마다 쉰다). 지붕 아래인 자리가 없으면 null */
  const PAD = 12, GC = 2, GW = (CH + PAD * 2) / GC;
  function* make(cx, cz) {
    const x0 = cx * CH, z0 = cz * CH, H = G.heightAt, L = G.nearBoxes(x0 - PAD, x0 + CH + PAD, z0 - PAD, z0 + CH + PAD, [], true).filter((b) => b.y1 > -50 && !b.door && !b.sky && !b.lamp && b.y0 < H((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) + 70);      // 섬 밑 깊은 곳의 대기실과 하늘의 비행선은 뺀다
   
    const roof = new Float32Array(1024).fill(-99); let any = false, lo = 1e9, hi = -1e9;
    for (const b of L) {
      if (b.x1 - b.x0 < 1.1 || b.z1 - b.z0 < 1.1 || b.x1 < x0 || b.x0 > x0 + CH || b.z1 < z0 || b.z0 > z0 + CH) continue;
      for (let j = Math.max(0, Math.ceil((b.z0 - z0) * 2 - 0.5)); j < 32 && z0 + (j + 0.5) / 2 <= b.z1; j++) for (let i = Math.max(0, Math.ceil((b.x0 - x0) * 2 - 0.5)); i < 32 && x0 + (i + 0.5) / 2 <= b.x1; i++) {
        const g = H(x0 + (i + 0.5) / 2, z0 + (j + 0.5) / 2);
        if (b.y0 < g + 1.7 || b.y0 <= roof[j * 32 + i]) continue;
        roof[j * 32 + i] = b.y0; any = true; if (g < lo) lo = g; if (b.y0 > hi) hi = b.y0;
      }
    }
    /* 이 칸에 빛이 닿는 등불 */
    const LP = (G.lamps || []).filter((l) => l.on && l.x > x0 - l.r && l.x < x0 + CH + l.r && l.z > z0 - l.r && l.z < z0 + CH + l.r);
    if (!any && !LP.length) return null;
    if (LP.length) { for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) lo = Math.min(lo, H(x0 + i * 4, z0 + j * 4)); for (const l of LP) hi = Math.max(hi, l.y + 0.8); if (hi - lo > 38) lo = Math.max(lo, Math.min(...LP.map((l) => l.y)) - 12); }
    yield;
    /* 가까운 상자만 보게 2 m 칸에 나눠 담는다 */
    const grid = new Array(GW * GW), gx = x0 - PAD, gz = z0 - PAD, cell = (v) => (v < 0 ? 0 : v >= GW ? GW - 1 : v | 0), mark = new Int32Array(L.length); let stamp = 0;
    L.forEach((b, n) => { for (let r = cell((b.z0 - gz) / GC), r1 = cell((b.z1 - gz) / GC); r <= r1; r++) for (let c = cell((b.x0 - gx) / GC), c1 = cell((b.x1 - gx) / GC); c <= c1; c++) (grid[r * GW + c] || (grid[r * GW + c] = [])).push(n); });
    yield;
    const yb = Math.floor(lo), ny = Math.min(40, Math.max(1, Math.ceil(hi) - yb)), V = new Uint8Array(CH * CH * ny * 4), ok = new Uint8Array(CH * CH * ny);
    const roofAt = (x, z) => { const i = Math.floor((x - x0) * 2), j = Math.floor((z - z0) * 2); return i >= 0 && j >= 0 && i < 32 && j < 32 ? roof[j * 32 + i] : -98; };
    /* 한 줄기: 상자에 막히면 닿은 자리가 바깥벽일 때만 조금(0.25) 밝다. 땅으로 가면 바깥 땅일 때 0.4 */
    const cast = (ox, oy, oz, d) => {
      const ix = 1 / d[0], iy = 1 / d[1], iz = 1 / d[2], sx = d[0] > 0 ? 1 : -1, sz = d[2] > 0 ? 1 : -1, ddx = GC * Math.abs(ix), ddz = GC * Math.abs(iz);
      let c = Math.floor((ox - gx) / GC), r = Math.floor((oz - gz) / GC), tx = ((c + (sx > 0 ? 1 : 0)) * GC + gx - ox) * ix, tz = ((r + (sz > 0 ? 1 : 0)) * GC + gz - oz) * iz, tE = 0, best = 99; stamp++;
      while (c >= 0 && r >= 0 && c < GW && r < GW && tE <= best && oy + d[1] * tE < hi + 1) {
        const K = grid[r * GW + c];
        if (K) for (let k = 0; k < K.length; k++) {
          const n = K[k]; if (mark[n] === stamp) continue; mark[n] = stamp;
          const b = L[n]; let a = (b.x0 - ox) * ix, e = (b.x1 - ox) * ix, t0 = a < e ? a : e, t1 = a < e ? e : a;
          a = (b.y0 - oy) * iy; e = (b.y1 - oy) * iy; if (a > e) { const s = a; a = e; e = s; } if (a > t0) t0 = a; if (e < t1) t1 = e; if (t0 > t1) continue;
          a = (b.z0 - oz) * iz; e = (b.z1 - oz) * iz; if (a > e) { const s = a; a = e; e = s; } if (a > t0) t0 = a; if (e < t1) t1 = e;
          if (t0 <= t1 && t1 > 0 && t0 < best) best = t0 > 0 ? t0 : 0;
        }
        if (tx < tz) { tE = tx; tx += ddx; c += sx; } else { tE = tz; tz += ddz; r += sz; }
      }
      const t = best < 99 ? best - 0.3 : 0;
      if (d[1] < -0.02) { const g = H(ox, oz), tg = (g - oy) * iy; if (tg < best) return roofAt(ox + d[0] * tg, oz + d[2] * tg) > g ? 0.03 : d[3]; }
      if (best >= 99) return d[3];
      return t > 0 && roofAt(ox + d[0] * t, oz + d[2] * t) < oy + d[1] * t ? 0.25 : 0.02;
    };
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
      const x = x0 + i + 0.5, z = z0 + j + 0.5, g = H(x, z), q = Math.max(roof[(j * 2) * 32 + i * 2], roof[(j * 2 + 1) * 32 + i * 2 + 1], roof[(j * 2) * 32 + i * 2 + 1], roof[(j * 2 + 1) * 32 + i * 2]);
      if (q < -90) continue;
      const near = L.filter((b) => b.x0 <= x + 0.05 && b.x1 >= x - 0.05 && b.z0 <= z + 0.05 && b.z1 >= z - 0.05);
      for (let k = 0; k < ny; k++) {
        const y = yb + k + 0.5; if (y < g + 0.05 || y > q) continue;
        if (near.some((b) => y > b.y0 - 0.02 && y < b.y1 + 0.02)) continue;                    // 벽·가구 속
        let s = 0, ax = 0, az = 0;
        for (let n = 0; n < NR; n++) { const d = DIR[n], e = cast(x, y, z, d); s += e; ax += d[0] * e; az += d[2] * e; }
        const o = (k * CH * CH + j * CH + i) * 4, m = s > 1e-4 ? 1 / s : 0; ok[o >> 2] = 1;
        V[o] = Math.min(255, (s / wAll) * 255); V[o + 1] = 127.5 + 127.5 * ax * m; V[o + 2] = 127.5 + 127.5 * az * m;
      }
      yield;
    }
    /* 벽 속·바깥 칸은 가까운 방 안 값으로 채운다(사이를 이어 읽을 때 바깥 값이 새지 않게) */
    for (let pass = 0; pass < 2; pass++) {
      const add = [];
      for (let k = 0; k < ny; k++) for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
        const o = k * CH * CH + j * CH + i; if (ok[o]) continue;
        let n = 0, a = 0, b = 0, c = 0;
        for (let dk = -1; dk < 2; dk++) for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) {
          const ii = i + di, jj = j + dj, kk = k + dk; if (ii < 0 || jj < 0 || kk < 0 || ii >= CH || jj >= CH || kk >= ny) continue;
          const p = kk * CH * CH + jj * CH + ii; if (!ok[p]) continue;
          const w = dk ? 0.25 : 1; n += w; a += V[p * 4] * w; b += V[p * 4 + 1] * w; c += V[p * 4 + 2] * w;
        }
        if (n) add.push(o, a / n, b / n, c / n);
      }
      for (let n = 0; n < add.length; n += 4) { const o = add[n]; ok[o] = 1; V[o * 4] = add[n + 1]; V[o * 4 + 1] = add[n + 2]; V[o * 4 + 2] = add[n + 3]; }
      yield;
    }
    if (!LP.length) return { yb: yb, ny: ny, V: V, roof: roof, lamp: null };

    /* 등불: 등에서 곧장 닿는 빛을 자리마다 재고, 벽과 바닥에서 한 번 되비친 빛을 둘레에 조금 번지게 한다 */
    const NV = CH * CH * ny, E = new Float32Array(NV), open = new Uint8Array(NV), lamp = new Uint8Array(CH * CH);
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
      const x = x0 + i + 0.5, z = z0 + j + 0.5, g = H(x, z), K = grid[Math.floor((z - gz) / GC) * GW + Math.floor((x - gx) / GC)], C = K ? K.filter((n) => { const b = L[n]; return b.x0 <= x + 0.03 && b.x1 >= x - 0.03 && b.z0 <= z + 0.03 && b.z1 >= z - 0.03; }) : null;
      for (let k = 0; k < ny; k++) { const y = yb + k + 0.5; if (y < g - 0.1) continue; if (C && C.some((n) => y > L[n].y0 - 0.02 && y < L[n].y1 + 0.02)) continue; open[k * CH * CH + j * CH + i] = 1; }
    }
    yield;
    /* 두 자리 사이가 트였는가 */
    const clear = (ox, oy, oz, qx, qy, qz) => {
      const dx = qx - ox || 1e-6, dy = qy - oy || 1e-6, dz = qz - oz || 1e-6, ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ddx = GC * Math.abs(ix), ddz = GC * Math.abs(iz);
      let c = Math.floor((ox - gx) / GC), r = Math.floor((oz - gz) / GC), tx = ((c + (sx > 0 ? 1 : 0)) * GC + gx - ox) * ix, tz = ((r + (sz > 0 ? 1 : 0)) * GC + gz - oz) * iz, tE = 0; stamp++;
      while (c >= 0 && r >= 0 && c < GW && r < GW && tE < 0.98) {
        const K = grid[r * GW + c];
        if (K) for (let k = 0; k < K.length; k++) {
          const n = K[k]; if (mark[n] === stamp) continue; mark[n] = stamp;
          const b = L[n]; let a = (b.x0 - ox) * ix, e = (b.x1 - ox) * ix, t0 = a < e ? a : e, t1 = a < e ? e : a;
          a = (b.y0 - oy) * iy; e = (b.y1 - oy) * iy; if (a > e) { const s = a; a = e; e = s; } if (a > t0) t0 = a; if (e < t1) t1 = e; if (t0 > t1) continue;
          a = (b.z0 - oz) * iz; e = (b.z1 - oz) * iz; if (a > e) { const s = a; a = e; e = s; } if (a > t0) t0 = a; if (e < t1) t1 = e;
          if (t0 <= t1 && t1 > 0.01 && t0 < 0.97) return false;
        }
        if (tx < tz) { tE = tx; tx += ddx; c += sx; } else { tE = tz; tz += ddz; r += sz; }
      }
      return true;
    };
    for (const l of LP) {
      const j0 = Math.max(0, Math.floor(l.z - l.r - z0)), j1 = Math.min(CH - 1, Math.floor(l.z + l.r - z0)), i0 = Math.max(0, Math.floor(l.x - l.r - x0)), i1 = Math.min(CH - 1, Math.floor(l.x + l.r - x0)), k0 = Math.max(0, Math.floor(l.y - l.r - yb)), k1 = Math.min(ny - 1, Math.floor(l.y + l.r * 0.6 - yb));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) {
          const o = k * CH * CH + j * CH + i; if (!open[o]) continue;
          const x = x0 + i + 0.5, y = yb + k + 0.5, z = z0 + j + 0.5, dx = x - l.x, dy = y - l.y, dz = z - l.z, d2 = dx * dx + dy * dy + dz * dz, u = d2 / (l.r * l.r); if (u >= 1) continue;
          let e = (l.k * (1 - u) * (1 - u)) / (l.out ? 0.35 + d2 / 4.4 : 1 + d2 / 7); if (dy > 0.1) e *= l.out ? 0.25 : l.cool ? 0.4 : 0.38;      // 갓이 위를 가린다
          if (e < 0.006 || !clear(l.x, l.y, l.z, x, y, z)) continue;
          E[o] += e;
        }
        yield;
      }
    }
    const NB = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], D = E.slice();
    for (let pass = 0; pass < 3; pass++) {                 // 되비친 빛
      const F = E.slice();
      for (let k = 0; k < ny; k++) for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
        const o = k * CH * CH + j * CH + i; if (!open[o]) continue;
        let s = 0, n = 0;
        for (const q of NB) { const a = i + q[0], b = j + q[1], c = k + q[2]; if (a < 0 || b < 0 || c < 0 || a >= CH || b >= CH || c >= ny) continue; const p = c * CH * CH + b * CH + a; if (open[p]) { s += F[p]; n++; } }
        E[o] = D[o] + (n ? (s / n) * 0.42 : 0);
      }
      yield;
    }
    for (let k = 0; k < ny; k++) for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {      // 벽 속은 둘레 값의 가운데로
      const o = k * CH * CH + j * CH + i; let e = E[o];
      if (!open[o]) { let s = 0, n = 0; for (let dk = -1; dk < 2; dk++) for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const a = i + di, b = j + dj, c = k + dk; if (a < 0 || b < 0 || c < 0 || a >= CH || b >= CH || c >= ny) continue; const p = c * CH * CH + b * CH + a; if (open[p]) { s += E[p]; n++; } } e = n ? s / n : 0; }
      const v = Math.sqrt(Math.min(1, e / IMAX)) * 255; V[o * 4 + 3] = v; if (v > 4) lamp[j * CH + i] = 255;
    }
    return { yb: yb, ny: ny, V: V, roof: roof, lamp: lamp };
  }

  /* 카메라 둘레의 칸을 무늬에 옮겨 담는다 */
  function fill(ox, oz, yb) {
    vol.fill(0); cov.fill(0); let any = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const K = I.chunks.get((ox + c) * 4096 + oz + r); if (!K) continue; any++;
      for (let k = 0; k < K.ny; k++) {
        const y = K.yb + k - yb; if (y < 0 || y >= NY) continue;
        for (let j = 0; j < CH; j++) vol.set(K.V.subarray((k * CH + j) * CH * 4, (k * CH + j + 1) * CH * 4), ((y * NX + r * CH + j) * NX + c * CH) * 4);
      }
      for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
        const q = K.roof[j * 32 + i], o = ((r * 32 + j) * C2 + c * 32 + i) * 4; if (K.lamp) cov[o + 2] = K.lamp[(j >> 1) * CH + (i >> 1)]; if (q < -90) continue;
        cov[o] = G.clamp((q - yb) * 7.96875, 0, 255); cov[o + 1] = 255;
      }
    }
    /* 지붕 높이를 한 칸 밖으로 번지게 한다(가장자리에서 높이가 0과 섞이지 않게) */
    if (any) {
      const src = cov.slice();
      for (let j = 1; j < C2 - 1; j++) for (let i = 1; i < C2 - 1; i++) {
        const o = (j * C2 + i) * 4; if (src[o + 1]) continue;
        const m = Math.max(src[o - 4], src[o + 4], src[o - C2 * 4], src[o + C2 * 4], src[o - C2 * 4 - 4], src[o - C2 * 4 + 4], src[o + C2 * 4 - 4], src[o + C2 * 4 + 4]); if (m) cov[o] = m;
      }
      tV.needsUpdate = tC.needsUpdate = true;
    }
    O[0] = ox * CH; O[1] = oz * CH; O[2] = yb; I.any = any; O[3] = any ? I.k : 0;
  }

  const redo = [];
  let job = null, jobKey = 0, sx = 1e9, sz = 1e9, sy = 1e9, dirty = false, waitT = 0;
  const cam = new THREE.Vector3();
  /* 프레임마다 조금씩(PC 1.6 ms, 헤드셋 0.7 ms) 재고, 카메라가 8 m쯤 움직이거나 새로 잰 칸이 생기면 옮겨 담는다. budget을 크게 주면 한 번에(시험용) */
  I.update = function (budget) {
    if (!I.on || !I.k) { O[3] = 0; return; }
    const t0 = performance.now(), B = budget || (Q ? 0.7 : 1.6);
    if (I.eye) cam.copy(I.eye); else G.camera.getWorldPosition(cam);
    if (cam.y > G.heightAt(cam.x, cam.z) + 90 || cam.y < -50) { O[3] = 0; sx = 1e9; return; }      // 비행 중이거나 대기실이면 잴 것이 없다
    const cx = Math.floor(cam.x / CH), cz = Math.floor(cam.z / CH), hx = Math.round(cam.x / CH - N / 2), hz = Math.round(cam.z / CH - N / 2), yb = Math.floor(cam.y / 4) * 4 - DOWN;
    for (let guard = 0; guard < 4000 && performance.now() - t0 < B; guard++) {
      if (!job) {
        let bd = 1e9, bk = 0, bx = 0, bz = 0, left = 0;
        for (let r = hz; r < hz + N; r++) for (let c = hx; c < hx + N; c++) {
          const k = c * 4096 + r; if (I.chunks.has(k)) continue; left++;
          const d = (c - cx) * (c - cx) + (r - cz) * (r - cz); if (d < bd) { bd = d; bk = k; bx = c; bz = r; }
        }
        I.todo = left; if (!left) { if (!redo.length) break; bk = redo.shift(); bx = Math.floor(bk / 4096 + 0.5); bz = bk - bx * 4096; }
        job = make(bx, bz); jobKey = bk;
      }
      const s = job.next();
      if (s.done) { const had = I.chunks.get(jobKey); I.chunks.set(jobKey, s.value); if (s.value || had) { dirty = true; I.made++; } job = null; }
    }
    I.ms += (performance.now() - t0 - I.ms) * 0.05;
    waitT++;
    if (hx !== sx || hz !== sz || yb !== sy || (dirty && (waitT > 20 || budget))) { sx = hx; sz = hz; sy = yb; dirty = false; waitT = 0; fill(hx, hz, yb); }
    S[2] = I.floor; S[3] = I.gain;
    const lk = (G.lampK || 0) * I.lampGain * IMAX; LC[0] = I.lampC[0] * lk; LC[1] = I.lampC[1] * lk; LC[2] = I.lampC[2] * lk; LC[3] = lk > 0.01 ? 1 : 0;
  };
  I.at = function (x, y, z) {
    const c = Math.floor(x / CH), r = Math.floor(z / CH), K = I.chunks.get(c * 4096 + r); if (!K) return 1;
    const i = Math.floor(x - c * CH), j = Math.floor(z - r * CH), k = Math.floor(y - K.yb);
    if (K.roof[Math.floor((z - r * CH) * 2) * 32 + Math.floor((x - c * CH) * 2)] < y) return 1;
    return k >= 0 && k < K.ny ? K.V[(k * CH * CH + j * CH + i) * 4] / 255 : 1;
  };
  I.lampAt = function (x, y, z) {
    const c = Math.floor(x / CH), r = Math.floor(z / CH), K = I.chunks.get(c * 4096 + r), k = K && K.lamp ? Math.floor(y - K.yb) : -1; if (k < 0 || k >= K.ny) return 0;
    const v = K.V[(k * CH * CH + Math.floor(z - r * CH) * CH + Math.floor(x - c * CH)) * 4 + 3] / 255; return v * v * IMAX;
  };
  /* 옛 칸은 새로 잴 때까지 그대로 쓴다(깜빡이지 않게) */
  I.relight = function (x, z, R) { for (let c = Math.floor((x - R) / CH); c <= Math.floor((x + R) / CH); c++) for (let r = Math.floor((z - R) / CH); r <= Math.floor((z + R) / CH); r++) { const k = c * 4096 + r; if (I.chunks.has(k) && redo.indexOf(k) < 0) redo.push(k); } };
  I.reset = function () { I.chunks.clear(); redo.length = 0; job = null; sx = 1e9; };
  G.on('init', () => { I.on = true; });
  G.on('tick', () => I.update());
})();
