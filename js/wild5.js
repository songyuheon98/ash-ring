/* 잿빛 고리 · wild5 — 줄타기 여섯: 오름과 산마루에서 골짜기로 내려가는 쇠줄. 대 앞에서 E(헤드셋은 손잡이에 손을 뻗어 그립)를 누르면 두 손으로 손잡이를 잡고 내려간다.
   떨어질 걱정은 없다: 손을 놓쳐도 매달려 있고(헤드셋에서는 천천히 간다), 점프를 누를 때만 놓는다. 끝에서는 저절로 느려져 살짝 내려선다. 봇도 먼 길을 갈 때 탄다.
   몸을 옮기는 동안은 담 넘기(G.mantle)와 같은 상태라서, 그 상태를 아는 다른 파일(총·치료·화면·헤드셋 벽 타기)이 알아서 쉰다 */
(function () {
  'use strict';
  const G = window.G, W = G.wilds, C = W.C, T = G.TEX, P = G.player, UP = 3.7, DOWN = 3.3;
  /* 줄에서 발바닥까지, 그리고 손잡이보다 몸이 뒤로 처지는 거리. 화면으로 볼 때는 손잡이가 눈앞 위쪽에 보이게 조금 당겨 쥔다 */
  const hang = () => (G.inVR ? 2.3 : 2.02), back = () => (G.inVR ? 0 : 0.46);
  const Z = (G.slides = { list: [], on: null, t: 0, v: 0, t0: 0, x0: 0, y0: 0, z0: 0, tick: 0, used: 0, bots: 0, turn: 0 });
  /* [이름, 위 x, z, 아래 x, z] */
  const D = [['재오름 북쪽 줄', -170, -565, -150, -794], ['바람 언덕 줄', -395, 335, -242, 163], ['송신탑 줄', 262, -545, 440, -690], ['천문대 줄', 663, -305, 847, -168], ['서오름 줄', -600, 120, -755, 262], ['남오름 줄', -250, 625, -220, 853]];
  for (const d of D) {
    const ax = d[1], az = d[2], bx = d[3], bz = d[4], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
    const s = { name: d[0], ax: ax, az: az, bx: bx, bz: bz, ay: W.gy(ax, az) + UP, by: W.gy(bx, bz) + DOWN, l: l, ux: ux, uz: uz, sag: l * 0.018 }; Z.list.push(s);
    W.clear(ax - 7, ax + 7, az - 7, az + 7); W.clear(bx - 7, bx + 7, bz - 7, bz + 7); for (let t = 6; t < l; t += 5) W.clear(ax + ux * t - 3.6, ax + ux * t + 3.6, az + uz * t - 3.6, az + uz * t + 3.6);
    if (G.wildland) G.wildland.bare.push([ax, az, 4.5, 130], [bx - ux * 3, bz - uz * 3, 5, 130]);
  }
  Z.at = (s, t, o) => { o.x = s.ax + (s.bx - s.ax) * t; o.z = s.az + (s.bz - s.az) * t; o.y = s.ay + (s.by - s.ay) * t - 4 * s.sag * t * (1 - t); return o; };

  /* 헤드셋의 손이 손잡이 가까이(0.5 m 안)에 있으면 그 쪽 쥘 자리를 o(세계 좌표)에 적는다 */
  Z.bar = function (w, o) { const s = Z.on; if (!s) return null; Z.at(s, Z.t, tmp2); const nx = -s.uz, nz = s.ux, d = ((w.x - tmp2.x) * nx + (w.z - tmp2.z) * nz) < 0 ? -0.23 : 0.23; o.set(tmp2.x + nx * d, tmp2.y - 0.2, tmp2.z + nz * d); return o.distanceToSquared(w) < 0.25 ? o : null; };

  const REACH = 0.3, DROP = 2.1;                               // 남이 본 모습: 두 손은 몸 앞 0.3 m, 발에서 1.9 m쯤 위의 손잡이를 쥐고 매달린다(pmlay.js의 hang)

  /* ── 짓기 ── 위: 두 다리로 버틴 대와 널마루, 기다리는 손잡이. 아래: 짚을 덧댄 막이 대 */
  function frame(S, x, z, s, h, end) {
    const M = S.M, y = W.gy(x, z), nx = -s.uz, nz = s.ux, k = end ? 1 : -1, X = x + s.ux * k * 1.6, ZZ = z + s.uz * k * 1.6, top = [X, y + h + 0.05, ZZ]; M.use(T.wood, 0, 0);
    for (const e of [-1, 1]) { const f = [X + nx * e * 1.35, W.gy(X + nx * e * 1.35, ZZ + nz * e * 1.35) - 0.4, ZZ + nz * e * 1.35], g = [X + nx * e * 0.3, y + h + 0.25, ZZ + nz * e * 0.3]; W.rod(M, f, g, 0.14, 0.11, 6, C.dark, 1, true); W.solid(f[0] - 0.15, f[0] + 0.15, f[1], f[1] + 2.6, f[2] - 0.15, f[2] + 0.15, 'wood'); }
    W.rod(M, [X + nx * 0.75, y + h, ZZ + nz * 0.75], [X - nx * 0.75, y + h, ZZ - nz * 0.75], 0.1, 0.1, 6, C.wood, 1, true); W.rod(M, [X + nx * 1.08, y + 1.15, ZZ + nz * 1.08], [X - nx * 1.08, y + 1.15, ZZ - nz * 1.08], 0.07, 0.07, 5, C.wood);
    const st = [X + s.ux * k * 4.4, W.gy(X + s.ux * k * 4.4, ZZ + s.uz * k * 4.4), ZZ + s.uz * k * 4.4]; M.use(T.steel, 0, 0); W.rod(M, top, st, 0.03, 0.03, 4, C.iron); M.use(T.stone, 0, 0); M.box(st[0], st[1] + 0.2, st[2], 0.9, 0.9, 0.9, C.bas2, 'tnswe', 0.7, 1); W.solid(st[0] - 0.45, st[0] + 0.45, st[1] - 0.2, st[1] + 0.65, st[2] - 0.45, st[2] + 0.45);
    /* 노란 띠 두른 깃대: 멀리서 어디가 타는 곳인지 보인다 */
    const q = [X + nx * 1.9, W.gy(X + nx * 1.9, ZZ + nz * 1.9), ZZ + nz * 1.9]; M.use(T.wood, 0, 0); for (let i = 0; i < 4; i++) W.rod(M, [q[0], q[1] - (i ? 0 : 0.3) + i * 1.25, q[2]], [q[0], q[1] + (i + 1) * 1.25, q[2]], 0.07, 0.07, 5, i % 2 ? 0x24282a : 0xe0b23a); M.use(T.cloth, 0, 0); M.face([q[0], q[1] + 4.95, q[2]], [q[0] + 1.3, q[1] + 4.6, q[2] + 0.1], [q[0], q[1] + 4.1, q[2]], [q[0], q[1] + 4.1, q[2]], G.kit.rgb(end ? 0xd9d2c0 : 0xe0b23a), 1, [0, 0, 1], true);
    if (end) { M.use(T.roof, 0, 0); for (const e of [-0.5, 0.5]) W.bale(M, X + nx * e * 1.3 + s.ux * 0.9, ZZ + nz * e * 1.3 + s.uz * 0.9, Math.abs(s.ux) < Math.abs(s.uz), 0.6, 1.2); }
    else { M.use(T.wood, 0, 0); const p = G.kit.pose(M, x, y, z, Math.atan2(s.ux, s.uz)); for (let i = 0; i < 4; i++) p.box(0, -0.75 + i * 0.5, -0.25, 1.9, 0.46, 0.31, i % 2 ? C.old : C.wood, 'tfkrl', 0.7, 1); }
  }
  W.extra.push(() => {
    Z.list.forEach((s, i) => {
      s.ay = W.gy(s.ax, s.az) + UP; s.by = W.gy(s.bx, s.bz) + DOWN; const o = {};
      W.job(s.ax, s.az, 0, 400 + i, (S) => { frame(S, s.ax, s.az, s, UP, false); handle(S.M, s, 0.006); });
      W.job(s.bx, s.bz, 0, 420 + i, (S) => frame(S, s.bx, s.bz, s, DOWN, true));
      /* 줄: 40 m씩 나눠 제 칸에 담는다 */
      const n = Math.ceil(s.l / 40); for (let k = 0; k < n; k++) { const m = Z.at(s, (k + 0.5) / n, o), mx = m.x, mz = m.z; W.job(mx, mz, 0, 440, (S) => { S.M.use(T.steel, 0, 0); let a = null; for (let j = 0; j <= 4; j++) { let t = (k + j / 4) / n; const q = Z.at(s, t, {}), b = [q.x, q.y, q.z]; if (k === 0 && j === 0) { b[0] -= s.ux * 1.6; b[2] -= s.uz * 1.6; } if (k === n - 1 && j === 4) { b[0] += s.ux * 1.6; b[2] += s.uz * 1.6; } if (a) W.rod(S.M, a, b, 0.032, 0.032, 3, 0x3a3f41); a = b; } }); }
    });
  });
  function handle(M, s, t) { const q = Z.at(s, t, {}), nx = -s.uz, nz = s.ux; M.use(T.steel, 0, 0); W.rod(M, [q.x - s.ux * 0.18, q.y + 0.05, q.z - s.uz * 0.18], [q.x + s.ux * 0.18, q.y + 0.05, q.z + s.uz * 0.18], 0.08, 0.08, 6, C.rust, 1, true); W.rod(M, [q.x, q.y, q.z], [q.x, q.y - 0.2, q.z], 0.025, 0.025, 4, C.iron); M.use(T.wood, 0, 0); W.rod(M, [q.x + nx * 0.36, q.y - 0.2, q.z + nz * 0.36], [q.x - nx * 0.36, q.y - 0.2, q.z - nz * 0.36], 0.03, 0.03, 6, 0xe0b23a, 1, true); }

  /* ── 움직이는 손잡이 ── 타는 사람 수만큼(여덟까지) 한 번에 그린다. 아무도 안 타면 그리지 않는다 */
  let cars = null, line = null, nCar = 0; const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), UPV = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3(), tmp = { x: 0, y: 0, z: 0 }, tmp2 = { x: 0, y: 0, z: 0 };
  G.on('init', () => {
    const geo = G.assemble ? G.assemble([['bone', 0x6b4632, 0, 0.05, -0.18, 0, 0.05, 0.18, 0.08], ['bone', 0x4b4f50, 0, 0, 0, 0, -0.2, 0, 0.028], ['bone', 0xe0b23a, -0.36, -0.2, 0, 0.36, -0.2, 0, 0.032]]) : new THREE.BoxGeometry(0.7, 0.06, 0.06);
    cars = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: !!geo.attributes.color }), 8); cars.frustumCulled = false; cars.visible = false; cars.count = 0; G.scene.add(cars);
    /* 멀리서도 줄이 보이게: 한 점 굵기의 선 여섯 가닥을 한 번에 그린다 */
    const L = [], a = {}, b = {}; for (const s of Z.list) for (let i = 0; i < 14; i++) { Z.at(s, i / 14, a); Z.at(s, (i + 1) / 14, b); L.push(a.x, a.y, a.z, b.x, b.y, b.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); line = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x23282a, transparent: true, opacity: 0.75 })); line.matrixAutoUpdate = false; G.scene.add(line);
  });
  const put = (s, t) => { if (!cars || nCar > 7) return; Z.at(s, t, tmp); q0.setFromAxisAngle(UPV, Math.atan2(s.ux, s.uz)); cars.setMatrixAt(nCar++, m4.compose(pv.set(tmp.x, tmp.y, tmp.z), q0, one)); };

  /* ── 사람 ── */
  Z.near = function () { if (!P.alive || P.down || P.vehicle || P.ride || P.glide || P.swim || G.state !== 'play' || G.mantle.on) return null; for (const s of Z.list) { const dx = P.hx - s.ax, dz = P.hz - s.az; if (dx * dx + dz * dz < 6.2 && Math.abs(P.y - s.ay + UP) < 1.6) return s; } return null; };
  Z.start = function (s) {
    if (!s) return false;
    Object.assign(Z, { on: s, t: 0.006, v: 1.5, t0: 0, x0: P.bx, y0: P.y, z0: P.bz, tick: 0 }); Z.used++;
    if (P.healT > 0 && G.healStop) G.healStop(); P.trig = false; P.low = ''; P.slideT = 0; P.vx = P.vy = P.vz = 0; P.thrust = false; P.deploy = P.glide = false; P.air = true;
    Object.assign(G.mantle, { on: true, t: 0, T: 1e9 });
    { const d = G.angDiff(G.rig.rotation.y, Math.atan2(-s.ux, -s.uz)); Z.turn = G.inVR || Math.abs(d) < 1.05 ? 0 : d; }
    if (G.audio.mantle) G.audio.mantle(); if (G.haptic) { G.haptic('left', 0.7, 80); G.haptic('right', 0.7, 80); } if (G.inVR && G.vrTip) G.vrTip('slide', '두 손으로 쥐면 빨라집니다 · A 놓기', 'left', 4);
    return true;
  };
  Z.drop = function (soft) { const s = Z.on; if (!s) return false; Z.on = null; G.mantle.on = false; P.air = true; const k = soft ? 2.6 : Math.min(7, Z.v * 0.6); P.vx = s.ux * k; P.vz = s.uz * k; P.vy = -0.6; if (!G.inVR) G.camera.rotation.z = 0; if (G.haptic) G.haptic('right', 0.4, 50); return true; };
  const speedOf = (s, t) => { const left = (1 - t) * s.l; return left < 16 ? 2.4 + (left / 16) * 10 : 14; };
  const step0 = G.stepMantle;
  G.stepMantle = function (dt) {
    const s = Z.on; if (!s) return step0.apply(this, arguments);
    if (!P.alive || P.down) { Z.drop(true); return; }
    const o = G.opt.vrSlide === undefined ? 0 : G.opt.vrSlide, grip = G.xrIn && (G.xrIn.now.lg || G.xrIn.now.rg), top = speedOf(s, Z.t) * (G.inVR ? (o === 1 ? 0.45 : o === 2 ? 1.6 : grip ? 0.85 : 0.5) : 1);
    Z.v += G.clamp(top - Z.v, -12 * dt, 5.2 * dt); Z.t = Math.min(1, Z.t + (Z.v * dt) / s.l); Z.t0 += dt; Z.at(s, Z.t, tmp); tmp.x -= s.ux * back(); tmp.z -= s.uz * back();
    const k = G.smooth(Math.min(1, Z.t0 / 0.45)), rig = G.rig, nx = Z.x0 + (tmp.x - Z.x0) * k, nz = Z.z0 + (tmp.z - Z.z0) * k, ny = Z.y0 + (tmp.y - hang() - Z.y0) * k, mx = nx - P.bx, mz = nz - P.bz;
    rig.position.x += mx; rig.position.z += mz; P.hy += ny - rig.position.y; rig.position.y = ny; P.hx = P.x = P.hx + mx; P.hz = P.z = P.hz + mz; P.bx = nx; P.bz = nz; P.y = ny; P.speed = Z.v; P.air = true; P.trig = false; P.vx = s.ux * Z.v * 0.01; P.vz = s.uz * Z.v * 0.01;
    if (!G.inVR) {
      G.camera.rotation.z = Math.sin(Z.t0 * 2.1) * 0.012 * k;
      if (Z.t0 < 0.6 && Math.abs(Z.turn) > 0.01) { const d = Z.turn * Math.min(1, dt * 7); rig.rotation.y += d; Z.turn -= d; }        // 등지고 잡았으면 가는 쪽을 보게 돌려 준다
    }
    if ((Z.tick += Z.v * dt) > 2.2) { Z.tick = 0; if (G.audio.step) G.audio.step('metal', false, 0, 0); if (G.haptic) { G.haptic('left', 0.16, 24); G.haptic('right', 0.16, 24); } }
    if (Z.t >= 1 || (Z.t > 0.6 && ny - G.floorAt(nx, nz) < 0.35)) { if (G.inVR && o === 2 && G.xrBlink) G.xrBlink(0.25); Z.drop(true); }
  };
  const mant0 = G.tryMantle; G.tryMantle = function () { return Z.on ? Z.drop(false) : mant0.apply(this, arguments); };      // 점프: 놓는다(높으면 활강 천을 펼 수 있다)
  const reset0 = G.resetPlayer; G.resetPlayer = function () { Z.on = null; return reset0.apply(this, arguments); };
  /* 쏠 수 없는 동안: 두 손이 손잡이에 있다 */
  const fire0 = G.fireTick; if (fire0) G.fireTick = function (dt) { if (Z.on) P.trig = false; return fire0.apply(this, arguments); };
  /* 바람 소리는 빠르기를 따른다 */
  const wind0 = G.audio && G.audio.windLevel; if (wind0) G.audio.windLevel = function (v) { return wind0.call(this, Z.on && Z.v > v * 12 ? Math.max(v, 0.05 + Z.v * 0.022) : v); };
  /* 화면으로 볼 때의 두 팔: 손바닥이 앞을 보게 손잡이를 감아쥔다. 손잡이가 화면 뒤에 있으면(뒤돌아보면) 팔을 내린다 */
  const HD = G.gunHold, im4 = new THREE.Matrix4(), bm = new THREE.Matrix4(), ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3(), hp = new THREE.Vector3();
  if (HD && HD.climb) {
    const climb0 = HD.climb;
    HD.climb = function () {
      const s = Z.on; if (!s) return climb0.apply(this, arguments);
      const cam = G.camera, bar = tmp2; Z.at(s, Z.t, bar); cam.updateWorldMatrix(true, false); im4.copy(cam.matrixWorld).invert();
      for (let i = 0; i < 2; i++) {
        const sg = i ? -1 : 1, p = i ? HD.lp : HD.rp, q = i ? HD.lq : HD.rq;                              // sg 1 오른손: 가는 쪽의 오른쪽은 (-uz, ux)
        hp.set(bar.x - s.uz * 0.23 * sg, bar.y - 0.2, bar.z + s.ux * 0.23 * sg).applyMatrix4(im4);
        az.set(s.ux * 0.25 + s.uz * 0.12 * sg, 0.97, s.uz * 0.25 - s.ux * 0.12 * sg).transformDirection(im4); ay.set(-s.ux, 0.25, -s.uz).transformDirection(im4); ay.addScaledVector(az, -ay.dot(az)).normalize(); ax.crossVectors(ay, az); q.setFromRotationMatrix(bm.makeBasis(ax, ay, az));
        p.copy(hp).addScaledVector(az, -0.088).addScaledVector(ay, 0.034); const k = G.smooth(G.clamp((-hp.z - 0.12) / 0.16, 0, 1)) * G.smooth(Math.min(1, Z.t0 / 0.3)); if (k < 1) { p.y -= (1 - k) * 0.55; }
        (i ? G.arms.L : G.arms.R).pose('fist', null, 0.12);
      }
    };
  }
  G.slideUse = () => (Z.on ? false : Z.start(Z.near()));
  /* 헤드셋: 손잡이(머리 위 0.5 m쯤)에 손을 뻗어 그립을 쥔다. 놓기는 A */
  G.on('init', () => {
    const door0 = G.xrDoor; G.xrDoor = function (k) { const s = Z.near(), h = G.xrHand && G.xrHand[k]; if (s && h && h.pos && h.pos.y > P.y + 1.25 && Z.start(s)) return true; return door0 ? door0.apply(this, arguments) : false; };
    if (G.xrTake) G.xrTake.unshift((dt, I) => { if (Z.on) { I.use.lstick = true; I.use.lg = I.use.rg = true; if (I.hit('a')) { I.use.a = true; Z.drop(false); } } });
  });
  /* 다른 기기에서 온 사람과 봇: 줄 바로 밑에 떠 있으면 줄을 타는 것이다. 자세와 손잡이를 맞춰 준다(보내는 소식은 그대로 둔다) */
  const under = (x, y, z) => { for (const s of Z.list) { const dx = x - s.ax, dz = z - s.az, a = dx * s.ux + dz * s.uz; if (a < -1 || a > s.l + 1 || Math.abs(dz * s.ux - dx * s.uz) > 0.9) continue; const t = G.clamp((a + 0.4) / s.l, 0, 1), d = Z.at(s, t, tmp2).y - y; if (d > 1.5 && d < 2.6) { under.t = t; return s; } } return null; }; under.t = 0;
  Z.riding = (m) => !!(m.vault && m.vault.slide) || (!!m.air && !!under(m.x, m.y, m.z));
  const pose0 = G.poseAvatar, hR = new THREE.Vector3(), hL = new THREE.Vector3();
  if (pose0) G.poseAvatar = function (av, st, dt) {
    const LY = G.PM && G.PM.lay; let sl = av.slide;
    if (!st.air || (st.vault && !st.vault.slide) || G.state !== 'play' || !av.root) { if (sl) { av.slide = null; if (LY) { LY.hand(av, 0, ''); LY.hand(av, 1, ''); } } return pose0.apply(this, arguments); }
    const p = av.root.position, s = under(p.x, p.y, p.z); if (!s) { if (sl) { av.slide = null; if (LY) { LY.hand(av, 0, ''); LY.hand(av, 1, ''); } } return pose0.apply(this, arguments); }
    const c = st.climb, g = st.speed;
    Z.at(s, under.t, tmp2); p.set(tmp2.x - s.ux * REACH, tmp2.y - DROP, tmp2.z - s.uz * REACH); st.air = false; st.speed = 0;
    if (!LY) { st.climb = 0.12; const r = pose0.apply(this, arguments); st.climb = c; st.air = true; st.speed = g; return r; }
    /* 새 사람: 줄이 실어 나른 만큼은 걸음으로 치지 않고(PM.carry), 서 있는 바탕 위에 매달린 자세를 포갠다 */
    if (!sl) { sl = av.slide = { x: p.x, y: p.y, z: p.z, w: 0, v: 0 }; if (av.m) av.m.init = false; } const dx = p.x - sl.x, dy = p.y - sl.y, dz = p.z - sl.z, v0 = st.vault, a0 = st.aim; sl.x = p.x; sl.y = p.y; sl.z = p.z;
    if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < 12) G.PM.carry(av, dx, dy, dz); sl.v += (Math.min(16, Math.hypot(dx, dy, dz) / Math.max(dt, 0.004)) - sl.v) * Math.min(1, dt * 6); sl.w = Math.min(1, sl.w + dt / 0.3);
    st.climb = undefined; st.vault = null; st.aim = false; try { pose0.apply(this, arguments); } finally { st.climb = c; st.vault = v0; st.aim = a0; st.air = true; st.speed = g; }
    if (av.posed && av.root.visible) { const bx = tmp2.x, by = tmp2.y - 0.2, bz = tmp2.z; LY.hang(av, hR.set(bx - s.uz * 0.23, by, bz + s.ux * 0.23), hL.set(bx + s.uz * 0.23, by, bz - s.ux * 0.23), sl.v, G.smooth(sl.w)); } return;
  };
  /* 먼 사람은 자세를 몇 프레임에 한 번만 잡으므로, 자리와 손잡이는 프레임마다 여기서 맞춘다(안 그러면 몸이 0.3 m씩 오르내리고 손잡이가 깜빡인다) */
  function onLine(m) {
    if (!m.alive || m.down || !m.air || !m.av || !m.av.root || !m.g || !m.g.visible) return; const s = under(m.x, m.y, m.z); if (!s) return;
    Z.at(s, under.t, tmp2); m.av.root.position.set(tmp2.x - s.ux * REACH, tmp2.y - DROP, tmp2.z - s.uz * REACH); put(s, under.t);
  }
  const showCars = () => { cars.visible = nCar > 0; if (nCar) { cars.count = nCar; cars.instanceMatrix.needsUpdate = true; } };
  /* 남의 자리는 tick 뒤에(net.update) 정해진다: 그때 이어서 맞춘다 */
  G.on('init', () => { const ur = G.updateRemotes; if (ur) G.updateRemotes = function (dt) { ur.apply(this, arguments); if (!cars || (G.state !== 'play' && G.state !== 'over')) return; const n = nCar; for (const p of G.others) onLine(p); if (nCar !== n) showCars(); }; });
  let nearT = 0; G.nearSlide = null;
  const off = () => { if (Z.on) { Z.on = null; G.mantle.on = false; if (!G.inVR) G.camera.rotation.z = 0; } G.nearSlide = null; };
  G.on('match', off); G.on('title', off); G.on('over', off);
  G.on('tick', (dt) => {
    if (Z.on && (G.state !== 'play' || !P.alive || P.down || P.vehicle || !G.mantle.on)) off();             // 쓰러지거나 판이 끝나면 손잡이를 놓은 것으로 친다
    if ((nearT -= dt) < 0) { nearT = 0.15; G.nearSlide = Z.near(); if (line && G.isQuest) { let n = false; for (const s of Z.list) if (Math.abs(P.hx - (s.ax + s.bx) / 2) < 420 && Math.abs(P.hz - (s.az + s.bz) / 2) < 420) n = true; line.visible = n; } }       // 헤드셋에서는 먼 줄을 그리지 않는다
    if (!cars) return; nCar = 0; if (Z.on) put(Z.on, Z.t);
    for (const b of G.bots) {
      const v = b.vault, s = v && v.slide;
      if (s && b.alive && !b.down) put(s, v.zt);
      else if (s && b.down) { b.vault = null; b.climb = undefined; b.zy = b.y; b.zv = 0; }                   // 줄 위에서 기절한 봇은 떨어진다
      if (b.zy !== undefined) { const f = G.floorAt(b.x, b.z); b.zv += 16 * dt; b.zy -= b.zv * dt; if (b.zy <= f || !b.alive) { b.y = f; b.zy = undefined; } else b.y = b.zy; if (b.alive && b.g) b.g.position.y = b.y; }
    }
    if (G.state === 'play' && G.puppet && G.puppet()) for (const b of G.bots) onLine(b);
    showCars();
  });

  /* ── 봇 ── 갈 곳이 멀 때, 타는 대까지 걷고 오르는 길을 더해도 걸어서 가는 것보다 빠르면 탄다(줄 위는 걷기의 2.5배 빠르기로 친다). 담 넘기(b.vault)와 같은 틀을 쓴다 */
  const BA = G.BA;
  if (BA && BA.go) {
    const go0 = BA.go, vault0 = BA.vaulting;
    BA.go = function (b, x, z, speed, dt, arrive, face, y) {
      const ai = b.ai;
      if (ai && !b.hi && !b.aim && !b.ride && speed > 2 && (ai.zipQ = (ai.zipQ || 0) - dt) <= 0 && !ai.zip) { ai.zipQ = 1.2; const d = Math.hypot(x - b.x, z - b.z); if (d > 130 && !(ai.zipNo > G.now)) for (const s of Z.list) { const da = Math.hypot(s.ax - b.x, s.az - b.z), up = Math.max(0, s.ay - UP - b.y); if (da < 130 && up < 26 && da + up * 2.5 + Math.hypot(s.bx - s.ax, s.bz - s.az) * 0.4 + Math.hypot(s.bx - x, s.bz - z) < d - 25 && !G.outsideZone(s.bx, s.bz)) { ai.zip = s; ai.zipT = G.now + 14 + da / 3; break; } } }
      const s = ai && ai.zip;
      if (s) {
        if (G.now > ai.zipT || Math.hypot(x - b.x, z - b.z) < 60) { ai.zip = null; ai.zipNo = G.now + 60; }
        else if (Math.hypot(s.ax - b.x, s.az - b.z) < 1.5) { ai.zip = null; ai.zipNo = G.now + 45; b.vault = { slide: s, zt: 0.004, v: 1.5, k: 0, x0: b.x, y0: b.y, z0: b.z, t: 0, top: b.y + 2, x1: s.bx, z1: s.bz }; Z.bots++; return false; }
        else return go0(b, s.ax, s.az, speed, dt, 1.2, undefined, undefined), false;
      }
      return go0.apply(this, arguments);
    };
    BA.vaulting = function (b, dt) {
      const v = b.vault, s = v && v.slide; if (!s) return vault0.apply(this, arguments);
      const top = speedOf(s, v.zt); v.v += G.clamp(top - v.v, -12 * dt, 5.2 * dt); v.zt = Math.min(1, v.zt + (v.v * dt) / s.l); v.k = Math.min(1, v.k + dt / 0.45); Z.at(s, v.zt, tmp);
      const k = G.smooth(v.k); b.x = v.x0 + (tmp.x - s.ux * REACH - v.x0) * k; b.z = v.z0 + (tmp.z - s.uz * REACH - v.z0) * k; b.y = v.y0 + (tmp.y - DROP - v.y0) * k; b.air = true; b.speed = 0; b.aim = false; b.crouch = false; b.yaw = Math.atan2(s.ux, s.uz); b.climb = 0.12;
      if (v.zt >= 1) { b.vault = null; b.climb = undefined; b.air = false; b.y = G.floorAt(b.x, b.z); b.vaultCd = 1.5; const ai = b.ai; ai.path = null; ai.rt = null; ai.rx = 1e9; ai.pt = 0; ai.stT = 0; ai.sx = b.x; ai.sz = b.z; }
    };
  }
})();
