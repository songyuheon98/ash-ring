/* 잿빛 고리 · botsense — 봇의 눈과 귀. 벽·연막·덤불 너머는 보지 못하고, 멀수록·가만히 있을수록·낮출수록 늦게 알아챈다.
   총성은 소음기를 단 만큼 가까이에서만 들리고, 뛰는 발소리는 곁에서만 들린다. 들은 자리는 어림이다 */
(function () {
  'use strict';
  const G = window.G, BA = G.BA, tx = BA.tx, tz = BA.tz;
  /* 세기별(쉬움·보통·어려움): see 보는 거리와 알아채는 빠르기, react 알아채고 겨누기까지(초), err 조준 오차, rest 점사 사이 쉼, crowd 한 사람에게 한꺼번에 달려드는 봇의 수, toss 투척물을 쓰는 정도.
     체력과 피해는 세기와 상관없이 같다(BA.DMG 사람에게 주는 피해) */
  BA.DMG = 0.85;
  BA.DIFF = [{ see: 0.72, react: 1.7, err: 1.2, rest: 1.5, crowd: 1, toss: 0.3 }, { see: 1, react: 1, err: 0.86, rest: 0.95, crowd: 2, toss: 0.6 }, { see: 1.15, react: 0.72, err: 0.62, rest: 0.75, crowd: 3, toss: 0.85 }];
  const DD = (b) => BA.DIFF[b.diff === undefined ? 1 : b.diff];
  const human = (BA.human = (t) => !!(t.isPlayer || t.isRemote));
  const prone = (t) => !!(t.prone || t.stance === 'prone');
  BA.eye = (b) => b.y + (b.prone ? 0.42 : b.crouch ? 1.05 : 1.55);
  /* 겨눌 높이: 가슴 */
  BA.chest = (t) => (t.isPlayer ? t.hy - (prone(t) ? 0.08 : 0.25) : t.y + (t.down ? 0.5 : prone(t) ? 0.25 : t.crouch ? 0.85 : 1.2));

  /* 덤불(flora2.js의 G.bushes가 있으면): 8 m 칸에 나눠 담아 두고, 시선이 우거진 덤불을 지나는지 본다 */
  let bg = null, bn = 0, half = 0;
  function bushGrid() {
    const L = G.bushes;
    half = G.cfg.SIZE / 2; bn = Math.ceil(G.cfg.SIZE / 8); bg = new Map(); bg.src = L;
    for (const q of L) { const k = Math.floor((q.z + half) / 8) * bn + Math.floor((q.x + half) / 8); const c = bg.get(k); if (c) c.push(q); else bg.set(k, [q]); }
  }
  BA.bushBlocks = function (ax, ay, az, bx, by, bz) {
    if (G.bushBlocks) return G.bushBlocks(ax, ay, az, bx, by, bz);      // flora2.js: 덤불·갈대·우거진 잎
    if (!G.bushes || !G.bushes.length) return false;
    if (!bg || bg.src !== G.bushes) bushGrid();
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 6) return false;
    const n = Math.ceil(len / 4), ll = len * len;
    let last = -1;
    for (let i = 0; i <= n; i++) {
      const x = ax + (dx * i) / n, z = az + (dz * i) / n, k = Math.floor((z + half) / 8) * bn + Math.floor((x + half) / 8);
      if (k === last) continue;
      last = k;
      const c = bg.get(k);
      if (!c) continue;
      for (let j = 0; j < c.length; j++) {
        const q = c[j], t = ((q.x - ax) * dx + (q.z - az) * dz) / ll;
        if (t < 0.04 || t > 0.99) continue;
        const ex = ax + dx * t - q.x, ez = az + dz * t - q.z, y = ay + (by - ay) * t - q.y;
        if (ex * ex + ez * ez < 0.55 && y > -0.2 && y < 0.95) return true;
      }
    }
    return false;
  };
  /* 얼마나 보이는가: 0 안 보임, 0.4 머리만, 1 온몸. 사람이 상대면 눈과 가슴을 따로 본다(몸을 숨긴 만큼 맞히기 어렵다) */
  BA.exposed = function (b, t) {
    const ax = b.x, ay = BA.eye(b), az = b.z, bx = tx(t), bz = tz(t), cy = BA.chest(t);
    if (G.smokeBlocks && G.smokeBlocks(ax, ay, az, bx, cy, bz)) return 0;
    let e = G.los(ax, ay, az, bx, cy, bz) ? 1 : 0;
    if (!e && human(t) && b.ai.tier < 2 && G.los(ax, ay, az, bx, t.hy !== undefined ? t.hy : t.y + 1.5, bz)) e = 0.4;
    if (e && Math.abs(bx - ax) + Math.abs(bz - az) > 12 && BA.bushBlocks(ax, ay, az, bx, cy, bz) && !(t.shotT && G.now - t.shotT < 1.2)) return 0;
    return e;
  };
  /* 이 상대를 알아볼 수 있는 거리(m): 서서 움직이면 멀리서도, 엎드리면 가까이에서만. 안개와 조준경도 셈에 넣는다 */
  BA.range = function (b, t) {
    const sp = t.speed || 0, fog = (G.fogBase ? G.fogBase.far : 460) * 0.5;
    let r = prone(t) ? 34 : t.crouch ? 62 : sp > 4.5 ? 132 : sp > 1 ? 115 : 92;
    if (t.ride || t.vehicle) r = 170;
    const shot = t.shotT && G.now - t.shotT < 2;
    if ((t.crouch || prone(t)) && !shot && sp < 2 && G.biome) { const m = G.biome(tx(t), tz(t)); if (m === 'meadow' || m === 'marsh' || m === 'dry') r *= 0.78; }      // 풀밭에 낮춘 몸
    if (!shot) r *= (1 - 0.32 * Math.min(1, G.nightK || 0)) * (1 - 0.18 * ((G.weather && G.weather.rain) || 0));      // 어둡거나 비가 오면 잘 안 보인다(총구 불꽃은 보인다)
    if (shot) r *= 1 + 0.6 * (t.quietK || 1);
    r *= DD(b).see * (b.sight || 1);
    if (b.ai.role === 'sniper') r *= shot ? 1.4 : 1.2;      // 저격수는 총구 불꽃을 200 m에서도 찾아낸다
    if (!human(t)) r *= 0.78 + 0.34 * Math.min(1.25, BA.heat);
    return Math.min(r, fog);
  };
  /* 새 상대를 알아챘는가(살필 때마다 한 번 뽑는다). 이미 노리던 상대는 놓치지 않는다 */
  function notice(b, t, d2) {
    const d = Math.sqrt(d2), R = BA.range(b, t), a = Math.abs(G.angDiff(b.yaw, Math.atan2(tx(t) - b.x, tz(t) - b.z)));
    if (d > R) return false;
    if (b.target === t || b.alertBy === t) return true;
    if (a > 1.2) return d < 3.2 || (d < 9 && (t.speed || 0) > 2 && !t.crouch);      // 등 뒤: 아주 가깝거나, 가까이서 걸어올 때만
    let p = 1.12 - Math.pow(d / R, 1.4);
    if (a > 0.6) p *= 0.55;
    if (b.ai.st === 'loot') p *= 0.7;                       // 물건을 뒤지는 동안에는 둘레를 덜 살핀다
    p = Math.max(p, 0.07);
    if (!human(t)) return Math.random() < p;
    /* 사람은 눈에 들어온 시간이 쌓여야 알아챈다: 처음 보는 순간에 바로 알아보는 일도, 뻔히 보이는데 오래 모르는 일도 없다. 반쯤 알아채면 그쪽을 돌아본다 */
    const A = b.ai.aw || (b.ai.aw = {}), k = t.isPlayer ? 'me' : t.id, q = A[k] || (A[k] = { v: 0, t: G.now }), el = G.now - q.t;
    q.t = G.now;
    if (el > 1.2) q.v = Math.max(0, q.v - (el - 0.6) * 0.3);
    q.v += p * 2.2 * DD(b).see * Math.min(0.6, el) * (0.75 + Math.random() * 0.5);
    if (q.v >= 1) { q.v = 0.6; return true; }
    if (q.v > 0.45 && d < 70 && !b.target) { b.ai.look = Math.atan2(tx(t) - b.x, tz(t) - b.z) + (Math.random() - 0.5) * 0.3; b.ai.lookT = 0.8; b.ai.nT = Math.max(b.ai.nT, G.now - 1); b.ai.nH = b.ai.nT; if (d < 35) b.faceTo = b.ai.look; }
    return false;
  }
  /* 표적 고르기 */
  BA.look = function (b) {
    const P = G.player, ai = b.ai, D = DD(b), now = G.now;
    let best = null, bd = 1e9, be = 0;
    if (G.matchT < 8 || b.blindT > 0) return null;          // 시작 직후에는 서로 쏘지 않는다. 섬광에 눈이 멀었다
    const hum = (t, high) => {
      if (high || G.mate(b, t)) return;
      const dx = tx(t) - b.x, dz = tz(t) - b.z, d2 = dx * dx + dz * dz;
      const e0 = d2 < 62500 ? BA.exposed(b, t) : 0;         // 정말 눈에 들어올 때만 알아채는 시간이 쌓인다(벽·연막 너머로는 쌓이지 않는다)
      if (!(e0 > 0) || (t.down && !BA.finish(b, t, Math.sqrt(d2))) || !notice(b, t, d2)) return;
      if (b.target !== t && b.alertBy !== t && (t.botsOn || 0) >= D.crowd && d2 > 324) return;      // 이미 여럿이 노리는 사람에게 더 몰려들지 않는다
      if (b.diff === 0 && G.matchT < 120 && b.target !== t && b.alertBy !== t && (d2 > 144 || G.now - (ai.shyT || -9) < 4 || (d2 > 16 && Math.random() < 0.7 && ((ai.shyT = now), true)))) return;   // 쉬움: 처음 2분 동안은 코앞이 아니면 먼저 시비를 걸지 않는다
      const w = d2 * (t.down ? 6 : 1) * (b.target === t ? 0.5 : 1);
      if (w >= bd) return;
      best = t; bd = w; be = e0;
    };
    if (P.alive && G.state === 'play') hum(P, P.deploy || (P.air && !(G.slides && G.slides.on) && P.y - G.heightAt(P.hx, P.hz) > 14));      // 강하 중인 플레이어는 노리지 않는다(줄을 타는 중이면 높이 있어도 노린다: 줄 위가 안전한 자리가 되지 않게)
    if (!G.solo) for (const o of G.others) if (o.alive && o.seen) hum(o, o.air && o.y - G.heightAt(o.x, o.z) > 14);
    for (const o of G.bots) {
      if (o === b || !o.alive || o.hide || o.drop || o.fall || G.mate(b, o)) continue;
      const dx = o.x - b.x, dz = o.z - b.z, d2 = dx * dx + dz * dz;
      if (d2 > 48400) continue;
      const w = d2 * (o.down ? 6 : 1) * (b.target === o ? 0.5 : 1);
      if (w >= bd || (o.down && !BA.finish(b, o, Math.sqrt(d2))) || !notice(b, o, d2)) continue;
      const e = BA.exposed(b, o);
      if (e > 0) { best = o; bd = w; be = e; }
    }
    ai.e = be;
    if (best) { ai.kx = tx(best); ai.kz = tz(best); ai.ky = BA.chest(best); ai.seenT = now; }
    return best;
  };

  /* ── 귀 ── */
  /* (x, z)에서 난 소리가 r m까지 들린다. 들은 봇은 그쪽을 어림으로 기억한다. who: 소리를 낸 쪽 */
  BA.noise = function (x, z, r, who) {
    const r2 = r * r;
    for (const b of G.bots) {
      if (!b.alive || b === who || b.down || !b.ai || b.fall || b.hide || (who && G.mate(b, who))) continue;
      const dx = x - b.x, dz = z - b.z, d2 = dx * dx + dz * dz;
      if (d2 > r2) continue;
      const ai = b.ai, d = Math.sqrt(d2);
      if (G.now - ai.nT < 1.5 && ai.nD < d) continue;       // 더 가까운 소리를 방금 들었다
      const er = d * 0.14;
      ai.nx = x + (Math.random() - 0.5) * 2 * er; ai.nz = z + (Math.random() - 0.5) * 2 * er; ai.nT = G.now; ai.nD = d; ai.nWho = who || null;
      if (d < 45 && !b.target) b.thinkT = Math.min(b.thinkT, 0.12 + Math.random() * 0.25);
    }
  };
  let stepT = 0;
  /* 지도에 찍히는 총성(G.pings)을 귀로 삼는다: 내 총, 다른 사람의 총, 폭발. 봇의 총은 쏠 때 바로 알린다(heard) */
  BA.listen = function (dt) {
    for (let i = G.pings.length - 1; i >= 0; i--) {
      const q = G.pings[i];
      if (q.heard === q.t) break;                             // 총성 표시는 돌려쓰므로(shoot.js) 들은 때를 적어 둔다
      q.heard = q.t;
      const P = G.player, mine = Math.abs(q.x - P.hx) + Math.abs(q.z - P.hz) < 1.5 ? P : null, k = q.q === undefined ? 1 : q.q;
      if (mine) { P.shotT = G.now; P.quietK = k; }
      BA.noise(q.x, q.z, 150 * k, mine);
    }
    if ((stepT -= dt) > 0) return;
    stepT = 0.45;                                             // 사람의 발소리: 뛰면 17 m, 걸으면 9 m. 앉거나 엎드려 가면 들리지 않는다. 차는 70 m
    const hear = (t) => {
      if (!t.alive || t.down) return;
      if (t.vehicle || t.veh >= 0) { if ((t.speed || 0) > 3) BA.noise(tx(t), tz(t), 70, t); return; }
      const sp = t.speed || 0;
      if (t.crouch || prone(t) || t.air || sp < 1.5) return;
      BA.noise(tx(t), tz(t), sp > 4.6 ? 17 : 9, t);
    };
    if (G.state === 'play') hear(G.player);
    if (!G.solo) for (const o of G.others) if (o.seen) hear(o);
  };
})();
