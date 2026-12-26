/* 잿빛 고리 · scope — 배율 조준경(2배·4배·저격총의 6배). 렌즈 안에만 확대한 세상을 따로 그려 비춘다. 총과 렌즈 바깥은 그대로 보인다. PC와 VR이 같은 렌즈를 쓴다.
   조준 무늬는 렌즈 속 그림 한 장이다: 밝은 데서는 어두운 선, 어두운 데서는 둘레의 옅은 빛, 가운데는 호박색. 거리·영점·남은 숨도 그 안에 적는다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, LOW = !!G.isQuest, o = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), v = new THREE.Vector3(), hv = new THREE.Vector3(), tan = Math.tan, RAD = Math.PI / 180;
  let el, rng, sx = 0, sy = 0, rt = null, scam = null, frame = 0, broken = false, shX = 0, shY = 0, lyw = 0, lpt = 0, lastT = 0, dist = '', ret = null, key = '', keyT = 0, vig0 = null, slow = 0, last = 0, hideL = null;
  G.scoped = 0; G.scopeFlat = false;                         // scoped 0~1: 배율 조준경을 들여다보는 정도(PC). scopeFlat: 확대 그림을 못 그리는 기기에서는 옛 방식(화면 전체 조준경)으로

  G.initScope = function () {
    el = document.getElementById('scope'); rng = document.getElementById('scopeRange'); if (el) el.hidden = true;
    scam = new THREE.PerspectiveCamera(5.5, 1, 0.5, G.camera.far); scam.matrixAutoUpdate = false; G.scene.add(scam);
    const c = document.createElement('canvas'); c.width = c.height = LOW ? 256 : 512; const t = new THREE.CanvasTexture(c); t.encoding = THREE.LinearEncoding; t.generateMipmaps = !LOW; if (LOW) t.minFilter = THREE.LinearFilter; else t.anisotropy = 4; t.premultiplyAlpha = false;
    ret = { c: c, g: c.getContext('2d'), t: t };
    const U = G.gunatt.lensMesh().material.uniforms; U.tRet.value = t;
  };
  function target() {
    if (rt) return rt;
    const n = LOW ? 320 : Math.min(1024, Math.max(512, Math.ceil((window.innerHeight * Math.min(2, window.devicePixelRatio || 1) * 0.8) / 128) * 128));
    rt = new THREE.WebGLRenderTarget(n, n, { samples: LOW ? 2 : 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, encoding: THREE.sRGBEncoding });
    rt.isXRRenderTarget = true; rt.texture.internalFormat = 'RGBA8'; rt.texture.generateMipmaps = false;      // 화면과 같은 밝기 맞춤으로 그린다(재질을 다시 짜지 않아도 된다)
    G.gunatt.lensMesh().material.uniforms.tPic.value = rt.texture; return rt;
  }

  /* ───── 조준 무늬 ───── 모두 이 게임의 것. 자리는 렌즈 반지름을 1로 적는다. T: 렌즈에 담긴 화각의 절반(탄젠트) */
  function paint(name, T, id) {
    const g = ret.g, n = ret.c.width, R = n / 2, X = (a) => R + a * R, Y = (a) => R - a * R, u = n / 512;
    g.clearRect(0, 0, n, n); g.lineCap = 'butt'; g.lineJoin = 'round';
    const line = (L, w, soft) => { if (LOW && w < 3) w = w * 1.7; for (const s of [['rgba(232,238,232,' + (soft || 0.3) + ')', w + 2.4], ['rgba(9,13,15,0.94)', w]]) { g.strokeStyle = s[0]; g.lineWidth = s[1] * u; g.beginPath(); for (const l of L) { g.moveTo(X(l[0]), Y(l[1])); g.lineTo(X(l[2]), Y(l[3])); } g.stroke(); } };
    const glow = (f, w) => { for (const s of [['rgba(9,13,15,0.78)', w + 3], ['#ffc02e', w]]) { g.strokeStyle = g.fillStyle = s[0]; g.lineWidth = s[1] * u; f(s[1] === w); } };
    const arc = (r, a, b) => { g.beginPath(); g.arc(R, R, r * R, a, b); g.stroke(); }, dot = (r) => glow((top) => { g.beginPath(); g.arc(R, R, (r + (top ? 0 : 0.006)) * R, 0, 6.2832); g.fill(); }, 0.1);
    const word = (s, x, y, px, al) => { g.font = '700 ' + Math.round(px * u) + "px 'Pretendard','Noto Sans KR','Malgun Gothic',sans-serif"; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.lineWidth = 3.4 * u; g.strokeStyle = 'rgba(8,12,14,0.8)'; g.strokeText(s, X(x), Y(y)); g.fillStyle = 'rgba(244,246,240,0.96)'; g.fillText(s, X(x), Y(y)); };
    /* 떨어지는 거리의 눈금: ballistics가 셈해 주면 그 값, 없으면 고른 간격 */
    let marks = null; if (G.dropMarks) try { marks = G.dropMarks(id, 4); } catch (e) { marks = null; }
    const drops = [];
    if (Array.isArray(marks)) for (const m of marks) if (m && isFinite(m.a) && isFinite(m.m)) { const y = -tan(m.a) / T; if (y < -0.05 && y > -0.78) drops.push([y, m.m]); }
    const step = (y, w, s) => { line([[-w, y, w, y]], 1.7); if (s) word(s, w + 0.03, y, 13, 'left'); };
    if (name === 'x2') {                                     // 끊긴 고리 셋과 가운데 점
      line([[-0.98, 0, -0.36, 0], [0.36, 0, 0.98, 0]], 2.6); line([[0, -0.36, 0, -0.98]], 2.6); glow(() => { for (let i = 0; i < 3; i++) arc(0.17, -1.5708 + i * 2.0944 - 0.78, -1.5708 + i * 2.0944 + 0.78); }, 2.6); dot(0.013);
      for (const m of drops) step(m[0], 0.03, String(Math.round(m[1] / 100)));
    } else if (name === 'x4') {                              // 봉우리 꺾쇠와 그 아래 좁아지는 사다리
      line([[-0.98, 0, -0.62, 0], [0.62, 0, 0.98, 0], [0, -0.82, 0, -0.98]], 6); line([[-0.62, 0, -0.16, 0], [0.16, 0, 0.62, 0], [0, -0.1, 0, -0.82]], 1.5);
      const t = []; for (let i = 1; i < 5; i++) for (const s of [-1, 1]) t.push([s * (0.16 + i * 0.1), -0.02, s * (0.16 + i * 0.1), 0.02]); line(t, 1.5);
      if (drops.length) drops.forEach((m, i) => step(m[0], 0.075 - i * 0.012, String(Math.round(m[1] / 100)))); else if (!G.dropMarks) [-0.18, -0.32, -0.48, -0.66].forEach((y, i) => step(y, 0.075 - i * 0.013));
      glow(() => { g.beginPath(); g.moveTo(X(-0.055), Y(-0.075)); g.lineTo(X(0), Y(0)); g.lineTo(X(0.055), Y(-0.075)); g.stroke(); }, 4);
    } else {                                                 // 가는 십자, 뜬 점, 바람을 재는 작은 점들
      line([[-0.98, 0, -0.5, 0], [0.5, 0, 0.98, 0], [0, -0.74, 0, -0.98]], 9, 0.45); line([[-0.5, 0, -0.045, 0], [0.045, 0, 0.5, 0], [0, 0.045, 0, 0.98], [0, -0.045, 0, -0.74]], 2.1, 0.5);
      glow(() => { for (const l of [[-0.15, 0, -0.05, 0], [0.05, 0, 0.15, 0], [0, 0.05, 0, 0.15]]) { g.beginPath(); g.moveTo(X(l[0]), Y(l[1])); g.lineTo(X(l[2]), Y(l[3])); g.stroke(); } }, LOW ? 5 : 3.4);      // 어두운 곳을 겨눠도 가운데가 보이게 안쪽 세 토막은 빛난다
      const t = []; for (let i = 1; i < 6; i++) for (const s of [-1, 1]) t.push([s * i * 0.09, -(i % 2 ? 0.014 : 0.024), s * i * 0.09, i % 2 ? 0.014 : 0.024]); line(t, 1.9, 0.45);
      if (drops.length) drops.forEach((m, i) => { step(m[0], 0.06 - i * 0.008, String(Math.round(m[1] / 100))); g.fillStyle = 'rgba(9,13,15,0.9)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(X(s * 0.17), Y(m[0]), 2 * u, 0, 6.2832); g.fill(); } }); else if (!G.dropMarks) [-0.14, -0.27, -0.42, -0.6].forEach((y, i) => step(y, 0.055 - i * 0.008));
      dot(LOW ? 0.02 : 0.0165);
    }
    if (!LOW || G.inVR) {
      if (dist) word(dist, 0.4, -0.5, 17, 'left');
      if (G.zeroOf) try { const z = G.zeroOf(id); if (isFinite(z)) word('영점 ' + z, -0.4, -0.5, 15, 'right'); } catch (e) { /* 영점을 모르면 적지 않는다 */ }
    }
    if (G.aimSway && !G.inVR && P.breath !== undefined && (P.breath < 0.995 || P.holdB)) {      // 남은 숨: 오른쪽 테두리를 따라 선 칸 열. 참는 동안 칸이 굵어진다
      const k = Math.ceil(P.breath * 10 - 0.02);
      for (let i = 0; i < 10; i++) { const a = -0.42 + i * 0.0933, on = i < k; g.beginPath(); g.arc(R, R, 0.8 * R, -a - 0.034, -a + 0.034); g.strokeStyle = 'rgba(8,12,14,0.75)'; g.lineWidth = (P.holdB ? 13 : 9) * u; g.stroke(); if (on) { g.beginPath(); g.arc(R, R, 0.8 * R, -a - 0.026, -a + 0.026); g.strokeStyle = k <= 3 ? '#ffc02e' : 'rgba(240,244,238,0.95)'; g.lineWidth = (P.holdB ? 9 : 5) * u; g.stroke(); } }
      word('숨', 0.72, -0.44, 14);
    }
    ret.t.needsUpdate = true;
  }
  function reticle(name, T, now) {
    const id = P.weapons[P.cur], z = G.zeroOf ? G.zeroOf(id) : 0, k = name + '|' + T.toFixed(4) + '|' + id + '|' + z + '|' + dist + '|' + Math.ceil((P.breath === undefined ? 1 : P.breath) * 10) + (P.holdB ? 'h' : '');
    if (k === key || (now - keyT < 0.09 && key && key.indexOf(name + '|' + T.toFixed(4)) === 0)) return;
    key = k; keyT = now; paint(name, T, id);
  }

  /* 확대 그림을 그린다. scam은 이미 자리를 잡았다 */
  function draw(pc) {
    const r = G.renderer, xrOn = r.xr.enabled, to = r.getRenderTarget(), S = r.shadowMap, au = S.autoUpdate, nu = S.needsUpdate, gv = G.gun.visible, A = G.arms.group, av = A.visible, ar = r.info.autoReset;
    if (!hideL) { hideL = []; G.scene.traverse((m) => { if (m.isMesh && m.material && m.material.depthTest === false && m.geometry && m.geometry.type === 'SphereGeometry') hideL.push(m); }); }      // 총이 가리키는 곳의 빛점(xrhud.js)은 조준 무늬를 가리므로 렌즈 속에서는 뺀다
    for (const m of hideL) { m.userData.sv = m.visible; m.visible = false; }
    try {
      G.gun.visible = A.visible = false; if (G.cullWorld) G.cullWorld(scam, 0.7265 / tan(scam.fov * RAD * 0.5));      // 확대해 보는 먼 땅과 집은 촘촘하게
      r.xr.enabled = false; S.autoUpdate = false; S.needsUpdate = false;
      r.setRenderTarget(target()); r.clear(); r.render(G.scene, scam);
    } catch (e) { broken = true; G.scopeFlat = pc; if (window.console) console.warn('scope', e && e.message); }      // 기기가 못 그리면 옛 방식으로
    r.setRenderTarget(to); r.xr.enabled = xrOn; S.autoUpdate = au; S.needsUpdate = nu; G.gun.visible = gv; A.visible = av; for (const m of hideL) m.visible = m.userData.sv;
  }

  /* PC: 조준경으로 겨누면 렌즈에 확대 그림이 켜진다. 눈이 접안 렌즈에 다가오는 동안에는 가장자리 그늘이 크다가 사라진다 */
  const tagV = new THREE.Vector3();
  G.updateScope = function (now) {
    if (G.gunAfter) G.gunAfter();
    const O = G.optic, on = O && O.scope && G.state !== 'over' && !G.spec && !G.inVR && G.gun.visible, k = on ? G.clamp((P.ads - 0.55) / 0.4, 0, 1) : 0, U = G.gunatt.lensMesh().material.uniforms, dt = Math.min(0.1, now - last); last = now;
    if (k !== G.scoped) { G.scoped = k; if (el) { el.hidden = !(G.scopeFlat && k > 0); el.style.opacity = k.toFixed(2); } }
    const amp = k > 0.9 && !G.paused && !G.aimSway ? (P.prone ? 0.0004 : P.crouch ? 0.0008 : 0.0019) * (P.speed > 0.5 ? 2.4 : 1) * (O.name === 'x6' ? 1 : 0.7) : 0;
    const nx = Math.sin(now * 1.15) * amp + Math.sin(now * 2.7) * amp * 0.35, ny = Math.cos(now * 0.83) * amp;
    G.camera.rotation.x += nx - sx; G.rig.rotation.y += ny - sy; sx = nx; sy = ny;
    const yw = G.rig.rotation.y, pt = G.camera.rotation.x;
    if (G.post) { if (k > 0) { if (vig0 === null) vig0 = G.post.vig; G.post.vig = vig0 + 2.2 * k; } else if (vig0 !== null) { G.post.vig = vig0; vig0 = null; } }      // 렌즈 바깥은 조금 어두워져 눈이 렌즈로 간다
    if (!(k > 0)) { U.uPip.value = 0; lyw = yw; lpt = pt; shX = shY = 0; return; }
    /* 총을 휙 돌리면 눈이 축에서 벗어나 초승달 그늘이 졌다가 돌아온다 */
    const e = Math.exp(-11 * dt); shX = G.clamp(shX * e + G.angDiff(lyw, yw) * 5.5, -0.5, 0.5); shY = G.clamp(shY * e + (pt - lpt) * 5.5, -0.5, 0.5); lyw = yw; lpt = pt;
    if (now - lastT > 0.15) {
      lastT = now; G.camera.getWorldPosition(o); G.camera.getWorldDirection(d);
      const far = Math.max(600, Math.round(G.scene.fog.far)), t = G.hitscan(o.x, o.y, o.z, d.x, d.y, d.z, far, null).t;
      dist = t < far ? Math.round(t) + ' m' : ''; if (rng && G.scopeFlat) rng.textContent = dist || '— m';
    }
    if (G.scopeFlat || broken) return;
    const uT = O.r / O.eye, T = (uT * tan(G.scopeFov * RAD * 0.5)) / tan(O.vm * RAD * 0.5), fv = (2 * Math.atan(T)) / RAD;      // 렌즈에 보이는 크기에 맞춘 화각: 화면에서의 배율은 G.scopeFov로 화면 전체를 그린 것과 같다
    U.uPip.value = k; U.uT.value = uT; U.uFlat.value = 0; U.uDark.value = 0; U.uSh.value.set(shX + (1 - k) * 0.35, shY - (1 - k) * 0.45);
    if (Math.abs(scam.fov - fv) > 0.001 || scam.far !== G.camera.far) { scam.fov = fv; scam.far = G.camera.far; scam.updateProjectionMatrix(); }
    G.camera.updateWorldMatrix(true, false); scam.matrix.copy(G.camera.matrixWorld); scam.matrixWorldNeedsUpdate = true; scam.updateMatrixWorld(true);
    slow += ((dt > 1 / 42 ? 1 : 0) - slow) * 0.05; reticle(O.name, T, now);
    if (slow < 0.6 || (frame++ & 1) === 0) draw(true);      // 느린 기기에서는 두 장에 한 번만 다시 그린다
    /* 분대원 이름표는 늘 맨 위에 그려져서, 확대 그림 속의 것과 렌즈 위의 것이 겹쳐 둘로 보였다: 렌즈에 가린 것은 바깥 그림에서 뺀다(squad.js가 다음 프레임에 다시 켠다) */
    if (k > 0.5 && G.sqTags) { const m = G.camera.matrixWorldInverse.copy(G.camera.matrixWorld).invert(), lens = (uT * tan(G.camera.fov * RAD * 0.5)) / tan(O.vm * RAD * 0.5); for (const t of G.sqTags) if (t.s.visible) { tagV.copy(t.s.position).applyMatrix4(m); if (tagV.z < 0 && Math.hypot(tagV.x, tagV.y) < -tagV.z * lens) t.s.visible = false; } }
  };
  G.hideScope = function () { G.scoped = 0; if (el) el.hidden = true; };
  G.scopeWarm = () => { target(); };

  /* VR: 배율 있는 조준경이 달린 총의 렌즈를 눈 가까이(45 cm 안) 가져오면 두 프레임에 한 번 확대 화면을 그린다. 눈이 렌즈의 축에서 벗어나면 그만큼 그늘이 진다 */
  let near = 0;
  G.updateScopeVR = function () {
    if (G.gunAfter) G.gunAfter();
    if (G.inVR && G.arms && G.arms.two) { if (G.offGlove) G.offGlove.visible = false; if (G.offFist) G.offFist.visible = false; }      // 총을 받친 손은 총에 붙은 손으로 보인다
    const O = G.optic, on = G.inVR && !broken && G.gun.parent !== G.camera && !!O && O.scope && G.gun.visible && (G.state === 'play' || G.state === 'room'), U = G.gunatt.lensMesh().material.uniforms;
    if (on && (frame++ & 1) === 0) {
      G.gun.updateWorldMatrix(true, false); G.gun.localToWorld(v.set(0, O.y, O.z)); G.camera.getWorldPosition(hv);
      if (v.distanceTo(hv) < 0.45) {
        near = 3; G.gun.worldToLocal(hv); const dz = Math.max(0.03, hv.z - O.z), ox = (hv.x / (O.r * 3.4)) * (0.12 / dz + 0.25), oy = ((hv.y - O.y) / (O.r * 3.4)) * (0.12 / dz + 0.25), l = Math.hypot(ox, oy), m = l > 0.75 ? 0.75 / l : 1; U.uSh.value.set(ox * m, oy * m);
        if (scam.fov !== O.fov || scam.far !== G.camera.far) { scam.fov = O.fov; scam.far = G.camera.far; scam.updateProjectionMatrix(); }
        G.getMuzzle(o); G.gun.parent.getWorldQuaternion(q); hv.set(1, 1, 1); scam.matrix.compose(o, q, hv); scam.matrixWorldNeedsUpdate = true; scam.updateMatrixWorld(true);
        reticle(O.name, tan(O.fov * RAD * 0.5), G.now || 0); draw(false);
      }
    }
    if (near > 0) near--;
    U.uFlat.value = 1; U.uDark.value = 0; U.uPip.value = on && !broken && near > 0 ? 1 : 0;
  };
})();
