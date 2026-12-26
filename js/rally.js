/* 잿빛 고리 · rally — 판이 굴러가는 규칙: 참가자 기록(처치·도움·피해·순위), 재기전의 되돌아오기, 봉화로 동료 부르기, 몇 남았는지 알림, 마지막 처치의 느린 장면.
   sqtalk.js 다음에 읽는다. G.scoreTable() 순위표 / G.statOf(x) 한 사람의 기록 / G.canBack(x)·G.backIn(x) 되돌아올 수 있는가·몇 초 남았는가 / G.beacons 봉화대 */
(function () {
  'use strict';
  const G = window.G, P = G.player, N = G.net, SQ = G.sq, r1 = (v) => Math.round(v * 10) / 10;
  const px = (t) => (t.isPlayer ? t.hx : t.x), pz = (t) => (t.isPlayer ? t.hz : t.z);
  let clock = 0, scanT = 0, sendT = 0, tabT = 0, leftWas = -1, phWas = 0;

  /* ── 참가자 기록 ── k 처치, a 도움, d 준 피해, out 끝내 쓰러진 시각(살아 있으면 -1), falls 쓰러진 횟수, log 최근에 이 사람을 맞힌 사람들 */
  const ST = new Map(), HIT = G.hitInfo, MEMO = 25;
  const rec = (G.statOf = (x) => { let r = ST.get(x); if (!r) ST.set(x, (r = { k: 0, a: 0, d: 0, out: -1, falls: 0, seen: false, log: [] })); return r; });
  const crew = [];                                              // 이번 판에서 뛴 다른 사람: 먼저 대기실로 가거나 연결이 끊겨도 순위표에 남는다
  const lives = (x) => !!x.alive && (!x.isRemote || (!x.room && N.peers[x.id] === x));
  function people(out) {
    out.length = 0; out.push(P);
    if (N.live && !G.solo) for (const o of G.others) if (!o.room && o.alive && crew.indexOf(o) < 0) crew.push(o);
    for (const o of crew) out.push(o);
    for (const b of G.bots) if (b.team !== -2) out.push(b);
    return out;
  }
  const crowd = [];
  function note(t, by, dmg) {                                  // by가 t를 dmg만큼 맞혔다
    if (!by || by.isStorm || by === t || !(dmg > 0)) return;
    if (by !== P) rec(by).d += dmg;
    const L = rec(t).log;
    let e = null;
    for (const q of L) if (q.by === by) e = q;
    if (!e) L.push((e = { by: by, d: 0, t: 0 }));
    if (clock - e.t > MEMO) e.d = 0;
    e.d += dmg; e.t = clock;
  }
  /* 쓰러진 사람 t: 처치한 사람 말고 25초 안에 25 넘게 맞혔거나 먼저 기절시킨 사람은 도움을 받는다 */
  function assists(t, by) {
    const L = rec(t).log, out = [];
    for (const q of L) if (q.by !== by && !G.mate(q.by, t) && ((clock - q.t < MEMO && q.d >= 25) || t.dnBy === q.by)) out.push(q.by);
    L.length = 0;
    return out;
  }
  const code = (x) => (x === P ? 'p' + N.id : x.isRemote ? 'p' + x.id : 'b' + x.id);
  const who = (c) => (c[0] === 'b' ? G.bots[+c.slice(1)] : +c.slice(1) === N.id ? P : N.peers[+c.slice(1)]) || null;
  function credit(list, t, far) {
    for (const x of list) {
      if (x === P) { P.assists = (P.assists || 0) + 1; G.feed('도움 · ' + t.name + ' 쓰러짐', 'pick'); G.emit('assist', { t: t }); }
      else if (!x.isRemote || !far) rec(x).a++;
    }
    if (!far && N.live && !G.solo && list.length) N.send({ t: 'ast', v: code(t), w: list.map(code) });
  }
  N.handlers.ast = (d) => { const t = who(d.v || ''); if (N.inMatch && t && d.w) credit(d.w.map(who).filter((x) => x), t, true); };
  G.on('hurt', (e) => { if (e.by && !e.by.isStorm) note(P, e.by, e.dmg); });
  G.on('kill', (e) => { if (!G.puppet() && e.b) credit(assists(e.b, e.by), e.b); });

  /* 순위표: 무리(분대, 개인전이면 한 사람)를 살아남은 순서로 세운다. [{team, rank, live, mine, rows: [{x, name, me, bot, live, down, k, a, d, t}]}] */
  G.scoreTable = function () {
    const by = {}, L = [];
    for (const x of people(crowd)) {
      const r = rec(x), me = x === P, key = SQ.on ? 's' + x.team : code(x) + (me ? 'me' : ''), T = by[key] || (L.push((by[key] = { team: x.team, rank: 0, live: false, out: -1, k: 0, mine: me || (SQ.on && x.team === P.team), rows: [] })), by[key]);
      const live = lives(x), k = me ? P.kills : x.isRemote ? Math.max(x.kills || 0, r.k) : G.puppet() ? r.k : x.kills || 0;
      T.rows.push({ x: x, name: me ? N.name || '나' : x.name, me: me, bot: !!x.isBot, live: live, down: live && !!x.down, back: !live && G.backIn(x) > 0, k: k, a: me ? P.assists || 0 : r.a, d: Math.round(me ? P.dealt : r.d), t: live ? clock : r.out < 0 ? clock : r.out });
      T.k += k; if (live) T.live = true; T.out = Math.max(T.out, live || r.out < 0 ? 1e9 : r.out);
    }
    L.sort((a, b) => (b.live ? 1 : 0) - (a.live ? 1 : 0) || b.out - a.out || b.k - a.k || a.team - b.team);
    L.forEach((T, i) => { T.rank = i + 1; T.rows.sort((a, b) => b.k - a.k || b.d - a.d); });
    const R = G.result;                                         // 내 순위는 결과 화면과 같은 수를 쓴다
    if (R && !R.pending && G.state === 'over') { const i = L.findIndex((T) => T.mine), m = G.clamp(R.rank, 1, L.length) - 1; if (i >= 0 && i !== m) { L.splice(m, 0, L.splice(i, 1)[0]); L.forEach((T, j) => { T.rank = j + 1; }); } }
    return L;
  };

  /* ── 되돌아오기(재기전) ── */
  const waits = [];                                           // {x, t 남은 초, all 처음의 초}
  const rule = () => { const M = G.mode(); return M && M.back; };
  G.canBack = (x) => { const B = rule(); return !!(B && SQ.on && G.zone.phase < B.phases && G.sqStanding(x.team, x)); };
  G.backIn = (x) => { for (const w of waits) if (w.x === x) return Math.max(0.01, w.t); return -1; };
  function queue(x) {
    const B = rule(), r = rec(x), t = Math.min(B.max, B.wait + B.more * r.falls++);
    waits.push({ x: x, t: t, all: t });
    return t;
  }
  const drop1 = (x) => { for (let i = waits.length - 1; i >= 0; i--) if (waits[i].x === x) waits.splice(i, 1); };
  function mateFor(x) {                                        // 곁에 내려앉을 동료: 사람을 먼저 고른다
    let m = null;
    G.sqEach((o) => { if (o !== x && o.team === x.team && o.alive && !o.down && (!m || (!o.isBot && m.isBot))) m = o; });
    return m;
  }
  const KEEP = ['kills', 'dealt', 'taken', 'shots', 'hits', 'knocks', 'revives', 'headKills', 'longKill', 'assists', 'byW'];
  /* 나를 하늘에서 다시 내려보낸다. at: 내려앉을 곳 {x, z} */
  function meBack(at, why) {
    if (P.alive || !G.result || !G.result.pending || G.state !== 'over') return false;
    const keep = {}, a = Math.random() * 6.283, x = at.x + Math.cos(a) * 55, z = at.z + Math.sin(a) * 55, y = Math.min(G.DROP, Math.max(0, G.heightAt(x, z)) + 115), team = P.team, late = G.overT;
    for (const k of KEEP) keep[k] = P[k];
    if (G.recap && G.recap.close) G.recap.close();
    G.state = 'play'; G.stopSpec(); G.result = null; G.overT = 0; G.matchT += late; drop1(P);
    G.resetPlayer([x, y, z, Math.atan2(at.x - x, at.z - z)]);
    Object.assign(P, keep); P.team = team; P.down = false; P.downBy = null; P.trigPrev = true; P.lastBy = ''; N.deadSent = false; rec(P).out = -1;
    G.padUp(x, z, y); G.placePlayer(x, z, Math.atan2(at.x - x, at.z - z), y);
    G.hidePanel(); if (!G.inVR && document.hasFocus()) G.lockPointer();
    G.launch(); if (G.showGun) G.showGun('pistol');
    if (G.refreshUI) G.refreshUI();
    G.feed((why || '다시 내려간다') + ' · 동료 곁으로 활강하자', 'zone');
    if (N.inGame()) N.send({ t: 'back' });
    G.emit('back', P);
    return true;
  }
  function botBack(b, at) {
    const c = G.modeClear(at.x, at.z, 8, 24);
    drop1(b); wake(b); b.x = b.lx = b.wx = c.x; b.z = b.lz = b.wz = c.z; b.y = G.floorAt(c.x, c.z);
    Object.assign(b, { vestLv: 0, armor: 0, helmLv: 0, helm: 0, mode: 'roam', target: null, sees: false, path: null, cover: null, ping: null, ride: null, drop: false, deploy: null, jumpAt: undefined, hide: false, fall: null, bandages: 1, meds: 0, reactT: 0.6 });
    /* 봇이 총을 저마다 챙기는 판(bots.js)이면 나처럼 권총 한 자루로 돌아온다. 방장을 막 이어받아 이 봇의 탄창 기록이 없을 때도 여기서 채운다 */
    if (G.BA) Object.assign(b, { weapon: 'pistol', weapon2: null, guns: ['pistol'], mags: { pistol: G.WEAPONS.pistol.mag }, res: { pistol: 999 }, reloadT: 0, healT: 0, healK: '', hi: null, nade: 0, smokes: 0, flashes: 0, fires: 0, drinks: 0, quiet: b.quiet || 1, sight: b.sight || 1, blindT: 0, burnT: 0, diff: b.diff === undefined ? 1 : b.diff });
    if (G.BA && G.BA.fresh) { G.BA.fresh(b); const y0 = b.y + 60; b.fall = { x: c.x, z: c.z, on: true, t: 0, T: 60 / 9, x0: c.x, y0: y0, z0: c.z, w: 0 }; b.y = y0; }
    b.g.position.set(b.x, b.y, b.z); b.g.rotation.set(0, b.yaw || 0, 0); b.g.visible = true;
    G.puff(b.x, b.y + 1, b.z, 0.8, 0.86, 0.9, 14, 2.6);
    if (G.mate(b, P)) { G.feed(b.name + ' · 돌아왔다', 'pick'); if (G.sqSay) G.sqSay(b, '다시 왔다, 어디로 갈까'); }
    if (N.isHost && N.live && !G.solo) N.send({ t: 'bback', b: b.id, x: N.r2(b.x), z: N.r2(b.z) });
    G.emit('back', b);
  }
  function wake(b) { b.alive = true; b.hp = 100; b.down = false; b.downBy = b.dnBy = b.hitBy = null; b.revK = 0; b.deadT = 0; rec(b).out = -1; rec(b).log.length = 0; }
  N.handlers.back = (d, p) => { if (!p || !N.inMatch) return; p.out = false; p.alive = true; p.down = false; p.g.rotation.x = p.g.rotation.z = 0; rec(p).out = -1; G.feed(p.name + ' · 하늘에서 돌아온다', G.mate(p, P) ? 'pick' : 'info'); G.emit('back', p); };
  N.handlers.bback = (d) => { const b = G.bots[d.b]; if (!N.inMatch || !b) return; wake(b); b.n0 = b.n1 = null; b.x = d.x; b.z = d.z; b.y = G.floorAt(d.x, d.z); b.g.position.set(b.x, b.y, b.z); b.g.rotation.set(0, 0, 0); b.g.visible = true; if (G.mate(b, P)) G.feed(b.name + ' · 돌아왔다', 'pick'); G.emit('back', b); };
  G.on('kill', (e) => {
    const b = e.b;
    if (!b || !rule()) return;
    if (!G.puppet() && b.isBot && G.canBack(b)) queue(b);
    /* 처치할 때마다 기다리는 동료가 3초씩 빨리 돌아온다 */
    if (e.by) for (const w of waits) if (w.x.team === e.by.team) w.t -= 3;
  });
  /* 방장이 나가서 내가 이어받았다: 돌아올 차례를 기다리던 봇들을 다시 줄 세운다 */
  let hostWas = false;
  function adopt() {
    const h = !!(N.isHost && N.live && !G.solo);
    if (h && !hostWas && rule()) for (const b of G.bots) if (!b.alive && b.team >= 0 && G.backIn(b) < 0 && G.canBack(b)) queue(b);
    hostWas = h;
  }
  function backTick(dt) {
    adopt();
    for (let i = waits.length - 1; i >= 0; i--) {
      const w = waits[i], x = w.x;
      if (!w || (x !== P && x.alive)) { waits.splice(i, 1); continue; }
      if (!G.sqStanding(x.team, x)) { waits.splice(i, 1); continue; }         // 기다리는 사이 분대가 다 쓰러졌다
      w.t -= dt;
      if (w.t > 0) continue;
      const m = mateFor(x);
      if (!m) continue;
      if (x === P) { if (G.recap && G.recap.busy) { w.t = 0.3; continue; } if (!meBack({ x: px(m), z: pz(m) })) waits.splice(i, 1); } else botBack(x, { x: px(m), z: pz(m) });
    }
    const B = rule();
    if (B && G.zone.phase >= B.phases && phWas < B.phases) { G.feed('재기 끝 · 이제 쓰러지면 돌아올 수 없다', 'zone'); for (const w of waits) w.t = Math.min(w.t, 1); }
    else if (B && G.zone.phase > phWas && G.zone.phase < B.phases) G.feed('재기는 폭풍이 ' + (['', '한', '두', '세'][B.phases - G.zone.phase] || B.phases - G.zone.phase) + ' 번 더 좁혀 올 때까지', 'zone');
    phWas = G.zone.phase;
  }

  /* ── 봉화 ── 섬 곳곳의 봉화대에 불을 올리면 쓰러진 동료 한 명이 하늘에서 돌아온다. 분대마다 한 판에 한 번, 연기는 모두에게 보인다 */
  const fires = (G.beacons = []), HOLDT = 6, REACH = 2.6, used = {};
  let mesh = null, lightT = 0, tag = null, tagSig = '', bar = null, tipT = 0, helper = null, helpT = 0;
  function build() {
    const L = (G.POI || []).filter((p) => p.tier >= 2 || p.big || p.sub).sort((a, b) => (b.tier || 1) - (a.tier || 1) || (a.id < b.id ? -1 : 1));
    for (const sep of [520, 400]) for (const p of L) {
      if (fires.length >= 10 || fires.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < sep)) continue;
      for (let i = 4; i < 90; i++) {                           // 장소의 한가운데에서 바깥으로 돌며 넓은 빈터를 찾는다
        const a = i * 2.39996, d = 3.4 * Math.sqrt(i), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, h = G.heightAt(x, z);
        if (h < 1.2 || Math.abs(G.floorAt(x, z) - h) > 0.1 || Math.abs(G.heightAt(x + 1.5, z) - h) + Math.abs(G.heightAt(x, z + 1.5) - h) > 0.7 || G.pushOut({ x: x, z: z }, h, 1.7) || !G.navFree(x, z)) continue;
        fires.push({ i: fires.length, x: x, z: z, y: h, name: p.name, lit: -1, puff: 0 });
        break;
      }
    }
    if (!fires.length) return;
    const ST0 = 0x6d706c, DK = 0x2b2f33, WD = 0x6b4a2c, geo = G.assemble([['cyl', ST0, 0, 0.16, 0, 0.92, 0.32, 0.92], ['cyl', 0x85888a, 0, 0.42, 0, 0.66, 0.26, 0.66], ['cyl', DK, 0, 0.8, 0, 0.12, 0.6, 0.12], ['cyl', DK, 0, 1.12, 0, 0.5, 0.1, 0.5], ['cyl', DK, 0, 1.24, 0, 0.62, 0.16, 0.62],
      ['cyl', WD, 0.02, 1.38, 0.1, 0.07, 0.9, 0.07, 1.5708], ['cyl', WD, 0.16, 1.4, -0.06, 0.07, 0.86, 0.07, 1.5708], ['cyl', 0x7d5a38, -0.17, 1.4, 0.02, 0.07, 0.8, 0.07, 1.5708],
      ['cyl', DK, 0.98, 1.9, 0, 0.035, 3.8, 0.035], ['box', 0x2f8fe8, 1.36, 3.42, 0, 0.72, 0.42, 0.03], ['box', 0xf4f6f2, 1.36, 3.42, 0, 0.72, 0.12, 0.036]]);
    mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), fires.length);
    const M = new THREE.Matrix4();
    for (const f of fires) { M.makeRotationY(f.i * 1.7); M.setPosition(f.x, f.y - 0.06, f.z); mesh.setMatrixAt(f.i, M); }
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; G.scene.add(mesh); if (G.nearOnly) G.nearOnly(mesh, G.isQuest ? 240 : 450);
    /* 가까운 봉화대를 가리키는 표식: 쓰러진 동료가 있고 아직 안 썼을 때만 하나 보인다 */
    const c = document.createElement('canvas');
    c.width = 256; c.height = 112;
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
    tag.center.set(0.5, 0); tag.renderOrder = 41; tag.visible = false; tag.userData = { g: c.getContext('2d'), tex: tex }; G.scene.add(tag);
  }
  /* 오른 불과 연기 기둥: 먼 데서도 보이는 큰 그림 둘(불꽃·연기)을 불이 오른 봉화대로 옮겨 쓴다. 늘 카메라 쪽으로 몸을 돌린다 */
  let blaze = null, column = null;
  function pillar() {
    const paint = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }, rnd = G.mulberry(77);
    const ft = paint(128, 128, (g) => { for (const q of [[60, '#ff7a1e', 0], [42, '#ffb52e', 10], [24, '#fff2b0', 20]]) { flame(g, 64, 62 + q[2], q[0]); g.fillStyle = q[1]; g.fill(); } });
    const st = paint(128, 512, (g) => {
      for (let i = 0; i < 150; i++) {
        const k = rnd(), y = 512 - k * 512, r = 13 + k * 34, x = 64 + (rnd() - 0.5) * (14 + k * 34) + Math.sin(k * 7) * 9 * k, a = 0.62 * (1 - k) * Math.min(1, (1 - k) * 3) + 0.04, v = 62 + ((rnd() * 52 + k * 40) | 0), q = g.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, 'rgba(' + v + ',' + v + ',' + (v + 8) + ',' + a + ')'); q.addColorStop(1, 'rgba(' + v + ',' + v + ',' + (v + 8) + ',0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    });
    const mk = (t, w, h, ro) => { const p = new THREE.PlaneGeometry(w, h); p.translate(0, h / 2, 0); const m = new THREE.Mesh(p, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = ro; m.visible = false; m.frustumCulled = false; G.scene.add(m); return m; };
    column = mk(st, 17, 78, 3); blaze = mk(ft, 1.15, 1.5, 4);
  }
  function burn() {                                             // 가장 최근에 오른 불 하나만 크게 보인다(40초)
    let f = null;
    for (const q of fires) if (q.lit >= 0 && clock - q.lit < 40 && (!f || q.lit > f.lit)) f = q;
    if (!f) { if (column && column.visible) column.visible = blaze.visible = false; return; }
    if (!column) pillar();
    const e = clock - f.lit, a = Math.min(1, e / 3) * Math.min(1, (40 - e) / 8), yaw = Math.atan2(P.hx - f.x, P.hz - f.z);
    column.visible = blaze.visible = true;
    column.position.set(f.x, f.y + 1.5, f.z); column.rotation.y = yaw; column.scale.set(1, Math.min(1, 0.15 + e / 9), 1); column.material.opacity = 0.92 * a;
    blaze.position.set(f.x, f.y + 1.24, f.z); blaze.rotation.y = yaw; blaze.scale.set(1 + 0.12 * Math.sin(clock * 11), (0.9 + 0.16 * Math.sin(clock * 8.3) + 0.08 * Math.sin(clock * 19)) * Math.min(1, e / 1.2), 1); blaze.material.opacity = Math.min(1, a * 1.5);
  }
  const flame = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y - s); g.bezierCurveTo(x + s * 0.2, y - s * 0.4, x + s * 0.8, y - s * 0.2, x + s * 0.6, y + s * 0.4); g.quadraticCurveTo(x + s * 0.4, y + s, x, y + s); g.quadraticCurveTo(x - s * 0.7, y + s, x - s * 0.62, y + s * 0.2); g.quadraticCurveTo(x - s * 0.3, y + s * 0.1, x - s * 0.3, y - s * 0.3); g.quadraticCurveTo(x - s * 0.1, y - s * 0.6, x, y - s); g.closePath(); };
  G.on('chart', (g, M, k) => {                                // 지도에는 테를 두른 불꽃
    for (const f of fires) { flame(g, M(f.x), M(f.z), G.clamp(9 * k, 7, 13)); g.lineWidth = G.clamp(2.4 * k, 2, 3.4); g.strokeStyle = '#101a20'; g.stroke(); g.fillStyle = '#ffffff'; g.fill(); }
  });
  G.fireMode = () => !!(G.mode().fire && SQ.on);
  const gone = (o) => !!(o.isRemote && (o.left || o.room));     // 판에서 나간 사람: 불러도 돌아오지 않는다
  const deadMate = (team) => { let r = null; G.sqEach((o) => { if (o.team === team && !o.alive && o !== P && !gone(o) && G.backIn(o) < 0) if (!r || (!o.isBot && r.isBot)) r = o; }); if (!P.alive && team === P.team && G.result && G.result.pending) r = P; return r; };
  const canLight = (team) => G.fireMode() && !used[team] && G.zone.phase < 6 ? deadMate(team) : null;
  /* 아직 봉화를 안 썼고, 부를 동료가 있고, 불을 올릴 사람이 남아 있는가. x를 주면 그 사람을 부를 수 있는지 */
  G.canCall = (team, x) => !!canLight(team) && G.sqAlive(team) && !(x && gone(x));
  function light(f, team, x, by) {                              // 불이 올랐다: 모두에게 연기가 보이고, 불린 사람이 돌아온다
    used[team] = true; f.lit = clock; f.puff = 0;
    G.feed('봉화가 올랐다 · ' + (team === P.team ? (x === P ? '내가' : G.iga(x.name)) + ' 돌아온다' : f.name + ' 일대 ' + G.gridRef(f.x, f.z)), 'zone');
    if (x === P) meBack({ x: f.x, z: f.z }, (by ? G.iga(by.name) + ' 봉화를 올렸다' : '봉화가 올랐다'));
    else if (x.isBot && !G.puppet()) botBack(x, f);
    if (!G.puppet()) lure(f, team);
  }
  /* 연기를 본 가까운 적 무리는 절반의 확률로 살피러 온다(많아야 두 무리): 봉화는 공짜가 아니다 */
  function lure(f, team) {
    const seen = {};
    let n = 0;
    for (const b of G.bots) {
      if (!b.alive || b.down || b.fall || b.drop || b.team < 0 || b.team === team || (b.mode === 'fight' && b.sees) || Math.hypot(b.x - f.x, b.z - f.z) > 230) continue;
      if (seen[b.team] === undefined) seen[b.team] = n < 2 && !G.sqHuman(b.team) && Math.random() < 0.5 ? (n++, 1) : 0;
      if (seen[b.team]) b.ping = { x: f.x + (b.slot - 1) * 5, z: f.z + 7 + b.slot * 2, t: G.now + 14 };
    }
  }
  function lightUp(f, team, x, by) {
    if (N.live && !G.solo) N.send({ t: 'lit', i: f.i, m: team, w: code(x), b: by ? code(by) : '' });
    light(f, team, x, by === P ? null : by);
  }
  N.handlers.lit = (d) => { const f = fires[d.i], x = who(d.w || ''); if (N.inMatch && f && x && !used[d.m]) light(f, d.m, x, d.b ? who(d.b) : null); };
  function prompt(txt, k) {                                     // PC: 화면 아래의 안내와 진행 막대 / VR: 눈앞 알림
    if (G.inVR) { if (txt && G.now > tipT) { tipT = G.now + (k > 0 ? 0.9 : 4); G.vrToast(k > 0 ? '봉화 피우는 중 · ' + Math.round(k * 100) + '%' : txt, 'pick'); } txt = ''; }
    if (!bar) {
      const s = document.createElement('style');
      s.textContent = '#firebar{position:fixed;left:50%;bottom:27%;transform:translateX(-50%);min-width:15rem;text-align:center;color:var(--hud);font-weight:800;font-size:.95rem;background:var(--shade);padding:.5em 1.1em .6em;pointer-events:none}#firebar i{display:block;height:6px;margin-top:7px;background:rgba(238,243,241,.25)}#firebar u{display:block;height:100%;width:0;background:#fff}';
      document.head.appendChild(s);
      bar = document.createElement('div'); bar.id = 'firebar'; bar.hidden = true; bar.innerHTML = '<b></b><i><u></u></i>'; document.body.appendChild(bar);
    }
    if (bar.hidden === !!txt) bar.hidden = !txt;
    if (!txt) return;
    if (bar.firstChild.textContent !== txt) bar.firstChild.textContent = txt;
    bar.lastChild.firstChild.style.width = Math.round(k * 100) + '%';
  }
  function fireTick(dt) {
    const on = G.state === 'play' && P.alive && !P.down && G.fireMode(), x = on ? canLight(P.team) : null;
    let f = null, fd = 1e9;
    if (x) for (const q of fires) { const d = Math.hypot(q.x - P.hx, q.z - P.hz); if (d < fd && !G.outsideZone(q.x, q.z)) { fd = d; f = q; } }
    if (f && fd < REACH && Math.abs(P.y - f.y) < 2 && !P.vehicle && !SQ.revTarget) {
      if (SQ.hold && P.speed < 1.3) lightT += dt; else lightT = Math.max(0, lightT - dt * 3);
      prompt(lightT > 0 ? '봉화 피우는 중 · 움직이면 멈춘다' : (G.inVR ? '지도 든 손 그립을 쥐고 있으면' : 'E 누르고 있기 ·') + ' 봉화를 올려 ' + x.name + ' 부르기', lightT / HOLDT);
      if (lightT >= HOLDT) { lightT = 0; prompt('', 0); lightUp(f, P.team, x, P); }
    } else { lightT = 0; if (bar && !bar.hidden) prompt('', 0); }
    if (tag) {
      tag.visible = !!f && fd >= REACH;
      if (tag.visible) {
        const sig = f.i + '/' + (fd < 100 ? Math.round(fd / 5) * 5 : Math.round(fd / 20) * 20), k = Math.max(1, fd / 9.5);
        if (sig !== tagSig) {
          const g = tag.userData.g; tagSig = sig;
          g.clearRect(0, 0, 256, 112); flame(g, 128, 34, 30); g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = '#0c1418'; g.stroke(); g.fillStyle = '#ffffff'; g.fill();
          g.fillStyle = 'rgba(10,18,22,.74)'; g.fillRect(40, 70, 176, 40); g.fillStyle = '#eef3f1'; g.font = '800 25px ' + G.FB; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('봉화대 ' + sig.split('/')[1] + ' m', 128, 91, 168);
          tag.userData.tex.needsUpdate = true;
        }
        tag.position.set(f.x, f.y + 2.1, f.z); tag.scale.set(1.15 * k, 0.5 * k, 1);
      }
    }
    burn();
    for (const q of fires) if (q.lit >= 0 && clock - q.lit < 40 && (q.puff -= dt) <= 0) { q.puff = 0.22; G.puff(q.x, q.y + 1.9, q.z, 1, 0.62, 0.2, 2, 1.4); }
    if (!G.puppet()) helpers(dt);
  }
  /* 쓰러진 사람의 봇 동료: 싸움이 없으면 가까운 봉화대로 가서 불을 올린다 */
  function helpers(dt) {
    if ((helpT -= dt) > 0) return;
    helpT = 0.5;
    if (!G.fireMode()) return;
    let hum = null;
    if (!P.alive && G.result && G.result.pending) hum = P; else for (const o of G.others) if (!G.solo && !o.alive && o.out && !gone(o) && o.team >= 0 && G.sqStanding(o.team, o)) hum = o;
    if (!hum || used[hum.team]) { helper = null; return; }
    const ok = (b) => b.alive && !b.down && !b.fall && !(b.mode === 'fight' && b.sees);
    /* 가던 동료가 8초 넘게 싸움에 묶이면 손이 빈 다른 동료가 대신 간다 */
    if (helper) helper.busy = ok(helper.b) ? 0 : (helper.busy || 0) + 0.5;
    if (!helper || !helper.b.alive || helper.b.down || helper.b.team !== hum.team || (helper.busy > 8 && G.bots.some((b) => b !== helper.b && b.team === hum.team && ok(b)))) {
      let best = null;
      for (const b of G.bots) if (b.team === hum.team && ok(b)) for (const f of fires) { const d = Math.hypot(f.x - b.x, f.z - b.z); if (d < 700 && !G.outsideZone(f.x, f.z) && (!best || d < best.d)) best = { b: b, f: f, d: d, t: 0 }; }
      if (best || !helper || !helper.b.alive || helper.b.down) helper = best; else best = null;
      if (best && G.sqSay) G.sqSay(best.b, '봉화를 올리러 간다');
    }
    if (!helper) return;
    const b = helper.b, f = helper.f, d = Math.hypot(f.x - b.x, f.z - b.z);
    if (G.outsideZone(f.x, f.z)) { helper = null; return; }
    if (ok(b)) b.ping = { x: f.x + (b.slot % 2 ? -1.6 : 1.6), z: f.z, t: G.now - 6 };
    for (const o of G.bots) if (o !== b && o.team === b.team && ok(o) && d < 60) o.ping = { x: f.x + (o.slot % 2 ? 3 : -4), z: f.z + 3.5, t: G.now - 6 };
    if (d < 4.2) { helper.t += 0.5; if (helper.t >= HOLDT) { helper = null; lightUp(f, b.team, hum, b); } } else helper.t = 0;
  }
  G.fireHelper = () => helper;

  /* ── 남은 수 알림 ── 다섯·둘은 combat.js가 알린다. 분대전에서는 combat.js가 분대가 끝날 때마다 남은 수를 알리므로, 그 셈이 돌지 않는 화면(남이 굴리는 판)에서만 여기서 알린다 */
  function leftTick() {
    if (G.state !== 'play' || !P.alive || G.mode().room) return;
    const n = SQ.on ? G.squadsAlive() : G.aliveCount();
    if (leftWas > 0 && n < leftWas) {
      const u = SQ.size === 2 ? '조' : '분대';
      if (SQ.on) { if (G.puppet()) { if (n === 2) G.feed('상대 ' + u + ' 하나만 남았다', 'zone'); else if (n > 2) G.feed(u + ' 하나 전멸 · 남은 ' + u + ' ' + n, 'info'); } }
      else for (const k of [10, 3]) if (leftWas > k && n <= k && n > 2) { G.feed(n + '명 남았다', 'zone'); break; }
    }
    leftWas = n;
  }

  /* ── 마지막 처치의 느린 장면 ── PC에서 혼자 하는 판만. G.slowK는 main.js가 한 프레임의 시간에 곱한다 */
  let fin = null, finOk = false;
  G.slowK = 1;
  G.on('ready', () => {
    const e0 = G.endMatch, f0 = G.finishMatch, h0 = G.hurtPlayer, b0 = G.hurtBot, m0 = G.recordMatch;
    G.hurtBot = function (b, dmg, by, zone, done) { const was = b.alive ? Math.max(0, b.hp) : 0; b0(b, dmg, by, zone, done); if (was > 0 && by) note(b, by, Math.min(was, HIT.dmg)); };
    G.hurtPlayer = function (dmg, by, how, zone, done) { if (!fin) h0(dmg, by, how, zone, done); };
    G.recordMatch = function (R) { R.size = SQ.on ? SQ.size : 1; R.mode = G.mode().key; R.label = G.modeLabel(R.mode, R.size); R.assists = P.assists || 0; if (G.modeLog) G.modeLog(R.mode, R.rank, R.win, R.kills); return m0(R); };
    G.endMatch = function (win) {
      if (fin || G.state !== 'play') return;
      if (win && !finOk && !G.inVR && (G.solo || !N.live) && !G.noSlow) { fin = { t: performance.now(), n: 0 }; G.slowK = 0.22; veil(true); return; }
      if (!win && G.canBack(P)) {
        const t = queue(P);
        e0(false);
        if (G.result && G.result.pending) { G.result.back = t; G.feed(Math.round(t) + '초 뒤 하늘에서 다시 내려간다', 'zone'); } else drop1(P);
        return;
      }
      e0(win);
    };
    G.finishMatch = function (win) { drop1(P); f0(win); };
  });
  let veilEl = null;
  function veil(on) {
    if (!veilEl) { veilEl = document.createElement('div'); veilEl.id = 'finveil'; veilEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;background:linear-gradient(#0a1216 0 9%,transparent 9% 91%,#0a1216 91%)'; document.body.appendChild(veilEl); }
    veilEl.style.opacity = on ? '1' : '0';
    const h = document.getElementById('hud');                  // 위아래 띠에 화면 글자가 잘려 보이지 않게 잠깐 숨긴다
    if (h) { h.style.transition = on ? 'opacity .2s' : ''; h.style.opacity = on ? '0' : ''; }
  }

  /* ── 매 프레임 ── */
  G.on('match', () => {
    ST.clear(); crew.length = 0; waits.length = 0; clock = 0; scanT = sendT = tabT = 0; leftWas = -1; phWas = 0; P.assists = 0; helper = null; lightT = 0; if (fin) veil(false); fin = null; G.slowK = 1; tagSig = '';
    for (const k in used) delete used[k];
    for (const f of fires) f.lit = -1;
    if (column) column.visible = blaze.visible = false;
  });
  G.on('title', () => { waits.length = 0; if (column) column.visible = blaze.visible = false; if (tag) tag.visible = false; if (bar) bar.hidden = true; });
  G.on('init', build);
  G.on('tick', (dt) => {
    if (fin) {                                                 // 1.1초(화면의 시간) 동안 느리게 보고 이긴 것으로 끝낸다
      fin.n++;
      if (performance.now() - fin.t > 1100 || fin.n > 170 || G.state !== 'play') { fin = null; G.slowK = 1; veil(false); finOk = true; if (G.state === 'play') G.endMatch(true); finOk = false; }
      return;
    }
    if (!G.simLive() || G.state === 'room' || G.state === 'title' || G.state === 'lobby') { if (tag && tag.visible) tag.visible = false; if (bar && !bar.hidden) bar.hidden = true; return; }
    clock += dt;
    if (waits.length || rule()) backTick(dt);
    fireTick(dt);
    if ((scanT -= dt) > 0) return;
    scanT = 0.3;
    for (const x of people(crowd)) { const r = rec(x); if (lives(x)) { r.seen = true; r.out = -1; } else if (r.seen && r.out < 0) r.out = clock; }
    leftTick();
    if (!N.live || G.solo || !N.inMatch) return;
    if ((sendT += 0.3) > 4.5) { sendT = 0; N.send({ t: 'mst', k: P.kills, a: P.assists || 0, d: Math.round(P.dealt) }); }
    if (N.isHost && (tabT += 0.3) > 12) { tabT = 0; const l = []; for (const b of G.bots) if (b.team !== -2) { const r = rec(b); l.push([b.id, b.kills || 0, r.a, Math.round(r.d), r.out < 0 ? -1 : Math.round(r.out)]); } N.send({ t: 'bst', l: l }); }
  });
  N.handlers.mst = (d, p) => { if (!p || !N.inMatch) return; const r = rec(p); r.k = d.k | 0; r.a = d.a | 0; r.d = d.d | 0; };
  N.handlers.bst = (d) => { if (!N.inMatch || N.isHost) return; for (const e of d.l || []) { const b = G.bots[e[0]]; if (b) { const r = rec(b); r.k = e[1]; r.a = e[2]; r.d = e[3]; r.seen = true; if (!b.alive && e[4] >= 0) r.out = e[4]; } } };
  G.matchClock = () => clock;
  G.modeDev = { queue: queue, waits: waits, light: lightUp, used: used, meBack: meBack, r1: r1 };
})();
