/* 잿빛 고리 · netvr — VR의 '함께 하기' 판: 누가 모였는지, 연결 상태, 우리끼리 방(만들기·코드 넣기·나가기), 하던 판으로 돌아가기.
   헤드셋을 벗지 않고 방을 옮긴다. xrmenu.js가 내주는 G.XU.pages에 쪽 하나('net')를 보탠다. 그것이 없으면 아무 일도 하지 않는다 */
(function () {
  'use strict';
  const G = window.G, N = G.net;
  /* 코드 글자판. 헷갈리는 글자(I O 0 1)는 코드에 쓰지 않으므로 없다 */
  const ROWS = ['ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ', '23456789'];
  let U, C, M, pad = false, code = '', say = '', sig = '', at = 0;

  const again = () => { M.show(); };
  function bars(g, x, y, k) {                                  // 막대의 개수로 알아본다(색으로 나누지 않는다)
    for (let i = 0; i < 4; i++) { const h = 10 + i * 8; U.rr(g, x + i * 15, y - h, 10, h, 3); if (i < k) { g.fillStyle = C.paper; g.fill(); } else { g.lineWidth = 2; g.strokeStyle = C.dim; g.stroke(); } }
  }
  const where = () => (N.room ? '방 ' + N.room : '열린 방');
  const state = (p) => (p.away ? '연결 끊김' : p.room ? '갑판에 있음' : p.alive ? '경기 중' : p.watch ? '지켜보는 중' : '대기실');

  function main(g, p) {
    const R = G.netRoom, can = R && R.can(), back = !!(G.canRejoin && G.canRejoin()), L = G.others;
    M.top(g, '함께 하기', '', () => { say = ''; M.go('home'); });
    bars(g, 640, 88, N.q.bars); U.tx(g, N.on ? N.q.text || '확인하는 중' : '서버에 연결되지 않음', 984, 86, 28, { w: 700, a: 'right', c: C.dim, m: 270 });
    U.btn(p, 32, 134, 560, 146, back ? { t: '하던 판으로', s: '몸과 장비가 그대로 남아 있다', ic: 'v_play', main: true, size: 50, sz: 26, id: 'back1', act: () => { if (!G.netRejoin()) { say = '돌아갈 판이 끝났다'; again(); } } }
      : { t: N.live ? '뛰어들기' : '갑판으로', s: N.live ? '경기가 진행 중이다 · 갑판에서 합류한다' : '모두 모이면 함께 출격한다', ic: 'v_play', main: true, size: 54, sz: 26, id: 'deck', off: !N.on, act: () => { say = ''; G.enterRoom(false); } });
    U.rr(g, 608, 134, 384, 146, 16); g.fillStyle = C.card; g.fill();
    U.tx(g, N.room ? '방 코드' : '지금 있는 곳', 632, 176, 25, { w: 700, c: C.dim }); U.tx(g, N.room || '열린 방', 632, 246, N.room ? 66 : 46, { w: 800, m: 340 });
    U.btn(p, 32, 296, 312, 100, { t: '방 만들기', ic: 'v_star', size: 33, id: 'make', off: !can || !!N.room, act: () => { say = R.make() ? '코드를 함께 할 사람에게 알려 주자' : '지금은 방을 만들 수 없다'; again(); } });
    U.btn(p, 356, 296, 312, 100, { t: '코드 넣기', ic: 'v_tag', size: 33, id: 'code', off: !can, act: () => { pad = true; code = ''; say = ''; again(); } });
    U.btn(p, 680, 296, 312, 100, { t: '열린 방으로', ic: 'v_exit', size: 33, id: 'open', off: !can || !N.room, act: () => { R.leave(); say = ''; again(); } });
    U.tx(g, say || (N.on && N.rv < 3 ? '이 서버에서는 따로 방을 만들 수 없다 · 열린 방에서 함께 한다' : N.room ? '이 코드를 넣은 사람끼리만 모인다' : '방을 만들면 코드를 아는 사람끼리만 모인다'), 40, 444, 28, { w: 600, c: say ? C.paper : C.dim, m: 940 });
    U.tx(g, '모인 사람 ' + (L.length + 1) + '명', 40, 502, 30, { w: 800 });
    const n = Math.min(L.length + 1, L.length > 7 ? 7 : 8);
    for (let i = 0; i < n; i++) {
      const o = i ? L[i - 1] : null, x = 32 + (i % 2) * 486, y = 520 + (i >> 1) * 56;
      U.rr(g, x, y, 474, 48, 12); g.fillStyle = C.card; g.fill();
      U.tx(g, o ? o.name : (G.profile.name || '이름 없는 생존자') + ' · 나', x + 18, y + 34, 27, { w: 700, m: 270 }); U.tx(g, o ? state(o) : N.isHost ? '방장' : '', x + 456, y + 33, 24, { w: 600, a: 'right', c: C.dim, m: 170 });
    }
    if (L.length > 7) U.tx(g, '그 밖에 ' + (L.length + 1 - n) + '명', 536, 722, 27, { w: 700, c: C.dim });
  }

  function keys(g, p) {
    M.top(g, '방 코드 넣기', '네 자에서 여덟 자', () => { pad = false; again(); });
    for (let i = 0; i < Math.max(4, Math.min(8, code.length + 1)); i++) {      // 칸은 네 개에서 시작해 치는 만큼 늘어난다
      const x = 32 + i * 80; U.rr(g, x, 130, 70, 92, 12); g.fillStyle = C.card; g.fill(); g.lineWidth = i === code.length ? 5 : 2.5; g.strokeStyle = i === code.length ? C.amber : C.line; g.stroke();
      if (code[i]) U.tx(g, code[i], x + 35, 197, 58, { w: 800, a: 'center' });
    }
    U.btn(p, 690, 130, 302, 92, { t: '지우기', ic: 'v_back', size: 34, id: 'del', off: !code, act: () => { code = code.slice(0, -1); say = ''; again(); } });
    ROWS.forEach((r, j) => { for (let i = 0; i < 8; i++) U.btn(p, 32 + i * 121, 240 + j * 96, 113, 88, { t: r[i], size: 46, id: 'k' + r[i], off: code.length >= 8, act: () => { if (code.length < 8) code += r[i]; say = ''; again(); } }); });
    U.btn(p, 32, 632, 960, 104, { t: '들어가기', s: say, ic: 'v_check', main: true, size: 44, sz: 26, id: 'join', off: code.length < 4, act: () => { if (G.netRoom.join(code)) { pad = false; say = '방 ' + code + '에 들어왔다'; } else say = '지금은 방을 옮길 수 없다'; again(); } });
  }

  G.on('init', () => {
    U = G.XU; M = U && U.pages;
    if (!M || !M.PAGE || !G.netRoom) return;
    C = U.C;
    M.PAGE.net = (g) => { if (pad) keys(g, M.panel); else main(g, M.panel); };
    G.netMenu = () => { pad = false; say = ''; M.go('net'); };      // 대기실 판의 '함께 하기'가 부른다
    G.on('tick', (dt) => {                                     // 사람과 연결이 바뀌었을 때만, 1초에 한 번까지 다시 그린다
      if ((at -= dt) > 0) return;
      at = 1;
      if (!G.inVR || !M.open || M.kind !== 'net') return;
      let s = where() + N.on + N.live + N.isHost + N.q.bars + (G.canRejoin && G.canRejoin()) + (pad ? '' : N.q.text);
      if (!pad) for (const o of G.others) s += o.name + state(o);
      if (s !== sig) { sig = s; M.show(); }
    });
  });
})();
