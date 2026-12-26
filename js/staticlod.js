/* 잿빛 고리 · staticlod — 건물 묶음을 면이 큰 순서로 늘어놓고, 멀수록 작은 면은 빼고 그린다. 그리기 횟수는 그대로이고 그릴 구간만 짧아진다.
   큰 묶음은 30~60 m 칸으로 다시 나눠 두고, 섬의 모든 건물을 꼭짓점 묶음 하나로 이어 보이는 칸만 골라 한 번에 그린다(fastdraw.js의 G.multi).
   네모를 이루는 두 세모는 꼭짓점을 같이 쓰게 묶어 꼭짓점 계산과 메모리를 3분의 1쯤 줄인다. lamp.js 다음에 읽는다 */
(function () {
  'use strict';
  const G = window.G, fin = G.finishStatic, NL = 34, BIN = 120;
  /* 면의 크기(m): 넓이의 제곱근. 가늘고 긴 면은 폭의 다섯 배를 넘지 못한다. 단계는 크기가 26 % 커질 때마다 하나 */
  const level = (s) => (s <= 0.01 ? 0 : Math.min(NL - 1, (3 * Math.log2(s * 100)) | 0));
  G.faceLv = level;

  function pack(m) {
    const g = m.geometry, A = g.attributes, P = A.position.array, N = A.normal, C = A.color, T = A.tl.array, n = A.position.count, nt = (n / 3) | 0;
    if (!g.boundingBox) g.computeBoundingBox();
    if (g.index || !N.data || !C.data || !nt) return null;
    const pi = new Int32Array(P.buffer, P.byteOffset, n * 3), ni = new Int32Array(N.data.array.buffer), ci = new Int32Array(C.data.array.buffer), ti = new Int32Array(T.buffer, T.byteOffset, n);
    const same = (a, b) => pi[a * 3] === pi[b * 3] && pi[a * 3 + 1] === pi[b * 3 + 1] && pi[a * 3 + 2] === pi[b * 3 + 2] && ni[a] === ni[b] && ci[a * 2] === ci[b * 2] && ci[a * 2 + 1] === ci[b * 2 + 1] && ti[a] === ti[b];
    const sz = (v) => {                                      // 세모 하나의 크기: [넓이, 가장 긴 변의 제곱]
      const a = v * 3, x1 = P[a + 3] - P[a], y1 = P[a + 4] - P[a + 1], z1 = P[a + 5] - P[a + 2], x2 = P[a + 6] - P[a], y2 = P[a + 7] - P[a + 1], z2 = P[a + 8] - P[a + 2];
      const cx = y1 * z2 - z1 * y2, cy = z1 * x2 - x1 * z2, cz = x1 * y2 - y1 * x2, x3 = x2 - x1, y3 = y2 - y1, z3 = z2 - z1;
      ar = Math.sqrt(cx * cx + cy * cy + cz * cz) / 2; ed = Math.max(x1 * x1 + y1 * y1 + z1 * z1, x2 * x2 + y2 * y2 + z2 * z2, x3 * x3 + y3 * y3 + z3 * z3);
    };
    let ar = 0, ed = 0;
    /* 1. 짝짓기: 다음 세모와 꼭짓점 둘을 똑같이 쓰면 네모 하나로 본다 */
    const SUB = nt > 6000 ? 4 : nt > 1500 ? 2 : 1, NK = SUB * SUB * NL, two = new Uint8Array(nt), lv = new Uint16Array(nt), cnt = new Uint32Array(NK + 1), bb = g.boundingBox, wx = Math.max(1, bb.max.x - bb.min.x), wz = Math.max(1, bb.max.z - bb.min.z);
    const ks = (v) => Math.min(SUB - 1, Math.max(0, ((P[v] + P[v + 6] - 2 * bb.min.x) / wx / 2 * SUB) | 0)) + SUB * Math.min(SUB - 1, Math.max(0, ((P[v + 2] + P[v + 8] - 2 * bb.min.z) / wz / 2 * SUB) | 0));      // 어느 칸인가(네모의 마주 보는 두 꼭짓점 가운데)
    let nv = 0;
    for (let t = 0; t < nt; t++) {
      const v = t * 3; let hit = 0;
      if (t + 1 < nt) {
        if (same(v + 3, v) && same(v + 4, v + 2)) { hit = 2; two[t] = 2; }                    // 네모는 거의 다 이 차례다(0·1·2, 0·2·3)
        else for (let j = 3; j < 6; j++) for (let k = 0; k < 3; k++) if (same(v + j, v + k)) { hit++; break; }
      }
      sz(v); let a = ar, e = ed;
      if (hit === 2) { sz(v + 3); a += ar; e = Math.max(e, ed); if (!two[t]) two[t] = 1; }
      e = Math.sqrt(e);
      const l = level(Math.min(Math.sqrt(a), e > 0 ? 5 * a / e * (hit === 2 ? 1 : 2) : 0)) + NL * ks(v * 3);
      lv[t] = l; cnt[l] += hit === 2 ? 6 : 3; nv += hit === 2 ? 4 : 3;
      if (hit === 2) t++;
    }
    /* 2. 큰 면부터 차례로 옮겨 담는다. cut[단계] = 그 단계보다 크거나 같은 면까지의 목록 길이 */
    const at = new Uint32Array(NK), va = new Uint32Array(NK), vc = new Uint32Array(NK), cells = [];
    for (let t = 0; t < nt; t++) { vc[lv[t]] += two[t] ? 4 : 3; if (two[t]) t++; }
    let s = 0, w = 0;
    for (let k = 0; k < SUB * SUB; k++) {
      const s0 = s, w0 = w, cut = new Uint32Array(NL + 1);
      for (let l = NL - 1; l >= 0; l--) { const q = k * NL + l; at[q] = s; va[q] = w; s += cnt[q]; w += vc[q]; cut[l] = s - s0; }
      if (s > s0) cells.push({ s: s0, n: s - s0, v0: w0, v1: w, cut: cut });
    }
    const p2 = new Float32Array(nv * 3), n2 = new Int32Array(nv), c2 = new Int32Array(nv * 2), t2 = new Float32Array(nv), I = nv > 65535 ? new Uint32Array(s) : new Uint16Array(s);
    const put = (to, v) => { p2[to * 3] = P[v * 3]; p2[to * 3 + 1] = P[v * 3 + 1]; p2[to * 3 + 2] = P[v * 3 + 2]; n2[to] = ni[v]; c2[to * 2] = ci[v * 2]; c2[to * 2 + 1] = ci[v * 2 + 1]; t2[to] = T[v]; };
    for (let t = 0; t < nt; t++) {
      const v = t * 3, l = lv[t], b = va[l]; let i = at[l];
      put(b, v); put(b + 1, v + 1); put(b + 2, v + 2); I[i++] = b; I[i++] = b + 1; I[i++] = b + 2;
      if (two[t] === 2) { put(b + 3, v + 5); I[i++] = b; I[i++] = b + 2; I[i++] = b + 3; va[l] += 4; t++; }
      else if (two[t]) {
        for (let j = 3; j < 6; j++) { let k = 0; while (k < 3 && !same(v + j, v + k)) k++; if (k === 3) put(b + 3, v + j); I[i++] = b + k; }
        va[l] += 4; t++;
      } else va[l] += 3;
      at[l] = i;
    }
    for (const c of cells) {                                   // 칸마다의 둘레 네모
      let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (let i = c.v0 * 3; i < c.v1 * 3; i += 3) { const x = p2[i], y = p2[i + 1], z = p2[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      c.b = [x0, y0, z0, x1, y1, z1];
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.BufferAttribute(p2, 3)); o.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(n2.buffer), 4), 3, 0, true));
    o.setAttribute('color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Uint16Array(c2.buffer), 4), 3, 0, true)); o.setAttribute('tl', new THREE.BufferAttribute(t2, 1)); o.setIndex(new THREE.BufferAttribute(I, 1));
    o.boundingBox = g.boundingBox; o.boundingSphere = g.boundingSphere || o.boundingBox.getBoundingSphere(new THREE.Sphere()); g.dispose(); m.geometry = o;
    /* 어느 덩어리(build.js가 나눈 큰 칸)인가: 면 몇 개를 뽑아 가장 많이 든 칸으로 친다 */
    const vote = new Map(); let blk = 0, top = 0;
    for (let i = 0; i < 31; i++) { const v = ((i * nt / 31) | 0) * 9, k = Math.floor((P[v] + 6000) / BIN) * 1000 + Math.floor((P[v + 2] + 6000) / BIN), c = (vote.get(k) || 0) + 1; vote.set(k, c); if (c > top) { top = c; blk = k; } }
    return { blk: blk, g: o, m: m, p: p2, n: n2, c: c2, t: t2, I: I, cells: cells };
  }
  /* 묶음을 모두 이어 하나로 만든다. 원래 묶음은 둘레 네모와 '제 몫의 목록'만 남기고 그리지 않는다(물건 놓을 자리를 찾는 lootlod.js가 읽는다) */
  function join(L) {
    let nv = 0, ni = 0, v = 0, s = 0; for (const q of L) { nv += q.t.length; ni += q.I.length; }
    const p = new Float32Array(nv * 3), n = new Int32Array(nv), c = new Int32Array(nv * 2), c4 = new Uint16Array(c.buffer), I = new Uint32Array(ni), geo = new THREE.BufferGeometry(), C = [], blks = new Map();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(n.buffer), 4), 3, 0, true));
    /* 무늬 번호와 방의 빛 등급(tl)은 색의 빈 넷째 칸에 128분의 1로 줄여 담는다: 꼭짓점마다 4바이트(섬 전체 9 MB쯤)를 아낀다 */
    const cb = new THREE.InterleavedBuffer(c4, 4); geo.setAttribute('color', new THREE.InterleavedBufferAttribute(cb, 3, 0, true)); geo.setAttribute('tlq', new THREE.InterleavedBufferAttribute(cb, 1, 3, true)); geo.setIndex(new THREE.BufferAttribute(I, 1));
    for (const q of L) {
      p.set(q.p, v * 3); n.set(q.n, v); c.set(q.c, v * 2); for (let i = 0; i < q.t.length; i++) c4[(v + i) * 4 + 3] = q.t[i] * 511.9921875 + 0.5;
      for (let i = 0; i < q.I.length; i++) I[s + i] = q.I[i] + v;
      const g = new THREE.BufferGeometry(), old = q.m.geometry; g.boundingBox = old.boundingBox; g.boundingSphere = old.boundingSphere;
      for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
      g.setIndex(new THREE.BufferAttribute(I.subarray(s, s + q.I.length), 1)); q.m.geometry = g; q.m.layers.mask = 0; old.dispose();
      const R = G.staticReach(q.m), f = FINE[R > 1e6 ? 0 : R > 100 ? 1 : 2];
      let bn = blks.get(q.blk); if (bn === undefined) blks.set(q.blk, (bn = blks.size));
      for (const e of q.cells) C.push({ blk: bn, s: s + e.s, n: e.n, cut: e.cut, b: e.b, reach: R, fine: f, cast: q.m.castShadow });
      v += q.t.length; s += q.I.length; q.p = q.n = q.c = q.t = q.I = null;
    }
    const mat = G.staticMat, prev = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); sh.vertexShader = sh.vertexShader.replace('attribute float tl;', 'attribute float tlq;\n#define tl (tlq * 128.0)'); };
    mat.customProgramCacheKey = () => key + '|tlq'; mat.needsUpdate = true;
    const m = new THREE.Mesh(geo, mat), M = G.multi(m, C.length); m.receiveShadow = m.castShadow = true; m.matrixAutoUpdate = false; m.name = 'static'; G.flat(m);
    C.forEach((e, i) => { M.set(i, e.s, 0, e.b); M.cast[i] = e.cast ? 1 : 0; M.blk[i] = e.blk; }); M.gap = 240;
    G.scene.add(m); G.staticAll = m;
    /* 칸까지의 거리로 그릴 면을 정한다: 화면에서 한두 점보다 작은 면은 빼고, 안개 너머는 통째로 뺀다. 눈이 조금이라도 옮겨 갔을 때만 다시 셈한다 */
    const base = G.cullStatic, eye = new THREE.Vector3(), was = new THREE.Vector3(1e9, 0, 0); let wz = 0, wf = 0;
    G.cullStatic = function (cam, zoom, far) {
      base(cam, zoom, far);
      cam.getWorldPosition(eye); if (Math.abs(zoom - wz) < 1e-3 && Math.abs(far - wf) < 0.5 && eye.distanceToSquared(was) < 0.04) return;
      was.copy(eye); wz = zoom; wf = far; const x = eye.x, y = eye.y, z = eye.z;
      for (let i = 0; i < C.length; i++) {
        const e = C[i], b = e.b, dx = b[0] > x ? b[0] - x : x > b[3] ? x - b[3] : 0, dy = b[1] > y ? b[1] - y : y > b[4] ? y - b[4] : 0, dz = b[2] > z ? b[2] - z : z > b[5] ? z - b[5] : 0, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        M.ct[i] = d >= far || d >= e.reach * zoom ? 0 : e.cut[d > 6 ? level(d / zoom * e.fine) : 0];
      }
    };
  }
  /* 면을 빼기 시작하는 크기(build.js와 같은 값): 겉모습, 잔부품, 집 안 살림 */
  const FINE = G.isQuest ? [0.0033, 0.0048, 0.009] : [0.0022, 0.0032, 0.006];
  G.finishStatic = function () {
    fin.apply(this, arguments);
    const t0 = performance.now(), L = []; let a = 0, b = 0, k = 0;
    for (const m of G.staticGroup.children) { a += m.geometry.attributes.position.count; const q = pack(m); if (q) { L.push(q); b += q.t.length; k += q.cells.length; } }
    /* 하나로 잇는 일은 다 지어진 뒤에 한다(batch.js): 그 사이에 ship.js가 비행선 갑판을 떼어 간 묶음은 다시 늘어놓는다 */
    G.joinStatic = () => { G.joinStatic = null; const J = []; for (const m of G.staticGroup.children) { const q = L.find((e) => e.m === m), r = q && q.g === m.geometry ? q : m.geometry.attributes.position.count ? pack(m) : null; if (r) J.push(r); } if (J.length) join(J); L.length = 0; };
    G.lodStat = { ms: Math.round(performance.now() - t0), from: a, to: b, cells: k };
  };
})();

