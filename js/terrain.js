/* 잿빛 고리 · terrain — 지형 메시. 섬을 240 m 조각으로 나누고, 조각마다 거리에 따라 네 단계 촘촘함(3·6·12·24 m 칸)으로 그린다.
   땅의 겉(벼랑의 지층, 파도가 적시는 모래, 화산의 갈라진 용암, 길의 바퀴 자국, 높은 땅의 재)은 맨 아래 셰이더가 그린다 */
(function () {
  'use strict';
  const G = window.G, C = G.cfg, SIZE = C.SIZE, SEG = C.SEG, N = SEG + 1, half = SIZE / 2, cell = SIZE / SEG;
  G.wetK = G.wetK || { value: 0 };                                          // 비 오는 날 1: 땅과 풀이 젖어 짙어진다(G.setSky가 바꾼다)

  /* 땅 색: 모래 → 풀(이끼색~마른 풀) → 바위. 분화구는 현무암, 다진 땅은 흙 */
  /* 사람이 다녀 풀이 벗겨진 흙길은 밝은 흙빛으로 덮는다(발밑의 풀·자갈이 이 색을 따라간다. 땅 자체의 길은 maskCanvas가 그린다) */
  G.groundRGB = function (x, z, h, slope) {
    const c = baseRGB(x, z, h, slope), k = h < 1.1 ? 0 : G.pathK(x, z);
    return k > 0 ? [G.lerp(c[0], 0.57, k), G.lerp(c[1], 0.5, k), G.lerp(c[2], 0.38, k)] : c;
  };
  const TINT = { pine: [0.8, 0.88, 0.86], marsh: [0.86, 1.0, 0.8], dry: [1.24, 1.08, 0.86], field: [1.06, 1.06, 0.86], meadow: [1, 1, 1] };
  const mix3 = (a, b, k) => { a[0] += (b[0] - a[0]) * k; a[1] += (b[1] - a[1]) * k; a[2] += (b[2] - a[2]) * k; return a; };
  const ROCK = [0.44, 0.415, 0.385], WETROCK = [0.3, 0.29, 0.27], ASH = [0.6, 0.6, 0.6];
  /* 높은 땅에 눈처럼 내려앉은 재 0~1: 34 m쯤부터 쌓이고 가파른 데는 미끄러져 내린다. 풀빛도 이 색을 따라간다 */
  G.ashK = function (x, z, h, slope) {
    if (h < 26) return 0;
    const n = G.fbm(x * 0.021 + 4.4, z * 0.021 + 1.9, 3);
    return G.smooth(G.clamp((h - 34 + (n - 0.5) * 26) / 20, 0, 1)) * G.clamp(1.25 - slope * 1.5, 0, 1);
  };
  function baseRGB(x, z, h, slope, dry) {
    const cl = G.smooth(G.clamp((slope - 0.44) / 0.26, 0, 1));                // 가파를수록 바위가 드러난다
    if (h < 1.1 && !dry) {                                                           // 물 밑과 물가: 깊을수록 짙은 모래, 벼랑 밑은 젖은 바위
      const c = h < 0.15 ? mix3([0.62, 0.57, 0.43], [0.36, 0.4, 0.34], G.clamp(-h / 3.5, 0, 1)) : [0.74, 0.67, 0.5];
      return mix3(c, WETROCK, cl);
    }
    const vd = G.crater(x, z);
    if (vd < 13) return mix3([0.25, 0.19, 0.18], [0.16, 0.13, 0.13], G.clamp((13 - vd) / 9, 0, 1));
    if (vd < 46) { const k = G.clamp((46 - vd) / 30, 0, 1), c = [G.lerp(0.42, 0.25, k), G.lerp(0.4, 0.22, k), G.lerp(0.36, 0.21, k)]; return mix3(c, ASH, G.ashK(x, z, h, slope) * 0.34); }
    const n = G.fbm(x * 0.03 + 2.2, z * 0.03 + 9.1, 3), t = biomeTint(x, z);
    const c = [G.lerp(0.35, 0.56, n) * t[0], G.lerp(0.46, 0.53, n) * t[1], G.lerp(0.26, 0.31, n) * t[2]];
    return mix3(mix3(c, ROCK, cl), ASH, G.ashK(x, z, h, slope) * 0.72);
  }
  /* 풍경(G.biome)마다 다른 풀빛. 경계가 칼로 자른 듯하지 않게 24 m 격자에서 재어 부드럽게 잇는다 */
  const BC = 24, BN = Math.ceil(SIZE / BC) + 2, btint = new Float32Array(BN * BN * 3), bset = new Uint8Array(BN * BN), tOut = [1, 1, 1];
  function btAt(i, j) {
    const k = j * BN + i;
    if (!bset[k]) { bset[k] = 1; const c = TINT[G.biome(-half + i * BC, -half + j * BC)] || TINT.meadow; btint[k * 3] = c[0]; btint[k * 3 + 1] = c[1]; btint[k * 3 + 2] = c[2]; }
    return k * 3;
  }
  function biomeTint(x, z) {
    const fx = G.clamp((x + half) / BC, 0, BN - 1.001), fz = G.clamp((z + half) / BC, 0, BN - 1.001), i = fx | 0, j = fz | 0, u = G.smooth(fx - i), v = G.smooth(fz - j);
    const a = btAt(i, j), b = btAt(i + 1, j), c = btAt(i, j + 1), d = btAt(i + 1, j + 1);
    for (let q = 0; q < 3; q++) tOut[q] = (btint[a + q] * (1 - u) + btint[b + q] * u) * (1 - v) + (btint[c + q] * (1 - u) + btint[d + q] * u) * v;
    return tOut;
  }

  /* 무늬 비율 [풀, 흙·모래, 바위]: 가파르거나 분화구면 바위, 물가는 모래. 길과 다진 땅의 흙은 maskCanvas에서 온다 */
  function weights(x, z, h, slope, out, o) {
    const vd = G.crater(x, z);
    let rock = G.clamp((slope - 0.42) / 0.3, 0, 1);
    if (vd < 46) rock = Math.max(rock, G.clamp((46 - vd) / 14, 0, 1));
    const dirt = Math.min(G.ashK(x, z, h, slope) * 0.8, 1 - rock);      // 재가 쌓인 곳은 풀 무늬 대신 고운 흙 무늬. 물가의 모래는 셰이더가 점마다 정한다(먼 조각에서 톱니가 지지 않게)
    out[o] = Math.max(0, 1 - rock - dirt) * 255; out[o + 1] = dirt * 255; out[o + 2] = rock * 255; out[o + 3] = 255;
  }

  /* 땅 덧칠 그림: 섬 전체를 한 장에. 빨강 흙이 드러난 정도(오솔길·다진 땅), 초록 자갈 깐 큰길, 파랑 60~100은 갈아 놓은 밭·180~255는 포장 바닥.
     꼭짓점 색으로 길을 그리면 먼 조각(12 m 칸)에서 길이 끊겨 보여서 따로 그린다. 가장자리는 셰이더가 잡음으로 거칠게 만든다 */
  function maskCanvas() {
    const RES = G.isQuest ? 1024 : 2048, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), k = RES / SIZE, P = (v) => (v + half) * k;
    c.width = c.height = RES; if (G.cheapBlur) G.cheapBlur(g, 1.05 * k);      // CPU에서 그린다: 지도와 풀이 되읽을 때 그래픽 장치를 기다리지 않는다
    g.fillStyle = '#000'; g.fillRect(0, 0, RES, RES);
    g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    for (const p of G.POI) {                                               // 다진 땅
      if (!p.r) continue;
      const x = P(p.x), z = P(p.z);
      if (p.hx) { g.fillStyle = 'rgb(150,0,0)'; g.filter = 'blur(' + (6 * k).toFixed(1) + 'px)'; g.fillRect(x - p.hx * k, z - p.hz * k, p.hx * 2 * k, p.hz * 2 * k); g.filter = 'none'; continue; }
      const R = p.r * 1.32 * k, gr = g.createRadialGradient(x, z, 0, x, z, R);
      gr.addColorStop(0, 'rgb(172,0,0)'); gr.addColorStop(0.62, 'rgb(150,0,0)'); gr.addColorStop(1, 'rgb(0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, z, R, 0, 6.2832); g.fill();
    }
    for (const w of [1.3, 3]) for (const pass of [0, 1]) {                   // 길: 넓고 옅게 한 번, 좁고 짙게 한 번
      g.strokeStyle = w > 2 ? (pass ? 'rgb(90,210,0)' : 'rgb(110,20,0)') : pass ? 'rgb(190,0,0)' : 'rgb(70,0,0)';
      g.lineWidth = Math.max(1.1, (w * 2 + (pass ? -0.4 : 2.6)) * k);
      for (const p of G.PATHS) { if (p.w !== w) continue; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(P(q[0]), P(q[1])) : g.moveTo(P(q[0]), P(q[1])))); g.stroke(); }
    }
    G.emit('groundmask', g, P, k);                                           // 밭·마당·활주로 같은 바닥을 더 그리는 자리: fn(g, 좌표 → 픽셀, 1 m의 픽셀 수)
    const t = new THREE.CanvasTexture(c);
    t.flipY = false; t.anisotropy = G.isQuest ? 2 : 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    G.groundMask = t;
    return t;
  }

  /* ── 조각 ── 꼭짓점은 조각마다 81×81개와 가장자리에서 아래로 내린 치마(단계가 다른 이웃 조각과 맞닿은 틈을 가린다).
     삼각형 목록 하나를 모든 조각이 같이 쓰고, 단계는 그 목록에서 그릴 구간만 바꾼다 */
  const K = 10, CS = SEG / K, V = CS + 1, STEPS = [1, 2, 4, 8], LOD = [], tiles = (G.terrainTiles = []), box = new THREE.Vector3();
  function indexList() {
    const I = [], S0 = V * V, sk = (side, i) => S0 + side * V + i;           // 치마 꼭짓점: 북, 남, 서, 동 순서로 V개씩
    for (const s of STEPS) {
      const from = I.length;
      for (let z = 0; z < CS; z += s) for (let x = 0; x < CS; x += s) {      // heightAt과 같은 대각선으로 나눈다
        const a = z * V + x, b = a + s * V, c = a + s, d = b + s;
        I.push(a, b, c, b, d, c);
      }
      for (let i = 0; i < CS; i += s) {
        const n0 = i, n1 = i + s, s0 = CS * V + i, s1 = s0 + s, w0 = i * V, w1 = (i + s) * V, e0 = w0 + CS, e1 = w1 + CS;
        I.push(n0, n1, sk(0, i), n1, sk(0, i + s), sk(0, i), s1, s0, sk(1, i), s1, sk(1, i), sk(1, i + s));
        I.push(w1, w0, sk(2, i), w1, sk(2, i), sk(2, i + s), e0, e1, sk(3, i), e1, sk(3, i + s), sk(3, i));
      }
      LOD.push([from, I.length - from]);
    }
    return new THREE.BufferAttribute(new Uint16Array(I), 1);
  }

  G.initWorld = function () {
    G.env.build();                                                          // 물가까지의 거리·길 자국 지도와 무늬(env2.js)
    const hg = G.hgrid, index = indexList(), hAt = (ix, iz) => hg[(iz < 0 ? 0 : iz > SEG ? SEG : iz) * N + (ix < 0 ? 0 : ix > SEG ? SEG : ix)];
    const mat = groundMaterial();
    G.terrain = new THREE.Group();
    G.terrainMat = mat;                                                     // (묶음에 material을 달면 셰이더 미리 만들기가 모양 없는 물체로 여겨 넘어진다)
    const total = V * V + V * 4;
    for (let kz = 0; kz < K; kz++) for (let kx = 0; kx < K; kx++) {
      let y0 = 1e9, y1 = -1e9;
      for (let iz = 0; iz <= CS; iz++) for (let ix = 0; ix <= CS; ix++) { const h = hg[(kz * CS + iz) * N + kx * CS + ix]; if (h < y0) y0 = h; if (h > y1) y1 = h; }
      if (y1 < -4.5) continue;                                              // 깊은 바다 밑은 그리지 않는다
      const pos = new Float32Array(total * 3), col = new Float32Array(total * 3), nor = new Int8Array(total * 4), tw = new Uint8Array(total * 4);
      const put = (i, ix, iz, drop) => {
        const x = -half + ix * cell, z = -half + iz * cell, h = hAt(ix, iz), dx = (hAt(ix + 1, iz) - hAt(ix - 1, iz)) / (2 * cell), dz = (hAt(ix, iz + 1) - hAt(ix, iz - 1)) / (2 * cell);
        const c = baseRGB(x, z, h, Math.hypot(dx, dz), true), l = 126 / Math.sqrt(1 + dx * dx + dz * dz);
        pos[i * 3] = x; pos[i * 3 + 1] = h - drop; pos[i * 3 + 2] = z;
        col[i * 3] = G.lin(Math.min(1, c[0])); col[i * 3 + 1] = G.lin(Math.min(1, c[1])); col[i * 3 + 2] = G.lin(Math.min(1, c[2]));
        nor[i * 4] = -dx * l; nor[i * 4 + 1] = l; nor[i * 4 + 2] = -dz * l;
        weights(x, z, h, Math.hypot(dx, dz), tw, i * 4);
      };
      const copy = (to, from) => { for (let q = 0; q < 3; q++) { pos[to * 3 + q] = pos[from * 3 + q]; col[to * 3 + q] = col[from * 3 + q]; } for (let q = 0; q < 4; q++) { nor[to * 4 + q] = nor[from * 4 + q]; tw[to * 4 + q] = tw[from * 4 + q]; } pos[to * 3 + 1] -= 7; };
      for (let iz = 0; iz <= CS; iz++) for (let ix = 0; ix <= CS; ix++) put(iz * V + ix, kx * CS + ix, kz * CS + iz, 0);
      const S0 = V * V;
      for (let i = 0; i <= CS; i++) { copy(S0 + i, i); copy(S0 + V + i, CS * V + i); copy(S0 + V * 2 + i, i * V); copy(S0 + V * 3 + i, i * V + CS); }
      const g = new THREE.BufferGeometry(), W = CS * cell, cx = -half + (kx + 0.5) * W, cz = -half + (kz + 0.5) * W;
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('tw', new THREE.BufferAttribute(tw, 4, true)); g.setIndex(index);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, (y0 + y1) / 2, cz), Math.hypot(W / 2, W / 2, (y1 - y0) / 2) + 1);
      g.boundingBox = new THREE.Box3(new THREE.Vector3(cx - W / 2, y0, cz - W / 2), new THREE.Vector3(cx + W / 2, y1, cz + W / 2));
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = m.castShadow = true;                                 // 언덕과 분화구도 그림자를 드리운다
      m.matrixAutoUpdate = false;
      G.terrain.add(m);
      /* 단계마다의 오차: 성긴 칸으로 이었을 때 참높이에서 가장 많이 벗어난 만큼(m). 물길이 흙으로 메워지는 자리는 네 배로 친다 */
      const err = [0, 0, 0, 0];
      for (let l = 1; l < STEPS.length; l++) {
        const s = STEPS[l];
        for (let iz = 0; iz <= CS; iz++) for (let ix = 0; ix <= CS; ix++) {
          const x0 = Math.min(CS - s, ix - (ix % s)), z0 = Math.min(CS - s, iz - (iz % s)), u = (ix - x0) / s, v = (iz - z0) / s;
          if ((u === 0 || u === 1) && (v === 0 || v === 1)) continue;
          const at = (a, b) => hg[(kz * CS + b) * N + kx * CS + a], ha = at(x0, z0), hb = at(x0, z0 + s), hc = at(x0 + s, z0), hd = at(x0 + s, z0 + s), h = at(ix, iz);
          if (h < -5 && ha < -5 && hd < -5) continue;
          const q = u + v <= 1 ? ha + (hc - ha) * u + (hb - ha) * v : hd + (hb - hd) * (1 - u) + (hc - hd) * (1 - v), e = Math.abs(q - h) * (h < 0 && q > -0.2 ? 4 : 1);
          if (e > err[l]) err[l] = e;
        }
      }
      tiles.push({ m: m, g: g, b: g.boundingBox, l: -1, e: err });
    }
    G.scene.add(G.terrain);
  };

  /* 프레임마다: 조각까지의 거리로 촘촘함을 정한다. zoom은 조준경 배율(멀리 확대해 볼 때는 먼 땅도 촘촘하게) */
  const NEAR = G.isQuest ? [30, 120, 330] : [80, 270, 640], EPS = G.isQuest ? 0.02 : 0.0075;      // EPS: 눈에 보이는 오차(높이 차 ÷ 거리)
  G.updateTerrain = function (cam, zoom, far) {
    cam.getWorldPosition(box);
    if (box.y > 45) far = Math.max(far, 900 + Math.min(1, (box.y - 45) / 90) * 2500);      // 비행선·낙하산에서는 공기가 맑아 섬 끝까지 보인다: 먼 땅 조각이 빠져 바다가 비치지 않게
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i], b = t.b, dx = Math.max(b.min.x - box.x, 0, box.x - b.max.x), dy = Math.max(b.min.y - box.y, 0, box.y - b.max.y), dz = Math.max(b.min.z - box.z, 0, box.z - b.max.z);
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz), q = d / zoom;
      t.m.visible = d < far;
      let l = q < NEAR[0] ? 0 : q < NEAR[1] ? 1 : q < NEAR[2] ? 2 : 3;
      while (l > 0 && t.e[l] > q * EPS) l--;                                  // 울퉁불퉁한 조각은 멀어도 촘촘하게
      if (l > t.l && t.l >= 0 && (q < NEAR[l - 1] * 1.08 || t.e[l] > q * EPS * 0.92)) l = t.l;             // 경계에서 왔다 갔다 하지 않게
      if (l !== t.l) { t.l = l; t.g.setDrawRange(LOD[l][0], LOD[l][1]); }
    }
  };

  /* 땅의 겉. 덧칠 그림(gMask)과 섬 지도(eMap: 높이·물가까지·길 옆자리·길까지)를 읽어 한 번에 칠한다.
     HQ(PC)는 바위를 세 방향에서 입히고 결이 도드라지게 빛을 준다. 헤드셋은 가장 많이 보이는 한 방향만 입히고 결은 색으로만 낸다 */
  function groundMaterial() {
    const E = G.env, HQ = E.hq, V = G.VOLCANO, f1 = (v) => v.toFixed(1), EM = f1(E.size), FM = f1(SIZE + SIZE / SEG * 2);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), mask = { value: maskCanvas() };
    const TOP = [
      '#include <common>', 'uniform mediump sampler2DArray texArr;', 'uniform sampler2D gMask;', 'uniform float wetK;', 'uniform vec3 eSk;', 'varying vec3 vTw;', 'uniform vec3 eSun;', 'varying vec3 vEp, vEn;', '#define vTuv vEp.xz', 'uniform vec3 eCam;', '#define cameraPosition eCam', E.GLSL
    ].join('\n');
    const BODY = [
      '#include <color_fragment>',
      '{ vec3 gn = normalize(vEn), gx = dFdx(vEp), gy = dFdy(vEp); float vd = length(vViewPosition);',
      'vec4 em = texture2D(eMap, vTuv / ' + EM + ' + 0.5), n1 = texture2D(eNse, vTuv * 0.0113), n2 = texture2D(eNse, vTuv * 0.083 + 0.3); vec2 ruv = mat2(0.83, 0.56, -0.56, 0.83) * vTuv;',
      /* 멀리서는 같은 무늬가 바둑판처럼 되풀이돼 보인다: 멀어질수록 비스듬히 돌린 큰 무늬로 바꾸고, 아주 멀면 무늬를 옅게 한다 */
      'float far1 = smoothstep(14.0, 90.0, vd), far2 = smoothstep(110.0, 420.0, vd) * 0.82;',
      HQ ? 'vec3 tg = texture(texArr, vec3(vTuv * 0.31, 0.0)).rgb, td = texture(texArr, vec3(vTuv * 0.27, 1.0)).rgb; tg = mix(tg, (texture(texArr, vec3(ruv * 0.061, 0.0)).rgb + texture(texArr, vec3(ruv.y * 0.043, -ruv.x * 0.043, 0.0)).rgb + 0.4) * 0.354, far1 * 0.95); td = mix(td, texture(texArr, vec3(ruv * 0.053, 1.0)).rgb, far1 * 0.85);'      // 먼 풀: 방향이 다른 두 결을 겹쳐 하늘에서 줄무늬가 보이지 않게 한다
        : 'float fq = smoothstep(16.0, 48.0, vd); vec2 hx = mat2(0.83, 0.56, -0.56, 0.83) * gx.xz, hy = mat2(0.83, 0.56, -0.56, 0.83) * gy.xz; vec3 tg = vec3(0.0), td = vec3(0.0); if (fq < 0.99) { tg = textureGrad(texArr, vec3(vTuv * 0.31, 0.0), gx.xz * 0.31, gy.xz * 0.31).rgb; td = textureGrad(texArr, vec3(vTuv * 0.27, 1.0), gx.xz * 0.27, gy.xz * 0.27).rgb; } if (fq > 0.01) { tg = mix(tg, mix(textureGrad(texArr, vec3(ruv * 0.061, 0.0), hx * 0.061, hy * 0.061).rgb, vec3(0.485), 0.35 * far1), fq); td = mix(td, textureGrad(texArr, vec3(ruv * 0.053, 1.0), hx * 0.053, hy * 0.053).rgb, fq); }',
      'td = 0.485 + (td - 0.485) * 0.62 + (' + (HQ ? 'texture2D(eNse, vTuv * 0.61).b' : 'n2.b') + ' - 0.5) * 0.2;',      // 고르게 박힌 자갈 점이 도드라지지 않게 한다
      'tg = mix(tg, vec3(0.485), far2); td = mix(td, vec3(0.485), far2);',
      /* 넓은 얼룩: 백 m와 오백 m 크기로 밝기와 풀빛이 달라진다(마른 자리는 누렇고 기름진 자리는 푸르다) */
      'float nf = texture2D(eNse, ruv * 0.0019).r, macro = 0.72 + 0.34 * n1.r + 0.22 * nf; vec3 hue = mix(vec3(1.16, 1.02, 0.74), vec3(0.84, 0.98, 1.02), smoothstep(0.28, 0.7, nf + (n1.g - 0.5) * 0.35));',
      'vec3 mk = texture2D(gMask, vTuv / ' + f1(SIZE) + ' + 0.5).rgb; float ed = (td.g - 0.5) * 0.9 + (n2.r - 0.5) * 0.7;',      // ed: 가장자리를 거칠게
      'float rock = smoothstep(0.16, 0.72, vTw.z + (n2.r - 0.5) * 0.42 * step(0.02, vTw.z)); vec3 w = vec3(vTw.xy * (1.0 - rock) / max(1.0 - vTw.z, 0.02), rock);',
      'float soil = smoothstep(0.24, 0.62, mk.r + mk.g * 0.6 + ed * 0.42) * (1.0 - rock * 0.7), road = smoothstep(0.3, 0.6, mk.g + ed * 0.22), shine = 0.0;',

      /* ── 바위 ── 벼랑은 옆에서 무늬를 입혀 늘어지지 않고, 높이를 따라 두꺼운 층과 얇은 결이 나란히 지난다 */
      'vec3 tr = vec3(0.485), rc = vec3(1.0);',
      'if (rock > 0.01) { vec3 aw = abs(gn); ' + (HQ ? 'aw = pow(aw, vec3(5.0)); aw /= aw.x + aw.y + aw.z; tr = vec3(0.0);' : 'aw = aw.y > 0.72 ? vec3(0.0, 1.0, 0.0) : aw.x > aw.z ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0); tr = vec3(0.0);'),
      '  if (aw.y > 0.02) tr += aw.y * mix(textureGrad(texArr, vec3(vTuv * 0.19, 2.0), gx.xz * 0.19, gy.xz * 0.19).rgb, textureGrad(texArr, vec3(ruv * 0.043, 2.0), gx.xz * 0.043, gy.xz * 0.043).rgb, far1 * 0.8);',
      HQ ? '  if (aw.x > 0.02) tr += aw.x * mix(textureGrad(texArr, vec3(vEp.zy * 0.19, 2.0), gx.zy * 0.19, gy.zy * 0.19).rgb, textureGrad(texArr, vec3(vEp.zy * 0.05 + 0.4, 2.0), gx.zy * 0.05, gy.zy * 0.05).rgb, far1 * 0.7);'
        : '  if (aw.x > 0.5) tr += textureGrad(texArr, vec3(vEp.zy * 0.15, 2.0), gx.zy * 0.15, gy.zy * 0.15).rgb;',
      HQ ? '  if (aw.z > 0.02) tr += aw.z * mix(textureGrad(texArr, vec3(vEp.xy * 0.19, 2.0), gx.xy * 0.19, gy.xy * 0.19).rgb, textureGrad(texArr, vec3(vEp.xy * 0.05 + 0.4, 2.0), gx.xy * 0.05, gy.xy * 0.05).rgb, far1 * 0.7);'
        : '  if (aw.z > 0.5) tr += textureGrad(texArr, vec3(vEp.xy * 0.15, 2.0), gx.xy * 0.15, gy.xy * 0.15).rgb;',
      '  tr = mix(tr, vec3(0.485), ' + (HQ ? 'far2 * 0.6' : 'smoothstep(18.0, 90.0, vd) * 0.78') + '); float steep = smoothstep(0.93, 0.7, gn.y), sy = vEp.y + (n1.r - 0.5) * 9.0 + (n2.r - 0.5) * 1.1 + dot(vTuv, vec2(0.045, 0.028)), gs = abs(gx.y) + abs(gy.y);',
      '  float b1 = textureGrad(eNse, vec2(0.13, sy * 0.029), vec2(0.0, gs * 0.029), vec2(0.0)).r, b2 = textureGrad(eNse, vec2(0.71, sy * 0.105), vec2(0.0, gs * 0.105), vec2(0.0)).b, bd = smoothstep(0.43, 0.55, b1);',
      '  vec3 lay = mix(vec3(0.66, 0.65, 0.68), vec3(1.34, 1.2, 1.0), bd); lay = mix(lay, vec3(1.3, 0.92, 0.68), smoothstep(0.62, 0.7, b1) * 0.75); lay *= 0.66 + 0.68 * b2;',
      HQ ? '  vec2 jv = (abs(gn.x) > abs(gn.z) ? vEp.zy : vEp.xy) * vec2(0.11, 0.043), jx = (abs(gn.x) > abs(gn.z) ? gx.zy : gx.xy) * vec2(0.11, 0.043), jy = (abs(gn.x) > abs(gn.z) ? gy.zy : gy.xy) * vec2(0.11, 0.043); float jt = 1.0 - smoothstep(0.0, 0.09, textureGrad(eNse, jv, jx, jy).a); lay *= 1.0 - 0.3 * jt * (0.4 + 0.6 * b2);'      // 세로로 갈라진 틈
        : '',
      HQ ? '  if (vd < 90.0) { bool xs = aw.x > aw.z; vec2 q = aw.y > 0.6 ? vTuv : xs ? vEp.zy : vEp.xy, l = normalize((aw.y > 0.6 ? eSun.xz : xs ? eSun.zy : eSun.xy) + 1e-4) * 0.016, a = aw.y > 0.6 ? gx.xz : xs ? gx.zy : gx.xy, b = aw.y > 0.6 ? gy.xz : xs ? gy.zy : gy.xy; float t0 = textureGrad(texArr, vec3(q * 0.19, 2.0), a * 0.19, b * 0.19).g, t1 = textureGrad(texArr, vec3(q * 0.19 + l, 2.0), a * 0.19, b * 0.19).g; tr *= 1.0 + clamp((t0 - t1) * 2.6, -0.4, 0.5) * (1.0 - smoothstep(30.0, 90.0, vd)); }' : '',
      '  rc = mix(vec3(1.0), lay, steep * 0.92); }',

      /* ── 모래톱과 강기슭 ── 물가의 땅은 3 m 높이 지도에서 점마다 정한다(꼭짓점 색에 넣으면 먼 조각에서 톱니처럼 끊긴다). 바다는 밝은 모래, 강과 호수는 좁고 짙은 개흙과 자갈이다 */
      'float inl = 0.0, bank = 0.0; if (em.x < 3.4) { inl = texture2D(eFlow, vTuv / ' + FM + ' + 0.5).b; float hh = em.x + (n2.r - 0.5) * 0.7 + (n1.r - 0.5) * 0.9; inl = smoothstep(0.1, 0.5, inl); bank = (1.0 - smoothstep(mix(1.0, 0.45, inl), mix(1.9, 1.15, inl), hh)) * (1.0 - rock);',
      '  vec3 sand = mix(vec3(0.48, 0.385, 0.205), vec3(0.42, 0.355, 0.215), n1.g), mud = mix(vec3(0.17, 0.135, 0.078), vec3(0.265, 0.225, 0.145), smoothstep(0.35, 0.7, n2.r * 0.6 + n1.b * 0.4)); mud *= 1.0 - 0.35 * step(0.6, n2.g) * step(vd, 60.0);',
      '  vec3 bed = mix(vec3(0.335, 0.285, 0.155), vec3(0.106, 0.132, 0.094), clamp(-em.x / 3.5, 0.0, 1.0)); bed = mix(bed, bed * vec3(0.62, 0.6, 0.5), inl); sand = mix(mix(sand, mud, inl), bed, 1.0 - smoothstep(0.0, 0.3, em.x));',
      '  diffuseColor.rgb = mix(diffuseColor.rgb, sand, bank); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.073, 0.068, 0.06), rock * (1.0 - smoothstep(0.6, 1.4, hh)) * 0.8); w.x *= 1.0 - bank; w.y = mix(w.y, 1.0, bank); hue = mix(hue, vec3(1.0), bank);',
      /* 모래사장: 고운 모래 결과 바람 자국, 조개·자갈이 모인 자리, 밀물이 두고 간 마른 해초 띠 */
      '  float sd = bank * (1.0 - inl) * step(0.0, em.x); if (sd > 0.01) { float nk = 1.0 - smoothstep(20.0, 70.0, vd), rp = sin((-em.y + (n2.r - 0.5) * 2.6 + (n1.r - 0.5) * 7.0) * 11.0), peb = smoothstep(0.5, 0.72, n1.b * 0.5 + n2.g * 0.5);',
      '    vec3 fine = vec3(0.485 + (' + (HQ ? 'texture2D(eNse, vTuv * 0.9).b' : 'n2.g') + ' - 0.5) * 0.16 + (n2.b - 0.5) * 0.12) + rp * 0.03 * nk * smoothstep(0.35, 0.7, n1.r) * smoothstep(0.5, 1.2, em.x); td = mix(td, fine, sd * mix(0.86, 0.15, peb));',
      '    float wr = abs(-em.y - 5.6 - (n1.r - 0.5) * 7.0 - (n2.r - 0.5) * 1.3), wk = smoothstep(0.75, 0.1, wr) * smoothstep(0.46, 0.66, ' + (HQ ? 'texture2D(eNse, vTuv * 0.37 + 0.2).g' : 'n2.g') + ' * 0.6 + n2.b * 0.4) * step(0.35, em.x); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.075, 0.04), wk * sd * 0.75); } }',

      'w.x *= 1.0 - soil; w.y = mix(w.y, 1.0, soil);',
      'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.285, 0.215, 0.12), soil * (1.0 - max(vTw.y, bank) * 0.6));',
      'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.235, 0.215, 0.185), road * 0.85);',
      'diffuseColor.rgb *= (tg * hue * w.x + td * w.y + tr * rc * w.z) * 2.06 * macro;',
      HQ ? 'if (vd < 40.0 && w.y > 0.1) { float t1 = textureGrad(texArr, vec3(vTuv * 0.27 + normalize(eSun.xz) * 0.011, 1.0), gx.xz * 0.27, gy.xz * 0.27).g; diffuseColor.rgb *= 1.0 + clamp((texture(texArr, vec3(vTuv * 0.27, 1.0)).g - t1) * 2.2, -0.3, 0.35) * w.y * (1.0 - smoothstep(14.0, 40.0, vd)); }' : '',

      /* ── 길 ── 바퀴가 다져 놓은 두 줄. 큰길은 두 차선, 오솔길은 한 쌍이고 사이에는 풀이 남는다 */
      'float nr = 1.0 - smoothstep(35.0, 130.0, vd); if (nr > 0.0 && em.w < 4.4 && soil > 0.05) {',
      '  float x = abs(em.z + (n1.r - 0.5) * 0.7 + (n2.b - 0.5) * 0.12), ok = 1.0 - smoothstep(0.35, 0.9, abs(abs(em.z) - em.w)), y = mix(abs(x - 0.74), abs(abs(x - 1.62) - 0.74), road), rt = exp(-y * y * 26.0) * ok * nr * (0.55 + 0.75 * n2.r);',
      '  diffuseColor.rgb *= 1.0 - 0.34 * rt; diffuseColor.rgb *= 1.0 + 0.16 * exp(-pow(y - 0.34, 2.0) * 60.0) * ok * nr; shine += rt * wetK * 0.5;',
      '  float mid = (1.0 - smoothstep(0.16, 0.44, x + (n2.g - 0.5) * 0.3)) * (1.0 - road) * ok * nr; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.11, 0.135, 0.045) * tg * 2.06, mid * 0.6); }',

      /* ── 높은 땅 ── 눈처럼 내려앉은 재. 평평한 데에 두껍고 결마다 얇아진다 */
      'float cd = length(vTuv - vec2(' + f1(V.x) + ', ' + f1(V.z) + ')) / ' + V.s.toFixed(3) + ';',
      'if (vEp.y > 24.0 && cd > 40.0) { float hk = smoothstep(33.0, 56.0, vEp.y + (n1.r - 0.5) * 30.0 + (n2.r - 0.5) * 11.0) * smoothstep(0.76, 0.93, gn.y + (n2.b - 0.5) * 0.12) * (1.0 - 0.8 * max(road, soil)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.335, 0.345) * (0.72 + 0.58 * td.g), hk * 0.82); }',

      /* ── 화산 ── 비탈로 흘러 굳은 검은 용암 줄기, 바람 진 데에 쌓인 재, 분화구 바닥의 달아오른 금 */
      'if (cd < 60.0) { vec2 vq = vTuv - vec2(' + f1(V.x) + ', ' + f1(V.z) + '); float an = atan(vq.y, vq.x) * 0.477465, fl = texture2D(eNse, vec2(an, cd * 0.0035 + 0.2)).r, in1 = smoothstep(9.0, 15.0, cd) * smoothstep(58.0, 36.0, cd);',
      '  float tong = smoothstep(0.555, 0.61, fl + (n2.r - 0.5) * 0.11) * in1, rope = texture2D(eNse, vq * 0.045 + n1.rg * 0.12).g;',
      '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.052, 0.046, 0.045) * (0.45 + 1.1 * rope) * (0.6 + 0.8 * tr.g), tong * 0.9);',
      '  float dr = smoothstep(0.5, 0.74, texture2D(eNse, vec2(an * 5.0, cd * 0.021)).r * 0.55 + n1.g * 0.35 + (gn.x * 0.5 + gn.z * 0.2) * 0.8) * smoothstep(0.7, 0.9, gn.y) * (1.0 - tong) * smoothstep(60.0, 44.0, cd) * smoothstep(7.0, 15.0, cd); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.265, 0.262, 0.262) * (0.7 + 0.6 * td.g), dr * 0.62);',
      '  float heat = smoothstep(10.5, 3.0, cd + (n1.r - 0.5) * 11.0) + tong * smoothstep(24.0, 13.0, cd) * 0.3; if (heat > 0.01) {',
      '    float c1 = texture2D(eNse, vTuv * 0.027 + n2.rb * 0.03).a, c2 = texture2D(eNse, vTuv * 0.071 + 0.31).a, ln = max(1.0 - smoothstep(0.01, 0.07, c1), 0.6 - smoothstep(0.0, 0.06, c2) * 0.6) * smoothstep(0.36, 0.58, n2.r * 0.55 + n1.b * 0.45), gl = 1.0 - smoothstep(0.0, 0.3, c1), pu = 0.72 + 0.28 * sin(eW.y * 0.8 + n1.r * 21.0);',
      '    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.072, 0.07) * (0.35 + 1.3 * rope) * (0.6 + 0.8 * td.g), min(heat, 1.0) * 0.8); totalEmissiveRadiance += (vec3(0.03, 0.006, 0.001) + vec3(2.7, 0.62, 0.06) * ln * ln + vec3(0.2, 0.026, 0.002) * gl) * min(heat, 1.0) * pu * smoothstep(0.3, 0.62, n1.b * 0.4 + heat * 0.6); } }',

      /* 파랑: 0.2~0.4 갈아 놓은 밭(0.9 m 이랑), 0.7~1 포장 바닥(콘크리트 판, 6 m마다 줄눈) */
      // 옆에 포장 바닥이 있으면 밭이 아니라 포장의 가장자리다
      'if (mk.b > 0.02) { vec2 mu = vTuv / ' + SIZE.toFixed(1) + ' + 0.5, me = vec2(1.6 / float(textureSize(gMask, 0).x), 0.0); float nb = max(max(texture2D(gMask, mu + me.xy).b, texture2D(gMask, mu - me.xy).b), max(texture2D(gMask, mu + me.yx).b, texture2D(gMask, mu - me.yx).b));',
      'float fld = smoothstep(0.1, 0.22, mk.b) * (1.0 - smoothstep(0.45, 0.58, mk.b)) * (1.0 - smoothstep(0.42, 0.55, nb)), pav = smoothstep(0.5, 0.6, mk.b + ed * 0.06), nn = 1.0 - smoothstep(30.0, 160.0, vd);',
      'float fur = 0.5 + 0.5 * sin(vTuv.y * 6.9813); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.115, 0.062) * (td * 1.7) * macro * mix(1.0, 0.62 + 0.62 * fur, nn), fld);',
      'vec3 tp = mix(textureGrad(texArr, vec3(vTuv * 0.33, 4.0), gx.xz * 0.33, gy.xz * 0.33).rgb, vec3(0.485), far2); vec2 jq = abs(fract(vTuv / 6.0) - 0.5); float jn = smoothstep(0.488, 0.494, max(jq.x, jq.y)) * nn;',
      'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.265, 0.262, 0.25) * (tp * 2.06) * (0.55 + 0.45 * macro) * (1.0 - 0.45 * jn), pav); shine *= 1.0 - pav; }',

      'float wl = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));',                  // 젖은 흙·바위는 짙고 빛깔이 조금 진해진다
      'diffuseColor.rgb = mix(vec3(wl), diffuseColor.rgb, 1.0 + 0.22 * wetK) * (1.0 - 0.32 * wetK);',

      /* ── 물가 ── 파도가 적시고 물러나는 모래, 마르지 않은 띠, 물속 바닥에 어른거리는 빛 그물 */
      'if (vEp.y < 1.9 && vEp.y > -6.5) { float flat1 = smoothstep(0.6, 0.86, gn.y), wt = (1.0 - smoothstep(0.05, 0.5, vEp.y + (n2.b - 0.5) * 0.36)) * 0.9; vec3 ws = vec3(0.0);',
      '  if (em.y > -7.5 && em.y < 1.5 && inl < 0.95) { ws = envWash(-em.y, vTuv, texture2D(eWav, vTuv / 4.7 + (n2.rb - 0.5) * 0.5).a * 0.6 + texture2D(eWav, ruv / 1.9 + n1.rg * 0.9).a * 0.45) * (1.0 - inl) * (1.0 - smoothstep(1.2, 1.9, vEp.y)); ws.xy *= flat1; wt = max(wt, ws.z * 0.92);',
      '    if (flat1 < 0.95 && vEp.y > -0.4) { float al = dot(vTuv, vec2(0.7, 0.71)), pu = 0.5 + 0.5 * sin(eW.x * 6.2832 + (n1.r - 0.5) * 9.0), hi = 0.1 + 1.7 * pow(texture2D(eNse, vec2(al * 0.021, eW.x * 0.09)).r, 2.0) * pu, lc = texture2D(eWav, vec2(al * 0.3, vEp.y * 0.34 - pu * 0.12)).a; ws.y = max(ws.y, (1.0 - flat1) * (1.0 - inl) * smoothstep(hi, hi - 0.6, vEp.y) * smoothstep(0.42, 0.75, lc + 0.3 * smoothstep(0.35, 0.0, vEp.y)) * 0.8); wt = max(wt, (1.0 - flat1) * (1.0 - smoothstep(0.9, 2.1, vEp.y + (n2.r - 0.5) * 1.2)) * 0.85); } }',
      '  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.5, 0.52), wt * (1.0 - 0.4 * road)); shine = max(shine, max(ws.x, wt * 0.3 * (1.0 - rock * 0.5)));',
      '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.74, 0.73), ws.y * 0.78);',
      HQ ? '  if (vEp.y < -0.03 && vd < 120.0) { float k = texture2D(eWav, vTuv / 3.7 + eO.xy * 1.3).a, q = texture2D(eWav, ruv / 4.9 - eO.yx * 1.6).a, ca = pow(min(k, q), 2.5) * 2.2; diffuseColor.rgb *= 0.82 + ca * exp(vEp.y * 0.8) * (1.0 - smoothstep(40.0, 120.0, vd)); }' : '',
      '}',
      'if (shine > 0.01) { vec3 vv = normalize(cameraPosition - vEp); float fr = min(0.03 + 0.9 * pow(1.0 - max(dot(gn, vv), 0.0), 5.0), 0.42); totalEmissiveRadiance += eSk * fr * min(shine, 1.0) * 0.85; diffuseColor.rgb *= 1.0 - fr * shine * 0.6; }',

      /* 안전 구역의 가장자리와 다음 구역의 점선, 폭풍에 덮인 땅의 재빛 */
      'vec4 rg = envRing(vTuv, vd); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.36))) * vec3(1.14, 0.93, 0.76), rg.a * 0.66); float rl = clamp(max(rg.r, rg.b), 0.0, 1.0); diffuseColor.rgb *= 1.0 - rl; totalEmissiveRadiance = totalEmissiveRadiance * (1.0 - rl) + rg.rgb; }'
    ].join('\n');
    mat.onBeforeCompile = (sh) => {                                          // vTw: 풀·흙·바위 비율(render.js의 젖은 땅 셰이더도 이 이름을 읽는다)
      Object.assign(sh.uniforms, E.U); sh.uniforms.texArr = { value: G.texArr }; sh.uniforms.wetK = G.wetK; sh.uniforms.gMask = mask;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 tw;\nvarying vec3 vTw;\nvarying vec3 vEp, vEn;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTw = tw.xyz;\nvEp = position; vEn = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', TOP).replace('#include <color_fragment>', BODY)
        /* 재의 벽은 멀어도 안개에 다 묻히지 않는다. 벽 앞의 먼 산도 그만큼 재빛을 띠어야 하얗게 오려 낸 것처럼 보이지 않는다. 화산은 조금 더 짙게 남아 어디서나 섬의 가운데를 알려 준다 */
        .replace('#include <fog_fragment>', '#include <fog_fragment>\n#ifdef USE_FOG\n float fd = length(vViewPosition); if (fd > 90.0 && eZ.w > 0.0) { float af = ' + (G.fogGLSL && G.fxU ? 'fxFogK(vFogV.xyz, vFogV.w)' : 'smoothstep(fogNear, fogFar, fd)') + '; gl_FragColor.rgb = mix(gl_FragColor.rgb, pow(vec3(0.25, 0.2, 0.165) * eL, vec3(0.4545)), af * af * (' + (HQ ? '0.14' : '0.2') + ' + 0.2 * (1.0 - smoothstep(48.0, 76.0, length(vEp.xz - vec2(' + f1(V.x) + ', ' + f1(V.z) + ')) / ' + V.s.toFixed(3) + '))) * eZ.w * (1.0 - eW.w) * (1.0 - smoothstep(40.0, 130.0, cameraPosition.y))); }\n#endif');
    };
    return G.cloudify(mat);
  }
})();
