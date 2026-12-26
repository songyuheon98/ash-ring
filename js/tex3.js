/* 잿빛 고리 · tex3 — 재질의 결. 무늬(tex.js·tex2.js와 다른 파일이 G._tex.draw 뒤에 붙인 것)를 텍스처 배열 하나로 올리고,
   무늬의 밝기를 높이로 보아 요철과 윤기를 뽑아 빛에 반응하게 한다. 돌담은 울퉁불퉁하고 골함석은 골마다 빛이 갈린다.
   PC: 시작할 때는 거친 판(256)으로 띄우고, 대기실에서 쉬는 틈에 고운 판(512)과 요철 판을 한 장씩 만들어 바꿔 끼운다
   헤드셋: 거친 판 그대로 쓰고, 가까운 면만 화면 기울기로 요철을 낸다(텍스처를 더 읽지 않는다)
   G.texturize(mat, 'world' | 'local', scale) 재질에 끼우기 / G.TEXP[이름] = [요철, 윤기, 금속, 물때] */
(function () {
  'use strict';
  const G = window.G, T = G._tex, S = T.S, HD = !G.isQuest, MAX = 32;
  G.TEXP = {
    grass: [0.4, 0, 0, 0], dirt: [0.6, 0.02, 0, 0], rock: [0.9, 0.05, 0, 0.25], plaster: [0.34, 0.04, 0, 0.36], concrete: [0.42, 0.07, 0, 0.6], wood: [0.8, 0.12, 0, 0.3],
    ribbed: [1.5, 0.42, 0.6, 0.45], roof: [0.34, 0.09, 0, 0.2], stone: [1.15, 0.06, 0, 0.35], steel: [1.6, 0.36, 0.5, 0.4],
    paper: [0.14, 0.04, 0, 0], tile: [0.45, 0.75, 0, 0.1], check: [0.16, 0.42, 0, 0], giwa: [1.15, 0.26, 0, 0.2], giwaZ: [1.15, 0.26, 0, 0.2], ribZ: [1.5, 0.42, 0.6, 0.25], brick: [0.85, 0.05, 0, 0.45], cloth: [0.35, 0.02, 0, 0]
  };
  const DEF = [0.6, 0.06, 0, 0.2], GRAIN = { ribbed: 0.02, steel: 0.02, ribZ: 0.02, tile: 0.03, check: 0.04, paper: 0.05, cloth: 0.06 };
  const texP = { value: [] }, texK = (G.texK = { value: 1 }), nrm = { value: null }, nameOf = (i) => { for (const k in G.TEX) if (G.TEX[k] === i) return k; return ''; };

  /* 무늬 한 장을 n = 256·k 크기로 그려 아래위를 뒤집어 돌려준다. k가 2면 붓질은 두 배로 곱고, 점으로 찍은 바탕은 늘린 뒤 고운 알갱이를 얹는다 */
  function paint(i, k) {
    const n = S * k, c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (k > 1) {
      const t = document.createElement('canvas'), tg = t.getContext('2d', { willReadFrequently: true }), set = g.setTransform.bind(g);
      g.putImageData = (im) => { t.width = im.width; t.height = im.height; tg.putImageData(im, 0, 0); g.drawImage(t, 0, 0, im.width, im.height); };
      g.setTransform = (a, b, p, d, e, f) => set(a * k, b * k, p * k, d * k, e * k, f * k);
      set(k, 0, 0, k, 0, 0);
    }
    T.seed(i); T.draw[i](g);
    const src = g.getImageData(0, 0, n, n).data, out = new Uint8Array(n * n * 4), am = k > 1 ? (GRAIN[nameOf(i)] || 0.12) : 0;
    for (let y = 0; y < n; y++) out.set(src.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4);
    if (am) for (let q = 0; q < out.length; q += 4) { const m = 1 + (T.rnd() - 0.5) * am; out[q] = Math.min(255, out[q] * m); out[q + 1] = Math.min(255, out[q + 1] * m); out[q + 2] = Math.min(255, out[q + 2] * m); }
    return out;
  }
  /* 밝기 → 높이(3×3으로 고른다). 알파 칸에 담아 두면 헤드셋에서 같은 한 번의 읽기로 요철을 낸다 */
  const FOLD = { ribbed: 1, steel: 1, ribZ: 2 };              // 골진 철판: 긁힌 자국과 녹은 높이가 아니다. 골의 줄 평균만 높이로 본다(1 세로 골, 2 가로 골)
  function height(d, n, times, name) {
    const h = new Float32Array(n * n), t = new Float32Array(n * n), m = n - 1, f = FOLD[name];
    for (let i = 0; i < n * n; i++) h[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.6 + d[i * 4 + 2] * 0.1) / 255;
    for (let r = 0; r < times; r++) {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = y * n; t[o + x] = (h[o + ((x - 1) & m)] + h[o + x] * 2 + h[o + ((x + 1) & m)]) * 0.25; }
      for (let y = 0; y < n; y++) { const a = ((y - 1) & m) * n, b = y * n, c = ((y + 1) & m) * n; for (let x = 0; x < n; x++) h[b + x] = (t[a + x] + t[b + x] * 2 + t[c + x]) * 0.25; }
    }
    if (f) {
      const a = new Float32Array(n);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) a[f === 1 ? x : y] += h[y * n + x] / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = a[f === 1 ? x : y] + (h[y * n + x] - a[f === 1 ? x : y]) * 0.06;
    }
    for (let i = 0; i < n * n; i++) d[i * 4 + 3] = Math.max(1, Math.min(255, h[i] * 255));
    return h;
  }
  /* 높이 → 기울기(R 가로, G 세로), B 윤기(밝고 녹슬지 않은 데가 번들거린다) */
  function relief(d, h, n) {
    const o = new Uint8Array(n * n * 4), m = n - 1, soft = (v) => 127.5 + 127.5 * (v / (1 + Math.abs(v)));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, q = i * 4;
      o[q] = soft((h[y * n + ((x + 1) & m)] - h[y * n + ((x - 1) & m)]) * 8); o[q + 1] = soft((h[((y + 1) & m) * n + x] - h[((y - 1) & m) * n + x]) * 8);
      o[q + 2] = Math.max(0, Math.min(255, 128 + (h[i] - 0.72) * 340 - Math.max(0, d[q] - d[q + 2] - 14) * 3)); o[q + 3] = 255;
    }
    return o;
  }
  function arr(data, n, z, srgb) {
    const t = new THREE.DataArrayTexture(data, n, n, z);
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; if (srgb) t.encoding = THREE.sRGBEncoding;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = Math.min(HD ? 8 : 4, G.renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
    return t;
  }
  const params = () => { for (let i = 0; i < MAX; i++) { const p = G.TEXP[nameOf(i)] || DEF; texP.value[i] = new THREE.Vector4(p[0], p[1], p[2], p[3]); } };

  /* 재질 여러 장을 텍스처 배열 하나로: 그리기 호출 하나로 여러 재질을 쓸 수 있다 */
  G.initTex = function () {
    const n = T.draw.length, data = new Uint8Array(S * S * 4 * n);
    for (let i = 0; i < n; i++) { const d = paint(i, 1); height(d, S, 1, nameOf(i)); data.set(d, i * S * S * 4); }
    G.texArr = arr(data, S, n, true); params();
    const flat = new Uint8Array(4 * n); for (let i = 0; i < n; i++) flat.set([128, 128, 128, 255], i * 4);
    if (HD) nrm.value = arr(flat, 1, n, false);
  };
  /* PC: 고운 판과 요철 판을 만든다. now면 한 번에, 아니면 쉬는 틈에 한 장씩. 다 되면 한꺼번에 바꿔 끼운다(같은 텍스처 물체라 쓰는 쪽은 그대로다) */
  let job = null;
  G.texFine = function (now) {
    if (!HD || (job && !now)) return;
    const n = T.draw.length, W = S * 2, L = W * W * 4;
    job = job || { i: 0, c: new Uint8Array(L * n), r: new Uint8Array(L * n) };
    const one = () => { const d = paint(job.i, 2), h = height(d, W, 2, nameOf(job.i)); job.c.set(d, job.i * L); job.r.set(relief(d, h, W), job.i * L); job.i++; };
    const done = () => {
      const t = G.texArr; t.dispose(); t.image = { data: job.c, width: W, height: W, depth: n }; t.needsUpdate = true;
      nrm.value.dispose(); nrm.value = arr(job.r, W, n, false); G.texReady = true;
    };
    if (now) { while (job.i < n) one(); done(); return; }
    const go = () => { if (job.i < n) { one(); setTimeout(go, 60); } else done(); };
    setTimeout(go, 400);
  };
  if (G.on) G.on('init', () => { if (HD) G.texFine(false); });

  const VERT = ['attribute float tl;', 'uniform vec4 texP[' + MAX + '];', 'varying vec3 vTp;', 'varying vec3 vTn;', 'varying float vTl;', 'varying vec4 vTq;'].join('\n');
  /* 윤기: 해와 등불이 되비치고(그림자 속에서는 안 보인다), 비스듬한 면에는 하늘빛이 얹힌다 */
  const SPEC = ['#include <lights_lambert_pars_fragment>', 'float tGl = 0.0;', 'float tMt = 0.0;',
    'void RE_Direct_Tex(const in IncidentLight directLight, const in GeometricContext geometry, const in LambertMaterial material, inout ReflectedLight reflectedLight) {',
    '  RE_Direct_Lambert(directLight, geometry, material, reflectedLight);',
    '  if (tGl > 0.02) { vec3 hv = normalize(directLight.direction + geometry.viewDir); float nh = saturate(dot(geometry.normal, hv)), nl = saturate(dot(geometry.normal, directLight.direction));',
    '    float p = mix(10.0, 110.0, tGl); reflectedLight.directSpecular += directLight.color * mix(vec3(1.0), material.diffuseColor * 2.2, tMt) * (pow(nh, p) * (p + 8.0) * 0.0045 * tGl * nl); } }',
    '#undef RE_Direct', '#define RE_Direct RE_Direct_Tex'].join('\n');
  const SKY = ['#include <lights_fragment_end>', '#if NUM_HEMI_LIGHTS > 0', 'if (tGl > 0.02) {', '  vec3 tv = normalize(vViewPosition), tr = reflect(-tv, normal); float ry = dot(tr, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), fr = pow(1.0 - saturate(dot(normal, tv)), 5.0);',
    '  reflectedLight.indirectSpecular += mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, smoothstep(-0.15, 0.5, ry)) * mix(vec3(1.0), material.diffuseColor * 2.2, tMt) * (tGl * (0.05 + 0.1 * tMt + 0.5 * fr)); }', '#endif'].join('\n');

  /* 재질 셰이더에 끼워 넣는 조각. mode 'world' 건물(상자 면 방향으로 무늬를 붙인다), 'local' 바위 */
  G.texturize = function (mat, mode, scale) {
    const W = mode === 'world', sc = scale.toFixed(3);
    const fn = (sh) => {
      sh.uniforms.texArr = { value: G.texArr }; sh.uniforms.texP = texP; sh.uniforms.texK = texK; if (HD) sh.uniforms.nrmArr = nrm;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT + (W ? '' : '\nvarying mat3 vTm;'))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTp = ' + (W ? '(modelMatrix * vec4(transformed, 1.0)).xyz' : 'position') + ';\nvTn = ' + (W ? 'normalize(mat3(modelMatrix) * objectNormal)' : 'objectNormal') +
          ';\nvTl = tl;\nvTq = texP[int(tl + 0.5)];' + (W ? '' : '\n#ifdef USE_INSTANCING\nvTm = normalMatrix * mat3(instanceMatrix);\n#else\nvTm = normalMatrix;\n#endif'));
      const toView = (v) => (W ? '(viewMatrix * vec4(' + v + ', 0.0)).xyz' : 'normalize(vTm[0]) * (' + v + ').x + normalize(vTm[1]) * (' + v + ').y + normalize(vTm[2]) * (' + v + ').z');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray texArr;\n' + (HD ? 'uniform mediump sampler2DArray nrmArr;\n' : '') + 'uniform float texK;\nvarying vec3 vTp;\nvarying vec3 vTn;\nvarying float vTl;\nvarying vec4 vTq;' + (W ? '' : '\nvarying mat3 vTm;'))
        .replace('#include <lights_lambert_pars_fragment>', HD ? SPEC : '#include <lights_lambert_pars_fragment>')
        .replace('#include <color_fragment>', ['#include <color_fragment>',
          'vec3 tA = abs(vTn); float tL = floor(vTl + 0.5), tD = length(vViewPosition); vec2 tU = (tA.y > 0.5 ? vTp.xz : (tA.x > 0.5 ? vTp.zy : vTp.xy)) * ' + sc + ';',
          'vec4 tC = texture(texArr, vec3(tU, tL)); tC.rgb *= 2.06;',
          HD ? ['if (texK > 0.5) {', '  float nr = 1.0 - smoothstep(0.8, 5.0, tD);',
            '  if (nr > 0.0) tC.rgb *= mix(1.0, texture(texArr, vec3(tU * 4.73 + 0.37, 3.0)).g * 2.06, 0.5 * nr * (1.0 - 0.7 * vTq.z));',                       // 코앞에서도 흐려지지 않게 고운 결을 겹친다
            '  float mv = texture(texArr, vec3(tU * 0.093 + 0.21, 3.0)).g * 2.06; tC.rgb *= mix(1.0, mv * mv, 0.45 - 0.2 * vTq.z);',                       // 넓은 얼룩: 같은 무늬의 되풀이를 감춘다
            '  if (tA.y < 0.5 && vTq.w > 0.0) { float st = texture(texArr, vec3(tU.x * 0.71 + 0.13, tU.y * 0.052, 1.0)).g; tC.rgb *= 1.0 - vTq.w * 0.55 * smoothstep(0.5, 0.36, st); }',   // 벽을 타고 흐른 물때
            '}'].join('\n') : '',
          'diffuseColor.rgb *= tC.rgb;'].join('\n'))
        .replace('#include <normal_fragment_maps>', ['#include <normal_fragment_maps>', HD ?
          ['{ vec4 q = texture(nrmArr, vec3(tU, tL)); vec2 d = (q.xy * 2.0 - 1.0) * vTq.x * texK;',
            '  vec3 dv = tA.y > 0.5 ? vec3(d.x, 0.0, d.y) : (tA.x > 0.5 ? vec3(0.0, d.y, d.x) : vec3(d.x, d.y, 0.0));',
            '  normal = normalize(normal - (' + toView('dv') + ')); tGl = vTq.y * clamp(q.z * 2.0, 0.0, 1.8) * texK; tMt = vTq.z; }'].join('\n') :
          ['if (texK > 0.5 && tD < 9.0) { vec2 dh = vec2(dFdx(tC.a), dFdy(tC.a)) * vTq.x * 0.03 * (1.0 - smoothstep(4.0, 9.0, tD)); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);',
            '  vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dh.x * r1 + dh.y * r2)); }'].join('\n')].join('\n'));
      if (HD) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', SKY)
        .replace('reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', 'reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;');
    };
    fn.toString = () => 'texArr ' + mode + ' ' + sc;          // 셰이더를 같이 쓰는 기준(render.js cloudify가 이 글로 재질을 가린다)
    mat.onBeforeCompile = fn;
    mat.customProgramCacheKey = fn.toString;
  };
})();
