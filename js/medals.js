/* 잿빛 고리 · medals — 훈장: 여러 판에 걸쳐 채우는 목표. 받으면 경험치를 주고, 훈장 이름을 칭호로 쓸 수 있다 */
(function () {
  'use strict';
  const G = window.G, PR = G.profile, st = PR.st;
  /* 훈장 그림(24×24, 선). 훈장의 바탕 모양이 갈래를 나타낸다: 싸움은 마름모, 생존은 고리, 섬은 육각, 분대는 방패(색 말고 모양으로 가려낸다) */
  const I = {
    ring: 'M12 6.500a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z', drop: 'M7.5 10c0-2.2 2-3.5 4.5-3.500s4.5 1.3 4.5 3.500zM7.5 10l4.5 7 4.5-7', crown: 'M7 15.500V9l2.7 2.600L12 7.500l2.3 4.100L17 9v6.500z', flame: 'M12 6.500c.6 2.4 3.5 3.6 3.5 6.900a3.5 3.5 0 0 1-7 0c0-1.7 1-2.5 1.5-3.7.8.5 1.2 1.2 1.3 2C12 10.3 12.3 8.5 12 6.500z',
    four: 'M10.2 7.400v0M13.8 7.400v0M6.800 9.600v0M17.200 9.600v0M10.200 10.200v5.800M13.800 10.200v5.800M6.800 12.400v3.600M17.200 12.400v3.600', aim: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 5.500v3M12 15.500v3M5.5 12h3M15.5 12h3', star: 'M12 6.500l1.6 3.5 3.9.4-2.9 2.6.8 3.8-3.4-2-3.4 2 .8-3.8-2.9-2.6 3.9-.4z', head: 'M8 12.500a4 4 0 0 1 8 0M8 12.500h9.500M8.5 12.500c0 3 1.3 4.5 3.5 4.500s3.5-1.5 3.5-4.5',
    peak: 'M6 16.500l4-8 2.2 4 1.5-2.5 4.3 6.500z', bomb: 'M11.5 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM13.5 9.2 15 7.300M15 7.300l1.8-.6M15 7.300l1 1.5', vest: 'M9.5 7 7.5 8v3.500l1 .8V17h7v-4.700l1-.8V8l-2-1c-.3 1.2-1.2 1.9-2.5 1.900S9.8 8.2 9.5 7zM12 11l-1.2 2h2.400L12 15.5', hand: 'M7 14.500l3-1 3.5.2c1 .2.8 1.6-.2 1.600H11M13.5 14l3-1.800c.9-.4 1.5.7.8 1.300L14 16.800H9.500L7 17.500M12 7v4M10 9h4',
    boot: 'M9 6.500h3.500v6l4 1.700c.8.4.9 1.3.9 2.300H9z', wheel: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 10.500a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 7v3.500M12 13.500V17M7 12h3.500M13.5 12H17', wing: 'M6 9.500c4-.8 5 1 6 3 1-2 2-3.8 6-3-.5 3.5-3 5-6 5s-5.5-1.5-6-5z', swirl: 'M12 12c.8-1 2.3-.2 2 1.2-.4 1.9-3.3 2-4.3.3-1.3-2.3.4-5.2 3.3-5 3.2.2 4.9 3.4 3.8 6.3',
    rock: 'M9 11.500l2.5-1.8 3 .8 1 3-2 2.700h-3.200L8.5 14zM14.5 8.500l2-2.500M12 8l1.2-2M16 10.500l1.8-1.7', cross: 'M10.5 7h3v3.500H17v3h-3.500V17h-3v-3.500H7v-3h3.500z', thread: 'M6.5 12h3l1.2-3.5 2 7L14 12h3.5', map: 'M7 9l3.3-1.5 3.4 1.500L17 7.500v7.500l-3.3 1.500L10.3 15 7 16.500zM10.3 7.500V15M13.7 9v7.5', gun: 'M6.5 10h11v2h-4l-.8 1.500h-2L10 16H7.700l1-4h-2.200z', box: 'M7 9.500l5-2 5 2v5.500l-5 2-5-2zM7 9.500l5 2 5-2M12 11.500V17',
    wall: 'M7 16.500v-5h10v5M7 14h10M10.3 11.500V14M13.7 14v2.500M9.5 9.5 12 7l2.5 2.5', check: 'M7.5 12.300l3 3 6-6.5', sun: 'M12 9.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 6v1.500M12 16.500V18M6 12h1.500M16.5 12H18M7.8 7.800l1 1M15.2 15.200l1 1M16.2 7.800l-1 1M8.8 15.200l-1 1', leaf: 'M8 16c0-5 3-8 8.5-8.500C16.5 13 13.5 16 8 16zM8 16l4.5-4.5'
  };
  G.medalIcon = (m) => '<svg viewBox="0 0 24 24" aria-hidden="true" class="md-ic">' + ({ fight: '<path class="md-base" d="M12 .8 23.2 12 12 23.2.8 12z"/>', live: '<circle class="md-base" cx="12" cy="12" r="10.8"/>', isle: '<path class="md-base" d="M12 .9l9.8 5.600v11L12 23.100l-9.8-5.600v-11z"/>', team: '<path class="md-base" d="M2.2 2.200h19.600v10.300c0 5.2-3.6 8.8-9.8 10.7-6.2-1.9-9.8-5.5-9.8-10.700z"/>' })[m.kind] + '<path class="md-art" d="' + I[m.ic] + '"/></svg>';
  const KIND = (G.MEDAL_KIND = { fight: '싸움', live: '생존', isle: '섬', team: '분대' });
  const guns = () => { let n = 0; for (const k in PR.guns) if (PR.guns[k][0] > 0 && G.WEAPONS[k]) n++; return n; };
  const M = (id, kind, ic, name, text, goal, xp, val, unit) => ({ id: id, kind: kind, ic: ic, name: name, text: text, goal: goal, xp: xp, val: val, unit: unit || '' });
  const LIST = (G.MEDALS = [
    M('step', 'live', 'drop', '첫 발자국', '경기 하나를 끝까지 치른다', 1, 100, () => st.games),
    M('fall10', 'live', 'drop', '열 번의 낙하', '경기 열 판을 치른다', 10, 200, () => st.games),
    M('fall50', 'live', 'drop', '섬이 부른다', '경기 쉰 판을 치른다', 50, 500, () => st.games),
    M('top10', 'live', 'ring', '좁아지는 고리', '5위 안(분대전은 2위 안)에 열 번 든다', 10, 250, () => st.top5),
    M('win1', 'live', 'crown', '재 위에 선 사람', '한 번 우승한다', 1, 300, () => st.wins),
    M('win10', 'live', 'crown', '열 개의 고리', '열 번 우승한다', 10, 800, () => st.wins),
    M('solo', 'live', 'flame', '홀로 남은 불씨', '개인전에서 우승한다', 1, 400, () => st.wins - st.sqWins),
    M('calm', 'live', 'leaf', '조용한 산책', '아무도 처치하지 않고 5위 안(분대전은 2위 안)에 든다', 1, 200, () => st.calm),
    M('storm', 'live', 'swirl', '재를 마시는 사람', '폭풍 속에서 모두 180초를 버틴다', 180, 250, () => st.storm, '초'),
    M('dodge', 'live', 'rock', '돌비를 걷다', '화산탄 구역에 들었다가 살아서 다섯 번 넘긴다', 5, 250, () => st.dodge),
    M('mend', 'live', 'cross', '반창고 부자', '회복 물품으로 체력 2,000을 채운다', 2000, 250, () => st.healed),
    M('kill10', 'fight', 'aim', '총구가 식을 새', '상대 열 명을 처치한다', 10, 150, () => st.kills),
    M('kill100', 'fight', 'aim', '백 번째 메아리', '상대 백 명을 처치한다', 100, 600, () => st.kills),
    M('five', 'fight', 'star', '한 판 다섯', '한 경기에서 다섯 명을 처치한다', 5, 300, () => st.best),
    M('ten', 'fight', 'star', '섬을 흔든 날', '한 경기에서 열 명을 처치한다', 10, 700, () => st.best),
    M('head25', 'fight', 'head', '모자를 벗겨 드립니다', '머리를 맞혀 스물다섯 명을 처치한다', 25, 350, () => st.heads),
    M('far', 'fight', 'peak', '능선 너머', '150 m 밖의 상대를 처치한다', 150, 350, () => st.longest, ' m'),
    M('guns', 'fight', 'gun', '다섯 자루의 벗', '서로 다른 총 다섯 가지로 처치한다', 5, 300, guns),
    M('nade', 'fight', 'bomb', '뜨거운 돌', '수류탄으로 피해 1,000을 준다', 1000, 300, () => st.nadeDmg),
    M('tailor', 'fight', 'vest', '조끼 재단사', '상대의 조끼와 방탄모를 스무 번 부순다', 20, 250, () => st.broke),
    M('thin', 'fight', 'thread', '실낱같은 숨', '체력이 15 밑일 때 상대를 처치한다', 1, 250, () => st.thin),
    M('map', 'isle', 'map', '재오름 측량사', '이름이 붙은 곳을 모두 밟아 본다', 0, 500, () => { let n = 0; for (const p of G.POI) if (PR.seen[p.id]) n++; return n; }),
    M('walk', 'isle', 'boot', '닳은 신발', '두 발로 모두 20 km를 걷는다', 20000, 300, () => st.walk, 'm'),
    M('drive', 'isle', 'wheel', '재길 운전수', '차로 모두 15 km를 달린다', 15000, 250, () => st.drive, 'm'),
    M('fly', 'isle', 'wing', '바람을 빌린 사람', '하늘에서 모두 10 km를 난다', 10000, 250, () => st.fly, 'm'),
    M('vault', 'isle', 'wall', '담 넘는 고양이', '담과 상자를 백 번 짚고 넘는다', 100, 200, () => st.vaults),
    M('crate', 'isle', 'box', '하늘에서 온 상자', '보급 상자를 열 개 연다', 10, 300, () => st.crates),
    M('hand', 'team', 'hand', '내민 손', '쓰러진 분대원을 열 번 일으켜 세운다', 10, 300, () => st.revives),
    M('trio', 'team', 'four', '함께 걸어 나오다', '편을 지어 싸우는 판에서 우승한다', 1, 350, () => st.sqWins),
    M('trio5', 'team', 'four', '믿는 등', '편을 지어 싸우는 판에서 다섯 번 우승한다', 5, 600, () => st.sqWins),
    M('daily', 'team', 'check', '성실한 하루', '오늘의 임무를 서른 번 마친다', 30, 500, () => st.miss),
    M('days', 'team', 'sun', '사흘 내리', '사흘을 이어서 경기에 나선다', 3, 200, () => st.bestDays)
  ]);
  /* 지금까지 채운 만큼 [값, 목표, 0~1] */
  G.medalProg = function (m) {
    const goal = m.goal || G.POI.length, v = Math.min(goal, Math.max(0, m.val() || 0));
    return [v, goal, v / goal];
  };
  /* 새로 채운 훈장이 있으면 준다. 받은 훈장들을 돌려준다 */
  G.checkMedals = function () {
    const got = [];
    for (const m of LIST) {
      if (PR.md[m.id]) continue;
      const p = G.medalProg(m);
      if (p[0] < p[1]) continue;
      PR.md[m.id] = Date.now(); st.xp += m.xp; got.push(m);
      if (G.feed) G.feed('훈장 · ' + m.name + ' · 경험치 +' + m.xp, 'zone');
      G.emit('medal', m);
    }
    return got;
  };

  /* 판 안에서 세는 것들. 훈장 확인은 1초에 한 번, 센 것이 있을 때만 */
  const P = () => G.player;
  let acc = 0, dirty = false, inB = false;
  G.on('hit', (e) => { if (e.broke && G.state === 'play') { st.broke++; dirty = true; } });
  G.on('kill', (e) => { if (e.mine && P().alive && !P().down && P().hp < 15 && G.state === 'play') { st.thin++; dirty = true; } });
  G.on('count', () => { dirty = true; });
  G.on('match', () => { inB = false; dirty = false; acc = 0; });
  G.on('barrage', (e) => {
    if (e.on) { inB = false; return; }
    if (inB && G.state === 'play' && P().alive) { st.dodge++; dirty = true; }
    inB = false;
  });
  G.on('tick', (dt, now, state) => {
    if (state !== 'play' || (acc += dt) < 1) return;
    acc = 0;
    const p = P();
    if (!p.alive) return;
    if (G.barrage && G.barrage.on && !G.barrage.warn && G.inBarrage && G.inBarrage(p.hx, p.hz, 0)) inB = true;
    if (!p.air && !p.ride && !p.deploy) for (const q of G.POI) {
      if (PR.seen[q.id]) continue;
      const dx = q.x - p.hx, dz = q.z - p.hz, r = (q.r || 24) + 12;
      if (dx * dx + dz * dz < r * r) { PR.seen[q.id] = 1; dirty = true; G.emit('place', q); }
    }
    if (dirty) { dirty = false; if (G.checkMedals().length) G.saveProfile(); }
  });
  G.medalKind = (m) => KIND[m.kind];
})();
