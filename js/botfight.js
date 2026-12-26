/* 잿빛 고리 · botfight — 봇의 싸움. 조준은 처음에 크게 흔들리다 차츰 잡히고, 점사하고 쉬고, 엄폐물 뒤에서 재장전하고 내다보며 쏜다.
   분대에서는 한 명이 묶어 두는 동안 다른 한 명이 옆으로 돌아간다. 다치면 연막을 치고 물러나 치료한다 */
(function () {
  'use strict';
  const G = window.G, BA = G.BA, tx = BA.tx, tz = BA.tz, human = BA.human, rnd = Math.random;
  const DD = (b) => BA.DIFF[b.diff === undefined ? 1 : b.diff];
  BA.covLeft = 1;
  /* 판 초반에는 사람에게 덜 정확하다(피해는 그대로): 쉬움은 2분 반, 보통은 1분 반에 걸쳐 제 실력이 된다 */
  const grace = (b) => (b.diff === 0 ? G.clamp(0.3 + G.matchT / 215, 0.3, 1) : b.diff === 1 ? G.clamp(0.7 + G.matchT / 300, 0.7, 1) : 1);

  /* ── 총 ── worth 총의 값어치(물자를 고를 때와 총을 바꿔 들 때 쓴다). 새로 생기는 총도 제원만 보고 셈한다 */
  const WC = {};
  const gun = (BA.gun = function (id) {
    const W = G.WEAPONS[id] || G.WEAPONS.pistol;
    let c = WC[id];
    if (c && c.W === W) return c;
    const shot = W.pellets > 1, melee = W.slot === 'melee' || !(W.rpm > 0), side = W.slot ? W.slot === 'side' : id === 'pistol', snip = !shot && !melee && !W.auto && (W.rpm < 100 || W.dmg >= 55), R = W.range || 90;
    const rpm = Math.min(W.rpm || 60, W.auto ? 520 : 230), dps = (W.dmg * (W.pellets || 1) * rpm) / 60;
    c = WC[id] = { W: W, shot: shot, melee: melee, side: side, snip: snip, rpm: rpm, R: R, pref: W.pref || 20, mag: W.mag || 1, reload: W.reload || 2,
      worth: melee ? 1 : dps * (R / (R + 60)) * (snip ? 2.3 : shot ? 1.6 : 1) * (side ? 0.8 : 1), cone: snip ? 0.0155 : shot ? 0.033 : side ? 0.036 : 0.03, fits: W.ammo || '' };
    return c;
  });
  /* 그 거리에서 얼마나 쓸모 있는가 */
  const use = (id, d) => { const g = gun(id), over = Math.max(0, d - g.pref) / (g.R * (g.shot ? 0.35 : 0.5)); return g.worth * Math.exp(-over * over) * (g.snip && d < 18 ? 0.3 : 1); };
  const has = (b, id) => (b.mags[id] || 0) + (b.res[id] || 0) > 0;
  /* 거리에 맞는 총으로 바꿔 든다(탄이 떨어진 총은 넣는다) */
  BA.pickGun = function (b, d) {
    const ai = b.ai, my = (id) => (ai.role === 'sniper' && gun(id).snip && d > 24 ? 1.7 : 1);
    let best = b.weapon, bu = has(b, best) ? use(best, d) * my(best) * 1.35 : -1;
    for (const id of b.guns) { if (id === b.weapon || !has(b, id)) continue; const u = use(id, d) * my(id) * ((b.mags[id] || 0) > 0 ? 1 : 0.8); if (u > bu) { bu = u; best = id; } }
    if (best === b.weapon) return;
    b.weapon = best; ai.swT = 0.55 + rnd() * 0.2; ai.rl = 0; b.burst = 0; b.fireT = 0;
    if (BA.sendGear) BA.sendGear(b);
  };
  BA.reload = function (b) {
    const ai = b.ai, g = gun(b.weapon);
    if (ai.rl > 0 || (b.mags[b.weapon] || 0) >= g.mag || !((b.res[b.weapon] || 0) > 0)) return;
    ai.rl = b.reloadMax = g.reload * (1.1 + 0.25 * (1 - b.skill));
  };
  BA.reloading = function (b, dt) {
    const ai = b.ai;
    if (!(ai.rl > 0) || (ai.rl -= dt) > 0) return;
    const g = gun(b.weapon), m = b.mags[b.weapon] || 0, n = Math.min(g.mag - m, b.res[b.weapon] || 0);
    b.mags[b.weapon] = m + n; if (b.weapon !== 'pistol') b.res[b.weapon] -= n;      // 권총 탄은 늘 넉넉하다
    ai.rl = 0;
  };

  /* ── 한 발 ── 맞을 확률은 조준이 흔들리는 폭(거리·실력·잡고 있던 시간·내 움직임·상대 움직임)과 상대가 드러난 크기에서 나온다 */
  function chance(b, t, d) {
    const ai = b.ai, g = gun(b.weapon), D = DD(b), hum = human(t), sp = Math.min(8, t.speed || 0);
    let e = (g.cone * (hum ? D.err / grace(b) : 1.1) * (1.35 - 0.55 * b.skill) * (1 + (0.8 * d) / g.R)) / (1 + d / 45);
    e *= 1 + (2.6 - 1.2 * ai.wit) * Math.exp(-ai.trk / (0.95 * (hum ? D.react : 1)));                       // 처음 몇 발은 크게 빗나간다
    e *= (1 + b.speed * 0.11) * (b.crouch ? 0.82 : 1) * (b.flinchT > 0 ? 1.7 : 1) * (1 + 0.55 * (ai.sup || 0)) * (b.prone ? 0.8 : 1) * (g.W.auto ? 1 + 0.08 * Math.min(8, ai.inB || 0) : 1) * (b.steady || 1);
    if (b.blindT > 0) e *= 6;
    const lag = sp * 0.09 * (1.35 - 0.5 * b.skill), sg = Math.hypot(d * e, lag);                             // 움직이는 상대는 뒤를 쫓는다
    const s = (t.down ? 0.34 : t.prone || t.stance === 'prone' ? 0.25 : t.crouch ? 0.34 : 0.42) * (ai.e < 1 ? 0.6 : 1);
    ai.sg = sg;
    return Math.min(0.82, 1 - Math.exp((-s * s) / (2 * sg * sg)));
  }
  /* 총구에서 (ex, ey, ez)까지의 궤적·불꽃·소리(내 둘레에서만) */
  function show(b, ex, ey, ez, isHit, t) {
    const P = G.player, pd = Math.hypot(b.x - P.hx, b.z - P.hz), sn = Math.sin(b.yaw), cs = Math.cos(b.yaw), my = b.y + (b.ride ? 1.0 : b.crouch ? 1.1 : 1.45), ax = b.x + sn * 0.8, az = b.z + cs * 0.8;
    if (pd < 420) {
      const dx = ex - ax, dy = ey - my, dz = ez - az, l = Math.hypot(dx, dy, dz) || 1;
      G.tracer(ax, my, az, ex, ey, ez, G.mate(b, P) ? 0x9fd0ff : 0xffc27a);      // 분대원의 탄 궤적은 푸르스름하다
      if (pd < 240) G.glassHit(ax, my, az, dx / l, dy / l, dz / l, l - 0.3);      // 탄 궤적이 지나는 창유리가 깨진다
      G.audio.shot(b.weapon, b.quiet < 1 ? pd * 2.2 + 9 : pd, G.panTo(b.x, b.z));
      G.botFlash(b.x + sn * 0.95, my, b.z + cs * 0.95);
      G.kickAvatar(b.av);                                     // 총과 팔이 뒤로 튄다
      if (pd < 40 && rnd() < 0.25) G.dust(b.x + sn * 1.05, my + 0.03, b.z + cs * 1.05, 0.78, 0.77, 0.75, 0.3, 0.9, 0.3);     // 가까운 상대의 총구 연기(가끔)
      if (!isHit && t && t.isPlayer && pd < 110) {
        G.audio.whiz(G.panTo(b.x, b.z));
        if (rnd() < 0.5) {                                    // 빗나간 탄이 발치 땅에 박혀 흙이 튄다
          const ga = rnd() * 6.283, gr = 0.6 + rnd() * 1.6, gx = tx(t) + Math.cos(ga) * gr, gz = tz(t) + Math.sin(ga) * gr, gh = G.floorAt(gx, gz);
          if (gh > 0.05) G.impact(gx, gh, gz); else G.splash(gx, gz);
        }
      }
    }
    if (G.now - (b.pingT || -9) > 0.25) { b.pingT = G.now; if (b.quiet >= 1 || pd < 60) G.pings.push({ x: b.x, z: b.z, t: G.now, m: G.mate(b, P), heard: G.now }); }      // m: 우리 분대가 쏜 것(나침반의 총성 표시에서 뺀다)
    if (G.now - (b.shotT || -9) > 0.7) { BA.noise(b.x, b.z, 150 * b.quiet, b); }
    b.shotT = G.now; b.quietK = b.quiet;
    const N = G.net;
    if (N.isHost && N.live) N.send({ t: 'bshot', b: b.id, w: b.weapon, h: [N.r2(ex), N.r2(ey), N.r2(ez)] });
  }
  function shoot(b, t, d) {
    const g = gun(b.weapon), W = g.W, hum = human(t), ai = b.ai, D = DD(b);
    if (ai.tier === 0 || (ai.tier === 1 && (hum || !(ai.inB > 0)))) {      // 방아쇠를 당기는 순간에도 정말 보이는지 다시 본다(숨은 뒤에 맞거나, 벽에 대고 쏘아 대는 일이 없게). 사람에게서 먼 봇끼리는 점사마다 한 번
      const e = BA.exposed(b, t);
      if (!e) { b.sees = false; b.thinkT = Math.min(b.thinkT, 0.2); return false; }
      ai.e = e;
    }
    /* 봇끼리의 싸움은 남은 사람 수를 보고 조절하되, 사람이 지켜볼 만한 거리에서는 눈에 띄게 못 쏘지 않는다(그 대신 botsense·botai가 싸움을 덜 걸고 일찍 끝낸다) */
    const heat = hum ? 1 : G.clamp(BA.heat, ai.tier < 2 ? 0.7 : 0.22, ai.tier < 2 ? 1.6 : 2.2), p = chance(b, t, d) * heat, shot = G.aimedShot && (hum || G.nearEye(b, t)) ? G.aimedShot(b, t, p, 1 / Math.sqrt(heat)) : null, isHit = shot ? shot.hit : rnd() < p;      // 사람에게 쏘는 탄과 내 눈 가까이에서 봇끼리 쏘는 탄은 실제 줄로 난다: 몸의 캡슐과 엄폐물에 닿은 대로 맞는다(pierce.js)
    const k = g.shot ? W.pellets * 0.62 * G.clamp(1.15 - d / 34, 0.12, 1) : 1;
    let dmg = W.dmg * k * (hum && b.foe ? BA.DMG : 0.62) * (g.snip ? 0.9 : 1);
    if (hum) dmg = Math.min(dmg, 62);                       // 멀쩡한 사람이 한 발(머리 1.5배 포함)에 쓰러지지는 않는다. 피해는 어느 세기에서나 같다(세기는 반응과 조준만 바꾼다)
    const off = isHit ? 0 : 0.42 + Math.min(3, ai.sg) * rnd() * 1.1, oa = rnd() * 6.283;
    ai.inB = (ai.inB || 0) + 1;
    b.mags[b.weapon] = Math.max(0, (b.mags[b.weapon] || 0) - 1);
    if (shot) { dmg *= shot.k; show(b, shot.x, shot.y, shot.z, isHit, t); } else show(b, tx(t) + Math.cos(oa) * off, BA.chest(t) + Math.sin(oa) * off * 0.6, tz(t) + Math.sin(oa) * off, isHit, t);
    if (!isHit) { if (!hum && t.ai && d > 5 && rnd() < 0.7) BA.scare(t, g.snip ? 0.5 : 0.2, b); return true; }      // 빗나간 탄도 머리를 숙이게 한다
    const N = G.net;
    if (t.isPlayer) G.hurtPlayer(dmg, b, undefined, shot ? shot.part : undefined);
    else if (t.isRemote && shot) N.send({ t: 'hit', to: t.id, dmg: Math.round(dmg * G.botZone(shot.part)), z: shot.part, bn: b.name, bx: N.r2(b.x), bz: N.r2(b.z) });
    else if (t.isRemote) N.send({ t: 'hit', to: t.id, dmg: Math.round(dmg), bn: b.name, bx: N.r2(b.x), bz: N.r2(b.z) });
    else { const r = rnd(); G.hurtBot(t, dmg, b, shot ? shot.part : r < 0.1 ? 'head' : r < 0.35 ? 'limb' : 'body'); }
    return true;
  }
  /* 방아쇠: 알아챈 뒤 잠깐, 그다음 점사하고 쉰다. 멀수록 짧게 끊어 쏜다 */
  BA.fire = function (b, t, d, dt) {
    const ai = b.ai, g = gun(b.weapon), D = DD(b);
    if (ai.rl > 0 || ai.swT > 0) { b.aim = ai.swT > 0; return; }
    if (b.reactT > 0) { b.reactT -= dt; return; }
    if (b.pauseT > 0) { b.pauseT -= dt; ai.inB = 0; return; }
    if (!b.ride) {                                          // 몸과 총이 아직 상대 쪽을 보지 않는다: 돌아선 뒤에 쏜다
      const yaw = Math.atan2(tx(t) - b.x, tz(t) - b.z);
      if (Math.abs(G.angDiff(b.yaw, yaw)) > 0.3) { BA.turn(b, yaw, 4, dt); if (Math.abs(G.angDiff(b.yaw, yaw)) > 0.3) return; }
    }
    b.fireT -= dt;
    for (let n = 0; b.fireT <= 0 && n < 4; n++) {
      if (!((b.mags[b.weapon] || 0) > 0)) { BA.reload(b); if (!(ai.rl > 0)) BA.pickGun(b, d); return; }
      if (d > g.R * 1.15) { b.pauseT = 0.8; return; }       // 닿지 않는 거리다
      if (!shoot(b, t, d)) return;
      b.fireT += 60 / g.rpm;
      if (!t.alive || t.down !== !!ai.fdn) { ai.fdn = !!t.down; b.thinkT = Math.min(b.thinkT, 0.25 + rnd() * 0.3); return; }
      if (--b.burst <= 0) {
        const near = d < 13, far = d > 55;
        b.burst = g.snip || g.shot ? 1 : g.W.auto ? (near ? 6 + ((rnd() * 7) | 0) : far ? 2 + ((rnd() * 2) | 0) : 3 + ((rnd() * 4) | 0)) : 2 + ((rnd() * 3) | 0);
        b.pauseT = (g.snip ? 0.5 + rnd() * 0.9 : near ? 0.25 + rnd() * 0.4 : far ? 0.7 + rnd() * 0.9 : 0.5 + rnd() * 0.7) * (human(t) ? D.rest : 1);
        if (ai.plan !== 'cover' && !b.prone) b.crouch = d > 16 && ai.plan !== 'flank' && ai.plan !== 'push' && rnd() < 0.45;      // 다음 점사는 앉아서 쏠 수도 있다
        return;
      }
    }
  };
  /* 숨은 상대 쪽으로 몇 발 더 갈긴다(묶어 두기). 아무도 맞지 않는다 */
  BA.suppress = suppress;
  function suppress(b, dt) {
    const ai = b.ai, g = gun(b.weapon);
    if (ai.rl > 0 || ai.swT > 0 || g.snip || g.shot || ai.tier > 1 || (b.mags[b.weapon] || 0) < g.mag * 0.3) return;
    if ((ai.supT -= dt) > 0) return;
    ai.supT = ai.supN > 0 ? 60 / g.rpm : 0.9 + rnd() * 1.2; ai.supN = ai.supN > 0 ? ai.supN - 1 : 2 + ((rnd() * 3) | 0);
    const my = BA.eye(b) - 0.1, dx = ai.kx + (rnd() - 0.5) * 1.6 - b.x, dy = ai.ky + (rnd() - 0.5) * 0.9 - my, dz = ai.kz + (rnd() - 0.5) * 1.6 - b.z, l = Math.hypot(dx, dy, dz) || 1, r = G.rayWorld(b.x, my, b.z, dx / l, dy / l, dz / l, l + 4);
    if (r < 3) return;                                      // 바로 앞이 벽이다
    b.mags[b.weapon]--;
    const wh = b.target && human(b.target) && G.wallShot ? G.wallShot(b, b.target, dx / l, dy / l, dz / l) : null;      // 방금 놓친 자리에 상대가 아직 있고 벽이 얇으면 뚫고 맞는다
    if (wh) {
      const T = b.target, wd = Math.min(g.W.dmg * wh.k * (b.foe ? BA.DMG : 0.62), 34);
      if (T.isPlayer) G.hurtPlayer(wd, b, undefined, wh.part); else G.net.send({ t: 'hit', to: T.id, dmg: Math.round(wd * G.botZone(wh.part)), z: wh.part, bn: b.name, bx: G.net.r2(b.x), bz: G.net.r2(b.z) });
    }
    if (wh) show(b, wh.x, wh.y, wh.z, true, null); else show(b, b.x + (dx / l) * r, my + (dy / l) * r, b.z + (dz / l) * r, true, null);
  }

  /* ── 투척물 ── kind: nade | smoke | flash | fire. 포물선으로 (x, y, z)에 떨어지게 던진다 */
  const HAVE = { nade: 'nade', smoke: 'smokes', flash: 'flashes', fire: 'fires' };
  BA.toss = function (b, kind, x, y, z) {
    const k = HAVE[kind];
    if (!(b[k] > 0) || (kind !== 'nade' && !G.throwKindAt)) return false;
    const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), T = G.clamp(d / 12, 0.55, 1.9), oy = b.y + 1.5, vx = dx / T, vy = (y - oy + 6.5 * T * T) / T, vz = dz / T;
    if (d > 2 && G.rayWorld(b.x, oy, b.z, vx / Math.hypot(vx, vy, vz), vy / Math.hypot(vx, vy, vz), vz / Math.hypot(vx, vy, vz), Math.min(5, d * 0.6)) < Math.min(4.5, d * 0.5)) return false;      // 앞이 막혀 있다
    b[k]--; b.ai.thT = 9 + rnd() * 9; b.ai.swT = 0.5; b.yaw = Math.atan2(dx, dz);
    if (G.throwKindAt) G.throwKindAt(kind, b, b.x, oy, b.z, vx, vy, vz); else G.throwNade(b.x, oy, b.z, vx, vy, vz, b, false);
    return true;
  };
  /* 우리 편이 그 자리 r m 안에 있는가 */
  const friendly = (b, x, z, r) => { let bad = false; if (G.sq.on) G.sqEach((q) => { if (q.team === b.team && q.alive && Math.hypot(tx(q) - x, tz(q) - z) < r) bad = true; }); return bad || Math.hypot(b.x - x, b.z - z) < r; };
  /* 숨은 상대에게 던져 넣는다 */
  function lob(b, t, d) {
    const ai = b.ai, el = G.now - ai.seenT;
    if (ai.thT > 0 || G.matchT < 25 || d < 10 || d > 34 || el > 9) return false;
    if (rnd() > (human(t) ? DD(b).toss : 0.55) * 0.6) return false;
    const pick = b.fires > 0 && (!(b.nade > 0) || rnd() < 0.45) ? 'fire' : b.nade > 0 ? 'nade' : b.flashes > 0 ? 'flash' : null;
    if (!pick || (pick !== 'flash' && friendly(b, ai.kx, ai.kz, 10))) { ai.thT = 3; return false; }
    return BA.toss(b, pick, ai.kx + (rnd() - 0.5) * 3, ai.ky - 1, ai.kz + (rnd() - 0.5) * 3);
  }
  /* 연막: 다쳐서 물러날 때는 상대와 나 사이에, 동료를 일으킬 때는 동료 곁에 */
  BA.smoke = function (b, x, z) { return b.smokes > 0 && !!G.throwKindAt && BA.toss(b, 'smoke', x, G.floorAt(x, z), z); };

  /* ── 엄폐물 ── 밖에서는 bottact.js의 BA.findCover가 물건의 모서리를 찾는다 */
  /* 위층·옥상에서: 같은 층 안에서 찾는다. 창턱이나 난간 밑에 웅크렸다가 일어서서 쏜다 */
  const rc = { x: 0, z: 0 };
  BA.roomCover = roomCover;
  function roomCover(b, ex, ey, ez) {
    const B = b.hi, y = b.y;
    let best = null, bs = 1e9;
    for (let i = 0; i < 18; i++) {
      const x = B.x0 + 0.5 + rnd() * (B.x1 - B.x0 - 1), z = B.z0 + 0.5 + rnd() * (B.z1 - B.z0 - 1);
      let s = Math.hypot(x - b.x, z - b.z);
      if (s > bs || Math.abs(G.standAt(x, z, y + 0.1) - y) > 0.3) continue;
      rc.x = x; rc.z = z;
      if (G.pushOut(rc, y, 0.3) || G.los(x, y + 0.95, z, ex, ey, ez)) continue;
      const low = G.los(x, y + 1.55, z, ex, ey, ez);
      if (!low) s += 7;
      if (s < bs) { bs = s; best = { x: x, z: z, y: y, px: undefined, pz: undefined, low: low, ok: low, ph: 'go', t: 0, T: 0, n: 0, bad: 0 }; }
    }
    return best;
  }

  /* 물러난다: 상대 반대쪽, 가능하면 안 보이는 곳까지 뛴다. 허허벌판이면 연막부터 친다 */
  BA.flee = function (b, why) {
    const ai = b.ai, a0 = Math.atan2(b.x - ai.kx, b.z - ai.kz), d0 = Math.hypot(b.x - ai.kx, b.z - ai.kz);
    let best = null, bs = -1e9;
    for (let i = 0; i < 9; i++) {
      const a = a0 + (i - 4) * 0.36, r = 24 + rnd() * 18, x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r;
      if (!G.navFree(x, z) || G.outsideZone(x, z)) continue;
      const s = (G.los(x, G.floorAt(x, z) + 1.2, z, ai.kx, ai.ky, ai.kz) ? 0 : 26) - Math.abs(i - 4) * 3 + rnd() * 8;
      if (s > bs) { bs = s; best = { x: x, z: z }; }
    }
    if (!best) return false;
    if (b.sees && d0 > 9 && d0 < 90 && b.smokes > 0 && ai.thT <= 0) BA.smoke(b, b.x + ((ai.kx - b.x) / d0) * 4, b.z + ((ai.kz - b.z) / d0) * 4);
    ai.goal = 'flee'; ai.gx = best.x; ai.gz = best.z; ai.gT = G.now + 9; ai.fleeT = G.now + 3.5 + rnd() * 2; ai.cov = null; ai.plan = '';
    b.mode = 'roam'; b.target = null; b.sees = false; ai.st = why || 'flee';
    return true;
  };

  /* ── 작전 ── */
  /* 같은 상대와 싸우는 동료가 있으면 한 명은 옆으로 돌고 나머지는 묶어 둔다 */
  function wing(b, t, d) {
    if (!G.sq.on || b.team < 0 || b.hi || b.hp < 50 || d < 14 || d > 75) return false;
    const R = BA.teams[b.team] || (BA.teams[b.team] = { fl: -1, t: -99, foe: null, say: -99 });
    if (G.now - R.t < 10 && R.fl !== b.id && R.foe === t) return false;
    let mate = null;
    for (const o of G.bots) if (o !== b && o.team === b.team && o.alive && !o.down && o.mode === 'fight' && o.target === t) mate = o;
    if (!mate && G.player.team === b.team && G.player.alive && !G.player.down && Math.hypot(G.player.hx - b.x, G.player.hz - b.z) < 45) mate = G.player;
    if (!mate) return false;
    const ai = b.ai, am = Math.atan2(tx(mate) - ai.kx, tz(mate) - ai.kz), ab = Math.atan2(b.x - ai.kx, b.z - ai.kz), side = G.angDiff(am, ab) >= 0 ? 1 : -1, r = G.clamp(d * 0.75, 11, 34);
    for (let k = 0; k < 6; k++) {
      const a = ab + side * (1.15 - k * 0.17), x = ai.kx + Math.sin(a) * r, z = ai.kz + Math.cos(a) * r;
      if (!G.navFree(x, z) || G.outsideZone(x, z)) continue;
      ai.fx = x; ai.fz = z; R.fl = b.id; R.t = G.now; R.foe = t;
      return true;
    }
    return false;
  }
  function plan(b, t, d) {
    const ai = b.ai, g = gun(b.weapon), hum = human(t), now = G.now, el = now - ai.seenT, heal = b.meds > 0 || b.bandages > 0, hurt = b.hp < 46, pal = G.sq.on && b.team >= 0;
    const set = (p, T) => { ai.plan = p; ai.planT = T; };
    if (pal && (d > 16 || !b.sees)) {                       // 앞장선 사람이 멀리 가 버렸다: 싸움을 접고 따라간다
      const L = G.sqLeader(b), ld = L ? Math.hypot(tx(L) - b.x, tz(L) - b.z) : 0;
      if (ld > (human(L || b) ? 30 : 60) && Math.hypot(tx(L) - ai.kx, tz(L) - ai.kz) > 26) { ai.ign = t; ai.ignT = now + 6; ai.plan = ''; ai.cov = null; ai.fleeT = now + 3; b.mode = 'roam'; b.target = null; b.sees = false; return; }
    }
    const calm = G.clamp(BA.heat, 0.3, 1);                  // 봇끼리의 싸움이 너무 잦으면(heat가 낮으면) 일찍 갈라선다
    if (!hum && now - ai.fT > (16 + 20 * ai.aggr) * calm && d > 11 && !t.down && b.hp > 0 && !(ai.cov && ai.cov.ph === 'go') && rnd() < 0.35 + 0.3 * (1 - calm)) {      // 오래 끌어도 결판이 안 난다: 물러나 제 갈 길을 간다
      ai.ign = t; ai.ignT = now + (8 + rnd() * 8) / calm; ai.fT = now;
      if (BA.flee(b, 'move')) return;
    }
    if (ai.tier > 1 && !b.sees && el > 7 + 6 * ai.wit) {      // 놓친 지 오래면 서로 벽 뒤에서 버티지 말고 헤어진다
      ai.ign = t; ai.ignT = now + 12 + rnd() * 12; b.mode = 'roam'; b.target = null; ai.goal = ''; ai.gT = 0; ai.plan = ''; ai.cov = null; return;
    }
    if (ai.tier > 1) {                                      // 멀리서 저희끼리 싸우는 봇: 셈을 줄인다. 크게 다치면 가끔 물러난다
      if (hurt && b.hp < 32 && rnd() < 0.3 && BA.flee(b, 'flee')) return;
      if (ai.cov && ai.cov.T < 26) return set('cover', 0.5);
      if (d > 11 && ai.covT <= 0 && rnd() < 0.85) { const c = BA.findCover(b, true); if (c) { ai.covT = 5 + rnd() * 3; ai.cov = c; return set('cover', 0.5); } if (BA.covLeft <= 0) return set('strafe', 0.25); ai.covT = 4; }
      set(b.sees ? 'strafe' : rnd() < 0.3 + ai.aggr * 0.5 ? 'push' : 'strafe', 1.6 + rnd());
      return;
    }
    if (ai.cov && ai.cov.T < (ai.role === 'careful' || ai.role === 'sniper' ? 34 : 24)) return set('cover', 0.4);
    /* 몸을 가릴 데를 찾는다. 갈 곳이 멀고 총알이 오고 있으면 연막부터 친다 */
    const cover = (adv) => {
      if (BA.covLeft <= 0) return false;
      const c = BA.findCover(b, true, adv, !adv && ai.noCv > 0);
      if (!c) { ai.covT = 0.7 + rnd() * 0.5; if (!adv) ai.noCv = ai.noCv > 0 ? 0 : 1; if (!adv && ai.noCv === 0) ai.covT = 2.5; return false; }      // 가까이에 없으면 다음번에는 34 m까지 넓혀 본다
      ai.noCv = 0;
      ai.covT = 4 + rnd() * 3; ai.cov = c;
      if (!adv && b.sees && c.r > 7 && d > 16 && d < 90 && b.smokes > 0 && ai.thT <= 0 && (now - (ai.hitT || -9) < 2.5 || ai.sup > 0.5)) BA.smoke(b, b.x + (ai.kx - b.x) * 0.3, b.z + (ai.kz - b.z) * 0.3);
      set('cover', 0.4);
      return true;
    };
    if (hurt && (heal || ai.trkBy > 1) && d > 7 && rnd() < 0.75) {
      if (!b.hi && rnd() < 0.5 && BA.flee(b, 'flee')) return;
      const c = BA.findCover(b, false);
      if (c) { ai.cov = c; return set('cover', 0.4); }
      if (BA.flee(b, 'flee')) return;
    }
    if (!b.sees) {
      if (lob(b, t, d)) return set('hold', 0.7);
      if (el < 1.4) return b.hi || (d > 9 && ai.covT <= 0 && cover()) ? b.hi && set('hold', 0.5 + rnd() * 0.4) : set('strafe', 0.4 + rnd() * 0.3);
      if (el > 5 + 5 * ai.wit) {                            // 놓쳤다: 싸움을 접거나 마지막으로 본 곳을 뒤진다
        const go = rnd() < ai.aggr && b.hp > 55 && !(hum && (t.botsOn || 0) > DD(b).crowd);
        b.mode = 'roam'; b.target = null; ai.goal = go ? 'hunt' : ''; ai.gx = ai.gyx = ai.kx; ai.gz = ai.kz; ai.gy = ai.ky - 0.5; ai.gT = G.now + 14; ai.plan = ''; ai.cov = null;
        return;
      }
      if (wing(b, t, d)) return set('flank', 7);
      if (b.hp > 58 && ai.aggr > 0.35 + rnd() * 0.5 && d < 60 && (!pal || BA.covered(b, t) || d < 14)) return (d > 18 && ai.covT <= 0 && cover(true)) || set('push', 1.5 + rnd() * 1.5);      // 다음 엄폐물까지 한 구간씩 다가간다
      if (ai.covT <= 0 && d > 8 && cover()) return;
      return set(b.hi ? 'hold' : 'strafe', 0.6 + rnd() * 0.7);
    }
    if (d > g.R * 0.85 && !g.snip) return rnd() < ai.aggr * 0.8 ? set('push', 1.6) : BA.flee(b, 'move') ? undefined : set('strafe', 1);      // 이 총으로는 닿지 않는다
    if (wing(b, t, d)) return set('flank', 7);
    const nose = d < (ai.role === 'bold' ? 13 : 8);         // 코앞이면 숨을 틈이 없다: 움직이며 쏜다
    if (!nose && ai.covT <= 0) {
      if (ai.aggr > 0.6 && b.hp > 60 && d > 24 && rnd() < 0.5 && (!pal || BA.covered(b, t)) && cover(true)) return;
      if (rnd() < 0.97 && cover()) return;
      if (BA.covLeft <= 0) return set('strafe', 0.12);      // 이번 프레임에는 찾을 차례가 아니다
    }
    /* 가릴 것이 없는 들판: 멀면 엎드리고, 아니면 멈추지 않는다 */
    if (!b.hi && d > (ai.role === 'sniper' ? 28 : 36) && !ai.prNo && !(ai.covT < 1) && G.los(b.x, b.y + 0.42, b.z, ai.kx, ai.ky, ai.kz)) { ai.prNo = rnd() < 0.5; return set('prone', 3 + rnd() * 3); }
    ai.prNo = false;
    set('strafe', 0.9 + rnd() * 1.1);
  }

  /* 엄폐: 뛰어들고 → 웅크려 숨고(재장전·치료) → 일어서거나 옆으로 나와 쏘고 → 다시 숨는다 */
  function inCover(b, t, d, dt, aimYaw) {
    const ai = b.ai, c = ai.cov;
    c.T += dt; c.t -= dt;
    const pin = ai.sup > 0.85, side = -(c.side || 0), mv = c.ph !== 'go' && BA.moving(b, t);      // pin 머리를 못 든다, mv 동료가 옮겨 가는 중이다(더 오래 내다보며 묶어 둔다)
    if (c.ph === 'go') {
      const run = d > 14 || c.r > 6;
      b.crouch = false; ai.dash = G.now;                      // 힘껏 박차고 뛰어든다(botmove.js)
      if (BA.go(b, c.x, c.z, run ? 6.2 : 4.2, dt, 0.7, run ? undefined : aimYaw, c.y)) { c.ph = 'hide'; c.t = 0.3 + rnd() * 0.8; b.thinkT = Math.min(b.thinkT, 0.15); }
      if (c.T > Math.max(6, 2.5 + (c.r || 0) * 0.35) || ai.fail) { ai.cov = null; ai.covT = 4; }
      if (!run && b.sees) { b.aim = true; BA.fire(b, t, d, dt); }
      return;
    }
    BA.turn(b, aimYaw, 7, dt);
    if (c.ph === 'hide') {
      if (Math.hypot(c.x - b.x, c.z - b.z) > 0.5) { b.crouch = false; BA.go(b, c.x, c.z, 3.4, dt, 0.4, aimYaw, c.y); return; }
      b.crouch = true; b.speed = 0;
      if (b.sees && !c.low) { if (++c.bad > 90) { ai.cov = null; ai.covT = 1.5; } } else c.bad = 0;      // 여기서도 보인다: 다른 자리로
      if ((b.mags[b.weapon] || 0) < gun(b.weapon).mag * 0.45) BA.reload(b);
      if (b.hp < 62 && !(b.sees && d < 26) && BA.heal(b)) return;
      if (pin) c.t = Math.max(c.t, 0.35 + rnd() * 0.5); else if (mv && c.t > 0.3) c.t = 0.3;
      if (c.t > 0 || ai.rl > 0) return;
      if ((c.re && !BA.holds(b, c)) || !c.ok || G.now - ai.seenT > (ai.role === 'careful' ? 11 : 7)) { ai.cov = null; ai.covT = 2; return; }
      c.ph = 'peek'; c.t = 1.2 + rnd() * 1.5 + (mv ? 1.2 : 0); c.n++; c.dn = c.side && rnd() < 0.35; b.thinkT = Math.min(b.thinkT, 0.18); b.pauseT = Math.min(b.pauseT, 0.25);      // dn 이번에는 앉은 채로 모서리에서 내민다
      return;
    }
    b.crouch = !!c.dn; b.aim = true;
    if (!c.low) { BA.go(b, c.px, c.pz, 2.8, dt, 0.2, aimYaw); b.lean = side; } else b.speed = 0;
    if (b.sees) BA.fire(b, t, d, dt); else suppress(b, dt);
    if (c.t <= 0 || pin || b.flinchT > 0.1 || ai.rl > 0 || b.hp < 40) {
      c.ph = 'hide'; c.t = 0.5 + rnd() * 1.3;
      if (c.n > 4 || rnd() < (ai.role === 'careful' ? 0.05 : 0.12) * c.n) { ai.cov = null; ai.covT = 3 + rnd() * 3; ai.planT = 0; }      // 같은 자리에서만 내다보면 읽힌다
    }
  }

  /* 폭풍 벽이 등 뒤까지 왔는가: 다음 원 밖에 있고, 다가오는 벽이 몇 초 안에 나를 덮는다. 한 번 그렇다고 보면 벽에서 넉넉히 멀어질 때까지 그대로 본다(경계에서 싸움과 도망을 번갈아 고르며 떨지 않게) */
  BA.late = function (b) {
    const Z = G.zone, ai = b.ai, was = ai.lateOn;
    ai.lateOn = false;
    if (!(Z.nr > 0) || Z.state === 'done' || Math.hypot(b.x - Z.ncx, b.z - Z.ncz) < Z.nr * (was ? 0.88 : 0.95)) return false;
    const edge = Z.r - Math.hypot(b.x - Z.cx, b.z - Z.cz);
    return (ai.lateOn = Z.state === 'shrink' ? edge < (was ? 42 : 26) : Z.t < 4 && edge < (was ? 32 : 18));
  };
  /* 폭풍·불·화산탄에서 빠져나온다. 마음먹으면 1.5초는 뒤돌아 싸우지 않고, 뛰는 쪽도 바꾸지 않는다. 빠져나오는 중이면 true */
  BA.escape = function (b, dt) {
    const ai = b.ai, now = G.now, Z = G.zone, away = BA.danger(b), fire = !!(G.burning && G.burning(b.x, b.z)), on = ai.escT > now;
    if (away || fire || G.outsideZone(b.x, b.z) || BA.late(b)) { if (!on || away) ai.escB = away; ai.escT = now + 1.5; } else if (!on) return false;
    ai.cov = null;
    if (ai.escB) { BA.leave(b, 5.8, dt, !on); return true; }
    const next = Z.nr > 0 && Z.state !== 'done';
    b.crouch = false; ai.st = 'flee';
    BA.go(b, next ? Z.ncx : Z.cx, next ? Z.ncz : Z.cz, 5.8, dt, 1);
    return true;
  };
  /* 화산탄이 떨어지는 둘레 밖으로 나간다. 나갈 자리는 처음에 한 번 정한다(폭풍이나 물 쪽은 피한다) */
  BA.leave = function (b, speed, dt, fresh) {
    const ai = b.ai, B = G.barrage, r = B.r + 16;
    if (fresh || ai.lvT !== B.x + B.z || G.outsideZone(ai.lvx, ai.lvz)) {
      const a0 = Math.atan2(b.x - B.x, b.z - B.z);
      ai.lvT = B.x + B.z;
      for (let k = 0; k < 9; k++) { const a = a0 + (k & 1 ? 1 : -1) * ((k + 1) >> 1) * 0.55; ai.lvx = B.x + Math.sin(a) * r; ai.lvz = B.z + Math.cos(a) * r; if (!G.outsideZone(ai.lvx, ai.lvz) && G.floorAt(ai.lvx, ai.lvz) > -0.3) break; }
    }
    b.crouch = false; ai.st = 'flee';
    BA.go(b, ai.lvx, ai.lvz, speed, dt, 1);
  };
  /* 싸우는 한 프레임 */
  BA.fight = function (b, dt) {
    const ai = b.ai, t = b.target;
    if (!t || !t.alive || G.mate(b, t)) { b.mode = 'roam'; b.target = null; ai.cov = null; ai.plan = ''; ai.gT = 0; return; }
    if (ai.foe !== t) {                                     // 새 상대(동료가 알려 준 상대면 어림한 자리만 안다)
      ai.foe = t; ai.trk = 0; ai.plan = ''; ai.planT = 0; ai.fdn = !!t.down;
      if (!b.sees) { ai.kx = tx(t) + (rnd() - 0.5) * 6; ai.kz = tz(t) + (rnd() - 0.5) * 6; ai.ky = BA.chest(t); ai.seenT = G.now; }
      if (ai.cov && !BA.holds(b, ai.cov)) { ai.cov = null; ai.covT = Math.min(ai.covT || 0, 0.1 + rnd() * 0.2); }      // 새 상대에게서도 가려지는 자리면 하던 대로 뛰어들고(숨어 있고), 아니면 곧바로 다른 자리를 찾는다
    }
    if (t.down && !BA.finish(b, t, Math.hypot(tx(t) - b.x, tz(t) - b.z))) { BA.guardBody(b, t); return; }      // 쓰러뜨렸다: 멀리서 더 쏘지 않고, 일으키러 오는 동료를 노린다
    if (b.sees) { ai.kx = tx(t); ai.kz = tz(t); ai.ky = BA.chest(t); ai.trk += dt; } else ai.trk = Math.max(0, ai.trk - dt * 0.6);
    const dx = ai.kx - b.x, dz = ai.kz - b.z, d = Math.hypot(dx, dz) || 0.01, aimYaw = Math.atan2(dx, dz), g = gun(b.weapon);
    ai.st = 'fight';
    if (ai.covT > 0) ai.covT -= dt;
    if (ai.swT > 0) ai.swT -= dt; else if ((ai.pgT = (ai.pgT || 0) - dt) <= 0) { ai.pgT = 0.7; if (!(ai.rl > 0)) BA.pickGun(b, d); }
    BA.reloading(b, dt);
    if (!b.sees && (b.mags[b.weapon] || 0) < g.mag * 0.5) BA.reload(b);
    b.pitch = Math.atan2(ai.ky - (b.y + (b.crouch ? 0.95 : 1.3)), d);
    if (BA.escape(b, dt)) return;                           // 폭풍·불·화산탄 속에서는 싸움보다 탈출
    if ((ai.planT -= dt) <= 0 || !ai.plan) { plan(b, t, d); if (b.mode !== 'fight') return; }
    if (ai.plan === 'cover' && ai.cov) { inCover(b, t, d, dt, aimYaw); return; }
    if (ai.rl > 0 && d > 9 && ai.covT <= 0 && ai.tier < 2) { ai.covT = 5; ai.cov = BA.findCover(b, true); if (ai.cov) { ai.plan = 'cover'; return; } }
    if (ai.plan === 'flank' || ai.plan === 'push') {
      const push = ai.plan === 'push', gx = push ? ai.kx : ai.fx, gz = push ? ai.kz : ai.fz, seeNear = b.sees && d < (push ? 45 : 22);
      b.crouch = false; b.aim = seeNear || (push && d < 25);
      const done = BA.go(b, gx, gz, seeNear ? 3 : push && d < 18 ? 3.6 : 5.6, dt, push ? Math.max(3, b.sees ? g.pref * 0.8 : 3) : 2.5, seeNear || (push && d < 25) ? aimYaw : undefined, push && !(ai.upNo > G.now) ? ai.ky - 0.5 : undefined);      // 위층에 있는 상대에게는 층계로 올라간다
      if (seeNear) BA.fire(b, t, d, dt);
      if (done || ai.fail) { ai.planT = 0; if (push && !b.sees) ai.seenT = Math.min(ai.seenT, G.now - 4); }
      return;
    }
    BA.turn(b, aimYaw, d < 12 ? 9.5 : 7, dt);
    b.aim = true;
    if (ai.sup > 0.75 && ai.covT > 0.2 && ai.covT < 6 && d > 9 && ai.plan !== 'prone') { ai.covT = 0; ai.planT = Math.min(ai.planT, 0.1); }      // 총알이 스친다: 다시 숨을 데를 찾는다
    if (ai.plan === 'prone') {
      b.speed = 0; b.crouch = false; b.prone = true; b.pitch = Math.atan2(ai.ky - (b.y + 0.35), d);
      if (b.sees) BA.fire(b, t, d, dt); else if (G.now - ai.seenT > 1.5) ai.planT = 0;
      if (d < 24 || (b.flinchT > 0.1 && rnd() < 0.05)) ai.planT = 0;
      return;
    }
    if (ai.plan === 'hold') {
      b.speed = 0; b.crouch = d > 12;
      if (b.sees) BA.fire(b, t, d, dt); else if (G.now - ai.seenT < 4) suppress(b, dt);
      return;
    }
    /* 옆걸음: 알맞은 거리를 지키면서 좌우로 움직인다. 방향은 불규칙하게 바꾸고, 벽에 닿으면 돌아선다 */
    if ((b.strafeT -= dt) <= 0) { b.strafeT = 0.6 + rnd() * 1.5; b.strafe = rnd() < (b.hi ? 0.18 : 0.03) ? 0 : rnd() < 0.5 ? -1 : 1; }
    const rad = d > g.pref + 8 ? 1 : d < g.pref - 6 ? -0.7 : 0, mx = (dx / d) * rad + (dz / d) * b.strafe * 0.8, mz = (dz / d) * rad - (dx / d) * b.strafe * 0.8;
    if (rad !== 0) b.crouch = false;                        // 거리를 맞추러 움직일 때는 일어선다
    if (rad || b.strafe) {
      const x0 = b.x, z0 = b.z, sp = b.crouch ? 1.4 : d < 12 ? 3.6 : 3.2;
      if (!BA.step(b, mx, mz, sp, dt)) b.strafe = -b.strafe;
      else if (!b.vault && (ai.tier > 1 || ai.hit) && Math.hypot(b.x - x0, b.z - z0) < sp * dt * 0.35) { b.strafe = -b.strafe || 1; if (rad) ai.planT = Math.min(ai.planT, 0.3); }
    } else b.speed = 0;
    if (b.sees) BA.fire(b, t, d, dt);
  };

  /* ── 치료 ── 크게 다쳤으면 구급상자, 조금이면 붕대. 시작했으면 true */
  BA.heal = function (b) {
    const H = G.HEAL || {}, m = H.med || { t: 4 }, w = H.bandage || { t: 1.7, cap: 75 }, q = H.drink || { t: 2.2 };
    const k = b.hp < 55 && b.meds > 0 ? 'med' : b.hp < (w.cap || 75) - 8 && b.bandages > 0 ? 'bandage' : b.hp < 70 && b.meds > 0 ? 'med' : b.hp < 97 && b.drinks > 0 && !(b.boost > 20) ? 'drink' : null;
    if (!k) return false;
    b.healK = k; b.healT = (k === 'med' ? m.t : k === 'bandage' ? w.t : q.t) * (1.05 + 0.2 * rnd());
    if (k === 'bandage' && G.audio.bandage && Math.hypot(b.x - G.player.hx, b.z - G.player.hz) < 6) G.audio.bandage();
    return true;
  };
  BA.healing = function (b, dt) {
    b.crouch = true; b.speed = 0; b.aim = false; b.ai.st = 'heal';
    BA.reloading(b, dt);
    if ((b.healT -= dt) > 0) return;
    b.healT = 0;
    if (b.healK === 'med') { b.meds = Math.max(0, b.meds - 1); b.hp = 100; }
    else if (b.healK === 'bandage') { b.bandages = Math.max(0, b.bandages - 1); b.hp = Math.min(Math.max(b.hp, 75), b.hp + 15); }
    else { b.drinks = Math.max(0, b.drinks - 1); b.boost = 45; }
  };
})();
