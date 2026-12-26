/* 잿빛 고리 · xrwheel — 손에 뜨는 고르기 바퀴. 총 든 손 B를 누르고 있으면 무기·투척물·회복, 지도 든 손 Y를 누르고 있으면 분대에 알리기와 몸짓.
   누른 손의 스틱을 밀거나 손을 그쪽으로 옮겨 고르고, 단추를 놓으면 정해진다. 짧게 누르면 예전 그대로(B 다음 무기, Y는 손목판을 보고 있으면 쪽 넘기기·아니면 핑) */
(function () {
  'use strict';
  const G = window.G, P = G.player, U = G.XU, C = U.C, K = U.K, SZ = 768, RAD = SZ / 2, IN = 0.37;
  const HOLD = 0.2;
  let sheet, tex, g, wedge, on = null, F = U.F(), drawn = '';
  const loc = new THREE.Vector3(), w0 = new THREE.Vector3(), v = new THREE.Vector3(), start = new THREE.Vector3();

  /* ── 목록 ── */
  const tab = U.tab;
  function kit() {
    const L = [], have = (id) => P.weapons.indexOf(id) >= 0;
    const gun = (id, no) => {
      if (!id || !have(id)) return { id: 'e' + no, name: '빈칸', ic: 'v_minus', n: '', off: true, grp: 0 };
      const W = G.WEAPONS[id], m = W.slot === 'melee', cur = P.weapons[P.cur] === id;
      return { id: id, name: W.name, ic: id, n: m ? '' : (P.mags[id] || 0) + ' / ' + (P.pool ? P.pool[W.ammo] | 0 : P.ammo), sub: cur ? '들고 있음' : '꺼내 들기', on: cur, grp: 0, act: () => { const i = P.weapons.indexOf(id); if (i >= 0 && i !== P.cur) G.setWeapon(i); } };
    };
    if (G.slotWeapon) for (let n = 1; n <= 4; n++) L.push(gun(G.slotWeapon(n), n)); else P.weapons.slice(0, 5).forEach((id, i) => L.push(gun(id, i)));
    const cw = G.WEAPONS[P.weapons[P.cur]];
    if (G.nextMode && cw && cw.modes && cw.modes.length > 1) L.push({ id: 'mode', name: '발사 방식', ic: 'v_mode', n: '', sub: '바꾸기', grp: 0, act: () => G.nextMode() });
    if (G.nextZero && cw && G.zeroable(P.weapons[P.cur])) L.push({ id: 'zero', name: '영점', ic: 'v_go', n: G.zeroOf(P.weapons[P.cur]) + ' m', sub: '바꾸기', grp: 0, act: () => G.nextZero(1) });
    for (const r of tab.kinds()) { const n = P[r[2]] || 0; L.push({ id: r[0], name: r[1], ic: r[0], n: n + '개', sub: n ? '가슴께에서 그립으로 꺼냄' : '없음', off: !n, on: n > 0 && P.throwKind === r[0], grp: 1, act: () => { P.throwKind = r[0]; if (G.vrTip) G.vrTip('throw', '가슴께에서 그립을 쥐고 던지며 놓기', 'L', 4); } }); }
    if (G.toolList) for (const t of G.toolList()) if (t.use) L.push({ id: t.id, name: t.name, ic: t.id, n: t.n + '개', sub: '쓰기', grp: 2, act: () => G.useTool(t.id) });      // 도구(cans.js)
    for (const r of tab.HEALS) { const n = P[r[2]] || 0, H = G.HEAL && G.HEAL[r[0]]; L.push({ id: r[0], name: r[1], ic: r[0], n: n + '개', sub: n ? (H ? H.t + '초 동안 쓰기' : '쓰기') : '없음', off: !n, on: P.healT > 0 && P.healKind === r[0], grp: 2, act: () => { if (G.healUse) G.healUse(r[0]); else G.useMed(); } }); }
    return L;
  }
  /* 분대에 알리기: 있는 기능에 맞춰 넘긴다. go 이리로, foe 적, loot 물자, help 도와줘, thanks 고마워, pin 지도 핀 */
  const SAY = { help: '도와줘', thanks: '고마워' };
  let sayT = -9;
  function order(kind) {
    if (kind === 'pin') { G.getAim(v, w0); const h = G.hitscan(v.x, v.y, v.z, w0.x, w0.y, w0.z, 900, null); if (h.t < 900 && G.setPin) G.setPin(v.x + w0.x * h.t, v.z + w0.z * h.t); return; }
    if (G.quickPing) { G.quickPing(kind); return; }
    if (SAY[kind] && G.sqPing.length < 1) { if (G.now - sayT < 1 || !G.sq.on) return; sayT = G.now; G.feed('나 · ' + SAY[kind], 'pick'); if (G.net.inGame && G.net.inGame()) G.net.send({ t: 'say', k: kind }); return; }
    G.sqPing(kind);
  }
  U.orders = function () {
    if (G.PING) return [['foe', '적 발견', 'v_warn'], ['go', '이리로', 'v_go'], ['follow', '따라와', 'v_run'], ['atk', '저기를 공격', 'v_kill'], ['hold', '여기를 지켜', 'v_shield'], ['loot', '물자 있음', 'v_crate'], ['ammo', '탄약 필요', 'ammo'], ['med', '치료 필요', 'med'], ['help', '도와줘', 'v_help'], ['thanks', '고마워', 'v_say']]
      .filter((a) => G.PING[a[0]]).map((a) => ({ id: a[0], name: a[1], ic: a[2], n: '', sub: G.PING[a[0]].aim ? '총이 가리키는 곳' : '분대에 알림', grp: 0, act: () => order(a[0]) })).concat([{ id: 'pin', name: '지도 핀', ic: 'v_pin', n: '', sub: '총이 가리키는 곳', grp: 0, act: () => order('pin') }]);
    const L = [['foe', '적 발견', 'v_warn'], ['go', '이리로 모여', 'v_go'], ['loot', '물자 있음', 'v_crate'], ['help', '도와줘', 'v_help'], ['pin', '지도 핀', 'v_pin'], ['thanks', '고마워', 'v_say']];
    return L.map((a) => ({ id: a[0], name: a[1], ic: a[2], n: '', sub: a[0] === 'help' || a[0] === 'thanks' ? '분대에 알림' : '총이 가리키는 곳', grp: 0, act: () => order(a[0]) }));
  };
  function talk() {
    let L = U.orders();
    if (!G.sq.on && G.state === 'play') L = L.filter((q) => q.id === 'pin');
    if (G.wheelMore) G.wheelMore(L); else if (G.emote) { const E = G.EMOTES || [['wave', '손 흔들기'], ['cheer', '환호'], ['sit', '앉기'], ['point', '가리키기']]; for (const e of E.slice(0, 5)) { const k = Array.isArray(e) ? e[0] : e.id || e, nm = Array.isArray(e) ? e[1] : e.name || k; L.push({ id: 'em' + k, name: nm, ic: 'v_hand', n: '', sub: '몸짓', grp: 1, act: () => G.emote(k) }); } }
    return L;
  }

  /* ── 그리기 ── 목록이 달라졌을 때만 캔버스를 다시 그린다. 고른 칸과 가운데 글은 따로 얹는다 */
  const sec = (n) => 6.28319 / n, ang = (i, n) => i * sec(n);                 // 0번이 위, 시계 방향
  function paint(L) {
    const sig = L.map((q) => q.id + q.name + q.n + (q.off ? 'x' : '') + (q.on ? 'o' : '')).join('|');
    if (sig === drawn) return;
    drawn = sig;
    const n = L.length, s = sec(n);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, SZ, SZ); g.translate(RAD, RAD);
    L.forEach((q, i) => {
      const a = ang(i, n) - Math.PI / 2, gp = (j) => L[(j + n) % n].grp !== q.grp ? 0.035 : 0.009, a0 = a - s / 2 + gp(i - 1), a1 = a + s / 2 - gp(i + 1), r = RAD * 0.715, x = Math.cos(a) * r, y = Math.sin(a) * r;
      g.beginPath(); g.arc(0, 0, RAD - 4, a0, a1); g.arc(0, 0, RAD * IN, a1, a0, true); g.closePath(); g.fillStyle = 'rgba(15,20,23,0.93)'; g.fill(); g.lineWidth = q.on ? 7 : 2.5; g.strokeStyle = q.on ? C.paper : C.line; g.stroke();
      g.globalAlpha = q.off ? 0.36 : 1;
      const z = Math.min(76, s * r * 0.5);
      if (G.WEAPONS[q.ic]) { const w = Math.min(156, s * r * 0.84); U.gun(g, q.ic, x - w / 2, y - 22 - w * 0.17, w); } else U.ic(g, q.ic, x, y - 24, z, C.paper);
      U.tx(g, q.name, x, y + 32, 25, { w: 800, a: 'center', m: s * r * 0.96 }); if (q.n) U.tx(g, q.n, x, y + 62, 24, { w: 700, a: 'center', c: C.amber, m: s * r * 0.9 });
      g.globalAlpha = 1;
    });
    g.beginPath(); g.arc(0, 0, RAD * IN - 12, 0, 6.2832); g.fillStyle = 'rgba(15,20,23,0.95)'; g.fill(); g.lineWidth = 3; g.strokeStyle = C.line; g.stroke();
    tex.needsUpdate = true;
  }
  const wedges = {};
  function sector(n) {
    if (wedges[n]) return wedges[n];
    const pos = [], s = sec(n), N = 14, r0 = IN, r1 = 1;
    for (let i = 0; i < N; i++) { const a = -s / 2 + (s * i) / N, b = a + s / N, p = (q, r) => [Math.sin(q) * r, Math.cos(q) * r, 0]; pos.push(...p(a, r0), ...p(b, r1), ...p(a, r1), ...p(a, r0), ...p(b, r0), ...p(b, r1)); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return (wedges[n] = q);
  }

  /* ── 열고 닫기 ── o: { hand 'R'|'L', key 이 단추를 놓으면 정해진다(없으면 방아쇠로 정한다) } */
  function open(list, onPick, o) {
    if (!list || !list.length || !G.inVR) return false;
    o = o || {};
    const h = o.hand || 'R', q = U.ptr[h];
    if (!q.c) return false;
    /* 손이 있는 쪽으로, 보는 쪽에 조금 당겨서, 눈에서 62 cm: 바퀴가 통째로 보인다 */
    const c = q.pos; w0.set(P.fx, P.fy || 0, P.fz); G.camera.getWorldDirection(w0); v.set(c.x - P.hx, c.y - P.hy + 0.06, c.z - P.hz).normalize().multiplyScalar(0.5).addScaledVector(w0, 0.5).normalize().multiplyScalar(0.62); v.x += P.hx; v.y += P.hy; v.z += P.hz; G.rig.updateMatrixWorld(true); loc.copy(v); G.rig.worldToLocal(loc);
    start.copy(q.pos); G.rig.worldToLocal(start);
    on = { L: list, pick: onPick, hand: h, key: o.key || '', sel: -1, t: G.now, k: 0 };
    paint(list); wedge.geometry = sector(list.length); wedge.visible = false; sheet.visible = true;
    U.quiet = true; U.setBusy(h, 'wheel'); G.haptic(U.hk(h), 0.6, 35); U.snd('open');
    return true;
  }
  function close(go) {
    if (!on) return;
    const O = on, q = O.L[O.sel];
    on = null; sheet.visible = wedge.visible = false; U.quiet = false; U.setBusy(O.hand, '');
    if (go && q && !q.off) { G.haptic(U.hk(O.hand), 0.9, 50); U.snd('click'); if (O.pick) O.pick(q, O.sel); if (q.act) q.act(q); G.emit('vrwheel', q.id); } else U.snd('close');
  }
  G.vrWheel = { open: open, close: close, state: () => on };

  /* ── 단추 ── */
  const T = { b: { t: 0, on: false, o: false }, rs: { t: 0, on: false, o: false }, y: { t: 0, on: false, o: false } };
  const live = () => (G.state === 'play' || G.state === 'room') && P.alive && !G.paused;
  function key(k, hand, dt, I, short, list) {
    const q = T[k];
    if (I.hit(k) && !I.use[k] && live() && !on) { q.on = true; q.t = 0; q.o = false; }
    if (!q.on) return;
    I.use[k] = true;
    if (I.now[k]) { q.t += dt; if (!q.o && q.t > HOLD && !on) { q.o = true; if (live() && !(P.down && hand === 'R')) open(list(), null, { hand: hand, key: k }); } return; }
    q.on = false;
    if (!q.o && live()) short();
  }
  function take(dt, I) {
    const wk = U.keyOf ? U.keyOf('swap') : 'b';             // 단추 배치가 바뀌면(점프 단추 배치) 바퀴도 '무기 바꾸기' 단추를 따라간다
    if (wk !== 'rs' || (!P.vehicle && !P.ride)) key(wk, 'R', dt, I, () => { if (!P.down && !P.ride) G.swapWeapon(); }, kit);
    key('y', 'L', dt, I, () => { if (tab.see) tab.next(); else if (G.sq.on || G.state === 'room') { if (!G.sqPing()) tab.next(); } else tab.next(); }, talk);
    if (I.hit('y') && G.state === 'title') { I.use.y = true; tab.next(); }
    if (!on) return;
    const R = on.hand === 'R', sx = R ? I.rx : I.lx, sy = R ? I.ry : I.ly, q = U.ptr[on.hand], n = on.L.length;
    I.use[R ? 'rstick' : 'lstick'] = true; I.use[R ? 'rt' : 'lt'] = true;
    let a = NaN;
    if (Math.hypot(sx, sy) > 0.45) a = Math.atan2(sx, -sy);
    else {                                                     // 스틱을 쓰지 않으면 손을 옮긴 쪽
      v.copy(q.pos); G.rig.worldToLocal(v).sub(start).applyQuaternion(G.rig.quaternion);
      const m = Math.hypot(F[3], F[4], F[5]) || 1, x = (v.x * F[3] + v.y * F[4] + v.z * F[5]) / m, y = (v.x * F[6] + v.y * F[7] + v.z * F[8]) / m;
      if (Math.hypot(x, y) > 0.04) a = Math.atan2(x, y);
    }
    if (a === a) {
      const i = ((Math.round(a / sec(n)) % n) + n) % n;
      if (i !== on.sel) { on.sel = i; on.k = 0; G.haptic(U.hk(on.hand), on.L[i].off ? 0.15 : 0.4, 14); U.snd('hover'); }
    }
    if (!P.alive || (G.state !== 'play' && G.state !== 'room')) { close(false); return; }
    if (R ? I.hit('a') : I.hit('x')) { I.use[R ? 'a' : 'x'] = true; close(false); return; }      // A(X)로 그만둔다
    if (on.key ? !I.now[on.key] : I.hit(R ? 'rt' : 'lt')) close(true);
  }

  G.initXRWheel = function () {
    sheet = G.sheet(SZ, SZ, 2, 2); g = sheet.userData.g; tex = sheet.userData.tex;
    sheet.material.depthTest = false; sheet.renderOrder = 45.7; sheet.visible = false; sheet.frustumCulled = false; sheet.name = 'vr-wheel'; G.scene.add(sheet);
    wedge = new THREE.Mesh(sector(8), new THREE.MeshBasicMaterial({ color: 0xf2542d, transparent: true, opacity: 0.94, depthTest: false, fog: false, toneMapped: false, side: THREE.DoubleSide }));
    wedge.renderOrder = 45.8; wedge.visible = false; wedge.frustumCulled = false; G.scene.add(wedge);
    U.takes.push(take);
    G.on('xr', () => close(false)); G.on('match', () => close(false)); G.on('over', () => close(false));
  };
  U.ticks.push(function (dt) {
    if (!on) return;
    v.copy(loc); G.rig.updateMatrixWorld(true); G.rig.localToWorld(v);
    const d = U.face(F, v.x, v.y, v.z), pop = Math.min(1, (G.now - on.t) * 9), R = 17.5 * (0.8 + 0.2 * pop), s = Math.hypot(F[3], F[4], F[5]);
    if (!d) return;
    sheet.position.copy(v); sheet.up.set(0, 1, 0); sheet.lookAt(P.hx, P.hy, P.hz); sheet.scale.setScalar(R * s); sheet.material.opacity = pop;
    const q = on.L[on.sel], n = on.L.length, B = U.Bo;
    wedge.visible = !!q && !q.off;
    if (!q) { U.say(B, F, 0, 0.7, 1.15, '스틱이나 손을', K.paper, pop, 0.5, 's'); U.say(B, F, 0, -0.9, 1.15, '그쪽으로', K.paper, pop, 0.5, 's'); return; }
    on.k += (1 - on.k) * (1 - Math.exp(-20 * dt));
    const a = ang(on.sel, n), r = 0.715 * R;
    if (wedge.visible) {
      wedge.position.copy(v); wedge.quaternion.copy(sheet.quaternion); wedge.rotateZ(-a); wedge.scale.setScalar(R * s * (1 + 0.03 * on.k));
      if (G.WEAPONS[q.ic]) { const w = Math.min(7.1, sec(n) * r * 0.84) * (1 + 0.1 * on.k); B.q(F, Math.sin(a) * r, Math.cos(a) * r + 1, w, w / 3, U.side3(q.ic), K.white, 1, 0); }
      else B.q(F, Math.sin(a) * r, Math.cos(a) * r + 1, 3.4 + 0.5 * on.k, 3.4 + 0.5 * on.k, U.icon(q.ic), K.white, 1, 0);
      U.say(B, F, Math.sin(a) * r, Math.cos(a) * r - 1.7, 1.1, q.name, K.white, 1, 0.5, 's');
    }
    U.say(B, F, 0, 2, 1.55, q.name, q.off ? K.dim : K.white, 1, 0.5, 'm');
    if (q.n) U.say(B, F, 0, -0.1, 1.5, q.n, K.amber, 1, 0.5, 'm');
    if (q.sub) U.say(B, F, 0, q.n ? -2.2 : -0.4, 0.95, q.sub, K.paper, 1, 0.5, 's');
  });
})();
