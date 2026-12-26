/* 잿빛 고리 · records — 전적: 내 기록(이름표·칭호·보상·합계·총), 지난 경기 30판(그림과 자세한 기록), 훈장 */
(function () {
  'use strict';
  const G = window.G, $ = (id) => document.getElementById(id), PR = G.profile, st = PR.st;
  const mk = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const num = (v) => Math.round(v || 0).toLocaleString('ko-KR'), pc = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '–');
  const dur = (s) => (s >= 3600 ? Math.floor(s / 3600) + '시간 ' : '') + Math.floor((s % 3600) / 60) + '분', mmss = (t) => ((t / 60) | 0) + ':' + ('0' + ((t | 0) % 60)).slice(-2);
  const ago = (t) => { const m = Math.max(0, (Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? Math.round(m) + '분 전' : m < 1440 ? Math.round(m / 60) + '시간 전' : Math.round(m / 1440) + '일 전'; };
  const day = (t) => { const d = new Date(t); return d.getMonth() + 1 + '월 ' + d.getDate() + '일 ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
  const TABS = [['me', '내 기록'], ['games', '지난 경기'], ['medals', '훈장']];
  let tab = 'me', pick = 0, stale = true;

  const dl = (host, cls, rows) => { const l = mk('dl', cls, host); for (const r of rows) { const d = mk('div', '', l); mk('dt', '', d, r[0]); mk('dd', '', d, r[1]); } return l; };
  function me(p) {
    const lv = G.levelOf(st.xp), l = mk('div', 'rc-l', p), r = mk('div', 'rc-r', p), card = mk('div', 'rc-card' + (PR.plate ? ' plate-' + PR.plate : ''), l);
    mk('b', 'lv big', card, lv.lv);
    const w = mk('div', 'who', card); mk('strong', '', w, PR.name || '이름 없는 생존자'); mk('span', 'rc-title', w, G.titleName() || '칭호 없음'); mk('u', '', mk('i', 'xp', w)).style.width = (lv.into / lv.need) * 100 + '%'; mk('small', '', w, '경험치 ' + num(lv.into) + ' / ' + num(lv.need));
    const pickRow = (t, list, k, none) => {
      mk('h3', '', l, t);
      const b = mk('div', 'rc-picks', l); b.setAttribute('role', 'group'); b.setAttribute('aria-label', t);
      [['', none]].concat(list).forEach((x) => { const c = mk('button', 'rc-pick', b); c.type = 'button'; if (k === 'plate' && x[0]) mk('i', 'rw-sw plate-' + x[0], c); mk('span', '', c, x[1]); c.setAttribute('aria-pressed', String((PR[k] || '') === x[0])); c.addEventListener('click', () => { PR[k] = x[0]; G.saveProfile(); }); });
    };
    pickRow('칭호', G.myTitles(), 'title', '없음'); pickRow('이름표 무늬', G.myPlates(), 'plate', '민무늬');
    mk('h3', '', l, '레벨 보상');
    const ol = mk('ol', 'rewards', l), next = G.REWARDS.filter((x) => x[0] > lv.lv).slice(0, 4);
    for (const x of next) { const li = mk('li', '', ol); mk('b', '', li, '레벨 ' + x[0]); mk('i', 'rw-sw' + (x[1] === 'plate' ? ' plate-' + x[2] : ' rw-title'), li); mk('span', '', li, G.rewardName(x)); }
    if (!next.length) mk('li', 'none', ol, '모든 보상을 받았습니다.');
    dl(r, 'stats', [['경기', num(st.games)], ['우승', num(st.wins)], ['우승률', pc(st.wins, st.games)], ['5위 안', num(st.top5)], ['처치', num(st.kills)], ['경기당 처치', st.games ? (st.kills / st.games).toFixed(1) : '–'], ['명중률', pc(st.hits, st.shots)], ['머리로 처치', num(st.heads)], ['준 피해', num(st.dealt)], ['버틴 시간', dur(st.time)], ['걸은 거리', G.fmtKm(st.walk)], ['일으켜 세움', num(st.revives) + '번']]);
    mk('h3', '', r, '가장 좋았던 한 판');
    dl(r, 'stats best', [['가장 많은 처치', st.best + '명'], ['가장 큰 피해', num(st.bestDealt)], ['가장 먼 처치', st.longest ? st.longest + ' m' : '–'], ['가장 오래 버팀', st.bestTime ? mmss(st.bestTime) : '–'], ['가장 많이 걸음', st.bestWalk ? G.fmtKm(st.bestWalk) : '–'], ['이어서 접속', st.bestDays + '일']]);
    mk('h3', '', r, '손에 익은 총');
    G.gunTable(r, Object.keys(PR.guns).map((k) => [k, Math.round(PR.guns[k][1]), PR.guns[k][0], PR.guns[k][2], PR.guns[k][3]]).sort((a, b) => b[1] - a[1]).slice(0, 7), '지금까지 총마다 준 피해');
  }

  /* 지난 경기의 방식 이름과 세는 말. 방식을 적어 두기 전의 기록은 예전 말로 */
  G.histMode = (h) => (h.mo && G.modeLabel ? G.modeLabel(h.mo, h.mq) : h.q ? '분대전' : '개인전');
  G.histUnit = (h) => (!h.q ? '명' : h.mo && h.mq === 2 ? '조' : '분대');

  /* 지난 경기의 막대: 제친 상대의 몫(높을수록 좋은 순위), 이긴 판은 별. 아래는 처치 수. 막대를 누르면 그 판을 본다 */
  function chart(host, H, go) {
    const f = mk('figure', 'hist', host), top = Math.max(4, ...H.map((h) => h.k)), cols = H.slice().reverse();
    mk('figcaption', '', f, '최근 ' + H.length + '판');
    const g = mk('div', 'hs-g', f), ax = mk('div', 'hs-ax', g);
    mk('span', '', ax, '1위'); mk('span', '', ax, '절반'); mk('span', '', ax, '꼴찌');
    const row = mk('div', 'hs-row', g), kr = mk('div', 'hs-k', f); mk('span', 'hs-kl', kr, '처치'); const kb = mk('div', 'hs-kr', kr);
    cols.forEach((h, i) => {
      const n = H.length - 1 - i, b = mk('button', '', row), v = h.n > 1 ? (h.n - h.r) / (h.n - 1) : 1, t = G.histMode(h) + ', ' + (h.w ? '우승' : h.n + G.histUnit(h) + ' 중 ' + h.r + '위') + ', 처치 ' + h.k + '명, ' + ago(h.t);
      b.type = 'button'; b.title = t; b.setAttribute('aria-label', t); b.dataset.n = n;
      mk('i', h.q ? 'sq' : '', b).style.height = Math.max(3, v * 100) + '%'; if (h.w) b.firstChild.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l3.2 6.8 7.3.9-5.4 5.1 1.4 7.300L12 18l-6.5 3.6 1.4-7.300L1.5 9.200l7.3-.9z"/></svg>';
      b.addEventListener('click', () => go(n));
      const k = mk('i', '', kb); mk('u', '', k).style.height = (h.k / top) * 100 + '%'; mk('span', '', k, h.k || '');
    });
    const key = mk('p', 'hs-key', f); key.innerHTML = '<i></i>혼자 싸운 판<i class="sq"></i>편을 지은 판<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l3.2 6.8 7.3.9-5.4 5.1 1.4 7.300L12 18l-6.5 3.6 1.4-7.300L1.5 9.200l7.3-.9z"/></svg>우승';
  }
  function detail(p, h) {
    p.textContent = '';
    const hd = mk('div', 'gd-h', p); mk('b', '', hd, h.w ? '우승' : h.r + '위'); const s = mk('div', '', hd); mk('strong', '', s, G.histMode(h) + ' · ' + h.n + G.histUnit(h)); mk('small', '', s, day(h.t));
    if (h.by) mk('p', 'fine', p, G.causeText(h.by, h.how, h.ds));
    dl(p, 'stats', [['처치', h.k + '명'], ['준 피해', h.d === undefined ? '–' : num(h.d)], ['명중률', h.a === undefined ? '–' : h.a + '%'], ['버틴 시간', h.s ? mmss(h.s) : '–'], ['가장 먼 처치', h.l ? h.l + ' m' : '–'], ['옮겨 다닌 거리', h.mv ? G.fmtKm(h.mv[0] + h.mv[1] + h.mv[2]) : '–'], ['회복', h.hl === undefined ? '–' : num(h.hl)], ['경기 경험치', h.xp ? '+' + num(h.xp) : '–']]);
    const two = mk('div', 'gd-c', p), a = mk('div', '', two), b = mk('div', '', two);
    if (h.rt && h.rt.length > 3 && h.sz === G.cfg.SIZE) { G.routeMap(a, true).set(G.routeOf(h)); } else mk('p', 'fine', a, h.rt ? '섬이 달라지기 전의 경기라 동선 지도를 보여 줄 수 없습니다.' : '자세한 기록이 생기기 전의 경기입니다.');
    if (h.g && h.g.length) { mk('h3', '', b, '총마다 준 피해'); G.gunTable(b, h.g); }
    if (h.z && h.z[0] + h.z[1] + h.z[2] + (h.zi ? h.zi[0] + h.zi[1] + h.zi[2] : 0)) { const f = mk('div', 'bodies', b); G.bodyFig(f, '내가 맞힌 곳', h.z); if (h.zi) G.bodyFig(f, '내가 맞은 곳', h.zi); }
    if (h.ms && h.ms.length) { mk('h3', '', b, '함께한 분대원'); const ul = mk('ul', 'mates', b); for (const m of h.ms) { const li = mk('li', '', ul); mk('b', '', li, m[0]); mk('span', '', li, (m[1] ? '끝까지 생존' : '쓰러짐') + (m[2] !== null && m[2] !== undefined ? ' · 처치 ' + m[2] : '') + (m[3] ? ' · 피해 ' + num(m[3]) : '')); } }
  }
  function games(p) {
    const H = PR.hist;
    if (!H.length) { const e = mk('div', 'norec', p); mk('b', '', e, '아직 치른 경기가 없습니다'); mk('p', '', e, '한 판을 마치면 순위와 동선, 쓴 총이 여기에 쌓입니다. 최근 ' + G.HISTORY + '판까지 남습니다.'); const b = mk('button', 'btn primary', e, '출격하러 가기'); b.type = 'button'; b.addEventListener('click', () => { G.lobbyTab('Go'); $('btnPC').focus(); }); return; }
    const l = mk('div', 'rc-l', p), r = mk('div', 'rc-r gd', p);
    let ul = null;
    pick = Math.min(pick, H.length - 1);
    const go = (n, foc) => { pick = n; [].forEach.call(l.querySelectorAll('[data-n]'), (b) => b.setAttribute('aria-pressed', String(+b.dataset.n === n))); detail(r, H[n]); r.scrollTop = 0; const b = ul.children[n].firstChild; b.scrollIntoView({ block: 'nearest' }); if (foc) b.focus(); if (r.offsetTop > l.offsetTop + 40 && r.dataset.seen) r.scrollIntoView({ block: 'start' }); r.dataset.seen = 1; };      // 좁은 화면에서는 기록이 아래에 있으므로 그리로 내려간다
    chart(l, H, go); ul = mk('ol', 'glist', l);
    H.forEach((h, n) => {
      const b = mk('button', h.w ? 'win' : '', mk('li', '', ul)), g = h.g && h.g[0] && h.g[0][1] ? h.g[0][0] : '';
      b.type = 'button'; b.dataset.n = n; mk('b', '', b, h.w ? '우승' : h.r + '위'); const s = mk('span', '', b); mk('strong', '', s, G.histMode(h)); mk('small', '', s, h.n + G.histUnit(h) + ' · ' + ago(h.t));
      mk('em', '', b, '처치 ' + h.k); mk('em', '', b, h.d === undefined ? '' : '피해 ' + num(h.d)); const ic = mk('i', '', b); if (g) { ic.innerHTML = G.gunPic(g); ic.title = G.wname(g); }
      b.addEventListener('click', () => go(n));
    });
    go(pick);
  }

  function medals(p) {
    const L = G.MEDALS, got = L.filter((m) => PR.md[m.id]).length, hd = mk('p', 'md-sum', p);
    mk('b', '', hd, got + ' / ' + L.length); mk('span', '', hd, '받은 훈장의 이름은 칭호로 쓸 수 있습니다. 바탕 모양은 갈래를 나타냅니다: 마름모 싸움, 고리 생존, 육각 섬, 방패 분대.');
    for (const k in G.MEDAL_KIND) {
      mk('h3', '', p, G.MEDAL_KIND[k]);
      const ul = mk('ul', 'medals', p);
      for (const m of L.filter((x) => x.kind === k)) {
        const has = PR.md[m.id], q = G.medalProg(m), li = mk('li', has ? 'has' : '', ul);
        li.innerHTML = G.medalIcon(m); const s = mk('div', '', li); mk('b', '', s, m.name); mk('p', '', s, m.text);
        if (has) mk('small', '', s, day(has).replace(/ \d+:\d+$/, '') + '에 받음'); else { mk('u', '', mk('i', 'ms-bar', s)).style.width = q[2] * 100 + '%'; mk('small', '', s, num(q[0]) + ' / ' + num(q[1]) + m.unit + ' · 경험치 +' + m.xp); }
      }
    }
  }
  const PAGE = { me: me, games: games, medals: medals };
  function build() {
    const h = $('paneStats'), foc = document.activeElement && h.contains(document.activeElement) && document.activeElement.id;
    stale = false; h.textContent = '';
    const bar = mk('div', 'subtabs', h), p = mk('div', 'rc rc-' + tab, h);
    bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', '전적 갈래'); p.setAttribute('role', 'tabpanel'); p.id = 'rcPane'; p.setAttribute('aria-labelledby', 'rc-' + tab);
    for (const t of TABS) { const b = mk('button', '', bar, t[1]); b.type = 'button'; b.id = 'rc-' + t[0]; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'rcPane'); b.setAttribute('aria-selected', String(t[0] === tab)); b.tabIndex = t[0] === tab ? 0 : -1; if (t[0] === 'medals') mk('small', '', b, G.MEDALS.filter((m) => PR.md[m.id]).length + '/' + G.MEDALS.length); b.addEventListener('click', () => { if (tab !== t[0]) G.recordsTab(t[0]); }); }
    PAGE[tab](p);
    if (foc && $(foc)) $(foc).focus({ preventScroll: true });
  }
  G.recordsTab = function (t) { tab = t; build(); $('rc-' + t).focus({ preventScroll: true }); };
  G.on('lobbytab', (t) => { if (t === 'Stats') build(); });
  G.on('recorded', () => { pick = 0; });                     // 막 끝난 판부터 보여 준다
  G.onProfile(() => { stale = true; if ($('paneStats') && !$('paneStats').hidden && G.state === 'title') { const s = $('paneStats').scrollTop; build(); $('paneStats').scrollTop = s; } });
})();
