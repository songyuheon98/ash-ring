/* 잿빛 고리 · gunfx — 쏠 때 총 둘레에서 일어나는 일: 쏠 때마다 모양이 다른 총구 불꽃, 달궈진 총열의 실 연기, 배출구에서 튀어나와 땅에서 튀는 탄피, 엎드려 쏠 때 이는 흙먼지 */
(function () {
  'use strict';
  const G = window.G, P = G.player, LOW = !!G.isQuest, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), sin = Math.sin, rnd = Math.random;
  const F = (G.gunFx = { near: 1 });
  let gun = null, flash = null, fm = null, lite = null, smoke = null, liteK = 0;

  /* ───── 총구 불꽃 ───── 그림을 돌려 쓰지 않고 씨앗 수로 그때그때 빚는다. 정면은 갈래 진 별과 튀는 불티, 옆은 앞으로 뻗는 혀. 끝으로 갈수록 찢기고 붉게 식는다.
     [크기, 갈래 수, 갈래의 뾰족함, 옆으로 새는 불꽃(제동기), 앞으로 뻗는 길이] */
  const FL = { pistol: [0.62, 5, 0.9, 0, 0.7], revolver: [0.95, 6, 0.7, 0.5, 0.8], smg: [0.6, 4, 1.2, 0, 0.75], pdw: [0.5, 5, 1.0, 0, 0.6], rifle: [0.82, 5, 1.6, 0.3, 1.0], burst: [0.72, 3, 1.8, 0, 0.95], dmr: [1.0, 4, 1.8, 0.8, 1.2], lmg: [0.95, 3, 2.0, 0.2, 1.1], shotgun: [1.35, 9, 0.5, 0, 1.2], autoshot: [1.2, 8, 0.6, 0.2, 1.1], sniper: [1.35, 4, 1.4, 1.2, 1.3] };
  function makeFlash() {
    const Q = [], U = [], K = [], I = [];
    const quad = (a, b, c, d, k) => { const n = Q.length / 3; Q.push(...a, ...b, ...c, ...d); U.push(0, 0, 1, 0, 1, 1, 0, 1); K.push(k, k, k, k); I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    quad([-0.13, -0.13, -0.015], [0.13, -0.13, -0.015], [0.13, 0.13, -0.015], [-0.13, 0.13, -0.015], 0);
    quad([0, -0.075, 0.02], [0, -0.075, -0.34], [0, 0.075, -0.34], [0, 0.075, 0.02], 1); quad([-0.075, 0, 0.02], [-0.075, 0, -0.34], [0.075, 0, -0.34], [0.075, 0, 0.02], 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('kk', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I);
    fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false,
      uniforms: { uS: { value: 0 }, uA: { value: 0 }, uP: { value: new THREE.Vector4(5, 1, 0, 1) }, uB: { value: 1 } },
      vertexShader: 'attribute float kk; varying vec2 vu; varying float vk; void main(){ vu = uv; vk = kk; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float uS, uA, uB; uniform vec4 uP; varying vec2 vu; varying float vk;',
        'float h(float n){ return fract(sin(n * 127.1 + uS * 311.7) * 43758.5453); }',
        'float ns(float x){ float i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }',
        'float cell(vec2 i){ return h(dot(i, vec2(1.0, 83.0))); } float n2(vec2 p){ vec2 i = floor(p), k = smoothstep(0.0, 1.0, p - i), e = vec2(1.0, 0.0), w = mix(vec2(cell(i), cell(i + e.yx)), vec2(cell(i + e), cell(i + 1.0)), k.x); return mix(w.x, w.y, k.y); }',
        'void main(){',
        '  float e, c, k = 0.0;',                                                                                             // e 불길의 짙기, c 흰 속, k 튀는 불티
        '  if (vk < 0.5) {',
        '    vec2 p = vu * 2.0 - 1.0; float r = length(p), a = (atan(p.y, p.x) + 3.14159) / 6.28318, b = a * uP.x, f = abs(fract(b) - 0.5) * 2.0, i = floor(b);',
        '    float L = 0.4 + 0.6 * h(i + 3.0), w = pow(max(0.0, 1.0 - f), uP.y * 1.25);',                                       // 갈래마다 길이가 다르다
        '    float R = mix(0.17 + 0.08 * ns(b * 3.0), L, w); R = max(R, uP.z * 0.62 * smoothstep(0.86, 1.0, abs(p.x) / max(r, 1e-3)));',
        '    float t = r / R, z = n2(p * 7.0 + uS) * 0.6 + n2(p * 17.0 - uS) * 0.4; e = smoothstep(1.05, 0.0, t + (z - 0.5) * 0.9 * smoothstep(0.1, 0.5, r)); e *= 1.0 - 0.55 * r;',      // 끝으로 갈수록 찢기며 식는다
        '    c = 1.0 - smoothstep(0.04, 0.2 + 0.16 * w, r);',
        '    float g = a * 23.0, q = floor(g), s = 0.45 + 0.5 * h(q + 71.0); k = step(0.72, h(q + 40.0)) * smoothstep(0.035, 0.0, abs(fract(g) - 0.5) * r * 0.55) * smoothstep(0.16, 0.0, abs(r - s) * 1.6);',
        '  } else {',
        '    float x = vu.x, y = abs(vu.y * 2.0 - 1.0), n = ns(x * 6.0 + uS * 9.0), W = (0.2 + 0.62 * sqrt(max(x, 0.0))) * (1.0 - smoothstep(0.3 + 0.35 * h(1.0), 0.75 + 0.25 * h(2.0), x)) * (0.62 + 0.6 * n);',
        '    float z = n2(vec2(x * 9.0, vu.y * 5.0) + uS) - 0.5; e = smoothstep(1.05, 0.05, y / max(W, 1e-3) + z * 1.1 * x) * smoothstep(0.0, 0.05, x) * (1.0 - 0.6 * x) * 0.85; c = (1.0 - smoothstep(0.0, W * 0.4 + 0.02, y)) * (1.0 - smoothstep(0.06, 0.34, x)); }',
        '  vec3 col = mix(vec3(0.62, 0.075, 0.008), vec3(1.0, 0.3, 0.045), smoothstep(0.05, 0.5, e)); col = mix(col, vec3(1.0, 0.62, 0.2), smoothstep(0.45, 0.9, e)); col = mix(col, vec3(1.0, 0.84, 0.55), c * 0.9);',
        '  e = max(e, k * 0.9); col = mix(col, vec3(1.0, 0.6, 0.2), k * (1.0 - c));',
        '  gl_FragColor = vec4(col * uB, e * uA);',
        '  #include <encodings_fragment>',
        '}'].join('\n') });
    flash = new THREE.Mesh(g, fm); flash.renderOrder = 5; flash.frustumCulled = false; flash.visible = false;
  }

  /* ───── 실 연기 ───── 총구를 지나간 자리를 이은 띠가 떠오르며 풀어진다. 물체 하나, 매 프레임 새로 만드는 것 없음 */
  const NSM = 20, sm = [], mw = V(), cw = V(), sd = V(), tg = V();
  let heat = 0, smk = 0, smT = 0, since = 9;
  function makeSmoke() {
    const g = new THREE.BufferGeometry(), I = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NSM * 9), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NSM * 12).fill(0.75), 4).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < NSM - 1; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }      // 가장자리로 갈수록 옅어지게 세 줄로 잇는다
    g.setIndex(I);
    smoke = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    smoke.frustumCulled = false; smoke.visible = false; smoke.renderOrder = 4; G.scene.add(smoke);
    for (let i = 0; i < NSM; i++) sm.push({ x: 0, y: 0, z: 0, a: 9, k: 0 });
  }
  function tickSmoke(dt, show) {
    heat = Math.max(0, heat - dt * 0.3); since += dt;
    const lit = since > 0.1 && since < 2.6 && smk > 0.05 && show;
    if (lit) smk = Math.max(0, smk - dt * 0.4);
    if (!lit && !smoke.visible) return;
    let live = 0;
    if ((smT += dt) > 0.034) {                                 // 새 매듭 하나. 가장 오래된 매듭을 앞으로 돌려 쓴다
      smT = 0; const o = sm.pop(); G.getMuzzle(mw);
      o.x = mw.x; o.y = mw.y; o.z = mw.z; o.a = lit ? 0 : 9; o.k = smk; sm.unshift(o);
    }
    G.camera.getWorldPosition(cw);
    const A = smoke.geometry.attributes.position.array, C = smoke.geometry.attributes.color.array, shade = Math.min(0.8, G.scene.fog.color.r + 0.12);
    for (let i = 0; i < NSM; i++) {
      const o = sm[i], n = sm[Math.min(NSM - 1, i + 1)], b = sm[Math.max(0, i - 1)];
      o.a += dt; o.y += dt * (0.16 + 0.32 * Math.min(1, o.a)); o.x += dt * 0.09 * sin(o.y * 13 + G.now * 2.2) * Math.min(1, o.a * 2.5); o.z += dt * 0.07 * sin(o.y * 9 + G.now * 1.7 + 2) * Math.min(1, o.a * 2.5);
      tg.set(b.x - n.x, b.y - n.y + 1e-4, b.z - n.z); sd.set(o.x - cw.x, o.y - cw.y, o.z - cw.z).cross(tg).normalize().multiplyScalar(0.005 + 0.024 * o.a);
      const far = Math.max((b.x - o.x) ** 2 + (b.y - o.y) ** 2 + (b.z - o.z) ** 2, (n.x - o.x) ** 2 + (n.y - o.y) ** 2 + (n.z - o.z) ** 2);      // 총이 크게 움직인 사이는 잇지 않는다
      const al = o.a > 1.2 || i === 0 ? 0 : 0.8 * Math.min(1, o.k * 1.6) * Math.min(1, o.a * 8) * (1 - o.a / 1.2) * G.clamp(1.6 - far * 220, 0, 1);
      for (let j = 0; j < 3; j++) {
        const e = j - 1, u = i * 9 + j * 3, w = i * 12 + j * 4;
        A[u] = o.x + sd.x * e; A[u + 1] = o.y + sd.y * e; A[u + 2] = o.z + sd.z * e; C[w] = C[w + 1] = shade; C[w + 2] = shade + 0.02; C[w + 3] = e ? 0 : al;
      }
      if (al > 0.004) live++;
    }
    smoke.visible = lit || live > 0;
    smoke.geometry.attributes.position.needsUpdate = smoke.geometry.attributes.color.needsUpdate = true;
  }

  /* ───── 탄피 ───── 배출구의 자리 [x, y, z]와 튀는 쪽 [오른쪽, 위, 뒤], 빠르기, 굵기·길이(m). hull 붉은 산탄 껍데기 */
  const SH = {
    pistol: [[0.014, 0.044, -0.06], [1, 0.95, 0.25], 1.7, 0.005, 0.019], smg: [[0.022, 0.048, -0.1], [1, 0.6, 0.15], 2.1, 0.005, 0.019], pdw: [[0.02, 0.05, -0.06], [1, 0.5, -0.2], 1.9, 0.0042, 0.024], revolver: [[-0.03, 0.0, 0.03], [-0.25, -0.5, 1], 0.7, 0.0058, 0.031],
    rifle: [[0.024, 0.05, -0.13], [1, 0.55, 0.35], 2.4, 0.0048, 0.043], burst: [[0.024, 0.052, 0.1], [1, 0.35, -0.55], 2.2, 0.0048, 0.043], dmr: [[0.024, 0.052, -0.12], [1, 0.75, 0.3], 2.5, 0.0058, 0.05], lmg: [[0.03, 0.012, -0.12], [1, -0.1, 0.1], 2.0, 0.0056, 0.049],
    shotgun: [[0.026, 0.026, -0.045], [1, 0.55, 0.2], 1.7, 0.0102, 0.062], autoshot: [[0.03, 0.036, -0.1], [1, 0.6, 0.3], 2.2, 0.0102, 0.062], sniper: [[0.022, 0.046, -0.04], [1, 0.8, 0.45], 1.6, 0.0062, 0.066]
  };
  const NS = LOW ? 14 : 36, shells = [], ZERO = new THREE.Matrix4().makeScale(0, 0, 0), d = new THREE.Object3D(), sv = V(), sq = new THREE.Quaternion();
  let brass = null, hull = null, si = 0, ringT = 0;
  function makeShells() {
    /* 길이 1, 반지름 1짜리: 테두리 홈과 좁아진 목 / 산탄 껍데기는 밑동만 놋쇠 */
    const n = LOW ? 7 : 10, lathe = (rows) => { const g = new THREE.LatheGeometry(rows.map((r) => new THREE.Vector2(r[0], r[1] - 0.5)), n).toNonIndexed(), c = [], q = g.attributes.position; g.computeVertexNormals(); for (let i = 0; i < q.count; i++) { let j = 0; const y = (q.getY(i - (i % 3)) + q.getY(i - (i % 3) + 1) + q.getY(i - (i % 3) + 2)) / 3 + 0.5; while (j < rows.length - 2 && y > rows[j + 1][1]) j++; const k = new THREE.Color(rows[j][2]); c.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
    const B = 0xc7a048, D = 0x7d6128, mk = (g, sh) => { const m = new THREE.InstancedMesh(g, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: sh, specular: 0x8a7a50, flatShading: true, side: THREE.DoubleSide }), NS); m.frustumCulled = false; m.visible = false; for (let i = 0; i < NS; i++) m.setMatrixAt(i, ZERO); G.scene.add(m); return m; };
    brass = mk(lathe([[0, 0, D], [1.02, 0, B], [1.02, 0.04, D], [0.86, 0.06, D], [1, 0.1, B], [0.96, 0.74, B], [0.66, 0.84, B], [0.66, 1, 0x2a2118], [0.3, 0.98, 0x120e0a]]), 70);
    hull = mk(lathe([[0, 0, D], [1.12, 0, B], [1.12, 0.05, B], [1.02, 0.07, B], [1.02, 0.28, 0xb23327], [0.98, 0.9, 0x8f271f], [0.9, 1, 0x2a1512], [0.3, 0.97, 0x160b09]]), 30);
    for (let i = 0; i < NS; i++) shells.push({ on: false, h: false });
  }
  const eject0 = function (id) {
    const S = SH[id] || SH.rifle, s = shells[si], j = () => 0.82 + rnd() * 0.36, a = S[0], v = S[1], sp = S[2] * j(), hu = id === 'shotgun' || id === 'autoshot';
    F.point(sv.set(a[0], a[1], a[2])); F.quat(sq);
    s.x = sv.x; s.y = sv.y; s.z = sv.z; sv.set(v[0] * j(), v[1] * j() + 0.1, v[2] * j()).applyQuaternion(sq).normalize().multiplyScalar(sp);
    s.vx = sv.x + (P.vx || 0) * 0.95; s.vy = sv.y + (P.air ? (P.vy || 0) : 0); s.vz = sv.z + (P.vz || 0) * 0.95;
    s.rx = rnd() * 6; s.ry = rnd() * 6; s.rz = rnd() * 6; s.wx = (rnd() - 0.5) * 40; s.wy = 8 + rnd() * 18; s.wz = (rnd() - 0.5) * 40; s.t = 0; s.r = S[3]; s.l = S[4]; s.rest = false; s.hops = 0; s.fl = -999; s.on = true;
    if (s.h !== hu) { (s.h ? hull : brass).setMatrixAt(si, ZERO); (s.h ? hull : brass).instanceMatrix.needsUpdate = true; s.h = hu; }
    (hu ? hull : brass).visible = true; si = (si + 1) % NS;
  };
  function tickShells(dt) {
    let nb = 0, nh = 0; ringT -= dt;
    if (!brass.visible && !hull.visible) return;
    for (let i = 0; i < NS; i++) {
      const s = shells[i]; if (!s.on) continue;
      if (s.h) nh++; else nb++;
      s.t += dt;
      if (!s.rest) {
        s.vy -= 9.8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.rx += s.wx * dt; s.ry += s.wy * dt; s.rz += s.wz * dt;
        if (s.fl < -900 && (s.y < P.y + 0.25 || s.t > 0.7)) s.fl = G.standAt ? G.standAt(s.x, s.z, Math.max(s.y, P.y) + 0.3) : G.floorAt(s.x, s.z);
        const fl = s.fl + s.r;
        if (s.fl > -900 && s.y < fl) {                         // 땅에 닿았다: 세게 떨어졌으면 튀며 울리고, 아니면 옆으로 눕는다
          s.y = fl;
          if (s.vy < -0.9 && s.hops < 3) {
            s.vy *= s.h ? -0.22 : -0.34; s.vx = s.vx * 0.5 + (rnd() - 0.5) * 0.5; s.vz = s.vz * 0.5 + (rnd() - 0.5) * 0.5; s.wx *= -0.5; s.wz *= 0.5; s.wy *= 0.6; s.hops++;
            if (!s.h && s.hops === 1 && ringT <= 0 && s.fl > -0.5 && G.audio && G.audio.clink) { ringT = 0.045; G.audio.clink(9, 0); }
          } else { s.rest = true; s.rx = 1.5708; s.rz = 0; s.fl = -999; }
        }
      }
      const k = s.t > 5 ? 1 - (s.t - 5) / 0.4 : 1, m = s.h ? hull : brass;
      if (k <= 0 || s.y < -60) { s.on = false; m.setMatrixAt(i, ZERO); continue; }
      const big = 1 + 0.35 * Math.max(0, 1 - s.t * 3.5);       // 화면의 총은 실제보다 가까이 그려진다. 갓 튀어나온 탄피도 그 크기에서 시작한다
      d.position.set(s.x, s.y, s.z); d.rotation.set(s.rx, s.ry, s.rz); d.scale.set(s.r * k * big, s.l * k * big, s.r * k * big); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    }
    brass.visible = nb > 0; hull.visible = nh > 0;
    if (nb) brass.instanceMatrix.needsUpdate = true; if (nh) hull.instanceMatrix.needsUpdate = true;
  }

  /* ───── 부르는 곳 ───── */
  F.point = (v) => G.gun.localToWorld(v); F.quat = (q) => G.gun.getWorldQuaternion(q);      // gun.js가 화면에 그려지는 자리로 바꿔 끼운다
  F.init = function (g) {
    gun = g; makeFlash(); gun.add(flash); makeSmoke(); makeShells(); F.flash = flash;
    if (!LOW) { lite = new THREE.PointLight(0xffc27a, 0, 11, 2); G.camera.add(lite); }      // 쏠 때 주변이 번쩍인다(헤드셋에서는 뺀다)
    G.ejectShell = eject0;
  };
  F.move = (y, z) => { flash.position.set(0, y, z); };
  let dustT = 0, puffN = 0;
  F.kick = function (id, fit, k, dir) {
    const S = FL[id] || FL.rifle, sup = fit && fit.sup, comp = fit && fit.comp, nt = G.clamp(G.nightK || 0, 0, 1), big = id === 'shotgun' || id === 'sniper' || id === 'autoshot' || id === 'dmr' || id === 'revolver';
    let s = S[0] * 1.18 * (0.78 + rnd() * 0.4) * (1 - 0.22 * nt); if (sup) s *= 0.22; if (comp) s *= 0.9;
    fm.uniforms.uS.value = rnd() * 50; fm.uniforms.uP.value.set(Math.max(3, S[1] + ((rnd() * 3) | 0) - 1), S[2] * (0.8 + rnd() * 0.5), comp ? 1.4 : S[3], 1); fm.uniforms.uB.value = (sup ? 0.5 : 1) * (1 - 0.4 * nt); fm.uniforms.uA.value = sup ? 0.7 : 1;
    flash.visible = !sup || rnd() < 0.5; flash.rotation.z = comp || S[3] > 0.6 ? (rnd() < 0.5 ? 0 : PI) + (rnd() - 0.5) * 0.2 : rnd() * 6.28; flash.scale.set(s, s, s * S[4] * (0.7 + rnd() * 0.6));
    liteK = sup ? 0 : (2.0 + k) * (1 - 0.35 * nt); heat = Math.min(1.6, heat + 0.045 + 0.13 * k * k + (big ? 0.3 : 0)); since = 0; if (heat > 0.42) smk = Math.min(1, heat); if (sup) smk = Math.max(smk, Math.min(1, heat * 1.3));
    if (G.dust && G.now !== undefined) {
      if (!LOW && (big || sup || ++puffN % 3 === 0)) { G.getMuzzle(mw); G.dust(mw.x + (dir ? dir.x * 0.12 : 0), mw.y, mw.z + (dir ? dir.z * 0.12 : 0), 0.66, 0.65, 0.62, big ? 0.42 : 0.24, big ? 0.55 : 0.32, 0.25); }
      if (P.prone && G.now - dustT > 0.1 && !P.vehicle) {      // 엎드려 쏘면 총구 바람에 앞의 흙이 인다
        const x = P.hx + P.fx * 1.5, z = P.hz + P.fz * 1.5, y = G.heightAt(x, z);
        if (Math.abs(y - P.y) < 0.7 && y > 0.05) { dustT = G.now; const n = LOW ? 1 : 2; for (let i = 0; i < n; i++) G.dust(x + (rnd() - 0.5) * 0.9 - P.fz * (i ? 0.45 : 0), y + 0.05, z + (rnd() - 0.5) * 0.9 + P.fx * (i ? 0.45 : 0), 0.7, 0.64, 0.54, 0.7 + 0.5 * k, 0.8, 0.3); }
      }
    }
  };
  const PI = Math.PI;
  F.tick = function (dt, show) {
    if (flash.visible) { const a = (fm.uniforms.uA.value -= dt * 21); flash.scale.multiplyScalar(1 + dt * 6); if (a <= 0) flash.visible = false; }
    if (lite) { liteK = Math.max(0, liteK - dt * 48); lite.intensity = liteK * F.near; }
    tickSmoke(dt, show); tickShells(dt);
  };
  F.light = (v) => { if (lite) lite.position.copy(v); };
  F.calm = () => { heat = smk = 0; };
  G.on('match', () => { heat = smk = 0; for (let i = 0; i < NS; i++) if (shells[i] && shells[i].on) { shells[i].on = false; (shells[i].h ? hull : brass).setMatrixAt(i, ZERO); } });
})();
