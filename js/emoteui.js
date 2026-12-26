/* 잿빛 고리 · emoteui — 내가 하는 몸짓: 돌림판에서 고르기(PC 단추, 터치, VR은 xrwheel.js), 몸짓하는 동안 내 등 뒤로 물러나는 카메라(PC), 그만두는 조건.
   몸짓은 선 자리에서 하고 걷거나 쏘거나 다치면 그친다. 카메라는 그림만 옮긴다: 다음 프레임의 셈이 시작되기 전에 제자리로 되돌려 놓는다(차 뒤 시점과 같은 방법).
   G.emote(id) 시작(같은 것을 다시 부르거나 ''면 그친다) · G.emoting(누구) → id 또는 '' · 이벤트 'emoteme'(id 또는 '', 바라보는 쪽) */
(function () {
  'use strict';
  const G = window.G, P = G.player, CO = G.COL, E = G.EMOTE_DEF; if (!CO || !E) return;
  const H = G.HUDK, COARSE = !!(H && H.COARSE), say = (t) => { if (G.feed) G.feed(t, 'info'); }, nameOf = (id) => { const x = CO.item('emote', id); return x ? x.name : id; };

  /* ───── 그림 이름 ───── em_몸짓 · sp_그림: 다른 화면도 G.icon으로 받아 쓴다 */
  const ic0 = G.icon, sp = {};
  G.icon = function (k) {
    if (typeof k === 'string') {
      if (k.startsWith('em_')) return G.emoteIcon(k.slice(3)) || ic0('u_hand');
      if (k.startsWith('sp_')) { const id = k.slice(3), c = G.sprayCanvas && G.sprayCanvas(id); if (c) return sp[id] || (sp[id] = '<svg viewBox="0 0 128 128" width="24" height="24" aria-hidden="true" focusable="false"><image width="128" height="128" href="' + c.toDataURL() + '"/></svg>'); }
    }
    return ic0(k);
  };

  /* ───── 시작과 끝 ───── */
  const me = { id: '', t: 0, len: 0, yaw: 0, x: 0, z: 0, hp: 0, k: 0 }, S = { speed: 0, crouch: false, air: false, aim: false, pitch: 0, weapon: 'rifle', low: -0.6 };
  let want = '', wantT = 0, last = '';
  const live = () => G.state === 'play' || G.state === 'room';
  const able = () => live() && P.alive && !P.down && !P.vehicle && !P.swim && !P.glide && !P.jet && (!P.air || P.ride) && !(G.mantle && G.mantle.on) && !(P.slideT > 0) && !G.paused;
  const still = () => !(P.speed > 0.6) && !P.trig && !P.crouch && !P.prone && !(P.ads > 0.3) && !(P.reloadT > 0) && !(P.reloading > 0);
  function begin(id) {
    me.id = id; me.t = 0; me.len = E[id].loop ? 45 : E[id].d; me.yaw = Math.atan2(P.fx, P.fz); me.x = P.hx; me.z = P.hz; me.hp = P.hp; last = id; want = '';
    if (!G.inVR && G.meAv) {
      if (G.gearAvatar) G.gearAvatar(G.meAv, P.vestLv | 0, P.helmLv | 0);
      S.weapon = P.weapons[P.cur]; const other = P.weapons.find((w, i) => i !== P.cur && w && G.WEAPONS[w] && G.WEAPONS[w].slot === 'long'); if (G.backWeapon) G.backWeapon(G.meAv, other || '');
      G.emoteStart(G.meAv, id);
    } else say('몸짓 · ' + nameOf(id));
    G.emit('emoteme', id, me.yaw); return true;
  }
  function stop(quick) { want = ''; if (!me.id) return; me.id = ''; me.quick = !!quick; if (G.meAv) G.emoteStop(G.meAv); G.emit('emoteme', '', me.yaw); }
  G.emote = function (id) {
    if (!id || (me.id && me.id === id)) { stop(); return false; }
    const x = CO.item('emote', id); if (!x || !E[id] || !CO.has(x)) return false;
    if (!able()) { if (live() && P.alive) say(P.down ? '쓰러져서는 몸짓을 할 수 없어요' : '땅에 서 있을 때 할 수 있어요'); return false; }
    if (!still()) { want = id; wantT = G.now + 0.7; return true; }              // 멈추는 중이면 잠깐 기다렸다가 시작한다
    return begin(id);
  };
  const em0 = G.emoting; G.emoting = (who) => (!who || who === P ? me.id : em0(who));
  G.emoteMe = me;
  G.on('hurt', () => stop(true)); for (const e of ['match', 'title', 'over']) G.on(e, () => { stop(true); off(); me.k = 0; if (G.meAv && G.state !== 'over') { G.meAv.em = null; } });
  G.on('fire', () => stop(true));

  /* ───── 등 뒤 카메라 ───── */
  const C = { x: 0, y: 0, z: 0, on: false }, W = new THREE.Vector3(), D = new THREE.Vector3(); let pull = 0, shown = false;
  function off() { if (!C.on) return; const c = G.camera; C.on = false; c.position.x -= C.x; c.position.y -= C.y; c.position.z -= C.z; c.updateMatrixWorld(true); }
  function hideAv() { if (!shown) return; shown = false; if (G.meAv) { G.meAv.root.visible = false; if (!me.id) G.meAv.em = null; } document.body.classList.remove('emoting'); }
  function camera(dt) {
    if (G.inVR || !live() || !G.meAv) { me.k = 0; hideAv(); return; }
    me.k = me.id ? Math.min(1, me.k + dt / 0.38) : Math.max(0, me.k - dt / (me.quick ? 0.12 : 0.3)); if (me.k <= 0) { pull = 0; hideAv(); return; }
    const c = G.camera, k = me.k * me.k * (3 - 2 * me.k), av = G.meAv; c.updateWorldMatrix(true, false); c.getWorldPosition(W); c.getWorldDirection(D);
    const low = av.em && av.em.id === 'sit' ? 0.5 * av.em.w : 0, ox = P.hx, oy = P.y + 1.42 - low, oz = P.hz, ry = G.rig.rotation.y, cs = Math.cos(ry), sn = Math.sin(ry), dy = G.clamp(D.y, -0.75, 0.5), hl = Math.hypot(D.x, D.z) || 1, hs = Math.sqrt(1 - dy * dy) / hl, dx = D.x * hs, dz = D.z * hs;
    let far = 3.1; const rx = -dz, rz = dx;                 // 가운데와 양옆 세 줄로 벽을 살핀다: 모서리에 카메라가 파묻히지 않게
    if (G.rayWorld && !P.ride) for (let i = -1; i < 2; i++) far = Math.min(far, G.rayWorld(ox + rx * 0.22 * i, oy, oz + rz * 0.22 * i, -dx, -dy, -dz, 3.5) - 0.3);
    far = Math.max(0.5, far); pull = !pull || far < pull ? far : pull + (far - pull) * (1 - Math.exp(-5 * dt));
    let x = ox - dx * pull, y = oy - dy * pull, z = oz - dz * pull; if (!P.ride) y = Math.max(y, G.heightAt(x, z) + 0.3);
    x = W.x + (x - W.x) * k; y = W.y + (y - W.y) * k; z = W.z + (z - W.z) * k;
    const mx = x - W.x, mz = z - W.z; C.x = mx * cs - mz * sn; C.z = mx * sn + mz * cs; C.y = y - W.y;
    c.position.x += C.x; c.position.y += C.y; c.position.z += C.z; C.on = true; c.updateMatrixWorld(true);
    if (G.gun) G.gun.visible = false; const see = Math.hypot(x - ox, z - oz) > 0.62;
    if (!shown) { shown = true; document.body.classList.add('emoting'); }
    av.root.visible = see; av.root.position.set(ox, P.y, oz); av.root.rotation.set(0, me.yaw, 0); if (G.lodAvatar) G.lodAvatar(av, false);
    S.weapon = P.weapons[P.cur]; if (G.poseAvatar) G.poseAvatar(av, S, dt);
  }
  /* 총구 불빛은 총에 달려 있어서 총을 숨기면 함께 빠진다. 그러면 빛의 수가 달라져 보이는 모든 재질의 셰이더를 다시 만든다(첫 화면·몸짓·수영·탈것·확대경에서 멈칫한다).
     불빛만 따로 떼어 총의 자리를 따라다니게 하면 빛의 수가 늘 같다 */
  G.on('init', () => {
    const L = G.gun ? G.gun.children.filter((o) => o.isLight) : []; if (!L.length) return;
    const h = new THREE.Group(); h.matrixAutoUpdate = false; for (const l of L) h.add(l); G.scene.add(h);
    h.updateMatrixWorld = function () { this.matrixWorld.copy(G.gun.matrixWorld); for (const l of L) l.updateMatrixWorld(true); };
  });
  G.on('init', () => {
    for (const k of ['updateFlight', 'updateDesk', 'updateSpec', 'placePlayer', 'updatePlayer']) { const f = G[k]; if (f) G[k] = function () { if (C.on) off(); return f.apply(this, arguments); }; }
    touch(); const st = document.createElement('style');
    st.textContent = 'body.emoting #cross{visibility:hidden}#touch .tem{position:absolute;right:0;bottom:calc(100% + .35rem);display:flex;gap:.35rem}#touch .tem button{width:3.1rem;height:3.1rem}#wheel .wl image{image-rendering:auto}'; document.head.appendChild(st);
  });
  let wasVR = false;
  G.on('tick', (dt, now) => {
    off(); if (wasVR !== !!G.inVR) { wasVR = !!G.inVR; stop(true); }      // 헤드셋을 벗거나 쓰면 하던 몸짓을 그친다
    if (want) { if (now > wantT || !able()) want = ''; else if (still()) begin(want); }
    if (me.id) {
      me.t += dt; const g = G.inVR && me.t < 0.7; if (g) { me.x = P.hx; me.z = P.hz; }      // VR: 바퀴에서 고르느라 밀고 있던 스틱을 놓을 때까지 기다린다
      const moved = !P.ride && Math.hypot(P.hx - me.x, P.hz - me.z) > 0.45;
      if (!able() || P.trig || (P.speed > 1 && !g) || moved || P.crouch || P.prone || P.ads > 0.35 || P.adsTog || P.hp < me.hp - 0.5 || P.reloadT > 0) stop(P.trig || P.ads > 0.3); else if (me.t > me.len) stop();
      me.hp = P.hp;
    }
    camera(dt);
  });

  /* ───── 고르기 ───── wheel.js가 표를 내주면 돌림판에 두 벌을 더한다. 짧게 누르면 앞서 한 몸짓(하는 중이면 그친다), 벽 그림은 앞서 뿌린 것 */
  const list = (kind) => { let L = CO.favs(kind); if (!L.length) L = CO.LIST[kind].filter(CO.has).slice(0, 6); return L; };
  G.emoteList = () => list('emote');
  /* VR: 손에 뜨는 바퀴(xrwheel.js)에 즐겨찾기를 더한다. 분대 알림이 많으면 몸짓 셋과 벽 그림 둘, 혼자면 넉넉히 */
  G.wheelMore = function (L) {
    const room = Math.max(5, 14 - L.length), sp = Math.min(6, Math.max(2, room - 8)), E = list('emote').slice(0, room - sp), S = list('spray').slice(0, sp);
    for (const x of E) L.push({ id: 'em' + x.id, name: x.name, ic: 'em_' + x.id, n: '', sub: '몸짓', grp: 1, act: () => G.emote(x.id) });
    for (const x of S) L.push({ id: 'sp' + x.id, name: x.name, ic: 'sp_' + x.id, n: '', sub: '벽 그림 · 총이 가리키는 곳', grp: 2, act: () => spray(x.id) });
  };
  G.on('init', () => { const U = G.XU, f = U && U.ic; if (f) U.ic = function (g, k, cx, cy, size, col) { if (typeof k === 'string' && k[2] === '_') { if (k[0] === 'e') { G.emoteDraw(g, k.slice(3), cx, cy - size * 0.08, size, col); return; } if (k[0] === 's') { const c = G.sprayCanvas(k.slice(3)); if (c) g.drawImage(c, cx - size / 2, cy - size / 2, size, size); return; } } f.apply(this, arguments); }; });
  let lastSp = '';
  const spray = (id) => { if (G.sprayUse && G.sprayUse(id)) lastSp = id; };
  const cache = {};
  const cells = (kind) => { const L = list(kind), key = kind + L.map((x) => x.id).join(); if (cache.k !== key) { cache.k = key; cache.L = L.map((x) => ({ id: x.id, name: x.name, icon: (kind === 'emote' ? 'em_' : 'sp_') + x.id, n: null, ok: () => (kind === 'emote' ? able() : live() && P.alive && !P.vehicle), sub: () => (kind === 'emote' ? (E[x.id].loop ? '멈출 때까지' : E[x.id].d.toFixed(1) + '초') : '가까운 벽이나 바닥에'), run: () => (kind === 'emote' ? G.emote(x.id) : spray(x.id)) })); } return cache.L; };
  const tapE = () => { if (me.id) stop(); else { const L = list('emote'); G.emote(L.some((x) => x.id === last) ? last : L[0].id); } }, tapS = () => { const L = list('spray'); spray(L.some((x) => x.id === lastSp) ? lastSp : L[0].id); };
  const SETS = G.WHEEL_SETS;
  if (SETS) {
    SETS.emote = { key: 'emote', title: '몸짓', done: '놓으면 시작', list: () => cells('emote'), tap: tapE, can: () => !P.down && !P.vehicle };
    SETS.spray = { key: 'spray', title: '벽 그림', done: '놓으면 뿌린다', list: () => cells('spray'), tap: tapS, can: () => !P.down && !P.vehicle };
  }
  if (!SETS || !(G.KEY && G.KEY.emote)) window.addEventListener('keydown', (e) => {          // 돌림판이나 단축키 목록이 없을 때의 대비
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || !live() || G.inVR || G.wheelOpen || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
    if (e.code === 'Digit5') tapE(); else if (e.code === 'KeyJ') tapS();
  });
  function touch() {
    const T = document.getElementById('touch'); if (!T || !COARSE || !SETS) return;
    const q = document.createElement('div'); q.className = 'tem';
    for (const a of [['emote', '몸짓', 'em_hi'], ['spray', '벽 그림', 'sp_ring']]) { const b = document.createElement('button'); b.type = 'button'; b.dataset.wheel = a[0]; b.innerHTML = G.icon(a[2]); b.appendChild(document.createTextNode(a[1])); q.appendChild(b); }
    T.appendChild(q);
  }
})();
