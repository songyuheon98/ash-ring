/* 잿빛 고리 · net4 — 멀티플레이(4/4): 피해와 처치(맞은 쪽이 방탄을 셈하고 결과를 쏜 쪽에 돌려준다), 도움·순위, 장비 맞추기, 끊긴 사람의 몸 지키기와 복귀, 방 코드, 품질 표시.
   쏜 사람은 '무엇으로 어디를 몇 m에서 얼마나'만 말한다. 받은 쪽이 그럴듯한지 따져 보고, 방탄을 한 번만 셈하고, 실제 피해·부서진 방탄구·기절·처치를 hres로 답한다 */
(function () {
  'use strict';
  const G = window.G, N = G.net, P = G.player, H = N.handlers, r2 = N.r2, $ = (id) => document.getElementById(id);
  const r1 = (v) => Math.round(v * 10) / 10, live = () => N.live && N.inMatch && !G.solo;

  /* ---- 그럴듯한가 ---- 사람마다 피해 주머니가 있다: 1초에 900씩 차고 900까지 담긴다. 총마다 한 발의 가장 큰 피해와 사거리를 넘으면 버린다 */
  function fair(p, d, x, z) {
    const now = N.clock(), W = G.WEAPONS[d.w], zone = G.zoneOf(d.z);
    if (!p || p.room || p.old || (!p.alive && !(p.out && now - (p.outAt || 0) < 1.5))) return 'alive';
    if (p.down && now - (p.downAt || now) > 1.2) return 'down';
    if (W && zone !== 'blast' && zone !== 'limb0') {
      const top = W.dmg * Math.max(1, W.pellets || 1) * G.ZONE[zone] * 1.5 * Math.max(1, Math.min(4, d.c || 1)) + 6;
      if (d.dmg > top) return 'dmg';
      if (p.seen && Math.hypot(p.x - x, p.z - z) > (W.range || 900) + 60) return 'range';
    } else if (d.dmg > 320) return 'dmg';
    const b = p.pool || (p.pool = { v: 900, t: now });
    b.v = Math.min(900, b.v + (now - b.t) * 900); b.t = now;
    if (d.dmg > b.v) return 'rate';
    b.v -= d.dmg;
    return '';
  }
  if (G.guessDmg) G.guessDmg = (t, dmg) => dmg;                // 남의 장비와 남은 내구도를 알고 있어 applyHit이 이미 방탄을 셈했다: 화면 숫자에서 한 번 더 깎지 않는다
  /* 전투 묶음(combat.js)의 문지기 G.hitCheck가 있으면 그것도 묻는다: 연사 속도, 탄창, 두꺼운 벽. 거기서는 탄 한 알이 알림 하나이므로, 한 알 몫으로 나누어 묻고 묶인 나머지 알은 두 물통에서 덜어 낸다 */
  const one = { dmg: 0, z: '', w: '' };
  function guard(p, d, t) {
    if (!G.hitCheck || !p) return '';
    const c = Math.max(1, Math.min(40, d.c | 0 || 1)); one.dmg = d.dmg / c; one.z = d.z || 'body'; one.w = d.w || '';
    if (G.WEAPONS[d.w]) p.weapon = d.w;
    if (!G.hitCheck(p, one, t)) return 'check';
    if (c > 1 && p.hc) { p.hc.tok = Math.max(0, p.hc.tok - c + 1); p.hc.mag = Math.max(0, p.hc.mag - c + 1); }
    return '';
  }
  N.fair = fair;
  const reject = (why, p) => { const k = 'hit/' + why; N.bad[k] = (N.bad[k] || 0) + 1; if (N.bad[k] < 4 && window.console) console.warn('net: 믿기 어려운 명중 ' + why, p && p.name); };

  /* ---- 쏜 쪽 ---- 한 프레임에 같은 사람을 맞힌 산탄은 하나로 모아 보낸다. 방탄은 알고 있는 장비로 미리 셈해 바로 보여 주고, 답(hres)이 오면 어긋난 만큼 바로잡는다 */
  const queue = [], wait = new Map(), evRes = { t: null, dmg: 0, pred: 0, zone: 'body', broke: '', down: false, kill: false, w: null };
  let hitNo = 0;
  G.applyHit = function (t, dmg, zone) {
    const z = G.zoneOf(zone), d = dmg * G.ZONE[z], I = G.hitInfo;
    if (!t.isTarget && !t.isRemote && G.state !== 'room' && !G.puppet()) G.hurtBot(t, dmg, P, z);      // 봇을 내가 굴린다: 배율은 hurtBot이 곱한다
    else {
      I.dmg = 0; I.zone = z; I.kill = false; I.broke = '';
      if (t.isTarget) { const was = t.alive; G.hitTarget(t, d, false, z); I.dmg = d; I.kill = was && !t.alive; }       // 배율을 곱해 넘기니 머리 표시는 끈다
      else if (G.state !== 'room' && t.alive) {
        const w = z === 'blast' ? 'nade' : G.hitW || '', l = queue.length ? queue[queue.length - 1] : null, cut = G.armorCut(t, d, z), broke = G.armorBroke;
        I.dmg = cut; I.broke = broke; G.markHit(t, P, z); G.noteDmg(z, cut); t.hitBy = P;
        if (t.away && N.isHost) hurtProxy(t, cut, P, w, z);      // 끊긴 사람의 몸은 방장인 내가 맡고 있다
        else if (l && l.t === t && l.z === z && l.w === w) { l.dmg += d; l.pred += cut; l.c++; if (broke) l.broke = broke; }
        else queue.push({ t: t, z: z, w: w, dmg: d, pred: cut, broke: broke, c: 1, d: Math.round(G.hitW ? G.hitDist : Math.hypot(t.x - P.hx, t.z - P.hz)), at: N.clock() });
      }
    }
    G.hitDone(t);
  };
  function flush() {
    for (const q of queue) {
      if (q.dmg < 0.05) continue;
      const n = ++hitNo, m = q.t.isRemote ? { t: 'hit', to: q.t.id } : { t: 'bhit', to: N.host, b: q.t.id };
      m.dmg = Math.max(0.1, r1(q.dmg)); m.z = q.z; m.w = q.w; m.d = Math.min(3000, q.d || 0); m.n = n; if (q.c > 1) m.c = q.c;
      if (N.send(m)) { wait.set(n, q); if (wait.size > 80) wait.delete(wait.keys().next().value); }
    }
    queue.length = 0;
  }
  H.hres = (d, p) => {
    const q = wait.get(d.n);
    if (!q || !(p && (p === q.t || d.id === N.host))) return;
    wait.delete(d.n);
    const diff = d.dmg - q.pred;
    if (Math.abs(diff) > 0.05 && N.inMatch) { P.dealt = Math.max(0, P.dealt + diff); const w = q.w || null; if (w && P.byW) P.byW[w] = Math.max(0, (P.byW[w] || 0) + diff); }
    if (d.br && !q.broke) {                                    // 방탄구가 부서졌는데 미리 셈한 것으로는 몰랐다: 지금이라도 알려 준다
      const t = q.t, b = Math.hypot(t.x - P.hx, t.z - P.hz);
      if (b < 160) G.puff(t.x, t.y + (d.br === 'helm' ? 1.66 : 1.2), t.z, 1, 0.9, 0.55, 12, 5.5);
      if (G.audio.armorBreak) G.audio.armorBreak(Math.min(b, 8), G.panTo(t.x, t.z)); else G.audio.clink(Math.min(b, 8), G.panTo(t.x, t.z));
    }
    evRes.t = q.t; evRes.dmg = d.dmg; evRes.pred = q.pred; evRes.zone = q.z; evRes.broke = d.br || ''; evRes.down = d.k === 1; evRes.kill = d.k === 2; evRes.w = q.w || null;
    G.emit('hitres', evRes);                                   // { t, dmg 실제 피해, pred 미리 보여 준 피해, zone, broke, down, kill, w }
  };

  /* ---- 맞은 쪽 ---- */
  const answer = (p, d, dmg, z, br, k) => { if (p && d.n !== undefined) N.send({ t: 'hres', to: p.id, n: d.n, dmg: r1(dmg), z: z, br: br || '', k: k }); };
  const botNamed = (d) => { const b = G.bots[d.bi]; return b && b.name === d.bn ? b : G.bots.find((q) => q.name === d.bn) || null; };
  H.hit = (d, p) => {
    if (d.for !== undefined) { if (N.isHost && N.live && N.peers[d.for]) proxyHit(N.peers[d.for], d, p); return; }
    if (!N.inMatch || G.solo) return;
    const z = d.z || (d.bn ? 'roll' : 'body');
    let by;
    if (d.bn) {                                                // 방장의 봇(또는 봇이 던진 것)
      if (d.id !== N.host && !(d.z === 'limb' && d.dmg <= 150 && P.vehicle && P.vehicle.driver === p)) { reject('host', p); return; }      // 내가 옆자리에 탄 차를 모는 사람은 부딪힌 피해를 알려 올 수 있다
      const b = d.z ? null : botNamed(d);
      by = b || { name: d.bn, x: d.bx, z: d.bz }; P.lastBot = b ? b.id : -1;
    } else {
      const why = G.state !== 'play' || !P.alive ? 'late' : p && G.mate(p, P) ? 'mate' : fair(p, d, P.hx, P.hz) || guard(p, d, P);
      if (why) { if (why !== 'late') reject(why, p); answer(p, d, 0, z, '', 0); return; }
      by = p; P.lastBot = -1; if (G.WEAPONS[d.w]) p.weapon = d.w;
    }
    const t0 = P.taken, wasDown = P.down;
    P.hitZ = z === 'roll' ? 'body' : z; P.hitW = d.w || (by.weapon || null); P.hitD = d.d || 0; P.hitBy = by;
    G.hurtPlayer(d.dmg, by, d.z === 'blast' && d.bn ? '수류탄' : '', z, true);      // 보낸 쪽이 부위 배율을 이미 곱했다(z가 없는 봇의 총알만 여기서 부위를 뽑는다)
    if (!d.bn) answer(p, d, P.taken - t0, z, G.armorBroke, !P.alive ? 2 : P.down && !wasDown ? 1 : 0);
  };
  H.bhit = (d, p) => {                                         // 방장: 남이 봇을 맞혔다
    const b = G.bots[d.b], I = G.hitInfo;
    if (!N.isHost || !N.live || !p || !b) return;
    const why = !b.alive ? 'late' : G.mate(b, p) ? 'mate' : fair(p, d, b.x, b.z) || guard(p, d, b);
    if (why) { if (why !== 'late') reject(why, p); answer(p, d, 0, d.z, '', 0); return; }
    const was = b.down, w0 = p.weapon;
    if (G.WEAPONS[d.w]) p.weapon = d.w;
    note(b, p, d.dmg);
    G.hurtBot(b, d.dmg, p, d.z, true);
    if (d.z === 'blast') p.weapon = w0;
    answer(p, d, I.dmg, G.zoneOf(d.z), I.broke, I.kill || !b.alive ? 2 : b.down && !was ? 1 : 0);
  };
  /* 다른 파일이 보내는 '봇이 사람을 맞혔다'에 봇 번호를 채운다. 0이 된 피해는 보내지 않는다 */
  N.fix.hit = (m) => { if (!(m.dmg > 0)) return null; if (m.bn && m.bi === undefined) { const b = G.bots.find((q) => q.name === m.bn); if (b) m.bi = b.id; } return m; };
  /* 봇의 총알이 날아가는 소리와 불빛은 받는 쪽이 소음기를 안다(장비 줄의 quiet) */

  /* ---- 도움 ---- 맞은 쪽이 40초 안에 25 넘게 준 사람을 기억했다가 쓰러질 때 같이 알린다. 경기 방식 묶음(rally.js의 순위표)이 있으면 봇에 대한 도움은 그쪽이 센다 */
  function note(t, by, dmg) {
    const L = t.nlog || (t.nlog = []), id = by === P ? N.id : by.id, now = N.clock();
    let e = null;
    for (const q of L) if (q.id === id) e = q;
    if (!e) L.push((e = { id: id, d: 0, t: now }));
    if (now - e.t > 40) e.d = 0;
    e.d += dmg; e.t = now;
  }
  N.helpers = function (t, killer) {
    const L = t.nlog || [], now = N.clock(), out = L.filter((q) => q.id !== killer && q.d >= 25 && now - q.t < 40 && !(N.peers[q.id] && G.mate(N.peers[q.id], t))).map((q) => q.id);
    L.length = 0;
    return out.slice(0, 8);
  };
  G.on('hurt', (e) => { if (N.live && e.by && e.by.isRemote && e.dmg > 0) note(P, e.by, e.dmg); });
  G.on('hit', (e) => { if (N.live && N.isHost && e.t && e.t.isBot && e.dmg > 0) note(e.t, P, e.dmg); });
  function helped(list, name) {
    if (!Array.isArray(list) || list.indexOf(N.id) < 0 || !N.inMatch) return;
    P.assists = (P.assists || 0) + 1; G.feed('도움 · ' + name + ' 쓰러짐', 'pick'); G.emit('assist', { t: null, name: name });
  }
  N.fix.bdead = (m) => { if (!G.scoreTable) { const b = G.bots[m.b], a = b ? N.helpers(b, m.byId) : []; m.as = a.filter((i) => i !== N.id); if (a.indexOf(N.id) >= 0 && m.byId !== N.id) helped([N.id], m.n); } return m; };
  N.fix.dead = (m) => { if (m.byId) m.as = (m.as || []).filter((i) => i !== m.byId); if (P.lastBot >= 0 && !m.byId && m.by && m.for === undefined) m.bi = P.lastBot; return m; };

  /* ---- 쓰러짐과 처치 ---- 처치·기절·도움·순위는 이 두 알림에서만 센다 */
  G.on('kill', (e) => { if (N.live && e.by && e.by.isRemote) e.by.kills = (e.by.kills || 0) + 1; });
  H.dead = (d, p) => {
    if (d.for === N.id && d.id === N.host) { sentenced(d); return; }      // 끊긴 사이에 쓰러진 것으로 정해졌다
    if (!p) return;
    const mine = d.byId === N.id, was = p.alive;
    p.alive = false; p.out = true; p.left = !!d.left; p.outAt = N.clock(); p.deadT = d.left ? 99 : 0; p.down = false; p.watch = !d.left && (d.by !== '' || !!d.byId); p.away = 0; p.hp = 0;      // left: 쓰러진 것이 아니라 판을 떠났다(몸이 눕지 않고 사라진다)
    G.releaseVeh(p);                                         // 몰던 차는 다시 빈 차가 된다
    if (N.live && was) G.sqWipe(p.team);                      // 분대전: 서 있는 사람이 없어진 분대는 함께 끝난다
    if (d.left && was) leaveBag(p);
    if (!N.inMatch || !was) return;
    if (d.left) { G.feed(p.name + ' 나감', 'info'); G.checkWin(); return; }
    const bot = d.bi >= 0 && G.bots[d.bi] && G.bots[d.bi].name === d.by ? G.bots[d.bi] : null, by = mine ? P : N.peers[d.byId] || bot || { name: d.by || '?' };
    if (d.w || d.z) { p.hitBy = by; p.hitW = d.w || (d.z === 'blast' ? 'nade' : null); p.hitZ = d.z || 'body'; if (!mine) p.hitD = by.x !== undefined ? Math.hypot(by.x - p.x, by.z - p.z) : 0; }
    const gunId = G.findKill(p, by, d.w);
    if (bot && N.isHost) bot.kills = (bot.kills || 0) + 1;
    if (G.mate(p, P)) G.feed('동료 ' + p.name + ' 쓰러짐', 'dead');
    else G.feed((mine ? '나' : d.by || '?') + ' ▸ ' + p.name, mine ? 'kill' : 'info', gunId);
    if (mine) { P.kills++; G.audio.kill(); if (G.haptic) G.haptic('right', 1, 120); G.killMarkT = 0.5; G.missionAdd('kills', 1); }
    if (!mine) helped(d.as, p.name);
    G.noteKill(p, by, mine);
    if (N.isHost && p.id && d.id !== N.id) N.send({ t: 'rk', to: p.id, r: Math.max(1, G.sq.on ? G.squadsAlive() + (G.sqAlive(p.team) ? 0 : 1) : G.aliveCount() + 1), n: Math.max(1, (G.sq.on ? G.sq.total : G.matchTotal) || 1) });
    G.checkWin();
  };
  H.bdead = (d) => {
    const b = G.bots[d.b], mine = d.byId === N.id, by = mine ? P : N.peers[d.byId] || G.bots.find((q) => q.name === d.by) || { name: d.by || '?' };
    if (!N.inMatch) return;
    if (b) b.nk = N.clock();
    if (b && b.alive) { b.alive = false; b.deadT = 0; b.offT = 0; b.down = false; }
    if (b && G.mate(b, P)) G.feed('동료 ' + d.n + ' 쓰러짐', 'dead');
    else G.feed((mine ? '나' : d.by || '?') + ' ▸ ' + d.n, mine ? 'kill' : 'info', G.findKill(b || {}, by, d.w));
    if (mine) { P.kills++; G.audio.kill(); if (G.haptic) G.haptic('right', 1, 120); G.killMarkT = 0.5; G.missionAdd('kills', 1); }
    if (!mine) helped(d.as, d.n);
    if (b) { G.findKill(b, by, d.w); G.noteKill(b, by, mine); if (G.sq.on) G.sqWipe(b.team); }
    G.checkWin();
  };
  /* 순위는 방장이 센 것을 따른다(쓰러진 순간 남은 수를 저마다 다르게 알 수 있다) */
  H.rk = (d) => { const R = G.result; if (!R || R.win || R.pending || G.state !== 'over' || (R.rank === d.r && R.total === d.n)) return; R.rank = d.r; R.total = Math.max(d.n, d.r); if (G.refreshUI) G.refreshUI(); if (G.inVR && G.showPanel) G.showPanel('over'); };
  /* 기절한 때를 적어 둔다(기절한 채 쏘는 것을 가린다) */
  G.netOn('down', (d, p) => { if (p) { p.down = true; p.downAt = N.clock(); p.hp = 100; } });

  /* ---- 끊긴 사람 ---- HOLD초(서버 relay.py의 KEEP과 같다) 동안 몸이 그 자리에 서 있다. 그동안 맞는 것은 방장이 대신 셈하고, 돌아오면 남은 체력을 알려 준다 */
  const HOLD = (N.HOLD = 60);
  H.away = (d) => { const p = N.peers[d.id]; if (!p) return; p.away = N.clock(); p.wasHp = p.hp; if (N.inMatch && p.alive) G.feed(p.name + ' · 연결이 끊겼다(' + HOLD + '초 안에 돌아올 수 있다)', 'info'); G.retag(p); N.changed(); };
  H.rejoin = (d) => {
    const p = N.peers[d.id];
    if (!p) return;
    const t = p.away; p.away = 0; N.wipe(p); p.exp = N.clock(); G.retag(p); N.changed();
    if (t && N.inMatch && p.alive) G.feed(p.name + ' · 돌아왔다', 'info');
    if (N.isHost && N.live && p.px) { N.send({ t: 'px', to: p.id, hp: r1(p.hp), ar: r1(p.armor || 0), hm: r1(p.helm || 0), vl: p.vestLv || 0, hl: p.helmLv || 0, dn: p.down ? 1 : 0 }); }
    p.px = null;
    eqTo = p.id;
  };
  function hurtProxy(p, dmg, by, w, z) {
    p.px = p.px || true;
    p.hp = (p.hp > 0 ? p.hp : 1) - dmg;
    if (p.hp > 0) return 0;
    const src = { by: by ? by.name : '', byId: by === P ? N.id : by && by.isRemote ? by.id : 0, w: w || '', z: z || 'body' };
    if (by && by.isBot) src.bi = by.id;
    if (G.sq.on && !p.down && G.sqStanding(p.team, p)) { p.down = true; p.hp = 100; p.downBy = by; const m = { t: 'down', for: p.id, by: src.by, byId: src.byId }; N.send(m); H.down(Object.assign({ id: N.id }, m), p); return 1; }
    N.fall(p, src);
    return 2;
  }
  function proxyHit(p, d, from) {
    const z = G.zoneOf(d.z), bot = d.bn ? botNamed(d) : null, by = d.bn ? bot || { name: d.bn } : from || (d.id === N.id ? P : null), a = d.bn && d.z === undefined ? 'body' : z;
    if (!p.alive || !by) { answer(from, d, 0, z, '', 0); return; }
    if (!d.bn && from) { const why = G.mate(from, p) ? 'mate' : fair(from, d, p.x, p.z); if (why) { answer(from, d, 0, z, '', 0); return; } }
    if (!d.bn) note(p, by, d.dmg);
    const cut = G.armorCut(p, d.dmg, a), br = G.armorBroke, k = hurtProxy(p, cut, by, d.w, a);
    if (!d.bn && from) answer(from, d, cut, a, br, k);
  }
  /* 방장이 어떤 사람을 쓰러진 것으로 정한다 */
  N.fall = function (p, src) {
    const m = Object.assign({ t: 'dead', for: p.id, as: N.helpers(p, src.byId) }, src);
    N.send(m); leaveBag(p); H.dead(Object.assign({ id: N.id }, m), p);
  };
  H.px = (d) => {                                              // 돌아왔다: 끊긴 사이에 맞은 만큼을 받아 적는다
    if (d.id !== N.host || !N.inMatch || !P.alive || G.state !== 'play') return;
    P.armor = Math.min(P.armor, d.ar); if (!P.armor) P.vestLv = 0; P.helm = Math.min(P.helm, d.hm); if (!P.helm) P.helmLv = 0;
    if (d.dn && !P.down) { P.hp = 0.5; G.hurtPlayer(1, { name: '끊긴 사이의 공격' }, '', 'body', true); } else if (d.hp < P.hp) { P.taken += P.hp - d.hp; P.hp = Math.max(1, d.hp); }
  };
  function sentenced(d) {
    clearRec();
    if (!N.inMatch || G.state !== 'play' || !P.alive) return;
    N.deadSent = true; P.lastBy = d.by || ''; P.lastById = d.byId || 0; P.lastW = d.w || ''; P.lastHow = ''; P.hp = 0; P.down = false; P.alive = false;
    G.feed((d.by || '연결 끊김') + ' ▸ 나', 'dead'); G.endMatch(false);
  }
  /* 살아 있던 사람이 아주 떠났다: 방장이 그 사람의 짐을 그 자리에 가방으로 남긴다 */
  function leaveBag(p) {
    if (!N.isHost || !N.live || !(p.inv && p.inv.length)) return;
    G.dropItem('bag', p.x, p.z, { y: G.standAt ? G.standAt(p.x, p.z, p.y) : p.y, loot: p.inv }); p.inv = null;
  }
  N.onGone = (p) => { if (p.at) leaveBag(p); if (N.isHost && N.live && p.kills) N.gone = p.kills; };

  /* 가방 속: 모르는 물건·이상한 수는 걸러 낸다(다른 화면이 그리다가 멈추지 않게) */
  function cleanLoot(l) {
    if (!Array.isArray(l)) return [];
    return l.slice(0, 40).filter((e) => Array.isArray(e) && e.length < 8 && typeof e[0] === 'string' && G.lootName(e[0]) !== '물자' && e[1] > 0 && e[1] < 2000);
  }
  G.netOn('drop', () => {});
  const drop0 = H.drop;
  H.drop = (d, p) => { if (d.e && d.e.loot) d.e.loot = cleanLoot(d.e.loot); drop0(d, p); };
  H.inv = (d, p) => { if (p && N.live) p.inv = cleanLoot(d.l); };

  /* ---- 장비 ---- 남이 보는 것(든 총, 조끼·방탄모와 남은 내구도, 총에 단 것, 발사 방식, 치료 물건, 처치)을 바뀔 때만 알린다 */
  let eqSig = '', eqT = 0, eqTo = 0, invSig = '', invT = 0, eqHost = 0;
  function eqNow() {
    const w = P.weapons[P.cur] || 'pistol', a = (P.att && P.att[w]) || null, m = { t: 'eq', w: w, vl: P.vestLv || 0, va: Math.ceil(P.armor || 0), hl: P.helmLv || 0, ha: Math.ceil(P.helm || 0), k: P.kills || 0 };
    if (a) { const o = {}; let n = 0; for (const s in a) if (typeof a[s] === 'string') { o[s] = a[s]; n++; } if (n) m.at = o; }
    const q = G.wstat ? (G.wstat(w) || {}).quiet : 0, md = (P.fmode && P.fmode[w]) || (P.mode && P.mode[w]);
    if (q > 0 && q < 1) m.q = r2(q);
    for (let i = 0; i < P.weapons.length; i++) { const g = P.weapons[i]; if (i !== P.cur && G.WEAPONS[g] && G.WEAPONS[g].slot !== 'melee') { m.w2 = g; break; } }      // 등에 멘 총
    if (typeof md === 'string' || typeof md === 'number') m.md = md;
    if (P.healT > 0 && P.healKind) m.hk = P.healKind;
    return m;
  }
  function eqOut(dt) {
    if ((eqT -= dt) > 0 && !eqTo) return;
    eqT = 0.2;
    const m = eqNow(), s = JSON.stringify(m);
    if (s !== eqSig) { eqSig = s; N.send(m); eqTo = 0; } else if (eqTo) { m.to = eqTo; eqTo = 0; N.send(m); }
    if ((invT -= 0.2) <= 0 || eqHost !== N.host) {              // 짐 목록은 방장만 안다: 내가 떠나면 그 자리에 가방으로 남긴다
      invT = 4;
      const l = myLoot(), k = JSON.stringify(l);
      if ((k !== invSig || eqHost !== N.host) && !N.isHost) { N.send({ t: 'inv', to: N.host, l: l }); invSig = k; }
      eqHost = N.host;
    }
  }
  function myLoot() {
    if (!P.alive || G.state !== 'play') return [];
    if (G.dropMine) { let l = []; const d0 = G.dropItem; G.dropItem = (k, x, z, e) => { l = (e && e.loot) || []; return null; }; try { G.dropMine(); } finally { G.dropItem = d0; } return l; }
    const l = [], V = [null, 'vest1', 'armor', 'vest3'], M = [null, 'helm1', 'helm2', 'helm3'];
    for (const w of P.weapons) if (w !== 'pistol') l.push([w, 1]);
    if (P.ammo > 0) l.push(['ammo', P.ammo]);
    if (V[P.vestLv] && P.armor > 1) l.push([V[P.vestLv], 1, Math.ceil(P.armor)]);
    if (M[P.helmLv] && P.helm > 1) l.push([M[P.helmLv], 1, Math.ceil(P.helm)]);
    for (const q of [['med', 'meds'], ['bandage', 'bandages'], ['drink', 'drinks'], ['nade', 'nades'], ['smoke', 'smokes'], ['flash', 'flashes']]) if (P[q[1]] > 0) l.push([q[0], P[q[1]]]);
    return l;
  }
  H.eq = (d, p) => {
    if (!p) return;
    if (G.WEAPONS[d.w]) p.weapon = d.w;
    p.weapon2 = G.WEAPONS[d.w2] ? d.w2 : null;
    if (d.vl !== undefined) { p.vestLv = d.vl; p.armor = d.va || 0; } if (d.hl !== undefined) { p.helmLv = d.hl; p.helm = d.ha || 0; }
    p.att = d.at && typeof d.at === 'object' ? { [p.weapon]: d.at } : null; p.quiet = d.q > 0 && d.q < 1 ? d.q : 1; p.fmode = d.md; if (typeof d.hk === 'string') p.healKind = d.hk.slice(0, 12);
    if (d.k >= 0 && d.k < 500 && !(p.kills > d.k)) p.kills = d.k | 0;
    G.emit('netgear', p);                                      // 다른 사람의 장비가 바뀌었다(캐릭터 묶음이 조끼·방탄모·총 부품을 바꿔 단다)
  };
  G.netOn('in', () => { eqSig = ''; });                         // 판에 새로 뛰어든 사람은 남의 장비를 모른다: 내 것을 한 번 더 알린다
  /* 비행 시계: 판을 짓는 동안 화면마다 다르게 멈칫해서 처음에는 1~2초씩 어긋난다(20 m 남짓이라 옆에 탄 동료가 뱃고물에 서 보인다). 크게 어긋났으면 조금씩 말고 한 번에 맞춘다 */
  G.on('ready', () => {
    const f0 = H.flight;
    if (f0) H.flight = (d, p) => { const F = G.flight; if (F && N.live && N.inMatch && !G.solo && !N.isHost && F.vis && d.s === F.seed && Math.abs(d.e - F.t) > (F.t < 8 ? 0.06 : 0.3)) F.t = d.e; f0(d, p); };
    /* 방장은 판을 다 지은 뒤에 시계를 두 번 더 알린다(그다음은 flight.js가 4초마다) */
    let ft = 0, fn = 9;
    G.on('match', () => { ft = 0; fn = N.isHost && N.live && !G.solo ? 0 : 9; });
    G.on('tick', (dt) => {
      const F = G.flight;
      if (fn > 1 || !F || (ft += dt) < (fn ? 2 : 0.6)) return;
      fn++; if (F.on && N.isHost && N.live && !G.solo) N.send({ t: 'flight', s: F.seed, e: r2(F.t), p: [F.ax, F.az, F.bx, F.bz, F.total, F.open].map(r2) });
    });
  });
  N.fix.hold = () => null;                                      // 든 총은 eq가 함께 알린다

  /* ---- 몸짓 ---- G.netEmote('cheer'): 2.5초 동안 남들 화면의 내가 환호한다 */
  G.netEmote = function (k) { P.emo = k; P.emoT = G.now + 2.5; if (N.sharing()) N.send({ t: 'emo', k: String(k).slice(0, 16) }); };
  H.emo = (d, p) => { if (p) { p.emo = d.k; p.emoT = G.now + 2.5; G.emit('emote', p, d.k); } };
  G.on('over', (R) => { if (R && R.win && N.inGame()) G.netEmote('cheer'); });

  /* ---- 끊겼을 때 ---- 판 도중이면 HOLD초 동안 다시 붙어 본다. 내 몸과 장비는 이 화면이 그대로 갖고 있다 */
  const STORE = 'ash-net' + ((/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[#&]k=(\w{1,8})/.exec(location.hash)) || ['', ''])[1];      // 한 탭에 시험 화면을 여럿 띄울 때는 따로 적는다
  let syncT = 0, rec = null, recT = 0;
  N.dropped = function () {
    if (!live() || (G.state !== 'play' && !(G.state === 'over' && N.inMatch))) return false;
    N.re = { t: N.clock(), id: N.id, host: N.isHost, told: false }; N.box.length = 0;
    G.feed('연결이 끊겼다 · 다시 붙는 중', 'zone');
    return true;
  };
  /* 더 기다리지 않고 혼자 이어 간다(봇은 내가 굴린다). 쓰러져 있었으면 그대로 결과 화면 */
  function alone(why) {
    const pup = G.puppet();
    N.re = null; syncT = 0; clearRec();
    if (G.state === 'play') {
      N.live = false; N.inMatch = false; G.solo = true;
      for (const p of G.others) { p.alive = p.down = false; p.g.visible = false; }
      if (pup) G.adoptBots();
      G.feed(why + ' · 혼자 이어 간다', 'zone'); G.checkWin();
    } else { N.closeMatch(); if (G.result && G.result.pending) G.finishMatch(false); }
    if (!N.on) for (const id of Object.keys(N.peers)) N.dropPeer(+id);
    N.changed();
  }
  N.askWorld = function () { if (N.on && N.live && N.inMatch && !N.isHost) { syncT = N.clock(); N.send({ t: 'want', to: N.host, keep: 1 }); } };
  /* 인사를 받은 뒤: 끊겼던 판으로 돌아간다 */
  N.back = function (d, wasHost, oldId) {
    const R = N.re;
    eqSig = ''; invSig = ''; eqTo = 0; N.fullState();
    if (!R) {
      if (d.re && d.live && rec && !N.inMatch) { N.live = true; offer(); }       // 새로고침하고 돌아왔다: 자리가 남아 있다
      else { rec = null; offer(); }
      return;
    }
    if (d.live === false) { alone('다른 사람이 모두 떠났다'); return; }
    N.re = null; N.live = true;
    if (N.rv && !d.re) { alone('자리가 비워졌다'); return; }
    N.isHost = N.host === N.id; N.changed();
    const box = N.box.splice(0); for (const m of box) { if (m.to !== undefined) m.to = N.host; N.send(m); }
    if (!d.re && oldId !== N.id) { const tm = N.tm || {}; if (tm[oldId] !== undefined) { tm[N.id] = tm[oldId]; } N.send({ t: 'seat', o: oldId, k: P.kills, tm: P.team }); }
    N.sendState(true);
    if (N.isHost) { N.fullBots(); G.feed('다시 연결됐다', 'zone'); return; }
    if (R.host) G.yieldBots(); else N.askWorld();
    G.feed('다시 연결됐다', 'zone');
  };
  /* 예전 중계 서버는 돌아온 사람에게 새 번호를 준다: 분대와 처치를 새 번호로 옮긴다 */
  H.seat = (d, p) => { if (!p || !N.live) return; if (N.tm && N.tm[d.o] !== undefined) N.tm[p.id] = N.tm[d.o]; if (G.sq.on && d.tm >= 0 && d.tm < 400) p.team = d.tm; p.kills = Math.max(0, Math.min(300, d.k | 0)); p.exp = N.clock(); };
  /* 방장이 보낸 지금의 판. 내 몸은 그대로 두고 둘레만 맞춘다. 새로고침한 사람은 판에 다시 들어가 적어 둔 몸과 장비를 되찾는다 */
  N.resync = function (d) {
    if (!syncT) return false;
    const again = !N.inMatch && rec && rec.want;
    syncT = 0;
    if (d.mid && (again ? rec.mid : N.mid) && d.mid !== (again ? rec.mid : N.mid)) { if (N.inMatch) { G.feed('그 판은 끝났다', 'zone'); alone('그 판은 끝났다'); } clearRec(); offer(); return true; }
    const me = (d.pl || []).find((e) => e[0] === N.id);
    N.tm = d.tm || {}; N.botInfo = d.bots; N.items = d.items; N.party = d.n || 0; N.live = true;
    if (again) {
      N.air = d.air || []; N.sky = d.sky || 0; N.sq = !!d.sq; N.mid = d.mid || 0; N.inMatch = true; N.deadSent = false; G.solo = false;
      const r = rec, keep = r.p;
      G.netBots(); G.newMatch(); N.applyPeople(d); if (d.tot) G.matchTotal = d.tot;
      G.resetPlayer([r.at[0], r.at[1], r.at[2], r.at[3]]);
      if (P.ride && G.jumpShip) G.jumpShip(true);
      Object.assign(P, keep); P.air = r.at[1] > G.floorAt(r.at[0], r.at[2]) + 2; P.glide = P.air; P.deploy = P.air; P.vx = P.vy = P.vz = 0;
      if (r.tm >= 0) P.team = r.tm;
      G.placePlayer(r.at[0], r.at[2], r.at[3], r.at[1]); P.cur = Math.min(P.cur | 0, P.weapons.length - 1); if (G.showGun) G.showGun(P.weapons[P.cur]);
      N.applyRest(d); rec = null; offer(); N.fullState(); eqSig = '';
      G.feed('하던 판으로 돌아왔다', 'zone');
      return true;
    }
    G.resetItems(d.items); G.puppetReset(); N.applyPeople(d); N.applyRest(d); G.netBots();
    if (me && !me[1] && G.state === 'play' && P.alive) sentenced({ by: '' });
    return true;
  };

  /* 새로고침해도 돌아올 수 있게 내 몸과 장비를 1.5초마다 이 탭에 적어 둔다. 탭을 닫으면 사라진다 */
  const SKIP = { x: 1, y: 1, z: 1, hx: 1, hy: 1, hz: 1, bx: 1, bz: 1, fx: 1, fz: 1, vx: 1, vy: 1, vz: 1, trig: 1, trigPrev: 1, air: 1, glide: 1, deploy: 1, down: 1, alive: 1, isPlayer: 1, hurtT: 1, reloadT: 1, healT: 1, fireCd: 1, speed: 1, ride: 1, vehicle: 1, mantle: 1, nlog: 1, emoT: 1, shotT: 1, team: 1 };
  function plain(v, n) { if (v === null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return true; if (n > 3 || typeof v !== 'object' || (v.constructor !== Object && !Array.isArray(v))) return false; for (const k in v) if (!plain(v[k], n + 1)) return false; return true; }
  function record() {
    if (!live() || !N.on || !N.rv || G.state !== 'play' || !P.alive || P.down) return;
    const p = {};
    for (const k in P) if (!SKIP[k] && plain(P[k], 0)) p[k] = P[k];
    try { sessionStorage.setItem(STORE, JSON.stringify({ v: N.VER, key: N.key, room: N.room, mid: N.mid, t: Date.now(), tm: P.team, at: [r2(P.hx), r2(P.y), r2(P.hz), r2(Math.atan2(P.fx, P.fz))], p: p })); } catch (e) { /* 저장 공간이 없으면 넘긴다 */ }
  }
  function clearRec() { rec = null; try { sessionStorage.setItem(STORE, JSON.stringify({ v: N.VER, key: N.key, room: N.room })); } catch (e) { /* 넘긴다 */ } }
  const newKey = () => { const a = new Uint8Array(15); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((v, i) => { a[i] = Math.random() * 256; }); return Array.from(a, (v) => (v & 63).toString(36).padStart(2, '0')).join('').slice(0, 24); };
  const CODE = /^[A-Z0-9]{4,8}$/;
  N.boot = function () {
    let s = null;
    try { s = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (e) { s = null; }
    N.key = s && typeof s.key === 'string' && s.key.length >= 12 ? s.key : newKey();
    const m = /[#&]r=([A-Za-z0-9]{4,8})\b/.exec(location.hash);
    N.room = m ? m[1].toUpperCase() : s && CODE.test(s.room || '') ? s.room : '';
    rec = s && s.v === N.VER && s.p && s.at && Array.isArray(s.at) && s.at.every(Number.isFinite) && Date.now() - s.t < 63000 ? s : null;      // 서버가 자리를 비워 두는 60초(HOLD)에 맞춘다: 헤드셋은 새로 여는 데만 30초 가까이 걸린다
    if (!rec) clearRec();
    ui();
  };
  window.addEventListener('pagehide', record);
  G.canRejoin = () => !!(rec && N.on && N.rv >= 3 && N.live && !N.inMatch);
  G.netRejoin = function () {                                   // 새로고침 전에 하던 판으로 돌아간다. 돌아갈 판이 없으면 false
    if (!rec || !N.on || !N.live || N.inMatch) return false;
    if (G.audio.init) G.audio.init();
    rec.want = true; syncT = N.clock(); N.send({ t: 'want', to: N.host, keep: 1 });
    return true;
  };
  G.on('match', () => { if (!N.inMatch) clearRec(); eqSig = ''; invSig = ''; P.nlog = null; P.lastBot = -1; P.hitZ = null; P.assists = 0; for (const b of G.bots) b.nlog = null; queue.length = 0; wait.clear(); });
  G.on('over', () => { if (!P.alive) clearRec(); });
  G.on('title', () => { if (N.inMatch || !rec) clearRec(); });

  /* ---- 방 ---- 네 글자 코드로 우리끼리만 모인다. 코드가 없으면 누구나 오는 열린 방이다. 새 중계 서버에서만 된다 */
  const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';                 // 헷갈리는 글자(I O 0 1)는 뺐다
  G.netRoom = {
    get code() { return N.room; }, can: () => N.on && N.rv >= 3 && !N.inMatch && (G.state === 'title' || G.state === 'over'),
    make: () => { let c = ''; for (let i = 0; i < 4; i++) c += AB[(Math.random() * AB.length) | 0]; return G.netRoom.join(c) ? c : ''; },
    join: (c) => {
      c = String(c || '').trim().toUpperCase();
      if (!G.netRoom.can() || (c && !CODE.test(c))) return false;
      clearRec(); N.live = false; N.wantJoin = false; N.room = c; N.send({ t: 'room', code: c });
      try { const h = location.hash.replace(/[#&]r=[A-Za-z0-9]*/g, '').replace(/^#?&?/, ''); history.replaceState(null, '', location.pathname + location.search + '#' + [h, c ? 'r=' + c : ''].filter(Boolean).join('&')); } catch (e) { /* 주소를 못 바꿔도 된다 */ }
      try { sessionStorage.setItem(STORE, JSON.stringify({ v: N.VER, key: N.key, room: c })); } catch (e) { /* 넘긴다 */ }
      return true;
    },
    leave: () => G.netRoom.join('')
  };
  let box = null, inp = null, bMake = null, bGo = null, bOpen = null, cap = null, bBack = null;
  function ui() {
    const at = $('netPeers');
    if (!at || box) return;
    const st = document.createElement('style'), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
    st.textContent = '#netRoom{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 0}#netRoom[hidden]{display:none}#netRoom button{font:inherit;font-size:.82rem;font-weight:700;padding:.4em .8em;border:1.5px solid var(--ink);background:transparent;color:var(--ink);cursor:pointer}#netRoom button:disabled{opacity:.45;cursor:not-allowed}#netRoom button:focus-visible,#netRoom input:focus-visible{outline:3px solid var(--steel,#2b5d7d);outline-offset:2px}' +
      '#netRoom input{font:inherit;font-size:.86rem;font-weight:700;width:7.2em;padding:.36em .5em;border:1.5px solid var(--ink);background:rgba(255,255,255,.55);color:var(--ink);text-transform:uppercase;letter-spacing:.08em}#netRoom .cap{flex:1 1 100%;font-size:.8rem;line-height:1.45}#netRoom .rejoin{flex:1 1 100%;background:var(--ember-deep,#c23a14);border-color:var(--ember-deep,#c23a14);color:#fff;padding:.62em .9em;font-size:.95rem}' +
      '@media(max-width:900px){#netQ.deck{left:39%!important}}#netQ{position:absolute;left:50%;top:3px;transform:translateX(-50%);display:flex;gap:6px;align-items:flex-end;font-size:11px;line-height:12px;font-weight:700;color:#eef3f1;text-shadow:0 1px 2px #000,0 0 3px #000;pointer-events:none;white-space:nowrap}#netQ[hidden]{display:none}#netQ svg{width:16px;height:11px;display:block}#netQ.bad{font-size:13px;background:rgba(10,18,22,.72);padding:3px 8px}';
    document.head.appendChild(st);
    box = el('div'); box.id = 'netRoom'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '우리끼리 방');
    bBack = el('button', 'rejoin', '하던 판으로 돌아가기'); bMake = el('button', '', '방 만들기'); inp = el('input'); bGo = el('button', '', '들어가기'); bOpen = el('button', '', '열린 방으로'); cap = el('p', 'cap');
    for (const b of [bBack, bMake, bGo, bOpen]) b.type = 'button';
    inp.type = 'text'; inp.maxLength = 8; inp.placeholder = '방 코드'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', '방 코드');
    bBack.addEventListener('click', () => G.netRejoin()); bMake.addEventListener('click', () => G.netRoom.make()); bOpen.addEventListener('click', () => G.netRoom.leave());
    const go = () => { if (!G.netRoom.join(inp.value) || !inp.value.trim()) { cap.textContent = '방 코드는 영문과 숫자 네 자에서 여덟 자입니다.'; inp.focus(); } else inp.value = ''; };
    bGo.addEventListener('click', go); inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); go(); } }); inp.addEventListener('keyup', (e) => e.stopPropagation());
    for (const e of [bBack, bMake, inp, bGo, bOpen, cap]) box.appendChild(e);
    at.parentNode.insertBefore(box, at.nextSibling);
    offer();
  }
  function offer() {
    if (!box) return;
    const can = N.on && N.rv >= 3;
    box.hidden = !can; bBack.hidden = !G.canRejoin(); bOpen.hidden = !N.room; bMake.hidden = !!N.room;
    cap.textContent = N.room ? '방 코드 ' + N.room + ' · 이 코드를 넣은 사람끼리만 모입니다.' : '방을 만들면 코드를 아는 사람끼리만 모입니다.';
    for (const b of [bMake, bGo, bOpen]) b.disabled = !G.netRoom.can();
  }

  /* ---- 품질 표시 ---- 여럿이 하는 판에서 화면 위 가운데에 막대(개수로 알아본다)와 왕복 시간. 나쁠 때만 커진다 */
  let qEl = null, qSig = '', qT = 0;
  function quality(dt) {
    if ((qT -= dt) > 0) return;
    qT = 0.5; offer();
    const hud = $('hud');
    if (!qEl) { if (!hud) return; qEl = document.createElement('div'); qEl.id = 'netQ'; qEl.hidden = true; hud.appendChild(qEl); }
    const show = !G.solo && (G.state === 'room' || G.state === 'play' || G.state === 'over') && (N.on || !!N.re) && (G.others.length > 0 || !!N.re) && G.opt.netq !== false, q = N.q, txt = N.re ? G.netStatus() : G.state === 'play' && q.bars === 4 ? '' : q.text, bars = N.re ? 0 : q.bars, s = show ? bars + txt + (G.state === 'room' ? 'r' : '') : '';
    if (s === qSig) return;
    qSig = s; qEl.hidden = !show;
    if (!show) return;
    let b = '';
    for (let i = 0; i < 4; i++) b += '<rect x="' + i * 4.2 + '" y="' + (8 - i * 2.6) + '" width="3" height="' + (3 + i * 2.6) + '" fill="' + (i < bars ? '#eef3f1' : 'none') + '" stroke="#eef3f1" stroke-width=".7"/>';
    qEl.className = (bars < 2 ? 'bad' : '') + (G.state === 'room' ? ' deck' : ''); qEl.innerHTML = '<svg viewBox="-1 -1 18.6 13" aria-hidden="true">' + b + '</svg><span></span>'; qEl.lastChild.textContent = txt;
  }

  /* ---- 매 프레임과 뒤에서 도는 일 ---- */
  let stormT = 0, askT = 0, askN = 0, sitT = 0;
  N.tick = function (dt) {
    /* 뛰어들겠다고 했는데 답이 없다(그 순간 방장이 바뀌었다): 지금 방장에게 다시 묻고, 그래도 안 되면 다시 누를 수 있게 풀어 준다 */
    if (N.wantJoin && N.on && N.live && !N.inMatch && G.state === 'room') {
      if ((askT += dt) > 2.5) { askT = 0; if (++askN > 4) { askN = 0; N.wantJoin = false; G.feed('판에 들어가지 못했다 · 다시 시도하자', 'zone'); } else N.send({ t: 'want', to: N.host }); }
    } else { askT = askN = 0; if (N.wantJoin && G.state === 'title') N.wantJoin = false; }
    if (queue.length) flush();
    /* 옆자리에 앉아 있음을 2초마다 다시 알린다: 늦게 온 화면과, 내 소식이 잠깐 끊겨 자리에서 지웠던 화면도 다시 앉힌다 */
    if (N.clock() > sitT) { sitT = N.clock() + 1.5; if (N.inGame()) { const n = G.aliveCount(); if (n > G.matchTotal) G.matchTotal = n; } const v = P.vehicle; if (v && v.seats && P.vehSeat > 0 && G.vehSay && N.inGame() && P.alive) G.vehSay({ p: [v.id, P.vehSeat, 1] }); }
    if (N.on && live() && (G.state === 'play')) eqOut(dt);
    if (N.on && G.state === 'room' && !G.solo) eqOut(dt);
    if ((recT += dt) > 1.5) { recT = 0; record(); }
    if (N.re) { const t = N.clock() - N.re.t; if (t > HOLD) alone('다시 붙지 못했다'); }
    if (syncT && N.clock() - syncT > 4) { if (N.on && N.live && !N.isHost && (N.inMatch || (rec && rec.want))) { syncT = N.clock(); N.send({ t: 'want', to: N.host, keep: 1 }); } else syncT = 0; }
    /* 방장: 끊긴 사람의 몸도 폭풍에 탄다 */
    if (N.isHost && N.live && N.on && (stormT += dt) > 0.5) { const s = stormT; stormT = 0; for (const p of G.others) if (p.alive && p.away && G.outsideZone(p.x, p.z)) hurtProxy(p, G.zone.dps * s, G.STORM, '', 'body'); }
    quality(dt);
  };
  /* 화면이 가려진 동안에는 프레임이 멈춘다: 폭풍 속에 숨어 있어도 다치지 않는 일이 없게 여기서 따로 태운다. 다시 붙기를 포기할 때도 여기서 안다 */
  let hidT = 0;
  setInterval(() => {
    const now = performance.now() / 1000, dt = Math.min(70, now - hidT);
    hidT = now;
    if (N.lastUp === 0 || now - N.lastUp < 1.5) return;
    if (live() && G.state === 'play' && P.alive && G.puppet() && G.outsideZone(P.hx, P.hz)) G.hurtPlayer(G.zone.dps * dt, G.STORM);
    if (N.live && N.inMatch && !P.alive && G.state === 'over' && !N.deadSent && N.on) { N.deadSent = true; N.send({ t: 'dead', by: P.lastBy || '', byId: P.lastById || 0, w: P.lastW || '' }); }
    if (N.re && N.clock() - N.re.t > HOLD) alone('다시 붙지 못했다');
  }, 1000);
  /* 갑판을 떠날 때 room.js가 보내는 빈 상태에도 제대로 된 줄을 붙인다 */
  N.fix.s = (m) => (m.q ? m : N.goneState());

  /* 사람과 봇을 합쳐 48이 넘지 않게 봇을 쉬게 한다(분대전은 봇만 있는 분대를 통째로) */
  G.on('init', () => {
    /* 늦게 온 사람에게 깨진 등도 넘긴다(소리 없이) */
    if (G.lampBreak && G.lamps) G.netSnap('lamps', () => { const a = []; G.lamps.forEach((l, i) => { if (!l.on) a.push(i); }); return a; }, (a) => {
      const g = G.audio.glass; G.audio.glass = null;
      try { for (const i of a) if (G.lamps[i]) G.lampBreak(i, true); } finally { G.audio.glass = g; }
    });
    /* 같은 자리에 둘이 앉으면 늦게 접속한 사람이 비켜난다 */
    const vh0 = H.vh;
    if (vh0) H.vh = (d, p) => {
      if (d.p && d.p[2] && p) { const v = G.vehicles[d.p[0]]; if (v && P.vehicle === v && (P.vehSeat || 0) === d.p[1]) N.keepSeat(v, p); }
      vh0(d, p);
    };
    const set0 = G.sqSetup;
    G.sqSetup = function (on, roster) {
      const tm = set0(on, roster), people = 1 + (roster ? roster.length : 0), B = G.bots.filter((b) => b.team !== -2);
      let over = people + B.length - (G.cfg.BOTS + 1);
      if (over <= 0 || !roster) return tm;
      if (!on) { for (let i = B.length - 1; i > 0 && over > 0; i--, over--) { B[i].team = -2; B[i].slot = 0; } }
      else {
        const by = {}, used = {};
        for (const k in tm) if (+k > 0) used[tm[k]] = 1;         // tm에는 경기 방식도 함께 적혀 있다(modes.js)
        for (const b of B) (by[b.team] = by[b.team] || []).push(b);
        for (const t of Object.keys(by).map(Number).sort((a, b) => b - a)) if (over > 0 && !used[t]) { for (const b of by[t]) { b.team = -2; b.slot = 0; over--; } G.sq.total--; }
      }
      G.botsUsed = G.bots.filter((b) => b.team !== -2).length;
      return tm;
    };
  });

  /* ---- 시험용 전송 흉내 ---- 내 PC에서만: ?lag=왕복 ms & jit=흔들림 ms & loss=잃는 비율(%). 소켓은 순서를 지키므로 잃은 조각은 다시 보내는 만큼 뒤의 것까지 늦어진다 */
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1)), v = (k) => Math.max(0, Math.min(3000, +(q.get(k) || h.get(k)) || 0));
    const lag = v('lag'), jit = v('jit'), loss = v('loss');
    N.lab = { lag: lag, jit: jit, loss: loss };
    const pipe = (out) => { const l = []; let end = 0, tm = 0; const run = () => { tm = 0; const now = performance.now(); while (l.length && l[0].at <= now) out(l.shift().s); if (l.length) tm = setTimeout(run, Math.max(0, l[0].at - now)); }; return (s) => { const L = N.lab; let at = performance.now() + L.lag / 2 + Math.random() * L.jit; if (Math.random() * 100 < L.loss) at += 200 + L.lag; end = at = Math.max(at, end); l.push({ at: at, s: s }); if (!tm) tm = setTimeout(run, Math.max(0, at - performance.now())); }; };
    const tx = pipe((s) => { if (N.ws && N.ws.readyState === 1) N.ws.send(s); }), rx = pipe((s) => N.receive(s)), on = () => N.lab.lag || N.lab.jit || N.lab.loss;
    N.setLab = (o) => { Object.assign(N.lab, o); N.wire = on() ? tx : null; N.unwire = on() ? rx : null; };
    N.setLab({});
  }
})();
