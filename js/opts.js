/* 잿빛 고리 · opts — 설정(이 브라우저에만 저장) */
(function () {
  'use strict';
  const G = window.G, KEY = 'ash-ring-options';
  G.isQuest = /OculusBrowser|Quest/i.test(navigator.userAgent);
  G.mute = /mute/i.test(location.hash);                       // 주소 끝에 #mute를 붙이면 시험 화면이 된다: 소리가 나지 않고(스피커가 갑자기 울리지 않게), 전적과 설정을 저장하지 않는다
  /* sens 마우스 감도 배율, volume 소리 0~1, shadow 0 끔·1 선명·2 부드럽게, turn VR 회전(30·45도, 0이면 부드럽게),
     vignette 이동할 때 시야 가림, lefty 왼손으로 총 들기 */
  /* VR 편안함과 조작(xrfeel.js·xr.js·xrbind.js가 읽는다): vrVign 시야 가림 0 끔~3 세게, vrSeat 앉아서 하기, vrHeight 눈높이 더하기(cm), vrCrouch 0 몸과 단추·1 단추만,
     vrDir 걷는 방향 0 보는 쪽·1 지도 든 손이 가리키는 쪽, vrRun 1이면 팔을 흔들어 달리기, vrPad 단추 배치(xrbind.js의 G.XRPRESETS 번호) */
  /* vrScale VR 화면 해상도 배율(다음 VR 시작부터), autoQ 헤드셋에서 느려지면 화질을 알아서 낮추기 */
  /* squad 경기 방식: 켜면 분대전(3인), 끄면 개인전 */
  /* diff 상대 봇의 세기: 0 쉬움, 1 보통, 2 어려움(여럿이 할 때는 판을 굴리는 방장의 설정을 따른다) */
  /* cvd 색 구분 보정: 켜면 적록 색각에서도 구분되게 파랑·노랑과 밝기·모양으로 뜻을 나눈다(누구에게나 무난해서 기본으로 켠다). 끄면 익숙한 초록·빨강 구성 */
  const DEF = { volFx: 1, volAmb: 1, volUi: 1, volMusic: 1, musFight: 2, sndHead: true, sndRing: 0, sens: 1, volume: 0.8, shadow: 2, turn: 30, vignette: true, vrVign: 2, vrSeat: false, vrHeight: 0, vrCrouch: 0, vrDir: 0, vrRun: 0, vrPad: 0, vrSlide: 0, lefty: false, vrReload: 1, vrStock: 0, vrScale: 1, autoQ: true, squad: true, diff: 1, cvd: true, softFlash: false, rim: 2, rimCol: 0, vrText: 1, vrCap: false, vrReload: 1, vrTips: true, vrLaser: true, vrHaptic: 1, ui: 1,
    fov: 72, post: 2, adsSens: 1, scopeSens: 1, toggleAds: false, toggleCrouch: false, crossShape: 0, crossSize: 1, shake: 0.7, keys: {} };   // ui 글자·HUD 크기 배율(PC 화면)   // rim 적 윤곽 강조: 0 끔, 1 약하게, 2 뚜렷하게(pmhook.js)
  /* post 화면 마무리(PC): 0 끔, 1 가볍게, 2 모두(post.js). fov 시야각(PC, 세로 60~100도), adsSens·scopeSens 조준할 때와 조준경을 볼 때의 감도(sens에 곱한다), toggleAds·toggleCrouch 누르고 있기 대신 한 번 눌러 켜고 끄기,
     crossShape 조준점 모양(hud.js가 그린다): 0 십자와 점, 1 점, 2 고리, 3 십자만 / crossSize 그 크기 배율, shake 화면 흔들림 0~1(걸음·착지·폭발), keys 바꾼 단추만 { 동작: 단추 }(keys.js) */
  /* plate 글자 뒤 판의 진하기(0.85~1.35), hiCon 뚜렷한 화면(판을 거의 까맣게, 흐려지는 것 없이, 테두리), calm 쓸모없는 표시를 흐리게, crossThick 조준점 굵기, crossCol 조준점 색(0 흰색, 1 노랑, 2 하늘, 3 분홍: 어느 색이든 어두운 테두리가 있다), tips 처음 안내,
     padKeys 바꾼 패드 단추만(keys.js), padSens·padInv 패드 시선 빠르기와 위아래 뒤집기, touchSens 손가락 시선 빠르기, touchSize 화면 단추 크기 */
  const RANGE = { ui: [0.85, 1.4], plate: [0.85, 1.35], crossThick: [0.5, 2.5], crossCol: [0, 3], padSens: [0.3, 3], touchSens: [0.3, 3], touchSize: [0.8, 1.3], sens: [0.1, 5], adsSens: [0.2, 2.5], scopeSens: [0.2, 2.5], fov: [60, 100], crossShape: [0, 3], crossSize: [0.5, 2], shake: [0, 1], volume: [0, 1], volFx: [0, 1], volAmb: [0, 1], volUi: [0, 1], volMusic: [0, 1] };      // 저장된 값이 이 범위를 벗어나면 끝값으로
  const fit = (k, v) => (RANGE[k] && typeof v === 'number' ? (v === v ? Math.min(RANGE[k][1], Math.max(RANGE[k][0], v)) : DEF[k]) : v);
  Object.assign(DEF, { plate: 1, hiCon: false, calm: true, crossThick: 1, crossCol: 0, tips: true, padKeys: {}, padSens: 1, padInv: false, touchSens: 1, touchSize: 1 });
  G.OPTDEF = DEF; G.OPTRANGE = RANGE;                         // 설정 화면이 읽는다(고치지 않는다)
  const O = (G.opt = Object.assign({}, DEF));
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || '{}');
    if (saved.volSfx !== undefined && saved.volFx === undefined) saved.volFx = saved.volSfx;      // v157의 '총소리와 발소리' 크기는 이제 효과음(volFx)이다
    for (const k in DEF) if (typeof saved[k] === typeof DEF[k] && saved[k] !== null) O[k] = fit(k, saved[k]);
  } catch (e) { /* 저장소를 못 쓰면 기본값으로 */ }

  const subs = [];
  G.onOpt = function (fn) { subs.push(fn); };
  /* 뜻이 있는 색: ok 멀쩡함·완료, warn 주의, bad 위험·바닥남, foe 적, down 기절, mate 분대원. 캔버스에 그리는 곳은 G.pal()로, CSS는 html.cvd로 고른다 */
  const PAL = {
    std: { ok: '#9fe0a0', warn: '#e2b53c', bad: '#e5484d', foe: '#e5484d', down: '#ff8a3c', downTxt: '#ff8a5c', mate: '#7cc0ff', mateTxt: '#a8d4ff', foeHex: 0xe5484d },
    cvd: { ok: '#9cd2ff', warn: '#ffe066', bad: '#ff9a26', foe: '#ffb400', down: '#ff9a26', downTxt: '#ffc46b', mate: '#5fb2ff', mateTxt: '#a8d4ff', foeHex: 0xffb400 }
  };
  G.pal = () => (O.cvd ? PAL.cvd : PAL.std);
  /* 지금 시각 'HH:MM'(HUD와 VR 손목 지도에 적는다: 헤드셋을 쓰고 있으면 시계를 보기 어렵다) */
  G.clockText = () => { const d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
  /* 십자(구급 표시): 기절한 분대원을 나타낸다. 점·세모·마름모·고리와 모양이 겹치지 않는다. r은 중심에서 끝까지 */
  G.plusMark = function (g, x, y, r, fill, edge) {
    const t = r * 0.36;
    g.beginPath();
    g.moveTo(x - t, y - r); g.lineTo(x + t, y - r); g.lineTo(x + t, y - t); g.lineTo(x + r, y - t); g.lineTo(x + r, y + t); g.lineTo(x + t, y + t);
    g.lineTo(x + t, y + r); g.lineTo(x - t, y + r); g.lineTo(x - t, y + t); g.lineTo(x - r, y + t); g.lineTo(x - r, y - t); g.lineTo(x - t, y - t);
    g.closePath();
    g.lineJoin = 'round'; g.strokeStyle = edge; g.lineWidth = Math.max(1.5, r * 0.34); g.stroke();
    g.fillStyle = fill; g.fill();
  };
  const paint = () => { document.documentElement.classList.toggle('cvd', !!O.cvd); const s = document.documentElement.style; document.documentElement.classList.toggle('hicon', !!O.hiCon); s.setProperty('--ui', String(O.ui || 1)); s.setProperty('--pa', String(Math.min(0.97, O.hiCon ? 0.94 : 0.78 * (O.plate || 1)))); s.setProperty('--touch', String(O.touchSize || 1)); };
  paint(); subs.push((k) => { if (k === 'cvd' || k === 'ui' || k === 'plate' || k === 'hiCon' || k === 'touchSize') paint(); });
  G.setOpt = function (k, v) {
    v = fit(k, v);
    if (!(k in DEF) || O[k] === v) return;
    O[k] = v;
    try { if (!G.mute) window.localStorage.setItem(KEY, JSON.stringify(O)); } catch (e) { /* 저장 못 해도 이번에는 적용된다 */ }   // 시험 화면(#mute)에서는 설정도 저장하지 않는다
    for (const fn of subs) fn(k, v);
  };
  /* 설정을 모두 처음 값으로(분대전·개인전 선택은 그대로 둔다: 설정 화면에 없는 항목이다) */
  G.resetOpts = function () { for (const k in DEF) if (k !== 'squad') G.setOpt(k, DEF[k]); };
})();
