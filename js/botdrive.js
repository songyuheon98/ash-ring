/* 잿빛 고리 · botdrive — 봇과 차: 먼 길은 가까운 빈 차를 몰고 가고, 분대원은 빈자리에 타며, 모는 사람이 내리면 따라 내린다.
   차를 굴리는 일과 길 찾기는 vehicle3.js(G.vehBotGo·G.vehAuto)가 맡는다. 그것이 없으면 봇은 몰지 않고 남의 차에 타기만 한다 */
(function () {
  'use strict';
  const G = window.G, BA = G.BA, tx = BA.tx, tz = BA.tz;
  /* 앉는 자리 [왼쪽, 눈높이, 앞, 앉은 몸의 높이]: 차마다 다르다(v.K.seats, 0번이 운전석) */
  const S0 = [[-0.38, 0, -0.12, 0.34], [0.36, 0, -1.12, 0.34], [-0.36, 0, -1.12, 0.34]];
  const seatOf = (v, i) => (v.K && v.K.seats ? v.K.seats[i] || v.K.seats[0] : S0[i] || S0[0]);
  const wreck = (v) => v.dead || v.fire > 0 || (v.hp !== undefined && v.hp <= 0.12);
  const used = (v) => v.driver || v.remote || (G.vehUsed && G.vehUsed(v));

  /* 자리에 앉으며 걷던 일을 접는다 */
  function sit(b) { const ai = b.ai; b.detour = 0; b.vault = null; b.carT = 0; b.healT = 0; b.hi = null; b.crouch = false; ai.path = null; ai.up = null; ai.cov = null; ai.it = null; ai.rideT = G.now; }
  BA.board = function (b, v) {
    if (wreck(v)) return false;
    if (G.vehBotSeat) { if (!G.vehBotSeat(b, v)) return false; b.drive = false; sit(b); return true; }
    if (!v.seats) v.seats = [null, null, null];
    const i = v.seats.indexOf(null);
    if (i < 0) return false;
    v.seats[i] = b; b.ride = v; b.seat = i; sit(b);
    return true;
  };
  /* 차에서 내린다: 앉아 있던 쪽 문 밖으로(빈자리 정리의 나머지는 vehicle3.js가 이 함수를 감싸서 한다) */
  G.botLeave = function (b) {
    const v = b.ride;
    if (!v) return;
    const s = seatOf(v, b.seat || 0), lx = s[0] + (s[0] >= 0 ? 1.5 : -1.5), sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), q = { x: v.x + cs * lx + sn * s[2], z: v.z - sn * lx + cs * s[2] };
    if (v.seats && v.seats[b.seat] === b) v.seats[b.seat] = null;
    if (v.driver !== b) v.want = null;
    G.pushOut(q, v.y, 0.4);
    Object.assign(b, { ride: null, drive: false, sit: false, x: q.x, z: q.z, y: Math.max(G.floorAt(q.x, q.z), -0.9), hi: null, crouch: false, lx: q.x, lz: q.z, wx: q.x, wz: q.z, stuckT: 0, carT: 0 });
    const ai = b.ai;
    if (ai) { ai.sx = q.x; ai.sz = q.z; ai.path = null; ai.rt = null; ai.pt = 0; ai.rx = 1e9; ai.car = null; ai.goal = ''; ai.noCar = G.now + 15; ai.px = q.x; ai.py = b.y; ai.pz = q.z; }
  };

  /* (x, z)까지 d m를 가려는데 탈 만한 빈 차가 가까이 있는가. 섬에 봇이 모는 차가 너무 많아지지 않게 셋에 하나까지만 */
  BA.findCar = function (b, x, z, d) {
    const fan = b.ai.role === 'driver';
    if (!G.vehBotGo || d < (fan ? 120 : 230) || G.matchT < 25 || G.now < (b.ai.noCar || 0)) return null;
    let best = null, bt = (d / 5.9) * (fan ? 1.5 : 1.02), n = 0;
    for (const v of G.vehicles) if (v.driver && v.driver.isBot) n++;
    if (n > G.vehicles.length / 3) return null;
    for (const v of G.vehicles) {
      if (used(v) || wreck(v) || v.hp < 0.35 || v.fuel < 0.08 || Math.abs(v.speed) > 1 || (v.want && v.want !== b && v.want.alive && v.want.ai && v.want.ai.car === v)) continue;
      const dv = Math.hypot(v.x - b.x, v.z - b.z);
      if (dv > (fan ? 260 : 170) || (G.outsideZone(v.x, v.z) && dv > 40)) continue;
      const t = dv / 5.9 + 3 + (Math.hypot(v.x - x, v.z - z) * 1.15) / 11.5;
      if (t < bt) { bt = t; best = v; }
    }
    return best;
  };
  /* 핸들을 잡고 ai.gx, gz로 간다 */
  BA.takeWheel = function (b, v) {
    const ai = b.ai;
    if (!G.vehBotGo || used(v) || wreck(v) || !G.vehBotGo(b, v, ai.gx, ai.gz)) return false;
    b.drive = true; sit(b);
    v.ai.wait = 0.6;
    return true;
  };
  /* 떠나기 전에 달려오는 동료를 기다린다(7초까지) */
  function waitFor(b, v) {
    if (!G.sq.on || G.now - b.ai.rideT > 7 || (G.vehFree ? G.vehFree(b, v) : v.seats.indexOf(null)) < 0) return false;
    for (const o of G.bots) if (o !== b && o.team === b.team && o.alive && !o.down && !o.ride && !o.drop && !o.fall && o.mode !== 'fight' && Math.hypot(o.x - v.x, o.z - v.z) < 32) return true;
    return false;
  }
  /* 차에 탄 봇: 자리에 앉아 차와 함께 가고, 옆자리·뒷자리에서는 보이는 적을 쏜다. 내가 함께 탄 차의 갈 곳은 vehicle3.js가 내 핑과 핀을 보고 정한다 */
  BA.riding = function (b, dt) {
    const ai = b.ai, v = b.ride, t = b.target, me = G.player.vehicle === v;
    if (wreck(v)) { G.botLeave(b); return; }
    b.drive = v.driver === b;
    if (b.drive) {
      ai.st = 'drive';
      const A = v.ai;
      if (A && !me) {
        if ((ai.goT = (ai.goT || 0) - dt) <= 0) {             // 원이 바뀌어 갈 곳이 바깥이 됐으면 안쪽으로 고쳐 잡는다
          ai.goT = 2 + Math.random();
          const Z = G.zone, o = Math.hypot(ai.gx - Z.ncx, ai.gz - Z.ncz);
          if (o > Z.nr) { const k = (Z.nr * 0.6) / o; ai.gx = Z.ncx + (ai.gx - Z.ncx) * k; ai.gz = Z.ncz + (ai.gz - Z.ncz) * k; }
          if (Math.hypot(A.gx - ai.gx, A.gz - ai.gz) > 12) { A.gx = ai.gx; A.gz = ai.gz; A.path = null; A.set = true; }
        }
        if (A.wait > 0 && A.wait < 0.4 && waitFor(b, v)) A.wait = 0.4;
      }
      if (b.hp < 34 && G.now - ai.hurtT < 1 && Math.abs(v.speed) < 9) { G.botLeave(b); return; }      // 벌집이 되기 전에 내린다
    } else if (!v.driver || !G.mate(b, v.driver)) { G.botLeave(b); return; }
    const s = seatOf(v, b.seat || 0), sn = Math.sin(v.yaw), cs = Math.cos(v.yaw);
    b.x = v.x + cs * s[0] + sn * s[2]; b.z = v.z - sn * s[0] + cs * s[2]; b.y = v.y + s[3]; b.yaw = v.yaw;
    b.speed = 0; b.crouch = !v.K; b.air = false; b.aim = false; b.pitch = 0;
    BA.reloading(b, dt);
    if (ai.swT > 0) ai.swT -= dt;
    if (b.drive || b.mode !== 'fight' || !t || !t.alive || !b.sees || G.mate(b, t)) return;
    const dx = tx(t) - b.x, dz = tz(t) - b.z, d = Math.hypot(dx, dz) || 0.01;
    ai.kx = tx(t); ai.kz = tz(t); ai.ky = BA.chest(t); ai.trk += dt * 0.5; if (ai.foe !== t) { ai.foe = t; ai.trk = 0; }
    b.yaw = Math.atan2(dx, dz); b.aim = true; b.pitch = Math.atan2(ai.ky - (b.y + 0.95), d); b.speed = Math.abs(v.speed) * 0.5;      // 흔들리는 차에서는 조준이 나쁘다
    if (d < 90) BA.fire(b, t, d, dt);
    b.speed = 0;
  };
})();
