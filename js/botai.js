/* 잿빛 고리 · botai — 봇의 판단(살피기 0.3~0.6초마다)과 매 프레임의 진행. 무엇을 할지 여기서 고르고, 실제 동작은 botmove·botsense·botfight·botloot·botdrive가 맡는다.
   사람에게서 먼 봇은 같은 판단을 드문드문 한다(한 번에 여러 프레임 몫을 움직이고, 보이는 자리는 그 사이를 이어 그린다) */
(function () {
  'use strict';
  const G = window.G, BA = G.BA, rnd = Math.random;
  const tx = (t) => (t.isPlayer ? t.hx : t.x), tz = (t) => (t.isPlayer ? t.hz : t.z);
  const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  const DD = (b) => BA.DIFF[b.diff === undefined ? 1 : b.diff];
  const NEAR = 130, MID = 250;                                // 이 거리(m) 안에 사람이 있으면 매 프레임 / 두 프레임에 한 번, 그 밖은 여섯 프레임에 한 번
  let frame = 0;

  /* ── 봇끼리의 싸움이 얼마나 뜨거운가 ── 마지막 원이 시작될 때 대여섯 명쯤 남게, 지금 남은 수를 보고 봇끼리의 명중률과 시비 거는 거리를 조절한다.
     사람과의 싸움에는 쓰지 않는다 */
  let heatT = 0;
  function pace(dt) {
    if ((heatT -= dt) > 0) return;
    heatT = 1.5;
    const Z = G.zone, zl = G.zoneLeft ? G.zoneLeft() : Math.max(0, 360 - G.matchT);
    if (!(BA.zl0 > 0)) { const H = G.ZONE_PHASES || []; let s = 0; for (let i = 0; i < H.length - 1; i++) s += H[i].wait + H[i].shrink; BA.zl0 = Math.max(1, zl, s); }      // 판 전체의 길이(도중에 방장을 이어받아도 처음부터 잰 길이다)
    if (zl > BA.zl0) BA.zl0 = zl;
    let alive = 0;
    for (const b of G.bots) if (b.alive) alive++;
    const p = G.clamp((1 - zl / BA.zl0 - 0.05) / 0.95, 0, 1), n = Math.max(4, BA.start), last = G.sq && G.sq.on ? 4.5 : 3.5,                       // 세 번에 한 번 꼴로 절반이 되게: 판의 3분의 1에 스물넷쯤, 3분의 2에 열쯤
       want = Math.min(n, last + (n - last) * Math.exp(-2.85 * p));
    const r = alive / want;
    BA.want = want;
    BA.heat = zl <= 0 || Z.state === 'done' ? 1.25 : G.clamp(r > 1 ? 1 + (r - 1) * 5 : Math.pow(r, 5), 0.14, 2.4);
    /* 한 사람을 노리는 봇의 수 */
    G.player.botsOn = 0;
    for (const o of G.others) o.botsOn = 0;
    for (const b of G.bots) if (b.alive && b.target && BA.human(b.target) && b.mode === 'fight') b.target.botsOn = (b.target.botsOn || 0) + 1;
  }

  /* ── 살피기 ── */
  const roofed = (b) => G.rayBoxes(b.x, b.y + 1.9, b.z, 1e-4, 1, 1e-4, 9) < 8.5;
  BA.danger = (b) => (b.ai.dg = !!(G.inBarrage && G.inBarrage(b.x, b.z, b.ai.dg ? 12 : 5)) && !roofed(b));      // 들어설 때보다 나올 때를 넉넉히 잡는다(가장자리에서 들락날락하지 않게)
  /* 분대원(사람)에게 알린다: 나침반·지도·세계의 적 표식, 소식 한 줄. 자주 떠들지 않는다 */
  function call(b, t) {
    G.sqSpot(b, t);
    const P = G.player, SQ = G.sq;
    if (!SQ.on || b.team !== P.team || G.state !== 'play' || !P.alive || G.now - (BA.callT || -99) < 7) return;
    BA.callT = G.now;
    const x = tx(t), z = tz(t), i = SQ.pings.findIndex((q) => q.who === b.name), dx = x - P.hx, dz = z - P.hz;
    if (i >= 0) SQ.pings.splice(i, 1);
    if (SQ.pings.length < 3) SQ.pings.push({ who: b.name, kind: 'foe', x: x, y: BA.chest(t), z: z, t: G.now });
    G.audio.tick();
    G.feed(b.name + ' · 적 발견 · ' + DIRS[Math.round(Math.atan2(dx, -dz) / 0.7854 + 8) % 8] + ' ' + Math.round(Math.hypot(dx, dz) / 5) * 5 + ' m', 'info');
  }
  function think(b) {
    const ai = b.ai, now = G.now, D = DD(b);
    if (b.hp < (ai.hp0 || 100) - 0.5) ai.hurtT = now;
    ai.hp0 = b.hp;
    b.faceTo = null;
    const kx0 = ai.kx, kz0 = ai.kz, ky0 = ai.ky, sn0 = ai.seenT, busy = b.mode === 'fight' && !!ai.cov && !!b.target;
    let t = BA.look(b);
    /* 엄폐물로 뛰어드는 중에 다른 봇이 눈에 띄었다: 나를 쏜 상대이거나 훨씬 가깝지 않으면 하던 대로 뛰어들고 본다(사람이 상대면 바로 알아본다) */
    if (t && t !== b.target && busy && ai.cov.ph === 'go' && ai.cov.T < 2.5 && !BA.human(t) && !(b.alertBy === t && b.alertT > 0) && b.target.alive && !b.target.down && Math.hypot(tx(t) - b.x, tz(t) - b.z) > Math.max(9, 0.5 * Math.hypot(kx0 - b.x, kz0 - b.z))) {
      const o = b.target, e = BA.exposed(b, o);
      if (e > 0) { t = o; ai.e = e; ai.kx = tx(o); ai.kz = tz(o); ai.ky = BA.chest(o); } else t = null;
    }
    if (t && b.target !== t) {
      const d = Math.hypot(tx(t) - b.x, tz(t) - b.z), g = BA.gun(b.weapon), hot = b.alertBy === t && b.alertT > 0, hum = BA.human(t);
      if (!hot && (ai.fleeT > now ? d > 9 : ((ai.ign === t || (!hum && ai.ign && !BA.human(ai.ign))) && ai.ignT > now && d > (ai.tier ? 9 : 16)) || (d > g.R * 0.6 && !g.snip && !b.guns.some((i) => BA.gun(i).R * 0.7 > d)))) t = null;      // 물러나는 중이거나, 지금 총으로는 어림없는 거리
      else if (!hot && d > (ai.tier ? 12 : 22) * (hum ? 1 : G.clamp(0.35 + BA.heat * 0.65, 0.4, 1)) && rnd() > (0.3 + ai.aggr * 0.75 + (b.guns.length > 1 ? 0.12 : -0.15)) * (hum ? 1 : G.clamp(BA.heat * BA.heat, ai.tier < 2 ? 0.45 : 0.04, 1.5))) {      // 싸움을 피한다: 사람이 볼 만한 거리에서는 못 본 척 지나가지 않고, 안 보이는 쪽으로 비켜 간다
        ai.ign = t; ai.ignT = now + (3 + rnd() * 5) / (hum ? 1 : G.clamp(BA.heat, 0.3, 1));
        if (ai.tier < 2 && d < 75 && !b.hi && ai.goal !== 'zone' && !(ai.fleeT > now) && !busy) { ai.kx = tx(t); ai.kz = tz(t); ai.ky = BA.chest(t); ai.seenT = now; b.sees = false; if (BA.flee(b, 'move')) { ai.fleeT = now + 2; ai.gT = now + 6; } }
        t = null;
      }
      else {
        const sharp = Math.abs(G.angDiff(b.yaw, Math.atan2(tx(t) - b.x, tz(t) - b.z))) > 0.8;
        b.reactT = (0.3 + rnd() * 0.35 + d * 0.004 + (sharp ? 0.25 : 0)) * (hum ? D.react : 1) * (hot ? 0.75 : 1);
        call(b, t);
      }
    }
    if (!t && b.mode === 'fight') { ai.kx = kx0; ai.kz = kz0; ai.ky = ky0; ai.seenT = sn0; }      // 지나친 상대의 자리를 노리던 상대의 자리로 착각하지 않는다
    if (t) {
      BA.tell(b, t);
      if (b.mode !== 'fight') { ai.plan = ''; ai.planT = 0; ai.it = null; ai.fT = now; if (ai.covT > 0.6) ai.covT = 0; }
      b.target = t; b.mode = 'fight'; b.sees = true; b.lost = 0;
      if (b.healT > 0 && Math.hypot(tx(t) - b.x, tz(t) - b.z) < 25 && b.hp > 28) { b.healT = 0; b.crouch = false; }
      return;
    }
    b.sees = false; b.lost++;
    if (b.mode === 'fight') return;                          // 놓친 상대를 어떻게 할지는 botfight.js가 정한다
    /* 어디선가 맞았는데 안 보인다: 그쪽을 보고, 계속 맞으면 숨는다 */
    const a = b.alertBy;
    if (b.alertT > 0 && a && a.alive !== false && !G.mate(b, a)) {
      const ax = tx(a), az = tz(a), d = Math.hypot(ax - b.x, az - b.z), er = d * 0.12;
      b.faceTo = Math.atan2(ax - b.x, az - b.z);
      if (now - ai.hurtT < 1.2 && !(ai.fleeT > now)) {
        ai.kx = ax + (rnd() - 0.5) * er; ai.kz = az + (rnd() - 0.5) * er; ai.ky = BA.chest(a); ai.seenT = now;
        if (b.healT > 0) b.healT = 0;
        const c = d > 9 ? BA.findCover(b, false) : null;
        if (c) { ai.goal = 'flee'; ai.gx = ai.gyx = c.x; ai.gz = c.z; ai.gy = c.y; ai.gT = now + 6; ai.fleeT = now + 2; } else BA.flee(b, 'flee');
      }
      return;
    }
    if (now - ai.nT < 3 && ai.nT !== ai.nH) hear(b);
  }
  /* 소리를 들었다: 가까우면 돌아보고, 싸울 만하면 다가가 본다(한 곳에 둘까지만) */
  function hear(b) {
    const ai = b.ai, d = ai.nD, w = ai.nWho;
    ai.nH = ai.nT;
    ai.look = Math.atan2(ai.nx - b.x, ai.nz - b.z);
    if (d < 45) { ai.lookT = 1 + rnd() * 1.4; if (d < 20) b.faceTo = ai.look; }
    if (ai.goal === 'zone' || ai.goal === 'flee' || ai.goal === 'hunt' || G.sqLeader(b) || b.ride || b.hp < 62 || BA.gear(b) < 40 || d > 150) return;
    const over = !!w && !!G.levelAt && w.y !== undefined && Math.abs(w.y - b.y) > 1.6 && d < 34;      // 같은 집의 다른 층에서 쏜다
    if (d < 22 && !over) return;
    if (w && BA.human(w) && (w.botsOn || 0) >= DD(b).crowd) return;
    const H = BA.hunt || (BA.hunt = []);
    while (H.length && G.now - H[0].t > 25) H.shift();
    let n = 0;
    for (const h of H) if (Math.hypot(h.x - ai.nx, h.z - ai.nz) < 60) n++;
    if (n >= 2 || rnd() > (over ? 0.12 + ai.aggr * 0.35 : ai.aggr * 0.16 * BA.heat * BA.heat)) return;
    H.push({ x: ai.nx, z: ai.nz, t: G.now });
    if (over) { ai.goal = 'hunt'; ai.gx = ai.gyx = ai.nx; ai.gz = ai.nz; ai.gy = w.y; ai.gT = G.now + 26; ai.it = null; return; }      // 층계로 올라가 본다
    const k = Math.max(0, d - 26) / d;
    ai.goal = 'hunt'; ai.gx = b.x + (ai.nx - b.x) * k; ai.gz = b.z + (ai.nz - b.z) * k; ai.gT = G.now + 32; ai.it = null;
  }

  /* ── 할 일 고르기 ── */
  /* 다음 원 안의 머물 곳: 내가 오는 쪽 가장자리를 좋아하고, 절반은 집이나 물건이 있는 자리를 고른다 */
  function inside(b, k0, k1) {
    const Z = G.zone, ai = b.ai, a0 = Math.atan2(b.z - Z.ncz, b.x - Z.ncx), S = G.lootSpots, R = Math.max(3, Z.nr);
    if (R <= 200 && BA.covLeft > 0) {                       // 마지막 원들: 원 가장자리의 가려지고 높은 자리를 찾아 간다
      BA.covLeft--;
      const q = BA.post(b, Z.ncx, Z.ncz, R * (R < 15 ? 0.1 : 0.45), R * 0.9, a0, ai.role === 'bold' ? 4 : 2.4, 12);
      if (q) { ai.gx = q.x; ai.gz = q.z; if (q.y !== undefined) { ai.gyx = q.x; ai.gy = q.y; } return; }
    }
    if (R > 25 && S.length && rnd() < 0.55) {
      let best = null, bs = 1e9;
      for (let i = 0; i < 14; i++) { const s = S[(rnd() * S.length) | 0], dc = Math.hypot(s.x - Z.ncx, s.z - Z.ncz); if (dc > R * 0.9) continue; const q = Math.hypot(s.x - b.x, s.z - b.z) * (0.7 + rnd() * 0.6); if (q < bs) { bs = q; best = s; } }
      if (best) { ai.gx = best.x; ai.gz = best.z; return; }
    }
    for (let i = 0; i < 12; i++) {
      const a = a0 + (rnd() - 0.5) * (1.6 + i * 0.4), r = R * (k0 + rnd() * (k1 - k0)) * (1 - i * 0.05), x = Z.ncx + Math.cos(a) * r, z = Z.ncz + Math.sin(a) * r;
      if (G.heightAt(x, z) > 0.8 && G.navFree(x, z)) { ai.gx = x; ai.gz = z; return; }
    }
    ai.gx = Z.ncx; ai.gz = Z.ncz;
  }
  /* 지금 떠나야 다음 원에 닿는가. 사람마다 넉넉히 잡는 정도가 다르다 */
  function mustGo(b) {
    const Z = G.zone, de = Math.hypot(b.x - Z.ncx, b.z - Z.ncz) - Z.nr * 0.92;
    if (G.outsideZone(b.x, b.z)) return true;
    if (de <= 0 || Z.state === 'done') return false;
    return Z.state === 'shrink' || Z.t < (de * 1.24) / 5.3 + b.ai.early * Math.min(1, 0.4 + de / 200);      // 길은 곧지 않다
  }
  function decide(b) {
    const ai = b.ai, Z = G.zone, now = G.now;
    ai.gT = now + 40; ai.gSpot = -1; ai.fail = false; ai.holdT = 0; ai.at = false;
    if (mustGo(b)) { ai.goal = 'zone'; inside(b, 0.35, 0.85); return; }
    const gear = BA.teamGear(b), want = Z.phase === 0 ? 56 + ai.greed * 26 : Z.phase === 1 ? 46 + ai.greed * 16 : 30 + ai.greed * 14;
    const bag = BA.spotBag(b, 45);
    if (bag) { ai.it = bag; ai.itT = now; bag.want = b; ai.goal = ''; ai.gT = now + 14; return; }
    if (gear < want && (Z.phase < 3 || gear < 38) && BA.seek(b)) { ai.goal = 'loot'; return; }
    /* 갖출 만큼 갖췄다: 자리를 잡고 지키거나, 원 안을 돌아다닌다. 남은 사람이 많으면 더 돌아다녀 서로 만난다 */
    const roam = 0.32 + ai.aggr * 0.3 + (BA.heat - 1) * 0.35;
    if (rnd() < roam) { ai.goal = 'patrol'; inside(b, 0, 0.85); ai.gT = now + 50; } else { ai.goal = 'hold'; ai.gT = now + 60; ai.holdT = 9 + rnd() * 20; place(b); }
  }
  /* 지킬 자리: 가까운 집이나 바위 곁 */
  function place(b) {
    const ai = b.ai, S = G.lootSpots;
    ai.gx = b.x; ai.gz = b.z; ai.post = null; ai.pdT = 0;
    if (BA.covLeft > 0) { BA.covLeft--; const q = BA.post(b, b.x, b.z, 0, ai.role === 'sniper' ? 90 : 55, 0, 6.283, 12); if (q && q.c > 0) { ai.gx = q.x; ai.gz = q.z; if (q.y !== undefined) { ai.gyx = q.x; ai.gy = q.y; } return; } }
    let bs = 70, k = -1;
    for (let i = 0; i < 20 && S.length; i++) { const i0 = (rnd() * S.length) | 0, s = S[i0], d = Math.hypot(s.x - b.x, s.z - b.z); if (d < bs && BA.spotUp(i0) < 2 && Math.hypot(s.x - G.zone.ncx, s.z - G.zone.ncz) < G.zone.nr) { bs = d; k = i0; } }
    if (k >= 0) { ai.gx = ai.gyx = S[k].x; ai.gz = S[k].z; ai.gy = BA.spotUp(k) ? S[k].y : undefined; return; }
    for (let i = 0; i < 10; i++) {                           // 등 뒤가 막힌 곳(한쪽이 가려진 자리)
      const a = rnd() * 6.283, r = 3 + rnd() * 9, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r, c = rnd() * 6.283, y = G.floorAt(x, z) + 1;
      if (G.navFree(x, z) && G.rayBoxes(x, y, z, Math.cos(c), 0.001, Math.sin(c), 2.2) < 2.1) { ai.gx = x; ai.gz = z; return; }
    }
  }

  /* ── 돌아다니기 ── */
  /* 제자리에서 둘레를 살핀다: 몇 초마다 다른 쪽을 본다. base가 있으면 그쪽 언저리만 */
  /* 어디를 내다볼까: 여덟 쪽 가운데 멀리 트인 쪽(창이나 문) */
  function window8(b) {
    const y = b.y + 1.5, a0 = rnd() * 0.785;
    let a = 0, bd = 0;
    for (let i = 0; i < 8; i++) { const q = a0 + i * 0.785, d = G.rayWorld(b.x, y, b.z, Math.sin(q), 0.001, Math.cos(q), 60) * (0.6 + rnd() * 0.4); if (d > bd) { bd = d; a = q; } }
    return a;
  }
  /* 집 안에서 지킬 때: 가까운 문을 닫고, 창가로 옮겨 서서, 위층이면 가끔 층계 쪽도 겨눈다. 옮기는 중이면 true */
  function post(b, dt) {
    const ai = b.ai, now = G.now;
    if (ai.post === null || ai.post === undefined) {
      const in1 = G.rayBoxes(b.x, b.y + 1.9, b.z, 1e-4, 1, 1e-4, 6) < 5.8;
      if (in1 && BA.covLeft <= 0) { scan(b, dt); return true; }      // 이번 프레임에는 찾을 차례가 아니다
      ai.post = {};
      if (in1) { BA.covLeft--; const w = BA.window(b); if (w) ai.post = w; ai.door = BA.openDoor(b); ai.doorT = now + 5; }
    }
    if (ai.door) {
      const d = ai.door;
      if (!d.open || d.broken || now > ai.doorT) ai.door = null;
      else if (Math.hypot(d.x - b.x, d.z - b.z) < 1.9) { if (Math.abs(d.ax ? d.z - b.z : d.x - b.x) > 0.5) { G.setDoor(d.id, false, b, 'bot'); ai.door = null; } else return false; }
      else { b.crouch = false; BA.go(b, d.x, d.z, 2.6, dt, 1.4, undefined, b.hi ? b.y : undefined); return !!ai.door; }
    }
    const w = ai.post;
    if (w.a === undefined) return false;
    if ((ai.stT2 = (ai.stT2 || 0) - dt) <= 0) { ai.stT2 = 2.5 + rnd() * 3; const s = b.hi && b.hi.up && b.hi.up[Math.max(0, Math.round((b.y - b.hi.y) / Math.max(2, b.hi.h || 3)) - 1)]; ai.stL = !!s && rnd() < 0.35; if (s) ai.stY = Math.atan2(s.x1 - b.x, s.z1 - b.z); ai.lookT = 0; }
    if (Math.hypot(w.x - b.x, w.z - b.z) > 0.35) { b.crouch = false; w.n = (w.n || 0) + dt; if (w.n > 6) { ai.post = {}; ai.gx = b.x; ai.gz = b.z; ai.gyx = b.x; ai.gy = b.hi ? b.y : undefined; return false; }      // 거기까지 못 간다: 선 자리에서 트인 쪽을 본다
      if (!BA.go(b, w.x, w.z, 2.2, dt, 0.3, w.a, b.hi ? b.y : undefined)) return true;
    }
    ai.gx = b.x; ai.gz = b.z; ai.gyx = b.x; ai.gy = b.hi ? b.y : undefined;
    b.aim = b.ai.role !== 'keeper';
    return false;
  }
  function scan(b, dt, base) {
    const ai = b.ai;
    b.speed = 0;
    if ((ai.lookT -= dt) <= 0) { ai.lookT = 1.2 + rnd() * 2.6; ai.look = base !== undefined ? base + (rnd() - 0.5) * 1.3 : ai.tier < 2 && rnd() < 0.7 ? window8(b) : b.yaw + (rnd() - 0.5) * 3.4; }
    BA.turn(b, b.faceTo !== null ? b.faceTo : ai.look, 3.2, dt);
  }
  /* 먼 길: 차가 있으면 탄다. 도착하면 true */
  function travel(b, dt, speed, arrive) {
    const ai = b.ai, d = Math.hypot(ai.gx - b.x, ai.gz - b.z);
    if (ai.car && (ai.car.driver || ai.car.remote || G.now > ai.carT)) ai.car = null;
    if (!ai.car && d > (ai.role === 'driver' ? 120 : 230) && (ai.carQ = (ai.carQ || 0) - dt) <= 0) { ai.carQ = 4 + rnd() * 3; ai.car = BA.findCar(b, ai.gx, ai.gz, d); if (ai.car) { ai.car.want = b; ai.carT = G.now + 28; } }
    if (ai.car) {
      const v = ai.car;
      ai.st = 'move';
      if (Math.hypot(v.x - b.x, v.z - b.z) < 3.1) { if (!BA.takeWheel(b, v)) ai.car = null; return false; }
      BA.go(b, v.x, v.z, 5.9, dt, 2.4);
      if (ai.fail) { ai.car = null; ai.noCar = G.now + 40; ai.fail = false; }
      return false;
    }
    const face = b.faceTo !== null ? b.faceTo : ai.lookT > 0 && ai.nT > G.now - 3 ? ai.look : undefined;
    if (ai.lookT > 0) ai.lookT -= dt;
    b.crouch = false;
    return BA.go(b, ai.gx, ai.gz, face !== undefined ? Math.min(speed, 4.2) : speed, dt, arrive, face, BA.goalY(ai));
  }
  /* 스스로 길을 정하는 봇(개인전의 봇, 분대의 앞장) */
  function lead(b, dt) {
    const ai = b.ai, now = G.now;
    if ((ai.dT = (ai.dT || 0) - dt) <= 0) {
      ai.dT = 0.8 + rnd() * 0.5;
      if (ai.goal !== 'zone' && ai.goal !== 'flee' && mustGo(b)) { ai.goal = ''; ai.it = null; }
      else if (ai.goal === 'zone') { const Z = G.zone; if (Math.hypot(ai.gx - Z.ncx, ai.gz - Z.ncz) > Z.nr) ai.goal = ''; }
      if (ai.goal !== 'flee' && !ai.it && !G.outsideZone(b.x, b.z)) { const c = ai.goal !== 'zone' || G.zone.state === 'wait' ? BA.spotItem(b, 12) : null; if (c && BA.lootValue(b, c.kind, c.hp) > (ai.goal === 'zone' ? 30 : 0)) { ai.it = c; ai.itT = now; c.want = b; ai.pk = 0; } }
    }
    if ((!ai.goal && !ai.it) || now > ai.gT) { ai.it = null; decide(b); }
    const g = ai.goal, d = Math.hypot(ai.gx - b.x, ai.gz - b.z);
    ai.ar = 0;
    if (ai.it || g === 'loot') { if (g === 'loot' && d > 230 && !ai.it) { ai.st = 'move'; travel(b, dt, 5.9, 12); return; } if (BA.loot(b, dt, 5.8)) return; ai.goal = ''; return; }
    if (g === 'flee') {
      ai.st = 'flee'; b.crouch = false;
      if (BA.go(b, ai.gx, ai.gz, 6.1, dt, 1.2, undefined, BA.goalY(ai)) || ai.fail) { ai.goal = b.hp < 75 && (b.meds > 0 || b.bandages > 0) ? 'hold' : ''; ai.fail = false; ai.gT = now + 12; ai.holdT = 5 + rnd() * 4; ai.gx = b.x; ai.gz = b.z; }
      return;
    }
    if (g === 'hold') {
      ai.st = 'hold';
      if (!ai.at && (d > 1.4 || Math.abs((BA.goalY(ai) || b.y) - b.y) > 1.2) && !ai.fail) { b.crouch = false; BA.go(b, ai.gx, ai.gz, d > 25 ? 5.6 : 3.6, dt, 1.2, undefined, BA.goalY(ai)); return; }
      ai.at = true;                                          // 다 왔다: 여기서부터 창가나 문으로 몇 걸음 옮겨도 도로 끌려오지 않는다
      if (ai.tier < 2 && post(b, dt)) return;
      b.crouch = !b.hi && !(ai.post && ai.post.a !== undefined);      // 위층이나 창가에서는 서서 밖을 살핀다
      scan(b, dt, ai.post && ai.post.a !== undefined ? (b.hi && ai.stL ? ai.stY : ai.post.a) : undefined);
      if ((ai.holdT -= dt) <= 0) ai.goal = '';
      return;
    }
    ai.st = 'move';
    if (g === 'hunt') {
      if (travel(b, dt, d > 45 ? 5.6 : 3.4, 4) || ai.fail) { ai.goal = 'hold'; ai.at = false; ai.gx = b.x; ai.gz = b.z; ai.post = {}; ai.kx = ai.nx; ai.kz = ai.nz; ai.ky = b.y + 1.2; const c = b.hi || Math.hypot(ai.nx - b.x, ai.nz - b.z) < 7 ? null : BA.findCover(b, true); if (c) { ai.gx = c.x; ai.gz = c.z; } ai.holdT = 2.5 + rnd() * 4; ai.look = Math.atan2(ai.nx - b.x, ai.nz - b.z); ai.lookT = 1.5; ai.fail = false; }
      return;
    }
    if (travel(b, dt, g === 'zone' ? 6 : 5.4, 3) || ai.fail) { ai.goal = ''; ai.fail = false; }
  }

  /* 앞장서는 사람(L) 곁의 느슨한 대형: 왼쪽 뒤와 오른쪽 뒤로 4~5 m 떨어져 따라가며 저마다 다른 쪽을 본다. 한가하면 둘레의 물자를 챙긴다 */
  const OFF = [[-4.2, -2.4], [4.4, -3.4], [0.6, -6]], CALL = 15;
  function follow(b, L, dt) {
    const ai = b.ai, ly = L.isPlayer ? Math.atan2(L.fx, L.fz) : L.yaw, lx = tx(L), lz = tz(L), far = Math.hypot(lx - b.x, lz - b.z), ls = L.speed || 0, hum = BA.human(L);
    if (ai.L !== L) { ai.L = L; ai.fy = ly; ai.still = 0; ai.goal = ''; }
    ai.still = ls < 0.8 ? ai.still + dt : 0;
    ai.fy += G.angDiff(ai.fy, ly) * (1 - Math.exp(-(ls > 1 ? 1.6 : 0.25) * dt));       // 고개를 휙휙 돌릴 때마다 자리를 옮기지 않는다
    /* 앞장서는 사람이 차를 몰면 달려가서 탄다. 차가 먼저 떠났으면 2.5초 뒤에 따라붙어 탄 것으로 친다 */
    const lv = L.isPlayer ? L.vehicle : L.isRemote ? (L.veh >= 0 ? G.vehicles[L.veh] : null) : L.drive ? L.ride : L.ai && L.ai.car && far < 90 ? L.ai.car : null;
    if (lv) {
      ai.st = 'move'; ai.it = null; b.crouch = false;
      const d = Math.hypot(lv.x - b.x, lv.z - b.z);
      b.carT = lv.driver && far > 25 ? (b.carT || 0) + dt : 0;
      if (lv.driver && (d < 4.2 || (b.carT > 2.5 && (hum || ai.tier > 0)))) { if (BA.board(b, lv)) return; }
      BA.go(b, lv.x, lv.z, 6.3, dt, 3);
      if (far > 130) BA.regroup(b, L, far, dt);
      return;
    }
    b.carT = 0;
    BA.regroup(b, L, far, dt);
    /* 물자: 앞장서는 사람이 천천히 움직이거나 멈춰 있으면 둘레에서 챙긴다 */
    if ((ai.brT = (ai.brT || 0) - dt) <= 0) { ai.brT = 1; ai.bare = BA.gear(b) < 40; }      // 아직 총을 못 갖췄으면 더 멀리까지 흩어져 뒤진다
    const called = hum && G.now - (b.folT || -99) < CALL;     // '따라와'라고 불렀다: 하던 일을 접고 바짝 붙는다(sqtalk.js)
    if (called && (ai.it || ai.goal === 'loot')) { ai.it = null; ai.goal = ''; ai.lsT = 3; }
    /* 총이 없는 봇은 앞장선 사람이 뛰어가는 동안에도 45 m 안에서는 총부터 집고 뒤따라 뛴다. 다친 봇이 찾은 치료 물품(ai.aid)도 마찬가지 */
    const bare = ai.bare && !called, aid = !!ai.it && ai.it === ai.aid && far < 45, loose = (bare || aid) && far < (hum ? 45 : 96);
    const R = hum ? (bare ? 45 : 24) : bare ? 90 : 44, zoneOk = !G.outsideZone(b.x, b.z), LV = G.levelAt ? G.levelAt(lx, L.y, lz) : null, apart = !!LV && (LV.b !== b.hi || Math.abs(L.y - b.y) > 1.6) && !loose;
    if (ai.it && !aid && (apart || Math.hypot(ai.it.x - lx, ai.it.z - lz) > R + 2)) ai.it = null;      // 앞장선 사람이 그 물건에서 멀어졌거나 층계를 올라갔다
    if (ai.goal === 'loot' && (apart || far > R + 6)) { ai.goal = ''; ai.lsT = 4; }            // 너무 떨어졌다: 뒤지기를 그만두고 곁으로 간다
    if (zoneOk && !apart && !called && far < R + 6 && (loose || (hum ? ls < 5 || far < 12 : L.ai && L.ai.goal !== 'zone' && L.ai.goal !== 'flee'))) {
      ai.ax = lx; ai.az = lz; ai.ar = R;
      if (!ai.it && ai.goal !== 'loot' && far < R * 0.7 && (ai.lsT = (ai.lsT || 0) - dt) <= 0) { ai.lsT = 1.6 + rnd(); if (BA.gear(b) < 74 && (ai.still > 2 || BA.gear(b) < 40 || !hum) && BA.seek(b, lx, lz, R)) ai.goal = 'loot'; }
      if (!ai.it && (ls < 2 || bare) && (ai.lkT = (ai.lkT || 0) - dt) <= 0) { ai.lkT = 0.8 + rnd() * 0.6; const it = BA.spotItem(b, bare ? 30 : 17, lx, lz, R, bare && ls > 2 ? 60 : 0); if (it) { ai.it = it; ai.itT = G.now; it.want = b; ai.pk = 0; } }
      if (ai.it || ai.goal === 'loot') { if (BA.loot(b, dt, loose ? 6 : 5)) return; }
    } else { ai.it = null; if (ai.goal === 'loot') ai.goal = ''; }
    const o = OFF[b.slot % 3] || OFF[0], sy = Math.sin(ai.fy), cy = Math.cos(ai.fy), tight = !zoneOk || called ? 0.6 : 1;
    let gx = lx + cy * o[0] * tight + sy * o[1] * tight, gz = lz - sy * o[0] * tight + cy * o[1] * tight, arrive = 1.6;
    if (far < 40 && (!G.navFree(gx, gz) || ((ai.ncT = (ai.ncT || 0) - dt) <= 0 && ((ai.ncT = 0.5), (ai.nc = !G.navClear(lx, lz, gx, gz)), false)) || ai.nc)) { gx = lx; gz = lz; arrive = 2.6; }      // 내 자리가 벽 속이나 벽 너머면 곁으로 바짝 간다
    /* 앞장선 사람이 위층에 있으면 그 층으로 따라 올라간다(길이 없으면 한동안 밑에서 기다린다) */
    const up = G.levelAt && Math.abs(L.y - b.y) > 1.6 && far < 40 && !(ai.upNo > G.now) ? LV : null, ty = up || b.hi ? L.y : undefined;
    if (up || (b.hi && LV)) { gx = lx; gz = lz; arrive = 2.4; }
    /* 앞장선 사람은 안전 구역 안인데 나는 폭풍 속이다: 뒤에 서지 않고 구역 안쪽 곁으로 간다 */
    const inn = !zoneOk && !up && !b.hi && !G.outsideZone(lx, lz);
    if (inn) { const Z = G.zone, ex = Z.cx - lx, ez = Z.cz - lz, el = Math.hypot(ex, ez) || 1, r = Math.min(5, el), s = (b.slot % 3 - 1) * 2; gx = lx + ex / el * r - ez / el * s; gz = lz + ez / el * r + ex / el * s; if (!G.navFree(gx, gz)) { gx = lx; gz = lz; } arrive = 1.4; }
    const d = Math.hypot(gx - b.x, gz - b.z);
    ai.going = d > (inn ? 1.4 : called ? 2.2 : 4.2) || !!up || (!!b.hi && Math.abs(L.y - b.y) > 1.6) || (ai.going && d > arrive);
    if (ai.stay > G.now) ai.going = false;                    // 거기까지 가는 길이 없다: 잠깐 기다렸다가 다시 찾는다
    ai.st = 'move';
    if (hum && L.isPlayer && ai.still > 1.5 && BA.give(b, dt)) return;      // 내 탄이나 회복 물품이 모자라면 곁으로 와서 나눠 준다
    if (ai.going) {
      b.crouch = false;
      BA.go(b, gx, gz, far > 16 ? 6.4 : far > 8 ? Math.max(4.2, Math.min(6.2, ls + 1.2)) : Math.max(2.4, Math.min(5.5, ls + 0.6)), dt, arrive, b.faceTo !== null ? b.faceTo : undefined, ty);
      if (ai.fail) { ai.fail = false; ai.going = false; ai.stay = G.now + 2.5; if (up) ai.upNo = G.now + 12; }
      return;
    }
    b.crouch = !!L.crouch || (ai.still > 6 && !hum);
    scan(b, dt, ai.fy + (b.slot % 3 === 0 ? -1.1 : b.slot % 3 === 1 ? 1.5 : 2.9));      // 왼쪽 앞, 오른쪽, 뒤를 나눠 본다
  }
  /* 쓰러진 동료를 일으키고도 둘 다 살아 나올 수 있는가: 거기까지 뛰고, 일으키고, 폭풍 밖으로 나올 때까지의 시간을 어림한다 */
  function savable(b, dm) {
    const Z = G.zone, x = tx(dm), z = tz(dm), t = Math.hypot(x - b.x, z - b.z) / 6 + G.sq.rev - (b.revT || 0), v = Z.state === 'shrink' ? Math.max(0, Z.r - Z.nr) / Math.max(1, Z.t) : 0, od = Math.hypot(x - Z.cx, z - Z.cz) - Z.r, o2 = od + v * t;
    if (o2 <= 0) return true;
    if (Z.phase >= 2 && o2 > 25) return false;
    const run = o2 / Math.max(1, 5.5 - v), k = b.revT > 0 ? 1.1 : 1.3;
    return b.hp > Z.dps * ((od > 0 ? t : 0) + run) * k && 35 > Z.dps * run * k && dm.hp > (100 / G.sq.bleed + (od > 0 ? Z.dps : 0)) * t;
  }
  /* 다른 동료가 서서 같은 상대를 맡고 있는가 */
  function held(b, t) {
    const P = G.player;
    for (const o of G.bots) if (o !== b && o.team === b.team && o.alive && !o.down && o.mode === 'fight' && o.target === t && o.sees) return true;
    return P.team === b.team && P.alive && !P.down && !!t && t.hitBy === P && Math.hypot(P.hx - b.x, P.hz - b.z) < 40;
  }
  /* 쓰러진 동료를 일으킨다. 적이 있던 쪽이 훤하면 연막부터 친다 */
  function rescue(b, dm, dt) {
    const ai = b.ai, d = Math.hypot(tx(dm) - b.x, tz(dm) - b.z);
    if (!clearFor(b, dm)) {                                   // 누운 자리를 내려다보는 적이 있다: 연막이 닿으면 치고, 아니면 그 적부터 맡는다
      const e = ai.thr;
      b.revT = 0;
      if (e && b.smokes > 0 && ai.thT <= 0 && d < 27 && BA.smoke(b, tx(dm) + (e.x - tx(dm)) * Math.min(0.4, 5 / (Math.hypot(e.x - tx(dm), e.z - tz(dm)) || 1)), tz(dm) + (e.z - tz(dm)) * Math.min(0.4, 5 / (Math.hypot(e.x - tx(dm), e.z - tz(dm)) || 1)))) { ai.okT = G.now + 1.8; ai.ok = false; }
      if (e) { b.mode = 'fight'; b.target = e.who; b.sees = false; ai.foe = e.who; ai.trk = 0; ai.kx = e.x; ai.kz = e.z; ai.ky = e.y - 0.3; ai.seenT = Math.max(e.t, G.now - 1.5); ai.fT = G.now; ai.plan = ''; ai.planT = 0; ai.covT = 0; ai.fleeT = 0; }
      return;
    }
    ai.st = 'revive'; ai.it = null; b.crouch = false;
    if (d < 26 && d > 2.5 && b.smokes > 0 && ai.thT <= 0 && G.now - ai.seenT < 9) BA.smoke(b, tx(dm) + (ai.kx - tx(dm)) * 0.12, tz(dm) + (ai.kz - tz(dm)) * 0.12);
    /* 손이 닿을 만큼(봇끼리 1.1 m, 사람에게는 눈앞을 가리지 않게 1.35 m) 다가가 앉는다. 무엇에 막혀 1초 안에 못 닿으면 1.7 m에서라도 일으킨다 */
    ai.rvN = d < 1.7 ? (ai.rvN || 0) + dt : 0;
    if (!BA.go(b, tx(dm), tz(dm), d < 2.6 ? 3 : 6, dt, b.revT > 0 || ai.rvN > 1 ? 1.7 : BA.human(dm) ? 1.35 : 1.1, undefined, dm.y)) { b.revT = 0; return; }
    b.crouch = true; b.speed = 0; b.revT = (b.revT || 0) + dt; dm.revK = b.revT / G.sq.rev; dm.revAt = G.now; dm.revBy = b;
    BA.turn(b, b.faceTo !== null ? b.faceTo : Math.atan2(tx(dm) - b.x, tz(dm) - b.z), 5, dt);
    if (b.revT < G.sq.rev) return;
    b.revT = 0;
    if (dm.isRemote) { G.net.send({ t: 'rev', to: dm.id, bn: b.name }); dm.down = false; } else G.sqRevive(dm, b);
  }
  /* 지금 일으켜도 되는가: 누운 자리를 볼 수 있는 적이 없거나(0.35초마다 다시 본다), 거의 다 일으켰거나, 피가 얼마 안 남았는데 동료가 엄호하고 있다 */
  function clearFor(b, dm) {
    const ai = b.ai;
    if ((b.revT || 0) > G.sq.rev * 0.75) return true;
    if (!(ai.okT > G.now)) { ai.okT = G.now + 0.35; ai.thr = BA.threat(b, dm); const e = ai.thr, r = e ? Math.hypot(e.x - tx(dm), e.z - tz(dm)) : 0; ai.ok = !e || (dm.hp < 80 && r > 24 && held(b, e.who)) || (dm.hp < 45 && r > 34 && b.hp > 60); }      // 동료가 그 적을 묶어 두고 있거나, 더 기다릴 피가 없다
    return ai.ok;
  }
  /* 쓰러진 동료 dm에게 서 있는 봇 가운데 내가 가장 가까운가 */
  function closest(b, dm) {
    const d0 = Math.hypot(tx(dm) - b.x, tz(dm) - b.z);
    for (const o of G.bots) if (o !== b && o.team === b.team && o.alive && !o.down && !o.drop && !o.fall && !(o.mode === 'fight' && o.sees && G.now - (o.ai.hitT || -9) < 3) && Math.hypot(tx(dm) - o.x, tz(dm) - o.z) < d0) return false;
    return true;
  }
  /* 기절: 피가 빠지는 동안 가까운 동료 쪽으로 긴다. 다 빠지면 쓰러진다 */
  function crawl(b, dt) {
    b.hp -= (100 / G.sq.bleed) * dt + (G.outsideZone(b.x, b.z) ? G.zone.dps * dt : 0);
    if (b.hp <= 0) { G.killBot(b, b.downBy || G.BLEED); return; }
    if (G.now - (b.revAt || 0) > 0.5) b.revK = 0;
    let m = null, md = 1e9;
    G.sqEach((x) => {
      if (x === b || x.team !== b.team || !x.alive || x.down) return;
      const d = Math.hypot(tx(x) - b.x, tz(x) - b.z);
      if (d < md) { md = d; m = x; }
    });
    b.speed = 0; b.aim = false; b.crouch = true; b.prone = false; b.lean = 0; b.pitch = 0; b.air = false; b.ai.st = 'down';
    /* 쏜 쪽에서 안 보이는 가까운 자리가 있으면 그리로 먼저 긴다(동료가 일으키러 올 수 있게) */
    const ai = b.ai, by = b.downBy;
    if (ai.crw === undefined && BA.covLeft > 0) {
      ai.crw = null;
      if (by && by.alive !== false && by !== b && !b.hi && Math.hypot(tx(by) - b.x, tz(by) - b.z) > 7) { ai.kx = tx(by); ai.kz = tz(by); ai.ky = BA.chest(by); const c = G.los(b.x, b.y + 0.5, b.z, ai.kx, ai.ky + 0.3, ai.kz) ? BA.findCover(b, false) : null; if (c && c.r < 9 && G.navClear(b.x, b.z, c.x, c.z)) { ai.crw = c; c.T = 16; } }
    }
    if (ai.crw && !(b.revK > 0)) {
      const c = ai.crw, dx = c.x - b.x, dz = c.z - b.z;
      if ((c.T -= dt) > 0 && Math.hypot(dx, dz) > 0.5) { BA.turn(b, Math.atan2(dx, dz), 3, dt); BA.step(b, dx, dz, 0.8, dt); return; }
      if (md > 14 && c.T > -20) return;                      // 숨은 자리에서 기다린다
    }
    if (m && md > 2.2 && !(b.revK > 0)) {
      const dx = tx(m) - b.x, dz = tz(m) - b.z;
      BA.turn(b, Math.atan2(dx, dz), 3, dt);
      BA.step(b, dx, dz, 0.8, dt);
    }
  }

  /* ── 한 걸음 ── */
  const NOFEAR = { smoke: 1 };
  function act(b, dt) {
    const ai = b.ai, t = b.target;
    if (b.alertT > 0) b.alertT -= dt;
    if (ai.crw !== undefined) ai.crw = undefined;             // 다시 일어섰다
    if (b.vaultCd > 0) b.vaultCd -= dt;
    if (b.flinchT > 0) { b.flinchT -= dt; ai.hitT = G.now; }
    if (ai.thT > 0) ai.thT -= dt;
    if (b.boost > 0) { b.boost -= dt / 1.5; if (b.hp < 100) b.hp = Math.min(100, b.hp + dt); }
    if (b.ride) { BA.riding(b, dt); return; }                // 차에 타고 있다
    if (b.vault) { BA.vaulting(b, dt); return; }
    b.speed = 0; b.aim = false; b.pitch = 0; b.lean = 0; b.prone = false;
    ai.sup = Math.max(0, (ai.sup || 0) + (b.flinchT > 0 ? 2.4 : -0.5) * dt); if (ai.sup > 1.6) ai.sup = 1.6;      // 스치는 총알의 압박: 2~3초에 풀린다
    /* 섬광에 눈이 멀었다: 비틀거리며 뒷걸음친다 */
    if (b.blindT > 0) {
      if (!G.updateFlash) b.blindT -= dt;                    // 남은 시간은 flash.js가 잰다
      b.sees = false; ai.trk = 0; ai.st = 'blind'; b.healT = 0;
      if ((b.strafeT -= dt) <= 0) { b.strafeT = 0.5 + rnd() * 0.6; ai.look = b.yaw + (rnd() - 0.5) * 2.4; }
      BA.turn(b, ai.look, 2.5, dt); BA.step(b, -Math.sin(b.yaw), -Math.cos(b.yaw), 1.4, dt);
      return;
    }
    if (BA.swim(b, dt)) return;                               // 깊은 물에 빠졌으면 뭍부터 찾는다
    /* 가까이(6.5 m 안) 굴러온 투척물: 알아채는 데 0.4~0.7초, 그 뒤 반대쪽으로 뛴다 */
    let ng = null;
    for (const g of G.nadeList) {
      if (!g.on || NOFEAR[g.kind]) continue;
      const gx = b.x - g.x, gz = b.z - g.z;
      if (gx * gx + gz * gz < 42 && Math.abs(g.y - b.y) < 4) { ng = g; break; }
    }
    if (!ng) b.nadeT = 0;
    else if ((b.nadeT = (b.nadeT || 0) + dt) > 0.35 + (1 - b.skill) * 0.7) {
      const gx = b.x - ng.x, gz = b.z - ng.z;
      b.crouch = false; b.healT = 0; ai.cov = null; ai.st = 'flee';
      BA.turn(b, Math.atan2(gx, gz), 9, dt); BA.step(b, gx || 0.1, gz, 5.8, dt);
      return;
    }
    /* 불길 속이거나 화산탄이 떨어지는 구역: 빠져나온다 */
    if (G.burning && ((ai.fbT = (ai.fbT || 0) - dt) <= 0)) { ai.fbT = 0.2; ai.hotY = G.burning(b.x, b.z) ? ai.hotY === undefined ? outOfFire(b) : ai.hotY : undefined; }
    if (ai.hotY !== undefined) { b.crouch = false; b.healT = 0; ai.st = 'flee'; BA.turn(b, ai.hotY, 9, dt); BA.step(b, Math.sin(ai.hotY), Math.cos(ai.hotY), 6, dt); return; }
    if (b.healT > 0) { BA.healing(b, dt); return; }
    if (b.mode !== 'fight' && (ai.bdT = (ai.bdT || 0) - dt) <= 0) { ai.bdT = 0.6; ai.bd = BA.danger(b); }
    if (ai.bd && b.mode !== 'fight') { ai.it = null; BA.leave(b, 6.1, dt, !(ai.bwT > G.now)); ai.bwT = G.now + 5; return; }
    /* 쓰러진 동료: 눈앞에 적이 없으면 바로 챙긴다. 적이 보이면 싸움이 먼저다. 피가 4분의 1쯤 빠졌을 때 다른 동료가 그 적을 맡고 있고 적이 25 m 밖이면 가장 가까운 한 명이 달려간다(나머지는 엄호).
       총에 맞고 있는 동안에는 일으키지 않는다. 다 일으켜 갈 때만 마저 한다 */
    const SQ = G.sq.on, shot = (G.now - (ai.hitT || -99) < 2 || ai.sup > 0.6) && !((b.revT || 0) > G.sq.rev * 0.7);
    if (SQ && b.mode === 'fight' && !shot) {
      const dn = G.sqDownMate(b, 60), el = G.now - ai.seenT, d = t ? Math.hypot(tx(t) - b.x, tz(t) - b.z) : 1e9;
      if (dn && savable(b, dn) && clearFor(b, dn) && closest(b, dn) && ((!b.sees && el > 1.1) || (dn.hp < 86 && d > 18 && (held(b, t) || (!ai.thr && Math.hypot(tx(dn) - b.x, tz(dn) - b.z) < 14))))) { b.mode = 'roam'; b.target = null; b.sees = false; ai.cov = null; ai.fleeT = G.now + 2.5; }
    }
    if (b.mode === 'fight') { BA.fight(b, dt); if (b.mode === 'fight') { b.revT = 0; return; } }
    if (ai.plan) { ai.plan = ''; ai.cov = null; }
    ai.trk = Math.max(0, ai.trk - dt);
    if (ai.swT > 0) ai.swT -= dt;
    if ((b.mags[b.weapon] || 0) < BA.gun(b.weapon).mag * 0.7) BA.reload(b);
    BA.reloading(b, dt);
    const out = G.outsideZone(b.x, b.z), dm = SQ && !shot ? G.sqDownMate(b, 60) : null;
    if (dm && savable(b, dm)) { rescue(b, dm, dt); return; }
    b.revT = 0;
    if (b.hp < 74 && !out && !(ai.fleeT > G.now) && G.now - ai.hurtT > 1.6 && G.now - ai.seenT > 2) {      // 다쳤고 눈앞에 적이 없으면 치료한다. 방금까지 적이 있던 쪽이 훤히 보이면 가릴 데로 먼저 간다
      if (G.now - ai.seenT < 25 && !b.hi && !(ai.hcT > G.now) && (b.meds > 0 || b.bandages > 0) && G.los(b.x, b.y + 0.8, b.z, ai.kx, ai.ky + 0.3, ai.kz)) {
        const c = BA.findCover(b, false);
        if (c || BA.covLeft > 0) ai.hcT = G.now + 9;
        if (c && c.r > 0.8) { ai.goal = 'flee'; ai.gx = c.x; ai.gz = c.z; ai.gyx = NaN; ai.gT = G.now + 6; ai.it = null; }
      }
      if (!(ai.hcT > G.now + 3 && ai.goal === 'flee') && BA.heal(b)) return;
    }
    if (b.hp < 97 && b.drinks > 0 && !out && G.now - ai.hurtT > 4 && !(b.boost > 20) && BA.heal(b)) return;
    if (b.hp < 60 && !out && !(b.meds > 0) && !(b.bandages > 0) && !ai.it && (ai.aidT = (ai.aidT || 0) - dt) <= 0) seekAid(b);
    /* 분대원이 핑으로 가리킨 곳: 10초 동안 그곳을 지킨다 */
    const pg = b.ping && G.now - b.ping.t < 10 && !out ? b.ping : null;
    if (pg) {
      ai.st = 'move'; b.crouch = false; ai.it = null;
      if (BA.go(b, pg.x + (b.slot % 2 ? 1.6 : -1.6), pg.z + (b.slot % 2 ? 0.8 : -0.8), 5.9, dt, 1.5)) { b.crouch = true; scan(b, dt, Math.atan2(b.x - pg.x, b.z - pg.z)); }
      return;
    }
    let L = SQ ? G.sqLeader(b) : null;
    if (SQ && !L) { const q = G.sqDownMate(b, 45, true); if (q && savable(b, q)) L = q; }      // 앞장인 나 말고 누가 일으키는 중이면 곁을 지킨다(폭풍 속에 버티고 서지는 않는다)
    /* 화산탄을 피해 막 나왔다: 도로 들어가지 않고 가장자리에서 잦아들기를 기다린다 */
    if (ai.bwT > G.now && !out && G.inBarrage && G.inBarrage(b.x, b.z, 30) && !(L && Math.hypot(tx(L) - b.x, tz(L) - b.z) > 40) && !BA.late(b)) { ai.st = 'hold'; ai.bwT = Math.max(ai.bwT, G.now + 0.5); b.crouch = true; scan(b, dt); return; }
    if (ai.goal === 'flee' && L) { ai.st = 'flee'; b.crouch = false; if (BA.go(b, ai.gx, ai.gz, 6.1, dt, 1.2, undefined, BA.goalY(ai)) || ai.fail || G.now > ai.gT) { ai.goal = ''; ai.fail = false; } return; }
    /* 앞장선 사람이 폭풍 속에 가만히 서 있다(자리를 비웠거나 버티는 중이다): 곁에서 함께 쓰러지지 않고 혼자 안전 구역으로 빠진다. 그 사람이 안으로 들어오면 다시 따른다 */
    if (L && (L.isPlayer || L.isRemote) && G.outsideZone(tx(L), tz(L))) {
      if (!ai.solo && out && (b.hp < 45 || ai.still > 8) && !(G.now - (b.folT || -99) < CALL)) { ai.solo = true; ai.goal = ''; ai.it = null; if (G.sqSay) G.sqSay(b, '폭풍을 벗어난다'); }
    } else ai.solo = false;
    if (L && !ai.solo) follow(b, L, dt); else lead(b, dt);
  }
  /* 다쳤는데 치료할 것이 없다: 둘레 40 m의 회복 물품을 찾아가고, 사람과 한 분대면 한 번 말한다 */
  function seekAid(b) {
    const ai = b.ai, it = BA.spotAid(b, 40);
    ai.aidT = it ? 6 : 3;
    if (it) { ai.it = ai.aid = it; ai.itT = G.now; it.want = b; ai.pk = 0; }
    if (G.sq.on && G.sqHuman(b.team) && G.sqSay && !(G.now - (b.aidSay || -999) < 75)) { b.aidSay = G.now; G.sqSay(b, it ? '붕대 찾으러 간다' : '붕대가 필요하다'); }
  }
  /* 한 분대의 봇이 한자리에 겹쳐 서지 않게 조금씩 떨어뜨린다 */
  const q0 = { x: 0, z: 0 };
  function spread(b, dt) {
    if (b.team < 0 || b.ride || b.vault || b.down) return;
    for (const o of G.bots) {
      if (o === b || o.team !== b.team || !o.alive || o.down || o.ride || o.drop || o.fall || Math.abs(o.y - b.y) > 1) continue;
      const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz);
      if (d >= 0.8) continue;
      const a = d < 0.03 ? b.id * 2.4 : Math.atan2(dx, dz), k = b.ai.tier > 1 ? Math.min(0.8 * dt, (0.8 - d) * 0.6) : Math.min(0.9, (0.8 - d) * 3) * dt;      // 가까울수록 빨리 비킨다(닿는 순간 툭 밀리지 않게)
      for (const s of [0, 1.3, -1.3]) {                       // 뒤가 막혔으면 옆으로
        q0.x = b.x + Math.sin(a + s) * k; q0.z = b.z + Math.cos(a + s) * k;
        if (b.hi ? G.pushOut(q0, b.y, 0.27) || Math.abs(G.standAt(q0.x, q0.z, b.y + 0.1) - b.y) > 0.3 : !G.navClear(b.x, b.z, q0.x, q0.z)) continue;
        b.x = q0.x; b.z = q0.z;
        break;
      }
    }
  }
  function outOfFire(b) {
    let best = rnd() * 6.283, bs = -1;
    for (let i = 0; i < 8; i++) { const a = i * 0.785 + rnd() * 0.3; let s = 0; for (const r of [2, 4, 6, 8]) if (!G.burning(b.x + Math.sin(a) * r, b.z + Math.cos(a) * r)) s++; if (!G.navClear(b.x, b.z, b.x + Math.sin(a) * 5, b.z + Math.cos(a) * 5)) s -= 2; if (s > bs) { bs = s; best = a; } }
    return best;
  }

  /* VR 출발 발판 위에서 기다리는 동안: 분대원 봇이 내 곁에 서 있는다(판은 아직 굴러가지 않는다) */
  G.updatePadMates = function (dt) { for (const b of G.bots) if (b.alive && b.drop) BA.dropFollow(b, dt); };
  const WIN = { speed: 0, crouch: false, air: false, aim: false, pitch: 0, low: -1, cheer: true, smile: true };      // 우승한 봇의 환호 자세
  /* 가장 가까운 사람까지의 거리 */
  function toHuman(b) {
    const P = G.player;
    let d = Math.hypot(b.x - P.hx, b.z - P.hz);
    if (!G.solo) for (const o of G.others) if (o.seen) d = Math.min(d, Math.hypot(b.x - o.x, b.z - o.z));
    return d;
  }
  /* 보이는 자리: 여러 프레임 몫을 한 번에 움직인 봇은 지난 자리에서 이번 자리까지 이어 그린다. posed 1: 자세를 매 프레임 잡는 봇(60 m 밖은 두세 프레임에 한 번), 2: 움직일 때만 잡는 먼 봇 */
  function draw(b, dt, k, dP, vis, posed) {
    const ai = b.ai, g = b.g;
    g.visible = dP < vis;
    if (!g.visible) return;
    if (k >= 1) g.position.set(b.x, b.y, b.z); else g.position.set(ai.px + (b.x - ai.px) * k, ai.py + (b.y - ai.py) * k, ai.pz + (b.z - ai.pz) * k);
    g.rotation.y = k >= 1 ? b.yaw : g.rotation.y + G.angDiff(g.rotation.y, b.yaw) * 0.3;
    G.lodDist(b.av, b.down ? 0 : dP);
    /* 내 등 뒤의 봇은 몸짓을 네 프레임에 한 번만 잡는다(자세 잡기가 봇 셈의 절반을 넘는다) */
    const P = G.player, back = posed !== 2 && dP > 7 && P.alive && G.state === 'play' && (b.x - P.hx) * P.fx + (b.z - P.hz) * P.fz < dP * 0.1;
    const q = back ? 4 : posed === 2 || dP < 60 ? 1 : dP < 160 ? 2 : 3;
    if (posed && (q === 1 || (frame + b.id) % q === 0)) G.poseAvatar(b.av, b, dt * q);
  }
  G.updateBots = function (dt) {
    const Z = G.zone, P = G.player, L = G.bots, vis = Math.max(120, Math.min(720, (G.scene.fog ? G.scene.fog.far : 460) * 1.04));
    const SQ1 = G.sq.on;
    frame++;
    BA.navLeft = 1; BA.covLeft = 1; BA.rtLeft = 1;
    pace(dt); BA.listen(dt);
    for (let i = 0; i < L.length; i++) {
      const b = L[(i + frame) % L.length];                    // 길 찾기처럼 한 프레임에 한 번뿐인 일이 늘 앞 번호에게만 돌아가지 않게 순서를 돌린다
      if (!b.alive) {                                         // 쓰러지고, 가라앉고, 사라진다
        if (b.g.visible) {
          G.dropBody(b, dt);
          if (b.deadT > 5) b.g.position.y -= dt * 0.35;
          if (b.deadT > 9) b.g.visible = false;
        }
        continue;
      }
      if (!b.ai || b.ai.n !== BA.n) adopt(b);
      const ai = b.ai;
      if (b.drop) { BA.dropFollow(b, dt); continue; }         // 사람과 함께 내려오는 중
      const dP = Math.hypot(b.x - P.hx, b.z - P.hz);
      if (b.fall) { BA.falling(b, dt); if (!b.hide) draw(b, dt, 1, dP, vis, 1); continue; }
      if (G.decided) {                                        // 판이 끝났다: 남은 우승자들은 싸움을 멈추고 총을 머리 위로 치켜들며 환호한다(폭풍 피해도 더는 없다)
        if (b.ride) G.botLeave(b);
        b.speed = 0; WIN.low = -1.05 + Math.sin((G.now || 0) * 5 + b.x) * 0.06; WIN.weapon = b.weapon;
        G.poseAvatar(b.av, WIN, dt); b.g.visible = dP < vis; G.lodDist(b.av, dP);
        continue;
      }
      /* 멀수록 드문드문 굴린다. 차를 모는 봇은 조금 더 자주 */
      const dh = G.solo ? dP : toHuman(b), tier = (ai.tier = dh < NEAR ? 0 : dh < MID ? 1 : 2), ev = tier === 0 ? 1 : tier === 1 ? 2 : b.ride ? 3 : 6;
      ai.acc += dt;
      ai.fr = (ai.fr || 0) + 1;
      if (ai.fr < ev) { if (dP < vis) draw(b, dt, (ai.fr + 1) / ev, dP, vis, tier < 2 && dP < 160 ? 1 : 0); continue; }
      const sd = Math.min(0.25, ai.acc);
      ai.acc = 0; ai.fr = 0;
      ai.px = b.x; ai.py = b.y; ai.pz = b.z;
      if (G.outsideZone(b.x, b.z) && !b.down) { b.hp -= Z.dps * sd; if (b.hp <= 0) { if (!G.sqKnock(b, G.STORM)) G.killBot(b, G.STORM); continue; } }
      if (b.down) { if (b.ride) G.botLeave(b); crawl(b, sd); if (!ai.stF) ai.velx = ai.velz = 0; if (!ai.trF) ai.yw = 0; ai.stF = ai.trF = false; ai.yp = b.yaw; if (!b.alive) continue; }
      else {
        b.thinkT -= sd;
        if (b.thinkT <= 0) { b.thinkT = (tier > 1 ? 0.55 : 0.3) + rnd() * 0.3; think(b); }
        act(b, sd);
        if (!b.alive) continue;
        BA.settle(b, sd);                                      // 멈춤·돌기·앉기에 관성을 준다(botmove.js)
        if (SQ1) spread(b, sd);
      }
      if (b.x - b.x !== 0 || b.y - b.y !== 0 || b.z - b.z !== 0 || b.yaw - b.yaw !== 0) {      // 숫자가 아닌 자리가 섞이면 그 봇은 판이 끝날 때까지 사라진다: 지난 자리로 되돌리고 알린다
        if (!BA.nan) console.warn('봇 자리가 깨졌다', b.id, b.name, ai.st, b.mode, ai.plan);
        BA.nan = (BA.nan || 0) + 1;
        b.x = ai.px; b.y = ai.py; b.z = ai.pz; if (b.yaw - b.yaw !== 0) b.yaw = 0; b.vault = null; ai.path = null; ai.rx = 1e9; ai.mx = ai.mz = ai.sp = ai.velx = ai.velz = ai.yw = 0; ai.yp = undefined;
      }
      b.state = ai.st;
      if (!b.ride) b.sit = false;
      b.reloadT = ai.rl > 0 ? ai.rl : 0; b.healKind = b.healT > 0 ? b.healK : null;      // 몸짓(pmarms.js)이 읽는 값: 장전, 치료
      /* 고개: 가까이(5.5 m 안) 있는 분대원인 내가 이쪽을 보면 마주 본다. 그 밖에는 알아서 둘레를 살핀다 */
      b.headYaw = undefined;
      if (tier === 0 && !b.aim && dP < 5.5 && G.state === 'play' && G.mate(b, P)) {
        const hx = P.hx - b.x, hz = P.hz - b.z, hd = dP || 1;
        if (-(hx * P.fx + hz * P.fz) / hd > 0.75) b.headYaw = G.clamp(G.angDiff(b.yaw, Math.atan2(hx, hz)), -1.2, 1.2);
      }
      const each = ev === 1 || (tier < 2 && dP < 160);
      draw(b, each ? dt : sd, ev > 1 ? 1 / ev : 1, dP, vis, each ? 1 : 2);
    }
  };
  /* 남이 굴리는 판: 지난 판의 기억은 버리고 새로 채워 둔다. 이 화면에서 한 번도 판을 굴린 적이 없어도, 도중에 방장을 이어받으면 바로 이 값들로 봇을 굴린다(봇마다의 기억은 adopt가 새로 만든다) */
  G.on('match', () => { if (G.puppet()) BA.reset(G.botsUsed || G.bots.length); });
  /* 방장을 이어받았거나 기억이 없는 봇: 지금 차림 그대로 다시 생각하게 한다 */
  function adopt(b) {
    BA.fresh(b);
    if (!b.guns) b.guns = ['pistol'];
    if (b.weapon && b.guns.indexOf(b.weapon) < 0) b.guns.push(b.weapon);
    b.mags = b.mags || {}; b.res = b.res || {};
    for (const id of b.guns) { const g = BA.gun(id); if (b.mags[id] === undefined) b.mags[id] = g.mag; if (b.res[id] === undefined) b.res[id] = id === 'pistol' ? 999 : g.mag * 3; }
    if (b.diff === undefined) b.diff = G.sqHuman(b.team) ? 1 : G.clamp(G.opt.diff | 0, 0, 2);
    b.foe = !G.sqHuman(b.team); b.quiet = b.quiet || 1; b.sight = b.sight || 1; b.drive = false; b.fires = b.fires || 0; b.smokes = b.smokes || 0; b.flashes = b.flashes || 0; b.drinks = b.drinks || 0; b.blindT = 0;
    b.fall = null; b.hide = false;
    const h = Math.max(G.floorAt(b.x, b.z), -0.9), L = G.levelAt && G.levelAt(b.x, b.y, b.z);
    b.hi = L ? L.b : null;
    if (!L && b.y > h + 3) b.fall = { x: b.x, z: b.z, on: true, t: 0, T: (b.y - h) / 9, x0: b.x, y0: b.y, z0: b.z, w: 0 };
  }
})();
