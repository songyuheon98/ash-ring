/* 잿빛 고리 · help — 도움말: 갈래별 그림 카드. 단추 이름은 지금 배치(G.keyName)대로 적고, 고른 기기(키보드와 마우스·게임패드·VR·터치)의 조작만 보여 준다. 조작표는 keys.js의 표 하나에서 만든다. 상황으로 찾기: '맞고 있다', '탄약이 없다'처럼 적거나 고르면 알맞은 카드가 나온다 */
(function () {
  'use strict';
  const G = window.G, $ = (id) => document.getElementById(id);
  const mk = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const COARSE = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
  /* 새 동작 가운데 아직 이 게임에 없는 것은 카드에서 뺀다 */
  const has = (a) => !!(G.KEY && G.KEY[a]);
  /* dv: 0 키보드, 3 게임패드(패드에 없는 동작은 키보드 이름), 비우면 지금 손에 쥔 것 */
  const key = (a, dv) => (dv === undefined ? G.keyName(a) : (dv === 3 && G.padCan(a) ? G.padShort(G.padCode(a)) : dv === 3 && /^(fwd|back|left|right)$/.test(a) ? G.actName(a, 3) : dv === 3 ? '' : G.actName(a, dv)) || G.actName(a, 0)) || a;
  /* 단추 이름의 끝소리: 0 없음, 1 ㄹ, 2 그 밖의 받침. 단추를 바꿔도 뒤에 붙는 말(을·를, 로·으로)이 맞게 */
  function tail(n) {
    n = n.replace(/\([^)]*\)$/, ''); if (/[LR]3$/.test(n)) return 0; if (/[←→]$|^Back$/.test(n)) return 2;      // 패드 이름: L3은 '엘쓰리', 화살표는 '왼쪽·오른쪽', '(길게)'는 읽지 않는다
    const c = n.charCodeAt(n.length - 1);
    if (c >= 0xac00 && c <= 0xd7a3) { const j = (c - 0xac00) % 28; return !j ? 0 : j === 8 ? 1 : 2; }
    if (/^(ctrl|.*[lr178])$/i.test(n) && !/^(enter|.*er)$/i.test(n)) return 1;
    return /^(tab|caps.*|.*[mn036])$/i.test(n) && !/down$/i.test(n) ? 2 : /down$/i.test(n) ? 2 : 0;
  }
  const JOSA = { 을: ['를', '을', '을'], 를: ['를', '을', '을'], 로: ['로', '로', '으로'], 으로: ['로', '로', '으로'], 나: ['나', '이나', '이나'], 과: ['와', '과', '과'] };
  /* '{map} 지도' 같은 글에서 {동작}을 단추 모양으로 바꿔 넣는다. {@투척}처럼 @를 붙이면 그 이름 그대로(터치 화면의 단추), {%heal}처럼 %를 붙이면 VR 단추의 이름(왼손잡이와 단추 배치를 따른다). 바로 뒤에 붙은 말은 줄이 갈리지 않게 한 덩어리로 묶는다 */
  const VRB = { reload: 'A', swap: 'B', heal: 'X', y: 'Y' };
  G.padName = (a) => (a === 'y' ? (G.opt.lefty ? 'B' : 'Y') : (G.xrBind && G.xrBind(a, true)) || VRB[a] || a);
  G.josa = (n, j) => n + JOSA[j][tail(n)];                    // G.josa('R', '을') → 'R을'
  const vrName = (a) => (a[0] === '%' ? (G.xrBind && G.xrBind(a.slice(1))) || G.padName(a.slice(1)) : G.padName(a));      // {%%jump} → '오른손 스틱 누르기'
  G.keyText = function (host, text, dv) {
    let was = '', wasN = null;                                // {fwd}{back}처럼 나란히 놓인 이름이 같으면(패드의 왼쪽 스틱) 한 번만 적는다
    text.split(/(\{(?:%{0,2}\w+|@[^{}]+)\}[^\s{]*)/).forEach((s) => {
      const m = /^\{(%{0,2}\w+|@[^{}]+)\}(.*)$/.exec(s);
      if (!m) { if (s) { was = ''; host.appendChild(document.createTextNode(s)); } return; }
      const n = m[1][0] === '@' ? m[1].slice(1) : m[1][0] === '%' ? vrName(m[1].slice(1)) : key(m[1], dv), j = JOSA[m[2]]; if (was === n && wasN) wasN.remove();
      const w = mk('span', 'nb', host); was = m[2] ? '' : n; wasN = w;
      mk('kbd', '', w, n); if (m[2]) w.appendChild(document.createTextNode(j ? j[tail(n)] : m[2]));
    });
    return host;
  };

  /* ---- 그림(160×72, 땅은 y 62) ---- */
  const L = (d, c) => '<path d="' + d + '"' + (c ? ' class="' + c + '"' : '') + '/>', C = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + (c ? ' class="' + c + '"' : '') + '/>', GR = L('M6 62H154', 'g');
  const BODY = { stand: 'M0-25V-13M0-13L-4 0M0-13L4 0M0-23L-6-14M0-23L6-14', run: 'M1-25L-2-13M-2-13L5-7L3 0M-2-13L-7-6L-13-7M1-23L8-18L12-22M1-23L-6-19L-8-13', crouch: 'M2-17L-3-8M-3-8L5-6L3 0M-3-8L-5 0M1-15L10-14', aim: 'M0-25V-13M0-13L-4 0M0-13L5 0M0-22L9-22M0-22L6-18L10-22', jump: 'M0-25L-1-13M-1-13L6-9L3-3M-1-13L-6-7L-10-2M0-23L8-27M0-23L-7-26', reach: 'M-3-22L-1-11M-1-11L-6 0M-1-11L4 0M-3-20L9-10', fly: 'M7-14L-6-11M-6-11L-15-8M-6-11L-14-13M4-14L-2-24M4-13L2-2' };
  const HEAD = { stand: [0, -31], run: [3, -31], crouch: [5, -23], aim: [0, -31], jump: [1, -31], reach: [-3, -28], fly: [13, -16] };
  const man = (x, y, p, c) => '<g transform="translate(' + x + ' ' + y + ')" class="m' + (c ? ' ' + c : '') + '">' + (p === 'prone' || p === 'down' ? L('M-14-3H4M4-3L-2-9' + (p === 'prone' ? 'M4-3L14-6' : 'M4-3L10-1')) + C(9, p === 'prone' ? -9 : -4, 4.4, 'h') : L(BODY[p]) + C(HEAD[p][0], HEAD[p][1], 4.6, 'h')) + '</g>';
  const arrow = (x, y, a, c) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')">' + L('M-7-5L0 0L-7 5', c || 'e') + '</g>';
  const GUN = { rifle: 'M-13-2H-6V-4H2V-6H5V-4H7L13-3V3L8 2 6 1H4L5 7H1L0 1H-3L-4 6H-7L-6 1H-13z', sniper: 'M-14-1H-5V-3H-4V-6H-6V-8H6V-6H4V-3H7L14-1V4L8 2 5 1 6 5H3L1 1H-14z', pistol: 'M-8-5H7V-1H6L8 7H3L2 0H-1L-2 3H-4V-1H-8z', knife: 'M-12-1C-7-5 0-4 3-3V-5H5V-3H12V1H5V3H3V1H-6z' };
  const gun = (k, x, y, s) => '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="' + GUN[k] + '" class="gn"/>';
  const ART = {
    drop: () => '<ellipse cx="42" cy="16" rx="26" ry="8.5" class="f"/>' + L('M34 24h16v4H34z', 'f') + L('M88 62c10-14 22-20 34-18s18 10 26 18', 'g') + L('M80 24c0-6 5-9 10-9s10 3 10 9zM80 24l10 12 10-12') + C(90, 38, 2.6, 'fe') + L('M116 14c0-5 4-7 8-7s8 2 8 7zM116 14l8 10 8-10') + C(124, 26, 2.4, 'fe') + L('M66 26c6 4 10 8 14 14', 'd'),
    loot: () => GR + man(44, 62, 'reach') + L('M62 48h24v14H62zM62 48l4-5h24l-4 5M86 48l4-5v14l-4 5') + gun('rifle', 122, 32, 1.7) + L('M100 50c4 4 10 6 18 6', 'd') + arrow(98, 48, 220),
    ring: () => C(80, 36, 32, 'e') + L('M58 62a32 32 0 0 1-9-34M50 24l10-10M49 36l22-22M52 46l12-12', 'h1') + C(90, 40, 15, 'd') + man(48, 44, 'run') + L('M62 36L74 38', 'e') + arrow(76, 38.5, 10),
    last: () => L('M20 62c18-18 36-26 60-26s42 8 60 26', 'g') + man(80, 36, 'stand') + L('M110 12l2.6 5.5 6 .7-4.4 4.1 1.2 5.9-5.4-2.9-5.4 2.9 1.2-5.9-4.4-4.1 6-.7z', 'fe') + man(34, 58, 'down', 'dim') + man(126, 58, 'down', 'dim'),
    run: () => GR + man(92, 62, 'run') + man(38, 62, 'stand') + L('M58 36h14M54 44h16M60 52h12', 'd') + arrow(122, 44, 0),
    low: () => GR + man(30, 62, 'stand') + man(74, 62, 'crouch') + man(124, 60, 'prone') + L('M20 26h20M62 34h24M106 46h36', 'd'),
    vault: () => GR + L('M78 40h12v22H78zM78 51h12') + man(48, 62, 'run') + L('M58 30c8-16 34-16 48 14', 'd') + arrow(107, 47, 62) + man(120, 62, 'stand', 'dim'),
    jet: () => GR + man(38, 44, 'jump') + L('M33 46v10M40 47v7M29 47v5', 'e') + man(108, 30, 'fly') + L('M106 16L88 26M108 16l20 4', 'e') + L('M58 40c10-10 20-14 30-14', 'd') + arrow(90, 26, -4),
    car: () => GR + L('M40 50l5-13h34l12 13h16v9H34v-9zM52 37v13M70 37v13') + C(54, 60, 7, 'w') + C(94, 60, 7, 'w') + L('M12 44h14M8 52h18', 'd') + man(136, 62, 'stand', 'dim'),
    aim: () => man(24, 62, 'aim') + GR + L('M40 38C74 26 100 26 128 34', 'd') + man(132, 62, 'stand') + C(132, 31, 9, 'e') + L('M132 17v7M132 38v7M118 31h7M139 31h7', 'e'),
    guns: () => [0, 1, 2, 3].map((i) => L('M' + (12 + i * 35) + ' 20h30v32h-30z', i ? '' : 'e') + '<text x="' + (17 + i * 35) + '" y="31">' + (i + 1) + '</text>').join('') + ['rifle', 'sniper', 'pistol', 'knife'].map((k, i) => gun(k, 27 + i * 35, 47, 1)).join(''),
    nade: () => GR + man(26, 62, 'aim') + L('M38 34C62 6 90 8 108 56', 'd') + L('M108 46l4 7 8-2-3 7 6 4H94l6-5-4-6 8 1z', 'fe'),
    armor: () => man(38, 64, 'stand') + '<g transform="translate(66 8) scale(1.250)" class="ic">' + (G.icon ? G.icon('helm2') : '') + '</g><g transform="translate(66 38) scale(1.250)" class="ic">' + (G.icon ? G.icon('armor') : '') + '</g><text x="102" y="28">머리</text><text x="102" y="58">몸통</text>',
    marks: () => L('M28 26l16 16M44 26L28 42', 't') + L('M70 22l20 20M90 22L70 42', 'b') + C(80, 14, 2.6, 'fe') + L('M118 22l20 20M138 22l-20 20', 'b') + C(128, 32, 18) + '<text x="36" y="66" class="mid">몸</text><text x="80" y="66" class="mid">머리</text><text x="128" y="66" class="mid">처치</text>',
    heal: () => ['bandage', 'med', 'drink'].map((k, i) => '<g transform="translate(' + (14 + i * 50) + ' 4) scale(1.150)" class="ic">' + (G.icon ? G.icon(k) : '') + '</g>' + L('M' + (12 + i * 50) + ' 42h32v8H' + (12 + i * 50) + 'z')).join('') + L('M14 46h20M64 46h28', 'hp') + L('M114 46h6M124 46h6', 'hp') + '<text x="28" y="65" class="mid">75까지</text><text x="78" y="65" class="mid">가득</text><text x="128" y="65" class="mid">활력</text>',
    ping: () => GR + man(28, 62, 'aim') + L('M42 40H92', 'd') + L('M106 18l11 13-11 13-11-13z', 'mate') + L('M140 20l11 20h-22z', 'foe') + '<text x="106" y="58" class="mid">이리로</text><text x="140" y="58" class="mid">적</text>',
    revive: () => GR + man(62, 62, 'reach') + man(92, 60, 'down') + L('M108 14h7v7h7v7h-7v7h-7v-7h-7v-7h7z', 'down') + '<circle cx="111.5" cy="24.5" r="17" class="e" stroke-dasharray="70 40"/>',
    storm: () => GR + L('M54 6V62', 'e') + L('M10 18L30 6M10 34L52 8M10 50L52 24M18 62L52 40M40 62l12-8', 'h1') + man(38, 62, 'run') + L('M66 40h16', 'e') + arrow(86, 40, 0) + C(124, 36, 20, 'd') + '<text x="124" y="40" class="mid">안전</text>',
    rocks: () => GR + '<ellipse cx="50" cy="62" rx="40" ry="6" class="d"/>' + L('M40 28l8-3 7 5-1 8-8 4-7-5zM68 40l6-2 5 4-1 6-6 2-5-4z', 'f') + L('M56 24l12-14M48 22l8-11M80 38l10-12', 'e') + L('M106 38l20-12 20 12M110 38v24M142 38v24') + man(126, 62, 'stand'),
    crate: () => GR + L('M58 24c0-9 10-15 22-15s22 6 22 15zM58 24l14 16M102 24L88 40M80 24v16M68 40h24v18H68zM68 49h24') + L('M80 4V0M40 30l-8-3M120 30l8-3', 'e')
  };
  ART.fire = () => GR + L('M44 62l4-16h20l4 16zM46 54h24', 'f') + L('M58 44c-7-4-8-11-3-16 0 4 3 5 4 2 5 4 8 10-1 14z', 'fe') + L('M58 22c-4-5 5-8 1-14M66 20c-3-5 4-7 1-12', 'd') + L('M100 26c0-6 6-10 14-10s14 4 14 10zM100 26l14 14 14-14') + C(114, 43, 3, 'fe') + arrow(114, 58, 90) + man(26, 62, 'reach');
  ART.talk = () => GR + man(28, 62, 'stand') + C(96, 34, 26) + C(96, 34, 10) + L('M96 8v16M96 44v16M70 34h16M106 34h16', 'd') + L('M108 12a26 26 0 0 1 13 15l-15 5a10 10 0 0 0-5-6z', 'fe') + L('M42 34h20', 'e') + arrow(66, 34, 0);
  ART.hear = () => C(80, 36, 27, 'd') + man(80, 50, 'crouch') + L('M58 14a32 32 0 0 1 44 0M64 21a22 22 0 0 1 32 0', 'e') + C(80, 7, 3, 'fe') + '<ellipse cx="118" cy="33" rx="3" ry="5" class="w"/><ellipse cx="125" cy="40" rx="3" ry="5" class="w"/><text x="122" y="60" class="mid">발소리</text>' + C(36, 36, 6) + L('M36 27v5M36 40v5M27 36h5M40 36h5') + '<text x="36" y="60" class="mid">총소리</text>';
  ART.map = () => L('M20 10h54v54H20z', 'f') + C(50, 34, 17, 'd') + C(40, 42, 12) + L('M30 58l12-16 10 4 14-26', 'g') + L('M100 62V20h26l-7 8 7 8h-26', 'fe') + '<text x="112" y="16" class="mid">240 m</text>' + arrow(92, 40, 0);
  ART.slide = () => L('M8 10L152 44', 'e') + L('M12 62h30v-46M118 62h30V46', 'g') + L('M80 27v9') + '<g transform="translate(80 66)" class="m">' + L('M0-25L-2-12M-2-12L-7-3M-2-12L4-4M0-24L0-32M0-24L6-30') + C(3, -27, 0, 'h') + C(-4, -29, 4.4, 'h') + '</g>' + arrow(112, 45, 13);
  G.helpArt = (k) => '<svg viewBox="0 0 160 72" aria-hidden="true" class="art">' + (ART[k] ? ART[k]() : '') + '</svg>';

  /* ---- 카드: [그림, 제목, PC 글, VR 글, 터치 글, 있어야 하는 동작]. 비워 두면 PC 글을 쓴다 ---- */
  const T = [
    ['first', '첫 판', [
      ['drop', '내릴 곳을 고른다', '{map} 지도를 보고 내릴 곳을 정한 뒤 뛰어내립니다. 공중에서 {aim}을 누르고 있으면 활강해 멀리 갈 수 있습니다.', '손목 지도를 보고 내릴 곳을 정합니다. 두 팔을 벌리면 활강합니다.', '{@지도} 단추로 내릴 곳을 정하고 {@점프}로 뛰어내립니다. 화면 왼쪽을 끌어 날아갑니다.'],
      ['loot', '물자를 줍는다', '집과 상자 곁의 물자는 가까이 가면 저절로 줍습니다. 총을 먼저, 그다음 조끼와 방탄모를 찾으세요.'],
      ['ring', '원 안으로 옮긴다', '지도의 점선 원이 다음 안전 구역입니다. 시간이 다 되면 폭풍이 그 원까지 좁혀 옵니다.'],
      ['last', '마지막까지 남는다', '혼자, 또는 우리 분대만 남으면 이깁니다. 싸움을 피하는 것도 좋은 방법입니다.']], true],
    ['move', '움직이기', [
      ['run', '걷기와 달리기', '{fwd}{left}{back}{right}로 움직이고 {run}을 함께 누르면 달립니다. 달리면 발소리가 멀리 갑니다.', '왼손 스틱으로 걷고, 누르면 달립니다. 오른손 스틱으로 돕니다.', '화면 왼쪽을 끌어 움직입니다. 끝까지 끌면 달립니다. 오른쪽을 끌면 둘러봅니다.'],
      ['low', '몸 낮추기', () => '{crouch}로 웅크리고, 달리다가 누르면 미끄러집니다.' + (has('prone') ? ' {prone}로 엎드리면 가장 덜 보이지만 느립니다.' : ' 웅크리면 총이 덜 튑니다.'), '실제로 몸을 낮추면 웅크립니다.', '{@앉기}를 누르면 웅크리고 다시 누르면 일어섭니다. 달리다가 누르면 미끄러집니다. {@눕기}로 엎드리면 가장 덜 보이지만 느립니다.'],
      ['vault', '넘고 오르기', '턱이나 담 앞에서 {jump}를 누르면 짚고 넘습니다. 벽을 보고 {use}를 누르고 있으면 타고 오릅니다.', '담 위에 손을 얹고 아래로 누르면 넘어갑니다. 그립으로 벽을 붙잡고 오를 수도 있습니다.', '턱이나 담 앞에서 {@점프}를 누르면 짚고 넘습니다. 벽을 보고 {@사용} 단추를 누르고 있으면 타고 오릅니다.'],
      ['jet', '추진 배낭과 활강', '{jump}를 누르고 있으면 떠오릅니다. 공중에서 {aim}을 누르고 있으면 날개를 펴고, {left}{right}로 돕니다. 땅에 서면 연료가 다시 찹니다.', '왼손 트리거로 떠오르고, 두 팔을 벌리면 날개가 펴집니다. 팔을 기울이면 그쪽으로 돕니다.', '{@점프}를 누르고 있으면 떠오릅니다. 비행선에서 뛰어내렸을 때는 땅 가까이에서 날개가 저절로 펴집니다. 땅에 서면 연료가 다시 찹니다.'],
      ['slide', '줄 타기', '높은 기둥에 걸린 줄 밑에서 {use}를 누르면 매달려 내려갑니다. 타는 동안에는 숨을 곳이 없습니다.', '줄 밑에서 그립으로 줄을 잡으면 매달려 내려갑니다.', '줄 밑에서 {@사용}을 누르면 매달려 내려갑니다. 타는 동안에는 숨을 곳이 없습니다.', () => !!G.slideUse],
      ['car', '차', '차 곁에서 {vehicle}를 누르면 타고, 다시 누르면 내립니다. {fwd}{back}로 달리고 {left}{right}로 꺾습니다. 엔진 소리는 멀리까지 들립니다.', '차 곁에서 총 든 손 스틱을 누르면 타고 내립니다.', '차 곁에 서면 {@사용} 단추가 {@차}로 바뀝니다. 눌러서 타고, 다시 누르면 내립니다. 화면 왼쪽을 위아래로 끌어 달리고 좌우로 꺾습니다.', null, '차 곁에서 {vehicle}를 누르면 타고, 다시 누르면 내립니다. {fwd}을 위아래로 밀어 달리고 좌우로 밀어 꺾습니다. {carSeat}로 자리를, {carView}로 시점을 바꿉니다.']]],
    ['fight', '싸우기', [
      ['aim', '조준과 발사', '{aim}으로 겨누고 {fire}으로 쏩니다. 머리를 맞히면 피해가 두 배가 넘습니다. 먼 상대일수록 조금 앞과 위를 겨누세요.', '오른손 트리거로 쏩니다. 왼손을 총 앞에 받치면 흔들림이 줄고, 조준경은 눈에 가져가면 확대됩니다.', '화면 오른쪽을 끌어 겨누고 {@발사}로 쏩니다. {@조준}을 누르면 확대해서 겨누고, 다시 누르면 풉니다.'],
      ['guns', '무기 바꾸기', () => '{slot1}~{slot4}로 고르고 {swap}나 휠로 차례로 바꿉니다. {reload}로 재장전합니다.' + (has('mode') ? ' {mode}로 단발과 연발을 바꿉니다.' : ''), '{%reload}로 재장전하고 {%swap}로 무기를 바꿉니다. {%swap}를 누르고 있으면 무기와 물품을 고르는 바퀴가 뜹니다.', '오른쪽 아래의 무기 칸을 누르면 그 무기를 듭니다. {@장전}으로 재장전합니다.', null, '{swap}를 누를 때마다 다음 무기로 바뀝니다. {reload}로 재장전하고 {mode}로 단발과 연발을 바꿉니다.'],
      ['nade', '던지기', '{throw}를 누르고 있으면 날아갈 길이 보이고, 놓으면 던집니다. {throwNext}로 다른 투척물을 고릅니다.', '가슴께에서 왼손 그립을 쥐면 수류탄을 꺼냅니다. 팔을 휘두르며 놓으세요.', '{@투척}을 누르고 있으면 날아갈 길이 보이고, 놓으면 던집니다. {@종류}로 다른 투척물을 고릅니다.'],
      ['armor', '방탄모와 조끼', '방탄모는 머리, 조끼는 몸통에 맞은 피해를 막아 줍니다. 막을수록 닳다가 부서집니다. 팔다리는 막아 주지 못합니다.'],
      ['hear', '소리로 알아채기', '발소리와 총소리에는 방향이 있습니다. 소리를 듣기 어려우면 설정의 ‘소리’에서 소리 고리를 켜세요. 화면 가운데 둘레에 발자국, 겨눔 표시, 바퀴, 불꽃 그림이 소리 나는 쪽에 뜹니다.', '발소리와 총소리에는 방향이 있습니다. 소리 고리를 켜면 가슴 앞의 작은 판에 소리 나는 쪽이 그림으로 뜹니다.'],
      ['marks', '맞았는지 읽기', '조준점에 가는 X가 뜨면 몸, 굵은 X와 점은 머리, 고리를 두른 X는 처치입니다.', '맞히면 손에 떨림이 옵니다. 머리는 더 길고 셉니다.']]],
    ['heal', '회복', [
      ['heal', '회복 물품 세 가지', '붕대는 빠르지만 체력 75까지만, 구급상자는 느리지만 가득 채웁니다. 물약은 활력을 올립니다. {heal}를 누르면 지금 알맞은 것을 씁니다.', '{%heal}를 누르면 지금 알맞은 물품을 씁니다.', '{@치료}를 짧게 누르면 지금 알맞은 물품을 쓰고, 누르고 있으면 물품을 골라 씁니다.'],
      ['low', '치료는 숨어서', '쓰는 동안 쏘거나 달리면 끊깁니다. {med} 구급상자, {bandage} 붕대, {drink} 물약으로 골라 쓸 수도 있습니다. {heal}를 다시 누르면 그만둡니다.', '쓰는 동안 쏘거나 달리면 끊깁니다. 엄폐물 뒤에서 쓰세요.', '쓰는 동안 쏘거나 달리면 끊깁니다. {@치료} 단추를 누르고 있으면 물품을 골라 쓸 수 있습니다.', null, '쓰는 동안 쏘거나 달리면 끊깁니다. {heal}를 다시 누르면 그만둡니다.'],
      ['loot', '배낭 정리', '{bag}로 배낭을 열어 부착물을 달고, 필요 없는 물자를 버립니다.', '부착물은 주우면 맞는 총에 저절로 붙습니다.', '{@배낭} 단추로 열어 부착물을 달고, 필요 없는 물자를 버립니다. 부착물은 주우면 맞는 총에 저절로 붙습니다.']]],
    ['squad', '분대', [
      ['ping', '핑으로 알리기', '{ping}를 누르면 보고 있는 곳을 분대에 알립니다. 적을 보고 누르면 분대원이 함께 노립니다.', '{%y}를 짧게 누르면 총이 가리키는 곳에 핑을 찍습니다. 적을 가리키고 누르면 분대원이 함께 노립니다.', '{@핑}을 짧게 누르면 보고 있는 곳을 분대에 알립니다. 적을 보고 누르면 분대원이 함께 노립니다.'],
      ['revive', '기절과 일으키기', '분대전에서는 체력이 바닥나면 먼저 기절합니다. 곁에서 {use}를 누르고 있으면 일으켜 세웁니다. 그대로 두면 끝내 쓰러집니다.', '쓰러진 분대원 곁에서 지도 든 손 그립을 쥐고 있으면 일으켜 세웁니다.', '곁에서 {@사용} 단추를 누르고 있으면 일으켜 세웁니다. 내가 기절하면 분대원 봇이 와서 일으켜 줍니다.'],
      ['fire', '봉화로 동료 부르기', '끝내 쓰러진 분대원은 봉화로 다시 부를 수 있습니다. 섬 곳곳의 봉화대에서 {use}를 6초 동안 누르고 있으면 한 명이 하늘에서 돌아옵니다. 분대마다 한 판에 한 번이고, 연기는 모두에게 보입니다.', '끝내 쓰러진 분대원은 봉화대에서 지도 든 손 그립을 6초 동안 쥐고 있으면 하늘에서 돌아옵니다. 분대마다 한 판에 한 번입니다.', '끝내 쓰러진 분대원은 봉화대에서 {@사용} 단추를 6초 동안 누르고 있으면 하늘에서 돌아옵니다. 분대마다 한 판에 한 번이고, 연기는 모두에게 보입니다.'],
      ['talk', '말판으로 지시하기', '{ping}를 누르고 있으면 말판이 뜹니다. 적이 있다, 저기를 공격, 따라와, 여기를 지켜, 도와줘 같은 말을 고르면 분대원 봇이 그대로 움직입니다.', '{%y}를 누르고 있으면 말판이 뜹니다. 그 손의 스틱을 밀어 고르고 놓으면 분대원 봇이 그대로 움직입니다.', '{@핑}을 누르고 있으면 말판이 뜹니다. 적이 있다, 따라와, 도와줘 같은 말을 고르면 분대원 봇이 그대로 움직입니다.'],
      ['drop', '재기전', '재기전에서는 쓰러져도 분대원이 한 명이라도 서 있으면 잠시 뒤 하늘에서 다시 내려옵니다. 폭풍이 세 번 좁혀 올 때까지만 돌아올 수 있습니다. 경기 방식은 출격 화면에서 고릅니다.'],
      ['last', '함께 움직이기', '분대원 봇은 나를 따라다니며 엄호합니다. 내가 쓰러져도 분대가 남아 있으면 경기는 이어지고, 관전하며 기다릴 수 있습니다.']]],
    ['storm', '폭풍과 섬', [
      ['storm', '재 폭풍', '폭풍 속에서는 체력이 계속 줄고 방탄도 소용없습니다. 좁아질수록 더 아픕니다. 위쪽 가운데 막대에 남은 시간과 거리가 나옵니다.', '폭풍 속에서는 체력이 계속 줄어듭니다. 손목 지도에서 점선 원을 확인하세요.'],
      ['map', '지도와 깃발', '{map} 지도를 열고 가고 싶은 곳을 누르면 깃발이 섭니다. 나침반과 풍경 속에도 깃발과 거리가 나옵니다. {mapWide}와 {mapNear}로 미니맵을 넓히고 좁힙니다.', '손목 지도를 짚으면 깃발이 섭니다. 나침반과 풍경 속에도 거리가 나옵니다.', '{@지도}를 열고 가고 싶은 곳을 누르면 깃발이 섭니다. 나침반과 풍경 속에도 깃발과 거리가 나옵니다.', null, '{map} 지도를 열면 다음 원과 화산탄이 보입니다. 표식은 {ping}로 찍습니다. 보는 곳에 서고, 나침반에도 거리가 나옵니다.'],
      ['rocks', '화산탄', '지도에 빗금 친 원이 뜨면 곧 바위가 쏟아집니다. 원 밖으로 나가거나 지붕 밑으로 들어가세요.'],
      ['crate', '보급 상자', '수송기가 떨어뜨린 상자에는 좋은 물자가 들어 있습니다. 지도에 낙하산 모양으로 보이고, 가까이 가면 열립니다.']]]
  ];
  const SIGNS = [['<circle cx="10" cy="10" r="6.5" class="lg-mate"/>', '분대원'], ['<path d="M7.4 2h5.200v5.400H18v5.200h-5.400V18H7.400v-5.400H2V7.400h5.400z" class="lg-down"/>', '기절한 분대원. 곁에서 일으켜 세웁니다'], ['<path d="M2.5 4h15L10 17.500z" class="lg-foe"/>', '분대원이 본 적'], ['<path d="M10 2l8.5 15.500h-17z" class="lg-foe"/><path d="M10 7.500v5M10 15v.4" class="lg-bang"/>', '적 핑'],
    ['<path d="M10 1.500l7 8.5-7 8.5-7-8.500z" class="lg-go"/>', '이리로 핑'], ['<circle cx="10" cy="10" r="6" class="lg-ring0"/><circle cx="10" cy="10" r="6" class="lg-ring"/>', '나침반의 안전 구역 쪽. 지도에서는 점선 원'], ['<path d="M3 9h3v8H3zM8.5 4h3v13h-3zM14 9h3v8h-3z" class="lg-foe"/>', '총소리가 난 쪽. 지도에서는 퍼지는 고리'], ['<circle cx="10" cy="10" r="7.6" fill="#ffd23f"/><path d="M10 5.600v5.200M10 13.900v.4" class="lg-bang"/>', '가까이 떨어진 수류탄. 화면 가장자리의 끊어진 호가 그쪽을 가리킵니다'],
    ['<rect x="2" y="2" width="16" height="16" class="lg-storm"/><path d="M2 10l8-8M2 18L18 2M10 18l8-8" class="lg-hatch"/>', '지도에서 빗금 친 곳은 폭풍'], ['<circle cx="10" cy="10" r="7.5" class="lg-storm"/><path d="M4 6l10 10M7 3.500l9.5 9.500M3 11l6 6" class="lg-hatch"/>', '반대로 기운 빗금 원은 화산탄 낙하 구역'], ['<path d="M9 2h2v16H9z" fill="#14222b"/>', '가늘고 높은 빛기둥은 무기, 낮은 것은 탄약과 투척물'], ['<path d="M6 5h8v13H6z" fill="#14222b"/>', '굵은 빛기둥은 구급상자와 방탄구']];
  /* 표에서 만든다: 같은 단추를 쓰는 동작은 한 줄로 모은다 */
  const strip = (n) => n.replace(/ ?\(누르고 있[^)]*\)/, '');
  function byDev(dv) {
    const L = [], at = {}, WALK = { fwd: 1, back: 1, left: 1, right: 1 };
    for (const a of G.KEYLIST) { const n = dv === 3 ? G.padCodeName(G.padCode(a.id)) : dv === 1 ? a.vr : a.touch.replace(/^@/, ''); if (!n || (dv === 3 && !WALK[a.id] && !G.padCan(a.id))) continue; const t = WALK[a.id] ? '움직이기' : strip(a.name); if (at[n]) { if (at[n][1].indexOf(t) < 0) at[n][1].push(t); } else L.push((at[n] = [n, [t], a.touch])); }
    return L.map((r) => [r[0], r[1].join(', '), r[2]]);
  }
  G.touchRows = () => [['오른쪽 끌기', '둘러보기']].concat(byDev(2));
  const VRMORE = [['오른손 스틱', '돌기'], ['{%%jet}', '추진 배낭(누르고 있기)'], ['두 팔 벌리기', '활강, 기울이면 선회'], ['{%%gas} / {%%brake}', '운전할 때 가속 / 제동과 후진'], ['{%%handbrake}', '운전할 때 손브레이크'], ['{%%leave}', '차에서 내리기']];

  let dev = COARSE && !G.isQuest ? 2 : G.isQuest ? 1 : 0, cur = 'first', host, ask = '';
  const NAV = T.map((t) => [t[0], t[1]]).concat([['keys', '조작 한눈에'], ['signs', '표식 읽기'], ['quest', '퀘스트에서 열기']]);
  function table(p, rows, dv) { const d = mk('dl', 'klist', p); for (const r of rows) { const v = mk('div', '', d), a = mk('dt', '', v); if (r[2]) G.keyText(a, r[0], dv); else a.textContent = r[0]; G.keyText(mk('dd', '', v), r[1], dv); } }
  /* 조작표: 도움말과 일시 정지 메뉴가 같은 것을 쓴다. d 0 키보드와 마우스(게임패드 칸도 나란히), 1 VR, 2 터치, 3 게임패드 */
  G.helpKeys = function (p, d) {
    if (d === undefined) d = G.inVR ? 1 : COARSE ? 2 : 0;
    if (d === 1) { table(p, byDev(1).concat(VRMORE).map((r) => [r[0], r[1], 1])); return; }
    if (d === 2) { table(p, G.touchRows().map((r) => [/끌기|누르기|길게|칸/.test(r[0]) ? r[0] : '{@' + r[0] + '}', r[1], 1])); return; }
    if (d === 3) { table(p, G.PADFIXED.slice(1).concat(byDev(3)).map((r) => [r[0], r[1]])); mk('p', 'fine', p, '단추는 설정의 ‘게임패드’에서 바꿀 수 있습니다.'); return; }
    const gs = {}, w = mk('div', 'kgroups', p);
    for (const a of G.KEYLIST) (gs[a.group] = gs[a.group] || []).push(a);
    for (const k in gs) {
      const s = mk('section', '', w), h = mk('div', 'khead', s); mk('h3', '', h, k); mk('span', '', h, '게임패드');
      const l = mk('dl', 'klist k3', s);
      for (const a of gs[k]) { const v = mk('div', '', l); G.keyText(mk('dt', '', v), '{' + a.id + '}', 0); mk('dd', '', v, a.name); mk('dd', 'kpad', v, G.padCan(a.id) || a.pad === 'L' ? G.padShort(G.padCode(a.id)) || '–' : '–'); }
    }
    mk('p', 'fine', p, '단추는 설정의 ‘키보드·마우스’와 ‘게임패드’에서 바꿀 수 있고, 바꾸면 여기에도 바로 나옵니다. Esc나 P를 누르면 잠깐 멈춥니다.');
  };
  /* 카드 한 장. dv는 기기, c는 [그림, 제목, PC 글, VR 글, 터치 글, 있어야 하는 것, 패드 글(없으면 PC 글)] */
  function cardOf(l, c) {
    const li = mk('li', '', l), t = (dev === 1 ? c[3] : dev === 2 ? c[4] : dev === 3 ? c[6] : '') || c[2];
    li.innerHTML = G.helpArt(c[0]); mk('h3', '', li, c[1]); G.keyText(mk('p', '', li), typeof t === 'function' ? t() : t, dev === 3 ? 3 : 0);
  }
  /* ---- 상황으로 찾기 ---- 자주 겪는 일마다 읽을 카드를 정해 두고, 적은 말은 제목·글·덧붙인 말에서 찾는다 */
  const CASES = [['맞고 있다', ['치료는 숨어서', '몸 낮추기', '소리로 알아채기']], ['체력이 적다', ['회복 물품 세 가지', '치료는 숨어서']], ['총알이 없다', ['물자를 줍는다', '무기 바꾸기', '보급 상자']], ['폭풍이 온다', ['재 폭풍', '원 안으로 옮긴다', '차']], ['동료가 쓰러졌다', ['기절과 일으키기', '봉화로 동료 부르기']], ['내가 기절했다', ['기절과 일으키기', '말판으로 지시하기']],
    ['적이 안 보인다', ['소리로 알아채기', '핑으로 알리기', '조준과 발사']], ['멀리 가야 한다', ['차', '줄 타기', '추진 배낭과 활강', '지도와 깃발']], ['못 올라가겠다', ['넘고 오르기', '추진 배낭과 활강']], ['지도에 이상한 원이 있다', ['화산탄', '원 안으로 옮긴다', '보급 상자']]];
  const MORE = { '물자를 줍는다': '총 무기 탄약 총알 파밍 줍기 아이템', '재 폭풍': '자기장 구역 데미지 줄어', '차': '자동차 운전 탈것 트럭', '넘고 오르기': '담 벽 점프 창문 올라 파쿠르', '회복 물품 세 가지': '힐 치료 체력 피 붕대 구급상자', '치료는 숨어서': '힐 체력 피 다쳤', '방탄모와 조끼': '방어구 아머 헬멧', '무기 바꾸기': '총 탄약 장전 총알', '조준과 발사': '총 에임 쏘기 헤드샷', '핑으로 알리기': '표시 마커', '기절과 일으키기': '부활 살리기 다운', '봉화로 동료 부르기': '부활 살리기 죽은', '지도와 깃발': '마커 표시 길 목적지', '소리로 알아채기': '발소리 청각 안 들려 소리 고리' };
  const every = () => { const L = []; for (const t of T) for (const c of t[2]) if (!c[5] || c[5]()) L.push([c, t[1]]); return L; };
  const plain = (t) => (typeof t === 'function' ? t() : t || '').replace(/\{%?(\w+)\}/g, (m, a) => key(a, 0)).replace(/\{@([^}]+)\}/g, '$1');
  function results(p) {
    const q = ask.trim(), cs = CASES.find((c) => c[0] === q), w = q.toLowerCase().split(/\s+/).filter(Boolean), A = every();
    const hit = cs ? cs[1].map((n) => A.find((x) => x[0][1] === n)).filter(Boolean) : A.map((x) => { const c = x[0], ti = (c[1] + ' ' + (MORE[c[1]] || '')).toLowerCase(), tx = plain(c[2]).toLowerCase(); let s = 0; for (const k of w) { const a = ti.indexOf(k) >= 0 ? 3 : tx.indexOf(k) >= 0 ? 1 : 0; if (!a) return null; s += a; } return [c, x[1], s]; }).filter(Boolean).sort((a, b) => b[2] - a[2]).slice(0, 9);
    mk('h3', 'hres', p, '‘' + q + '’' + (hit.length ? '에 도움이 되는 것' : '에 맞는 카드를 찾지 못했습니다. 아래 상황에서 고르거나 다른 말로 적어 보세요.'));
    if (hit.length) { const l = mk('ul', 'cards', p); for (const h of hit) cardOf(l, h[0]); }
    const ks = cs ? [] : G.KEYLIST.filter((a) => w.length && w.every((k) => (a.name + ' ' + key(a.id, 0)).toLowerCase().indexOf(k) >= 0));
    if (ks.length) { mk('h3', '', p, '단추'); table(p, ks.map((a) => ['{' + a.id + '}', a.name, 1]), dev === 3 ? 3 : 0); }
  }
  function cases(p) { const d = mk('div', 'hcase', p); d.setAttribute('role', 'group'); d.setAttribute('aria-label', '자주 겪는 상황'); for (const c of CASES) { const b = mk('button', '', d, c[0]); b.type = 'button'; b.setAttribute('aria-pressed', String(ask === c[0])); b.addEventListener('click', () => { find(ask === c[0] ? '' : c[0], true); }); } }
  let find = () => {};
  function page(p) {
    p.textContent = '';
    const g = T.find((t) => t[0] === cur);
    if (g || cur === 'keys' || ask) {
      const s = mk('div', 'seg devseg', p); s.setAttribute('role', 'group'); s.setAttribute('aria-label', '기기');
      [[0, '키보드'], [3, '게임패드'], [2, '터치'], [1, 'VR']].forEach((n, i) => { const b = mk('button', '', s, n[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(n[0] === dev)); b.addEventListener('click', () => { dev = n[0]; page(p); p.querySelectorAll('.devseg button')[i].focus({ preventScroll: true }); }); });
    }
    if (ask) { results(p); cases(p); return; }
    if (g) {
      const l = mk(g[3] ? 'ol' : 'ul', 'cards' + (g[3] ? ' steps' : ''), p);
      for (const c of g[2]) if (!c[5] || c[5]()) cardOf(l, c);
      if (cur === 'first') { mk('h3', 'hres', p, '지금 이런 상황인가요?'); cases(p); }
    } else if (cur === 'keys') {
      G.helpKeys(p, dev);
    } else if (cur === 'signs') {
      mk('p', 'lede', p, '표식은 색이 아니라 모양과 무늬로 구분합니다.');
      const ul = mk('ul', 'signs', p); for (const s of SIGNS) { const li = mk('li', '', ul); li.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true">' + s[0] + '</svg>'; mk('span', '', li, s[1]); }
    } else {
      const ol = mk('ol', 'quest', p);
      ['PC와 헤드셋을 같은 Wi-Fi에 연결합니다.', ['처음 한 번만, PC의 게임 폴더에서 ', 'python dev/make_cert.py', '로 인증서를 만듭니다.'], ['같은 폴더에서 ', 'python dev/serve.py', '를 실행합니다. 방화벽 창이 뜨면 개인 네트워크를 허용하세요.'], ['퀘스트 브라우저 주소창에 PC 화면에 나온 ', 'https://…:8443/', ' 주소를 입력합니다.'], '인증서 경고에서 고급, 계속 진행을 차례로 누른 뒤 VR로 시작을 누릅니다.', '같은 주소로 들어온 사람들은 출격 대기실에 모입니다(최대 64명). 지휘자가 고른 방식으로 함께 뛰어내립니다.']
        .forEach((t) => { const li = mk('li', '', ol); if (Array.isArray(t)) { li.appendChild(document.createTextNode(t[0])); mk('code', '', li, t[1]); li.appendChild(document.createTextNode(t[2])); } else li.textContent = t; });
      mk('p', 'fine', p, 'VR에서는 서서 하고, 둘레 1 m는 비워 두세요.');
      mk('p', 'fine', p, '등장인물의 얼굴은 그림 AI로 만든 가상의 어른들입니다. 실제 사람이 아닙니다.');
    }
  }
  function build() {
    host = $('paneHelp'); host.textContent = ''; host.classList.add('optwrap');
    const nav = mk('div', 'opt-nav', host), body = mk('div', 'opt-body', host), fd = mk('div', 'hfind', body), p = mk('div', 'opt-page helppage', body), tabs = [], inp = mk('input', '', fd);
    inp.type = 'search'; inp.placeholder = '무엇이 궁금한가요? 예: 탄약, 폭풍, 차'; inp.setAttribute('aria-label', '도움말에서 찾기'); inp.value = ask;
    find = (q, put) => { ask = q; if (put) inp.value = q; page(p); body.scrollTop = 0; tabs.forEach((t, i) => t.setAttribute('aria-selected', String(!ask && NAV[i][0] === cur))); };
    inp.addEventListener('input', () => find(inp.value));
    nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-orientation', 'vertical'); nav.setAttribute('aria-label', '도움말 갈래'); p.setAttribute('role', 'tabpanel'); p.id = 'helpPage';
    const open = (k) => { cur = k; if (ask) { ask = ''; inp.value = ''; } tabs.forEach((t, i) => { const on = NAV[i][0] === k; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on) p.setAttribute('aria-labelledby', t.id); }); page(p); body.scrollTop = 0; };
    for (const n of NAV) { const b = mk('button', '', nav, n[1]); b.type = 'button'; b.id = 'ht-' + n[0]; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'helpPage'); b.addEventListener('click', () => open(n[0])); tabs.push(b); }
    if (ask) find(ask); else open(cur);
  }
  let done = false;
  G.on('lobbytab', (t) => { if (t === 'Help' && !done) { done = true; build(); } });
  G.onOpt((k) => { if (k === 'vrPad' || k === 'lefty') setTimeout(() => G.emit('keys'), 0); });      // VR 배치나 손을 바꾸면 VR 조작표도
  G.on('keys', () => { done = false; if (host && !host.hidden && host.childElementCount) { done = true; build(); } });
})();
