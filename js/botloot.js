/* 잿빛 고리 · botloot — 봇이 물자를 찾아 줍는다. 아직 안 가 본 자리(G.lootSpots)로 걸어가 둘레를 살피고, 눈에 띈 것 가운데 쓸모 있는 것을 실제로 집는다(집은 것은 사라진다).
   같은 분대의 사람에게는 남는 탄약과 회복 물품을 가끔 나눠 준다 */
(function () {
  'use strict';
  const G = window.G, BA = G.BA, rnd = Math.random;
  const VEST = { vest1: 1, armor: 2, vest3: 3 }, HELM = { helm1: 1, helm2: 2, helm3: 3 }, AM = { amS: 'small', amM: 'mid', amB: 'big', amH: 'shell' }, AMK = { small: 'amS', mid: 'amM', big: 'amB', shell: 'amH' };
  const STOCK = { med: ['meds', 1, 3], bandage: ['bandages', 2, 7], drink: ['drinks', 1, 3], nade: ['nade', 1, 3], smoke: ['smokes', 1, 2], flash: ['flashes', 1, 2], fire: ['fires', 1, 2] };
  const long = (b) => { let n = 0; for (const id of b.guns) if (!BA.gun(id).side && !BA.gun(id).melee) n++; return n; };
  const share = () => { const N = G.net; return N && N.on && N.live && !G.solo && (N.inMatch || N.isHost); };

  /* 차림을 다른 사람에게 알린다(방장이 봇을 굴린다): 든 총과 조끼·방탄모 단계 */
  BA.sendGear = function (b) {
    let w = null;                                             // 등에 메는 총: 들지 않은 긴 총 가운데 가장 나은 것(pmavatar.js가 그린다)
    for (const id of b.guns) { const g = BA.gun(id); if (id !== b.weapon && !g.side && !g.melee && (!w || g.worth > BA.gun(w).worth)) w = id; }
    b.weapon2 = w;
    if (share()) G.net.send({ t: 'bgear', b: b.id, w: b.weapon, v: b.vestLv || 0, h: b.helmLv || 0 });
  };
  G.on('init', () => {
    G.net.handlers.bgear = (d) => { const b = G.bots[d.b]; if (b && G.net.inMatch && !G.net.isHost) { b.weapon = d.w; b.vestLv = d.v; b.helmLv = d.h; } };
  });

  /* 가까이에 긴 총이 없는 동료가 있는가(1초에 한 번쯤만 다시 센다) */
  function needy(b) {
    const ai = b.ai;
    if (!G.sq.on || b.team < 0) return false;
    if (G.now - (ai.ndT || -9) < 1.2) return ai.nd;
    ai.ndT = G.now; ai.nd = false;
    for (const o of G.bots) if (o !== b && o.team === b.team && o.alive && !o.down && o.guns && !long(o) && Math.abs(o.x - b.x) + Math.abs(o.z - b.z) < 70) ai.nd = true;
    return ai.nd;
  }
  /* 분대가 고르게 갖췄는가: 서 있는 봇들의 차림 평균 */
  BA.teamGear = function (b) {
    if (!G.sq.on || b.team < 0) return BA.gear(b);
    let s = 0, n = 0;
    for (const o of G.bots) if (o.team === b.team && o.alive && !o.down && o.guns) { s += BA.gear(o); n++; }
    return n ? s / n : 0;
  };

  /* 그 총에 쓸 탄이 얼마나 남았는가(탄창 수) */
  const mags = (b, id) => ((b.mags[id] || 0) + (b.res[id] || 0)) / BA.gun(id).mag;
  /* 이 봇에게 얼마나 값진가(0이면 필요 없다) */
  function value(b, kind, hp) {
    const W = G.WEAPONS[kind];
    if (W) {
      const g = BA.gun(kind);
      if (g.melee || kind === 'pistol') return 0;
      if (b.guns.indexOf(kind) >= 0) return mags(b, kind) < 4 ? 16 : 0;
      if (g.side) return g.worth > BA.gun('pistol').worth * 1.2 && !b.guns.some((i) => BA.gun(i).side && i !== 'pistol') ? 14 : 0;
      const n = long(b);
      if (!n) return 110;
      if (n < 3 && needy(b)) return 0;                       // 아직 총이 없는 동료에게 양보한다
      let worst = 1e9, same = false;
      for (const id of b.guns) { const q = BA.gun(id); if (q.side || q.melee) continue; worst = Math.min(worst, q.worth); if (q.snip === g.snip && q.shot === g.shot) same = true; }
      if (b.ai.role === 'sniper' && g.snip && !b.guns.some((i) => BA.gun(i).snip)) return 62;      // 저격수는 먼 데를 쏘는 총부터 챙긴다
      if (n < 2) return same ? 26 : 44;
      return g.worth > worst * 1.25 ? 34 : 0;
    }
    if (kind === 'ammo' || AM[kind]) {
      let low = 1e9;
      for (const id of b.guns) { if (id === 'pistol' || (AM[kind] && BA.gun(id).fits !== AM[kind])) continue; low = Math.min(low, mags(b, id)); }
      return low > 1e8 ? 0 : low < 2.5 ? 46 : low < 5 ? 14 : 0;
    }
    const v = VEST[kind], h = HELM[kind];
    if (v || h) {
      const T = v ? G.ARMOR.vest : G.ARMOR.helm, lv = v || h, cl = (v ? b.vestLv : b.helmLv) || 0, ch = (v ? b.armor : b.helm) || 0, q = hp == null ? T[lv].hp : hp, w = v ? 26 : 20;
      if (lv > cl && q > T[lv].hp * 0.3) return w * (lv - cl) + 14;
      return cl && q > ch + T[cl].hp * 0.35 && lv >= cl - 1 ? 16 : 0;
    }
    const s = STOCK[kind];
    if (s) { const have = b[s[0]] || 0, base = kind === 'med' ? 30 : kind === 'bandage' ? 20 : kind === 'drink' ? 11 : 12; return have >= s[2] || (kind !== 'nade' && !G.HEAL[kind] && !G.throwKindAt) ? 0 : have ? base * 0.5 : base; }
    const A = G.ATT && G.ATT[kind];
    if (A && G.ATT_ON) { b.att = b.att || {}; return !b.att[A.slot] && b.guns.some((id) => A.fits.indexOf(id) >= 0 && id !== 'pistol') ? 9 : 0; }
    return 0;
  }
  BA.lootValue = value;
  const worthOf = (b, it) => {
    if (!it.loot) return value(b, it.kind, it.hp);
    let s = 0;
    for (const l of it.loot) if (l[1] > 0) s += value(b, l[0], l[2]);
    return s;
  };
  function swapOut(b, id) {                                   // 버리는 총을 바닥에 내려놓는다
    const i = b.guns.indexOf(id);
    if (i >= 0) b.guns.splice(i, 1);
    const a = rnd() * 6.283, x = b.x + Math.cos(a) * 0.8, z = b.z + Math.sin(a) * 0.8;
    G.dropItem(id, x, z, { rounds: b.mags[id] || 0, y: G.floorAt(x, z) });
    delete b.mags[id]; delete b.res[id];
  }
  /* 하나를 챙긴다. 챙긴 개수(못 챙기면 0) */
  function take(b, kind, n, hp, rounds) {
    const W = G.WEAPONS[kind];
    if (!value(b, kind, hp)) return 0;
    if (W) {
      const g = BA.gun(kind);
      if (b.guns.indexOf(kind) >= 0) { b.res[kind] = (b.res[kind] || 0) + (rounds == null ? g.mag : rounds); return 1; }
      if (g.side) { b.guns = b.guns.filter((i) => !BA.gun(i).side || i === 'pistol'); }
      else if (long(b) >= 2) { let w = null; for (const id of b.guns) { const q = BA.gun(id); if (!q.side && !q.melee && (!w || q.worth < BA.gun(w).worth)) w = id; } if (w) swapOut(b, w); }
      b.guns.push(kind); b.mags[kind] = rounds == null ? g.mag : rounds; b.res[kind] = (b.res[kind] || 0) + g.mag * 3;
      BA.pickGun(b, 25); b.ai.swT = 0;
      if (b.weapon === 'pistol') b.weapon = kind;
      BA.sendGear(b);
      return 1;
    }
    if (kind === 'ammo' || AM[kind]) {
      const k = n || 40;
      for (const id of b.guns) if (id !== 'pistol' && (kind === 'ammo' || BA.gun(id).fits === AM[kind])) b.res[id] = Math.min(BA.gun(id).mag * 12, (b.res[id] || 0) + (BA.gun(id).shot || BA.gun(id).snip ? Math.ceil(k * 0.4) : k));
      return k;
    }
    const v = VEST[kind], h = HELM[kind];
    if (v) { const T = G.ARMOR.vest[v]; b.vestLv = v; b.armor = hp == null ? T.hp : Math.min(hp, T.hp); BA.sendGear(b); return 1; }
    if (h) { const T = G.ARMOR.helm[h]; b.helmLv = h; b.helm = hp == null ? T.hp : Math.min(hp, T.hp); BA.sendGear(b); return 1; }
    const s = STOCK[kind];
    if (s) { const got = Math.min(n || s[1], s[2] + 1 - (b[s[0]] || 0)); if (got <= 0) return 0; b[s[0]] = (b[s[0]] || 0) + got; return got; }
    const A = G.ATT && G.ATT[kind];
    if (A) { b.att = b.att || {}; b.att[A.slot] = kind; if (A.quiet) b.quiet = A.quiet; if (A.slot === 'sight') b.sight = 1 + Math.min(0.35, ((A.zoom || 1) - 1) * 0.12); b.steady = (b.steady || 1) * 0.95; return 1; }
    return 0;
  }
  const tell = (m) => { if (share()) G.net.send(m); };
  /* 곁에 있는 물자에서 하나를 꺼내거나 집는다. 더 할 일이 있으면 true */
  function grab(b, it) {
    if (it.loot) {
      for (let k = 0; k < it.loot.length; k++) {
        const l = it.loot[k];
        if (!(l[1] > 0)) continue;
        const gear = VEST[l[0]] || HELM[l[0]] || G.WEAPONS[l[0]], got = take(b, l[0], gear ? 1 : l[1], l[2], l[3]);
        if (!got) continue;
        const n = gear ? l[1] : Math.min(got, l[1]);
        tell({ t: 'pick', i: it.id, k: k, n: n }); G.bagTake(it.id, k, n);
        return it.alive;
      }
      return false;
    }
    if (take(b, it.kind, it.n, it.hp, it.rounds)) { tell({ t: 'pick', i: it.id }); G.hideItem(it.id); }
    return false;
  }

  /* 차림이 얼마나 갖춰졌는가 0~100 */
  BA.gear = function (b) {
    const n = long(b);
    let s = n ? 38 + (n > 1 ? 8 : 0) : 0;
    if (n) for (const id of b.guns) if (id !== 'pistol' && mags(b, id) > 2.5) { s += 10; break; }
    return s + (b.vestLv || 0) * 7 + (b.helmLv || 0) * 4 + Math.min(2, b.meds || 0) * 5 + Math.min(4, b.bandages || 0) * 1.5 + Math.min(2, b.nade || 0) * 1.5;
  };

  /* ── 찾기 ── */
  const seen = (b) => { const k = b.team >= 0 ? 't' + b.team : 'b' + b.id, n = G.lootSpots.length; let a = BA.seen[k]; if (!a || a.length !== n) a = BA.seen[k] = new Uint8Array(n); return a; };
  /* 눈에 띄는 물자 가운데 가장 갖고 싶은 것: r m 안, 벽 너머의 것은 6 m 안에서만(총이 없으면 14 m). 사람 곁의 것은 분대원이 채 가지 않는다(총이 없는 분대원은 2.5 m 밖이면 집는다).
     min을 주면 그만큼 값진 것만 본다(뛰어서 지나가는 길에는 총만) */
  BA.spotItem = function (b, r, cx, cz, cr, min) {
    const L = G.items, P = G.player, ai = b.ai, mate = G.mate(b, P) && P.alive, away = ai.bare ? 2.5 : 6;
    let best = null, bs = 0;
    for (let i = 0; i < L.length; i++) {
      const it = L[i], dx = it.x - b.x, dz = it.z - b.z;
      if (dx > r || dx < -r || dz > r || dz < -r) continue;
      const d2 = dx * dx + dz * dz;
      if (d2 > r * r || it.y - b.y > 1.4 || b.y - it.y > (b.hi ? 0.9 : 2.5) || (ai.no && ai.no.indexOf(it.id) >= 0)) continue;
      if (it.want && it.want !== b && it.want.alive && it.want.ai && it.want.ai.it === it && G.mate(it.want, b)) continue;       // 동료가 이미 가지러 간다
      if (it.hold || (mate && Math.hypot(it.x - P.hx, it.z - P.hz) < away)) continue;
      if (cr && Math.hypot(it.x - cx, it.z - cz) > cr) continue;
      const v = worthOf(b, it);
      if (!(v > (min || 0))) continue;
      const s = v / (7 + Math.sqrt(d2));
      if (s > bs) { bs = s; best = it; }
    }
    if (!best || G.outsideZone(best.x, best.z)) return null;
    if (b.hi ? G.bldAt(best.x, best.z) !== b.hi : Math.abs(best.y - G.floorAt(best.x, best.z)) > 0.9) return null;      // 다른 집 위의 것은 놔둔다(위층의 자리는 seek가 층계로 데려간다)
    const d = Math.hypot(best.x - b.x, best.z - b.z);
    return d < (ai.bare ? 14 : 6) || G.los(b.x, b.y + 1.5, b.z, best.x, best.y + 0.4, best.z) ? best : null;
  };
  /* 다친 봇이 쓸 회복 물품: r m 안에서 가장 가까운 것(사람이 건네려고 발밑에 내려놓은 것도 집는다). 없으면 null */
  BA.spotAid = function (b, r) {
    let best = null, bd = r;
    for (const it of G.items) {
      const d = Math.hypot(it.x - b.x, it.z - b.z);
      if (d >= bd || !it.alive || Math.abs(it.y - b.y) > (b.hi ? 0.9 : 2.5) || (b.ai.no && b.ai.no.indexOf(it.id) >= 0)) continue;
      if (it.loot ? !it.loot.some((l) => l[1] > 0 && (l[0] === 'med' || l[0] === 'bandage')) : it.kind !== 'med' && it.kind !== 'bandage') continue;
      if ((b.hi ? G.bldAt(it.x, it.z) !== b.hi : Math.abs(it.y - G.floorAt(it.x, it.z)) > 0.9) || G.outsideZone(it.x, it.z)) continue;
      bd = d; best = it;
    }
    return best;
  };
  /* 축대·성벽처럼 땅보다 높은 판 위의 자리: 30 m쯤 떨어진 땅에서 걸어 올라올 수 있는가. 세 방향에서 묻는다 */
  const climbable = (BA.climbable = function (s) {
    let n = 0;
    for (let i = 0; i < 40 && n < 3; i++) {
      const a = i * 2.4, r = 22 + (i % 5) * 5 + (i > 23 ? 35 : 0), x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r, h = G.heightAt(x, z);
      if (h < 0.5 || G.floorAt(x, z) - h > 0.1 || !G.navFree(x, z)) continue;
      const p = G.navPath(x, z, s.x, s.z, true), e = p && p[p.length - 1];
      n++;
      if (p && (!e || (Math.hypot(e.x - s.x, e.z - s.z) < 2 && Math.abs(G.floorAt(e.x, e.z) - G.floorAt(s.x, s.z)) < 0.6))) return true;
    }
    return false;
  });
  /* 그 자리가 몇 층인가: 0 땅, 1 층계로 갈 수 있는 위층, 2 갈 수 없는 곳. 섬이 지어진 뒤 한 번만 잰다. lv의 3은 아직 모르는 판 위(가기로 고를 때 길을 찾아 본다) */
  let lv = null, miss = {};
  BA.spotUp = function (i) {
    const S = G.lootSpots;
    if (!lv || lv.length !== S.length) { lv = new Int8Array(S.length).fill(-1); miss = {}; }
    if (lv[i] >= 0) return lv[i] === 3 ? 0 : lv[i];
    const s = S[i];
    if (s.y === undefined || s.y - G.floorAt(s.x, s.z) < 0.9) { lv[i] = G.floorAt(s.x, s.z) - G.heightAt(s.x, s.z) > 0.5 ? 3 : 0; return 0; }
    const L = G.levelAt && G.levelAt(s.x, s.y, s.z);
    let ok = !!L;
    if (L) for (let f = 0; f < L.f; f++) if (!L.b.up[f]) ok = false;
    return (lv[i] = ok ? 1 : 2);
  };
  /* 다음에 뒤질 자리: 가깝고, 우리가 아직 안 가 봤고, 다음 원 안이거나 다녀올 시간이 있는 곳. 없으면 false */
  const held = [];
  BA.seek = function (b, cx, cz, cr) {
    const S = G.lootSpots, V = seen(b), ai = b.ai, Z = G.zone, late = Z.phase > 0 || (Z.state === 'shrink') || Z.t < 25;
    let bi = -1, bs = 1e9;
    for (const o of G.bots) if (o !== b && o.team === b.team && o.team >= 0 && o.alive && o.ai && o.ai.goal === 'loot' && o.ai.gSpot >= 0) held.push(o.ai.gSpot);      // 동료가 뒤지러 가는 자리는 비켜 준다
    for (let i = 0; i < S.length; i++) {
      if (V[i] || held.indexOf(i) >= 0) continue;
      const s = S[i], d = Math.hypot(s.x - b.x, s.z - b.z);
      if (d > 420 || (cr && Math.hypot(s.x - cx, s.z - cz) > cr) || G.outsideZone(s.x, s.z)) continue;
      const dz = Math.hypot(s.x - Z.ncx, s.z - Z.ncz) - Z.nr;
      let q = d * (0.75 + rnd() * 0.5) + (dz > 0 ? dz * (late ? 3 : 0.5) : 0);
      if (d < 3) q = 0;
      const u = q < bs ? BA.spotUp(i) : 0;
      if (u === 2) continue;
      if (u === 1 ? !b.hi || Math.abs(s.y - b.y) > 1.5 : b.hi) q += 9;      // 층계를 오르내리는 수고
      if (q < bs) { bs = q; bi = i; }
    }
    held.length = 0;
    if (bi < 0) return false;
    if (lv[bi] === 3 && BA.navLeft > 0) {                     // 판 위의 자리는 처음 고를 때 한 번 길을 찾아 보고 적어 둔다
      BA.navLeft--; lv[bi] = climbable(S[bi]) ? 0 : 2;
      if (lv[bi] === 2) return BA.seek(b, cx, cz, cr);
    }
    ai.gSpot = bi; ai.gx = ai.gyx = S[bi].x; ai.gz = S[bi].z; ai.gy = BA.spotUp(bi) ? S[bi].y : undefined;
    return true;
  };
  /* 갈 곳의 높이: 위층의 자리를 정할 때 함께 적어 둔 것(갈 곳이 바뀌었으면 땅으로 친다) */
  BA.goalY = (ai) => (ai.gyx === ai.gx ? ai.gy : undefined);
  const blacklist = (ai, it) => { ai.no = ai.no || []; ai.no.push(it.id); if (ai.no.length > 8) ai.no.shift(); };
  /* 물자를 줍는 중이거나 찾아가는 중의 한 프레임. 할 일이 없어졌으면 false */
  BA.loot = function (b, dt, speed) {
    const ai = b.ai;
    if (ai.it) {
      const it = ai.it;
      if (!it.alive || G.now - ai.itT > 14) { if (it.alive) blacklist(ai, it); ai.it = null; ai.lkT = 0; return true; }
      ai.st = 'loot';
      if (Math.hypot(it.x - b.x, it.z - b.z) > 1.15) {
        b.crouch = false;
        BA.go(b, it.x, it.z, speed, dt, 1.05, undefined, b.hi ? it.y + 0.3 : undefined);
        if (ai.fail) { blacklist(ai, it); ai.fail = false; ai.it = null; }
        return true;
      }
      b.speed = 0; b.crouch = true;                          // 몸을 숙여 집는다
      BA.turn(b, Math.atan2(it.x - b.x, it.z - b.z), 6, dt);
      if ((ai.pk = (ai.pk || 0) + dt) < (it.loot ? 0.85 : 0.65)) return true;
      ai.pk = 0;
      if (!grab(b, it)) { ai.it = null; ai.lkT = 0; b.crouch = false; }
      return true;
    }
    if ((ai.lkT = (ai.lkT || 0) - dt) <= 0) {                // 1초쯤마다 둘레를 살핀다
      ai.lkT = 0.7 + rnd() * 0.6;
      const it = BA.spotItem(b, 17, ai.ax, ai.az, ai.ar);
      if (it) { ai.it = it; ai.itT = G.now; it.want = b; ai.pk = 0; return true; }
    }
    if (ai.goal !== 'loot') return false;
    ai.st = 'loot'; b.crouch = false;                       // 줍느라 숙였던 몸을 편다(앉은 채로 뛰어다니지 않게)
    const near = Math.hypot(ai.gx - b.x, ai.gz - b.z);
    if (BA.go(b, ai.gx, ai.gz, near < 14 ? Math.min(speed, 4.4) : speed, dt, 1.6, undefined, BA.goalY(ai))) {
      if (ai.gSpot >= 0) seen(b)[ai.gSpot] = 1;
      if (ai.lkT > 0.25) ai.lkT = 0.2;                       // 도착: 한 번 더 둘러보고 다음 자리로
      if ((ai.inside = (ai.inside || 0) + dt) > 0.6) { ai.inside = 0; ai.goal = ''; ai.gT = 0; }
      b.speed = 0; b.yaw += dt * 2.2 * ai.side;
      return true;
    }
    if (ai.fail) {
      const i = ai.gSpot;
      if (i >= 0) { seen(b)[i] = 1; if (lv && near < 45 && (miss[i] = (miss[i] || 0) + 1) > 2) lv[i] = 2; }      // 세 번이나 못 간 자리는 아무도 다시 찾지 않는다
      ai.fail = false; ai.goal = ''; ai.gT = 0;
    }
    return true;
  };

  /* 쓰러진 봇의 짐(items.js의 dropLoot가 부른다): 실제로 지니고 있던 두 번째 총, 투척물, 부착물을 더 넣는다 */
  G.botBag = function (b, l) {
    const put = (k, n) => { if (n > 0 && l.length < 10 && !l.some((q) => q[0] === k)) l.push([k, n]); };
    if (b.guns) for (const id of b.guns) if (id !== 'pistol' && id !== b.weapon && G.WEAPONS[id]) put(id, 1);
    if (G.THROW_ON) { put('smoke', b.smokes || 0); put('flash', b.flashes || 0); if (b.fires > 0) put('fire', b.fires); }
    if (b.att && G.ATT_ON && !l.some((q) => q[4])) for (const k in b.att) put(b.att[k], 1);
    return l;
  };

  /* 근처에 떨어진 가방(쓰러진 이의 짐)은 멀리서도 눈에 띈다 */
  BA.spotBag = function (b, r) {
    let best = null, bd = r * r;
    for (const it of G.items) {
      if (it.kind !== 'bag' || (b.ai.no && b.ai.no.indexOf(it.id) >= 0)) continue;
      const d2 = (it.x - b.x) * (it.x - b.x) + (it.z - b.z) * (it.z - b.z);
      if (d2 < bd && worthOf(b, it) > 24 && !G.outsideZone(it.x, it.z) && Math.abs(it.y - G.floorAt(it.x, it.z)) < 0.9) { bd = d2; best = it; }
    }
    return best && G.los(b.x, b.y + 1.5, b.z, best.x, best.y + 0.5, best.z) ? best : null;
  };

  /* 남는 것을 곁의 사람(분대원)에게 나눠 준다: 탄이 얼마 없거나, 다쳤는데 회복 물품이 없을 때 */
  BA.give = function (b, dt) {
    const P = G.player, ai = b.ai;
    if (!G.mate(b, P) || !P.alive || P.down || P.vehicle || P.air || G.state !== 'play') return false;
    const d = Math.hypot(P.hx - b.x, P.hz - b.z);
    if (d > 14 || d < 0.6 || G.now - (BA.gaveT || -99) < 25) return false;
    let kind = null, n = 0, word = '', id = null;
    if (P.hp < 72 && !(P.meds > 0) && !(P.bandages > 1)) {
      if (b.bandages > 2) { kind = 'bandage'; n = 2; word = '붕대를'; }
      else if (b.meds > 1) { kind = 'med'; n = 1; word = '구급상자를'; }
    }
    if (!kind) {
      const W = G.WEAPONS[P.weapons[P.cur]], g = P.weapons.length && W ? BA.gun(P.weapons[P.cur]) : null;
      if (!g || g.melee || P.ammo > g.mag * 1.2) return false;
      id = b.guns.find((i) => i !== 'pistol' && (b.res[i] || 0) > BA.gun(i).mag * 1.6);
      if (!id) return false;
      n = g.shot || g.snip ? 10 : 30;
      kind = W.ammo && G.AMMO && AMK[W.ammo] ? AMK[W.ammo] : 'ammo'; word = '탄약을';
    }
    if (d > 2.4) { b.crouch = false; BA.go(b, P.hx, P.hz, 3.6, dt, 2.2); return !ai.fail; }      // 곁으로 가서 건넨다
    if (kind === 'bandage') b.bandages -= n; else if (kind === 'med') b.meds--; else b.res[id] -= Math.min(b.res[id], n);
    const k = Math.min(0.9, d * 0.5), x = b.x + ((P.hx - b.x) / d) * k, z = b.z + ((P.hz - b.z) / d) * k, y = G.floorAt(x, z);
    if (!G.dropItem(kind, x, z, { n: n, y: y }) && kind !== 'ammo') G.dropItem('ammo', x, z, { n: n, y: y });
    BA.gaveT = G.now;
    G.feed(b.name + ' · ' + word + ' 나눠 줬다', 'pick');
    return true;
  };
})();