/* 멀리 있는 것 빼고 그리기: 섬 전체에 흩어진 것을 인스턴스 하나로 그리면 안 보이는 것까지 늘 다 그린다. 가까운 것만 앞으로 모은다 */
(function () {
  'use strict';
  const G = window.G, L = [], eye = new THREE.Vector3(), fw = new THREE.Vector3();
  let wait = 0;
  /* 가만히 있는 묶음 m에서 R m 안의 것만 그린다. 자리를 다 정한 뒤에 한 번 부른다 */
  G.nearOnly = function (m, R) {
    const A = [[m.instanceMatrix, 16]]; if (m.instanceColor) A.push([m.instanceColor, 3]);
    for (const k in m.geometry.attributes) { const a = m.geometry.attributes[k]; if (a.isInstancedBufferAttribute) A.push([a, a.itemSize]); }
    L.push({ m: m, R: R * R, n: m.count, A: A.map((q) => ({ a: q[0], s: q[1], o: q[0].array.slice() })), key: -1 }); wait = 0;
    return m;
  };
  function sort(q) {
    const M = q.A[0].o, on = []; let key = 1;
    for (let i = 0; i < q.n; i++) { const dx = M[i * 16 + 12] - eye.x, dz = M[i * 16 + 14] - eye.z; if (dx * dx + dz * dz < q.R) { on.push(i); key = (key * 31 + i + 1) | 0; } }
    if (key === q.key) return;
    q.key = key; q.m.count = on.length;
    for (const e of q.A) { on.forEach((i, k) => { for (let j = 0; j < e.s; j++) e.a.array[k * e.s + j] = e.o[i * e.s + j]; }); e.a.needsUpdate = true; }
  }
  G.on('tick', (dt) => { if ((wait -= dt) > 0 || !L.length) return; wait = 0.5; G.camera.getWorldPosition(eye); for (const q of L) sort(q); });

  /* 새: 프레임마다 움직이므로 보이는 쪽의 가까운 새만 다른 묶음에 옮겨 담아 그린다 */
  G.on('init', function () {
    const src = G.birdMesh, up = G.updateBirds, F = src && src.geometry.attributes.flap;
    if (!F || F.itemSize !== 3 || !src.instanceColor || src.count < 40) return;      // 새 birds.js(값 넷)는 가까운 새만 스스로 모아 그리므로 손대지 않는다
    const n = src.count, geo = new THREE.BufferGeometry(), R = G.isQuest ? 300 : 460, cap = Math.min(n, G.isQuest ? 48 : 110);
    for (const k in src.geometry.attributes) if (k !== 'flap') geo.setAttribute(k, src.geometry.attributes[k]);
    if (src.geometry.index) geo.setIndex(src.geometry.index);
    const f = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage), m = new THREE.InstancedMesh(geo, src.material, cap);
    geo.setAttribute('flap', f); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.renderOrder = src.renderOrder; m.layers.mask = src.layers.mask; m.name = 'birds'; m.count = 0;
    if (src.parent) { src.parent.add(m); src.parent.remove(src); }
    G.birdShow = m;
    G.updateBirds = function (dt) {
      up.apply(this, arguments);
      const S = src.instanceMatrix.array, C = src.instanceColor.array, Q = F.array, M = m.instanceMatrix.array, D = m.instanceColor.array, W = f.array;
      let k = 0;
      m.visible = src.visible; if (!src.visible) return;
      G.camera.getWorldPosition(eye); G.camera.getWorldDirection(fw);
      for (let i = 0; i < n && k < cap; i++) {
        const o = i * 16; if (S[o] === 0 && S[o + 1] === 0 && S[o + 2] === 0) continue;
        const dx = S[o + 12] - eye.x, dy = S[o + 13] - eye.y, dz = S[o + 14] - eye.z;
        if (dx * dx + dz * dz > R * R || dx * fw.x + dy * fw.y + dz * fw.z < -3) continue;
        for (let j = 0; j < 16; j++) M[k * 16 + j] = S[o + j];
        for (let j = 0; j < 3; j++) { D[k * 3 + j] = C[i * 3 + j]; W[k * 3 + j] = Q[i * 3 + j]; }
        k++;
      }
      m.count = k; if (!k) return;
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = f.needsUpdate = true;
      m.instanceMatrix.updateRange.count = k * 16; m.instanceColor.updateRange.count = f.updateRange.count = k * 3;
    };
  });
})();
