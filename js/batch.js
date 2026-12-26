/* 잿빛 고리 · batch — 섬에 흩어진 고정된 것들을 한 번에 그린다. 저마다 따로 그리면 그림은 같은데 그리기 준비만 수십 번이다(헤드셋은 두 눈이라 곱절).
   1) 땅: 멀리 있는 성긴 조각은 꼭짓점 묶음 하나로, 발밑의 촘촘한 조각은 작은 칸으로 나눠 보이는 쪽만
   2) 먼 나무 사진: 인스턴스를 풀어 125 m 칸으로 나눠 한 번에. 가까이에서 진짜 나무로 바뀐 칸과 안개 너머의 칸은 뺀다
   3) 간판·벽보: 장소마다 다른 그림(최대 8장)을 재질 하나가 골라 읽는다. 바닥 글씨와 집 안 그림은 저마다 하나로
   모든 것이 다 지어진 뒤('init'의 맨 끝)에 부른다: warm.js 바로 앞에서 읽는다. G.batched: 무엇을 몇 개 묶었는지 */
(function () {
  'use strict';
  const G = window.G, S = (G.batched = {}), Q = G.isQuest;
  const attr = (a, n) => new THREE.BufferAttribute(a, n);
  const boxOf = (p, a, b) => { const o = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = a * 3; i < b * 3; i += 3) for (let k = 0; k < 3; k++) { const v = p[i + k]; if (v < o[k]) o[k] = v; if (v > o[k + 3]) o[k + 3] = v; } return o; };
  const plain = (m) => m.isMesh && !m.isInstancedMesh && m.parent === G.scene && m.visible && !m.matrixAutoUpdate && !m.castShadow && !m.children.length && m.matrixWorld.elements[0] === 1 && m.matrix.elements[12] === 0 && m.matrix.elements[13] === 0 && m.matrix.elements[14] === 0;

  /* ── 땅 ── */
  function ground() {
    const T = G.terrainTiles; if (!T || !T.length) return;
    const V = 81, CS = 80, S0 = V * V, NB = 4, BS = CS / NB, first = T[0].g, ix = first.index.array;
    if (first.attributes.position.count !== S0 + V * 4) return;
    /* 발밑 조각(단계 0): 목록의 차례만 20칸씩 묶어 바꾼다. 치마(맨 뒤)는 토막 하나로 둔다 */
    const full = CS * CS * 6, src = ix.slice(0, full); let w = 0;
    for (let bz = 0; bz < NB; bz++) for (let bx = 0; bx < NB; bx++) for (let z = 0; z < BS; z++) { const a = ((bz * BS + z) * CS + bx * BS) * 6; ix.set(src.subarray(a, a + BS * 6), w); w += BS * 6; }
    first.index.needsUpdate = true;
    const skirt = CS * 4 * 6, from = [0, full + skirt, 0, 0], len = [full + skirt, 0, 0, 0];
    for (let l = 1, s = 2, at = full + skirt; l < 4; l++, s *= 2) { from[l] = at; len[l] = (CS / s) * (CS / s) * 6 + (CS / s) * 4 * 6; at += len[l]; }
    if (from[3] + len[3] !== ix.length) return;
    /* 먼 조각(단계 2·3): 두 칸 건너 꼭짓점만 모아 새 묶음으로. 성긴 단계의 꼭짓점은 모두 단계 2의 꼭짓점 안에 있다 */
    const L0 = 2, map = new Int32Array(S0 + V * 4).fill(-1), list = [], sub = [];
    for (let l = L0; l < 4; l++) for (let i = from[l]; i < from[l] + len[l]; i++) { const v = ix[i]; if (map[v] < 0) { map[v] = list.length; list.push(v); } sub.push(map[v]); }
    const nv = list.length, ni = sub.length, N = T.length, A = first.attributes, geo = new THREE.BufferGeometry(), out = {}, big = nv * N > 65535, I = big ? new Uint32Array(ni * N) : new Uint16Array(ni * N);
    for (const k in A) { const a = A[k]; out[k] = new a.array.constructor(nv * N * a.itemSize); geo.setAttribute(k, new THREE.BufferAttribute(out[k], a.itemSize, a.normalized)); }
    T.forEach((t, j) => {
      for (const k in out) { const a = t.g.attributes[k], n = a.itemSize, s = a.array, o = out[k]; for (let i = 0; i < nv; i++) for (let c = 0, p = (j * nv + i) * n, q = list[i] * n; c < n; c++) o[p + c] = s[q + c]; }
      for (let i = 0; i < ni; i++) I[j * ni + i] = sub[i] + j * nv;
    });
    geo.setIndex(attr(I, 1));
    const m = new THREE.Mesh(geo, G.terrainMat), M = G.multi(m, N); M.B = I.BYTES_PER_ELEMENT; m.receiveShadow = m.castShadow = true; m.matrixAutoUpdate = false; m.name = 'ground-far'; G.flat(m); G.terrain.add(m);
    const at = [0, 0, 0, len[2]];
    T.forEach((t, j) => {
      M.set(j, 0, 0, boxOf(t.g.attributes.position.array, 0, S0));
      const p = t.g.attributes.position.array, B = G.multi(t.m, NB * NB + 1); B.B = 2; B.on = false;
      for (let bz = 0; bz < NB; bz++) for (let bx = 0; bx < NB; bx++) {
        const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
        for (let z = 0; z <= BS; z++) { const o = boxOf(p, (bz * BS + z) * V + bx * BS, (bz * BS + z) * V + bx * BS + BS + 1); for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], o[c]); b[c + 3] = Math.max(b[c + 3], o[c + 3]); } }
        B.set(bz * NB + bx, (bz * NB + bx) * BS * BS * 6, BS * BS * 6, b);
      }
      B.set(NB * NB, full, skirt, boxOf(p, S0, S0 + V * 4)); t.m.frustumCulled = true;
    });
    const up = G.updateTerrain;
    G.updateTerrain = function () {
      up.apply(this, arguments);
      for (let j = 0; j < N; j++) {
        const t = T[j], far = t.m.visible && t.l >= L0; t.m.multi.on = t.l === 0;
        if (far) { M.st[j] = j * ni + at[t.l]; M.ct[j] = len[t.l]; t.m.visible = false; } else M.ct[j] = 0;
      }
    };
    S.ground = [N, nv * N];
  }

  /* ── 먼 나무 사진 ── */
  function woods() {
    const L = G.floraImps, U = G.floraImpU; if (!L || !L.length || !U) return;
    let n = 0; for (const m of L) n += m.geometry.instanceCount;
    const W = 16, C = 2000 / W, key = new Int32Array(n), who = new Int32Array(n), num = new Int32Array(n), cnt = new Int32Array(W * W + 1), cl = (v) => Math.max(0, Math.min(W - 1, Math.floor((v + 1000) / C)));
    let k = 0; L.forEach((m, j) => { const A = m.geometry.attributes.iA.data.array; for (let i = 0; i < m.geometry.instanceCount; i++, k++) { key[k] = cl(A[i * 8 + 2]) * W + cl(A[i * 8]); who[k] = j; num[k] = i; cnt[key[k] + 1]++; } });
    for (let i = 0; i < W * W; i++) cnt[i + 1] += cnt[i];
    const A = new Float32Array(n * 32), P = new Int8Array(n * 16), I = new Uint32Array(n * 6), at = cnt.slice(), D = U.d.value, cells = [];
    const info = Array.from({ length: W * W }, () => ({ b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], near: 1e9, end: 0 }));
    for (let q = 0; q < n; q++) {
      const o = at[key[q]]++, g = L[who[q]].geometry, s = g.attributes.iA.data.array, i = num[q] * 8, r = g.attributes.iR.array[num[q]], e = info[key[q]], b = e.b, d = D[Math.round(r)];
      for (let v = 0; v < 4; v++) { A.set(s.subarray(i, i + 8), (o * 4 + v) * 8); P[(o * 4 + v) * 4] = v === 1 || v === 2 ? 1 : -1; P[(o * 4 + v) * 4 + 1] = v > 1 ? 1 : -1; P[(o * 4 + v) * 4 + 3] = r; }
      I.set([o * 4, o * 4 + 1, o * 4 + 2, o * 4, o * 4 + 2, o * 4 + 3], o * 6);
      const h = 14 * Math.max(1, s[i + 3]); b[0] = Math.min(b[0], s[i] - h * 0.6); b[3] = Math.max(b[3], s[i] + h * 0.6); b[1] = Math.min(b[1], s[i + 1] - 2); b[4] = Math.max(b[4], s[i + 1] + h * 1.3); b[2] = Math.min(b[2], s[i + 2] - h * 0.6); b[5] = Math.max(b[5], s[i + 2] + h * 0.6);
      e.near = Math.min(e.near, d.x); e.end = Math.max(e.end, d.z);
    }
    const g = new THREE.BufferGeometry(), ab = new THREE.InterleavedBuffer(A, 8), pb = new THREE.InterleavedBuffer(P, 4);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(pb, 3, 0)); g.setAttribute('iR', new THREE.InterleavedBufferAttribute(pb, 1, 3)); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(ab, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(ab, 4, 4)); g.setIndex(attr(I, 1));
    const use = []; info.forEach((e, i) => { if (cnt[i + 1] > cnt[i]) use.push([e, cnt[i] * 6, (cnt[i + 1] - cnt[i]) * 6]); });
    const m = new THREE.Mesh(g, L[0].material), M = G.multi(m, use.length); m.matrixAutoUpdate = false; m.receiveShadow = false; m.name = 'woods-far'; G.flat(m); G.scene.add(m);
    use.forEach((u, i) => { M.set(i, u[1], u[2], u[0].b); u.push(u[2]); });
    for (const o of L) { G.scene.remove(o); o.geometry.dispose(); }
    L.length = 0; g.instanceCount = 0; L.push(m);
    const cull = G.cullFlora;
    G.cullFlora = function () {
      cull.apply(this, arguments);
      const E = G.floraU.eye.value, far = G.floraU.far.value, w = E.w; let t = 0;
      for (let i = 0; i < use.length; i++) {
        const u = use[i], b = u[0].b, dx = Math.max(b[0] - E.x, 0, E.x - b[3]), dy = Math.max(b[1] - E.y, 0, E.y - b[4]), dz = Math.max(b[2] - E.z, 0, E.z - b[5]), d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const fx = Math.max(E.x - b[0], b[3] - E.x), fy = Math.max(E.y - b[1], b[4] - E.y), fz = Math.max(E.z - b[2], b[5] - E.z);
        const on = d < far && d * w < u[0].end && Math.sqrt(fx * fx + fy * fy + fz * fz) * w > u[0].near; M.ct[i] = on ? u[3] : 0; if (on) t += u[3] / 3;
      }
      g.instanceCount = t / 2;                                 // 셈(floraStats)이 읽는 값
    };
    S.woods = [n, use.length];
  }

  /* 고정된 메시 몇 개를 하나로: 원래 메시는 장면에서 뺀다. 토막 하나 = 한 칸(cell m)에 든 것 모두. cell이 0이면 메시 하나가 토막 하나 */
  function merge(L, cell, put) {
    const R = [], by = new Map();
    for (const m of L) {
      const g = m.geometry, p = g.attributes.position, ix = g.index ? g.index.array : null, n = ix ? ix.length : p.count;
      for (let t = 0; t + 2 < n; t += 3) { const a = ix ? ix[t] : t, k = cell ? Math.floor(p.getX(a) / cell) * 1000 + Math.floor(p.getZ(a) / cell) : m; let q = by.get(k); if (!q) { by.set(k, (q = { m: m, v: [], w: [] })); R.push(q); } q.v.push(a, ix ? ix[t + 1] : t + 1, ix ? ix[t + 2] : t + 2); q.w.push(m); }
    }
    let nv = 0; for (const r of R) nv += r.v.length;
    const A = {}; for (const k in put) A[k] = new Float32Array(nv * put[k][0]);
    const I = nv > 65535 ? new Uint32Array(nv) : new Uint16Array(nv); for (let i = 0; i < nv; i++) I[i] = i;
    let w = 0; for (const r of R) { r.s = w; for (let i = 0; i < r.v.length; i++, w++) for (const k in put) put[k][1](A[k], w * put[k][0], r.w[(i / 3) | 0], r.v[i]); }
    const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, attr(A[k], put[k][0])); g.setIndex(attr(I, 1));
    return { R: R, g: g, make: function (mat) {
      const o = new THREE.Mesh(g, mat), M = G.multi(o, R.length); M.B = I.BYTES_PER_ELEMENT; o.matrixAutoUpdate = false; o.receiveShadow = true; G.flat(o);
      R.forEach((r, i) => M.set(i, r.s, r.v.length, boxOf(A.position, r.s, r.s + r.v.length))); G.scene.add(o);
      for (const m of L) G.scene.remove(m); return o;
    } };
  }
  const copy = (name, n) => [n, (o, w, m, v) => { const a = m.geometry.attributes[name]; for (let i = 0; i < n; i++) o[w + i] = a ? (i === 0 ? a.getX(v) : i === 1 ? a.getY(v) : a.getZ(v)) : name === 'color' ? 1 : 0; }];

  /* ── 간판 ── 그림 한 장과 색만 다른 재질들. 어느 그림을 읽을지와 비치는 문턱은 꼭짓점에 적는다 */
  function cards() {
    const pages = [], L = [], white = (m) => m.type === 'MeshLambertMaterial' && m.map && m.map.isCanvasTexture && !m.transparent && m.side === THREE.FrontSide && !m.emissiveMap && m.emissive.getHex() === 0 && m.opacity === 1 && m.fog;
    for (const o of G.scene.children.slice()) {
      if (!plain(o) || !white(o.material) || !o.receiveShadow || o.renderOrder) continue;
      const s = o.material.onBeforeCompile.toString(); if (/roomLit/.test(s)) continue;      // 집 안 그림은 빛이 다르다
      if (o.material.customProgramCacheKey().replace(/^[^|]*/, '') !== '|cloud0' && o.material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) continue;
      let k = pages.indexOf(o.material.map); if (k < 0) { if (pages.length === 8) continue; k = pages.push(o.material.map) - 1; }
      o.page = k; L.push(o);
    }
    if (L.length < 3) return;
    const col = (o, w, m, v) => { const a = m.geometry.attributes.color, c = m.material.color, e = m.material.vertexColors && a; o[w] = c.r * (e ? a.getX(v) : 1); o[w + 1] = c.g * (e ? a.getY(v) : 1); o[w + 2] = c.b * (e ? a.getZ(v) : 1); };
    const J = merge(L, 200, { position: copy('position', 3), normal: copy('normal', 3), uv: copy('uv', 2), color: [3, col], pg: [2, (o, w, m) => { o[w] = m.page; o[w + 1] = m.material.alphaTest; }] });
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), n = pages.length; mat.defines = { USE_UV: '' };
    let pick = ''; for (let i = 0; i < n; i++) pick += (i ? ' else ' : '') + (i < n - 1 ? 'if (pi == ' + i + ') ' : '') + 'tx = textureGrad(pg' + i + ', vUv, dx, dy);';
    mat.onBeforeCompile = function (sh) {
      for (let i = 0; i < n; i++) sh.uniforms['pg' + i] = { value: pages[i] };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 pg;\nvarying vec2 vPg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPg = pg;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPg;\n' + pages.map((_, i) => 'uniform sampler2D pg' + i + ';').join('\n')).replace('#include <map_fragment>', '{ vec2 dx = dFdx(vUv), dy = dFdy(vUv); vec4 tx; int pi = int(vPg.x + 0.5); ' + pick + ' if (tx.a < vPg.y) discard; diffuseColor.rgb *= tx.rgb; }');
    };
    G.cloudify(mat); const key = mat.customProgramCacheKey(); mat.customProgramCacheKey = () => key + '|cards' + n;
    const o = J.make(mat); o.name = 'cards'; o.multi.gap = 1500; S.cards = [L.length, n, J.R.length]; G.cardMesh = o;
  }
  /* 바닥에 칠한 글씨(places11): 재질 하나를 같이 쓰는 투명한 것 */
  function decals() {
    const by = new Map(); for (const o of G.scene.children) if (/^decal11/.test(o.name) && plain(o)) { const L = by.get(o.material) || []; L.push(o); by.set(o.material, L); }
    by.forEach((L, mat) => { if (L.length < 2) return; const o = merge(L, 150, { position: copy('position', 3), normal: copy('normal', 3), uv: copy('uv', 2) }).make(mat); o.name = 'decal11'; o.renderOrder = L[0].renderOrder; S.decals = L.length; });
  }
  /* 집 안 그림: 칸을 숨기고 보이는 일은 pics.js가 하던 대로 두고 그 뜻만 옮긴다 */
  function indoor() {
    const K = G.K || G.kit || {}, L = (G.picMeshes || K.picMeshes || []).slice(); if (L.length < 2) return;
    const J = merge(L, 0, { position: copy('position', 3), normal: copy('normal', 3), uv: copy('uv', 2), color: copy('color', 3) }), o = J.make(L[0].material), M = o.multi, cs = G.cullStatic; o.name = 'pics';
    G.cullStatic = function (a, b, c) { cs(a, b, c); for (let i = 0; i < J.R.length; i++) M.ct[i] = J.R[i].m.visible ? J.R[i].v.length : 0; };
    S.pics = L.length;
  }

  function houses() { if (G.joinStatic) G.joinStatic(); S.houses = G.staticAll ? G.staticAll.multi.N : 0; }

  G.on('init', () => { for (const f of [houses, ground, woods, cards, decals, indoor]) try { f(); } catch (e) { S.err = (S.err || '') + f.name + ': ' + ((e && e.stack) || e) + ' '; } });
})();
