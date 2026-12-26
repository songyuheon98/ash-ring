/* 잿빛 고리 · combat — 탄 궤적, 불꽃, 명중 판정, 피해, 소식 */
(function () {
  'use strict';
  const G = window.G;
  const TR = 28, tracers = [], NP = 220;
  const pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP);
  const va = new THREE.Vector3(), vb = new THREE.Vector3();
  let trI = 0, pI = 0, pPos, pCol, points;
  G.pings = [];      // 지도에 뜨는 총성 {x,z,t}
  G.feedLog = [];    // 소식 {text,kind,t}
  G.STORM = { name: '재 폭풍', isStorm: true, alive: true };

  G.initCombat = function () {
    zeroStats();
    const geo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < TR; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.visible = false; m.frustumCulled = false;
      G.scene.add(m); tracers.push({ m: m, life: 0 });
    }
    pPos = new Float32Array(NP * 3).fill(-999); pCol = new Float32Array(NP * 3);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pg.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    points = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.13, map: G.softTex(), vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }));   // 네모 말고 둥근 알갱이
    points.frustumCulled = false;
    G.scene.add(points);
    if (G.initBullets) G.initBullets();                         // 날아가는 총알(shoot.js)
  };
  G.resetCombat = function () { G.pings.length = 0; G.feedLog.length = 0; G.feedDirty = true; };

  G.tracer = function (ax, ay, az, bx, by, bz, color) {
    va.set(ax, ay, az); vb.set(bx, by, bz);
    const len = va.distanceTo(vb);
    if (len < 0.3) return;
    const t = tracers[trI]; trI = (trI + 1) % TR;
    t.m.position.copy(va).add(vb).multiplyScalar(0.5); t.m.lookAt(vb); t.m.scale.set(0.022, 0.022, len);
    t.m.material.color.setHex(color || 0xffd9a0); t.m.material.opacity = 0.9; t.m.visible = true; t.life = 0.09;
  };
  /* 작은 불꽃·먼지 n개 */
  G.puff = function (x, y, z, r, g, b, n, sp) {
    for (let i = 0; i < n; i++) {
      const k = pI * 3;
      pLife[pI] = 0.25 + Math.random() * 0.3; pI = (pI + 1) % NP;
      pPos[k] = x; pPos[k + 1] = y; pPos[k + 2] = z;
      pVel[k] = (Math.random() - 0.5) * sp; pVel[k + 1] = Math.random() * sp * 0.8; pVel[k + 2] = (Math.random() - 0.5) * sp;
      pCol[k] = r; pCol[k + 1] = g; pCol[k + 2] = b;
    }
  };
  G.updateCombat = function (dt) {
    for (const t of tracers) if (t.life > 0) {
      t.life -= dt; t.m.material.opacity = Math.max(0, t.life / 0.09) * 0.9;
      if (t.life <= 0) t.m.visible = false;
    }
    for (let i = 0; i < NP; i++) {
      if (pLife[i] <= 0) continue;
      const k = i * 3;
      pLife[i] -= dt;
      if (pLife[i] <= 0) { pPos[k + 1] = -999; continue; }
      pVel[k + 1] -= 6 * dt;
      pPos[k] += pVel[k] * dt; pPos[k + 1] += pVel[k + 1] * dt; pPos[k + 2] += pVel[k + 2] * dt;
    }
    points.geometry.attributes.position.needsUpdate = true;
    points.geometry.attributes.color.needsUpdate = true;
    while (G.pings.length && G.now - G.pings[0].t > 3) G.pings.shift();
  };

  /* ── 누구의 어디에 닿는가 ── 몸은 hitvol.js의 캡슐(지금 취한 자세 그대로). 가까운 공으로 먼저 거르므로 탄이 곁을 지나는 사람만 셈한다.
     who: 쏜 사람(그의 분대원은 맞지 않고 탄이 지나간다), only: 이 사람만 본다(봇이 쏜 탄), lead: 탄이 이 구간을 나는 시간(초). 0이 아니면 그동안 표적이 움직일 몫을 셈에 넣는다. 결과 NB는 돌려쓴다 */
  const NB = { t: Infinity, bot: null, part: '', k: 1, limb: '', back: false, side: -1 }, sh = { x: 0, y: 0, z: 0 };
  function tryBody(b, ox, oy, oz, dx, dy, dz, lead) {
    const max = Math.min(NB.t, NB.len);
    let R, sc = 1;
    if (lead > 0 && G.shiftOf(b, sh, lead) && sh.x * sh.x + sh.y * sh.y + sh.z * sh.z > 1e-6) {
      if (G.nearBody.pre) { ox += sh.x; oy += sh.y; oz += sh.z; }      // 표적은 이미 이 구간의 끝자리로 옮겨 가 있다: 떠난 자리에서부터 셈한다
      const L = NB.len, ex = dx * L - sh.x, ey = dy * L - sh.y, ez = dz * L - sh.z, l = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1;
      sc = L / l;                                              // 표적이 서 있는 틀에서 본 구간의 길이는 조금 다르다
      R = G.rayBody(b, ox, oy, oz, ex / l, ey / l, ez / l, max / sc);
    } else R = G.rayBody(b, ox, oy, oz, dx, dy, dz, max);
    if (R.t * sc < NB.t) { NB.t = R.t * sc; NB.bot = b; NB.part = R.part; NB.k = R.k; NB.limb = R.limb; NB.back = R.back; NB.side = R.side; }
  }
  /* lead: 구간을 나는 시간(초). 그동안 표적이 움직일 몫을 셈한다. G.nearBody.pre가 참이면 표적이 이번 프레임에 이미 움직인 뒤다(봇을 옮긴 다음에 도는 'tick'에서) */
  G.nearBody = function (ox, oy, oz, dx, dy, dz, len, who, only, lead) {
    NB.t = Infinity; NB.bot = null; NB.part = ''; NB.k = 1; NB.limb = ''; NB.back = false; NB.side = -1; NB.len = len;
    if (only) { if (only.alive) tryBody(only, ox, oy, oz, dx, dy, dz, lead); return NB; }
    const room = G.state === 'room', by = who || G.player, B = room ? G.dummies : G.bots, O = G.others;      // 대기실에서는 훈련 표적만 맞는다(아래 섬의 봇은 건드리지 않는다)
    if (B) for (let i = 0; i < B.length; i++) { const b = B[i]; if (b.alive && b !== who && !b.hide && (room || !G.mate(b, by))) tryBody(b, ox, oy, oz, dx, dy, dz, lead); }
    for (let i = 0; i < O.length; i++) { const b = O[i]; if (b.alive && b.seen && !G.mate(b, by)) tryBody(b, ox, oy, oz, dx, dy, dz, lead); }      // 다른 플레이어도 맞는다
    return NB;
  };
  /* 광선이 처음 닿는 것(세계 또는 사람). 뚫지 않는다: 거리 재기, 핀 찍기, 가리킨 상대 알아보기에 쓴다. 탄은 pierce.js의 G.trace로 난다. 결과 객체는 재사용한다 */
  const hit = { t: 0, bot: null, head: false, zone: 'body', part: '' };
  G.hitscan = function (ox, oy, oz, dx, dy, dz, range, ignore) {
    const w = G.rayWorld(ox, oy, oz, dx, dy, dz, range), n = G.nearBody(ox, oy, oz, dx, dy, dz, w, ignore, null, 0), on = n.bot && n.t < w;
    hit.t = on ? n.t : w; hit.bot = on ? n.bot : null; hit.part = on ? n.part : ''; hit.zone = on ? G.coarse(n.part) : 'body'; hit.head = on && hit.zone === 'head';
    return hit;
  };

  G.aliveCount = function () {
    let n = G.player.alive ? 1 : 0;
    for (const b of G.bots) if (b.alive) n++;
    if (!G.solo) for (const o of G.others) if (o.alive) n++;    // 혼자 하는 판에는 서버의 다른 사람을 세지 않는다
    return n;
  };
  /* 혼자 할 때의 기본값. 멀티플레이(net.js)가 붙으면 바꿔 끼운다 */
  G.others = [];
  G.applyHit = function (t, dmg, zone) { G.hurtBot(t, dmg, G.player, zone); G.hitDone(t); };
  G.dropItem = function (kind, x, z, extra) { return G.spawnItem(kind, x, z, extra); };
  G.puppet = () => false;
  G.simLive = () => G.state === 'play';
  /* 혼자(분대전이면 우리 분대만) 남았으면 이긴다. 멀티에서는 시작 5초 뒤부터 센다: 다른 사람 상태가 도착할 시간 */
  G.checkWin = function () {
    if (G.state !== 'play' || !G.player.alive || (G.net && G.net.live && G.matchT <= 5)) return;
    if (G.sq.on ? G.squadsAlive() === 1 : G.aliveCount() === 1) G.endMatch(true);
  };

  /* ── 부위 ── 배율은 한 발에 한 번만 곱한다(hurtBot·hurtPlayer의 done이 참이면 이미 곱한 피해다).
     hitvol.js의 부위 이름(head face neck chest belly arm hand thigh shin foot)과 예전 이름(head body limb blast)을 모두 받는다. 알림과 기록에는 큰 갈래(G.coarse)로 적힌다 */
  G.ZONE = { head: 2.1, body: 1, limb: 0.65, blast: 1, face: 2.1, neck: 1.7, chest: 1.05, belly: 0.98, thigh: 0.72, arm: 0.65, shin: 0.6, hand: 0.5, foot: 0.5 };
  const ROUGH = { head: 'head', face: 'head', neck: 'head', chest: 'body', belly: 'body', body: 'body', blast: 'blast', limb: 'limb', arm: 'limb', hand: 'limb', thigh: 'limb', shin: 'limb', foot: 'limb' };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  G.zoneOf = (z) => (z === true ? 'head' : typeof z === 'string' && has(ROUGH, z) ? z : 'body');     // 예전 표기(true 머리, false 몸통)와 네트워크에서 온 값도 받는다
  G.coarse = (z) => ROUGH[G.zoneOf(z)];
  /* 봇의 총알이 사람을 맞혔을 때의 배율: 머리는 너그럽게 */
  const EASY = { head: 1.5, face: 1.5, neck: 1.3 };
  G.botZone = (z) => EASY[G.zoneOf(z)] || G.ZONE[G.zoneOf(z)];
  /* 방탄이 가리는 몫: 방탄모는 머리(얼굴은 단계가 오를수록 더), 조끼는 가슴과 배, 3단계 조끼는 목깃과 어깨받이로 목과 팔도 조금. 다리·손·발은 막지 못한다 */
  const FACE = [0, 0.35, 0.6, 0.9];
  function cover(z, helmLv, vestLv) {
    return z === 'head' ? 1 : z === 'face' ? FACE[helmLv] || 0.6 : z === 'neck' ? (vestLv > 2 ? 0.6 : 0) : z === 'arm' ? (vestLv > 2 ? 0.35 : 0) : z === 'body' || z === 'chest' || z === 'belly' || z === 'blast' ? 1 : 0;
  }
  G.armorCover = cover;
  /* 조끼는 몸통·폭발을, 방탄모는 머리를 막는다. 막은 만큼 닳고, 바닥나면 부서진다(G.armorBroke에 무엇이 부서졌는지). 남은 피해를 돌려준다 */
  G.armorBroke = '';
  G.armorCut = function (t, dmg, zone) {
    const z = G.zoneOf(zone), helm = z === 'head' || z === 'face', c = cover(z, t.helmLv || 2, t.vestLv || 2);
    G.armorBroke = '';
    if (!(c > 0)) return dmg;
    const have = (helm ? t.helm : t.armor) || 0;
    if (!(have > 0)) return dmg;
    const T = helm ? G.ARMOR.helm : G.ARMOR.vest, a = Math.min(have, dmg * c * (T[(helm ? t.helmLv : t.vestLv) || 2] || T[2]).cut), left = have - a < 0.5 ? 0 : have - a;
    if (helm) t.helm = left; else t.armor = left;
    if (!left) { G.armorBroke = helm ? 'helm' : 'vest'; if (helm) t.helmLv = 0; else t.vestLv = 0; }
    return dmg - a;
  };
  /* 남이 굴리는 상대(다른 사람, 방장의 봇)는 방탄이 얼마나 닳았는지 모른다: 보이는 단계로 어림한 피해를 화면 숫자에 쓴다(보내는 피해는 그대로다) */
  G.guessDmg = function (t, dmg, zone) {
    const z = G.zoneOf(zone), helm = z === 'head' || z === 'face', lv = (helm ? t.helmLv : t.vestLv) || 0, T = helm ? G.ARMOR.helm : G.ARMOR.vest;
    return lv > 0 && T[lv] ? dmg * (1 - cover(z, t.helmLv || 0, t.vestLv || 0) * T[lv].cut) : dmg;
  };
  function breakSound(dist, pan) { if (G.audio.armorBreak) G.audio.armorBreak(dist, pan); else { G.audio.clink(dist, pan); G.audio.clink(dist * 0.6, pan); } }
  /* 마지막 한 발의 결과(applyHit·hurtBot이 채운다. 객체는 재사용) */
  const HIT = (G.hitInfo = { dmg: 0, zone: 'body', kill: false, broke: '', knock: false }), evHit = { t: null, dmg: 0, zone: 'body', part: '', dist: 0, kill: false, broke: '', knock: false };
  G.hitW = null; G.hitDist = 0; G.hitHold = false;           // 지금 처리하는 탄의 총과 날아간 거리(shoot.js가 넣는다). hitHold면 'hit' 알림을 shoot.js가 모아서 보낸다
  /* 누가 무엇으로 어디를 몇 m에서 맞혔는지 상대에게 적어 둔다(처치 알림에 쓴다) */
  G.markHit = function (t, by, part) {
    const z = G.coarse(part);
    t.hitBy = by; t.hitZ = z; t.hitPart = part; t.hitAt = G.now; t.hitW = z === 'blast' ? 'nade' : by.isPlayer ? G.hitW : by.weapon || null;
    t.hitD = by.isPlayer && G.hitW ? G.hitDist : by.x !== undefined ? Math.hypot(by.x - t.x, by.z - t.z) : 0;
  };
  G.noteDmg = function (z, dmg) {                              // 무기별 준 피해(P.byW)
    const w = G.hitW || (z === 'blast' ? 'nade' : null), P = G.player;
    if (w && G.state === 'play') P.byW[w] = (P.byW[w] || 0) + dmg;
  };
  G.emitHit = function (t, dmg, zone, dist, kill, broke, knock) {   // zone에는 부위 이름이 와도 된다. 듣는 쪽은 zone(큰 갈래)이나 part(부위)를 골라 쓴다
    evHit.t = t; evHit.dmg = dmg; evHit.zone = G.coarse(zone); evHit.part = G.zoneOf(zone); evHit.dist = dist; evHit.kill = kill; evHit.broke = broke; evHit.knock = !!knock;
    G.emit('hit', evHit);
  };
  G.hitDone = function (t) { if (!G.hitHold && HIT.dmg > 0) G.emitHit(t, HIT.dmg, HIT.zone, Math.hypot(t.x - G.player.hx, t.z - G.player.hz), HIT.kill, HIT.broke, HIT.knock); };
  const zeroStats = () => { G.player.headKills = 0; G.player.longKill = 0; G.player.byW = {}; };
  G.on('match', zeroStats);

  G.hurtBot = function (b, dmg, by, zone, done) {
    const z = G.zoneOf(zone), P = G.player;
    HIT.dmg = 0; HIT.zone = z; HIT.kill = false; HIT.broke = ''; HIT.knock = false;
    if (!b.alive) return;
    if (!done) dmg *= G.ZONE[z];
    if (!by || !by.isStorm) {
      dmg = G.armorCut(b, dmg, z); HIT.broke = G.armorBroke;
      if (HIT.broke) {                                          // 조끼·방탄모가 부서지면 그 자리에서 밝은 파편이 튄다
        const y = b.y + (b.down ? 0.5 : HIT.broke === 'helm' ? 1.66 : 1.2) * (b.crouch && !b.down ? 0.73 : 1), d = Math.hypot(b.x - P.hx, b.z - P.hz);
        if (d < 160) { G.puff(b.x, y, b.z, 1, 0.9, 0.55, 12, 5.5); G.puff(b.x, y, b.z, 0.45, 0.55, 0.75, 8, 3.2); }
        if (d < 45 || (by && by.isPlayer)) breakSound(by && by.isPlayer ? Math.min(d, 8) : d, G.panTo(b.x, b.z));
      }
    }
    b.hp -= dmg; HIT.dmg = dmg;
    if (by && !by.isStorm) { b.alertBy = by; b.alertT = 5; b.flinchT = 0.16; G.markHit(b, by, z); if (by.isPlayer) G.noteDmg(z, dmg); }      // 맞으면 움찔한다
    if (b.hp > 0) return;
    if (G.sqKnock(b, by)) { HIT.knock = true; b.dnBy = b.hitBy; b.dnW = b.hitW; b.dnZ = b.hitZ; b.dnD = b.hitD; }     // 분대전: 서 있는 분대원이 있으면 먼저 기절한다
    else { HIT.kill = true; G.killBot(b, by); }
  };
  /* 처치의 내력: 마지막으로 맞힌 기록(기절시킨 뒤 피가 빠져 끝났으면 기절시킨 순간의 기록)을 찾는다 */
  const KS = (G.killSrc = { w: null, z: 'body', d: 0 });
  G.findKill = function (b, by, w0) {
    if (by && b.hitBy === by) { KS.w = b.hitW; KS.z = b.hitZ; KS.d = b.hitD; }
    else if (by && b.dnBy === by) { KS.w = b.dnW; KS.z = b.dnZ; KS.d = b.dnD; }
    else { KS.w = w0 || (by && !by.isPlayer && by.weapon) || null; KS.z = 'body'; KS.d = 0; }
    return G.WEAPONS[KS.w] ? KS.w : null;                      // 소식 줄에 그릴 총(총이 아니면 그림 없이)
  };
  G.noteKill = function (b, by, mine) {                        // findKill 다음에 부른다: 전적을 적고 알린다
    const P = G.player;
    if (mine && G.WEAPONS[KS.w]) { if (KS.z === 'head') P.headKills++; P.longKill = Math.max(P.longKill, Math.round(KS.d)); }
    G.emit('kill', { b: b, by: by || null, mine: mine, weapon: KS.w, zone: KS.z, dist: KS.d });
  };
  G.killBot = function (b, by) {
    if ((!by || by.isStorm) && b.downBy) by = b.downBy;       // 기절한 채 피가 빠져 쓰러지면 기절시킨 쪽의 처치다
    const wreck = !by && !!b.ride;
    if (b.ride) G.botLeave(b);                                // 차에 타고 있었으면 내려놓는다
    b.alive = false; b.deadT = 0; b.target = null; b.down = false; b.downBy = null; b.revK = 0;
    const mine = !!(by && by.isPlayer), gunId = G.findKill(b, by && by.isStorm ? null : by, wreck ? 'vehicle' : null), kw = KS.w, kz = KS.z, kd = KS.d;     // 아래에서 다른 봇이 이어 쓰러지면 KS가 덮어써진다
    if (by && by.isBot) by.kills = (by.kills || 0) + 1;
    G.feed((by ? by.name : wreck ? '차량 사고' : '사고') + ' ▸ ' + b.name, mine ? 'kill' : 'info', gunId);
    if (mine) { G.player.kills++; G.audio.kill(); if (G.haptic) G.haptic('right', 1, 120); G.killMarkT = 0.5; G.missionAdd('kills', 1); }
    const left = G.aliveCount(), SQ = G.sq;
    if (SQ.on) {
      if (G.mate(b, G.player)) G.feed('동료 ' + b.name + ' 쓰러짐', 'dead');
      G.sqWipe(b.team);                                       // 서 있는 사람이 없어진 분대는 함께 끝난다
      const sl = G.squadsAlive();
      if (!G.sqAlive(b.team) && G.player.alive && G.state === 'play' && sl !== SQ.lastLeft) {
        SQ.lastLeft = sl;
        const u = G.teamWord();
        if (sl === 2) G.feed('상대 ' + u + ' 하나만 남았다', 'zone'); else if (sl > 2) G.feed(u + ' 하나 전멸 · 남은 ' + u + ' ' + sl, 'info');
      }
    } else if (G.player.alive && (left === 5 || left === 2)) G.feed(left === 2 ? '마지막 상대만 남았다' : '다섯 명 남았다', 'zone');
    if (G.dropLoot) G.dropLoot(b);                            // 지니고 있던 것을 담은 꾸러미(items.js)
    else {
      const r = Math.random();
      G.dropItem(r < 0.5 ? (G.AMMO && G.WEAPONS[b.weapon] && G.WEAPONS[b.weapon].ammo ? G.AMMO[G.WEAPONS[b.weapon].ammo].kind : 'ammo') : r < 0.72 ? 'med' : r < 0.86 ? 'armor' : 'nade', b.x, b.z);
      if (b.weapon !== 'pistol' && Math.random() < 0.6) G.dropItem(b.weapon, b.x + 0.9, b.z + 0.5);
    }
    const N = G.net;
    if (N && N.isHost && N.live) N.send({ t: 'bdead', b: b.id, n: b.name, by: mine ? N.name || '방장' : by ? by.name : '?', byId: by && by.isRemote ? by.id : mine ? N.id : 0,
      w: gunId || '', z: kz });
    KS.w = kw; KS.z = kz; KS.d = kd; G.noteKill(b, by, mine);
    G.checkWin();
  };
  /* how: 무엇에 맞았는지(없으면 쏜 상대의 무기 이름). 결과 화면에 누구에게·무엇으로·몇 m에서 쓰러졌는지 보여 준다.
     zone을 모르는 봇의 총알은 부위를 뽑는다: 머리 12%(배율은 1.5로 너그럽게), 팔다리 25%, 나머지 몸통. 'roll'이면 꼭 뽑는다. 폭풍은 방탄을 무시한다 */
  const evHurt = { dmg: 0, by: null, zone: 'body', part: '', broke: '' };
  G.hurtPlayer = function (dmg, by, how, zone, done) {
    const P = G.player;
    if (!P.alive || G.state !== 'play') return;
    const roll = zone === 'roll' || (zone === undefined && by && by.isBot && !how), r = roll ? Math.random() : 0;
    const z = roll ? (r < 0.12 ? 'head' : r < 0.37 ? 'limb' : 'body') : zone === undefined && how === '수류탄' ? 'blast' : G.zoneOf(zone);
    G.armorBroke = '';
    if (!by || !by.isStorm) {
      if (!done || roll) dmg *= roll || (by && by.isBot) ? G.botZone(z) : G.ZONE[z];
      dmg = G.armorCut(P, dmg, z);
    }
    const broke = G.armorBroke;
    P.hp -= dmg; P.hurtT = 0.5; P.taken += dmg;
    P.lastBy = by ? by.name : ''; P.lastById = by && by.isRemote ? by.id : 0; P.lastW = by && G.WEAPONS[by.weapon] ? by.weapon : '';     // 마지막으로 나를 쏜 총(처치 소식에 그림으로)
    P.lastHow = how || (by && by.weapon && G.WEAPONS[by.weapon] ? G.WEAPONS[by.weapon].name : '');
    P.lastDist = by && by.x !== undefined && !by.isStorm ? Math.round(Math.hypot(by.x - P.hx, by.z - P.hz)) : 0;
    if (by && !by.isStorm) {
      P.hurtFrom = Math.atan2(by.x - P.hx, by.z - P.hz); P.hurtDirT = 1.2;
      G.audio.hurt();
      if (G.haptic) { G.haptic('left', 0.8, 90); G.haptic('right', 0.8, 90); }
    }
    if (broke) {
      breakSound(0, 0); G.feed(broke === 'helm' ? '방탄모 파손' : '방탄조끼 파손', 'dead');
      if (G.haptic) { G.haptic('left', 1, 160); G.haptic('right', 1, 160); }
    }
    evHurt.dmg = dmg; evHurt.by = by || null; evHurt.zone = G.coarse(z); evHurt.part = z; evHurt.broke = broke;
    G.emit('hurt', evHurt);
    if (by && (by.isBot || by.isRemote)) G.sqFocus(by);        // 분대전: 나를 쏜 적을 분대원 봇이 함께 노린다
    if (P.hp <= 0 && G.sqKnock(P, by)) return;                // 분대전: 서 있는 분대원이 있으면 기절해서 일으켜 주기를 기다린다
    if (P.hp <= 0 && by && by.isBot) by.kills = (by.kills || 0) + 1;
    if (P.hp <= 0) { P.hp = 0; P.alive = false; P.down = false; G.feed((by ? by.name : '?') + ' ▸ 나', 'dead'); G.endMatch(false); }
  };

  /* kind: info(남의 일) / kill / knock(기절시킴) / pick / zone / dead */
  G.feed = function (text, kind, w) {                          // w: 처치에 쓴 총(소식 줄에 그림으로 넣는다)
    G.feedLog.push({ text: text, kind: kind || 'info', t: G.now || 0, w: w || null });
    if (G.feedLog.length > 6) G.feedLog.shift();
    G.feedDirty = true;
    if (G.vrToast && kind && kind !== 'info') G.vrToast(text, kind);
    if (G.banner && (kind === 'zone' || kind === 'kill' || kind === 'knock')) {      // ' · ' 앞은 큰 글씨, 뒤는 작은 글씨
      const part = text.split(' · ');
      if (kind === 'zone') G.banner(part[0], part.slice(1).join(' · ')); else G.banner(kind === 'kill' ? '처치' : '기절시킴', part[0]);
    }
  };

  /* ── 휘두르고 던지는 것이 닿는 자리 ── (arsenal.js·xrprops.js·nade.js가 부른다) */
  const TOUCH = { part: 'body', x: 0, y: 0, z: 0, d: 0, back: false }, plain = (z) => (z === 'face' ? 'head' : z);
  /* 등 뒤에서 쳤는가: 상대가 보는 쪽과 내가 치는 쪽이 60도 안에서 같다 */
  G.fromBack = function (t) {
    const P = G.player, yaw = t.isPlayer ? Math.atan2(P.fx, P.fz) : t.g && t.g.rotation ? t.g.rotation.y : t.yaw || 0, x = t.x - P.hx, z = t.z - P.hz, l = Math.hypot(x, z);
    return !t.isTarget && !t.down && l > 0.2 && (x * Math.sin(yaw) + z * Math.cos(yaw)) / l > 0.5;
  };
  G.BACK = 1.4;                                               // 등 뒤에서 친 근접 공격의 배율
  /* 한 점에서 pad m 안에 있는 가장 가까운 부위(없으면 null). VR에서 실제로 휘두른 날 끝·주먹에 쓴다 */
  G.touchPart = function (t, x, y, z, pad) {
    const L = G.hitParts(t); let best = pad, got = null;
    for (let i = 0; i < L.length; i++) {
      const c = L[i], ux = c.bx - c.ax, uy = c.by - c.ay, uz = c.bz - c.az, l2 = ux * ux + uy * uy + uz * uz, k = l2 > 1e-9 ? G.clamp(((x - c.ax) * ux + (y - c.ay) * uy + (z - c.az) * uz) / l2, 0, 1) : 0;
      const d = Math.hypot(x - c.ax - ux * k, y - c.ay - uy * k, z - c.az - uz * k) - c.r;
      if (d < best) { best = d; got = plain(c.part); }
    }
    return got;
  };
  /* 휘두른 호: o에서 d 쪽을 본 채 왼쪽(+)·오른쪽(-)으로 lo~hi 라디안을 쓸고 지나간 날(길이 reach)이 처음 닿는 부위. 날은 조금 비스듬히 내려온다. 닿지 않으면 null */
  G.bladeHit = function (t, o, d, lo, hi, reach) {
    const l = Math.hypot(d.x, d.y, d.z) || 1, dx = d.x / l, dy = d.y / l, dz = d.z / l;
    let bt = Infinity;
    for (let a = 0; a <= 4; a++) {
      const th = lo - 0.12 + ((hi - lo + 0.24) * a) / 4, c = Math.cos(th), n = Math.sin(th), x = dx * c + dz * n, z = dz * c - dx * n;
      for (let e = -1; e <= 1; e++) {
        const y = dy + e * 0.13, q = Math.hypot(x, y, z), r = G.rayBody(t, o.x, o.y, o.z, x / q, y / q, z / q, reach, 0.05), w = r.t + Math.abs(e) * 0.12 + (r.k < 1 ? 0.25 : 0);      // 팔에 걸리기보다 몸통에 닿은 줄을 먼저 친다
        if (w < bt) { bt = w; TOUCH.part = plain(r.part); TOUCH.x = o.x + (x / q) * r.t; TOUCH.y = o.y + (y / q) * r.t; TOUCH.z = o.z + (z / q) * r.t; TOUCH.d = r.t; }
      }
    }
    if (!(bt < Infinity)) return null;
    TOUCH.back = G.fromBack(t);
    return TOUCH;
  };
  /* 던진 물건이 날아가다 몸에 맞는다: 조금 아프고(6~12), 힘을 잃고 발치에 떨어진다. nade.js가 한 걸음(H초)마다 부른다 */
  G.throwBump = function (g, dt) {
    if (g.ghost || g.age < 0.06) { g.bump = false; return; }
    const sp = Math.hypot(g.vx, g.vy, g.vz);
    if (g.bump || sp < 6 || !g.owner || !g.owner.isPlayer) return;
    const n = G.nearBody(g.x, g.y, g.z, g.vx / sp, g.vy / sp, g.vz / sp, sp * dt + 0.06, g.owner, null, 0);
    if (!n.bot || !(n.t <= sp * dt + 0.06)) return;
    const b = n.bot;
    g.bump = true; g.vx *= -0.18; g.vz *= -0.18; g.vy = Math.min(1.2, Math.abs(g.vy) * 0.3);
    if (G.landHit) G.landHit(b, 'body', G.clamp(sp * 0.6, 6, 12), g.age * sp, null, g.x, g.y, g.z);
  };

  /* ── 여럿이 할 때 누가 옳은가 ──
     1. 맞았는지는 쏜 사람이 정한다: 쏜 사람 화면에 보인 그 자세의 몸을 맞혔으면 맞은 것이다(늦게 온 위치 때문에 억울하지 않게).
     2. 얼마나 아픈지(방탄·체력·기절)는 맞은 사람이 정한다. 봇이 맞았으면 방장이 정한다. 쏜 쪽이 보내는 것은 부위 배율까지 곱한 피해와 부위 이름뿐이다.
     3. 받는 쪽은 '있을 수 없는 것'만 물리친다(G.hitCheck): 숫자가 아니거나 그 총으로 나올 수 없는 피해, 사거리 밖, 연사 속도·탄창으로 나올 수 없는 횟수, 같은 분대.
        두꺼운 벽 너머는 자리가 늦게 오는 몫을 봐준다: 앞뒤 좌우 0.7 m까지 다시 보아 모두 막혔을 때만 의심하고, 10초에 세 번째부터 물리친다(문과 널벽처럼 뚫리는 것은 막힌 것이 아니다).
     4. 봇이 사람을 맞힌 것은 방장이 정한다(bn이 붙은 알림). 받는 쪽은 크기만 본다. */
  const num = (v) => typeof v === 'number' && isFinite(v);
  function sight(p, t) {                                       // 두 사람 사이가 두껍게 막혀 있나: 한 줄이라도 통하면 보인 것으로 친다
    const px = p.x, py = p.y, pz = p.z, tx = t.isPlayer ? t.hx : t.x, ty = t.y, tz = t.isPlayer ? t.hz : t.z, l = Math.hypot(tx - px, tz - pz) || 1, sx = (-(tz - pz) / l) * 0.7, sz = ((tx - px) / l) * 0.7, hb = G.hitBox;
    let ok = l < 2.5;
    for (let i = 0; i < 6 && !ok; i++) {
      const s = i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : -1, ox = px + sx * s, oz = pz + sz * s, oy = py + (i < 3 ? 1.6 : 1.0), ex = tx + (i > 2 ? sx * s : 0), ez = tz + (i > 2 ? sz * s : 0), ey = ty + (t.down || t.prone ? 0.4 : i < 3 ? 1.5 : 0.8), dx = ex - ox, dy = ey - oy, dz = ez - oz, d = Math.hypot(dx, dy, dz) || 1;
      if (!G.trace) { ok = G.rayWorld(ox, oy, oz, dx / d, dy / d, dz / d, d) > d - 0.8; continue; }
      const r = G.trace(ox, oy, oz, dx / d, dy / d, dz / d, d, 'big', 1, p, t, 0);
      ok = r.end === 'body' || r.end === 'air' || r.t > d - 0.8 || r.end === 'car' || r.end === 'tire';
    }
    G.hitBox = hb;
    return ok;
  }
  G.badHits = 0;
  const no = (p, why) => { G.badHits++; if (p) p.hcNo = (p.hcNo || 0) + 1; G.emit('badhit', p, why); return false; };
  /* p가 보낸 알림 d(dmg, z, bn…)로 t(나 또는 방장이 굴리는 봇)를 다치게 해도 되는가 */
  G.hitCheck = function (p, d, t) {
    if (!d || !num(d.dmg) || !(d.dmg > 0) || (d.z !== undefined && typeof d.z !== 'string')) return no(p, 'form');
    if (d.bn !== undefined) return typeof d.bn === 'string' && d.dmg <= 240 && num(d.bx) && num(d.bz) ? true : no(p, 'form');      // 봇의 탄, 던진 것, 불, 차
    if (!p) return no(p, 'who');
    if (!p.alive && !(p.deadT < 1.5)) return no(p, 'dead');       // 쓰러지기 직전에 쏜 탄은 봐준다
    if (G.mate(p, t)) return no(p, 'mate');
    const z = G.zoneOf(d.z), now = G.now, Q = p.hc || (p.hc = { w: '', w0: '', wT: -99, tok: 0, mag: 0, t: now, wall: 0, wallT: -99 });
    if (z === 'blast') return d.dmg <= 160 ? true : no(p, 'dmg');
    const id = G.WEAPONS[p.weapon] ? p.weapon : 'rifle';
    if (Q.w !== id) { Q.w0 = Q.w; Q.w = id; Q.wT = now; const W = G.WEAPONS[id], n = W.pellets || 1; Q.tok = Math.max(Q.tok, n * 4, ((W.rpm || 60) / 100) * n); Q.mag = Math.max(Q.mag, (W.mag || 10) * 1.5 * n); }
    const W = G.WEAPONS[id], W0 = now - Q.wT < 1.5 && G.WEAPONS[Q.w0], n = W.pellets || 1, top = Math.max(W.dmg, W0 ? W0.dmg : 0) * G.ZONE[z], hand = (G.WEAPONS.axe ? G.WEAPONS.axe.dmg : 55) * G.ZONE[z] * G.BACK, far = Math.hypot(p.x - (t.isPlayer ? t.hx : t.x), p.z - (t.isPlayer ? t.hz : t.z));
    if (d.dmg > Math.max(top * 1.12, far < 6 ? hand * 1.2 : 0) + 1) return no(p, 'dmg');
    if (far > Math.max(W.range || 0, W0 ? W0.range : 0) * 1.1 + 25) return no(p, 'far');
    /* 두 물통: 짧게는 연사 속도(0.6초 몫까지 몰려 와도 된다), 길게는 탄창과 재장전. 확장 탄창까지 넉넉히 1.5배로 본다 */
    const rate = ((W.rpm || 60) / 60) * n, cap = Math.max(rate * 0.6, n * 3), mag = (W.mag || 10) * 1.5 * n, dt = Math.max(0, now - Q.t);
    Q.t = now; Q.tok = Math.min(cap, Q.tok + dt * rate * 1.25); Q.mag = Math.min(mag, Q.mag + (dt * mag) / ((mag / rate) + (W.reload || 2) * 0.7));
    if (far > 4) { if (Q.tok < 1) return no(p, 'rate'); if (Q.mag < 1) return no(p, 'ammo'); Q.tok--; Q.mag--; }
    if (far > 4 && !sight(p, t)) { if (now - Q.wallT > 10) Q.wall = 0; Q.wall++; Q.wallT = now; if (Q.wall > 2) return no(p, 'wall'); }
    return true;
  };
})();
