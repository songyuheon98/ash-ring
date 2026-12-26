/* 잿빛 고리 · wheel — 돌림판과 터치 단추: 치료 키·투척 종류 키·핑 키를 누르고 있으면 둥근 선택판이 뜬다(마우스 방향으로 고르고, 떼면 정해진다).
   짧게 누르면 하던 일 그대로다. 터치에서는 단추를 누른 채 밀거나, 그냥 떼면 판이 남아 있어 칸을 눌러 고른다 (hudnav.js 다음에 읽는다) */
(function () {
  'use strict';
  const G = window.G, P = G.player, H = G.HUDK, mk = H.mk, txt = H.txt, hide = H.hide, HOLD = 190, DEAD = 30, REACH = 95;
  const CODE = { heal: 'KeyF', throwNext: 'KeyY', ping: 'KeyV', jump: 'Space', crouch: 'KeyC', prone: 'KeyZ', use: 'KeyE', vehicle: 'KeyG', mode: 'KeyB', reload: 'KeyR' };
  const codeOf = (a) => { const c = G.KEY && G.KEY[a]; return (Array.isArray(c) ? c[0] : c === '' ? '없음' : c) || CODE[a]; };      // '없음': 단추를 비워 둔 동작
  const typing = (e) => { const t = e.target; return !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable); };
  const ui = (k) => { if (G.audio && G.audio.ui) G.audio.ui(k); };
  G.wheelOpen = false;

  /* ── 핑 ── 말의 종류와 분대원의 대답은 sqtalk.js(G.sqPing, G.SQ_TALK)가 맡는다. 여기서는 판만 그린다 */
  const po = new THREE.Vector3(), pd = new THREE.Vector3();
  const squadOn = () => (G.sq.on && G.state === 'play') || (G.state === 'room' && G.solo);
  /* kind: G.SQ_TALK의 종류, 또는 pin(가리킨 곳에 지도 표식). VR의 바퀴도 이것을 부른다 */
  G.quickPing = function (kind) {
    if (kind !== 'pin') return G.sqPing(kind);
    G.getAim(po, pd);
    const h = G.hitscan(po.x, po.y, po.z, pd.x, pd.y, pd.z, 700, null);
    if (h.t >= 700 || !G.setPin || !P.alive) return false;      // 하늘을 가리켰다
    G.setPin(po.x + pd.x * h.t, po.z + pd.z * h.t);
    return true;
  };

  /* ── 칸 목록 ── */
  const heal = H.HEALS.map((d) => ({ id: d[0], name: d[2], icon: d[0], n: () => P[d[1]] | 0, ok: () => (P[d[1]] | 0) > 0,
    sub: () => { const h = G.HEAL && G.HEAL[d[0]]; return h ? (h.boost ? '활력 +' + h.boost : d[0] === 'bandage' ? '체력 +' + h.hp + ' (' + h.cap + '까지)' : '체력 ' + h.cap + '까지') + ' · ' + h.t.toFixed(1) + '초' : ''; }, run: () => { if (G.healUse) G.healUse(d[0]); } }));
  const TSUB = { nade: '터지면 둘레를 다치게 한다', smoke: '짙은 연기로 가린다', flash: '본 사람의 눈을 멀게 한다', fire: '바닥을 태워 길을 막는다' };
  const toss = H.THROWS.map((d) => ({ id: d[0], name: d[2], icon: d[0], n: () => P[d[1]] | 0, ok: () => (P[d[1]] | 0) > 0, now: () => P.throwKind === d[0], sub: () => TSUB[d[0]], run: () => { if (P.throwKind !== d[0]) { P.throwKind = d[0]; H.note('투척 · ' + d[2], 'info'); } } }));
  const say = (d) => ({ id: d[0], name: d[1], html: '<img alt="" src="' + G.sqPic(d[0]).image.toDataURL() + '">', n: null, ok: () => true, sub: () => d[3], run: () => G.sqPing(d[0]) });
  let talk = null, faint = null;                                // 그림은 처음 열 때 한 번 굽는다. 기절하면 할 수 있는 말만 남긴다
  const says = () => (P.down ? faint || (faint = [['help', '도와줘', '', '내 자리를 알린다'], ['thanks', '고마워', '', '분대에 인사']].map(say)) : talk || (talk = G.SQ_TALK.map(say)));
  const SETS = G.WHEEL_SETS = {
    heal: { key: 'heal', title: '회복', done: '놓으면 쓴다', list: () => heal, tap: () => G.useMed(), can: () => !P.down },
    throwNext: { key: 'throwNext', title: '투척', done: '놓으면 고른다', list: () => toss.filter((q) => q.ok() || q.id === 'nade' || (G.THROW_ON && q.id !== 'fire') || (G.THROW_ON && P.fires !== undefined)), tap: () => { if (G.throwNext) G.throwNext(); }, can: () => !P.down },
    ping: { key: 'ping', title: '분대에 말하기', done: '놓으면 보낸다', list: says, tap: () => G.sqPing(), can: squadOn }
  };

  G.WHEELS = SETS;                                             // 다른 파일이 돌림판을 더한다(cans.js: 도구)

  /* ── 판 그리기 ── */
  let root, svg, mid = {}, cells = [], held = null, sel = -1, vx = 0, vy = 0, sticky = false;
  const R0 = 82, R1 = 176;
  function arc(a0, a1, r0, r1) {
    const p = (r, a) => (Math.sin(a) * r).toFixed(1) + ' ' + (-Math.cos(a) * r).toFixed(1), g0 = 5 / r0, g1 = 5 / r1, big = a1 - a0 > Math.PI ? 1 : 0;   // 칸 사이 틈은 안팎이 같은 폭
    return 'M' + p(r0, a0 + g0) + 'L' + p(r1, a0 + g1) + 'A' + r1 + ' ' + r1 + ' 0 ' + big + ' 1 ' + p(r1, a1 - g1) + 'L' + p(r0, a1 - g0) + 'A' + r0 + ' ' + r0 + ' 0 ' + big + ' 0 ' + p(r0, a0 + g0) + 'Z';
  }
  function build() {
    root = mk('div', '', document.body); root.id = 'wheel'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '빠른 선택');
    const ring = mk('div', 'wring', root);
    svg = mk('div', 'wsvg', ring); mid.lab = mk('div', 'wlabs', ring);
    const m = mk('div', 'wmid', ring); mid.t = mk('b', '', m); mid.s = mk('span', '', m); mid.h = mk('i', '', m);
    root.addEventListener('pointerdown', (e) => {               // 남아 있는 판(터치): 칸을 누르면 정하고, 밖을 누르면 닫는다
      if (!sticky) return;
      e.preventDefault(); e.stopPropagation();
      const r = ring.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.hypot(dx, dy) / (r.width / 400);
      if (d > R0 - 14 && d < R1 + 16) { choose(dx, dy, 1); close(true); } else close(false);
    });
  }
  function open(set) {
    if (!root) build();
    const L = (held.list = set.list()), n = L.length, st = (Math.PI * 2) / n;
    let s = '<svg viewBox="-200 -200 400 400" aria-hidden="true">';
    for (let i = 0; i < n; i++) s += '<path d="' + arc((i - 0.5) * st, (i + 0.5) * st, R0, R1) + '"/>';
    svg.innerHTML = s + '<path class="wtick" d="M0 -190L9 -179H-9Z"/></svg>'; mid.lab.textContent = ''; cells = [];
    const ps = svg.querySelectorAll('path');
    L.forEach((q, i) => {
      const a = i * st, lab = mk('div', 'wl', mid.lab, q.html || H.icon(q.icon)), ok = q.ok();
      lab.style.left = 50 + (Math.sin(a) * (R0 + R1)) / 8 + '%'; lab.style.top = 50 - (Math.cos(a) * (R0 + R1)) / 8 + '%';
      mk('b', '', lab).textContent = q.name;
      if (q.n) mk('span', '', lab).textContent = q.now && q.now() ? q.n() + ' · 지금' : String(q.n());
      if (!ok) { lab.classList.add('no'); ps[i].classList.add('no'); }
      cells.push({ p: ps[i], l: lab, ok: ok });
    });
    mid.tick = ps[n]; sel = -2; vx = vy = 0; sticky = false; pick(-1);
    G.wheelOpen = true; P.trig = false; root.hidden = false; ui('open');
  }
  function pick(i) {
    if (i === sel) return;
    if (sel >= 0 && cells[sel]) { cells[sel].p.classList.remove('on'); cells[sel].l.classList.remove('on'); }
    sel = i;
    const S = SETS[held.type], q = i >= 0 ? held.list[i] : null, c = cells[i];
    if (c && c.ok) { c.p.classList.add('on'); c.l.classList.add('on'); }
    mid.tick.style.display = q ? '' : 'none';
    if (q) mid.tick.setAttribute('transform', 'rotate(' + (i * 360) / cells.length + ')');
    txt(mid.t, q ? q.name : S.title); txt(mid.s, q ? (c.ok ? q.sub() : q.n ? '가진 것이 없다' : '지금은 쓸 수 없다') : H.COARSE ? '밀어서 고르기' : G.padOn ? '오른쪽 스틱으로 고르기' : '마우스로 고르기'); txt(mid.h, q && c.ok ? (sticky ? '' : S.done) : H.COARSE ? '' : '가운데에서 떼면 취소');
    if (q) ui('hover');
  }
  function choose(x, y, dead) {
    if (Math.hypot(x, y) < dead) { pick(-1); return; }
    const n = cells.length;
    pick(((Math.round((Math.atan2(x, -y) / (Math.PI * 2)) * n) % n) + n) % n);
  }
  function close(go) {
    const h = held, q = go && h && sel >= 0 && cells[sel].ok ? h.list[sel] : null;
    G.wheelOpen = false; sticky = false; held = null; P.trig = false; if (root) root.hidden = true;
    if (h && h.timer) clearTimeout(h.timer);
    if (q) { ui('click'); q.run(); } else ui('close');
  }
  const can = (type) => (G.state === 'play' || G.state === 'room') && !G.inVR && !G.paused && !G.invOpen && !G.bigMap && P.alive && SETS[type].can();
  function begin(type, by) {
    held = { type: type, by: by, timer: 0, list: null };
    held.timer = setTimeout(() => { if (held && held.type === type && !G.wheelOpen) { if (can(type)) open(SETS[type]); else held = null; } }, HOLD);
  }
  function finish() {                                           // 손을 뗐다: 판이 떠 있으면 고른 것을, 아니면 짧은 누르기로
    if (!held) return;
    if (G.wheelOpen) { if (sel < 0 && H.COARSE) { sticky = true; mid.s._t = null; txt(mid.s, '칸을 눌러 고르기'); return; } close(true); return; }
    const t = held.type; clearTimeout(held.timer); held = null;
    if (can(t)) SETS[t].tap();
  }

  /* ── 입력 ── 다른 파일의 단축키보다 먼저 받는다 */
  const eat = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  function byCode(c) { for (const t in SETS) if (codeOf(SETS[t].key) === c) return t; return ''; }
  window.addEventListener('keydown', (e) => {
    if (G.wheelOpen) {
      if (e.code === 'Escape') { eat(e); if (!e.repeat) close(false); return; }
      const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (m) { eat(e); if (!e.repeat && +m[1] <= cells.length) { pick(+m[1] - 1); close(true); } return; }
    }
    if (e.ctrlKey || e.altKey || e.metaKey || typing(e)) return;
    const t = byCode(e.code);
    if (!t || (!held && !can(t))) return;
    eat(e);
    if (!e.repeat && !held) begin(t, e.code);
  }, true);
  window.addEventListener('keyup', (e) => { if (held && held.by === e.code) finish(); }, true);
  window.addEventListener('blur', () => { if (G.wheelOpen) close(false); else if (held) { clearTimeout(held.timer); held = null; } });
  const taken = (c) => { for (const a in G.KEY || {}) if (G.KEY[a] === c) return a; return ''; };
  window.addEventListener('mousedown', (e) => {
    if (G.wheelOpen) { if (H.COARSE) return; eat(e); if (e.button === 0) close(true); else if (e.button === 2) close(false); return; }
    if (!G.renderer || e.target !== G.renderer.domElement) return;
    const c = 'Mouse' + e.button, a = taken(c), t = byCode(c) || (e.button === 1 && (!a || a === 'ping') ? 'ping' : '');      // 가운데 단추도 핑
    if (t && can(t)) { eat(e); begin(t, c); }
  }, true);
  window.addEventListener('mouseup', (e) => { if (held && held.by === 'Mouse' + e.button) finish(); }, true);
  window.addEventListener('mousemove', (e) => {
    if (!G.wheelOpen || H.COARSE) return;
    e.stopImmediatePropagation();                               // 고르는 동안 시야는 멈춘다
    if (document.pointerLockElement) { vx += e.movementX; vy += e.movementY; const l = Math.hypot(vx, vy); if (l > REACH) { vx *= REACH / l; vy *= REACH / l; } } else { vx = e.clientX - window.innerWidth / 2; vy = e.clientY - window.innerHeight / 2; }
    choose(vx, vy, DEAD);
  }, true);
  window.addEventListener('wheel', (e) => { if (!G.wheelOpen) return; eat(e); const n = cells.length; pick(sel < 0 ? 0 : (sel + (e.deltaY > 0 ? 1 : -1) + n) % n); }, { capture: true, passive: false });
  let tid = null, tx = 0, ty = 0;
  window.addEventListener('pointerdown', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-wheel]') : null;
    if (!b || held) return;
    const t = b.dataset.wheel;
    if (!can(t)) return;
    eat(e); tid = e.pointerId; tx = e.clientX; ty = e.clientY; begin(t, 'touch');
  }, true);
  window.addEventListener('pointermove', (e) => { if (e.pointerId === tid && G.wheelOpen && !sticky) choose(e.clientX - tx, e.clientY - ty, 24); }, true);
  window.addEventListener('pointerup', (e) => { if (e.pointerId === tid) { tid = null; if (held && held.by === 'touch') finish(); } }, true);
  window.addEventListener('pointercancel', (e) => { if (e.pointerId === tid) { tid = null; if (held) close(false); } }, true);
  for (const k of ['over', 'title', 'match']) G.on(k, () => { if (held || G.wheelOpen) close(false); });
  G.on('tick', () => { if (G.wheelOpen && held && !can(held.type)) close(false); });

  /* ── 터치 단추 ── 이동·시선은 desk.js가 맡고, 여기서는 오른손 단추들을 한 격자로 다시 놓는다.
     함수가 따로 없는 동작(점프·앉기·사용…)은 그 단축키를 누른 것처럼 알려서, 키를 다루는 파일이 바뀌어도 그대로 통한다 */
  function press(action, on) {
    const c = codeOf(action), key = c.replace(/^Key/, '').toLowerCase();
    document.body.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c === 'Space' ? ' ' : key, bubbles: true, cancelable: true }));
  }
  H.tap = (a) => { press(a, true); setTimeout(() => press(a, false), 90); };
  let aiming = false;
  function aim(on) {                                            // 조준: 오른쪽 단추를 누르고 있는 것처럼
    if (aiming === on) return;
    aiming = on;
    const cv = G.renderer.domElement, lp = G.lockPointer;
    G.lockPointer = () => {};                                   // 터치에서는 마우스를 붙잡지 않는다
    const send = (t) => cv.dispatchEvent(new MouseEvent(t, { button: 2, bubbles: true, cancelable: true }));
    try { if (on || G.opt.toggleAds) send('mousedown'); if (!on || G.opt.toggleAds) send('mouseup'); } finally { G.lockPointer = lp; }
  }
  const tb = {};
  function touchPad() {
    const T = document.getElementById('touch');
    if (!T) return;
    const PIC = { tMap: ['u_map', '지도', 'map'], tInv: ['bag', '배낭', 'bag'], tMed: ['med', '치료', 'med'], tReload: ['u_reload', '장전', 'rel'], tNade: ['nade', '투척', 'nade'], tSwap: ['u_swap', '무기', 'swap'] };
    for (const id in PIC) { const b = document.getElementById(id); if (!b) continue; b.innerHTML = H.icon(PIC[id][0]) + '<span>' + PIC[id][1] + '</span>'; b.style.gridArea = PIC[id][2]; }
    const add = (k, ic, name, down, up) => {
      const b = (tb[k] = mk('button', '', T, H.icon(ic) + '<span>' + name + '</span>')); b.type = 'button'; b.style.gridArea = k;
      if (down) b.addEventListener('pointerdown', (e) => { e.preventDefault(); if ((G.state === 'play' || G.state === 'room') && !G.paused) down(); });
      if (up) for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, up);
      return b;
    };
    add('ping', 'u_ping', '핑').dataset.wheel = 'ping'; add('kind', 'smoke', '종류').dataset.wheel = 'throwNext';
    const med = document.getElementById('tMed'); if (med) med.dataset.wheel = 'heal';
    let useAs = '';
    add('use', 'u_hand', '사용', () => { useAs = tb.use.dataset.as || 'use'; press(useAs, true); }, () => { if (useAs) { press(useAs, false); useAs = ''; } });
    let hop = false;
    add('jump', 'u_jump', '점프', () => { hop = true; press('jump', true); }, () => { if (hop) { hop = false; press('jump', false); } });
    let low = false;
    add('low', 'u_crouch', '앉기', () => { if (G.opt.toggleCrouch) { H.tap('crouch'); return; } low = !low; press('crouch', low); });       // 누를 때마다 앉고 일어선다
    if (G.KEY && G.KEY.prone) { add('prone', 'u_prone', G.actName('prone', 2), () => H.tap('prone')).style.gridArea = 'swap'; T.classList.add('lie'); }       // 무기는 칸을 눌러 바꾸므로 그 자리에
    add('aim', 'u_aim', '조준', () => aim(!aiming));
    G.on('match', () => { aim(false); if (low) { low = false; press('crouch', false); } });
    if (H.COARSE) H.parts.push(() => {
      const car = !!P.vehicle || (!P.air && !!G.nearVehicle && !!G.nearVehicle() && !G.sq.revTarget), as = car ? 'vehicle' : 'use';
      if (tb.use.dataset.as !== as) { tb.use.dataset.as = as; tb.use.innerHTML = H.icon(car ? 'u_car' : 'u_hand') + '<span>' + (car ? '차' : '사용') + '</span>'; }
      H.tog(tb.use, 'lit', car || !!G.nearWall || !!G.sq.revTarget || !!G.swapOffer);
      H.tog(tb.aim, 'on', aiming); H.tog(tb.low, 'on', P.stance ? P.stance === 'crouch' : !!P.crouch); if (tb.prone) H.tog(tb.prone, 'on', P.stance === 'prone' || !!P.prone);
      H.tog(tb.kind, 'off', !(P.smokes || P.flashes || P.fires));
      if (aiming && (P.air || P.down || !P.alive)) aim(false);
    });
  }
  G.on('init', touchPad);
})();
