/* 잿빛 고리 · xrtab — 손목판: 지도·배낭·분대·목표 네 쪽과 메뉴. 다른 손 검지로 누르거나, 보면서 Y로 넘긴다
   맨 위 몸 상태 줄은 늘 살아 있고(캔버스를 다시 그리지 않는다), 나머지는 보고 있을 때 바뀐 것만 다시 그린다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, U = G.XU, C = U.C, K = U.K;
  const W = 768, H = 960, PW = 0.224, PH = 0.28, MY = 104, MW = 744, MX = 12, TY = 858;      // 지도 네모의 자리와 크기, 아래 이름표의 y
  const PAGES = [['map', '지도', 'v_map'], ['bag', '배낭', 'v_bag'], ['squad', '분대', 'v_squad'], ['goal', '목표', 'v_goal'], ['menu', '메뉴', 'v_menu']];
  const M = { z: 5.2, cx: 0, cz: 0, follow: true, drag: null };
  const tab = (U.tab = { page: 'map', see: false, M: M });
  let p, sig = '', sigT = 0, last = { x: 0, z: 0, a: 0, t: -9 };

  /* 지도 위의 점 ↔ 세계 좌표(mapdraw.js의 G.drawMap과 같은 셈) */
  const R = () => G.MAPRES, S = () => G.cfg.SIZE;
  function view() { const r = R(), h = r / M.z / 2, m = (v) => (v / S() + 0.5) * r; return { ox: M.z > 1 ? G.clamp(m(M.cx), h, r - h) - h : 0, oy: M.z > 1 ? G.clamp(m(M.cz), h, r - h) - h : 0, k: (MW / r) * M.z }; }
  const toWorld = (x, y) => { const v = view(); return [((v.ox + (x - MX) / v.k) / R() - 0.5) * S(), ((v.oy + (y - MY) / v.k) / R() - 0.5) * S()]; };
  function zoomAt(f, x, y) {                                   // (x, y) 아래의 땅이 그 자리에 남게 확대한다
    const a = toWorld(x, y);
    M.z = G.clamp(M.z * f, 1, 14);
    const v = view(), b = [((v.ox + (x - MX) / v.k) / R() - 0.5) * S(), ((v.oy + (y - MY) / v.k) / R() - 0.5) * S()];
    if (!M.follow || Math.hypot(a[0] - M.cx, a[1] - M.cz) > 5) { M.cx += a[0] - b[0]; M.cz += a[1] - b[1]; keep(); }
    U.redraw(p, true);
  }
  function keep() { const h = S() / M.z / 2, l = S() / 2; M.cx = G.clamp(M.cx, -l + h, l - h); M.cz = G.clamp(M.cz, -l + h, l - h); }
  tab.zoom = zoomAt; tab.toWorld = toWorld;

  /* ── 그리기 ── */
  function draw(g) {
    g.fillStyle = C.dark; g.fillRect(0, 0, W, H);
    ({ map: map, bag: bag, squad: squad, goal: goal })[tab.page](g);
    g.fillStyle = '#0a0e10'; g.fillRect(0, TY - 8, W, H - TY + 8);
    PAGES.forEach((q, i) => {
      const x = 8 + i * 151, on = tab.page === q[0];
      U.rr(g, x, TY, 147, 94, 14); g.fillStyle = on ? C.paper : 'rgba(243,234,215,0.1)'; g.fill();
      U.ic(g, q[2], x + 73, TY + 34, 40, on ? C.ink : C.paper); U.tx(g, q[1], x + 73, TY + 82, 27, { w: 800, a: 'center', c: on ? C.ink : C.paper });
      U.hot(p, x, TY, 147, 94, { id: 'tab' + q[0], act: () => tab.go(q[0]) });
    });
  }
  const chip = (g, x, y, ic, id, act, on) => { U.rr(g, x, y, 86, 80, 16); g.fillStyle = on ? C.paper : 'rgba(15,20,23,0.88)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(243,234,215,0.75)'; g.stroke(); U.ic(g, ic, x + 43, y + 40, 46, on ? C.ink : C.paper); U.hot(p, x, y, 86, 80, { id: id, act: act }); };

  /* 지명: 값진 곳부터 놓고 겹치면 뺀다. 글자 27~31점(손목 거리에서 약 1도). 단추·안내 줄·내 자리는 비켜 간다 */
  const NONE = [], boxes = [], rank = (p) => (p.big ? 4 : 0) + (p.tier || 0);
  function names(g, X, Y, z, inG) {
    const n = G.GRID, step = S() / n, B = 34;
    boxes.length = 0;
    if (inG) boxes.push([MX + MW - 104, MY + 374, 104, 370], [MX, MY + MW - 52, 610, 52]);
    { const x = X(P.hx), y = Y(P.hz); boxes.push([x - 24, y - 24, 48, 48]); }
    if (inG) for (const q of G.pins || NONE) boxes.push([X(q.x) - 8, Y(q.z) - 76, 60, 80]);
    const far = z < 1.7, pad = far ? 14 : 0;                   // 섬 전체를 볼 때는 큰 곳 위주로 성기게
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const p of POI().sort((a, b) => rank(b) - rank(a))) {
      const x = X(p.x), y = Y(p.z), f = p.big ? (far ? 28 : 31) : far ? 24 : 27;
      if (x < MX - 20 || x > MX + MW + 20 || y < MY - 20 || y > MY + MW + 20) continue;
      g.font = '800 ' + f + 'px ' + G.FB;
      const w = g.measureText(p.name).width + 14, h = f * 1.16, tx = G.clamp(x, MX + B + w / 2, MX + MW - w / 2 - 4);
      for (const dy of far ? [-26, 28] : [-30, 30, -58, 58]) {
        const ty = y + dy, a = tx - w / 2, b = ty - h / 2;
        if (b < MY + B || b + h > MY + MW || boxes.some((q) => a - pad < q[0] + q[2] && a + w + pad > q[0] && b - pad * 0.4 < q[1] + q[3] && b + h + pad * 0.4 > q[1])) continue;
        boxes.push([a, b, w, h]);
        g.lineWidth = 8; g.strokeStyle = 'rgba(240,243,234,0.94)'; g.strokeText(p.name, tx, ty); g.fillStyle = '#14222b'; g.fillText(p.name, tx, ty);
        if (Math.abs(dy) > 40) { g.fillStyle = '#14222b'; g.beginPath(); g.arc(x, y, 5, 0, 6.2832); g.fill(); }
        break;
      }
    }
    /* 위와 왼쪽의 자: 격자 이름(가로 글자, 세로 숫자) */
    g.fillStyle = 'rgba(15,20,23,0.95)'; g.fillRect(MX, MY, MW, B); g.fillRect(MX, MY + B, B, MW - B);
    g.fillStyle = C.paper; g.font = '700 24px ' + U.FM;
    const cx = X(P.hx), cy = Y(P.hz);
    for (let i = 0; i < n; i++) {
      const a = -S() / 2 + i * step, x0 = Math.max(X(a), MX + B), x1 = Math.min(X(a + step), MX + MW), y0 = Math.max(Y(a), MY + B), y1 = Math.min(Y(a + step), MY + MW);
      if (x1 - x0 > 26) { const me = cx >= X(a) && cx < X(a + step); if (me) { g.fillStyle = C.paper; g.fillRect(x0 + 1, MY, x1 - x0 - 2, B); } g.fillStyle = me ? C.ink : C.paper; g.fillText('ABCDEFGHIJKLMNOP'[i], (x0 + x1) / 2, MY + B / 2 + 1); }
      if (y1 - y0 > 26) { const me = cy >= Y(a) && cy < Y(a + step); if (me) { g.fillStyle = C.paper; g.fillRect(MX, y0 + 1, B, y1 - y0 - 2); } g.fillStyle = me ? C.ink : C.paper; if (i > 8) g.font = '700 20px ' + U.FM; g.fillText(i + 1, MX + B / 2, (y0 + y1) / 2 + 1); g.font = '700 24px ' + U.FM; }
    }
  }
  const POI = () => (G.POI || NONE).slice();
  function map(g) {
    const inG = G.state !== 'title', z = inG ? M.z : 1;
    if (M.follow || !inG) { M.cx = P.hx; M.cz = P.hz; keep(); }
    const keepZ = M.z; M.z = z;
    const all = G.POI; g.save(); g.translate(MX, MY); G.POI = NONE; try { G.drawMap(g, MW, z, M.cx, M.cz); } finally { G.POI = all; } g.restore();      // 지명은 아래에서 손목판에 맞는 크기로 적는다
    const v = view(), X = (x) => MX + (((x / S() + 0.5) * R()) - v.ox) * v.k, Y = (y) => MY + (((y / S() + 0.5) * R()) - v.oy) * v.k;
    g.save(); g.beginPath(); g.rect(MX, MY, MW, MW); g.clip();
    names(g, X, Y, z, inG);
    const F = G.flight;                                        // 비행 항로: 들어오는 쪽에서 나가는 쪽으로 굵은 점선과 화살촉
    if (inG && F && F.on && (F.ax || F.bx || F.az || F.bz) && !(G.matchT > 90)) {
      const x0 = X(F.ax), y0 = Y(F.az), x1 = X(F.bx), y1 = Y(F.bz), a = Math.atan2(y1 - y0, x1 - x0);
      for (const k of [0, 1]) { g.setLineDash(k ? [22, 14] : []); g.strokeStyle = k ? '#ffffff' : 'rgba(15,20,23,0.75)'; g.lineWidth = k ? 6 : 12; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
      g.setLineDash([]); const mx = X(F.x), my = Y(F.z); g.translate(mx, my); g.rotate(a); g.beginPath(); g.moveTo(26, 0); g.lineTo(-16, 17); g.lineTo(-7, 0); g.lineTo(-16, -17); g.closePath(); g.fillStyle = C.ember; g.strokeStyle = '#fff'; g.lineWidth = 4; g.fill(); g.stroke();
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (inG) for (const q of G.pins || []) {                   // 지도 핀: 깃발(내 것은 노랑에 '나', 동료는 파랑에 이름)
      const x = X(q.x), y = Y(q.z), me = !q.who || q.who === '나';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 46); g.lineTo(x + 34, y - 34); g.lineTo(x, y - 21); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = C.dark; g.stroke(); g.fillStyle = me ? C.amber : C.blue; g.fill(); g.lineWidth = 4; g.strokeStyle = me ? C.amber : C.blue; g.stroke();
      g.lineWidth = 6; g.strokeStyle = C.dark; g.font = '800 24px ' + G.FB; g.textAlign = 'left'; g.strokeText(me ? '나' : String(q.who).slice(0, 4), x + 8, y - 52); g.fillStyle = '#fff'; g.fillText(me ? '나' : String(q.who).slice(0, 4), x + 8, y - 52);
    }
    g.restore();
    if (inG) {
      const s = S() / z, x = MX + MW - 98, my = (G.pins || []).find((q) => q.who === '나' || !q.who), hint = my ? '내 핀 ' + Math.round(Math.hypot(my.x - P.hx, my.z - P.hz)) + ' m · ' + U.dirWord(my.x, my.z) : '방아쇠 핀 · 끌어 옮기기 · 스틱 확대';
      chip(g, x, MY + 380, 'v_plus', 'z+', () => zoomAt(1.6, MX + MW / 2, MY + MW / 2)); chip(g, x, MY + 470, 'v_minus', 'z-', () => zoomAt(1 / 1.6, MX + MW / 2, MY + MW / 2));
      chip(g, x, MY + 560, 'v_ptr', 'me', () => { M.follow = true; M.z = 5.2; U.redraw(p, true); }, M.follow && z > 1); chip(g, x, MY + 650, 'v_map', 'all', () => { M.z = 1; U.redraw(p, true); }, z <= 1);
      U.rr(g, MX + 8, MY + MW - 48, 600, 42, 8); g.fillStyle = 'rgba(15,20,23,0.8)'; g.fill(); U.tx(g, G.gridRef(P.hx, P.hz) + ' · 폭 ' + Math.round(s / 10) * 10 + ' m · ' + hint, MX + 20, MY + MW - 18, 25, { w: 700, m: 578, c: C.paper });
      if (G.weatherStrip) G.weatherStrip(g, MX + 48, MY + 48); g.lineWidth = 5; g.strokeStyle = M.drag ? C.amber : 'rgba(243,234,215,0.35)'; g.strokeRect(MX, MY, MW, MW);
    }
    M.z = keepZ;
  }

  const HEALS = [['bandage', '붕대', 'bandages'], ['med', '구급상자', 'meds'], ['drink', '회복 물약', 'drinks']], THROWS = [['nade', '수류탄', 'nades'], ['smoke', '연막탄', 'smokes'], ['flash', '섬광탄', 'flashes'], ['fire', '화염병', 'fires']];
  tab.HEALS = HEALS; tab.THROWS = THROWS;
  tab.kinds = () => THROWS.filter((r) => P[r[2]] !== undefined && (r[0] === 'nade' || G.THROW_ON || P[r[2]] > 0));
  tab.cap = (k) => (G.CAP && G.CAP[k]) || 0;
  /* 탄약 종류별 남은 수: [이름, 남은 수, 최대, 그림] */
  tab.pools = function () { if (G.AMMO && P.pool) return Object.keys(G.AMMO).map((t) => [G.AMMO[t].short || G.AMMO[t].name, P.pool[t] | 0, G.AMMO[t].max, G.AMMO[t].kind, t]); return [['예비 탄약', P.ammo, 0, 'ammo', '']]; };
  const title = (g, s, y, r) => { U.tx(g, s, 24, y, 27, { w: 800, c: C.dim }); if (r) U.tx(g, r, W - 24, y, 24, { w: 600, a: 'right', c: C.dim }); };
  const idle = (g, a, b) => { U.tx(g, a, W / 2, 430, 40, { w: 800, a: 'center' }); U.tx(g, b, W / 2, 484, 27, { w: 600, a: 'center', c: C.dim }); };
  function bag(g) {
    if (G.state === 'title') return idle(g, '배낭', '경기나 훈련장에서 볼 수 있습니다');
    title(g, '회복 · 누르면 씁니다', 142, P.healT > 0 ? '쓰는 중' : '');
    HEALS.forEach((r, i) => { const n = P[r[2]] || 0; U.btn(p, 16 + i * 248, 158, 240, 128, { t: r[1], s: n + (tab.cap(r[0]) ? ' / ' + tab.cap(r[0]) : '') + '개', ic: r[0], off: !n, on: P.healT > 0 && P.healKind === r[0], act: () => G.healUse(r[0]), size: 29, sz: 26 }); });
    const T = tab.kinds();
    title(g, '던질 것 · 누르면 고릅니다', 330, '');
    T.forEach((r, i) => { const n = P[r[2]] || 0, w = (W - 32 - (T.length - 1) * 8) / T.length; U.btn(p, 16 + i * (w + 8), 346, w, 128, { t: r[1], s: n + '개', ic: r[0], off: !n, on: n > 0 && P.throwKind === r[0], act: () => { P.throwKind = r[0]; }, size: T.length > 3 ? 25 : 29, sz: 24 }); });
    title(g, '탄약', 518, '');
    const A = tab.pools(), aw = (W - 32 - (A.length - 1) * 8) / A.length;
    A.forEach((a, i) => { const x = 16 + i * (aw + 8); U.rr(g, x, 534, aw, 96, 12); g.fillStyle = C.card; g.fill(); U.ic(g, a[3], x + 44, 582, 46, C.paper); U.tx(g, a[0], x + 78, 572, 23, { w: 700, c: C.dim, m: aw - 88 }); U.tx(g, a[1] + (a[2] ? '/' + a[2] : ''), x + 78, 612, 32, { w: 800, m: aw - 84 }); });
    U.btn(p, 16, 654, W - 32, 128, { t: '배낭 펼치기', s: '어깨 너머에서 그립을 쥐어도 열립니다', ic: 'v_bag', main: true, act: () => G.vrBag && G.vrBag(true), size: 40, sz: 25 });
    const w = P.weapons.map((q) => G.WEAPONS[q].name).join(' · ');
    U.tx(g, '무기 · ' + w, 24, 826, 25, { w: 600, c: C.paper, m: W - 48 });
  }

  const doing = (m) => (!m.alive ? '쓰러짐' : m.down ? '기절' : m.vehicle || m.ride ? '차에 탐' : m.healT > 0 || m.state === 'heal' ? '치료 중' : m.state === 'fight' ? '교전 중' : '생존');
  function squad(g) {
    if (!G.sq.on || G.state === 'title') { idle(g, G.state === 'title' ? '분대' : G.state === 'room' ? '훈련장' : '개인전', G.state === 'title' || G.state === 'room' ? '경기에서 분대원의 상태를 봅니다' : '혼자 싸웁니다 · 살아 있는 상대 ' + Math.max(0, G.aliveCount() - (P.alive ? 1 : 0)) + '명'); return; }
    const L = G.sqMates(), n = Math.max(1, L.length), h = Math.min(150, 440 / n - 8);      // 셋이어도 알림 단추 두 줄이 아래 이름표에 잘리지 않는다
    title(g, '우리 ' + G.teamWord(), 142, '남은 ' + G.teamWord() + ' ' + (G.squadsAlive ? G.squadsAlive() : '–'));
    L.forEach((m, i) => {
      const y = 158 + i * (h + 8), hp = m.alive ? (m.hp === undefined ? 100 : G.clamp(m.hp, 0, 100)) : 0, d = Math.hypot(m.x - P.hx, m.z - P.hz);
      U.rr(g, 16, y, W - 32, h, 14); g.fillStyle = C.card; g.fill();
      if (m.down) { g.lineWidth = 4; g.strokeStyle = C.amber; g.stroke(); }
      U.ic(g, !m.alive ? 'v_x' : m.down ? 'v_help' : 'v_ptr', 62, y + h / 2, 52, !m.alive ? C.dim : m.down ? C.amber : C.blue);
      U.tx(g, m.name, 108, y + h * 0.4, 34, { w: 800, m: 330, c: m.alive ? C.paper : C.dim }); U.tx(g, doing(m), W - 34, y + h * 0.4, 28, { w: 800, a: 'right', c: m.down ? C.amber : C.paper });
      U.bar(g, 108, y + h * 0.56, 320, 20, hp / 100, m.down ? C.amber : C.paper); U.tx(g, Math.ceil(hp), 440, y + h * 0.56 + 20, 26, { w: 700, f: U.FM });
      if (m.alive) U.tx(g, U.dirWord(m.x, m.z) + ' ' + (d < 30 ? '가까이' : Math.round(d / 10) * 10 + ' m'), W - 34, y + h * 0.56 + 20, 25, { w: 600, a: 'right', c: C.dim });
      if (m.vestLv || m.helmLv) U.tx(g, '조끼 ' + (m.vestLv | 0) + ' · 모자 ' + (m.helmLv | 0), 108, y + h * 0.56 + 48, 21, { w: 600, c: C.dim });
    });
    const y = 158 + n * (h + 8) + 44, Q = G.XU.orders();
    title(g, '분대에 알리기', y - 14, '총이 가리키는 곳');
    Q.slice(0, 4).forEach((q, i) => U.btn(p, 16 + (i % 2) * 372, y + ((i / 2) | 0) * 104, 364, 96, { t: q.name, ic: q.ic, a: 'left', size: 32, act: q.act }));
  }

  function goal(g) {
    const Z = G.zone, live = G.state === 'play', st = G.profile.st, lv = G.levelOf(st.xp);
    title(g, live ? '이번 판' : '내 기록', 142, live ? G.fmtTime(G.matchT) + ' 지남' : '레벨 ' + lv.lv);
    const A = live ? [['생존', G.aliveCount()], ['처치', P.kills], ['준 피해', Math.round(P.dealt)]] : [['경기', st.games], ['우승', st.wins], ['처치', st.kills]];
    A.forEach((a, i) => { const x = 16 + i * 248; U.rr(g, x, 158, 240, 118, 14); g.fillStyle = C.card; g.fill(); U.tx(g, a[0], x + 18, 192, 25, { w: 700, c: C.dim }); U.tx(g, a[1], x + 18, 254, 52, { w: 700, f: U.FM, m: 204 }); });
    let y = 320;
    if (live) {
      title(g, '재 폭풍', y, (Z.phase + 1) + '번째 구역'); y += 16;
      U.rr(g, 16, y, W - 32, 100, 14); g.fillStyle = C.card; g.fill(); U.ic(g, 'v_storm', 66, y + 50, 56, C.amber);
      const out = G.nextZoneDist ? G.nextZoneDist() : 0;
      U.tx(g, Z.state === 'done' ? '마지막 구역' : Z.state === 'wait' ? '다음 수축까지 ' + G.fmtTime(Math.max(0, Z.t)) : '좁혀 오는 중 · ' + G.fmtTime(Math.max(0, Z.t)) + ' 남음', 112, y + 44, 31, { w: 800, m: 610 });
      U.tx(g, out > 0 ? '다음 구역까지 ' + Math.ceil(out) + ' m · ' + U.dirWord(Z.ncx, Z.ncz) : '다음 구역 안에 있습니다', 112, y + 82, 26, { w: 600, c: C.dim, m: 610 }); y += 144;
    }
    title(g, '오늘의 임무', y, ''); y += 16;
    for (const m of G.missions().slice(0, 3)) {
      U.rr(g, 16, y, W - 32, 92, 14); g.fillStyle = C.card; g.fill(); U.ic(g, m.done ? 'v_check' : 'v_goal', 62, y + 46, 46, m.done ? C.blue : C.paper);
      U.tx(g, m.text, 106, y + 40, 28, { w: 700, m: 500 }); U.tx(g, m.done ? '끝냄' : Math.min(m.prog, m.goal) + ' / ' + m.goal, W - 34, y + 40, 26, { w: 800, a: 'right', c: m.done ? C.blue : C.paper }); U.bar(g, 106, y + 58, 500, 14, m.prog / m.goal, C.amber); U.tx(g, '+' + m.xp, W - 34, y + 76, 23, { w: 600, a: 'right', c: C.dim }); y += 100;
    }
  }

  /* ── 넘기기와 보기 ── */
  tab.go = function (k) {
    if (k === 'menu') { if (G.vrPause) G.vrPause(true); return; }
    if (tab.page !== k) { tab.page = k; M.drag = null; G.emit('vrpage', k); }
    U.redraw(p, true);
  };
  tab.next = function (n) { const i = PAGES.findIndex((q) => q[0] === tab.page); tab.go(PAGES[(i + (n || 1) + 4) % 4][0]); G.haptic('left', 0.45, 25); U.snd('open'); };
  const tv = new THREE.Vector3(), hv = new THREE.Vector3(), hd = new THREE.Vector3();
  function looking(wide) {
    const m = p.mesh;
    if (!m.parent || !m.visible || !G.inVR) return false;
    m.getWorldPosition(tv); G.camera.getWorldPosition(hv); G.camera.getWorldDirection(hd); tv.sub(hv);
    const r = tv.length();
    hv.setFromMatrixColumn(m.matrixWorld, 2);
    return r < 1.05 && tv.dot(hd) / r > (wide ? 0.55 : tab.see ? 0.76 : 0.83) && hv.dot(tv) < 0;
  }
  /* 지도 든 손이 총 앞쪽에 가까우면 두 손으로 받친 것으로 보고 손목판을 숨기는데(xr.js), 판을 보면서 총이나 검지로 누르려는 것이면 그대로 둔다.
     받칠 때는 총열이 그 손 바로 위(10 cm 안)를 지난다 */
  const iv = new THREE.Matrix4(), a1 = new THREE.Vector3(), a2 = new THREE.Vector3();
  let force = false;
  tab.pre = function (I) {
    const m = p.mesh, q = U.ptr.R;
    force = false;
    if (!m.parent || m.visible || !q.c || !U.ptr.L.c || I.now.lg || P.swim || (G.state === 'over' && U.menu.open) || (G.nadeHeld && G.nadeHeld())) return;
    m.visible = true; const see = looking(); m.visible = false;
    if (!see) return;
    m.updateWorldMatrix(true, false); iv.copy(m.matrixWorld).invert();
    a1.copy(q.tip).applyMatrix4(iv);
    let on = Math.abs(a1.x) < PW / 2 && Math.abs(a1.y) < PH / 2 - 0.01 && a1.z < 0.2 && a1.z > -0.07;
    if (!on) {
      a1.copy(U.ptr.L.pos).sub(q.o); const k = a1.dot(q.d), off = a1.addScaledVector(q.d, -k).length();
      if (off > 0.1) { a1.copy(q.o).applyMatrix4(iv); a2.copy(q.d).transformDirection(iv); if (a2.z < -0.35 && a1.z > 0) { const t = -a1.z / a2.z; on = Math.abs(a1.x + a2.x * t) < PW / 2 && Math.abs(a1.y + a2.y * t) < PH / 2; } }
    }
    if (on) { force = true; m.visible = true; }
  };
  function changed() {
    if (tab.page === 'map') {
      const a = Math.atan2(P.fx, P.fz), px = (Math.hypot(P.hx - last.x, P.hz - last.z) * MW * M.z) / S(), Z = G.zone;
      const s = Z.phase + Z.state + G.sq.pings.length + ':' + (G.pinVer || 0) + ':' + (G.mapVer || 0) + ':' + (G.pins || []).length + (G.barrage && G.barrage.on ? (G.barrage.left | 0) : '') + G.state;
      if (px > 4 || Math.abs(G.angDiff(a, last.a)) > 0.3 || s !== sig || G.now - last.t > (Z.state === 'shrink' ? 1 : 2.5)) { last.x = P.hx; last.z = P.hz; last.a = a; last.t = G.now; sig = s; return true; }
      return false;
    }
    let s = tab.page + G.state;
    if (tab.page === 'bag') { for (const r of HEALS) s += '|' + (P[r[2]] | 0); for (const r of THROWS) s += '|' + (P[r[2]] | 0); s += P.throwKind + (P.healT > 0 ? P.healKind : '') + P.weapons.length; for (const a of tab.pools()) s += '|' + a[1]; }
    else if (tab.page === 'squad') { if (G.sq.on) for (const m of G.sqMates()) s += '|' + doing(m) + Math.ceil((m.hp === undefined ? 100 : m.hp) / 5) + U.dirWord(m.x, m.z) + Math.round(Math.hypot(m.x - P.hx, m.z - P.hz) / 10); else s += G.aliveCount(); }
    else s += G.aliveCount() + '|' + P.kills + '|' + Math.round(P.dealt) + '|' + (G.zone.t | 0) + G.zone.state;
    if (s === sig) return false;
    sig = s;
    return true;
  }
  /* 지도를 갱신하는 자리(mapdraw.js가 1초에 네 번 부른다): 보고 있을 때 바뀐 것만 */
  G.drawTablet = function () {
    tab.see = looking();
    p.open = true;                                             // 손목판은 늘 열려 있다(손에 붙어 있을 때만 보인다)
    if (!tab.see || p.dirty || M.drag) return;
    if (G.now - sigT < 0.45) return;
    sigT = G.now;
    if (changed()) p.dirty = true;
  };
  /* 판 위쪽 가장자리 바로 위: 판을 보는 동안의 알림 자리 */
  tab.above = (F) => { tv.set(0, PH / 2 + 0.03, 0).applyMatrix4(p.mesh.matrixWorld); U.face(F, tv.x, tv.y, tv.z); };
  U.takes.push(() => { if (p.mesh.parent) tab.see = looking(); });

  /* 지도 위에서: 누르고 끌면 옮기고, 살짝 누르면 핀을 꽂는다 */
  const onMap = (x, y) => tab.page === 'map' && G.state !== 'title' && x > MX && x < MX + MW && y > MY && y < MY + MW;
  function down(x, y, q) {
    if (!onMap(x, y) || (q.hot && q.hot.id)) return false;
    M.drag = { x: x, y: y, x0: x, y0: y, far: false, t: G.now }; G.haptic(U.hk(q.h), 0.35, 18);
    return true;
  }
  function held(x, y) {
    const D = M.drag;
    if (!D) return;
    if (!D.far && Math.hypot(x - D.x0, y - D.y0) > 26) D.far = true;
    if (!D.far || M.z <= 1) return;
    const k = S() / (MW * M.z);
    M.cx -= (x - D.x) * k; M.cz -= (y - D.y) * k; D.x = x; D.y = y; M.follow = false; keep(); p.dirty = true;
  }
  function free(q) {
    const D = M.drag;
    if (!D) return;
    M.drag = null;
    if (!D.far && G.now - D.t < 1.2 && G.setPin && G.state === 'play') { const a = toWorld(D.x0, D.y0); G.setPin(a[0], a[1]); G.haptic(U.hk(q.h), 0.8, 45); U.snd('click'); }
    U.redraw(p, true);
  }
  function scroll(sx, sy, dt, q) {
    if (tab.page !== 'map') return;
    if (G.xrIn.now.rg) { const k = (S() / M.z) * 0.9 * dt; M.cx += sx * k; M.cz += sy * k; M.follow = false; keep(); p.dirty = true; } else if (Math.abs(sy) > 0.3) { const a = M.z; M.z = G.clamp(M.z, 1, 14); zoomAt(Math.exp(-sy * 1.7 * dt), G.clamp(q.x, MX, MX + MW), G.clamp(q.y, MY, MY + MW)); if (a === M.z) return; p.at = G.now - 0.13; }
  }

  G.initXRTab = function () {
    p = U.panel({ name: 'tablet', W: W, H: H, w: PW, h: PH, draw: draw, scroll: scroll, stick: true, order: 43.5, onHand: 'L' });
    p.keep = p.close = true; p.block = true; p.down = down; p.held = held; p.free = free; p.rayFor = () => tab.see; p.open = true;
    const m = p.mesh;
    m.material.depthWrite = true; m.visible = true;
    m.position.set(0, 0.125, 0.05); m.rotation.x = -0.95;
    /* 기기처럼: 어두운 테두리 몸통, 위쪽 주황 띠, 옆 단추, 손목에 묶는 띠 */
    m.add(new THREE.Mesh(G.assemble([['box', 0x1b2127, 0, 0, -0.009, 0.244, 0.3, 0.015], ['box', 0xf2542d, 0, 0.1525, -0.009, 0.244, 0.005, 0.0155], ['box', 0x2c3136, 0.1245, 0.06, -0.009, 0.007, 0.034, 0.011], ['box', 0x2c3136, 0.1245, 0.015, -0.009, 0.007, 0.02, 0.011], ['box', 0x3a332c, 0, -0.02, -0.032, 0.07, 0.2, 0.032]]),
      new THREE.MeshLambertMaterial({ vertexColors: true })));
    G.tablet = m; G.tabletZoom = 5.2; tab.panel = p;
    const fit = () => { const k = G.clamp(U.opt('vrText'), 0.85, 1.25); m.scale.setScalar(k); m.position.set(0, 0.125 + (k - 1) * 0.1, 0.05 - (k - 1) * 0.06); };      // 커질 때는 손등이 아니라 위쪽으로 자란다
    fit(); G.on('opt', (k) => { if (k === 'vrText') fit(); }); G.onOpt((k) => { if (k === 'vrText') fit(); });
    G.on('match', () => { tab.page = 'map'; M.follow = true; M.z = 5.2; M.drag = null; p.dirty = true; });
    G.on('init', () => {
      if (G.setPin) return;                                    // 지도 핀을 맡은 파일이 없으면 내 핀 하나만 다룬다(같은 곳을 다시 누르면 뺀다)
      G.pins = G.pins || [];
      G.setPin = function (x, z) { const i = G.pins.findIndex((q) => q.who === '나'), q = i >= 0 ? G.pins.splice(i, 1)[0] : null; if (!q || Math.hypot(q.x - x, q.z - z) > 26) G.pins.push({ x: x, z: z, who: '나', t: G.now }); };
      G.on('match', () => { G.pins.length = 0; });
    });
  };

  /* ── 몸 상태 줄 ── 체력, 방탄조끼·모자(단계와 남은 내구도), 활력, 생존·처치. 단위는 판의 점(px) */
  const F = U.F(), un = PW / W;
  function gear(Z, x, ic, lv, hp, T) {
    const A = T[lv];
    Z.q(F, x + 18, -78, 36, 36, U.icon(ic), A ? K.blue : K.dim, A ? 1 : 0.5, 0);
    if (!A) { U.say(Z, F, x + 40, -78, 24, '없음', K.dim, 0.9, 0, 's'); return; }
    U.num(Z, F, x + 40, -78, 25, lv, K.white, 1, 0);
    Z.q(F, x + 66 + 44, -78, 88, 16, U.cells.box, K.dim, 0.3, 0); const k = G.clamp(hp / A.hp, 0, 1); Z.q(F, x + 66 + 44 * k, -78, 88 * k, 16, U.cells.box, K.blue, 1, 0);
  }
  U.ticks.push(function () {
    const m = p.mesh;
    if (force) m.visible = true;
    if (!m.parent || !m.visible || !G.inVR || !(tab.see || looking(true))) return;      // 곁눈으로 보일 때(약 56도 안)부터 그린다
    m.updateWorldMatrix(true, false);
    U.onto(F, m.matrixWorld, -PW / 2, PH / 2, 0.0008, un, 0, 0, 0, un, 0);
    const Z = U.Bz, hp = G.clamp(P.hp, 0, 100), low = hp < 35;
    Z.q(F, 32, -31, 42, 42, U.icon('v_heart'), low ? K.hot : K.paper, 1, 0);
    Z.q(F, 60 + 150, -31, 300, 28, U.cells.box, K.dim, 0.3, 0); Z.q(F, 60 + 1.5 * hp, -31, 3 * hp, 28, U.cells.box, low ? K.hot : K.paper, 1, 0);
    for (let i = 1; i < 4; i++) Z.q(F, 60 + i * 75, -31, 4, 28, U.cells.box, K.ink, 1, 0);
    U.num(Z, F, 370, -31, 32, hp, K.white, 1, 0);
    if (G.state !== 'title') { U.say(Z, F, 512, -31, 26, '생존', K.dim, 1, 0, 's'); U.num(Z, F, 570, -31, 32, G.aliveCount(), K.white, 1, 0); U.say(Z, F, 640, -31, 26, '처치', K.dim, 1, 0, 's'); U.num(Z, F, 698, -31, 32, P.kills, K.white, 1, 0); }
    else U.say(Z, F, 744, -31, 27, G.clockText(), K.paper, 1, 1, 's');
    gear(Z, 12, 'v_shield', P.vestLv || (P.armor > 0 ? 2 : 0), P.armor, G.ARMOR.vest); gear(Z, 188, 'helm2', P.helmLv || 0, P.helm, G.ARMOR.helm);
    Z.q(F, 384, -78, 34, 34, U.icon('v_bolt'), K.amber, 1, 0); const b = G.clamp((P.boost || 0) / 100, 0, 1); Z.q(F, 408 + 50, -78, 100, 16, U.cells.box, K.dim, 0.3, 0); Z.q(F, 408 + 50 * b, -78, 100 * b, 16, U.cells.box, K.amber, 1, 0); Z.q(F, 468, -78, 3, 24, U.cells.box, K.paper, 1, 0);
    if (G.state !== 'title') { const q = G.zone; Z.q(F, 548, -78, 34, 34, U.icon('v_storm'), K.amber, 1, 0); if (q.state === 'done') U.say(Z, F, 572, -78, 25, '마지막 구역', K.paper, 1, 0, 's'); else { U.time(Z, F, 572, -78, 26, q.t, K.white, 1); U.say(Z, F, 672, -78, 25, q.state === 'wait' ? '대기' : '수축', K.paper, 1, 0, 's'); } }
  });
})();
