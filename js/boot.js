/* 잿빛 고리 · boot — 불러오는 화면: 진행 막대, 한 겹씩 드러나는 섬 등고선, 요령. three.js보다 먼저 실행되고 window.G를 쓰지 않는다(core.js가 나중에 만든다).
   마지막 준비(섬 만들기, 셰이더)는 몇 초 동안 화면 갱신이 멈추는 일이라, 움직임은 모두 투명도와 위치만 바꾸는 CSS 애니메이션으로 미리 걸어 둔다(그동안에도 끊기지 않는다) */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), box = $('loading'), KEY = 'ash-ring-load';
  if (!box) return;
  const t0 = performance.now(), test = /mute/i.test(location.hash);
  let est = 6000, total = 0, n = 0, why = '';
  try { const s = JSON.parse(window.localStorage.getItem(KEY) || 'null'); if (s && s.ms > 500) { est = Math.min(40000, s.ms); total = s.n | 0; } } catch (e) { /* 처음이면 어림값으로 */ }
  box.style.setProperty('--ld', est + 'ms');                  // 지난번에 걸린 시간만큼에 걸쳐 막대가 찬다

  /* 바닷가부터 분화구까지 등고선 일곱 겹: 바깥부터 차례로 나타난다 */
  const isle = box.querySelector('.ld-isle');
  for (let i = 0; i < 7; i++) {
    const R = 84 - i * 11.6, w = 1 - i * 0.09;
    let d = '';
    for (let a = 0; a <= 72; a++) {
      const t = (a / 72) * 6.2832, r = R * (1 + w * (0.1 * Math.sin(2 * t + 0.7) + 0.065 * Math.sin(3 * t + 2.2 + i * 0.12) + 0.035 * Math.sin(5 * t + 1.1 - i * 0.2)));
      d += (a ? 'L' : 'M') + (100 + i * 1.6 + Math.cos(t) * r).toFixed(1) + ' ' + (100 - i * 1.1 + Math.sin(t) * r * 0.86).toFixed(1);
    }
    const lay = document.createElement('i');
    lay.className = i === 6 ? 'core' : i ? '' : 'shore'; lay.style.setProperty('--n', i);
    lay.innerHTML = '<svg viewBox="0 0 200 200"><path d="' + d + 'Z"/></svg>';
    isle.appendChild(lay);
  }

  /* 기다리는 동안 읽을거리: 5초마다 바뀐다 */
  const TIPS = ['지도에서 점선 원이 다음 안전 구역입니다. 폭풍이 움직이기 전에 미리 그 안으로 들어가세요.', '달리면 발소리가 멀리 갑니다. 집 가까이에서는 걸어 보세요.', '붕대는 체력을 75까지만 채웁니다. 가득 채우려면 구급상자를 쓰세요.',
    '빗금 친 화산탄 구역에 들었다면 지붕 밑으로 들어가거나 원 밖으로 달리세요.', '먼 상대일수록 총알이 늦게 닿습니다. 움직이는 쪽 앞을 겨누세요.', '방탄모는 머리를, 조끼는 몸통을 막습니다. 팔다리에는 방탄이 없습니다.',
    '총성은 지도와 나침반에 표시됩니다. 조용히 가려면 소음기를 다세요.', '회복 물약은 활력을 올려 줍니다. 활력이 있으면 체력이 천천히 차고 걸음이 빨라집니다.', '높은 곳을 먼저 차지한 쪽이 먼저 봅니다. 대신 하늘을 등지면 잘 보입니다.',
    '쓰러뜨린 상대의 가방에는 그가 지녔던 것이 모두 들어 있습니다.'];
  const tips = $('ldTips'), first = Math.floor(Math.random() * TIPS.length);
  for (let i = 0; i < 4; i++) { const p = document.createElement('p'); p.style.setProperty('--n', i); p.textContent = TIPS[(first + i) % TIPS.length]; if (i) p.setAttribute('aria-hidden', 'true'); tips.appendChild(p); }

  /* 지금 무엇을 하는지: 막 끝난 파일로 짐작한다 */
  const STEP = [[/three|core|opts|profile|medals|audio/, '도구를 챙기는 중'], [/world|terrain|paths|tex|render|water|build|collide|move|places/, '섬을 쌓아 올리는 중'], [/flora|quality|grass|decor/, '솔밭과 풀을 심는 중'],
    [/model|human|iris|head|avatar|toon|gear/, '사람들을 불러 모으는 중'], [/vehicle|items|arsenal|combat|fx|bots?|nav|zone|map/, '물자와 차를 부리는 중'], [/player|shoot|gun|desk|xr|net|squad|ship|lobby|range|room/, '비행선을 띄우는 중']];
  const say = (t) => { const s = $('ldStep'); if (s.textContent !== t) s.textContent = t; };
  function onLoad(e) {
    const s = e.target;
    if (!s || s.tagName !== 'SCRIPT' || !s.src) return;
    n++;
    const f = s.src.replace(/^.*\//, '').replace(/[?#].*$/, '');
    for (const p of STEP) if (p[0].test(f)) { say(p[1]); break; }
    if (total && n >= total - 1) say('마지막으로 섬을 둘러보는 중');
    if (total) box.querySelector('.ld-bar').setAttribute('aria-valuenow', Math.min(95, Math.round((n / total) * 95)));
  }
  /* 오류가 나도 게임이 뜨는 일이 있으므로 2.5초 기다려 본 다음에 알린다. 그 뒤에라도 게임이 뜨면 아래 tm이 이 화면을 걷는다 */
  function fail(t) {
    if (why) return;
    why = t;
    setTimeout(() => { if (box.classList.contains('done')) return; box.classList.add('fail'); $('ldFail').hidden = false; $('ldWhy').textContent = why; }, 2500);
  }
  function onError(e) {
    const s = e.target;
    if (s && s.tagName === 'SCRIPT') fail('파일 하나를 받지 못했습니다(' + s.src.replace(/^.*\//, '') + '). 인터넷 연결을 확인하고 다시 불러오세요.');
    else if (e.message) fail(/webgl/i.test(e.message) ? '이 브라우저에서 3D 화면(WebGL)을 켤 수 없습니다. 브라우저 설정에서 하드웨어 가속을 켜거나 다른 브라우저로 열어 보세요.' : '준비하는 중에 오류가 났습니다: ' + String(e.message).slice(0, 160));
  }
  document.addEventListener('load', onLoad, true);
  window.addEventListener('error', onError, true);
  function stop() { document.removeEventListener('load', onLoad, true); window.removeEventListener('error', onError, true); clearInterval(tm); }
  $('ldRetry').addEventListener('click', () => location.reload());

  /* 첫 프레임을 그렸으면(G.now) 막대를 끝까지 채우고 걷어 낸다 */
  const tm = setInterval(() => {
    const G = window.G;
    if (!G || !G.tick || !(G.now > 0 || (document.hidden && G.state === 'title'))) return;      // 가려진 창에서는 첫 프레임이 오지 않는다
    stop();
    try { if (!test) window.localStorage.setItem(KEY, JSON.stringify({ ms: Math.round(performance.now() - t0), n: n })); } catch (e) { /* 다음에도 어림값으로 */ }
    box.classList.add('done');
    setTimeout(() => box.remove(), 700);
  }, 60);
})();
