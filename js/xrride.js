/* 잿빛 고리 · xrride — VR로 타고 날고 헤엄치기: 비행선 갑판(걷기, 난간 넘어 뛰어내리기), 두 팔로 잡는 활강, 두 손으로 돌리는 핸들과 방아쇠 가속, 팔로 젓는 헤엄.
   시야를 저절로 돌리지 않는다: 활강에서 도는 것은 몸의 진행 방향이고, 보는 쪽은 회전 설정(끊어 돌기·부드럽게)에 맞춰 따라온다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, C = G.cfg, H = G.xrHand, F = G.xrFeel, clamp = G.clamp;
  const SIDE = { L: 'left', R: 'right' }, ROLE = ['L', 'R'], tmp = { x: 0, z: 0 };
  const leftHand = () => (G.opt.lefty ? H.R : H.L), rightHand = () => (G.opt.lefty ? H.L : H.R);      // 실제 왼손·오른손

  /* ── 비행선 갑판 ── 갑판이 눈에 보이는 기준이라 시야를 가리지 않는다. 스틱으로 걷고, 방 안에서 실제로 걸어도 된다.
     강하문이 열린 뒤 난간(뱃머리 z 12.9, 옆 x ±7.9)을 몸으로 넘거나, 난간에 붙어 스틱을 0.45초 밀거나, 점프 단추를 누르면 뛰어내린다 */
  /* 프레임마다 바뀌는 수는 한 물체에 모아 둔다: 함수 밖의 let에 소수를 적으면 그때마다 새 수 상자가 만들어진다 */
  const N = { lean: 0, nag: 0, yaw: 0, owe: 0, gaze: 0, sfx: 0, sfz: 0, sly: 0, vx: 0, vz: 0, beat: 0, bail: 0, hub: 0 };
  const hyp = (x, z) => Math.sqrt(x * x + z * z), hyp3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);      // Math.hypot은 부를 때마다 쓰레기를 만든다
  const RZ = 12.75, RX = 7.75;
  G.xrLeap = function () {
    if (!G.jumpShip || !G.jumpShip()) { if (P.ride && G.now - N.nag > 1.2) { N.nag = G.now; G.haptic('right', 0.4, 40); G.vrToast('강하문이 아직 닫혀 있습니다', 'warn'); } return false; }
    P.hopT = 0.6; G.xrBlink(0.26);                            // 난간을 넘는 동작으로 카메라를 끌고 가지 않는다: 눈을 깜빡이는 사이에 난간 밖에 있다
    return true;
  };
  G.xrDeck = function (dt, wx, wz, f, st) {
    const S = G.flight, m = hyp(f, st);
    if (!S) { G.movePlayer(dt, wx, wz, false, null); return; }
    S.toLocal(P.hx + S.x - S.px, P.hz + S.z - S.pz, tmp);      // 배는 이미 이 프레임의 자리로 갔고 몸은 아직이다(초속 45 m라 한 프레임에 0.75 m)
    const out = tmp.z > RZ || Math.abs(tmp.x) > RX;
    if (out && P.hopT <= 0) {
      if (S.gate) { G.xrLeap(); }
      else {                                                  // 문이 닫혀 있다: 난간 안으로 살며시 되돌린다
        const c = Math.cos(S.yaw), s = Math.sin(S.yaw), ex = clamp(tmp.x, -RX, RX) - tmp.x, ez = Math.min(tmp.z, RZ) - tmp.z, k = Math.min(1, (0.9 * dt) / (hyp(ex, ez) || 1));
        const dx = (ex * c + ez * s) * k, dz = (-ex * s + ez * c) * k;
        G.rig.position.x += dx; G.rig.position.z += dz; P.hx = P.x = P.hx + dx; P.hz = P.z = P.hz + dz;
        if (G.now - N.nag > 0.6) { N.nag = G.now; G.haptic('left', 0.35, 30); G.haptic('right', 0.35, 30); }
      }
    }
    /* 난간에 붙어 바깥으로 스틱을 밀고 있기 */
    const c = Math.cos(S.yaw), s = Math.sin(S.yaw), lx = wx * c - wz * s, lz = wx * s + wz * c, edge = (tmp.z > 12.1 && lz > 0.55) || (tmp.x > 4.6 && lx > 0.7) || (tmp.x < -4.2 && lx < -0.7);
    if (edge && m > 0.6 && P.hopT <= 0) {
      if ((N.lean += dt) > 0.45) { N.lean = 0; G.xrLeap(); }
      else if (G.xrFrames % 5 === 0) { const k = 0.15 + N.lean * 1.2; G.haptic('left', k, 30); G.haptic('right', k, 30); }
    } else N.lean = 0;
    G.movePlayer(dt, wx, wz, false, null);
  };

  /* ── 활강과 추진 ──
     진행 방향(N.yaw)은 따로 기억한다. 두 팔을 벌리면: 기울이면 낮은 손 쪽으로 돌고, 두 손을 내리면 급강하, 머리 위로 들면 제동.
     팔을 쓰지 않을 때는 스틱(옆으로 돌기, 앞으로 급강하, 뒤로 제동)과, 14도 넘게 0.5초 이상 바라보는 쪽을 천천히 따라가는 것으로 난다: 잠깐 둘러보는 것은 길을 바꾸지 않는다 */
  let on = false, held = false;
  F.bank = F.fallF = F.fallS = 0;
  const span = () => (H.L.on && H.R.on ? H.L.lp.distanceTo(H.R.lp) : 0), size = () => clamp(G.vrStand / 1.62, 0.8, 1.15);
  G.xrAir = function (dt, f, st, hang) {
    const wide = span() > (on && P.glide ? 0.85 : 1.05) * size();
    P.glide = P.air && !hang && (P.deploy || wide);
    P.fDive = P.glide ? f : 0;
    held = false; F.bank = 0; F.fallF = F.fallS = 0;
    if (P.fall && span() > 0.62 * size()) {                   // 첫 자유 낙하: 팔을 기울인 쪽으로 미끄러지고, 두 손을 내리면 앞으로, 들면 뒤로(활짝 벌리면 날개가 펴진다)
      const l = leftHand().lp, r = rightHand().lp, b = Math.atan2(l.y - r.y, hyp(r.x - l.x, r.z - l.z) || 1), a = Math.abs(b), hh = (l.y + r.y) / 2 - G.camera.position.y;
      if (a > 0.12) F.bank = F.fallS = Math.sign(b) * Math.min(1, (a - 0.12) / 0.5);
      F.fallF = clamp((-0.52 - hh) / 0.28, 0, 1) - clamp((hh + 0.06) / 0.24, 0, 1);
    }
    if (!P.glide || P.fall || P.ride || P.vehicle) { if (on) { on = false; if (N.owe) { N.owe = 0; } } return; }
    const head = Math.atan2(P.fx, P.fz);
    if (!on) { on = true; N.owe = 0; N.yaw = hyp(P.vx, P.vz) > 4 ? Math.atan2(P.vx, P.vz) : head; }
    let turn = 0, ctl = f;
    if (span() > 0.8 * size()) {
      const l = leftHand().lp, r = rightHand().lp, b = Math.atan2(l.y - r.y, hyp(r.x - l.x, r.z - l.z) || 1), a = Math.abs(b);
      if (a > 0.1) { turn = Math.sign(b) * Math.min(1, (a - 0.1) / 0.55); }        // 오른손이 낮으면 오른쪽으로
      F.bank = turn;
      const hh = (l.y + r.y) / 2 - G.camera.position.y;       // 눈에 견준 두 손의 높이. 벌린 팔은 보통 눈보다 25~40 cm 낮다
      ctl += clamp((-0.52 - hh) / 0.28, 0, 1) - clamp((hh + 0.06) / 0.24, 0, 1);
    }
    if (Math.abs(st) > 0.2) turn = clamp(turn + st, -1, 1);
    const rateT = turn * 1.35, step = -rateT * dt;           // 오른쪽으로 돌면 yaw가 줄어든다
    N.yaw += step; N.owe += step;
    const T = G.opt.turn;
    if (T === 0) { if (N.owe) G.xrTurn(N.owe); F.turnV = rateT; N.owe = 0; }                      // 부드럽게: 시야도 함께 돈다
    else { const a = (Math.min(T, 45) * Math.PI) / 180; if (Math.abs(N.owe) >= a) { const s = Math.sign(N.owe) * a; G.xrTurn(s); N.owe -= s; G.haptic('right', 0.1, 10); } }      // 끊어 돌기: 진행 방향은 부드럽게 휘고, 시야는 한 칸씩 따라온다
    /* 오래 바라보는 쪽으로 천천히 */
    G.syncPlayer();
    const h2 = Math.atan2(P.fx, P.fz) + N.owe, d = G.angDiff(N.yaw, h2), ad = Math.abs(d);
    N.gaze = ad > 0.25 && Math.abs(turn) < 0.05 ? N.gaze + dt : 0;
    if (N.gaze > 0.5) N.yaw += Math.sign(d) * Math.min(ad - 0.25, 1) * 1.7 * clamp((N.gaze - 0.5) / 0.4, 0, 1) * dt;
    /* 이동 코드는 P.fx·P.fz·G.lookY를 진행 방향으로 읽는다: 이 프레임의 이동에만 바꿔 넣고 xrAirDone이 되돌린다 */
    N.sfx = P.fx; N.sfz = P.fz; N.sly = G.lookY; held = true;
    P.fx = Math.sin(N.yaw); P.fz = Math.cos(N.yaw);
    G.lookY = N.sly * Math.max(0, Math.cos(d)) * (P.thrust || P.fuel < 100 ? 1 : 0.85);      // 뒤나 옆 땅을 내려다본다고 급강하하지 않는다
    P.fDive = clamp(ctl, -1, 1);
  };
  G.xrAirDone = function () { if (held) { held = false; P.fx = N.sfx; P.fz = N.sfz; G.lookY = N.sly; } };

  /* ── 헤엄 ── 물속에 잠긴 손을 뒤로 저으면 그 반대쪽으로 나아간다. 앞으로 내미는 손은 거의 밀지 않는다(손날로 가르는 셈). 스틱으로도 천천히 간다 */
  const wet = { L: false, R: false };
  G.xrSwim = function (dt, w) {
    const sp0 = C.WALK * 0.45;                                // 물에서 이동 코드가 쓰는 최고 속력
    let push = 0;
    for (let i = 0; i < 2; i++) {
      const k = ROLE[i], h = H[k], in1 = h.on && h.pos.y < 0.04;
      if (in1 && !wet[k] && h.vel.y < -0.6) { if (G.splash) G.splash(h.pos.x, h.pos.z); G.haptic(SIDE[k], 0.3, 25); }
      wet[k] = in1;
      if (!in1) continue;
      const v = h.vel, s = hyp(v.x, v.z);
      if (s < 0.35) continue;
      const back = -(v.x * P.fx + v.z * P.fz) / s, e = (0.15 + 0.85 * clamp(back * 0.5 + 0.5, 0, 1)) * (back > -0.3 ? 1 : 0.1) * 1.15 * dt;
      N.vx -= v.x * e; N.vz -= v.z * e; push += s * e;
      if (G.xrFrames % 6 === 0) G.haptic(SIDE[k], clamp(s * 0.09, 0.05, 0.3), 45);
    }
    N.beat -= dt;
    if (push > 0.012 && N.beat <= 0) { N.beat = 0.7; if (G.audio.swim) G.audio.swim(); }
    const k = Math.exp(-0.95 * dt), l = hyp(N.vx, N.vz), top = 2.5;
    N.vx *= k; N.vz *= k; if (l > top) { N.vx *= top / l; N.vz *= top / l; }
    w.x += N.vx / sp0; w.z += N.vz / sp0;
  };

  /* ── 탈것 ── */
  const M = new THREE.Matrix4(), IM = new THREE.Matrix4(), hv = new THREE.Vector3(), AX = [[0.38, 1.13, 0.36], [0, 0.42, -0.907]];
  const W = (G.xrWheel = { L: false, R: false, aL: 0, aR: 0, ang: 0, max: 1.8, near: false, rL: 0, rR: 0, at: { L: new THREE.Vector3(), R: new THREE.Vector3() } });
  /* ang: 핸들을 돌린 각(+가 왼쪽), L·R: 그 손이 핸들을 쥐고 있는가, at: 쥔 손이 닿아 있는 테 위의 점(월드). 손을 그리는 쪽(xrhands.js)이 장갑을 거기에 붙인다 */
  const seatsOf = (v) => (v.K ? v.K.seats : null);
  function matrix(v) { if (G.vehMatrix) G.vehMatrix(v, M, false); else { v.g.updateWorldMatrix(true, false); M.copy(v.g.matrixWorld); } IM.copy(M).invert(); }
  /* 손의 자리를 핸들 면으로 옮긴다: hv.x·hv.y 면 위의 자리, hv.z 면에서 뜬 거리(운전하는 사람 쪽이 +) */
  function onWheel(v, h) {
    const A = v.K && v.K.axis ? v.K.axis : AX, a = A[0], n = A[1];
    hv.copy(h.pos).applyMatrix4(IM);
    const x = hv.x - a[0], y = hv.y - a[1], z = hv.z - a[2], l = hyp3(n[0], n[1], n[2]) || 1, nx = n[0] / l, ny = n[1] / l, nz = n[2] / l;
    /* 면의 두 축: e1은 차의 왼쪽(+x)을 면에 눕힌 것, e2 = n × e1 */
    const u = 1 - nx * nx, ul = Math.sqrt(u) || 1, ex = u / ul, ey = (-nx * ny) / ul, ez = (-nx * nz) / ul;
    const fx = ny * ez - nz * ey, fy = nz * ex - nx * ez, fz = nx * ey - ny * ex;
    const S = plane; S.x = a[0]; S.y = a[1]; S.z = a[2]; S.ex = ex; S.ey = ey; S.ez = ez; S.fx = fx; S.fy = fy; S.fz = fz;
    return hv.set(x * ex + y * ey + z * ez, x * fx + y * fy + z * fz, x * nx + y * ny + z * nz);
  }
  const plane = { x: 0, y: 0, z: 0, ex: 1, ey: 0, ez: 0, fx: 0, fy: 1, fz: 0 };
  /* 쥔 손이 테의 어디에 닿아 있는가: 손이 살짝 떠도 장갑은 테를 놓지 않는다 */
  function rimAt(k) {
    const S = plane, c = Math.cos(W['a' + k]) * W['r' + k], s = Math.sin(W['a' + k]) * W['r' + k];
    W.at[k].set(S.x + S.ex * c + S.fx * s, S.y + S.ey * c + S.fy * s, S.z + S.ez * c + S.fz * s).applyMatrix4(M);
  }
  G.xrSteering = () => W.L || W.R;
  function release(k) { if (!W[k]) return; W[k] = false; if (H[k].busy === 'steer') H[k].busy = ''; G.haptic(SIDE[k], 0.2, 18); }
  function leaveAll() { release('L'); release('R'); W.ang = 0; W.near = false; G.handbrake = false; N.bail = 0; }
  let face = null;

  /* 차 가까이에서 그 차를 보고 있는가(점프 단추로 탈 때). 등지고 뛰다가 엉뚱하게 타지 않게 한다 */
  G.xrCarNear = function () {
    const v = G.nearVehicle && G.state === 'play' ? G.nearVehicle() : null;
    if (!v) return null;
    const dx = v.x - P.hx, dz = v.z - P.hz, l = hyp(dx, dz) || 1;
    return (dx * P.fx + dz * P.fz) / l > 0.45 || l < 1.4 ? v : null;
  };
  /* 문이나 자리를 그립으로 붙잡으면 탄다. 자리를 직접 붙잡으면 그 자리에 앉는다 */
  G.xrDoor = function (k) {
    if (G.state !== 'play' || P.vehicle || P.air || P.down || P.ride || P.swim || !G.nearVehicle) return false;
    const v = G.nearVehicle(), h = H[k];
    if (!v) return false;
    matrix(v); hv.copy(h.pos).applyMatrix4(IM);
    const w = (v.K ? v.K.wide : 0.9) + 0.2, l = v.K ? v.K.half : 1.8;
    if (Math.abs(hv.x) > w || Math.abs(hv.z) > l || hv.y < 0.25 || hv.y > 1.75) return false;
    let want = 0;
    const S = seatsOf(v);
    if (S) for (let i = 1; i < S.length; i++) if (hyp(hv.x - S[i][0], hv.z - S[i][2]) < 0.36 && hv.y < S[i][1]) want = i;
    if (!G.tryVehicle()) return false;
    G.haptic(SIDE[k], 0.7, 60);
    for (let n = 0; want && n < S.length && P.vehicle && (P.vehSeat || 0) !== want; n++) if (!G.vehSeatNext || !G.vehSeatNext()) break;
    return true;
  };
  /* 비탈: 시야는 기울이지 않되(멀미) 눈의 자리는 기운 차체의 제 좌석을 따라간다. 안 그러면 가파른 둑에서 차체만 돌아 바퀴 덮개와 문짝이 눈앞을 가렸다 */
  const LS = { v: null, p: 0, r: 0 }, lv0 = new THREE.Vector3(), lv1 = new THREE.Vector3(), le = new THREE.Euler(0, 0, 0, 'YXZ'), UP = new THREE.Vector3(0, 1, 0);
  function lean(v, dt) {
    const S = v.K && v.K.seats, q = S && S[P.vehSeat || 0]; if (!q) return;
    const k = LS.v === v ? 1 - Math.exp(-9 * dt) : 1, r = v.roll + (v.K.wx ? v.br || 0 : 0); LS.v = v;
    LS.p += (v.pitch - LS.p) * k; LS.r += (r - LS.r) * k;
    lv0.set(q[0], q[1], q[2]); lv1.copy(lv0).applyAxisAngle(UP, v.yaw); lv0.applyEuler(le.set(-LS.p, v.yaw, LS.r)).sub(lv1);
    G.rig.position.add(lv0); G.rig.updateMatrixWorld(true); G.syncPlayer();
  }
  /* 막 탔을 때: 앞을 보고 앉게 몸을 돌린다(눈 깜빡임으로 덮는다) */
  function sit(v) {
    face = v; W.ang = 0; N.bail = 0;
    const d = G.angDiff(Math.atan2(P.fx, P.fz), v.yaw);
    G.xrBlink(0.3);
    if (Math.abs(d) > 0.05) G.xrTurn(d);
    const cam = G.camera;
    if (P.seatOff) { P.seatOff.x = cam.position.x; P.seatOff.y = cam.position.y; P.seatOff.z = cam.position.z; }      // 층(G.vrLift)이 0이 된 뒤의 머리를 자리에 맞춘다
  }

  /* 운전하거나 얻어 타고 가는 한 프레임. gL·gR 그립, E 배치표의 동작, f·st 스틱 */
  G.xrDrive = function (dt, gL, gR, E, f, st, I) {
    const v = P.vehicle, mine = v.driver === P;
    P.thrust = false; P.steady = P.steady && !mine;
    if (face !== v) sit(v);
    if (E.leave) { if (Math.abs(v.speed) < 7) { quit(); return; } N.bail = 0.001; G.vrToast('달리는 중 · 계속 누르면 뛰어내립니다', 'warn'); }
    if (N.bail > 0) {
      if (!G.xrIn.now.rs) N.bail = 0;
      else { N.bail += dt; if (G.xrFrames % 6 === 0) G.haptic('right', 0.3 + N.bail, 40); if (N.bail > 0.7) { quit(); return; } }
    }
    if (E.seat && G.vehSeatNext) { leaveAll(); if (G.vehSeatNext()) G.xrBlink(0.24); if (!P.vehicle) return; }
    if (E.horn && G.vehHorn && P.vehicle.driver === P) G.vehHorn(v);
    if (!mine) { G.driveUpdate(dt, 0, 0); return; }

    /* 핸들: 테 가까이에서 그립을 쥐면 붙잡힌다. 두 손이면 두 손이 돈 각의 평균만큼 돈다 */
    const K = v.K, bike = K && !K.wx;
    W.max = K ? clamp(K.steer * K.ratio, 0.5, 2.2) : 1.8;
    matrix(v);
    let turned = 0, n = 0, near = false;
    for (let i = 0; i < 2; i++) {
      const k = ROLE[i], h = H[k], g = k === 'L' ? gL : gR;
      if (!h.on) { release(k); continue; }
      const p = onWheel(v, h), r = hyp(p.x, p.y), a = Math.atan2(p.y, p.x), touch = Math.abs(p.z) < 0.17 && r > 0.07 && r < (bike ? 0.55 : 0.36);
      if (touch && !W[k]) near = true;
      if (!W[k]) {
        if (!g || !touch || !G.xrFree(k)) {
          /* 핸들 가운데를 손바닥으로 누르면 경적 */
          if (!g && r < 0.09 && Math.abs(p.z) < 0.07 && G.vehHorn && G.now - N.hub > 0.5 && h.vel.y < -0.15) { N.hub = G.now; G.vehHorn(v); G.haptic(SIDE[k], 0.5, 60); }
          continue;
        }
        W[k] = true; W['a' + k] = a; W['r' + k] = K && K.rim ? K.rim : r; h.busy = 'steer'; G.haptic(SIDE[k], 0.6, 40);
        continue;
      }
      if (!g) { release(k); continue; }
      if (r > 0.75 || Math.abs(p.z) > 0.5) { release(k); G.haptic(SIDE[k], 0.8, 50); continue; }      // 손이 핸들에서 너무 멀어졌다
      let d = a - W['a' + k]; if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
      if (r > 0.05) { turned += d; n++; }
      h.busy = 'steer';
      W['a' + k] = a;
    }
    if (near && !W.near && G.vrTip) G.vrTip('wheel', '그립: 핸들 잡기', 'left', 3);
    if (near !== W.near) { W.near = near; if (near) G.haptic('left', 0.12, 12); }
    const hands = W.L || W.R;
    if (n) {
      const was = W.ang;
      W.ang = clamp(W.ang + turned / n, -W.max, W.max);
      if (Math.abs(W.ang) >= W.max && Math.abs(was) < W.max) { if (W.L) G.haptic('left', 0.5, 30); if (W.R) G.haptic('right', 0.5, 30); }      // 끝까지 꺾였다
    } else if (!hands) W.ang += clamp(-W.ang, -4 * dt, 4 * dt);                             // 놓으면 제자리로 돌아온다
    let steer = W.ang / W.max;
    if (!hands || Math.abs(st) > 0.25) steer = clamp((hands ? steer : 0) - st, -1, 1);
    if (!hands && Math.abs(st) > 0.05) W.ang = steer * W.max;                                // 스틱으로 몰아도 핸들은 같이 돈다

    /* 가속과 제동: 총 든 손 방아쇠와 지도 든 손 방아쇠(당긴 만큼). 총 든 손 그립을 핸들 밖에서 쥐고 있으면 그 방아쇠는 총이다 */
    const gun = gR && !W.R, gas = E.gas && !gun ? Math.max(0.15, I.rv) : 0, br = E.brake ? Math.max(0.15, I.lv) : 0, thr = clamp((Math.abs(f) > 0.25 ? f : 0) + gas - br, -1, 1);
    G.handbrake = !!E.handbrake;
    const k = G.VEHICLES ? 0.70711 : 1;                       // 탈것 꾸러미는 들어온 값에 1.414를 곱한다(PC의 대각선 입력용)
    G.driveUpdate(dt, thr * k, steer * k);
    if (!P.vehicle) { leaveAll(); face = null; return; }
    lean(v, dt);
    if (W.L || W.R) { matrix(v); if (W.L) rimAt('L'); if (W.R) rimAt('R'); }      // 차가 이 프레임에 옮겨 간 자리로
    /* 길의 결: 빠르기와 미끄러짐이 손에 온다 */
    const sp = Math.abs(v.speed);
    if (sp > 1.5 && G.xrFrames % 8 === 0) {
      const q = clamp(0.03 + sp * 0.006 + (v.slip || 0) * 0.05, 0, 0.35);
      if (W.L || !hands) G.haptic('left', q, 60);
      if (W.R) G.haptic('right', q, 60);
    }
  };
  /* 내린 뒤에도 보던 쪽을 그대로 본다(탈것 코드는 차가 보던 쪽으로 돌려 세운다): 적을 보며 내렸는데 등을 돌리고 서 있지 않게 */
  function quit() {
    const a = Math.atan2(P.fx, P.fz);
    leaveAll(); face = null; G.xrBlink(0.3); G.tryVehicle();
    if (P.vehicle) return;
    const d = G.angDiff(Math.atan2(P.fx, P.fz), a);
    if (Math.abs(d) > 0.05) { G.xrTurn(d); G.syncPlayer(); }
  }

  G.on('init', () => {
    /* 손으로 돌린 각을 그대로 보이게: 핸들은 바퀴의 실제 각에 배율을 곱해 그리므로(vehicle.js), 그리는 동안만 내 손의 각으로 바꿔 둔다 */
    const u0 = G.updateVehicles;                               // 얻어 타고 갈 때는 차가 움직인 다음에 자리가 정해진다
    if (u0) G.updateVehicles = function (dt) { u0(dt); const v = P.vehicle; if (!v) LS.v = null; else if (G.inVR && v.driver !== P && P.alive) lean(v, dt); };
    const d0 = G.drawVehicles;
    if (d0) G.drawVehicles = function () {
      const v = P.vehicle;
      if (!G.inVR || !v || v.driver !== P || !v.K || !v.K.ratio || !(W.L || W.R)) { d0(); return; }
      const s = v.steer; v.steer = W.ang / v.K.ratio; d0(); v.steer = s;
    };
  });
  /* 다른 꾸러미가 임시로 달아 둔 VR 단추를 뗀다: 탈것(vehicle3.js: 그립 = 자리, 방아쇠 = 손브레이크)과 무기(arsenal.js: A 재장전·맞바꾸기, B 다음 무기·발사 방식).
     같은 단추가 핸들·제동·손브레이크·점프이기도 해서, 배치는 xrbind.js의 표 한 곳에서만 정한다 */
  function untake() { const T = G.xrTake; for (let i = T.length - 1; i >= 0; i--) if (/vehSeatNext|G\.xrArms\(/.test(String(T[i]))) T.splice(i, 1); }
  /* 발밑에 맞바꿀 총이 있으면 단추를 알려 준다 */
  let offer = null;
  G.on('tick', () => {
    const S = G.inVR && G.state === 'play' && !P.vehicle ? G.swapOffer : null;
    if (!S) { offer = null; return; }
    if (S.kind === offer) return;
    offer = S.kind;
    G.feed(G.xrBind('take') + ' · ' + S.outName + ' → ' + S.name, 'pick'); G.haptic('right', 0.15, 20);
  });
  G.on('init', () => {
    const h0 = G.vehHint;
    if (h0) G.vehHint = function () {                         // 차에 탄 동안의 안내 한 줄: 단추 이름은 지금 배치에서
      const s = h0();
      if (!G.inVR || !s) return s;
      const i = s.indexOf(' · 왼손'), mine = P.vehicle && P.vehicle.driver === P;
      return (i > 0 ? s.slice(0, i) : s) + (mine ? ' · 핸들을 쥐고 돌리기 · ' + G.xrBind('gas') + ' 가속 · ' + G.xrBind('brake') + ' 제동' : ' · ' + G.xrBind('seat') + ' 자리') + ' · ' + G.xrBind('leave') + ' 내리기';
    };
  });
  G.on('tick', () => { if (face && !P.vehicle) { leaveAll(); face = null; } });
  G.on('xr', (o) => { if (o) untake(); if (!o) { leaveAll(); face = null; } on = false; N.vx = N.vz = 0; });
})();
