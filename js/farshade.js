/* 잿빛 고리 · farshade — 먼 그림자. 그림자 그림(render.js)은 내 둘레(PC 88 m, 헤드셋 50 m)만 덮어서, 그 밖의 집과 나무는 땅에 떠 보이고 산도 그늘이 없었다.
   섬 전체를 위에서 본 한 장(shade)에 '이 자리에서 그늘이 지는 높이'를 구워 둔다: 해 쪽으로 걸어가며 (가로막은 것의 높이 - 걸은 거리 × 해의 기울기)의 가장 큰 값.
   어떤 점이든 그 높이보다 낮으면 그늘이다. 그래서 땅뿐 아니라 먼 집의 벽, 나무, 사람에게도 한 번 읽는 것으로 들어맞는다.
   R 칸: 땅만(산그늘. 가까운 데에도 쓴다), G 칸: 집과 나무까지(그림자 그림이 끝나는 데서 이어받는다). 높이에는 LIFT를 더해 둔다.
   해가 0.6도 넘게 움직이면 몇 줄씩 나눠 다시 굽는다(한 프레임 0.2 ms쯤). G.farShade.k: 세기(0 끔), bake(): 지금 한 번에
   B 칸: 하늘 트임 — 땅에 서서 하늘이 얼마나 보이는가(들판 1, 담 밑 0.55, 좁은 골목 0.2). 하늘빛에 곱해서 골목·담 밑·숲속·절벽 밑이 어둑해지고 물건이 땅에 붙어 보인다.
   A 칸: 그 자리 땅의 높이(위로 올라갈수록 다시 밝아진다). 이 둘은 시작할 때 한 번만 잰다. G.farShade.sky: 세기(0 끔). 지붕 아래는 inlight.js가 맡는다(fsO로 되돌린다) */
