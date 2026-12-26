/* 잿빛 고리 · flight2 — 비행선에 함께 탄 사람들: 봇이 내릴 곳과 뛰어내릴 때를 고르고, 떨어지고, 날개로 내려앉는다. 갑판에 선 모습과 날개 그림, 스쳐 가는 구름과 바람 줄기도 여기서 그린다.
   botai.js와는 b.drop(내려오는 중)·G.sqLeader(따라갈 사람)로만 이어진다: 날고 있는 봇에게는 그 봇만의 길잡이(b.fly)를 따라갈 사람으로 돌려준다.
   봇마다 내려오는 길(b.fall)이 따로 있는 봇 코드(botmove.js)와 함께 쓰면, 그 길에 여기서 셈한 자리를 적어 넣는다(착지와 그 뒤는 그쪽이 맡는다) */
(function () {
  'use strict';
  const G = window.G, F = G.flight, K = Math.sqrt(G.DROP / 260), REACH = 330 * K;      // REACH: 봇이 뛰어내린 자리에서 닿을 수 있다고 보는 거리(m)
  const tmp = { x: 0, z: 0 }, tmp2 = { x: 0, z: 0 }, rnd = Math.random;
  let P = null, N = null, lead0 = null, order = [];
  /* 갑판에 서는 자리 [x, z, 보는 쪽(뱃머리에서 잰 각)]: 양쪽 난간에 기대거나 가운데에 모여 있다 */
  const SEAT = [[7.1, 10.6, 1.3], [-7.1, 11.4, -1.2], [-7.1, 7.4, -1.5], [7.1, 6.2, 1.6], [1.7, 7.9, 0.5], [-1.5, 7.2, -0.3], [7.1, 3.4, 1.4], [-7.1, 5.0, -1.7], [3.8, 5.6, 2.4], [0.4, 5.2, 0.2], [-7.1, 3.0, -1.4], [7.1, 0.6, 1.7],
    [-1.7, 2.6, 2.8], [1.6, 2.9, -2.6], [7.1, -2.2, 1.5], [-7.1, -1.6, -1.6], [0.2, 0.2, 0.1], [-4.6, -2.0, 1.1], [7.1, -4.6, 1.4], [-7.1, -4.4, -1.4], [2.7, -2.4, -0.7], [-0.6, -5.2, 0.4]];

  /* ── 내릴 자리 고르기(방장·혼자) ── */
  /* 서 있을 수 있는 빈 땅: 물이 아니고, 벽에 끼지 않고, 하늘이 트였고, 두 쪽 넘게 걸어 나갈 수 있다 */
  function spotNear(x, z, r0, r1) {
    for (let k = 0; k < 16; k++) {
      const a = rnd() * 6.2832, r = r0 + (r1 - r0) * rnd(), q = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }, h = G.floorAt(q.x, q.z);
      if (h < 0.6 || G.pushOut(q, h, 0.6) || (G.navFree && !G.navFree(q.x, q.z)) || G.rayBoxes(q.x, h + 1, q.z, 0, 1, 0, 40) < 39) continue;
      let open = 0;
      for (let i = 0; i < 4; i++) { const w = a + i * 1.5708; if (G.rayBoxes(q.x, h + 0.9, q.z, Math.cos(w), 0, Math.sin(w), 9) > 8) open++; }
      if (open >= 2) return q;
    }
    return null;
  }
  /* 물자가 많고 항로에서 가까운 곳일수록 잘 고른다. 이미 여럿이 고른 곳은 덜 고른다 */
  function places() {
    const out = [], S = G.lootSpots, used = new Uint8Array(S.length), ux = F.vx / F.speed, uz = F.vz / F.speed;
    const add = (x, z, sp, w) => {
      const along = (x - F.ax) * ux + (z - F.az) * uz, lat = Math.abs((x - F.ax) * uz - (z - F.az) * ux), lo = F.speed * F.open, hi = F.speed * F.total, over = along < lo ? lo - along : along > hi ? along - hi : 0;
      const far = G.poiById && G.poiById.islet; if (far && Math.hypot(x - far.x, z - far.z) < 130) return;      // 물 건너 작은 섬에서는 걸어 나올 수 없다
      if (sp.length && Math.hypot(lat, over) < REACH) out.push({ x: x, z: z, sp: sp, lat: lat, s: along, w: w * Math.exp(-Math.pow(lat / (REACH * 0.8), 2)), n: 0 });
    };
    for (const p of G.POI) {
      const sp = [], r = (p.r || 30) * 1.5 + 14;
      for (let i = 0; i < S.length; i++) if (!used[i] && Math.hypot(S[i].x - p.x, S[i].z - p.z) < r) { used[i] = 1; sp.push(S[i]); }
      add(p.x, p.z, sp, Math.pow(sp.length, 0.8));
    }
    for (let i = 0; i < S.length; i++) if (!used[i]) add(S[i].x, S[i].z, [S[i]], 0.4);       // 외딴 집
    return out;
  }
  function pick(L) {
    let sum = 0;
    for (const p of L) sum += p.w / Math.pow(1 + p.n, 1.7);
    let r = rnd() * sum;
    for (const p of L) { r -= p.w / Math.pow(1 + p.n, 1.7); if (r <= 0) return p; }
    return L[L.length - 1] || null;
  }
  /* 봇마다 길잡이를 만든다. ph: 0 갑판, 1 난간을 넘는 중, 2 자유 낙하, 3 날개 활강 */
  function guide(b, x, z) {
    b.fly = { isPlayer: false, isBot: false, alive: true, air: false, x: b.x, y: F.y, z: b.z, yaw: F.yaw, vx: 0, vy: 0, vz: 0, ph: 0, t: 0, tx: x, tz: z, open: (62 + rnd() * 34) * K, side: 1, lx: 0, lz: 0, turn: rnd() < 0.5 ? 1 : -1, redo: 0 };
    if (!b.fall) { b.drop = true; b.dropSeen = false; }
    b.hide = true; b.air = false; b.x = F.x; b.z = F.z; b.y = F.y;
  }
  /* 한 곳에 여럿이 내리면 이미 고른 자리에서 먼 집을 고른다(여섯에 하나는 아무 데나 뛰어든다) */
  let taken = [];
  function apart(sp) {
    let best = sp[(rnd() * sp.length) | 0], bd = -1;
    if (rnd() > 0.16) for (let k = 0; k < 9; k++) { const s = sp[(rnd() * sp.length) | 0]; let d = 90; for (const q of taken) d = Math.min(d, Math.hypot(q.x - s.x, q.z - s.z)); if (d > bd) { bd = d; best = s; } }
    taken.push(best); return best;
  }
  G.flightBots = function () {
    const L = places(), team = {}, SQ = G.sq; taken = [];
    for (const b of G.bots) { b.fly = null; b.mr = null; b.glide = undefined; b.wk = 0; tilt(b, 0); }
    for (const b of G.bots) {
      if (!b.alive || b.drop || b.team === -2) continue;        // 사람과 한 분대인 봇은 그 사람을 따라 뛰어내린다
      const key = SQ.on ? b.team : 'i' + b.i;
      let g = SQ.on ? team[key] : null;
      if (!g) {
        const p = pick(L), s = p ? apart(p.sp) : { x: F.ax + F.vx * F.total * 0.5, z: F.az + F.vz * F.total * 0.5 }, c = spotNear(s.x, s.z, 2, 16) || spotNear(s.x, s.z, 6, 40) || s;
        if (p) p.n++;
        const ux = F.vx / F.speed, uz = F.vz / F.speed, along = (c.x - F.ax) * ux + (c.z - F.az) * uz, lat = Math.abs((c.x - F.ax) * uz - (c.z - F.az) * ux);
        const lead = Math.min(Math.sqrt(Math.max(0, REACH * REACH * 0.75 - lat * lat)), (70 + rnd() * 130) * K) + F.speed * 1.2;       // 섬에 닿기 얼마 전에 뛰어내리는가
        g = { x: c.x, z: c.z, t: G.clamp((along - lead) / F.speed, F.open + 0.2 + rnd() * 1.2, F.total - 0.6 - rnd() * 1.5), n: 0 };
        if (SQ.on) team[key] = g;
      }
      const c = g.n ? spotNear(g.x, g.z, 4, 15) || g : g;
      guide(b, c.x, c.z);
      b.jumpAt = g.t + g.n * 0.38 + rnd() * 0.15; g.n++;
    }
  };
  /* 방장이 바뀌어 넘겨받은 봇: 아직 하늘에 있으면 그 자리에서 이어 내려온다 */
  function adopt() {
    for (const b of G.bots) {
      b.fly = null;
      if (!b.alive || b.y < Math.max(G.heightAt(b.x, b.z), 0) + 6) continue;
      const on = F.on && Math.abs(b.y - F.y) < 1, x = on ? F.x + F.vx * 6 : b.x + Math.sin(b.yaw) * 60, z = on ? F.z + F.vz * 6 : b.z + Math.cos(b.yaw) * 60, y = b.y, x0 = b.x, z0 = b.z, c = spotNear(x, z, 0, 60) || { x: x, z: z };
      guide(b, c.x, c.z); b.jumpAt = F.t + 1 + rnd() * 6;
      if (!on) { const f = b.fly; b.hide = false; f.ph = 3; f.air = true; f.x = b.x = x0; f.z = b.z = z0; f.y = b.y = y; }
    }
  }

  /* ── 봇 하나가 내려오는 길 ── */
  function seatOf(b, o) { const s = SEAT[Math.max(0, b.seat) % SEAT.length]; F.local(s[0], s[1], o); return s; }
  function fly(b, dt) {
    const f = b.fly;
    f.t += dt;
    if (f.ph === 0) {
      const s = seatOf(b, tmp);
      f.x = tmp.x; f.z = tmp.z; f.y = F.y; f.yaw = F.yaw + s[2]; f.air = false;
      if ((F.on && F.t < b.jumpAt) || (!F.on && F.t < F.total)) return;
      f.ph = 1; f.t = 0; f.air = true; f.lx = s[0]; f.lz = s[1]; f.side = s[0] < 0 ? -1 : 1;
    }
    if (f.ph === 1) {                                           // 가까운 난간으로 달려가 뛰어넘는다
      const far = 9.6 - Math.abs(f.lx), T = 0.45 + far * 0.13, k = Math.min(1, f.t / T);
      F.local(G.lerp(f.lx, f.side * 9.6, k), f.lz, tmp);
      f.x = tmp.x; f.z = tmp.z; f.y = F.y + Math.max(0, Math.sin(Math.max(0, k * T - T + 0.62) * 4.2)) * 1.3; f.yaw = F.yaw + f.side * 1.5708;
      if (k < 1) return;
      f.ph = 2; f.t = 0; f.vx = F.vx + Math.cos(F.yaw) * f.side * 3; f.vz = F.vz - Math.sin(F.yaw) * f.side * 3; f.vy = 0.5;
      return;
    }
    const gd = Math.max(G.heightAt(f.x, f.z), -0.3), clr = f.y - gd, dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz) || 0.001;
    if (f.ph === 2) {
      const tO = Math.max(0.3, (clr - f.open) / Math.max(12, -f.vy)), glideR = clr < f.open ? 0 : f.open * 2.5, want = d > glideR ? Math.min(23, (d - glideR * 0.7) / tO) : Math.min(8, d / tO), vT = (d > 150 ? 30 : 42) * K, k = 1 - Math.exp(-1.5 * G.smooth(G.clamp((f.t - 0.6) / 1.4, 0, 1)) * dt);
      f.vx += ((dx / d) * want - f.vx) * k; f.vz += ((dz / d) * want - f.vz) * k; f.vy = Math.max(-vT, f.vy - 14 * dt);
      if (clr < f.open || (f.t > 1.6 && d - 21 * tO > glideR * 1.15)) { f.ph = 3; f.t = 0; }
    } else {
      const rem = Math.max(0.5, (clr - 13) / 5), far = d / rem;
      let hv = Math.min(20, far), sink = far > 15 ? 4.4 : 5.4, ax = dx / d, az = dz / d;
      if (clr < 16) { hv = Math.min(9, d / Math.max(0.4, clr / 4.6)); sink = clr < 4 ? 3.2 : 4.8; if (d > 30 && f.redo < 2 && f.t > 1) { f.redo++; const c = spotNear(f.x + ax * 12, f.z + az * 12, 0, 22); if (c) { f.tx = c.x; f.tz = c.z; } } }      // 못 미치겠으면 가까운 빈 땅으로 바꾼다
      else if (d < 26 && clr > 34) { sink = 9; hv = 9; const r = G.clamp((d - 14) / 14, -0.6, 0.6), qx = ax * r - az * f.turn, qz = az * r + ax * f.turn, l = Math.hypot(qx, qz); ax = qx / l; az = qz / l; }      // 머리 위에 닿았는데 아직 높다: 맴돌며 내려온다
      const k = 1 - Math.exp(-(clr < 16 ? 3 : 1.5) * dt);
      f.vx += (ax * hv - f.vx) * k; f.vz += (az * hv - f.vz) * k; f.vy += (-sink - f.vy) * (1 - Math.exp(-2.4 * dt));
    }
    tmp.x = f.x + f.vx * dt; tmp.z = f.z + f.vz * dt; f.y += f.vy * dt;
    if (clr < 26) G.pushOut(tmp, f.y, 0.4);
    f.x = tmp.x; f.z = tmp.z;
    if (f.vx * f.vx + f.vz * f.vz > 1) f.yaw += G.angDiff(f.yaw, Math.atan2(f.vx, f.vz)) * (1 - Math.exp(-3 * dt));
    if (f.y <= Math.max(G.floorAt(f.x, f.z), -0.9) + 0.06) f.y = -99;      // 땅에 닿았다: botai.js의 dropFollow가 내려 세운다
  }

  /* 다른 사람(flight.js가 자리를 정한 뒤 부른다): 첫 강하의 날개에 매달린 모습. 등에 다는 작은 날개(avatar)는 그동안 감춘다 */
  F.hang = function (p) {
    const k = p.glide && F.used ? p.wk || 0 : 0;
    if (k > 0 && p.av && p.g.visible) { tilt(p, 0, k); if (p.av.wingM) p.av.wingM.visible = false; }
  };
  /* 봇 코드의 길(b.fall)에 지금 자리를 적는다: 갑판에 있으면 기다리게 하고, 나는 동안에는 여기서 셈한 자리에 두고, 땅에 닿으면 끝난 것으로 해서 내려서게 한다 */
  function lead(b) {
    const f = b.fly, q = b.fall;
    q.on = f.ph > 0;
    if (!q.on) return;
    q.x = q.x0 = f.x; q.z = q.z0 = f.z;
    if (f.y < -90) { q.t = q.T = 1; q.y0 = b.y; } else { q.t = 0; q.T = 1e9; q.y0 = f.y; }
  }

  /* ── 그 자리에 세우고 보이기 ── */
  const near = () => (G.isQuest ? 8 : SEAT.length);
  function seatShow(b, dt, pose) {                              // 갑판에 탄 봇: 자리가 앞선 몇만 보인다
    const s = seatOf(b, tmp);
    b.x = tmp.x; b.z = tmp.z; b.y = F.y; b.yaw = F.yaw + s[2];
    b.g.visible = b.seat >= 0 && b.seat < near() && G.state !== 'title' && G.state !== 'room' && (P.y > F.y - 60 || Math.hypot(P.hx - F.x, P.hz - F.z) < 160);
    if (!b.g.visible) return;
    b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = b.yaw;
    G.lodAvatar(b.av, b.seat >= (G.isQuest ? 3 : 9));
    if (pose) { b.speed = 0; b.aim = b.crouch = false; b.pitch = 0; G.poseAvatar(b.av, b, dt); }
  }
  /* 몸의 기울기. fall: 자유 낙하(엎드린다), hang: 날개에 매달림(곧게 선다), 0~1. 자리를 적은 뒤에 부른다.
     자세(pmacts2.js)는 떠 있으면 스스로 엎드리므로, 떨어질 때는 그대로 두고 매달릴 때만 허리를 축으로 일으켜 세운다 */
  function tilt(b, fall, hang) {
    if (b.av.T) { const R = b.g.rotation; if (R.order !== 'YXZ') R.order = 'YXZ'; R.x = R.z = 0; return; }      // 새 사람(pmavatar): 떨어지고 매달리는 몸의 기울기를 움직임 켜(pmacts2)가 스스로 만든다
    const R = b.g.rotation, own = !!b.av.A, x = own ? -1.2 * (hang || 0) : 1.2 * fall;
    if (Math.abs(x) > 0.001) {
      if (R.order !== 'YXZ') R.order = 'YXZ';
      R.x = x;
      if (own) { const q = b.g.position, h = hang * 0.93; q.x += Math.sin(R.y) * h; q.z += Math.cos(R.y) * h; q.y += hang * 0.86; }
    } else if (R.order !== 'XYZ') { R.x = 0; R.order = 'XYZ'; }
  }
  function show(b) {
    const d = Math.hypot(b.x - P.hx, (b.y - P.y) * 0.7, b.z - P.hz);
    b.g.visible = d < (G.isQuest ? 330 : 620); G.lodDist(b.av, d);
    b.g.position.set(b.x, b.y, b.z);
  }
  /* 걷는 모습은 땅에서 옮겨 간 거리로 셈한다(pmcore.js): 비행선이 실어 나른 만큼은 걸음으로 치지 않게 지난 자리와 디딘 발을 함께 옮긴다 */
  function carry(av, dx, dz) {
    if (av.T) return;      // 새 사람은 pmavatar가 배의 자리로 스스로 셈한다
    if (av.px === undefined) return;
    av.px += dx; av.pz += dz;
    const f = av.A && av.A.f;
    if (f) for (let i = 0; i < f.length; i++) { f[i].x += dx; f[i].z += dz; if (f[i].lx !== undefined) { f[i].lx += dx; f[i].lz += dz; } }
  }
  /* 사람과 한 분대인 봇: 갑판에서는 그 사람 곁에 서고, 뛰어내리면 조금 뒤에서 대형을 지어 따라온다 */
  function mate(b, dt) {
    const L = lead0(b);
    if (!L || L.isBot) return;
    const me = L.isPlayer, sd = b.slot % 2 ? 1 : -1, row = 1 + ((b.slot | 0) > 1 ? 0.8 : 0), was = b.hide;
    if (me ? P.ride : L.aboard) {
      if (me) F.toLocal(P.hx, P.hz, tmp2); else { tmp2.x = L.dkx || 0; tmp2.z = L.dk || 11; }
      /* 사람이 갑판을 걸으면 두어 걸음 뒤늦게 걸어서 따라간다 */
      const rx = tmp2.x, rz = tmp2.z, c = b.dkp || (b.dkp = { x: 0, z: 0, tx: 0, tz: 0, go: false, yaw: 0, seed: -1 });
      tmp2.x += sd > 0 ? 1.4 : -1.6 * row; tmp2.z -= 0.35 * row; F.deck(tmp2, 0.36);
      if (c.seed !== F.seed) { c.seed = F.seed; c.x = c.tx = tmp2.x; c.z = c.tz = tmp2.z; c.go = false; c.yaw = sd * 0.3; }
      const off = Math.hypot(c.x - rx, c.z - rz);
      if (off > 4.2 || off < 0.75) { c.tx = tmp2.x; c.tz = tmp2.z; c.go = true; }
      const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
      if (c.go) {
        const st = Math.min(d, 2.9 * dt), x0 = c.x, z0 = c.z;
        tmp2.x = c.x + (d > 0 ? dx / d : 0) * st; tmp2.z = c.z + (d > 0 ? dz / d : 0) * st; F.deck(tmp2, 0.34); c.x = tmp2.x; c.z = tmp2.z;
        if (d < 0.15 || Math.hypot(c.x - x0, c.z - z0) < st * 0.2) c.go = false;       // 다 왔거나 물건에 막혔다
      }
      c.yaw += G.angDiff(c.yaw, c.go ? Math.atan2(dx, dz) : sd * 0.3) * (1 - Math.exp(-7 * dt));
      F.local(c.x, c.z, tmp);
      b.x = tmp.x; b.z = tmp.z; b.y = F.y; b.yaw = F.yaw + c.yaw; b.hide = false; b.air = false; b.dropSeen = false; b.g.visible = true; b.mr = null;
      b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = b.yaw; tilt(b, 0); G.lodAvatar(b.av, false);
      carry(b.av, F.vx * dt, F.vz * dt);
      if (was || c.go) { b.speed = c.go ? 2.9 : 0; G.poseAvatar(b.av, b, dt); }
      return;
    }
    if (!L.air || !b.air) { b.mr = null; b.glide = undefined; tilt(b, 0); return; }
    const lx = me ? P.hx : L.x, lz = me ? P.hz : L.z, ly = me ? P.y : L.y, yw = me ? Math.atan2(P.fx, P.fz) : L.yaw, m = b.mr || (b.mr = { x: b.x - lx, y: 0, z: b.z - lz, t: 0 });
    if (Math.hypot(m.x, m.z) > 12) { m.x = sd * 2; m.z = 0; }
    const w = 2.6, bk = 2.4 * row, k = 1 - Math.exp(-1.7 * dt), low = me ? P.near || (P.clr || 99) < 14 : ly - Math.max(G.heightAt(lx, lz), 0) < 14;
    m.t += dt; m.x += (-Math.sin(yw) * bk + Math.cos(yw) * sd * w - m.x) * k; m.z += (-Math.cos(yw) * bk - Math.sin(yw) * sd * w - m.z) * k; m.y += ((low ? 0.2 : 1.1 + sd * 0.5) - m.y) * k;
    b.x = lx + m.x; b.z = lz + m.z; b.y = Math.max(Math.max(G.floorAt(b.x, b.z), -0.9), ly + m.y); b.yaw = yw;
    b.g.rotation.y = yw; b.g.position.set(b.x, b.y, b.z); b.glide = false;
    tilt(b, (me ? P.fall : !L.glide && !low) ? G.smooth(G.clamp(m.t / 0.8, 0, 1)) : 0, b.wk || 0);
  }
  function post(dt) {
    for (const b of G.bots) {
      const f = b.fly;
      if (f) {
        if (!b.alive) { b.fly = null; b.glide = undefined; tilt(b, 0); continue; }
        if (!b.drop && !b.fall) { b.fly = null; b.thinkT = 0.8 + rnd() * 1.2; b.hide = false; b.glide = undefined; tilt(b, 0); continue; }      // 내려섰다: 이제 여느 때처럼 움직인다
        if (f.ph === 0) { b.hide = true; b.air = false; seatShow(b, dt, !!b.fall); continue; }
        b.hide = false; b.air = f.ph !== 1 || f.y > F.y + 0.06; b.x = f.x; b.z = f.z;      /* 난간까지는 갑판을 달린다: 뛰어넘을 때부터 공중이다 */ if (f.y > -90) b.y = f.y; b.yaw = f.yaw;
        show(b); b.g.rotation.y = b.yaw; b.glide = false; tilt(b, f.ph === 2 ? G.smooth(G.clamp(f.t / 0.7, 0, 1)) : 0, f.ph === 3 ? b.wk || 0 : 0);
      } else if (b.alive && b.drop) mate(b, dt);
      else if (b.mr || b.g.rotation.order !== 'XYZ') { b.mr = null; b.glide = undefined; tilt(b, 0); }      // 함께 내려선 분대원: 몸을 바로 세운다
    }
  }
  /* 방장이 아닌 사람의 화면: 받은 자리는 비행선보다 늦으니 갑판에 있는 봇은 비행선 기준으로 세운다 */
  let after = 99;
  function puppets(dt) {
    if (F.vis) after = 0;
    else if ((after += dt) > 12) {                              // 마지막 사람까지 내려섰다: 그 뒤의 뜀에는 날개를 펴지 않는다
      if (after < 90) { after = 99; for (const b of G.bots) { b.sinkV = -99; b.glide = undefined; tilt(b, 0); } }
      return;
    }
    for (const b of G.bots) {
      const n = b.n1;
      if (!n || !b.alive) continue;
      const v = b.n0 && n.t > b.n0.t ? (n.y - b.n0.y) / (n.t - b.n0.t) : 0;
      b.sinkV = v;
      if (b.hide) { if (F.on) seatShow(b, dt, true); continue; }
      if (F.on && !b.air && Math.abs(n.y - F.y) < 0.7) {        // 사람 곁에 선 분대원 봇
        F.pin(b, n); b.g.position.set(b.x, F.y, b.z); b.g.visible = true; continue;
      }
      if (b.air) { const d = Math.hypot(b.x - P.hx, (b.y - P.y) * 0.7, b.z - P.hz); b.g.visible = d < (G.isQuest ? 330 : 620); }
      b.glide = b.air ? false : undefined; tilt(b, b.air && v < -17 * K ? 1 : 0, b.air ? b.wk || 0 : 0);
    }
  }

  /* ── 날개: 휜 돛 하나와 줄. 내 편은 흰 줄무늬가 가운데를 지난다(색 말고 무늬로도 알아본다) ── */
  const MAX = 64;
  let sail = null, sailN = 0, m4 = null, colr = null, cloud = null, wind = null;
  function sailGeo() {
    const pos = [], col = [], NX = 14, NZ = 4, R = 2.75, at = (i, j) => {
      const u = (i / NX) * 2 - 1, v = j / NZ, a = u * 1.12, ch = 1.75 * Math.sqrt(1 - 0.72 * u * u);       // 가운데가 넓고 끝이 좁은 초승달
      return [Math.sin(a) * R, 2.05 + Math.cos(a) * R * 0.62 + Math.sin(v * 3.14) * 0.24 - v * 0.2 - Math.abs(Math.sin(i * 1.5708)) * 0.07, 0.75 - v * ch - u * u * 0.55];
    };
    const tri = (a, b, c, g) => { pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let k = 0; k < 3; k++) col.push(g[0], g[1], g[2]); };
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const mid = i === 6 || i === 7, g = mid ? [9, 9, 9] : j === 0 ? [0.32, 0.32, 0.32] : i % 2 ? [0.86, 0.86, 0.86] : [1, 1, 1];       // 9: 셰이더에서 흰 줄무늬로 바꾼다
      tri(at(i, j), at(i, j + 1), at(i + 1, j), g); tri(at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), g);
    }
    const line = (a, b) => { const w = 0.012; tri([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], b, [0.05, 0.05, 0.05]); tri([a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], b, [0.05, 0.05, 0.05]); };
    for (const i of [0, 3, 5, 9, 11, 14]) for (const j of [0, 3]) line(at(i, j), [i < 7 ? -0.34 : 0.34, 1.5, 0.02]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }
  function initSail() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {                             // 가운데 줄무늬: 내 편이면 흰색, 아니면 돛과 같은 색
      sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', 'vColor = vec3(1.0);\nvec3 ic = instanceColor;\nfloat mine = step(0.5, fract(ic.r * 0.5));\nic.r = mod(ic.r, 1.0);\nvColor = color.r > 5.0 ? mix(ic, vec3(0.86), mine) : color * ic;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * 0.34;');      // 햇빛이 천을 조금 비쳐 든다
    };
    mat.customProgramCacheKey = () => 'flsail';
    sail = new THREE.InstancedMesh(sailGeo(), mat, MAX);
    sail.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sail.frustumCulled = false; sail.count = 0; sail.visible = false;
    m4 = new THREE.Matrix4(); colr = new THREE.Color();
    for (let i = 0; i < MAX; i++) sail.setColorAt(i, colr.setRGB(0.5, 0.5, 0.5));
    G.scene.add(sail);
  }
  /* 한 사람의 날개. k: 펴진 정도(0~1), mine: 내 편 */
  function addSail(x, y, z, yaw, k, mine, id) {
    if (sailN >= MAX) return;
    const c = Math.cos(yaw), s = Math.sin(yaw), w = 0.25 + 0.75 * k, h = 0.55 + 0.45 * k, e = m4.elements;
    e[0] = c * w; e[1] = 0; e[2] = -s * w; e[3] = 0; e[4] = 0; e[5] = h; e[6] = 0; e[7] = 0; e[8] = s * w; e[9] = 0; e[10] = c * w; e[11] = 0; e[12] = x; e[13] = y; e[14] = z; e[15] = 1;
    sail.setMatrixAt(sailN, m4);
    if (mine) colr.setRGB(1.03, 0.2, 0.52); else { const q = id % 3; colr.setRGB(q === 0 ? 0.62 : q === 1 ? 0.5 : 0.3, q === 0 ? 0.2 : q === 1 ? 0.42 : 0.31, q === 0 ? 0.07 : q === 1 ? 0.24 : 0.33); }
    sail.setColorAt(sailN, colr);
    sailN++;
  }
  /* 내 눈에 보이는 날개 줄: 양손의 손잡이와 위로 뻗은 줄, 날개의 앞자락. 도는 쪽으로 기울고 바람에 조금 떤다 */
  let mine = null, bank = 0, yaw0 = 0;
  function initMine() {
    const L = [], S2 = 0x23282c, CL = 0x2f6f9e;
    for (const s of [-1, 1]) {
      const hx = s * 0.66, hy = 1.5, hz = 0.62;                 // 손잡이 자리
      L.push(['bone', S2, hx, hy, hz, s * 1.15, 3.3, 0.95, 0.0042], ['bone', S2, hx, hy, hz, s * 1.75, 3.05, 0.7, 0.0036], ['bone', S2, hx, hy, hz, s * 0.76, 3.35, 0.5, 0.0036]);
      L.push(['bone', 0xb4562e, hx - 0.055, hy - 0.1, hz + 0.025, hx + 0.055, hy - 0.1, hz - 0.025, 0.013], ['bone', S2, hx - 0.05, hy - 0.1, hz + 0.023, hx, hy, hz, 0.0045], ['bone', S2, hx + 0.05, hy - 0.1, hz - 0.023, hx, hy, hz, 0.0045]);
      L.push(['bone', 0x8d959a, hx + s * 0.05, hy + 0.18, hz + 0.034, hx + s * 0.062, hy + 0.225, hz + 0.042, 0.011]);      // 줄을 모아 쥔 쇠고리
    }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 - 1, b = ((i + 1) / 12) * 2 - 1, at = (u) => [u * 2.7, 3.5 - u * u * 0.75, 1.15 - u * u * 0.5], p = at(a), q = at(b); L.push(['bone', i === 5 || i === 6 ? 0xe8ecea : CL, p[0], p[1], p[2], q[0], q[1], q[2], 0.03]); }
    mine = new THREE.Mesh(G.assemble(L), new THREE.MeshLambertMaterial({ vertexColors: true }));
    mine.frustumCulled = false; mine.visible = false; mine.rotation.order = 'YXZ';
    G.scene.add(mine);
  }
  function showMine(dt, st) {
    const on = st === 'play' && P.alive && !G.inVR && P.wing && P.air && (P.wk || 0) > 0;
    mine.visible = on;
    if (!on) { bank = 0; yaw0 = Math.atan2(P.fx, P.fz); return; }
    const y = Math.atan2(P.fx, P.fz), w = G.clamp((G.angDiff(yaw0, y) / Math.max(dt, 0.001)) * -0.28, -0.3, 0.3), k = P.wk, t = G.now || 0;
    yaw0 = y; bank += (w - bank) * (1 - Math.exp(-3.5 * dt));
    mine.position.set(P.hx, P.hy - 1.62 - (1 - k) * 0.7, P.hz); mine.rotation.set(Math.sin(t * 2.3) * 0.012 - (1 - k) * 0.5, y, bank + Math.sin(t * 3.1) * 0.01); mine.scale.set(0.5 + 0.5 * k, 0.6 + 0.4 * k, 1);
  }
  function grow(o, on, dt) { o.wk = G.clamp((o.wk || 0) + (on ? dt / 0.55 : -dt / 0.3), 0, 1); return o.wk; }
  function sails(dt, st) {
    sailN = 0;
    if (st === 'play' || st === 'over') {
      const far = G.isQuest ? 330 : 620;
      if (P.alive && st === 'play') { const k = grow(P, P.air && P.glide && (P.wing || P.deploy), dt); if (k > 0) addSail(P.hx, P.y + (G.inVR ? 0.1 : 0.25), P.hz, Math.atan2(P.fx, P.fz), k, true, 0); } else P.wk = 0;
      for (const b of G.bots) {
        const on = b.alive && b.air && !b.hide && (b.fly ? b.fly.ph === 3 : b.fall ? b.fall.on : b.drop ? (P.team === b.team && P.alive ? P.wing || P.glide : true) : G.puppet() && b.sinkV > -17 * K && b.y > G.heightAt(b.x, b.z) + 1.5), k = on || b.wk > 0 ? grow(b, on, dt) : 0;
        if (k > 0 && b.g.visible && Math.abs(b.x - P.hx) < far && Math.abs(b.z - P.hz) < far) addSail(b.x, b.y, b.z, b.yaw, k, G.mate(b, P), b.i | 0);
      }
      if (N.live && !G.solo) for (const p of G.others) { const on = p.alive && p.glide && p.seen, k = on || p.wk > 0 ? grow(p, on, dt) : 0; if (k > 0 && p.g.visible) addSail(p.x, p.y, p.z, p.yaw, k, G.mate(p, P), p.id | 0); }
    }
    sail.count = sailN; sail.visible = sailN > 0;
    if (sailN) { sail.instanceMatrix.needsUpdate = true; sail.instanceColor.needsUpdate = true; }
  }

  /* ── 스쳐 가는 구름 몇 점과, 떨어질 때 눈 곁을 지나는 바람 줄기. 둘 다 월드에 박혀 있어 움직임이 그대로 느껴진다(카메라 둘레로 되풀이) ── */
  const WRAP = 'vec3 around(vec3 b, vec3 box, vec3 c) { return c + mod(b * box - c + box * 0.5, box) - box * 0.5; }\n';
  function initAir() {
    const r = G.mulberry(77), nC = G.isQuest ? 12 : 30, pos = [], cor = [], idx = [];
    for (let i = 0; i < nC; i++) {
      const b = [r(), r(), r()], s = 0.7 + r() * 0.8;
      for (const c of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(b[0], b[1], b[2]); cor.push(c[0], c[1], s, i % 4); }
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('cor', new THREE.Float32BufferAttribute(cor, 4)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      uniforms: { box: { value: new THREE.Vector3(900, 1, 900) }, lay: { value: new THREE.Vector2(G.DROP * 0.36, G.DROP * 0.86) }, col: { value: new THREE.Color() }, a: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec4 cor;\nuniform vec3 box;\nuniform vec2 lay;\nvarying vec2 vC;\nvarying float vA;\nvarying float vK;\n' + WRAP +
        'void main(){ vec3 c = around(position, box, cameraPosition); c.y = mix(lay.x, lay.y, position.y); vec3 d = c - cameraPosition; float l = length(d), h = length(d.xz);\n' +
        'vec3 f = d / l, rt = normalize(cross(f, vec3(0.0, 1.0, 0.0)) + vec3(1e-4, 0.0, 0.0)), up = cross(rt, f); float s = 34.0 * cor.z;\n' +
        'vC = cor.xy; vK = cor.w; vA = smoothstep(22.0, 80.0, l) * (1.0 - smoothstep(box.x * 0.34, box.x * 0.49, h));\n' +
        'gl_Position = projectionMatrix * viewMatrix * vec4(c + rt * cor.x * s * 1.9 + up * cor.y * s, 1.0); }',
      fragmentShader: 'uniform vec3 col;\nuniform float a;\nvarying vec2 vC;\nvarying float vA;\nvarying float vK;\n' +
        'float bl(vec2 c, float r) { float d = length((vC - c) * vec2(1.0, 1.25)) / r; return max(0.0, 1.0 - d * d); }\n' +
        'void main(){ float k = bl(vec2(-0.32 + vK * 0.12, -0.12), 0.6) + bl(vec2(0.3 - vK * 0.08, -0.06), 0.62) + bl(vec2(-0.02, 0.2 - vK * 0.05), 0.55) + bl(vec2(0.62, -0.2), 0.34) + bl(vec2(-0.66, -0.2), 0.32);\n' +
        'float o = smoothstep(0.05, 1.5, k) * vA * a; if (o < 0.004) discard; gl_FragColor = vec4(col * (0.93 + 0.09 * vC.y), o);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
    });
    cloud = new THREE.Mesh(g, mat); cloud.frustumCulled = false; cloud.renderOrder = 3; cloud.visible = false;
    G.scene.add(cloud);

    const nW = G.isQuest ? 40 : 90, wp = [], we = [];
    for (let i = 0; i < nW; i++) { const x = r(), y = r(), z = r(); wp.push(x, y, z, x, y, z); we.push(0, 1); }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('e', new THREE.Float32BufferAttribute(we, 1));
    const wm = new THREE.ShaderMaterial({
      uniforms: { box: { value: new THREE.Vector3(16, 22, 16) }, vel: { value: new THREE.Vector3() }, a: { value: 0 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute float e;\nuniform vec3 box;\nuniform vec3 vel;\nvarying float vA;\n' + WRAP +
        'void main(){ vec3 c = around(position, box, cameraPosition); float d = length((c - cameraPosition).xz); vA = smoothstep(1.4, 3.4, d) * (1.0 - smoothstep(5.0, 8.0, d)) * (1.0 - e * 0.85);\n' +
        'gl_Position = projectionMatrix * viewMatrix * vec4(c - vel * e * 0.04, 1.0); }',
      fragmentShader: 'uniform float a;\nvarying float vA;\nvoid main(){ gl_FragColor = vec4(vec3(0.95, 0.98, 1.0), vA * a); }'
    });
    wind = new THREE.LineSegments(wg, wm); wind.frustumCulled = false; wind.renderOrder = 4; wind.visible = false;
    G.scene.add(wind);
  }
  function air(st) {
    const hi = G.clamp((P.y - G.DROP * 0.18) / (G.DROP * 0.3), 0, 1), up = (st === 'play' && P.alive && (P.ride || P.air)) ? hi : 0;
    cloud.visible = up > 0.01;
    if (cloud.visible) { cloud.material.uniforms.a.value = up * (G.inVR ? 0.42 : 0.5); cloud.material.uniforms.col.value.copy(G.fogBase.color).lerp(colr.setRGB(1, 1, 1), 0.55); }
    const w = st === 'play' && P.fall ? G.clamp((-P.vy - 14) / 34, 0, 1) : 0;
    wind.visible = w > 0.02;
    if (wind.visible) { wind.material.uniforms.a.value = w * (G.inVR ? 0.3 : 0.5); wind.material.uniforms.vel.value.set(P.vx, P.vy, P.vz); }
  }

  G.on('init', () => {
    P = G.player; N = G.net;
    G.bots.forEach((b, i) => { if (b.i === undefined) b.i = i; });
    lead0 = G.sqLeader;
    G.sqLeader = function (b) { return b.fly ? b.fly : lead0(b); };
    const ub = G.updateBots, pb = G.puppetBots, ad = G.adoptBots;
    G.updateBots = function (dt) { if (F.used) for (const b of G.bots) if (b.fly && b.alive) { fly(b, dt); if (b.fall) lead(b); } ub(dt); if (F.used) post(dt); };
    G.puppetBots = function (dt) { pb(dt); puppets(dt); };
    G.adoptBots = function () { ad.apply(this, arguments); adopt(); };
    initSail(); initMine(); initAir();
    G.on('flight', (on) => { if (on) seats(); });
    G.on('title', () => { for (const b of G.bots) if (!(N.isHost && N.live)) { b.fly = null; b.mr = null; b.glide = undefined; tilt(b, 0); } });
    G.on('tick', (dt, now, st) => { sails(dt, st); showMine(dt, st); air(st); if (F.vis) count(); });
  });
  /* 갑판에 선 봇(보이는 것만)을 뚫고 지나가지 않게 민다: flight.js의 F.deck이 부른다 */
  F.crowd = function (o, r) {
    if (!P) return;
    for (const b of G.bots) {
      if (!b.alive || b.seat < 0 || b.seat >= near() || (b.fly ? b.fly.ph !== 0 : !b.hide)) continue;
      const s = SEAT[b.seat], dx = o.x - s[0], dz = o.z - s[1], d = Math.hypot(dx, dz);
      if (d < r && d > 1e-4) { o.x = s[0] + (dx / d) * r; o.z = s[1] + (dz / d) * r; }
    }
  };
  /* 자리 배정: 모든 사람의 화면에서 같게(봇 번호 차례). 앞자리일수록 잘 보이는 자리다 */
  function seats() { let i = 0; for (const b of G.bots) b.seat = b.alive && b.team !== -2 && !(b.drop && !b.fly) ? i++ : -1; }
  function count() {
    let n = P.ride ? 1 : 0;
    for (const b of G.bots) if (b.alive && (b.fly ? b.fly.ph === 0 : b.hide ? F.on : !b.air && Math.abs(b.y - F.y) < 0.7)) n++;
    if (N.live && !G.solo) for (const p of G.others) if (p.aboard && p.alive) n++;
    F.aboard = n;
  }
})();
