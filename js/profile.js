/* 잿빛 고리 · profile — 내 이름·차림새·전적·레벨(이 브라우저에만 저장) */
(function () {
  'use strict';
  const G = window.G, KEY = 'ash-ring-profile', subs = [];
  /* 고를 수 있는 색: 웃옷·헬멧·조끼·배낭·피부 */
  G.LOOKS = {
    jacket: [0x8a3b2e, 0x2f5d62, 0xb08a2e, 0x4a4f7a, 0x7a4a6b, 0x3f6b3a, 0x9a5a2a, 0x556070, 0x2f5d8a, 0xc9cdc4],
    helm: [0x3c4634, 0x2b2f36, 0x7a6a4a, 0x8a3b2e, 0x2f5d8a, 0xd9d6cc],
    vest: [0x4d5340, 0x2e3238, 0x6b5a3e, 0x3a4a5a, 0x5a3a34],
    pack: [0x8a7a55, 0x3e4a3a, 0x30343a, 0x7a4a2e],
    skin: [0xd8a47c, 0xf0c8a0, 0xa9744f, 0x6b4a32],
    hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],                            // 머리 모양(색이 아니다): 헬멧, 챙 넓은 모자, 야구모자, 비니, 짧은 머리, 단발, 긴 머리, 묶은 머리. 모자 색은 '헬멧·모자' 색을, 머리카락은 '머리 색'을 따른다
    hair: [0x2a211b, 0x4a3426, 0x8a5a34, 0xd9b46a, 0xc9c4d4, 0xe08aa0, 0x5a8fc0, 0xa8483a, 0x6a4a8a, 0x3f7a5a,
      0x2a211b + 0x1000000, 0xc9c4d4 + 0x2000000, 0xd9b46a + 0x3000000, 0xe08aa0 + 0x4000000],      // 뒤의 넷은 두 가지 색 머리: 윗자리(0x1000000 단위)가 끝 색 번호(G.HAIR_TIPS)
    outfit: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], bottom: [0, 1, 2, 3, 4, 5, 6],       // 옷과 하의(모양)
    shoes: [0, 1, 2, 3, 4],                                  // 신발(모양): 목 긴 운동화, 운동화, 로퍼, 롱부츠, 군화. 색은 '헬멧·모자' 색을 따른다
    face: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],                // 얼굴(pfcast.js와 같은 번호)
    acc: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]                      // 장식(모양): 없음, 고양이 귀, 머리핀, 안경, 헤드폰, 리본, 고양이 귀와 꼬리, 여우 귀와 꼬리, 토끼 귀. 색은 '헬멧·모자' 색을 따른다
  };
  G.HAIR_TIPS = [0, 0xe0506a, 0x58c8e8, 0xf08ab0, 0xa070e0];      // 두 가지 색 머리의 끝 색: 장밋빛, 하늘색, 분홍, 보라
  /* 색 이름(위 목록과 같은 차례): 색을 눈으로 가려내기 어려운 사람도 이름으로 고를 수 있게 꾸미기 화면과 VR 메뉴에 적는다 */
  G.LOOK_COLORS = {
    jacket: ['벽돌색', '청록', '겨자색', '남보라', '자주', '풀색', '황토색', '청회색', '파랑', '밝은 회색'],
    helm: ['국방색', '검정', '모래색', '벽돌색', '파랑', '흰색'],
    vest: ['국방색', '검정', '갈색', '청회색', '밤색'],
    pack: ['모래색', '국방색', '검정', '갈색'],
    skin: ['살구색', '밝은 살구색', '구릿빛', '짙은 갈색'],
    hat: ['헬멧', '챙 넓은 모자', '야구모자', '비니', '짧은 머리', '단발', '긴 머리', '묶은 머리', '양 갈래', '땋은 머리', '히메컷', '올림머리', '물결 긴 머리', '옆으로 묶은 머리', '낮은 양 갈래', '투 사이드 업', '긴 포니테일', '당고머리'],
    hair: ['검정', '짙은 갈색', '밝은 갈색', '금발', '은발', '분홍', '하늘색', '붉은색', '보라', '초록', '검정에 장밋빛 끝', '은발에 하늘색 끝', '금발에 분홍 끝', '분홍에 보라 끝'],
    outfit: ['후드티', '스웨터와 넥타이', '재킷과 티셔츠', '전술 조끼', '세일러복', '멜빵 티셔츠', '원피스', '멜빵바지', '에이프런 원피스', '롱 코트', '유카타풍 원피스', '테크웨어'], bottom: ['긴 바지', '반바지와 양말', '치마와 긴 양말', '레깅스', '반바지와 루즈삭스', '치마와 줄무늬 긴 양말', '반바지와 긴 양말'],
    shoes: ['목 긴 운동화', '운동화', '로퍼', '롱부츠', '군화'],
    acc: ['없음', '고양이 귀', '머리핀', '안경', '헤드폰', '리본', '고양이 귀와 꼬리', '여우 귀와 꼬리', '토끼 귀', '베레모', '마녀 모자', '후광', '작은 뿔', '초커', '마스크', '안대', '고글', '머리띠'],
    face: ['파란 눈, 미소', '갈색 눈, 가는 눈매', '초록 눈, 고양이 입', '붉은 눈, 송곳니', '보라 눈, 미소', '호박색 눈, 다문 입', '청록 눈, 반창고', '분홍 눈, 고양이 입', '연두 눈, 눈 밑 점', '잿빛 눈, 무표정', '짝눈(파랑·금색)']
  };
  G.lookName = (i) => { const k = G.LOOK_KEYS[i]; return G.LOOK_COLORS[k][G.profile.look[i]] || ''; };
  G.LOOK_KEYS = ['jacket', 'helm', 'vest', 'pack', 'skin', 'hat', 'hair', 'acc', 'outfit', 'bottom', 'face', 'shoes'];
  G.LOOK_NAMES = { jacket: '웃옷', helm: '헬멧·모자', vest: '조끼·하의 색', pack: '배낭', skin: '피부', hat: '머리', hair: '머리 색', acc: '장식', outfit: '옷', bottom: '하의', face: '얼굴', shoes: '신발' };
  G.LOOK_SHAPE = { hat: true, acc: true, outfit: true, bottom: true, face: true, shoes: true };                                // 색 견본 대신 글자 단추로 고르는 부위
  /* 전적의 합계. 뒤쪽: heads 머리로 처치, headHits 머리 명중, longest 가장 먼 처치(m), walk·drive·fly 옮겨 다닌 거리(m), healed 회복한 체력, storm 폭풍 속에서 버틴 시간(초), days 이어서 접속한 날 */
  const ST0 = { games: 0, wins: 0, top5: 0, kills: 0, best: 0, dealt: 0, shots: 0, hits: 0, time: 0, xp: 0, sqGames: 0, sqWins: 0, heads: 0, headHits: 0, knocks: 0, revives: 0, longest: 0, walk: 0, drive: 0, fly: 0, healed: 0, taken: 0,
    bestDealt: 0, bestTime: 0, bestWalk: 0, crates: 0, vaults: 0, nadeDmg: 0, broke: 0, storm: 0, calm: 0, thin: 0, dodge: 0, miss: 0, days: 0, bestDays: 0 };
  G.HISTORY = 30;                                            // 지난 경기를 몇 판까지 적어 두는가
  const PR = (G.profile = { name: '', look: [0, 0, 0, 0, 1, 6, 1, 0, 0, 1, 0, 0], st: Object.assign({}, ST0), last: [],
    hist: [], guns: {}, md: {}, seen: {}, hints: {}, title: '', plate: '', day: '' });      // hist 지난 경기(records.js가 보여 준다), guns 총마다 [처치, 피해, 쏜 수, 맞힌 수], md 받은 훈장(id: 때), seen 가 본 곳, hints 본 안내
      // 처음 차림: 긴 머리

  try {
    if (G.moreLooks) G.moreLooks();
    const ls = window.localStorage, s = JSON.parse(ls.getItem(KEY) || 'null');
    if (s) {
      if (typeof s.name === 'string') PR.name = s.name.slice(0, 16);
      if (Array.isArray(s.look)) {
        G.LOOK_KEYS.forEach((k, i) => { const v = s.look[i] | 0; if (i < s.look.length && v >= 0 && v < G.LOOKS[k].length) PR.look[i] = v; });
        if (s.look.length < 7) {                             // 머리 색이 생기기 전에 저장한 차림: 헬멧만 쓰고 있었으면 새 머리 모양으로 바꿔 보여 주고, 머리 색은 아무거나
          if ((s.look[5] | 0) === 0) PR.look[5] = 6;
          PR.look[6] = (Math.random() * G.LOOKS.hair.length) | 0;
        }
        if (s.look.length < 11) {                            // 얼굴을 고를 수 있기 전에 저장한 차림: 그때 자동으로 정해져 보이던 얼굴 그대로 둔다
          const K = G.LOOKS, lk = PR.look;
          PR.look[10] = ((K.skin[lk[4]] >> 3) + (K.helm[lk[1]] >> 5) + K.hat[lk[5]] * 3 + (K.hair[lk[6]] >> 6)) % 7;
        }
      }
      if (s.st) for (const k in ST0) if (typeof s.st[k] === 'number' && isFinite(s.st[k])) PR.st[k] = s.st[k];
      if (Array.isArray(s.last)) PR.last = s.last.filter((r) => Array.isArray(r)).slice(0, 6);
      if (s.ms && typeof s.ms.day === 'string' && Array.isArray(s.ms.list)) PR.ms = s.ms;
      for (const k of ['guns', 'md', 'seen', 'hints']) if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k])) PR[k] = s[k];
      for (const k of ['title', 'plate', 'day']) if (typeof s[k] === 'string') PR[k] = s[k].slice(0, 24);
      if (Array.isArray(s.hist)) PR.hist = s.hist.filter((h) => h && typeof h === 'object' && h.r > 0).slice(0, G.HISTORY);
      else PR.hist = PR.last.map((m) => ({ r: m[0], n: m[1], k: m[2], w: m[3], t: m[4], q: m[5] ? 1 : 0 }));      // 예전에 저장한 기록 여섯 판을 잇는다
      if (s.col && typeof s.col === 'object' && !Array.isArray(s.col)) PR.col = s.col;      // 모음에서 고른 것(collect.js가 하나하나 검사한다)
      PR.tut = !!s.tut;                                      // 훈련 과정을 마친 적이 있는가
    } else {                                                // 처음 온 사람: 예전에 적어 둔 이름을 잇고, 웃옷 색은 아무거나
      PR.name = (ls.getItem('ash-ring-name') || '').slice(0, 16);
      PR.fresh = true;                                       // 첫 차림은 어울리는 한 벌로 뽑아 준다(looks.js의 G.starterLook을 lobby.js가 얼굴 자료를 읽은 뒤에 부른다)
    }
  } catch (e) { /* 저장소를 못 쓰면 이번에만 쓰는 기본값 */ }

  G.onProfile = function (fn) { subs.push(fn); };
  G.saveProfile = function () {
    try { if (!G.mute) window.localStorage.setItem(KEY, JSON.stringify(PR)); } catch (e) { /* 저장 못 해도 이번에는 적용된다 */ }   // 시험 화면(#mute)에서는 전적을 저장하지 않는다
    for (const fn of subs) fn();
  };
  /* 차림 번호들 → 차림 묶음 {jacket, helm, vest, pack, skin, hat, hair}(예전 차림처럼 번호가 모자라면 첫 번째 것) */
  G.lookOf = function (arr) {
    const o = {};
    G.LOOK_KEYS.forEach((k, i) => { const L = G.LOOKS[k]; o[k] = L[(((arr && arr[i]) | 0) % L.length + L.length) % L.length]; });
    return o;
  };
  /* 레벨: 다음 레벨까지 필요한 경험치가 150씩 늘어난다 */
  G.levelOf = function (xp) {
    let lv = 1, need = 400;
    while (xp >= need && lv < 99) { xp -= need; lv++; need = 400 + (lv - 1) * 150; }
    return { lv: lv, into: xp, need: need };
  };
  /* 레벨 보상: [레벨, 종류, id, 이름]. plate는 이름표 바탕 무늬(style.css의 .pl-id), title은 이름 아래 붙는 칭호. 훈장 이름도 칭호로 쓸 수 있다(medals.js) */
  G.REWARDS = [[2, 'plate', 'contour', '등고선'], [3, 'title', 't3', '섬 손님'], [4, 'plate', 'hatch', '빗금'], [5, 'title', 't5', '재 밟는 사람'], [6, 'plate', 'wave', '물결'], [8, 'title', 't8', '바람 읽는 눈'], [9, 'plate', 'graph', '모눈'],
    [12, 'title', 't12', '능선지기'], [14, 'plate', 'spark', '불티'], [16, 'title', 't16', '분화구 단골'], [18, 'plate', 'basalt', '주상절리'], [20, 'title', 't20', '폭풍 길잡이'], [22, 'plate', 'rings', '고리'], [25, 'title', 't25', '고리 안의 사람'],
    [30, 'title', 't30', '재오름 토박이'], [35, 'plate', 'magma', '용암 금'], [40, 'title', 't40', '마지막 불씨'], [50, 'title', 't50', '섬의 주인']];
  const RN = { plate: '이름표 무늬', title: '칭호', skin: '총 마감', charm: '장식 고리', emote: '몸짓', spray: '벽 그림', motif: '이름판 무늬', frame: '이름판 테두리', pair: '이름판 색' };      // 뒤의 일곱은 모음(collect.js)
  G.rewardName = (r) => (RN[r[1]] || '') + ' ‘' + r[3] + '’';
  G.nextReward = (lv) => { for (const r of G.REWARDS) if (r[0] > lv) return r; return null; };
  /* 쓸 수 있는 칭호 [id, 이름]과 무늬 [id, 이름] */
  G.myTitles = () => { const lv = G.levelOf(PR.st.xp).lv; return G.REWARDS.filter((r) => r[1] === 'title' && r[0] <= lv).map((r) => [r[2], r[3]]).concat((G.MEDALS || []).filter((m) => PR.md[m.id]).map((m) => [m.id, m.name])); };
  G.myPlates = () => { const lv = G.levelOf(PR.st.xp).lv; return G.REWARDS.filter((r) => r[1] === 'plate' && r[0] <= lv).map((r) => [r[2], r[3]]); };
  /* 칭호 id의 이름(다른 사람이 보내온 id도 이 목록에 있는 것만 쓴다) */
  G.titleOf = (id) => { for (const r of G.REWARDS) if (r[1] === 'title' && r[2] === id) return r[3]; for (const m of G.MEDALS || []) if (m.id === id) return m.name; return ''; };
  G.titleName = () => { for (const t of G.myTitles()) if (t[0] === PR.title) return t[1]; return ''; };
  /* 오늘의 임무: 날짜로 정해지는 세 가지. 판 안에서 조건을 채우면 경험치를 준다(날이 바뀌면 새로 뽑는다) */
  const POOL = [['kills', '상대 %d명 처치', [3, 5, 8], [150, 250, 400]], ['top5', '5위 안에 %d번 들기', [1, 2], [200, 350]], ['games', '%d판 치르기', [2, 3], [100, 180]],
    ['dealt', '피해 %d 주기', [300, 600], [150, 280]], ['head', '머리 명중 %d번', [3, 6], [180, 320]], ['crate', '보급 상자 %d개 열기', [1, 2], [200, 350]],
    ['vault', '담·상자 %d번 짚고 넘기', [5, 10], [80, 150]], ['nade', '수류탄으로 피해 %d 주기', [100, 200], [220, 380]]];
  G.missions = function () {
    const now = new Date(), day = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
    if (!PR.ms || PR.ms.day !== day || !Array.isArray(PR.ms.list)) {
      const r = G.mulberry(now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()), pool = POOL.slice(), list = [];
      for (let i = 0; i < 3; i++) {
        const m = pool.splice((r() * pool.length) | 0, 1)[0], k = (r() * m[2].length) | 0;
        list.push({ id: m[0], text: m[1].replace('%d', m[2][k]), goal: m[2][k], xp: m[3][k], prog: 0, done: false });
      }
      PR.ms = { day: day, list: list };
    }
    return PR.ms.list;
  };
  const COUNT = { crate: 'crates', vault: 'vaults', nade: 'nadeDmg', head: 'headHits' };      // 임무로 세는 일 가운데 전적에도 더하는 것
  /* 임무 진행을 n만큼 더한다. 다 채우면 경험치를 주고 알린다 */
  G.missionAdd = function (id, n) {
    if (COUNT[id]) PR.st[COUNT[id]] += n;
    G.emit('count', id, n);
    for (const m of G.missions()) {
      if (m.id !== id || m.done) continue;
      m.prog = Math.min(m.goal, m.prog + n);
      if (m.prog < m.goal) continue;
      m.done = true; PR.st.xp += m.xp; PR.st.miss++;
      G.emit('mission', m);
      if (G.feed) G.feed('임무 완료 · ' + m.text + ' · 경험치 +' + m.xp, 'zone');
      G.saveProfile();
    }
  };

  /* 한 판이 끝났다(R은 main.js의 결과): 전적과 경험치를 더하고, 이번에 얻은 것을 돌려준다. 자세한 기록(동선, 총마다 쏜 수…)은 report.js의 G.matchDetail()에서 받아 함께 적어 둔다 */
  G.recordMatch = function (R) {
    const st = PR.st, before = G.levelOf(st.xp).lv, D = G.matchDetail ? G.matchDetail(R) : {};
    /* 분대전은 순위 한 칸이 세 사람 몫이고, 2위 안이면 '5위 안'으로 친다 */
    const parts = [['경기를 마침', 50], ['처치 ' + R.kills + '명', R.kills * 100], [(R.sq ? G.teamWord(R.size) + ' ' : '') + R.rank + '위', (R.total - R.rank) * 12 * (R.size || (R.sq ? 3 : 1))], ['우승', R.win ? 500 : 0], ['준 피해 ' + Math.round(R.dealt).toLocaleString('ko-KR'), Math.round(Math.min(300, R.dealt * 0.4))],
      ['기절시킴 ' + (R.knocks || 0) + '명', (R.knocks || 0) * 40], ['일으켜 세움 ' + (R.revives || 0) + '번', (R.revives || 0) * 60]].filter((p) => p[1] > 0);
    let xp = 0;
    for (const p of parts) xp += p[1];
    const top = R.rank <= (R.sq ? 2 : 5), max = (k, v) => { if (v > st[k]) st[k] = v; };
    st.games++; st.wins += R.win ? 1 : 0; st.top5 += top ? 1 : 0;
    if (R.sq) { st.sqGames++; st.sqWins += R.win ? 1 : 0; }
    st.kills += R.kills; max('best', R.kills); st.dealt += R.dealt; max('bestDealt', R.dealt);
    st.shots += R.shots || 0; st.hits += R.hitsN || 0; st.time += R.time; max('bestTime', Math.round(R.time)); st.xp += xp;
    st.knocks += R.knocks || 0; st.revives += R.revives || 0; st.taken += R.taken || 0;
    st.heads += D.h || 0; max('longest', D.l || 0); st.healed += D.hl || 0; st.storm += D.st || 0;
    if (D.mv) { st.walk += D.mv[0]; st.fly += D.mv[1]; st.drive += D.mv[2]; max('bestWalk', D.mv[0]); }
    if (top && !R.kills) st.calm++;
    for (const g of D.g || []) { const s = PR.guns[g[0]] = PR.guns[g[0]] || [0, 0, 0, 0]; s[0] += g[2]; s[1] += g[1]; s[2] += g[3]; s[3] += g[4]; }
    const d = new Date(), day = (x) => x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate(), today = day(d);      // 며칠을 이어서 뛰었는가
    if (PR.day !== today) { d.setDate(d.getDate() - 1); st.days = PR.day === day(d) ? st.days + 1 : 1; PR.day = today; max('bestDays', st.days); }
    G.missionAdd('games', 1); G.missionAdd('dealt', R.dealt);
    if (top) G.missionAdd('top5', 1);
    PR.last.unshift([R.rank, R.total, R.kills, R.win ? 1 : 0, Date.now(), R.sq ? 1 : 0]);
    if (PR.last.length > 6) PR.last.length = 6;
    PR.hist.unshift(Object.assign({ t: Date.now(), r: R.rank, n: R.total, k: R.kills, w: R.win ? 1 : 0, q: R.sq ? 1 : 0, mo: R.mode || '', mq: R.size || 1, d: Math.round(R.dealt), a: R.acc, s: Math.round(R.time), kn: R.knocks || 0, rv: R.revives || 0, tk: R.taken || 0, by: R.win ? '' : R.by || '', how: R.how || '', ds: R.dist || 0, xp: xp }, D));
    if (PR.hist.length > G.HISTORY) PR.hist.length = G.HISTORY;
    if (G.checkMedals) G.checkMedals();
    G.saveProfile();
    const lv = G.levelOf(st.xp), gain = { xp: xp, lv: lv.lv, up: lv.lv > before, into: lv.into, need: lv.need, parts: parts };
    G.emit('recorded', R, gain);
    return gain;
  };
})();
