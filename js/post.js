/* 잿빛 고리 · post — PC 화면 마무리: 구석 그늘(물건이 맞닿는 자리), 은은한 빛 번짐, 나무 사이로 새는 햇살, 또렷함, 가벼운 색 보정.
   헤드셋(VR과 퀘스트 브라우저)에서는 쓰지 않고 바로 그린다. main.js가 마지막에 G.draw(장면, 카메라)를 부른다.
   장면은 화면과 똑같은 셰이더로 여벌 화면(rt)에 그린다(isXRRenderTarget: 톤 조정과 sRGB 변환까지 끝난 값이 들어간다).
   연기·물·유리 같은 반투명은 rt의 알파를 깎아 두어, 그 뒤의 그늘이 비쳐 보이지 않게 한다(연기 속 사람이 그늘로 드러나지 않는다) */
(function () {
  'use strict';
  const G = window.G, V2 = THREE.Vector2, V3 = THREE.Vector3;
  const P = (G.post = { on: !G.isQuest, ao: 1, bloom: 1, shaft: 1, sharp: 1, sat: 1, vig: 1, live: false, slow: 0, off: false, info: null });
  let R, gl, rt, aoA, aoB, sA, sB, quad, qs, qc, M = null, W = 0, H = 0, broken = false;
  const B = [], size = new V2(), v = new V3(), VERT = 'in vec3 position; out vec2 u; void main() { u = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

  const mat = (frag, uni, add) => new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: 'precision highp float; precision highp int; in vec2 u; out vec4 o;\n' + frag, uniforms: uni,
    depthTest: false, depthWrite: false, toneMapped: false, transparent: !!add, blending: add ? THREE.AdditiveBlending : THREE.NoBlending
  });
  const target = (w, h, half) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { depthBuffer: false, type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: half ? THREE.LinearFilter : THREE.NearestFilter, magFilter: half ? THREE.LinearFilter : THREE.NearestFilter });

  function build() {
    const D = { value: null }, C = { value: null }, cam = { value: new THREE.Vector4() }, px = { value: new V2() }, fog = { value: new V2(100, 900) };
    /* 깊이 → 눈에서 잰 거리, 화면 자리 → 눈 공간의 점. cam = (가까운 면, 먼 면, 가로 기울기, 세로 기울기) */
    const DEPTH = 'uniform sampler2D tD; uniform vec4 cam; float lz(float d) { return 2.0 * cam.x * cam.y / (cam.y + cam.x - (d * 2.0 - 1.0) * (cam.y - cam.x)); }\n' +
      'uniform vec2 px; vec3 at(ivec2 p) { p = clamp(p, ivec2(0), textureSize(tD, 0) - 1); float z = lz(texelFetch(tD, p, 0).r); return vec3(((vec2(p) + 0.5) * px * 2.0 - 1.0) * cam.zw * z, -z); }\n';
    const PACK = 'vec2 pk(float z) { float k = clamp(z / 200.0, 0.0, 0.9999) * 255.0; return vec2(floor(k) / 255.0, fract(k)); } float up(vec2 p) { return (p.x * 255.0 + p.y) / 255.0 * 200.0; }\n';
    M = { D: D, C: C, cam: cam, px: px, fog: fog };
    M.ao = mat(DEPTH + PACK +
      'void main() {\n' +
      ' ivec2 p = ivec2(gl_FragCoord.xy) * 2; vec3 c = at(p); float z = -c.z; if (z > 170.0) { o = vec4(1.0, pk(z), 1.0); return; }\n' +
      ' vec3 r = at(p + ivec2(1, 0)) - c, l = c - at(p - ivec2(1, 0)), t = at(p + ivec2(0, 1)) - c, b = c - at(p - ivec2(0, 1));\n' +
      ' ivec2 e = textureSize(tD, 0) - 2; vec3 n = normalize(cross(p.x < 1 || (p.x < e.x && abs(r.z) < abs(l.z)) ? r : l, p.y < 1 || (p.y < e.y && abs(t.z) < abs(b.z)) ? t : b));\n' +
      ' float R = max(1.15, z * 0.045), RR = R * R, sr = min(R / (z * cam.w) * 0.5, 0.22), s = 0.0, pr = sr / px.y;\n' +
      ' ivec2 ip = ivec2(gl_FragCoord.xy) & 3; float a0 = float((ip.x * 5 + ip.y * 7 + ip.x * ip.y * 3) & 15) / 16.0 * 6.2832;\n' +
      ' for (int i = 0; i < 12; i++) {\n' +
      '  float k = (float(i) + 0.5) / 12.0, a = a0 + k * 6.2832 * 5.0; vec3 q = at(p + ivec2(round(vec2(cos(a), sin(a)) * max(pr * k * k, 1.0 + float(i) * 0.4)))) - c;\n' +
      '  float vv = dot(q, q), vn = dot(q, n) - 0.008 - z * 0.0016, f = max(RR - vv, 0.0) / RR; s += f * max(vn / (0.0004 + sqrt(vv)), 0.0);\n' +      // 구석 그늘: McGuire 외 2012의 방법을 줄인 것
      ' }\n' +
      ' float ao = clamp(1.0 - s / 12.0 * 2.25, 0.0, 1.0); ao *= ao; o = vec4(mix(ao, 1.0, smoothstep(90.0, 165.0, z)), pk(z), 1.0);\n' +
      '}', { tD: D, cam: cam, px: px });
    M.blur = mat(PACK + 'uniform sampler2D tA; uniform vec2 ap;\n' +
      'void main() { vec4 c = texture(tA, u); float z = up(c.gb), s = 0.0, w = 0.0;\n' +
      ' for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 q = texture(tA, u + vec2(float(x), float(y)) * ap); float k = max(0.0, 1.0 - abs(up(q.gb) - z) / (0.05 + z * 0.03)) + 0.0001; s += q.r * k; w += k; }\n' +
      ' o = vec4(s / w, c.gb, 1.0); }', { tA: { value: null }, ap: { value: new V2() } });
    /* 밝은 데만 뽑는다(번짐). 알파에는 해 둘레 하늘의 밝기(햇살의 씨앗) */
    M.bright = mat('uniform sampler2D tC, tD; uniform vec2 px; uniform vec3 sun; uniform vec2 asp;\n' +
      'void main() { vec3 s = vec3(0.0); float m = 0.0;\n' +
      ' for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec2 q = u + (vec2(float(x), float(y)) * 2.0 - 1.0) * px; vec3 c = texture(tC, q).rgb; float l = max(c.r, max(c.g, c.b)); s += c * c * smoothstep(0.86, 1.0, l);\n' +
      '  m += texture(tD, q).r >= 1.0 ? smoothstep(0.55, 1.0, dot(c, vec3(0.3, 0.55, 0.15))) : 0.0; }\n' +
      ' vec2 d = (u - sun.xy) * asp; o = vec4(s * 0.25, m * 0.25 * exp(-dot(d, d) * 9.0) * sun.z); }',
      { tC: C, tD: D, px: px, sun: { value: new V3() }, asp: { value: new V2(1, 1) } });
    const TENT = 'uniform sampler2D tA; uniform vec2 ap; uniform float k; void main() { vec4 s = texture(tA, u) * 4.0;\n' +
      ' s += texture(tA, u + ap * vec2(1.0, 1.0)) + texture(tA, u + ap * vec2(-1.0, 1.0)) + texture(tA, u + ap * vec2(1.0, -1.0)) + texture(tA, u - ap); o = s * 0.125 * k; }';
    M.down = mat(TENT, { tA: { value: null }, ap: { value: new V2() }, k: { value: 1 } });
    M.up = mat(TENT, { tA: { value: null }, ap: { value: new V2() }, k: { value: 1 } }, true);
    M.up.blending = THREE.CustomBlending; M.up.blendSrc = THREE.OneFactor; M.up.blendDst = THREE.OneFactor;
    M.ray = mat('uniform sampler2D tA; uniform vec3 sun; uniform float len, pick; void main() { vec2 d = (sun.xy - u) * len; float s = 0.0, w = 0.0;\n' +
      ' for (int i = 0; i < 10; i++) { float k = float(i) / 10.0, g = 1.0 - k * 0.75; vec4 c = texture(tA, u + d * k); s += (pick > 0.5 ? c.a : c.r) * g; w += g; } o = vec4(s / w); }',
      { tA: { value: null }, sun: M.bright.uniforms.sun, len: { value: 0.12 }, pick: { value: 1 } });
    M.fin = mat(DEPTH + PACK + 'uniform sampler2D tC, tA, tB, tS; uniform vec2 ap, fog; uniform vec4 k, g; uniform vec3 sunC, sun; uniform vec2 asp;\n' +
      'void main() {\n' +
      ' vec4 c0 = texture(tC, u); vec3 c = c0.rgb, n1 = texture(tC, u + vec2(0.0, px.y)).rgb, n2 = texture(tC, u - vec2(0.0, px.y)).rgb, n3 = texture(tC, u + vec2(px.x, 0.0)).rgb, n4 = texture(tC, u - vec2(px.x, 0.0)).rgb;\n' +
      ' vec3 lo = min(c, min(min(n1, n2), min(n3, n4))), hi = max(c, max(max(n1, n2), max(n3, n4)));\n' +                        // 또렷하게: 둘레 네 점과의 차이를 조금 키우되 둘레의 밝기 범위를 넘지 않는다
      ' c = clamp(c + (c * 4.0 - n1 - n2 - n3 - n4) * 0.22 * g.x, lo - 0.02, hi + 0.02);\n' +
      ' float z = lz(texture(tD, u).r), ao = 1.0;\n' +
      ' if (k.x > 0.0 && z < 165.0) {\n' +                                                                                        // 반쪽 크기 그늘을 거리가 비슷한 점끼리만 섞어 키운다
      '  vec2 q = u / ap - 0.5, b = floor(q), f = q - b; float s = 0.0, w = 0.0;\n' +
      '  for (int i = 0; i < 4; i++) { vec2 e = vec2(float(i & 1), float(i >> 1)); vec4 t = texture(tA, (b + e + 0.5) * ap); vec2 m = mix(1.0 - f, f, e); float h = m.x * m.y * (max(0.0, 1.0 - abs(up(t.gb) - z) / (0.04 + z * 0.02)) + 0.001); s += t.r * h; w += h; }\n' +
      '  ao = s / w;\n' +
      ' }\n' +
      ' vec3 l = c * c; float lum = dot(l, vec3(0.3, 0.55, 0.15));\n' +
      ' ao = mix(1.0, ao, k.x * c0.a * (1.0 - 0.5 * smoothstep(0.2, 0.75, lum)) * (1.0 - clamp((z - fog.x) / max(1.0, fog.y - fog.x), 0.0, 1.0)));\n' +
      ' vec3 al = clamp(l * 1.6, 0.0, 0.9), mb = max(vec3(ao), ((ao * (2.0404 * al - 0.3324) + (-4.7951 * al + 0.6417)) * ao + (2.7552 * al + 0.6903)) * ao);\n' +      // 밝은 색 물건은 서로 빛을 되받아 그늘이 옅다(Jimenez 외 2016의 근사식)
      ' l *= mb; vec3 bl = texture(tB, u).rgb; l += bl * k.y * clamp(1.05 - l, 0.0, 1.0); vec2 sd = (u - sun.xy) * asp; l += sunC * texture(tS, u).r * k.z * exp(-dot(sd, sd) * 2.6) * (1.0 - l * 0.6);\n' +      // 번짐은 이미 밝은 자리에 덜 보탠다(해 질 녘 흰 벽을 코앞에서 보면 화면이 통째로 하얗게 탔다)
      ' vec3 r = sqrt(max(l, 0.0)); r = mix(r, r * r * (3.0 - 2.0 * r), g.y); float y = dot(r, vec3(0.3, 0.55, 0.15)); r = mix(vec3(y), r, g.z);\n' +
      ' vec2 e = u - 0.5; r *= 1.0 - g.w * smoothstep(0.18, 0.62, dot(e, e) * 1.35);\n' +
      ' r += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; o = vec4(r, 1.0);\n' +
      ' if (k.w > 0.5) o = k.w < 1.5 ? vec4(vec3(ao), 1.0) : k.w < 2.5 ? vec4(sqrt(bl), 1.0) : vec4(vec3(texture(tS, u).r), 1.0);\n' +
      '}', { tD: D, tC: C, tA: { value: null }, tB: { value: null }, tS: { value: null }, cam: cam, px: px, ap: { value: new V2() }, fog: fog, k: { value: new THREE.Vector4() }, g: { value: new THREE.Vector4() }, sunC: { value: new THREE.Color(1, 0.86, 0.62) }, sun: M.bright.uniforms.sun, asp: M.bright.uniforms.asp });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    qs = new THREE.Scene(); qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new THREE.Mesh(geo, M.fin); quad.frustumCulled = false; qs.add(quad); qs.matrixWorldAutoUpdate = false;
    /* 반투명 재질을 칠할 때 rt의 알파(그늘이 먹는 정도)를 그만큼 깎는다 */
    const st = R.state, sm = st.setMaterial;
    st.setMaterial = function (m, f) {
      sm(m, f);
      if (!P.live || !m.transparent) return;
      if (m.blending === THREE.NormalBlending) gl.blendFuncSeparate(m.premultipliedAlpha ? gl.ONE : gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      else if (m.blending === THREE.CustomBlending && m.blendDst === THREE.OneMinusSrcAlphaFactor && m.blendDstAlpha === null) gl.blendFuncSeparate(m.blendSrc === THREE.OneFactor ? gl.ONE : gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    };
  }

  /* 화면을 잃었다 되찾으면(fastdraw.js) 여벌 화면과 셰이더를 처음부터 다시 만든다 */
  G.on('ctxback', () => { M = null; rt = null; W = H = 0; B.length = 0; aoA = aoB = sA = sB = null; broken = false; });

  function resize(w, h) {
    W = w; H = h;
    for (const t of [rt, aoA, aoB, sA, sB].concat(B)) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); }
    rt = new THREE.WebGLRenderTarget(w, h, { samples: w * h > 6e6 ? 2 : 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, encoding: THREE.sRGBEncoding, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    rt.isXRRenderTarget = true; rt.texture.internalFormat = 'RGBA8'; rt.texture.generateMipmaps = false;
    const w2 = Math.ceil(w / 2), h2 = Math.ceil(h / 2);
    aoA = target(w2, h2); aoB = target(w2, h2);
    B.length = 0; for (let i = 2; i < 6; i++) B.push(target(w >> i, h >> i, true));
    sA = target(w >> 2, h >> 2, true); sB = target(w >> 2, h >> 2, true);
    M.D.value = rt.depthTexture; M.C.value = rt.texture; M.px.value.set(1 / w, 1 / h);
    M.blur.uniforms.ap.value.set(1 / w2, 1 / h2); M.fin.uniforms.ap.value.set(1 / w2, 1 / h2);
    M.ray.uniforms.tA.value = B[0].texture; pass(M.ray, sA);      // 햇살 셰이더도 이때 만든다: 해가 처음 화면에 들 때 끊기지 않게
  }
  function pass(m, to) { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); }

  /* 장면을 그리고 마무리해서 화면에 낸다 */
  G.draw = function (scene, camera) {
    R = G.renderer;
    if (!P.on || P.off || broken || R.xr.isPresenting || (gl && gl.isContextLost())) { R.render(scene, camera); return; }
    try {
      if (!M) { gl = R.getContext(); build(); }
      R.getDrawingBufferSize(size);
      if (size.x !== W || size.y !== H) resize(size.x, size.y);
      if (!M.seen) { M.seen = true; pass(M.ray, sA); }      // 햇살 셰이더는 해가 처음 보일 때 만들어졌다: 첫 화면(시작 화면)에서 한 번 돌려 미리 만든다
      const inf = R.info, auto = R.autoClear;
      R.setRenderTarget(rt); P.live = true;
      try { R.render(scene, camera); } finally { P.live = false; R.state.setBlending(THREE.NoBlending); }
      inf.autoReset = false; R.autoClear = false;
      const t = Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1), fg = scene.fog, f = M.fin.uniforms;
      M.cam.value.set(camera.near, camera.far, t * camera.aspect, t); if (fg) M.fog.value.set(fg.near, fg.far);
      if (P.ao > 0) { pass(M.ao, aoA); M.blur.uniforms.tA.value = aoA.texture; pass(M.blur, aoB); }
      /* 햇살: 해가 화면 안(또는 바로 밖)에 있을 때만 */
      const sun = M.bright.uniforms.sun.value; let sh = 0; sun.set(0.5, 0.5, 0);
      if (P.shaft > 0 && G.sunDir) {
        v.copy(G.sunDir).transformDirection(camera.matrixWorldInverse);
        if (v.z < -0.05) {
          const x = v.x / -v.z / (t * camera.aspect), y = v.y / -v.z / t; sh = G.clamp((1.5 - Math.max(Math.abs(x), Math.abs(y))) * 2, 0, 1) * P.shaft;
          sun.set(x * 0.5 + 0.5, y * 0.5 + 0.5, 1); M.bright.uniforms.asp.value.set(camera.aspect, 1);
        }
      }
      if (P.bloom > 0 || sh > 0) {
        pass(M.bright, B[0]);
        for (let i = 1; i < B.length; i++) { M.down.uniforms.tA.value = B[i - 1].texture; M.down.uniforms.ap.value.set(1 / B[i - 1].width, 1 / B[i - 1].height); pass(M.down, B[i]); }
        if (sh > 0) {
          const r = M.ray.uniforms; r.tA.value = B[0].texture; r.pick.value = 1; r.len.value = 0.16; pass(M.ray, sA);
          r.tA.value = sA.texture; r.pick.value = 0; r.len.value = 0.9; pass(M.ray, sB);
        }
        for (let i = B.length - 1; i > 0; i--) { M.up.uniforms.tA.value = B[i].texture; M.up.uniforms.ap.value.set(1 / B[i].width, 1 / B[i].height); pass(M.up, B[i - 1]); }
      }
      f.tA.value = aoB.texture; f.tB.value = B[0].texture; f.tS.value = sB.texture;
      f.k.value.set(P.ao, 0.16 * P.bloom, 0.42 * sh, P.dbg || 0); f.g.value.set(P.sharp, 0.14, 1.04 * P.sat, 0.2 * P.vig);
      pass(M.fin, null);
      R.autoClear = auto; inf.autoReset = true;
    } catch (e) { broken = true; P.live = false; P.err = String((e && e.message) || e); R.setRenderTarget(null); R.autoClear = true; R.info.autoReset = true; R.render(scene, camera); }
  };

  /* 설정 '화면 마무리': 0 끔, 1 가볍게(그늘 계산은 뺀다), 2 모두. 헤드셋에서는 언제나 꺼져 있다 */
  const take = () => { const v = G.opt && typeof G.opt.post === 'number' ? G.opt.post : 2; P.on = !G.isQuest && v > 0; P.ao = v > 1 ? 1 : 0; P.off = false; P.slow = 0; };
  if (G.onOpt) G.onOpt((k) => { if (k === 'post') take(); });
  take();
  if (G.MENU_PAGES && !G.isQuest) {
    const g = G.MENU_PAGES.find((q) => q.id === 'gfx');
    if (g && !g.rows.some((q) => q.k === 'post')) g.rows.splice(1, 0, { k: 'post', def: 2, label: '화면 마무리', note: '구석의 그늘, 빛 번짐, 햇살을 더합니다. 끄면 화면이 가벼워집니다.', opts: [[0, '끔'], [1, '가볍게'], [2, '모두']] });
  }

  /* PC가 버거워하면(초당 40장 아래가 6초) 그늘 계산부터, 그래도 버거우면 모두 끈다. 설정에서 다시 켤 수 있다 */
  G.on('init', () => {
    const prev = G.onPerf;
    G.onPerf = function (p) {
      if (prev) prev(p);
      if (p.vr || !P.on || P.off || document.hidden || G.state !== 'play') return;
      P.slow = p.fps > 0 && p.fps < 40 ? P.slow + 1 : 0;
      if (P.slow < 6) return;
      P.slow = 0;
      if (P.ao > 0) P.ao = 0; else P.off = true;
      if (P.off && G.banner) G.banner('화면 효과를 껐습니다', '화면이 끊겨 빛 번짐을 껐습니다. 설정의 그래픽에서 다시 켤 수 있습니다');
    };
  });
})();
