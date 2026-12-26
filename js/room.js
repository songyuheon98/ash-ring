/* 잿빛 고리 · room — 비행선 갑판: 여럿이 모이는 출격 대기실과 혼자 쓰는 훈련장.
   방식은 지휘자(가장 먼저 온 사람)가 고른다. 번호 칸에 올라서면 같은 번호끼리 한 분대가 되고, 번개전의 지역은 큰 판의 이름을 쏘아 투표한다. 빈자리는 봇이 채운다 */
(function () {
  'use strict';
  const G = window.G, S = G.SHIP, P = G.player, N = G.net, $ = (id) => document.getElementById(id);
  const R = (G.room = { ready: false, count: 0, countN: 0, claim: false, sig: '', t: 0, pick: 0, vote: -1, picks: {} });     // pick 내가 선 번호 칸(0 자동), vote 내가 고른 지역(-1 아무 데나), picks {접속 번호: 칸}
  const ALL = ['rifle', 'sniper', 'burst', 'smg', 'pdw', 'lmg', 'shotgun', 'autoshot', 'dmr', 'pistol', 'revolver', 'axe'];      // 1번을 누르면 바로 다음 총인 저격총이 나온다(훈련 과정의 풍선)
  /* 훈련 과정: 훈련장에서 하나씩 해 보면 표시가 채워진다(처음 다 채우면 경험치를 준다). [표식, 할 일, PC 키]. 목록의 줄은 좁다: 키를 맨 앞에 적어 글이 길어도 무엇을 누르는지는 늘 보인다 */
  const TUT = [['move', '움직이기', '{fwd}{left}{back}{right}', '왼쪽 끌기'], ['board', '과녁 쓰러뜨리기', '{fire}', '발사'], ['ball', '저격총으로 풍선 터뜨리기', '{slot1}, {aim}', '무기 칸, 조준'], ['vault', '엄폐벽 짚고 넘기', '{jump}', '점프'],
    ['nade', '수류탄 던지기', '{throw}', '투척'], ['jet', '추진 배낭으로 날기', '{jump} 길게', '점프 길게'], ['slide', '달리다 미끄러지기', '{run}+{fwd} 중 {crouch}', '앉기'],
    ['rev', '쓰러진 동료 일으키기', '곁에서 {use} 길게', '곁에서 사용 길게'], ['ping', '분대 핑 찍기(길게: 말하기)', '{ping}', '핑']];
  const VRTXT = { slide: '양팔 벌려 활강하기', rev: '쓰러진 훈련 동료 곁에서 지도 든 손 그립 쥐고 있기', ping: 'Y를 길게 눌러 분대 핑 찍기' };
  const TOUCH = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
  const tutText = (t) => (G.inVR ? VRTXT[t[0]] || t[1] : '[' + (TOUCH ? t[3] : G.keyWords(t[2])) + '] ' + t[1]);

  /* 집결 원 둘레 아무 데나, 명단판(북쪽)을 보고 선다 */
  function spot() {
    const a = Math.random() * 6.283, r = 0.6 + Math.random() * 1.9;
    return [S.spawn[0] + Math.cos(a) * r, S.y, S.spawn[2] + Math.sin(a) * r, Math.PI];
  }
  /* 대기실에 있는 사람들(나 포함, 접속한 순서). 가장 먼저 온 사람이 출격을 지휘한다 */
  function members() {
    const list = [{ id: N.id, name: N.name || '나', me: true, ready: R.ready, lv: G.levelOf(G.profile.st.xp).lv, f: R.pick, v: R.vote }];
    for (const p of G.others) if (p.room && p.buf.length && G.now - p.buf[p.buf.length - 1].t < 3) list.push({ id: p.id, name: p.name, ready: p.ready, lv: p.lv || 1, f: (p.rm && p.rm.f) | 0, v: p.rm && p.rm.v >= 0 ? p.rm.v : -1 });
    return list.sort((a, b) => a.id - b.id);
  }

  /* ── 방식·번호 칸·지역 투표 ── 서로 'rm' {m 방식, q 분대 크기, f 칸, v 지역}으로 알린다(바뀔 때와 2초마다) */
  let told = '', toldT = 0;
  const lead = () => members()[0];
  /* 지금 갑판의 방식: 지휘자가 고른 것 */
  function rules() {
    const l = lead(), p = l.id === N.id ? null : N.peers[l.id], k = !p ? G.opt.mode : p.rm && G.MODES[p.rm.m] ? p.rm.m : p.sqPref ? 'squads' : 'solo', q = !p ? G.opt.quickSize : (p.rm && p.rm.q) || 2, M = G.MODES[k];
    return { key: k, size: k === 'quick' ? q : M.size, n: M.n, region: !!M.region, label: G.modeLabel(k, q), sub: G.modeSub(k, q) };
  }
  function tell(force) {
    if (G.solo || G.state !== 'room') return;
    const k = [G.opt.mode, G.opt.quickSize, R.pick, R.vote].join();
    if (!force && k === told && G.now - toldT < 2 && G.now >= toldT) return;
    told = k; toldT = G.now; N.send({ t: 'rm', m: G.opt.mode, q: G.opt.quickSize, f: R.pick, v: R.vote });
  }
  N.handlers.rm = (d, p) => { if (p) { p.rm = { m: d.m, q: d.q | 0, f: G.clamp(d.f | 0, 0, FIELDS), v: d.v === undefined ? -1 : d.v | 0 }; if (G.state === 'room') R.sig = ''; } };
  const tally = (m) => { const c = G.REGIONS.map(() => 0); for (const x of m) if (x.v >= 0 && x.v < c.length) c[x.v]++; return c; };
  G.roomVote = function (i) {                                  // 지역 투표: 번호를 비우면 다음 지역으로
    const n = G.REGIONS.length;
    if (G.state !== 'room' || G.solo || !n || !rules().region) return false;
    R.vote = i === undefined ? (R.vote + 2) % (n + 1) - 1 : R.vote === i ? -1 : i;
    G.audio.tick(); G.feed(R.vote < 0 ? '지역 투표 · 아무 데나' : '지역 투표 · ' + G.REGIONS[R.vote].name, 'pick'); R.sig = ''; tell(true); draw();
    return true;
  };

  /* 갑판 바닥의 번호 칸: 숫자와 모양이 저마다 다르고, 바닥에 채워진 점이 모인 사람 수다 */
  const FIELDS = 6, FX = [-5.4, -3.2, -1.05, 1.05, 3.2, 5.4], FZ = -6.4, FR = 0.92, HUE = ['#5cb4ff', '#ffd23f', '#ffffff', '#ff9a26', '#b9a2ff', '#7de0d0'];
  let deck = null, deckSig = '', standT = 0, standOn = 0;
  function shape(g, i, r) {
    g.beginPath();
    if (i === 0) g.arc(0, 0, r, 0, 6.2832);
    else { const n = [0, 4, 3, 5, 6, 4][i], o = i === 1 ? Math.PI / 4 : -Math.PI / 2, k = i === 2 ? 1.22 : i === 1 ? 1.14 : 1.05; for (let j = 0; j < n; j++) { const a = o + (j * Math.PI * 2) / n; g[j ? 'lineTo' : 'moveTo'](Math.cos(a) * r * k, Math.sin(a) * r * k + (i === 2 ? r * 0.18 : 0)); } g.closePath(); }
  }
  function fields(on, m, size) {
    if (!on) { if (deck) deck.visible = false; return; }
    if (!deck) {
      const c = document.createElement('canvas'), pos = [], uv = [], ix = [];
      c.width = 256 * 3; c.height = 512;
      for (let i = 0; i < FIELDS; i++) {
        const u = (i % 3) / 3, v = i < 3 ? 0.5 : 0, k = i * 4;
        pos.push(FX[i] - FR, 0, FZ - FR, FX[i] + FR, 0, FZ - FR, FX[i] + FR, 0, FZ + FR, FX[i] - FR, 0, FZ + FR);
        uv.push(u, v + 0.5, u + 1 / 3, v + 0.5, u + 1 / 3, v, u, v); ix.push(k, k + 2, k + 1, k, k + 3, k + 2);
      }
      const geo = new THREE.BufferGeometry(), tex = new THREE.CanvasTexture(c);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
      tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
      deck = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false }));
      deck.position.y = S.y + 0.02; deck.renderOrder = 3; deck.userData = { g: c.getContext('2d'), tex: tex }; G.scene.add(deck);
    }
    deck.visible = true;
    const n = [0, 0, 0, 0, 0, 0];
    for (const x of m) if (x.f > 0) n[x.f - 1]++;
    const sig = n.join() + '/' + R.pick + '/' + size;
    if (sig === deckSig) return;
    deckSig = sig;
    const g = deck.userData.g;
    g.clearRect(0, 0, 768, 512);
    for (let i = 0; i < FIELDS; i++) {
      const me = R.pick === i + 1;
      g.save(); g.translate((i % 3) * 256 + 128, (i < 3 ? 0 : 256) + 128);
      shape(g, i, 100); g.fillStyle = me ? HUE[i] : 'rgba(12,20,26,0.82)'; g.fill(); g.lineWidth = 11; g.strokeStyle = HUE[i]; g.stroke();
      if (me) { shape(g, i, 84); g.lineWidth = 6; g.strokeStyle = '#0c1418'; g.stroke(); }
      g.fillStyle = me ? '#0c1418' : '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 104px ' + G.FB; g.fillText(i + 1, 0, i === 2 ? 8 : -8);
      for (let k = 0; k < size; k++) { g.beginPath(); g.arc((k - (size - 1) / 2) * 27, 60, 9.5, 0, 6.3); g.fillStyle = k < n[i] ? (me ? '#0c1418' : '#ffffff') : 'rgba(0,0,0,0)'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = me ? '#0c1418' : '#ffffff'; g.stroke(); }
      g.restore();
    }
    deck.userData.tex.needsUpdate = true;
  }
  /* 칸 위에 0.6초 서 있으면 그 번호를 고른다. 이미 고른 칸이면 그만둔다(자동으로 돌아간다). 한 번 내려와야 다시 센다 */
  function stand(dt, m, size) {
    let on = 0;
    if (Math.abs(P.y - S.y) < 0.6) for (let i = 0; i < FIELDS; i++) if (Math.hypot(P.hx - FX[i], P.hz - FZ) < FR) on = i + 1;
    if (on !== standOn) { standOn = on; standT = 0; }
    if (!on || standT < 0) return;
    if ((standT += dt) < 0.6) return;
    standT = -1;
    if (R.pick !== on && m.filter((x) => x.f === on && !x.me).length >= size) { G.feed(on + '번은 자리가 없다', 'pick'); return; }
    R.pick = R.pick === on ? 0 : on;
    G.audio.tick(); if (G.haptic) G.haptic('left', 0.6, 60);
    G.feed(R.pick ? R.pick + '번 분대 · 같은 번호끼리 한 편이 된다' : '번호 없음 · 남는 자리에 저절로 들어간다', 'pick');
    R.sig = ''; tell(true);
  }
  /* 큰 판의 지역 이름을 쏘면 투표가 된다 */
  const tiles = [], ao = new THREE.Vector3(), ad = new THREE.Vector3(), inv = new THREE.Matrix4();
  G.on('fire', () => {
    if (G.state !== 'room' || G.solo || !tiles.length) return;
    const b = G.shipBoard, q = b.geometry.parameters || {}, w = q.width || 3.2, h = q.height || 2;
    G.getAim(ao, ad); b.updateWorldMatrix(true, false); inv.copy(b.matrixWorld).invert(); ao.applyMatrix4(inv); ad.transformDirection(inv);
    if (Math.abs(ad.z) < 1e-3) return;
    const t = -ao.z / ad.z, x = ((ao.x + ad.x * t) / w + 0.5) * 1024, y = (0.5 - (ao.y + ad.y * t) / h) * 640;
    if (t > 0) for (const c of tiles) if (x > c[0] && x < c[0] + c[2] && y > c[1] && y < c[1] + c[3]) { G.roomVote(c[4]); return; }
  });

  /* practice면 훈련장(혼자), 아니면 출격 대기실. 들어갔으면 true */
  G.enterRoom = function (practice) {
    if (!practice && !N.on) return false;
    G.audio.init();
    if (G.result && G.result.pending) G.finishMatch(false);   // 분대 결과를 기다리던 중이면 지금 순위로 낸다
    if (N.live && N.inMatch && G.state === 'play' && P.alive) { N.send({ t: 'dead', by: '', byId: 0, left: 1 }); N.deadSent = true; }   // 판을 나오면 알린다(left: 쓰러진 것이 아니라 나갔다)
    G.solo = !!practice; N.inMatch = false; N.wantJoin = false;
    G.handHost();                                              // 내가 굴리던 판이면 그 판에 남은 사람에게 넘긴다
    G.stopSpec(); G.resetCombat(); G.resetPlayer(spot());
    P.weapons = ALL.slice(); P.mags = {};                    // 무기를 종류마다 다 쥐여 준다
    for (const w of ALL) P.mags[w] = G.WEAPONS[w].mag;
    P.mode = {}; P.att = {}; G.fillPools(); P.cur = 0; G.showGun('rifle'); P.nades = G.nadeMax; G.resetNades();
    if (!(N.isHost && N.live)) { for (const b of G.bots) { b.alive = false; b.g.visible = false; } G.resetAir(); }
    R.ready = false; R.count = 0; R.claim = false; R.sig = ''; R.t = 0; R.done = {}; R.moved = 0; R.tutDone = false; G.sq.pinged = 0; R.pick = 0; R.vote = -1; R.picks = {}; standOn = 0; told = '';
    if (!(N.isHost && N.live)) G.sq.on = false;              // 갑판에서는 분대가 없다(내가 굴리는 판이 진행 중이면 그 판의 분대는 그대로 둔다)
    G.showRange(true); G.setSky(0);
    G.state = 'room'; G.hidePanel();
    if (!G.inVR) G.lockPointer();
    G.refreshUI(); draw();
    G.feed(practice ? '훈련장 · 과녁과 풍선을 쏘며 손을 풀어 보세요' : '출격 대기실 · 모두 준비되면 함께 뛰어내립니다', 'zone');
    return true;
  };
  /* 갑판을 떠난다(판 시작, 개인 대기실로). 남들 화면에서 바로 사라지게 한 번 알린다 */
  G.leaveRoom = function () {
    if (G.state === 'room' && !G.solo) N.send({ t: 's', p: [0, S.y, 0, 0, 0], f: 0, sp: 0, k: 0 });
    if (G.dummies.length) G.showRange(false);
    R.count = 0; R.ready = false; R.claim = false;
    fields(false); idle();
  };

  /* Enter·단추·VR 메뉴: 지휘자는 출격 시작, 나머지는 준비 표시. 경기 중이면 뛰어들기, 훈련장이면 혼자 출격 */
  G.roomAct = function () {
    if (G.state !== 'room') return;
    if (G.solo) { G.startSolo(); return; }
    if (N.live) {
      if (N.wantJoin) return;
      if (N.isHost) {                                          // 내가 떠난 판을 아직 내가 굴리고 있다: 넘겨받은 사람에게 물어야 같은 섬으로 들어간다(net.js H.host). 받을 사람이 없으면 그 판을 닫고 새로 모인다
        if (!G.handHost()) G.closeMatch();
        else { N.wantJoin = true; setTimeout(() => { if (N.isHost && N.wantJoin) G.closeMatch(); }, 3000); }
      } else { N.wantJoin = true; N.send({ t: 'want', to: N.host }); }
    }
    else if (R.count > 0) return;
    else if (members()[0].id === N.id) { N.send({ t: 'count', s: 5 }); count(5, N.id); }
    else R.ready = !R.ready;
    draw();
  };
  /* 카운트다운을 건 사람이 그 판의 지휘자다. 끝날 때 다시 따지지 않는다:
     지휘자가 먼저 갑판을 떠나는 순간 남은 사람이 자기가 지휘자인 줄 알고 판을 하나 더 여는 일이 있었다 */
  function count(s, by) { R.count = s; R.countN = 99; R.countBy = by; }
  N.handlers.count = (d, p) => { if (G.state === 'room' && !G.solo && p && !N.live) count(d.s, p.id); };
  /* 카운트다운이 끝났다: 판을 굴릴 사람(지휘자)이 방장을 맡고 시작한다 */
  function begin() {
    if (N.live) return;
    const m = members(), c = tally(m), top = Math.max.apply(null, [0].concat(c)), win = c.map((v, i) => i).filter((i) => c[i] === top);
    R.picks = {}; for (const x of m) if (x.f > 0) R.picks[x.id] = x.f;
    G.modePlace = top > 0 ? G.pick(win) : -1;                 // 표가 같으면 그 가운데 하나, 표가 없으면 아무 데나
    if (N.isHost) G.hostStart(); else { R.claim = true; N.send({ t: 'claim' }); }
  }
  /* 갑판의 큰 명단판(PC·VR 모두에서 보인다). x: { big 큰 숫자, tiles 지역 투표, foot 맨 아랫줄 } */
  let boardKey = '';
  function board(title, state, m, lead, lines, x) {
    const b = G.shipBoard, g = b.userData.g, FB = G.FB; x = x || {};
    const key = JSON.stringify([title, state, lead, lines, x, (m || []).map((x) => [x.id, x.name, x.ready, x.lv, x.me, x.f]), G.opt.cvd]), OK = G.pal().ok;
    if (key === boardKey) return;                            // 같은 내용이면 다시 그리지 않는다(큰 그림을 그래픽 칩에 올릴 때마다 헤드셋 화면이 한 번씩 끊긴다)
    boardKey = key; tiles.length = 0;
    g.fillStyle = '#14222b'; g.fillRect(0, 0, 1024, 640);
    g.fillStyle = '#f2542d'; g.fillRect(0, 0, 1024, 12);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';       // 위쪽 110칸은 회랑 들보에 가려 갑판에서 보이지 않으므로 비워 둔다
    if (x.big) {                                             // 출격 초읽기: 갑판 어디서나 읽히는 큰 숫자
      g.fillStyle = '#eef3f1'; g.font = "54px 'Gasoek One','Black Han Sans','Malgun Gothic',sans-serif"; g.fillText(title, 44, 164); g.textAlign = 'center';
      g.fillStyle = '#ffd23f'; g.font = "430px 'Gasoek One','Black Han Sans','Malgun Gothic',sans-serif"; g.fillText(x.big, 512, 520);
      g.fillStyle = '#eef3f1'; g.font = '800 40px ' + FB; g.fillText(state, 512, 602, 940); g.textAlign = 'left';
      b.userData.tex.needsUpdate = true; return;
    }
    g.fillStyle = '#eef3f1'; g.font = "64px 'Gasoek One','Black Han Sans','Malgun Gothic',sans-serif"; g.fillText(title, 44, 172);
    g.fillStyle = '#e2b53c'; g.font = '700 30px ' + FB; g.fillText(state, 46, 214, 930);
    g.fillStyle = '#eef3f1'; g.font = '600 30px ' + FB;
    (lines || []).forEach((s, i) => {                        // 글줄, 또는 [할 일, 했는가] 꼴의 점검표
      if (!Array.isArray(s)) { g.fillStyle = '#eef3f1'; g.fillText(s, 46, 290 + i * 58, 930); return; }
      const yy = 262 + i * 42;
      g.fillStyle = s[1] ? OK : 'rgba(238,243,241,0.4)'; g.fillRect(46, yy - 24, 26, 26);
      if (!s[1]) { g.fillStyle = '#14222b'; g.fillRect(50, yy - 20, 18, 18); }
      else { g.strokeStyle = '#14222b'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(51, yy - 11); g.lineTo(57, yy - 4); g.lineTo(67, yy - 18); g.stroke(); }   // 한 일에는 체크 표시(색 말고도 알아보게)
      g.fillStyle = s[1] ? OK : '#eef3f1'; g.fillText(s[0], 88, yy, 880);
    });
    (m || []).slice(0, x.tiles ? 10 : x.foot ? 14 : 16).forEach((x, i) => {
      const x0 = 44 + (i % 2) * 480, y0 = 234 + ((i / 2) | 0) * 47, ok = x.ready || x.id === lead;
      g.fillStyle = x.me ? 'rgba(226,181,60,0.24)' : 'rgba(238,243,241,0.09)'; g.fillRect(x0, y0, 456, 41);
      g.fillStyle = ok ? OK : 'rgba(238,243,241,0.45)'; g.fillRect(x0, y0, ok ? 12 : 8, 41);
      g.fillStyle = '#eef3f1'; g.font = '700 26px ' + FB; if (x.f > 0) { g.save(); g.translate(x0 + 40, y0 + 21); shape(g, x.f - 1, 17); g.fillStyle = HUE[x.f - 1]; g.fill(); g.fillStyle = '#0c1418'; g.textAlign = 'center'; g.font = '800 22px ' + FB; g.fillText(x.f, 0, 8); g.restore(); }      // 고른 번호 칸
      g.fillStyle = '#eef3f1'; g.font = '700 26px ' + FB; g.fillText('Lv.' + x.lv + '  ' + x.name, x0 + (x.f > 0 ? 68 : 22), y0 + 30, x.f > 0 ? 256 : 300);
      g.textAlign = 'right'; g.font = '600 22px ' + FB; g.fillStyle = x.id === lead ? '#e2b53c' : x.ready ? OK : 'rgba(238,243,241,0.6)';
      g.fillText(x.id === lead ? '지휘' : x.ready ? '준비 완료' : '대기', x0 + 444, y0 + 29); g.textAlign = 'left';
    });
    if (x.tiles) x.tiles.forEach((t, i) => {                 // 번개전의 지역: 이름과 표 수. 쏘면 투표
      const w = 305, x0 = 44 + (i % 3) * (w + 11), y0 = 478 + ((i / 3) | 0) * 58;
      tiles.push([x0, y0, w, 54, i]);
      g.fillStyle = t.me ? '#eef3f1' : 'rgba(92,155,214,0.26)'; g.fillRect(x0, y0, w, 54); g.fillStyle = t.me ? '#14222b' : '#eef3f1';
      g.font = '800 25px ' + FB; g.fillText((t.me ? '▶ ' : '') + t.name, x0 + 14, y0 + 36, 218); g.textAlign = 'right'; g.fillText(t.n + '표', x0 + w - 12, y0 + 36); g.textAlign = 'left';
    });
    if (x.foot) { g.fillStyle = 'rgba(238,243,241,0.82)'; g.font = '700 25px ' + FB; g.fillText(x.foot, 46, x.tiles ? 624 : 622, 930); }
    b.userData.tex.needsUpdate = true;
  }
  function idle() { board('출격 대기실', '갑판에 모여 함께 뛰어내리는 곳', null, 0, ['개인 대기실의 출격 탭에서 들어옵니다', '남쪽 난간 앞은 훈련장: 과녁 셋, 하늘의 풍선 여섯']); }

  /* 화면 옆 명단(PC)과 갑판 명단판을 지금 상태로 다시 그린다. 바뀐 것이 없으면 건너뛴다 */
  function draw() {
    const m = G.solo ? [] : members(), lead = m.length ? m[0].id : 0, nOk = m.filter((x) => x.ready || x.id === lead).length;
    let state, act;
    const nd = TUT.filter((t) => R.done[t[0]]).length;
    const M = G.solo ? null : rules(), sq = !!M && M.size > 1, md = M ? M.label : '', bots = M ? Math.max(0, M.n - m.length) : 0, votes = M && M.region ? tally(m) : null;   // 방식은 지휘자가 고른 대로
    R.sq = sq; R.lead = !G.solo && !N.live && !(R.count > 0) && lead === N.id; R.modeTxt = md;
    if (G.solo) { state = '훈련 과정 ' + nd + ' / ' + TUT.length + ' · 명중 ' + G.rangeHits; act = '혼자 출격'; }
    else if (N.live) { state = N.wantJoin ? '진행 중인 경기에 뛰어드는 중…' : '경기 진행 중 · 끝나면 다음 판을 시작합니다'; act = '뛰어들기'; }
    else if (R.count > 0) { state = '출격까지 ' + Math.ceil(R.count) + '초'; act = '출격 중'; }
    else if (lead === N.id) { state = '준비 ' + nOk + ' / ' + m.length + ' · 내가 출격을 지휘합니다'; act = '출격 시작'; }
    else { state = '준비 ' + nOk + ' / ' + m.length + ' · 지휘자가 시작하면 함께 뛰어내립니다'; act = R.ready ? '준비 취소' : '준비'; }
    const sig = state + '|' + act + '|' + m.map((x) => x.id + x.name + x.ready + x.lv + 'f' + x.f + 'v' + x.v).join() + '|' + md + '|' + R.vote;
    if (sig === R.sig) return;
    R.sig = sig; R.act = act; R.stateTxt = state;
    $('roomKicker').textContent = G.solo ? '훈련장' : md + ' · 갑판에 ' + m.length + '명';
    $('roomState').textContent = state; $('btnReady').textContent = act; $('btnReady').disabled = R.count > 0 || N.wantJoin;
    $('roomKeys').textContent = 'Enter ' + act + ' · Esc 메뉴';
    $('btnMode').hidden = !R.lead; $('btnMode').textContent = '방식: ' + md;
    if (vb) { vb.hidden = !votes || N.live; if (votes) vb.textContent = '지역 투표: ' + (R.vote < 0 ? '아무 데나' : G.REGIONS[R.vote].name + ' · ' + votes[R.vote] + '표'); }
    R.votes = votes && !N.live ? (R.vote < 0 ? '아무 데나' : G.REGIONS[R.vote].name + ' · ' + votes[R.vote] + '표') + ' · 누르면 다음 지역' : '';
    fields(sq && !N.live && !(R.count > 0 && R.count < 1), m, M ? M.size : 1);
    const ul = $('roomList');
    ul.textContent = '';
    if (G.solo) for (const t of TUT) {                       // 훈련장: 명단 자리에 훈련 과정을 보여 준다
      const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b');
      li.className = R.done[t[0]] ? 'tut ok' : 'tut'; a.textContent = tutText(t); b.textContent = R.done[t[0]] ? '완료' : '';
      li.appendChild(a); li.appendChild(b); ul.appendChild(li);
    }
    for (const x of m) {
      const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b');
      li.className = (x.me ? 'me ' : '') + (x.ready || x.id === lead ? 'ok' : '');
      a.textContent = (x.f > 0 && sq ? x.f + '번 · ' : '') + 'Lv.' + x.lv + ' ' + x.name; b.textContent = x.id === lead ? '지휘' : x.ready ? '준비 완료' : '대기';
      li.appendChild(a); li.appendChild(b); ul.appendChild(li);
    }
    if (G.solo) board('훈련장', state, null, 0, TUT.map((t) => [tutText(t), !!R.done[t[0]]]));
    else if (R.count > 0) board(md, votes ? '곧 뛰어내린다' : M.sub + ' · 빈자리는 봇이 채운다', m, lead, null, { big: Math.ceil(R.count) });
    else board(md, state, m, lead, null, { tiles: votes ? votes.map((n, i) => ({ n: n, name: G.REGIONS[i].name, me: R.vote === i })) : null,
      foot: votes ? '지역 이름을 쏘면 투표 · 바닥의 같은 번호끼리 한 편' : M.sub + ' · 봇 ' + bots + '명이 빈자리를 채운다' + (sq ? ' · 바닥의 같은 번호끼리 한 편' : '') });
    if (G.vrRoomMenu) G.vrRoomMenu();
  }

  G.updateRoom = function (dt, now) {
    G.fillPools(); P.nades = G.nadeMax;                       // 갑판에서는 탄도 수류탄도 줄지 않는다
    if (P.y < S.y - 14) {                                    // 갑판 밖으로 떨어졌다: 다시 올려 준다
      const s = spot();
      G.placePlayer(s[0], s[2], s[3], s[1]);
      P.air = P.glide = P.deploy = false; P.vx = P.vy = P.vz = 0;
      G.feed('갑판으로 돌아왔다', 'info');
    }
    G.updateRange(dt, now);
    if (G.solo) {                                            // 훈련 과정: 해 본 것을 표시한다
      const d = R.done;
      if (!P.air) R.moved += P.speed * dt;
      d.move = d.move || R.moved > 12; d.board = d.board || G.rangeBoards > 0; d.ball = d.ball || G.rangeBalls > 0; d.vault = d.vault || G.mantle.on;
      d.nade = d.nade || G.nadeList.some((g) => g.on && g.owner === P); d.jet = d.jet || !!P.jet; d.slide = d.slide || P.slideT > 0 || (G.inVR && P.glide);
      d.rev = d.rev || G.rangeRevs > 0; d.ping = d.ping || G.sq.pinged > 0;
      if (!R.tutDone && TUT.every((t) => d[t[0]])) {
        R.tutDone = true;
        if (!G.profile.tut) { G.profile.tut = true; G.profile.st.xp += 200; G.saveProfile(); G.feed('훈련 과정 완료 · 경험치 +200', 'zone'); } else G.feed('훈련 과정 완료', 'zone');
      }
    }
    if (R.count > 0) {
      R.count -= dt;
      const n = Math.ceil(R.count);
      if (n !== R.countN && n > 0) { R.countN = n; G.banner('출격 ' + n, '갑판에서 뛰어내립니다'); G.audio.tick(); if (G.vrToast) G.vrToast('출격 ' + n, 'zone'); }
      if (R.count <= 0) { R.count = 0; if (R.countBy === N.id) begin(); }
    }
    if (!G.solo && !N.live) { tell(false); if (deck && deck.visible) stand(dt, members(), rules().size); }
    if ((R.t -= dt) <= 0) { R.t = 0.3; draw(); }
  };

  /* 지휘자가 경기 방식을 다음 것으로 넘긴다. 번개전은 분대 크기(혼자·둘·넷)도 차례로 지난다 */
  G.roomMode = function () {
    if (G.state !== 'room' || !R.lead) return;
    G.modeNext(1);
    if (G.opt.mode !== 'quick') R.vote = -1;
    R.sig = ''; tell(true); draw();
  };
  /* 개인 대기실로 갔다: 굴리던 판은 남은 사람에게 넘기고, 나갔다고 알린다(쓰러진 뒤에 나간 사람은 봉화로 부를 수 없다) */
  G.on('title', () => { if (N.on && N.live && !G.solo) { G.handHost(); N.send({ t: 'left' }); } });
  let vb = null;
  G.initRoom = function () {
    $('btnReady').addEventListener('click', () => G.roomAct());
    $('btnMode').addEventListener('click', () => G.roomMode());
    vb = document.createElement('button'); vb.type = 'button'; vb.className = 'btn'; vb.id = 'btnVote'; vb.hidden = true; vb.addEventListener('click', () => G.roomVote()); $('btnMode').parentElement.insertBefore(vb, $('btnLeave'));
    $('btnLeave').addEventListener('click', () => G.toTitle());
    window.addEventListener('keydown', (e) => { if (e.code === 'Enter' && !e.repeat && G.state === 'room' && !G.inVR && !G.paused) G.roomAct(); });
    idle();
    /* 글꼴은 쓰는 글자만 나뉘어 온다: 게시판 제목에 쓸 글자를 미리 부르고, 다 오면 한 번 다시 그린다 */
    if (document.fonts && document.fonts.load) document.fonts.load("64px 'Gasoek One'", '출격 대기실 훈련장 ' + G.MODE_LIST.map((k) => G.MODES[k].name).join('') + '혼자인 0123456789').catch(() => 0).then(() => { boardKey = ''; if (G.state !== 'room') idle(); });
  };
})();
