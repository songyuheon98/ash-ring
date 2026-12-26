/* 잿빛 고리 · coach — 처음 겪는 순간에 나오는 안내: 강하, 착지, 첫 총, 방탄, 폭풍, 화산탄, 치료, 기절, 봉화, 차. 그 동작을 해내면 '알았습니다'로 바뀌며 물러나고 다시 나오지 않는다. 못 해냈으면 나중에 다시 나오되 모두 세 번까지다.
   익힌 안내는 G.profile.hints에 1로, 보여 준 횟수는 'n_이름'으로 적어 둔다(설정에서 끄거나 처음부터 다시 볼 수 있다) */
(function () {
  'use strict';
  const G = window.G, P = G.player, PR = G.profile, LONG = 9;
  let box, q = [], cur = null, t = 0, gap = 0, acc = 0, putT = 0, landed = false, storm = false, rocks = false, busy = -99, shots = 0, good = 0, told = {}, base = {};
  const COARSE = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
  /* 가장 가까운 봉화대까지: '남동쪽 320 m(까치골)' */
  function fire() {
    let f = null, d = 1e9;
    for (const b of G.beacons || []) { const l = Math.hypot(b.x - P.hx, b.z - P.hz); if (l < d) { d = l; f = b; } }
    return f ? ' 가장 가까운 봉화대는 ' + ['북', '북동', '동', '남동', '남', '남서', '서', '북서'][Math.round((Math.atan2(f.x - P.hx, P.hz - f.z) / Math.PI) * 4 + 8) % 8] + '쪽 ' + Math.round(d / 10) * 10 + ' m(' + f.name + ')입니다.' : '';
  }
  /* 해냈는가: 안내가 떠 있는 동안 살핀다. base는 안내가 뜬 순간의 값. 여기 없는 안내는 끝까지 떠 있었으면 익힌 것으로 친다 */
  const have = () => P.weapons.length * 100 + P.ammo + (P.meds + P.bandages + P.drinks + P.nades) * 7 + (P.vestLv + P.helmLv) * 50;
  const DONE = {
    fly: () => !P.deploy && !P.air, land: () => have() !== base.have, gun: () => shots > 2, heal: () => P.healT > 0, storm: () => G.bigMap || Math.hypot(P.hx - G.zone.ncx, P.hz - G.zone.ncz) < G.zone.nr, armor: () => G.invOpen, mate: () => G.sq.revT > 0, nade: () => P.nades < base.nades,
    car: () => !!P.vehicle, drive: () => !P.vehicle || Math.abs(P.vehicle.speed || 0) > 7, talk: () => (G.sq.pinged || 0) > base.pinged, rocks: () => !rocks
  };
  const URGENT = { down: 1, heal: 1, rocks: 1, storm: 1, fly: 1 };      // 싸우는 동안에는 이것만
  /* [id, 그림, 제목, PC 글, VR 글, 지금인가, 터치 글(없으면 PC 글), 패드 글(없으면 PC 글)]. 앞에 적은 것일수록 급하다. {동작}은 지금 단추, {@이름}은 화면 단추 */
  const LIST = [
    ['down', 'revive', '기절했습니다', '분대원이 와서 일으켜 줍니다. 그동안 엄폐물 뒤로 기어가세요.', '분대원이 와서 일으켜 줍니다. 엄폐물 뒤로 기어가세요', () => P.down],
    ['fly', 'drop', '내려가는 중입니다', '보는 쪽으로 날아갑니다. {fwd}를 누르면 빨라지고 {back}를 누르면 느려집니다. 물자가 많은 큰 마을에는 상대도 많습니다.', '보는 쪽으로 날아갑니다. 두 팔을 벌리면 활강합니다', () => !!P.deploy || (!!P.glide && !landed), '보는 쪽으로 날아갑니다. 화면 왼쪽을 위로 끌면 빨라지고 아래로 끌면 느려집니다.', '보는 쪽으로 날아갑니다. {fwd}을 밀면 빨라지고 당기면 느려집니다. 물자가 많은 큰 마을에는 상대도 많습니다.'],
    ['heal', 'heal', '다쳤습니다', '숨은 다음 {heal}를 누르면 알맞은 회복 물품을 씁니다. 쓰는 동안 달리거나 쏘면 끊깁니다.', '숨은 다음 {%heal}를 누르면 회복 물품을 씁니다', () => P.hp < 62 && !P.down && P.hurtT <= 0 && P.healT <= 0 && P.meds + (P.bandages || 0) > 0,
      '숨은 다음 {@치료} 단추를 누르면 알맞은 회복 물품을 씁니다. 쓰는 동안 달리거나 쏘면 끊깁니다.'],
    ['rocks', 'rocks', '화산탄이 떨어집니다', '{map} 지도의 빗금 친 원 밖으로 나가거나 지붕 밑으로 들어가세요.', '지도의 빗금 친 원 밖으로 나가거나 지붕 밑으로 들어가세요', () => rocks, '{@지도} 단추로 지도를 열고, 빗금 친 원 밖으로 나가거나 지붕 밑으로 들어가세요.'],
    ['storm', 'storm', '폭풍이 좁혀 옵니다', '{map} 지도에서 점선 원을 확인하고 그 안으로 옮기세요. 폭풍 속에서는 방탄도 소용없습니다.', '손목 지도의 점선 원 안으로 옮기세요. 폭풍 속에서는 체력이 줄어듭니다', () => storm, '{@지도} 단추로 지도를 열어 점선 원을 확인하고 그 안으로 옮기세요. 폭풍 속에서는 방탄도 소용없습니다.'],
    ['land', 'loot', '물자를 찾으세요', '집과 상자 곁의 물자는 가까이 가면 저절로 줍습니다. 빛기둥이 가늘고 높으면 총입니다.', '물자는 가까이 가면 저절로 줍습니다. 가늘고 높은 빛기둥이 총입니다', () => landed],
    ['gun', 'aim', '총을 얻었습니다', '{aim}으로 겨누고 {fire}으로 쏩니다. {reload}로 재장전하고 {swap}로 무기를 바꿉니다.', '{%reload}로 재장전, {%swap}로 무기를 바꿉니다. 왼손을 총 앞에 받치면 안정됩니다', () => landed && P.weapons.some((w) => G.WEAPONS[w] && (G.WEAPONS[w].slot || 'long') === 'long'),
      '{@조준}으로 겨누고 {@발사}로 쏩니다. {@장전}으로 재장전하고, 아래 무기 칸을 누르면 무기가 바뀝니다.'],
    ['armor', 'armor', '방탄구를 입었습니다', '조끼는 몸통, 방탄모는 머리를 막아 줍니다. 막을수록 닳습니다. {bag} 배낭에서 남은 정도를 볼 수 있습니다.', '조끼는 몸통, 방탄모는 머리를 막아 줍니다. 막을수록 닳습니다', () => landed && (P.vestLv > 0 || P.helmLv > 0), '조끼는 몸통, 방탄모는 머리를 막아 줍니다. 막을수록 닳습니다. {@배낭} 단추로 남은 정도를 볼 수 있습니다.'],
    ['mate', 'revive', '분대원이 쓰러졌습니다', '곁에서 {use}를 누르고 있으면 일으켜 세웁니다. 둘레에 적이 있는지 먼저 살피세요.', '곁에서 지도 든 손 그립을 쥐고 있으면 일으켜 세웁니다', () => G.sq.on && !P.down && G.sqMates().some((m) => m.alive && m.down),
      '곁에서 {@사용} 단추를 누르고 있으면 일으켜 세웁니다. 둘레에 적이 있는지 먼저 살피세요.'],
    ['fire', 'fire', '봉화로 부를 수 있습니다', () => '끝내 쓰러진 분대원도 봉화대에서 {use}를 6초 동안 누르고 있으면 하늘에서 돌아옵니다. 한 판에 한 번입니다.' + fire(), '봉화대에서 지도 든 손 그립을 6초 동안 쥐고 있으면 쓰러진 분대원이 돌아옵니다',
      () => G.sq.on && !P.down && !!G.canCall && G.canCall(P.team) && G.sqMates().some((m) => !m.alive && !(G.backIn && G.backIn(m) > 0)), () => '끝내 쓰러진 분대원도 봉화대에서 {@사용} 단추를 6초 동안 누르고 있으면 하늘에서 돌아옵니다. 한 판에 한 번입니다.' + fire()],
    ['nade', 'nade', '던질 것이 있습니다', '{throw}를 누르고 있으면 날아갈 길이 보이고, 놓으면 던집니다. 숨은 상대를 끌어낼 때 좋습니다.', '가슴께에서 왼손 그립으로 수류탄을 꺼내 팔을 휘두르며 놓습니다', () => landed && P.nades > 1, '{@투척} 단추를 누르고 있으면 날아갈 길이 보이고, 놓으면 던집니다. {@종류} 단추로 다른 투척물을 고릅니다.'],
    ['car', 'car', '차가 있습니다', '곁에서 {vehicle}를 누르면 탑니다. 엔진 소리는 멀리까지 들립니다.', '차 곁에서 총 든 손 스틱을 누르면 탑니다', () => landed && !P.vehicle && (G.vehicles || []).some((v) => !v.driver && (v.x - P.hx) * (v.x - P.hx) + (v.z - P.hz) * (v.z - P.hz) < 49), '곁에 서면 {@사용} 단추가 {@차}로 바뀝니다. 눌러서 타고 내립니다. 엔진 소리는 멀리까지 들립니다.'],
    ['drive', 'car', '운전하기', '{fwd}{back}로 달리고 서며 {left}{right}로 꺾습니다. 빨리 달리다 부딪히면 다칩니다. {vehicle}를 누르면 내립니다.', '왼손 스틱으로 달리고 꺾습니다. 총 든 손 스틱을 누르면 내립니다', () => !!P.vehicle && P.vehicle.driver === P, '화면 왼쪽을 위아래로 끌어 달리고 좌우로 꺾습니다. {@차}를 누르면 내립니다.', '{fwd}을 위아래로 밀어 달리고 좌우로 밀어 꺾습니다. 빨리 달리다 부딪히면 다칩니다. {vehicle}를 누르면 내립니다.'],
    ['talk', 'ping', '분대에 말하기', '{ping}를 짧게 누르면 보는 곳에 표식을 찍고, 누르고 있으면 ‘따라와’, ‘저기를 공격’ 같은 말을 고릅니다. 분대원 봇이 그대로 움직입니다.', '{%y}를 짧게 누르면 총이 가리키는 곳에 핑, 누르고 있으면 말판이 뜹니다', () => landed && G.sq.on && G.matchT > 90 && !P.down && G.sqMates().some((m) => m.alive),
      '{@핑} 단추를 짧게 누르면 보는 곳에 표식을 찍고, 누르고 있으면 분대에 할 말을 고릅니다. 분대원 봇이 그대로 움직입니다.']
  ];
  function make() {
    if (box) return;
    box = document.createElement('div'); box.id = 'coach'; box.hidden = true; box.setAttribute('role', 'status');
    document.getElementById('hud').appendChild(box);
  }
  function show(c) {
    const n = 'n_' + c[0];
    cur = c; t = LONG; good = 0; told[c[0]] = 1; PR.hints[n] = (PR.hints[n] || 0) + 1; shots = 0; base = { have: have(), nades: P.nades, pinged: G.sq.pinged || 0 };
    if (G.inVR) { PR.hints[c[0]] = 1; if (G.vrToast) G.vrToast(c[4].replace(/\{%(\w+)\}/g, (m, a) => G.padName(a)), 'zone'); t = 4; return; }
    make();
    box.innerHTML = G.helpArt ? G.helpArt(c[1]) : '';
    const d = document.createElement('div'), b = document.createElement('b'), p = document.createElement('p');
    b.textContent = c[2]; d.appendChild(b); d.appendChild(p); box.appendChild(d); write();
    if (PR.hints[n] === 1 && Object.keys(PR.hints).length < 3) { const e = document.createElement('small'); e.textContent = '이런 안내는 설정의 ‘경기와 안내’에서 끌 수 있습니다.'; d.appendChild(e); }
    box.hidden = false; box.classList.remove('bye', 'ok'); place();
  }
  /* 글: 단추를 바꾸거나 패드를 잡으면 떠 있는 안내도 그 자리에서 고쳐 적는다 */
  function write() {
    const p = box && cur && box.querySelector('p'); if (!p || good) return;
    let s = (G.padOn && cur[7]) || (COARSE && !G.padOn && cur[6]) || cur[3]; if (typeof s === 'function') s = s();
    p.textContent = ''; if (G.keyText) G.keyText(p, s); else p.textContent = s;
  }
  G.on('keys', write);
  /* 자리: 분대 목록을 가리지 않게 그 아래로, 아래가 좁으면 목록 오른쪽으로. 목록의 높이와 글자 크기는 안내가 떠 있는 동안에도 바뀌므로 0.25초마다 다시 잰다 */
  function place() {
    const S = box.style, Q = document.getElementById('squadList'), V = document.querySelector('#hud .vitals');
    S.top = S.left = '';
    putT = 0.25;
    const a = Q && !Q.hidden && Q.getBoundingClientRect(), r = box.getBoundingClientRect(), v = V && V.getBoundingClientRect();
    if (!a || !a.height || r.top >= a.bottom + 8 || r.left >= a.right || r.right <= a.left) return;
    if (a.bottom + 10 + r.height < (v && v.height ? v.top : window.innerHeight) - 6 || r.right > window.innerWidth - a.right) S.top = Math.round(a.bottom + 10) + 'px';
    else S.left = Math.round(a.right + 12) + 'px';
  }
  /* 해냈다: 제목 앞에 갈고리표를 달고 잠깐 뒤에 물러난다 */
  function learned() {
    good = 1; PR.hints[cur[0]] = 1; t = Math.min(t, 1.5);
    if (box) { box.classList.add('ok'); const b = box.querySelector('b'); if (b) b.textContent = '알았습니다 · ' + cur[2]; }
  }
  function clear() { cur = null; t = 0; if (box) box.hidden = true; }
  G.on('match', () => { clear(); landed = storm = rocks = false; gap = 3; told = {}; busy = -99; });
  G.on('fire', () => { shots++; busy = G.now; }); G.on('hurt', () => { busy = G.now; });
  G.onOpt((k, v) => { if (k === 'tips' && !v && cur) clear(); });
  G.on('title', () => { if (cur) clear(); G.saveProfile(); });
  G.on('over', clear);
  G.on('landed', () => { landed = true; });
  G.on('zone', (p, s) => { if (s === 'shrink') storm = true; else storm = false; });
  G.on('barrage', (e) => { rocks = !!(e.on && Math.hypot(e.x - P.hx, e.z - P.hz) < e.r + 90); });
  G.on('tick', (dt, now, state) => {
    if (state !== 'play') return;
    if (cur) { t -= dt; if (box && !box.hidden && (putT -= dt) <= 0) place(); if (box && !G.inVR && !good && t < LONG - 1.2 && DONE[cur[0]] && DONE[cur[0]]()) learned(); if (t <= 0.4 && box) box.classList.add('bye');
      if (t <= 0) { if (!good && !G.inVR && (!DONE[cur[0]] || PR.hints['n_' + cur[0]] >= 3)) PR.hints[cur[0]] = 1; clear(); gap = 5; } return; }
    if (gap > 0) { gap -= dt; return; }
    if ((acc += dt) < 0.25 || !P.alive || !G.opt.tips || G.bigMap || G.invOpen) return;
    acc = 0;
    if (!landed && !P.air && P.y < G.heightAt(P.hx, P.hz) + 40) landed = true;
    const calm = now - busy > 5 || now < busy;
    for (const c of LIST) if (!PR.hints[c[0]] && !told[c[0]] && (calm || URGENT[c[0]]) && c[5]()) { show(c); return; }
  });
  G.coachList = LIST;                                        // 시험용
})();
