/* 잿빛 고리 · bottact — 봇의 싸움 감각: 성격 다섯 가지, 진짜 물건의 모서리를 찾아 붙는 엄폐, 총알이 스치면 움츠리기, 분대가 함께 아는 적의 자리, 안전할 때만 일으키기,
   지킬 자리(창가·층계·높은 곳) 고르기, 문 닫기. botfight.js·botai.js가 부른다 */
(function () {
  'use strict';
  const G = window.G, BA = G.BA, tx = BA.tx, tz = BA.tz, rnd = Math.random;
  const DD = (b) => BA.DIFF[b.diff === undefined ? 1 : b.diff];

  /* ── 성격 ── bold 대담(찾아가 밀어붙인다) · careful 신중(엄폐 뒤에서 오래, 일찍 떠난다) · sniper 저격(멀리서, 높은 곳에서, 엎드려) · driver 운전(차부터 찾는다) · keeper 수집(오래 뒤지고 싸움을 피한다) */
  const ROLES = ['bold', 'careful', 'sniper', 'driver', 'keeper', 'bold', 'careful', 'keeper'];
  const fresh0 = BA.fresh;
  BA.fresh = function (b) {
    fresh0(b);
    const ai = b.ai, r = (ai.role = ROLES[(rnd() * ROLES.length) | 0]);
    if (r === 'bold') { ai.aggr = 0.72 + rnd() * 0.26; ai.early = 6 + rnd() * 14; ai.greed = 0.5 + rnd() * 0.2; }
    else if (r === 'careful') { ai.aggr = 0.14 + rnd() * 0.2; ai.early = 26 + rnd() * 26; ai.wit = 0.55 + rnd() * 0.45; }
    else if (r === 'sniper') { ai.aggr = 0.34 + rnd() * 0.26; ai.early = 20 + rnd() * 18; ai.wit = 0.65 + rnd() * 0.35; ai.greed = 0.7 + rnd() * 0.2; }
    else if (r === 'driver') { ai.aggr = 0.4 + rnd() * 0.35; ai.early = 4 + rnd() * 12; }
    else { ai.aggr = 0.18 + rnd() * 0.24; ai.greed = 0.95 + rnd() * 0.35; ai.early = 14 + rnd() * 22; }
    ai.sup = 0; ai.aw = null; ai.post = null;
    b.lean = 0; b.prone = false;
  };

  /* ── 총알이 스친다 ── sup 0~1.6: 높을수록 겨누기 어렵고, 0.8을 넘으면 머리를 숙인다. 쏜 쪽이 어디인지도 안다 */
  BA.scare = function (b, k, by) {
    const ai = b.ai;
    if (!ai || b.down || b.ride) return;
    ai.sup = Math.min(1.6, (ai.sup || 0) + k);
    if (by && !b.target && !(b.alertT > 0) && !G.mate(b, by)) { b.alertBy = by; b.alertT = 3; b.thinkT = Math.min(b.thinkT, 0.15 + rnd() * 0.2); }
  };

  /* 사람이 쏜 탄이 봇 곁을 스친다: 총구에서 뻗은 줄(벽까지)에서 1.7 m 안을 지난 적 봇은 움츠린다. 등 뒤에서 스쳐도 어느 쪽인지 안다 */
  const ro = new THREE.Vector3(), rd = new THREE.Vector3();
  function whiz(ox, oy, oz, dx, dy, dz, len, k, who) {
    for (const b of G.bots) {
      if (!b.alive || b.hide || b.fall || b.drop || b.down || !b.ai || G.mate(b, who)) continue;
      const qx = b.x - ox, qy = b.y + (b.prone ? 0.3 : b.crouch ? 0.8 : 1.2) - oy, qz = b.z - oz, s = qx * dx + qy * dy + qz * dz;
      if (s < 3 || s > len + 1.2) continue;
      const m = qx * qx + qy * qy + qz * qz - s * s;
      if (m < 2.9) BA.scare(b, k * (m < 0.8 ? 1 : 0.65), who);
    }
  }
  const press = (W) => (W.pellets > 1 ? 0.45 : W.dmg >= 55 ? 0.6 : W.auto ? 0.2 : 0.32);      // 한 발의 압박
  G.on('fire', (id, W) => {
    if (G.state !== 'play' || G.puppet() || !(W && W.ammo)) return;
    G.getAim(ro, rd);
    whiz(ro.x, ro.y, ro.z, rd.x, rd.y, rd.z, G.rayWorld(ro.x, ro.y, ro.z, rd.x, rd.y, rd.z, Math.min(220, W.range || 120)), press(W), G.player);
  });
  /* 여럿이 하는 판: 방장의 화면에서 다른 사람의 총알도 똑같이 스친다 */
  let hooked = false;
  G.on('match', () => {
    const N = G.net;
    if (hooked || !N || !N.showShot) return;
    hooked = true;
    const s0 = N.showShot;
    N.showShot = function (p, d) {
      const r = s0.apply(this, arguments);
      if (N.isHost && G.state === 'play' && p && d && d.o && d.h) {
        const dx = d.h[0] - d.o[0], dy = d.h[1] - d.o[1], dz = d.h[2] - d.o[2], l = Math.hypot(dx, dy, dz);
        if (l > 3 && l < 900) whiz(d.o[0], d.o[1], d.o[2], dx / l, dy / l, dz / l, l, press(G.WEAPONS[d.w] || G.WEAPONS.rifle), p);
      }
      return r;
    };
  });

  /* ── 쓰러진 적 ── 코앞이면 마저 쏘고, 대담한 이는 30 m까지 쏜다. 그 밖의 봇은 멀리서 쓰러진 사람을 쏘지 않는다 */
  BA.finish = (b, t, d) => d < 7 || (d < 30 && b.ai.aggr > 0.7);
  /* 쓰러뜨린 자리를 잠깐 겨눈 채 지킨다: 몸을 낮추고, 일으키러 오는 동료를 기다린다 */
  BA.guardBody = function (b, t) {
    const ai = b.ai, c = ai.cov && ai.cov.ph !== 'go' && Math.hypot(ai.cov.x - b.x, ai.cov.z - b.z) < 2.5 ? ai.cov : null;
    b.mode = 'roam'; b.target = null; b.sees = false; ai.plan = ''; ai.foe = null; ai.it = null;
    if (ai.goal !== 'zone') { ai.goal = 'hold'; ai.gx = ai.gyx = c ? c.x : b.x; ai.gz = c ? c.z : b.z; ai.gy = b.hi ? b.y : undefined; ai.gT = G.now + 12; ai.holdT = 2.5 + rnd() * 4; ai.post = {}; ai.at = !c; }
    ai.cov = null; ai.look = Math.atan2(tx(t) - b.x, tz(t) - b.z); ai.lookT = 2 + rnd() * 2;
  };

  /* ── 엄폐물 ── 둘레의 물건(상자)을 실제로 찾아, 상대가 보는 쪽에서 가려지는 모서리에 바짝 붙는 자리를 고른다.
     low 앉으면 가려지고 서면 쏠 수 있다. 아니면 모서리에서 한 발 나와(px, pz) 몸을 기울여(side) 쏜다. adv: 상대 쪽으로 다가서는 자리 */
  const near = [], seenB = [];
  function boxes(x, y, z, r) {
    near.length = 0;
    const a0 = rnd() * 0.42;
    for (let i = 0; i < 15; i++) {
      const a = a0 + i * 0.41888;
      G.hitBox = null;
      const t = G.rayBoxes(x, y + (i % 3 ? 0.62 : 0.95), z, Math.sin(a), 1e-4, Math.cos(a), r);
      if (t < r && G.hitBox && near.indexOf(G.hitBox) < 0) near.push(G.hitBox);
    }
  }
  /* 동료가 이미 붙은 자리인가 */
  function taken(b, x, z) {
    if (b.team < 0 || !G.sq.on) return false;
    for (const o of G.bots) if (o !== b && o.team === b.team && o.alive && o.ai && o.ai.cov && Math.abs(o.ai.cov.x - x) + Math.abs(o.ai.cov.z - z) < 1.6) return true;
    return false;
  }
  const room0 = BA.roomCover;
  BA.findCover = function (b, wantPeek, adv, far) {
    if (BA.covLeft <= 0) return null;
    BA.covLeft--;
    const ai = b.ai, ex = ai.kx, ey = ai.ky + 0.3, ez = ai.kz, d0 = Math.hypot(ex - b.x, ez - b.z) || 1, fx = (ex - b.x) / d0, fz = (ez - b.z) / d0;
    if (b.hi) return room0(b, ex, ey, ez);
    const hop = adv ? Math.min(12, d0 * 0.4) : 0;
    let best = null, bs = adv ? 26 : far ? 40 : 21, soil = 0;
    const test = (x, z, side, thin) => {                      // side 0: 물건 한가운데 뒤, ±1: 그쪽 모서리
      const r = Math.hypot(x - b.x, z - b.z), de = Math.hypot(ex - x, ez - z);
      if (de < 5.5 || !G.navFree(x, z) || G.outsideZone(x, z) || (G.burning && G.burning(x, z))) return;
      let s = r + soil + (adv ? Math.max(0, de - d0 + 4) * 2 : Math.max(0, d0 - de) * 0.7);
      if (s > bs) return;
      const y = G.floorAt(x, z);
      if (y < -0.2 || Math.abs(y - b.y) > 4 || G.los(x, y + 0.85, z, ex, ey, ez)) return;      // 앉아도 보인다
      if (!G.navClear(b.x, b.z, x, z)) s += 5;                // 돌아가야 하는 자리는 뒤로 미룬다
      if (taken(b, x, z)) s += 7;
      if (s > bs) return;
      const low = G.los(x, y + 1.5, z, ex, ey, ez);
      let px, pz, ok = low, sd = 0;
      if (!low) {
        const ux = (x - ex) / de, uz = (z - ez) / de;
        for (let k = 0; k < 6 && !ok; k++) {
          const q = side || (thin ? (k % 2 ? -1 : 1) : k % 2 ? -1 : 1), w = side ? 0.65 + k * 0.32 : 0.7 + (k >> 1) * 0.5, qx = x - uz * q * w, qz = z + ux * q * w;
          if (side && k > 3) break;
          if (G.navFree(qx, qz) && G.navClear(x, z, qx, qz) && G.los(qx, G.floorAt(qx, qz) + 1.5, qz, ex, ey, ez)) { px = qx; pz = qz; ok = true; sd = q; }
        }
        if (!ok) s += wantPeek ? 9 : 0;
      } else s -= side ? -1 : 1.6;                            // 낮은 담은 끝보다 한가운데가 낫다
      if (s < bs) { bs = s; best = { x: x, z: z, y: undefined, px: px, pz: pz, low: low, ok: ok, side: sd, ph: 'go', t: 0, T: 0, n: 0, bad: 0, adv: !!adv }; }
    };
    boxes(b.x + fx * hop, b.y, b.z + fz * hop, adv ? 14 : far ? 34 : 17);
    for (let i = 0; i < near.length && i < 9; i++) {
      const Q = near[i], cx = (Q.x0 + Q.x1) / 2, cz = (Q.z0 + Q.z1) / 2, hx = (Q.x1 - Q.x0) / 2, hz = (Q.z1 - Q.z0) / 2;
      if (Q.y1 - b.y < 0.8 && Q.y1 - G.floorAt(cx, cz) < 0.8) continue;
      let ux = cx - ex, uz = cz - ez;
      const l = Math.hypot(ux, uz) || 1;
      ux /= l; uz /= l;
      const W = Math.abs(uz) * hx + Math.abs(ux) * hz, D = Math.abs(ux) * hx + Math.abs(uz) * hz;      // 상대가 보는 폭의 절반과 깊이의 절반
      if (W < 0.75) { test(cx + ux * (D + 0.55), cz + uz * (D + 0.55), 0, true); continue; }
      for (let q = -1; q <= 1; q += 2) {
        const vx = -uz * q, vz = ux * q;                      // 그쪽 옆
        let kx = cx + (vx >= 0 ? hx : -hx), kz = cz + (vz >= 0 ? hz : -hz);
        if (Math.abs(vx) < 0.08) kx = cx + (ux >= 0 ? hx : -hx);      // 정면으로 보는 면: 뒤쪽 모서리
        if (Math.abs(vz) < 0.08) kz = cz + (uz >= 0 ? hz : -hz);
        for (let k = 0; k < 4; k++) { const s = 0.5 + k * 0.55, x = kx + ux * s - vx * 0.42, z = kz + uz * s - vz * 0.42; if (G.navFree(x, z)) { test(x, z, q, false); break; } }
      }
      if (Q.y1 - b.y < 1.45 && W > 1.6) for (let k = 0; k < 3; k++) { const x = cx + ux * (D + 0.5 + k * 0.4), z = cz + uz * (D + 0.5 + k * 0.4); if (G.navFree(x, z)) { test(x, z, 0, false); break; } }
    }
    /* 물건이 없으면 땅의 꺼진 곳이나 언덕 뒤라도 */
    if (!best || bs > 11) { soil = 4; const a0 = rnd() * 6.283; for (let i = 0; i < 12; i++) { const r = 3 + (i % 4) * 3.6, a = a0 + i * 2.399; test(b.x + fx * hop + Math.cos(a) * r, b.z + fz * hop + Math.sin(a) * r, 0, false); } }
    if (best) best.r = Math.hypot(best.x - b.x, best.z - b.z);
    return best;
  };

  /* 상대가 바뀌었다: 뛰어가던(또는 숨어 있던) 자리가 새 상대에게서도 가려지는가. 가려지면 내다볼 쪽만 다시 정하고 그대로 쓴다 */
  BA.holds = function (b, c) {
    const ai = b.ai, ex = ai.kx, ey = ai.ky + 0.3, ez = ai.kz, y = c.y === undefined ? G.floorAt(c.x, c.z) : c.y, de = Math.hypot(ex - c.x, ez - c.z);
    if (de < 5.5 || G.los(c.x, y + 0.85, c.z, ex, ey, ez)) return false;
    if (c.ph === 'peek') { c.re = true; return true; }       // 내다보던 중이다: 다시 숨은 다음에 정한다
    c.re = false; c.low = c.ok = G.los(c.x, y + 1.5, c.z, ex, ey, ez); c.side = 0; c.px = c.pz = undefined; c.bad = 0;
    if (c.low || c.y !== undefined) return true;
    const ux = (c.x - ex) / de, uz = (c.z - ez) / de, q0 = rnd() < 0.5 ? 1 : -1;
    for (let k = 0; k < 6 && !c.ok; k++) {
      const q = k % 2 ? -q0 : q0, w = 0.65 + (k >> 1) * 0.48, qx = c.x - uz * q * w, qz = c.z + ux * q * w;
      if (G.navFree(qx, qz) && G.navClear(c.x, c.z, qx, qz) && G.los(qx, G.floorAt(qx, qz) + 1.5, qz, ex, ey, ez)) { c.px = qx; c.pz = qz; c.ok = true; c.side = q; }
    }
    return true;
  };

  /* ── 분대가 아는 적 ── 누가 언제 어디서 보였는가. 5초가 지나면 잊는다 */
  const know = (t) => { const K = BA.know || (BA.know = {}); return K[t] || (K[t] = []); };
  G.on('match', () => { BA.know = {}; });
  /* b가 t를 보고 있다: 함께 적어 두고, 곁에서 한가한 동료에게 알린다(고개를 돌리고 싸울 채비를 한다) */
  BA.tell = function (b, t) {
    if (!G.sq.on || b.team < 0) return;
    const L = know(b.team), x = tx(t), z = tz(t);
    let e = null;
    for (const q of L) if (q.who === t) e = q;
    if (!e) { if (L.length > 7) L.shift(); L.push((e = { who: t, x: 0, y: 0, z: 0, t: 0, say: -9 })); }
    e.x = x; e.z = z; e.y = BA.chest(t) + 0.3; e.t = G.now;
    if (G.now - e.say < 3) return;
    e.say = G.now;
    let on = BA.human(t) ? (t.botsOn || 0) - DD(b).crowd - 1 : -9;      // 사람 하나에게 분대가 통째로 몰려들지 않는다: 정해진 수보다 하나까지만 더 거든다
    for (const o of G.bots) {
      if (o === b || o.team !== b.team || !o.alive || o.down || o.ride || o.drop || o.fall || o.hide || !o.ai || o.mode === 'fight' || o.healT > 0 || o.revT > 0 || o.ai.fleeT > G.now) continue;
      if (Math.hypot(o.x - b.x, o.z - b.z) > 65 || Math.hypot(o.x - x, o.z - z) > 95) continue;
      if (on++ >= 0) { o.ai.look = Math.atan2(x - o.x, z - o.z); o.ai.lookT = 2; continue; }      // 그쪽을 살피기만 한다
      o.mode = 'fight'; o.target = t; o.sees = false; o.ai.fT = G.now; o.ai.plan = ''; o.ai.planT = 0; o.ai.it = null; o.reactT = 0.35 + rnd() * 0.5;
    }
  };
  /* 동료 dm이 누운 자리를 내려다보는 적이 있는가. 있으면 그 기록, 없으면 null(연막이 사이에 있으면 안전하다) */
  BA.threat = function (b, dm) {
    if (!G.sq.on) return null;
    const x = tx(dm), z = tz(dm), y = (dm.isPlayer ? dm.y : dm.y) + 0.75, L = know(b.team);
    let best = null, bd = 130;
    for (const e of L) {
      const w = e.who;
      if (G.now - e.t > 5 || !w || !w.alive || w.down) continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < bd && ((d < 16 && !(G.smokeBlocks && G.smokeBlocks(e.x, e.y, e.z, x, y, z))) || G.los(e.x, e.y, e.z, x, y, z))) { bd = d; best = e; }
    }
    return best;
  };
  /* 같은 상대를 맡은 동료가 지금 옮겨 가는 중인가(그동안 나는 머리를 들고 묶어 둔다) */
  BA.moving = function (b, t) {
    if (!G.sq.on || b.team < 0) return false;
    for (const o of G.bots) if (o !== b && o.team === b.team && o.alive && !o.down && o.ai && ((o.target === t && (o.ai.plan === 'flank' || o.ai.plan === 'push' || (o.ai.cov && o.ai.cov.ph === 'go'))) || o.revT > 0)) return true;
    return false;
  };
  /* 동료가 엄폐물 뒤나 멈춘 자리에서 같은 상대를 묶어 두고 있는가(그러면 내가 옮겨 간다) */
  BA.covered = function (b, t) {
    if (!G.sq.on || b.team < 0) return false;
    for (const o of G.bots) if (o !== b && o.team === b.team && o.alive && !o.down && o.mode === 'fight' && o.target === t && o.ai.plan === 'cover' && o.ai.cov && o.ai.cov.ph !== 'go' && Math.hypot(o.x - b.x, o.z - b.z) < 60) return true;
    return false;
  };

  /* ── 지킬 자리 ── (cx, cz) 둘레 r0~r1에서: 두세 쪽이 가려지고, 둘레보다 높고, 집 안이면 더 좋다. 저격수는 높은 곳을 더 좋아한다 */
  BA.post = function (b, cx, cz, r0, r1, a0, aw, n) {
    const S = G.lootSpots, Z = G.zone, ai = b.ai, hk = ai.role === 'sniper' ? 0.8 : 0.35, y0 = G.floorAt(cx, cz);
    let best = null, bs = -1e9;
    for (let i = 0; i < n; i++) {
      let x, z, y, k = -1;
      if (i % 2 && S.length) { for (let j = 0; j < 9 && k < 0; j++) { const c = (rnd() * S.length) | 0, d = Math.hypot(S[c].x - cx, S[c].z - cz); if (d >= r0 && d <= r1 && BA.spotUp(c) < 2) k = c; } }
      if (k >= 0) { x = S[k].x; z = S[k].z; y = BA.spotUp(k) ? S[k].y : G.floorAt(x, z); }
      else { const a = a0 + (rnd() - 0.5) * aw, r = r0 + rnd() * (r1 - r0); x = cx + Math.cos(a) * r; z = cz + Math.sin(a) * r; if (!G.navFree(x, z)) continue; y = G.floorAt(x, z); }
      if (y < 0.6 || G.outsideZone(x, z) || Math.hypot(x - Z.ncx, z - Z.ncz) > Math.max(2, Z.nr * 0.95)) continue;
      let s = G.clamp((y - y0) * hk, -3, 4) - Math.hypot(x - b.x, z - b.z) * 0.035 + rnd() * 1.5, c = 0;
      for (let q = 0; q < 6; q++) { const a = q * 1.0472; if (G.rayBoxes(x, y + 0.8, z, Math.sin(a), 1e-4, Math.cos(a), 2.4) < 2.3) c++; }
      s += c === 0 ? -4 : c < 5 ? 1.5 + c : 2;
      if (G.rayBoxes(x, y + 1.9, z, 1e-4, 1, 1e-4, 6) < 5.5) s += 1.5;
      for (const o of G.bots) if (o !== b && o.alive && !G.mate(o, b) && Math.abs(o.x - x) + Math.abs(o.z - z) < 7) { s -= 6; break; }
      if (s > bs) { bs = s; best = best || {}; best.x = x; best.z = z; best.y = k >= 0 && BA.spotUp(k) ? y : undefined; best.s = s; best.c = c; }
    }
    return best;
  };
  /* 집 안에서 지킬 때 설 창가: 네 벽을 옆으로 옮겨 가며 훑어, 허리 높이는 막히고 눈높이는 멀리 트인 곳(창)의 바로 안쪽을 고른다. ai.post = { x, z, a 내다볼 쪽 } */
  BA.window = function (b) {
    const y = b.y, ok = (x, z) => (b.hi ? Math.abs(G.standAt(x, z, y + 0.1) - y) < 0.2 : G.navFree(x, z));
    let best = null, bs = 1e9;
    /* 창 목록(G.panes)이 있으면 그 가운데서: 같은 층이고, 몸이 닿을 만한 7 m 안이고, 밖이 트인 창 */
    const here = G.bldAt ? G.bldAt(b.x, b.z) : null;
    for (const p of G.panes || []) {
      if (!p.out || p.y0 - y < 0.45 || p.y0 - y > 1.35 || p.y1 - y < 1.6) continue;
      const m = (p.a + p.b) / 2, wx = p.ax ? m : p.f, wz = p.ax ? p.f : m;
      if (Math.abs(wx - b.x) > 7 || Math.abs(wz - b.z) > 7) continue;
      if (p.ax ? (b.z - p.f) * p.out > 0 : (b.x - p.f) * p.out > 0) continue;      // 나는 그 창의 바깥쪽에 있다
      const ox = p.ax ? 0 : p.out, oz = p.ax ? p.out : 0;
      for (let k = 0; k < 3; k++) {
        const e = 0.62 + k * 0.32, x = wx - ox * e, z = wz - oz * e, r = Math.hypot(x - b.x, z - b.z);
        if (!ok(x, z) || (G.bldAt && G.bldAt(x, z) !== here)) continue;
        const s = r + e + rnd() * 3 + (r < 0.4 || G.rayBoxes(b.x, y + 1.3, b.z, (x - b.x) / r, 1e-4, (z - b.z) / r, r) >= r - 0.05 ? 0 : 4);      // 다른 방의 창은 뒤로 미룬다
        if (s < bs && G.rayWorld(x, y + 1.45, z, ox || 1e-4, 0.001, oz || 1e-4, 40) > e + 11) { bs = s; best = { x: x, z: z, a: Math.atan2(ox, oz), sill: true }; }
        break;
      }
    }
    if (best) return best;
    for (let q = 0; q < 4; q++) {
      const a = q * 1.5708, dx = Math.sin(a), dz = Math.cos(a);
      for (let i = 0; i < 7; i++) {
        const o = (i % 2 ? -1 : 1) * ((i + 1) >> 1) * 0.8, ox = b.x + dz * o, oz = b.z - dx * o;
        if (i && G.rayBoxes(b.x, y + 0.7, b.z, dz * Math.sign(o) || 1e-4, 1e-4, -dx * Math.sign(o) || 1e-4, Math.abs(o) + 0.3) < Math.abs(o) + 0.28) continue;
        const w = G.rayBoxes(ox, y + 0.55, oz, dx || 1e-4, 1e-4, dz || 1e-4, 8);
        if (w > 7.9 || w < 0.3 || G.rayWorld(ox, y + 1.45, oz, dx || 1e-4, 0.001, dz || 1e-4, 40) < w + 11) continue;
        const k = Math.max(0, w - 0.75), x = ox + dx * k, z = oz + dz * k, s = k + Math.abs(o) + rnd() * 2.5 + (b.hi || G.navClear(b.x, b.z, x, z) ? 0 : 5);
        if (s < bs && ok(x, z)) { bs = s; best = { x: x, z: z, a: a, sill: true }; }
      }
    }
    return best;
  };
  /* 가까운 열린 문을 닫는다(집 안에서 지키거나 치료할 때). 걸어가야 하면 문을 돌려준다 */
  BA.openDoor = function (b) {
    if (!G.doorNear || !G.setDoor) return null;
    const d = G.doorNear(b.x, b.y, b.z, 5.5);
    return d && d.open && !d.broken && !d.fixed && !d.gate && !d.held && Math.abs(d.y - b.y) < 1 ? d : null;
  };
})();
