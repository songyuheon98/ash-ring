/* 잿빛 고리 · xr — 메타 퀘스트 3: 세션, 컨트롤러 읽기, 두 손의 자리(G.xrHand), 걷기·돌기·붙잡고 오르기, 진동.
   단추 배치는 xrbind.js(표), 자세와 멀미 줄이기는 xrfeel.js, 차·비행선 갑판·활강·헤엄은 xrride.js.
   매 프레임 새 물체를 만들지 않는다(헤드셋에서 쓰레기 치우기가 돌면 화면이 끊긴다) */
(function () {
  'use strict';
  const G = window.G, C = G.cfg, ctrl = [], hapt = { left: null, right: null }, v1 = new THREE.Vector3(), eul = new THREE.Euler(), rgb = Math.PI / 180;
  const KEYS = ['lt', 'lg', 'ls', 'x', 'y', 'rt', 'rg', 'rs', 'a', 'b'], blank = () => { const o = {}; for (const k of KEYS) o[k] = false; return o; };
  let raw = blank(), rawP = blank(), now = blank(), prev = blank();                 // 지금·지난 프레임에 누른 단추. raw는 그대로, now는 다른 꾸러미가 가져간 것을 뺀 것
  const own = blank(), mute = blank();                                               // own: 다른 꾸러미가 가져간 단추, mute: 헤드셋을 다시 썼을 때 이미 눌려 있던 단추(뗄 때까지 모른 척한다)
  let snapArmed = true, sprint = false, hold = false, asleep = false, recentre = false, nadeOut = false, lift = null;
  const hyp = (x, z) => Math.sqrt(x * x + z * z), hyp3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);      // Math.hypot은 부를 때마다 쓰레기를 만든다
  G.inVR = false; G.xrFrames = 0; G.moveK = 0;

  /* 두 손: L 지도 든 손, R 총 든 손(왼손잡이면 실제 좌우가 바뀐다). pos·quat 월드 자세, vel 몸에 견준 손의 빠르기(월드 방향, m/s, 0.035초로 고른 값: 걷거나 돌아도 섞이지 않는다),
     lp 몸 기준 자리, on 추적되는가, busy 무엇을 쥐고 있는지('' 'gun' 'fore' 'mag' 'nade' 'loot' 'climb' 'wheel' 'panel' 'door' 'steer') */
  const mk = () => ({ obj: null, on: false, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), vel: new THREE.Vector3(), lp: new THREE.Vector3(), lv: new THREE.Vector3(), fresh: true, busy: '' });
  const H = (G.xrHand = { L: mk(), R: mk() });
  const ROLE = ['L', 'R'], SIDE = { L: 'left', R: 'right' };

  G.haptic = function (hand, power, ms) {
    const a = hapt[hand];
    if (!a || asleep) return;
    try {
      if (a.pulse) a.pulse(G.clamp(power, 0, 1), ms);
      else if (a.playEffect) a.playEffect('dual-rumble', { duration: ms, strongMagnitude: power, weakMagnitude: power });
    } catch (e) { /* 진동이 없어도 게임은 된다 */ }
  };

  /* 'ok' 가능 / 'none' 헤드셋 없음 / 'blocked' 이 페이지를 감싼 틀이 막음 / 'insecure' https가 아님 */
  G.checkXR = function () {
    if (!window.isSecureContext) return Promise.resolve('insecure');
    if (!navigator.xr) return Promise.resolve('none');
    return navigator.xr.isSessionSupported('immersive-vr').then(
      (ok) => (ok ? 'ok' : 'none'),
      (e) => (e && e.name === 'SecurityError' ? 'blocked' : 'none'));
  };

  /* 설정에 따라 총 드는 손이 바뀐다. 코드에서 right는 총 든 손, left는 지도 든 손을 뜻한다 */
  const gunHand = () => (G.opt.lefty ? 'left' : 'right'), offHand = () => (G.opt.lefty ? 'right' : 'left');
  function mount() {
    H.L.obj = H.R.obj = null;
    for (const c of ctrl) {
      if (c.userData.hand === gunHand()) { H.R.obj = c; H.R.fresh = true; if (G.inVR) G.mountGun(c); }
      else if (c.userData.hand === offHand()) { H.L.obj = c; H.L.fresh = true; if (G.inVR && G.tablet) { c.add(G.tablet); if (G.offGlove) c.add(G.offGlove); if (G.offFist) c.add(G.offFist); } }
    }
  }
  G.initXR = function () {
    const r = G.renderer;
    r.xr.enabled = true;
    /* 몸(rig)과 머리·손 사이의 한 층: 높이만 더한다(단추로 웅크리기, 앉아서 하기, 키 차이). PC에서는 늘 0이다 */
    lift = G.vrLift = new THREE.Group();
    G.rig.add(lift); lift.add(G.camera);
    G.onOpt((k) => { if (k === 'lefty' && G.inVR) { letGo(); mount(); } });
    for (let i = 0; i < 2; i++) {
      const c = r.xr.getController(i);
      c.userData.hand = '';
      c.addEventListener('connected', (e) => { c.userData.hand = e.data ? e.data.handedness : ''; mount(); });
      c.addEventListener('disconnected', () => { c.userData.hand = ''; mount(); });
      lift.add(c); ctrl.push(c);
    }
  };

  /* 꺼내 든 투척물을 던지지 않고 도로 넣는다: 헤드셋을 벗는 순간 발밑에 떨어뜨리지 않게. 회복 중에는 던지지 못하는 규칙(nade.js)을 잠깐 빌린다 */
  function shelve() { const P = G.player, t = P.healT; nadeOut = false; P.healT = 1; G.nadeRelease(); P.healT = t; }
  /* 쥐고 있던 것을 모두 놓고, 누르던 단추를 잊는다 */
  function letGo() {
    drop('L', true); drop('R', true);
    if (nadeOut) shelve();
    for (const k of KEYS) { mute[k] = true; own[k] = raw[k] = rawP[k] = now[k] = prev[k] = false; }      // 뗄 때까지는 누르지 않은 것으로 친다
    if (G.xrForget) G.xrForget();
    sprint = false; snapArmed = false; G.sq.hold = G.offGrip = false;
    const P = G.player; P.trig = P.thrust = false; P.trigPrev = true;
  }
  function onEnd() {
    const P = G.player, yaw = Math.atan2(-P.fx, -P.fz);
    letGo();
    G.inVR = false; asleep = recentre = false; hapt.left = hapt.right = null; for (const k of KEYS) mute[k] = false;
    H.L.on = H.R.on = false; H.L.busy = H.R.busy = '';
    if (paused) { paused = false; G.paused = false; }
    if (G.xrFeel) G.xrFeel.end();
    lift.position.y = 0;
    G.mountGun(null);
    if (G.tablet && G.tablet.parent) G.tablet.parent.remove(G.tablet);
    if (G.offGlove && G.offGlove.parent) G.offGlove.parent.remove(G.offGlove);
    if (G.offFist && G.offFist.parent) G.offFist.parent.remove(G.offFist);
    G.camera.position.set(0, C.EYE, 0); G.camera.rotation.set(0, 0, 0);
    /* 머리가 있던 자리와 보던 쪽을 그대로 화면에 넘긴다: 방 안에서 걸어간 만큼 몸(rig)과 머리가 어긋나 있다 */
    if (!P.vehicle) { G.rig.position.x = P.bx === undefined ? P.hx : P.bx; G.rig.position.z = P.bz === undefined ? P.hz : P.bz; G.rig.rotation.y = yaw; }
    G.rig.updateMatrixWorld(true);
    if (G.onExitVR) G.onExitVR();
    G.emit('xr', false);
  }

  /* 헤드셋을 벗었거나 시스템 메뉴가 떠 있는 동안: 입력을 비우고, 혼자 하는 판이면 시간도 멈춘다. 돌아오면 누르고 있던 단추는 뗄 때까지 모른 척한다.
     벽에 매달려 있었으면 손은 놓지 않는다(메뉴를 보다가 떨어지지 않게) */
  let paused = false;
  /* 멈췄다 이어 하는 첫 프레임: 이미 눌려 있는 단추는 뗄 때까지 모른 척한다(계속하기를 누른 방아쇠로 총이 나가지 않게) */
  function resume() {
    for (const k of KEYS) mute[k] = true;
    if (G.xrForget) G.xrForget();
    /* 벽에 매달린 채 메뉴를 보고 왔다: 그립을 아직 쥐고 있으면 그대로 잇고, 놓았으면 다시 쥘 때까지 매달려 있는다 */
    if (grab.L.on) { grab.L.latch = true; mute.lg = false; }
    if (grab.R.on) { grab.R.latch = true; mute.rg = false; }
    snapArmed = false; H.L.fresh = H.R.fresh = true;
  }
  function onVisible(s) {
    const away = s.visibilityState !== 'visible';
    if (away === asleep) return;
    asleep = away;
    if (away) {
      const L = grab.L.on, R = grab.R.on;
      if (!L && !R) letGo(); else { for (const k of KEYS) mute[k] = true; if (G.xrForget) G.xrForget(); G.player.trig = false; }
      if (G.state === 'play' && (G.solo || !G.net.on) && !G.paused) { paused = true; G.paused = true; }
    } else {
      if (paused) { paused = false; G.paused = false; }
      resume();
    }
    G.emit('xrsleep', away);
  }

  /* 버튼을 누른 그 순간에 불러야 한다(브라우저가 사용자 동작을 요구한다) */
  G.enterVR = function () {
    const r = G.renderer;
    G.audio.init();
    r.xr.setFramebufferScaleFactor(G.opt.vrScale);            // 설정한 해상도 배율로 화면을 만든다
    return navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor'] }).then((s) => {
      r.xr.setReferenceSpaceType('local-floor');
      s.addEventListener('end', onEnd);
      s.addEventListener('visibilitychange', () => onVisible(s));
      return r.xr.setSession(s).then(() => {
        G.inVR = true; G.xrFrames = 0; asleep = false; recentre = false; snapArmed = true;
        for (const k of KEYS) { own[k] = mute[k] = raw[k] = rawP[k] = now[k] = prev[k] = false; }
        if (G.xrForget) G.xrForget();
        const ref = r.xr.getReferenceSpace();
        if (ref && ref.addEventListener) ref.addEventListener('reset', () => { recentre = true; });      // 헤드셋의 '정면 다시 맞추기'
        rate.reset(s); fov = -1;
        mount();
        if (G.xrFeel) G.xrFeel.start();
        if (G.onEnterVR) G.onEnterVR();
        eul.setFromQuaternion(G.camera.quaternion, 'YXZ'); LP.x = G.camera.position.x; LP.z = G.camera.position.z; LP.yaw = eul.y;      // 첫 프레임에 머리가 어디 있든 세워 둔 자리에서 시작한다
        G.emit('xr', true);                                         // VR 세션이 열리고 닫힐 때 알린다
      });
    });
  };
  G.exitVR = function () { const s = G.renderer.xr.getSession(); if (s) s.end(); };

  /* ── 초당 프레임과 주변 해상도 ──
     90으로 시작하고, 화질을 끝까지 낮춰도(quality.js의 마지막 단계) 버벅이면 72로 내린다. 5분 동안 넉넉하면 한 번 더 90을 시도한다 */
  const rate = (G.xrRate = {
    hz: 0, low: false, okT: 0, tries: 0,
    set(s, hz) { if (!s.updateTargetFrameRate) return; try { const p = s.updateTargetFrameRate(hz); if (p && p.catch) p.catch(() => {}); this.hz = hz; } catch (e) { /* 그 값을 못 받는 기기 */ } },
    best(s, top) { const L = s.supportedFrameRates; let b = 0; if (L) for (let i = 0; i < L.length; i++) if (L[i] <= top + 0.5 && L[i] > b) b = L[i]; return b; },
    reset(s) { this.low = false; this.okT = 0; this.tries = 0; const b = this.best(s, 90); if (b) this.set(s, b); },
    /* 1초마다(성능 계기가 부른다) */
    tick(p) {
      const s = G.renderer.xr.getSession(), Q = G.q;
      if (!s || !p.vr || !Q || !G.opt.autoQ || asleep) return;
      const last = Q.level >= 3;
      if (!this.low && last && Q.bad >= 3) { const b = this.best(s, 72); if (b) { this.low = true; this.okT = 0; this.set(s, b); Q.bad = 0; Q.log.push([Math.round(G.now), 'hz' + b, p.fps]); } }
      else if (this.low && Q.level <= 1 && p.cpu < 6) { if (++this.okT > 300 && this.tries < 2) { this.low = false; this.tries++; this.okT = 0; this.set(s, this.best(s, 90) || 72); } } else this.okT = 0;
    }
  });
  let fov = -1;
  function foveate() {
    /* 주변을 흐리게 그려 아낀다. 글을 읽는 대기실·결과판에서는 약하게, 싸울 때는 세게. 화질을 낮춘 단계에서는 늘 최대 */
    const xr = G.renderer.xr, st = G.state, f = G.q && G.q.level >= 2 ? 1 : st === 'title' || st === 'over' ? 0.4 : st === 'room' ? 0.6 : 0.9;
    if (f !== fov && xr.setFoveation) { fov = f; xr.setFoveation(f); }
  }

  /* 머리를 축으로 몸을 돌린다(서 있는 자리가 밀리지 않게) */
  function snap(a) {
    const h = G.camera.getWorldPosition(v1), p = G.rig.position, dx = p.x - h.x, dz = p.z - h.z, c = Math.cos(a), s = Math.sin(a);
    p.x = h.x + dx * c + dz * s; p.z = h.z - dx * s + dz * c;
    G.rig.rotation.y += a;
    G.rig.updateMatrixWorld(true);
    if (grab.L.on || grab.R.on) { hands(0); for (const k of ROLE) if (grab[k].on) grab[k].at.copy(H[k].pos); }      // 매달린 채 돌면 손이 옮겨 간 자리를 새로 붙잡은 것으로 친다
  }
  G.xrTurn = snap;

  /* 머리의 자리가 갑자기 바뀌었을 때(정면 다시 맞추기, 추적을 놓쳤다 찾았을 때, 첫 프레임): 게임 속의 자리와 보는 쪽은 그대로 두고 몸(rig)만 옮긴다.
     이것이 없으면 다시 맞출 때마다 몇 걸음을 순간 이동해 벽 속에 들어가기도 한다 */
  const LP = { x: 0, z: 0, yaw: 0 };                          // 지난 프레임의 머리(몸 기준)
  function rebase() {
    const cam = G.camera, rig = G.rig, r = rig.rotation.y, c = Math.cos(r), s = Math.sin(r), P = G.player;
    const wx = rig.position.x + LP.x * c + LP.z * s, wz = rig.position.z - LP.x * s + LP.z * c;
    eul.setFromQuaternion(cam.quaternion, 'YXZ');
    let yaw = r + LP.yaw;
    if (P.vehicle && recentre) { yaw = P.vehicle.yaw + Math.PI; P.seatOff.x = cam.position.x; P.seatOff.y = cam.position.y; P.seatOff.z = cam.position.z; }      // 차 안에서 다시 맞추면 그 자세로 자리에 바로 앉는다
    const n = yaw - eul.y, c2 = Math.cos(n), s2 = Math.sin(n), lx = cam.position.x, lz = cam.position.z;
    rig.rotation.y = n;
    rig.position.x = wx - (lx * c2 + lz * s2); rig.position.z = wz - (-lx * s2 + lz * c2);
    rig.updateMatrixWorld(true);
    H.L.fresh = H.R.fresh = true;
    if (grab.L.on || grab.R.on) { hands(0); for (const k of ROLE) if (grab[k].on) grab[k].at.copy(H[k].pos); }
  }

  /* 두 손의 자세와 빠르기 */
  function hands(dt) {
    lift.updateWorldMatrix(true, false);
    const r = G.rig.rotation.y, cs = Math.cos(r), sn = Math.sin(r), k = dt > 0 ? 1 - Math.exp(-dt / 0.035) : 0;
    for (let i = 0; i < 2; i++) {
      const h = H[ROLE[i]], o = h.obj;
      h.on = !!o && o.visible;
      if (!h.on) { h.vel.set(0, 0, 0); h.lv.set(0, 0, 0); h.fresh = true; continue; }
      if (o.matrixAutoUpdate) o.updateMatrix();
      o.matrixWorld.multiplyMatrices(lift.matrixWorld, o.matrix);
      h.pos.setFromMatrixPosition(o.matrixWorld); h.quat.setFromRotationMatrix(o.matrixWorld);
      const p = o.position, dx = p.x - h.lp.x, dy = p.y - h.lp.y, dz = p.z - h.lp.z;
      if (dt > 0) {
        if (h.fresh || dx * dx + dy * dy + dz * dz > 1) { h.lv.set(0, 0, 0); h.fresh = false; }      // 추적이 튀었다
        else { h.lv.x += (dx / dt - h.lv.x) * k; h.lv.y += (dy / dt - h.lv.y) * k; h.lv.z += (dz / dt - h.lv.z) * k; }
        h.lp.copy(p);
      }
      h.vel.set(h.lv.x * cs + h.lv.z * sn, h.lv.y, -h.lv.x * sn + h.lv.z * cs);
    }
  }
  /* 손을 다른 일에 쓰고 있지 않은가('gun'은 총을 든 채라 붙잡을 수 있다) */
  const free = (h) => h.on && (h.busy === '' || h.busy === 'gun');
  G.xrFree = (role) => free(H[role]);

  /* ── 붙잡고 오르기 ── 그립을 쥔 손이 벽·상자·부두 끝에 닿아 있으면 그 점을 붙잡는다. 붙잡은 점은 월드에 박혀 있고, 손을 당기면 몸이 반대쪽으로 간다.
     두 손이면 두 점의 평균을 따른다. 놓는 순간 손을 당기던 기세로 튀어 오른다 */
  const gr = () => ({ on: false, at: new THREE.Vector3(), v: new THREE.Vector3(), tick: 0, was: '', latch: false }), grab = (G.xrGrab = { L: gr(), R: gr() }), pull = { x: 0, y: 0, z: 0 };
  let hung = false, gripL = false, gripR = false;                       // 표(xrbind.js)의 grab·grip 단추를 쥐고 있는가
  function reach(h) {
    if (G.grabbable(h.pos.x, h.pos.y, h.pos.z)) return true;
    const D = G.decks, p = h.pos;                             // 부두·갑판의 가장자리
    for (let i = 0; i < D.length; i++) { const d = D[i]; if (Math.abs(p.y - d.y) < 0.2 && p.x > d.x0 - 0.22 && p.x < d.x1 + 0.22 && p.z > d.z0 - 0.22 && p.z < d.z1 + 0.22 && d.y - G.player.y > 0.3) return true; }
    return false;
  }
  function drop(k, quiet) {
    const g = grab[k];
    if (!g.on) return;
    g.on = g.latch = false; if (H[k].busy === 'climb') H[k].busy = g.was;
    if (G.vrGrabEnd) G.vrGrabEnd(SIDE[k]);
    if (!quiet) G.haptic(SIDE[k], 0.25, 20);
  }
  /* 매달린 것을 조용히 그만둔다(쓰러졌거나, 턱을 넘기 시작했거나, 판이 바뀌었다) */
  function unhang() { drop('L', true); drop('R', true); hung = false; }
  function climb(dt) {
    const P = G.player;
    let n = 0, let2 = null;
    pull.x = pull.y = pull.z = 0;
    for (let i = 0; i < 2; i++) {
      const k = ROLE[i], h = H[k], g = grab[k];
      let held = k === 'L' ? gripL : gripR;
      if (asleep && g.on) { n++; continue; }                  // 시스템 메뉴를 보는 동안은 매달린 채로 있는다
      if (g.latch) { if (held) g.latch = false; else { held = true; if (g.latch === true) { g.latch = 1; G.vrToast('매달려 있습니다 · 그립을 다시 쥐세요', 'pick'); } } }
      if (!g.on) {
        if (!held || !free(h) || (k === 'L' && (nadeOut || G.nadeHeld() || G.sq.revTarget)) || !reach(h)) continue;
        if (G.vrGrabStart && G.vrGrabStart(SIDE[k])) continue;      // 손 꾸러미가 이 그립을 다른 데 썼다
        grab.L.latch = grab.R.latch = false;
        g.on = true; g.at.copy(h.pos); g.v.set(0, 0, 0); g.tick = 0; g.was = h.busy; h.busy = 'climb';
        G.haptic(SIDE[k], 0.75, 45);
      } else if (!held || !h.on) { drop(k); let2 = g; continue; }
      const dx = g.at.x - h.pos.x, dy = g.at.y - h.pos.y, dz = g.at.z - h.pos.z;
      if (dx * dx + dy * dy + dz * dz > 0.25) { drop(k); G.haptic(SIDE[k], 1, 60); continue; }      // 몸이 막혀 50 cm 넘게 어긋났다: 손이 미끄러진다
      g.v.multiplyScalar(Math.exp(-dt / 0.12)); if (h.vel.lengthSq() > g.v.lengthSq()) g.v.copy(h.vel);                 // 바로 앞 순간의 가장 센 당김: 손가락을 펴는 동안 손이 느려져도 기세가 남는다
      h.busy = 'climb';                                       // 다른 꾸러미가 판을 닫으며 지웠어도 매달린 손은 매달린 손이다
      pull.x += dx; pull.y += dy; pull.z += dz; n++;
      g.tick += Math.abs(dy) + hyp(dx, dz);
      if (g.tick > 0.12) { g.tick = 0; G.haptic(SIDE[k], 0.16, 12); }                       // 당기는 만큼 결이 느껴진다
    }
    if (n) { pull.x /= n; pull.y /= n; pull.z /= n; hung = true; return pull; }
    if (hung) {
      hung = false;
      if (let2) {                                             // 마지막 손을 놓았다: 손의 빠르기를 거꾸로 몸에 싣는다
        const v = let2.v;
        P.vx = G.clamp(-v.x * 1.05, -4.5, 4.5); P.vy = G.clamp(-v.y * 1.05, -3, 5.6); P.vz = G.clamp(-v.z * 1.05, -4.5, 4.5);
      } else P.vx = P.vy = P.vz = 0;
    }
    return null;
  }
  /* 몸을 턱 위로 충분히 끌어올렸으면(눈이 붙잡은 곳보다 45 cm 위) 그대로 올라서서 끝낸다 */
  function overEdge() {
    const P = G.player, g = grab.L.on && (!grab.R.on || grab.L.at.y >= grab.R.at.y) ? grab.L : grab.R;
    if (!g.on || G.mantle.on || P.hy - g.at.y < 0.45) return false;
    const fx = P.fx, fz = P.fz, dx = g.at.x - P.hx, dz = g.at.z - P.hz, l = hyp(dx, dz);
    if (l > 0.12) { P.fx = dx / l; P.fz = dz / l; }
    const ok = G.tryMantle();
    P.fx = fx; P.fz = fz;
    if (ok) unhang();
    return ok;
  }

  /* 지도 든 손을 총 앞쪽에 받치면 조준이 안정된다(퍼짐이 절반). 받치는 동안 지도는 숨긴다. 손 꾸러미(xrhands.js)가 있으면 앞손잡이를 쥔 것으로 본다 */
  function steadyCheck() {
    const P = G.player;
    let on = false;
    if (G.tablet && P.vehicle && !G.vrBusyHands) G.tablet.visible = true;      // 핸들을 놓으면 손목 지도가 돌아온다
    if (G.vrBusyHands) { if (H.L.busy === 'fore') P.steady = true; else if (H.L.busy) P.steady = false; return; }
    if (H.L.on && !H.L.busy && G.gun.parent !== G.camera && !P.swim) { G.gun.localToWorld(G.holdAt ? v1.copy(G.holdAt) : v1.set(0, -0.02, -0.26)); on = H.L.pos.distanceTo(v1) < 0.2; }
    if (on && !P.steady) G.haptic('left', 0.4, 30);
    P.steady = on;
    if (G.tablet) G.tablet.visible = !on && !G.nadeHeld() && !P.swim;
  }

  /* 다른 VR 파일이 단추를 먼저 가져가는 자리. 함수가 (dt, I)를 받아, 쓴 단추를 I.use.키 = true로 적으면 그 단추는 뗄 때까지 아래의 기본 동작에 쓰이지 않는다
     (스틱은 I.use.lstick·I.use.rstick, 그 프레임만). 대기실·갑판·판 안에서 매 프레임 차례로 불린다.
     I = { now, prev: 지금·지난 프레임에 누른 단추(lt lg ls x y 지도 든 손 / rt rg rs a b 총 든 손), lv, rv, lgv, rgv: 방아쇠·그립을 당긴 정도 0~1, lx ly rx ry: 스틱, hit(k), up(k), use } */
  G.xrTake = [];
  const use = Object.assign(blank(), { lstick: false, rstick: false });
  const I = (G.xrIn = { now: raw, prev: rawP, lx: 0, ly: 0, rx: 0, ry: 0, lv: 0, rv: 0, lgv: 0, rgv: 0, use: use, hit: (k) => !!I.now[k] && !I.prev[k], up: (k) => !I.now[k] && !!I.prev[k] });
  const val = (b) => (b ? b.value || (b.pressed ? 1 : 0) : 0), dn = (b, at) => !!b && (b.pressed || b.value > (at || 2));
  function key(k, on) { if (!on) mute[k] = false; raw[k] = on && !mute[k]; }

  function read(s) {
    let L = false, R = false;
    I.lx = I.ly = I.rx = I.ry = I.lv = I.rv = I.lgv = I.rgv = 0;
    const src = s.inputSources, gun = gunHand(), n = asleep ? 0 : src.length;
    for (let i = 0; i < n; i++) {
      const e = src[i], gp = e.gamepad, hd = e.handedness;
      if (!gp || (hd !== 'left' && hd !== 'right')) continue;
      const ax = gp.axes, bt = gp.buttons, j = ax.length >= 4 ? 2 : 0, sx = ax[j] || 0, sy = ax[j + 1] || 0, act = (gp.hapticActuators && gp.hapticActuators[0]) || gp.vibrationActuator || null;
      if (hd === gun) {
        R = true; hapt.right = act; I.rx = sx; I.ry = sy; I.rv = val(bt[0]); I.rgv = val(bt[1]);
        key('rt', dn(bt[0], 0.5)); key('rg', dn(bt[1])); key('rs', dn(bt[3])); key('a', dn(bt[4])); key('b', dn(bt[5]));
      } else {
        L = true; hapt.left = act; I.lx = sx; I.ly = sy; I.lv = val(bt[0]); I.lgv = val(bt[1]);
        key('lt', dn(bt[0])); key('lg', dn(bt[1])); key('ls', dn(bt[3])); key('x', dn(bt[4])); key('y', dn(bt[5]));
      }
    }
    if (!L) for (let i = 0; i < 5; i++) raw[KEYS[i]] = false;
    if (!R) for (let i = 5; i < 10; i++) raw[KEYS[i]] = false;
    if (mute.lt) I.lv = 0; if (mute.rt) I.rv = 0;
  }

  /* 걷는 방향의 기준: 머리가 보는 쪽, 또는 지도 든 손이 가리키는 쪽(설정 vrDir) */
  const D = { x: 0, z: -1, swing: 0 };
  function heading() {
    const P = G.player;
    D.x = P.fx; D.z = P.fz;
    if (!G.opt.vrDir || !H.L.on) return;
    const q = H.L.quat, x = -2 * (q.x * q.z + q.w * q.y), z = -(1 - 2 * (q.x * q.x + q.y * q.y)), l = hyp(x, z);
    if (l > 0.35) { D.x = x / l; D.z = z / l; }              // 손이 거의 위나 아래를 가리키면 머리를 따른다
  }
  /* 팔을 흔들어 달리기(설정 vrRun): 스틱을 앞으로 민 채 두 팔을 번갈아 흔들면 달린다 */
  function arms(dt) {
    const a = H.L.lv, b = H.R.lv, on = H.L.on && H.R.on, s = on && a.y * b.y < 0 ? Math.min(Math.abs(a.y), Math.abs(b.y)) + Math.abs(a.z - b.z) * 0.35 : 0;
    D.swing += ((s > 0.45 ? 1 : 0) - D.swing) * (1 - Math.exp(-(s > 0.45 ? 9 : 2.2) * dt));      // 팔이 방향을 바꾸는 순간에도 끊기지 않게 천천히 식는다
    return D.swing > 0.35;
  }

  function jump() {
    const P = G.player;
    if (P.ride) { if (G.xrLeap) G.xrLeap(); else G.jumpShip(); return; }
    if (P.fall) { G.flightOpen(); return; }
    if (P.down || G.mantle.on) return;
    if (grab.L.latch || grab.R.latch) { unhang(); return; }
    if (G.xrCarNear && G.xrCarNear() && G.tryVehicle && G.tryVehicle()) return;              // 차를 보고 있으면 탄다
    if (G.tryMantle() || P.air) return;
    if (G.xrFeel && !G.xrFeel.stand()) return;                                               // 머리 위가 낮으면 뛰지 않는다
    if (P.swim) return;
    if (G.jump) G.jump(); else { P.vy = 5.4; P.air = true; G.audio.foot(P.y > G.SHIP.y - 2); }
    G.haptic('left', 0.2, 25); G.haptic('right', 0.2, 25);
  }

  /* 든 총의 무게와 가파른 오르막은 PC와 똑같이 걸음을 늦춘다(player.js의 maxSpeed와 같은 셈) */
  function load(x, z) {
    const P = G.player, l = hyp(x, z);
    let k = G.heft ? G.heft(P.weapons[P.cur]) : 1;
    if (l > 0.05 && P.bx !== undefined) { const g = (G.floorAt(P.bx + (x / l) * 0.8, P.bz + (z / l) * 0.8) - P.y) / 0.8; if (g > 0.25 && g < 6) k *= 1 - 0.5 * Math.min(1, (g - 0.25) / 1.1); }
    return k;
  }

  const lastAt = { t: 0, n: 0 }, plantBusy = [false, false], wish = { x: 0, z: 0 };
  function frame(dt) {
    const s = G.renderer.xr.getSession(), P = G.player, st = G.state, F = G.xrFeel, cam = G.camera;
    G.xrFrames++;
    const mx = cam.position.x - LP.x, mz = cam.position.z - LP.z;
    if (recentre || G.xrFrames === 1 || mx * mx + mz * mz > 0.55) rebase();
    if (F) { if (recentre) F.recal(); F.pre(dt); }
    recentre = false;
    eul.setFromQuaternion(cam.quaternion, 'YXZ'); LP.x = cam.position.x; LP.z = cam.position.z; LP.yaw = eul.y;
    if ((G.xrFrames & 31) === 1) foveate();
    const t = raw; raw = rawP; rawP = t;                     // 지난 프레임의 것과 맞바꾼다(새로 만들지 않는다)
    read(s); hands(dt);
    I.now = raw; I.prev = rawP;
    for (const k in use) use[k] = false;
    const live = st === 'play' || st === 'room' || st === 'title';
    /* 모는 동안: 핸들을 쥔 손의 단추와, 달리는 동안의 두 방아쇠(가속·제동)는 다른 꾸러미에게 보이지 않는다(손목판을 스쳐 가리켰다고 가속이 끊기지 않게) */
    const wv = st === 'play' && P.vehicle && P.vehicle.driver === P ? G.xrWheel : null, fast = !!wv && Math.abs(P.vehicle.speed) > 2, k0 = raw.rt, k1 = raw.rg, k2 = raw.lt, k3 = raw.lg;
    if (wv) { if (wv.R || (fast && !k1)) raw.rt = false; if (wv.R) raw.rg = false; if (wv.L || fast) raw.lt = false; if (wv.L) raw.lg = false; }
    if (live) for (let i = 0; i < G.xrTake.length; i++) G.xrTake[i](dt, I);
    if (wv) { raw.rt = k0; raw.rg = k1; raw.lt = k2; raw.lg = k3; }
    let lx = I.lx, ly = I.ly, rx = I.rx, ry = I.ry;
    if (use.lstick) lx = ly = 0;
    if (use.rstick) rx = ry = 0;
    for (let i = 0; i < 10; i++) { const k = KEYS[i]; if (!raw[k]) own[k] = false; else if (use[k]) own[k] = true; now[k] = raw[k] && !own[k]; }
    const car = P.vehicle && st === 'play', E = G.xrEval(now, dt, !car ? 'move' : P.vehicle.driver === P ? 'drive' : 'ride', rx, ry), rtHit = now.rt && !prev.rt;
    const gL0 = gripL, gR0 = gripR;
    gripL = !!(E.grab || E.wheelL); gripR = !!(E.grip || E.wheelR);
    G.moveK = 0;
    if (F) F.turnV = 0;
    if (st === 'lobby') {                                                        // 시작 누름이 첫 발이 되지 않게 방아쇠 상태를 이어 준다
      P.trig = false;
      if (rtHit && G.xrFrames > 20) { G.startPlay(); P.trig = P.trigPrev = true; }
      return;
    }
    if (st === 'over') { P.trig = false; if (rtHit && G.overT > 1 && G.vrMenuClick()) hold = true; return; }
    if (!live) return;

    const home = st === 'title';                                                 // 개인 대기실: 걸어 다니고 메뉴만 누른다
    if (!now.rt) hold = false;
    if (home || hold || G.vrPointing()) {                                        // 메뉴를 가리키는 동안은 쏘지 않고 누른다
      P.trig = false;
      if (rtHit && G.vrMenuClick()) { hold = true; return; }                     // 누른 손가락을 뗄 때까지는 쏘지 않는다
    } else P.trig = !!E.fire || !!(car && E.gas && gripR && H.R.busy !== 'steer');      // 모는 동안 방아쇠는 가속이다. 총 든 손 그립을 함께 쥐면 쏜다
    if (P.swim || grab.R.on || H.R.busy === 'climb') P.trig = false;                  // 물속에서, 그 손으로 매달린 채로는 쏘지 못한다
    steadyCheck();
    if (!home) {
      if (E.reload && !P.ride && !P.fall) G.reload(); else if (E.reload) jump();
      if (E.take && G.takeSwap) { if (G.takeSwap()) G.haptic('right', 0.6, 60); }      // 칸이 찼을 때 발밑의 총과 맞바꾸기
      if (E.swap) G.swapWeapon();
      if (E.mode && G.nextMode) G.nextMode();
      if (E.heal && st === 'play') G.useMed();
    }
    if (E.ping) G.sqPing();                                                      // 길게(0.35초) 누르면 총이 가리키는 곳에 분대 핑
    if (E.map) G.tabletZoom = G.tabletZoom > 1 ? 1 : 5.2;                        // 짧게 누르면 손목 지도 확대

    /* 돌기: 끊어 돌기(30·45·90도)거나 부드럽게. 스틱을 위아래로 민 것(웅크리기·일어서기)이 돌기로 새지 않게 한다 */
    const T = G.opt.turn, ax = Math.abs(rx), side = ax > Math.abs(ry) * 0.9 && !(car && G.xrSteering && G.xrSteering());
    if (T === 0) {
      if (ax > 0.15 && side) { const v = (rx > 0 ? -1 : 1) * Math.pow((ax - 0.15) / 0.85, 1.4) * 2.5; snap(v * dt); if (F) F.turnV = v; }
    } else if (ax < 0.35) snapArmed = true;
    else if (snapArmed && ax > 0.65 && side) { snapArmed = false; snap((rx > 0 ? -1 : 1) * T * rgb); G.haptic('right', 0.12, 12); if (F) F.snapped(); }

    /* 스틱: 가운데 14%는 쉬는 자리, 살살 밀면 천천히 걷는다 */
    const m = hyp(lx, ly);
    let f = 0, sd = 0;
    if (m > 0.14) { const k = Math.pow(Math.min(1, (m - 0.14) / 0.78), 1.35) / m; f = -ly * k; sd = lx * k; }
    if (E.sprint) sprint = !sprint;
    if (m < 0.3 || f < 0.3) sprint = false;
    const run = sprint || (G.opt.vrRun === 1 && f > 0.3 && arms(dt));

    if (car) { if (G.xrDrive) G.xrDrive(dt, gripL, gripR, E, f, sd, I); else { P.thrust = false; G.driveUpdate(dt, f, -sd); } G.moveK = Math.abs(P.vehicle ? P.vehicle.speed : 0) > 2 ? 1 : 0; return; }
    if (E.jump) jump();
    if (P.vehicle) return;                                                       // 방금 차에 탔다: 다음 프레임부터 운전
    if (F) { if (E.crouch) F.down(); if (E.prone) F.prone(); if (E.stand) F.stand(); if (run) F.stand(); }

    /* 지도 든 손 그립: 쓰러진 동료 일으키기 > 차 문 > 가슴께의 수류탄 > 벽 붙잡기 */
    const lgHit = gripL && !gL0, rgHit = gripR && !gR0;
    G.sq.hold = G.offGrip = gripL;
    if (lgHit && !G.sq.revTarget && !grab.L.on && free(H.L)) nadeOut = !!G.nadeGrab(H.L.obj);
    if (!gripL && gL0) { nadeOut = false; G.nadeRelease(); }
    if (G.xrDoor && ((lgHit && !nadeOut && !G.sq.revTarget && free(H.L) && G.xrDoor('L')) || (rgHit && free(H.R) && G.xrDoor('R')))) { own.lg = own.rg = true; return; }
    P.thrust = !home && !!E.jet && !P.down && !P.ride && !P.swim;                // 지도 든 손 방아쇠: 추진 배낭
    if (P.jet && G.xrFrames % 7 === 0) { G.haptic('left', 0.32, 50); if (P.glide) G.haptic('right', 0.2, 50); }

    if (P.ride && G.xrDeck) { G.syncPlayer(); heading(); G.xrDeck(dt, D.x * f - D.z * sd, D.z * f + D.x * sd, f, sd); return; }

    plantBusy[0] = ctrl[0] === (H.L.obj) ? grab.L.on || !free(H.L) : grab.R.on || !free(H.R);
    plantBusy[1] = ctrl[1] === (H.L.obj) ? grab.L.on || !free(H.L) : grab.R.on || !free(H.R);
    /* 두 손으로 겨누는 중이거나 쏘는 중에는 담에 얹은 손이 조금 내려가도 넘지 않는다. 총 든 손은 일부러 내리누를 때만 */
    if (P.steady || now.rt) plantBusy[0] = plantBusy[1] = true; else if (H.R.vel.y > -0.35) plantBusy[ctrl[0] === H.R.obj ? 0 : 1] = true;
    G.handPlant(ctrl, plantBusy);                                                // 손을 턱 위에 얹고 내리누르면 짚고 넘는다
    let pl = null;
    if (!P.down && !G.mantle.on) pl = climb(dt); else if (grab.L.on || grab.R.on) unhang();
    G.syncPlayer();
    if (pl && overEdge()) pl = null;
    if (G.xrAir) G.xrAir(dt, f, sd, !!pl); else { P.glide = P.air && !pl && P.deploy; P.fDive = P.glide ? f : 0; }      // 활강·날기: 두 팔과 스틱으로 방향을 잡는다
    if (P.fall && F) { f = G.clamp(f + F.fallF, -1, 1); sd = G.clamp(sd + F.fallS, -1, 1); }      // 자유 낙하: 벌린 두 팔로도 떠밀린다
    if (P.air && !P.glide && !P.jet && !P.fall && !pl && f > 0.3 && P.vy < 1.5 && P.vy > -10) G.tryMantle();   // 뛰어서 닿은 턱은 붙잡고 올라간다
    heading();
    /* 뒷걸음과 옆걸음은 PC처럼 조금 느리고, 엎드리면 기어간다 */
    let q = 1;
    if (!P.air && m > 0.14) { const c = f / (hyp(f, sd) || 1); q = c < -0.3 ? 0.78 : c < 0.3 ? 0.92 : 1; if (P.prone) q *= 0.44; q *= load(D.x * f - D.z * sd, D.z * f + D.x * sd); }
    wish.x = (D.x * f - D.z * sd) * q; wish.z = (D.z * f + D.x * sd) * q;
    if (P.swim && G.xrSwim) G.xrSwim(dt, wish);
    G.movePlayer(dt, wish.x, wish.z, run && !P.crouch, pl);
    if (G.xrAirDone) G.xrAirDone();
    G.moveK = m > 0.15 || P.glide || G.mantle.on ? 1 : 0;
    if (home && P.y < G.SHIP.by - 5) G.vrHome();                                 // 상갑판에서 떨어지면 다시 올려 준다
  }
  G.updateXR = function (dt) {
    if (!G.renderer.xr.getSession()) return;
    const drawn = G.renderer.info.render.frame;
    if (G.now - lastAt.t > 0.4 && drawn - lastAt.n > 12 && G.xrFrames > 1) resume();      // 화면은 그려졌는데 여기는 불리지 않았다: 멈춤 메뉴에 있었다(한 번 끊긴 프레임은 아니다)
    lastAt.t = G.now; lastAt.n = drawn;
    frame(dt);
    if (G.xrFeel) G.xrFeel.post(dt);
    hands(0);                                                // 몸이 옮겨진 뒤의 손 자리: 이 뒤에 도는 코드(조준·패널·총)가 한 프레임 늦은 자리를 보지 않게
    const t = now; now = prev; prev = t;
  };
  /* 판이 바뀌면 지난 판에서 쥐고 있던 것을 잊는다: 다음 판의 첫 프레임에 엉뚱하게 튀지 않게 */
  const fresh = () => { unhang(); nadeOut = sprint = false; H.L.busy = H.R.busy = ''; };
  G.on('match', fresh); G.on('title', fresh); G.on('over', fresh);
  G.on('init', () => {
    const p0 = G.onPerf;
    G.onPerf = function (p) { if (p0) p0(p); rate.tick(p); };
  });
})();
