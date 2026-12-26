/* 잿빛 고리 · water — 바다·호수·강: 크기와 방향이 다른 물결 여러 겹, 얕은 데서 바닥이 비치는 물, 하늘과 구름과 뭍이 비치는 물낯, 해의 반짝임 길, 밀려와 부서지는 파도.
   물낯은 눈을 따라다니는 둥근 판 하나이고(수평선 너머까지 뻗는다) 모양은 모두 셰이더가 그린다. 바탕 그림과 파도의 식은 env2.js에 있다 */
(function () {
  'use strict';
  const G = window.G, Q = !!G.isQuest, cam = new THREE.Vector3();
  let mat, sea, far = null;

  /* 둥근 판: 가까이는 촘촘하고 멀수록 성기다. 끝은 900 km라 비행선에서 내려다봐도 바다와 수평선 사이에 틈(가는 금)이 보이지 않는다 */
  function discGeo() {
    const RR = [6, 20, 50, 120, 300, 750, 1900, 4800, 12000, 900000], K = 40, P = [0, 0, 0], I = [];
    RR.forEach((r, i) => {
      for (let j = 0; j < K; j++) { const a = (j / K) * 6.283185; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
      for (let j = 0; j < K; j++) { const n = (j + 1) % K, a = 1 + (i - 1) * K + j, b = 1 + (i - 1) * K + n, c = 1 + i * K + j, d = 1 + i * K + n; if (!i) I.push(0, d, c); else I.push(a, b, c, b, d, c); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    return g;
  }

  G.initWater = function () {
    const E = G.env;
    E.build();
    const K = G.sky.material.uniforms, mid = !!K.middle, C = (h) => ({ value: new THREE.Color(h) }), nul = { value: null };
    /* 하늘 셰이더의 값을 그대로 빌려 쓴다: 날씨가 바뀌면 물에 비친 하늘도 같이 바뀐다 */
    const un = E.uni({
      sunDir: { value: G.sunDir.clone() }, deep: C(0x12414f), shallow: C(0x3f9a92), foam: C(0xe9f0ee), sunCol: C(0xfff2d8), skyCol: C(0xa9c6d8),
      sunP: { value: 1 }, sHz: K.horizon, sZn: K.zenith, cloudMap: G.cloudU.map, cloudP: G.cloudU.p, noise: K.noise || nul, sSt: { value: new THREE.Color(0x6b4c3a) }
    });
    if (mid) { un.sMd = K.middle; un.kA = K.kA; un.cTop = K.cTop; un.cBase = K.cBase; } else { un.cover = K.cover; un.sTime = K.time; }

    const skyFn = [                                             // 되비친 쪽의 하늘 색(render.js의 하늘과 같은 식). PC는 구름도 비친다
      'vec3 skyAt(vec3 r, float sf) { float h = max(r.y, 0.0);',
      mid ? '  vec3 c = mix(mix(sHz, sMd, smoothstep(0.0, 0.26, h)), sZn, smoothstep(0.1, 0.8, h));' : '  vec3 c = mix(sHz, sZn, pow(h, 0.45));',
      Q ? '' : [mid ? '  vec2 u = r.xz / (h + 0.11) * 0.11 + vec2(kA.y * 0.0035, kA.y * 0.0012); float th = 0.5 - kA.x;' : '  vec2 u = r.xz / (h + 0.12) * 0.11 + vec2(sTime * 0.0035, sTime * 0.0012); float th = 0.5 - cover;',
        '  float n = texture2D(noise, u).r * 0.6 + texture2D(noise, u * 3.1 + 0.37).r * 0.4, d = smoothstep(th - sf * 0.35, th + 0.12 + sf, n) * smoothstep(0.03, 0.25, h);',
        mid ? '  c = mix(c, mix(cTop, cBase, smoothstep(th + 0.05, th + 0.3, n)), d * 0.8);' : '  c = mix(c, vec3(0.86, 0.86, 0.84), d * 0.7);'].join('\n'),
      '  return mix(c, sSt, eW.w * 0.9); }'].join('\n');

    mat = new THREE.ShaderMaterial({
      fog: false, transparent: true, depthWrite: true, uniforms: un,
      /* 맨 바깥 고리만 눈높이보다 한 화소쯤 위로 올린다: 수평선 줄에 하늘 아랫면의 어두운 빛이 새지 않는다(색은 안개 색 그대로) */
      vertexShader: 'varying vec3 vW;\nvoid main() { vec4 w = modelMatrix * vec4(position, 1.0); if (dot(position.xz, position.xz) > 1.0e11) w.y = cameraPosition.y + 1200.0; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999); }',      // 카메라의 먼 끝 너머도 잘리지 않게 눌러 둔다
      fragmentShader: [
        'uniform sampler2D cloudMap, noise; uniform vec3 deep, shallow, foam, sunDir, sunCol, sHz, sZn, sSt; uniform float sunP; uniform vec4 cloudP; varying vec3 vW;',
        mid ? 'uniform vec3 sMd, cTop, cBase; uniform vec4 kA;' : 'uniform float cover, sTime;',
        E.GLSL, E.RIPPLE, E.fog(), skyFn,
        'vec2 sl(vec4 t) { return (t.xy - 0.50196) * 6.4; }',
        'float lost(float fp, float tile) { return smoothstep(0.0, 6.5, log2(max(fp * 256.0 / tile, 1e-4))); }',      // 멀어서 뭉개진 물결의 몫: 그만큼 물낯이 거칠다고 본다(거울처럼 매끈해지지 않게)
        'void main() {',
        '  vec3 ev = cameraPosition - vW; float dist = length(ev); vec3 V = ev / dist; vec2 p = vW.xz, uv = p / ' + E.size.toFixed(1) + ' + 0.5;',
        '  vec4 m = texture2D(eMap, uv); vec3 fl = texture2D(eFlow, p / ' + (G.cfg.SIZE + G.cfg.SIZE / G.cfg.SEG * 2).toFixed(1) + ' + 0.5).rgb;',
        '  float d = max(-m.x, 0.0), s = max(m.y, 0.0), inl = fl.b; vec2 fv = fl.rg * 2.0 - 1.0; float spd = length(fv), fp = max(length(dFdx(p)), length(dFdy(p)));',
        /* 물결: 큰 너울, 중간 물결, 잔물결. 저마다 다른 쪽으로 흐르고, 호수에서는 잔잔하다 */
        '  float rough = eW.z, big = (1.0 - inl) * smoothstep(1.0, 14.0, s), a1 = mix(0.105, 0.042, inl) * (0.45 + 0.55 * smoothstep(0.0, 4.0, s)) * rough, a2 = mix(0.085, 0.022, inl) * (0.35 + 0.65 * smoothstep(0.5, 9.0, s)) * rough, a3 = 0.055 * big * rough;',
        '  vec4 g1 = texture2D(eNse, p * 0.0009 + eP.zw), g2 = ' + (Q ? 'g1.gbra' : 'texture2D(eNse, p.yx * 0.0031 - eP.zw * 2.0)') + '; vec2 wv = (vec2(g1.r, g2.r) - 0.5) * 1.6 * smoothstep(45.0, 150.0, cameraPosition.y) * (1.0 - 0.85 * inl);',      // wv: 하늘에서 보면 같은 무늬가 줄지어 되풀이된다. 자리를 넓게 일그러뜨려 줄을 흩는다
        '  vec2 pa = mat2(0.82, 0.57, -0.57, 0.82) * p + wv * 46.0, pb = mat2(0.36, -0.93, 0.93, 0.36) * p + wv.yx * 90.0;',
        Q ? '  vec4 t1 = texture2D(eWav, p / 6.3 + eO.xy + wv * 4.0), t2 = texture2D(eWav, pa / 31.0 + eO.zw); vec2 S = sl(t1) * a1 * 1.1 + (sl(t2) * mat2(0.82, 0.57, -0.57, 0.82)) * (a2 + a3) * (1.0 - 0.55 * smoothstep(0.1, 0.7, fp)); float hh = t2.b;'
          : ['  vec4 t1 = texture2D(eWav, p / 5.3 + eO.xy), t2 = texture2D(eWav, pa / 17.0 + eO.zw), t3 = texture2D(eWav, pb / 67.0 + eP.xy), t4 = texture2D(eWav, pa.yx / 2.1 - eO.yx * 1.7);',
            '  vec2 S = sl(t1) * a1 + (sl(t2) * mat2(0.82, 0.57, -0.57, 0.82)) * a2 + (sl(t3) * mat2(0.36, -0.93, 0.93, 0.36)) * a3 + sl(t4) * a1 * 0.55 * (1.0 - smoothstep(12.0, 45.0, dist)); float hh = t2.b * 0.55 + t3.b * 0.45;'].join('\n'),
        Q ? '  float lo = t1.a; { vec2 gx = dFdx(p) / 3.3, gy = dFdy(p) / 3.3; if (dist < 60.0 && s < 30.0) lo = mix(textureGrad(eWav, p / 3.3 + S * 0.5 + 0.17, gx, gy).a * 0.62 + lo * 0.44, lo, smoothstep(25.0, 60.0, dist)); }' : '  float lo = mix(texture2D(eWav, p / 3.3 + S * 0.5 + 0.17).a * 0.62 + t4.a * 0.44, t1.a, smoothstep(25.0, 90.0, dist));',
        /* 강물: 무늬를 흐르는 쪽으로 밀되, 늘어지기 전에 반 박자 어긋난 두 장을 번갈아 섞는다 */
        '  float riv = 0.0; if (spd > 0.03) { vec2 rx = dFdx(p) / 4.6, ry = dFdy(p) / 4.6, f = fv * 0.55; float c0 = fract(eW.y * 0.3), c1 = fract(c0 + 0.5), k = abs(1.0 - 2.0 * c0);',
        '    vec4 r = mix(textureGrad(eWav, p / 4.6 - f * c0, rx, ry), textureGrad(eWav, p / 4.6 + 0.37 - f * c1, rx, ry), k); riv = smoothstep(0.03, 0.4, spd); S = mix(S, sl(r) * 0.075, riv); lo = mix(lo, r.a, riv); }',
        '  float v1 = lost(fp, 5.3), v2 = lost(fp, 17.0), v3 = lost(fp, 67.0), var = a1 * a1 * v1 + a2 * a2 * v2 + a3 * a3 * v3;',
        /* 바람 자락: 넓게 번진 거칠고 잔잔한 자리. 하늘에서 본 바다가 한 가지 색으로 보이지 않게 한다 */
        '  float gust = g1.r * 0.6 + g2.r * 0.4 - 0.5; S *= 1.0 + gust * 0.9; var *= 1.0 + gust * 1.2;',
        '  float rif = 0.0; if (dist < 45.0) { float nk = 1.0 - smoothstep(28.0, 45.0, dist); if (eRn.y > 0.0) { vec3 rp = envRip(p); S -= rp.xy * nk; rif = rp.z * nk; } if (eRn.x > 0.02) { float rk = eRn.x * (1.0 - smoothstep(6.0, ' + (Q ? '15.0' : '32.0') + ', dist)); if (rk > 0.0) S -= (envDrop(p * 1.9, eW.y)' + (Q ? '' : ' + envDrop(p * 3.1 + 7.3, eW.y * 1.13 + 0.4)') + ') * rk * 0.3; } }',
        '  float grz = smoothstep(0.0, 0.16, V.y); vec3 n = normalize(vec3(-S.x, 1.0, -S.y)), nr = normalize(vec3(-S.x * mix(0.3, 1.0, grz), 1.0, -S.y * mix(0.3, 1.0, grz)));',
        '  float sg = sqrt(var + 0.0006), nv = max(dot(nr, V), 0.0), F = 0.02 + 0.98 * pow(1.0 - nv, 5.0 * exp(-2.69 * sg)) / (1.0 + 22.7 * pow(sg, 1.5));',      // 잔물결에 흩어진 물낯의 반사율: Bruneton 외 2010의 근사식
        '  vec3 R = reflect(-V, nr); R.y = abs(R.y) + sg * 0.55; R = normalize(R); vec3 ref = skyAt(R, min(sg * 1.6, 0.3));',
        /* 뭍이 비친다: 되비친 길을 따라 섬 지도의 높이를 네 번 재 본다. 가까운 언덕과 벼랑이 물낯에 어둡게 드리운다 */
        Q ? '' : '  if (s < 85.0) { vec2 rd = normalize(R.xz + 1e-5); float el = R.y / max(length(R.xz), 1e-3), oc = 0.0; for (int i = 0; i < 4; i++) { float t = 5.0 * pow(2.5, float(i)); float h = texture2D(eMap, uv + rd * t / ' + E.size.toFixed(1) + ').x; oc = max(oc, smoothstep(-1.2, 3.0 + t * 0.06, h + smoothstep(0.4, 2.4, h) * 2.5 - el * t)); } ref = mix(ref, (sHz + sZn) * vec3(0.07, 0.095, 0.055), oc * 0.78 * (1.0 - smoothstep(50.0, 84.0, s))); }',
        '  vec2 cu = p * 0.0025 + cloudP.xy; float cl = 1.0 - cloudP.w * smoothstep(0.5 - cloudP.z, 0.7 - cloudP.z, ' + (Q ? 'texture2D(cloudMap, cu).r' : 'texture2D(cloudMap, cu).r * 0.62 + texture2D(cloudMap, cu * 2.7 + 0.37).r * 0.38') + ');',      // 구름 그림자(땅과 같은 무늬)
        /* 물빛: 깊을수록 짙고, 호수와 강은 조금 더 탁한 풀빛이다. 너울의 등은 빛이 비쳐 밝다 */
        '  float wet = 1.0 - exp(-d * 0.5); vec3 body = mix(shallow, deep, smoothstep(0.0, 1.0, wet)); body = mix(body, mix(vec3(0.085, 0.115, 0.066), vec3(0.016, 0.05, 0.05), smoothstep(0.1, 1.0, wet)), inl * 0.88); body *= 1.0 + (hh - 0.5) * 0.9 * rough * (1.0 - v3) + gust * 0.3; body *= 0.66 + 0.34 * cl;',
        '  float al = 1.0 - exp(-d * mix(0.85, 1.35, inl) / max(V.y, 0.3) * 0.62); al = max(al, smoothstep(2.4, 4.2, d)); F *= smoothstep(0.0, 0.12, d) * (1.0 - 0.35 * eW.w);',
        '  float A = 1.0 - (1.0 - al) * (1.0 - F); vec3 col = (body * al * (1.0 - F) + ref * F) / max(A, 0.004);',
        /* 거품: 밀려와 부서지는 파도, 물가에 남은 거품, 바위 벼랑에 부딪는 물, 강 여울, 바람 센 날의 흰 물결 */
        '  float fo = 0.0; if (s < 30.0) { vec3 sf = envSurf(s, p, lo) * (1.0 - inl); sf.xy *= (1.0 - smoothstep(0.24, 0.46, d / (s + 1.0))) * (1.0 - smoothstep(3.6, 6.0, d)); col = mix(col, shallow * 1.35, sf.y * 0.55); fo = max(sf.x * 0.92, sf.z * 0.85);',
        '    float cliff = smoothstep(0.34, 0.9, d / (s + 0.6)) * smoothstep(4.5, 0.4, s); fo = max(fo, cliff * smoothstep(0.5, 0.75, lo + 0.25 * sin(eW.x * 6.2832 + p.x * 0.11 + p.y * 0.07)) * (1.0 - inl) * 0.8);',
        '    fo = max(fo, inl * smoothstep(0.62, 0.9, lo) * smoothstep(0.9, 0.15, s) * 0.3 + riv * smoothstep(0.68, 0.95, lo) * smoothstep(4.5, 1.0, s) * 0.3); }',
        Q ? '' : '  fo = max(fo, smoothstep(0.9 - 0.12 * rough, 0.98 - 0.1 * rough, hh + gust * 0.14) * smoothstep(0.42, 0.8, lo + (t4.b - 0.5) * 0.7) * big * 0.7 * (1.0 - smoothstep(90.0, 420.0, dist)));',
        '  fo = max(fo, rif * smoothstep(0.3, 0.7, lo) * 0.7);',
        '  float A2 = A + fo * (1.0 - A); col = mix(col, mix(foam, vec3(0.74) * eL, 0.75) * (0.62 + 0.38 * cl) * (0.8 + 0.3 * smoothstep(0.35, 0.95, lo) + clamp(dot(S, sunDir.xz) * -0.9, -0.12, 0.12)) * (1.0 - 0.4 * eW.w), fo / max(A2, 0.004));',
        /* 해의 반짝임: 물결의 기울기가 해와 눈의 한가운데를 볼 때 빛난다. 가까이는 낱낱의 점, 멀리는 해 쪽으로 뻗은 빛길이 된다 */
        '  if (sunP > 0.0) { vec3 H = normalize(V + sunDir); vec2 q = S + H.xz / max(H.y, 0.05); float gz = smoothstep(6.0, 70.0, dist), vr = var * 1.15 + 0.0016 + 0.0052 * gz, fh = 0.02 + 0.98 * pow(1.0 - max(dot(V, H), 0.0), 5.0);',
        '    float sp = exp(-dot(q, q) / (2.0 * vr)) / (6.2832 * vr) * fh / (4.0 * pow(max(H.y, 0.2), 4.0) * max(V.y, 0.16)); if (sp > 0.004) { float gk = texture2D(eWav, p * 0.37 + eO.zw * 2.0 + S * 0.4).b * texture2D(eWav, p.yx * 1.13 - eO.xy * 3.0 + S * 0.5).b; col += sunCol * min(sp * 1.7, 4.0) * mix(smoothstep(0.24, 0.5, gk) * 2.4, 1.0, gz * 0.75) * sunP * cl * (1.0 - fo) * (1.0 - eW.w) / max(A2, 0.05); A2 = max(A2, min(sp * sunP * 0.4, 1.0)); } }',
        '  vec4 rg = envRing(p, dist); col = mix(col, vec3(dot(col, vec3(0.34))) * vec3(1.12, 0.94, 0.8), rg.a * 0.62); float rl = clamp(max(rg.r, rg.b), 0.0, 1.0); col = mix(col, rg.rgb * 1.5, rl); A2 = max(A2, rl);',
        '  if (m.x > 0.7) { col = mix(vec3(0.05, 0.075, 0.03), vec3(0.1, 0.105, 0.05), g2.r) * eL * 1.6; A2 = 1.0; }',      // 땅 조각이 너무 멀어 그려지지 않은 자리: 바다 대신 어렴풋한 땅빛으로 메운다
        '  gl_FragColor = vec4(col, A2);',      // (맨 끝: 수평선에서는 하늘 셰이더의 수평선 색과 똑같아져서 금이 보이지 않는다)
        '  #include <tonemapping_fragment>',
        '  #include <encodings_fragment>',
        '  vec4 fg = envFogMin(-ev, smoothstep(2600.0, 9000.0, dist)); gl_FragColor = vec4(mix(gl_FragColor.rgb, fg.rgb, fg.a), max(A2, fg.a));',
        '}'].join('\n')
    });
    sea = new THREE.Mesh(discGeo(), mat);
    sea.renderOrder = -1; sea.frustumCulled = false;            // 반투명 가운데 가장 먼저: 바닥이 비치고, 연기·불빛은 그 위에 얹힌다
    G.scene.add(sea); G.sea = sea;
    farIslands();
  };

  /* ── 먼 섬들 ── 수평선 가까이 2,200~2,900 m에 일곱 개. 골짜기가 파인 산비탈에 숲과 바위, 물가의 벼랑이 있고, 섬을 덮은 것과 같은 안개에 잠긴다.
     맑은 날에는 안개 너머로도 옅은 실루엣이 남고, 발치부터 안개에 녹아든다 */
  const FU = { fk: { value: 0.3 } };
  function farIsland(P, I, cx, cz, R, H, peaks, sx, rot, seed) {
    const rnd = G.mulberry(seed), SG = Q ? 40 : 72, RG = Q ? 9 : 16, ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3, rnd() * 6.3], c = Math.cos(rot), s = Math.sin(rot), base = P.length / 3, ox = seed * 13.7;
    const out = (a) => 0.8 + 0.13 * Math.sin(2 * a + ph[0]) + 0.08 * Math.sin(3 * a + ph[1]) + 0.05 * Math.sin(7 * a + ph[2]) + 0.03 * Math.sin(13 * a + ph[3]);      // 울퉁불퉁한 해안선
    const hgt = (u, v, t) => {                                  // 봉우리마다 종 모양 산, 그 위에 물이 깎은 골과 등성이
      let h = 0;
      for (const p of peaks) { const d2 = ((u - p[0]) * (u - p[0]) + (v - p[1]) * (v - p[1])) / (p[3] * p[3]); h = Math.max(h, p[2] * Math.exp(-d2 * 1.5)); }
      const rg = 1 - Math.abs(2 * G.fbm(u * 3.1 + ox, v * 3.1 + 4.2, 4) - 1), b = G.fbm(u * 1.4 + ox + 7, v * 1.4, 3);
      h = h * (0.62 + 0.62 * rg * rg) + 0.13 * b * (1 - t);
      return H * h * (1 - Math.pow(t, 5)) + (t < 1 ? 5 * (1 - t) * b : 0);
    };
    const vert = (u, v, y) => { const x = u * R * sx, z = v * R; P.push(cx + x * c - z * s, y, cz + x * s + z * c); };
    vert(0, 0, hgt(0, 0, 0));
    for (let i = 1; i <= RG; i++) { const t = i / RG; for (let j = 0; j < SG; j++) { const a = (j / SG) * 6.2832 + (i % 2) * 0.04, o = out(a) * t, u = Math.cos(a) * o, v = Math.sin(a) * o; vert(u, v, i === RG ? -6 : hgt(u, v, t)); } }
    for (let j = 0; j < SG; j++) I.push(base, base + 1 + ((j + 1) % SG), base + 1 + j);     // 윗면이 앞면(위를 본다)
    for (let i = 1; i < RG; i++) for (let j = 0; j < SG; j++) { const a = base + 1 + (i - 1) * SG + j, b = base + 1 + (i - 1) * SG + ((j + 1) % SG); I.push(a, b, a + SG, b, b + SG, a + SG); }
  }
  function farIslands() {
    const P = [], I = [], at = (deg, d) => [Math.cos(deg * Math.PI / 180) * d, Math.sin(deg * Math.PI / 180) * d], E = G.env;
    /* 중심에서 2,200~2,900 m: 어느 해안에서도 1,200 m 넘게 떨어져 있다 */
    let p = at(20, 2700); farIsland(P, I, p[0], p[1], 720, 270, [[-0.2, 0.1, 1, 0.45], [0.35, -0.15, 0.7, 0.4]], 1.3, 0.4, 11);     // 두 봉우리 큰 섬
    p = at(78, 2400); farIsland(P, I, p[0], p[1], 150, 66, [[0, 0, 1, 0.6]], 1.2, 1.1, 12);                                     // 바위섬 둘
    p = at(84, 2520); farIsland(P, I, p[0], p[1], 100, 46, [[0.1, 0, 1, 0.7]], 1, 0.2, 13);
    p = at(140, 2500); farIsland(P, I, p[0], p[1], 540, 76, [[-0.3, 0, 0.8, 0.5], [0.3, 0.05, 1, 0.5]], 2, 2.3, 14);             // 길고 낮은 섬
    p = at(205, 2800); farIsland(P, I, p[0], p[1], 500, 330, [[0, 0, 1, 0.42]], 1, 0, 15);                                     // 화산섬
    p = at(262, 2650); farIsland(P, I, p[0], p[1], 390, 140, [[0.1, -0.1, 1, 0.55], [-0.4, 0.2, 0.5, 0.35]], 1.4, 0.9, 16);
    p = at(322, 2550); farIsland(P, I, p[0], p[1], 520, 165, [[-0.35, 0, 1, 0.38], [0.35, 0.05, 0.85, 0.38]], 1.5, 2.6, 17);      // 쌍봉 섬
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    far = new THREE.Mesh(g, new THREE.ShaderMaterial({ fog: false, uniforms: E.uni(Object.assign({ sunDir: { value: G.sunDir } }, FU)),
      vertexShader: 'varying vec3 vN, vP;\nvoid main(){ vN = normal; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99998); }',      // 보이는 거리 끝에서 잘리지 않게
      fragmentShader: ['uniform vec3 sunDir, eL; uniform float fk; uniform sampler2D eNse; varying vec3 vN, vP;', E.fog(),
        'void main() { vec3 n = normalize(vN); vec4 a = texture2D(eNse, vP.xz * 0.0031), b = texture2D(eNse, vP.xz * 0.017 + vP.y * 0.004); float st = texture2D(eNse, vec2(0.31, vP.y * 0.012 + a.r * 0.06)).r;',
        '  float rock = smoothstep(0.86, 0.66, n.y + (b.r - 0.5) * 0.34), sand = smoothstep(7.0, 1.5, vP.y + (a.b - 0.5) * 9.0) * smoothstep(0.86, 0.95, n.y);',
        '  vec3 c = mix(vec3(0.036, 0.058, 0.026), vec3(0.085, 0.1, 0.04), a.r) * (0.55 + 0.9 * b.g); c = mix(c, vec3(0.115, 0.1, 0.088) * (0.6 + 0.8 * st), rock); c = mix(c, vec3(0.3, 0.26, 0.18), sand * 0.7);',
        '  float l = max(dot(n, sunDir), 0.0); gl_FragColor = vec4(c * eL * (0.62 + 1.05 * l + 0.25 * n.y), 1.0);',
        '  #include <tonemapping_fragment>', '  #include <encodings_fragment>',
        '  vec3 v = vP - cameraPosition; vec4 fg = envFog(v); float k = min(fg.a, 1.0 - fk * smoothstep(-2.0, 60.0, vP.y)); gl_FragColor.rgb = mix(gl_FragColor.rgb, fg.rgb, k); }'].join('\n') }));
    far.frustumCulled = false;
    G.scene.add(far); G.farIsles = far;
  }

  G.updateWater = function (now) {
    const fog = G.scene.fog, S = G.SKIES[G.skyIdx] || G.SKIES[0];
    G.env.tick(now);
    G.camera.getWorldPosition(cam);
    sea.position.set(cam.x, 0, cam.z);
    mat.uniforms.sSt.value.copy(fog.color).multiplyScalar(0.55);      // 폭풍 속에서는 하늘 대신 재구름이 비친다
    /* 먼 섬: 맑은 날에만 안개 너머로 실루엣이 남는다. 안개가 짙으면(새벽 안개·비·폭풍 속) 사라진다 */
    const clear = S.fog[1] > 420 ? 1 : 0, k = clear * G.clamp((fog.far - 260) / 300, 0, 1) * (S.night ? 0.16 : S.cs ? 0.24 : 0.15);
    FU.fk.value = k; far.visible = clear ? k > 0.005 : fog.far > 420 && cam.y > 60;
  };
  /* 날씨가 바뀌면 물에 비치는 해와 하늘빛도 맞춘다 */
  G.setWaterSky = function (dir, sunCol, zenith, horizon) {
    const U = mat.uniforms, S = G.SKIES[G.skyIdx] || G.SKIES[0];
    U.sunDir.value.copy(dir); U.sunCol.value.copy(sunCol); U.skyCol.value.copy(zenith).lerp(horizon, 0.55);
    U.sunP.value = S.cs ? S.sunI * 0.42 * (S.glow === undefined ? 1 : Math.max(0.35, Math.min(1, S.glow))) : 0;      // 해가 구름에 가린 날에는 반짝이지 않는다
  };
})();
