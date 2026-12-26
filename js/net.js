/* 잿빛 고리 · net — 멀티플레이(1/4): 연결, 검사를 거치는 메시지 층, 시계와 연결 품질, 방장 넘기기, 총성 같은 짧은 소식.
   내 캐릭터는 각자 움직이고, 봇·재 폭풍·물자는 방장(판을 시작한 사람)이 굴려서 나눠 준다. 서버(dev/relay.py)는 전하기만 한다.
   live: 서버에서 판이 진행 중 / inMatch: 내가 그 판에 들어가 있음 / 대기실(room)에 있는 사람끼리는 판과 따로 서로 보인다.
   보내기 G.netOut(종류, 값들), 받기 G.netOn(종류, (d, p) => …), 모양 정하기 G.netType(종류, { 이름: '모양' }, { host: 방장만 }).
   나머지: net2 다른 사람과 봇의 움직임, net3 판 시작·합류·방장의 일, net4 피해·처치·끊김과 복귀·방 코드 */
(function () {
  'use strict';
  const G = window.G, P = G.player, VER = 3, LIMIT = [60000, 240000];
  const N = (G.net = { VER: VER, rv: 0, on: false, id: 0, host: 0, isHost: false, live: false, inMatch: false, party: 0, wantJoin: false, peers: {}, ws: null, name: '', room: '',
    items: null, botInfo: null, acc: 0, deadSent: false, onChange: null, re: null, box: [], note: '', key: '', hseq: 0, hbT: 0, lastUp: 0, bad: {},
    io: { inB: 0, outB: 0, inN: 0, outN: 0, by: {} }, q: { ping: 0, loss: 0, jit: 0, bars: 0, kbIn: 0, kbOut: 0, text: '' } });
  const H = (N.handlers = {}), L = {}, T = {}, r2 = (N.r2 = (v) => Math.round(v * 100) / 100);
  G.others = [];                                            // 다른 플레이어(봇의 표적, 명중 판정 대상)

  /* 지금 시각(초). 화면이 멈춰 있어도 흐른다. 시험할 때 프레임을 손으로 넘기면(dbg.js) G.now가 진짜 시계와 어긋나니 그쪽을 따른다 */
  const perf = () => performance.now() / 1000;
  N.virtual = () => !!window.step && Math.abs((G.now || 0) - perf()) > 2 && G.now > 0 && N.lastUp > 0 && perf() - N.lastUp < 2;
  const clock = (N.clock = () => (N.virtual() ? G.now : perf()));

  /* ---- 검사 ---- 받은 것은 모두 여기를 거친다. 한 사람의 화면이 고장 나도(엉뚱한 종류, 숫자가 아닌 숫자, 너무 큰 것) 남에게 번지지 않는다.
     모양: 'n:작은값:큰값' 수, 'i:…' 정수, 's:길이' 글, 'p' 자리 [x, y, z], 'v:개수:최소' 수의 목록, 'w:줄수:칸수' 수의 목록들의 목록, 't:개수' 짧은 글의 목록, 'a:개수' 목록, 'l:개수' 꼴이 바뀔 수 있는 큰 목록, 'o' 묶음, 'any'. 끝에 ?가 있으면 없어도 된다 */
  /* 물자 목록처럼 꼴이 바뀔 수 있는 큰 목록('l:개수'): 목록 하나이거나, 목록들을 담은 묶음 */
  const listy = (v, max) => { if (Array.isArray(v)) return v.length <= max; if (!v || typeof v !== 'object') return false; for (const k in v) if (Array.isArray(v[k])) return v[k].length <= max; return false; };
  function parse(s) {
    const opt = s.slice(-1) === '?', q = (opt ? s.slice(0, -1) : s).split(':');
    return { k: q[0], opt: opt, lo: q[1] === undefined ? undefined : +q[1], hi: q[2] === undefined ? undefined : +q[2] };
  }
  G.netType = function (t, shape, o) { const f = {}; for (const k in shape) f[k] = parse(shape[k]); T[t] = Object.assign({ f: f }, o); };
  const num = (v) => typeof v === 'number' && v - v === 0;
  const nums = (v, max, min) => { if (!Array.isArray(v) || v.length > max || v.length < (min || 0)) return false; for (let i = 0; i < v.length; i++) if (!num(v[i]) || v[i] > 1e7 || v[i] < -1e7) return false; return true; };
  function fits(S, d) {
    for (const k in S.f) {
      const q = S.f[k], v = d[k];
      if (v === undefined || v === null) { if (q.opt) { if (v === null) delete d[k]; continue; } return k; }
      if (q.k === 'n' || q.k === 'i') { if (!num(v) || (q.k === 'i' && v % 1 !== 0) || (q.lo !== undefined && v < q.lo) || (q.hi !== undefined && v > q.hi)) return k; }
      else if (q.k === 's') { if (typeof v !== 'string' || v.length > (q.lo || 64)) return k; }
      else if (q.k === 'p') { if (!Array.isArray(v) || v.length !== 3 || !v.every((e) => num(e) && Math.abs(e) < 6000)) return k; }
      else if (q.k === 'a') { if (!Array.isArray(v) || v.length > (q.lo || 64)) return k; }
      else if (q.k === 'v') { if (!nums(v, q.lo || 64, q.hi)) return k; }
      else if (q.k === 'w') { if (!Array.isArray(v) || v.length > (q.lo || 128)) return k; for (let i = 0; i < v.length; i++) if (!nums(v[i], 16, q.hi || 1)) return k; }
      else if (q.k === 't') { if (!Array.isArray(v) || v.length > (q.lo || 16)) return k; for (let i = 0; i < v.length; i++) if (typeof v[i] !== 'string' || v[i].length > 24) return k; }
      else if (q.k === 'l') { if (!listy(v, q.lo)) return k; }
      else if (q.k === 'o' && (typeof v !== 'object' || Array.isArray(v))) return k;
    }
    return '';
  }
  /* 깊이·크기·숫자를 훑는다. 이상하면 false */
  let budget = 0;
  function clean(v, deep) {
    if (typeof v === 'number') return v - v === 0;
    if (typeof v === 'string') return v.length < 40000;
    if (v === null || typeof v !== 'object') return true;
    if (deep > 7) return false;
    if (Array.isArray(v)) { if ((budget -= v.length) < 0) return false; for (let i = 0; i < v.length; i++) if (!clean(v[i], deep + 1)) return false; return true; }
    for (const k in v) { if (--budget < 0 || k === '__proto__' || k === 'constructor') return false; if (!clean(v[k], deep + 1)) return false; }
    return true;
  }
  function bad(t, why, p) {
    const k = t + '/' + why;
    N.bad[k] = (N.bad[k] || 0) + 1;
    if (N.bad[k] === 1 && window.console) console.warn('net: 버린 메시지 ' + k + (p ? ' (' + p.name + ')' : ''));
  }
  G.netOn = function (t, fn) { (L[t] = L[t] || []).push(fn); return fn; };
  N.listens = (t) => !!H[t] || !!L[t];

  /* 자주 오는 글은 짧게 줄여 싣는다(net2.js가 채운다): squeeze[종류](보낼 것) → 줄인 것, 받는 쪽은 stretch[종류](받은 것) */
  const squeeze = (N.squeeze = {}), stretch = (N.stretch = {});
  /* 보내기 직전에 고치거나(돌려준 것을 보낸다) 막는다(null). 다른 파일이 보내는 메시지에 빠진 것을 채울 때 쓴다 */
  const fix = (N.fix = {});
  const parts = {};
  let partNo = 0;

  function receive(text) {
    let d;
    N.io.inB += text.length; N.io.inN++;
    try { d = JSON.parse(text); } catch (e) { bad('?', 'json'); return; }
    if (!d || typeof d !== 'object' || typeof d.t !== 'string') return;
    const by = N.io.by; by[d.t] = (by[d.t] || 0) + text.length;
    if (d.t === 'S') { if (N.onStates) N.onStates(d); return; }
    if (d.t === 'part') {                                      // 큰 것을 나눠 받은 조각
      if (!num(d.i) || !num(d.n) || d.n > 40 || typeof d.s !== 'string') return;
      const k = d.id + ':' + d.k, q = parts[k] || (parts[k] = []), keys = Object.keys(parts);
      if (keys.length > 6) delete parts[keys[0]];               // 끝까지 오지 않은 조각은 쌓아 두지 않는다
      if (d.i < 0 || d.i >= d.n) return;
      q[d.i | 0] = d.s;
      if (d.i === d.n - 1) { delete parts[k]; if (q.length === d.n) { let e; try { e = JSON.parse(q.join('')); } catch (x) { return; } if (e && typeof e === 'object' && e.t !== 'part') { e.id = d.id; receive(JSON.stringify(e)); } } }
      return;
    }
    const p = N.peers[d.for !== undefined && d.id === N.host && d.t !== 'hit' && d.t !== 'rev' ? d.for : d.id], S = T[d.t];      // for: 방장이 끊긴 사람을 대신해 보낸 것
    if (d.for !== undefined && d.id !== N.host && d.t !== 'hit' && d.t !== 'rev') { bad(d.t, 'for', p); return; }      // 남의 몸에 대한 판정은 방장만 내린다
    if (p && d.t !== 's' && d.id !== N.host) {                 // 고장 난 화면이 소식을 쏟아 내도 우리 화면은 멀쩡해야 한다: 한 사람에게서 1초에 90개까지(몰아서 200개)
      const t = clock(); p.tok = Math.min(200, (p.tok === undefined ? 200 : p.tok) + (t - (p.tokT || t)) * 90); p.tokT = t;
      if (p.tok < 1) { bad(d.t, 'flood', p); return; }
      p.tok--;
    }
    budget = d.id === N.host ? 90000 : 30000;                  // 방장이 보내는 판 전체(물자 수천 개)는 크다
    if (!clean(d, 0)) { bad(d.t, 'clean', p); return; }
    if (stretch[d.t] && !stretch[d.t](d)) { bad(d.t, 'pack', p); return; }
    if (S) {
      const w = fits(S, d);
      if (w) { bad(d.t, w, p); return; }
      if (S.host && d.id !== N.host) { bad(d.t, 'host', p); return; }      // 방장만 할 수 있는 말: 넘겨준 방장이 늦게 보낸 것도 여기서 걸러진다
    }
    if (p && p.old && d.t !== 'hi' && d.t !== 'name') return;     // 판이 다른 사람과는 섞이지 않는다
    if (d.id === N.host && d.t !== 'rt') N.hbT = clock();
    try {
      if (H[d.t]) H[d.t](d, p);
      const l = L[d.t];
      if (l) for (let i = 0; i < l.length; i++) l[i](d, p);
    } catch (e) { bad(d.t, 'error', p); if (window.console) console.error(e); }
  }
  N.receive = receive;

  /* ---- 보내기 ---- 끊긴 동안(net4.js가 60초까지 다시 붙어 본다) 생긴 일 가운데 잊으면 안 되는 것은 모아 두었다가 보낸다 */
  const KEEPS = (N.KEEPS = { pick: 1, drop: 1, copen: 1, glass: 1, bk: 1, lamp: 1, door: 1, vault: 1, flare: 1, fuel: 1, lit: 1, back: 1, left: 1, dead: 1, npop: 1, rev: 1, brev: 1 });
  function put(s) { N.io.outB += s.length; N.io.outN++; if (N.ws && N.ws.readyState === 1) (N.wire || wire)(s); }
  const wire = (s) => N.ws.send(s);
  N.send = function (obj) {
    if (!obj || typeof obj.t !== 'string') return false;
    if (!N.on) { if (N.re && KEEPS[obj.t] && N.box.length < 400) N.box.push(obj); return false; }
    if (fix[obj.t]) { obj = fix[obj.t](obj); if (!obj) return false; }
    if (obj.t !== 's' && obj.t !== 'B') { budget = 90000; if (!clean(obj, 0)) { bad(obj.t, 'out'); return false; } }
    if (squeeze[obj.t]) obj = squeeze[obj.t](obj);
    const s = JSON.stringify(obj), max = LIMIT[N.rv ? 1 : 0];
    if (s.length * (N.rv ? 1 : 1.4) < max) { put(s); return true; }
    const k = ++partNo, n = Math.ceil(s.length / 15000);         // 예전 중계 서버는 64 KB가 넘으면 접속을 끊는다: 나눠 보낸다
    for (let i = 0; i < n; i++) { const m = { t: 'part', k: k, i: i, n: n, s: s.slice(i * 15000, (i + 1) * 15000) }; if (obj.to) m.to = obj.to; put(JSON.stringify(m)); }
    return true;
  };
  G.netOut = (t, data) => N.send(Object.assign({}, data, { t: t }));

  /* ---- 사람 목록 ---- */
  function changed() {
    G.others = Object.keys(N.peers).map((k) => N.peers[k]).filter((p) => !p.old);
    N.isHost = N.host === N.id && (N.on || !!N.re);
    if (N.onChange) N.onChange();
  }
  N.changed = changed;
  /* 차림 번호들: 0~255의 정수 스물네 개까지. 모르는 뒤쪽 번호도 그대로 지닌다(그림을 만드는 쪽이 알아서 읽는다) */
  const lookIn = (l) => (Array.isArray(l) && l.length <= 24 && l.every((v) => num(v) && v >= 0 && v <= 255) ? l.map((v) => v | 0) : null);
  function addPeer(d) {
    if (!num(d.id) || !d.id || N.peers[d.id]) return;
    const p = (N.peers[d.id] = G.makeRemote(d.id, String(d.name || '플레이어').slice(0, 16), lookIn(d.look)));
    p.lv = num(d.lv) ? d.lv : 1; p.v = d.v; p.since = clock(); p.old = d.v !== undefined && d.v !== VER; p.away = d.away ? clock() : 0;
    changed();
  }
  function dropPeer(id) { const p = N.peers[id]; if (p) { G.freeRemote(p); delete N.peers[id]; changed(); } }
  N.addPeer = addPeer; N.dropPeer = dropPeer;
  /* 내 이름·차림새·레벨을 알린다 */
  N.hello = function () { N.send({ t: 'name', name: N.name, look: G.profile.look, lv: G.levelOf(G.profile.st.xp).lv }); };

  /* ---- 연결 ---- 페이지를 내보낸 서버에 /ws가 있으면 붙는다. 없으면(정적 파일만 올린 곳) 혼자 하기 그대로 */
  const later = (fn) => setTimeout(fn, 0);
  N.connect = function () {
    if (N.ws || !/^https?:$/.test(location.protocol)) return;
    let ws;
    try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + (location.pathname.match(/^\/w\/[a-z0-9]+/) || [''])[0] + '/ws'); } catch (e) { return; }
    N.ws = ws; N.rv = 0;
    const slow = setTimeout(() => { if (N.ws !== ws || N.on) return; try { ws.close(); } catch (e) { /* 이미 닫힘 */ } if (N.ws === ws) lost(); }, 6000);      // 6초 안에 인사를 못 받으면 닫혔다는 소식을 기다리지 않고 다시 붙는다
    ws.onmessage = (ev) => { if (N.ws === ws && typeof ev.data === 'string') (N.unwire || receive)(ev.data); };
    ws.onclose = () => { clearTimeout(slow); if (N.ws === ws) lost(); };
    ws.onerror = () => {};
  };
  function lost() {
    const was = N.on;
    N.on = false; N.ws = null; N.q.ping = 0; N.q.bars = 0;
    if (was && N.dropped && N.dropped()) { later(changed); setTimeout(() => N.connect(), 150); return; }      // 판 도중: 60초 동안 자리를 지키며 다시 붙는다(net4.js)
    if (!N.re) {
      N.live = false; N.inMatch = false; N.wantJoin = false;
      for (const id of Object.keys(N.peers)) dropPeer(+id);
      changed();
      if (was) G.feed('멀티플레이 서버와 연결이 끊겼다', 'zone');
      if (was && G.state === 'room' && !G.solo) G.toTitle();
    }
    setTimeout(() => N.connect(), N.re ? 700 : 3000);                  // 끊기면 3초마다(판 도중이면 더 자주) 다시 붙어 본다
  }
  N.lost = lost;

  /* 새 중계 서버의 첫마디. 열쇠(다시 붙을 때 내 자리를 찾는다)와 들어갈 방을 알려 준다 */
  H.rv = (d) => { N.rv = d.v | 0; const m = JSON.stringify({ t: 'hi', v: VER, key: N.key, room: N.room }); put(m); };
  H.welcome = (d) => {
    const keep = {};
    if (!num(d.id) || !Array.isArray(d.peers)) return;
    for (const p of d.peers) keep[p.id] = 1;
    for (const id of Object.keys(N.peers)) if (!keep[id] || +id === d.id) dropPeer(+id);
    const wasHost = N.host === N.id && N.id > 0, oldId = N.id;
    N.on = true; N.id = d.id; N.host = d.host; N.rv = d.rv | 0; N.room = N.rv ? d.room || '' : ''; N.hbT = clock(); N.hseq++;
    for (const p of d.peers) { if (N.peers[p.id]) N.peers[p.id].away = p.away ? clock() : 0; else addPeer(p); }
    if (!N.re && d.live !== undefined) N.live = !!d.live;
    if (N.rv) N.note = '';                                      // 버전이 다른 사람이 정말 있으면 서버가 다시 알린다
    N.hello();
    if (!N.rv) N.send({ t: 'hi', v: VER });                      // 예전 중계 서버: 판 번호를 서로 직접 알린다
    changed();
    if (N.back) N.back(d, wasHost, oldId);
  };
  H.join = (d) => { addPeer(d); if (!N.rv) { N.send({ t: 'hi', v: VER, to: d.id }); if (N.isHost && N.live) N.send({ t: 'live', to: d.id }); } };
  H.live = (d) => { if (d.id === N.host && !N.inMatch) { N.live = true; changed(); } };
  /* 판 번호가 다른 사람: 한 판에 넣지 않고, 새로고침하라고 알려 준다 */
  const OLD = '버전이 다른 게임을 켠 사람이 있어요. 모두 페이지를 새로고침하면 함께 할 수 있습니다.';
  function mark(p, v) { p.v = v; const o = v !== VER; if (o !== p.old) { p.old = o; if (o) { N.note = OLD; G.feed(p.name + ' · 게임 버전이 다르다. 페이지를 새로고침해야 한다', 'zone'); } changed(); } }
  H.hi = (d, p) => { if (p && num(d.v)) mark(p, d.v); };
  H.ver = (d) => { if (d.n > 0) { N.note = OLD; G.feed('게임 버전이 다른 사람이 ' + (d.n | 0) + '명 있다 · 페이지를 새로고침하면 만난다', 'zone'); } else N.note = ''; changed(); };
  H.leave = (d) => {
    const p = N.peers[d.id];
    if (!p) return;
    const team = p.team, fell = p.alive && N.live;
    if (fell && N.inMatch) G.feed(p.name + ' 나감', 'info');
    if (fell && N.onGone) N.onGone(p);                         // 방장은 그 사람이 지녔던 것을 그 자리에 남긴다(net4.js)
    dropPeer(d.id);
    if (N.live) G.sqWipe(team);                                // 분대의 마지막 서 있던 사람이 나갔으면 그 분대는 끝난다
    G.checkWin();
  };
  H.name = (d, p) => {
    if (!p) return;
    p.name = d.name; p.lv = d.lv || 1;
    const lk = lookIn(d.look);
    if (lk && lk.join() !== p.lookSig) G.relook(p, lk);
    G.retag(p); changed();
  };
  let fullT = -99;
  H.full = () => { if (perf() - fullT > 60) { fullT = perf(); G.feed('서버가 가득 찼다 · 자리가 나면 저절로 붙는다', 'zone'); } };

  /* ---- 방장 ---- 바뀌었다. 내가 맡았으면: 출격을 지휘하려고 달라고 한 것이면 판을 시작하고, 판 안에 있으면 봇을 이어받고, 판 밖이면 판에 있는 사람에게 넘긴다 */
  H.host = (d) => {
    const was = N.isHost;
    if (!num(d.id)) return;
    N.host = d.id; N.hseq++; N.hbT = clock(); changed();
    if (G.room.claim && N.isHost) { G.room.claim = false; G.hostStart(); return; }
    if (was && !N.isHost && N.live) { if (N.inMatch) { if (G.yieldBots) G.yieldBots(); } else G.dropMatch(); }      // 판을 떠나 있던 내가 방장을 넘겼으면 굴리던 봇과 보급기를 치운다
    if (!N.isHost) { if (N.wantJoin && !N.inMatch && N.on) N.send({ t: 'want', to: N.host }); return; }      // 뛰어들겠다고 해 둔 사람은 새 방장에게 바로 다시 묻는다
    if (was || !N.live || !N.on) return;
    if (N.inMatch) G.adoptBots(); else N.hostless();
  };
  /* 판 안에 이어받을 사람이 있으면 넘기고, 돌아올 사람도 없으면(60초까지 기다린다) 판을 닫는다 */
  let hlT = 0;
  N.hostless = function () {
    const t0 = clock();
    clearInterval(hlT);
    const look = () => {
      if (!N.on || !N.isHost || !N.live || N.inMatch) { clearInterval(hlT); return; }
      if ((G.others.some((o) => o.alive && !o.room) || N.heirs(N.id).length) && clock() - t0 < 31) { N.send({ t: 'nohost' }); return; }
      clearInterval(hlT); N.live = false; N.send({ t: 'end' }); changed();
    };
    look(); if (N.isHost && N.live) hlT = setInterval(look, 1500);
  };
  /* 방장을 이어받을 차례: 살아서 뛰는 사람, 그다음 지켜보는 사람. 접속한 순서. 화면이 꺼진 사람과 끊긴 사람은 뺀다 */
  N.heirs = function (skip) {
    const now = clock(), l = [], fresh = (o) => o.buf.length && now - o.at < 1.6;
    if (N.inMatch && !document.hidden && N.id !== skip) l.push({ id: N.id, k: G.state === 'play' && P.alive ? 0 : 1 });
    for (const o of G.others) if (o.id !== skip && !o.room && !o.away && !o.hid && (o.alive ? fresh(o) : o.watch)) l.push({ id: o.id, k: o.alive ? 0 : 1 });
    return l.sort((a, b) => a.k - b.k || a.id - b.id).map((x) => x.id);
  };
  /* 내 차례만큼 기다렸다가 아무도 맡지 않았으면 내가 맡는다 */
  N.succeed = function (skip) {
    if (!N.on || !N.live || !N.inMatch || N.isHost || document.hidden) return;
    const k = N.heirs(skip).indexOf(N.id), seq = N.hseq;
    if (k >= 0) setTimeout(() => { if (N.on && N.live && N.inMatch && N.hseq === seq && !N.isHost && !document.hidden) N.send({ t: 'claim' }); }, k * 220);
  };
  H.nohost = (d) => { if (N.live && N.inMatch) N.succeed(d.id); };
  H.want = (d) => { if (N.isHost && N.live && d.id !== N.id) G.sendWorld(d.id, d); };      // 진행 중인 판에 뛰어들려는(또는 돌아온) 사람에게 지금 상태를 보낸다
  /* 나갔던 사람: left는 판을 떠나 개인 대기실로 갔다(불러도 돌아오지 않는다), in은 판에 새로 뛰어들었다(쓰러졌던 기록을 지운다) */
  H.left = (d, p) => { if (p) { p.left = true; p.watch = false; } };
  H.in = (d, p) => { if (!p) return; const again = p.left || p.out || p.exp > 0; p.out = p.left = p.watch = p.room = false; if (N.inMatch) G.feed(p.name + (again ? ' · 판에 돌아왔다' : ' · 판에 들어왔다'), 'info'); };
  H.start = (d) => G.netStart(d);
  H.end = (d) => {                                           // 판이 닫혔다(결과 화면은 그대로 둔다)
    if (d.id !== N.host) return;
    if (G.result && G.result.pending) G.finishMatch(false);   // 분대 결과를 기다리던 중이면 지금 순위로 낸다
    N.closeMatch(); changed();
  };
  N.closeMatch = function () {
    N.live = false; N.wantJoin = false; N.inMatch = false; N.re = null; N.box.length = 0; N.won = null;
    for (const p of G.others) { p.fell = p.out && !p.left; p.alive = p.down = p.watch = p.out = p.left = false; }      // fell: 판이 끝나는 순간 쓰러지던 사람(몸은 마저 눕는다, net2.js)
  };

  /* ---- 시계와 품질 ---- 1초마다 나에게 되돌아오는 글을 보내 왕복 시간을 잰다. 소켓은 잃은 조각을 다시 보내므로 손실은 '눈에 띄게 늦은 것'의 비율로 본다 */
  const RT = [], sent = [];
  let skew = 0, skewRtt = 1e9, pulseT = 0, ioT = 0, warnT = -99;
  H.rt = (d) => {
    if (!num(d.c)) return;
    const now = perf(), rtt = now - d.c / 1000, i = sent.indexOf(d.c);
    if (i < 0 || rtt < 0) return;
    sent.splice(i, 1);
    RT.push(rtt); if (RT.length > 12) RT.shift();
    if (num(d.s) && (rtt < skewRtt || (skewRtt += 0.0004) > 0.5)) { skewRtt = Math.min(rtt, skewRtt); skew = d.s / 1000 + rtt / 2 - now; }
    score();
  };
  function score() {
    if (!RT.length) return;
    const s = RT.slice().sort((a, b) => a - b), med = s[s.length >> 1], now = perf();
    let late = 0, dev = 0;
    for (const v of RT) { if (v > med + 0.15) late++; dev += Math.min(0.2, Math.abs(v - med)); }
    for (const c of sent) if (now - c / 1000 > Math.max(1, med + 0.4)) late++;
    const Q = N.q, stuck = sent.length && now - sent[0] / 1000 > 2.5;
    Q.ping = Math.round(med * 1000); Q.loss = Math.round((late / (RT.length + Math.max(0, sent.length - 1))) * 100); Q.jit = Math.round((dev / RT.length) * 1000);
    Q.bars = !N.on || stuck ? 0 : Q.ping > 350 || Q.loss > 15 ? 1 : Q.ping > 180 || Q.loss > 6 ? 2 : Q.ping > 90 || Q.loss > 2 ? 3 : 4;
    Q.text = !N.on ? '끊김' : stuck ? '응답 없음' : Q.ping + ' ms' + (Q.loss > 0 ? ' · 손실 ' + Q.loss + '%' : '');
    if (N.inMatch && Q.bars === 1 && now - warnT > 45) { warnT = now; G.feed('연결이 불안정하다 · ' + Q.text, 'zone'); }
  }
  G.netQuality = () => N.q;                                    // { ping ms, loss %, jit ms, bars 0~4, kbIn, kbOut, text } HUD가 그린다
  G.netNow = () => (N.rv && skewRtt < 1e8 ? perf() + skew : perf());      // 모두에게 같은 시각(초): 서버 시계
  G.netStatus = function () {                                  // 한 줄 상태
    if (N.re) return '연결이 끊겼다 · 다시 붙는 중 ' + Math.max(0, Math.ceil((N.HOLD || 60) - (clock() - N.re.t))) + '초';
    if (!N.on) return '서버에 연결되지 않음';
    return (N.room ? '방 ' + N.room : '열린 방') + ' · ' + (G.others.length + 1) + '명' + (N.live ? ' · 경기 진행 중' : '') + (N.isHost && N.live ? ' · 내가 방장' : '') + ' · ' + N.q.text;
  };
  const old = { inB: 0, outB: 0, t: 0 };
  let deaf = 0, inN0 = 0;
  function pulse() {                                           // 1초에 한 번(화면이 가려져 있어도)
    const now = perf(), Q = N.q;
    if (now - ioT > 0.95) {
      const dt = now - ioT; ioT = now;
      Q.kbIn = Math.round((N.io.inB - old.inB) / dt / 102.4) / 10; Q.kbOut = Math.round((N.io.outB - old.outB) / dt / 102.4) / 10; old.inB = N.io.inB; old.outB = N.io.outB;
    }
    if (!N.on || now - pulseT < 0.95) return;
    pulseT = now;
    /* 신호가 끊긴 무선망은 소켓이 닫혔다고 알려 주지 않는다: 여섯 번 물어도 아무 소식이 없으면 스스로 끊고 다시 붙는다 */
    deaf = N.io.inN === inN0 ? deaf + 1 : 0; inN0 = N.io.inN;
    if (deaf >= 6 && N.ws) { const w = N.ws; deaf = 0; try { w.close(); } catch (e) { /* 이미 닫힘 */ } if (N.ws === w) lost(); return; }
    while (sent.length && now - sent[0] / 1000 > 8) sent.shift();
    const c = Math.round(now * 1000); sent.push(c); N.send({ t: 'rt', to: N.id, c: c }); score();
    if (!N.rv) for (const k in N.peers) { const p = N.peers[k]; if (p.v === undefined && clock() - p.since > 5) mark(p, 1); }      // 판 번호를 말하지 않는 화면은 예전 판이다
  }
  /* 화면(프레임)이 멈춰도 도는 시계. 1초 가까이 프레임이 없으면(창이 가려졌거나 헤드셋을 벗었다) 방장을 넘기고, 내 몸이 거기 서 있음을 계속 알린다 */
  let beat = 0;
  setInterval(() => {
    const t = perf(), held = beat && t - beat > 0.6 && !document.hidden;
    beat = t;
    pulse();
    if (!N.on || N.lastUp === 0 || N.virtual() || held) return;      // 이 시계도 함께 멈춰 있었다: 화면이 꺼진 것이 아니라 잠깐 멈칫한 것이다. 다음 번(0.25초 뒤)에도 프레임이 없을 때만 넘긴다
    const idle = t - N.lastUp > 0.75;
    if (idle && N.live && N.isHost && N.inMatch && !N.asleep && N.heirs(N.id).length) { N.send({ t: 'nohost' }); }
    N.asleep = idle;
    if (idle && N.sendState) N.sendState(true);
  }, 250);
  document.addEventListener('visibilitychange', () => {
    if (!N.on || N.virtual()) return;
    if (document.hidden) {
      if (N.sendState) N.sendState(true);
      if (N.isHost && N.live) { if (N.heirs(N.id).length) N.send({ t: 'nohost' }); else if (!N.inMatch) N.hostless(); }
    } else N.asleep = false;
  });

  /* ---- 메시지의 모양 ---- 여기 없는 종류는 크기와 숫자만 본다. host: 방장만 할 수 있는 말 */
  const ty = G.netType, HOST = { host: true };
  ty('name', { name: 's:24', look: 'a:24?', lv: 'i:1:99?' }); ty('leave', { id: 'i' }); ty('hi', { v: 'i:1:999' });
  ty('shot', { o: 'p', h: 'p', w: 's:16', q: 'n:0:1?' }); ty('bshot', { b: 'i:0:127', h: 'p', w: 's:16' }, HOST);
  ty('hit', { dmg: 'n:0:2000', z: 's:8?', w: 's:16?', d: 'n:0:3000?', n: 'i?', bn: 's:24?', bx: 'n?', bz: 'n?' });
  ty('bhit', { b: 'i:0:127', dmg: 'n:0:2000', z: 's:8?', w: 's:16?', d: 'n:0:3000?', n: 'i?' });
  ty('hres', { n: 'i', dmg: 'n:0:2000', k: 'i:0:2?', br: 's:4?' });
  ty('dead', { by: 's:24?', byId: 'i?', w: 's:16?', z: 's:8?', as: 'a:16?', left: 'i:0:1?' }); ty('bdead', { b: 'i:0:127', n: 's:24', by: 's:24?', byId: 'i?', w: 's:16?', as: 'a:16?' }, HOST);
  ty('down', { by: 's:24?', byId: 'i?' }); ty('bdown', { b: 'i:0:127', n: 's:24', by: 's:24?', byId: 'i?' }, HOST);
  ty('rev', { bn: 's:24?' }); ty('brev', { b: 'i:0:127' }); ty('focus', { k: 'i:0:1', i: 'i' });
  ty('ping', { k: 's:8', p: 'p', f: 's:8?', n: 's:24?' }); ty('say', { k: 's:8' }); ty('count', { s: 'n:0:30' });
  ty('pick', { i: 'n', k: 'i:0:40?', n: 'n:0:999?' }); ty('drop', { k: 's:16', x: 'n:-3000:3000', z: 'n:-3000:3000', e: 'o' });
  ty('glass', { i: 'i:0:20000' }); ty('nade', { o: 'p', v: 'p', k: 's:8?', f: 'n:0:30?', n: 'i?' }); ty('npop', { o: 'p', n: 'i' });
  ty('air', { i: 'i:0:31', x: 'n:-3000:3000', z: 'n:-3000:3000', a: 'n' }, HOST); ty('copen', { i: 'i:0:31' });
  ty('bar', { x: 'n:-3000:3000', z: 'n:-3000:3000', r: 'n:0:600', n: 'n:0:400' }, HOST);
  ty('z', { a: 'v:20:14' }, HOST); ty('bg', { a: 'a:128' }, HOST); ty('bgear', { b: 'i:0:127', w: 's:16', v: 'i:0:3?', h: 'i:0:3?' }, HOST); ty('bv', { a: 'a:64' }, HOST);
  ty('start', { bots: 'a:128', items: 'l:60000', tm: 'o?', late: 'i:0:1?', pl: 'a:128?', vs: 'a:128?', z: 'v:20:14?', mt: 'n:0:100000?' }, HOST); ty('flight', { p: 'v:12:4', s: 'n?', e: 'n:0:9999?' }, HOST); ty('won', { n: 't:16', tm: 'i?' }); ty('rk', { r: 'i:1:128', n: 'i:1:128' }, HOST);
  ty('hold', { w: 's:16' }); ty('eq', { w: 's:16?', w2: 's:16?', vl: 'i:0:3?', hl: 'i:0:3?', va: 'n:0:999?', ha: 'n:0:999?' }); ty('pin', { x: 'n:-3000:3000?', z: 'n:-3000:3000?', k: 's:4?', q: 'n:0:9999?' }); ty('emo', { k: 's:16' });
  /* 다른 묶음(차, 경기 방식, 갑판, 다시 보기)이 주고받는 말. 스스로 G.netType으로 모양을 정한 묶음은 그쪽 것이 이 줄들을 갈아 치운다 */
  ty('vh', { d: 'v:3:3?', b: 'i:0:127?', h: 'i:0:127?', p: 'v:3:3?', s: 'w:128:4?', m: 'w:128:6?', w: 'w:128:8?', u: 'v:8:8?' }); ty('axe', { q: 'i:0:1?' });
  ty('bback', { b: 'i:0:127', x: 'n:-3000:3000', z: 'n:-3000:3000' }, HOST); ty('bst', { l: 'w:128:5' }, HOST); ty('bsay', { b: 'i:0:127', s: 's:80' }, HOST); ty('mst', { k: 'i:0:999', a: 'i:0:999', d: 'n:0:1000000' });
  ty('ast', { v: 's:8', w: 't:48' }); ty('lit', { i: 'i:0:400', m: 'i:-2:400', w: 's:8', b: 's:8?' }); ty('kinfo', { hp: 'n:-999:999', ar: 'n:0:999', w: 's:16?', a: 't:8?' }); ty('rm', { m: 's:16?', q: 'n:0:99?', f: 'n:-1:99?', v: 'n:-1:99?' });
  ty('vp', { x: 'n:-6000:6000', z: 'n:-6000:6000' }); ty('px', { hp: 'n:-999:200', ar: 'n:0:999', hm: 'n:0:999', vl: 'i:0:3', hl: 'i:0:3' }); ty('seat', { o: 'i:0:4096', k: 'n:0:999', tm: 'i:-2:4096' }); ty('inv', { l: 'a:60' });

  /* ---- 짧은 소식 ---- */
  const here = (N.here = (p) => p && !G.solo && (G.state === 'room' ? p.room : N.inMatch && !p.room));   // 그 사람이 지금 나와 같은 곳(대기실 또는 판)에 있는가
  H.glass = (d) => { if (N.inMatch && G.breakPane) G.breakPane(d.i, true); };      // 남이 깬 창유리
  /* 다른 사람이 쏜 총: 궤적과 소리. 보이는 몸은 조금 늦은 모습이라, 그 몸이 쏜 순간에 이르렀을 때 그 총구에서 그린다(net2.js가 때를 맞춰 부른다) */
  H.shot = (d, p) => { if (!here(p)) return; if (d.ts !== undefined && N.soon) N.soon(p, d); else N.showShot(p, d); };
  N.showShot = function (p, d) {
    if (!here(p)) return;
    let x = d.o[0], y = d.o[1], z = d.o[2];
    const dx = p.x - x, dz = p.z - z;
    if (dx * dx + dz * dz > 1.4 || Math.abs(p.hy - y) > 0.9) {      // 총구가 보이는 몸과 떨어져 있으면 보이는 몸의 총구로 옮긴다
      const l = Math.hypot(d.h[0] - p.x, d.h[2] - p.z) || 1;
      x = p.x + ((d.h[0] - p.x) / l) * 0.8; z = p.z + ((d.h[2] - p.z) / l) * 0.8; y = p.hy - 0.12;
    }
    const r = Math.hypot(x - P.hx, z - P.hz), q = d.q > 0 && d.q < 1 ? d.q : 1;      // 소음기를 단 총은 그만큼 멀리서 난 것처럼 작게 들린다
    if (G.WEAPONS[d.w]) p.weapon = d.w;                       // 쏜 총으로 그 사람이 든 총을 바꿔 보여 준다
    p.shotT = G.now;
    if (p.av && p.g.visible) G.kickAvatar(p.av);
    if (r < 900) G.audio.shot(d.w, r / q, G.panTo(x, z));
    if (r > 420 && Math.hypot(d.h[0] - P.hx, d.h[2] - P.hz) > 200) return;      // 멀리서 저희끼리 쏘는 것은 소리만
    G.tracer(x, y, z, d.h[0], d.h[1], d.h[2], G.mate(p, P) ? 0x9fd0ff : 0);      // 분대원이 쏜 탄 궤적은 푸르스름하다
    if (r < 160 && q === 1) G.botFlash(x, y, z);              // 총구 불꽃(소음기를 달면 거의 안 보인다)
    G.pings.push({ x: x, z: z, t: G.now, m: G.mate(p, P), q: q });
    if (Math.hypot(d.h[0] - P.hx, d.h[2] - P.hz) < 120) {      // 땅에 맞은 탄은 흙먼지, 바다에 맞은 탄은 물보라
      if (d.h[1] < 0.05) G.splash(d.h[0], d.h[2]); else if (Math.abs(d.h[1] - G.heightAt(d.h[0], d.h[2])) < 0.3) G.impact(d.h[0], d.h[1], d.h[2]);
    }
  };
  H.bshot = (d) => {                                         // 봇이 쏜 총
    const b = G.bots[d.b];
    if (!b || !N.inMatch) return;
    if (d.ts !== undefined && N.soonBot) N.soonBot(b, d); else N.showBotShot(b, d);
  };
  N.showBotShot = function (b, d) {
    const r = Math.hypot(b.x - P.hx, b.z - P.hz), q = b.quiet > 0 && b.quiet < 1 ? b.quiet : 1, y = b.y + (b.prone ? 0.35 : b.crouch ? 1.0 : 1.45);
    if (b.av && b.g.visible) G.kickAvatar(b.av);
    G.audio.shot(d.w, r / q, G.panTo(b.x, b.z));
    if (r > 420 && Math.hypot(d.h[0] - P.hx, d.h[2] - P.hz) > 200) return;
    G.tracer(b.x, y, b.z, d.h[0], d.h[1], d.h[2], G.mate(b, P) ? 0x9fd0ff : 0xffc27a);
    if (q === 1) G.botFlash(b.x + Math.sin(b.yaw) * 0.95, y, b.z + Math.cos(b.yaw) * 0.95);
    G.pings.push({ x: b.x, z: b.z, t: G.now, m: G.mate(b, P), q: q });
  };
  /* 봇·구역을 방장에게서 받아 쓰는 쪽인가(끊겨서 다시 붙는 동안에도 그대로 둔다) */
  G.puppet = () => N.live && N.inMatch && !N.isHost && (N.on || !!N.re);
  /* 판이 굴러가는가: 내가 뛰는 중이거나, 여럿이 하는 판에 들어가 있거나(쓰러진 뒤에도), 내가 그 판의 방장이거나, 관전 중 */
  G.simLive = () => G.state === 'play' || ((N.on || N.re) && N.live && (N.inMatch || N.isHost)) || !!G.spec || !!(G.result && G.result.pending && G.state === 'over');
  /* 내가 하는 일을 남에게 알려야 하는가: 판 안에서(pick·drop), 또는 대기실에서(shot) */
  N.inGame = () => (N.on || !!N.re) && N.live && N.inMatch;
  N.sharing = () => (N.on || !!N.re) && !G.solo && (G.state === 'room' || (N.live && N.inMatch));
})();
