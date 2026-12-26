/* 개발용(page.html에 넣지 않는다): 멀티플레이 시험대.
   한 탭에서 여럿: 같은 서버의 가벼운 주소(예: /style.css#mute)를 열고 이 파일을 넣은 뒤
     await bench(2)            게임 화면 둘을 띄워 서버에 붙인다(진짜 시간으로 돈다. 창이 가려져 있어도 돈다)
     await deploy({squad})     모두 대기실에 모여 출격하고 땅에 내려선다
     await run(초)             그만큼 돌린다 / cmp(a, b) 두 세계를 견준다 / put(i, x, z) i번 사람을 옮긴다 / kill(i), hide(i), show(i), cut(i), reload(i)
   두 탭에서: 게임을 켠 두 탭 모두에 이 파일을 넣고 한쪽에서 await netCompare() */
(function () {
  'use strict';
  const r1 = (v) => Math.round(v * 10) / 10;
  /* 한 세계의 요약: 사람과 봇의 자리, 물자, 폭풍, 처치, 살아 있는 수 */
  function digest(w) {
    const G = w.G, N = G.net, P = G.player, Z = G.zone, who = {}, bots = {}, items = {};
    who[N.id] = [r1(P.hx), r1(P.y), r1(P.hz), P.alive && G.state === 'play' ? 1 : 0, P.kills, P.weapons[P.cur] || '', P.vestLv || 0, P.team, Math.ceil(P.hp), P.down ? 1 : 0];
    for (const o of G.others) if (!o.room) who[o.id] = [r1(o.x), r1(o.y), r1(o.z), o.alive ? 1 : 0, o.kills || 0, o.weapon, o.vestLv || 0, o.team, Math.ceil(o.hp), o.down ? 1 : 0];
    for (const b of G.bots) if (b.team !== -2) bots[b.id] = [r1(b.x), r1(b.y), r1(b.z), b.alive ? 1 : 0, b.weapon, b.vestLv || 0, b.helmLv || 0, b.kills || 0, b.down ? 1 : 0, b.name, b.air || b.glide || b.hide ? 1 : 0];
    for (const it of G.items) items[it.id] = it.kind + (it.loot ? it.loot.map((l) => l[0] + l[1]).join('+') : '');
    return { id: N.id, host: N.host, live: N.live, inMatch: N.inMatch, state: G.state, who: who, bots: bots, items: items, zone: [r1(Z.cx), r1(Z.cz), r1(Z.r), Z.phase, Z.state, r1(Z.t)], alive: G.aliveCount(), total: G.matchTotal, squads: G.sq.on ? G.squadsAlive() : 0, t: r1(G.matchT), sky: G.skyIdx, panes: G.brokenPanes ? G.brokenPanes().length : 0, lamps: G.lamps ? G.lamps.filter((l) => !l.on).length : 0, mode: G.mode ? G.mode().key + G.mode().size : '', doors: G.doorStats ? [G.doorStats().open, G.doorStats().gone].join('/') : '',
      cars: G.vehicles.map((v) => [r1(v.x), r1(v.y || 0), r1(v.z), v.dead ? 1 : 0, v.driver ? 1 : 0, v.tires || 0]) };
  }
  /* 다른 점을 적는다. 자리는 움직이는 동안 전송만큼 늦으니 far(기본 3 m)보다 멀면 다르다고 본다 */
  function diff(A, B, far) {
    const out = [], lim = far || 3;
    let n = 0, sum = 0, max = 0;
    const pos = (k, a, b) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), fall = a[10] || b[10]; if (!fall) { n++; sum += d; if (d > max) max = d; } if (d > (fall ? Math.max(90, lim) : lim)) out.push(k + ' 자리 ' + r1(d) + ' m'); };
    const same = (k, a, b, l) => { for (const i in l) if (a[i] !== b[i]) out.push(k + ' ' + l[i] + ' ' + a[i] + '≠' + b[i]); };
    for (const k in A.who) if (B.who[k]) { if (A.who[k][3] && B.who[k][3]) pos('사람' + k, A.who[k], B.who[k]); same('사람' + k, A.who[k], B.who[k], { 3: '생존', 4: '처치', 5: '무기', 6: '조끼', 9: '기절' }); if (A.squads) same('사람' + k, A.who[k], B.who[k], { 7: '분대' }); } else out.push('사람' + k + ' 한쪽에만');
    for (const k in A.bots) if (B.bots[k]) { if (A.bots[k][3] && B.bots[k][3]) pos('봇' + k, A.bots[k], B.bots[k]); same('봇' + k, A.bots[k], B.bots[k], { 3: '생존', 4: '무기', 5: '조끼', 6: '방탄모', 7: '처치', 8: '기절', 9: '이름' }); } else out.push('봇' + k + ' 한쪽에만');
    let miss = 0; for (const k in A.items) if (A.items[k] !== B.items[k]) { miss++; if (miss < 5) out.push('물자 ' + k + ' ' + A.items[k] + '≠' + B.items[k]); } for (const k in B.items) if (!A.items[k]) { miss++; if (miss < 5) out.push('물자 ' + k + ' 없음≠' + B.items[k]); }
    for (let i = 0; i < 6; i++) if (typeof A.zone[i] === 'number' ? Math.abs(A.zone[i] - B.zone[i]) > 1.5 : A.zone[i] !== B.zone[i]) out.push('폭풍 ' + i + ' ' + A.zone[i] + '≠' + B.zone[i]);
    A.cars.forEach((a, i) => { const b = B.cars[i]; if (!b) return; const d = Math.hypot(a[0] - b[0], a[2] - b[2]); if (d > lim + (a[4] ? 6 : 0)) out.push('차' + i + ' 자리 ' + r1(d) + ' m'); same('차' + i, a, b, { 3: '부서짐', 5: '바퀴' }); });
    for (const k of ['host', 'alive', 'total', 'squads', 'sky', 'panes', 'lamps', 'mode', 'doors']) if (A[k] !== B[k]) out.push(k + ' ' + A[k] + '≠' + B[k]);
    return { ok: !out.length, n: out.length, diffs: out.slice(0, 24), items: [Object.keys(A.items).length, Object.keys(B.items).length, miss], posAvg: r1((sum / Math.max(1, n)) * 100) / 100, posMax: r1(max), zone: [A.zone.join(), B.zone.join()], alive: [A.alive, B.alive], t: [A.t, B.t] };
  }
  window.netDigest = digest; window.netDiff = diff;

  /* 두 탭: 상대에게 요약을 달라고 한다 */
  if (window.G && window.G.net) {
    const N = window.G.net;
    N.handlers.digq = (d) => N.send({ t: 'dig', to: d.id, s: JSON.stringify(digest(window)) });
    let got = null;
    N.handlers.dig = (d) => { if (got) got(JSON.parse(d.s)); };
    window.netCompare = (far) => new Promise((ok) => { const to = window.G.others[0]; if (!to) { ok('상대가 없다'); return; } const t = setTimeout(() => { got = null; ok('답이 없다'); }, 4000); got = (o) => { clearTimeout(t); got = null; ok(diff(digest(window), o, far)); }; N.send({ t: 'digq', to: to.id }); });
    return;
  }

  /* 한 탭에서 여럿 */
  const W = (window.W = []), F = [], S = (window.benchStat = { err: [], ms: 0, n: 0 });
  let tickN = 0;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function slot(i, extra) { return 'index.html' + (extra || '') + '#mute&k=' + 'abcdefgh'[i]; }
  function open(i, extra) {
    const f = F[i] || (F[i] = document.createElement('iframe'));
    f.style.cssText = 'width:480px;height:300px;border:0;display:inline-block'; f.dataset.on = ''; f.src = slot(i, extra);
    if (!f.parentNode) document.body.appendChild(f);
    return f;
  }
  function hook(i) {
    const w = F[i].contentWindow, G = w.G;
    let hid = false;
    Object.defineProperty(w.document, 'hidden', { configurable: true, get: () => hid });
    w.setHidden = (v) => { hid = v; w.document.dispatchEvent(new w.Event('visibilitychange')); };
    G.renderer.setAnimationLoop(null); G.renderer.render = () => {};
    w.stopped = false; w.addEventListener('error', (e) => S.err.push(i + ': ' + e.message));
    const ce = w.console.error; w.console.error = function (e) { S.err.push(i + ': ' + String((e && e.stack) || e).slice(0, 400)); ce.apply(w.console, arguments); };
    const cw = w.console.warn; w.console.warn = function (e) { S.warn = S.warn || []; if (S.warn.length < 40) S.warn.push(i + ': ' + Array.prototype.join.call(arguments, ' ').slice(0, 200)); cw.apply(w.console, arguments); };
    W[i] = w; F[i].dataset.on = '1';
    G.lockPointer = () => {};
    return w;
  }
  window.open1 = async function (i, extra) {
    open(i, extra);
    for (let k = 0; k < 400; k++) { await sleep(100); const w = F[i].contentWindow; if (w && w.G && w.G.net && w.G.tick && w.G.state === 'title' && w.G.net.on && F[i].contentDocument.readyState === 'complete') return hook(i); }
    throw new Error('open ' + i);
  };
  window.bench = async function (n, extra) { document.body.textContent = ''; for (let i = 0; i < n; i++) await window.open1(i, extra); start(); await sleep(500); return W.map((w) => [w.G.net.id, w.G.net.host, w.G.net.rv, w.G.net.on]); };
  /* 일꾼(Worker)의 시계로 프레임을 넘긴다: 가려진 탭의 타이머는 1초에 한 번으로 느려지지만 일꾼은 그대로다 */
  let wk = null;
  function start() {
    if (wk) return;
    wk = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type: 'text/javascript' })));
    let busy = false;
    wk.onmessage = () => {
      if (busy) return; busy = true;
      const t0 = performance.now();
      for (let i = 0; i < W.length; i++) { const w = W[i]; if (!w || w.stopped || F[i].dataset.on !== '1') continue; try { w.G.tick(w.performance.now()); if (w.each) w.each(w.G); } catch (e) { if (S.err.length < 20) S.err.push(i + ': ' + String((e && e.stack) || e).slice(0, 500)); } }
      S.ms += performance.now() - t0; S.n++; tickN++;
      busy = false;
      for (let k = waits.length - 1; k >= 0; k--) if (performance.now() >= waits[k].t) waits.splice(k, 1)[0].ok();
    };
  }
  const waits = [];
  const run = (window.run = (sec) => new Promise((ok) => waits.push({ t: performance.now() + sec * 1000, ok: ok })));
  window.until = async function (fn, sec) { const t0 = performance.now(); while (performance.now() - t0 < sec * 1000) { if (fn()) return r1((performance.now() - t0) / 1000) || 0.1; await run(0.05); } return -1; };
  window.put = function (i, x, z, yaw) { const G = W[i].G, P = G.player; P.air = P.glide = P.deploy = false; P.vx = P.vy = P.vz = 0; if (P.ride && G.jumpShip) G.jumpShip(true); G.placePlayer(x, z, yaw || 0); P.air = P.glide = P.deploy = false; };
  window.cmp = (a, b, far) => diff(digest(W[a || 0]), digest(W[b === undefined ? 1 : b]), far);
  window.deploy = async function (o) {
    o = o || {};
    for (const w of W) { w.G.setOpt('squad', !!o.squad); if (w.G.state !== 'room') w.G.enterRoom(false); }
    await run(1.2);
    const lead = W.slice().sort((a, b) => a.G.net.id - b.G.net.id)[0];
    for (const w of W) if (w !== lead) w.G.roomAct();
    await run(0.4); lead.G.roomAct();
    const t = await window.until(() => W.every((w) => w.G.state === 'play'), 15);
    if (!o.air) { const c = window.flat(); W.forEach((w, i) => window.put(i, c.x + i * 4, c.z, 0)); }
    await run(1.5);
    return { t: t, states: W.map((w) => w.G.state), host: W.map((w) => w.G.net.host), party: W.map((w) => w.G.net.party), alive: W.map((w) => w.G.aliveCount()), total: W.map((w) => w.G.matchTotal) };
  };
  /* 둘레가 트인 빈 땅 */
  window.flat = function (n) { const G = W[0].G; let k = n || 0; for (let r = 60; r < 500; r += 14) for (let a = 0; a < 6.28; a += 0.5) { const x = Math.cos(a) * r, z = Math.sin(a) * r, h = G.heightAt(x, z); if (h < 2) continue; let ok = true; for (let q = 0; q < 8 && ok; q++) { const u = q * 0.785; for (const d of [4, 9, 15]) if (Math.abs(G.floorAt(x + Math.cos(u) * d, z + Math.sin(u) * d) - h) > 1.2) ok = false; if (G.rayBoxes(x, h + 1, z, Math.cos(u), 0, Math.sin(u), 16) < 15) ok = false; } if (ok && k-- <= 0) return { x: x, z: z }; } return { x: 0, z: 0 }; };
  window.hide = (i) => { W[i].setHidden(true); W[i].stopped = true; };
  window.show = (i) => { W[i].stopped = false; W[i].setHidden(false); };
  window.freeze = (i) => { W[i].stopped = true; };                 // 화면만 멈춤(알림 없이)
  window.cut = (i) => { W[i].G.net.ws.close(); };                  // 접속만 끊긴다
  window.gone = (i) => { F[i].dataset.on = ''; F[i].remove(); F[i] = null; W.splice(i, 1); F.splice(i, 1); };      // 탭을 닫았다
  window.reload1 = async function (i) { const f = F[i]; f.dataset.on = ''; f.contentWindow.location.reload(); await sleep(400); for (let k = 0; k < 400; k++) { await sleep(50); const w = f.contentWindow; if (w && w.G && w.G.net && w.G.tick && w.G.state === 'title' && w.G.net.on && f.contentDocument.readyState === 'complete') return hook(i); } throw new Error('reload'); };
  window.info = () => W.map((w) => { const G = w.G, N = G.net; return { id: N.id, host: N.host, st: G.state, live: N.live, inM: N.inMatch, re: !!N.re, hp: r1(G.player.hp), alive: G.aliveCount(), others: G.others.map((o) => [o.id, o.alive ? 1 : 0, o.out ? 1 : 0, o.away ? 1 : 0, o.room ? 1 : 0]), bad: N.bad, q: N.q.text, kb: [N.q.kbIn, N.q.kbOut] }; });
  window.shoot = function (i, j, w, dist, zone, k) { const A = W[i].G, t = typeof j === 'object' ? A.bots[j.b] : A.others.find((o) => o.id === W[j].G.net.id), W0 = A.WEAPONS[w]; A.hitW = w; A.hitDist = dist || 10; for (let n = 0; n < (k || 1); n++) A.applyHit(t, W0.dmg, zone || 'body'); A.hitW = null; return { pred: r1(A.hitInfo.dmg), t: t.name }; };
})();
