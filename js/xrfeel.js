/* 잿빛 고리 · xrfeel — VR 몸의 느낌: 키 맞추기, 웅크리기·엎드리기(몸으로도 단추로도), 벽 너머 엿보기 막기, 계단에서 흔들리지 않는 눈높이,
   시야 가장자리 가림(네 단계), 발걸음·착지·바람의 진동, 날 때의 바람줄기.
   지키는 것: 카메라를 흔들거나 기울이지 않는다. 눈높이를 바꿀 때는 고른 빠르기로만 옮기고, 머리의 실제 움직임은 언제나 1:1로 남긴다 */
(function () {
  'use strict';
  const G = window.G, EYE = G.cfg.EYE, SAVE = 'ash-ring-vrbody', P = G.player;
  const F = (G.xrFeel = { turnV: 0, stance: 'stand', low: '', eye: EYE, vig: 0, dark: 0, seated: false });
  const opt = (k, d) => (G.opt[k] === undefined ? d : G.opt[k]);
  const clamp = G.clamp, q = { x: 0, z: 0 }, near = [];
  /* 프레임마다 바뀌는 수는 한 물체에 모아 둔다: 함수 밖의 let에 소수를 적으면 그때마다 새 수 상자가 만들어진다 */
  const N = { seatEye: 1.2, calT: 0, calSum: 0, tall: 0, lastH: 0, lift: 0, soft: 0, gy: 0, gv: 0, gs: 0, yb: 0, seatLift: 0, low0: -9, dark: 0, blink: 0, bump: 0, pulse: 0, rum: 0, acc: 0, vy0: 0, savedStand: 0, body: 1.6, high: 1 };
  const hyp = (x, z) => Math.sqrt(x * x + z * z), hyp3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);      // Math.hypot은 부를 때마다 쓰레기를 만든다
  let aware = false;                                          // 이동 코드가 머리와 몸통의 자리를 따로 다루는가(player.js의 P.bx·P.bz)

  /* ── 키 맞추기 ──
     G.vrStand: 곧게 섰을 때의 실제 눈높이(m). 처음 몇 초 동안 머리가 가만히 있을 때 재고, 나중에 더 곧게 서면 따라 올라간다.
     앉아서 하기(설정 vrSeat, 또는 처음부터 눈이 1.15 m보다 낮을 때): 앉은 눈높이를 재서 서 있는 높이로 올려 준다 */
  G.vrStand = EYE;
  let calN = 0, calForce = false, auto = false, told = false;
  try { const s = JSON.parse(window.localStorage.getItem(SAVE) || '{}'); if (s.stand > 1.2 && s.stand < 2.2) N.savedStand = G.vrStand = s.stand; } catch (e) { /* 저장소를 못 쓰면 새로 잰다 */ }
  const save = () => { try { if (!G.mute) window.localStorage.setItem(SAVE, JSON.stringify({ stand: Math.round(G.vrStand * 1000) / 1000 })); } catch (e) { /* 저장 못 해도 이번에는 쓴다 */ } };
  const seatOn = () => !!opt('vrSeat', false) || auto;
  F.recal = () => { N.calT = 0; calN = 0; N.calSum = 0; };        // 다시 잰다(헤드셋을 새로 썼거나 정면을 다시 맞췄을 때)
  /* 설정 화면의 '키 맞추기' 단추: 지금 자세를 곧게 선(앉은) 자세로 친다 */
  G.vrCalibrate = function () { calForce = true; auto = false; F.recal(); };
  function calibrate(h, dt) {
    const still = Math.abs(h - N.lastH) < 0.25 * dt;            // 머리가 위아래로 거의 움직이지 않는가
    N.lastH = h;
    if (N.calT < 1) {
      if (!still || h < 0.5) { if (N.calT > 0.3) F.recal(); return; }
      N.calT += dt; calN++; N.calSum += h;
      if (N.calT < 1) return;
      const avg = N.calSum / calN;
      if (opt('vrSeat', false)) N.seatEye = avg;
      else if (avg < 1.15 && !calForce) { auto = true; N.seatEye = avg; if (!told) { told = true; G.vrToast('앉은 자세로 맞췄습니다', 'pick'); } }
      else if (calForce || Math.abs(avg - G.vrStand) < 0.16 || !N.savedStand) { auto = false; G.vrStand = avg; N.savedStand = avg; save(); }      // 저장된 키와 크게 다르면 웅크린 채 시작했을 수 있으니 믿지 않는다
      if (calForce) { calForce = false; G.vrToast((seatOn() ? '앉은 눈높이 ' : '눈높이 ') + avg.toFixed(2) + ' m로 맞췄습니다', 'pick'); }
      N.tall = 0;
      return;
    }
    /* 재어 둔 것보다 높이, 고르게 0.6초 넘게 서 있으면 그만큼 올린다. 앉아 시작했다가 일어서면 서서 하기로 바뀐다 */
    if (auto && h > 1.35) { if ((N.tall += dt) > 0.8) { auto = false; N.tall = 0; G.vrStand = Math.max(N.savedStand || 0, h); N.savedStand = G.vrStand; save(); G.vrToast('선 자세로 맞췄습니다', 'pick'); } return; }
    const ref = seatOn() ? N.seatEye : G.vrStand;
    if (still && h > ref + 0.02 && h < ref + 0.4) { if ((N.tall += dt) > 0.6) { N.tall = 0; if (seatOn()) N.seatEye = h; else { G.vrStand = h; N.savedStand = h; save(); } } } else N.tall = 0;
  }

  /* ── 눈높이 층(G.vrLift) ── lift는 단추 자세·앉은 자세·헤엄 때문에 더하거나 빼는 높이, soft는 계단의 잔 떨림을 지우는 값 */
  let gyOn = false;
  const V = () => (seatOn() ? EYE : G.vrStand) + opt('vrHeight', 0) / 100;      // 곧게 섰을 때의 게임 속 눈높이
  const LOW = { crouch: 0.62, prone: 0.27 };                                    // 서 있는 눈높이에 견준 낮은 자세의 눈높이
  /* 머리 위가 비어 있는가: 낮은 자세에서 일어설 수 있는지 본다 */
  function headroom(to) {
    const up = to - (P.hy - P.y);
    if (up < 0.05) return true;
    return G.rayBoxes(P.bx === undefined ? P.hx : P.bx, P.hy, P.bz === undefined ? P.hz : P.bz, 1e-5, 1, 1e-5, up + 0.14) >= up + 0.13;
  }
  function pose(l) { if (F.low === l) return; F.low = l; G.haptic('right', 0.18, 20); }
  const calm = () => P.air || P.vehicle || P.ride || P.fall || P.down || P.swim || G.mantle.on;
  F.down = function () { if (!calm()) pose(F.low === '' && F.stance !== 'prone' ? 'crouch' : 'prone'); };        // 한 단계 낮게: 서기 → 웅크리기 → 엎드리기
  F.prone = function () { if (!calm()) pose('prone'); };
  F.stand = function () {
    if (!F.low) return true;
    if (headroom(V())) { pose(''); return true; }
    if (F.low === 'prone' && headroom(V() * LOW.crouch)) pose('crouch'); else if (G.now - N.low0 > 0.6) { N.low0 = G.now; G.haptic('right', 0.5, 40); }      // 천장이 낮다: 웅크린 채로 있는다
    return false;
  };

  /* 프레임 처음: 머리의 새 자세를 받은 뒤, 손의 자리를 셈하기 전에 부른다 */
  F.pre = function (dt) {
    const h = G.camera.position.y;                            // 실제 눈높이
    calibrate(h, dt);
    if (F.low && (P.vehicle || P.ride || P.fall || P.swim || P.jet || (P.air && P.vy < -6))) F.low = '';
    const v = V(), wantSeat = P.vehicle ? 0 : (seatOn() ? EYE - N.seatEye : 0) + opt('vrHeight', 0) / 100;
    if (P.vehicle || G.xrFrames < 40) N.seatLift = wantSeat; else N.seatLift += clamp(wantSeat - N.seatLift, -0.35 * dt, 0.35 * dt);
    let to = 0;
    if (P.swim) to = 0.3 - P.y - v;                           // 헤엄: 눈이 물 위 30 cm에 오도록 몸을 잠근다
    else if (F.low) to = -(1 - LOW[F.low]) * v;
    if (h + N.seatLift + to < 0.28 && !P.swim) to = Math.min(0, 0.28 - h - N.seatLift);      // 실제로도 낮게 웅크렸으면 땅에 파묻히지 않게
    if (P.vehicle) N.lift = 0; else N.lift += clamp(to - N.lift, -(P.swim ? 0.7 : 2.7) * dt, (P.swim ? 0.7 : 2.7) * dt);      // 서기 ↔ 웅크리기 0.23초
    G.vrLift.position.y = N.seatLift + N.lift + N.soft;
    F.eye = h + N.seatLift + N.lift;
    /* 자세 이름: 눈높이가 서 있을 때의 몇 할인지로 정한다. 경계에서 깜빡이지 않게 드나드는 값을 달리한다 */
    const r = opt('vrCrouch', 0) === 1 ? (F.low ? LOW[F.low] : 1) : F.eye / v, s = F.stance;
    F.stance = r < (s === 'prone' ? 0.47 : 0.4) ? 'prone' : r < (s === 'stand' ? 0.74 : 0.8) ? 'crouch' : 'stand';
  };

  /* 계단과 울퉁불퉁한 비탈: 발은 칸마다 툭툭 오르지만 눈은 기울기를 따라 고르게 오른다.
     눈은 발 높이에 용수철로 매여 있고(가운데서 멈추는 세기), 고르게 다듬은 발의 빠르기를 함께 받아서 긴 계단에서도 뒤처지지 않는다. 몸이 다 움직인 뒤, 그리기 전에 부른다 */
  const SPR = 9;
  function smooth(dt) {
    const y = G.rig.position.y, was = N.soft, h = Math.min(dt, 0.04);
    if (!gyOn || P.air || P.vehicle || P.ride || P.swim || G.mantle.on || Math.abs(y - N.yb) > 0.4) { N.gy = y; N.gv = N.gs = 0; gyOn = !P.air; N.soft *= Math.exp(-10 * dt); if (gyOn) N.gy = y + N.soft; }
    else {
      N.gs += ((y - N.yb) / Math.max(h, 0.004) - N.gs) * (1 - Math.exp(-h / 0.11));
      N.gv += (SPR * SPR * (y - N.gy) + 2 * SPR * (N.gs - N.gv)) * h; N.gy += N.gv * h;
      N.soft = clamp(N.gy - y, -0.28, 0.28); N.gy = y + N.soft;
    }
    if (Math.abs(N.soft) < 0.0005) N.soft = 0;
    N.yb = y; G.vrLift.position.y += N.soft - was; P.hy += N.soft - was;
  }

  /* ── 몸의 키 ── 웅크리거나 엎드리면 몸통도 낮아져서 탁자·트럭 밑·낮은 구멍으로 들어간다. 부딪힘 검사(collide.js의 pushOut)는 G.bodyH를 몸 높이로 읽는다(없으면 1.6).
     다시 커질 때는 그 높이의 몸이 들어갈 자리가 있는지 먼저 본다: 밑에서 고개를 들어도 옆으로 튕겨 나가지 않는다 */
  function tall() {
    const want = P.vehicle || P.ride || P.air || P.swim || G.mantle.on ? 1.6 : clamp(F.eye + 0.12, 0.56, 1.6);
    if (want <= N.body) { N.body = want; return; }
    if (N.body < 1.59 && !P.vehicle && !P.ride) {
      q.x = P.bx; q.z = P.bz; G.bodyH = want;
      const hit = G.pushOut(q, P.y, 0.24);
      G.bodyH = 0;
      if (hit) return;
    }
    N.body = want;
  }
  F.squeezed = () => N.body < 1.55 && N.body < F.eye;          // 낮은 곳에 끼어 있는가

  /* ── 머리와 몸통 ── 몸통(P.bx, P.bz)은 머리를 조금 늦게 따라온다. 벽은 몸통만 막으므로, 몸을 기울여 낮은 담 너머를 내다보거나 모서리에서 고개만 내밀 수 있다.
     머리가 벽 속으로 들어가면 화면이 어두워지고 몸이 천천히 밀려난다 */
  const BODY = 0.3, HEAD = 0.13, LEAN = 0.55;
  function sync(bx, bz) {
    if (!aware || P.vehicle || P.ride || P.fall || P.wing) { P.bx = P.hx; P.bz = P.hz; } else {
      const dx = P.hx - bx, dz = P.hz - bz;
      if (dx * dx + dz * dz > 1.7) { P.bx = P.hx; P.bz = P.hz; } else { P.bx = bx; P.bz = bz; }      // 다른 곳으로 옮겨졌다
    }
    const v = P.vehicle;
    P.crouch = !v && F.stance !== 'stand'; P.prone = !v && F.stance === 'prone' && !P.down;
    P.stance = P.prone ? 'prone' : P.crouch ? 'crouch' : 'stand';
  }
  function follow(dt) {
    const dx = P.hx - P.bx, dz = P.hz - P.bz, d = hyp(dx, dz);
    if (!aware || d < 0.004) return;
    const s = Math.min(d, (0.5 + d * 5) * dt);
    q.x = P.bx + (dx / d) * s; q.z = P.bz + (dz / d) * s;
    G.bodyH = N.body; G.pushOut(q, P.y, BODY); G.bodyH = 0;
    if (hyp(P.hx - q.x, P.hz - q.z) <= d) { P.bx = q.x; P.bz = q.z; }
  }
  function shift(x, z) { G.rig.position.x += x; G.rig.position.z += z; P.hx = P.x = P.hx + x; P.hz = P.z = P.hz + z; }
  function headCheck(dt) {
    let want = 0;
    if (!P.vehicle && !P.ride && !P.fall && !G.mantle.on) {
      const x = P.hx, z = P.hz, y = P.hy, B = G.nearBoxes(x - HEAD, x + HEAD, z - HEAD, z + HEAD, near);
      let deep = 0, px = 0, pz = 0;
      for (let i = 0; i < B.length; i++) {
        const b = B[i];
        if (b.car || y - 0.1 > b.y1 || y + 0.12 < b.y0) continue;
        const nx = clamp(x, b.x0, b.x1), nz = clamp(z, b.z0, b.z1), ex = x - nx, ez = z - nz, l = hyp(ex, ez);
        let dp, ox, oz;
        if (l > 1e-4) { dp = HEAD - l; ox = ex / l; oz = ez / l; }
        else {                                                // 머리 가운데가 이미 상자 안: 가장 가까운 옆면으로
          const a = x - b.x0, c = b.x1 - x, n = z - b.z0, s = b.z1 - z, m = Math.min(a, c, n, s);
          dp = HEAD + m; ox = m === a ? -1 : m === c ? 1 : 0; oz = ox ? 0 : m === n ? -1 : 1;
          if (m > 0.5) { ox = oz = 0; }                       // 넓은 천장·바닥판에 머리가 박혔다: 옆으로 밀 일이 아니다
        }
        if (dp > deep) { deep = dp; px = ox; pz = oz; }
      }
      want = clamp((deep - 0.035) / 0.085, 0, 1);
      const dx = x - P.bx, dz = z - P.bz, d = aware ? hyp(dx, dz) : 0;
      if (d > 0.12 && want < 1 && G.rayBoxes(P.bx, y, P.bz, dx / d, 1e-6, dz / d, d) < d - 0.01) { want = 1; px = -dx / d; pz = -dz / d; deep = d; }      // 얇은 벽을 뚫고 건너편을 보고 있다
      if (y < G.heightAt(x, z) + 0.09 && d > 0.05) { want = 1; px = -dx / d; pz = -dz / d; deep = 0.3; }      // 비탈에 파묻혔다
      if (deep > 0.02 && (px || pz)) { const s = Math.min(deep, 0.75 * dt); shift(px * s, pz * s); }                       // 살며시 밀어낸다
      else if (d > LEAN) { const s = Math.min(d - LEAN, 1.4 * dt); shift((-dx / d) * s, (-dz / d) * s); }                  // 방 안을 실제로 걸어 벽에 막힌 몸에서 너무 멀어졌다
      if (want > 0.5 && (N.bump -= dt) <= 0) { N.bump = 0.45; G.haptic('left', 0.3, 30); G.haptic('right', 0.3, 30); }
    }
    N.dark += clamp(want - N.dark, -5 * dt, 9 * dt);
    if (N.blink > 0) N.blink -= dt;
    F.dark = Math.max(N.dark, clamp(N.blink / 0.12, 0, 1));
  }
  /* 순간 이동에 가까운 자리 바꿈(차에 타기, 뛰어내리기)을 눈 깜빡임으로 덮는다 */
  G.xrBlink = function (t) { N.blink = Math.max(N.blink, t || 0.22); };

  /* ── 시야 가장자리 가림 ── 머리에 붙은 고리 하나. 빨리 움직이거나 부드럽게 돌 때만 바깥에서 조여 들고, 멈추면 사라진다.
     세기는 네 단계(설정 vrVign): 0 끔, 1 약하게, 2 보통, 3 세게. 가운데는 늘 비어 있어 조준과 적을 가리지 않는다 */
  const INNER = [1.4, 0.8, 0.62, 0.45], ALPHA = [0, 0.72, 0.92, 1];             // 가장 조였을 때 열려 있는 각(라디안)과 진하기
  let ring = null, ball = null, lines = null, lp = null, LN = 26;
  F.level = () => { const o = opt('vrVign', undefined); return o === undefined ? (G.opt.vignette === false ? 0 : 2) : clamp(o | 0, 0, 3); };
  function build() {
    const n = 40, pos = [], idx = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i <= n; i++) pos.push((i / n) * Math.PI * 2, r, 0);
    for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    ring = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { k: { value: 1.4 }, a: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
      vertexShader: 'uniform float k;\nvarying float v;\nvoid main(){ float t = position.y < 0.5 ? k : position.y < 1.5 ? k + 0.3 : 1.55; v = position.y < 0.5 ? 0.0 : 1.0;\n' +
        'gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(t) * cos(position.x) * 3.0, sin(t) * sin(position.x) * 3.0, -cos(t) * 3.0, 1.0); }',
      fragmentShader: 'uniform float a;\nvarying float v;\nvoid main(){ gl_FragColor = vec4(0.012, 0.018, 0.022, a * v * v * (3.0 - 2.0 * v)); }'
    }));
    ring.frustumCulled = false; ring.renderOrder = 49; ring.visible = false; ring.name = 'xrvig';
    ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), new THREE.MeshBasicMaterial({ color: 0x04070a, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    ball.frustumCulled = false; ball.renderOrder = 60; ball.visible = false; ball.name = 'xrdark';
    G.camera.add(ring, ball);
    for (const c of G.camera.children) if (c.renderOrder === 49 && c !== ring) c.scale.setScalar(0);      // 예전의 납작한 가림판(xrhud.js)은 쓰지 않는다: 두 눈에 어긋나 보인다
    /* 바람줄기: 날 때 빠르기와 방향이 보이게 얼굴 둘레 2~7 m를 스쳐 가는 짧은 선 */
    lp = new Float32Array(LN * 6);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(lp, 3).setUsage(THREE.DynamicDrawUsage));
    lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xf2f6f8, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
    lines.frustumCulled = false; lines.renderOrder = 4; lines.visible = false;
    lines.userData.p = new Float32Array(LN * 3); lines.name = 'xrwind';
    G.scene.add(lines);
  }
  function vignette(dt) {
    const lv = F.level(), sp = hyp(P.vx, P.vz), climb = G.xrGrab.L.on || G.xrGrab.R.on;
    let k = 0;
    if (lv && G.state !== 'over' && G.state !== 'lobby') {
      if (P.vehicle) k = 0.5 * clamp((Math.abs(P.vehicle.speed) - 3) / 14, 0, 1);         // 차체가 눈에 보이는 기준이 되어 준다
      else if (P.ride || climb) k = 0;                                                    // 갑판이 기준이다 / 손으로 당긴 만큼만 움직인다
      else if (G.mantle.on) k = 0.7;
      else if (P.air) {                                                                   // 높이 떠 있으면 땅이 천천히 흐른다: 덜 가려서 섬을 내려다보게 하고, 내려앉을 때 다시 조인다
        if ((G.xrFrames & 7) === 0) N.high = 1 - 0.65 * clamp((P.y - Math.max(0, G.heightAt(P.hx, P.hz)) - 12) / 45, 0, 1);
        k = clamp((hyp(sp, P.vy) - 2.5) / 9, 0, 1) * N.high;
      }
      else k = clamp((P.speed - 0.8) / 5.4, 0, 1) * 0.85;
      k = Math.max(k, Math.min(1, Math.abs(F.turnV) / 2.2) * 0.9);
      if (N.pulse > 0) { N.pulse -= dt; k = Math.max(k, clamp(N.pulse / 0.25, 0, 1)); }
    }
    F.vig += (k - F.vig) * (1 - Math.exp(-(k > F.vig ? 9 : 4) * dt));
    const on = F.vig > 0.03 && lv > 0;
    ring.visible = on;
    if (on) { const u = ring.material.uniforms, e = Math.min(1, F.vig * 1.15); u.k.value = 1.05 + (INNER[lv] - 1.05) * e; u.a.value = ALPHA[lv] * Math.min(1, F.vig * 2.2); }
    ball.visible = F.dark > 0.01;
    if (ball.visible) ball.material.opacity = F.dark;
  }
  G.vrVignette = true;                                        // 화면을 맡은 파일(xrhud.js)은 제 가림판을 쉰다
  F.snapped = function () { };                                // 끊어 돌기는 한 프레임에 끝난다: 가리지 않는다

  /* 바람줄기와 바람의 진동. 첫 강하의 자유 낙하는 비행선 꾸러미(flight2.js)가 제 바람을 그린다 */
  function windy(dt) {
    const v3 = hyp3(P.vx, P.vy, P.vz), fly = P.air && !P.ride && !P.vehicle && (P.glide || P.jet || P.vy < -9) && G.state !== 'over', w = fly ? clamp((v3 - 5) / 13, 0, 1) : 0;
    if (w > 0 && (N.rum -= dt) <= 0) {                          // 두 손에 바람이 실린다: 빠를수록 세게, 도는 쪽 손에 더
      N.rum = 0.085;
      const b = F.bank || 0, base = 0.05 + w * 0.2;
      G.haptic(G.opt.lefty ? 'right' : 'left', base * (1 - clamp(b, -0.8, 0.8)), 70); G.haptic(G.opt.lefty ? 'left' : 'right', base * (1 + clamp(b, -0.8, 0.8)), 70);
    }
    const show = w > 0.02 && !P.fall;
    lines.visible = show;
    if (!show) return;
    const S = lines.userData.p, ix = P.vx / v3, iy = P.vy / v3, iz = P.vz / v3, len = 0.12 + w * 0.5;
    for (let i = 0; i < LN; i++) {
      let x = S[i * 3] - P.vx * dt, y = S[i * 3 + 1] - P.vy * dt, z = S[i * 3 + 2] - P.vz * dt;      // 공기는 서 있고 내가 지나간다
      const along = x * ix + y * iy + z * iz;
      if (along < -4 || x * x + y * y + z * z > 90 || (x === 0 && z === 0)) {
        const a = Math.random() * 6.2832, r = 1.8 + Math.random() * 3.2, f = 2 + Math.random() * 5;      // 진행 방향 앞쪽, 얼굴에서 비켜난 고리에서 새로 시작한다
        let ux = -iz, uz = ix; const ul = hyp(ux, uz) || 1; ux /= ul; uz /= ul;
        const wx = iy * uz, wy = iz * ux - ix * uz, wz = -iy * ux, ca = Math.cos(a) * r, sa = Math.sin(a) * r;
        x = ix * f + ux * ca + wx * sa; y = iy * f + wy * sa; z = iz * f + uz * ca + wz * sa;
      }
      S[i * 3] = x; S[i * 3 + 1] = y; S[i * 3 + 2] = z;
      const j = i * 6;
      lp[j] = P.hx + x; lp[j + 1] = P.hy + y; lp[j + 2] = P.hz + z; lp[j + 3] = lp[j] + ix * len; lp[j + 4] = lp[j + 1] + iy * len; lp[j + 5] = lp[j + 2] + iz * len;
    }
    lines.geometry.attributes.position.needsUpdate = true; lines.material.opacity = 0.1 + w * 0.26;
  }

  /* ── 걸음과 착지 ── 발을 디딜 때마다 좌우 손에 번갈아 톡, 내려앉으면 떨어진 빠르기만큼 쿵. 카메라는 건드리지 않는다 */
  let foot = false, wasAir = false, evStep = false;
  function tap() {
    foot = !foot;
    const k = P.prone ? 0.06 : P.crouch ? 0.08 : P.speed > 4.4 ? 0.24 : 0.14;
    G.haptic(foot ? 'left' : 'right', k, P.speed > 4.4 ? 18 : 13);
  }
  G.on('step', () => { evStep = true; if (G.inVR && !P.swim) tap(); });          // 이동 코드가 걸음을 알려 주면 그 박자를 따른다
  function steps(dt) {
    if (!evStep && !P.air && !P.vehicle && !G.mantle.on && P.speed > 0.5 && !P.swim) { N.acc += P.speed * dt; if (N.acc > (P.speed > 4.4 ? 1.85 : P.crouch ? 0.88 : 1.22)) { N.acc = 0; tap(); } }
    if (wasAir && !P.air && !P.vehicle) {
      const k = clamp((-N.vy0 - 2.5) / 11, 0, 1), ms = 40 + 100 * k;
      G.haptic('left', 0.2 + 0.8 * k, ms); G.haptic('right', 0.2 + 0.8 * k, ms);
      if (k > 0.3) N.pulse = 0.25 * k + 0.1;
      if (k > 0.08 && G.state !== 'title') { if (G.audio.land) G.audio.land(k); else G.audio.foot(P.y > G.SHIP.y - 2); }
    }
    wasAir = P.air; if (P.air) N.vy0 = P.vy;
  }

  let wetN = 0;
  /* 프레임 끝: 몸이 다 움직인 뒤 */
  F.post = function (dt) {
    if (!ring) return;
    const st = G.state, live = st === 'play' || st === 'room' || st === 'title';
    if (live) {
      if (!aware) P.swim = !P.air && P.y < -0.8 && !P.vehicle && G.floorAt(P.hx, P.hz) < -1.3;
      smooth(dt);
      if (!P.vehicle) follow(dt);
      headCheck(dt); steps(dt); windy(dt);
    } else { N.dark = N.blink = 0; F.dark = 0; lines.visible = false; }
    vignette(dt);
    if (G.gun && P.swim !== F.wet) { F.wet = P.swim; G.gun.visible = !P.swim; if (P.swim && wetN++ < 2) G.vrToast('총은 등에 멨다 · 팔로 물을 저어 헤엄', 'pick'); }
  };
  F.start = function () {
    keepMatch();
    F.low = ''; F.stance = 'stand'; F.wet = false; N.lift = N.soft = N.seatLift = 0; gyOn = false; N.dark = N.blink = 0; auto = false; told = false; N.tall = 0; F.vig = 0;
    F.recal();
  };
  F.end = function () { F.start(); if (ring) ring.visible = ball.visible = lines.visible = false; if (G.gun) G.gun.visible = true; P.bx = P.hx; P.bz = P.hz; };

  G.on('init', () => {
    aware = P.bx !== undefined;
    for (const v of G.vehicles) if (v.box) v.box.car = true;
    const s0 = G.syncPlayer;
    G.syncPlayer = function () {
      if (!G.inVR) { s0(); return; }
      const bx = P.bx, bz = P.bz;
      s0(); sync(bx === undefined ? P.hx : bx, bz === undefined ? P.hz : bz);
    };
    build();
    const m0 = G.movePlayer;
    G.movePlayer = function (dt, x, z, run, pull) {
      if (!G.inVR || !aware) { m0(dt, x, z, run, pull); return; }
      tall(); G.bodyH = N.body; m0(dt, x, z, run, pull); G.bodyH = 0;
    };
    setTimeout(keepMatch, 0);                                // main.js가 제 것을 다 단 뒤에
  });

  /* ── 판을 하다가 VR을 끄고 켜기 ── 세션이 끝나도(메뉴에서 나갔거나 헤드셋이 꺼졌거나) 하던 판은 버리지 않는다: 화면 쪽에서 잠깐 멈춤을 띄우고, 거기서 다시 VR로 들어오면 그 자리에서 잇는다 */
  let kept = false;
  function keepMatch() {
    if (kept || !G.onExitVR) return;
    kept = true;
    const e0 = G.onEnterVR, x0 = G.onExitVR, on = () => G.state === 'play' && P.alive, quit = document.getElementById('btnQuit'), box = quit && quit.parentNode;
    G.onEnterVR = function () { if (!on()) { e0(); return; } if (G.paused) G.pause(false); G.refreshUI(); };
    G.onExitVR = function () {
      if (!on()) { x0(); return; }
      G.refreshUI(); G.pause(true);
      /* 세션이 다 닫히고 다른 꾸러미도 VR 끝을 정리한 뒤에(그때 멈춤을 푸는 것이 있다) 화면 크기와 멈춤을 다시 맞춘다 */
      setTimeout(() => { window.dispatchEvent(new Event('resize')); if (on() && !G.inVR && !G.paused) G.pause(true); }, 0);
    };
    if (!box) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.id = 'btnVRback'; b.textContent = 'VR로 이어 하기'; b.hidden = true;
    b.addEventListener('click', () => { G.enterVR().catch(() => { b.textContent = 'VR을 시작하지 못했습니다'; }); });
    box.insertBefore(b, quit);
    const p0 = G.pause;
    G.pause = function (o) { p0(o); b.textContent = 'VR로 이어 하기'; b.hidden = G.xrState !== 'ok' || !on(); };
  }
  /* 헤엄치는 동안과 핸들을 쥔 손에서는 총과 손목 지도를 치운다(총 그림이 프레임마다 다시 켜므로 맨 끝에 끈다) */
  G.on('tick', () => { if (!G.inVR) return; const w = G.xrWheel; if (G.gun && (P.swim || (w && w.R))) G.gun.visible = false; if (G.tablet && w && w.L) G.tablet.visible = false; });
  G.on('match', () => { F.low = ''; N.dark = 0; });
})();
