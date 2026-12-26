/* 잿빛 고리 · squad — 분대전: 한 분대의 크기는 경기 방식(modes.js)이 정한다. 편성, 아군 판정, 기절과 일으켜 세우기, 분대 승패, 동료 표식. 핑과 말은 sqtalk.js */
(function () {
  'use strict';
  const G = window.G, P = G.player, N = G.net, BLEED = 35, REV = 4.5, REACH = 2.3, TAGS = 5;
  /* on: 이번 판이 분대전인가 / size: 한 분대의 사람 수 / total: 시작할 때의 분대 수 / revTarget·revT: 내가 일으켜 세우는 동료와 진행(초) / hold: 일으키기 단추를 누르고 있는가 */
  const SQ = (G.sq = { on: false, size: 4, total: 0, bleed: BLEED, rev: REV, revT: 0, revTarget: null, hold: false });
  G.BLEED = { name: '출혈', isStorm: true, alive: true };
  const px = (t) => (t.isPlayer ? t.hx : t.x), pz = (t) => (t.isPlayer ? t.hz : t.z), up = (x) => x.alive && !x.down;
  P.team = -1; P.down = false;

  /* 이번 판에 있는 모두(나, 다른 사람, 봇)를 한 번씩 */
  function each(fn) {
    if (G.state === 'play' || G.state === 'over' || G.state === 'lobby') fn(P);       // 대기실에 있는 동안의 나는 판 밖이다
    if (!G.solo) for (const o of G.others) if (!o.room) fn(o);
    for (const b of G.bots) if (b.team !== -2) fn(b);
  }
  G.sqEach = each;
  G.mate = (a, b) => SQ.on && a !== b && a.team === b.team && a.team >= 0;
  /* 그 분대에 (except 말고) 서 있는 사람이 있는가 */
  G.sqStanding = function (team, except) {
    let ok = false;
    each((x) => { if (x !== except && x.team === team && up(x)) ok = true; });
    return ok;
  };
  /* 그 분대에 사람이 있는가(그 분대의 봇은 사람과 함께 하늘에서 내려온다) */
  G.sqHuman = function (team) {
    if (!SQ.on || team < 0) return false;
    if (P.team === team) return true;
    for (const o of G.others) if (o.team === team) return true;
    return false;
  };
  G.sqAlive = function (team) { let ok = false; each((x) => { if (x.team === team && x.alive) ok = true; }); return ok; };
  G.squadsAlive = function () {
    const seen = {};
    let n = 0;
    each((x) => { if (x.alive && !seen[x.team]) { seen[x.team] = 1; n++; } });
    return n;
  };
  /* 내 분대원(나 빼고) */
  G.sqMates = function () {
    const out = [];
    if (SQ.on) each((x) => { if (x !== P && x.team === P.team) out.push(x); });
    return out;
  };
  /* 넷이 넘는 분대에서 셋째부터의 봇은 앞 번호 봇의 뒤를 잇는다(모두 분대장 양옆의 두 자리로 몰려 겹치지 않게). 앞 봇이 분대장에게서 멀거나 다른 일을 하면 분대장을 바로 따른다 */
  function ahead(b) {
    let a = null, L = null;
    for (const o of G.bots) if (o.team === b.team && o.slot === b.slot - 2 && up(o) && !o.drop && !o.fall && !o.ride && o.mode !== 'fight') a = o;
    if (!a) return null;
    if (P.team === b.team && up(P) && G.state === 'play') L = P;
    else if (!G.solo) for (const o of G.others) if (o.team === b.team && up(o) && o.seen) { L = o; break; }
    if (!L || L.vehicle || L.veh >= 0) return null;
    return Math.hypot(px(L) - a.x, pz(L) - a.z) < 16 ? a : null;
  }
  /* 봇이 따라갈 사람: 같은 분대의 서 있는 사람, 없으면 번호가 가장 빠른 서 있는 봇. 자기가 그 봇이면 null(스스로 길을 정한다) */
  G.sqLeader = function (b) {
    if (!SQ.on) return null;
    const near = b.slot > 1 && !b.drop && !b.down && !(G.now - (b.folT || -99) < 15) ? ahead(b) : null;      // '따라와'라고 부른 15초 동안은 저마다 부른 사람을 바로 따른다(botai.js의 CALL)
    if (near) return near;
    if (P.team === b.team && up(P) && (G.state === 'play' || G.state === 'lobby')) return P;
    if (!G.solo) for (const o of G.others) if (o.team === b.team && up(o) && o.seen) return o;
    for (const o of G.bots) if (o.team === b.team && up(o)) return o === b ? null : o;
    return null;
  };
  /* 가까이(range 안) 쓰러져 있는 분대원. 이미 다른 사람이 일으키는 중이면 넘긴다(any면 그래도 돌려준다: 곁을 지킬 때 쓴다) */
  G.sqDownMate = function (b, range, any) {
    let best = null, bd = range * range;
    if (!SQ.on) return null;
    each((x) => {
      if (x === b || x.team !== b.team || !x.alive || !x.down) return;
      if (!any && x.revBy && x.revBy !== b && G.now - (x.revAt || 0) < 0.6) return;
      const dx = px(x) - b.x, dz = pz(x) - b.z, d2 = dx * dx + dz * dz;
      if (d2 < bd) { bd = d2; best = x; }
    });
    return best;
  };

  function begin(on) {
    SQ.on = !!on; SQ.revT = 0; SQ.revTarget = null; SQ.hold = false; SQ.lastLeft = -1; SQ.cancelT = 0; if (SQ.spots) SQ.spots.length = 0; if (SQ.pings) SQ.pings.length = 0; if (G.sqTalkReset) G.sqTalkReset();
    P.down = false; P.revK = 0; P.downBy = null; P.revives = 0; P.knocks = 0;
    for (const o of G.others) { o.down = false; if (o.tag) o.tag.visible = true; G.markAvatar(o.av, false); }
    for (const b of G.bots) G.markAvatar(b.av, false);
  }
  /* 방장·혼자 하기: 분대를 짠다. 갑판에서 같은 번호 칸을 고른 사람끼리(G.room.picks) 먼저 묶고, 고르지 않은 사람은 자리가 남은 무리에 들어간다. 빈자리와 나머지 분대는 봇으로 채운다.
     한 분대의 크기와 사람 수는 경기 방식을 따른다. 돌려주는 것은 {접속 번호: 분대}에 방식의 이름표(m·q·r)를 더한 것 */
  G.sqSetup = function (on, roster) {
    const B = G.bots, M = G.mode ? G.mode() : { n: B.length + 1, size: 3 }, SIZE = (SQ.size = Math.max(1, M.size)), tm = {}, me = N.on && !G.solo ? N.id : 0, ids = [me].concat(roster || []).sort((a, b) => a - b);
    const tag = (o) => (G.modeTag ? G.modeTag(o) : o), left = G.clamp(M.n - ids.length, 0, B.length), picks = (G.room && !G.solo && G.room.picks) || {};
    begin(on);
    if (!on) {                                              // 개인전: 저마다 따로. 방식이 정한 수를 넘는 봇은 이번 판에 쉰다(team -2)
      B.forEach((b, i) => { b.team = i < left ? -1 : -2; b.slot = 0; });
      P.team = -1; SQ.total = 0; G.botsUsed = left;
      for (const o of G.others) o.team = 100 + o.id;
      return tag(tm);
    }
    const groups = [], by = {};
    for (const id of ids) {                                 // 번호 칸을 고른 사람들
      const f = picks[id] | 0;
      if (f < 1) continue;
      if (!by[f] || by[f].length >= SIZE) groups.push((by[f] = []));
      by[f].push(id);
    }
    for (const id of ids) {
      if ((picks[id] | 0) > 0) continue;
      let g = null;                                         // 고르지 않은 사람은 자리가 남은 무리 가운데 사람이 가장 적은 곳으로
      for (const q of groups) if (q.length < SIZE && (!g || q.length < g.length)) g = q;
      if (!g) groups.push((g = []));
      g.push(id);
    }
    groups.forEach((g, t) => g.forEach((id) => { tm[id] = t; }));
    const hole = [];                                        // 사람 분대의 빈자리들
    groups.forEach((g, t) => { for (let k = g.length; k < SIZE; k++) hole.push([t, k - g.length]); });
    const fill = Math.min(hole.length, left), full = left - fill - ((left - fill) % SIZE);      // 한 분대가 안 차는 나머지 봇은 이번 판에 쉰다
    B.forEach((b, i) => {
      if (i < fill) { b.team = hole[i][0]; b.slot = hole[i][1]; }
      else if (i - fill < full) { b.team = groups.length + (((i - fill) / SIZE) | 0); b.slot = (i - fill) % SIZE; }
      else { b.team = -2; b.slot = 0; }
    });
    P.team = tm[me];
    for (const o of G.others) o.team = tm[o.id] !== undefined ? tm[o.id] : 100 + o.id;
    G.botsUsed = fill + full; SQ.total = groups.length + full / SIZE;
    return tag(tm);
  };
  /* 방장이 아닌 쪽: 방장이 짠 분대를 받아 적는다 */
  G.sqApply = function (on, tm, botInfo) {
    const cnt = {}, seen = {};
    let used = 0;
    begin(on);
    tm = tm || {};
    if (G.mode) SQ.size = Math.max(1, G.mode().size);
    P.team = !on ? -1 : tm[N.id] !== undefined ? tm[N.id] : 100 + N.id;
    for (const o of G.others) o.team = on && tm[o.id] !== undefined ? tm[o.id] : 100 + o.id;
    G.bots.forEach((b, i) => {
      const t = botInfo && botInfo[i] ? botInfo[i][2] : -1;
      b.team = t === undefined ? -1 : t; b.down = false;
      if (b.team !== -2) used++;
      b.slot = b.team >= 0 ? (cnt[b.team] = (cnt[b.team] || 0) + 1) - 1 : 0;
      if (b.team >= 0) seen[b.team] = 1;
    });
    for (const k in tm) if (+k >= 0) seen[tm[k]] = 1;            // 숫자가 아닌 것은 방식의 이름표다
    if (on) seen[P.team] = 1;                                // 늦게 뛰어든 나는 혼자 한 분대다
    G.botsUsed = used; SQ.total = on ? Object.keys(seen).length : 0;
  };
  /* 체력이 바닥났다: 서 있는 분대원이 있으면 죽지 않고 기절한다(기절했으면 true). 봇은 방장·혼자 하기에서만 불린다 */
  G.sqKnock = function (x, by) {
    if (!SQ.on || x.down || !G.sqStanding(x.team, x) || (G.canBack && G.canBack(x))) return false;      // 재기전의 앞 단계: 기절하지 않고 쓰러졌다가 하늘에서 돌아온다
    const byName = by ? by.name : '?', mine = !!(by && by.isPlayer);
    x.down = true; x.hp = 100; x.downBy = by && !by.isStorm ? by : null; x.revK = 0; x.revBy = null; x.downAt = G.matchT;
    if (x.isPlayer) {
      P.reloadT = 0; P.healT = 0; P.healKind = ''; P.trig = false; P.slideT = 0;
      if (P.vehicle && G.tryVehicle) G.tryVehicle();        // 몰던 차에서 내린다
      G.feed(byName + ' ▸ 나 · 기절', 'dead');
      if (N.inGame()) N.send({ t: 'down', by: byName, byId: by && by.isRemote ? by.id : 0 });
      return true;
    }
    Object.assign(x, { target: null, mode: 'roam', healT: 0, vault: null, air: false, revT: 0, sees: false });
    if (G.mate(x, P)) G.feed('동료 ' + x.name + ' 기절 · 곁에 가서 일으켜 세워야 한다', 'zone');
    else G.feed((mine ? '나' : byName) + ' ▸ ' + x.name + ' · 기절', mine ? 'knock' : 'info');
    if (mine) { P.knocks = (P.knocks || 0) + 1; G.killMarkT = 0.5; G.audio.kill(); if (G.haptic) G.haptic('right', 1, 120); }
    if (N.isHost && N.live) N.send({ t: 'bdown', b: x.id, n: x.name, by: mine ? N.name || '방장' : byName, byId: by && by.isRemote ? by.id : mine ? N.id : 0 });
    return true;
  };
  function die() {
    const by = P.downBy;
    P.down = false; P.hp = 0; P.alive = false;
    G.feed((by ? by.name : P.lastBy || '출혈') + ' ▸ 나', 'dead');
    G.endMatch(false);
  }
  /* 서 있는 사람이 없는 분대는 끝난다: 기절해 있던 분대원이 모두 쓰러진다 */
  G.sqWipe = function (team) {
    if (!SQ.on || team < 0 || G.sqStanding(team, null)) return;
    if (!G.puppet()) for (const b of G.bots) if (b.team === team && b.alive && b.down) G.killBot(b, b.downBy || G.BLEED);
    if (P.team === team && P.alive && P.down && G.state === 'play') die();
  };
  G.sqRevive = function (x, by) {
    if (!x.alive || !x.down) return;
    x.down = false; x.hp = 35; x.revK = 0; x.downBy = null; x.revBy = null;
    if (x.isPlayer) { G.feed('다시 일어섰다', 'pick'); if (G.banner) G.banner('다시 일어섰다', by && by.name ? by.name + '의 도움' : ''); G.audio.heal(); }
    else if (x.isBot) { x.mode = 'roam'; x.thinkT = 0.2; if (G.mate(x, P)) G.feed(x.name + ' 다시 일어섰다', 'pick'); }
  };
  N.handlers.rev = (d, p) => { if (N.inMatch && P.down) G.sqRevive(P, p || { name: d.bn || '' }); };      // 누가 나를 일으켜 세웠다
  N.handlers.brev = (d, p) => { const b = G.bots[d.b]; if (N.isHost && N.live && b && p && b.team === p.team) G.sqRevive(b, p); };   // 방장: 남이 봇을 일으켜 세웠다
  N.handlers.down = (d, p) => {
    if (!p || !N.inMatch) return;
    const mine = d.byId === N.id;
    if (G.mate(p, P)) G.feed('동료 ' + p.name + ' 기절 · 곁에 가서 일으켜 세워야 한다', 'zone');
    else G.feed((mine ? '나' : d.by || '?') + ' ▸ ' + p.name + ' · 기절', mine ? 'knock' : 'info');
    if (mine) { P.knocks = (P.knocks || 0) + 1; G.killMarkT = 0.5; G.audio.kill(); }
  };
  N.handlers.bdown = (d) => {
    const b = G.bots[d.b], mine = d.byId === N.id;
    if (!N.inMatch || !b) return;
    if (G.mate(b, P)) G.feed('동료 ' + d.n + ' 기절 · 곁에 가서 일으켜 세워야 한다', 'zone');
    else G.feed((mine ? '나' : d.by) + ' ▸ ' + d.n + ' · 기절', mine ? 'knock' : 'info');
    if (mine) { P.knocks = (P.knocks || 0) + 1; G.killMarkT = 0.5; G.audio.kill(); }
  };
  /* 일으켜 세우기를 끝냈다: 봇이면 방장에게, 사람이면 그 사람에게 알린다 */
  function done(t) {
    if (t.isRemote) N.send({ t: 'rev', to: t.id });
    else if (G.puppet()) N.send({ t: 'brev', to: N.host, b: t.id });
    else G.sqRevive(t, P);
    G.feed(t.name + ' 일으켜 세움', 'pick');
    P.revives = (P.revives || 0) + 1; G.emit('revive', P, t);
  }
  /* ── 동료의 형편 ── hp·방탄·무기·탄약과 지금 하는 일을 한 번에 읽는다(표식, 관전 막대, VR 손목판이 함께 쓴다. 돌려주는 객체는 다시 쓴다) */
  const ST = { hp: 0, armor: 0, armorMax: 0, helm: 0, helmMax: 0, weapon: '', gun: '', mag: -1, magMax: 0, res: -1, low: false, act: '', word: '', dist: 0 };
  /* 아직 비행선에 타고 있는가. 사람과 한 분대인 봇은 그 사람을 따라 뛰어내리므로(jumpAt이 없다) 갑판 높이에 있는지로 가린다. 분대 판과 하늘의 정보판(hudnav.js)도 이것을 쓴다 */
  const aboard = (G.sqAboard = (m) => { const F = G.flight; return !!(F && F.on && (m === P ? m.ride : m.isRemote ? m.aboard : !m.drop && m.jumpAt !== undefined ? F.t < m.jumpAt : Math.abs((m.y || 0) - F.y) < 3)); });
  const WORD = { ship: '비행선에 탐', down: '기절', dead: '쓰러짐', back: '돌아오는 중', air: '내려오는 중', revive: '일으키는 중', heal: '치료 중', car: '차에 탐', fight: '교전 중', hold: '자리 지킴', loot: '물자 찾는 중', move: '이동 중', stay: '대기' };
  G.sqStatus = function (m) {
    const me = m === P, w = me ? P.weapons[P.cur] : m.weapon || '', W = G.WEAPONS[w], sp = m.speed || 0, st = m.state || '';
    ST.hp = m.hp === undefined ? 100 : G.clamp(m.hp, 0, 100); ST.armor = Math.max(0, m.armor || 0); ST.armorMax = m.vestLv ? G.ARMOR.vest[m.vestLv].hp : 0; ST.helm = Math.max(0, m.helm || 0); ST.helmMax = m.helmLv ? G.ARMOR.helm[m.helmLv].hp : 0;
    ST.weapon = w; ST.gun = W ? W.name : ''; ST.magMax = W ? (me && G.wstat ? G.wstat(w).mag : W.mag) || 0 : 0;
    ST.mag = me ? P.mags[w] : m.mags && m.mags[w] !== undefined ? m.mags[w] : m.netMag !== undefined ? m.netMag : -1; if (ST.mag === undefined) ST.mag = -1;
    ST.res = me ? P.ammo : m.res && m.res[w] !== undefined ? m.res[w] : m.netRes !== undefined ? m.netRes : -1;
    ST.low = ST.mag >= 0 && ST.magMax > 0 && ST.mag + Math.max(0, ST.res) < ST.magMax * 0.8;
    if (ST.res >= 900) ST.res = -1;                          // 권총처럼 예비탄이 끝없는 총은 숫자를 적지 않는다
    ST.act = !m.alive ? (G.backIn && G.backIn(m) > 0 ? 'back' : 'dead') : m.down ? 'down' : aboard(m) ? 'ship' : m.drop || m.fall || (m.air && m.y > G.heightAt(px(m), pz(m)) + 6) ? 'air' : (m.revT > 0 && !me) || (me && SQ.revT > 0) || st === 'revive' ? 'revive' : m.healT > 0 || st === 'heal' ? 'heal' : m.ride || m.vehicle || m.veh >= 0 ? 'car' :
      m.mode === 'fight' || st === 'fight' || m.aim ? 'fight' : m.ping && G.now - m.ping.t < 10 && sp < 0.6 ? 'hold' : st === 'loot' ? 'loot' : sp > 0.6 ? 'move' : 'stay';
    ST.word = WORD[ST.act]; ST.dist = Math.hypot(px(m) - P.hx, pz(m) - P.hz);
    return ST;
  };
  /* 동료 머리 위 표식: 이름, 하는 일(또는 방금 한 말), 체력과 방탄. 벽 너머로도 보이고, 멀어져도 읽히게 거리에 맞춰 키운다. 내용이 바뀔 때만, 많아야 1초에 네 번 다시 그린다 */
  const tags = [], TW = 256, TH = 116;
  const FAR = 17;                                           // 이보다 멀면 이름과 막대만 크게(말할 때는 말만 크게) 보인다: 작은 글씨는 어차피 못 읽는다
  function draw(t, m, s, say, far) {
    const g = t.g, C = G.pal(), down = m.down;
    g.clearRect(0, 0, TW, TH);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (say) {                                              // 말풍선: 밝은 종이에 검은 글씨
      const h = far ? 50 : 40;
      g.fillStyle = '#eef3f1'; g.fillRect(4, 0, TW - 8, h); g.beginPath(); g.moveTo(118, h - 1); g.lineTo(138, h - 1); g.lineTo(128, h + 9); g.fill();
      g.fillStyle = '#14222b'; g.font = (far ? '800 34px ' : '800 25px ') + G.FB; g.fillText(say, 128, h / 2 + 1, 240);
    }
    if (far && !say) { g.fillStyle = 'rgba(10,18,22,0.66)'; g.fillRect(6, 38, 244, 50); }
    else { g.fillStyle = 'rgba(10,18,22,0.66)'; g.fillRect(6, far ? 60 : 50, 244, far ? 28 : 38); if (!say) { g.fillRect(6, 16, 244, 34); g.fillStyle = 'rgba(238,243,241,0.9)'; g.font = '700 23px ' + G.FB; g.fillText((s.low ? '탄약 부족 · ' : '') + s.word, 128, 34, 236); } }
    const big = far && !say, ny = big ? 64 : far ? 75 : 70;
    g.fillStyle = down ? C.downTxt : C.mateTxt; g.font = (big ? '800 40px ' : far ? '800 25px ' : '800 29px ') + G.FB;
    g.fillText(m.name, down ? 142 : 128, ny, down ? 196 : 232);
    if (down) G.plusMark(g, 28, ny - 1, big ? 16 : 12, C.down, '#0c1418');     // 기절: 십자 표시(나침반·지도와 같은 모양)
    g.fillStyle = 'rgba(12,20,24,0.7)'; g.fillRect(6, 90, 244, 22);
    g.fillStyle = 'rgba(238,243,241,0.28)'; g.fillRect(8, 92, 240, far ? 16 : 10);
    g.fillStyle = down ? C.down : s.hp < 35 ? C.warn : C.ok; g.fillRect(8, 92, 240 * (s.hp / 100), far ? 16 : 10);
    if (down) { g.fillStyle = 'rgba(12,20,24,0.55)'; for (let x = 12; x < 248; x += 12) g.fillRect(x, 92, 4, far ? 16 : 10); }       // 기절은 빗금 친 막대(색 말고도 알아보게)
    if (s.armorMax > 0 && !far) { g.fillStyle = '#eef3f1'; const n = m.vestLv, w = 240 / 3 - 3; for (let i = 0; i < n; i++) g.fillRect(8 + i * (w + 4.5), 105, w * G.clamp((s.armor / s.armorMax) * n - i, 0.04, 1), 5); }      // 방탄: 단계만큼의 칸
    t.tex.needsUpdate = true;
  }
  G.sqTags = tags;                                            // scope.js: 렌즈 자리에 걸친 이름표는 확대 그림 안에서만 보인다
  G.initSquad = function () {
    for (let i = 0; i < TAGS; i++) {
      const c = document.createElement('canvas');
      c.width = TW; c.height = TH;
      const tex = new THREE.CanvasTexture(c);
      tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.encoding = THREE.sRGBEncoding;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
      s.renderOrder = 43; s.visible = false; G.scene.add(s);
      tags.push({ s: s, g: c.getContext('2d'), tex: tex, sig: '', at: -9, far: false });
    }
    const st = document.createElement('style');
    st.textContent = '#squadList li .sqx{grid-column:1/-1;font-size:.68rem;font-weight:600;line-height:1.25;color:rgba(238,243,241,.82);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#squadList li .sqx:empty{display:none}#squadList li .sqx.low{font-weight:800;color:#ffe08a}#squadList li.out{opacity:.8}';
    document.head.appendChild(st);
    if (G.initTalk) G.initTalk();
  };
  function showTags() {
    let i = 0;
    if (SQ.on && !G.winCam && !(G.recap && G.recap.busy) && (G.state === 'play' || G.state === 'over' || G.state === 'lobby')) each((x) => {
      if (x === P || x.team !== P.team || !x.alive || x.hide || i >= tags.length) return;
      if (x === SQ.revTarget) return;                       // 일으켜 세우는 동안에는 가운데의 진행 막대가 대신한다
      const t = tags[i++], q = G.sqStatus(x), far = q.dist > (t.far ? FAR - 1.5 : FAR), k = Math.max(0.42, q.dist / (far ? 7.4 : 9.5)), say = x.say && G.now - x.sayT < 2.8 ? x.say : '';
      t.far = far;
      const sig = (far ? 'F' : 'N') + x.id + x.name + (x.down ? 'd' : q.act) + Math.ceil(q.hp / 10) + '/' + (x.vestLv | 0) + Math.ceil(q.armor / 25) + (q.low ? 'l' : '') + (G.opt.cvd ? 'c' : '') + say;
      if (sig !== t.sig && (G.now - t.at > 0.25 || G.now < t.at)) { t.sig = sig; t.at = G.now; draw(t, x, q, say, far); }
      t.s.position.set(px(x), x.y + (x.down ? 1.15 : 1.98) + 0.19 * k, pz(x)); t.s.scale.set(0.84 * k, 0.38 * k, 1); t.s.visible = x !== G.spec || !G.specEyes;
      if (x.tag) x.tag.visible = false;                     // 다른 사람의 원래 이름표는 이 표식이 대신한다
      G.markAvatar(x.av, true);                             // 배낭과 팔의 파란 표식
    });
    for (; i < tags.length; i++) tags[i].s.visible = false;
  }
  /* PC 화면 왼쪽의 분대 칸에 둘째 줄을 덧붙인다: 무기, 탄약 부족, 하는 일, 거리. 쓰러졌으면 돌아올 길(남은 초, 봉화). 1초에 네 번, 글이 바뀔 때만 고친다 */
  let lineT = 0, listEl = null;
  function lines() {
    if (G.inVR || (G.now - lineT < 0.25 && G.now >= lineT)) return;
    lineT = G.now; listEl = listEl || document.getElementById('squadList');
    if (!listEl || listEl.hidden || !listEl.childElementCount) return;
    const ms = G.sqMates(), L = listEl.children;
    for (let i = 0; i < L.length && i < ms.length; i++) {
      const m = ms[i], q = G.sqStatus(m), rich = !!L[i].querySelector('.sic');
      let e = L[i].lastChild, t = '';
      if (!e.classList.contains('sqx')) { e = document.createElement('small'); e.className = 'sqx'; L[i].appendChild(e); }
      if (m.isRemote && (m.left || m.room)) t = '나감';
      else if (!m.alive) { const b = G.backIn ? G.backIn(m) : -1; t = b > 0 ? Math.ceil(b) + '초 뒤 돌아온다' : G.canCall && G.canCall(P.team, m) ? '봉화로 부를 수 있다' : ''; }
      else if (m.down) t = Math.round(q.dist) + ' m · ' + (m.revBy && G.now - (m.revAt || 0) < 0.6 ? '일으키는 중' : '남은 시간 ' + Math.ceil((m.hp / 100) * BLEED) + '초');
      else t = [q.low ? '탄약 부족' : q.gun, q.act === 'stay' || q.act === 'move' ? '' : q.word, rich && q.dist > 40 ? '' : q.dist > 8 ? Math.round(q.dist / 5) * 5 + ' m' : ''].filter(Boolean).join(' · ');
      if (e.textContent !== t) { e.textContent = t; e.classList.toggle('low', q.low); }
    }
  }
  /* 내가 쓰러진 뒤에도 분대가 싸우고 있으면 결과를 미뤄 둔다. 분대가 끝나거나 이기면 그때 결과를 낸다 */
  function pending() {
    const R = G.result;
    if (G.state !== 'over' || !R || !R.pending) return;
    if (!G.sqAlive(P.team)) G.finishMatch(false);
    else if (G.squadsAlive() === 1) G.finishMatch(true);
    else if (G.inVR) {                                      // VR 결과판의 분대원 줄: 누가 기절하거나 쓰러지면 다시 그린다
      const sig = G.sqMates().map((m) => (m.alive ? (m.down ? 'd' : 'a') : 'x')).join('');
      if (R.mateSig !== undefined && R.mateSig !== sig) G.showPanel('over');
      R.mateSig = sig;
    }
  }

  /* 내가 맞힌 적(또는 나를 쏜 적)을 우리 분대의 봇이 함께 노린다. 봇을 굴리는 쪽(방장·혼자 하기)에서 처리하고,
     아니면 방장에게 부탁한다(1.2초에 한 번) */
  let focusT = 0;
  function focus(foe, team) {
    if (!SQ.on || !foe || !foe.alive || foe.team === team) return;
    for (const b of G.bots) {
      if (b.team !== team || !b.alive || b.down || b.drop) continue;
      b.alertBy = foe; b.alertT = 4;
      if (!b.sees && Math.hypot(px(foe) - b.x, pz(foe) - b.z) < 90) Object.assign(b, { target: foe, mode: 'fight', lost: 0, faceTo: null, reactT: Math.min(b.reactT || 0, 0.3) });
    }
  }
  G.sqFocusTeam = focus;
  G.sqFocus = function (foe) {
    if (!SQ.on || !foe || foe.isTarget || G.state !== 'play' || G.now - focusT < 1.2) return;
    focusT = G.now;
    if (G.puppet()) N.send({ t: 'focus', to: N.host, k: foe.isRemote ? 1 : 0, i: foe.id }); else focus(foe, P.team);
  };
  N.handlers.focus = (d, p) => { if (N.isHost && N.live && p) focus(d.k ? N.peers[d.i] : G.bots[d.i], p.team); };
  /* 분대원 봇이 적을 발견한 자리: 나침반과 지도에 4초 동안 붉게 뜬다 */
  SQ.spots = [];
  G.sqSpot = function (b, foe) {
    if (!SQ.on || b.team !== P.team || G.state !== 'play') return;
    SQ.spots.push({ x: px(foe), z: pz(foe), t: G.now });
    if (SQ.spots.length > 6) SQ.spots.shift();
  };

  G.updateSquad = function (dt) {
    const play = G.state === 'play';
    /* 적 윤곽 강조(설정): 경기 중인 적 캐릭터에만 켠다. 같은 분대와 대기실의 사람들은 그대로 둔다 */
    const rim = G.opt.rim > 0 && (play || G.state === 'over');
    for (const b of G.bots) G.rimAvatar(b.av, rim && b.team !== -2 && !(SQ.on && b.team === P.team));
    if (!G.solo) for (const o of G.others) if (o.av) G.rimAvatar(o.av, rim && !o.room && !(SQ.on && o.team === P.team));
    if (SQ.on && G.state !== 'room' && G.state !== 'title') {
      if (play && P.alive && P.down) {                      // 기절해 있는 동안 피가 빠진다. 다 빠지거나 서 있는 분대원이 없으면 쓰러진다
        P.hp -= (100 / BLEED) * dt;
        if (G.now - (P.revAt || 0) > 0.5) P.revK = 0;
        if (P.hp <= 0 || !G.sqStanding(P.team, P)) die();
      }
      let tgt = null, bd = REACH;                           // 일으켜 세우기: 쓰러진 분대원 곁에서 E(PC)나 지도 든 손 그립(VR)을 누르고 있는다
      if (play && P.alive && !P.down && !P.vehicle) each((x) => {
        if (x === P || x.team !== P.team || !x.alive || !x.down) return;
        const d = Math.hypot(px(x) - P.hx, pz(x) - P.hz);
        if (d < bd && Math.abs(x.y - P.y) < 2.2) { bd = d; tgt = x; }
      });
      if (play) {                                           // (갑판의 훈련 동료는 range.js가 따로 맡는다)
        if (tgt !== SQ.revTarget) { SQ.revTarget = tgt; SQ.revT = 0; }
        if (tgt && SQ.hold && SQ.revT > 0 && P.speed > 1.3) {              // 움직이면 끊긴다(손을 떼지 않아도 처음부터 다시)
          SQ.mv = (SQ.mv || 0) + dt;
          if (SQ.mv > 0.18) { SQ.revT = 0; SQ.mv = 0; SQ.cancelT = G.now + 0.8; G.feed('움직여서 멈췄다 · 곁에 가만히 있어야 한다', 'info'); if (G.inVR) G.vrToast('움직여서 멈췄다', 'dead'); }
        } else SQ.mv = 0;
        if (tgt && SQ.hold && G.now > (SQ.cancelT || 0)) {
          SQ.revT += dt; tgt.revK = SQ.revT / REV; tgt.revAt = G.now; tgt.revBy = P;
          if (SQ.revT >= REV) { SQ.revT = 0; SQ.revTarget = null; done(tgt); }
        } else if (!tgt || !SQ.hold) SQ.revT = 0;
      } else if (G.state !== 'room') { SQ.revTarget = null; SQ.revT = 0; }
      if (G.inVR && play && G.now - (SQ.toastT || 0) > (tgt && SQ.hold ? 0.9 : 2.6)) {     // VR: 눈앞 알림으로 기절·일으켜 세우기 진행을 알린다
        let msg = '';
        if (P.alive && P.down) msg = P.revK > 0 ? '동료가 일으켜 세우는 중 · ' + Math.round(P.revK * 100) + '%' : '기절했다 · 동료를 기다려라 · 출혈 ' + Math.ceil(P.hp);
        else if (tgt) msg = SQ.hold ? tgt.name + ' 일으켜 세우는 중 · ' + Math.round((SQ.revT / REV) * 100) + '%' : '지도 든 손 그립을 쥐고 있으면 ' + tgt.name + ' 일으켜 세움';
        if (msg) { SQ.toastT = G.now; G.vrToast(msg, P.down ? 'dead' : 'pick'); }
      }
      pending();
    }
    if (SQ.on) lines();
    showTags(); if (G.updateTalk) G.updateTalk(dt);
  };
})();