(function () {
  'use strict';
  const G = window.G, Q = G.isQuest, SIZE = G.cfg.SIZE, HALF = SIZE / 2, SEG = G.cfg.SEG, GN = SEG + 1, N = Q ? 1024 : 2048, CELL = SIZE / N, LIFT = 64, LV = 4, V3 = THREE.Vector3;
  const X = new Float32Array(4), Y = new Float32Array(4), P = new Float32Array([1 / SIZE, 0, 0.7, 1.7]), K = new Float32Array(2);      // P: 섬 크기의 역수, 세기, 봐주는 높이(m), 벽에서 물러나 읽는 거리(m). K: 하늘 트임의 세기
  const F = (G.farShade = { k: 1, sky: 0.65, bakes: 0, objs: 0, ms: 0, ok: false, off: false });
  const target = (format, mip) => new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, format: format, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: !!mip });
  const rt = target(THREE.RGBAFormat, true);
  F.rt = rt; rt.texture.clone = () => rt.texture;              // 재질마다 값 자리를 베낄 때 그림까지 새로 만들지 않게

  (function patch() {
    const C = THREE.ShaderChunk, a = 'getDirectionalLightInfo( directionalLight, geometry, directLight );';
    if (C.lights_fragment_begin.indexOf(a) < 0) { console.warn('farshade: 셰이더 조각이 끼워지지 않았다'); F.off = true; return; }
    C.lights_pars_begin = [
      '#define FS_SKY',
      'uniform highp sampler2D fsT; uniform vec4 fsX, fsY, fsP; uniform vec2 fsQ; float fsO = 1.0;',      // fsO: 이 점에서 하늘이 트인 몫
      'float farShade(vec3 vp, vec3 vn) {',
      '  if (fsP.y + fsQ.x <= 0.0) return 1.0;',
      '  mat3 m = mat3(viewMatrix); vec3 p = (vp - viewMatrix[3].xyz) * m; if (p.y < -60.0) return 1.0;',      // 섬 밑 깊은 곳의 대기실
      '  float d = length(vp); vec4 s = textureLod(fsT, (p.xz + (vn * m).xz * fsP.w) * fsP.x + 0.5, clamp(log2(d * 0.004), 0.0, 4.0)) - vec4(' + LIFT.toFixed(1) + ', ' + LIFT.toFixed(1) + ', 0.0, ' + LIFT.toFixed(1) + ');',      // 먼 데서는 작은 그림으로 읽어 자글거리지 않게
      '  float k = clamp((p.y - s.a) / mix(14.0, 3.0, s.b), 0.0, 1.0); fsO = mix(1.0, mix(s.b, 1.0, k * (2.0 - k)), fsQ.x);',
      '  vec2 q = abs(vec2(dot(fsX.xyz, p) + fsX.w, dot(fsY.xyz, p) + fsY.w));',                               // 그림자 그림에서의 자리(0.5가 가장자리)
      '  float f = smoothstep(0.4, 0.5, max(q.x, q.y)), b = fsP.z + d * 0.004;',                               // 먼 땅은 성긴 그물이라 높이가 조금 다르다
      '  return 1.0 - fsP.y * smoothstep(b, b + 1.6, mix(s.r, s.g, f) - p.y);',
      '}', ''].join('\n') + C.lights_pars_begin;
    C.lights_fragment_begin = C.lights_fragment_begin.replace(a, a + '\n\t\tdirectLight.color *= farShade( geometry.position, geometry.normal );');
    const il = '\tinLight( geometry.position,', ir = '#if defined( RE_IndirectSpecular )';      // 하늘빛에 곱하는 줄은 등불 빛(inlight.js)을 더하기 앞에 넣는다
    if (C.lights_fragment_begin.indexOf(il) >= 0) C.lights_fragment_begin = C.lights_fragment_begin.replace(il, '\tirradiance *= fsO;\n' + il);
    else C.lights_fragment_begin = C.lights_fragment_begin.replace(ir, '#if defined( RE_IndirectDiffuse )\n\tirradiance *= fsO;\n#endif\n' + ir);
    for (const k in THREE.ShaderLib) {
      const U = THREE.ShaderLib[k].uniforms;
      if (U && U.directionalLights) { U.fsT = { value: rt.texture }; U.fsX = { value: X }; U.fsY = { value: Y }; U.fsP = { value: P }; U.fsQ = { value: K }; }
    }
  })();

  /* 굽는 셰이더에 줄 두 장: 땅의 높이(tH)와 집·나무 꼭대기의 높이(tO, 넓게 볼 때 쓸 작은 그림 세 장까지) */
  let tH = null, tO = null, tB = null, rA = null, mat = null, mesh = null, qs = null, qc = null, sun = null, row = -1, step = 0;
  const want = new V3(), last = new V3(0, -1, 0), ax = new V3(), ay = new V3(), UP = new V3(0, 1, 0);
  const tex = (data, w, near) => { const t = new THREE.DataTexture(data, w, w, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = near ? THREE.NearestMipmapNearestFilter : THREE.LinearFilter; t.magFilter = near ? THREE.NearestFilter : THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  function heights() {
    const t0 = performance.now(), half = THREE.DataUtils.toHalfFloat, hg = G.hgrid, a = new Uint16Array(GN * GN);
    /* 0.1 m마다 미리 바꿔 둔 표를 쓴다(64만 번 바꾸는 일이 헤드셋에서는 길다) */
    const TB = new Uint16Array(5000); for (let i = 0; i < 5000; i++) TB[i] = half(i / 10);
    const enc = (y) => TB[Math.max(0, Math.min(4999, ((y + LIFT) * 10 + 0.5) | 0))];
    for (let i = 0; i < a.length; i++) a[i] = enc(hg[i]);
    tH = tex(a, GN, false);
    const o = new Uint16Array(N * N), put = (c0, c1, r0, r1, v) => { for (let r = Math.max(0, r0); r <= Math.min(N - 1, r1); r++) for (let c = Math.max(0, c0), k = r * N + c; c <= Math.min(N - 1, c1); c++, k++) if (o[k] < v) o[k] = v; };
    const small = (d) => {                                      // 작은 그림 세 장: 네 칸 가운데 가장 높은 것
      const t = tex(d, N, true); t.mipmaps = [{ data: d, width: N, height: N }];
      for (let l = 1, s = d, w = N; l < LV; l++) {
        const m = w >> 1, q = new Uint16Array(m * m);
        for (let r = 0, i = 0; r < m; r++) for (let c = 0, k = r * 2 * w; c < m; c++, k += 2, i++) { const a = s[k], b = s[k + 1], e = s[k + w], f = s[k + w + 1], g = a > b ? a : b, h = e > f ? e : f; q[i] = g > h ? g : h; }
        t.mipmaps.push({ data: q, width: m, height: m }); s = q; w = m;
      }
      return t;
    };
    let n = 0;
    for (const b of G.boxes) {
      if (b.sky || b.door || b.lamp || b.y1 < -50) continue;
      const wx = b.x1 - b.x0, wz = b.z1 - b.z0; if (wx < 0.6 && wz < 0.6) continue;      // 기둥과 가로등은 한 칸(1.2 m)보다 훨씬 가늘다
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, h = G.heightAt(cx, cz); if (b.y1 - h < 1.3 || b.y0 > h + 70) continue;
      const u0 = (b.x0 + HALF) / CELL, u1 = (b.x1 + HALF) / CELL, v0 = (b.z0 + HALF) / CELL, v1 = (b.z1 + HALF) / CELL, uc = Math.floor((cx + HALF) / CELL), vc = Math.floor((cz + HALF) / CELL);
      put(wx < CELL * 1.5 ? uc : Math.round(u0), wx < CELL * 1.5 ? uc : Math.round(u1) - 1, wz < CELL * 1.5 ? vc : Math.round(v0), wz < CELL * 1.5 ? vc : Math.round(v1) - 1, enc(b.y1)); n++;
    }
    tB = small(o.slice());                                      // 집만 있는 그림(하늘 트임에서 나무는 반쯤 비치므로 따로 셈한다)
    for (const t of G.treeList || []) {                         // 나무: 우듬지 둘레는 낮고 가운데는 높은 두 단
      if (t.kind === 'dead') continue;
      const R = 2.8 * t.s, H = t.top !== undefined ? t.top - t.y : R * 2.9, a = (t.x + HALF) / CELL, b = (t.z + HALF) / CELL;
      for (const l of [[0.82, 0.6], [0.45, 0.84]]) {
        const q = (R * l[0]) / CELL, v = enc(t.y + H * l[1]), e = Math.max(0.5, q * q);
        for (let r = Math.max(0, Math.floor(b - q)); r <= Math.min(N - 1, Math.floor(b + q)); r++) for (let c = Math.max(0, Math.floor(a - q)); c <= Math.min(N - 1, Math.floor(a + q)); c++) {
          const dx = c + 0.5 - a, dz = r + 0.5 - b; if (dx * dx + dz * dz <= e && o[r * N + c] < v) o[r * N + c] = v;
        }
      }
      n++;
    }
    tO = small(o);
    F.objs = n; F.ms = Math.round(performance.now() - t0);
  }
  const VS = 'in vec3 position; out vec2 u; void main() { u = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const HEAD = 'precision highp float; precision highp int; uniform highp sampler2D tH, tO, tB, tA; uniform vec4 d; in vec2 u; out vec4 o;\n' +
    'float gr(vec2 p) { return textureLod(tH, (p * ' + SEG.toFixed(1) + ' + 0.5) / ' + GN.toFixed(1) + ', 0.0).r; }\n';
  const shader = (fs) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, vertexShader: VS, fragmentShader: HEAD + fs,
    uniforms: { tH: { value: tH }, tO: { value: tO }, tB: { value: tB }, tA: { value: null }, d: { value: new THREE.Vector4() } } });
  /* 하늘 트임: 여러 쪽으로 걸어가며 가로막은 것이 얼마나 높이 솟아 보이는지 재고, 그 위로 남은 하늘을 더한다. 집이 선 칸은 가장 가까운 바깥 칸의 값을 써서 벽 밑이 밝게 뜨지 않게 한다 */
  const NA = Q ? 10 : 16, NR = Q ? 5 : 7, OPEN = 'const float C = ' + (1 / N).toFixed(9) + ';\n' +
    'bool solid(vec2 p) { return textureLod(tB, p, 0.0).r > gr(p) + 1.2; }\n' +
    'void main() {\n vec2 c = u;\n' +
    ' if (solid(c)) { bool hit = false; for (int r = 1; r <= 9 && !hit; r++) for (int j = 0; j < 8; j++) { float a = float(j) * 0.785398; vec2 q = u + vec2(cos(a), sin(a)) * float(r) * C; if (!solid(q)) { c = q; hit = true; break; } } if (!hit) { o = vec4(0.6, gr(u), 0.0, 1.0); return; } }\n' +
    ' float h = gr(c) + 0.5, A = 0.0, B = 0.0;\n' +
    ' for (int j = 0; j < ' + NA + '; j++) { float a = (float(j) + 0.5) * ' + (Math.PI * 2 / NA).toFixed(7) + ', r = ' + (Q ? '1.8' : '1.4') + ', x = 0.0, y = 0.0; vec2 e = vec2(cos(a), sin(a)) / ' + SIZE.toFixed(1) + ';\n' +
    '  for (int i = 0; i < ' + NR + '; i++) { vec2 q = c + e * r; float l = clamp(log2(r * 0.4 / ' + CELL.toFixed(4) + '), 0.0, 3.0), g = gr(q); x = max(x, (max(g, textureLod(tB, q, l).r) - h) / r); y = max(y, (textureLod(tO, q, l).r - h) / r); r *= ' + (Q ? '2.3' : '1.85') + '; }\n' +
    '  y = max(x, y); A += 1.0 / (1.0 + x * x); B += 1.0 / (1.0 + y * y); }\n' +
    ' A /= ' + NA.toFixed(1) + '; B /= ' + NA.toFixed(1) + '; o = vec4(mix(A, B, 0.6), gr(u), 0.0, 1.0); }';
  const BLUR = 'void main() { float s = 0.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) s += textureLod(tA, u + vec2(i, j) * ' + (0.75 / N).toFixed(9) + ', 0.0).r; o = vec4(s / 9.0, textureLod(tA, u, 0.0).g, 0.0, 1.0); }';
  /* d: 해 쪽(수평, 1 m가 그림의 몇 분의 몇인가), 해의 기울기, 집·나무를 살필 거리. 멀리 갈수록 성큼성큼 걷고, 집·나무는 걸음에 맞는 작은 그림에서 읽어 놓치지 않는다 */
  const SHADE = 'void main() {\n vec2 g = textureLod(tA, u, 0.0).rg; float T = g.y - 5.0, A = T, t = 5.0, s = 5.0;\n' +
    ' for (int i = 0; i < 40; i++) { T = max(T, gr(u + d.xy * t) - t * d.z); t += s; s *= 1.075; }\n' +
    ' float r0 = 0.0; for (int i = 1; i <= ' + (Q ? 36 : 56) + '; i++) { float r = d.w * (exp(1.9 * float(i) / ' + (Q ? '36.0' : '56.0') + ') - 1.0) / 5.6859;\n' +
    '  A = max(A, textureLod(tO, u + d.xy * r, clamp(log2((r - r0) / ' + CELL.toFixed(4) + '), 0.0, ' + (LV - 1).toFixed(1) + ')).r - r * d.z); r0 = r; }\n' +
    ' o = vec4(T, max(T, A), g.x, g.y); }';
  function build() {
    heights();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    mesh = new THREE.Mesh(g, null); mesh.frustumCulled = false; qs = new THREE.Scene(); qs.matrixWorldAutoUpdate = false; qs.add(mesh); qc = new THREE.Camera();
    const a = target(THREE.RGFormat), m0 = shader(OPEN), m1 = shader(BLUR); rA = target(THREE.RGFormat); mat = shader(SHADE);
    draw(m0, a, 0, N); m1.uniforms.tA.value = a.texture; draw(m1, rA, 0, N); mat.uniforms.tA.value = rA.texture;
    a.dispose(); m0.dispose(); m1.dispose(); tB.dispose(); tB = mat.uniforms.tB.value = null;
    sun = G.scene.children.find((c) => c.isDirectionalLight) || null;
    F.ok = !!sun;
  }
  /* 셰이더 하나로 그림 한 장의 r0~r1 줄을 그린다. VR에서도 부르므로 헤드셋 카메라를 잠깐 끄고, 그리던 곳으로 되돌린다 */
  function draw(m, to, r0, r1) {
    const R = G.renderer, old = R.getRenderTarget(), xr = R.xr.enabled, ac = R.autoClear;
    to.scissor.set(0, r0, N, r1 - r0); to.scissorTest = true; to.viewport.set(0, 0, N, N); mesh.material = m;
    R.xr.enabled = false; R.autoClear = false;
    try { R.setRenderTarget(to); R.render(qs, qc); } finally { R.setRenderTarget(old); R.xr.enabled = xr; R.autoClear = ac; }
  }
  function rows(r0, r1) {
    const hl = Math.hypot(want.x, want.z) || 1e-4, k = Math.max(0.12, want.y / hl);
    mat.uniforms.d.value.set(want.x / hl / SIZE, want.z / hl / SIZE, k, Math.min(300, 46 / k));
    rt.texture.generateMipmaps = r1 >= N; draw(mat, rt, r0, r1);      // 작은 그림은 다 구운 뒤에 한 번만
  }
  F.bake = function () {
    if (F.off) return;
    if (!mat) build();
    if (!F.ok) return;
    want.copy(G.sunDir); rows(0, N); last.copy(want); row = -1; F.bakes++;
  };
  F.tick = function () {
    if (F.off || !F.ok) return;
    const S = G.sunDir;
    if (row < 0) { const c = S.dot(last); if (c < 0.999945) { want.copy(S); row = 0; step = c < 0.995 ? N / 8 : N / (Q ? 64 : 32); } }
    if (row >= 0) { rows(row, row + step); row += step; if (row >= N) { row = -1; last.copy(want); F.bakes++; } }
    /* 그림자 그림이 덮는 네모(render.js가 나를 따라 옮긴다)를 셰이더에 알려, 그 가장자리에서 먼 그림자가 이어받게 한다 */
    const w = sun.castShadow && G.renderer.shadowMap.enabled ? 1 / (2 * sun.shadow.camera.right) : 0;
    if (w) {
      ax.crossVectors(UP, S).normalize(); ay.crossVectors(S, ax); const c = sun.target.position;
      X[0] = ax.x * w; X[1] = ax.y * w; X[2] = ax.z * w; X[3] = -ax.dot(c) * w; Y[0] = ay.x * w; Y[1] = ay.y * w; Y[2] = ay.z * w; Y[3] = -ay.dot(c) * w;
    } else { X.fill(0); Y.fill(0); X[3] = 1; }
    P[1] = S.y > 0.03 ? F.k : 0; K[0] = F.sky;
  };
  G.on('init', () => { try { F.bake(); } catch (e) { F.off = true; F.err = String((e && e.message) || e); } });
  G.on('tick', () => F.tick());
})();
