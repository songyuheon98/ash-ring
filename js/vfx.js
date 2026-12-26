/* 잿빛 고리 · vfx — 연기·불·폭발이 함께 쓰는 입자판 한 벌(그리기 호출 1), 튀는 파편(1), 땅에 눌어붙는 그을음(1). 쓰는 것이 없으면 아무것도 그리지 않는다 */
(function () {
  'use strict';
  const G = window.G, Q = G.isQuest, N = Q ? 210 : 460, ND = Q ? 20 : 44, NS = 10, SG = 8;      // 입자·파편·그을음 수, 그을음 격자 칸
  const list = [], order = new Int16Array(N), dist = new Float32Array(N), cam = new THREE.Vector3(), nv = new THREE.Vector3(), col = new THREE.Color(), d = new THREE.Object3D();
  const V = (G.vfx = { quest: Q, wx: -0.94, wz: -0.33, wind: 0.34, live: 0 });
  const A = [];      // 입자마다 넘기는 값 다섯 묶음
  let mesh = null, U = null, deb = null, scorch = null, skyWas = -1, lastI = 0;

  /* ── 그림판: 4×4칸. R 울퉁불퉁한 밝기, G 두께(옅어질 때 얇은 곳부터 사라진다), B 뜨거운 속 ──
     0~3 연기 뭉치, 4~7 불꽃 혀, 8 섬광 갈래, 9 둥근 빛, 10 충격파 고리, 11 솟구치는 흙, 12 불똥 줄기, 13 작은 점, 14 타는 바닥, 15 흩어진 흙먼지 */
  function atlas() {
    const S = Q ? 64 : 128, W = S * 4, px = new Uint8Array(W * W * 4), rnd = G.mulberry(90210), P = 16, tab = new Float32Array(P * P);
    for (let i = 0; i < P * P; i++) tab[i] = rnd();
    const vn = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), at = (a, b) => tab[((b % P + P) % P) * P + ((a % P + P) % P)];
      return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
    };
    const fb = (x, y) => vn(x, y) * 0.55 + vn(x * 2.1 + 5, y * 2.1 + 3) * 0.28 + vn(x * 4.3 + 1, y * 4.3 + 8) * 0.17;
    const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const puffs = [];
    for (let c = 0; c < 4; c++) {                               // 연기 뭉치: 크고 작은 공을 겹친 높낮이
      const L = [];
      for (let i = 0; i < 15; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.56, q = 0.2 + rnd() * 0.24; L.push([Math.cos(a) * r, Math.sin(a) * r, q]); }
      L.push([0, 0, 0.5]); puffs.push(L);
    }
    for (let c = 0; c < 16; c++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = ((i + 0.5) / S) * 2 - 1, y = ((j + 0.5) / S) * 2 - 1, r = Math.hypot(x, y), n = fb(x * 2.2 + c * 3.1 + 7, y * 2.2 + c * 1.7 + 7), edge = 1 - sm(0.8, 0.98, Math.max(Math.abs(x), Math.abs(y)));
      let R = 1, g = 0, b = 0;
      if (c < 4) {
        let h = 0, wx = x + (n - 0.5) * 0.22, wy = y + (vn(x * 3 + 2, y * 3 + c) - 0.5) * 0.2;
        for (const s of puffs[c]) { const q = 1 - ((wx - s[0]) * (wx - s[0]) + (wy - s[1]) * (wy - s[1])) / (s[2] * s[2]); if (q > 0) h = Math.max(h, Math.sqrt(q) * (0.55 + s[2])); }
        g = Math.min(1, h * 1.25) * (0.62 + n * 0.7) * (1 - sm(0.5, 0.97, r)); R = 0.52 + 0.5 * Math.min(1, h * 1.05) * (0.7 + n * 0.55); b = sm(0.3, 0.95, g);
      } else if (c < 8) {
        const v = (y + 1) / 2, k = c - 4, cx = Math.sin(v * (3.2 + k * 0.7) + k * 1.9) * 0.2 * v, w = (0.5 + k * 0.03) * Math.pow(Math.max(0, 1 - v), 0.62) * sm(-0.06, 0.22, v) + 0.015;
        const q = Math.max(0, 1 - Math.abs(x - cx + (n - 0.5) * 0.34 * v) / w), t = q * (1 - sm(0.72, 1, v)) * sm(0, 0.1, v);
        g = Math.min(1, t * 1.5) * (0.7 + n * 0.5); R = 0.7 + n * 0.5; b = sm(0.35, 0.95, t * (1.15 - v * 0.7));
      } else if (c === 8) {
        const a = Math.atan2(y, x), sp = Math.pow(Math.abs(Math.sin(a * 3.5 + 0.7)), 22) + Math.pow(Math.abs(Math.sin(a * 5 + 2.1)), 40) * 0.8;
        g = Math.min(1, Math.pow(Math.max(0, 1 - r * 1.55), 1.6) * 1.8 + sp * Math.pow(Math.max(0, 1 - r), 1.5) * 0.9); b = Math.pow(Math.max(0, 1 - r * 1.4), 2);
      } else if (c === 9) { g = Math.pow(Math.max(0, 1 - r), 2); b = g * g; }
      else if (c === 10) { const q = r - 0.86; g = (q > 0 ? Math.exp(-q * q * 900) : Math.exp(-q * q * 60)) * (0.7 + n * 0.5); b = g; }
      else if (c === 11) {                                      // 아래 한 점에서 부챗살로 솟는 흙줄기
        const vy = y + 1, a = Math.atan2(x, vy + 0.1), rr = Math.hypot(x, vy) / 1.95, k = vn(a * 9 + 24, 6.5) * 0.4 + vn(Math.abs(a) * 6 + 2, 9.5) * 0.1 + vn(a * 17 + 9, rr * 2 + 1) * 0.3 + vn(a * 37 + 4, rr * 4) * 0.2, top = 0.42 + k * 0.75, gr = vn(x * 21 + 40, y * 21 + 40);      // gr 흙 알갱이: 끝으로 갈수록 낱알로 흩어진다
        g = (1 - sm(top * 0.45, top, rr)) * (1 - sm(0.25, 0.7, Math.abs(a))) * (0.5 + 0.7 * fb(x * 5 + 3, y * 5)) * (0.55 + k * 0.8) * (1 - sm(0.3, 0.9, rr) * (1 - sm(0.35, 0.7, gr)) * 0.85); R = 0.5 + n * 0.45 + gr * 0.25; b = 0;
      } else if (c === 12) { g = Math.pow(Math.max(0, 1 - Math.abs(y) * 7), 1.5) * (1 - sm(0.25, 0.95, Math.abs(x))); b = g; }
      else if (c === 13) { g = sm(0.62, 0.1, r); g = r < 0.62 ? 1 - sm(0.12, 0.62, r) : 0; b = g; }
      else if (c === 14) { g = Math.pow(Math.max(0, 1 - r * 1.02), 0.8) * sm(0.32, 0.7, fb(x * 4 + 2, y * 4 + 6) + (1 - r) * 0.22); R = 0.6 + n * 0.6; b = sm(0.5, 0.9, g); }
      else { g = sm(0.36, 0.78, fb(x * 3.4 + 11, y * 3.4 + 4) + 0.2) * (1 - sm(0.35, 0.96, r)); R = 0.7 + n * 0.4; }
      const o = (((c >> 2) * S + j) * W + (c & 3) * S + i) * 4;
      px[o] = Math.min(255, R * 190); px[o + 1] = Math.max(0, Math.min(255, g * edge * 255)); px[o + 2] = Math.max(0, Math.min(255, b * edge * 255)); px[o + 3] = 255;
    }
    const t = new THREE.DataTexture(px, W, W, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }

  function blank() {
    return { on: false, hold: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, drag: 0, g: 0, wind: 0, t: 0, life: 1, s0: 1, s1: 1, str: 1, rot: 0, vr: 0, cell: 0, mode: 0,
      r0: 1, g0: 1, b0: 1, r1: 1, g1: 1, b1: 1, ck: 1, a: 1, fin: 0, fout: 0.4, e0: 0, e1: 0, add0: 0, add1: 0, em0: 0, em1: 0, gy: -999, nx: 0, ny: 0, nz: 0, bot: 0 };
  }
  /* 입자 하나를 빌린다(꽉 찼으면 가장 오래된 것을 다시 쓴다). 돌려받은 것에 값을 채워 넣는다. hold면 빌린 쪽이 끌 때까지 남는다 */
  V.get = function (hold) {
    let p = null, old = -1;
    for (let k = 0; k < N; k++) { const i = (lastI + k) % N; if (!list[i].on) { p = list[i]; lastI = (i + 1) % N; break; } }
    if (!p) { for (let i = 0; i < N; i++) { const q = list[i]; if (!q.hold && q.t / q.life > old) { old = q.t / q.life; p = q; } } if (!p) return hold ? null : dummy; }
    p.on = true; p.hold = !!hold; p.t = 0; p.life = 1; p.vx = p.vy = p.vz = 0; p.drag = 0; p.g = 0; p.wind = 0; p.str = 1; p.rot = 0; p.vr = 0; p.cell = 0; p.mode = 0; p.ck = 1; p.a = 1; p.fin = 0; p.fout = 0.4;
    p.e0 = p.e1 = p.add0 = p.add1 = p.em0 = p.em1 = 0; p.gy = -999; p.nx = p.ny = p.nz = 0; p.bot = 0;
    return p;
  };
  const dummy = blank();
  /* 자주 쓰는 값 묶어 넣기: 자리, 빛깔(선형) */
  V.at = (p, x, y, z, vx, vy, vz) => { p.x = x; p.y = y; p.z = z; p.vx = vx || 0; p.vy = vy || 0; p.vz = vz || 0; return p; };
  V.col = (p, r0, g0, b0, r1, g1, b1) => { p.r0 = r0; p.g0 = g0; p.b0 = b0; p.r1 = r1 === undefined ? r0 : r1; p.g1 = g1 === undefined ? g0 : g1; p.b1 = b1 === undefined ? b0 : b1; return p; };

  const VS = ['attribute vec4 a0, a1, a2, a3, a4;', 'uniform vec3 sunDir, sunCol, skyCol, gndCol; uniform vec4 glowP[2]; uniform vec3 glowC[2];',
    'varying vec2 vQ, vC; varying vec4 vCol, vEx; varying vec3 vLit; varying vec2 vFd;', '#include <common>', '#include <fog_pars_vertex>',
    'void main(){',
    '  vec3 c = a0.xyz, f = cameraPosition - c; float fl = max(length(f), 0.001); f /= fl;',
    '  vec3 r = normalize(vec3(f.z, 0.0, -f.x) + vec3(1e-4, 0.0, 0.0)), u = cross(f, r);',
    '  if (a1.w > 1.5) u = vec3(0.0, 1.0, 0.0);',                // 불꽃·흙기둥: 늘 똑바로 선다
    '  else if (a1.w > 0.5) { vec3 n = normalize(a4.xyz); r = normalize(cross(vec3(0.0, 0.0, 1.0), n) + vec3(1e-4, 0.0, 0.0)); u = cross(n, r); }',      // 바닥에 눕는다
    '  float cs = cos(a1.x), sn = sin(a1.x); vec2 q = position.xy, p = vec2(q.x, (q.y + 0.5 * a4.w) * a1.y);',
    '  p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y) * a0.w;',
    '  vec3 w = c + r * p.x + u * p.y;',
    '  vec3 nn = normalize((r * p.x + u * p.y) / max(a0.w, 0.01) * 1.5 + f * 0.35 + (a1.w > 0.5 ? vec3(0.0) : a4.xyz) + vec3(0.0, 1e-3, 0.0));',
    '  float l = dot(nn, sunDir) * 0.5 + 0.5; vLit = mix(gndCol, skyCol, nn.y * 0.5 + 0.5) + sunCol * l * l;',
    '  for (int i = 0; i < 2; i++) { vec3 gd = glowP[i].xyz - w; float dd = dot(gd, gd); vLit += glowC[i] * (0.45 + 0.55 * max(dot(nn, normalize(gd)), 0.0)) / (1.0 + dd * glowP[i].w); }',
    '  vQ = q + 0.5; vC = vec2(mod(a1.z, 4.0), floor(a1.z * 0.25 + 0.01)); vCol = a2; vEx = vec4(a3.xyz, a1.z > 3.5 && a1.z < 7.5 ? 1.0 + fract(a0.x * 7.3 + a0.z * 3.1) * 6.0 : 0.0);',
    '  vFd = vec2(a1.w > 0.5 && a1.w < 1.5 ? 1.0 : smoothstep(min(0.3, a0.w * 0.3), min(1.5, a0.w * 1.2), fl), a3.w < -900.0 ? 9.0 : w.y - a3.w);',
    '  vec4 mvPosition = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mvPosition;', '  #include <fog_vertex>', '}'].join('\n');
  const FS = ['uniform sampler2D map; uniform float time;', 'varying vec2 vQ, vC; varying vec4 vCol, vEx; varying vec3 vLit; varying vec2 vFd;', '#include <common>', '#include <fog_pars_fragment>',
    'void main(){',
    '  vec2 q = vQ;',
    '  if (vEx.w > 0.5) q.x += (sin(q.y * 8.0 - time * 10.0 + vEx.w * 5.0) * 0.07 + sin(q.y * 17.0 - time * 17.0 + vEx.w) * 0.03) * q.y;',      // 불꽃 혀가 아래에서 위로 일렁인다
    '  vec4 t = texture2D(map, (vC + clamp(q, 0.02, 0.98)) * 0.25);',
    '  float a = smoothstep(vEx.x, vEx.x + mix(0.72, 0.42, vEx.z) - vEx.x * 0.3, t.g) * vCol.a * vFd.x * smoothstep(-0.06, 0.5, vFd.y);',
    '  if (a < 0.004) discard;',
    '  vec3 c = vCol.rgb * mix(vLit * (t.r * 1.34), vec3(0.16 + t.b * t.r * 2.1), vEx.z);',
    '  gl_FragColor = vec4(c, a);', '  #include <tonemapping_fragment>', '  #include <encodings_fragment>',
    '  vec3 pre = gl_FragColor.rgb;', '  #include <fog_fragment>',
    '  #ifdef USE_FOG', '  gl_FragColor.rgb = mix(gl_FragColor.rgb, pre * exp(-length(vFogV.xyz) * 0.0035), vEx.y);', '  #endif',
    '  gl_FragColor.rgb *= a; gl_FragColor.a = a * (1.0 - vEx.y);', '}'].join('\n');

  G.on('init', function () {
    for (let i = 0; i < N; i++) { list.push(blank()); order[i] = i; }
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
    g.index = q.index; g.setAttribute('position', q.attributes.position);
    for (let k = 0; k < 5; k++) { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a' + k, a); A.push(a); }
    g.instanceCount = 0;
    U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 1, 1) }, skyCol: { value: new THREE.Color(1, 1, 1) },
      gndCol: { value: new THREE.Color(0.3, 0.3, 0.3) }, glowP: { value: [new THREE.Vector4(), new THREE.Vector4()] }, glowC: { value: [new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)] }, map: { value: null } }]);
    U.map.value = atlas();
    mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }));
    mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; G.scene.add(mesh);

    /* 파편: 모난 덩어리 하나를 흙덩이·돌·쇳조각·나뭇조각으로 늘여 쓴다 */
    const bg = new THREE.IcosahedronGeometry(0.5, 0);
    deb = { m: new THREE.InstancedMesh(bg, new THREE.MeshLambertMaterial({ color: 0xffffff }), ND), L: [], i: 0, live: 0 };
    for (let i = 0; i < ND; i++) { deb.L.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, wx: 0, wy: 0, s: 0.1, l: 1, w: 1, t: 0, life: 3, gy: 0, rest: false, smoke: 0 }); deb.m.setColorAt(i, col.setRGB(1, 1, 1)); }
    deb.m.frustumCulled = false; deb.m.visible = false; deb.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.scene.add(deb.m);

    /* 그을음: 땅 모양을 따라 덮는 격자 열 장을 한 덩어리로 */
    const nv1 = (SG + 1) * (SG + 1), pos = new Float32Array(NS * nv1 * 3), uv = new Float32Array(NS * nv1 * 2), c4 = new Float32Array(NS * nv1 * 4), ix = [];
    for (let s = 0; s < NS; s++) for (let j = 0; j <= SG; j++) for (let i = 0; i <= SG; i++) {
      const v = s * nv1 + j * (SG + 1) + i; uv[v * 2] = i / SG; uv[v * 2 + 1] = j / SG;
      if (i < SG && j < SG) ix.push(v, v + SG + 1, v + 1, v + 1, v + SG + 1, v + SG + 2);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); sg.setAttribute('color', new THREE.BufferAttribute(c4, 4)); sg.setIndex(ix);
    const cv = document.createElement('canvas'), S = 128; cv.width = cv.height = S;
    const cg = cv.getContext('2d'), im = cg.createImageData(S, S), rr = G.mulberry(77), ang = [];
    for (let i = 0; i < 64; i++) ang.push(rr());
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = ((i + 0.5) / S) * 2 - 1, y = ((j + 0.5) / S) * 2 - 1, r = Math.hypot(x, y), a = (Math.atan2(y, x) / 6.2832 + 0.5) * 64, a0 = Math.floor(a), f = a - a0, k = ang[a0 % 64] * (1 - f) + ang[(a0 + 1) % 64] * f;
      const e = 0.5 + k * 0.45, al = Math.max(0, 1 - Math.pow(r / e, 2.2)), n = 0.75 + 0.25 * G.noise2((x + 3) * 9, (y + 3) * 9), o = (j * S + i) * 4;
      im.data[o] = 26 + r * 26; im.data[o + 1] = 22 + r * 22; im.data[o + 2] = 19 + r * 18; im.data[o + 3] = 235 * Math.min(1, al * 1.25) * n;
    }
    cg.putImageData(im, 0, 0);
    const st = new THREE.CanvasTexture(cv); st.encoding = THREE.sRGBEncoding;
    scorch = { m: new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: st, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), L: [], i: 0, nv: nv1, live: 0 };
    for (let i = 0; i < NS; i++) scorch.L.push({ on: false, t: 0, life: 60, a: 1, x: 0, y: 0, z: 0, e: new Float32Array(nv1) });
    scorch.m.frustumCulled = false; scorch.m.visible = false; scorch.m.renderOrder = 1; G.scene.add(scorch.m);
  });

  /* 날씨가 바뀌면 연기에 닿는 햇빛·하늘빛도 바뀐다 */
  function sky() {
    skyWas = G.skyIdx;
    const S = (G.SKIES && G.SKIES[G.skyIdx]) || { sunC: 0xfff0d6, sunI: 2.3, hemi: 0.55, zn: 0x8fb0c8 };
    U.sunCol.value.setHex(S.sunC).multiplyScalar(S.sunI * 0.5); U.skyCol.value.setHex(0xcfe1ee).multiplyScalar(S.hemi * 0.8 + 0.14); U.gndCol.value.setHex(0x6f6553).multiplyScalar(S.hemi * 0.8 + 0.12);
  }
  /* 지금 날씨에서 연기가 화면에 찍히는 빛깔(안개 색처럼 톤 매핑을 거친 값에 가깝게) */
  V.smokeCol = (c) => { const a = U.sunCol.value, b = U.skyCol.value, f = (s, h) => { const v = (s * 0.3 + h) * 0.5; return Math.pow(v / (v + 0.42), 0.62); }; return c.setRGB(f(a.r, b.r), f(a.g, b.g), f(a.b, b.b)); };
  /* 연기를 물들이는 불빛 둘: 0 폭발, 1 불길. w는 어두워지는 빠르기 */
  V.glow = function (i, x, y, z, r, g, b, w) { if (!U) return; U.glowP.value[i].set(x, y, z, w || 0.12); U.glowC.value[i].setRGB(r, g, b); };

  /* ── 파편 ── kind: dirt·stone·wood·metal·glass */
  const DK = { dirt: [0.16, 1, 1, 0.5], stone: [0.13, 1, 1, 1], wood: [0.1, 3.4, 0.5, 1], metal: [0.09, 2, 0.35, 1], glass: [0.07, 1.6, 0.2, 1] };
  V.debris = function (x, y, z, n, kind, r, g, b, sp, gy) {
    const K = DK[kind] || DK.dirt;
    if (Q) n = Math.ceil(n * 0.5);
    for (let k = 0; k < n; k++) {
      const o = deb.L[deb.i], a = Math.random() * 6.283, h = 0.25 + Math.random() * 0.75, v = sp * (0.45 + Math.random() * 0.75), br = 0.65 + Math.random() * 0.6;
      o.on = true; o.t = 0; o.life = 2.6 + Math.random() * 2; o.rest = false; o.x = x; o.y = y + 0.15; o.z = z; o.gy = gy;
      o.vx = Math.cos(a) * v * (1.1 - h * 0.7); o.vz = Math.sin(a) * v * (1.1 - h * 0.7); o.vy = v * h * 1.05; o.rx = Math.random() * 6; o.ry = Math.random() * 6; o.wx = (Math.random() - 0.5) * 26; o.wy = (Math.random() - 0.5) * 18;
      o.s = K[0] * (0.4 + Math.random() * Math.random() * 1.5); o.l = K[1]; o.w = K[2]; o.smoke = !Q && k < 5 ? 0.02 : 9;      // 몇 조각은 연기 꼬리를 끈다
      deb.m.setColorAt(deb.i, col.setRGB(r * br, g * br, b * br)); deb.i = (deb.i + 1) % ND;
    }
    deb.m.instanceColor.needsUpdate = true;
  };
  function moveDebris(dt) {
    let live = 0;
    for (let i = 0; i < ND; i++) {
      const o = deb.L[i];
      if (!o.on) { d.scale.setScalar(0); d.position.set(0, -50, 0); d.updateMatrix(); deb.m.setMatrixAt(i, d.matrix); continue; }
      live++; o.t += dt;
      if (o.t > o.life) { o.on = false; continue; }
      if (!o.rest) {
        o.vy -= 15 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rx += o.wx * dt; o.ry += o.wy * dt;
        if (o.vy < 0) {
          const h = Math.max(G.heightAt(o.x, o.z), o.gy > -900 && Math.abs(o.y - o.gy) < 1.2 ? o.gy : -999) + o.s * 0.3;
          if (o.y < h) {
            if (h < o.s) { o.on = false; continue; }              // 물에 빠졌다
            o.y = h; if (o.vy > -2) { o.rest = true; } else { o.vy *= -0.3; o.vx *= 0.5; o.vz *= 0.5; o.wx *= 0.4; o.wy *= 0.4; }
          }
        }
        if (o.smoke < 1 && o.t < 0.7 && (o.smoke -= dt) <= 0) {
          o.smoke = 0.045;
          const p = V.col(V.at(V.get(), o.x, o.y, o.z), 0.2, 0.17, 0.14); p.life = 0.6; p.s0 = 0.16; p.s1 = 0.55; p.a = 0.5; p.rot = o.rx; p.cell = i & 3; p.e1 = 0.6;
        }
      }
      const k = Math.min(1, (o.life - o.t) * 2) * o.s;
      d.position.set(o.x, o.y, o.z); d.rotation.set(o.rx, o.ry, 0); d.scale.set(k * o.w, k * (o.w < 1 ? o.w * 1.4 : 0.8), k * o.l); d.updateMatrix(); deb.m.setMatrixAt(i, d.matrix);
    }
    if (live || deb.live) deb.m.instanceMatrix.needsUpdate = true;
    deb.live = live; deb.m.visible = live > 0;
  }

  /* ── 그을음 ── 반지름 r m, 진하기 a. 바닥이 끊긴 곳(지붕 끝, 벽 너머)에는 묻히지 않는다 */
  V.scorch = function (x, y, z, r, a, life) {
    const s = scorch.L[scorch.i], P = scorch.m.geometry.attributes.position, rot = Math.random() * 6.283, cs = Math.cos(rot) * r, sn = Math.sin(rot) * r, base = scorch.i * scorch.nv;
    scorch.i = (scorch.i + 1) % NS;
    s.on = true; s.t = 0; s.life = life || 70; s.a = a; s.x = x; s.y = y; s.z = z;
    for (let j = 0; j <= SG; j++) for (let i = 0; i <= SG; i++) {
      const u = (i / SG) * 2 - 1, v = (j / SG) * 2 - 1, wx = x + u * cs - v * sn, wz = z + u * sn + v * cs, k = j * (SG + 1) + i, t = G.rayWorld(wx, y + 0.7, wz, 0, -1, 0, 1.6);
      s.e[k] = t < 1.6 ? 1 : 0;
      P.setXYZ(base + k, wx, (t < 1.6 ? y + 0.7 - t : y) + 0.025, wz);
    }
    P.needsUpdate = true; tintScorch(s, base);
  };
  function tintScorch(s, base) {
    const C = scorch.m.geometry.attributes.color, k = s.on ? s.a * Math.min(1, (s.life - s.t) / (s.life * 0.35)) : 0;
    for (let i = 0; i < scorch.nv; i++) C.setXYZW(base + i, 1, 1, 1, s.e[i] * k);
    C.needsUpdate = true;
  }
  let scT = 0;
  function moveScorch(dt) {
    let live = 0;
    const upd = (scT -= dt) <= 0;
    if (upd) scT = 0.25;
    for (let i = 0; i < NS; i++) {
      const s = scorch.L[i];
      if (!s.on) continue;
      live++; s.t += dt;
      if (s.t >= s.life) { s.on = false; tintScorch(s, i * scorch.nv); } else if (upd && s.t > s.life * 0.65) tintScorch(s, i * scorch.nv);
    }
    scorch.m.visible = live > 0;
  }

  /* ── 매 프레임 ── 움직이고, 먼 것부터 차례로 세워 넘긴다 */
  V.update = function (dt) {
    if (!mesh) return;
    if (skyWas !== G.skyIdx) sky();
    if (deb.live || deb.L[(deb.i + ND - 1) % ND].on) moveDebris(dt);
    moveScorch(dt);
    const wx = V.wx * V.wind, wz = V.wz * V.wind;
    let n = 0;
    G.camera.getWorldPosition(cam);
    for (let i = 0; i < N; i++) {
      const p = list[i];
      if (!p.on) { dist[i] = -1; continue; }
      if (!p.hold) {
        p.t += dt;
        if (p.t >= p.life) { p.on = false; dist[i] = -1; continue; }
        if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; }
        p.vy += p.g * dt;
        p.x += (p.vx + wx * p.wind) * dt; p.y += p.vy * dt; p.z += (p.vz + wz * p.wind) * dt; p.rot += p.vr * dt;
      }
      const dx = p.x - cam.x, dy = p.y - cam.y, dz = p.z - cam.z;
      dist[i] = p.mode === 1 ? 1e8 : dx * dx + dy * dy + dz * dz + 0.01; n++;      // 바닥에 누운 것은 맨 먼저(가장 아래)
    }
    V.live = n; mesh.visible = n > 0;
    if (!n) return;
    for (let i = 1; i < N; i++) {                               // 삽입 정렬: 앞 프레임의 순서를 이어 쓰므로 거의 한 번 훑고 끝난다
      const o = order[i], k = dist[o]; let j = i - 1;
      while (j >= 0 && dist[order[j]] < k) { order[j + 1] = order[j]; j--; }
      order[j + 1] = o;
    }
    const a0 = A[0].array, a1 = A[1].array, a2 = A[2].array, a3 = A[3].array, a4 = A[4].array;
    for (let i = 0; i < n; i++) {
      const p = list[order[i]], o = i * 4, k = p.hold ? 0 : p.t / p.life, gk = 1 - (1 - k) * (1 - k), ck = Math.min(1, k / p.ck);
      a0[o] = p.x; a0[o + 1] = p.y; a0[o + 2] = p.z; a0[o + 3] = p.s0 + (p.s1 - p.s0) * gk;
      a1[o] = p.rot; a1[o + 1] = p.str; a1[o + 2] = p.cell; a1[o + 3] = p.mode;
      a2[o] = p.r0 + (p.r1 - p.r0) * ck; a2[o + 1] = p.g0 + (p.g1 - p.g0) * ck; a2[o + 2] = p.b0 + (p.b1 - p.b0) * ck;
      a2[o + 3] = p.hold ? p.a : p.a * (p.fin && p.t < p.fin ? p.t / p.fin : 1) * (k > 1 - p.fout ? (1 - k) / p.fout : 1);
      a3[o] = p.e0 + (p.e1 - p.e0) * k; a3[o + 1] = p.add0 + (p.add1 - p.add0) * ck; a3[o + 2] = p.em0 + (p.em1 - p.em0) * ck; a3[o + 3] = p.gy;
      a4[o] = p.nx; a4[o + 1] = p.ny; a4[o + 2] = p.nz; a4[o + 3] = p.bot;
    }
    for (let k = 0; k < 5; k++) { A[k].updateRange.offset = 0; A[k].updateRange.count = n * 4; A[k].needsUpdate = true; }
    mesh.geometry.instanceCount = n; U.time.value = (U.time.value + dt) % 628.3; U.sunDir.value.copy(G.sunDir);
  };
  V.clear = function () {
    if (!mesh) return;
    for (const p of list) { p.on = false; p.hold = false; }
    for (const o of deb.L) o.on = false;
    scorch.L.forEach((s, i) => { s.on = false; tintScorch(s, i * scorch.nv); });
    mesh.visible = deb.m.visible = scorch.m.visible = false; deb.live = 1; V.live = 0; V.glow(0, 0, 0, 0, 0, 0, 0); V.glow(1, 0, 0, 0, 0, 0, 0);
  };

  /* 폭발·불이 난 바닥: { hit, y, s 재질, r g b 흙빛(선형) }. 재질은 G.surfaceAt(fx)이 있으면 따르고, 없으면 땅 높이와 길로 짐작한다. 객체는 재사용한다 */
  const F = { hit: false, y: 0, box: false, s: 'grass', r: 0.2, g: 0.15, b: 0.1, nx: 0, ny: 1, nz: 0 };
  const SC = { wood: [0.3, 0.2, 0.11], metal: [0.2, 0.21, 0.23], stone: [0.33, 0.32, 0.3], cloth: [0.25, 0.23, 0.2], glass: [0.4, 0.45, 0.48], water: [0.6, 0.68, 0.72], sand: [0.42, 0.34, 0.22] };
  V.floor = function (x, y, z, reach) {
    const t = G.rayWorld(x, y + 0.4, z, 0, -1, 0, reach || 2.4);
    F.hit = t < (reach || 2.4); F.y = F.hit ? y + 0.4 - t : y; F.box = !!G.hitBox; F.nx = 0; F.ny = 1; F.nz = 0;
    if (F.hit) { G.hitNormal(x, F.y, z, nv); if (nv.y > 0.3) { F.nx = nv.x; F.ny = nv.y; F.nz = nv.z; } }
    const h = G.heightAt(x, z);
    let s = null;
    if (F.hit && !F.box && h < -0.02 && F.y < 0.1) s = 'water';
    else if (G.surfaceAt) try { s = G.surfaceAt(x, F.y, z); } catch (e) { s = null; }
    if (!s) s = F.box || G.floorAt(x, z) > h + 0.08 ? 'stone' : h < 1.2 ? 'sand' : G.pathK && G.pathK(x, z) > 0.4 ? 'dirt' : 'grass';
    F.s = s;
    const c = SC[s];
    if (c) { F.r = c[0]; F.g = c[1]; F.b = c[2]; }
    else { const q = G.groundRGB(x, z, h, 0); F.r = 0.13 + q[0] * q[0] * 0.18; F.g = 0.095 + q[1] * q[1] * 0.11; F.b = 0.06 + q[2] * q[2] * 0.1; }      // 풀 밑의 흙빛
    return F;
  };
})();
