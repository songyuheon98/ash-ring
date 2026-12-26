/* 잿빛 고리 · xrload — VR 재장전을 손으로: 장전 단추로 탄창을 떨구고, 지도 든 손이 허리춤에서 새 탄창을 꺼내 총에 밀어 넣고, 비어 있던 총이면 슬라이드·장전 손잡이·노리쇠를 당긴다.
   산탄총은 한 발씩 넣고(넣다가도 쏜다), 저격총은 쏠 때마다 노리쇠가 천천히 저절로 돈다. 손을 노리쇠 곁에서 뒤로 채면 바로 돈다.
   탄약의 셈은 버튼으로 할 때와 같다: 탄창을 끼울 때 한꺼번에 옮기고, 그 전에 그만두면 아무것도 줄지 않는다. 너무 빨리 끼워도 버튼 장전의 7할은 걸린다.
   설정 vrReload가 0이거나 탈것에 앉아 있으면 버튼 장전 그대로다 */
(function () {
  'use strict';
  const G = window.G, X = G.vrh, P = G.player;
  if (!X) return;
  const L = X.L, R = X.R, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), clamp = G.clamp, sin = Math.sin, cos = Math.cos;
  const t1 = V(), t2 = V(), t3 = V(), q1 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), ONE = V(1, 1, 1);
  /* step: '' 없음, 'out' 탄창이 빠졌다(새 탄창을 꺼낼 차례), 'in' 새 탄창을 들었다, 'bolt' 당겨서 한 발을 물릴 차례. need: 약실이 빈 총(무기를 바꿔도 남는다) */
  const M = (X.load = { id: '', step: '', out: false, t0: 0, ready: 0, need: {}, rail: -1, held: false, pull: 0, back: 0, auto: 0, shellT: 0, slam: 0, want: 0 });
  /* 저격총의 노리쇠: k 0 닫힘 → 0.22 들어 올림 → 0.5 끝까지 당김 → 0.78 밀어 넣음 → 1 닫힘 */
  const B = (X.bolt = { on: false, t: 0, k: 0, run: 0, hand: false, shell: false, id: '' });
  const wst = (id) => G.wstat(id) || G.WEAPONS[id], byHand = (X.byHand = () => X.on && X.live && X.opt('vrReload', 1) !== 0 && !P.vehicle && !P.swim);
  const isShell = (Z) => !!Z && (Z.cls === 'pump' || !!(G.WEAPONS[Z.id] || {}).shellT), snd = (id, k) => { const A = G.audio; if (A.reloadPart) A.reloadPart(id, k); else if (k === 'bolt') { A.clink(0, 0); A.dry(); } else A.reload(k === 'in'); };
  const room = () => { const id = X.cur(), W = wst(id); return X.melee() ? 0 : Math.max(0, Math.min(W.mag - (P.mags[id] || 0), P.ammo | 0)); };
  let told = {}, keep = 0; G.vrReloadK = 0;
  const tip = (id, text, side) => { if (G.vrTip) G.vrTip(id, text, side === 'left' ? 'L' : 'R', 4); else if ((told[id] = (told[id] || 0) + 1) < 4) X.say(side === 'left' ? L : R, text); };
  const step = (s) => { M.step = s; G.vrReloadStep = s; };

  function cancel() { M.btn = 0; keep = 0; G.vrReloadK = 0; M.out = M.held = false; M.rail = -1; M.ready = 0; M.auto = 0; M.pull = M.back = 0; M.want = 0; step(M.need[X.cur()] ? 'bolt' : ''); }
  X.magBusy = () => M.step === 'out' || M.step === 'in';
  X.magLabel = function () {
    const Z = X.kit; if (!byHand() || !Z || Z.melee || !X.gunShown()) return '';
    const n = P.ammo | 0; if (!room() && !X.magBusy()) return '';
    return n <= 0 ? '예비 탄약 없음' : isShell(Z) ? '산탄 · 남은 탄 ' + n : (Z.wheel ? '탄 묶음' : '탄창') + ' · 남은 탄 ' + n;
  };

  /* ───── 장전 단추 ───── */
  function press() {
    const id = X.cur(), Z = X.kit, W = wst(id);
    if (!X.gunShown()) { X.draw(0); return; }
    if (X.melee() || P.healT > 0) return;
    if (M.need[id] && !M.out) { if (!(M.auto > 0)) { M.auto = 0.45; X.haptic(R, 0.35, 25); } return; }      // 당기는 대신 단추로 노리쇠를 놓는다
    if (X.magBusy()) { if (!L.hold) tip('vrhold', (G.XU && G.XU.keyName ? G.XU.keyName('reload') : '장전 단추') + ' 누르고 있기 · 저절로 장전', 'right'); X.say(L, isShell(Z) ? '허리춤에서 산탄 꺼내기' : Z.wheel ? '허리춤에서 탄 묶음 꺼내기' : '허리춤에서 탄창 꺼내기'); return; }
    if ((P.mags[id] || 0) >= W.mag) { X.say(R, '탄창이 가득하다'); return; }
    if (P.ammo <= 0) { G.audio.dry(); X.say(R, '예비 탄약 없음'); return; }
    if (isShell(Z)) { step('out'); M.want = G.now; X.haptic(R, 0.35, 25); tip('vrshell', '허리춤에서 산탄을 쥐어 총 밑에 밀어 넣기', 'left'); return; }
    eject(Z);
    tip('vrmag', '허리춤에서 그립으로 ' + (Z.wheel ? '탄 묶음' : '새 탄창') + '을 꺼내 끼우기', 'left');
  }
  function eject(Z) {
    M.out = true; M.t0 = G.now; M.id = Z.id; step('out');
    snd(Z.id, 'out'); X.haptic(R, 0.5, 35);
    if (Z.magGeo && !Z.wheel) dropMag(Z);
    if (Z.wheel && G.ejectShell) for (let i = 0, n = Math.max(0, wst(Z.id).mag - (P.mags[Z.id] | 0)); i < n; i++) G.ejectShell(Z.id);
  }
  /* 새 탄창이 들어갔다 */
  function insert(Z, self) {
    const id = Z.id, W = wst(id), empty = !(P.mags[id] > 0), n = room();
    P.mags[id] = (P.mags[id] || 0) + n; P.ammo -= n;
    M.out = M.held = false; M.rail = -1; M.slam = 1;
    M.ready = Math.max(G.now, (M.t0 || G.now) + W.reload * (empty ? 0.72 : 0.7));
    snd(id, 'in'); X.haptic(R, 0.7, 45); X.haptic(L, 0.8, 45); X.rec.vx += 1.1;
    if (empty && !Z.wheel) { M.need[id] = true; step('bolt'); if (self) M.auto = 0.45; else tip('vrrack', Z.cls === 'bolt' ? '지도 든 손으로 노리쇠를 당기기' : Z.side ? '슬라이드를 쥐고 뒤로 당기기' : '장전 손잡이를 쥐고 뒤로 당기기', 'left'); }
    else { step(''); if (Z.wheel) snd(id, 'bolt'); }
    G.emit('vrload', id, n);
  }
  /* 손을 쓰기 어려울 때: 탄창을 빼 놓은 채(산탄총은 산탄을 꺼낼 차례에) 장전 단추를 0.6초 누르고 있으면 나머지가 저절로 이어진다. 걸리는 시간은 단추 장전과 같고, 지도 든 손이 새 탄창을 잡으면 손이 이어받는다 */
  const loadKey = () => { const b = G.xrBindOf && G.xrBindOf('reload'); return (b && b.key) || 'a'; };
  function byButton(dt, I) {
    const Z = X.kit, id = Z && Z.id;
    if (M.step !== 'out' || !Z || L.hold || !X.gunShown() || P.healT > 0 || room() <= 0) { keep = 0; M.btn = 0; G.vrReloadK = 0; return; }
    const W = wst(id), sh = isShell(Z);
    if (!(M.btn > 0)) {
      keep = I && I.now[loadKey()] && !G.swapOffer ? keep + dt : 0;
      if (keep < 0.6) return;
      M.btn = G.now; M.done = Math.max(G.now + 0.7, (M.t0 || G.now) + W.reload * (P.mags[id] > 0 ? 0.86 : 1)); M.shellT = W.shellT || 0.4;
      X.hush(); X.haptic(R, 0.45, 30); X.haptic(L, 0.3, 20);
    }
    if (!sh) { G.vrReloadK = clamp((G.now - M.btn) / (M.done - M.btn), 0.02, 1); if (G.now >= M.done) { M.btn = 0; G.vrReloadK = 0; insert(Z, true); } return; }
    M.want = G.now; M.shellT -= dt; G.vrReloadK = clamp(1 - M.shellT / (W.shellT || 0.4), 0.02, 1);
    if (M.shellT > 0) return;
    M.shellT = W.shellT || 0.4; oneShell(Z);
    if (room() <= 0) { M.btn = 0; G.vrReloadK = 0; if (M.need[id]) { step('bolt'); M.auto = 0.45; } else step(''); }
  }
  function oneShell(Z) {                                       // 산탄 한 발
    if (!(P.mags[Z.id] > 0)) M.need[Z.id] = true;
    P.mags[Z.id] = (P.mags[Z.id] || 0) + 1; P.ammo--;
    snd(Z.id, 'in'); X.haptic(R, 0.4, 25); X.rec.vx += 0.5;
  }
  function chamber(quick) {                                    // 한 발을 물렸다
    const id = X.cur();
    M.need[id] = false; M.auto = 0; M.back = 1; M.ready = Math.max(M.ready, G.now + (quick ? 0.05 : 0.08));
    snd(id, 'bolt'); X.haptic(R, 0.65, 40); X.haptic(L, 0.5, 30); if (M.step === 'bolt') step('');
  }

  /* ───── 떨어지는 빈 탄창 ───── */
  const FALL = []; let fi = 0;
  function dropMag(Z) {
    let f = FALL[fi]; if (!f) { f = FALL[fi] = { m: new THREE.Mesh(Z.magGeo, X.mat), t: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, y: 0 }; f.m.frustumCulled = false; G.scene.add(f.m); }
    fi = (fi + 1) % 2;
    const g = G.gun; g.updateWorldMatrix(true, false); g.matrixWorld.decompose(f.m.position, f.m.quaternion, t1); f.m.geometry = Z.magGeo;
    t2.copy(Z.mdir).applyQuaternion(f.m.quaternion);
    f.t = 2.6; f.vx = t2.x * 0.5 + (P.vx || 0); f.vy = t2.y * 0.5; f.vz = t2.z * 0.5 + (P.vz || 0); f.wx = (Math.random() - 0.5) * 3; f.wz = (Math.random() - 0.5) * 3; f.c = Z.mc; f.m.visible = true; f.rest = false;
    f.y = (G.standAt ? G.standAt(P.hx, P.hz, P.y + 0.4) : P.y) + 0.02;
  }
  function falls(dt) {
    for (const f of FALL) {
      if (!(f.t > 0)) continue;
      if ((f.t -= dt) <= 0) { f.m.visible = false; continue; }
      if (f.rest) continue;
      f.vy -= 9.8 * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt;
      f.m.rotateX(f.wx * dt); f.m.rotateZ(f.wz * dt);
      t1.copy(f.c).applyQuaternion(f.m.quaternion);
      if (f.m.position.y + t1.y < f.y) { f.m.position.y = f.y - t1.y; if (f.vy < -1.2) { f.vy *= -0.22; f.vx *= 0.4; f.vz *= 0.4; f.wx *= -0.5; f.wz *= 0.5; G.audio.clink(1.4, 0); } else f.rest = true; }
    }
  }

  /* ───── 새 탄창을 쥔 손 ───── */
  const toGun = (v, out) => out.copy(v).sub(X.gp).applyQuaternion(q1.copy(X.gq).invert());      // 틀 좌표 → 총 좌표
  X.grabs.push({
    id: 'mag', busy: 'mag', roles: 'L',
    score: (h) => (h.zone && h.zone.id === 'mag' && byHand() && X.gunShown() && !X.melee() && room() > 0 ? Math.min(0.5, h.palm.distanceTo(h.zone.c) / 0.3) : -1),
    start: function (h) {
      const Z = X.kit;
      M.held = true; M.rail = -1; M.id = Z.id; M.shellT = 0; if (!M.out && !isShell(Z)) M.t0 = G.now;
      if (M.step !== 'bolt') step('in');
      X.haptic(h, 0.6, 35); G.audio.clink(0, 0);
    },
    tick: function (h, dt) {
      const Z = X.kit;
      if (!byHand() || !Z || Z.id !== M.id || !M.held) return false;
      toGun(h.palm, t2);
      if (isShell(Z)) return shells(h, Z, dt);
      const s = Z.m || Z.l; t3.subVectors(t2, s.c);
      const along = t3.dot(Z.mdir); t3.addScaledVector(Z.mdir, -along);
      const off = t3.length(), was = M.rail;
      if (M.rail < 0) { if (along > 0.012 && along < 0.13 && off < 0.075) { M.rail = along; X.haptic(h, 0.35, 20); if (!M.out && !Z.wheel) eject(Z), step('in'); } } else if (off > 0.13 || along > 0.18) M.rail = -1;
      else M.rail = clamp(along, 0, 0.13);
      if (M.rail >= 0 && M.rail < 0.02) { insert(Z); return false; }      // 끝까지 밀어 넣었다
      if (was >= 0 && M.rail >= 0 && Math.abs(M.rail - was) > 0.004) X.haptic(h, 0.12, 10);
      return true;
    },
    end: function (h, dropped) {
      if (!M.held) return;
      const Z = X.kit;
      if (!dropped && M.rail >= 0 && M.rail < 0.06 && Z && Z.id === M.id) { insert(Z); return; }      // 거의 다 들어갔을 때 놓으면 마저 들어간다
      M.held = false; M.rail = -1;
      if (M.step === 'in') step(M.out || (Z && isShell(Z) && room() > 0 && G.now - M.want < 12) ? 'out' : '');
      X.haptic(h, 0.2, 18);
    }
  });
  /* 산탄: 장전구에 대고 있으면 한 발씩 들어간다 */
  function shells(h, Z, dt) {
    const s = Z.p, d = t2.distanceTo(s.c), W = wst(Z.id), T = W.shellT || 0.4;
    if (d < 0.085) M.rail = 0; else if (d > 0.12) M.rail = -1;
    M.shellT -= dt;
    if (M.rail === 0 && M.shellT <= 0) {
      if (room() <= 0) { step(M.need[Z.id] ? 'bolt' : ''); return false; }
      oneShell(Z); M.shellT = T; X.haptic(h, 0.55, 30);
      if (room() <= 0) { M.held = false; step(M.need[Z.id] ? 'bolt' : ''); if (M.need[Z.id]) tip('vrpump', '앞손잡이를 쥐고 뒤로 당겼다 밀기', 'left'); return false; }
    }
    return true;
  }

  /* ───── 당기기 ───── 슬라이드·장전 손잡이·노리쇠. 펌프는 앞손잡이를 쥔 채로 당긴다 */
  const rackSpot = (Z) => (Z.cls === 'bolt' ? Z.k : Z.side ? Z.rk : Z.b), travel = (Z) => (Z.cls === 'bolt' ? 0.075 : Z.cls === 'pump' ? 0.085 : Z.side ? Z.sdz : 0.06);
  const canRack = (Z) => !!Z && byHand() && X.gunShown() && !Z.melee && (Z.cls === 'bolt' && B.on ? !B.run : M.need[Z.id] && !M.out && Z.cls !== 'pump');
  let r0 = 0;
  X.grabs.push({
    id: 'rack', busy: 'mag', roles: 'L',
    score: function (h) { const Z = X.kit; if (!canRack(Z)) return -1; const d = h.palm.distanceTo(X.onGun(rackSpot(Z).c, t1)); return d < 0.15 ? (d / 0.15) * 0.6 : -1; },
    start: function (h) { M.pull = 0; r0 = toGun(h.palm, t2).z; X.haptic(h, 0.45, 25); if (B.on) B.hand = true; G.audio.clink(0, 0); },
    tick: function (h) {
      const Z = X.kit; if (!Z || !byHand() || !X.gunShown()) return false;
      const len = travel(Z), d = toGun(h.palm, t2).z - r0, p = clamp(d, 0, len);
      if (d < -0.03) r0 = t2.z;
      if (Math.abs(p - M.pull) > 0.008) X.haptic(h, 0.14, 10);
      if (Z.cls === 'bolt') {
        if (B.on) { if (!B.shell) { M.pull = p; B.k = 0.22 + 0.28 * (p / len); if (p > len * 0.8) open(Z); return true; } M.pull = Math.min(M.pull, p + 0.0); B.k = 0.5 + 0.28 * (1 - p / len); if (p < len * 0.35) { shut(); return false; } return true; }
        if (!M.cock) { M.pull = p; if (p > len * 0.8) { M.cock = true; snd(Z.id, 'bolt'); X.haptic(h, 0.5, 30); X.haptic(R, 0.4, 25); } return true; }
        M.pull = p; if (p < len * 0.35) { M.cock = false; M.pull = 0; chamber(); M.back = 0; return false; } return true;
      }
      M.pull = p;
      if (p > len * 0.82) { M.pull = 0; chamber(); return false; }      // 끝까지 당겼다: 놓으면서 앞으로 튕겨 나간다
      return true;
    },
    end: function (h) { if (Z0() === 'bolt' && B.on) { if (B.shell) shut(); else B.k = 0; } if (M.cock) { M.cock = false; chamber(); M.back = 0; } B.hand = false; M.pull = 0; X.haptic(h, 0.15, 12); }
  });
  const Z0 = () => (X.kit ? X.kit.cls : '');
  /* 펌프: 앞손잡이를 쥔 손을 뒤로 5 cm 넘게 당기면 한 발이 물린다 */
  let pz = null, pumpT = 0;
  X.pumpOff = V();
  function pump(dt) {
    const Z = X.kit;
    if (!Z || Z.cls !== 'pump' || !X.foreOn || !M.need[Z.id] || !byHand()) { pz = null; pumpT = Math.max(0, pumpT - dt * 0.7); return; }
    const z = toGun(L.palm, t2).z; if (pz === null || z < pz) pz = z;
    pumpT = clamp(z - pz, 0, 0.085);
    if (pumpT > 0.05) { chamber(); pz = null; }
  }

  /* ───── 저격총의 노리쇠 ───── */
  G.on('fire', function (id, W) {
    const Z = X.kit;
    if (!X.on || !Z || Z.id !== id) return;
    if (!byHand()) return;
    if (M.btn && isShell(Z)) { M.btn = 0; keep = 0; G.vrReloadK = 0; step(''); }      // 저절로 넣다가도 쏘면 멈춘다
    if (Z.cls === 'bolt') { B.on = P.mags[id] > 0; B.t = 0; B.k = 0; B.run = 0; B.hand = B.shell = false; B.id = id; B.cd = 60 / W.rpm; if (!B.on) M.need[id] = false; }
    if (!(P.mags[id] > 0)) { M.ready = 0; auto(); }
  });
  function open(Z) { B.shell = true; X.quietOff(() => G.ejectShell(Z.id)); snd(Z.id, 'bolt'); X.haptic(R, 0.4, 25); if (B.hand) X.haptic(L, 0.5, 25); }
  function shut() { B.on = false; B.hand = false; B.k = 0; B.run = 0; P.fireCd = Math.min(P.fireCd, Math.max(0.05, B.cd * 0.85 - B.t)); snd(B.id, 'bolt'); X.haptic(R, 0.55, 30); }
  function boltTick(dt) {
    const Z = X.kit;
    if (!B.on) return;
    if (!Z || Z.id !== B.id || !byHand()) { B.on = false; return; }
    B.t += dt;
    if (B.hand) return;
    const near = L.on && !L.hold && X.gunShown() && L.palm.distanceTo(X.onGun(Z.k.c, t1)) < 0.4;
    if (!B.run && near) { t2.copy(L.v).applyQuaternion(q1.copy(X.gq).invert()); if (t2.z > 1.1) { B.run = 1 / 0.4; X.haptic(L, 0.5, 30); } }      // 노리쇠 곁에서 손을 뒤로 챈다
    if (!B.run && B.t > B.cd * 1.32 - 0.62) B.run = 1 / 0.62;
    if (B.run) { const k0 = B.k; B.k += dt * B.run; if (k0 < 0.48 && B.k >= 0.48 && !B.shell) open(Z); if (B.k >= 1) shut(); }
  }

  /* ───── 매 프레임 ───── */
  function auto() {                                            // 총이 비었거나 빈 방아쇠를 당겼다: 버튼 장전이라면 저절로 시작할 때
    const Z = X.kit; if (!Z || Z.melee || X.magBusy()) return;
    if (M.need[Z.id]) { tip('vrrack2', '당겨서 한 발을 물리기 · 장전 단추로도 된다', 'left'); return; }
    if (P.ammo > 0 && !G.XU) tip('vrdry', '장전 단추를 눌러 ' + (isShell(Z) ? '산탄을 넣기' : '탄창 빼기'), 'right');
  }
  let was = false;
  X.steps.push(function (dt, I) {
    const id = X.cur(), on = byHand();
    if (id !== M.id) { if (L.hold && L.hold.busy === 'mag') X.drop(L, true); M.id = id; cancel(); B.on = false; }
    if (!on) { if (was) { M.need = {}; cancel(); step(''); B.on = false; } was = false; return; }
    was = true;
    if (P.healT > 0 && X.magBusy() && M.out) M.t0 = Math.max(M.t0, G.now - 0.4);
    if (M.need[id] && !(P.mags[id] > 0)) { M.need[id] = false; if (M.step === 'bolt') step(''); }
    if (M.need[id] && M.step === '') step('bolt');
    if (M.step === 'out' && isShell(X.kit) && (room() <= 0 || (G.now - M.want > 12 && !L.hold))) step(M.need[id] ? 'bolt' : '');
    if (M.auto > 0 && (M.auto -= dt) <= 0) { M.auto = 0; if (M.need[id]) chamber(true); }
    pump(dt); boltTick(dt); byButton(dt, I);
    const dry = M.out || M.need[id] || !!M.auto, busy = dry || B.on || G.now < M.ready;
    if (busy) {
      X.block = true;
      if (I && I.hit('rt') && dry && X.gunShown()) { G.audio.dry(); X.haptic(R, 0.2, 15); if (!M.out) auto(); else X.say(L, '허리춤에서 탄창 꺼내기'); }
    }
  });

  /* 총의 조각과 쥔 탄창을 놓는다. gunvis가 모델을 나눠 놓은 총에서만 조각이 움직인다 */
  let mag = null, K0 = null, parts = null;
  function find(K) {
    K0 = K; parts = { mag: null, slide: null, pump: null, sight: null };
    const c = G.gun.children;
    for (const m of c) { const g = m.geometry; if (!g) continue; if (g === K.mag || g === K.big) parts.mag = m; else if (K.slide && g === K.slide) parts.slide = m; else if (K.pump && g === K.pump) parts.pump = m; }
    if (K.side && c[4] && c[4].isMesh && c[4] !== parts.mag) parts.sight = c[4];
  }
  function bolt(m, k) {
    const s = G.smooth, li = k < 0.22 ? s(k / 0.22) : k > 0.8 ? 1 - s((k - 0.8) / 0.2) : 1, bk = k < 0.22 ? 0 : k < 0.5 ? s((k - 0.22) / 0.28) : k < 0.78 ? 1 - s((k - 0.5) / 0.28) : 0, a = li * 0.95, y = 0.042;
    m.rotation.z = a; m.position.set(sin(a) * y, y - cos(a) * y, bk * 0.075); m.updateMatrix(); return bk * 0.075;
  }
  /* 다음에 손이 갈 자리의 표시: 처음 네 번은 늘, 그 뒤로는 그 차례에서 2.5초 넘게 머뭇거릴 때만 뜬다. 겹동그라미가 오므라들며 자리를 짚는다(색이 아니라 모양과 움직임으로 안다) */
  let mark = null, mT = 0, mS = '', done = 0, mK = 0;
  G.on('vrload', () => { done++; });
  function wellOf(Z) {                                         // 탄창이 들어가는 구멍: 탄창 바닥에서 꽂는 쪽으로 탄창 길이만큼 올라간 자리
    const g = Z.magGeo, o = V().copy(Z.mc); if (!g || !Z.mc) return V().copy((Z.m || Z.l).c);
    if (!g.boundingBox) g.computeBoundingBox();
    return o.addScaledVector(Z.mdir, -Math.max(0, (g.boundingBox.max.y - Z.mc.y) / Math.max(0.5, -Z.mdir.y) - 0.035));
  }
  function guide(dt) {
    const Z = X.kit, s = byHand() && X.gunShown() && !(P.healT > 0) ? M.step : '';
    if (s !== mS) { mS = s; mT = 0; }
    mT += dt;
    const sh = isShell(Z), fit = M.rail >= 0 || (L.hold && L.hold.id === 'rack') || M.auto > 0 || M.btn > 0 || (s === 'bolt' && Z.cls === 'pump' && X.foreOn), on = !!s && !fit && mT > (done < 4 ? 0.25 : 2.5);
    mK += ((on ? 1 : 0) - mK) * (1 - Math.exp(-12 * dt));
    if (!mark) {
      if (!on) return;
      const p = [], ix = [], n = 28; [[0.0135, 0.0165, 1], [0.0035, 0.0062, 1]].forEach((q) => { const b = p.length / 3; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; p.push(cos(a) * q[0], sin(a) * q[0], 0, cos(a) * q[1], sin(a) * q[1], 0); if (i < n) ix.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
      mark = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide }));
      mark.renderOrder = 28; mark.frustumCulled = false; X.root.add(mark);
    }
    mark.visible = mK > 0.03; if (!mark.visible) return;
    if (s === 'out') { for (const z of X.zones) if (z.id === 'mag') mark.position.copy(z.c); }
    else if (s === 'in') { if (sh) t1.copy(Z.p.c); else t1.copy(Z.well || (Z.well = wellOf(Z))); X.onGun(t1, mark.position); }
    else if (s === 'bolt') { const q = Z.cls === 'pump' ? X.foreSpot() : rackSpot(Z); if (q) X.onGun(q.c, mark.position); }
    const u = (mT * 1.1) % 1, far = s === 'out' ? 2 : 1;
    mark.scale.setScalar(far * (1.55 - 0.55 * G.smooth(Math.min(1, u * 1.6)))); mark.material.opacity = mK * (0.95 - 0.35 * u); mark.quaternion.copy(G.camera.quaternion);
  }
  const off = V();
  X.lates.push(function (dt, first) {
    const Z = X.kit;
    if (!mag) { mag = new THREE.Mesh(new THREE.BufferGeometry(), X.mat); mag.matrixAutoUpdate = false; mag.frustumCulled = false; mag.visible = false; X.root.add(mag); }
    if (!Z) { mag.visible = false; return; }
    const on = byHand(), K = Z.K, id = Z.id;
    if (first) {
      falls(dt); guide(dt);
      M.back = Math.max(0, M.back - dt / 0.06); M.slam = Math.max(0, M.slam - dt / 0.12);
      if (!K.plain && on && X.gunShown()) {
        const own = P.att && P.att[id] && P.att[id].mag ? K.big : K.mag;
        if (K0 !== K || (parts.mag && parts.mag.geometry !== K.mag && parts.mag.geometry !== K.big) || (own && !parts.mag)) find(K);
        if (parts.mag && (M.out || Z.wheel)) { if (M.out) parts.mag.visible = false; }
        const need = M.need[id], len = travel(Z), hold = L.hold && L.hold.id === 'rack';
        const sl = hold ? M.pull : M.auto > 0 ? len * clamp((0.45 - M.auto) / 0.25, 0, 1) : M.back > 0 ? len * M.back : need && Z.side ? len : M.out && Z.side && !(P.mags[id] > 0) ? len : -1;
        if (Z.cls === 'bolt') { if (parts.pump) { const k = B.on ? B.k : hold ? (M.cock ? 0.5 + 0.28 * (1 - M.pull / len) : 0.22 + 0.28 * (M.pull / len)) : M.auto > 0 ? 1 - M.auto / 0.45 : need || (M.out && !(P.mags[id] > 0)) ? 0.5 : 0; const z = bolt(parts.pump, k); off.set(0, 0, z); } }
        else if (Z.cls === 'pump') { off.set(0, 0, 0); }
        else if (sl >= 0 && parts.slide) { parts.slide.position.z = sl; parts.slide.updateMatrix(); if (parts.sight && Z.side) { parts.sight.position.z = sl; parts.sight.updateMatrix(); } off.set(0, 0, sl); } else off.set(0, 0, Math.max(0, sl));
        if (Z.cls === 'pump' && parts.pump) { X.pumpOff.set(0, 0, Math.max(pumpT, M.auto > 0 ? 0.085 * sin((Math.PI * (0.45 - M.auto)) / 0.45) : 0, parts.pump.position.z)); parts.pump.position.z = X.pumpOff.z; parts.pump.updateMatrix(); } else X.pumpOff.set(0, 0, 0);
      } else { X.pumpOff.set(0, 0, 0); off.set(0, 0, 0); if (L.hold && L.hold.id === 'rack') off.set(0, 0, M.pull); }
      const h = L.hold;
      if (h && h.id === 'rack' && X.gunShown()) X.putGun(L, 'rack', rackSpot(Z), off);
      else if (h && h.id === 'mag' && M.held) {
        const s = isShell(Z) ? null : Z.m;
        if (M.rail >= 0 && s) X.putGun(L, 'rail', s, off.copy(Z.mdir).multiplyScalar(M.rail));
        else if (M.rail >= 0 && isShell(Z)) X.putGun(L, 'port', Z.p, off.set(0, 0, 0.03 * clamp(M.shellT / (wst(id).shellT || 0.4), 0, 1)));
        else L.pose = isShell(Z) || Z.wheel ? G.glove.POSES.pinch : s ? s.p : G.glove.POSES.cup;
      }
      return;
    }
    /* 손에 쥔 것 */
    const show = M.held && L.hold && L.hold.id === 'mag' && L.shown;
    mag.visible = !!show;
    if (!show) return;
    const sh = isShell(Z), geo = sh ? shellGeo() : Z.wheel ? loaderGeo() : P.att && P.att[id] && P.att[id].mag ? Z.bigGeo : Z.magGeo;
    if (!geo) { mag.visible = false; return; }
    if (mag.geometry !== geo) mag.geometry = geo;
    m1.compose(L.gp, L.gq, ONE);
    if (sh || Z.wheel) { m2.makeTranslation((L.left ? -1 : 1) * 0.004, -0.045, 0.128); mag.matrix.multiplyMatrices(m1, m2); if (sh && M.rail >= 0 && M.shellT > (wst(id).shellT || 0.4) * 0.6) mag.visible = false; }
    else { m2.compose(Z.m.F.p, Z.m.F.q, ONE).invert(); mag.matrix.multiplyMatrices(m1, m2); }
  });
  let SG = null, LG = null;
  const shellGeo = () => SG || (SG = G.assemble([['cyl', 0xb03a2e, 0, 0, -0.006, 0.0094, 0.045, 0.0094, 1.5708], ['cyl', 0xb08d3c, 0, 0, 0.022, 0.0098, 0.013, 0.0098, 1.5708], ['cyl', 0xb03a2e, 0.017, 0.004, 0.002, 0.0094, 0.045, 0.0094, 1.5708, 0, 0.12], ['cyl', 0xb08d3c, 0.017, 0.004, 0.03, 0.0098, 0.013, 0.0098, 1.5708, 0, 0.12]]));
  function loaderGeo() { if (LG) return LG; const o = [['cyl', 0x26282c, 0, 0, 0.022, 0.0165, 0.012, 0.0165, 1.5708], ['cyl', 0x55585c, 0, 0, 0.032, 0.007, 0.012, 0.007, 1.5708]]; for (let i = 0; i < 6; i++) { const a = i * 1.0472; o.push(['cyl', 0xb08d3c, sin(a) * 0.0115, cos(a) * 0.0115, 0, 0.0046, 0.034, 0.0046, 1.5708]); } return (LG = G.assemble(o)); }

  G.on('init', function () {
    const rl = G.reload;
    G.reload = function () {
      if (!byHand()) return rl();
      if (X.inXR && X.I) press(); else auto();
    };
    /* 저격총: 총 모델이 스스로 도는 노리쇠(탄피·소리·진동)는 손으로 다루는 동안 쉰다 */
    let mute = false;
    const ug = G.updateGun, es = G.ejectShell, hp = G.haptic, rp = G.audio.reloadPart;
    G.updateGun = function (dt) { mute = B.on || (X.on && byHand() && Z0() === 'bolt'); ug(dt); mute = false; };
    if (es) G.ejectShell = function (id) { if (!mute) es(id); };
    G.haptic = function (a, b, c) { if (!mute) hp(a, b, c); };
    if (rp) G.audio.reloadPart = function (a, b) { if (!mute) rp(a, b); };
    X.quietOff = (f) => { const m = mute; mute = false; f(); mute = m; };
  });
  const clear = () => { M.need = {}; cancel(); step(''); B.on = false; for (const f of FALL) { f.t = 0; f.m.visible = false; } };
  G.on('match', clear); G.on('title', clear);
  G.on('xr', () => { clear(); told = {}; });
})();
