/* 잿빛 고리 · hud — PC·터치 화면 표시의 뼈대: 체력·방탄·물품, 무기 네 칸, 조준선과 명중 표시, 맞은 방향, 가운데 두 더미(위: 경고와 큰 알림, 아래: 처치·바꾸기·안내·줍기·치료), 처치 소식.
   나침반·표식·분대·비행선·차는 hudnav.js, 돌림판은 wheel.js, 모양은 hud.css.
   원칙: 겹칠 수 있는 것은 모두 같은 더미(flex)에 넣어 겹치지 않게 하고, 지금 쓸모없는 것은 흐려지거나 사라진다 */
(function () {
  'use strict';
  const G = window.G, $ = (id) => document.getElementById(id), el = {};
  G.SLOTS = ['pistol', 'smg', 'rifle', 'shotgun', 'sniper'];     // 칸 나누기(arsenal.js)가 없을 때 쓰던 숫자 키 차례
  const SLOT4 = ['sight', 'muzzle', 'grip', 'mag'], VK = ['vest1', 'vest1', 'armor', 'vest3'], HK = ['helm1', 'helm1', 'helm2', 'helm3'];
  const HEALS = [['med', 'meds', '구급상자', 'med'], ['bandage', 'bandages', '붕대', 'bandage'], ['drink', 'drinks', '회복 물약', 'drink']];
  const THROWS = [['nade', 'nades', '수류탄', ''], ['smoke', 'smokes', '연막탄', ''], ['flash', 'flashes', '섬광탄', ''], ['fire', 'fires', '화염병', '']];
  const NAMES = { nade: '수류탄', blast: '폭발', vehicle: '차량', car: '차량', fire: '화염', med: '구급상자', bandage: '붕대', drink: '회복 물약' };
  const MODE = { single: ['단발', 1], burst: ['점사', 3], auto: ['연사', 6] }, AMK = { small: 'amS', mid: 'amM', big: 'amB', shell: 'amH' };
  const COARSE = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
  let last = 0, prev = 0, vit, vh = 720, vw = 1280, rem = 16, inGame = false, sized = null;      // sized: 화면 크기를 다시 잰다. true/false를 주면 html.ingame(경기 화면인가)도 바꾼다

  /* 단축키 이름: 바꾼 키(G.keyName)를 따르고, 터치에서는 화면 단추 이름을 쓴다 */
  const TN = { fwd: '위로', back: '아래로', left: '왼쪽', right: '오른쪽', swap: '무기' };      // 끌어서 하는 것만 짧게. 나머지는 keys.js의 표 하나를 본다
  const key = (a) => (COARSE ? TN[a] || G.actName(a, 2) : G.keyName(a) || a);
  let soft = true;                                             // 쓸모없는 표시를 흐리게 해도 되는가(설정)

  /* DOM 쓰기 도우미: 값이 바뀔 때만 쓴다 */
  const mk = (tag, cls, parent, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; if (parent) parent.appendChild(n); return n; };
  const txt = (n, v) => { if (n._t !== v) { n._t = v; n.textContent = v; } };
  const pct = (n, v) => { v = Math.round(G.clamp(v, 0, 100) * 2) / 2; if (n._w !== v) { n._w = v; n.style.width = v + '%'; } };
  const cls = (n, v) => { if (n._c !== v) { n._c = v; n.className = v; } };
  const hide = (n, v) => { v = !!v; if (n._h !== v) { n._h = v; n.hidden = v; } };
  const tog = (n, c, v) => { v = !!v; const k = '_g' + c; if (n[k] !== v) { n[k] = v; n.classList.toggle(c, v); } };
  const icon = (k) => (G.icon ? G.icon(k) : '');
  /* '[E] 바꾸기'처럼 대괄호로 적은 키 이름을 자판 모양으로 바꿔 넣는다 */
  function keyed(n, s) {
    if (n._t === s) return;
    n._t = s; n.textContent = '';
    for (const p of s.split(/(\[[^\]]+\])/)) if (p) { if (p[0] === '[') mk('kbd', '', n).textContent = p.slice(1, -1); else n.appendChild(document.createTextNode(p)); }
  }
  /* 잠깐 떴다 사라지는 표시는 미리 만들어 둔 애니메이션을 처음부터 다시 돌린다(매 프레임 할 일이 없다). 끝나면 안 보이는 바탕 상태로 돌아간다 */
  const NOANIM = { play() {}, cancel() {} };
  function anim(n, frames, ms) {
    if (!n.animate) return NOANIM;
    const a = n.animate(frames, { duration: ms, easing: 'linear' });
    a.cancel();
    return a;
  }
  const replay = (a) => { a.cancel(); a.play(); };
  /* 다른 HUD 파일과 나눠 쓰는 도우미. parts: 1초에 열두 번쯤 부르는 함수들 (now, act, dt) */
  const H = (G.HUDK = { mk: mk, txt: txt, pct: pct, cls: cls, hide: hide, tog: tog, icon: icon, keyed: keyed, key: key, COARSE: COARSE, el: el, parts: [], rem: () => rem, vh: () => vh, note: (t, k) => note(t, k), alert: (a, b, k) => alertMsg(a, b, k) });

  G.initHud = function () {
    ['alive', 'kills', 'zoneTxt', 'zoneBar', 'zoneBox', 'feed', 'cross', 'hint', 'banner', 'gridRef', 'placeName', 'compass',
     'squadList', 'sqCount', 'squads', 'downBox', 'downBar', 'downTxt', 'revBox', 'revBar', 'revTxt', 'hud', 'clock'].forEach((k) => { el[k] = $(k); });
    vit = document.querySelector('.vitals'); vit.classList.remove('plate');
    document.querySelector('.weapon').classList.remove('plate');
    buildVitals(); buildWeapon(); buildCentre(); buildStacks();
    const size = (sized = (on) => { if (typeof on === 'boolean') { inGame = on; document.documentElement.classList.toggle('ingame', on); } vh = window.innerHeight || 720; vw = window.innerWidth || 1280; rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; });
    size(); window.addEventListener('resize', size); const fade = () => { soft = G.opt.calm !== false && !G.opt.hiCon; }; fade(); G.onOpt((k) => { if (k === 'ui') size(); if (/^cross/.test(k)) crossOpt(); if (k === 'calm' || k === 'hiCon') fade(); });
    crossOpt(); el.score = document.querySelector('.score'); el.weapon = document.querySelector('.weapon');
    G.on('hit', onHit); G.on('hurt', onHurt); G.on('kill', onKill); G.on('match', reset); G.on('title', reset); G.on('title', () => sized(false));
    G.on('keys', () => { if (G.room) G.room.sig = ''; castOn = ''; });       // 단추를 바꾸면 훈련 과정의 단추 이름도 새로 적는다(room.js가 다시 그린다)
    if (H.init) H.init();                                       // hudnav.js의 자리
    const feed0 = G.feed;                                       // 소식 기록(G.feedLog)은 여섯 줄뿐이라, 한순간에 몰리면(가방 줍기, 난전) 화면이 읽기 전에 밀려난다. 들어오는 대로 옮긴다
    G.feed = function (text, kind, w) { feed0(text, kind, w); if (!G.inVR && G.state !== 'title') drain(); };
  };

  /* ── 왼쪽 아래: 방탄, 자세, 체력, 활력, 추진, 물품 ── */
  let vest, helm, ghost = 100, ghostT = 0, hpWas = 100, hurtT = 0, vitT = 0, vitSig = 0, itemT = 0, itemSig = '';
  const heals = [], throws = [];
  const touchUse = () => { const P = G.player; return (G.state === 'play' || G.state === 'room') && !G.paused && P.alive && !P.down; };
  function gearCell(parent, label, kinds) {
    const box = mk('div', 'gearc', parent), ic = mk('span', 'gic', box), pic = mk('span', '', ic);
    mk('span', 'gcrk', ic, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 0 9.5 8 14.5 12 9 17.5 12.5 24"/></svg>');
    const lv = mk('b', 'glv', ic), bar = mk('i', '', mk('span', 'gbar', box)), num = mk('b', 'gnum', box);
    ic.title = label;
    return { box: box, pic: pic, n: lv, bar: bar, num: num, kinds: kinds, show: -1, lastLv: 1, brkT: 0, brkLv: 1 };
  }
  function itemCell(parent, d, heal) {
    const box = mk('div', 'itc off', parent, icon(d[0]));
    box.title = d[2]; hide(box, true);
    const n = mk('b', '', box), k = d[3] && !COARSE ? mk('kbd', '', box) : null;
    if (COARSE) box.addEventListener('pointerdown', (e) => {   // 터치: 칸을 눌러 쓰거나 고른다
      if (!touchUse()) return;
      e.preventDefault();
      if (!heal) G.player.throwKind = d[0]; else if (G.healUse) G.healUse(d[0]); else G.useMed();
    });
    return { box: box, n: n, k: k, act: d[3], kind: d[0], key: d[1], cnt: -1, seen: false };
  }
  function buildVitals() {
    vit.textContent = '';
    el.gear = mk('div', 'gear', vit); vest = gearCell(el.gear, '방탄조끼', VK); helm = gearCell(el.gear, '방탄모', HK);
    const row = mk('div', 'hprow', vit);
    el.stance = mk('span', 'stance', row); el.stance.setAttribute('role', 'img');
    const bars = mk('div', 'hpbars', row), hb = mk('div', 'bar hp', bars);
    el.ghost = mk('i', 'ghost', hb); el.hpBar = mk('i', '', hb);
    el.boostBar = mk('div', 'bbar', bars, '<i></i><u></u>'); el.boost = el.boostBar.firstChild; hide(el.boostBar, true);
    el.fuRow = mk('div', 'fbar', bars, '<span>추진</span><em><i></i></em>'); el.fuBar = el.fuRow.querySelector('i'); hide(el.fuRow, true);
    el.hpTxt = mk('b', 'hpn', row);
    const strip = mk('div', 'istrip', vit);
    el.meds = mk('div', 'itcs', strip); el.nades = mk('div', 'itcs', strip);
    el.healKey = COARSE ? null : mk('kbd', 'gkey', el.meds); el.throwKey = COARSE ? null : mk('kbd', 'gkey', el.nades);
    HEALS.forEach((d) => heals.push(itemCell(el.meds, d, true))); THROWS.forEach((d) => throws.push(itemCell(el.nades, d, false)));
  }
  function gearTick(c, lv, dur, tbl, now) {
    if (lv > 0) c.lastLv = lv;
    const brk = !lv && now < c.brkT, show = brk ? c.brkLv : lv;
    hide(c.box, !show);                                        // 없는 방탄구는 자리도 차지하지 않는다
    if (c.show !== show) { c.show = show; c.pic.innerHTML = icon(c.kinds[show]); txt(c.n, show ? String(show) : ''); }
    const max = tbl[lv] ? tbl[lv].hp : 75, k = lv ? dur / max : 0;
    cls(c.box, 'gearc' + (brk ? ' broke' : k < 0.3 ? ' worn' : ''));
    pct(c.bar, k * 100); txt(c.num, brk ? '파손' : Math.ceil(dur));
  }
  function itemTick(list, P, cur) {
    let any = false;
    for (let i = 0; i < list.length; i++) {
      const c = list[i], n = P[c.key] | 0;
      if (n > 0) c.seen = true;
      if (c.cnt !== n) { c.cnt = n; c.n.textContent = n; }
      hide(c.box, !c.seen);                                      // 한 번도 가져 본 적 없는 것은 자리를 차지하지 않는다
      cls(c.box, 'itc' + (n ? '' : ' off') + (c.kind === cur && n ? ' sel' : ''));
      if (c.k) txt(c.k, key(c.act));
      if (c.seen) any = true;
    }
    return any;
  }
  const STN = { u_stand: '서 있음', u_run: '달리기', u_crouch: '웅크림', u_prone: '엎드림', u_swim: '헤엄', u_chute: '하늘', u_ship: '비행선', u_car: '차 안' };
  let stNow = '', leanNow = 0;
  function stance(P) {
    const s = P.vehicle ? 'u_car' : P.swim ? 'u_swim' : P.ride ? 'u_ship' : P.glide || P.deploy || P.fall || P.wing ? 'u_chute' : P.down || P.prone || P.stance === 'prone' ? 'u_prone' : P.stance === 'crouch' || P.crouch ? 'u_crouch' : P.sprint && P.speed > 4.6 ? 'u_run' : 'u_stand';
    if (s !== stNow) { stNow = s; el.stance.innerHTML = icon(s); el.stance.setAttribute('aria-label', STN[s]); }
    tog(el.stance, 'idle', s === 'u_stand' || s === 'u_run');
    const l = Math.round((P.lean || 0) * 16);                  // 기울이기: 그림도 그쪽으로 기운다
    if (l !== leanNow) { leanNow = l; el.stance.style.transform = l ? 'rotate(' + l + 'deg)' : ''; }
  }
  function vitals(P, now, dt) {
    if (P.hp < hpWas - 0.5) { hurtT = now + 0.35; ghostT = now + 0.5; }             // 맞으면 테두리가 번쩍이고, 방금 잃은 만큼은 빗금으로 잠깐 남는다
    hpWas = P.hp; tog(vit, 'hurt', now < hurtT);
    if (P.hp >= ghost) ghost = P.hp; else if (now > ghostT) ghost = Math.max(P.hp, ghost - 55 * dt);
    pct(el.hpBar, P.hp); pct(el.ghost, ghost); cls(el.hpBar, P.down || P.hp < 30 ? 'low' : P.hp < 60 ? 'mid' : ''); txt(el.hpTxt, Math.ceil(P.hp));
    const b = P.boost || 0, fuel = P.fuel === undefined ? 100 : P.fuel;
    hide(el.boostBar, !(b > 0)); pct(el.boost, b); cls(el.boostBar, 'bbar' + (b > 0 && P.hp < 100 && P.alive && !P.down ? ' run' : '') + (b >= 60 ? ' hi' : ''));
    hide(el.fuRow, fuel >= 99.5 || P.down); pct(el.fuBar, fuel);                     // 추진 연료는 쓰는 동안에만
    gearTick(vest, P.vestLv || (P.armor > 0 ? 2 : 0), P.armor, G.ARMOR.vest, now); gearTick(helm, P.helmLv || 0, P.helm || 0, G.ARMOR.helm, now);
    stance(P);
    const h = itemTick(heals, P, P.healT > 0 ? P.healKind || 'med' : ''), t = itemTick(throws, P, P.throwKind || 'nade');
    hide(el.meds, !h); hide(el.nades, !t);
    if (el.healKey) { txt(el.healKey, key('heal')); txt(el.throwKey, key('throw')); }
    /* 아무 일도 없으면 흐려진다: 체력은 가득할 때, 물품은 다치지 않았고 수가 그대로일 때 */
    const sig = P.hp + b * 3 + (P.armor || 0) * 7 + (P.helm || 0) * 13 + (P.healT > 0 ? 1e4 : 0), is = P.throwKind + P.meds + P.bandages + P.drinks + P.nades + P.smokes + P.flashes + P.fires;
    if (sig !== vitSig) { vitSig = sig; vitT = now; }
    if (is !== itemSig) { itemSig = is; itemT = now; }
    tog(vit, 'calm', soft && P.hp >= 100 && !(b > 0) && now - vitT > 5 && !P.down);
    tog(el.meds, 'dim', soft && P.hp >= 100 && !(P.healT > 0) && now - itemT > 5); tog(el.nades, 'dim', soft && now - itemT > 5 && !(G.nadeAiming && G.nadeAiming()));
    tog(el.hud, 'lowhp', P.alive && !P.down && P.hp < 30 && G.state === 'play');
  }

  /* ── 오른쪽 아래: 지금 든 무기와 네 칸(긴 총 둘, 보조 무기, 근접) ── */
  const attNow = ['', '', '', ''], cells = [], bar = ['', '', '', ''];
  let wNow = '', modeNow = '', amNow = null, slotT = 0, barMode = '';
  const slotOf = (id) => { const W = G.WEAPONS[id]; return (W && W.slot) || (id === 'pistol' || id === 'revolver' ? 'side' : id === 'axe' ? 'melee' : 'long'); };
  /* n번 칸의 무기. 칸을 나누는 arsenal.js가 없으면 종류로 어림한다(긴 총이 셋 이상이면 든 총을 둘째 칸에) */
  function slotId(n) {
    if (G.slotWeapon) return G.slotWeapon(n) || '';
    const P = G.player, want = n < 3 ? 'long' : n === 3 ? 'side' : 'melee';
    let i = 0, got = '';
    for (const w of P.weapons) { if (slotOf(w) !== want) continue; i++; if (i === (n === 2 ? 2 : 1)) got = w; else if (n === 2 && i > 2 && w === P.weapons[P.cur]) got = w; }
    return got;
  }
  H.slotId = slotId; H.slotOf = slotOf; H.THROWS = THROWS; H.HEALS = HEALS; H.AMK = AMK;
  function buildWeapon() {
    const w = document.querySelector('.weapon');
    w.textContent = '';
    const top = mk('p', 'wtop', w);
    el.attRow = mk('span', 'attrow', top); el.wname = mk('b', 'wname', top); el.wmode = mk('span', 'wmode', top);
    const am = mk('p', 'ammo', w);
    el.wlow = mk('em', 'wlow', am); el.ammoMag = mk('b', '', am); el.ammoRes = mk('span', 'ares', am); el.ammoType = mk('span', 'atype', am);
    el.ammoRow = am; el.magBar = mk('i', '', mk('span', 'mbar', w));
    el.slots = mk('ol', 'wslots', w);
    for (let n = 1; n <= 4; n++) {
      const li = mk('li', 'none', el.slots), k = mk('kbd', '', li), pic = mk('span', '', li), c = mk('b', '', li);
      cells.push({ li: li, k: k, pic: pic, c: c, id: null });
      if (COARSE) li.addEventListener('pointerdown', (e) => {
        if (!touchUse() || !cells[n - 1].id) return;
        e.preventDefault();
        if (G.selectSlot) G.selectSlot(n); else { const i = G.player.weapons.indexOf(cells[n - 1].id); if (i >= 0) G.setWeapon(i); }
      });
    }
  }
  function weapon(P, id, now) {
    const W = (G.wstat && G.wstat(id)) || G.WEAPONS[id], at = P.att && P.att[id], melee = slotOf(id) === 'melee', B = G.WEAPONS[id];
    if (wNow !== id) { wNow = id + W.mode; txt(el.wname, B.name); modeNow = ''; amNow = null; slotT = now; }
    const modes = B.modes || W.modes, m0 = (P.mode && P.mode[id]) || (modes && modes[0]) || (W.auto ? 'auto' : 'single'), ms = melee ? 'x' : m0 + (modes && modes.length > 1 ? '+' + key('mode') : '');
    if (ms !== modeNow) {                                     // 사격 방식: 막대 수(하나·셋·여럿)와 이름
      modeNow = ms; el.wmode.textContent = '';
      if (!melee) {
        const D = MODE[m0] || MODE.single, g = mk('i', 'mg', el.wmode);
        for (let i = 0; i < D[1]; i++) mk('u', '', g);
        mk('span', '', el.wmode).textContent = W.pellets > 1 && m0 === 'single' ? '산탄' : D[0];
        if (modes && modes.length > 1 && !COARSE) mk('kbd', '', el.wmode).textContent = key('mode');
      }
    }
    let ac = false;
    for (let i = 0; i < 4; i++) { const a = (at && at[SLOT4[i]]) || ''; if (attNow[i] !== a) { attNow[i] = a; ac = true; } }
    if (ac) {                                                 // 이 총에 단 부착물만 작은 그림으로
      el.attRow.textContent = '';
      for (let i = 0; i < 4; i++) if (attNow[i]) mk('span', '', el.attRow, icon(attNow[i])).title = (G.ATT[attNow[i]] || {}).name || '';
    }
    const m = P.mags[id] | 0, re = P.reloadT > 0, low = !melee && !re && m <= Math.max(1, Math.floor(W.mag * 0.25)), ty = B.ammo || '', rest = P.ammo | 0;
    hide(el.ammoRow, melee); hide(el.magBar.parentNode, melee);
    if (!melee) {
      txt(el.ammoMag, m); txt(el.ammoRes, rest); cls(el.ammoMag, (m === 0 ? 'empty' : '') + (low ? ' low' : ''));
      if (amNow !== ty) { amNow = ty; el.ammoType.innerHTML = icon(AMK[ty] || 'ammo'); el.ammoType.title = (G.AMMO && G.AMMO[ty] && G.AMMO[ty].name) || '탄약'; mk('i', '', el.ammoType).textContent = (G.AMMO && G.AMMO[ty] && G.AMMO[ty].name) || '탄약'; }
      txt(el.wlow, re ? '장전 중' : m === 0 && rest <= 0 ? '탄약 없음' : low && rest > 0 ? key('reload') + ' 재장전' : low ? '예비 없음' : '');
      const bm = re ? 're' : low ? 'low' : '';
      if (bm !== barMode) { barMode = bm; el.magBar.className = bm; }
      pct(el.magBar, re ? (1 - P.reloadT / (P.reloadMax || W.reload)) * 100 : (m / W.mag) * 100);
    }
    let out = !!W;                                            // 든 무기가 네 칸 어디에도 없는가(훈련장처럼 긴 총이 셋 넘게 있을 때): 그 갈래의 칸에 대신 보인다
    for (let n = 1; n <= 4; n++) { bar[n - 1] = slotId(n); if (bar[n - 1] === id) out = false; }
    if (out) bar[melee ? 3 : slotOf(id) === 'side' ? 2 : 1] = id;
    for (let n = 1; n <= 4; n++) {
      const c = cells[n - 1], w = bar[n - 1];
      if (c.id !== w) { c.id = w; c.pic.innerHTML = w ? G.gunSvg(w) : ''; c.li.title = w ? G.WEAPONS[w].name : ''; slotT = now; }
      cls(c.li, !w ? 'none' : w === id ? 'cur' : 'have');
      txt(c.k, G.padOn ? String(n) : G.slotWeapon ? key('slot' + n) || String(n) : w ? String(G.SLOTS.indexOf(w) + 1 || n) : '');
      txt(c.c, w && w !== id && slotOf(w) !== 'melee' ? P.mags[w] | 0 : '');
    }
    tog(el.slots, 'dim', soft && now - slotT > 6); tog(el.weapon, 'rest', soft && now - slotT > 6 && !(P.reloadT > 0));
  }

  /* ── 가운데: 명중 표시, 맞은 방향, 처치 확인, 사용 고리, 근처 물자, 가장자리 알림 ── */
  const marks = [], arcs = [], loot = [];
  let card, cardA, flashA, flashT = -9, castBox, castOn = '', castWas = 0, castMax = 1, castK = -1, castS = -1, lootT = 0, cardT = -9;
  /* 명중 표시의 모양(0 팔다리, 1 몸, 2 머리, 3 방탄 파손, 4 처치). 어두운 테두리를 먼저 그려 밝은 하늘에서도 보인다 */
  const X = (a, b) => 'M' + a + ' ' + a + 'L' + b + ' ' + b + 'M-' + a + ' ' + a + 'L-' + b + ' ' + b + 'M' + a + ' -' + a + 'L' + b + ' -' + b + 'M-' + a + ' -' + a + 'L-' + b + ' -' + b;
  const MARK = [['ml', X(13, 16.5), 2], ['mb', X(5, 10.5), 2.2], ['mh', X(7, 14) + 'M0 -30L5 -24 0 -18 -5 -24Z', 3],
    ['ma', X(5, 10.5) + 'M-2 -34L-10 -31V-25Q-9 -19 -3 -16L-5 -22 -1 -26ZM3 -33L10 -30V-24Q9 -18 4 -15L1 -21 5 -25Z', 2.2], ['mk', X(8, 18) + 'M0 -25A25 25 0 1 1 0 25 25 25 0 1 1 0 -25', 3.4], ['mn', X(7, 14) + 'M-13 19L0 28 13 19M-13 26L0 35 13 26', 3]];
  function buildCentre() {
    const D = el.hud, hm = mk('div', 'hmk', D);
    for (const m of MARK) {
      const s = mk('span', m[0], hm, '<svg viewBox="-36 -36 72 72" aria-hidden="true"><path d="' + m[1] + '" stroke="#0c1418" stroke-opacity=".8" stroke-width="' + (m[2] + 2.6) + '"/><path d="' + m[1] + '" stroke="currentColor" stroke-width="' + m[2] + '"/></svg>');
      const i = marks.length;
      marks.push(anim(s, [{ opacity: 1, transform: 'scale(' + (i === 4 ? 1.5 : 1.3) + ')' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 }, { opacity: 1, transform: 'scale(1)', offset: 0.7 }, { opacity: 0, transform: 'scale(1)' }], [170, 200, 300, 480, 520, 460][i]));
    }
    for (let i = 0; i < 3; i++) {
      const n = mk('div', 'darc', D, '<svg viewBox="-64 -64 128 128" aria-hidden="true"><circle r="50" pathLength="360" class="dk"/><circle r="50" pathLength="360"/><path d="M0 -63L5.5 -55H-5.5Z"/></svg>'), c = n.querySelectorAll('circle');
      arcs.push({ n: n, c0: c[0], c1: c[1], a: anim(n, [{ opacity: 1 }, { opacity: 0.95, offset: 0.45 }, { opacity: 0 }], 1400), t: -9, x: 0, z: 0, by: null, dmg: 0, rot: 999 });
    }
    mk('div', 'lowv', D); el.burnv = mk('div', 'burnv', D); el.blindv = mk('div', 'blindv', D);
    flashA = anim(mk('div', 'edgef', D), [{ opacity: 0.95 }, { opacity: 0 }], 420);
    el.near = mk('ul', '', D); el.near.id = 'nearLoot'; hide(el.near, true);
    for (let i = 0; i < 4; i++) { const li = mk('li', '', el.near), ic = mk('span', '', li), n = mk('b', '', li), t = mk('i', '', li); hide(li, true); loot.push({ li: li, ic: ic, n: n, t: t, kind: '' }); }
  }

  let markK = -1, markT = -9, hitEv = -9, killEv = -9, hurtEv = -9, evSeen = false, hmWas = 0, kmWas = 0, hdWas = 0, pend = null, streak = 0, streakT = -99;
  function mark(k) {                                          // 한 번에 하나만: 같은 순간에 여럿이면(산탄) 가장 중요한 것
    const now = G.now || 0;
    if (now - markT < 0.05 && k < markK && k !== 4) return;
    if (markK >= 0 && markK !== k) marks[markK].cancel();
    markK = k; markT = now; replay(marks[k]);
  }
  function onHit(h) {
    if (!h || G.inVR || (h.by && !h.by.isPlayer)) return;
    hitEv = G.now || 0; evSeen = true;
    mark(h.kill ? 4 : h.knock ? 5 : h.broke ? 3 : h.zone === 'head' || h.zone === true ? 2 : h.zone === 'limb' ? 0 : 1);
  }
  function onKill(e) {
    if (!e || !e.mine || G.inVR) return;
    killEv = G.now || 0; pend = null;
    mark(4); killCard('처치', (e.b && e.b.name) || '적', e.weapon, e.dist, e.zone === 'head' || e.zone === true);
  }
  function killCard(what, name, w, dist, head) {
    const now = G.now || 0, W = w && (G.WEAPONS[w] ? G.WEAPONS[w].name : NAMES[w] || ''), c = card.children, kill = what === '처치';
    if (kill) { streak = now - streakT < 8 ? streak + 1 : 1; streakT = now; }   // 8초 안에 이어서 처치하면 센다
    let s = W || '';
    if (dist > 0) s += (s ? ' · ' : '') + Math.round(dist) + ' m';
    if (head) s += (s ? ' · ' : '') + '머리 명중';
    txt(c[0], what + ' · ' + name); txt(c[1], s); txt(c[2], kill && streak > 1 ? streak + '연속' : '');
    cardT = now; replay(cardA);
  }
  function onHurt(h) {
    if (!h || G.inVR) return;
    const now = G.now || 0, by = h.by;
    hurtEv = now;
    if (h.broke) {
      const c = h.broke === 'helm' ? helm : vest;
      c.brkT = now + 3; c.brkLv = c.lastLv;
      if (now - flashT > 0.5) { flashT = now; replay(flashA); }     // 부서지면 가장자리가 한 번 번쩍인다(연달아 부서져도 1초에 두 번까지)
    }
    if (by && !by.isStorm && by.x !== undefined) hurtFrom(by.x, by.z, h.dmg || 0, by);
  }
  /* 맞은 방향: 같은 상대는 한 조각으로 모으고, 새 상대는 가장 오래된 조각을 바꿔 쓴다. 쏜 자리를 가리키므로 고개를 돌리면 조각도 돈다 */
  function hurtFrom(x, z, dmg, by) {
    const P = G.player, now = G.now || 0;
    if (Math.hypot(x - P.hx, z - P.hz) < 0.3) return;
    let a = null;
    for (let i = 0; i < 3 && !a; i++) if (by && arcs[i].by === by && now - arcs[i].t < 1.4) a = arcs[i];
    if (a) a.dmg = Math.min(70, a.dmg * 0.6 + dmg);
    else { a = arcs[0]; for (let i = 1; i < 3; i++) if (arcs[i].t < a.t) a = arcs[i]; a.dmg = dmg; a.by = by; }
    a.t = now; a.x = x; a.z = z; a.rot = 999;
    const w = Math.round(G.clamp(16 + a.dmg * 0.9, 18, 62)), dd = Math.hypot(x - P.hx, z - P.hz), sw = G.clamp(3 + a.dmg / 12, 3.5, 7) * (G.arcThick ? G.arcThick(dd) : 1), tr = 'rotate(' + (-90 - w / 2) + ')', da = G.arcDash ? G.arcDash(w, dd) : w + ' 720';
    a.c0.setAttribute('stroke-dasharray', da); a.c1.setAttribute('stroke-dasharray', da); a.c0.setAttribute('transform', tr); a.c1.setAttribute('transform', tr);
    a.c0.setAttribute('stroke-width', sw + 3); a.c1.setAttribute('stroke-width', sw);
    replay(a.a);
  }
  function arcTick(P, now) {
    if (P.hurtDirT > hdWas + 0.02 && now - hurtEv > 0.1) hurtFrom(P.hx + Math.sin(P.hurtFrom) * 20, P.hz + Math.cos(P.hurtFrom) * 20, 10, null);   // 'hurt' 알림 없이 맞은 경우
    hdWas = P.hurtDirT;
    for (let i = 0; i < 3; i++) {
      const a = arcs[i];
      if (now - a.t > 1.4) continue;
      const dx = a.x - P.hx, dz = a.z - P.hz, r = Math.round((Math.atan2(P.fx * dz - P.fz * dx, P.fx * dx + P.fz * dz) * 180) / Math.PI);
      if (r !== a.rot) { a.rot = r; a.n.style.transform = 'rotate(' + r + 'deg)'; }
    }
  }

  /* 조준선: 지금 퍼짐(원뿔 반각)을 화면 픽셀로. 벌어질 때는 빠르게, 모일 때는 천천히.
     설정: crossShape 0 십자(가운데 점 포함), 1 점, 2 고리, 3 십자(점 없이) — 이름으로 적혀 있어도 알아듣는다. crossSize 크기 배율 */
  let gap = 8, gapQ = -1, opQ = -1;
  G.CROSSCOL = ['#eef3f1', '#ffe14a', '#6fd0ff', '#ff8fd0'];
  const CS = { cross: 0, plus: 0, dot: 1, circle: 2, ring: 2, open: 3, tee: 3, t: 3 };
  function crossOpt() {
    const s = G.opt.crossShape, i = typeof s === 'string' ? CS[s] || 0 : s | 0, k = +G.opt.crossSize;
    el.cross.dataset.shape = ['cross', 'dot', 'ring', 'open'][i] || 'cross';
    el.cross.style.setProperty('--k', String(k > 0 ? G.clamp(k, 0.5, 2.5) : 1)); el.cross.style.setProperty('--w', 2 * (G.opt.crossThick || 1) + 'px'); el.cross.style.setProperty('--c', G.CROSSCOL[G.opt.crossCol | 0] || G.CROSSCOL[0]);
  }
  function crosshair(P, id, dt) {
    const sp = G.spreadNow, W = G.WEAPONS[id], busy = G.wheelOpen || G.invOpen || P.vehicle || P.ride || P.fall || P.wing || (H.riding && H.riding());
    const px = sp >= 0 ? (Math.tan(sp) / Math.tan((G.camera.fov * Math.PI) / 360)) * vh * 0.5 : 4 + (W.spread || 0) * (P.speed > 4 ? 1.6 : 1) * (P.air ? 1.3 : 1) * 260;
    const to = G.clamp(px, 3, vh * 0.3);
    gap += (to - gap) * (1 - Math.exp(-(to > gap ? 32 : 13) * dt));
    const q = Math.round(gap * 2);
    if (q !== gapQ) { gapQ = q; el.cross.style.setProperty('--gap', q / 2 + 'px'); }
    const o = !P.alive || P.down || busy ? 0 : (1 - (P.ads || 0) * (id === 'shotgun' || id === 'autoshot' ? 0.4 : 1)) * (P.reloadT > 0 || P.healT > 0 ? 0.5 : 1), oq = Math.round(o * 25);   // 조준 중에는 가늠쇠로 겨눈다. 쏠 수 없는 동안은 흐리게
    if (oq !== opQ) { opQ = oq; el.cross.style.opacity = oq / 25; }
    /* 알림 없이 켜진 명중·처치 표시(수류탄, 기절시킴, 남이 굴리는 판) */
    const now = G.now || 0;
    if (G.killMarkT > kmWas + 0.02 && now - killEv > 0.1) mark(4);
    else if (G.hitMarkT > hmWas + 0.02 && now - hitEv > 0.1) mark(!evSeen && G.hitHead ? 2 : 1);
    kmWas = G.killMarkT || 0; hmWas = G.hitMarkT || 0;
  }

  /* 치료는 고리로, 재장전은 가는 막대로 */
  function cast(P, id, act) {
    const hl = act && P.healT > 0, t = hl ? P.healT : act && P.reloadT > 0 ? P.reloadT : 0;
    if (!t || P.down) { if (castOn) { castOn = ''; hide(castBox, true); } castWas = 0; return; }
    const kind = hl ? P.healKind || 'med' : id;
    if (castOn !== kind || t > castWas + 0.05) {
      castOn = kind; castMax = Math.max(t, (hl ? P.healMax : P.reloadMax) || 0); castK = castS = -1;
      el.castIcon.innerHTML = icon(hl ? kind : 'mag');
      txt(el.castName, hl ? (G.HEAL && G.HEAL[kind] && G.HEAL[kind].name) || NAMES[kind] || '치료' : '재장전');
      keyed(el.castSub, hl ? '[' + key('heal') + '] 취소' : ''); cls(castBox, hl ? 'heal' : 'load'); hide(castBox, false);
    }
    castWas = t;
    const k = Math.round(G.clamp(1 - t / castMax, 0, 1) * 200), s = Math.ceil(t * 10);
    if (k !== castK) { castK = k; if (hl) el.castRing.setAttribute('stroke-dashoffset', 100 - k / 2); else pct(el.castBar, k / 2); }
    if (s !== castS) { castS = s; el.castSec.textContent = (s / 10).toFixed(1) + (hl ? '초' : ''); }
  }

  /* 근처 물자: 다가가면 저절로 집는 것은 밝게, 집지 않는 것은 흐리게 까닭과 함께 */
  function nearList(P, now, act) {
    const L = G.nearLoot, n = act && !P.down && !P.vehicle && L && !G.wheelOpen ? Math.min(4, L.length) : 0;
    if (n) lootT = now;
    hide(el.near, !n && now - lootT > 0.4);
    if (!n) return;
    for (let i = 0; i < 4; i++) {
      const r = loot[i], it = i < n ? L[i] : null;
      hide(r.li, !it);
      if (!it) continue;
      if (r.kind !== it.kind) { r.kind = it.kind; r.ic.innerHTML = icon(it.kind); }
      txt(r.n, it.name || (G.lootName && G.lootName(it.kind)) || it.kind); txt(r.t, it.note || (it.cmp ? (it.arrow ? it.arrow + ' ' : '') + it.cmp : '')); cls(r.li, it.take ? 'take' : '');
    }
  }

  /* ── 가운데 두 더미 ──
     위(나침반 아래): 상태 알림표(눈부심·불·화산탄) → 경고 띠(폭풍·화산탄·보급, 두 줄까지) → 큰 알림 → 기절 안내
     아래(조준선 아래): 처치 확인(자리 고정) → 무기 바꾸기 → 안내 한 줄 → 일으키기 → (빈 자리) → 줍기·알림 줄 → 치료·재장전 → 차·비행선 계기 */
  const notes = [], alerts = [], chips = {};
  let bannerT = 0, seenFeed = null, swapSig = '', budget = 20, noteMax = 3;
  function buildStacks() {
    const mid = document.querySelector('.h-mid'), U = mk('div', 'ustack', mid);
    el.chips = mk('div', 'chips', U); el.alerts = mk('ul', 'alerts', U); el.alerts.setAttribute('aria-live', 'polite'); U.appendChild(el.banner); U.appendChild(el.downBox);
    const L = (el.lstack = mk('div', 'lstack', el.hud)), lane = mk('div', 'klane', L);
    card = mk('div', '', lane, '<b></b><span></span><i></i>'); card.id = 'killCard';
    cardA = anim(card, [{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'scale(1)', offset: 0.06 }, { opacity: 1, transform: 'scale(1)', offset: 0.88 }, { opacity: 0, transform: 'scale(1)' }], 2200);
    buildSwap(L); L.appendChild(el.hint); L.appendChild(el.revBox); mk('div', 'lgap', L);
    el.notes = mk('ul', 'notes', L); el.notes.setAttribute('aria-live', 'polite');
    castBox = mk('div', '', L, '<span class="castr"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" class="bg"/><circle cx="24" cy="24" r="20" pathLength="100" stroke-dasharray="100 200" class="fg"/></svg><span></span></span><span class="castt"><b></b><i></i><em></em></span><span class="castb"><i></i></span>');
    castBox.id = 'castBox'; hide(castBox, true);
    el.castRing = castBox.querySelector('.fg'); el.castIcon = castBox.querySelector('.castr span'); el.castName = castBox.querySelector('b'); el.castSec = castBox.querySelector('.castt i'); el.castSub = castBox.querySelector('em'); el.castBar = castBox.querySelector('.castb i');
    el.panel = mk('div', 'bpanel', L);                           // 차·비행선 계기(hudnav.js가 채운다)
    chip('blind', 'u_blind'); chip('burn', 'fire'); chip('carfire', 'fire'); chip('meteor', 'u_meteor');
  }
  function chip(id, ic) { const n = mk('p', 'chip', el.chips, icon(ic) + '<span></span><b></b>'); hide(n, true); chips[id] = { n: n, t: n.querySelector('span'), b: n.querySelector('b') }; }
  function setChip(id, on, t, b) { const c = chips[id]; hide(c.n, !on); if (on) { txt(c.t, t); txt(c.b, b || ''); } }
  const DIR = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  let burnQ = 0, blindQ = 0, white = null, toss = null;
  /* 다른 파일이 만든 화면 표시와 맞추기: 섬광의 흰 화면(flash.js)이 있으면 여기서는 덮지 않고, 던지기 쪽지(nade.js)는 아래 더미에 넣어 겹치지 않게 한다 */
  const bars = {};
  function adopt() {
    if (!white) white = $('thWhite');
    for (const k of ['workBar', 'firebar']) if (!bars[k] && (bars[k] = $(k))) el.lstack.insertBefore(bars[k], castBox);
    if (!toss && (toss = $('thInfo'))) el.lstack.insertBefore(toss, el.hint);
  }
  function status(P, act) {
    const bk = act && P.alive ? G.clamp(P.blindK || 0, 0, 1) : 0, q = Math.round(bk * 40);
    if (q !== blindQ && !white) { blindQ = q; el.blindv.style.opacity = Math.min(0.94, q / 34); }      // 섬광: 화면이 옅은 재 빛으로 덮였다가 걷힌다
    setChip('blind', bk > 0.12, '눈부심', Math.round(bk * 100) + '%');
    const fire = act && P.alive && G.burning && !P.vehicle && G.burning(P.hx, P.hz) ? 1 : 0;
    if (fire !== burnQ) { burnQ = fire; tog(el.burnv, 'on', fire); }
    setChip('burn', !!fire, '불 위에 있다', '벗어나기');
    const V = act && P.alive && P.vehicle && G.vehInfo ? G.vehInfo() : null;      // 차에 불이 붙었다: 곧 터지므로 내리라고 크게 알린다
    setChip('carfire', !!V && V.fire > 0, '차에 불이 붙었다', V && V.fire > 0 ? Math.ceil(V.fire) + '초 안에 ' + key('vehicle') + ' 내리기' : ''); tog(chips.carfire.n, 'hot', !!V && V.fire > 0);
    const B = G.barrage, near = act && P.alive && B && B.on && G.inBarrage && G.inBarrage(P.hx, P.hz, 45);
    if (near) {
      const dx = P.hx - B.x, dz = P.hz - B.z, d = Math.hypot(dx, dz), i = Math.round(((Math.atan2(dx, -dz || 0.01) / 6.283185 + 1) % 1) * 8) % 8;
      setChip('meteor', true, B.warn ? '화산탄 경보' : '화산탄 낙하 중', d < B.r ? DIR[i] + '쪽 ' + Math.ceil(B.r - d) + ' m 밖으로 · ' + Math.ceil(B.left || 0) + '초' : '구역 밖 · ' + Math.ceil(B.left || 0) + '초');
      tog(chips.meteor.n, 'hot', d < B.r);
    } else setChip('meteor', false);
  }

  /* 경고 띠: 두 줄까지. 기다리는 것이 있으면 앞의 것이 일찍 물러난다 */
  const AIC = [[/화산탄/, 'u_meteor'], [/폭풍|구역|수축/, 'u_storm'], [/보급|수송/, 'u_crate'], [/강하|비행선|뛰어내/, 'u_chute'], [/상대|분대|명 남|동료/, 'u_foe'], [/./, 'u_info']];
  function alertMsg(a, b, ic) {
    if (/화산탄/.test(a) && G.inBarrage && G.barrage && G.inBarrage(G.player.x, G.player.z, 30)) return;      // 위험 표시(칩)가 어디로 얼마나 피할지까지 알려 준다
    if (/^차에 불/.test(a) && G.player.vehicle && G.vehInfo && (G.vehInfo() || {}).fire !== undefined) return;      // 차 불도 칩이 남은 초까지 적는다. 알림이 불보다 먼저 오므로 값이 아직 0이어도 거른다
    for (const q of alerts) if (q.a === a) { q.b = b; q.t0 = 0; drawAlerts(); return; }
    if (!ic) for (const r of AIC) if (r[0].test(a)) { ic = r[1]; break; }
    if (G.invOpen && H.invSay) H.invSay(a + (b ? ' · ' + b : ''));      // 배낭을 연 동안에는 배낭 머리줄에 적는다
    alerts.push({ a: a, b: b || '', ic: ic, t0: 0, n: null });
    if (alerts.length > 5) alerts.shift();
    drawAlerts();
  }
  function drawAlerts() {
    for (let i = el.alerts.children.length - 1; i >= 0; i--) if (!alerts.some((q) => q.n === el.alerts.children[i])) el.alerts.children[i].remove();
    for (let i = 0; i < Math.min(2, alerts.length); i++) {
      const q = alerts[i];
      if (!q.t0) q.t0 = G.now || 0.001;
      if (!q.n) { q.n = mk('li', '', el.alerts, icon(q.ic)); q.na = mk('b', '', q.n); q.nb = mk('span', '', q.n); }      // 이미 떠 있는 줄은 그대로 둔다(다시 만들면 깜박인다)
      txt(q.na, q.a); txt(q.nb, q.b); hide(q.nb, !q.b);
    }
  }
  function alertTick(now) {
    if (!alerts.length) return;
    const q = alerts[0], life = alerts.length > 2 ? 1.6 : 4.2;
    if (now - q.t0 > life || now < q.t0 - 1) { alerts.shift(); drawAlerts(); }
  }

  /* 큰 알림(출격 셈, 다시 일어섰다…). 소식(G.feed)의 'zone'에서 온 것은 경고 띠로, '처치'·'기절시킴'은 조준선 아래 처치 확인으로 보낸다 */
  G.banner = function (title, sub) {
    if (!el.banner) return;
    if (!G.inVR) {
      if (title === '처치') { pend = sub || ''; return; }
      if (title === '기절시킴') { killCard(title, who(sub || ''), '', 0, false); return; }
      const L = G.feedLog, f = L && L.length ? L[L.length - 1] : null;
      if (f && f.kind === 'zone' && f.t === (G.now || 0) && f.text.indexOf(title) === 0) { alertMsg(title, sub); return; }
    }
    if (G.invOpen && H.invSay) H.invSay(title + (sub ? ' · ' + sub : ''));
    el.banner.firstElementChild.textContent = title; el.banner.lastElementChild.textContent = sub || '';
    el.banner.classList.add('on'); bannerT = (G.now || 0) + 2.8;
  };
  const who = (s) => { const i = s.indexOf(' ▸ '); return i < 0 ? s : s.slice(i + 3); };

  /* 줍기와 짧은 알림: 같은 물건은 한 줄에 더해 적는다('탄약 +40'이 두 번이면 '탄약 +80') */
  let kinds = null;
  function kindOf(name) {
    if (!kinds) {
      kinds = { 탄약: 'ammo', 구급상자: 'med', 붕대: 'bandage', '회복 물약': 'drink', 수류탄: 'nade', 연막탄: 'smoke', 섬광탄: 'flash', 화염병: 'fire', 체력: 'med', 활력: 'drink' };
      for (const k of ['vest1', 'armor', 'vest3', 'helm1', 'helm2', 'helm3', 'amS', 'amM', 'amB', 'amH', 'fire', 'smoke', 'flash'].concat(Object.keys(G.WEAPONS), Object.keys(G.ATT))) if (G.lootName) kinds[G.lootName(k)] = k;
      for (const k in G.AMMO || {}) kinds[G.AMMO[k].name] = AMK[k] || 'ammo';
    }
    return kinds[name] || '';
  }
  function note(text, kind) {
    const m = /^(.+?) \+(\d+)$/.exec(text), name = m ? m[1] : text.replace(/^.+ → /, '').replace(/ (획득|착용|떼었다|버렸다)$/, ''), now = G.now || 0;
    if (m) for (const q of notes) if (q.name === name && now - q.t < 2.6) { q.n += +m[2]; q.t = now; q.li.lastChild.textContent = name + ' +' + q.n; q.li.classList.remove('bye'); return; }
    for (const q of notes) if (q.text === text) { q.t = now; q.li.classList.remove('bye'); return; }
    const li = mk('li', kind === 'dead' ? 'bad' : kind === 'pick' ? 'get' : '', el.notes), k = kindOf(name);
    if (k) mk('i', '', li, icon(k));
    mk('span', '', li).textContent = text;
    notes.push({ li: li, text: text, name: name, n: m ? +m[2] : 0, t: now });
    while (notes.length > Math.max(1, noteMax)) notes.shift().li.remove();
  }
  function noteTick(now) {
    while (notes.length > noteMax) notes.shift().li.remove();
    for (let i = notes.length - 1; i >= 0; i--) {
      const q = notes[i], age = now - q.t;
      if (age > 3 || age < -1) { q.li.remove(); notes.splice(i, 1); } else if (age > 2.6) q.li.classList.add('bye');
    }
  }

  /* 처치 소식(오른쪽 위): 쏜 사람 [무기] 쓰러진 사람. 내 일은 굵은 띠와 함께 더 오래 남는다 */
  const rows = [], FEEDY = /분대|동료|우승|나감|날씨|방장|다시 일어섰다|섬에 오신/;
  /* 긴 이름은 열 자에서 줄인다(줄이 가운데 나침반까지 닿지 않게). 내 이름은 그대로 둔다 */
  const brief = (s) => { const c = Array.from(s); return c.length > 10 && s !== '나' && s !== G.profile.name && s !== G.player.name ? c.slice(0, 9).join('') + '…' : s; };
  function feedRow(f) {
    const cut = f.text.indexOf(' ▸ '), li = mk('li', f.kind, el.feed), knock = / · 기절$/.test(f.text);
    if (cut > 0) {
      const a = mk('span', '', li), pic = mk('i', 'fw', li), b = mk('span', '', li), A = f.text.slice(0, cut), Z = f.text.slice(cut + 3).replace(/ · 기절$/, '');
      a.textContent = brief(A); b.textContent = brief(Z);
      if (knock) { pic.innerHTML = icon('u_down'); pic.title = '기절'; pic.className = 'fw kn'; } else if (f.w && G.WEAPONS[f.w]) { pic.innerHTML = G.gunSvg(f.w); pic.title = G.WEAPONS[f.w].name; } else pic.textContent = '▸';
      if (G.sq.on) for (const m of G.sqMates()) { if (m.name === A) a.className = 'mt'; if (m.name === Z) b.className = 'mt'; }     // 분대원 이름 앞에는 점(나침반의 분대원 표시와 같은 모양)
    } else li.textContent = f.text;
    rows.push({ li: li, t: f.t, life: f.kind === 'info' ? 6 : 9 });
    while (rows.length > 5) rows.shift().li.remove();
  }
  function route(f) {                                           // 소식 한 줄을 알맞은 자리로
    if (f.kind === 'zone' || f.text === '다시 일어섰다' || / · 내리려면 /.test(f.text)) return;      // G.banner가 경고 띠로 보냈다. 차에 탔다는 말은 계기판과 조작 안내가 이미 한다
    if (f.text.indexOf(' ▸ ') > 0 || (FEEDY.test(f.text) && f.kind !== 'pick')) feedRow(f); else note(f.text, f.kind);
  }
  function drain() {
    const L = G.feedLog;
    if (G.feedDirty) {
      G.feedDirty = false;
      if (!L.length || (seenFeed && L.length < 6 && L.indexOf(seenFeed) < 0)) { for (const r of rows) r.li.remove(); rows.length = 0; seenFeed = null; }      // 기록이 비워졌다 = 새 판이다. 지난 판의 처치 줄을 남기지 않는다
      if (L.length) {
        let i = L.length;
        while (i > 0 && L[i - 1] !== seenFeed) i--;
        for (; i < L.length; i++) route(L[i]);
        seenFeed = L[L.length - 1];
      }
    }
  }
  function feedTick(now) {
    drain();
    for (let i = rows.length - 1; i >= 0; i--) { const r = rows[i], age = now - r.t; if (age > r.life || age < -1) { r.li.remove(); rows.splice(i, 1); } else if (age > r.life - 0.5) r.li.classList.add('bye'); }
  }

  /* 무기 바꾸기: 칸이 찼는데 곁에 총이 있으면(G.swapOffer) 조준선 아래에 견주어 보여 준다. 막대는 바꿀 총, 세로 금은 지금 총 */
  const STAT = [['피해', (W) => W.dmg * (W.pellets || 1), 100], ['사거리', (W) => W.range, 320], ['연사', (W) => W.rpm, 900]], srow = [];
  H.STAT = STAT;
  function buildSwap(parent) {
    el.swap = mk('div', '', parent); el.swap.id = 'swapBox'; hide(el.swap, true);
    el.swapT = mk('p', '', el.swap);
    const g = mk('div', 'cmp', el.swap);
    for (const s of STAT) { const r = mk('div', '', g), l = mk('span', '', r), b = mk('span', 'cbar', r, '<i></i><u></u>'), n = mk('b', '', r), d = mk('em', '', r); l.textContent = s[0]; srow.push({ i: b.firstChild, u: b.lastChild, n: n, d: d }); }
    el.swap.addEventListener('pointerdown', (e) => { if (COARSE && G.takeSwap && touchUse()) { e.preventDefault(); G.takeSwap(); } });
  }
  H.statBar = (v, max) => G.clamp(Math.sqrt(Math.max(0, v) / max) * 100, 4, 100);      // 제곱근 눈금: 작은 값끼리의 차이도 보인다
  function swapTick(P, act) {
    const O = act && !P.down && !P.vehicle && !(P.ads > 0.4) && !G.wheelOpen && !G.invOpen && !G.sq.revTarget && !G.nadeAiming() ? G.swapOffer : null;
    hide(el.swap, !O);
    if (!O) { swapSig = ''; return false; }
    const sig = O.kind + '|' + O.out + '|' + key('use');
    if (sig !== swapSig) {
      swapSig = sig;
      const A = G.WEAPONS[O.kind] || {}, B = (G.wstat && G.wstat(O.out)) || G.WEAPONS[O.out] || {};
      el.swapT.textContent = ''; mk('kbd', '', el.swapT).textContent = key('use'); el.swapT.appendChild(document.createTextNode(COARSE ? '눌러서 바꾸기' : '바꾸기'));
      mk('b', '', el.swapT).textContent = O.name || A.name; mk('i', '', el.swapT).textContent = '←'; mk('span', '', el.swapT).textContent = O.outName || B.name;
      STAT.forEach((s, i) => {
        const a = s[1](A) || 0, b = s[1](B) || 0, r = srow[i], d = Math.round(a - b);
        pct(r.i, H.statBar(a, s[2])); r.u.style.left = H.statBar(b, s[2]) + '%'; txt(r.n, Math.round(a)); txt(r.d, d > 0 ? '▲ ' + d : d < 0 ? '▼ ' + -d : '='); r.d.className = d > 0 ? 'up' : d < 0 ? 'dn' : '';
      });
    }
    return true;
  }
  /* 아래 더미에 남은 높이로 줄 수를 정한다: 좁으면 견주기 막대를 접고 줍기 알림을 줄인다 */
  function fit(sw) {
    const tall = vh > vw && vw <= 620, low = vh <= 480 || tall, room = el.hud.classList.contains('car') || el.hud.classList.contains('ride'), free = (vh / 2) / rem - (low ? (room ? 2.3 : 7.6) + (tall && COARSE ? 14.5 : 0) : vh <= 640 ? 8.25 : 9.25);      // hud.css의 .lstack·.klane 자리와 같은 수
    let used = (el.hint._t ? 2.2 : 0) + (toss && G.nadeAiming() ? 3.6 : 0) + (el.revBox._h === false ? 3 : 0) + (castBox._h ? 0 : castOn && castBox._c === 'heal' ? 3.6 : 1.8) + (el.panel._h === false ? 4.4 : 0);
    tog(el.swap, 'slim', sw && free - used < 7.2);
    if (sw) used += free - used < 7.2 ? 2.4 : 6.4;
    noteMax = G.clamp(Math.floor((free - used) / 1.85), 0, 3); budget = free - used;
  }
  H.budget = () => budget;

  /* ── 안내 한 줄 ── */
  let rideT = 0, rideV = null, glideT = 0;
  const dive = (k) => (G.padOn ? k('fwd') + ' 밀면 급강하, 당기면 감속' : k('fwd') + ' 급강하 · ' + k('back') + ' 감속');
  function hint(P, now) {
    const id = P.weapons[P.cur], k = (a) => '[' + key(a) + ']';
    if (P.down || G.wheelOpen) return '';
    if (P.vehicle !== rideV) { rideV = P.vehicle; rideT = now; }
    if (!P.glide && !P.deploy) glideT = now;
    if (G.sq.revTarget && (G.state === 'play' || G.state === 'room')) return k('use') + ' 누르고 있기 · ' + G.sq.revTarget.name + ' 일으켜 세우기';
    if (G.nadeAiming()) return toss ? '' : k('throw') + ' 놓으면 던진다' + (G.throwKinds && G.throwKinds().length > 1 ? ' · ' + k('throwNext') + ' 종류 바꾸기' : ' · 점선이 날아갈 길');
    const aim = P.ads > 0.4, up = G.ledge ? k('jump') + ' ' + (G.ledge.over ? '짚고 넘기' : '짚고 올라서기') : '';
    if (P.vehicle && G.state === 'play') return now - rideT > 7 ? '' : P.vehicle.driver !== P ? (COARSE ? '' : k('carSeat') + ' 자리 · ' + k('carView') + ' 시점 · ') + k('vehicle') + ' 내리기' : COARSE ? '왼쪽을 밀어 운전 · ' + k('vehicle') + ' 내리기' : G.padOn ? k('fwd') + ' 운전 · ' + k('jump') + ' 손브레이크 · ' + k('carView') + ' 시점 · ' + k('carSeat') + ' 자리 · ' + k('vehicle') + ' 내리기' : k('fwd') + ' ' + k('back') + ' 가속·후진 · ' + k('left') + ' ' + k('right') + ' 조향 · ' + (G.vehChase ? k('carView') + ' 시점 · ' + k('carSeat') + ' 자리 · ' : '') + k('vehicle') + ' 내리기';
    if (G.state === 'play' && !aim && G.nearVehicle && !P.air && G.nearVehicle()) return k('vehicle') + ' 차 타기' + (up ? ' · ' + up : '');      // 차 곁에서는 차체가 '올라설 턱'으로도 잡히므로 차 타기를 먼저 알린다
    if (up) return up;
    if (G.state === 'room') return P.air && P.y > G.SHIP.y + 3 ? k('aim') + ' 활강 · ' + k('jump') + ' 추진' : G.nearWall ? k('use') + ' 벽 오르기' : '';
    if (G.state !== 'play' || (H.riding && H.riding()) || P.ride || P.fall || (P.wing && !P.near)) return '';      // 비행선·낙하 안내는 비행 표시가 한다
    if (P.deploy) return now - glideT < 9 ? '보는 쪽으로 강하 · ' + dive(k) : '';
    if (P.glide) return now - glideT < 6 ? dive(k) + ' · ' + k('jump') + ' 추진' : '';
    if (P.swim) return now - vitT < 6 ? '헤엄치는 중 · 총은 뭍에서' : '';
    if (P.healT > 0) return '';                               // 치료 고리가 알려 준다
    if (P.air && !P.glide && P.y - G.heightAt(P.hx, P.hz) > 2.5) return k('aim') + ' 활강 · ' + k('jump') + ' 추진';
    if (P.mags[id] === 0 && P.ammo > 0 && P.reloadT <= 0 && slotOf(id) !== 'melee') return k('reload') + ' 재장전';
    if (P.hp < 45 && (P.meds > 0 || (G.healUse && (P.bandages > 0 || P.drinks > 0)))) return k('heal') + ' 회복';
    if (G.nearSlide) return k('use') + ' 줄 타기';
    if (G.nearWall && !aim) return k('use') + ' 벽 오르기';
    return '';
  }

  function reset() {
    for (const m of marks) m.cancel();
    for (const a of arcs) { a.a.cancel(); a.t = -9; a.by = null; }
    cardA.cancel(); flashA.cancel(); pend = null; streak = 0; streakT = -99; killEv = hitEv = hurtEv = markT = cardT = -9; hdWas = 0;
    vest.brkT = helm.brkT = 0; vest.lastLv = helm.lastLv = 1; hpWas = ghost = 100; hurtT = 0;
    for (const c of throws.concat(heals)) c.seen = false;
    alerts.length = 0; el.alerts.textContent = '';
    for (const q of notes) q.li.remove(); notes.length = 0;
    el.banner.classList.remove('on'); bannerT = 0; vitT = itemT = slotT = G.now || 0;
  }

  /* 판을 거두는 표시들: 수가 바뀌지 않은 생존자 판, 좁아지기까지 한참 남은 구역 시계, 바뀐 지 10초가 지난 날씨 */
  let wx = null, wxS = '', wxT = 0, scS = '', scT = 0;
  function rest(now, act) {
    const Z = G.zone, s = el.alive._t + '|' + el.kills._t + '|' + el.squads._t;
    if (s !== scS) { scS = s; scT = now; }
    tog(el.score, 'rest', soft && now - scT > 6 && +el.alive._t > 10);
    tog(el.zoneBox, 'rest', soft && act && Z.state !== 'shrink' && Z.t > 45 && !(G.stormK > 0) && Math.hypot(Z.ncx - G.player.hx, Z.ncz - G.player.hz) < Z.nr);
    if (!wx && !(wx = document.querySelector('.mapbox .wxchip'))) return;
    if (wx.textContent !== wxS) { wxS = wx.textContent; wxT = now; }
    tog(wx, 'rest', soft && (now - wxT > 10 || now < wxT));
  }

  let clockAt = -1, zoneHot = false;
  G.updateHud = function (now) {
    if (G.inVR || G.state === 'title') return;
    if (!inGame) sized(true);
    const P = G.player, Z = G.zone, id = P.weapons[P.cur], act = G.state === 'play' || G.state === 'room', dt = G.clamp(now - prev, 0, 0.1);
    prev = now;
    crosshair(P, id, dt); arcTick(P, now); cast(P, id, act);  // 여기까지는 매 프레임(바뀐 값만 쓴다)
    G.updateScope(now);                                       // 저격총 조준경
    if (pend !== null) { if (now - killEv > 0.1) killCard('처치', who(pend), '', 0, false); pend = null; }
    if (bannerT && now > bannerT) { bannerT = 0; el.banner.classList.remove('on'); }
    if (now - last < 0.08 && now >= last) return;
    const slow = G.clamp(now - last, 0, 0.3);
    last = now;
    tog(el.hud, 'bag', G.invOpen); tog(el.hud, 'wheel', G.wheelOpen); tog(el.hud, 'bigm', G.bigMap);
    adopt(); vitals(P, now, slow); weapon(P, id, now); nearList(P, now, act); status(P, act);
    for (let i = 0; i < H.parts.length; i++) H.parts[i](now, act, slow);
    const SQ = G.sq, dn = P.down && G.state === 'play', rv = !!SQ.revTarget && SQ.revT > 0;      // 분대전: 분대 수, 기절 안내, 일으켜 세우는 진행
    hide(el.sqCount, !SQ.on);
    if (SQ.on) txt(el.squads, G.squadsAlive());
    tog(el.hud, 'down', dn); hide(el.downBox, !dn); hide(el.revBox, !rv);
    if (dn) { pct(el.downBar, P.hp); txt(el.downTxt, P.revK > 0 ? '동료가 일으켜 세우는 중 · ' + Math.round(P.revK * 100) + '%' : '동료가 일으켜 줄 때까지 버텨라 · 기어서 움직일 수 있다'); }
    if (rv) { pct(el.revBar, (SQ.revT / SQ.rev) * 100); txt(el.revTxt, SQ.revTarget.name + ' 일으켜 세우는 중'); }
    txt(el.alive, G.aliveCount()); txt(el.kills, P.kills);
    const out = G.stormK > 0;
    txt(el.zoneTxt, out ? '폭풍 속 · 안전 구역까지 ' + Math.ceil(Math.hypot(P.hx - Z.cx, P.hz - Z.cz) - Z.r) + ' m' : G.zoneText());
    if (zoneHot !== (out || Z.state === 'shrink')) { zoneHot = !zoneHot; el.zoneBox.classList.toggle('hot', zoneHot); }
    tog(el.zoneBox, 'out', out); pct(el.zoneBar, Z.total ? (1 - Z.t / Z.total) * 100 : 100);
    txt(el.gridRef, G.gridRef(P.hx, P.hz));
    let near = '', nd = 1e9;
    for (const p of G.POI) { const d = Math.hypot(p.x - P.hx, p.z - P.hz); if (d < (p.r || 30) + 28 && d < nd) { nd = d; near = p.name; } }
    txt(el.placeName, near);
    if ((now | 0) !== clockAt) { clockAt = now | 0; const ck = G.clockText(); if (el.clock.textContent !== ck) el.clock.textContent = ck; }      // 지금 시각(1초에 한 번만 확인)
    const sw = swapTick(P, act), h0 = hint(P, now), h1 = G.pipe('hint', h0, P) || '', ht = !COARSE && P.ads > 0.4 && h1 && h1 === G.doorHint ? h0 : h1;      // 조준 중의 [사용]은 몸 기울이기라서 문 안내도 거둔다
    keyed(el.hint, (sw && !G.sq.revTarget) || rv ? '' : ht);
    rest(now, act); feedTick(now); alertTick(now); fit(sw); noteTick(now);
  };
})();
