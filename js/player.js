/* 잿빛 고리 · player — 플레이어 상태, 이동, 사격·재장전·치료 (PC와 VR이 같이 쓴다) */
(function () {
  'use strict';
  const G = window.G, C = G.cfg;
  const FRESH = () => ({ hp: 100, armor: 0, meds: 1, nades: 1, ammo: 36, weapons: ['pistol'], cur: 0, mags: { pistol: 12 }, alive: true, kills: 0,
    vx: 0, vy: 0, vz: 0, speed: 0, air: false, glide: false, deploy: false, fuel: 100, thrust: false, jet: false, ads: 0, adsWant: false, steady: false, dealt: 0, taken: 0, fireCd: 0, reloadT: 0, healT: 0, hurtT: 0, hurtDirT: 0, hurtFrom: 0, trig: false, trigPrev: false, shots: 0, hits: 0,
    vestLv: 0, helmLv: 0, helm: 0, bandages: 2, drinks: 0, boost: 0, smokes: 0, flashes: 0, fires: 0, blindK: 0, throwKind: 'nade', healKind: '', healMax: 2.5, att: {}, spare: [], sprint: false, reloadMax: 0,
    /* 자세(desk.js가 정한다). stance는 지금 자세, low는 붙박이로 고른 낮은 자세('' | 'crouch' | 'prone'), eye는 흔들림을 뺀 눈높이, lean 기울기 -1(왼쪽)~1, freeY·freeP 둘러보기로 몸과 어긋난 만큼 */
    stance: 'stand', prone: false, lean: 0, swim: false, low: '', slideT: 0, slideV: 0, landK: 0, jumpAt: -9, stepK: 0, stepAcc: 0, lift: 0, adsTog: false, freeY: 0, freeP: 0 });
  /* x,z: 머리의 수평 위치(= hx,hz), y: 발 높이, hy: 눈높이, fx,fz: 보는 방향(수평 단위 벡터) */
  const P = (G.player = Object.assign({ isPlayer: true, name: '나', x: 0, y: 0, z: 0, hx: 0, hy: 1.6, hz: 0, bx: 0, bz: 0, eye: 1.62, eyeA: 1.62, eyeB: 1.62, eyeK: 1, eyeT: 0.2, freeY: 0, freeP: 0, fx: 0, fz: -1, crouch: false }, FRESH()));
  const head = new THREE.Vector3(), dir = new THREE.Vector3(), eul = new THREE.Euler(), tmp = { x: 0, z: 0 };
  const o = new THREE.Vector3(), d = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3(), s = new THREE.Vector3();
  G.hitMarkT = 0;

  G.syncPlayer = function () {
    G.camera.getWorldPosition(head); G.camera.getWorldDirection(dir);
    P.hx = P.x = head.x; P.hy = head.y; P.hz = P.z = head.z; P.y = G.rig.position.y;
    const l = Math.hypot(dir.x, dir.z);
    if (l > 0.05) { P.fx = dir.x / l; P.fz = dir.z / l; }
    G.lookY = dir.y;
    /* bx,bz: 몸통의 수평 위치. VR에서는 머리 바로 밑, PC에서는 리그 자리(기울이면 머리만 옆으로 나간다) */
    if (G.inVR) {
      const h = P.hy - P.y;
      P.bx = P.hx; P.bz = P.hz; P.crouch = h < 1.2; P.prone = h < 0.6 && !P.down;
    } else {
      P.bx = G.rig.position.x; P.bz = G.rig.position.z;
      P.crouch = P.eye < 1.2; P.prone = P.eye < 0.66 && !P.down;          // 엎드린 동안에도 crouch는 참이다: 낮은 자세를 보는 곳(봇의 시야, 명중률)이 그대로 맞는다
      if (P.freeY || P.freeP) {                               // 둘러보는 동안에도 몸은 가던 쪽을 향한다
        const a = G.rig.rotation.y; P.fx = -Math.sin(a); P.fz = -Math.cos(a); G.lookY = Math.sin(G.camera.rotation.x - P.freeP);
      }
    }
    P.stance = P.prone ? 'prone' : P.crouch ? 'crouch' : 'stand';
  };
  /* 머리가 (x,z)에 오고 face(=atan2(dx,dz)) 쪽을 보도록 몸 전체를 옮긴다 */
  G.placePlayer = function (x, z, face, y) {
    const rig = G.rig, cam = G.camera;
    let ly = 0, lx = 0, lz = 0;
    if (G.inVR) { eul.setFromQuaternion(cam.quaternion, 'YXZ'); ly = eul.y; lx = cam.position.x; lz = cam.position.z; }
    else { cam.rotation.set(0, 0, 0); cam.position.set(0, C.EYE, 0); P.eye = P.eyeA = P.eyeB = C.EYE; P.eyeK = 1; P.freeY = P.freeP = P.lean = 0; }
    rig.rotation.y = face + Math.PI - ly;
    const c = Math.cos(rig.rotation.y), sn = Math.sin(rig.rotation.y);
    rig.position.set(x - (lx * c + lz * sn), y !== undefined ? y : G.floorAt(x, z), z - (-lx * sn + lz * c));
    rig.updateMatrixWorld(true);
    G.syncPlayer();
  };
  /* at [x, y, z, 보는 방향]을 주면 그 자리에(비행선 갑판), 없으면 비행선 둘레에 뜬 출발 발판 위에 선다 */
  G.resetPlayer = function (at) {
    const a = Math.random() * 6.283, r = 40 + Math.random() * 80, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (P.vehicle) { P.vehicle.driver = null; P.vehicle.speed = 0; P.vehicle = null; }     // 타고 있던 차에서 내린다
    Object.assign(P, FRESH());
    G.mantle.on = false;                                    // 담을 넘던 중에 판이 끝났으면 그 동작을 이어 가지 않는다
    if (!G.inVR) G.camera.rotation.z = 0;
    if (at) { G.padDown(); G.placePlayer(at[0], at[2], at[3], at[1]); }
    else { G.padUp(x, z, G.DROP); G.placePlayer(x, z, Math.atan2(-x, -z), G.DROP); }     // 섬을 내려다보며 시작
    if (G.showGun) G.showGun('pistol');
  };

  /* 떨어져 다쳤을 때의 '공격자'(폭풍처럼 방탄을 무시한다) */
  G.FALL = { name: '추락', isStorm: true, alive: true };
  const FALL_V = 12.6;                                        // 이보다 빠르게 땅에 닿으면 다친다(5.7 m쯤에서 뛰어내린 속도). 17 m가 넘으면 살아남기 어렵다
  function fallHurt(v, wet) {
    if (v < FALL_V || G.state !== 'play') return;
    let dmg = (v - FALL_V) * (6 + (v - FALL_V) * 0.55);
    if (wet) dmg *= 0.25;
    if (G.inVR) dmg *= 0.6;                                   // VR: 팔을 벌려야 활강이라 놓치기 쉬워 덜 다친다
    dmg = Math.round(G.pipe('fall', dmg, v));
    if (dmg < 1) return;
    G.audio.hurt(); G.feed('떨어져 다쳤다 · 체력 -' + Math.min(dmg, Math.ceil(P.hp)), 'dead');
    G.hurtPlayer(dmg, G.FALL, '추락');
  }

  /* 든 총의 무게가 걸음에 주는 배율. 무기 표에 heft가 있으면 그 값을, 없으면 종류로 어림한다 */
  const HEFT = { pistol: 1, smg: 1, rifle: 0.97, shotgun: 0.97, sniper: 0.94 };
  G.heft = function (id) {
    const W = G.WEAPONS[id];
    if (!W) return 1;
    if (W.heft) return W.heft;
    return HEFT[id] || (W.slot === 'melee' ? 1.04 : W.slot === 'side' ? 1 : W.mag >= 60 ? 0.89 : W.ammo === 'big' ? 0.94 : 0.97);
  };
  /* 땅 위(물속)에서 낼 수 있는 속력. PC는 자세·방향·무게·비탈까지, VR은 예전 그대로 */
  function maxSpeed(wx, wz, sprint, ny) {
    if (P.down) return 1.1;
    const K = (G.speedK ? G.speedK() : 1) * (P.healT > 0 ? 0.5 : 1);
    if (G.inVR) return (sprint ? C.RUN : C.WALK) * K * (P.crouch ? 0.6 : 1) * (ny < -0.3 ? 0.45 : 1);
    if (P.slideT > 0) return P.slideV;
    if (P.swim) return (sprint ? 2.7 : 1.9) * K;
    let v = P.prone ? 0.95 : P.crouch ? C.WALK * (sprint ? 0.78 : 0.6) : sprint ? C.RUN : C.WALK;
    if (P.eyeK < 1 && (P.eyeA < 0.66 || P.eyeB < 0.66)) v = Math.min(v, 0.7);          // 엎드리고 일어나는 동안에는 거의 못 움직인다
    const l = Math.hypot(wx, wz);
    if (l > 0.05) {
      const c = (wx * P.fx + wz * P.fz) / l;
      v *= c < -0.3 ? 0.78 : c < 0.3 ? 0.92 : 1;              // 뒷걸음과 옆걸음은 조금 느리다
      const g = (G.floorAt(P.bx + (wx / l) * 0.8, P.bz + (wz / l) * 0.8) - ny) / 0.8;
      if (ny > 0.05 && g > 0.25 && g < 6) v *= 1 - 0.5 * Math.min(1, (g - 0.25) / 1.1);      // 가파른 오르막
    }
    if (ny < -0.25) v *= 1 - 0.5 * Math.min(1, (-0.25 - ny) / 0.9);                       // 깊이 잠길수록 물이 다리를 붙잡는다
    return v * K * G.heft(P.weapons[P.cur]) * (1 - 0.4 * (P.ads || 0)) * (1 - 0.45 * P.landK);
  }
  const stepEv = { run: false, stance: 'stand', left: false, x: 0, z: 0 };
  /* 걸음: 걸어간 거리로 좌우 번갈아 내디딘다. 발자국·발소리·화면의 오르내림(desk.js)이 모두 이 박자를 따른다 */
  function stride(dt) {
    if (P.speed < 0.45) P.stepAcc = P.stepK = 0;
    if (P.air || P.vehicle || G.mantle.on || P.speed < 0.45 || P.slideT > 0) return;
    const run = P.speed > 4.4, len = P.swim ? 1.5 : P.prone ? 0.6 : P.crouch ? 0.88 : run ? 1.85 : 1.22;
    P.stepAcc = (P.stepAcc || 0) + P.speed * dt; P.stepK = Math.min(1, P.stepAcc / len);
    if (P.stepAcc < len) return;
    P.stepAcc = 0; P.stepL = !P.stepL;
    if (G.state !== 'play' && G.state !== 'room') return;
    if (P.swim) { if (G.audio.swim) G.audio.swim(); if (G.dust) G.dust(P.hx + P.fx * 0.7, 0.05, P.hz + P.fz * 0.7, 0.92, 0.95, 0.96, 0.5, 0.6, 0.4); return; }
    stepEv.run = run; stepEv.stance = P.stance; stepEv.left = P.stepL; stepEv.x = P.bx; stepEv.z = P.bz;
    G.emit('step', stepEv);
    if (G.audio.step) G.audio.step(G.surfaceAt ? G.surfaceAt(P.bx, P.y, P.bz) : P.y > G.SHIP.y - 2 ? 'metal' : 'grass', run, 0, 0);
    if (G.inVR || P.prone || !G.footprint) return;            // VR에서는 내 몸의 걸음이 발자국을 찍는다
    const yaw = P.fx || P.fz ? Math.atan2(P.fx, P.fz) : Math.atan2(P.vx, P.vz), side = P.stepL ? 0.11 : -0.11;     // 자국은 몸이 보는 쪽으로
    G.footprint(P.bx + Math.cos(yaw) * side, P.bz - Math.sin(yaw) * side, yaw, P.stepL);
  }
  /* 뛰어오르기(PC). 달리던 기세가 조금 실리고, 잇따라 뛰면 점점 낮아진다. 뛰었으면 true */
  G.jump = function () {
    if (P.air || P.swim || P.down || P.vehicle || G.mantle.on || G.now - (P.landAt || -9) < 0.09) return false;
    const r = Math.min(1, P.speed / C.RUN), again = G.now - P.jumpAt < 1.15 ? 0.84 : 1;
    P.vy = (5.25 + 0.3 * r) * again; P.vx *= 1 + 0.07 * r * again; P.vz *= 1 + 0.07 * r * again;
    P.air = true; P.jumpAt = G.now;
    if (P.slideT > 0) { P.slideT = 0; P.slideEnd = G.now; }
    G.audio.foot(P.y > G.SHIP.y - 2);
    return true;
  };
  /* 엎드린 몸: 머리 뒤로 1 m 남짓 뻗은 다리가 벽에 걸리면 몸을 앞으로 민다(계단을 기어 내려갈 때 위 칸에 걸리지 않게 뒤로 갈수록 높이 본다). p는 머리가 있을 자리 */
  const leg = { x: 0, z: 0 };
  function pushLegs(p, ny) {
    let hit = false;
    for (let i = 1; i <= 2; i++) {
      const sx = (leg.x = p.x - P.fx * 0.5 * i), sz = (leg.z = p.z - P.fz * 0.5 * i);
      if (G.pushOut(leg, ny + 0.1 + 0.3 * i, 0.24)) { p.x += leg.x - sx; p.z += leg.z - sz; hit = true; }
    }
    if (hit) G.pushOut(p, ny, 0.3);
    return hit;
  }
  /* 지금 자리에서 엎드릴 수 있는가: 다리를 뻗을 곳이 있고 물이 얕아야 한다 */
  G.canProne = function () {
    if (P.air || P.swim || P.down || P.vehicle || P.glide || G.mantle.on || P.y < -0.35) return false;
    leg.x = P.bx; leg.z = P.bz;
    const q = { x: P.bx, z: P.bz };
    for (let i = 0; i < 4; i++) if (!pushLegs(q, P.y)) break;
    return !pushLegs(q, P.y) && Math.hypot(q.x - P.bx, q.z - P.bz) < 1.1;
  };

  /* 떠오르는 몸의 머리가 천장에 닿으면 거기서 멈춘다. 이것이 없으면 몸통이 위층 바닥판에 파묻혀 벽 너머로 밀려난다. y: 갈 높이, y0: 지금 높이.
     벽을 타고 오를 때(climb)는 처마 밑을 비켜 나가야 하므로, 밀려날 자리가 가깝고 그 사이에 벽이 없으면 막지 않는다 */
  const hs = { x: 0, z: 0 };
  function headStop(x, z, y0, y, climb) {
    const top = Math.max(y0, G.ceilAt(x, z, y0) - 1.72);
    if (y <= top) return y;
    if (climb) {
      hs.x = x; hs.z = z; G.pushOut(hs, y0 + 0.2, 0.3);
      const dx = hs.x - x, dz = hs.z - z, l = Math.hypot(dx, dz);
      if (l < 1e-3) return y;                                // 아직 머리가 걸리지 않는다
      if (l < 0.95 && G.ceilAt(hs.x, hs.z, y0) > top + 1.8) {
        let open = true;
        for (let h = 0.3; h < 1.7 && open; h += 0.42) if (G.rayBoxes(x, y0 + h, z, dx / l || 1e-6, 1e-6, dz / l || 1e-6, l + 0.25) < l + 0.24) open = false;
        if (open) return y;
      }
    }
    if (P.vy > 0) P.vy = 0;
    return top;
  }
  /* wx,wz: 가고 싶은 방향(월드 좌표, 크기 0~1). pull: 벽을 붙잡고 당긴 만큼의 이동 {x,y,z}, 없으면 null */
  G.movePlayer = function (dt, wx, wz, sprint, pull) {
    P.sprint = !!sprint && !P.down;                         // 달리려는가(heal.js가 치료를 끊을 때 본다)
    if (G.mantle.on) { G.stepMantle(dt); return; }            // 턱을 짚고 넘는 중에는 그 동작이 몸을 옮긴다
    /* 프레임이 길면 한 번에 옮기는 거리가 벽 두께를 넘어 벽과 지붕을 뚫는다: 한 걸음이 STEP을 넘지 않게 나눠 옮긴다(보통 걸음은 한 번이면 된다) */
    const far = pull ? Math.max(Math.hypot(pull.x, pull.z), Math.abs(pull.y)) : Math.max(Math.hypot(P.vx, P.vz), P.air ? Math.abs(P.vy) : 0) * dt, n = far > STEP ? Math.min(12, Math.ceil(far / STEP)) : 1;
    if (n < 2) { moveStep(dt, wx, wz, sprint, pull); return; }
    if (pull) { part.x = pull.x / n; part.y = pull.y / n; part.z = pull.z / n; pull = part; }
    for (let i = 0; i < n; i++) moveStep(dt / n, wx, wz, sprint, pull);
  };
  const STEP = 0.2, part = { x: 0, y: 0, z: 0 };
  function moveStep(dt, wx, wz, sprint, pull) {
    const rig = G.rig;
    const pc = !G.inVR;
    let ny = rig.position.y;
    if (pull) {                                             // 오르기: 붙잡은 손을 당긴 만큼 몸이 움직인다. 놓으면 그 속도로 튕겨 나간다
      P.vx = G.clamp(pull.x / dt, -7, 7); P.vy = G.clamp(pull.y / dt, -7, 7); P.vz = G.clamp(pull.z / dt, -7, 7);
      tmp.x = P.bx + pull.x; tmp.z = P.bz + pull.z; ny += pull.y; P.glide = false;
    } else {
      const ly = G.lookY || 0, jet = P.thrust && P.fuel > 0 && P.healT <= 0 && !P.down;
      if (jet) {                                            // 추진 배낭: 연료를 태워 떠오른다
        P.fuel = Math.max(0, P.fuel - 22 * dt);
        if (!P.air) { P.air = true; P.vy = Math.max(P.vy, 2.5); }
      } else if (!P.air) P.fuel = Math.min(100, P.fuel + 40 * dt);   // 땅에 서면 2.5초 만에 다시 찬다
      P.jet = jet;
      if (P.glide) {
        const k = 1 - Math.exp(-3 * dt), ctl = G.clamp(P.fDive || 0, -1, 1), brake = Math.max(0, -ctl);
        if (jet) {                                          // 날기: 보는 쪽으로 날아간다. 앞으로 밀면 빨라지고 당기면 느려진다
          const h = Math.sqrt(Math.max(0, 1 - ly * ly)), sp = 13 * (1 + 0.35 * ctl);
          P.vx += (P.fx * h * sp - P.vx) * k; P.vz += (P.fz * h * sp - P.vz) * k; P.vy += (ly * sp + 1.5 - P.vy) * k;
        } else {                                            // 활강: 아래를 보거나 앞으로 밀면 급강하, 당기면 감속하며 천천히 내려간다
          const dive = G.clamp(Math.max(0, -ly) + Math.max(0, ctl) * 0.6, 0, 1.3), sp = (9.5 + dive * 5) * (1 - 0.45 * brake);
          P.vx += (P.fx * sp - P.vx) * k; P.vz += (P.fz * sp - P.vz) * k;
          P.vy += (((P.deploy ? -5.5 : -2.6) - dive * 11) * (1 - 0.5 * brake) - P.vy) * k;
        }
      } else {
        const maxS = jet ? 8 : maxSpeed(wx, wz, sprint, ny);                      // 기절하면 기어서만 움직인다
        const k = 1 - Math.exp(-(P.air ? (jet ? 3 : 1.2) : P.swim ? 2.4 : pc ? 13 : 10) * dt);
        let ax = (wx * maxS - P.vx) * k, az = (wz * maxS - P.vz) * k;
        if (pc && !P.air && !P.swim && !(P.slideT > 0)) {     // 몸무게: 한 번에 낼 수 있는 가속에 한계가 있다. 출발은 빠르게, 달리기로 올라설 때는 차츰, 멈출 때는 반 걸음 미끄러지듯
          const sp = Math.hypot(P.vx, P.vz), up = wx * wx + wz * wz > 0.01 && P.vx * wx + P.vz * wz > -0.1, lim = (up ? (sp > C.WALK * 0.95 ? 11 : 27) * G.heft(P.weapons[P.cur]) : 30) * dt, a = Math.hypot(ax, az);
          if (a > lim) { ax *= lim / a; az *= lim / a; }
        }
        P.vx += ax; P.vz += az;
        if (P.air) P.vy = jet ? Math.min(8, P.vy + 16 * dt) : Math.max(-22, P.vy - 14 * dt);
      }
      tmp.x = P.bx + P.vx * dt; tmp.z = P.bz + P.vz * dt;
      if (P.air) ny += P.vy * dt;
      else if (!P.swim) G.steepStep(P.bx, P.bz, tmp, ny, dt);        // 벼랑은 딛고 오르지 못한다
    }
    if (ny > rig.position.y) ny = headStop(P.bx, P.bz, rig.position.y, ny, !!pull);
    G.pushOut(tmp, ny, 0.3);
    if (pc && P.prone) pushLegs(tmp, ny);
    let ground;
    if (pc) {
      const D = P.air ? null : G.deckOver(tmp.x, tmp.z, ny);
      if (D) {                                              // 부두 밑: 머리가 걸릴 만큼 낮아지는 쪽으로는 못 간다
        const D0 = G.deckOver(P.bx, P.bz, ny), room = D.y - Math.max(G.heightAt(tmp.x, tmp.z), G.SWIM_Y), room0 = D0 ? D0.y - Math.max(G.heightAt(P.bx, P.bz), G.SWIM_Y) : 99;
        if (room < P.eye + 0.14 && room < room0 - 1e-4) { tmp.x = P.bx; tmp.z = P.bz; P.vx = P.vz = 0; }
      }
      ground = G.standAt(tmp.x, tmp.z, ny, P.down ? -0.3 : G.SWIM_Y);
      const deep = !P.down && ground <= G.SWIM_Y + 0.01;
      if (deep && !P.air) { ny += (G.SWIM_Y + Math.sin(G.now * 1.7) * 0.035 - ny) * (1 - Math.exp(-5 * dt)); ground = ny; }     // 물결을 타고 천천히 오르내린다
      P.swim = deep && !P.air;
    } else { ground = G.standAt(tmp.x, tmp.z, ny); P.swim = !P.air && ground < -0.85 && G.floorAt(tmp.x, tmp.z) < -1.3; }
    if (ground > ny + 0.06 && G.ceilAt(tmp.x, tmp.z, ny) - ground < 1.62) {               // 디디고 올라서면 머리가 천장에 박힐 자리(천장 낮은 방의 장롱 위)로는 못 간다
      tmp.x = P.bx; tmp.z = P.bz; P.vx = P.vz = 0;
      ground = pc ? G.standAt(tmp.x, tmp.z, ny, G.SWIM_Y) : G.standAt(tmp.x, tmp.z, ny);
      if (ground > ny + 0.06 && G.ceilAt(tmp.x, tmp.z, ny) - ground < 1.62) ground = ny;
    }
    if (pull) { if (ny < ground) ny = ground; P.air = true; }
    else if (P.air) {
      if (ny <= ground) {                                   // 착지
        const v = -P.vy, wet = ground <= -0.7, soft = P.glide || P.deploy;
        P.landAt = G.now;
        P.landK = wet ? 0.1 : Math.min(1, Math.max(0, v - 3) / 12);  // 착지 충격(빨리 떨어질수록 무릎이 깊이 굽는다)
        if (wet && v > 3 && G.splash) { for (let i = 0; i < 3; i++) G.splash(P.hx + (Math.random() - 0.5) * 0.9, P.hz + (Math.random() - 0.5) * 0.9); }
        if (P.landK > 0.12 && !G.inVR && G.state !== 'title') { if (G.audio.land) G.audio.land(P.landK); else G.audio.foot(P.y > G.SHIP.y - 2); }
        if (P.landK > 0.15 && G.dust && G.state === 'play') {  // 세게 내려앉으면 발밑에서 흙먼지가 둥글게 퍼진다
          const g3 = G.groundRGB(P.hx, P.hz, ground, 0);
          for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832 + Math.random() * 0.5; G.dust(P.hx + Math.cos(a) * 0.7, ground + 0.15, P.hz + Math.sin(a) * 0.7, 0.66 + g3[0] * 0.2, 0.58 + g3[1] * 0.15, 0.46 + g3[2] * 0.12, 0.9 + P.landK * 0.9, 0.8 + Math.random() * 0.4, 0.25); }
        }
        ny = ground; P.air = P.glide = P.deploy = false; P.vy = 0;
        if (wet && pc && ground <= G.SWIM_Y + 0.01) P.swim = true;
        if (G.haptic) { G.haptic('left', 0.6, 60); G.haptic('right', 0.6, 60); }
        if (!soft) fallHurt(v, wet);
      }
    } else if (ny - ground > 0.6) { P.air = true; P.vy = 0; }   // 발밑이 꺼졌다
    else ny += (ground - ny) * (1 - Math.exp(-14 * dt));
    const mx = tmp.x - P.bx, mz = tmp.z - P.bz;
    rig.position.x += mx; rig.position.z += mz;
    P.hy += ny - rig.position.y; rig.position.y = ny;
    P.hx = P.x = P.hx + mx; P.hz = P.z = P.hz + mz; P.bx = tmp.x; P.bz = tmp.z; P.y = ny; P.speed = Math.hypot(P.vx, P.vz);
    stride(dt);
  }

  /* 한 프레임에 0.3 m 넘게 움직이면(프레임이 길어졌거나 빠르게 날 때) 잘게 나눠 옮긴다: 벽과 지붕을 뚫고 지나가지 않게 */
  const whole = G.movePlayer;
  G.movePlayer = function (dt, wx, wz, sprint, pull) {
    const n = pull || G.mantle.on ? 1 : Math.min(12, Math.ceil(Math.max(Math.hypot(P.vx, P.vz), P.air ? Math.abs(P.vy) : 0) * dt / 0.3));
    if (n < 2) return whole(dt, wx, wz, sprint, pull);
    for (let i = 0; i < n; i++) whole(dt / n, wx, wz, sprint, null);
  };

  G.setWeapon = function (i) {
    P.cur = (i + P.weapons.length) % P.weapons.length; P.reloadT = 0; P.fireCd = 0.25;
    if (G.showGun) G.showGun(P.weapons[P.cur]);
    G.audio.reload(true);
  };
  G.swapWeapon = function (d) { if (P.weapons.length > 1 && P.healT <= 0 && !P.down) G.setWeapon(P.cur + (d < 0 ? -1 : 1)); };      // d가 음수면 앞 무기
  G.reload = function () {
    const id = P.weapons[P.cur], W = G.wstat(id);           // 부착물까지 셈한 탄창 크기
    if (P.down || P.reloadT > 0 || P.healT > 0 || P.mags[id] >= W.mag || P.ammo <= 0) return;
    P.reloadT = P.reloadMax = W.reload; G.audio.reload(false);
  };
  G.useMed = function () {
    if (!P.alive || P.down || P.healT > 0 || P.meds <= 0 || P.hp >= 100) return;
    P.healT = 2.5; P.reloadT = 0; G.audio.heal(); G.feed('치료 중…', 'pick');
  };
  /* 소리의 좌우: 내 오른쪽이면 +1 */
  G.panTo = function (x, z) { const dx = x - P.hx, dz = z - P.hz, l = Math.hypot(dx, dz) || 1; return (dx * -P.fz + dz * P.fx) / l; };

  G.updatePlayer = function (dt) {
    if (P.fireCd > 0) P.fireCd -= dt;
    if (P.hurtT > 0) P.hurtT -= dt;
    if (P.hurtDirT > 0) P.hurtDirT -= dt;
    if (G.hitMarkT > 0) G.hitMarkT -= dt;
    if (G.killMarkT > 0) G.killMarkT -= dt;
    if (P.reloadT > 0 && (P.reloadT -= dt) <= 0) {
      const id = P.weapons[P.cur], n = Math.max(0, Math.min(G.wstat(id).mag - P.mags[id], P.ammo));
      P.mags[id] += n; P.ammo -= n; G.audio.reload(true);
    }
    if (G.healTick) G.healTick(dt);                             // 회복 물품은 heal.js
    else if (P.healT > 0 && (P.healT -= dt) <= 0) { P.meds--; P.hp = Math.min(100, P.hp + 60); G.feed('체력 +60', 'pick'); }
    G.fireTick(dt);                                             // 사격은 shoot.js
    P.trigPrev = P.trig;
    if (P.jet && Math.random() < 0.6) G.puff(P.hx, P.y + 0.5, P.hz, 1, 0.62, 0.22, 2, 1.2);     // 추진 불꽃
  };
})();
