/* 잿빛 고리 · cans — 도구: 연료통, 방탄 수선 꾸러미, 소리 미끼와 이것들을 쓰는 얼개(신호총은 flare.js, 금고 열쇠는 vault.js가 같은 얼개에 더한다).
   도구 키(U)를 짧게 누르면 지금 가장 알맞은 것을 쓰고, 누르고 있으면 돌림판에서 고른다. VR에서는 물건 판, 배낭 화면에서는 '쓰기'.
   시간이 걸리는 일(G.startWork)은 그 자리에 서 있어야 이어진다: 쏘거나, 맞거나, 멀어지면 멎는다 (items.js, vehicle2.js 다음에 읽는다) */
(function () {
  'use strict';
  const G = window.G, P = G.player, RED = 0xb5382e, OL = 0x4c5a38, OLD = 0x39452b, K = 0x1b1d1f, ST = 0x9aa0a3, WH = 0xe9e6dc, TAN = 0x9c8458, TAD = 0x6f5d3c, AMB = 0xffc83d;
  const busy = () => G.state !== 'play' || !P.alive || P.down;
  const pan = (x, z) => G.panTo(x, z), far = (x, z) => Math.hypot(x - P.hx, z - P.hz);

  /* ── 모양 ── */
  G.addLoot('can', { name: '연료통', color: 0xd86a3a, cvd: 0xffd23f, per: 9, tip: '차 곁에서 쓰면 연료가 40% 찬다', v: 0.6, table: 0, k: 1.05, beam: [2.2, 0.55, 60], stock: ['cans', 1], cap: 2, parts: [
    ['by', RED, 0, 0, 0, 0.34, 0.4, 0.15], ['box', 0x8f2b23, 0, 0, 0.077, 0.26, 0.03, 0.006, 0, 0, 0.95], ['box', 0x8f2b23, 0, 0, 0.077, 0.26, 0.03, 0.006, 0, 0, -0.95], ['box', 0x8f2b23, 0, 0, -0.077, 0.26, 0.03, 0.006, 0, 0, 0.95], ['box', 0x8f2b23, 0, 0, -0.077, 0.26, 0.03, 0.006, 0, 0, -0.95],
    ['box', RED, -0.02, 0.255, 0, 0.2, 0.022, 0.03], ['box', RED, -0.11, 0.225, 0, 0.022, 0.06, 0.03], ['box', RED, 0.07, 0.225, 0, 0.022, 0.06, 0.03], ['cyl', K, 0.13, 0.235, 0, 0.034, 0.07, 0.034, 0, 0, -0.5], ['box', WH, 0, 0.12, 0.078, 0.16, 0.07, 0.004]] });
  G.addLoot('patch', { name: '방탄 수선 꾸러미', color: 0x8fb4c8, cvd: 0x4d9cff, per: 17, tip: '닳은 조끼와 방탄모를 되살린다', v: 0.7, table: 0.75, k: 1.4, lie: 'back', beam: [3, 0.45, 60], stock: ['patches', 1], cap: 3, side: 'bandage', parts: [
    ['bz', TAN, 0, 0, 0, 0.24, 0.17, 0.05], ['box', TAD, 0, 0.055, 0.027, 0.24, 0.05, 0.01], ['box', K, 0, 0.03, 0.034, 0.05, 0.022, 0.008], ['box', 0x3c464a, -0.052, -0.035, 0.034, 0.09, 0.07, 0.016], ['box', ST, 0.05, -0.028, 0.032, 0.014, 0.09, 0.012], ['cyl', ST, 0.082, -0.03, 0.034, 0.014, 0.08, 0.014], ['cyl', RED, 0.082, -0.075, 0.034, 0.016, 0.03, 0.016]] });
  G.addLoot('decoy', { name: '소리 미끼', color: 0xe0b23c, cvd: 0xb8922a, per: 15, tip: '던지면 총성을 흉내 내 봇과 사람을 꾄다', v: 0.5, table: 0.6, k: 1.5, beam: [2, 0.5, 45], stock: ['decoys', 1], cap: 3, parts: [
    ['cyl', K, 0, 0, 0, 0.055, 0.1, 0.055], ['cyl', AMB, 0, 0.018, 0, 0.057, 0.016, 0.057], ['cyl', AMB, 0, -0.024, 0, 0.057, 0.016, 0.057], ['dome', 0x3a3d40, 0, 0.05, 0, 0.05, 0.034, 0.05], ['bone', ST, 0.02, 0.06, 0, 0.045, 0.15, 0, 0.004], ['sph', RED, 0.046, 0.153, 0, 0.009, 0.009, 0.009], ['box', ST, -0.056, 0, 0, 0.012, 0.05, 0.04],
    ['cyl', 0x5a6062, 0, -0.056, 0, 0.062, 0.016, 0.062]] });

  /* ── 얼개 ── G.TOOLS: { id, prop, name, sub(), no() 지금 못 쓰는 까닭(쓸 수 있으면 ''), run() 쓴다 } */
  const TOOLS = (G.TOOLS = []), has = (t) => (P[t.prop] | 0) > 0;
  G.addTool = function (t) { TOOLS.push(t); };
  const toolOf = (id) => TOOLS.find((t) => t.id === id);
  /* 배낭·VR 판이 보여 줄 목록: 가진 것만 */
  G.toolList = function () { const L = []; for (const t of TOOLS) if (has(t)) L.push({ id: t.id, name: t.name, n: P[t.prop], max: G.CAP[t.id], sub: t.sub(), use: !!t.run }); return L; };
  G.toolSig = () => { let s = ''; for (const t of TOOLS) s += (P[t.prop] | 0) + ','; return s + (G.work ? G.work.id : ''); };
  Object.defineProperty(G, 'toolRows', { get: () => TOOLS.map((t) => [t.id, t.name, t.prop]) });
  /* 도구를 쓴다. 돌려주는 값: 못 쓰면 그 까닭, 쓰기 시작했으면 빈 글 */
  G.useTool = function (id) {
    const t = toolOf(id);
    let no = '';
    if (!t || busy()) return '지금은 쓸 수 없다';
    if (G.work && G.work.id === id) { G.stopWork(); return ''; }  // 한 번 더 누르면 그만둔다
    if (!has(t)) no = t.name + '이(가) 없다'; else if (!t.run) no = t.sub(); else no = t.no();
    if (no) { G.feed(no, 'info'); return no; }
    G.stopWork();
    G.toolKind = id; t.run();
    return '';
  };
  /* 짧게 눌렀을 때: 곁의 일(연료·금고) → 마지막에 고른 것 → 수선. 신호총처럼 하나뿐인 것은 골라서 쓸 때만 나간다 */
  G.toolTap = function () {
    if (busy()) return;
    if (G.work) { G.stopWork(); return; }
    const can = toolOf('can'), last = toolOf(G.toolKind), fix = toolOf('patch');
    if (has(can) && !can.no()) { G.useTool('can'); return; }
    if (last && last.quick && has(last) && !last.no()) { G.useTool(last.id); return; }
    if (has(fix) && !fix.no()) { G.useTool('patch'); return; }
    const any = TOOLS.some((t) => has(t) && t.run);
    G.feed(any ? '도구 키를 누르고 있으면 고른다' : '쓸 수 있는 도구가 없다', 'info');
  };
  /* 시간이 걸리는 일 { id, name, T 초, icon, keep() 이어도 되는가, step(dt, w), done(), stop() } */
  G.work = null;
  G.startWork = function (w) {
    G.stopWork();
    if (G.healStop) G.healStop();
    w.t = 0; w.x = P.hx; w.z = P.hz; w.hp = P.hp + P.armor + P.helm; w.cur = P.cur;
    G.work = w;
  };
  G.stopWork = function () { const w = G.work; G.work = null; if (w && w.stop) w.stop(); };
  let sndT = 0;
  G.on('tick', (dt) => {
    const w = G.work;
    if (!w) return;
    const hp = P.hp + P.armor + P.helm;
    if (busy() || P.vehicle || P.trig || P.healT > 0 || hp < w.hp - 0.5 || P.cur !== w.cur || Math.hypot(P.hx - w.x, P.hz - w.z) > (w.r || 1.1) || (w.keep && !w.keep())) { G.stopWork(); if (!busy() && !w.quiet) G.feed(w.name + ' 멈춤', 'info'); return; }
    w.hp = hp; w.t += dt;
    if (w.step) w.step(dt, w);
    if ((sndT -= dt) <= 0 && w.snd) { sndT = 0.9; w.snd(); }
    if (w.t >= w.T) { G.work = null; w.done(); }
  });
  for (const e of ['title', 'over', 'match']) G.on(e, () => { G.work = null; G.toolKind = ''; });

  /* ── 연료통 ── 곁의 차에 0.4만큼 채운다 */
  const thirsty = () => { const v = !P.vehicle && G.nearVehicle ? G.nearVehicle() : null; return v && G.addFuel && v.fuel !== undefined && v.fuel < 0.95 ? v : null; };
  G.addTool({ id: 'can', prop: 'cans', name: '연료통', sub: () => '곁의 차에 연료를 넣는다 · 3초', no: () => (thirsty() ? '' : G.nearVehicle && G.nearVehicle() ? '연료가 가득하다' : '차 곁에 서야 한다'), run: () => {
    const v = thirsty();
    G.startWork({ id: 'can', name: '연료 넣기', T: 3, keep: () => !v.dead && !v.driver && Math.hypot(v.x - P.hx, v.z - P.hz) < v.K.half + 2.2, snd: () => G.audio.play('swim', 0.16, 5, 24, 1, 0, 4, 'can', 1), done: () => {
      if (!G.addFuel(v, 0.4)) return;
      P.cans--; G.feed('연료 +40% · 지금 ' + Math.round(v.fuel * 100) + '%', 'pick'); G.audio.reloadPart('smg', 'in');
      tell({ t: 'fuel', i: v.id, k: 0.4 });
    } });
  } });

  /* ── 방탄 수선 ── 입고 있는 조끼와 방탄모를 단계마다 정해진 내구도의 절반만큼 되살린다(가득까지). 깨져 없어진 것은 못 고친다 */
  const worn = (lv, hp, k) => (P[lv] && P[hp] > 0 ? G.ARMOR[k][P[lv]].hp - P[hp] : 0);
  G.addTool({ id: 'patch', prop: 'patches', name: '방탄 수선 꾸러미', short: '방탄 수선', sub: () => '조끼와 방탄모의 내구도를 절반 되살린다 · 4.5초', no: () => (!(P.vestLv && P.armor > 0) && !(P.helmLv && P.helm > 0) ? '고칠 방탄구가 없다' : worn('vestLv', 'armor', 'vest') < 3 && worn('helmLv', 'helm', 'helm') < 3 ? '방탄구가 멀쩡하다' : ''), run: () => {
    G.startWork({ id: 'patch', name: '방탄 수선', T: 4.5, r: 2.2, snd: () => G.audio.play('p.med', 0.2, 5, 20, 1, 0, 4, 'fix', 1), done: () => {
      P.patches--;
      const a = P.armor, h = P.helm;
      if (P.vestLv && P.armor > 0) { const m = G.ARMOR.vest[P.vestLv].hp; P.armor = Math.min(m, P.armor + m * 0.5); }
      if (P.helmLv && P.helm > 0) { const m = G.ARMOR.helm[P.helmLv].hp; P.helm = Math.min(m, P.helm + m * 0.5); }
      G.feed('방탄 수선' + (P.armor > a ? ' · 조끼 +' + Math.round(P.armor - a) : '') + (P.helm > h ? ' · 방탄모 +' + Math.round(P.helm - h) : ''), 'pick'); G.audio.pickup('armor');
    } });
  } });

  /* ── 소리 미끼 ── 던져 두면 1.5초 뒤부터 열두 초 동안 총성을 흉내 낸다: 봇이 살피러 오고, 다른 사람의 지도에도 총성으로 찍힌다 */
  const D = [], SND = ['rifle', 'smg', 'burst'];
  function mesh(d) {
    if (d.m) return d.m;
    const g = G.lootDraw ? G.lootDraw.shape('decoy').geo : new THREE.BoxGeometry(0.1, 0.12, 0.1);
    d.m = new THREE.Mesh(g, G.cloudify(new THREE.MeshLambertMaterial({ vertexColors: !!G.lootDraw }))); d.m.scale.setScalar(1.3); d.m.visible = false; G.scene.add(d.m);
    return d.m;
  }
  /* seed로 총의 종류와 박자를 정하므로 누구에게나 같은 소리가 난다 */
  G.dropDecoy = function (x, y, z, vx, vy, vz, seed, who) {
    let d = D.find((q) => !q.on);
    if (!d) { if (D.length >= 6) return null; D.push((d = { on: false, m: null, r: null })); }
    Object.assign(d, { on: true, x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, t: 0, rest: false, r: G.mulberry(seed), who: who || null, next: 1.5, left: 0, w: SND[(seed >>> 3) % 3], b: 0 });
    mesh(d).visible = true;
    return d;
  };
  G.addTool({ id: 'decoy', prop: 'decoys', name: '소리 미끼', quick: true, sub: () => '던진 곳에서 총성을 흉내 내 봇과 사람을 꾄다 · 12초', no: () => (P.vehicle ? '차에서는 못 던진다' : ''), run: () => {
    const o = new THREE.Vector3(), d = new THREE.Vector3(), seed = (Math.random() * 1e9) | 0, v = 15;
    G.getAim(o, d); P.decoys--;
    const a = [o.x + d.x * 0.5, o.y + d.y * 0.5 - 0.1, o.z + d.z * 0.5, d.x * v, d.y * v + 3.2, d.z * v].map((q) => Math.round(q * 100) / 100);
    G.dropDecoy(a[0], a[1], a[2], a[3], a[4], a[5], seed, P); G.audio.throwIt();
    tell({ t: 'decoy', a: a, s: seed });
  } });
  G.on('tick', (dt) => {
    for (const d of D) {
      if (!d.on) continue;
      d.t += dt;
      if (!d.rest) {                                             // 날아가다 벽에 맞으면 튀고, 바닥에서 멎는다
        d.vy -= 13 * dt;
        const nx = d.x + d.vx * dt, nz = d.z + d.vz * dt, l = Math.hypot(d.vx, d.vz) * dt;
        if (l > 1e-4 && G.rayBoxes(d.x, d.y, d.z, d.vx * dt / l + 1e-5, 1e-5, d.vz * dt / l + 1e-5, l + 0.08) < l + 0.08) { d.vx *= -0.3; d.vz *= -0.3; } else { d.x = nx; d.z = nz; }
        const g = G.standAt(d.x, d.z, d.y), y = d.y + d.vy * dt;
        if (y <= g + 0.07) { d.y = g + 0.07; if (d.vy < -2.5) { d.vy *= -0.32; d.vx *= 0.5; d.vz *= 0.5; G.audio.clink(far(d.x, d.z), pan(d.x, d.z)); } else { d.rest = true; } } else d.y = y;
        d.m.rotation.set(d.t * 7, d.t * 3, 0); if (d.rest) d.m.rotation.set(0, d.t, 0);
      }
      d.m.position.set(d.x, d.y + (d.rest ? 0.01 : 0), d.z);
      if (d.rest && d.t > d.next && d.t < 13.5) {
        if (d.left <= 0) d.left = 2 + ((d.r() * 5) | 0);
        d.left--; d.next = d.t + (d.left > 0 ? 0.1 + d.r() * 0.03 : 0.7 + d.r() * 1.7);
        G.audio.shot(d.w, far(d.x, d.z), pan(d.x, d.z));
        G.pings.push({ x: d.x, z: d.z, t: G.now, m: !!(d.who && (d.who === P || G.mate(d.who, P))), q: 1 });
        if (d.left <= 0 && !G.puppet()) { if (G.BA && G.BA.noise) G.BA.noise(d.x, d.z, 110, d.who); if (G.lure && d.b++ < 1) G.lure(d.x, d.z, 85, 0.45, 18, d.who); }
      }
      if (d.t > 14.5) { d.on = false; d.m.visible = false; }
    }
  });
  G.on('match', () => { for (const d of D) { d.on = false; if (d.m) d.m.visible = false; } });

  /* ── 여럿이 할 때 ── */
  const tell = (m) => { if (G.net && G.net.inGame && G.net.inGame()) G.net.send(m); };
  const num = (v, m) => typeof v === 'number' && v - v === 0 && Math.abs(v) <= m;
  G.on('init', () => {
    const H = G.net && G.net.handlers;
    if (!H) return;
    if (G.netType) { G.netType('decoy', { a: 'a:6', s: 'i:0:1000000000' }); G.netType('fuel', { i: 'n', k: 'n:0:1' }); }
    H.decoy = (d, p) => { if (p && G.now - (p.decoyT || -99) < 0.6) return; if (p) p.decoyT = G.now; if (G.net.inMatch && Array.isArray(d.a) && d.a.length === 6 && d.a.every((v, i) => num(v, i === 1 ? 600 : i > 2 ? 30 : 3000)) && num(d.s, 2e9)) G.dropDecoy(d.a[0], d.a[1], d.a[2], d.a[3], d.a[4], d.a[5], d.s | 0, p || null); };
    H.fuel = (d) => { if (!G.net.inMatch && !G.net.isHost) return; const v = G.vehicles && G.vehicles.find((q) => q.id === d.i); if (v && num(d.k, 1) && d.k > 0 && G.addFuel) G.addFuel(v, d.k); };
    if (G.PICS) Object.assign(G.PICS, {
      can: { f: 'M4 7H15L19 11V21.5H4ZM6 2.5H13V6H11.4V4H7.6V6H6ZM15 3.4 17.4 2.4 19 6 16.6 7ZM7 10.4 9.8 14.2 7 18H9L11 15.4 13 18H15L12.2 14.2 15 10.4H13L11 13 9 10.4Z' },
      patch: { f: 'M12 1.8 20 4.6V11Q20 17.4 12 21.8 4 17.4 4 11V4.6ZM8 9.2V13H10.4V15.4H13.6V13H16V9.2H13.6V6.8H10.4V9.2Z', s: '' },
      decoy: { f: 'M4 10H10L14.4 6V18L10 14H4ZM5 15.6H8.4V20.4H5Z', s: 'M16.8 9Q18.4 12 16.8 15M19.4 6.6Q22.4 12 19.4 17.4' }
    });
  });

  /* ── 도구 키 ── 돌림판(wheel.js)이 도구 칸을 받아 주면 맡기고, 아니면 여기서 짧게 누르기만 받는다 */
  const entries = () => TOOLS.filter((t) => t.run && (has(t) || t.show)).map((t) => ({ id: t.id, name: t.short || t.name, icon: t.id, n: () => P[t.prop] | 0, ok: () => has(t) && !!t.run && !t.no(), sub: () => t.sub(), run: () => G.useTool(t.id) }));
  for (const t of TOOLS) t.show = true;
  G.on('init', () => {
    if (G.KEY && G.KEY.tool === undefined) G.KEY.tool = 'KeyU';
    if (G.WHEELS) { G.WHEELS.tool = { key: 'tool', title: '도구', done: '놓으면 쓴다', list: entries, tap: () => G.toolTap(), can: () => !P.down && !P.vehicle && G.state === 'play' }; return; }
    window.addEventListener('keydown', (e) => { const t = e.target; if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.code !== ((G.KEY && G.KEY.tool) || 'KeyU') || (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) || G.invOpen || G.paused) return; G.toolTap(); });
  });
  /* 화면 아래의 한 줄 안내: 연료가 모자란 차 곁, 방탄이 절반 넘게 닳았을 때(맞은 지 6초가 지나면) */
  let hurtT = -99, hintT = 0, hintS = '';
  G.on('hurt', () => { hurtT = G.now; });
  if (G.filter) G.filter('hint', (t) => {
    if (t || G.inVR || busy() || G.work || !(P.cans > 0 || P.patches > 0)) return t;
    if (G.now - hintT > 0.5 || G.now < hintT) {                  // 글은 0.5초에 한 번만 만든다
      hintT = G.now; hintS = '';
      const v = P.cans > 0 ? thirsty() : null, K2 = G.HUDK && G.HUDK.COARSE ? '도구 단추' : (G.keyName ? G.keyName('tool') : 'U');
      if (v && v.fuel < 0.6) hintS = K2 + ' · 연료통으로 채운다 (지금 ' + Math.round(v.fuel * 100) + '%)';
      else if (P.patches > 0 && !P.vehicle && G.now - hurtT > 6 && worn('vestLv', 'armor', 'vest') + worn('helmLv', 'helm', 'helm') > 40) hintS = K2 + ' · 닳은 방탄을 수선한다 (4.5초)';
    }
    return hintS || t;
  });
})();
