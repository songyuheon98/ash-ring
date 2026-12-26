/* 잿빛 고리 · shoot — 플레이어의 사격: 무기 칸과 탄약, 제원(부착물·발사 방식), 발사, 퍼짐, 반동, 조준경 흔들림, 날아가는 총알, 명중 */
(function () {
  'use strict';
  const G = window.G, P = G.player;
  const o = new THREE.Vector3(), d = new THREE.Vector3(), r = new THREE.Vector3(), u = new THREE.Vector3(), s = new THREE.Vector3();

  /* ---- 무기 칸과 탄약 ---- 1·2 긴 총, 3 보조 총, 4 근접. P.weapons는 얻은 순서대로의 무기 이름이고 P.cur는 그 가운데 든 것 */
  const ROOM = { long: 2, side: 1, melee: 1 };
  const slotOf = (id) => (G.WEAPONS[id] ? G.WEAPONS[id].slot : 'long');
  const inSlot = (sl) => P.weapons.filter((w) => slotOf(w) === sl);
  G.slotFree = (sl) => inSlot(sl).length < (ROOM[sl] || 0);
  G.slotWeapon = function (n) {
    if (n === 1 || n === 2) { const l = inSlot('long'); return l[n - 1] || null; }
    return inSlot(n === 3 ? 'side' : 'melee')[0] || null;
  };
  /* n번 칸의 무기를 든다. 훈련장처럼 긴 총이 셋 넘게 있으면 1번은 다음 총, 2번은 앞 총으로 넘긴다 */
  G.selectSlot = function (n) {
    let id = G.slotWeapon(n);
    const cur = P.weapons[P.cur], l = inSlot(n === 3 ? 'side' : n === 4 ? 'melee' : 'long');
    if (l.length > (n < 3 ? 2 : 1)) { const k = l.indexOf(cur); id = k < 0 ? l[0] : l[(k + (n === 2 ? l.length - 1 : 1)) % l.length]; }
    if (!id || P.down || !P.alive) return false;
    if (id === cur) return true;
    if (P.healT > 0) { if (G.healStop) G.healStop('치료를 멈췄다 · 무기'); else P.healT = 0; }
    G.setWeapon(P.weapons.indexOf(id));
    return true;
  };
  /* 다음 무기: 칸 차례로. 총이 두 자루 넘게 있으면 PC에서는 도끼를 건너뛴다(4번이나 근접 단추로 든다). VR은 단추가 하나라 도끼까지 돈다 */
  G.swapWeapon = function (dir) {
    if (P.healT > 0 || P.down || P.weapons.length < 2) return;
    const L = inSlot('long').concat(inSlot('side')), M = inSlot('melee'), all = G.inVR || L.length < 2 ? L.concat(M) : L, k = all.indexOf(P.weapons[P.cur]);
    G.setWeapon(P.weapons.indexOf(all[(k + (dir < 0 && k >= 0 ? all.length - 1 : 1)) % all.length]));
  };
  /* 탄약 주머니: 종류마다 따로 센다. 예전부터 쓰던 P.ammo는 지금 든 총이 쓰는 주머니를 가리킨다(읽고 쓰는 곳은 고치지 않아도 된다) */
  P.pool = { small: 0, mid: 0, big: 0, shell: 0 };
  P.mode = P.mode || {};
  const pocket = () => { const W = G.WEAPONS && G.WEAPONS[P.weapons[P.cur]]; return W ? W.ammo : 'small'; };
  Object.defineProperty(P, 'ammo', { configurable: true, enumerable: true, get: () => { const t = pocket(); return t ? P.pool[t] : 0; }, set: (v) => { const t = pocket(); if (t && P.pool) P.pool[t] = Math.max(0, v | 0); } });
  G.ammoRoom = (t) => (G.AMMO[t] ? Math.max(0, G.AMMO[t].max - (P.pool[t] || 0)) : 0);
  G.usesAmmo = (t) => P.weapons.some((w) => G.WEAPONS[w] && G.WEAPONS[w].ammo === t);
  G.addAmmo = function (t, n) { const a = Math.min(n, G.ammoRoom(t)); P.pool[t] = (P.pool[t] || 0) + a; return a; };
  G.fillPools = function () { for (const t in G.AMMO) P.pool[t] = G.AMMO[t].max; };
  /* 판을 시작할 때 지닌 것: 권총과 여분 탄창 하나, 손도끼 */
  function kit() {
    for (const t in P.pool) P.pool[t] = 0;
    P.weapons = ['pistol', 'axe']; P.cur = 0; P.mags = { pistol: G.WEAPONS.pistol.mag, axe: 0 }; P.pool.small = G.WEAPONS.pistol.mag;
    P.att = {}; P.mode = {}; P.lastLong = ''; P.fires = 0; P.breath = 1; P.holdB = false; P.zero = {};
  }
  const place0 = G.resetPlayer, set0 = G.setWeapon, load0 = G.reload;
  G.resetPlayer = function (spot) { place0(spot); kit(); if (G.showGun) G.showGun('pistol'); };
  /* 무기를 바꿔 들면 총마다 다른 시간 뒤에 쏠 수 있다(작은 총은 금방, 경기관총은 0.9초) */
  G.setWeapon = function (i) {
    set0(i);
    const id = P.weapons[P.cur], W = G.WEAPONS[id];
    P.fireCd = Math.max(0.12, (W && W.draw) || 0.25); salvo = 0; buf = 0; shLeft = 0;
    if (slotOf(id) === 'long') P.lastLong = id;
    if (G.swingStop) G.swingStop();
  };
  /* 발사 방식 */
  const MODES = (G.FIREMODES = { single: '단발', burst: '점사', auto: '연사' });
  const modeOf = (id) => { const M = G.WEAPONS[id].modes || ['single'], m = P.mode && P.mode[id]; return M.indexOf(m) >= 0 ? m : M[0]; };
  G.modeOf = modeOf;
  G.nextMode = function () {
    const id = P.weapons[P.cur], M = G.WEAPONS[id].modes || [];
    if (M.length < 2 || !P.alive || P.down) return false;
    const m = (P.mode[id] = M[(M.indexOf(modeOf(id)) + 1) % M.length]);
    salvo = 0; buf = 0;
    if (G.audio.mode) G.audio.mode(); else G.audio.dry();
    G.feed(G.WEAPONS[id].name + ' · ' + MODES[m], G.inVR ? 'pick' : 'info');
    G.emit('mode', id, m);
    return true;
  };
  /* 재장전: 탄창에 한 발이라도 남았으면 조금 빠르다. 산탄총은 한 발씩 밀어 넣고, 넣는 도중에 쏘면 멈춘다. 끝나는 순간은 player.js가 채운다 */
  let shLeft = 0;
  const LEAD = 0.4;
  G.reload = function () {
    const id = P.weapons[P.cur], W = G.wstat(id), busy = P.reloadT > 0;
    if (W.slot === 'melee' || P.swim) return;
    load0();
    if (busy || !(P.reloadT > 0)) return;
    const have = P.mags[id] || 0, need = Math.min(W.mag - have, P.ammo);
    salvo = 0;
    if (W.shellT) { shLeft = need; P.reloadT = P.reloadMax = LEAD + W.shellT * need; }
    else { shLeft = 0; P.reloadT = P.reloadMax = W.reload * (have > 0 ? 0.86 : 1); }
  };
  function shells(id, W) {                                    // 남은 시간으로 보아 이미 들어갔어야 할 탄을 넣는다(마지막 한 발은 player.js가)
    const want = Math.max(1, Math.ceil(P.reloadT / W.shellT - 1e-6));
    while (shLeft > want && P.ammo > 0) { shLeft--; P.mags[id]++; P.ammo--; if (G.audio.reloadPart) G.audio.reloadPart(id, 'in'); else G.audio.reload(true); }
  }

  /* 총마다 다른 손맛.
     near·far·min: 피해가 줄기 시작하는 거리, 다 줄어드는 거리, 그때 남는 비율(없으면 줄지 않는다). 산탄은 full(피해가 온전한 거리)·zero(바닥으로 주는 데 걸리는 거리)
     v: 총구를 떠날 때의 탄속(m/s), drag: 공기에 빠르기를 잃는 정도(1 m마다. 0.001이면 100 m에서 10%쯤 느려진다). 모든 탄은 정말로 날아가고, 떨어지고, 느려진다
     zero0: 조준경이 없을 때의 영점(m. 그 거리에서 조준점에 맞는다). first: 쉬었다가 쏘는 첫 발의 퍼짐 배율
     up: 한 발에 들리는 각(라디안, 총의 kick 1당), climb: 발마다 들리는 정도(끝 값이 이어진다), side: 발마다 옆으로 밀리는 정도(+ 오른쪽, sway를 곱한다). 늘 같은 무늬라 익히면 눌러 잡을 수 있다
     K: 반동이 화면에 실리는 빠르기, back: 쏘기를 멈춘 뒤 제자리로 돌아오는 빠르기
     bloom: 한 발에 벌어지는 정도(다 벌어지면 1), wide: 다 벌어졌을 때 퍼짐이 커지는 몫, hap: 컨트롤러가 떨리는 시간(ms) */
  G.BAL = {
    pistol: { v: 380, drag: 0.0024, zero0: 50, first: 0.7, near: 25, far: 70, min: 0.55, up: 0.027, K: 46, back: 13, bloom: 0.34, wide: 1.7, hap: 35, climb: [1, 1.06, 1.1], side: [0.1, -0.14, 0.16, -0.1, 0.06, -0.16, 0.14] },
    /* 리볼버: 손목이 번쩍 들리고, 다 돌아온 다음에 쏴야 맞는다 */
    revolver: { v: 440, drag: 0.0019, zero0: 50, first: 0.55, near: 32, far: 95, min: 0.6, up: 0.036, K: 32, back: 8.5, bloom: 0.8, wide: 2.6, hap: 90, climb: [1, 1.08], side: [0.12, 0.2, -0.1, 0.16, -0.2, 0.08] },
    smg: { v: 410, drag: 0.0023, zero0: 50, first: 0.7, near: 22, far: 65, min: 0.5, up: 0.019, sway: 1.5, K: 34, back: 10, bloom: 0.1, wide: 0.7, hap: 26, climb: [0.75, 0.95, 1.05, 1.05, 1, 0.95, 0.9, 0.85, 0.8, 0.76, 0.72, 0.7],
      side: [0, -0.15, -0.3, -0.32, -0.15, 0.12, 0.32, 0.42, 0.4, 0.28, 0.08, -0.16, -0.36, -0.46, -0.4, -0.24, 0, 0.25, 0.4, 0.4, 0.24, 0, -0.25, -0.4, -0.35, -0.15, 0.1, 0.28, 0.3, 0.16] },
    /* 개인방어화기: 거의 들리지 않는 대신 좌우로 잘게 떤다 */
    pdw: { v: 640, drag: 0.003, zero0: 50, first: 0.8, near: 13, far: 46, min: 0.42, up: 0.017, sway: 2.1, K: 40, back: 11, bloom: 0.075, wide: 0.95, hap: 20, climb: [0.7, 0.85, 0.9, 0.85, 0.75, 0.68, 0.62, 0.6], side: [0.12, -0.3, 0.34, -0.28, 0.2, 0.24, -0.36, 0.3, -0.4, -0.1, 0.32, -0.24, 0.38, -0.3, 0.06] },
    rifle: { v: 720, drag: 0.0011, zero0: 100, first: 0.5, near: 70, far: 220, min: 0.62, up: 0.019, sway: 1.7, K: 30, back: 8.5, bloom: 0.13, wide: 1.25, hap: 42, climb: [0.8, 1, 1.16, 1.22, 1.16, 1.08, 1, 0.93, 0.88, 0.84, 0.8, 0.77, 0.75],
      side: [0, 0.08, 0.2, 0.32, 0.38, 0.36, 0.28, 0.14, -0.06, -0.26, -0.4, -0.5, -0.54, -0.52, -0.44, -0.32, -0.16, 0.04, 0.24, 0.4, 0.48, 0.48, 0.42, 0.3, 0.14, -0.04, -0.2, -0.32, -0.36, -0.28] },
    /* 점사소총: 세 발이 거의 위로만 올라 한 몸에 박히고, 쉬는 사이에 돌아온다 */
    burst: { v: 780, drag: 0.001, zero0: 100, first: 0.7, near: 85, far: 260, min: 0.68, up: 0.021, sway: 1.1, K: 38, back: 12, bloom: 0.16, wide: 1.5, hap: 38, climb: [0.55, 0.9, 1.05, 1.1], side: [0.04, -0.1, 0.16, 0.08, -0.14, 0.1] },
    /* 경기관총: 처음 다섯 발이 크게 튀고, 그 뒤로는 묵직하게 좌우로 천천히 흐른다. 앉거나 엎드려 받치면(brace) 절반으로 준다 */
    lmg: { v: 690, drag: 0.0011, zero0: 100, first: 0.8, near: 65, far: 230, min: 0.62, up: 0.0185, sway: 1.9, K: 26, back: 7, bloom: 0.09, wide: 1.5, hap: 46, climb: [1.25, 1.3, 1.2, 1.05, 0.9, 0.76, 0.66, 0.6, 0.56, 0.54],
      side: [0.1, 0.16, 0.22, 0.28, 0.32, 0.34, 0.32, 0.26, 0.18, 0.08, -0.04, -0.16, -0.26, -0.34, -0.38, -0.4, -0.38, -0.32, -0.24, -0.12, 0, 0.12, 0.22, 0.3] },
    /* 지정사수소총: 또박또박 쏘면 매번 제자리로, 서두르면 오른쪽 위로 밀린다 */
    dmr: { v: 800, drag: 0.0008, zero0: 100, first: 0.45, near: 150, far: 380, min: 0.78, up: 0.022, K: 27, back: 7.5, bloom: 0.42, wide: 0.9, hap: 80, climb: [1, 1.12, 1.2, 1.26], side: [0.16, 0.2, -0.08, 0.26, 0.12, -0.14, 0.24] },
    shotgun: { v: 390, drag: 0.008, zero0: 25, first: 1, full: 10, zero: 26, up: 0.046, K: 24, back: 6, bloom: 0.6, wide: 0.18, hap: 120, climb: [1], side: [0.2, -0.16, 0.12, -0.2] },
    /* 연발 산탄총: 쏠수록 오른쪽으로 밀리고 넓게 흩어진다 */
    autoshot: { v: 370, drag: 0.0085, zero0: 25, first: 1, full: 9, zero: 24, up: 0.034, K: 26, back: 6.5, bloom: 0.2, wide: 0.5, hap: 85, climb: [1, 1.1, 1.14, 1.1, 1.02, 0.94], side: [0.14, 0.22, 0.3, 0.34, 0.3, 0.2, 0.06, -0.12] },
    sniper: { v: 840, drag: 0.0006, zero0: 100, first: 0.4, up: 0.034, K: 21, back: 4.6, bloom: 1, wide: 0.35, hap: 150, climb: [1], side: [0.14, -0.12, 0.16] },
    axe: { up: 0, K: 20, back: 10, bloom: 0, wide: 0, hap: 60, climb: [1], side: [0] }
  };

  /* 표에 없는 새 총(다른 파일이 G.WEAPONS에 더한 것)은 같은 탄약을 쓰는 총의 성질을 빌린다 */
  const LIKE = { small: 'smg', mid: 'rifle', big: 'dmr', shell: 'shotgun' };
  function balOf(id) {
    const B = G.BAL[id];
    if (B) return B;
    const W = G.WEAPONS[id] || {}, N = Object.assign({}, G.BAL[W.slot === 'side' ? 'pistol' : LIKE[W.ammo] || 'pistol']);
    if (N.far && W.range > 0) { N.near = W.range * 0.27; N.far = W.range * 0.85; }
    return (G.BAL[id] = N);
  }
  /* 쓰러뜨리는 시간을 재서 고친 값. items.js의 표 위에 덮는다. 총마다 가장 나은 자리가 하나씩 있게 했다:
     산탄총·연발 산탄총 ~8 m, 개인방어화기·기관단총 ~20 m, 돌격소총 ~50 m, 점사소총 30~120 m, 받쳐 쏘는 경기관총 60~120 m(이어 쏘기), 지정사수소총 50~250 m, 저격총은 맨몸 한 발·머리 한 발(3단계 헬멧만 버틴다).
     adsK·steadyK: 겨눴을 때(PC)·두 손으로 받쳤을 때(VR)의 퍼짐 배율(없으면 0.45·0.5) */
  const TUNE = (G.TUNE = {
    sniper: { dmg: 105 }, burst: { dmg: 28, gap: 0.32, adsK: 0.42, steadyK: 0.46 }, rifle: { adsK: 0.36, steadyK: 0.42 }, lmg: { adsK: 0.42 }, shotgun: { dmg: 16, spread: 0.052 }, autoshot: { spread: 0.056 }
  });
  for (const id in TUNE) if (G.WEAPONS && G.WEAPONS[id]) Object.assign(G.WEAPONS[id], TUNE[id]);

  /* 부착물까지 셈한 내 총의 제원. 부착물이나 발사 방식이 바뀔 때만 다시 셈한다. mode·auto: 지금 발사 방식, zoom: 조준경 배율(없으면 1), quiet: 총성이 들리는 거리 배율 */
  const SLOTS = ['sight', 'muzzle', 'grip', 'mag'], cache = {}, NONE = {};
  G.wstat = function (id) {
    const B = G.WEAPONS[id], A = (P.att && P.att[id]) || NONE;
    if (!B) return B;
    const md = modeOf(id);
    let c = cache[id];
    if (c && c.mode === md && c.sight === A.sight && c.muzzle === A.muzzle && c.grip === A.grip && c.mag === A.mag && c.sp === B.spread && c.k === B.kick && c.m === B.mag) return c.W;
    const W = Object.assign({}, B, { quiet: 1, zoom: 1, mode: md, auto: md === 'auto' });
    for (const sl of SLOTS) {
      const a = A[sl] && G.ATT[A[sl]];
      if (!a) continue;
      if (a.kick) W.kick *= a.kick;
      if (a.spread) W.spread *= a.spread;
      if (a.quiet) W.quiet *= a.quiet;
      if (a.zoom) W.zoom = a.zoom;
      if (a.mag) W.mag = Math.round(W.mag * a.mag);
    }
    c = cache[id] = { W: W, mode: md, sight: A.sight, muzzle: A.muzzle, grip: A.grip, mag: A.mag, sp: B.spread, k: B.kick, m: B.mag };
    return W;
  };

  /* 퍼짐: 잇따라 쏘거나 뛰거나 공중이면 커지고, 앉거나 조준하거나(PC) 두 손으로 받치면(VR) 줄어든다 */
  const ST = (G.STANCE = { walk: 0.15, run: 0.5, air: 1.35, crouch: 0.8, prone: 0.62, kickCrouch: 0.75, kickProne: 0.6, kickAds: 0.7, supp: 0.4 });      // 걷기·달리기가 퍼짐에 더하는 몫, 공중·앉기·엎드리기의 퍼짐 배율, 앉기·엎드리기·조준의 반동 배율, 탄이 스칠 때 더해지는 퍼짐
  let bloom = 0, run = 0, since = 9, wait = 0.12;             // 벌어진 정도(0~1), 이어 쏜 발 수, 마지막 발 뒤로 지난 시간, 되돌아오기 시작하는 시간
  const braced = (W) => (W.brace && (P.crouch || P.prone) && !P.air && (P.speed || 0) < 0.6 ? W.brace : 1);      // 양각대: 앉거나 엎드려 가만히 있을 때
  function cone(W, B) {
    const sp = P.speed || 0, a = W.adsK === undefined ? 0.45 : W.adsK, first = bloom <= 0 && run === 0 && sp < 0.6 && !P.air ? 1 - (1 - (B.first || 1)) * Math.max(P.ads || 0, P.steady ? 1 : 0) : 1;      // 겨누고 멈춰 서서 쏘는 첫 발은 더 바르다
    return W.spread * (1 + bloom * B.wide) * (1 + ST.walk * Math.min(1, sp / 3.6) + ST.run * G.clamp((sp - 3.8) / 2.2, 0, 1)) * (P.air ? ST.air : P.prone ? ST.prone : P.crouch ? ST.crouch : 1) * braced(W) * first * (1 + ST.supp * (G.supp || 0)) *
      (1 - (1 - a) * (P.ads || 0)) * (P.steady ? W.steadyK || 0.5 : 1);
  }
  function damageAt(W, B, t) {
    if (W.pellets > 1) return W.dmg * G.clamp(1 - (t - (B.full || 9)) / (B.zero || 20), 0.25, 1);
    return B.far ? W.dmg * (1 - (1 - B.min) * G.clamp((t - B.near) / (B.far - B.near), 0, 1)) : W.dmg;
  }

  /* 화면 반동(PC만): 쏜 만큼을 px·py에 쌓아 두고 몇 프레임에 나눠 싣는다. 쏘기를 멈추면 들린 만큼 되돌아오는데,
     마우스로 이미 눌러 내린 몫(pull)은 빼고 돌려놓는다(조준점이 아래로 꺼지지 않게) */
  let px = 0, py = 0, climb = 0, pull = 0, drift = 0, lx = 0, ly = 0, hot = false;
  function calm() { px = py = climb = pull = drift = 0; hot = false; }
  function kickView(W, B) {
    if (G.inVR) return;                                       // VR에서는 시야를 돌리지 않는다(멀미). 총만 튄다
    const n = Math.floor(run), k = W.kick * B.up * (1 - (1 - ST.kickAds) * (P.ads || 0)) * (P.prone ? ST.kickProne : P.crouch ? ST.kickCrouch : 1) * braced(W);
    if (!hot) { hot = true; lx = G.camera.rotation.x; ly = G.rig.rotation.y; }
    px += k * B.climb[Math.min(n, B.climb.length - 1)] * (0.95 + Math.random() * 0.1);
    py -= k * (B.side[n % B.side.length] * (B.sway || 1) + (Math.random() - 0.5) * 0.14);
  }
  function settle(dt, B) {
    if (!hot) return;
    if (G.inVR) { calm(); return; }
    const c = G.camera.rotation, g = G.rig.rotation, dx = c.x - lx, dy = G.angDiff(ly, g.y);      // 지난 프레임 뒤로 내가 움직인 만큼
    pull = G.clamp(pull + dx, -climb - 0.01, 0);
    if (dy * drift < 0) drift = Math.abs(dy) >= Math.abs(drift) ? 0 : drift + dy;
    const k = 1 - Math.exp(-B.K * dt), ax = px * k, ay = py * k, x0 = c.x;
    px -= ax; py -= ay;
    c.x = Math.min(1.45, x0 + ax); climb += c.x - x0; g.y += ay; drift += ay;
    if (since > wait) {
      const q = 1 - Math.exp(-B.back * dt), a = Math.max(0, climb + pull) * q, b = drift * q;
      c.x -= a; climb -= a; g.y -= b; drift -= b;
      if (climb + pull < 1e-4 && Math.abs(drift) < 1e-4 && px < 1e-4 && Math.abs(py) < 1e-4) calm();
    }
    lx = c.x; ly = g.y;
  }

  /* ---- 명중 ---- */
  /* 한 번 쏜 것의 결과를 표적마다 모은다(산탄은 여러 알이 한 숫자로 뜬다) */
  const AG = [], RANK = { limb: 0, body: 1, blast: 1, head: 2 }, rank = (z) => RANK[G.coarse(z)], seenShot = new Int32Array(32).fill(-1);
  let an = 0, shotNo = 0;
  for (let i = 0; i < 8; i++) AG.push({ t: null, dmg: 0, zone: 'body', dist: 0, kill: false, broke: '', knock: false, x: 0, y: 0, z: 0 });
  /* zone은 부위 이름(hitvol.js). n: 몇 번째 발인가(산탄 여러 알은 한 번 맞힌 것으로 센다. 없으면 따로 센다) */
  function strike(t, zone, dmg, dist, id, x, y, z, n) {
    const H = G.hitInfo, pre = dmg * G.ZONE[zone];
    let a = null;
    if (n === undefined || seenShot[n & 31] !== n) { P.hits++; if (n !== undefined) seenShot[n & 31] = n; }
    if (!G.fxBullets) G.puff(x, y, z, 1, 0.55, 0.25, 5, 2.2);
    P.dealt += pre;                                           // 이 한 발로 판이 끝나도 결과에 들어가게 먼저 더하고, 방탄에 막힌 몫은 뒤에 뺀다
    G.hitW = id; G.hitDist = dist; G.hitHold = true; H.knock = false; H.broke = '';
    G.applyHit(t, dmg, zone);
    G.hitW = null; G.hitHold = false;
    let shown = H.dmg;
    P.dealt += H.dmg - pre;
    if ((t.isRemote || G.puppet()) && !t.isTarget && H.dmg > 0) shown = G.guessDmg(t, H.dmg, zone);      // 남이 셈하는 상대: 보이는 방탄 단계로 어림한 숫자를 띄운다
    for (let i = 0; i < an; i++) if (AG[i].t === t) a = AG[i];
    if (!a) {
      if (an >= AG.length) return;
      a = AG[an++]; a.t = t; a.dmg = 0; a.zone = zone; a.dist = dist; a.kill = false; a.broke = ''; a.knock = false; a.x = x; a.y = y; a.z = z;
    }
    a.dmg += shown; a.kill = a.kill || H.kill; a.broke = H.broke || a.broke; a.knock = a.knock || !!H.knock;
    if (rank(zone) > rank(a.zone)) a.zone = zone;
  }
  function flush() {                                          // 모은 결과를 보여 주고 알린다. 맞힌 것이 있으면 true
    if (!an) return false;
    const n = an;
    let head = false;
    an = 0;
    for (let i = 0; i < n; i++) {
      const a = AG[i], hd = G.coarse(a.zone) === 'head';
      head = head || hd;
      if (a.dmg > 0) { G.damageNumber(a.x, a.y, a.z, a.dmg, hd); G.emitHit(a.t, a.dmg, a.zone, a.dist, a.kill, a.broke, a.knock); }
      G.sqFocus(a.t);                                         // 분대전: 내가 맞힌 적을 분대원 봇도 함께 노린다
      a.t = null;
    }
    G.hitMarkT = 0.15; G.hitHead = head;
    if (head) { G.audio.head(); if (G.state === 'play') G.missionAdd('head', 1); } else G.audio.tick();
    return true;
  }
  /* 차에 맞았다: 차체는 온전히, 바퀴는 덜 상하고 가끔 터진다 */
  function hitCar(v, dmg, x, y, z, tire) {
    if (!v.dead) { if (tire >= 0 && G.burstTire && Math.random() < dmg / 34) G.burstTire(v, tire); else if (G.hurtVehicle) G.hurtVehicle(v, dmg * (tire >= 0 ? 0.4 : 1), P); }
    G.impact(x, y, z, 'metal'); G.puff(x, y, z, 1, 0.8, 0.4, 3, 2.6);
    if (G.vehSnd) G.vehSnd('hit', Math.hypot(x - P.hx, z - P.hz), G.panTo(x, z), 1); else if (G.audio.impact) G.audio.impact('metal', Math.hypot(x - P.hx, z - P.hz), G.panTo(x, z));
    G.hitMarkT = Math.max(G.hitMarkT, 0.1); G.hitHead = false;
  }
  /* 근접 무기(arsenal.js)가 쓰는 한 번의 명중 */
  G.landHit = function (t, zone, dmg, dist, id, x, y, z) { an = 0; strike(t, zone, dmg, dist, id, x, y, z); return flush(); };
  /* 탄이 한 구간을 지나며 한 일: 창유리를 깨고, 뚫은 자리마다 들어간 흔적과 나온 흔적을 남기고, 사람·차·벽·땅·물에서 멈춘다.
     r은 G.trace의 결과(돌려쓰는 객체라 먼저 옮겨 적는다), b는 탄(아래 bullets의 하나, 또는 첫 구간이면 그 틀), i는 몇 번째 산탄 알인가. 멈춘 거리를 돌려준다(계속 날면 -1) */
  function land(r, ox, oy, oz, dx, dy, dz, b, i) {
    const how = r.end, t = r.t, k = r.k, bot = r.bot, part = r.part, v = r.v, tire = r.tire, x = ox + dx * t, y = oy + dy * t, z = oz + dz * t, n = r.n;
    G.tracing = true;                                         // 차 쪽(vehicle3.js)이 이 부름을 봇의 탄으로 여기지 않게
    let g0 = 0;
    for (let j = 0; j < 3 && g0 < t; j++) if (!G.glassHit(ox + dx * g0, oy + dy * g0, oz + dz * g0, dx, dy, dz, t - g0)) break; else g0 += 0.02;      // 앞뒤로 겹친 창도 함께 깨진다
    G.tracing = false;
    for (let j = 0; j < n; j++) {
      const e = r.ev[j];
      if (e.k === 'car') { hitCar(e.v, damageAt(b.W, b.B, b.dist + e.t) * b.k, e.x, e.y, e.z, e.tire); continue; }
      if (G.breakAt) G.breakAt(e.x, e.y, e.z, 0.12, damageAt(b.W, b.B, b.dist + e.t) * b.k);      // 부서지는 가구와 상자(glass 쪽)
      if (i > 2) continue;
      const q = e.k === 'out' ? 1.9 : 0.8;                    // 나온 쪽은 조각과 먼지가 탄을 따라 훨씬 세게 뿜고 구멍도 크다: 어느 쪽에서 쏘았는지 벽을 보고 안다
      G.hitBox = e.box; G.impact(e.x, e.y, e.z, e.sf, e.nx * q, e.ny * q, e.nz * q);
      if (e.y > 0.05) { G.hitBox = e.box; G.decal(e.x, e.y, e.z, q > 1 ? 1.45 : 1); }
    }
    b.k = k;
    if (how === 'air') return -1;
    if (how === 'body') { strike(bot, part, damageAt(b.W, b.B, b.dist + t) * k, b.dist + t, b.id, x, y, z, b.n); return t; }
    if (how === 'water') { if (i < 3) G.splash(x, z); return t; }
    if (how === 'car' || how === 'tire') return t;
    if (G.breakAt) G.breakAt(x, y, z, 0.12, damageAt(b.W, b.B, b.dist + t) * k);
    G.hitBox = r.box;
    if (i < 3) G.impact(x, y, z); else G.puff(x, y, z, 0.5, 0.47, 0.42, 3, 1.6);      // 흙·돌 먼지(산탄은 세 알까지만 먼지를 피운다)
    G.hitBox = r.box;
    if (y > 0.05) G.decal(x, y, z);                           // 벽과 땅에는 탄흔이 남는다
    return t;
  }
  function tell(sx, sy, sz, x, y, z, id, W) {                 // 남에게 내 총알의 궤적을 알린다
    const N = G.net;
    if (!N.sharing()) return;
    const m = { t: 'shot', o: [N.r2(sx), N.r2(sy), N.r2(sz)], h: [N.r2(x), N.r2(y), N.r2(z)], w: id };
    if (W.quiet < 1) m.q = N.r2(W.quiet);
    N.send(m);
  }

  /* ---- 날아가는 총알 ---- 모든 탄이 총구를 떠나 날아간다: 공기에 느려지고(drag) 중력으로 떨어지며, 프레임마다 지나간 구간에 무엇이 있는지 본다.
     중력은 실제의 1.6배로 두었다: 그래야 200 m 너머에서 영점을 맞추거나 조금 위를 겨누는 일이 뜻을 갖고, 눈금도 읽을 만큼 벌어진다(돌격소총 300 m에서 1.2 m쯤 떨어진다).
     구간의 끝은 공식으로 바로 셈하므로(빠르기는 1/(1+kvt), 거리는 ln(1+kvt)/k) 초당 30장이든 72장이든 같은 길을 난다. 표적이 그 사이 움직일 몫은 G.nearBody가 셈한다 */
  const NB = 96, GRAV = 15.7, bullets = [], V = { len: 0, dx: 0, dy: 0, dz: 0 };
  let bi = 0, streaks = null, dm = null;
  for (let i = 0; i < NB; i++) bullets.push({ on: false, skip: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, dist: 0, id: '', W: null, B: null, st: '', sx: 0, sy: 0, sz: 0, fx: 0, fy: 0, fz: 0, k: 1, n: 0, i: 0, told: false });
  G.bullets = bullets;
  /* 탄 b가 h초 동안 가는 구간을 V에 적고, 빠르기를 고친다 */
  function step(b, h) {
    const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy + b.vz * b.vz) || 1, q = (b.B.drag || 0) * v * h, f = q > 1e-6 ? Math.log(1 + q) / q : 1, mx = b.vx * h * f, my = b.vy * h * f - 0.5 * GRAV * h * h, mz = b.vz * h * f, l = Math.sqrt(mx * mx + my * my + mz * mz) || 1e-6;
    V.len = l; V.dx = mx / l; V.dy = my / l; V.dz = mz / l;
    b.vx /= 1 + q; b.vz /= 1 + q; b.vy = b.vy / (1 + q) - GRAV * h;
  }

  /* ---- 영점과 낙차 ---- 총을 수평으로 놓고 쏘았을 때 거리마다 얼마나 떨어지고 몇 초가 걸리는지 10 m마다 한 번 셈해 둔다 */
  const FLY = { small: { v: 400, drag: 0.0024, zero0: 50 }, mid: { v: 720, drag: 0.0011, zero0: 100 }, big: { v: 800, drag: 0.0008, zero0: 100 }, shell: { v: 380, drag: 0.008, zero0: 25 } };
  const DROPS = {}, FAR = 620, sim = { vx: 0, vy: 0, vz: 0, B: null };
  function dropTab(id) {
    let T = DROPS[id];
    const B = balOf(id);
    if (!(B.v > 0)) Object.assign(B, FLY[(G.WEAPONS[id] || {}).ammo] || FLY.mid);      // 표에 빠르기가 없는 새 총은 탄약 갈래의 보통값으로 난다
    if (T && T.v === B.v && T.drag === B.drag) return T;
    T = DROPS[id] = { v: B.v, drag: B.drag, y: new Float32Array(FAR / 10 + 2), t: new Float32Array(FAR / 10 + 2), s: new Float32Array(FAR / 10 + 2) };
    sim.vx = B.v; sim.vy = sim.vz = 0; sim.B = B;
    let x = 0, y = 0, t = 0, n = 1;
    T.s[0] = B.v;
    for (let g = 0; g < 4000 && n < T.y.length; g++) {
      step(sim, 0.002);
      const x1 = x + V.dx * V.len, y1 = y + V.dy * V.len;
      while (n < T.y.length && x1 >= n * 10) { const k = (n * 10 - x) / (x1 - x); T.y[n] = -(y + (y1 - y) * k); T.t[n] = t + 0.002 * k; T.s[n] = Math.hypot(sim.vx, sim.vy); n++; }
      x = x1; y = y1; t += 0.002;
    }
    for (; n < T.y.length; n++) { T.y[n] = T.y[n - 1]; T.t[n] = T.t[n - 1]; T.s[n] = T.s[n - 1]; }
    return T;
  }
  const at = (A, m) => { const q = G.clamp(m / 10, 0, A.length - 1.001), i = q | 0; return A[i] + (A[i + 1] - A[i]) * (q - i); };
  /* 배율 2배 이상인 조준경만 영점을 바꾼다. P.zero[총]에 적어 두고, 조준경이 없으면 총마다 정해진 거리다 */
  const ZEROS = (G.ZEROS = [100, 150, 200, 250, 300, 400]);
  P.zero = P.zero || {};
  const zeroable = (id) => { const W = G.WEAPONS[id]; if (!W || W.slot === 'melee') return false; const Z = G.wstat(id).zoom; return !!W.scope || Z >= 2; };
  G.zeroable = zeroable;
  G.zeroOf = function (id) { return zeroable(id) ? (P.zero && P.zero[id]) || 100 : balOf(id).zero0 || 50; };
  /* 거리 m에서 탄이 조준점보다 얼마나 아래에 맞는가(m. 음수면 위). 영점 zero를 주지 않으면 지금 영점 */
  G.dropOf = function (id, m, zero) { const T = dropTab(id), z = zero || G.zeroOf(id); return at(T.y, m) - (at(T.y, z) / z) * m; };
  G.flightTime = (id, m) => at(dropTab(id).t, m);
  G.speedAt = (id, m) => at(dropTab(id).s, m);
  /* 조준경 눈금: 영점보다 먼 거리마다 조준점 아래로 몇 라디안인가. [{ m, a }] (돌려쓰는 배열). 화면 자리는 tan(a) / tan(화각 / 2) × 화면 높이의 반 */
  const MARKS = [];
  G.dropMarks = function (id, n) {
    const z = G.zeroOf(id), R = Math.min(G.wstat(id).range, FAR);
    MARKS.length = 0;
    for (let m = z + 40 > 200 ? Math.ceil((z + 40) / 100) * 100 : Math.ceil((z + 40) / 50) * 50; m <= R && MARKS.length < (n || 5); m += m >= 200 ? 100 : 50) MARKS.push({ m: m, a: Math.atan2(G.dropOf(id, m, z), m) });
    return MARKS;
  };
  /* 영점을 한 칸 올리거나 내린다(끝에서는 처음으로 돈다) */
  G.nextZero = function (dir) {
    const id = P.weapons[P.cur];
    if (!P.alive || P.down || !zeroable(id)) return false;
    const i = ZEROS.indexOf(G.zeroOf(id)), m = (P.zero[id] = ZEROS[(i + (dir < 0 ? ZEROS.length - 1 : 1)) % ZEROS.length]);
    if (G.audio.mode) G.audio.mode(); else G.audio.dry();
    G.emit('zero', id, m);
    return true;
  };
  G.initBullets = function () {
    dm = new THREE.Object3D();
    streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), NB);
    streaks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    streaks.frustumCulled = false; streaks.renderOrder = 3; streaks.visible = false; streaks.count = 0;
    G.scene.add(streaks);
  };
  /* 쏜 프레임: 총구를 떠난 탄 하나를 빈 자리에 놓고 첫 구간을 바로 난다(가까운 상대는 방아쇠를 당긴 그 순간에 맞는다) */
  function launch(dt, dx, dy, dz, id, W, B, i, n) {
    const b = bullets[bi];
    bi = (bi + 1) % NB;
    b.on = true; b.skip = true; b.id = id; b.W = W; b.B = B; b.st = G.state; b.dist = 0; b.k = 1; b.i = i; b.n = n; b.tr = undefined; b.told = false;
    b.x = o.x; b.y = o.y; b.z = o.z; b.vx = dx * B.v; b.vy = dy * B.v; b.vz = dz * B.v;
    b.sx = s.x; b.sy = s.y; b.sz = s.z; b.fx = s.x - o.x; b.fy = s.y - o.y; b.fz = s.z - o.z;      // f: 눈과 총구의 차이. 궤적은 총구에서 나와 30 m 안에 실제 탄길로 모인다
    fly(b, dt, true);
  }
  /* 내 탄이 1.3 m 안을 스치고 지나간 봇은 움찔한다: 잠깐 조준이 벌어지고(botfight.js가 flinchT를 본다), 아직 나를 모르던 봇은 그쪽을 돌아본다. 맞히지 못해도 머리를 숙이게 할 수 있다 */
  function scare(x, y, z, dx, dy, dz, len, hit) {
    const B = G.bots;
    for (let i = 0; i < B.length; i++) {
      const b = B[i], cx = b.x - x, cy = b.y + 1.1 - y, cz = b.z - z, al = cx * dx + cy * dy + cz * dz;
      if (al < 3 || al > len || b === hit || !b.alive || b.hide || cx * cx + cy * cy + cz * cz - al * al > 1.7 || G.mate(b, P)) continue;
      if (!(b.flinchT > 0.18)) b.flinchT = 0.18;
      if (!b.target && !(b.alertT > 0)) { b.alertBy = P; b.alertT = 3; }
    }
  }
  function fly(b, dt, first) {
    step(b, dt);
    const full = V.len, left = b.W.range - b.dist, len = Math.min(full, left), dx = V.dx, dy = V.dy, dz = V.dz, x0 = b.x, y0 = b.y, z0 = b.z, k0 = b.k;
    if (len <= 0) { b.on = false; return; }
    const r = G.trace(x0, y0, z0, dx, dy, dz, len, b.W.ammo, k0, P, null, dt * (len / full)), t1 = r.end === 'air' ? Math.max(len, r.t) : r.t, hitBot = r.bot;
    let end = land(r, x0, y0, z0, dx, dy, dz, b, b.i);
    const hx = x0 + dx * t1, hy = y0 + dy * t1, hz = z0 + dz * t1;
    if (G.state === 'play' && !G.puppet()) scare(x0, y0, z0, dx, dy, dz, t1, end >= 0 ? hitBot : null);
    if (first) { if (end >= 0 || t1 >= left) G.tracer(b.sx, b.sy, b.sz, hx, hy, hz); }                // 첫 구간 안에서 끝난 탄은 줄 하나로 그린다. 더 나는 탄은 fx2가 날아가는 줄로 그린다
    if (end < 0 && t1 >= left) end = t1;                      // 사거리가 다했다
    if (end >= 0) { b.on = false; if (b.i === 0 && !b.told) tell(b.sx, b.sy, b.sz, hx, hy, hz, b.id, b.W); return; }
    b.x = hx; b.y = hy; b.z = hz; b.dist += t1;
    if (b.k < k0) { const q = Math.sqrt(b.k / k0); b.vx *= q; b.vy *= q; b.vz *= q; }                 // 무엇을 뚫고 나온 탄은 느려진다
    if (first && b.i === 0 && G.net.sharing()) {              // 멀리 가는 탄: 남에게는 쏜 그 순간에 알린다(닿은 뒤에 알리면 총성이 0.5초까지 늦게 들린다). 끝자리는 0.25초 앞을 내다본 줄로 어림한다
      const vx = b.vx, vy = b.vy, vz = b.vz;
      step(b, 0.25); b.vx = vx; b.vy = vy; b.vz = vz;
      const e = G.trace(hx, hy, hz, V.dx, V.dy, V.dz, left - t1, b.W.ammo, b.k, P, null, 0);
      b.told = true; tell(b.sx, b.sy, b.sz, e.x, e.y, e.z, b.id, b.W);
    }
  }
  G.on('tick', function (dt) {
    let n = 0;
    an = 0; G.nearBody.pre = true;                            // 방아쇠(fireTick)는 봇이 움직이기 전에, 이 알림은 움직인 뒤에 온다
    for (let i = 0; i < NB; i++) {
      const b = bullets[i];
      if (!b.on) continue;
      if (b.st !== G.state) { b.on = false; continue; }       // 판이 끝났거나 자리를 옮겼다
      if (b.skip) b.skip = false; else fly(b, dt, false);     // 쏜 프레임에는 이미 첫 구간을 날았다
      if (!b.on || !streaks || G.fxBullets) continue;
      const v = Math.hypot(b.vx, b.vy, b.vz) || 1, L = Math.min(9, b.dist), f = Math.max(0, 1 - b.dist / 30), w = 0.024 + b.dist * 0.0005;      // 멀리 간 탄은 조금 굵게 그려야 보인다
      dm.position.set(b.x + b.fx * f - (b.vx / v) * L * 0.5, b.y + b.fy * f - (b.vy / v) * L * 0.5, b.z + b.fz * f - (b.vz / v) * L * 0.5);
      dm.lookAt(dm.position.x + b.vx, dm.position.y + b.vy, dm.position.z + b.vz);
      dm.scale.set(w, w, L); dm.updateMatrix();
      streaks.setMatrixAt(n++, dm.matrix);
    }
    G.nearBody.pre = false;
    if (flush() && G.inVR && G.haptic) G.haptic('right', 0.4, 35);      // 한 번 쏜 산탄 알들은 같은 프레임에 닿으므로 한 숫자로 모인다
    G.noteBodies(dt);                                         // 다음 구간을 셈할 때 쓸 표적들의 움직임
    if (!streaks || (!n && !streaks.visible)) return;
    streaks.count = n; streaks.visible = n > 0; streaks.instanceMatrix.needsUpdate = true;
  });

  /* 총성 표시는 돌려쓴다(3초가 지나면 지도에서 빠지므로 64개면 겹치지 않는다). q: 소음기 배율 */
  const PG = [];
  let pg = 0;
  function ping(q) {
    let p = PG[pg];
    if (!p) p = PG[pg] = { x: 0, z: 0, t: 0, m: true, q: 1, bird: 0 };
    pg = (pg + 1) % 64;
    p.x = P.hx; p.z = P.hz; p.t = G.now; p.q = q; p.bird = 0;
    G.pings.push(p);
  }

  /* buf: 누른 것을 잠깐(0.13초) 기억해 두어, 다음 발이 준비되기 직전에 누른 것도 쏜다. salvo: 점사에서 남은 발 수 */
  let buf = 0, salvo = 0;
  function fire(dt, id, W, B) {
    const press = P.trig && !P.trigPrev;
    if (press) buf = 0.13; else if (buf > 0) buf -= dt;
    if (!P.alive || P.down || P.healT > 0 || P.swim || (G.invOpen && !G.inVR)) { salvo = 0; buf = 0; return; }
    if (P.reloadT > 0) {
      if (!(W.shellT && press && P.mags[id] > 0)) { salvo = 0; return; }
      P.reloadT = 0; shLeft = 0;                              // 한 발씩 넣는 총은 넣다가도 바로 쏜다
    }
    if (P.fireCd > 0) return;
    if (!salvo) {
      if (W.auto ? !P.trig : !(buf > 0)) return;
      if (!(P.mags[id] > 0)) { if (press || buf > 0) { buf = 0; dryFire(); } return; }
      if (W.mode === 'burst') salvo = W.burst || 3;
    }
    if (!(P.mags[id] > 0)) { salvo = 0; return; }
    buf = 0; if (salvo) salvo--;
    P.mags[id]--; P.shots++;
    const fast = W.auto || salvo > 0;                         // 이어서 나가는 발인가(연사, 점사의 가운데)
    P.fireCd = W.mode === 'burst' && !salvo ? W.gap || 0.25 : 60 / (W.mode === 'single' && W.semi ? W.semi : W.rpm) + (fast ? Math.max(P.fireCd, -dt) : 0);     // 프레임 간격 때문에 늦은 몫을 다음 발에서 갚아 연사 속도를 지킨다
    G.getAim(o, d); G.getMuzzle(s);
    r.set(-d.z, 0, d.x);
    if (r.lengthSq() < 1e-6) r.set(1, 0, 0);
    r.normalize(); u.crossVectors(r, d);
    const spread = G.spreadNow, zr = Math.atan2(at(dropTab(id).y, G.zeroOf(id)), G.zeroOf(id));      // 영점: 그 거리에서 떨어질 만큼 총구를 들어 둔다
    an = 0; shotNo++;
    for (let i = 0; i < W.pellets; i++) {
      const a = Math.random() * 6.283, m = Math.sqrt(Math.random()) * spread, ca = Math.cos(a) * m, sa = Math.sin(a) * m + zr;
      let dx = d.x + r.x * ca + u.x * sa, dy = d.y + r.y * ca + u.y * sa, dz = d.z + r.z * ca + u.z * sa;
      const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      launch(dt, dx, dy, dz, id, W, B, i, shotNo);
    }
    const any = flush();
    if (id !== 'shotgun' && id !== 'sniper' && id !== 'revolver') G.ejectShell(id);  // 탄피가 배출구에서 튀어나온다(산탄총·저격총은 펌프·노리쇠를 당길 때, 리볼버는 재장전할 때 한꺼번에)
    if (Math.random() < 0.35) G.dust(s.x + d.x * 0.06, s.y + 0.02, s.z + d.z * 0.06, 0.78, 0.77, 0.75, 0.2, 0.9, 0.25);     // 총구 연기(가끔)
    kickView(W, B);
    run++; bloom = Math.min(1, bloom + B.bloom); since = 0; wait = fast ? Math.max(0.12, 78 / W.rpm) : 0.12;
    G.audio.shot(id, W.quiet < 1 ? 9 : 0, 0);                  // 소음기를 달면 먹먹하고 작게 들린다
    ping(W.quiet);
    if (G.gunKick) G.gunKick(W.kick);
    if (G.haptic) {
      G.haptic('right', 0.45 + W.kick * 0.5, any ? B.hap + 30 : B.hap);
      if (P.steady) G.haptic('left', 0.25 + W.kick * 0.35, B.hap);      // 받친 손에도 반동이 온다
    }
    if (G.state === 'play') for (const b of G.bots) {           // 총성을 들은 봇은 이쪽을 돌아본다(같은 분대는 아니다). 소음기를 달면 가까이에서만 듣는다
      if (b.alive && !b.target && !G.mate(b, P) && Math.hypot(b.x - P.hx, b.z - P.hz) < 60 * W.quiet) { b.alertBy = P; b.alertT = 3; }
    }
    G.emit('fire', id, W);
    if (P.mags[id] <= 0 && P.ammo > 0) G.reload();
  }

  /* 빈 총을 당겼다: 예비 탄이 있으면 장전하고, 지닌 총이 모두 비었으면 도끼를 뽑는다 */
  function dryFire() {
    G.audio.dry(); G.reload();
    if (P.reloadT > 0 || !G.slotWeapon(4)) return;
    for (const w of P.weapons) { const W = G.WEAPONS[w]; if (W && W.ammo && (P.mags[w] > 0 || P.pool[W.ammo] > 0)) return; }
    G.feed('탄약이 다 떨어졌다 · 손도끼', G.inVR ? 'pick' : 'info'); G.selectSlot(4);
  }

  /* ---- 조준경 흔들림(PC) ---- 배율 높은 조준경으로 보면 숨 쉬듯 조금 흔들린다. 달리기 단추를 누르고 있으면 숨을 참아 거의 멎고, 4초가 지나면 숨이 차서 잠깐 더 흔들린다.
     P.breath 남은 숨(0~1), P.holdB 참고 있는가. scope.js는 G.aimSway가 있으면 자기 흔들림을 쉰다 */
  G.aimSway = true;
  const keyDown = {};
  window.addEventListener('keydown', (e) => { keyDown[e.code] = true; }); window.addEventListener('keyup', (e) => { keyDown[e.code] = false; }); window.addEventListener('blur', () => { for (const k in keyDown) keyDown[k] = false; });
  const runKey = () => !!keyDown[(G.KEY && G.KEY.run) || 'ShiftLeft'] || !!keyDown.ShiftRight;
  let swx = 0, swy = 0, gasp = 0, still = 0, clock = 0;
  function breathe(dt, id, W) {
    const amp0 = W.zoom >= 4 ? Math.max(W.sway || 0, 0.0015) : W.sway || 0, on = !G.inVR && amp0 > 0 && P.ads > 0.6 && P.alive && !P.down && !(P.reloadT > 0) && !P.vehicle;
    if (P.breath === undefined) P.breath = 1;
    if (gasp > 0) gasp -= dt;
    P.holdB = on && !(gasp > 0) && P.breath > 0 && runKey() && (P.speed || 0) < 4.2;
    if (P.holdB) { if ((P.breath -= dt / 4) <= 0) { P.breath = 0; gasp = 2.4; } } else P.breath = Math.min(1, P.breath + dt / (gasp > 0 ? 6 : 3));
    still += ((P.holdB ? 0.1 : gasp > 0 ? 1.6 : 1) - still) * (1 - Math.exp(-7 * dt));
    clock += dt;
    const a = on ? amp0 * still * (1 + 0.7 * (G.supp || 0)) * G.clamp((P.ads - 0.6) / 0.35, 0, 1) * (P.prone ? 0.35 : P.crouch ? 0.55 : 1) * (P.speed > 0.5 ? 2 : 1) : 0;
    const nx = (Math.sin(clock * 1.15) + Math.sin(clock * 2.7) * 0.35) * a, ny = (Math.cos(clock * 0.83) + Math.sin(clock * 1.9 + 1) * 0.22) * a;
    if (!on && Math.abs(swx) + Math.abs(swy) < 1e-6) return;
    G.camera.rotation.x += nx - swx; G.rig.rotation.y += ny - swy;
    lx += nx - swx; ly += ny - swy; swx = nx; swy = ny;       // 반동을 되돌리는 셈이 이것을 내가 움직인 것으로 여기지 않게
  }

  let cur = '';
  G.spreadNow = 0.01;
  G.fireTick = function (dt) {
    const id = P.weapons[P.cur], W = G.wstat(id), B = balOf(id);
    if (id !== cur) { cur = id; run = 0; salvo = 0; shLeft = 0; }
    since += dt;
    if (since > wait) { bloom = Math.max(0, bloom - dt / 0.35); run = since > wait + 0.35 ? 0 : run * Math.exp(-9 * dt); }     // 쉬면 0.35초 만에 퍼짐이 돌아오고 반동 무늬도 처음으로 간다
    G.spreadNow = cone(W, B);
    if (P.reloadT > 0 && W.shellT && shLeft > 1) shells(id, W);
    if (!(G.meleeTick && G.meleeTick(dt, W.slot === 'melee'))) fire(dt, id, W, B);      // 도끼를 들었거나 휘두르는 동안은 쏘지 않는다
    settle(dt, B);
    breathe(dt, id, W);
    G.spreadNow = cone(W, B);
  };
  const reset = () => { calm(); bloom = run = 0; since = 9; salvo = 0; buf = 0; gasp = 0; for (const b of bullets) b.on = false; };
  G.on('match', reset); G.on('title', reset); G.on('over', reset);
})();
