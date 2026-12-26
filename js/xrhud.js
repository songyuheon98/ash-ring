/* 잿빛 고리 · xrhud — VR 경기 표시: 총 옆의 탄약판, 맞힌 표시, 맞은 방향, 처치 소식, 구역·폭풍·경보, 물자 비교 카드, 회복·일으키기 고리, 던지는 길, 차 계기, 소리 자막
   화면에 붙은 HUD는 없다. 모두 물건 곁에 있거나(총·물자·동료·차) 천천히 뒤따라오는 자리에 있고, 조준하는 가운데는 비워 둔다. 글자는 각도로 잰다(1.0 = 1도) */
(function () {
  'use strict';
  const G = window.G, P = G.player, U = G.XU, K = U.K;
  const o = new THREE.Vector3(), d = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3();
  const F1 = U.F(), F2 = U.F();
  let laser, dot, vig, B, Z;                                   // B 늘 보이는 묶음, Z 물체에 가려지는 묶음

  /* ── 손 ── 지도 든 손: 손등을 위로 한 펼친 손과 소매. 그립을 쥐면 주먹. (손 전체를 맡는 파일이 있으면 그쪽을 쓰고 이것은 숨긴다)
     색은 gun.js의 손과 같은 식으로 차림새를 따른다(맨손이면 살색, 소매는 웃옷 색) */
  function gloves() {
    const GL = 0x2a2a2c, SL = 0x4d5340, STRAP = ['box', 0x1c1c1e, 0, 0.003, 0.034, 0.078, 0.008, 0.028], ARM = ['bone', SL, 0, -0.014, 0.06, 0.02, -0.07, 0.3, 0.04, 0.05];
    const mk = (hand) => (G.handBuild ? G.handBuild([STRAP], hand.concat([ARM])) : G.assemble(hand.concat([STRAP, ARM]))), F = G.fingerParts;
    const open = [['sph', GL, 0, -0.012, 0.012, 0.042, 0.016, 0.05], ['sph', GL, 0.002, -0.014, 0.058, 0.03, 0.021, 0.03]].concat(F([0.034, -0.014, 0.022], [0.057, -0.018, -0.01], [0.064, -0.025, -0.036], 0.0118));
    [-0.03, -0.01, 0.01, 0.03].forEach((fx, k) => { open.push.apply(open, F([fx, -0.011, -0.03], [fx * 1.06, -0.017, -0.068], [fx * 1.09, -0.031, -0.094 + (k === 0 ? 0.008 : 0)], k ? 0.0096 : 0.0086)); });
    G.offGlove = new THREE.Mesh(mk(open), new THREE.MeshLambertMaterial({ vertexColors: true }));
    const fist = [['sph', GL, 0, -0.024, -0.002, 0.043, 0.03, 0.042], ['sph', GL, 0.002, -0.014, 0.058, 0.03, 0.021, 0.03]].concat(F([0.036, -0.02, 0.014], [0.034, -0.04, -0.028], [0.004, -0.05, -0.044], 0.0118));
    [-0.03, -0.01, 0.01, 0.03].forEach((fx, k) => { fist.push.apply(fist, F([fx, -0.016, -0.04], [fx, -0.05, -0.032], [fx * 0.92, -0.052, -0.002], k ? 0.0098 : 0.0088)); });
    G.offFist = new THREE.Mesh(mk(fist), G.offGlove.material);
    if (G.dressHands) G.dressHands();
    G.offFist.visible = false;
  }

  G.initXRHud = function () {
    B = U.Bo; Z = U.Bz;
    gloves();
    const lg = new THREE.BoxGeometry(0.002, 0.002, 1);
    lg.translate(0, 0, -0.5);
    laser = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: 0xf2542d, transparent: true, opacity: 0.3, fog: false, depthWrite: false, toneMapped: false }));
    laser.visible = false; G.gun.add(laser);
    dot = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a36, fog: false, depthTest: false, transparent: true, opacity: 0.9, toneMapped: false }));
    dot.renderOrder = 44; dot.visible = false; G.scene.add(dot);
    /* 스틱으로 움직이는 동안 시야 바깥쪽을 어둡게(멀미 줄이기). 움직임을 맡은 파일이 따로 하면(G.vrVignette) 쉰다 */
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 26, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    vig = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    vig.position.z = -0.35; vig.renderOrder = 49; vig.frustumCulled = false; vig.visible = false;
    G.camera.add(vig);
    G.hudOff = () => { laser.visible = dot.visible = vig.visible = false; };
  };

  /* ── 탄약판 ── 총몸 왼쪽(왼손잡이면 오른쪽)에 붙은 작은 판. 눈 쪽으로 기울어 있어 겨눈 채로도 곁눈으로 읽힌다 */
  const AF = U.F(), eu = new THREE.Euler(), MODE = { single: ['단발', 1], burst: ['점사', 3], auto: ['연사', 5] }, STEP = { out: '새 탄창', in: '탄창 끼우기', bolt: '노리쇠 당기기' };
  const rv = new THREE.Vector3(), uv = new THREE.Vector3();
  /* 겨누는 중인가(0~1): 가늠자가 눈에서 45 cm 안에 있고, 눈길과 총이 한 줄로 서 있다. 그때 판은 숫자만 남기고 탄창 높이로 내려가 과녁 둘레를 비운다. 총을 내리면 0.3초 뒤에 돌아온다 */
  let aimK = 0, aimT = 0; const ep = new THREE.Vector3(), gp = new THREE.Vector3();
  function sighting(dt) {
    const e = G.gun.matrixWorld.elements, c = G.camera.matrixWorld.elements;
    v.set(0, 0.09, 0).applyMatrix4(G.gun.matrixWorld).sub(w.setFromMatrixPosition(G.camera.matrixWorld));
    const l = v.length() || 1, on = l < (aimT > 0 ? 0.52 : 0.45) && -(v.x * c[8] + v.y * c[9] + v.z * c[10]) / l > 0.9 && e[8] * c[8] + e[9] * c[9] + e[10] * c[10] > 0.94 && -(v.x * e[8] + v.y * e[9] + v.z * e[10]) / l > 0.93;
    aimT = on ? 0.3 : Math.max(0, aimT - dt);
    aimK += ((aimT > 0 ? 1 : 0) - aimK) * (1 - Math.exp(-14 * dt)); if (aimT > 0) U.aimAt = G.now;
  }
  function ammo(dt) {
    if (G.ammoDisp) G.ammoDisp.visible = false;                // 예전 표시(탄이 줄 때마다 캔버스를 다시 그렸다)는 쓰지 않는다
    const id = P.weapons[P.cur], W0 = G.WEAPONS[id];
    if (!G.gun.visible || U.ptr.R.point || G.gun.parent === G.camera || !W0 || !P.alive || (G.state !== 'play' && G.state !== 'room')) return;
    const W = G.wstat ? G.wstat(id) || W0 : W0, L = G.opt.lefty ? -1 : 1, s0 = Math.min(1.15, U.opt('vrText'));
    if (W0.slot === 'melee') return;
    G.gun.updateWorldMatrix(true, false); sighting(dt); const ak = aimK, ly = 0.075 - 0.062 * ak;
    const s = s0 * G.clamp(G.camera.getWorldPosition(ep).distanceTo(gp.set(-0.066 * L, ly, 0.03).applyMatrix4(G.gun.matrixWorld)) / 0.4, 0.34, 1), lx = -(0.021 + 0.045 * s + 0.014 * ak) * L;      // 총을 눈에 대면 판이 코앞이라 지도와 앞을 가린다: 보이는 크기가 커지지 않게 줄인다. 글자를 키우면 총 반대쪽으로만 넓어진다. 겨눌 때는 개머리판에 가리지 않을 만큼만 내려간다
    eu.set(-0.5, 0.3 * L, 0); rv.set(1, 0, 0).applyEuler(eu); uv.set(0, 1, 0).applyEuler(eu);
    U.onto(AF, G.gun.matrixWorld, lx, ly, 0.03, rv.x * 0.001 * s, rv.y * 0.001 * s, rv.z * 0.001 * s, uv.x * 0.001 * s, uv.y * 0.001 * s, uv.z * 0.001 * s);      // 1 = 1 mm
    const mag = P.mags[id] || 0, cap = W.mag || W0.mag || 1, rel = P.reloadT > 0, step = G.vrReloadStep, low = mag <= Math.max(1, cap * 0.25);
    const pa = 1 - ak, fr = low && !rel && !step;
    U.plate(Z, AF, 0, 0, 92, 40, 7, K.ink, 0.15 + 0.71 * pa); U.plate(Z, AF, 0, 0, 92, 40, 7, fr ? K.amber : K.dim, (fr ? 0.95 : 0.4) * pa, 'frame');
    if (rel || step) {                                         // 재장전: 할 일(손으로 갈 때)이나 남은 정도
      const auto = G.vrReloadK > 0, sh = step && W0.shellT, t = auto ? '저절로 장전' : step === 'out' && sh ? '산탄 꺼내기' : step === 'in' && sh ? '산탄 넣기' : step ? STEP[step] || '재장전' : '재장전', k = auto ? G.vrReloadK : rel ? 1 - P.reloadT / (P.reloadMax || W.reload || W0.reload || 1) : 0, tw = U.wide(11, t, 's');
      Z.q(AF, -34, 5, 15, 15, U.icon('v_turn'), K.amber, 1, k ? -k * 6.28 : 0);
      U.say(Z, AF, -22, 5, tw > 62 ? (11 * 62) / tw : 11, t, K.paper, 1, 0, 's');      // 판의 남은 너비(62 mm)에 맞춘다
      Z.q(AF, 0, -12, 78, 4, U.cells.box, K.dim, 0.35, 0); if (k) Z.q(AF, -39 + 39 * k, -12, 78 * k, 4, U.cells.box, K.amber, 1, 0);
      return;
    }
    if (!mag) { Z.q(AF, -33, 4, 17, 17, U.icon('v_bang'), K.amber, 0.65 + 0.35 * Math.sin(G.now * 9), 0); U.say(Z, AF, -22, 4, 12.5, '빈 탄창', K.white, 1, 0, 's'); U.say(Z, AF, -40, -11.5, 8.6, P.ammo > 0 ? '남은 탄' : '남은 탄 없음', K.dim, 1, 0, 's'); if (P.ammo > 0) U.num(Z, AF, 40, -11.5, 9.5, P.ammo, K.paper, 1, 1); return; }
    const x = U.num(Z, AF, 2, 3, 20, mag, low ? K.amber : K.white, 1, 1);
    if (low) Z.q(AF, 2 - x - 6, 3, 14, 14, U.icon('v_bang'), K.amber, 1, 0);
    if (pa < 0.05) return;                                     // 겨누는 동안에는 남은 발 수만
    U.sym(Z, AF, 9, 4, 12, '#/', K.dim, 0.9 * pa); U.num(Z, AF, 15, 4, 11.5, P.ammo, K.paper, pa, 0);
    const md = MODE[(P.mode && P.mode[id]) || (W0.auto ? 'auto' : 'single')] || MODE.single;
    for (let i = 0; i < md[1]; i++) Z.q(AF, -40 + i * 5, -13.2, 2.8, 8, U.cells.seg, K.amber, pa, 0);      // 발사 방식: 탄 하나·셋·다섯과 글자
    U.say(Z, AF, 42, -13.2, 8.6, md[0], K.paper, 0.95 * pa, 1, 's');
  }

  /* ── 맞힌 표시 ── 맞은 곳에 뜬다. 눈금 넷(몸), 가운데 마름모(머리), 부서진 방패(방탄), 고리와 큰 눈금(쓰러뜨림) */
  const HM = [];
  for (let i = 0; i < 4; i++) HM.push({ t: -9, b: null, x: 0, y: 0, z: 0, h: false, k: 0, br: '', n: 0 });
  let hi = 0;
  const pos = (t) => (t.isPlayer ? [t.hx, t.y, t.hz] : [t.x, t.y, t.z]);
  G.on('hit', (e) => {
    if (!G.inVR || !e.t) return;
    let m = HM.find((q) => q.b === e.t && G.now - q.t < 0.13);
    if (!m) { m = HM[hi++ % HM.length]; m.n = 0; m.h = false; m.k = 0; m.br = ''; }
    m.b = e.t; m.t = G.now; m.n += e.dmg || 0; m.h = m.h || e.zone === 'head'; m.br = e.broke || m.br;
    m.lm = e.zone === 'limb' && (m.n <= (e.dmg || 0) || !!m.lm);
    if (e.kill) m.k = e.t.down ? 1 : 2; else if (e.knock) m.k = 1;
    m.x = e.t.x || 0; m.z = e.t.z || 0; m.y = (e.t.y || 0) + (e.t.down ? 0.4 : e.t.crouch ? 0.8 : 1.15);
  });
  G.on('kill', (e) => { if (!G.inVR || !e.mine || !e.b) return; const m = HM.find((q) => q.b === e.b) || HM[hi++ % HM.length]; m.b = e.b; m.k = 2; m.t = G.now; m.x = e.b.x || 0; m.z = e.b.z || 0; m.y = (e.b.y || 0) + 0.7; });
  function marks() {
    for (const m of HM) {
      const life = m.k ? 1.1 : m.br ? 0.8 : 0.24, a = (G.now - m.t) / life;
      if (a >= 1 || a < 0 || !m.b) continue;
      const e = Math.min(1, (G.now - m.t) * 9), fade = 1 - a * a, big = m.k ? 1.5 : 1;
      U.face(F1, m.x, m.y, m.z);
      const r = (m.k ? 1.7 : m.lm ? 1.55 : 1.05) * (1.35 - 0.35 * e);
      for (let i = 0; i < 4; i++) { const q = 0.7854 + i * 1.5708; B.q(F1, Math.cos(q) * r, Math.sin(q) * r, 0.42 * big, (m.lm && !m.k ? 0.5 : 0.95) * big, U.cells.tick, m.k ? K.amber : K.white, fade, q - 1.5708); }
      if (m.h) B.q(F1, 0, 0, 0.75, 0.75, U.cells.dia, K.white, fade, 0);
      if (m.k) { B.q(F1, 0, 0, 5.2 * e, 5.2 * e, U.cells.ring, K.amber, fade * 0.9, 0); U.say(B, F1, 0, -3.4, 1.3, m.k === 1 ? '기절시킴' : '쓰러뜨림', K.white, fade, 0.5, 's'); }
      if (m.br) { B.q(F1, 2.7, 1.6, 1.8, 1.8, U.icon('v_broken'), K.amber, fade, 0); U.say(B, F1, 3.8, 1.6, 1.05, m.br === 'helm' ? '방탄모 파괴' : '조끼 파괴', K.white, fade, 0, 's'); }
      if (G.state === 'room' && m.n) U.num(B, F1, 1.6, m.br ? -0.4 : 1.4, 1.1, m.n, K.white, fade, 0);      // 훈련장에서는 준 피해도 보인다
    }
  }

  /* ── 맞은 방향 ── 둘레에 뜨는 활: 앞이면 위, 뒤면 아래. 세게 맞을수록 크다 */
  const HD = [];
  for (let i = 0; i < 4; i++) HD.push({ t: -9, a: 0, k: 1, by: null });
  G.on('hurt', (e) => {
    if (!G.inVR) return;
    P.hurtDirT = 0;                                            // 얼굴 앞에 붙어 있던 옛 표시는 쓰지 않는다
    if (!e.by || e.by.isStorm || e.by.x === undefined) return;
    let s = HD.find((q) => q.by === e.by && G.now - q.t < 1.6);
    if (!s) { s = HD[0]; for (const q of HD) if (q.t < s.t) s = q; }
    s.by = e.by; s.t = G.now; s.k = G.clamp(0.8 + (e.dmg || 0) / 60, 0.8, 1.5) * (G.arcThick ? 0.45 + 0.5 * G.arcThick(Math.hypot((e.by.isPlayer ? e.by.hx : e.by.x) - P.hx, (e.by.isPlayer ? e.by.hz : e.by.z) - P.hz)) : 1); s.a = Math.atan2((e.by.isPlayer ? e.by.hx : e.by.x) - P.hx, (e.by.isPlayer ? e.by.hz : e.by.z) - P.hz);
  });
  function hurts() {
    let set = false;
    for (const s of HD) {
      const a = (G.now - s.t) / 1.6;
      if (a >= 1 || a < 0) continue;
      if (!set) { U.at(F1, 0, 0, 1.5); set = true; }
      const r = G.angDiff(U.lazy.yaw, s.a), R = 11;
      B.q(F1, -Math.sin(r) * R, Math.cos(r) * R, 10 * s.k, 3.75 * s.k, U.cells.arc, K.hot, 1 - a * a, r);
    }
    /* 가까이 떨어진 수류탄 쪽(nade.js가 알려 준다): 호박색 활 + 수류탄 그림 + 남은 거리. 맞은 방향보다 안쪽에 뜬다 */
    const n = G.nadeNear;
    if (n && P.alive) {
      if (!set) U.at(F1, 0, 0, 1.5);
      const r = G.angDiff(U.lazy.yaw, Math.atan2(n.x - P.hx, n.z - P.hz)), x = -Math.sin(r), y = Math.cos(r), b = 0.72 + 0.28 * Math.sin(G.now * 16);
      B.q(F1, x * 8.6, y * 8.6, 8.4, 3.2, U.cells.arc, K.amber, b, r);
      B.q(F1, x * 6.2, y * 6.2, 2.1, 2.1, U.icon('nade'), K.white, 1, 0);
      U.num(B, F1, x * 6.2 + 1.3, y * 6.2, 1.2, Math.hypot(n.x - P.hx, n.z - P.hz), K.white, 1, 0);
    }
  }

  /* ── 처치 소식 ── 총을 든 쪽 반대편 낮은 곳에 세 줄. 5초 뒤 사라진다 */
  const kills = (e) => e.kind === 'kill' || e.kind === 'knock' || e.w || /▸/.test(e.text);
  let ox = 0;
  /* 손목판이 소식 자리(왼쪽 아래 약 25도 안)에 걸쳐 있는가: 그러면 소식을 판 위쪽 가장자리로 올린다 */
  function onTab() {
    const m = U.tab && U.tab.panel && U.tab.panel.mesh; if (!m || !m.parent || !m.visible || !U.tab.above) return false;
    m.getWorldPosition(fv); fv.sub(G.camera.getWorldPosition(fw)); const l = fv.length(), a = U.lazy.yaw + ((G.opt.lefty ? -20 : 22) * Math.PI) / 180;
    return l < 1 && (fv.x * Math.sin(a) + fv.z * Math.cos(a)) * 0.92 - fv.y * 0.39 > l * 0.86;
  }
  const fv = new THREE.Vector3(), fw = new THREE.Vector3();
  function feed() {
    const L = G.feedLog;
    if (G.state === 'over' && U.menu.open) return;             // 결과판이 서면 그 글과 단추를 덮지 않는다
    if (U.tab && U.tab.see) return;                            // 손목판을 읽는 동안은 글 위에 겹치지 않게 기다린다
    let n = 0;
    for (let i = L.length - 1; i >= 0 && n < 3; i--) {
      const e = L[i], a = G.now - e.t;
      if (a > 5.5 || a < 0) continue;
      if (e.vr === undefined) e.vr = kills(e);
      if (!e.vr) continue;
      if (!n) { ox = onTab() ? -8 : 0; if (ox) U.tab.above(F1); else U.at(F1, G.opt.lefty ? 13 : -29, -20, 1.6); }
      const y = n * 1.75 + (ox ? 0.6 : 0), f = Math.min(1, a * 6) * G.clamp((5.5 - a) * 1.5, 0, 1) * (n ? 0.85 : 1), mine = e.kind === 'kill' || e.kind === 'knock';
      if (e.w) B.q(F1, 0.7 + ox, y, 1.5, 1.5, U.icon(e.w), mine ? K.amber : K.paper, f, 0);
      U.say(B, F1, (e.w ? 1.8 : 0) + ox, y, 1.0, e.text, mine ? K.amber : K.paper, f, 0, 's');
      n++;
    }
  }

  /* ── 경보 ── 큰 그림, 두 줄, 갈 곳을 가리키는 화살표. 눈높이 조금 위(조준선 밖)에 뜬다 */
  const AL = { t: -9, life: 5, ic: '', a: '', b: '', x: NaN, z: 0, away: false, col: K.amber, d: 0 };
  /* bare: 거리 숫자는 빼고 화살표만(글에 이미 거리가 있을 때) */
  U.alert = function (ic, a, b, x, z, life, col, bare) { AL.t = G.now; AL.bare = !!bare; if (U.hush) U.hush(); AL.ic = ic; AL.a = a; AL.b = b || ''; AL.x = x === undefined ? NaN : x; AL.z = z || 0; AL.life = life || 5; AL.col = col || K.amber; };
  /* 어느 쪽인가: 화살표가 가리키는 각(위가 앞)과 말 */
  const rel = (x, z) => G.angDiff(U.lazy.yaw, Math.atan2(x - P.hx, z - P.hz));
  const DIRW = ['앞', '왼쪽 앞', '왼쪽', '왼쪽 뒤', '뒤', '오른쪽 뒤', '오른쪽', '오른쪽 앞'];
  U.dirWord = (x, z) => { const a = G.angDiff(Math.atan2(P.fx, P.fz), Math.atan2(x - P.hx, z - P.hz)); return DIRW[((Math.round(a / 0.7854) % 8) + 8) % 8]; };
  U.rel = rel;
  const dist = (x, z) => Math.round(Math.hypot(x - P.hx, z - P.hz));
  function alert() {
    const a = G.now - AL.t;
    if (a < 0 || a > AL.life) return;
    const f = Math.min(1, a * 5) * G.clamp((AL.life - a) * 2, 0, 1), dir = AL.x === AL.x;
    U.at(F1, 0, 16.5, 1.7);
    const w1 = U.wide(1.9, AL.a, 'm'), w2 = AL.b ? U.wide(1.15, AL.b, 's') : 0, W = Math.max(w1, w2) + 4 + (dir ? 6.4 : 0), h = AL.b ? 4.9 : 3.2;
    U.plate(B, F1, 0, 0, W, h, 0.9, K.ink, 0.82 * f); B.q(F1, -W / 2 + 0.14, 0, 0.28, h - 1.2, U.cells.box, AL.col, f, 0);
    B.q(F1, -W / 2 + 1.9, 0, 2.3, 2.3, U.icon(AL.ic), AL.col, f * (a < 1.5 ? 0.7 + 0.3 * Math.cos(a * 12) : 1), 0);
    U.say(B, F1, -W / 2 + 3.4, AL.b ? 0.85 : 0, 1.9, AL.a, K.white, f, 0, 'm');
    if (AL.b) U.say(B, F1, -W / 2 + 3.5, -1.3, 1.15, AL.b, K.paper, f, 0, 's');
    if (dir && AL.bare) B.q(F1, W / 2 - 2.8, 0, 3, 3, U.cells.arw, K.amber, f, rel(AL.x, AL.z));
    else if (dir) { const D = dist(AL.x, AL.z); B.q(F1, W / 2 - 2.8, 0.75, 2.4, 2.4, U.cells.arw, K.amber, f, rel(AL.x, AL.z)); const nw = U.num(B, F1, W / 2 - 3.1, -1.35, 1.15, D, K.white, f, 0.5); U.say(B, F1, W / 2 - 3.1 + nw / 2 + 0.1, -1.35, 1.05, 'm', K.paper, f, 0, 's'); }
  }
  G.on('zone', (ph, st) => {
    if (!G.inVR || G.state !== 'play') return;
    const q = G.zone, out = G.nextZoneDist ? G.nextZoneDist() : 0;
    zoneT = G.now;
    if (st === 'shrink') U.alert('v_storm', '재 폭풍이 좁혀 옵니다', out > 0 ? '다음 구역까지 ' + Math.ceil(out) + ' m' : '이미 다음 구역 안입니다', out > 0 ? q.ncx : undefined, q.ncz, 5.5, K.amber, true);
    else if (out > 0) U.alert('v_map', '다음 구역이 정해졌습니다', '여기서 ' + Math.ceil(out) + ' m · 지도에 점선', q.ncx, q.ncz, 5, K.amber, true);
  });
  G.on('barrage', (b) => {
    if (!G.inVR || !b.on || G.state !== 'play') return;
    const D = dist(b.x, b.z);
    if (D < b.r) U.alert('v_rock', '화산탄이 떨어집니다', '원 밖이나 지붕 아래로 피하세요', undefined, 0, 7, K.hot);
    else if (D < b.r + 260) U.alert('v_rock', '화산탄 낙하 경보', '이쪽으로는 가지 마세요', b.x, b.z, 5);
  });
  let airT = 0;
  const seen = [];
  function drops() {
    if (G.state !== 'play' || G.now - airT < 0.5) return;
    airT = G.now;
    for (let i = 0; i < G.airdrops.length; i++) {
      const a = G.airdrops[i];
      if (a.on && !seen[i]) { seen[i] = G.now; if (G.matchT > 2) U.alert('v_crate', '보급 상자 투하', a.opened ? '' : '빈 곳에 낙하산으로 내려옵니다', a.x, a.z, 6, K.blue); }
      else if (!a.on) seen[i] = 0;
    }
  }

  /* ── 구역 시계와 몸 상태 ── 필요할 때만 뜬다: 구역이 바뀐 직후, 수축 15초 전부터, 폭풍 속이거나 다음 구역 밖에서 수축하는 동안, 체력이 낮을 때 */
  let zoneT = -9, zk = 0, hk = 0;
  function status(dt) {
    const q = G.zone, live = G.state === 'play' && P.alive, out = live && G.nextZoneDist ? G.nextZoneDist() : 0, inS = live && G.outsideZone && G.outsideZone(P.hx, P.hz);
    const see = U.tab && U.tab.see, zon = live && !see && q.state !== 'done' && !P.ride && (inS || G.now - zoneT < 7 || (q.state === 'wait' && q.t < 15) || (q.state === 'shrink' && out > 0));
    zk += ((zon ? 1 : 0) - zk) * (1 - Math.exp(-6 * dt)); hk += ((live && !see && (P.hp < 35 || P.down) ? 1 : 0) - hk) * (1 - Math.exp(-6 * dt));
    if (zk > 0.02) {
      U.at(F1, 0, -25, 1.5);
      const need = inS || out > 0, W = need ? 17.6 : 11.6, x0 = -W / 2;
      U.plate(B, F1, 0, 0, W, 2.5, 0.8, K.ink, 0.8 * zk); if (inS) U.plate(B, F1, 0, 0, W, 2.5, 0.8, K.hot, zk * (0.6 + 0.4 * Math.sin(G.now * 7)), 'frame');
      B.q(F1, x0 + 1.4, 0, 1.8, 1.8, U.icon('v_storm'), inS ? K.hot : K.amber, zk, 0);
      U.say(B, F1, x0 + 2.6, 0, 1.05, inS ? '폭풍 속' : q.state === 'wait' ? '수축까지' : '수축 중', K.white, zk, 0, 's');
      U.time(B, F1, x0 + 7, 0, 1.3, q.t, K.white, zk);
      if (need) {
        const tx = inS ? q.cx : q.ncx, tz = inS ? q.cz : q.ncz, m = inS ? Math.max(1, Math.hypot(P.hx - q.cx, P.hz - q.cz) - q.r) : out;
        B.q(F1, x0 + 12.3, 0, 2, 2, U.cells.arw, K.amber, zk, rel(tx, tz));
        const nw = U.num(B, F1, x0 + 13.4, 0, 1.15, m, K.white, zk, 0); U.say(B, F1, x0 + 13.4 + nw, 0, 1, 'm', K.paper, zk, 0, 's');
      }
    }
    if (hk > 0.02 && !P.down) {                                // 체력이 낮다: 그림·숫자·말
      U.at(F1, 0, -28.4, 1.5);
      U.plate(B, F1, 0, 0, 9.4, 2.3, 0.7, K.ink, 0.8 * hk);
      const s = 1.7 * (1 + 0.12 * Math.max(0, Math.sin(G.now * 6)));
      B.q(F1, -3.5, 0, s, s, U.icon('v_heart'), K.hot, hk, 0); U.num(B, F1, -2.2, 0, 1.3, Math.max(1, P.hp), K.white, hk, 0); U.say(B, F1, 0.6, 0, 1.05, '체력 낮음', K.paper, hk, 0, 's');
    }
  }

  /* ── 고리 ── 회복·일으키기·기절. 눈금 28개가 차오른다 */
  function ring(F, x, y, r, k, col, a) { for (let i = 0; i < 28; i++) { const q = (i / 28) * 6.2832, on = i / 28 < k; B.q(F, x + Math.sin(q) * r, y + Math.cos(q) * r, r * 0.13, r * 0.24, U.cells.seg, on ? col : K.dim, on ? a : 0.3 * a, -q); } }
  function rings() {
    const S = G.sq, H = P.healT > 0 && G.HEAL && G.HEAL[P.healKind];
    if (P.alive && P.down && G.state === 'play') {
      U.at(F1, 0, -10, 1.6);
      const up = P.revK > 0, say = up ? '움직이지 마세요' : '기어서 숨어 동료를 기다리세요', ttl = up ? '동료가 일으키는 중' : '기절했다', r = Math.max(9, U.wide(1.05, say, 's') - 1.9, U.wide(1.6, ttl, 'm') - 2);      // 글이 길면 판이 오른쪽으로 늘어난다
      U.plate(B, F1, (r - 9) / 2, -0.9, 9 + r, 8.4, 1.2, K.ink, 0.78);
      ring(F1, -6, -0.6, 2, up ? P.revK : G.clamp(P.hp / 100, 0, 1), up ? K.blue : K.hot, 1);
      B.q(F1, -6, -0.6, 2, 2, U.icon(up ? 'v_help' : 'v_heart'), up ? K.blue : K.hot, 1, 0);
      U.say(B, F1, -3, 0.8, 1.6, ttl, K.white, 1, 0, 'm');
      U.say(B, F1, -2.9, -1.1, 1.05, say, K.paper, 1, 0, 's');
      if (!up) { U.say(B, F1, -2.9, -2.8, 1.05, '버틸 수 있는 시간', K.dim, 1, 0, 's'); U.num(B, F1, 7.6, -2.8, 1.2, (P.hp / 100) * (S.bleed || 60), K.white, 1, 1); }
    } else if (H) {
      if (G.vrBagOpen) U.bagTop(F1, 0.355); else U.at(F1, 0, -12.5, 1.4);
      ring(F1, 0, 0, 2.1, 1 - P.healT / (P.healMax || H.t), K.blue, 1);
      B.q(F1, 0, 0, 2.1, 2.1, U.icon(P.healKind), K.white, 1, 0);
      const s = P.healT, wN = U.num(B, F1, 3, -0.8, 1.3, s | 0, K.white, 1, 0); U.sym(B, F1, 3 + wN + 0.3, -0.8, 1.3, '#.', K.white, 1); U.num(B, F1, 3 + wN + 0.6, -0.8, 1.3, (s * 10) % 10 | 0, K.white, 1, 0);
      U.say(B, F1, 3, 0.9, 1.1, H.name, K.paper, 1, 0, 's');
    }
    const t = S.revTarget;
    if (t && P.alive && !P.down && (G.state === 'play' || G.state === 'room')) {
      U.face(F1, t.isPlayer ? t.hx : t.x, t.y + 0.95, t.isPlayer ? t.hz : t.z);
      const k = S.hold ? S.revT / (S.rev || 4) : 0;
      ring(F1, 0, 0, 2.6, k, K.blue, 1); B.q(F1, 0, 0, 2.4, 2.4, U.icon('v_help'), K.white, 1, 0);
      U.say(B, F1, 0, -4, 1.25, S.hold ? '일으키는 중' : '지도 든 손 그립을 쥐고 있기', K.white, 1, 0.5, 's');
    }
  }

  /* ── 던지는 길 ── 던질 것을 쥐고 손을 움직이면, 지금 놓았을 때 날아갈 길이 점으로 보인다 */
  const VRK = { nade: 1.7, smoke: 1.6, flash: 1.8, fire: 1.5 }, GRV = { nade: 13, smoke: 13.5, flash: 12, fire: 14 };
  function arc() {
    if (!G.nadeHeld || !G.nadeHeld()) return;
    const q = U.ptr.L, k = P.throwKind || 'nade', m = VRK[k] || 1.7, g = GRV[k] || 13, T = G.THROW && G.THROW[k];
    let vx = q.vel.x * m, vy = q.vel.y * m, vz = q.vel.z * m, x = q.pos.x, y = q.pos.y, z = q.pos.z;
    const n = Math.hypot(vx, vy, vz);
    U.face(F1, q.pos.x, q.pos.y + 0.13, q.pos.z); U.say(B, F1, 0, 0, 1.15, (T && T.name) || (G.lootName && G.lootName(k)) || '수류탄', K.white, 1, 0.5, 's'); U.say(B, F1, 0, -1.6, 0.9, n < 1.2 ? '휘두르며 그립을 놓기' : '', K.paper, 1, 0.5, 's');
    const still = n < 1.2, al = still ? 0.55 : 0.9;           // 손이 멎어 있으면 손이 향한 쪽으로 보통 세기(12 m/s)로 던졌을 때의 길을 흐리게 보인다
    if (still) { const e = Math.min(1.1, Math.asin(G.clamp(q.d.y, -1, 1)) + 0.45), l = Math.hypot(q.d.x, q.d.z) || 1, c = Math.cos(e) * 12; vx = (q.d.x / l) * c; vz = (q.d.z / l) * c; vy = Math.sin(e) * 12; }
    else if (n > 24) { vx *= 24 / n; vy *= 24 / n; vz *= 24 / n; }
    for (let i = 0; i < 18; i++) {
      for (let j = 0; j < 2; j++) { vy -= g * 0.035; x += vx * 0.035; y += vy * 0.035; z += vz * 0.035; }
      const f = G.standAt ? G.standAt(x, z, y + 0.5) : G.floorAt(x, z), end = y <= f + 0.03;
      if (end) y = f + 0.04;
      U.face(F1, x, y, z); B.q(F1, 0, 0, end ? 2.8 : 0.55, end ? 2.8 : 0.55, end ? U.cells.ring : U.cells.disc, end ? K.amber : K.white, end ? 1 : al - i * 0.015, 0);
      if (end) { const D = Math.hypot(x - P.hx, z - P.hz), wN = U.num(B, F1, -0.7, 2.2, 1.2, D, K.white, 1, 0.5); U.say(B, F1, wN / 2 - 0.4, 2.2, 0.9, 'm', K.paper, 1, 0, 's'); break; }
    }
  }

  /* ── 물자 카드 ── 손이 가리키는 물건(없으면 가장 가까운 것) 위에 이름과 지금 가진 것과의 비교. 화살표 모양과 말로 적는다 */
  const CMP = { up: ['v_up', '더 좋음', K.blue], down: ['v_down', '지금 것이 나음', K.hot], same: ['v_same', '비슷함', K.paper], mix: ['v_same', '쓰임이 다름', K.paper], add: ['v_plus', '', K.blue], no: ['v_x', '', K.hot] };
  const LC = { it: null, k: 0, ic: '', name: '', cmp: '', txt: '', act: '', bars: [0, 0, 0, 0, 0, 0], nb: 0, sig: '', x: 0, y: 0, z: 0 };
  const GEARK = { vest1: ['vest', 1], armor: ['vest', 2], vest3: ['vest', 3], helm1: ['helm', 1], helm2: ['helm', 2], helm3: ['helm', 3] };
  const HAVE = { med: 'meds', bandage: 'bandages', drink: 'drinks', nade: 'nades', smoke: 'smokes', flash: 'flashes', fire: 'fires' };
  const shotW = (W) => [Math.min(1, (W.dmg * (W.pellets || 1)) / 100), Math.min(1, W.rpm / 900), Math.min(1, W.range / 420)];
  function against(kind) {                                     // 이 총을 주우면 무엇과 견주는가: 같은 칸의 총(빈칸이 있으면 견줄 것이 없다)
    const W = G.WEAPONS[kind], s = W.slot || (kind === 'pistol' ? 'side' : 'long');
    if (P.weapons.indexOf(kind) >= 0) return kind;
    if (G.slotWeapon) { const a = s === 'side' ? [3] : s === 'melee' ? [4] : [1, 2]; for (const n of a) if (!G.slotWeapon(n)) return ''; }
    const cur = P.weapons[P.cur];
    if (G.WEAPONS[cur] && (G.WEAPONS[cur].slot || (cur === 'pistol' ? 'side' : 'long')) === s) return cur;
    for (const q of P.weapons) if ((G.WEAPONS[q].slot || (q === 'pistol' ? 'side' : 'long')) === s) return q;
    return '';
  }
  function fill(it) {
    const kind = it.kind, near = G.nearLoot.find((q) => q.id === it.id), W = G.WEAPONS[kind];
    LC.ic = kind; LC.name = G.lootName ? G.lootName(kind) : kind; LC.cmp = 'add'; LC.txt = ''; LC.nb = 0; LC.act = '';
    if (it.loot) { LC.ic = 'bag'; LC.name = '남긴 물건'; LC.txt = it.loot.filter((l) => l[1] > 0).slice(0, 3).map((l) => G.lootName(l[0])).join(' · '); }
    else if (W) {
      const q = against(kind);
      if (q === kind) { LC.cmp = 'same'; LC.txt = '이미 가진 총 · 탄약을 얻습니다'; }
      else if (!q) LC.txt = '빈칸에 넣습니다';
      else {
        const a = shotW(W), b = shotW(G.WEAPONS[q]), d = a[0] * a[1] - b[0] * b[1] + (a[2] - b[2]) * 0.4;
        LC.nb = 3; for (let i = 0; i < 3; i++) { LC.bars[i] = a[i]; LC.bars[3 + i] = b[i]; }
        let up = 0, dn = 0; for (let i = 0; i < 3; i++) if (a[i] > b[i] + 0.06) up++; else if (a[i] < b[i] - 0.06) dn++;
        LC.cmp = up && dn ? 'mix' : d > 0.06 ? 'up' : d < -0.06 ? 'down' : 'same'; LC.txt = '지금 ' + G.WEAPONS[q].name;      // 센 대신 느린 총처럼 엇갈리면 낫다 못하다를 말하지 않는다
      }
    } else if (GEARK[kind]) {
      const e = GEARK[kind], T = G.ARMOR[e[0]], hp = it.hp === undefined ? T[e[1]].hp : it.hp, lv = e[0] === 'vest' ? P.vestLv || (P.armor > 0 ? 2 : 0) : P.helmLv || 0, my = e[0] === 'vest' ? P.armor : P.helm;
      const s = T[e[1]].cut * 100 + hp * 0.2, m = lv ? T[lv].cut * 100 + my * 0.2 : 0;
      LC.cmp = !lv ? 'add' : s > m + 2 ? 'up' : s < m - 2 ? 'down' : 'same';
      LC.txt = e[1] + '단계 ' + Math.round(hp) + (lv ? ' · 지금 ' + lv + '단계 ' + Math.round(my) : ' · 지금은 없음');
    } else if (HAVE[kind] || (HAVE[kind] = G.lootExtra && G.lootExtra[kind] && G.lootExtra[kind].stock && G.lootExtra[kind].stock[0])) { const n = P[HAVE[kind]] || 0, c = (G.CAP && G.CAP[kind]) || 0; LC.cmp = n >= c && c ? 'no' : 'add'; LC.txt = n >= c && c ? '가득 참 ' + n + '/' + c : '가진 수 ' + n + (c ? '/' + c : ''); }
    else if (G.ATT && G.ATT[kind]) LC.txt = G.ATT[kind].fits.filter((q) => P.weapons.indexOf(q) >= 0).map((q) => G.WEAPONS[q].name).slice(0, 2).join(' · ') + (G.ATT[kind].fits.some((q) => P.weapons.indexOf(q) >= 0) ? '에 달기' : '지금 총에는 맞지 않음');
    else if (G.AMMO) { for (const t in G.AMMO) if (G.AMMO[t].kind === kind) { const use = !G.usesAmmo || G.usesAmmo(t); LC.cmp = use ? 'add' : 'no'; LC.txt = use ? '남은 탄 ' + ((P.pool && P.pool[t]) | 0) + '/' + G.AMMO[t].max : '맞는 총 없음'; } }
    else LC.txt = '남은 탄 ' + P.ammo;
    if (near) {
      if (near.swap || (G.swapOffer && G.swapOffer.item && G.swapOffer.item.id === it.id)) LC.act = (G.vrBusyHands ? '손으로 집거나 ' : '') + U.keyName('reload') + ' 길게 눌러 바꾸기';
      else if (near.note && !near.held) { LC.cmp = LC.cmp === 'down' ? 'down' : 'no'; if (LC.txt.indexOf('가득') < 0) LC.act = near.note; }
      else if (near.held || near.note) LC.act = G.pickItem ? '손을 뻗어 지도 든 손 그립으로 줍기' : '';
      else LC.act = '다가가면 줍습니다';
    } else LC.act = '';
    if (G.vrLootAt === it) LC.act = '그립으로 손에 집기';
  }
  const tall = (it) => (G.lootMid ? G.lootMid(it) : it.kind === 'bag' ? 0.25 : 0.75);      // 물건은 바닥에서 75 cm 위에 떠서 돈다(items.js)
  U.lootAt = null;                                             // 지금 카드가 떠 있는 물건(배낭·손이 쓴다)
  let lookT = 0;
  function scan() {
    let best = null, bs = 0.16;
    const L = G.items;
    if (L && G.state === 'play' && P.alive && !P.down && !P.vehicle && !P.air) for (let i = 0; i < L.length; i++) {
      const it = L[i], dx = it.x - P.hx, dz = it.z - P.hz;
      if (dx > 5 || dx < -5 || dz > 5 || dz < -5 || it.alive === false) continue;
      for (const h of ['R', 'L']) {
        const q = U.ptr[h];
        if (!q.c) continue;
        const ax = it.x - q.o.x, ay = (it.y || 0) + tall(it) - q.o.y, az = it.z - q.o.z, r = Math.hypot(ax, ay, az), c = (ax * q.d.x + ay * q.d.y + az * q.d.z) / (r || 1);
        if (r > 4.6 || c < 0.9) continue;
        const s = Math.acos(Math.min(1, c)) - (r < 0.5 ? 0.3 : 0) + (it === LC.it ? -0.05 : 0);      // 손 바로 곁의 것과 보던 것을 조금 더 쳐준다
        if (s < bs) { bs = s; best = it; }
      }
    }
    return best;
  }
  function loot(dt) {
    if ((lookT -= dt) <= 0) {
      lookT = 0.12;
      const it = G.vrLootAt && G.vrLootAt.alive !== false ? G.vrLootAt : scan();      // 손이 닿아 있는 물건이 먼저다(손을 맡은 파일이 알려 준다)
      if (it) { LC.it = it; const n = G.nearLoot.find((q) => q.id === it.id), s = it.kind + it.id + (n ? n.note + n.take + n.held : '') + P.weapons.length + P.cur + P.vestLv + Math.round(P.armor) + P.helmLv + Math.round(P.helm) + P.ammo + (HAVE[it.kind] ? P[HAVE[it.kind]] : '') + (G.vrLootAt === it); if (s !== LC.sig) { LC.sig = s; fill(it); } LC.on = true; } else LC.on = false;
      U.lootAt = LC.on ? it : null;
    }
    LC.k += ((LC.on && !U.quiet && !G.vrBagOpen ? 1 : 0) - LC.k) * (1 - Math.exp(-12 * dt));
    if (LC.k < 0.03 || !LC.it) { if (!LC.on) { LC.it = null; LC.sig = ''; } return; }
    const it = LC.it, k = LC.k, y = (it.y || 0) + tall(it) + 0.42;
    U.face(F1, it.x, y, it.z);
    const c = CMP[LC.cmp] || CMP.add, w1 = U.wide(1.5, LC.name, 'm'), w2 = LC.txt ? U.wide(1.05, LC.txt, 's') : 0, w3 = c[1] ? U.wide(1.05, c[1], 's') : 0, w4 = LC.act ? U.wide(0.95, LC.act, 's') : 0;
    const gun = !!G.WEAPONS[LC.ic], gx = gun ? 3.5 : 0, W = Math.max(w1 + gx + 3.4 + (w3 ? w3 + 2.4 : 1.8), w2 + 1.6, w4 + 1.6, LC.nb ? 13 : 0) + 0.8, rows = 1 + (LC.txt ? 1 : 0) + (LC.nb ? 1.9 : 0) + (LC.act ? 1 : 0), Hh = 1.3 + rows * 1.62, x0 = -W / 2 + 0.8;
    U.plate(B, F1, 0, 0, W, Hh, 0.7, K.ink, 0.86 * k); U.plate(B, F1, 0, 0, W, Hh, 0.7, c[2], 0.7 * k, 'frame');
    let Y = Hh / 2 - 1.35;
    if (gun) B.q(F1, x0 + 2.6, Y, 5.4, 1.8, U.side3(LC.ic), K.white, k, 0); else B.q(F1, x0 + 0.9, Y, 2.1, 2.1, U.icon(LC.ic), K.white, k, 0); U.say(B, F1, x0 + gx + 2.3, Y, 1.5, LC.name, K.white, k, 0, 'm');
    B.q(F1, W / 2 - 1.3 - (w3 ? w3 + 0.2 : 0), Y, 1.5, 1.5, U.icon(c[0]), c[2], k, 0); if (w3) U.say(B, F1, W / 2 - 0.5, Y, 1.05, c[1], c[2], k, 1, 's');
    if (LC.txt) { Y -= 1.62; U.say(B, F1, x0, Y, 1.05, LC.txt, K.paper, k, 0, 's'); }
    if (LC.nb) {                                               // 총: 위력·속도·거리를 막대로(위 밝은 막대가 이것, 아래 가는 막대가 지금 것)
      Y -= 0.35;
      for (let i = 0; i < 3; i++) {
        Y -= 1.02; const bx = x0 + 3.6, bw = W - 5.4;
        U.say(B, F1, x0, Y, 0.86, BAR[i], K.paper, k, 0, 's');
        B.q(F1, bx + bw / 2, Y, bw, 0.62, U.cells.box, K.dim, 0.22 * k, 0); B.q(F1, bx + (bw * LC.bars[i]) / 2, Y + 0.12, bw * LC.bars[i], 0.38, U.cells.box, K.white, k, 0);
        B.q(F1, bx + (bw * LC.bars[3 + i]) / 2, Y - 0.2, bw * LC.bars[3 + i], 0.14, U.cells.box, K.amber, k, 0); B.q(F1, bx + bw * LC.bars[3 + i], Y, 0.16, 0.86, U.cells.box, K.amber, k, 0);
      }
    }
    if (LC.act) U.say(B, F1, x0, -Hh / 2 + 1.05, 0.95, LC.act, K.amber, k, 0, 's');
    U.face(F2, it.x, y - Hh * 0.5 * 0.0175 * Math.hypot(it.x - P.hx, y - P.hy, it.z - P.hz) - 0.04, it.z); B.q(F2, 0, 0, 0.7, 0.7, U.cells.tri, c[2], k, Math.PI);
  }
  const BAR = ['위력', '속도', '거리'];

  /* ── 차 계기 ── 운전대 앞 낮은 곳에 서 있는 판: 속력, 연료, 튼튼함, 자리 */
  const CM = new THREE.Matrix4(), CF = U.F(), CINFO = { name: '', kmh: 0, hp: 1, fuel: 1, seat: 0 };
  function dash() {
    const c = P.vehicle;
    if (!c || !P.alive || G.state !== 'play' || G.vrBagOpen) return;
    let I = G.vehInfo && G.vehInfo();
    if (!I) { I = CINFO; I.name = c.name || '차'; I.kmh = Math.abs(c.speed || 0) * 3.6; I.hp = c.hp === undefined ? 1 : c.hp; I.fuel = c.fuel === undefined ? 1 : c.fuel; }
    const Q = c.K, at = G.vehMatrix && !I.seat && !I.chase && Q && Q.axis ? Q.axis[0] : null;
    if (at) {                                                  // 모는 사람: 차에 붙은 계기판 자리(눈금 둘을 덮는다). 오토바이는 핸들 앞 위
      G.vehMatrix(c, CM, false);
      if (Q.dial) v.set(Q.dial.x, Q.dial.y - 0.005, Q.dial.z); else v.set(at[0], at[1] + 0.2, at[2] + 0.16);
      v.applyMatrix4(CM);
    } else {
      const yaw = c.yaw === undefined ? G.rig.rotation.y + Math.PI : c.yaw;
      v.set(P.hx + Math.sin(yaw) * 0.76, P.hy - 0.41, P.hz + Math.cos(yaw) * 0.76);      // 운전대 한가운데(눈 아래 28도). 운전대에 가리지 않게 늘 위에 그린다
    }
    U.face(CF, v.x, v.y, v.z); const D = U.dial || (U.dial = { x: 0, y: 0, z: 0, t: 0 }); D.x = v.x - P.hx; D.y = v.y - P.hy; D.z = v.z - P.hz; D.t = G.now;      // 알림이 그 위에 선다(xrui.js)
    U.plate(B, CF, 0.4, 0, 24.6, 7.6, 1, K.ink, 0.9); U.plate(B, CF, 0.4, 0, 24.6, 7.6, 1, K.dim, 0.5, 'frame');
    U.num(B, CF, -4.2, 0.7, 3, I.kmh, K.white, 1, 1); U.say(B, CF, -3.8, 0.2, 1.05, 'km/h', K.dim, 1, 0, 's'); if (I.name.length > 1) U.say(B, CF, -10.6, -2.6, 0.95, I.name, K.dim, 1, 0, 's');
    for (let i = 0; i < 2; i++) {
      const k = i ? I.fuel : I.hp, y = i ? -1.7 : 1.5, low = k < 0.25;
      B.q(CF, 0.9, y, 1.7, 1.7, U.icon(i ? 'v_bolt' : 'v_car'), low ? K.hot : K.paper, 1, 0);
      for (let j = 0; j < 10; j++) B.q(CF, 2.6 + j * 0.62, y, 0.44, 1.3, U.cells.seg, j < Math.ceil(k * 10) ? (low ? K.hot : K.white) : K.dim, j < Math.ceil(k * 10) ? 1 : 0.28, 0);
      U.say(B, CF, 9, y, 0.95, i ? (low ? '연료!' : '연료') : low ? '위험' : '차체', low ? K.hot : K.dim, 1, 0, 's');
    }
  }

  /* ── 세계에 꽂힌 표식 ── 지도 핀과 핑까지의 거리, 갓 내려온 보급 상자 */
  function pins() {
    if (G.state !== 'play') return;
    const L = G.pins || [];
    for (const q of L) {
      const D = Math.hypot(q.x - P.hx, q.z - P.hz);
      if (D < 6) continue;
      const k = Math.min(1, 160 / D), y = q.y === undefined ? G.floorAt(q.x, q.z) + 2 : q.y + 2;
      U.face(F1, P.hx + (q.x - P.hx) * k, P.hy + (y - P.hy) * k + 0.02 * D * k, P.hz + (q.z - P.hz) * k);
      B.q(F1, 0, 0, 2.2, 2.2, U.icon('v_pin'), q.who === '나' || !q.who ? K.amber : K.blue, 0.95, 0);
      const n = U.num(B, F1, -0.3, -1.9, 0.95, D, K.white, 0.95, 0.5); U.say(B, F1, -0.3 + n / 2, -1.9, 0.9, 'm', K.paper, 0.95, 0, 's');
    }
    for (const q of G.sq.pings) { const D = Math.hypot(q.x - P.hx, q.z - P.hz); if (D < 5) continue; const k = Math.max(1, D / 14); U.face(F1, q.x, q.y + 0.2 * k, q.z); const n = U.num(B, F1, -0.3, -0.4, 0.95, D, K.white, 0.95, 0.5); U.say(B, F1, -0.3 + n / 2, -0.4, 0.9, 'm', K.paper, 0.95, 0, 's'); }
    for (let i = 0; i < G.airdrops.length; i++) {
      const a = G.airdrops[i];
      if (!a.on || a.opened || G.now - seen[i] > 45) continue;
      const D = Math.hypot(a.x - P.hx, a.z - P.hz), k = Math.min(1, 160 / Math.max(1, D));
      if (D < 12) continue;
      U.face(F1, P.hx + (a.x - P.hx) * k, P.hy + ((a.y || 0) + 3 - P.hy) * k, P.hz + (a.z - P.hz) * k);
      B.q(F1, 0, 0, 2.1, 2.1, U.icon('v_crate'), K.blue, 0.95, 0); const n = U.num(B, F1, -0.3, -1.8, 0.95, D, K.white, 0.95, 0.5); U.say(B, F1, -0.3 + n / 2, -1.8, 0.9, 'm', K.paper, 0.95, 0, 's');
    }
  }

  /* ── 동료 표식 ── 이름, 하는 일, 체력 막대, 거리. squad.js의 이름표는 멀리서 0.5도밖에 안 되어 헤드셋에서 읽기 어렵다: VR에서는 그것을 끄고 여기서 늘 읽히는 크기로 그린다.
     총이 겨누는 곳과 겹치면 흐려진다 */
  let ML = [], mateT = 0;
  const stock = (on) => { for (const s of G.scene.children) if (s.isSprite && s.renderOrder === 43) s.material.visible = on; };      // 43은 squad.js의 분대 이름표만 쓴다
  G.on('xr', (on) => stock(!on));
  const WD = { zip: '줄 타는 중', air: '낙하 중', revive: '일으키는 중', heal: '치료 중', fight: '교전 중', hold: '지키는 중', loot: '물자 찾는 중' };
  const MD = new Float32Array(32);                             // 앞서 그린 표식의 방향(겹치면 위로 올린다)
  function mates(dt) {
    if (!G.sq.on || G.vrBagOpen || G.winCam || (G.recap && G.recap.busy) || (G.state !== 'play' && G.state !== 'over' && G.state !== 'lobby')) return;
    if ((mateT -= dt) <= 0) { mateT = 0.3; ML = G.sqMates(); }
    const q = U.ptr.R; let md = 0;
    for (const m of ML) {
      if (!m.alive || m.hide || m === G.spec) continue;
      const x = m.isPlayer ? m.hx : m.x, z = m.isPlayer ? m.hz : m.z, D = Math.hypot(x - P.hx, z - P.hz), y = m.y + (m.down ? 1.1 : 1.98) + 0.03 * D, l = Math.hypot(x - q.o.x, y - q.o.y, z - q.o.z) || 1;
      const c = q.c ? ((x - q.o.x) * q.d.x + (y - q.o.y) * q.d.y + (z - q.o.z) * q.d.z) / l : 0, a = c > 0.9976 ? 0.35 : 1, hp = G.clamp(m.hp === undefined ? 100 : m.hp, 0, 100), say = m.say && G.now - m.sayT < 2.8 ? m.say : '';
      if (U.menu.open && U.behind(x, y, z)) continue;          // 결과판의 글을 덮지 않는다
      U.face(F1, x, y, z);
      const ex = (x - P.hx) / l, ey = (y - P.hy) / l, ez = (z - P.hz) / l; let lift = 0;
      for (let i = 0; i < md; i += 4) if (ex * MD[i] + ey * MD[i + 1] + ez * MD[i + 2] > 0.9962) lift = Math.max(lift, MD[i + 3] + 1.8);
      if (lift) { F1[0] += F1[6] * lift; F1[1] += F1[7] * lift; F1[2] += F1[8] * lift; }
      const wn = U.wide(1.1, m.name, 's'), col = m.down ? K.amber : K.blue;
      U.plate(B, F1, 0, 0.1, Math.max(wn, 4.4) + 1, m.down || D > 12 ? 3.3 : 2.1, 0.5, K.ink, 0.62 * a);
      const up = m.down || D > 12 ? 0.75 : 0.25;
      U.say(B, F1, 0, up, 1.1, m.name, K.white, a, 0.5, 's');
      B.q(F1, 0, up - 0.88, 4.4, 0.36, U.cells.box, K.dim, 0.35 * a, 0); B.q(F1, -2.2 + (2.2 * hp) / 100, up - 0.88, (4.4 * hp) / 100, 0.36, U.cells.box, col, a, 0);
      if (m.down) { const fx = D > 12 ? -2.15 : -1; B.q(F1, fx, -0.98, 1, 1, U.icon('v_help'), K.amber, a, 0); U.say(B, F1, fx + 0.6, -1, 0.9, '기절', K.white, a, 0, 's'); }
      else if (D > 12) { const n = U.num(B, F1, -0.3, -1, 0.9, D, K.white, a, 0.5); U.say(B, F1, -0.3 + n / 2 + 0.05, -1, 0.85, 'm', K.paper, a, 0, 's'); }
      if (m.down && D > 12) { const n = U.num(B, F1, 0.35, -1, 0.85, D, K.white, a, 0); U.say(B, F1, 0.35 + n, -1, 0.8, 'm', K.paper, a, 0, 's'); }
      const top = (m.down || D > 12 ? 1.75 : 1.15) + 0.95, w = say || (!m.down && G.slides && G.slides.riding(m) && WD.zip) || (!m.down && G.sqStatus && WD[G.sqStatus(m).act]) || (!m.down && !G.sqStatus && m.mode === 'fight' ? WD.fight : '');
      if (say) { const ws = U.wide(1.15, say, 's'); U.plate(B, F1, 0, top + 0.2, ws + 1.4, 1.9, 0.6, K.ink, 0.92 * a); U.plate(B, F1, 0, top + 0.2, ws + 1.4, 1.9, 0.6, K.paper, 0.9 * a, 'frame'); U.say(B, F1, 0, top + 0.2, 1.15, say, K.white, a, 0.5, 's'); } else if (w) U.say(B, F1, 0, top - 0.05, 0.9, w, K.paper, a, 0.5, 's');
      if (md < 32) { MD[md] = ex; MD[md + 1] = ey; MD[md + 2] = ez; MD[md + 3] = lift + (say ? top + 1.2 : w ? top + 0.5 : top - 0.9); md += 4; }
    }
  }

  /* ── 소리 자막 ── (설정) 총성·폭발·발소리·차 소리를 그림, 말, 화살표로. 가장 가까운 셋 */
  const CP = [];
  for (let i = 0; i < 3; i++) CP.push({ t: -9, k: '', x: 0, z: 0, s: '' });
  const CK = { shot: ['v_bang', '총성', 3], boom: ['v_rock', '폭발', 3], step: ['v_run', '발소리', 1.4], car: ['v_car', '차 소리', 1.6] };
  let lastPing = 0, scanT = 0;
  const heard = (k, x, z) => { const D = Math.hypot(x - P.hx, z - P.hz); return CK[k][1] + ' · ' + U.dirWord(x, z) + ' ' + (D < 30 ? '가까이' : Math.round(D / 20) * 20 + ' m'); };
  function hear(k, x, z) {
    let c = CP.find((q) => q.k === k && G.now - q.t < CK[k][2] && Math.abs(G.angDiff(Math.atan2(q.x - P.hx, q.z - P.hz), Math.atan2(x - P.hx, z - P.hz))) < 0.6);
    if (!c) { c = CP[0]; for (const q of CP) if (q.t < c.t) c = q; }
    c.k = k; c.t = G.now; c.x = x; c.z = z; c.s = heard(k, x, z);
  }
  function captions(dt) {
    if (!U.opt('vrCap') || (G.state !== 'play' && G.state !== 'room')) return;
    for (const p of G.pings) if (p.t > lastPing && !p.m && Math.hypot(p.x - P.hx, p.z - P.hz) < 260 * (p.q || 1) && Math.hypot(p.x - P.hx, p.z - P.hz) > 1.5) hear('shot', p.x, p.z);
    if (G.pings.length) lastPing = Math.max(lastPing, G.pings[G.pings.length - 1].t);
    if ((scanT -= dt) <= 0) {                                  // 발소리와 차: 0.4초마다 둘레를 살핀다
      scanT = 0.4;
      for (const c of CP) if (c.k && G.now - c.t < CK[c.k][2]) c.s = heard(c.k, c.x, c.z);      // 몸을 돌리면 말도 바뀐다
      for (const b of G.bots) {
        if (!b.alive || b.down || b.drop || Math.abs(b.x - P.hx) > 24 || Math.abs(b.z - P.hz) > 24 || (G.mate && G.mate(b, P))) { b.cx = undefined; continue; }
        const m = b.cx === undefined ? 0 : Math.hypot(b.x - b.cx, b.z - b.cz);
        b.cx = b.x; b.cz = b.z;
        if (m > 0.55 && m < 5) hear('step', b.x, b.z);
      }
      for (const c of G.vehicles) if (c !== P.vehicle && Math.abs(c.speed || 0) > 3 && Math.hypot(c.x - P.hx, c.z - P.hz) < 90) hear('car', c.x, c.z);
    }
    let n = 0;
    for (const c of CP) {
      const a = G.now - c.t, L = c.k ? CK[c.k][2] : 0;
      if (!c.k || a > L) continue;
      U.at(F1, 0, -21 - n * 1.9, 1.5);
      const wd = U.wide(1.1, c.s, 's'), f = G.clamp((L - a) * 3, 0, 1);
      U.plate(B, F1, 0, 0, wd + 5.6, 1.8, 0.5, K.ink, 0.72 * f); B.q(F1, -wd / 2 - 1.6, 0, 1.35, 1.35, U.icon(CK[c.k][0]), K.paper, f, 0); U.say(B, F1, -wd / 2 - 0.6, 0, 1.1, c.s, K.white, f, 0, 's'); B.q(F1, wd / 2 + 1.4, 0, 1.7, 1.7, U.cells.arw, K.amber, f, rel(c.x, c.z));
      n++;
    }
  }
  G.on('match', () => { for (const m of HM) m.b = null; for (const s of HD) s.t = -9; for (const c of CP) c.t = -9; AL.t = -9; zoneT = -9; lastPing = G.now; seen.length = 0; LC.it = null; LC.on = false; });
  U.boomCap = (x, z) => { if (U.opt('vrCap') && G.inVR) hear('boom', x, z); };
  G.on('barrage', (b) => { if (b.on) U.boomCap(b.x, b.z); });

  /* ── 매 프레임 ── */
  G.updateXRHud = function (dt) {
    if (G.vrVignette) vig.visible = false;
    else { vig.material.opacity += ((G.moveK && G.opt.vignette ? 0.8 : 0) - vig.material.opacity) * (1 - Math.exp(-8 * dt)); vig.visible = vig.material.opacity > 0.02; }
    const own = !G.vrBusyHands, held = G.gun.parent !== G.camera && G.gun.visible && !U.ptr.R.point, live = G.state === 'play' || G.state === 'room', aim = held && live, R = U.ptr.R;
    if (!U.ptr.L.point) { G.offFist.visible = own && !!G.offGrip; G.offGlove.visible = own && !G.offGrip; }
    const at = R.p && !R.touch, show = held && (at || U.opt('vrLaser'));
    laser.visible = show; dot.visible = false;
    if (show) { laser.position.set(0, 0.03, G.muzzleZ); laser.scale.z = at ? Math.max(0.05, R.t - R.back) : 4; if (at && R.t < R.back + 0.03) laser.visible = false; }
    if (aim && !at && show) {                                  // 총이 겨누는 곳의 점: 표적 위에서는 희어지고 커진다
      G.getAim(o, d);
      const h = G.hitscan(o.x, o.y, o.z, d.x, d.y, d.z, 120, null), t = h.t;
      laser.scale.z = Math.min(t, 40);
      dot.position.set(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t); dot.scale.setScalar((0.004 + t * 0.0035) * (h.bot ? 1.6 : 1));
      dot.material.color.setHex(h.bot ? 0xffffff : 0xff5a36); dot.visible = t < 120;
    }
    if (G.state === 'title' || G.paused) return;
    ammo(dt); marks(); hurts(); feed(); drops(); alert(); status(dt); rings(); arc(); loot(dt); dash(); pins(); mates(dt); captions(dt);
  };
  /* 배낭 창이 놓은 것을 도로 줍기: 카드가 뜬 물건에 지도 든 손을 뻗어 그립(손을 맡은 파일이 있으면 그쪽이 한다) */
  U.takes.push(function (dt, I) {
    if (G.vrBusyHands || !I.hit('lg') || !U.lootAt || !G.pickItem || G.state !== 'play') return;
    const it = U.lootAt, q = U.ptr.L.pos;
    if (Math.hypot(it.x - q.x, (it.y || 0) + tall(it) - q.y, it.z - q.z) > 0.8 || Math.hypot(q.x - P.hx, q.z - P.hz) < 0.3) return;
    if (G.pickItem(it.id)) { I.use.lg = true; G.haptic('left', 0.6, 40); }
  });
})();
