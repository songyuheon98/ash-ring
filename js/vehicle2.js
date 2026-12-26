/* 잿빛 고리 · vehicle2 — 탈것(2/3): 주행 계산, 타고 내리기, 자리 바꾸기, 운전 시점(일인칭·뒤에서 보기) */
(function () {
  'use strict';
  const G = window.G, tmp = { x: 0, z: 0 }, GRAV = 9.8;
  const pl = () => G.player;
  const VEH = (G.VEHBY = { name: '차량', isVeh: true });       // 차에 치이거나 차 안에서 부딪혔을 때의 상대

  /* 땅의 접지와 속력 배율: 길이 가장 좋고 풀밭·모래·젖은 땅 순으로 미끄럽다 */
  const SF = { mu: 1, top: 1, off: 0 };
  function surface(v) {
    const h = G.heightAt(v.x, v.z), road = v.y > h + 0.35 ? 1 : G.pathK ? G.pathK(v.x, v.z) : 0, sand = h < 1.6 ? G.clamp((1.6 - h) / 0.7, 0, 1) : 0, wet = G.wetK && G.wetK.value > 0 ? 0.86 : 1;
    SF.off = 1 - road; SF.mu = (0.86 + 0.14 * road - 0.12 * sand) * wet; SF.top = 0.86 + 0.14 * road - 0.1 * sand;
    return SF;
  }

  /* 다른 차와 부딪힘: 두 차를 원 서너 개로 보고 밀어낸다. 내가 굴리는 차만 옮기고, 빈 차는 충격을 나눠 받아 밀린다 */
  function carHit(v, sn, cs) {
    for (const o of G.vehicles) {
      if (o === v) continue;
      const dx = o.x - v.x, dz = o.z - v.z, R = v.K.half + o.K.half + 0.4;
      if (dx * dx + dz * dz > R * R || Math.abs(o.y - v.y) > 1.6) continue;
      const os = Math.sin(o.yaw), oc = Math.cos(o.yaw);
      let bx = 0, bz = 0, bd = 0, at = 0;
      for (const a of v.K.circ) for (const c of o.K.circ) {
        const ex = v.x + sn * a - (o.x + os * c), ez = v.z + cs * a - (o.z + oc * c), d = Math.hypot(ex, ez) || 0.01, pen = v.K.cr + o.K.cr - d;
        if (pen > bd) { bd = pen; bx = ex / d; bz = ez / d; at = a; }
      }
      if (!bd) continue;
      const free = !o.driver && !o.remote, share = free ? o.K.mass / (o.K.mass + v.K.mass) : 1;
      v.x += bx * bd * share; v.z += bz * bd * share;
      if (free) { o.x -= bx * bd * (1 - share); o.z -= bz * bd * (1 - share); }
      const vx = sn * v.speed + cs * v.lat - (os * o.speed + oc * o.lat), vz = cs * v.speed - sn * v.lat - (oc * o.speed - os * o.lat), vn = vx * bx + vz * bz;
      if (vn >= 0) continue;
      const j = -vn * 1.25;
      push(v, bx * j * share, bz * j * share, at, sn, cs);
      if (free) { push(o, -bx * j * (1 - share), -bz * j * (1 - share), 0, os, oc); o.stopT = 0; if (v.driver === pl()) o.ownT = G.now; }      // 내가 민 차는 멎을 때까지 내가 맡는다(멀티플레이)
      crash(v, -vn * (free ? 0.75 : 1), o);
      if (-vn > 5 && (!G.vehOwn || G.vehOwn(v))) G.hurtVehicle(o, (-vn - 4) * 13 * v.K.mass, v.driver && v.driver !== o.driver ? v.driver : null);
    }
  }
  /* 세계 방향의 속도 변화를 차의 앞뒤·좌우 속도로 바꿔 넣고, 부딪힌 자리에 따라 차를 돌린다 */
  function push(v, ix, iz, at, sn, cs) {
    const a = ix * sn + iz * cs, b = ix * cs - iz * sn;
    v.speed += a; v.lat += b; v.rv = G.clamp(v.rv + (b * at * 0.35) / (v.K.L * 0.7), -4, 4);
  }
  /* 부딪힌 충격(im: 면에 수직으로 부딪힌 속력 m/s): 소리, 차의 피해, 탄 사람의 피해 */
  function crash(v, im, what) {
    if (im < 2.2 || G.now - (v.crashAt || -9) < 0.22) return;
    v.crashAt = G.now;
    const d = Math.hypot(v.x - pl().hx, v.z - pl().hz), K = v.K;
    v.bpv += im * 0.12 * (v.speed >= 0 ? -1 : 1); v.brv += (Math.random() - 0.5) * im * 0.12;
    if (G.vehSnd) G.vehSnd('crash', d, G.panTo(v.x, v.z), Math.min(1, im / 16));
    if (G.vehSparks && im > 5) G.vehSparks(v, im);
    if (v.remote) return;
    if (!G.vehOwn || G.vehOwn(v)) { if (im > 5) G.hurtVehicle(v, Math.pow(im - 4.5, 1.35) * 9, null); }
    const mine = pl().vehicle === v;
    if (mine && G.haptic) { const k = G.clamp(im / 14, 0.25, 1); G.haptic('left', k, 90); G.haptic('right', k, 90); }
    if (mine && !G.inVR && G.shake) G.shake(Math.min(0.7, im * 0.035));
    if (im > 11.5) G.vehOccupants(v, (im - 11) * (K.wx ? 4.2 : 7), VEH, '차량 충돌');
  }
  G.vehCrash = crash;

  /* 굴러가는 한 프레임. thr 가속(-1 후진 ~ 1 전진), steerIn 조향(+1 왼쪽), hand 손브레이크. parked면 비탈에서도 굴러가지 않는다 */
  function drive(v, dt, thr, steerIn, parked, hand) {
    const K = v.K, S = surface(v), flats = (v.tires & 1) + ((v.tires >> 1) & 1) + ((v.tires >> 2) & 1) + ((v.tires >> 3) & 1);
    if (v.fuel <= 0 || v.dead) thr = 0;
    const u0 = v.speed, au = Math.abs(u0), mu = S.mu * K.grip * (1 - 0.1 * flats), top = K.top * S.top * (1 - 0.13 * flats) * (v.hp < 0.3 ? 0.8 : 1);
    v.thr = thr; v.hand = !!hand; v.braking = hand || (thr !== 0 && thr * u0 < -0.6);
    /* 조향: 빠를수록 핸들이 덜 꺾인다(바퀴가 버틸 수 있는 만큼보다 조금 더: 끝까지 꺾으면 살짝 미끄러진다) */
    const most = Math.min(K.steer, Math.atan((1.18 * mu * GRAV * K.L) / Math.max(1, u0 * u0))) * (hand && au > 4 ? 1.5 : 1);
    v.steer += (G.clamp(steerIn, -1, 1) * Math.min(K.steer, most) - v.steer) * (1 - Math.exp(-(steerIn ? 6 : 9) * dt));
    if (!v.air) {
      let acc = 0;
      if (thr) acc = thr * u0 < 0 ? thr * K.brake * Math.min(1, mu) : thr > 0 ? thr * K.eng * Math.max(0, 1 - Math.pow(au / top, 2.2)) * (0.75 + 0.25 * S.mu) : thr * K.eng * 0.7 * Math.max(0, 1 - au / 7.5);
      const drag = (thr && thr * u0 >= 0 ? 0.15 : parked ? 4 : 0.9 + au * 0.045) + (au > top ? (au - top) * 1.2 : 0) + (hand ? 5.5 * mu : 0) + flats * 0.3;
      if (!parked) acc -= GRAV * Math.sin(v.pitch) * 0.9;     // 오르막에서는 느려진다
      v.speed += acc * dt;
      const dec = Math.min(Math.abs(v.speed), drag * dt); v.speed -= Math.sign(v.speed) * dec;
      if (!thr && Math.abs(v.speed) < 0.3 && (parked || hand || Math.abs(v.pitch) < 0.12)) v.speed = 0;
      /* 도는 속도: 앞바퀴 각을 따라가되 접지가 버티는 만큼만. 손브레이크를 당기면 뒤가 돌아 나간다 */
      const want = (v.speed / K.L) * Math.tan(v.steer) * (hand && au > 5 ? 1.55 : 1);
      v.rv += (want - v.rv) * (1 - Math.exp(-(hand ? 3.2 : 8.5) * dt));
      const w = v.rv * dt, u = v.speed;
      v.speed += v.lat * w; v.lat -= u * w;                   // 차가 돌아도 몸은 가던 쪽으로 간다 → 옆으로 미끄러지는 속도
      const gr = mu * GRAV * (hand ? 0.42 : 1) * dt, sl = Math.min(Math.abs(v.lat), gr);
      v.lat -= Math.sign(v.lat) * sl;
      v.slip = Math.abs(v.lat) + (hand && au > 3 ? 1.5 : 0) + (thr > 0.8 && au < 5 && K.eng > 9 ? 1 : 0);
    } else { v.rv *= 1 - 0.6 * dt; v.slip = 0; }
    v.yaw += v.rv * dt;

    /* 앞으로 간다. 물이 깊어지면 느려지다가 멈춘다 */
    const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), px = v.x, pz = v.z;
    v.x += (sn * v.speed + cs * v.lat) * dt; v.z += (cs * v.speed - sn * v.lat) * dt;
    const ds = v.speed >= 0 ? K.half * 0.8 : -K.half * 0.8, fh = G.vehFloor(v.x + sn * ds, v.z + cs * ds, v.y);
    if (fh < -0.05 && !v.air) {
      v.speed *= Math.exp(-(1.2 + Math.max(0, -fh) * 5) * dt);
      if (fh < -0.72 && fh < G.vehFloor(v.x, v.z, v.y)) { v.x = px; v.z = pz; v.speed *= -0.1; v.lat = 0; }
      if (au > 3 && v.near && G.vehSplash) G.vehSplash(v, dt);
    }
    /* 벽·나무·담: 원 두셋으로 부딪힘을 본다. 스치면 미끄러지고, 정면이면 멎는다. 다른 차의 네모난 자리는 잠시 치우고 따로 셈한다 */
    for (const o of G.vehicles) { const b = o.box; if (b.y0 > -900 && Math.abs(o.x - v.x) < 9 && Math.abs(o.z - v.z) < 9) { b.s0 = b.y0; b.s1 = b.y1; b.y0 = b.y1 = -999; b.off = true; } }
    for (const at of K.circ) {
      tmp.x = v.x + sn * at; tmp.z = v.z + cs * at;
      const ox = tmp.x, oz = tmp.z;
      if (!G.pushOut(tmp, v.y - 0.12, K.cr * 0.96)) continue;
      let nx = tmp.x - ox, nz = tmp.z - oz;
      const l = Math.hypot(nx, nz);
      if (l < 1e-5) continue;
      v.x += nx; v.z += nz; nx /= l; nz /= l;
      const vx = sn * v.speed + cs * v.lat, vz = cs * v.speed - sn * v.lat, vn = vx * nx + vz * nz;
      if (vn >= 0) continue;
      push(v, -nx * vn * 1.18, -nz * vn * 1.18, at, sn, cs);
      const tv = Math.abs(vx * -nz + vz * nx); v.speed *= 1 - Math.min(0.5, (0.02 * -vn) / (1 + tv * 0.05));    // 벽에 긁히는 만큼 느려진다
      crash(v, -vn, null);
    }
    for (const o of G.vehicles) { const b = o.box; if (b.off) { b.y0 = b.s0; b.y1 = b.s1; b.off = false; } }
    carHit(v, sn, cs);

    /* 위아래: 땅을 따라가다가, 땅이 먼저 꺼지면 떠오른다. 내려앉을 때 용수철이 눌린다 */
    const gy = Math.max(G.vehGround(v, dt), -0.75), k = 1 - Math.exp(-11 * dt);
    if (v.air) {
      v.vy -= 13 * dt; v.y += v.vy * dt;
      v.pitch += (Math.atan2(v.vy, Math.max(6, Math.abs(v.speed))) * 0.55 * Math.sign(v.speed || 1) - v.pitch) * (1 - Math.exp(-1.6 * dt)); v.roll += (v.gr * 0.4 - v.roll) * (1 - Math.exp(-1.2 * dt));
      if (v.y <= gy) {
        const im = Math.max(0, -v.vy + Math.sin(v.gp) * v.speed);
        v.y = gy; v.air = false; v.vy = 0; v.hvv -= Math.min(4.5, im * 0.5);
        if (im > 3 && v.near && G.vehLand) G.vehLand(v, im);
        if (im > 9 && !v.remote && !v.dead && (!G.vehOwn || G.vehOwn(v))) { G.hurtVehicle(v, ((im - 8) * 26) / (0.6 + 0.5 * (K.soft || 0.5)), null); if (im > 13) G.vehOccupants(v, (im - 13) * 5, VEH, '차량 추락'); }
      }
    } else {
      const next = v.y + v.vy * dt;
      if ((next - gy > 0.03 && v.vy > 1.3 && au > 7) || v.y - gy > 0.5) { v.air = true; v.y = Math.max(next, gy); }
      else { const y1 = v.y + (gy - v.y) * (1 - Math.exp(-24 * dt)); v.vy += (G.clamp((y1 - v.y) / dt, -8, 8) - v.vy) * Math.min(1, dt * 14); v.y = y1; }
      v.pitch += (v.gp - v.pitch) * k; v.roll += (v.gr - v.roll) * k;
    }
    /* 용수철 위의 차체: 밟으면 뒤로 앉고, 제동하면 앞으로 쏠리고, 돌면 바깥으로 기운다(오토바이는 안으로 눕는다). 많이 기울어도 넘어지지 않고 되돌아온다 */
    const h = Math.min(dt, 0.034), ac = G.clamp((v.speed - u0) / dt, -16, 12), la = v.speed * v.rv, rough = v.air ? 0 : S.off * Math.min(1, au / 14);
    const tp = ac * 0.0065 * (K.soft || 0.5), tr = K.wx ? G.clamp(la * 0.0105 * K.soft, -0.2, 0.2) : G.clamp(-Math.atan(la / GRAV) * 0.95 - v.steer * 0.12 * Math.min(1, au / 3), -0.75, 0.75) + (au < 1.2 && !v.driver ? 0.16 : 0);
    v.bpv += ((tp - v.bp) * 95 - v.bpv * 10) * h; v.bp = G.clamp(v.bp + v.bpv * h, -0.3, 0.3);
    v.brv += ((tr - v.br) * (K.wx ? 85 : 60) - v.brv * (K.wx ? 9 : 13)) * h; v.br = G.clamp(v.br + v.brv * h, -0.8, 0.8);
    v.hvv += (-v.hv * 150 - v.hvv * 13 + (Math.sin(v.x * 2.1) + Math.sin(v.z * 2.7)) * 5 * rough) * h; v.hv = G.clamp(v.hv + v.hvv * h, -0.16, 0.12);
    if (thr) v.fuel = Math.max(0, v.fuel - (dt * (0.25 + 0.75 * Math.abs(thr))) / K.tank);
    if (au > 4.5 && G.vehRunOver) G.vehRunOver(v, sn, cs);
  }
  G.vehStep = function (v, dt, thr, steerIn, parked, hand) { drive(v, dt, thr, steerIn, parked, hand); G.placeVehicle(v, dt, true); };

  /* ---- 자리 ---- */
  const seatXZ = (v, i, o) => { const s = v.K.seats[i], sn = Math.sin(v.yaw), cs = Math.cos(v.yaw); o.x = v.x + cs * s[0] + sn * s[2]; o.z = v.z - sn * s[0] + cs * s[2]; return s; };
  G.vehSeatPos = seatXZ;
  const SP = { x: 0, z: 0 };
  /* 내 자리에 몸(카메라)을 붙이고, 차가 도는 만큼 시야도 돌린다. VR에서는 차체의 흔들림을 시야에 옮기지 않는다(멀미) */
  function seat(v) {
    const Q = pl(), rig = G.rig, o = Q.seatOff || (Q.seatOff = { x: 0, y: 0, z: 0 }), s = seatXZ(v, Q.vehSeat || 0, SP);
    rig.rotation.y += v.yaw - v.py; v.py = v.yaw;
    const c = Math.cos(rig.rotation.y), n = Math.sin(rig.rotation.y);
    Q.vehY = Q.vehY === undefined || Math.abs(Q.vehY - v.y) > 1 ? v.y : Q.vehY + (v.y - Q.vehY) * 0.5;      // 작은 요철은 눈에 덜 전한다
    if (s[4] && !G.inVR) { SP.x += Math.sin(v.yaw) * s[4]; SP.z += Math.cos(v.yaw) * s[4]; }      // 오토바이: 손잡이가 화면에 들어오게 조금 뒤에서 본다
    rig.position.set(SP.x - (o.x * c + o.z * n), Q.vehY + s[1] - (G.inVR ? o.y : G.camera.position.y), SP.z - (-o.x * n + o.z * c));
    rig.updateMatrixWorld(true);
  }

  const open = (v) => { for (let i = 1; i < v.K.seats.length; i++) if (!v.seats[i] || v.seats[i] === 1) return i; return -1; };
  G.nearVehicle = function () {
    const Q = pl();
    let best = null, bd = 1e9;
    for (const v of G.vehicles) {
      if (v.dead || (v.driver && !(G.mate(v.driver, Q) && open(v) > 0))) continue;
      const r = v.K.half + 1.5, d2 = (v.x - Q.hx) * (v.x - Q.hx) + (v.z - Q.hz) * (v.z - Q.hz);
      if (d2 < r * r && d2 < bd && Math.abs(v.y - Q.y) < 2) { bd = d2; best = v; }
    }
    return best;
  };

  function leaveSeat(v) {
    const Q = pl(), i = Q.vehSeat || 0;
    if (v.driver === Q) { v.driver = null; v.hand = false; v.thr = 0; v.ownT = G.now; v.stopT = 0; }
    if (i > 0 && v.seats[i] === Q) v.seats[i] = i === 3 ? 1 : null;
    if (G.vehSay) G.vehSay({ p: [v.id, i, 0] });
  }
  function takeSeat(v, i) {
    const Q = pl();
    Q.vehicle = v; Q.vehSeat = i; v.py = v.yaw;
    if (i === 0) { v.driver = Q; v.engine = true; } else v.seats[i] = Q;
    if (G.vehSay) G.vehSay({ p: [v.id, i, 1] });
  }
  /* 차에서 내린다. 달리는 중에 뛰어내리면 다친다 */
  function getOff(v) {
    const Q = pl(), s = v.K.seats[Q.vehSeat || 0], sp = Math.hypot(v.speed, v.lat), sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), pitch = G.camera.rotation.x, face = G.inVR ? v.yaw : Math.atan2(Q.fx, Q.fz);
    let q = null;
    camOff();
    for (const d of s[0] >= 0 ? [1, -1] : [-1, 1]) {          // 앉은 쪽 문, 막혀 있으면 반대쪽
      const w = v.K.wide + 0.75, x = v.x + cs * w * d + sn * s[2], z = v.z - sn * w * d + cs * s[2], c = { x: x, z: z };
      G.pushOut(c, v.y, 0.4);
      if (!q || Math.hypot(c.x - x, c.z - z) < 0.5) { const was = q; q = c; if (!was && Math.hypot(c.x - x, c.z - z) < 0.5) break; }
    }
    leaveSeat(v); Q.vehicle = null; Q.vehSeat = 0; Q.vehY = undefined;
    G.placeVehicle(v, 0.016, true);
    G.placePlayer(q.x, q.z, face, G.vehFloor(q.x, q.z, v.y + 0.5));
    if (!G.inVR) { G.camera.rotation.x = pitch; G.camera.updateMatrixWorld(true); G.syncPlayer(); }
    Q.vx = Q.vy = Q.vz = 0; Q.air = Q.y - G.heightAt(q.x, q.z) > 3 && Q.y > G.floorAt(q.x, q.z) + 0.6;
    if (sp > 7 && Q.alive && G.state === 'play') { Q.vx = sn * sp * 0.6; Q.vz = cs * sp * 0.6; G.hurtPlayer((sp - 6) * 3.2, VEH, '달리는 차에서 뛰어내림', 'limb', true); }
  }
  G.vehGetOff = getOff;

  /* 타기·내리기. 무언가 했으면 true */
  G.tryVehicle = function () {
    const Q = pl(), cam = G.camera;
    if (G.state !== 'play' || !Q.alive) return false;
    if (Q.vehicle) { getOff(Q.vehicle); return true; }
    const v = G.nearVehicle();
    if (!v || Q.air || Q.swim) return false;
    if (!v.driver) for (const s of v.seats) if (s && s !== 1 && s !== Q && !G.mate(s, Q)) return false;
    Q.seatOff = G.inVR ? { x: cam.position.x, y: cam.position.y, z: cam.position.z } : { x: 0, y: 0, z: 0 };
    takeSeat(v, v.driver ? open(v) : 0);
    Q.vx = Q.vy = Q.vz = 0; Q.air = Q.glide = Q.thrust = Q.jet = false; Q.slideT = 0; Q.vehY = undefined;
    if (!G.inVR) { G.rig.rotation.y = v.yaw + Math.PI; cam.rotation.x = -0.04; }                              // 앞을 보고 앉는다
    G.placeVehicle(v, 0.016, true); seat(v); G.syncPlayer();
    if (G.vehSnd) G.vehSnd('door', 0, 0, 1);
    G.feed(v.name + (Q.vehSeat ? ' 동승석에 탔다' : '에 탔다') + ' · 내리려면 ' + (G.inVR ? '총 든 손 스틱 누르기' : window.matchMedia && window.matchMedia('(pointer:coarse)').matches ? '차 단추' : kn('vehicle', 'G')), 'pick');
    if (v.fuel <= 0.02 && !v.can) G.feed('연료가 없다', 'pick');
    return true;
  };
  /* 자리 바꾸기: 다음 빈자리로. 운전석을 비우면 함께 탄 분대원 봇이 핸들을 잡는다. 운전석에 봇이 있으면 자리를 맞바꾼다 */
  G.vehSeatNext = function () {
    const Q = pl(), v = Q.vehicle;
    if (!v || !Q.alive || Q.down) return false;
    const n = v.K.seats.length, from = Q.vehSeat || 0;
    for (let k = 1; k < n; k++) {
      const i = (from + k) % n, who = i === 0 ? v.driver : v.seats[i];
      if (who && who !== 1 && !(i === 0 && who.isBot)) continue;
      leaveSeat(v);
      if (i === 0 && who && who.isBot) { who.wheel = null; v.seats[0] = 1; v.seats[from] = who; who.seat = from; }      // 봇과 맞바꾼다
      takeSeat(v, i); Q.vehY = undefined;
      if (from === 0 && G.vehBotWheel) for (let j = 1; j < v.seats.length; j++) { const b = v.seats[j]; if (b && b.isBot && G.vehBotWheel(b, v)) break; }
      seat(v); G.syncPlayer();
      if (G.vehSnd) G.vehSnd('door', 0, 0, 0.5);
      G.feed(i === 0 ? '운전석으로 옮겼다' : v.driver && v.driver.isBot ? '동승석으로 옮겼다 · ' + v.driver.name + ' 운전(핑을 찍으면 그리로 간다)' : '동승석으로 옮겼다', 'pick');
      return true;
    }
    G.feed('빈자리가 없다', 'pick');
    return false;
  };

  /* 타고 있는 동안의 한 프레임(desk.js·xr.js가 부른다). 대각선으로 누르면 0.7씩 들어오므로 1로 되돌린다 */
  G.driveUpdate = function (dt, thr, steerIn) {
    const Q = pl(), v = Q.vehicle;
    camOff(); Q.drvAt = G.now;
    if (v.driver === Q) {
      if (!G.inVR && Q.trig) { Q.trig = false; if (G.now - (v.gunAt || -9) > 6) { v.gunAt = G.now; G.feed('운전 중에는 두 손이 바쁘다 · ' + (v.K.seats.length > 1 ? (matchMedia('(pointer:coarse)').matches ? '자리 단추로' : G.josa(G.keyName('carSeat'), '로')) + ' 옆자리에 가면 쏠 수 있다' : '내려서 쏜다'), 'info'); } }
      v.engine = !v.dead;
      drive(v, dt, G.clamp(thr * 1.4142, -1, 1), G.clamp(steerIn * 1.4142, -1, 1), false, hbKey || !!G.handbrake);
      G.placeVehicle(v, dt, true);
      if (v.fuel <= 0 && Math.abs(v.speed) < 1 && !v.dead) refill(v, dt);
    }
    if (Q.vehicle !== v) return;                              // 부딪혀 쓰러졌거나 차가 터졌다
    seat(v); G.syncPlayer();
    Q.y = v.y; Q.speed = Math.abs(v.speed); Q.air = Q.glide = Q.jet = Q.swim = Q.prone = false; Q.crouch = false;
  };
  /* 연료가 떨어지면 차에 걸린 예비 연료통을 한 번 붓는다(멈춰 서서 4초) */
  function refill(v, dt) {
    if (!v.can) return;
    if (!v.fillT) G.feed('예비 연료통을 붓는 중…', 'pick');
    if ((v.fillT = (v.fillT || 0) + dt) > 4) { v.fillT = 0; v.can = false; G.addFuel(v, 0.35); G.feed('연료를 채웠다', 'pick'); }
  }
  G.addFuel = function (v, k) { if (!v || v.dead) return false; v.fuel = Math.min(1, v.fuel + k); return true; };

  /* ---- 화면(PC) ---- V: 운전석에서 보기 ↔ 뒤에서 보기. 그리기 직전에 카메라를 옮겨 두었다가 다음 계산 전에 되돌린다: 몸의 자리와 총알은 늘 운전석에서 셈한다 */
  let hbKey = false, chase = false, on = false, pull = 0, py = 0, av = null, avSig = '';     // on: 지금 카메라가 옮겨져 있다
  const C = { x: 0, y: 0, z: 0, rx: 0, rz: 0 }, D = new THREE.Vector3(), W = new THREE.Vector3(), CW = (G.vehCamPos = new THREE.Vector3());
  G.vehChase = () => chase && !!pl().vehicle && !G.inVR;
  G.setVehChase = (k) => { chase = !!k; pull = 0; };
  function camOff() {
    if (!on) return;
    const c = G.camera; on = false;
    c.position.x -= C.x; c.position.y -= C.y; c.position.z -= C.z; c.rotation.x -= C.rx; c.rotation.z -= C.rz;
    c.updateMatrixWorld(true);
  }
  G.vehCamOff = camOff;
  function rider(show, v, dt) {                              // 뒤에서 볼 때 앉아 있는 내 모습
    if (!show) { if (av) av.root.visible = false; return; }
    const sig = G.profile.look.join();
    if (!av || sig !== avSig) { if (av) G.dropAvatar(av); const L = G.lookOf(G.profile.look); av = G.makeAvatar(L.jacket, L); avSig = sig; G.scene.add(av.root); }
    G.vehPose(av.root, v, pl().vehSeat || 0); av.root.visible = true; G.lodAvatar(av, false);
    POSE.weapon = pl().weapons[pl().cur]; POSE.pitch = 0; POSE.ride = v; POSE.drive = v.driver === pl();
    G.poseAvatar(av, POSE, dt);
  }
  const POSE = { speed: 0, crouch: true, air: false, aim: false, pitch: 0, sit: true, weapon: 'pistol', ride: null, drive: false };
  const PM = new THREE.Matrix4(), PV = new THREE.Vector3();
  /* 자리에 앉은 사람의 몸을 차체의 기울기까지 따라가게 놓는다 */
  G.vehPose = function (g, v, i) {
    const s = v.K.seats[i];
    G.vehMatrix(v, PM, false); PV.set(s[0], s[3], s[2]).applyMatrix4(PM);
    g.position.copy(PV); g.rotation.order = 'YXZ'; g.rotation.set(-(v.pitch + v.bp), v.yaw, v.roll + v.br);
  };
  function camOn(dt) {
    const Q = pl(), v = Q.vehicle, c = G.camera;
    if (!v || G.inVR || G.state !== 'play') { rider(false); return; }
    C.x = C.y = C.z = C.rx = C.rz = 0;
    if (chase) {
      const K = v.K, fast = Math.min(1, Math.abs(v.speed) / K.top);
      c.updateWorldMatrix(true, false); c.getWorldPosition(W); c.getWorldDirection(D);
      py = pull ? py + (v.y - py) * (1 - Math.exp(-9 * dt)) : v.y;
      const ox = v.x, oy = py + 1.75, oz = v.z;
      let far = K.chase * (0.92 + 0.22 * fast);
      const hit = G.rayWorld(ox, oy, oz, -D.x, -D.y, -D.z, far + 0.4) - 0.4;
      far = Math.max(1.6, Math.min(far, hit)); pull = !pull || far < pull ? far : pull + (far - pull) * (1 - Math.exp(-4 * dt));
      CW.set(ox - D.x * pull, Math.max(oy - D.y * pull, G.heightAt(ox - D.x * pull, oz - D.z * pull) + 0.35), oz - D.z * pull);
      const dx = CW.x - W.x, dz = CW.z - W.z, r = G.rig.rotation.y, cs = Math.cos(r), sn = Math.sin(r);
      C.x = dx * cs - dz * sn; C.z = dx * sn + dz * cs; C.y = CW.y - W.y;
      if (G.gun) G.gun.visible = false;
    } else {
      if (v.driver === Q && G.gun) G.gun.visible = false;                                                  // 운전석: 차체의 기울기와 출렁임을 조금만 옮긴다
      const a = G.angDiff(v.yaw + Math.PI, G.rig.rotation.y), ca = Math.cos(a), sa = Math.sin(a), R = v.roll * 0.5 + v.br * (v.K.wx ? 0.55 : 0.5), T = v.pitch * 0.25 + v.bp * 0.6;
      C.y = v.hv * 0.55; C.rz = -R * ca - T * sa; C.rx = T * ca - R * sa * 0.5;
    }
    rider(chase, v, dt);
    c.position.x += C.x; c.position.y += C.y; c.position.z += C.z; c.rotation.x += C.rx; c.rotation.z += C.rz; on = true;
    c.updateMatrixWorld(true);
  }

  /* 운전 중에만 듣는 글쇠. 다른 파일보다 먼저 받아서(capture) V·Space가 핑·점프로 새지 않게 한다 */
  const live = () => G.state === 'play' && !G.inVR && !!pl().vehicle && pl().alive && !G.invOpen && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
  const jump = () => (G.KEY && G.KEY.jump) || 'Space';
  window.addEventListener('keydown', (e) => {
    if (!live()) return;
    if (e.code === jump()) hbKey = true;
    else if (G.keyIs ? G.keyIs(e, 'carView') : e.code === 'KeyV') { if (!e.repeat) { chase = !chase; pull = 0; } }
    else if (G.keyIs ? G.keyIs(e, 'carSeat') : e.code === 'KeyX') { if (!e.repeat) G.vehSeatNext(); }
    else if (G.keyIs ? G.keyIs(e, 'carHorn') : e.code === 'KeyH') { if (!e.repeat && G.vehHorn) G.vehHorn(pl().vehicle); }
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  window.addEventListener('keyup', (e) => { if (e.code === jump()) hbKey = false; }, true);
  window.addEventListener('blur', () => { hbKey = false; });

  /* ---- 매 프레임 ---- 누가 모는 차가 아니면 남은 속도로 굴러가다 선다 */
  G.updateVehicles = function (dt) {
    const Q = pl();
    if (Q.vehicle && (G.state !== 'play' || !Q.alive)) { const v = Q.vehicle; camOff(); leaveSeat(v); Q.vehicle = null; Q.vehSeat = 0; }
    for (const v of G.vehicles) {
      const dx = v.x - Q.hx, dz = v.z - Q.hz, d2 = dx * dx + dz * dz;
      v.near = d2 < 14400;                                    // 120 m 안의 차만 흙먼지·바퀴 자국을 남긴다
      if (G.vehCrew) G.vehCrew(v, dt);
      if (G.vehHealth) G.vehHealth(v, dt);
      if (v.driver === Q && Q.vehicle === v && Q.drvAt !== G.now && !G.inVR) { camOff(); drive(v, dt, 0, 0, true, true); G.placeVehicle(v, dt, true); if (Q.vehicle === v) { seat(v); G.syncPlayer(); } continue; }      // 여럿이 하는 판에서 멈춤 메뉴를 열었다: 차는 제동하며 선다
      if (v.remote || v.driver === Q) continue;
      if (v.driver && v.driver.isBot && G.vehAuto) { G.vehAuto(v, dt, d2); continue; }
      if (v.driver) continue;
      if (!v.dead && !v.burn) v.engine = v.stopT < 6 && v.engine;
      if (Math.abs(v.speed) > 0 || Math.abs(v.lat) > 0.01 || v.air || v.stopT < 1.2) {      // 다 멎은 뒤 1.2초까지 셈해 용수철이 가라앉게 한다
        v.stopT = Math.abs(v.speed) + Math.abs(v.lat) > 0.05 || v.air ? 0 : v.stopT + dt;
        drive(v, dt, 0, 0, true, false); G.placeVehicle(v, dt, true);
      } else if (v.engine) v.stopT += dt;
    }
    if (Q.vehicle && Q.vehicle.driver !== Q) { seat(Q.vehicle); G.syncPlayer(); Q.y = Q.vehicle.y; Q.speed = Math.abs(Q.vehicle.speed); }     // 동승석: 차가 움직인 다음 자리를 맞춘다
    if (G.vehFx) G.vehFx(dt);
  };
  G.on('tick', (dt) => { camOff(); camOn(dt); G.drawVehicles(); if (G.vehDash) G.vehDash(dt); });
  for (const e of ['match', 'title', 'over']) G.on(e, camOff);
  G.on('init', () => {
    /* 다른 파일이 카메라 자리를 통째로 새로 적는 때(한 프레임의 처음, 자리를 옮길 때)보다 먼저 되돌려야 한다. 늦게 빼면 몸이 매 프레임 밀려난다 */
    for (const k of ['updateDesk', 'updateSpec', 'placePlayer']) { const f = G[k]; if (f) G[k] = function (a, b, c, d) { if (on) camOff(); return f(a, b, c, d); }; }
    /* 뒤에서 볼 때는 화면 가운데가 가리키는 점으로 쏜다(총알은 여전히 내 자리에서 나간다) */
    const aim0 = G.getAim, T = new THREE.Vector3();
    G.getAim = function (o, d) {
      aim0(o, d);
      if (!G.vehChase()) return;
      const t = G.rayWorld(CW.x + d.x * pull, CW.y + d.y * pull, CW.z + d.z * pull, d.x, d.y, d.z, 400) + pull;
      T.set(CW.x + d.x * t, CW.y + d.y * t, CW.z + d.z * t).sub(o);
      if (T.lengthSq() > 9) d.copy(T.normalize());
    };
  });

  /* 화면 표시(hud.js)가 읽는 값. 타고 있지 않으면 null */
  const INFO = { name: '', kind: '', kmh: 0, hp: 1, fuel: 1, seat: 0, seats: 1, driver: '', tires: 0, fire: 0, chase: false };
  G.vehInfo = function () {
    const Q = pl(), v = Q.vehicle;
    if (!v) return null;
    INFO.name = v.name; INFO.kind = v.kind; INFO.kmh = Math.round(Math.hypot(v.speed, v.lat) * 3.6); INFO.hp = v.hp; INFO.fuel = v.fuel; INFO.seat = Q.vehSeat || 0; INFO.seats = v.K.seats.length;
    INFO.driver = v.driver === Q ? '' : v.driver ? v.driver.name : ''; INFO.tires = v.tires; INFO.fire = v.fire; INFO.chase = chase && !G.inVR;
    return INFO;
  };
  const kn = (a, d) => (G.keyName && G.keyName(a)) || d;
  G.vehHint = function () {
    const I = G.vehInfo();
    if (!I) return '';
    const st = I.fire > 0 ? '불이 붙었다! 곧 폭발한다 · ' : '', bars = '차체 ' + Math.ceil(I.hp * 100) + '% · 연료 ' + Math.ceil(I.fuel * 100) + '%' + (I.tires ? ' · 바퀴 터짐' : '');
    return st + '시속 ' + I.kmh + ' km · ' + bars + (G.inVR ? (I.seat ? ' · 왼손 그립 자리' : ' · 왼손 방아쇠 손브레이크 · 그립 자리') + ' · 오른손 스틱 누르면 내리기' : I.seat ? ' · ' + kn('carSeat', 'X') + ' 자리 · ' + kn('vehicle', 'G') + ' 내리기' : ' · ' + kn('jump', 'Space') + ' 손브레이크 · ' + kn('carView', 'V') + ' 시점 · ' + kn('carSeat', 'X') + ' 자리 · ' + kn('carHorn', 'H') + ' 경적 · ' + kn('vehicle', 'G') + ' 내리기');
  };
})();
