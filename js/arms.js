/* 잿빛 고리 · arms — 1인칭 손과 팔: 마디마다 굽는 손가락, 총에 닿을 때까지 스스로 감아쥐는 손, 주름진 소매, 총과 팔의 재질 */
(function () {
  'use strict';
  const G = window.G, LOW = !!G.isQuest, TAU = Math.PI * 2;
  const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const A = (G.arms = {});

  /* ───── 재질: 총과 팔이 같은 식을 쓴다 ─────
     하늘빛이 쇠붙이에 비치고(스치는 각도일수록 밝다), 총구 불꽃이 총과 손을 비춘다(헤드셋에서도 조명을 더하지 않고 셈한다).
     gloss 비침의 세기, weave 옷감 결의 세기(살갗에는 넣지 않는다), grain 총의 겉결: 쇠의 잔흠집과 손때, 나무의 결(PC만) */
  const U = (A.U = { wv: { value: 1 }, fl: { value: V(0, 0, -1) }, fk: { value: 0 }, hz: { value: new THREE.Color(0.6, 0.62, 0.62) }, zn: { value: new THREE.Color(0.25, 0.36, 0.5) } });
  /* 가늠쇠 끝의 표식(붉은 칠, 총 윗면에 있는 것만)은 스스로 빛나는 밝은 노랑으로: 붉은 점은 풀밭과 나무 앞에서 적록색약에게 보이지 않는다 */
  const TIP = '\n{ float t = step(0.7, vColor.r) * step(vColor.g, 0.16) * step(vColor.b, 0.1) * step(0.05, vOb.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.62, 0.05), t); gTip = t; }';
  /* 칸마다의 난수와 그 사이를 부드럽게 이은 얼룩(3차원) */
  const NOISE = '\nfloat gRub = 1.0; float gH(vec3 p){ vec3 q = fract(p * vec3(0.27162, 0.3504, 0.22763)), a = q + vec3(3.66, 0.62, 3.66); return fract(a.x * a.y * a.z * (dot(q, vec3(1.0, 2.0, 3.0)) + 1.0) * 132.0); }' +
    '\nfloat gN(vec3 x){ vec3 a = floor(x), k = smoothstep(0.0, 1.0, x - a), b = a + 1.0; vec4 v = mix(vec4(gH(a), gH(vec3(a.x, b.y, a.z)), gH(vec3(a.xy, b.z)), gH(vec3(a.x, b.yz))), vec4(gH(vec3(b.x, a.yz)), gH(vec3(b.xy, a.z)), gH(vec3(b.x, a.y, b.z)), gH(b)), k.x); vec2 w = mix(v.xz, v.yw, k.y); return mix(w.x, w.y, k.z); }';
  /* 총의 겉결: 큰 얼룩(손때), 총열을 따라 길게 난 잔흠집. 갈색 나무는 결이 구불구불 흐른다 */
  const GRAIN = '\n{ vec3 q = vOb + 7.0; float wd = smoothstep(3.0, 3.8, vColor.r / (vColor.b + 0.002)) * (1.0 - smoothstep(0.26, 0.34, vColor.r)), a = gN(q * 26.0), b = gN(q * vec3(420.0, 420.0, 38.0)), c = gN(q * 520.0);' +
    '\n  float w = 0.5 + 0.5 * sin((q.x + q.y * 1.6) * 520.0 + a * 9.0 + gN(q * vec3(60.0, 60.0, 7.0)) * 14.0); gRub = mix(0.55 + 0.75 * a + 0.35 * b, 0.7 + 0.5 * a, wd);' +
    '\n  diffuseColor.rgb *= mix(0.74 + 0.3 * a + 0.16 * b + 0.1 * c, (0.8 + 0.26 * w) * (0.72 + 0.3 * a + 0.2 * b), wd); }';
  /* 새 총 모델(gunfp.js)의 재질: 꼭짓점의 aG에 종류와 무늬, 깎인 모서리, 무늬 좌표가 적혀 있다. 쇠·플라스틱·고무·나무·놋쇠가 빛을 다르게 받고, 모서리에는 칠이 벗겨진 맨쇠가 드러난다.
     aG.x = 종류 + 16 × 무늬 + 256 × 조각 번호. aG가 없는 옛 모델은 종류 0이라 옛 겉결을 그대로 쓴다 */
  const GUNV = '\nattribute vec4 aG; varying vec3 vG; varying vec2 vGuv;', GUNF = '\nvarying vec3 vG; varying vec2 vGuv; uniform sampler2D uInk; uniform float uDim; vec4 gM = vec4(-1.0); vec3 gTn = vec3(1.0); float gTA = 1.0, gHt = 1.0;' +
    '\nfloat gPat(vec2 p, float t){ if (t < 1.5) { vec2 i = floor(p), f = fract(p) - 0.5; float h = fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453); return 1.0 - smoothstep(0.16, 0.46, length(f - 0.3 * vec2(h - 0.5, fract(h * 7.3) - 0.5))); }' +
    '\n  if (t < 2.5 || t > 3.5 && t < 4.5) { vec2 r = vec2(p.x + p.y, p.x - p.y) * 0.5, u = abs(fract(r) - 0.5) * 2.0; return 1.0 - max(u.x, u.y); }' +
    '\n  float u = abs(fract(t < 5.5 ? p.x : p.y) - 0.5) * 2.0; return smoothstep(0.28, 0.58, u); }';
  const GUNC = '\n{ float kd = floor(vG.x + 0.5), pt = floor(vG.y + 0.5), ed = vG.z; if (kd > 0.5) {' + (LOW ? ' float a = gN(vOb * 60.0), d = a, c = 0.5;' : ' vec3 q = vOb + 7.0; float a = gN(q * 24.0), d = gN(q * 95.0), c = gN(q * vec3(460.0, 460.0, 60.0));') +
    '\n  float br = gN(vOb * 15.0 + 3.0); if (kd < 1.5) gM = vec4(0.062, 26.0, 0.6, 0.08); else if (kd < 2.5) gM = vec4(0.12, 48.0, 0.85, 0.14); else if (kd < 3.5) gM = vec4(0.3, 70.0, 1.0, 0.36); else if (kd < 4.5) gM = vec4(0.04, 15.0, 0.24, 0.05); else if (kd < 5.5) gM = vec4(0.03, 8.0, 0.1, 0.03); else if (kd < 6.5) gM = vec4(0.075, 36.0, 0.34, 0.06); else if (kd < 7.5) gM = vec4(0.32, 55.0, 1.0, 0.32); else if (kd < 9.5) gM = vec4(0.0, 4.0, 0.0, 0.0); else gM = vec4(0.02, 6.0, 0.06, 0.02);' +
    '\n  if (kd > 5.5 && kd < 6.5) { float w = 0.5 + 0.5 * sin((vOb.y * 1.7 + vOb.x) * 430.0 + a * 10.0 + gN(vOb * vec3(70.0, 70.0, 8.0)) * 15.0); diffuseColor.rgb *= (0.72 + 0.42 * w) * (0.74 + 0.36 * a + 0.16 * c); }' +
    '\n  else if (kd < 7.5) { diffuseColor.rgb *= 0.86 + 0.16 * a + 0.14 * c; gHt = 0.6 + 0.5 * a + 0.3 * c; }' +
    '\n  if (pt > 13.5) { float t = texture2D(uInk, vGuv).r; if (t < 0.3) discard; gTA = smoothstep(0.15, 0.7, t); diffuseColor.rgb = pt < 14.5 ? vec3(0.62, 0.61, 0.56) * (0.55 + 0.6 * a) : vec3(0.012); gM = vec4(0.05, 12.0, 0.1, 0.03); }' +
    '\n  else if (pt > 0.5) { vec2 fw = fwidth(vGuv); float fd = 1.0 - smoothstep(0.35, 0.85, max(fw.x, fw.y)), h = gPat(vGuv, pt); diffuseColor.rgb *= mix(0.86, 0.5 + 0.62 * h, fd); gHt *= mix(0.8, 0.45 + 0.7 * h, fd); }' +
    '\n  if (kd > 7.5 && kd < 8.5) gTip = 1.0;' +
    '\n  else if (kd < 8.5) { float wr = ed * smoothstep(0.3, 0.72, 0.62 * br + 0.38 * d + 0.06), sc = kd < 3.5 ? 0.3 * smoothstep(0.74, 0.8, c) * smoothstep(0.55, 0.75, a) * (1.0 - ed) : 0.0; vec3 bare = kd < 3.5 ? vec3(0.27, 0.28, 0.29) : kd < 5.5 ? diffuseColor.rgb * 1.7 + 0.02 : kd < 6.5 ? diffuseColor.rgb * 1.7 + vec3(0.03, 0.016, 0.006) : diffuseColor.rgb * 1.5;' +
    '\n    diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 + 0.45 * ed), bare, (kd < 3.5 ? 0.8 : 0.55) * wr + sc); if (kd < 2.5) gM = mix(gM, vec4(0.26, 60.0, 1.0, 0.24), 0.8 * wr); }' +
    '\n } }';
  const GUNN = LOW ? '' : '\n{ float pt = floor(vG.y + 0.5); if (vG.x > 0.5 && pt > 0.5 && pt < 13.5) { vec2 dx = dFdx(vGuv), dy = dFdy(vGuv); float fd = 1.0 - smoothstep(0.3, 0.8, max(length(dx), length(dy))); if (fd > 0.01) { float h = gPat(vGuv, pt), hx = gPat(vGuv + dx, pt) - h, hy = gPat(vGuv + dy, pt) - h;' +
    '\n  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt) * normal - sign(dt) * 0.00055 * fd * (hx * r1 + hy * r2)); } } }';
  /* 맨손과 장갑의 잔결(PC만). aF = (마디 번호 + 마디 위의 자리, 둘레의 cos, sin, 1 장갑 손가락 · 2 장갑이 끝난 손끝 · 0 손바닥).
     관절의 주름, 손톱과 그 둘레의 살, 손끝의 핏기, 장갑의 결과 박음질을 여기서 그린다. gHg는 오목한 깊이로, 법선을 살짝 눕힌다 */
  const HANDF = '\nvarying vec4 vF; uniform float uBare; float gHg = 0.0, gNl = 0.0; float gLn(float x, float w){ x /= w; return exp(-x * x); }';
  const HANDC = '\n{ float an = atan(vF.y, vF.z), aa = abs(an), s = vF.x, sk = uBare * step(1.5, vF.w), g1 = gN(vOb * 260.0), g2 = gN(vOb * 1500.0);' +
    '\n  if (sk > 0.5) { float w = 0.0; for (int j = 1; j < 3; j++) { float m = (s - float(j)) * 26.0, up = smoothstep(1.35, 0.55, aa) * (0.7 + 0.5 * g1), dn = smoothstep(1.9, 2.4, aa); w += up * (gLn(m - 0.3 * an, 0.34) + 0.75 * gLn(m - 1.5 + 0.5 * an * an, 0.3) + 0.75 * gLn(m + 1.5 - 0.5 * an * an, 0.3)) + dn * (gLn(m, 0.4) + 0.5 * gLn(m - 1.6, 0.35)); }' +
    '\n    vec2 q = vec2((s - 2.63) / 0.27, an / 0.74); q *= q; float r = dot(q * q, vec2(1.0)), nl = 1.0 - smoothstep(0.86, 1.0, r), ed = smoothstep(0.55, 0.95, r) * (1.0 - smoothstep(1.0, 1.9, r)), wh = nl * smoothstep(2.82, 2.86, s);' +
    '\n    diffuseColor.rgb *= mix(vec3(1.0), vec3(1.02, 0.86, 0.82), smoothstep(2.05, 2.75, s) * 0.8) * (0.93 + 0.1 * g1 + 0.05 * g2) * (1.0 - 0.34 * min(w, 1.0));' +
    '\n    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 1.03, 1.02) + 0.035, nl) * (1.0 - 0.4 * ed); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.72, 0.62), 0.6 * wh); gNl = nl; gHg = -min(w, 1.2) + 0.9 * nl; }' +
    '\n  else if (vF.w < 2.5) { float hm = vF.w > 0.5 ? s * 42.0 : -99.0, st = 0.0, sm = 0.0; if (vF.w > 0.5) { st = gLn(hm - 29.6, 0.3) * smoothstep(-0.2, 0.3, sin(an * 15.0)); sm = gLn(hm - 31.6, 0.45); }' +
    '\n    else { vec2 p = vOb.xz * 1000.0; p.x = abs(p.x); float on = smoothstep(0.0, 4.0, vOb.y * 1000.0) * smoothstep(34.0, 42.0, p.y) * smoothstep(82.0, 74.0, p.y); float x = vOb.x * 1000.0, y = p.y; float d = min(min(abs(p.x - 18.0), abs(x + 0.5)), 99.0); sm = on * gLn(d, 0.5); st = on * gLn(d - 1.7, 0.28) * smoothstep(-0.2, 0.3, sin(y * 3.3)); }' +
    '\n    diffuseColor.rgb *= (0.8 + 0.24 * g1 + 0.2 * g2) * (1.0 - 0.5 * sm); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.6 + 0.045, st * 0.75); gHg = 0.5 * st - 0.9 * sm + 0.35 * g2; } }';
  const HANDN = '\n{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1), fd = clamp(1.6 - length(sx) * 2600.0, 0.0, 1.0); normal = normalize(abs(dt) * normal - sign(dt) * 0.00042 * fd * (clamp(dFdx(gHg), -0.6, 0.6) * r1 + clamp(dFdy(gHg), -0.6, 0.6) * r2)); }';
  U.ink = { value: null }; U.dim = { value: 1 }; U.bare = { value: 1 };
  /* parts: 조각 번호마다 행렬 하나(탄창·노리쇠·방아쇠가 움직인다)를 받아 총 전체를 한 번에 그린다 */
  A.material = function (o) {
    const gn = !o.weave, sk = o.skin && !LOW, m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: o.shin, specular: o.spec }), P = o.parts || null;
    if (gn) m.alphaToCoverage = true;
    m.onBeforeCompile = (s) => {
      s.uniforms.uFl = U.fl; s.uniforms.uFk = U.fk; s.uniforms.uHz = U.hz; s.uniforms.uZn = U.zn; s.uniforms.uWv = U.wv; if (gn) { s.uniforms.uInk = U.ink; s.uniforms.uDim = U.dim; } if (P) s.uniforms.uP = P; if (sk) s.uniforms.uBare = U.bare;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOb;' + (gn ? GUNV : '') + (P ? '\nuniform mat4 uP[' + P.value.length + '];' + (gn ? '' : ' attribute float aB;') : '') + (sk ? '\nattribute vec4 aF; varying vec4 vF;' : ''))
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + (gn ? '\nvG = vec3(mod(aG.x, 16.0), floor(mod(aG.x, 256.0) / 16.0), aG.y); vGuv = aG.zw;' : '') + (P ? '\nmat4 gPm = uP[int(' + (gn ? 'aG.x / 256.0' : 'aB') + ' + 0.001)]; objectNormal = mat3(gPm) * objectNormal;' : ''))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOb = position;' + (sk ? ' vF = aF;' : '') + (P ? ' transformed = (gPm * vec4(transformed, 1.0)).xyz;' : ''));
      const G0 = o.grain && !LOW ? GRAIN : '', T0 = o.grain ? TIP : '';
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFl, uHz, uZn; uniform float uFk, uWv; varying vec3 vOb; float gTip = 0.0;' + (gn || sk || (o.grain && !LOW) ? NOISE : '') + (gn ? GUNF : '') + (sk ? HANDF : ''))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (gn ? GUNN : '') + (sk ? HANDN : '') + (o.weave && !LOW ? '\n{ float sat = 1.0 - min(vColor.r, min(vColor.g, vColor.b)) / (max(vColor.r, max(vColor.g, vColor.b)) + 0.001), wv = sin(vOb.z * 2100.0 + sin(vOb.x * 300.0)) * sin((vOb.x + vOb.y) * 1900.0); normal = normalize(normal + ' + o.weave.toFixed(3) + ' * uWv * wv * ' + (o.skin ? '(1.0 - max(step(0.25, vColor.r), smoothstep(0.45, 0.55, sat)))' : '1.0') + ' * vec3(0.6, 0.8, 0.0)); }' : ''))
        .replace('#include <color_fragment>', '#include <color_fragment>' + (G0 || T0 ? '\nif (' + (gn ? 'vG.x < 0.5' : 'true') + ') {' + G0 + T0 + ' }' : '') + (gn ? GUNC : '') + (sk ? HANDC : ''))
        .replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>' + (gn ? '\nif (gM.x >= 0.0) { material.specularColor = vec3(gM.x) * (vG.x > 6.5 && vG.x < 7.5 ? vec3(1.0, 0.78, 0.42) : vec3(1.0)); material.specularShininess = gM.y; material.specularStrength = gHt; }' : '') + (sk ? '\nif (gNl > 0.0) { material.specularColor = mix(material.specularColor, vec3(0.11), gNl); material.specularShininess = mix(material.specularShininess, 70.0, gNl); }' : ''))
        .replace('#include <output_fragment>', [
          '{ vec3 vd = normalize(vViewPosition); float nv = saturate(dot(normal, vd)), hi = max(vColor.r, max(vColor.g, vColor.b)), lo = min(vColor.r, min(vColor.g, vColor.b));',
          '  float mt = 1.0 - 0.75 * smoothstep(0.25, 0.6, (hi - lo) / (hi + 0.001)), up = dot(reflect(-vd, normal), (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
          '  vec3 env = mix(uHz * vec3(0.16, 0.14, 0.11), mix(uHz, uZn, smoothstep(0.05, 0.9, up)), smoothstep(-0.2, 0.25, up));',
          gn ? '  if (gM.x >= 0.0) { float fr = pow(1.0 - nv, 4.0); outgoingLight += env * gM.z * gHt * (gM.w + (0.42 - 0.4 * gM.w) * fr) * (vG.x > 6.5 && vG.x < 7.5 ? vec3(1.0, 0.76, 0.38) : vec3(1.0)); } else' : '',
          '  outgoingLight += env * ' + o.gloss.toFixed(3) + ' * ' + (o.grain && !LOW ? 'gRub * ' : '') + 'mt * (0.2 + 0.8 * smoothstep(0.0055, 0.014, hi)) * (0.05 + ' + (o.grain ? '0.4 * pow(1.0 - nv, 4.0)' : '0.55 * pow(1.0 - nv, 3.5)') + ');',
          '  outgoingLight += vec3(0.75, 0.5, 0.06) * gTip;',
          '  if (uFk > 0.001) { vec3 L = uFl + vViewPosition; float d2 = dot(L, L), w = dot(normal, L) / sqrt(d2) * 0.5 + 0.5; outgoingLight += (diffuseColor.rgb * 5.0 + 0.05) * vec3(1.0, 0.68, 0.34) * uFk * w * w / (1.0 + d2 * 9.0); } }',
          gn ? '{ float hv = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); outgoingLight /= 1.0 + 0.62 * max(hv - 0.4, 0.0); }' : '{ float hv = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); outgoingLight /= 1.0 + 0.8 * max(hv - 0.3, 0.0); }',      // 햇볕을 바로 받은 쇠와 살갗과 흰 옷이 하얗게 날아가지 않게 밝은 데를 눌러 준다(색은 그대로)
          '#include <output_fragment>' + (gn ? '\ngl_FragColor.a = gTA;' : '')].join('\n'));
    };
    m.customProgramCacheKey = () => 'arms' + o.gloss + '|' + (o.weave || 0) + '|' + (o.grain || 0) + '|' + (P ? P.value.length : 0);
    return m;
  };

  /* ───── 손 ───── 손목이 원점, +z 손가락 쪽, +y 손등 쪽, +x 엄지 쪽(오른손). 왼손은 x를 뒤집어 쓴다.
     손의 모양(pose): f 손가락 넷의 [첫 마디, 가운데 마디, 끝 마디가 굽은 각, 벌린 각], t 엄지의 [뻗는 쪽 x, y, z, 각 마디가 굽은 각 셋, 굽어 가는 쪽 x, y, z] */
  const FX = [0.0275, 0.0095, -0.0085, -0.0255], FY = [-0.0005, 0.0008, 0, -0.0025], FZ = [0.088, 0.092, 0.088, 0.079];
  const LEN = [[0.042, 0.026, 0.0215], [0.046, 0.0295, 0.0225], [0.042, 0.0275, 0.022], [0.033, 0.021, 0.0195]], FR = [0.0096, 0.0098, 0.0093, 0.0083];
  const TB = [0.02, -0.0075, 0.016], TL = [0.043, 0.0335, 0.0275], TR = 0.0116;
  /* 손가락의 줄: [어느 마디, 마디 위의 자리(음수면 끝에서부터 m), 굵기]. 4·5번째 줄은 같은 자리에 겹쳐서, 반장갑의 끝단과 살갗이 또렷하게 갈린다 */
  const ROW = [[0, -0.012, 1.02], [0, 0, 1.1], [0, 0.011, 1.05], [0, 0.021, 0.98], [0, -1.0095, 1.07], [0, -1.0085, 0.99], [1, 0, 1.05], [1, 0.0085, 0.97], [1, -1.0075, 0.89], [2, 0, 0.93], [2, 0.0065, 0.88], [2, -1.0075, 0.85], [2, -1.003, 0.62], [2, -1.0005, 0.24]];
  const PAD = 4, NC = LOW ? 7 : 10, NP = LOW ? 14 : 22;        // 덧댄 자리까지의 줄, 손가락 둘레의 칸, 손바닥 둘레의 칸
  /* 손바닥 단면의 줄: [z, 가운데 x, 반너비, 손등 쪽 두께, 손바닥 쪽 두께, 종류(0 손목, 1 띠, 2 장갑)] */
  const PALM = [[-0.034, 0, 0.012, 0.008, 0.008, 0], [-0.0205, 0, 0.0245, 0.0166, 0.0168, 0], [-0.0125, 0, 0.0268, 0.0175, 0.018, 0], [-0.012, 0, 0.0295, 0.0202, 0.0204, 1], [0.004, 0.0004, 0.0318, 0.0202, 0.021, 1], [0.0045, 0.0004, 0.0308, 0.0182, 0.0197, 2],
    [0.02, 0.0012, 0.0348, 0.0172, 0.0215, 2], [0.036, 0.0016, 0.0388, 0.0162, 0.0218, 2], [0.052, 0.0014, 0.0412, 0.0153, 0.0198, 2], [0.066, 0.001, 0.0418, 0.0147, 0.0172, 2], [0.079, 0.0008, 0.0412, 0.0143, 0.0148, 2], [0.0885, 0.0004, 0.0385, 0.0118, 0.0118, 2], [0.096, 0, 0.033, 0.006, 0.0072, 2]];
  const _d = [V(), V(), V()], _j = [V(), V(), V(), V()], _S = V(), _T = V(), _U = V(), _tt = V(), _ax = V(), _p = V(), _z = V(0, 0, 1), _y = V(0, 1, 0);

  /* 손가락 k의 마디 방향과 관절 자리를 _d, _j에 적는다. _S는 손가락이 굽는 축 */
  function finger(k, a, b, c, ab) {
    let an = a;
    const sa = Math.sin(ab), ca = Math.cos(ab);
    _S.set(ca, 0, -sa);
    _j[0].set(FX[k], FY[k], FZ[k]);
    for (let s = 0; s < 3; s++) {
      if (s) an += s === 1 ? b : c;
      const h = Math.cos(an);
      _d[s].set(sa * h, -Math.sin(an), ca * h);
      _j[s + 1].copy(_j[s]).addScaledVector(_d[s], LEN[k][s]);
    }
  }
  /* 엄지: 뻗는 쪽에서 굽어 가는 쪽으로 마디마다 조금씩 돈다 */
  function toward(d, t, a, out) {
    _ax.crossVectors(d, t);
    if (_ax.lengthSq() < 1e-8) return out.copy(d);
    const mx = d.angleTo(t);
    return out.copy(d).applyAxisAngle(_ax.normalize(), Math.min(a, mx + 0.5));
  }
  function thumb(t) {
    _T.set(t[0], t[1], t[2]).normalize(); _tt.set(t[6], t[7], t[8]).normalize();
    _j[0].set(TB[0], TB[1], TB[2]);
    for (let s = 0; s < 3; s++) { toward(s ? _d[s - 1] : _T, _tt, t[3 + s], _d[s]); _j[s + 1].copy(_j[s]).addScaledVector(_d[s], TL[s]); }
    _U.copy(_tt).addScaledVector(_d[0], -_tt.dot(_d[0])).negate();
    if (_U.lengthSq() < 1e-6) _U.set(1, 0, 0);
    _S.crossVectors(_U.normalize(), _d[0]).normalize();
  }
  /* 손 모양 하나를 꼭짓점 자리와 법선으로. 꼭짓점의 수와 순서는 모양과 상관없이 늘 같아서, 두 모양 사이를 매끄럽게 이을 수 있다 */
  let IDX = null, KIND = null, FA = null;                      // 삼각형, 꼭짓점의 종류, 손가락 위의 자리(aF)
  function build(pose, mir) {
    const pos = [], idx = IDX ? null : [], kind = IDX ? null : [], fa = [];
    const quad = (base, rows, n) => { if (idx) for (let r = 0; r < rows - 1; r++) for (let j = 0; j < n; j++) { const a = base + r * n + j, b = base + r * n + ((j + 1) % n); idx.push(a, b, a + n, b, b + n, a + n); } };
    const cap = (base, n, back) => { const p = pos.length / 3; let x = 0, y = 0, z = 0; for (let j = 0; j < n; j++) { x += pos[(base + j) * 3]; y += pos[(base + j) * 3 + 1]; z += pos[(base + j) * 3 + 2]; } pos.push(x / n, y / n, z / n);
      if (idx) { kind.push(kind[base]); for (let e = -4; e < 0; e++) fa.push(fa[fa.length - 4]); for (let j = 0; j < n; j++) { const a = base + j, b = base + ((j + 1) % n); if (back) idx.push(p, b, a); else idx.push(p, a, b); } } };
    /* 손바닥: 위는 납작하고 엄지 밑동과 새끼 쪽이 도톰하다. 손마디마다 도드라진다 */
    PALM.forEach((q, r) => {
      for (let j = 0; j < NP; j++) {
        const a = (j / NP) * TAU, c = Math.cos(a), s = Math.sin(a), pw = 0.82;
        let x = Math.sign(c) * Math.pow(Math.abs(c), pw) * q[2], y = Math.sign(s) * Math.pow(Math.abs(s), pw) * (s > 0 ? q[3] : q[4]), z = q[0], pad = 0;
        if (q[5] === 2) {
          const u = clamp((z - 0.04) / 0.05, 0, 1);
          z -= u * (x < 0 ? x * x * 9.5 : x * x * 3.2);                                   // 손마디의 줄은 새끼 쪽으로 갈수록 물러난다
          if (s > 0) for (let k = 0; k < 4; k++) { const e = Math.exp(-Math.pow((x - FX[k]) / 0.0068, 2) - Math.pow((q[0] - 0.0835) / 0.0105, 2)); y += 0.0042 * e; pad = Math.max(pad, e); }
          else {
            y -= 0.0048 * Math.exp(-Math.pow((x - 0.019) / 0.014, 2) - Math.pow((q[0] - 0.03) / 0.022, 2)) + 0.0026 * Math.exp(-Math.pow((x + 0.024) / 0.012, 2) - Math.pow((q[0] - 0.034) / 0.026, 2));
            y += 0.0035 * Math.exp(-Math.pow((x + 0.002) / 0.013, 2) - Math.pow((q[0] - 0.05) / 0.02, 2));                              // 손바닥 가운데의 오목한 데
          }
        }
        pos.push(q[1] + x, y, z);
        if (kind) fa.push(0, 0, 0, 0);
        if (kind) kind.push(q[5] === 0 ? 2 : q[5] === 1 ? (s > 0.75 ? 6 : 4) : s > 0.25 && pad > 0.35 && r > 8 ? 1 : s < -0.35 ? 5 : 0);
      }
    });
    quad(0, PALM.length, NP); cap(0, NP, true); cap((PALM.length - 1) * NP, NP, false);
    for (let k = 0; k < 5; k++) {
      const th = k === 4, base = pos.length / 3, L = th ? TL : LEN[k], R = th ? TR : FR[k];
      if (th) thumb(pose.t); else finger(k, pose.f[k][0], pose.f[k][1], pose.f[k][2], pose.f[k][3] || 0);
      ROW.forEach((q, r) => {
        const s = q[0];
        let d = q[1], rad = R * q[2];
        if (d < -0.5) d = L[s] + d + 1; else if (r > 0 && d > 0) d *= L[s] / 0.042 > 1 ? 1 : Math.max(0.7, L[s] / 0.042);
        if (th) rad *= r === 0 ? 1.5 : r === 1 ? 1.48 : r === 2 ? 1.36 : r === 3 ? 1.22 : 1.02;                                   // 엄지 밑동은 도톰하다
        _p.copy(_j[s]).addScaledVector(_d[s], d);
        _T.copy(_d[s]);
        let k2 = 1;
        if (d === 0 && s > 0) { _T.add(_d[s - 1]).normalize(); k2 = Math.min(1.22, 1 / Math.max(0.5, _T.dot(_d[s]))); }      // 굽은 관절의 단면은 두 마디 사이를 똑같이 나눈다
        else if (r < 2 && !th) _T.add(_z).normalize();
        _U.crossVectors(_T, _S).normalize();
        for (let j = 0; j < NC; j++) {
          const a = (j / NC) * TAU, c = Math.cos(a), si = Math.sin(a), top = si > 0.45;
          let ru = rad * k2 * (si > 0 ? 0.94 : 1.0);
          if (top && r >= 2 && r <= PAD) ru *= 1.1;                                       // 첫 마디 등에 덧댄 보호대
          pos.push(_p.x + _S.x * c * rad + _U.x * si * ru, _p.y + _S.y * c * rad + _U.y * si * ru, _p.z + _S.z * c * rad + _U.z * si * ru);
          if (kind) fa.push(s + d / L[s], c, si, r > PAD ? 2 : 1);
          if (kind) kind.push(r > PAD ? (top && (r === 10 || r === 11) && si > 0.8 ? 9 : r === 6 && top ? 8 : r === 9 && top ? 8 : 7) : r === PAD ? 5 : top && r >= 2 && r < PAD ? 1 : si < -0.5 ? 5 : 0);
        }
      });
      quad(base, ROW.length, NC); cap(base, NC, true); cap(base + (ROW.length - 1) * NC, NC, false);
    }
    if (idx) { IDX = idx; KIND = kind; FA = fa; }
    const n = pos.length / 3, P = new Float32Array(pos), N = new Float32Array(pos.length);
    if (mir) for (let i = 0; i < n; i++) P[i * 3] = -P[i * 3];
    for (let i = 0; i < IDX.length; i += 3) {
      const a = IDX[i] * 3, b = IDX[i + (mir ? 2 : 1)] * 3, c = IDX[i + (mir ? 1 : 2)] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const e of [a, b, c]) { N[e] += nx; N[e + 1] += ny; N[e + 2] += nz; }
    }
    for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; }
    return { P: P, N: N };
  }
  const flipped = () => { const o = IDX.slice(); for (let i = 0; i < o.length; i += 3) { const t = o[i + 1]; o[i + 1] = o[i + 2]; o[i + 2] = t; } return o; };

  /* ───── 총에 맞춰 쥐기 ───── 총 조각까지의 거리를 재며, 손가락 마디를 하나씩 닿을 때까지 굽힌다. 새 총이 들어와도 손이 허공을 쥐거나 총을 뚫지 않는다 */
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  A.prims = function (parts) {
    return parts.map((t) => {
      if (t[0] === 'bone') return { k: 1, a: V(t[2], t[3], t[4]), b: V(t[5], t[6], t[7]), r: Math.max(t[8], t[9] || 0) };
      const q = new THREE.Quaternion().setFromEuler(_e.set(t[8] || 0, t[9] || 0, t[10] || 0)).invert();
      return { k: t[0] === 'cyl' ? 2 : t[0] === 'sph' || t[0] === 'ico' || t[0] === 'dome' ? 3 : 0, c: V(t[2], t[3], t[4]), q: q, h: t[0] === 'cyl' ? V(t[5], t[6] / 2, t[7]) : t[0] === 'sph' || t[0] === 'ico' || t[0] === 'dome' ? V(t[5], t[6], t[7]) : V(t[5] / 2, t[6] / 2, t[7] / 2) };
    });
  };
  const _v = V(), _w = V();
  function one(o, p) {
    if (o.k === 1) { _v.subVectors(o.b, o.a); _w.subVectors(p, o.a); const h = clamp(_w.dot(_v) / (_v.lengthSq() || 1), 0, 1); return _w.addScaledVector(_v, -h).length() - o.r; }
    _v.subVectors(p, o.c).applyQuaternion(o.q);
    if (o.k === 3) { const h = o.h; return (Math.hypot(_v.x / h.x, _v.y / h.y, _v.z / h.z) - 1) * Math.min(h.x, h.y, h.z); }
    let x = Math.abs(_v.x) - o.h.x, y = Math.abs(_v.y) - o.h.y, z = Math.abs(_v.z) - o.h.z;
    if (o.k === 2) { x = Math.hypot(_v.x, _v.z) - o.h.x; z = -1; }
    const ax = Math.max(x, 0), ay = Math.max(y, 0), az = Math.max(z, 0);
    return Math.sqrt(ax * ax + ay * ay + az * az) + Math.min(Math.max(x, y, z), 0);
  }
  const dist = (A.dist = (prims, p) => { let d = 1; for (let i = 0; i < prims.length; i++) { const e = one(prims[i], p); if (e < d) d = e; } return d; });
  /* p에서 dir 쪽으로 나아가다 총에 닿은 거리(max까지 닿지 않으면 -1) */
  A.cast = function (prims, p, dir, max) {
    let t = 0;
    for (let i = 0; i < 60 && t < max; i++) { const d = dist(prims, _p.copy(p).addScaledVector(dir, t)); if (d < 0.0006) return t; t += Math.max(0.0006, d * 0.95); }
    return -1;
  };
  /* 손의 틀: 손가락이 뻗는 쪽 Z, 손등이 보는 쪽 N(Z에 수직이 되게 고친다), 손바닥에서 z만큼 나아간 자리가 쥘 물건의 점 at에 오게 한다. 손등 쪽에서 다가가 손바닥이 닿는 데서 멈춘다 */
  A.frame = function (at, Z, N, along, mir, prims, press) {
    const z = V(Z[0], Z[1], Z[2]).normalize(), y = V(N[0], N[1], N[2]);
    y.addScaledVector(z, -y.dot(z)).normalize();
    const x = V().crossVectors(y, z), q = new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(x, y, z)), p = V(at[0], at[1], at[2]).addScaledVector(z, -along);
    const F = { p: p, q: q, mir: !!mir };
    if (prims) {
      const S = [[0, 0.036], [0.014, 0.03], [-0.02, 0.04], [0.004, 0.058], [-0.012, 0.062], [0.018, 0.062]], c = V();
      let best = 0.09; c.copy(p).addScaledVector(z, 0.05).addScaledVector(y, 0.03); prims = prims.filter((o) => one(o, c) < 0.13);      // 손이 닿을 만한 조각만 잰다
      for (let t = 0.09, d; t > -0.03; t -= Math.max(0.0015, (d - (press || 0)) * 0.9)) {      // 멀면 성큼, 가까우면 조금씩
        d = 1;
        for (const s of S) d = Math.min(d, dist(prims, c.set((mir ? -1 : 1) * s[0], -0.0172, s[1]).applyQuaternion(q).add(p).addScaledVector(y, t)));
        best = t;
        if (d < (press || 0)) break;
      }
      p.addScaledVector(y, best);
    }
    return F;
  };
  const _g = V();
  const toGun = (F, v) => { _g.copy(v); if (F.mir) _g.x = -_g.x; return _g.applyQuaternion(F.q).add(F.p); };
  /* 조각 하나라도 r보다 가까운가. 조각을 감싸는 공으로 먼저 걸러서 빠르다 */
  function hits(prims, p, r) {
    const px = p.x, py = p.y, pz = p.z;
    for (let i = 0; i < prims.length; i++) {
      const o = prims[i];
      if (o.R === undefined) { if (o.k === 1) { o.mx = (o.a.x + o.b.x) / 2; o.my = (o.a.y + o.b.y) / 2; o.mz = (o.a.z + o.b.z) / 2; o.R = o.a.distanceTo(o.b) / 2 + o.r; } else { o.mx = o.c.x; o.my = o.c.y; o.mz = o.c.z; o.R = o.k === 3 ? Math.max(o.h.x, o.h.y, o.h.z) : o.k === 2 ? Math.hypot(o.h.x, o.h.y) : o.h.length(); } }
      const x = px - o.mx, y = py - o.my, z = pz - o.mz, R = o.R + r; if (x * x + y * y + z * z > R * R) continue;
      if (one(o, p) < r) return true;
    }
    return false;
  }
  function touch(F, prims, seg, r) {                           // 마디 seg가 총에 닿았는가
    for (let i = 1; i <= 3; i++) { _w.copy(_j[seg]).lerp(_j[seg + 1], i / 3); if (hits(prims, toGun(F, _w), r)) return true; }
    return false;
  }
  /* 네 손가락과 엄지를 감는다. o: core 쥘 손잡이 조각만(방아쇠울이나 탄통에 먼저 걸려 펴진 손가락은 이것만 보고 다시 감는다), ab 손가락마다 벌린 각, max 마디마다 굽는 한계, idx 집게손가락 끝이 갈 자리(방아쇠), t 엄지가 뻗는 쪽과 굽어 가는 쪽, skip 감지 않을 손가락 */
  A.grasp = function (F, prims, o) {
    o = o || {};
    const near0 = prims.filter((q) => one(q, toGun(F, _p.set(0, -0.02, 0.09))) < 0.16); let near = near0; const ab = o.ab || [0.06, 0.02, -0.02, -0.07], M = o.max || [1.45, 1.75, 1.05], f = [];
    const curl = (k) => {
      const r = FR[k] * 0.9;
      let a = o.from === undefined ? -0.3 : o.from, b = 0.14, c = 0.1;
      const all = () => { finger(k, a, b, c, ab[k]); return touch(F, near, 0, r) || touch(F, near, 1, r * 0.95) || touch(F, near, 2, r * 0.9); };
      while (a < M[0] && !all()) a += 0.05;
      a -= 0.05;
      while (b < M[1]) { b += 0.05; finger(k, a, b, c, ab[k]); if (touch(F, near, 1, r * 0.95) || touch(F, near, 2, r * 0.9)) { b -= 0.05; break; } }
      while (c < M[2]) { c += 0.05; finger(k, a, b, c, ab[k]); if (touch(F, near, 2, r * 0.9)) { c -= 0.05; break; } }
      return [a, b, c, ab[k]];
    };
    for (let k = 0; k < 4; k++) { let p = curl(k); if (o.core && k && p[0] + p[1] < 1.45) { near = o.core; const q = curl(k); near = near0; if (q[0] + q[1] > p[0] + p[1]) p = q; } f.push(p); }
    if (o.idx) f[0] = A.reach(F, o.idx);
    const T = o.t || [0.62, -0.45, 0.65, -0.35, -0.6, 0.5], t = [T[0], T[1], T[2], 0, 0.05, 0.05, T[3], T[4], T[5]], r = TR * 0.9;
    const hit = (s) => { thumb(t); return touch(F, near, s, r * (s ? 0.92 : 1.0)); };
    while (t[3] < 1.1 && !hit(0) && !hit(1) && !hit(2)) t[3] += 0.05;
    while (t[4] < 1.0) { t[4] += 0.05; if (hit(1) || hit(2)) { t[4] -= 0.05; break; } }
    while (t[5] < 1.1) { t[5] += 0.05; if (hit(2)) { t[5] -= 0.05; break; } }
    return { f: f, t: t };
  };
  /* 집게손가락 끝을 총의 한 점 [x, y, z]에 댄다. 너무 접히지 않는 쪽을 고른다 */
  A.reach = function (F, to) {
    const g = V(to[0], to[1], to[2]);
    let best = null, bd = 1e9;
    const go = (ab, a, b) => {
      const c = 0.06 + b * 0.5;
      finger(0, a, b, c, ab);
      const e = toGun(F, _w.copy(_j[3]).lerp(_j[2], 0.3)).distanceTo(g) + 0.002 * b + 0.002 * Math.abs(ab);
      if (e < bd) { bd = e; best = [a, b, c, ab]; }
    };
    for (let ab = -0.25; ab <= 0.4; ab += 0.13) for (let a = -0.35; a < 1.2; a += 0.17) for (let b = 0.05; b < 1.6; b += 0.2) go(ab, a, b);      // 듬성듬성 본 다음
    for (const h of [0.5, 0.25]) { const m = best.slice(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) go(clamp(m[3] + i * 0.13 * h, -0.25, 0.4), clamp(m[0] + j * 0.17 * h, -0.35, 1.2), clamp(m[1] + l * 0.2 * h, 0.05, 1.6)); }      // 가장 가까운 데를 좁혀 본다
    return best;
  };
  /* 엄지 끝을 총의 한 점에 댄다(조정간을 밀 때) */
  A.thumbTo = function (F, to) {
    const g = V(to[0], to[1], to[2]); let best = null, bd = 1e9;
    for (let x = -0.1; x <= 1; x += 0.27) for (let y = -0.9; y <= 0.35; y += 0.25) for (let b = 0; b <= 0.75; b += 0.18) for (let c = -0.05; c <= 0.8; c += 0.28) {
      const t = [x, y, 0.62, b * 0.5, b, c, -0.35, -0.5, 0.6]; thumb(t); const e = toGun(F, _w.copy(_j[3])).distanceTo(g) + 0.0015 * (b + Math.abs(c)); if (e < bd) { bd = e; best = t; }
    }
    return bd < 0.03 ? best : null;
  };
  /* 이미 쥔 손을 총 조각처럼 다룬다(권총에서 왼손이 오른손을 감싸 쥘 때) */
  A.handPrims = function (F, pose) {
    const out = [], at = (v) => toGun(F, v).clone();
    for (let k = 0; k < 5; k++) { if (k === 4) thumb(pose.t); else finger(k, pose.f[k][0], pose.f[k][1], pose.f[k][2], pose.f[k][3] || 0); for (let s = 0; s < 3; s++) out.push({ k: 1, a: at(_j[s]), b: at(_j[s + 1]), r: (k === 4 ? TR : FR[k]) * 0.94 }); }
    for (const x of [0.018, 0, -0.018]) out.push({ k: 1, a: at(_v.set(x, 0, 0.01)), b: at(_w.set(x, 0, 0.08)), r: 0.0155 });
    return out;
  };
  /* 정해 둔 손 모양: 편 손, 주먹, 집은 손, 병을 쥔 손 */
  A.POSES = {
    knob: { f: [[0.95, 1.05, 0.5, 0.04], [1.0, 1.15, 0.6, 0], [1.05, 1.25, 0.7, -0.02], [1.1, 1.3, 0.75, -0.05]], t: [0.62, -0.62, 0.5, 0.2, 0.3, 0.3, -0.35, -0.4, 0.85] },
    open: { f: [[0.12, 0.3, 0.2, 0.09], [0.16, 0.32, 0.22, 0.01], [0.2, 0.36, 0.24, -0.06], [0.24, 0.4, 0.26, -0.15]], t: [0.78, -0.2, 0.6, 0.05, 0.12, 0.12, -0.2, -0.4, 0.9] },
    fist: { f: [[1.35, 1.6, 0.95, 0.03], [1.4, 1.62, 0.95, 0.01], [1.42, 1.62, 0.95, -0.01], [1.42, 1.6, 0.95, -0.04]], t: [0.62, -0.5, 0.6, 0.35, 0.45, 0.7, -0.75, -0.35, 0.5] },
    pinch: { f: [[0.95, 0.75, 0.35, 0.02], [1.0, 0.8, 0.4, 0], [1.15, 1.05, 0.6, -0.02], [1.25, 1.2, 0.7, -0.05]], t: [0.5, -0.72, 0.5, 0.12, 0.1, 0.15, -0.3, -0.35, 0.9] },
    cup: { f: [[0.72, 0.85, 0.5, 0.05], [0.74, 0.85, 0.5, 0], [0.78, 0.88, 0.52, -0.03], [0.82, 0.9, 0.55, -0.07]], t: [0.6, -0.62, 0.52, 0.15, 0.2, 0.25, -0.25, -0.35, 0.9] }
  };

  /* ───── 소매와 아래팔 ───── 손목이 원점, +z가 팔꿈치 쪽, +y 손등 쪽. sl: 0 긴 소매, 1 큼직한 소매, 2 맨팔, 3 넓게 퍼진 소매 */
  function sleeve(L, len, side) {
    const O = L.outfit || 0, AK = G.human.armLook ? G.human.armLook(L) : null, sl = AK ? AK.sl : [0, 1, 0, 0, 2, 2, 2, 2, 2, 1, 3, 1][O] || 0, j = AK ? AK.j : G.hexRGB(L.jacket), skin = G.human.skinRGB(L.skin), acc = G.hexRGB(L.vest || 0x3a3f46), n = LOW ? 10 : 18, pos = [], col = [], idx = [], rows = [], seed = (L.jacket % 97) * 0.37 + side;
    const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], R = (z, r, amp, c, ry) => rows.push([z, r, amp, c, ry || r]);
    const N = LOW ? 12 : 34, z0 = sl === 2 ? 0.0 : 0.03, cuffC = O === 0 || O === 1 ? mul(j, 0.6) : O === 2 || O === 3 || O === 11 ? mul(acc, 0.9) : mul(j, 0.72);
    if (sl === 2) {                                            // 맨팔: 손목은 납작하고 팔꿈치로 가며 굵어진다
      R(-0.02, 0.012, 0, skin, 0.008); R(-0.009, 0.0232, 0, skin, 0.0158);
      for (let i = 0; i <= N; i++) { const t = i / N, d = t * len; R(d, G.lerp(0.0268, 0.0475, G.smooth(clamp(d / 0.2, 0, 1))), 0, skin, G.lerp(0.0186, 0.044, G.smooth(clamp(d / 0.17, 0, 1)))); }
    } else {
      const w = sl === 3 ? 0.056 : sl === 1 ? 0.0395 : 0.0355;
      R(0.018, w * 0.72, 0, mul(j, 0.12)); R(-0.012, w * 0.86, 0, mul(j, 0.2)); R(-0.0135, w * 0.93, 0, cuffC); R(-0.012, w, 0, cuffC);        // 소매 속의 그늘과 끝단
      if (sl === 3) R(0.012, w * 0.99, 0, cuffC);
      else for (let i = 0, m = LOW ? 4 : 8; i <= m; i++) R(-0.008 + (i * 0.0384) / m, w * (1 + (i % 2 ? 0.028 : -0.012)) * (i === m ? 0.96 : 1), 0, mul(cuffC, i % 2 ? 1.08 : 0.86));        // 골이 진 끝단
      R(z0 + 0.0015, w * 1.0, 0, mul(j, 0.45));
      for (let i = 0; i <= N; i++) {
        const t = i / N, d = z0 + 0.004 + t * (len - z0), b = Math.exp(-Math.pow((d - z0 - 0.03) / 0.032, 2)), e = Math.exp(-Math.pow((d - 0.26) / 0.06, 2));
        R(d, w * (sl === 3 ? 1.02 + 0.1 * t : 1.06 + 0.13 * b) + (sl === 3 ? 0.002 : 0.024) * G.smooth(clamp(d / 0.26, 0, 1)), 0.03 + 0.05 * b + 0.06 * e, j);
      }
    }
    A.fore = rows.map((q) => [q[0], q[1], q[4]]);             // 아래팔의 굵기(붕대를 감을 때 쓴다)
    const last = rows[rows.length - 1]; R(last[0] + 0.02, last[1] * 0.75, 0, last[3]); R(last[0] + 0.028, 0.004, 0, last[3]);
    rows.forEach((q, r) => {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU, z = q[0];
        /* 옷 주름: 길이를 따라 비스듬히 감기는 굵은 물결과 잔물결. 골은 어둡다 */
        const w1 = Math.sin(z * 150 + 2.1 * Math.sin(a + seed) + a), w2 = Math.sin(z * 262 - 1.7 * Math.sin(a * 2 + seed * 2)), fold = q[2] ? q[2] * (0.62 * (1 - 2 * Math.abs(w1) * 0.5 - 0.5) * 2 + 0.38 * w2) : 0;
        const m = 1 + fold, sk = q[3] === skin ? 1 - 0.1 * Math.max(0, -Math.sin(a)) : 1, y = Math.sin(a) * q[4] * m - (sl === 2 ? 0 : 0.1 * Math.max(0, z - 0.1) * 0.12), sh = clamp((q[2] ? 1 + fold * 4.2 : 1) * (0.82 + 0.18 * (Math.sin(a) * 0.5 + 0.5)) * sk, 0.4, 1.2);
        pos.push(Math.cos(a) * q[1] * m, y, z); col.push(q[3][0] * sh, q[3][1] * sh, q[3][2] * sh);
        if (r < rows.length - 1) { const A0 = r * n + k, B0 = r * n + ((k + 1) % n); idx.push(A0, B0, A0 + n, B0, B0 + n, A0 + n); }
      }
    });
    /* 왼 손목의 시계(맨팔), 소매 단추 띠(재킷·전술 조끼) */
    const extra = [];
    if (sl === 2 && side) extra.push(['cyl', 0x2a2d31, 0, 0, 0.032, 0.0302, 0.016, 0.0236, 1.5708], ['bz', 0x3a3f46, 0, 0.0245, 0.032, 0.03, 0.009, 0.034], ['box', 0x8fd0e6, 0, 0.0295, 0.032, 0.021, 0.001, 0.024]);
    if (O === 2 || O === 3 || O === 11) extra.push(['box', 0x23262a, 0.012, 0.0355, 0.012, 0.026, 0.004, 0.018], ['box', 0x5a6068, 0.02, 0.038, 0.012, 0.006, 0.002, 0.012]);
    if (sl === 2 && !side) extra.push(['cyl', L.vest || 0x3a3f46, 0, 0, 0.034, 0.0308, 0.02, 0.0243, 1.5708]);
    return { pos: pos, col: col, idx: idx, extra: extra };
  }
  /* 아래팔에 감긴 붕대: 소매(또는 맨팔) 굵기를 따라간다. 한 겹이 (n × 6 × 3)개의 색인이라 앞에서부터 그려 가며 감기는 모습을 낸다 */
  A.wrapN = 20 * 6 * 3;
  A.wrapGeo = function () {
    const F = A.fore || [[0, 0.04, 0.04], [0.5, 0.06, 0.06]], pos = [], col = [], idx = [], n = 20, at = (z) => { let i = 0; while (i < F.length - 2 && F[i + 1][0] < z) i++; const k = clamp((z - F[i][0]) / (F[i + 1][0] - F[i][0] || 1), 0, 1); return [G.lerp(F[i][1], F[i + 1][1], k), G.lerp(F[i][2], F[i + 1][2], k)]; };
    for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) {
      const z = 0.045 + i * 0.0145, r = [];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU, zz = z + [0, 0.001, 0.0135, 0.0175][j] + (k / n) * 0.0145, q = at(zz), e = [-0.001, 0.0042, 0.0052 + (i % 2) * 0.0008, 0.001][j], c = [0.45, 0.86, 0.93, 0.5][j] * (0.86 + 0.14 * Math.sin(a)) * (1 - 0.05 * (i % 3));
        pos.push(Math.cos(a) * (q[0] * 1.05 + e), Math.sin(a) * (q[1] * 1.05 + e), zz); col.push(0.62 * c, 0.58 * c, 0.49 * c);
      }
      if (j < 3) { const b = (i * 4 + j) * n; for (let k = 0; k < n; k++) { const x = b + k, y = b + ((k + 1) % n); if (k < n - 1) idx.push(x, y, x + n, y, y + n, x + n); else idx.push(x, x, x, x, x, x); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  function sleeveGeo(L, len, side) {
    const s = sleeve(L, len, side), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3)); g.setIndex(s.idx); g.computeVertexNormals();
    if (!s.extra.length) return g;
    return A.join([g, G.assemble(s.extra)]);
  }
  /* 모델 여럿을 하나로(자리·법선·색). m이 있으면 그 자리로 옮겨 담는다 */
  A.join = function (list) {
    const P = [], N = [], C = [];
    for (let g of list) {
      if (!g) continue;
      const m = g.m; if (m) g = g.g;
      const q = g.index ? g.toNonIndexed() : g;
      if (m) { const c = q.clone(); c.applyMatrix4(m); for (const v of c.attributes.position.array) P.push(v); for (const v of c.attributes.normal.array) N.push(v); for (const v of c.attributes.color.array) C.push(v); c.dispose(); continue; }
      for (const v of q.attributes.position.array) P.push(v);
      for (const v of q.attributes.normal.array) N.push(v);
      for (const v of q.attributes.color.array) C.push(v);
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return o;
  };

  /* ───── 색 ───── 장갑을 끼는 옷(재킷·전술 조끼·테크웨어)은 손끝까지 장갑, 나머지는 손가락 끝이 드러난 사격 장갑 */
  function paint(col, L) {
    const O = L.outfit || 0, AK = G.human.armLook ? G.human.armLook(L) : null, full = AK ? AK.full : O === 2 || O === 3 || O === 11, skin = G.human.skinRGB(L.skin), glove = AK ? AK.glove : G.hexRGB(0x4a4a46), dark = G.hexRGB(0x26282c), palm = G.hexRGB(0x5a5347), strap = G.hexRGB(0x1f2124), tag = G.hexRGB(L.jacket);
    const nail = [skin[0] * 0.9 + 0.08, skin[1] * 0.86 + 0.06, skin[2] * 0.86 + 0.06], blush = [skin[0] * 0.98, skin[1] * 0.84, skin[2] * 0.82];
    const T = [glove, dark, full ? glove : skin, skin, strap, palm, tag, full ? glove : skin, full ? dark : LOW ? blush : skin, !LOW || full ? (full ? glove : skin) : nail]; U.bare.value = full ? 0 : 1;
    for (let i = 0; i < KIND.length; i++) { const c = T[KIND[i]]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
  }

  /* ───── 화면에 나오는 두 손 ───── */
  let mat = null, armMat = null;
  const look = () => G.lookOf(G.profile.look);
  function Hand(side) {                                        // side: 0 오른손, 1 왼손
    this.side = side; this.cache = {}; this.cur = ''; this.k = 1; this.sp = 9;
    if (!IDX) build(A.POSES.open);
    const n = KIND.length, g = (this.geo = new THREE.BufferGeometry());
    this.from = { P: new Float32Array(n * 3), N: new Float32Array(n * 3) }; this.to = null;
    this.aP = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); this.aN = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); this.aC = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    g.setAttribute('position', this.aP); g.setAttribute('normal', this.aN); g.setAttribute('color', this.aC); g.setIndex(side ? flipped() : IDX); if (!LOW) g.setAttribute('aF', new THREE.Float32BufferAttribute(FA, 4));
    this.mesh = new THREE.Mesh(g, mat); this.fore = new THREE.Mesh(new THREE.BufferGeometry(), armMat);
    this.mesh.frustumCulled = this.fore.frustumCulled = false;
    this.p = V(); this.q = new THREE.Quaternion();
    this.pose('open', A.POSES.open, 0);
  }
  /* 손 모양을 바꾼다. name마다 한 번만 빚는다. t초에 걸쳐 이어진다 */
  Hand.prototype.pose = function (name, spec, t) {
    if (name === this.cur) return;
    const to = this.cache[name] || (this.cache[name] = build(spec || A.POSES[name], this.side));
    this.cur = name; this.to = to; this.sp = t ? 1 / t : 1e9; this.k = 0;
    this.from.P.set(this.aP.array); this.from.N.set(this.aN.array);
    if (!t) this.blend(1);
  };
  Hand.prototype.has = function (name) { return !!this.cache[name]; };
  Hand.prototype.blend = function (dt) {
    if (this.k >= 1) return;
    this.k = Math.min(1, this.k + dt * this.sp);
    const e = G.smooth(this.k), a = this.aP.array, b = this.aN.array, f = this.from, t = this.to;
    for (let i = 0; i < a.length; i++) { a[i] = f.P[i] + (t.P[i] - f.P[i]) * e; b[i] = f.N[i] + (t.N[i] - f.N[i]) * e; }
    this.aP.needsUpdate = this.aN.needsUpdate = true;
  };
  /* 손목을 p·q에 놓고, 아래팔이 팔꿈치 자리 el을 향하게 한다. 손목이 너무 꺾이면 팔을 손 쪽으로 당긴다 */
  const _f = V(), _b = V(), _r = V(), _n = V();
  Hand.prototype.place = function (p, q, el) {
    this.p.copy(p); this.q.copy(q);
    this.mesh.position.copy(p); this.mesh.quaternion.copy(q);
    _b.set(0, 0, -1).applyQuaternion(q); _n.set(0, 1, 0).applyQuaternion(q);
    _f.subVectors(el, p).normalize();
    const an = _b.angleTo(_f), mx = 0.95;
    if (an > mx) { _r.crossVectors(_f, _b); if (_r.lengthSq() > 1e-8) _f.applyAxisAngle(_r.normalize(), an - mx); }
    _n.addScaledVector(_f, -_n.dot(_f)).normalize(); _r.crossVectors(_n, _f);
    this.fore.quaternion.setFromRotationMatrix(_m.makeBasis(_r, _n, _f));
    this.fore.position.copy(p).addScaledVector(_b, 0.012);
  };
  Hand.prototype.show = function (on) { this.mesh.visible = this.fore.visible = on; };

  /* 차림새가 바뀌면 손과 소매를 다시 칠한다. VR에서는 팔꿈치까지만, PC에서는 화면 밖까지 뻗는다 */
  let vrLen = false;
  A.dress = function () {
    const L = look(), O = L.outfit || 0; U.wv.value = (G.human.armLook ? G.human.armLook(L).sl === 2 : O >= 4 && O <= 8) ? 0 : 1;      // 맨팔에는 옷감의 결이 없다
    for (const h of [A.R, A.L]) {
      paint(h.aC.array, L); h.aC.needsUpdate = true;
      h.fore.geometry.dispose(); h.fore.geometry = sleeveGeo(L, vrLen ? 0.27 : 0.5, h.side);
    }
    if (G.offGlove && offOwn) offHand();
  };
  A.setVR = function (on) { if (on === vrLen) return; vrLen = on; A.dress(); };

  /* VR의 지도 든 손(xrhud.js가 만든 펼친 손과 주먹)도 같은 손으로 바꾼다. 한 모델로 잇는다 */
  let offOwn = false;
  function offHand() {
    const L = look(), z = V(0, 0, -1), y = V(0, 1, 0), x = V().crossVectors(y, z), q = new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(x, y, z)), at = V(0, -0.012, 0.062);
    const f = V(0.02, -0.07, 0.24).normalize(), r = V().crossVectors(y, f).normalize(), u = V().crossVectors(f, r), arm = new THREE.Matrix4().makeBasis(r, u, f).setPosition(at.x, at.y, at.z + 0.012);
    for (const [m, name] of [[G.offGlove, 'open'], [G.offFist, 'fist']]) {
      const b = build(A.POSES[name], true), g = new THREE.BufferGeometry(), c = new Float32Array(KIND.length * 3);
      paint(c, L);
      g.setAttribute('position', new THREE.BufferAttribute(b.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.N, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(flipped());
      const old = m.geometry;
      m.geometry = A.join([{ g: g, m: new THREE.Matrix4().compose(at, q, V(1, 1, 1)) }, { g: sleeveGeo(L, 0.27, 1), m: arm }]); m.material = mat; old.dispose();
    }
    offOwn = true;
  }

  A.init = function () {
    mat = A.material({ shin: 22, spec: 0x1a1a1a, gloss: 0.32, weave: 0.05, skin: 1 }); armMat = A.material({ shin: 10, spec: 0x0c0c0c, gloss: 0.12, weave: 0.085 });
    A.R = new Hand(0); A.L = new Hand(1);
    A.group = new THREE.Group(); A.group.add(A.R.mesh, A.R.fore, A.L.mesh, A.L.fore);
    A.dress(); G.onProfile(A.dress);
    /* 켤 때는 얼굴 자료(G.PFR)가 아직 없고, 처음 온 사람의 차림도 이 뒤에 정해진다: 살빛의 밑천이 달라지면 한 번 더 칠한다(내 손이 내 얼굴과 같은 살빛이게) */
    const sn = () => { const l = G.profile.look; let h = G.PFR && G.PFR.ready ? 7 : 3; for (let i = 0; i < l.length; i++) h = (h * 31 + (l[i] | 0)) | 0; return h; }; let sg = sn(); G.onProfile(() => { sg = sn(); });
    G.on('tick', () => { const n = sn(); if (n === sg) return; sg = n; A.dress(); for (const h of (G.glove && G.glove.all) || []) h.dress(); });
    if (!LOW) for (const h of [A.R, A.L]) h.mesh.receiveShadow = h.fore.receiveShadow = true;
  };
  /* ───── VR의 두 팔을 한 번에 ───── xrglove.js의 손은 아래팔과 위팔이 따로 네 조각이다. 네 조각을 한 모델로 이어 그리기를 넷에서 하나로 줄인다.
     네 조각은 자리표로만 남고(보이는 층에서 뺀다), 그리기 직전에 그 자리를 읽어 조각마다의 행렬로 넘긴다 */
  const SL = { h: [null, null], m: null, sig: [], v: { value: [] } };
  for (let i = 0; i < 4; i++) SL.v.value.push(new THREE.Matrix4());
  const slSrc = (i) => { const h = SL.h[i >> 1]; return h ? (i & 1 ? h.upper : h.fore) : null; };
  function slGeo() {
    const P = [], N = [], C = [], B = [], I = [];
    for (let i = 0; i < 4; i++) {
      const m = slSrc(i), g = m && m.geometry, q = g && g.attributes; SL.sig[i] = g; if (!q || !q.position || !q.normal || !q.color) continue;
      const o = P.length / 3, n = q.position.count; for (let k = 0; k < n * 3; k++) { P.push(q.position.array[k]); N.push(q.normal.array[k]); C.push(q.color.array[k]); } for (let k = 0; k < n; k++) B.push(i);
      if (g.index) for (let k = 0; k < g.index.count; k++) I.push(o + g.index.array[k]); else for (let k = 0; k < n; k++) I.push(o + k);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 1)); g.setIndex(I); return g;
  }
  const shown = (o) => { while (o && o !== G.scene) { if (!o.visible) return false; o = o.parent; } return !!o; };
  function slMake() {
    SL.m = new THREE.Mesh(new THREE.BufferGeometry(), A.material({ shin: 10, spec: 0x0c0c0c, gloss: 0.12, weave: 0.085, parts: SL.v })); SL.m.frustumCulled = false; SL.m.name = 'vrsleeves'; if (!LOW) SL.m.receiveShadow = true; G.scene.add(SL.m);
    SL.m.onBeforeRender = () => { for (let i = 0; i < 4; i++) { const m = slSrc(i); if (m && m.userData.on) SL.v.value[i].copy(m.matrixWorld); else SL.v.value[i].makeScale(0, 0, 0); } };
  }
  /* gun.js가 그리기 직전에 부른다 */
  A.sleeves = function () {
    if (!SL.h[0] && !SL.h[1]) return;
    let on = false; for (let i = 0; i < 4; i++) { const m = slSrc(i), v = !!m && G.inVR && shown(m); if (m) m.userData.on = v; on = on || v; }
    if (!on) { if (SL.m) SL.m.visible = false; return; }
    let dirty = !SL.m; for (let i = 0; i < 4 && !dirty; i++) { const m = slSrc(i); if (m && m.geometry !== SL.sig[i]) dirty = true; }
    if (!SL.m) slMake();
    if (dirty) { SL.m.geometry.dispose(); SL.m.geometry = slGeo(); }
    SL.m.visible = true;
  };
  G.on('init', () => {
    if (LOW) { slMake(); SL.m.visible = false; }                // 소매의 셰이더도 시작할 때 함께 만든다(VR로 들어가는 순간 끊기지 않게)
    if (G.offGlove && G.offFist) offHand();
    const g = G.glove, H0 = g && g.Hand; if (!H0) return;
    g.Hand = function (left) { H0.call(this, left); if (!this.fore || !this.upper) return; SL.h[left ? 1 : 0] = this; this.fore.layers.mask = this.upper.layers.mask = 0; };
    g.Hand.prototype = H0.prototype;
  });
  A.build = build;
})();
