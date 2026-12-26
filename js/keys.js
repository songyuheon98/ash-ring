/* 잿빛 고리 · keys — 단추 배치: 동작마다 어느 키·마우스 단추를 쓰는지, 바꾼 배치의 저장, 화면에 적을 이름, 게임패드 */
(function () {
  'use strict';
  const G = window.G, O = G.opt;
  /* [동작, 이름, 기본 단추, 보조 단추(고정), 묶음]. 단추는 KeyboardEvent.code, 마우스는 Mouse0(왼쪽)·Mouse1(휠)·Mouse2(오른쪽)·Mouse3·Mouse4(옆 단추) */
  const LIST = [
    ['fwd', '앞으로', 'KeyW', 'ArrowUp', '이동'], ['back', '뒤로', 'KeyS', 'ArrowDown', '이동'], ['left', '왼쪽으로', 'KeyA', 'ArrowLeft', '이동'], ['right', '오른쪽으로', 'KeyD', 'ArrowRight', '이동'],
    ['run', '달리기', 'ShiftLeft', 'ShiftRight', '이동'], ['jump', '점프 · 짚고 넘기 · 추진(길게)', 'Space', '', '이동'], ['crouch', '웅크리기 · 달리다가 미끄러지기', 'KeyC', 'ControlLeft', '이동'], ['prone', '엎드리기', 'KeyZ', '', '이동'], ['auto', '계속 달리기(켜고 끄기)', 'Backquote', 'Equal', '이동'],
    ['leanL', '왼쪽으로 기울이기(조준 중)', 'KeyQ', '', '이동'], ['leanR', '오른쪽으로 기울이기(조준 중)', 'KeyE', '', '이동'], ['look', '둘러보기(누르고 있기)', 'AltLeft', 'AltRight', '이동'],
    ['fire', '발사', 'Mouse0', '', '전투'], ['aim', '조준 · 공중에서 활강', 'Mouse2', '', '전투'], ['reload', '재장전', 'KeyR', '', '전투'], ['inspect', '총 살펴보기 · 길게: 탄창 확인', 'KeyK', '', '전투'], ['swap', '다음 무기', 'KeyQ', '', '전투'], ['mode', '발사 방식', 'KeyB', '', '전투'], ['zero', '조준 거리(영점) 바꾸기', 'KeyN', '', '전투'],
    ['melee', '근접 공격', 'KeyX', '', '전투'], ['throw', '던지기(누르고 있기)', 'KeyT', '', '전투'], ['throwNext', '다음 투척물', 'KeyY', '', '전투'],
    ['slot1', '긴 총 1', 'Digit1', '', '전투'], ['slot2', '긴 총 2', 'Digit2', '', '전투'], ['slot3', '보조 총', 'Digit3', '', '전투'], ['slot4', '근접 무기', 'Digit4', '', '전투'],
    ['heal', '알맞은 회복 물품', 'KeyF', '', '물품'], ['med', '구급상자', 'Digit7', '', '물품'], ['bandage', '붕대', 'Digit8', '', '물품'], ['drink', '회복 물약', 'Digit9', '', '물품'], ['bag', '배낭', 'KeyI', '', '물품'],
    ['tool', '도구 쓰기 (누르고 있으면 고르기)', 'KeyU', '', '물품'],
    ['use', '줍기 · 벽 오르기 · 일으켜 세우기', 'KeyE', '', '물품'], ['vehicle', '차 타기 · 내리기', 'KeyG', '', '물품'],
    ['ping', '분대 핑', 'KeyV', 'Mouse1', '정보'], ['emote', '몸짓(누르고 있으면 고르기)', 'Digit5', '', '정보'], ['spray', '벽 그림(누르고 있으면 고르기)', 'KeyJ', '', '정보'], ['map', '큰 지도', 'KeyM', '', '정보'], ['board', '현황판', 'Tab', '', '정보'],
    ['mapWide', '미니맵 넓게', 'BracketRight', '', '지도'], ['mapNear', '미니맵 가깝게', 'BracketLeft', '', '지도'], ['mapHead', '미니맵 방향(북쪽·보는 쪽)', 'Backslash', '', '지도'],
    ['carView', '차 시점 바꾸기', 'KeyV', '', '차'], ['carSeat', '차 자리 바꾸기', 'KeyX', '', '차'], ['carHorn', '경적', 'KeyH', '', '차']
  ].map((a) => ({ id: a[0], name: a[1], def: a[2], alt: a[3], group: a[4] }));
  /* 같은 동작을 다른 기기에서는 무엇으로 하는가. 설정·도움말·처음 안내·훈련 과정·화면 안내가 모두 이 표 하나를 본다.
     pad 게임패드 단추 번호: '2'는 누르기, '2+'는 길게, '14*'은 조준하는 동안(사용자가 바꾼 것은 G.opt.padKeys) / touch 화면 단추의 이름(@가 붙으면 단추가 아니라 하는 법) / vr [하는 법]. {%이름}은 지금 VR 단추 배치(xrbind.js)를 따르고, {%%이름}은 손까지 적는다('오른손 A') */
  const DEV = {
    fwd: ['L', '@왼쪽 끌기', '왼손 스틱'], back: ['L', '@왼쪽 끌기', '왼손 스틱'], left: ['L', '@왼쪽 끌기', '왼손 스틱'], right: ['L', '@왼쪽 끌기', '왼손 스틱'],
    run: ['10', '@왼쪽을 끝까지 끌기', '{%%sprint}'], jump: ['0', '점프', '{%%jump}'], crouch: ['1', '앉기', '몸을 낮추기 또는 {%%crouch}'], prone: ['1+', '눕기', '바닥까지 낮추기 또는 {%%prone}'], leanL: ['14*', '', '몸을 기울이기'], leanR: ['15*', '', '몸을 기울이기'], look: ['', '', '고개 돌리기'], auto: ['', '', ''],
    fire: ['7', '발사', '총 든 손 트리거'], aim: ['6', '조준', '총을 눈앞에 들기'], reload: ['2', '장전', '{%%reload}'], swap: ['3', '@무기 칸 누르기', '{%%swap}'], slot1: ['', '@첫째 무기 칸', '{%swap} 길게'], slot2: ['', '@둘째 무기 칸', '{%swap} 길게'], slot3: ['', '@셋째 무기 칸', '{%swap} 길게'], slot4: ['3+', '@넷째 무기 칸', '{%swap} 길게'],
    mode: ['15', '', '{%%mode}'], zero: ['', '@렌즈 아래 거리 누르기', ''], melee: ['11', '@넷째 무기 칸', '무기를 들고 휘두르기'], throw: ['4', '투척', '가슴께에서 왼손 그립'], throwNext: ['14', '종류', '{%swap} 길게'], inspect: ['', '', '총을 눈앞에서 돌려 보기'],
    heal: ['12', '치료', '{%%heal}'], med: ['', '@치료 길게', '{%swap} 길게'], bandage: ['', '@치료 길게', '{%swap} 길게'], drink: ['', '@치료 길게', '{%swap} 길게'], bag: ['12+', '배낭', '어깨 너머에서 그립'], tool: ['14+', '도구', ''], use: ['2+', '사용', '그립'], vehicle: ['13', '차', '{%%jump}'],
    ping: ['5', '핑', '{%%ping}'], map: ['8', '지도', '손목 보기 또는 {%%map}'], board: ['8+', '', ''], emote: ['15+', '몸짓', ''], spray: ['', '벽 그림', ''],
    carView: ['5', '시점', ''], carSeat: ['1', '자리', '{%%seat}'], carHorn: ['11', '경적', '{%%horn}']
  };
  for (const a of LIST) { const d = DEV[a.id] || ['', '', '']; a.pad = d[0]; a.touch = d[1]; a.vr = d[2]; }
  const BY = {}, SHARE = { leanL: 'swap', leanR: 'use' };     // 조준 중에만 뜻이 있는 기울이기는 이 동작과 단추를 같이 써도 된다
  for (const a of LIST) BY[a.id] = a;
  /* 차 안에서만 듣는 단추는, 차 안에서 쓰지 않는 동작과 겹쳐도 된다(차를 타면 vehicle2.js가 먼저 받는다) */
  const CAR = { carView: 1, carSeat: 1, carHorn: 1 }, INCAR = {};
  for (const a of ['fwd', 'back', 'left', 'right', 'jump', 'vehicle', 'fire', 'aim', 'reload', 'swap', 'map', 'board', 'bag', 'heal', 'look']) INCAR[a] = 1;
  G.keyShares = (a, b) => SHARE[a] === b || SHARE[b] === a || (!!CAR[a] !== !!CAR[b] && !INCAR[a] && !INCAR[b]);
  /* 게임 밖에서 정해진 쓰임이 있어 줄 수 없는 단추 */
  const FIXED = { Escape: '멈춤 메뉴', KeyP: '멈춤 메뉴', Enter: '대기실 선택', F5: '브라우저 새로 고침', F11: '브라우저 전체 화면', F12: '브라우저 도구', MetaLeft: '운영체제', MetaRight: '운영체제', ContextMenu: '운영체제' };
  G.KEYLIST = LIST;                                          // 설정 화면이 그대로 줄 세워 보여 준다: { id, name, def, alt, group }
  const K = (G.KEY = {});                                    // 동작 → 지금 쓰는 단추
  let rev = {};                                              // 단추 → 동작들
  const NONE = [];

  function rebuild() {
    const S = O.keys || {};
    rev = {};
    const own = (a) => typeof S[a.id] === 'string' && !!S[a.id];
    for (const a of LIST) {
      K[a.id] = own(a) ? S[a.id] : a.def;
      if (!own(a) && LIST.some((b) => b !== a && own(b) && S[b.id] === a.def && !G.keyShares(a.id, b.id))) { K[a.id] = ''; continue; }      // 예전에 바꿔 둔 단추를 새로 생긴 동작이 기본으로 쓴다: 한 단추가 두 일을 하지 않게 새 동작을 비워 둔다(설정에 '없음')
      (rev[K[a.id]] = rev[K[a.id]] || []).push(a.id);
    }
    for (const a of LIST) if (a.alt && !rev[a.alt]) rev[a.alt] = [a.id];                    // 보조 단추는 다른 동작이 쓰지 않을 때만 산다
  }
  rebuild();
  G.actionsOf = (code) => rev[code] || NONE;
  G.keyIs = (e, action) => G.actionsOf(typeof e === 'string' ? e : e.code).indexOf(action) >= 0;

  const NAMES = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: '오른쪽 Shift', ControlLeft: 'Ctrl', ControlRight: '오른쪽 Ctrl', AltLeft: 'Alt', AltRight: '오른쪽 Alt', Tab: 'Tab', CapsLock: 'Caps Lock', Backspace: '←지우기', Enter: 'Enter', Escape: 'Esc',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Mouse0: '왼쪽 클릭', Mouse1: '휠 클릭', Mouse2: '오른쪽 클릭', Mouse3: '옆 단추 1', Mouse4: '옆 단추 2',
    Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Insert: 'Insert', Delete: 'Delete', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', Lang1: '한/영', Lang2: '한자' };
  G.codeName = (c) => NAMES[c] || (/^(Key|Digit)/.test(c) ? c.replace(/^Key|^Digit/, '') : /^Numpad/.test(c) ? '숫자판 ' + c.slice(6) : c || '없음');
  /* 안내 문구에 적을 단추 이름. 게임패드를 잡고 있으면 그 단추 이름이 나온다(키보드나 마우스를 만지면 돌아온다). VR·터치의 이름은 G.actName으로 */
  G.keyName = (action) => (BY[action] ? (G.padOn && G.padShort(PC[action])) || G.codeName(K[action]) : '');
  /* '{fwd}{left}{back}{right}' 같은 글의 단추 이름. 나란히 놓인 이름이 같으면(패드에서는 넷 다 왼쪽 스틱) 한 번만 적는다 */
  G.keyWords = (s) => s.replace(/(\{\w+\})+/g, (m) => { let o = '', p = ''; for (const a of m.slice(1, -1).split('}{')) { const n = G.keyName(a) || a; if (n !== p) o += n; p = n; } return o; });
  /* 기기마다 그 동작을 어떻게 하는가: 0 키보드와 마우스, 1 VR, 2 터치, 3 게임패드. 없으면 빈칸. VR 글에는 {%이름}이 들어 있어 G.keyText로 적는다 */
  G.actName = (action, dev) => { const a = BY[action]; return !a ? '' : dev === 1 ? a.vr : dev === 2 ? a.touch.replace(/^@/, '') : dev === 3 ? G.padName2(action) : G.codeName(K[action]); };

  const store = (S) => { G.setOpt('keys', S); };              // opts.js가 저장하고 아래 onOpt가 다시 짠다
  /* 맞바꾼 단추(old)를 받은 동작 a가, 그 단추를 나눠 쓰던 셋째 동작과 새로 부딪치면(예: 근접 공격과 차 타기를 바꾸면 X가 '차 자리'와 겹친다) 셋째도 옮긴다. 돌려주는 값은 옮긴 동작의 이름들 */
  function third(a, action, old, code, now, S, can) {
    const L = [];
    if (old) for (const c of LIST) if (c.id !== a.id && c.id !== action && can(c.id) && now(c.id) === old && !G.keyShares(c.id, a.id) && G.keyShares(c.id, action)) { S[c.id] = code; L.push(c.name); }
    return L;
  }
  /* 동작에 단추를 준다. 이미 다른 동작이 쓰는 단추면 두 동작의 단추를 맞바꾼다. 돌려주는 값 { ok, swapped: 단추가 바뀐 다른 동작 이름, also: 따라서 새 단추로 옮겨 온 셋째 동작들, why: 안 된 까닭 } */
  G.bindKey = function (action, code) {
    if (!BY[action] || !code) return { ok: false, swapped: '', why: '알 수 없는 동작' };
    if (FIXED[code]) return { ok: false, swapped: '', why: G.codeName(code) + ' 키는 ' + FIXED[code] + '에 쓴다' };
    const S = Object.assign({}, O.keys), old = K[action];
    let swapped = '', also = [];
    for (const a of LIST) {
      if (a.id === action || K[a.id] !== code || G.keyShares(a.id, action)) continue;
      if (old === a.def) delete S[a.id]; else S[a.id] = old;
      swapped = a.name; also = also.concat(third(a, action, old, code, (c) => K[c], S, () => true));
    }
    if (code === BY[action].def) delete S[action]; else S[action] = code;
    store(S);
    return { ok: true, swapped: swapped, also: also.join('’, ‘'), why: '' };
  };
  G.resetKeys = () => store({});
  /* 지금 두 동작 이상이 함께 쓰는 단추: [[단추, [동작 이름…], 왜 괜찮은가 또는 ''(정말 겹침)]…]. 저장된 배치가 판올림으로 새 기본 단추와 겹칠 수도 있다 */
  G.keyClashes = function () {
    const L = [];
    for (const c in rev) { const l = rev[c].filter((a) => K[a] === c); if (l.length < 2) continue; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) L.push([c, [BY[l[i]].name, BY[l[j]].name], G.keyShares(l[i], l[j]) ? (SHARE[l[i]] || SHARE[l[j]] ? '조준할 때와 아닐 때로 나뉩니다' : '차 안과 밖으로 나뉩니다') : '']); }
    return L;
  };
  /* 설정 화면용: 다음에 누르는 키나 마우스 단추 하나를 받아 done(단추)를 부른다. Esc면 done('') */
  G.captureKey = function (done) {
    const end = (c, e) => {
      if (e) { e.preventDefault(); e.stopImmediatePropagation(); }
      window.removeEventListener('keydown', kd, true); window.removeEventListener('mousedown', md, true);
      done(c);
    };
    const kd = (e) => { if (!e.repeat) end(e.code === 'Escape' ? '' : e.code, e); else { e.preventDefault(); e.stopImmediatePropagation(); } }, md = (e) => end('Mouse' + e.button, e);
    window.addEventListener('keydown', kd, true); window.addEventListener('mousedown', md, true);
    return () => end('');
  };
  G.onOpt((k) => { if (k === 'keys') { rebuild(); G.emit('keys'); } else if (k === 'padKeys') { padBuild(); G.emit('keys'); } });

  /* 글자를 넣는 칸에서 누른 키인가: 이름을 적는 동안 캐릭터가 움직이지 않게 */
  G.typing = (e) => { const t = e.target; return !!t && !!t.tagName && (/^(TEXTAREA|SELECT)$/.test(t.tagName) || (t.tagName === 'INPUT' && !/^(range|checkbox|radio|button)$/.test(t.type)) || t.isContentEditable); };

  /* ---- 게임패드(표준 배치) ---- 연결되어 있을 때만 읽는다. press·release는 desk.js가 준다. 어느 단추가 무엇인지는 위의 표(pad)와 G.opt.padKeys가 정한다
     왼쪽 스틱은 이동, 오른쪽 스틱은 시선, Start는 멈춤으로 정해져 있다 */
  const PN = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', '왼쪽 스틱 누르기', '오른쪽 스틱 누르기', '십자키 위', '십자키 아래', '십자키 왼쪽', '십자키 오른쪽'], PS = PN.slice(0, 10).concat(['L3', 'R3', '십자 ↑', '십자 ↓', '십자 ←', '십자 →']), PC = {}, PB = [], PV = [];
  G.PADFIXED = [['왼쪽 스틱', '이동'], ['오른쪽 스틱', '둘러보기'], ['Start', '멈춤 메뉴']];
  /* 패드로 할 수 있는 동작(나머지는 키보드의 파일이 직접 듣는다) */
  const PADCAN = { run: 1, jump: 1, crouch: 1, prone: 1, leanL: 1, leanR: 1, fire: 1, aim: 1, reload: 1, swap: 1, slot1: 1, slot2: 1, slot3: 1, slot4: 1, mode: 1, zero: 1, melee: 1, throw: 1, throwNext: 1, heal: 1, med: 1, bandage: 1, drink: 1, bag: 1, use: 1, vehicle: 1, ping: 1, map: 1, auto: 1, board: 1, tool: 1, emote: 1, spray: 1, inspect: 1, carView: 1, carSeat: 1, carHorn: 1, mapWide: 1, mapNear: 1, mapHead: 1 };
  /* 그 기능의 파일이 글쇠를 직접 듣는 동작: 그 글쇠를 누른 것처럼 알린다(누르고 있으면 고르기 바퀴가 뜨는 것까지 키보드와 똑같다) */
  const SYN = { ping: 1, heal: 1, throwNext: 1, board: 1, tool: 1, emote: 1, spray: 1, inspect: 1, carView: 1, carSeat: 1, carHorn: 1, mapWide: 1, mapNear: 1, mapHead: 1 };
  const synth = (a, on) => { const c = K[a]; document.body.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c === 'Space' ? ' ' : c.replace(/^Key/, '').toLowerCase(), bubbles: true, cancelable: true })); };
  function padBuild() {
    const S = O.padKeys || {};
    PB.length = PV.length = 0; for (let i = 0; i < 16; i++) { PB.push({ t: '', h: '', a: '' }); PV.push({ t: '', h: '', a: '' }); }      // PV: 차 안에서만 듣는 것(그 단추의 바깥 뜻을 가린다)
    for (const a of LIST) {
      const c = (PC[a.id] = typeof S[a.id] === 'string' ? S[a.id] : a.pad), m = /^(\d+)([+*]?)$/.exec(c), q = m && PADCAN[a.id] && (CAR[a.id] ? PV : PB)[+m[1]];
      if (q) { const k = m[2] === '+' ? 'h' : m[2] === '*' ? 'a' : 't'; if (!q[k]) q[k] = a.id; }
    }
  }
  padBuild();
  G.padCan = (a) => !!PADCAN[a];
  G.padCode = (a) => PC[a] || '';
  G.padCodeName = (c) => { if (c === 'L') return '왼쪽 스틱'; const m = /^(\d+)([+*]?)$/.exec(c || ''); return m ? PN[+m[1]] + (m[2] === '+' ? '(길게)' : m[2] === '*' ? '(조준 중)' : '') : ''; };
  G.padShort = (c) => { const m = /^(\d+)([+*]?)$/.exec(c || ''); return m ? PS[+m[1]] + (m[2] === '+' ? '(길게)' : m[2] === '*' ? '(조준 중)' : '') : G.padCodeName(c); };      // 경기 화면의 좁은 자리에 적는 짧은 이름
  G.padName2 = (a) => G.padCodeName(PC[a]);
  /* 패드의 단추를 바꾼다. code 끝의 +는 길게, *는 조준하는 동안. 이미 쓰던 동작과는 맞바꾼다 */
  G.bindPad = function (action, code) {
    if (!BY[action] || !PADCAN[action]) return { ok: false, swapped: '', why: '이 동작은 게임패드로 할 수 없다' };
    const old = PC[action] || '', S = Object.assign({}, O.padKeys); let swapped = '', also = [];
    if (/^9/.test(code)) return { ok: false, swapped: '', why: 'Start 단추는 멈춤 메뉴에 쓴다' };
    for (const a of LIST) if (a.id !== action && PADCAN[a.id] && PC[a.id] === code && !G.keyShares(a.id, action)) { if (old === a.pad) delete S[a.id]; else S[a.id] = old; swapped = a.name; also = also.concat(third(a, action, old, code, (c) => PC[c], S, G.padCan)); }
    if (code === BY[action].pad) delete S[action]; else S[action] = code;
    G.setOpt('padKeys', S);
    return { ok: true, swapped: swapped, also: also.join('’, ‘'), why: '' };
  };
  G.resetPad = () => G.setOpt('padKeys', {});
  /* 설정 화면용: 다음에 누르는 패드 단추를 받는다. 짧게 누르면 '2', 0.5초 넘게 누르고 있으면 '2+'. Esc를 누르거나 10초 동안 아무것도 누르지 않으면 ''. 돌려주는 함수를 부르면 그만둔다 */
  G.capturePad = function (done) {
    let was = null, hit = -1, at = performance.now(); const l = () => { for (const p of (navigator.getGamepads && navigator.getGamepads()) || []) if (p && p.connected && p.mapping === 'standard') return p; return null; };
    const end = (c) => { clearInterval(t); window.removeEventListener('keydown', kd, true); done(c); }, kd = (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); end(''); } };
    const t = setInterval(() => { const p = l(); if (!p) return; const b = p.buttons.map((q) => q.pressed || q.value > 0.4); const now = performance.now(); if (hit >= 0) { if (!b[hit]) end(String(hit)); else if (now - at > 500) end(hit + '+'); return; } if (now - at > 10000) { end(''); return; } if (was) for (let i = 0; i < 16; i++) if (b[i] && !was[i]) { hit = i; at = now; if (i === 9) end('9'); return; } was = b; }, 40);
    window.addEventListener('keydown', kd, true);
    return () => end('');
  };
  /* 지금 손에 쥔 것: 패드를 쓰면 화면 안내의 단추 이름이 패드 이름으로 바뀐다 */
  G.padOn = false;
  const hand = (on) => { if (G.padOn !== on) { G.padOn = on; G.emit('keys'); } };
  window.addEventListener('keydown', (e) => { if (G.padOn && e.isTrusted) hand(false); }, true); window.addEventListener('mousedown', (e) => { if (G.padOn && e.isTrusted) hand(false); }, true);
  const PAD = (G.pad = { on: false, mx: 0, mz: 0, lx: 0, ly: 0 }), was = {}, heldT = {}, act = {}, sent = {}, Q = [];
  let run = false, idx = -1, timer = 0;
  window.addEventListener('gamepadconnected', (e) => { if (e.gamepad.mapping === 'standard') { idx = e.gamepad.index; PAD.on = true; } });
  window.addEventListener('gamepaddisconnected', (e) => { if (e.gamepad.index === idx) { idx = -1; hand(false); for (const i in act) act[i] = ''; PAD.on = false; PAD.mx = PAD.mz = PAD.lx = PAD.ly = 0; if (last) for (const a in sent) if (sent[a]) { const s = sent[a]; sent[a] = 0; if (s === 2) synth(a, false); else last(a); } } });
  let last = null;
  const read = () => { const l = idx >= 0 && navigator.getGamepads ? navigator.getGamepads() : null; return (l && l[idx]) || null; };
  const ax = (v) => { const a = Math.abs(v || 0); return a < 0.15 ? 0 : (Math.sign(v) * (a - 0.15)) / 0.85; };
  G.padPoll = function (dt, press, release, aiming) {
    const p = read();
    if (!p) return false;
    last = release;
    const bt = p.buttons, car = !!G.player.vehicle, set = (a, on) => { const s = sent[a] || 0; if (!!s === on) return; if (on) { sent[a] = SYN[a] || (car && a === 'jump') ? 2 : 1; if (sent[a] === 2) synth(a, true); else press(a, 'pad'); } else { sent[a] = 0; if (s === 2) synth(a, false); else release(a); } };
    const down = (i) => !!bt[i] && (bt[i].pressed || bt[i].value > 0.4), tap = (i) => { const d = down(i), t = d && !was[i]; was[i] = d; return t; }, push = (a) => { if (a === 'run') run = true; else set(a, true); };
    PAD.mx = ax(p.axes[0]); PAD.mz = -ax(p.axes[1]);
    /* 시선: 가운데에서는 섬세하게, 끝에서는 빠르게(1.9제곱) */
    const x = ax(p.axes[2]), y = ax(p.axes[3]), m = Math.min(1, Math.hypot(x, y)), c = m > 0 ? Math.pow(m, 1.9) / m : 0;
    const ps = O.padSens || 1; PAD.lx = x * c * 3.3 * dt * ps; PAD.ly = y * c * 2.1 * dt * ps * (O.padInv ? -1 : 1);
    if (G.wheelOpen) {                                       // 고르기 바퀴: 오른쪽 스틱으로 가리키고 단추를 놓으면 고른다(B는 그만두기). 스틱을 놓아도 고른 칸은 그대로다
      PAD.lx = PAD.ly = 0;
      if (m > 0.35) window.dispatchEvent(new MouseEvent('mousemove', { clientX: window.innerWidth / 2 + x * 110, clientY: window.innerHeight / 2 + y * 110, movementX: x * 34, movementY: y * 34 }));
    }
    if (!G.padOn && (m > 0.2 || Math.abs(PAD.mx) + Math.abs(PAD.mz) > 0.3)) hand(true);
    /* 단추마다 누르기(t)·길게(h, 0.3초)·조준 중(a) 세 뜻까지. act에는 이번에 누른 것이 맡은 동작을 적어 두고, 뗄 때 그것만 놓는다('?'는 짧은지 긴지 아직 모름) */
    for (let i = 0; i < 16; i++) {
      if (i === 9) continue;
      const d = down(i), rise = d && !was[i], v = PV[i], q = rise || !Q[i] ? (Q[i] = car && (v.t || v.h) ? v : PB[i]) : Q[i];
      if (rise) {
        if (!G.padOn) hand(true);
        if (G.wheelOpen) { act[i] = ''; if (i === 1) { const e = { code: 'Escape', bubbles: true, cancelable: true }; document.body.dispatchEvent(new KeyboardEvent('keydown', e)); document.body.dispatchEvent(new KeyboardEvent('keyup', e)); } }
        else if (q.a && aiming) set((act[i] = q.a), true); else if (q.h) { act[i] = '?'; heldT[i] = 0; } else if (q.t) push((act[i] = q.t)); else act[i] = '';
      } else if (d && act[i] === '?' && (heldT[i] += dt) > 0.3) push((act[i] = q.h));
      else if (d && act[i] && act[i] === q.a && !aiming) { set(act[i], false); act[i] = ''; }
      if (!d && was[i]) { const a = act[i]; act[i] = ''; if (a === '?') { if (q.t === 'run') run = true; else if (q.t) { set(q.t, true); set(q.t, false); } } else if (a && a !== 'run') set(a, false); }
      was[i] = d;
    }
    if (PAD.mz < 0.3) run = false;
    set('run', run);
    if (tap(9) && G.pause) {
      G.pause(true);
      let rel = false;                                       // 멈춘 동안에는 프레임이 이쪽을 부르지 않으므로 Start만 따로 본다
      clearInterval(timer);
      timer = setInterval(() => { const q = read(), d = !!(q && q.buttons[9] && q.buttons[9].pressed); if (!G.paused) clearInterval(timer); else if (!d) rel = true; else if (rel) { clearInterval(timer); was[9] = true; G.pause(false); } }, 80);
    }
    return true;
  };
})();
