/* 잿빛 고리 · net3 — 멀티플레이(3/4): 판 시작과 늦은 합류(지금까지의 판을 통째로 넘겨준다), 방장이 하는 일(봇·재 폭풍·봇 장비·판 닫기), 물자, 매 프레임, 대기실 화면.
   다른 파일이 늦게 온 사람에게 넘길 것이 있으면 G.netSnap(이름, 꺼내기, 넣기)로 맡긴다 */
(function () {
  'use strict';
  const G = window.G, N = G.net, P = G.player, r2 = N.r2, $ = (id) => document.getElementById(id), ZS = ['wait', 'shrink', 'done'];
  const snaps = {};
  G.netSnap = function (name, get, set) { snaps[name] = [get, set]; };
  const on = () => (N.on || !!N.re) && N.live;
  const lv3 = (v) => (v > 0 ? Math.min(3, v | 0) : 0), whole = (v) => Math.max(0, Math.ceil(v || 0));

  /* 봇 하나의 지금: [이름, 무기, 분대(-1 개인전, -2 쉼), 조끼, 방탄모, 살아 있음, 조끼 내구, 방탄모 내구, 구급, 붕대, 수류탄, 처치, 실력, 소음] */
  const botRow = (b) => [b.name || (b.name = '병사 ' + (b.id + 1)), b.weapon, b.team, b.vestLv || 0, b.helmLv || 0, b.alive ? 1 : 0, whole(b.armor), whole(b.helm), b.meds || 0, b.bandages || 0, b.nade || 0, b.kills || 0, r2(b.skill || 0.7), r2(b.quiet || 1), b.foe === false ? 0 : 1];
  const moved = (v) => v.hp !== undefined && v.hp < 1 ? true : v.dead || v.tires || (v.home && Math.hypot(v.x - v.home[0], v.z - v.home[1]) > 1);
  const carRow = (v) => [v.id, r2(v.x), r2(v.z), r2(v.yaw), v.hp === undefined ? 1 : r2(v.hp), v.fuel === undefined ? 1 : r2(v.fuel), v.tires || 0, v.dead ? 1 : 0];
  /* 지금 판의 전부(시작할 때와 늦게 온 사람에게 보낸다). sq: 분대전인가, tm: {접속 번호: 분대}, pl: 사람들 [번호, 살아 있음, 분대, 처치, 체력] */
  function world(to, late) {
    const m = { t: 'start', late: late ? 1 : 0, n: N.party, sky: G.skyCode || G.skyIdx, sq: G.sq.on ? 1 : 0, tm: N.tm || {}, air: late ? G.airState() : [], items: G.itemList(), bots: G.bots.map(botRow), mt: late ? r2(N.mt || G.matchT) : 0, tot: G.matchTotal || 0, st: G.sq.total || 0,
      gl: late && G.brokenPanes ? G.brokenPanes() : [], z: late ? zoneRow() : null, pl: [], vs: late ? G.vehicles.filter(moved).map(carRow) : [], mid: N.mid };      // gl: 이미 깨진 창유리, vs: 옮겨졌거나 상한 차, mid: 이 판의 번호
    if (N.inMatch) m.pl.push([N.id, G.state !== 'over' && P.alive ? 1 : 0, P.team, P.kills, whole(P.hp)]);
    for (const p of G.others) if ((late ? !p.room : N.roster.indexOf(p.id) >= 0) && (p.alive || p.out)) m.pl.push([p.id, p.alive ? 1 : 0, p.team, p.kills || 0, p.hp || 0]);
    if (late) { m.sn = {}; for (const k in snaps) { try { m.sn[k] = snaps[k][0](); } catch (e) { console.error(e); } } }
    if (to) { m.to = to; m.had = N.peers[to] && N.peers[to].exp ? 1 : 0; m.kl = m.had ? N.peers[to].kills | 0 : 0; }      // had: 이 판에 있던 사람이 돌아왔다(참가자 수에 두 번 세지 않는다)
    return m;
  }
  let coming = -99;                                            // 뛰어든 사람의 첫 소식을 기다리는 동안(섬을 짓느라 몇 초 걸린다)에는 판을 닫지 않는다
  G.sendWorld = function (to) { const p = N.peers[to]; if (p) { p.out = p.left = p.watch = false; if (!p.away && !p.alive) coming = N.clock() + 12; } N.send(world(to, true)); N.fullBots(); N.fullState(); };      // 이어서 봇들의 온전한 자리를 바로 보낸다

  /* 새 판에 들어가기 전에 지난 판의 자취를 지운다 */
  function clearPeople(ids) {
    const now = N.clock();
    for (const p of G.others) {
      p.alive = p.down = p.watch = p.out = p.left = false; p.kills = 0; p.hp = 100; p.boost = 0; p.vestLv = p.helmLv = 0; p.armor = p.helm = 0; p.weapon = 'pistol'; p.exp = 0; p.att = null; p.px = null; p.hitBy = null; p.dnBy = null; p.downBy = null; p.revK = 0;
      N.wipe(p); G.releaseVeh(p);
      if (ids && ids.indexOf(p.id) >= 0) { p.alive = true; p.exp = now; }      // 아직 자리가 안 왔어도 판에 있는 사람으로 센다(순위와 승패가 어긋나지 않게)
    }
    G.netBots(); N.fullState(); N.fullBots(); N.won = null; N.doneT = 0; lingerT = 0; coming = -99; gear.length = 0; zSig = '';
  }
  /* 출격을 지휘하는 사람이 판을 시작한다: 내 쪽에서 판(봇·물자·구역)을 만들고 대기실에 있던 모두에게 알린다 */
  G.hostStart = function () {
    if (!N.isHost || N.live || !N.on) return;
    N.roster = G.others.filter((p) => p.room && p.buf.length && !p.old).map((p) => p.id);      // 대기실에 있던 사람들이 이번 판에 함께 들어간다
    N.party = N.roster.length; G.matchSquad = !!G.opt.squad;   // 방식(개인전·분대전)은 출격을 지휘하는 사람이 고른 대로
    N.live = true; N.inMatch = true; N.wantJoin = false; N.deadSent = false; G.solo = false; N.mid = ((N.id * 100003 + Date.now()) % 1e9) | 0;
    clearPeople(N.roster);
    G.newMatch();
    for (const p of G.others) p.alive = N.roster.indexOf(p.id) >= 0;
    if (G.inVR) G.startPlay();
    N.send(world(0, false));
    N.changed();
    if (N.started) N.started(false);
  };
  /* 시작 알림을 받았다. 대기실에 있던 사람만 함께 들어간다. late는 진행 중인 판의 상태(뛰어들겠다고 했을 때와, 끊겼다가 돌아왔을 때만 쓴다) */
  G.netStart = function (d) {
    if (N.isHost && N.live && N.inMatch) return;               // 내가 굴리는 판이 있는데 남이 또 판을 열었다: 내 판을 지킨다
    if (d.late && N.resync && N.resync(d)) return;             // 끊겼다 돌아온 나: 새로 시작하지 않고 그사이의 것만 맞춘다(net4.js)
    N.live = true; N.items = d.items; N.botInfo = d.bots; N.party = d.n || 0; N.air = d.air || []; N.sky = d.sky || 0; N.sq = !!d.sq; N.tm = d.tm || {}; N.mid = d.mid || 0;
    N.changed();
    if (d.late) { if (!N.wantJoin) return; }
    else if (G.state !== 'room' || G.solo) { N.inMatch = false; return; }      // 내가 끼지 않은 새 판
    N.wantJoin = false; N.inMatch = true; N.deadSent = false;
    clearPeople(null);
    if (d.late) N.send({ t: 'in' });                           // 앞서 쓰러졌거나 나갔던 기록을 모두의 화면에서 지운다
    G.newMatch();
    people(d);
    if (d.tot) G.matchTotal = d.tot + (d.late && !d.had ? 1 : 0);
    if (G.sq.on && d.st > 0) G.sq.total = d.st + (d.late && !(N.tm && N.tm[N.id] !== undefined) ? 1 : 0);
    if (d.late && d.had && d.kl > 0) P.kills = Math.min(300, d.kl | 0);      // 나갔다 돌아온 사람: 남의 화면에 남아 있던 처치 수를 이어받는다
    if (d.late) N.applyRest(d);
    if (G.inVR) G.startPlay();
    if (N.started) N.started(!!d.late);
  };
  function people(d) {
    const now = N.clock();
    for (const e of Array.isArray(d.pl) ? d.pl : []) {
      const p = Array.isArray(e) && N.peers[e[0]];
      if (!p) continue;
      p.alive = !!e[1]; p.out = !e[1]; if (G.sq.on && e[2] >= 0) p.team = e[2]; p.kills = e[3] | 0; p.hp = e[4] | 0; p.exp = now;
      if (p.out) p.g.visible = false;
    }
  }
  N.applyPeople = people;
  /* 이미 진행된 판에 맞춘다: 판 시간, 폭풍, 깨진 창, 옮겨진 차, 다른 파일이 맡긴 것 */
  N.applyRest = function (d) {
    N.mt = d.mt > 0 ? d.mt : 0; if (d.mt > 0) G.matchT = d.mt;
    if (Array.isArray(d.z)) N.handlers.z({ a: d.z });
    if (d.gl && G.applyBrokenPanes) G.applyBrokenPanes(d.gl);
    for (const w of Array.isArray(d.vs) ? d.vs : []) {
      const v = G.vehicles[w[0]];
      if (!v || w.length < 8 || v === P.vehicle || v.driver) continue;
      v.x = w[1]; v.z = w[2]; v.yaw = w[3]; if (v.hp !== undefined) v.hp = w[4]; if (v.fuel !== undefined) v.fuel = w[5]; if (v.tires !== undefined) v.tires = w[6];
      if (w[7] && !v.dead && v.K) { v.dead = true; v.burn = 1; v.deadT = 60; v.fire = 0; }
      v.y = G.floorAt(v.x, v.z); G.placeVehicle(v, 1);
    }
    if (d.sn && typeof d.sn === 'object') for (const k in d.sn) if (snaps[k]) { try { snaps[k][1](d.sn[k]); } catch (e) { console.error(e); } }
  };

  /* 봇 장비 한 줄을 적용한다 */
  function dress(b, w, vl, ar, hl, hm) {
    if (G.WEAPONS[w]) b.weapon = w;
    b.vestLv = lv3(vl); b.helmLv = lv3(hl);
    b.armor = b.vestLv ? (ar >= 0 ? ar : G.ARMOR.vest[b.vestLv].hp) : 0; b.helm = b.helmLv ? (hm >= 0 ? hm : G.ARMOR.helm[b.helmLv].hp) : 0;
  }
  /* 방장이 아닌 쪽의 봇: 이름과 장비만 받아 두고, 위치는 방장이 보내는 대로 그린다 */
  G.puppetReset = function () {
    G.bots.forEach((b, i) => {
      const s = (N.botInfo && N.botInfo[i]) || [b.name, 'smg'];
      b.name = String(s[0] || b.name || '병사 ' + (i + 1)).slice(0, 24); dress(b, s[1], s[3], s[6], s[4], s[7]);
      b.meds = s[8] | 0; b.bandages = s[9] | 0; b.nade = s[10] | 0; b.kills = s[11] | 0; b.skill = s[12] || 0.7; b.quiet = s[13] || 1; b.foe = s[14] !== 0;
      b.alive = b.team !== -2 && s[5] !== 0; b.hp = 100; b.deadT = b.alive ? 0 : 99; b.crouch = b.prone = b.swim = b.down = b.hide = b.drop = b.glide = b.air = b.aim = false; b.speed = 0; b.fall = null; b.ride = null; b.reloadT = b.healT = b.offT = 0; b.hitBy = b.dnBy = b.downBy = null;
      b.g.visible = false; b.g.rotation.set(0, 0, 0);
    });
  };
  /* 방장을 이어받았다: 봇을 지금 자리에서 다시 생각하게 한다 */
  G.adoptBots = function () {
    /* 봇 묶음이 판을 시작한 화면에서만 만들어 두는 것들: 이어받은 화면에는 없으니 여기서 만든다(없으면 봇이 물자를 찾다가 멈춘다) */
    const BA = G.BA;
    if (BA) { const n = G.bots.filter((b) => b.team !== -2).length; if (BA.reset) BA.reset(n); else { BA.seen = {}; BA.teams = {}; BA.zl0 = 0; BA.heat = BA.heat || 1; BA.start = n; } }
    for (const b of G.bots) {
      const n = b.nv && b.nv.buf[b.nv.buf.length - 1];
      if (n) { b.alive = !!(n.f & 4) && b.team !== -2; if (!b.alive) b.deadT = Math.max(b.deadT || 0, 0.01); }      // 막 쓰러진 봇이 되살아나지 않게 마지막 말을 따른다
      Object.assign(b, { ride: null, path: null, drop: false, hide: false, revT: 0, revK: 0, revBy: null, farT: 0, vault: null, vaultCd: 0, air: false, healT: 0, reloadT: 0, flinchT: 0, meds: b.meds || 0, nade: b.nade || 0, mode: 'roam', target: null, sees: false, lost: 0, faceTo: null, wx: b.x, wz: b.z, thinkT: Math.random() * 0.6, reactT: 0.2, burst: 3, fireT: 0, pauseT: 0,
        strafe: 1, strafeT: 1, stuckT: 0, detour: 0, lx: b.x, lz: b.z, zphase: -1, alertBy: null, alertT: 0, armor: b.armor || 0, vestLv: b.vestLv || 0, helm: b.helm || 0, helmLv: b.helmLv || 0, bandages: b.bandages || 0, skill: b.skill || 0.7, hp: b.hp > 0 ? b.hp : 100 });
      if (G.BA) b.ai = null;                                  // 봇 묶음(bots)이 다시 맡으면서 생각을 새로 만든다
      if (b.alive && b.y > G.floorAt(b.x, b.z, b.y + 0.5) + 25 && !G.BA) b.y = G.floorAt(b.x, b.z);
    }
    const Z = G.zone;
    if (Z.state === 'shrink') { const k = G.clamp(1 - Z.t / (Z.total || 1), 0, 0.98); if (Z.fr === undefined || !(Z.fr > Z.nr)) { Z.fr = (Z.r - Z.nr * k) / (1 - k); Z.fx = (Z.cx - Z.ncx * k) / (1 - k); Z.fz = (Z.cz - Z.ncz * k) / (1 - k); } }      // 줄어들던 폭풍을 그 자리에서 이어 좁힌다
    N.fullBots(); zSig = ''; N.doneT = 0;
    if (N.adopted) N.adopted();
    N.sendBots(true); zoneOut(true);                           // 바로 한 번 보내 모두의 화면이 멈추지 않게 한다
    G.feed('방장을 이어받았다', 'info');
  };
  /* 판을 떠나 있는 방장이 그 판을 남에게 넘기거나 닫을 때: 굴리던 봇과 보급기를 치운다 */
  G.dropMatch = function () {
    for (const b of G.bots) { b.alive = false; b.g.visible = false; }
    G.resetAir(); G.sq.on = false;
    if (G.state === 'title') N.send({ t: 'idle' });
  };
  /* 내가 굴리는 판을 떠났다: 판에 남은 사람이 있으면 방장을 넘긴다(넘길 사람이 있으면 true). 굴리는 화면이 갑판이나 개인 대기실에 있으면
     거기서 다시 뛰어들 때 자기 자신에게 판을 물어 새 섬이 만들어지고, 창을 가리면 모두의 봇이 굳는다 */
  G.handHost = function () {
    if (!N.on || !N.isHost || !N.live || N.inMatch) return false;
    const heir = N.heirs(N.id).length > 0;
    N.hostless();                                              // 바로 넘기고, 끊긴 사람만 남았으면 돌아올 때까지 기다리고, 아무도 없으면 닫는다
    return heir;
  };
  G.closeMatch = function () {
    if (!N.isHost || !N.live || N.inMatch) return;
    N.send({ t: 'end' }); N.closeMatch(); G.dropMatch(); N.changed();
  };
  /* 방장이 남에게 넘어갔다(내 화면이 잠깐 멈췄다): 내 봇은 그만 굴리고 새 방장의 말을 따른다 */
  G.yieldBots = function () {
    for (const b of G.bots) { if (b.ride && G.botLeave) G.botLeave(b); Object.assign(b, { ride: null, target: null, path: null, fall: null, drop: false, vault: null }); }
    G.netBots();
    if (N.askWorld) N.askWorld();                              // 그사이 바뀐 물자와 봇을 받아 맞춘다
  };

  /* ---- 물자 ---- 떨구고 모두에게 알린다. 판을 굴리지 않는 쪽은 자기가 내려놓은 것(extra.hold)만 떨굴 수 있다. e는 물자 목록의 다섯째 값과 같은 꼴이다(items.js packItem).
     번호는 접속 번호와 뽑은 수를 섞어 붙인다: 새로고침하고 돌아온 사람이 예전 번호를 다시 쓰지 않는다 */
  let seq = 1000 + ((Math.random() * 900000) | 0);
  G.dropItem = function (kind, x, z, extra) {
    if (G.puppet() && !(extra && extra.hold)) return null;
    const net = on() && !G.solo && (N.inMatch || N.isHost), gone = G.itemRoom();
    if (net && !(extra && extra.id !== undefined)) extra = Object.assign({}, extra, { id: (N.id + 1) * 1e6 + (seq++ % 1e6) });
    const it = G.spawnItem(kind, x, z, extra);
    if (net && gone >= 0) N.send({ t: 'pick', i: gone });
    if (net && it) N.send({ t: 'drop', k: kind, x: r2(x), z: r2(z), e: G.packItem(it) });
    return it;
  };
  N.handlers.drop = (d) => { if (N.inMatch || N.isHost) G.spawnItem(d.k, d.x, d.z, G.unpackItem(d.e)); };
  /* 남이 주웠다: k가 있으면 가방에서 하나 꺼낸 것, 없으면 물자째로. 두 사람이 거의 같이 주우면 둘 다 갖는다(뺏기는 것보다 낫다) */
  N.handlers.pick = (d) => { if (!N.inMatch && !N.isHost) return; if (d.k === undefined) G.hideItem(d.i); else G.bagTake(d.i, d.k, d.n === undefined ? 1 : d.n); };

  /* ---- 재 폭풍 ---- 방장은 바뀔 때와 2초마다 알리고, 받은 쪽은 그사이를 제 시계로 똑같이 좁힌다 */
  let zSig = '', zT = 0;
  function zoneRow() { const Z = G.zone, q = (v) => r2(v || 0); return [q(Z.cx), q(Z.cz), q(Z.r), q(Z.ncx), q(Z.ncz), q(Z.nr), Z.phase, ZS.indexOf(Z.state), q(Z.t), q(Z.total), q(Z.dps), q(Z.fx === undefined ? Z.cx : Z.fx), q(Z.fz === undefined ? Z.cz : Z.fz), q(Z.fr === undefined ? Z.r : Z.fr), r2(N.mt || G.matchT)]; }
  function zoneOut(now) {
    const Z = G.zone, s = Z.phase + Z.state + Z.nr + Z.ncx, t = N.clock();
    if (!now && s === zSig && t - zT < 2) return;
    zSig = s; zT = t; N.send({ t: 'z', a: zoneRow() });
  }
  N.handlers.z = (d) => {
    const z = d.a, Z = G.zone, prev = Z.state;
    if (!G.puppet() || !Array.isArray(z) || z.length < 14 || !z.every(Number.isFinite) || !ZS[z[7]]) return;
    const zk = z[6] + ':' + z[7], zn = N.clock();
    if (zk !== zK) { zHold = false; zK = zk; zV = z[8]; zAt = zn; } else if (zn - zAt > 0.8) { zHold = z[8] > 0 && Math.abs(zV - z[8]) < 0.05; zV = z[8]; zAt = zn; }
    Z.cx = z[0]; Z.cz = z[1]; Z.r = z[2]; Z.ncx = z[3]; Z.ncz = z[4]; Z.nr = z[5]; Z.phase = z[6]; Z.state = ZS[z[7]]; Z.t = z[8]; Z.total = z[9]; Z.dps = z[10]; Z.fx = z[11]; Z.fz = z[12]; Z.fr = z[13];
    if (z[14] > 0) { if (Math.abs(z[14] - N.mt) > 1.5) N.mt = z[14]; if (G.state === 'play' && Math.abs(z[14] - G.matchT) > 1.5) G.matchT = z[14]; }
    zoneRun(N.q.ping / 2000);
    if (prev !== Z.state && G.state === 'play') { if (Z.state === 'shrink') { G.feed('재 폭풍이 좁혀 온다', 'zone'); G.audio.horn(); } else if (prev === 'shrink' && Z.state === 'wait') G.feed('다음 안전 구역이 지도에 표시됐다', 'zone'); }
  };
  let zHold = false, zK = '', zV = 0, zAt = 0;                   // 방장의 폭풍 시계가 서 있다(비행선이 떠 있는 동안): 여기서도 세워 둔다
  function zoneRun(dt) {
    const Z = G.zone;
    if (!zHold) Z.t = Math.max(0, Z.t - dt);
    if (Z.state === 'shrink' && Z.total > 0 && Z.fr !== undefined) { const k = G.clamp(1 - Z.t / Z.total, 0, 1); Z.r = G.lerp(Z.fr, Z.nr, k); Z.cx = G.lerp(Z.fx, Z.ncx, k); Z.cz = G.lerp(Z.fz, Z.ncz, k); }
  }

  /* ---- 봇 장비 ---- 바뀐 봇만 0.5초마다 모아서 */
  const gear = [];
  let gT = 0;
  function gearOut() {
    const a = [];
    for (const b of G.bots) {
      if (b.team === -2) continue;
      const k = b.weapon + '|' + (b.vestLv || 0) + '|' + whole(b.armor) + '|' + (b.helmLv || 0) + '|' + whole(b.helm) + '|' + (b.meds || 0) + '|' + (b.bandages || 0) + '|' + (b.nade || 0) + '|' + (b.kills || 0) + '|' + (b.quiet || 1);
      if (gear[b.id] === k) continue;
      const first = gear[b.id] === undefined;
      gear[b.id] = k;
      if (!first) a.push([b.id, b.weapon, b.vestLv || 0, whole(b.armor), b.helmLv || 0, whole(b.helm), b.meds || 0, b.bandages || 0, b.nade || 0, b.kills || 0, r2(b.quiet || 1)]);
    }
    if (a.length) N.send({ t: 'bg', a: a });
  }
  N.handlers.bg = (d) => {
    if (!G.puppet()) return;
    for (const s of d.a) {
      const b = Array.isArray(s) && G.bots[s[0]];
      if (!b || s.length < 11) continue;
      dress(b, s[1], s[2], s[3], s[4], s[5]); b.meds = s[6]; b.bandages = s[7]; b.nade = s[8]; b.kills = s[9]; b.quiet = s[10] || 1;
    }
  };

  /* ---- 방장의 매 순간 ---- */
  let lingerT = 0, roll = 0;
  G.hostTick = function (dt) {
    N.sendBots(false); zoneOut(false);
    if ((gT += dt) > 0.5) { gT = 0; gearOut(); }
    if ((roll += dt) < 0.25) return;
    const step = roll, now = N.clock();
    roll = 0;
    /* 판에 있어야 하는데 30초 동안 아무 소식이 없는 사람은 쓰러진 것으로 친다(그 사람 때문에 판이 끝나지 않는 일이 없게) */
    for (const p of G.others) if (p.alive && !p.away && !p.room && now - Math.max(p.at, p.exp || 0) > 30 && !N.virtual()) N.fall(p, { by: '', byId: 0, w: '' });
    /* 한 분대(개인전이면 한 명)만 남았다: 우승 장면을 9초쯤 보여 주고 판을 닫는다. 살아 있는 사람이 아무도 없으면 바로 닫되,
       분대전에서 사람이 속한 분대의 봇이 아직 싸우고 있으면 결과가 날 때까지(길어야 90초) 더 굴린다 */
    const left = G.sq.on ? G.squadsAlive() : G.aliveCount();
    if (left <= 1 && N.mt > 8) { N.doneT = (N.doneT || 0) + step; if (N.doneT > 9) { close(); return; } } else N.doneT = 0;
    if (G.state === 'play' || now < coming || G.others.some((o) => o.alive)) { lingerT = 0; return; }
    lingerT += step;
    const fight = G.sq.on && left > 1 && lingerT < 90 && ((G.state === 'over' && G.sqAlive(P.team)) || G.others.some((o) => !o.room && G.sqAlive(o.team)));
    if (!fight && lingerT > 0.4 && !(left <= 1)) close();
  };
  function close() {
    if (G.result && G.result.pending) G.finishMatch(false);
    N.send({ t: 'end' }); N.closeMatch(); lingerT = 0; N.changed();
  }

  /* 이긴 쪽이 알린다: 쓰러져서 지켜보던 사람들의 화면에도 우승자가 뜬다 */
  G.on('over', (R) => { if (R && R.win && N.inGame() && !G.solo) N.send({ t: 'won', n: [N.name || '플레이어'].concat(G.sq.on ? G.sqMates().map((m) => m.name) : []), tm: P.team }); });
  N.handlers.won = (d, p) => {
    if (!N.inMatch || N.won || (G.state === 'play' && P.alive)) return;
    N.won = { t: N.clock(), n: d.n.map((s) => String(s).slice(0, 24)) }; if (p && p.name) N.won.n[0] = p.name;      // 이름을 안 지은 사람도 내 화면에 보이던 이름('플레이어 12')으로 부른다
    if (G.sq.on && d.tm === P.team) return;                    // 우리 분대가 이겼다: 결과 화면이 알아서 낸다
    G.decided = { t: 0, names: N.won.n }; G.feed('우승 · ' + N.won.n.join(', '), 'zone');
    const cap = document.querySelector('#spec p span'); if (cap) cap.textContent = (G.sq.on && G.teamWord ? '우승 ' + G.teamWord() : '우승') + ' · 관전 중';
    if (G.refreshUI) G.refreshUI();
  };

  /* ---- 매 프레임 ---- */
  let vpT = 0, upT = 0, loneT = 0, loneN = 0;
  /* 시작하고 5초 안에 마지막 상대가 쓰러지거나 나가면 승리 판정(combat.js)이 그냥 지나가고 다시 묻는 곳이 없다: 나(우리)만 남은 채 2초가 지나면 한 번 더 묻는다 */
  function lone(dt) {
    if ((loneT += dt) < 0.5) return;
    loneT = 0;
    if (!N.live || !N.inMatch || G.state !== 'play' || !P.alive || !(G.matchT > 5) || !(G.matchTotal > 1) || N.clock() < coming || (G.sq.on ? G.squadsAlive() : G.aliveCount()) !== 1) { loneN = 0; return; }
    if (++loneN > 3) { loneN = 0; G.checkWin(); }
  }
  N.update = function (dt) {
    N.lastUp = performance.now() / 1000;
    if (!N.on && !N.re) return;
    /* 판의 시계: G.matchT는 내가 살아 있는 동안만 흐른다. 방장이 먼저 쓰러져도 남은 사람들의 시간이 멈추지 않게 따로 센다 */
    if (G.state === 'play') N.mt = G.matchT; else if (N.live) { N.mt = (N.mt || 0) + dt; if (N.isHost && N.inMatch && G.matchT < 26) G.matchT += dt; }      // 봇이 '시작 직후'에 머물러 있지 않게 앞부분만 이어 준다
    if (N.on) N.sendState(false);
    if (N.live && N.inMatch && !P.alive && G.state === 'over' && !N.deadSent) { N.deadSent = true; N.send({ t: 'dead', by: P.lastBy || '', byId: P.lastById || 0, w: P.lastW || '', z: G.zoneOf(P.hitZ), as: N.helpers ? N.helpers(P) : [] }); }
    G.updateRemotes(dt);
    if (G.puppet()) {
      if (N.on) zoneRun(dt);
      /* 방장에게서 소식이 끊겼다. 새 중계 서버는 스스로 지켜보다 넘겨주므로 그마저 늦을 때만, 예전 서버에서는 곧바로 우리끼리 넘긴다. 내 화면이 멈칫한 동안은 세지 않는다(소식은 와 있는데 아직 못 읽은 것이다) */
      const now = N.clock(), own = now - upT; upT = now;
      if (own > 0.3 && own < 60) N.hbT = Math.min(now, N.hbT + own);
      const quiet = now - N.hbT;
      if (N.on && quiet > (N.rv ? 6 : 1.3) && !N.virtual()) { N.hbT = N.clock() - 0.4; N.succeed(N.host); }
      if (G.spec && (vpT -= dt) <= 0) { vpT = 1; N.send({ t: 'vp', x: r2(P.hx), z: r2(P.hz) }); }      // 지켜보는 자리를 알려 그 둘레를 자주 받는다
    }
    if (N.on && N.isHost && N.live && (N.inMatch || G.simLive())) G.hostTick(dt);
    lone(dt);
    if (N.tick) N.tick(dt);
  };

  /* ---- 개인 대기실 '출격' 탭의 함께 하기 칸 ---- */
  G.initNetUI = function () {
    const st = $('netStatus'), list = $('netPeers'), btn = $('btnRoom'), solo = $('btnPC');
    N.name = G.profile.name;
    function row(text) { const li = document.createElement('li'); li.textContent = text; list.appendChild(li); }
    function render() {
      list.textContent = '';
      if (solo) solo.disabled = N.isHost && N.live;            // 내가 굴리는 판이 진행 중이면 혼자 출격은 잠근다
      if (!N.on) {
        st.textContent = N.re ? G.netStatus() : '멀티플레이 서버에 연결되지 않았어요. 도움말의 순서대로 서버를 열면 여럿이 모일 수 있습니다.';
        btn.disabled = true;
        return;
      }
      const wait = G.others.filter((p) => p.room).length;
      st.textContent = (N.room ? '방 ' + N.room + ' · ' : '서버에 연결됨 · ') + (G.others.length + 1) + '명' + (N.live ? ' · 경기 진행 중' : '') + (wait ? ' · 대기실에 ' + wait + '명' : '') + (N.note ? ' · ' + N.note : '');
      row(N.name ? N.name + ' (나)' : '나');
      for (const p of G.others) row(p.name + (p.away ? ' · 끊김' : p.room ? ' · 대기실' : p.alive ? ' · 경기 중' : ''));
      btn.disabled = false;
    }
    G.onProfile(() => { N.name = G.profile.name; N.hello(); render(); });
    let dirty = 0;
    N.onChange = () => { if (!dirty) dirty = setTimeout(() => { dirty = 0; render(); if (G.refreshUI) G.refreshUI(); }, 0); };      // 한꺼번에 여럿이 들어와도 한 번만 다시 그린다
    render();
    if (N.boot) N.boot();
    N.connect();
  };
})();
