/* 잿빛 고리 · render — 3D 엔진 설정: 선형 색 공간과 톤 매핑, 날씨마다의 빛과 색, 해 그림자, 하늘 셰이더, 구름, 높이를 아는 안개 */
(function () {
  'use strict';
  const G = window.G, PC = !G.isQuest;
  const SUN = (G.sunDir = new THREE.Vector3(-0.62, 0.52, 0.48).normalize());
  const EX = 0.85;                                             // 기본 노출
  let sun, skyMat, hemi, seaMat = null;
  /* 판마다 바뀌는 날씨.
     sun 해(달)의 방향, sunC·sunI 햇빛 색과 세기, hs·hg·hemi 하늘빛(그늘의 색)과 땅에서 되비친 빛과 세기
     hz·md·zn 하늘 색(수평선 바로 위, 중간, 머리 위), ct·cb 구름의 볕 드는 쪽과 그늘 쪽, cover 구름 양, ci 새털구름, cs 구름 그림자
     fg·fs·fm 안개 색(화면에 찍히는 색 그대로): 해 반대쪽, 해 쪽, 중간 거리(푸르스름한 공기)
     fog [가까운 끝, 먼 끝](섬이 크면 fe 제곱만큼 멀어진다), low 낮게 깔린 안개의 두께(m)와 gain 짙기, band 하늘에서 안개 빛이 올라오는 높이
     gs·gh 색 보정(그늘·밝은 곳에 곱하는 [빨강, 초록, 파랑] 치우침), lift 어두운 곳을 푸르게 들어 올리는 정도, sat 채도, ex 노출 배율, w 뽑힐 무게 */
  const SKIES = (G.SKIES = [
    { name: '맑은 낮', sun: [-0.62, 0.52, 0.48], sunC: 0xffeccb, sunI: 2.55, hemi: 0.6, hs: 0xbcd8f4, hg: 0x7a6c50, hz: 0xc4d9e6, md: 0x86b2d8, zn: 0x3b75b0, ct: 0xfffaf0, cb: 0x8c9db3, cover: -0.01, ci: 0.35, cs: 0.55,
      fg: 0xc3d5e1, fs: 0xe9e2d2, fm: 0x9dbbd2, fa: 0.45, fog: [80, 460], band: 0.09, gs: [-0.03, 0, 0.06], gh: [0.025, 0.005, -0.03], sat: 0.02, w: 26 },
    { name: '해 질 녘', sun: [-0.8, 0.21, 0.34], sunC: 0xffa45e, sunI: 2.65, hemi: 0.72, hs: 0xa9bde2, hg: 0x846a52, hz: 0xffa355, md: 0xd6a78e, zn: 0x34619a, ct: 0xffb478, cb: 0x6c6680, cover: 0.0, ci: 0.75, cs: 0.4,
      fg: 0xc4a69c, fs: 0xfbbb78, fm: 0x9a93ab, fa: 0.5, fog: [70, 440], band: 0.16, gs: [-0.03, 0, 0.06], gh: [0.04, 0.005, -0.05], sat: 0.02, w: 17, glow: 2.1 },
    { name: '흐린 날', sun: [-0.3, 0.75, 0.4], sunC: 0xe6ecef, sunI: 1.15, hemi: 0.9, hs: 0xd3dfe8, hg: 0x77705f, hz: 0xb9c3c9, md: 0xa3b0ba, zn: 0x8494a2, ct: 0xd6dce0, cb: 0x94a0aa, cover: 0.28, ci: 0, cs: 0,
      fg: 0xb2bec5, fs: 0xc6cbca, fm: 0x9fafb9, fa: 0.4, fog: [60, 370], band: 0.16, gs: [-0.03, 0, 0.04], gh: [0, 0, 0], sat: 0.04, w: 12, glow: 0.25 },
    { name: '새벽 안개', sun: [0.7, 0.26, -0.4], sunC: 0xffd6b4, sunI: 1.6, hemi: 0.62, hs: 0xc6d4e6, hg: 0x74695c, hz: 0xc9d2da, md: 0xa9bccd, zn: 0x6d8fb4, ct: 0xf6ebe0, cb: 0x98a4b4, cover: 0.1, ci: 0.4, cs: 0.3,
      fg: 0xbecad2, fs: 0xe6d8c8, fm: 0xaebfca, fa: 0.3, fog: [26, 210], fe: 0.6, band: 0.3, gs: [-0.03, 0, 0.05], gh: [0.02, 0, -0.02], sat: 0, w: 9, glow: 1.2 },
    { name: '비 오는 날', sun: [-0.3, 0.8, 0.3], sunC: 0xc6d0d8, sunI: 0.75, hemi: 0.95, hs: 0xc4d2de, hg: 0x66645c, hz: 0x929da4, md: 0x79858e, zn: 0x5a6670, ct: 0x8b969d, cb: 0x646f78, cover: 0.4, ci: 0, cs: 0,
      fg: 0x8d999f, fs: 0x98a2a6, fm: 0x7f8d96, fa: 0.35, fog: [36, 260], fe: 0.6, band: 0.2, rain: true, wet: 1, gs: [-0.04, 0, 0.05], gh: [0, 0, 0.01], sat: 0.02, w: 10, glow: 0 },
    /* 달밤: 눈이 어둠에 익은 밤. 그늘도 푸르게 들어 올려 사람과 건물의 모양이 읽히고, 총구 불꽃과 폭발이 둘레를 밝힌다 */
    { name: '달밤', sun: [0.46, 0.56, -0.5], sunC: 0xa9c4ff, sunI: 1.0, hemi: 0.5, hs: 0x7f9ee0, hg: 0x39404e, hz: 0x2b4266, md: 0x14233f, zn: 0x070e20, ct: 0x4a5e80, cb: 0x151f33, cover: 0.0, ci: 0.3, cs: 0.35,
      fg: 0x2a3d59, fs: 0x4a6286, fm: 0x20304a, fa: 0.5, fog: [70, 430], band: 0.2, gs: [-0.12, -0.03, 0.16], gh: [-0.06, 0, 0.08], lift: 0.012, sat: -0.12, ex: 1.12, w: 9, night: 1, glow: 0.35 },
    /* 물안개: 바다와 골짜기에 낮게 깔린 안개. 언덕이나 지붕에 오르면 안개 위로 나와 멀리 보인다 */
    { name: '물안개 새벽', sun: [0.86, 0.17, 0.2], sunC: 0xffb98c, sunI: 2.0, hemi: 0.58, hs: 0xb4c2ea, hg: 0x7a6258, hz: 0xf3c7ab, md: 0xb9b3cc, zn: 0x5f83b8, ct: 0xffdcc4, cb: 0x9592ac, cover: -0.02, ci: 0.7, cs: 0.2,
      fg: 0xc0c2d0, fs: 0xf5d3b6, fm: 0xaeb6cb, fa: 0.4, fog: [60, 450], low: 20, gain: 3.3, band: 0.14, wet: 0.35, gs: [-0.03, 0, 0.08], gh: [0.04, 0.005, -0.03], sat: 0.03, w: 9, glow: 1.4 },
    /* 가랑비: 구름 사이로 볕이 조금 비치는 약한 비. 젖은 길이 하늘빛을 되비친다 */
    { name: '가랑비', sun: [-0.5, 0.42, -0.52], sunC: 0xfff0d8, sunI: 1.5, hemi: 0.78, hs: 0xc2d3e2, hg: 0x6d6858, hz: 0xb4c0c6, md: 0x95a5b0, zn: 0x6b7f92, ct: 0xd3d9db, cb: 0x8391a0, cover: 0.17, ci: 0, cs: 0.35,
      fg: 0xa7b4bb, fs: 0xcfcdc2, fm: 0x91a2ad, fa: 0.4, fog: [50, 340], fe: 0.8, band: 0.18, drizzle: 0.5, wet: 0.8, gs: [-0.04, 0, 0.06], gh: [0.02, 0, -0.01], sat: 0.05, w: 8, glow: 0.7 }
  ]);
  /* 다음 판의 날씨를 무게대로 뽑는다(방장이 정해 모두에게 보낸다) */
  G.pickSky = function () {
    let t = 0, i = 0;
    for (const s of SKIES) t += s.w || 0;
    let r = Math.random() * t;
    for (; i < SKIES.length - 1; i++) { r -= SKIES[i].w || 0; if (r < 0) break; }
    return i;
  };
  const FK = G.clamp(G.cfg.SIZE / 1225, 1, PC ? 1.96 : 1.09);  // 큰 섬에서는 더 멀리 보인다(PC 900 m, 헤드셋 500 m쯤)

  /* ---- 모든 재질이 같이 쓰는 값 ---- three.js의 셰이더 조각을 바꿔 끼우고, 값은 배열 하나를 모두가 같이 본다(재질마다 고칠 필요가 없다)
     fxA: 해 쪽(수평) x·z, 높이에 따라 옅어지는 정도, 짙기 / fxB: 해 쪽 안개 색 + 세기 / fxC: 중간 거리 공기 색 + 세기
     fxD: 지금의 안개 색(화면에 찍히는 값 그대로. three.js의 fogColor는 PC에서만 sRGB로 한 번 더 바뀌어, 먼바다가 하늘보다 허옇게 떠 보였다)
     fxS: 그늘 색 치우침 + 어둠 들어 올리기 / fxH: 밝은 곳 색 치우침 + 채도 / fxL: 번쩍이는 빛 둘(자리·반지름, 색) / fxW: 젖은 겉에 비치는 하늘빛(수평선 쪽) + 젖은 정도
     fxR: 시각(초), 비의 세기, 물웅덩이의 양 / fxZ: 물에 비치는 머리 위 하늘빛 */
  const V4 = () => new Float32Array(4), fxA = V4(), fxB = V4(), fxC = V4(), fxS = V4(), fxH = V4(), fxW = V4(), fxD = V4(), fxR = V4(), fxZ = V4(), fxL = new Float32Array(16);
  fxA[3] = 1;
  const FOGFN = [
    'float fxFogK(vec3 v, float cy) {',                        // 안개 짙기: 공기는 위로 갈수록 맑으므로, 눈과 물체 사이의 평균 짙기를 거리에 곱한다
    '  float a = 1.0, b = fxA.z;',
    '  if (b > 0.0) { float y0 = b * max(cy, 0.0), y1 = b * max(cy + v.y, 0.0), h = y1 - y0; a = abs(h) < 0.01 ? exp(-y0) : (exp(-y0) - exp(-y1)) / h; }',
    '  return smoothstep(fogNear, fogFar, length(v) * a * fxA.w);',
    '}',
    'vec3 fxFogC(vec3 v, float k) {',                          // 안개 색: 해 쪽은 따뜻하고, 옅을 때는 푸른 공기 빛
    '  float s = max(dot(v.xz, fxA.xy) / (length(v.xz) + 1e-4), 0.0);',
    '  vec3 c = mix(fxD.rgb, fxB.rgb, s * s * s * fxB.a);',
    '  return mix(c, fxC.rgb, (1.0 - k) * fxC.a);',
    '}'].join('\n');
  (function patch() {
    const C = THREE.ShaderChunk, fogU = { fxA: { value: fxA }, fxB: { value: fxB }, fxC: { value: fxC }, fxD: { value: fxD } }, gradeU = { fxS: { value: fxS }, fxH: { value: fxH } };
    C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec4 vFogV;\n#endif';
    C.fog_vertex = '#ifdef USE_FOG\n { mat3 fr = mat3(viewMatrix); vFogV = vec4(mvPosition.xyz * fr, -(viewMatrix[3].xyz * fr).y); }\n#endif';      // 눈에서 물체까지(세계 방향)와 눈의 높이
    C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor;\n varying vec4 vFogV;\n#define vFogDepth length(vFogV.xyz)\n uniform float fogNear;\n uniform float fogFar;\n uniform vec4 fxA, fxB, fxC, fxD;\n' + FOGFN + '\n#endif';
    C.fog_fragment = '#ifdef USE_FOG\n { float fk = fxFogK(vFogV.xyz, vFogV.w); gl_FragColor.rgb = mix(gl_FragColor.rgb, fxFogC(vFogV.xyz, fk), fk); }\n#endif';
    /* 날씨마다의 색 보정: ACES 뒤에 그늘과 밝은 곳을 따로 물들인다(값이 0이면 그대로) */
    C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 ACESFilmicToneMapping(', 'uniform vec4 fxS, fxH;\nvec3 fxACES(') + [
      '', 'vec3 ACESFilmicToneMapping(vec3 color) {',
      '  color = fxACES(color);',
      '  float l = dot(color, vec3(0.2126, 0.7152, 0.0722));',
      '  color *= 1.0 + mix(fxS.rgb, fxH.rgb, smoothstep(0.03, 0.55, l));',
      '  color = mix(vec3(l), color, 1.0 + fxH.a) + vec3(0.55, 0.78, 1.25) * fxS.a * (1.0 - l);',
      '  return clamp(color, 0.0, 1.0);', '}'].join('\n');
    /* 번쩍이는 빛(총구 불꽃·폭발): 조명을 더하면 모든 셰이더를 다시 만들어야 하므로, 자리와 색만 넘겨 직접 더한다. 꺼져 있으면(반지름 0) 건너뛴다 */
    const NL = PC ? 2 : 1;
    /* 젖은 겉(fxW.w > 0일 때만 셈한다): 지붕 아래인지는 집 안 빛 그림(inlight.js의 ilC)이 알려 준다. 사람·총·차·물건은 여기서 짙어지고 물기가 돈다. 땅·건물·바위는 cloudify가 따로 칠한다(FX_OWNWET) */
    const IL = C.lights_pars_begin.indexOf('sampler2D ilC') >= 0;
    C.lights_pars_begin = 'uniform vec4 fxL[4];\nuniform vec4 fxW;\n' + C.lights_pars_begin + '\n' + (IL ? [
      'float fxCover(vec3 vp, vec3 vn) {',
      '  if (ilO.w <= 0.0) return 0.0;',
      '  mat3 m = mat3(viewMatrix); vec3 p = (vp - viewMatrix[3].xyz) * m; vec2 q = (p.xz + (vn * m).xz * 0.55 - ilO.xy) * ilS.x, e = abs(q - 0.5);',
      '  if (max(e.x, e.y) >= 0.49) return 0.0;',
      '  vec4 c = textureLod(ilC, q, 0.0); return smoothstep(0.25, 0.55, c.g) * smoothstep(-0.02, 0.2, c.r * 32.0 + ilO.z - p.y);', '}'].join('\n') : 'float fxCover(vec3 vp, vec3 vn) { return 0.0; }');
    C.lights_fragment_end += '\nfor (int i = 0; i < ' + NL + '; i++) if (fxL[i * 2].w > 0.0) {\n' +
      ' vec3 fl = (viewMatrix * vec4(fxL[i * 2].xyz, 1.0)).xyz + vViewPosition; float fd = length(fl), fa = clamp(1.0 - fd / fxL[i * 2].w, 0.0, 1.0);\n' +
      ' reflectedLight.directDiffuse += diffuseColor.rgb * fxL[i * 2 + 1].rgb * fa * fa * (0.3 + 0.7 * max(dot(normal, fl / (fd + 1e-3)), 0.0));\n}' + [
      '\n#ifndef FX_OWNWET', 'if (fxW.w > 0.0) {', '  vec3 wv = normalize(vViewPosition); float wk = fxW.w * (1.0 - 0.8 * fxCover(-vViewPosition, normal)) * smoothstep(110.0, 50.0, length(vViewPosition)), wu = dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), wf = pow(1.0 - clamp(dot(normal, wv), 0.0, 1.0), 5.0);',
      '  reflectedLight.directDiffuse *= 1.0 - 0.24 * wk; reflectedLight.indirectDiffuse *= 1.0 - 0.24 * wk;',
      '  vec3 wc = fxW.rgb * ((0.025 + 0.42 * wf) * (0.4 + 0.6 * clamp(wu * 0.6 + 0.4, 0.0, 1.0)));',
      '#if NUM_DIR_LIGHTS > 0', '  float gl = 0.0;', '#ifdef PHONG', '  gl = smoothstep(12.0, 55.0, material.specularShininess) * min(1.0, 0.3 + material.specularStrength);', '#endif', '#ifdef STANDARD', '  gl = 1.0 - smoothstep(0.35, 0.8, material.roughness);', '#endif',
      '  wc += directLight.color * (pow(max(dot(normal, normalize(directLight.direction + wv)), 0.0), mix(14.0, 80.0, gl)) * mix(0.045, 0.32, gl));', '#endif',      // 쇠와 유리만 또렷이 번들거리고 천과 살갗은 은은하게만 젖어 보인다
      '  reflectedLight.indirectDiffuse += wc * wk; }', '#endif'].join('\n');
    /* 부드러운 그림자: 네 점을 견줘 이은 것을 비스듬히 네 번 겹친다. 그림자 영역의 가장자리에서는 스르르 옅어진다(뚝 잘리지 않게) */
    C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('float getShadow(', [
      'float fxSh(sampler2D m, vec2 uv, vec2 sz, float z) {',
      ' vec2 p = uv * sz - 0.5, f = fract(p), t = 1.0 / sz, b = (floor(p) + 0.5) * t;',
      ' return mix(mix(texture2DCompare(m, b, z), texture2DCompare(m, b + vec2(t.x, 0.0), z), f.x), mix(texture2DCompare(m, b + vec2(0.0, t.y), z), texture2DCompare(m, b + t, z), f.x), f.y);', '}',
      'float getShadow(sampler2D m, vec2 sz, float bias, float radius, vec4 sc) {',
      ' vec3 c = sc.xyz / sc.w; c.z += bias; vec2 q = abs(c.xy - 0.5); float ed = max(q.x, q.y), s = 1.0;',
      ' if (ed >= 0.5 || c.z > 1.0) return 1.0;',
      '#if defined( SHADOWMAP_TYPE_PCF )', ' vec2 r = vec2(radius) / sz;',
      PC ? ' s = (fxSh(m, c.xy + r * vec2(1.0, 0.4), sz, c.z) + fxSh(m, c.xy + r * vec2(-0.4, 1.0), sz, c.z) + fxSh(m, c.xy + r * vec2(-1.0, -0.4), sz, c.z) + fxSh(m, c.xy + r * vec2(0.4, -1.0), sz, c.z)) * 0.25;'
        : ' s = (fxSh(m, c.xy + r * vec2(0.5, 0.5), sz, c.z) + fxSh(m, c.xy - r * vec2(0.5, 0.5), sz, c.z)) * 0.5;',
      '#else', ' s = texture2DCompare(m, c.xy, c.z);', '#endif',
      ' return mix(s, 1.0, smoothstep(0.4, 0.5, ed));', '}', 'float fxOldShadow('].join('\n'));
    Object.assign(THREE.UniformsLib.fog, fogU, gradeU);
    for (const k in THREE.ShaderLib) {
      const U = THREE.ShaderLib[k].uniforms;
      if (!U) continue;
      Object.assign(U, gradeU);
      if (U.fogColor) Object.assign(U, fogU);
      if (U.directionalLights) { U.fxL = { value: fxL }; U.fxW = { value: fxW }; }
    }
  })();

  /* 구름 그림자: 하늘 구름과 같은 무늬가 같은 쪽으로 흐르며 햇빛(직사광)만 가린다(하늘빛은 그대로라 물체 그림자보다 옅다).
     땅·건물·풀·꽃·자갈·덤불·바위·나무·등대 재질에 끼운다. 꼭짓점마다 한 번만 계산한다(구름 그늘이 수십 m라 땅 격자·풀 한 포기면 충분하다).
     해가 약한 흐린 날·비 오는 날에는 끈다 */
  const cloudU = (G.cloudU = { map: { value: null }, p: { value: new THREE.Vector4(0, 0, 0, 0) } });
  const GC = 0.08;      // 땅에 드리우는 구름은 하늘 구름 양보다 조금 많게: 맑은 낮에 땅의 7%만 그늘져 거의 티가 안 났다(0.08이면 27%쯤)
  /* 젖은 땅·건물·바위: 비를 맞는 자리만 짙어지고, 위를 보는 면은 비스듬히 볼수록 하늘빛을 되비친다. 벽은 물이 흐른 결대로 젖는다.
     평평한 흙·포장 바닥·밭고랑에는 물이 고여(fxR.z) 하늘과 구름이 비치고, 비가 오는 동안 둥근 물결이 번진다. 마른 날에는 한 번 견주고 건너뛴다 */
  const RING = ['vec2 fxRing(vec2 p, float t) { vec2 g = floor(p), f = p - g - 0.5; float h = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(h * 57.31), q = fract(t * (0.9 + 0.5 * h2) + h);',
    '  vec2 d = f - (vec2(h2, fract(h * 91.7)) - 0.5) * 0.45; float r = length(d), w = (r - q * 0.4) * 42.0; return abs(w) < 3.1416 ? d / (r + 1e-3) * (sin(w) * (1.0 - q) * (1.0 - q)) : vec2(0.0); }'].join('\n');
  /* 웅덩이에 비친 건물과 담(PC): wet.js의 높이 그림(rm: 0.5 m 칸, 64 m마다 되풀이)을 따라 되비친 시선을 짧게 걸어 본다. 막히면 하늘 대신 어두운 벽빛이 비친다 */
  const RM = (G.wetRM = { value: null });
  const REFL = PC ? ['uniform highp sampler2D rm;', 'float fxBlock(vec3 p, vec3 r) { float s = 0.5; for (int i = 0; i < 13; i++) { vec3 q = p + r * s; vec2 e = abs(q.xz - cameraPosition.xz); if (max(e.x, e.y) > 23.5) return 0.0;',
    '  float v = texelFetch(rm, ivec2(mod(floor(q.xz * 2.0), 128.0)), 0).r; if (v > 2000.0) v -= 4000.0; if (v > q.y + 0.12) return 1.0 - smoothstep(16.0, 23.5, max(e.x, e.y)) * 0.6; s *= 1.33; } return 0.0; }'].join('\n') : '';
  const PARS = 'varying float vCloud;\nvarying vec2 vCw;\nuniform sampler2D cloudMap;\nuniform vec4 fxR, fxZ;\n' + RING + '\n' + REFL;
  const WETFN = (kind) => ['#include <aomap_fragment>', 'reflectedLight.directDiffuse *= vCloud;', 'if (fxW.w > 0.0) {',
    '  vec3 wu = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, wv = normalize(vViewPosition); float up = ' + (kind === 2 ? 'dot(normal, wu)' : 'vTn.y') + ', wd = length(vViewPosition), wk = fxW.w * (1.0 - fxCover(-vViewPosition, normal)), pud = 0.0, gk = ' + (kind === 2 ? '1.0 - 0.72 * smoothstep(0.0, 0.035, diffuseColor.g - diffuseColor.r)' : '1.0') + '; vec2 rn = vec2(0.0);',
    '  if (wk > 0.004) {',
    '    float pn = texture2D(cloudMap, vCw * 0.031).r * 0.55 + texture2D(cloudMap, vCw * 0.17 + 0.3).r * 0.45;',
    kind === 2 ? ['    { vec3 wm = texture2D(gMask, vTuv / ' + G.cfg.SIZE.toFixed(1) + ' + 0.5).rgb; float pav = smoothstep(0.5, 0.62, wm.b), fl = smoothstep(0.1, 0.22, wm.b) * (1.0 - smoothstep(0.42, 0.55, wm.b)), lv = smoothstep(0.988, 0.996, dot(normalize(vNormal), wu));',
      '      float q = fxR.z * 0.11; pud = smoothstep(0.62 - q, 0.67 - q, pn + pav * 0.012) * lv * max(smoothstep(0.45, 0.6, wm.r) * 0.92, pav) * step(0.02, fxR.z);',
      '      if (fl > 0.0) pud = max(pud * (1.0 - fl), fl * smoothstep(0.982, 0.992, dot(normalize(vNormal), wu)) * smoothstep(1.32 - fxR.z * 0.42, 1.44 - fxR.z * 0.42, 0.5 - 0.5 * sin(vTuv.y * 6.9813) + pn)); }'].join('\n')
      : '    if (up > 0.9) pud = smoothstep(0.66 - fxR.z * 0.12, 0.7 - fxR.z * 0.12, pn) * 0.75 * step(0.02, fxR.z);',
    '    if (pud > 0.02 && fxR.y > 0.02 && wd < ' + (PC ? '26.0' : '12.0') + ') rn = (fxRing(vCw * 2.3, fxR.x)' + (PC ? ' + fxRing(vCw * 3.7 + 0.37, fxR.x * 1.13 + 0.4)' : '') + ') * (fxR.y * 0.2 * (1.0 - wd / ' + (PC ? '26.0' : '12.0') + '));',
    '    vec3 rw = vec3(rn.x, 0.0, rn.y), wn = normalize(mix(normal, wu, pud) + (viewMatrix * vec4(rw, 0.0)).xyz * pud); float nv = clamp(dot(wn, wv), 0.0, 1.0), fr = 0.03 + 0.97 * pow(1.0 - nv, 5.0);',
    kind === 2 ? '    float dk = 0.12 * wk + 0.4 * pud * wk;'
      : '    float dk = wk * (up > 0.5 ? 0.36 : 0.13 + 0.2 * smoothstep(0.62, 0.42, texture2D(cloudMap, vec2(vCw.x + vCw.y, vTp.y * 0.05) * 0.21).r)) + 0.25 * pud;',
    '    float wr = fr * mix((up > 0.5 ? 0.42 * smoothstep(0.7, 1.0, up) * gk : 0.16) * wk, 0.95 * min(1.0, wk * 2.5), pud);',
    '    vec3 R = reflect(-wv, wn); float ry = max(dot(R, wu), 0.0); vec3 rc = mix(fxW.rgb * 1.06, fxZ.rgb, smoothstep(0.05, 0.75, ry));',
    PC ? '    if (pud > 0.02) { vec3 Rw = R * mat3(viewMatrix); float cn = texture2D(cloudMap, (vCw * 0.0011 + Rw.xz) / (ry + 0.2) * 0.13).r; rc *= 0.72 + 0.62 * smoothstep(0.34, 0.66, cn);\n      rc *= mix(0.8, 1.0, smoothstep(0.03, 0.2, ry)); if (wd < 30.0) { vec3 Pw = (-vViewPosition - viewMatrix[3].xyz) * mat3(viewMatrix); rc = mix(rc, mix(fxW.rgb, vec3(dot(fxW.rgb, vec3(0.3, 0.6, 0.1))), 0.5) * 0.26, fxBlock(Pw, Rw) * smoothstep(30.0, 22.0, wd)); } }' : '    rc *= mix(0.78, 1.0, smoothstep(0.03, 0.2, ry));',
    '    reflectedLight.directDiffuse *= 1.0 - dk; reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse * (1.0 - dk), rc, wr);',
    '#if NUM_DIR_LIGHTS > 0', '    reflectedLight.indirectDiffuse += directLight.color * (vCloud * pow(max(dot(wn, normalize(directLight.direction + wv)), 0.0), mix(70.0, 420.0, pud)) * mix(0.12 * max(up, 0.25) * gk, 2.2, pud) * wk);', '#endif',
    PC ? ['    for (int i = 0; i < 2; i++) if (fxL[i * 2].w > 0.0) {',                     // 총구 불꽃과 폭발이 젖은 바닥에 길게 비친다
      '      vec3 fl = (viewMatrix * vec4(fxL[i * 2].xyz, 1.0)).xyz + vViewPosition; float fd = length(fl), fa = clamp(1.0 - fd / (fxL[i * 2].w * 1.6), 0.0, 1.0);',
      '      reflectedLight.indirectDiffuse += fxL[i * 2 + 1].rgb * (fa * fa * pow(max(dot(wn, normalize(fl / (fd + 1e-3) + wv)), 0.0), mix(24.0, 160.0, pud)) * mix(0.12, 0.7, pud) * wk * step(0.3, up)); }'].join('\n') : '',
    '  } }'].filter((l) => l).join('\n');
  G.cloudify = function (mat) {
    const prev = mat.onBeforeCompile, src = prev.toString(), ground = /vTw/.test(src), wet = ground ? 2 : /texArr (world|local)/.test(src) || (mat.defines && mat.defines.FL_ROCK) ? 1 : 0, key = src + '|cloud' + wet;   // 셰이더를 같이 쓰는 기준: 원래 고치던 내용 + 구름 그림자
    mat.onBeforeCompile = function (sh, r) {
      prev.call(this, sh, r);
      sh.uniforms.cloudMap = cloudU.map; sh.uniforms.cloudP = cloudU.p; sh.uniforms.fxR = { value: fxR }; sh.uniforms.fxZ = { value: fxZ }; if (PC && wet) sh.uniforms.rm = RM;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D cloudMap;\nuniform vec4 cloudP;\nvarying float vCloud;\nvarying vec2 vCw;')
        .replace('#include <worldpos_vertex>', ['#include <worldpos_vertex>', '{ vec4 cw = vec4(transformed, 1.0);', '#ifdef USE_INSTANCING', '  cw = instanceMatrix * cw;', '#endif',
          '  vCw = (modelMatrix * cw).xz; vec2 cu = vCw * 0.0025 + cloudP.xy;',
          '  float cn = texture2D(cloudMap, cu).r * 0.62 + texture2D(cloudMap, cu * 2.7 + 0.37).r * 0.38;',
          '  vCloud = 1.0 - cloudP.w * smoothstep(0.5 - cloudP.z, 0.7 - cloudP.z, cn); }'].join('\n'));
      sh.fragmentShader = (wet ? '#define FX_OWNWET\n' : '#if defined(FL_LEAF) || defined(GR_LEAF)\n#define FX_OWNWET\n#endif\n') + sh.fragmentShader.replace('#include <common>', '#include <common>\n' + (wet ? PARS : 'varying float vCloud;'))
        .replace('#include <aomap_fragment>', wet ? WETFN(wet) : '#include <aomap_fragment>\nreflectedLight.directDiffuse *= vCloud;\n#ifdef FX_OWNWET\nreflectedLight.indirectDiffuse *= 1.0 - 0.16 * fxW.w;\n#endif');
    };
    mat.customProgramCacheKey = () => key;
    return mat;
  };

  const lin = new THREE.Color();
  const raw = (hex, out, k) => { out.r = ((hex >> 16) & 255) / 255 * k; out.g = ((hex >> 8) & 255) / 255 * k; out.b = (hex & 255) / 255 * k; return out; };   // 화면에 찍힐 색 그대로(변환하지 않는다)
  const fogBase0 = new THREE.Color();                          // 노출을 곱하기 전의 안개 색
  G.skyIdx = 0; G.nightK = 0; G.skyCode = 0;

  /* ---- 하늘 한 벌을 숫자 한 줄로 ---- 날씨가 판 안에서 바뀌므로(weather.js) 하늘의 모든 값을 수로 펴 두고 섞는다.
     앞의 33칸은 빛깔(24칸까지는 선형 빛, 그 뒤는 화면에 찍히는 색 그대로), 나머지는 수 하나씩이다 */
  const K = (G.SKYK = { sunC: 0, hs: 3, hg: 6, hz: 9, md: 12, zn: 15, ct: 18, cb: 21, fg: 24, fs: 27, fm: 30, gs: 33, gh: 36, sunI: 39, hemi: 40, cover: 41, ci: 42, cs: 43, glow: 44, band: 45, fa: 46, near: 47, far: 48, low: 49, gain: 50, lift: 51, sat: 52, ex: 53, night: 54, wet: 55, rain: 56, N: 57 });
  G.skyVec = function (S, out) {
    const v = out || new Float32Array(K.N), e = Math.pow(FK, S.fe === undefined ? 1 : S.fe), or = (x, d) => (x === undefined ? d : x);
    for (const k of ['sunC', 'hs', 'hg', 'hz', 'md', 'zn', 'ct', 'cb']) { lin.setHex(S[k]); v[K[k]] = lin.r; v[K[k] + 1] = lin.g; v[K[k] + 2] = lin.b; }
    for (const k of ['fg', 'fs', 'fm']) { raw(S[k], lin, 1); v[K[k]] = lin.r; v[K[k] + 1] = lin.g; v[K[k] + 2] = lin.b; }
    for (let i = 0; i < 3; i++) { v[K.gs + i] = S.gs[i]; v[K.gh + i] = S.gh[i]; }
    v[K.sunI] = S.sunI; v[K.hemi] = S.hemi; v[K.cover] = S.cover; v[K.ci] = S.ci; v[K.cs] = S.cs || 0; v[K.glow] = or(S.glow, 1); v[K.band] = S.band; v[K.fa] = S.fa || 0;
    v[K.near] = S.fog[0] * e; v[K.far] = S.fog[1] * e; v[K.low] = S.low ? 1 / S.low : 0; v[K.gain] = S.gain ? S.gain - 1 : 0;
    v[K.lift] = S.lift || 0; v[K.sat] = S.sat; v[K.ex] = S.ex || 1; v[K.night] = S.night || 0; v[K.wet] = S.wet || 0; v[K.rain] = S.rain ? 0.85 : S.drizzle ? S.drizzle * 0.8 : 0;
    return v;
  };
  const VEC = SKIES.map((s) => G.skyVec(s)), V = new Float32Array(VEC[0]);      // V: 지금 하늘
  /* 하늘 원반(해·달)의 방향과 햇빛의 방향. 햇빛은 0.25도씩 끊어 옮긴다: 그림자 그림의 점들이 프레임마다 기어가지 않게 */
  const DISC = new THREE.Vector3().copy(SUN), CUT = Math.cos(0.25 * Math.PI / 180);
  const X = (G.skyX = { moon: 0, disc: 1, star: 0, bow: 0, flash: 0, fx: 0, fy: 0.3, fz: 1, speed: 1, wa: 0.527, storm: 0, shelf: 0 });      // 달인가, 원반이 보이는 정도, 별, 무지개, 번개(세기와 방향), 구름이 흐르는 빠르기
  const hold = new THREE.Color();
  /* v를 지금 하늘로 삼는다. disc 하늘에 뜬 해(달)의 방향, now면 햇빛도 끊지 않고 바로 옮긴다. 셰이더는 다시 만들지 않고 값만 바꾼다 */
  G.skyPaint = function (v, disc, now) {
    if (v !== V) V.set(v);
    const U = skyMat.uniforms, set = (c, k) => { c.r = V[k]; c.g = V[k + 1]; c.b = V[k + 2]; };
    G.nightK = V[K.night];
    DISC.copy(disc).normalize();
    hold.r = DISC.x; hold.g = Math.max(DISC.y, 0.13); hold.b = DISC.z;                                   // 해가 수평선에 닿아도 그림자를 드리우는 빛은 7도 아래로 내려가지 않는다
    const l = Math.hypot(hold.r, hold.g, hold.b); hold.r /= l; hold.g /= l; hold.b /= l;
    if (now || SUN.x * hold.r + SUN.y * hold.g + SUN.z * hold.b < CUT) SUN.set(hold.r, hold.g, hold.b);
    set(sun.color, K.sunC); set(hemi.color, K.hs); set(hemi.groundColor, K.hg);
    set(U.horizon.value, K.hz); set(U.middle.value, K.md); set(U.zenith.value, K.zn); set(U.sunCol.value, K.sunC); set(U.cTop.value, K.ct); set(U.cBase.value, K.cb);
    U.kA.value[0] = V[K.cover]; U.kA.value[3] = X.star;
    U.kB.value[1] = V[K.glow]; U.kB.value[2] = V[K.ci]; U.kB.value[3] = V[K.band];
    U.kC.value[0] = X.moon; U.kC.value[1] = X.disc; U.kC.value[2] = X.bow;
    { const c = G.clamp((V[K.cover] - 0.12) / 0.17, 0, 1), g = U.kG.value; U.kC.value[3] = c * c * (3 - 2 * c); g[0] = -Math.cos(X.wa); g[1] = -Math.sin(X.wa); g[2] = X.storm; g[3] = X.shelf; }
    cloudU.p.value.z = V[K.cover] + GC; cloudU.p.value.w = V[K.cs];
    set(fogBase0, K.fg); G.fogBase.color.copy(fogBase0);
    G.fogBase.near = V[K.near]; G.fogBase.far = V[K.far];
    const hl = Math.hypot(DISC.x, DISC.z) || 1;
    fxA[0] = DISC.x / hl; fxA[1] = DISC.z / hl;
    for (let k = 0; k < 3; k++) { fxB[k] = V[K.fs + k]; fxC[k] = V[K.fm + k]; fxS[k] = V[K.gs + k]; fxH[k] = V[K.gh + k]; fxW[k] = G.lerp(V[K.hz + k], V[K.zn + k], 0.2); fxZ[k] = V[K.zn + k]; }
    PUFF.setRGB(V[K.ct] * 0.8 + V[K.hz] * 0.2, V[K.ct + 1] * 0.8 + V[K.hz + 1] * 0.2, V[K.ct + 2] * 0.8 + V[K.hz + 2] * 0.2);
    fxS[3] = V[K.lift]; fxH[3] = V[K.sat]; fxW[3] = V[K.wet];
    seaLight();
    const D = VEC[0], pl = G.fxU.pl.value, at = (q, k) => q[K.hs + k] * q[K.hemi] * 0.8 + q[K.sunC + k] * q[K.sunI] * 0.5;      // 먼지가 받는 빛을 맑은 낮과 견준 것
    pl.set(Math.pow((at(V, 0) / at(D, 0)) * V[K.ex], 0.45), Math.pow((at(V, 1) / at(D, 1)) * V[K.ex], 0.45), Math.pow((at(V, 2) / at(D, 2)) * V[K.ex], 0.45));
    if (G.wetK) G.wetK.value = V[K.wet] < 0.02 ? 0 : V[K.wet];  // 땅과 풀이 젖어 짙어진다
  };
  const dir0 = new THREE.Vector3();
  /* 하늘을 정한다. 0~7은 붙박이 하늘(대기실, 연습장, 시험). 16부터는 판마다의 날씨 씨앗: 시각에 따라 바뀌는 하늘(weather.js)을 시작한다 */
  G.setSky = function (i) {
    i = typeof i === 'number' && i >= 0 && i < 4294967296 ? Math.floor(i) : 0;
    if (i >= 16 && G.weatherStart) { exK = 1; G.skyCode = i; G.weatherStart(i); G.renderer.shadowMap.needsUpdate = true; return; }
    if (i >= SKIES.length || SKIES[i].live) i = 0;
    const S = SKIES[i];
    G.skyIdx = i; G.skyCode = 0;
    X.moon = X.star = S.night ? 1 : 0; X.disc = 1; X.bow = 0; X.flash = 0; X.speed = 1; X.storm = S.rain ? 0.6 : 0; X.shelf = 0; X.wa = 0.527;
    G.skyPaint(VEC[i], dir0.set(S.sun[0], S.sun[1], S.sun[2]), true);
    exK = 1; G.renderer.toneMappingExposure = EX * V[K.ex];
    G.renderer.shadowMap.needsUpdate = true;
    if (G.weatherStill) G.weatherStill(S, V);                  // 붙박이 하늘의 비·바람·젖은 정도
  };
  /* 바다 셰이더(water.js)는 조명을 받지 않는다: 밤과 흐린 날에는 물빛을 그만큼 어둡게 하고, 하늘 돔이 그리는 먼바다에도 같은 물빛을 쓴다 */
  let seaC = null;
  const PUFF = (G.puffCol = new THREE.Color(1, 1, 1));             // 비행선 곁을 스치는 낮은 구름의 빛깔(weather.js가 flight2.js의 구름에 건넨다)
  const farLi = { value: new THREE.Vector3(1, 1, 0.3) };
  function seaLight() {
    if (!seaMat) G.scene.traverse((o) => { const m = o.material; if (m && m.uniforms && m.uniforms.shallow && m.uniforms.deep && m.uniforms.foam) seaMat = m; });
    if (!seaMat) return;                                       // 바다는 하늘보다 나중에 만들어진다('init'에서 한 번 더 맞춘다)
    const U = skyMat.uniforms, n = V[K.night], gl = G.clamp(V[K.sunI] / 1.6, 0, 1) * Math.min(1, 0.35 + V[K.glow]);      // 해가 구름에 가리면 물 위의 반짝임도 사라진다
    if (G.setWaterSky) G.setWaterSky(DISC, hold.copy(U.sunCol.value).multiplyScalar(gl), U.zenith.value, U.horizon.value);
    const u = seaMat.uniforms;
    if (!seaC) seaC = [u.deep.value.clone(), u.shallow.value.clone(), u.foam.value.clone()];
    const d = G.clamp(0.42 + V[K.sunI] * SUN.y * 0.4 + V[K.hemi] * 0.1, 0.55, 1), gr = G.clamp((V[K.cover] - 0.12) / 0.34, 0, 1) * (1 - 0.6 * n), k = (d + (0.09 - d) * Math.min(1, n * 1.15)) * (1 - 0.42 * gr);
    u.deep.value.copy(seaC[0]).multiplyScalar(k); u.shallow.value.copy(seaC[1]).lerp(hold.setRGB(0.11, 0.17, 0.18), 0.62 * gr).multiplyScalar(k);      // 구름이 두꺼우면 얕은 물의 옥빛도 가라앉는다
    u.foam.value.copy(seaC[2]).multiplyScalar((d + (0.12 - d) * Math.min(1, n * 1.15)) * (1 - 0.74 * gr));
    U.seaC.value.copy(u.deep.value); if (u.skyCol) U.seaS.value.copy(u.skyCol.value);
  }

  let qOff = false, qSkip = 0, frame = 0;
  function shadowMode() {
    const r = G.renderer, q = G.opt.shadow;
    r.shadowMap.type = q === 2 ? THREE.PCFShadowMap : THREE.BasicShadowMap;
    sun.castShadow = q > 0;
    r.shadowMap.needsUpdate = true;
    G.scene.traverse((o) => { if (o.material && !o.material.isShaderMaterial) o.material.needsUpdate = true; });
  }

  /* 그림자를 그리는 넓이(가운데에서 끝까지, m)와 그림 크기. 넓이의 3분의 1쯤은 보고 있는 쪽으로 밀어 놓는다 */
  const SE = PC ? 88 : 50, SM = PC ? 4096 : 2048, SD = 230;
  G.initRender = function () {
    const r = G.renderer, scene = G.scene;
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = EX;
    r.shadowMap.enabled = true;

    const S = SKIES[0];
    raw(S.fg, fogBase0, 1);
    G.fogBase = { color: fogBase0.clone(), near: S.fog[0], far: S.fog[1] };
    scene.background = fogBase0.clone();
    scene.fog = new THREE.Fog(0, S.fog[0], S.fog[1]);
    scene.fog.color.copy(fogBase0);

    hemi = new THREE.HemisphereLight(S.hs, S.hg, S.hemi);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(S.sunC, S.sunI);
    const ms = Math.min(SM, r.capabilities.maxTextureSize);
    sun.shadow.mapSize.set(ms, ms); sun.shadow.radius = PC ? 1.5 : 1.2;
    const sc = sun.shadow.camera;
    sc.left = -SE; sc.right = SE; sc.top = SE; sc.bottom = -SE; sc.near = 10; sc.far = SD * 2;
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06;
    scene.add(sun, sun.target);
    shadowMode();
    G.onOpt((k) => { if (k === 'shadow') shadowMode(); });

    const ct = (cloudU.map.value = cloudTex()), col = () => ({ value: new THREE.Color() });
    cloudU.p.value.set(0, 0, S.cover + GC, S.cs);
    /* 하늘: 세 단계 하늘빛, 해(달)와 해무리, 두께와 볕·그늘이 있는 구름, 새털구름, 별. 수평선 가까이는 안개 색과 똑같이 맞춰(화면에 찍히는 색으로 섞는다) 먼 땅·먼바다가 하늘과 이음매 없이 이어지고,
       수평선 아래에는 끝없는 바다를 그린다(바다 판이 끝난 뒤에도 물이 이어진다). 다른 물체를 다 그린 뒤 빈 곳에만 그린다 */
    /* 두꺼운 구름층(흐림·먹구름·천둥비·재): 뭉게구름 무늬를 늘리는 대신 하늘을 통째로 덮는 층을 따로 그린다. 바람이 불어오는 쪽부터 덮여 오고, 밑면에는 큰 덩어리와 둥근 배가 겹쳐 보인다.
       kC.w 덮인 정도 / kG: 바람이 불어오는 쪽(x, z), 먹구름의 세기, 구름 턱의 세기(비가 오기 직전, 다가오는 쪽 하늘에 걸리는 검은 턱) */
    const DECK = ['    if (kC.w > 0.0) {',
      '      vec2 dn = dir.xz / max(length(dir.xz), 1e-3), b = dir.xz / (h + 0.17) * 0.11; float ap = dot(dn, kG.xy) * (1.0 - smoothstep(0.35, 0.95, h));',
      '      vec4 w0 = texture2D(noise, b * 0.29 + wind * 0.5); float n1 = texture2D(noise, b * 0.66 + w0.rg * 0.13 + wind * 1.1).r, n2 = texture2D(noise, b * 1.45 + vec2(n1, w0.g) * 0.13 + wind * 1.4).g;',
      '      float m = w0.r * 0.5 + n1 * 0.42 + (0.5 - n2) * 0.13, rel = 0.0;',
      PC ? '      float n3 = texture2D(noise, b * 4.1 + vec2(n2, n1) * 0.16 + wind * 1.9).r, n4 = texture2D(noise, b * 9.7 + n3 * 0.1 + wind * 2.6).r; m += (n3 - 0.5) * 0.24 + (n4 - 0.5) * 0.12; rel = (n1 - texture2D(noise, b * 0.66 + w0.rg * 0.13 + wind * 1.1 + dn * 0.035).r) * 1.9 + (n2 - 0.45) * 0.34 + (n3 - 0.5) * 0.55 + (n4 - 0.5) * 0.42;' : '      rel = (n2 - 0.45) * 0.6;',
      '      float th = 0.98 - kC.w * 0.86 - ap * 0.2 * (1.0 - kC.w), dd = smoothstep(th, th + 0.12, m) * smoothstep(0.0, 0.12, kC.w), sk = smoothstep(0.3, 0.74, m);',
      '      vec3 dc = mix(cTop, cBase, clamp(sk - rel, 0.0, 1.0)); dc = mix(dc, dc * 0.7, sk * sk * kG.z * 0.6);',
      '      dc = mix(dc, dc * (0.62 + 0.38 * smoothstep(0.7, -0.6, ap)), kG.z) + halo * 0.3 * (1.0 - sk);',
      '      dc = mix(dc, horizon, 0.6 * smoothstep(0.3, 0.02, h) * (1.0 - 0.55 * kG.z * smoothstep(-0.2, 0.9, ap)));',
      '      if (kG.z > 0.0) {',                                    // 구름 턱과, 그 밑에 걸린 먼 빗줄기 장막
      '        float az = texture2D(noise, dn * 0.42 + wind * 0.4).r, he = 0.13 + 0.12 * (az - 0.5) + 0.03 * n1, sf = kG.w * smoothstep(0.0, 0.75, ap);',
      '        vec3 lip = (cBase * 0.8 + dc * 0.2) * (0.45 + 0.75 * texture2D(noise, vec2(dn.x + dn.y, h * 5.0) * 0.6 + w0.rg * 0.1).r); dc = mix(dc, lip, sf * smoothstep(he - 0.012, he + 0.014, h) * smoothstep(he + 0.26, he + 0.05, h));',
      '        float cu = smoothstep(0.42, 0.62, az) * smoothstep(0.24, 0.08, h) * kG.z * (0.55 + 0.45 * texture2D(noise, dn * 4.0 + vec2(h * 1.2, 0.0) + wind * 2.0).r); dc = mix(dc, mix(cBase, horizon, 0.3), cu * 0.65 * (1.0 - sf * smoothstep(he, he + 0.03, h))); }',
      '      float da = dd * smoothstep(0.012, 0.07, h); col = mix(col, dc, da); a = max(a, da); }'].join('\n');
    skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      defines: { NS: PC ? 5 : 2 },
      uniforms: { sunDir: { value: DISC }, horizon: col(), middle: col(), zenith: col(), sunCol: col(), cTop: col(), cBase: col(), seaC: col(), seaS: col(),
        kA: { value: V4() }, kB: { value: V4() }, kC: { value: V4() }, kF: { value: V4() }, kG: { value: V4() }, noise: { value: cloudTex.sky },
        fxD: { value: fxD }, fogNear: { value: 1 }, fogFar: { value: 2 }, fxA: { value: fxA }, fxB: { value: fxB }, fxC: { value: fxC }, fxS: { value: fxS }, fxH: { value: fxH } },
      vertexShader: 'varying vec3 vDir;\nvoid main(){ vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.999999; }',
      fragmentShader: [
        'uniform vec3 sunDir, horizon, middle, zenith, sunCol, cTop, cBase, seaC, seaS; uniform vec4 kA, kB, kC, kF, kG, fxA, fxB, fxC, fxD; uniform float fogNear, fogFar; uniform sampler2D noise; varying vec3 vDir;',
        FOGFN,
        'float h21(vec2 p) { vec2 q = fract(p * vec2(0.4827, 0.92736)); return fract((q.x + 0.48) * (q.y + 1.21) * (q.x * 3.3 + q.y + 1.0) * 54.43); }',
        /* 구름의 짙기: 큰 덩어리(r)에 크고 작은 둥근 뭉치(g를 뒤집은 것)를 얹어 뭉게구름의 볼록한 가장자리를 낸다 */
        PC ? 'float dens(vec2 u) { return texture2D(noise, u * 0.9).r * 0.62 - texture2D(noise, u * 1.9 + 0.2).g * 0.2 - texture2D(noise, u * 4.7 + 0.37).g * 0.16 + texture2D(noise, u * 6.7 + 0.61).r * 0.16 - texture2D(noise, u * 15.1 + 0.11).g * 0.1 + 0.32; }'
          : 'float dens(vec2 u) { return texture2D(noise, u).r * 0.58 + texture2D(noise, u * 3.3 + 0.37).r * 0.4; }',
        PC ? 'float den1(vec2 u) { return texture2D(noise, u * 0.9).r * 0.62 - texture2D(noise, u * 1.9 + 0.2).g * 0.2 - texture2D(noise, u * 4.7 + 0.37).g * 0.08 + 0.31; }'
          : 'float den1(vec2 u) { return texture2D(noise, u).r * 0.6 + texture2D(noise, u * 3.3 + 0.37).r * 0.34; }',
        'vec3 stars(vec3 d, float n, float dens1) {',             // 별: 하늘을 칸으로 나눠 칸마다 하나씩(없는 칸이 많다), 밝기와 빛깔이 조금씩 다르고 반짝인다
        '  vec2 p = d.xz / (1.0 + abs(d.y)) * n, id = floor(p), f = fract(p) - 0.5; float r = h21(id);',
        '  if (r > dens1) return vec3(0.0);',
        '  float k = h21(id + 9.7), q = length(f - (vec2(h21(id + 3.1), h21(id + 5.3)) - 0.5) * 0.7);',
        '  return mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.86, 0.7), h21(id + 1.9)) * smoothstep(0.045 + 0.05 * k, 0.0, q) * (0.25 + 1.6 * k * k * k) * (0.8 + 0.2 * sin(kA.y * (2.0 + 4.0 * k) + r * 90.0));',
        '}',
        'void main(){',
        '  vec3 dir = normalize(vDir); float h = max(dir.y, 0.0), s = max(dot(dir, sunDir), 0.0), a = 0.0;',
        '  vec3 col = mix(mix(horizon, middle, smoothstep(0.0, 0.26, h)), zenith, smoothstep(0.1, 0.8, h));',
        '  vec3 halo = sunCol * (pow(s, 5.0) * 0.08 + pow(s, 26.0) * 0.16 + pow(s, 240.0) * 0.5 + pow(s, 2200.0) * 1.2) * kB.y;',
        '  if (h > 0.012) {',
        '    if (kA.w > 0.0) {',
        '      col += (stars(dir, 46.0, 0.34) + stars(dir.zyx * vec3(1.0, 1.0, -1.0), 88.0, 0.3) * 0.5) * smoothstep(0.03, 0.3, h) * kA.w * (1.0 - kC.w);',
        '      float mw = dot(dir, normalize(vec3(0.5, 0.35, 0.79))); col += vec3(0.05, 0.065, 0.1) * exp(-mw * mw * 22.0) * (0.35 + texture2D(noise, dir.xz * 0.8).r) * smoothstep(0.05, 0.4, h) * kA.w * (1.0 - kC.w); }',   // 은하수
        '    if (kC.x > 0.5) { float md = smoothstep(0.99962, 0.99972, s) * kC.y; vec3 mp = dir - sunDir; col = mix(col, vec3(1.9, 1.95, 1.9) * (0.62 + 0.6 * texture2D(noise, mp.xy * 5.0 + 0.2).r), md); }',   // 달: 얼룩이 비친다
        '    else col += sunCol * smoothstep(0.99955, 0.99985, s) * 7.0 * min(1.0, kB.y) * kC.y;',
        '    vec2 wind = vec2(kA.y * 0.0035, kA.y * 0.0012), base = dir.xz / (h + 0.11) * 0.11;',
        '    if (kB.z > 0.0) { vec2 cu = vec2(dot(base, vec2(0.8, 0.6)) * 0.55, dot(base, vec2(-0.6, 0.8)) * 1.9) + wind * 0.5;',      // 새털구름: 높고 얇은 결
        '      float c = texture2D(noise, cu).b * texture2D(noise, base * 0.5 + 0.7).r; col = mix(col, cTop + halo * 0.6, smoothstep(0.2, 0.62, c) * kB.z * 0.6 * smoothstep(0.03, 0.35, h)); }',
        '    vec3 cc = vec3(0.0); vec2 sd = sunDir.xz * 0.014; float lf = (0.52 - texture2D(noise, base * 0.23 + wind * 0.6 + 0.13).r) * 0.46;',      // 큰 결: 구름이 몰린 데와 트인 데가 갈린다
        '    if (kC.w < 0.97) for (int i = 0; i < NS; i++) {',                       // 구름: 밑에서 위로 얇은 판을 겹쳐 두께를 낸다. 해 쪽으로 조금 옮긴 곳이 더 두꺼우면 그늘진다
        '      float t = float(i) / float(NS); vec2 u = base * (1.0 + t * 0.045) + wind;',
        '      float n = dens(u), th = 0.5 - min(kA.x, 0.2) + lf + t * (NS > 2 ? 0.1 : 0.08), d = smoothstep(th, th + (NS > 2 ? 0.06 : 0.07), n) * (1.0 - a);',
        '      if (d > 0.0) { float lit = clamp(0.3 + (n - den1(u + sd)) * 4.5 + t * 0.75, 0.0, 1.0);',
        '        cc += (mix(cBase, cTop, lit) + halo * 0.55 * (1.0 - 0.6 * d)) * d * 0.8; a += d * 0.8; if (a > 0.97) break; }',
        '    }',
        '    a = min(a, 1.0); float fd = smoothstep(0.02, 0.24, h);',
        '    col = mix(col + halo, col, a * fd * 0.8); col = mix(col, cc / max(a, 1e-3), a * fd * 0.96);',
        DECK,
        /* 번개: 구름 속에서 번져 나오는 빛. 번쩍인 쪽의 구름이 결대로 환해져, 앞에 선 산과 건물이 검은 그림자로 드러난다 */
        '    if (kF.w > 0.0) { float fl = max(dot(dir, kF.xyz), 0.0), cn = texture2D(noise, base * 1.7 + wind).r; col += vec3(0.62, 0.72, 0.95) * kF.w * (0.05 + 0.95 * pow(fl, 7.0)) * (0.35 + 1.1 * cn * cn) * (0.35 + 0.65 * max(a, kC.w)); }',
        '  } else col += halo;',
        /* 무지개: 해를 등지고 41도쯤. 안쪽이 보랏빛, 바깥쪽이 붉고, 안쪽 하늘은 조금 밝고 바깥은 조금 어둡다. 바깥에 옅은 두 번째 무지개 */
        '  if (kC.z > 0.0 && h > 0.0) { float q = degrees(acos(clamp(dot(dir, -sunDir), -1.0, 1.0))), t1 = (q - 40.2) / 2.3, t2 = (53.6 - q) / 3.2, up = kC.z * smoothstep(0.0, 0.05, h) * (0.55 + 0.45 * smoothstep(0.5, 0.1, h));',
        '    vec3 r1 = clamp(vec3(1.35 - abs(t1 - 0.95) * 2.6, 1.15 - abs(t1 - 0.52) * 3.1, 1.2 - abs(t1 - 0.16) * 3.0), 0.0, 1.0) * smoothstep(-0.25, 0.1, t1) * smoothstep(1.25, 0.9, t1), r2 = clamp(vec3(1.35 - abs(t2 - 0.95) * 2.6, 1.15 - abs(t2 - 0.52) * 3.1, 1.2 - abs(t2 - 0.16) * 3.0), 0.0, 1.0) * smoothstep(-0.25, 0.1, t2) * smoothstep(1.25, 0.9, t2);',
        '    col = col * (1.0 + 0.07 * up * smoothstep(41.0, 39.0, q) - 0.06 * up * smoothstep(42.6, 44.0, q) * smoothstep(51.0, 49.0, q)) + (r1 * 0.3 + r2 * 0.07) * up * (0.4 + dot(col, vec3(0.4))); }',
        '  float cy = max(cameraPosition.y, 0.5), k = 1.0 - smoothstep(0.0, kB.w, h); k *= k; vec3 v = dir;',
        '  if (fxA.z > 0.015 && h > 0.0) k = max(k, smoothstep(0.015, 0.03, fxA.z) * smoothstep(fogNear, fogFar, fxA.w * exp(-fxA.z * cy) / (fxA.z * max(h, 0.004))));',      // 낮게 깔린 안개는 하늘도 땅 위의 것과 똑같은 식으로 가린다: 안개에 묻힌 언덕과 집이 맑은 하늘에 도드라지지 않게
        '  if (dir.y < 0.0) {',                                     // 수평선 아래: 끝없는 바다
        '    float far = min(cy / -dir.y, 60000.0); v = dir * far; k = max(fxFogK(v, cy), smoothstep(24000.0, 60000.0, far)); float f = 1.0 + dir.y; f *= f; col = mix(seaC, seaS, f * f * 0.55); }',
        '  gl_FragColor = vec4(col, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <encodings_fragment>',
        '  vec3 fc = fxFogC(v, k);',
        '  if (kA.z > 0.0 && h > 0.0) {',                          // 폭풍 속 하늘: 재구름이 두 겹으로 빠르게 휘돈다(수평선 가까이는 안개 색 그대로라 이음매가 없다)
        '    vec2 q = dir.xz / (h + 0.35), w = vec2(kA.y * 0.021, kA.y * 0.009); float a1 = texture2D(noise, q * 0.16 + w).r, a2 = texture2D(noise, q * 0.42 + w * 2.3 + a1 * 0.12).r, m = smoothstep(0.28, 0.74, a1 * 0.6 + a2 * 0.4);',
        '    fc *= mix(1.0, mix(0.5, 1.32, m), smoothstep(0.0, 0.3, h) * kA.z); }',
        '  gl_FragColor.rgb = mix(gl_FragColor.rgb, fc, max(k, kA.z * 0.92));',
        '  gl_FragColor.rgb += (h21(gl_FragCoord.xy) + h21(gl_FragCoord.yx + 0.37) - 1.0) / 255.0;',      // 어두운 하늘의 색 띠를 흩는다(세모꼴 잡음이라 띠가 남지 않는다)
        '}'].join('\n')
    });
    /* 효과 셰이더(fx2.js·fx3.js)가 같이 쓰는 값: 안개, 그리고 pl = 이 날씨에서 흰 먼지가 보이는 밝기와 빛깔(맑은 낮이 1) */
    const Y = skyMat.uniforms;
    G.fxU = { fxD: Y.fxD, fogNear: Y.fogNear, fogFar: Y.fogFar, fxA: Y.fxA, fxB: Y.fxB, fxC: Y.fxC, pl: { value: new THREE.Vector3(1, 1, 1) }, sunDir: Y.sunDir, sunCol: Y.sunCol, noise: Y.noise };
    G.fogGLSL = 'uniform float fogNear, fogFar; uniform vec4 fxA, fxB, fxC, fxD;\n' + FOGFN;
    G.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 12), skyMat);
    G.sky.renderOrder = 5; G.sky.frustumCulled = false;
    scene.add(G.sky);
    G.setSky(0);
  };

  /* 선형 색 c가 ACES 톤 매핑과 sRGB 변환을 거쳐 화면에 찍히는 값(three.js 셰이더와 같은 식) */
  G.shownColor = function (c, exposure) {
    const k = exposure / 0.6, r0 = c.r * k, g0 = c.g * k, b0 = c.b * k;
    const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
    const r1 = fit(0.59719 * r0 + 0.35458 * g0 + 0.04823 * b0), g1 = fit(0.076 * r0 + 0.90834 * g0 + 0.01566 * b0), b1 = fit(0.0284 * r0 + 0.13383 * g0 + 0.83777 * b0);
    const enc = (v) => { v = G.clamp(v, 0, 1); return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; };
    const out = new THREE.Color();
    out.r = enc(1.60475 * r1 - 0.53108 * g1 - 0.07367 * b1); out.g = enc(-0.10208 * r1 + 1.10813 * g1 - 0.00605 * b1); out.b = enc(-0.00327 * r1 - 0.07276 * g1 + 1.07602 * b1);
    return out;
  };

  /* 이어 붙여도 티 나지 않는 구름 무늬. r: 주기가 있는 값 잡음 네 겹(큰 덩어리, 땅의 구름 그림자도 이것을 쓴다), g: 뭉게뭉게한 세포 무늬(가장자리를 갉는다), b: 한쪽으로 늘어진 결(새털구름) */
  function cloudTex() {
    const S = 256, r = G.mulberry(31337), px = new Uint8Array(S * S * 4);
    const layer = (p, q, w) => { const a = new Float32Array(p * q); for (let i = 0; i < a.length; i++) a[i] = r(); return { p: p, q: q, w: w, a: a }; };
    const val = (l, x, y) => {
      const fx = (x * l.p) / S, fy = (y * l.q) / S, ix = Math.floor(fx), iy = Math.floor(fy), tx = G.smooth(fx - ix), ty = G.smooth(fy - iy), a = l.a, p = l.p;
      const y0 = (iy % l.q) * p, y1 = ((iy + 1) % l.q) * p, x0 = ix % p, x1 = (ix + 1) % p;
      return G.lerp(G.lerp(a[y0 + x0], a[y0 + x1], tx), G.lerp(a[y1 + x0], a[y1 + x1], tx), ty);
    };
    const A = [layer(8, 8, 0.5), layer(16, 16, 0.27), layer(32, 32, 0.15), layer(64, 64, 0.08)], B = [layer(4, 24, 0.5), layer(8, 64, 0.3), layer(16, 128, 0.2)];
    const cells = [10, 22].map((n) => { const a = new Float32Array(n * n * 2); for (let i = 0; i < a.length; i++) a[i] = r(); return { n: n, a: a }; });
    const worley = (c, x, y) => {
      const n = c.n, fx = (x * n) / S, fy = (y * n) / S, ix = Math.floor(fx), iy = Math.floor(fy);
      let m = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const k = (((iy + j + n) % n) * n + ((ix + i + n) % n)) * 2, dx = ix + i + c.a[k] - fx, dy = iy + j + c.a[k + 1] - fy, d = dx * dx + dy * dy;
        if (d < m) m = d;
      }
      return Math.min(1, Math.sqrt(m));
    };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let n = 0, w = 0;
      for (const l of A) n += l.w * val(l, x, y);
      for (const l of B) w += l.w * val(l, x, y);
      const k = (y * S + x) * 4;
      px[k] = n * 255; px[k + 1] = (worley(cells[0], x, y) * 0.6 + worley(cells[1], x, y) * 0.4) * 255; px[k + 2] = w * 255; px[k + 3] = 255;
    }
    const make = (mip) => {
      const t = new THREE.DataTexture(px, S, S, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mip; t.needsUpdate = true;
      return t;
    };
    /* 웅덩이가 생기는 무늬(WETFN의 pn과 같은 식): 발과 바퀴가 물을 디뎠는지 셈할 때 쓴다(wet.js) */
    const tx = (u, v) => px[(((Math.floor(v * S) % S) + S) % S * S + ((Math.floor(u * S) % S) + S) % S) * 4] / 255;
    G.puddleNoise = (x, z) => tx(x * 0.031, z * 0.031) * 0.55 + tx(x * 0.17 + 0.3, z * 0.17 + 0.3) * 0.45;
    cloudTex.sky = make(false);                                // 하늘용: 갈림길 안에서 읽으므로 작은 그림(밉맵)을 쓰지 않는다
    return make(true);
  }

  /* 성능에 맞춰 그림자를 아낀다(설정값은 건드리지 않는다): off면 끄고, skip이 1이면 두 프레임에 한 번만 다시 그린다 */
  G.shadowQuality = function (off, skip) {
    if (off !== qOff) {                                          // 빛의 수를 바꾸면 모든 셰이더를 다시 만들어 몇 초 멈춘다: 지도를 새로 그리지 않고, 모든 자리를 지도 밖(그늘 아님)으로 돌린다
      const h = sun.shadow; qOff = off; h.autoUpdate = !off;
      if (off) { h.needsUpdate = false; h.matrix.set(0, 0, 0, 9, 0, 0, 0, 9, 0, 0, 0, 9, 0, 0, 0, 1); } else { h.needsUpdate = true; G.renderer.shadowMap.needsUpdate = true; }
    }
    qSkip = skip; G.renderer.shadowMap.autoUpdate = !skip;
  };

  /* 폭풍 속에서는 하늘도 재색으로 */
  let stormS = 0;
  G.skyStorm = function (k) { stormS = k; skyMat.uniforms.kA.value[2] = k; };

  /* 번쩍이는 빛: 총구 불꽃·폭발이 둘레의 땅과 벽, 사람을 잠깐 밝힌다(밤에는 더 멀리). slot 0은 내 총, 1은 남의 총과 폭발(더 밝은 쪽이 이긴다) */
  const FL = [{ t: 0, T: 1, r: 0, g: 0, b: 0, k: 0 }, { t: 0, T: 1, r: 0, g: 0, b: 0, k: 0 }];
  G.flashLight = function (slot, x, y, z, r, g, b, rad, life) {
    const n = PC ? slot : 0, f = FL[n], nk = 0.45 + 2.6 * G.nightK, k = (r + g + b) * nk;
    if (f.t > 0 && f.k * (f.t / f.T) > k) return;
    f.t = f.T = life; f.r = r * nk; f.g = g * nk; f.b = b * nk; f.k = k;
    fxL[n * 8] = x; fxL[n * 8 + 1] = y; fxL[n * 8 + 2] = z; fxL[n * 8 + 3] = rad * (0.75 + 0.6 * G.nightK);
    paintLight(n, 1);
  };
  function paintLight(n, k) { const f = FL[n], j = n * 8 + 4; fxL[j] = f.r * k; fxL[j + 1] = f.g * k; fxL[j + 2] = f.b * k; }

  /* 눈의 적응: 지붕 밑에 들어가면 눈이 어둠에 익어 조금 밝아지고, 나오면 잠깐 눈부시다가 돌아온다 */
  let exK = 1, roofT = 0, roofed = false;
  function adapt(dt, P) {
    if ((roofT -= dt) <= 0) {
      roofT = 0.25;
      roofed = G.state === 'play' && P.alive && !P.air && !P.vehicle && G.rayBoxes(P.hx, P.hy + 0.15, P.hz, 0.001, 1, 0.001, 9) < 9;
    }
    exK += ((roofed ? 1.24 : 1) - exK) * (1 - Math.exp(-dt * (roofed ? 1.6 : 2.4)));
    G.renderer.toneMappingExposure = EX * V[K.ex] * exK;
    G.fogBase.color.copy(fogBase0).multiplyScalar(1 + (exK - 1) * 0.3);      // 안개 색은 노출을 거치지 않으므로 여기서 조금 맞춘다
  }

  let flWas = false;
  const ax = new THREE.Vector3(), ay = new THREE.Vector3(), cen = new THREE.Vector3(), cam = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  G.updateRender = function (dt) {
    const P = G.player, calm = G.state === 'title' || G.state === 'room';
    /* 그림자 영역은 나를 따라가되 보는 쪽으로 밀어 놓는다. 그림자 그림의 점 간격에 맞춰 옮겨, 움직여도 그림자 가장자리가 기어가지 않는다 */
    const push = calm ? 0 : SE * 0.4, fl = Math.hypot(P.fx || 0, P.fz || 0) || 1, cx = P.hx + ((P.fx || 0) / fl) * push, cz = P.hz + ((P.fz || 0) / fl) * push, gy = Math.max(0, G.heightAt(cx, cz));
    const cy = P.y > gy + 8 && (!P.air || calm) ? P.y : gy;     // 비행선 갑판처럼 높은 곳에 서 있으면 그 높이를 기준으로
    ax.crossVectors(UP, SUN).normalize(); ay.crossVectors(SUN, ax);
    const tx = (SE * 2) / sun.shadow.mapSize.x;
    cen.set(cx, cy, cz);
    const u = cen.dot(ax), v = cen.dot(ay);
    cen.addScaledVector(ax, Math.round(u / tx) * tx - u).addScaledVector(ay, Math.round(v / tx) * tx - v);
    sun.target.position.copy(cen); sun.position.copy(cen).addScaledVector(SUN, SD);
    const bolt = X.flash;                                        // 번개: 하늘빛이 잠깐 희푸르게 밝아진다(그림자는 그대로, 새하얗게 되지 않게 끝을 누른다)
    sun.intensity = V[K.sunI] * (1 - 0.55 * stormS); hemi.intensity = V[K.hemi] * (1 - 0.15 * stormS) + bolt * 1.5;
    if (bolt > 0 || flWas) { const q = (bolt * 1.5) / (V[K.hemi] + bolt * 1.5); hemi.color.r = G.lerp(V[K.hs], 0.62, q); hemi.color.g = G.lerp(V[K.hs + 1], 0.74, q); hemi.color.b = G.lerp(V[K.hs + 2], 1, q); flWas = bolt > 0; }
    G.sky.position.set(P.hx, 0, P.hz);
    const U = skyMat.uniforms;
    const fc = G.scene.fog.color, fq = 0.5 * bolt;               // 안개도 번개 빛을 받는다
    fxD[0] = fc.r + (0.72 - fc.r) * fq * 0.55; fxD[1] = fc.g + (0.8 - fc.g) * fq * 0.55; fxD[2] = fc.b + (0.92 - fc.b) * fq * 0.55;
    U.kF.value[0] = X.fx; U.kF.value[1] = X.fy; U.kF.value[2] = X.fz; U.kF.value[3] = bolt * (1 - stormS);
    U.kA.value[1] += dt * X.speed; U.fogNear.value = G.scene.fog.near; U.fogFar.value = G.scene.fog.far;
    const cp = cloudU.p.value;                                 // 구름 그림자는 하늘 구름이 흐르는 쪽으로 초속 5 m
    cp.x = (cp.x + dt * 0.0118 * X.speed) % 1; cp.y = (cp.y + dt * 0.0041 * X.speed) % 1;
    /* 높이 오를수록 공기가 맑아져 멀리 보인다: 비행선·낙하산에서 내려다본 바다와 섬이 하얗게 묻히지 않게. 땅 위(35 m 아래)에서는 안개 거리 그대로다 */
    G.camera.getWorldPosition(cam);
    const up = G.clamp((cam.y - 32) / 80, 0, 1), k = up * up * (3 - 2 * up), out = 1 - stormS, lw = V[K.low];
    fxA[2] = out * Math.max(lw, k / (PC ? 105 : 190)); fxA[3] = G.lerp(1, 1 + V[K.gain] - 0.38 * k * (1 - Math.min(1, lw * 20)), out) * (1 + 1.6 * k * Math.min(1, lw * 20) * out);      // 바다 안개는 하늘에서 내려다보면 땅을 덮은 흰 담요로 보인다
    G.fogBase.near = V[K.near] * (1 + 0.6 * k); G.fogBase.far = V[K.far] * (1 + (PC ? 0.35 : 0.1) * k);
    farLi.value.set(sun.intensity, hemi.intensity, 0.3 * G.clamp((V[K.far] / FK - 235) / 175, 0, 1) * out);
    const W = G.weather; fxR[0] = (fxR[0] + dt) % 1000; if (W) { fxR[1] = W.rain; fxR[2] = W.puddle; }
    fxB[3] = 0.9 * out; fxC[3] = V[K.fa] * out;
    adapt(dt, P);
    for (let n = 0; n < 2; n++) { const f = FL[n]; if (f.t > 0) { f.t -= dt; if (f.t <= 0) fxL[n * 8 + 3] = 0; else { const q = f.t / f.T; paintLight(n, q * q); } } }
    if (qSkip && ++frame % (qSkip + 1) === 0) G.renderer.shadowMap.needsUpdate = true;
  };
  /* 먼 섬들(water.js가 모양을 만든다)의 겉: 예전에는 안개 색 덩어리라, 공기가 맑아진 높은 곳에서 물가가 하얗게 떠 보였다.
     땅빛에 해와 하늘빛을 받고 다른 땅과 같은 안개에 잠긴다. 땅 위에서는 안개 거리 밖이라도 옅은 실루엣이 남는다 */
  let farM = null;
  function farSkin() {
    let o = null;
    G.scene.traverse((q) => { const m = q.material; if (m && m.uniforms && m.uniforms.haze && m.uniforms.dark) o = q; });
    if (!o) return;
    const U = skyMat.uniforms;
    o.layers.mask = 0;                                         // 예전 겉은 감추고(보이기·감추기를 water.js가 날씨 번호로 정한다) 같은 모양에 새 겉을 입힌다
    farM = new THREE.Mesh(o.geometry, new THREE.ShaderMaterial({ fog: false, uniforms: { fogNear: U.fogNear, fogFar: U.fogFar, fxA: U.fxA, fxB: U.fxB, fxC: U.fxC, fxD: U.fxD, fxS: U.fxS, fxH: U.fxH, sunDir: U.sunDir, sunC: { value: sun.color }, skyC: { value: hemi.color }, li: farLi },
        vertexShader: 'varying vec3 vN, vV; varying float vH; void main() { vN = normal; vec4 w = modelMatrix * vec4(position, 1.0); vH = w.y; vV = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: ['varying vec3 vN, vV; varying float vH; uniform vec3 sunDir, sunC, skyC, li;', G.fogGLSL,
          'void main() { vec3 n = normalize(vN); vec3 c = mix(vec3(0.42, 0.37, 0.26), mix(vec3(0.075, 0.115, 0.045), vec3(0.14, 0.125, 0.11), smoothstep(0.75, 0.55, n.y)), smoothstep(1.0, 5.0, vH));',
          ' gl_FragColor = vec4(c * (sunC * li.x * max(dot(n, sunDir), 0.0) + skyC * li.y * (1.05 + 0.4 * n.y)), 1.0);',
          ' #include <tonemapping_fragment>', ' #include <encodings_fragment>',
          ' float k = min(fxFogK(vV, cameraPosition.y), 1.0 - li.z * smoothstep(-1.0, 12.0, vH)); gl_FragColor.rgb = mix(gl_FragColor.rgb, fxFogC(vV, k), k); }'].join('\n') }));
    farM.position.copy(o.position); farM.frustumCulled = false; G.scene.add(farM);
  }
  G.on('init', () => { farSkin(); G.setSky(G.skyIdx); });      // 바다가 만들어진 뒤에 물빛까지 맞춘다
})();
