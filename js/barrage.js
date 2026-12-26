/* 잿빛 고리 · barrage — 화산탄 낙하: 분화구가 이따금 섬 한곳에 불붙은 바위를 퍼붓는다. 경보 9초 뒤 24~32초 동안 떨어지고, 지붕 아래는 안전하다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, N = G.net;
  const WARN = 9, LEAD = 2.2, FALL = 1.6, RAD = 7, DMG = 95, COOL = 12, HIGH = 92;      // LEAD: 땅 표시가 미리 뜨는 시간, HIGH: 바위가 보이기 시작하는 높이
  const Q = !!G.isQuest, NB = 7, NS = 16, SEG = 28, SSEG = 14, PSEG = 96, SR = 2.7, NAME = '화산탄';
  /* on: 경보부터 끝까지, warn: 아직 경보 중, t: 시작한 뒤 흐른 시간, left: 이번 단계(경보 또는 낙하)가 끝날 때까지 남은 초 */
  const B = (G.barrage = { on: false, warn: false, x: 0, z: 0, r: 0, t: 0, left: 0 });
  const DIR = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  const slots = [], ray = { y: 0, water: false, box: null };
  let list = [], li = 0, total = 0, seed = 0, nb = 0, told = false, nextT = 20, rumT = 0, clk = 0, idleAt = 0, si = 0, px = 0, py = 0, ready = false;
  let rocks, glow, ground, U, gPos, gUv, gK;
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), cq = new THREE.Quaternion(), cam = new THREE.Vector3(), v = new THREE.Vector3(), sc = new THREE.Vector3(), ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3(), eu = new THREE.Euler(), col = new THREE.Color();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  G.inBarrage = (x, z, pad) => B.on && Math.hypot(x - B.x, z - B.z) < B.r + (pad || 0);

  /* ── 그림: 바위(1), 빛(1), 땅 표시(1). 그리기 호출은 세 번뿐이고 쉴 때는 모두 숨긴다 ── */
  /* 땅 표시 한 장에 모두 담는다. aK = (종류, 시작 시각, 수명). 종류 0 줄어드는 과녁, 1 과녁 둘레의 낮은 울타리(풀에 가려도 보인다), 2 식어 가는 용암 자국, 3 구역 둘레의 아래쪽 화살 무늬 */
  const VS = [
    'attribute vec3 aK; uniform float uT; varying vec2 vUv; varying vec3 vK; varying float vD;',
    '#include <fog_pars_vertex>',
    'void main(){',
    '  float age = uT - aK.y; vUv = uv; vK = vec3(aK.x, age, aK.z);',
    '  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vD = length(mvPosition.xyz);',
    '  gl_Position = projectionMatrix * mvPosition;',
    '  if (age < 0.0 || age > aK.z) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);',
    '  #include <fog_vertex>',
    '}'].join('\n');
  const FS = [
    'uniform float uT; varying vec2 vUv; varying vec3 vK; varying float vD;',
    '#include <common>',
    '#include <fog_pars_fragment>',
    'float h2(vec2 p){ vec2 q = fract(p * vec2(0.4827, 0.92736)); return fract((q.x + 0.48) * (q.y + 1.21) * (q.x * 3.3 + q.y + 1.0) * 54.43); }',
    'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'void main(){',
    '  float k = clamp(vK.y / vK.z, 0.0, 1.0), a = 0.0; vec3 c = vec3(1.5, 0.95, 0.2);',
    '  if (vK.x < 0.5) {',                                     // 과녁: 바깥 점선은 다치는 넓이, 안쪽 고리는 떨어질 때까지 남은 시간
    '    float d = length(vUv), an = atan(vUv.y, vUv.x), R = mix(0.98, 0.14, k), e = abs(d - R);',
    '    float ring = 1.0 - smoothstep(0.035, 0.05, e), dark = 1.0 - smoothstep(0.08, 0.11, e);',
    '    float rim = step(0.92, d) * step(d, 0.99) * step(0.5, fract(an * 3.183099));',
    '    float x = min(abs(vUv.x + vUv.y), abs(vUv.x - vUv.y)), cr = step(x, 0.05) * step(d, 0.3), cd = step(x, 0.1) * step(d, 0.35);',
    '    float hi = max(ring, max(rim, cr));',
    '    c = mix(vec3(0.02, 0.018, 0.015), c, hi);',
    '    a = max(max(hi * 0.95, max(dark, cd) * 0.65), step(d, R) * 0.2) * smoothstep(0.0, 0.08, k);',
    '  } else if (vK.x < 1.5) {',
    '    a = step(0.5, fract(vUv.x * 20.0)) * step(vUv.y, 1.0 - k) * (0.85 - vUv.y * 0.45);',
    '  } else if (vK.x < 2.5) {',
    '    float d = length(vUv), s = fract((uT - vK.y) * 0.137) * 40.0, n = vn(vUv * 2.6 + s), n2 = vn(vUv * 5.5 + s + 7.0);',
    '    float heat = (1.0 - k) * (1.0 - k), crack = 1.0 - smoothstep(0.02, 0.05 + heat * 0.22, abs(n * 0.6 + n2 * 0.4 - 0.5));',
    '    c = vec3(0.012, 0.010, 0.009) + vec3(3.0, 0.62, 0.05) * heat * max(crack, heat * 0.8 - 0.25) * (1.25 - d);',
    '    a = (1.0 - smoothstep(0.62, 0.9, d + (n - 0.5) * 0.45)) * 0.94 * (1.0 - smoothstep(0.7, 1.0, k));',
    '  } else {',
    '    float f = fract(vUv.y * 2.0 - abs(fract(vUv.x) - 0.5) * 1.3 + uT * 0.8);',
    '    a = max(step(f, 0.36) * 0.5 * (1.0 - vUv.y), step(vUv.y, 0.05) * 0.8) * smoothstep(0.0, 0.5, vK.y) * smoothstep(0.0, 0.5, vK.z - vK.y);',
    '    c = vec3(1.25, 1.0, 0.5); a *= smoothstep(5.0, 28.0, vD);',      // 바로 앞에서는 옅어진다(시야를 덮지 않게)
    '  }',
    '  if (a < 0.01) discard;',
    '  gl_FragColor = vec4(c, a);',
    '  #include <tonemapping_fragment>',
    '  #include <encodings_fragment>',
    '  #include <fog_fragment>',
    '}'].join('\n');
  /* 꼭짓점 자리: 과녁 NB개(원판 1+3×SEG, 울타리 (SEG+1)×2), 자국 NS개(1+2×SSEG), 둘레 (PSEG+1)×2 */
  const MD = 1 + 3 * SEG, MV = MD + (SEG + 1) * 2, SV = 1 + 2 * SSEG, S0 = NB * MV, P0 = S0 + NS * SV, NV = P0 + (PSEG + 1) * 2;

  G.initBarrage = function () {
    if (ready) return;
    ready = true;
    /* 바위: 울퉁불퉁한 검은 용암 덩이. 갈라진 금 속이 달아오르고, 떨어지는 앞쪽(아래)일수록 벌겋다 */
    const rg = new THREE.IcosahedronGeometry(1, Q ? 2 : 3), p = rg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.72 + 0.42 * G.noise2(x * 1.7 + 9, y * 1.7 + z * 2.3 + 5) + 0.16 * G.noise2(x * 4.3 + z * 3.1 + 31, y * 4.7 + 17);
      p.setXYZ(i, x * k * 1.06, y * k * 0.88, z * k);
    }
    rg.deleteAttribute('uv'); rg.deleteAttribute('normal');
    const EU = G.env ? G.env.uni({}) : {};
    rocks = new THREE.InstancedMesh(rg, new THREE.ShaderMaterial({ fog: false, uniforms: EU,
      vertexShader: 'varying vec3 vO, vP;\nvoid main() { vO = position; vec4 w = instanceMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * w; }',
      fragmentShader: ['uniform sampler2D eNse; uniform vec3 eL, eSun; varying vec3 vO, vP;',
        'void main() { vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); vec2 q = abs(vO.y) > 0.62 ? vO.xz : vec2(atan(vO.z, vO.x) * 0.955, vO.y);',
        '  vec4 a = texture2D(eNse, q * 0.23 + 0.13), b = texture2D(eNse, q * 0.61 + a.rb * 0.12); float hot = 0.45 + 0.55 * smoothstep(0.35, -0.7, n.y), cr = 1.0 - smoothstep(0.0, 0.05 + 0.17 * hot, min(a.a, b.a * 1.7));',
        '  vec3 c = vec3(0.05, 0.042, 0.038) * (0.5 + 1.1 * b.g) * eL * (0.5 + 0.8 * max(dot(n, eSun), 0.0)) + vec3(4.2, 1.0, 0.1) * cr * cr * (0.4 + 0.9 * hot) + vec3(1.0, 0.14, 0.01) * hot * hot * (0.12 + 0.5 * a.r);',
        '  gl_FragColor = vec4(c, 1.0);', '  #include <tonemapping_fragment>', '  #include <encodings_fragment>', '}'].join('\n') }), NB);
    /* 불빛: 짝수 번째는 바위를 감싼 빛, 홀수 번째는 뒤로 길게 흐르는 불꼬리. 뒤를 조금 가리며 더하므로 밝은 하늘 앞에서도 분홍으로 날아가지 않고 주황으로 보인다 */
    glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: EU,
      vertexShader: 'varying vec2 vU; varying vec3 vC; varying float vT, vS;\nvoid main() { vU = uv; vC = instanceColor; vT = float(gl_InstanceID % 2); vS = float(gl_InstanceID) * 0.37; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: ['uniform sampler2D eNse; uniform vec4 eW; varying vec2 vU; varying vec3 vC; varying float vT, vS;',
        'void main() { float m, o; vec3 c; vec2 d = vU * 2.0 - 1.0;',
        /* 꼬리: u는 바위(0) → 끝(1). 머리 쪽은 밝은 노랑, 끝으로 갈수록 붉고 갈래갈래 찢어진다 */
        '  if (vT > 0.5) { float u = clamp((vU.x - 0.05) / 0.95, 0.0, 1.0), n = texture2D(eNse, vec2(u * 0.55 - eW.y * 1.9 + vS, d.y * 0.11 + vS)).r * 0.6 + texture2D(eNse, vec2(u * 1.3 - eW.y * 3.1, d.y * 0.3 + vS * 2.0)).g * 0.4;',
        '    float w = mix(0.62, 0.3, u) + (n - 0.5) * 0.5, y = abs(d.y + (n - 0.5) * 0.5 * u); m = smoothstep(w, w * 0.25, y) * smoothstep(1.0, 0.25, u + (0.55 - n) * 0.9) * smoothstep(0.0, 0.04, vU.x);',
        '    float h = m * (1.15 - u) * (0.55 + n); c = mix(vec3(0.9, 0.09, 0.005), vec3(1.0, 0.4, 0.04), smoothstep(0.1, 0.45, h)); c = mix(c, vec3(1.0, 0.8, 0.35), smoothstep(0.5, 1.0, h)); c *= 1.5 * dot(vC, vec3(0.7)); o = 0.92; }',
        '  else { float r = length(d); m = exp(-r * r * 4.5) * smoothstep(1.0, 0.7, r); c = vC; o = 0.55; }',
        '  float k = clamp(max(vC.r, max(vC.g, vC.b)) * 1.2, 0.0, 1.0); m *= k; if (m < 0.004) discard; gl_FragColor = vec4(c, 1.0);',
        '  #include <tonemapping_fragment>', '  #include <encodings_fragment>', '  gl_FragColor = vec4(gl_FragColor.rgb * m, m * o); }'].join('\n') }), NB * 2);
    glow.renderOrder = 6;
    for (let i = 0; i < NB; i++) rocks.setMatrixAt(i, ZERO);
    for (let i = 0; i < NB * 2; i++) { glow.setMatrixAt(i, ZERO); glow.setColorAt(i, col.setRGB(0, 0, 0)); }

    gPos = new Float32Array(NV * 3); gUv = new Float32Array(NV * 2); gK = new Float32Array(NV * 3);
    const ix = [];
    const disc = (o, seg, rings) => {                           // 가운데 점과 동심원들
      for (let r = 0; r < rings; r++) for (let j = 0; j < seg; j++) {
        const a = (j / seg) * 6.283185, k = (r + 1) / rings, c = o + 1 + r * seg + j, n = o + 1 + r * seg + (j + 1) % seg;
        gUv[c * 2] = Math.cos(a) * k; gUv[c * 2 + 1] = Math.sin(a) * k;
        if (!r) ix.push(o, n, c); else ix.push(c - seg, n - seg, c, n - seg, n, c);
      }
    };
    const strip = (o, seg) => { for (let j = 0; j < seg; j++) { const c = o + j * 2; ix.push(c, c + 2, c + 1, c + 1, c + 2, c + 3); } };
    for (let i = 0; i < NB; i++) {
      disc(i * MV, SEG, 3); strip(i * MV + MD, SEG);
      for (let j = 0; j <= SEG; j++) for (let t = 0; t < 2; t++) { const c = i * MV + MD + j * 2 + t; gUv[c * 2] = j / SEG; gUv[c * 2 + 1] = t; }
      slots.push({ on: false, x: 0, y: 0, z: 0, ox: 0, oz: 0, at: 0, hit: false, ft: 0, water: false, box: false, whiz: false, puff: 0, dust: 0, spin: i, px: 0, py: 0, pz: 0 });
    }
    for (let i = 0; i < NS; i++) disc(S0 + i * SV, SSEG, 2);
    strip(P0, PSEG);
    const g = new THREE.BufferGeometry(), at = (n, a, s) => { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); };
    at('position', gPos, 3); at('uv', gUv, 2); at('aK', gK, 3); g.setIndex(ix);
    U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 } }]);
    ground = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    ground.renderOrder = 3;
    for (const m of [rocks, glow, ground]) { m.frustumCulled = false; m.visible = false; m.castShadow = m.receiveShadow = false; G.scene.add(m); }
    wipe();
  };
  const dirty = () => { const a = ground.geometry.attributes; a.position.needsUpdate = a.aK.needsUpdate = true; };
  const kind = (o, n, k, life) => { for (let i = o; i < o + n; i++) { gK[i * 3] = k; gK[i * 3 + 1] = clk; gK[i * 3 + 2] = life; } };
  const put = (i, x, y, z) => { gPos[i * 3] = x; gPos[i * 3 + 1] = y; gPos[i * 3 + 2] = z; };
  /* 과녁: 땅에서는 비탈을 따라 눕고, 지붕에 떨어질 것이면 지붕 높이에 반듯하게 뜬다 */
  function drawMark(i, s) {
    const o = i * MV, yy = (x, z) => (s.box ? s.y : Math.max(0, G.floorAt(x, z))) + 0.12;
    put(o, s.x, yy(s.x, s.z), s.z);
    for (let j = o + 1; j < o + MD; j++) { const x = s.x + gUv[j * 2] * RAD, z = s.z + gUv[j * 2 + 1] * RAD; put(j, x, yy(x, z), z); }
    for (let j = 0; j <= SEG; j++) {
      const r = o + 1 + 2 * SEG + (j % SEG), c = o + MD + j * 2, x = gPos[r * 3], y = gPos[r * 3 + 1], z = gPos[r * 3 + 2];
      put(c, x, y, z); put(c + 1, x, y + 1.3, z);
    }
    kind(o, MD, 0, LEAD); kind(o + MD, MV - MD, 1, LEAD); dirty();
  }
  function drawScorch(s) {
    const o = S0 + si * SV, b = ray.box, R = SR * (0.85 + (si * 7 % 5) * 0.08);
    si = (si + 1) % NS;
    for (let j = o; j < o + SV; j++) {
      let x = s.x + gUv[j * 2] * R, z = s.z + gUv[j * 2 + 1] * R;
      if (b) { x = G.clamp(x, b.x0, b.x1); z = G.clamp(z, b.z0, b.z1); }                  // 지붕 끝을 넘어 허공에 뜨지 않게
      put(j, x, (b ? s.y : G.floorAt(x, z)) + 0.07, z);
    }
    kind(o, SV, 2, COOL); dirty(); idleAt = Math.max(idleAt, clk + COOL);
  }
  function drawEdge(life) {
    const units = Math.max(12, Math.round((6.2832 * B.r) / 3));
    for (let j = 0; j <= PSEG; j++) {
      const a = (j / PSEG) * 6.283185, x = B.x + Math.cos(a) * B.r, z = B.z + Math.sin(a) * B.r, y = Math.max(0, G.floorAt(x, z)), c = P0 + j * 2;
      put(c, x, y, z); put(c + 1, x, y + 3, z);
      gUv[c * 2] = gUv[c * 2 + 2] = (j / PSEG) * units; gUv[c * 2 + 1] = 0; gUv[c * 2 + 3] = 1;
    }
    kind(P0, (PSEG + 1) * 2, 3, life); ground.geometry.attributes.uv.needsUpdate = true; dirty(); idleAt = Math.max(idleAt, clk + life + 0.6);
  }
  function wipe() {                                             // 남은 그림을 모두 지운다
    for (const s of slots) s.on = false;
    for (let i = 0; i < NV; i++) { gK[i * 3 + 1] = -1e4; gK[i * 3 + 2] = 1; }
    dirty(); clk = 0; idleAt = 0; for (const c of craters) c.t = -1; for (const u of ups) u.t = -1; if (G.env) G.env.erupt = 0; rocks.visible = glow.visible = ground.visible = false;
  }

  /* ── 연기 ── 떨어지는 바위 뒤로 남는 연기 띠, 닿는 순간 사방으로 쓸려 나가는 흙먼지, 10초쯤 피어오르는 구덩이 연기, 분화구에서 솟는 불덩이. 모두 env2.js의 연기 한 벌(그리기 한 번)로 그린다 */
  const NC = Q ? 6 : 14, craters = [], R = Math.random;
  const plume = function () { if (G.env && G.env.plume) G.env.plume.apply(null, arguments); };
  for (let i = 0; i < NC; i++) craters.push({ t: -1, x: 0, y: 0, z: 0, w: 0 });
  let ci = 0, riseT = 0, ri = 0, cinT = 0;
  const RISE = 2.6, ups = [];
  for (let i = 0; i < 6; i++) ups.push({ t: -1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, d: 0 });
  function burst(s, d) {
    if (s.water) { for (let i = 0, n = Q ? 2 : 4; i < n; i++) plume(s.x + (R() - 0.5) * 2, 0.5, s.z + (R() - 0.5) * 2, (R() - 0.5) * 2, 6 + R() * 5, (R() - 0.5) * 2, 3.2, 1.2, 6, 0.6, 0.72, 0.76, 0.8, 0); return; }
    const n = d > 260 ? 0 : Q ? 5 : 9, a0 = R() * 6.283;
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283, v1 = 7 + R() * 5; plume(s.x + Math.cos(a) * 1.4, s.y + 0.7, s.z + Math.sin(a) * 1.4, Math.cos(a) * v1, 0.8 + R(), Math.sin(a) * v1, 2.1 + R() * 0.7, 0.9, 3.6, 0.55, 0.23, 0.185, 0.14, 0); }
    for (let i = 0, m = Q || d > 260 ? 1 : 3; i < m; i++) plume(s.x + (R() - 0.5) * 1.6, s.y + 1.2 + i * 1.3, s.z + (R() - 0.5) * 1.6, (R() - 0.5) * 2, 6.5 + i * 3, (R() - 0.5) * 2, 4.2 + R(), 1.6, 6.5 + i, 0.75, 0.09, 0.08, 0.075, 0.9);
    const c = craters[ci]; ci = (ci + 1) % NC; c.t = 0; c.w = 0.5; c.x = s.x; c.y = s.y; c.z = s.z;
  }
  function smoke(dt, s0) {
    for (const c of craters) {
      if (c.t < 0) continue;
      if ((c.t += dt) > COOL) { c.t = -1; continue; }
      if ((c.w -= dt) > 0) continue;
      const k = c.t / COOL, dx = c.x - P.hx, dz = c.z - P.hz, far = dx * dx + dz * dz > (Q ? 14400 : 57600);
      c.w = (Q ? 0.7 : 0.34) * (1 + 1.6 * k) * (0.7 + R() * 0.6);
      if (!far) plume(c.x + (R() - 0.5) * 1.4, c.y + 0.3, c.z + (R() - 0.5) * 1.4, (R() - 0.5) * 0.5, 2.6 - k, (R() - 0.5) * 0.5, 3.6, 0.7, 3.6 - k, 0.5 * (1 - k * 0.75), 0.13 + 0.2 * k, 0.125 + 0.2 * k, 0.12 + 0.2 * k, 0.7 * (1 - k) * (1 - k));
    }
    /* 경보 동안: 분화구가 불덩이를 뱉어 올린다(어디서 날아오는지 보인다). 구역 안에는 작은 불똥이 먼저 떨어진다 */
    const up = B.on && B.t < WARN - 1.6 && s0 !== 'title' && s0 !== 'room';
    if (G.env) G.env.erupt += ((B.on ? 1 : 0) - (G.env.erupt || 0)) * Math.min(1, dt * 0.8);
    if (up && (riseT -= dt) <= 0) {
      riseT = 0.42 + R() * 0.3;
      const V = G.poiById.crater, u = ups[ri], dx = B.x - V.x, dz = B.z - V.z, l = Math.hypot(dx, dz) || 1, sp = 12 + R() * 14, a = (R() - 0.5) * 1.1, c = Math.cos(a), n = Math.sin(a), y = Math.max(2, G.heightAt(V.x, V.z));
      ri = (ri + 1) % ups.length;
      Object.assign(u, { t: 0, x: V.x, y: y, z: V.z, vx: ((dx * c - dz * n) / l) * sp, vy: 62 + R() * 22, vz: ((dx * n + dz * c) / l) * sp, d: 0 });
      plume(V.x, y + 3, V.z, u.vx * 0.3, 15, u.vz * 0.3, 5, 6, 24, 0.8, 0.1, 0.085, 0.08, 0.8);
    }
    if (up && B.t > 2.5 && (cinT -= dt) <= 0 && s0 === 'play') { cinT = 0.16; const a = R() * 6.283, q = 4 + R() * 22, x = P.hx + Math.cos(a) * q, z = P.hz + Math.sin(a) * q; if (G.inBarrage(x, z)) G.puff(x, P.hy + 7 + R() * 5, z, 1, 0.42, 0.08, 1, 1.5); }
  }
  function drawRise(dt) {
    let any = false;
    for (const u of ups) if (u.t >= 0) any = true;
    if (!any) return false;
    G.camera.getWorldPosition(cam); G.camera.getWorldQuaternion(cq);
    for (let i = 0; i < NB; i++) {
      rocks.setMatrixAt(i, ZERO); glow.setMatrixAt(i * 2, ZERO); glow.setMatrixAt(i * 2 + 1, ZERO);
      const u = ups[i];
      if (!u || u.t < 0) continue;
      if ((u.t += dt) > RISE) { u.t = -1; continue; }
      u.vy -= 9.8 * dt; u.x += u.vx * dt; u.y += u.vy * dt; u.z += u.vz * dt;
      const b = Math.min(1, (RISE - u.t) * 1.2);
      v.set(u.x, u.y, u.z); eu.set(u.t * 5, u.t * 3 + i, 0); q4.setFromEuler(eu);
      const far = Math.min(4, 1 + cam.distanceTo(v) / 160);
      rocks.setMatrixAt(i, m4.compose(v, q4, sc.setScalar(0.95 * far)));
      glow.setMatrixAt(i * 2, m4.compose(v, cq, sc.setScalar(4.6 * far))); glow.setColorAt(i * 2, col.setRGB(1.3 * b, 0.36 * b, 0.05 * b));
      ax.set(-u.vx, -u.vy, -u.vz).normalize(); az.copy(cam).sub(v); ay.crossVectors(az, ax); if (ay.lengthSq() < 1e-4) ay.set(1, 0, 0); ay.normalize(); az.crossVectors(ax, ay);
      v.addScaledVector(ax, 12); m4.makeBasis(ax, ay, az).scale(sc.set(30, 2 * far, 1)).setPosition(v); glow.setMatrixAt(i * 2 + 1, m4); glow.setColorAt(i * 2 + 1, col.setRGB(1.1 * b, 0.26 * b, 0.03 * b));
      if ((u.d -= dt) <= 0) { u.d = Q ? 0.2 : 0.085; plume(u.x, u.y, u.z, u.vx * 0.2, u.vy * 0.12, u.vz * 0.2, 4.4, 1.4 * far, 4.6 * far, 0.8, 0.12, 0.1, 0.09, 0.9); }
    }
    rocks.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = glow.instanceColor.needsUpdate = true; rocks.visible = glow.visible = true;
    return true;
  }

  /* ── 진행 ── */
  /* 씨앗 하나로 모두가 같은 화산탄을 만든다. e: 이미 지난 시간(늦게 들어온 사람) */
  function begin(x, z, r, n, s, e) {
    G.initBarrage();
    if (B.on) stop();
    const rnd = G.mulberry(s);
    let t = WARN + 0.4;
    list = []; li = 0; nb = n; seed = s; told = false; rumT = 0;
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283185, d = Math.sqrt(rnd()) * r, k = (rnd() - 0.5) * 0.6;
      list.push({ t: t, x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, k: k });
      t += 0.45 + rnd() * 0.45;
    }
    total = list[n - 1].t + 0.6;
    Object.assign(B, { on: true, warn: true, x: x, z: z, r: r, t: e || 0, left: WARN });
    while (li < n && list[li].t - LEAD < B.t) li++;             // 늦게 왔으면 지난 것은 건너뛴다
    drawEdge(total - B.t);
    G.emit('barrage', { x: x, z: z, r: r, on: true });
  }
  function stop() {
    if (!B.on) return;
    B.on = B.warn = false; B.left = 0;
    for (let i = P0; i < NV; i++) gK[i * 3 + 2] = Math.min(gK[i * 3 + 2], clk - gK[i * 3 + 1] + 0.5);      // 구역 둘레는 0.5초 동안 옅어진다
    dirty();
    G.emit('barrage', { x: B.x, z: B.z, r: B.r, on: false });
  }
  const msg = (e) => ({ t: 'bar', x: B.x, z: B.z, r: B.r, n: nb, s: seed, e: e || 0 });
  N.handlers.bar = (d) => { if (N.inMatch && !N.isHost && !G.solo && d.n > 0 && d.n < 100) begin(d.x, d.z, d.r, d.n | 0, d.s, d.e || 0); };
  /* 판 중간에 들어온 사람에게는 진행 중인 낙하도 알려 준다 */
  const world0 = G.sendWorld;
  if (world0) G.sendWorld = function (to) { world0(to); if (B.on && N.isHost && N.live) N.send(Object.assign(msg(N.r2(B.t)), { to: to })); };

  const humans = [], all = [];
  function pickSpot() {
    const Z = G.zone;
    humans.length = all.length = 0;
    if (G.state === 'play' && P.alive) humans.push({ x: P.hx, z: P.hz });
    if (!G.solo) for (const o of G.others) if (o.alive && o.seen && !o.room) humans.push(o);
    for (const b of G.bots) if (b.alive && !b.hide && !b.air) all.push(b);
    for (const h of humans) all.push(h);
    for (let i = 0; i < 60; i++) {
      const T = i < 40 && Math.random() < 0.8 ? G.pick(humans.length && Math.random() < 0.6 ? humans : all) : null, a = Math.random() * 6.283;
      const d = T ? G.rnd(60, 160) : Math.sqrt(Math.random()) * Z.r * 0.9, x = (T ? T.x : Z.cx) + Math.cos(a) * d, z = (T ? T.z : Z.cz) + Math.sin(a) * d;
      if (Math.hypot(x - Z.cx, z - Z.cz) < Z.r * 0.95 && G.heightAt(x, z) > 1) return { x: N.r2(x), z: N.r2(z) };
    }
    return { x: N.r2(Z.cx), z: N.r2(Z.cz) };
  }
  /* 방장·혼자: 첫 수축이 시작되고 20초 뒤부터 70~120초마다. 마지막 구역에 걸칠 것 같으면 시작하지 않는다 */
  function schedule(dt) {
    const Z = G.zone;
    if (Z.state === 'done' || (Z.phase === 0 && Z.state === 'wait')) { nextT = 20; return; }
    nextT -= dt;
    if (B.on || nextT > 0 || G.zoneLeft() < 45 || Z.nr < 190) return;      // 다음 원이 작아지면(반지름 110 m부터) 더 떨어지지 않는다: 원 안에 피할 곳이 없어 모두 폭풍으로 내몰린다
    const c = pickSpot();
    nextT = G.rnd(70, 120);
    begin(c.x, c.z, Math.round(G.rnd(55, 85)), Math.round(G.rnd(24.5, 31.5) / 0.675), (Math.random() * 4294967296) >>> 0, 0);
    if (N.isHost && N.live) N.send(msg(0));
  }
  G.barrageAt = function (x, z, r) { if (!G.puppet()) { begin(x, z, r || 70, 42, (Math.random() * 4294967296) >>> 0, 0); if (N.isHost && N.live) N.send(msg(0)); } };      // 시험용

  const dirOf = (dx, dz) => DIR[Math.round(((Math.atan2(dx, -dz) / 6.283185 + 1) % 1) * 8) % 8] + '쪽 ';
  function warnText() {
    const dx = B.x - P.hx, dz = B.z - P.hz, d = Math.hypot(dx, dz), e = Math.max(1, Math.round(Math.abs(d - B.r))) + ' m';
    G.feed((B.warn ? '화산탄 낙하 경보 · ' : '화산탄 낙하 중 · ') + (d < B.r ? dirOf(-dx, -dz || 0.01) + e + ' 밖이나 지붕 아래로' : dirOf(dx, dz) + e + ' 앞'), 'zone');
  }

  /* 똑바로 아래로 재서 떨어질 높이를 정한다. 지붕이 있으면 지붕에서 터진다 */
  function drop(x, z) {
    const top = Math.min(HIGH, G.SHIP ? G.SHIP.y - 8 : HIGH), t = G.rayWorld(x, top, z, 0, -1, 0, top + 4);
    ray.y = Math.max(0, top - t); ray.box = G.hitBox || null; ray.water = !ray.box && ray.y < 0.05;
  }
  function launch(b, s0) {
    if (b.t < WARN + 3.4 && s0 === 'play' && P.alive && Math.hypot(b.x - P.hx, b.z - P.hz) < 9) return;      // 처음 3초는 바로 머리 위에 떨어뜨리지 않는다
    let s = null, i = 0;
    for (; i < NB; i++) if (!slots[i].on) { s = slots[i]; break; }
    if (!s) return;
    drop(b.x, b.z);
    const V = G.poiById.crater, dx = V.x - b.x, dz = V.z - b.z, l = Math.hypot(dx, dz) || 1, h = Math.min(62, l), c = Math.cos(b.k), n = Math.sin(b.k);
    Object.assign(s, { on: true, x: b.x, y: ray.y, z: b.z, ox: ((dx * c - dz * n) / l) * h, oz: ((dx * n + dz * c) / l) * h, at: LEAD, hit: false, ft: 0, water: ray.water, box: !!ray.box && ray.y > G.floorAt(b.x, b.z) + 0.6 && (ray.box.x1 - ray.box.x0) * (ray.box.z1 - ray.box.z0) > 8, whiz: false, puff: 0, dust: 0, px: 1e9 });
    drawMark(i, s);
  }
  const hurtAt = (s, x, y, z, hy) => {                          // 한가운데 95, 7 m에서 0. 벽이나 지붕에 가리면 없다
    const dy = Math.max(0, Math.abs(y + hy - s.y - 0.5) - 0.9), r = Math.hypot(x - s.x, dy, z - s.z);
    return r < RAD && G.los(s.x, s.y + 0.5, s.z, x, y + hy, z) ? DMG * (1 - r / RAD) : 0;
  };
  const tall = (t) => (t.down ? 0.45 : t.prone ? 0.42 : t.crouch ? 0.75 : 1);
  function impact(s, s0, live) {
    const d = Math.hypot(s.x - P.hx, s.y - P.hy, s.z - P.hz), hide = s0 === 'title' || s0 === 'room';
    s.hit = true; s.ft = 0;
    if (!hide) {
      burst(s, d);
      if (s.water) { G.splash(s.x, s.z); G.puff(s.x, 0.1, s.z, 0.8, 0.86, 0.9, 14, 9); if (d < 500) G.audio.boom(d + 20, G.panTo(s.x, s.z)); }
      else {
        if (d < (G.isQuest ? 130 : 300)) {
          G.explode(s.x, s.y, s.z); G.pings.pop();              // 총성 표시는 남기지 않는다(지도에 구역이 이미 그려져 있다)
          G.puff(s.x, s.y + 0.3, s.z, 1, 0.5, 0.12, 8, 9);
        } else { if (G.blastGlass) G.blastGlass(s.x, s.y, s.z, 4.5, true); if (d < 500) G.audio.boom(d, G.panTo(s.x, s.z)); }
        drop(s.x, s.z); drawScorch(s);
      }
    }
    if (!live) return;
    const by = { name: NAME, isStorm: false, x: s.x, z: s.z };      // 사람도 봇도 아닌 공격자(alive가 없어서 봇이 쳐다보거나 쫓지 않는다)
    if (!G.puppet()) for (const b of G.bots) {
      const dm = b.alive && !b.hide && Math.abs(b.x - s.x) < RAD && Math.abs(b.z - s.z) < RAD ? hurtAt(s, b.x, b.y, b.z, tall(b)) : 0;
      if (dm > 1) G.hurtBot(b, dm, by, 'blast');
    }
    if (s0 === 'play' && P.alive && d < RAD + 4) { const dm = hurtAt(s, P.hx, P.y, P.hz, tall(P)); if (dm > 1) G.hurtPlayer(dm, by, '', 'blast'); }
  }

  /* 떨어지는 바위와 불빛 꼬리 */
  function drawBombs(dt, s0, live) {
    let any = false;
    for (const s of slots) if (s.on) { any = true; break; }
    if (!any) { if (!drawRise(dt)) rocks.visible = glow.visible = false; return; }
    G.camera.getWorldPosition(cam); G.camera.getWorldQuaternion(cq);
    for (let i = 0; i < NB; i++) {
      const s = slots[i];
      if (s.on && !s.hit && (s.at -= dt) <= 0) impact(s, s0, live);
      if (s.on && s.hit && (s.ft += dt) > 0.28) s.on = false;
      rocks.setMatrixAt(i, ZERO); glow.setMatrixAt(i * 2, ZERO); glow.setMatrixAt(i * 2 + 1, ZERO);
      if (!s.on) continue;
      if (s.hit) {                                              // 닿는 순간의 섬광(멀리서도 보인다)
        const k = 1 - s.ft / 0.28;
        v.set(s.x, s.y + 1, s.z); glow.setMatrixAt(i * 2, m4.compose(v, cq, sc.setScalar(9 + (1 - k) * 12))); glow.setColorAt(i * 2, col.setRGB(1.6 * k, 0.7 * k, 0.2 * k));
        continue;
      }
      if (s.at > FALL) continue;
      const k = s.at / FALL, x = s.x + s.ox * k, y = s.y + HIGH * k, z = s.z + s.oz * k, b = Math.min(1, (1 - k) * 5);
      s.spin += dt * 5;
      v.set(x, y, z); eu.set(s.spin, s.spin * 0.7, 0); q4.setFromEuler(eu);
      const far = Math.min(3, 1 + cam.distanceTo(v) / 160);      // 멀면 조금 키워서 점으로 사라지지 않게
      rocks.setMatrixAt(i, m4.compose(v, q4, sc.setScalar(1.15 * Math.sqrt(far))));
      glow.setMatrixAt(i * 2, m4.compose(v, cq, sc.setScalar(4.6 * far))); glow.setColorAt(i * 2, col.setRGB(1.3 * b, 0.42 * b, 0.08 * b));
      ax.set(s.ox, HIGH, s.oz).normalize();                      // 꼬리: 지나온 쪽으로 길게, 넓은 면은 눈 쪽으로
      az.copy(cam).sub(v); ay.crossVectors(az, ax);
      if (ay.lengthSq() < 1e-4) ay.set(1, 0, 0);
      ay.normalize(); az.crossVectors(ax, ay);
      v.addScaledVector(ax, 9.5); m4.makeBasis(ax, ay, az).scale(sc.set(26, 2.6 * far, 1)).setPosition(v);
      glow.setMatrixAt(i * 2 + 1, m4); glow.setColorAt(i * 2 + 1, col.setRGB(1.1 * b, 0.28 * b, 0.04 * b));
      const d = Math.hypot(x - P.hx, y - P.hy, z - P.hz);
      if (d < 150 && (s.puff -= dt) <= 0) { s.puff = 0.07; G.puff(x, y, z, 1, 0.42, 0.08, 2, 3); }      // 불티
      if (d < 420) {                                            // 연기 띠: 지나온 길을 고른 간격으로 메운다(느린 화면에서도 끊기지 않게)
        const st = Q ? 7.5 : 3.4;
        if (s.px > 1e8) { s.px = x; s.py = y; s.pz = z; }
        let gx = x - s.px, gy = y - s.py, gz = z - s.pz, gl = Math.hypot(gx, gy, gz), n = 0;
        while (gl >= st && n++ < 12) { const f = st / gl; s.px += gx * f; s.py += gy * f; s.pz += gz * f; gx = x - s.px; gy = y - s.py; gz = z - s.pz; gl = Math.hypot(gx, gy, gz); plume(s.px + (R() - 0.5) * 0.9, s.py, s.pz + (R() - 0.5) * 0.9, -s.ox * 0.05 + (R() - 0.5) * 0.8, -3, -s.oz * 0.05 + (R() - 0.5) * 0.8, 2.7 + R() * 1.1, (Q ? 2 : 1.35) + R() * 0.6, (3 + R() * 1.6) * Math.sqrt(far), 0.68, 0.14, 0.12, 0.11, 0.45); }
      }
      if (!s.whiz && s.at < (G.audio.meteor ? 1.1 : 0.4) && Math.hypot(s.x - P.hx, s.z - P.hz) < 110 && s0 === 'play') { s.whiz = true; if (G.audio.meteor) G.audio.meteor(Math.hypot(s.x - P.hx, s.z - P.hz), G.panTo(s.x, s.z)); else G.audio.whiz(G.panTo(s.x, s.z)); }
    }
    rocks.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = glow.instanceColor.needsUpdate = true;
    rocks.visible = glow.visible = true;
  }

  function tick(dt, now, s0) {
    const live = G.simLive() && !G.decided;
    if (live && !G.puppet()) schedule(dt);
    if (!ready) return;
    clk += dt; U.uT.value = clk;
    let amp = 0;
    if (B.on && !live) stop();
    if (B.on) {
      const c = Math.hypot(P.hx - B.x, P.hz - B.z), e = c - B.r, play = s0 === 'play' && P.alive, near = play && e < 150;
      B.t += dt; B.warn = B.t < WARN; B.left = Math.max(0, (B.warn ? WARN : total) - B.t);
      if (near && !told) { told = true; warnText(); G.audio.thunder(0); }
      if ((rumT -= dt) <= 0 && s0 !== 'title' && s0 !== 'room') {      // 우르릉: 분화구 쪽에서 들려오고, 가까우면 크다
        rumT = B.warn ? 1.7 : 2.6;
        const V = G.poiById.crater;
        if (e < 420) G.audio.boom(near ? 70 + Math.max(0, e) * 0.6 : 200 + e * 0.5, G.panTo(V.x, V.z));
        if (near && G.haptic) { const k = B.warn ? 0.3 : 0.18; G.haptic('left', k, 260); G.haptic('right', k, 260); }
      }
      if (near && !G.inVR) amp = (B.warn ? 0.0035 : 0.0018) * G.clamp(1.1 - Math.max(0, e) / 150, 0, 1) * (0.35 + 0.65 * Math.max(0, rumT - 0.6));
      while (li < list.length && list[li].t - LEAD <= B.t) launch(list[li++], s0);
      if (B.t >= total) { stop(); if (told && play) G.feed('화산탄 낙하 끝 · 이제 지나가도 된다', 'zone'); }
    }
    drawBombs(dt, s0, live);
    smoke(dt, s0);
    ground.visible = B.on || clk < idleAt;
    if (s0 === 'title' || s0 === 'room') rocks.visible = glow.visible = ground.visible = false;
    /* PC: 땅울림에 화면이 아주 조금 떨린다(boom.js처럼 지난 떨림을 빼고 새로 더한다) */
    if (amp || px || py) {
      const nx = amp ? (Math.random() - 0.5) * amp : 0, ny = amp ? (Math.random() - 0.5) * amp : 0;
      if (!G.inVR && s0 === 'play') { G.camera.rotation.x += nx - px; G.rig.rotation.y += ny - py; }
      px = nx; py = ny;
    }
  }
  function reset() { nextT = 20; if (!ready) return; stop(); list.length = 0; li = 0; wipe(); }
  G.on('tick', tick);
  G.on('match', () => { G.initBarrage(); reset(); });
  G.on('title', () => { if (!(N.isHost && N.live)) reset(); });      // 방장이 먼저 나와도 판은 계속 굴러간다
})();
