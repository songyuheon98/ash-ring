/* 잿빛 고리 · main — 시작, 판 진행, 매 프레임 */
(function () {
  'use strict';
  const G = window.G, $ = (id) => document.getElementById(id), cv = $('view');
  const renderer = (G.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }));
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.xr.cameraAutoUpdate = false;          // VR 머리 자세는 tick에서 직접 맞춘다(머리에 붙인 표시가 한 프레임 밀리지 않게)
  const scene = (G.scene = new THREE.Scene());
  const camera = (G.camera = new THREE.PerspectiveCamera(72, 1, 0.05, 5000));      // 섬 반대쪽에서도 먼 섬(3,000 m 밖)이 잘리지 않게
  camera.rotation.order = 'YXZ';
  const rig = (G.rig = new THREE.Group());
  rig.add(camera); scene.add(rig);
  camera.position.set(0, G.cfg.EYE, 0);
  /* state: title 개인 대기실 / room 비행선 갑판(출격 대기실·훈련장) / lobby VR 발판 위 대기 / play / over
     solo: 혼자 하는 판이나 훈련장(멀티플레이 서버에 붙어 있어도 남과 섞이지 않는다) */
  /* 땅 조각의 촘촘함과, 거리·안개에 가려 안 보이는 건물 조각을 정한다. zoom: 확대해 보는 배율 */
  G.cullWorld = function (cam, zoom) { const far = G.scene.fog.far; G.updateTerrain(cam, zoom, Math.max(far * 1.6, 900)); G.cullStatic(cam, zoom, far + 30); };
  G.state = 'title'; G.now = 0; G.matchT = 0; G.overT = 0; G.stormK = 0; G.result = null; G.solo = false;

  G.initTex(); G.initWorld(); G.initRender(); G.initWater();
  G.initPlaces1(); G.initPlaces2(); G.initPlaces8(); G.initPlaces9(); for (const f of G.placeFns) f(); G.initScatter(); G.initPlaces3(); G.initFlora(); G.initPlaces6(); G.initPlaces7(); G.finishStatic(); G.initNav(); G.buildBoxGrid(); G.initGrass(); G.initVehicles();
  G.initItems(); G.initCombat(); G.initFx(); G.initBirds(); G.initBoom(); G.initNades(); if (G.initBarrage) G.initBarrage(); G.initAir(); G.initBots(); G.initZone(); G.initMap(); G.initMapUI();
  G.initGun(); G.initScope(); G.initXR(); G.initXRUI(); G.initShip(); G.initLobby(); G.initRange(); G.initDesk(); G.initHud(); G.initMenu();
  G.initLobbyUI(); G.initNetUI(); G.initRoom(); G.initSpec(); G.initSquad(); G.initBody();
  G.emit('init');                                             // 새 기능 파일은 여기서 물체를 만든다(G.on('init', fn))
  G.resetZone();

  const el = {};
  ['title', 'hud', 'over', 'pause', 'room', 'btnVR', 'btnPC', 'vrNote', 'overTitle', 'overRank', 'overStats', 'overGain', 'btnAgain', 'btnHome'].forEach((k) => { el[k] = $(k); });
  G.fmtTime = (t) => ((t / 60) | 0) + ':' + ('0' + ((t | 0) % 60)).slice(-2);
  /* 결과 한 줄: 누구에게 쓰러졌는지, 상대가 몇 명 남았는지 */
  const THING = { '재 폭풍': '에', '자기 수류탄': '에', '자기 화염병': '에', '화산탄': '에', '차량': '에', '추락': '으로', '차량 폭발': '로', '차량 사고': '로', '출혈': '로' };
  /* 쓰러진 까닭 한 줄: 사람이면 '에게', 사물이면 '에'나 '로'. 결과 창·지난 기록·VR 판이 함께 쓴다. 까닭 이름에 이미 든 무기(how)는 되풀이하지 않는다 */
  G.causeText = (by, how, dist) => (by ? by + (THING[by] || '에게') + ' 쓰러짐' : '쓰러짐') + (how && !(THING[by] && by.indexOf(how) >= 0) ? ' (' + how + (dist ? ', ' + dist + ' m' : '') + ')' : '');
  const team = (R) => G.teamWord(R.size);
  G.resultLine = (R) => (R.pending ? '우리 ' + team(R) + '가 아직 싸우고 있습니다 · 결과를 기다리는 중' : R.win ? (R.sq ? '우리 ' + team(R) + '가 마지막까지 남았습니다' : '마지막까지 살아남았습니다') :
    G.causeText(R.by, R.how, R.dist) + (G.decided ? ' · 우승: ' + G.decided.names.join(', ') : ' · 남은 상대 ' + R.left + '명'));
  G.resultTitle = (R) => (R.win ? (R.sq && !G.player.alive ? team(R) + ' 승리' : '살아남았다') : '쓰러졌다');
  G.resultRank = (R) => (R.pending ? team(R) + ' 교전 중' : '#' + R.rank + ' / ' + R.total + (R.sq ? ' ' + team(R) : ''));
  /* 살아 있는 상대 수(분대전이면 우리 분대는 뺀다) */
  function enemies() {
    const P = G.player;
    let n = 0;
    if (!G.sq.on) return G.aliveCount() - (P.alive ? 1 : 0);
    G.sqEach((x) => { if (x !== P && x.alive && x.team !== P.team) n++; });
    return n;
  }

  function ui() {
    const s = G.state, vr = G.inVR, R = G.result;
    el.title.hidden = s !== 'title' || vr; el.hud.hidden = s === 'title' || vr || !!G.spec; el.over.hidden = s !== 'over' || vr || !!G.spec;
    el.room.hidden = s !== 'room' || vr; el.hud.classList.toggle('inroom', s === 'room');
    el.hud.classList.toggle('won', s === 'over' && !!R && !!R.win);      // 우승 장면에서는 지도·체력·무기 표시와 알림 띠를 치운다(환호하는 분대가 가려지지 않게. 결과 창이 같은 말을 한다)
    if (s !== 'play' && s !== 'room') { G.toggleBigMap(false); G.paused = false; el.pause.hidden = true; }
    if (s !== 'over') G.stopSpec();
    if (s !== 'title') G.hideLobby(); else { G.hideScope(); G.refreshMissions(); }
    G.vrMenuFor(s);                                             // VR 안의 메뉴판(개인 대기실·갑판·결과)
    el.btnAgain.textContent = !G.solo && G.net.on ? '출격 대기실로' : '다시 하기';   // 여럿이 한 판이 끝나면 대기실에서 다음 판을 기다린다
    if (s === 'over' && R) {
      el.overTitle.textContent = G.resultTitle(R);
      el.over.classList.toggle('win', R.win);
      el.overRank.textContent = G.resultRank(R);
      el.overStats.textContent = '';
      $('overKicker').textContent = G.resultLine(R);
      [['처치', R.kills + '명'], ['명중률', R.acc + '%'], ['준 피해', R.dealt], ['버틴 시간', G.fmtTime(R.time)]].concat(R.sq ? [['기절시킴', R.knocks + '명'], ['일으켜 세움', R.revives + '번']] : []).forEach((p) => {
        const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = p[0]; dd.textContent = p[1]; d.appendChild(dt); d.appendChild(dd); el.overStats.appendChild(d);
      });
      const gn = R.gain;                                       // 이번 판에 얻은 경험치
      el.overGain.hidden = !gn;
      if (gn) {
        $('ovLv').textContent = gn.lv; $('ovXp').style.width = (gn.into / gn.need) * 100 + '%';
        $('ovXpTxt').textContent = '경험치 +' + gn.xp + (gn.up ? ' · 레벨 ' + gn.lv + ' 달성' : ' · 레벨 ' + gn.lv);
      }
    }
  }
  function resize() {
    if (renderer.xr.isPresenting) return;
    const w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const OPEN = '마지막 한 명이 될 때까지 버텨라';
  G.newMatch = function () {
    G.audio.init();
    G.decided = null; SPEC_CAP().textContent = '관전 중';
    const pup = G.puppet(), N = G.net;                        // 멀티에서 방장이 아니면 봇·구역·물자를 받아 쓴다
    if (G.result && G.result.pending) G.finishMatch(false);   // 미뤄 둔 지난 판 결과부터 낸다
    G.leaveRoom();
    G.resetCombat(); if (!pup) G.resetZone(); G.resetVehicles(); G.resetPlayer();
    /* 분대를 짠다(개인전이면 저마다 따로). 방장이 아니면 방장이 짠 대로 받아 적는다 */
    if (pup) { G.sqApply(N.sq, N.tm, N.botInfo); G.puppetReset(); G.resetItems(N.items); }
    else { N.sq = !!G.matchSquad; N.tm = G.sqSetup(N.sq, N.inMatch ? N.roster : null); G.resetBots(); if (G.flightPlan) G.flightPlan(); G.resetItems(); }
    G.matchTotal = G.botsUsed + 1 + (N.inMatch ? N.party || 0 : 0);
    const wr = Math.random();                                  // 날씨는 판마다 다르다(여럿이 할 때는 방장이 정한 대로)
    G.setSky(pup ? G.net.sky || 0 : G.pickSky ? G.pickSky() : G.pickSky ? G.pickSky() : wr < 0.36 ? 0 : wr < 0.58 ? 1 : wr < 0.75 ? 2 : wr < 0.88 ? 3 : 4);     // render.js의 날씨 여덟 가지에서 고른다
    G.resetFx(); G.resetNades(); G.resetBirds();
    if (pup) G.setAir(G.net.air); else G.resetAir();           // 늦게 들어왔으면 이미 진행된 보급 투하를 이어받는다
    G.net.deadSent = false;
    G.matchT = 0; G.overT = 0; G.result = null;
    const ship = !!G.flightBegin && G.flightBegin(pup);        // 비행선이 섬을 건너기 시작한다(flight.js). 갑판에서 시작하면 true, 아니면 예전처럼 하늘에서 바로 활강한다
    if (G.inVR && !ship) { G.state = 'lobby'; G.showPanel('lobby'); }
    else { if (!G.inVR) G.lockPointer(); begin(ship); }
    G.emit('match');
    ui();
  };
  /* 혼자 하는 판(봇 15명). 내가 방장인 판이 돌아가는 중에는 그 판을 망치지 않게 막는다 */
  G.startSolo = function () {
    if (G.net.isHost && G.net.live) return;
    G.solo = true; G.net.inMatch = false; G.matchSquad = !!G.opt.squad;     // 방식(개인전·분대전)은 대기실에서 고른 대로
    G.newMatch();
  };
  /* 갑판에 서거나(비행선이 섬을 건너는 중) 하늘에서 바로 활강하며 시작한다 */
  function begin(ship) {
    G.state = 'play'; G.player.trigPrev = true; G.hidePanel(); G.feed(OPEN, 'info'); if (!G.weather) G.feed('날씨 · ' + G.SKIES[G.skyIdx].name, 'info');      // 판 안에서 바뀌는 날씨(weather.js)는 '예보 · …'로 스스로 알린다
    if (ship) G.flightBoard(); else G.launch();
  }
  G.startPlay = function () { if (G.state === 'lobby') { begin(false); ui(); } };      // 헤드셋: 발판 위에서 기다리다가 방아쇠로 시작한다(이미 비행선에 타고 있으면 그대로 둔다)
  G.endMatch = function (win) {
    if (G.state !== 'play') return;
    const P = G.player, SQ = G.sq;
    G.state = 'over'; G.overT = 0; P.trig = false;
    if (SQ.on && !win) G.sqWipe(P.team);                      // 내가 마지막으로 서 있던 사람이었으면 기절해 있던 분대원도 함께 끝난다
    const wait = SQ.on && !win && G.sqAlive(P.team);          // 분대가 아직 싸우고 있다: 결과는 분대가 끝나거나 이길 때 낸다
    const R = (G.result = { win: win, sq: SQ.on, size: SQ.on ? SQ.size : 1, pending: wait, rank: win ? 1 : SQ.on ? G.squadsAlive() + (wait ? 0 : 1) : G.aliveCount() + 1,
      total: SQ.on ? SQ.total : G.matchTotal || G.cfg.BOTS + 1, kills: P.kills, left: enemies(),
      acc: P.shots ? Math.round((P.hits / P.shots) * 100) : 0, time: G.matchT, by: P.lastBy || '', dealt: Math.round(P.dealt), taken: Math.round(P.taken), shots: P.shots, hitsN: P.hits, how: win ? '' : P.lastHow || '', dist: win ? 0 : P.lastDist || 0,
      knocks: P.knocks || 0, revives: P.revives || 0 });
    if (!wait) R.gain = G.recordMatch(R);                     // 전적과 경험치에 더한다
    if (win) G.audio.win(); else G.audio.lose();
    G.emit('over', R);
    if (G.inVR) G.showPanel('over'); else if (document.pointerLockElement) document.exitPointerLock();
    ui();
    if (wait && !G.inVR) G.startSpec();                       // 남은 분대원을 따라가며 지켜본다
  };
  /* 미뤄 둔 분대전 결과를 낸다: 분대가 전멸했거나(false) 이겼거나(true), 내가 먼저 자리를 떴거나(false) */
  G.finishMatch = function (win) {
    const R = G.result, P = G.player;
    if (!R || !R.pending) return;
    R.pending = false; R.win = !!win; R.kills = P.kills; R.dealt = Math.round(P.dealt); R.knocks = P.knocks || 0; R.revives = P.revives || 0;
    R.rank = win ? 1 : G.squadsAlive() + (G.sqAlive(P.team) ? 0 : 1); R.left = enemies();
    R.gain = G.recordMatch(R);
    if (G.state !== 'over') return;
    if (win) G.audio.win();
    G.stopSpec();
    if (G.inVR) G.showPanel('over');
    ui();
  };
  /* 내가 쓰러진 뒤에도 판은 이어진다(관전하는 동안). 한 분대(개인전이면 한 명)만 남으면 그 판은 끝난 것이다:
     우승을 알리고, 폭풍과 싸움을 멈추고, 우승자들이 환호한다(botai.js). 7초 뒤 관전을 끝내고 결과 화면으로 돌아온다.
     예전에는 우승 판정이 내가 살아 있을 때만 있어서, 관전하면 마지막 분대가 폭풍에 다 쓰러질 때까지 판이 이어졌다 */
  const SPEC_CAP = () => document.querySelector('#spec p span') || {};
  G.decided = null;
  let doneT = 0;
  G.checkDecided = function (dt) {
    const N = G.net, D = G.decided;
    if (G.state !== 'over') { doneT = 0; return; }
    if (D) { D.t += dt; if (D.t > 7 && G.spec) G.stopSpec(); return; }
    if (!G.simLive() || (G.result && (G.result.pending || G.result.win))) return;
    if ((G.sq.on ? G.squadsAlive() : G.aliveCount()) > 1) { doneT = 0; return; }
    doneT += dt;
    if (N && N.on && N.live && !G.solo && doneT < 1.5) return;      // 여럿이 하는 판: 이긴 쪽의 알림이나 판이 닫혔다는 알림이 먼저 오기를 잠깐 기다린다
    /* 우승자는 봇일 수도, 함께 온 사람일 수도 있다 */
    const names = G.bots.concat(G.solo ? [] : G.others.filter((o) => !o.room)).filter((b) => b.alive).map((b) => b.name);
    if (!names.length) { if (doneT > 3 && G.spec) G.stopSpec(); return; }      // 마지막까지 함께 쓰러졌거나 이긴 사람이 나갔다: 멈춘 화면에 붙들어 두지 않는다
    G.decided = { t: 0, names: names };
    G.feed('우승 · ' + names.join(', '), 'info');
    SPEC_CAP().textContent = (G.sq.on ? '우승 ' + G.teamWord() : '우승') + ' · 관전 중';
    ui();                                                     // 결과 화면의 한 줄에 우승자를 적는다
  };
  /* 개인 대기실로 */
  G.toTitle = function () {
    const N = G.net;
    if (G.result && G.result.pending) G.finishMatch(false);     // 분대가 싸우는 중에 자리를 뜨면 지금 순위로 결과를 낸다
    if (N.live && N.inMatch && G.state === 'play' && G.player.alive) { N.send({ t: 'dead', by: '', byId: 0, left: 1 }); N.deadSent = true; }   // 판을 나가면 다른 사람에게 알린다(left: 쓰러진 것이 아니라 나갔다)
    N.inMatch = false; G.solo = false;
    G.leaveRoom();
    if (!(N.isHost && N.live)) { G.resetAir(); N.send({ t: 'idle' }); }   // 서버에 알린다: 이제 판 안의 상태는 드물게만 보내 달라
    G.setSky(0);                                               // 대기실은 늘 맑은 낮
    G.state = 'title'; G.hidePanel(); G.padDown();
    if (document.pointerLockElement) document.exitPointerLock();
    if (G.inVR && G.vrHome) G.vrHome();
    G.emit('title');
    ui();
  };
  G.onEnterVR = function () { G.toTitle(); };
  G.onExitVR = function () { G.toTitle(); resize(); };

  const NOTES = {
    ok: '헤드셋을 찾았습니다. 서서 하고, 둘레 1 m는 비워 두세요.',
    none: '이 기기에서는 VR 헤드셋을 찾지 못했습니다. 퀘스트 3의 브라우저로 열면 버튼이 켜집니다.',
    blocked: '이 페이지를 감싼 틀이 VR을 막고 있습니다. 도움말의 "퀘스트 3에서 열기" 순서대로 PC에서 직접 내보내면 됩니다.',
    insecure: 'VR은 https:// 주소에서만 켜집니다.'
  };
  G.checkXR().then((st) => { G.xrState = st; el.btnVR.disabled = st !== 'ok'; el.vrNote.textContent = NOTES[st]; el.vrNote.dataset.state = st; });
  el.btnVR.addEventListener('click', () => {
    if (G.xrState !== 'ok') return;
    el.vrNote.textContent = 'VR을 시작하는 중…';
    G.enterVR().catch((e) => { el.vrNote.textContent = 'VR을 시작하지 못했습니다. ' + (e && e.message ? e.message : ''); });
  });
  el.btnPC.addEventListener('click', () => G.startSolo());
  el.btnAgain.addEventListener('click', () => { if (G.solo || !G.net.on) G.startSolo(); else if (!G.enterRoom(false)) G.toTitle(); });
  el.btnHome.addEventListener('click', () => G.toTitle());
  G.refreshUI = ui;
  window.addEventListener('resize', resize);
  resize(); ui();
  /* 성능 계기: 1초마다 초당 프레임 수, 평균·최악 프레임 간격(ms), 한 프레임에 쓴 계산 시간(ms), 그리기 호출·삼각형 수를 적어 둔다 */
  const perf = (G.perf = { fps: 0, ms: 0, worst: 0, cpu: 0, calls: 0, tris: 0, vr: false, n: 0, acc: 0, w: 0, c: 0 });
  let last = 0, wasFrozen = false;
  function tick(ms) {
    const t0 = performance.now(), raw = ms / 1000 - last;
    const now = ms / 1000, dt = Math.min(0.05, Math.max(0.001, now - last)) * (G.slowK || 1), xr = renderer.xr.isPresenting, P = G.player, s = G.state;
    const frozen = G.paused && (G.solo || !G.net.on);            // 여럿이 있는 곳에서는 멈춤 메뉴를 열어도 시간은 흐른다
    last = now; G.now = now;
    if (frozen !== wasFrozen) { wasFrozen = frozen; if (frozen && G.audio.plane) G.audio.plane(0); }      // 멈춤 메뉴에서는 비행선·보급기 소리도 멈춘다
    if (xr) renderer.xr.updateCamera(camera);                    // 이번 프레임의 머리 자세로 판단한다
    if (!frozen && G.updateFlight) G.updateFlight(dt);          // 비행선부터 옮긴다: 갑판에 탄 사람이 같은 프레임에 따라간다
    if (s === 'title' && !G.inVR) G.updateLobby(dt);            // 개인 대기실: 상갑판의 내 캐릭터를 비춘다
    else if (!frozen) {
      if (G.inVR) G.updateXR(dt); else if (!G.paused) G.updateDesk(dt);
      if (s === 'play') { G.matchT += dt; G.updatePlayer(dt); G.updateItems(dt, now); }
      else if (s === 'room') { G.updatePlayer(dt); G.updateRoom(dt, now); }
      else { G.updateSpec(dt); G.updateWinCam(dt); G.syncPlayer(); if (s === 'over') G.overT += dt; else if (s === 'title') G.updateLobby(dt); }
    }
    G.updateBoard(now);
    if (!frozen) {
      if (G.simLive()) { if (G.puppet()) G.puppetBots(dt); else G.updateBots(dt); }     // 방장은 자기가 쓰러져도 봇을 계속 굴린다
      else if (s === 'lobby' && G.sq.on) G.updatePadMates(dt);
      G.updateVehicles(dt); G.updateZone(dt); G.updateCombat(dt); G.updateFx(dt); G.updateFlora(dt); G.updateGun(dt); G.updateRender(dt);
      G.updateWater(now); G.updateGrass(now); G.updateRain(dt); G.updateBirds(dt); G.updateShip(dt); G.updateNades(dt); G.updateBoom(dt); G.updateAir(dt, now); G.updateSquad(dt); G.checkDecided(dt);
      G.emit('tick', dt, now, s);
    }
    G.net.update(dt); G.updateLod();
    const act = (s === 'play' || s === 'room') && !frozen;
    const fw = s === 'play' && act && G.flightWind ? G.flightWind() : -1;                  // 갑판·자유 낙하·첫 활강의 바람(0 이상이면 이것을 쓴다)
    G.audio.windLevel(fw >= 0 ? fw : (act ? (P.jet ? 0.5 : P.glide ? 0.3 : P.air ? 0.12 : 0) : 0) + (P.hy > 45 && s !== 'over' && !frozen ? 0.06 : 0));   // 비행선 위는 늘 바람이 분다
    if (!frozen) G.updateAmbient(dt);
    G.audio.engine(s === 'play' && !frozen && !!P.vehicle, P.vehicle ? P.vehicle.speed : 0);
    if (G.inVR) G.updateXRUI(dt);
    G.updateBody(dt);                                          // VR에서 내려다보면 보이는 내 몸(VR이 아니면 숨긴다)
    G.updateMap(now); G.updateHud(now);
    scene.matrixWorldAutoUpdate = !xr;                          // VR에서는 바로 아래에서 한 번 재므로 그리기 직전에 또 재지 않는다
    if (xr) { scene.updateMatrixWorld(); renderer.xr.updateCamera(camera); camera.updateMatrixWorld(true); G.updateScopeVR(); G.applyViewScale(); }
    camera.updateWorldMatrix(true, false); G.cullInstances();     // 이번 프레임의 시야로 나무·덤불·바위를 추린다
    G.cullWorld(camera, xr ? 1 : 0.7265 / Math.tan(camera.fov * Math.PI / 360));      // 0.7265 = tan(72°/2): 조준해서 화각이 좁아진 만큼 먼 곳도 촘촘하게
    if (G.draw) G.draw(scene, camera); else renderer.render(scene, camera);      // 화면 마무리(post.js)는 PC에서만 거친다
    if (raw > 0 && raw < 1) { perf.n++; perf.acc += raw; if (raw > perf.w) perf.w = raw; perf.c += performance.now() - t0; }
    if (perf.acc >= 1) {
      perf.fps = Math.round(perf.n / perf.acc); perf.ms = Math.round((perf.acc / perf.n) * 10000) / 10; perf.worst = Math.round(perf.w * 10000) / 10; perf.cpu = Math.round((perf.c / perf.n) * 10) / 10;
      perf.calls = renderer.info.render.calls; perf.tris = renderer.info.render.triangles; perf.vr = xr;
      perf.n = 0; perf.acc = 0; perf.w = 0; perf.c = 0;
      if (G.onPerf) G.onPerf(perf);
    }
  }
  /* 셰이더를 미리 만들어 둔다: 폭발·탄 궤적·보급 상자처럼 숨겨 둔 것이 처음 보이는 순간에 셰이더를 만드느라 화면이 끊기지 않게(헤드셋에서 특히 눈에 띈다) */
  if (G.bots[0]) G.rimAvatar(G.bots[0].av, true);              // 적 윤곽 강조용 셰이더도 지금 만들어 둔다(첫 프레임에 원래 재질로 돌아간다)
  /* 만드는 일은 warm.js가 나란히 시킨다(그동안 불러오는 화면이 멈추지 않는다). 다 되면 첫 프레임부터 돈다 */
  /* 한 프레임에서 무엇이 잘못돼도 화면은 이어진다. three r149는 콜백이 끝난 뒤에야 다음 VR 프레임을 부탁하므로, 한 번 던진 오류가 헤드셋 화면을 영영 멈춘다.
     같은 오류는 한 번만 적고, 잇달아 여러 프레임 나면 알려 준다 */
  const seen = {}, guard = (G.frameErr = { n: 0, run: 0, last: '' });
  function frame(ms, xrf) {
    try { tick(ms, xrf); guard.run = 0; } catch (e) {
      const m = String((e && e.message) || e);
      guard.n++; guard.run++; guard.last = m;
      if (!seen[m]) { seen[m] = 1; console.error('프레임 오류: ' + ((e && e.stack) || m)); }
      if (guard.run === 45) try { G.feed('화면에 문제가 생겼습니다 · 계속되면 새로 고침해 주세요', 'dead'); } catch (q) { /* 알림마저 안 되면 그대로 둔다 */ }
      try { scene.updateMatrixWorld(); if (renderer.xr.isPresenting) { renderer.xr.updateCamera(camera); camera.updateMatrixWorld(true); } renderer.render(scene, camera); } catch (q) { /* 그리기 자체가 잘못됐다 */ }
    }
  }
  const start = () => { G.tick = tick; renderer.setAnimationLoop(frame); };      // tick은 시험할 때 프레임을 손으로 넘길 수 있게 내놓는다(오류가 그대로 보이게 감싸지 않은 것)
  G.warm(start, (n, all) => { const t = document.getElementById('ldStep'); if (t) t.textContent = '빛과 재질을 준비하는 중 ' + n + ' / ' + all; });
})();
