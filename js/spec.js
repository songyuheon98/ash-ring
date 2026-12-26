/* 잿빛 고리 · spec — 순위표(Tab)와 쓰러진 뒤의 관전. 관전은 3인칭(벽에 막히면 당겨 온다)·1인칭·자유 시점(혼자 하는 판과 훈련장)이고, VR에서는 가만히 서서 보다가 장면을 끊어 옮긴다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, $ = (id) => document.getElementById(id), el = {};
  let boardOn = false, boardT = 0, pinned = false, openBy = '', view = 'third', idx = 0, statT = 0, sig = '';
  G.spec = null;                                             // 지금 따라다니며 보는 상대(없으면 null)
  G.specEyes = false;                                        // 그 사람의 눈으로 보는 중인가(이름표와 몸을 감춘다)

  /* 지켜볼 수 있는 사람들. 분대전에서는 우리 분대원이 맨 앞에 온다 */
  function alive() {
    const list = (G.solo ? [] : G.others.filter((o) => o.alive && o.buf.length)).concat(G.bots.filter((b) => b.alive && !b.hide));
    if (!G.sq.on) return list;
    const us = list.filter((x) => x.team === P.team);
    return us.length && !G.solo && G.result && G.result.pending ? us : us.concat(list.filter((x) => x.team !== P.team));      // 여럿이 하는 판: 우리 편이 싸우는 동안에는 우리 편만 본다(상대의 자리를 훔쳐보지 않게)
  }
  /* 눈높이와 바라보는 곳 */
  const eyeY = (s) => s.y + (s.down ? 0.55 : s.crouch ? 1.12 : s.vehicle || s.ride || s.veh >= 0 ? 1.5 : 1.6);
  const C = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, d: 4.2, zoom: 4.2, oy: 0, op: 0, snap: true, fx: 0, fy: 0, fz: 0, fyaw: 0, fpitch: 0 }, keys = {};
  function pick(step, who) {
    const list = alive(), was = G.spec;
    if (!list.length) { stop(); return; }
    idx = who && list.indexOf(who) >= 0 ? list.indexOf(who) : (Math.max(0, list.indexOf(G.spec)) + step + list.length) % list.length;
    eyes(false);
    G.spec = list[idx];
    if (G.spec !== was) { C.snap = !was || Math.hypot(was.x - G.spec.x, was.z - G.spec.z) > 45; C.oy = C.op = 0; sig = ''; }
    el.name.textContent = G.spec.name;
    G.emit('spec', G.spec);
  }
  /* 지금 싸우고 있는 사람: 쏘았거나 상대를 보고 있는 봇, 방금 총성이 난 사람. 보던 사람 다음부터 찾는다 */
  const busy = (x) => x !== G.spec && !x.down && (x.mode === 'fight' || !!x.sees || (x.shotT && G.now - x.shotT < 4));
  function fight() { const L = alive(), i0 = Math.max(0, L.indexOf(G.spec)); for (let i = 1; i <= L.length; i++) { const x = L[(i0 + i) % L.length]; if (busy(x)) { pick(0, x); return true; } } return false; }
  function start(who, brawl) {
    if (G.state !== 'over' || G.spec) return;
    if (G.inVR) { if (G.vrWatch) G.vrWatch(); return; }
    if (G.recap && G.recap.busy) return;                     // 되돌려 보기가 끝나면 이어서 부른다
    if (!(brawl === true && fight())) pick(0, who && who.g ? who : null);
    if (!G.spec) return;
    if (view === 'free') view = 'third';
    C.snap = true; show();
  }
  function show() {
    const vr = G.inVR;
    $('over').hidden = true; $('spec').hidden = vr; $('hud').hidden = vr; $('hud').classList.add('specing');
    el.view.textContent = view === 'third' ? '3인칭' : view === 'eyes' ? '1인칭' : '자유 시점';
    el.end.textContent = G.result && G.result.pending ? '결과 창으로' : '결과 보기';
  }
  function stop() {
    const was = G.spec;
    eyes(false);
    G.spec = null; $('spec').hidden = true; $('hud').classList.remove('specing');
    if (was && G.bigMap) G.toggleBigMap(false);
    if (was && G.state === 'over' && !G.inVR) { $('over').hidden = false; $('hud').hidden = false; }
    if (was && G.inVR && G.state === 'over') { VR.on = false; G.vrMenuFor('over'); G.showPanel('over'); }
  }
  G.stopSpec = stop; G.startSpec = start;
  G.specList = alive;
  function next() {                                          // 보는 방법을 바꾼다: 3인칭 → 1인칭 → (혼자 하는 판이면) 자유 시점
    const L = G.solo ? ['third', 'eyes', 'free'] : ['third', 'eyes'];
    eyes(false);
    view = L[(L.indexOf(view) + 1) % L.length]; C.snap = true;
    if (view === 'free') { const c = G.rig.position; C.fx = c.x; C.fy = c.y; C.fz = c.z; const s = G.spec; C.fyaw = Math.atan2(s.x - c.x, s.z - c.z); C.fpitch = -0.15; }
    show();
  }
  /* 1인칭: 그 사람의 몸을 감추고 든 총을 내 앞에 보인다 */
  let hid = null;
  function eyes(on) {
    const s = G.spec;
    if (on && s) { hid = s; s.g.visible = false; G.specEyes = true; if (G.gun && G.WEAPONS[s.weapon] && G.gun.userData.spec !== s.weapon) { G.gun.userData.spec = s.weapon; G.showGun(s.weapon); } if (G.gun) G.gun.visible = !s.down && !(s.ride || s.veh >= 0) && G.WEAPONS[s.weapon] !== undefined; return; }
    if (hid) { if (hid.alive) hid.g.visible = true; hid = null; }
    if (G.specEyes && G.gun) { G.gun.userData.spec = ''; G.gun.visible = false; const w = P.weapons[P.cur]; if (G.WEAPONS[w]) G.showGun(w); }
    G.specEyes = false;
  }

  G.on('ready', () => { const u0 = G.updateRemotes; if (u0) G.updateRemotes = function (dt) { u0(dt); if (G.specEyes && hid) hid.g.visible = false; }; });

  const look = new THREE.Vector3();
  function put(x, y, z, yaw, pitch) {
    const c = G.camera, cp = Math.cos(pitch);
    G.rig.rotation.y = 0; G.rig.position.set(x, y, z); c.position.set(0, 0, 0);
    G.rig.updateMatrixWorld(true);
    c.lookAt(look.set(x + Math.sin(yaw) * cp, y + Math.sin(pitch), z + Math.cos(yaw) * cp));
  }
  /* 자유 시점: WASD로 날고 Q·E로 오르내린다(Shift 빠르게). o: {fx, fy, fz, fyaw, fpitch} */
  function fly(o, dt) {
    const v = (keys.ShiftLeft || keys.ShiftRight ? 26 : 8) * dt, f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), u = (keys.KeyE || keys.Space ? 1 : 0) - (keys.KeyQ ? 1 : 0), cp = Math.cos(o.fpitch);
    let dx = Math.sin(o.fyaw) * cp * f - Math.cos(o.fyaw) * r, dy = Math.sin(o.fpitch) * f + u, dz = Math.cos(o.fyaw) * cp * f + Math.sin(o.fyaw) * r;
    const l = Math.hypot(dx, dy, dz);
    if (l > 0.01) {
      dx /= l; dy /= l; dz /= l;
      const t = Math.min(v, Math.max(0, G.rayWorld(o.fx, o.fy, o.fz, dx, dy, dz, v + 0.4) - 0.35));
      o.fx += dx * t; o.fy += dy * t; o.fz += dz * t;
    }
    o.fy = Math.max(o.fy, G.heightAt(o.fx, o.fz) + 0.4);
  }

  G.updateSpec = function (dt) {
    if (!G.spec) return;
    if (!G.spec.alive) { pick(1); if (!G.spec) return; }
    const s = G.spec;
    if (G.inVR) { vrStep(dt); return; }
    if ($('hud').hidden || !$('over').hidden) show();        // main.js가 화면을 다시 짰다
    stat();
    if (view === 'free') { fly(C, dt); put(C.fx, C.fy, C.fz, C.fyaw, C.fpitch); return; }
    if (view === 'eyes') {
      const k = C.snap ? 1 : 1 - Math.exp(-20 * dt), q = C.snap ? 1 : 1 - Math.exp(-13 * dt), y = eyeY(s);
      C.snap = false;
      C.x += (s.x - C.x) * k; C.y += (y - C.y) * k; C.z += (s.z - C.z) * k; C.yaw += G.angDiff(C.yaw, s.yaw) * q; C.pitch += ((s.pitch || 0) - C.pitch) * q;
      put(C.x + Math.sin(C.yaw) * 0.12, C.y, C.z + Math.cos(C.yaw) * 0.12, C.yaw, C.pitch);
      return;
    }
    /* 3인칭: 어깨 너머. 등 뒤로 뻗은 선이 벽에 닿으면 바로 당기고, 트이면 천천히 물러난다 */
    const car = s.ride || s.vehicle || s.veh >= 0, k = C.snap ? 1 : 1 - Math.exp(-11 * dt), q = C.snap ? 1 : 1 - Math.exp(-4.5 * dt), y = eyeY(s) + (car ? 0.6 : 0.05);
    C.x += (s.x - C.x) * k; C.y += (y - C.y) * k; C.z += (s.z - C.z) * k; C.yaw += G.angDiff(C.yaw, s.yaw) * q; C.pitch += (G.clamp((s.pitch || 0) * 0.5, -0.4, 0.4) - C.pitch) * q;
    const yaw = C.yaw + C.oy, p = G.clamp(C.pitch - 0.2 + C.op, -1.3, 0.9), cp = Math.cos(p), sx = -Math.cos(yaw) * 0.42, sz = Math.sin(yaw) * 0.42, bx = -Math.sin(yaw) * cp, by = -Math.sin(p), bz = -Math.cos(yaw) * cp;
    const side = Math.min(1, Math.max(0, G.rayWorld(C.x, C.y, C.z, sx / 0.42, 0, sz / 0.42, 0.7) - 0.25) / 0.42), ox = C.x + sx * side, oz = C.z + sz * side, want = C.zoom * (car ? 1.7 : 1);
    /* 덤불과 우거진 잎이 사이에 끼면 가까이 다가서며 조금 올라선다(1초에 다섯 번 살핀다) */
    if ((C.lt = (C.lt || 0) - dt) <= 0 || C.snap) { C.lt = 0.2; let v = 0; if (G.bushBlocks) for (const m of [1, 0.6, 0.35]) { if (!G.bushBlocks(ox + bx * want * m, C.y + by * want * m + v * 0.5, oz + bz * want * m, C.x, C.y, C.z)) break; v += 0.34; } C.lw = Math.min(1, v); }
    C.lf = C.snap ? C.lw : (C.lf || 0) + ((C.lw || 0) - (C.lf || 0)) * (1 - Math.exp(-5 * dt)); const near = want * (1 - 0.6 * C.lf);
    const free = Math.max(0.5, G.rayWorld(ox, C.y, oz, bx, by, bz, near + 0.35) - 0.35), d = Math.min(near, free);
    C.d = C.snap || d < C.d ? d : C.d + (d - C.d) * (1 - Math.exp(-3.5 * dt));
    C.snap = false;
    const cx = ox + bx * C.d, cz = oz + bz * C.d;
    put(cx, Math.max(C.y + by * C.d + 0.35 * C.lf, G.heightAt(cx, cz) + 0.35), cz, yaw, p - 0.12 * C.lf);
  };

  /* 아래 막대: 이름, 체력·방탄, 무기와 탄약, 처치·피해, 하는 일. 1초에 다섯 번, 바뀐 것만 */
  function stat() {
    if (G.now - statT < 0.2 && G.now >= statT) return;
    statT = G.now;
    const s = G.spec, q = G.sqStatus(s), r = G.statOf ? G.statOf(s) : null, k = s.isRemote ? s.kills || 0 : G.puppet() && r ? r.k : s.kills || 0, L = alive(), back = G.backIn ? G.backIn(P) : -1, help = G.fireHelper && G.fireHelper(), pend = G.result && G.result.pending;
    roster(L); eyesOn();
    const say = back > 0 ? Math.ceil(back) + '초 뒤 하늘에서 다시 내려간다' : pend && help && !P.alive ? G.iga(help.b.name) + ' 봉화를 올리러 가는 중' : pend ? '우리 ' + G.teamWord() + '가 아직 싸우고 있다' : G.now - calmT < 2.5 ? '지금은 맞붙은 사람이 없다' : '';
    const now = [s.id, Math.ceil(q.hp), Math.round(q.armor), s.vestLv, q.gun, q.mag, q.res, k, r ? Math.round(r.d) : 0, q.act, L.indexOf(s), L.length, say].join('|');
    if (now === sig) return;
    sig = now;
    el.name.textContent = s.name; el.team.textContent = G.sq.on && s.team === P.team ? '우리 ' + G.teamWord() : s.isBot ? '봇' : ''; el.team.hidden = !el.team.textContent; el.no.textContent = '(' + (L.indexOf(s) + 1) + '/' + L.length + ')';
    el.hp.style.width = q.hp + '%'; el.hpn.textContent = q.act === 'down' ? '기절' : Math.ceil(q.hp); el.root.classList.toggle('low', q.hp < 35 || q.act === 'down');
    el.ar.textContent = ''; for (let i = 0; i < (s.vestLv | 0); i++) { const u = document.createElement('u'); u.style.setProperty('--v', G.clamp((q.armor / (q.armorMax || 1)) * s.vestLv - i, 0.05, 1)); el.ar.appendChild(u); }
    el.gun.textContent = q.gun || '맨손'; el.mag.textContent = q.mag >= 0 ? q.mag + (q.res >= 0 ? ' / ' + q.res : '') : '';
    el.k.textContent = k; el.d.textContent = r ? Math.round(r.d) : 0; el.act.textContent = q.word; el.say.textContent = say; el.say.hidden = !say;
  }

  /* 살아 있는 사람 목록(L로 여닫는다): 이름, 하는 일, 처치. 누르면 그 사람에게 간다. 싸우는 사람 앞에는 겨눔표 */
  let listOn = false, lsig = '', calmT = -9;
  function roster(L) {
    el.list.hidden = !listOn; if (!listOn) return;
    const k = L.map((x) => x.id + (busy(x) ? 'f' : '') + (x.down ? 'd' : '') + (x.kills || 0)).join() + '|' + (G.spec && G.spec.id); if (k === lsig) return; lsig = k;
    const top = el.list.scrollTop; el.list.textContent = ''; const h = document.createElement('p'); h.textContent = '남은 사람 ' + L.length; el.list.appendChild(h);
    for (const x of L) {
      const b = document.createElement('button'), us = G.sq.on && x.team === P.team; b.type = 'button'; if (x === G.spec) { b.className = 'on'; b.setAttribute('aria-current', 'true'); }
      for (const t of [(x === G.spec ? '▶ ' : us ? '◆ ' : '') + x.name, x.down ? '기절' : busy(x) || (x === G.spec && x.sees) ? '⌖ 싸우는 중' : us ? '동료' : '', String(x.kills || 0)]) { const s = document.createElement('span'); s.textContent = t; b.appendChild(s); }
      b.addEventListener('click', () => { if (x.alive) { pick(0, x); b.blur(); } }); el.list.appendChild(b);
    }
    el.list.scrollTop = top;
  }
  /* 지켜보는 사람 수: 누구를 보는지 서로 알린다. 나를 보는 사람은 경기 화면 오른쪽 위에 눈 그림과 수로 뜬다 */
  const seers = new Map(); let sent = -1, sentT = 0, eyeN = null;
  const online = () => !!(G.net && G.net.on && G.net.live && !G.solo), myId = () => (G.net ? G.net.id : 0), idOf = (x) => (!x ? 0 : x.isBot ? -1 - G.bots.indexOf(x) : x.id | 0);
  const viewers = (id) => { let n = 0; for (const v of seers.values()) if (v.id === id && id && G.now - v.t < 9) n++; return n; };
  function eyesOn() { const n = G.spec && online() ? viewers(idOf(G.spec)) + 1 : 0; el.seen.hidden = n < 2; if (n > 1) el.seen.textContent = '함께 보는 사람 ' + n; }
  G.on('ready', () => {
    const N = G.net; if (!N) return; const got = (d, p) => { const w = p && p.id; if (!w || typeof d.i !== 'number' || !isFinite(d.i)) return; seers.set(w, { id: d.i | 0, t: G.now }); };
    if (G.netOn) { if (G.netType) G.netType('watch', { i: 'i:-256:65535' }); G.netOn('watch', got); } else if (N.handlers) N.handlers.watch = got;
  });
  G.on('match', () => { seers.clear(); sent = -1; listOn = false; lsig = ''; });
  G.on('tick', (dt, now) => {
    if (!online()) { if (eyeN) eyeN.hidden = true; return; }
    if ((sentT -= dt) > 0) return; sentT = 0.5; const id = G.state === 'over' ? idOf(G.spec) : 0;
    if (id !== sent || (id && now - (G.spec.wt || -9) > 4)) { sent = id; if (G.spec) G.spec.wt = now; if (G.netOut) G.netOut('watch', { i: id }); else G.net.send({ t: 'watch', i: id }); }
    const n = G.state === 'play' && !G.inVR ? viewers(myId()) : 0; if (!eyeN) { if (!n) return; eyeN = document.createElement('p'); eyeN.id = 'eyeN'; document.body.appendChild(eyeN); }
    eyeN.hidden = !n; if (n) eyeN.textContent = '◉ ' + n + '명이 지켜본다';
  });

  /* ── VR의 관전 ── 몸은 가만히 서 있고, 상대가 멀어지거나 가려지면 잘 보이는 자리로 끊어 옮긴다 */
  const VR = { on: false, cut: -9, bad: 0, chk: 0, flick: false };
  function vantage(m) {                                       // 둘레에서 상대가 트여 보이는 자리를 고른다
    let best = null;
    for (let i = 0; i < 14; i++) {
      const a = m.yaw + Math.PI + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.45, d = 5 + (i % 3) * 1.4, q = { x: m.x + Math.sin(a) * d, z: m.z + Math.cos(a) * d };
      G.pushOut(q, m.y, 0.5);
      const y = G.standAt(q.x, q.z, m.y + 1.2), dx = m.x - q.x, dy = m.y + 1.2 - (y + 1.6), dz = m.z - q.z, l = Math.hypot(dx, dy, dz);
      if (Math.abs(y - m.y) > 3.5 || l < 2.5 || G.rayWorld(q.x, y + 1.6, q.z, dx / l, dy / l, dz / l, l) < l - 0.4) continue;
      best = { x: q.x, y: y, z: q.z }; break;
    }
    return best || { x: m.x - Math.sin(m.yaw) * 4, y: G.standAt(m.x, m.z, m.y + 1.2), z: m.z - Math.cos(m.yaw) * 4 };
  }
  function vrCut() { const m = G.spec, q = vantage(m); G.placePlayer(q.x, q.z, Math.atan2(m.x - q.x, m.z - q.z), q.y); VR.cut = G.now; VR.bad = 0; }
  function seen(m) {
    const dx = m.x - P.hx, dy = m.y + 1.2 - P.hy, dz = m.z - P.hz, l = Math.hypot(dx, dy, dz);
    return l < 26 && G.rayWorld(P.hx, P.hy, P.hz, dx / l, dy / l, dz / l, l) > l - 0.6;
  }
  function vrStep(dt) {
    const I = G.xrIn, m = G.spec;
    if (I) {
      const f = Math.abs(I.rx) > 0.7 || Math.abs(I.lx) > 0.7;
      if (f && !VR.flick) { pick((Math.abs(I.rx) > 0.7 ? I.rx : I.lx) > 0 ? 1 : -1); if (G.spec) { vrCut(); vrSay(); } }
      VR.flick = f;
      if (I.hit('b') || I.hit('y')) { stop(); return; }
      if (I.hit('a') || I.hit('x')) vrCut();
    }
    if ((VR.chk -= dt) > 0 || !G.spec) return;
    VR.chk = 0.4;
    VR.bad = seen(G.spec) ? 0 : VR.bad + 0.4;
    if (VR.bad > 1.1 && G.now - VR.cut > 3) vrCut();
    if (G.spec !== m) { vrCut(); vrSay(); }
  }
  function vrSay() { const s = G.spec, q = G.sqStatus(s); G.vrToast(s.name + ' · 체력 ' + Math.ceil(q.hp) + (q.gun ? ' · ' + q.gun : '') + ' · 처치 ' + (s.kills || 0), 'pick'); }
  G.vrWatch = function () {
    if (!G.inVR || G.state !== 'over') return false;
    pick(G.spec ? 1 : 0);
    if (!G.spec) return false;
    VR.on = true; VR.chk = 0.4; VR.flick = true;
    G.hidePanel(); G.vrMenuFor('watch'); vrCut(); vrSay();
    if (G.vrTip) G.vrTip('watch', '스틱 좌우: 다른 사람 · A 자리 바꾸기 · B 결과로', undefined, 8); else G.vrToast('스틱 좌우: 다른 사람 · A: 자리 바꾸기 · B: 결과로', 'pick');
    return false;                                             // 메뉴는 닫혔다(xrmenu.js가 결과판을 다시 세우지 않게)
  };

  /* ── 순위표 ── 모든 참가자를 무리마다 묶어 순위대로. 내 줄은 밝은 바탕에 검은 글씨와 화살표 */
  const T = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const div = (c, t) => { const d = document.createElement('div'); if (c) d.className = c; if (t !== undefined) d.textContent = t; return d; };
  function board() {
    const L = G.scoreTable ? G.scoreTable() : [], M = G.mode ? G.mode() : { name: '' }, R = G.result, n = L.reduce((a, t) => a + t.rows.length, 0), left = L.filter((t) => t.live).length, me = L.find((t) => t.mine);
    el.bt.textContent = G.modeLabel ? G.modeLabel(M.key, M.size) + (M.place ? ' · ' + M.place.name : '') : '순위표';
    el.bs.textContent = n + '명 · ' + (G.sq.on ? L.length + (G.sq.size === 2 ? '조' : '분대') + ' 가운데 ' + left + ' 남음' : left + '명 남음') + (me ? ' · 내 순위 ' + (me.live && !(R && R.win) ? '-' : me.rank + '위') : '');
    el.bb.textContent = '';
    const per = Math.ceil(n / 2);
    let col = null, c = 1e9;
    for (const t of L) {
      if (!col || (c + t.rows.length / 2 > per && el.bb.childElementCount < 2)) {
        col = div('sbc'); el.bb.appendChild(col); c = 0;
        const h = div('sbr sbh'); for (const x of ['순위', '이름', '처치', '도움', '피해', '시간']) h.appendChild(div('', x));
        col.appendChild(h);
      }
      const g = div('sbt' + (t.mine ? ' mine' : '') + (t.live ? '' : ' out'));
      t.rows.forEach((r, i) => {
        const e = div('sbr' + (r.me ? ' me' : '') + (r.live ? '' : ' dead')), nm = div('nm', (r.me ? '▶ ' : '') + r.name);
        if (r.down) nm.appendChild(Object.assign(document.createElement('i'), { textContent: '기절' })); else if (r.back) nm.appendChild(Object.assign(document.createElement('i'), { textContent: '복귀 중' })); else if (!r.bot && !r.me) nm.appendChild(Object.assign(document.createElement('i'), { textContent: '사람' }));
        e.appendChild(div('rk', i ? '' : t.live && !(R && R.win && t.mine) ? (left === 1 ? '1' : '·') : t.rank)); e.appendChild(nm); e.appendChild(div('', r.k)); e.appendChild(div('', r.a)); e.appendChild(div('', r.d)); e.appendChild(div('', r.live ? '생존' : T(r.t)));
        g.appendChild(e);
      });
      col.appendChild(g); c += t.rows.length;
    }
  }
  const boardKey = () => (G.KEY && G.KEY.board) || 'Tab', kn = (a, d) => (G.keyName && G.keyName(a)) || d;
  function toggleBoard(on, pin) {
    boardOn = on; if (!on) openBy = ''; pinned = !!(on && pin); boardT = 0;
    $('board').hidden = !on; $('board').classList.toggle('pin', pinned);
    if (on) board();
  }
  G.updateBoard = function (now) {
    if (boardOn && now - boardT > 0.5) { if (G.state !== 'play' && G.state !== 'over') { toggleBoard(false); return; } boardT = now; board(); }
  };
  G.showBoard = toggleBoard;

  /* ── 훈련장의 자유 시점 ── N으로 켜고 끈다. 몸은 서 있던 자리에 남는다 */
  const F = { on: false, x: 0, y: 0, z: 0, ry: 0, cx: 0, fx: 0, fy: 0, fz: 0, fyaw: 0, fpitch: 0 };
  function freeCam(on) {
    if (on === F.on) return;
    const r = G.rig, c = G.camera;
    if (on) {
      if (G.state !== 'room' || !G.solo || G.inVR) return;
      Object.assign(F, { on: true, x: r.position.x, y: r.position.y, z: r.position.z, ry: r.rotation.y, cx: c.rotation.x, fx: P.hx, fy: P.hy + 0.6, fz: P.hz });
      G.feed('자유 시점 · WASD 이동, Q·E 높이, Shift 빠르게, N 끝내기', 'info');
    } else { F.on = false; if (G.state === 'room') { r.position.set(F.x, F.y, F.z); r.rotation.y = F.ry; c.rotation.x = F.cx; r.updateMatrixWorld(true); G.syncPlayer(); } }
    $('hud').classList.toggle('specing', F.on);
  }
  G.freeCam = () => F.on;
  G.on('ready', () => {
    const d0 = G.updateDesk;
    G.updateDesk = function (dt) {
      if (!F.on) { d0(dt); return; }
      if (G.state !== 'room' || G.inVR) { freeCam(false); d0(dt); return; }
      F.fyaw = G.rig.rotation.y + Math.PI; F.fpitch = G.camera.rotation.x;      // 마우스로 돌린 만큼이 자유 시점의 방향이다
      G.rig.position.set(F.x, F.y, F.z); P.trig = false; P.vx = P.vz = 0; P.speed = 0;
    };
  });
  G.on('tick', (dt) => {
    if (G.spec && view === 'eyes' && !G.inVR && G.state === 'over') eyes(true);
    if (!F.on || G.state !== 'room') return;
    F.x = G.rig.position.x; F.y = G.rig.position.y; F.z = G.rig.position.z;
    fly(F, dt);
    G.rig.position.set(F.fx, F.fy - G.camera.position.y, F.fz); G.rig.updateMatrixWorld(true); G.gun.visible = false;
  });

  /* ── 화면 짜기 ── */
  function css() {
    const s = document.createElement('style');
    s.textContent = '#hud.specing{pointer-events:none}#hud.specing>*:not(.h-top):not(#feed){display:none!important}' +
      '#spec{left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:0 14px;align-items:center;width:min(42rem,calc(100vw - 28px));padding:8px 12px;background:rgba(10,18,22,.78);border:1px solid rgba(238,243,241,.25);color:var(--hud);box-shadow:none}' +
      '#spec .btn{border:1px solid rgba(238,243,241,.45);color:var(--hud);padding:.36em .75em;font-size:.8rem;white-space:nowrap}#spec .btn:hover{background:rgba(238,243,241,.14)}#spec .btn.primary{border-color:var(--ember)}' +
      '#spec p{margin:0;min-width:0;display:flex;flex-direction:row;align-items:center;gap:8px;white-space:nowrap}#spec p span{font-family:var(--body);font-weight:700;font-size:.76rem;letter-spacing:0;color:rgba(238,243,241,.72)}#spec p b{font-size:1.12rem;font-weight:800;overflow:hidden;text-overflow:ellipsis}' +
      '#spec p em{font-style:normal;font-size:.72rem;font-weight:800;padding:.08em .5em;border:1px solid rgba(238,243,241,.5)}#spec p small{font-size:.76rem;font-weight:700;color:rgba(238,243,241,.72);margin-left:auto}' +
      '.sp-row{display:grid;grid-template-columns:minmax(7rem,1.2fr) minmax(6rem,auto) auto;gap:4px 18px;align-items:center;margin-top:5px}.sp-hp{display:grid;grid-template-columns:1fr 2.4rem;gap:3px 8px;align-items:center}.sp-hp>i{display:block;height:9px;background:rgba(238,243,241,.22)}.sp-hp>i>u{display:block;height:100%;background:var(--hud)}' +
      '.low .sp-hp>i>u{background:repeating-linear-gradient(90deg,var(--warn) 0 5px,transparent 5px 8px)}#spec .sp-hp b{font-size:.9rem;font-weight:800}.sp-ar{display:flex;gap:3px;height:5px}.sp-ar u{flex:1;background:linear-gradient(90deg,#9cd2ff calc(var(--v)*100%),rgba(238,243,241,.18) 0)}' +
      '#spec .sp-gun{font-weight:800;font-size:.9rem;white-space:nowrap}#spec .sp-gun span,#spec .sp-num span{font:inherit;letter-spacing:0;color:inherit}#spec .sp-gun small{font-size:.86rem;font-weight:700;opacity:.85;margin-left:.6em;font-variant-numeric:tabular-nums}#spec .sp-num{font-size:.84rem;white-space:nowrap;color:rgba(238,243,241,.8)}#spec .sp-num b{color:var(--hud);font-size:.98rem;font-weight:800}' +
      '.sp-say{position:absolute;left:50%;bottom:calc(100% + 6rem);transform:translateX(-50%);white-space:nowrap;padding:.4em 1em;background:rgba(10,18,22,.78);font-weight:800;font-size:.92rem;border-left:4px solid #ffd23f}.sp-foot{grid-column:1/-1;display:flex;gap:8px;justify-content:center;align-items:center;margin-top:7px;flex-wrap:wrap}#spec .sp-foot span{font-family:var(--body);font-size:.74rem;font-weight:600;letter-spacing:0;color:rgba(238,243,241,.68)}' +
      '#board{z-index:35}#board.pin{pointer-events:auto;background:rgba(10,18,22,.5)}#board .boardin{width:min(62rem,100%);max-height:94vh}#board.pin .boardin{pointer-events:auto}#board table{display:none}.sb-t{display:flex;align-items:baseline;gap:14px;margin:0 0 8px;flex-wrap:wrap}.sb-t b{font-size:1.15rem;font-weight:800}.sb-t span{font-size:.82rem;color:rgba(238,243,241,.75)}.sb-t button{margin-left:auto}' +
      '.sbg{display:grid;grid-template-columns:repeat(auto-fit,minmax(21rem,1fr));gap:0 26px;align-items:start}.sbr{display:grid;grid-template-columns:2.3rem minmax(0,1fr) 2.2rem 2.2rem 3rem 3rem;gap:0 5px;font-size:.78rem;line-height:1.34rem;padding-right:.35rem;font-variant-numeric:tabular-nums}.sbr>div:nth-child(n+3){text-align:right}.sbr .rk{font-family:var(--data);font-weight:700;text-align:center}' +
      '.sbh{font-size:max(.68rem,11px);letter-spacing:0;color:rgba(238,243,241,.6);border-bottom:1px solid rgba(238,243,241,.25);margin-bottom:2px}.sbt{border-bottom:1px solid rgba(238,243,241,.1);padding:1px 0}.sbt.mine{background:rgba(92,155,214,.24);outline:1px solid rgba(156,210,255,.7)}.sbr .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sbr i{font-style:normal;font-size:max(.66rem,11px);margin-left:.5em;padding:0 .35em;border:1px solid rgba(238,243,241,.45)}' +
      '.sbr.dead{color:rgba(238,243,241,.5)}.sbr.me{background:var(--hud);color:#14222b;font-weight:800}.sbr.me i{border-color:#14222b}#btnAgain::after{content:"Enter";margin-left:.7em;font-family:var(--data);font-size:.66rem;font-weight:700;padding:.15em .45em;border:1px solid currentColor;opacity:.8;vertical-align:.12em}' +
      '@media (pointer:coarse){#btnAgain::after{content:none}}' +
      '#spec .sp-list{position:fixed;left:auto;right:calc(50% - 50vw + 14px);bottom:calc(100% + 14px);width:17rem;max-height:min(58vh,28rem);overflow:auto;background:rgba(10,18,22,.86);border:1px solid rgba(238,243,241,.25);padding:6px;box-sizing:border-box}#spec .sp-list[hidden]{display:none}#spec .sp-list p{display:block;padding:.3em .5em .5em;font-size:.84rem;font-weight:800}#spec .sp-list button{display:grid;grid-template-columns:minmax(0,1fr) auto 1.8em;gap:8px;width:100%;border:0;background:none;color:var(--hud);font:inherit;font-size:.82rem;font-weight:700;text-align:left;padding:.42em .5em;cursor:pointer}#spec .sp-list button span{font:inherit;letter-spacing:0;color:inherit;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#spec .sp-list button span:last-child{text-align:right}#spec .sp-list button:hover{background:rgba(238,243,241,.14)}#spec .sp-list button.on{background:var(--hud);color:#14222b}#eyeN{position:fixed;right:18px;top:17.5rem;z-index:8;margin:0;padding:.25em .7em;background:rgba(10,18,22,.7);color:var(--hud);font-size:.8rem;font-weight:800;pointer-events:none}#eyeN[hidden]{display:none}' +
      '@media (max-width:640px){#spec p{flex-wrap:wrap;row-gap:2px}#spec p b{flex:none}.sp-row{grid-template-columns:1fr auto}.sp-num{grid-column:1/-1;text-align:left}#btnAgain::after{content:none}}';
    document.head.appendChild(s);
  }
  G.initSpec = function () {
    css();
    const root = (el.root = $('spec')), prev = $('specPrev'), nxt = $('specNext'), p = root.querySelector('p'), mk = (tag, cls, par) => { const e = document.createElement(tag); if (cls) e.className = cls; par.appendChild(e); return e; };
    el.end = $('specEnd'); el.name = $('specName');
    const mid = document.createElement('div'); root.insertBefore(mid, p); mid.appendChild(p);
    el.team = mk('em', '', p); el.act = mk('small', '', p); el.no = mk('small', '', p); el.no.style.marginLeft = '0';
    const row = mk('div', 'sp-row', mid), hp = mk('div', 'sp-hp', row), b0 = mk('i', '', hp);
    el.hp = mk('u', '', b0); el.hpn = mk('b', '', hp); el.ar = mk('div', 'sp-ar', hp);
    const gun = mk('div', 'sp-gun', row); el.gun = mk('span', '', gun); el.mag = mk('small', '', gun);
    const num = mk('div', 'sp-num', row); num.innerHTML = '처치 <b></b> · 피해 <b></b>';
    const nb = num.querySelectorAll('b'); el.k = nb[0]; el.d = nb[1];
    el.say = mk('div', 'sp-say', root); el.say.hidden = true;
    const foot = mk('div', 'sp-foot', root);
    el.view = mk('button', 'btn', foot); el.view.type = 'button'; const tip = mk('span', '', foot), touch = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches), say = () => { tip.textContent = touch ? '화면을 끌면 돌아봅니다' : 'F 시점 · ' + kn('map', 'M') + ' 지도 · ' + kn('board', 'Tab') + ' 순위표'; };
    say(); G.on('keys', say);
    const mb = (t, fn) => { const b = mk('button', 'btn', foot); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => { fn(); b.blur(); }); return b; };
    el.fight = mb(touch ? '다음 싸움' : '다음 싸움 G', () => { if (!fight()) { calmT = G.now; statT = 0; } }); el.lbtn = mb(touch ? '남은 사람' : '남은 사람 L', () => { listOn = !listOn; lsig = ''; statT = sig = 0; });
    el.seen = mk('small', '', p); el.seen.hidden = true; el.list = mk('div', 'sp-list', root); el.list.hidden = true;
    foot.appendChild(el.end); prev.textContent = '이전'; nxt.textContent = '다음';
    /* 순위표의 틀 */
    const box = document.querySelector('#board .boardin'), h = box.querySelector('h2'), top = document.createElement('div');
    if (h) h.hidden = true;
    top.className = 'sb-t'; el.bt = mk('b', '', top); el.bs = mk('span', '', top); el.bx = mk('button', 'btn', top); el.bx.type = 'button'; el.bx.textContent = '닫기'; el.bx.style.cssText = 'padding:.3em .8em;font-size:.8rem;color:inherit;border-color:currentColor'; box.insertBefore(top, box.firstChild);
    el.bb = document.createElement('div'); el.bb.className = 'sbg'; box.insertBefore(el.bb, top.nextSibling);
    el.bx.addEventListener('click', () => toggleBoard(false));
    const go = document.querySelector('#over .go');
    if (go && !$('btnBoard')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.id = 'btnBoard'; b.textContent = '순위표'; b.addEventListener('click', () => toggleBoard(true, true)); go.insertBefore(b, $('btnSpec').nextSibling); }

    $('btnSpec').addEventListener('click', () => start());
    prev.addEventListener('click', () => pick(-1)); nxt.addEventListener('click', () => pick(1));
    el.end.addEventListener('click', stop); el.view.addEventListener('click', next);
    const canBoard = () => !G.inVR && (G.state === 'play' || G.state === 'over'), press = (c) => { if (pinned) toggleBoard(false); else if (!boardOn) { toggleBoard(true); openBy = c; } };
    window.addEventListener('keydown', (e) => {
      keys[e.code] = true;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
      if (e.code === boardKey() && canBoard() && !typing) { e.preventDefault(); if (!e.repeat) press(e.code); return; }
      if (boardOn && !pinned && e.code === 'Escape') toggleBoard(false);
      if (G.inVR || typing) return;
      if (pinned && e.code === 'Escape') { toggleBoard(false); e.stopImmediatePropagation(); return; }
      if (e.code === 'KeyN' && !e.repeat && G.state === 'room' && G.solo) { freeCam(!F.on); return; }
      if (F.on && e.code === 'Escape') { freeCam(false); return; }
      if (G.state === 'over' && e.code === 'Enter' && !e.repeat && G.overT > 0.8 && !(G.recap && G.recap.busy) && !(document.activeElement && document.activeElement.tagName === 'BUTTON' && !$('over').hidden)) { e.preventDefault(); toggleBoard(false); $('btnAgain').click(); return; }
      if (!G.spec) return;
      const free = view === 'free';
      if (e.code === 'ArrowRight' || (e.code === 'KeyD' && !free)) pick(1);
      else if (e.code === 'ArrowLeft' || (e.code === 'KeyA' && !free)) pick(-1);
      else if (e.code === 'KeyF' && !e.repeat) next();
      else if (e.code === 'KeyG' && !e.repeat) el.fight.click();
      else if (e.code === 'KeyL' && !e.repeat) el.lbtn.click();
      else if (e.code === ((G.KEY && G.KEY.map) || 'KeyM') && !e.repeat) G.toggleBigMap();
      else if (e.code === 'Escape') { if (G.bigMap) G.toggleBigMap(false); else stop(); }
    });
    /* 순위표는 연 단추(바꾼 단추, 마우스 단추도)를 놓으면 닫힌다 */
    const let1 = (c) => { if (boardOn && !pinned && c === openBy) toggleBoard(false); };
    window.addEventListener('keyup', (e) => { keys[e.code] = false; let1(e.code); });
    window.addEventListener('mousedown', (e) => { const c = 'Mouse' + e.button; if (c === boardKey() && canBoard() && e.target === $('view')) { e.preventDefault(); e.stopImmediatePropagation(); press(c); } }, true);
    window.addEventListener('mouseup', (e) => let1('Mouse' + e.button), true);
    window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (!pinned && boardOn) toggleBoard(false); });
    /* 끌어서 돌아보고 휠로 거리를 바꾼다 */
    const cv = $('view');
    let drag = false, mx = 0, my = 0;
    cv.addEventListener('pointerdown', (e) => { if (G.spec && !G.inVR) { drag = true; mx = e.clientX; my = e.clientY; } });
    window.addEventListener('pointerup', () => { drag = false; });
    window.addEventListener('pointermove', (e) => {
      if (!drag || !G.spec) return;
      const dx = e.clientX - mx, dy = e.clientY - my; mx = e.clientX; my = e.clientY;
      if (view === 'free') { C.fyaw -= dx * 0.0045; C.fpitch = G.clamp(C.fpitch - dy * 0.0045, -1.5, 1.5); } else if (view === 'third') { C.oy -= dx * 0.0055; C.op = G.clamp(C.op - dy * 0.0045, -1, 0.9); }
    });
    cv.addEventListener('wheel', (e) => { if (G.spec && view === 'third') C.zoom = G.clamp(C.zoom * (e.deltaY > 0 ? 1.12 : 0.89), 2, 9); }, { passive: true });
  };
})();
