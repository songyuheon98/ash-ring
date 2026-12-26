/* 잿빛 고리 · xrbind — VR 단추 배치표. 동작과 단추의 짝은 모두 이 표에 있다: xr.js는 단추를 직접 묻지 않고 G.xrEv.동작을 읽는다.
   안내판을 그리는 쪽은 G.xrBind('reload') → '오른손 A'처럼 지금 배치의 단추 이름을 받아 쓴다(왼손잡이면 저절로 거울처럼 바뀐다) */
(function () {
  'use strict';
  const G = window.G;
  /* 단추 이름은 손의 역할로 적는다: r로 시작하면 총 든 손, l로 시작하면 지도 든 손. a·b는 총 든 손의 아래·위 단추, x·y는 지도 든 손의 아래·위 단추.
     rd·ru는 총 든 손 스틱을 아래·위로 민 것. 뒤에 붙는 표시:
       (없음) 누른 순간. 같은 단추에 '+' 동작이 또 있고 지금 할 수 있으면(WHEN) 짧게 눌렀다 뗀 순간      !  '+' 동작이 있어도 누른 순간 바로
       +      0.35초 누르고 있으면 한 번                                         =  누르고 있는 동안 내내 */
  const MOVE = { sprint: 'ls', jet: 'lt=', grab: 'lg=', grip: 'rg=', map: 'y', ping: 'y+', heal: 'x', fire: 'rt=', crouch: 'rd!', prone: 'rd+', stand: 'ru' };
  const DRIVE = { gas: 'rt=', brake: 'lt=', horn: 'x', handbrake: 'a=', seat: 'ls+', leave: 'rs', wheelL: 'lg=', wheelR: 'rg=', map: 'y', ping: 'y+' };      // 모는 사람
  const RIDE = { fire: 'rt=', heal: 'x', seat: 'ls+', leave: 'rs', grab: 'lg=', grip: 'rg=', map: 'y', ping: 'y+' };      // 얻어 타고 가는 사람: 쏘고 갈아 끼운다
  const PRESETS = (G.XRPRESETS = [
    { name: '기본', note: '스틱을 눌러 점프', move: Object.assign({ jump: 'rs', reload: 'a', take: 'a+', swap: 'b', mode: 'b+' }, MOVE), drive: DRIVE, ride: Object.assign({ reload: 'a', swap: 'b', mode: 'b+' }, RIDE) },
    { name: '점프 단추', note: '아래 단추로 점프, 스틱을 눌러 무기 바꾸기', move: Object.assign({ jump: 'a', reload: 'b', take: 'b+', swap: 'rs', mode: 'rs+' }, MOVE), drive: DRIVE, ride: Object.assign({ reload: 'b', swap: 'a', mode: 'a+' }, RIDE) }
  ]);
  /* 길게 누르는 동작이 지금 뜻이 있는가. 아니면 같은 단추의 짧은 동작이 뗄 때까지 기다리지 않고 누른 순간 바로 나간다(발밑에 바꿀 총이 없으면 재장전이 늦어지지 않는다) */
  const WHEN = (G.XRWHEN = { take: () => !!G.swapOffer, mode: () => { const W = G.WEAPONS[G.player.weapons[G.player.cur]]; return !!(G.nextMode && W && W.modes && W.modes.length > 1); } });
  /* 동작 이름(안내판과 설정 화면이 그대로 쓴다). 표에 없는 스틱 동작은 아래 STICK이 이름을 낸다 */
  const NAMES = (G.XRACTIONS = { walk: '이동', turn: '돌기', fire: '발사', reload: '재장전', swap: '무기 바꾸기', mode: '발사 방식', take: '발밑의 총과 맞바꾸기', jump: '점프 · 짚고 넘기 · 차 타기', crouch: '웅크리기', prone: '엎드리기', stand: '일어서기',
    sprint: '달리기', jet: '추진 배낭', grab: '붙잡기 · 꺼내기 · 일으키기', grip: '총 든 손으로 붙잡기', heal: '회복', map: '손목 지도 확대', ping: '분대 핑',
    steer: '조향', gas: '가속', brake: '제동 · 후진', handbrake: '손브레이크', horn: '경적', seat: '자리 바꾸기', leave: '내리기', wheelL: '핸들 잡기', wheelR: '핸들 잡기 · 핸들 밖에서 쥐면 총 겨누기' });
  const STICK = { walk: 'L', steer: 'L', turn: 'R' };
  const PART = { t: '방아쇠', g: '그립', s: '스틱 누르기', d: '스틱 아래로', u: '스틱 위로' };

  /* 스틱으로 웅크리는 배치(두 배치 모두)에서 쓰는 가상 단추까지 합친 열두 단추 */
  const KEYS = (G.XRKEYS = ['lt', 'lg', 'ls', 'x', 'y', 'rt', 'rg', 'rs', 'a', 'b', 'rd', 'ru']), HOLD = 0.35;
  const E = (G.xrEv = {}), ACTS = [], ctxs = { move: null, drive: null, ride: null }, NK = KEYS.length, T = new Float64Array(NK), fired = new Uint8Array(NK), was = new Uint8Array(NK), RD = 10, RU = 11;
  const preset = () => PRESETS[G.opt.vrPad === undefined ? 0 : G.clamp(G.opt.vrPad | 0, 0, PRESETS.length - 1)];

  /* 표를 단추마다 { tap 짧게, now 누른 순간, hold 길게, on 누르는 동안 }으로 풀어 둔다: 매 프레임 글자를 뜯어보지 않는다 */
  let made = null;                                            // 지금 풀어 둔 배치
  function compile() {
    const P = (made = preset());
    for (const a in E) E[a] = false;
    for (const c in ctxs) {
      const M = {};
      for (const k of KEYS) M[k] = { tap: '', now: '', hold: '', on: '' };
      for (const act in P[c]) {
        const s = P[c][act], m = /[!+=]$/.test(s) ? s.slice(-1) : '', k = m ? s.slice(0, -1) : s, slot = m === '+' ? 'hold' : m === '=' ? 'on' : m === '!' ? 'now' : 'tap';
        if (!M[k]) continue;
        M[k][slot] = act; E[act] = false; if (ACTS.indexOf(act) < 0) ACTS.push(act);
      }
      for (const k of KEYS) if (M[k].tap && !M[k].hold) { M[k].now = M[k].tap; M[k].tap = ''; }      // 길게 누르는 동작이 없으면 기다릴 까닭이 없다
      ctxs[c] = KEYS.map((k) => M[k]);
    }
  }
  compile();
  G.onOpt((k) => { if (k === 'lefty') G.emit('xrbind'); });

  /* 한 프레임: now는 지금 누른 단추(다른 꾸러미가 가져간 것은 빠져 있다), rx·ry는 총 든 손 스틱. 결과는 G.xrEv에 담긴다 */
  G.xrEval = function (now, dt, ctx, rx, ry) {
    if (made !== preset()) { compile(); G.emit('xrbind'); }  // 설정을 누가 어떻게 바꾸었든 다음 프레임부터 새 배치
    const M = ctxs[ctx], ax = Math.abs(rx), ay = Math.abs(ry);
    now.rd = ry > (was[RD] ? 0.42 : 0.72) && (!!was[RD] || ay > ax * 1.6);
    now.ru = ry < (was[RU] ? -0.42 : -0.72) && (!!was[RU] || ay > ax * 1.6);
    for (let i = 0; i < ACTS.length; i++) E[ACTS[i]] = false;
    for (let i = 0; i < NK; i++) {
      const b = M[i], d = !!now[KEYS[i]], w = was[i];
      if (d && !w) { T[i] = 0; fired[i] = 0; if (b.now) E[b.now] = true; if (b.hold && b.tap && WHEN[b.hold] && !WHEN[b.hold]()) { fired[i] = 1; E[b.tap] = true; } }
      if (d) {
        T[i] += dt;
        if (b.on) E[b.on] = true;
        if (b.hold && !fired[i] && T[i] >= HOLD) { fired[i] = 1; E[b.hold] = true; }
      } else if (w && b.tap && !fired[i] && T[i] < HOLD + 0.1) E[b.tap] = true;
      was[i] = d ? 1 : 0;
    }
    return E;
  };
  /* 누르던 것을 모두 잊는다(헤드셋을 벗었다 썼거나 상태가 바뀌었을 때). 짧게 누르기 동작이 뒤늦게 나가지 않는다 */
  G.xrForget = function () { T.fill(9); fired.fill(1); was.fill(0); for (const a of ACTS) E[a] = false; };

  /* ── 안내용 이름 ── */
  const side = (gun) => (gun !== !!G.opt.lefty ? '오른손' : '왼손');                       // 총 든 손이 오른손인가
  function split(act) {
    const P = preset(), s = P.move[act] || P.drive[act] || P.ride[act];
    if (!s) return null;
    const m = /[!+=]$/.test(s) ? s.slice(-1) : '';
    return { key: m ? s.slice(0, -1) : s, hold: m === '+', on: m === '=' };
  }
  /* 동작 → { key, gun 총 든 손인가, side '오른손'|'왼손', part 단추 이름, hold 길게 }. 없는 동작이면 null */
  G.xrBindOf = function (act) {
    if (STICK[act]) return { key: 'stick', gun: STICK[act] === 'R', side: side(STICK[act] === 'R'), part: '스틱', hold: false };
    const b = split(act);
    if (!b) return null;
    const k = b.key, gun = k === 'a' || k === 'b' || k[0] === 'r', right = gun !== !!G.opt.lefty;
    const part = k === 'a' || k === 'x' ? (right ? 'A' : 'X') : k === 'b' || k === 'y' ? (right ? 'B' : 'Y') : PART[k[1]];
    return { key: k, gun: gun, side: side(gun), part: part, hold: b.hold };
  };
  /* 동작 → '오른손 A'처럼 읽을 수 있는 이름(길게 누르는 동작이면 뒤에 ' 길게'). short면 손을 빼고 단추만 */
  G.xrBind = function (act, short) {
    const b = G.xrBindOf(act);
    return b ? (short ? '' : b.side + ' ') + b.part + (b.hold ? ' 길게' : '') : '';
  };
  G.xrActionName = (act) => NAMES[act] || '';
  /* 안내판이 한 번에 받아 가는 목록. ctx 'move' | 'drive' → [[동작 이름, 단추 이름], …] */
  G.xrBindList = function (ctx) {
    const c = ctx || 'move', out = c === 'drive' ? [[NAMES.steer, '핸들을 그립으로 잡고 돌리기 / ' + G.xrBind('steer')]] : [[NAMES.walk, G.xrBind('walk')], [NAMES.turn, G.xrBind('turn')]];
    for (const a in preset()[c]) if (a !== 'grip') out.push([NAMES[a], G.xrBind(a)]);
    return out;
  };
})();
