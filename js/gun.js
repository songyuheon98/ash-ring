/* 잿빛 고리 · gun — 손에 든 총: 조준, 반동과 무게감, 꺼내기·재장전·살펴보기 동작, 부착물, 화면 효과(피격·폭풍).
   모양과 손 자리는 gunkit.js, 동작의 시간표는 gunclip.js, 불꽃·연기·탄피는 gunfx.js, 치료·던지기·헤엄·담 넘기의 손은 gunhold.js */
(function () {
  'use strict';
  const G = window.G, LOW = !!G.isQuest, GLOVE = 0x2a2a2c, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), Q4 = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4(), sin = Math.sin, cos = Math.cos, PI = Math.PI;
  /* 손가락 하나를 총 조각의 말로: a → b → c 두 마디(xrhud.js가 지도 든 손의 밑그림에 쓴다. 게임이 시작되면 arms.js의 손으로 바뀐다) */
  G.fingerParts = (a, b, c, r) => [['bone', GLOVE, a[0], a[1], a[2], b[0], b[1], b[2], r, r * 0.96], ['sph', GLOVE, b[0], b[1], b[2], r * 0.97, r * 0.97, r * 0.97], ['bone', GLOVE, b[0], b[1], b[2], c[0], c[1], c[2], r * 0.96, r * 0.86], ['sph', GLOVE, c[0], c[1], c[2], r * 0.87, r * 0.87, r * 0.87]];

  const MODELS = G.GUN_MODELS, CL = G.gunClip, FX = G.gunFx, HD = G.gunHold, kit = G.gunKit;
  G.muzzleZ = MODELS.pistol.muzzle;
  G.ATT_ON = true;                                              // 부착물이 총에 보이므로 바닥에도 놓인다(items.js)

  const gun = (G.gun = new THREE.Group()), q = Q4(), home = V(0.23, -0.25, -0.46);
  let cur = 'pistol', K = null, fit = null, aS, aM, aG, aB, body, mag, slide, pump, sight, rest, one, lens, propR, propL, strap, mat, gmat, tint, arc, ammoCtx, ammoTex, lastAmmo = '';
  let AR = null, vr = false, MINE = [];

  /* 총 전체를 한 번에 그린다(one). body·mag·slide·pump·sight는 그려지지 않는 자리표: 이 파일과 xrload.js가 옮긴 자리를 그리기 직전에 읽어 조각마다의 행렬로 넘긴다.
     조각 번호: 0 몸통, 1 탄창, 2 슬라이드·장전 손잡이, 3 펌프·노리쇠 손잡이, 4 가늠자, 5 방아쇠, 6 조정간·공이치기, 7 덮개·돌림통, 8 대용량 탄창, 9 조준경 */
  const PM = []; for (let i = 0; i < 10; i++) PM.push(M4());
  const NIL = M4().makeScale(0, 0, 0), m1 = M4(), m2 = M4(), ax = V(1, 0, 0), az = V(0, 0, 1);
  const turn = (M, axis, a, x, y, z) => { M.makeRotationAxis(axis, a); const e = M.elements; e[12] = x - (e[0] * x + e[4] * y + e[8] * z); e[13] = y - (e[1] * x + e[5] * y + e[9] * z); e[14] = z - (e[2] * x + e[6] * y + e[10] * z); return M; };      // (x, y, z)를 지나는 축으로 돌린다
  const S = { trig: 0, sel: 0, selTo: 0, cov: 0, ham: 0, drum: 0, drumTo: 0 };
  function sync() {
    if (!K) return;
    for (const m of [slide, pump, sight]) if (m.matrixAutoUpdate) m.updateMatrix();
    PM[1].copy(mag.visible ? mag.matrix : NIL); PM[8].copy(PM[1]); PM[2].copy(slide.visible ? slide.matrix : NIL); PM[3].copy(pump.visible ? pump.matrix : NIL);
    const I = K.info, t = I.trig, s = I.sel, h = I.ham;
    if (t) turn(PM[5], ax, -0.3 * S.trig, 0, t[0], t[1]);
    if (h) turn(PM[6], ax, 0.85 * S.ham, 0, h[0], h[1]); else if (s) turn(PM[6], ax, S.sel, 0, s[0], s[1]);
    if (I.cover) { turn(PM[7], ax, -1.2 * S.cov, 0, I.cover[0], I.cover[1]); PM[4].copy(PM[7]); }
    else {
      if (I.drum) { turn(PM[7], az, S.drum, 0, I.drum[0], 0); if (S.cov > 0.001) PM[7].premultiply(turn(m1, az, 1.3 * S.cov, I.crane[0], I.crane[1], 0)); }
      PM[4].copy(sight.matrix);
    }
    PM[9].copy(PM[4]); lens.matrix.copy(PM[4]); lens.matrixWorldNeedsUpdate = true;
  }

  /* PC의 총은 세상과 다른 화각으로 그린다: 시야 설정을 바꾸거나 조준해서 화각이 변해도 화면의 총은 같은 크기로 남고 가늠자의 그림이 흔들리지 않는다.
     sz는 깊이를 눈 쪽으로 눌러(크기는 그대로) 벽에 가까이 서도 총이 벽을 뚫지 않게 한다 */
  const SC = M4(), gm = M4(); let sk = 1, sz = 0.62, wallD = 9;
  function drawn() { this.matrix.compose(this.position, this.quaternion, this.scale); if (!vr) this.matrix.premultiply(SC); this.matrixWorldNeedsUpdate = true; }
  function viewScale() {
    if (vr) return;
    const cam = G.camera, O = fit && fit.opt, a = G.player.ads, hip = K.f.vm || 57, ad = O ? O.vm : K.side ? 46 : Math.min(K.fov, 50), vm = hip + (ad - hip) * a, f = vm + ((doing === 'climb' ? cam.fov : 72) - vm) * loose;
    sk = Math.tan(cam.fov * 0.0087266) / Math.tan(f * 0.0087266); sz += ((wallD < 1 ? Math.max(0.36, O && O.mode === 2 ? (0.062 * a) / (O.eye * 0.96) : 0, wallD * 0.62) : 0.62 + 0.34 * a) - sz) * 0.2; SC.makeScale(sk * sz, sk * sz, sz);
  }
  /* 총의 한 점이 화면에 그려진 자리의 실제 세상 좌표(불꽃·연기·탄피·탄이 여기서 나온다) */
  FX.point = (v) => { if (vr) { gun.updateWorldMatrix(true, false); return gun.localToWorld(v); } v.applyQuaternion(gun.quaternion).add(gun.position); v.x *= sk; v.y *= sk; const c = G.camera; c.updateWorldMatrix(true, false); return v.applyMatrix4(c.matrixWorld); };
  FX.quat = (o) => (vr ? gun.getWorldQuaternion(o) : G.camera.getWorldQuaternion(o).multiply(gun.quaternion));
  G.gunPoint = (v) => FX.point(v);
  G.armPoint = (v) => { v.x *= sk; v.y *= sk; const c = G.camera; c.updateWorldMatrix(true, false); return v.applyMatrix4(c.matrixWorld); };      // 눈앞 손의 틀에서 세상으로(PC)

  G.initGun = function () {
    AR = G.arms; AR.init(); G.gunAdopt();
    mat = AR.material({ shin: 60, spec: 0x3a3a3a, gloss: 0.85, grain: 1 }); gmat = AR.material({ shin: 60, spec: 0x3a3a3a, gloss: 0.85, grain: 1, parts: { value: PM } }); G.gunMat = gmat;
    if (G.skinPatch) try { G.skinPatch(gmat); } catch (e) { /* 무늬 없이 그린다 */ }
    const mk = (ghost) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.frustumCulled = false; m.receiveShadow = !LOW; if (ghost) m.layers.mask = 0; gun.add(m); return m; };
    body = mk(true); mag = mk(true); slide = mk(true); pump = mk(true); sight = mk(true); rest = mk(true); rest.visible = false;
    one = mk(); one.material = gmat; one.onBeforeRender = sync;
    lens = G.gunatt.lensMesh(); lens.matrixAutoUpdate = false; gun.add(lens);
    propR = mk(); propL = mk(); strap = mk(); AR.group.add(propR, propL, strap); propR.visible = propL.visible = strap.visible = false;
    for (const m of [mag, propR, propL, strap]) m.matrixAutoUpdate = false;
    gun.updateMatrix = drawn; AR.group.updateMatrix = drawn;
    kit('pistol'); kit('axe');                                 // 나머지 총은 첫 화면과 대기실에서 한 자루씩 빚는다(updateGun). 그 전에 필요해지면 그때 바로
    FX.init(gun); HD.init(propR, propL, strap);
    /* 남은 탄 수(VR에서 총 뒤쪽에 보인다) */
    const c = document.createElement('canvas');
    c.width = 128; c.height = 64; ammoCtx = c.getContext('2d'); ammoTex = new THREE.CanvasTexture(c);
    const disp = (G.ammoDisp = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.03), new THREE.MeshBasicMaterial({ map: ammoTex, transparent: true, fog: false, toneMapped: false })));
    ammoTex.encoding = THREE.sRGBEncoding;
    disp.position.set(-0.05, 0.068, -0.03); disp.rotation.set(-0.45, 0.25, 0); disp.scale.setScalar(0.88);
    gun.add(disp);
    /* 머리에 붙는 것: 화면 물들이기와 맞은 방향을 알리는 호 */
    tint = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: 0xe5484d, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    tint.position.z = -0.3; tint.renderOrder = 50; tint.frustumCulled = false; tint.visible = false;
    arc = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.33, 20, 1, PI / 2 - 0.35, 0.7), new THREE.MeshBasicMaterial({
      color: 0xe5484d, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false }));
    arc.position.z = -0.8; arc.renderOrder = 51; arc.frustumCulled = false; arc.visible = false;
    G.camera.add(tint, arc);
    MINE = gun.children.slice();
    G.mountGun(null);
    put('pistol');
  };
  G.on('init', () => { for (const c of gun.children) if (c.isMesh && MINE.indexOf(c) < 0 && c.geometry && c.geometry.attributes.color && !c.geometry.attributes.uv && c.geometry.attributes.position.count > 12) { c.geometry = new THREE.BufferGeometry(); c.layers.mask = 0; } });      // 다른 파일이 붙인 옛 조각(노리쇠·돌림통)은 위의 조각들이 대신한다

  /* ───── 총을 바꾼다 ───── */
  const NOA = {}, HOLD = (G.holdAt = V(0, -0.02, -0.26));      // 왼손을 받치는 자리(총 좌표). xr.js가 두 손으로 잡았는지 잴 때 쓴다
  let holdL = '', next = '', hol = 0, draw = 1, pend = false, seen1 = {};
  const attOf = (id) => { const P = G.player; return (P.att && P.att[id]) || NOA; }, fitOf = (k) => G.gunatt.fit(k.at, attOf(k.id), k.f.own, k.muzzle, k.small);
  function refit(force) {                                      // 부착물이 바뀌면 총의 겉모습을 다시 맞춘다
    const a = attOf(cur), same = K && K.id === cur && fit;
    if (same && !force && aS === a.sight && aM === a.muzzle && aG === a.grip && aB === a.mag) { pend = false; return; }
    if (same && !force && !vr && live() && gun.visible && !K.melee && !next) {      // 손이 가서 달아 준다. 다 달 때까지는 옛 모습
      if (pend) return;
      const slot = aS !== a.sight ? 'sight' : aM !== a.muzzle ? 'muzzle' : aG !== a.grip ? 'grip' : 'mag';
      if (!(G.player.reloadT > 0) && start('fit')) { act.slot = slot; pend = true; return; }
    }
    pend = false; aS = a.sight; aM = a.muzzle; aG = a.grip; aB = a.mag;
    fit = fitOf(K); one.geometry = G.gunMesh(K, fit);
    pump.visible = !!K.pump; if (K.pump) pump.geometry = K.pump;
    slide.visible = !!K.slide; if (K.slide) slide.geometry = K.slide;
    const mg = fit.big ? K.big : K.mag; mag.userData.has = !!mg; if (mg) mag.geometry = mg;
    sight.visible = true;
    const O = fit.opt; lens.visible = !!O;
    if (O) { lens.geometry = G.gunatt.lensFor(fit); lens.material.uniforms.uMode.value = O.mode; lens.material.uniforms.uZz.value = lens.geometry.userData.zz === undefined ? -9 : lens.geometry.userData.zz; lens.material.uniforms.uPip.value = 0; }
    G.muzzleZ = K.muzzle - fit.muz; G.optic = O ? { name: fit.name, scope: O.mode === 2, y: fit.y + O.h * fit.k, z: fit.z + O.z * fit.k, r: (O.r || 0.018) * fit.k, fov: O.fov || 0, zoom: O.zoom || 1, eye: O.eye, vm: O.vm } : null;      // scope.js가 읽는다
    FX.move(K.at.bore, G.muzzleZ);
    if (K.side) HOLD.set(0, -0.06, -0.06); else if (K.g.l) HOLD.set(0, K.at.under[0] - 0.02, Math.max(-0.34, K.at.under[1])); else HOLD.set(0, -9, 0);
    holdL = aG && K.g.lg ? K.id + ':v' : K.id + ':h';
  }
  const selOf = (id) => { const M = (G.WEAPONS[id] || {}).modes, m = G.modeOf && M ? G.modeOf(id) : ''; return m === 'auto' ? 1.15 : m === 'burst' ? 0.58 : 0; };
  function put(id) {                                           // 화면에 보이는 총을 정말로 바꾼다
    cur = id; K = kit(id); fit = null; act = null; refit(true);
    pump.position.set(0, 0, 0); pump.rotation.z = 0; slide.position.z = sight.position.z = 0; kp.t = 0; tailK = 0; mag.matrix.identity(); mag.visible = mag.userData.has;      // 펌프를 당기던 도중에 바꿨으면 제자리로
    FX.calm(); cyc = 9; ejected = true; sOff = 0; lastAmmo = ''; next = ''; hol = 0; S.cov = S.trig = S.ham = 0; S.sel = S.selTo = selOf(id);
    const c = CL.RC[id] || CL.RC[K.side ? 'pistol' : 'rifle']; RC = c; kz.w = c.w; kp.w = c.w * 0.88; kr.w = c.w * 0.8; ky.w = c.w * 0.85; kz.z = c.z + 0.08; kp.z = c.z; kr.z = c.z - 0.04; ky.z = c.z + 0.05;
    if (G.skinSet && gmat) try { G.skinSet(gmat, (G.skinOf && G.skinOf(G.player, id)) || '', id); } catch (e) { /* 무늬가 없으면 그대로 */ }
    AR.R.pose(id + ':g', null, 0); if (K.g.l) AR.L.pose(holdL, null, 0);
  }
  /* ctrl이 있으면 그 컨트롤러 손에, 없으면 화면 오른쪽 아래(PC)에 든다 */
  G.mountGun = function (ctrl) {
    vr = !!ctrl;
    if (ctrl) { ctrl.add(gun); ctrl.add(AR.group); home.set(0, -0.03, 0.05); gun.rotation.set(0, 0, 0); }
    else { G.camera.add(gun); G.camera.add(AR.group); home.set(0.23, -0.25, -0.46); gun.rotation.set(0, 0.03, 0); }
    G.ammoDisp.visible = vr;
    AR.group.scale.x = vr && G.opt.lefty ? -1 : 1;             // 왼손잡이는 손 모양도 뒤집는다
    AR.setVR(vr);
    gun.position.copy(home);
    doing = ''; snap = 1; act = null; pend = false;
  };
  const live = () => (G.state === 'play' || G.state === 'room') && !G.spec;
  G.showGun = function (id) {
    if (!MODELS[id]) G.gunAdopt();
    if (!MODELS[id]) return;
    if (id === cur && !next && K) { refit(); return; }
    if (vr || !live() || !gun.visible || K.melee || (G.WEAPONS[id] || {}).slot === 'melee') { put(id); draw = vr ? 1 : K.melee ? 0.55 : 0; return; }
    if (next !== id) { next = id; if (!(hol > 0)) hol = 1e-3; }      // 든 총을 내리고 나서 새 총을 올린다
    G.muzzleZ = MODELS[id].muzzle;
  };
  /* 쏜 순간: 반동, 불꽃, 열, 슬라이드 */
  const dirW = V();
  G.gunKick = function (k) {
    if (next) put(next);
    draw = 1; act = null; if (pend) refit(true);
    if (K.pump) { cyc = 0; ejected = false; } else if (K.slide) sOff = 1;
    const w = Math.sqrt(K.f.w), r = Math.random, c = RC, e = 0.85 + r() * 0.3, d = fit && fit.comp ? 0.78 : fit && fit.grip ? 0.88 : 1;
    kz.v += ((0.9 + 2.1 * k) / w) * c.b * e * (c.w / 24); kp.v += ((1.4 + 4.6 * k) / K.f.w) * c.p * e * d * (c.w / 24); kr.v += (r() - 0.35) * (1.2 + 2.2 * k) * c.r; ky.v += (r() - 0.5) * (0.8 + 1.6 * k) * c.y;
    G.camera.getWorldDirection(dirW); FX.kick(cur, fit, k, dirW);
    AR.U.fk.value = fit && fit.sup ? 0.05 : Math.min(1.4, 0.7 + 0.5 * k) * (1 - 0.3 * G.clamp(G.nightK || 0, 0, 1));
    S.trig = 1; if (K.info.ham) S.ham = 1; if (K.f.wheel) S.drumTo += PI / 3;
    trigT = 0.35;
  };
  let trigT = 0, RC = CL.RC.pistol;
  G.getMuzzle = function (v) { return FX.point(v.set(0, vr ? 0.03 : K && K.at ? K.at.bore : 0.03, G.muzzleZ)); };
  /* VR은 총구에서 컨트롤러가 가리키는 쪽으로, PC는 화면 가운데로 쏜다 */
  G.getAim = function (o, d) {
    if (G.inVR && gun.parent !== G.camera) { G.getMuzzle(o); gun.parent.getWorldQuaternion(q); d.set(0, 0, -1).applyQuaternion(q); }
    else { G.camera.getWorldPosition(o); G.camera.getWorldDirection(d); }
  };

  /* ───── 움직임의 재료 ───── */
  const spr = (w, z) => ({ x: 0, v: 0, w: w, z: z });          // 용수철: w 빠르기, z 잦아드는 정도(1보다 작으면 한 번 넘쳤다 돌아온다)
  const kz = spr(24, 0.62), kp = spr(21, 0.55), kr = spr(19, 0.5), ky = spr(20, 0.6), wx = spr(15, 0.62), wy = spr(15, 0.62), dip = spr(13, 0.48), aim = spr(17, 0.42), lat = spr(9, 0.8), jolt = spr(26, 0.5), lon = spr(10, 0.7), SPR = [kz, kp, kr, ky, wx, wy, dip, aim, lat, jolt, lon];
  function springs(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.009)), h = dt / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < SPR.length; i++) { const s = SPR[i]; s.v += (-s.w * s.w * (s.x - (s.t || 0)) - 2 * s.z * s.w * s.v) * h; s.x += s.v * h; }
  }
  const POUCH = V(-0.15, -0.42, -0.24), LOWP = V(0.03, -0.4, 0.06), HIP = { pistol: [0.1, -0.155, -0.52, 0.03, 0.07, 0], revolver: [0.1, -0.16, -0.52, 0.03, 0.07, 0], smg: [0.115, -0.165, -0.42, 0.015, 0.06, 0], pdw: [0.115, -0.165, -0.36, 0.015, 0.06, 0], lmg: [0.13, -0.18, -0.4, 0.015, 0.05, 0], sniper: [0.125, -0.185, -0.4, 0.015, 0.045, 0], shotgun: [0.12, -0.165, -0.43, 0.015, 0.05, 0], axe: [0.2, -0.225, -0.56, 0.1, 0.3, 0.2] };
  let act = null, doing = '', snap = 1, sOff = 0, cyc = 9, ejected = true, low = 0, loose = 0, spk = 0, ph = 0, swLast = null, wasAir = false, vyLast = 0, wasAds = false, tPrev = 0, rlKind = '', rlN = 1, melB = false, shK = -1, tired = 0, slT = 0, leanK = 0, prK = 0, clip = null, rlEmpty = false, tailK = 0, tailS = 0.24, magHeld = false;
  const tail = [0, 0, 0, 0, 0, 0], T6 = [0, 0, 0, 0, 0, 0];
  const gp = V(), gq = Q4(), ge = new THREE.Euler(0, 0, 0, 'YXZ'), lp = HD.lp, lq = HD.lq, rp = HD.rp, rq = HD.rq, p2 = V(), q2 = Q4(), sp = [V(), V()], sq = [Q4(), Q4()], elR = V(), elL = V(), el = V(), hm = M4(), im = M4(), ONE = V(1, 1, 1), prim = V(), v3 = V(), mw = V(), cw = V(), st = HD.st;

  /* ───── 손의 자리 ───── h 받치는 자리, m 탄창, t 탄창 밑(쳐서 물린다), o 뽑아 낸 자리, w 들어갈 자리 밑, x 반쯤 뽑은 자리, v 권총 탄창이 떨어지는 옆, u 허리춤(화면 밖),
     b 장전 손잡이, B 그 위로 든 손, c 당긴 손잡이, e 놓고 물러난 손, r·R 슬라이드 위, L 덮개, d 띠탄, k·K 돌림통, j·J 밀대, y·Y 묶음, p·P 장전구, q·Q 오른쪽 손잡이, g 권총 손잡이, F 부착물 */
  function onGun(F, p, qt, off, k) { p.copy(F.p); if (off) p.addScaledVector(off, k); p.applyQuaternion(gq).add(gp); qt.copy(gq).multiply(F.q); }
  const OFF = { e: V(-0.045, 0.012, 0.075), B: V(-0.02, 0.075, 0.02), K: V(-0.05, -0.012, 0), Y: V(-0.012, 0.004, 0.075), P: V(-0.05, -0.12, 0.09), J: V(0, 0, 0.02), v: V(-0.05, -0.02, 0.02), R: V(0, 0, 1) }, rx1 = Q4(), piv = V();
  function onMag(d, tilt, p, qt, off) {                        // 탄창을 쥔 손. tilt: 앞머리부터 거는 총은 기울여 가져가 밀며 세운다
    const F = K.g.m; p.copy(F.p); qt.copy(F.q);
    if (tilt) { piv.set(0, -0.012, K.mc.z - K.mdir.z * 0.05); rx1.setFromAxisAngle(ax, tilt); p.sub(piv).applyQuaternion(rx1).add(piv); qt.premultiply(rx1); }
    p.addScaledVector(K.mdir, d); if (off) p.add(off); p.applyQuaternion(gq).add(gp); qt.premultiply(gq);
  }
  function spot(n, p, qt) {
    const g = K.g;
    if (n === 'u' || (!g.m && 'mowtxv'.indexOf(n) >= 0)) { p.copy(POUCH); if (K.mc.z > 0.06) p.x -= 0.03; qt.copy(gq).multiply((g.m || g.l || g.r).q); return; }
    const rk = clip && clip.rock ? clip.rock : 0;
    switch (n) {
      case 'h': onGun(aG && g.lg ? g.lg : g.l || g.r, p, qt); if (K.cls === 'pump') p.addScaledVector(prim.set(0, 0, 1).applyQuaternion(gq), pump.position.z); return;
      case 'm': onMag(0, 0, p, qt); return;
      case 't': onMag(0.036, 0, p, qt); return;
      case 'x': onMag(0.062, 0, p, qt); return;
      case 'o': onMag(K.side ? 0.12 : 0.095, rk, p, qt); return;
      case 'w': onMag(K.side ? 0.1 : 0.085, rk, p, qt); return;
      case 'v': onMag(0.08, 0, p, qt, OFF.v); return;
      case 'b': onGun(g.b, p, qt, az, slide.position.z); return;
      case 'c': onGun(g.b, p, qt, az, slide.position.z); return;
      case 'B': onGun(g.b, p, qt, OFF.B, 1); return;
      case 'e': onGun(K.side ? g.rk : g.b, p, qt, OFF.e, 1); return;
      case 'r': case 'R': onGun(g.rk, p, qt, az, slide.position.z); return;
      case 'p': onGun(g.p, p, qt); return;
      case 'P': onGun(g.p, p, qt, OFF.P, 1); return;
      case 'q': case 'Q': onGun(g.q, p, qt, az, slide.position.z); return;
      case 'g': onGun(g.r, p, qt); return;
      case 'd': onGun(g.d || g.b, p, qt); return;
      case 'k': onGun(g.w || g.b, p, qt); return;
      case 'K': onGun(g.w || g.b, p, qt, OFF.K, S.cov); return;
      case 'j': onGun(g.j || g.b, p, qt); return;
      case 'J': onGun(g.j || g.b, p, qt, OFF.J, 1); return;
      case 'y': onGun(g.p, p, qt); return;
      case 'Y': onGun(g.p, p, qt, OFF.Y, 1); return;
      case 'L': { const F = g.c, c = K.info.cover; m1.compose(F.p, F.q, ONE); m1.premultiply(turn(m2, ax, -1.2 * S.cov, 0, c[0], c[1])); m1.decompose(p, qt, v3); p.applyQuaternion(gq).add(gp); qt.premultiply(gq); return; }
      case 'F': { const s = (act && act.slot) || 'sight', F = g.F[s]; if (F) onGun(F, p, qt); else if (s === 'mag' && g.m) onMag(0, 0, p, qt); else onGun(g.l || g.r, p, qt); return; }
      default: onGun(g.l || g.r, p, qt);
    }
  }
  const POSE = { m: ':m', o: ':m', w: ':m', x: ':m', v: 'cup', t: 'open', b: 'knob', c: 'knob', B: 'blade', e: 'open', r: 'cup', R: 'cup', L: 'cup', d: 'pinch', k: 'open', K: 'cup', j: 'pinch', J: 'pinch', y: 'pinch', Y: 'pinch', p: 'pinch', P: 'pinch', q: 'knob', Q: 'knob', F: 'cup', u: 'cup' };
  const poseL = (n) => (n === 'h' ? holdL : POSE[n] === ':m' ? (K.g.m ? K.id + ':m' : 'cup') : POSE[n] || 'cup');
  function walk(T, t, p, qt, H) {                              // 손이 지금 있을 자리. 가는 쪽의 손 모양을 미리 잡는다. 먼 길은 총에서 조금 떨어져 돌아간다
    let i = 0; while (i < T.length - 2 && t > T[i + 1][0]) i++;
    const a = T[i], b = T[i + 1], k = G.clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1), e = G.smooth(k);
    spot(a[1], p, qt);
    if (a[1] !== b[1]) { v3.copy(p); spot(b[1], p2, q2); const far = Math.min(1, v3.distanceTo(p2) / 0.2); p.lerp(p2, e); qt.slerp(q2, e); if (H === AR.L && 'tmRcJ'.indexOf(b[1]) < 0) p.x -= sin(PI * e) * 0.03 * far; }
    const to = k > 0.3 ? b[1] : a[1]; H.pose(H === AR.R ? (to === 'g' ? K.id + ':g' : 'knob') : poseL(to), null, 0.11);
  }
  const cross = (a, t) => a > tPrev && a <= t;                 // 이번 프레임에 그 때를 지났는가
  /* 소리와 손맛. out·in·bolt는 총소리 꾸러미의 이름 그대로, 나머지는 새 이름: 받는 곳(G.audio.gunPart나 'gunpart' 일)이 있으면 그리로 */
  const LIKE = { cover: 'bolt', cyl: 'bolt', belt: 'in', rack: 'bolt', fit: 'in' };
  function part(k) {
    const A = G.audio; G.emit('gunpart', cur, k);
    if (k === 'out' || k === 'in' || k === 'bolt') { if (A.reloadPart) A.reloadPart(cur, k); } else if (A.gunPart) A.gunPart(cur, k); else if (LIKE[k] && A.reloadPart) A.reloadPart(cur, LIKE[k]);
    if (vr && G.haptic) G.haptic('right', 0.35, 25);
  }
  function events(E, t) { if (E) for (let i = 0; i < E.length; i++) { const e = E[i]; if (cross(e[0], t)) { if (e[1] === 'sel') S.sel = S.selTo; part(e[1]); jolt.v += e[2]; kz.v += e[3]; } } }

  /* ───── 시간표를 돌린다 ───── C 시간표, t 0~1, sec 지난 초, secMax 온 길이(초) */
  function run(C, t, secMax) {
    if (C.p) {
      if (C.p[7]) S.cov = CL.val(C.p[7], t);
      if (C.p[2]) { const v = CL.val(C.p[2], t); sOff = 0; slide.position.z = K.f.sdz * v * (K.side ? 1 : 0.92); }
    }
    if (C.pump) { const v = CL.val(C.pump, t); if (K.cls === 'bolt') bolt(0.5 * v, false); else if (K.pump) pump.position.z = 0.09 * v; }
    if (C.l && K.g.l) walk(C.l, t, lp, lq, AR.L); else if (K.g.l) { spot('h', lp, lq); AR.L.pose(holdL, null, 0.12); }
    if (C.r) walk(C.r, t, rp, rq, AR.R);
    events(C.e, t);
    if (C.m) {
      const m = C.m; let mk = 0, held = false;
      if (t > m[0] && t < m[2]) { if (C.slip && t < m[1]) { const s = (t - m[0]) * secMax; mk = 0.25 * s + 5.2 * s * s; if (mk > 0.8) mk = -1; } else held = true; }
      if (mk < 0) mag.visible = false;
      else if (held && !vr) {                                  // 손에 쥔 탄창: 손이 탄창을 쥔 자리에서 거꾸로 풀어 탄창의 자리를 얻는다
        const F = K.g.m; hm.compose(lp, lq, ONE); im.compose(F.p, F.q, ONE).invert(); hm.multiply(im); im.compose(gp, gq, ONE).invert(); mag.matrix.multiplyMatrices(im, hm); mag.visible = mag.userData.has;
      } else {
        if (held) { const a = m[1], u = t < a ? G.clamp((t - m[0]) / 0.1, 0, 1) : 1 - G.smooth(G.clamp((t - (m[2] - 0.12)) / 0.12, 0, 1)); mk = u * 0.12; mag.visible = mag.userData.has && !(u >= 1); } else mag.visible = mag.userData.has;      // VR: 탄창만 빠졌다 들어온다
        mag.matrix.makeTranslation(K.mdir.x * mk, K.mdir.y * mk, K.mdir.z * mk);
      }
    } else if (C.p && C.p[1]) { const mk = CL.val(C.p[1], t); mag.matrix.makeTranslation(K.mdir.x * mk, K.mdir.y * mk, K.mdir.z * mk); }
  }
  /* 산탄을 한 발씩: 허리춤에서 꺼내 장전구에 밀어 넣는다 */
  function shells(P, t, W) {
    const sT = W.shellT || 0, R = P.reloadMax || 1, a0 = sT ? 1 - (sT * (rlN - 0.4)) / R : 0.12, a1 = sT ? 2 : 0.84;      // shellT: 한 발에 걸리는 시간(초). 손이 밀어 넣는 순간과 탄 수가 느는 순간을 맞춘다
    const u = G.clamp(sT ? ((t - a0) * R) / sT : ((t - 0.12) / 0.72) * rlN, 0, rlN - 0.0001), i = Math.floor(u), f = u - i;
    if (t < a0) { spot('h', lp, lq); spot('P', p2, q2); const e = G.smooth(t / a0); lp.lerp(p2, e); lq.slerp(q2, e); AR.L.pose('pinch', null, 0.1); }
    else if (t > a1) { spot('p', lp, lq); spot('h', p2, q2); const e = G.smooth(G.clamp((t - 0.84) / 0.11, 0, 1)); lp.lerp(p2, e); lq.slerp(q2, e); if (t > 0.88) AR.L.pose(holdL, null, 0.12); }
    else {
      spot('P', lp, lq); spot('p', p2, q2);
      const e = f < 0.55 ? G.smooth(f / 0.55) : f < 0.72 ? 1 : 1 - G.smooth((f - 0.72) / 0.28); lp.lerp(p2, e); lq.slerp(q2, e);
      if (f > 0.5 && f < 0.72) lp.addScaledVector(prim.set(0, 0.3, -1).applyQuaternion(gq), 0.03 * sin((PI * (f - 0.5)) / 0.22));
      if (shK !== i && f > 0.52) { shK = i; jolt.v += 0.6; kr.v += 0.5; if (sT) { G.emit('gunpart', cur, 'shell'); if (vr && G.haptic) G.haptic('right', 0.35, 25); } else part('in'); }      // 소리는 shoot.js가 탄 수와 함께 낸다
    }
    propL.visible = t > a0 * 0.8 && t < a1 && f < 0.58;
    if (propL.visible) { HD.prop(propL, 'shell'); hm.compose(lp, lq, ONE); im.makeTranslation(-0.004, -0.045, 0.128); propL.matrix.multiplyMatrices(hm, im); }
    if (!sT && rlEmpty && t > 0.9 && t < 0.99) { pump.position.z = sin((PI * (t - 0.9)) / 0.09) * 0.085; if (cross(0.93, t)) part('bolt'); }
  }
  function reload(P, t, W) {
    if (rlKind === 'shell') { shells(P, t, W); return; }
    run(clip, t, P.reloadMax || 1);
    if (rlKind === 'wheel' && t > 0.5 && t < 0.735) { HD.prop(propL, 'loader'); HD.hold(propL, lp, lq, 0.0, -0.045, 0.148, 0, 0, 0); if (t > 0.69) propL.visible = false; }
    if (K.cls === 'bolt') bolt(t < 0.5 ? G.clamp((t - 0.02) / 0.2, 0, 0.5) : G.clamp(0.5 + (t - 0.74) / 0.36, 0.5, 1), t < 0.24 || t > 0.72);
  }
  /* 노리쇠: k 0 닫힘 → 0.22 들어 올림 → 0.5 끝까지 당김 → 0.78 밀어 넣음 → 1 눌러 닫음. 오른손이 따라간다 */
  function bolt(k, hand) {
    const li = k < 0.22 ? G.smooth(k / 0.22) : k > 0.8 ? 1 - G.smooth((k - 0.8) / 0.2) : 1, bk = k < 0.22 ? 0 : k < 0.5 ? G.smooth((k - 0.22) / 0.28) : k < 0.78 ? 1 - G.smooth((k - 0.5) / 0.28) : 0, a = li * 0.95, y = 0.042;
    pump.rotation.z = a; pump.position.set(sin(a) * y, y - cos(a) * y, bk * 0.075);
    if (!hand || !K.g.k) return;
    const F = K.g.k; p2.copy(F.p); p2.y -= y; p2.applyAxisAngle(az, a * 0.8); p2.y += y; p2.z += bk * 0.075;
    q2.setFromAxisAngle(az, a * 0.35).multiply(F.q);
    p2.applyQuaternion(gq).add(gp); q2.premultiply(gq);
  }

  /* ───── 짧은 동작(살펴보기·탄창 확인·발사 방식·부착물 달기·근접 공격) ───── 언제든 바로 끊긴다 */
  function start(name) {
    const C = CL.ACT[name]; if (!C || vr || !live() || next || hol > 0) return false;
    act = { C: C, n: name, t: 0, d: C.d, slot: '' }; tPrev = -1; return true;
  }
  function stop(quick) { if (!act) return; if (act.n === 'fit' && pend) { act = null; refit(true); } act = null; tailK = 1; tailS = quick ? 0.11 : 0.22; if (K.cls === 'bolt') bolt(0); else if (K.cls === 'pump') pump.position.z = 0; S.cov = 0; mag.matrix.identity(); S.sel = S.selTo; snap = Math.min(snap, 0.2); sp[0].copy(rp); sq[0].copy(rq); sp[1].copy(lp); sq[1].copy(lq); }
  const idle = () => { const P = G.player; return live() && !vr && K && !next && !(hol > 0) && draw > 0.9 && gun.visible && low < 0.1 && !(P.reloadT > 0) && !(P.healT > 0) && cyc > 1 && !(P.vehicle && P.vehicle.driver === P); };
  /* 살펴보기('look')와 탄창 확인('mag'). 할 수 있을 때만 참 */
  G.gunInspect = function (kind) {
    if (!idle() || G.player.ads > 0.25) return false;
    if (act && (act.n === 'look' || act.n === 'lookS')) { if (kind === 'look' && act.t < 0.45) { act.t = Math.max(act.t, 0.45); tPrev = act.t; return true; } stop(); if (kind !== 'mag') return true; }      // 다시 누르면 반대쪽 면으로, 한 번 더 누르면 그만
    if (act) return false;
    if (K.melee) return start('lookS');
    return start(kind === 'mag' ? (K.f.wheel ? 'drum' : K.mag ? 'mag' : 'port') : K.side ? 'lookS' : 'look');
  };
  G.gunActing = () => (act ? act.n : '');
  G.on('mode', (id) => { S.selTo = selOf(id); if (id !== cur) return; if (!(act && act.n === 'fit') && !(G.player.reloadT > 0) && start('mode')) return; S.sel = S.selTo; });
  G.on('melee', function () { melB = !melB; if (!vr && !(K.melee && G.meleeTick)) { if (start(K.melee ? (melB ? 'cutA' : 'cutB') : 'bash')) act.hit = true; } });
  G.on('match', () => { HD.reset(); low = loose = 0; doing = ''; draw = 0; act = null; seen1 = {}; tired = 0; });

  /* 조준할 때의 화각: 조준경이 있으면 배율에서, 없으면 총의 가늠자에 맞춘 값 */
  const BASE = Math.tan((36 * PI) / 180);
  function adsFov(W) { const z = aS && fit && fit.opt ? W.zoom || 1 : 1; const v = z > 1 ? (Math.atan(BASE / z) * 360) / PI : K.fov; return K.f.own && fit.opt && fit.opt.scope ? Math.min(v, K.fov) : v; }      // 저격총에 4배를 달아도 원래 조준경보다 배율이 줄지는 않는다

  /* ───── 매 프레임 ───── */
  G.updateGun = function (dt) {
    const P = G.player, W = G.wstat(cur) || G.WEAPONS[cur] || {}, on = G.state === 'play' || G.state === 'room', busy = P.reloadT > 0 || P.healT > 0, melee = K.melee, ex = (k) => 1 - Math.exp(-k * dt);
    refit();
    if (P.reloadT > 0 && !next) {
      const t = G.clamp(1 - P.reloadT / (P.reloadMax || W.reload || 1), 0, 1);
      if (!rlKind || t < tPrev - 0.05) {                       // 새로 시작했다
        if (act) stop(true); rlEmpty = !(P.mags[cur] > 0); rlKind = K.f.wheel ? 'wheel' : K.cls === 'pump' ? 'shell' : 'mag'; tPrev = -1; shK = -1; clip = rlKind === 'shell' ? null : CL.reload(K, rlEmpty);
        rlN = W.shellT ? Math.max(1, Math.round(((P.reloadMax || W.shellT) - 0.4) / W.shellT)) : Math.max(1, Math.min(8, Math.min((W.mag || 1) - (P.mags[cur] || 0), P.ammo || 1), Math.floor(((P.reloadMax || 2) * 0.72) / 0.26)));
      }
    } else if (rlKind) {
      if (rlKind === 'shell' && rlEmpty && W.shellT && P.mags[cur] > 0 && !next && cyc > 1) { cyc = 0.1; ejected = true; part('bolt'); }      // 빈 총에 넣었으면 펌프를 한 번 당겨 첫 발을 올린다
      rlKind = ''; clip = null; tPrev = -1; S.cov = 0; mag.visible = mag.userData.has; mag.matrix.identity(); if (K.cls === 'bolt') bolt(0); if (K.cls === 'pump') pump.position.set(0, 0, 0);
    }
    const rt = rlKind ? G.clamp(1 - P.reloadT / (P.reloadMax || W.reload || 1), 0, 1) : 0;
    if (!rlKind && !act) mag.visible = mag.userData.has;
    trigT -= dt; if (P.trig && on) trigT = Math.max(trigT, 0.12);
    propR.visible = propL.visible = strap.visible = false;
    S.trig += ((P.trig && on && !busy ? 1 : 0) - S.trig) * ex(P.trig ? 60 : 26); S.ham = Math.max(0, S.ham - dt * 9);
    if (K.f.wheel) { S.drum += (S.drumTo - S.drum) * ex(26); if (S.drum > 62.83) { S.drum -= 62.8319; S.drumTo -= 62.8319; } }

    /* 쏠 때마다 움직이는 조각. 탄이 떨어지면 뒤로 물러난 채 멈춘다 */
    const lock = K.slide && (K.side || (!vr && K.f.knob)) && P.mags[cur] <= 0 && (!rlKind || (vr && rt < 0.8)) && P.weapons[P.cur] === cur;
    sOff = Math.max(lock ? (K.side ? 1 : 0.92) : 0, sOff - dt * (K.side ? 15 : 17)); if (K.slide) slide.position.z = K.f.sdz * (sOff > 0.6 ? 1 - (1 - sOff) * 0.6 : sOff * 1.267);
    let cycB = false;
    if (cyc < 1.05 && !rlKind) {                                // 펌프·노리쇠: 쏜 뒤 당겼다 민다. 당기는 순간 탄피가 튀어나온다
      cyc += dt;
      if (K.cls === 'pump') { const k = G.clamp((cyc - 0.16) / 0.4, 0, 1); pump.position.z = 0.09 * (k < 0.42 ? G.smooth(k / 0.42) : k < 0.5 ? 1 : 1 - G.smooth((k - 0.5) / 0.5)); if (k > 0 && k < 0.5) kp.t = 0.05; else kp.t = 0; if (!ejected && cyc > 0.3) { ejected = true; G.ejectShell(cur); part('bolt'); jolt.v -= 0.3; kz.v += 0.4; } }
      else if (K.cls === 'bolt') { cycB = cyc > 0.16; if (!ejected && cyc > 0.5) { ejected = true; G.ejectShell(cur); part('bolt'); } }
      if (cyc >= 1.05) kp.t = 0;
    } else kp.t = 0;

    if (!vr) flat(P, dt, on, busy, rt, W, melee, cycB); else inHand(P, dt, rt, cycB);
    if (rlKind) tPrev = rt;
    sight.position.z = K.side && K.slide ? slide.position.z : 0;
    if (!act && !rlKind && S.sel !== S.selTo) S.sel = S.selTo;

    /* 조준 무늬의 가운데: PC에서는 총알이 가는 화면 한가운데, VR에서는 총이 가리키는 쪽 */
    if (lens.visible) {
      const c = lens.material.uniforms.uCen.value;
      if (vr) c.set(0, 0); else { prim.set(0, 0, -1).applyQuaternion(q2.copy(gun.quaternion).invert()); c.set(-prim.x / prim.z, -prim.y / prim.z); }
      const f = G.scene.fog.color, h = AR.U.hz.value; h.setRGB(f.r, f.g, f.b).multiplyScalar(0.9);
    } else AR.U.hz.value.copy(G.scene.fog.color).multiplyScalar(0.9);
    const z = AR.U.zn.value, h = AR.U.hz.value; z.setRGB(h.r * 0.45, h.g * 0.6, h.b * 0.85);

    /* 불꽃과 빛 */
    viewScale();
    const U = AR.U; mw.set(0, K.at.bore, G.muzzleZ);
    if (U.fk.value > 0.001) {
      U.fk.value = Math.max(0, U.fk.value - dt * 20);
      if (vr) U.fl.value.copy(G.camera.worldToLocal(G.getMuzzle(cw))); else U.fl.value.copy(mw).applyQuaternion(gun.quaternion).add(gun.position).applyMatrix4(SC);
    }
    if (vr) FX.light(G.camera.worldToLocal(G.getMuzzle(cw))); else { mw.applyQuaternion(gun.quaternion).add(gun.position); FX.light(mw.set(mw.x * sk, mw.y * sk + 0.03, mw.z - 0.12)); }
    FX.tick(dt, gun.visible);
    AR.R.blend(dt); AR.L.blend(dt);

    if (!on) { P.hurtT = Math.max(0, P.hurtT - dt); P.hurtDirT = Math.max(0, P.hurtDirT - dt); }   // 쓰러진 뒤에도 붉은 화면이 남지 않게 여기서 마저 지운다
    const hurt = G.hurtEdge ? (G.inVR ? Math.max(0, P.hurtT) * 0.16 : 0) : Math.max(0, P.hurtT) * 0.7 + (P.alive && P.hp < 30 && G.state === 'play' ? 0.1 : 0), storm = (G.stormK || 0) * (G.hurtEdge ? 0.1 : 0.2);
    tint.material.color.setHex(hurt >= storm ? 0xe5484d : 0xf2742d);
    tint.material.opacity = Math.max(hurt, storm); tint.visible = tint.material.opacity > 0.005 && !(G.inVR && G.XU);      // VR에서는 xrhud.js가 활과 경보로 알린다(화면을 덮는 색을 얼굴에 붙이지 않는다)
    arc.material.opacity = G.clamp(P.hurtDirT * 1.5, 0, 1); arc.visible = G.inVR && P.hurtDirT > 0;      // PC는 hud.js가 화면에 맞은 방향을 그린다
    if (arc.visible) { arc.material.color.setHex(G.pal().foeHex); arc.rotation.z = G.angDiff(Math.atan2(P.fx, P.fz), P.hurtFrom); }   // 색 구분 보정에서는 밝은 호박색(붉은색은 적색약에 어둡게 보인다)

    if (G.inVR) {
      const txt = busy ? '···' : melee ? '–' : String(P.mags[P.weapons[P.cur]]);
      if (txt !== lastAmmo && G.ammoDisp.visible) {      // VR 탄약판은 xrhud.js가 그린다
        lastAmmo = txt;
        ammoCtx.clearRect(0, 0, 128, 64);
        ammoCtx.fillStyle = 'rgba(20,34,43,0.85)'; ammoCtx.fillRect(0, 0, 128, 64);
        ammoCtx.fillStyle = txt === '0' ? G.pal().bad : '#eef3f1';
        ammoCtx.font = "700 46px 'Martian Mono', Consolas, monospace"; ammoCtx.textAlign = 'center'; ammoCtx.textBaseline = 'middle';
        ammoCtx.fillText(txt, 64, 34);
        ammoTex.needsUpdate = true;
      }
    }
    if (++warmN % 9 === 0 && queue && !vrBusy()) {              // 한 자루를 세 걸음에 나눠 빚는다: 모양 → 손 자리 → 한 덩어리
      const id = queue[queue.length - 1];
      if (!id) queue = null; else if (!MODELS[id]) queue.pop(); else if (warmS === 0) { if (G.gunModel && G.gunModel[id]) G.gunBuild(id, LOW ? 1 : 2); warmS = 1; } else if (warmS === 1) { kit(id); warmS = 2; } else { const k = kit(id), f = fitOf(k); if (!G.gunMesh.has(k, f)) G.gunMesh(k, f); queue.pop(); warmS = 0; }
    }
    if (warmN % 20 === 0 && trigT <= 0 && P.weapons) for (const id of P.weapons) if (id && id !== cur && MODELS[id]) { const k = kit(id), f = fitOf(k); if (!G.gunMesh.has(k, f)) { G.gunMesh(k, f); break; } }      // 메고 있는 다른 총도 미리 빚어 두어 바꿔 들 때 걸리지 않게 한다
  };
  let warmN = 0, warmS = 0, queue = ['sniper', 'autoshot', 'burst', 'lmg', 'dmr', 'pdw', 'revolver', 'shotgun', 'smg', 'rifle'];
  const vrBusy = () => G.state === 'play' && (trigT > 0 || G.player.reloadT > 0);

  /* PC: 화면 오른쪽 아래에 든 총 */
  let x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0;
  const plus = (T, k) => { x += T[0] * k; y += T[1] * k; z += T[2] * k; rx += T[3] * k; ry += T[4] * k; rz += T[5] * k; };
  function flat(P, dt, on, busy, rt, W, melee, cycB) {
    const f = K.f, h = HIP[K.id] || f.hip, w = f.w, cam = G.camera, ex = (k) => 1 - Math.exp(-k * dt), O = fit.opt, vault = !!(G.mantle && G.mantle.on), thrown = HD.thrown();
    const canAim = P.adsWant && !busy && on && !melee && !next && draw > 0.6 && !(thrown < 0.35) && !(G.nadeAiming && G.nadeAiming()) && !(P.vehicle && P.vehicle.driver === P);
    P.ads += ((canAim ? 1 : 0) - P.ads) * ex(W.aim || 17 / Math.pow(w, 0.7));
    if (canAim !== wasAds) { aim.v += canAim ? -0.16 : 0.12; wasAds = canAim; }                       // 눈앞에 멈출 때 한 번 눌렸다 자리를 잡는다
    const a = P.ads, hipK = 1 - a, v = P.speed || 0;

    /* 짧은 동작은 쏘기·조준·달리기·치료가 끼어들면 바로 끊는다 */
    if (act) {
      const C = act.C; act.t += dt / act.d;
      if (act.n === 'fit' && pend && act.t >= C.at) refit(true);
      if (act && ((!C.aim && !act.hit && canAim) || P.trig || busy || next || hol > 0 || P.swim || vault || thrown < 0.4 || (P.sprint && v > 4.4 && act.t > 0.05 && act.n !== 'fit' && !act.hit) || !on)) stop(true);
      else if (act && act.t >= 1) { const n = act.n; act = null; mag.matrix.identity(); S.cov = 0; if (n === 'port' && K.cls === 'bolt') bolt(0); tPrev = -1; }
    }
    /* 무엇을 하는 중인가. 바뀌면 지금 손의 자리에서 새 자리로 이어 간다 */
    const throwOn = thrown < 0.5 || (G.nadeAiming && G.nadeAiming()), now = P.down ? 'down' : HD.revving() ? 'help' : P.healT > 0 ? 'heal' + P.healKind : throwOn ? 'throw' : P.swim ? 'swim' : vault ? 'climb' : rlKind ? 'reload' : cycB && cyc < 1 ? 'bolt' : act ? act.n : '';
    if (now !== doing) { sp[0].copy(AR.R.p); sq[0].copy(AR.R.q); sp[1].copy(AR.L.p); sq[1].copy(AR.L.q); snap = 0; doing = now; if (now !== 'swim') HD.in = 0; }
    snap = Math.min(1, snap + dt / 0.17);
    const free = now.charCodeAt(0) === 104 || now === 'throw' || now === 'swim' || now === 'climb' || now === 'down' || now === 'help';   // 손이 총을 놓았다(치료·던지기·헤엄·담 넘기)

    /* 총을 내려 두는 정도 */
    const drive = P.vehicle && P.vehicle.driver === P, fly = (P.glide || P.deploy) && trigT <= 0;
    low += ((free || drive || fly ? 1 : 0) - low) * ex(free ? 15 : 11); loose += ((free ? 1 : 0) - loose) * ex(18);

    /* 걸음과 달리기 */
    const dash = P.sprint && v > 4.4 && !P.air && a < 0.2 && trigT <= 0 && !busy && !throwOn && !next && draw > 0.7 && !act && !(P.slideT > 0);
    spk += ((dash ? 1 : 0) - spk) * ex(dash ? 8 : trigT > 0 ? 24 : 12);
    tired = G.clamp(tired + dt * (P.sprint && v > 4.4 ? 0.13 : v > 2 ? -0.05 : -0.11), 0, 1);      // 오래 달릴수록 숨이 차서 총이 크게 오르내린다
    const mv = P.air || P.vehicle ? 0 : Math.min(1, v / 3.6);
    ph += dt * (v > 0.3 && !P.air ? (P.prone ? 3.4 : 5.2) + v * 0.95 : 0);
    if (ph > 62.8318) ph -= 62.8318;
    const bw = mv * (1 - 0.9 * a) * (1 + 1.4 * spk) * (P.crouch ? 0.7 : 1), bx = sin(ph) * 0.0075 * bw, by = -Math.abs(cos(ph)) * 0.0085 * bw + 0.004 * bw;

    /* 무게감: 고개를 돌리면 총이 늦게 따라오다 살짝 넘친다. 무거울수록 더 늦고 더 오래 출렁인다 */
    const yaw = G.rig.rotation.y, pit = cam.rotation.x;
    if (swLast === null) swLast = [yaw, pit];
    let dy = yaw - swLast[0]; dy = ((dy + PI) % 6.2832 + 6.2832) % 6.2832 - PI;
    const dp = pit - swLast[1]; swLast[0] = yaw; swLast[1] = pit;
    const g = G.clamp(dt, 0.004, 0.05);
    wx.w = wy.w = 15.5 / Math.pow(w, 0.45); wx.t = G.clamp((dy / g) * 0.0125 * w, -0.06, 0.06); wy.t = G.clamp((-dp / g) * 0.011 * w, -0.045, 0.045);
    if (Math.abs(dy) > 0.6) wx.t = 0;                          // 자리를 옮기며 방향이 바뀐 것은 무게로 치지 않는다
    lat.t = G.clamp((P.vx * -P.fz + P.vz * P.fx) * 0.011, -0.055, 0.055) * (P.air ? 0.4 : 1); lon.t = G.clamp((P.vx * P.fx + P.vz * P.fz) * 0.0032, -0.012, 0.018) * (P.air ? 0.3 : 1);
    if (wasAir && !P.air) dip.v -= G.clamp(-vyLast * 0.085, 0.12, 1.25) * Math.sqrt(w);           // 착지: 총이 툭 내려앉는다
    if (!wasAir && P.air && P.vy > 1) dip.v += 0.22;
    wasAir = P.air; vyLast = P.air ? P.vy : 0;
    springs(dt);

    /* 총 바꾸기: 내리고(0.13초) → 올린다. 처음 주운 총은 들면서 손잡이를 한 번 당긴다 */
    if (hol > 0) { hol += dt / 0.13; if (hol >= 1) { put(next); draw = 0; } }
    if (draw < 1) { draw = Math.min(1, draw + dt / (W.draw ? Math.max(0.24, W.draw) : 0.4 * Math.pow(w, 0.6))); if (draw >= 1 && !seen1[cur] && G.state === 'play') { seen1[cur] = 1; if (f.knob && K.slide && !busy && !P.sprint && !canAim && trigT <= 0 && P.mags[cur] > 0) start('first'); } }
    leanK += ((P.lean || 0) - leanK) * ex(12); slT += ((P.slideT > 0 ? 1 : 0) - slT) * ex(P.slideT > 0 ? 14 : 8); prK += ((P.prone ? 1 : 0) - prK) * ex(9);

    const sw = 1 - 0.82 * a, bT = 1.35 + 1.5 * tired, bA = 1 + 2.4 * tired, br = sin(G.now * bT) * 0.0016 * (1 - 0.7 * a) * bA, brx = sin(G.now * bT * 0.5) * 0.0011 * (1 - 0.7 * a) * bA, rk = 1 - 0.7 * a;
    x = h[0] + brx; y = h[1] + br; z = h[2]; rx = h[3] + br * 1.6; ry = h[4]; rz = h[5];
    x += bx + wx.x * 0.9 * sw - lat.x * 0.25 * hipK; y += by + wy.x * sw + dip.x * 0.55 * (1 - 0.6 * a) + jolt.x * 0.5; z += lon.x * hipK;
    rx += wy.x * 0.9 * sw + dip.x * 0.5 * hipK + sin(ph * 2) * 0.004 * bw - jolt.x * 0.35; ry += wx.x * 1.5 * sw + sin(ph) * 0.006 * bw; rz += -wx.x * 1.1 * sw - lat.x * (1 - 0.65 * a) + sin(ph) * 0.013 * bw;
    if (P.crouch && hipK > 0.01) { x -= 0.012 * hipK; y += 0.012 * hipK; rz += 0.05 * hipK; }
    if (slT > 0.01) { const s = slT * hipK; x -= 0.03 * s; y += 0.018 * s; rx += 0.07 * s; rz -= 0.34 * s; ry += 0.12 * s; }      // 미끄러질 때: 몸을 뒤로 젖히며 총을 눕힌다
    if (prK > 0.01) { const s = prK * hipK, c = v > 0.2 ? 1 : 0; x -= 0.018 * s; y += (0.014 - 0.012 * c * Math.abs(sin(ph))) * s; rz += (0.14 + 0.09 * c * sin(ph)) * s; ry += 0.08 * c * sin(ph) * s; rx += 0.05 * c * s; }      // 기어갈 때는 팔꿈치를 번갈아 내디딘다
    if (Math.abs(leanK) > 0.01) { rz += 0.16 * leanK * (0.35 + 0.65 * hipK); x += 0.012 * leanK * hipK; }
    /* 달리기: 긴 총은 가슴 앞에 비껴 들고 총구를 왼쪽 아래로, 권총은 끌어당겨 내린다 */
    if (spk > 0.001) {
      const s = spk, c = sin(ph), c2 = sin(ph * 2), m = Math.min(1.25, w);
      if (K.side || melee) { x += (-0.01 + 0.014 * c) * s; y += (-0.012 + 0.012 * c2) * s; z += 0.06 * s; rx += (-0.34 + 0.06 * c2) * s; ry += (0.24 + 0.06 * c) * s; rz += (0.12 + 0.04 * c) * s; }
      else { x += (0.012 + 0.024 * c * m) * s; y += (0.026 + 0.014 * c2 * m) * s; z += (0.0 + 0.012 * c2) * s; rx += (-0.12 + 0.05 * c2 * m) * s; ry += (0.7 + 0.075 * c * m) * s; rz += (0.3 - 0.07 * c * m) * s; }
    }
    if (rlKind) { const T = CL.track(clip ? clip.g : CL.SHELL, rlKind === 'shell' && W.shellT ? Math.min(0.5, rt * (P.reloadMax || 1) * 0.24) : rt, T6); for (let j = 0; j < 6; j++) tail[j] = T[j]; tailK = 1; tailS = 0.24; plus(T, 1); }
    else if (act) { const T = CL.track(act.C.g, G.clamp(act.t, 0, 1), T6), e = act.C.aim ? 1 - 0.75 * a : 1; for (let j = 0; j < 6; j++) tail[j] = T[j] * e; plus(T, e); tailK = 0; }
    else if (tailK > 0) { tailK = Math.max(0, tailK - dt / tailS); plus(tail, G.smooth(tailK)); }      // 재장전이 끝나거나 끊기면 그 자세에서 부드럽게 돌아온다
    if (cycB && doing === 'bolt') { const c = sin(PI * G.clamp((cyc - 0.16) / 0.82, 0, 1)); rz += -0.1 * c * hipK; rx += 0.05 * c * hipK; x -= 0.012 * c * hipK; }
    /* 벽 앞: 총구가 벽에 닿지 않게 당겨서 왼쪽 아래로 비껴 든다. 여섯 프레임에 한 번만 잰다 */
    if (++wallN % 6 === 0 && G.rayWorld && on) { cam.getWorldPosition(mw); cam.getWorldDirection(cw); const need = (K.side ? 0.7 : 0.62 - K.muzzle * 0.5) + fit.muz, d = G.rayWorld(mw.x, mw.y, mw.z, cw.x, cw.y, cw.z, 1.3); wall = G.clamp((need - d) / 0.45, 0, 1); wallD = d < 1.25 ? d / (0.45 - K.muzzle + fit.muz) : 9; FX.near = G.clamp(d * 0.75, 0.3, 1); }
    nw += ((hipK > 0.5 && trigT <= 0 && !rlKind && !free && !melee && on && !act ? wall : 0) - nw) * ex(trigT > 0 ? 20 : 8);
    if (nw > 0.01) { z += 0.1 * nw; x += 0.004 * nw; y -= 0.004 * nw; rx -= 0.2 * nw; ry += 0.62 * nw; rz += 0.22 * nw; }
    gp.set(x, y, z);
    if (a > 0.001) {                                           // 조준: 가늠자·조준경의 축을 눈의 축에 맞춘다
      const sy = O ? fit.y + O.h * fit.k : K.sight, ez = O ? fit.z + O.z * fit.k : f.eyez !== undefined ? f.eyez : 0, d = O ? (K.side ? Math.max(0.3, O.eye) : O.eye) : f.ads || (K.side ? 0.42 : 0.24), e = a;
      p2.set(brx * 0.5 + wx.x * 0.1 + bx, -sy + br * 0.5 + aim.x * 0.12 + wy.x * 0.1 + dip.x * 0.12 + by, -d - ez);
      gp.lerp(p2, e); rx *= 1 - e; ry *= 1 - e; rz *= 1 - e;
      const mid = sin(PI * G.clamp(a, 0, 1)); gp.y -= mid * 0.012; gp.z += mid * 0.01; rz -= mid * 0.05; rx += aim.x * 0.05 * a;
      rz += (-wx.x * 0.5 - lat.x * 0.4) * a;
    }
    const ra = RC.a; gp.z += kz.x * 0.62 * (0.5 + 0.5 * hipK); gp.y += kp.x * 0.012 * rk; rx += kp.x * 0.42 * (ra + (1 - ra) * hipK); rz += kr.x * 0.35 * rk; ry += ky.x * 0.25 * rk;
    if (a > 0.5) gp.y -= sin(kp.x * 0.42 * ra) * 0.1;
    if (O && O.mode === 2 && a > 0.5) { gp.x += (kr.x * 0.004 + ky.x * 0.006) * a; gp.y += kp.x * 0.004 * a; }
    if (hol > 0 || draw < 1) { const T = hol > 0 ? CL.track(CL.DOWN, hol, T6) : CL.track(CL.UP[melee ? 'melee' : K.side ? 'side' : w > 1.12 ? 'heavy' : 'long'], draw, T6); gp.x += T[0]; gp.y += T[1]; gp.z += T[2]; rx += T[3]; ry += T[4]; rz += T[5]; }
    if (low > 0.002) { gp.addScaledVector(LOWP, low); rx -= 0.7 * low; ry += 0.25 * low; }
    gq.setFromEuler(ge.set(rx, ry, rz));
    gun.position.copy(gp); gun.quaternion.copy(gq);

    /* 두 손 */
    if (free) {
      if (now === 'down') HD.down(); else if (now === 'help') HD.help(); else if (now === 'throw') HD.throwing(dt); else if (now === 'swim') HD.swim(dt); else if (now === 'climb') HD.climb(); else HD.heal(P.healKind || 'med', G.clamp(1 - P.healT / (P.healMax || 1), 0, 1));
    } else {
      if (K.g.r) onGun(K.g.r, rp, rq);
      if (!(clip && clip.r)) AR.R.pose(act && act.n === 'mode' && act.t < 0.62 && AR.R.has(K.id + ':s') ? K.id + ':s' : K.id + (trigT > 0 || a > 0.4 ? ':t' : ':g'), null, 0.08);
      if (rlKind) reload(P, rt, W);
      else if (act) { run(act.C, G.clamp(act.t, 0, 1), act.d); if (act) tPrev = act.t; }
      else if (K.g.l) { spot('h', lp, lq); if (hol > 0 || draw < 0.55) { spot('u', p2, q2); lp.lerp(p2, hol > 0 ? 0 : 1 - G.smooth(draw / 0.55)); } AR.L.pose(holdL, null, 0.12); }
      if (!K.g.l) { const F = HD.frames().gdL; lp.copy(F.p); lp.x += bx * 1.5 - 0.04 * spk * sin(ph); lp.y += by - 0.1 * (hol > 0 ? hol : 0) + 0.03 * spk * cos(ph); lq.copy(F.q); AR.L.pose('fist', null, 0.15); }      // 칼을 들면 왼손은 가슴 앞에 주먹으로
      if (K.cls === 'bolt' && !act) {
        const c = cycB && !rlKind ? G.clamp((cyc - 0.3) / 0.5, 0, 1) : rlKind ? -1 : 0;
        if (c >= 0) bolt(c, true);
        const k = rlKind ? Math.max(st(rt, 0.0, 0.05) * (1 - st(rt, 0.2, 0.28)), st(rt, 0.68, 0.74) * (1 - st(rt, 0.88, 0.94))) : cycB ? st(cyc, 0.16, 0.3) * (1 - st(cyc, 0.82, 0.98)) : 0;
        if (k > 0) { if (rlKind) bolt(rt < 0.5 ? G.clamp((rt - 0.02) / 0.2, 0, 0.5) : G.clamp(0.5 + (rt - 0.74) / 0.36, 0.5, 1), true); rp.lerp(p2, k); rq.slerp(q2, k); AR.R.pose(k > 0.3 ? 'knob' : K.id + ':g', null, 0.09); }
      }
    }
    if (snap < 1) { const e = G.smooth(snap); rp.lerp(sp[0], 1 - e); rq.slerp(sq[0], 1 - e); lp.lerp(sp[1], 1 - e); lq.slerp(sq[1], 1 - e); }
    if (free) { AR.R.place(rp, rq, elR.set(0.25 + rp.x * 0.25, -0.5, rp.z + 0.5)); AR.L.place(lp, lq, now === 'healbandage' ? elL.set(-0.34, -0.38, -0.12) : elL.set(-0.3 + 0.45 * (lp.x + 0.05), -0.47, lp.z + 0.44)); }
    else if (K.side && !melee) { const c = 0.05 + 0.05 * a; AR.R.place(rp, rq, elR.set(0.2 + c + rp.x * 0.5, -0.46, rp.z + 0.34)); AR.L.place(lp, lq, elL.set(-0.26 - c + 0.5 * (lp.x + 0.05), -0.45, lp.z + 0.32)); }      // 두 팔이 V자로 모인다
    else { AR.R.place(rp, rq, elR.set((K.cls === 'pump' ? 0.32 : 0.22) + rp.x * 0.35, -0.44, rp.z + (K.cls === 'pump' ? 0.36 : 0.5))); const c = G.clamp((lp.z + 0.5) / 0.25, 0, 1); AR.L.place(lp, lq, elL.set(-0.24 + 0.45 * (lp.x + 0.05) - 0.1 * c, -0.42 - 0.12 * c, lp.z + 0.44 - 0.24 * c)); }      // 손이 몸 가까이 오면 팔꿈치를 낮춰 팔이 눈앞을 가리지 않게
    if (strap.visible) { const m = AR.L.fore; hm.compose(m.position, m.quaternion, ONE); const u = strap.userData.w; strap.matrix.copy(hm); strap.geometry.setDrawRange(0, Math.ceil(u * 10) * AR.wrapN); }

    /* 시야. 배율 조준경은 렌즈 안만 확대하고 바깥은 조금만 좁힌다(확대 그림의 화각은 G.scopeFov) */
    const base = G.opt.fov || 72, vf = melee ? base : adsFov(W), pip = O && O.mode === 2 && !G.scopeFlat; G.scopeFov = pip ? vf : 0;
    const fov = G.state === 'title' ? G.LB.fov : G.winCam && G.LB.win ? G.LB.win : base + ((pip ? Math.max(vf, base * (O.zoom > 2 ? 0.7 : 0.78)) : vf) - base) * a;     // 개인 대기실은 인물 사진처럼 좁은 화각으로
    if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const vis = (on || G.state === 'over') && !G.spec && !(G.scopeFlat && G.scoped > 0.5) && !G.winCam;
    gun.visible = seen = vis && !P.down && !(low > 0.97 && !(P.reloadT > 0)); AR.group.visible = vis && !(low > 0.97 && !free);       // 기절해 있는 동안은 총이 보이지 않고, 땅을 짚은 두 손만 보인다
    AR.R.show(true); AR.L.show(true);
  }
  let nw = 0, wall = 0, wallN = 0, seen = true;
  /* 다른 파일이 'tick'에서 총을 더 움직였으면(손도끼 휘두르기·둘러보기) 쥔 손도 따라간다. scope.js가 그리기 직전에 부른다 */
  G.gunAfter = function () {
    if (AR && AR.sleeves) AR.sleeves();
    if (!K) return;
    if (hol > 0 && !vr) for (const c of gun.children) if (c.isMesh && MINE.indexOf(c) < 0) c.visible = false;
    viewScale();
    /* 다른 모듈이 총을 숨겼거나(탈것 뒤에서 보기·비행) 카메라가 몸에서 떨어져 있으면 팔도 함께 숨긴다 */
    if (!vr && AR.group.visible && ((seen && !gun.visible) || Math.abs(G.camera.position.x) + Math.abs(G.camera.position.z) > 0.7)) gun.visible = AR.group.visible = false;
    if (!AR.group.visible || doing.charCodeAt(0) === 104 || doing === 'throw' || doing === 'swim' || doing === 'climb' || doing === 'down' || doing === 'help') return;
    if (gun.position.distanceToSquared(gp) < 1e-9 && Math.abs(gun.quaternion.dot(gq)) > 1 - 1e-9) return;
    hm.compose(gun.position, gun.quaternion, ONE).multiply(im.compose(gp, gq, ONE).invert());
    rp.applyMatrix4(hm); rq.premultiply(q2.setFromRotationMatrix(hm)); AR.R.place(rp, rq, elR);
    if (K.g.l && AR.L.mesh.visible) { lp.applyMatrix4(hm); lq.premultiply(q2); AR.L.place(lp, lq, elL); }
    gp.copy(gun.position); gq.copy(gun.quaternion);
  };

  /* VR: 컨트롤러 손에 든 총. 팔꿈치는 몸에서 어림하고, 왼손은 받쳤을 때만 총에 보인다 */
  const hw2 = V(), fw = V();
  function inHand(P, dt, rt, cycB) {
    P.ads = 0; springs(dt); doing = ''; act = null; low = loose = 0; G.scopeFov = 0;
    gp.copy(home); gp.z += kz.x * 0.6; gp.y += kp.x * 0.008; gq.setFromEuler(ge.set(kp.x * 0.4, 0, kr.x * 0.2));
    gun.position.copy(gp); gun.quaternion.copy(gq);
    gun.visible = AR.group.visible = !P.down && !P.swim;       // 헤엄치는 동안에는 총을 등에 멘다
    onGun(K.g.r, rp, rq); AR.R.pose(K.id + (P.trig || trigT > 0 ? ':t' : ':g'), null, 0.07);
    if (rlKind) reload(P, rt, G.wstat(cur) || {}); else if (K.g.l) spot('h', lp, lq);
    propL.visible = false;
    if (K.cls === 'bolt' && cycB && !rlKind) bolt(G.clamp((cyc - 0.3) / 0.5, 0, 1), false);
    /* 몸에서 어림한 팔꿈치: 머리에서 아래로 48 cm, 옆으로 21 cm */
    G.camera.getWorldPosition(hw2); G.camera.getWorldDirection(fw); fw.y = 0; if (fw.lengthSq() < 1e-4) fw.set(P.fx, 0, P.fz); fw.normalize();
    const s = G.opt.lefty ? -1 : 1, grp = AR.group;
    el.set(hw2.x - fw.z * 0.21 * s - fw.x * 0.06, hw2.y - 0.48, hw2.z + fw.x * 0.21 * s - fw.z * 0.06); grp.worldToLocal(elR.copy(el));
    onGun(K.g.r, rp, rq); AR.R.place(rp, rq, elR); AR.R.show(true);
    const two = !!P.steady && !!K.g.l; AR.L.show(two);
    if (two) {
      if (rlKind) { spot('h', lp, lq); }
      el.set(hw2.x + fw.z * 0.21 * s - fw.x * 0.06, hw2.y - 0.48, hw2.z - fw.x * 0.21 * s - fw.z * 0.06); grp.worldToLocal(elL.copy(el));
      AR.L.pose(holdL, null, 0.1); AR.L.place(lp, lq, elL);
    }
    AR.two = two;
  }
  G.gunDbg = () => ({ K: K, fit: fit, act: act, S: S, one: one, lens: lens, gun: gun, clip: clip, hip: HIP, cyc: cyc, doing: doing, sk: sk, sz: sz, low: low, tired: tired, go: start });      // 시험용
})();
