/* 잿빛 고리 · xrguide — 조작표 그림, 훈련장에서 하는 처음 배우기(열 걸음), 상황에 맞는 짧은 도움말(G.vrTip)
   누를 단추는 말로만 적지 않는다: 그 단추가 있는 손 위에 컨트롤러 그림이 떠서 깜빡이는 단추를 보여 준다. 나아간 데까지 기억하고, 건너뛰거나 다시 할 수 있다 */
(function () {
  'use strict';
  const G = window.G, P = G.player, U = G.XU, C = U.C, K = U.K, own = U.own;

  /* ── 단추 이름 ── 단추 배치를 맡은 파일(xrbind.js)이 있으면 지금 배치를 따른다 */
  const BASE = { walk: 'ls', turn: 'rs', fire: 'rt', reload: 'a', swap: 'b', jump: 'rs', heal: 'x', map: 'y', jet: 'lt', grab: 'lg' };
  U.keyOf = function (act) { const b = G.xrBindOf && G.xrBindOf(act), k = b && b.key; return k && k !== 'stick' ? k : BASE[act] || 'a'; };
  const gunKey = (k) => k === 'a' || k === 'b' || k[0] === 'r';
  const LET = (k) => { const right = gunKey(k) !== !!G.opt.lefty; return k === 'a' || k === 'x' ? (right ? 'A' : 'X') : k === 'b' || k === 'y' ? (right ? 'B' : 'Y') : k[1] === 't' ? '방아쇠' : k[1] === 'g' ? '그립' : '스틱'; };
  U.keyName = (act) => { const k = BASE[act] ? U.keyOf(act) : act, r = gunKey(k) !== !!G.opt.lefty; return (r ? '오른손 ' : '왼손 ') + LET(k); };
  function table() {                                           // 단추마다 하는 일: [짧게, 길게]
    const T = { ls: ['걷기', '누르면 달리기'], rs: ['돌기', ''], rt: ['쏘기', ''], lt: ['추진 배낭', '하늘에서 날기'], rg: ['잡기', '두 손으로 받치기'], lg: ['잡기 · 꺼내기', '가슴 던질 것 · 어깨 배낭'], x: ['회복', ''], y: ['쪽 넘기기 · 핑', '길게 분대에 알리기'], a: ['', ''], b: ['', ''] };
    const s = U.keyOf('swap'), r = U.keyOf('reload'), j = U.keyOf('jump'), put = (k, t, l) => { if (k === 'rs') T.rs[1] = '누르면 ' + t.replace(' · 넘기', ''); else T[k] = [t, l || '']; };
    put(r, '재장전'); put(j, '점프 · 넘기 · 타기'); put(s, '무기 바꾸기', '길게 고르기 바퀴');
    return T;
  }

  /* ── 컨트롤러 그림 ── 위에서 비스듬히 본 모양. gun 총 든 손인가, hi 밝힐 단추, 돌려주는 값은 단추마다의 자리 */
  function pad(g, cx, cy, s, gun, hi) {
    const right = gun !== !!G.opt.lefty, m = right ? 1 : -1, X = (v) => cx + v * s * m, Y = (v) => cy + v * s, k = gun ? ['rt', 'rg', 'rs', 'a', 'b'] : ['lt', 'lg', 'ls', 'x', 'y'];
    const spot = { t: [-0.26, -1.18], g: [-0.8, 0.52], s: [-0.24, -0.34], lo: [0.36, 0.02], hi: [0.44, -0.4] }, at = { [k[0]]: spot.t, [k[1]]: spot.g, [k[2]]: spot.s, [k[3]]: spot.lo, [k[4]]: spot.hi };
    g.save(); g.lineJoin = g.lineCap = 'round'; g.lineWidth = Math.max(3, s * 0.045); g.strokeStyle = C.paper;
    const P2 = (a) => { g.beginPath(); a.forEach((q, i) => (i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1])))); };
    const on = (n) => hi === n || hi === true;
    P2([[-0.6, -0.76], [-0.5, -1.36], [-0.02, -1.36], [0.08, -0.84]]); g.closePath(); g.fillStyle = on(k[0]) ? C.ember : '#2a3136'; g.fill(); g.stroke();      // 방아쇠
    g.beginPath(); g.moveTo(X(-0.5), Y(0.36)); g.quadraticCurveTo(X(-0.66), Y(1.3), X(-0.34), Y(1.72)); g.quadraticCurveTo(X(0), Y(1.9), X(0.3), Y(1.66)); g.quadraticCurveTo(X(0.5), Y(1.1), X(0.44), Y(0.4)); g.closePath(); g.fillStyle = '#1b2126'; g.fill(); g.stroke();      // 손잡이
    U.rr(g, X(-0.8) - s * 0.15, Y(0.24), s * 0.3, s * 0.62, s * 0.13); g.fillStyle = on(k[1]) ? C.ember : '#2a3136'; g.fill(); g.stroke();                       // 그립
    g.beginPath(); g.arc(cx, cy - s * 0.2, s * 0.82, 0, 6.2832); g.fillStyle = '#1b2126'; g.fill(); g.stroke();                                                   // 윗면
    const dot = (q, r, name, t) => { g.beginPath(); g.arc(X(q[0]), Y(q[1]), r * s, 0, 6.2832); g.fillStyle = on(name) ? C.ember : '#343c42'; g.fill(); g.stroke(); if (t) U.tx(g, t, X(q[0]), Y(q[1]) + s * 0.09, s * 0.25, { w: 800, a: 'center', c: on(name) ? C.ink : C.paper }); };
    dot(spot.s, 0.31, k[2]); g.beginPath(); g.arc(X(spot.s[0]), Y(spot.s[1]), 0.17 * s, 0, 6.2832); g.stroke();
    dot(spot.lo, 0.17, k[3], LET(k[3])); dot(spot.hi, 0.17, k[4], LET(k[4]));
    g.restore();
    const out = {}; for (const n in at) out[n] = [X(at[n][0]), Y(at[n][1])];
    return out;
  }
  /* 두 손 조작표: 가운데 그림 둘, 양옆에 이름표와 이음선 */
  U.pads = function (g, x, y, w, h) {
    const T = table(), s = Math.min(h * 0.24, w * 0.115), cy = y + h * 0.45;
    for (const sd of [0, 1]) {                                 // 0 왼손, 1 오른손
      const gun = (sd === 1) !== !!G.opt.lefty, cx = x + w * (sd ? 0.618 : 0.382), at = pad(g, cx, cy, s, gun), ks = gun ? ['rt', 'b', 'a', 'rs', 'rg'] : ['lt', 'y', 'x', 'ls', 'lg'], bw = w * 0.265, bx = sd ? x + w - bw : x, bh = (h - 40) / 5;
      U.tx(g, sd ? '오른손' : '왼손', cx, y + h - 34, 28, { w: 800, a: 'center' }); U.tx(g, gun ? '총 든 손' : '지도 든 손', cx, y + h - 2, 24, { w: 700, a: 'center', c: C.amber });
      ks.forEach((k, i) => {
        const by = y + i * (bh + 8), e = sd ? bx : bx + bw, q = at[k], off = k.length === 1 ? s * 0.19 : k[1] === 's' ? s * 0.32 : 0; q[0] += sd ? off : -off;
        U.rr(g, bx, by, bw, bh, 12); g.fillStyle = C.card; g.fill();
        g.strokeStyle = 'rgba(255,200,97,0.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(e, by + bh / 2); g.lineTo(e + (sd ? -26 : 26), by + bh / 2); g.lineTo(q[0], q[1]); g.stroke(); g.beginPath(); g.arc(q[0], q[1], 7, 0, 6.2832); g.fillStyle = C.amber; g.fill();
        const low = bh < 112, kw = U.tx(g, LET(k), bx + 14, by + (low ? bh * 0.36 : bh * 0.33), 22, { w: 800, c: C.amber });      // 상자가 낮으면 덧붙임을 단추 이름 옆에 적어 두 줄로 줄인다
        U.tx(g, T[k][0], bx + 14, by + bh * (low ? 0.79 : 0.62), 28, { w: 800, m: bw - 24 }); if (T[k][1]) U.tx(g, T[k][1], low ? bx + 26 + kw : bx + 14, by + bh * (low ? 0.36 : 0.88), 21, { w: 600, c: C.dim, m: bw - (low ? kw + 38 : 24) });
      });
    }
  };

  /* 조작표 아래의 덧붙임: 단추 그림에 다 적지 못한 동작. 이름은 지금 단추 배치를 따른다 */
  U.padsMore = function (g, x, y, w, h) {
    const N = G.xrBind || ((a) => ({ crouch: '스틱 아래로', stand: '스틱 위로', take: U.keyName('reload') + ' 길게', mode: U.keyName('swap') + ' 길게' })[a]);
    const L = [[N('crouch'), '웅크리기 · 길게 엎드림'], [N('take'), '바닥의 총과 바꾸기'], [N('stand'), '일어서기'], [N('mode'), '고르기 바퀴 · 발사 방식']], bw = (w - 10) / 2, bh = (h - 8) / 2;
    L.forEach((q, i) => {
      const bx = x + (i & 1) * (bw + 10), by = y + (i >> 1) * (bh + 8); U.rr(g, bx, by, bw, bh, 12); g.fillStyle = C.card; g.fill();
      const tw = U.tx(g, q[0], bx + 14, by + bh / 2 + 8, 22, { w: 800, c: C.amber, m: 180 }); U.tx(g, q[1], bx + 28 + tw, by + bh / 2 + 9, 25, { w: 800, m: bw - tw - 40 });
    });
  };

  /* ── 손 위의 그림 ── 누를 손의 컨트롤러 위 12 cm에 떠서 나를 본다. 단추가 바뀔 때만 다시 그린다 */
  const gh = {}, v = new THREE.Vector3(), TF = U.F();
  function ghost(h, key) {
    let q = gh[h];
    if (!q) { if (!key) return; const m = G.sheet(256, 320, 0.088, 0.11); m.visible = false; m.renderOrder = 40; m.material.depthTest = false; m.frustumCulled = false; m.name = 'vr-pad'; G.scene.add(m); q = gh[h] = { m: m, k: '' }; }
    const c = U.ptr[h].c, tag = key + G.opt.lefty;
    q.m.visible = !!key && !!c;
    if (!q.m.visible) return;
    if (q.k !== tag) { q.k = tag; const g = q.m.userData.g; g.clearRect(0, 0, 256, 320); U.rr(g, 3, 3, 250, 314, 26); g.fillStyle = C.glass; g.fill(); g.lineWidth = 4; g.strokeStyle = C.amber; g.stroke(); pad(g, 128, 148, 76, h === 'R', key); q.m.userData.tex.needsUpdate = true; U.paints++; }
    const s = 1 + 0.05 * Math.sin(G.now * 7);
    const o = beside(h);
    q.m.position.set(U.ptr[h].pos.x + o[0], U.ptr[h].pos.y + 0.13, U.ptr[h].pos.z + o[1]); q.m.lookAt(P.hx, P.hy, P.hz); q.m.scale.setScalar(s * U.opt('vrText'));
  }

  /* 손목판과 총을 가리지 않게 바깥쪽으로 비켜 세운다(왼손이면 왼쪽, 오른손이면 오른쪽) */
  const of = [0, 0];
  function beside(h) { const r = U.side(h) === 'right' ? 1 : -1, l = Math.hypot(P.fx, P.fz) || 1, d = r * (h === 'L' ? 0.25 : 0.13); of[0] = (-P.fz / l) * d; of[1] = (P.fx / l) * d; return of; }

  /* ── 짧은 도움말 ── 손 가까이에 몇 초 떴다 사라진다. 같은 도움말은 세 번까지만 */
  const tip = { t: 0, s: '', h: '', key: '', q: [] };
  G.vrTip = function (id, text, hand, sec, key) {
    if (!G.inVR || !U.opt('vrTips') || run) return false;
    const T = own.tips || (own.tips = {});
    if ((T[id] | 0) >= 3 || tip.s === text) return false;
    if (tip.t > 0) { if (tip.q.length < 3 && !tip.q.some((q) => q[0] === id)) tip.q.push([id, text, hand, sec, key]); return false; }
    T[id] = (T[id] | 0) + 1; U.keep();
    tip.id = id; tip.s = text; tip.h = hand === 'R' || hand === 'right' ? 'R' : hand === 'L' || hand === 'left' ? 'L' : ''; tip.t = sec || 5; tip.key = key || '';
    return true;
  };
  function tips(dt) {
    if (tip.t <= 0) { if (tip.s) { tip.s = ''; if (!run) { ghost('R', ''); ghost('L', ''); } } if (tip.q.length && !run) { const q = tip.q.shift(); G.vrTip(q[0], q[1], q[2], q[3], q[4]); } return; }
    tip.t -= dt;
    if (run || G.paused || G.state === 'over' || (tip.id === 'jet' && !P.air)) { tip.t = 0; return; }
    if (U.quiet || (P.vehicle && tip.id !== 'wheel') || G.vrBagOpen || U.menu.open || G.now - U.aimAt < 0.1) { ghost('R', ''); ghost('L', ''); tip.t += dt; return; }      // 배낭·바퀴·메뉴를 보거나 겨누는 동안은 기다린다
    const c = tip.h && U.ptr[tip.h].c, f = G.clamp(tip.t * 3, 0, 1), w = U.wide(1.2, tip.s, 's');
    if (tip.key && tip.h) ghost(tip.h, tip.key);
    if (c && v.copy(U.ptr[tip.h].pos).distanceToSquared(G.camera.getWorldPosition(new3)) < 1) { const o = beside(tip.h); U.face(TF, v.x + o[0], v.y + (tip.key ? 0.05 : 0.13), v.z + o[1]); } else U.at(TF, 0, -21, 1.4);
    U.plate(U.Bo, TF, 0, 0, w + 2, 2.1, 0.7, K.ink, 0.88 * f); U.plate(U.Bo, TF, 0, 0, w + 2, 2.1, 0.7, K.amber, 0.7 * f, 'frame'); U.say(U.Bo, TF, 0, 0, 1.2, tip.s, K.white, f, 0.5, 's');
  }
  const new3 = new THREE.Vector3();
  /* 언제 어떤 도움말을 띄우는가(1초에 두 번만 살핀다) */
  let wt = 0, seenGuns = 0;
  function watch(dt) {
    if ((wt -= dt) > 0) return;
    wt = 0.5;
    if (G.state !== 'play' || !P.alive || P.down || !U.opt('vrTips')) return;
    const id = P.weapons[P.cur], W = G.WEAPONS[id];
    if (P.air) { if (P.vy < -4) G.vrTip('jet', U.keyName('jet') + ' · 추진 배낭으로 날기', 'L', 6, 'lt'); return; }
    if (W && W.mag && !P.mags[id] && P.ammo > 0 && !(P.reloadT > 0) && !G.vrReloadStep) G.vrTip('reload', U.keyName('reload') + ' · 재장전', 'R', 4, U.keyOf('reload'));
    else if (P.hp < 55 && !(P.healT > 0) && (P.meds > 0 || P.bandages > 0 || P.drinks > 0)) G.vrTip('heal', U.keyName('heal') + ' · 회복', 'L', 4, 'x');
    else if (P.weapons.length > Math.max(1, seenGuns)) { G.vrTip('wheel', U.keyName('swap') + ' 누르고 있기 · 고르기 바퀴', 'R', 5, U.keyOf('swap')); seenGuns = P.weapons.length; }
    else if (P.spare && P.spare.length + (P.meds || 0) + (P.bandages || 0) + (P.nades || 0) > 4) G.vrTip('bag', '어깨 너머로 손을 넘겨 그립 · 배낭', 'L', 5, 'lg');
    else if (!P.vehicle) for (const c of G.vehicles) if (Math.abs(c.x - P.hx) < 3.4 && Math.abs(c.z - P.hz) < 3.4) { G.vrTip('car', U.keyName('jump') + ' · 차에 타기', 'R', 4, U.keyOf('jump')); break; }
  }
  G.on('match', () => { seenGuns = 1; tip.t = 0; tip.q.length = 0; });

  /* ── 처음 배우기 ── 걸음마다 { t 제목, s 할 일, key 밝힐 단추(또는 함수), at 손, need 채울 값, now() 지금 값 } */
  let p, run = false, step = 0, base = {}, okT = 0, val = 0, sig = '', far = 0, begin = 0;
  const cnt = { hit: 0, wheel: 0, page: 0, press: 0 };
  const nadeN = () => (P.nades | 0) + (P.smokes | 0) + (P.flashes | 0) + (P.fires | 0);
  const STEPS = [
    { t: '가리키고 누르기', s: () => '아무 손으로나 아래 단추를 가리키고 방아쇠를 당기세요. 가까우면 손끝으로 눌러도 됩니다.', key: 'rt', need: 1, now: () => cnt.press },
    { t: '걷기', s: () => '지도 든 손 스틱을 밀어 3 m쯤 걸어 보세요. 누르면 달립니다.', key: 'ls', need: 3, u: ' m', now: () => base.walk },
    { t: '돌기', s: () => '총 든 손 스틱을 옆으로 튕겨 몸을 돌리세요. 직접 돌아도 됩니다.', key: 'rs', need: 90, u: '도', now: () => base.turn },
    { t: '몸 낮추기', s: () => '무릎을 굽혀 실제로 몸을 낮춰 보세요. 앉아서 한다면 총 든 손 스틱을 아래로 당기세요.', key: 'rs', need: 1, now: () => (P.crouch || P.prone || P.hy - P.y < base.eye - 0.32 ? 1 : 0) },
    { t: '쏘기', s: () => '붉은 점을 과녁에 얹고 총 든 손 방아쇠. 다른 손으로 총을 받치면 흔들림이 줄어듭니다.', key: 'rt', need: 3, u: '번', now: () => Math.max(cnt.hit, ((G.rangeHits | 0) - base.range) || 0) },
    { t: '재장전', s: () => (U.opt('vrReload') && G.vrBusyHands ? U.keyName('reload') + '로 탄창을 빼고, 허리춤에서 새 탄창을 꺼내 총에 끼우세요. 탄창을 뺀 뒤 ' + LET(U.keyOf('reload')) + '를 길게 누르고 있으면 저절로 장전됩니다.' : U.keyName('reload') + ' 단추를 누르세요.'), key: () => U.keyOf('reload'), need: 1, now: () => base.reload },
    { t: '고르기 바퀴', s: () => U.keyName('swap') + ' 단추를 누르고 있으면 바퀴가 뜹니다. 손이나 스틱으로 골라 놓으세요.', key: () => U.keyOf('swap'), need: 1, now: () => cnt.wheel },
    { t: '던지기', s: () => '지도 든 손을 가슴에 대고 그립을 쥐어 꺼낸 뒤, 휘두르며 놓으세요.', key: 'lg', need: 1, now: () => (base.threw || base.nade > nadeN() ? 1 : 0) },
    { t: '손목판', s: () => '지도 든 손목을 보세요. 총 든 손 검지로 이름표를 누르거나 ' + U.keyName('map') + ' 단추로 쪽을 넘깁니다.', key: 'y', need: 2, u: '번', now: () => cnt.page },
    { t: '배낭', s: () => '지도 든 손을 어깨 너머로 넘겨 그립을 쥐세요. 다시 하거나 ' + U.keyName('map') + ' 단추로 닫습니다.', key: 'lg', need: 1, now: () => (G.vrBagOpen || base.bag ? ((base.bag = 1), 1) : 0) }
  ];
  const mark = () => {
    const w = P.weapons[P.cur], m = (P.mags && P.mags[w]) || 0; if (STEPS[step] && STEPS[step].t === '재장전' && m > 3) P.mags[w] = Math.ceil(m * 0.4);      // 쏘기를 건너뛰어 탄창이 가득하면 장전할 것이 없다: 몇 발 덜어 둔다
    base = { walk: 0, turn: 0, x: P.hx, z: P.hz, yaw: Math.atan2(P.fx, P.fz), eye: P.hy - P.y, range: G.rangeHits | 0, reload: 0, was: false, mags: Object.assign({}, P.mags), nade: nadeN(), bag: 0 }; cnt.hit = cnt.wheel = cnt.page = cnt.press = 0; val = 0;
  };
  const g0 = () => own.guide || (own.guide = { step: 0, done: false });
  function draw(g) {
    const S = STEPS[step], W = 704, end = step >= STEPS.length;
    U.glass(p);
    for (let i = 0; i < STEPS.length; i++) { const x = 32 + i * 42; g.fillStyle = i < step ? C.amber : i === step ? C.paper : C.faint; g.fillRect(x, 32, 34, i === step ? 12 : 8); }
    if (end) { U.ic(g, 'v_check', W / 2, 140, 90, C.amber); U.tx(g, '다 익혔습니다', W / 2, 246, 46, { w: 800, a: 'center' }); U.tx(g, '잊으면 메뉴의 조작표를 보세요', W / 2, 292, 27, { w: 600, a: 'center', c: C.dim }); U.btn(p, 32, 324, 314, 84, { t: '더 연습하기', size: 30, act: () => stop() }); U.btn(p, 358, 324, 314, 84, { t: '개인 대기실', main: true, size: 30, act: () => { stop(); G.toTitle(); } }); return; }
    U.tx(g, step + 1 + ' / ' + STEPS.length, W - 32, 50, 25, { f: U.FM, a: 'right', c: C.dim });
    U.tx(g, S.t, 32, 112, 48, { w: 800 });
    U.wrap(g, S.s(), 32, 160, 30, W - 64, 42);
    if (step === 0) U.btn(p, 32, 262, 640, 96, { t: '여기를 누르세요', ic: 'v_hand', main: true, size: 36, act: () => { cnt.press = 1; } });
    else { const k = G.clamp(val / S.need, 0, 1); U.bar(g, 32, 296, 500, 22, k, okT > 0 ? C.blue : C.amber); if (okT > 0) { U.ic(g, 'v_check', 556, 306, 40, C.blue); U.tx(g, '좋습니다', W - 28, 316, 25, { w: 800, a: 'right', c: C.blue, m: 98 }); } else U.tx(g, (S.u === ' m' ? val.toFixed(1) : Math.floor(val)) + '/' + S.need + (S.u || ''), 672, 316, 27, { f: U.FM, a: 'right' }); }
    U.btn(p, 32, 368, 200, 62, { t: '이전', ic: 'v_left', off: step === 0, size: 26, act: () => to(step - 1) }); U.btn(p, 244, 368, 200, 62, { t: '건너뛰기', ic: 'v_right', size: 26, act: () => to(step + 1) }); U.btn(p, 456, 368, 216, 62, { t: '그만두기', ic: 'v_x', size: 26, act: () => stop() });
  }
  const seat = () => U.place(p, 1.45, G.opt.lefty ? -0.5 : 0.5, -0.12);
  function to(n) {
    step = G.clamp(n, 0, STEPS.length); okT = 0; mark(); g0().step = step >= STEPS.length ? 0 : step; if (step >= STEPS.length) g0().done = true; U.keep(); U.redraw(p, true);
    if (step >= STEPS.length) { if (G.vrBag) G.vrBag(false); ghost('R', ''); ghost('L', ''); U.snd('open'); }
  }
  function start() {
    if (!G.inVR) return;
    if (G.state !== 'room' || !G.solo) G.enterRoom(true);
    begin = 0.6; run = true; tip.t = 0;
  }
  function stop() { if (!run) return; run = false; begin = 0; U.open(p, false); ghost('R', ''); ghost('L', ''); if (G.state === 'room') G.vrMenuFor('room'); }
  G.vrGuide = { start: start, stop: stop, done: () => !!g0().done, step: () => (run ? step : -1), go: to };

  G.initXRGuide = function () {
    p = U.panel({ name: 'guide', W: 704, H: 448, w: 0.78, h: 0.4964, draw: draw, order: 44.2 });
    G.on('hit', () => { cnt.hit++; }); G.on('vrwheel', () => { cnt.wheel++; }); G.on('vrpage', () => { cnt.page++; });
    for (const e of ['match', 'title', 'xr']) G.on(e, (on) => { if (run && !(e === 'xr' && on) && !begin) stop(); });
  };
  /* 쏘기 걸음: 가운데 과녁 위에 표식, 등지고 있으면 어느 쪽인지 화살표 */
  const GF = U.F();
  function pointer() {
    const x = 0, y = G.SHIP.y + 2.15, z = 11.8, D = Math.hypot(x - P.hx, z - P.hz), r = G.angDiff(Math.atan2(P.fx, P.fz), Math.atan2(x - P.hx, z - P.hz)), b = 0.35 * Math.sin(G.now * 5);
    if (Math.abs(r) < 0.55) { U.face(GF, x, y, z); U.Bo.q(GF, 0, 0.9 + b, 1.5, 1.5, U.cells.tri, K.amber, 1, Math.PI); U.say(U.Bo, GF, 0, 2.6 + b, 1.2, '과녁', K.white, 1, 0.5, 's'); return; }
    U.at(GF, 0, -13, 1.5); const s = '과녁은 ' + U.dirWord(x, z) + '에 있습니다', w = U.wide(1.2, s, 's');
    U.plate(U.Bo, GF, 0, 0, w + 4.6, 2.3, 0.7, K.ink, 0.86); U.say(U.Bo, GF, -w / 2 - 1.2, 0, 1.2, s, K.white, 1, 0, 's'); U.Bo.q(GF, w / 2 + 0.9, 0, 2, 2, U.cells.arw, K.amber, 1, U.rel(x, z));
  }
  U.ticks.push(function (dt) {
    tips(dt); if (!run) watch(dt);
    if (!run) return;
    if (G.state !== 'room') { if (!begin) stop(); return; }
    if (begin > 0) { if ((begin -= dt) > 0) return; begin = 0; step = g0().done ? 0 : G.clamp(g0().step | 0, 0, STEPS.length - 1); mark(); if (!U.menu.fixed && G.vrMenuState().kind === 'room') U.open(U.menu, false); U.open(p, true); seat(); U.redraw(p, true); }      // 갑판의 큰 메뉴는 배우는 동안 치운다(과녁을 가리지 않게)
    if (G.paused) return;
    /* 멀어지거나 등지면 천천히가 아니라 잠깐 뒤 옆에 다시 선다 */
    const m = p.mesh.position, D = Math.hypot(m.x - P.hx, m.z - P.hz), A = Math.abs(G.angDiff(Math.atan2(P.fx, P.fz), Math.atan2(m.x - P.hx, m.z - P.hz)));
    far = D > 2.3 || D < 0.6 || A > 1.15 ? far + dt : 0; if (far > 0.9 && !P.air) { far = 0; seat(); }
    if (step >= STEPS.length) return;
    const S = STEPS[step], yaw = Math.atan2(P.fx, P.fz), d = Math.hypot(P.hx - base.x, P.hz - base.z);
    if (d < 1.5) base.walk += d; base.x = P.hx; base.z = P.hz; const da = Math.abs(G.angDiff(base.yaw, yaw)); base.turn += (da * 180) / Math.PI; base.yaw = yaw;
    const id = P.weapons[P.cur], mg = P.mags[id] || 0; if (base.id === id && mg > (base.mg || 0) + 0.5 && base.mg !== undefined) base.reload = 1; base.id = id; base.mg = mg;
    const hd = !!(G.nadeHeld && G.nadeHeld()); if (base.held && !hd) base.threw = 1; base.held = hd;      // 갑판에서는 던져도 개수가 줄지 않는다
    const key = typeof S.key === 'function' ? S.key() : S.key, h = gunKey(key) ? 'R' : 'L';
    ghost(h, okT > 0 ? '' : key); ghost(h === 'R' ? 'L' : 'R', '');
    if (step === 4 && okT <= 0) pointer();
    if (okT > 0) { if ((okT -= dt) <= 0) to(step + 1); return; }
    val = Math.min(S.need, S.now());
    if (val >= S.need) { okT = 1.1; U.snd('open'); G.haptic('right', 0.6, 60); G.haptic('left', 0.6, 60); U.redraw(p, true); return; }
    const s = step + '|' + (S.u === ' m' ? val.toFixed(1) : Math.floor(val / (S.need > 20 ? 15 : 1))); if (s !== sig) { sig = s; p.dirty = true; }
  });
})();
