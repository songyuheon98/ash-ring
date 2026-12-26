/* 잿빛 고리 · fastdraw — 같은 재질로 잇달아 그리는 고정된 조각(건물·땅·풀)은 그리기 준비를 건너뛴다.
   three.js는 조각마다 셰이더·값·꼭짓점 묶음을 처음부터 다시 맞춘다. 자리가 움직이지 않고 재질이 같은 조각이 이어지면
   바뀌는 것은 꼭짓점 묶음뿐이므로, 묶음만 갈아 끼우고 바로 그린다. 헤드셋은 이 준비를 하는 CPU가 가장 느린 곳이고 두 눈을 따로 그려 곱절로 든다.
   G.flat(메시) 고정된 조각이라고 표시한다(월드 행렬이 끝까지 그대로이고, 꼭짓점 속성을 새것으로 갈지 않는 것만). G.fastDraw.n 지난 프레임까지 건너뛴 횟수 */
(function () {
  'use strict';
  const G = window.G, F = (G.fastDraw = { on: true, pair: true, n: 0, two: 0 });
  G.flat = (m) => { m.flat = true; return m; };
  /* 여러 토막을 한 번에 그리기: 꼭짓점 묶음 하나를 같이 쓰는 토막(건물 칸, 땅 조각, 간판…) 가운데 이번 시야에 드는 것만 골라 그리기 명령 하나로 보낸다.
     G.multi(메시, 토막 수) → M. M.set(번호, 목록의 시작, 길이, [둘레 네모 여섯 값]), M.ct[번호] = 지금 그릴 길이(0 숨김), M.cast[번호] = 그림자를 드리우는가. 메시의 월드 행렬은 그대로(단위 행렬)여야 한다.
     M.blk[번호] = 한 덩어리의 번호: 덩어리끼리는 가까운 것부터, 한 덩어리 안에서는 늘 번호 차례로 그린다(똑같은 자리에 겹친 문틀과 벽이 걸을 때마다 뒤바뀌지 않게).
     M.gap = 잇달은 두 토막 사이가 이만큼(목록 칸 수) 안으로 비었으면 비운 것까지 이어 한 토막으로 보낸다(토막 하나를 더 시키는 것이 작은 세모 몇 개보다 비싸다) */
  G.multi = function (m, N) {
    const M = (m.multi = { on: true, N: N, st: new Int32Array(N), ct: new Int32Array(N), S: new Float32Array(N * 4), cast: new Uint8Array(N).fill(1), cnt: new Int32Array(N), off: new Int32Array(N), key: new Uint8Array(N), id: new Int32Array(N), blk: new Int32Array(N).map((_, i) => i), bk: new Uint8Array(N), gap: 0, n: 0, tot: 0, cam: null, fr: -1, B: 4 });
    M.set = function (i, s, c, b) { M.st[i] = s; M.ct[i] = c; const x = (b[0] + b[3]) / 2, y = (b[1] + b[4]) / 2, z = (b[2] + b[5]) / 2; M.S[i * 4] = x; M.S[i * 4 + 1] = y; M.S[i * 4 + 2] = z; M.S[i * 4 + 3] = Math.hypot(b[3] - x, b[4] - y, b[5] - z); };
    m.frustumCulled = false; return M;
  };
  /* 투명하고 양면인 재질은 three.js가 뒷면·앞면을 따로 그리느라 프레임마다 재질을 '바뀌었다'고 표시하고 셰이더 열쇠를 네 번씩 다시 짠다.
     얇은 판뿐이라 한 번에 그려도 그림이 같다. 재질을 만들 때 스스로 적는 값이므로 여기서 막아 둔다 */
  Object.defineProperty(THREE.Material.prototype, 'forceSinglePass', { configurable: true, get: () => true, set: () => {} });

  /* 자리 계산: 보이는 것은 천 개 중 이백 개뿐인데 three.js는 숨긴 것까지 모두 다시 잰다. 숨긴 가지는 건너뛰고, 다시 보이는 순간 통째로 맞춘다.
     숨은 것의 자리가 필요하면 getWorldPosition이나 updateWorldMatrix를 부른다(그 자리에서 새로 잰다) */
  const base = THREE.Object3D.prototype.updateMatrixWorld;
  function walk(o, force) {
    if (!o.visible) { o.stale = true; return; }
    if (o.stale) { o.stale = false; force = true; }
    if (o.updateMatrixWorld !== base && !o.isCamera && !o.isSkinnedMesh && !o.isScene) { o.updateMatrixWorld(force); return; }
    if (o.matrixAutoUpdate) o.updateMatrix();
    if (o.matrixWorldNeedsUpdate || force) {
      if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
      o.matrixWorldNeedsUpdate = false; force = true;
      if (o.isCamera) o.matrixWorldInverse.copy(o.matrixWorld).invert();
      else if (o.isSkinnedMesh) o.bindMatrixInverse.copy(o.bindMode === 'detached' ? o.bindMatrix : o.matrixWorld).invert();
    }
    const c = o.children;
    for (let i = 0; i < c.length; i++) if (force || c[i].matrixWorldAutoUpdate) walk(c[i], force);
  }

  G.on('init', () => {
    G.scene.updateMatrixWorld = function (force) { if (F.on) walk(this, !!force); else base.call(this, force); };
    const R = G.renderer, gl = R.getContext(), slow = R.renderBufferDirect; let info = R.info.render;
    if (!gl.bindVertexArray) return;
    for (const m of G.staticGroup ? G.staticGroup.children : []) G.flat(m);
    for (const t of G.terrainTiles || []) G.flat(t.m);
    G.scene.traverse((o) => { if (o.isMesh && !o.matrixAutoUpdate && o.geometry.attributes.iA && o.geometry.attributes.iB && o.parent === G.scene) G.flat(o); });      // 가까운 풀·나무와 먼 나무 그림(flora5)
    let mat = null, cam = null, side = -1, rs = false, prog = null, vao = null, ok = false, dirty = false;
    /* 그리는 순간의 숫자를 적어 둔다(오른눈이 같은 것을 다시 그릴 때 쓴다) */
    const dA = gl.drawArrays, dE = gl.drawElements, dAI = gl.drawArraysInstanced, dEI = gl.drawElementsInstanced;
    let K = 0, A1 = 0, A2 = 0, A3 = 0, A4 = 0, A5 = 0, MD = null, frame = 0;
    let MX = gl.getExtension('WEBGL_multi_draw'); const all = (M) => {
      if (MX && F.mx !== false) MX.multiDrawElementsWEBGL(4, M.cnt, 0, M.B === 4 ? 5125 : 5123, M.off, 0, M.n);
      else for (let i = 0; i < M.n; i++) dE.call(gl, 4, M.cnt[i], M.B === 4 ? 5125 : 5123, M.off[i]);
    };
    /* 이번 카메라에 보이는 토막을 가까운 것부터 늘어놓는다(두 눈은 한 번만 고른다) */
    const PV = new THREE.Matrix4(), W6 = new Float32Array(24), BK = new Int32Array(65);
    function pick(M, c, dep) {
      let v = c; if (R.xr.isPresenting) { const X = R.xr.getCamera(); if (c === camL || X.cameras.indexOf(c) >= 0) v = X; }
      if (M.cam === v && M.fr === frame) return; M.cam = v; M.fr = frame;
      const e = PV.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse).elements, I = v.matrixWorldInverse.elements, S = M.S, ct = M.ct, id = M.id, key = M.key, blk = M.blk, bk = M.bk; let n = 0, tot = 0;
      for (let i = 0; i < 6; i++) { const a = i >> 1, g = i & 1 ? -1 : 1, x = e[3] + g * e[a], y = e[7] + g * e[4 + a], z = e[11] + g * e[8 + a], w = e[15] + g * e[12 + a], l = 1 / Math.sqrt(x * x + y * y + z * z); W6[i * 4] = x * l; W6[i * 4 + 1] = y * l; W6[i * 4 + 2] = z * l; W6[i * 4 + 3] = w * l; }
      BK.fill(0); bk.fill(255);
      for (let i = 0; i < M.N; i++) {
        if (ct[i] === 0 || (dep && M.cast[i] === 0)) continue;
        const o = i * 4, x = S[o], y = S[o + 1], z = S[o + 2], r = -S[o + 3]; let ok = true;
        for (let p = 0; p < 20 && ok; p += 4) ok = W6[p] * x + W6[p + 1] * y + W6[p + 2] * z + W6[p + 3] >= r;      // 먼 평면은 보지 않는다
        if (!ok) continue;
        if (!dep) { const k = Math.min(63, (Math.sqrt(Math.max(0, r - (I[2] * x + I[6] * y + I[10] * z + I[14]))) * 2.2) | 0), q = blk[i]; if (k < bk[q]) bk[q] = k; }
        id[n++] = i;
      }
      if (n === 0 && G.warmMs === undefined && M.N) id[n++] = 0;                          // 시작할 때 한 번은 꼭 그려서 꼭짓점을 올려 둔다
      for (let j = 0; j < n; j++) { const i = id[j], b = bk[blk[i]], k = b === 255 ? 0 : b; key[i] = k; BK[k + 1]++; }
      for (let k = 1; k < 65; k++) BK[k] += BK[k - 1];
      for (let j = 0; j < n; j++) { const i = id[j], q = BK[key[i]]++, k = ct[i] || 3; M.cnt[q] = k; M.off[q] = M.st[i] * M.B; tot += k; }
      let w = 0; const B = M.B, gp = M.gap * B, cnt = M.cnt, off = M.off;
      for (let q = 0, end = -1; q < n; q++) {                                       // 잇닿은 토막은 하나로
        const o = off[q], k = cnt[q], e = o - end;
        if (w > 0 && e >= 0 && e <= gp) { cnt[w - 1] += e / B + k; tot += e / B; } else { off[w] = o; cnt[w++] = k; }
        end = o + k * B;
      }
      M.n = w; M.tot = tot;
    }
    /* 보이지 않는 것을 거른다: 화면에서 한 점 남짓한 것(먼 비행선의 날개), 안개 너머의 작은 것, 쉬고 있는 알갱이 묶음(탄피·파편·발자국) */
    const cv = R.domElement, still = THREE.Material.prototype.onBeforeCompile;
    function tiny(o, g, m, c) {
      const s = g.boundingSphere; if (s === null || o.frustumCulled !== true || o.isInstancedMesh === true || g.isInstancedBufferGeometry === true || o.isSkinnedMesh === true) return false;
      const w = o.matrixWorld.elements, I = c.matrixWorldInverse.elements, q = s.center, x = w[0] * q.x + w[4] * q.y + w[8] * q.z + w[12], y = w[1] * q.x + w[5] * q.y + w[9] * q.z + w[13], z = w[2] * q.x + w[6] * q.y + w[10] * q.z + w[14];
      const r = s.radius * Math.sqrt(Math.max(w[0] * w[0] + w[1] * w[1] + w[2] * w[2], w[4] * w[4] + w[5] * w[5] + w[6] * w[6], w[8] * w[8] + w[9] * w[9] + w[10] * w[10]));
      const vx = I[0] * x + I[4] * y + I[8] * z + I[12], vy = I[1] * x + I[5] * y + I[9] * z + I[13], d = -(I[2] * x + I[6] * y + I[10] * z + I[14]), h = c.viewport ? c.viewport.w : cv.height, px = r / Math.sqrt(vx * vx + vy * vy + d * d) * c.projectionMatrix.elements[5] * h * 0.5;
      return px < 0.8 || (px < 2 && m.fog === true && m.transparent === false && G.scene.fog !== null && d - r > G.scene.fog.far);
    }
    function idle(o, m) {
      const a = o.instanceMatrix, q = o.pool || (o.pool = { v: -1, on: true, plain: o.parent === G.scene && m.isShaderMaterial !== true && m.onBeforeCompile === still && o.count <= 256 });
      if (!q.plain) return false; if (q.v === a.version) return !q.on;
      q.v = a.version; q.on = false; const A = a.array; for (let i = 0, n = o.count * 16; i < n && !q.on; i += 16) q.on = A[i] !== 0 || A[i + 1] !== 0 || A[i + 2] !== 0 || A[i + 4] !== 0 || A[i + 5] !== 0 || A[i + 6] !== 0;
      return !q.on;
    }
    gl.drawArrays = function (a, b, c) { K = 1; A1 = a; A2 = b; A3 = c; dA.call(gl, a, b, c); };
    gl.drawElements = function (a, b, c, d) { if (MD !== null) { K = 5; A1 = MD; MD = null; all(A1); return; } K = 2; A1 = a; A2 = b; A3 = c; A4 = d; dE.call(gl, a, b, c, d); };
    gl.drawArraysInstanced = function (a, b, c, d) { K = 3; A1 = a; A2 = b; A3 = c; A4 = d; dAI.call(gl, a, b, c, d); };
    gl.drawElementsInstanced = function (a, b, c, d, e) { K = 4; A1 = a; A2 = b; A3 = c; A4 = d; A5 = e; dEI.call(gl, a, b, c, d, e); };

    /* 두 눈 이어 그리기: three.js는 왼눈 목록을 다 그린 뒤 오른눈 목록을 처음부터 다시 준비한다. 셰이더·재질·그림·꼭짓점은 똑같고 다른 것은
       눈의 자리뿐이라, 왼눈에 하나 그린 자리에서 화면 칸과 행렬만 바꿔 오른눈에도 그린다. 이어지는 고정 조각은 모아 두었다가 한 번에 그린다.
       두 눈이 같은 쪽을 볼 때만 쓴다(빛의 방향·법선이 눈에 대해 같아야 한다). 아니면 원래대로 두 번 그린다 */
    const known = new Set(); let props = R.properties;          // 묶음을 적어 둔 모양들(화면을 잃으면 한꺼번에 지운다)
    let camL = null, camR = null, nRun = 0, live = false, U = null, own = null;
    const PL = new Float32Array(16), PR = new Float32Array(16), VL = new Float32Array(16), VR = new Float32Array(16), MV = new Float32Array(16), run = [];
    function mul(o, a, b) {
      for (let i = 0; i < 16; i += 4) {
        const x = b[i], y = b[i + 1], z = b[i + 2], w = b[i + 3];
        o[i] = a[0] * x + a[4] * y + a[8] * z + a[12] * w; o[i + 1] = a[1] * x + a[5] * y + a[9] * z + a[13] * w;
        o[i + 2] = a[2] * x + a[6] * y + a[10] * z + a[14] * w; o[i + 3] = a[3] * x + a[7] * y + a[11] * z + a[15] * w;
      }
    }
    function put(v) {                                                          // 방금 그린 것을 적는다(v = 꼭짓점 묶음, null이면 지금 물려 있는 것)
      const q = run[nRun] || (run[nRun] = { v: null, k: 0, a: 0, b: 0, c: 0, d: 0, e: 0 }); nRun++;
      q.v = v; q.k = K; q.a = A1; q.b = A2; q.c = A3; q.d = A4; q.e = A5;
    }
    function right() {                                                         // 적어 둔 것을 오른눈에 그리고 왼눈 상태로 되돌린다
      const n = nRun, p = U.projectionMatrix, m = U.modelViewMatrix, w = U.viewMatrix, c = U.cameraPosition, b = camR.viewport, a = camL.viewport; nRun = 0;
      gl.viewport(b.x, b.y, b.z, b.w);
      if (p) gl.uniformMatrix4fv(p.addr, false, PR);
      if (m) { mul(MV, camR.matrixWorldInverse.elements, own.matrixWorld.elements); gl.uniformMatrix4fv(m.addr, false, MV); m.cache[0] = NaN; }      // NaN: 다음에 three.js가 반드시 다시 올리게
      if (w) gl.uniformMatrix4fv(w.addr, false, VR);
      if (c) { const e = camR.matrixWorld.elements; gl.uniform3f(c.addr, e[12], e[13], e[14]); }
      for (let i = 0; i < n; i++) {
        const q = run[i], k = q.k;
        if (q.v !== null) { gl.bindVertexArray(q.v); dirty = true; }
        if (k === 1) dA.call(gl, q.a, q.b, q.c); else if (k === 2) dE.call(gl, q.a, q.b, q.c, q.d); else if (k === 3) dAI.call(gl, q.a, q.b, q.c, q.d); else if (k === 5) all(q.a); else dEI.call(gl, q.a, q.b, q.c, q.d, q.e);
        info.calls++; if (k === 5) info.triangles += q.a.tot / 3; else if (q.a === 4) info.triangles += (k === 2 || k === 4 ? q.b : q.c) / 3 * (k === 3 ? q.d : k === 4 ? q.e : 1);
      }
      F.two += n;
      if (p) gl.uniformMatrix4fv(p.addr, false, PL);
      if (w) gl.uniformMatrix4fv(w.addr, false, VL);
      if (c) { const e = camL.matrixWorld.elements; gl.uniform3f(c.addr, e[12], e[13], e[14]); }
      gl.viewport(a.x, a.y, a.z, a.w);
    }
    /* 한 화면을 다 그리면 three.js가 마지막에 이것을 부른다: 남은 오른눈 몫을 마저 그리고, 다음 화면이 지난 값에 기대지 않게 한다 */
    function hold() { const po = R.state.setPolygonOffset; R.state.setPolygonOffset = function (a, b, c) { if (nRun) right(); ok = live = false; return po(a, b, c); }; }
    hold();
    const draw = R.render, same = (a, b) => { for (let i = 0; i < 11; i++) if (Math.abs(a[i] - b[i]) > 1e-5) return false; return true; };
    R.render = function (s, c) {
      frame++;
      const X = R.xr, L = F.on && F.pair && X.enabled && X.isPresenting && !X.cameraAutoUpdate ? X.getCamera().cameras : null;
      if (!L || L.length !== 2 || !L[0].viewport || !same(L[0].matrixWorldInverse.elements, L[1].matrixWorldInverse.elements)) return draw.call(R, s, c);
      camL = L[0]; camR = L[1]; L.length = 1; F.two = 0;
      PL.set(camL.projectionMatrix.elements); PR.set(camR.projectionMatrix.elements); VL.set(camL.matrixWorldInverse.elements); VR.set(camR.matrixWorldInverse.elements);
      try { return draw.call(R, s, c); } finally { L[1] = camR; camL = camR = null; nRun = 0; live = false; }
    };
    /* 그래픽 장치가 화면을 잃었다가(절전·드라이버 재시작) 돌려주면 three.js는 속을 새로 만든다: 적어 둔 묶음과 셰이더는 모두 옛것이므로 버리고 다시 건다.
       한 번 그려 둔 그림(먼 나무 사진)을 가진 쪽은 'ctxback'을 듣고 다시 그린다 */
    let was = true, note = null;
    R.domElement.addEventListener('webglcontextlost', () => {
      if (F.on) was = true; else if (!note) was = false;
      F.on = false; nRun = 0; ok = live = dirty = false;
      if (!note) { note = document.createElement('div'); note.setAttribute('role', 'status'); note.style.cssText = 'position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);z-index:99;padding:14px 24px;border-radius:6px;background:rgba(16,18,22,0.88);color:#f2efe8;font:600 17px/1.5 "Gothic A1",sans-serif;pointer-events:none'; note.textContent = '화면을 다시 준비하고 있습니다…'; }
      document.body.appendChild(note);
    });
    R.domElement.addEventListener('webglcontextrestored', () => {
      for (const g of known) g.vaos = null;
      MX = gl.getExtension('WEBGL_multi_draw');                // 확장도 옛것은 죽어 있다: 다시 받지 않으면 묶어 그린 건물·땅·숲이 사라진 채로 남는다
      known.clear(); mat = cam = prog = vao = null; info = R.info.render; props = R.properties; hold(); F.on = was;
      if (note) { note.remove(); note = null; }
      G.emit('ctxback');
    });

    /* 모양마다 셰이더별 꼭짓점 묶음을 적어 둔다: [셰이더, 묶음, …]. 처음 볼 때만 WebGL에 물어본다(물어보는 것도 비싸다) */
    const drop = (e) => { e.target.vaos = null; known.delete(e.target); };
    function keep(g) {
      let L = g.vaos;
      if (!L) { if (L === undefined) g.addEventListener('dispose', drop); L = g.vaos = []; known.add(g); }
      for (let i = 0; i < L.length; i += 2) if (L[i] === prog) return L[i + 1];
      const v = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
      L.push(prog, v);
      return v;
    }
    R.renderBufferDirect = function (c, sc, g, m, o, grp) {
      const M = o.multi;
      if (M !== undefined && M.on) {
        pick(M, c, m.isMeshDepthMaterial === true); if (M.n === 0) return;
        const q = g.drawRange, a = q.start, b = q.count; q.start = 0; q.count = M.tot; MD = M;
        try { direct(c, sc, g, m, o, grp); } finally { MD = null; q.start = a; q.count = b; }
        return;
      }
      if (F.on && G.warmMs !== undefined && ((c.isPerspectiveCamera === true && o.isMesh === true && tiny(o, g, m, c)) || (o.isInstancedMesh === true && idle(o, m)))) return;
      direct(c, sc, g, m, o, grp);
    };
    function direct(c, sc, g, m, o, grp) {
      if (ok && o.flat === true && m === mat && c === cam && !grp && m.side === side && o.receiveShadow === rs && F.on) {
        const L = g.vaos;
        if (L) for (let i = 0; i < L.length; i += 2) if (L[i] === prog) {
          const ix = g.index, r = g.drawRange, a = Math.max(0, r.start), k = Math.min(ix ? ix.count : g.attributes.position.count, r.start + r.count) - a;
          if (k <= 0) return;
          const n = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? Math.min(g.instanceCount, g._maxInstanceCount === undefined ? Infinity : g._maxInstanceCount) : -1;
          if (n === 0) return;
          gl.bindVertexArray(L[i + 1]); dirty = true;
          if (ix) {
            const b = ix.array.BYTES_PER_ELEMENT, T = b === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
            if (n < 0) gl.drawElements(gl.TRIANGLES, k, T, a * b); else gl.drawElementsInstanced(gl.TRIANGLES, k, T, a * b, n);
          } else if (n < 0) gl.drawArrays(gl.TRIANGLES, a, k); else gl.drawArraysInstanced(gl.TRIANGLES, a, k, n);
          info.calls++; info.triangles += k / 3 * (n < 0 ? 1 : n); F.n++;
          if (live) put(L[i + 1]);
          return;
        }
      }
      if (nRun) right();
      live = false;
      if (dirty) { gl.bindVertexArray(vao); dirty = false; }                 // three.js가 물려 있다고 아는 묶음으로 되돌린 뒤 맡긴다
      K = 0;
      slow.call(R, c, sc, g, m, o, grp);
      const k = K;
      ok = o.flat === true && !grp && o.isMesh === true && m.wireframe !== true;
      if (ok) {
        const q = props.get(m).currentProgram;
        if (q) { mat = m; cam = c; side = m.side; rs = o.receiveShadow; prog = q.program; vao = keep(g); } else ok = false;
      }
      if (camL !== null && c === camL && (ok || k)) {                          // 왼눈: 고정 조각이면 이어지는 것을 모으고, 아니면 바로 오른눈에도 그린다
        U = props.get(m).currentProgram.getUniforms().map; own = o; live = ok;
        if (k) { K = k; put(ok ? vao : null); }
        if (!ok) right();
      }
    }
  });
})();
