/* 잿빛 고리 · xrmenu — VR 메뉴 한 장: 개인 대기실, 방식 고르기, 꾸미기(실물 크기 거울), 설정(다섯 쪽), 갑판, 출격 안내, 멈춤, 결과(세 쪽), 지켜보기
   두 손 어느 쪽으로든 가리키거나 손끝으로 누른다. 판은 한 장이고 kind에 따라 그림만 바뀐다(1024×768) */
(function () {
  'use strict';
  const G = window.G, S = G.SHIP, P = G.player, PR = G.profile, U = G.XU, C = U.C;
  const W = 1024, H = 768, PW = 1.36, PH = 1.02;
  let p, kind = '', from = '', page = 0, ask = false, fix = null, todo = 0;
  const show = () => { p.dirty = true; p.at = -9; };
  const go = (k, pg) => { kind = k; sure = false; page = pg || 0; ask = false; if (k !== 'spec') p.hgt = 0; show(); };

  /* ── 공통 머리 ── */
  function top(g, title, sub, back) {
    U.glass(p);
    let x = 40;
    if (back) { U.btn(p, 28, 30, 84, 76, { ic: 'v_back', id: 'back', act: back }); x = 136; }
    U.tx(g, title, x, 87, 52, { w: 800 });
    if (sub) U.tx(g, sub, W - 36, 84, 27, { w: 600, a: 'right', c: C.dim, m: 480 });
  }
  const box = (g, x, y, w, h) => { U.rr(g, x, y, w, h, 16); g.fillStyle = C.card; g.fill(); };
  function level(g, x, y, r, lv) {                             // 레벨: 육각 배지
    g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(0.5236 + i * 1.0472) * r, y + Math.sin(0.5236 + i * 1.0472) * r); g.closePath(); g.fillStyle = C.ember; g.fill();
    U.tx(g, lv, x, y + r * 0.27, r * 0.74, { f: U.FM, a: 'center', c: C.ink });
  }
  const modeName = () => (G.modeLabel ? G.modeLabel() : G.MODES && G.opt.mode && G.MODES[G.opt.mode] ? G.MODES[G.opt.mode].name : G.opt.squad ? '분대전 ' + (G.sq.size || 3) + '인' : '개인전');
  const novice = () => !!G.vrGuide && !G.vrGuide.done() && PR.st.games < 3;
  /* 헤드셋에서는 글자를 치기 어려우므로 이름을 뽑아서 짓는다 */
  const NA = ['고요한', '날쌘', '느긋한', '용감한', '졸린', '단단한', '엉뚱한', '새벽의', '바람 탄', '배고픈', '말 없는', '반짝이는', '산을 넘은', '비 맞은', '겁 없는', '꾸준한'], NB = ['감자', '등대', '구름', '도토리', '나침반', '호랑이', '달팽이', '두부', '회오리', '조약돌', '고래', '우산', '번개', '돛단배', '밤송이', '여행자'];
  function rename() { let s = PR.name; while (s === PR.name) s = NA[(Math.random() * NA.length) | 0] + ' ' + NB[(Math.random() * NB.length) | 0]; PR.name = s.slice(0, 16); G.saveProfile(); }
  const again = () => { if (G.solo || !G.net.on) G.startSolo(); else if (!G.enterRoom(false)) G.toTitle(); };

  const PAGE = {
    /* ── 개인 대기실 ── */
    home(g) {
      const N = G.net, st = PR.st, lv = G.levelOf(st.xp);
      U.glass(p); level(g, 92, 92, 58, lv.lv);
      U.tx(g, PR.name || '이름 없는 생존자', 172, 82, 44, { w: 800, m: 460 }); U.tx(g, '경기 ' + st.games + ' · 우승 ' + st.wins + ' · 처치 ' + st.kills, 174, 124, 26, { w: 600, c: C.dim });
      U.tx(g, G.clockText(), W - 40, 82, 36, { f: U.FM, a: 'right' }); U.tx(g, '다음 레벨까지 ' + (lv.need - lv.into), W - 40, 124, 25, { w: 600, a: 'right', c: C.dim }); U.bar(g, 172, 142, W - 212, 10, lv.into / lv.need, C.amber);
      U.btn(p, 32, 176, 560, 150, { t: '출격', s: '봇과 겨루는 판 · 바로 시작', ic: 'v_play', main: true, off: N.isHost && N.live, act: () => G.startSolo(), size: 60, sz: 27, id: 'go' });
      U.btn(p, 608, 176, 384, 150, { t: modeName(), s: '경기 방식 고르기', ic: 'v_squad', a: 'left', act: () => { from = 'home'; go('mode'); }, size: 38, sz: 25, id: 'mode' });
      const B = [['함께 하기', N.on ? (N.room ? '방 ' + N.room : G.others.length ? '열린 방 · ' + (G.others.length + 1) + '명' : '출격 대기실') : '서버 연결 없음', 'v_say', () => (G.netMenu ? G.netMenu() : G.enterRoom(false)), !N.on], ['훈련장', '갑판 사격장', 'v_goal', () => G.enterRoom(true)], ['꾸미기', '큰 거울 앞에서', 'v_look', () => { from = 'home'; go('look'); }], ['설정', '편안함 · 조작', 'v_gear', () => { from = 'home'; go('opts', G.XU.lastPage || 0); }],
        ['처음 배우기', G.vrGuide && G.vrGuide.done() ? '다시 해 보기' : novice() ? '여기부터' : '열 걸음 과정', 'v_book', () => G.vrGuide && G.vrGuide.start()], ['모음', '마감 · 몸짓', 'v_crate', () => { from = 'home'; go('col'); }], ['조작표', '단추 그림', 'v_hand', () => { from = 'home'; go('pads'); }], ['VR 나가기', '', 'v_exit', () => G.exitVR()]];
      B.forEach((b, i) => { const r = i < 4 ? 0 : 1, n = 4, w = (960 - (n - 1) * 12) / n; U.btn(p, 32 + (r ? i - 4 : i) * (w + 12), r ? 460 : 342, w, 106, { t: b[0], s: b[1], ic: b[2], act: b[3], off: b[4], size: 30, sz: 22, a: 'left', on: false, mark: i === 4 && novice() }); });
      U.tx(g, '오늘의 임무', 40, 608, 26, { w: 800, c: C.dim });
      G.missions().slice(0, 3).forEach((m, i) => { const x = 32 + i * 324; box(g, x, 624, 312, 108); U.ic(g, m.done ? 'v_check' : 'v_goal', x + 36, 664, 36, m.done ? C.blue : C.paper); U.tx(g, m.text, x + 66, 660, 25, { w: 700, m: 232 }); U.tx(g, m.done ? '끝냄 · +' + m.xp : Math.min(m.prog, m.goal) + ' / ' + m.goal + ' · +' + m.xp, x + 66, 692, 23, { w: 600, c: C.dim }); U.bar(g, x + 18, 708, 276, 10, m.prog / m.goal, m.done ? C.blue : C.amber); });
    },
    /* ── 방식 ── */
    mode(g) {
      top(g, '경기 방식', '지금 · ' + modeName(), back);
      const M = G.MODES, L = M ? (G.MODE_LIST || Object.keys(M)).filter((k) => M[k] && !M[k].room) : ['squad', 'solo'], n = L.length, h = Math.min(116, (H - 150) / n - 12);
      L.forEach((k, i) => {
        const y = 134 + i * (h + 12), q = M ? M[k] : k === 'squad' ? { name: '분대전', size: G.sq.size || 3, n: G.cfg.BOTS + 1, desc: '동료 봇과 한 분대. 쓰러진 동료를 일으켜 세운다.' } : { name: '개인전', size: 1, n: G.cfg.BOTS + 1, desc: '저마다 혼자. 쓰러지면 거기서 끝이다.' };
        const on = M ? G.opt.mode === k : !!G.opt.squad === (k === 'squad'), col = on ? C.ink : C.paper, sz = q.sizes, qs = k === 'quick' && G.opt.quickSize ? G.opt.quickSize : q.size;
        U.rr(g, 32, y, 960, h, 16); g.fillStyle = on ? C.paper : C.card; g.fill(); g.lineWidth = 2.5; g.strokeStyle = on ? C.paper : C.line; g.stroke();
        U.hot(p, 32, y, 960, h, { id: 'm' + k, act: () => { if (M) G.setOpt('mode', k); else G.setOpt('squad', k === 'squad'); } });
        for (let j = 0; j < Math.min(4, qs); j++) U.ic(g, 'v_one', 74 + (j % 2) * 34 - (qs > 1 ? 0 : -17), y + h / 2 + (qs > 2 ? (j < 2 ? -19 : 21) : 0), 38, on ? C.ink : C.amber);
        /* 설명이 한 줄에 다 안 들어가면 글자를 줄이지 않고 두 줄로 쓴다 */
        const dw = sz && on ? 530 : 800, dc = { w: 600, c: on ? 'rgba(26,14,8,0.82)' : C.dim }; g.font = '600 24px ' + G.FB; const two = g.measureText(q.desc).width > dw;
        U.tx(g, q.name, 160, y + h * (two ? 0.36 : 0.45), 36, { w: 800, c: col }); if (two) U.wrap(g, q.desc, 160, y + h * 0.64, 24, dw, h * 0.26, dc); else U.tx(g, q.desc, 160, y + h * 0.8, 24, dc);
        U.tx(g, q.n + '명 · ' + (qs > 1 ? qs + '인 ' + (qs === 2 ? '조' : '분대') : '혼자'), sz && on ? 700 : 964, y + h * (two ? 0.36 : 0.45), 26, { w: 700, a: 'right', c: col });
        if (sz && on) sz.forEach((v, j) => { const x = 716 + j * 90; U.rr(g, x, y + 12, 82, h - 24, 12); g.fillStyle = v === qs ? C.ember : 'rgba(26,14,8,0.12)'; g.fill(); U.tx(g, v === 1 ? '혼자' : v + '인', x + 41, y + h / 2 + 10, 28, { w: 800, a: 'center', c: C.ink }); U.hot(p, x, y + 12, 82, h - 24, { id: 'q' + v, act: () => G.setOpt('quickSize', v) }); });
      });
    },
    /* ── 꾸미기 ── */
    look(g) {
      const T = [['얼굴 · 머리', ['skin', 'face', 'hat', 'hair', 'acc']], ['옷', ['outfit', 'jacket', 'bottom', 'pants', 'shoes']], ['몸 · 장비', ['body', 'vest', 'helm', 'pack']]];
      top(g, '꾸미기', '', back);
      U.btn(p, 440, 30, 552, 76, { t: PR.name || '이름 없는 생존자', s: '누르면 다른 이름을 뽑습니다', ic: 'v_tag', id: 'name', a: 'left', size: 30, sz: 21, act: rename });
      T.forEach((t, i) => U.btn(p, 32 + i * 324, 130, 312, 72, { t: t[0], id: 't' + i, on: page === i, size: 30, act: () => go('look', i) }));
      T[page][1].forEach((k, i) => {
        const n = G.LOOK_KEYS.indexOf(k), y = 220 + i * 88, L = G.LOOKS[k], v = PR.look[n];
        if (n < 0 || !L) return;
        const turn = (d) => () => { const v1 = (PR.look[n] + d + L.length) % L.length; if (k === 'face' && G.pickFace) G.pickFace(v1); else PR.look[n] = v1; G.saveProfile(); };
        box(g, 32, y, 960, 78); U.tx(g, G.LOOK_NAMES[k], 56, y + 50, 29, { w: 700, c: C.dim, m: 210 });
        U.btn(p, 280, y + 6, 92, 66, { ic: 'v_left', id: k + '-', act: turn(-1) }); U.btn(p, 890, y + 6, 92, 66, { ic: 'v_right', id: k + '+', act: turn(1) });
        const c = L[v], col = typeof c === 'number' && c > 255;
        if (col) { g.fillStyle = '#' + ('00000' + (c & 0xffffff).toString(16)).slice(-6); U.rr(g, 392, y + 16, 60, 46, 10); g.fill(); g.lineWidth = 3; g.strokeStyle = C.paper; g.stroke(); }
        U.tx(g, G.lookName(n), col ? 474 : 396, y + 51, 31, { w: 800, m: col ? 290 : 368 }); U.tx(g, v + 1 + '/' + L.length, 872, y + 49, 25, { f: U.FM, a: 'right', c: C.dim });
      });
      U.btn(p, 32, 672, 312, 72, { t: '왼쪽으로 돌리기', ic: 'v_turn', id: 'tl', size: 27, act: () => G.lobbyTurn(-0.8) }); U.btn(p, 356, 672, 312, 72, { t: '돌려세우기', ic: 'v_flip', id: 'tr', size: 27, act: () => G.lobbyTurn(Math.PI) });
      U.btn(p, 680, 672, 312, 72, { t: '아무거나', ic: 'v_star', id: 'rnd', size: 27, act: () => { if (G.rollLook) G.rollLook(T[page][1]); else T[page][1].forEach((k) => { const n = G.LOOK_KEYS.indexOf(k); if (n >= 0) PR.look[n] = (Math.random() * G.LOOKS[k].length) | 0; }); G.saveProfile(); } });
    },
    /* ── 설정 ── 왼쪽 쪽 이름, 오른쪽 줄마다 이름·설명과 고르는 단추 */
    opts(g) {
      const T = tabs();
      page = Math.min(page, T.length - 1); U.lastPage = page;
      top(g, '설정', '바꾸는 대로 저장됩니다', back);
      T.forEach((t, i) => U.btn(p, 28, 130 + i * 100, 212, 90, { t: t[0], ic: t[1], id: 'p' + i, on: page === i, a: 'left', size: 28, act: () => go('opts', i) }));
      const rp = Math.min(100, (H - 130 - 8) / T[page][2].length), rh = rp - 10, bh = rh - 18, tz = rh < 86 ? 27 : 30, m = rh / 2;      // 줄이 많은 쪽은 간격을 줄여 판 안에 다 넣는다
      T[page][2].forEach((r, i) => {
        const y = 130 + i * rp, v = r.get ? r.get() : U.opt(r.k);
        box(g, 256, y, 740, rh); U.tx(g, r.n, 278, y + (r.d ? m - 5 : m + 11), tz, { w: 800, m: 344 }); if (r.d) U.tx(g, r.d, 278, y + m + 27, 22, { w: 600, c: C.dim, m: 352 });
        if (r.act) { U.btn(p, 640, y + 9, 344, bh, { t: r.b, id: r.n, size: 28, act: r.act }); return; }
        if (r.max) { U.slider(p, 640, y + 8, 250, bh + 2, v / r.max, { id: r.k, n: r.steps, set: (k) => { const q = Math.round(k * r.max * 100) / 100; if (q !== U.opt(r.k)) { U.setOpt(r.k, q); if (r.steps) G.haptic('right', 0.2, 12); } } }); U.tx(g, r.f(v), 980, y + m + 11, 28, { f: U.FM, a: 'right' }); return; }
        const n = Math.max(0, r.v.indexOf(v)), set = (d) => () => { const q = r.v[(n + d + r.v.length) % r.v.length]; if (r.set) r.set(q); else U.setOpt(r.k, q); };
        if (r.v.length === 2) { for (let j = 0; j < 2; j++) U.btn(p, 640 + j * 174, y + 9, 170, bh, { t: r.l[j], id: r.k + j, on: n === j, size: 27, act: () => { if (r.set) r.set(r.v[j]); else U.setOpt(r.k, r.v[j]); } }); return; }
        U.btn(p, 640, y + 9, 72, bh, { ic: 'v_left', id: r.k + '-', act: set(-1) }); U.btn(p, 912, y + 9, 72, bh, { ic: 'v_right', id: r.k + '+', act: set(1) });
        U.tx(g, r.l[n], 812, y + m + 3, tz - 1, { w: 800, a: 'center', m: 188 });
        for (let j = 0; j < r.v.length; j++) { g.fillStyle = j === n ? C.amber : C.faint; const w = Math.min(26, 170 / r.v.length - 5), x = 812 - (r.v.length * (w + 5)) / 2 + j * (w + 5); g.fillRect(x, y + m + 19, w, j === n ? 8 : 4); }
      });
    },
    pads(g) {
      top(g, '조작표', G.opt.lefty ? '왼손잡이 배치' : '오른손잡이 배치', back);
      if (U.pads) { U.pads(g, 24, 118, W - 48, 506); U.padsMore(g, 24, 640, W - 48, 108); }
    },
    /* ── 갑판 ── 멀리서도 읽히게 크게 */
    room(g) {
      const R = G.room, N = G.net;
      top(g, G.solo ? '훈련장' : '출격 대기실', G.solo ? '' : modeName());
      U.wrap(g, R.stateTxt || (G.solo ? '과녁을 쏘고, 물건을 던지고, 난간을 넘어 보세요' : ''), 40, 146, 32, W - 80, 40, { c: C.paper });
      U.btn(p, 32, 206, 960, 176, { t: R.act || '준비', ic: 'v_play', main: true, off: R.count > 0 || N.wantJoin, act: () => G.roomAct(), size: 68, id: 'act' });
      const B = [['처음 배우기', 'v_book', () => G.vrGuide && G.vrGuide.start(), !G.solo], ['설정', 'v_gear', () => { from = 'room'; go('opts', U.lastPage || 0); near(); }], ['개인 대기실', 'v_exit', () => G.toTitle()]];
      if (R.lead) B[0] = ['방식 · ' + (R.modeTxt || modeName()), 'v_squad', () => G.roomMode()];
      if (R.votes) B.splice(R.lead ? 1 : 0, R.lead ? 0 : 1, ['지역 투표 · ' + R.votes.split(' · 누르면')[0], 'v_map', () => G.roomVote()]);      // 번개전이 열릴 지역
      const st = B.length > 3 ? 87 : 116;
      B.forEach((b, i) => U.btn(p, 32, 398 + i * st, 960, st - 12, { t: b[0], ic: b[1], act: b[2], off: b[3], size: st < 100 ? 40 : 46, id: 'r' + i }));
    },
    /* ── 출격 직전 ── */
    lobby(g) {
      const n = G.matchTotal || G.cfg.BOTS + 1;
      top(g, '출격 준비', modeName() + ' · ' + n + '명');
      if (U.pads) U.pads(g, 24, 118, W - 48, 540);
      U.rr(g, 32, 668, 960, 76, 16); g.fillStyle = C.ember; g.fill(); U.tx(g, '총 든 손 방아쇠를 당기면 시작합니다', W / 2, 718, 36, { w: 800, a: 'center', c: C.ink });
    },
    /* ── 멈춤 ── */
    pause(g) {
      const solo = G.solo || !G.net.on;
      top(g, solo ? '멈춤' : '메뉴', solo ? '시간이 멈춰 있습니다' : '경기는 계속되고 있습니다');
      if (ask) {
        const room = G.state === 'room';
        U.ic(g, 'v_warn', W / 2, 220, 100, C.amber); U.tx(g, room ? '갑판에서 나갈까요?' : '이 판을 그만둘까요?', W / 2, 336, 48, { w: 800, a: 'center' }); U.tx(g, room ? '언제든 다시 올 수 있습니다' : '지금 순위로 끝나고, 돌아올 수 없습니다', W / 2, 390, 30, { w: 600, a: 'center', c: C.dim });
        U.btn(p, 32, 470, 474, 140, { t: '계속하기', ic: 'v_play', main: true, size: 42, act: () => pause(false) }); U.btn(p, 518, 470, 474, 140, { t: '나가기', ic: 'v_exit', size: 42, act: () => { pause(false); G.toTitle(); } });
        return;
      }
      U.btn(p, 32, 134, 960, 160, { t: '계속하기', ic: 'v_play', main: true, size: 60, act: () => pause(false) });
      U.btn(p, 32, 310, 474, 130, { t: '설정', s: '편안함 · 조작 · 글자 크기', ic: 'v_gear', size: 38, sz: 25, act: () => { from = 'pause'; go('opts', U.lastPage || 0); } }); U.btn(p, 518, 310, 474, 130, { t: '조작표', s: '단추 그림', ic: 'v_hand', size: 38, sz: 25, act: () => { from = 'pause'; go('pads'); } });
      U.btn(p, 32, 456, 474, 130, { t: '나가기', s: '개인 대기실로', ic: 'v_exit', size: 38, sz: 25, act: () => { ask = true; } });
      if (G.vrCalibrate) U.btn(p, 518, 456, 474, 130, { t: '키 다시 맞추기', s: '곧게 서서 누르세요', ic: 'v_up', size: 38, sz: 25, act: () => { G.vrCalibrate(); pause(false); } });
      else U.btn(p, 518, 456, 474, 130, { t: '처음 배우기', s: '훈련장으로 갑니다', ic: 'v_book', size: 38, sz: 25, off: G.state !== 'room', act: () => { pause(false); if (G.vrGuide) G.vrGuide.start(); } });
      if (G.state === 'play') { box(g, 32, 606, 960, 130); [['지난 시간', G.fmtTime(G.matchT)], [G.sq.on ? '남은 ' + G.teamWord() : '생존', G.sq.on ? G.squadsAlive() : G.aliveCount()], ['처치', P.kills], ['준 피해', Math.round(P.dealt)]].forEach((r, i) => { U.tx(g, r[0], 64 + i * 236, 648, 26, { w: 700, c: C.dim }); U.tx(g, r[1], 64 + i * 236, 708, 46, { f: U.FM, m: 200 }); }); }
    },
    over: over, spec: spec,
    col(g) { if (G.vrCol) G.vrCol(g, { p: p, top: top, box: box, back: back, show: show }); }
  };
  G.vrMenuKind = () => (p && p.open ? kind : '');

  let sure = false;
  function reset() {
    if (!sure) { sure = true; return; }
    sure = false; const L = G.opt.lefty, md = G.opt.mode;
    if (G.resetOpts) G.resetOpts();
    for (const k in U.DEF) U.setOpt(k, U.DEF[k]);
    G.setOpt('lefty', L); if (md !== undefined) G.setOpt('mode', md);
    G.vrToast('설정을 처음 값으로 되돌렸습니다', 'pick');
  }
  /* ── 설정의 목록 ── n 이름, d 설명, k 설정 이름, v 값, l 값 이름. max가 있으면 미는 막대 */
  const YES = { v: [true, false], l: ['켬', '끔'] };
  function tabs() {
    const has = (o) => o !== undefined;
    return [
      ['편안함', 'v_heart', [
        { n: '돌기', d: '끊어 돌면 덜 어지럽습니다', k: 'turn', v: [30, 45, 90, 0], l: ['30°씩', '45°씩', '90°씩', '부드럽게'] },
        { n: '움직일 때 시야 가림', d: '둘레를 어둡게 해 멀미를 줄입니다', k: 'vrVign', v: [0, 1, 2, 3], l: ['끔', '약하게', '보통', '세게'], set: (v) => { U.setOpt('vrVign', v); U.setOpt('vignette', v > 0); } },
        Object.assign({ n: '앉아서 하기', d: '선 키만큼 눈을 올려 줍니다', k: 'vrSeat' }, YES),
        { n: '웅크리기', d: '실제로 몸을 낮추어도 되는가', k: 'vrCrouch', v: [0, 1], l: ['몸과 단추', '단추만'] },
        G.vrCalibrate ? { n: '키 맞추기', d: '곧게 서서 누르세요', b: '지금 맞추기', act: () => G.vrCalibrate() } : null,
        G.vrCalibrate ? { n: '눈높이 더하기', d: '의자나 책상이 걸릴 때', k: 'vrHeight', v: [-20, -10, 0, 10, 20, 30], l: ['-20 cm', '-10 cm', '그대로', '+10 cm', '+20 cm', '+30 cm'], get: () => (has(G.opt.vrHeight) ? G.opt.vrHeight : 0) } : null].filter(Boolean)],
      ['조작', 'v_hand', [
        { n: '총 드는 손', d: '손목판과 메뉴도 함께 바뀝니다', k: 'lefty', v: [false, true], l: ['오른손', '왼손'] },
        { n: '재장전', d: '손으로 탄창을 갈거나 단추 하나로', k: 'vrReload', v: [1, 0], l: ['손으로', '단추로'] },
        { n: '어깨 받침', d: '개머리판을 어깨에 댄 듯 떨림을 줄입니다', k: 'vrStock', v: [0, 1], l: ['끔', '켬'], get: () => G.opt.vrStock | 0 },
        G.XRPRESETS ? { n: '단추 배치', d: G.XRPRESETS[G.opt.vrPad | 0] && G.XRPRESETS[G.opt.vrPad | 0].note, k: 'vrPad', v: G.XRPRESETS.map((q, i) => i), l: G.XRPRESETS.map((q) => q.name), get: () => G.opt.vrPad | 0 } : null,
        { n: '줄타기', d: '느리거나 짧으면 덜 어지럽습니다', k: 'vrSlide', v: [0, 1, 2], l: ['보통', '천천히', '짧게'], get: () => G.opt.vrSlide | 0 },
        G.XRPRESETS ? { n: '걷는 방향', d: '지도 든 손이 가리키는 쪽도 됩니다', k: 'vrDir', v: [0, 1], l: ['보는 쪽', '손 쪽'], get: () => G.opt.vrDir | 0 } : null,
        G.XRPRESETS ? { n: '팔 흔들어 달리기', d: '두 팔을 번갈아 흔들면 달립니다', k: 'vrRun', v: [1, 0], l: ['켬', '끔'], get: () => G.opt.vrRun | 0 } : null,
        Object.assign({ n: '총의 조준선', d: '총구에서 나가는 붉은 선과 점', k: 'vrLaser' }, YES)].filter(Boolean)],
      ['글자 · 색', 'v_eye', [
        { n: '글자 크기', d: '손목판 · 알림 · 메뉴', k: 'vrText', v: [0.85, 1, 1.2, 1.4], l: ['작게', '보통', '크게', '아주 크게'] },
        Object.assign({ n: '소리 자막', d: '총성 · 발소리 · 폭발의 방향을 글로', k: 'vrCap' }, YES), Object.assign({ n: '도움말', d: '상황에 맞는 짧은 안내', k: 'vrTips' }, YES),
        Object.assign({ n: '색 구분 보정', d: '파랑 · 노랑과 모양으로 나눕니다', k: 'cvd' }, YES), { n: '적 윤곽 강조', k: 'rim', v: [0, 1, 2], l: ['끔', '약하게', '뚜렷하게'] }, { n: '적 윤곽 색', k: 'rimCol', v: [0, 1, 2, 3, 4], l: ['자동', '흰색', '노랑', '하늘색', '분홍'] }]],
      ['화면', 'v_screen', [
        { n: '선명도', d: '다음에 VR로 들어올 때 바뀝니다', k: 'vrScale', v: [0.8, 1, 1.2], l: ['가볍게', '보통', '선명'] }, Object.assign({ n: '화질 자동 조절', d: '느려지면 알아서 낮춥니다', k: 'autoQ' }, YES), { n: '그림자', k: 'shadow', v: [0, 1, 2], l: ['끔', '선명', '부드럽게'] },
        { n: '모두 처음 값으로', d: sure ? '정말이면 한 번 더 누르세요' : '총 드는 손과 경기 방식은 그대로 둡니다', b: sure ? '네, 되돌립니다' : '되돌리기', act: reset }]],
      ['소리 · 봇', 'v_ear', [
        { n: '소리 크기', k: 'volume', max: 1, steps: 10, f: (v) => Math.round(v * 100) + '%' }, { n: '음악 크기', k: 'volMusic', max: 1, steps: 10, f: (v) => Math.round(v * 100) + '%' }, { n: '싸우는 동안 음악', d: '자동은 VR에서 끕니다', k: 'musFight', v: [2, 1, 0], l: ['자동', '켬', '끔'] }, { n: '소리 고리', d: '들리는 방향을 가슴 앞에 그립니다', k: 'sndRing', v: [0, 1, 2], l: ['끔', '적', '모두'] }, { n: '진동 세기', d: '맞을 때 · 쏠 때 · 누를 때', k: 'vrHaptic', v: [0, 0.5, 1, 1.5], l: ['끔', '약하게', '보통', '세게'], set: (v) => { U.setOpt('vrHaptic', v); G.haptic('right', 0.6, 80); G.haptic('left', 0.6, 80); } }, { n: '상대 봇의 세기', d: '혼자 하는 판에 적용됩니다', k: 'diff', v: [0, 1, 2], l: ['쉬움', '보통', '어려움'] }]]];
  }

  /* ── 결과 ── 스스로 적어 둔 이번 판의 기록으로 세 쪽을 그린다 */
  const RL = { by: {}, zone: [0, 0, 0], far: 0, took: 0, path: [], ev: [], tl: [], walk: 0, ride: 0, x: 0, z: 0, t: 0 };
  const log = (ic, s) => { if (RL.tl.length < 60) RL.tl.push([G.matchT, ic, s]); };
  const wn = (w) => (G.WEAPONS[w] ? G.WEAPONS[w].name : (G.lootName && w && G.lootName(w)) || w || '');
  G.on('match', () => { RL.by = {}; RL.zone = [0, 0, 0]; RL.far = RL.took = 0; RL.path = []; RL.ev = []; RL.tl = []; RL.walk = RL.ride = 0; RL.x = P.hx; RL.z = P.hz; });
  G.on('hit', (e) => { if (G.state !== 'play') return; if (e.zone === 'head') RL.zone[0]++; else if (e.zone === 'body') RL.zone[1]++; else if (e.zone === 'limb') RL.zone[2]++; if ((e.dist || 0) > RL.far) RL.far = e.dist; });
  const byGun = () => { const o = {}; let s = 0; for (const k in P.byW || {}) s += P.byW[k]; const f = P.dealt > 0 && s > P.dealt ? P.dealt / s : 1; for (const k in P.byW || {}) o[wn(k)] = P.byW[k] * f; return o; };      // 합이 '준 피해'와 맞게
  G.on('hurt', (e) => { const n = e.by ? (e.by.isStorm ? '재 폭풍' : e.by.name || '알 수 없음') : '떨어짐·폭발'; const d = Math.max(0, (e.dmg || 0) + Math.min(0, P.hp)); RL.by[n] = (RL.by[n] || 0) + d; RL.took += d; });
  G.on('kill', (e) => { if (e.mine && e.b) RL.ev.push([e.b.x, e.b.z, 0]); if (e.mine && e.b) log('v_kill', e.b.name + ' · ' + wn(e.weapon) + (e.dist ? ' ' + Math.round(e.dist) + ' m' : '')); });
  G.on('zone', (ph, st) => { if (st === 'shrink' && G.state === 'play') log('v_storm', ph + 1 + '번째 수축'); });
  G.on('over', (R) => { RL.path.push([P.hx, P.hz, 0]); RL.ev.push([P.hx, P.hz, R.win ? 2 : 1]); });
  G.on('over', (R) => log(R.win ? 'v_star' : 'v_x', R.win ? '마지막까지 살아남음' : G.causeText(R.by)));

  U.pages = { PAGE: PAGE, go: go, show: show, top: top, get kind() { return kind; }, get panel() { return p; }, get open() { return !!p && p.open; } };      // 다른 묶음이 쪽을 보탤 때 쓴다(netvr.js)
  const canWatch = () => { const R = G.result; if (!R || R.win) return false; return !R.pending && G.net.live && !G.solo ? false : pool().length > 0; };
  function over(g) {
    const R = G.result || { rank: 0, total: 0, kills: 0 }, gn = R.gain;
    U.glass(p);
    U.tx(g, G.resultTitle(R), 40, 108, 76, { f: U.FD, w: 400, c: R.win ? C.amber : C.paper, m: 610 }); U.tx(g, G.resultLine(R), 42, 152, 25, { w: 600, c: C.dim, m: 700 });
    U.tx(g, R.pending ? '교전 중' : '#' + R.rank, W - 40, 104, R.pending ? 52 : 80, R.pending ? { w: 800, a: 'right' } : { f: U.FM, w: 700, a: 'right' }); U.tx(g, R.pending ? G.teamWord(R.size) + '의 결과를 기다립니다' : R.total + (R.sq ? G.teamWord(R.size) + ' 가운데' : '명 가운데'), W - 40, 152, 25, { w: 600, a: 'right', c: C.dim });
    ['요약', '경과', '피해'].forEach((t, i) => U.btn(p, 32 + i * 324, 172, 312, 62, { t: t, id: 'o' + i, on: page === i, size: 28, act: () => go('over', i) }));
    if (page === 0) {
      [['처치', R.kills], ['준 피해', R.dealt], ['받은 피해', Math.round(RL.took)], ['명중률', R.acc + '%'], ['버틴 시간', G.fmtTime(R.time || 0)], ['걸은 거리', Math.round(RL.walk) + ' m'], ['차로 간 거리', Math.round(RL.ride) + ' m'], [R.sq ? '일으킨 동료' : '기절시킴', R.sq ? R.revives : R.knocks]].forEach((r, i) => { const x = 32 + (i % 4) * 243, y = 250 + ((i / 4) | 0) * 124; box(g, x, y, 231, 112); U.tx(g, r[0], x + 18, y + 38, 25, { w: 700, c: C.dim }); U.tx(g, r[1] === undefined ? 0 : r[1], x + 18, y + 92, 42, { f: U.FM, m: 198 }); });
      if (R.sq) { const ms = G.sqMates(); U.tx(g, G.teamWord(R.size) + ' · ' + ms.map((m) => m.name + (m.alive ? (m.down ? '(기절)' : '(생존)') : '(쓰러짐)')).join('  '), 40, 530, 25, { w: 700, m: W - 80 }); }
    } else if (page === 1) {
      const T = Math.max(1, R.time || 1), x0 = 56, x1 = 588, y = 304;
      g.fillStyle = C.line; g.fillRect(x0, y - 3, x1 - x0, 6);
      for (let m = 0; m <= T / 60; m += Math.max(1, Math.ceil(T / 480))) { const x = x0 + ((x1 - x0) * m * 60) / T; g.fillRect(x - 1.5, y - 10, 3, 20); U.tx(g, m + '분', x, y + 42, 22, { w: 600, a: 'center', c: C.dim }); }
      for (const e of RL.tl) { const x = x0 + ((x1 - x0) * Math.min(e[0], T)) / T; U.ic(g, e[1], x, y - 28, 32, e[1] === 'v_kill' ? C.amber : C.paper); }
      const L = RL.tl.slice(-5);
      if (!L.length) U.tx(g, '적힌 일이 없습니다', 322, 440, 28, { a: 'center', c: C.dim });
      L.forEach((e, i) => { const x = 40, yy = 384 + i * 38; U.tx(g, G.fmtTime(e[0]), x, yy, 24, { f: U.FM, c: C.dim }); U.ic(g, e[1], x + 102, yy - 9, 28, C.paper); U.tx(g, e[2], x + 126, yy, 25, { w: 700, m: 420 }); });
      track(g, 624, 246, 368);
    } else {
      const bars = (o, x, t, col) => { const L = Object.keys(o).map((k) => [k, o[k]]).sort((a, b) => b[1] - a[1]).slice(0, 4), mx = L.length ? L[0][1] : 1; U.tx(g, t, x, 282, 27, { w: 800, c: C.dim }); if (!L.length) U.tx(g, '없음', x, 330, 28, { c: C.dim }); L.forEach((r, i) => { const y = 298 + i * 48; U.tx(g, r[0], x, y + 32, 26, { w: 700, m: 190 }); U.bar(g, x + 206, y + 14, 160, 20, r[1] / mx, col); U.tx(g, Math.round(r[1]), x + 446, y + 33, 26, { f: U.FM, a: 'right' }); }); };
      bars(byGun(), 40, '준 피해 · 무기', C.amber); bars(RL.by, 532, '받은 피해 · 누구에게서', C.blue);
      const Z = RL.zone, n = Z[0] + Z[1] + Z[2];
      box(g, 32, 496, 960, 54); U.tx(g, '맞힌 곳', 54, 532, 26, { w: 800, c: C.dim });
      [['머리', Z[0]], ['몸', Z[1]], ['팔다리', Z[2]]].forEach((q, i) => U.tx(g, q[0] + ' ' + q[1] + '번' + (n && i < 2 ? '(' + Math.round((q[1] / n) * 100) + '%)' : ''), 168 + i * 206, 532, 26, { w: 700, m: 180 }));
      U.tx(g, '가장 먼 명중 ' + Math.round(RL.far) + ' m', 970, 532, 26, { w: 700, a: 'right', m: 220 });
    }
    if (gn) { U.tx(g, '경험치 +' + gn.xp + ' · 레벨 ' + gn.lv + (gn.up ? ' 달성' : ''), 40, 584, 28, { w: 800 }); U.bar(g, 392, 568, page === 1 ? 210 : W - 432, 14, gn.into / gn.need, C.amber); }
    const cw = canWatch(), n = cw ? 3 : 2, w = (960 - (n - 1) * 12) / n, B = [[!G.solo && G.net.on ? '출격 대기실로' : '다시 하기', 'v_play', again], ['개인 대기실', 'v_back', () => G.toTitle()], [G.result && G.result.pending ? '동료 지켜보기' : '지켜보기', 'v_eye', () => watch(0)]];
    if (cw && G.result.pending) B.unshift(B.pop());            // 동료가 싸우는 중이면 지켜보기가 먼저다
    for (let i = 0; i < n; i++) U.btn(p, 32 + i * (w + 12), 620, w, 118, { t: B[i][0], ic: B[i][1], main: i === 0, act: B[i][2], size: 34, id: 'b' + i });
  }

  /* 지나온 길: 다닌 곳이 꽉 차게 지도를 당겨 그 위에 길과 일어난 곳을 찍는다. 걸은 길은 이은 선, 탄 길은 점선 */
  function track(g, x, y, w) {
    const L = RL.path;
    U.rr(g, x, y, w, w, 14); g.fillStyle = C.card; g.fill();
    if (L.length < 2 || !G.chart) { U.tx(g, '남은 발자취가 없습니다', x + w / 2, y + w / 2, 25, { a: 'center', c: C.dim }); return; }
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (const q of L) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); }
    const S = G.cfg.SIZE, span = G.clamp(Math.max(b - a, d - c) * 1.25, 160, S), l = G.clamp((a + b) / 2 - span / 2, -S / 2, S / 2 - span), t = G.clamp((c + d) / 2 - span / 2, -S / 2, S / 2 - span), k = G.MAPRES / S, X = (v) => x + ((v - l) / span) * w, Y = (v) => y + ((v - t) / span) * w;
    g.save(); U.rr(g, x, y, w, w, 14); g.clip(); g.drawImage(G.chart, (l + S / 2) * k, (t + S / 2) * k, span * k, span * k, x, y, w, w);
    g.lineJoin = g.lineCap = 'round';
    for (const pass of [0, 1]) for (let i = 1; i < L.length; i++) { if (pass && L[i][2]) g.setLineDash([3, 13]); else g.setLineDash([]); g.lineWidth = pass ? 5 : 11; g.strokeStyle = pass ? '#ffffff' : 'rgba(15,20,23,0.8)'; g.beginPath(); g.moveTo(X(L[i - 1][0]), Y(L[i - 1][1])); g.lineTo(X(L[i][0]), Y(L[i][1])); g.stroke(); }
    g.setLineDash([]);
    const spot = (px, pz, ic, col, r) => { const u = G.clamp(X(px), x + 20, x + w - 20), v = G.clamp(Y(pz), y + 20, y + w - 20); g.beginPath(); g.arc(u, v, r, 0, 6.2832); g.fillStyle = C.dark; g.fill(); g.lineWidth = 3; g.strokeStyle = col; g.stroke(); U.ic(g, ic, u, v, r * 1.35, col); };
    spot(L[0][0], L[0][1], 'v_down', C.paper, 17);
    for (const e of RL.ev) spot(e[0], e[1], ['v_kill', 'v_x', 'v_star'][e[2]], e[2] === 1 ? C.hot : C.amber, 17);
    g.restore(); g.lineWidth = 3; g.strokeStyle = C.line; U.rr(g, x, y, w, w, 14); g.stroke();
  }

  /* ── 지켜보기 ── 살아 있는 사람이 트여 보이는 자리에 내려서서 본다. 몸은 가만히 서 있고, 그 사람이 1초쯤 가려지거나 멀어지면 눈을 깜빡이는 사이에 새 자리로 옮긴다(끌려다니지 않는다).
     달리는 사람은 앞길 옆에 먼저 가서 기다린다: 다가와서 곁을 지나 멀어질 때까지 한 자리에서 고개만 돌려 볼 수 있다 */
  const SP = { on: false, t: null, at: 0, flick: false, bad: 0, chk: 0, px: 0, pz: 0, pt: 0, vx: 0, vz: 0 };
  function sees(ax, ay, az, x, y, z) {                         // 가슴이나 머리가 보이는가: 벽과 문짝과 우거진 잎을 모두 본다
    for (const h of [1.2, 1.7]) { const dx = x - ax, dy = y + h - ay, dz = z - az, l = Math.hypot(dx, dy, dz) || 1; if (G.rayWorld(ax, ay, az, dx / l, dy / l, dz / l, l) > l - 0.5 && !(G.bushBlocks && G.bushBlocks(ax, ay, az, x, y + h, z)) && !(G.doorHides && G.doorHides(ax, ay, az, x, y + h, z))) return true; }
    return false;
  }
  function pace(m) {                                           // 얼마나 빨리 어디로 가는가(봇에는 속도가 적혀 있지 않아 자리의 변화로 잰다)
    const dt = G.now - SP.pt;
    if (SP.who !== m || dt > 1.5) { SP.who = m; SP.vx = SP.vz = 0; } else if (dt > 0.05) { const a = (m.x - SP.px) / dt, b = (m.z - SP.pz) / dt; if (Math.hypot(a, b) < 45) { SP.vx += (a - SP.vx) * 0.6; SP.vz += (b - SP.vz) * 0.6; } }
    SP.px = m.x; SP.pz = m.z; SP.pt = G.now;
  }
  function vantage(m) {
    const eye = Math.max(1.1, P.hy - P.y), v = Math.hypot(SP.vx, SP.vz), run = v > 1.6, ux = run ? SP.vx / v : Math.sin(m.yaw || 0), uz = run ? SP.vz / v : Math.cos(m.yaw || 0), A = G.clamp(v * 1.7, 7, 28), q = { x: 0, z: 0 }, T = run ? [0.3, 0.65, 1.1, 1.7].map((k) => { const x = m.x + ux * A * k, z = m.z + uz * A * k; return { x: x, z: z, y: G.standAt(x, z, m.y + 1), ok: sees(m.x, m.y + 1.5, m.z, x, m.y, z) }; }) : [];      // 곧 지나갈 자리. 벽 너머라 곧장 못 가는 자리는 치지 않는다
    let best = null, bs = 0, full = 3; for (const t of T) if (t.ok) full++;
    for (let i = 0; i < (run ? 30 : 16); i++) {
      const s = i & 1 ? 1 : -1;
      if (run && i < 18) { const a = A * [1, 1.35, 0.7, 1.7, 0.4, 0.15][(i >> 1) % 6], w = [6, 3.4, 9][(i / 6) | 0] * s; q.x = m.x + ux * a + uz * w; q.z = m.z + uz * a - ux * w; }      // 앞길에서 옆으로 비켜선 자리
      else { const j = run ? i - 18 : i, a = Math.atan2(ux, uz) + Math.PI + s * Math.ceil(j / 2) * 0.42, d = j < 10 ? 4.2 + (j % 3) * 1.1 : 2.4; q.x = m.x + Math.sin(a) * d; q.z = m.z + Math.cos(a) * d; }      // 등 뒤부터 둘레를 돌아 본다
      G.pushOut(q, m.y, 0.5);
      const y = G.standAt(q.x, q.z, m.y + 1.4), h = y + eye;
      if (Math.abs(y - m.y) > 4 || Math.hypot(q.x - m.x, q.z - m.z) < 1.6 || !sees(q.x, h, q.z, m.x, m.y, m.z)) continue;
      let n = 3; for (const t of T) if (t.ok && sees(q.x, h, q.z, t.x, t.y, t.z)) n++;
      if (n > bs) { bs = n; best = { x: q.x, y: y, z: q.z, a: run ? A * 0.45 : 0, ux: ux, uz: uz }; if (n >= full) break; }
    }
    return best;
  }
  U.watching = () => SP.on;
  const pool = () => { const L = G.sq.on ? G.sqMates().filter((m) => m.alive && !m.hide) : []; return L.length || (G.result && G.result.pending) ? L : G.bots.filter((b) => b.alive && !b.drop && !b.hide); };      // 아직 비행선에 탄 사람은 볼 수 없다
  function watch(d) {
    const L = pool();
    if (!L.length || G.state !== 'over') { if (kind === 'spec') backToResult(); SP.on = false; return; }
    const i = L.indexOf(SP.t);
    SP.t = L[i < 0 ? 0 : (i + (d || 0) + L.length) % L.length]; SP.on = true;
    pace(SP.t); jump(); go('spec'); todo = 2;
  }
  function jump() {
    const m = SP.t; let q = vantage(m);
    if (G.xrBlink) G.xrBlink(0.25);
    if (!q) { q = { x: m.x - Math.sin(m.yaw || 0) * 4, z: m.z - Math.cos(m.yaw || 0) * 4, a: 0, ux: 0, uz: 0 }; G.pushOut(q, m.y, 0.4); q.y = G.standAt(q.x, q.z, m.y + 0.6); }
    G.placePlayer(q.x, q.z, Math.atan2(m.x + q.ux * q.a - q.x, m.z + q.uz * q.a - q.z), q.y); SP.at = G.now; SP.bad = 0; todo = 2;
  }
  function follow(m) {                                         // 0.25초마다: 0.75초 넘게 가려졌거나 멀어졌으면 자리를 옮긴다
    pace(m);
    const far = Math.hypot(m.x - P.hx, m.z - P.hz) > 20 + 1.4 * Math.hypot(SP.vx, SP.vz);
    SP.bad = far || !sees(P.hx, P.hy, P.hz, m.x, m.y, m.z) ? SP.bad + 1 : 0;
    if (SP.bad >= (far ? 1 : 3) && G.now - SP.at > 2.2) jump();
  }
  /* 결과판으로 돌아가면 쓰러진 까닭의 판(recap.js)도 지금 선 곳에 다시 세운다 */
  function backToResult() { SP.on = false; go('over'); todo = 2; if (G.recap && G.recap.vrShow) setTimeout(() => { if (G.state === 'over' && !SP.on) G.recap.vrShow(); }, 60); }
  function spec(g) {
    const m = SP.t; p.hgt = 300; U.glass(p, 300);
    if (!m) return;
    U.ic(g, 'v_eye', 74, 78, 60, C.amber); U.tx(g, m.name, 122, 74, 42, { w: 800, m: 420 }); U.tx(g, (G.WEAPONS[m.weapon] ? G.WEAPONS[m.weapon].name + ' · ' : '') + '처치 ' + (m.kills || 0) + ' · 생존 ' + G.aliveCount(), 124, 116, 27, { w: 600, c: C.dim, m: 420 });
    U.ic(g, 'v_heart', 600, 74, 40, C.paper); U.bar(g, 632, 62, 260, 24, (m.hp || 0) / 100, m.down ? C.amber : C.paper); U.tx(g, m.down ? '기절' : Math.ceil(Math.max(0, m.hp || 0)), W - 36, 86, 34, { f: m.down ? U.FB : U.FM, a: 'right' });
    U.btn(p, 32, 150, 220, 120, { t: '이전', ic: 'v_left', size: 36, act: () => watch(-1) }); U.btn(p, 264, 150, 220, 120, { t: '다음', ic: 'v_right', size: 36, act: () => watch(1) }); U.btn(p, 496, 150, 220, 120, { t: '곁으로', ic: 'v_ptr', size: 36, act: () => jump() }); U.btn(p, 728, 150, 264, 120, { t: '결과 보기', ic: 'v_goal', main: true, size: 34, act: backToResult });
  }

  /* ── 자리 ── */
  function back() { const k = from || 'home'; go(k === 'home' || k === 'room' || k === 'pause' ? k : 'home'); if (k === 'room' || kind === 'home') seat(); }      // 설정에서 총 드는 손을 바꾸고 나오면 판도 반대쪽에 선다
  function near() { fix = null; todo = 1; }
  /* 처음 자리: 개인 대기실은 거울 옆(총 든 손 쪽), 갑판은 집결 원 앞, 나머지는 머리 앞 */
  function seat() {
    const s = U.opt('vrText');
    p.fixed = false;
    if (kind === 'home') { const a = Math.atan2(-0.9, -4.0) + (G.opt.lefty ? 0.5 : -0.5), d = 1.72; p.mesh.position.set(0.9 + Math.sin(a) * d, S.by + 1.42, -13.6 + Math.cos(a) * d); p.mesh.up.set(0, 1, 0); p.mesh.lookAt(0.9, S.by + 1.55, -13.6); p.mesh.scale.setScalar(s); }
    else if (kind === 'room') { p.mesh.position.set(0, S.y + 1.5, -1.4); p.mesh.up.set(0, 1, 0); p.mesh.lookAt(0, S.y + 1.7, 3); p.mesh.scale.setScalar(1.9); }
    else near();
  }
  /* 상태에 맞는 메뉴(main.js의 화면 바꾸기가 부른다) */
  G.vrMenuFor = function (state) {
    const k = !G.inVR ? '' : { title: 'home', room: 'room', over: 'over', lobby: 'lobby' }[state] || '';
    if (!k) { if (kind !== 'pause') { kind = ''; U.open(p, false); } return; }
    if (kind === 'spec' && k === 'over' && SP.on) return;
    const sub = kind === 'net' || kind === 'opts' || kind === 'look' || kind === 'mode' || kind === 'pads' || kind === 'col', fresh = !p.open || (k !== kind && !(sub && from === k));
    if (!fresh) { show(); return; }
    kind = k; from = k; page = 0; ask = false; p.hgt = 0; SP.on = false; U.open(p, true); show(); seat();
  };
  G.showPanel = (k) => { if (!G.inVR) return; if (k === 'over' && (kind === 'over' || kind === 'spec')) show(); else G.vrMenuFor(k); };
  G.hidePanel = function () { if (p && kind !== 'home' && kind !== 'room') { kind = ''; ask = false; SP.on = false; U.open(p, false); } };
  G.vrRoomMenu = function () { if (kind === 'room') show(); };
  function pause(on) {
    if (on) {
      if (!G.inVR || (G.state !== 'play' && G.state !== 'room')) return;
      if (G.vrBag) G.vrBag(false); if (G.vrWheel) G.vrWheel.close(false);
      kind = from = 'pause'; ask = false; P.trig = false; U.open(p, true); show(); near();
      G.paused = true; U.snd('open');
    } else {
      G.paused = false; P.trig = false; P.trigPrev = true; from = '';
      if (G.state === 'room') { kind = 'room'; p.hgt = 0; show(); seat(); } else { kind = ''; U.open(p, false); }
    }
  }
  G.vrPause = pause;
  /* 개인 대기실(VR): 상갑판에 서서 도약대 쪽의 내 캐릭터를 마주 본다 */
  G.vrHome = function () {
    G.placePlayer(0.9, -13.6, Math.atan2(-0.9, -4.0), S.by);
    P.air = P.glide = P.deploy = false; P.vx = P.vy = P.vz = 0; P.trig = false;
  };
  /* 단추는 xrui.js가 누른다. xr.js가 묻는 것(결과 화면의 방아쇠)에는 판을 가리키는지만 알려 준다 */
  G.vrMenuClick = () => !!(p && p.open && U.ptr.R.p === p);
  G.vrMenuState = () => { const L = p.hot, h = U.ptr.R.p === p ? L.indexOf(U.ptr.R.hot) : -1; return { kind: kind, page: page, hover: h, items: L.map((q) => q.id), off: L.map((q) => q.off), rects: L.map((q) => [q.x, q.y, q.w, q.h]) }; };      // 시험용
  G.vrMenuPress = (i) => { const q = typeof i === 'string' ? p.hot.find((r) => r.id === i) : p.hot[i]; if (!q || q.off || !p.open) return false; if (q.act) q.act(U.ptr.R); show(); return true; };      // 시험용: i번째(또는 이름의) 단추를 누른다

  let glass = null;                                            // 꾸미기의 거울 테
  G.initXRMenu = function () {
    p = U.panel({ name: 'menu', W: W, H: H, w: PW, h: PH, draw: (g) => { if (PAGE[kind]) PAGE[kind](g); }, order: 44 });      // 동료 이름표(43)보다 뒤에 그려서 판이 덮는다
    p.scroll = null; U.menu = p;
    p.top = () => G.paused || G.state === 'over' || G.state === 'lobby' || G.state === 'play';      // 경기에서 뜨는 판은 나뭇잎과 벽 위에 덮어 그린다(xrui.js)
    G.onProfile(() => { if (kind === 'home' || kind === 'look') show(); }); G.onOpt(() => { if (p.open) show(); });
    G.on('opt', (k) => { if (p.open) show(); if (k === 'vrText' && p.open) { if (from === 'home') { const c = kind; kind = 'home'; seat(); kind = c; } else if (kind !== 'room') todo = 1; } });
    glass = new THREE.Mesh(G.assemble([['box', 0x23292d, -0.62, 1.06, 0, 0.05, 2.16, 0.05], ['box', 0x23292d, 0.62, 1.06, 0, 0.05, 2.16, 0.05], ['box', 0xf2542d, 0, 2.15, 0, 1.29, 0.04, 0.055], ['box', 0x23292d, 0, 0.03, 0, 1.6, 0.06, 0.5]]), new THREE.MeshLambertMaterial({ vertexColors: true }));
    glass.visible = false; G.scene.add(glass);
    /* 갑자기 헤드셋을 벗었다 쓰면 멈춤 화면에서 다시 시작한다 */
    let gone = false;
    G.on('xr', (on) => {
      if (!on) { kind = ''; return; }
      first = true;                                            // 들어온 첫 순간에는 머리 방향을 아직 모른다(PC 화면의 카메라가 남아 있다). 몇 프레임 뒤에 다시 세운다
      const s = G.renderer.xr.getSession(); gone = false;
      if (s) s.addEventListener('visibilitychange', () => { const mine = G.state === 'play' && P.alive && !G.paused; if (s.visibilityState === 'visible-blurred') { if (mine && (G.solo || !G.net.on)) pause(true); } else if (s.visibilityState === 'hidden') { gone = mine; } else if (s.visibilityState === 'visible' && gone) { gone = false; if (G.solo || !G.net.on) wake = 0.3; } });
    });
    const sl = G.simLive;                                      // 지켜보는 동안에는 봇이 계속 싸운다(혼자 하는 판). 나중에 바뀐 것도 부르도록 init에서 한 번 더 감싼다
    G.on('init', () => { const f = G.simLive || sl; G.simLive = () => f() || (SP.on && G.inVR && G.state === 'over'); });
  };
  let wake = 0, tk = 0, sg = '', first = false;
  U.ticks.push(function (dt) {
    if (wake > 0 && (wake -= dt) <= 0) pause(true);
    if (first && G.xrFrames > 5) { first = false; if (G.state === 'title') { G.vrHome(); if (kind === 'home') seat(); } }
    if (p.open && todo && G.xrFrames > 5 && --todo <= 0) {     // 머리 앞에 세운다(몸을 옮긴 다음 프레임에)
      if (kind === 'spec') U.place(p, 1.7, 0, -0.92);      // 지켜보는 사람의 몸을 가리지 않게 눈 아래 28도쯤에 둔다
      else U.place(p, 1.72, 0, -0.08, true);
    }
    const L = (kind === 'look' || kind === 'col') && G.meAv;
    glass.visible = !!L; G.vrLook = !!L;                       // 거울 앞에 있는 동안 분대원은 자리를 비켜 준다(lobby.js)
    if (L) {                                                   // 거울: 두 걸음 앞에 실물 크기의 나
      const a = Math.atan2(p.mesh.position.x - P.hx, p.mesh.position.z - P.hz) + (G.opt.lefty ? -0.72 : 0.72), x = P.hx + Math.sin(a) * 2.1, z = P.hz + Math.cos(a) * 2.1, r = G.meAv.root;
      r.position.set(x, S.by + 0.06, z); glass.position.set(x + Math.sin(a) * 0.34, S.by, z + Math.cos(a) * 0.34); glass.rotation.y = a;
    }
    if (kind === 'spec' && p.open && SP.t && SP.t.alive && (SP.chk -= dt) <= 0) { SP.chk = 0.25; follow(SP.t); }
    if ((tk -= dt) > 0) return;
    tk = 0.5;
    if (G.state === 'play' && P.alive && !P.air) { const d = Math.hypot(P.hx - RL.x, P.hz - RL.z); if (d < 60) { if (P.vehicle || P.ride) RL.ride += d; else RL.walk += d; }
      const L = RL.path, e = L[L.length - 1]; if (!e || Math.hypot(e[0] - P.hx, e[1] - P.hz) > 7) { L.push([P.hx, P.hz, P.vehicle || P.ride ? 1 : 0]); if (L.length > 500) { for (let i = L.length - 2; i > 0; i -= 2) L.splice(i, 1); } } }
    RL.x = P.hx; RL.z = P.hz;
    if (!p.open) return;
    if (kind === 'spec') {
      const m = SP.t;
      if (!m || !m.alive) { watch(1); return; }
      const s = m.id + '|' + Math.ceil(m.hp) + m.down + G.aliveCount() + (m.kills || 0); if (s !== sg) { sg = s; p.dirty = true; }
    } else if (kind === 'home') { const s = G.clockText() + G.net.on + (G.net.isHost && G.net.live); if (s !== sg) { sg = s; p.dirty = true; } }
    else if (kind === 'over') { const s = 'o' + (G.result && G.result.pending) + !!G.decided + canWatch(); if (s !== sg) { sg = s; p.dirty = true; } }
  });
  /* 스틱: 거울 앞에서는 나를 돌리고, 지켜볼 때는 다음 사람으로 넘기고, 설정·결과에서는 쪽을 넘긴다 */
  let stick = false;
  U.takes.push(function (dt, I) {
    if (!p || !p.open) return;
    const at = U.ptr.R.p === p || U.ptr.L.p === p;
    if ((kind === 'look' || kind === 'col') && at && Math.abs(I.rx) > 0.3) { G.lobbyTurn(I.rx * dt * 2.6); I.use.rstick = true; }
    const x = Math.abs(I.rx) > 0.65 ? Math.sign(I.rx) : 0, y = Math.abs(I.ry) > 0.65 ? Math.sign(I.ry) : 0;
    if (!x && !y) { stick = false; return; }
    if (kind === 'spec' && x && !stick) { stick = true; watch(x); }
    else if (at && (kind === 'opts' || kind === 'over') && !stick) { const n = kind === 'opts' ? tabs().length : 3, d = kind === 'opts' ? y || x : x; if (d) { stick = true; go(kind, (page + d + n) % n); U.snd('open'); G.haptic('right', 0.3, 20); } }
    if (at && kind !== 'room' && kind !== 'home') I.use.rstick = true;      // 넘길 쪽이 없는 판에서는 스틱이 그대로 몸을 돌린다
  });
})();
