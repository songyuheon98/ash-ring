/* 잿빛 고리 · flight — 판의 시작: 비행선이 섬을 곧게 가로지르고, 저마다 때를 골라 뛰어내린다(항로, 갑판에 타기, 뛰어내리기, 자유 낙하, 날개 활강, 여럿이 할 때 맞추기).
   비행선의 높이(G.DROP)를 정하므로 갑판을 짓는 places6.js보다 먼저, move3d.js 바로 뒤에 불러온다. 봇·날개 그림은 flight2.js, 화면 표시는 flightui.js */
(function () {
  'use strict';
  const G = window.G;
  /* 출발 높이(m): 폭 960 m 섬에서는 150, 2,400 m 섬에서는 260. 비행선 갑판(places6.js)과 보급·활강이 모두 이 값을 따른다 */
  G.DROP = Math.round(G.clamp(150 + (G.cfg.SIZE - 960) * 0.0764, 150, 260));
  /* on: 섬을 건너는 중(갑판에서 뛰어내릴 수 있다) / vis: 하늘에 보인다(건넌 뒤에도 잠시 멀어진다) / used: 이번 판은 비행선으로 시작했다
     t: 떠난 뒤 흐른 초, total: 섬을 벗어날 때(남은 사람이 저절로 뛰어내린다), open: 강하문이 열리는 때 */
  const F = (G.flight = { on: false, vis: false, used: false, x: 0, y: G.DROP, z: 0, vx: 0, vz: 0, yaw: 0, t: 0, total: 50, open: 4, ax: 0, az: 0, bx: 0, bz: 0, seed: 1, left: 0, gate: false, aboard: 0 });
  const K = Math.sqrt(G.DROP / 260), BOW = 14.4, SIDE = 9.6;    // K: 낮은 섬에서는 낙하 속력을 줄여 같은 느낌을 낸다. BOW·SIDE: 뱃머리·옆 난간 너머(비행선 기준 z, x)
  const TAIL = 24;                                              // 섬을 벗어난 뒤 더 보이는 시간(초)
  const hop = { x0: 0, z0: 0, x1: 0, z1: 0, T: 0.5, nx: 0, nz: 1 }, tmp = { x: 0, z: 0 };
  let P = null, N = null, mp = null, place0 = null, placing = false, held = false, msgT = 0, wasAir = false, turnF = 0;

  /* ── 항로 ── */
  const local = (F.local = function (lx, lz, o) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw); o.x = F.x + lx * c + lz * s; o.z = F.z - lx * s + lz * c; return o; });      // 비행선 기준 자리 → 월드
  F.toLocal = function (x, z, o) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), dx = x - F.x, dz = z - F.z; o.x = dx * c - dz * s; o.z = dx * s + dz * c; return o; };
  function inCoast(x, z, pad) { return Math.hypot(x, z) < G.coastR(Math.atan2(z, x)) - pad; }
  /* 섬 한가운데서 조금 비껴 지나는 곧은 길. 바닷가를 지나는 때가 42~48초, 그 앞에 바다 위에서 5초쯤 다가온다. 처음 자리는 폭풍 원 안에 둔다 */
  function route(seed) {
    const r = G.mulberry(seed);
    let big = 0, sum = 0;
    for (let i = 0; i < 90; i++) { const c = G.coastR(i * 0.0698); sum += c; if (c > big) big = c; }
    const a = r() * 6.2832, off = (r() * 2 - 1) * 0.42 * (sum / 90), dx = Math.cos(a), dz = Math.sin(a), lim = Math.max(big * 0.9, Math.min(big * 1.3, G.zone ? G.zone.r - 40 : 1e9)), half = Math.sqrt(Math.max(1, lim * lim - off * off));
    const at = (s) => inCoast(-dz * off + dx * s, dx * off + dz * s, 12);
    let s0 = -half, s1 = half;
    while (s0 < 0 && !at(s0)) s0 += 6;
    while (s1 > 0 && !at(s1)) s1 -= 6;
    s1 -= Math.min((s1 - s0) * 0.3, 110 * K + (s1 - s0) * 0.03);   // 바닷가에 닿기 전에 끝낸다: 끝까지 남은 사람도 뭍 가까이에 내린다
    const v = (s1 - s0) / (42 + r() * 6), lead = Math.min(half + s0, v * 5.5);
    setRoute([-dz * off + dx * (s0 - lead), dx * off + dz * (s0 - lead), -dz * off + dx * s1, dx * off + dz * s1, (s1 - s0 + lead) / v, Math.max(3, lead / v - 1)]);
  }
  function setRoute(p) {
    F.ax = p[0]; F.az = p[1]; F.bx = p[2]; F.bz = p[3]; F.total = p[4]; F.open = p[5];
    F.vx = (F.bx - F.ax) / F.total; F.vz = (F.bz - F.az) / F.total; F.yaw = Math.atan2(F.vx, F.vz); F.speed = Math.hypot(F.vx, F.vz); F.y = G.DROP;
  }
  function move() {                                             // 시각 t의 자리. 섬을 벗어나면 조금씩 빨라지며 떠오른다
    const e = Math.max(0, F.t - F.total);
    F.x = F.ax + F.vx * (F.t + e * e * 0.05); F.z = F.az + F.vz * (F.t + e * e * 0.05); F.y = G.DROP + e * e * 0.12;
    F.left = Math.max(0, F.total - F.t); F.gate = F.on && F.t >= F.open;
  }

  /* ── 판 시작(main.js가 부른다). 내가 갑판에서 시작하면 true ── */
  /* 이번 판의 항로를 정한다. 물자를 깔기 전에 부르면(main.js) 물자 배치가 항로를 알고 한 번에 놓인다 */
  let planned = false;
  G.flightPlan = function () { if (!G.coastR) return; F.seed = (Math.random() * 4294967296) >>> 0; route(F.seed); planned = true; };
  G.flightBegin = function (pup) {
    leave(); F.on = F.vis = F.used = false; F.gate = false;
    if (!G.coastR || !P) return false;
    let late = false;
    if (pup) {                                                  // 방장이 보낸 항로를 쓴다. 늦게 들어왔으면 비행선은 보이되 타지는 않는다
      const m = N.flightIn;
      N.flightIn = null;
      if (!m || G.now - m.at > 6 || !m.p) return false;
      F.seed = m.s; setRoute(m.p); F.t = m.e + (G.now - m.at); late = !!m.late;
      if (F.t > F.total + TAIL) return false;
    } else { if (!planned) G.flightPlan(); F.t = 0; }
    planned = false;
    F.used = F.vis = true; F.on = F.t < F.total; msgT = 0;
    move();
    if (!pup && G.flightBots) G.flightBots();                   // 봇들의 내릴 자리와 때(flight2.js)
    if (G.shipAway) G.shipAway();
    if (N.isHost && N.live && !G.solo) N.send(msg());
    G.emit('flight', true);
    return F.on && !late && F.t < F.total - 6;
  };
  /* 갑판에 선다: 뱃머리 난간 앞에서 가는 쪽을 본다. 여럿이면 접속한 순서로 나란히 */
  G.flightBoard = function () {
    let i = 0;
    if (N.on && !G.solo) for (const o of G.others) if (o.id < N.id) i++;
    const c = i % 8, q = F.deck({ x: (1.5 + (c >> 1) * 1.4) * (c % 2 ? -1 : 1), z: 12.25 - (i >> 3) % 9 * 1.4 }, 0.4), o = local(q.x, q.z, { x: 0, z: 0 });       // 가운데에는 항법대가 있다. 여덟 명씩 한 줄
    G.padDown();
    placing = true; place0(o.x, o.z, F.yaw, F.y); placing = false;
    Object.assign(P, { ride: true, hopT: 0, fall: false, wing: false, wingT: 0, clr: G.DROP, near: false, air: false, glide: false, deploy: false, jet: false, trig: false, trigPrev: true, vx: F.vx, vy: 0, vz: F.vz, speed: 0 });
    F.px = F.x; F.pz = F.z; held = true;
    if (!G.inVR) G.camera.rotation.x = -0.24;
    if (G.inVR) G.vrToast('섬을 건너는 중 · 내릴 곳을 고르세요', 'pick');
  };
  /* 타고 있거나 떨어지던 것을 그만둔다(다른 데로 옮겨졌거나 판이 끝났다) */
  function leave() { if (!P) return; P.ride = P.fall = P.wing = P.near = P.auto = false; P.hopT = 0; }
  G.flightLeave = leave;

  /* 뛰어내린다. force: 섬을 벗어나 저절로 */
  G.jumpShip = function (force) {
    if (!P.ride || P.hopT > 0 || (!F.gate && !force)) return false;
    F.toLocal(P.hx, P.hz, tmp);
    /* 넘을 난간: 보는 쪽에 있고 가까운 것. 뒤쪽에서는 추진기와 계단 벽을 비켜 넘는다 */
    const c = Math.cos(F.yaw), s = Math.sin(F.yaw), lx = P.fx * c - P.fz * s, lz = P.fx * s + P.fz * c, near = [tmp.z > -4 ? BOW - tmp.z - lz * 7 : 99, SIDE - tmp.x - lx * 7, SIDE + tmp.x + lx * 7], e = near[0] <= near[1] && near[0] <= near[2] ? 0 : near[1] <= near[2] ? 1 : -1;
    hop.x0 = tmp.x; hop.z0 = tmp.z; hop.nx = e; hop.nz = e ? 0 : 1;
    if (e) { hop.x1 = SIDE * e; hop.z1 = Math.max(tmp.z, e > 0 ? -4.6 : -8); } else { hop.x1 = tmp.x * 0.9; hop.z1 = BOW; }
    hop.T = 0.5 + Math.max(0, Math.hypot(hop.x1 - tmp.x, hop.z1 - tmp.z) - 2.4) * 0.13; P.hopT = 0.001; held = true;
    G.audio.slide(); if (G.haptic) { G.haptic('left', 0.7, 80); G.haptic('right', 0.7, 80); }
    P.auto = !!force; P.autoX = P.fx; P.autoZ = P.fz;
    if (force) G.feed('섬을 벗어난다 · 저절로 뛰어내렸다', 'info');
    return true;
  };

  /* 몸(rig)을 월드에서 (dx, dy, dz)만큼 옮긴다 */
  function shift(dx, dy, dz) {
    const rp = G.rig.position;
    rp.x += dx; rp.y += dy; rp.z += dz;
    P.hx = P.x = P.hx + dx; P.hz = P.z = P.hz + dz; P.hy += dy; P.y = rp.y;
    if (P.bx !== undefined) { P.bx = P.hx; P.bz = P.hz; }        // 몸통 자리를 따로 두는 이동 코드에도 맞춘다
  }
  /* 갑판 안의 자리(비행선 기준) o를 난간 안으로 넣고 물건과 사람 밖으로 민다. F.solids는 ship.js, F.crowd(갑판에 선 봇)는 flight2.js가 채운다 */
  F.deck = function (o, r) {
    const B = F.solids;
    o.x = G.clamp(o.x, r - 7.75, 7.75 - r); o.z = G.clamp(o.z, r - 16.75, 12.75 - r);
    if (B) for (let i = 0; i < B.length; i++) {
      const b = B[i], x0 = b.x0 - r, x1 = b.x1 + r, z0 = b.z0 - r, z1 = b.z1 + r;
      if (o.x <= x0 || o.x >= x1 || o.z <= z0 || o.z >= z1) continue;
      const a = o.x - x0, c = x1 - o.x, d = o.z - z0, e = z1 - o.z, m = Math.min(a, c, d, e);
      if (m === a) o.x = x0; else if (m === c) o.x = x1; else if (m === d) o.z = z0; else o.z = z1;
    }
    if (Math.abs(o.x) < 0.5 + r && o.z > 11.95 - r) o.z = 11.95 - r;      // 항법대
    if (F.crowd) F.crowd(o, r + 0.24);
    return o;
  };
  /* 갑판 위: 비행선이 나아간 만큼 몸도 옮긴다. 갑판 어디로든 걸을 수 있다 */
  function rideStep(dt, wx, wz) {
    const ask = P.air || (P.thrust && !held);                   // 점프 키(이동 코드가 P.air를 켠다)나 추진 단추: 뛰어내린다
    if (!P.thrust) held = false;
    P.air = P.glide = P.jet = P.trig = false; P.vy = 0;
    shift(F.x - F.px, F.y - G.rig.position.y, F.z - F.pz);
    F.px = F.x; F.pz = F.z;
    if (P.hopT > 0) {                                           // 난간으로 달려가 짚고 뛰어넘는다(마지막 0.5초가 넘는 동작)
      const T = hop.T, k = Math.min(1, (P.hopT += dt) / T), e = T > 0.55 ? k : G.smooth(k), u = Math.max(0, 1 - (1 - k) * T * 2), o = local(G.lerp(hop.x0, hop.x1, e), G.lerp(hop.z0, hop.z1, e), tmp);
      shift(o.x - P.hx, Math.sin(u * 2.2) * 1.25, o.z - P.hz);
      if (k >= 1) startFall(G.rig.position.y);
      return;
    }
    if (ask && G.jumpShip()) return;
    const c = Math.cos(F.yaw), s = Math.sin(F.yaw), sp = (G.inVR ? 2.4 : 3.3) * dt;
    F.toLocal(P.hx, P.hz, tmp);
    if (!wx && !wz) { P.speed = 0; P.vx = F.vx; P.vz = F.vz; return; }      // 서 있으면 건드리지 않는다(헤드셋에서 난간 너머로 몸을 기울여도 된다)
    const lx = tmp.x, lz = tmp.z;
    tmp.x = lx + (wx * c - wz * s) * sp; tmp.z = lz + (wx * s + wz * c) * sp; F.deck(tmp, 0.36);
    const mx = tmp.x - lx, mz = tmp.z - lz;
    shift(mx * c + mz * s, 0, -mx * s + mz * c);
    P.speed = Math.hypot(mx, mz) / dt; P.vx = F.vx; P.vz = F.vz;
  }
  function startFall(y) {
    P.ride = false; P.hopT = 0; P.fall = true; P.fallT = 0; P.air = true; P.glide = P.deploy = P.jet = P.near = P.wing = false; held = true;
    const c = Math.cos(F.yaw), s = Math.sin(F.yaw);
    P.vx = F.vx + (hop.nx * c + hop.nz * s) * 3; P.vz = F.vz + (hop.nz * c - hop.nx * s) * 3; P.vy = 0.6;
    shift(0, y - G.rig.position.y, 0);
    G.emit('jump', P);
    G.feed('강하 · 보는 곳으로 떨어집니다', 'info');
  }
  /* 발밑의 높이(땅·바다, 가까우면 지붕까지) */
  const clear = (G.flightClear = function (x, y, z) {
    let c = y - Math.max(G.heightAt(x, z), 0);
    if (c < 90) c = Math.min(c, G.rayBoxes(x, y + 0.4, z, 1e-4, -1, 1e-4, 90) - 0.4);
    return c;
  });
  F.safe = Math.round(78 * K);                                  // 날개가 저절로 펴지는 높이(땅에서)

  /* 나아가는 쪽: 보는 쪽. 저절로 떠밀려 내린 뒤 고개도 돌리지 않고 아무것도 누르지 않은 사람은 섬 안쪽으로 데려간다(바다에 빠지지 않게) */
  /* 이번 프레임에 갈 자리를 tmp에 담는다. 빠르게 날 때 높은 벽(탑·굴뚝)을 뚫지 않게 0.25 m씩 나눠 밀어낸다 */
  function glideTo(dt) {
    const n = Math.min(12, Math.max(1, Math.ceil((Math.hypot(P.vx, P.vz) * dt) / 0.25)));
    tmp.x = P.hx; tmp.z = P.hz;
    for (let i = 0; i < n; i++) { tmp.x += (P.vx * dt) / n; tmp.z += (P.vz * dt) / n; G.pushOut(tmp, P.y, 0.3); }
  }
  const way = { x: 0, z: 1 };
  function aim(input) {
    way.x = P.fx; way.z = P.fz;
    if (!P.auto) return;
    if (input || P.fx * P.autoX + P.fz * P.autoZ < 0.97) { P.auto = false; return; }
    const d = Math.hypot(P.hx, P.hz) || 1;
    way.x = -P.hx / d; way.z = -P.hz / d;
  }
  /* 자유 낙하: 보는 곳으로 떨어진다. 아래를 볼수록 빠르고, W·스틱으로 앞으로 더 나아가고 S로 늦춘다. 처음 1초쯤은 비행선의 속력이 남아 있다 */
  function fallStep(dt, wx, wz) {
    const vr = G.inVR ? 0.78 : 1, ly = G.lookY || 0, dn = G.clamp(-ly * 1.12, 0, 1), f = G.clamp(wx * P.fx + wz * P.fz, -1, 1), s = G.clamp(wz * P.fx - wx * P.fz, -1, 1), up = Math.max(0, f), br = Math.max(0, -f);
    P.fallT += dt; P.trig = false; P.jet = false; aim(wx || wz);
    const dive = G.smooth(G.clamp(dn * 0.85 + up * 0.35, 0, 1)), vT = G.lerp(29, 57, dive) * (1 - 0.2 * br) * K * vr, h = Math.min(15 + up * 12, (vT * Math.sqrt(Math.max(0, 1 - ly * ly))) / Math.max(0.05, -ly)) * (1 - 0.8 * br);      // 가파르게 내려다보면 그 자리에 닿을 만큼만 나아간다
    const k = 1 - Math.exp(-1.5 * G.smooth(G.clamp((P.fallT - 0.8) / 1.5, 0, 1)) * dt);
    P.vx += (way.x * h - way.z * s * 11 - P.vx) * k; P.vz += (way.z * h + way.x * s * 11 - P.vz) * k;
    if (P.vy > -vT) P.vy = Math.max(-vT, P.vy - 15 * vr * dt); else P.vy += (-vT - P.vy) * (1 - Math.exp(-1.6 * dt));
    glideTo(dt);
    shift(tmp.x - P.hx, P.vy * dt, tmp.z - P.hz);
    P.speed = Math.hypot(P.vx, P.vz); P.air = true;
    const ask = P.fallT > 0.7 && (P.glide || (P.thrust && !held));     // 오른쪽 단추·양팔 벌리기(이동 코드가 P.glide를 켠다)나 점프 키: 날개를 편다
    if (!P.thrust) held = false;
    P.glide = false;
    P.clr = clear(P.hx, P.y, P.hz);
    if (ask || P.clr < F.safe) openWing();
  }
  function openWing() {
    P.fall = false; P.wing = true; P.near = false; P.wingT = 0; P.glide = P.deploy = P.air = true; held = true;
    G.audio.slide(); if (G.haptic) { G.haptic('left', 1, 160); G.haptic('right', 1, 160); }
    G.emit('wing', P);
  }
  G.flightOpen = () => { if (P.fall && P.fallT > 0.7) openWing(); };

  /* 첫 강하의 날개 활강: 보는 땅을 향해 곧장 날아간다(보는 각도 그대로 내려간다). 가장 멀리는 1 m 내려올 때 3 m쯤. W는 빠르게, S는 느리게. 땅이 가까워지면 false를 돌려주어 원래 활강이 내려앉힌다 */
  function wingStep(dt) {
    P.clr = clear(P.hx, P.y, P.hz);
    if (P.near || P.clr < 13) { P.near = true; return false; }
    if (!P.thrust) held = false; else if (held) P.thrust = false;
    P.wingT = P.wing ? P.wingT + dt : 1.2; P.wing = true; P.trig = false;
    const ly = G.lookY || 0, ctl = G.clamp(P.fDive || 0, -1, 1), br = Math.max(0, -ctl), dn = G.clamp(-ly, 0, 0.97), V = (15.4 + dn * dn * (G.inVR ? 5 : 10)) * (1 + 0.32 * Math.max(0, ctl)) * (1 - 0.5 * br), jet = P.thrust && P.fuel > 0 && P.healT <= 0;
    const open = Math.min(1, P.wingT / 1.1), k = 1 - Math.exp(-(0.9 + 2.1 * open) * dt), sp = V * Math.sqrt(1 - dn * dn);
    P.jet = jet; if (jet) P.fuel = Math.max(0, P.fuel - 22 * dt);
    aim(P.fDive || jet);
    P.vx += (way.x * sp - P.vx) * k; P.vz += (way.z * sp - P.vz) * k;
    P.vy += ((jet ? 3 : -Math.max(4.8 * (1 - 0.4 * br) * (1 + 0.25 * Math.max(0, ctl)), V * dn)) - P.vy) * k;
    glideTo(dt);
    shift(tmp.x - P.hx, P.vy * dt, tmp.z - P.hz);
    P.speed = Math.hypot(P.vx, P.vz); P.air = true;
    return true;
  }
  /* 지금 높이에서 닿을 수 있는 거리(m): 지도에 고리로 그린다 */
  F.reach = () => Math.max(0, (P.ride ? G.DROP : P.y) - 4) * 2.9;

  /* ── 매 프레임: 입력을 받기 전에 비행선부터 옮긴다(main.js) ── */
  G.updateFlight = function (dt) {
    if (!F.vis || !G.simLive()) return;
    F.t += dt;
    move();
    if (F.on && F.t >= F.total) { if (P.ride) G.jumpShip(true); F.on = F.gate = false; G.emit('flight', false); }
    if (F.t > F.total + TAIL) F.vis = false;
    if (F.on && N.isHost && N.live && !G.solo && (msgT += dt) > 4) { msgT = 0; N.send(msg()); }      // 시계가 어긋나지 않게 가끔 다시 맞춘다
  };
  /* 모든 갱신이 끝난 뒤: 폭풍 시계를 붙들어 두고, 높은 데서는 멀리까지 보이게 안개를 걷고, 손에 든 총을 숨긴다 */
  function tick(dt, now, st) {
    const Z = G.zone, cam = G.camera, up = st === 'play' && P.alive && (P.ride || P.fall || (P.wing && !P.near)), hi = st === 'play' && P.alive ? G.clamp((P.y - 30) / (G.DROP - 30), 0, 1) : 0, fog = G.scene.fog;
    if (F.on && !G.puppet() && Z.phase === 0 && Z.state === 'wait') Z.t = Z.total;       // 폭풍은 비행이 끝난 뒤부터 센다
    if (hi > 0) { const far = fog.far; fog.far = Math.max(far, Math.min(far * (1 + hi * (G.isQuest ? 0.45 : 1)), G.isQuest ? 650 : 1500)); fog.near *= 1 + hi * 1.2; }
    if (up && !G.inVR && G.gun) G.gun.visible = false;
    if (G.inVR && up && (!P.ride || P.hopT > 0)) G.moveK = 1;     // 헤드셋: 빠르게 움직이는 동안 시야 가장자리를 조인다(멀미 줄이기)
    const near = up && !G.inVR ? 0.3 : 0.05;                    // 높은 데서는 먼 바닷가가 깜빡이지 않게 앞쪽 경계를 민다
    if (cam.near !== near && (up || cam.near === 0.3)) { cam.near = near; cam.updateProjectionMatrix(); }
    if (P.ride || P.fall) P.deploy = false;                     // 켜 두면 이동 코드가 곧바로 활강으로 여긴다
    if (wasAir && !P.air && st === 'play') { if (P.wing) G.emit('land', P); P.wing = P.near = P.fall = false; }
    wasAir = !!P.air;
    if (G.audio.plane && F.vis && st !== 'title' && st !== 'room') {                     // 비행선 발동기 소리
      const d = Math.hypot(F.x - P.hx, F.y - P.y, F.z - P.hz);
      G.audio.plane(G.paused ? 0 : P.ride ? 0.13 : 0.2 / (1 + d / 45)); turnF = 1;
    } else if (turnF) { turnF = 0; if (G.audio.plane) G.audio.plane(0); }
  }
  /* 바람 소리의 크기(main.js) */
  G.flightWind = () => (P.fall ? 0.3 + 0.55 * G.clamp(-P.vy / 55, 0, 1) : P.ride ? 0.16 : P.wing && !P.near ? 0.26 + 0.2 * G.clamp(-P.vy / 16, 0, 1) : -1);

  /* ── 여럿이 할 때 ── */
  const r2 = (v) => Math.round(v * 100) / 100;
  const msg = () => ({ t: 'flight', s: F.seed, e: r2(F.t), p: [F.ax, F.az, F.bx, F.bz, F.total, F.open].map(r2) });
  function onFlight(d) {
    if (N.isHost && N.live) return;
    if (N.live && N.inMatch && !G.solo && F.vis && d.s === F.seed) {                      // 같은 비행: 시계만 맞춘다(어긋난 만큼 천천히)
      const e = d.e - F.t;
      F.t += Math.abs(e) > 2 ? e : G.clamp(e, -0.12, 0.12);
      return;
    }
    N.flightIn = { s: d.s, e: d.e, p: d.p, late: d.late, at: G.now };                      // 판 시작 알림 바로 앞에 온다
  }
  /* 받은 자리 c(t초에 온)를 그때의 비행선에 견주어 갑판의 자리로 바꾸고, o를 지금의 그 자리에 세운다. 전송이 들쭉날쭉해도 떨지 않게 한다 */
  F.pin = function (o, c) {
    const e = G.now - c.t + 0.06, cy = Math.cos(F.yaw), sy = Math.sin(F.yaw), dx = c.x - (F.x - F.vx * e), dz = c.z - (F.z - F.vz * e), lx = dx * cy - dz * sy, lz = dx * sy + dz * cy;
    if (o.dk === undefined || Math.abs(lx - o.dfx) > 7 || Math.abs(lz - o.dfz) > 7) { o.dkx = o.dfx = G.clamp(lx, -7.4, 7.4); o.dk = o.dfz = G.clamp(lz, -16.4, 12.4); o.dgo = false; }
    o.dfx += (G.clamp(lx, -7.4, 7.4) - o.dfx) * 0.07; o.dfz += (G.clamp(lz, -16.4, 12.4) - o.dfz) * 0.07;      // 들쭉날쭉한 값을 고른 뒤, 정말로 걸었을 때만 따라간다
    const gap = Math.hypot(o.dfx - o.dkx, o.dfz - o.dk);
    if (gap > 0.8) o.dgo = true; else if (gap < 0.2) o.dgo = false;
    if (o.dgo) { o.dkx += (o.dfx - o.dkx) * 0.09; o.dk += (o.dfz - o.dk) * 0.09; }
    local(o.dkx, o.dk, tmp); o.x = tmp.x; o.z = tmp.z; o.y = F.y;
  };
  /* 다른 사람: 갑판에 있으면 그 사람이 보낸 자리는 비행선보다 늦으니, 비행선 기준 자리로 바꿔 갑판에 붙인다 */
  function remotes() {
    if (!F.vis || !N.live) return;
    for (const p of G.others) {
      const c = p.buf[p.buf.length - 1];
      p.aboard = !!c && !p.room && F.on && !(c.f & 2) && Math.abs(c.y - F.y) < 0.7;
      p.glide = !!c && !!(c.f & 8) && !!(c.f & 2);
      if (!p.aboard) { p.dk = undefined; if (F.hang) F.hang(p); continue; }
      F.pin(p, c); p.hx = p.x; p.hz = p.z; p.g.position.set(p.x, F.y, p.z);
    }
  }

  G.on('init', () => {
    P = G.player; N = G.net; place0 = G.placePlayer; mp = G.movePlayer;
    G.placePlayer = function (x, z, f, y) { if (!placing && (P.ride || P.fall || P.wing)) leave(); return place0(x, z, f, y); };
    G.movePlayer = function (dt, wx, wz, sprint, pull, e) {
      if (P.ride) { rideStep(dt, wx, wz); P.deploy = true; return; }       // deploy: 봇이 아직 하늘에 있는 사람을 노리지 않는다(botai.js). 다음 입력 전에 아래 tick이 다시 끈다
      /* 땅이나 지붕이 가까우면 잘게 나눠 옮긴다: 빠르게 내려올 때 지붕을 뚫지 않게 */
      const n = (P.fall || P.wing) && P.clr < 40 ? Math.min(12, Math.ceil(Math.hypot(P.vx, P.vy, P.vz) * dt / 0.35)) || 1 : 1;
      if (P.fall) { for (let i = 0; i < n && P.fall; i++) fallStep(dt / n, wx, wz); P.deploy = true; return; }
      if (P.deploy && P.glide && P.air && !P.down) { let on = true, i = 0; for (; i < n && on; i++) on = wingStep(dt / n); if (on) return; dt = dt / n * (n - i + 1); }
      mp(dt, wx, wz, sprint, pull, e);
    };
    /* 헤드셋의 A 단추(재장전): 갑판에서는 뛰어내리기, 떨어지는 중에는 날개 펴기 */
    const rel = G.reload;
    G.reload = function () { if (P.ride || P.fall) { if (G.inVR) { if (P.ride) G.jumpShip(); else G.flightOpen(); } return; } return rel.apply(this, arguments); };
    const room0 = G.enterRoom;
    G.enterRoom = function (a) { if (a || N.on) { leave(); if (!(N.isHost && N.live)) F.on = F.vis = F.used = false; if (G.shipHome) G.shipHome(); } return room0(a); };
    const world0 = G.sendWorld;
    G.sendWorld = function (to) { if (F.vis && F.used) N.send(Object.assign(msg(), { to: to, late: 1 })); world0(to); };      // 늦게 오는 사람에게 비행선이 어디쯤인지
    N.handlers.flight = onFlight;
    const ur = G.updateRemotes;
    G.updateRemotes = function (dt) { ur(dt); remotes(); };
    G.on('tick', tick);
    G.on('over', () => leave());
    G.on('title', () => { leave(); if (!(N.isHost && N.live)) F.on = F.vis = F.used = false; if (G.camera.near !== 0.05) { G.camera.near = 0.05; G.camera.updateProjectionMatrix(); } });
  });
})();
