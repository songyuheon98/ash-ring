/* 잿빛 고리 · flora5 — 나무와 풀 그리기. 48 m 칸에 나눠 담아 두고 프레임마다 거리로 가까운·중간·먼 모습을 고른다.
   아주 먼 것은 시작할 때 24방향에서 찍어 둔 사진 한 장짜리 판(삼각형 둘)으로 그린다. 판은 섬을 열여섯 조각으로 나눈 고정 목록이라 프레임마다 옮겨 담을 것이 없다 */
(function () {
  'use strict';
  const G = window.G, Q = !!G.isQuest, CC = 48, HALF = G.cfg.SIZE / 2, CW = Math.ceil(G.cfg.SIZE / CC), SH = Q ? 46 : 58;
  /* 거리 등급마다 띠: [가까운→중간 시작, 끝, 중간→먼 시작, 끝, 그리는 끝]. low 단계가 없고 사진판도 없는 것은 중간 모습이 끝까지 간다 */
  const DIST = Q ? { tree: [23, 24.6, 62, 68, 1e4], small: [15, 17, 40, 45, 190], low: [14, 16, 90, 90, 90], hedge: [16, 18, 260, 260, 260], log: [15, 17, 110, 110, 110], rock: [14, 16, 60, 66, 260] }
    : { tree: [53, 57, 150, 162, 1e4], small: [30, 34, 88, 97, 420], low: [26, 30, 170, 170, 170], hedge: [30, 34, 460, 460, 460], log: [30, 34, 190, 190, 190], rock: [32, 36, 120, 130, 460] };
  let shapes = null, order = [], cells = null, built = false, home = null, lodK = 1, imps = [], impU = null;
  const stats = (G.floraStats = { near: 0, mid: 0, low: 0, shadow: 0, far: 0, tris: 0, calls: 0, n: {} });

  /* 하나 심기: id 모양, s 크기, rot 방향, sy 키 늘임, hue 빛깔 치우침(+ 누렇게, − 푸르게), k 밝기 */
  G.floraAdd = function (id, x, y, z, s, rot, sy, hue, k) {
    if (!shapes) { shapes = G.floraShapes(); for (const q in shapes) { shapes[q].d = []; order.push(shapes[q]); } }
    const S = shapes[id]; S.d.push(x, y, z, s, rot, sy === undefined ? 1 : sy, hue || 0, k === undefined ? 1 : k);
    return S;
  };
  G.floraShape = (id) => shapes[id];

  /* ── 먼 모습 사진 ── 모양마다 한 줄: 여덟 방향 × 올려본 높이 셋(옆, 비스듬히 위, 거의 위). 판 하나를 그릴 때 보는 방향과 가장 가까운 칸을 고른다 */
  const AZ = 8, ELS = [0.1, 0.56, 1.12], COLS = AZ * ELS.length;
  /* 멀리서 뭉쳐 보일 때의 빛깔 다듬기: 붉은 꽃이 잎과 섞여 갈색으로 보이거나 줄기만 도드라지는 것을 막는다 */
  const TONE = { camellia: [0.62, 1.2, 0.95], bush3: [0.6, 1.2, 0.95], reed: [0.98, 1.06, 1.3], broad1: [0.94, 1.05, 0.98], broad2: [0.94, 1.05, 0.98], broad3: [0.94, 1.05, 0.98], mandarin: [0.9, 1.06, 0.95] };
  function bake(list) {
    const cw = Q ? 48 : 64, ch = cw * 2, W = COLS * cw, H = list.length * ch, rt = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: true });
    list.forEach((s, row) => { s.row = row; s.hw = s.R; s.hh = s.H * 0.53; s.cy = s.H * 0.5; });
    G.floraLater(() => { const T0 = performance.now(); shoot(list, rt); stats.bakeMs = Math.round(performance.now() - T0); });
    G.on('ctxback', () => shoot(list, rt));                    // 그래픽 장치가 화면을 잃었다 돌아오면(fastdraw.js) 한 번 찍어 둔 사진도 사라져 있다
    return rt.texture;
  }
  function shoot(list, rt) {
    const scene = new THREE.Scene(), cam = new THREE.Camera(), fr = [];
    ELS.forEach((e, j) => { for (let i = 0; i < AZ; i++) fr.push(Math.cos(e) * Math.cos((i / AZ) * Math.PI * 2), Math.sin(e), Math.cos(e) * Math.sin((i / AZ) * Math.PI * 2), j * AZ + i); });
    const fa = new THREE.InstancedBufferAttribute(new Float32Array(fr), 4);
    list.forEach((s, row) => {
      const g = new THREE.InstancedBufferGeometry(), src = s.near;
      for (const k of ['position', 'uv', 'aC', 'aW']) g.setAttribute(k, src.attributes[k]);
      g.setIndex(src.index); g.setAttribute('fr', fa); g.instanceCount = COLS;
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        side: THREE.DoubleSide, uniforms: { map: { value: G.leafTex }, sh: { value: new THREE.Vector4(s.hw, s.hh, s.cy, row) }, grid: { value: new THREE.Vector2(COLS, list.length) }, tone: { value: new THREE.Vector4(...(TONE[s.id] || [1, 1, 1]), s.id === 'pale' || s.id.slice(0, 4) === 'dead' ? 1 : s.id.slice(0, 4) === 'pine' ? 0.46 : 0.62) } },
        vertexShader: 'attribute vec4 fr, aC, aW;\nuniform vec4 sh;\nuniform vec2 grid;\nvarying vec2 vUv, vP;\nvarying vec4 vC;\nvoid main() {\nvec3 D = fr.xyz, R = normalize(vec3(D.z, 0.0, -D.x)), U = cross(D, R), p = position - vec3(0.0, sh.z, 0.0);\n' +
          'vP = vec2(dot(p, R) / sh.x, dot(p, U) / sh.y); vUv = uv; vC = vec4(aC.rgb * 2.0, aW.w);\ngl_Position = vec4((fr.w + 0.5 + vP.x * 0.47) / grid.x * 2.0 - 1.0, (sh.w + 0.5 + vP.y * 0.48) / grid.y * 2.0 - 1.0, -dot(p, D) / 24.0, 1.0);\n}',
        fragmentShader: 'uniform sampler2D map;\nuniform vec4 tone;\nvarying vec2 vUv, vP;\nvarying vec4 vC;\nvoid main() {\nvec4 t = texture2D(map, vUv);\nif (abs(vP.x) > 1.05 || abs(vP.y) > 1.03 || (vC.a > 0.01 && t.a < 0.36)) discard;\ngl_FragColor = vec4(sqrt(t.rgb * vC.rgb * (vC.a > 0.01 ? tone.rgb : tone.aaa)), 1.0);\n}'
      }));
      m.frustumCulled = false; m.renderOrder = 1;
      /* 빈 자리는 이 나무의 평균 빛깔로(투명하게) 채워 둔다: 작게 줄여 볼 때 가장자리에 엉뚱한 색이 배어 나오지 않게 */
      const mean = G.leafTex.means[s.tile === undefined ? 4 : s.tile].map((v, i) => Math.min(255, v * Math.sqrt((TONE[s.id] || [1, 1, 1])[i]))), q = new THREE.PlaneGeometry(2, 2 / list.length); q.translate(0, ((row + 0.5) / list.length) * 2 - 1, 0);
      const b = new THREE.Mesh(q, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { c: { value: new THREE.Vector3(G.lin(mean[0] / 255) * 0.8, G.lin(mean[1] / 255) * 0.8, G.lin(mean[2] / 255) * 0.8) } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform vec3 c;\nvoid main() { gl_FragColor = vec4(sqrt(c), 0.0); }' }));
      b.frustumCulled = false; b.renderOrder = 0;
      scene.add(b, m);
    });
    const r = G.renderer, sm = r.shadowMap.enabled, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), prt = r.getRenderTarget(), xr = r.xr.enabled; r.shadowMap.enabled = false; r.xr.enabled = false;
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, cam); r.setRenderTarget(prt); r.xr.enabled = xr; r.shadowMap.enabled = sm; r.setClearColor(cc, ca);
    scene.traverse((o) => { if (o.material) o.material.dispose(); });
  }
  function impostorMat(n) {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide, alphaToCoverage: true });
    mat.defines = { FL_IMP: 1, FL_N: n };
    mat.map = impU.map.value;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uEye = G.floraU.eye; sh.uniforms.uFar = G.floraU.far; sh.uniforms.uS = impU.s; sh.uniforms.uD = impU.d; sh.uniforms.wetK = G.wetK;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 iA;\nattribute vec4 iB;\nattribute float iR;\nuniform vec4 uEye;\nuniform float uFar;\nuniform vec4 uS[FL_N];\nuniform vec4 uD[FL_N];\nvarying vec2 vQ;\nvarying vec2 vIu;\nvarying vec3 vTint;\nvarying float vLeaf;')
        .replace('#include <beginnormal_vertex>', [
          'int si = int(iR + 0.5); vec4 sz = uS[si], sd = uD[si];',
          'vec3 ic = iA.xyz + vec3(0.0, sz.z * iA.w * iB.y, 0.0), iv = uEye.xyz - ic; float idl = length(iv), ed = distance(iA.xyz, uEye.xyz) * uEye.w; iv /= idl;',
          'vec3 ir = normalize(vec3(iv.z + 1e-4, 0.0, -iv.x)), iu = cross(iv, ir);',
          'float fe = iv.y < 0.324 ? 0.0 : iv.y < 0.744 ? 1.0 : 2.0, ca = cos(iB.x), sa = sin(iB.x), az = atan(iv.z * ca + iv.x * sa, iv.x * ca - iv.z * sa);',
          'float fc = mod(floor(az / 6.2831853 * ' + AZ + '.0 + 0.5), ' + AZ + '.0) + fe * ' + AZ + '.0;',
          'float grow = 1.0 - smoothstep(sd.z * 0.8, sd.z, ed);',                                           // 덤불처럼 작은 것은 끝에서 줄어들며 사라진다
          'if (ed < sd.x || ed > min(sd.z, uFar)) grow = 0.0;',
          'vec3 objectNormal = ir * position.x * 0.95 + iu * position.y * 0.75 + iv * 0.5 + vec3(0.0, 0.42, 0.0);'
        ].join('\n'))
        .replace('#include <begin_vertex>', 'vec3 transformed = ic + (ir * position.x * sz.x * iA.w + iu * position.y * sz.y * iA.w * iB.y) * grow + iv * min(idl * 0.4, sz.x * iA.w * 0.45);\n' +
          'vQ = vec2(clamp((ed - sd.x) / (sd.y - sd.x), 0.0, 1.0), -1.0); vIu = vec2((fc + 0.5 + position.x * 0.47) / ' + COLS + '.0, (iR + 0.5 + position.y * 0.48) / float(FL_N)); vLeaf = 1.0;\n' +
          'vTint = iB.w * vec3(1.0 + iB.z * 0.55, 1.0 + iB.z * 0.12, 1.0 - iB.z * 0.4);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float wetK;\nvarying vec2 vQ;\nvarying vec2 vIu;\nvarying vec3 vTint;\nvarying float vLeaf;')
        .replace('#include <map_fragment>', G.FLORA_DITHER + 'vec4 tx = texture2D(map, vIu);\nfloat al = clamp((tx.a - 0.36) / max(fwidth(tx.a), 0.05) + 0.5, 0.0, 1.0);\nif (al < 0.3) discard;\ndiffuseColor.rgb *= tx.rgb * tx.rgb * vTint * (1.0 - 0.2 * wetK);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(vNormal); geometryNormal = normal;')
        .replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + G.LEAF_LIGHT)
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = al;');
    };
    return G.cloudify(mat);
  }

  /* 심기가 모두 끝나면 한 번: 칸에 나눠 담고 그릴 물체를 만든다 */
  G.floraBuild = function () {
    if (!shapes) return;
    const list = order.filter((s) => s.d.length), scene = G.scene, mats = {}, depth = G.floraDepth(false), depthR = G.floraDepth(true);
    cells = new Array(CW * CW).fill(null);
    list.forEach((s, si) => {
      const D = s.d, n = D.length / 8, key = new Int32Array(n), idx = new Uint32Array(n), out = new Float32Array(D.length);
      for (let i = 0; i < n; i++) { key[i] = G.clamp(Math.floor((D[i * 8 + 2] + HALF) / CC), 0, CW - 1) * CW + G.clamp(Math.floor((D[i * 8] + HALF) / CC), 0, CW - 1); idx[i] = i; }
      idx.sort((a, b) => key[a] - key[b] || a - b);
      for (let i = 0; i < n; i++) for (let q = 0, a = idx[i] * 8; q < 8; q++) out[i * 8 + q] = D[a + q];
      s.d = null; s.a = out; s.n = n; s.b = DIST[s.cls]; s.rad = Math.max(s.R, s.H * 0.62);
      for (let i = 0; i < n;) {
        const k = key[idx[i]]; let j = i;
        const c = cells[k] || (cells[k] = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9, L: [] });
        for (; j < n && key[idx[j]] === k; j++) {
          const x = out[j * 8], y = out[j * 8 + 1], z = out[j * 8 + 2], r = s.rad * out[j * 8 + 3], h = s.H * out[j * 8 + 3] * out[j * 8 + 5];
          if (x - r < c.x0) c.x0 = x - r; if (x + r > c.x1) c.x1 = x + r; if (z - r < c.z0) c.z0 = z - r; if (z + r > c.z1) c.z1 = z + r; if (y - 0.5 < c.y0) c.y0 = y - 0.5; if (y + h > c.y1) c.y1 = y + h;
        }
        c.L.push(si, i, j); i = j;
      }
      /* 등급·단계마다 재질 하나(띠 거리만 다르고 셰이더는 같이 쓴다) */
      const mat = (lv, b) => { const k = s.cls + lv; if (!mats[k]) { mats[k] = G.floraMat(!!s.rock); mats[k].band.value.set(b[0], b[1], b[2], b[3]); } return mats[k]; };
      const mk = (geo, m, cap, cast) => {
        const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.tris = geo.tris;
        const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * 8), 8, 1); buf.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.instanceCount = 0;
        const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.receiveShadow = !cast; o.castShadow = cast;
        if (cast) { o.customDepthMaterial = s.rock ? depthR : depth; let n0 = 0; o.onBeforeRender = () => { n0 = g.instanceCount; g.instanceCount = 0; }; o.onAfterRender = () => { g.instanceCount = n0; }; }     // 그림자만 드리운다: 화면을 그릴 때는 0개로 줄였다가 되돌린다
        scene.add(o);
        return { m: o, g: g, buf: buf, A: buf.array, cap: cap, k: 0 };
      };
      const b = s.b, imp = !s.rock && (s.cls === 'tree' || s.cls === 'small'), last = !imp && !s.low;
      s.near.tris = s.near.index.count / 3; s.mid.tris = s.mid.index.count / 3; if (s.low) s.low.tris = s.low.index.count / 3;
      s.lv = [mk(s.near, mat(0, [0, 0, b[0], b[1]]), Math.min(n, 900), false), mk(s.mid, mat(1, [b[0], b[1], last ? b[2] * 0.88 : b[2], last ? b[2] : b[3]]), Math.min(n, 5000), false), s.low ? mk(s.low, mat(2, [b[2], b[3], b[4] * 0.9, b[4]]), Math.min(n, 3000), false) : null];
      s.sh = s.cls === 'low' ? null : mk(s.mid, mat(1), Math.min(n, 900), true);
      s.imp = imp; s.end = last ? b[2] : s.low ? b[4] : b[3];
      if (s.cls !== 'low') s.lv[0].m.receiveShadow = true;
    });
    shapes.list = list;
    /* 먼 모습: 모든 모양이 사진 한 장과 재질 하나를 같이 쓴다 */
    const far = list.filter((s) => s.imp);
    if (far.length) {
      const tex = bake(far);
      impU = { map: { value: tex }, s: { value: far.map((s) => new THREE.Vector4(s.hw, s.hh, s.cy, 0)) }, d: { value: far.map((s) => new THREE.Vector4(s.b[2], s.b[3], s.b[4], 0)) } }; G.floraImpU = impU;
      const mat = impostorMat(far.length), TN = 4, bins = Array.from({ length: TN * TN }, () => []), quad = new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3), qi = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);
      far.forEach((s) => { for (let i = 0; i < s.n; i++) bins[G.clamp(Math.floor((s.a[i * 8 + 2] / 2000 + 0.5) * TN), 0, TN - 1) * TN + G.clamp(Math.floor((s.a[i * 8] / 2000 + 0.5) * TN), 0, TN - 1)].push(s, i); });
      for (const B of bins) {
        const n = B.length / 2; if (!n) continue;
        const A = new Float32Array(n * 8), R = new Float32Array(n), box = new THREE.Box3(); let v = new THREE.Vector3();
        for (let i = 0; i < n; i++) { const s = B[i * 2], a = B[i * 2 + 1] * 8; for (let q = 0; q < 8; q++) A[i * 8 + q] = s.a[a + q]; R[i] = s.row; box.expandByPoint(v.set(A[i * 8], A[i * 8 + 1] + 5, A[i * 8 + 2])); }
        const g = new THREE.InstancedBufferGeometry(), buf = new THREE.InstancedInterleavedBuffer(A, 8, 1);
        g.setAttribute('position', quad); g.setIndex(qi); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4)); g.setAttribute('iR', new THREE.InstancedBufferAttribute(R, 1)); g.instanceCount = n;
        g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 14;
        const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.receiveShadow = false; scene.add(m); imps.push(m);
      }
    }
    built = true; home = G.camera;
  };

  /* ── 추리기 ── 프레임마다 이번 시야로 */
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), cp = new THREE.Vector3(), P6 = new Float32Array(24);
  function inView(x, y, z, r) {
    let all = 1;
    for (let i = 0; i < 24; i += 4) { const d = P6[i] * x + P6[i + 1] * y + P6[i + 2] * z + P6[i + 3]; if (d < -r) return -1; if (d < r) all = 0; }
    return all;
  }
  function put(q, a, i) { if (q.k >= q.cap) return; const A = q.A, o = q.k++ * 8; i *= 8; A[o] = a[i]; A[o + 1] = a[i + 1]; A[o + 2] = a[i + 2]; A[o + 3] = a[i + 3]; A[o + 4] = a[i + 4]; A[o + 5] = a[i + 5]; A[o + 6] = a[i + 6]; A[o + 7] = a[i + 7]; }
  function flush(q, tag) {
    const n = q.k; q.g.instanceCount = n; q.m.visible = n > 0; q.k = 0;
    if (n) { q.buf.updateRange.offset = 0; q.buf.updateRange.count = n * 8; q.buf.needsUpdate = true; stats[tag] += n * q.g.tris; stats.calls++; }
  }
  G.cullFlora = function (cam) {
    if (!built) return;
    G.floraWork(cam === home ? 8 : 1e9);                      // 미뤄 둔 잎 그림 칠하기와 먼 나무 사진 찍기(첫 스무 프레임쯤). 시험용 카메라면 그 자리에서 다 끝낸다
    cam.getWorldPosition(cp);
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    for (let i = 0; i < 6; i++) { const p = fr.planes[i]; P6[i * 4] = p.normal.x; P6[i * 4 + 1] = p.normal.y; P6[i * 4 + 2] = p.normal.z; P6[i * 4 + 3] = p.constant; }
    const zoom = G.renderer.xr.isPresenting ? 1 : G.clamp(0.7265 / Math.tan((cam.fov * Math.PI) / 360), 1, 3.2), iz = (lodK += ((G.q ? G.q.plant || 1 : 1) - lodK) * 0.04) / zoom, fog = G.scene.fog.far + 8, list = shapes.list;      // 확대해서 보면 그만큼 먼 것도 자세히
    G.floraU.eye.value.set(cp.x, cp.y, cp.z, iz); G.floraU.far.value = fog;
    stats.near = stats.mid = stats.low = stats.shadow = stats.calls = 0;
    const R = Math.min(fog, 460 * zoom), c0 = Math.max(0, Math.floor((cp.x - R + HALF) / CC)), c1 = Math.min(CW - 1, Math.floor((cp.x + R + HALF) / CC)), r1 = Math.min(CW - 1, Math.floor((cp.z + R + HALF) / CC));
    for (let r = Math.max(0, Math.floor((cp.z - R + HALF) / CC)); r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const C = cells[r * CW + c];
      if (!C) continue;
      const dx = Math.max(C.x0 - cp.x, 0, cp.x - C.x1), dy = Math.max(C.y0 - cp.y, 0, cp.y - C.y1), dz = Math.max(C.z0 - cp.z, 0, cp.z - C.z1), cd = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (cd > R) continue;
      const mx = (C.x0 + C.x1) / 2, my = (C.y0 + C.y1) / 2, mz = (C.z0 + C.z1) / 2, v = inView(mx, my, mz, Math.hypot(C.x1 - mx, C.y1 - my, C.z1 - mz)), sh = cd < SH;
      if (v < 0 && !sh) continue;
      const E = cd * iz, L = C.L;
      for (let q = 0; q < L.length; q += 3) {
        const s = list[L[q]], b = s.b, end = s.end;
        if (E > end && !sh) continue;
        const a = s.a, lv = s.lv, low = lv[2], rd = s.rad;
        for (let i = L[q + 1], e = L[q + 2]; i < e; i++) {
          const o = i * 8, x = a[o] - cp.x, y = a[o + 1] - cp.y, z = a[o + 2] - cp.z, d = Math.sqrt(x * x + y * y + z * z), ed = d * iz;
          if (d < SH && s.sh) { const k = s.sh.k; put(s.sh, a, i); if (d > SH - 14 && s.sh.k > k) { const g = (SH - d) / 14; s.sh.A[k * 8 + 3] *= 0.12 + 0.88 * g * (2 - g); } }      // 그림자는 14 m에 걸쳐 자라난다(다가갈 때 나무 한 그루가 한 프레임에 어두워지지 않게)
          if (ed > end || d > fog) continue;
          if (v !== 1 && d > 6) { const S = a[o + 3]; if (inView(a[o], a[o + 1] + rd * S * 0.7, a[o + 2], rd * S * 1.15) < 0) continue; }
          if (ed < b[1]) put(lv[0], a, i);
          if (ed >= b[0] && (ed < b[3] || !low)) put(lv[1], a, i);
          if (low && ed >= b[2]) put(low, a, i);
        }
      }
    }
    for (let i = 0; i < list.length; i++) { const s = list[i]; flush(s.lv[0], 'near'); flush(s.lv[1], 'mid'); if (s.lv[2]) flush(s.lv[2], 'low'); if (s.sh) flush(s.sh, 'shadow'); }
    stats.far = 0; for (const m of imps) stats.far += m.geometry.instanceCount * 2;
    if (G.cullGrass) G.cullGrass(cp, inView, fog);
    stats.tris = stats.near + stats.mid + stats.low;
  };
  G.floraCounts = function () { const o = {}; if (shapes && shapes.list) for (const s of shapes.list) o[s.id] = [s.n, s.near.index.count / 3, s.mid.index.count / 3]; return o; };
  G.floraImps = imps;
})();
