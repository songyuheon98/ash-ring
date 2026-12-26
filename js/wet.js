/* 잿빛 고리 · wet — 비. 빗줄기와 빗방울 튀는 자리, 처마에서 떨어지는 물을 그리기 두 번으로 그린다. 자리는 모두 셰이더가 셈한다.
   비가 닿는 높이 그림(rm): 눈 둘레 0.5 m 칸마다 땅·지붕·담 위의 높이를 적어 둔다. 빗줄기는 그 아래로 내려오지 못하므로 집 안과 지붕 밑에는 비가 오지 않고, 물은 지붕이나 담 위에서 튄다.
   그림은 8 m 조각마다 고리처럼 돌려 쓰고, 비가 올 때만 한 프레임에 한두 조각씩 채운다. 마른 날에는 아무 일도 하지 않는다 */
(function () {
  'use strict';
  const G = window.G, Q = G.isQuest, P = G.player, W = G.weather;
  if (!W) return;
  const CELL = 0.5, CH = 16, NC = Q ? 6 : 8, N = CH * NC, CM = CH * CELL, SPAN = N * CELL, NE = 28;      // 조각 하나 = 16칸 = 8 m
  const top = new Float32Array(N * N).fill(-900), key = new Int32Array(NC * NC * 2).fill(1 << 30), eave = new Float32Array(NC * NC * NE * 4), eN = new Uint8Array(NC * NC), nb = [];
  let rm = null, rain = null, spl = null, on = 0, dripK = 0, epA = null, epT = 0, dirty = false, spT = -9, spI = 0;
  const NS = Q ? 60 : 190, ND = Q ? 36 : 120, NW = Q ? 24 : 72, PER = Q ? 6 : 9;      // 튀는 물 자리, 처마 물, 발과 바퀴가 튀긴 물(한 번에 PER개)
  const cam = new THREE.Vector3(), U = { rm: { value: null }, t: { value: 0 }, off: { value: new THREE.Vector3() }, dr: { value: new THREE.Vector3(-0.09, -1, -0.03) }, K: { value: new THREE.Vector4() }, vb: { value: new THREE.Vector4() }, vh: { value: new THREE.Vector4(0, 0, -999, 0) }, dry: { value: 0 } };
  const mod = (a, n) => ((a % n) + n) % n;

  const land = new Float32Array(CH * CH / 4), SUB = [0, 1, N, N + 1];
  /* 조각 하나를 채운다: 땅 높이에 상자의 윗면을 얹는다. 지붕 끝(1.6 m 넘게 낮아지는 자리)은 물이 듣는 처마로 적어 둔다 */
  const hash = (x, z) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function fill(cx, cz) {
    const mx = mod(cx, NC), mz = mod(cz, NC), s = mz * NC + mx, x0 = cx * CM, z0 = cz * CM, bx = mx * CH, bz = mz * CH, H = G.heightAt;
    for (let j = 0; j < CH; j += 2) for (let i = 0; i < CH; i += 2) {      // 땅은 1 m마다 재고 사이를 메운다
      const h = Math.max(0, H(x0 + i * CELL + CELL, z0 + j * CELL + CELL)), o = (bz + j) * N + bx + i; top[o] = top[o + 1] = top[o + N] = top[o + N + 1] = land[(j >> 1) * (CH >> 1) + (i >> 1)] = h;
    }
    const L = G.nearBoxes(x0, x0 + CM, z0, z0 + CM, nb, true); let roofs = false;
    for (let k = 0; k < L.length; k++) {
      const b = L[k]; if (b.y1 < -50 || b.door || b.sky || b.lamp) continue;
      const i0 = Math.max(0, Math.floor((b.x0 - x0) / CELL + 0.25)), i1 = Math.min(CH - 1, Math.ceil((b.x1 - x0) / CELL - 0.25) - 1), j0 = Math.max(0, Math.floor((b.z0 - z0) / CELL + 0.25)), j1 = Math.min(CH - 1, Math.ceil((b.z1 - z0) / CELL - 0.25) - 1);
      if (i1 >= i0 && j1 >= j0 && b.x1 - b.x0 > 1 && b.z1 - b.z0 > 1) roofs = true;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = (bz + j) * N + bx + i; if (b.y1 > top[o]) top[o] = b.y1; }
    }
    let n = 0;
    if (roofs) for (let j = 0; j < CH && n < NE; j++) for (let i = 0; i < CH && n < NE; i++) {
      const h = top[(bz + j) * N + bx + i], r = hash(cx * CH + i, cz * CH + j); if (r > 0.62) continue;
      for (let q = 0; q < 4; q++) {
        const di = q === 0 ? 1 : q === 1 ? -1 : 0, dj = q === 2 ? 1 : q === 3 ? -1 : 0, a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= CH || b >= CH) continue;
        const lo = top[(bz + b) * N + bx + a]; if (h - lo < 1.6) continue;
        const e = (s * NE + n++) * 4, u = (r * 7.3) % 1 - 0.5;
        eave[e] = x0 + (i + 0.5 + di * 0.56 + (dj ? u : 0)) * CELL; eave[e + 1] = h - 0.06; eave[e + 2] = z0 + (j + 0.5 + dj * 0.56 + (di ? u : 0)) * CELL; eave[e + 3] = lo; break;
      }
    }
    for (let j = 0; j < CH; j += 2) for (let i = 0; i < CH; i += 2) {      // 풀밭과 무른 땅은 4000을 더해 표시한다: 물결 고리는 포장·지붕·물·다진 땅에서만 퍼진다
      const o = (bz + j) * N + bx + i, h = land[(j >> 1) * (CH >> 1) + (i >> 1)]; if (h <= 0 || (G.floraMask && G.floraMask(x0 + i * CELL + CELL, z0 + j * CELL + CELL) > 0.6)) continue;
      for (const q of SUB) if (top[o + q] === h) top[o + q] += 4000;
    }
    eN[s] = n; key[s * 2] = cx; key[s * 2 + 1] = cz; dirty = true;
  }
  /* 웅덩이인가: 셰이더가 물을 그리는 무늬를 그대로 셈한다. 풀밭(4000을 더한 칸)에는 고이지 않는다 */
  const puddle = (G.inPuddle = (x, y, z) => {
    if (W.puddle < 0.15 || !G.puddleNoise || !has(Math.floor(x / CM), Math.floor(z / CM))) return false;
    const h = top[mod(Math.floor(z / CELL), N) * N + mod(Math.floor(x / CELL), N)];
    return h < 2000 && h > 0.05 && Math.abs(h - y) < 0.35 && G.puddleNoise(x, z) > 0.645 - 0.11 * W.puddle;
  });
  /* 물이 튄다: k 크기(0 걸음, 1 달리기, 2~4 바퀴) */
  G.puddleHop = function (x, y, z, k) {
    if (!epA) return;
    const o = NS + ND + spI * PER, A = epA.array, v = -(10000 + Math.min(4, k | 0) * 1000 + U.t.value); spI = (spI + 1) % Math.floor(NW / PER); spT = G.now;
    for (let i = 0; i < PER; i++) { const j = (o + i) * 4; A[j] = x; A[j + 1] = y; A[j + 2] = z; A[j + 3] = v; }
    epA.updateRange.offset = NS * 4; epA.updateRange.count = (ND + NW) * 4; epA.needsUpdate = true;
  };
  let bi = 0, vT = 0, hopT = 0;
  function feet(dt) {                                           // 가까운 봇은 한 프레임에 하나씩 돌아가며 보고, 내 차는 뒷바퀴 자리에서 튄다
    const B = G.bots, b = B && B.length ? B[(bi = (bi + 1) % B.length)] : null;
    if (b && b.alive !== false && !b.hide && !b.vehicle && Math.abs(b.x - cam.x) < 22 && Math.abs(b.z - cam.z) < 22) { const m = Math.abs(b.x - (b.wx0 === undefined ? b.x : b.wx0)) + Math.abs(b.z - (b.wz0 === undefined ? b.z : b.wz0)); b.wx0 = b.x; b.wz0 = b.z; if (m > 0.35 && m < 12 && puddle(b.x, b.y, b.z)) G.puddleHop(b.x, b.y, b.z, 1); }
    const V = P.vehicle;
    if (V && V.K && (vT -= dt) <= 0 && Math.abs(V.speed || 0) > 3) { const sn = Math.sin(V.yaw), cs = Math.cos(V.yaw), k = V.K, d = (bi & 1 ? 1 : -1) * k.wx, x = V.x + sn * k.wr + cs * d, z = V.z + cs * k.wr - sn * d; vT = 0.07; if (puddle(x, V.y, z)) G.puddleHop(x, V.y, z, Math.abs(V.speed) > 10 ? 4 : 2); }
  }
  const has = (cx, cz) => { const s = (mod(cz, NC) * NC + mod(cx, NC)) * 2; return key[s] === cx && key[s + 1] === cz; };
  const RAD = (NC >> 1) - 1;
  function roll(n) {                                            // 가까운 조각부터 n개까지
    const cx = Math.floor(cam.x / CM), cz = Math.floor(cam.z / CM);
    for (let r = 0; r <= RAD; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r || has(cx + i, cz + j)) continue;
      fill(cx + i, cz + j); if (--n <= 0) return;
    }
  }
  function eaves() {                                            // 가까운 처마에 물방울을 나눠 준다
    const cx = Math.floor(cam.x / CM), cz = Math.floor(cam.z / CM), A = epA.array; let n = 0, all = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (has(cx + i, cz + j)) all += eN[mod(cz + j, NC) * NC + mod(cx + i, NC)];
    const step = Math.max(1, all / ND); let c = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      if (!has(cx + i, cz + j)) continue;
      const s = mod(cz + j, NC) * NC + mod(cx + i, NC);
      for (let k = 0; k < eN[s] && n < ND; k++) { if (c++ < n * step) continue; const e = (s * NE + k) * 4, o = (NS + n++) * 4; A[o] = eave[e]; A[o + 1] = eave[e + 1]; A[o + 2] = eave[e + 2]; A[o + 3] = eave[e + 3]; }
    }
    for (let k = n; k < ND; k++) A[(NS + k) * 4 + 3] = -500;
    epA.updateRange.offset = NS * 4; epA.updateRange.count = (ND + NW) * 4; epA.needsUpdate = true;
  }

  const TOP = 'uniform highp sampler2D rm; float soft = 0.0; float topAt(vec2 p) { float v = texelFetch(rm, ivec2(mod(floor(p * ' + (1 / CELL).toFixed(1) + '), ' + N.toFixed(1) + ')), 0).r; soft = step(2000.0, v); return v - 4000.0 * soft; }\n' +
    'uniform vec4 vb, vh; bool cabin(vec3 p) { vec2 d = p.xz - vb.xy; return p.y < vh.z && p.y > vh.z - 3.0 && abs(d.x * vb.w - d.y * vb.z) < vh.x && abs(d.x * vb.z + d.y * vb.w) < vh.y; }\n';
  function quads(n) {
    const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), r = G.mulberry(977);
    for (let i = 0; i < a.length; i++) a[i] = r();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute('sd', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    return g;
  }
  const uni = () => Object.assign({ fxD: G.fxU.fxD, fogNear: G.fxU.fogNear, fogFar: G.fxU.fogFar, fxA: G.fxU.fxA, fxB: G.fxU.fxB, fxC: G.fxU.fxC, pl: G.fxU.pl }, U);
  const NR = Q ? 560 : 2600, FAR = Q ? 0.1 : 0.12;
  function make() {
    rm = new THREE.DataTexture(top, N, N, THREE.RedFormat, THREE.FloatType); rm.minFilter = rm.magFilter = THREE.NearestFilter; rm.unpackAlignment = 1; rm.needsUpdate = true; U.rm.value = rm; if (G.wetRM) G.wetRM.value = rm;
    /* 빗줄기: 가까이는 한 줄씩, 멀리(12~24 m)는 여러 줄이 그려진 넓은 장. K = (비의 세기, 줄기 길이, 튀는 양, 처마 물) */
    rain = new THREE.Mesh(quads(NR), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uni(),
      vertexShader: ['attribute vec4 sd; uniform vec4 K; uniform vec3 off, dr, pl; uniform float dry; varying float vA; varying vec3 vC; varying vec3 vU;', TOP,
        'void main() { float far1 = step(sd.w, ' + FAR.toFixed(2) + '), h = fract(sd.w * 57.0); vec3 b = mix(vec3(' + (Q ? '14.0, 9.0, 14.0' : '18.0, 11.0, 18.0') + '), vec3(' + (Q ? '30.0, 16.0, 30.0' : '46.0, 22.0, 46.0') + '), far1);',
        ' vec3 p = sd.xyz * b + off * (0.86 + 0.28 * h); p = mod(p - cameraPosition + b * 0.5, b) - b * 0.5 + cameraPosition; vec3 v = cameraPosition - p; float ds = length(v.xz);',
        ' vec3 S = normalize(cross(dr, v)); float L = mix((0.3 + 0.3 * h) * K.y, 4.2 + 2.0 * h, far1), wd = mix(0.0062 * (1.0 + ds * 0.11), 1.5 + h, far1); vec3 w = p + S * position.x * wd - dr * position.y * L;',
        ' float ty = topAt(p.xz), hid = step(ty + 0.05, p.y - L * 0.35 * (1.0 - far1)); if (fract(sd.w * 991.0) > K.x || cabin(p)) hid = 0.0;',
        ' vA = hid * mix(0.46 * smoothstep(b.x * 0.5, b.x * 0.34, ds) * smoothstep(0.45, 1.3, ds), 0.2 * smoothstep(b.x * 0.5, b.x * 0.42, ds) * smoothstep(9.0, 13.0, ds), far1) * smoothstep(dry, dry + 2.0, ds);',
        ' vC = vec3(0.86, 0.92, 0.98) * pl; vU = vec3(position.xy + 0.5, far1 * (1.0 + floor(h * 7.0))); gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(w, 1.0); }'].join('\n'),
      fragmentShader: ['varying float vA; varying vec3 vC; varying vec3 vU;',
        'void main() { float a = 1.0; if (vU.z > 0.5) { float c = vU.x * 11.0, i = floor(c), r = fract(sin(i * 12.99 + floor(vU.z + 0.5) * 7.7) * 43758.5), o = fract(r * 91.7) * 0.7 - 0.35, y = fract(vU.y * (1.0 + r) + r * 7.0); a = smoothstep(0.5, 0.1, abs(fract(c) - 0.5 - o) * 3.4) * (0.25 + 1.1 * r * r) * smoothstep(0.0, 0.3, y) * smoothstep(1.0, 0.6, y) * smoothstep(0.0, 0.18, vU.y) * smoothstep(1.0, 0.82, vU.y) * smoothstep(0.0, 0.1, vU.x) * smoothstep(1.0, 0.9, vU.x); }',
        ' else a = smoothstep(0.0, 0.5, vU.y) * smoothstep(1.0, 0.7, vU.y); gl_FragColor = vec4(vC, vA * a); }'].join('\n') }));
    /* 튀는 물: 퍼지는 고리와 톡 튀어 오르는 물방울, 처마에서 떨어지는 방울(ep: 처마 자리와 떨어질 바닥 높이) */
    const g = quads(NS + ND + NW); epA = new THREE.InstancedBufferAttribute(new Float32Array((NS + ND + NW) * 4).fill(-1000), 4); epA.setUsage(THREE.DynamicDrawUsage); for (let i = NS + ND; i < NS + ND + NW; i++) epA.array[i * 4 + 3] = -500; g.setAttribute('ep', epA);
    spl = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uni(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: ['attribute vec4 sd, ep; uniform vec4 K; uniform vec3 pl; uniform float t, dry; varying vec3 vU; varying vec4 vC;', TOP,
        'void main() { vec2 q = position.xy * 2.0; vec3 w = vec3(0.0); float a = 0.0, ty = 0.0, B = ' + (Q ? '12.0' : '20.0') + ';',
        ' vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);',
        ' if (ep.w < -9000.0) { float q0 = -ep.w - 10000.0, sc = floor(q0 / 1000.0), T = 0.32 + 0.1 * sc, tm = t - (q0 - sc * 1000.0), f = tm / T; sc = 0.6 + 0.45 * sc;',      // 웅덩이를 디딘 자리: 옆으로 튀는 물방울과 퍼지는 고리
        '  if (f >= 0.0 && f < 1.0) { if (sd.w > 0.78) { float s = (0.12 + 0.55 * sqrt(f)) * sc; w = vec3(ep.x + q.x * s, ep.y + 0.015, ep.z + q.y * s); a = 0.34 * (1.0 - f) * (1.0 - f); ty = 0.4; }',
        '   else { ty = 1.0 + 0.9 * f; float an = sd.x * 6.2832, sp = (0.5 + 1.3 * sd.y) * sc, s = (0.05 + 0.09 * sd.z) * sc; w = ep.xyz + vec3(cos(an) * sp * tm, max(0.01, (0.9 + 1.5 * sd.z) * (0.55 + 0.45 * sc) * tm - 4.9 * tm * tm), sin(an) * sp * tm) + R * q.x * s; w.y += (q.y * 0.5 + 0.5) * s * 1.3; a = 0.75 * (1.0 - f * f); } } }',
        ' else if (ep.w < -900.0) { float L = 0.3 + 0.22 * sd.z, u = t / L + sd.x * 7.0, n = floor(u), f = u - n;',
        '  vec2 h = fract(sin(vec2(n * 12.9898 + sd.x * 311.7, n * 78.233 + sd.y * 127.1)) * 43758.5453), p = mod(h * B - cameraPosition.xz + B * 0.5, B) - B * 0.5 + cameraPosition.xz; float y = topAt(p), sf = soft; w = vec3(p.x, y, p.y); float ds = distance(w, cameraPosition);',
        '  float on = step(sd.w, K.z) * smoothstep(B * 0.5, B * 0.3, length(p - cameraPosition.xz)) * step(dry, ds) * step(-800.0, y); if (cabin(w + vec3(0.0, 0.3, 0.0))) on = 0.0;',
        '  if (sd.z > 0.4 && sf < 0.5) { vec3 nr = vec3(topAt(p - vec2(1.0, 0.0)) - topAt(p + vec2(1.0, 0.0)), 2.0, topAt(p - vec2(0.0, 1.0)) - topAt(p + vec2(0.0, 1.0))); nr = nr.y < 1.2 * length(nr.xz) ? vec3(0.0, 1.0, 0.0) : normalize(nr);',
        '   vec3 T = normalize(vec3(nr.y, -nr.x, 0.0)), Z = cross(T, nr); float s = 0.025 + (0.07 + 0.05 * sd.z) * sqrt(f); w += nr * 0.03 + (T * q.x + Z * q.y) * s; a = on * 0.62 * (1.0 - f) * (1.0 - f); }',
        '  else { ty = 1.0 + 0.9 * f; float s = 0.055 + 0.035 * sd.y; w.y += 0.01; w += R * q.x * s; w.y += (q.y * 0.5 + 0.5) * s * 1.5; a = on * (0.8 - 0.35 * sf) * (1.0 - f * f); } }',
        ' else if (ep.w > -400.0) { float T = 0.9 + 2.6 * sd.y, f = fract(t / T + sd.x * 9.0), tm = f * T, H = ep.y - ep.w, y = ep.y - 4.9 * tm * tm; w = ep.xyz; float ds = distance(w.xz, cameraPosition.xz), on = step(sd.w, K.w) * smoothstep(19.0, 13.0, ds), hit = tm - sqrt(H / 4.9);',
        '  if (hit < 0.0) { ty = 2.0; float l = 0.03 + 0.045 * 9.8 * tm; w.y = max(y, ep.w + l); w += R * q.x * 0.0085 * (1.0 + ds * 0.12); w.y += q.y * l * 0.5; a = on * 0.9; }',
        '  else if (hit < 0.32) { f = hit / 0.32; float s = 0.03 + 0.13 * sqrt(f); w = vec3(ep.x + q.x * s, ep.w + 0.03, ep.z + q.y * s); a = on * 0.8 * (1.0 - f); } }',
        ' vU = vec3(q, ty); vC = vec4(vec3(0.9, 0.95, 1.0) * pl, a); gl_Position = a < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(w, 1.0); }'].join('\n'),
      fragmentShader: ['varying vec3 vU; varying vec4 vC;',
        'void main() { float r = length(vU.xy), a; if (vU.z > 0.3 && vU.z < 0.5) a = smoothstep(0.84, 0.92, r) * smoothstep(1.0, 0.95, r); else if (vU.z < 0.5) a = smoothstep(0.55, 0.8, r) * smoothstep(1.0, 0.86, r) + 0.16 * smoothstep(0.8, 0.0, r); else if (vU.z < 1.95) { float f = vU.z / 0.9 - 1.1111, h = f * (1.0 - f) * 3.0, x = abs(vU.x), y = vU.y * 0.5 + 0.5; vec2 d0 = vec2(x, y - 0.1 - h), d1 = vec2(x - 0.2 - 0.6 * f, y - 0.08 - h * 0.62); a = exp(-dot(d0, d0) * 90.0) + 0.8 * exp(-dot(d1, d1) * 130.0) + 0.5 * exp(-dot(vec2(x * 1.6, y), vec2(x * 1.6, y)) * 40.0) * (1.0 - f); }',
        ' else a = smoothstep(1.0, 0.2, abs(vU.x)) * smoothstep(1.0, 0.55, abs(vU.y)); gl_FragColor = vec4(vC.rgb, vC.a * a); }'].join('\n') }));
    for (const m of [rain, spl]) { m.frustumCulled = false; m.renderOrder = 3; m.visible = false; m.matrixAutoUpdate = false; G.scene.add(m); }
    G.wetDraw = { rain: rain, spl: spl, top: top, fill: fill, roll: roll };      // 시험용
  }

  /* ---- 조준경 유리의 물방울 (PC) ---- 비를 맞으며 조준경을 들여다보면 방울이 맺혔다 흘러내린다. 가운데는 비워 둔다 */
  let cv = null, g2 = null, dT = 0; const DR = [];
  function lens(dt) {
    if (Q || G.inVR) return;
    const k = G.scoped > 0.5 && !G.rainRoof ? W.rain : 0, live = G.scoped > 0.02 && (k > 0.1 || DR.length);
    if (!live) { if (DR.length && G.scoped <= 0.02) DR.length = 0; if (cv && cv.style.display !== 'none') cv.style.display = 'none'; return; }
    if (!cv) { const el = document.getElementById('scope'); if (!el) return; cv = document.createElement('canvas'); cv.width = cv.height = 560; cv.style.cssText = 'position:absolute;left:50%;top:50%;width:88vmin;height:88vmin;transform:translate(-50%,-50%);pointer-events:none'; el.insertBefore(cv, el.firstChild); g2 = cv.getContext('2d'); }
    if (cv.style.display === 'none') cv.style.display = '';
    if ((dT += dt) < 0.05) return;
    const e = dT; dT = 0;
    if (Math.random() < e * k * 9 && DR.length < 26) { const a = Math.random() * 6.283, r = 95 + Math.sqrt(Math.random()) * 170; DR.push({ x: 280 + Math.cos(a) * r, y: 280 + Math.sin(a) * r, r: 2.5 + Math.random() * Math.random() * 11, t: 0, v: 0, life: 3 + Math.random() * 5 }); }
    g2.clearRect(0, 0, 560, 560);
    for (let i = DR.length - 1; i >= 0; i--) {
      const q = DR[i]; q.t += e; if (q.r > 7.5 && q.t > 0.8) { q.v = Math.min(90, q.v + e * 60 * Math.random()); q.y += q.v * e; q.x += (Math.random() - 0.5) * q.v * 0.03; }
      if (q.t > q.life || Math.hypot(q.x - 280, q.y - 280) > 276) { DR.splice(i, 1); continue; }
      const a = Math.min(1, q.t * 8) * Math.min(1, (q.life - q.t) * 1.5), r = q.r, h = r * (1 + Math.min(0.5, q.v * 0.01));
      const gr = g2.createLinearGradient(0, q.y - h, 0, q.y + h); gr.addColorStop(0, 'rgba(18,24,28,' + 0.5 * a + ')'); gr.addColorStop(0.5, 'rgba(120,135,142,' + 0.16 * a + ')'); gr.addColorStop(1, 'rgba(226,236,240,' + 0.5 * a + ')');      // 물방울 속 풍경은 뒤집혀 보인다: 위가 어둡고 아래가 밝다
      g2.fillStyle = gr; g2.beginPath(); g2.ellipse(q.x, q.y, r, h, 0, 0, 6.284); g2.fill(); g2.fillStyle = 'rgba(255,255,255,' + 0.75 * a + ')'; g2.beginPath(); g2.arc(q.x - r * 0.3, q.y - h * 0.4, Math.max(0.7, r * 0.16), 0, 6.284); g2.fill();
    }
  }

  G.on('init', function () {
    make();
    /* ambient.js의 옛 비·번개·물결 고리는 쉬게 한다(등대 불빛은 그대로): 비가 없는 하늘인 척하고 부른다 */
    const u0 = G.updateRain;
    if (u0) G.updateRain = function (dt) {
      const id = G.skyIdx, S = G.SKIES[id]; if (!S) return u0(dt);
      const r = S.rain, d = S.drizzle; S.rain = S.drizzle = 0; if (W.live && W.dim < 0.3 && W.fog < 0.3) G.skyIdx = 0;      // 환한 낮에는 등대가 쉰다(번호가 0이면 끈다)
      try { u0(dt); } finally { S.rain = r; S.drizzle = d; G.skyIdx = id; }
    };
  });
  /* 등대 불빛은 처음 켜질 때 만들어진다: 판 중간에 셰이더를 만드느라 멈칫하지 않게 미리 한 번 켰다 끈다 */
  G.on('init', function () { const id = G.skyIdx; if (!G.updateRain) return; try { G.skyIdx = 2; G.updateRain(0); G.skyIdx = 0; G.updateRain(0); } catch (e) { /* 등대가 없으면 넘어간다 */ } G.skyIdx = id; });
  let rT = 0;
  G.on('tick', (G.wetTick = function (dt, now, s) {
    if (!rain) return;
    const out = s === 'play' || s === 'over' || s === 'lobby', K = out ? W.rain : 0, lv = Q && G.q ? G.q.level : 0;
    on += (K - on) * Math.min(1, dt * 2); if (on < 0.02 && !K) on = 0;
    dripK = out && W.wet > 0.12 ? Math.min(1, 0.12 + W.wet * 0.35 + on * 0.6) : 0;
    rain.visible = on > 0.01; spl.visible = on > 0.01 || dripK > 0 || G.now - spT < 1;
    if (out && W.puddle > 0.15) feet(dt);
    if (!spl.visible) { if (DR.length || cv) lens(dt); if (Q || !out || W.puddle < 0.02) return; }      // 웅덩이가 남은 동안에는 높이 그림을 계속 채운다(건물이 비친다)
    G.camera.getWorldPosition(cam);
    const gy = Math.max(0, G.heightAt(cam.x, cam.z)), high = cam.y - gy > 45, V = P.vehicle, wx = Math.cos(W.windA), wz = Math.sin(W.windA), sl = 0.05 + 0.2 * W.wind + 0.14 * W.gust;
    U.t.value = (U.t.value + dt) % 600;
    const d = U.dr.value; d.set(wx * sl, -1, wz * sl).normalize(); U.off.value.addScaledVector(d, dt * (7.2 + 3.4 * W.rain)); if (U.off.value.y < -9000) U.off.value.set(0, 0, 0);
    U.K.value.set(on * (lv > 1 ? 0.6 : 1) * 1.02, 0.8 + 0.6 * W.rain, high ? 0 : Math.min(1, on * 1.3), high ? 0 : dripK);
    U.dry.value = P.ride ? 15 : 0;                              // 비행선 갑판 위에는 돛이 비를 가린다
    const B = V && V.K;                                          // 지붕이 있는 차 안(오토바이와 버기는 비를 맞는다)
    if (B && B.can) { const y = V.yaw || 0; U.vb.value.set(V.x, V.z, Math.sin(y), Math.cos(y)); U.vh.value.set(B.wide || 1, B.half || 2, V.y + 2.05, 0); } else U.vh.value.z = -999;
    if (!high) { dirty = false; roll(has(Math.floor(cam.x / CM), Math.floor(cam.z / CM)) ? 1 : 4); if (dirty) rm.needsUpdate = true; if ((epT -= dt) <= 0 && dripK > 0) { epT = 1; eaves(); } }
    if ((rT -= dt) <= 0) { rT = 0.3; const x = Math.floor(cam.x / CELL), z = Math.floor(cam.z / CELL); G.rainRoof = has(Math.floor(cam.x / CM), Math.floor(cam.z / CM)) && top[mod(z, N) * N + mod(x, N)] % 4000 > cam.y; }
    lens(dt);
  }));
  /* 내 발소리: 웅덩이를 디디면 물소리가 나고 물이 튄다 */
  G.on('init', function () {
    const A = G.audio; if (!A || !A.stepSnd) return;
    const s0 = A.stepSnd; A.stepSnd = function (s, run, d, pan, v) { const mine = !(d > 0) && !P.vehicle && P.alive; if (mine && s !== 'water' && puddle(P.hx, P.y, P.hz)) { s = 'water'; G.puddleHop(P.hx, P.y, P.hz, run ? 1 : 0); } return s0.call(this, s, run, d, pan, v); };
  });
  G.on('match', () => { on = 0; DR.length = 0; });
})();
