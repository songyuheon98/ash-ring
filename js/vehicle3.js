/* 잿빛 고리 · vehicle3 — 탈것(3/3): 피해와 폭발, 치임, 연기·불·먼지·전조등, 소리, 봇 운전, 멀티플레이 */
(function () {
  'use strict';
  const G = window.G, P = () => G.player, VEH = G.VEHBY, BOOMBY = { name: '차량 폭발', isVeh: true }, rnd = Math.random;
  const netOn = () => { const N = G.net; return !!(N && N.on && N.live && !G.solo && (N.inMatch || N.isHost)); };
  /* 이 차의 폭발·상태를 정하는 쪽: 모는 사람, 아니면 방장 */
  const mine = (v) => !netOn() || v.driver === P() || (!(v.driver && v.driver.isRemote) && G.net.isHost);
  /* 부딪힘의 피해를 셈하고 알리는 쪽은 한 사람뿐이어야 한다: 모는 사람, 빈 차는 방금 내렸거나 민 사람, 아니면 방장 */
  G.vehOwn = (v) => !netOn() || v.driver === P() || (v.driver ? !!v.driver.isBot && G.net.isHost : G.now - v.ownT < 12 || (G.net.isHost && G.now - v.relT > 12));
  const say = (G.vehSay = (o) => { if (netOn()) { o.t = 'vh'; G.net.send(o); } });

  /* ---- 입자 ---- 몽글몽글한 그림을 카메라 쪽으로 세운 판(깊이는 조금 당겨 땅에 잘린 금이 보이지 않게 한다). 연기·먼지(보통 섞기)와 불꽃(더하기) 두 벌, 그리기 두 번 */
  let puffTex = null;
  function lumpy() {                                         // 몽글몽글한 연기 덩어리 그림: 작은 동그라미 여럿을 겹친다
    if (puffTex) return puffTex;
    const c = document.createElement('canvas'), g = c.getContext('2d'), R = G.mulberry(4411); c.width = c.height = 128;
    for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 34, q = 11 + R() * 15, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, w = g.createRadialGradient(x, y, 0, x, y, q); w.addColorStop(0, 'rgba(255,255,255,' + (0.2 + R() * 0.2) + ')'); w.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = w; g.fillRect(0, 0, 128, 128); }
    return (puffTex = new THREE.CanvasTexture(c));
  }
  function pool(n, add) {
    const g = new THREE.InstancedBufferGeometry(), at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const S = { n: n, i: 0, live: 0, ip: at('ip'), ic: at('ic'), p: [] };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]),
      vertexShader: '#include <common>\n#include <fog_pars_vertex>\nattribute vec4 ip; attribute vec4 ic; varying vec4 vc; varying vec2 vu; varying float vh;\nvoid main() { vc = ic; vh = position.y; vu = position.xy * 0.5 + 0.5; float r = fract(ip.x * 7.31 + ic.a * 0.4) * 6.28, c = cos(r), s = sin(r); vec4 mvPosition = viewMatrix * vec4(ip.xyz, 1.0); vu = mat2(c, s, -s, c) * (vu - 0.5) * 0.72 + 0.5; mvPosition.xy += position.xy * ip.w; gl_Position = projectionMatrix * mvPosition; vec4 q = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + min(ip.w * 0.8, -mvPosition.z * 0.5), 1.0); if (mvPosition.z < -0.2) gl_Position.z = q.z / q.w * gl_Position.w;\n#include <fog_vertex>\n}',
      fragmentShader: '#include <common>\n#include <fog_pars_fragment>\nuniform sampler2D map; varying vec4 vc; varying vec2 vu; varying float vh;\nvoid main() { float t = texture2D(map, vu).a, a = t * vc.a; if (a < 0.004) discard; gl_FragColor = vec4(vc.rgb * ' + (add ? 'mix(vec3(1.0, 0.42, 0.22), vec3(1.25, 1.2, 1.1), t * t)' : '(0.72 + 0.5 * smoothstep(-0.8, 0.8, vh + t * 0.5))') + ', a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n' + (add ? '' : '#include <fog_fragment>\n') + '}' });
    m.uniforms.map.value = lumpy();
    for (let i = 0; i < n; i++) S.p.push({ t: 0, T: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 0, s1: 0, r: 0, g: 0, b: 0, a: 0, drag: 1 });
    S.m = new THREE.Mesh(g, m); S.m.frustumCulled = false; S.m.renderOrder = add ? 6 : 4; S.m.visible = false; g.instanceCount = 0; G.scene.add(S.m);
    return S;
  }
  let SM = null, FR = null;
  function emit(S, x, y, z, vx, vy, vz, T, s0, s1, r, g, b, a, drag) {
    if (!S) return;
    const q = S.p[S.i]; S.i = (S.i + 1) % S.n;
    q.t = q.T = T; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.s0 = s0; q.s1 = s1; q.r = r; q.g = g; q.b = b; q.a = a; q.drag = drag === undefined ? 1.2 : drag;
  }
  function flow(S, dt, fire) {
    let n = 0;
    const A = S.ip.array, B = S.ic.array;
    for (let i = 0; i < S.n; i++) {
      const q = S.p[i];
      if (q.t <= 0) continue;
      q.t -= dt;
      if (q.t <= 0) continue;
      const k = 1 - q.t / q.T, d = Math.max(0, 1 - q.drag * dt), j = n++ * 4, f = Math.min(1, k * 8) * (1 - k) * (fire ? 1 : 1.15);
      q.vx *= d; q.vz *= d; q.vy *= d; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      A[j] = q.x; A[j + 1] = q.y; A[j + 2] = q.z; A[j + 3] = q.s0 + (q.s1 - q.s0) * Math.sqrt(k);
      const e = fire ? 1 - k * 0.75 : 1; B[j] = q.r; B[j + 1] = q.g * e; B[j + 2] = q.b * e * e; B[j + 3] = Math.min(1, q.a * f);
    }
    S.m.geometry.instanceCount = n; S.m.visible = n > 0;
    if (n) S.ip.needsUpdate = S.ic.needsUpdate = true;
  }

  /* 바퀴 미끄러진 자국: 풀밭에도 남는 짙은 띠 한 벌(고무·뒤집힌 흙) */
  let skM = null, skI = 0;
  const NSK = G.isQuest ? 90 : 220, dm = new THREE.Object3D();
  function skid(x, z, yaw, len, w) {
    if (!skM) return;
    const ex = Math.sin(yaw) * len / 2, ez = Math.cos(yaw) * len / 2, a = G.heightAt(x + ex, z + ez), b = G.heightAt(x - ex, z - ez);
    dm.rotation.order = 'YXZ'; dm.position.set(x, Math.max((a + b) / 2, G.heightAt(x, z)) + 0.03, z); dm.rotation.set(-Math.atan2(a - b, len), yaw, 0); dm.scale.set(w, 1, len); dm.updateMatrix();
    skM.setMatrixAt(skI, dm.matrix); skI = (skI + 1) % NSK; skM.count = Math.min(NSK, skM.count + 1); skM.instanceMatrix.needsUpdate = true;
  }

  /* 전조등이 앞땅을 비추는 빛: 꼭짓점 색으로 옅어지는 더하기 메시 하나. 날이 어두울수록 또렷하다 */
  let beam = null;
  const BM = new THREE.Matrix4(), BE = new THREE.Euler(0, 0, 0, 'YXZ'), BQ = new THREE.Quaternion(), BV = new THREE.Vector3();
  function beamGeo() {
    const pos = [], col = [], tri = (a, b, c) => { for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); col.push(1, 0.87, 0.62, v[3]); } };      // 옅어짐은 투명도로: 검정으로 옅게 하면 색 보정이 검정을 띄워 네모난 테가 보인다
    const NX = 14, NZ = 12, f = (i, j) => { const u = i / NX * 2 - 1, v = j / NZ, z = 2.6 + v * 26, w = 1.3 + v * 7.5; const q = G.smooth(Math.max(0, 1 - Math.abs(u))); return [u * w, 0.09 + v * 0.12, z, 0.62 * q * G.smooth(Math.min(1, v * 3.5)) * Math.pow(1 - v, 1.15)]; };
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { tri(f(i, j), f(i, j + 1), f(i + 1, j)); tri(f(i + 1, j), f(i, j + 1), f(i + 1, j + 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    return g;
  }
  G.vehDark = () => { const S = G.SKIES[G.skyIdx]; return (G.skyIdx !== 0 && (!S || S.sunI < 2.2)) || (G.stormK || 0) > 0.2; };

  G.on('init', () => {
    SM = pool(G.isQuest ? 80 : 190, false); FR = pool(G.isQuest ? 44 : 130, true);
    const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
    skM = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ color: 0x1c1712, transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), NSK);
    skM.count = 0; skM.frustumCulled = false; skM.renderOrder = 1; G.scene.add(skM);
    beam = new THREE.InstancedMesh(beamGeo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }), Math.max(1, G.vehicles.length));
    beam.count = 0; beam.frustumCulled = false; beam.renderOrder = 3; G.scene.add(beam);
    hookShots(); roads();
    /* VR 운전: 지도 든 손 방아쇠 손브레이크, 그립 자리 바꾸기, 스틱 누르기 경적(xr.js의 단추 가로채기 자리를 쓴다) */
    if (G.xrTake) G.xrTake.push((dt, I) => {
      const v = P().vehicle;
      if (!v || G.state !== 'play') { if (G.handbrake) G.handbrake = false; return; }
      G.handbrake = !!I.now.lt;
      if (I.now.lt) I.use.lt = true;
      if (I.now.lg) { if (I.hit('lg')) G.vehSeatNext(); I.use.lg = true; }
      if (I.now.ls) { if (I.hit('ls')) G.vehHorn(v); I.use.ls = true; }
    });
  });
  G.vehReset = function () {
    if (skM) { skM.count = 0; skI = 0; }
    for (const S of [SM, FR]) if (S) for (const q of S.p) q.t = 0;
    for (const b of G.bots || []) { if (b.g && b.wheel) b.g.rotation.x = b.g.rotation.z = 0; b.wheel = null; b.carWant = null; }
    lastBoom.t = -9;
  };

  /* 달릴 때의 흔적(vehicle.js의 placeVehicle이 부른다): 흙먼지, 바퀴 자국, 미끄러진 자국 */
  G.vehTracks = function (v, dt) {
    const sp = Math.abs(v.speed), K = v.K, h = G.heightAt(v.x, v.z), grd = !v.air && v.y < h + 0.45 && h > 0;
    if (sp > 0.8 && grd && v.near) {
      const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), T = v.trk || (v.trk = [null, null]), sl = v.slip > 1.4;
      for (let j = 0; j < (K.wx ? 2 : 1); j++) {
        const s = K.wx ? (j ? -K.wx : K.wx) : 0, wx = v.x + sn * K.wr + cs * s, wz = v.z + cs * K.wr - sn * s, p = T[j];
        if (!p) { T[j] = { x: wx, z: wz }; continue; }
        const dx = wx - p.x, dz = wz - p.z, dl = Math.hypot(dx, dz);
        if (dl > 3) { p.x = wx; p.z = wz; continue; }          // 멀리 옮겨졌다: 잇지 않는다
        if (dl < (sl ? 0.7 : 1.2)) continue;
        const mx = (p.x + wx) / 2, mz = (p.z + wz) / 2, a = Math.atan2(dx, dz);
        if (sl) skid(mx, mz, a, dl + 0.02, K.ww * 0.85); else if (G.tireMark) G.tireMark(mx, mz, a, dl + 0.1);
        p.x = wx; p.z = wz;
      }
    } else if (v.trk) v.trk[0] = v.trk[1] = null;
    if ((sp > 4 || (v.slip > 1.4 && sp > 1)) && grd && (v.dustT = (v.dustT || 0) + (sp + v.slip * 3) * dt) > (G.isQuest ? 3.4 : 1.7)) {
      v.dustT = 0; v.dustS = -(v.dustS || 1);
      const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), s = K.wx * v.dustS, x = v.x + sn * (K.wr - 0.25) + cs * s, z = v.z + cs * (K.wr - 0.25) - sn * s, c = G.groundRGB(x, z, h, 0), wet = G.wetK && G.wetK.value > 0, q = Math.min(1, sp / 16) + Math.min(0.6, v.slip * 0.12);
      if (wet) emit(SM, x, v.y + 0.25, z, sn * v.speed * 0.25, 1.2, cs * v.speed * 0.25, 0.55, 0.15, 0.6 + q * 0.4, 0.45, 0.49, 0.52, 0.3 * q, 1);
      else emit(SM, x, v.y + 0.25, z, sn * v.speed * 0.22 + rnd() - 0.5, 0.5 + rnd() * 0.5, cs * v.speed * 0.22 + rnd() - 0.5, 1.1 + rnd() * 0.7, 0.25, 1.1 + q * 1.4, G.lin(0.6 + c[0] * 0.22), G.lin(0.52 + c[1] * 0.16), G.lin(0.41 + c[2] * 0.12), 0.42 * q, 1.4);
    }
    if (v.slip > 2.2 && sp > 4 && grd && v.near && G.now - (v.skAt || 0) > 0.16) { v.skAt = G.now; G.vehSnd('skid', Math.hypot(v.x - P().hx, v.z - P().hz), G.panTo(v.x, v.z), Math.min(1, v.slip / 6)); }
  };
  G.vehSplash = function (v, dt) {
    if ((v.splT = (v.splT || 0) - dt) > 0) return;
    v.splT = 0.05;
    for (const s of [1, -1]) { const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), a = s * v.K.wide; emit(SM, v.x + sn * v.K.wf + cs * a, 0.15, v.z + cs * v.K.wf - sn * a, cs * s * 2.6 + sn * v.speed * 0.4, 2.6 + rnd() * 1.4, -sn * s * 2.6 + cs * v.speed * 0.4, 0.7, 0.2, 0.9, 0.62, 0.68, 0.7, 0.5, 1.6); }
  };
  G.vehLand = function (v, im) {
    const c = G.groundRGB(v.x, v.z, G.heightAt(v.x, v.z), 0);
    for (let i = 0; i < 6; i++) { const a = rnd() * 6.28; emit(SM, v.x + Math.cos(a), v.y + 0.2, v.z + Math.sin(a), Math.cos(a) * 2.4, 0.5, Math.sin(a) * 2.4, 1, 0.3, 1.5, G.lin(0.6 + c[0] * 0.22), G.lin(0.52 + c[1] * 0.16), G.lin(0.41 + c[2] * 0.12), 0.4, 2); }
    G.vehSnd('land', Math.hypot(v.x - P().hx, v.z - P().hz), G.panTo(v.x, v.z), Math.min(1, im / 10));
    if (P().vehicle === v && G.haptic) { G.haptic('left', Math.min(1, im / 9), 90); G.haptic('right', Math.min(1, im / 9), 90); }
  };
  G.vehSparks = function (v, im) {
    const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), f = v.speed >= 0 ? v.K.half : -v.K.half;
    if (v.camD < 90) G.puff(v.x + sn * f, v.y + 0.6, v.z + cs * f, 1, 0.75, 0.35, Math.min(14, 4 + im), 4.5);
  };

  /* ---- 소리 ---- 소리 파일(audio.js)에 같은 이름이 있으면 그것을, 없으면 여기서 짧게 만든다. 소리 끔 설정은 A.master를 지나므로 그대로 지켜진다 */
  function noise(dur, type, f0, f1, vol, pan) {
    const A = G.audio, c = A.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A.noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = type === 'bandpass' ? 2.2 : 0.7;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); out(g, pan); s.start(t, rnd() * 0.3, dur + 0.05);
  }
  function tone(type, f0, f1, dur, vol, pan, hold) {
    const c = G.audio.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); if (hold) g.gain.setValueAtTime(vol, t + hold); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); out(g, pan); o.start(t); o.stop(t + dur + 0.02);
  }
  function out(n, pan) { const A = G.audio; if (pan && A.ctx.createStereoPanner) { const p = A.ctx.createStereoPanner(); p.pan.value = G.clamp(pan, -1, 1); n.connect(p); p.connect(A.master); } else n.connect(A.master); }
  G.vehSnd = function (type, dist, pan, k) {
    const A = G.audio;
    if (!A || !A.ctx || !A.master || !A.noise || dist > 260) return;
    if (A.vehSound) { A.vehSound(type, dist, pan, k); return; }
    const q = k / (1 + dist * 0.06);
    if (type === 'crash') { noise(0.35, 'lowpass', 2600, 240, 0.75 * q, pan); noise(0.5, 'bandpass', 3400, 1500, 0.28 * q, pan); tone('triangle', 130, 45, 0.28, 0.55 * q, pan); }
    else if (type === 'land') { noise(0.22, 'lowpass', 700, 120, 0.6 * q, pan); tone('sine', 90, 42, 0.2, 0.45 * q, pan); }
    else if (type === 'door') { noise(0.09, 'lowpass', 1500, 300, 0.35 * q, pan); tone('triangle', 160, 70, 0.1, 0.22 * q, pan); }
    else if (type === 'skid') noise(0.24, 'bandpass', 950, 620, 0.26 * q, pan);
    else if (type === 'flat') { noise(0.12, 'highpass', 900, 500, 0.6 * q, pan); noise(1.1, 'bandpass', 5200, 1800, 0.22 * q, pan); }
    else if (type === 'horn') { tone('square', 392, 388, 0.55, 0.1 * q, pan, 0.45); tone('square', 494, 489, 0.55, 0.08 * q, pan, 0.45); }
    else if (type === 'hit') { noise(0.06, 'bandpass', 3800, 1900, 0.5 * q, pan); tone('square', 1250, 700, 0.05, 0.07 * q, pan); }
    else if (type === 'fire') noise(0.9, 'lowpass', 500, 900, 0.4 * q, pan);
  };
  /* 경적: 근처의 상대가 돌아본다 */
  G.vehHorn = function (v, quiet) {
    if (!v || v.dead || G.now - (v.hornAt || -9) < 0.5) return;
    v.hornAt = G.now;
    G.vehSnd('horn', P().vehicle === v ? 2 : Math.hypot(v.x - P().hx, v.z - P().hz), P().vehicle === v ? 0 : G.panTo(v.x, v.z), 1);
    if (!quiet) say({ h: v.id });
    if (!G.puppet() && v.driver) for (const b of G.bots) if (b.alive && !b.target && !G.mate(b, v.driver) && Math.hypot(b.x - v.x, b.z - v.z) < 70) { b.alertBy = v.driver; b.alertT = 3; }
  };
  let eng = null;
  function engines() {                                       // 엔진 소리: 내가 탄 차, 아니면 가장 가까이서 달리는 차 하나
    const A = G.audio;
    if (!A || !A.vehicle) return;
    let v = P().vehicle, d = 0;
    if (!v) { d = 130; for (const o of G.vehicles) if (o.engine && !o.dead && (o.driver || o.speed)) { const q = Math.hypot(o.x - P().hx, o.z - P().hz); if (q < d) { d = q; v = o; } } }
    if (v && (v.dead || v.fuel <= 0 || G.state !== 'play')) v = null;
    if (v) { A.vehicle(v.kind, true, v.speed, d); eng = v; } else if (eng) { A.vehicle(eng.kind, false, 0, 0); eng = null; }
  }

  /* ---- 피해 ---- */
  /* 차체를 dmg만큼 상하게 한다. by: 쏜 쪽(없으면 부딪힘). quiet: 남에게 알리지 않는다(저마다 같은 것을 셈한다) */
  G.hurtVehicle = function (v, dmg, by, quiet) {
    if (!v || v.dead || !(dmg > 0) || G.state === 'room') return 0;
    if (by && by !== VEH) { v.hurtBy = by; v.hurtAt = G.now; }
    v.hp = Math.max(0, v.hp - dmg / v.K.hp);
    if (v.hp <= 0.12 && !v.fire) {                           // 불이 붙는다: 잠시 뒤 폭발한다. 한 번에 크게 상하면 그만큼 빨리 터진다
      v.fire = v.hp <= 0 && dmg > v.K.hp * 0.45 ? 1.1 : v.hp <= 0 ? 3.2 : 6; v.fireMax = v.fire;
      if (P().vehicle === v) { G.feed('차에 불이 붙었다 · 곧 폭발한다, 내려라', 'zone'); if (G.haptic) { G.haptic('left', 1, 300); G.haptic('right', 1, 300); } }
      G.vehSnd('fire', Math.hypot(v.x - P().hx, v.z - P().hz), G.panTo(v.x, v.z), 1);
    }
    if (v.hp <= 0 && v.fire > 2.4) v.fire = 2.4;            // 타는 차를 더 쏘면 더 빨리 터진다
    if (!quiet) say({ d: [v.id, Math.round(dmg), -1] });
    return dmg;
  };
  function flat(v, i, quiet) {
    if (v.dead || v.tires & (1 << i)) return;
    v.tires |= 1 << i;
    const w = v.wheels[i], sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), x = v.x + cs * w.x + sn * w.z, z = v.z - sn * w.x + cs * w.z;
    G.puff(x, v.y + 0.3, z, 0.7, 0.7, 0.68, 8, 3); v.rv += (w.x > 0 ? 1 : -1) * Math.min(1.2, Math.abs(v.speed) * 0.05);
    G.vehSnd('flat', Math.hypot(x - P().hx, z - P().hz), G.panTo(x, z), 1);
    if (P().vehicle === v) G.feed('바퀴가 터졌다', 'dead');
    if (!quiet) say({ d: [v.id, 0, i] });
  }
  G.burstTire = flat;
  /* 차에 탄 사람 모두에게 피해. 멀리 있는 사람에게는 알림으로 보낸다 */
  G.vehOccupants = function (v, dmg, by, how, all) {
    if (P().vehicle === v) { if (all) G.vehGetOff(v); G.hurtPlayer(dmg, by, how, all ? 'blast' : 'limb', true); }
    if (!G.puppet()) for (const b of G.bots) if (b.ride === v && b.alive) G.hurtBot(b, all ? dmg : dmg * 0.8, by, all ? 'blast' : 'limb', true);
    if (!all && netOn()) for (const s of v.seats) if (s && s.isRemote && s.alive) G.net.send({ t: 'hit', to: s.id, dmg: Math.round(dmg), z: 'limb', bn: by.name, bx: v.x, bz: v.z });
  };
  /* 폭발: 탄 사람은 거의 죽고, 둘레 7 m가 다친다. 사람마다 자기 몸을, 방장이 봇을 셈한다 */
  function explode(v) {
    if (v.dead) return;
    const by = v.hurtBy && G.now - v.hurtAt < 20 ? v.hurtBy : BOOMBY, x = v.x, y = v.y + 0.5, z = v.z, R = 7.5;
    v.dead = true; v.hp = 0; v.fire = 0; v.engine = false; v.deadT = 0; v.tires = v.K.wx ? 15 : 3; v.speed = v.lat = 0;
    for (const b of G.bots) b.inBoom = b.ride === v; const meIn = P().vehicle === v;
    G.vehOccupants(v, 190, by, '차량 폭발', true);
    for (const b of G.bots) if (b.ride === v) G.botLeave(b);
    if (P().vehicle === v) G.vehGetOff(v);
    v.driver = null;
    lastBoom.skip = v; G.explode(x, y, z); lastBoom.skip = null;
    const at = (tx, ty, tz) => { const d = Math.hypot(tx - x, ty - y, tz - z); return d < R && G.los(x, y + 1.1, z, tx, ty, tz) ? 125 * Math.pow(1 - d / R, 1.2) : 0; };
    if (!G.puppet()) for (const b of G.bots) { if (!b.alive || b.hide || b.inBoom) continue; const k = at(b.x, b.y + 1, b.z); if (k > 1) G.hurtBot(b, k, by, 'blast'); }
    if (P().alive && !meIn && G.state === 'play') { const k = at(P().hx, P().y + 1, P().hz); if (k > 1) G.hurtPlayer(k, by === P() ? BOOMBY : by, '차량 폭발', 'blast'); }
    for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, s = 2 + rnd() * 5; emit(FR, x, y, z, Math.cos(a) * s, 2 + rnd() * 5, Math.sin(a) * s, 0.5 + rnd() * 0.5, 0.6, 2.2, 1.6, 0.8, 0.25, 0.9, 1.6); }
    v.burn = 1; v.vy = 5; v.air = true; v.y += 0.1; v.rv = (rnd() - 0.5) * 2.4; v.bpv = (rnd() - 0.5) * 4; v.brv = (rnd() - 0.5) * 5; v.stopT = 0;      // 껍데기가 튀어 올랐다가 떨어진다
    if (mine(v)) say({ b: v.id });
  }
  G.boomVehicle = explode;

  /* 폭발에 휘말린 차들. 한 폭발은 한 번만 셈한다(G.explode를 감싼 것과 던지는 무기 쪽의 부름이 겹친다): 나중 부름은 누가 했는지만 적는다 */
  const lastBoom = { t: -9, x: 0, z: 0, skip: null };
  G.boomVehicles = function (x, y, z, r, dmg, by) {
    const again = G.now - lastBoom.t < 0.25 && Math.hypot(x - lastBoom.x, z - lastBoom.z) < 1.2;
    if (!again) { lastBoom.t = G.now; lastBoom.x = x; lastBoom.z = z; }
    for (const v of G.vehicles) {
      const d = Math.max(0, Math.hypot(v.x - x, v.y + 0.6 - y, v.z - z) - 1.1);
      if (v.dead || d > r || v === lastBoom.skip) continue;
      if (by) { v.hurtBy = by; v.hurtAt = G.now; }
      if (again) continue;
      const k = Math.pow(1 - d / r, 1.1), l = Math.hypot(v.x - x, v.z - z) || 1, a = ((v.x - x) / l) * k * 3.4 / v.K.mass, b = ((v.z - z) / l) * k * 3.4 / v.K.mass, sn = Math.sin(v.yaw), cs = Math.cos(v.yaw);
      G.hurtVehicle(v, dmg * k * 3.4, by, true);
      v.speed += a * sn + b * cs; v.lat += a * cs - b * sn; v.brv += (rnd() - 0.5) * k * 5; v.hvv += k * 2; v.stopT = 0;
      if (k > 0.62) flat(v, (rnd() * v.wheels.length) | 0, true);
    }
  };

  /* 광선이 맞히는 차: 차체 상자(차 기준)와 바퀴. skip: 빼고 볼 차(내가 탄 차). 결과는 재사용한다 */
  const RH = { t: 0, v: null, tire: -1 };
  G.rayVehicles = function (ox, oy, oz, dx, dy, dz, range, skip) {
    let best = range, hv = null, tire = -1;
    for (const v of G.vehicles) {
      if (v === skip) continue;
      const cx = v.x - ox, cy = v.y + 0.8 - oy, cz = v.z - oz, al = cx * dx + cy * dy + cz * dz;
      if (al < -3 || al > best + 3 || cx * cx + cy * cy + cz * cz - al * al > 8) continue;
      const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), lx = -cx * cs + cz * sn, lz = -cx * sn - cz * cs, ly = oy - v.y, ex = dx * cs - dz * sn, ez = dx * sn + dz * cs;
      for (const h of v.K.hull) { const t = G.rayAABB(lx, ly, lz, ex, dy, ez, h[0], h[1], h[2], h[3], h[4], h[5]); if (t < best) { best = t; hv = v; tire = -1; } }
      for (let i = 0; i < v.wheels.length; i++) { const w = v.wheels[i], r = v.K.r, k = v.K.ww / 2 + 0.03, t = G.rayAABB(lx, ly, lz, ex, dy, ez, w.x - k, 0, w.z - r * 0.85, w.x + k, r * 1.85, w.z + r * 0.85); if (t < best) { best = t; hv = v; tire = i; } }
    }
    if (!hv) return null;
    RH.t = best; RH.v = hv; RH.tire = tire;
    return RH;
  };

  /* 총알과 차: 다른 파일을 고치지 않으려고 두 함수를 감싼다. G.hitscan은 차체에서 멈추고(차체 위로 나온 사람은 맞는다), 쏠 때마다 불리는 G.glassHit에서 차의 피해를 셈한다 */
  function hookShots() {
    const scan0 = G.hitscan, glass0 = G.glassHit, imp0 = G.impact, dec0 = G.decal, boom0 = G.explode, leave0 = G.botLeave, mate0 = G.mate, L = { ox: 0, oy: 0, oz: 0, t: 0, v: null, tire: -1, at: -1 }, S = { x: 0, y: -999, z: 0, at: -1 };
    const near = (x, y, z) => S.at === G.now && Math.abs(x - S.x) + Math.abs(y - S.y) + Math.abs(z - S.z) < 0.3;
    G.hitscan = function (ox, oy, oz, dx, dy, dz, range, ignore) {
      if (G.state === 'room') return scan0(ox, oy, oz, dx, dy, dz, range, ignore);
      for (const v of G.vehicles) { v.box.k0 = v.box.y0; v.box.k1 = v.box.y1; v.box.y0 = v.box.y1 = -999; }        // 네모난 자리 대신 차체 모양으로 본다
      const h = scan0(ox, oy, oz, dx, dy, dz, range, ignore);
      for (const v of G.vehicles) { v.box.y0 = v.box.k0; v.box.y1 = v.box.k1; }
      const r = G.rayVehicles(ox, oy, oz, dx, dy, dz, Math.min(h.t, range), P().vehicle);
      L.v = null;
      if (r) { L.ox = ox; L.oy = oy; L.oz = oz; L.t = r.t; L.v = r.v; L.tire = r.tire; L.at = G.now; h.t = r.t; h.bot = null; h.head = false; h.zone = 'body'; }
      return h;
    };
    G.glassHit = function (ox, oy, oz, dx, dy, dz, tmax) {
      const res = glass0(ox, oy, oz, dx, dy, dz, tmax);
      if (G.state === 'room' || G.tracing) return res;      // 내 탄은 shoot.js가 차에 맞은 것까지 셈한다
      let v = null, t = 0, tire = -1, by = P(), W = null;
      if (L.v && L.at === G.now && L.ox === ox && L.oy === oy && L.oz === oz) { v = L.v; t = L.t; tire = L.tire; L.v = null; W = (G.WEAPONS[by.weapons[by.cur]] || {}).slot === 'melee' ? null : G.wstat ? G.wstat(by.weapons[by.cur]) : G.WEAPONS[by.weapons[by.cur]]; }
      else if (Math.abs(ox - by.hx) + Math.abs(oz - by.hz) > 1.5 || by.vehicle) {                             // 봇이 쏜 탄
        by = null;
        for (const b of G.bots) if (b.alive && Math.abs(b.x - ox) < 1.1 && Math.abs(b.z - oz) < 1.1 && Math.abs(b.y + 1.2 - oy) < 1.2) { by = b; break; }
        if (!by) return res;
        const r = G.rayVehicles(ox, oy, oz, dx, dy, dz, tmax, by.ride);
        if (r) { v = r.v; t = r.t; tire = r.tire; W = G.WEAPONS[by.weapon]; }
      }
      if (!v || !W) return res;
      const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t, me = by.isPlayer, dmg = (W.dmg || 20) * (me ? 1 : 0.6);
      S.x = x; S.y = y; S.z = z; S.at = G.now;
      if (v.camD < 160) { G.puff(x, y, z, 1, 0.8, 0.4, 5, 3.4); G.vehSnd('hit', Math.hypot(x - P().hx, z - P().hz), G.panTo(x, z), 1); }
      if (v.dead) return res;
      if (tire >= 0 && rnd() < dmg / 34) flat(v, tire);
      else if (G.hurtVehicle(v, dmg * (tire >= 0 ? 0.4 : 1), by) && me) { G.hitMarkT = 0.12; G.hitHead = false; }
      return res;
    };
    G.impact = function (x, y, z, a, b, c, d) { if (near(x, y, z)) return; return imp0(x, y, z, a, b, c, d); };
    G.decal = function (x, y, z, s) { if (near(x, y, z)) return; return dec0(x, y, z, s); };            // 움직이는 차에 탄흔을 붙이면 허공에 남는다
    G.explode = function (x, y, z, a, b) { const r = boom0(x, y, z, a, b); if (G.state !== 'room') G.boomVehicles(x, y, z, 6.5, 115, null); return r; };
    /* 핸들을 잡은 봇은 스스로를 같은 편으로 친다: botai.js의 ride()가 '모는 사람이 같은 분대인가'를 보기 때문이다 */
    G.mate = (a, b) => (a === b ? !!(a && a.wheel) : mate0(a, b));
    G.botLeave = function (b) {
      const v = b.ride, i = b.seat;
      leave0(b);
      if (b.g) b.g.rotation.x = b.g.rotation.z = 0;
      if (!v) return;
      if (b.wheel === v || v.driver === b) { if (v.driver === b) v.driver = null; b.wheel = null; v.seats[0] = 1; v.ai = null; v.thr = 0; }
      if (i === 3) v.seats[3] = 1;
    };
  }

  /* 달리는 차에 치인 상대. 빠를수록, 무거운 차일수록 크게 다친다. 한 번 치이면 0.8초 동안은 다시 치이지 않는다 */
  G.vehRunOver = function (v, sn, cs) {
    if (v.dead || v.remote || G.state === 'room') return;
    const by = v.driver || VEH, K = v.K, sp = Math.abs(v.speed), dir = v.speed >= 0 ? 1 : -1, dmg = 0.6 * Math.pow(sp - 2, 2) * (0.6 + 0.4 * K.mass);
    const hit = (x, y, z) => {
      const dx = x - v.x, dz = z - v.z;
      if (dx * dx + dz * dz > 9 || Math.abs(y - v.y) > 1.5) return false;
      const lx = dx * cs - dz * sn, lz = (dx * sn + dz * cs) * dir;
      return Math.abs(lx) < K.wide + 0.28 && lz > -K.half * 0.5 && lz < K.half + 0.45;
    };
    const bump = (x, y, z) => { v.speed *= 1 - 0.1 / Math.max(0.4, K.mass); G.puff(x, y + 0.9, z, 0.75, 0.6, 0.5, 8, 3); G.vehSnd('land', Math.hypot(x - P().hx, z - P().hz), G.panTo(x, z), 0.9); };
    const me = by === P();
    if (me || !G.puppet()) for (const b of G.bots) {
      if (!b.alive || b.hide || b.ride || b === by || G.now - (b.carHit || -9) < 0.8 || (by.team !== undefined && G.mate(b, by)) || !hit(b.x, b.y, b.z)) continue;
      b.carHit = G.now; bump(b.x, b.y, b.z);
      const d0 = P().dealt;
      if (me) { G.applyHit(b, dmg, 'body'); P().dealt = d0 + G.hitInfo.dmg; if (G.damageNumber) G.damageNumber(b.x, b.y + 1.6, b.z, G.hitInfo.dmg, false); G.hitMarkT = 0.15; } else G.hurtBot(b, dmg, by, 'body');
      if (b.alive) { b.x += (rnd() - 0.5) * 0.6 + sn * dir * 0.5; b.z += (rnd() - 0.5) * 0.6 + cs * dir * 0.5; }
    }
    if (by !== VEH) for (const q of G.others) {              // 빈 차가 구르다 친 사람은 저마다 제 몸만 셈한다
      if (!q.alive || !q.seen || q.veh >= 0 || q === by || G.now - (q.carHit || -9) < 0.8 || (by.team !== undefined && G.mate(q, by)) || !hit(q.x, q.y, q.z)) continue;
      q.carHit = G.now; bump(q.x, q.y, q.z);
      if (me) G.applyHit(q, dmg, 'body'); else G.net.send({ t: 'hit', to: q.id, dmg: Math.round(dmg * 0.7), z: 'body', bn: by.name, bx: v.x, bz: v.z });
    }
    if (!me && P().alive && !P().vehicle && G.state === 'play' && G.now - (P().carHit || -9) > 0.8 && !(by.team !== undefined && G.mate(by, P())) && hit(P().hx, P().y, P().hz)) {
      P().carHit = G.now; bump(P().hx, P().y, P().hz); G.hurtPlayer(dmg * 0.7, by, '차량', 'body');
      if (P().alive && !G.inVR) { P().vx = sn * v.speed * 0.8; P().vz = cs * v.speed * 0.8; P().vy = 3; P().air = true; }
    }
  };

  /* 차의 건강: 연기 → 검은 연기와 불 → 폭발. 터진 뒤에는 껍데기가 한동안 탄다 */
  G.vehHealth = function (v, dt) {
    const show = v.camD < (G.isQuest ? 110 : 260), K = v.K;
    if (v.fire > 0 && !v.dead) {
      v.fire -= dt; v.burn = Math.min(0.75, v.burn + dt * 0.14);
      if (v.fire <= 0) {                                      // 정하는 쪽이 터뜨린다. 알림이 안 오면 1.6초 뒤에 스스로 터진다
        if (mine(v) || (v.lateT = (v.lateT || 0) + dt) > 1.6) { explode(v); return; }
        v.fire = 0.001;
      }
    }
    if (v.dead) v.deadT = (v.deadT || 0) + dt;
    if (!show || (!v.dead && v.hp > 0.45) || (v.dead && v.deadT > 40)) return;
    const q = v.dead ? Math.max(0.15, 1 - v.deadT / 40) : v.fire ? 1 : 1 - v.hp / 0.45, fire = v.dead ? v.deadT < 22 : !!v.fire;
    if ((v.smT = (v.smT || 0) - dt) <= 0) {
      v.smT = (0.34 - 0.2 * q) * (v.camD > 80 ? 1.8 : 1) * (G.isQuest ? 1.6 : 1);
      const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), z = (v.kind === 'buggy' ? -1.05 : v.kind === 'bike' ? 0 : K.wf * 0.9) + (rnd() - 0.5) * 0.4, x = (rnd() - 0.5) * K.wide, d = v.dead || v.fire ? 0.035 : 0.2 - 0.14 * q;
      emit(SM, v.x + cs * x + sn * z, v.y + 1.0, v.z - sn * x + cs * z, sn * v.speed * 0.35 + 0.5, 1.5 + rnd(), cs * v.speed * 0.35 + 0.2, 1.6 + q * 1.4, 0.25, 0.9 + q * 1.4, d, d * 0.96, d * 0.92, 0.3 + 0.24 * q, 0.5);
    }
    if (fire && (v.frT = (v.frT || 0) - dt) <= 0) {
      v.frT = G.isQuest ? 0.07 : 0.026;
      const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), z = v.dead ? (rnd() - 0.5) * K.half * 1.5 : (v.kind === 'buggy' ? -1.05 : K.wf * 0.9) + (rnd() - 0.5) * 0.7, x = (rnd() - 0.5) * K.wide * 1.5, f = v.dead ? Math.max(0.35, 1 - v.deadT / 22) : 0.8;
      emit(FR, v.x + cs * x + sn * z, v.y + 0.75, v.z - sn * x + cs * z, sn * v.speed * 0.5, 1.6 + rnd() * 1.4, cs * v.speed * 0.5, 0.5 + rnd() * 0.45, 0.62 * f, 0.16, 1.9, 0.86, 0.26, 0.95, 0.8);
    }
  };
  G.vehFx = function (dt) {
    if (!SM) return;
    flow(SM, dt, false); flow(FR, dt, true); engines(); netTick(dt); if (!G.puppet() && G.simLive()) seekCars(dt);
    let n = 0;
    if (G.vehDark()) for (const v of G.vehicles) {
      if (!v.engine || v.dead || v.camD > 170 || !(v.driver || v.remote)) continue;
      /* 앞땅의 비탈을 따라 기울인다(오르막에서 빛이 땅속에 묻히지 않게) */
      const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), a = (G.heightAt(v.x + sn * 9, v.z + cs * 9) - v.y) / 9, b = (G.heightAt(v.x + sn * 18, v.z + cs * 18) - v.y) / 18;
      BE.set(-Math.atan(Math.max(a, b, v.air ? -9 : -0.35)), v.yaw, v.roll * 0.6); BM.compose(BV.set(v.x, v.y + 0.04, v.z), BQ.setFromEuler(BE), SONE).scale(v.K.wx ? SONE : SBIKE); BM.toArray(beam.instanceMatrix.array, n++ * 16);
    }
    beam.count = n; beam.visible = n > 0;
    if (n) { beam.instanceMatrix.needsUpdate = true; const S = G.SKIES[G.skyIdx]; beam.material.color.setScalar(Math.min(1.1, (S && (S.night || S.sunI < 1.1) ? 0.8 : 0.35) + (G.stormK || 0) * 0.6 + (S && S.sun[1] < 0.3 ? 0.35 : 0) + (S && S.rain ? 0.2 : 0))); }
  };
  const SONE = new THREE.Vector3(1, 1, 1), SBIKE = new THREE.Vector3(0.45, 1.02, 0.42);

  /* ---- 함께 탄 봇 ---- 자리 배열을 정리하고, 종류마다 다른 좌석에 맞춰 몸을 옮긴다(botai.js의 ride()는 사륜차 좌석만 안다) */
  const SP = { x: 0, z: 0 };
  G.vehCrew = function (v) {
    const S = v.seats, d = v.driver;
    if (d && d.isRemote) v.relT = G.now;
    if (netOn() && !d && !v.dead && v.ownT > 0 && v.stopT > 1 && G.now - v.ownT < 60) { v.ownT = -99; say({ u: snap(v) }); }      // 내가 세우거나 민 차가 멎었다: 놓인 자리를 모두에게 알린다
    if (d && d.isBot && !v.remote && (d.ride !== v || !d.alive || d.down)) { v.driver = null; d.wheel = null; v.ai = null; S[0] = 1; }
    for (let i = 0; i < S.length; i++) {
      const b = S[i];
      if (!b) { if (i === 0 || i === 3) S[i] = 1; continue; }
      if (b === 1) continue;
      if (b.isPlayer) { if (b.vehicle !== v || b.vehSeat !== i) S[i] = i === 3 ? 1 : null; continue; }
      if (b.isRemote) { if (!b.alive || b.room || !b.seen || Math.hypot(b.x - v.x, b.z - v.z) > 14) S[i] = i === 3 ? 1 : null; continue; }
      if (b.ride !== v || !b.alive) { S[i] = i === 0 || i === 3 ? 1 : null; continue; }
      const s = G.vehSeatPos(v, i, SP), yaw = b.yaw;
      b.x = SP.x; b.z = SP.z; b.y = v.y + s[3]; b.sit = true;
      G.vehPose(b.g, v, i); if (b.aim) b.g.rotation.y = yaw;
    }
  };
  /* 봇 b가 차 v의 핸들을 잡는다 */
  G.vehBotWheel = function (b, v) {
    if (!b || !b.isBot || !b.alive || b.down || v.dead || v.driver || G.puppet()) return false;
    if (b.ride && b.ride !== v) G.botLeave(b);
    if (b.ride === v) v.seats[b.seat] = b.seat === 3 ? 1 : null;
    v.seats[0] = b; v.driver = b; v.engine = true;
    Object.assign(b, { ride: v, seat: 0, wheel: v, path: null, detour: 0, vault: null, carT: 0, carWant: null });
    v.ai = { gx: v.x, gz: v.z, set: false, path: null, k: 0, t: 0, st: 0, rev: 0, tries: 0, side: 1, thr: 0, steer: 0, hand: false, wait: 0, acc: 0, n: 0, clear: 99 };
    return true;
  };
  /* 봇 b가 앉을 수 있는 자리 번호(없으면 -1). 넷째 자리는 비워 두지만(값 1), 차에 우리 분대가 타고 있으면 마지막 동료가 앉는다: 넷이 한 분대일 때 하나가 남겨지지 않게 */
  G.vehFree = function (b, v) {
    const i = v.seats.indexOf(null);
    if (i >= 0 || v.seats[3] !== 1 || !v.K.seats[3] || !G.sq.on) return i;
    const ours = (x) => !!x && x !== 1 && x.team !== undefined && x.team === b.team;
    return ours(v.driver) || v.seats.some(ours) || (P().vehicle === v && ours(P())) ? 3 : -1;
  };
  G.vehBotSeat = function (b, v) {
    const i = G.vehFree(b, v);
    if (i < 0 || v.dead) return false;
    v.seats[i] = b; Object.assign(b, { ride: v, seat: i, path: null, detour: 0, vault: null, carT: 0 });
    return true;
  };

  /* ---- 길 찾기(차) ---- G.PATHS의 점을 마디로 잇고, 가까운 마디끼리도 잇는다 */
  let NX = null, NZ = null, AD = null;
  function roads() {
    NX = []; NZ = []; AD = [];
    const grid = new Map(), C = 9, near = (x, z, fn) => { const c = Math.floor(x / C), r = Math.floor(z / C); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = grid.get((c + i) * 4096 + r + j); if (l) for (const n of l) fn(n); } };
    for (const p of G.PATHS || []) {
      let prev = -1;
      for (const q of p) {
        const id = NX.length, c = Math.floor(q[0] / C) * 4096 + Math.floor(q[1] / C);
        NX.push(q[0]); NZ.push(q[1]); AD.push([]);
        near(q[0], q[1], (n) => { if (Math.hypot(NX[n] - q[0], NZ[n] - q[1]) < C) { AD[id].push(n); AD[n].push(id); } });
        if (prev >= 0 && AD[id].indexOf(prev) < 0) { AD[id].push(prev); AD[prev].push(id); }
        (grid.get(c) || grid.set(c, []).get(c)).push(id); prev = id;
      }
    }
  }
  const closest = (x, z) => { let b = -1, bd = 1e9; for (let i = 0; i < NX.length; i++) { const d = (NX[i] - x) * (NX[i] - x) + (NZ[i] - z) * (NZ[i] - z); if (d < bd) { bd = d; b = i; } } return b; };
  G.roadPath = function (x, z, gx, gz) {
    const out = [], far = Math.hypot(gx - x, gz - z);
    if (NX && NX.length && far > 70) {
      const s = closest(x, z), e = closest(gx, gz), D = new Map([[s, 0]]), from = new Map(), H = [[0, s]], done = new Set(), up = (i) => { while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; const t = H[p]; H[p] = H[i]; H[i] = t; i = p; } };
      const pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= H.length) break; if (k + 1 < H.length && H[k + 1][0] < H[k][0]) k++; if (H[k][0] >= H[i][0]) break; const q = H[k]; H[k] = H[i]; H[i] = q; i = k; } } return t; };
      while (H.length) {
        const n = pop()[1];
        if (n === e) break;
        if (done.has(n)) continue;
        done.add(n);
        for (const m of AD[n]) { const c = D.get(n) + Math.hypot(NX[m] - NX[n], NZ[m] - NZ[n]); if (c < (D.has(m) ? D.get(m) : 1e9)) { D.set(m, c); from.set(m, n); H.push([c + Math.hypot(NX[e] - NX[m], NZ[e] - NZ[m]), m]); up(H.length - 1); } }
      }
      if (from.has(e)) { for (let n = e; n !== undefined; n = from.get(n)) out.push([NX[n], NZ[n]]); out.reverse(); }
      while (out.length > 1 && Math.hypot(out[0][0] - x, out[0][1] - z) + 1 > Math.hypot(out[1][0] - x, out[1][1] - z)) out.shift();
    }
    out.push([gx, gz]);
    return out;
  };

  /* 앞이 트였는가: 차 너비만큼 벌린 여러 줄기. 0.46 m보다 촘촘해야 나무 줄기(0.5 m)가 사이로 빠지지 않는다. 물과 벼랑도 막힌 것으로 친다 */
  function clearAt(v, a, len) {
    const s = Math.sin(a), c = Math.cos(a), w = v.K.cr + 0.12, y = v.y + 0.42, tilt = Math.cos(a - v.yaw) * Math.sin(v.gp || 0), q0 = Math.sqrt(1 - tilt * tilt);      // 비탈을 따라 기울여 본다: 낮은 담과 바위도 걸린다
    let t = len;
    for (let i = 0, n = Math.ceil((2 * w) / 0.46), k = -w; i <= n; i++, k += (2 * w) / n) t = Math.min(t, G.rayBoxes(v.x + c * k, y, v.z - s * k, s * q0, tilt, c * q0, t));
    let h = v.y;
    for (let d = 2.5; d < t + 2; d += 2.5) {                  // 2.5 m마다 땅을 짚어 본다: 물, 1.7 m 넘게 꺼지는 벼랑, 못 오를 턱
      const g = G.vehFloor(v.x + s * d, v.z + c * d, h);
      if (g < -0.25 || h - g > 1.7 || g - h > 2.4) { t = Math.min(t, Math.max(0, d - 2)); break; }
      h = g;
    }
    return t;
  }
  const TRY = [0, 0.28, -0.28, 0.6, -0.6, 1, -1, 1.45, -1.45];
  /* 봇이 모는 차의 한 프레임. 사람에게서 먼 차는 세 프레임에 한 번만 셈한다 */
  G.vehAuto = function (v, dt, d2) {
    const A = v.ai, b = v.driver, hasP = P().vehicle === v;
    if (!A) { v.driver = null; if (!G.vehBotWheel(b, v)) { b.wheel = null; v.seats[0] = 1; } return; }
    if (d2 > 90000 && !G.others.length) { A.acc += dt; if ((A.n = (A.n + 1) % 3)) return; dt = Math.min(0.06, A.acc); A.acc = 0; }
    A.t -= dt;
    const u = v.speed, au = Math.abs(u), t = b.target, foe = b.mode === 'fight' && b.sees && t && t.alive;
    let off = v.fire > 0 || v.fuel <= 0;
    if (!hasP && foe && Math.hypot((t.isPlayer ? t.hx : t.x) - v.x, (t.isPlayer ? t.hz : t.z) - v.z) < 48) off = true;       // 가까운 적과 마주치면 내려서 싸운다
    if (hasP) goalFor(v, A); else if (!A.set) off = true;
    const gd = Math.hypot(A.gx - v.x, A.gz - v.z), there = gd < (hasP ? 9 : 16);
    if (there && !hasP) off = true;
    if (off || there || A.wait > 0) {
      A.wait -= dt;
      G.vehStep(v, dt, u > 1.5 ? -1 : 0, A.steer, true, au > 2 && au < 8);
      if (off && au < 3.5) { for (const o of G.bots) if (o !== b && o.ride === v) G.botLeave(o); G.botLeave(b); b.mode = foe ? 'fight' : 'roam'; }
      return;
    }
    if (A.t <= 0) {
      A.t = 0.13;
      if (!A.path) { A.path = G.roadPath(v.x, v.z, A.gx, A.gz); A.k = 0; }
      const R = A.path, look = 7 + au * 0.55;
      while (A.k < R.length - 1 && Math.hypot(R[A.k][0] - v.x, R[A.k][1] - v.z) < look) A.k++;
      const p = R[A.k], want = Math.atan2(p[0] - v.x, p[1] - v.z), need = 7 + au * 1.25;
      let ba = want, bs = -1e9, bc = 0;
      for (const o of TRY) { const c = clearAt(v, v.yaw + G.clamp(G.angDiff(v.yaw, want + o), -1.5, 1.5), need), s = c / need * 3 - Math.abs(o) * 1.1; if (s > bs) { bs = s; ba = want + o; bc = c; } if (!o && c >= need) break; }
      const e = G.angDiff(v.yaw, ba), ae = Math.abs(e);
      const cc = au > 5 && ae > 0.05 ? clearAt(v, v.yaw, need) : 99;             // 다른 쪽으로 틀기로 했어도 차는 아직 지금 향한 쪽으로 간다
      /* 다가오는 굽이: 25 m 앞까지의 길이 꺾인 만큼 미리 늦춘다. 막힌 것이 보이면 설 수 있는 거리로 속력을 묶는다 */
      let bend = 0, far = 0;
      for (let i = A.k; i < R.length - 1 && far < 10 + au; i++) { const x = R[i + 1][0] - R[i][0], z = R[i + 1][1] - R[i][1]; far += Math.hypot(x, z); bend = Math.max(bend, Math.abs(G.angDiff(want, Math.atan2(x, z)))); }
      const fall = (G.vehFloor(v.x + Math.sin(v.yaw) * 12, v.z + Math.cos(v.yaw) * 12, v.y) - v.y) / 12;      // 가파른 내리막은 천천히: 빠르면 떠올랐다가 세게 떨어진다
      const fast = Math.min(v.K.top * 0.78, fall < -0.34 ? 6.5 : fall < -0.2 ? 9.5 : 40, ae > 1 ? 5 : ae > 0.5 ? 8 : ae > 0.24 ? 12 : 40, bend > 1.1 ? 8 : bend > 0.6 ? 11 : bend > 0.35 ? 14 : 40, bc >= need - 0.1 ? 40 : Math.sqrt(13 * Math.max(0.6, bc - 2.6)), cc >= need - 0.1 ? 40 : Math.sqrt(17 * Math.max(1, cc - 2.4)));
      A.steer = G.clamp(e * 2.2, -1, 1); A.thr = u < fast - 0.6 ? Math.min(1, 0.35 + (fast - u) * 0.25) : u > fast + 1.2 ? -1 : 0;
      /* 걸렸다: 갈수록 길게, 좌우를 바꿔 가며 물러난다 */
      if (A.rev <= 0 && au < 0.9 && A.thr > 0) { if ((A.st += 0.13) > 1.3) { A.st = 0; A.tries = Math.floor(A.tries) + 1; A.rev = 1.1 + 0.35 * A.tries; A.side = A.tries % 2 ? -(Math.sign(A.steer) || 1) : (Math.sign(A.steer) || 1); if (A.tries === 3) A.k = Math.min(R.length - 1, A.k + 2); if (A.tries > 8) { A.set = false; A.tries = 0; } } } else if (au > 4) { A.st = 0; A.tries = Math.max(0, A.tries - 0.02); }
    }
    if (A.rev > 0) { A.rev -= dt; G.vehStep(v, dt, -0.9, A.side || 0.7, false, false); } else G.vehStep(v, dt, A.thr, A.steer, false, false);
  };
  /* 내가 동승석에 있을 때 봇이 갈 곳: 내가 찍은 표식(지도 핀·핑)이 먼저, 없으면 다음 안전 구역, 그 안이면 선다 */
  function goalFor(v, A) {
    let x, z, best = -1;
    for (const p of G.pins || []) if (p && p.t > best && (!p.who || p.who === '나' || p.who === P() || p.who === (G.net && G.net.name))) { best = p.t; x = p.x; z = p.z; }
    for (const p of (G.sq && G.sq.pings) || []) if (p.kind === 'go' && p.t > best) { best = p.t; x = p.x; z = p.z; }
    if (best < 0) { const Z = G.zone; if (Math.hypot(v.x - Z.ncx, v.z - Z.ncz) > Z.nr * 0.8) { x = Z.ncx; z = Z.ncz; } else if (A.set) return; else { x = v.x; z = v.z; } }
    if (!A.set || Math.hypot(x - A.gx, z - A.gz) > 6) { A.gx = x; A.gz = z; A.path = null; A.set = true; A.tries = 0; }
  }
  /* 봇에게 갈 곳을 주고 차를 몰게 한다(botai.js에서 불러도 된다) */
  G.vehBotGo = function (b, v, x, z) { if (!G.vehBotWheel(b, v)) return false; Object.assign(v.ai, { gx: x, gz: z, set: true, path: null }); return true; };

  /* 봇이 스스로 차를 찾는다: 갈 길이 멀고(다음 안전 구역 밖이거나 먼 곳으로 가는 중) 가까이에 빈 차가 있으면 걸어가서 탄다. 한 번에 봇 하나씩만 살핀다 */
  let sk = 0, skT = 0;
  const seekers = [];
  function goalOf(b) {
    const Z = G.zone, d = Math.hypot(b.x - Z.ncx, b.z - Z.ncz);
    if (d > Z.nr + 25) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * Z.nr * 0.6; return { x: Z.ncx + Math.cos(a) * r, z: Z.ncz + Math.sin(a) * r, far: d - Z.nr }; }
    if (b.wx !== undefined && Math.hypot(b.wx - b.x, b.wz - b.z) > 170) return { x: b.wx, z: b.wz, far: 100 };
    if (rnd() < 0.12) { const p = G.pick(G.POI), q = Math.hypot(p.x - b.x, p.z - b.z); if (q > 180 && Math.hypot(p.x - Z.ncx, p.z - Z.ncz) < Z.nr) return { x: p.x, z: p.z, far: 60 }; }
    return null;
  }
  function seekCars(dt) {
    if (G.BA && G.BA.findCar) return;                        // botdrive.js가 있으면 차 고르기는 그쪽이 한다(둘이 함께 고르면 서로 다른 곳으로 끈다)
    if (G.matchT < 25 || G.decided) return;
    for (let i = seekers.length - 1; i >= 0; i--) {
      const b = seekers[i], v = b.carWant, q = v && b.alive && !b.down && !b.ride && !v.driver && !v.dead && b.mode === 'roam' && G.now - b.carAt < 45;
      if (!q) { b.carWant = null; seekers.splice(i, 1); continue; }
      b.wx = v.x; b.wz = v.z;
      if (Math.hypot(v.x - b.x, v.z - b.z) > v.K.half + 1.9) continue;
      const g = b.carGo; seekers.splice(i, 1);
      if (!G.vehBotGo(b, v, g.x, g.z)) continue;
      v.ai.wait = 0.6;
      if (G.sq.on) for (const o of G.bots) if (o !== b && o.team === b.team && o.alive && !o.down && !o.ride && !o.hide && !o.air) { const d = Math.hypot(o.x - v.x, o.z - v.z); if (d < 12 || (d < 60 && Math.hypot(o.x - P().hx, o.z - P().hz) > 90)) { G.vehBotSeat(o, v); v.ai.wait = 1.6; } }
    }
    if ((skT += dt) < 0.1) return;
    skT = 0; sk = (sk + 1) % Math.max(1, G.bots.length);
    const b = G.bots[sk];
    if (!b || !b.alive || b.down || b.drop || b.hide || b.air || b.ride || b.carWant || b.mode !== 'roam' || b.target || (b.alertT > 0) || G.now - (b.carAt || -99) < 25) return;
    if (G.sq.on && (G.sqLeader(b) || G.mate(b, P()))) return;
    let n = 0;
    for (const v of G.vehicles) if (v.driver && v.driver.isBot) n++;
    if (n + seekers.length >= Math.max(2, Math.round(G.vehicles.length / 4))) return;
    const g = goalOf(b);
    if (!g) { b.carAt = G.now - 18; return; }
    let best = null, bd = G.clamp(Math.hypot(g.x - b.x, g.z - b.z) * 0.4, 45, 170);                       // 갈 길이 멀수록 멀리 있는 차까지 찾아간다
    for (const v of G.vehicles) if (!v.dead && !v.driver && !v.fire && v.fuel > 0.05 && v.hp > 0.35 && Math.abs(v.speed) < 0.5 && !G.vehUsed(v)) { const d = Math.hypot(v.x - b.x, v.z - b.z); if (d < bd) { bd = d; best = v; } }
    if (!best) return;
    b.carAt = G.now;
    b.carWant = best; b.carGo = g; seekers.push(b);
  }

  /* ---- 멀티플레이 ---- 모는 사람의 자리·방향은 예전 그대로 상태 메시지(v·vs)로 간다. 나머지는 'vh' 하나에 담는다(모르는 쪽은 그냥 넘긴다):
     d [차, 피해, 터진 바퀴] · b 폭발한 차 · h 경적 · p [차, 자리, 탐] · s [[차, 차체, 연료, 바퀴]] · m [[차, x, z, 방향, 속력, 모는 봇]] · w [[차, x, z, 방향, 상태…]] (방장) · u 같은 모양 하나(내가 세우거나 민 차가 멎은 자리) */
  let nT = 0, nS = 0, nW = 0;
  const r2 = (v) => Math.round(v * 100) / 100;
  const snap = (v) => [v.id, r2(v.x), r2(v.z), r2(v.yaw), r2(v.hp), r2(v.fuel), v.tires, v.dead ? 1 : 0];
  function settle(w) {                                       // 받은 자리에 빈 차를 놓는다
    const v = G.vehicles[w[0]];
    if (!v || v.driver || v.remote || Math.abs(v.speed) > 0.5 || G.now - v.ownT < 12) return;
    if (Math.hypot(v.x - w[1], v.z - w[2]) > 0.4) { v.x = w[1]; v.z = w[2]; v.yaw = w[3]; v.y = G.heightAt(v.x, v.z) + 0.4; }
    v.hp = w[4]; v.fuel = w[5]; v.tires = w[6]; if (w[7] && !v.dead) { v.dead = true; v.burn = 1; v.deadT = 60; v.fire = 0; } G.placeVehicle(v, 1);
  }
  function netTick(dt) {
    if (!netOn()) return;
    const N = G.net, me = P().vehicle;
    nT += dt; nS += dt; nW += dt;
    if (nT > 0.12) {
      nT = 0;
      if (N.isHost) { const m = []; for (const v of G.vehicles) if (v.driver && v.driver.isBot) m.push([v.id, r2(v.x), r2(v.z), r2(v.yaw), r2(v.speed), v.driver.id]); if (m.length) say({ m: m }); }
    }
    if (nS > 0.8) {
      nS = 0;
      const s = [];
      for (const v of G.vehicles) if ((v === me && v.driver === P()) || (N.isHost && v.driver && v.driver.isBot)) s.push([v.id, r2(v.hp), r2(v.fuel), v.tires]);
      if (s.length) say({ s: s });
    }
    if (N.isHost && nW > 4) {                                 // 방장: 옮겨졌거나 상한 빈 차를 이따금 알린다(늦게 온 사람도 맞춰진다)
      nW = 0;
      const w = [];
      for (const v of G.vehicles) if (!v.driver && !v.remote && G.now - v.relT > 12 && (v.hp < 1 || v.tires || Math.hypot(v.x - v.home[0], v.z - v.home[1]) > 1)) w.push(snap(v));
      if (w.length) say({ w: w });
    }
    for (const v of G.vehicles) if (v.net) {                  // 방장의 봇이 모는 차: 받은 자리로 매끄럽게 따라간다
      const n = v.net, q = 1 - Math.exp(-9 * dt);
      if (G.now - v.netAt > 1.4 || v.driver === P()) { v.net = null; if (v.driver !== P()) { v.remote = false; v.driver = null; v.speed = 0; } continue; }
      n[1] += Math.sin(n[3]) * n[4] * dt; n[2] += Math.cos(n[3]) * n[4] * dt;
      v.x += (n[1] - v.x) * q; v.z += (n[2] - v.z) * q; v.yaw += G.angDiff(v.yaw, n[3]) * q; v.speed = n[4];
      G.placeVehicle(v, dt);
    }
  }
  G.on('init', () => {
    /* 차에 탄 남의 캐릭터를 차 종류에 맞는 자리에 앉힌다(net2.js는 모는 사람만, 높이 하나로 놓는다) */
    const rem0 = G.updateRemotes, SIT = { speed: 0, crouch: true, air: false, aim: false, down: false, pitch: 0, weapon: 'pistol', ride: null, drive: false };
    if (rem0) G.updateRemotes = function (dt) {
      rem0(dt);
      for (const v of G.vehicles) for (let i = 0; i < v.seats.length; i++) {
        const p = i ? v.seats[i] : v.driver;
        if (!p || !p.isRemote || !p.g || !p.g.visible || !p.alive) continue;
        G.vehPose(p.g, v, i);
        if (i) { SIT.ride = v; SIT.weapon = p.weapon; SIT.pitch = Math.asin(G.clamp(p.pitch || 0, -1, 1)); G.poseAvatar(p.av, SIT, dt); }
      }
    };
    if (!G.net || !G.net.handlers) return;
    G.net.handlers.vh = function (d, p) {
      if (G.solo || !netOn()) return;
      const V = (i) => G.vehicles[i];
      if (d.d && V(d.d[0])) { if (d.d[2] >= 0) flat(V(d.d[0]), d.d[2], true); if (d.d[1] > 0) G.hurtVehicle(V(d.d[0]), d.d[1], p, true); }
      if (d.b !== undefined && V(d.b)) explode(V(d.b));
      if (d.h !== undefined) G.vehHorn(V(d.h), true);
      if (d.p && V(d.p[0]) && d.p[1] > 0) { const v = V(d.p[0]), i = d.p[1]; if (d.p[2]) { if (!v.seats[i] || v.seats[i] === 1) v.seats[i] = p; } else if (v.seats[i] === p) v.seats[i] = i === 3 ? 1 : null; }
      if (d.s) for (const s of d.s) { const v = V(s[0]); if (v && !v.dead && v.driver !== P()) { v.hp = s[1]; v.fuel = s[2]; v.tires = s[3]; } }
      if (d.m && !G.net.isHost) for (const m of d.m) { const v = V(m[0]); if (!v || v.driver === P() || v.dead) continue; v.net = m; v.netAt = G.now; v.remote = true; v.driver = G.bots[m[5]] || null; }
      if (d.w && !G.net.isHost) for (const w of d.w) settle(w);
      if (d.u && V(d.u[0])) { V(d.u[0]).relT = -99; V(d.u[0]).speed = V(d.u[0]).lat = 0; settle(d.u); }
    };
  });
})();
