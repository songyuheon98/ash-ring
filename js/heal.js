/* 잿빛 고리 · heal — 회복 물품(붕대·구급상자·회복 물약)과 활력 */
(function () {
  'use strict';
  const G = window.G, P = G.player;
  /* t 쓰는 시간(초), hp 한 번에 차는 체력, cap 그 물품으로 채울 수 있는 한계, boost 활력, key 단축키, have 가진 수를 적은 자리 */
  const HEAL = (G.HEAL = {
    bandage: { name: '붕대', t: 1.7, hp: 15, cap: 75, boost: 0, key: 8, have: 'bandages' },
    med: { name: '구급상자', t: 4, hp: 100, cap: 100, boost: 0, key: 7, have: 'meds' },
    drink: { name: '회복 물약', t: 2.2, hp: 0, cap: 100, boost: 45, key: 9, have: 'drinks' }
  });
  const HIGH = 60;                                            // 활력이 이보다 높으면 회복과 걸음이 더 빨라진다
  let ran = 0, wasSprint = false, begunAt = -9;

  const has = (k) => (P[HEAL[k].have] || 0) > 0;
  const say = (t) => { if (G.feed) G.feed(t, G.inVR ? 'pick' : 'info'); return false; };      // VR의 눈앞 알림은 'info'를 띄우지 않는다
  const sound = (k) => { const A = G.audio, f = (k === 'bandage' && A.bandage) || (k === 'drink' && A.drink) || A.heal; if (f) f(); };
  const driving = () => !!(P.vehicle && P.vehicle.driver === P);
  const flying = () => P.glide || P.jet || (P.air && P.vy > 2);      // 낮은 턱을 내려설 때 잠깐 뜨는 것은 치지 않는다

  G.speedK = () => (P.boost > HIGH ? 1.07 : P.boost > 0 ? 1.03 : 1);

  function begin(kind) {
    P.healKind = kind; P.healMax = P.healT = HEAL[kind].t; P.reloadT = 0; ran = 0; begunAt = performance.now();
    sound(kind);
  }
  G.healStop = function (why) {
    if (!(P.healT > 0)) return false;
    P.healT = 0; P.healKind = '';
    if (why) say(why);
    return true;
  };
  /* 물품 하나를 쓰기 시작한다. 같은 것을 다시 부르면 멈추고, 다른 것을 부르면 바꿔 쓴다. 물품은 다 썼을 때 줄어든다 */
  G.healUse = function (kind) {
    const H = HEAL[kind];
    if (!H || G.state !== 'play' || !P.alive || P.down) return false;
    if (P.healT > 0 && P.healKind === kind && performance.now() - begunAt < 150) return true;      // 한 번 누른 것이 두 곳에서 들어와도 바로 멈추지 않는다
    if (P.healT > 0 && P.healKind === kind) { G.healStop('치료를 멈췄다'); return false; }
    if (!has(kind)) return say(H.name + (kind === 'drink' ? '이' : '가') + ' 없다');
    if (kind === 'bandage' && P.hp >= H.cap) return say('붕대로는 체력 ' + H.cap + '까지만 회복한다');
    if (kind === 'med' && P.hp >= 100) return say('체력이 가득하다');
    if (kind === 'drink' && P.boost >= 99) return say('활력이 가득하다');
    if (driving()) return say('운전 중에는 쓸 수 없다');
    if (flying() || (G.mantle && G.mantle.on)) return say('땅에 서서 써야 한다');
    begin(kind);
    if (G.inVR) say(H.name + ' 쓰는 중 · ' + H.t.toFixed(1) + '초');      // VR에는 치료 고리가 없다
    return true;
  };
  /* 지금 가장 알맞은 물품을 고른다. 쓰는 중이면 멈춘다 */
  function best() {
    const m = has('med'), b = has('bandage'), d = has('drink');
    if (P.hp < 50) return m ? 'med' : b ? 'bandage' : d ? 'drink' : '';
    if (P.hp < 75) return b ? 'bandage' : m ? 'med' : d ? 'drink' : '';
    if (P.hp < 100) return m && P.meds >= 2 ? 'med' : d && P.boost < HIGH ? 'drink' : m ? 'med' : d && P.boost < 99 ? 'drink' : '';
    return d && P.boost < HIGH ? 'drink' : '';
  }
  G.useMed = function () {
    if (G.state !== 'play' || !P.alive || P.down) return;
    if (P.healT > 0) { G.healStop('치료를 멈췄다'); return; }
    const k = best();
    if (k) G.healUse(k);
    else if (P.hp >= 100) say(P.boost >= HIGH ? '체력과 활력이 충분하다' : '체력이 가득하다');
    else if (P.hp >= 75 && has('bandage')) say('붕대로는 체력 75까지만 회복한다');
    else if (P.boost > 0) say('활력으로 회복하는 중이다');
    else say('쓸 수 있는 회복 물품이 없다');
  };

  function done() {
    const k = P.healKind, H = HEAL[k] || HEAL.med, h0 = P.hp;
    P[H.have] = Math.max(0, (P[H.have] || 0) - 1);
    if (H.hp) P.hp = Math.max(P.hp, Math.min(H.cap, P.hp + H.hp));
    if (H.boost) P.boost = Math.min(100, (P.boost || 0) + H.boost);
    if (G.haptic) G.haptic('left', 0.45, 60);
    if (k === 'bandage' && P.hp < H.cap && has(k)) { begin(k); return; }      // 붕대는 한계까지 이어서 감는다
    P.healT = 0; P.healKind = '';
    if (G.feed) G.feed(H.boost ? '활력 +' + H.boost : k === 'bandage' ? '붕대 · 체력 ' + Math.round(P.hp) : '체력 +' + Math.round(P.hp - h0), 'pick');
  }

  /* updatePlayer가 매 프레임 부른다(사격보다 먼저): 활력, 쓰는 시간, 끊기는 조건 */
  G.healTick = function (dt) {
    const sprint = !!P.sprint, rise = sprint && !wasSprint;
    wasSprint = sprint;
    if (G.state !== 'play' || !P.alive || P.down) { if (P.healT > 0) { P.healT = 0; P.healKind = ''; } return; }
    if (P.boost > 0) {
      if (P.hp < 100) P.hp = Math.min(100, P.hp + (P.boost > HIGH ? 1.7 : 1) * dt);
      P.boost = Math.max(0, P.boost - dt / 1.5);
    }
    if (!(P.healT > 0)) return;
    ran += dt;
    if (P.trig && !P.trigPrev) G.healStop('치료를 멈췄다 · 사격');
    else if (driving()) G.healStop('치료를 멈췄다 · 운전');
    else if (flying() || (G.mantle && G.mantle.on)) G.healStop('치료를 멈췄다 · 도약');
    else if (rise || P.slideT > 0 || (ran > 0.35 && !P.air && P.speed > 5.4)) G.healStop('치료를 멈췄다 · 달리기');      // 달리다가 쓰기 시작하면 0.35초 안에 걸음을 늦춘다
    else if ((P.healT -= dt) <= 0) done();
  };

  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || G.state !== 'play' || G.paused) return;
    const t = e.target;
    if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    const K = G.KEY || {}, is = (a, d) => e.code === (K[a] === undefined ? d : K[a]), k = is('med', 'Digit7') ? 'med' : is('bandage', 'Digit8') ? 'bandage' : is('drink', 'Digit9') ? 'drink' : '';      // 바꾼 단축키를 따른다
    if (k) G.healUse(k);
  });
})();
