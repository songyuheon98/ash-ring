/* 잿빛 고리 · fx3 — 떠다니는 것(햇살 속 먼지·폭풍 앞의 재·반딧불·나뭇잎, 비는 wet.js), 발밑 접지 그늘, 맞았을 때 화면 가장자리, 화면 흔들림.
   떠다니는 것은 자리를 셰이더가 계산한다(카메라 둘레 상자 안에서 돌고 도는 것이라 CPU가 할 일이 없다) */
(function () {
  'use strict';
  const G = window.G, Q = G.isQuest, P = G.player, rnd = Math.random;
  const cam = new THREE.Vector3(), d = new THREE.Object3D(), n = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const U = { t: { value: 0 }, off: { value: new THREE.Vector3() }, k: { value: new THREE.Vector4() }, px: { value: 900 }, leafK: { value: 0 }, gy: { value: 0 } };
  let ready = false, motes, leaves, land = 0, landT = 0, ashK = 0, roofT = 0;

  const PRE = { transparent: true, depthWrite: false, fog: false };
  const uni = (o) => Object.assign({ fxD: G.fxU.fxD, fogNear: G.fxU.fogNear, fogFar: G.fxU.fogFar, fxA: G.fxU.fxA, fxB: G.fxU.fxB, fxC: G.fxU.fxC, pl: G.fxU.pl, sunDir: G.fxU.sunDir, sunCol: G.fxU.sunCol }, U, o);
  const WRAP = 'vec3 wrap(vec3 p, vec3 b) { return mod(p - cameraPosition + b * 0.5, b) - b * 0.5 + cameraPosition; }';
  function seeds(count) { const a = new Float32Array(count * 4); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; }

  /* 먼지 알갱이: k.x 햇살 속 먼지(해를 등진 쪽에서는 거의 안 보이고 해 쪽을 볼 때 반짝인다), k.y 재, k.z 반딧불 */
  function makeMotes() {
    const N = Q ? 110 : 480, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('sd', new THREE.BufferAttribute(seeds(N), 4));
    motes = new THREE.Points(g, new THREE.ShaderMaterial(Object.assign({}, PRE, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: uni({}),
      vertexShader: ['attribute vec4 sd; uniform float t, px, gy; uniform vec4 k; uniform vec3 off, sunDir, sunCol, pl; varying vec4 vC; varying float vS;', WRAP,
        'void main() { float ash = step(sd.w, k.y), fly = (1.0 - ash) * step(0.88, sd.w) * k.z; vec3 b = mix(vec3(15.0, 9.0, 15.0), vec3(24.0, 13.0, 24.0), ash);',
        ' vec3 p = sd.xyz * b + off * mix(0.12, 1.0, ash) + vec3(sin(t * 0.31 + sd.w * 40.0), sin(t * 0.23 + sd.x * 50.0) * 0.6, cos(t * 0.27 + sd.y * 60.0)) * (0.35 + 0.5 * ash);',
        ' p = wrap(p, b); vec3 v = p - cameraPosition; float ds = length(v), s = max(dot(v / ds, sunDir), 0.0), edge = smoothstep(0.5, 0.34, max(abs(v.x) / b.x, max(abs(v.y) / b.y, abs(v.z) / b.z))) * smoothstep(mix(0.35, 1.2, ash), mix(1.1, 3.0, ash), ds);',
        ' float m = (0.10 + 0.9 * s * s * s) * k.x * (0.5 + 0.5 * sin(t * 1.7 + sd.z * 70.0));',
        ' float bl = fly * smoothstep(0.2, 0.9, sin(t * 0.9 + sd.y * 40.0)) * smoothstep(2.4, 1.2, p.y - gy) * smoothstep(0.0, 0.3, p.y - gy);',
        ' vec3 c = mix(sunCol, vec3(0.8, 0.77, 0.75) * pl * (0.6 + 0.4 * sd.x), ash); float a = mix(m, min(0.85, 1.1 * k.y), ash); a = max(a, 0.0);',
        ' if (fly > 0.0) { c = vec3(1.0, 0.86, 0.42); a = bl; }',
        ' a *= edge; vC = vec4(c * a, a * mix(0.25, 1.0, ash)); vS = ash;',
        ' vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(px * mix(0.012, 0.045 + 0.06 * sd.z, ash) * (1.0 + fly * 3.0) / -mv.z, 1.0, 26.0); if (a < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }'].join('\n'),
      fragmentShader: 'varying vec4 vC; varying float vS; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); float a = mix(max(0.0, 1.0 - r), smoothstep(1.0, 0.55, r + 0.5 * q.x * q.y), vS); gl_FragColor = vC * a; }' })));
    motes.frustumCulled = false; motes.renderOrder = 3; G.scene.add(motes);
  }
  /* 나뭇잎: 바람에 실려 뒤집히며 비스듬히 떨어진다(뭍 가까이에서만) */
  function quads(N) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute('sd', new THREE.InstancedBufferAttribute(seeds(N), 4)); g.instanceCount = N;
    return g;
  }
  function makeLeaves() {
    leaves = new THREE.Mesh(quads(Q ? 16 : 46), new THREE.ShaderMaterial(Object.assign({}, PRE, { side: THREE.DoubleSide, transparent: false, depthWrite: true, uniforms: uni({}),
      vertexShader: ['attribute vec4 sd; uniform float t, leafK; uniform vec3 off, pl, sunDir; varying vec2 vU; varying vec3 vC; varying vec4 vF;', G.fogGLSL, WRAP,
        'void main() { vec3 b = vec3(34.0, 13.0, 34.0); float r = t * (1.3 + sd.w * 1.4) + sd.x * 50.0;',
        ' vec3 p = sd.xyz * b + off * vec3(0.75, 1.0, 0.75) + vec3(sin(r * 0.7), 0.0, cos(r * 0.6)) * 0.6; p.y -= t * (0.55 + 0.5 * sd.w); p = wrap(p, b);',
        ' float a = r * 1.7, c = r * 1.1 + sd.y * 9.0; vec3 X = vec3(cos(c), sin(a) * 0.5, sin(c)), Y = normalize(vec3(-sin(c) * cos(a), sin(a), cos(c) * cos(a)));',
        ' vec3 v = p - cameraPosition; float s = (0.045 + 0.04 * sd.z) * step(sd.w, leafK) * smoothstep(0.5, 0.42, max(abs(v.x), abs(v.z)) / b.x) * smoothstep(0.6, 1.2, length(v));',
        ' vec3 w = p + (X * position.x + Y * position.y * 0.55) * s; vU = position.xy * 2.0; vec3 N = normalize(cross(X, Y)); vec3 fv = w - cameraPosition; vF.a = fxFogK(fv, cameraPosition.y); vF.rgb = fxFogC(fv, vF.a);',
        ' vC = mix(mix(vec3(0.72, 0.56, 0.24), vec3(0.56, 0.54, 0.26), step(0.45, sd.z)), vec3(0.66, 0.4, 0.2), step(0.8, sd.z)) * (0.62 + 0.42 * abs(dot(N, sunDir))) * pl;',
        ' gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }'].join('\n'),
      fragmentShader: 'varying vec2 vU; varying vec3 vC; varying vec4 vF; void main() { float e = abs(vU.y) - (1.0 - vU.x * vU.x) * 0.95; if (e > 0.0) discard; gl_FragColor = vec4(mix(vC * (0.85 + 0.15 * smoothstep(0.0, 0.12, abs(vU.y))), vF.rgb, vF.a), 1.0); }' })));
    leaves.frustumCulled = false; G.scene.add(leaves);
  }
  /* ---- 접지 그늘 ---- 사람과 차 밑의 부드러운 그늘. 그림자가 꺼진 헤드셋 단계에서도 발이 땅에 붙어 보인다 */
  const NB = Q ? 14 : 26;
  let blob = null, bA;
  function makeBlobs() {
    const g = new THREE.PlaneGeometry(1, 1), m = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, map: G.softTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
    g.rotateX(-Math.PI / 2); bA = new THREE.InstancedBufferAttribute(new Float32Array(NB), 1); bA.setUsage(THREE.DynamicDrawUsage); g.setAttribute('ba', bA);
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float ba;\nvarying float vBa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBa = ba;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBa;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = vec3(0.0); diffuseColor.a = texture2D(map, vUv).a * vBa;');
    };
    blob = new THREE.InstancedMesh(g, m, NB); blob.instanceMatrix.setUsage(THREE.DynamicDrawUsage); blob.frustumCulled = false; blob.renderOrder = 1; blob.count = 0; G.scene.add(blob);
  }
  let bn = 0;
  function under(x, y, z, w, l, yaw, a) {
    if (bn >= NB) return;
    const f = G.floorAt(x, z), up = y - f;
    if (up > 2.2 || up < -0.4) { if (up < 0 || up > 14) return; }      // 이층 바닥에 선 사람은 발밑에 그대로, 떨어지는 사람은 그리지 않는다
    const at = up > 2.2 ? y : f, k = up > 2.2 ? 1 : Math.max(0, 1 - Math.max(0, up) / 2.2);
    n.set(G.heightAt(x - 0.4, z) - G.heightAt(x + 0.4, z), 0.8, G.heightAt(x, z - 0.4) - G.heightAt(x, z + 0.4)).normalize();
    d.position.set(x, at + 0.025, z); d.quaternion.setFromUnitVectors(UP, Math.abs(at - G.heightAt(x, z)) < 0.05 ? n : UP);
    d.rotateY(yaw); d.scale.set(w * (1.25 - 0.25 * k), 1, l * (1.25 - 0.25 * k)); d.updateMatrix(); blob.setMatrixAt(bn, d.matrix); bA.array[bn++] = a * k;
  }
  function person(b) {
    if (!b.alive || b.hide || b.vehicle || b.air || (b.av && b.av.root && !b.av.root.visible)) return;
    const D = Math.hypot(b.x - cam.x, b.z - cam.z);
    if (D > (Q ? 30 : 55) || b.y === undefined) return;
    const low = b.down || b.prone || b.stance === 'prone';
    under(b.x, b.y, b.z, low ? 1.1 : 1.0, low ? 2.0 : 1.0, b.yaw || 0, (Q ? 0.62 : 0.5) * Math.min(1, ((Q ? 30 : 55) - D) / 8));
  }
  function blobs() {
    bn = 0;
    if (G.state === 'play' || G.state === 'over') {
      for (const b of G.bots) person(b);
      for (const o of G.others) if (o.seen !== false) person(o);
      if (G.vehicles) for (const v of G.vehicles) if (Math.hypot(v.x - cam.x, v.z - cam.z) < 60) under(v.x, v.y, v.z, 2.9, 4.9, v.yaw || 0, 0.62);
    }
    blob.count = bn; blob.visible = bn > 0;
    if (bn) { blob.instanceMatrix.updateRange.count = bn * 16; blob.instanceMatrix.needsUpdate = true; bA.needsUpdate = true; }
  }

  /* ---- 맞았을 때 ---- 화면을 통째로 물들이지 않는다. 총알이 온 쪽의 화면 가장자리만 짙은 그늘과 가는 호박색 테로 잠깐 눌린다(위치가 방향을 말하므로 색을 몰라도 된다).
     체력이 낮으면 가장자리 전체가 숨 쉬듯 옅게 어두워진다. PC·터치 화면 전용이고 VR에서는 손목·호 표시가 대신한다 */
  const HU = { h0: { value: new THREE.Vector4() }, h1: { value: new THREE.Vector4() }, low: { value: 0 }, asp: { value: 1.7 }, amb: { value: new THREE.Color(1, 0.7, 0.25) } };
  let edge = null, hi = 0;
  const HT = [{ k: 0, a: 0, all: false }, { k: 0, a: 0, all: false }];
  G.hurtEdge = true;                                           // gun.js가 이 표시를 보고 화면 전체를 붉히던 막을 그리지 않는다
  function makeEdge() {
    const I = 0.42, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -I, -I, 0, I, -I, 0, I, I, 0, -I, I, 0]), 3));
    g.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
    edge = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({}, PRE, { depthTest: false, uniforms: HU,
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: ['varying vec2 vP; uniform vec4 h0, h1; uniform float low, asp;',
        'float side(vec4 h, vec2 q) { return h.z * mix(pow(max(dot(q, h.xy), 0.0), 2.5), 0.45, h.w); }',
        'void main() { vec2 a = abs(vP); float e = pow(pow(a.x, 5.0) + pow(a.y, 5.0), 0.2); vec2 q = normalize(vP * vec2(asp, 1.0)); float s = clamp(side(h0, q) + side(h1, q), 0.0, 1.0);',
        ' float w = 1.0 - 0.42 * s, dk = smoothstep(w, 1.08, e), a1 = dk * dk * (3.0 - 2.0 * dk) * s * 0.74, a2 = smoothstep(0.66, 1.12, e) * low;',
        ' vec3 c = mix(vec3(0.02, 0.015, 0.02), mix(vec3(0.62, 0.13, 0.05), vec3(0.16, 0.012, 0.014), smoothstep(0.1, 0.85, dk)), clamp(s * 2.0, 0.0, 1.0)); gl_FragColor = vec4(c, max(a1, a2)); }'].join('\n') })));
    edge.frustumCulled = false; edge.renderOrder = 950; edge.visible = false; G.scene.add(edge);
  }
  G.on('hurt', function (e) {
    if (!ready || !e) return;
    const by = e.by, storm = !by || by.isStorm || by.x === undefined || Math.hypot(by.x - P.hx, by.z - P.hz) < 0.4, o = HT[hi]; hi = 1 - hi;
    o.all = storm; o.k = storm ? 0.4 : 0.55 + 0.45 * Math.min(1, e.dmg / 45); o.a = storm ? 0 : Math.atan2(by.x - P.hx, by.z - P.hz);
    if (!storm) G.shake(0.1 + Math.min(0.25, e.dmg / 160));
  });
  function hurtEdge(dt, now) {
    const on = G.state === 'play' && !G.inVR && P.alive;
    for (let i = 0; i < 2; i++) {
      const o = HT[i], h = i ? HU.h1.value : HU.h0.value;
      o.k = on ? Math.max(0, o.k - dt * 1.5) : 0;
      /* 화면에서의 방향: 앞은 위, 오른쪽은 오른쪽 */
      const a = o.a - Math.atan2(P.fx, P.fz);
      h.set(-Math.sin(a), Math.cos(a), o.k > 0 ? Math.min(1, o.k * 1.3) : 0, o.all ? 1 : 0);
    }
    const hp = P.hp, lo = on && hp < 30 ? (1 - hp / 30) * 0.5 + 0.3 : 0;
    HU.low.value += (lo * (0.62 + 0.2 * Math.sin(now * 4.2)) - HU.low.value) * Math.min(1, dt * 6);
    HU.asp.value = G.camera.aspect || 1.7;
    edge.visible = !G.inVR && (HT[0].k > 0 || HT[1].k > 0 || HU.low.value > 0.01);
  }

  /* ---- 화면 흔들림 ---- k 0.05(스침)~1(코앞의 폭발). 그리기 직전에 카메라 행렬만 살짝 돌려서, 조준과 시선 값은 건드리지 않는다. VR에서는 하지 않는다 */
  let tr = 0, sT = 0;
  const eu = new THREE.Euler(), sm = new THREE.Matrix4();
  G.shake = function (k) {
    const o = G.opt.shake, s = o === undefined || o === true ? 1 : o === false ? 0 : +o;
    if (G.inVR || !(k > 0) || !s) return;
    tr = Math.min(1, Math.max(tr, k * s) + k * s * 0.25);
  };
  function onRender(r, sc, c) {
    if (tr <= 0 || c !== G.camera || r.xr.isPresenting) return;      // post.js는 여벌 화면에 먼저 그리므로, 그림판이 아니라 카메라로 본 장면인지를 가린다
    const a = tr * tr * 0.045 + tr * 0.004, t = sT * 34;
    eu.set((Math.sin(t) + Math.sin(t * 1.7 + 1)) * 0.5 * a, (Math.sin(t * 1.13 + 2) + Math.sin(t * 2.1)) * 0.4 * a, Math.sin(t * 0.83 + 4) * a * 0.8);
    c.matrixWorld.multiply(sm.makeRotationFromEuler(eu)); c.matrixWorldInverse.copy(c.matrixWorld).invert();
  }

  G.on('init', function () {
    makeMotes(); makeLeaves(); makeBlobs(); makeEdge(); ready = true;
    const prev = G.scene.onBeforeRender;
    G.scene.onBeforeRender = function (r, s, c, t) { if (prev) prev.call(this, r, s, c, t); onRender(r, s, c); };
    const ex0 = G.explode;                                     // boom.js가 스스로 G.shake를 부르는 판(G.boomShake가 있다)이면 여기서는 흔들지 않는다
    if (ex0) G.explode = function (x, y, z) { ex0(x, y, z); if (!G.boomShake) G.shake(G.clamp(3.2 / (Math.hypot(x - P.hx, y - P.hy, z - P.hz) + 3) - 0.04, 0, 0.8)); };
  });

  G.on('tick', function (dt, now, s) {
    if (!ready) return;
    const S = G.SKIES[G.skyIdx], A = G.weather, out = s === 'play' || s === 'over' || s === 'lobby', lv = Q && G.q ? G.q.level : 0;
    G.camera.getWorldPosition(cam);
    U.t.value = (U.t.value + dt) % 3600;
    /* 떠다니는 것은 날씨의 바람을 탄다. 재 폭풍 벽 앞에서는 벽 쪽 바람이 이긴다 */
    const W = U.off.value, wd = A ? A.wind * 2.6 + A.gust * 2.4 : 1.5, wx = A ? Math.cos(A.windA) : 0.94, wz = A ? Math.sin(A.windA) : 0.34, ash = Math.max(ashK, A ? A.ash * 0.95 : 0);
    W.x += dt * (wx * (0.5 + wd) * (1 - ashK) + 3.7 * ashK); W.y -= dt * (0.05 + 0.5 * ash); W.z += dt * (wz * (0.5 + wd) * (1 - ashK) + 1.15 * ashK);
    if (Math.abs(W.x) + Math.abs(W.z) > 9000) W.set(0, 0, 0);
    U.px.value = G.renderer.domElement.height * 0.8;
    if ((landT -= dt) <= 0) {                                  // 0.4초마다: 뭍 위인지, 폭풍 벽이 얼마나 가까운지
      landT = 0.4;
      const h = G.heightAt(cam.x, cam.z); U.gy.value = h; land = h > 2 && cam.y - h < 14 ? 1 : 0;
      const Zn = G.zone, out2 = s === 'play' && Zn && Zn.r > 0 ? Math.hypot(cam.x - Zn.cx, cam.z - Zn.cz) - Zn.r : -999;
      ashK = G.clamp((out2 + 130) / 110, 0, 1) * (cam.y - Math.max(0, h) < 60 ? 1 : 0.4);
    }
    const inR = s === 'play' && roofed(dt), wet = A ? A.rain > 0.1 : S.rain || S.drizzle, k = U.k.value, e = Math.min(1, dt * 1.5);
    k.x += ((out && !wet && cam.y < 80 ? (S.night ? 0 : S.sunI > 1.2 ? 0.55 + (A ? A.dust * 0.9 : 0) : 0.12) * (inR ? 1.5 : 1) : 0) - k.x) * e;
    k.y += ((out && !(inR && ash > ashK) ? ash * 0.85 : 0) - k.y) * e; k.z = S.night && land && !wet && !inR ? 1 : 0;
    U.leafK.value += ((out && land && !inR && lv < 2 ? (wet ? 0.3 : A ? Math.min(1, 0.45 + A.wind * 0.55) : 0.75) : 0) - U.leafK.value) * e;
    motes.visible = (k.x > 0.01 || k.y > 0.01 || k.z > 0) && lv < 3; leaves.visible = U.leafK.value > 0.02;
    blobs(); hurtEdge(dt, now);
    sT += dt; tr = G.inVR ? 0 : Math.max(0, tr - dt * 1.9);
  });
  let rf = false;
  function roofed(dt) { if ((roofT -= dt) <= 0) { roofT = 0.3; const kb = G.hitBox; rf = G.rayBoxes(cam.x, cam.y + 0.1, cam.z, 0.001, 1, 0.001, 9) < 9; G.hitBox = kb; } return rf; }
})();
