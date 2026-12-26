/* 잿빛 고리 · xrcol — VR 메뉴의 모음 쪽: 총 마감·장식 고리·몸짓·벽 그림·이름판을 큰 거울 속의 나에게 바로 입혀 보고 고른다.
   xrmenu.js의 판 한 장에 그린다(1024×768). 칸을 누르면 거울에서 보여 주고, 아래 단추로 쓴다. 고리로 G.vrCol(g, A)만 부른다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, PR = G.profile, CO = G.COL, U = G.XU;
  if (!U || !CO) return;
  const C = U.C, T = [['skin', '총 마감'], ['charm', '장식 고리'], ['emote', '몸짓'], ['spray', '벽 그림'], ['name', '이름판']], BN = [['motif', '무늬'], ['frame', '테두리'], ['pair', '색'], ['title', '칭호']];
  let tab = 0, pg = 0, gi = 0, live = false, redraw = null, held = '', em = 0; const sel = {}, pic = document.createElement('canvas');
  pic.onredraw = () => { if (live && redraw && T[tab][0] === 'name') redraw(); };
  const guns = () => ['*'].concat(G.colPic ? G.colPic.guns() : ['rifle']), gun = () => { const L = guns(); return L[gi % L.length]; };

  /* 등급: 이름과 눈금 수(색으로 가르지 않는다) */
  function notch(g, x, y, n, col, k) { k = k || 1; for (let i = 0; i < 4; i++) { g.beginPath(); const a = x + i * 15 * k; g.moveTo(a + 4 * k, y - 16 * k); g.lineTo(a + 13 * k, y - 16 * k); g.lineTo(a + 9 * k, y); g.lineTo(a, y); g.closePath(); if (i < n) { g.fillStyle = col; g.fill(); } else { g.lineWidth = 1.6; g.strokeStyle = col; g.stroke(); } } }
  function art(g, x, a, b, w, h, own) {
    g.save(); U.rr(g, a, b, w, h, 10); g.clip(); g.fillStyle = x.kind === 'spray' ? '#a9ab9f' : '#33454f'; g.fillRect(a, b, w, h); g.globalAlpha = own ? 1 : 0.5;
    if (x.kind === 'skin') { const c = G.colPic.skin(x), k = Math.max(w / c.width, h / c.height); g.drawImage(c, a + (w - c.width * k) / 2, b + (h - c.height * k) / 2, c.width * k, c.height * k); }
    else if (x.kind === 'charm') { const c = G.colPic.charm(x); g.drawImage(c, a + (w - h) / 2, b, h, h); }
    else if (x.kind === 'emote') G.emoteDraw(g, x.id, a + w / 2, b + h / 2, h * 0.9, C.paper);
    else { const c = G.sprayCanvas(x.id); if (c) g.drawImage(c, a + (w - h * 0.92) / 2, b + h * 0.04, h * 0.92, h * 0.92); }
    g.restore();
  }
  const on = (x) => (x.kind === 'skin' ? (gun() === '*' ? CO.skinFor('rifle') === x.id && G.colPic.guns().every((w) => CO.skinFor(w) === x.id) : CO.skinFor(gun()) === x.id) : x.kind === 'charm' ? CO.charm() === x.id : CO.isFav(x.kind, x.id));

  G.vrCol = function (g, A) {
    live = true; redraw = A.show; const p = A.p, k = T[tab][0], n = CO.count(k === 'name' ? 'motif' : k);
    A.top(g, '모음', k === 'name' ? '결과와 관전 화면에 보입니다' : '가진 것 ' + n[0] + ' / ' + n[1], () => { live = false; held = ''; A.back(); });
    T.forEach((t, i) => { const nw = t[0] === 'name' ? BN.reduce((s, q) => s + CO.news(q[0]), 0) : CO.news(t[0]); U.btn(p, 32 + i * 194, 124, 184, 68, { t: t[1] + (nw ? ' · 새것' : ''), id: 'ct' + i, on: tab === i, size: nw ? 23 : 28, act: () => { tab = i; pg = 0; preview(null); A.show(); } }); });
    if (k === 'name') { names(g, A); return; }
    const L = CO.LIST[k], N = 12, last = Math.ceil(L.length / N) - 1; pg = G.clamp(pg, 0, last); const x = CO.item(k, sel[k]) || L.find(on) || L[0];
    if (last) { U.btn(p, 32, 206, 62, 384, { ic: 'v_left', id: 'c<', off: pg === 0, act: () => { pg--; A.show(); } }); U.btn(p, 930, 206, 62, 384, { ic: 'v_right', id: 'c>', off: pg === last, act: () => { pg++; A.show(); } }); }
    L.slice(pg * N, pg * N + N).forEach((q, i) => {
      const a = 106 + (i % 4) * 205, b = 206 + ((i / 4) | 0) * 131, w = 196, h = 122, own = CO.has(q), me = q === x;
      U.rr(g, a, b, w, h, 14); g.fillStyle = me ? C.paper : C.card; g.fill(); g.lineWidth = me ? 5 : 2; g.strokeStyle = me ? C.paper : C.line; g.stroke();
      art(g, q, a + 7, b + 7, w - 14, 70, own); const col = me ? C.ink : C.paper;
      U.tx(g, q.name, a + 11, b + 108, q.name.length > 5 ? 20 : 23, { w: 700, c: col, m: 120 }); notch(g, a + w - 59, b + 106, q.g, col, 0.82);
      if (!own) { U.rr(g, a + w - 50, b + 12, 38, 38, 19); g.fillStyle = 'rgba(12,18,22,.85)'; g.fill(); lock(g, a + w - 31, b + 31); } else if (on(q)) { U.rr(g, a + w - 50, b + 12, 38, 38, 8); g.fillStyle = C.paper; g.fill(); U.ic(g, 'v_check', a + w - 31, b + 31, 28, C.ink); } else if (CO.isNew(q)) { U.rr(g, a + 12, b + 12, 62, 32, 8); g.fillStyle = C.amber; g.fill(); U.tx(g, '새것', a + 43, b + 36, 22, { w: 800, a: 'center', c: C.ink }); }
      U.hot(p, a, b, w, h, { id: 'c' + k + q.id, act: () => { sel[k] = q.id; if (own) CO.look(q); preview(q); A.show(); } });
    });
    const own = CO.has(x), h = CO.prog(x), y = 606; A.box(g, 32, y, 960, 136);
    U.tx(g, x.name, 56, y + 48, 36, { w: 800, m: 230 }); notch(g, 58, y + 84, x.g, C.paper); U.tx(g, CO.GR[x.g], 126, y + 84, 24, { w: 700, c: C.dim });
    U.tx(g, (own ? '' : '얻는 법 · ') + h[3], 56, y + 120, 24, { w: 600, c: C.dim, m: own ? 420 : 460 });
    if (!own) { U.tx(g, h[4], 968, y + 62, 28, { f: U.FM, a: 'right' }); U.bar(g, 620, y + 84, 348, 14, h[2], C.blue); return; }
    const B = (i, m, t, ic, f, main, s) => U.btn(p, 992 - (m - i) * 250, y + 16, 238, 104, { t: t, s: s, ic: ic, id: 'cb' + i, main: main, size: 27, sz: 22, act: () => { f(); A.show(); } }), is = on(x);
    if (k === 'skin') { const w = gun(); B(0, 2, w === '*' ? '모든 총' : G.WEAPONS[w].name, 'v_turn', () => { gi = (gi + 1) % guns().length; preview(x); }, false, '누르면 다음 총'); B(1, 2, is ? '벗기기' : '바르기', is ? 'v_minus' : 'v_check', () => CO.setSkin(is ? '' : x.id, w), !is); }
    else if (k === 'charm') B(0, 1, is ? '떼기' : '총에 달기', is ? 'v_minus' : 'v_check', () => CO.setCharm(is ? '' : x.id), !is);
    else { if (k === 'emote') B(0, 2, '이기면 이 몸짓', CO.win() === x.id ? 'v_check' : 'v_goal', () => CO.setWin(CO.win() === x.id ? '' : x.id), false, CO.win() === x.id ? '골라 둠' : '우승 장면'); B(1, 2, is ? '빼기' : '넣기', is ? 'v_minus' : 'v_hand', () => CO.fav(k, x.id), !is, '바퀴에 ' + CO.favs(k).length + '개'); }
  };
  function lock(g, x, y) { g.lineWidth = 3; g.strokeStyle = C.paper; g.beginPath(); g.arc(x, y - 4, 6, Math.PI, 0); g.stroke(); g.fillStyle = C.paper; g.fillRect(x - 9, y - 3, 18, 13); }
  /* 이름판: 네 줄을 좌우로 넘겨 고르고 위에서 바로 본다. 가진 것만 나온다 */
  function names(g, A) {
    const p = A.p, me = CO.of(null); if (G.bannerDraw) { G.bannerDraw(pic, me, PR.name || '이름 없는 생존자', 600); g.drawImage(pic, 152, 212, 720, 720 * pic.height / pic.width); }
    BN.forEach((q, i) => {
      const y = 388 + i * 89, title = q[0] === 'title', L = title ? [['', '칭호 없음']].concat(G.myTitles().map((t) => [t[0], t[1]])) : CO.LIST[q[0]].filter(CO.has).map((x) => [x.id, x.name]), cur = title ? PR.title || '' : CO.banner()[i], at = Math.max(0, L.findIndex((x) => x[0] === cur));
      const turn = (d) => () => { const v = L[(at + d + L.length) % L.length][0]; if (title) { PR.title = v; CO.ver++; G.saveProfile(); G.emit('cosmetic'); } else { const x = CO.item(q[0], v); if (x) CO.look(x); CO.setBanner(q[0], v); } A.show(); };
      A.box(g, 32, y, 960, 80); U.tx(g, q[1], 56, y + 51, 29, { w: 700, c: C.dim }); U.btn(p, 280, y + 6, 92, 68, { ic: 'v_left', id: 'n-' + i, off: L.length < 2, act: turn(-1) }); U.btn(p, 890, y + 6, 92, 68, { ic: 'v_right', id: 'n+' + i, off: L.length < 2, act: turn(1) });
      U.tx(g, L[at] ? L[at][1] : '', 396, y + 52, 32, { w: 800, m: 360 }); U.tx(g, at + 1 + '/' + L.length, 872, y + 50, 25, { f: U.FM, a: 'right', c: C.dim });
    });
  }
  /* 거울 속의 나: 마감은 고른 총을 들고, 몸짓은 해 보인다. 아직 못 얻은 것도 미리 볼 수 있다 */
  let try_ = null;
  function preview(x) {
    const av = G.meAv; held = ''; if (!av) return; if (av.em) G.emoteStop(av); if (try_) { try_ = null; G.dressAvatar(av, CO.of(null), true); }
    if (!x) return;
    if (x.kind === 'emote') { em = 0.25; sel.play = x.id; } else if (x.kind === 'skin' || x.kind === 'charm') { held = gun() === '*' ? 'rifle' : gun(); if (x.kind === 'skin') { try_ = Object.assign({}, CO.of(null), { sk: { '*': x.id } }); G.dressAvatar(av, try_, true); } }
  }
  G.on('init', () => {
    const f = G.poseAvatar; if (f) G.poseAvatar = function (av, s, dt) { if (!held || av !== G.meAv || !s.weapon || s.weapon === held) { f(av, s, dt); return; } const w = s.weapon; s.weapon = held; f(av, s, dt); s.weapon = w; };
    const o = G.skinOwners; if (o) G.skinTry = () => !!try_;
  });
  let tk = 0;
  G.on('tick', (dt, now, state) => {
    if (!live) return;
    if (!G.inVR || !G.vrMenuKind || G.vrMenuKind() !== 'col') { live = false; preview(null); return; }
    if (em > 0 && (em -= dt) <= 0) { em = 0; if (T[tab][0] === 'emote' && G.meAv) G.emoteStart(G.meAv, sel.play, {}); }
    if ((tk -= dt) > 0) return; tk = 0.25; if (G.colPic && G.colPic.work(4, 3) && redraw) redraw();      // 작은 그림이 마련되는 대로 판을 다시 그린다
  });
  G.vrColTab = function (d) { tab = (tab + d + T.length) % T.length; pg = 0; preview(null); if (redraw) redraw(); };
})();
