/* 잿빛 고리 · sqtalk — 분대의 핑과 말. 가리킨 것에 맞는 핑(적·물자·차·보급 상자·위험·장소), 짧은 명령(따라와·지켜·공격·탄약·치료·고마워)과 그에 대한 봇의 대답과 행동.
   squad.js 바로 다음에 읽는다. G.sqPing(kind?) 하나로 PC·터치·VR이 모두 쓴다(kind를 비우면 가리킨 것을 보고 정한다) */
(function () {
  'use strict';
  const G = window.G, P = G.player, N = G.net, SQ = G.sq;
  /* 이름, 가리킨 자리가 있어야 하는가(aim), 표식의 바탕 모양과 색 */
  const K = (G.PING = {
    go: { name: '이리로', aim: 1, form: 'dia', col: '#2f8fe8' }, place: { name: '이곳으로', aim: 1, form: 'dia', col: '#2f8fe8' }, foe: { name: '적 발견', aim: 1, form: 'tri', col: 'foe', life: 10 }, danger: { name: '위험', aim: 1, form: 'oct', col: 'foe' },
    loot: { name: '물자', aim: 1, form: 'box', col: '#f4f6f2' }, crate: { name: '보급 상자', aim: 1, form: 'box', col: '#f4f6f2', life: 14 }, car: { name: '차', aim: 1, form: 'box', col: '#f4f6f2' }, door: { name: '문', aim: 1, form: 'box', col: '#f4f6f2' },
    atk: { name: '저기를 공격', aim: 1, form: 'tri', col: '#2f8fe8', life: 12 }, hold: { name: '여기를 지켜', aim: 1, form: 'flag', col: '#2f8fe8', life: 20 }, follow: { name: '따라와', pic: 'dia', col: '#2f8fe8' }, ammo: { name: '탄약이 필요해', form: 'dia', col: '#f4f6f2', life: 12 },
    med: { name: '치료가 필요해', form: 'dia', col: '#f4f6f2', life: 12 }, help: { name: '도와줘', form: 'dia', col: 'down', life: 12 }, thanks: { name: '고마워', pic: 'box', col: '#f4f6f2' }
  });
  const px = (t) => (t.isPlayer ? t.hx : t.x), pz = (t) => (t.isPlayer ? t.hz : t.z), LIFE = 8, po = new THREE.Vector3(), pd = new THREE.Vector3();
  SQ.pings = SQ.pings || [];
  let pingT = -9, last = null;

  /* ── 무엇을 가리켰나 ── {kind, x, y, z, foe, name}. 하늘이면 null */
  const Q = { kind: '', x: 0, y: 0, z: 0, foe: null, name: '', it: null };
  const put = (k, x, y, z, n) => { Q.kind = k; Q.x = x; Q.y = y; Q.z = z; Q.name = n || ''; return Q; };
  /* 시선에서 벗어난 정도(가까울수록 작다). 앞에 없거나 가려졌으면 9 */
  function off(x, y, z, t, wide) {
    const ax = x - po.x, ay = y - po.y, az = z - po.z, al = ax * pd.x + ay * pd.y + az * pd.z;
    if (al < 0.4 || al > t + wide + 0.6) return 9;
    return Math.sqrt(Math.max(0, ax * ax + ay * ay + az * az - al * al)) / Math.max(wide, al * 0.028);
  }
  function look() {
    const R = 700;
    G.getAim(po, pd);
    const h = G.hitscan(po.x, po.y, po.z, pd.x, pd.y, pd.z, R, null), t = h.t, foe = h.bot && !h.bot.isTarget ? h.bot : null;
    Q.foe = null; Q.it = null;
    if (foe) { Q.foe = foe; return put('foe', px(foe), foe.y + 1.2, pz(foe)); }
    let b = 1, it = null;
    if (G.state === 'play') {
      for (const i of G.items) { if (!i.alive) continue; const d = off(i.x, i.y + 0.25, i.z, Math.min(t, 90), 0.4); if (d < b) { b = d; it = i; } }
      if (it) { Q.it = it; return put('loot', it.x, it.y + 0.3, it.z, it.kind === 'bag' ? '꾸러미' : G.lootName(it.kind)); }
      for (const d of G.airdrops || []) if (d.on && !d.opened && off(d.x, (d.landed ? d.gy : d.y || d.gy) + 0.8, d.z, t, 1.6) < 1) return put('crate', d.x, d.gy + 0.6, d.z);
      for (const v of G.vehicles || []) if (!(v.hp <= 0) && off(v.x, (v.y || G.floorAt(v.x, v.z)) + 0.9, v.z, t, 1.7) < 1) return put('car', v.x, (v.y || G.floorAt(v.x, v.z)) + 1, v.z, v.name || '');
    }
    if (t >= R) return null;
    const x = po.x + pd.x * t, y = po.y + pd.y * t, z = po.z + pd.z * t, B = G.barrage;
    if (G.state !== 'play') return put('go', x, y, z);
    if ((B && (B.on || B.warn) && Math.hypot(x - B.x, z - B.z) < B.r) || G.outsideZone(x, z)) return put('danger', x, y, z, G.outsideZone(x, z) ? '폭풍' : '화산탄');
    if (G.doorNear) { const d = G.doorNear(x, y, z, 1.2); if (d) return put('door', x, y, z); }
    if (t > 45) for (const p of G.POI) if (Math.hypot(p.x - x, p.z - z) < Math.max(18, p.r)) return put('place', x, y, z, p.name);
    return put('go', x, y, z);
  }
  G.sqLook = look;

  /* ── 찍기 ── */
  const itemAt = (x, z) => { for (const i of G.items) if (i.alive && Math.abs(i.x - x) < 0.3 && Math.abs(i.z - z) < 0.3) return i; return null; };
  function add(who, kind, x, y, z, name) {
    if (!K[kind] || !K[kind].form) return;
    const L = SQ.pings, i = L.findIndex((q) => q.who === who);
    if (i >= 0) L.splice(i, 1);                               // 한 사람의 핑은 하나만 남는다
    L.push({ who: who, kind: kind, x: x, y: y, z: z, t: G.now, name: name || '', it: kind === 'loot' ? itemAt(x, z) : null, life: K[kind].life || LIFE });
    if (L.length > 4) L.shift();
  }
  G.sqAddPing = add;
  G.sqPing = function (kind) {
    const drill = G.state === 'room' && G.solo;               // 훈련장에서는 표식만 찍어 본다
    if (!(SQ.on && G.state === 'play') && !drill) return false;
    if (!P.alive || (G.now - pingT < 0.4 && G.now >= pingT)) return false;
    if (P.down && kind !== 'thanks') kind = 'help';           // 기절해 있으면 무엇을 눌러도 도와 달라는 말이 된다
    const D = K[kind];
    let q = null;
    if (!kind || (D && D.aim)) {
      q = look();
      if (!q && kind !== 'hold' && kind !== 'follow') return false;
      if (!kind) {
        kind = q.kind;
        if ((kind === 'go' || kind === 'place') && last && G.now - last.t < 1.1 && Math.hypot(last.x - q.x, last.z - q.z) < 6) kind = 'danger';      // 같은 곳을 잇달아 두 번: 위험
      } else if (kind === 'hold' && (!q || Math.hypot(q.x - P.hx, q.z - P.hz) > 45)) { Q.foe = null; q = put('hold', P.hx, P.y + 0.6, P.hz); }
      else if (kind !== 'foe' && kind !== 'atk') q.foe = null;
      if (kind !== q.kind && kind !== 'loot') q.name = '';
    } else { Q.foe = null; q = put(kind, P.hx, P.y + 1.4, P.hz); }
    if (!K[kind]) return false;
    pingT = G.now; last = kind === 'go' || kind === 'place' ? { t: G.now, x: q.x, z: q.z } : null;
    add('나', kind, q.x, q.y, q.z, q.name);
    if (G.haptic) G.haptic('left', 0.5, 40);
    if (G.audio.ui) G.audio.ui('click'); else G.audio.tick();
    if (drill) { SQ.pinged = (SQ.pinged || 0) + 1; return true; }
    if (!K[kind].aim) G.feed('나 · ' + K[kind].name, 'info');
    if (N.inGame()) { const m = { t: 'ping', k: kind, p: [N.r2(q.x), N.r2(q.y), N.r2(q.z)], f: q.foe ? (q.foe.isRemote ? 'p' : 'b') + q.foe.id : '' }; if (q.name) m.n = q.name; N.send(m); }
    if (!G.puppet()) order(P.team, kind, q.x, q.z, q.foe, P, q.it);
    return true;
  };
  N.handlers.ping = (d, p) => {
    if (!p || !N.inMatch || !SQ.on || !d.p) return;
    if (p.team === P.team) {
      add(p.name, d.k, d.p[0], d.p[1], d.p[2], d.n); G.audio.tick();
      if (K[d.k] && !K[d.k].aim) { p.say = K[d.k].name; p.sayT = G.now; G.feed(p.name + ' · ' + K[d.k].name, 'info'); }
    }
    if (N.isHost) order(p.team, d.k, d.p[0], d.p[2], d.f ? (d.f[0] === 'p' ? (+d.f.slice(1) === N.id ? P : N.peers[+d.f.slice(1)]) : G.bots[+d.f.slice(1)]) : null, p, null);
  };

  /* ── 봇의 대답 ── 말은 머리 위 표식의 말풍선과 소식 줄에 뜬다 */
  const later = [];                                           // 조금 뒤에 할 말 {b, s, t}
  const SAID = {
    go: ['간다', '그쪽으로 붙는다', '알겠다'], place: ['그리로 간다', '알겠다, 이동'], foe: ['봤다', '겨눴다', '내가 맡는다'], danger: ['조심할게', '알았다, 피한다'], loot: ['내가 챙긴다', '보러 간다'], crate: ['상자로 간다', '내가 먼저 살핀다'],
    car: ['차로 간다', '타러 가자'], door: ['문을 맡는다', '들어간다'], atk: ['밀어붙인다', '엄호한다, 가자'], hold: ['여기를 지킨다', '자리 잡았다'], follow: ['뒤를 따른다', '붙어 간다'], help: ['간다, 조금만 버텨', '금방 간다'], thanks: ['별말을', '서로 돕는 거지']
  };
  function say(b, s, wait) {
    if (!b || !b.alive) return;
    if (wait) { later.push({ b: b, s: s, t: G.now + wait }); return; }
    b.say = s; b.sayT = G.now;
    if (G.mate(b, P)) G.feed(b.name + ' · ' + s, 'info');
    if (N.isHost && N.live) N.send({ t: 'bsay', b: b.id, s: s });
  }
  G.sqSay = say;
  N.handlers.bsay = (d) => { const b = G.bots[d.b]; if (N.inMatch && b && G.mate(b, P)) { b.say = d.s; b.sayT = G.now; G.feed(b.name + ' · ' + d.s, 'info'); } };

  /* ── 봇의 행동 ── (봇을 굴리는 쪽에서) */
  const jobs = [];                                            // 가져다주기 {b, who, kind, n, t}
  const near = (team, x, z, ok) => { let r = null, rd = 1e9; for (const b of G.bots) { if (b.team !== team || !b.alive || b.down || b.drop || b.fall || (ok && !ok(b))) continue; const d = Math.hypot(b.x - x, b.z - z); if (d < rd) { rd = d; r = b; } } return r; };
  function send(b, x, z, sec) { b.ping = { x: x, z: z, t: G.now - 10 + (sec || 10) }; }      // botai.js는 핑을 찍은 뒤 10초 동안 그 자리를 지킨다: 시각을 옮겨 길이를 정한다
  /* 여럿을 한 점 둘레에 벌려 세운다(botai.js가 번호에 따라 옆으로 1.6 m 더 비킨다) */
  function spread(team, x, z, r, sec, skip) {
    let i = 0;
    for (const b of G.bots) {
      if (b.team !== team || !b.alive || b.down || b.drop || b === skip) continue;
      const a = i++ * 2.4 + 0.8, q = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r };
      G.pushOut(q, G.floorAt(q.x, q.z), 0.5);
      send(b, q.x, q.z, sec);
    }
  }
  /* 지금 든 총에 맞는 탄약의 물자 이름 */
  function ammoKind(who) {
    if (!G.AMMO) return 'ammo';
    const w = who === P ? P.weapons[P.cur] : who.weapon, W = G.WEAPONS[w], T = { small: 'amS', mid: 'amM', big: 'amB', shell: 'amH' };
    return (W && T[W.ammo]) || 'amM';
  }
  function spare(b, what) {                                   // 나눠 줄 것 [종류, 개수] 또는 null
    if (what === 'med') return b.bandages > 0 ? ['bandage', Math.min(2, b.bandages)] : b.meds > 0 ? ['med', 1] : null;
    if (G.now - (b.gaveT || -99) < 40) return null;
    if (b.res) { const r = b.res[b.weapon]; if (r !== undefined && r < 20) return null; }
    return ['ammo', 30];
  }
  function order(team, kind, x, z, foe, who, it) {
    if (!SQ.on || team < 0) return;
    const n0 = near(team, x, z), R = SAID[kind];
    if (!n0) return;
    const busy = n0.mode === 'fight' && n0.sees;
    if (kind === 'foe' || (kind === 'atk' && foe)) {
      G.sqFocusTeam(foe, team);
      if (foe) say(n0, G.pick(R) + (kind === 'foe' ? ', ' + Math.round(Math.hypot(px(foe) - n0.x, pz(foe) - n0.z)) + ' m' : ''), 0.6 + Math.random() * 0.4);
      return;
    }
    if (kind === 'thanks') { say(n0, G.pick(R), 0.7); return; }
    if (kind === 'ammo' || kind === 'med') {
      const b = near(team, x, z, (o) => o.mode !== 'fight' && !jobs.some((j) => j.b === o) && !!spare(o, kind)) || near(team, x, z, (o) => !jobs.some((j) => j.b === o) && !!spare(o, kind));
      if (!b) { say(n0, kind === 'med' ? '나도 치료할 게 없다' : '내 탄도 빠듯하다', 0.7); return; }
      const g = spare(b, kind);
      jobs.push({ b: b, who: who, kind: kind === 'ammo' ? ammoKind(who) : g[0], n: g[1], what: kind, t: G.now });
      say(b, kind === 'ammo' ? '탄약 가져간다' : g[0] === 'med' ? '구급상자 가져간다' : '붕대 가져간다', 0.6);
      return;
    }
    if (kind === 'follow') { for (const b of G.bots) if (b.team === team) { b.ping = null; b.path = null; b.folT = G.now; if (b.mode === 'fight' && !b.sees) { b.mode = 'roam'; b.target = null; } } say(n0, G.pick(R), 0.6); return; }
    if (kind === 'danger') { for (const b of G.bots) if (b.team === team && b.ping && Math.hypot(b.ping.x - x, b.ping.z - z) < 30) b.ping = null; say(n0, G.pick(R), 0.6); return; }
    if (busy && kind !== 'help') { say(n0, '교전 중이다, 정리하고 간다', 0.5); }
    else say(n0, G.pick(R || SAID.go), 0.6 + Math.random() * 0.4);
    if (kind === 'loot') { send(n0, x, z, 8); return; }        // 물자에는 가장 가까운 한 명만 간다
    if (kind === 'atk') {                                      // 그 근처의 적을 찾아 노리고, 없으면 그리로 밀고 간다
      let f = null, fd = 45;
      for (const b of G.bots) if (b.alive && b.team !== team && b.team !== -2 && !b.hide) { const d = Math.hypot(b.x - x, b.z - z); if (d < fd) { fd = d; f = b; } }
      if (f) G.sqFocusTeam(f, team);
      spread(team, x, z, 3.5, 16);
    } else if (kind === 'hold') spread(team, x, z, 3.2, 75);
    else if (kind === 'help') { spread(team, x, z, 2.2, 9); }
    else spread(team, x, z, kind === 'car' ? 2.6 : 1.4, 11);
  }
  G.sqOrder = order;
  let jobT = 0;
  /* 먼 핑(38 m 밖)으로 가는 봇에게 길을 알려 준다: 봇 스스로는 가까운 길만 찾아서 호수나 벼랑 앞에 멈춰 선다. 한 번에 한 명만 */
  function route() {
    for (const b of G.bots) {
      const p = b.ping;
      if (!p || b.path || !b.alive || b.down || b.ride || (b.mode === 'fight' && b.sees) || G.now - p.t >= 10 || G.now < (b.wayT || 0) || Math.hypot(p.x - b.x, p.z - b.z) < 38) continue;
      b.wayT = G.now + 1.5;
      const r = G.navPath && G.navPath(b.x, b.z, p.x, p.z);
      if (r && r.length) { b.path = r; b.pgx = p.x; b.pgz = p.z; b.detour = 0; }
      return;
    }
  }
  function work() {
    for (let i = later.length - 1; i >= 0; i--) if (G.now >= later[i].t) { const l = later.splice(i, 1)[0]; say(l.b, l.s); }
    if (G.puppet() || (jobT -= 1) > 0) return;
    jobT = 18;                                                // 1초에 서너 번이면 넉넉하다
    route();
    for (let i = jobs.length - 1; i >= 0; i--) {
      const j = jobs[i], b = j.b, w = j.who, x = px(w), z = pz(w), d = Math.hypot(b.x - x, b.z - z);
      if (!b.alive || b.down || !w.alive || G.now - j.t > 45 || G.now < j.t) { jobs.splice(i, 1); continue; }
      if (d > 3.6 || Math.abs(b.y - w.y) > 3) { send(b, x, z, 4); if (G.now - j.t > 25 && d > 40) { say(b, '길이 멀다, 나중에 준다'); jobs.splice(i, 1); } continue; }
      if (G.now - j.t < 1.6) continue;                          // '가져간다'고 말할 틈
      jobs.splice(i, 1); b.ping = null;
      const k = Math.max(0, d - 0.7) / (d || 1), q = { x: b.x + (x - b.x) * k, z: b.z + (z - b.z) * k };      // 받을 사람의 발치에 놓는다
      if (j.what === 'med') { if (j.kind === 'med') b.meds--; else b.bandages -= j.n; } else { b.gaveT = G.now; if (b.res && b.res[b.weapon] < 900) b.res[b.weapon] = Math.max(0, b.res[b.weapon] - j.n); }
      G.pushOut(q, b.y, 0.3);
      G.dropItem(j.kind, q.x, q.z, { n: j.n, y: G.standAt(q.x, q.z, b.y + 0.3) });
      say(b, j.what === 'med' ? '여기, 써라' : '탄약 받아라');
    }
    /* 누가 동료를 일으키는 동안 나머지는 그 둘레에 서서 바깥을 살핀다 */
    for (const x of G.bots) if (x.down && x.alive) cover(x);
    if (P.down && P.alive) cover(P);
    for (const o of G.others) if (o.down && o.alive) cover(o);
  }
  function cover(x) {
    const r = x.revBy;
    if (!r || G.now - (x.revAt || 0) > 0.6 || !SQ.on) return;
    let i = 0;
    for (const b of G.bots) {
      if (b === r || b.team !== x.team || !b.alive || b.down || b.drop || b.mode === 'fight' || jobs.some((j) => j.b === b)) continue;
      const a = Math.atan2(pz(x) - pz(r), px(x) - px(r)) + 1.2 + i++ * 2.1, q = { x: px(x) + Math.cos(a) * 4, z: pz(x) + Math.sin(a) * 4 };
      if (!G.navFree(q.x, q.z)) continue;
      send(b, q.x, q.z, 1.6);
      if (!(G.now - (b.covT || -99) < 14)) { b.covT = G.now; say(b, '엄호한다'); }
    }
  }
  G.sqTalkReset = function () { later.length = jobs.length = 0; pingT = -9; last = null; for (const b of G.bots) { b.say = ''; b.gaveT = -99; b.covT = -99; } for (const o of G.others) o.say = ''; };

  /* ── 표식 ── 모양이 뜻을 나른다: 마름모 이리로, 세모 적, 팔각 위험, 네모 물건, 깃발 지키기. 그림은 종류마다 한 번만 그리고, 이름표는 핑을 찍을 때 한 번만 그린다 */
  const pics = {}, marks = [];
  const colOf = (c) => (c === 'foe' ? G.pal().foe : c === 'down' ? G.pal().down : c);
  function pic(kind) {
    const key = kind + (G.opt.cvd ? 'c' : '');
    if (pics[key]) return pics[key];
    const D = K[kind], form = D.form || D.pic, c = document.createElement('canvas'), g = c.getContext('2d'), L = (a) => { g.beginPath(); for (let i = 0; i < a.length; i += 2) g[i ? 'lineTo' : 'moveTo'](a[i], a[i + 1]); };
    c.width = c.height = 128; g.translate(64, 62); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = colOf(D.col); g.strokeStyle = '#0c1418'; g.lineWidth = 8;
    if (form === 'tri') L([0, -50, 48, 36, -48, 36]); else if (form === 'dia') L([0, -50, 44, 0, 0, 50, -44, 0]); else if (form === 'box') { L([-40, -38, 40, -38, 40, 32, 10, 32, 0, 48, -10, 32, -40, 32]); }
    else if (form === 'oct') L([-18, -44, 18, -44, 44, -18, 44, 18, 18, 44, -18, 44, -44, 18, -44, -18]); else L([-34, -48, 40, -30, -18, -4, -18, 48, -34, 48]);
    g.closePath(); g.stroke(); g.fill();
    const dark = D.col[0] === '#' && D.col !== '#2f8fe8' ? true : D.col !== '#2f8fe8' && !!G.opt.cvd;
    g.strokeStyle = g.fillStyle = dark ? '#0c1418' : '#ffffff'; g.lineWidth = 9;
    const S = (a) => { L(a); g.stroke(); };
    if (kind === 'foe') { S([0, -16, 0, 9]); S([0, 24, 0, 25]); }
    else if (kind === 'danger') { S([0, -24, 0, 6]); S([0, 23, 0, 24]); }
    else if (kind === 'atk') { S([-14, 24, 0, 8, 14, 24]); S([-14, 4, 0, -12, 14, 4]); }
    else if (kind === 'loot') { g.lineWidth = 7; S([-24, -22, 24, -22, 24, 18, -24, 18, -24, -22]); S([-24, -6, 24, -6]); S([0, -6, 0, 4]); }
    else if (kind === 'crate') { g.lineWidth = 7; g.beginPath(); g.arc(0, -10, 24, Math.PI, 0); g.stroke(); S([-24, -10, 0, 8, 24, -10]); S([-9, 8, 9, 8, 9, 20, -9, 20, -9, 8]); }
    else if (kind === 'car') { g.lineWidth = 7; S([-28, 8, -28, -6, -14, -8, -6, -22, 14, -22, 22, -8, 28, -4, 28, 8, -28, 8]); for (const x of [-14, 15]) { g.beginPath(); g.arc(x, 11, 7, 0, 6.3); g.fill(); } }
    else if (kind === 'door') { g.lineWidth = 7; S([-16, 22, -16, -26, 16, -26, 16, 22]); g.beginPath(); g.arc(7, 0, 4, 0, 6.3); g.fill(); }
    else if (kind === 'ammo') { for (const x of [-15, 0, 15]) { L([x - 5, 18, x - 5, -8, x, -20, x + 5, -8, x + 5, 18]); g.fill(); } }
    else if (kind === 'med' || kind === 'help') G.plusMark(g, 0, 0, 22, dark ? '#0c1418' : '#ffffff', 'rgba(0,0,0,0)');
    else if (kind === 'follow') { for (const x of [-15, 8]) { g.beginPath(); g.arc(x, -10, 6.5, 0, 6.3); g.fill(); L([x - 8, 16, x - 6, 0, x + 6, 0, x + 8, 16]); g.closePath(); g.fill(); } g.lineWidth = 6; S([20, -6, 27, 2, 20, 10]); }      // 앞뒤로 선 두 사람
    else if (kind === 'thanks') { for (const x of [-12, 12]) { g.beginPath(); g.arc(x, -12, 5, 0, 6.3); g.fill(); } g.lineWidth = 7; g.beginPath(); g.arc(0, -4, 19, 0.35, 2.8); g.stroke(); }
    else if (kind !== 'hold') S([-14, -10, 0, 8, 14, -10]);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return (pics[key] = t);
  }
  G.initTalk = function () {
    const mat = (map) => new THREE.SpriteMaterial({ map: map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
    for (let i = 0; i < 4; i++) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 48;
      const tex = new THREE.CanvasTexture(c), a = new THREE.Sprite(mat(pic('go'))), b = new THREE.Sprite(mat(tex));
      tex.encoding = THREE.sRGBEncoding; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
      a.center.set(0.5, 0); b.center.set(0.5, 1.12); a.renderOrder = b.renderOrder = 42; a.visible = b.visible = false;
      G.scene.add(a); G.scene.add(b); marks.push({ a: a, b: b, g: c.getContext('2d'), tex: tex, q: null });
    }
  };
  function label(m, q) {
    const g = m.g, s = (q.name || K[q.kind].name) + (q.who === '나' ? '' : ' · ' + q.who);
    m.q = q; g.clearRect(0, 0, 256, 48); g.font = '800 27px ' + G.FB;
    const w = Math.min(248, g.measureText(s).width + 22);
    g.fillStyle = 'rgba(10,18,22,0.74)'; g.fillRect(128 - w / 2, 2, w, 44);
    g.fillStyle = '#eef3f1'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 128, 26, 236);
    m.tex.needsUpdate = true;
  }
  G.updateTalk = function () {
    const live = (SQ.on && G.state === 'play') || (G.state === 'room' && G.solo), L = SQ.pings;
    for (let i = L.length - 1; i >= 0; i--) if (!live || G.now - L[i].t > (L[i].life || LIFE) || (L[i].it && !L[i].it.alive)) L.splice(i, 1);      // 누가 집어 간 물자의 핑은 바로 사라진다
    for (let i = 0; i < marks.length; i++) {
      const q = L[i], m = marks[i];
      if (!q || !K[q.kind] || !K[q.kind].form) { m.a.visible = m.b.visible = false; if (!q) m.q = null; continue; }
      if (m.q !== q) { m.a.material.map = pic(q.kind); label(m, q); }
      const d = Math.hypot(q.x - P.hx, q.z - P.hz), k = Math.max(0.7, d / 12.5), left = (q.life || LIFE) - (G.now - q.t), pop = 1 + 0.35 * Math.max(0, 1 - (G.now - q.t) * 5), al = Math.min(1, left);
      m.a.material.opacity = m.b.material.opacity = al;
      m.a.position.set(q.x, q.y + 0.24 * k, q.z); m.b.position.copy(m.a.position);
      m.a.scale.set(0.66 * k * pop, 0.66 * k * pop, 1); m.b.scale.set(1.6 * k, 0.3 * k, 1); m.a.visible = m.b.visible = true;
    }
    if (SQ.on && G.simLive()) work();
  };

  /* ── 말판에 오르는 말 ── [종류, 이름, (쓰지 않음), 풀이]. 판은 wheel.js가 그린다: 핑 단추(V·가운데 단추·터치의 핑)를 누르고 있으면 뜨고, 짧게 누르면 가리킨 것에 맞는 핑이 된다 */
  G.SQ_TALK = [['foe', '적이 있다', 'u_foe', '가리킨 곳에 경고'], ['atk', '저기를 공격', 'u_atk', '가리킨 곳으로 밀고 간다'], ['follow', '따라와', 'u_follow', '하던 일을 멈추고 붙는다'], ['ammo', '탄약이 필요해', 'ammo', '동료가 나눠 준다'],
    ['thanks', '고마워', 'u_thanks', '분대에 인사'], ['med', '치료가 필요해', 'med', '동료가 나눠 준다'], ['hold', '여기를 지켜', 'u_flag', '자리를 잡고 지킨다'], ['danger', '위험하다', 'u_foe', '가리킨 곳을 피한다']];
  G.sqPic = pic;                                              // 종류마다의 그림(세계에 서는 표식과 같은 것)
  N.handlers.say = () => {};                                  // 예전 판이 보내던 말
})();
