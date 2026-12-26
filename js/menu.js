/* 잿빛 고리 · menu — 설정(갈래별 쪽, 조준점 미리 보기, 단추 배치), 일시 정지, 메뉴 안 이동(방향키·게임패드). 첫 화면과 일시 정지 메뉴가 같은 설정 칸을 쓴다 */
(function () {
  'use strict';
  const G = window.G, $ = (id) => document.getElementById(id), syncers = [];
  const mk = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const pct = (v) => Math.round(v * 100) + '%', x2 = (v) => v.toFixed(2).replace(/0$/, '') + '배', YN = [[true, '켬'], [false, '끔']];
  /* 쪽마다 줄들. k는 G.opt의 이름(그 설정이 없으면 줄도 없다), note는 풀이, def는 G.OPTDEF가 없을 때 쓰는 기본값. sub가 있으면 그 줄부터 작은 묶음이 시작된다. late는 손을 뗄 때 적용(화면 크기가 바뀌어 손잡이가 달아나지 않게) */
  const PAGES = (G.MENU_PAGES = [
    { id: 'gfx', name: '그래픽', rows: [
      { k: 'shadow', def: 2, label: '그림자', note: '끄면 화면이 가장 가벼워집니다. 움직임이 뚝뚝 끊기면 먼저 이것부터 낮추세요.', opts: [[0, '끔'], [1, '선명'], [2, '부드럽게']] },
      { k: 'fov', def: 72, label: '시야각', note: '넓히면 옆이 더 보이고, 좁히면 멀리 있는 상대가 크게 보입니다.', min: 60, max: 100, step: 1, fmt: (v) => Math.round(v) + '°' },
      { k: 'shake', def: 0.7, label: '화면 흔들림', note: '걸음, 착지, 폭발에 화면이 흔들리는 정도입니다. 어지러우면 0으로 낮추세요.', min: 0, max: 1, step: 0.05, fmt: pct },
      { k: 'rim', def: 2, label: '적 윤곽 강조', note: '풀숲이나 그늘에 묻히는 적의 가장자리를 밝혀 줍니다.', opts: [[0, '끔'], [1, '약하게'], [2, '뚜렷하게']] },
      { k: 'rimCol', def: 0, label: '적 윤곽 색', note: '눈에 가장 잘 띄는 색을 고르세요. 자동은 색 구분 보정에 맞춰 고릅니다.', opts: [[0, '자동'], [1, '흰색'], [2, '노랑'], [3, '하늘색'], [4, '분홍']] }] },
    { id: 'ui', name: '화면 표시', plates: true, rows: [
      { sub: '크기와 글씨', k: 'ui', def: 1, label: '글자와 표시 크기', note: '메뉴와 경기 화면의 글자, 지도, 체력 표시가 함께 커집니다. 손을 떼면 바뀝니다.', min: 0.85, max: 1.4, step: 0.05, fmt: pct, late: true },
      { k: 'plate', def: 1, label: '글자 배경 진하기', note: '진하면 눈밭이나 흰 하늘 앞에서도 잘 읽히고, 옅으면 풍경이 더 보입니다. 아래 미리 보기로 확인하세요.', min: 0.85, max: 1.35, step: 0.05, fmt: pct },
      { k: 'hiCon', def: false, label: '고대비 화면', note: '글자 배경을 거의 까맣게 하고 흰 테를 두릅니다. 흐린 글씨가 없어지고, 표시가 저절로 옅어지지 않습니다.', opts: YN },
      { k: 'calm', def: true, label: '쓰지 않는 표시 흐리게', note: '한동안 바뀌지 않은 표시는 배경을 거두어 풍경을 가리지 않습니다. 바뀌면 바로 돌아옵니다.', opts: YN },
      { sub: '색과 빛', k: 'cvd', def: true, label: '색 구분 보정', note: '빨강과 초록 대신 파랑과 노랑, 밝기와 무늬로 뜻을 나눕니다. 적록 색각이라면 켜 두세요.', opts: YN },
      { k: 'softFlash', def: false, label: '번쩍임 줄이기', note: '폭발의 번쩍임을 절반 아래로 낮춥니다. 갑자기 밝아지는 화면이 부담스러우면 켜 두세요.', opts: YN }] },
    { id: 'aim', name: '조준', cross: true, rows: [
      { sub: '시선 빠르기', k: 'sens', def: 1, label: '마우스 감도', note: '시선이 도는 빠르기입니다. 상대를 지나치면 낮추고, 못 따라가면 높이세요.', min: 0.2, max: 3, step: 0.05, fmt: x2 },
      { k: 'adsSens', def: 1, label: '조준할 때 감도', note: '총을 겨눈 동안 마우스 감도에 곱합니다.', min: 0.2, max: 2, step: 0.05, fmt: x2 },
      { k: 'scopeSens', def: 1, label: '조준경 감도', note: '배율이 있는 조준경을 볼 때 곱합니다.', min: 0.2, max: 2, step: 0.05, fmt: x2 },
      { sub: '조준점', k: 'crossShape', def: 0, label: '모양', note: '아래 미리 보기로 밝은 곳과 어두운 곳에서 어떻게 보이는지 확인하세요.', opts: [[0, '십자와 점'], [1, '점'], [2, '고리'], [3, '십자']] },
      { k: 'crossSize', def: 1, label: '크기', note: '조준점만 커집니다. 탄이 퍼지는 정도는 그대로입니다.', min: 0.5, max: 2, step: 0.1, fmt: pct },
      { k: 'crossThick', def: 1, label: '굵기', note: '선과 점의 굵기입니다. 큰 화면을 멀리서 보면 굵게 하세요.', min: 0.5, max: 2.5, step: 0.25, fmt: pct },
      { k: 'crossCol', def: 0, label: '색', note: '어느 색이든 어두운 테를 두릅니다.', opts: [[0, '흰색'], [1, '노랑'], [2, '하늘'], [3, '분홍']] }] },
    { id: 'ctl', name: '키보드·마우스', keys: 'key', rows: [
      { k: 'toggleCrouch', def: false, label: '웅크리기 방식', note: '한 번 눌러 앉고 다시 눌러 일어서거나, 누르는 동안만 앉습니다.', opts: [[false, '누르는 동안'], [true, '눌러서 전환']] },
      { k: 'toggleAds', def: false, label: '조준 방식', note: '한 번 눌러 조준을 유지하거나, 누르는 동안만 조준합니다.', opts: [[false, '누르는 동안'], [true, '눌러서 전환']] }] },
    { id: 'pad', name: '게임패드', keys: 'pad', rows: [
      { k: 'padSens', def: 1, label: '시선 빠르기', note: '오른쪽 스틱으로 도는 빠르기입니다. 조준할 때 감도도 함께 곱합니다.', min: 0.3, max: 3, step: 0.05, fmt: x2 },
      { k: 'padInv', def: false, label: '위아래 뒤집기', note: '스틱을 밀면 아래를, 당기면 위를 봅니다.', opts: YN }] },
    { id: 'touch', name: '터치', touch: true, rows: [
      { k: 'touchSens', def: 1, label: '시선 빠르기', note: '화면 오른쪽을 끌 때 도는 빠르기입니다.', min: 0.3, max: 3, step: 0.05, fmt: x2 },
      { k: 'touchSize', def: 1, label: '단추 크기', note: '오른쪽 아래 단추들의 크기입니다. 엄지에 맞게 고르세요.', min: 0.8, max: 1.3, step: 0.05, fmt: pct }] },
    { id: 'snd', name: '소리', rows: [
      { k: 'volume', def: 0.8, label: '전체 소리', note: '아래 소리들을 모두 함께 키우고 줄입니다.', min: 0, max: 1, step: 0.05, fmt: pct }] },
    { id: 'game', name: '경기와 안내', rows: [
      { k: 'diff', def: 1, label: '상대 봇의 세기', note: '조준이 정확한 정도와 반응 빠르기가 달라집니다. 여럿이 할 때는 지휘자의 설정을 따릅니다.', opts: [[0, '쉬움'], [1, '보통'], [2, '어려움']] },
      { k: 'tips', def: true, label: '처음 안내', note: '착지, 첫 총, 폭풍처럼 처음 겪는 순간에 나오는 안내입니다. 해내면 사라지고, 익힌 것은 다시 나오지 않습니다.', opts: YN },
      { act: 'hints', label: '안내 처음부터', note: '익힌 것으로 적어 둔 안내를 모두 지웁니다. 다음 경기부터 다시 나옵니다.', btn: '다시 보기' }] },
    { id: 'vr', name: 'VR', rows: [
      { k: 'turn', def: 30, label: '회전', note: '오른손 스틱으로 도는 방식입니다. 어지러우면 끊어서 도는 쪽이 편합니다.', opts: [[30, '30°씩'], [45, '45°씩'], [90, '90°씩'], [0, '부드럽게']] },
      { k: 'vrVign', def: 2, label: '이동 중 시야 가림', note: '움직이는 동안 가장자리를 어둡게 해 멀미를 줄입니다.', opts: [[0, '끔'], [1, '약하게'], [2, '보통'], [3, '세게']] },
      { k: 'vrSlide', def: 0, label: '줄타기 빠르기', note: '천천히 내려가거나, 짧게 지나 눈을 덜 어지럽힙니다.', opts: [[0, '보통'], [1, '천천히'], [2, '짧게']] },
      { k: 'lefty', def: false, label: '총 드는 손', note: '반대 손에는 지도가 붙습니다.', opts: [[false, '오른손'], [true, '왼손']] },
      { k: 'vrReload', def: 1, label: '재장전', note: '손으로 탄창을 갈거나 단추 하나로 장전합니다.', opts: [[1, '손으로'], [0, '단추로']] },
      { k: 'vrStock', def: 0, label: '어깨 받침', note: '개머리판을 어깨에 댄 것처럼 떨림을 줄입니다.', opts: [[0, '끔'], [1, '켬']] },
      { k: 'vrScale', def: 1, label: '해상도', note: '다음에 VR을 시작할 때부터 바뀝니다.', opts: [[0.8, '가볍게'], [1, '보통'], [1.2, '선명']] },
      { k: 'autoQ', def: true, label: '화질 자동 조절', note: '헤드셋이 느려지면 화질을 조금 낮춰 움직임을 부드럽게 지킵니다.', opts: YN },
      { sub: '몸과 이동', k: 'vrSeat', def: false, label: '앉아서 하기', note: '선 키만큼 눈을 올려 줍니다.', opts: YN },
      { k: 'vrHeight', def: 0, label: '눈높이 더하기', note: '의자나 책상이 걸릴 때 눈의 높이를 올리거나 내립니다.', min: -20, max: 30, step: 10, fmt: (v) => (v > 0 ? '+' : '') + v + ' cm' },
      { k: 'vrCrouch', def: 0, label: '웅크리기', note: '실제로 몸을 낮추어도 웅크릴지, 단추로만 웅크릴지 고릅니다.', opts: [[0, '몸과 단추'], [1, '단추만']] },
      { k: 'vrDir', def: 0, label: '걷는 방향', note: '스틱을 밀 때 어느 쪽으로 걷는지 고릅니다.', opts: [[0, '보는 쪽'], [1, '손 쪽']] },
      { k: 'vrRun', def: 0, label: '팔 흔들어 달리기', note: '두 팔을 번갈아 흔들면 달립니다.', opts: [[1, '켬'], [0, '끔']] },
      { sub: '단추와 안내', k: 'vrPad', def: 0, label: '단추 배치', note: '도움말과 손의 이름표도 고른 배치대로 바뀝니다.', opts: (G.XRPRESETS || [{ name: '기본' }, { name: '점프 단추' }]).map((q, i) => [i, q.name]) },
      { k: 'vrText', def: 1, label: '글자 크기', note: '손목판, 알림, 메뉴의 글자입니다.', opts: [[0.85, '작게'], [1, '보통'], [1.2, '크게'], [1.4, '아주 크게']] },
      { k: 'vrCap', def: false, label: '소리 자막', note: '총성, 발소리, 폭발이 들리는 쪽을 글로 알려 줍니다.', opts: YN },
      { k: 'vrTips', def: true, label: '손의 도움말', note: '상황에 맞는 짧은 안내가 손 곁에 뜹니다.', opts: YN },
      { k: 'vrLaser', def: true, label: '총의 조준선', note: '총구에서 나가는 붉은 선과 끝의 점입니다.', opts: YN },
      { k: 'vrHaptic', def: 1, label: '손 떨림', note: '맞히거나 맞을 때, 물건을 쥘 때 떨리는 세기입니다.', opts: [[0, '끔'], [0.5, '약하게'], [1, '보통'], [1.5, '세게']] }] }
  ]);
  const defOf = (r) => (G.OPTDEF && G.OPTDEF[r.k] !== undefined ? G.OPTDEF[r.k] : r.def);
  /* 소리의 갈래별 크기 줄은 hearsee.js가 넣고, 크기는 audio.js(G.audio.vol)가 맞춘다. 거기에 없는 갈래(G.opt의 vol…)가 생기면 그만큼 줄을 더한다 */
  function moreRows() {
    const S = PAGES.find((p) => p.id === 'snd');
    for (const k in G.opt) { const m = /^vol([A-Z]\w*)$/.exec(k); if (m && !S.rows.some((r) => r.k === k)) S.rows.push({ k: k, def: 1, label: m[1], note: '전체 소리에 곱합니다.', min: 0, max: 1, step: 0.05, fmt: pct }); }
  }

  /* 조준점 미리 보기: 하늘·풀밭·그늘 위에서 */
  function crossSvg() {
    const s = G.opt.crossShape | 0, k = +G.opt.crossSize || 1, w = 2 * (G.opt.crossThick || 1), col = (G.CROSSCOL || ['#eef3f1'])[G.opt.crossCol | 0], arm = 'M0 ' + -15 * k + 'V' + -7 * k + 'M0 ' + 7 * k + 'V' + 15 * k + 'M' + -15 * k + ' 0H' + -7 * k + 'M' + 7 * k + ' 0H' + 15 * k;
    const p = (s === 0 || s === 3 ? '<path d="' + arm + '" fill="none"/>' : '') + (s === 2 ? '<circle r="' + 11 * k + '" fill="none"/>' : ''), dot = s !== 3 ? '<circle r="' + (s === 1 ? k + w * 0.75 : w / 2) + '"/>' : '';
    return '<svg viewBox="-40 -30 80 60" aria-hidden="true"><g stroke="#0c1418" stroke-width="' + (w + 2) + '" fill="#0c1418" opacity=".75">' + p + '</g><g fill="#0c1418" opacity=".75" stroke="#0c1418" stroke-width="2">' + dot + '</g><g stroke="' + col + '" stroke-width="' + w + '" fill="' + col + '">' + p + '</g><g fill="' + col + '">' + dot + '</g></svg>';
  }
  /* 판의 진하기 미리 보기: 눈밭과 밤 앞에서. 경기 화면의 체력·구역 표시를 그대로 줄여 놓았다 */
  function platePrev(host) {
    const f = mk('figure', 'xprev pprev', host); f.setAttribute('aria-label', '미리 보기');
    ['눈밭', '한낮', '밤'].forEach((n, i) => { const d = mk('div', 'pp' + i, f); mk('span', '', d, n); const b = mk('div', 'pp', d); b.innerHTML = '<p><b>63</b><i><u></u></i></p><p>수축까지 <b>1:20</b> · <em>다음 원 41 m</em></p>'; });
  }
  function crossPrev(host) {
    if (!('crossShape' in G.opt)) return;
    const f = mk('figure', 'xprev', host);
    ['하늘', '풀밭', '그늘'].forEach((n, i) => { const d = mk('div', 'xp' + i, f); mk('span', '', d, n); mk('i', '', d); });
    syncers.push(() => { const h = crossSvg(); if (f.dataset.h === h) return; f.dataset.h = h; [].forEach.call(f.querySelectorAll('i'), (i) => { i.innerHTML = h; }); });
  }

  /* 단추 배치(keys.js가 있을 때): 묶음마다 동작과 단추. 이미 쓰는 단추를 누르면 맞바꿀지 물어본다 */
  const UNDO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h9a5 5 0 0 1 0 10H8M9 4.5 4.5 9 9 13.5"/></svg>';
  let capAt = -1e9;                                           // 단추를 받는 중이면 Infinity, 끝났으면 그 시각(그 누름이 메뉴를 닫지 않게)
  function keyRows(host, kind) {
    if (!G.KEYLIST || !G.bindKey) return;
    const PAD = kind === 'pad', dv = PAD ? { now: G.padCode, name: G.padCodeName, def: (a) => a.pad, bind: G.bindPad, cap: G.capturePad, what: '패드 단추' } : { now: (a) => G.KEY[a], name: G.codeName, def: (a) => a.def, bind: G.bindKey, cap: G.captureKey, what: '키나 마우스 단추' };
    mk('h3', 'o-sub', host, '단추 배치');
    const top = mk('div', 'keytop', host), find = mk('input', '', top), msg = mk('div', 'keymsg', host), groups = {}, all = [];
    find.type = 'search'; find.placeholder = '동작이나 단추로 찾기'; find.setAttribute('aria-label', '동작이나 단추로 찾기');
    if (PAD) { const st = mk('p', 'padst', top), sh = () => { st.textContent = G.pad.on ? '게임패드가 연결되어 있습니다.' : '게임패드를 연결하고 아무 단추나 누르세요.'; }; sh(); window.addEventListener('gamepadconnected', () => setTimeout(sh, 60)); window.addEventListener('gamepaddisconnected', () => setTimeout(sh, 60)); }
    msg.setAttribute('role', 'status');
    let waiting = null;
    const say = (t, act) => { msg.textContent = ''; msg.classList.toggle('ask', !!act); if (t) mk('span', '', msg, t); if (act) { const a = mk('button', 'btn', msg, '맞바꾸기'), b = mk('button', 'btn', msg, '그만두기'); a.type = b.type = 'button'; a.addEventListener('click', () => { act(); }); b.addEventListener('click', () => say('바꾸지 않았습니다.')); a.focus({ preventScroll: true }); msg.scrollIntoView({ block: 'nearest' }); } };
    const rest = '바꿀 단추를 누른 다음, 새로 쓸 ' + dv.what + '를 누르세요. Esc를 누르면 그만둡니다. 바꾼 단추는 화면 안내와 도움말에도 바로 나옵니다.';
    say(rest);
    const wrap = mk('div', 'keysets', host), none = mk('p', 'keynone', host, '맞는 동작이 없습니다.'); none.hidden = true;
    if (PAD) { const s = mk('section', '', wrap); mk('h3', '', s, '정해진 단추'); const u = mk('ul', 'keylist', s); for (const q of G.PADFIXED) { const li = mk('li', '', u); mk('span', '', li, q[1]); mk('b', 'keyfix', li, q[0]); all.push({ li: li, s: s, t: () => q[0] + q[1] }); } }
    for (const a of G.KEYLIST) {
      if (PAD && !G.padCan(a.id)) continue;
      if (!groups[a.group]) { const s = mk('section', '', wrap); mk('h3', '', s, a.group); groups[a.group] = mk('ul', 'keylist', s); }
      const li = mk('li', '', groups[a.group]), nm = mk('span', '', li, a.name), b = mk('button', 'keycap', li), u = mk('button', 'keyundo', li), d0 = dv.name(dv.def(a)) || '없음';
      b.type = u.type = 'button'; nm.id = 'kn-' + kind + a.id + '-' + host.dataset.n; b.setAttribute('aria-describedby', nm.id);
      u.innerHTML = UNDO; u.title = '기본 단추(' + d0 + ')로'; u.setAttribute('aria-label', a.name + ': 기본 단추 ' + d0 + '로 되돌리기');
      const same = (q, c) => (PAD ? G.padCan(q.id) && G.padCode(q.id) === c : G.KEY[q.id] === c) && !G.keyShares(q.id, a.id);
      const put = (c, old, names) => { const r = dv.bind(a.id, c); say(r.ok ? '‘' + a.name + '’ 동작에 ' + (dv.name(c) || '없음') + ' 단추를 쓰기로 했습니다.' + (r.swapped ? ' ‘' + (names || r.swapped) + '’ 동작은 ' + (old ? old + ' 단추로 바뀌었습니다.' : '단추가 없어졌습니다.') : '') + (r.also ? ' 겹치지 않게 ‘' + r.also + '’ 동작도 ' + dv.name(c) + ' 단추로 옮겼습니다.' : '') : r.why + '. 다른 단추를 고르세요.'); };
      const take = (c) => {
        if (c === '' && !(PAD && !dv.def(a))) { say('바꾸지 않았습니다.'); return; }
        const old = dv.name(dv.now(a.id)), used = c ? G.KEYLIST.filter((q) => q.id !== a.id && same(q, c)).map((q) => q.name).join('’, ‘') : '';      // 한 단추를 두 동작이 나눠 쓰기도 한다(기울이기): 함께 바뀌는 것을 모두 알려 준다
        if (used) say(dv.name(c) + ' 단추는 이미 ‘' + used + '’ 동작에 쓰고 있습니다. ' + (old && old !== '없음' ? '두 동작의 단추를 맞바꿀까요?' : '여기로 옮기면 그 동작에는 단추가 없어집니다. 옮길까요?'), () => put(c, old, used)); else put(c, old);
      };
      b.addEventListener('click', () => {
        if (waiting) return;
        if (PAD && !G.pad.on) { say('게임패드가 연결되어 있지 않습니다. 연결하고 아무 단추나 한 번 누른 다음 다시 고르세요.'); return; }
        b.classList.add('wait'); b.textContent = '누르세요…'; say('‘' + a.name + '’ 동작에 쓸 ' + dv.what + '를 누르세요. ' + (PAD ? '짧게 누르면 누르기로, 누르고 있으면 길게 누르기로 정해집니다. 10초를 기다리거나 Esc를 누르면 그만둡니다.' : 'Esc를 누르면 그만둡니다.'));
        waiting = b; capAt = Infinity;
        dv.cap((c) => { waiting = null; capAt = performance.now(); b.classList.remove('wait'); show(); if (PAD && c && /\*$/.test(dv.now(a.id) || a.pad)) c = c.replace('+', '') + '*'; if (c === '') say('바꾸지 않았습니다.'); else take(c); });
      });
      u.addEventListener('click', () => take(dv.def(a)));
      const note = mk('small', '', nm), show = () => {
        if (waiting === b) return;
        const c = dv.now(a.id), n = dv.name(c) || '없음', ch = c !== dv.def(a), sh = c && G.KEYLIST.filter((q) => q.id !== a.id && (PAD ? G.padCan(q.id) && G.padCode(q.id) === c : G.KEY[q.id] === c));
        b.textContent = n; b.setAttribute('aria-label', a.name + ', 지금 단추 ' + n + '. 눌러서 바꾸기'); u.style.visibility = ch ? 'visible' : 'hidden'; li.classList.toggle('chg', ch);
        const bad = sh && sh.filter((q) => !G.keyShares(q.id, a.id)); note.textContent = bad && bad.length ? '겹침: ‘' + bad.map((q) => q.name).join('’, ‘') + '’에도 쓰고 있습니다' : sh && sh.length ? '‘' + sh[0].name.replace(/\(.*/, '') + '’와 함께 씁니다' : ''; li.classList.toggle('clash', !!(bad && bad.length));
      };
      show(); G.on('keys', show); all.push({ li: li, s: groups[a.group].parentNode, t: () => a.name + a.group + b.textContent });
    }
    find.addEventListener('input', () => {
      const q = find.value.trim().toLowerCase().replace(/\s+/g, ''), secs = new Set(); let n = 0;
      for (const r of all) { const on = !q || r.t().toLowerCase().replace(/\s+/g, '').indexOf(q) >= 0; r.li.hidden = !on; if (on) { n++; secs.add(r.s); } }
      wrap.querySelectorAll('section').forEach((x) => { x.hidden = !secs.has(x); }); none.hidden = !!n;
    });
  }
  /* 터치: 화면 단추의 이름과 하는 일(keys.js의 표를 그대로 읽는다) */
  function touchRows(host) {
    mk('h3', 'o-sub', host, '화면 단추'); const u = mk('ul', 'keylist tl', host);
    for (const q of G.touchRows()) { const li = mk('li', '', u); mk('span', '', li, q[1]); mk('b', 'keyfix', li, q[0]); }
  }

  function row(r, n, host) {
    if (r.sub) mk('h3', 'o-sub', host, r.sub);
    const box = mk('div', 'opt' + (r.opts ? ' o-seg' : r.act ? ' o-act' : ' o-rng'), host), tx = mk('div', 'o-tx', box), id = 'o-' + (r.k || r.act) + '-' + n;
    const cap = mk('label', '', tx, r.label); cap.id = id + '-l'; const note = mk('p', '', tx, r.note); note.id = id + '-n';
    if (r.k) {                                                // 기본값에서 바꾼 줄: 이름 옆에 '바꿈'과 되돌리는 단추
      const u = mk('button', 'o-un', tx); u.type = 'button'; u.innerHTML = UNDO + '<span>바꿈</span>'; u.title = '기본값으로'; u.setAttribute('aria-label', r.label + ': 기본값으로 되돌리기');
      u.addEventListener('click', () => G.setOpt(r.k, defOf(r))); syncers.push(() => { u.style.display = G.opt[r.k] === defOf(r) ? 'none' : ''; });
    }
    if (r.act) {
      const b = mk('button', 'btn', box, r.btn); b.type = 'button'; b.setAttribute('aria-describedby', note.id);
      b.addEventListener('click', () => { if (r.act === 'hints') { G.profile.hints = {}; G.saveProfile(); b.textContent = '다음 경기에 다시 나옵니다'; setTimeout(() => { b.textContent = r.btn; }, 2600); } });
    } else if (r.opts) {
      const seg = mk('div', 'seg', box);
      seg.setAttribute('role', 'group'); seg.setAttribute('aria-labelledby', cap.id); seg.setAttribute('aria-describedby', note.id);
      for (const o of r.opts) {
        const b = mk('button', '', seg, o[1]);
        b.type = 'button'; b.addEventListener('click', () => G.setOpt(r.k, o[0]));
        syncers.push(() => b.setAttribute('aria-pressed', String(G.opt[r.k] === o[0])));
      }
    } else {
      const w = mk('div', 'rng', box), inp = mk('input', '', w), out = mk('output', '', w), R = (G.OPTRANGE && G.OPTRANGE[r.k]) || [r.min, r.max], lo = Math.max(r.min, R[0]), hi = Math.min(r.max, R[1]);
      inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = r.step; inp.id = id; cap.htmlFor = id; out.htmlFor = id; inp.setAttribute('aria-describedby', note.id);
      const draw = (v) => { out.textContent = r.fmt(v); inp.setAttribute('aria-valuetext', out.textContent); inp.style.setProperty('--v', G.clamp((v - lo) / (hi - lo), 0, 1) * 100 + '%'); };
      inp.addEventListener('input', () => { if (r.late) draw(+inp.value); else G.setOpt(r.k, +inp.value); }); if (r.late) inp.addEventListener('change', () => G.setOpt(r.k, +inp.value));
      syncers.push(() => { const v = G.opt[r.k]; inp.value = v; draw(v); });
    }
  }
  function build(host, n) {
    const nav = mk('div', 'opt-nav', host), body = mk('div', 'opt-body', host), panes = {}, tabs = {};
    host.classList.add('optwrap'); nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-orientation', 'vertical'); nav.setAttribute('aria-label', '설정 갈래');
    const open = (id) => { for (const k in panes) { panes[k].hidden = k !== id; tabs[k].setAttribute('aria-selected', String(k === id)); tabs[k].tabIndex = k === id ? 0 : -1; } body.scrollTop = 0; };
    for (const p of PAGES) {
      const rows = p.rows.filter((r) => r.act || r.k in G.opt), keys = p.keys && G.KEYLIST && G.bindKey;
      if (!rows.length && !keys) continue;
      const t = (tabs[p.id] = mk('button', '', nav, p.name)), b = (panes[p.id] = mk('div', 'opt-page', body));
      t.type = 'button'; t.id = 'ot-' + p.id + '-' + n; b.id = 'op-' + p.id + '-' + n; b.dataset.n = n;
      t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', b.id); b.setAttribute('role', 'tabpanel'); b.setAttribute('aria-labelledby', t.id);
      t.addEventListener('click', () => open(p.id));
      mk('h2', '', b, p.name);
      rows.forEach((r) => { row(r, n, b); if (p.plates && r.k === 'plate') platePrev(b); if (p.cross && r.k === 'crossShape') crossPrev(b); });      // 미리 보기는 바꾸는 줄 바로 아래에
      if (p.id === 'snd' && G.hearsee && G.hearsee.legend) G.hearsee.legend(b);
      if (keys) keyRows(b, p.keys);
      if (p.touch) touchRows(b);
      const f = mk('div', 'opt-foot', b), back = mk('button', 'btn', f, '이 화면을 기본값으로');       // 쪽마다 따로 처음 값으로 되돌린다
      back.type = 'button';
      const kk = p.keys === 'pad' ? 'padKeys' : 'keys'; let old = null, oldT = 0;      // 누른 뒤 8초 동안은 같은 단추로 되살릴 수 있다
      back.addEventListener('click', () => {
        clearTimeout(oldT);
        if (old) { for (const k in old) G.setOpt(k, old[k]); old = null; back.textContent = '이 화면을 기본값으로'; return; }
        const O = {}; for (const r of rows) if (r.k) O[r.k] = G.opt[r.k]; if (keys) O[kk] = G.opt[kk];
        for (const r of rows) if (r.k) G.setOpt(r.k, defOf(r)); if (keys) G.setOpt(kk, {});
        old = O; back.textContent = '기본값으로 바꿨습니다 · 한 번 더 누르면 취소'; oldT = setTimeout(() => { old = null; back.textContent = '이 화면을 기본값으로'; }, 8000);
      });
    }
    if (G.helpKeys && host.closest('#pause')) {                // 경기 중에는 지금 단추부터 한눈에 보여 준다(단추를 바꾸면 따라 바뀐다)
      const t = (tabs.help = mk('button', '', null, '조작 한눈에')), b = (panes.help = mk('div', 'opt-page', body)), h = mk('h2', '', b, '조작 한눈에'), p = mk('div', '', b), draw = () => { p.textContent = ''; G.helpKeys(p); };
      nav.insertBefore(t, nav.firstChild); body.insertBefore(b, body.firstChild); t.type = 'button'; t.id = 'ot-help-' + n; b.id = 'op-help-' + n; h.id = b.id + '-h';
      t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', b.id); b.setAttribute('role', 'tabpanel'); b.setAttribute('aria-labelledby', t.id);
      t.addEventListener('click', () => open('help')); G.on('keys', draw); draw();
    }
    open(tabs.help ? 'help' : tabs.gfx ? 'gfx' : Object.keys(tabs)[0]);
  }

  G.paused = false;
  /* 살아 있는 판에서 나가려고 하면 한 번 더 묻는다 */
  let asking = false;
  function ask(on) {
    asking = on; $('pause').classList.toggle('ask', on); $('btnQuit').textContent = on ? '정말 나가기' : '개인 대기실로';
    $('pauseTitle').textContent = on ? '정말 나갈까요?' : '잠깐 멈춤';
    $('pauseNote').textContent = on ? '이 판은 여기서 끝나고 전적에 남지 않습니다.' : G.solo || !G.net.on ? '혼자 하는 판이라 시간도 함께 멈췄습니다.' : '여럿이 하는 중이라 경기는 계속 흐릅니다. 몸을 숨긴 다음 여세요.';
  }
  /* PC에서만: 멈추면 마우스를 풀어 주고, 계속하면 다시 잡는다 */
  G.pause = function (on) {
    const act = (G.state === 'play' || G.state === 'room') && !G.inVR;
    if (!act) on = false;
    G.paused = on; $('pause').hidden = !on; ask(false);
    if (on) {
      G.player.trig = false; if (document.pointerLockElement) document.exitPointerLock();
      $('btnResume').focus({ preventScroll: true });
    } else if (act) G.lockPointer();
  };

  /* ---- 메뉴 안 이동: 방향키와 게임패드로 가장 가까운 단추로 옮겨 간다 ---- */
  function layer() {
    if (G.inVR) return null;
    for (const k of ['pause', 'over', 'title']) if (!$(k).hidden) return $(k);
    return null;
  }
  const vis = (n) => { const r = n.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(n).visibility !== 'hidden'; };
  const spots = (L) => [].filter.call(L.querySelectorAll('button:not(:disabled),input,select,summary,a[href]'), (n) => n.tabIndex >= 0 && vis(n));
  const FIRST = { pause: 'btnResume', over: 'btnAgain', title: 'btnPC' };
  function focusOn(n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  function move(dx, dy) {
    const L = layer(), a = document.activeElement;
    if (!L) return false;
    if (!a || a === document.body || !L.contains(a)) { const f = $(FIRST[L.id]); focusOn(f && vis(f) && !f.disabled ? f : spots(L)[0]); return true; }
    const tl = a.getAttribute('role') === 'tab' && a.closest('[role=tablist]');
    if (tl) {                                                 // 탭 줄 안에서는 옆 탭으로(고르면서 옮긴다)
      const v = tl.getAttribute('aria-orientation') === 'vertical' && tl.offsetHeight > tl.offsetWidth, d = v ? dy : dx;
      if (d) { const T = [].filter.call(tl.querySelectorAll('[role=tab]'), vis), i = T.indexOf(a) + d; if (T[i]) { T[i].click(); const t = $(T[i].id); if (t) focusOn(t); return true; } if (!v) return true; }
    }
    const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let best = null, bs = 1e9;
    for (const n of spots(L)) {
      if (n === a) continue;
      const q = n.getBoundingClientRect(), main = dx ? (dx > 0 ? q.left - r.right : r.left - q.right) : dy > 0 ? q.top - r.bottom : r.top - q.bottom;
      if (main < -6) continue;
      const side = dx ? Math.max(0, q.top - r.bottom, r.top - q.bottom) : Math.max(0, q.left - r.right, r.left - q.right), mid = dx ? Math.abs(q.top + q.height / 2 - cy) : Math.abs(q.left + q.width / 2 - cx), s = Math.max(0, main) + side * 2.6 + mid * 0.25;
      if (s < bs) { bs = s; best = n; }
    }
    if (best) { focusOn(best); return true; }
    let p = a.parentElement;                                  // 더 갈 단추가 없으면 그 판을 굴린다
    while (p && p !== L.parentElement && !(p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
    if (p && dy) p.scrollBy({ top: dy * 140 });
    return !!dy;
  }
  function tabStep(d) {                                       // 어깨 단추(LB·RB): 위쪽 메뉴, 일시 정지에서는 설정 갈래, 결과에서는 기록 갈래
    const L = layer(), T = L && [].filter.call((L.id === 'title' ? $('title').querySelector('.lb-nav') : L.querySelector('[role=tablist]') || L).querySelectorAll('[role=tab]'), vis);
    if (!T || !T.length) return;
    const i = T.findIndex((t) => t.getAttribute('aria-selected') === 'true'), t = T[(i + d + T.length) % T.length];
    t.click(); const n = $(t.id); if (n) focusOn(n);
  }
  function nudge(d) {                                         // 밀대에서 좌우: 값을 한 칸 옮긴다
    const a = document.activeElement;
    if (!a || a.type !== 'range') return false;
    if (d > 0) a.stepUp(); else a.stepDown();
    a.dispatchEvent(new Event('input', { bubbles: true })); a.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  function back() {
    const L = layer();
    if (!L) return;
    if (L.id === 'pause') { if (asking) ask(false); else G.pause(false); } else if (L.id === 'title' && L.dataset.tab !== 'Go') { G.lobbyTab('Go'); $('btnPC').focus({ preventScroll: true }); }
  }
  const DIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  let padT = 0, padWas = {}, padDir = '', padNext = 0, padL = '';
  function pad() {
    const L = layer(), l = L && navigator.getGamepads ? navigator.getGamepads() : [];
    let p = null;
    for (let i = 0; i < l.length; i++) if (l[i] && l[i].connected && l[i].mapping === 'standard') { p = l[i]; break; }
    if (!p) { padWas = {}; padDir = padL = ''; return; }
    const on = (i) => !!(p.buttons[i] && p.buttons[i].pressed), hit = (i) => { const d = on(i), t = d && !padWas[i]; padWas[i] = d; return t; }, x = p.axes[0] || 0, y = p.axes[1] || 0, now = performance.now();
    if (performance.now() - capAt < 400) { for (let i = 0; i < 16; i++) padWas[i] = on(i); padDir = '-'; padNext = Infinity; return; }      // 새로 쓸 단추를 받는 중: 그 누름이 메뉴를 움직이지 않게
    if (padDir === '-') { padDir = ''; padNext = 0; }
    if (padL !== L.id) { padL = L.id; for (let i = 0; i < 16; i++) padWas[i] = on(i); return; }      // 화면이 막 바뀌었을 때 이미 누르고 있던 단추(점프, 발사)는 새로 누른 것으로 치지 않는다
    if (L.id === 'over' && L.classList.contains('hold')) return;
    const d = on(12) || y < -0.6 ? 'ArrowUp' : on(13) || y > 0.6 ? 'ArrowDown' : on(14) || x < -0.6 ? 'ArrowLeft' : on(15) || x > 0.6 ? 'ArrowRight' : '';
    if (d && (d !== padDir || now > padNext)) { document.documentElement.classList.add('padnav'); padNext = now + (d === padDir ? 130 : 380); if (!(DIR[d][0] && nudge(DIR[d][0]))) move(DIR[d][0], DIR[d][1]); }
    padDir = d;
    if (hit(0)) { const a = document.activeElement; if (a && L.contains(a) && a !== document.body) a.click(); else move(0, 1); }
    if (hit(1) || (hit(9) && L.id === 'pause')) back();
    if (hit(4)) tabStep(-1);
    if (hit(5)) tabStep(1);
  }

  G.initMenu = function () {
    moreRows();
    document.querySelectorAll('.optHost').forEach((h, i) => build(h, i));
    const sync = () => syncers.forEach((f) => f());
    sync(); G.onOpt(sync);
    G.onOpt((k, v) => { if (k === 'volume' && G.audio.master) G.audio.master.gain.value = G.mute ? 0 : v * 0.62; });

    $('btnResume').addEventListener('click', () => G.pause(false));
    $('btnQuit').addEventListener('click', () => { if (!asking && G.state === 'play' && G.player.alive) { ask(true); return; } G.pause(false); G.toTitle(); });
    window.addEventListener('keydown', (e) => {
      if (performance.now() - capAt < 250) return;
      const L = layer(), a = document.activeElement, t = a && a.tagName === 'INPUT' ? a.type : '';
      if (L && DIR[e.code] && !e.ctrlKey && !e.altKey && !e.metaKey && !(a && a.tagName === 'SELECT') && !(t && t !== 'range' && DIR[e.code][0]) && !(t === 'range' && DIR[e.code][0]) && !(a && a.classList.contains('wait'))) { if (move(DIR[e.code][0], DIR[e.code][1])) e.preventDefault(); }
      if (e.code === 'Escape' && !e.repeat && L && L.id === 'title') back();
      if ((e.code === 'Escape' || (e.code === 'KeyP' && !G.typing(e))) && !e.repeat && (G.state === 'play' || G.state === 'room') && !G.inVR) G.pause(!G.paused);
    });
    window.addEventListener('pointerdown', () => document.documentElement.classList.remove('padnav'));
    const scan = () => { if (!padT) padT = setInterval(pad, 50); };      // 게임패드가 꽂혀 있을 때만 살핀다
    window.addEventListener('gamepadconnected', scan); window.addEventListener('gamepaddisconnected', () => { clearInterval(padT); padT = 0; });
    /* 단추 소리: 소리 파일이 메뉴 소리를 내놓았고 소리가 이미 켜져 있을 때만(메뉴를 처음 눌렀다고 갑자기 소리가 나지 않게) */
    const ui = (k) => { if (G.audio.ui && G.audio.ctx && layer()) G.audio.ui(k); };
    document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button') && !e.target.closest('#touch')) ui('click'); });
    document.addEventListener('pointerover', (e) => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled && !b.contains(e.relatedTarget) && e.pointerType === 'mouse') ui('hover'); });
    let wasLocked = false;                                  // Esc로 마우스 잠금이 풀리면 멈춘다
    document.addEventListener('pointerlockchange', () => {
      const now = !!document.pointerLockElement;
      if (!now && wasLocked && !G.invOpen && !G.bigMap && (G.state === 'play' || G.state === 'room') && !G.inVR) G.pause(true);
      wasLocked = now;
    });
  };
  G.menuNav = { move: move, tab: tabStep, back: back, nudge: nudge };      // 시험용
})();
