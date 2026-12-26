/* 잿빛 고리 · xrbag — VR 배낭: 팔 길이에 서는 세 폭 병풍. 총 든 손 쪽 무기와 부착물, 가운데 배낭(회복·던질 것·탄약), 지도 든 손 쪽 입은 것과 둘레의 물자
   여는 법: 손목판의 배낭 펼치기, 또는 지도 든 손을 어깨 너머로 넘겨 그립. 닫는 법: Y, 같은 손짓, 닫기 단추, 멀어지기.
   물건을 옮기는 셈은 모두 inv.js·items.js가 한다. 여기서는 보여 주고 누르기만 한다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, U = G.XU, C = U.C;
  const W = 704, H = 1080, PW = 0.3, PH = 0.46, DIST = 0.62, tab = U.tab;
  const SLOTS = [['sight', '조준경'], ['muzzle', '총구'], ['grip', '손잡이'], ['mag', '탄창']];
  const SHORT = { dot: '점 조준', x2: '2배', x4: '4배', comp: '반동 제어', sup: '소음기', grip: '앞손잡이', mag: '큰 탄창' };
  let L3 = [], on = false, sig = ['', '', ''], acc = 0, inZone = false;
  const say = (t, k) => G.vrToast(t, k || 'pick'), nm = (k) => (G.lootName ? G.lootName(k) : k);
  const room6 = () => (G.CAP && G.CAP.spare) || 6;
  const head = (g, ic, t, r) => { U.ic(g, ic, 48, 54, 44, C.amber); U.tx(g, t, 84, 68, 40, { w: 800 }); if (r) U.tx(g, r, W - 28, 66, 27, { w: 700, a: 'right', c: C.dim }); };
  const sec = (g, s, y, r) => { U.tx(g, s, 26, y, 25, { w: 800, c: C.dim }); if (r) U.tx(g, r, W - 26, y, 25, { w: 700, a: 'right', c: C.dim }); };
  const card = (g, x, y, w, h, hot) => { U.rr(g, x, y, w, h, 14); g.fillStyle = hot ? C.card2 : C.card; g.fill(); if (hot) { g.lineWidth = 3; g.strokeStyle = C.paper; g.stroke(); } };
  function drop(k, name) { if (G.state !== 'play') { say('경기에서만 버릴 수 있습니다', 'warn'); return; } if (G.invDrop(k)) say(name + ' · 내려놓음'); else say('여기에는 내려놓을 수 없습니다', 'warn'); }

  /* ── 무기와 부착물 ── */
  function guns() {
    if (G.slotWeapon) { const out = []; for (let n = 1; n <= 4; n++) out.push([G.slotWeapon(n) || '', n === 4 ? '근접' : n === 3 ? '보조' : '주무기 ' + n]); return out; }
    const a = P.weapons.slice(0, 4).map((w, i) => [w, i + 1 + '번']);
    while (a.length < 3) a.push(['', a.length + 1 + '번']);
    return a;
  }
  const takes = (w, s) => { for (const k in G.ATT) if (G.ATT[k].slot === s && G.ATT[k].fits.indexOf(w) >= 0) return true; return false; };
  const spareFor = (w, s) => P.spare.find((k) => G.ATT[k] && G.ATT[k].slot === s && G.ATT[k].fits.indexOf(w) >= 0) || '';
  function drawGuns(g, p) {
    U.glass(p); head(g, 'v_kill', '무기', '탄창 / 남은 탄');
    const list = guns(), big = list.filter((q) => !q[0] || G.WEAPONS[q[0]].slot !== 'melee').length, thin = list.length - big;
    const h = Math.min(222, (752 - thin * 96) / big - 10);
    let y = 90;
    for (const q of list) {
      const id = q[0], D = id && G.WEAPONS[id], melee = D && D.slot === 'melee', hh = melee ? 86 : h, cur = id && P.weapons[P.cur] === id;
      card(g, 16, y, W - 32, hh, cur);
      if (!id) { U.tx(g, q[1], 38, y + 38, 25, { w: 700, c: C.dim }); U.tx(g, '빈칸', W / 2, y + hh / 2 + 12, 32, { w: 800, a: 'center', c: C.dim }); y += hh + 10; continue; }
      const S = (G.wstat && G.wstat(id)) || D, idx = P.weapons.indexOf(id);
      if (melee) {
        U.gun(g, id, 26, y + 12, 170); U.tx(g, D.name, 212, y + 54, 31, { w: 800, m: 190 });
        U.btn(p, W - 296, y + 9, 152, 68, { t: cur ? '들고 있음' : '들기', id: 'take' + id, on: cur, size: 26, act: () => { if (!cur) G.setWeapon(idx); } });
        U.btn(p, W - 136, y + 9, 108, 68, { t: '버리기', id: 'drop' + id, size: 25, act: () => drop(id, D.name) });
        y += hh + 10; continue;
      }
      U.gun(g, id, 24, y + 8, 236);
      U.tx(g, D.name, 272, y + 42, 33, { w: 800, m: 210 });
      const am = P.pool && D.ammo ? P.pool[D.ammo] | 0 : P.ammo, an = G.AMMO && D.ammo && G.AMMO[D.ammo] ? ' ' + (G.AMMO[D.ammo].short || '') : '';
      U.tx(g, (P.mags[id] || 0) + ' / ' + am, 272, y + 84, 32, { w: 700, f: U.FM, m: 210 }); { const t = (an ? an.trim() : '') + (S.mag !== D.mag ? (an ? ' · ' : '') + '탄창 ' + S.mag + '발' : ''); if (t) U.tx(g, t, 272, y + 112, 22, { w: 700, c: S.mag !== D.mag ? C.amber : C.dim, m: 210 }); }
      U.btn(p, W - 204, y + 10, 176, 56, { t: cur ? '들고 있음' : '들기', id: 'take' + id, on: cur, size: 26, act: () => { if (!cur) G.setWeapon(idx); } });
      U.btn(p, W - 204, y + 72, 176, 48, { t: '버리기', id: 'drop' + id, off: id === 'pistol' && !G.slotWeapon, size: 24, act: () => drop(id, D.name) });
      const a = (P.att && P.att[id]) || {}, ty = y + hh - Math.min(88, hh - 128) - 8, th = Math.min(88, hh - 128), tw = (W - 32 - 20 - 18) / 4;
      SLOTS.forEach((s, i) => {
        const x = 26 + i * (tw + 6), k = a[s[0]], can = takes(id, s[0]), sp = !k && can ? spareFor(id, s[0]) : '';
        g.setLineDash(k ? [] : [9, 7]); U.rr(g, x, ty, tw, th, 11); g.fillStyle = k ? 'rgba(255,200,97,0.17)' : 'rgba(0,0,0,0.22)'; g.fill(); g.lineWidth = k ? 3 : 2; g.strokeStyle = k ? C.amber : C.line; g.globalAlpha = can ? 1 : 0.4; g.stroke(); g.setLineDash([]);
        if (th < 72) {                                         // 총이 넷이면 칸이 낮다: 한 줄로 적는다
          if (k || sp) U.ic(g, k || 'v_plus', x + 24, ty + th / 2, 30, k ? C.paper : C.blue);
          U.tx(g, k ? SHORT[k] || G.ATT[k].name : can ? s[1] : '달 수 없음', k || sp ? x + 42 : x + tw / 2, ty + th / 2 + 8, 23, { w: 800, a: k || sp ? 'left' : 'center', m: k || sp ? tw - 48 : tw - 12, c: k ? C.paper : sp ? C.blue : C.dim });
        } else if (k) U.ic(g, k, x + tw / 2, ty + th * 0.36, th * 0.52, C.paper); else if (sp) U.ic(g, 'v_plus', x + tw / 2, ty + th * 0.36, th * 0.42, C.blue); else U.tx(g, can ? s[1] : '–', x + tw / 2, ty + th * 0.48, 23, { w: 700, a: 'center', c: C.dim });
        if (th >= 72) U.tx(g, k ? SHORT[k] || G.ATT[k].name : sp ? s[1] + ' 달기' : can ? '비었음' : '달 수 없음', x + tw / 2, ty + th - 10, 22, { w: 800, a: 'center', m: tw - 10, c: k ? C.paper : sp ? C.blue : C.dim });
        g.globalAlpha = 1;
        if (can) U.hot(p, x, ty, tw, th, { id: id + s[0], off: !k && !sp, act: () => { if (k) say(G.attOff(id, s[0]) ? nm(k) + ' · 뗐습니다' : '배낭이 가득해 뗄 수 없습니다', 'pick'); else if (G.attFit(sp, id)) say(nm(sp) + ' · 달았습니다'); all(); } });
      });
      y += hh + 10;
    }
    y = 876;
    sec(g, '떼어 둔 부착물 · 누르면 답니다', y, P.spare.length + ' / ' + room6());
    const tw = (W - 32 - 20) / 3;
    for (let i = 0; i < room6(); i++) {
      const x = 16 + (i % 3) * (tw + 10), ty = y + 14 + ((i / 3) | 0) * 88, k = P.spare[i];
      if (!k) { g.setLineDash([9, 7]); U.rr(g, x, ty, tw, 80, 11); g.lineWidth = 2; g.strokeStyle = C.faint; g.stroke(); g.setLineDash([]); continue; }
      const fit = G.ATT[k] && G.ATT[k].fits.some((w) => P.weapons.indexOf(w) >= 0);
      U.btn(p, x, ty, tw - 54, 80, { t: SHORT[k] || nm(k), s: fit ? '달기' : '맞는 총 없음', ic: k, id: 'sp' + i, off: !fit, size: 23, sz: 20, act: () => { say(G.attFit(k) ? nm(k) + ' · 달았습니다' : '달 수 있는 총이 없습니다', 'pick'); all(); } });
      U.btn(p, x + tw - 50, ty, 50, 80, { ic: 'v_trash', id: 'sx' + i, act: () => drop(k, nm(k)) });
    }
  }

  /* ── 배낭 ── */
  function row(p, g, y, h, r, o) {
    const n = P[r[2]] || 0, c = tab.cap(r[0]);
    card(g, 16, y, W - 32, h, o.sel);
    g.globalAlpha = n ? 1 : 0.5;
    U.ic(g, r[0], 58, y + h / 2, h * 0.64, C.paper); U.tx(g, r[1], 100, y + h * 0.46, 30, { w: 800, m: 160 }); U.tx(g, o.sub, 100, y + h * 0.82, 21, { w: 600, c: C.dim, m: 186 });
    U.tx(g, n + (c ? '/' + c : ''), 352, y + h * 0.63, 34, { w: 700, f: U.FM, a: 'right', c: c && n >= c ? C.amber : C.paper });
    if (c && n >= c) U.tx(g, '가득', 352, y + h * 0.94, 19, { w: 800, a: 'right', c: C.amber });
    g.globalAlpha = 1;
    U.btn(p, 368, y + 7, 174, h - 14, { t: o.t, id: 'use' + r[0], on: o.sel, off: !n, size: 27, act: o.act }); U.btn(p, 550, y + 7, 126, h - 14, { t: '버리기', id: 'drop' + r[0], off: !n, size: 25, act: () => drop(r[0], r[1]) });
  }
  function drawBag(g, p) {
    U.glass(p); head(g, 'v_bag', '배낭', '가진 수 / 자리');
    let y = 118; const T = tab.kinds(), A = tab.pools(), ah = A.length > 3 ? 2 : 1, h = Math.min(86, (H - 90 - 118 - ah * 98 - 90) / (3 + T.length) - 8);
    sec(g, '회복', y, P.healT > 0 ? '쓰는 중 · 움직이면 느려집니다' : ''); y += 12;
    for (const r of tab.HEALS) { const e = G.HEAL && G.HEAL[r[0]]; row(p, g, y, h, r, { t: P.healT > 0 && P.healKind === r[0] ? '쓰는 중' : '쓰기', sel: P.healT > 0 && P.healKind === r[0], sub: e ? e.t + '초' + (e.boost ? ' · 활력 +' + e.boost : e.hp ? ' · 체력 +' + e.hp : '') : '', act: () => G.healUse(r[0]) }); y += h + 8; }
    y += 32; sec(g, '던질 것', y, '가슴께에서 그립으로 꺼냄'); y += 12;
    for (const r of T) { const s = P.throwKind === r[0] && (P[r[2]] || 0) > 0; row(p, g, y, h, r, { t: s ? '고름' : '고르기', sel: s, sub: s ? '다음에 꺼낼 것' : '', act: () => { P.throwKind = r[0]; } }); y += h + 8; }
    y += 32; sec(g, '탄약 · 누르면 한 통 내려놓습니다', y); y += 12;
    const n = Math.min(3, A.length), tw = (W - 32 - (n - 1) * 8) / n;
    A.forEach((a, i) => {
      const k = Math.min(3, A.length - ((i / 3) | 0) * 3), w = k < n && A.length > 3 ? (W - 32 - (k - 1) * 8) / k : tw, x = 16 + (i % 3) * (w + 8), ty = y + ((i / 3) | 0) * 98;
      U.btn(p, x, ty, w, 90, { t: a[1] + (a[2] ? ' / ' + a[2] : ''), s: a[0], ic: a[3], id: 'am' + i, off: !a[1], size: 29, sz: 23, act: () => drop(a[3], a[0]) });
      if (a[2]) U.bar(g, x + 14, ty + 78, w - 28, 6, a[1] / a[2], a[1] >= a[2] ? C.amber : C.paper);
    });
  }

  /* ── 입은 것과 둘레 ── */
  function armour(g, p, y, k, ic, name, lv, hp) {
    const A = G.ARMOR[k][lv];
    card(g, 16, y, W - 32, 122);
    U.ic(g, ic, 72, y + 61, 76, A ? C.paper : C.faint);
    if (!A) { U.tx(g, name, 130, y + 54, 31, { w: 800, c: C.dim }); U.tx(g, '입지 않음', 130, y + 90, 25, { w: 600, c: C.dim }); return; }
    U.tx(g, name + ' ' + lv + '단계', 130, y + 42, 31, { w: 800 }); for (let i = 0; i < 3; i++) { g.fillStyle = i < lv ? C.amber : C.faint; g.fillRect(376 + i * 30, y + 22, 24, 20); }
    U.bar(g, 130, y + 60, 390, 20, hp / A.hp, C.blue, [0.25, 0.5, 0.75]); U.tx(g, '남은 내구도 ' + Math.ceil(hp) + ' / ' + A.hp + ' · 피해 ' + Math.round(A.cut * 100) + '% 막음', 130, y + 108, 22, { w: 600, c: C.dim, m: 400 });
    U.btn(p, 550, y + 16, 126, 90, { t: '버리기', id: 'drop' + k, size: 25, act: () => drop(k, name) });
  }
  function drawGear(g, p) {
    U.glass(p); head(g, 'v_shield', '입은 것', '체력 ' + Math.ceil(P.hp) + ' · 활력 ' + Math.round(P.boost || 0));
    armour(g, p, 90, 'helm', 'helm2', '방탄모', P.helmLv || 0, P.helm); armour(g, p, 222, 'vest', 'v_shield', '방탄조끼', P.vestLv || (P.armor > 0 ? 2 : 0), P.armor);
    sec(g, '손 닿는 물자 · 누르면 집습니다', 384, '');
    const N = (G.nearLoot || []).slice(0, 6);
    if (!N.length) U.tx(g, G.state === 'play' ? '둘레에 물자가 없습니다' : '경기에서 둘레의 물자가 보입니다', W / 2, 470, 27, { w: 700, a: 'center', c: C.dim });
    N.forEach((q, i) => { const y = 398 + i * 94, it = (G.items || []).find((e) => e.id === q.id), k = it ? it.kind : q.kind; U.btn(p, 16, y, W - 32, 86, { t: nm(k) + (q.n > 1 ? ' ' + q.n : ''), s: q.note || '집기', ic: k, id: 'near' + q.id, a: 'left', size: 30, sz: 23, act: () => { if (!G.pickItem || !G.pickItem(q.id)) say(q.note || '지금은 집을 수 없습니다', 'warn'); all(); } }); });
    U.btn(p, 16, H - 102, W - 32, 84, { t: '닫기 · ' + (G.opt.lefty ? 'B' : 'Y'), ic: 'v_x', id: 'close', size: 30, act: () => bag(false) });
  }

  /* ── 열고 닫기 ── */
  const all = () => { for (const p of L3) U.redraw(p, true); };
  function sigs() {
    const T = P.weapons.join() + P.cur, s = [T + JSON.stringify(P.mags) + P.ammo + JSON.stringify(P.att || 0) + P.spare + (P.pool ? JSON.stringify(P.pool) : ''), '', ''];
    let b = P.throwKind + (P.healT > 0 ? P.healKind : '') + P.ammo + (P.pool ? JSON.stringify(P.pool) : ''); for (const r of tab.HEALS) b += '|' + (P[r[2]] | 0); for (const r of tab.THROWS) b += '|' + (P[r[2]] | 0);
    let c = Math.ceil(P.hp) + '|' + Math.round((P.boost || 0) / 5) + '|' + Math.ceil(P.armor) + P.vestLv + '|' + Math.ceil(P.helm) + P.helmLv; for (const q of (G.nearLoot || []).slice(0, 6)) c += '|' + q.id + q.note + q.n;
    s[1] = b; s[2] = c;
    return s;
  }
  const canOpen = () => G.inVR && (G.state === 'play' || G.state === 'room') && P.alive && !P.down && !G.paused;
  const lp = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], v = new THREE.Vector3(), lq = [0, 0, 0];
  function bag(want) {
    want = want === undefined ? !on : !!want;
    if (want && !canOpen()) return false;
    if (want === on) return on;
    if (want && driving()) { say('달리는 동안에는 펼 수 없습니다', 'warn'); G.haptic('left', 0.3, 60); return false; }
    on = want; G.vrBagOpen = on; U.snd(on ? 'open' : 'close'); G.haptic('left', 0.6, 40);
    if (on) {
      const s = G.opt.lefty ? 1 : -1, k = U.opt('vrText'), a = 0.505 * k;
      const drawn = sig; sig = sigs(); G.rig.updateMatrixWorld(true);      // 미리 그려 둔 그림과 달라진 판만 다시 그린다
      L3.forEach((p, i) => { p.w0 = 1; if (sig[i] !== drawn[i]) p.dirty = true; U.open(p, true); U.place(p, DIST, i === 0 ? s * a : i === 2 ? -s * a : 0, P.vehicle ? 0.06 : -0.15); lp[i].copy(p.mesh.position); G.rig.worldToLocal(lp[i]); lq[i] = G.rig.rotation.y; });
    } else for (const p of L3) U.open(p, false);
    return on;
  }
  G.vrBag = bag;
  /* 모는 사람은 차가 거의 멈췄을 때만 편다(앞을 가리므로) */
  const driving = () => { const c = P.vehicle, I = c && G.vehInfo && G.vehInfo(); return !!c && !(I && I.seat) && Math.abs(c.speed || 0) > 3; };
  U.bagAhead = (q) => { const c = L3[1].mesh.position, x = c.x - q.pos.x, y = c.y - q.pos.y, z = c.z - q.pos.z; return q.h === 'R' && (x * q.d.x + y * q.d.y + z * q.d.z) / (Math.hypot(x, y, z) || 1) > 0.42; };

  /* 어깨 너머: 지도 든 손이 머리 뒤쪽·어깨 높이에 있을 때 그립. 들어서면 손에 작은 떨림이 온다 */
  function behind() {
    const q = U.ptr.L;
    if (!q.c) return false;
    const x = q.pos.x - P.hx, y = q.pos.y - P.hy, z = q.pos.z - P.hz, l = Math.hypot(P.fx, P.fz) || 1, f = (x * P.fx + z * P.fz) / l;
    return f < 0.03 && f > -0.5 && y > -0.34 && y < 0.3 && Math.hypot(x, z) > 0.07 && Math.hypot(x, z) < 0.5;
  }
  function take(dt, I) {
    const b = canOpen() && behind();
    if (b !== inZone) { inZone = b; if (b) G.haptic('left', 0.3, 25); }
    if (b && I.hit('lg') && !I.use.lg) { I.use.lg = true; bag(); }
    if (on && I.hit('y') && !I.use.y) { I.use.y = true; bag(false); }
  }
  G.initXRBag = function () {
    const mk = (n, d) => U.panel({ name: n, W: W, H: H, w: PW, h: PH, draw: d, order: 44, close: true, warm: true });
    L3 = [mk('bag-guns', drawGuns), mk('bag', drawBag), mk('bag-gear', drawGear)];
    U.bags = L3;
    U.bagTop = (F, h) => { const c = L3[1].mesh.position; U.face(F, c.x, c.y + h, c.z); };      // 알림과 회복 고리는 판을 가리지 않게 그 위에 뜬다
    U.takes.push(take);
    for (const e of ['match', 'title', 'over', 'xr']) G.on(e, () => { if (on) bag(false); });
    G.on('att', () => { if (on) all(); }); G.on('opt', () => { for (const p of L3) p.dirty = true; });
  };
  /* 접혀 있는 동안: 1초에 한 번 무엇이 바뀌었는지 보고, 싸우지 않는 틈에 한 장씩 미리 그려 둔다. 펴는 순간 세 장을 잇달아 그리느라 끊기지 않는다 */
  let idle = 0, busyT = 0, was = ['', '', ''];
  G.on('fire', () => { busyT = G.now; }); G.on('hurt', () => { busyT = G.now; });
  function warm(dt) {
    if ((idle += dt) < 1) return;
    idle = 0;
    if (!canOpen() || P.air || G.now - busyT < 3) return;
    const s = sigs(); let go = false;
    for (let i = 0; i < 3; i++) { if (s[i] !== sig[i] && s[i] === was[i]) { sig[i] = s[i]; L3[i].dirty = true; } go = go || L3[i].dirty; }      // 줍는 중이거나 달리는 중이라 자꾸 바뀌는 판은 가라앉은 뒤에 그린다
    was = s; if (go) U.warmNext();
  }
  U.ticks.push(function (dt) {
    if (!on) { warm(dt); return; }
    if (!canOpen() || driving()) { bag(false); return; }
    const c = L3[1].mesh.position;
    if (P.vehicle || P.ride || P.air) { G.rig.updateMatrixWorld(true); L3.forEach((p, i) => { v.copy(lp[i]); G.rig.localToWorld(v); p.mesh.position.copy(v); p.mesh.lookAt(P.hx, P.hy, P.hz); }); }      // 차에서는 몸을 따라온다
    else if (Math.hypot(c.x - P.hx, c.z - P.hz) > 1.35 || Math.abs(c.y - P.hy) > 1.2) { bag(false); return; }
    if ((acc += dt) < 0.3) return;
    acc = 0;
    const s = sigs();
    for (let i = 0; i < 3; i++) if (s[i] !== sig[i]) { sig[i] = s[i]; L3[i].dirty = true; }
  });
})();
